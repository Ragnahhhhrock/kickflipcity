import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { CH, CP_LEN, HW, ZONES, ZONE_LEN, TIER_NAMES, cx, cy, feat, groundAt, hitTest, hitMover, nearMiss, RT, moverPos, chasmAt, K, speedFor, tierOf, zoneIdx, level, resetTrack } from './track.js';
import { buildChunk, disposeChunk, makeSky } from './world.js';
import * as AU from './audio.js';

const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const GRAV = 30, DT = 1 / 60;

// ---------- renderer ----------
const canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(68, 1, 0.3, 560);
scene.fog = new THREE.Fog('#2a0a5c', 40, 200);
const world = new THREE.Group(); scene.add(world);
const sky = makeSky(); scene.add(sky.dome, sky.sun, sky.moon, sky.stars);
let composer, bloom, perfLevel = 0, useBloom = true;
const PR = [Math.min(window.devicePixelRatio || 1, 2), 1.5, 1.25, 1];
function resize() {
  const w = window.innerWidth, h = window.innerHeight, pr = Math.min(PR[perfLevel], window.devicePixelRatio || 1);
  renderer.setPixelRatio(pr); renderer.setSize(w, h, false);
  canvas.style.width = '100vw'; canvas.style.height = '100%';
  if (!composer) {
    composer = new EffectComposer(renderer); composer.addPass(new RenderPass(scene, camera));
    bloom = new UnrealBloomPass(new THREE.Vector2(w, h), 0.9, 0.5, 0.2); composer.addPass(bloom); composer.addPass(new OutputPass());
  }
  composer.setPixelRatio(pr); composer.setSize(w, h);
  camera.aspect = w / h; camera.updateProjectionMatrix();
}
addEventListener('resize', resize); addEventListener('orientationchange', () => setTimeout(resize, 250));

// ---------- skater ----------
const skater = new THREE.Group(), inner = new THREE.Group(), boardG = new THREE.Group(), body = new THREE.Group();
const part = (geo, x, y, z, sx, sy, sz, edge, parent, fill = '#0a0420') => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: fill })); m.position.set(x, y, z); m.scale.set(sx, sy, sz); const e = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 20), new THREE.LineBasicMaterial({ color: edge })); m.add(e); parent.add(m); return m; };
const BX = new THREE.BoxGeometry(1, 1, 1), SP = new THREE.SphereGeometry(0.5, 6, 4);
part(BX, 0, 0.14, 0, 0.62, 0.08, 1.9, '#ff2fd0', boardG);
[[-0.27, 0.65], [0.27, 0.65], [-0.27, -0.65], [0.27, -0.65]].forEach(([x, z]) => part(SP, x, 0.06, z, 0.2, 0.2, 0.2, '#00f0ff', boardG));
const legL = part(BX, -0.2, 0.55, 0, 0.2, 0.8, 0.22, '#00f0ff', body), legR = part(BX, 0.2, 0.55, 0, 0.2, 0.8, 0.22, '#00f0ff', body);
const torso = part(BX, 0, 1.25, 0, 0.56, 0.7, 0.34, '#ffe14a', body), head = part(SP, 0, 1.8, 0, 0.42, 0.42, 0.42, '#ffffff', body);
part(BX, 0, 1.98, -0.02, 0.5, 0.12, 0.5, '#ff2fd0', body);
const armL = part(BX, -0.4, 1.3, 0, 0.14, 0.6, 0.16, '#ffe14a', body), armR = part(BX, 0.4, 1.3, 0, 0.14, 0.6, 0.16, '#ffe14a', body);
inner.add(boardG, body); skater.add(inner); skater.scale.setScalar(1.3); scene.add(skater);
// trail
const TN = 36, trailPos = new Float32Array(TN * 3), trailCol = new Float32Array(TN * 3);
const trailGeo = new THREE.BufferGeometry(); trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPos, 3)); trailGeo.setAttribute('color', new THREE.BufferAttribute(trailCol, 3));
const trail = new THREE.Line(trailGeo, new THREE.LineBasicMaterial({ vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false })); trail.frustumCulled = false; scene.add(trail);
const trailHist = [];
// sparks
const SPN = 60, spPos = new Float32Array(SPN * 3), spVel = new Float32Array(SPN * 3), spLife = new Float32Array(SPN);
const spGeo = new THREE.BufferGeometry(); spGeo.setAttribute('position', new THREE.BufferAttribute(spPos, 3));
const sparks = new THREE.Points(spGeo, new THREE.PointsMaterial({ color: '#ffe14a', size: 3, sizeAttenuation: false, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false })); sparks.frustumCulled = false; scene.add(sparks);
let spI = 0; spPos.fill(-9999);
function spark(x, y, z, n = 1, v = 4) { for (let i = 0; i < n; i++) { spI = (spI + 1) % SPN; spPos[spI * 3] = x; spPos[spI * 3 + 1] = y; spPos[spI * 3 + 2] = z; spVel[spI * 3] = (Math.random() - 0.5) * v; spVel[spI * 3 + 1] = Math.random() * v; spVel[spI * 3 + 2] = (Math.random() - 0.2) * v; spLife[spI] = 0.5; } }
// weather
const RN = 260, rainP = new Float32Array(RN * 6), rainO = [];
for (let i = 0; i < RN; i++) rainO.push([(Math.random() - 0.5) * 40, Math.random() * 22, (Math.random() - 0.5) * 50]);
const rainGeo = new THREE.BufferGeometry(); rainGeo.setAttribute('position', new THREE.BufferAttribute(rainP, 3));
const rain = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: '#9fd8ff', transparent: true, opacity: 0.5 })); rain.frustumCulled = false; rain.visible = false; scene.add(rain);

