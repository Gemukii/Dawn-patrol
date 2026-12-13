import { dangerInfo } from "@/lib/danger";
import { COMPASS, formatDay, formatInt, formatRange, formatSnow } from "@/lib/format";
import type { Aspect, AvalancheBulletin } from "@/lib/types";
import { spread } from "@/lib/weather-summary";

const ASPECT_NAMES: Record<Aspect, string> = {
  N: "north",
  NE: "north-east",
  E: "east",
  SE: "south-east",
  S: "south",
  SW: "south-west",
  W: "west",
  NW: "north-west",
};

/** English labels for the French text sections, in reading order. */
const TEXT_SECTIONS: readonly [keyof AvalancheBulletin["textFr"], string][] = [
  ["summary", "Summary"],
  ["dangerComment", "Danger"],
  ["aspectsComment", "Exposed slopes"],
  ["naturalAvalanches", "Natural avalanches"],
  ["triggeredAvalanches", "Triggered avalanches"],
  ["snowpackStability", "Snowpack stability"],
  ["snowQuality", "Snow quality"],
  ["weather", "Weather"],
  ["outlook", "Outlook"],
];

/**
 * The parts of the BERA the home page leaves out: exposed slopes, the trend
 * for the next day, snow cover, fresh snow, and the original French text.
 */
export function BulletinDetail({ bulletin: b }: { bulletin: AvalancheBulletin }) {
  const texts = TEXT_SECTIONS.filter(([key]) => b.textFr[key]);
  const tomorrow = b.outlook.maxDanger === null ? null : dangerInfo(b.outlook.maxDanger);

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] lg:gap-14">
      <div className="space-y-8">
        <section aria-labelledby="aspects">
          <h3 id="aspects" className="eyebrow text-ink-soft">
            Most exposed slopes
          </h3>
          <div className="mt-4 flex items-center gap-6">
            <AspectRose exposed={b.exposedAspects} />
            <p className="text-sm leading-snug">
              {b.exposedAspects.length
                ? b.exposedAspects.map((a) => ASPECT_NAMES[a]).join(", ")
                : "No aspect singled out"}
            </p>
          </div>
        </section>

        {tomorrow && (
          <section aria-labelledby="tomorrow" className="border-t border-rule-light pt-6">
            <h3 id="tomorrow" className="eyebrow text-ink-soft">
              Trend{b.outlook.date ? ` for ${formatDay(b.outlook.date)}` : ""}
            </h3>
            <p className="mt-3 flex items-center gap-3">
              <span
                className={`grid size-8 place-items-center font-mono text-sm font-medium ring-1 ring-ink/15 ${tomorrow.swatch}`}
                aria-hidden
              >
                {tomorrow.level}
              </span>
              <span className="font-display text-2xl">
                {tomorrow.name}
                <span className="sr-only">, level {tomorrow.level} of 5</span>
              </span>
            </p>
          </section>
        )}

        {b.snowCover && b.snowCover.levels.length > 0 && (
          <section aria-labelledby="cover" className="border-t border-rule-light pt-6">
            <h3 id="cover" className="eyebrow text-ink-soft">
              Snow depth{b.snowCover.date ? `, ${formatDay(b.snowCover.date)}` : ""}
            </h3>
            <table className="mt-3 w-full max-w-sm text-sm tabular-nums">
              <thead className="text-left text-xs text-ink-soft">
                <tr>
                  <th className="py-1 font-normal">Altitude</th>
                  <th className="py-1 text-right font-normal">North</th>
                  <th className="py-1 text-right font-normal">South</th>
                </tr>
              </thead>
              <tbody className="font-mono">
                {b.snowCover.levels.map((l) => (
                  <tr key={l.altitude} className="border-t border-rule-light">
                    <th scope="row" className="py-1.5 text-left font-normal">
                      {formatInt(l.altitude)} m
                    </th>
                    <td className="py-1.5 text-right">{formatInt(l.north)} cm</td>
                    <td className="py-1.5 text-right">{formatInt(l.south)} cm</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {(b.snowCover.limitNorth !== null || b.snowCover.limitSouth !== null) && (
              <p className="mt-3 text-xs text-ink-soft">
                Continuous snow from {formatInt(b.snowCover.limitNorth)} m on north slopes,{" "}
                {formatInt(b.snowCover.limitSouth)} m on south slopes
              </p>
            )}
          </section>
        )}

        {b.freshSnow && b.freshSnow.days.length > 0 && (
          <section aria-labelledby="fresh" className="border-t border-rule-light pt-6">
            <h3 id="fresh" className="eyebrow text-ink-soft">
              Fresh snow over 24 h{b.freshSnow.altitude ? ` at ${formatInt(b.freshSnow.altitude)} m` : ""}
            </h3>
            <ul className="mt-3 text-sm">
              {b.freshSnow.days.map((d) => (
                <li key={d.date} className="flex justify-between gap-4 border-t border-rule-light py-1 first:border-0">
                  <span>{formatDay(d.date)}</span>
                  <span className="font-mono">{formatRange(spread([d.min, d.max]), formatSnow)} cm</span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      <section aria-labelledby="original" className="border-t border-ink pt-6 lg:border-0 lg:pt-0">
        <h3 id="original" className="eyebrow text-ink-soft">
          Original bulletin (French)
        </h3>
        {texts.length ? (
          <dl lang="fr" className="mt-4 space-y-5 text-[15px] leading-relaxed">
            {texts.map(([key, label]) => (
              <div key={key}>
                <dt lang="en" className="text-xs font-medium text-accent-ink">
                  {label}
                </dt>
                <dd className="mt-1 whitespace-pre-line">{b.textFr[key]}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className="mt-4 text-sm text-ink-soft">The bulletin has no text today.</p>
        )}
      </section>
    </div>
  );
}

/** Eight slices, north up; exposed slopes filled. Decorative: the aspects are also written out beside it. */
function AspectRose({ exposed }: { exposed: Aspect[] }) {
  const r = 34;
  const point = (deg: number) => {
    const rad = (deg * Math.PI) / 180;
    return `${(r * Math.sin(rad)).toFixed(2)} ${(-r * Math.cos(rad)).toFixed(2)}`;
  };
  return (
    <svg viewBox="-48 -48 96 96" className="size-28 shrink-0" aria-hidden>
      {COMPASS.map((a, i) => (
        <path
          key={a}
          d={`M0 0 L${point(i * 45 - 22.5)} A${r} ${r} 0 0 1 ${point(i * 45 + 22.5)} Z`}
          className={exposed.includes(a) ? "fill-ink" : "fill-paper-deep"}
          stroke="var(--color-paper)"
          strokeWidth={1.5}
        />
      ))}
      {(["N", "E", "S", "W"] as const).map((a, i) => {
        const rad = (i * 90 * Math.PI) / 180;
        return (
          <text
            key={a}
            x={(42 * Math.sin(rad)).toFixed(2)}
            y={(-42 * Math.cos(rad) + 3).toFixed(2)}
            textAnchor="middle"
            className="fill-ink-soft font-mono text-[9px]"
          >
            {a}
          </text>
        );
      })}
    </svg>
  );
}
