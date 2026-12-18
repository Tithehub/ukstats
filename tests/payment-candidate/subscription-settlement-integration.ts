import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import {
  settleSubscriptionCheckout,
  type SubscriptionCheckout,
} from "../../src/lib/subscription-settlement-candidate";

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
const q = (value: string) => "'" + value.replaceAll("'", "''") + "'";
const json = (value: unknown) => q(JSON.stringify(value)) + "::jsonb";
const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const now = new Date();
const end = Math.floor(now.getTime() / 1000) + 3600;

async function fixture(kind: SubscriptionCheckout["kind"], n: number, env: "live" | "sandbox") {
  const userId = id(n + 1);
  const intentId = id(n);
  const customerId = "cus_sub_" + n;
  const sessionId = "cs_sub_" + n;
  const subscriptionId = "sub_checkout_" + n;
  const lookup =
    kind === "rent"
      ? "rent_stream_base_monthly"
      : kind === "sponsor"
        ? "sponsor_monthly"
        : "report_combined_monthly";
  const items = [{ price: { id: "price_" + lookup, lookup_key: lookup }, quantity: 1 }];
  if (kind === "rent") {
    items.push({
      price: { id: "price_extra", lookup_key: "rent_extra_country_monthly" },
      quantity: 2,
    });
  }
  const lineItems = items.map((item) => ({ price: item.price.id, quantity: item.quantity }));
  const metadata = { userId, kind, ...(kind === "report_sub" ? { edition: "global" } : {}) };
  const reservation: SubscriptionCheckout = {
    id: intentId,
    environment: env,
    customerId,
    userId,
    kind,
    lineItems,
  };
  const params = { customer: customerId, mode: "subscription", metadata, line_items: lineItems };
  const product = kind === "report_sub" ? "report" : kind;
  await sql(
    `SELECT payment_candidate.reserve_bound_checkout(${q(intentId)},${q(userId)},${q(env)},${q(product)},'subscription',${json(params)})`,
  );
  await sql(
    `SELECT payment_candidate.bind_checkout_session(${q(intentId)},${q(env)},${q(sessionId)})`,
  );
  const event = { environment: env, eventId: "evt_sub_" + n, subscriptionId };
  const source = {
    session: {
      id: sessionId,
      environment: env,
      reservationId: intentId,
      customerId,
      userId,
      subscriptionId,
      mode: "subscription",
      status: "complete" as const,
      paymentStatus: "paid",
      lineItems,
      clientSecret: null,
    },
    subscription: {
      id: subscriptionId,
      livemode: env === "live",
      customer: customerId,
      status: "active",
      metadata: { userId, kind, edition: "global" as const },
      cancel_at_period_end: false,
      current_period_end: end,
      items: { data: items },
    },
  };
  const store: Parameters<typeof settleSubscriptionCheckout>[4] = {
    begin: (e) =>
      sql(`SELECT payment_candidate.begin_observation(${q(e.environment)},${q(e.subscriptionId)})`),
    apply: async (e, generation, user, projection) => {
      const args = [
        q(intentId),
        q(e.environment),
        q(e.eventId),
        q(sessionId),
        q(e.subscriptionId),
        q(generation) + "::bigint",
        q(user),
        q(customerId),
        json(lineItems),
        q(kind),
        json(projection),
      ];
      const result = await sql(
        `SELECT payment_candidate.settle_subscription_checkout(${args.join(",")})`,
      );
      return result === "t";
    },
  };
  const state = () =>
    sql(`SELECT state FROM payment_candidate.checkout_intents WHERE intent_id=${q(intentId)}`);
  const receipt = () =>
    sql(
      `SELECT count(*) FROM payment_candidate.webhook_receipts WHERE event_id=${q(event.eventId)}`,
    );
  const run = (response = source, e = event) =>
    settleSubscriptionCheckout(e, reservation, sessionId, async () => response, store, now);
  return { reservation, event, source, store, state, receipt, run };
}

