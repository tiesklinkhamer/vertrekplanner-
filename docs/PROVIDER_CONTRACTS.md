# Provider contracts

Any data provider — dummy or real — must return these exact shapes so
`packages/scoring-engine` never has to change when a provider is swapped.

## `getNLPressure(dateObj) -> { pressure: number, activeRegions: number }`
- `pressure`: 0-1, how much Dutch outbound holiday traffic pressure exists
  on this date.
- `activeRegions`: 0-3, how many of Noord/Midden/Zuid are on school
  holiday that date. Used only for the human-readable reason string.

## `getDestPressure(dateObj, countryKey) -> { pressure, peakLevel, label, quality }`
- `pressure`: 0-1, destination-country traffic pressure on this date.
- `peakLevel`: `"groen" | "oranje" | "rood" | "zwart" | null` — matches
  the Bison Fute vocabulary since that's the richest source; other
  countries should map onto the same 4-point scale for consistency.
- `label`: display name of the country, e.g. `"Frankrijk"`.
- `quality`: `"live" | "model"` — surfaced in the UI so users know
  whether they're looking at real data or a placeholder. Never silently
  upgrade this to `"live"` without an actual live source behind it.

## `getHourlyEtaCurve({ originLat, originLng, destLat, destLng, date }) -> Array<{ hour, durationInTraffic, staticDuration }>`
- One entry per hour (0-23), local time at origin.
- `durationInTraffic` / `staticDuration`: ISO 8601 duration strings (e.g.
  `"5400s"`) as returned by Google Routes API — normalise to seconds
  before use.
- Consumers turn this into a 0-1 pressure curve via:
  `pressure(hour) = (durationInTraffic[hour] - min(staticDuration)) / (max(durationInTraffic) - min(staticDuration))`
  or similar — exact normalisation is a scoring-engine concern, not the
  provider's.

## `getNdwHistoricalSpeeds({ locationId, date }) -> Array<{ hour, avgSpeedKmh, intensity }>`
- Same per-hour shape as the ETA curve, but for a single NDW measurement
  point rather than a full route. Combine multiple points along a
  corridor (e.g. every measurement point on the A2 between Amsterdam and
  the Belgian border) to approximate a route-level curve for the NL leg.

## General rules for any new provider
- Never throw on missing data for a single day — return `pressure: 0` (or
  the lowest-confidence value) and let the caller decide how to surface
  "no data available," rather than crashing the whole date-range scan.
- Always populate `quality`/equivalent confidence field. The UI must be
  able to tell the user when it's guessing.
- Cache at the server layer (`apps/server/src/index.js`), not inside the
  provider — keeps providers simple and testable.
