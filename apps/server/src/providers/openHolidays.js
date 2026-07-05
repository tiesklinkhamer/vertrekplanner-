/**
 * OpenHolidaysAPI — free, no auth, no key. Covers 35+ European countries
 * incl. regional subdivisions (German states, French zones, etc).
 * Docs: https://www.openholidaysapi.org/en/
 *
 * STATUS: real implementation, ready to use as-is.
 */
const BASE = "https://openholidaysapi.org";

export async function getSchoolHolidays({ countryIsoCode, subdivisionCode, validFrom, validTo }) {
  const params = new URLSearchParams({
    countryIsoCode,
    validFrom,
    validTo,
    languageIsoCode: "NL",
  });
  if (subdivisionCode) params.set("subdivisionCode", subdivisionCode);

  const res = await fetch(`${BASE}/SchoolHolidays?${params}`);
  if (!res.ok) throw new Error(`OpenHolidaysAPI ${res.status}`);
  const raw = await res.json();

  // Normalise to the same shape dummyProviders.getNLPressure/getDestPressure expect.
  return raw.map((h) => ({
    name: h.name?.[0]?.text ?? "school holiday",
    start: h.startDate,
    end: h.endDate,
  }));
}

export async function getSubdivisions(countryIsoCode) {
  const res = await fetch(`${BASE}/Subdivisions?countryIsoCode=${countryIsoCode}`);
  if (!res.ok) throw new Error(`OpenHolidaysAPI ${res.status}`);
  return res.json();
}
