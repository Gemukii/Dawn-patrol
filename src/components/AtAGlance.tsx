import { dangerInfo } from "@/lib/danger";
import { formatInt, formatRange, formatSnow } from "@/lib/format";
import type { AvalancheBulletin, DataResult, Resort } from "@/lib/types";
import type { ResortSummary } from "@/lib/weather-summary";

export interface GlanceEntry {
  resort: Resort;
  bulletin: DataResult<AvalancheBulletin>;
  summary: ResortSummary | null;
}

/**
 * One line per resort right under the hero, so the danger level and the
 * headline numbers are visible on a phone without scrolling. Each line
 * links to the resort's full section.
 */
export function AtAGlance({ entries }: { entries: GlanceEntry[] }) {
  return (
    <section aria-labelledby="glance-title" className="mx-auto w-full max-w-6xl px-6 pt-6 pb-2 sm:px-10 sm:pt-10">
      <h2 id="glance-title" className="eyebrow text-ink-soft">
        At a glance
      </h2>
      <ul className="mt-3 divide-y divide-rule-light border-y border-ink lg:grid lg:grid-cols-2 lg:divide-x lg:divide-y-0">
        {entries.map((entry) => (
          <li key={entry.resort.slug} className="lg:odd:pr-6 lg:even:pl-6">
            <Row {...entry} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function Row({ resort, bulletin, summary }: GlanceEntry) {
  const info = bulletin.ok ? dangerInfo(bulletin.data.maxDanger) : null;
  return (
    <a
      href={`#${resort.slug}`}
      className="group flex items-center gap-4 py-4 outline-offset-2 focus-visible:outline-2 focus-visible:outline-ink"
    >
      {bulletin.ok && info ? (
        // The level is spelled out in the text next to the chip.
        <span className={`grid size-14 shrink-0 place-items-center ring-1 ring-ink/15 ${info.swatch}`} aria-hidden>
          <span className="text-4xl leading-none font-semibold tabular-nums">{bulletin.data.maxDanger}</span>
        </span>
      ) : (
        <span
          className="hatch-neutral grid size-14 shrink-0 place-items-center text-ink-soft ring-1 ring-ink/15"
          aria-hidden
        >
          <span className="text-4xl leading-none font-semibold">–</span>
        </span>
      )}

      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-baseline justify-between gap-x-3">
          <span className="font-display text-2xl leading-tight underline-offset-4 group-hover:underline">
            {resort.name}
          </span>
          <span className={`text-sm ${info ? "font-medium text-ink" : "text-ink-soft"}`}>
            {info && bulletin.ok ? `Danger ${bulletin.data.maxDanger} · ${info.name}` : "No bulletin available"}
          </span>
        </span>
        <span className="mt-2 grid grid-cols-3 gap-x-3 text-xs text-ink-soft">
          <Figure label="Snow 72 h" value={summary ? `${formatRange(summary.snow72, formatSnow)} cm` : null} />
          <Figure
            label="Next 24 h"
            value={summary ? `${formatRange(summary.snowNext24, formatSnow)} cm` : null}
          />
          <Figure label="0 °C" value={summary?.freezingLevel ? `${formatInt(summary.freezingLevel.value)} m` : null} />
        </span>
      </span>
    </a>
  );
}

function Figure({ label, value }: { label: string; value: string | null }) {
  return (
    <span className="min-w-0">
      <span className="block">{label}</span>
      <span className="block font-mono text-sm whitespace-nowrap text-ink tabular-nums">{value ?? "–"}</span>
    </span>
  );
}
