-- Disposable legacy database only. Keep original rows, including retired UK purchases.
BEGIN;
INSERT INTO public.report_purchases (user_id, edition, report_date, stripe_session_id, environment)
VALUES
  ('00000000-0000-4000-8000-000000000211','uk','2026-12-12','cs_legacy_uk','live'),
  ('00000000-0000-4000-8000-000000000211','global','2026-12-12','cs_legacy_global','live'),
  ('00000000-0000-4000-8000-000000000211','global','2026-12-12','cs_legacy_test','sandbox'),
  ('00000000-0000-4000-8000-000000000212','global','2026-12-13','cs_legacy_unknown','unknown');
CREATE TEMP TABLE report_original AS SELECT * FROM public.report_purchases;

CREATE SCHEMA report_shadow;
REVOKE ALL ON SCHEMA report_shadow FROM PUBLIC;
CREATE TABLE report_shadow.purchase_keys (
  environment text NOT NULL CHECK (environment IN ('live','sandbox')),
  user_id uuid NOT NULL,
  report_date date NOT NULL,
  PRIMARY KEY (environment,user_id,report_date)
);
CREATE TABLE report_shadow.review_queue AS
SELECT * FROM public.report_purchases
WHERE environment NOT IN ('live','sandbox') OR length(stripe_session_id) = 0;

-- Both legacy editions already unlock the combined report under the current download rules.
-- Preserve raw receipts; deduplicate only the purchase prevention key.
INSERT INTO report_shadow.purchase_keys
SELECT DISTINCT environment,user_id,report_date FROM public.report_purchases
WHERE environment IN ('live','sandbox') AND length(stripe_session_id) > 0;
REVOKE ALL ON ALL TABLES IN SCHEMA report_shadow FROM PUBLIC;

DO $$
BEGIN
  IF (SELECT count(*) FROM public.report_purchases) <> 4
    OR (SELECT count(*) FROM report_shadow.purchase_keys) <> 2
    OR (SELECT count(*) FROM report_shadow.review_queue) <> 1 THEN
    RAISE EXCEPTION 'Legacy report backfill accounting mismatch';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM report_shadow.purchase_keys WHERE environment='live'
    AND user_id='00000000-0000-4000-8000-000000000211' AND report_date='2026-12-12') THEN
    RAISE EXCEPTION 'Legacy UK report access lost';
  END IF;
  IF has_schema_privilege('authenticated','report_shadow','USAGE') OR
    has_table_privilege('anon','report_shadow.review_queue','SELECT') THEN
    RAISE EXCEPTION 'Archived report data exposed';
  END IF;
END $$;

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000211',true);
DO $$
BEGIN
  IF (SELECT count(*) FROM public.report_purchases) <> 3 THEN
    RAISE EXCEPTION 'Original report owner RLS changed';
  END IF;
END $$;
RESET ROLE;
DO $$
BEGIN
  IF EXISTS ((SELECT * FROM public.report_purchases EXCEPT SELECT * FROM report_original)
    UNION ALL (SELECT * FROM report_original EXCEPT SELECT * FROM public.report_purchases)) THEN
    RAISE EXCEPTION 'Original report records changed';
  END IF;
END $$;
ROLLBACK;
DO $$
BEGIN
  IF to_regnamespace('report_shadow') IS NOT NULL
    OR (SELECT count(*) FROM public.report_purchases) <> 0 THEN
    RAISE EXCEPTION 'Legacy report rollback failed';
  END IF;
END $$;
\echo PASS: original report schema, retired edition purchase keys, environment quarantine, RLS and rollback
