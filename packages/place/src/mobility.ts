/**
 * Shared access verdicts and the one mobility comparison used by pack fit,
 * saved-profile door checks, and transfer-side matching.
 *
 * A generic wheelchair tag is not an entrance-specific yes. A recorded no,
 * or a step count above zero, overrides that generic yes. Disagreeing
 * measurements of the same doorway are a conflict, never a yes. A missing
 * measurement is unknown, never a yes.
 */

export type AccessVerdict = "yes" | "no" | "conflict" | "unknown";

const YES = new Set(["yes", "true", "1", "designated", "accessible"]);
const NO = new Set(["no", "false", "0", "not_accessible"]);
const TRANSFER_SIDES = new Set(["left", "right", "both"]);

const ENTRANCE_STEP_FREE_KEYS = [
  "entrance:step_free",
  "step_free",
  "wheelchair:entrance",
  "entrance_step_free",
  "stepFree",
] as const;

const GENERIC_WHEELCHAIR_KEYS = ["wheelchair", "wheelchair_access"] as const;

const STEP_COUNT_KEYS = [
  "step_count",
  "step:count",
  "steps",
  "entrance:step_count",
  "entrance:steps",
  "stepCount",
] as const;

export interface LengthReading {
  key?: string;
  value: unknown;
}

export interface MobilityProfile {
  /** Clear width the chair needs. A number is millimetres. Null means unused. */
  chairWidth?: unknown;
  /** Required transfer side: left, right, or both. */
  transferSide?: unknown;
}

export interface MobilityFacts {
  /** Every recorded measurement of the same doorway. */
  doorWidths?: readonly (unknown | LengthReading)[];
  transferSide?: unknown;
}

export interface MobilityComparison {
  doorWidth: AccessVerdict;
  transferSide: AccessVerdict;
}

export function accessBoolean(value: unknown): "yes" | "no" | "unknown" {
  if (typeof value === "boolean") return value ? "yes" : "no";
  if (typeof value !== "string" && typeof value !== "number") return "unknown";
  const normalized = String(value).trim().toLowerCase();
  if (YES.has(normalized)) return "yes";
  if (NO.has(normalized)) return "no";
  return "unknown";
}

function positive(value: number): number | null {
  if (!Number.isFinite(value) || value <= 0) return null;
  return Math.round(value * 1000) / 1000;
}

/**
 * Convert a length to millimetres when the unit is explicit.
 * A bare number is millimetres only when `bareNumberIsMm` is set, which is
 * how `*_mm` keys and a saved chair width are stored.
 */
export function lengthToMm(raw: unknown, bareNumberIsMm = false): number | null {
  if (typeof raw === "number") return bareNumberIsMm ? positive(raw) : null;
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  const mm = trimmed.match(/^([0-9]+(?:\.[0-9]+)?)\s*mm$/i);
  if (mm) return positive(Number(mm[1]));
  const cm = trimmed.match(/^([0-9]+(?:\.[0-9]+)?)\s*cm$/i);
  if (cm) return positive(Number(cm[1]) * 10);
  const metres = trimmed.match(/^([0-9]+(?:\.[0-9]+)?)\s*m$/i);
  if (metres) return positive(Number(metres[1]) * 1000);
  if (bareNumberIsMm && /^[0-9]+(?:\.[0-9]+)?$/.test(trimmed)) return positive(Number(trimmed));
  return null;
}

/** Door width in millimetres. Unitless values count only on an explicit millimetre key. */
export function doorWidthMm(key: string, raw: unknown): number | null {
  return lengthToMm(raw, key.endsWith("_mm"));
}

function isReading(value: unknown): value is LengthReading {
  return typeof value === "object" && value !== null && "value" in value;
}

function readingToMm(reading: unknown | LengthReading): number | null {
  if (isReading(reading)) {
    const key = typeof reading.key === "string" ? reading.key : "";
    return lengthToMm(reading.value, key.endsWith("_mm"));
  }
  return lengthToMm(reading, typeof reading === "number");
}

