ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS show_on_leaderboards boolean NOT NULL DEFAULT false;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS leaderboard_consent_at timestamptz;

CREATE OR REPLACE FUNCTION public.game_leaderboard(_game text, _since date, _until date, max_rows integer DEFAULT 50)
 RETURNS TABLE(player text, total bigint, games bigint, best integer)
 LANGUAGE sql
 STABLE SECURITY INVOKER
 SET search_path TO 'public'
AS $function$
  SELECT COALESCE(NULLIF(p.display_name, ''), 'Player ' || left(s.user_id::text, 4)) AS player,
         SUM(s.score)::bigint, COUNT(*)::bigint, MAX(s.score)
  FROM public.game_scores s JOIN public.profiles p ON p.id = s.user_id AND p.show_on_leaderboards
  WHERE (_game = 'overall' OR s.game = _game) AND s.day BETWEEN _since AND _until
  GROUP BY s.user_id, p.display_name
  ORDER BY 2 DESC, 3 ASC
  LIMIT LEAST(GREATEST(max_rows, 1), 100);
$function$;

CREATE OR REPLACE FUNCTION public.arcade_leaderboard(_game text, _difficulty text, _since date, max_rows integer DEFAULT 20, _until date DEFAULT NULL::date)
 RETURNS TABLE(player text, best integer, runs bigint)
 LANGUAGE sql
 STABLE SECURITY INVOKER
 SET search_path TO 'public'
AS $function$
  SELECT player, best, runs FROM (
    SELECT COALESCE(NULLIF(p.display_name, ''), 'Player') AS player, MAX(a.score)::int AS best, COUNT(*) AS runs,
           (ARRAY_AGG(a.day ORDER BY a.score DESC, a.day ASC))[1] AS best_day
    FROM public.arcade_scores a JOIN public.profiles p ON p.id = a.user_id AND p.show_on_leaderboards
    WHERE a.game = _game AND a.difficulty = _difficulty AND (_since IS NULL OR a.day >= _since) AND (_until IS NULL OR a.day <= _until)
    GROUP BY a.user_id, p.display_name
  ) t
  ORDER BY best DESC, best_day ASC LIMIT LEAST(GREATEST(max_rows, 1), 50);
$function$;

REVOKE ALL ON FUNCTION public.game_leaderboard(text, date, date, integer) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.arcade_leaderboard(text, text, date, integer, date) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.game_leaderboard(text, date, date, integer) TO service_role;
GRANT EXECUTE ON FUNCTION public.arcade_leaderboard(text, text, date, integer, date) TO service_role;