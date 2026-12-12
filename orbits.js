// ===== WHERE THE PLANETS ARE ON ANY DATE =====
// Uses NASA JPL's published orbital elements (Standish, "Keplerian Elements for Approximate Positions of the Major Planets",
// valid 1800 to 2050, good to well under a degree). No API call needed: the orbits are known, so we solve Kepler's equation here.
// Each row: a (AU), e, I, L, long. of perihelion, long. of node (degrees), then the same six as change per century.
const PLANETS = [
  { name: "Mercury", color: 0x9a948c, size: 0.38, el: [0.38709927, 0.20563593, 7.00497902, 252.2503235, 77.45779628, 48.33076593, 0.00000037, 0.00001906, -0.00594749, 149472.67411175, 0.16047689, -0.12534081] },
  { name: "Venus", color: 0xe6c88f, size: 0.95, el: [0.72333566, 0.00677672, 3.39467605, 181.9790995, 131.60246718, 76.67984255, 0.0000039, -0.00004107, -0.0007889, 58517.81538729, 0.00268329, -0.27769418] },
  { name: "Earth", color: 0x4f8fd6, size: 1, el: [1.00000261, 0.01671123, -0.00001531, 100.46457166, 102.93768193, 0, 0.00000562, -0.00004392, -0.01294668, 35999.37244981, 0.32327364, 0] },
  { name: "Mars", color: 0xc8643c, size: 0.53, el: [1.52371034, 0.0933941, 1.84969142, -4.55343205, -23.94362959, 49.55953891, 0.00001847, 0.00007882, -0.00813131, 19140.30268499, 0.44441088, -0.29257343] },
  { name: "Jupiter", color: 0xd9b48a, size: 3.2, el: [5.202887, 0.04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909, -0.00011607, -0.00013253, -0.00183714, 3034.74612775, 0.21252668, 0.20469106] },
  { name: "Saturn", color: 0xe3cf9a, size: 2.7, el: [9.53667594, 0.05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448, -0.0012506, -0.00050991, 0.00193609, 1222.49362201, -0.41897216, -0.28867794] },
  { name: "Uranus", color: 0x9fd6dc, size: 1.9, el: [19.18916464, 0.04725744, 0.77263783, 313.23810451, 170.9542763, 74.01692503, -0.00196176, -0.00004397, -0.00242939, 428.48202785, 0.40805281, 0.04240589] },
  { name: "Neptune", color: 0x4f6fd6, size: 1.85, el: [30.06992276, 0.00859048, 1.77004347, -55.12002969, 44.96476227, 131.78422574, 0.00026291, 0.00005105, 0.00035372, 218.45945325, -0.32241464, -0.00508664] },
];
const RAD = Math.PI / 180;

// Heliocentric ecliptic position in AU: {x, y, z}. x points to the spring equinox, z is "up" out of Earth's orbital plane.
function planetPos(p, date) {
  const T = (date.getTime() / 86400000 + 2440587.5 - 2451545) / 36525; // centuries since J2000
  const [a, e, I, L, wb, O] = p.el.slice(0, 6).map((v, i) => v + p.el[i + 6] * T);
  const w = (wb - O) * RAD, Om = O * RAD, inc = I * RAD;
  const M = ((((L - wb) % 360) + 540) % 360 - 180) * RAD;
  let E = M + e * Math.sin(M);
  for (let k = 0; k < 8; k++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E)); // Newton's method on Kepler's equation
  const xp = a * (Math.cos(E) - e), yp = a * Math.sqrt(1 - e * e) * Math.sin(E);
  const cw = Math.cos(w), sw = Math.sin(w), cO = Math.cos(Om), sO = Math.sin(Om), cI = Math.cos(inc), sI = Math.sin(inc);
  return {
    x: (cw * cO - sw * sO * cI) * xp + (-sw * cO - cw * sO * cI) * yp,
    y: (cw * sO + sw * cO * cI) * xp + (-sw * sO + cw * cO * cI) * yp,
    z: sw * sI * xp + cw * sI * yp,
  };
}

// self-check against real events: at an opposition the outer planet sits in the same direction from the Sun as Earth.
{ const lon = (p, d) => { const q = planetPos(PLANETS[p], new Date(d)); return Math.atan2(q.y, q.x) / RAD; };
  const gap = (a, b) => Math.abs(((a - b + 540) % 360) - 180);
  console.assert(gap(lon(2, "2025-01-16"), lon(3, "2025-01-16")) < 1.5, "Mars opposition Jan 2025");
  console.assert(gap(lon(2, "2024-12-07"), lon(4, "2024-12-07")) < 1.5, "Jupiter opposition Dec 2024");
  console.assert(gap(lon(2, "2025-09-21"), lon(5, "2025-09-21")) < 1.5, "Saturn opposition Sep 2025");
  console.assert(Math.abs(Math.hypot(...Object.values(planetPos(PLANETS[2], new Date("2025-01-04")))) - 0.9833) < 0.001, "Earth perihelion distance"); }

if (typeof module !== "undefined") module.exports = { PLANETS, planetPos };
