// ===== LIVE BLACK-SCHOLES PRICER =====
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
  return {
    call: S * N(d1) - K * disc * N(d2),
    put: K * disc * N(-d2) - S * N(-d1),
    delta: N(d1),
    gamma: pdf(d1) / (S * sq),
    vega: S * pdf(d1) * Math.sqrt(T) / 100,                                       // per 1 vol point
    theta: (-S * pdf(d1) * sigma / (2 * Math.sqrt(T)) - r * K * disc * N(d2)) / 365, // call, per day
  };
}

// self-check: Hull's textbook case, and put-call parity
{ const v = bs(100, 100, 0.2, 1, 0.05);
  console.assert(Math.abs(v.call - 10.4506) < 1e-3, "BS call", v.call);
  console.assert(Math.abs(v.call - v.put - (100 - 100 * Math.exp(-0.05))) < 1e-9, "parity"); }

if (typeof document !== "undefined") {
  const box = document.getElementById("pricer");
  const val = (id) => +box.querySelector("#" + id).value;
  const out = (id, x) => { box.querySelector("#" + id).textContent = x; };
  const svg = box.querySelector("svg"), W = 400, H = 200, lo = 50, hi = 150, P = 6;

  function render() {
    const S = val("S"), K = val("K"), sigma = val("V") / 100, T = val("T") / 365, v = bs(S, K, sigma, T);
    out("So", "$" + S); out("Ko", "$" + K); out("Vo", val("V") + "%"); out("To", val("T") + "d");
    out("call", "$" + v.call.toFixed(2)); out("put", "$" + v.put.toFixed(2));
    out("delta", v.delta.toFixed(3)); out("gamma", v.gamma.toFixed(4));
    out("vega", v.vega.toFixed(3)); out("theta", v.theta.toFixed(3));
    // chart: call value and payoff at expiry across stock prices lo..hi
    const top = hi - K + 10, x = (s) => P + (s - lo) / (hi - lo) * (W - 2 * P), y = (c) => H - P - c / top * (H - 2 * P);
    let curve = "", pay = "";
    for (let s = lo; s <= hi; s += 1) {
      curve += (s === lo ? "M" : "L") + x(s).toFixed(1) + " " + y(bs(s, K, sigma, T).call).toFixed(1);
      pay += (s === lo ? "M" : "L") + x(s).toFixed(1) + " " + y(Math.max(s - K, 0)).toFixed(1);
    }
    svg.querySelector(".curve").setAttribute("d", curve);
    svg.querySelector(".pay").setAttribute("d", pay);
    const dot = svg.querySelector(".dot"); dot.setAttribute("cx", x(S)); dot.setAttribute("cy", y(v.call));
  }
  box.addEventListener("input", render);
  render();
}
