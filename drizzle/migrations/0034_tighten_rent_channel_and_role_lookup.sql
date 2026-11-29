CREATE OR REPLACE FUNCTION public.get_public_rent_channel(_slug text)
RETURNS TABLE (slug text, display_name text, logo_url text, accent text, presented_by text, layout text, countries text[], all_countries boolean, presenter text, show_sponsor_box boolean, active boolean, expires_at timestamptz, max_countries integer, ent_all_countries boolean, ai_presenter boolean, no_sponsor_box boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT c.slug, c.display_name, c.logo_url, c.accent, c.presented_by, c.layout, c.countries, c.all_countries, c.presenter, c.show_sponsor_box,
         e.active, e.expires_at, e.max_countries, e.all_countries, e.ai_presenter, e.no_sponsor_box
  FROM public.rent_channels c JOIN public.rent_entitlements e ON e.user_id = c.user_id
  WHERE c.slug = lower(_slug)
    AND e.active
    AND (e.expires_at IS NULL OR e.expires_at > now())
$$;
REVOKE EXECUTE ON FUNCTION public.get_public_rent_channel(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_public_rent_channel(text) TO service_role;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
      -- A signed-in caller may only ask about themselves; server-side callers are unrestricted.
      AND (_user_id = auth.uid() OR COALESCE(auth.role(), '') <> 'authenticated')
  )
$$;