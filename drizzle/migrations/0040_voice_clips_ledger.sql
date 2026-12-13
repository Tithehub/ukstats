CREATE TABLE public.voice_clips (
  key text PRIMARY KEY CHECK (key ~ '^[0-9a-f]{64}$'),
  line text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'making' CHECK (status IN ('making','ready','failed','unknown','cleared')),
  source text NOT NULL DEFAULT 'job',
  est_credits numeric NOT NULL DEFAULT 0,
  credits numeric,
  carried numeric NOT NULL DEFAULT 0,
  seconds numeric,
  bytes integer,
  attempts integer NOT NULL DEFAULT 0,
  error text,
  retry_after timestamptz,
  claimed_at timestamptz NOT NULL DEFAULT now(),
  ready_at timestamptz,
  last_needed_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX voice_clips_claimed_idx ON public.voice_clips (claimed_at);
CREATE INDEX voice_clips_status_idx ON public.voice_clips (status, last_needed_at);
GRANT ALL ON public.voice_clips TO service_role;
ALTER TABLE public.voice_clips ENABLE ROW LEVEL SECURITY;

-- Reserve a line before it is voiced. One caller at a time, so simultaneous requests can neither voice a line twice nor pass a limit together.
CREATE OR REPLACE FUNCTION public.voice_claim(_key text, _line text, _est numeric, _day_limit numeric, _month_limit numeric, _source text)
RETURNS text LANGUAGE plpgsql SET search_path = public AS $$
DECLARE
  r public.voice_clips;
  d numeric; m numeric;
  today date := (now() AT TIME ZONE 'Europe/London')::date;
  month_start timestamptz := date_trunc('month', now() AT TIME ZONE 'Europe/London') AT TIME ZONE 'Europe/London';
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext('voice_claim'));
  SELECT * INTO r FROM public.voice_clips WHERE key = _key;
  IF FOUND THEN
    IF r.status IN ('ready','making','unknown') THEN RETURN r.status; END IF;
    IF r.status = 'failed' AND (r.attempts >= 5 OR coalesce(r.retry_after, now()) > now()) THEN RETURN 'backoff'; END IF;
  END IF;
  SELECT coalesce(sum(coalesce(credits, est_credits) + carried) FILTER (WHERE (claimed_at AT TIME ZONE 'Europe/London')::date = today), 0),
         coalesce(sum(coalesce(credits, est_credits) + carried), 0)
    INTO d, m FROM public.voice_clips WHERE claimed_at >= month_start;
  IF d + _est > _day_limit THEN RETURN 'day_limit'; END IF;
  IF m + _est > _month_limit THEN RETURN 'month_limit'; END IF;
  INSERT INTO public.voice_clips (key, line, status, source, est_credits, attempts)
  VALUES (_key, _line, 'making', _source, _est, 1)
  ON CONFLICT (key) DO UPDATE SET
    carried = CASE WHEN voice_clips.claimed_at >= month_start THEN voice_clips.carried + coalesce(voice_clips.credits, voice_clips.est_credits) ELSE 0 END,
    line = excluded.line, status = 'making', source = excluded.source, est_credits = excluded.est_credits,
    credits = NULL, seconds = NULL, bytes = NULL, error = NULL, retry_after = NULL, ready_at = NULL,
    attempts = voice_clips.attempts + 1, claimed_at = now(), last_needed_at = now();
  RETURN 'claimed';
END $$;

-- Status of the lines the running order needs; optionally marks them as still in use so they are never cleared.
CREATE OR REPLACE FUNCTION public.voice_needed(_keys text[], _touch boolean)
RETURNS TABLE(key text, status text) LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF _touch THEN
    UPDATE public.voice_clips v SET last_needed_at = now() WHERE v.key = ANY(_keys) AND v.last_needed_at < now() - interval '30 minutes';
  END IF;
  RETURN QUERY SELECT v.key, v.status FROM public.voice_clips v WHERE v.key = ANY(_keys);
END $$;

CREATE OR REPLACE FUNCTION public.voice_stats()
RETURNS jsonb LANGUAGE sql STABLE SET search_path = public AS $$
  WITH w AS (
    SELECT *, coalesce(credits, est_credits) + carried AS spent,
      (claimed_at AT TIME ZONE 'Europe/London')::date = (now() AT TIME ZONE 'Europe/London')::date AS is_today,
      claimed_at >= date_trunc('month', now() AT TIME ZONE 'Europe/London') AT TIME ZONE 'Europe/London' AS is_month
    FROM public.voice_clips
  )
  SELECT jsonb_build_object(
    'today', coalesce(sum(spent) FILTER (WHERE is_today), 0),
    'month', coalesce(sum(spent) FILTER (WHERE is_month), 0),
    'made', count(*) FILTER (WHERE status IN ('ready','cleared')),
    'ready', count(*) FILTER (WHERE status = 'ready'),
    'making', count(*) FILTER (WHERE status = 'making'),
    'failed', count(*) FILTER (WHERE status = 'failed'),
    'unknown', count(*) FILTER (WHERE status = 'unknown'),
    'bytes', coalesce(sum(bytes) FILTER (WHERE status = 'ready'), 0),
    'seconds', coalesce(sum(seconds) FILTER (WHERE status = 'ready'), 0)
  ) FROM w;
$$;

REVOKE EXECUTE ON FUNCTION public.voice_claim(text, text, numeric, numeric, numeric, text) FROM public, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.voice_needed(text[], boolean) FROM public, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.voice_stats() FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.voice_claim(text, text, numeric, numeric, numeric, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.voice_needed(text[], boolean) TO service_role;
GRANT EXECUTE ON FUNCTION public.voice_stats() TO service_role;