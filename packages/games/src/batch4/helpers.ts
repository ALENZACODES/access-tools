import { gameCopy } from "../i18n.js";
import { batchPair } from "../batch2/copy.js";
import type { GameMeta, Language } from "../types.js";
import { batchFourPair, batchFourPhrase, type BatchFourCopyKey } from "./copy.js";
import type { BatchFourFamily } from "./types.js";

const UNTIMED: Record<Language, string> = { en: gameCopy("note.untimed", "en"), fr: gameCopy("note.untimed", "fr") };
/** The same input note as the second and third batches: tap, keyboard, switch, or dwell select. */
const INPUT = batchPair("note.input");

/** Every game in this batch asks this many questions. */
export const ROUNDS = 4;

export function batchFourMeta(id: string, family: BatchFourFamily): GameMeta {
  return {
    id,
    name: batchFourPair(`name.${id}` as BatchFourCopyKey).en,
    taskFamily: family,
    summary: batchFourPair(`summary.${id}` as BatchFourCopyKey),
    timingNote: UNTIMED,
    inputNote: INPUT,
    estimatedMinutes: 3,
  };
}

export function roundLabel(language: Language, index: number, total: number): string {
  return batchFourPhrase("round.of", language, { n: Math.min(index + 1, total), total });
}

/** A whole number from low to high, both included. */
export function whole(rng: () => number, low: number, high: number): number {
  return low + Math.floor(rng() * (high - low + 1));
}

/** A number choice id, and the number it carries, or null for any other id. */
export const numberId = (value: number): string => `n-${value}`;
export function readNumberId(choiceId: string): number | null {
  return /^n-\d+$/.test(choiceId) ? Number(choiceId.slice(2)) : null;
}

/** Dollars and cents, written the way each language writes money. */
export function money(cents: number, language: Language): string {
  const dollars = Math.floor(cents / 100);
  const rest = String(cents % 100).padStart(2, "0");
  const amount = language === "fr" ? `${dollars},${rest}` : `${dollars}.${rest}`;
  return batchFourPhrase("money.dollars", language, { amount });
}
