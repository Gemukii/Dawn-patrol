import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Page not found",
};

export default function NotFound() {
  return (
    <div className="flex flex-1 flex-col">
      <header className="bg-shadow px-6 py-6 text-snow sm:px-10">
        <Link href="/" className="font-serif text-2xl">
          Dawn Patrol
        </Link>
      </header>

      <main className="flex-1 bg-paper px-6 py-16 text-ink sm:px-10">
        <div className="mx-auto max-w-2xl space-y-6">
          <p className="font-mono text-xs tracking-widest text-ember-ink uppercase">404</p>
          <h1 className="font-serif text-4xl leading-tight sm:text-5xl">
            Off the map.
          </h1>
          <p className="text-base text-ink-soft">
            This page does not exist. The resort may not be covered yet, or the link is out of
            date.
          </p>
          <p className="pt-2">
            <Link
              href="/"
              className="inline-block rounded-full bg-ink px-6 py-3 text-sm font-medium text-paper transition-colors hover:bg-shadow focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember-ink"
            >
              Back to this morning&apos;s conditions
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
