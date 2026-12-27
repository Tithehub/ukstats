-- Candidate RPCs only; not installed in the application or production database.
BEGIN;

-- The caller must reserve a generation BEFORE fetching authoritative provider state.
-- A later reservation fences out an older in-flight observation, regardless of event timestamp.
CREATE TABLE payment_candidate.subscription_observations (
  environment text NOT NULL CHECK (environment IN ('live', 'sandbox')),
  subscription_id text NOT NULL CHECK (length(subscription_id) BETWEEN 1 AND 255),
  generation bigint NOT NULL CHECK (generation > 0),
  user_id uuid,
  active boolean NOT NULL DEFAULT false,
  PRIMARY KEY (environment, subscription_id)
);

CREATE FUNCTION payment_candidate.begin_observation(p_env text, p_subscription text)
RETURNS bigint LANGUAGE sql VOLATILE SECURITY INVOKER SET search_path = pg_catalog AS $$
  INSERT INTO payment_candidate.subscription_observations AS current
    (environment, subscription_id, generation)
  VALUES (p_env, p_subscription, 1)
  ON CONFLICT (environment, subscription_id)
  DO UPDATE SET generation = current.generation + 1
  RETURNING generation
$$;

-- Single transaction boundary for receipt and authoritative state. A stale observation
-- raises a retryable error without recording a receipt. Manual grants are untouched.
CREATE FUNCTION payment_candidate.apply_observation(
  p_env text, p_event text, p_subscription text, p_generation bigint,
  p_user uuid, p_active boolean
)
RETURNS boolean LANGUAGE plpgsql VOLATILE SECURITY INVOKER SET search_path = pg_catalog AS $$
DECLARE
  current_row payment_candidate.subscription_observations%ROWTYPE;
BEGIN
  IF p_user IS NULL OR p_active IS NULL OR p_generation IS NULL THEN
    RAISE EXCEPTION 'Missing observation data';
  END IF;
  IF NOT payment_candidate.claim_event(p_env, p_event) THEN
    RETURN false;
  END IF;
  SELECT * INTO current_row FROM payment_candidate.subscription_observations
    WHERE environment = p_env AND subscription_id = p_subscription FOR UPDATE;
  IF NOT FOUND OR current_row.generation <> p_generation THEN
    RAISE EXCEPTION 'Stale subscription observation' USING ERRCODE = '40001';
  END IF;
  IF current_row.user_id IS NOT NULL AND current_row.user_id <> p_user THEN
    RAISE EXCEPTION 'Subscription owner mismatch';
  END IF;
  UPDATE payment_candidate.subscription_observations
    SET user_id = p_user, active = p_active
    WHERE environment = p_env AND subscription_id = p_subscription;
  RETURN true;
END
$$;

-- Public access model uses live provider observations and explicit manual grants only.
-- This models access, not production pricing, expiry, or plan feature resolution.
CREATE VIEW payment_candidate.public_access AS
  SELECT user_id FROM payment_candidate.subscription_observations
    WHERE environment = 'live' AND active AND user_id IS NOT NULL
  UNION
  SELECT user_id FROM payment_candidate.entitlements WHERE scope = 'manual' AND active;

-- Concurrent callers get the same open reservation ID for one logical purchase.
CREATE FUNCTION payment_candidate.reserve_checkout(
  p_intent uuid, p_user uuid, p_env text, p_product text, p_scope text
)
RETURNS uuid LANGUAGE sql VOLATILE SECURITY INVOKER SET search_path = pg_catalog AS $$
  INSERT INTO payment_candidate.checkout_intents AS existing
    (intent_id, user_id, environment, product, purchase_scope)
  VALUES (p_intent, p_user, p_env, p_product, p_scope)
  ON CONFLICT (user_id, environment, product, purchase_scope) WHERE state = 'open'
  DO UPDATE SET intent_id = existing.intent_id
  RETURNING intent_id
$$;

REVOKE ALL ON ALL TABLES IN SCHEMA payment_candidate FROM PUBLIC;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA payment_candidate FROM PUBLIC;
COMMIT;
