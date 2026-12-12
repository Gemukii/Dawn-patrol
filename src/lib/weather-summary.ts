import { localHour } from "@/lib/forecast-parse";
import type { HourlyWeather, ModelForecast, ResortForecast, WeatherModelId } from "@/lib/types";

/**
 * Pure helpers that derive headline numbers from a forecast.
 * The reference time is always passed in, so results are deterministic
 * and can be computed inside cached scopes.
 */

/**
 * A window total is only shown when at least this share of its hours has
 * data: a partial sum would understate the real amount.
 */
export const MIN_WINDOW_COVERAGE = 0.9;

/** Index of the hour matching `hour`, or -1 if it is outside the series. */
export function hourIndex(hours: HourlyWeather[], hour: string): number {
  return hours.findIndex((h) => h.time === hour);
}

/**
 * Sum of a nullable series over the index window `[from, to)`.
 * Hours outside the series count as missing. Returns null unless at least
 * `MIN_WINDOW_COVERAGE` of the window's hours have a value.
 */
export function windowSum(
  hours: HourlyWeather[],
  from: number,
  to: number,
  pick: (h: HourlyWeather) => number | null,
): number | null {
  const length = to - from;
  if (length <= 0) return null;
  let total = 0;
  let seen = 0;
  for (let i = Math.max(0, from); i < Math.min(hours.length, to); i++) {
    const value = pick(hours[i]);
    if (value !== null) {
      total += value;
      seen++;
    }
  }
  return seen >= Math.ceil(length * MIN_WINDOW_COVERAGE) ? total : null;
}

export interface ModelSnapshot {
  model: WeatherModelId;
  /** Conditions at the reference hour. */
  now: HourlyWeather | null;
  /** Snowfall in cm over the 24 h / 72 h up to the reference hour. */
  snowPast24h: number | null;
  snowPast72h: number | null;
  /** Snowfall in cm over the 24 h after the reference hour. */
  snowNext24h: number | null;
}

export function snapshot(model: ModelForecast, referenceHour: string | null): ModelSnapshot {
  const i = referenceHour === null ? -1 : hourIndex(model.hours, referenceHour);
  if (i === -1) {
    return { model: model.model, now: null, snowPast24h: null, snowPast72h: null, snowNext24h: null };
  }
  const snow = (h: HourlyWeather) => h.snowfall;
  return {
    model: model.model,
    now: model.hours[i],
    // Open-Meteo snowfall is the amount over the preceding hour, so the
    // reference hour itself belongs to the past window.
    snowPast24h: windowSum(model.hours, i - 23, i + 1, snow),
    snowPast72h: windowSum(model.hours, i - 71, i + 1, snow),
    snowNext24h: windowSum(model.hours, i + 1, i + 25, snow),
  };
}

/**
 * Conditions at the reference hour from the first model that has them,
 * in display order (Météo-France first: highest resolution over the Alps).
 */
export function firstAvailableNow(
  models: ModelForecast[],
  referenceHour: string | null,
): { model: WeatherModelId; hour: HourlyWeather } | null {
  if (referenceHour === null) return null;
  for (const model of models) {
    const hour = model.hours[hourIndex(model.hours, referenceHour)];
    if (hour && hour.temperature !== null && hour.weatherCode !== null) {
      return { model: model.model, hour };
    }
  }
  return null;
}

/** Min and max of the non-null values, or null if there are none. */
export function spread(values: (number | null | undefined)[]): { min: number; max: number } | null {
  const known = values.filter((v): v is number => typeof v === "number" && Number.isFinite(v));
  if (known.length === 0) return null;
  return { min: Math.min(...known), max: Math.max(...known) };
}

/** Headline numbers for one resort, as shown on the home page. */
export interface ResortSummary {
  /** Paris wall-clock hour the summary refers to, `YYYY-MM-DDTHH:00` ("" if `now` is invalid). */
  referenceHour: string;
  /** Per-model snowfall at the top, in display order. */
  snowTop: ModelSnapshot[];
  /** Ranges across models at the top, in cm. */
  snow72: { min: number; max: number } | null;
  snow24: { min: number; max: number } | null;
  snowNext24: { min: number; max: number } | null;
  /** Ranges across models at the top, now, in km/h. */
  wind: { min: number; max: number } | null;
  gusts: { min: number; max: number } | null;
  /** Direction the wind comes from at the top, now. */
  windDirection: { model: WeatherModelId; degrees: number } | null;
  /** Whether it is daytime at the top, now. */
  isDay: boolean | null;
  topNow: { model: WeatherModelId; hour: HourlyWeather } | null;
  baseNow: { model: WeatherModelId; hour: HourlyWeather } | null;
  freezingLevel: { model: WeatherModelId; value: number } | null;
}

/** Summary of `forecast` at the instant `now` (ISO 8601). */
export function summarize(forecast: ResortForecast, now: string): ResortSummary {
  const hour = localHour(now, forecast.timezone);
  const top = forecast.top.models.map((m) => snapshot(m, hour));
  const base = forecast.base.models.map((m) => snapshot(m, hour));
  const freezing = [...base, ...top].find((s) => s.now?.freezingLevel != null);
  const direction = top.find((s) => s.now?.windDirection != null);
  const day = top.find((s) => s.now?.isDay != null);

  return {
    referenceHour: hour ?? "",
    snowTop: top,
    snow72: spread(top.map((s) => s.snowPast72h)),
    snow24: spread(top.map((s) => s.snowPast24h)),
    snowNext24: spread(top.map((s) => s.snowNext24h)),
    wind: spread(top.map((s) => s.now?.windSpeed)),
    gusts: spread(top.map((s) => s.now?.windGusts)),
    windDirection:
      direction?.now?.windDirection != null
        ? { model: direction.model, degrees: direction.now.windDirection }
        : null,
    isDay: day?.now?.isDay ?? null,
    topNow: firstAvailableNow(forecast.top.models, hour),
    baseNow: firstAvailableNow(forecast.base.models, hour),
    freezingLevel:
      freezing?.now?.freezingLevel != null
        ? { model: freezing.model, value: freezing.now.freezingLevel }
        : null,
  };
}