const rent = await fixture("rent", 201, "live");
// Old projection-only route leaves the paid reservation open; rollback the reproduction.
await sql(`
BEGIN;
SELECT payment_candidate.begin_observation('live', 'sub_old_projection');
SELECT payment_candidate.apply_rent_snapshot('live', 'evt_old_projection', 'sub_old_projection',
  1, ${q(rent.reservation.userId)},
  '{"active":true,"max_countries":1,"all_countries":false,"ai_presenter":false,"no_sponsor_box":false,"expires_at":null}');
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM payment_candidate.checkout_intents WHERE intent_id=${q(rent.reservation.id)} AND state='open')
    THEN RAISE EXCEPTION 'Expected incomplete checkout'; END IF;
END $$;
ROLLBACK;
`);
console.log("PASS: reproduced projection-only settlement leaving checkout open");

await sql(
  `INSERT INTO payment_candidate.entitlements VALUES (${q(rent.reservation.userId)},'manual',true)`,
);
for (const f of [
  rent,
  await fixture("sponsor", 203, "live"),
  await fixture("report_sub", 205, "sandbox"),
]) {
  const source = f.source;
  for (const invalid of [
    { ...source, session: { ...source.session, paymentStatus: "unpaid" } },
    { ...source, subscription: { ...source.subscription, customer: "other" } },
    {
      ...source,
      subscription: { ...source.subscription, livemode: !source.subscription.livemode },
    },
  ]) {
    await assert.rejects(f.run(invalid), /Unverified subscription settlement/);
  }
  assert.equal(await f.state(), "open");
  assert.equal(await f.receipt(), "0");
  assert.equal(await f.run(), "applied");
  assert.equal(await f.state(), "completed");
  assert.equal(await f.receipt(), "1");
  assert.equal(await f.run(), "duplicate");
  assert.equal(
    await f.run(source, { ...f.event, eventId: f.event.eventId + "_again" }),
    "duplicate",
  );
}
assert.equal(await sql("SELECT count(*) FROM payment_candidate.subscription_settlements"), "3");
assert.equal(
  await sql(
    "SELECT entitlement->>'max_countries' FROM payment_candidate.subscription_observations WHERE environment='live' AND subscription_id='sub_checkout_201'",
  ),
  "3",
);
assert.equal(
  await sql(
    "SELECT projection->>'sponsorPlan' FROM payment_candidate.commercial_projections WHERE environment='live' AND subscription_id='sub_checkout_203'",
  ),
  "sponsor",
);
assert.equal(
  await sql(
    "SELECT count(*) FROM payment_candidate.commercial_projections WHERE environment='live' AND subscription_id='sub_checkout_205'",
  ),
  "0",
);
assert.equal(
  await sql(
    `SELECT active FROM payment_candidate.entitlements WHERE user_id=${q(rent.reservation.userId)} AND scope='manual'`,
  ),
  "t",
);
console.log(
  "PASS: atomic rent, sponsor and report subscription settlement, replays, ownership and environment isolation",
);

// Inject failure after existing projection/receipt write, before checkout completion.
const rollback = await fixture("rent", 207, "sandbox");
await sql(`
CREATE FUNCTION payment_candidate.reject_test_settlement() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN RAISE EXCEPTION 'Synthetic settlement insert failure'; END $$;
CREATE TRIGGER reject_test_settlement BEFORE INSERT ON payment_candidate.subscription_settlements
FOR EACH ROW EXECUTE FUNCTION payment_candidate.reject_test_settlement();
`);
await assert.rejects(rollback.run(), /Synthetic settlement insert failure/);
assert.equal(await rollback.state(), "open");
assert.equal(await rollback.receipt(), "0");
assert.equal(
  await sql(
    "SELECT count(*) FROM payment_candidate.subscription_observations WHERE subscription_id='sub_checkout_207' AND entitlement IS NOT NULL",
  ),
  "0",
);
await sql("DROP TRIGGER reject_test_settlement ON payment_candidate.subscription_settlements");
await sql("DROP FUNCTION payment_candidate.reject_test_settlement()");
assert.equal(await rollback.run(), "applied");
assert.equal(await rollback.state(), "completed");
assert.equal(await rollback.receipt(), "1");
console.log(
  "PASS: subscription settlement failure rolls back receipt, projection and checkout; retry succeeds",
);
