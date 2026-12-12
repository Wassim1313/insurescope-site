/* InsureScope Main Controller — Satellite Roof 5/30/100ft Rings + Multi-Layer Insurability X-Ray. */
window.ISApp = (() => {
  "use strict";

  const BUNDLE = window.INSURE_BUNDLE || { cities: [] };
  const LS_PRO = "is_pro_active_v1";
  const LS_SCANS = "is_free_scans_v1";
  const LS_HARDEN = "is_harden_done_v1";
  const FREE_SCANS = 2;

  let map = null, satLayer = null, streetLayer = null, ringsGroup = null, citiesGroup = null;
  let currentXray = null, selectedPlan = "yearly";

  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const isPro = () => { try { return localStorage.getItem(LS_PRO) === "1"; } catch { return false; } };

  function showToast(msg) {
    const el = $("toast"); el.textContent = msg; el.classList.remove("hidden");
    clearTimeout(showToast._t); showToast._t = setTimeout(() => el.classList.add("hidden"), 2500);
  }

  function updateProUI() {
    const pro = isPro();
    $("btn-header-pro").textContent = pro ? "★ PRO ACTIVE" : "★ Go Pro";
    $("btn-header-pro").classList.toggle("is-pro", pro);
    $("acct-status-title").textContent = pro ? "InsureScope Pro Active" : "Free Tier Active";
    $("acct-status-sub").textContent = pro
      ? "Unlimited US home & Zillow X-Ray scans, 3DEP flood-trap checks & HD PDF reports unlocked."
      : "Includes satellite roof-ring inspector, 60 crisis metro profiles, and 2 free full US address X-Ray audits.";
  }

  function onProUnlocked() { updateProUI(); closePaywall(); showToast("Welcome to InsureScope Pro!"); }

  function applyStorePrices(prices) {
    if (!prices) return;
    ["yearly", "monthly", "realtor"].forEach((k) => {
      if (prices[k]) {
        const el = document.querySelector(`[data-price-key="${k}"]`);
        if (el) el.innerHTML = `${esc(prices[k])}<small>/${k === "monthly" ? "mo" : "yr"}</small>`;
      }
    });
  }

  function switchTab(name) {
    document.querySelectorAll(".view").forEach((v) => v.classList.toggle("active", v.id === "view-" + name));
    document.querySelectorAll(".tab").forEach((b) => b.classList.toggle("active", b.dataset.tab === name));
    if (name === "sat" && map) setTimeout(() => map.invalidateSize(), 60);
  }

  // ==================== TAB 1: SATELLITE ROOF RINGS ====================
  function drawRoofRings(lat, lon, label) {
    ringsGroup.clearLayers();
    // Exact IBHS Defensible Space radii in meters: 5 ft (1.52m), 30 ft (9.14m), 100 ft (30.48m)
    L.circle([lat, lon], { radius: 30.48, color: "#34D399", weight: 2.5, fillColor: "#34D399", fillOpacity: 0.08, dashArray: "6 5" }).addTo(ringsGroup);
    L.circle([lat, lon], { radius: 9.14, color: "#FFC43D", weight: 2.5, fillColor: "#FFC43D", fillOpacity: 0.14 }).addTo(ringsGroup);
    L.circle([lat, lon], { radius: 2.5, color: "#F43F5E", weight: 3, fillColor: "#F43F5E", fillOpacity: 0.35 }).addTo(ringsGroup);
    L.circleMarker([lat, lon], { radius: 5, color: "#fff", fillColor: "#F43F5E", weight: 2, fillOpacity: 1 })
      .bindPopup(`<strong>${esc(label || "Scanned Roof")}</strong><br>Red: 5ft Ember · Gold: 30ft Canopy · Green: 100ft Fuel`)
      .addTo(ringsGroup);
    map.setView([lat, lon], 18);
    $("sat-status-badge").textContent = "ROOF ZOOM · 5 / 30 / 100 FT";
  }

  function initMap() {
    map = L.map("insure-map", { center: [34.048, -118.526], zoom: 17, zoomControl: false, preferCanvas: true });
    satLayer = L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", {
      maxZoom: 19, attribution: "Esri 0.3m World Imagery · FEMA · NOAA",
    }).addTo(map);
    streetLayer = L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png", { subdomains: "abcd", maxZoom: 19 });
    ringsGroup = L.layerGroup().addTo(map);
    citiesGroup = L.layerGroup().addTo(map);

    BUNDLE.cities.forEach((c) => {
      const col = c.insurability_risk >= 85 ? "#F43F5E" : (c.insurability_risk >= 70 ? "#FB923C" : "#FFC43D");
      L.circleMarker([c.lat, c.lon], { radius: 8, fillColor: col, color: "#071018", weight: 1.5, fillOpacity: 0.85 })
        .bindPopup(`<strong>${esc(c.city)}, ${esc(c.st)}</strong><br>Risk ${c.insurability_risk}/100 · Avg $${c.avg_premium_usd.toLocaleString()}/yr<br><button onclick="window.ISApp.runXray('${esc(c.city)}, ${esc(c.st)} ${esc(c.zip)}')" style="margin-top:5px;background:#10B981;color:#051218;border:0;border-radius:7px;padding:6px 10px;font-weight:900;width:100%;cursor:pointer">Run Full X-Ray →</button>`)
        .addTo(citiesGroup);
    });

    drawRoofRings(34.048, -118.526, "Pacific Palisades / LA 90272");

    map.on("click", (ev) => {
      const lat = ev.latlng.lat.toFixed(5), lon = ev.latlng.lng.toFixed(5);
      drawRoofRings(ev.latlng.lat, ev.latlng.lng, `Roof (${lat}, ${lon})`);
      L.popup().setLatLng(ev.latlng).setContent(
        `<div style="font-family:-apple-system,sans-serif"><strong>Selected Roof</strong><br><button onclick="window.ISApp.scanCoords(${lat},${lon})" style="margin-top:5px;background:#10B981;color:#051218;border:0;border-radius:7px;padding:6px 10px;font-weight:900;width:100%;cursor:pointer">Run Insurability X-Ray →</button></div>`
      ).openOn(map);
    });

    // Quick Roof Jump Chips
    const jumps = BUNDLE.cities.slice(0, 10);
    $("sat-city-chips").innerHTML = jumps.map((c) =>
      `<button class="storm-pill" type="button" data-lat="${c.lat}" data-lon="${c.lon}" data-lbl="${esc(c.city)}, ${esc(c.st)} ${esc(c.zip)}">${esc(c.city)}, ${esc(c.st)} · $${(c.avg_premium_usd/1000).toFixed(1)}k</button>`
    ).join("");
    $("sat-city-chips").querySelectorAll(".storm-pill").forEach((b) => {
      b.addEventListener("click", () => drawRoofRings(Number(b.dataset.lat), Number(b.dataset.lon), b.dataset.lbl));
    });

    document.querySelectorAll(".layer-chips .chip[data-layer]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const l = btn.dataset.layer, on = !btn.classList.contains("active");
        btn.classList.toggle("active", on);
        if (l === "rings") on ? ringsGroup.addTo(map) : map.removeLayer(ringsGroup);
        else if (l === "cities") on ? citiesGroup.addTo(map) : map.removeLayer(citiesGroup);
        else if (l === "dark") {
          if (on) { map.removeLayer(satLayer); streetLayer.addTo(map); streetLayer.bringToBack(); }
          else { map.removeLayer(streetLayer); satLayer.addTo(map); satLayer.bringToBack(); }
        }
      });
    });

    $("sat-search-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const q = $("sat-search-input").value.trim();
      if (q) runXray(q);
    });
    $("btn-gps").addEventListener("click", () => {
      if (!navigator.geolocation) { showToast("GPS unavailable"); return; }
      navigator.geolocation.getCurrentPosition(
        (pos) => scanCoords(pos.coords.latitude, pos.coords.longitude, "My Home Roof"),
        () => showToast("Allow Location or type your address"),
        { timeout: 8000 }
      );
    });
  }

  // ==================== TAB 2: PROPERTY X-RAY ====================
  function renderPresets() {
    const picks = [
      "Los Angeles, CA 90272", "Miami, FL 33131", "Tampa, FL 33602",
      "Houston, TX 77002", "Plano, TX 75024", "Denver, CO 80202",
      "New Orleans, LA 70112", "Austin, TX 78701", "Malibu, CA 90265",
    ];
    $("xray-presets").innerHTML = picks.map((p) => `<button class="preset-btn" type="button" data-q="${esc(p)}">${esc(p.split(" ")[0].replace(",",""))} ${esc(p.split(", ")[1])}</button>`).join("");
    $("xray-presets").querySelectorAll(".preset-btn").forEach((b) => b.addEventListener("click", () => runXray(b.dataset.q)));
  }

  function checkGate(skip) {
    if (isPro() || skip) return true;
    let n = 0; try { n = Number(localStorage.getItem(LS_SCANS) || 0); } catch {}
    if (n >= FREE_SCANS) { openPaywall(); return false; }
    try { localStorage.setItem(LS_SCANS, String(n + 1)); } catch {}
    return true;
  }

  async function runXray(q, opts = {}) {
    if (!q.trim() || !checkGate(!!opts.skipGate)) return;
    switchTab("xray");
    $("xray-input").value = q;
    $("xray-loading").classList.remove("hidden");
    $("xray-result").classList.add("hidden");
    try {
      const res = await window.ISApi.runXray({ q });
      currentXray = res;
      renderXray(res);
      drawRoofRings(res.lat, res.lon, res.query_label);
    } catch { showToast("Address not found — try City, ST or ZIP"); }
    finally { $("xray-loading").classList.add("hidden"); }
  }

  async function scanCoords(lat, lon, label = "") {
    if (!checkGate(false)) return;
    switchTab("xray");
    $("xray-loading").classList.remove("hidden");
    $("xray-result").classList.add("hidden");
    try {
      const res = await window.ISApi.runXray({ q: label, lat, lon });
      currentXray = res;
      $("xray-input").value = res.query_label;
      renderXray(res);
      drawRoofRings(res.lat, res.lon, res.query_label);
    } catch { showToast("Scan failed"); }
    finally { $("xray-loading").classList.add("hidden"); }
  }

  function renderXray(x) {
    const col = x.verdict_code === "critical" ? "#F43F5E" : (x.verdict_code === "high" ? "#FB923C" : (x.verdict_code === "moderate" ? "#FFC43D" : "#10B981"));
    const mb = x.micro_basin || {};
    const trapHtml = mb.hidden_flood_trap
      ? `<div class="trap-banner"><strong>⚠ HIDDEN 3DEP MICRO-BASIN FLOOD TRAP DETECTED</strong><br>This parcel sits <strong>${Math.abs(mb.delta_ft)} ft below</strong> surrounding terrain (${mb.higher_sides}/8 sides slope inward) — high surface runoff risk EVEN outside FEMA flood zones!</div>`
      : `<div class="trap-banner ok"><strong style="color:#6EE7B7">✓ 9-Point Terrain Grade Check:</strong> ${esc(mb.verdict || "Normal Grade")} (${mb.elev_ft != null ? mb.elev_ft + " ft elev · " : ""}slope ${mb.slope_pct || 0}%)</div>`;

    const bars = (x.peril_bars || []).map((b) => {
      const bc = b.score >= 75 ? "#F43F5E" : (b.score >= 50 ? "#FFC43D" : "#10B981");
      return `<div class="peril-bar-row">
        <div class="peril-head"><span>${esc(b.name)}</span><span style="color:${bc}">${Math.round(b.score)}/100</span></div>
        <div class="peril-track"><div class="peril-fill" style="width:${Math.max(4, Math.min(100, b.score))}%;background:${bc}"></div></div>
        <div class="peril-note">${esc(b.note)}</div>
      </div>`;
    }).join("");

    const mits = (x.mitigation_plan || []).map((m) => `
      <div class="ev-row">
        <div class="ev-main"><div class="ev-title">${esc(m.title)}</div><div class="ev-sub">${esc(m.impact)}</div></div>
        <span class="pill-soft" style="color:#6EE7B7;white-space:nowrap">${esc(m.saving)}</span>
      </div>
    `).join("");

    $("xray-result").innerHTML = `
      <div class="verdict-card ${esc(x.verdict_code)}">
        <div class="verdict-top">
          <div style="flex:1;min-width:0">
            <span class="verdict-pill ${esc(x.verdict_code)}">${esc(x.verdict)}</span>
            <h2 style="font-size:18px;margin:2px 0">${esc(x.query_label)}</h2>
            <div class="small muted">${x.county ? esc(x.county) + " County, " : ""}${esc(x.state || "US")} · Report #${esc(x.cert_id)}</div>
          </div>
          <div class="score-ring" style="border-color:${col}"><b>${x.insurability_risk}</b><span>DROP RISK</span></div>
        </div>
        ${trapHtml}
      </div>

      <div class="kpi-grid">
        <div class="kpi"><div class="k-lbl">Est. Annual Insurance</div><div class="k-val" style="color:#FFC43D;font-size:16px">${esc(x.est_annual_premium)}</div><div class="k-sub">2026 regional benchmark</div></div>
        <div class="kpi"><div class="k-lbl">FEMA Flood Zone</div><div class="k-val" style="color:${x.fema_flood.sfha_high_risk ? "#F43F5E" : "#6EE7B7"}">Zone ${esc(x.fema_flood.zone)}</div><div class="k-sub">${x.fema_flood.sfha_high_risk ? "Mandatory Flood Policy" : "Verify Private Flood"}</div></div>
        <div class="kpi"><div class="k-lbl">10-Yr NOAA Hail</div><div class="k-val">${x.noaa_hail.hits_10yr} hits</div><div class="k-sub">Peak ${x.noaa_hail.max_in}" verified</div></div>
        <div class="kpi"><div class="k-lbl">Satellite Roof Check</div><div class="k-val" style="color:#6EE7B7">5·30·100ft</div><div class="k-sub">Tap Roof Sat to inspect</div></div>
      </div>

      <div class="action-strip">
        <button id="btn-open-cert" class="btn-primary" type="button">★ Property X-Ray Card</button>
        <button id="btn-view-roof" class="btn-ghost" type="button">🛰 Inspect Roof Rings</button>
      </div>

      <div class="card"><h3 style="margin-bottom:12px">5-Peril Carrier Underwriting Breakdown</h3>${bars}</div>
      <div class="card"><h3 style="margin-bottom:10px">Actionable Home-Hardening Plan</h3><div class="event-list">${mits}</div></div>
    `;
    $("xray-result").classList.remove("hidden");
    $("btn-open-cert").addEventListener("click", () => {
      $("cert-modal").classList.remove("hidden");
      window.ISCert.render($("cert-canvas"), x);
    });
    $("btn-view-roof").addEventListener("click", () => switchTab("sat"));
  }

  // ==================== TAB 3: HOME HARDENING CHECKLIST ====================
  const HARDEN_STEPS = [
    { id: "z0", title: "Clear 0–5 ft Ember Zone Around Roof & Walls", sub: "Remove overhanging branches, leaf litter, wood mulch & patio clutter touching siding.", save: 420 },
    { id: "c4", title: "Install UL 2218 Class-4 Impact-Resistant Shingles", sub: "Major carrier credit in TX, CO, OK, KS, NE, MO (often 15%–28% off wind/hail portion).", save: 680 },
    { id: "wm", title: "Complete Official Wind Mitigation Inspection", sub: "Verify hurricane straps, secondary water barrier & impact glass (FL/LA/TX/SC coastal).", save: 890 },
    { id: "vl", title: "Install Smart Auto-Shutoff Water Leak Sensor", sub: "Prevents #1 non-weather claim; many carriers give 5%–10% smart-home credit.", save: 240 },
    { id: "em", title: "Upgrade to 1/8-inch Metal Ember-Resistant Attic Vents", sub: "Required for IBHS Wildfire Prepared Home designation in California & Colorado.", save: 350 },
    { id: "dr", title: "Grade Yard & Add French Drain / Sump Backflow Valve", sub: "Protects micro-basin parcels from uninsured pluvial surface flooding.", save: 310 },
  ];

  function renderHarden() {
    let done = {}; try { done = JSON.parse(localStorage.getItem(LS_HARDEN) || "{}") || {}; } catch {}
    let tot = 0, cnt = 0;
    HARDEN_STEPS.forEach((s) => { if (done[s.id]) { tot += s.save; cnt++; } });
    $("harden-savings").textContent = `$${tot.toLocaleString()} / yr`;
    $("harden-count").textContent = `${cnt} / ${HARDEN_STEPS.length} done`;
    $("harden-list").innerHTML = HARDEN_STEPS.map((s) => {
      const ck = !!done[s.id];
      return `<div class="ev-row" style="cursor:pointer;border-color:${ck ? "#10B981" : ""}" data-hid="${s.id}">
        <div class="ev-badge ${ck ? "" : "mid"}" style="${ck ? "background:rgba(16,185,129,0.25);color:#6EE7B7;border-color:#10B981" : ""}">${ck ? "✓" : "+"}</div>
        <div class="ev-main"><div class="ev-title">${esc(s.title)}</div><div class="ev-sub">${esc(s.sub)}</div></div>
        <span class="pill-soft" style="color:#FFC43D">~$${s.save}</span>
      </div>`;
    }).join("");
    $("harden-list").querySelectorAll(".ev-row").forEach((r) => {
      r.addEventListener("click", () => {
        done[r.dataset.hid] = !done[r.dataset.hid];
        try { localStorage.setItem(LS_HARDEN, JSON.stringify(done)); } catch {}
        renderHarden();
      });
    });
  }

  // ==================== TAB 4: CRISIS METROS ====================
  function renderCrisis(stFilter = "ALL") {
    const items = BUNDLE.cities.filter((c) => stFilter === "ALL" || c.st === stFilter);
    $("crisis-list").innerHTML = items.map((c) => `
      <div class="ev-row" style="cursor:pointer" data-q="${esc(c.city)}, ${esc(c.st)} ${esc(c.zip)}">
        <div class="ev-badge ${c.insurability_risk >= 82 ? "" : "mid"}">${c.insurability_risk}</div>
        <div class="ev-main">
          <div class="ev-title">${esc(c.city)}, ${esc(c.st)} · $${c.avg_premium_usd.toLocaleString()}/yr</div>
          <div class="ev-sub">${esc(c.carrier_pressure)} · ${esc(c.primary_perils)}</div>
        </div>
        <span class="pill-soft">X-Ray →</span>
      </div>
    `).join("");
    $("crisis-list").querySelectorAll(".ev-row").forEach((r) => r.addEventListener("click", () => runXray(r.dataset.q, { skipGate: true })));
  }

  // ==================== PAYWALL & CERT ====================
  function openPaywall() { $("paywall-modal").classList.remove("hidden"); }
  function closePaywall() { $("paywall-modal").classList.add("hidden"); }

  function wireModals() {
    $("btn-header-pro").addEventListener("click", openPaywall);
    $("btn-acct-upgrade").addEventListener("click", openPaywall);
    $("paywall-close").addEventListener("click", closePaywall);
    document.querySelectorAll(".plan-card").forEach((c) => c.addEventListener("click", () => {
      selectedPlan = c.dataset.plan;
      document.querySelectorAll(".plan-card").forEach((x) => x.classList.toggle("selected", x === c));
    }));
    $("pw-buy-btn").addEventListener("click", async () => {
      try {
        if (window.ISNative && window.ISNative.purchase) {
          if (await window.ISNative.purchase(selectedPlan)) onProUnlocked();
        } else if (window.ISPaddle && window.ISPaddle.hasCheckout(selectedPlan)) {
          await window.ISPaddle.open(selectedPlan);
        } else {
          showToast("Web Paddle checkout activating — get InsureScope Pro on iOS App Store!");
        }
      } catch (e) { showToast((e && e.message) || "Store unavailable right now"); }
    });
    const restore = async () => {
      if (window.ISNative && window.ISNative.restore && (await window.ISNative.restore())) onProUnlocked();
      else showToast("No active subscription found.");
    };
    $("pw-restore-btn").addEventListener("click", restore);
    $("btn-acct-restore").addEventListener("click", restore);

    $("cert-close").addEventListener("click", () => $("cert-modal").classList.add("hidden"));
    $("cert-print-btn").addEventListener("click", () => { $("cert-modal").classList.add("hidden"); window.print(); });
    $("cert-share-btn").addEventListener("click", async () => {
      const url = $("cert-canvas").toDataURL("image/png");
      try {
        if (navigator.share && currentXray) {
          await navigator.share({ title: `InsureScope X-Ray — ${currentXray.query_label}`, text: `Insurability Drop Risk ${currentXray.insurability_risk}/100 at ${currentXray.query_label}. Checked with InsureScope.`, url: "https://insurescope.app" });
          return;
        }
      } catch {}
      const a = document.createElement("a"); a.href = url; a.download = `InsureScope_XRay_${(currentXray && currentXray.cert_id) || "US"}.png`; a.click();
      showToast("Saved 1080×1920 Property X-Ray Card!");
    });
  }

  function boot() {
    document.querySelectorAll(".tab").forEach((b) => b.addEventListener("click", () => switchTab(b.dataset.tab)));
    $("xray-form").addEventListener("submit", (e) => { e.preventDefault(); runXray($("xray-input").value); });
    document.querySelectorAll("#crisis-filters .rchip").forEach((b) => b.addEventListener("click", () => {
      document.querySelectorAll("#crisis-filters .rchip").forEach((x) => x.classList.toggle("active", x === b));
      renderCrisis(b.dataset.st);
    }));
    initMap(); renderPresets(); renderHarden(); renderCrisis("ALL"); wireModals(); updateProUI();
    window.ISApi.fetchMeta().then((m) => { if (m && m.paddle && window.ISPaddle) window.ISPaddle.configure(m.paddle); }).catch(() => {});
    // Pre-populate X-Ray tab cleanly with Los Angeles 90272
    window.ISApi.runXray({ q: "Los Angeles, CA 90272" }).then((r) => { currentXray = r; $("xray-input").value = r.query_label; renderXray(r); }).catch(() => {});
  }

  document.addEventListener("DOMContentLoaded", boot);
  return { switchTab, runXray, scanCoords, updateProUI, onProUnlocked, applyStorePrices };
})();
