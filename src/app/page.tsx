import { AtAGlance } from "@/components/AtAGlance";
import { Hero, HeroLine } from "@/components/Hero";
import { ResortSection } from "@/components/ResortSection";
import { SiteFooter } from "@/components/SiteFooter";
import { RESORTS } from "@/config/resorts";
import { getBulletin } from "@/lib/bera";
import { getReferenceTime } from "@/lib/clock";
import { formatSnow } from "@/lib/format";
import { getResortForecast } from "@/lib/weather";
import { summarize, type ResortSummary } from "@/lib/weather-summary";
import { SKY_LABELS, skyKind } from "@/lib/wmo";

/** "This morning": every resort side by side, for comparison at a glance. */
export default async function Home() {
  // One reference "now" for the whole page: every summary and the hero date
  // agree on what "today" and "the last 72 h" mean.
  const now = await getReferenceTime();

  const entries = await Promise.all(
    RESORTS.map(async (resort) => {
      const [weather, bulletin] = await Promise.all([
        getResortForecast(resort.slug),
        getBulletin(resort.massif.id),
      ]);
      const summary = weather.ok ? summarize(weather.data, now) : null;
      return { resort, weather, bulletin, summary };
    }),
  );

  const summaries = entries.flatMap((e) => (e.summary ? [e.summary] : []));
  const text = briefing(summaries);

  return (
    <>
      <Hero
        now={now}
        current="/"
        title={
          <>
            Before the{" "}
            <br />
            first lift
          </>
        }
      >
        <HeroLine>Avalanche danger and snow for Alpe d&apos;Huez and Les 2&nbsp;Alpes</HeroLine>
        {text && (
          // Can sit over the lit summits: the text glow keeps it readable.
          <p className="on-scene mt-5 max-w-md animate-rise border-l-2 border-alpenglow pl-4 text-base leading-relaxed text-snow [animation-delay:100ms] sm:mt-6 sm:text-lg">
            {text}
          </p>
        )}
      </Hero>
      <div className="bg-paper text-ink">
        <main>
          <AtAGlance entries={entries} />
          <div className="mx-auto grid w-full max-w-6xl divide-y divide-rule-light lg:grid-cols-2 lg:divide-x lg:divide-y-0">
            {entries.map((entry, index) => (
              <ResortSection key={entry.resort.slug} index={index} now={now} {...entry} />
            ))}
          </div>
        </main>
        <SiteFooter />
      </div>
    </>
  );
}

/**
 * One sentence built only from the data: shared sky at the summits, and the
 * highest modelled fresh-snow figure. Null when there is nothing to say.
 */
function briefing(summaries: ResortSummary[]): string | null {
  if (summaries.length === 0) return null;
  const skies = new Set(summaries.map((s) => skyKind(s.topNow?.hour.weatherCode ?? null)));
  const [sky] = skies;
  const maxSnow = Math.max(...summaries.map((s) => s.snow72?.max ?? -1));

  const parts: string[] = [];
  if (skies.size === 1 && sky) parts.push(`${SKY_LABELS[sky]} at the summits this morning.`);
  if (maxSnow >= 1) parts.push(`Models give up to ${formatSnow(maxSnow)} cm of fresh snow up top over the last three days.`);
  return parts.length ? parts.join(" ") : null;
}
