import { useId } from "react";

import { formatInt, formatTemperature } from "@/lib/format";
import { fractalNoise, seedFrom } from "@/lib/ridge";

/**
 * Every resort is drawn on the same altitude scale, so profiles placed side
 * by side compare directly: the taller resort really is taller.
 */
const ALT_MIN = 1200;
const ALT_MAX = 3900;
const GRID = [2000, 2500, 3000, 3500];

const W = 420;
const H = 250;
const PAD_TOP = 18;
const PAD_BOTTOM = 0;
const SUMMIT_AT = 0.6;
const SAMPLES = 128;
const CONTOURS = Array.from({ length: 22 }, (_, i) => 8 + i * 9);
/** The ridge never dips below this, so noise cannot push it out of the frame. */
const FLOOR = ALT_MIN + 40;
/** The 0 °C line is drawn within these altitudes; its label keeps the true value. */
const FREEZE_DRAW_MIN = ALT_MIN + 30;
const FREEZE_DRAW_MAX = ALT_MAX - 60;

/*
 * The SVG is 420 units wide and scales with its column: about 0.78 on a
 * 375 px phone, 1 to 1.35 from `sm` up. Text sizes are set in CSS so they
 * can follow the breakpoint and never render below 12 px.
 */
const SMALL_TEXT = "font-mono text-[16px] sm:text-[12px]";
const BIG_TEXT = "font-display text-[38px] sm:text-[34px]";

const y = (alt: number) => PAD_TOP + ((ALT_MAX - alt) / (ALT_MAX - ALT_MIN)) * (H - PAD_TOP - PAD_BOTTOM);

interface Point {
  label: string;
  altitude: number;
  temperature: number | null;
}

/**
 * Stylised cross-section of the resort: an engraved-map mountain whose
 * summit sits at the top altitude, with the village marked on its slope.
 * Above the 0 °C line the mountain is snow, below it is hatched rock. With
 * no freezing level, the whole mountain gets a neutral fill: no data is
 * never drawn as snow.
 */
