import { describe, expect, it } from "vitest";

import { dangerInfo } from "@/lib/danger";
import { failure, userMessage } from "@/lib/result";
import type { DataErrorKind } from "@/lib/types";

const KINDS: DataErrorKind[] = ["network", "http", "parse", "unavailable"];
const SOURCES = ["weather", "bulletin"] as const;

describe("failure", () => {
  it("builds an error result with a timestamp", () => {
    const result = failure("http", "Open-Meteo answered 502");
    expect(result.ok).toBe(false);
    expect(result.error.kind).toBe("http");
    expect(result.error.message).toBe("Open-Meteo answered 502");
    expect(Number.isNaN(Date.parse(result.error.at))).toBe(false);
  });
});

describe("userMessage", () => {
  const raw = "ECONNREFUSED at C:\\Users\\someone\\fixtures\\open-meteo\\x.json: secret-token-123";

  for (const source of SOURCES) {
    for (const kind of KINDS) {
      it(`never leaks the raw message (${source}, ${kind})`, () => {
        const message = userMessage(failure(kind, raw).error, source);
        expect(message.length).toBeGreaterThan(0);
        expect(message).not.toContain(raw);
        expect(message).not.toMatch(/ECONN|secret|fixtures|\\|\.json|Open-Meteo/);
      });
    }
  }

  it("uses the agreed copy", () => {
    expect(userMessage(failure("unavailable", raw).error, "bulletin")).toBe(
      "No avalanche bulletin available right now. Check the official Météo-France bulletin before heading off-piste.",
    );
    expect(userMessage(failure("network", raw).error, "weather")).toBe(
      "The weather service could not be reached. We will try again in a few minutes.",
    );
  });

  it("points to the official bulletin for every bulletin error", () => {
    for (const kind of KINDS) {
      expect(userMessage(failure(kind, raw).error, "bulletin")).toContain("official Météo-France bulletin");
    }
  });
});

describe("dangerInfo", () => {
  it("returns the scale entry for levels 1–5", () => {
    expect(dangerInfo(3)).toMatchObject({ level: 3, name: "Considerable" });
    expect(dangerInfo(1)?.swatch).toContain("text-ink");
  });

  it("returns null for anything else", () => {
    for (const level of [0, 6, -1, 2.5, Number.NaN]) {
      expect(dangerInfo(level)).toBeNull();
    }
  });
});
