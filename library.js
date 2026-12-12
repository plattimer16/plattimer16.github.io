// ===== 3D LIBRARY =====
// An open-air gallery on a platform in space: a long aisle between rows of bookcases, no ceiling, a great spiral galaxy rising
// at the far end. My books (BOOKS in script.js) stand cover-forward on lit stands along the aisle.
// Drag to look around, click the floor to walk, and click a book (or its button below) to walk up and take it down.
(async () => {
  const lib = document.querySelector(".lib"), host = lib.querySelector(".room"), card = lib.querySelector(".card"), browse = lib.querySelector(".browse");
  const isbn = (b) => (b.isbn || "").replace(/[^0-9X]/gi, "");
  // Covers come from the covers/ folder (named by ISBN) when there; otherwise from Open Library, which pages on claude.ai can't reach.
  const coverUrl = (b) => "https://covers.openlibrary.org/b/isbn/" + isbn(b) + "-L.jpg?default=false";
  const localCover = (b) => "covers/" + isbn(b) + ".jpg";
  const COLORS = ["#2E4A62", "#6A3B33", "#3D5A45", "#5A4A6E", "#7A5A2E", "#3B4250"];
  let open = -1, show = () => {}, hide = () => {};

  // ---- the info card and the row of book buttons (these also work without 3D) ----
  function fillCard(i) {
    const b = BOOKS[i];
    card.innerHTML = "<img alt=''><span class='now' hidden>Reading now</span><h3></h3><p class='a'></p><p class='n'></p>"
      + "<p><a target='_blank' rel='noopener'>Find it on Goodreads</a></p>"
      + "<div class='row'><button type='button' data-go='-1'>‹ Previous</button><button type='button' data-go='1'>Next ›</button><button type='button' data-go='0'>Put it back</button></div>";
    const img = card.querySelector("img");
    img.onerror = () => { img.onerror = null; img.src = coverUrl(b); };
    img.src = localCover(b);
    card.querySelector("img").alt = b.title + " cover";
    card.querySelector(".now").hidden = !b.reading;
    card.querySelector("h3").textContent = b.title;
    card.querySelector(".a").textContent = b.author;
    card.querySelector(".n").textContent = b.note;
    card.querySelector("a").href = "https://www.goodreads.com/search?q=" + encodeURIComponent(isbn(b) || b.title);
    card.hidden = false;
    browse.querySelectorAll("button").forEach((x, j) => x.setAttribute("aria-pressed", i === j));
  }
  card.addEventListener("click", (e) => {
    const go = e.target.closest("[data-go]")?.dataset.go;
    if (go === undefined) return;
    if (+go === 0) hide(); else show((open + +go + BOOKS.length) % BOOKS.length);
  });
  BOOKS.forEach((b, i) => {
    const btn = document.createElement("button");
    btn.type = "button"; btn.textContent = b.title;
    btn.addEventListener("click", () => (open === i ? hide() : show(i)));
    browse.appendChild(btn);
  });
  const flat = () => { lib.classList.add("flat"); show = (i) => { open = i; fillCard(i); }; hide = () => { open = -1; card.hidden = true;
    browse.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", false)); }; show(0); };

  let THREE, OrbitControls;
  try {
    THREE = await import("three");
    ({ OrbitControls } = await import("three/addons/controls/OrbitControls.js"));
  } catch { return flat(); }

  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true }); } catch { return flat(); } // no WebGL on this device
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  host.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b0d16);
  scene.fog = new THREE.Fog(0x0b0d16, 22, 70);
  const camera = new THREE.PerspectiveCamera(55, 1, 0.05, 600);
  const EYE = 1.75, START = new THREE.Vector3(0, EYE, 9.5);
  camera.position.copy(START);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, EYE, START.z - 0.5); // a target just ahead of the eyes, so dragging turns your head
  // Negative speed: dragging moves the view with your hand, like a 360° photo.
  Object.assign(controls, { enableZoom: false, enablePan: false, enableDamping: true, rotateSpeed: -0.35,
    minPolarAngle: Math.PI / 2 - 0.55, maxPolarAngle: Math.PI / 2 + 0.4 });

  const canvasTex = (w, h, draw) => { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); return t; };
  const radial = (stops) => canvasTex(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    stops.forEach(([o, c]) => r.addColorStop(o, c)); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
  const glowSprite = (map, size, opacity = 1) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity, fog: false }));
    s.scale.setScalar(size); return s; };
  const randn = () => Math.sqrt(-2 * Math.log(Math.random() || 1e-9)) * Math.cos(6.283 * Math.random());

  // ======== the open sky: stars all round, a great spiral galaxy rising at the far end, and faint nebulae ========
  const sky = [];
  for (let i = 0; i < 5000; i++) { const v = new THREE.Vector3().randomDirection().multiplyScalar(300); if (v.y < -40) v.y *= -0.3; sky.push(v.x, v.y, v.z); }
  const skyGeo = new THREE.BufferGeometry(); skyGeo.setAttribute("position", new THREE.Float32BufferAttribute(sky, 3));
  scene.add(new THREE.Points(skyGeo, new THREE.PointsMaterial({ color: 0xdfe6ff, size: 1.5, sizeAttenuation: false, fog: false })));
  const galaxyTex = canvasTex(512, 512, (g) => {
    const core = g.createRadialGradient(256, 256, 0, 256, 256, 110); core.addColorStop(0, "rgba(255,240,210,1)"); core.addColorStop(0.4, "rgba(255,200,150,.5)"); core.addColorStop(1, "rgba(255,180,120,0)");
    g.fillStyle = core; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 22000; i++) {
      const arm = i % 2, t = Math.random() * 3.6, r = 24 * Math.exp(0.33 * t) + randn() * 10, a = t * 1.55 + arm * Math.PI + randn() * 0.2;
      if (r > 250) continue;
      const pink = Math.random() < 0.05;
      g.fillStyle = pink ? "rgba(255,140,190,.7)" : `rgba(${170 + Math.random() * 70},${190 + Math.random() * 50},255,${0.15 + Math.random() * 0.35})`;
      g.fillRect(256 + Math.cos(a) * r, 256 + Math.sin(a) * r, pink ? 2.5 : 1.6, pink ? 2.5 : 1.6);
    }
  });
  const galaxy = new THREE.Mesh(new THREE.PlaneGeometry(150, 150), new THREE.MeshBasicMaterial({ map: galaxyTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide }));
  galaxy.position.set(10, 38, -190); galaxy.rotation.set(0.9, 0.2, 0.4); scene.add(galaxy);
  [[0x6a3fa0, -120, 20, -160, 140], [0x2a5a9a, 140, 30, -120, 160], [0xa04a6a, -60, 60, 120, 120]].forEach(([c, x, y, z, s]) => {
    const col = new THREE.Color(c), neb = glowSprite(radial([[0, `rgba(${col.r * 255 | 0},${col.g * 255 | 0},${col.b * 255 | 0},.35)`], [1, "rgba(0,0,0,0)"]]), s, 0.8);
    neb.position.set(x, y, z); scene.add(neb);
  });

  // ======== light ========
  scene.add(new THREE.HemisphereLight(0x8a9ad0, 0x3a2414, 1.0), new THREE.AmbientLight(0xffe6c8, 0.18));
  const starlight = new THREE.DirectionalLight(0xb8c8ff, 0.5); starlight.position.set(10, 30, -40); scene.add(starlight);

  // ======== the platform: a long gallery with an aisle down the middle ========
  const ROWS = 10, GAP = 4.2, AISLE = 2.3, LEN = 7, H = 4.2, FAR = -4 - (ROWS - 1) * GAP; // stacks run from z = -4 to FAR
  const floorTex = canvasTex(512, 512, (g) => {
    for (let i = 0; i < 16; i++) { g.fillStyle = `hsl(25, 35%, ${12 + Math.random() * 6}%)`; g.fillRect(i * 32, 0, 32, 512); }
    g.strokeStyle = "rgba(0,0,0,.35)"; g.lineWidth = 2;
    for (let i = 0; i <= 16; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32, 512); g.stroke(); }
    for (let i = 0; i < 40; i++) { g.beginPath(); const x = (Math.random() * 16 | 0) * 32, y = Math.random() * 512; g.moveTo(x, y); g.lineTo(x + 32, y); g.stroke(); }
  });
  floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping; floorTex.repeat.set(6, 14);
  const W2 = 13, Z0 = 16, Z1 = FAR - 8; // platform edges
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W2 * 2, Z0 - Z1), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.6, metalness: 0.1 }));
  floor.rotation.x = -Math.PI / 2; floor.position.z = (Z0 + Z1) / 2; scene.add(floor);
  const rugTex = canvasTex(128, 1024, (g) => {
    g.fillStyle = "#141b33"; g.fillRect(0, 0, 128, 1024); g.strokeStyle = "#b8924a"; g.lineWidth = 4; g.strokeRect(8, 8, 112, 1008);
    g.fillStyle = "#e8d6a8"; g.strokeStyle = "rgba(232,214,168,.45)"; g.lineWidth = 1;
    for (let c = 0; c < 14; c++) { let x = 30 + Math.random() * 68, y = 40 + c * 70; g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 4; k++) { x = Math.min(110, Math.max(18, x + (Math.random() - 0.5) * 40)); y += (Math.random() - 0.3) * 22; g.lineTo(x, y); g.fillRect(x - 1.5, y - 1.5, 3, 3); } g.stroke(); }
  });
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(2.6, Z0 - Z1 - 6), new THREE.MeshStandardMaterial({ map: rugTex, roughness: 0.95, emissive: 0x1a2240, emissiveIntensity: 0.6 }));
  rug.rotation.x = -Math.PI / 2; rug.position.set(0, 0.01, (Z0 + Z1) / 2 - 1); scene.add(rug);

  const wood = new THREE.MeshStandardMaterial({ color: 0x3a2416, roughness: 0.7 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xb8924a, metalness: 0.8, roughness: 0.35 });
  const box = new THREE.BoxGeometry(1, 1, 1);
  const part = (mat, sx, sy, sz, x, y, z) => { const m = new THREE.Mesh(box, mat); m.scale.set(sx, sy, sz); m.position.set(x, y, z); scene.add(m); return m; };
  // a brass rail round the edge of the platform, so you know where it ends
  [[0, Z1, W2 * 2, 0.06], [0, Z0, W2 * 2, 0.06]].forEach(([x, z, sx, sz]) => part(brass, sx, 0.05, sz, x, 1, z));
  [-W2, W2].forEach((x) => part(brass, 0.06, 0.05, Z0 - Z1, x, 1, (Z0 + Z1) / 2));
  for (let z = Z1; z <= Z0; z += 3) [-W2, W2].forEach((x) => part(brass, 0.05, 1, 0.05, x, 0.5, z));
  for (let x = -W2; x <= W2; x += 3) [Z1, Z0].forEach((z) => part(brass, 0.05, 1, 0.05, x, 0.5, z));

  // stacks: double-sided bookcases either side of the aisle, filled with spines on both faces
  const PLANKS = [0.08, 0.9, 1.72, 2.54, 3.36], spines = [];
  for (let k = 0; k < ROWS; k++) for (const side of [-1, 1]) {
    const cx = side * (AISLE / 2 + 0.3 + LEN / 2), cz = -4 - k * GAP;
    part(wood, LEN, H, 0.06, cx, H / 2, cz);
    [-1, 1].forEach((e) => part(wood, 0.1, H, 0.9, cx + e * LEN / 2, H / 2, cz));
    PLANKS.forEach((y) => part(wood, LEN, 0.06, 0.9, cx, y, cz));
    part(wood, LEN + 0.25, 0.14, 1.02, cx, H, cz);
    for (const face of [-1, 1]) PLANKS.forEach((y0, s) => {
      const room = (PLANKS[s + 1] || H) - y0 - 0.08;
      for (let x = -LEN / 2 + 0.08; x < LEN / 2 - 0.1;) {
        const w = 0.06 + Math.random() * 0.08;
        if (Math.random() < 0.035) { x += 0.15; continue; } // the odd gap
        const h = room * (0.68 + Math.random() * 0.3), d = 0.34 + Math.random() * 0.08;
        spines.push([cx + x + w / 2, y0 + 0.03 + h / 2, cz + face * (0.03 + d / 2), w, h, d]);
        x += w + 0.004;
      }
    });
  }
  const spineTex = canvasTex(32, 256, (g) => { g.fillStyle = "#fff"; g.fillRect(0, 0, 32, 256); g.fillStyle = "#c9a557";
    [22, 30, 226, 234].forEach((y) => g.fillRect(0, y, 32, 3)); g.fillStyle = "rgba(0,0,0,.12)"; g.fillRect(0, 0, 4, 256); g.fillRect(28, 0, 4, 256); });
  const spineMesh = new THREE.InstancedMesh(box, new THREE.MeshStandardMaterial({ map: spineTex, roughness: 0.7 }), spines.length);
  const LEATHER = [0x5b2a24, 0x2e3f5a, 0x34482f, 0x6b4a26, 0x3e2b4a, 0x7a6a4a, 0x22303a, 0x8a3a2a, 0x4a4a4a, 0x2a4a48];
  const m4 = new THREE.Matrix4(), q0 = new THREE.Quaternion(), col = new THREE.Color();
  spines.forEach(([x, y, z, w, h, d], i) => {
    spineMesh.setMatrixAt(i, m4.compose(new THREE.Vector3(x, y, z), q0, new THREE.Vector3(w, h, d)));
    spineMesh.setColorAt(i, col.setHex(LEATHER[(Math.random() * LEATHER.length) | 0]).offsetHSL(0, 0, (Math.random() - 0.5) * 0.08));
  });
  scene.add(spineMesh);

  // floating lanterns over the aisle
  const lanternGlow = radial([[0, "rgba(255,225,170,1)"], [0.2, "rgba(255,200,130,.5)"], [1, "rgba(255,180,100,0)"]]);
  const lanterns = [];
  for (let k = 0; k < ROWS; k += 1) {
    const l = new THREE.Group(); l.position.set((k % 2 ? 1 : -1) * 0.6, 3.6 + Math.random() * 0.6, -2 - k * GAP);
    l.add(new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffe2b0 })), glowSprite(lanternGlow, 1.1));
    if (k % 2 === 0) l.add(new THREE.PointLight(0xffc98a, 10, 14, 1.5));
    scene.add(l); lanterns.push(l);
  }

  // drifting motes of dust
  const dust = new Float32Array(600 * 3);
  for (let i = 0; i < 600; i++) dust.set([(Math.random() - 0.5) * 4, Math.random() * 4, 4 - Math.random() * 46], i * 3);
  const dustGeo = new THREE.BufferGeometry(); dustGeo.setAttribute("position", new THREE.BufferAttribute(dust, 3));
  const mote = radial([[0, "rgba(255,255,255,1)"], [1, "rgba(255,255,255,0)"]]);
  scene.add(new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: 0xffe2b0, size: 0.03, map: mote, transparent: true, opacity: 0.6, depthWrite: false })));

  // ======== my books, cover forward on lit stands along the aisle ========
  const loader = new THREE.TextureLoader().setCrossOrigin("anonymous");
  const plainCover = (b, i) => canvasTex(400, 600, (g) => { // used when Open Library has no cover
    g.fillStyle = COLORS[i % COLORS.length]; g.fillRect(0, 0, 400, 600);
    g.strokeStyle = "#c9a557"; g.lineWidth = 6; g.strokeRect(24, 24, 352, 552);
    g.fillStyle = "#f3ead8"; g.textAlign = "center"; g.font = "600 40px Georgia, serif";
    const lines = [""]; b.title.split(" ").forEach((w) => { if ((lines.at(-1) + " " + w).length > 14) lines.push(w); else lines[lines.length - 1] = (lines.at(-1) + " " + w).trim(); });
    lines.forEach((l, k) => g.fillText(l, 200, 200 + k * 50)); g.font = "28px Georgia, serif"; g.fillText(b.author, 200, 500);
  });
  const pages = new THREE.MeshStandardMaterial({ color: 0xeae0c8, roughness: 0.9 });
  const STAND = 1.05;
  const books = BOOKS.map((b, i) => {
    const side = i % 2 ? 1 : -1, z = -4 - Math.floor(i / 2) * GAP * 1.0 - (i % 2) * GAP * 0.5; // staggered down the aisle
    const x = side * (AISLE / 2 + 0.05);
    part(wood, 0.55, STAND, 0.55, x, STAND / 2, z); part(brass, 0.62, 0.04, 0.62, x, STAND, z);
    const front = new THREE.MeshStandardMaterial({ map: plainCover(b, i), roughness: 0.55, emissive: 0xffffff, emissiveIntensity: 0 });
    const useCover = (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy();
      front.map = t; front.emissiveMap = t; front.needsUpdate = true; };
    if (isbn(b)) loader.load(localCover(b), useCover, undefined, () => loader.load(coverUrl(b), useCover));
    const back = new THREE.MeshStandardMaterial({ color: COLORS[i % COLORS.length], roughness: 0.6 });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.86, 1.3, 0.12), [pages, back, pages, pages, front, back]);
    // face across the aisle, turned toward the entrance, leaning back a touch
    mesh.rotation.set(-0.12, -side * (Math.PI / 2 - 0.75), 0, "YXZ");
    mesh.position.set(x, STAND + 0.67, z);
    scene.add(mesh);
    const lamp = new THREE.PointLight(0xffd9a0, 5, 3.5, 1.5); lamp.position.set(x - side * 0.8, 2.9, z + 0.6); scene.add(lamp);
    const facing = new THREE.Vector3(0, 0, 1).applyEuler(mesh.rotation);
    mesh.userData = { i, front, home: mesh.position.clone(), homeQ: mesh.quaternion.clone(), facing, lift: 0 };
    return mesh;
  });

  // ======== moving about: walking, turning, and taking a book down ========
  const ease = (x) => 1 - Math.pow(1 - x, 3);
  let fly = null, walk = null, hover = null;
  const lookDir = () => controls.target.clone().sub(camera.position).normalize();
  function walkTo(pos, dir, done) { // glide to pos while turning to face dir
    walk = { p0: camera.position.clone(), p1: pos, d0: lookDir(), d1: dir.clone().normalize(), t: 0, done };
    controls.enabled = false;
  }
  function flyTo(book, toPos, toQ, done) { fly = { book, p0: book.position.clone(), q0: book.quaternion.clone(), p1: toPos, q1: toQ, t: 0, done }; }
  function inFront() { // a spot in front of your eyes, left of the card on wide screens
    const dir = lookDir(); dir.y = 0; dir.normalize();
    const right = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0, 1, 0)), wide = host.clientWidth > 760;
    const p = camera.position.clone().addScaledVector(dir, 1.9).addScaledVector(right, wide ? -0.5 : 0); p.y = EYE + (wide ? -0.05 : 0.3);
    const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(p, camera.position.clone().setY(p.y), new THREE.Vector3(0, 1, 0)));
    return { p, q: q.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI, 0))) }; // lookAt aims -z; the cover is +z
  }
  function putBack(then) {
    if (open < 0) { then && then(); return; }
    const b = books[open]; open = -1; card.hidden = true;
    browse.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", false));
    flyTo(b, b.userData.home.clone(), b.userData.homeQ.clone(), () => { controls.enabled = true; then && then(); });
  }
  show = (i) => putBack(() => { // walk up the aisle to stand in front of the book, then take it down
    const u = books[i].userData, stand = u.home.clone().addScaledVector(u.facing, 2.1); stand.y = EYE; stand.x = Math.max(-0.8, Math.min(0.8, stand.x));
    walkTo(stand, u.home.clone().setY(EYE).sub(stand), () => { open = i; const { p, q } = inFront(); flyTo(books[i], p, q); fillCard(i); });
  });
  hide = () => putBack();
  function walkFloor(point) { // click the floor to walk there (along the aisle and the open ends of the platform)
    const inStacks = point.z < -3 && point.z > FAR - 1;
    const x = inStacks ? Math.max(-0.8, Math.min(0.8, point.x)) : Math.max(-W2 + 1, Math.min(W2 - 1, point.x));
    const to = new THREE.Vector3(x, EYE, Math.max(Z1 + 1.5, Math.min(Z0 - 1, point.z)));
    const dir = to.clone().sub(camera.position); dir.y = 0;
    walkTo(to, dir.lengthSq() > 0.01 ? dir : lookDir());
  }

  // ---- pointer: hover lifts a book, a click (not a drag) takes it down or walks you across the floor ----
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), canvas = renderer.domElement;
  const cast = (e, objs) => { const r = canvas.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera); return ray.intersectObjects(objs)[0]; };
  let downAt = null;
  canvas.addEventListener("pointermove", (e) => { hover = fly || walk ? null : cast(e, books)?.object; canvas.classList.toggle("point", !!hover); });
  canvas.addEventListener("pointerdown", (e) => (downAt = [e.clientX, e.clientY]));
  canvas.addEventListener("pointerup", (e) => {
    if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 6 || fly || walk) return;
    const b = cast(e, books)?.object;
    if (b && b.userData.i !== open) return show(b.userData.i);
    if (open >= 0) return hide();
    const f = cast(e, [floor, rug]); if (f) walkFloor(f.point);
  });
  addEventListener("keydown", (e) => { if (e.key === "Escape" && open >= 0) hide(); });
  lib.querySelector(".entrance").addEventListener("click", () => putBack(() => walkTo(START.clone(), new THREE.Vector3(0, 0, -1))));

  function resize() {
    const w = host.clientWidth, h = host.clientHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w < 640 ? 72 : 58; camera.updateProjectionMatrix();
  }
  addEventListener("resize", resize); resize();

  // ======== draw loop, paused while the library is off screen ========
  let visible = false, last = performance.now();
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) { last = performance.now(); tick(); } }).observe(lib);
  function tick() {
    if (!visible) return;
    requestAnimationFrame(tick);
    const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (walk) {
      walk.t = Math.min(1, walk.t + dt / (calm ? 0.01 : Math.max(0.7, walk.p0.distanceTo(walk.p1) / 6)));
      const k = ease(walk.t), d = walk.d0.clone().lerp(walk.d1, k).normalize();
      camera.position.lerpVectors(walk.p0, walk.p1, k);
      camera.position.y = EYE + (calm ? 0 : Math.abs(Math.sin(k * Math.PI * walk.p0.distanceTo(walk.p1) / 1.4)) * 0.03); // a gentle step
      controls.target.copy(camera.position).addScaledVector(d, 0.5);
      if (walk.t === 1) { const done = walk.done; walk = null; controls.enabled = true; done && done(); }
    }
    if (fly) {
      fly.t = Math.min(1, fly.t + dt / (calm ? 0.01 : 0.85));
      const k = ease(fly.t);
      fly.book.position.lerpVectors(fly.p0, fly.p1, k).y += Math.sin(Math.PI * k) * 0.25; // a little arc on the way
      fly.book.quaternion.slerpQuaternions(fly.q0, fly.q1, k);
      if (fly.t === 1) { const d = fly.done; fly = null; d && d(); }
    }
    if (open >= 0 && !fly) controls.enabled = false;
    books.forEach((b) => { // hovered books lean forward off their stand and glow a little
      const u = b.userData, want = b === hover && u.i !== open ? 1 : 0;
      u.lift += (want - u.lift) * Math.min(1, dt * 10);
      u.front.emissiveIntensity = u.lift * 0.12;
      if (fly && fly.book === b) return;
      if (u.i === open) b.position.y = inFront().p.y + (calm ? 0 : Math.sin(now / 900) * 0.03);
      else b.position.copy(u.home).addScaledVector(u.facing, u.lift * 0.18).add(new THREE.Vector3(0, u.lift * 0.08, 0));
    });
    if (!calm) {
      lanterns.forEach((l, i) => (l.position.y += Math.sin(now / 1400 + i) * 0.0015));
      galaxy.rotation.z += dt * 0.004;
      for (let i = 1; i < dust.length; i += 3) { dust[i] += dt * 0.04; if (dust[i] > 4) dust[i] = 0; }
      dustGeo.attributes.position.needsUpdate = true;
    }
    controls.update();
    renderer.render(scene, camera);
  }
})();
