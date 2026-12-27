-- Disposable database candidate: no automatic migration or production access.
BEGIN;
CREATE TABLE payment_candidate.sponsor_capacity (
  environment text NOT NULL CHECK (environment IN ('live', 'sandbox')),
  plan text NOT NULL CHECK (plan IN ('sponsor_network_title_monthly', 'sponsor_network_monthly')),
  capacity integer NOT NULL CHECK (capacity > 0),
  PRIMARY KEY (environment, plan)
);
INSERT INTO payment_candidate.sponsor_capacity VALUES
  ('live', 'sponsor_network_title_monthly', 1),
  ('sandbox', 'sponsor_network_title_monthly', 1),
  ('live', 'sponsor_network_monthly', 10),
  ('sandbox', 'sponsor_network_monthly', 10);
CREATE TABLE payment_candidate.capacity_claims (
  intent_id uuid PRIMARY KEY REFERENCES payment_candidate.checkout_intents(intent_id),
  environment text NOT NULL,
  plan text NOT NULL,
  FOREIGN KEY (environment, plan) REFERENCES payment_candidate.sponsor_capacity(environment, plan)
);

-- A trusted server must supply the authorized plan and current inventory.
-- Serialize competing reservations on the same environment and plan.
CREATE FUNCTION payment_candidate.reserve_capped_sponsor(
  p_intent uuid, p_user uuid, p_env text, p_plan text, p_parameters jsonb
)
RETURNS uuid LANGUAGE plpgsql VOLATILE SECURITY INVOKER SET search_path = pg_catalog AS $$
DECLARE
  lim integer;
  reserved uuid;
BEGIN
  SELECT capacity INTO STRICT lim FROM payment_candidate.sponsor_capacity
    WHERE environment = p_env AND plan = p_plan FOR UPDATE;
  reserved := payment_candidate.reserve_bound_checkout(
    p_intent, p_user, p_env, 'sponsor', p_plan, p_parameters
  );
  IF EXISTS (SELECT 1 FROM payment_candidate.capacity_claims
    WHERE intent_id = reserved AND environment = p_env AND plan = p_plan) THEN
    RETURN reserved;
  END IF;
  IF (SELECT count(*) FROM payment_candidate.capacity_claims c
      JOIN payment_candidate.checkout_intents i USING (intent_id)
      WHERE c.environment = p_env AND c.plan = p_plan AND i.state <> 'abandoned') >= lim THEN
    RAISE EXCEPTION 'Sponsorship capacity exhausted';
  END IF;
  INSERT INTO payment_candidate.capacity_claims VALUES (reserved, p_env, p_plan);
  RETURN reserved;
END
$$;

CREATE TABLE payment_candidate.fulfilled_reports (
  environment text NOT NULL,
  user_id uuid NOT NULL,
  report_date date NOT NULL,
  session_id text NOT NULL,
  intent_id uuid NOT NULL REFERENCES payment_candidate.checkout_intents(intent_id),
  PRIMARY KEY (environment, user_id, report_date),
  UNIQUE (environment, session_id)
);

-- Fixed-price daily report candidate. Caller must retrieve and verify the
-- authoritative provider session, including line items and paid status.
CREATE FUNCTION payment_candidate.fulfill_daily_report(
  p_env text, p_event text, p_intent uuid, p_session text, p_customer text,
  p_status text, p_payment_status text, p_amount integer, p_currency text
)
RETURNS boolean LANGUAGE plpgsql VOLATILE SECURITY INVOKER SET search_path = pg_catalog AS $$
DECLARE
  intent payment_candidate.checkout_intents%ROWTYPE;
  report_day date;
