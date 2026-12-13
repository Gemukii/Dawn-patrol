import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

import { parisToIso, parseBulletin } from "@/lib/bera-parse";

const EXAMPLE = readFileSync(path.join(process.cwd(), "fixtures", "bera", "spec-example.xml"), "utf8");

function parsed(xml: string, massifId?: number) {
  const outcome = parseBulletin(xml, massifId);
  if (!outcome.ok) throw new Error(`expected a bulletin, got ${outcome.kind}: ${outcome.message}`);
  return outcome.data;
}

describe("parisToIso", () => {
  it("reads winter times as UTC+1", () => {
    expect(parisToIso("2026-01-15T16:00:00")).toBe("2026-01-15T15:00:00.000Z");
  });

  it("reads summer times as UTC+2", () => {
    expect(parisToIso("2023-10-27T18:00:00")).toBe("2023-10-27T16:00:00.000Z");
  });

  it("handles the spring DST change", () => {
    expect(parisToIso("2026-03-29T04:00:00")).toBe("2026-03-29T02:00:00.000Z");
  });

  it("rejects anything that is not a plain local date-time", () => {
    expect(parisToIso("2026-01-15T16:00:00Z")).toBeNull();
    expect(parisToIso("tomorrow")).toBeNull();
    expect(parisToIso(null)).toBeNull();
  });
});

describe("parseBulletin, official example", () => {
  const b = parsed(EXAMPLE);

  it("reads the header", () => {
    expect(b.massifId).toBe(8);
    expect(b.massifName).toBe("Belledonne");
    expect(b.issuedAt).toBe("2023-10-26T08:00:00.000Z");
    expect(b.validUntil).toBe("2023-10-27T16:00:00.000Z");
    expect(b.amended).toBe(false);
  });

  it("reads the danger split by altitude, with the later level", () => {
    expect(b.maxDanger).toBe(3);
    expect(b.danger.split).toEqual({ kind: "altitude", boundary: 2100 });
    expect(b.danger.first).toEqual({ level: 2, laterLevel: null });
    expect(b.danger.second).toEqual({ level: 3, laterLevel: 2 });
  });

  it("reads the exposed aspects in compass order", () => {
    expect(b.exposedAspects).toEqual(["NE", "S", "NW"]);
  });

  it("reads the outlook and keeps the French text with its line breaks", () => {
    expect(b.outlook).toEqual({ date: "2023-10-28", maxDanger: 2 });
    expect(b.textFr.dangerComment).toMatch(/^Au-dessus de 2100m risque marqué/);
    expect(b.textFr.summary).toContain("\nDéclenchements skieurs");
    expect(b.textFr.snowpackStability).toMatch(/^Bloc de texte stabilité/);
    expect(b.textFr.snowQuality).toMatch(/^Bloc de texte qualité/);
  });

  it("reads snow cover and fresh snow", () => {
    expect(b.snowCover).toEqual({
      date: "2023-10-26",
      limitNorth: 1600,
      limitSouth: 1800,
      levels: [
        { altitude: 1500, north: 0, south: 0 },
        { altitude: 2000, north: 20, south: 10 },
        { altitude: 2500, north: 40, south: 15 },
      ],
    });
    expect(b.freshSnow?.altitude).toBe(1800);
    expect(b.freshSnow?.days).toHaveLength(6);
    expect(b.freshSnow?.days[2]).toEqual({ date: "2023-10-24", min: 20, max: 30 });
  });
});

describe("parseBulletin, variations", () => {
  it("reads a single level for the whole massif", () => {
    const xml = EXAMPLE.replace(/<RISQUE RISQUE1=[^>]*\/>/, '<RISQUE RISQUE1="1" EVOLURISQUE1="" LOC1="" ALTITUDE="" RISQUE2="" EVOLURISQUE2="" LOC2="" RISQUEMAXI="1" COMMENTAIRE=""/>');
    const b = parsed(xml);
    expect(b.maxDanger).toBe(1);
    expect(b.danger).toEqual({ first: { level: 1, laterLevel: null }, second: null, split: { kind: "none" } });
    expect(b.textFr.dangerComment).toBeNull();
  });

  it("reads a geographic split", () => {
    const xml = EXAMPLE.replace(/<RISQUE RISQUE1=[^>]*\/>/, '<RISQUE RISQUE1="2" EVOLURISQUE1="" LOC1="E" ALTITUDE="" RISQUE2="3" EVOLURISQUE2="" LOC2="O" RISQUEMAXI="3"/>');
    expect(parsed(xml).danger.split).toEqual({ kind: "geographic", first: "east", second: "west" });
  });

  it("checks the massif it was asked for", () => {
    expect(parseBulletin(EXAMPLE, 12)).toMatchObject({ ok: false, kind: "parse" });
    expect(parseBulletin(EXAMPLE, 8).ok).toBe(true);
  });

  it("treats an out-of-season message as no bulletin", () => {
    expect(parseBulletin("<message>Pas de bulletin en dehors de la saison</message>")).toMatchObject({
      ok: false,
      kind: "unavailable",
    });
  });

  it("rejects a bulletin without a danger level", () => {
    const xml = EXAMPLE.replace(/RISQUE1="2"/, 'RISQUE1=""');
    expect(parseBulletin(xml)).toMatchObject({ ok: false, kind: "parse" });
  });
});
