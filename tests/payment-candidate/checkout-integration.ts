import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import {
  coordinateCheckout,
  type CheckoutProvider,
  type CheckoutRequest,
  type CheckoutSession,
  type CheckoutStore,
} from "../../src/lib/checkout-coordination-candidate";

import { buildReportCheckoutParameters } from "../../src/lib/report-checkout-parameters-candidate";
import { reconcileUnboundCheckout } from "../../src/lib/checkout-recovery-candidate";
import {
  settleDailyReport,
  type DailySettlement,
  type VerifiedEvent,
} from "../../src/lib/daily-settlement-candidate";
import { stripeCheckoutAdapter } from "../../src/lib/stripe-checkout-candidate";

const container = process.argv[2];
assert.ok(container && /^[a-f0-9]{12,64}$/.test(container));
const exec = promisify(execFile);
const sql = async (query: string) => {
  const { stdout } = await exec("docker", [
    "exec",
    container,
    "psql",
    "-XqAt",
    "-v",
    "ON_ERROR_STOP=1",
    "-U",
    "postgres",
    "-d",
    "payment_candidate",
    "-c",
    query,
  ]);
  return stdout.trim();
};
const q = (s: string) => "'" + s.replaceAll("'", "''") + "'";
const store: CheckoutStore = {
  reserve: async (r) => {
    const args = [
      q(r.intentId),
      q(r.userId),
      q(r.environment),
      q(r.product),
      q(r.scope),
      q(JSON.stringify(r.parameters)) + "::jsonb",
    ];
    const result = await sql(`SELECT payment_candidate.checkout_reservation(${args.join(",")})`);
    return JSON.parse(result);
  },
  bind: (id, env, session) =>
    sql(`SELECT payment_candidate.bind_checkout_session(${q(id)},${q(env)},${q(session)})`),
  abandonExpired: async (id, env, session) => {
    await sql(
      `SELECT payment_candidate.abandon_expired_checkout(${q(id)},${q(env)},${q(session)})`,
    );
  },
};
const uid = "00000000-0000-4000-8000-000000000121";
const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const request = (n: number, scope: string): CheckoutRequest => ({
  intentId: id(n),
  userId: uid,
  environment: "live",
  product: "report",
  scope,
  parameters: { price: "price_synthetic", quantity: 1 },
});
const byKey = new Map<string, CheckoutSession>();
const byId = new Map<string, CheckoutSession>();
let createCalls = 0;
let loseResponse = false;
const provider: CheckoutProvider = {
  create: async (environment, _parameters, key, reservationId) => {
    createCalls++;
    let session = byKey.get(key);
    if (!session) {
      session = {
        id: `cs_candidate_${byKey.size + 1}`,
        environment,
        reservationId,
        status: "open",
        clientSecret: "synthetic-secret",
      };
      byKey.set(key, session);
      byId.set(session.id, session);
    }
    if (loseResponse) {
      loseResponse = false;
      throw new Error("Response lost after provider creation");
    }
    return { ...session };
  },
  retrieve: async (environment, sessionId) => {
    const session = byId.get(sessionId);
    assert.ok(session && session.environment === environment);
    return { ...session };
  },
};
const run = (r: CheckoutRequest) => coordinateCheckout(r, store, provider);

const a = request(122, "concurrent");
const b = request(123, "concurrent");
const concurrent = await Promise.all([run(a), run(b)]);
assert.equal(concurrent[0]!.id, concurrent[1]!.id);
assert.equal(byKey.size, 1);
const beforeConflict = createCalls;
await assert.rejects(
  run({ ...b, parameters: { ...b.parameters, quantity: 2 } }),
  /Checkout parameters changed/,
);
assert.equal(createCalls, beforeConflict);

loseResponse = true;
await assert.rejects(run(request(124, "lost")), /Response lost/);
assert.equal(byKey.size, 2);
const recovered = await run(request(125, "lost"));
assert.equal(byKey.size, 2);
const beforeRetrieve = createCalls;
assert.equal((await run(request(126, "lost"))).id, recovered.id);
assert.equal(createCalls, beforeRetrieve);

