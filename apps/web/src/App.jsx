import React, { useState, useMemo } from "react";
import { scoreDateRange, listCountries } from "@vertrekplanner/scoring-engine";

function fmtNL(d) {
  return d.toLocaleDateString("nl-NL", { weekday: "long", day: "numeric", month: "long" });
}
function hh(h) { return `${String(h).padStart(2, "0")}:00`; }
function hourBarColor(score) {
  if (score >= 75) return "#10b981";
  if (score >= 50) return "#f59e0b";
  return "#ef4444";
}
const toneColor = { good: "#059669", mid: "#d97706", bad: "#dc2626" };

export default function App() {
  const [start, setStart] = useState("2026-07-20");
  const [end, setEnd] = useState("2026-08-03");
  const [country, setCountry] = useState("frankrijk");
  const [results, setResults] = useState(null);
  const countries = useMemo(() => listCountries(), []);

  function run() {
    const s = new Date(start + "T00:00:00");
    const e = new Date(end + "T00:00:00");
    if (isNaN(s) || isNaN(e) || e < s) {
      setResults({ error: "Controleer de data." });
      return;
    }
    const days = scoreDateRange(s, e, country);
    setResults({ days });
  }

  return (
    <div style={{ maxWidth: 640, margin: "0 auto", padding: "48px 20px", fontFamily: "Inter, sans-serif", color: "#111" }}>
      <h1 style={{ fontSize: 22, fontWeight: 600, marginBottom: 4 }}>Wanneer kun je het best vertrekken?</h1>
      <p style={{ fontSize: 14, color: "#666", marginBottom: 32 }}>
        Dag en tijdstip, op basis van Nederlandse schoolvakanties en de verkeerskalender van je bestemming.
      </p>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 12 }}>
        <label style={{ fontSize: 13 }}>Vanaf
          <input type="date" value={start} onChange={(e) => setStart(e.target.value)} style={{ display: "block", width: "100%", padding: 8, marginTop: 4 }} />
        </label>
        <label style={{ fontSize: 13 }}>Tot en met
          <input type="date" value={end} onChange={(e) => setEnd(e.target.value)} style={{ display: "block", width: "100%", padding: 8, marginTop: 4 }} />
        </label>
      </div>
      <label style={{ fontSize: 13, display: "block", marginBottom: 16 }}>Bestemming
        <select value={country} onChange={(e) => setCountry(e.target.value)} style={{ display: "block", width: "100%", padding: 8, marginTop: 4 }}>
          {countries.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}
        </select>
      </label>
      <button onClick={run} style={{ width: "100%", padding: 10, background: "#111", color: "#fff", border: 0, borderRadius: 6, fontSize: 14, cursor: "pointer" }}>
        Bereken beste vertrekmoment
      </button>

      {results?.error && <p style={{ color: "#dc2626", marginTop: 16 }}>{results.error}</p>}

      {results?.days && (
        <div style={{ marginTop: 40 }}>
          <div style={{ fontSize: 12, textTransform: "uppercase", color: "#999", marginBottom: 4 }}>Beste moment</div>
          <div style={{ fontSize: 22, fontWeight: 600, marginBottom: 4, textTransform: "capitalize" }}>
            {fmtNL(results.days[0].date)}, {hh(results.days[0].hour)} uur
          </div>
          <div style={{ fontSize: 13, color: "#666", marginBottom: 32 }}>
            Score {results.days[0].score}/100 · {results.days[0].reasons}
            {results.days[0].dataQuality !== "live" && " · model-schatting"}
          </div>

          <div style={{ fontSize: 12, textTransform: "uppercase", color: "#999", marginBottom: 8 }}>Alle dagen</div>
          {results.days.map((d, i) => (
            <div key={i} style={{ padding: "10px 0", borderTop: "1px solid #eee" }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 6 }}>
                <span style={{ textTransform: "capitalize" }}>
                  {d.date.getDate()}/{d.date.getMonth() + 1} · vertrek {hh(d.hour)}
                </span>
                <span style={{ fontFamily: "monospace", fontWeight: 700, color: toneColor[d.tone] }}>{d.score}</span>
              </div>
              <div style={{ display: "flex", gap: 1, height: 6, marginBottom: 4 }}>
                {d.hourlyScores.map((s, h) => (
                  <div key={h} style={{ flex: 1, background: hourBarColor(s), opacity: h === d.hour ? 1 : 0.35 }} />
                ))}
              </div>
              <div style={{ fontSize: 12, color: "#999" }}>{d.reasons}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
