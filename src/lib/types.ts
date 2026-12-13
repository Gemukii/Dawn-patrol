/**
 * Normalised domain types. Every data source is mapped to these shapes
 * before it reaches the UI, so components never see raw API payloads.
 */

// ---------------------------------------------------------------------------
// Resorts
// ---------------------------------------------------------------------------

export interface GeoPoint {
  latitude: number;
  longitude: number;
  /** Altitude in metres, passed to Open-Meteo as `elevation`. */
  altitude: number;
  /** Human-readable name of the spot, e.g. "Pic Blanc". */
  label: string;
}

export interface Resort {
  /** URL-safe identifier, used in `/resort/[slug]`. */
  slug: string;
  name: string;
  /** Météo-France BERA massif. */
  massif: {
    id: number;
    name: string;
  };
  base: GeoPoint;
  top: GeoPoint;
}

export type ResortLevel = "base" | "top";

// ---------------------------------------------------------------------------
// Results
// ---------------------------------------------------------------------------

export type DataErrorKind =
  | "network" // the source could not be reached
  | "http" // the source answered with a non-2xx status
  | "parse" // the payload did not have the expected shape
  | "unavailable"; // no data published (e.g. out of season)

export interface DataError {
  kind: DataErrorKind;
  message: string;
  /** ISO 8601 timestamp of the failed attempt. */
  at: string;
}

/** A fetch never throws to the UI: it resolves to data or to an error. */
export type DataResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: DataError };

// ---------------------------------------------------------------------------
// Weather (Open-Meteo)
// ---------------------------------------------------------------------------

export type WeatherModelId =
  | "meteofrance_seamless"
  | "icon_seamless"
  | "ecmwf_ifs";

export interface WeatherModel {
  id: WeatherModelId;
  /** Short label for compact UI, e.g. "AROME". */
  shortName: string;
  /** Full label, e.g. "Météo-France AROME/ARPEGE". */
  name: string;
}

/**
 * One hour of forecast for one model at one point.
 * `null` means the model does not provide that variable or that hour
 * (each model has its own horizon and variable set).
 */
export interface HourlyWeather {
  /**
   * Local wall-clock time in Europe/Paris, `YYYY-MM-DDTHH:mm`.
   * Hours are consecutive in real time, so across a DST change a label can
   * be skipped (spring) or repeated (autumn).
   */
  time: string;
  temperature: number | null; // °C
  snowfall: number | null; // cm over the preceding hour
  snowDepth: number | null; // m
  freezingLevel: number | null; // m above sea level
  windSpeed: number | null; // km/h at 10 m
  windGusts: number | null; // km/h at 10 m
  windDirection: number | null; // degrees the wind comes from (0 = N, 90 = E)
  isDay: boolean | null;
  cloudCover: number | null; // %
  sunshine: number | null; // seconds of sunshine in the preceding hour
  weatherCode: number | null; // WMO weather interpretation code
}

export interface ModelForecast {
  model: WeatherModelId;
  hours: HourlyWeather[];
}

export interface PointForecast {
  level: ResortLevel;
  /** Altitude actually used by Open-Meteo, in metres. */
  altitude: number;
  models: ModelForecast[];
}

export interface ResortForecast {
  resortSlug: string;
  /** IANA time zone of the hourly `time` labels (Europe/Paris). */
  timezone: string;
  /**
   * UTC offset of `timezone` at fetch time, in seconds. Informational only:
   * it does not apply across a DST change, so never use it to convert times.
   */
  utcOffsetSeconds: number;
  base: PointForecast;
  top: PointForecast;
  /** ISO 8601 timestamp of when Dawn Patrol fetched this forecast. */
  fetchedAt: string;
}

// ---------------------------------------------------------------------------
// Avalanche bulletin (Météo-France BERA)
// ---------------------------------------------------------------------------

/** European avalanche danger scale. */
export type DangerLevel = 1 | 2 | 3 | 4 | 5;

export type Aspect = "N" | "NE" | "E" | "SE" | "S" | "SW" | "W" | "NW";

/** One danger level of the bulletin, and the level it moves to later in the day. */
export interface DangerBand {
  level: DangerLevel;
  /** EVOLURISQUE: the level this band changes to during the day, if any. */
  laterLevel: DangerLevel | null;
}

/**
 * How the bulletin splits its danger. The BERA either gives one level for the
 * whole massif, splits it at an altitude (`first` below, `second` above), or
 * splits it geographically (east/west or south/north of the massif).
 */
export type DangerSplit =
  | { kind: "none" }
  | { kind: "altitude"; boundary: number }
  | { kind: "geographic"; first: CompassSide; second: CompassSide };

export type CompassSide = "north" | "south" | "east" | "west";

export interface BulletinDanger {
  first: DangerBand;
  second: DangerBand | null;
  split: DangerSplit;
}

export interface SnowDepthAtAltitude {
  altitude: number; // m
  north: number | null; // cm
  south: number | null; // cm
}

export interface SnowCover {
  /** Day of the observation (YYYY-MM-DD). */
  date: string | null;
  /** Altitude of continuous snow cover on north and south slopes, m. */
  limitNorth: number | null;
  limitSouth: number | null;
  levels: SnowDepthAtAltitude[];
}

export interface FreshSnowDay {
  /** Day the 24 h window starts (YYYY-MM-DD), 06 UTC to 06 UTC. */
  date: string;
  min: number | null; // cm
  max: number | null; // cm
}

export interface AvalancheBulletin {
  massifId: number;
  /** Massif name as written by Météo-France. */
  massifName: string;
  /** ISO 8601 instant the bulletin was written. */
  issuedAt: string;
  /** ISO 8601 instant until which the bulletin is valid. */
  validUntil: string;
  /** True when this is an amended bulletin. */
  amended: boolean;
  /** Highest danger level of the validity period. */
  maxDanger: DangerLevel;
  danger: BulletinDanger;
  /** Aspects where the danger is greatest (the rose in the official bulletin). */
  exposedAspects: Aspect[];
  /** Trend for the day after: highest level and its date (YYYY-MM-DD). */
  outlook: { date: string | null; maxDanger: DangerLevel | null };
  /** Original French text, displayed as-is. Empty sections are null. */
  textFr: {
    dangerComment: string | null;
    aspectsComment: string | null;
    summary: string | null;
    naturalAvalanches: string | null;
    triggeredAvalanches: string | null;
    snowpackStability: string | null;
    snowQuality: string | null;
    outlook: string | null;
    weather: string | null;
  };
  snowCover: SnowCover | null;
  /** Fresh snow over 24 h at `altitude`: past days, then the forecast. */
  freshSnow: { altitude: number | null; days: FreshSnowDay[] } | null;
}