const expired = byId.get(recovered.id)!;
expired.status = "expired";
assert.equal((await run(request(127, "lost"))).status, "expired");
const replacement = await run(request(128, "lost"));
assert.notEqual(replacement.id, recovered.id);
assert.equal(byKey.size, 3);
byId.get(replacement.id)!.status = "complete";
const complete = await run(request(129, "lost"));
assert.equal(complete.status, "complete");
assert.equal(complete.clientSecret, null);
assert.equal((await run(request(130, "lost"))).id, replacement.id);

const unbound = request(131, "old-unbound");
await store.reserve(unbound);
await sql(
  `UPDATE payment_candidate.checkout_intents SET created_at = now() - interval '2 hours' WHERE intent_id = ${q(unbound.intentId)}`,
);
const beforeOld = createCalls;
await assert.rejects(run(request(132, "old-unbound")), /requires reconciliation/);
assert.equal(createCalls, beforeOld);

const sandbox = { ...a, intentId: id(133), environment: "sandbox" as const };
assert.notEqual((await run(sandbox)).id, concurrent[0]!.id);
assert.equal(byKey.size, 4);
await assert.rejects(
  store.bind(concurrent[0]!.reservationId, "live", replacement.id),
  /binding conflict|duplicate key/,
);
console.log(
  "PASS: application checkout concurrency, lost response, immutable parameters, duplicate binding, expiry, completed sessions and bounded retry",
);

const dailyUser = id(161);
const dailyIntent = id(162);
const dailyParams = buildReportCheckoutParameters(
  {
    priceId: "report_combined_daily",
    date: "2026-12-14",
    returnUrl: "https://ukstats.co.uk/reports",
  },
  dailyUser,
  "cus_e2e",
  {
    id: "price_e2e",
    lookupKey: "report_combined_daily",
    currency: "gbp",
    amount: 75,
    active: true,
    interval: null,
    intervalCount: 1,
  },
  "2026-12-14",
);
const dailyRequest: CheckoutRequest = {
  intentId: dailyIntent,
  userId: dailyUser,
  environment: "sandbox",
  product: "report",
  scope: "daily-2026-12-14",
  parameters: dailyParams,
};
let created = 0;
const raw = {
  id: "cs_e2e",
  livemode: false,
  metadata: { checkout_reservation_id: dailyIntent },
  status: "open" as const,
  client_secret: "synthetic-secret",
};
const adapter = stripeCheckoutAdapter((environment) => {
  assert.equal(environment, "sandbox");
  return {
    create: async (params, options) => {
      assert.equal(params.customer, "cus_e2e");
      assert.equal(params.metadata?.["checkout_reservation_id"], dailyIntent);
      assert.equal(options.idempotencyKey, "checkout:sandbox:" + dailyIntent);
      created++;
      throw new Error("Synthetic response lost");
    },
    retrieve: async () => raw,
  };
});
await assert.rejects(coordinateCheckout(dailyRequest, store, adapter), /Synthetic response lost/);
assert.equal(created, 1);
const reservation = {
  id: dailyIntent,
  environment: "sandbox" as const,
  customerId: "cus_e2e",
  userId: dailyUser,
  lineItems: [{ price: "price_e2e", quantity: 1 }],
};
const recoveredDaily: DailySettlement = {
  ...(await adapter.retrieve("sandbox", raw.id)),
  customerId: reservation.customerId,
  userId: dailyUser,
  lineItems: reservation.lineItems,
  status: "complete",
  mode: "payment",
  paymentStatus: "paid",
  amount: 75,
  currency: "gbp",
};
await reconcileUnboundCheckout(reservation, raw.id, async () => recoveredDaily, store);
const event = { id: "evt_e2e", environment: "sandbox" as const, sessionId: raw.id };
const fulfill = async (e: VerifiedEvent, session: DailySettlement) => {
  const args = [
    q(e.environment),
    q(e.id),
    q(session.reservationId),
    q(session.id),
    q(session.customerId),
    q(session.status),
    q(session.paymentStatus),
    String(session.amount),
    q(session.currency ?? ""),
  ];
  return (await sql(`SELECT payment_candidate.fulfill_daily_report(${args.join(",")})`)) === "t";
};
const settle = (snapshot: DailySettlement, e = event) =>
  settleDailyReport(e, reservation, async () => snapshot, fulfill);
