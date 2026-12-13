CREATE TABLE public.metric_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  scope text NOT NULL DEFAULT 'uk',
  metric_id text NOT NULL,
  title text NOT NULL,
  category text,
  value text NOT NULL,
  period text,
  publisher_published_at timestamptz,
  observed_at timestamptz,
  observed_before timestamptz,
  source text,
  source_url text,
  origin text NOT NULL DEFAULT 'sweep',
  dedupe_key text NOT NULL UNIQUE,
  recorded_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT metric_versions_seen CHECK (observed_at IS NOT NULL OR observed_before IS NOT NULL)
);
COMMENT ON TABLE public.metric_versions IS 'Append-only version history of published figures. publisher_published_at is the publisher''s own date; observed_at is when UKStats saw the value; observed_before is used only for imported rows whose first sighting was not recorded.';
CREATE INDEX metric_versions_metric_idx ON public.metric_versions (scope, metric_id, period, observed_at);

GRANT SELECT ON public.metric_versions TO anon, authenticated;
GRANT SELECT, INSERT ON public.metric_versions TO service_role;
ALTER TABLE public.metric_versions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read published figure versions" ON public.metric_versions FOR SELECT TO anon, authenticated USING (true);

CREATE FUNCTION public.metric_versions_append_only() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  RAISE EXCEPTION 'metric_versions is append-only: record a new version instead';
END $$;
CREATE TRIGGER metric_versions_no_change BEFORE UPDATE OR DELETE ON public.metric_versions
  FOR EACH ROW EXECUTE FUNCTION public.metric_versions_append_only();

-- Starting contents: only records whose own contents support a valid version.
-- 1) Recorded changes: value, period and publisher date as seen at detected_at.
INSERT INTO public.metric_versions (metric_id, title, category, value, period, publisher_published_at, observed_at, source, source_url, origin, dedupe_key)
SELECT DISTINCT ON (k) c.metric_id, c.title, c.category, c.value, c.period, c.as_of::timestamptz, c.detected_at, c.source, c.source_url, 'change_log', k
FROM (SELECT *, 'uk|' || metric_id || '|' || coalesce(period,'') || '|' || value || '|' || coalesce(as_of::text,'') AS k FROM public.metric_changes WHERE value IS NOT NULL) c
ORDER BY k, c.detected_at
ON CONFLICT (dedupe_key) DO NOTHING;

-- 2) Recorded revisions: the new value was seen at detected_at; the old value was seen some time before it.
INSERT INTO public.metric_versions (metric_id, title, value, period, observed_at, source, source_url, origin, dedupe_key)
SELECT DISTINCT ON (k) r.metric_id, r.title, r.new_value, r.period, r.detected_at, r.source, r.source_url, 'revision_log', k
FROM (SELECT *, 'uk|' || metric_id || '|' || coalesce(period,'') || '|' || new_value || '|rev' AS k FROM public.metric_revisions) r
ORDER BY k, r.detected_at
ON CONFLICT (dedupe_key) DO NOTHING;
INSERT INTO public.metric_versions (metric_id, title, value, period, observed_before, source, source_url, origin, dedupe_key)
SELECT DISTINCT ON (k) r.metric_id, r.title, r.old_value, r.period, r.detected_at, r.source, r.source_url, 'revision_log_earlier', k
FROM (SELECT *, 'uk|' || metric_id || '|' || coalesce(period,'') || '|' || old_value || '|rev' AS k FROM public.metric_revisions) r
ORDER BY k, r.detected_at
ON CONFLICT (dedupe_key) DO NOTHING;

-- 3) The latest saved figure of each series, as seen at its last save.
INSERT INTO public.metric_versions (metric_id, title, category, value, period, publisher_published_at, observed_at, source, source_url, origin, dedupe_key)
SELECT s.metric_id, s.title, s.category, s.value, s.period, s.as_of::timestamptz, s.updated_at, s.source, s.source_url, 'snapshot',
       'uk|' || s.metric_id || '|' || coalesce(s.period,'') || '|' || s.value || '|' || coalesce(s.as_of::text,'')
FROM public.metric_snapshots s WHERE s.value IS NOT NULL
ON CONFLICT (dedupe_key) DO NOTHING;