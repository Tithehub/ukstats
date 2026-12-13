ALTER TABLE public.arcade_runs ADD COLUMN IF NOT EXISTS replay_seed bigint, ADD COLUMN IF NOT EXISTS replay_festive boolean, ADD COLUMN IF NOT EXISTS replay_version integer;
ALTER TABLE public.arcade_scores ADD COLUMN IF NOT EXISTS replay_verified boolean NOT NULL DEFAULT false;
CREATE OR REPLACE FUNCTION public.get_public_rent_channel(_slug text)
RETURNS TABLE (slug text, display_name text, logo_url text, accent text, presented_by text, layout text, countries text[], all_countries boolean, presenter text, show_sponsor_box boolean, active boolean, expires_at timestamptz, max_countries integer, ent_all_countries boolean, ai_presenter boolean, no_sponsor_box boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
 SELECT c.slug, c.display_name,
 CASE WHEN c.logo_url LIKE 'storage:%' THEN CASE WHEN c.logo_url ~ ('^storage:' || c.user_id::text || '/[A-Za-z0-9_-][A-Za-z0-9_.-]{0,79}$') AND c.logo_url NOT LIKE '%..%' THEN c.logo_url ELSE NULL END ELSE c.logo_url END,
 c.accent, c.presented_by, c.layout, c.countries, c.all_countries, c.presenter, c.show_sponsor_box,
 e.active, e.expires_at, e.max_countries, e.all_countries, e.ai_presenter, e.no_sponsor_box
 FROM public.rent_channels c JOIN public.rent_entitlements e ON e.user_id=c.user_id
 WHERE c.slug=lower(_slug) AND e.active AND (e.expires_at IS NULL OR e.expires_at>now())
$$;
REVOKE EXECUTE ON FUNCTION public.get_public_rent_channel(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_public_rent_channel(text) TO service_role;