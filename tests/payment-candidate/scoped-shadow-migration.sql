-- Reusable shadow migration candidate. Never install in the automatic migration journal.
-- Deliberately restricted to the disposable legacy CI database.
BEGIN;
DO $$
BEGIN
  IF current_database() <> 'legacy_candidate' THEN
    RAISE EXCEPTION 'Disposable legacy database required';
  END IF;
END $$;

CREATE SCHEMA payment_shadow;
REVOKE ALL ON SCHEMA payment_shadow FROM PUBLIC;
CREATE TABLE payment_shadow.original_entitlements AS SELECT * FROM public.rent_entitlements;

CREATE TABLE payment_shadow.scoped_entitlements (
  LIKE public.rent_entitlements INCLUDING DEFAULTS INCLUDING CONSTRAINTS,
  scope text NOT NULL,
  PRIMARY KEY (user_id, scope),
  CHECK (
    (scope = 'manual' AND source = 'manual' AND environment IS NULL
      AND stripe_subscription_id IS NULL AND stripe_customer_id IS NULL)
    OR (scope IN ('live', 'sandbox') AND source = 'stripe'
      AND environment IS NOT NULL AND environment = scope
      AND COALESCE(length(stripe_subscription_id) > 0, false)
      AND COALESCE(length(stripe_customer_id) > 0, false))
  )
);

-- Preserve every raw legacy row. Ambiguous provider rows are not promoted to live.
CREATE TABLE payment_shadow.review_queue AS
SELECT e.*,
  CASE WHEN source = 'manual' THEN 'manual_with_residual_billing'
       ELSE 'unverified_provider_identity' END AS reason
FROM payment_shadow.original_entitlements e
WHERE (source = 'manual' AND (environment IS NOT NULL
    OR stripe_subscription_id IS NOT NULL OR stripe_customer_id IS NOT NULL))
  OR (source <> 'manual' AND NOT (
    source = 'stripe' AND COALESCE(environment IN ('live', 'sandbox'), false)
    AND COALESCE(length(stripe_subscription_id) > 0, false)
    AND COALESCE(length(stripe_customer_id) > 0, false)));

INSERT INTO payment_shadow.scoped_entitlements
  (user_id, active, max_countries, all_countries, ai_presenter, no_sponsor_box,
   source, expires_at, updated_at, stripe_subscription_id, stripe_customer_id,
   environment, sub_status, cancel_at_period_end, scope)
SELECT user_id, active, max_countries, all_countries, ai_presenter, no_sponsor_box,
  source, expires_at, updated_at,
  CASE WHEN source = 'manual' THEN NULL ELSE stripe_subscription_id END,
  CASE WHEN source = 'manual' THEN NULL ELSE stripe_customer_id END,
  CASE WHEN source = 'manual' THEN NULL ELSE environment END,
  CASE WHEN source = 'manual' THEN NULL ELSE sub_status END,
  CASE WHEN source = 'manual' THEN false ELSE cancel_at_period_end END,
  CASE WHEN source = 'manual' THEN 'manual' ELSE environment END
FROM payment_shadow.original_entitlements
WHERE source = 'manual' OR (
  source = 'stripe' AND environment IN ('live', 'sandbox')
  AND length(stripe_subscription_id) > 0 AND length(stripe_customer_id) > 0
);

-- An explicit manual record wins even if paused or expired, matching the existing
-- webhook's unconditional manual-source guard. Never fall back to a live record
-- just because an administrator paused access.
CREATE FUNCTION payment_shadow.get_public_rent_channel(_slug text)
RETURNS TABLE (slug text, display_name text, logo_url text, accent text,
  presented_by text, layout text, countries text[], all_countries boolean,
  presenter text, show_sponsor_box boolean, active boolean, expires_at timestamptz,
  max_countries integer, ent_all_countries boolean, ai_presenter boolean, no_sponsor_box boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog AS $$
  SELECT c.slug, c.display_name,
    CASE WHEN c.logo_url LIKE 'storage:%' THEN
      CASE WHEN c.logo_url ~ ('^storage:' || c.user_id::text || '/[A-Za-z0-9_-][A-Za-z0-9_.-]{0,79}$')
        AND c.logo_url NOT LIKE '%..%' THEN c.logo_url ELSE NULL END
      ELSE c.logo_url END,
    c.accent, c.presented_by, c.layout, c.countries, c.all_countries,
    c.presenter, c.show_sponsor_box, e.active, e.expires_at, e.max_countries,
    e.all_countries, e.ai_presenter, e.no_sponsor_box
  FROM public.rent_channels c
  JOIN LATERAL (
    SELECT s.* FROM payment_shadow.scoped_entitlements s
    WHERE s.user_id = c.user_id AND s.scope IN ('manual', 'live')
    ORDER BY CASE WHEN s.scope = 'manual' THEN 0 ELSE 1 END
    LIMIT 1
  ) e ON true
  WHERE c.slug = lower(_slug) AND e.active
    AND (e.expires_at IS NULL OR e.expires_at > now())
$$;

REVOKE ALL ON ALL TABLES IN SCHEMA payment_shadow FROM PUBLIC;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA payment_shadow FROM PUBLIC;
GRANT USAGE ON SCHEMA payment_shadow TO service_role;
GRANT EXECUTE ON FUNCTION payment_shadow.get_public_rent_channel(text) TO service_role;
COMMIT;
