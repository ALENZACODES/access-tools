import type { GameMeta, Language } from "../types.js";
import type { BatchBody, BatchStep } from "../batch2/types.js";

/** Task families for the fourth batch of games. Plain descriptions, not commercial categories. */
export type BatchFourFamily = "money_sum" | "letter_pattern" | "midpoint" | "rotation" | "line_position" | "calendar_months" | "doubling";

/** Canadian coin values in cents, in the order they are listed. */
export type CoinCents = 5 | 10 | 25 | 100 | 200;

export interface CoinTrial {
  coins: CoinCents[];
  /** Total in cents. */
  answer: number;
  options: number[];
}

export interface LetterTrial {
  /** Index of the first letter, 0 (A) to 25 (Z). */
  start: number;
  /** Letters skipped forward each time: 1 to 3. */
  step: number;
  /** Index of the next letter in the pattern. */
  answer: number;
  options: number[];
}

export interface MidpointTrial {
  low: number;
  high: number;
  answer: number;
  options: number[];
}

/** 0 up, 1 right, 2 down, 3 left: a quarter turn clockwise adds one. */
export type Direction = 0 | 1 | 2 | 3;

export interface TurnTrial {
  start: Direction;
  turns: number;
  clockwise: boolean;
  answer: Direction;
}

export interface LineTrial {
  /** Your place in the line, counted from the front. */
  place: number;
  /** People ahead of you who leave, or who join ahead of you. */
  people: number;
  change: "leave_ahead" | "join_ahead";
  answer: number;
  options: number[];
}

export interface MonthTrial {
  /** 0 (January) to 11 (December). */
  start: number;
  /** Months to move: 2 to 5. */
  distance: number;
  direction: "after" | "before";
  answer: number;
  /** Three different months, the answer among them. */
  options: number[];
}

export interface DoubleTrial {
  number: number;
  ask: "double" | "half";
  answer: number;
  options: number[];
}

export type BatchFourState =
  | { game: "coin-count"; index: number; trials: CoinTrial[] }
  | { game: "letter-step"; index: number; trials: LetterTrial[] }
  | { game: "half-way"; index: number; trials: MidpointTrial[] }
  | { game: "turn-arrow"; index: number; trials: TurnTrial[] }
  | { game: "line-place"; index: number; trials: LineTrial[] }
  | { game: "month-hop"; index: number; trials: MonthTrial[] }
  | { game: "double-or-half"; index: number; trials: DoubleTrial[] };

export type BatchFourGameId = BatchFourState["game"];

export interface BatchFourGame<S extends BatchFourState = BatchFourState> {
  meta: GameMeta;
  start(seed: number): S;
  /** Returns null when the choice does nothing in the current state. */
  step(state: S, choiceId: string): BatchStep<S> | null;
  describe(state: S, language: Language): BatchBody;
  /** The next choice that plays the round without an error. */
  solution(state: S): string[];
}
