# Dawn Patrol — Avalanche bulletin (BERA) + mountain weather aggregator

> *Dawn patrol* is skier slang for heading out at first light, before everyone else. That is exactly when this site gets opened: first thing in the morning, before deciding where and how to ride.
> This file is the project kick-off brief. Keep it at the repo root.

## The project in one sentence

A website you open in the morning, or during the week, to see at a glance **what conditions are waiting at your ski resort**: avalanche danger (Météo-France BERA), fresh snow, freezing level, wind and sun. It should have a strong, distinctive visual identity.

## Who it is for

- Skiers who ride mostly on-piste but want to go off-piste safely, and ski tourers.
- People who find general-public forecasts too vague and end up juggling several sites: the local resort bulletin, ski-weather sites, forum-style forecast sites. Dawn Patrol brings it all together in one place.
- Usage pattern: a few seconds, mobile first.
- The repo is **public and open source**, so code, docs and comments are written in **English only**.

## Resorts covered (v1)

| Resort         | BERA massif (check against the API annex) | Altitudes to track (base / top) |
|----------------|-------------------------------------------|---------------------------------|
| Alpe d'Huez    | Grandes Rousses                           | ~1,860 m / ~3,330 m             |
| Les 2 Alpes    | Oisans                                    | ~1,650 m / ~3,600 m             |

Both resorts are in the Oisans area, in two neighbouring BERA massifs, which makes side-by-side comparison easy.

Later: Val d'Isère (Haute-Tarentaise), Serre Chevalier (Briançonnais), then more.

All resort config (name, slug, coordinates, altitudes, massif ID) lives in a single file, `src/config/resorts.ts`, so that adding a resort is a one-entry change.

## Data sources

