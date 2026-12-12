// ===== 3D UNIVERSE (top of the page) =====
// Four views, each zooming out from the last: the Solar System, the Milky Way, the Local Group and the nearby galaxies.
// Planets sit where they really are today (orbits.js); galaxies and events sit at their catalogued positions (cosmos.js).
// Each view squashes distances differently so everything fits; directions are always real.
(async () => {
  const host = document.querySelector(".space"), hero = document.querySelector(".hero");
  let THREE, OrbitControls;
  try {
    THREE = await import("three");
    ({ OrbitControls } = await import("three/addons/controls/OrbitControls.js"));
  } catch { document.querySelector(".zoom").hidden = true; return; } // offline or blocked: the header still works, without 3D

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  host.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 3000);
  camera.position.set(0, 34, 78);
  const controls = new OrbitControls(camera, renderer.domElement);
  Object.assign(controls, { enableZoom: false, enablePan: false, enableDamping: true, rotateSpeed: 0.5,
    autoRotate: !calm, autoRotateSpeed: 0.25, minPolarAngle: 0.15, maxPolarAngle: 1.5 });
  controls.addEventListener("start", () => (goal.free = true)); // once you drag, the camera stops steering itself

  // ---- textures drawn in code, so nothing extra downloads ----
  const canvasTex = (w, h, draw) => { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  function texture(color, banded) {
    const base = new THREE.Color(color);
    return canvasTex(256, 128, (g) => {
      g.fillStyle = "#" + base.getHexString(); g.fillRect(0, 0, 256, 128);
      for (let i = 0; i < (banded ? 26 : 260); i++) {
        g.fillStyle = "#" + base.clone().offsetHSL(0, (Math.random() - 0.5) * 0.1, (Math.random() - 0.5) * (banded ? 0.22 : 0.16)).getHexString(); g.globalAlpha = banded ? 0.7 : 0.5;
        if (banded) g.fillRect(0, Math.random() * 128, 256, 2 + Math.random() * 9);
        else { g.beginPath(); g.ellipse(Math.random() * 256, Math.random() * 128, 3 + Math.random() * 14, 2 + Math.random() * 7, 0, 0, 7); g.fill(); }
      }
    });
  }
  const earthTexture = () => canvasTex(256, 128, (g) => {
    g.fillStyle = "#2a5fa8"; g.fillRect(0, 0, 256, 128);
    for (let i = 0; i < 40; i++) { g.fillStyle = Math.random() < 0.7 ? "#4d8a4a" : "#a99a63";
      g.beginPath(); g.ellipse(Math.random() * 256, 20 + Math.random() * 88, 4 + Math.random() * 18, 3 + Math.random() * 12, Math.random() * 3, 0, 7); g.fill(); }
    g.fillStyle = "rgba(255,255,255,.9)"; g.fillRect(0, 0, 256, 7); g.fillRect(0, 121, 256, 7);
  });
  const radial = (stops) => canvasTex(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    stops.forEach(([o, c]) => r.addColorStop(o, c)); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
  const sprite = (map, size, opacity = 1) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity }));
    s.scale.setScalar(size); return s; };
  const sunGlow = radial([[0, "rgba(255,230,170,1)"], [0.25, "rgba(255,190,90,.35)"], [1, "rgba(255,150,50,0)"]]);
  const dot = radial([[0, "rgba(255,255,255,1)"], [0.15, "rgba(255,255,255,.8)"], [0.4, "rgba(200,215,255,.15)"], [1, "rgba(200,215,255,0)"]]);
  // A face-on spiral galaxy: stars scattered along two log-spiral arms around a warm core.
  const spiralTex = canvasTex(256, 256, (g) => {
    const core = g.createRadialGradient(128, 128, 0, 128, 128, 60); core.addColorStop(0, "rgba(255,236,200,1)"); core.addColorStop(1, "rgba(255,200,140,0)");
    g.fillStyle = core; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 4500; i++) {
      const arm = i % 2, t = Math.random() * 3.4, r = 12 * Math.exp(0.33 * t) + (Math.random() - 0.5) * 9, a = t * 1.5 + arm * Math.PI + (Math.random() - 0.5) * 0.5;
      if (r > 120) continue;
      g.fillStyle = `rgba(${170 + Math.random() * 60},${190 + Math.random() * 50},255,${0.25 + Math.random() * 0.4})`;
      g.fillRect(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, 1.5, 1.5);
    }
  });
  const blobTex = radial([[0, "rgba(255,230,200,.95)"], [0.3, "rgba(255,210,170,.45)"], [1, "rgba(255,200,160,0)"]]);
  const dwarfTex = radial([[0, "rgba(210,220,255,.8)"], [0.4, "rgba(190,205,255,.25)"], [1, "rgba(190,205,255,0)"]]);
  const ringTex = canvasTex(128, 128, (g) => { g.strokeStyle = "rgba(255,210,120,1)"; g.lineWidth = 5; g.beginPath(); g.arc(64, 64, 54, 0, 7); g.stroke(); });

  // Background stars, shared by every view.
  const pts = (arr, color, size, opacity = 1, att = false) => { const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(arr, 3));
    return new THREE.Points(geo, new THREE.PointsMaterial({ color, size, sizeAttenuation: att, transparent: true, opacity, depthWrite: false })); };
  const starPos = [];
  for (let i = 0; i < 4000; i++) { const v = new THREE.Vector3().randomDirection().multiplyScalar(900 + Math.random() * 300); starPos.push(v.x, v.y, v.z); }
  scene.add(pts(starPos, 0xdfe6ff, 1.3));

  // ---- name tags that follow objects on screen ----
  const labels = document.querySelector(".labels"), tags = [];
  function tag(text, obj, level, r, cls = "") {
    const el = document.createElement("button");
    el.type = "button"; el.className = "pl " + cls; el.textContent = text; el.hidden = true;
    labels.appendChild(el); const t = { el, obj, level, r }; tags.push(t); return t;
  }

  // ======================= LEVEL 0: SOLAR SYSTEM =======================
  // 1 AU (Earth's distance) lands at 12 units, Neptune at about 56: distance to the power 0.45.
  const solar = new THREE.Group();
  const squash = (r) => 12 * Math.pow(r, 0.45);
  const AU = (p) => { const r = Math.hypot(p.x, p.y, p.z), k = squash(r) / r; return new THREE.Vector3(p.x * k, p.z * k, -p.y * k); };
  const sun = new THREE.Mesh(new THREE.SphereGeometry(2.4, 48, 24), new THREE.MeshBasicMaterial({ map: texture(0xffc261, false) }));
  const sunLight = new THREE.PointLight(0xfff1dd, 3, 0, 0);
  solar.add(sun, sprite(sunGlow, 10), sprite(sunGlow, 20, 0.35), sunLight, new THREE.AmbientLight(0x8090b0, 0.25));
  const belt = [];
  for (let i = 0; i < 1800; i++) { const r = squash(2.2 + Math.random()), a = Math.random() * 6.283; belt.push(Math.cos(a) * r, (Math.random() - 0.5) * 0.8, Math.sin(a) * r); }
  solar.add(pts(belt, 0x8a8070, 0.12, 0.6, true));
  const now = new Date();
  const bodies = PLANETS.map((p) => {
    const r = 0.35 + p.size * 0.33;
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 16),
      new THREE.MeshStandardMaterial({ map: p.name === "Earth" ? earthTexture() : texture(p.color, p.size > 1.5), roughness: 0.9 }));
    mesh.rotation.z = 0.3; solar.add(mesh);
    if (p.name === "Saturn") {
      const ring = new THREE.Mesh(new THREE.RingGeometry(r * 1.35, r * 2.3, 64), new THREE.MeshBasicMaterial({ color: 0xcdbb8e, side: THREE.DoubleSide, transparent: true, opacity: 0.55 }));
      ring.rotation.x = -Math.PI / 2 + 0.47; mesh.add(ring);
    }
    const days = 36525 * 360 / p.el[9], orbit = []; // one full orbit, traced across one orbital period
    for (let k = 0; k <= 256; k++) orbit.push(AU(planetPos(p, new Date(now.getTime() + (k / 256) * days * 86400000))));
    solar.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(orbit),
      new THREE.LineBasicMaterial({ color: p.name === "Earth" ? 0x6fa0e0 : 0xffffff, transparent: true, opacity: p.name === "Earth" ? 0.5 : 0.16 })));
    const b = { p, mesh, r };
    b.tag = tag(p.name === "Earth" ? "Earth · you are here" : p.name, mesh, 0, r, p.name === "Earth" ? "earth" : "");
    return b;
  });
  const earth = bodies[2];

  // ======================= LEVEL 1: MILKY WAY =======================
  // 1 kpc = 1.6 units, centered on the galactic center. Galactic x (toward the center) → three.js x, galactic z (up) → y.
  const gal = (p, k) => new THREE.Vector3(p.x * k, p.z * k, -p.y * k);
  const KPC1 = 2.2, center1 = gal(SGR_A, KPC1), at1 = (p) => gal(p, KPC1).sub(center1);
  const milky = new THREE.Group();
  { // The disk is a model drawn to scale in kpc: a bar and bulge, and four arms from 3 to 15 kpc (100,000 light-years across).
    const arr = [], colors = [], c = new THREE.Color();
    const sunAngle = Math.atan2(-center1.z, -center1.x);
    for (let i = 0; i < 42000; i++) {
      let x, y, z;
      if (i < 8000) { const r = Math.abs(randn()) * 1.3, a = Math.random() * 6.283; x = Math.cos(a) * r * 1.7; z = Math.sin(a) * r * 0.8; y = randn() * 0.45 / (1 + r * 0.5);
        const bar = 0.45; [x, z] = [x * Math.cos(bar) - z * Math.sin(bar), x * Math.sin(bar) + z * Math.cos(bar)]; c.setHSL(0.09, 0.7, 0.62 + Math.random() * 0.2); }
      else { const arm = i % 4, t = Math.random() * 3.2, r = 3.4 * Math.exp(0.46 * t) + randn() * 0.6, a = sunAngle + 0.55 + arm * Math.PI / 2 - t * 1.15 + randn() * 0.1;
        x = Math.cos(a) * r; z = Math.sin(a) * r; y = randn() * 0.12; c.setHSL(0.6 + Math.random() * 0.05, 0.5, 0.6 + Math.random() * 0.3);
        if (Math.random() < 0.08) c.setHSL(0.95, 0.7, 0.6); } // pink star-forming knots
      arr.push(x * KPC1, y * KPC1, z * KPC1); colors.push(c.r, c.g, c.b);
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(arr, 3)); geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    milky.add(new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.3, vertexColors: true, map: dot, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })));
    milky.add(sprite(blobTex, 6 * KPC1, 0.9));
  }
  function randn() { return Math.sqrt(-2 * Math.log(Math.random() || 1e-9)) * Math.cos(6.283 * Math.random()); }
  const sun1 = sprite(dot, 3); sun1.position.copy(at1({ x: 0, y: 0, z: 0 })); milky.add(sun1);
  const gc1 = new THREE.Object3D(); milky.add(gc1);
  const crab1 = sprite(dot, 1.2, 0.8); crab1.position.copy(at1(CRAB)); milky.add(crab1);
  tag("Sun · you are here", sun1, 1, 0.5, "earth"); tag("Sagittarius A* · galactic center", gc1, 1, 1.5); tag("Crab Nebula", crab1, 1, 0.3);
  ["Large Magellanic Cloud", "Small Magellanic Cloud", "Sagittarius Dwarf"].forEach((n) => {
    const g = find(n), s = sprite(dwarfTex, g.size * KPC1 * 1.6, 0.9); s.position.copy(at1(g.pos)); milky.add(s); g.at1 = s; tag(n, s, 1, g.size * 0.8);
  });

  // ======================= LEVEL 2: LOCAL GROUP =======================
  // 1 Mpc = 40 units, centered halfway between us and Andromeda. Galaxies are drawn 4 times larger than life to be visible.
  const KPC2 = 0.04, BIG2 = 4, center2 = gal(find("Andromeda (M31)").pos, KPC2).multiplyScalar(0.5);
  const at2 = (p) => gal(p, KPC2).sub(center2);
  const local = new THREE.Group();
  function disk(map, radius, tiltX, tiltZ, opacity = 1) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2), new THREE.MeshBasicMaterial({ map, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    m.rotation.set(-Math.PI / 2 + tiltX, 0, tiltZ); return m;
  }
  const mw2 = disk(spiralTex, 15 * KPC2 * BIG2 * 1.2, 0, 0); mw2.position.copy(at2({ x: 0, y: 0, z: 0 })); local.add(mw2);
  tag("Milky Way · you are here", mw2, 2, 0.8, "earth");
  GALAXIES.filter((g) => g.kpc < 1000 && g.kpc > 40).forEach((g) => {
    const r = g.size * KPC2 * BIG2;
    const o = g.kind === "spiral" ? disk(spiralTex, r * 1.2, ...g.tilt) : sprite(g.kind === "elliptical" ? blobTex : dwarfTex, Math.max(0.5, r * 2), 0.9);
    o.position.copy(at2(g.pos)); local.add(o); g.at2 = o;
    if (!g.minor) tag(g.name, o, 2, r * 0.6);
  });

  // ======================= LEVEL 3: NEARBY GALAXIES =======================
  // 1 Mpc = 2.2 units, centered on the Local Group. Galaxies drawn 40 times larger than life.
  const KPC3 = 0.0022, BIG3 = 40, at3 = (p) => gal(p, KPC3);
  const nearby = new THREE.Group();
  const lg3 = sprite(dwarfTex, 2.2); nearby.add(lg3); tag("Local Group · you are here", lg3, 3, 0.4, "earth");
  GALAXIES.filter((g) => g.kpc >= 1000).forEach((g) => {
    const p = at3(g.pos);
    if (g.kind === "cluster") { // a cloud of member galaxies around the cluster's center
      const o = new THREE.Object3D(); o.position.copy(p); nearby.add(o); g.at3 = o;
      for (let k = 0; k < g.members; k++) { const s = sprite(Math.random() < 0.5 ? blobTex : spiralTex, 0.35 + Math.random() * 0.6, 0.85);
        s.position.set(randn(), randn(), randn()).multiplyScalar(g.size * KPC3 * 0.45); o.add(s); }
      tag(g.name, o, 3, 2.5);
      return;
    }
    const r = g.size * KPC3 * BIG3;
    const o = g.kind === "spiral" ? disk(spiralTex, r * 1.2, ...g.tilt) : sprite(blobTex, r * 2, 0.95);
    o.position.copy(p); nearby.add(o); g.at3 = o; tag(g.name, o, 3, r * 0.5);
  });
  { const far = []; for (let i = 0; i < 2500; i++) { const v = new THREE.Vector3().randomDirection().multiplyScalar(110 + Math.random() * 140); far.push(v.x, v.y, v.z); }
    nearby.add(pts(far, 0xffe8d0, 0.5, 0.5, true)); } // faint, more distant galaxies as a backdrop

  // ---- the four views, and how each zooms out of the one before ----
  // anchor: where the previous view's center sits in this one. zoom: how much bigger this view starts when you zoom out to it.
  const LEVELS = [
    { group: solar, info: "The planets where they really are today. Drag to look around. Distances are compressed, directions are real." },
    { group: milky, anchor: sun1.position, zoom: 40, info: "Our galaxy, about 100,000 light-years across, with about 200 billion stars. The Sun sits 26,700 light-years from the center. The disk is a model; the labeled objects are at their measured positions." },
    { group: local, anchor: mw2.position, zoom: 10, info: "The Local Group: the Milky Way, Andromeda, Triangulum and dozens of small galaxies, all within about 5 million light-years. Positions are real; galaxies are drawn 4 times larger than life." },
    { group: nearby, anchor: new THREE.Vector3(), zoom: 24, info: "Our neighborhood out to 130 million light-years, with the Virgo and Fornax clusters. Positions are real; galaxies are drawn 40 times larger than life." },
  ];
  LEVELS.forEach((L, i) => { scene.add(L.group); L.group.traverse((o) => { if (o.material) o.material.userData.base = o.material.opacity; }); if (i) L.group.visible = false; });
  function look(i, scale, pos, alpha) { // place one view and fade it
    const g = LEVELS[i].group; g.visible = alpha > 0.002; g.scale.setScalar(scale); g.position.copy(pos);
    g.traverse((o) => { if (o.material) { o.material.opacity = o.material.userData.base * alpha; o.material.transparent = alpha < 1 || o.material.userData.base < 1; } });
    if (i === 0) sunLight.intensity = 3 * alpha;
  }

  // ---- camera goals: where the camera is steering, if anywhere ----
  let baseDist = 72;
  const goal = { target: new THREE.Vector3(), dist: 72, free: false, tilt: null };
  // tilt (optional): how far down from straight overhead to look, in radians
  function aim(target, dist, tilt = null) { goal.target.copy(target); goal.dist = dist; goal.tilt = tilt; goal.free = false; }

  // ---- UI ----
  const dateEl = document.querySelector(".when .date"), info = document.querySelector(".when .info");
  const ff = document.querySelector(".ff"), todayBtn = document.querySelector(".today"), zoomBtns = document.querySelectorAll(".zoom button");
  let level = 0, move = null, queue = [], afterMove = null;
  const say = (t) => (info.textContent = t);
  function setLevel(to, then) { // step one view at a time, so a long jump zooms through each view in turn
    const from = move ? move.to : level; // mid-zoom, plan from where this zoom will land
    queue = []; for (let i = from; i !== to;) { i += Math.sign(to - i); queue.push(i); }
    afterMove = then || null;
    zoomBtns.forEach((b) => b.setAttribute("aria-pressed", +b.dataset.level === to));
    beacon.visible = false; flyby.visible = false; lineup.visible = false;
    if (!move) next();
  }
  function next() {
    const to = queue.shift();
    if (to === undefined) { // arrived: run the event's "go there" step, or just show the view
      const d = afterMove; afterMove = null;
      if (d) d(); else { say(LEVELS[level].info); aim(new THREE.Vector3(), baseDist * (level === 1 ? 1.25 : 1), level === 1 ? 0.75 : null); } // the galaxy reads best from above
      return;
    }
    move = { from: level, to, t: 0 }; tags.forEach((t) => (t.el.hidden = true));
    aim(new THREE.Vector3(), baseDist);
    ff.hidden = todayBtn.hidden = true; dateEl.hidden = true;
  }
  zoomBtns.forEach((b) => b.addEventListener("click", () => setLevel(+b.dataset.level)));

  // time controls (Solar System view only)
  let t = now.getTime(), running = false;
  const fmt = new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", year: "numeric" }), KM = 149597870.7;
  function place() {
    const d = new Date(t);
    bodies.forEach((b) => b.mesh.position.copy(AU((b.au = planetPos(b.p, d)))));
    dateEl.textContent = (Math.abs(t - Date.now()) < 86400000 ? "Today, " : "") + fmt.format(d);
  }
  function describePlanet(b) {
    const e = earth.au, fromSun = Math.hypot(b.au.x, b.au.y, b.au.z);
    if (b === earth) return `Earth is ${fromSun.toFixed(3)} AU (${Math.round(fromSun * KM / 1e6)} million km) from the Sun. Sunlight takes ${(fromSun * 8.317).toFixed(1)} minutes to get here.`;
    const fromUs = Math.hypot(b.au.x - e.x, b.au.y - e.y, b.au.z - e.z), mins = fromUs * 8.317;
    return `${b.p.name} is ${fromSun.toFixed(2)} AU from the Sun and ${Math.round(fromUs * KM / 1e6).toLocaleString()} million km from Earth. Its light takes ${mins < 90 ? Math.round(mins) + " minutes" : (mins / 60).toFixed(1) + " hours"} to reach us.`;
  }
  bodies.forEach((b) => b.tag.el.addEventListener("click", () => { say(describePlanet(b)); aim(b.mesh.position, 30); }));
  ff.setAttribute("aria-pressed", "false");
  ff.addEventListener("click", () => { running = !running; ff.setAttribute("aria-pressed", running); });
  todayBtn.addEventListener("click", () => { t = Date.now(); running = false; ff.setAttribute("aria-pressed", "false"); place(); aim(new THREE.Vector3(), baseDist); say(LEVELS[0].info); });
  place();

  // clicking a galaxy's name flies to it and says how far away it is
  const distOf = (g) => ly(g.kpc);
  GALAXIES.forEach((g) => tags.filter((x) => x.obj === g.at1 || x.obj === g.at2 || x.obj === g.at3).forEach((x) =>
    x.el.addEventListener("click", () => { say(`${g.name}: ${distOf(g)} away.`); aim(x.obj.getWorldPosition(new THREE.Vector3()), x.level === 3 ? 30 : 26); })));
  tags.filter((x) => x.obj === gc1).forEach((x) => x.el.addEventListener("click", () => { say("Sagittarius A*, the 4-million-Sun black hole at the center of our galaxy, 26,700 light-years away."); aim(new THREE.Vector3(), 30); }));

  // ---- a pulsing ring that marks an event, and the asteroid marker near Earth ----
  const beacon = sprite(ringTex, 3); beacon.visible = false; scene.add(beacon);
  const flyby = sprite(ringTex, 1.6); flyby.visible = false; earth.mesh.add(flyby);
  const lineup = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineDashedMaterial({ color: 0xffd38a, dashSize: 0.8, gapSize: 0.6, transparent: true, opacity: 0.9 }));
  lineup.visible = false; solar.add(lineup);
  lineup.material.userData.base = 0.9; flyby.material.userData.base = 1; // added after the fade setup, so give them their full opacity here
  lineup.onBeforeRender = () => lineup.computeLineDistances(); // dashes need these after the points change
  function mark(obj, size) { beacon.visible = true; beacon.userData = { obj, size }; }

  // ---- events: live from NASA, worked out from the orbits, and famous ones from history ----
  const evList = document.querySelector(".ev-list"), evPanel = document.getElementById("events"), evToggle = document.querySelector(".ev-toggle");
  const openEvents = (open) => { evPanel.hidden = !open; evToggle.setAttribute("aria-expanded", open); };
  evToggle.addEventListener("click", () => openEvents(evPanel.hidden));
  document.querySelector(".ev-close").addEventListener("click", () => openEvents(false));
  function addEvent(e, first) {
    const li = document.createElement("li");
    li.innerHTML = "<span class='ev-tag'></span><b></b><span class='ev-when'></span><p></p><button type='button'>Go there</button>";
    li.querySelector(".ev-tag").textContent = e.tag; li.querySelector(".ev-tag").dataset.kind = e.tag;
    li.querySelector("b").textContent = e.title; li.querySelector(".ev-when").textContent = e.when; li.querySelector("p").textContent = e.text;
    li.querySelector("button").addEventListener("click", () => { openEvents(false); e.go(); say(e.text); }); // close the list so it doesn't cover the view
    first ? evList.prepend(li) : evList.appendChild(li);
  }
  // Upcoming oppositions: Earth passes between the planet and the Sun, so the planet is closest and brightest for the year.
  [3, 4, 5].map((i) => ({ b: bodies[i], d: nextOpposition(PLANETS[i], now) })).filter((x) => x.d).sort((a, b) => a.d - b.d).forEach(({ b, d }) => {
    const ep = planetPos(PLANETS[2], d), pp = planetPos(b.p, d), km = Math.hypot(ep.x - pp.x, ep.y - pp.y, ep.z - pp.z) * KM;
    addEvent({ tag: "Upcoming", title: `${b.p.name} at opposition`, when: fmt.format(d),
      text: `Earth passes directly between ${b.p.name} and the Sun, so ${b.p.name} is up all night and at its brightest for the year, ${Math.round(km / 1e6).toLocaleString()} million km away.`,
      go: () => setLevel(0, () => { t = d.getTime(); running = false; ff.setAttribute("aria-pressed", "false"); place();
        // draw the line-up: Sun, then Earth, then the planet, all in a row
        lineup.geometry.setFromPoints([new THREE.Vector3(), earth.mesh.position.clone(), b.mesh.position.clone().multiplyScalar(1.08)]); lineup.visible = true;
        aim(b.mesh.position.clone().multiplyScalar(0.5), Math.max(42, b.mesh.position.length() * 2.1), 0.55); mark(b.mesh, b.r * 4); }) });
  });
  FAMOUS.forEach((e) => addEvent({ tag: "Famous", ...e, go: () => setLevel(e.level, () => {
    const obj = e.at === "sgr" ? gc1 : e.at === "crab" ? crab1 : find(e.at)["at" + e.level];
    aim(obj.getWorldPosition(new THREE.Vector3()), e.level === 3 ? 28 : 24); mark(obj, e.level === 1 ? 4 : 5);
  }) }));
  // Live: the closest asteroid flyby still to come, from NASA's NeoWs feed. A daily GitHub Action
  // (.github/workflows/asteroids.yml) saves it as asteroids.json, so NASA's key never reaches the browser.
  (async () => {
    try {
      const r = await fetch("asteroids.json"); if (!r.ok) return;
      const f = (await r.json()).flybys.filter((x) => x.epoch > Date.now() - 86400000).sort((x, y) => x.km - y.km)[0];
      const when = new Date(f.epoch), name = f.name.replace(/[()]/g, "");
      addEvent({ tag: "Live", title: `Asteroid ${name} flies past Earth`, when: fmt.format(when),
        text: `It passes ${Math.round(f.km).toLocaleString()} km from Earth, ${f.lunar.toFixed(1)} times the Moon's distance, at ${f.kps.toFixed(1)} km a second. It is about ${Math.round(f.dmin)} to ${Math.round(f.dmax)} meters across. Data: NASA.`,
        go: () => setLevel(0, () => { t = when.getTime(); running = false; ff.setAttribute("aria-pressed", "false"); place(); aim(earth.mesh.position, 12); flyby.visible = true; }) }, true);
    } catch { /* no live event today; the others still show */ }
  })();

  // ---- sizing: on wide screens the view sits right of center, leaving room for the name ----
  function resize() {
    const w = host.clientWidth, h = host.clientHeight, wide = w > 900;
    renderer.setSize(w, h, false); camera.aspect = w / h;
    baseDist = wide ? 72 : w < 640 ? 125 : 95;
    if (!goal.dist || goal.target.lengthSq() === 0) goal.dist = baseDist;
    if (wide) camera.setViewOffset(w, h, -w * 0.17, 0, w, h); else if (w < 640) camera.setViewOffset(w, h, 0, -h * 0.12, w, h); else camera.clearViewOffset();
    camera.updateProjectionMatrix();
  }
  addEventListener("resize", resize); resize();
  camera.position.setLength(baseDist);

  // ---- draw loop, paused while the header is off screen ----
  let visible = true, last = performance.now();
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) { last = performance.now(); tick(); } }).observe(hero);
  const v = new THREE.Vector3(), smooth = (x) => x * x * (3 - 2 * x);
  function tick() {
    if (!visible) return;
    requestAnimationFrame(tick);
    const nowMs = performance.now(), dt = Math.min(0.05, (nowMs - last) / 1000); last = nowMs;
    if (running && level === 0) { t += 4 * 86400000; place(); }
    if (!calm) { bodies.forEach((b) => (b.mesh.rotation.y += 0.004)); sun.rotation.y += 0.0008; milky.rotation.y -= dt * 0.01; }

    if (move) { // zooming between two neighboring views
      move.t = Math.min(1, move.t + dt / (calm ? 0.01 : 1.5));
      const out = move.to > move.from, inner = Math.min(move.from, move.to), outer = inner + 1, L = LEVELS[outer];
      const w = out ? smooth(move.t) : 1 - smooth(move.t); // w = 1: the outer view fills the screen
      const so = Math.pow(L.zoom, 1 - w);
      look(outer, so, L.anchor.clone().multiplyScalar(-so * (1 - w)), Math.min(1, w * 1.4));
      look(inner, Math.pow(1 / L.zoom, w), L.anchor.clone().multiplyScalar(so * w), Math.max(0, 1 - w * 1.6));
      if (move.t === 1) { level = move.to; move = null; ff.hidden = todayBtn.hidden = dateEl.hidden = level !== 0; next(); }
    }
    if (!goal.free) { // steer toward the goal: slide the target, and move in or out to the goal distance
      const before = controls.target.clone();
      controls.target.lerp(goal.target, Math.min(1, dt * 3));
      camera.position.add(controls.target.clone().sub(before));
      const off = camera.position.clone().sub(controls.target), len = off.length();
      off.setLength(len + (goal.dist - len) * Math.min(1, dt * 2.5));
      if (goal.tilt !== null) { const sph = new THREE.Spherical().setFromVector3(off); sph.phi += (goal.tilt - sph.phi) * Math.min(1, dt * 2); off.setFromSpherical(sph); }
      camera.position.copy(controls.target).add(off);
    }
    if (beacon.visible) { const u = beacon.userData; u.obj.getWorldPosition(beacon.position); beacon.scale.setScalar(u.size * (1 + 0.25 * Math.sin(nowMs / 250))); }
    if (flyby.visible) flyby.scale.setScalar(1.6 + 0.4 * Math.sin(nowMs / 250));
    controls.update();
    renderer.render(scene, camera);

    const w = host.clientWidth, h = host.clientHeight, focal = h / (2 * Math.tan((camera.fov * Math.PI) / 360));
    tags.forEach((t) => { // keep each name beside its object
      const show = !move && t.level === level;
      if (!show) { t.el.hidden = true; return; }
      t.obj.getWorldPosition(v);
      const edge = (t.r * focal) / camera.position.distanceTo(v); // object radius in pixels
      v.project(camera);
      t.el.hidden = v.z > 1;
      t.el.style.transform = `translate(${((v.x + 1) / 2) * w + edge}px, ${((1 - v.y) / 2) * h}px)`;
    });
  }
  tick();
})();
