/* InsureScope 1080x1920 Property Insurability X-Ray Card PNG Renderer */
window.ISCert = (() => {
  "use strict";

  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function render(canvas, x) {
    const W = 1080, H = 1920;
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext("2d");

    const bg = ctx.createRadialGradient(540, 420, 80, 540, 620, 1100);
    bg.addColorStop(0, "#102C34"); bg.addColorStop(0.55, "#08141E"); bg.addColorStop(1, "#04090F");
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

    const accent = x.verdict_code === "critical" ? "#F43F5E" : (x.verdict_code === "high" ? "#FB923C" : "#10B981");
    rr(ctx, 48, 56, W - 96, H - 112, 42);
    ctx.fillStyle = "rgba(7, 16, 24, 0.90)"; ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = accent; ctx.stroke();

    rr(ctx, 210, 116, 660, 64, 32);
    ctx.fillStyle = accent; ctx.fill();
    ctx.fillStyle = "#FFFFFF"; ctx.textAlign = "center";
    ctx.font = "900 27px -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.fillText("SATELLITE HOME INSURABILITY X-RAY", 540, 158);

    ctx.font = "900 66px -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.fillText("InsureScope", 540, 264);
    ctx.fillStyle = "#7C9D98"; ctx.font = "600 25px -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.fillText(`REPORT #${x.cert_id || "IS2026"}  ·  FEMA + 3DEP + NOAA VERIFIED`, 540, 310);

    rr(ctx, 96, 360, W - 192, 154, 26);
    ctx.fillStyle = "rgba(19, 38, 56, 0.94)"; ctx.fill();
    ctx.fillStyle = "#6EE7B7"; ctx.font = "800 22px -apple-system, sans-serif";
    ctx.fillText("SCANNED US PROPERTY", 540, 405);
    ctx.fillStyle = "#FFFFFF"; ctx.font = "900 40px -apple-system, sans-serif";
    ctx.fillText(String(x.query_label || "").slice(0, 36), 540, 460);
    ctx.fillStyle = "#9FBDB7"; ctx.font = "600 23px -apple-system, sans-serif";
    ctx.fillText(`${x.county ? x.county + " County, " : ""}${x.state || "US"}  ·  Est. Premium ${x.est_annual_premium}`, 540, 498);

    ctx.beginPath(); ctx.arc(540, 668, 112, 0, Math.PI * 2);
    ctx.fillStyle = "#071018"; ctx.fill(); ctx.lineWidth = 14; ctx.strokeStyle = accent; ctx.stroke();
    ctx.fillStyle = "#FFFFFF"; ctx.font = "900 84px -apple-system, sans-serif";
    ctx.fillText(String(x.insurability_risk), 540, 692);
    ctx.fillStyle = "#8EB2AC"; ctx.font = "800 21px -apple-system, sans-serif";
    ctx.fillText("DROP RISK / 100", 540, 730);
    ctx.fillStyle = accent; ctx.font = "900 33px -apple-system, sans-serif";
    ctx.fillText(x.verdict || "", 540, 838);

    // 5 Peril Score Bars
    let py = 890;
    (x.peril_bars || []).forEach((b) => {
      const col = b.score >= 75 ? "#F43F5E" : (b.score >= 50 ? "#FFC43D" : "#10B981");
      ctx.textAlign = "left"; ctx.fillStyle = "#F2F9F7"; ctx.font = "800 28px -apple-system, sans-serif";
      ctx.fillText(b.name, 108, py);
      ctx.textAlign = "right"; ctx.fillStyle = col; ctx.font = "900 32px -apple-system, sans-serif";
      ctx.fillText(`${Math.round(b.score)}/100`, 972, py);
      rr(ctx, 108, py + 14, 864, 22, 11);
      ctx.fillStyle = "rgba(255,255,255,0.10)"; ctx.fill();
      rr(ctx, 108, py + 14, Math.max(24, Math.round(864 * (b.score / 100))), 22, 11);
      ctx.fillStyle = col; ctx.fill();
      ctx.textAlign = "left"; ctx.fillStyle = "#94B3AD"; ctx.font = "600 21px -apple-system, sans-serif";
      ctx.fillText(String(b.note || "").slice(0, 62), 108, py + 64);
      py += 118;
    });

    ctx.textAlign = "center";
    ctx.fillStyle = "#8EB2AC"; ctx.font = "600 23px -apple-system, sans-serif";
    ctx.fillText("Sources: FEMA Flood/NRI · 3DEP Micro-Basin DEM · NOAA 10-Yr Hail", 540, 1560);
    ctx.fillText(`Generated ${(x.generated_utc || "").slice(0, 10)} UTC  ·  insurescope.app`, 540, 1598);

    rr(ctx, 200, 1666, 680, 102, 51);
    ctx.fillStyle = "#10B981"; ctx.fill();
    ctx.fillStyle = "#051218"; ctx.font = "900 34px -apple-system, sans-serif";
    ctx.fillText("Scan Any US House Free · insurescope.app", 540, 1728);
  }

  return { render };
})();
