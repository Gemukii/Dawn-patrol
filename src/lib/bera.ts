import "server-only";

import { readFile } from "node:fs/promises";
import path from "node:path";
import { cacheLife, cacheTag } from "next/cache";

import { parseBulletin } from "@/lib/bera-parse";
import { describeError, failure } from "@/lib/result";
import type { AvalancheBulletin, DataResult } from "@/lib/types";

/** DonneesPubliquesBRA on the Météo-France API portal. */
const BERA_API = "https://public-api.meteofrance.fr/public/DPBRA/v1";
const FETCH_TIMEOUT_MS = 8_000;

/** Cache tag for every bulletin: the 16:00 refresh revalidates it. */
export const BERA_TAG = "bera";

/**
 * Météo-France avalanche bulletin (BERA) for one massif.
 * Cached on the server, revalidated hourly and right after the daily
 * publication (see src/app/api/revalidate-bera); never throws.
 */
export async function getBulletin(massifId: number): Promise<DataResult<AvalancheBulletin>> {
  "use cache";
  cacheTag(BERA_TAG, `bera:${massifId}`);

  const result = await loadBulletin(massifId);
  if (result.ok) {
    cacheLife({ stale: 300, revalidate: 3600, expire: 6 * 3600 });
  } else {
    // Raw details stay in the server logs; the UI shows `userMessage()`.
    if (result.error.kind !== "unavailable") {
      console.error(`[bera] massif ${massifId}: ${result.error.kind}: ${result.error.message}`);
    }
    // A missing key or an out-of-season answer will not change within
    // minutes; a failing service might.
    if (result.error.kind === "unavailable") cacheLife("hours");
    else cacheLife("minutes");
  }
  return result;
}

async function loadBulletin(massifId: number): Promise<DataResult<AvalancheBulletin>> {
  let xml: string;

  if (process.env.DAWN_PATROL_USE_FIXTURES === "1") {
    // There is no real bulletin to ship: the only sample is Météo-France's own
    // example from the format spec (Belledonne). It is served for every massif
    // and keeps its own massif name, so it cannot pass for the real one.
    try {
      xml = await readFile(path.join(process.cwd(), "fixtures", "bera", "spec-example.xml"), "utf8");
    } catch (error) {
      return failure("unavailable", `No BERA fixture: ${describeError(error)}`);
    }
    const outcome = parseBulletin(xml);
    return outcome.ok ? { ok: true, data: outcome.data } : failure(outcome.kind, outcome.message);
  }

  const apiKey = process.env.METEOFRANCE_API_KEY;
  if (!apiKey) return failure("unavailable", "METEOFRANCE_API_KEY is not set.");

  let response: Response;
  try {
    response = await fetch(`${BERA_API}/massif/BRA?id-massif=${massifId}&format=xml`, {
      headers: { apikey: apiKey, Accept: "application/xml" },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
  } catch (error) {
    return failure("network", `Météo-France could not be reached: ${describeError(error)}`);
  }

  if (response.status === 204 || response.status === 404) {
    return failure("unavailable", `Météo-France has no bulletin for massif ${massifId} (${response.status}).`);
  }
  if (!response.ok) {
    // Never log the body of a 401/403: it may echo request details.
    const detail = response.status === 401 || response.status === 403 ? "check METEOFRANCE_API_KEY" : response.statusText;
    return failure("http", `Météo-France answered ${response.status}: ${detail}`);
  }

  try {
    xml = await response.text();
  } catch (error) {
    return failure("network", `The bulletin download failed: ${describeError(error)}`);
  }

  const outcome = parseBulletin(xml, massifId);
  return outcome.ok ? { ok: true, data: outcome.data } : failure(outcome.kind, outcome.message);
}
