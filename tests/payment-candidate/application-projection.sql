-- Isolated application projection candidate. Never run against production.
BEGIN;
ALTER TABLE payment_candidate.subscription_observations
  ADD COLUMN entitlement jsonb;

CREATE FUNCTION payment_candidate.apply_rent_snapshot(
  p_env text, p_event text, p_subscription text, p_generation bigint,
  p_user uuid, p_entitlement jsonb
)
RETURNS boolean LANGUAGE plpgsql VOLATILE SECURITY INVOKER SET search_path = pg_catalog AS $$
BEGIN
  IF jsonb_typeof(p_entitlement->'active') IS DISTINCT FROM 'boolean'
     OR jsonb_typeof(p_entitlement->'max_countries') IS DISTINCT FROM 'number'
     OR (p_entitlement->>'max_countries')::integer < 1
     OR jsonb_typeof(p_entitlement->'all_countries') IS DISTINCT FROM 'boolean'
     OR jsonb_typeof(p_entitlement->'ai_presenter') IS DISTINCT FROM 'boolean'
     OR jsonb_typeof(p_entitlement->'no_sponsor_box') IS DISTINCT FROM 'boolean'
     OR NOT (p_entitlement ? 'expires_at') THEN
    RAISE EXCEPTION 'Invalid entitlement projection';
  END IF;
  -- Validate timestamp conversion before committing the receipt.
  PERFORM (p_entitlement->>'expires_at')::timestamptz;
  IF NOT payment_candidate.apply_observation(
    p_env, p_event, p_subscription, p_generation, p_user, (p_entitlement->>'active')::boolean
  ) THEN
    RETURN false;
  END IF;
  UPDATE payment_candidate.subscription_observations SET entitlement = p_entitlement
    WHERE environment = p_env AND subscription_id = p_subscription;
  RETURN true;
END
$$;

CREATE VIEW payment_candidate.rent_public_access AS
  SELECT user_id FROM payment_candidate.subscription_observations
    WHERE environment = 'live' AND active AND user_id IS NOT NULL AND entitlement IS NOT NULL
      AND (entitlement->>'expires_at' IS NULL OR (entitlement->>'expires_at')::timestamptz > now())
  UNION
  SELECT user_id FROM payment_candidate.entitlements WHERE scope = 'manual' AND active;

REVOKE ALL ON ALL TABLES IN SCHEMA payment_candidate FROM PUBLIC;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA payment_candidate FROM PUBLIC;
COMMIT;
