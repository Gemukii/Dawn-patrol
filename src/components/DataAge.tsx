"use client";

import { useSyncExternalStore } from "react";

/** Data older than this is flagged as possibly outdated. */
const STALE_AFTER_MS = 3 * 60 * 60 * 1000;
const MINUTE = 60 * 1000;

// The clock as an external store, ticking once a minute. The snapshot is
// rounded to the minute so React sees a stable value between ticks.
function subscribe(onChange: () => void) {
  const timer = setInterval(onChange, MINUTE);
  return () => clearInterval(timer);
}
const clientNow = () => Math.floor(Date.now() / MINUTE) * MINUTE;
// No "now" on the server: the relative age only appears after hydration,
// so the server HTML and the first client render always match.
const serverNow = () => null;

function relative(ageMs: number): string {
  const minutes = Math.round(ageMs / MINUTE);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 48) return `${hours} h ago`;
  return `${Math.round(hours / 24)} days ago`;
}

/**
 * An absolute timestamp (formatted on the server and passed in, so it never
 * depends on the browser locale), followed after hydration by its age.
 * Older than three hours, it is flagged in the accent colour as possibly outdated.
 */
export function DataAge({
  iso,
  label,
  className = "",
}: {
  /** ISO 8601 instant. */
  iso: string;
  /** The same instant, already formatted for display. */
  label: string;
  className?: string;
}) {
  const now = useSyncExternalStore(subscribe, clientNow, serverNow);
  const age = now === null ? null : now - Date.parse(iso);
  const stale = age !== null && age > STALE_AFTER_MS;

  return (
    <span className={className}>
      <time dateTime={iso}>{label}</time>
      {age !== null && (
        <span className={stale ? "font-medium text-accent-ink" : undefined}>
          {" · "}
          {relative(Math.max(0, age))}
          {stale && " · may be outdated"}
        </span>
      )}
    </span>
  );
}
