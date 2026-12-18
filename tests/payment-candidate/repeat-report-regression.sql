-- Disposable PostgreSQL only. Existing fixed-price settlement fixture has already completed.
BEGIN;
SAVEPOINT before_repeat;
DO $$
DECLARE
  previous payment_candidate.checkout_intents%ROWTYPE;
BEGIN
  SELECT * INTO STRICT previous FROM payment_candidate.checkout_intents
    WHERE intent_id = '00000000-0000-4000-8000-000000000142' AND state = 'completed';
  PERFORM payment_candidate.reserve_bound_checkout(
    '00000000-0000-4000-8000-000000000181', previous.user_id, previous.environment,
    'report', previous.purchase_scope, previous.request_parameters
  );
  IF NOT EXISTS (SELECT 1 FROM payment_candidate.checkout_intents
    WHERE intent_id = '00000000-0000-4000-8000-000000000181' AND state = 'open')
  THEN RAISE EXCEPTION 'Expected old completed purchase to allow a new reservation'; END IF;
END $$;
ROLLBACK TO SAVEPOINT before_repeat;
\echo PASS: reproduced repeat checkout after daily report fulfillment

-- Keep completed daily purchases reserved even if the request scope changes.
-- The trusted report builder supplies a canonical ISO report date.
ALTER TABLE payment_candidate.checkout_intents
  ADD CONSTRAINT daily_report_date_required CHECK (
    NOT (product = 'report' AND request_parameters->'metadata'->>'kind' = 'report')
    OR COALESCE(
      request_parameters->'metadata'->>'edition' = 'global'
      AND request_parameters->'metadata'->>'reportDate' ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$',
      false
    )
  );
CREATE UNIQUE INDEX one_daily_report_purchase
  ON payment_candidate.checkout_intents
  (environment, user_id, (request_parameters->'metadata'->>'reportDate'))
  WHERE product = 'report' AND state IN ('open', 'completed')
    AND request_parameters->'metadata'->>'kind' = 'report';
COMMIT;

DO $$
DECLARE
  previous payment_candidate.checkout_intents%ROWTYPE;
  next_params jsonb;
  new_id uuid := '00000000-0000-4000-8000-000000000182';
BEGIN
  SELECT * INTO STRICT previous FROM payment_candidate.checkout_intents
    WHERE intent_id = '00000000-0000-4000-8000-000000000142';
  BEGIN
    PERFORM payment_candidate.reserve_bound_checkout(
      '00000000-0000-4000-8000-000000000181', previous.user_id, previous.environment,
      'report', 'different-scope', previous.request_parameters
    );
    RAISE EXCEPTION 'Expected repeat purchase rejection';
  EXCEPTION WHEN unique_violation THEN NULL;
  END;
  IF EXISTS (SELECT 1 FROM payment_candidate.checkout_intents
    WHERE intent_id = '00000000-0000-4000-8000-000000000181')
  THEN RAISE EXCEPTION 'Rejected attempt consumed reservation'; END IF;
  next_params := jsonb_set(previous.request_parameters, '{metadata,reportDate}', '"2026-12-13"');
  IF payment_candidate.reserve_bound_checkout(new_id, previous.user_id, 'live',
    'report', 'daily-2026-12-13', next_params) <> new_id THEN
    RAISE EXCEPTION 'Different date was blocked';
  END IF;
  IF payment_candidate.reserve_bound_checkout(
    '00000000-0000-4000-8000-000000000183', previous.user_id, 'live',
    'report', 'daily-2026-12-13', next_params) <> new_id THEN
    RAISE EXCEPTION 'Open report retry failed';
  END IF;
  PERFORM payment_candidate.reserve_bound_checkout(
    '00000000-0000-4000-8000-000000000184', previous.user_id, 'sandbox',
    'report', previous.purchase_scope, previous.request_parameters
  );
  IF NOT EXISTS (SELECT 1 FROM payment_candidate.fulfilled_reports
    WHERE intent_id = previous.intent_id) THEN RAISE EXCEPTION 'Original purchase lost'; END IF;
END $$;
\echo PASS: completed daily report uniqueness, scope bypass rejection, different dates and environment separation
