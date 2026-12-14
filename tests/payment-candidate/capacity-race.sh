#!/usr/bin/env bash
set -euo pipefail
container_id="${1:?Disposable PostgreSQL container required}"
psql_ci() {
  docker exec -i "$container_id" psql -XqAt -v ON_ERROR_STOP=1 -U postgres -d payment_candidate
}
workdir="$(mktemp -d)"
trap 'rm -rf "$workdir"' EXIT
worker() {
  local intent="$1"
  local uid="$2"
  psql_ci <<SQL
BEGIN;
SELECT payment_candidate.reserve_capped_sponsor('$intent', '$uid', 'live',
  'sponsor_network_title_monthly', '{"price":"synthetic-title"}');
SELECT pg_sleep(0.4);
COMMIT;
SQL
}
worker 00000000-0000-4000-8000-000000000143 00000000-0000-4000-8000-000000000144 >"$workdir/a" 2>&1 &
a=$!
worker 00000000-0000-4000-8000-000000000145 00000000-0000-4000-8000-000000000146 >"$workdir/b" 2>&1 &
b=$!
success=0
if wait "$a"; then success=$((success+1)); fi
if wait "$b"; then success=$((success+1)); fi
test "$success" -eq 1
grep -q 'Sponsorship capacity exhausted' "$workdir/a" "$workdir/b"
psql_ci <<'SQL'
DO $$
DECLARE
  winner payment_candidate.checkout_intents%ROWTYPE;
BEGIN
  IF (SELECT count(*) FROM payment_candidate.capacity_claims
    WHERE environment = 'live' AND plan = 'sponsor_network_title_monthly') <> 1 THEN
    RAISE EXCEPTION 'Title capacity oversold';
  END IF;
  SELECT i.* INTO STRICT winner FROM payment_candidate.checkout_intents i
    JOIN payment_candidate.capacity_claims c USING (intent_id)
    WHERE c.environment = 'live' AND c.plan = 'sponsor_network_title_monthly';
  IF payment_candidate.reserve_capped_sponsor(
    '00000000-0000-4000-8000-000000000147', winner.user_id, 'live',
    'sponsor_network_title_monthly', winner.request_parameters
  ) <> winner.intent_id THEN RAISE EXCEPTION 'Retry consumed another slot'; END IF;
  PERFORM payment_candidate.reserve_capped_sponsor(
    '00000000-0000-4000-8000-000000000148', winner.user_id, 'sandbox',
    'sponsor_network_title_monthly', winner.request_parameters
  );
  IF (SELECT count(*) FROM payment_candidate.capacity_claims) <> 2 THEN
    RAISE EXCEPTION 'Sandbox capacity not isolated';
  END IF;
END $$;
SQL
echo "PASS: competing title sponsorship reservations, capacity limit, retry reuse and environment isolation"
