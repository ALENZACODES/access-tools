import type { GameMeta, GameSession, Language } from "../types.js";
import type { BatchBody, BatchStep } from "../batch2/types.js";
import { coinCount } from "./coinCount.js";
import { batchFourPair, type BatchFourCopyKey } from "./copy.js";
import { doubleOrHalf } from "./doubleOrHalf.js";
import { halfWay } from "./halfWay.js";
import { letterStep } from "./letterStep.js";
import { linePlace } from "./linePlace.js";
import { monthHop } from "./monthHop.js";
import { turnArrow } from "./turnArrow.js";
import type { BatchFourFamily, BatchFourGame, BatchFourGameId, BatchFourState } from "./types.js";

/** Type-erased view of a game, so the registry can hold games with different state shapes. */
interface Entry {
  meta: GameMeta;
  start(seed: number): BatchFourState;
  step(state: BatchFourState, choiceId: string): BatchStep<BatchFourState> | null;
  describe(state: BatchFourState, language: Language): BatchBody;
  solution(state: BatchFourState): string[];
}

function entry<S extends BatchFourState>(game: BatchFourGame<S>): Entry {
  const own = (state: BatchFourState): S => {
    if (state.game !== game.meta.id) throw new Error(`State for ${state.game} was given to ${game.meta.id}`);
    return state as S;
  };
  return {
    meta: game.meta,
    start: (seed) => game.start(seed),
    step: (state, choiceId) => game.step(own(state), choiceId),
    describe: (state, language) => game.describe(own(state), language),
    solution: (state) => game.solution(own(state)),
  };
}

const ENTRIES: readonly Entry[] = [entry(coinCount), entry(letterStep), entry(halfWay), entry(turnArrow), entry(linePlace), entry(monthHop), entry(doubleOrHalf)];

/** The fourth batch of games, in hub order. They follow the third batch in the full list. */
export const BATCH_FOUR_CATALOG: readonly GameMeta[] = ENTRIES.map((item) => item.meta);

const FAMILIES: readonly BatchFourFamily[] = ["money_sum", "letter_pattern", "midpoint", "rotation", "line_position", "calendar_months", "doubling"];

export const BATCH_FOUR_FAMILY_LABEL = Object.fromEntries(
  FAMILIES.map((family) => [family, batchFourPair(`family.${family}` as BatchFourCopyKey)]),
) as Record<BatchFourFamily, Record<Language, string>>;

function find(id: string): Entry | undefined {
  return ENTRIES.find((item) => item.meta.id === id);
}

function need(id: string): Entry {
  const found = find(id);
  if (!found) throw new Error(`Unknown game ${id}`);
  return found;
}

export function isBatchFourGame(id: string): id is BatchFourGameId {
  return find(id) !== undefined;
}

export function batchFourMetaById(id: string): GameMeta | undefined {
  return find(id)?.meta;
}

export function startBatchFour(id: string, seed: number): BatchFourState {
  return need(id).start(seed);
}

export function describeBatchFour(state: BatchFourState, language: Language): BatchBody {
  return need(state.game).describe(state, language);
}

export function solveBatchFour(state: BatchFourState): string[] {
  return need(state.game).solution(state);
}

/** Applies one choice to a round. A choice that does nothing returns the same session. */
export function applyBatchFour(session: GameSession, state: BatchFourState, choiceId: string): GameSession {
  const result = need(state.game).step(state, choiceId);
  if (!result) return session;
  return {
    ...session,
    correct: session.correct + (result.scored?.correct ?? 0),
    answered: session.answered + (result.scored?.answered ?? 0),
    done: result.finished === true,
    data: { kind: "batch-four", state: result.state },
  };
}

export type { BatchFourFamily, BatchFourGameId, BatchFourState } from "./types.js";
