"use client"; // Error boundaries must be Client Components

import Link from "next/link";
import { useEffect } from "react";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const digest =
    error instanceof Error && "digest" in error && typeof error.digest === "string"
      ? error.digest
      : null;

  return (
    <div className="flex flex-1 flex-col">
      <header className="bg-shadow px-6 py-6 text-snow sm:px-10">
        <Link href="/" className="font-serif text-2xl">
          Dawn Patrol
        </Link>
      </header>

      <main className="flex-1 bg-paper px-6 py-16 text-ink sm:px-10">
        <div className="mx-auto max-w-2xl space-y-6">
          <p className="font-mono text-xs tracking-widest text-ember-ink uppercase">
            Something went wrong
          </p>
          <h1 className="font-serif text-4xl leading-tight sm:text-5xl">
            The conditions could not be loaded.
          </h1>
          <p className="text-base text-ink-soft">
            A data source may be slow or briefly unavailable. Try again in a moment. If it keeps
            failing, check the official Météo-France avalanche bulletin directly.
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-2">
            <button
              type="button"
              onClick={() => retry()}
              className="rounded-full bg-ink px-6 py-3 text-sm font-medium text-paper transition-colors hover:bg-shadow focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember-ink"
            >
              Try again
            </button>
            <a
              href="https://meteofrance.com"
              className="text-sm text-ink underline decoration-ember-ink/60 underline-offset-4"
            >
              Météo-France
            </a>
          </div>

          {digest ? (
            <p className="font-mono text-xs text-ink-soft">Reference: {digest}</p>
          ) : null}

          <p className="border-t border-rule-light pt-6 text-sm text-ink-soft">
            Dawn Patrol is a decision-support tool. It does not replace the official avalanche
            bulletin, or your own judgement in the field.
          </p>
        </div>
      </main>
    </div>
  );
}
