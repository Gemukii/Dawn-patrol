const link = "text-ink underline decoration-ember-ink/60 underline-offset-4 hover:decoration-ember-ink";

export function SiteFooter() {
  return (
    <footer className="mx-auto w-full max-w-6xl px-6 pt-10 pb-14 sm:px-10">
      <div className="grid gap-8 border-t border-ink pt-10 text-sm leading-relaxed text-ink-soft sm:grid-cols-[1.4fr_1fr]">
        <div className="space-y-4">
          <p className="max-w-xl font-serif text-2xl leading-snug text-ink">
            Dawn Patrol helps you decide. It does not replace the official avalanche bulletin, or
            your own judgement in the field.
          </p>
          <p className="max-w-xl">
            The avalanche bulletin (BERA) applies outside marked and open pistes.
          </p>
        </div>

        <div className="space-y-3">
          <p>
            Avalanche bulletin:{" "}
            <a className={link} href="https://meteofrance.com">
              Météo-France
            </a>{" "}
            (BERA),{" "}
            <a className={link} href="https://www.etalab.gouv.fr/licence-ouverte-open-licence/">
              Licence Ouverte 2.0
            </a>
            .
          </p>
          <p>
            Weather data by{" "}
            <a className={link} href="https://open-meteo.com">
              Open-Meteo
            </a>
            ,{" "}
            <a className={link} href="https://open-meteo.com/en/licence">
              CC BY 4.0
            </a>
            ; data aggregated and processed by Dawn Patrol.
          </p>
          <p>Weather models: Météo-France AROME and ARPEGE, DWD ICON, ECMWF IFS.</p>
        </div>
      </div>
    </footer>
  );
}
