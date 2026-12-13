import { describe, expect, it } from "vitest";

import {
  DASH,
  formatCompass,
  formatDateTime,
  formatDay,
  formatInt,
  formatLongDate,
  formatRange,
  formatSnow,
  formatTemperature,
  formatTime,
} from "@/lib/format";

describe("formatSnow", () => {
  it("shows missing values as a dash, never as 0", () => {
    expect(formatSnow(null)).toBe(DASH);
    expect(formatSnow(undefined)).toBe(DASH);
    expect(formatSnow(Number.NaN)).toBe(DASH);
  });

  it("shows trace amounts as <1 and rounds the rest", () => {
    expect(formatSnow(0)).toBe("0");
    expect(formatSnow(0.2)).toBe("<1");
    expect(formatSnow(0.5)).toBe("1");
    expect(formatSnow(12.4)).toBe("12");
  });

  it("never shows a negative amount", () => {
    expect(formatSnow(-0.3)).toBe("0");
  });
});

describe("formatRange", () => {
  it("shows a dash for no range", () => {
    expect(formatRange(null)).toBe(DASH);
  });

  it("collapses ends that round to the same value", () => {
    expect(formatRange({ min: 20.6, max: 21.4 })).toBe("21");
  });

  it("formats a normal range", () => {
    expect(formatRange({ min: 21, max: 38 }, formatSnow)).toBe("21–38");
  });

  it("shows a range that tops out at a trace as a trace", () => {
    expect(formatRange({ min: 0, max: 0.3 }, formatSnow)).toBe("<1");
    expect(formatRange({ min: 0.1, max: 0.3 }, formatSnow)).toBe("<1");
  });

  it("shows a trace at the low end as 0", () => {
    expect(formatRange({ min: 0.2, max: 5 }, formatSnow)).toBe("0–5");
  });
});

describe("formatTemperature", () => {
  it("never shows -0", () => {
    expect(formatTemperature(-0.4)).toBe("0°");
    expect(formatTemperature(0.4)).toBe("0°");
  });

  it("rounds and keeps the sign", () => {
    expect(formatTemperature(-12.6)).toBe("-13°");
    expect(formatTemperature(3.5)).toBe("4°");
  });

  it("shows missing values as a dash", () => {
    expect(formatTemperature(null)).toBe(DASH);
    expect(formatTemperature(Number.POSITIVE_INFINITY)).toBe(DASH);
  });
});

describe("formatInt", () => {
  it("groups thousands and avoids -0", () => {
    expect(formatInt(3330)).toBe("3,330");
    expect(formatInt(-0.2)).toBe("0");
    expect(formatInt(null)).toBe(DASH);
  });
});

describe("formatCompass", () => {
  it("maps degrees to 8 points", () => {
    expect(formatCompass(0)).toBe("N");
    expect(formatCompass(22)).toBe("N");
    expect(formatCompass(23)).toBe("NE");
    expect(formatCompass(90)).toBe("E");
    expect(formatCompass(180)).toBe("S");
    expect(formatCompass(225)).toBe("SW");
    expect(formatCompass(315)).toBe("NW");
    expect(formatCompass(338)).toBe("N");
    expect(formatCompass(360)).toBe("N");
  });

  it("normalises out-of-range angles", () => {
    expect(formatCompass(-90)).toBe("W");
    expect(formatCompass(450)).toBe("E");
  });

  it("shows a dash when unknown", () => {
    expect(formatCompass(null)).toBe(DASH);
    expect(formatCompass(Number.NaN)).toBe(DASH);
  });
});

describe("dates in Paris time", () => {
  it("formats date and time", () => {
    expect(formatDateTime("2026-12-05T05:10:00Z")).toBe("Sat 5 Dec, 06:10");
    expect(formatTime("2026-12-05T12:36:00Z")).toBe("13:36");
    expect(formatLongDate("2026-11-27T12:00:00Z")).toBe("Friday 27 November");
  });

  it("follows summer time", () => {
    expect(formatDateTime("2026-07-04T05:10:00Z")).toBe("Sat 4 Jul, 07:10");
  });

  it("uses the Paris date, not the UTC date, around midnight", () => {
    expect(formatDateTime("2026-12-05T23:30:00Z")).toBe("Sun 6 Dec, 00:30");
  });

  it("shows a dash for an invalid date instead of throwing", () => {
    expect(formatTime("nope")).toBe(DASH);
    expect(formatDateTime("")).toBe(DASH);
    expect(formatLongDate("nope")).toBe(DASH);
  });
});

describe("formatDay", () => {
  it("reads a local date on its own calendar day, in winter and summer", () => {
    expect(formatDay("2026-12-13")).toBe("Sun 13 Dec");
    expect(formatDay("2026-07-01")).toBe("Wed 1 Jul");
    expect(formatDay("nope")).toBe(DASH);
  });
});
