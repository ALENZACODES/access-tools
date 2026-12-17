import { accessBoolean, compareMobilityProfile, resolveStepFree, type AccessVerdict } from "../mobility.js";
import type { EquipmentProfile } from "../profile.js";
import { DOOR_WIDTH_KEYS } from "./alias-resolve.js";
import type { PackDetail, PackPlaceProjection } from "./projection.js";

export { doorWidthMm } from "../mobility.js";

export type FitStatus = "known-yes" | "known-no" | "unknown";
export type FitNeed = "stepFree" | "washroom" | "doorWidth" | "changeTable" | "parking";

export interface FitItem {
  need: FitNeed;
  status: FitStatus;
  decidingField: string;
  detail: PackDetail;
}

export function booleanStatus(value: unknown): FitStatus {
  const verdict = accessBoolean(value);
  if (verdict === "yes") return "known-yes";
  if (verdict === "no") return "known-no";
  return "unknown";
}

function toFitStatus(verdict: AccessVerdict): FitStatus {
  if (verdict === "yes") return "known-yes";
  if (verdict === "no") return "known-no";
  return "unknown";
}

function rawFields(place: PackPlaceProjection): Record<string, unknown> {
  const fields: Record<string, unknown> = {};
  for (const detail of place.allDetails) {
    fields[detail.key] = detail.field ? detail.field.value : detail.value;
  }
  return fields;
}

/** All five observations stay visible, including needs absent from the saved profile. */
export function fitWithProfile(place: PackPlaceProjection, profile: EquipmentProfile | null): FitItem[] {
  const needs: FitNeed[] = ["stepFree", "washroom", "doorWidth", "changeTable", "parking"];
  return needs.map((need) => {
    const detail = place.facts[need];
    let status = booleanStatus(detail.value);
    if (need === "doorWidth") {
      const doorWidths = place.allDetails
        .filter((item) => (DOOR_WIDTH_KEYS as readonly string[]).includes(item.key))
        .map((item) => ({ key: item.key, value: item.field ? item.field.value : item.value }));
      status = toFitStatus(compareMobilityProfile({ chairWidth: profile?.widthMm ?? null }, { doorWidths }).doorWidth);
    }
    if (need === "stepFree") {
      status = toFitStatus(resolveStepFree(rawFields(place)));
    }
    return { need, status, decidingField: detail.key, detail };
  });
}
