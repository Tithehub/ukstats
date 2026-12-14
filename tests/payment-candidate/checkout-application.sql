-- Isolated application coordination candidate. No production migration.
BEGIN;
ALTER TABLE payment_candidate.checkout_intents
  ADD COLUMN created_at timestamptz NOT NULL DEFAULT clock_timestamp();

CREATE FUNCTION payment_candidate.checkout_reservation(
  p_intent uuid, p_user uuid, p_env text, p_product text, p_scope text, p_parameters jsonb
)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY INVOKER SET search_path = pg_catalog AS $$
DECLARE
  reserved uuid;
  result jsonb;
BEGIN
  reserved := payment_candidate.reserve_bound_checkout(
    p_intent, p_user, p_env, p_product, p_scope, p_parameters
  );
  SELECT jsonb_build_object(
    'id', intent_id, 'createdAt', created_at, 'sessionId', provider_session_id,
    'parameters', request_parameters
  ) INTO STRICT result FROM payment_candidate.checkout_intents WHERE intent_id = reserved;
  RETURN result;
END
$$;

-- Only an authoritative provider response may authorize this trusted server call.
-- Never abandon an unbound reservation or a completed provider session by local age.
CREATE FUNCTION payment_candidate.abandon_expired_checkout(
  p_intent uuid, p_env text, p_session text
)
RETURNS void LANGUAGE plpgsql VOLATILE SECURITY INVOKER SET search_path = pg_catalog AS $$
BEGIN
  UPDATE payment_candidate.checkout_intents SET state = 'abandoned'
    WHERE intent_id = p_intent AND environment = p_env AND provider_session_id = p_session
      AND state IN ('open', 'abandoned') AND request_parameters IS NOT NULL;
  IF NOT FOUND THEN RAISE EXCEPTION 'Expired checkout identity conflict'; END IF;
END
$$;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA payment_candidate FROM PUBLIC;
COMMIT;
