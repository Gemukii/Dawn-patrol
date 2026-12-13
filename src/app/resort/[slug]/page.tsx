import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import Loading from "@/app/loading";
import { BulletinDetail } from "@/components/BulletinDetail";
import { DangerBlock } from "@/components/DangerBlock";
import { DataAge } from "@/components/DataAge";
import { ForecastTable } from "@/components/ForecastTable";
import { Hero, HeroLine } from "@/components/Hero";
import { SiteFooter } from "@/components/SiteFooter";
import { getResort, RESORTS } from "@/config/resorts";
import { getBulletin } from "@/lib/bera";
import { getReferenceTime } from "@/lib/clock";
import { forecastBlocks } from "@/lib/forecast-views";
import { formatDateTime, formatInt } from "@/lib/format";
import { userMessage } from "@/lib/result";
import { getResortForecast } from "@/lib/weather";

// Unknown slugs fall through to notFound() below.
export function generateStaticParams() {
  return RESORTS.map((r) => ({ slug: r.slug }));
}

export async function generateMetadata({ params }: PageProps<"/resort/[slug]">): Promise<Metadata> {
  const resort = getResort((await params).slug);
  return resort
    ? { title: resort.name, description: `Avalanche bulletin and 3-day forecast for ${resort.name}.` }
    : {};
}

/** One resort in detail: the full BERA, then 3-hour blocks at the summit and the village. */
export default function ResortPage({ params }: PageProps<"/resort/[slug]">) {
  // The slug is URL data: read it behind Suspense so the shared shell stays instant.
  return (
    <Suspense fallback={<Loading />}>
      <Resort params={params} />
    </Suspense>
  );
}

async function Resort({ params }: Pick<PageProps<"/resort/[slug]">, "params">) {
  const resort = getResort((await params).slug);
  if (!resort) notFound();

  const now = await getReferenceTime();
  const [weather, bulletin] = await Promise.all([getResortForecast(resort.slug), getBulletin(resort.massif.id)]);

  return (
    <>
      <Hero compact now={now} title={resort.name}>
        <HeroLine>
          {resort.massif.name} massif · village {formatInt(resort.base.altitude)}&nbsp;m · {resort.top.label}{" "}
          {formatInt(resort.top.altitude)}&nbsp;m
        </HeroLine>
      </Hero>

      <div className="bg-paper text-ink">
        <main className="mx-auto w-full max-w-6xl px-6 sm:px-10">
          <section aria-labelledby="bulletin" className="pt-10 pb-12 lg:pt-14">
            <h2 id="bulletin" className="font-display text-4xl sm:text-5xl">
              Avalanche bulletin
            </h2>
            <div className="mt-6 border-t border-ink pt-7">
              <div className="max-w-xl">
                <DangerBlock bulletin={bulletin} headingId="danger" massifName={resort.massif.name} now={now} />
              </div>
              {bulletin.ok && (
                <div className="mt-10 border-t border-rule-light pt-8">
                  <BulletinDetail bulletin={bulletin.data} />
                </div>
              )}
            </div>
          </section>

          <section aria-labelledby="forecast" className="border-t border-ink pt-10 pb-12 lg:pt-14">
            <h2 id="forecast" className="font-display text-4xl sm:text-5xl">
              Next 3 days, every 3 hours
            </h2>
            {weather.ok ? (
              <>
                <div className="mt-6 grid gap-12 lg:grid-cols-2 lg:gap-14">
                  <ForecastTable
                    caption={`${resort.top.label}, ${formatInt(resort.top.altitude)} m`}
                    blocks={forecastBlocks(weather.data.top, now)}
                  />
                  <ForecastTable
                    caption={`Village, ${formatInt(resort.base.altitude)} m`}
                    blocks={forecastBlocks(weather.data.base, now)}
                  />
                </div>
                <p className="mt-6 text-xs leading-relaxed text-ink-soft">
                  Temperature and wind from the first model with data (Météo-France AROME first). Snowfall is the
                  range across models. Forecast fetched{" "}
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

          <p className="border-t border-rule-light pt-6 text-sm">
            <Link href="/week" className="link font-medium">
              The week ahead for both resorts
            </Link>
          </p>
        </main>
        <SiteFooter />
      </div>
    </>
  );
}
