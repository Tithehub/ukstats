\set ON_ERROR_STOP on
-- All data is synthetic. The tests require a fresh, disposable database.

CREATE TEMP TABLE legacy_entitlements (user_id uuid PRIMARY KEY, scope text, active boolean);
INSERT INTO legacy_entitlements VALUES ('00000000-0000-4000-8000-000000000001', 'live', true);
INSERT INTO legacy_entitlements VALUES ('00000000-0000-4000-8000-000000000001', 'sandbox', false)
ON CONFLICT (user_id) DO UPDATE SET scope = EXCLUDED.scope, active = EXCLUDED.active;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM legacy_entitlements WHERE scope = 'live') THEN
    RAISE EXCEPTION 'Legacy overwrite reproduction failed';
  END IF;
END $$;

CREATE TABLE payment_candidate.synthetic_effects (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  environment text NOT NULL,
  event_id text NOT NULL
);
-- No unique event constraint on the effects table: the claim must do the work.
BEGIN;
INSERT INTO payment_candidate.synthetic_effects(environment, event_id)
SELECT 'live', 'evt_retry' WHERE payment_candidate.claim_event('live', 'evt_retry');
ROLLBACK;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM payment_candidate.webhook_receipts WHERE event_id = 'evt_retry')
     OR EXISTS (SELECT 1 FROM payment_candidate.synthetic_effects WHERE event_id = 'evt_retry') THEN
    RAISE EXCEPTION 'Rollback failed to release event claim and effect';
  END IF;
END $$;

BEGIN;
INSERT INTO payment_candidate.synthetic_effects(environment, event_id)
SELECT 'live', 'evt_retry' WHERE payment_candidate.claim_event('live', 'evt_retry');
INSERT INTO payment_candidate.synthetic_effects(environment, event_id)
SELECT 'live', 'evt_retry' WHERE payment_candidate.claim_event('live', 'evt_retry');
INSERT INTO payment_candidate.synthetic_effects(environment, event_id)
SELECT 'sandbox', 'evt_retry' WHERE payment_candidate.claim_event('sandbox', 'evt_retry');
COMMIT;

INSERT INTO payment_candidate.entitlements VALUES
  ('00000000-0000-4000-8000-000000000001', 'live', true),
  ('00000000-0000-4000-8000-000000000001', 'sandbox', true),
  ('00000000-0000-4000-8000-000000000001', 'manual', true);
UPDATE payment_candidate.entitlements SET active = false
WHERE user_id = '00000000-0000-4000-8000-000000000001' AND scope = 'sandbox';

CREATE ROLE candidate_untrusted NOLOGIN;

DO $$
BEGIN
  IF (SELECT count(*) FROM payment_candidate.synthetic_effects WHERE event_id = 'evt_retry') <> 2 THEN
    RAISE EXCEPTION 'Duplicate claim or environment separation failed';
  END IF;
  IF (SELECT count(*) FROM payment_candidate.entitlements WHERE active AND scope IN ('live', 'manual')) <> 2
     OR EXISTS (SELECT 1 FROM payment_candidate.entitlements WHERE active AND scope = 'sandbox') THEN
    RAISE EXCEPTION 'Entitlement cancellation isolation failed';
  END IF;
  IF has_schema_privilege('candidate_untrusted', 'payment_candidate', 'USAGE')
     OR has_table_privilege('candidate_untrusted', 'payment_candidate.webhook_receipts', 'INSERT')
     OR has_function_privilege('candidate_untrusted', 'payment_candidate.claim_event(text,text)', 'EXECUTE') THEN
    RAISE EXCEPTION 'Untrusted role can access candidate claims';
  END IF;
END $$;

\echo PASS: legacy overwrite, rollback and retry, duplicate event, environment isolation, untrusted role
