-- Disposable database only. Use the original repository migrations before this script.
INSERT INTO public.rent_channels (user_id, slug, display_name) VALUES
  ('00000000-0000-4000-8000-000000000101', 'live-fixture', 'Live'),
  ('00000000-0000-4000-8000-000000000102', 'sandbox-fixture', 'Sandbox'),
  ('00000000-0000-4000-8000-000000000103', 'manual-fixture', 'Manual'),
  ('00000000-0000-4000-8000-000000000104', 'ambiguous-fixture', 'Ambiguous'),
  ('00000000-0000-4000-8000-000000000105', 'expired-fixture', 'Expired');
INSERT INTO public.rent_entitlements
  (user_id, source, environment, active, max_countries, ai_presenter,
   stripe_subscription_id, stripe_customer_id, expires_at)
VALUES
  ('00000000-0000-4000-8000-000000000101', 'stripe', 'live', true, 4, true, 'sub_live', 'cus_live', NULL),
  ('00000000-0000-4000-8000-000000000102', 'stripe', 'sandbox', true, 2, false, 'sub_test', 'cus_test', NULL),
  ('00000000-0000-4000-8000-000000000103', 'manual', NULL, true, 7, true, NULL, NULL, NULL),
  ('00000000-0000-4000-8000-000000000104', 'stripe', NULL, true, 1, false, 'sub_unknown', 'cus_unknown', NULL),
  ('00000000-0000-4000-8000-000000000105', 'manual', NULL, true, 1, false, NULL, NULL, now() - interval '1 day');

-- Reproduce the original unscoped service RPC on the actual checked-in SQL.
DO $$
BEGIN
  IF (SELECT count(*) FROM public.get_public_rent_channel('sandbox-fixture')) <> 1 THEN
    RAISE EXCEPTION 'Expected original sandbox exposure reproduction';
  END IF;
END $$;
\echo PASS: original repository RPC accepts sandbox entitlement

CREATE TEMP TABLE original_entitlements AS SELECT * FROM public.rent_entitlements;
CREATE TEMP TABLE original_channels AS SELECT * FROM public.rent_channels;

BEGIN;
CREATE SCHEMA payment_migration_candidate;
REVOKE ALL ON SCHEMA payment_migration_candidate FROM PUBLIC;
CREATE TABLE payment_migration_candidate.scoped_entitlements (
  LIKE public.rent_entitlements INCLUDING DEFAULTS INCLUDING CONSTRAINTS,
  scope text NOT NULL CHECK (scope IN ('live', 'sandbox', 'manual')),
  PRIMARY KEY (user_id, scope)
);

-- Classify only structurally unambiguous rows. Provider truth still requires reconciliation.
CREATE TABLE payment_migration_candidate.quarantine AS
SELECT e.* FROM public.rent_entitlements e
WHERE NOT (
  (source = 'manual' AND environment IS NULL
    AND stripe_subscription_id IS NULL AND stripe_customer_id IS NULL)
  OR (source = 'stripe' AND COALESCE(environment IN ('live', 'sandbox'), false)
    AND COALESCE(length(stripe_subscription_id) > 0, false)
    AND COALESCE(length(stripe_customer_id) > 0, false))
);
INSERT INTO payment_migration_candidate.scoped_entitlements
SELECT e.*, CASE WHEN source = 'manual' THEN 'manual' ELSE environment END
FROM public.rent_entitlements e
WHERE NOT EXISTS (
  SELECT 1 FROM payment_migration_candidate.quarantine q WHERE q.user_id = e.user_id
);

-- Shadow eligibility only: no replacement of existing RPC or selection of manual/live precedence.
CREATE VIEW payment_migration_candidate.public_eligible AS
SELECT user_id, scope FROM payment_migration_candidate.scoped_entitlements
WHERE scope IN ('live', 'manual') AND active
  AND (expires_at IS NULL OR expires_at > now());
REVOKE ALL ON ALL TABLES IN SCHEMA payment_migration_candidate FROM PUBLIC;

DO $$
BEGIN
  IF (SELECT count(*) FROM payment_migration_candidate.scoped_entitlements) <> 4
     OR (SELECT count(*) FROM payment_migration_candidate.quarantine) <> 1 THEN
    RAISE EXCEPTION 'Backfill row accounting failed';
  END IF;
  IF EXISTS (
    SELECT 1 FROM payment_migration_candidate.scoped_entitlements s
    JOIN original_entitlements o USING (user_id)
    WHERE to_jsonb(s) - 'scope' <> to_jsonb(o)
  ) THEN RAISE EXCEPTION 'Backfill changed original customer or feature data'; END IF;
  IF (SELECT count(*) FROM payment_migration_candidate.public_eligible) <> 2 THEN
    RAISE EXCEPTION 'Sandbox, ambiguous or expired entitlement leaked into eligibility';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM payment_migration_candidate.scoped_entitlements
    WHERE stripe_customer_id = 'cus_live' AND max_countries = 4 AND ai_presenter
  ) THEN RAISE EXCEPTION 'Paid customer features not preserved'; END IF;
END $$;

INSERT INTO payment_migration_candidate.scoped_entitlements
  (user_id, source, environment, active, scope, stripe_subscription_id, stripe_customer_id)
VALUES
  ('00000000-0000-4000-8000-000000000101', 'stripe', 'sandbox', true, 'sandbox', 'sub_test_2', 'cus_test_2');
UPDATE payment_migration_candidate.scoped_entitlements SET active = false
WHERE user_id = '00000000-0000-4000-8000-000000000101' AND scope = 'sandbox';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM payment_migration_candidate.public_eligible
    WHERE user_id = '00000000-0000-4000-8000-000000000101' AND scope = 'live'
  ) THEN RAISE EXCEPTION 'Sandbox cancellation affected live access'; END IF;
  IF has_schema_privilege('authenticated', 'payment_migration_candidate', 'USAGE')
     OR has_table_privilege('anon', 'payment_migration_candidate.quarantine', 'SELECT') THEN
    RAISE EXCEPTION 'Private shadow data exposed'; END IF;
END $$;
\echo PASS: legacy backfill accounting, feature preservation, quarantine and scoped access
ROLLBACK;

DO $$
BEGIN
  IF to_regnamespace('payment_migration_candidate') IS NOT NULL
     OR EXISTS ((SELECT * FROM public.rent_entitlements EXCEPT SELECT * FROM original_entitlements)
       UNION ALL (SELECT * FROM original_entitlements EXCEPT SELECT * FROM public.rent_entitlements))
     OR EXISTS ((SELECT * FROM public.rent_channels EXCEPT SELECT * FROM original_channels)
       UNION ALL (SELECT * FROM original_channels EXCEPT SELECT * FROM public.rent_channels))
  THEN RAISE EXCEPTION 'Shadow migration rollback changed original schema or data'; END IF;
  IF (SELECT count(*) FROM public.get_public_rent_channel('live-fixture')) <> 1 THEN
    RAISE EXCEPTION 'Original RPC no longer works'; END IF;
END $$;
\echo PASS: original repository schema, rows and service RPC preserved after rollback
