# Implementation plan — replacing dummy data with real APIs

Four sources, two free-and-easy, one free-but-fiddly, one real-but-paid.
Ordered by effort-to-value ratio: do the cheap high-value ones first.

## Phase 1 — School holidays via OpenHolidaysAPI (free, no key)

**Replaces:** `dummyProviders.NL_REGIONS` and the destination-country
`summerStart`/`summerEnd` fields.

**Status:** already implemented in `apps/server/src/providers/openHolidays.js`.

**Remaining work:**
- Map our 9 destination country keys (`frankrijk`, `duitsland`, ...) to
  ISO codes (`FR`, `DE`, ...) and, where relevant, subdivision codes
  (Germany and Austria have per-state school holidays — a Bavarian
  departure day looks very different from a Bremen one). Build a small
  lookup table.
- Dutch regions (Noord/Midden/Zuid) come from the same API using
  `countryIsoCode=NL` — confirm it exposes the 3-region split, otherwise
  keep sourcing NL dates from Rijksoverheid open data directly.
- Cache aggressively — holiday calendars for a season don't change once
  published. A 24h TTL is already wired into the server; holidays could
  safely be 7 days.

**Effort:** ~half a day. This is the easiest real win available.

## Phase 2 — Bison Fute traffic calendar (free, no key, but fiddly)

**Replaces:** the hardcoded French `peakDays` object.

**Status:** stub in `apps/server/src/providers/bisonFute.js`.

**Remaining work:**
- The dataset on data.gouv.fr is published as a dated file resource
  (CSV/XLS), not a stable REST URL — the resource ID changes each year
  when the new calendar drops (typically March). Query the dataset's own
  API (`/api/1/datasets/prevision-de-trafic-de-bison-fute/`) at startup
  (or via a scheduled job) to find the current year's resource URL, then
  fetch and parse it.
- The file encodes zones (1=Île-de-France ... 6=Arc méditerranéen) and
  aller/retour direction separately — decide whether to model per-zone
  severity or collapse to a single national worst-case per day (simpler,
  probably fine for v1).
- This only covers France. Germany/Austria/Italy/etc. don't have an
  equivalent public dataset as far as I've found — those countries stay
  on the placeholder model until/unless a paid source (TomTom Traffic
  Stats) is added for them specifically.

**Effort:** ~1 day, mostly the CSV parsing and the annual-resource-lookup
logic.

## Phase 3 — Hourly ETA curve: TomTom Traffic Stats first, Google Routes only for uncached live lookups

**CORRECTED (see docs/ROADMAP.md Step 4):** the original version of this
phase proposed caching Google Routes API results by route+date to control
cost. That violates Google Maps Platform's Terms of Service — caching or
storing traffic content beyond short latency-only caching is explicitly
prohibited, including caching specifically to reduce fees. Do not build
that. Revised approach below.

**Replaces:** `DEFAULT_HOUR_CURVE`, the single generic intraday shape
currently used for every day and every route.

**Primary source: TomTom Traffic Stats / Historical Traffic Volumes.**
This product is explicitly licensed for statistical reuse — query a
route once, get back a durable speed/duration profile, cache and reuse
it freely. This is what should actually build the per-route hour curve.

- **Validate before integrating.** Pull one real route (e.g. Amsterdam →
  Antibes) for a past summer week via the TomTom MOVE trial portal and
  compare its shape to `DEFAULT_HOUR_CURVE`. If the real shape differs
  meaningfully, rebuild the default curve from it before wiring up the
  API — the curve itself is a data question, not just a plumbing one.
- Requires a TomTom account/trial; Route Analysis returns route-based and
  segment-based statistics in JSON.

**Secondary source: Google Routes API for live, uncached lookups only.**
Useful for last-mile accuracy close to actual departure (genuine live
conditions TomTom's historical product won't have), but every call must
be used immediately and not persisted — no route+date caching, no
building a derived dataset from repeated calls.

**Still needed regardless of which API:**
- **Origin/destination resolution.** The current UI only takes a country
  name. This phase needs an actual origin (ask for a Dutch city/postcode)
  and a destination (city, not just country) to compute a real route.
  That's a UI change, not just a backend one.
- **Geocoding.** Turning "Amsterdam" / "Côte d'Azur" into lat/lng needs a
  geocoder. Use a free geocoder (Nominatim/OSM) for this — good enough
  precision for city-level input, and avoids yet another billed API.

**Effort:** ~3-4 days: TomTom validation + integration, UI changes for
real origin/destination input, and (if used) the careful no-persistence
handling for Google Routes.

## Phase 4 — NDW historical speeds (free, no key) — optional cross-check

**Replaces/supplements:** phase 3, specifically for the NL-side leg of
the route (border crossings on the A2/A16/A67/A12 etc.).

**Status:** stub in `apps/server/src/providers/ndw.js`.

**Why bother if Google Routes already covers the whole route:** NDW is
free and Google Routes is not. If cost becomes a concern, NDW can cover
the Dutch domestic leg (often the worst bottleneck for a Dutch departure
anyway — the exit out of the Randstad) essentially for free, and Google
Routes/TomTom can be reserved for the foreign leg where NDW has no data.

**Effort:** ~1 day, mostly learning the Dexter historical data service's
query format (docs.ndw.nu).

## Suggested order

1. Phase 1 (OpenHolidaysAPI) — do this first, it's free and already coded.
2. Phase 2 (Bison Fute) — free, makes the "which day" half fully real for
   the most common destination.
3. Decide, based on budget, whether Phase 3 (Google Routes) is worth it
   before or after adding a real origin-city input to the UI — the two
   are coupled.
4. Phase 4 (NDW) as a cost-saving layer once Phase 3 is live and you can
   see actual API spend.
