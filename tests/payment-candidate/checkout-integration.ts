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
