-- Isolated candidate only. No production migration or active handler imports.
BEGIN;
CREATE TABLE payment_candidate.commercial_projections (
  environment text NOT NULL,
  subscription_id text NOT NULL,
  projection jsonb NOT NULL,
  PRIMARY KEY (environment, subscription_id),
  FOREIGN KEY (environment, subscription_id)
    REFERENCES payment_candidate.subscription_observations(environment, subscription_id)
);

CREATE FUNCTION payment_candidate.apply_commercial_snapshot(
  p_env text, p_event text, p_subscription text, p_generation bigint,
  p_user uuid, p_projection jsonb
)
RETURNS boolean LANGUAGE plpgsql VOLATILE SECURITY INVOKER SET search_path = pg_catalog AS $$
BEGIN
  IF jsonb_typeof(p_projection->'active') IS DISTINCT FROM 'boolean'
     OR COALESCE(p_projection->>'kind', '') NOT IN ('sponsor', 'report_sub')
     OR COALESCE(p_projection->>'customerId', '') = ''
     OR COALESCE(p_projection->>'priceId', '') = ''
     OR jsonb_typeof(p_projection->'cancelAtPeriodEnd') IS DISTINCT FROM 'boolean'
     OR NOT (p_projection ? 'periodEnd')
     OR NOT (p_projection ? 'periodStart')
     OR (p_projection->>'kind' = 'report_sub'
       AND COALESCE(p_projection->>'edition', '') NOT IN ('uk', 'global'))
     OR (p_projection->>'kind' = 'sponsor'
       AND COALESCE(p_projection->>'sponsorPlan', '') NOT IN ('supporter', 'sponsor')) THEN
    RAISE EXCEPTION 'Invalid commercial projection';
  END IF;
  PERFORM (p_projection->>'periodEnd')::timestamptz;
  PERFORM (p_projection->>'periodStart')::timestamptz;
  IF NOT payment_candidate.apply_observation(
    p_env, p_event, p_subscription, p_generation, p_user, (p_projection->>'active')::boolean
  ) THEN
    RETURN false;
  END IF;
  IF EXISTS (
    SELECT 1 FROM payment_candidate.subscription_observations
    WHERE environment = p_env AND subscription_id = p_subscription AND entitlement IS NOT NULL
  ) OR EXISTS (
    SELECT 1 FROM payment_candidate.commercial_projections
    WHERE environment = p_env AND subscription_id = p_subscription
      AND (projection->>'kind' <> p_projection->>'kind'
        OR projection->>'customerId' <> p_projection->>'customerId')
  ) THEN
    RAISE EXCEPTION 'Commercial subscription identity changed';
  END IF;
  INSERT INTO payment_candidate.commercial_projections VALUES (p_env, p_subscription, p_projection)
  ON CONFLICT (environment, subscription_id) DO UPDATE SET projection = EXCLUDED.projection;
  RETURN true;
END
$$;
REVOKE ALL ON ALL TABLES IN SCHEMA payment_candidate FROM PUBLIC;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA payment_candidate FROM PUBLIC;
COMMIT;
