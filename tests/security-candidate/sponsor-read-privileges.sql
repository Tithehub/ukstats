-- Review-only permission candidate. NOT in a migration journal.
-- Requires a disposable restored baseline with independently reviewed RLS and role grants.
-- Run inside an operator-controlled transaction; do not run against production.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_class
    WHERE oid = 'public.sponsors'::regclass AND relrowsecurity
  ) THEN
    RAISE EXCEPTION 'sponsors RLS is not enabled';
  END IF;
  IF NOT has_table_privilege('anon', 'public.sponsors', 'SELECT')
    OR NOT has_table_privilege('authenticated', 'public.sponsors', 'SELECT')
    OR NOT has_table_privilege('service_role', 'public.sponsors', 'SELECT') THEN
    RAISE EXCEPTION 'Unexpected starting grants; reconcile the authoritative baseline';
  END IF;
END $$;

-- Table-level SELECT implies access to every column. A column-only REVOKE is insufficient.
REVOKE SELECT ON TABLE public.sponsors FROM PUBLIC, anon, authenticated;
REVOKE SELECT (stripe_subscription_id) ON TABLE public.sponsors FROM PUBLIC, anon, authenticated;

-- Preserve existing application read columns and filters without granting new row access.
-- user_id is required by existing owner queries/policies; minimise it separately after caller review.
GRANT SELECT (
  id, active, approved, banner_path, banner_url, created_at, ends_at, environment,
  kind, logo_path, name, paid, placement, plan, qr_url, region, regions,
  starts_at, stream_path, tagline, topic, url, user_id
) ON TABLE public.sponsors TO anon, authenticated;

DO $$
BEGIN
  IF has_column_privilege('anon', 'public.sponsors', 'stripe_subscription_id', 'SELECT')
    OR has_column_privilege('authenticated', 'public.sponsors', 'stripe_subscription_id', 'SELECT')
    OR NOT has_column_privilege('service_role', 'public.sponsors', 'stripe_subscription_id', 'SELECT')
    OR NOT has_column_privilege('anon', 'public.sponsors', 'name', 'SELECT')
    OR NOT has_column_privilege('authenticated', 'public.sponsors', 'user_id', 'SELECT') THEN
    RAISE EXCEPTION 'Unexpected effective sponsor privileges; roll back';
  END IF;
END $$;
