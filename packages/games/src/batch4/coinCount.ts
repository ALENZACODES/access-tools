import { answerStep, numberOptions } from "../batch2/helpers.js";
import { mulberry32 } from "../rng.js";
import { batchFourCopy, batchFourPhrase } from "./copy.js";
import { batchFourMeta, money, numberId, readNumberId, ROUNDS, roundLabel, whole } from "./helpers.js";
import type { BatchFourGame, BatchFourState, CoinCents, CoinTrial } from "./types.js";
import type { Language } from "../types.js";

type State = Extract<BatchFourState, { game: "coin-count" }>;

export const COINS: readonly CoinCents[] = [5, 10, 25, 100, 200];

export function coinTotal(coins: readonly CoinCents[]): number {
  return coins.reduce((sum, coin) => sum + coin, 0);
}

/** A coin as people say it: cents under a dollar, dollars from one dollar up. */
export function coinName(coin: CoinCents, language: Language): string {
  return coin >= 100 ? money(coin, language).replace(/[.,]00/, "") : batchFourPhrase("coin.cents", language, { n: coin });
}

export const coinCount: BatchFourGame<State> = {
  meta: batchFourMeta("coin-count", "money_sum"),
  start(seed) {
    const rng = mulberry32(seed);
    const trials: CoinTrial[] = [];
    for (let round = 0; round < ROUNDS; round += 1) {
      const count = whole(rng, 3, 5);
      // Listed largest first, the way coins are usually counted out.
      const coins = Array.from({ length: count }, () => COINS[whole(rng, 0, COINS.length - 1)] as CoinCents).sort((a, b) => b - a);
      const answer = coinTotal(coins);
      trials.push({ coins, answer, options: numberOptions(rng, answer, [5, -5, 10, -10, 25]) });
    }
    return { game: "coin-count", index: 0, trials };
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
      prompt: batchFourPhrase("coin.prompt", language, {
        round: roundLabel(language, state.index, state.trials.length),
        coins: trial.coins.map((coin) => coinName(coin, language)).join(", "),
      }),
      detail: batchFourCopy("coin.detail", language),
      choices: trial.options.map((value) => ({ id: numberId(value), label: money(value, language) })),
    };
  },
  solution(state) {
    const trial = state.trials[state.index];
    return trial ? [numberId(trial.answer)] : [];
  },
};
