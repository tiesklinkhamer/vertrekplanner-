# @vertrekplanner/scoring-engine

Pure scoring logic for "which day and hour should I leave." Zero
framework dependencies — no React, no DOM, no build step required. Runs
identically under plain Node, a Vite web app, or (later) React Native.

This isn't just a design intention — `test/no-framework-deps.test.js`
fails the build if anything framework-shaped sneaks into `src/`, and
`dependencies` in package.json is enforced empty by the same test.

## Public API

```js
import { scoreDay, scoreDateRange, listCountries } from "@vertrekplanner/scoring-engine";

scoreDay(dateObj, countryKey)
// -> { date, score, hour, hourlyScores[24], reasons, tone, label, dataQuality }

scoreDateRange(startDate, endDate, countryKey)
// -> same shape as above, one per day, sorted best-first

listCountries()
// -> [{ key: "frankrijk", label: "Frankrijk" }, ...]
```

`packages/scoring-engine/src/model.js` exports the lower-level pure
functions (`dayPressure`, `hourScore`, `bestHour`, `classify`) if you
need to compose your own pipeline instead of using `scoreDay` directly —
useful once real per-route hour curves replace `DEFAULT_HOUR_CURVE` (see
`docs/IMPLEMENTATION_PLAN.md` in the repo root).

## Data sources today vs. later

Right now `src/dummyProviders.js` supplies the pressure numbers. Nothing
in `model.js` or `index.js` knows or cares that this data is fake — the
moment `apps/server` exposes real endpoints, only the import at the top
of `index.js` changes. See `docs/PROVIDER_CONTRACTS.md` for the exact
shape any replacement provider must return.

## Test

```bash
npm test
```
