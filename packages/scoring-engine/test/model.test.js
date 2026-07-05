import { test } from "node:test";
import assert from "node:assert/strict";
import { hourScore, bestHour, classify, dayPressure, DEFAULT_HOUR_CURVE } from "../src/model.js";
import { scoreDay, scoreDateRange, listCountries } from "../src/index.js";

test("dayPressure stays within 0-1 at the extremes", () => {
  assert.equal(dayPressure({ nlPressure: 0, destPressure: 0, dow: 0 }), 0);
  assert.equal(dayPressure({ nlPressure: 1, destPressure: 1, dow: 1 }), 1);
});

test("hourScore: worse pressure never scores higher than better pressure, same hour", () => {
  const calm = hourScore(0.1, 13);
  const bad = hourScore(0.9, 13);
  assert.ok(calm > bad, `expected calm (${calm}) > bad (${bad})`);
});

test("hourScore: night hours score higher than 13:00 on the same bad day", () => {
  const dp = 0.9;
  assert.ok(hourScore(dp, 3) > hourScore(dp, 13));
});

test("bestHour returns an hour within the valid 0-23 range", () => {
  const { hour, score } = bestHour(0.7);
  assert.ok(hour >= 0 && hour <= 23);
  assert.ok(score >= 0 && score <= 100);
});

test("classify thresholds match documented bands", () => {
  assert.equal(classify(80).tone, "good");
  assert.equal(classify(60).tone, "mid");
  assert.equal(classify(20).tone, "bad");
});

test("scoreDay returns a fully-shaped result the UI can render directly", () => {
  const result = scoreDay(new Date("2026-08-01T00:00:00"), "frankrijk");
  assert.ok("score" in result);
  assert.ok("hour" in result);
  assert.ok("hourlyScores" in result && result.hourlyScores.length === 24);
  assert.ok("reasons" in result);
  assert.ok("tone" in result);
});

test("scoreDateRange returns days sorted best-first", () => {
  const days = scoreDateRange(new Date("2026-07-20T00:00:00"), new Date("2026-08-03T00:00:00"), "frankrijk");
  for (let i = 1; i < days.length; i++) {
    assert.ok(days[i - 1].score >= days[i].score, "results must be sorted descending by score");
  }
});

test("listCountries returns at least the known destinations", () => {
  const countries = listCountries();
  assert.ok(countries.length >= 9);
  assert.ok(countries.some((c) => c.key === "frankrijk"));
});

test("DEFAULT_HOUR_CURVE has exactly 24 entries, all within 0-1", () => {
  assert.equal(DEFAULT_HOUR_CURVE.length, 24);
  DEFAULT_HOUR_CURVE.forEach((v) => assert.ok(v >= 0 && v <= 1));
});
