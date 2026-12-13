CREATE OR REPLACE FUNCTION public.arcade_prize_board(_game text, _difficulty text, _since date, _until date, max_rows integer DEFAULT 1)
 RETURNS TABLE(player text, best integer, runs bigint)
 LANGUAGE sql
 STABLE SECURITY INVOKER
 SET search_path TO 'public'
AS $function$
  SELECT player, best, runs FROM (
    SELECT COALESCE(NULLIF(p.display_name, ''), 'Player') AS player, MAX(a.score)::int AS best, COUNT(*) AS runs,
           (ARRAY_AGG(a.day ORDER BY a.score DESC, a.day ASC))[1] AS best_day
    FROM public.arcade_scores a JOIN public.profiles p ON p.id = a.user_id AND p.show_on_leaderboards
    WHERE a.replay_verified AND a.game = _game AND a.difficulty = _difficulty AND a.day >= _since AND a.day <= _until
    GROUP BY a.user_id, p.display_name
  ) t
  ORDER BY best DESC, best_day ASC LIMIT LEAST(GREATEST(max_rows, 1), 50);
$function$;
REVOKE ALL ON FUNCTION public.arcade_prize_board(text, text, date, date, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.arcade_prize_board(text, text, date, date, integer) TO service_role;