function sameLength(left: number, right: number): boolean {
  return Math.abs(left - right) < 0.05;
}

function statuses(fields: Readonly<Record<string, unknown>>, keys: readonly string[]): Array<"yes" | "no"> {
  const found: Array<"yes" | "no"> = [];
  for (const key of keys) {
    if (!(key in fields)) continue;
    const status = accessBoolean(fields[key]);
    if (status === "yes" || status === "no") found.push(status);
  }
  return found;
}

function countAboveZero(value: unknown): boolean {
  if (typeof value === "number") return Number.isFinite(value) && value > 0;
  if (typeof value !== "string") return false;
  const trimmed = value.trim();
  if (!/^[0-9]+(?:\.[0-9]+)?$/.test(trimmed)) return false;
  return Number(trimmed) > 0;
}

/**
 * Entrance step-free verdict.
 *
 * `entrance:step_free`, `step_free`, and `wheelchair:entrance` can be a
 * confident yes. A general `wheelchair=yes` tag is not that yes.
 * `step_free=no`, or any recorded step count above zero, overrides the
 * generic yes: the verdict is `no` or `conflict`, never `yes`.
 */
export function resolveStepFree(fields: Readonly<Record<string, unknown>>): AccessVerdict {
  const entrance = statuses(fields, ENTRANCE_STEP_FREE_KEYS);
  const generic = statuses(fields, GENERIC_WHEELCHAIR_KEYS);
  const steps = STEP_COUNT_KEYS.some((key) => key in fields && countAboveZero(fields[key]));
  const anyYes = entrance.includes("yes") || generic.includes("yes");
  const anyNo = entrance.includes("no") || generic.includes("no");
  if (anyYes && anyNo) return "no";
  if (steps && anyYes) return "conflict";
  if (steps) return "no";
  if (entrance.includes("yes")) return "yes";
  if (anyNo) return "no";
  return "unknown";
}

/** Only left, right, and both are transfer sides. `no` and any other token are not. */
export function parseTransferSide(value: unknown): "left" | "right" | "both" | null {
  if (typeof value !== "string") return null;
  const normalized = value.trim().toLowerCase();
  if (!TRANSFER_SIDES.has(normalized)) return null;
  return normalized as "left" | "right" | "both";
}

function compareDoor(chairWidth: unknown, doorWidths: readonly (unknown | LengthReading)[] | undefined): AccessVerdict {
  if (chairWidth === undefined || chairWidth === null || chairWidth === "") return "unknown";
  const needed = lengthToMm(chairWidth, typeof chairWidth === "number");
  if (needed === null) return "unknown";
  const measured = (doorWidths ?? []).map(readingToMm).filter((value): value is number => value !== null);
  if (measured.length === 0) return "unknown";
  if (measured.some((value) => !sameLength(value, measured[0]!))) return "conflict";
  return measured[0]! >= needed ? "yes" : "no";
}

function compareTransfer(needed: unknown, recorded: unknown): AccessVerdict {
  if (needed === undefined || needed === null || needed === "") return "unknown";
  const need = parseTransferSide(needed);
  if (!need) return "unknown";
  const side = parseTransferSide(recorded);
  if (!side) return "unknown";
  if (need === "both") return side === "both" ? "yes" : "no";
  return side === need || side === "both" ? "yes" : "no";
}

/**
 * Compare one mobility profile with one place's doorway and transfer facts.
 * Conflicting doorway measurements return `conflict`. Missing measurements
 * and invalid transfer sides return `unknown`. Neither path returns `yes`.
 */
export function compareMobilityProfile(profile: MobilityProfile, facts: MobilityFacts = {}): MobilityComparison {
  return {
    doorWidth: compareDoor(profile.chairWidth, facts.doorWidths),
    transferSide: compareTransfer(profile.transferSide, facts.transferSide),
  };
}
