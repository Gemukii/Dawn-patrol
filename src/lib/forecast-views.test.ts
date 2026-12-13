import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

import { RESORTS } from "@/config/resorts";
import { FIXTURE_REFERENCE_TIME } from "@/lib/clock";
import { parseForecast } from "@/lib/forecast-parse";
import { dailyTrend, forecastBlocks } from "@/lib/forecast-views";

function fixture(slug: string) {
  const resort = RESORTS.find((r) => r.slug === slug)!;
  const payload = JSON.parse(readFileSync(path.join(process.cwd(), "fixtures", "open-meteo", `${slug}.json`), "utf8"));
  return parseForecast(resort, payload, FIXTURE_REFERENCE_TIME);
}

describe.each(RESORTS.map((r) => r.slug))("forecast views for %s (fixtures)", (slug) => {
  const forecast = fixture(slug);

  it("gives 24 consecutive 3-hour blocks from the current block", () => {
    const blocks = forecastBlocks(forecast.top, FIXTURE_REFERENCE_TIME);
    expect(blocks).toHaveLength(24);
    // 07:00 Paris falls in the 06:00 block.
    expect(blocks[0].start).toBe("2026-12-06T06:00");
    expect(blocks[1].start).toBe("2026-12-06T09:00");
    expect(blocks.every((b) => b.temperature !== null)).toBe(true);
    expect(blocks.every((b) => b.snowfall !== null)).toBe(true);
  });

  it("gives 7 days with snow, freezing level and gusts", () => {
    const days = dailyTrend(forecast.base, forecast.top, FIXTURE_REFERENCE_TIME);
    expect(days).toHaveLength(7);
    expect(days[0].date).toBe("2026-12-06");
    expect(days.every((d) => d.snowTop !== null && d.gustsTop !== null)).toBe(true);
    expect(days[0].freezingModel).toBe("icon_seamless");
    for (const d of days) {
      if (d.goodWindow) expect(d.goodWindow.hours).toBeGreaterThan(0);
    }
  });
});

describe("forecastBlocks", () => {
  it("returns nothing for an instant outside the series", () => {
    expect(forecastBlocks(fixture("alpe-dhuez").top, "2030-01-01T00:00:00Z")).toEqual([]);
  });
});
