// ===== OPTIONS PRICER: BLACK-SCHOLES CHECKED BY MONTE CARLO =====
// European options, no dividends. The interest rate is fixed at R.
const R = 0.04;
const erf = (x) => { // Abramowitz-Stegun 7.1.26, max error 1.5e-7
  const s = Math.sign(x), t = 1 / (1 + 0.3275911 * Math.abs(x));
  return s * (1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x));
};
const N = (x) => 0.5 * (1 + erf(x / Math.SQRT2));
const pdf = (x) => Math.exp(-x * x / 2) / Math.sqrt(2 * Math.PI);

function bs(S, K, sigma, T, r = R) {
  const sq = sigma * Math.sqrt(T), d1 = (Math.log(S / K) + (r + sigma * sigma / 2) * T) / sq, d2 = d1 - sq, disc = Math.exp(-r * T);
  const decay = -S * pdf(d1) * sigma / (2 * Math.sqrt(T));
  return {
    call: S * N(d1) - K * disc * N(d2), put: K * disc * N(-d2) - S * N(-d1),
    callDelta: N(d1), putDelta: N(d1) - 1,
    gamma: pdf(d1) / (S * sq),
    vega: S * pdf(d1) * Math.sqrt(T) / 100,                       // per 1 vol point
    callTheta: (decay - r * K * disc * N(d2)) / 365,              // per day
    putTheta: (decay + r * K * disc * N(-d2)) / 365,
    callITM: N(d2), putITM: N(-d2),                               // risk-neutral chance of finishing in the money
  };
}

// ---- random draws, made once and reused (common random numbers) ----
function normals(n, seed) { // seeded so the picture is the same on every visit
  let a = seed >>> 0;
  const u = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const z = new Float64Array(n);
  for (let i = 0; i < n; i += 2) { const r = Math.sqrt(-2 * Math.log(u() || 1e-12)), th = 2 * Math.PI * u(); z[i] = r * Math.cos(th); if (i + 1 < n) z[i + 1] = r * Math.sin(th); }
  return z;
}
const SIMS = 20000, Z = normals(SIMS, 7);

// Price by simulation: end price S_T = S·exp((r − σ²/2)T + σ√T·Z), payoff discounted back to today. Returns price, standard error, share in the money.
function monteCarlo(kind, S, K, sigma, T, r = R) {
  const drift = (r - sigma * sigma / 2) * T, vol = sigma * Math.sqrt(T), disc = Math.exp(-r * T);
  let sum = 0, sum2 = 0, itm = 0;
  for (let i = 0; i < SIMS; i++) {
    const ST = S * Math.exp(drift + vol * Z[i]), pay = disc * Math.max(kind === "call" ? ST - K : K - ST, 0);
    sum += pay; sum2 += pay * pay; if (pay > 0) itm++;
  }
  const mean = sum / SIMS;
  return { price: mean, se: Math.sqrt((sum2 / SIMS - mean * mean) / SIMS), itm: itm / SIMS };
}

// self-check: Hull's textbook case, put-call parity, and the simulation landing within 4 standard errors of the formula
{ const v = bs(100, 100, 0.2, 1, 0.05);
  console.assert(Math.abs(v.call - 10.4506) < 1e-3, "BS call", v.call);
  console.assert(Math.abs(v.call - v.put - (100 - 100 * Math.exp(-0.05))) < 1e-9, "parity");
  for (const kind of ["call", "put"]) { const m = monteCarlo(kind, 100, 105, 0.25, 0.25), f = bs(100, 105, 0.25, 0.25)[kind];
    console.assert(Math.abs(m.price - f) < 4 * m.se, "MC vs BS", kind, m.price, f); } }

