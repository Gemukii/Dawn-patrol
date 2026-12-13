import Link from "next/link";
import type { ReactNode } from "react";

import { DawnScene } from "@/components/DawnScene";
import { formatLongDate } from "@/lib/format";

const NAV = [
  { href: "/", label: "Today" },
  { href: "/week", label: "Week" },
] as const;

/**
 * The dawn scene with the site bar and a page title. The home page uses it
 * full height; other pages use the `compact` band.
 * `now` is the page's reference time, so the date is shown even when no
 * forecast could be loaded.
 */
export function Hero({
  now,
  title,
  current,
  compact = false,
  children,
}: {
  now: string;
  title: ReactNode;
  /** Nav entry for this page, if it has one. */
  current?: (typeof NAV)[number]["href"];
  compact?: boolean;
  children?: ReactNode;
}) {
  return (
    <header
      className={`relative isolate flex flex-col overflow-hidden bg-paper ${
        compact ? "min-h-[340px] sm:min-h-[420px]" : "min-h-[520px] sm:min-h-[720px]"
      }`}
    >
      {/* Natural aspect ratio, anchored at the bottom. On narrow screens the
          crop is shifted right so the lit summit stays in view. */}
      <DawnScene className="absolute bottom-0 left-1/2 -z-10 h-full w-auto max-w-none min-w-full -translate-x-[60%] sm:-translate-x-1/2" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-10 bg-gradient-to-b from-transparent to-paper" />

      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-6 pt-6 sm:px-10 sm:pt-8">
        <Link href="/" className="font-display text-2xl leading-none text-snow">
          Dawn Patrol
        </Link>
        <nav aria-label="Main" className="on-scene">
          <ul className="flex gap-5 font-mono text-xs">
            {NAV.map(({ href, label }) => (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={href === current ? "page" : undefined}
                  className="text-haze underline-offset-4 hover:text-snow aria-[current=page]:text-snow aria-[current=page]:underline aria-[current=page]:decoration-alpenglow"
                >
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      <div className={`mx-auto w-full max-w-6xl px-6 sm:px-10 ${compact ? "pt-8 sm:pt-14" : "pt-10 sm:pt-20"}`}>
        <p className="on-scene font-mono text-xs text-snow/80">
          <time dateTime={now}>{formatLongDate(now)}</time>
        </p>
        <h1
          className={`mt-3 animate-rise font-display leading-[0.88] tracking-[-0.02em] ${
            compact ? "text-[clamp(3rem,9vw,6.5rem)]" : "text-[clamp(3.5rem,11vw,8.5rem)]"
          }`}
        >
          {title}
        </h1>
        {children}
      </div>
    </header>
  );
}

/** One line under the title, readable over the ridge. */
export function HeroLine({ children, delay = 60 }: { children: ReactNode; delay?: number }) {
  return (
    <p
      className="on-scene mt-4 max-w-xl animate-rise text-base text-snow/85 sm:mt-5 sm:text-lg"
      style={{ animationDelay: `${delay}ms` }}
    >
      {children}
    </p>
  );
}
