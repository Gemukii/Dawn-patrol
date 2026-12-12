import type { DataError, DataErrorKind } from "@/lib/types";

/**
 * Helpers for `DataResult`. Raw error messages are for server logs only:
 * the UI shows `userMessage()`, which never leaks technical details.
 */

export function failure(kind: DataErrorKind, message: string): { ok: false; error: DataError } {
  return { ok: false, error: { kind, message, at: new Date().toISOString() } };
}

export type DataSource = "weather" | "bulletin";

const CHECK_OFFICIAL = "Check the official Météo-France bulletin before heading off-piste.";
const RETRY_SOON = "We will try again in a few minutes.";

const MESSAGES: Record<DataSource, Record<DataErrorKind, string>> = {
  weather: {
    network: `The weather service could not be reached. ${RETRY_SOON}`,
    http: `The weather service is having trouble right now. ${RETRY_SOON}`,
    parse: `The weather service sent a forecast we could not read. ${RETRY_SOON}`,
    unavailable: "No forecast is available for this resort right now.",
  },
  bulletin: {
    network: `The avalanche bulletin service could not be reached. ${CHECK_OFFICIAL}`,
    http: `The avalanche bulletin service is having trouble right now. ${CHECK_OFFICIAL}`,
    parse: `The avalanche bulletin could not be read. ${CHECK_OFFICIAL}`,
    unavailable: `No avalanche bulletin available right now. ${CHECK_OFFICIAL}`,
  },
};

/** Fixed, friendly copy for an error. Never includes `error.message`. */
export function userMessage(error: DataError, source: DataSource): string {
  return MESSAGES[source][error.kind] ?? MESSAGES[source].unavailable;
}

export function describeError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
