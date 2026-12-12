import "server-only";

import { cacheLife, cacheTag } from "next/cache";

import { failure } from "@/lib/result";
import type { AvalancheBulletin, DataResult } from "@/lib/types";

/**
 * Météo-France avalanche bulletin (BERA) for one massif.
 *
 * Not wired yet: the XML parser and the DonneesPubliquesBRA client come in
 * the next step. Until then this always resolves to an "unavailable" result,
 * so the UI shows its empty state instead of invented data.
 */
export async function getBulletin(massifId: number): Promise<DataResult<AvalancheBulletin>> {
  "use cache";
  cacheTag("bera", `bera:${massifId}`);
  // The "not connected" state only changes with a redeploy, so a long
  // lifetime is safe and keeps the page from revalidating every minute.
  cacheLife("hours");

  return failure(
    "unavailable",
    process.env.METEOFRANCE_API_KEY
      ? "The BERA parser is not implemented yet."
      : "The Météo-France API is not connected yet.",
  );
}
