CREATE TABLE public.sponsor_daily_stats (
  sponsor_id uuid NOT NULL REFERENCES public.sponsors(id) ON DELETE CASCADE,
  day date NOT NULL,
  placement text NOT NULL,
  shown integer NOT NULL DEFAULT 0,
  clicks integer NOT NULL DEFAULT 0,
  PRIMARY KEY (sponsor_id, day, placement)
);
GRANT SELECT ON public.sponsor_daily_stats TO authenticated;
GRANT ALL ON public.sponsor_daily_stats TO service_role;
ALTER TABLE public.sponsor_daily_stats ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Sponsors read their own results" ON public.sponsor_daily_stats FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.sponsors s WHERE s.id = sponsor_id AND s.user_id = auth.uid()));
CREATE POLICY "Admins read all sponsor results" ON public.sponsor_daily_stats FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE OR REPLACE FUNCTION public.add_sponsor_counts(_rows jsonb)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  INSERT INTO public.sponsor_daily_stats (sponsor_id, day, placement, shown, clicks)
  SELECT s.id, (now() AT TIME ZONE 'Europe/London')::date, r.placement, sum(r.shown)::int, sum(r.clicks)::int
  FROM jsonb_to_recordset(_rows) AS r(sponsor_id uuid, placement text, shown int, clicks int)
  JOIN public.sponsors s ON s.id = r.sponsor_id
  GROUP BY s.id, r.placement
  ON CONFLICT (sponsor_id, day, placement) DO UPDATE SET shown = public.sponsor_daily_stats.shown + EXCLUDED.shown, clicks = public.sponsor_daily_stats.clicks + EXCLUDED.clicks;
$$;
REVOKE ALL ON FUNCTION public.add_sponsor_counts(jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.add_sponsor_counts(jsonb) TO service_role;