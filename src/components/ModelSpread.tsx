import { formatSnow } from "@/lib/format";

export interface ModelValue {
  model: string;
  value: number | null;
}

// Marks are decoration: every value is also printed as text below.
const MARKS = ["bg-ink", "bg-accent-ink", "bg-sky-ink"] as const;

/**
 * Where each weather model lands on one shared scale. The highlighted band
 * is the disagreement between them: narrow means confidence.
 */
export function ModelSpread({ values, unit }: { values: ModelValue[]; unit: string }) {
  const known = values.filter((v): v is { model: string; value: number } => v.value !== null);
  if (known.length === 0) return null;

  const max = Math.max(...known.map((v) => v.value));
  const scale = Math.max(5, Math.ceil((max * 1.15) / 5) * 5);
  const pct = (v: number) => `${(v / scale) * 100}%`;
  const low = Math.min(...known.map((v) => v.value));

  return (
    <div>
      <div className="relative h-6" aria-hidden>
        <div className="absolute inset-x-0 top-1/2 h-px bg-rule-light" />
        <div
          className="absolute top-1/2 h-[3px] -translate-y-1/2 bg-accent-ink/25"
          style={{ left: pct(low), width: `calc(${pct(max)} - ${pct(low)})` }}
        />
        {values.map((v, i) =>
          v.value === null ? null : (
            <span
              key={v.model}
              className={`absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-paper ${MARKS[i % MARKS.length]}`}
              style={{ left: pct(v.value) }}
            />
          ),
        )}
        <span className="absolute top-full right-0 font-mono text-xs text-ink-soft">
          {scale} {unit}
        </span>
        <span className="absolute top-full left-0 font-mono text-xs text-ink-soft">0</span>
      </div>
      <ul className="mt-7 flex flex-wrap gap-x-5 gap-y-1 text-sm">
        {values.map((v, i) => (
          <li key={v.model} className="flex items-center gap-2">
            <span className={`size-2 rounded-full ${MARKS[i % MARKS.length]}`} aria-hidden />
            <span className="text-ink-soft">{v.model}</span>
            <span className="font-mono tabular-nums">
              {v.value === null ? "no data" : `${formatSnow(v.value)} ${unit}`}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
