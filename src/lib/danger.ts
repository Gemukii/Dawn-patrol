import type { BulletinDanger, CompassSide, DangerBand, DangerLevel } from "@/lib/types";

export interface DangerLevelInfo {
  level: DangerLevel;
  /** Official English name on the European avalanche danger scale. */
  name: string;
  /** Tailwind classes for the swatch: background + readable text colour. */
  swatch: string;
}

/** European avalanche danger scale: official English names. */
export const DANGER_LEVELS: readonly DangerLevelInfo[] = [
  { level: 1, name: "Low", swatch: "bg-danger-1 text-ink" },
  { level: 2, name: "Moderate", swatch: "bg-danger-2 text-ink" },
  { level: 3, name: "Considerable", swatch: "bg-danger-3 text-ink" },
  { level: 4, name: "High", swatch: "bg-danger-4 text-white" },
  { level: 5, name: "Very high", swatch: "danger-5-pattern text-white" },
];

/** Scale entry for a level; null for anything that is not an integer 1–5. */
export function dangerInfo(level: DangerLevel): DangerLevelInfo;
export function dangerInfo(level: number): DangerLevelInfo | null;
export function dangerInfo(level: number): DangerLevelInfo | null {
  return DANGER_LEVELS.find((entry) => entry.level === level) ?? null;
}

const SIDE_LABEL: Record<CompassSide, string> = {
  north: "North of the massif",
  south: "South of the massif",
  east: "East of the massif",
  west: "West of the massif",
};

export interface DangerRow {
  /** Where this level applies: "Above 2,100 m", "East of the massif"… */
  where: string;
  band: DangerBand;
}

/**
 * The bulletin's danger as display rows, the higher-risk part first: above
 * the altitude boundary before below it.
 */
export function dangerRows(danger: BulletinDanger): DangerRow[] {
  const { first, second, split } = danger;
  if (!second || split.kind === "none") return [{ where: "Whole massif", band: first }];
  if (split.kind === "altitude") {
    const altitude = new Intl.NumberFormat("en-GB").format(split.boundary);
    return [
      { where: `Above ${altitude} m`, band: second },
      { where: `Below ${altitude} m`, band: first },
    ];
  }
  return [
    { where: SIDE_LABEL[split.first], band: first },
    { where: SIDE_LABEL[split.second], band: second },
  ];
}
