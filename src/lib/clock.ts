import { cacheLife, cacheTag } from "next/cache";

/**
 * Default "now" in fixture mode: day 4 of the fixture series, 07:00 in Paris
 * (2026-12-06T07:00+01:00). The fixtures cover 3 past days + 7 forecast days
 * from 2026-12-03, so this leaves a full 72 h behind and 24 h ahead.
 * Update it whenever fixtures/open-meteo/ is re-downloaded
 * (src/lib/forecast-parse.test.ts checks that it fits the fixtures).
 */
export const FIXTURE_REFERENCE_TIME = "2026-12-06T06:00:00.000Z";

/** Picks the reference instant; pure, so it can be tested without Next.js. */
export function resolveReferenceTime(env: Record<string, string | undefined>, now: Date): string {
  if (env.DAWN_PATROL_USE_FIXTURES === "1") {
    const override = env.DAWN_PATROL_NOW;
    if (override && !Number.isNaN(Date.parse(override))) {
      return new Date(override).toISOString();
    }
    return FIXTURE_REFERENCE_TIME;
  }
  return now.toISOString();
}

/**
 * The instant used as "now" for summaries (ISO 8601).
 *
 * Reading the clock during a prerender is only allowed inside a cache scope,
 * so the value is cached and refreshed about every 15 minutes: the page
 * re-renders with it instead of freezing at build time.
 */
export async function getReferenceTime(): Promise<string> {
  "use cache";
  cacheTag("clock");
  cacheLife({ stale: 300, revalidate: 900, expire: 3600 });
  return resolveReferenceTime(process.env, new Date());
}
