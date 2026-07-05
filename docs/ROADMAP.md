# Vertrekplanner — Roadmap

Written after: scoring engine built + tested, one real data source wired
(OpenHolidaysAPI), three stubbed (Bison Fute, Google Routes, NDW), repo
scaffolded as a monorepo, nothing deployed anywhere yet.

## Honest status check first

What's actually solid: the scoring math is isolated, tested, and proven
framework-agnostic — that architectural bet was worth making early and
doesn't need revisiting.

What's not yet true, despite how far this has come: the model has never
been checked against a single real outcome. Every number in it — the
0.35/0.45/0.20 weight split, the hour curve shape, the thresholds for
"good/matig/vermijden" — is a reasonable-sounding guess, not a measured
fact. Everything below is sequenced so that gets fixed *before* more
infrastructure gets built on top of it.

---

## Step 1 — Backtest the model against real outcomes before writing more code

Why first: there's no point making the data sources more real if the
underlying weighting is wrong. This is a few hours of manual work, not a
build task, and it's the cheapest possible risk-reduction available
right now.

- Pick 8-10 known historical dates: past Bison Fute black days, a few
  confirmed-calm midweek dates, the 2021 France 1,096km jam day mentioned
  in the original research.
- Run them through the current model and check: does it rank the known-
  bad days as bad and the known-calm days as calm, in the right relative
  order?
- If it's obviously wrong (e.g. ranks a black day as "goed"), the weight
  split needs adjusting before Step 2, not after.

## Step 2 — Make the "which day" half fully real

This is `docs/IMPLEMENTATION_PLAN.md` phases 1-2, unchanged:
- Wire OpenHolidaysAPI for all 9 destination countries + subdivisions
  (German/Austrian states matter — a Bavarian school holiday and a Bremen
  one don't overlap).
- Wire the real Bison Fute dataset (data.gouv.fr), replacing the
  hardcoded French dates.
- Re-run the Step 1 backtest with real data flowing through. Confirm
  it's actually *better* than the dummy version — if it isn't, something
  in the integration is wrong, not just the weights.

## Step 3 — Fix the input model before touching any per-route API

Why this order: hour-level ETA prediction is meaningless against just a
country name. This has to happen before Step 4, not alongside it.

- Add a real origin field (Dutch departure city or postcode) and a real
  destination field (city/region, not just country).
- Add free geocoding (Nominatim/OSM is fine for this precision level —
  no need for a paid geocoder here).
- This also unlocks the route-specific chokepoints from the original
  brief (A7 Rhone corridor, Gotthard) instead of a generic per-country
  model.

## Step 4 — Build the hourly-curve source correctly (revised after ToS research)

**This step changed from the original plan.** Google Maps Platform's
terms prohibit caching/storing traffic content beyond short latency-only
caching, and explicitly forbid caching to reduce fees — which rules out
the "shared cache per route+date" cost-saving design from
`IMPLEMENTATION_PLAN.md`. Two consequences:

- **Use TomTom Traffic Stats / Historical Traffic Volumes as the primary
  source for the reusable hour-curve.** It's a product explicitly
  licensed for exactly this: querying a route/area once, getting back
  statistical speed/duration profiles, and reusing them. This is the
  right long-term source for "what does Tuesday at 14:00 usually look
  like on this route."
- **Reserve Google Routes API (if used at all) for live, uncached
  lookups close to actual departure** — the one thing it's good for that
  TomTom's historical product isn't (genuine live conditions), used
  without persisting the result.
- Before writing any code here: get a TomTom Traffic Stats trial, pull
  one real route (e.g. Amsterdam → Antibes) for a past summer week, and
  check the shape actually resembles the generic `DEFAULT_HOUR_CURVE.`
  If it doesn't, that curve needs to be rebuilt from this real shape
  before it's trustworthy — this is a data validation task, not just an
  integration task.
- NDW stays as a free supplementary source specifically for the NL-side
  leg (Randstad exit is often the real bottleneck for a Dutch departure).

## Step 5 — Ship something deployed, monitored, and rate-limited

Nothing built so far runs anywhere but a local machine. This has to
happen before real users touch it, and before Step 4 goes live with a
paid API behind it.

- Hosting: frontend on Vercel/Netlify, backend on Railway/Render/Fly.io
  — pick one, don't over-think it at this stage.
- Replace the in-memory `Map` cache with something that survives a
  restart and works across multiple server instances (Redis is the
  standard choice).
- Rate-limit the public endpoints. This matters more than usual here
  because the backend proxies paid, per-call APIs — an unrated endpoint
  is a way for a bug or a bot to generate a surprise bill.
- Add basic error tracking (Sentry or equivalent) before any paid API
  goes live, not after the first unexplained cost spike.
- Move API keys into the hosting provider's secret manager, never into a
  committed file.
- Set a hard monthly budget alert on the Google/TomTom accounts as a
  backstop, independent of the rate limiter.

## Step 6 — Build the feedback loop (design the data model now, ship the feature later)

Why now and not later: retrofitting "did we get this right" tracking
after users already exist is much harder than designing the schema
before they do.

- A lightweight post-trip prompt: "was this day/time actually as
  predicted?" — good/bad/no-opinion is enough to start.
- This is the first feature that needs a real persistent database, not
  just a cache — worth choosing that (Postgres is the boring safe
  choice) at the same time as Step 5's infrastructure work, even if the
  feedback UI itself ships later.
- Over time, this accumulated feedback is the actual asset that lets the
  weight split from Step 1 stop being an educated guess and become a
  measured, continuously-recalibrated model.

## Step 7 — Product depth

Only after Steps 1-6 are real, not before:
- Return-trip modeling. The current model only scores departure — but
  the chassé-croisé phenomenon means the return date matters just as
  much, and right now it's invisible.
- Multi-day / multi-stop trips.
- "Forecast changed since you last checked" notifications.

## Step 8 — Mobile app

This was always the stated destination, and the architecture decision
made early (Step 0, already done) makes this cheap now: because
`packages/scoring-engine` has zero framework dependencies — enforced by
its own test suite — this step is a new `apps/mobile` (Expo/React
Native) UI calling the same package and the same backend, not a rewrite.
Don't start this before Steps 1-6; a mobile port of an unvalidated model
just ships the same guesswork to more people, faster.

## Step 9 — Legal/compliance check before any public launch

Do this before Step 5's public deployment, not after:
- Google Maps Platform ToS — the caching restriction above is already
  factored into Step 4's design, but review the full attribution
  requirements too (Google branding must stay visible wherever its data
  is shown).
- Bison Fute / data.gouv.fr "opendata.fr" license — check redistribution
  terms if scores derived from it are shown to end users.
- GDPR — the moment Step 6 starts storing feedback (and any location
  data from Step 3's geocoding), that's personal data under EU law and
  needs a privacy policy and a lawful basis, even for an MVP.

## Step 10 — Scale and monetization

Only worth thinking about once real usage exists: TomTom/Google costs
scale with usage, so a free unlimited product has a ceiling. Options to
evaluate then, not now: a simple free-tier-plus-donations model, a small
one-time or subscription fee, or capping free lookups per month.

---

## What this sequencing deliberately avoids

Building the mobile app, the notification system, or the monetization
layer before Step 1's backtest would mean polishing and scaling
something nobody has checked is actually accurate. The order above
optimizes for finding out as early as possible whether the core idea
works, before investing in anything that makes it more expensive to
change.
