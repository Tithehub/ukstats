-- Isolated recovery regression. A previously claimed event has no stored subscription
-- provenance in the old receipt schema; do not infer provenance from an event ID.
-- Recovery requires a NEW verified event and freshly retrieved matching provider facts.
DO $$
DECLARE
  uid uuid := '00000000-0000-4000-8000-000000000221';
  intent uuid := '00000000-0000-4000-8000-000000000222';
  g bigint;
  fresh bigint;
  params jsonb;
  items jsonb := '[{"price":"price_recovery","quantity":1}]';
  old_projection jsonb := '{"kind":"sponsor","customerId":"cus_recovery","priceId":"sponsor_monthly","active":true,"cancelAtPeriodEnd":false,"periodStart":null,"periodEnd":null,"sponsorPlan":"sponsor"}';
  current_projection jsonb;
BEGIN
  params := jsonb_build_object('mode','subscription','customer','cus_recovery',
    'metadata',jsonb_build_object('userId',uid::text), 'line_items',items);
  PERFORM payment_candidate.reserve_bound_checkout(intent,uid,'live','sponsor','subscription',params);
  PERFORM payment_candidate.bind_checkout_session(intent,'live','cs_recovery');
  g := payment_candidate.begin_observation('live','sub_recovery');
  PERFORM payment_candidate.apply_commercial_snapshot('live','evt_recovery_old','sub_recovery',g,uid,old_projection);
  g := payment_candidate.begin_observation('live','sub_recovery');
  BEGIN
    PERFORM payment_candidate.settle_subscription_checkout(intent,'live','evt_recovery_old',
      'cs_recovery','sub_recovery',g,uid,'cus_recovery',items,'sponsor',old_projection);
    RAISE EXCEPTION 'Expected duplicate without provenance to fail';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM <> 'Unlinked subscription event already claimed' THEN RAISE; END IF;
  END;
  IF NOT EXISTS (SELECT 1 FROM payment_candidate.checkout_intents WHERE intent_id=intent AND state='open')
    THEN RAISE EXCEPTION 'Unverified receipt completed checkout'; END IF;
  fresh := payment_candidate.begin_observation('live','sub_recovery');
  current_projection := jsonb_set(old_projection,'{active}','false');
  PERFORM payment_candidate.apply_commercial_snapshot('live','evt_recovery_cancel','sub_recovery',fresh,uid,current_projection);
  BEGIN
    PERFORM payment_candidate.settle_subscription_checkout(intent,'live','evt_recovery_stale',
      'cs_recovery','sub_recovery',g,uid,'cus_recovery',items,'sponsor',old_projection);
    RAISE EXCEPTION 'Expected stale settlement rejection';
  EXCEPTION WHEN serialization_failure THEN NULL;
  END;
  IF EXISTS (SELECT 1 FROM payment_candidate.webhook_receipts WHERE event_id='evt_recovery_stale')
    THEN RAISE EXCEPTION 'Stale recovery consumed receipt'; END IF;
  fresh := payment_candidate.begin_observation('live','sub_recovery');
  IF NOT payment_candidate.settle_subscription_checkout(intent,'live','evt_recovery_fresh',
    'cs_recovery','sub_recovery',fresh,uid,'cus_recovery',items,'sponsor',current_projection)
    THEN RAISE EXCEPTION 'Fresh recovery did not complete checkout'; END IF;
  IF NOT EXISTS (SELECT 1 FROM payment_candidate.subscription_settlements
    WHERE intent_id=intent AND environment='live' AND subscription_id='sub_recovery')
    OR NOT EXISTS (SELECT 1 FROM payment_candidate.checkout_intents WHERE intent_id=intent AND state='completed')
    OR (SELECT projection->>'active' FROM payment_candidate.commercial_projections
      WHERE environment='live' AND subscription_id='sub_recovery') IS DISTINCT FROM 'false'
    THEN RAISE EXCEPTION 'Recovery reactivated canceled access or lost link'; END IF;
END $$;
\echo PASS: unlinked subscription recovery via fresh verified event; stale and ambiguous receipts fail closed
