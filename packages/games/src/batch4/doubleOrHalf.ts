import { answerStep, numberOptions } from "../batch2/helpers.js";
import { mulberry32 } from "../rng.js";
import { batchFourCopy, batchFourPhrase } from "./copy.js";
import { batchFourMeta, numberId, readNumberId, ROUNDS, roundLabel, whole } from "./helpers.js";
import type { BatchFourGame, BatchFourState, DoubleTrial } from "./types.js";

type State = Extract<BatchFourState, { game: "double-or-half" }>;

export const doubleOrHalf: BatchFourGame<State> = {
  meta: batchFourMeta("double-or-half", "doubling"),
  start(seed) {
    const rng = mulberry32(seed);
    const trials: DoubleTrial[] = [];
    for (let round = 0; round < ROUNDS; round += 1) {
      const ask: DoubleTrial["ask"] = rng() < 0.5 ? "double" : "half";
      // Halves are asked only of even numbers, so every answer is a whole number.
      const number = ask === "half" ? 2 * whole(rng, 3, 40) : whole(rng, 3, 45);
      const answer = ask === "double" ? number * 2 : number / 2;
      trials.push({ number, ask, answer, options: numberOptions(rng, answer, [2, -2, 1]) });
    }
    return { game: "double-or-half", index: 0, trials };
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
      prompt: batchFourPhrase(trial.ask === "double" ? "double.double" : "double.half", language, {
        round: roundLabel(language, state.index, state.trials.length), number: trial.number,
      }),
      detail: batchFourCopy("double.detail", language),
      choices: trial.options.map((value) => ({ id: numberId(value), label: String(value) })),
    };
  },
  solution(state) {
    const trial = state.trials[state.index];
    return trial ? [numberId(trial.answer)] : [];
  },
};
