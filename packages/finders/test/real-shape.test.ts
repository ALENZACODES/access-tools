import { describe, expect, it, vi } from "vitest";
import { queryPackFinders, REST_KEYS, supportsKind, tagValue } from "../src/pack-finders.js";
import { searchFindersForShell, SHELL_FINDER_KINDS } from "../src/shell.js";
import { finderCopy } from "../src/i18n.js";
import type { PackManifest, PackRecord, PackSource, PackSourceEntry, Tranche } from "../src/pack-types.js";

/**
 * Records here have the shape the access-maps importer writes: the main
 * OpenStreetMap tag is a `category_group` / `category` pair, as in
 * `{"category_group": "amenity", "category": "bench"}`. Field values are
 * copied from records in data/venues/osm-ontario. Nothing is invented: names
 * the source does not give stay "UNKNOWN".
 */

const osm: PackSourceEntry = {
  sourceId: "osm-ontario", name: "OpenStreetMap", licence: "ODbL-1.0", retrieved: "2026-11-13",
  attribution: "© OpenStreetMap contributors, ODbL", inWebPack: true,
};
const manifest: PackManifest = {
  version: 1, builtAt: "2026-11-13T00:00:00Z", sourceCommit: "test", sources: [osm],
  regions: [{ id: "toronto", label: { en: "Toronto", fr: "Toronto" }, bbox: [-80, 43, -79, 44], cells: ["n43.5_w079.5"] }],
  tranches: {}, search: {}, counts: { records: 0, byTranche: {}, bySource: {} },
};

function osmRecord(id: string, tranche: Tranche, fields: Record<string, unknown>, keys: Record<string, string> = {}): PackRecord {
  return {
    id, tranche, region: "n43.5_w079.5",
    fields: Object.fromEntries(Object.entries(fields).map(([key, value]) => [key, {
      value, source_id: "osm-ontario", licence: "ODbL-1.0", retrieved_at: "2026-11-13", tier: "0",
      ...(keys[key] ? { source_key: keys[key] } : {}),
    }])),
  };
}
const tagged = (id: string, group: string, category: string, extra: Record<string, unknown> = {}) =>
  osmRecord(id, "venue", { name: "UNKNOWN", category_group: group, category, ...extra }, { category_group: group, category: group });

const records = [
  tagged("osm:node/1", "amenity", "bench", { backrest: "yes" }),
  tagged("osm:node/2", "amenity", "shelter"),
  tagged("osm:node/3", "leisure", "picnic_table"),
  tagged("osm:node/4", "amenity", "drinking_water"),
  tagged("osm:way/5", "amenity", "parking", { name: "Green P lot" }),
  tagged("osm:node/6", "amenity", "toilets", { name: "Park washroom" }),
  tagged("osm:node/7", "amenity", "restaurant", { name: "Diner" }),
  tagged("osm:node/8", "leisure", "park", { name: "Riverside Park" }),
  // A park bench written as a leisure value is not a bench tag, so it is not listed.
  tagged("osm:node/9", "leisure", "bench"),
];

function sourceOf(list: PackRecord[]): PackSource {
  return {
    manifest: async () => manifest,
    cellsFor: vi.fn(async () => ["n43.5_w079.5"]),
    async *records(tranche) { for (const value of list) if (value.tranche === tranche) yield value; },
    search: vi.fn(async (text: string) => list
      .filter((value) => String(value.fields.name?.value).toLowerCase().includes(text.toLowerCase()))
      .map((value) => ({ id: value.id, tranche: value.tranche, name: String(value.fields.name?.value), nameNorm: "", lat: 43.7, lon: -79.5 }))),
    get: async (id) => list.find((value) => value.id === id) ?? null,
    sourcesFor: () => [osm], regions: async () => [], downloadRegion: async () => ({ id: "toronto" }), deleteRegion: async () => {},
  };
}

describe("tags in the shape the importer writes", () => {
  it("reads the category pair, and a field of the tag's own name first", () => {
    expect(tagValue(records[4]!, "amenity")).toBe("parking");
    expect(tagValue(records[4]!, "leisure")).toBe("");
    expect(tagValue(osmRecord("x", "venue", { amenity: "toilets", category_group: "amenity", category: "bench" }), "amenity")).toBe("toilets");
    expect(tagValue(osmRecord("y", "venue", { category_group: "amenity", category: "UNKNOWN" }), "amenity")).toBe("");
  });

  it("finds a parking lot that has no capacity_disabled field", async () => {
    const result = await queryPackFinders(sourceOf(records), { kind: "parking" });
    expect(result.rows.map((row) => row.id)).toEqual(["osm:way/5"]);
  });

  it("finds a toilet recorded as a venue", async () => {
    const result = await queryPackFinders(sourceOf(records), { kind: "washroom" });
    expect(result.rows.map((row) => row.id)).toEqual(["osm:node/6"]);
  });
});

describe("benches, shelters and water", () => {
  it("lists only benches, shelters, picnic tables and drinking water", async () => {
    const result = await queryPackFinders(sourceOf(records), { kind: "rest" });
    expect(result.rows.map((row) => row.id).sort()).toEqual(["osm:node/1", "osm:node/2", "osm:node/3", "osm:node/4"]);
    expect(records.filter((record) => supportsKind(record, "rest")).length).toBe(4);
  });

  it("keeps facts the source does not give as UNKNOWN, and every fact sourced", async () => {
    const result = await queryPackFinders(sourceOf(records), { kind: "rest" });
    const bench = result.rows.find((row) => row.id === "osm:node/1");
    expect(bench?.name).toBe("UNKNOWN");
    expect(bench?.fields.map((field) => field.key)).toEqual(expect.arrayContaining([...REST_KEYS]));
    expect(bench?.fields.find((field) => field.key === "backrest")?.value).toBe("yes");
    expect(bench?.fields.find((field) => field.key === "covered")?.unknown).toBe(true);
    expect(bench?.fields.find((field) => field.key === "wheelchair")?.unknown).toBe(true);
    const recorded = (bench?.fields ?? []).filter((fact) => !fact.unknown);
    expect(recorded.length).toBeGreaterThan(0);
    for (const fact of recorded) {
      expect(fact.source).toBe("OpenStreetMap");
      expect(fact.licence).toBe("ODbL-1.0");
      expect(fact.retrieved).toBe("2026-11-13");
    }
    // A fact the record does not carry names no source rather than borrowing one.
    expect(bench?.fields.find((field) => field.key === "covered")?.source).toBe("UNKNOWN");
  });

  it("claims neither shade nor a sensory space", () => {
    expect(REST_KEYS).not.toContain("shade");
    expect(REST_KEYS).not.toContain("sensory");
    expect(finderCopy("finder.pack.kind.rest", "en")).not.toMatch(/shade|sensory|quiet/i);
    expect(finderCopy("finder.pack.kind.rest", "fr")).not.toMatch(/ombre|sensoriel|calme/i);
  });

  it("is a shell kind with sourced hits", async () => {
    expect(SHELL_FINDER_KINDS).toContain("rest");
    const result = await searchFindersForShell(sourceOf(records), { kind: "rest", text: "" }, { locale: "fr", offline: true, nowIso: "2026-12-15T12:00:00.000Z" });
    expect(result.availability).toBe("ready");
    expect(result.items).toHaveLength(4);
    for (const item of result.items) {
      expect(item.kind).toBe("rest");
      expect(item.detail).toBe("unknown");
      expect(item.provenance.licence).toBe("ODbL-1.0");
      expect(item.provenance.source_date).toBe("2026-11-13");
    }
    expect(result.liveStatus).toBe("unavailable");
  });
});
