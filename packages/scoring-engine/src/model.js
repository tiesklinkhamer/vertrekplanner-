/**
 * Pure scoring math. No data fetching here — everything this file needs
 * is passed in as plain numbers/objects. This is intentional: it means
 * this file never changes when we swap dummy data providers for real
 * APIs (see ../providers-interface.md and apps/server/src/providers).
 */

// Day-of-week baseline pressure (0=zo..6=za), independent of hour.
export const DOW_PRESSURE = { 0: 0.5, 1: 0.25, 2: 0.12, 3: 0.1, 4: 0.25, 5: 0.55, 6: 1.0 };

// Generic intraday congestion shape (0-1), peaking early afternoon.
// TODO(phase 2): replace with a per-route curve derived from Google Routes
// API predictive ETAs or NDW historical speeds (see docs/IMPLEMENTATION_PLAN.md).
export const DEFAULT_HOUR_CURVE = [
  0.05, 0.04, 0.04, 0.05, 0.08, 0.15, // 00-05
  0.28, 0.45, 0.6, 0.72, 0.82, 0.92,  // 06-11
  1.0, 0.98, 0.93, 0.86, 0.78, 0.68,  // 12-17
  0.55, 0.4, 0.28, 0.18, 0.12, 0.08,  // 18-23
];

// Preference order when several hours score almost the same — favour
// liveable times over the literal middle of the night.
export const HOUR_PREFERENCE = [7, 6, 8, 19, 20, 5, 21, 9, 18, 22, 4, 17, 23, 3, 16, 2, 1, 15, 0, 14, 13, 12, 11, 10];

/**
 * Combine NL-side pressure, destination-side pressure, and weekday
 * pressure into a single 0-1 "how bad is this whole day" figure.
 */
export function dayPressure({ nlPressure, destPressure, dow }) {
  const p = nlPressure * 0.35 + destPressure * 0.45 + dow * 0.2;
  return Math.min(1, Math.max(0, p));
}

/** Score (0-100, higher = better) for one hour given the day's pressure. */
export function hourScore(dayPressureValue, hour, hourCurve = DEFAULT_HOUR_CURVE) {
  const p = dayPressureValue * hourCurve[hour];
  return Math.max(0, Math.min(100, Math.round(100 - p * 100)));
}

/** Pick the best, most liveable hour to leave given a day's pressure. */
export function bestHour(dayPressureValue, hourCurve = DEFAULT_HOUR_CURVE) {
  const scores = hourCurve.map((_, h) => hourScore(dayPressureValue, h, hourCurve));
  const max = Math.max(...scores);
  const threshold = max - 4;
  for (const h of HOUR_PREFERENCE) {
    if (scores[h] >= threshold) return { hour: h, score: scores[h], scores };
  }
  const bestIdx = scores.indexOf(max);
  return { hour: bestIdx, score: max, scores };
}

export function classify(score) {
  if (score >= 75) return { label: "Goed", tone: "good" };
  if (score >= 50) return { label: "Matig", tone: "mid" };
  return { label: "Vermijden", tone: "bad" };
}
