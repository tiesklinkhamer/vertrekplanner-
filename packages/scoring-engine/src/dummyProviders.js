/**
 * DUMMY DATA — this whole file gets deleted once apps/server's real
 * providers (OpenHolidaysAPI, Bison Fute, NDW, Google Routes) are wired
 * in. Every function here matches the exact shape described in
 * docs/PROVIDER_CONTRACTS.md, so swapping is a one-line import change
 * in index.js, not a rewrite of the scoring logic.
 */

export const NL_REGIONS = [
  { name: "Noord", start: "2026-07-04", end: "2026-08-16" },
  { name: "Midden", start: "2026-07-18", end: "2026-08-30" },
  { name: "Zuid", start: "2026-07-11", end: "2026-08-23" },
];

const LEVEL_WEIGHT = { groen: 0.1, oranje: 0.6, rood: 0.8, zwart: 1.0 };

const COUNTRY_DATA = {
  frankrijk: {
    label: "Frankrijk", quality: "live",
    summerStart: "2026-07-01", summerEnd: "2026-08-31",
    peakDays: { "2026-07-04": "oranje", "2026-07-25": "rood", "2026-08-01": "zwart", "2026-08-15": "rood", "2026-08-29": "oranje" },
  },
  duitsland: { label: "Duitsland", quality: "model", summerStart: "2026-07-01", summerEnd: "2026-08-31", peakDays: { "2026-07-04": "oranje", "2026-07-25": "rood", "2026-08-08": "rood" } },
  belgie: { label: "België", quality: "model", summerStart: "2026-07-01", summerEnd: "2026-08-31", peakDays: { "2026-07-04": "oranje", "2026-07-18": "oranje" } },
  oostenrijk: { label: "Oostenrijk", quality: "model", summerStart: "2026-07-04", summerEnd: "2026-09-06", peakDays: { "2026-07-11": "oranje", "2026-08-01": "rood", "2026-08-15": "oranje" } },
  zwitserland: { label: "Zwitserland", quality: "model", summerStart: "2026-07-04", summerEnd: "2026-08-16", peakDays: { "2026-07-04": "rood", "2026-08-01": "rood" } },
  italie: { label: "Italië", quality: "model", summerStart: "2026-06-13", summerEnd: "2026-09-13", peakDays: { "2026-08-01": "zwart", "2026-08-08": "rood", "2026-08-15": "zwart" } },
  spanje: { label: "Spanje", quality: "model", summerStart: "2026-06-20", summerEnd: "2026-09-06", peakDays: { "2026-08-01": "rood", "2026-08-15": "oranje" } },
  kroatie: { label: "Kroatië", quality: "model", summerStart: "2026-06-13", summerEnd: "2026-09-06", peakDays: { "2026-07-25": "oranje", "2026-08-01": "rood", "2026-08-08": "rood" } },
  portugal: { label: "Portugal", quality: "model", summerStart: "2026-06-13", summerEnd: "2026-09-13", peakDays: { "2026-08-01": "oranje", "2026-08-15": "oranje" } },
};

const FALLBACK = { label: "Algemeen Europees model", quality: "model", summerStart: "2026-07-04", summerEnd: "2026-08-31", peakDays: { "2026-08-01": "oranje" } };

function toDate(s) { return new Date(s + "T00:00:00"); }
function daysBetween(a, b) { return Math.round((b - a) / 86400000); }

/** Contract: returns { pressure: 0-1, activeRegions: number } */
export function getNLPressure(dateObj) {
  let active = 0, turnoverBonus = 0;
  NL_REGIONS.forEach((r) => {
    const s = toDate(r.start), e = toDate(r.end);
    if (dateObj >= s && dateObj <= e) {
      active += 1;
      const edge = Math.min(Math.abs(daysBetween(s, dateObj)), Math.abs(daysBetween(e, dateObj)));
      if (edge <= 2) turnoverBonus = Math.max(turnoverBonus, 0.25);
    }
  });
  return { pressure: Math.min(1, (active / NL_REGIONS.length) * 0.8 + turnoverBonus), activeRegions: active };
}

/** Contract: returns { pressure: 0-1, peakLevel: string|null, label: string, quality: 'live'|'model' } */
export function getDestPressure(dateObj, countryKey) {
  const data = COUNTRY_DATA[countryKey] || FALLBACK;
  const iso = dateObj.toISOString().slice(0, 10);
  const inSummer = dateObj >= toDate(data.summerStart) && dateObj <= toDate(data.summerEnd);
  const peakLevel = data.peakDays[iso];
  let pressure = inSummer ? 0.3 : 0.05;
  if (peakLevel) pressure = Math.max(pressure, LEVEL_WEIGHT[peakLevel]);
  if (inSummer && dateObj.getDay() === 6) pressure = Math.max(pressure, LEVEL_WEIGHT.oranje);
  return { pressure: Math.min(1, pressure), peakLevel: peakLevel || null, label: data.label, quality: data.quality };
}

export function listCountries() {
  return Object.entries(COUNTRY_DATA).map(([key, v]) => ({ key, label: v.label }));
}
