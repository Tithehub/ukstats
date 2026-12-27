-- Check actual role-level access after the candidate, then discard all fixture changes.
SET LOCAL ROLE anon;
DO $$
BEGIN
  IF (SELECT array_agg(id ORDER BY id) FROM public.sponsors) IS DISTINCT FROM ARRAY['public'] THEN
    RAISE EXCEPTION 'Public row visibility changed';
  END IF;
  BEGIN
    PERFORM stripe_subscription_id FROM public.sponsors;
    RAISE EXCEPTION 'anon read billing column';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  BEGIN
    PERFORM * FROM public.sponsors;
    RAISE EXCEPTION 'anon wildcard read billing column';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
END $$;
RESET ROLE;
SET LOCAL ROLE authenticated;
SELECT set_config('candidate.user', 'b', true);
DO $$
BEGIN
  IF (SELECT array_agg(id ORDER BY id) FROM public.sponsors)
      IS DISTINCT FROM ARRAY['own', 'public'] THEN
    RAISE EXCEPTION 'Authenticated row visibility changed';
  END IF;
  BEGIN
    PERFORM stripe_subscription_id FROM public.sponsors WHERE user_id = 'b';
    RAISE EXCEPTION 'authenticated read billing column';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
END $$;
RESET ROLE;
SET LOCAL ROLE service_role;
DO $$
BEGIN
  IF (SELECT count(stripe_subscription_id) FROM public.sponsors) <> 3 THEN
    RAISE EXCEPTION 'Service billing read broken';
  END IF;
  UPDATE public.sponsors SET stripe_subscription_id = 'sub_synthetic_replacement' WHERE id = 'own';
  IF (SELECT stripe_subscription_id FROM public.sponsors WHERE id = 'own')
      IS DISTINCT FROM 'sub_synthetic_replacement' THEN
    RAISE EXCEPTION 'Service billing write broken';
  END IF;
END $$;
RESET ROLE;
ROLLBACK;
DO $$ BEGIN
  IF to_regclass('public.sponsors') IS NOT NULL THEN
    RAISE EXCEPTION 'Fixture was not rolled back';
  END IF;
END $$;
\echo PASS: synthetic sponsor ACL, wildcard denial, public and owner RLS, service billing, rollback
