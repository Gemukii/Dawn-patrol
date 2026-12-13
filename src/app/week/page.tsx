import type { Metadata } from "next";
import Link from "next/link";

import { DataAge } from "@/components/DataAge";
import { Hero, HeroLine } from "@/components/Hero";
import { SiteFooter } from "@/components/SiteFooter";
import { RESORTS } from "@/config/resorts";
import { getReferenceTime } from "@/lib/clock";
import { dailyTrend, GOOD_WEATHER, type DayTrend } from "@/lib/forecast-views";
import { formatDateTime, formatDay, formatInt, formatRange, formatSnow, formatTemperature } from "@/lib/format";
import { userMessage } from "@/lib/result";
import { getResortForecast } from "@/lib/weather";

export const metadata: Metadata = {
  title: "The week ahead",
  description: "Seven days of snow, freezing level and good-weather windows for Alpe d'Huez and Les 2 Alpes.",
};

/** Seven days per resort, one row per day, to pick the day to go up. */
export default async function WeekPage() {
  const now = await getReferenceTime();
  const entries = await Promise.all(
    RESORTS.map(async (resort) => ({ resort, weather: await getResortForecast(resort.slug) })),
  );

  return (
    <>
      <Hero compact now={now} current="/week" title="The week ahead">
        <HeroLine>Snow, freezing level and clear spells at the summits, day by day</HeroLine>
      </Hero>

      <div className="bg-paper text-ink">
        <main className="mx-auto w-full max-w-6xl px-6 sm:px-10">
          {entries.map(({ resort, weather }) => (
            <section
              key={resort.slug}
              aria-labelledby={`${resort.slug}-week`}
              className="border-b border-rule-light pt-10 pb-12 lg:pt-14"
            >
              <p className="eyebrow text-accent-ink">{resort.massif.name} massif</p>
              <h2 id={`${resort.slug}-week`} className="mt-2 font-display text-5xl sm:text-6xl">
                <Link href={`/resort/${resort.slug}`} className="hover:underline hover:decoration-accent-ink">
                  {resort.name}
                </Link>
              </h2>

              {weather.ok ? (
                <>
                  <div className="mt-6 overflow-x-auto">
                    <Trend
                      rows={dailyTrend(weather.data.base, weather.data.top, now)}
                      top={`${resort.top.label}, ${formatInt(resort.top.altitude)} m`}
                    />
                  </div>
                  <p className="mt-4 text-xs text-ink-soft">
                    Forecast fetched{" "}
                    <DataAge iso={weather.data.fetchedAt} label={formatDateTime(weather.data.fetchedAt)} />
                  </p>
                </>
              ) : (
                <div role="status" className="mt-6">
                  <p className="font-display text-2xl">Forecast unavailable</p>
                  <p className="mt-1 text-sm text-ink-soft">{userMessage(weather.error, "weather")}</p>
                </div>
              )}
            </section>
          ))}

          <p className="max-w-2xl pt-6 text-xs leading-relaxed text-ink-soft">
            Snow and sunshine are ranges across models. The freezing level comes from DWD ICON, the only model that
            gives it. A clear spell is the longest run of daylight hours at the summit with cloud cover at most{" "}
            {GOOD_WEATHER.maxCloudCover}%, gusts at most {GOOD_WEATHER.maxGusts} km/h and no snowfall. Beyond three
            days the models drift apart: read the trend, not the numbers.
          </p>
        </main>
        <SiteFooter />
      </div>
    </>
  );
}

function Trend({ rows, top }: { rows: DayTrend[]; top: string }) {
  return (
    <table className="w-full min-w-[640px] text-sm tabular-nums">
      <caption className="sr-only">Seven-day trend at {top}</caption>
      <thead className="text-left text-xs text-ink-soft">
        <tr className="border-b border-ink">
          <th scope="col" className="py-2 font-normal">
            Day
          </th>
          <th scope="col" className="py-2 text-right font-normal">
            Snow, cm
          </th>
          <th scope="col" className="py-2 text-right font-normal">
            0&nbsp;°C level, m
          </th>
          <th scope="col" className="py-2 text-right font-normal">
            Summit, low / high
          </th>
          <th scope="col" className="py-2 text-right font-normal">
            Gusts, km/h
          </th>
          <th scope="col" className="py-2 text-right font-normal">
            Sun, h
          </th>
          <th scope="col" className="py-2 pl-6 font-normal">
            Clear spell
          </th>
        </tr>
      </thead>
      <tbody className="font-mono">
        {rows.map((d) => {
          const snowy = (d.snowTop?.max ?? 0) >= 1;
          return (
            <tr key={d.date} className="border-b border-rule-light">
              <th scope="row" className="py-3 pr-4 text-left font-sans font-medium whitespace-nowrap">
                {formatDay(d.date)}
              </th>
              <td className={`py-3 text-right ${snowy ? "font-medium text-accent-ink" : "text-ink-soft"}`}>
                {formatRange(d.snowTop, formatSnow)}
              </td>
              <td className="py-3 text-right">{formatRange(d.freezingLevel, (v) => formatInt(Math.round(v / 10) * 10))}</td>
              <td className="py-3 text-right whitespace-nowrap">
                {/* "-12–-5" is unreadable: low and high are set apart. */}
                {d.temperatureTop
                  ? `${formatTemperature(d.temperatureTop.min)} / ${formatTemperature(d.temperatureTop.max)}`
                  : "–"}
              </td>
              <td className="py-3 text-right">{formatInt(d.gustsTop)}</td>
              <td className="py-3 text-right">{formatRange(d.sunshineTop)}</td>
              <td className="py-3 pl-6 whitespace-nowrap">
                {d.goodWindow ? (
                  <span className="text-ink">
                    {d.goodWindow.start.slice(11, 16)}–{d.goodWindow.end.slice(11, 16)}
                  </span>
                ) : (
                  <span className="text-ink-soft">none</span>
                )}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
