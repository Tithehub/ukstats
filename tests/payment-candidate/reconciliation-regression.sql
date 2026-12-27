\set ON_ERROR_STOP on

DO $$
DECLARE
  uid uuid := '00000000-0000-4000-8000-000000000036';
  other_uid uuid := '00000000-0000-4000-8000-000000000037';
  older bigint;
  newer bigint;
  retry_generation bigint;
  reserved uuid;
BEGIN
  older := payment_candidate.begin_observation('live', 'sub_order');
  newer := payment_candidate.begin_observation('live', 'sub_order');
  IF newer <= older THEN RAISE EXCEPTION 'Generation did not advance'; END IF;
  IF NOT payment_candidate.apply_observation('live', 'evt_new', 'sub_order', newer, uid, false) THEN
    RAISE EXCEPTION 'Current observation was not applied';
  END IF;
  BEGIN
    PERFORM payment_candidate.apply_observation('live', 'evt_old', 'sub_order', older, uid, true);
    RAISE EXCEPTION 'Stale observation was accepted';
  EXCEPTION WHEN serialization_failure THEN NULL;
  END;
  IF EXISTS (SELECT 1 FROM payment_candidate.webhook_receipts WHERE event_id = 'evt_old')
     OR EXISTS (SELECT 1 FROM payment_candidate.public_access WHERE user_id = uid) THEN
    RAISE EXCEPTION 'Stale observation recorded or restored access';
  END IF;
  retry_generation := payment_candidate.begin_observation('live', 'sub_order');
  IF NOT payment_candidate.apply_observation('live', 'evt_old', 'sub_order', retry_generation, uid, false) THEN
    RAISE EXCEPTION 'Authoritative retry failed';
  END IF;
  IF payment_candidate.apply_observation('live', 'evt_old', 'sub_order', retry_generation, uid, true) THEN
    RAISE EXCEPTION 'Duplicate event applied twice';
  END IF;

  newer := payment_candidate.begin_observation('live', 'sub_order');
  BEGIN
    PERFORM payment_candidate.apply_observation('live', 'evt_wrong_owner', 'sub_order', newer, other_uid, true);
    RAISE EXCEPTION 'Expected owner rejection';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM <> 'Subscription owner mismatch' THEN RAISE; END IF;
  END;
  IF EXISTS (SELECT 1 FROM payment_candidate.webhook_receipts WHERE event_id = 'evt_wrong_owner') THEN
    RAISE EXCEPTION 'Failed owner check consumed event';
  END IF;

  newer := payment_candidate.begin_observation('sandbox', 'sub_order');
  PERFORM payment_candidate.apply_observation('sandbox', 'evt_new', 'sub_order', newer, uid, true);
  IF EXISTS (SELECT 1 FROM payment_candidate.public_access WHERE user_id = uid) THEN
    RAISE EXCEPTION 'Sandbox observation activated public access';
  END IF;
  INSERT INTO payment_candidate.entitlements VALUES (uid, 'manual', true);
  newer := payment_candidate.begin_observation('live', 'sub_order');
  PERFORM payment_candidate.apply_observation('live', 'evt_cancel', 'sub_order', newer, uid, false);
  IF NOT EXISTS (SELECT 1 FROM payment_candidate.public_access WHERE user_id = uid) THEN
    RAISE EXCEPTION 'Provider cancellation removed manual grant';
  END IF;

  reserved := payment_candidate.reserve_checkout('00000000-0000-4000-8000-000000000036', uid, 'live', 'rent', 'subscription');
  IF reserved <> payment_candidate.reserve_checkout('00000000-0000-4000-8000-000000000037', uid, 'live', 'rent', 'subscription') THEN
    RAISE EXCEPTION 'Retry did not return existing reservation';
  END IF;
  IF reserved = payment_candidate.reserve_checkout('00000000-0000-4000-8000-000000000038', uid, 'sandbox', 'rent', 'subscription') THEN
    RAISE EXCEPTION 'Checkout reservation crossed environments';
  END IF;
  IF has_function_privilege('candidate_untrusted', 'payment_candidate.apply_observation(text,text,text,bigint,uuid,boolean)', 'EXECUTE')
     OR has_function_privilege('candidate_untrusted', 'payment_candidate.reserve_checkout(uuid,uuid,text,text,text)', 'EXECUTE')
     OR has_table_privilege('candidate_untrusted', 'payment_candidate.public_access', 'SELECT') THEN
    RAISE EXCEPTION 'Untrusted role can access reconciliation';
  END IF;
END $$;

\echo PASS: fenced observations, retry, duplicate events, owner checks, manual grants, sandbox isolation and reusable reservations
