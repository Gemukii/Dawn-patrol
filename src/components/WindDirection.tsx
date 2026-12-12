import { formatCompass } from "@/lib/format";

/**
 * Where the wind comes from, as an arrow pointing downwind plus the compass
 * point in text. `degrees` follows the meteorological convention: the
 * direction the wind blows from, clockwise from north.
 */
export function WindDirection({ degrees, className = "" }: { degrees: number; className?: string }) {
  const compass = formatCompass(degrees);
  return (
    <span role="img" aria-label={`wind from ${compass}`} className={`inline-flex items-center gap-1 ${className}`}>
      <svg
        viewBox="0 0 16 16"
        className="size-4 shrink-0"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
        // The arrow is drawn pointing up (north): turn it to point downwind.
        style={{ transform: `rotate(${degrees + 180}deg)` }}
      >
        <path d="M8 14V2M3.5 6.5 8 2l4.5 4.5" />
      </svg>
      <span aria-hidden>{compass}</span>
    </span>
  );
}
