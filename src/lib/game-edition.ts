/** Which look and extras Aim High, Vote Lowe runs with. Switched by an admin, no publish needed. */
export type GameEdition = "classic" | "christmas";
export const GAME_EDITIONS: GameEdition[] = ["christmas", "classic"];
export const EDITION_LABELS: Record<GameEdition, string> = {
  christmas: "Christmas edition",
  classic: "Normal game",
};
/** Used until an admin has chosen an edition. */
export const DEFAULT_EDITION: GameEdition = "christmas";
export function parseEdition(v: unknown): GameEdition {
  return v === "classic" || v === "christmas" ? v : DEFAULT_EDITION;
}
