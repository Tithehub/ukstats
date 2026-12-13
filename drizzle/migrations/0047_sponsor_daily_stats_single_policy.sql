DROP POLICY "Sponsors read their own results" ON public.sponsor_daily_stats;
DROP POLICY "Admins read all sponsor results" ON public.sponsor_daily_stats;
CREATE POLICY "Sponsors read their own results, admins all" ON public.sponsor_daily_stats FOR SELECT TO authenticated
  USING (sponsor_id IN (SELECT s.id FROM public.sponsors s WHERE s.user_id = (select auth.uid())) OR (select public.has_role((select auth.uid()), 'admin')));