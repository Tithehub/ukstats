-- Disposable candidate only. Caller retrieves authoritative session and subscription,
-- verifies payment, and passes the projection from the existing reconciler.
BEGIN;
CREATE TABLE payment_candidate.subscription_settlements (
  intent_id uuid PRIMARY KEY REFERENCES payment_candidate.checkout_intents(intent_id),
  environment text NOT NULL,
  subscription_id text NOT NULL,
  customer_id text NOT NULL,
  UNIQUE (environment, subscription_id),
  FOREIGN KEY (environment, subscription_id)
    REFERENCES payment_candidate.subscription_observations(environment, subscription_id)
);

CREATE FUNCTION payment_candidate.settle_subscription_checkout(
  p_intent uuid, p_env text, p_event text, p_session text, p_subscription text,
  p_generation bigint, p_user uuid, p_customer text, p_items jsonb,
  p_kind text, p_projection jsonb
)
RETURNS boolean LANGUAGE plpgsql VOLATILE SECURITY INVOKER SET search_path = pg_catalog AS $$
DECLARE
  intent payment_candidate.checkout_intents%ROWTYPE;
  linked payment_candidate.subscription_settlements%ROWTYPE;
  applied boolean;
BEGIN
  SELECT * INTO STRICT intent FROM payment_candidate.checkout_intents
    WHERE intent_id = p_intent FOR UPDATE;
  IF p_kind IS NULL OR p_kind NOT IN ('rent', 'sponsor', 'report_sub')
    OR intent.product <> (CASE WHEN p_kind = 'report_sub' THEN 'report' ELSE p_kind END)
    OR intent.environment IS DISTINCT FROM p_env
    OR intent.user_id IS DISTINCT FROM p_user
    OR intent.state NOT IN ('open', 'completed')
    OR p_session IS NULL OR intent.provider_session_id IS DISTINCT FROM p_session
    OR COALESCE(length(p_customer), 0) = 0
    OR intent.request_parameters->>'customer' IS DISTINCT FROM p_customer
    OR intent.request_parameters->>'mode' IS DISTINCT FROM 'subscription'
    OR intent.request_parameters->'metadata'->>'userId' IS DISTINCT FROM p_user::text
    OR jsonb_typeof(p_items) IS DISTINCT FROM 'array'
    OR jsonb_array_length(p_items) = 0
    OR intent.request_parameters->'line_items' IS DISTINCT FROM p_items
    OR (p_kind <> 'sponsor' AND intent.request_parameters->'metadata'->>'kind' IS DISTINCT FROM p_kind)
    OR (p_kind <> 'rent' AND (
      p_projection->>'kind' IS DISTINCT FROM p_kind
      OR p_projection->>'customerId' IS DISTINCT FROM p_customer))
    OR (p_kind = 'report_sub' AND
      intent.request_parameters->'metadata'->>'edition' IS DISTINCT FROM p_projection->>'edition')
  THEN RAISE EXCEPTION 'Subscription checkout identity mismatch'; END IF;

  IF intent.state = 'completed' THEN
    SELECT * INTO linked FROM payment_candidate.subscription_settlements WHERE intent_id = p_intent;
    IF NOT FOUND OR linked.environment IS DISTINCT FROM p_env
      OR linked.subscription_id IS DISTINCT FROM p_subscription
      OR linked.customer_id IS DISTINCT FROM p_customer THEN
      RAISE EXCEPTION 'Completed subscription identity mismatch';
    END IF;
    RETURN false;
  END IF;

  IF p_kind = 'rent' THEN
    applied := payment_candidate.apply_rent_snapshot(
      p_env, p_event, p_subscription, p_generation, p_user, p_projection);
  ELSE
    applied := payment_candidate.apply_commercial_snapshot(
      p_env, p_event, p_subscription, p_generation, p_user, p_projection);
  END IF;
  IF NOT applied THEN RAISE EXCEPTION 'Unlinked subscription event already claimed'; END IF;
  INSERT INTO payment_candidate.subscription_settlements
    VALUES (p_intent, p_env, p_subscription, p_customer);
  UPDATE payment_candidate.checkout_intents SET state = 'completed' WHERE intent_id = p_intent;
  RETURN true;
END
$$;
REVOKE ALL ON ALL TABLES IN SCHEMA payment_candidate FROM PUBLIC;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA payment_candidate FROM PUBLIC;
COMMIT;