// speed streaks
const SN = 46, stO = [], stP = new Float32Array(SN * 6);
for (let i = 0; i < SN; i++) stO.push([(Math.random() - 0.5) * 16, (Math.random() - 0.3) * 9, -Math.random() * 30]);
const stGeo = new THREE.BufferGeometry(); stGeo.setAttribute('position', new THREE.BufferAttribute(stP, 3));
const streaks = new THREE.LineSegments(stGeo, new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); streaks.frustumCulled = false; scene.add(streaks);
const tv = new THREE.Vector3();
// ---------- state ----------
const BEST_KEY = 'kfc3d-best';
let best = 0; try { best = +localStorage.getItem(BEST_KEY) || 0; } catch (e) {}
let muted = false; try { muted = localStorage.getItem('kfc3d-mute') === '1'; } catch (e) {}
const P = {};
let st = 'title', acc = 0, envT = 0, lastT = performance.now();
const chunks = new Map();
const inp = { lat: 0, tap: false, spin: 0, kx: 0, ky: 0, boost: false };
const camPos = new THREE.Vector3(), camLook = new THREE.Vector3();
let shake = 0, flash = 0, popTimer = 0, lastSec = 99;

function resetRun() {
  resetTrack(); for (const [, g] of chunks) { world.remove(g); disposeChunk(g); } chunks.clear();
  Object.assign(P, { s: 6, lat: 0, y: 0, vy: 0, gvy: -4.2, grounded: true, speed: st === 'title' ? 21 : 14, clock: 0, time: 40, mom: 0.3, boost: 0, boostOn: false, padT: 0, bal: 0, balBase: 0, balDir: 1, nearCount: 0, slip: 0, score: 0, dist: 0, cp: 0, grind: false, grindT: 0, railLat: 0, spinAng: 0, flipAng: 0, flips: 0, airT: 0, invuln: 0, combo: { pts: 0, n: 0, mult: 1, t: 0 }, crash: null, rings: 0, tricks: 0, lastTier: 0, lastZone: 0, autoMark: {}, crashes: 0, endT: 0, bestAir: 0 });
  inp.lat = 0; inp.tap = false; camPos.set(0, 0, 0); trailHist.length = 0; envT = 0;
}
resetRun();

// ---------- HUD ----------
const H = { score: $('score'), time: $('time'), speed: $('speed'), zone: $('zone'), combo: $('combo'), pop: $('pop'), banner: $('banner'), bt: $('bt'), bs: $('bs') };
const setTxt = (el, v) => { if (el._v !== v) { el._v = v; el.textContent = v; } };
function pop(txt, color = '#ffe14a') { H.pop.textContent = txt; H.pop.style.color = color; H.pop.classList.remove('go'); void H.pop.offsetWidth; H.pop.classList.add('go'); }
let banT = 0;
function banner(t, sub, color = '#00f0ff', ms = 2200) { H.bt.textContent = t; H.bs.textContent = sub || ''; H.banner.style.color = color; H.banner.classList.remove('go'); void H.banner.offsetWidth; H.banner.classList.add('go'); banT = ms; }
const fmt = (n) => Math.floor(n).toLocaleString('en-US');

// ---------- scoring ----------
function addBoost(v) { P.boost = Math.min(100, P.boost + v); }
function addCombo(name, pts, b = 7) { addBoost(b); const c = P.combo; c.pts += pts; c.n++; c.mult = Math.min(8, 1 + Math.floor(c.n / 2)); c.t = 2.2; P.tricks++; pop(`${name} +${pts}`); }
function bankCombo() { const c = P.combo; if (c.pts > 0) { P.score += c.pts * c.mult; if (c.mult > 1) pop(`COMBO +${fmt(c.pts * c.mult)}`, '#ff2fd0'); } c.pts = 0; c.n = 0; c.mult = 1; c.t = 0; }

// ---------- actions ----------
function ollie() { P.grounded = false; P.vy = P.gvy + 10.5; P.grind = false; P.spinAng = 0; P.flipAng = 0; P.flips = 0; P.airT = 0; P.spun = 0; AU.sfx('jump'); }
function ollieOff() { if (P.grounded) { P.grounded = false; P.vy = P.gvy + 4; } }
function takeoff() { P.spinAng = 0; P.flipAng = 0; P.flips = 0; P.airT = 0; P.grind = false; }
function crash(kind, o) {
  if (P.crash || st !== 'play') return;
  P.crash = { kind, t: 0, vx: 0, fs: Math.max(P.speed * 0.6, 6), rot: 0, bs: P.s, vy: 4 }; st = 'crash'; AU.sfx('crash'); AU.engine(0, false, false, true);
  P.time -= kind === 'fell' ? 5 : 3; P.crashes++; P.speed = 0; P.mom *= 0.35; P.boostOn = false; P.grind = false; shake = 1; flash = 0.5;
  if (P.combo.pts > 0) pop('COMBO LOST', '#ff3b5c'); P.combo.pts = 0; P.combo.n = 0; P.combo.mult = 1;
  pop(kind === 'fell' ? 'FELL!' : kind === 'bail' ? 'BAIL!' : 'WIPEOUT!', '#ff3b5c');
  P.crashObs = o || null;
}
function respawn() {
  const c = P.crash; let s = c.bs, f = chasmAt(s);
  if (c.kind === 'fell' && f) s = f.chasm[0] - 17; else if (P.crashObs && P.crashObs.s1) s = Math.max(s, P.crashObs.s1 + 1.5); else s += 1.5;
  P.s = s; P.lat = 0; inp.lat = 0; P.y = groundAt(s, 0, 99); P.gvy = -4.2; P.vy = 0; P.grounded = true; P.speed = 9; P.invuln = 2.2; P.crash = null; P.spinAng = 0; inner.rotation.set(0, 0, 0); P.crashObs = null;
  st = P.time <= 0 ? 'ending' : 'play';
}
function checkpoint(n) {
  P.cp = n; const sp = speedFor(Math.max(0, P.s - 350)) * 1.02, ext = Math.round(CP_LEN / sp + Math.max(1, 5 - 0.6 * n)); P.time = Math.min(99, P.time + ext); addBoost(30); P.score += 500 * n; AU.sfx('check');
  const tier = tierOf(P.s); let sub = `+${ext} SEC`; if (tier !== P.lastTier) { sub += ` · ${TIER_NAMES[tier]} DIFFICULTY`; P.lastTier = tier; }
  banner(`CHECKPOINT ${n}`, sub, '#ffe14a', 2600);
}