export function MountainProfile({
  id,
  top,
  base,
  freezingLevel,
  freezingSource,
}: {
  /** Stable seed for the ridge shape (the resort slug). */
  id: string;
  top: Point;
  base: Point;
  freezingLevel: number | null;
  /** Short name of the only model that gave the freezing level. */
  freezingSource: string | null;
}) {
  const uid = useId();
  const clipId = `${uid}-clip`;
  const hatchId = `${uid}-hatch`;
  const neutralId = `${uid}-neutral`;
  const snowId = `${uid}-snow`;

  const noise = fractalNoise(seedFrom(id), SAMPLES, 0.58);
  const valleyLeft = ALT_MIN + 60;
  const valleyRight = ALT_MIN + 260;

  // Altitude along the profile: a smooth massif shape plus craggy noise that
  // fades to zero at the summit, so the peak lands exactly on `top.altitude`.
  const relief = top.altitude - ALT_MIN;
  const tent = (t: number, at: number, spread: number) => Math.max(0, 1 - Math.abs(t - at) / spread) ** 1.4;
  const summitIndex = Math.round(SUMMIT_AT * SAMPLES);
  const alts = noise.map((n, i) => {
    const t = i / SAMPLES;
    if (i === summitIndex) return top.altitude;
    const shape =
      t <= SUMMIT_AT
        ? valleyLeft + (top.altitude - valleyLeft) * (t / SUMMIT_AT) ** 1.6
        : valleyRight + (top.altitude - valleyRight) * ((1 - t) / (1 - SUMMIT_AT)) ** 1.25;
    // Shoulders and a fore-summit give the massif a recognisable shape.
    const shoulders = relief * (0.16 * tent(t, 0.36, 0.14) + 0.1 * tent(t, 0.8, 0.1));
    const fade = 1 - Math.exp(-(((t - SUMMIT_AT) / 0.035) ** 2));
    return Math.max(FLOOR, Math.min(top.altitude - 30, shape + shoulders + n * 520 * fade));
  });
  const xs = alts.map((_, i) => (i / SAMPLES) * W);

  const ridge = alts.map((a, i) => `${xs[i].toFixed(1)} ${y(a).toFixed(1)}`).join(" L");
  const outline = `M${ridge}`;
  const body = `M0 ${H} L${ridge} L${W} ${H} Z`;

  const summit = { x: SUMMIT_AT * W, y: y(top.altitude) };
  // The village sits where the left slope first reaches its altitude.
  const villageIndex = Math.max(
    1,
    alts.findIndex((a, i) => i / SAMPLES < SUMMIT_AT && a >= base.altitude),
  );
  const village = { x: xs[villageIndex], y: y(base.altitude) };

  const freeze =
    freezingLevel === null
      ? null
      : {
          y: y(Math.min(Math.max(freezingLevel, FREEZE_DRAW_MIN), FREEZE_DRAW_MAX)),
          off: freezingLevel > FREEZE_DRAW_MAX ? "above" : freezingLevel < FREEZE_DRAW_MIN ? "below" : null,
        };

  const description = [
    `${top.label}, ${formatInt(top.altitude)} m: ${formatTemperature(top.temperature)}`,
    `${base.label}, ${formatInt(base.altitude)} m: ${formatTemperature(base.temperature)}`,
    freezingLevel === null ? "freezing level unavailable" : `freezing level ${formatInt(freezingLevel)} m`,
  ].join("; ");

  // The summit block (temperature, then altitude and name) runs towards the
  // right edge. Grid labels keep clear of it, and the 0 °C label moves to
  // the left edge (open sky at that height) when it would overlap it.
  const inSummitBlock = (labelY: number) => labelY > summit.y - 40 && labelY < summit.y + 60;
  const freezeLabel =
    freeze === null
      ? null
      : (() => {
          // Off the top, the label goes under the line to stay in the frame.
          const labelY = freeze.off === "above" ? freeze.y + 18 : freeze.y - 6;
          return { y: labelY, left: inSummitBlock(labelY) };
        })();
  const gridLabels = GRID.filter(
    (alt) =>
      (freeze === null || freezeLabel?.left || Math.abs(y(alt) - freeze.y) > 22) &&
      !inSummitBlock(y(alt) - 4),
  );

  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full overflow-visible" role="img" aria-label={description}>
        <defs>
          <clipPath id={clipId}>
            <path d={body} />
          </clipPath>
          <pattern id={hatchId} width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(40)">
            <rect width="5" height="5" fill="var(--color-paper-deep)" />
            <line x1="0" y1="0" x2="0" y2="5" stroke="var(--color-ink-soft)" strokeWidth="0.8" opacity="0.35" />
          </pattern>
          {/* "No data": paper-deep with a sparse, light hatch. */}
          <pattern id={neutralId} width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
            <rect width="9" height="9" fill="var(--color-paper-deep)" />
            <line x1="0" y1="0" x2="0" y2="9" stroke="var(--color-ink-soft)" strokeWidth="0.6" opacity="0.2" />
          </pattern>
          <linearGradient id={snowId} x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="#ffffff" />
            <stop offset={SUMMIT_AT} stopColor="#fbfcfe" />
            <stop offset="1" stopColor="#dfe7f1" />
          </linearGradient>
        </defs>

        {/* Altitude grid, shared by every resort. */}
        <g stroke="var(--color-rule-light)" strokeWidth="1" strokeDasharray="2 4">
          {GRID.map((alt) => (
            <line key={alt} x1="0" x2={W} y1={y(alt)} y2={y(alt)} />
          ))}
        </g>

        {/* Mountain: snow above the freezing level, hatched rock below. */}
        <g clipPath={`url(#${clipId})`}>
          <rect width={W} height={H} fill={freeze === null ? `url(#${neutralId})` : `url(#${hatchId})`} />
          {freeze !== null && <rect width={W} height={freeze.y} fill={`url(#${snowId})`} />}
          {/* Engraved contours: the ridge repeated downhill, like a relief map. */}
          <g fill="none" stroke="var(--color-sky-ink)" strokeWidth="0.75" opacity={freeze === null ? 0.14 : 0.28}>
            {CONTOURS.map((offset) => (
              <path key={offset} d={outline} transform={`translate(0 ${offset})`} />
            ))}
          </g>
        </g>
        <path d={outline} fill="none" stroke="var(--color-ink)" strokeWidth="1.5" strokeLinejoin="round" />

        {/* Grid labels, haloed so they stay legible over the mountain. */}
        <g className={SMALL_TEXT} fill="var(--color-ink-soft)" textAnchor="end">
          {gridLabels.map((alt) => (
            <text key={alt} x={W} y={y(alt) - 4} stroke="var(--color-paper)" strokeWidth="3" paintOrder="stroke">
              {formatInt(alt)}
            </text>
          ))}
        </g>

        {freeze !== null && freezeLabel !== null && freezingLevel !== null && (
          <g>
            <line
              x1="0"
              x2={W}
              y1={freeze.y}
              y2={freeze.y}
              stroke="var(--color-accent-ink)"
              strokeWidth="1.5"
              strokeDasharray="6 4"
            />
            <text
              x={freezeLabel.left ? 2 : W}
              y={freezeLabel.y}
              textAnchor={freezeLabel.left ? "start" : "end"}
              className={SMALL_TEXT}
              fill="var(--color-accent-ink)"
              stroke="var(--color-paper)"
              strokeWidth="3"
              paintOrder="stroke"
            >
              0 °C · {formatInt(freezingLevel)} m
              {freeze.off === "above" ? " ↑" : freeze.off === "below" ? " ↓" : ""}
            </text>
          </g>
        )}

        <Marker x={summit.x} y={summit.y} point={top} side="right" />
        <Marker x={village.x} y={village.y} point={base} side="left" />
      </svg>
      <figcaption className="mt-3 text-xs text-ink-soft">
        {freezingLevel === null ? (
          "Freezing level unavailable"
        ) : (
          <>
            <span className="text-accent-ink">0 °C</span> altitude {formatInt(freezingLevel)} m
            {freeze?.off ? ` (${freeze.off} the frame)` : ""}
            {freezingSource ? ` · ${freezingSource} only` : ""}
          </>
        )}
        {" · "}temperatures now
      </figcaption>
    </figure>
  );
}

