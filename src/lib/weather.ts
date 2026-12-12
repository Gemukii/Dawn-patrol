import "server-only";

import { readFile } from "node:fs/promises";
import path from "node:path";
import { cacheLife, cacheTag } from "next/cache";

import { getResort } from "@/config/resorts";
import { buildForecastUrl, parseForecast } from "@/lib/forecast-parse";
import { describeError, failure } from "@/lib/result";
import type { DataResult, ResortForecast } from "@/lib/types";

const FETCH_TIMEOUT_MS = 5_000;

/**
 * Multi-model forecast at the base and the top of a resort.
 * Cached on the server and revalidated hourly; never throws.
 */
export async function getResortForecast(
  slug: string,
): Promise<DataResult<ResortForecast>> {
  "use cache";
  cacheTag("weather", `weather:${slug}`);

  const result = await loadResortForecast(slug);

  if (result.ok) {
    cacheLife({ stale: 300, revalidate: 3600, expire: 3 * 3600 });
  } else {
    // Raw details stay in the server logs; the UI shows `userMessage()`.
    console.error(`[weather] ${slug}: ${result.error.kind}: ${result.error.message}`);
    // Retry soon rather than serving an error for an hour.
    cacheLife("minutes");
  }
  return result;
}

async function loadResortForecast(
  slug: string,
): Promise<DataResult<ResortForecast>> {
  const resort = getResort(slug);
  if (!resort) {
    return failure("unavailable", `Unknown resort "${slug}".`);
  }

  let payload: unknown;
  if (process.env.DAWN_PATROL_USE_FIXTURES === "1") {
    try {
      const file = path.join(process.cwd(), "fixtures", "open-meteo", `${resort.slug}.json`);
      payload = JSON.parse(await readFile(file, "utf8"));
    } catch (error) {
      return failure("unavailable", `No usable Open-Meteo fixture for ${resort.slug}: ${describeError(error)}`);
    }
  } else {
    let response: Response;
    try {
      response = await fetch(buildForecastUrl(resort), {
        headers: { Accept: "application/json" },
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      });
    } catch (error) {
      return failure("network", `Open-Meteo could not be reached: ${describeError(error)}`);
    }
    if (!response.ok) {
      const body = await response.text().catch(() => "");
      return failure("http", `Open-Meteo answered ${response.status} ${response.statusText}: ${body.slice(0, 300)}`);
    }
    try {
      payload = await response.json();
    } catch (error) {
      return failure("parse", `Open-Meteo returned invalid JSON: ${describeError(error)}`);
    }
  }

  try {
    return { ok: true, data: parseForecast(resort, payload, new Date().toISOString()) };
  } catch (error) {
    return failure("parse", `Unexpected Open-Meteo payload: ${describeError(error)}`);
  }
}