// ---------- autopilot (title demo and tests) ----------
function auto() {
  let lat = 1.6 * Math.sin(P.clock * 0.7), tap = false, near = null, nearS = 1e9; const k = Math.floor(P.s / CH);
  for (let kk = k; kk <= k + 1; kk++) {
    const f = feat(kk);
    for (const r of f.ramps) if (r.s1 > P.s - 0.5 && r.s0 < P.s + 26) { lat = r.lat; if (P.grounded && P.s > r.s1 - 0.9 && !P.autoMark[r.s0]) { P.autoMark[r.s0] = 1; tap = true; } }
    for (const r of f.rails) if (r.s1 > P.s && r.s0 < P.s + 24) { lat = r.lat; if (P.grounded && !P.grind && P.s > r.s0 - 5.5 && P.s < r.s0 - 3 && !P.autoMark[r.s0]) { P.autoMark[r.s0] = 1; tap = true; } }
    for (const o of f.obs) if (o.s1 > P.s - 0.5 && o.s0 < P.s + 15 && o.s0 < nearS) { nearS = o.s0; near = o; }
  }
  for (let kk = k; kk <= k + 3; kk++) {
    const f = feat(kk);
    for (const pd of f.pads) if (pd.s > P.s && pd.s - P.s < 18) lat = pd.lat;
    for (const m of f.mv) { const q = moverPos(m, P.clock), d = q.s - P.s; if (d < -1 || d > 20) continue;
      if (m.t === 'car') lat = q.lat > 0 ? -2.6 : 2.6;
      else if ((m.t === 'barrel' || m.t === 'laser') && P.grounded && d > 2.2 && d < 6.2 && !P.autoMark['m' + m.s0 + m.t]) { P.autoMark['m' + m.s0 + m.t] = 1; tap = true; } }
  }
  if (near) { const o = near;
    if (o.t === 'barrier') { if (P.grounded && o.s0 - P.s < 5.2 && o.s0 - P.s > 2 && !P.autoMark[o.s0]) { P.autoMark[o.s0] = 1; tap = true; } }
    else if (o.t === 'wall') lat = o.l0 < -HW + 0.1 ? o.l1 + 1.5 : o.l0 - 1.5;
    else lat = (o.l0 + o.l1) / 2 > 0 ? -2.4 : 2.4;
  }
  if (!P.grounded && P.flips === 0 && P.airT > 0.12) tap = true;
  if (!P.grounded) { inp.spin = 0; }
  return { lat: clamp(lat, -HW + 0.6, HW - 0.6), tap, bal: -P.bal * 1.2 };
}