if (typeof document !== "undefined") {
  const box = document.getElementById("pricer");
  const val = (id) => +box.querySelector("#" + id).value;
  const out = (id, x) => { box.querySelector("#" + id).textContent = x; };
  const $ = (n, d = 2) => "$" + n.toFixed(d);
  const canvas = box.querySelector(".mc canvas"), g = canvas.getContext("2d");
  const PATHS = 160, STEPS = 64, walk = normals(PATHS * STEPS, 11); // the paths drawn on screen
  let kind = "call", reveal = 1;
  const css = getComputedStyle(document.documentElement), C = (v) => css.getPropertyValue(v).trim();

  box.querySelector(".kind").addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    kind = b.dataset.kind;
    box.querySelectorAll(".kind button").forEach((x) => x.setAttribute("aria-pressed", x === b));
    render();
  });

  function render() {
    const S = val("S"), K = val("K"), sigma = val("V") / 100, days = val("T"), T = days / 365;
    const v = bs(S, K, sigma, T), price = v[kind], mc = monteCarlo(kind, S, K, sigma, T), call = kind === "call";
    const even = call ? K + price : K - price;
    out("So", "$" + S); out("Ko", "$" + K); out("Vo", val("V") + "%"); out("To", days + (days === 1 ? " day" : " days"));

    box.querySelector(".plain").innerHTML = call
      ? `A <b>call</b> is the right to <b>buy</b> this stock for <b>$${K}</b> in ${days} days. It costs <b>${$(price)}</b> today. It pays only if the stock ends above $${K}, and you come out ahead above <b>${$(even)}</b>.`
      : `A <b>put</b> is the right to <b>sell</b> this stock for <b>$${K}</b> in ${days} days. It costs <b>${$(price)}</b> today. It pays only if the stock ends below $${K}, and you come out ahead below <b>${$(even)}</b>.`;
    box.querySelector(".mcnote").innerHTML =
      `<span class="gold">Gold paths</span> end in the money. Of ${SIMS.toLocaleString()} simulated futures, <b>${(mc.itm * 100).toFixed(1)}%</b> end ${call ? "above" : "below"} $${K}. `
      + `Average payout, discounted to today: <b>${$(mc.price)} ± ${mc.se.toFixed(2)}</b>. Black-Scholes formula: <b>${$(price)}</b>.`;

    const delta = v[kind + "Delta"], theta = v[kind + "Theta"], itm = v[kind + "ITM"];
    const rows = [
      ["Delta", delta.toFixed(3), `Moves about ${$(Math.abs(delta))} ${delta >= 0 ? "up" : "down"} when the stock rises $1.`],
      ["Gamma", v.gamma.toFixed(4), `Delta shifts by ${v.gamma.toFixed(3)} for each $1 the stock moves.`],
      ["Vega", v.vega.toFixed(3), `Gains ${$(v.vega)} if volatility rises one point.`],
      ["Theta", theta.toFixed(3), `${theta < 0 ? "Loses" : "Gains"} ${$(Math.abs(theta))} a day as expiry gets closer.`],
      ["In the money", (itm * 100).toFixed(1) + "%", "Chance it pays anything at expiry, under the pricing measure."],
    ];
    box.querySelector(".greeks").innerHTML = rows.map(([k, n, why]) => `<div><dt>${k}</dt><dd>${n}</dd><p>${why}</p></div>`).join("");
    draw(S, K, sigma, T, even);
  }

  function draw(S, K, sigma, T, even) {
    const r = devicePixelRatio || 1, w = canvas.clientWidth, h = canvas.clientHeight;
    if (canvas.width !== Math.round(w * r)) { canvas.width = Math.round(w * r); canvas.height = Math.round(h * r); }
    g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, w, h);
    const histW = Math.min(90, w * 0.2), L = 38, Rt = w - histW - 8, top = 10, bot = h - 24;
    // price range: the middle ~99% of where the stock could end, plus the strike
    const m = Math.log(S) + (R - sigma * sigma / 2) * T, s = sigma * Math.sqrt(T);
    const lo = Math.min(K, Math.exp(m - 2.6 * s), S) * 0.97, hi = Math.max(K, Math.exp(m + 2.6 * s), S) * 1.03;
    const y = (p) => bot - ((p - lo) / (hi - lo)) * (bot - top), x = (k) => L + (k / STEPS) * (Rt - L);
    const call = kind === "call", inMoney = (p) => (call ? p > K : p < K);
    g.font = "11px " + C("--font"); g.fillStyle = C("--muted"); g.textBaseline = "middle";
    // price gridlines
    const stepP = [1, 2, 5, 10, 20, 25, 50, 100].find((d) => (hi - lo) / d <= 5) || 100;
    g.strokeStyle = C("--line"); g.lineWidth = 1;
    for (let p = Math.ceil(lo / stepP) * stepP; p <= hi; p += stepP) { g.beginPath(); g.moveTo(L, y(p)); g.lineTo(Rt, y(p)); g.stroke(); g.fillText("$" + p, 2, y(p)); }
    g.textBaseline = "alphabetic"; g.fillText("today", L, h - 6); g.textAlign = "right"; g.fillText("expiry", Rt, h - 6); g.textAlign = "left";
    // paths, out-of-the-money ones first so gold sits on top
    const dt = T / STEPS, drift = (R - sigma * sigma / 2) * dt, vol = sigma * Math.sqrt(dt), upto = Math.max(1, Math.round(STEPS * reveal));
    const ends = [];
    for (let pass = 0; pass < 2; pass++) {
      for (let p = 0; p < PATHS; p++) {
        let lnS = Math.log(S); const pts = [S];
        for (let k = 0; k < STEPS; k++) { lnS += drift + vol * walk[p * STEPS + k]; pts.push(Math.exp(lnS)); }
        const gold = inMoney(pts[STEPS]);
        if (pass === 0) ends.push(pts[STEPS]);
        if (gold !== (pass === 1)) continue;
        g.strokeStyle = gold ? "oklch(82% 0.13 75 / .45)" : "oklch(72% 0.03 260 / .22)"; g.lineWidth = gold ? 1.2 : 1;
        g.beginPath(); g.moveTo(x(0), y(pts[0]));
        for (let k = 1; k <= upto; k++) g.lineTo(x(k), y(pts[k]));
        g.stroke();
      }
    }
    // histogram of all 20,000 end prices, on its side at the right
    const bins = 40, counts = new Array(bins).fill(0), drift2 = (R - sigma * sigma / 2) * T, vol2 = sigma * Math.sqrt(T);
    for (let i = 0; i < SIMS; i++) { const b = Math.floor(((S * Math.exp(drift2 + vol2 * Z[i]) - lo) / (hi - lo)) * bins); if (b >= 0 && b < bins) counts[b]++; }
    const most = Math.max(...counts), bh = (bot - top) / bins;
    if (reveal === 1) counts.forEach((c, b) => {
      const mid = lo + ((b + 0.5) / bins) * (hi - lo);
      g.fillStyle = inMoney(mid) ? "oklch(82% 0.13 75 / .75)" : "oklch(72% 0.03 260 / .45)";
      g.fillRect(Rt + 8, bot - (b + 1) * bh + 0.5, (c / most) * (histW - 4), bh - 1);
    });
    // strike and break-even lines
    // Both labels sit at the right on a dark backing: the higher line's label above it, the lower one's below, so they never overlap.
    const line = (p, color, dash, label, above) => {
      g.strokeStyle = color; g.setLineDash(dash); g.lineWidth = 1.5; g.beginPath(); g.moveTo(L, y(p)); g.lineTo(w, y(p)); g.stroke(); g.setLineDash([]);
      const tw = g.measureText(label).width, ty = y(p) + (above ? -10 : 10);
      g.fillStyle = "oklch(13% 0.025 270 / .85)"; g.fillRect(Rt - tw - 10, ty - 8, tw + 8, 16);
      g.fillStyle = color; g.textBaseline = "middle"; g.textAlign = "right"; g.fillText(label, Rt - 6, ty); g.textAlign = "left"; g.textBaseline = "alphabetic";
    };
    const showEven = even > lo && even < hi;
    line(K, C("--accent"), [6, 4], "strike $" + K, !(showEven && call));
    if (showEven) line(even, C("--fg"), [2, 4], "break-even " + $(even), call);
    g.fillStyle = C("--fg"); g.beginPath(); g.arc(x(0), y(S), 4, 0, 7); g.fill();
  }

  box.addEventListener("input", render);
  addEventListener("resize", render);
  render();
  // the first time the pricer scrolls into view, the futures fan out from today to expiry
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    reveal = 0; render();
    new IntersectionObserver(([e], o) => {
      if (!e.isIntersecting) return; o.disconnect();
      const t0 = performance.now();
      (function grow(now) { reveal = Math.min(1, (now - t0) / 1400); render(); if (reveal < 1) requestAnimationFrame(grow); })(t0);
    }, { threshold: 0.4 }).observe(canvas);
  }
}
