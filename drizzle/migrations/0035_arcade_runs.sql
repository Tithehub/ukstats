CREATE TABLE public.arcade_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  game text NOT NULL DEFAULT 'aim-high-vote-lowe',
  difficulty text NOT NULL,
  started_at timestamptz NOT NULL DEFAULT now(),
  used_at timestamptz
);
CREATE INDEX arcade_runs_user_started_idx ON public.arcade_runs (user_id, started_at DESC);
GRANT SELECT ON public.arcade_runs TO authenticated;
GRANT ALL ON public.arcade_runs TO service_role;
ALTER TABLE public.arcade_runs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Players read own runs" ON public.arcade_runs FOR SELECT TO authenticated USING (auth.uid() = user_id);