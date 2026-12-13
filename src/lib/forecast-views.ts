/**
 * Pure views over a ResortForecast for the resort and week pages: 3-hour
 * blocks for the next days, and one row per day for the week trend.
 * Models are read in WEATHER_MODELS order (Météo-France first); a value from
 * the next model is used only where the first one has none.
 */
import { WEATHER_MODELS } from "@/config/models";
import { localHour } from "@/lib/forecast-parse";
import type { HourlyWeather, ModelForecast, PointForecast, WeatherModelId } from "@/lib/types";
import { MIN_WINDOW_COVERAGE, spread } from "@/lib/weather-summary";

type Range = { min: number; max: number } | null;

const ORDER = new Map(WEATHER_MODELS.map((m, i) => [m.id, i]));

function ordered(models: ModelForecast[]): ModelForecast[] {
  return [...models].sort((a, b) => (ORDER.get(a.model) ?? 99) - (ORDER.get(b.model) ?? 99));
}

/** Hour labels of the series, from the longest model. */
function timeline(models: ModelForecast[]): string[] {
  return models.reduce<string[]>((longest, m) => (m.hours.length > longest.length ? m.hours.map((h) => h.time) : longest), []);
}

function at(model: ModelForecast, time: string): HourlyWeather | undefined {
  return model.hours.find((h) => h.time === time);
}

/** First non-null value of `key` at `time`, models in display order. */
function first<K extends keyof HourlyWeather>(
  models: ModelForecast[],
  time: string,
  key: K,
): { value: NonNullable<HourlyWeather[K]>; model: WeatherModelId } | null {
  for (const m of models) {
    const value = at(m, time)?.[key];
    if (value !== null && value !== undefined) return { value: value as NonNullable<HourlyWeather[K]>, model: m.model };
  }
  return null;
}

/** Sum of `key` over `times` for one model; null below the coverage threshold. */
function total(model: ModelForecast, times: string[], key: "snowfall" | "sunshine"): number | null {
  let sum = 0;
  let known = 0;
  for (const t of times) {
    const value = at(model, t)?.[key];
    if (typeof value === "number") {
      sum += value;
      known++;
    }
  }
  return times.length > 0 && known / times.length >= MIN_WINDOW_COVERAGE ? sum : null;
}

// 3-hour blocks
// ---------------------------------------------------------------------------

export interface ForecastBlock {
  /** Local start of the block, `YYYY-MM-DDTHH:mm`. */
  start: string;
  temperature: number | null;
  /** Snowfall over the block, across models. */
  snowfall: Range;
  windSpeed: number | null;
  windGusts: number | null;
  windDirection: number | null;
  weatherCode: number | null;
  isDay: boolean | null;
}

/**
 * `count` consecutive blocks of `size` hours, starting at the block that
 * contains `now`. Blocks start on multiples of `size` hours (00, 03, 06…).
 */
export function forecastBlocks(point: PointForecast, now: string, count = 24, size = 3): ForecastBlock[] {
  const models = ordered(point.models);
  const times = timeline(models);
  const hour = localHour(now);
  if (!hour) return [];
  let startIndex = times.indexOf(hour);
  if (startIndex < 0) return [];
  while (startIndex > 0 && Number(times[startIndex].slice(11, 13)) % size !== 0) startIndex--;

  const blocks: ForecastBlock[] = [];
  for (let i = startIndex; i + size <= times.length && blocks.length < count; i += size) {
    const span = times.slice(i, i + size);
    const middle = span[Math.floor(size / 2)];
    const gusts = span.map((t) => first(models, t, "windGusts")?.value ?? null).filter((v): v is number => v !== null);
    const speeds = span.map((t) => first(models, t, "windSpeed")?.value ?? null).filter((v): v is number => v !== null);
    blocks.push({
      start: span[0],
      temperature: first(models, span[0], "temperature")?.value ?? null,
      snowfall: spread(models.map((m) => total(m, span, "snowfall"))),
      windSpeed: speeds.length ? Math.max(...speeds) : null,
      windGusts: gusts.length ? Math.max(...gusts) : null,
      windDirection: first(models, middle, "windDirection")?.value ?? null,
      weatherCode: first(models, middle, "weatherCode")?.value ?? null,
      isDay: first(models, middle, "isDay")?.value ?? null,
    });
  }
  return blocks;
}

