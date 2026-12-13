/** Display formatting. Missing values are shown as an en dash, never as 0. */

export const DASH = "–";

const PARIS = "Europe/Paris";
const TRACE = "<1";

const integer = new Intl.NumberFormat("en-GB", { maximumFractionDigits: 0 });

function isNumber(value: number | null | undefined): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

/** Rounds without ever producing "-0". */
function round(value: number): number {
  const rounded = Math.round(value);
  return rounded === 0 ? 0 : rounded;
}

export function formatInt(value: number | null | undefined): string {
  return isNumber(value) ? integer.format(round(value)) : DASH;
}

/** Snow amounts in cm: whole centimetres, with trace amounts shown as "<1". */
export function formatSnow(value: number | null | undefined): string {
  if (!isNumber(value)) return DASH;
  if (value <= 0) return "0";
  if (value < 0.5) return TRACE;
  return integer.format(Math.round(value));
}

/** "21–38", or a single number when both ends round to the same value. */
export function formatRange(
  range: { min: number; max: number } | null,
  format: (value: number) => string = formatInt,
): string {
  if (!range) return DASH;
  const low = format(range.min);
  const high = format(range.max);
  // "0–<1" reads badly: a range that tops out at a trace is just a trace.
  if (low === high || high === TRACE) return high;
  // "<1–5" reads badly too: a trace at the low end is shown as 0.
  return `${low === TRACE ? "0" : low}–${high}`;
}

export function formatTemperature(value: number | null | undefined): string {
  return isNumber(value) ? `${round(value)}°` : DASH;
}

export const COMPASS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"] as const;

/** 8-point compass label of a direction in degrees ("NW"), or a dash. */
export function formatCompass(degrees: number | null): string {
  if (!isNumber(degrees)) return DASH;
  const normalised = ((degrees % 360) + 360) % 360;
  return COMPASS[Math.round(normalised / 45) % 8];
}

function parseInstant(iso: string): Date | null {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : date;
}

const timeFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: PARIS,
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

const longDateFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: PARIS,
  weekday: "long",
  day: "numeric",
  month: "long",
});

const shortDateFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: PARIS,
  weekday: "short",
  day: "numeric",
  month: "short",
});

/** "13:36" in Paris time. */
export function formatTime(iso: string): string {
  const date = parseInstant(iso);
  return date ? timeFormat.format(date) : DASH;
}

/** "Friday 27 November" in Paris time. */
export function formatLongDate(iso: string): string {
  const date = parseInstant(iso);
  return date ? longDateFormat.format(date) : DASH;
}

/** "Sat 6 Dec" in Paris time. */
function dayLabel(date: Date): string {
  const parts: Record<string, string> = {};
  for (const part of shortDateFormat.formatToParts(date)) parts[part.type] = part.value;
  return `${parts.weekday} ${parts.day} ${parts.month}`;
}

/** "Sat 6 Dec, 06:10" in Paris time. */
export function formatDateTime(iso: string): string {
  const date = parseInstant(iso);
  return date ? `${dayLabel(date)}, ${timeFormat.format(date)}` : DASH;
}

/** "Sun 13 Dec" for a local `YYYY-MM-DD` date. */
export function formatDay(date: string): string {
  // Noon UTC is the same calendar day in Paris all year round.
  const parsed = parseInstant(`${date}T12:00:00Z`);
  return parsed ? dayLabel(parsed) : DASH;
}