// ---------- physics ----------
let autoMode = false;
function runStep(dt) {
  const demo = st === 'title', ai = demo || autoMode;
  const want = ai ? auto() : { lat: inp.lat, tap: inp.tap };
  if (!ai) { if (inp.kx) inp.lat = clamp(inp.lat + inp.kx * 9 * dt, -HW, HW); }
  P.clock += dt; RT.clock = P.clock; if (P.invuln > 0) P.invuln -= dt; if (P.padT > 0) P.padT -= dt;
  P.boostOn = !demo && st === 'play' && (inp.boost || (ai && P.boost > 60)) && P.boost > 0;
  if (P.boostOn) { P.boost = Math.max(0, P.boost - 38 * dt); if (!P.boostWas) AU.sfx('boost'); } P.boostWas = P.boostOn;
  if (st === 'play') P.mom = clamp(P.mom + (0.028 + (P.grounded ? 0 : 0.01)) * dt, 0, 1);
  const tgt = st === 'ending' ? 0 : speedFor(P.s) * (0.85 + 0.4 * P.mom) * (P.boostOn ? 1.3 : 1) * (P.padT > 0 ? 1.3 : 1) * (P.grind ? 1.03 : 1);
  if (P.speed < tgt) P.speed = Math.min(tgt, P.speed + (demo ? 12 : P.boostOn || P.padT > 0 ? 18 : 9) * dt); else P.speed = Math.max(tgt, P.speed - (st === 'ending' ? 9 : 12) * dt);
  const sPrev = P.s; P.s += P.speed * dt; P.dist = P.s;
  // lateral
  let lt = want.lat;
  if (P.grind) {
    lt = P.railLat; const tier = tierOf(P.s), drift = P.balDir * (0.5 + 0.3 * tier) * (1 + 0.5 * Math.sin(P.grindT * 2.1 + P.s));
    const push = ai ? want.bal : clamp(inp.lat - P.balBase, -1.5, 1.5) * 1.1;
    P.bal += (drift + P.bal * 0.9 + push * 2.4) * dt;
    if (Math.abs(P.bal) >= 1) { P.lat += Math.sign(P.bal) * 0.9; P.bal = 0; P.grind = false; P.slip = 0.5; P.mom *= 0.7; pop('SLIPPED!', '#ff3b5c'); if (P.combo.pts > 0) bankCombo(); P.y += 0.01; ollieOff(); }
  }
  const ml = P.grounded ? 15 : 4; P.lat += clamp(lt - P.lat, -ml * dt, ml * dt);
  const edge = HW - 0.45; if (Math.abs(P.lat) > edge) { P.lat = clamp(P.lat, -edge, edge); if (P.grounded && P.speed > 5) { spark(cx(P.s) + P.lat, P.y + 0.3, -P.s, 1, 3); P.speed *= 1 - 0.1 * dt; P.mom = Math.max(0, P.mom - 0.25 * dt); } }
  // input actions
  if (want.tap && st !== 'ending') {
    if (P.grounded) { ollie(); } else if (P.flips < 3) { P.flips++; P.flipV = 0.45; P.flipDir = 1; AU.sfx('flip'); addCombo(P.flips > 1 ? 'DOUBLE FLIP' : 'KICKFLIP', 120 * P.flips); }
  }
  inp.tap = false;
  if (!P.grounded) { if (ai) P.spinAng += 0; P.spinAng += inp.spin + inp.kx * 9 * dt * (inp.ky || 1) * 1; inp.spin = 0; }
  if (P.flipV > 0) { P.flipAng += (Math.PI * 2 / 0.45) * dt; P.flipV -= dt; if (P.flipV <= 0) { P.flipAng = 0; P.flipV = 0; } }
  // vertical
  const g = groundAt(P.s, P.lat, P.y), kind = K.kind;
  if (P.grounded) {
    const yAir = P.y + P.gvy * dt - 15 * dt * dt;
    if (g - P.y > 0.65 && st === 'play' && P.invuln <= 0 && !ai) crash('hit');
    if (g < yAir - 0.04) { P.grounded = false; P.vy = P.gvy - GRAV * dt; P.y = yAir; takeoff(); }
    else { P.gvy = clamp((g - P.y) / dt, -30, 30); P.y = g; }
  } else {
    P.airT += dt; P.vy -= GRAV * dt; P.y += P.vy * dt;
    if (P.y <= g) land(g, kind);
  }
  const wasGrind = P.grind; P.grind = P.grounded && K.kind === 2 && !K.pit; if (P.grind) P.railLat = K.railLat;
  if (P.grind) { P.grindT += dt; if (!wasGrind) { AU.sfx('grind'); addCombo('GRIND', 150, 10); P.grindT = 0; P.bal = 0; P.balBase = inp.lat; P.balDir = Math.random() < 0.5 ? -1 : 1; } if (P.grindT > 0.5) { P.grindT -= 0.5; addCombo('GRIND', 60, 6); } if (Math.random() < 0.7) spark(cx(P.s) + P.lat, P.y + 0.1, -P.s, 2, 4); }
  // collisions
  const k0 = Math.floor(P.s / CH);
  for (let kk = k0; kk <= k0 + 3; kk++) { const f = feat(kk); for (const m of f.mv) if (m.t === 'car' && m.t0 == null && m.s0 - P.s < 46) m.t0 = P.clock; for (const pd of f.pads) if (!pd.got && Math.abs(pd.s + 1.2 - P.s) < 1.6 && Math.abs(pd.lat - P.lat) < 1.6 && P.grounded) { pd.got = true; P.padT = 1.5; addBoost(18); AU.sfx('boost'); pop('BOOST PAD', '#ffe14a'); shake = 0.4; } }
  if (st === 'play' && P.invuln <= 0) { const o = hitTest(P.s, P.lat, P.y) || hitMover(P.s, P.lat, P.y); if (o) crash('hit', o); }
  if (st === 'play') { const nm = nearMiss(P.s, P.lat, P.y); if (nm) { P.nearCount += nm; P.mom = clamp(P.mom + 0.07 * nm, 0, 1); addBoost(14 * nm); P.score += 100 * nm; pop(nm > 1 ? 'DOUBLE CLOSE CALL' : 'CLOSE CALL', '#00f0ff'); AU.sfx('near'); shake = Math.max(shake, 0.3); } }
  if (P.y < cy(P.s) - 7) { if (st === 'play') crash('fell'); else if (ai) { const f = chasmAt(P.s); P.s = (f ? f.chasm[0] : P.s) - 17; P.y = groundAt(P.s, 0, 99); P.vy = 0; P.grounded = true; P.speed = 15; P.autoMark = {}; } }
  // rings
  const k = Math.floor(P.s / CH); for (let kk = k; kk <= k + 1; kk++) for (const rg of feat(kk).rings) { if (rg.got) continue; if (rg.s < P.s - 2 || rg.s > P.s + 2) continue; const dx = cx(rg.s) + rg.lat - (cx(P.s) + P.lat), dy = cy(rg.s) + rg.y - (P.y + 0.9), dz = rg.s - P.s; if (dx * dx + dy * dy + dz * dz < 2.6) { rg.got = true; P.rings++; AU.sfx('ring'); addCombo('RING', 50, 4); } }
  // gate
  const gi = Math.floor(P.s / CP_LEN); if (gi > P.cp && gi >= 1 && sPrev < gi * CP_LEN && P.s >= gi * CP_LEN && st === 'play') checkpoint(gi);
  const z = zoneIdx(P.s); if (z !== P.lastZone) { P.lastZone = z; if (st === 'play') banner(ZONES[z].name.toUpperCase(), 'NOW ENTERING', ZONES[z].grid, 2000); }
  // combo timer
  const c = P.combo; if (c.pts > 0 && P.grounded && !P.grind) { c.t -= dt; if (c.t <= 0) bankCombo(); }
  if (st === 'play') { P.score += P.speed * dt * 0.4; P.time -= dt; if (P.time <= 0) { P.time = 0; st = 'ending'; P.endT = 0; banner('TIME UP', '', '#ff3b5c', 3000); } }
  if (st === 'ending') { P.endT += dt; if (P.endT > 2.4) finish(); }
  if (demo && P.s > 520) resetRun();
}
function land(g, kind) {
  const impact = -P.vy; P.y = g; P.grounded = true; P.gvy = clamp(P.vy, -30, 0);
  const dev = Math.abs(P.spinAng - Math.round(P.spinAng / Math.PI) * Math.PI), half = Math.round(Math.abs(P.spinAng) / Math.PI);
  if (st === 'play' && dev > 0.8 && P.invuln <= 0 && !autoMode) { crash('bail'); return; }
  if (st === 'play') P.mom = clamp(P.mom + 0.03 + 0.03 * Math.min(3, half), 0, 1);
  if (half >= 1) { const pts = [0, 150, 400, 800, 1500, 2500][Math.min(5, half)]; addCombo(`${half * 180} SPIN`, pts, 12 * half); }
  if (P.airT > 1.1) addCombo('BIG AIR', Math.round(P.airT * 200));
  P.bestAir = Math.max(P.bestAir, P.airT); P.spinAng = 0; P.flipAng = 0; P.flipV = 0;
  if (impact > 6 && kind !== 2) { AU.sfx('land'); shake = Math.min(0.7, impact / 40); spark(cx(P.s) + P.lat, P.y + 0.1, -P.s, 4, 3); }
}
function crashStep(dt) {
  const c = P.crash; c.t += dt; c.fs = Math.max(0, c.fs - 9 * dt); P.s += c.fs * dt; c.vy -= GRAV * dt; P.y += c.vy * dt; const g = groundAt(P.s, P.lat, 99); if (P.y < g) { P.y = g; c.vy = c.vy < -4 ? -c.vy * 0.35 : 0; }
  if (K.pit) { P.y = Math.max(P.y, cy(P.s) - 30); }
  c.rot += dt * 9 * (c.fs / 8 + 0.4);
  if (c.t > 1.6) respawn();
}
function finish() {
  st = 'over'; AU.sfx('over'); AU.engine(0, false, false, true); AU.setIntensity(0); bankCombo();
  const sc = Math.floor(P.score), nb = sc > best; if (nb) { best = sc; try { localStorage.setItem(BEST_KEY, '' + best); } catch (e) {} }
  $('os').textContent = fmt(sc); $('od').textContent = fmt(P.dist) + ' m'; $('oc').textContent = P.cp; $('ot').textContent = P.tricks; $('ob').textContent = nb ? 'NEW BEST!' : 'BEST ' + fmt(best);
  showScreen('over'); if (window.gtag) gtag('event', 'game_over', { score: sc, checkpoints: P.cp });
}

