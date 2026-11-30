CREATE TABLE public.figure_update_signups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL CHECK (char_length(email) BETWEEN 5 AND 254),
  page text NOT NULL CHECK (char_length(page) BETWEEN 1 AND 200),
  figure_id text NOT NULL CHECK (char_length(figure_id) BETWEEN 1 AND 120),
  signed_up_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (email, page)
);
GRANT SELECT ON public.figure_update_signups TO authenticated;
GRANT ALL ON public.figure_update_signups TO service_role;
ALTER TABLE public.figure_update_signups ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins view figure update signups" ON public.figure_update_signups FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));