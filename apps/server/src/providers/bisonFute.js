/**
 * Bison Fute national traffic forecast calendar — published as open data
 * on data.gouv.fr under the "opendata.fr" licence, no key needed.
 * Dataset: https://www.data.gouv.fr/datasets/prevision-de-trafic-de-bison-fute
 *
 * STATUS: STUB. The dataset is published as a dated CSV/XLS resource per
 * year rather than a stable REST endpoint — the exact resource URL needs
 * to be looked up via the data.gouv.fr dataset API each season (the file
 * ID changes annually). See docs/IMPLEMENTATION_PLAN.md phase 1 for the
 * one-time lookup script needed here.
 */
export async function getBisonFuteCalendar({ year }) {
  // TODO: 1) GET https://www.data.gouv.fr/api/1/datasets/prevision-de-trafic-de-bison-fute/
  //          to find this year's resource URL
  //       2) fetch + parse the CSV (zones 1-6, aller/retour, O/R/N codes)
  //       3) normalise to { "YYYY-MM-DD": "oranje"|"rood"|"zwart" } per zone
  throw new Error("bisonFute provider not yet implemented — see TODO in this file");
}
