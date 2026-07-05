# Vertrekplanner

Predicts the best day *and hour* for Dutch travellers to leave for a car
holiday, based on Dutch regional school holidays, the destination
country's traffic-forecast calendar, and time-of-day congestion patterns.

## Structure (npm workspaces monorepo)

```
packages/scoring-engine/   pure scoring logic, zero UI deps — reused by web + future mobile app
apps/web/                  React (Vite) frontend
apps/server/               Express backend — proxies external APIs, holds secret keys, caches
docs/                      implementation plan + provider contracts
```

## Why a separate scoring-engine package

The math (day pressure, hour curve, best-hour selection) never needs to
know where its numbers came from. Today those numbers come from
`packages/scoring-engine/src/dummyProviders.js`. As real APIs get wired
into `apps/server/src/providers/`, only the *server* changes — the
scoring math and the UI don't. This also means the same package can be
dropped into a React Native app later without changes.

## Getting started

```bash
npm install
cp .env.example .env   # fill in GOOGLE_ROUTES_API_KEY when you have one
npm run dev:server      # http://localhost:3001
npm run dev:web         # http://localhost:5173
```

## Status

- **Frontend**: working MVP, dummy/model data.
- **OpenHolidaysAPI** (school holidays, 35+ countries): real, implemented in `apps/server/src/providers/openHolidays.js`.
- **Bison Fute** (French traffic calendar): stub, TODO noted in `bisonFute.js`.
- **Google Routes API** (hourly ETA predictions): stub, TODO noted in `googleRoutes.js`, needs a paid key.
- **NDW** (Dutch historical traffic): stub, TODO noted in `ndw.js`.

See `docs/IMPLEMENTATION_PLAN.md` for the phased rollout plan.
