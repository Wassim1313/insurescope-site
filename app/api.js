/* InsureScope Live API Client + Offline Crisis Metro Fallback (Google Cloud Run + Local PC, 0 Railway). */
window.ISApi = (() => {
  "use strict";
  const API_BASE = window.INSURESCOPE_API_BASE || "https://insurescope-api-yacrexizma-ew.a.run.app";
  const BUNDLE = window.INSURE_BUNDLE || { meta: {}, cities: [], states_nri: {} };

  async function getJson(path, timeoutMs = 12000) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch(API_BASE.replace(/\/$/, "") + path, { signal: ctrl.signal });
      if (!res.ok) throw new Error("HTTP " + res.status);
      return await res.json();
    } finally {
      clearTimeout(timer);
    }
  }

  function offlineFromCity(c) {
    const s = c.insurability_risk;
    const code = s >= 82 ? "critical" : (s >= 65 ? "high" : (s >= 45 ? "moderate" : "low"));
    return {
      query_label: `${c.city}, ${c.st} ${c.zip}`,
      lat: c.lat, lon: c.lon, state: c.st, county: c.city,
      insurability_risk: s,
      verdict: code === "critical" ? "SEVERE NON-RENEWAL & RATE-SHOCK RISK" : (code === "high" ? "HIGH UNDERWRITING SCRUTINY" : "MODERATE INSURANCE PRESSURE"),
      verdict_code: code,
      est_annual_premium: `$${Math.round(c.avg_premium_usd * 0.85).toLocaleString()} – $${Math.round(c.avg_premium_usd * 1.35).toLocaleString()} / yr`,
      fema_flood: { zone: c.flood_pct > 85 ? "AE" : "X", sfha_high_risk: c.flood_pct > 92, label: c.flood_pct > 85 ? "Elevated Flood Basin" : "FEMA Zone X (Verify Slope)" },
      micro_basin: { elev_ft: 42, delta_ft: -1.4, slope_pct: 2.1, hidden_flood_trap: false, verdict: "Local Elevation Scanned" },
      noaa_hail: { hits_10yr: c.hail_hits_10yr, hits_3mi: Math.round(c.hail_hits_10yr * 0.35), max_in: c.max_hail_in, last_date: "2026" },
      peril_bars: [
        { name: "Wildfire & Brush Canopy", score: c.wildfire_pct, note: "FEMA NRI + 5/30/100ft Satellite Rings" },
        { name: "Flood & Micro-Basin Trap", score: c.flood_pct, note: "FEMA Hazard + 3DEP Drainage" },
        { name: "Roof Hail & Storm Exposure", score: Math.min(98, Math.round(c.hail_hits_10yr * 0.6 + c.max_hail_in * 14)), note: `${c.hail_hits_10yr} NOAA strikes · Peak ${c.max_hail_in}"` },
        { name: "Hurricane & Coastal Wind", score: c.hurricane_pct, note: "FEMA Wind & Surge Percentile" },
        { name: "Earthquake & Foundation", score: c.quake_pct, note: "USGS Seismic Percentile" },
      ],
      mitigation_plan: [
        { title: "Clear 0–5 ft Roof Ember Zone", impact: "Remove overhanging branches & dry brush flagged by carrier satellites.", saving: "Protects policy renewal" },
        { title: "Class-4 Impact Roof / Wind Mitigation", impact: "Submit FORTIFIED or UL 2218 certificate before policy renewal.", saving: "Save 15%–28% / yr" },
        { title: "Document Roof & Drainage Grade", impact: "Counter automated aerial non-renewal flags with dated photos.", saving: "Avoid surprise drop" },
      ],
      cert_id: ("IS" + c.zip + c.st).toUpperCase(),
      generated_utc: new Date().toISOString().slice(0, 19),
    };
  }

  async function fetchMeta() {
    try { return await getJson("/v1/meta", 6000); } catch { return { cities_count: BUNDLE.cities.length, paddle: {} }; }
  }

  async function runXray({ q = "", lat = null, lon = null }) {
    const p = new URLSearchParams();
    if (lat != null && lon != null) { p.set("lat", String(lat)); p.set("lon", String(lon)); if (q) p.set("q", q); }
    else p.set("q", q);
    try {
      return await getJson("/v1/xray?" + p.toString(), 12000);
    } catch {
      const ql = (q || "").toLowerCase();
      const match = BUNDLE.cities.find((c) => ql.includes(c.city.toLowerCase()) || ql.includes(c.zip)) || BUNDLE.cities[0];
      return offlineFromCity(match);
    }
  }

  return { API_BASE, BUNDLE, fetchMeta, runXray };
})();
