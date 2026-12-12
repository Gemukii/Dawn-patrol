/**
 * Deterministic mountain ridgelines for the dawn illustration.
 * Midpoint displacement gives the irregular, fractal skyline of real ranges;
 * a fixed seed keeps the drawing identical on every render.
 */

/** Small, fast seeded PRNG (mulberry32). */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface RidgeOptions {
  seed: number;
  width: number;
  height: number;
  /** Mean y of the ridge (SVG units, from the top). */
  baseline: number;
  /** Peak-to-trough height of the main relief. */
  amplitude: number;
  /** 0–1: how quickly detail fades at smaller scales. Higher is craggier. */
  roughness?: number;
  /** Extra summits, as fractions of the width, to give the range a shape. */
  summits?: { at: number; lift: number; spread: number }[];
}

/** Closed SVG path of a ridge filled down to the bottom of the viewBox. */
export function ridgePath({
  seed,
  width,
  height,
  baseline,
  amplitude,
  roughness = 0.52,
  summits = [],
}: RidgeOptions): string {
  const random = rng(seed);
  const segments = 256;
  const heights = new Array<number>(segments + 1).fill(0);

  heights[0] = random() - 0.5;
  heights[segments] = random() - 0.5;
  let step = segments;
  let scale = 1;
  while (step > 1) {
    const half = step / 2;
    for (let i = half; i < segments; i += step) {
      heights[i] = (heights[i - half] + heights[i + half]) / 2 + (random() - 0.5) * scale;
    }
    step = half;
    scale *= roughness;
  }

  const points = heights.map((h, i) => {
    const t = i / segments;
    // Pointed (not rounded) summits: a sharpened tent function.
    const lift = summits.reduce(
      (sum, s) => sum + s.lift * Math.max(0, 1 - Math.abs(t - s.at) / s.spread) ** 1.6,
      0,
    );
    const x = t * width;
    const y = baseline - (h + lift) * amplitude;
    return `${x.toFixed(1)} ${y.toFixed(1)}`;
  });

  // Close well below the frame so antialiasing never leaves a seam at the bottom edge.
  const floor = height + 40;
  return `M0 ${floor} L${points.join(" L")} L${width} ${floor} Z`;
}

/** Deterministic star field for the upper sky. */
export function stars(seed: number, count: number, width: number, maxY: number) {
  const random = rng(seed);
  return Array.from({ length: count }, () => {
    const y = random() ** 1.6 * maxY; // denser near the top, where the sky is darkest
    return {
      x: random() * width,
      y,
      r: 0.5 + random() * 1.1,
      opacity: (0.25 + random() * 0.65) * (1 - y / maxY),
    };
  });
}

/** Stable numeric seed from a string (FNV-1a). */
export function seedFrom(text: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/**
 * Fractal noise in [-0.5, 0.5] sampled at `count + 1` evenly spaced points
 * (midpoint displacement; `count` must be a power of two).
 */
export function fractalNoise(seed: number, count: number, roughness = 0.55): number[] {
  const random = rng(seed);
  const values = new Array<number>(count + 1).fill(0);
  values[0] = random() - 0.5;
  values[count] = random() - 0.5;
  let step = count;
  let scale = 1;
  while (step > 1) {
    const half = step / 2;
    for (let i = half; i < count; i += step) {
      values[i] = (values[i - half] + values[i + half]) / 2 + (random() - 0.5) * scale;
    }
    step = half;
    scale *= roughness;
  }
  return values;
}
