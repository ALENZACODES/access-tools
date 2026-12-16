import { answerStep } from "../batch2/helpers.js";
import { mulberry32 } from "../rng.js";
import { batchFourCopy, batchFourPhrase, type BatchFourCopyKey } from "./copy.js";
import { batchFourMeta, ROUNDS, roundLabel, whole } from "./helpers.js";
import type { BatchFourGame, BatchFourState, Direction, TurnTrial } from "./types.js";
import type { Language } from "../types.js";

type State = Extract<BatchFourState, { game: "turn-arrow" }>;

export const DIRECTIONS: readonly Direction[] = [0, 1, 2, 3];

/** Where the arrow points after the turns. A quarter turn clockwise adds one. */
export function turned(start: Direction, turns: number, clockwise: boolean): Direction {
  const move = clockwise ? turns : -turns;
  return ((((start + move) % 4) + 4) % 4) as Direction;
}

function directionName(direction: Direction, language: Language): string {
  return batchFourCopy(`direction.${direction}` as BatchFourCopyKey, language);
}

const directionId = (direction: Direction): string => `d-${direction}`;

export const turnArrow: BatchFourGame<State> = {
  meta: batchFourMeta("turn-arrow", "rotation"),
  start(seed) {
    const rng = mulberry32(seed);
    const trials: TurnTrial[] = [];
    for (let round = 0; round < ROUNDS; round += 1) {
      const start = whole(rng, 0, 3) as Direction;
      const turns = whole(rng, 1, 3);
      const clockwise = rng() < 0.5;
      trials.push({ start, turns, clockwise, answer: turned(start, turns, clockwise) });
    }
    return { game: "turn-arrow", index: 0, trials };
  },
  step(state, choiceId) {
    const trial = state.trials[state.index];
    const match = /^d-([0-3])$/.exec(choiceId);
    if (!trial || !match) return null;
    return answerStep(state, Number(match[1]) === trial.answer);
  },
  describe(state, language) {
    const trial = state.trials[state.index];
    if (!trial) return { prompt: "", detail: "", choices: [] };
    return {
      prompt: batchFourPhrase("turn.prompt", language, {
        round: roundLabel(language, state.index, state.trials.length),
        start: directionName(trial.start, language),
        turns: trial.turns === 1 ? batchFourCopy("turn.one", language) : batchFourPhrase("turn.many", language, { n: trial.turns }),
        way: batchFourCopy(trial.clockwise ? "turn.clockwise" : "turn.counter", language),
      }),
      detail: batchFourCopy("turn.detail", language),
      // Always the four directions, in the same order, so a switch scan meets them the same way each time.
      choices: DIRECTIONS.map((direction) => ({ id: directionId(direction), label: directionName(direction, language) })),
    };
  },
  solution(state) {
    const trial = state.trials[state.index];
    return trial ? [directionId(trial.answer)] : [];
  },
};
