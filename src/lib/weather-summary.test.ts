import { describe, expect, it } from "vitest";

import { wallClock } from "@/lib/forecast-parse";
import type { HourlyWeather, ModelForecast, ResortForecast, WeatherModelId } from "@/lib/types";
import { snapshot, spread, summarize, windowSum } from "@/lib/weather-summary";

/** Series start: 2026-12-03T00:00 Paris (UTC+1). */
const START = Date.parse("2026-12-02T23:00:00Z");
const HOURS = 240;
const HOUR_MS = 3_600_000;
/** 2026-12-06T07:00 Paris: index 79 of the series. */
const NOW = "2026-12-06T06:20:00Z";
const NOW_INDEX = 79;

function hour(index: number, overrides: Partial<HourlyWeather> = {}): HourlyWeather {
  return {
    time: wallClock(START + index * HOUR_MS),
    temperature: -5,
    snowfall: 1,
    snowDepth: null,
    freezingLevel: 1500,
    windSpeed: 20,
    windGusts: 40,
    windDirection: 270,
    cloudCover: 50,
    sunshine: 0,
    weatherCode: 3,
    isDay: true,
    ...overrides,
  };
}

function model(id: WeatherModelId, at: (index: number) => Partial<HourlyWeather> = () => ({})): ModelForecast {
  return { model: id, hours: Array.from({ length: HOURS }, (_, i) => hour(i, at(i))) };
}

function forecast(top: ModelForecast[], base: ModelForecast[] = top): ResortForecast {
  return {
    resortSlug: "test",
    timezone: "Europe/Paris",
    utcOffsetSeconds: 3600,
    base: { level: "base", altitude: 1800, models: base },
    top: { level: "top", altitude: 3300, models: top },
    fetchedAt: NOW,
  };
}

describe("windows around the reference hour", () => {
  const uniform = model("meteofrance_seamless");

  it("finds the reference hour in Paris time", () => {
    expect(snapshot(uniform, "2026-12-06T07:00").now?.time).toBe("2026-12-06T07:00");
    expect(summarize(forecast([uniform]), NOW).referenceHour).toBe("2026-12-06T07:00");
  });

  it("sums the 24 h and 72 h up to and including the reference hour", () => {
    const s = snapshot(uniform, "2026-12-06T07:00");
    expect(s.snowPast24h).toBe(24);
    expect(s.snowPast72h).toBe(72);
    expect(s.snowNext24h).toBe(24);
  });

  it("counts the reference hour in the past window, not the next one", () => {
    const spike = model("meteofrance_seamless", (i) => ({ snowfall: i === NOW_INDEX ? 10 : 0 }));
    const s = snapshot(spike, "2026-12-06T07:00");
    expect(s.snowPast24h).toBe(10);
    expect(s.snowNext24h).toBe(0);
  });

  it("returns ranges across models", () => {
    const light = model("meteofrance_seamless", () => ({ snowfall: 0.5 }));
    const heavy = model("icon_seamless", () => ({ snowfall: 2 }));
    const summary = summarize(forecast([light, heavy]), NOW);
    expect(summary.snow24).toEqual({ min: 12, max: 48 });
    expect(summary.snow72).toEqual({ min: 36, max: 144 });
    expect(summary.snowNext24).toEqual({ min: 12, max: 48 });
  });
});

describe("partial windows", () => {
  it("keeps a total when at most 10% of the hours are missing", () => {
    // 2 of 24 missing: 22 / 24 = 91.7%.
    const m = model("icon_seamless", (i) => ({ snowfall: i === 70 || i === 71 ? null : 1 }));
    expect(snapshot(m, "2026-12-06T07:00").snowPast24h).toBe(22);
  });

  it("drops a total when more than 10% of the hours are missing", () => {
    // 3 of 24 missing: 21 / 24 = 87.5%.
    const m = model("icon_seamless", (i) => ({ snowfall: i >= 69 && i <= 71 ? null : 1 }));
    expect(snapshot(m, "2026-12-06T07:00").snowPast24h).toBeNull();
  });

  it("drops a total when the window runs past the end of the series", () => {
    // A model whose horizon ends 12 h after the reference hour.
    const short = model("meteofrance_seamless", (i) => ({ snowfall: i > NOW_INDEX + 12 ? null : 1 }));
    expect(snapshot(short, "2026-12-06T07:00").snowNext24h).toBeNull();
  });

  it("drops a total when the window starts before the series", () => {
    // 2026-12-04T07:00 is index 31: only 32 of the 72 past hours exist.
    const m = model("meteofrance_seamless");
    const s = snapshot(m, "2026-12-04T07:00");
    expect(s.snowPast24h).toBe(24);
    expect(s.snowPast72h).toBeNull();
  });

  it("handles an empty window", () => {
    expect(windowSum([], 0, 0, (h) => h.snowfall)).toBeNull();
  });
});

describe("missing reference hour", () => {
  it("returns nulls when `now` is outside the series", () => {
    const summary = summarize(forecast([model("meteofrance_seamless")]), "2027-01-15T07:00:00Z");
    expect(summary.referenceHour).toBe("2027-01-15T08:00");
    expect(summary.snow24).toBeNull();
    expect(summary.snow72).toBeNull();
    expect(summary.snowNext24).toBeNull();
    expect(summary.wind).toBeNull();
    expect(summary.windDirection).toBeNull();
    expect(summary.isDay).toBeNull();
    expect(summary.topNow).toBeNull();
    expect(summary.freezingLevel).toBeNull();
  });

  it("returns nulls when `now` is not a date", () => {
    const summary = summarize(forecast([model("meteofrance_seamless")]), "garbage");
    expect(summary.referenceHour).toBe("");
    expect(summary.topNow).toBeNull();
    expect(summary.snowTop[0].now).toBeNull();
  });
});

describe("conditions now", () => {
  it("takes wind direction and day/night from the first model that has them", () => {
    const arome = model("meteofrance_seamless", () => ({ windDirection: null, isDay: null }));
    const icon = model("icon_seamless", () => ({ windDirection: 315, isDay: false }));
    const ecmwf = model("ecmwf_ifs", () => ({ windDirection: 90, isDay: true }));
    const summary = summarize(forecast([arome, icon, ecmwf]), NOW);
    expect(summary.windDirection).toEqual({ model: "icon_seamless", degrees: 315 });
    expect(summary.isDay).toBe(false);
  });

  it("keeps a north wind (0°) rather than treating it as missing", () => {
    const summary = summarize(forecast([model("ecmwf_ifs", () => ({ windDirection: 0 }))]), NOW);
    expect(summary.windDirection).toEqual({ model: "ecmwf_ifs", degrees: 0 });
  });

  it("prefers the base freezing level", () => {
    const top = model("meteofrance_seamless", () => ({ freezingLevel: 2000 }));
    const base = model("meteofrance_seamless", () => ({ freezingLevel: 1900 }));
    expect(summarize(forecast([top], [base]), NOW).freezingLevel).toEqual({
      model: "meteofrance_seamless",
      value: 1900,
    });
  });
});

describe("spread", () => {
  it("ignores missing and non-finite values", () => {
    expect(spread([null, undefined, Number.NaN])).toBeNull();
    expect(spread([3, null, 1])).toEqual({ min: 1, max: 3 });
  });
});
