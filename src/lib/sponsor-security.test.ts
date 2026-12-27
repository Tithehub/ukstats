import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  checkBannerUpload: vi.fn(),
  isAdmin: false,
  row: {
    id: "sponsor-id",
    plan: "sponsor",
    banner_url: "https://cdn.example/banner.png" as string | null,
    banner_path: null as string | null,
    logo_path: null,
    stream_path: null,
  },
  updates: [] as unknown[],
  filters: [] as unknown[],
  changed: true,
}));

vi.mock("@/lib/banner.server", () => ({ checkBannerUpload: mocks.checkBannerUpload }));
vi.mock("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: {
    from: () => {
      let updating = false;
      const chain = {
        update: (data: unknown) => {
          updating = true;
          mocks.updates.push(data);
          return chain;
        },
        eq: (key: string, value: unknown) => {
          mocks.filters.push([key, value]);
          return chain;
        },
        is: (key: string, value: unknown) => {
          mocks.filters.push([key, value]);
          return chain;
        },
        select: () => chain,
        maybeSingle: async () => ({
          data: updating ? (mocks.changed ? { id: mocks.row.id } : null) : mocks.row,
          error: null,
        }),
        then: (resolve: (value: unknown) => unknown) =>
          Promise.resolve({ error: null }).then(resolve),
      };
      return chain;
    },
  },
}));

import { saveSponsorDetailsImpl, setSponsorApprovalImpl } from "./sponsor-review.server";

const context = {
  userId: "owner-id",
  supabase: {
    rpc: async () => ({ data: mocks.isAdmin }),
    from: () => {
      const chain = {
        select: () => chain,
        eq: () => chain,
        order: () => chain,
        limit: () => chain,
        maybeSingle: async () => ({ data: mocks.row }),
      };
      return chain;
    },
  },
};
type TestHandler = (input: {
  data: Record<string, unknown>;
  context: typeof context;
}) => Promise<{ ok?: boolean; error?: string }>;
const save = saveSponsorDetailsImpl as unknown as TestHandler;
const approve = setSponsorApprovalImpl as unknown as TestHandler;

beforeEach(() => {
  vi.clearAllMocks();
  mocks.isAdmin = false;
  mocks.changed = true;
  mocks.row.banner_url = "https://cdn.example/banner.png";
  mocks.row.banner_path = null;
  mocks.updates = [];
  mocks.filters = [];
  mocks.checkBannerUpload.mockResolvedValue({ ok: true, size: { width: 1536, height: 512 } });
});

describe("upload-only sponsor banner review", () => {
  it("rejects external links without downloading or saving", async () => {
    const outbound = vi.spyOn(globalThis, "fetch");
    const result = await save({
      context,
      data: {
        environment: "live",
        name: "Sponsor",
        url: "https://example.org",
        regions: ["all"],
        banner_url: mocks.row.banner_url,
      },
    });
    expect(result.error).toBe(
      "Please upload your banner picture instead of linking to another website.",
    );
    expect(outbound).not.toHaveBeenCalled();
    expect(mocks.checkBannerUpload).not.toHaveBeenCalled();
    expect(mocks.updates).toEqual([]);
    outbound.mockRestore();
  });

  it("also rejects private and redirecting picture addresses", async () => {
    for (const banner_url of [
      "https://169.254.169.254/latest/meta-data",
      "https://example.org/redirect",
    ]) {
      expect(
        (await save({ context, data: { environment: "live", banner_url } })).error,
      ).toBeDefined();
    }
    expect(mocks.updates).toEqual([]);
  });

  it("blocks non-administrators before approval", async () => {
    await expect(approve({ context, data: { id: mocks.row.id, approved: true } })).rejects.toThrow(
      "Forbidden",
    );
    expect(mocks.updates).toEqual([]);
  });

  it("rejects legacy external-link-only approval without any outbound request", async () => {
    mocks.isAdmin = true;
    const outbound = vi.spyOn(globalThis, "fetch");
    expect((await approve({ context, data: { id: mocks.row.id, approved: true } })).error).toBe(
      "Please upload your banner picture instead of linking to another website.",
    );
    expect(outbound).not.toHaveBeenCalled();
    expect(mocks.updates).toEqual([]);
    outbound.mockRestore();
  });

  it("preserves approval of existing uploaded pictures", async () => {
    mocks.isAdmin = true;
    mocks.row.banner_path = "owner-id/banner.png";
    expect(await approve({ context, data: { id: mocks.row.id, approved: true } })).toEqual({
      ok: true,
    });
    expect(mocks.filters).toContainEqual(["banner_path", mocks.row.banner_path]);
    expect(mocks.updates).toEqual([{ approved: true, active: true }]);
  });

  it("preserves text-only sponsor approval", async () => {
    mocks.isAdmin = true;
    mocks.row.banner_url = null;
    expect(await approve({ context, data: { id: mocks.row.id, approved: true } })).toEqual({
      ok: true,
    });
    expect(mocks.updates).toEqual([{ approved: true, active: true }]);
  });

  it("does not approve a concurrent artwork replacement", async () => {
    mocks.isAdmin = true;
    mocks.row.banner_url = null;
    mocks.changed = false;
    expect(
      (await approve({ context, data: { id: mocks.row.id, approved: true } })).error,
    ).toBeDefined();
  });

  it("continues checking uploaded banner bytes before saving", async () => {
    mocks.row.banner_url = null;
    const banner_path = "owner-id/banner.png";
    expect(
      await save({
        context,
        data: { environment: "live", banner_path, banner_url: "", logo_path: "", stream_path: "" },
      }),
    ).toEqual({ ok: true });
    expect(mocks.checkBannerUpload).toHaveBeenCalledWith(expect.anything(), banner_path);
    expect(mocks.updates).toContainEqual(
      expect.objectContaining({ banner_path, banner_url: null, approved: false, active: false }),
    );
  });
});
