import { answerStep } from "../batch2/helpers.js";
import { mulberry32 } from "../rng.js";
import { batchFourCopy, batchFourPhrase } from "./copy.js";
import { batchFourMeta, numberId, readNumberId, ROUNDS, roundLabel, whole } from "./helpers.js";
import type { BatchFourGame, BatchFourState, LetterTrial } from "./types.js";

type State = Extract<BatchFourState, { game: "letter-step" }>;

export const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

export function letterAt(index: number): string {
  return ALPHABET[index] ?? "";
}

/** The three letters shown, then the answer, all inside A to Z. */
export function letterRun(start: number, step: number): number[] {
  return [0, 1, 2, 3].map((place) => start + place * step);
}

export const letterStep: BatchFourGame<State> = {
  meta: batchFourMeta("letter-step", "letter_pattern"),
  start(seed) {
    const rng = mulberry32(seed);
    const trials: LetterTrial[] = [];
    for (let round = 0; round < ROUNDS; round += 1) {
      const step = whole(rng, 1, 3);
      // The fourth letter, and one letter past it for a wrong answer, stay inside the alphabet.
      const start = whole(rng, 0, 25 - 3 * step - 1);
      const answer = start + 3 * step;
      // The wrong answers are the letters either side of the right one. The answer is at least D
      // and at most Y, so both are inside the alphabet.
      const options = [answer, answer - 1, answer + 1]
        .map((value) => ({ value, key: rng() })).sort((a, b) => a.key - b.key).map((item) => item.value);
      trials.push({ start, step, answer, options });
    }
    return { game: "letter-step", index: 0, trials };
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
      prompt: batchFourPhrase("letter.prompt", language, {
        round: roundLabel(language, state.index, state.trials.length),
        letters: letterRun(trial.start, trial.step).slice(0, 3).map(letterAt).join(", "),
      }),
      detail: batchFourCopy("letter.detail", language),
      choices: trial.options.map((value) => ({ id: numberId(value), label: letterAt(value) })),
    };
  },
  solution(state) {
    const trial = state.trials[state.index];
    return trial ? [numberId(trial.answer)] : [];
  },
};
