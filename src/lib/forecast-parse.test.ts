import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";

import { WEATHER_MODELS } from "@/config/models";
import { RESORTS } from "@/config/resorts";
import { buildForecastUrl, localHour, parseForecast, wallClock } from "@/lib/forecast-parse";
import { summarize } from "@/lib/weather-summary";

vi.mock("next/cache", () => ({ cacheLife: () => {}, cacheTag: () => {} }));
const { FIXTURE_REFERENCE_TIME, resolveReferenceTime } = await import("@/lib/clock");

function fixture(slug: string): unknown {
  const file = path.join(process.cwd(), "fixtures", "open-meteo", `${slug}.json`);
  return JSON.parse(readFileSync(file, "utf8"));
}

const FETCHED_AT = "2026-12-06T06:00:00.000Z";

describe("buildForecastUrl", () => {
  it("asks for every model, both points, Unix times and the new variables", () => {
    const url = new URL(buildForecastUrl(RESORTS[0]));
    expect(url.searchParams.get("models")).toBe("meteofrance_seamless,icon_seamless,ecmwf_ifs");
    expect(url.searchParams.get("elevation")).toBe("1860,3330");
    expect(url.searchParams.get("timeformat")).toBe("unixtime");
    expect(url.searchParams.get("hourly")?.split(",")).toEqual(
      expect.arrayContaining(["wind_direction_10m", "is_day", "snowfall"]),
    );
  });

  it("matches the request used to download each fixture", () => {
    for (const resort of RESORTS) {
      const url = new URL(buildForecastUrl(resort));
      const hourly = url.searchParams.get("hourly")!.split(",");
      const [base, top] = fixture(resort.slug) as { elevation: number; hourly: Record<string, unknown> }[];
      expect([base.elevation, top.elevation]).toEqual([resort.base.altitude, resort.top.altitude]);
      for (const variable of hourly) {
        for (const model of WEATHER_MODELS) {
          expect(top.hourly).toHaveProperty(`${variable}_${model.id}`);
        }
      }
    }
  });
});

describe("parseForecast with the fixtures", () => {
  for (const resort of RESORTS) {
    describe(resort.slug, () => {
      const forecast = parseForecast(resort, fixture(resort.slug), FETCHED_AT);

      it("maps both points and every model in display order", () => {
        expect(forecast.resortSlug).toBe(resort.slug);
        expect(forecast.timezone).toBe("Europe/Paris");
        expect(forecast.fetchedAt).toBe(FETCHED_AT);
        expect(forecast.base.altitude).toBe(resort.base.altitude);
        expect(forecast.top.altitude).toBe(resort.top.altitude);
        expect(forecast.top.models.map((m) => m.model)).toEqual(WEATHER_MODELS.map((m) => m.id));
      });

      it("labels hours in Paris wall-clock time", () => {
        const hours = forecast.top.models[0].hours;
        expect(hours).toHaveLength(240);
        expect(hours[0].time).toBe("2026-12-03T00:00");
        expect(hours.at(-1)?.time).toBe("2026-12-12T23:00");
      });

      it("reads wind direction and day/night", () => {
        const ecmwf = forecast.top.models.find((m) => m.model === "ecmwf_ifs")!;
        const noon = ecmwf.hours.find((h) => h.time === "2026-12-06T12:00")!;
        const midnight = ecmwf.hours.find((h) => h.time === "2026-12-06T00:00")!;
        expect(noon.windDirection).toBeGreaterThanOrEqual(0);
        expect(noon.windDirection).toBeLessThanOrEqual(360);
        expect(noon.isDay).toBe(true);
        expect(midnight.isDay).toBe(false);
      });

      it("keeps variables a model does not provide as null, not 0", () => {
        const ecmwf = forecast.top.models.find((m) => m.model === "ecmwf_ifs")!;
        expect(ecmwf.hours.every((h) => h.freezingLevel === null)).toBe(true);
      });

      it("gives real numbers at the fixture reference time", () => {
        const summary = summarize(forecast, FIXTURE_REFERENCE_TIME);
        expect(summary.referenceHour).toBe("2026-12-06T07:00");
        expect(summary.snow24).not.toBeNull();
        expect(summary.snow72).not.toBeNull();
        expect(summary.snowNext24).not.toBeNull();
        expect(summary.wind).not.toBeNull();
        expect(summary.windDirection).not.toBeNull();
        expect(summary.isDay).not.toBeNull();
        expect(summary.topNow).not.toBeNull();
        expect(summary.baseNow).not.toBeNull();
        expect(summary.freezingLevel).not.toBeNull();
        for (const model of summary.snowTop) {
          expect(model.snowPast72h).not.toBeNull();
        }
      });
    });
  }
});

