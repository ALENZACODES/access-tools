import { answerStep, numberOptions } from "../batch2/helpers.js";
import { mulberry32 } from "../rng.js";
import { batchFourCopy, batchFourPhrase } from "./copy.js";
import { batchFourMeta, numberId, readNumberId, ROUNDS, roundLabel, whole } from "./helpers.js";
import type { BatchFourGame, BatchFourState, MidpointTrial } from "./types.js";

type State = Extract<BatchFourState, { game: "half-way" }>;

export const halfWay: BatchFourGame<State> = {
  meta: batchFourMeta("half-way", "midpoint"),
  start(seed) {
    const rng = mulberry32(seed);
    const trials: MidpointTrial[] = [];
    for (let round = 0; round < ROUNDS; round += 1) {
      const low = whole(rng, 2, 40);
      // An even gap, so the number halfway is a whole number.
      const high = low + 2 * whole(rng, 2, 15);
      const answer = (low + high) / 2;
      trials.push({ low, high, answer, options: numberOptions(rng, answer, [1, -1, 2]) });
    }
    return { game: "half-way", index: 0, trials };
  },
  step(state, choiceId) {
    const trial = state.trials[state.index];
    const value = readNumberId(choiceId);
    if (!trial || value === null || !trial.options.includes(value)) return null;
    return answerStep(state, value === trial.answer);
  },
  describe(state, language) {
    const trial = state.trials[state.index];
    if (!trial) return { prompt: "", detail: "", choices: [] };
    return {
      prompt: batchFourPhrase("midpoint.prompt", language, {
        round: roundLabel(language, state.index, state.trials.length), low: trial.low, high: trial.high,
      }),
      detail: batchFourCopy("midpoint.detail", language),
      choices: trial.options.map((value) => ({ id: numberId(value), label: String(value) })),
    };
  },
  solution(state) {
    const trial = state.trials[state.index];
    return trial ? [numberId(trial.answer)] : [];
  },
};
