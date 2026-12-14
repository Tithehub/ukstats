-- Isolated checkout coordination candidate; no Stripe calls or active handler imports.
BEGIN;
ALTER TABLE payment_candidate.checkout_intents
  ADD COLUMN request_parameters jsonb,
  ADD COLUMN provider_session_id text,
  ADD CONSTRAINT bound_checkout_parameters CHECK (
    request_parameters IS NULL OR jsonb_typeof(request_parameters) = 'object'
  );
CREATE UNIQUE INDEX unique_bound_provider_session
  ON payment_candidate.checkout_intents(environment, provider_session_id)
  WHERE provider_session_id IS NOT NULL;

CREATE FUNCTION payment_candidate.reserve_bound_checkout(
  p_intent uuid, p_user uuid, p_env text, p_product text, p_scope text,
  p_parameters jsonb
)
RETURNS uuid LANGUAGE plpgsql VOLATILE SECURITY INVOKER SET search_path = pg_catalog AS $$
DECLARE reserved uuid;
BEGIN
  IF jsonb_typeof(p_parameters) IS DISTINCT FROM 'object'
     OR p_parameters = '{}'::jsonb OR octet_length(p_parameters::text) > 16384 THEN
    RAISE EXCEPTION 'Invalid checkout parameters';
  END IF;
  INSERT INTO payment_candidate.checkout_intents AS existing
    (intent_id, user_id, environment, product, purchase_scope, request_parameters)
  VALUES (p_intent, p_user, p_env, p_product, p_scope, p_parameters)
  ON CONFLICT (user_id, environment, product, purchase_scope) WHERE state = 'open'
  DO UPDATE SET intent_id = existing.intent_id
    WHERE existing.request_parameters = EXCLUDED.request_parameters
  RETURNING intent_id INTO reserved;
  IF NOT FOUND THEN RAISE EXCEPTION 'Checkout parameters changed'; END IF;
  RETURN reserved;
END
$$;

CREATE FUNCTION payment_candidate.bind_checkout_session(
  p_intent uuid, p_env text, p_session text
)
RETURNS text LANGUAGE plpgsql VOLATILE SECURITY INVOKER SET search_path = pg_catalog AS $$
DECLARE bound text;
BEGIN
  IF p_session IS NULL OR length(p_session) NOT BETWEEN 1 AND 255 THEN
    RAISE EXCEPTION 'Invalid provider session';
  END IF;
  UPDATE payment_candidate.checkout_intents
  SET provider_session_id = p_session
  WHERE intent_id = p_intent AND environment = p_env AND state = 'open'
    AND request_parameters IS NOT NULL
    AND (provider_session_id IS NULL OR provider_session_id = p_session)
  RETURNING provider_session_id INTO bound;
  IF NOT FOUND THEN RAISE EXCEPTION 'Checkout session binding conflict'; END IF;
  RETURN bound;
END
$$;

REVOKE ALL ON ALL FUNCTIONS IN SCHEMA payment_candidate FROM PUBLIC;
COMMIT;

-- Reproduce the missing parameter invariant: the former RPC returns the same
-- reservation regardless of what the caller intended to purchase.
DO $$
DECLARE
  uid uuid := '00000000-0000-4000-8000-000000000111';
  first_id uuid := '00000000-0000-4000-8000-000000000112';
  retry_id uuid := '00000000-0000-4000-8000-000000000113';
  parameters jsonb := '{"price":"price_synthetic","quantity":1,"coupon":"synthetic"}';
BEGIN
  IF payment_candidate.reserve_bound_checkout(first_id, uid, 'live', 'rent', 'subscription', parameters) <> first_id
     OR payment_candidate.reserve_bound_checkout(retry_id, uid, 'live', 'rent', 'subscription', parameters) <> first_id THEN
    RAISE EXCEPTION 'Same checkout parameters did not reuse reservation';
  END IF;
  BEGIN
    PERFORM payment_candidate.reserve_bound_checkout(retry_id, uid, 'live', 'rent', 'subscription', parameters || '{"quantity":2}');
    RAISE EXCEPTION 'Expected changed parameters to fail';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM <> 'Checkout parameters changed' THEN RAISE; END IF;
  END;
  IF payment_candidate.bind_checkout_session(first_id, 'live', 'cs_synthetic') <> 'cs_synthetic'
     OR payment_candidate.bind_checkout_session(first_id, 'live', 'cs_synthetic') <> 'cs_synthetic' THEN
    RAISE EXCEPTION 'Session binding was not retry safe';
  END IF;
  BEGIN
    PERFORM payment_candidate.bind_checkout_session(first_id, 'live', 'cs_different');
    RAISE EXCEPTION 'Expected different session to fail';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM <> 'Checkout session binding conflict' THEN RAISE; END IF;
  END;
  BEGIN
    PERFORM payment_candidate.bind_checkout_session(first_id, 'sandbox', 'cs_synthetic');
    RAISE EXCEPTION 'Expected cross-environment session binding to fail';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM <> 'Checkout session binding conflict' THEN RAISE; END IF;
  END;
  IF NOT EXISTS (
    SELECT 1 FROM payment_candidate.checkout_intents WHERE intent_id = first_id
      AND provider_session_id = 'cs_synthetic' AND request_parameters = parameters
  ) THEN RAISE EXCEPTION 'Original checkout details changed'; END IF;
  IF has_function_privilege('candidate_untrusted', 'payment_candidate.reserve_bound_checkout(uuid,uuid,text,text,text,jsonb)', 'EXECUTE')
     OR has_function_privilege('candidate_untrusted', 'payment_candidate.bind_checkout_session(uuid,text,text)', 'EXECUTE') THEN
    RAISE EXCEPTION 'Checkout coordination exposed to untrusted role';
  END IF;
END $$;
\echo PASS: bound checkout parameters, stable reservation, session retry and environment restrictions
