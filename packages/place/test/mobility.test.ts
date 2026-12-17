import { describe, expect, it } from "vitest";
import { packFieldLabel } from "../src/pack/catalog.js";
import { fitWithProfile } from "../src/pack/fit.js";
import { fromPackRecord } from "../src/pack/projection.js";
import type { PackRecord, PackSourceEntry } from "../src/pack/pack-types.js";
import {
  compareMobilityProfile,
  lengthToMm,
  resolveStepFree,
} from "../src/mobility.js";
import { EQUIPMENT_PROFILE_VERSION } from "../src/profile.js";
import { transferSideMatches } from "../src/recommend.js";

const source: PackSourceEntry = {
  sourceId: "osm-ontario",
  name: "OpenStreetMap",
  licence: "ODbL-1.0",
  retrieved: "2026-11-01",
};
const field = (value: unknown) => ({
  value,
  source_id: source.sourceId,
  licence: "ODbL-1.0",
  retrieved_at: "2026-11-01",
  tier: 1,
});
function pack(fields: Record<string, unknown>): PackRecord {
  return {
    id: "test:access",
    tranche: "venue",
    region: "toronto",
    fields: Object.fromEntries(Object.entries(fields).map(([key, value]) => [key, field(value)])),
  };
}
const profile = {
  schemaVersion: EQUIPMENT_PROFILE_VERSION,
  chairType: "manual" as const,
  widthMm: 700,
  stepFreeRequired: false,
  adultChangeTable: false,
};

describe("step-free conflict resolution", () => {
  it("does not treat a general wheelchair=yes tag as an entrance-specific known yes", () => {
    expect(resolveStepFree({ wheelchair: "yes" })).toBe("unknown");
    expect(resolveStepFree({ "entrance:step_free": "yes" })).toBe("yes");
    expect(resolveStepFree({ step_free: "yes" })).toBe("yes");
    expect(resolveStepFree({ "wheelchair:entrance": "yes" })).toBe("yes");
  });

  it("lets step_free=no override wheelchair=yes", () => {
    const verdict = resolveStepFree({ wheelchair: "yes", step_free: "no" });
    expect(verdict === "no" || verdict === "conflict").toBe(true);
    expect(verdict).not.toBe("yes");
    const fit = fitWithProfile(fromPackRecord(pack({ wheelchair: "yes", step_free: "no" }), [source]), profile);
    expect(fit.find((item) => item.need === "stepFree")?.status).not.toBe("known-yes");
  });

  it("lets three recorded steps override wheelchair=yes", () => {
    for (const stepCount of [3, "3"]) {
      const verdict = resolveStepFree({ wheelchair: "yes", step_count: stepCount });
      expect(verdict === "no" || verdict === "conflict").toBe(true);
      expect(verdict).not.toBe("yes");
    }
    const fit = fitWithProfile(fromPackRecord(pack({ wheelchair: "yes", step_count: 3 }), [source]), profile);
    expect(fit.find((item) => item.need === "stepFree")?.status).not.toBe("known-yes");
  });
});

describe("mobility profile comparison", () => {
  it("treats 0.8 m and 800 mm as the same length", () => {
    expect(lengthToMm("0.8 m")).toBe(800);
    expect(lengthToMm("800 mm")).toBe(800);
    expect(lengthToMm("80 cm")).toBe(800);
    expect(lengthToMm("0.8 m")).toBe(lengthToMm("800 mm"));
  });

  it("accepts a 700 mm chair through a 0.8 m doorway", () => {
    expect(compareMobilityProfile({ chairWidth: "700 mm" }, { doorWidths: ["0.8 m"] }).doorWidth).toBe("yes");
    expect(compareMobilityProfile({ chairWidth: 700 }, { doorWidths: [{ key: "door_width", value: "0.8 m" }] }).doorWidth).toBe("yes");
    const fit = fitWithProfile(fromPackRecord(pack({ door_width: "0.8 m" }), [source]), profile);
    expect(fit.find((item) => item.need === "doorWidth")?.status).toBe("known-yes");
  });

  it("returns conflict or unknown when the same doorway is recorded as 800 mm and 650 mm", () => {
    const verdict = compareMobilityProfile(
      { chairWidth: 500 },
      { doorWidths: ["800 mm", "650 mm"] },
    ).doorWidth;
    expect(verdict === "conflict" || verdict === "unknown").toBe(true);
    expect(verdict).not.toBe("yes");
    const fit = fitWithProfile(
      fromPackRecord(pack({ door_clear_width_mm: 800, door_width_mm: 650 }), [source]),
      profile,
    );
    expect(fit.find((item) => item.need === "doorWidth")?.status).not.toBe("known-yes");
  });

  it("returns unknown when the doorway measurement is missing", () => {
    expect(compareMobilityProfile({ chairWidth: 700 }, {}).doorWidth).toBe("unknown");
    expect(compareMobilityProfile({ chairWidth: 700 }, { doorWidths: [] }).doorWidth).toBe("unknown");
    expect(compareMobilityProfile({ chairWidth: "700 mm" }, { doorWidths: [null] }).doorWidth).toBe("unknown");
    expect(compareMobilityProfile({ chairWidth: 700 }, { doorWidths: ["0.8"] }).doorWidth).toBe("unknown");
  });

  it("never matches an invalid transfer side such as no with both, left, or right", () => {
    for (const side of ["both", "left", "right"] as const) {
      expect(compareMobilityProfile({ transferSide: side }, { transferSide: "no" }).transferSide).not.toBe("yes");
      expect(compareMobilityProfile({ transferSide: "no" }, { transferSide: side }).transferSide).not.toBe("yes");
      expect(transferSideMatches("no", side)).toBe(false);
      expect(transferSideMatches(side, "no")).toBe(false);
    }
    expect(transferSideMatches("both", "left")).toBe(true);
    expect(transferSideMatches(null, "left")).toBe(false);
    expect(compareMobilityProfile({ transferSide: "left" }, {}).transferSide).toBe("unknown");
  });
});

describe("changing table labels", () => {
  it("keeps a generic changing table distinct from an adult change table in English and French", () => {
    expect(packFieldLabel("changing_table", "en")).toBe("Changing table");
    expect(packFieldLabel("changing_table", "fr")).toBe("Table à langer");
    expect(packFieldLabel("change_table", "en")).toBe("Changing table");
    expect(packFieldLabel("change_table", "fr")).toBe("Table à langer");
    expect(packFieldLabel("adult_change_table", "en")).toBe("Adult change table");
    expect(packFieldLabel("adult_change_table", "fr")).toBe("Table à langer pour adultes");
    expect(packFieldLabel("changing_table", "en")).not.toBe(packFieldLabel("adult_changing_table", "en"));
    expect(packFieldLabel("changing_table", "fr")).not.toBe(packFieldLabel("adult_changing_table", "fr"));
  });
});
