#!/usr/bin/env bash
set -euo pipefail

# Use only the ephemeral service container supplied by this workflow.
container_id="${1:?CI PostgreSQL service container ID required}"
psql_ci() {
  docker exec -i "$container_id" psql -X -v ON_ERROR_STOP=1 -U postgres -d payment_candidate
}

psql_ci < tests/payment-candidate/schema.sql
psql_ci < tests/payment-candidate/regression.sql

event_worker() {
  psql_ci <<'SQL'
BEGIN;
INSERT INTO payment_candidate.synthetic_effects(environment, event_id)
SELECT 'live', 'evt_concurrent'
WHERE payment_candidate.claim_event('live', 'evt_concurrent');
SELECT pg_sleep(0.4);
COMMIT;
SQL
}

checkout_worker() {
  local intent_id="$1"
  psql_ci <<SQL
BEGIN;
INSERT INTO payment_candidate.checkout_intents(intent_id, user_id, environment, product, purchase_scope)
VALUES ('$intent_id', '00000000-0000-4000-8000-000000000001', 'live', 'report', '2026-01-01')
ON CONFLICT DO NOTHING;
SELECT pg_sleep(0.4);
COMMIT;
SQL
}

event_worker &
first=$!
event_worker &
second=$!
wait "$first"
wait "$second"

checkout_worker 00000000-0000-4000-8000-000000000011 &
first=$!
checkout_worker 00000000-0000-4000-8000-000000000012 &
second=$!
wait "$first"
wait "$second"

psql_ci <<'SQL'
DO $$
BEGIN
  IF (SELECT count(*) FROM payment_candidate.synthetic_effects WHERE event_id = 'evt_concurrent') <> 1 THEN
    RAISE EXCEPTION 'Concurrent event duplicated or lost';
  END IF;
  IF (SELECT count(*) FROM payment_candidate.checkout_intents WHERE state = 'open') <> 1 THEN
    RAISE EXCEPTION 'Concurrent checkout reservation duplicated or lost';
  END IF;
END $$;

-- Reconciled closed intents do not block deliberately new purchases.
UPDATE payment_candidate.checkout_intents SET state = 'completed';
INSERT INTO payment_candidate.checkout_intents(intent_id, user_id, environment, product, purchase_scope)
VALUES
  ('00000000-0000-4000-8000-000000000013', '00000000-0000-4000-8000-000000000001', 'live', 'report', '2026-01-01'),
  ('00000000-0000-4000-8000-000000000014', '00000000-0000-4000-8000-000000000001', 'sandbox', 'report', '2026-01-01');
DO $$
BEGIN
  IF (SELECT count(*) FROM payment_candidate.checkout_intents WHERE state = 'open') <> 2 THEN
    RAISE EXCEPTION 'Intent lifecycle or environment separation failed';
  END IF;
END $$;
\echo PASS: concurrent event and checkout claims, intent lifecycle and environment separation
SQL

psql_ci < tests/payment-candidate/reconciliation.sql
psql_ci < tests/payment-candidate/reconciliation-regression.sql

# The two callers must receive the same reservation ID, not merely avoid duplicate rows.
workdir="$(mktemp -d)"
trap 'rm -rf "$workdir"' EXIT
reserve_worker() {
  local intent_id="$1"
  docker exec -i "$container_id" psql -X -qAt -v ON_ERROR_STOP=1 -U postgres -d payment_candidate <<SQL
BEGIN;
SELECT payment_candidate.reserve_checkout(
  '$intent_id', '00000000-0000-4000-8000-000000000039', 'live', 'sponsor', 'subscription'
);
SELECT pg_sleep(0.4);
COMMIT;
SQL
}
reserve_worker 00000000-0000-4000-8000-000000000039 > "$workdir/first" &
first=$!
reserve_worker 00000000-0000-4000-8000-000000000040 > "$workdir/second" &
second=$!
wait "$first"
wait "$second"
first_id="$(grep -E '^[0-9a-f-]{36}$' "$workdir/first")"
second_id="$(grep -E '^[0-9a-f-]{36}$' "$workdir/second")"
test "$first_id" = "$second_id"
echo "PASS: independent concurrent callers received the same checkout reservation"
