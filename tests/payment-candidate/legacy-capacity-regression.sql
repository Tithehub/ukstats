-- Disposable candidate only. Legacy inventory is a trusted, separately reconciled input.
-- Reproduce the missing baseline: the old reservation routine counts only new claims.
BEGIN;
CREATE TABLE payment_candidate.legacy_sponsor_inventory (
  environment text NOT NULL,
  plan text NOT NULL,
  subscription_id text NOT NULL CHECK (length(subscription_id) BETWEEN 1 AND 255),
  status text NOT NULL CHECK (status IN ('active', 'trialing', 'past_due')),
  PRIMARY KEY (environment, subscription_id),
  FOREIGN KEY (environment, plan) REFERENCES payment_candidate.sponsor_capacity(environment, plan)
);
REVOKE ALL ON TABLE payment_candidate.legacy_sponsor_inventory FROM PUBLIC;
INSERT INTO payment_candidate.legacy_sponsor_inventory VALUES
  ('live', 'sponsor_network_monthly', 'sub_legacy_1', 'active'),
  ('live', 'sponsor_network_monthly', 'sub_legacy_2', 'trialing'),
  ('live', 'sponsor_network_monthly', 'sub_legacy_3', 'past_due');
INSERT INTO payment_candidate.legacy_sponsor_inventory
SELECT 'live', 'sponsor_network_monthly', 'sub_legacy_' || n, 'active'
FROM generate_series(4, 9) n;
SAVEPOINT before_reproduction;
DO $$
BEGIN
  PERFORM payment_candidate.reserve_capped_sponsor(
    '00000000-0000-4000-8000-000000000151',
    '00000000-0000-4000-8000-000000000152', 'live', 'sponsor_network_monthly',
    '{"price":"synthetic-network"}');
  PERFORM payment_candidate.reserve_capped_sponsor(
    '00000000-0000-4000-8000-000000000153',
    '00000000-0000-4000-8000-000000000154', 'live', 'sponsor_network_monthly',
    '{"price":"synthetic-network"}');
  IF (SELECT count(*) FROM payment_candidate.legacy_sponsor_inventory
    WHERE environment = 'live' AND plan = 'sponsor_network_monthly')
    + (SELECT count(*) FROM payment_candidate.capacity_claims
    WHERE environment = 'live' AND plan = 'sponsor_network_monthly') <> 11 THEN
    RAISE EXCEPTION 'Expected original inventory omission';
  END IF;
END $$;
ROLLBACK TO SAVEPOINT before_reproduction;
\echo PASS: original capacity candidate ignores legacy paid inventory

CREATE OR REPLACE FUNCTION payment_candidate.reserve_capped_sponsor(
  p_intent uuid, p_user uuid, p_env text, p_plan text, p_parameters jsonb
)
RETURNS uuid LANGUAGE plpgsql VOLATILE SECURITY INVOKER SET search_path = pg_catalog AS $$
DECLARE
  lim integer;
  reserved uuid;
  occupied bigint;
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
  -- Conservative disjoint baseline: imported legacy subscriptions must not overlap
  -- candidate reservations. All future inventory writers must share this lock.
  SELECT (SELECT count(*) FROM payment_candidate.legacy_sponsor_inventory
      WHERE environment = p_env AND plan = p_plan)
    + (SELECT count(*) FROM payment_candidate.capacity_claims c
      JOIN payment_candidate.checkout_intents i USING (intent_id)
      WHERE c.environment = p_env AND c.plan = p_plan AND i.state <> 'abandoned')
    INTO occupied;
  IF occupied >= lim THEN RAISE EXCEPTION 'Sponsorship capacity exhausted'; END IF;
  INSERT INTO payment_candidate.capacity_claims VALUES (reserved, p_env, p_plan);
  RETURN reserved;
END
$$;
REVOKE ALL ON FUNCTION payment_candidate.reserve_capped_sponsor(uuid,uuid,text,text,jsonb) FROM PUBLIC;

DO $$
DECLARE
  first_id uuid := '00000000-0000-4000-8000-000000000151';
  uid uuid := '00000000-0000-4000-8000-000000000152';
  params jsonb := '{"price":"synthetic-network"}';
BEGIN
  IF payment_candidate.reserve_capped_sponsor(first_id, uid, 'live', 'sponsor_network_monthly', params) <> first_id
    OR payment_candidate.reserve_capped_sponsor('00000000-0000-4000-8000-000000000155', uid, 'live', 'sponsor_network_monthly', params) <> first_id THEN
    RAISE EXCEPTION 'Reservation reuse failed';
  END IF;
  BEGIN
    PERFORM payment_candidate.reserve_capped_sponsor(
      '00000000-0000-4000-8000-000000000153',
      '00000000-0000-4000-8000-000000000154', 'live', 'sponsor_network_monthly', params);
    RAISE EXCEPTION 'Expected occupied capacity rejection';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM <> 'Sponsorship capacity exhausted' THEN RAISE; END IF;
  END;
  IF EXISTS (SELECT 1 FROM payment_candidate.checkout_intents
    WHERE intent_id = '00000000-0000-4000-8000-000000000153') THEN
    RAISE EXCEPTION 'Rejected capacity consumed reservation';
  END IF;
  PERFORM payment_candidate.reserve_capped_sponsor(
    '00000000-0000-4000-8000-000000000156', uid, 'sandbox', 'sponsor_network_monthly', params);
  IF (SELECT count(*) FROM payment_candidate.legacy_sponsor_inventory) <> 9 THEN
    RAISE EXCEPTION 'Existing subscriptions changed';
  END IF;
END $$;
COMMIT;
\echo PASS: legacy inventory plus new reservations, rollback on full capacity, retries and sandbox isolation
