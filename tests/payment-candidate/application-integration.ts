import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import {
  reconcileRentSubscription,
  type ProviderSnapshot,
  type ReconciliationEvent,
  type ReconciliationStore,
} from "../../src/lib/payment-reconciliation-candidate";

import {
  reconcileCommercialSubscription,
  type CommercialStore,
} from "../../src/lib/commercial-reconciliation-candidate";

const container = process.argv[2];
assert.ok(container && /^[a-f0-9]{12,64}$/.test(container), "Expected disposable container ID");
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
const quote = (value: string) => "'" + value.replaceAll("'", "''") + "'";
const store: ReconciliationStore = {
  begin: (e) =>
    sql(
      `SELECT payment_candidate.begin_observation(${quote(e.environment)}, ${quote(e.subscriptionId)})`,
    ),
  apply: async (o) => {
    const args = [
      quote(o.environment),
      quote(o.eventId),
      quote(o.subscriptionId),
      `${quote(o.generation)}::bigint`,
      `${quote(o.userId)}::uuid`,
      `${quote(JSON.stringify(o.entitlement))}::jsonb`,
    ];
    const result = await sql(`SELECT payment_candidate.apply_rent_snapshot(${args.join(", ")})`);
    return result === "t";
  },
};
const uid = "00000000-0000-4000-8000-000000000071";
const now = new Date();
const end = Math.floor(now.getTime() / 1000) + 3600;
const event: ReconciliationEvent = {
  environment: "live",
  eventId: "evt_app_active",
  subscriptionId: "sub_app",
};
const snapshot: ProviderSnapshot = {
  environment: "live",
  subscriptionId: "sub_app",
  userId: uid,
  kind: "rent",
  status: "active",
  periodEnd: end,
  cancelAtPeriodEnd: true,
  items: [
    { lookup: "rent_stream_base_monthly", quantity: 1 },
    { lookup: "rent_extra_country_monthly", quantity: 2 },
    { lookup: "rent_ai_presenter_monthly", quantity: 1 },
  ],
};
const read = () =>
  sql(
    "SELECT entitlement FROM payment_candidate.subscription_observations WHERE environment='live' AND subscription_id='sub_app'",
  );
const access = () =>
  sql(
    `SELECT count(*) FROM payment_candidate.rent_public_access WHERE user_id=${quote(uid)}::uuid`,
  );
const reconcile = (e: ReconciliationEvent, s: ProviderSnapshot) =>
  reconcileRentSubscription(e, async () => s, store, now);

assert.equal(await reconcile(event, snapshot), "applied");
assert.equal(
  await reconcile(event, { ...snapshot, status: "canceled", periodEnd: null }),
  "duplicate",
);
const features = JSON.parse(await read());
assert.equal(features.max_countries, 3);
assert.equal(features.ai_presenter, true);
assert.equal(features.no_sponsor_box, false);
assert.equal(features.expires_at, new Date(end * 1000).toISOString());
assert.equal(await access(), "1");

const failing = { ...event, eventId: "evt_app_retry" };
await assert.rejects(
  reconcileRentSubscription(
    failing,
    async () => {
      throw new Error("provider offline");
    },
    store,
    now,
  ),
  /provider offline/,
);
assert.equal(
  await sql(
    "SELECT count(*) FROM payment_candidate.webhook_receipts WHERE event_id='evt_app_retry'",
  ),
  "0",
);
assert.equal(await reconcile(failing, snapshot), "applied");

let release!: (s: ProviderSnapshot) => void;
let started!: () => void;
const pending = new Promise<ProviderSnapshot>((resolve) => {
  release = resolve;
});
const ready = new Promise<void>((resolve) => {
  started = resolve;
});
const stale = { ...event, eventId: "evt_app_stale" };
const old = reconcileRentSubscription(
  stale,
  () => {
    started();
    return pending;
  },
  store,
  now,
);
await ready;
const canceled = { ...snapshot, status: "canceled", periodEnd: end - 7200 };
assert.equal(await reconcile({ ...event, eventId: "evt_app_cancel" }, canceled), "applied");
release(snapshot);
await assert.rejects(old, /Stale subscription observation/);
assert.equal(await access(), "0");
assert.equal(await reconcile(stale, canceled), "applied");
assert.equal(await access(), "0");

await assert.rejects(
  reconcile({ ...event, eventId: "evt_app_wrong" }, { ...snapshot, environment: "sandbox" }),
  /identity mismatch/,
);
assert.equal(
  await reconcile(
    { ...event, environment: "sandbox", eventId: "evt_app_sandbox" },
    { ...snapshot, environment: "sandbox" },
  ),
  "applied",
);
assert.equal(await access(), "0");
await sql(
  `INSERT INTO payment_candidate.entitlements VALUES (${quote(uid)}::uuid, 'manual', true)`,
);
assert.equal(await access(), "1");
await reconcile({ ...event, eventId: "evt_app_manual" }, canceled);
assert.equal(await access(), "1");

