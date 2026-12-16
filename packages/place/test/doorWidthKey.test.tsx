/** @vitest-environment jsdom */
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { DOOR_WIDTH_KEYS, explicitDoorWidthsDisagree, resolveAliasKey } from "../src/pack/alias-resolve.js";
import { fitWithProfile } from "../src/pack/fit.js";
import { fromPackRecord } from "../src/pack/projection.js";
import { packFieldLabel } from "../src/pack/catalog.js";
import { PackPlaceView } from "../src/react/PackPlaceView.js";
import { EQUIPMENT_PROFILE_VERSION, type EquipmentProfile } from "../src/profile.js";
import type { PackRecord, PackSourceEntry } from "../src/pack/pack-types.js";

/**
 * The access-maps importer writes OpenStreetMap door:width as `door_width`
 * (schema/fields.json, venue). A door width recorded that way is the record's
 * door width. Test data only, in the pack's shape.
 */

const source = {
  sourceId: "osm-ontario", name: "OpenStreetMap", licence: "ODbL-1.0", licenceUrl: "https://opendatacommons.org/licenses/odbl/",
  attribution: "© OpenStreetMap contributors, ODbL", retrieved: "2026-11-13", shareAlike: true, inWebPack: true, heldReason: null,
} as PackSourceEntry;
const field = (value: string) => ({ value, source_id: "osm-ontario", licence: "ODbL-1.0", retrieved_at: "2026-11-13", tier: 0 });
function record(fields: Record<string, string>): PackRecord {
  return { id: "test:door", tranche: "venue", region: "toronto", fields: Object.fromEntries(Object.entries(fields).map(([key, value]) => [key, field(value)])) } as PackRecord;
}
const profile = (widthMm: number | null): EquipmentProfile => ({
  schemaVersion: EQUIPMENT_PROFILE_VERSION, chairType: "manual", widthMm, stepFreeRequired: false, adultChangeTable: false,
});
const doorFit = (fields: Record<string, string>, width: number | null) =>
  fitWithProfile(fromPackRecord(record(fields), [source]), profile(width)).find((item) => item.need === "doorWidth");

afterEach(cleanup);

describe("door_width, as the importer writes it", () => {
  it("is a door-width key with the door-width label", () => {
    expect(DOOR_WIDTH_KEYS).toContain("door_width");
    expect(resolveAliasKey("doorWidth", record({ door_width: "0.9 m" }))).toBe("door_width");
    expect(packFieldLabel("door_width", "en")).toBe(packFieldLabel("door:width", "en"));
    expect(packFieldLabel("door_width", "fr")).toBe(packFieldLabel("door:width", "fr"));
  });

  it("is compared with the saved chair width when its unit is explicit", () => {
    expect(doorFit({ door_width: "0.9 m" }, 680)?.status).toBe("known-yes");
    expect(doorFit({ door_width: "90 cm" }, 950)?.status).toBe("known-no");
    expect(doorFit({ door_width: "0.9 m" }, null)?.status).toBe("unknown");
  });

  it("stays Unknown without a unit, as every unitless door width does", () => {
    expect(doorFit({ door_width: "0.9" }, 680)?.status).toBe("unknown");
  });

  it("stays Unknown when it disagrees with another recorded door width", () => {
    const fields = { door_width: "0.9 m", door_clear_width_mm: "760" };
    expect(explicitDoorWidthsDisagree(record(fields))).toBe(true);
    expect(doorFit(fields, 680)?.status).toBe("unknown");
  });

  it("shows on the place view as a known yes for a narrower chair", () => {
    render(<PackPlaceView record={record({ name: "Test entrance", door_width: "0.9 m" })} sources={[source]} locale="en" profile={profile(680)} />);
    const section = screen.getByRole("heading", { name: "Fit with your profile" }).closest("section") as HTMLElement;
    const line = within(section).getAllByRole("listitem").map((item) => item.textContent ?? "").find((text) => /door/i.test(text));
    expect(line).toMatch(/Known yes/);
  });
});
