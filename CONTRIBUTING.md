# Contributing to Dawn Patrol

Thanks for helping. Dawn Patrol is a small project, so the rules are short.

## Setup

Use Node.js 22 (`nvm use` reads [`.nvmrc`](.nvmrc)).

```bash
npm install
cp .env.example .env.local
npm run dev
```

## Fixture mode

You do not need a Météo-France API key to work on the site. Set `DAWN_PATROL_USE_FIXTURES=1` in `.env.local` and the app reads sample data from [`fixtures/`](fixtures) instead of the live APIs. Pages then show a "Sample data" banner. `DAWN_PATROL_NOW` (an ISO 8601 instant) optionally pins "now" so the sample data lines up with the clock.

Fixtures must contain only public API data: no keys, tokens or personal data.

## Adding a resort

All resort configuration lives in [`src/config/resorts.ts`](src/config/resorts.ts). Add one entry with the resort name, slug, base and top coordinates and altitudes, and the BERA massif ID (check it against the Météo-France API annex). If you can, add matching Open-Meteo fixtures in `fixtures/` so the resort also works in fixture mode.

## Before opening a pull request

```bash
npm run lint
npm run typecheck
npm test
```

CI runs the same checks plus a production build in fixture mode.

## Ground rules

- **English only** in code, comments, docs and UI text. The original French BERA text is the one exception: it is displayed as published.
- **No secrets.** Never commit `.env.local`, API keys, tokens or personal data, including in fixtures, tests and comments. The repo is public.
- **Never invent data.** If a source is unavailable, show a clear error or empty state.
- Keep the decision-support disclaimer and the data-source attributions visible.
