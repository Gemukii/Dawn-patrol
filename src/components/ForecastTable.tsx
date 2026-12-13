import { Fragment } from "react";

import { SkyIcon } from "@/components/SkyIcon";
import { WindDirection } from "@/components/WindDirection";
import type { ForecastBlock } from "@/lib/forecast-views";
import { formatDay, formatInt, formatRange, formatSnow, formatTemperature } from "@/lib/format";
import { SKY_LABELS, skyKind } from "@/lib/wmo";

/**
 * 3-hour blocks at one altitude, grouped by day. Snowfall is the range
 * across models; a block with snow is set in ink, the rest stays quiet.
 */
export function ForecastTable({ caption, blocks }: { caption: string; blocks: ForecastBlock[] }) {
  // Not Map.groupBy: package.json still allows Node 20.
  const days = new Map<string, ForecastBlock[]>();
  for (const b of blocks) days.set(b.start.slice(0, 10), [...(days.get(b.start.slice(0, 10)) ?? []), b]);

  return (
    <table className="w-full text-sm tabular-nums">
      <caption className="text-left font-display text-2xl">{caption}</caption>
      <thead className="text-left text-xs text-ink-soft">
        <tr>
          <th scope="col" className="py-2 font-normal">
            Time
          </th>
          <th scope="col" className="py-2 font-normal">
            <span className="sr-only">Sky</span>
          </th>
          <th scope="col" className="py-2 text-right font-normal">
            °C
          </th>
          <th scope="col" className="py-2 text-right font-normal">
            Snow, cm
          </th>
          <th scope="col" className="py-2 pl-4 font-normal">
            Wind, gusts km/h
          </th>
        </tr>
      </thead>
      <tbody className="font-mono">
        {[...days].map(([day, rows]) => (
          <Fragment key={day}>
            <tr>
              <th colSpan={5} scope="colgroup" className="border-b border-ink pt-5 pb-1 text-left font-sans text-xs font-medium">
                {formatDay(day)}
              </th>
            </tr>
            {rows.map((b) => {
              const kind = skyKind(b.weatherCode);
              const snowy = (b.snowfall?.max ?? 0) >= 0.5;
              return (
                <tr key={b.start} className="border-b border-rule-light">
                  <th scope="row" className="py-1.5 pr-2 text-left font-normal text-ink-soft">
                    {b.start.slice(11, 16)}
                  </th>
                  <td className="py-1.5">
                    {kind ? (
                      <>
                        <SkyIcon kind={kind} night={b.isDay === false} className="size-5 text-accent-ink" />
                        <span className="sr-only">{SKY_LABELS[kind]}</span>
                      </>
                    ) : (
                      "–"
                    )}
                  </td>
                  <td className="py-1.5 text-right">{formatTemperature(b.temperature)}</td>
                  <td className={`py-1.5 text-right ${snowy ? "font-medium text-ink" : "text-ink-soft"}`}>
                    {formatRange(b.snowfall, formatSnow)}
                  </td>
                  <td className="py-1.5 pl-4">
                    <span className="inline-flex items-center gap-2 whitespace-nowrap">
                      {formatInt(b.windSpeed)}/{formatInt(b.windGusts)}
                      {b.windDirection !== null && <WindDirection degrees={b.windDirection} className="text-ink-soft" />}
                    </span>
                  </td>
                </tr>
              );
            })}
          </Fragment>
        ))}
      </tbody>
    </table>
  );
}
