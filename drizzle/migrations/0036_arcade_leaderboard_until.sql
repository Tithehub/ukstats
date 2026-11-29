CREATE OR REPLACE FUNCTION public.arcade_leaderboard(_game text, _difficulty text, _since date, max_rows integer DEFAULT 20, _until date DEFAULT NULL)
 RETURNS TABLE(player text, best integer, runs bigint)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT player, best, runs FROM (
    SELECT COALESCE(p.display_name, 'Player') AS player, MAX(a.score)::int AS best, COUNT(*) AS runs,
           (ARRAY_AGG(a.day ORDER BY a.score DESC, a.day ASC))[1] AS best_day
    FROM public.arcade_scores a LEFT JOIN public.profiles p ON p.id = a.user_id
    WHERE a.game = _game AND a.difficulty = _difficulty AND (_since IS NULL OR a.day >= _since) AND (_until IS NULL OR a.day <= _until)
    GROUP BY a.user_id, p.display_name
  ) t
  ORDER BY best DESC, best_day ASC LIMIT LEAST(GREATEST(max_rows, 1), 50);
$function$;
DROP FUNCTION IF EXISTS public.arcade_leaderboard(text, text, date, integer);
GRANT EXECUTE ON FUNCTION public.arcade_leaderboard(text, text, date, integer, date) TO anon, authenticated, service_role;