import { WEATHER_MODELS } from "@/config/models";
import type {
  HourlyWeather,
  ModelForecast,
  PointForecast,
  Resort,
  ResortForecast,
  ResortLevel,
  WeatherModelId,
} from "@/lib/types";

/**
 * Pure Open-Meteo request building and response parsing.
 * No framework or server-only imports, so it can be unit-tested directly.
 */

export const OPEN_METEO_URL = "https://api.open-meteo.com/v1/forecast";
export const TIMEZONE = "Europe/Paris";

/** Open-Meteo numeric hourly variable → field of `HourlyWeather`. */
const NUMERIC_VARIABLES = {
  temperature_2m: "temperature",
  snowfall: "snowfall",
  snow_depth: "snowDepth",
  freezing_level_height: "freezingLevel",
  wind_speed_10m: "windSpeed",
  wind_gusts_10m: "windGusts",
  wind_direction_10m: "windDirection",
  cloud_cover: "cloudCover",
  sunshine_duration: "sunshine",
  weather_code: "weatherCode",
} as const satisfies Record<string, keyof Omit<HourlyWeather, "time" | "isDay">>;

type NumericVariable = keyof typeof NUMERIC_VARIABLES;

const HOURLY_VARIABLES = [...Object.keys(NUMERIC_VARIABLES), "is_day"];

/** Past days are included so that fresh snow over 24 h / 72 h can be summed. */
const PAST_DAYS = 3;
const FORECAST_DAYS = 7;

/**
 * One request for both points of a resort and every model.
 * Times are requested as Unix seconds and converted to Paris wall-clock
 * labels here, so DST is handled by `Intl` rather than by a fixed offset.
 */
export function buildForecastUrl(resort: Resort): string {
  const points = [resort.base, resort.top];
  const params = new URLSearchParams({
    latitude: points.map((p) => p.latitude).join(","),
    longitude: points.map((p) => p.longitude).join(","),
    elevation: points.map((p) => p.altitude).join(","),
    hourly: HOURLY_VARIABLES.join(","),
    models: WEATHER_MODELS.map((m) => m.id).join(","),
    timezone: TIMEZONE,
    timeformat: "unixtime",
    past_days: String(PAST_DAYS),
    forecast_days: String(FORECAST_DAYS),
  });
  return `${OPEN_METEO_URL}?${params.toString()}`;
}

// ---------------------------------------------------------------------------
// Time
// ---------------------------------------------------------------------------

const wallClockFormatters = new Map<string, Intl.DateTimeFormat>();

/** Local wall-clock label `YYYY-MM-DDTHH:mm` of an instant (ms since epoch). */
export function wallClock(epochMs: number, timeZone: string = TIMEZONE): string {
  let formatter = wallClockFormatters.get(timeZone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat("en-GB", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    });
    wallClockFormatters.set(timeZone, formatter);
  }
  const parts: Record<string, string> = {};
  for (const part of formatter.formatToParts(new Date(epochMs))) parts[part.type] = part.value;
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`;
}

/** Local wall-clock hour `YYYY-MM-DDTHH:00` of an ISO instant, or null if invalid. */
export function localHour(instant: string, timeZone: string = TIMEZONE): string | null {
  const ms = Date.parse(instant);
  if (Number.isNaN(ms)) return null;
  return `${wallClock(ms, timeZone).slice(0, 13)}:00`;
}

// ---------------------------------------------------------------------------
// Parsing
// ---------------------------------------------------------------------------

interface OpenMeteoLocation {
  elevation: number;
  utc_offset_seconds: number;
  hourly: Record<string, unknown[]>;
}

/**
 * Maps a raw multi-location, multi-model response to `ResortForecast`.
 * Throws on an unexpected shape; the caller turns that into a "parse" error.
 */
export function parseForecast(resort: Resort, payload: unknown, fetchedAt: string): ResortForecast {
  // One location per point, in request order: [base, top].
  if (!Array.isArray(payload) || payload.length !== 2) {
    throw new Error("expected an array of two locations (base, top)");
  }
  const [base, top] = payload.map(asLocation);

  return {
    resortSlug: resort.slug,
    timezone: TIMEZONE,
    utcOffsetSeconds: base.utc_offset_seconds,
    base: parsePoint("base", base),
    top: parsePoint("top", top),
    fetchedAt,
  };
}

function asLocation(value: unknown): OpenMeteoLocation {
  if (typeof value !== "object" || value === null) {
    throw new Error("location is not an object");
  }
  const location = value as Partial<OpenMeteoLocation>;
  if (typeof location.elevation !== "number") throw new Error("missing elevation");
  if (typeof location.utc_offset_seconds !== "number") throw new Error("missing utc_offset_seconds");
  if (typeof location.hourly !== "object" || location.hourly === null) {
    throw new Error("missing hourly block");
  }
  if (!Array.isArray(location.hourly.time)) throw new Error("missing hourly.time");
  return location as OpenMeteoLocation;
}

function parsePoint(level: ResortLevel, location: OpenMeteoLocation): PointForecast {
  const times = location.hourly.time.map((t) => {
    if (typeof t !== "number" || !Number.isFinite(t)) {
      throw new Error("hourly.time must contain Unix timestamps (timeformat=unixtime)");
    }
    return wallClock(t * 1000);
  });

  const models: ModelForecast[] = WEATHER_MODELS.map(({ id }) => ({
    model: id,
    hours: times.map((time, index) => {
      const hour: HourlyWeather = {
        time,
        temperature: null,
        snowfall: null,
        snowDepth: null,
        freezingLevel: null,
        windSpeed: null,
        windGusts: null,
        windDirection: null,
        cloudCover: null,
        sunshine: null,
        weatherCode: null,
        isDay: null,
      };
      for (const [variable, field] of Object.entries(NUMERIC_VARIABLES)) {
        hour[field] = readNumber(location.hourly, variable as NumericVariable, id, index);
      }
      const isDay = readNumber(location.hourly, "is_day", id, index);
      hour.isDay = isDay === null ? null : isDay === 1;
      return hour;
    }),
  }));

  return { level, altitude: location.elevation, models };
}

function readNumber(
  hourly: Record<string, unknown[]>,
  variable: string,
  model: WeatherModelId,
  index: number,
): number | null {
  // With several models, Open-Meteo suffixes each series with the model id.
  const value = hourly[`${variable}_${model}`]?.[index];
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}
