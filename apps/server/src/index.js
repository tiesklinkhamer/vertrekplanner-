import express from "express";
import dotenv from "dotenv";
import { getSchoolHolidays } from "./providers/openHolidays.js";
import { getBisonFuteCalendar } from "./providers/bisonFute.js";
import { getHourlyEtaCurve } from "./providers/googleRoutes.js";
import { getNdwHistoricalSpeeds } from "./providers/ndw.js";

dotenv.config();
const app = express();
const PORT = process.env.PORT || 3001;

// Simple in-memory cache — replace with Redis if this goes to production.
// External calendars change rarely; ETA curves change per route/date, so
// cache those with a shorter TTL. See docs/IMPLEMENTATION_PLAN.md.
const cache = new Map();
const TTL = (process.env.CACHE_TTL_SECONDS || 3600) * 1000;
async function cached(key, fn) {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL) return hit.value;
  const value = await fn();
  cache.set(key, { value, at: Date.now() });
  return value;
}

app.get("/api/holidays", async (req, res) => {
  const { countryIsoCode, subdivisionCode, validFrom, validTo } = req.query;
  try {
    const data = await cached(`hol:${countryIsoCode}:${subdivisionCode}:${validFrom}:${validTo}`, () =>
      getSchoolHolidays({ countryIsoCode, subdivisionCode, validFrom, validTo })
    );
    res.json(data);
  } catch (e) {
    res.status(502).json({ error: "holidays_provider_failed", detail: String(e) });
  }
});

app.get("/api/bison-fute", async (req, res) => {
  const { year } = req.query;
  try {
    const data = await cached(`bf:${year}`, () => getBisonFuteCalendar({ year }));
    res.json(data);
  } catch (e) {
    res.status(502).json({ error: "bison_fute_provider_failed", detail: String(e) });
  }
});

app.get("/api/eta-curve", async (req, res) => {
  const { originLat, originLng, destLat, destLng, date } = req.query;
  try {
    const data = await cached(`eta:${originLat},${originLng}->${destLat},${destLng}:${date}`, () =>
      getHourlyEtaCurve({ originLat, originLng, destLat, destLng, date })
    );
    res.json(data);
  } catch (e) {
    res.status(502).json({ error: "eta_provider_failed", detail: String(e) });
  }
});

app.get("/api/ndw-speeds", async (req, res) => {
  const { locationId, date } = req.query;
  try {
    const data = await cached(`ndw:${locationId}:${date}`, () => getNdwHistoricalSpeeds({ locationId, date }));
    res.json(data);
  } catch (e) {
    res.status(502).json({ error: "ndw_provider_failed", detail: String(e) });
  }
});

app.listen(PORT, () => console.log(`vertrekplanner server on :${PORT}`));
