import { useId } from "react";

import { ridgePath, stars } from "@/lib/ridge";

const W = 1440;
const H = 760;

/**
 * Layered range at first light: the highest, farthest summits catch the
 * alpenglow while the nearer ridges are still in blue shadow, and the
 * foreground melts into the page background.
 */
const LAYERS = [
  {
    // Far, high range: lit summits.
    d: ridgePath({
      seed: 11,
      width: W,
      height: H,
      baseline: 560,
      amplitude: 200,
      roughness: 0.64,
      summits: [
        { at: 0.16, lift: 0.45, spread: 0.12 },
        { at: 0.66, lift: 0.85, spread: 0.13 },
        { at: 0.86, lift: 0.5, spread: 0.1 },
      ],
    }),
    top: "#ffcfb0",
    bottom: "#6f84a8",
    opacity: 1,
  },
  {
    d: ridgePath({
      seed: 4,
      width: W,
      height: H,
      baseline: 615,
      amplitude: 130,
      roughness: 0.6,
      summits: [
        { at: 0.34, lift: 0.55, spread: 0.14 },
        { at: 0.96, lift: 0.45, spread: 0.1 },
      ],
    }),
    top: "#8c9cba",
    bottom: "#33496f",
    opacity: 1,
  },
  {
    d: ridgePath({
      seed: 27,
      width: W,
      height: H,
      baseline: 670,
      amplitude: 90,
      roughness: 0.58,
      summits: [{ at: 0.06, lift: 0.6, spread: 0.12 }],
    }),
    top: "#3a5179",
    bottom: "#182a4d",
    opacity: 1,
  },
  {
    // Foreground snowfield: still in blue shade, it becomes the page itself.
    d: ridgePath({ seed: 9, width: W, height: H, baseline: 712, amplitude: 70, roughness: 0.4 }),
    top: "#b9c6d8",
    bottom: "#f4f1ea",
    opacity: 1,
  },
];

export function DawnScene({ className = "" }: { className?: string }) {
  const starField = stars(3, 90, W, 300);
  // Gradient ids must be unique in the document, not just in this SVG.
  const uid = useId();
  const skyId = `${uid}-sky`;
  const sunId = `${uid}-sun`;
  const layerId = (i: number) => `${uid}-layer-${i}`;
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="xMidYMax slice"
      className={className}
      aria-hidden
    >
      <defs>
        <linearGradient id={skyId} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#081428" />
          <stop offset="0.3" stopColor="#13284f" />
          <stop offset="0.52" stopColor="#3b5a8a" />
          <stop offset="0.68" stopColor="#9aa8c0" />
          <stop offset="0.8" stopColor="#f0bf9f" />
          <stop offset="0.9" stopColor="#ffdcbc" />
        </linearGradient>
        <radialGradient id={sunId} cx="0.7" cy="0.74" r="0.45">
          <stop offset="0" stopColor="#ffe3c4" stopOpacity="0.85" />
          <stop offset="0.35" stopColor="#ffbf94" stopOpacity="0.35" />
          <stop offset="1" stopColor="#ffbf94" stopOpacity="0" />
        </radialGradient>
        {LAYERS.map((layer, i) => (
          <linearGradient key={i} id={layerId(i)} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor={layer.top} />
            <stop offset="0.55" stopColor={layer.bottom} />
          </linearGradient>
        ))}
      </defs>

      <rect width={W} height={H} fill={`url(#${skyId})`} />
      <rect width={W} height={H} fill={`url(#${sunId})`} />
      <g fill="#fff">
        {starField.map((s, i) => (
          <circle key={i} cx={s.x} cy={s.y} r={s.r} opacity={s.opacity} />
        ))}
      </g>

      {LAYERS.map((layer, i) => (
        <path
          key={i}
          d={layer.d}
          fill={`url(#${layerId(i)})`}
          opacity={layer.opacity}
          className="animate-settle"
          // Far layers settle last; total stagger stays under 150 ms.
          style={{ animationDelay: `${(LAYERS.length - 1 - i) * 45}ms` }}
        />
      ))}
    </svg>
  );
}
