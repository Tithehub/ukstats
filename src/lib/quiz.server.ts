// Server-only: the fixed, referenced question bank never ships in the browser bundle.
import { GAME_DEFS, rng, sample, type Measure, type Question, type QuizGame } from "./games";
import type { SourceRef } from "./places";
import { ENGLISH_HISTORY, WORLD_KNOWLEDGE } from "./quiz.data";

/** Seeded shuffle of the bank: same seed, same ten questions, so a round can be re-scored. */
export function quizRound(game: QuizGame, seed: string): Question[] {
  const bank = game === "english-history" ? ENGLISH_HISTORY : WORLD_KNOWLEDGE;
  const r = rng(`${game}-${seed}`);
  const ind: Measure = { id: game, slug: game, label: GAME_DEFS[game].title, unit: "score" };
  return sample(r, bank, 10).map(([q, right, ...rest]) => {
    const [w1, w2, w3, explain, ref] = rest;
    const options = sample(r, [right, w1, w2, w3], 4);
    return {
      kind: "quiz" as const,
      ind,
      q,
      options,
      answer: options.indexOf(right),
      explain,
      src: {
        name: "Encyclopaedia Britannica",
        url: `https://www.britannica.com/search?query=${encodeURIComponent(ref)}`,
        period: null,
      } as SourceRef,
    };
  });
}
