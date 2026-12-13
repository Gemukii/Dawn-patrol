import { DANGER_LEVELS, dangerInfo, dangerRows } from "@/lib/danger";
import { formatDateTime } from "@/lib/format";
import { userMessage } from "@/lib/result";
import type { AvalancheBulletin, DangerBand, DangerLevel, DataResult } from "@/lib/types";

const SCOPE =
  "The bulletin applies outside marked and open pistes. Dawn Patrol is decision support, not a substitute for it.";

/** "Grandes-Rousses" and "Grandes Rousses" name the same massif. */
const sameMassif = (a: string, b: string) =>
  a.toLowerCase().replace(/[-\s]+/g, " ").trim() === b.toLowerCase().replace(/[-\s]+/g, " ").trim();

/**
 * The BERA level as a large number on its official colour, where it applies,
 * and how long it is valid. The number and the level name are always printed,
 * so colour is never the only signal.
 */
export function DangerBlock({
  bulletin,
  headingId,
  massifName,
  now,
}: {
  bulletin: DataResult<AvalancheBulletin>;
  headingId: string;
  /** The massif the resort belongs to, to flag a bulletin for another one. */
  massifName: string;
  now: string;
}) {
  return (
    <section aria-labelledby={headingId}>
      <h3 id={headingId} className="eyebrow text-ink-soft">
        Avalanche danger
      </h3>

      {bulletin.ok ? (
        <Bulletin bulletin={bulletin.data} massifName={massifName} now={now} />
      ) : (
        <div className="mt-4">
          <p className="font-display text-3xl leading-tight">No bulletin available</p>
          <p className="mt-1 text-sm leading-snug text-ink-soft">{userMessage(bulletin.error, "bulletin")}</p>
        </div>
      )}

      <p className="mt-4 text-sm leading-snug text-ink">{SCOPE}</p>

      <Legend current={bulletin.ok ? bulletin.data.maxDanger : null} />
    </section>
  );
}

function Bulletin({ bulletin: b, massifName, now }: { bulletin: AvalancheBulletin; massifName: string; now: string }) {
  const info = dangerInfo(b.maxDanger);
  const rows = dangerRows(b.danger);
  const expired = Date.parse(b.validUntil) < Date.parse(now);

  return (
    <div className="mt-4">
      <div className="flex items-center gap-5">
        <p className={`grid size-20 shrink-0 place-items-center ring-1 ring-ink/15 ${info.swatch}`}>
          <span className="sr-only">Level </span>
          <span className="reading text-6xl">{b.maxDanger}</span>
          <span className="sr-only"> of 5</span>
        </p>
        <div className="min-w-0">
          <p className="font-display text-3xl leading-tight">{info.name}</p>
          <p className="mt-1 text-sm text-ink-soft">
            Valid until <time dateTime={b.validUntil}>{formatDateTime(b.validUntil)}</time>
          </p>
        </div>
      </div>

      {rows.length > 1 || rows[0].band.laterLevel !== null ? (
        <ul className="mt-5 space-y-2 text-sm">
          {rows.map((row) => (
            <li key={row.where} className="flex items-center gap-3">
              <Chip level={row.band.level} />
              <span>
                <span className="font-medium">{row.where}</span>
                <span className="text-ink-soft"> · {bandText(row.band)}</span>
              </span>
            </li>
          ))}
        </ul>
      ) : null}

      {expired && (
        <p className="mt-4 text-sm font-medium text-accent-ink">
          This bulletin has expired. Check Météo-France for the latest one.
        </p>
      )}
      {!sameMassif(b.massifName, massifName) && (
        <p className="mt-4 text-sm font-medium text-accent-ink">Bulletin for the {b.massifName} massif</p>
      )}
      <p className="mt-3 text-xs text-ink-soft">
        BERA issued <time dateTime={b.issuedAt}>{formatDateTime(b.issuedAt)}</time>
        {b.amended ? ", amended" : ""}
      </p>
    </div>
  );
}

/** "3 Considerable, then 2 Moderate later in the day". */
export function bandText(band: DangerBand): string {
  const now = `${band.level} ${dangerInfo(band.level).name}`;
  if (band.laterLevel === null || band.laterLevel === band.level) return now;
  return `${now}, then ${band.laterLevel} ${dangerInfo(band.laterLevel).name} later in the day`;
}

function Chip({ level }: { level: DangerLevel }) {
  return (
    <span
      className={`grid size-6 shrink-0 place-items-center font-mono text-xs font-medium ring-1 ring-ink/15 ${dangerInfo(level).swatch}`}
      aria-hidden
    >
      {level}
    </span>
  );
}

/** The five levels with their names, today's level outlined. */
function Legend({ current }: { current: DangerLevel | null }) {
  return (
    <figure className="mt-5">
      <figcaption className="text-xs text-ink-soft">
        European avalanche danger scale{current === null ? ", no level today" : ""}
      </figcaption>
      <ol className="mt-2 flex flex-wrap gap-x-4 gap-y-2">
        {DANGER_LEVELS.map(({ level, name, swatch }) => {
          const isCurrent = level === current;
          return (
            <li
              key={level}
              className={`flex items-center gap-1.5 text-xs ${isCurrent ? "font-semibold text-ink" : "text-ink-soft"}`}
            >
              <span
                className={`grid size-5 place-items-center font-mono text-xs font-medium ${swatch} ${
                  isCurrent ? "ring-2 ring-ink ring-offset-1 ring-offset-paper" : "ring-1 ring-ink/15"
                }`}
                aria-hidden
              >
                {level}
              </span>
              <span>
                <span className="sr-only">{level}, </span>
                {name}
                {isCurrent && <span className="sr-only"> (today)</span>}
              </span>
            </li>
          );
        })}
      </ol>
    </figure>
  );
}
