/**
 * Google Routes API — predictive ETAs using departure_time in the future,
 * built from historical time-of-day/day-of-week traffic patterns.
 * Docs: https://developers.google.com/maps/documentation/routes/traffic-model
 *
 * STATUS: STUB. Needs GOOGLE_ROUTES_API_KEY in .env. Sweeping 24 hourly
 * departure times per request is the core idea — see
 * docs/IMPLEMENTATION_PLAN.md phase 2 for cost/caching notes before
 * wiring this up for real (each hour = 1 billed request).
 */
const ENDPOINT = "https://routes.googleapis.com/directions/v2:computeRoutes";

export async function getHourlyEtaCurve({ originLat, originLng, destLat, destLng, date }) {
  const apiKey = process.env.GOOGLE_ROUTES_API_KEY;
  if (!apiKey) throw new Error("GOOGLE_ROUTES_API_KEY not set");

  const hours = Array.from({ length: 24 }, (_, h) => h);
  const results = await Promise.all(
    hours.map(async (h) => {
      const departureTime = new Date(`${date}T${String(h).padStart(2, "0")}:00:00Z`).toISOString();
      const body = {
        origin: { location: { latLng: { latitude: +originLat, longitude: +originLng } } },
        destination: { location: { latLng: { latitude: +destLat, longitude: +destLng } } },
        travelMode: "DRIVE",
        routingPreference: "TRAFFIC_AWARE_OPTIMAL",
        trafficModel: "BEST_GUESS",
        departureTime,
      };
      const res = await fetch(ENDPOINT, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Goog-Api-Key": apiKey,
          "X-Goog-FieldMask": "routes.duration,routes.staticDuration",
        },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error(`Google Routes API ${res.status} at hour ${h}`);
      const json = await res.json();
      return { hour: h, durationInTraffic: json.routes?.[0]?.duration, staticDuration: json.routes?.[0]?.staticDuration };
    })
  );

  return results; // caller normalises duration deltas into a 0-1 pressure curve
}
