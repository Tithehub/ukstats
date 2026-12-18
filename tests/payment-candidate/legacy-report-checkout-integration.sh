#!/usr/bin/env bash
# Isolated CI only. Import synthetic original-schema receipts, not production data.
set -euo pipefail
container="${1:?Disposable PostgreSQL container required}"
[[ "$container" =~ ^[a-f0-9]{12,64}$ ]]
legacy() {
  docker exec -i "$container" psql -XqAt -v ON_ERROR_STOP=1 -U postgres -d legacy_candidate
}
candidate() {
  docker exec -i "$container" psql -XqAt -v ON_ERROR_STOP=1 -U postgres -d payment_candidate
}
workdir="$(mktemp -d)"
trap 'rm -rf "$workdir"' EXIT
legacy > "$workdir/keys.csv" <<'SQL'
BEGIN;
INSERT INTO public.report_purchases (user_id,edition,report_date,stripe_session_id,environment)
VALUES
 ('00000000-0000-4000-8000-000000000231','uk','2026-12-12','cs_import_uk','live'),
 ('00000000-0000-4000-8000-000000000231','global','2026-12-12','cs_import_global','live'),
 ('00000000-0000-4000-8000-000000000231','global','2026-12-13','cs_import_sandbox','sandbox'),
 ('00000000-0000-4000-8000-000000000232','global','2026-12-12','cs_import_unknown','unknown');
COPY (
 SELECT DISTINCT environment,user_id,report_date FROM public.report_purchases
 WHERE environment IN ('live','sandbox') AND length(stripe_session_id)>0
) TO STDOUT WITH (FORMAT csv);
ROLLBACK;
SQL
test "$(wc -l < "$workdir/keys.csv")" -eq 2
candidate <<'SQL'
CREATE TABLE payment_candidate.legacy_report_keys (
 environment text NOT NULL CHECK (environment IN ('live','sandbox')),
 user_id uuid NOT NULL,
 report_date date NOT NULL,
 PRIMARY KEY (environment,user_id,report_date)
);
REVOKE ALL ON payment_candidate.legacy_report_keys FROM PUBLIC;
SQL
docker exec -i "$container" psql -XqAt -v ON_ERROR_STOP=1 -U postgres -d payment_candidate   -c 'COPY payment_candidate.legacy_report_keys FROM STDIN WITH (FORMAT csv)' < "$workdir/keys.csv"
candidate <<'SQL'
-- Reproduce the gap in the reservation store, then roll back the attempted purchase.
BEGIN;
DO $$
DECLARE
 uid uuid := '00000000-0000-4000-8000-000000000231';
 params jsonb := '{"mode":"payment","metadata":{"kind":"report","edition":"global","reportDate":"2026-12-12"}}';
BEGIN
 PERFORM payment_candidate.reserve_bound_checkout(
  '00000000-0000-4000-8000-000000000233',uid,'live','report','daily-2026-12-12',params);
 IF NOT EXISTS (SELECT 1 FROM payment_candidate.checkout_intents WHERE intent_id='00000000-0000-4000-8000-000000000233')
 THEN RAISE EXCEPTION 'Expected prior legacy checkout gap'; END IF;
END $$;
ROLLBACK;

CREATE FUNCTION payment_candidate.guard_legacy_report_purchase()
RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog AS $$
BEGIN
 IF NEW.state='open' AND NEW.product='report' AND NEW.request_parameters->'metadata'->>'kind'='report'
 AND EXISTS (SELECT 1 FROM payment_candidate.legacy_report_keys
  WHERE environment=NEW.environment AND user_id=NEW.user_id
  AND report_date=(NEW.request_parameters->'metadata'->>'reportDate')::date)
 THEN RAISE EXCEPTION 'Legacy report already purchased'; END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION payment_candidate.guard_legacy_report_purchase() FROM PUBLIC;
CREATE TRIGGER guard_legacy_report_purchase
BEFORE INSERT OR UPDATE OF request_parameters, user_id, environment, product, state
ON payment_candidate.checkout_intents FOR EACH ROW
EXECUTE FUNCTION payment_candidate.guard_legacy_report_purchase();

DO $$
DECLARE
 uid uuid := '00000000-0000-4000-8000-000000000231';
 params jsonb := '{"mode":"payment","metadata":{"kind":"report","edition":"global","reportDate":"2026-12-12"}}';
 other_date jsonb := jsonb_set(params,'{metadata,reportDate}','"2026-12-13"');
BEGIN
 BEGIN
  PERFORM payment_candidate.reserve_bound_checkout(
   '00000000-0000-4000-8000-000000000233',uid,'live','report','alternate-scope',params);
  RAISE EXCEPTION 'Expected legacy purchase rejection';
 EXCEPTION WHEN raise_exception THEN
  IF SQLERRM <> 'Legacy report already purchased' THEN RAISE; END IF;
 END;
 IF EXISTS (SELECT 1 FROM payment_candidate.checkout_intents WHERE intent_id='00000000-0000-4000-8000-000000000233')
 THEN RAISE EXCEPTION 'Rejected legacy checkout left a reservation'; END IF;
 PERFORM payment_candidate.reserve_bound_checkout(
  '00000000-0000-4000-8000-000000000234',uid,'sandbox','report','daily-2026-12-12',params);
 PERFORM payment_candidate.reserve_bound_checkout(
  '00000000-0000-4000-8000-000000000235',uid,'live','report','daily-2026-12-13',other_date);
 BEGIN
  PERFORM payment_candidate.reserve_bound_checkout(
   '00000000-0000-4000-8000-000000000236',uid,'sandbox','report','daily-2026-12-13',other_date);
  RAISE EXCEPTION 'Expected sandbox legacy purchase rejection';
 EXCEPTION WHEN raise_exception THEN
  IF SQLERRM <> 'Legacy report already purchased' THEN RAISE; END IF;
 END;
 IF (SELECT count(*) FROM payment_candidate.legacy_report_keys)<>2 THEN RAISE EXCEPTION 'Legacy keys changed'; END IF;
END $$;
SQL
test "$(legacy <<'SQL'
SELECT count(*) FROM public.report_purchases;
SQL
)" -eq 0
echo "PASS: original-schema legacy keys imported into isolated checkout guard; duplicate rejected, environment and dates preserved"
