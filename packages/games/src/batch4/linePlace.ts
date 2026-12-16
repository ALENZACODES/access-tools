import { answerStep, numberOptions } from "../batch2/helpers.js";
import { mulberry32 } from "../rng.js";
import { batchFourCopy, batchFourPhrase } from "./copy.js";
import { batchFourMeta, numberId, readNumberId, ROUNDS, roundLabel, whole } from "./helpers.js";
import type { BatchFourGame, BatchFourState, LineTrial } from "./types.js";

type State = Extract<BatchFourState, { game: "line-place" }>;

export function newPlace(place: number, people: number, change: LineTrial["change"]): number {
  return change === "leave_ahead" ? place - people : place + people;
}

export const linePlace: BatchFourGame<State> = {
  meta: batchFourMeta("line-place", "line_position"),
  start(seed) {
    const rng = mulberry32(seed);
    const trials: LineTrial[] = [];
    for (let round = 0; round < ROUNDS; round += 1) {
      const change: LineTrial["change"] = rng() < 0.5 ? "leave_ahead" : "join_ahead";
      const place = whole(rng, 5, 14);
      // At least two people, so the sentence never reads "1 people"; never everyone ahead of you.
      const people = whole(rng, 2, Math.min(6, place - 2));
      const answer = newPlace(place, people, change);
      // The answer is at least 2, so the wrong answers one either side are at least 1.
      trials.push({ place, people, change, answer, options: numberOptions(rng, answer, [1, -1, 2]) });
    }
    return { game: "line-place", index: 0, trials };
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
      prompt: batchFourPhrase(trial.change === "leave_ahead" ? "line.leave_ahead" : "line.join_ahead", language, {
        round: roundLabel(language, state.index, state.trials.length), place: trial.place, people: trial.people,
      }),
      detail: batchFourCopy("line.detail", language),
      choices: trial.options.map((value) => ({ id: numberId(value), label: String(value) })),
    };
  },
  solution(state) {
    const trial = state.trials[state.index];
    return trial ? [numberId(trial.answer)] : [];
  },
};
