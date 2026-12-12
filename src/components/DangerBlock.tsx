import { DANGER_LEVELS, dangerInfo } from "@/lib/danger";
import { formatDateTime } from "@/lib/format";
import { userMessage } from "@/lib/result";
import type { AvalancheBulletin, DangerLevel, DataResult } from "@/lib/types";

const SCOPE = "Outside marked and open pistes · decision support only, not a substitute for the official bulletin.";

/**
 * Today's BERA level as a large number on its official colour.
 * The number and the level name are always printed, so colour is never the
 * only signal.
 */
export function DangerBlock({
  bulletin,
  headingId,
}: {
  bulletin: DataResult<AvalancheBulletin>;
  headingId: string;
}) {
  return (
    <section aria-labelledby={headingId}>
      <h3 id={headingId} className="eyebrow text-ink-soft">
        Avalanche danger
      </h3>

      {bulletin.ok ? (
        <Level level={bulletin.data.maxDanger} issuedAt={bulletin.data.issuedAt} />
      ) : (
        <div className="mt-4">
          <p className="font-serif text-3xl leading-tight">No bulletin available</p>
          <p className="mt-1 text-sm leading-snug text-ink-soft">{userMessage(bulletin.error, "bulletin")}</p>
        </div>
      )}

      <p className="mt-4 text-sm leading-snug text-ink">{SCOPE}</p>

      <Legend current={bulletin.ok ? bulletin.data.maxDanger : null} />
    </section>
  );
}

function Level({ level, issuedAt }: { level: DangerLevel; issuedAt: string }) {
  const info = dangerInfo(level);
  return (
    <div className="mt-4 flex items-center gap-5">
      <p className={`grid size-20 shrink-0 place-items-center ring-1 ring-ink/15 ${info.swatch}`}>
        <span className="sr-only">Level </span>
        <span className="text-6xl font-bold tabular-nums">{level}</span>
        <span className="sr-only"> of 5</span>
      </p>
      <div className="min-w-0">
        <p className="font-serif text-3xl leading-tight">{info.name}</p>
        <p className="mt-1 text-sm text-ink-soft">
          BERA issued <time dateTime={issuedAt}>{formatDateTime(issuedAt)}</time>
        </p>
      </div>
    </div>
  );
}

/** The five levels with their names, today's level outlined. */
function Legend({ current }: { current: DangerLevel | null }) {
  return (
    <figure className="mt-5">
      <figcaption className="text-xs text-ink-soft">
        Legend · European avalanche danger scale{current === null ? " (no level today)" : ""}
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
                className={`grid size-5 place-items-center font-mono text-xs font-semibold ${swatch} ${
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
