-- The candidate was committed in the disposable database; validate then rehearse removal.
DO $$
BEGIN
  IF (SELECT count(*) FROM payment_shadow.original_entitlements) <> 7
     OR (SELECT count(*) FROM payment_shadow.scoped_entitlements) <> 6
     OR (SELECT count(*) FROM payment_shadow.review_queue) <> 3 THEN
    RAISE EXCEPTION 'Unexpected migration accounting';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM payment_shadow.review_queue WHERE stripe_customer_id = 'cus_residual'
      AND reason = 'manual_with_residual_billing'
  ) OR NOT EXISTS (
    SELECT 1 FROM payment_shadow.scoped_entitlements WHERE scope = 'manual'
      AND user_id = '00000000-0000-4000-8000-000000000106'
      AND active AND max_countries = 9 AND ai_presenter
      AND stripe_customer_id IS NULL AND stripe_subscription_id IS NULL AND environment IS NULL
  ) THEN RAISE EXCEPTION 'Manual grant or original billing evidence lost'; END IF;
  IF EXISTS (
    SELECT 1 FROM payment_shadow.scoped_entitlements WHERE stripe_customer_id = 'cus_unknown'
  ) THEN RAISE EXCEPTION 'Ambiguous provider row promoted'; END IF;
  IF EXISTS (
    SELECT 1 FROM payment_shadow.scoped_entitlements s
    JOIN payment_shadow.original_entitlements o USING (user_id)
    WHERE s.scope IN ('live', 'sandbox') AND to_jsonb(s) - 'scope' <> to_jsonb(o)
  ) THEN RAISE EXCEPTION 'Provider customer record changed'; END IF;
END $$;
\echo PASS: committed shadow backfill preserves manual grants with residual metadata and original provider records

BEGIN;
INSERT INTO payment_shadow.scoped_entitlements
  (user_id, source, environment, active, scope, stripe_subscription_id, stripe_customer_id)
VALUES
  ('00000000-0000-4000-8000-000000000106', 'stripe', 'live', true, 'live', 'sub_shadow_106', 'cus_shadow_106'),
  ('00000000-0000-4000-8000-000000000107', 'stripe', 'live', true, 'live', 'sub_shadow_107', 'cus_shadow_107');

SET LOCAL ROLE service_role;
DO $$
BEGIN
  IF (SELECT count(*) FROM payment_shadow.get_public_rent_channel('live-fixture')) <> 1
     OR (SELECT count(*) FROM payment_shadow.get_public_rent_channel('manual-residual')
       WHERE max_countries = 9 AND ai_presenter) <> 1
     OR EXISTS (SELECT 1 FROM payment_shadow.get_public_rent_channel('manual-paused'))
     OR EXISTS (SELECT 1 FROM payment_shadow.get_public_rent_channel('sandbox-fixture'))
     OR EXISTS (SELECT 1 FROM payment_shadow.get_public_rent_channel('ambiguous-fixture'))
     OR EXISTS (SELECT 1 FROM payment_shadow.get_public_rent_channel('expired-fixture')) THEN
    RAISE EXCEPTION 'Scoped resolver precedence or access failed';
  END IF;
END $$;
RESET ROLE;
DO $$
BEGIN
  IF has_function_privilege('anon', 'payment_shadow.get_public_rent_channel(text)', 'EXECUTE')
     OR has_function_privilege('authenticated', 'payment_shadow.get_public_rent_channel(text)', 'EXECUTE')
     OR has_table_privilege('service_role', 'payment_shadow.original_entitlements', 'SELECT')
     OR has_table_privilege('service_role', 'payment_shadow.review_queue', 'SELECT') THEN
    RAISE EXCEPTION 'Shadow resolver grants are too broad';
  END IF;
END $$;
ROLLBACK;
\echo PASS: service-only resolver denies sandbox, preserves manual override and restricts archived customer records

CREATE TEMP TABLE shadow_rollback_snapshot AS SELECT * FROM payment_shadow.original_entitlements;
BEGIN;
DROP SCHEMA payment_shadow CASCADE;
COMMIT;
DO $$
BEGIN
  IF to_regnamespace('payment_shadow') IS NOT NULL
     OR EXISTS ((SELECT * FROM public.rent_entitlements EXCEPT SELECT * FROM shadow_rollback_snapshot)
       UNION ALL (SELECT * FROM shadow_rollback_snapshot EXCEPT SELECT * FROM public.rent_entitlements))
     OR (SELECT count(*) FROM public.get_public_rent_channel('manual-residual')) <> 1
  THEN RAISE EXCEPTION 'Committed shadow removal changed legacy data or resolver'; END IF;
END $$;
\echo PASS: committed shadow migration removed without changing legacy records or service RPC
