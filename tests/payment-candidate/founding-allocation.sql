-- Disposable candidate only. Legacy counts must be reconciled before any cutover.
BEGIN;
CREATE TABLE payment_candidate.founding_inventory (
  environment text PRIMARY KEY CHECK (environment IN ('live', 'sandbox')),
  legacy_count integer NOT NULL CHECK (legacy_count >= 0)
);
INSERT INTO payment_candidate.founding_inventory VALUES ('live', 9), ('sandbox', 0);
REVOKE ALL ON TABLE payment_candidate.founding_inventory FROM PUBLIC;

-- Reserve the immutable discount decision and checkout together under one lock.
-- Completed discounted reservations remain counted; only confirmed abandonment releases them.
CREATE FUNCTION payment_candidate.reserve_founding_rent(
  p_intent uuid, p_user uuid, p_env text, p_parameters jsonb
)
RETURNS uuid LANGUAGE plpgsql VOLATILE SECURITY INVOKER SET search_path = pg_catalog AS $$
DECLARE
  occupied bigint;
  existing payment_candidate.checkout_intents%ROWTYPE;
  parameters jsonb;
BEGIN
  IF jsonb_typeof(p_parameters) IS DISTINCT FROM 'object'
     OR p_parameters ? 'discounts' THEN
    RAISE EXCEPTION 'Founding discount must be allocated by the server';
  END IF;
  SELECT legacy_count INTO STRICT occupied FROM payment_candidate.founding_inventory
    WHERE environment = p_env FOR UPDATE;
  SELECT * INTO existing FROM payment_candidate.checkout_intents
    WHERE user_id = p_user AND environment = p_env AND product = 'rent'
      AND purchase_scope = 'subscription' AND state = 'open';
  IF FOUND THEN
    IF existing.request_parameters - 'discounts' IS DISTINCT FROM p_parameters THEN
      RAISE EXCEPTION 'Checkout parameters changed';
    END IF;
    RETURN existing.intent_id;
  END IF;
  occupied := occupied + (
    SELECT count(*) FROM payment_candidate.checkout_intents
    WHERE environment = p_env AND product = 'rent' AND state <> 'abandoned'
      AND request_parameters->'discounts' = '[{"coupon":"rent_founding_25"}]'::jsonb
  );
  parameters := p_parameters;
  IF occupied < 10 THEN
    parameters := parameters || '{"discounts":[{"coupon":"rent_founding_25"}]}'::jsonb;
  END IF;
  RETURN payment_candidate.reserve_bound_checkout(
    p_intent, p_user, p_env, 'rent', 'subscription', parameters
  );
END
$$;
REVOKE ALL ON FUNCTION payment_candidate.reserve_founding_rent(uuid,uuid,text,jsonb) FROM PUBLIC;
COMMIT;

DO $$
DECLARE
  first_id uuid := '00000000-0000-4000-8000-000000000171';
  second_id uuid := '00000000-0000-4000-8000-000000000172';
  first_user uuid := '00000000-0000-4000-8000-000000000173';
  second_user uuid := '00000000-0000-4000-8000-000000000174';
  params jsonb := '{"mode":"subscription","line_items":[{"price":"synthetic","quantity":1}]}';
BEGIN
  PERFORM payment_candidate.reserve_founding_rent(first_id, first_user, 'live', params);
  PERFORM payment_candidate.reserve_founding_rent(second_id, second_user, 'live', params);
  IF (SELECT request_parameters->'discounts' FROM payment_candidate.checkout_intents
    WHERE intent_id = first_id) IS DISTINCT FROM '[{"coupon":"rent_founding_25"}]'::jsonb
    OR EXISTS (SELECT 1 FROM payment_candidate.checkout_intents
      WHERE intent_id = second_id AND request_parameters ? 'discounts') THEN
    RAISE EXCEPTION 'Founding allocation exceeded available slots';
  END IF;
  IF payment_candidate.reserve_founding_rent(
    '00000000-0000-4000-8000-000000000175', first_user, 'live', params
  ) <> first_id THEN RAISE EXCEPTION 'Founding retry changed allocation'; END IF;
  BEGIN
    PERFORM payment_candidate.reserve_founding_rent(
      '00000000-0000-4000-8000-000000000176', first_user, 'live',
      params || '{"discounts":[{"coupon":"untrusted"}]}'
    );
    RAISE EXCEPTION 'Expected untrusted discount rejection';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM <> 'Founding discount must be allocated by the server' THEN RAISE; END IF;
  END;
  PERFORM payment_candidate.reserve_founding_rent(
    '00000000-0000-4000-8000-000000000177', second_user, 'sandbox', params
  );
  IF NOT EXISTS (SELECT 1 FROM payment_candidate.checkout_intents
    WHERE intent_id = '00000000-0000-4000-8000-000000000177' AND request_parameters ? 'discounts')
    THEN RAISE EXCEPTION 'Founding sandbox isolation failed'; END IF;
END $$;
\echo PASS: durable founding allocation, legacy baseline, immutable retry and environment isolation

-- Return the exact persisted provider parameters, including the allocated coupon.
CREATE FUNCTION payment_candidate.founding_checkout_reservation(
  p_intent uuid, p_user uuid, p_env text, p_parameters jsonb
)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY INVOKER SET search_path = pg_catalog AS $$
DECLARE
  reserved uuid;
  result jsonb;
BEGIN
  reserved := payment_candidate.reserve_founding_rent(p_intent, p_user, p_env, p_parameters);
  SELECT jsonb_build_object('id', intent_id, 'createdAt', created_at,
    'sessionId', provider_session_id, 'parameters', request_parameters)
  INTO STRICT result FROM payment_candidate.checkout_intents WHERE intent_id = reserved;
  RETURN result;
END
$$;
REVOKE ALL ON FUNCTION payment_candidate.founding_checkout_reservation(uuid,uuid,text,jsonb) FROM PUBLIC;