describe("parseForecast with bad payloads", () => {
  const resort = RESORTS[0];

  it("rejects anything but two locations", () => {
    expect(() => parseForecast(resort, { error: true, reason: "x" }, FETCHED_AT)).toThrow();
    expect(() => parseForecast(resort, [], FETCHED_AT)).toThrow();
  });

  it("rejects ISO time strings (the request must use timeformat=unixtime)", () => {
    const location = { elevation: 1, utc_offset_seconds: 3600, hourly: { time: ["2026-12-06T00:00"] } };
    expect(() => parseForecast(resort, [location, location], FETCHED_AT)).toThrow(/Unix/);
  });

  it("turns non-numeric values into null", () => {
    const location = {
      elevation: 1,
      utc_offset_seconds: 3600,
      hourly: { time: [1796536800], snowfall_icon_seamless: ["1"], is_day_icon_seamless: [null] },
    };
    const forecast = parseForecast(resort, [location, location], FETCHED_AT);
    const icon = forecast.top.models.find((m) => m.model === "icon_seamless")!;
    expect(icon.hours[0].snowfall).toBeNull();
    expect(icon.hours[0].isDay).toBeNull();
  });
});

describe("Paris wall-clock conversion across DST", () => {
  it("skips 02:00 when clocks go forward (29 March 2026)", () => {
    expect(wallClock(Date.parse("2026-03-29T00:00:00Z"))).toBe("2026-03-29T01:00");
    expect(wallClock(Date.parse("2026-03-29T01:00:00Z"))).toBe("2026-03-29T03:00");
  });

  it("repeats 02:00 when clocks go back (25 October 2026)", () => {
    expect(wallClock(Date.parse("2026-10-25T00:00:00Z"))).toBe("2026-10-25T02:00");
    expect(wallClock(Date.parse("2026-10-25T01:00:00Z"))).toBe("2026-10-25T02:00");
    expect(wallClock(Date.parse("2026-10-25T02:00:00Z"))).toBe("2026-10-25T03:00");
  });

  it("uses the offset of the instant, not the one at fetch time", () => {
    expect(localHour("2026-07-01T10:20:00Z")).toBe("2026-07-01T12:00");
    expect(localHour("2026-12-01T10:20:00Z")).toBe("2026-12-01T11:00");
  });

  it("returns null for an invalid instant", () => {
    expect(localHour("not a date")).toBeNull();
  });
});

describe("resolveReferenceTime", () => {
  const now = new Date("2026-12-24T09:30:00Z");

  it("is the current time outside fixture mode", () => {
    expect(resolveReferenceTime({ DAWN_PATROL_NOW: "2026-12-06T06:00:00Z" }, now)).toBe(now.toISOString());
  });

  it("is the fixture default in fixture mode", () => {
    expect(resolveReferenceTime({ DAWN_PATROL_USE_FIXTURES: "1" }, now)).toBe(FIXTURE_REFERENCE_TIME);
  });

  it("honours a valid DAWN_PATROL_NOW in fixture mode", () => {
    const env = { DAWN_PATROL_USE_FIXTURES: "1", DAWN_PATROL_NOW: "2026-12-08T07:00:00+01:00" };
    expect(resolveReferenceTime(env, now)).toBe("2026-12-08T06:00:00.000Z");
    expect(resolveReferenceTime({ ...env, DAWN_PATROL_NOW: "soon" }, now)).toBe(FIXTURE_REFERENCE_TIME);
  });
});
