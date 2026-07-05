/**
 * NDW (Nationaal Dataportaal Wegverkeer) — free, open, no key for basic
 * historical queries. 24,000+ measurement points across NL.
 * Portal: https://opendata.ndw.nu/  Docs: https://docs.ndw.nu/
 *
 * STATUS: STUB. Useful mainly for the NL-side leg of the route (up to the
 * border) as a free complement/cross-check to Google Routes API, which
 * covers the full cross-border route but costs money per call.
 */
export async function getNdwHistoricalSpeeds({ locationId, date }) {
  // TODO: NDW Open Historical Dataservice (basismodule) at
  //   https://dexter.ndwcloud.nu/opendata
  // Basismodule: up to 10 measurement locations, any period, free, no key.
  // Returns per-hour intensity + speed for the selected location(s).
  throw new Error("ndw provider not yet implemented — see TODO in this file");
}
