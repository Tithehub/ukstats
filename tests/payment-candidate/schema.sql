-- Isolated candidate only. Never add this file to the automatic migration journal.
BEGIN;
CREATE SCHEMA payment_candidate;
REVOKE ALL ON SCHEMA payment_candidate FROM PUBLIC;

CREATE TABLE payment_candidate.webhook_receipts (
  environment text NOT NULL CHECK (environment IN ('live', 'sandbox')),
  event_id text NOT NULL CHECK (length(event_id) BETWEEN 1 AND 255),
  received_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (environment, event_id)
);

-- Claim and business writes must occur in the SAME transaction.
-- A rollback releases the claim; a committed claim means business writes committed.
CREATE FUNCTION payment_candidate.claim_event(p_environment text, p_event_id text)
RETURNS boolean LANGUAGE sql VOLATILE SECURITY INVOKER SET search_path = pg_catalog AS $$
  WITH inserted AS (
    INSERT INTO payment_candidate.webhook_receipts(environment, event_id)
    VALUES (p_environment, p_event_id)
    ON CONFLICT DO NOTHING RETURNING 1
  )
  SELECT EXISTS (SELECT 1 FROM inserted)
$$;

CREATE TABLE payment_candidate.checkout_intents (
  intent_id uuid PRIMARY KEY,
  user_id uuid NOT NULL,
  environment text NOT NULL CHECK (environment IN ('live', 'sandbox')),
  product text NOT NULL CHECK (product IN ('report', 'sponsor', 'rent')),
  purchase_scope text NOT NULL CHECK (length(purchase_scope) BETWEEN 1 AND 255),
  state text NOT NULL DEFAULT 'open' CHECK (state IN ('open', 'completed', 'abandoned'))
);
-- Abandonment requires provider reconciliation; never expire a payable session blindly.
CREATE UNIQUE INDEX one_open_checkout_per_scope
  ON payment_candidate.checkout_intents(user_id, environment, product, purchase_scope)
  WHERE state = 'open';

CREATE TABLE payment_candidate.entitlements (
  user_id uuid NOT NULL,
  scope text NOT NULL CHECK (scope IN ('live', 'sandbox', 'manual')),
  active boolean NOT NULL DEFAULT false,
  PRIMARY KEY (user_id, scope)
);

REVOKE ALL ON ALL TABLES IN SCHEMA payment_candidate FROM PUBLIC;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA payment_candidate FROM PUBLIC;
COMMIT;
