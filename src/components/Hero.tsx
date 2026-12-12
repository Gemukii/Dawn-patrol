import { DawnScene } from "@/components/DawnScene";
import { formatLongDate } from "@/lib/format";

/**
 * The dawn scene and today's one-line briefing.
 * `now` is the page's reference time, so the date is shown even when no
 * forecast could be loaded.
 */
export function Hero({ now, briefing }: { now: string; briefing: string | null }) {
  return (
    <header className="relative isolate flex min-h-[520px] flex-col overflow-hidden bg-paper sm:min-h-[720px]">
      {/* Natural aspect ratio, anchored at the bottom. On narrow screens the
          crop is shifted right so the lit summit stays in view. */}
      <DawnScene className="absolute bottom-0 left-1/2 -z-10 h-full w-auto max-w-none min-w-full -translate-x-[60%] sm:-translate-x-1/2" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-10 bg-gradient-to-b from-transparent to-paper" />

      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-6 pt-6 sm:px-10 sm:pt-8">
        <p className="text-[13px] font-semibold tracking-[0.32em] text-snow uppercase">Dawn Patrol</p>
        <p className="font-mono text-xs text-haze">
          <time dateTime={now}>{formatLongDate(now)}</time>
        </p>
      </div>

      <div className="mx-auto w-full max-w-6xl px-6 pt-10 sm:px-10 sm:pt-24">
        <h1 className="animate-rise font-serif text-[clamp(3.5rem,11vw,8.5rem)] leading-[0.88] tracking-[-0.02em]">
          First light
          <br />
          over the <em className="text-peach">Oisans</em>
        </h1>
        {briefing && (
          // The briefing can sit over the lit (pale) summits: a soft dark
          // text glow keeps it readable without boxing in the scene.
          <p
            className="mt-5 max-w-md animate-rise border-l-2 border-alpenglow pl-4 text-base leading-relaxed text-snow [text-shadow:0_0_12px_rgb(7_15_31),0_0_4px_rgb(7_15_31),0_1px_2px_rgb(7_15_31)] sm:mt-6 sm:text-lg"
            style={{ animationDelay: "100ms" }}
          >
            {briefing}
          </p>
        )}
      </div>
    </header>
  );
}
