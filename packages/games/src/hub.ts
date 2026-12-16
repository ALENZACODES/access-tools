import { GAME_LIBRARY as CATALOG } from "./library.js";
import { mulberry32, pick } from "./rng.js";
import type { GameMeta, GamesRound, HubFilter } from "./types.js";

export const HUB_FILTERS: readonly HubFilter[] = ["all", "favourites", "short"];

export function filterGames(filter: HubFilter, favourites: readonly string[]): GameMeta[] {
  if (filter === "favourites") return CATALOG.filter((game) => favourites.includes(game.id));
  if (filter === "short") return CATALOG.filter((game) => game.estimatedMinutes <= 3);
  return [...CATALOG];
}

export function searchGames(query: string): GameMeta[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return [...CATALOG];
  return CATALOG.filter((game) =>
    [game.name, game.summary.en, game.summary.fr, game.taskFamily, game.id].join(" ").toLowerCase().includes(needle),
  );
}

export function surpriseGame(favourites: readonly string[], seed: number): GameMeta {
  const pool = favourites.length > 0 ? CATALOG.filter((game) => favourites.includes(game.id)) : [...CATALOG];
  return pick(mulberry32(seed), pool);
}

/**
 * Each date starts a few places after the previous one: three places, or the
 * next number up that shares no factor with the library size. A stride with no
 * common factor reaches every game, and every game gets the same share of
 * dates. Three works for 25 and 32 games; a library whose size is a multiple
 * of three moves to the next stride instead of skipping games.
 */
export function dailyStride(size: number): number {
  const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
  let stride = 3;
  while (size > 1 && gcd(stride, size) !== 1) stride += 1;
  return stride;
}

/**
 * Daily set of three games from the whole library. The UTC day number picks
 * the first game, `dailyStride` places on from the day before, and the next
 * two follow in library order, wrapping at the end. The same date always
 * returns the same three. With a stride of three and N games, any N dates in a
 * row show every game exactly three times.
 */
export function buildDailySet(date: string): GameMeta[] {
  const day = Math.floor(Date.parse(`${date}T00:00:00Z`) / 86_400_000);
  if (!Number.isFinite(day)) throw new Error(`Daily set needs a date as YYYY-MM-DD, not "${date}"`);
  const size = CATALOG.length;
  const start = (((day * dailyStride(size)) % size) + size) % size;
  return [0, 1, 2].map((offset) => {
    const game = CATALOG[(start + offset) % size];
    if (!game) throw new Error("Daily set is missing a game");
    return game;
  });
}

function daysBetween(earlier: string, later: string): number {
  const start = Date.parse(`${earlier}T00:00:00Z`);
  const end = Date.parse(`${later}T00:00:00Z`);
  return Math.round((end - start) / 86_400_000);
}

/**
 * Two missed days keep the streak. A third missed day starts it over.
 * Grace remaining is 2 minus the missed days in the latest open gap.
 */
export function streakFromDates(dates: readonly string[], today: string): { streak: number; graceRemaining: number } {
  const unique = [...new Set(dates)].filter((date) => date <= today).sort();
  if (unique.length === 0) return { streak: 0, graceRemaining: 2 };
  let streak = 1;
  let lastGapMissed = 0;
  for (let index = 1; index < unique.length; index += 1) {
    const previous = unique[index - 1];
    const current = unique[index];
    if (!previous || !current) continue;
    const missed = daysBetween(previous, current) - 1;
    if (missed <= 2) {
      streak += 1;
      lastGapMissed = missed;
    } else {
      streak = 1;
      lastGapMissed = 0;
    }
  }
  const last = unique[unique.length - 1];
  if (!last) return { streak: 0, graceRemaining: 2 };
  const pending = last === today ? 0 : daysBetween(last, today) - 1;
  if (pending >= 3) return { streak: 0, graceRemaining: 2 };
  const used = last === today ? lastGapMissed : pending;
  return { streak, graceRemaining: Math.max(0, 2 - used) };
}

export function streakFromRounds(rounds: readonly GamesRound[], today: string): { streak: number; graceRemaining: number } {
  return streakFromDates(
    rounds.filter((round) => round.completed).map((round) => round.endedAt.slice(0, 10)),
    today,
  );
}
