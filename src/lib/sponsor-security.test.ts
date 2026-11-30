import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  checkBannerLink: vi.fn(),
  isAdmin: false,
  row: { id: "sponsor-id", plan: "sponsor", banner_url: "https://cdn.example/banner.png", banner_path: null, logo_path: null, stream_path: null },
  updates: [] as unknown[],
  filters: [] as unknown[],
  changed: true,
}));

vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => {
    const chain = {
      middleware: () => chain,
      inputValidator: () => chain,
      handler: (handler: unknown) => handler,
    };
    return chain;
  },
}));
vi.mock("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: {} }));
vi.mock("@/lib/stripe.server", () => ({ createStripeClient: vi.fn(), getStripeErrorMessage: vi.fn() }));
vi.mock("@/lib/banner.server", () => ({ checkBannerLink: mocks.checkBannerLink }));
vi.mock("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: {
    from: () => {
      let updating = false;
      const chain = {
        update: (data: unknown) => { updating = true; mocks.updates.push(data); return chain; },
        eq: (key: string, value: unknown) => { mocks.filters.push([key, value]); return chain; },
        is: (key: string, value: unknown) => { mocks.filters.push([key, value]); return chain; },
        select: () => chain,
        maybeSingle: async () => ({ data: updating ? (mocks.changed ? { id: mocks.row.id } : null) : mocks.row, error: null }),
        then: (resolve: (value: unknown) => unknown) => Promise.resolve({ error: null }).then(resolve),
      };
      return chain;
    },
  },
}));

import { saveSponsorDetails, setSponsorApproval } from "./sponsor.functions";

const context = {
  userId: "owner-id",
  supabase: {
    rpc: async () => ({ data: mocks.isAdmin }),
    from: () => {
      const chain = {
        select: () => chain, eq: () => chain, order: () => chain, limit: () => chain,
        maybeSingle: async () => ({ data: mocks.row }),
      };
      return chain;
    },
  },
};
type TestHandler = (input: { data: Record<string, unknown>; context: typeof context }) => Promise<{ ok?: boolean; error?: string }>;
const save = saveSponsorDetails as unknown as TestHandler;
const approve = setSponsorApproval as unknown as TestHandler;

beforeEach(() => {
  vi.clearAllMocks();
  mocks.isAdmin = false;
  mocks.changed = true;
  mocks.updates = [];
  mocks.filters = [];
  mocks.checkBannerLink.mockResolvedValue({ ok: true, size: { width: 1536, height: 512 } });
});

describe("sponsor external banner review", () => {
  it("stores a sponsor's link as unapproved without fetching it", async () => {
    const result = await save({ context, data: { environment: "live", name: "Sponsor", url: "https://example.org", regions: ["all"], banner_url: mocks.row.banner_url } });
    expect(result).toEqual({ ok: true });
    expect(mocks.checkBannerLink).not.toHaveBeenCalled();
    expect(mocks.updates).toContainEqual(expect.objectContaining({ banner_url: mocks.row.banner_url, approved: false, active: false }));
  });

  it("rejects private links without fetching or saving", async () => {
    const result = await save({ context, data: { environment: "live", banner_url: "https://169.254.169.254/latest/meta-data" } });
    expect(result.error).toBeDefined();
    expect(mocks.checkBannerLink).not.toHaveBeenCalled();
    expect(mocks.updates).toEqual([]);
  });

  it("blocks a signed-in non-administrator before any external check", async () => {
    await expect(approve({ context, data: { id: mocks.row.id, approved: true } })).rejects.toThrow("Forbidden");
    expect(mocks.checkBannerLink).not.toHaveBeenCalled();
    expect(mocks.updates).toEqual([]);
  });

  it("lets an administrator validate the stored link before approving", async () => {
    mocks.isAdmin = true;
    expect(await approve({ context, data: { id: mocks.row.id, approved: true } })).toEqual({ ok: true });
    expect(mocks.checkBannerLink).toHaveBeenCalledWith(mocks.row.banner_url);
    expect(mocks.filters).toContainEqual(["banner_url", mocks.row.banner_url]);
    expect(mocks.filters).toContainEqual(["banner_path", null]);
    expect(mocks.updates).toEqual([{ approved: true, active: true }]);
  });

  it("does not approve artwork that fails the image check", async () => {
    mocks.isAdmin = true;
    mocks.checkBannerLink.mockResolvedValue({ ok: false, message: "Wrong dimensions" });
    expect(await approve({ context, data: { id: mocks.row.id, approved: true } })).toEqual({ error: "Wrong dimensions" });
    expect(mocks.updates).toEqual([]);
  });

  it("reports a changed banner instead of approving an unreviewed replacement", async () => {
    mocks.isAdmin = true;
    mocks.changed = false;
    const result = await approve({ context, data: { id: mocks.row.id, approved: true } });
    expect(result.ok).toBeUndefined();
    expect(result.error).toBeDefined();
  });
});