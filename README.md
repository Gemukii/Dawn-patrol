# Dawn Patrol

Avalanche bulletin (Météo-France BERA) and multi-model mountain weather, at a glance, for the ski resort you are heading to this morning.

> Dawn Patrol is a decision-support tool. It does not replace the official avalanche bulletin or your own judgement in the field. The BERA applies outside marked and open pistes.

## Status

Early development. v1 covers Alpe d'Huez (Grandes Rousses massif) and Les 2 Alpes (Oisans massif).

## Data sources and licences

| Data | Source | Licence |
|------|--------|---------|
| Avalanche bulletin (BERA) | [Météo-France](https://meteofrance.com), DonneesPubliquesBRA API on the [Météo-France API portal](https://portail-api.meteofrance.fr). Requires an API key. | [Licence Ouverte 2.0](https://www.etalab.gouv.fr/licence-ouverte-open-licence/) (Etalab) |
| Weather forecasts | [Open-Meteo](https://open-meteo.com), comparing Météo-France AROME/ARPEGE, DWD ICON and ECMWF IFS side by side | [CC BY 4.0](https://open-meteo.com/en/licence). The free API is for **non-commercial use** only. |
| Fonts | Instrument Serif, Geist and Geist Mono, self-hosted at build time by `next/font` | [SIL Open Font License 1.1](https://openfontlicense.org) |

Dawn Patrol aggregates and processes this data (normalisation, model comparison, summaries). The site footer credits both sources as their licences require. The BERA text is shown in French, as published.

## Getting started

Requirements: Node.js 22 (see [`.nvmrc`](.nvmrc); 20.9 is the minimum).

```bash
npm install
cp .env.example .env.local   # then fill in METEOFRANCE_API_KEY
npm run dev
```

Open http://localhost:3000.

### Fixture mode

To work without network access or credentials, set `DAWN_PATROL_USE_FIXTURES=1` in `.env.local`. Data is then read from [`fixtures/`](fixtures) instead of the live APIs, and every page shows a "Sample data — not live conditions" banner. Optionally set `DAWN_PATROL_NOW` to an ISO 8601 instant so the sample data lines up with "now".

> **Warning:** fixture data is sample data, not real conditions. Never enable fixture mode in production.

## Scripts

| Command             | What it does                                          |
|---------------------|-------------------------------------------------------|
| `npm run dev`       | Start the dev server                                  |
| `npm run build`     | Production build                                      |
| `npm run start`     | Serve the production build                            |
| `npm run lint`      | Run ESLint                                            |
| `npm run typecheck` | Generate route types and run the TypeScript compiler  |
| `npm test`          | Run the unit tests (Vitest)                           |

## Adding a resort

All resort configuration lives in [`src/config/resorts.ts`](src/config/resorts.ts). Adding a resort is a single new entry: name, slug, base and top coordinates and altitudes, and the BERA massif ID. See [CONTRIBUTING.md](CONTRIBUTING.md).

## Project layout

```
src/
  app/           # routes (App Router), error and loading states
  components/    # UI components
  config/        # resort configuration
  lib/           # data fetching, parsing and shared types
fixtures/        # sample API responses for offline development
```

## Deployment

The app is built for [Vercel](https://vercel.com). All data fetching runs on the server, so the API key never reaches the browser.

- **Region**: functions run in `cdg1` (Paris), close to both data sources. This is set in [`vercel.json`](vercel.json).
- **Environment variables** (Project Settings → Environment Variables):
  - `METEOFRANCE_API_KEY`: add it as a **Sensitive** variable, for Production and Preview.
  - `DAWN_PATROL_USE_FIXTURES`: **never** set it in Production. It may be set to `1` for Preview deployments if you want them to run without the API key.
  - `DAWN_PATROL_NOW`: fixture mode only. Leave it unset in Production.
  - `CRON_SECRET`: optional, a long random string. It lets the daily cron in `vercel.json` refresh the BERA at 15:30 UTC, just after publication. Without it the bulletin still refreshes every hour.
- **CI**: GitHub Actions runs lint, typecheck, tests and a fixture-mode build on every push and pull request ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)).

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

Code: [MIT](LICENSE). Data and fonts keep their own licences (see above).