// ---------- screens ----------
const screens = { title: $('title'), over: $('over'), pause: $('pausemenu') };
function showScreen(n) { if (n) { H.banner.classList.remove('go'); H.pop.classList.remove('go'); } for (const k in screens) screens[k].classList.toggle('show', k === n); document.body.classList.toggle('playing', !n); }
function startRun() {
  AU.initAudio(); AU.setMuted(muted); st = 'play'; resetRun(); st = 'play'; P.invuln = 1.5; showScreen(null); AU.setIntensity(1);
  banner('DROP IN', 'REACH THE CHECKPOINT BEFORE TIME RUNS OUT', '#00f0ff', 2600); if (window.gtag) gtag('event', 'start_run');
}
function toTitle() { st = 'title'; resetRun(); showScreen('title'); AU.setIntensity(0); $('best').textContent = best ? 'BEST ' + fmt(best) : ''; }
function pause(on) { if (on && st === 'play') { st = 'paused'; showScreen('pause'); AU.engine(0, false, false, true); } else if (!on && st === 'paused') { st = 'play'; showScreen(null); lastT = performance.now(); } }
$('go').addEventListener('click', startRun); $('again').addEventListener('click', startRun); $('home').addEventListener('click', toTitle);
$('pbtn').addEventListener('click', () => pause(true)); $('resume').addEventListener('click', () => pause(false)); $('quit').addEventListener('click', toTitle);
const mb = [$('mute'), $('mute2')]; const syncMute = () => mb.forEach((b) => { b.textContent = muted ? '🔇' : '🔊'; });
mb.forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); muted = !muted; AU.initAudio(); AU.setMuted(muted); try { localStorage.setItem('kfc3d-mute', muted ? '1' : '0'); } catch (er) {} syncMute(); })); syncMute();
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(true); });
$('best').textContent = best ? 'BEST ' + fmt(best) : '';