function Marker({ x, y: my, point, side }: { x: number; y: number; point: Point; side: "left" | "right" }) {
  // Summit: temperature to the right, altitude and name stacked under it.
  // Village: temperature to the left, the caption tucked under the marker
  // so it never runs off the edge.
  const right = side === "right";
  const halo = { stroke: "var(--color-paper)", paintOrder: "stroke" } as const;
  return (
    <g>
      <circle cx={x} cy={my} r="5" fill="var(--color-ink)" stroke="var(--color-paper)" strokeWidth="2" />
      <text
        x={right ? x + 12 : x - 10}
        y={my - 4}
        textAnchor={right ? "start" : "end"}
        className={BIG_TEXT}
        fill="var(--color-ink)"
        strokeWidth="5"
        {...halo}
      >
        {formatTemperature(point.temperature)}
      </text>
      {right ? (
        <text x={x + 12} y={my + 16} className={SMALL_TEXT} fill="var(--color-ink-soft)" strokeWidth="3" {...halo}>
          <tspan>{formatInt(point.altitude)} m</tspan>
          <tspan x={x + 12} dy="1.2em">
            {point.label}
          </tspan>
        </text>
      ) : (
        <text x={x + 8} y={my + 22} className={SMALL_TEXT} fill="var(--color-ink-soft)" strokeWidth="3" {...halo}>
          {formatInt(point.altitude)} m · {point.label}
        </text>
      )}
    </g>
  );
}
