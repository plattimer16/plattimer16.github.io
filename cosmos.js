// ===== THE UNIVERSE AROUND US: real positions of galaxies and famous events =====
// Each object is given the way astronomers catalogue it: sky position (right ascension in hours, declination in degrees)
// and distance. galactic() turns that into x, y, z in kiloparsecs around the Sun, with x toward the Milky Way's center
// and z out of the galaxy's disk. 1 kpc = 3,262 light-years.

// Standard J2000 rotation from equatorial (sky) coordinates to galactic coordinates.
const EQ2GAL = [[-0.0548755604, -0.8734370902, -0.4838350155], [0.4941094279, -0.44482963, 0.7469822445], [-0.867666149, -0.1980763734, 0.4559837762]];
function galactic(raH, decD, kpc) {
  const ra = raH * 15 * Math.PI / 180, dec = decD * Math.PI / 180;
  const e = [Math.cos(dec) * Math.cos(ra), Math.cos(dec) * Math.sin(ra), Math.sin(dec)];
  const [x, y, z] = EQ2GAL.map((row) => row[0] * e[0] + row[1] * e[1] + row[2] * e[2]);
  return { x: x * kpc, y: y * kpc, z: z * kpc };
}
const ra = (h, m, s = 0) => h + m / 60 + s / 3600, dec = (d, m) => Math.sign(d || 1) * (Math.abs(d) + m / 60);
const ly = (kpc) => kpc < 1000 ? Math.round(kpc * 3.2616).toLocaleString() + ",000 light-years" : (kpc * 3.2616 / 1000).toFixed(kpc < 3000 ? 1 : 0) + " million light-years";

// kind: spiral, dwarf, elliptical or cluster. size: rough radius in kpc.
const GALAXIES = [
  // Milky Way satellites (Milky Way view and Local Group view)
  { name: "Large Magellanic Cloud", ra: ra(5, 23, 35), dec: dec(-69, 45), kpc: 50, kind: "dwarf", size: 5 },
  { name: "Small Magellanic Cloud", ra: ra(0, 52, 45), dec: dec(-72, 49), kpc: 61, kind: "dwarf", size: 3 },
  { name: "Sagittarius Dwarf", ra: ra(18, 55), dec: dec(-30, 29), kpc: 20, kind: "dwarf", size: 2.5 },
  // Local Group
  { name: "Andromeda (M31)", ra: ra(0, 42, 44), dec: dec(41, 16), kpc: 765, kind: "spiral", size: 23, tilt: [1.35, 0.6] },
  { name: "Triangulum (M33)", ra: ra(1, 33, 51), dec: dec(30, 39), kpc: 840, kind: "spiral", size: 9, tilt: [0.9, 2.1] },
  { name: "M32", ra: ra(0, 42, 42), dec: dec(40, 52), kpc: 763, kind: "elliptical", size: 1.5, minor: true },
  { name: "M110", ra: ra(0, 40, 22), dec: dec(41, 41), kpc: 824, kind: "elliptical", size: 2.5, minor: true },
  { name: "NGC 6822", ra: ra(19, 44, 57), dec: dec(-14, 48), kpc: 500, kind: "dwarf", size: 2 },
  { name: "IC 10", ra: ra(0, 20, 17), dec: dec(59, 18), kpc: 660, kind: "dwarf", size: 1.5, minor: true },
  { name: "IC 1613", ra: ra(1, 4, 48), dec: dec(2, 7), kpc: 730, kind: "dwarf", size: 2 },
  { name: "WLM", ra: ra(0, 1, 58), dec: dec(-15, 27), kpc: 930, kind: "dwarf", size: 2 },
  { name: "Leo I", ra: ra(10, 8, 28), dec: dec(12, 18), kpc: 254, kind: "dwarf", size: 1, minor: true },
  { name: "Fornax Dwarf", ra: ra(2, 39, 59), dec: dec(-34, 27), kpc: 147, kind: "dwarf", size: 1.5, minor: true },
  // Nearby galaxies and clusters (Nearby galaxies view)
  { name: "M81 and M82", ra: ra(9, 55, 33), dec: dec(69, 4), kpc: 3600, kind: "spiral", size: 14, tilt: [0.8, 0.4] },
  { name: "Centaurus A", ra: ra(13, 25, 28), dec: dec(-43, 1), kpc: 3800, kind: "elliptical", size: 15 },
  { name: "Sculptor Galaxy", ra: ra(0, 47, 33), dec: dec(-25, 17), kpc: 3500, kind: "spiral", size: 14, tilt: [1.4, 1] },
  { name: "Pinwheel (M101)", ra: ra(14, 3, 13), dec: dec(54, 21), kpc: 6900, kind: "spiral", size: 26, tilt: [0.2, 1] },
  { name: "Whirlpool (M51)", ra: ra(13, 29, 53), dec: dec(47, 12), kpc: 8600, kind: "spiral", size: 12, tilt: [0.4, 2] },
  { name: "Sombrero (M104)", ra: ra(12, 39, 59), dec: dec(-11, 37), kpc: 9600, kind: "spiral", size: 15, tilt: [1.45, 0.3] },
  { name: "Virgo Cluster", ra: ra(12, 30, 49), dec: dec(12, 23), kpc: 16500, kind: "cluster", size: 1500, members: 70 },
  { name: "Fornax Cluster", ra: ra(3, 38, 29), dec: dec(-35, 27), kpc: 19000, kind: "cluster", size: 700, members: 25 },
  { name: "NGC 4993", ra: ra(13, 9, 48), dec: dec(-23, 23), kpc: 40000, kind: "elliptical", size: 10 },
];
GALAXIES.forEach((g) => (g.pos = galactic(g.ra, g.dec, g.kpc)));
const SGR_A = galactic(ra(17, 45, 40), dec(-29, 0), 8.18); // the black hole at the Milky Way's center
const CRAB = galactic(ra(5, 34, 32), dec(22, 1), 2);
const find = (n) => GALAXIES.find((g) => g.name === n);