console.log(
  "PASS: application provider retrieval, duplicate event, provider failure/retry, concurrent stale observation, entitlement features, expiry, sandbox isolation and manual grant",
);

const commercialStore: CommercialStore = {
  begin: store.begin,
  apply: async (e, generation, user, projection) => {
    const args = [
      quote(e.environment),
      quote(e.eventId),
      quote(e.subscriptionId),
      `${quote(generation)}::bigint`,
      `${quote(user)}::uuid`,
      `${quote(JSON.stringify(projection))}::jsonb`,
    ];
    const result = await sql(
      `SELECT payment_candidate.apply_commercial_snapshot(${args.join(", ")})`,
    );
    return result === "t";
  },
};
const sponsorEvent: ReconciliationEvent = {
  environment: "live",
  eventId: "evt_sponsor_active",
  subscriptionId: "sub_sponsor_app",
};
const sponsor = {
  id: sponsorEvent.subscriptionId,
  livemode: true,
  customer: "cus_synthetic",
  status: "active",
  metadata: { userId: uid },
  cancel_at_period_end: false,
  items: { data: [{ price: { id: "price_synthetic", lookup_key: "sponsor_monthly" } }] },
};
const syncSponsor = (e: ReconciliationEvent, response: unknown) =>
  reconcileCommercialSubscription(e, "sponsor", async () => response, commercialStore, now);
assert.equal(await syncSponsor(sponsorEvent, sponsor), "applied");
assert.equal(await syncSponsor(sponsorEvent, sponsor), "duplicate");
const sponsorRead = () =>
  sql(
    "SELECT projection FROM payment_candidate.commercial_projections WHERE environment='live' AND subscription_id='sub_sponsor_app'",
  );
assert.equal(JSON.parse(await sponsorRead()).sponsorPlan, "sponsor");

let releaseSponsor!: (value: unknown) => void;
let sponsorStarted!: () => void;
const sponsorPending = new Promise<unknown>((resolve) => {
  releaseSponsor = resolve;
});
const sponsorReady = new Promise<void>((resolve) => {
  sponsorStarted = resolve;
});
const delayed = { ...sponsorEvent, eventId: "evt_sponsor_delayed" };
const delayedResult = reconcileCommercialSubscription(
  delayed,
  "sponsor",
  () => {
    sponsorStarted();
    return sponsorPending;
  },
  commercialStore,
  now,
);
await sponsorReady;
const canceledSponsor = { ...sponsor, status: "canceled" };
await syncSponsor({ ...sponsorEvent, eventId: "evt_sponsor_cancel" }, canceledSponsor);
releaseSponsor(sponsor);
await assert.rejects(delayedResult, /Stale subscription observation/);
assert.equal(JSON.parse(await sponsorRead()).active, false);
assert.equal(await syncSponsor(delayed, canceledSponsor), "applied");
await assert.rejects(
  syncSponsor(
    { ...sponsorEvent, eventId: "evt_sponsor_customer" },
    { ...sponsor, customer: "cus_other" },
  ),
  /Commercial subscription identity changed/,
);
assert.equal(JSON.parse(await sponsorRead()).customerId, "cus_synthetic");

const reportEvent = {
  ...sponsorEvent,
  eventId: "evt_report_active",
  subscriptionId: "sub_report_app",
};
const report = {
  ...sponsor,
  id: reportEvent.subscriptionId,
  status: "canceled",
  metadata: { userId: uid, kind: "report_sub", edition: "uk" },
  current_period_end: end,
  items: { data: [{ price: { id: "price_report", lookup_key: "report_uk_monthly" } }] },
};
const syncReport = (e: ReconciliationEvent, response: unknown, clock = now) =>
  reconcileCommercialSubscription(e, "report_sub", async () => response, commercialStore, clock);
assert.equal(await syncReport(reportEvent, report), "applied");
const reportRead = () =>
  sql(
    "SELECT projection FROM payment_candidate.commercial_projections WHERE environment='live' AND subscription_id='sub_report_app'",
  );
assert.equal(JSON.parse(await reportRead()).active, true);
assert.equal(JSON.parse(await reportRead()).edition, "uk");
await syncReport({ ...reportEvent, eventId: "evt_report_expired" }, report, new Date(end * 1000));
assert.equal(JSON.parse(await reportRead()).active, false);
await syncReport(
  { ...reportEvent, environment: "sandbox", eventId: "evt_report_sandbox" },
  { ...report, livemode: false },
);
assert.equal(JSON.parse(await reportRead()).active, false);
assert.equal(await access(), "1");

console.log(
  "PASS: commercial provider projections, duplicate events, concurrent stale observation, customer preservation, report expiry and environment separation",
);
