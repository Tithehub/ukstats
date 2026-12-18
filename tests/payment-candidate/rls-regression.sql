-- Disposable role and RLS model, not the production Supabase auth schema.
BEGIN;
CREATE ROLE candidate_authenticated NOLOGIN;
CREATE ROLE candidate_admin NOLOGIN;
GRANT USAGE ON SCHEMA payment_candidate TO candidate_authenticated, candidate_admin;

ALTER TABLE payment_candidate.entitlements ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON payment_candidate.entitlements TO candidate_authenticated;
GRANT SELECT, INSERT, UPDATE ON payment_candidate.entitlements TO candidate_admin;
-- The CI harness supplies a synthetic identity. Production must use trusted auth.uid().
CREATE POLICY candidate_owner_read ON payment_candidate.entitlements
FOR SELECT TO candidate_authenticated
USING (user_id = NULLIF(current_setting('candidate.test_uid', true), '')::uuid);
CREATE POLICY candidate_admin_read ON payment_candidate.entitlements
FOR SELECT TO candidate_admin USING (true);
CREATE POLICY candidate_admin_insert ON payment_candidate.entitlements
FOR INSERT TO candidate_admin WITH CHECK (scope = 'manual');
CREATE POLICY candidate_admin_update ON payment_candidate.entitlements
FOR UPDATE TO candidate_admin USING (scope = 'manual') WITH CHECK (scope = 'manual');

INSERT INTO payment_candidate.entitlements VALUES
  ('00000000-0000-4000-8000-000000000092', 'live', true),
  ('00000000-0000-4000-8000-000000000092', 'sandbox', false),
  ('00000000-0000-4000-8000-000000000093', 'manual', true);

SET LOCAL ROLE candidate_authenticated;
SELECT set_config('candidate.test_uid', '00000000-0000-4000-8000-000000000092', true);
DO $$
BEGIN
  IF (SELECT count(*) FROM payment_candidate.entitlements) <> 2 THEN
    RAISE EXCEPTION 'Owner cannot see exactly their own entitlements';
  END IF;
  IF EXISTS (SELECT 1 FROM payment_candidate.entitlements
    WHERE user_id = '00000000-0000-4000-8000-000000000093') THEN
    RAISE EXCEPTION 'Cross-account read';
  END IF;
  IF has_table_privilege(current_user, 'payment_candidate.entitlements', 'UPDATE')
     OR has_function_privilege(current_user, 'payment_candidate.claim_event(text,text)', 'EXECUTE') THEN
    RAISE EXCEPTION 'Owner can modify payment state';
  END IF;
END $$;
RESET ROLE;

SET LOCAL ROLE candidate_admin;
DO $$
DECLARE changed integer;
BEGIN
  UPDATE payment_candidate.entitlements SET active = false
    WHERE user_id = '00000000-0000-4000-8000-000000000092' AND scope = 'live';
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 0 THEN RAISE EXCEPTION 'Manual admin modified provider entitlement'; END IF;
  UPDATE payment_candidate.entitlements SET active = false
    WHERE user_id = '00000000-0000-4000-8000-000000000093' AND scope = 'manual';
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 1 THEN RAISE EXCEPTION 'Manual admin update failed'; END IF;
END $$;
RESET ROLE;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM payment_candidate.entitlements
    WHERE user_id = '00000000-0000-4000-8000-000000000092' AND scope = 'live' AND active)
  THEN RAISE EXCEPTION 'Provider entitlement was altered'; END IF;
END $$;
ROLLBACK;
\echo PASS: isolated owner RLS, cross-account exclusion, manual-only admin writes and rollback
