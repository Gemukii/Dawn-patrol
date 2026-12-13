import Link from "next/link";

import { DangerBlock } from "@/components/DangerBlock";
import { DataAge } from "@/components/DataAge";
import { ModelSpread } from "@/components/ModelSpread";
import { MountainProfile } from "@/components/MountainProfile";
import { SkyIcon } from "@/components/SkyIcon";
import { WindDirection } from "@/components/WindDirection";
import { WEATHER_MODELS } from "@/config/models";
import { formatDateTime, formatInt, formatRange, formatSnow } from "@/lib/format";
import { userMessage } from "@/lib/result";
import type { AvalancheBulletin, DataResult, Resort, ResortForecast } from "@/lib/types";
import type { ResortSummary } from "@/lib/weather-summary";
import { SKY_LABELS, skyKind } from "@/lib/wmo";

const shortName = (id: string) => WEATHER_MODELS.find((m) => m.id === id)?.shortName ?? id;

/**
 * Everything about one resort, most decisive first: avalanche danger, then
 * temperatures and the freezing level, fresh snow, and summit conditions.
 * `summary` is computed once by the page (null when the forecast failed).
 */
export function ResortSection({
  resort,
  weather,
  bulletin,
  summary,
  index,
  now,
}: {
  resort: Resort;
  weather: DataResult<ResortForecast>;
  bulletin: DataResult<AvalancheBulletin>;
  summary: ResortSummary | null;
  index: number;
  now: string;
}) {
  const ids = {
    title: `${resort.slug}-title`,
    danger: `${resort.slug}-danger`,
    profile: `${resort.slug}-profile`,
  };

  return (
    <article
      id={resort.slug}
      className="animate-rise scroll-mt-4 px-6 pt-10 pb-12 sm:px-10 lg:pt-14"
      style={{ animationDelay: `${Math.min(index * 75, 150)}ms` }}
      aria-labelledby={ids.title}
    >
      <header>
        <p className="eyebrow text-accent-ink">{resort.massif.name} massif</p>
        <h2 id={ids.title} className="mt-3 font-display text-6xl leading-[0.9] sm:text-7xl">
          {resort.name}
        </h2>
      </header>

      <div className="mt-8 border-t border-ink pt-7">
        <DangerBlock bulletin={bulletin} headingId={ids.danger} massifName={resort.massif.name} now={now} />
      </div>

      <section aria-labelledby={ids.profile} className="mt-8 border-t border-rule-light pt-7">
        <h3 id={ids.profile} className="eyebrow text-ink-soft">
          Temperatures and freezing level
        </h3>
        <div className="mt-5">
          <MountainProfile
            id={resort.slug}
            top={{
              label: resort.top.label,
              altitude: resort.top.altitude,
              temperature: summary?.topNow?.hour.temperature ?? null,
            }}
            base={{
              label: "Village",
              altitude: resort.base.altitude,
              temperature: summary?.baseNow?.hour.temperature ?? null,
            }}
            freezingLevel={summary?.freezingLevel?.value ?? null}
            freezingSource={summary?.freezingLevel ? shortName(summary.freezingLevel.model) : null}
          />
        </div>
      </section>

      {summary ? (
        <Weather resort={resort} summary={summary} />
      ) : (
        !weather.ok && (
          <div role="status" className="mt-8 border-t border-rule-light pt-7">
            <p className="font-display text-2xl">Forecast unavailable</p>
            <p className="mt-1 text-sm text-ink-soft">{userMessage(weather.error, "weather")}</p>
          </div>
        )
      )}

      <p className="mt-10 text-xs leading-relaxed text-ink-soft">
        {weather.ok ? (
          <>
            Forecast fetched{" "}
            <DataAge iso={weather.data.fetchedAt} label={formatDateTime(weather.data.fetchedAt)} />
          </>
        ) : (
          <>
            Forecast not loaded · last attempt{" "}
            <time dateTime={weather.error.at}>{formatDateTime(weather.error.at)}</time>
          </>
        )}
        <br />
        Sources: Open-Meteo · BERA Météo-France
      </p>

      <p className="mt-6">
        <Link
          href={`/resort/${resort.slug}`}
          className="link text-sm font-medium"
        >
          Full bulletin and 3-day forecast for {resort.name}
        </Link>
      </p>
    </article>
  );
}

