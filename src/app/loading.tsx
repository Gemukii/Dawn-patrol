/** Instant skeleton while the conditions stream in: dawn band, then paper. */
export default function Loading() {
  return (
    <div role="status" aria-live="polite" className="flex flex-1 flex-col">
      <span className="sr-only">Loading this morning&apos;s conditions…</span>

      <div aria-hidden className="bg-shadow px-6 pt-10 pb-16 sm:px-10">
        <div className="mx-auto w-full max-w-6xl space-y-5 motion-safe:animate-pulse">
          <div className="h-3 w-32 rounded-full bg-snow/15" />
          <div className="h-12 w-3/4 max-w-xl rounded-md bg-snow/15" />
          <div className="h-4 w-1/2 max-w-md rounded-full bg-snow/10" />
        </div>
      </div>

      <div aria-hidden className="flex-1 bg-paper">
        <div className="mx-auto grid w-full max-w-6xl divide-y divide-rule-light lg:grid-cols-2 lg:divide-x lg:divide-y-0">
          {[0, 1].map((i) => (
            <div key={i} className="space-y-6 px-6 py-10 motion-safe:animate-pulse sm:px-10">
              <div className="h-8 w-48 rounded-md bg-rule-light" />
              <div className="flex items-end gap-6">
                <div className="h-24 w-20 rounded-md bg-rule-light" />
                <div className="flex-1 space-y-3">
                  <div className="h-3 w-full rounded-full bg-rule-light" />
                  <div className="h-3 w-5/6 rounded-full bg-rule-light" />
                  <div className="h-3 w-2/3 rounded-full bg-rule-light" />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div className="h-14 rounded-md bg-rule-light" />
                <div className="h-14 rounded-md bg-rule-light" />
                <div className="h-14 rounded-md bg-rule-light" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
