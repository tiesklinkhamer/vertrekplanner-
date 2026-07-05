import { dayPressure, bestHour, classify, DEFAULT_HOUR_CURVE } from "./model.js";
import { getNLPressure, getDestPressure, listCountries } from "./dummyProviders.js";

export { listCountries };

function reasonsFor({ nl, dest, dow }, hour) {
  const r = [];
  if (nl.activeRegions >= 2) r.push(`${nl.activeRegions}/3 NL-regio's op vakantie`);
  if (dest.peakLevel) r.push(`${dest.label}: ${dest.peakLevel} dag`);
  else if (dow >= 0.5 && dow !== 1.0) r.push("weekend-effect");
  if (hour <= 6 || hour >= 21) r.push("buiten de spits");
  else if (hour >= 11 && hour <= 16) r.push("midden in de drukste uren");
  if (r.length === 0) r.push("geen bijzondere drukte");
  return r.join(" · ");
}

/**
 * Score a single day. `hourCurve` is injectable so a real per-route curve
 * (from Google Routes API or NDW) can be swapped in without touching
 * anything else — see docs/IMPLEMENTATION_PLAN.md phase 2.
 */
export function scoreDay(dateObj, countryKey, hourCurve = DEFAULT_HOUR_CURVE) {
  const nl = getNLPressure(dateObj);
  const dest = getDestPressure(dateObj, countryKey);
  const dow = { 0: 0.5, 1: 0.25, 2: 0.12, 3: 0.1, 4: 0.25, 5: 0.55, 6: 1.0 }[dateObj.getDay()];
  const dp = dayPressure({ nlPressure: nl.pressure, destPressure: dest.pressure, dow });
  const best = bestHour(dp, hourCurve);

  return {
    date: dateObj,
    score: best.score,
    hour: best.hour,
    hourlyScores: best.scores,
    reasons: reasonsFor({ nl, dest, dow }, best.hour),
    dataQuality: dest.quality,
    ...classify(best.score),
  };
}

/** Score every day in [start, end], sorted best-first. */
export function scoreDateRange(start, end, countryKey, hourCurveByDate = null) {
  const days = [];
  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    const dateObj = new Date(d);
    const curve = hourCurveByDate ? hourCurveByDate(dateObj) : undefined;
    days.push(scoreDay(dateObj, countryKey, curve));
  }
  return days.sort((a, b) => b.score - a.score);
}