function Weather({ resort, summary: s }: { resort: Resort; summary: ResortSummary }) {
  const models = s.snowTop.filter((m) => m.snowPast72h !== null).length;
  const kind = skyKind(s.topNow?.hour.weatherCode ?? null);
  const snowId = `${resort.slug}-snow`;
  const summitId = `${resort.slug}-summit`;

  return (
    <>
      <section aria-labelledby={snowId} className="mt-8 border-t border-rule-light pt-7">
        <h3 id={snowId} className="eyebrow text-ink-soft">
          Fresh snow at {formatInt(resort.top.altitude)} m
        </h3>
        <div className="mt-5 flex flex-wrap items-end gap-x-10 gap-y-6">
          <div>
            <p className="flex items-baseline gap-3">
              <span className="reading text-[clamp(5.5rem,22vw,9rem)]">{formatRange(s.snow72, formatSnow)}</span>
              <span className="font-display text-3xl text-ink-soft">cm</span>
            </p>
            <p className="mt-3 text-sm text-ink-soft">Modelled snowfall, last 72 h</p>
          </div>
          <div>
            <p className="flex items-baseline gap-2">
              <span className="reading text-6xl">{formatRange(s.snowNext24, formatSnow)}</span>
              <span className="font-display text-2xl text-ink-soft">cm</span>
            </p>
            <p className="mt-3 text-sm text-ink-soft">Next 24 h</p>
          </div>
        </div>
        <p className="mt-5 text-sm text-ink-soft">
          Last 24 h: <span className="font-medium text-ink">{formatRange(s.snow24, formatSnow)} cm</span>
          {models > 1 ? `, range across ${models} models` : models === 1 ? ", one model" : ", no model data"}
        </p>
        <div className="mt-6">
          <p className="mb-2 text-xs text-ink-soft">Last 72 h, model by model</p>
          <ModelSpread
            unit="cm"
            values={s.snowTop.map((m) => ({ model: shortName(m.model), value: m.snowPast72h }))}
          />
        </div>
      </section>

      <section aria-labelledby={summitId} className="mt-8 border-t border-rule-light pt-7">
        <h3 id={summitId} className="eyebrow text-ink-soft">
          Summit conditions now
        </h3>
        <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-3">
          <div>
            <dt className="text-xs text-ink-soft">Wind</dt>
            <dd className="mt-2">
              <span className="reading text-5xl whitespace-nowrap">{formatRange(s.wind)}</span>
              <span className="mt-2 flex flex-wrap items-center gap-x-2 text-xs text-ink-soft">
                km/h
                {s.windDirection && <WindDirection degrees={s.windDirection.degrees} className="text-ink" />}
              </span>
            </dd>
          </div>
          <div>
            <dt className="text-xs text-ink-soft">Gusts</dt>
            <dd className="mt-2">
              <span className="reading text-5xl whitespace-nowrap">{formatInt(s.gusts?.max)}</span>
              <span className="mt-2 block text-xs text-ink-soft">km/h, max</span>
            </dd>
          </div>
          <div>
            <dt className="text-xs text-ink-soft">Sky</dt>
            <dd className="mt-2 flex flex-col items-start">
              {kind ? (
                <>
                  <SkyIcon kind={kind} night={s.isDay === false} className="size-12 text-accent-ink" />
                  <span className="mt-1 text-xs text-ink-soft">{SKY_LABELS[kind]}</span>
                </>
              ) : (
                <span className="reading text-5xl">
                  –<span className="sr-only">no data</span>
                </span>
              )}
            </dd>
          </div>
        </dl>
      </section>
    </>
  );
}
