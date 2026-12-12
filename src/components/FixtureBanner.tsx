/**
 * Shown on every page when the app reads sample data from fixtures/ instead of
 * the live APIs. Fixture mode must never be enabled in production; this bar
 * makes it impossible to mistake sample data for real conditions.
 */
export function FixtureBanner() {
  if (process.env.DAWN_PATROL_USE_FIXTURES !== "1") return null;

  return (
    <div
      role="note"
      className="bg-alpenglow px-6 py-2 text-center text-sm font-medium text-ink sm:px-10"
    >
      <strong className="font-semibold">Sample data — not live conditions.</strong>{" "}
      This build reads fixtures, not the Météo-France and Open-Meteo APIs.
    </div>
  );
}
