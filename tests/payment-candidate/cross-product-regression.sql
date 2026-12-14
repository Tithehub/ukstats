-- Disposable database only. Demonstrate the old asymmetric guard, then roll back.
BEGIN;
DO $$
DECLARE
  g bigint;
  uid uuid := '00000000-0000-4000-8000-000000000091';
BEGIN
  g := payment_candidate.begin_observation('live', 'sub_cross_repro');
  PERFORM payment_candidate.apply_commercial_snapshot(
    'live', 'evt_cross_repro_sponsor', 'sub_cross_repro', g, uid,
    '{"kind":"sponsor","customerId":"cus_repro","priceId":"sponsor_monthly","active":true,"cancelAtPeriodEnd":false,"periodStart":null,"periodEnd":null,"sponsorPlan":"sponsor"}'
  );
  g := payment_candidate.begin_observation('live', 'sub_cross_repro');
  IF NOT payment_candidate.apply_rent_snapshot(
    'live', 'evt_cross_repro_rent', 'sub_cross_repro', g, uid,
    '{"active":true,"max_countries":1,"all_countries":false,"ai_presenter":false,"no_sponsor_box":false,"expires_at":null}'
  ) THEN RAISE EXCEPTION 'Expected old cross-product write to succeed'; END IF;
  IF NOT EXISTS (
    SELECT 1 FROM payment_candidate.rent_public_access WHERE user_id = uid
  ) THEN RAISE EXCEPTION 'Expected old cross-product access defect'; END IF;
END $$;
ROLLBACK;
\echo PASS: reproduced asymmetric cross-product access and rolled back synthetic records

BEGIN;
CREATE FUNCTION payment_candidate.guard_rent_product()
RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog AS $$
BEGIN
  IF NEW.entitlement IS NOT NULL AND EXISTS (
    SELECT 1 FROM payment_candidate.commercial_projections
    WHERE environment = NEW.environment AND subscription_id = NEW.subscription_id
  ) THEN
    RAISE EXCEPTION 'Rented subscription identity changed';
  END IF;
  RETURN NEW;
END
$$;
CREATE TRIGGER guard_rent_product
BEFORE UPDATE OF entitlement ON payment_candidate.subscription_observations
FOR EACH ROW EXECUTE FUNCTION payment_candidate.guard_rent_product();
REVOKE ALL ON FUNCTION payment_candidate.guard_rent_product() FROM PUBLIC;
COMMIT;

-- Both writers lock the same observation row before updating their projections.
DO $$
DECLARE
  g bigint;
  uid uuid := '00000000-0000-4000-8000-000000000091';
  sponsor jsonb := '{"kind":"sponsor","customerId":"cus_repro","priceId":"sponsor_monthly","active":true,"cancelAtPeriodEnd":false,"periodStart":null,"periodEnd":null,"sponsorPlan":"sponsor"}';
  rent jsonb := '{"active":true,"max_countries":1,"all_countries":false,"ai_presenter":false,"no_sponsor_box":false,"expires_at":null}';
BEGIN
  g := payment_candidate.begin_observation('live', 'sub_cross_guard');
  PERFORM payment_candidate.apply_commercial_snapshot(
    'live', 'evt_cross_sponsor', 'sub_cross_guard', g, uid, sponsor
  );
  g := payment_candidate.begin_observation('live', 'sub_cross_guard');
  BEGIN
    PERFORM payment_candidate.apply_rent_snapshot(
      'live', 'evt_cross_rejected_rent', 'sub_cross_guard', g, uid, rent
    );
    RAISE EXCEPTION 'Expected rent rejection';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM <> 'Rented subscription identity changed' THEN RAISE; END IF;
  END;
  IF EXISTS (
    SELECT 1 FROM payment_candidate.webhook_receipts WHERE event_id = 'evt_cross_rejected_rent'
  ) OR EXISTS (
    SELECT 1 FROM payment_candidate.rent_public_access WHERE user_id = uid
  ) THEN RAISE EXCEPTION 'Rejected cross-product write leaked receipt or access'; END IF;
  IF NOT EXISTS (
    SELECT 1 FROM payment_candidate.commercial_projections
    WHERE subscription_id = 'sub_cross_guard' AND projection = sponsor
  ) THEN RAISE EXCEPTION 'Original commercial projection changed'; END IF;

  g := payment_candidate.begin_observation('live', 'sub_cross_rent_first');
  PERFORM payment_candidate.apply_rent_snapshot(
    'live', 'evt_cross_rent_first', 'sub_cross_rent_first', g, uid, rent
  );
  g := payment_candidate.begin_observation('live', 'sub_cross_rent_first');
  BEGIN
    PERFORM payment_candidate.apply_commercial_snapshot(
      'live', 'evt_cross_rejected_sponsor', 'sub_cross_rent_first', g, uid, sponsor
    );
    RAISE EXCEPTION 'Expected sponsor rejection';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM <> 'Commercial subscription identity changed' THEN RAISE; END IF;
  END;
  IF EXISTS (
    SELECT 1 FROM payment_candidate.webhook_receipts WHERE event_id = 'evt_cross_rejected_sponsor'
  ) OR NOT EXISTS (
    SELECT 1 FROM payment_candidate.rent_public_access WHERE user_id = uid
  ) THEN RAISE EXCEPTION 'Original rented access or receipt rollback failed'; END IF;

  g := payment_candidate.begin_observation('sandbox', 'sub_cross_guard');
  PERFORM payment_candidate.apply_rent_snapshot(
    'sandbox', 'evt_cross_sandbox', 'sub_cross_guard', g, uid, rent
  );
  IF NOT EXISTS (
    SELECT 1 FROM payment_candidate.subscription_observations
    WHERE environment = 'sandbox' AND subscription_id = 'sub_cross_guard' AND entitlement = rent
  ) THEN RAISE EXCEPTION 'Environment separation failed'; END IF;
END $$;
\echo PASS: reciprocal cross-product guard, receipt rollback, original access and environment isolation
