import { beforeEach, describe, expect, it, vi } from "vitest";

const { verifyWebhook, from, writes } = vi.hoisted(() => ({
  verifyWebhook: vi.fn(),
  from: vi.fn(),
  writes: [] as { table: string; filters: Record<string, string> }[],
}));

vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: unknown) => options,
}));
vi.mock("@/lib/stripe.server", () => ({ verifyWebhook }));
vi.mock("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: { from },
}));

import { Route } from "../routes/api/public/payments/webhook";

const post = (
  Route as unknown as {
    server: { handlers: { POST: (args: { request: Request }) => Promise<Response> } };
  }
).server.handlers.POST;

describe("sponsorship webhook environment isolation", () => {
  beforeEach(() => {
    writes.length = 0;
    vi.clearAllMocks();
    from.mockImplementation((table: string) => {
      const filters: Record<string, string> = {};
      const query = {
        select: () => query,
        update: () => query,
        upsert: async () => ({ data: null, error: null }),
        eq: (key: string, value: string) => {
          filters[key] = value;
          return query;
        },
        maybeSingle: async () => ({
          data: { id: filters["environment"] === "sandbox" ? "sandbox-row" : "live-row" },
          error: null,
        }),
        then: (resolve: (result: { data: null; error: null }) => void) => {
          writes.push({ table, filters: { ...filters } });
          resolve({ data: null, error: null });
        },
      };
      return query;
    });
  });

  const request = () =>
    new Request("https://example.test/api/public/payments/webhook?env=sandbox", {
      method: "POST",
    });

  it("selects and updates only the sponsor belonging to the signed environment", async () => {
    verifyWebhook.mockResolvedValue({
      type: "customer.subscription.updated",
      data: {
        object: {
          id: "sub_synthetic",
          customer: "cus_synthetic",
          status: "active",
          metadata: { userId: "synthetic-user" },
          items: { data: [{ price: { lookup_key: "sponsor_monthly", product: "prod_test" } }] },
        },
      },
    });
    expect((await post({ request: request() })).status).toBe(200);
    expect(writes).toContainEqual({
      table: "sponsors",
      filters: { id: "sandbox-row", environment: "sandbox" },
    });
  });

  it("rejects supported events with invalid identity before accessing persistence", async () => {
    for (const event of [
      { type: "customer.subscription.deleted", data: { object: { id: "" } } },
      {
        type: "customer.subscription.updated",
        data: { object: { id: "sub_test", customer: {}, status: "active" } },
      },
      {
        type: "checkout.session.completed",
        data: { object: { metadata: { kind: "report", userId: "test-user" } } },
      },
      {
        type: "customer.subscription.deleted",
        data: { object: { id: "sub_test", metadata: { kind: "rent", userId: 123 } } },
      },
    ]) {
      verifyWebhook.mockResolvedValue(event);
      expect((await post({ request: request() })).status).toBe(400);
    }
    expect(from).not.toHaveBeenCalled();
  });

  it("rejects malformed subscription projections before accessing persistence", async () => {
    for (const fields of [
      { items: { data: {} } },
      { items: { data: [null] } },
      { items: { data: [{ quantity: -1 }] } },
      { items: { data: [{ quantity: "2" }] } },
      { items: { data: [{ current_period_end: 1e15 }] } },
      { current_period_start: "1800000000" },
      { cancel_at_period_end: "false" },
    ]) {
      verifyWebhook.mockResolvedValue({
        type: "customer.subscription.updated",
        data: {
          object: {
            id: "sub_synthetic",
            customer: "cus_synthetic",
            status: "active",
            metadata: { userId: "synthetic-user" },
            ...fields,
          },
        },
      });
      expect((await post({ request: request() })).status).toBe(400);
    }
    expect(from).not.toHaveBeenCalled();
  });

  it("rejects sandbox rent updates and cancellation before touching shared storage", async () => {
    for (const type of ["customer.subscription.updated", "customer.subscription.deleted"]) {
      verifyWebhook.mockResolvedValue({
        type,
        data: {
          object: {
            id: "sub_synthetic",
            customer: "cus_synthetic",
            status: "active",
            metadata: { kind: "rent", userId: "synthetic-user" },
          },
        },
      });
      expect((await post({ request: request() })).status).toBe(500);
    }
    expect(from).not.toHaveBeenCalled();
  });

  it("does not overwrite a manual grant created between the entitlement read and write", async () => {
    const filters: Record<string, string> = {};
    const existing = {
      source: "stripe",
      environment: "live",
      stripe_subscription_id: "sub_synthetic",
      stripe_customer_id: "cus_synthetic",
    };
    const update = vi.fn();
    const query = {
      select: () => query,
      eq: (key: string, value: string) => {
        filters[key] = value;
        return query;
      },
      update: () => {
        update();
        return query;
      },
      maybeSingle: vi
        .fn()
        .mockResolvedValueOnce({ data: existing, error: null })
        .mockResolvedValueOnce({ data: null, error: null }),
    };
    from.mockReturnValue(query);
    verifyWebhook.mockResolvedValue({
      type: "customer.subscription.updated",
      data: {
        object: {
          id: "sub_synthetic",
          customer: "cus_synthetic",
          status: "active",
          metadata: { kind: "rent", userId: "synthetic-user" },
          items: { data: [{ price: { lookup_key: "rent_stream_base_monthly" }, quantity: 1 }] },
        },
      },
    });
    const liveRequest = new Request("https://example.test/api/public/payments/webhook?env=live", {
      method: "POST",
    });
    expect((await post({ request: liveRequest })).status).toBe(500);
    expect(update).toHaveBeenCalledOnce();
    expect(filters).toEqual({
      user_id: "synthetic-user",
      source: "stripe",
      environment: "live",
      stripe_subscription_id: "sub_synthetic",
      stripe_customer_id: "cus_synthetic",
    });
    expect(from).not.toHaveBeenCalledWith("rent_channels");
  });

  it("does not grant rent access from an unrelated or zero-quantity base product", async () => {
    const insert = vi.fn();
    const query = {
      select: () => query,
      eq: () => query,
      maybeSingle: async () => ({ data: null, error: null }),
      insert,
    };
    from.mockReturnValue(query);
    for (const item of [
      { price: { lookup_key: "sponsor_monthly" }, quantity: 1 },
      { price: { lookup_key: "rent_stream_base_monthly" }, quantity: 0 },
    ]) {
      verifyWebhook.mockResolvedValue({
        type: "customer.subscription.updated",
        data: {
          object: {
            id: "sub_synthetic",
            customer: "cus_synthetic",
            status: "active",
            metadata: { kind: "rent", userId: "synthetic-user" },
            items: { data: [item] },
          },
        },
      });
      const liveRequest = new Request("https://example.test/api/public/payments/webhook?env=live", {
        method: "POST",
      });
      expect((await post({ request: liveRequest })).status).toBe(500);
    }
    expect(insert).not.toHaveBeenCalled();
    expect(from).not.toHaveBeenCalledWith("rent_channels");
  });

  it("scopes cancellation writes to the verified environment", async () => {
    verifyWebhook.mockResolvedValue({
      type: "customer.subscription.deleted",
      data: { object: { id: "sub_synthetic" } },
    });
    expect((await post({ request: request() })).status).toBe(200);
    expect(writes).toContainEqual({
      table: "sponsors",
      filters: { stripe_subscription_id: "sub_synthetic", environment: "sandbox" },
    });
    expect(writes).toContainEqual({
      table: "subscriptions",
      filters: { stripe_subscription_id: "sub_synthetic", environment: "sandbox" },
    });
  });
});