BEGIN
  SELECT * INTO STRICT intent FROM payment_candidate.checkout_intents
    WHERE intent_id = p_intent FOR UPDATE;
  IF intent.environment IS DISTINCT FROM p_env
    OR intent.product <> 'report'
    OR intent.state NOT IN ('open', 'completed')
    OR intent.provider_session_id IS NULL
    OR intent.provider_session_id IS DISTINCT FROM p_session
    OR p_customer IS NULL
    OR intent.request_parameters->>'customer' IS DISTINCT FROM p_customer
    OR intent.request_parameters->>'mode' IS DISTINCT FROM 'payment'
    OR intent.request_parameters->'metadata'->>'kind' IS DISTINCT FROM 'report'
    OR intent.request_parameters->'metadata'->>'edition' IS DISTINCT FROM 'global'
    OR intent.request_parameters->'metadata'->>'userId' IS DISTINCT FROM intent.user_id::text
    OR p_status IS DISTINCT FROM 'complete'
    OR p_payment_status IS DISTINCT FROM 'paid'
    OR p_amount IS DISTINCT FROM 75 OR p_currency IS DISTINCT FROM 'gbp' THEN
    RAISE EXCEPTION 'Unverified report settlement';
  END IF;
  report_day := (intent.request_parameters->'metadata'->>'reportDate')::date;
  IF report_day IS NULL THEN RAISE EXCEPTION 'Missing report date'; END IF;
  IF NOT payment_candidate.claim_event(p_env, p_event) THEN RETURN false; END IF;
  IF intent.state = 'completed' THEN
    IF NOT EXISTS (SELECT 1 FROM payment_candidate.fulfilled_reports
      WHERE environment = p_env AND session_id = p_session AND intent_id = p_intent) THEN
      RAISE EXCEPTION 'Completed intent missing fulfillment';
    END IF;
    RETURN false;
  END IF;
  INSERT INTO payment_candidate.fulfilled_reports
    VALUES (p_env, intent.user_id, report_day, p_session, p_intent);
  UPDATE payment_candidate.checkout_intents SET state = 'completed' WHERE intent_id = p_intent;
  RETURN true;
END
$$;
REVOKE ALL ON ALL TABLES IN SCHEMA payment_candidate FROM PUBLIC;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA payment_candidate FROM PUBLIC;
COMMIT;

DO $$
DECLARE
  uid uuid := '00000000-0000-4000-8000-000000000141';
  intent uuid := '00000000-0000-4000-8000-000000000142';
  params jsonb;
BEGIN
  params := jsonb_build_object('customer', 'cus_daily', 'mode', 'payment',
    'metadata', jsonb_build_object('kind', 'report', 'edition', 'global',
      'userId', uid::text, 'reportDate', '2026-12-14'));
  PERFORM payment_candidate.reserve_bound_checkout(intent, uid, 'live', 'report', 'daily-2026-12-14', params);
  PERFORM payment_candidate.bind_checkout_session(intent, 'live', 'cs_daily');
  BEGIN
    PERFORM payment_candidate.fulfill_daily_report('live', 'evt_unpaid', intent, 'cs_daily', 'cus_daily', 'complete', 'unpaid', 75, 'gbp');
    RAISE EXCEPTION 'Expected unpaid rejection';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM <> 'Unverified report settlement' THEN RAISE; END IF;
  END;
  IF EXISTS (SELECT 1 FROM payment_candidate.webhook_receipts WHERE event_id = 'evt_unpaid')
    THEN RAISE EXCEPTION 'Unpaid event consumed'; END IF;
  IF NOT payment_candidate.fulfill_daily_report('live', 'evt_daily', intent, 'cs_daily', 'cus_daily', 'complete', 'paid', 75, 'gbp')
    THEN RAISE EXCEPTION 'Paid report not fulfilled'; END IF;
  IF payment_candidate.fulfill_daily_report('live', 'evt_daily', intent, 'cs_daily', 'cus_daily', 'complete', 'paid', 75, 'gbp')
    OR payment_candidate.fulfill_daily_report('live', 'evt_daily_again', intent, 'cs_daily', 'cus_daily', 'complete', 'paid', 75, 'gbp')
    THEN RAISE EXCEPTION 'Duplicate fulfillment'; END IF;
  IF (SELECT count(*) FROM payment_candidate.fulfilled_reports WHERE user_id = uid) <> 1
    OR NOT EXISTS (SELECT 1 FROM payment_candidate.checkout_intents WHERE intent_id = intent AND state = 'completed')
    THEN RAISE EXCEPTION 'Atomic fulfillment missing'; END IF;
END $$;
\echo PASS: atomic fixed-price report fulfillment, unpaid rejection and duplicate event handling
