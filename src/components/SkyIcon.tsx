import type { SkyKind } from "@/lib/wmo";

/**
 * Line-drawn sky icons. Decorative and hidden from assistive technology:
 * always render the sky label (SKY_LABELS) as visible text next to it.
 */
export function SkyIcon({
  kind,
  night = false,
  className = "",
}: {
  kind: SkyKind;
  night?: boolean;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden
    >
      {kind === "clear" && (night ? <Moon /> : <Sun />)}
      {kind === "partly" && (
        <>
          <g transform="translate(-6 -6)">{night ? <Moon /> : <Sun small />}</g>
          <Cloud y={6} />
        </>
      )}
      {kind === "cloudy" && <Cloud />}
      {kind === "fog" && (
        <>
          <Cloud y={-4} />
          <path d="M10 38h28M14 43h20" />
        </>
      )}
      {(kind === "drizzle" || kind === "rain") && (
        <>
          <Cloud y={-4} />
          <path d={kind === "rain" ? "M17 36l-2 6M25 36l-2 6M33 36l-2 6" : "M18 37v2M26 37v2M34 37v2"} />
        </>
      )}
      {kind === "snow" && (
        <>
          <Cloud y={-4} />
          <g strokeWidth={1.75}>
            <Flake x={17} y={40} />
            <Flake x={27} y={42} />
            <Flake x={35} y={38} />
          </g>
        </>
      )}
      {kind === "thunder" && (
        <>
          <Cloud y={-4} />
          <path d="M25 33l-4 7h6l-4 7" />
        </>
      )}
    </svg>
  );
}

function Sun({ small = false }: { small?: boolean }) {
  const r = small ? 6 : 8;
  const rays = [0, 45, 90, 135, 180, 225, 270, 315];
  return (
    <g>
      <circle cx={24} cy={24} r={r} />
      {rays.map((angle) => (
        <line
          key={angle}
          x1={24}
          y1={24 - r - 4}
          x2={24}
          y2={24 - r - 8}
          transform={`rotate(${angle} 24 24)`}
        />
      ))}
    </g>
  );
}

function Moon() {
  return <path d="M30 12a12 12 0 1 0 8 18 10 10 0 0 1-8-18z" />;
}

function Cloud({ y = 0 }: { y?: number }) {
  return (
    <path
      transform={`translate(0 ${y})`}
      d="M14 34h21a7 7 0 0 0 0-14 10 10 0 0 0-19-2 8 8 0 0 0-2 16z"
    />
  );
}

function Flake({ x, y }: { x: number; y: number }) {
  return <path d={`M${x - 2.5} ${y}h5M${x} ${y - 2.5}v5`} />;
}