### 1. Avalanche bulletin (BERA): Météo-France
- **DonneesPubliquesBRA** API on the Météo-France API portal (https://portail-api.meteofrance.fr). An account and authentication are required.
- Format: **one XML file per massif**. It includes the danger level (1–5), danger by altitude, exposed aspects, avalanche situation, snow quality and snow depths. The technical spec documents the tags, and its annex lists the massif IDs.
- Published daily around **4 pm (Europe/Paris)**, from early November to early June.
- The bulletin applies **outside marked and open pistes**. The site must say so.
- Bulletin text is in **French**. Display it as-is, under a clear "Original bulletin (French)" label, and put the structured data (levels, aspects, altitudes) in English UI. Machine translation of the text is out of scope for v1.
- Out of season, or when a bulletin is missing: show a clear "No bulletin available" state. Never crash.

### 2. Weather: Open-Meteo
- `https://api.open-meteo.com/v1/forecast`, free for non-commercial use, no API key.
- Useful variables: `snowfall`, `snow_depth`, `freezing_level_height`, `temperature_2m`, `wind_speed_10m`, `wind_gusts_10m`, `cloud_cover`, `sunshine_duration`, `weather_code`.
- Use the `elevation` parameter to get forecasts at **both the base and the top** of each resort.
- **Compare several models** (Météo-France AROME/ARPEGE, DWD ICON, ECMWF) and show where they agree or disagree. This is the core added value over general-public forecasts.
- Credit Open-Meteo in the footer (CC BY 4.0) and credit Météo-France as the source of the BERA.

## Features

### v1 (MVP)
1. **"This morning" home page**: one card per resort showing today's BERA level as a large coloured number, fresh snow over 24 h and 72 h, freezing level, wind at the top, and a small sky icon.
2. **Resort page**: the BERA in detail (aspect rose, danger by altitude, summary, original French text), plus an hourly forecast for the next 3 days at base and top.
3. **Week view**: the 7-day trend (snow totals, freezing level, good-weather windows) to help pick the best day.
4. **Timestamps everywhere**: "Bulletin issued on…", "Forecast updated at…".

### v2 (later)
- **Discord bot** that posts a summary when the new BERA is out (around 4:15 pm) and alerts on heavy snowfall or danger ≥ 4. Two options: a Vercel cron calling a Discord webhook, or a bot self-hosted on a VPS.
- Highlight model disagreement ("models disagree about Saturday").
- More resorts.
- UI localisation (French as a second language).

## Tech stack

- **Next.js (App Router) + TypeScript**, deployed on **Vercel**.
- All data fetching is **server-side only** (Route Handlers / Server Components). The Météo-France credentials must never reach the browser.
- **Caching / ISR**:
  - BERA: revalidate roughly every hour, with a forced revalidation shortly after 4 pm.
  - Open-Meteo: revalidate every 1–3 hours.
- XML parsing with `fast-xml-parser`. All data is normalised into clean TypeScript types (`src/lib/types.ts`) before it reaches the UI.
- Styling: Tailwind CSS or CSS Modules, as long as the design system stays consistent.
- Motion should be light and purposeful (cards appearing, transitions) and never hurt readability.

### Environment variables
```
METEOFRANCE_API_KEY=   # Météo-France API portal credentials
```
- Local: `.env.local`. It is listed in `.gitignore` and must **never be committed**. This repo is public.
- Production: set it in Vercel under Project Settings → Environment Variables.
- Ship a `.env.example` with empty values.

### Naming
- Repo / package name: `dawn-patrol`.
- Display name: **Dawn Patrol**.

### Target structure
```
src/
  app/
    page.tsx                # "this morning" home
    resort/[slug]/page.tsx  # resort detail
    week/page.tsx           # 7-day view
    api/...                 # route handlers if needed
  components/
  config/resorts.ts
  lib/
    bera.ts                 # fetch + parse BERA XML
    weather.ts              # multi-model Open-Meteo fetch
    types.ts
fixtures/                   # sample BERA XML + Open-Meteo responses
```

## Visual direction

This is central: the site must have **a strong visual identity that does not look AI-generated**.

- Use the **`web-design-dna`** skill if it is available in the session.
- Mood: the name sets the tone. Think first light on the peaks: the blue hour shifting to golden alpenglow, snow/rock contrast, bold typography for numbers. The danger level and the snow centimetres must be readable from a distance.
- Avalanche danger colours follow the **European avalanche danger scale** (1 green, 2 yellow, 3 orange, 4 red, 5 red/black). Do not reinvent this code: every skier already knows it.
- Mobile first. Dark mode welcome, since people check early in the morning.
- No generic grey-card dashboard, no purple gradients, no emoji used as icons.
- Check rendering with desktop and mobile screenshots before calling a page done.
- Accessibility: never rely on colour alone. Always show the danger number next to its colour.

## Rules for Claude Code

- **No Git operations.** The maintainer handles branches, commits and pushes. Claude Code writes and edits files and runs dev/build commands, but never runs `git add`, `git commit` or `git push`, and never creates branches.
- Work in small, verifiable steps, and propose a stopping point where a commit makes sense.
- Never invent data. If a source is unavailable, show a proper error state. Use the files in `fixtures/` to develop without credentials.
- Always show the date and time of the data on screen.
- State clearly on the site that Dawn Patrol is a decision-support tool. It does not replace the official bulletin or judgement in the field.
- No secrets, personal data or credentials anywhere in the repo, including fixtures and comments.

## Suggested kick-off plan

1. Scaffold Next.js + TypeScript, Tailwind and ESLint, plus `.env.example`, `.gitignore`, `README.md` and `LICENSE` (MIT suggested).
2. Create `config/resorts.ts` and the types.
3. Wire up Open-Meteo (the simplest source, no key needed) and display raw data for one resort.
4. Add the BERA fixtures and the XML parser, then switch to the real API once credentials are ready.
5. Build the "this morning" home page: design system first, then the cards.
6. Resort page, then week view.
7. Caching/revalidation, error handling, empty out-of-season states.
8. Local production build (`npm run build`). The maintainer then pushes to GitHub and imports the repo into Vercel.

## Deployment (done by the maintainer)

1. Create the public GitHub repo, commit and push.
2. On Vercel: **Add New → Project → import the repo**. Next.js is detected automatically.
3. Add `METEOFRANCE_API_KEY` to the Vercel environment variables.
4. Every push to `main` redeploys production, and every other branch gets a preview URL.

## Framework notes

This project runs Next.js 16 with Cache Components enabled (`"use cache"`, `cacheLife`, `cacheTag`). Read the bundled docs in `node_modules/next/dist/docs/` (see also `AGENTS.md`) before writing framework code.