// Famous events, each tied to a place in one of the views. level: 1 Milky Way, 2 Local Group, 3 Nearby galaxies.
const FAMOUS = [
  { title: "First picture of a black hole", when: "April 2019", level: 3, at: "Virgo Cluster",
    text: "The Event Horizon Telescope photographed the black hole at the heart of M87, in the Virgo Cluster. It weighs 6.5 billion Suns and sits 54 million light-years away." },
  { title: "Two neutron stars collide", when: "August 2017", level: 3, at: "NGC 4993",
    text: "LIGO and Virgo caught gravitational waves from two neutron stars merging in galaxy NGC 4993, 130 million light-years away. Telescopes then saw the flash. It showed that collisions like this forge gold and platinum." },
  { title: "Supernova in the Pinwheel Galaxy", when: "May 2023", level: 3, at: "Pinwheel (M101)",
    text: "SN 2023ixf, a massive star exploding 21 million light-years away. It was the closest of its kind in a decade, bright enough for backyard telescopes." },
  { title: "Supernova in M82", when: "January 2014", level: 3, at: "M81 and M82",
    text: "SN 2014J, found by students in a class at University College London. A white dwarf exploding 11.5 million light-years away, the closest of its type in decades." },
  { title: "Supernova 1987A", when: "February 1987", level: 2, at: "Large Magellanic Cloud",
    text: "The closest supernova seen since the telescope was invented, 168,000 light-years away in the Large Magellanic Cloud. Detectors on Earth caught 25 of its neutrinos." },
  { title: "Our own black hole, imaged", when: "May 2022", level: 1, at: "sgr",
    text: "Sagittarius A*, the 4-million-Sun black hole at the center of the Milky Way, 26,700 light-years away, photographed by the Event Horizon Telescope." },
  { title: "The supernova of 1054", when: "July 1054", level: 1, at: "crab",
    text: "Chinese astronomers recorded a new star bright enough to see in daylight for 23 days. Its remains are the Crab Nebula, 6,500 light-years away, with a pulsar spinning 30 times a second at its heart." },
  { title: "Andromeda meets the Milky Way", when: "In about 4.5 billion years", level: 2, at: "Andromeda (M31)",
    text: "Andromeda is coming toward us at 110 km a second. The two galaxies will merge into one large elliptical galaxy. Stars are so far apart that almost none will collide." },
];

// Next opposition of an outer planet: Earth passes between it and the Sun, so it is closest and brightest. Uses orbits.js.
function nextOpposition(planet, from) {
  const lon = (p, d) => { const q = planetPos(p, d); return Math.atan2(q.y, q.x); };
  const gap = (d) => { let g = lon(planet, d) - lon(PLANETS[2], d); return Math.atan2(Math.sin(g), Math.cos(g)); };
  let prev = gap(from);
  for (let k = 1; k < 900; k++) {
    const d = new Date(from.getTime() + k * 86400000), g = gap(d);
    if (prev > 0 && g <= 0 && prev - g < 1) return d; // Earth's faster orbit overtakes the planet
    prev = g;
  }
}

// self-checks: the galactic center and Andromeda land where catalogues put them, and a known Mars opposition is found
{ const deg = (p) => [((Math.atan2(p.y, p.x) * 180) / Math.PI + 360) % 360, (Math.asin(p.z / Math.hypot(p.x, p.y, p.z)) * 180) / Math.PI];
  const [l0, b0] = deg(SGR_A), [l1, b1] = deg(find("Andromeda (M31)").pos);
  console.assert((l0 > 359.5 || l0 < 0.5) && Math.abs(b0) < 0.5, "Sgr A* at galactic center", l0, b0);
  console.assert(Math.abs(l1 - 121.17) < 0.5 && Math.abs(b1 + 21.57) < 0.5, "M31 galactic coordinates", l1, b1);
  if (typeof PLANETS !== "undefined") { const d = nextOpposition(PLANETS[3], new Date("2024-12-01"));
    console.assert(d && Math.abs(d - new Date("2025-01-16")) < 3 * 86400000, "Mars opposition Jan 2025", d); } }

if (typeof module !== "undefined") module.exports = { GALAXIES, FAMOUS, SGR_A, CRAB, galactic, nextOpposition, ly };
