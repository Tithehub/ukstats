import { beforeEach, describe, expect, it, vi } from "vitest";

const { createStripeClient, from } = vi.hoisted(() => ({
  createStripeClient: vi.fn(),
  from: vi.fn(),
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
vi.mock("@/lib/stripe.server", () => ({
  createStripeClient,
  getStripeErrorMessage: (error: unknown) => String(error),
}));

import { createRentCheckout } from "./rent-channel.functions";

type LegacyEntitlement = {
  sub_status: string | null;
  stripe_subscription_id: string | null;
  environment: string | null;
};
const checkout = createRentCheckout as unknown as (args: {
  data: {
    environment: "live" | "sandbox";
    plan: { countries: number; allCountries: boolean; ai: boolean; noSponsorBox: boolean };
    returnUrl: string;
  };
  context: { userId: string; supabase: { from: typeof from } };
}) => Promise<{ error?: string }>;

const request = (environment: "live" | "sandbox" = "live") =>
  checkout({
    data: {
      environment,
      plan: { countries: 1, allCountries: false, ai: false, noSponsorBox: false },
      returnUrl: "https://ukstats.co.uk/rent",
    },
    context: { userId: "synthetic-user", supabase: { from } },
  });

function mockEntitlement(row: LegacyEntitlement) {
  const query = {
    select: vi.fn(),
    eq: vi.fn(),
    maybeSingle: async () => ({ data: row, error: null }),
  };
  query.select.mockReturnValue(query);
  query.eq.mockReturnValue(query);
  from.mockImplementation((table: string) => {
    if (table !== "rent_entitlements") throw new Error("Unexpected downstream lookup");
    return query;
  });
  return query;
}

describe("legacy rented-stream checkout containment", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it.each([
    { sub_status: "canceled", stripe_subscription_id: "sub_old", environment: "live" },
    { sub_status: "incomplete_expired", stripe_subscription_id: "sub_old", environment: "live" },
    { sub_status: null, stripe_subscription_id: null, environment: null },
    { sub_status: "active", stripe_subscription_id: "sub_old", environment: "sandbox" },
  ])("holds existing entitlement $sub_status / $environment before payment", async (row) => {
    const query = mockEntitlement(row);
    expect(await request()).toEqual({
      error: "Your existing stream entitlement requires reconciliation before checkout.",
    });
    expect(query.eq).toHaveBeenCalledWith("user_id", "synthetic-user");
    expect(from).toHaveBeenCalledTimes(1);
    expect(createStripeClient).not.toHaveBeenCalled();
  });

  it("directs active matching subscribers to billing instead of another checkout", async () => {
    mockEntitlement({
      sub_status: "active",
      stripe_subscription_id: "sub_old",
      environment: "live",
    });
    expect(await request()).toEqual({
      error: "You already have a stream plan — use Manage billing to change it.",
    });
    expect(createStripeClient).not.toHaveBeenCalled();
  });

  it("keeps sandbox checkout unavailable without accessing persistence", async () => {
    expect(await request("sandbox")).toEqual({
      error: "Sandbox stream checkout is unavailable.",
    });
    expect(from).not.toHaveBeenCalled();
    expect(createStripeClient).not.toHaveBeenCalled();
  });
});
