-- Disposable synthetic sponsor schema; not authoritative production DDL.
BEGIN;
DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'anon') THEN CREATE ROLE anon NOLOGIN; END IF;
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'authenticated') THEN CREATE ROLE authenticated NOLOGIN; END IF;
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'service_role') THEN CREATE ROLE service_role NOLOGIN; END IF;
END $$;
CREATE TABLE public.sponsors (
  id text PRIMARY KEY, active boolean, approved boolean, banner_path text, banner_url text,
  created_at timestamptz, ends_at timestamptz, environment text, kind text, logo_path text,
  name text, paid boolean, placement text, plan text, qr_url text, region text, regions text[],
  starts_at timestamptz, stream_path text, tagline text, topic text, url text, user_id text,
  stripe_subscription_id text
);
ALTER TABLE public.sponsors ENABLE ROW LEVEL SECURITY;
CREATE POLICY public_rows ON public.sponsors FOR SELECT TO anon, authenticated
  USING (approved AND active AND paid AND environment = 'live');
CREATE POLICY owner_rows ON public.sponsors FOR SELECT TO authenticated
  USING (user_id = current_setting('candidate.user', true));
CREATE POLICY server_rows ON public.sponsors FOR ALL TO service_role USING (true) WITH CHECK (true);
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT SELECT ON public.sponsors TO anon, authenticated;
GRANT SELECT, UPDATE ON public.sponsors TO service_role;
INSERT INTO public.sponsors (id, name, approved, active, paid, environment, user_id, stripe_subscription_id)
VALUES ('public', 'Public', true, true, true, 'live', 'a', 'sub_synthetic_public'),
       ('own', 'Own', false, false, true, 'live', 'b', 'sub_synthetic_own'),
       ('private', 'Private', false, false, true, 'live', 'c', 'sub_synthetic_private');
SET LOCAL ROLE anon;
DO $$ BEGIN
  IF (SELECT count(stripe_subscription_id) FROM public.sponsors) <> 1 THEN
    RAISE EXCEPTION 'Baseline exposure was not reproduced';
  END IF;
END $$;
RESET ROLE;