// ---------- input ----------
let drag = null;
const stage = $('stage'), vig = $('vig');
stage.addEventListener('pointerdown', (e) => {
  if (st !== 'play') return; AU.initAudio(); stage.setPointerCapture?.(e.pointerId);
  if (drag) { inp.tap = true; return; }
  drag = { id: e.pointerId, x0: e.clientX, lx: e.clientX, lat0: P.lat, t: performance.now(), moved: false };
});
stage.addEventListener('pointermove', (e) => {
  if (!drag || e.pointerId !== drag.id) return; const dx = e.clientX - drag.x0; if (Math.abs(dx) > 10) drag.moved = true;
  if (drag.moved) { if (P.grounded) inp.lat = clamp(drag.lat0 + dx / (window.innerWidth * 0.34) * HW, -HW, HW); else inp.spin += (e.clientX - drag.lx) * 0.03; }
  drag.lx = e.clientX;
});
const bb = $('boost'); const bset = (v) => (e) => { e.preventDefault(); e.stopPropagation(); inp.boost = v; bb.classList.toggle('on', v); if (v) AU.initAudio(); };
['pointerdown'].forEach((n) => bb.addEventListener(n, bset(true))); ['pointerup', 'pointercancel', 'pointerleave'].forEach((n) => bb.addEventListener(n, bset(false)));
const up = (e) => { if (!drag || e.pointerId !== drag.id) return; if (!drag.moved && performance.now() - drag.t < 320) inp.tap = true; drag = null; };
stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
addEventListener('keydown', (e) => {
  if (e.repeat) return; const k = e.key;
  if (k === 'ArrowLeft' || k === 'a') inp.kx = -1; else if (k === 'ArrowRight' || k === 'd') inp.kx = 1;
  else if (k === ' ' || k === 'ArrowUp' || k === 'w') { if (st === 'play') inp.tap = true; else if (st === 'title' || st === 'over') startRun(); e.preventDefault(); }
  else if (k === 'Escape' || k === 'p') pause(st === 'play'); else if (k === 'Shift' || k === 'b') inp.boost = true;
});
addEventListener('keyup', (e) => { const k = e.key; if (k === 'Shift' || k === 'b') inp.boost = false; if ((k === 'ArrowLeft' || k === 'a') && inp.kx < 0) inp.kx = 0; if ((k === 'ArrowRight' || k === 'd') && inp.kx > 0) inp.kx = 0; });

// ---------- environment ----------
const KEYS = [[-0.4, '#05010f', '#2a0a5e'], [-0.05, '#12053a', '#6a1060'], [0.12, '#2b0a5c', '#a8401f'], [0.5, '#1d0b6e', '#b01a90']];
const cTop = new THREE.Color(), cHor = new THREE.Color(), tA = new THREE.Color(), tB = new THREE.Color();
let wetAmt = 0, wxType = 0, wxName = 'CLEAR';
const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
function environment(dt) {
  const a = envT / 150 * Math.PI * 2 + 0.25, e = Math.sin(a);
  let i = 0; while (i < KEYS.length - 2 && e > KEYS[i + 1][0]) i++;
  const t = clamp((e - KEYS[i][0]) / (KEYS[i + 1][0] - KEYS[i][0]), 0, 1);
  cTop.set(KEYS[i][1]).lerp(tA.set(KEYS[i + 1][1]), t); cHor.set(KEYS[i][2]).lerp(tB.set(KEYS[i + 1][2]), t);
  const blk = Math.floor(envT / 40), r = hash(blk + 3); const z = zoneIdx(P.s);
  const wantType = r < 0.45 ? 0 : r < 0.65 ? 1 : r < 0.8 ? 2 : 3; wxType = wantType;
  const tgt = wantType === 0 ? 0 : 1; wetAmt += (tgt - wetAmt) * Math.min(1, dt * 0.5);
  const snow = z === 4 && wxType === 1; wxName = wetAmt < 0.4 ? 'CLEAR' : wxType === 2 ? 'FOG' : snow ? 'SNOW' : wxType === 3 ? 'STORM' : 'RAIN';
  if (wxType === 3 && wetAmt > 0.6 && Math.random() < dt * 0.25) flash = 1;
  flash = Math.max(0, flash - dt * 3);
  if (wetAmt > 0.01) { const g = (cHor.r + cHor.g + cHor.b) / 3; cHor.lerp(tA.setRGB(g, g * 0.8, g * 1.1), wetAmt * 0.35); }
  cHor.lerp(tA.set('#ffffff'), flash * 0.5);
  sky.skyMat.uniforms.top.value.copy(cTop); sky.skyMat.uniforms.hor.value.copy(cHor);
  scene.fog.color.copy(cHor).multiplyScalar(0.9); scene.fog.near = 40 - 22 * wetAmt * (wxType === 2 ? 1.5 : 0.6); scene.fog.far = 200 - 90 * wetAmt * (wxType === 2 ? 1.2 : 0.5);
  const dir = new THREE.Vector3(0.15, e, -Math.cos(a)).normalize(); const cp = camera.position;
  sky.sun.position.copy(cp).addScaledVector(dir, 430); sky.sun.lookAt(cp); sky.moon.position.copy(cp).addScaledVector(dir, -430); sky.moon.lookAt(cp);
  sky.sun.visible = e > -0.2 && wetAmt < 0.7; sky.moon.visible = e < 0.15 && wetAmt < 0.7; sky.stars.visible = e < 0.05 && wetAmt < 0.5; sky.stars.position.copy(cp); sky.dome.position.copy(cp);
  const precip = wetAmt > 0.3 && wxType !== 2; rain.visible = precip;
  if (precip) {
    const sn = snow; rain.material.color.set(sn ? '#ffffff' : '#9fd8ff'); const fall = sn ? 5 : 30, len = sn ? 0.15 : 1.3;
    for (let q = 0; q < RN; q++) { const o = rainO[q]; o[1] -= fall * dt; if (o[1] < 0) o[1] += 22; const wx = cp.x + o[0], wy = cp.y - 5 + o[1], wz = cp.z + o[2] - 10; rainP[q * 6] = wx; rainP[q * 6 + 1] = wy; rainP[q * 6 + 2] = wz; rainP[q * 6 + 3] = wx; rainP[q * 6 + 4] = wy + len; rainP[q * 6 + 5] = wz + len * 0.15; }
    rainGeo.attributes.position.needsUpdate = true;
  }
}

