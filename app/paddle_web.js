/* InsureScope Web Paddle Billing v2 Checkout (strictly inactive inside iOS native per Apple 3.1.1). */
window.ISPaddle = (() => {
  "use strict";
  let ready = null;
  let cfg = { env: "live", client_token: "", prices: {} };
  const isNative = () => document.documentElement.dataset.native === "ios" || !!(window.ISNative && window.ISNative.isNative);

  function configure(c) { if (c && typeof c === "object") cfg = Object.assign({}, cfg, c); }
  function hasCheckout(plan) { return !isNative() && !!(cfg.client_token && (cfg.prices || {})[plan]); }

  function loadSdk() {
    if (ready) return ready;
    ready = new Promise((ok, ko) => {
      if (window.Paddle) { ok(window.Paddle); return; }
      const s = document.createElement("script");
      s.src = "https://cdn.paddle.com/paddle/v2/paddle.js";
      s.onload = () => {
        try {
          if (cfg.env === "sandbox") window.Paddle.Environment.set("sandbox");
          window.Paddle.Initialize({
            token: cfg.client_token,
            eventCallback: (ev) => {
              if (ev && ev.name === "checkout.completed") {
                try { localStorage.setItem("is_pro_active_v1", "1"); } catch {}
                if (window.ISApp && window.ISApp.onProUnlocked) window.ISApp.onProUnlocked("web_paddle");
              }
            },
          });
          ok(window.Paddle);
        } catch (e) { ko(e); }
      };
      s.onerror = ko;
      document.head.appendChild(s);
    });
    return ready;
  }

  async function open(plan) {
    if (!hasCheckout(plan)) return false;
    const P = await loadSdk();
    P.Checkout.open({
      items: [{ priceId: cfg.prices[plan], quantity: 1 }],
      settings: { displayMode: "overlay", theme: "dark", locale: "en" },
      customData: { app: "insurescope", plan },
    });
    return true;
  }

  return { configure, hasCheckout, open };
})();
