import { answerStep } from "../batch2/helpers.js";
import { mulberry32 } from "../rng.js";
import { batchFourCopy, batchFourPhrase, type BatchFourCopyKey } from "./copy.js";
import { batchFourMeta, ROUNDS, roundLabel, whole } from "./helpers.js";
import type { BatchFourGame, BatchFourState, MonthTrial } from "./types.js";
import type { Language } from "../types.js";

type State = Extract<BatchFourState, { game: "month-hop" }>;

export function monthAfter(start: number, distance: number, direction: MonthTrial["direction"]): number {
  const move = direction === "after" ? distance : -distance;
  return (((start + move) % 12) + 12) % 12;
}

function monthName(month: number, language: Language): string {
  return batchFourCopy(`month.${month}` as BatchFourCopyKey, language);
}

const monthId = (month: number): string => `m-${month}`;

export const monthHop: BatchFourGame<State> = {
  meta: batchFourMeta("month-hop", "calendar_months"),
  start(seed) {
    const rng = mulberry32(seed);
    const trials: MonthTrial[] = [];
    for (let round = 0; round < ROUNDS; round += 1) {
      const start = whole(rng, 0, 11);
      const distance = whole(rng, 2, 5);
      const direction: MonthTrial["direction"] = rng() < 0.5 ? "after" : "before";
      const answer = monthAfter(start, distance, direction);
      // The two wrong answers are one month off either way: the usual slip when counting.
      const options = [answer, (answer + 1) % 12, (answer + 11) % 12]
        .map((value) => ({ value, key: rng() })).sort((a, b) => a.key - b.key).map((item) => item.value);
      trials.push({ start, distance, direction, answer, options });
    }
    return { game: "month-hop", index: 0, trials };
  },
  step(state, choiceId) {
    const trial = state.trials[state.index];
    const match = /^m-(\d{1,2})$/.exec(choiceId);
    if (!trial || !match || !trial.options.includes(Number(match[1]))) return null;
    return answerStep(state, Number(match[1]) === trial.answer);
  },
  describe(state, language) {
    const trial = state.trials[state.index];
    if (!trial) return { prompt: "", detail: "", choices: [] };
    return {
      prompt: batchFourPhrase(trial.direction === "after" ? "month.after" : "month.before", language, {
        round: roundLabel(language, state.index, state.trials.length), month: monthName(trial.start, language), n: trial.distance,
      }),
      detail: batchFourCopy("month.detail", language),
      choices: trial.options.map((value) => ({ id: monthId(value), label: monthName(value, language) })),
    };
  },
  solution(state) {
    const trial = state.trials[state.index];
    return trial ? [monthId(trial.answer)] : [];
  },
};