// Daily trend
// ---------------------------------------------------------------------------

/** Daylight hours that count as good weather for skiing up top. */
export const GOOD_WEATHER = { maxCloudCover: 30, maxGusts: 50, maxSnowfall: 0.1 } as const;

export interface DayTrend {
  /** Local date, `YYYY-MM-DD`. */
  date: string;
  /** Snowfall at the top over the day, across models (cm). */
  snowTop: Range;
  /** Number of models with a full day of snowfall data. */
  snowModels: number;
  /** Freezing level over the day (m), from the first model that has it. */
  freezingLevel: Range;
  freezingModel: WeatherModelId | null;
  /** Temperature at the top over the day (°C). */
  temperatureTop: Range;
  /** Strongest gust at the top (km/h). */
  gustsTop: number | null;
  /** Sunshine at the top, hours, across models. */
  sunshineTop: Range;
  /** Longest run of good-weather daylight hours at the top, if any. */
  goodWindow: { start: string; end: string; hours: number } | null;
}

function range(values: (number | null | undefined)[]): Range {
  return spread(values);
}

function goodWindow(models: ModelForecast[], times: string[]): DayTrend["goodWindow"] {
  let best: DayTrend["goodWindow"] = null;
  let runStart = -1;
  const close = (endIndex: number) => {
    if (runStart < 0) return;
    const hours = endIndex - runStart;
    if (!best || hours > best.hours) {
      // The window ends at the end of its last hour.
      const last = times[endIndex - 1];
      const endHour = String(Number(last.slice(11, 13)) + 1).padStart(2, "0");
      best = { start: times[runStart], end: `${last.slice(0, 11)}${endHour}:00`, hours };
    }
    runStart = -1;
  };
  times.forEach((t, i) => {
    const day = first(models, t, "isDay")?.value;
    const cloud = first(models, t, "cloudCover")?.value;
    const gusts = first(models, t, "windGusts")?.value;
    const snow = first(models, t, "snowfall")?.value;
    const good =
      day === true &&
      typeof cloud === "number" &&
      cloud <= GOOD_WEATHER.maxCloudCover &&
      typeof gusts === "number" &&
      gusts <= GOOD_WEATHER.maxGusts &&
      (snow ?? 0) <= GOOD_WEATHER.maxSnowfall;
    if (good && runStart < 0) runStart = i;
    if (!good) close(i);
  });
  close(times.length);
  return best;
}

/** One row per local day, starting with the day that contains `now`. */
export function dailyTrend(base: PointForecast, top: PointForecast, now: string, days = 7): DayTrend[] {
  const topModels = ordered(top.models);
  const baseModels = ordered(base.models);
  const today = localHour(now)?.slice(0, 10);
  if (!today) return [];
  const dates = [...new Set(timeline(topModels).map((t) => t.slice(0, 10)))].filter((d) => d >= today).slice(0, days);

  return dates.map((date) => {
    const times = timeline(topModels).filter((t) => t.startsWith(date));
    const snow = topModels.map((m) => total(m, times, "snowfall"));
    const sunshine = topModels.map((m) => {
      const seconds = total(m, times, "sunshine");
      return seconds === null ? null : seconds / 3600;
    });
    // Only ICON gives a freezing level; look at both points, base first.
    const freezingSource = [...baseModels, ...topModels].find((m) =>
      times.some((t) => typeof at(m, t)?.freezingLevel === "number"),
    );
    const freezing = freezingSource ? times.map((t) => at(freezingSource, t)?.freezingLevel ?? null) : [];
    const gusts = times.map((t) => first(topModels, t, "windGusts")?.value ?? null).filter((v): v is number => v !== null);

    return {
      date,
      snowTop: range(snow),
      snowModels: snow.filter((v) => v !== null).length,
      freezingLevel: range(freezing),
      freezingModel: freezingSource?.model ?? null,
      temperatureTop: range(times.map((t) => first(topModels, t, "temperature")?.value ?? null)),
      gustsTop: gusts.length ? Math.max(...gusts) : null,
      sunshineTop: range(sunshine),
      goodWindow: goodWindow(topModels, times),
    };
  });
}