await assert.rejects(settle({ ...recoveredDaily, paymentStatus: "unpaid" }), /Unverified/);
await assert.rejects(
  settle({ ...recoveredDaily, lineItems: [{ price: "wrong_price", quantity: 1 }] }),
  /Unverified/,
);
assert.equal(
  await sql("SELECT count(*) FROM payment_candidate.webhook_receipts WHERE event_id='evt_e2e'"),
  "0",
);
assert.equal(await settle(recoveredDaily), "fulfilled");
assert.equal(await settle(recoveredDaily), "duplicate");
assert.equal(await settle(recoveredDaily, { ...event, id: "evt_e2e_replay" }), "duplicate");
assert.equal(
  await sql(
    "SELECT count(*) FROM payment_candidate.fulfilled_reports WHERE session_id='cs_e2e' AND environment='sandbox'",
  ),
  "1",
);
assert.equal(
  await sql(
    "SELECT count(*) FROM payment_candidate.fulfilled_reports WHERE session_id='cs_e2e' AND environment='live'",
  ),
  "0",
);
assert.equal(created, 1);
console.log(
  "PASS: report checkout builder, SDK adapter, lost response recovery and verified atomic settlement",
);

await assert.rejects(
  coordinateCheckout({ ...dailyRequest, intentId: id(185) }, store, adapter),
  /one_daily_report_purchase/,
);
assert.equal(created, 1);
console.log("PASS: repeat fulfilled report checkout blocked before provider creation");

// One existing synthetic sandbox allocation plus eight legacy allocations leaves one slot.
await sql(
  "UPDATE payment_candidate.founding_inventory SET legacy_count=8 WHERE environment='sandbox'",
);
const foundingStore: CheckoutStore = {
  ...store,
  reserve: async (r) => {
    assert.equal(r.product, "rent");
    assert.equal(r.scope, "subscription");
    const args = [
      q(r.intentId),
      q(r.userId),
      q(r.environment),
      q(JSON.stringify(r.parameters)) + "::jsonb",
    ];
    const result = await sql(
      `SELECT payment_candidate.founding_checkout_reservation(${args.join(",")})`,
    );
    return JSON.parse(result);
  },
};
const observed = new Map<string, Record<string, unknown>>();
const foundingProvider: CheckoutProvider = {
  ...provider,
  create: async (env, params, key, reservationId) => {
    observed.set(reservationId, params);
    return provider.create(env, params, key, reservationId);
  },
};
const foundingRequest = (n: number, user: number): CheckoutRequest => ({
  intentId: id(n),
  userId: id(user),
  environment: "sandbox",
  product: "rent",
  scope: "subscription",
  parameters: { mode: "subscription", line_items: [{ price: "synthetic-rent", quantity: 1 }] },
});
const firstFounding = foundingRequest(186, 188);
const secondFounding = foundingRequest(187, 189);
const founding = await Promise.all([
  coordinateCheckout(firstFounding, foundingStore, foundingProvider),
  coordinateCheckout(secondFounding, foundingStore, foundingProvider),
]);
assert.equal(observed.size, 2);
const discounted = [...observed.values()].filter((params) => "discounts" in params);
assert.equal(discounted.length, 1);
assert.deepEqual(discounted[0]?.["discounts"], [{ coupon: "rent_founding_25" }]);
const beforeFoundingRetry = createCalls;
assert.equal(
  (
    await coordinateCheckout(
      { ...firstFounding, intentId: id(190) },
      foundingStore,
      foundingProvider,
    )
  ).id,
  founding[0]!.id,
);
assert.equal(createCalls, beforeFoundingRetry);
assert.equal(
  await sql(
    "SELECT count(*) FROM payment_candidate.checkout_intents WHERE environment='sandbox' AND product='rent' AND state <> 'abandoned' AND request_parameters->'discounts' = '[{\"coupon\":\"rent_founding_25\"}]'::jsonb",
  ),
  "2",
);
console.log("PASS: concurrent founding allocation and persisted provider parameters");