describe("report subscription webhook ownership", () => {
  const owner = {
    user_id: "synthetic-user",
    stripe_customer_id: "cus_synthetic",
    environment: "sandbox",
    status: "active",
  };
  const request = () =>
    new Request("https://example.test/api/public/payments/webhook?env=sandbox", {
      method: "POST",
    });

  function event(type: string, metadata: Record<string, string>) {
    verifyWebhook.mockResolvedValue({
      type,
      data: {
        object: {
          id: "sub_synthetic",
          customer: "cus_synthetic",
          status: "active",
          metadata,
          items: { data: [{ price: { lookup_key: "report_global_monthly" } }] },
        },
      },
    });
  }

  function persistence(existing: unknown, updated: unknown = null) {
    const filters: Record<string, string> = {};
    const update = vi.fn();
    const insert = vi.fn();
    const query = {
      select: () => query,
      eq: (key: string, value: string) => {
        filters[key] = value;
        return query;
      },
      update: (projection: unknown) => {
        update(projection);
        return query;
      },
      insert,
      maybeSingle: vi
        .fn()
        .mockResolvedValueOnce({ data: existing, error: null })
        .mockResolvedValueOnce({ data: updated, error: null }),
    };
    from.mockReturnValue(query);
    return { filters, update, insert };
  }

  beforeEach(() => {
    vi.clearAllMocks();
  });

  const metadata = { kind: "report_sub", userId: "synthetic-user", edition: "global" };

  it("rejects conflicting report ownership without writing", async () => {
    const { update, insert } = persistence({ ...owner, user_id: "other-user" });
    event("customer.subscription.updated", metadata);
    expect((await post({ request: request() })).status).toBe(500);
    expect(update).not.toHaveBeenCalled();
    expect(insert).not.toHaveBeenCalled();
  });

  it("cancels a matching report subscription without edition metadata", async () => {
    const { update, filters, insert } = persistence({ stripe_subscription_id: "sub_synthetic" });
    event("customer.subscription.deleted", { kind: "report_sub", userId: "synthetic-user" });
    expect((await post({ request: request() })).status).toBe(200);
    expect(update).toHaveBeenCalledWith(expect.objectContaining({ status: "canceled" }));
    expect(filters).toEqual({
      stripe_subscription_id: "sub_synthetic",
      stripe_customer_id: "cus_synthetic",
      user_id: "synthetic-user",
      environment: "sandbox",
    });
    expect(insert).not.toHaveBeenCalled();
  });

  it("rejects report cancellation without user metadata when no matching owner exists", async () => {
    const { update, insert } = persistence(null);
    event("customer.subscription.deleted", { kind: "report_sub" });
    expect((await post({ request: request() })).status).toBe(500);
    expect(update).not.toHaveBeenCalled();
    expect(insert).not.toHaveBeenCalled();
  });

  it("reconciles missing cancellation user metadata through the existing scoped owner", async () => {
    const { update, filters, insert } = persistence(owner, {
      stripe_subscription_id: "sub_synthetic",
    });
    event("customer.subscription.deleted", { kind: "report_sub" });
    expect((await post({ request: request() })).status).toBe(200);
    expect(update).toHaveBeenCalledWith(expect.objectContaining({ status: "canceled" }));
    expect(filters).toEqual({
      stripe_subscription_id: "sub_synthetic",
      stripe_customer_id: "cus_synthetic",
      environment: "sandbox",
      user_id: "synthetic-user",
    });
    expect(insert).not.toHaveBeenCalled();
  });

  it("rejects stale updates that would reactivate a canceled report", async () => {
    const { update, insert } = persistence({ ...owner, status: "canceled" });
    event("customer.subscription.updated", metadata);
    expect((await post({ request: request() })).status).toBe(500);
    expect(update).not.toHaveBeenCalled();
    expect(insert).not.toHaveBeenCalled();
  });

  it("rejects a report update when status changes between read and write", async () => {
    const { update, filters, insert } = persistence(owner);
    event("customer.subscription.updated", metadata);
    expect((await post({ request: request() })).status).toBe(500);
    expect(update).toHaveBeenCalledOnce();
    expect(filters).toEqual({
      stripe_subscription_id: "sub_synthetic",
      user_id: "synthetic-user",
      stripe_customer_id: "cus_synthetic",
      environment: "sandbox",
      status: "active",
    });
    expect(insert).not.toHaveBeenCalled();
  });
});