// ---------- frame update ----------
function ensureChunks(maxBuild) {
  const k = Math.floor(P.s / CH); let built = 0;
  for (let i = k - 1; i <= k + 7; i++) { if (i < 0 || chunks.has(i)) continue; if (built >= maxBuild) break; const g = buildChunk(i); chunks.set(i, g); world.add(g); built++; }
  for (const [key, g] of chunks) if (key < k - 2) { world.remove(g); disposeChunk(g); chunks.delete(key); }
}
function visuals(dt, rdt) {
  const s = P.s, x = cx(s) + P.lat, yaw = -Math.atan(cx(s + 1) - cx(s)), pit = Math.atan(cy(s + 1) - cy(s));
  skater.position.set(x, P.y, -s); skater.rotation.order = 'YXZ'; skater.rotation.y = yaw;
  skater.rotation.x = P.grounded ? pit * 0.8 : clamp(Math.atan(P.vy / Math.max(8, P.speed)), -0.5, 0.5) * 0.6;
  const steer = clamp((inp.lat - P.lat) * 0.1, -0.35, 0.35); const blink = P.invuln > 0 && Math.floor(P.invuln * 12) % 2 === 0;
  skater.visible = !blink;
  if (st === 'crash' && P.crash) { const c = P.crash; inner.rotation.set(c.rot, 0, c.rot * 0.6); inner.position.y = 0.3; boardG.rotation.set(-c.rot * 1.3, c.rot, 0); boardG.position.set(Math.sin(c.t * 5) * 0.4, 0.3 + Math.sin(c.t * 7) * 0.2, 0); }
  else { inner.rotation.set(0, P.spinAng, 0); inner.position.y = 0; boardG.rotation.set(0, 0, P.flipAng); boardG.position.set(0, 0, 0); skater.rotation.z = -steer; }
  const air = !P.grounded, cr = air ? 0.55 : P.grind ? 0.8 : 1 - clamp(P.speed / 60, 0, 0.2);
  body.scale.y = air ? 0.9 : cr; body.position.y = 0.15; armL.rotation.z = armR.rotation.z = 0; armL.position.x = air ? -0.62 : -0.4; armR.position.x = air ? 0.62 : 0.4; armL.rotation.z = air ? 0.9 : 0.1; armR.rotation.z = air ? -0.9 : -0.1;
  // trail
  trailHist.unshift(x, P.y + 0.15, -s); if (trailHist.length > TN * 3) trailHist.length = TN * 3;
  for (let i = 0; i < TN; i++) { const j = Math.min(i, trailHist.length / 3 - 1) * 3; trailPos[i * 3] = trailHist[j] ?? x; trailPos[i * 3 + 1] = trailHist[j + 1] ?? P.y; trailPos[i * 3 + 2] = trailHist[j + 2] ?? -s; const f = 1 - i / TN; trailCol[i * 3] = 1 * f; trailCol[i * 3 + 1] = 0.2 * f; trailCol[i * 3 + 2] = 0.8 * f; }
  trailGeo.attributes.position.needsUpdate = true; trailGeo.attributes.color.needsUpdate = true; trail.visible = st !== 'crash';
  // sparks
  for (let i = 0; i < SPN; i++) { if (spLife[i] > 0) { spLife[i] -= rdt; spVel[i * 3 + 1] -= 14 * rdt; spPos[i * 3] += spVel[i * 3] * rdt; spPos[i * 3 + 1] += spVel[i * 3 + 1] * rdt; spPos[i * 3 + 2] += spVel[i * 3 + 2] * rdt; if (spLife[i] <= 0) spPos[i * 3 + 1] = -9999; } }
  spGeo.attributes.position.needsUpdate = true;
  // rings anim + hide, movers
  for (const [, g] of chunks) {
    for (const m of g.userData.rings) { m.rotation.z += rdt * 2.5; m.visible = !m.userData.rg.got; }
    for (const o of g.userData.movers) { const q = moverPos(o.m, P.clock), r = o.root; r.position.set(cx(q.s) + q.lat, cy(q.s), -q.s); r.rotation.y = -Math.atan(cx(q.s + 1) - cx(q.s)); if (o.spin) o.spin.rotation.z += rdt * 6 * Math.sign(Math.cos(o.m.w * P.clock + o.m.ph) || 1); if (o.beam) { const vis = q.on || (q.warn && Math.floor(P.clock * 14) % 2 === 0); o.beam.visible = vis; o.beam.scale.y = q.on ? 0.14 : 0.05; } }
  }
  if (P.grind) body.rotation.z = -P.bal * 0.5; else body.rotation.z = 0;
  // speed streaks and vignette
  const spd = clamp((P.speed - 20) / 24, 0, 1), boostK = (P.boostOn || P.padT > 0) ? 1 : 0;
  streaks.material.opacity = clamp(spd * 0.5 + boostK * 0.4, 0, 0.9); streaks.material.color.set(boostK ? '#ffe14a' : '#9fd8ff');
  const len = 1.5 + P.speed * 0.12;
  for (let i = 0; i < SN; i++) { const o = stO[i]; o[2] += P.speed * rdt * 1.6; if (o[2] > 3) { o[2] = -34; o[0] = (Math.random() - 0.5) * 16; o[1] = (Math.random() - 0.3) * 9; } tv.set(o[0], o[1], o[2]).applyQuaternion(camera.quaternion).add(camera.position); stP[i * 6] = tv.x; stP[i * 6 + 1] = tv.y; stP[i * 6 + 2] = tv.z; tv.set(o[0], o[1], o[2] - len).applyQuaternion(camera.quaternion).add(camera.position); stP[i * 6 + 3] = tv.x; stP[i * 6 + 4] = tv.y; stP[i * 6 + 5] = tv.z; }
  stGeo.attributes.position.needsUpdate = true;
  vig.style.opacity = clamp(spd * 0.35 + boostK * 0.5 + flash * 0.4, 0, 0.95);
  // camera
  const sp01 = clamp(P.speed / 36, 0, 1), back = 6.2 + sp01 * 1.3, up = 2.7 + Math.max(0, P.y - cy(s)) * 0.25;
  const want = new THREE.Vector3(x + Math.sin(yaw) * back, P.y + up, -s + Math.cos(yaw) * back);
  const look = new THREE.Vector3(x - Math.sin(yaw) * 10, P.y + 1.3 - sp01 * 0.2, -s - Math.cos(yaw) * 10);
  if (!camPos.lengthSq()) { camPos.copy(want); camLook.copy(look); }
  const f = Math.min(1, rdt * 7); camPos.lerp(want, f); camLook.lerp(look, Math.min(1, rdt * 9));
  camera.position.copy(camPos); if (shake > 0) { camera.position.x += (Math.random() - 0.5) * shake * 0.5; camera.position.y += (Math.random() - 0.5) * shake * 0.5; shake = Math.max(0, shake - rdt * 2.5); }
  camera.lookAt(camLook); camera.rotateZ(-steer * 0.5 + (cx(s + 6) - cx(s)) * -0.012);
  const portrait = camera.aspect < 1; camera.fov = (portrait ? 78 : 66) + sp01 * 9 + (P.boostOn || P.padT > 0 ? 8 : 0); camera.updateProjectionMatrix();
}
function hud() {
  setTxt(H.score, fmt(P.score)); const tm = P.time; setTxt(H.time, tm < 10 ? tm.toFixed(1) : '' + Math.ceil(tm)); H.time.classList.toggle('low', tm < 10 && st === 'play');
  const sec = Math.ceil(tm); if (sec !== lastSec) { lastSec = sec; if (sec <= 5 && sec > 0 && st === 'play') AU.sfx('tick'); }
  setTxt(H.speed, Math.round(P.speed * 3.6) + ' km/h'); setTxt(H.zone, `${ZONES[zoneIdx(P.s)].name} · ${wxName}`);
  const c = P.combo; setTxt(H.combo, c.pts > 0 ? `${fmt(c.pts)} × ${c.mult}` : ''); H.combo.style.opacity = c.pts > 0 ? 1 : 0;
  const nextCp = (P.cp + 1) * CP_LEN, prog = clamp(1 - (nextCp - P.s) / CP_LEN, 0, 1); $('prog').style.width = prog * 100 + '%'; setTxt($('cpn'), 'CP ' + (P.cp + 1));
  setTxt($('lvl'), TIER_NAMES[tierOf(P.s)]);
  $('bst').style.width = P.boost + '%'; $('bst').classList.toggle('on', P.boostOn); $('momf').style.width = P.mom * 100 + '%'; setTxt($('momt'), 'x' + (0.85 + 0.4 * P.mom).toFixed(2));
  $('balw').style.display = P.grind ? 'block' : 'none'; $('balk').style.left = 50 + P.bal * 48 + '%';
  $('boost').classList.toggle('rdy', P.boost >= 99);
}

