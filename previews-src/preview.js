import * as THREE from 'three';

// ---------- helpers ----------
const CH = 30, CAP_BIOME = 16, SPEED = 24;
const rng = (k) => { let a = (k * 2654435761 + 1013904223) >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const cx = (s) => 16 * Math.sin(s / 95) + 8 * Math.sin(s / 41 + 1);
const cy = (s) => -0.2 * s;
const sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const BIOMES = ['Pine Forest', 'Neon City', 'Red Desert', 'Beach Coast', 'Mountain Pass'];
const lum = (hex) => { const c = new THREE.Color(hex); return 0.3 * c.r + 0.59 * c.g + 0.11 * c.b; };

function groundY(b, s, lat) {
  const a = Math.abs(lat), far = sm(8, 45, a);
  let y = -0.1;
  if (b === 0) y += far * 2.5 * Math.sin(s * 0.05 + lat * 0.1);
  if (b === 2) y += far * 3 * Math.sin(s * 0.03 + lat * 0.07) + far * 1.5;
  if (b === 3) y += lat > 9 ? -sm(9, 24, lat) * 4 : 0;
  if (b === 4) y += far * (14 + 12 * Math.sin(s * 0.02 + lat * 0.05));
  if (b === 1) y += 0;
  return cy(s) + y;
}
const biomeOf = (k) => Math.floor(k / CAP_BIOME) % 5;
const chasmChunk = (k) => k % 11 === 10;
const GROUND = ['#3f8f3a', '#5d6070', '#e0a85a', '#f0dc9b', '#8a8a8f'];

// events (deterministic) for autopilot
const eventCache = new Map();
function eventsOf(k) {
  if (eventCache.has(k)) return eventCache.get(k);
  const r = rng(k + 7), s0 = k * CH, ev = [];
  if (chasmChunk(k)) { /* ramp in previous chunk */ }
  else if (k % 11 === 9) ev.push({ t: 'ramp', s0: s0 + 14, s1: s0 + 24, lat: 0, big: true });
  else if (k > 2) {
    const v = r();
    if (v < 0.22) ev.push({ t: 'ramp', s0: s0 + 8, s1: s0 + 16, lat: 0 });
    else if (v < 0.45) ev.push({ t: 'rail', s0: s0 + 6, s1: s0 + 24, lat: r() < 0.5 ? -2.4 : 2.4 });
    else if (v < 0.6) ev.push({ t: 'cone', s0: s0 + 15, s1: s0 + 16, lat: r() < 0.5 ? -1.5 : 1.5 });
  }
  eventCache.set(k, ev); return ev;
}

// ---------- styles ----------
const toonGrad = (() => { const d = new Uint8Array([70, 70, 70, 255, 170, 170, 170, 255, 255, 255, 255, 255]); const t = new THREE.DataTexture(d, 3, 1); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const gray = (hex, lo = 0.12, hi = 0.95) => { const l = Math.min(1, Math.max(0, (lum(hex) - 0.1) / 0.8)); const v = lo + (hi - lo) * l; return new THREE.Color(v, v, v); };
const neonEdge = (hex) => { const hsl = {}; new THREE.Color(hex).getHSL(hsl); const hues = [0.5, 0.88, 0.14, 0.75]; const h = hues[Math.floor(hsl.h * 4.99) % 4]; return new THREE.Color().setHSL(h, 1, 0.58); };
const skyLerp = (day, dusk, night, e) => { const c = new THREE.Color(); if (e > 0.3) return c.set(day); if (e > 0) return c.set(dusk).lerp(new THREE.Color(day), e / 0.3); if (e > -0.3) return c.set(dusk).lerp(new THREE.Color(night), -e / 0.3); return c.set(night); };

const STYLES = {
  cel: { name: 'Cel shaded', lit: true, edge: () => new THREE.Color('#14141c'), mat: (h) => new THREE.MeshToonMaterial({ color: h, gradientMap: toonGrad }), sky: (e) => skyLerp('#6ec6ff', '#ff9560', '#101638', e), sun: '#fff1a8', moon: '#e8f0ff', road: '#4a4d63', desc: 'Bold ink outlines, 3-step toon shading' },
  neon: { name: 'Laser neon', lit: false, edge: (h, k) => (k === 'road' ? new THREE.Color('#00f0ff') : neonEdge(h)), wire: true, wireCol: '#ff2fd0', mat: () => new THREE.MeshBasicMaterial({ color: '#0d0220' }), sky: (e) => skyLerp('#2d0b5e', '#7a1670', '#07000f', e), sun: '#ff2a9d', moon: '#00f0ff', road: '#0d0220', stars: true, desc: 'Synthwave grid, glowing edges, giant sun' },
  flat: { name: 'Flat minimal', lit: false, edge: null, mat: (h) => new THREE.MeshLambertMaterial({ color: h, flatShading: true }), sky: (e) => skyLerp('#bfe8ff', '#ffc6a0', '#222a4a', e), sun: '#ffd84a', moon: '#ffffff', road: '#555b6e', lit2: true, desc: 'Simple shapes, flat colours, no outlines' },
  bw: { name: 'Black & white', lit: true, edge: () => new THREE.Color('#000'), mat: (h) => new THREE.MeshToonMaterial({ color: gray(h, 0.1, 1), gradientMap: toonGrad }), sky: (e) => { const c = skyLerp('#e8e8e8', '#909090', '#0a0a0a', e); const g = lum(c); return new THREE.Color(g, g, g); }, sun: '#ffffff', moon: '#ffffff', road: '#2a2a2a', gray: true, desc: 'High contrast noir, film grain' },
  sketch: { name: 'Pencil sketch', lit: false, edge: () => new THREE.Color('#2b2b2b'), wire: true, wireCol: '#b9b3a6', mat: (h) => { const v = 0.86 + 0.12 * lum(h); return new THREE.MeshBasicMaterial({ color: new THREE.Color(v, v * 0.985, v * 0.94) }); }, sky: (e) => skyLerp('#f6f1e6', '#e3d9c6', '#a8a396', e), sun: '#f6f1e6', moon: '#f6f1e6', road: '#e4dfd2', sunEdge: true, paper: true, desc: 'Graphite lines on paper' },
  pixel: { name: 'Pixel retro', lit: true, edge: null, scale: 0.22, mat: (h) => new THREE.MeshToonMaterial({ color: h, gradientMap: toonGrad }), sky: (e) => skyLerp('#5fb4ff', '#ff8a4a', '#0c1030', e), sun: '#ffe066', moon: '#e8f0ff', road: '#4a4d63', desc: 'Low-res chunky pixels, like an arcade cab' },
  blue: { name: 'Blueprint', lit: false, edge: () => new THREE.Color('#d6ebff'), wire: true, wireCol: '#3f7fe0', mat: (h) => { const v = 0.28 + 0.1 * lum(h); return new THREE.MeshBasicMaterial({ color: new THREE.Color(0.05, v * 0.5, 0.2 + v * 0.8) }); }, sky: (e) => skyLerp('#0b3d91', '#0a3180', '#04153d', e), sun: '#d6ebff', moon: '#d6ebff', road: '#0a2f7a', desc: 'White technical lines on blueprint blue' },
};

// ---------- scene ----------
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(62, 1, 0.3, 600);
scene.fog = new THREE.Fog('#000', 40, 190);
const ambient = new THREE.AmbientLight('#fff', 0.6), sunLight = new THREE.DirectionalLight('#fff', 1);
scene.add(ambient, sunLight);
const world = new THREE.Group(); scene.add(world);
const sunMesh = new THREE.Mesh(new THREE.CircleGeometry(30, 32), new THREE.MeshBasicMaterial({ fog: false, depthWrite: false }));
const moonMesh = new THREE.Mesh(new THREE.CircleGeometry(16, 32), new THREE.MeshBasicMaterial({ fog: false, depthWrite: false }));
sunMesh.renderOrder = moonMesh.renderOrder = -1; scene.add(sunMesh, moonMesh);
const starPts = (() => { const p = []; for (let i = 0; i < 260; i++) { const a = Math.random() * 6.28, b = Math.random() * 1.3 + 0.1, r = 450; p.push(Math.cos(a) * Math.cos(b) * r, Math.sin(b) * r, Math.sin(a) * Math.cos(b) * r); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); return new THREE.Points(g, new THREE.PointsMaterial({ size: 2, color: '#fff', fog: false, sizeAttenuation: false })); })();
scene.add(starPts);
const rain = (() => { const n = 260, p = new Float32Array(n * 6); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); const l = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#cfe0ff', transparent: true, opacity: 0.4 })); l.frustumCulled = false; l.visible = false; const o = []; for (let i = 0; i < n; i++) o.push([(Math.random() - 0.5) * 40, Math.random() * 20, (Math.random() - 0.5) * 50]); scene.add(l); return { l, o, p, n }; })();

let style = STYLES.cel, styleId = 'cel';
const matCache = {};
function getMat(h, kind) {
  const key = styleId + h + kind;
  if (matCache[key]) return matCache[key];
  let m;
  if (style.wire && (kind === 'ground' || kind === 'water')) m = new THREE.MeshBasicMaterial({ color: kind === 'water' ? (styleId === 'neon' ? '#00f0ff' : style.wireCol) : style.wireCol, wireframe: true });
  else if (kind === 'road') { m = style.mat(h); if (styleId === 'cel' || styleId === 'flat' || styleId === 'pixel') m.color.set(style.road); else if (styleId === 'bw') m.color.set(style.road); else if (styleId === 'blue' || styleId === 'neon' || styleId === 'sketch') m.color.set(style.road); }
  else m = style.mat(h);
  if (style.sunEdge === undefined) { /* noop */ }
  return (matCache[key] = m);
}
const lineMats = {};
const getLineMat = (c) => lineMats[c.getHexString()] || (lineMats[c.getHexString()] = new THREE.LineBasicMaterial({ color: c }));
const edgeGeo = new WeakMap();
function applyStyle(o) {
  const u = o.userData; if (!u.kind) return;
  if (u.kind === 'line') { o.material = getLineMat(style.edge ? style.edge(u.hex, 'road') : new THREE.Color(0, 0, 0)); o.visible = !!style.edge; return; }
  o.material = getMat(u.hex, u.kind);
  const old = o.children.find((c) => c.userData.isEdge); if (old) o.remove(old);
  if (style.edge && (u.kind === 'prop' || u.kind === 'skater')) {
    let g = edgeGeo.get(o.geometry); if (!g) { g = new THREE.EdgesGeometry(o.geometry, 25); edgeGeo.set(o.geometry, g); }
    const e = new THREE.LineSegments(g, getLineMat(style.edge(u.hex, u.kind))); e.userData.isEdge = true; o.add(e);
  }
}
const reg = (o, hex, kind) => { o.userData.hex = hex; o.userData.kind = kind; applyStyle(o); return o; };

function strip(b, sList, lats, pit, yfn) {
  const pos = [], idx = [], W = lats.length;
  sList.forEach((s) => lats.forEach((l) => { let y = yfn ? yfn(s, l) : groundY(b, s, l); if (pit && s > pit[0] - 0.01 && s < pit[1] + 0.01 && Math.abs(l) <= 7.5) y -= 26; pos.push(cx(s) + l, y, -s); }));
  for (let i = 0; i < sList.length - 1; i++) for (let j = 0; j < W - 1; j++) { const a = i * W + j, c = a + W; idx.push(a, a + 1, c, a + 1, c + 1, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const G = { cone: new THREE.ConeGeometry(1, 1, 7), box: new THREE.BoxGeometry(1, 1, 1), cyl: new THREE.CylinderGeometry(1, 1, 1, 6), ramp: (() => { const g = new THREE.BufferGeometry(); const v = [-1, 0, 0, 1, 0, 0, -1, 0, -1, 1, 0, -1, -1, 1, -1, 1, 1, -1]; g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex([0, 1, 5, 0, 5, 4, 0, 4, 2, 1, 3, 5, 2, 4, 5, 2, 5, 3, 0, 2, 3, 0, 3, 1]); g.computeVertexNormals(); return g; })(), sph: new THREE.SphereGeometry(1, 8, 6) };
const prop = (geo, hex, x, y, z, sx, sy, sz, parent, ry) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial()); m.position.set(x, y, z); m.scale.set(sx, sy, sz); if (ry) m.rotation.y = ry; parent.add(m); return reg(m, hex, 'prop'); };

const chunks = new Map();
function buildChunk(k) {
  const grp = new THREE.Group(), s0 = k * CH, s1 = s0 + CH, b = biomeOf(k), r = rng(k + 99), pit = chasmChunk(k) ? [s0 + 5, s0 + 25] : null;
  const sl = [0, 5, 10, 15, 20, 25, 30].map((v) => s0 + v);
  const gl = [-80, -45, -22, -10, -7, 7, 10, 22, 45, 80];
  const gm = new THREE.Mesh(strip(b, sl, gl, pit), new THREE.MeshBasicMaterial()); grp.add(reg(gm, GROUND[b], 'ground'));
  if (b === 3) { const wm = new THREE.Mesh(strip(b, sl, [22, 50, 90], null, (s) => cy(s) - 2), new THREE.MeshBasicMaterial()); grp.add(reg(wm, '#2a9bd8', 'water')); }
  const ranges = pit ? [[s0, s0 + 5], [s0 + 25, s1]] : [[s0, s1]];
  ranges.forEach(([a, c]) => {
    const ss = []; for (let s = a; s <= c + 0.01; s += (c - a) / Math.max(1, Math.round((c - a) / 5))) ss.push(s);
    const rm = new THREE.Mesh(strip(b, ss, [-5, 5], null, (s) => cy(s)), new THREE.MeshBasicMaterial()); grp.add(reg(rm, '#4a4d63', 'road'));
    [-5, 5].forEach((l) => { const pts = ss.map((s) => new THREE.Vector3(cx(s) + l, cy(s) + 0.05, -s)); const ln = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), getLineMat(new THREE.Color('#fff'))); grp.add(reg(ln, '#fff', 'line')); });
  });
  // centre dashes
  for (let s = s0 + 2; s < s1 - 2; s += 6) { if (pit && s > s0 + 3 && s < s0 + 25) continue; const d = prop(G.box, '#f2f2f2', cx(s), cy(s) + 0.06, -s, 0.25, 0.03, 2, grp, Math.atan(cx(s + 1) - cx(s))); d.userData.noEdge = true; }
  // events
  const evs = [...eventsOf(k)]; if (chasmChunk(k + 1)) { /* nothing */ }
  evs.forEach((e) => {
    const sm_ = (e.s0 + e.s1) / 2, x = cx(sm_) + e.lat, y = cy(sm_), yaw = -Math.atan((cx(sm_ + 1) - cx(sm_)));
    if (e.t === 'ramp') { const L = e.s1 - e.s0, h = e.big ? 2.2 : 1.4; const m = prop(G.ramp, '#ff7a1a', x, y, -(e.s0 + L), 2.3, h, L, grp); m.rotation.y = yaw; m.position.z = -e.s1; }
    if (e.t === 'rail') { const L = e.s1 - e.s0; const rl = prop(G.box, '#ffd23f', x, y + 0.7, -sm_, 0.12, 0.12, L, grp, yaw); for (let i = 0; i < 4; i++) prop(G.box, '#888', x, y + 0.35, -(e.s0 + (i + 0.5) * L / 4), 0.1, 0.7, 0.1, grp, yaw); }
    if (e.t === 'cone') prop(G.cone, '#ff4b3a', x, y + 0.5, -e.s0, 0.5, 1, 0.5, grp);
  });
  if (chasmChunk(k + 1)) { /* ramp at end of this chunk to launch */ }
  // props
  const N = b === 1 ? 10 : 8;
  for (let i = 0; i < N; i++) {
    const s = s0 + r() * CH, side = i % 2 ? 1 : -1, lat = side * (9 + r() * 28);
    if (b === 3 && lat > 11) continue; if (pit && s > s0 + 2 && s < s0 + 28 && Math.abs(lat) < 12) continue;
    const x = cx(s) + lat, y = groundY(b, s, lat), z = -s;
    if (b === 0) { const h = 5 + r() * 6; prop(G.cyl, '#6b4a2b', x, y + 1, z, 0.3, 2, 0.3, grp); prop(G.cone, '#1f6b3a', x, y + 2 + h * 0.5, z, 1.8 + r(), h, 1.8, grp); }
    else if (b === 1) { const h = 8 + r() * 28, w = 5 + r() * 4; const cols = ['#7b8cff', '#ff6bd5', '#4de0ff', '#ffb04d', '#9aa0b8']; prop(G.box, cols[Math.floor(r() * 5)], x, y + h / 2, z, w, h, w, grp); }
    else if (b === 2) { if (r() < 0.6) { const h = 3 + r() * 3; prop(G.cyl, '#3e8a4a', x, y + h / 2, z, 0.5, h, 0.5, grp); prop(G.box, '#3e8a4a', x + 0.9, y + h * 0.6, z, 1.2, 0.35, 0.35, grp); } else prop(G.sph, '#b5603a', x, y + 0.8, z, 2 + r() * 2, 1.5 + r(), 2 + r() * 2, grp); }
    else if (b === 3) { const h = 5 + r() * 2; prop(G.cyl, '#8b6b3a', x, y + h / 2, z, 0.25, h, 0.25, grp); prop(G.sph, '#2fa84f', x, y + h, z, 2, 0.6, 2, grp); }
    else { const h = 8 + r() * 10; prop(G.cone, '#9a9aa4', x, y + h / 2, z, 4 + r() * 3, h, 4 + r() * 3, grp); if (r() < 0.5) prop(G.cone, '#f4f6ff', x, y + h * 0.82, z, 1.8, h * 0.36, 1.8, grp); }
  }
  // distant peaks in every zone
  for (let i = 0; i < 2; i++) { const s = s0 + r() * CH, side = i ? 1 : -1, lat = side * (70 + r() * 40); const h = 40 + r() * 50; const x = cx(s) + lat; const y = groundY(b === 3 ? 2 : b, s, side * 60); if (b === 3 && side > 0) continue; prop(G.cone, '#7f8aa3', x, y + h / 2 - 4, -s, 22 + r() * 14, h, 22, grp); }
  world.add(grp); chunks.set(k, grp);
}
function dropChunk(k) { const g = chunks.get(k); world.remove(g); g.traverse((o) => { if (o.isLine && o.geometry && !edgeGeo.has(o.geometry) && o.userData.kind === 'line') o.geometry.dispose(); }); chunks.delete(k); }

// ---------- skater ----------
const skater = new THREE.Group(), board = new THREE.Group(), body = new THREE.Group();
const sk = (geo, hex, x, y, z, sx, sy, sz, p) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial()); m.position.set(x, y, z); m.scale.set(sx, sy, sz); p.add(m); return reg(m, hex, 'skater'); };
sk(G.box, '#2fd3ff', 0, 0.12, 0, 0.7, 0.1, 2.0, board);
[[-0.3, 0.7], [0.3, 0.7], [-0.3, -0.7], [0.3, -0.7]].forEach(([x, z]) => sk(G.sph, '#ffffff', x, 0.02, z, 0.12, 0.12, 0.12, board));
sk(G.box, '#3a4fff', 0, 0.9, 0, 0.55, 0.9, 0.35, body); sk(G.box, '#ff3b6b', 0, 1.55, 0, 0.5, 0.5, 0.5, body); sk(G.box, '#ffd23f', 0, 1.85, 0, 0.56, 0.18, 0.56, body);
sk(G.box, '#3a4fff', -0.42, 1.0, 0, 0.14, 0.7, 0.18, body); sk(G.box, '#3a4fff', 0.42, 1.0, 0, 0.14, 0.7, 0.18, body);
skater.add(board, body); skater.rotation.order = 'YXZ'; scene.add(skater);

// ---------- state ----------
const S = { s: 5, lat: 0, h: 0, vy: 0, t: 0, trick: 0, score: 0, grind: false, manual: 0, manualLat: 0, pop: '', popT: 0, jumped: new Set(), spin: 0 };
const camPos = new THREE.Vector3(), camLook = new THREE.Vector3();
const hud = { zone: document.getElementById('zone'), clock: document.getElementById('clock'), wx: document.getElementById('wx'), score: document.getElementById('score'), pop: document.getElementById('pop') };

function addPop(txt, pts) { S.pop = txt; S.popT = 1.2; S.score += pts; }
function stepGame(dt) {
  S.t += dt; S.s += SPEED * dt;
  const k = Math.floor(S.s / CH);
  // autopilot
  let target = 1.6 * Math.sin(S.t * 0.7), grind = false;
  const evs = [...eventsOf(k), ...eventsOf(k + 1)];
  for (const e of evs) {
    if (e.s1 < S.s - 1 || e.s0 > S.s + 28) continue;
    if (e.t === 'ramp') { target = 0; if (S.s > e.s1 - 2 && !S.jumped.has(e.s0)) { S.jumped.add(e.s0); jump(e.big ? 14 : 9, e.big ? 'BIG AIR' : 'KICKFLIP', e.big ? 500 : 200); } }
    if (e.t === 'rail') { target = e.lat; if (S.s > e.s0 && S.s < e.s1 && S.h < 0.2) grind = true; }
    if (e.t === 'cone') target = -Math.sign(e.lat) * 2.5;
  }
  if (chasmChunk(k + 1) && S.s > (k + 1) * CH - 8 && !S.jumped.has('c' + k)) { S.jumped.add('c' + k); jump(14, 'CHASM LEAP', 800); }
  if (S.manual > 0) { S.manual -= dt; target = S.manualLat; }
  S.lat += (target - S.lat) * Math.min(1, dt * 4); S.lat = Math.max(-4.2, Math.min(4.2, S.lat));
  if (grind && !S.grind) addPop('50-50 GRIND', 300);
  S.grind = grind;
  if (S.h > 0 || S.vy > 0) { S.vy -= 24 * dt; S.h += S.vy * dt; if (S.h <= 0) { S.h = 0; S.vy = 0; S.spin = 0; } else S.spin += dt * 9; }
  const baseH = grind ? 0.8 : 0;
  const s = S.s, x = cx(s) + S.lat, y = cy(s) + Math.max(S.h, baseH);
  skater.position.set(x, y, -s);
  skater.rotation.y = -Math.atan(cx(s + 1) - cx(s)) - S.lat * 0 ; skater.rotation.x = Math.atan(cy(s + 1) - cy(s)) * (S.h > 0 ? 0.5 : 1) + (S.h > 0 ? -0.15 : 0);
  board.rotation.y = S.spin; board.rotation.z = S.h > 0 ? Math.sin(S.spin) * 0.3 : 0; body.rotation.z = -(target - S.lat) * 0.08;
  if (S.popT > 0) S.popT -= dt;
  // chunk streaming
  for (let i = k - 1; i <= k + 6; i++) if (i >= 0 && !chunks.has(i)) buildChunk(i);
  for (const key of [...chunks.keys()]) if (key < k - 2) dropChunk(key);
  // camera
  const yaw = skater.rotation.y, d = new THREE.Vector3(Math.sin(yaw) * 6, 2.8 + Math.max(0, S.h) * 0.3, Math.cos(yaw) * 6);
  const want = skater.position.clone().add(d), look = skater.position.clone().add(new THREE.Vector3(-Math.sin(yaw) * 9, 1.1, -Math.cos(yaw) * 9));
  if (!camPos.lengthSq()) { camPos.copy(want); camLook.copy(look); }
  const f = Math.min(1, dt * 6); camPos.lerp(want, f); camLook.lerp(look, f);
  camera.position.copy(camPos); camera.lookAt(camLook);
  environment(dt, k);
}
function jump(v, name, pts) { if (S.h > 0) return; S.vy = v; S.h = 0.01; S.spin = 0; addPop(name, pts); }

function environment(dt, k) {
  const day = (S.t / 80) % 1, a = day * Math.PI * 2 + 0.6, e = Math.sin(a);
  const wet = Math.sin(S.t / 37 - 1.2) > 0.55;
  let sky = style.sky(e); if (wet) { const g = new THREE.Color().setScalar(lum(sky) * 0.9); sky.lerp(g, 0.55); }
  scene.background = sky; scene.fog.color.copy(sky); scene.fog.far = wet ? 120 : 190; scene.fog.near = wet ? 20 : 45;
  const dir = new THREE.Vector3(0.3, e, -Math.cos(a)).normalize();
  sunMesh.position.copy(camera.position).addScaledVector(dir, 420); sunMesh.lookAt(camera.position);
  moonMesh.position.copy(camera.position).addScaledVector(dir, -420); moonMesh.lookAt(camera.position);
  sunMesh.material.color.set(style.sun); moonMesh.material.color.set(style.moon);
  sunMesh.visible = e > -0.12 && !wet; moonMesh.visible = e < 0.12 && !wet;
  starPts.visible = !!(style.stars || (styleId !== 'sketch' && styleId !== 'blue' && styleId !== 'bw')) && e < 0.05; starPts.position.copy(camera.position);
  const light = Math.max(0.18, e * 0.9 + 0.35); sunLight.position.copy(dir).multiplyScalar(60).add(skater.position); sunLight.target.position.copy(skater.position); sunLight.intensity = Math.max(0.15, e) * 1.1; ambient.intensity = 0.35 + light * 0.5;
  sunLight.color.set(e < 0.25 && e > -0.3 ? '#ffb27a' : '#ffffff');
  rain.l.visible = wet;
  if (wet) { for (let i = 0; i < rain.n; i++) { const o = rain.o[i]; o[1] -= 28 * dt; if (o[1] < 0) o[1] += 20; const wx = camera.position.x + o[0], wy = camera.position.y - 4 + o[1], wz = camera.position.z + o[2] - 10; rain.p.set([wx, wy, wz, wx, wy + 1.2, wz + 0.2], i * 6); } rain.l.geometry.attributes.position.needsUpdate = true; rain.l.material.color.set(styleId === 'sketch' ? '#555' : styleId === 'bw' ? '#fff' : '#cfe0ff'); }
  const tot = (((6 + (a / (Math.PI * 2)) * 24) % 24) + 24) % 24, hh = Math.floor(tot), mm = Math.floor((tot - hh) * 60);
  hud.zone.textContent = BIOMES[biomeOf(k)]; hud.clock.textContent = String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0') + (e > 0 ? ' ☀' : ' ☾'); hud.wx.textContent = wet ? 'Rain' : 'Clear';
  hud.score.textContent = S.score; hud.pop.textContent = S.popT > 0 ? S.pop : ''; hud.pop.style.opacity = Math.min(1, S.popT * 2);
}

// ---------- style switching / sizing ----------
function setStyle(id) {
  styleId = id; style = STYLES[id]; document.body.dataset.style = id;
  [...document.querySelectorAll('.chip')].forEach((c) => c.classList.toggle('on', c.dataset.id === id));
  document.getElementById('desc').textContent = style.desc;
  world.traverse(applyStyle); skater.traverse(applyStyle);
  resize(); location.hash = id;
}
function resize() {
  const w = window.innerWidth, h = window.innerHeight, sc = style.scale || 1;
  renderer.setPixelRatio(sc < 1 ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(Math.round(w * sc), Math.round(h * sc), false);
  canvas.style.width = '100vw'; canvas.style.height = '100%'; canvas.style.imageRendering = sc < 1 ? 'pixelated' : 'auto';
  camera.aspect = w / h; camera.fov = w / h < 1 ? 74 : 62; camera.updateProjectionMatrix();
}
addEventListener('resize', resize); addEventListener('orientationchange', () => setTimeout(resize, 200));
const bar = document.getElementById('chips');
Object.entries(STYLES).forEach(([id, st]) => { const b = document.createElement('button'); b.className = 'chip'; b.dataset.id = id; b.textContent = st.name; b.addEventListener('click', () => setStyle(id)); bar.appendChild(b); });
// touch: tap = jump, drag = steer
let down = null;
canvas.addEventListener('pointerdown', (e) => { down = { x: e.clientX, lat: S.lat, t: performance.now(), moved: false }; });
canvas.addEventListener('pointermove', (e) => { if (!down) return; const dx = e.clientX - down.x; if (Math.abs(dx) > 8) down.moved = true; if (down.moved) { S.manual = 1.5; S.manualLat = Math.max(-4, Math.min(4, down.lat + dx / 40)); } });
addEventListener('pointerup', () => { if (down && !down.moved) jump(9, 'KICKFLIP', 200); down = null; });
document.getElementById('hint').addEventListener('click', (e) => e.currentTarget.remove());

const paused = /pause/.test(location.search);
for (let i = 0; i < 8; i++) buildChunk(i);
setStyle(location.hash.slice(1) in STYLES ? location.hash.slice(1) : 'cel');
stepGame(0.016);
let last = performance.now();
function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (!paused) { stepGame(dt); } renderer.render(scene, camera); requestAnimationFrame(loop); }
requestAnimationFrame(loop);
window.__preview = { setStyle, step: (n, dt = 1 / 30) => { for (let i = 0; i < n; i++) stepGame(dt); renderer.render(scene, camera); }, S };