// ---------- loop ----------
let frames = 0, ftSum = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const rdt = Math.min(0.1, (now - lastT) / 1000); lastT = now;
  ftSum += rdt; frames++; if (frames === 90) { const avg = ftSum / frames * 1000; if (avg > 26 && perfLevel < 3) { perfLevel++; if (perfLevel >= 2) useBloom = false; resize(); } frames = 0; ftSum = 0; }
  if (st === 'paused') { composer.render(); return; }
  acc += rdt; let n = 0; while (acc >= DT && n < 5) { acc -= DT; n++; envT += DT; step(DT); } if (n === 5) acc = 0;
  environment(rdt); ensureChunks(2); visuals(DT, rdt); hud(); AU.engine(P.speed, P.grounded, P.grind, st === 'crash' || st === 'over' || st === 'title'); 
  if (useBloom) composer.render(); else renderer.render(scene, camera);
}
function step(dt) { if (st === 'crash') crashStep(dt); else if (st === 'over') { P.speed = Math.max(0, P.speed - 9 * dt); } else runStep(dt); }

resize(); ensureChunks(99); toTitle(); requestAnimationFrame(frame);
window.__game = {
  P, inp, get st() { return st; }, step(n = 1) { for (let i = 0; i < n; i++) { envT += DT; step(DT); } ensureChunks(99); visuals(DT, DT); environment(DT); hud(); composer.render(); },
  sim(n) { const log = []; let lastC = P.crashes; for (let i = 0; i < n; i++) { envT += DT; step(DT); if (P.crashes !== lastC) { lastC = P.crashes; log.push([Math.round(P.s), P.crash && P.crash.kind, P.crashObs && P.crashObs.t]); } if (st === 'over') break; } return log; },
  start: startRun, setAuto(v) { autoMode = v; }, skater, camera, renderer, canvas, chunks, pause,
};
