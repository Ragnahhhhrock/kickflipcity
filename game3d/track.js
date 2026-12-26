// Track model: path curve, height profile, per-chunk features and ground queries.
export const CH = 30, CP_LEN = 700, ZONE_LEN = 900, HW = 5, DROP = 7;
export const rng = (k) => { let a = (k * 2654435761 + 1013904223) >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
export const sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

export const ZONES = [
  { name: 'Pine Forest', grid: '#1fff8a', a: '#39ff88', b: '#ff2fd0', road: '#00f0ff', fill: '#02140a' },
  { name: 'Neon City', grid: '#ff2fd0', a: '#00f0ff', b: '#ffd23f', road: '#ff2fd0', fill: '#12041a' },
  { name: 'Red Desert', grid: '#ff9a1f', a: '#ffb000', b: '#ff3b6b', road: '#ffd23f', fill: '#1a0a02' },
  { name: 'Sunset Beach', grid: '#00e5ff', a: '#ff6bd5', b: '#ffe14a', road: '#00f0ff', fill: '#02101a' },
  { name: 'Ice Mountains', grid: '#9b7bff', a: '#e6dcff', b: '#00f0ff', road: '#9b7bff', fill: '#080616' },
];
export const zoneIdx = (s) => Math.floor(Math.max(0, s) / ZONE_LEN) % 5;
export const level = (s) => Math.min(14, Math.max(0, s) / CP_LEN);
export const tierOf = (s) => { const d = level(s); return d < 3 ? 0 : d < 7 ? 1 : 2; };
export const TIER_NAMES = ['BEGINNER', 'MEDIUM', 'HARD'];

export const cx = (s) => { const A = 10 + Math.min(12, s / 350); return A * Math.sin(s / 95) + 0.5 * A * Math.sin(s / 41 + 1); };
export const cy = (s) => {
  const kk = Math.floor(s / CH);
  let d = kk > 5 ? Math.floor((kk + 1) / 7) : 0;
  let h = -0.2 * s - d * DROP;
  if (kk % 7 === 5 && kk >= 5) h -= DROP * sm(kk * CH + 4, kk * CH + 22, s);
  return h;
};
export const speedFor = (s) => 21 + 1.6 * Math.min(level(s), 11);

// terrain height beside the road, blended between zones
function terr(z, s, lat) {
  const a = Math.abs(lat), far = sm(8, 45, a);
  if (z === 0) return far * 2.5 * Math.sin(s * 0.05 + lat * 0.1);
  if (z === 2) return far * (3 * Math.sin(s * 0.03 + lat * 0.07) + 1.5);
  if (z === 3) return lat > 9 ? -sm(9, 24, lat) * 4 : 0;
  if (z === 4) return far * (14 + 12 * Math.sin(s * 0.02 + lat * 0.05));
  return 0;
}
export function groundY(s, lat) {
  const z = Math.floor(s / ZONE_LEN), f = sm(ZONE_LEN - 80, ZONE_LEN, s - z * ZONE_LEN);
  return cy(s) - 0.1 + (1 - f) * terr(z % 5, s, lat) + f * terr((z + 1) % 5, s, lat);
}

// ---- features ----
const cache = new Map();
export const resetTrack = () => cache.clear();
export const RT = { clock: 0 };
export function moverPos(m, clock) {
  if (m.t === 'car') return { s: m.s0 + (m.t0 == null ? 0 : m.vc * (clock - m.t0)), lat: m.lat + 0.3 * Math.sin(clock * 1.3 + m.s0), on: true };
  if (m.t === 'barrel') return { s: m.s0, lat: m.A * Math.sin(m.w * clock + m.ph), on: true };
  const ph = (clock + m.ph) % m.per; return { s: m.s0, lat: 0, on: ph < m.per * 0.5, warn: ph > m.per * 0.5 - 0.5 && ph <= m.per * 0.5 || ph > m.per - 0.4 };
}
export function feat(k) {
  let f = cache.get(k); if (f) return f;
  f = gen(k); cache.set(k, f);
  if (cache.size > 80) for (const key of cache.keys()) { if (key < k - 20) cache.delete(key); }
  return f;
}
export const arcY = (h, L, v, t) => h + (h / L) * v * t - 15 * t * t; // height above road after leaving a ramp

function gen(k) {
  const s0 = k * CH, r = rng(k * 7 + 3), tier = tierOf(s0), v = speedFor(s0);
  const f = { k, s0, ramps: [], rails: [], obs: [], rings: [], mv: [], pads: [], chasm: null, gate: null, kind: 'empty' };
  const gi = Math.floor((s0 + CH) / CP_LEN), gs = gi * CP_LEN;
  if (gi >= 1 && gs >= s0 && gs < s0 + CH) { f.gate = { s: gs, n: gi }; f.kind = 'gate'; return f; }
  if (k < 1) return f;
  const ring = (s, lat, y) => f.rings.push({ s, lat, y, got: false });
  const sign = () => (r() < 0.5 ? -1 : 1);
  if (k % 7 === 5) { f.kind = 'drop'; for (let i = 0; i < 5; i++) ring(s0 + 8 + i * 4, 0, 1.2); return f; }
  const m = [14, 11, 9][tier];
  if (k % m === m - 1) {
    const len = [12, 17, 21][tier];
    f.kind = 'chasm'; f.ramps.push({ s0: s0 + 3, s1: s0 + 9, lat: 0, w: 3.6, h: 3.2, big: true }); f.chasm = [s0 + 9, s0 + 9 + len];
    for (let i = 1; i <= 4; i++) { const t = 0.14 + i * 0.2; ring(s0 + 9 + t * v, 0, arcY(3.2, 6, v, t) + 1.0); }
    return f;
  }
  const names = ['cones', 'hurdle', 'kicker', 'rail', 'wall', 'barrel', 'car', 'laser', 'rings', 'pads'];
  const W = [[0.14, 0.1, 0.18, 0.12, 0, 0.12, 0.14, 0, 0.08, 0.12], [0.12, 0.08, 0.14, 0.12, 0.12, 0.12, 0.12, 0.08, 0.04, 0.06], [0.12, 0.06, 0.1, 0.12, 0.16, 0.12, 0.1, 0.14, 0.02, 0.06]][tier];
  let x = r() * W.reduce((a, b) => a + b, 0), pi = 0; while (pi < 9 && x > W[pi]) { x -= W[pi]; pi++; }
  const p = names[pi]; f.kind = p;
  if (p === 'rings') { const ph = r() * 6; for (let i = 0; i < 8; i++) ring(s0 + 5 + i * 3, 3 * Math.sin(ph + i * 0.8), 1.1); }
  if (p === 'pads') { const l0 = (r() - 0.5) * 4; for (let i = 0; i < 2; i++) { const l = l0 * (i ? -1 : 1); f.pads.push({ s: s0 + 8 + i * 9, lat: l, got: false }); for (let q = 1; q <= 3; q++) ring(s0 + 8 + i * 9 + q * 2.2, l, 1.1); } }
  if (p === 'cones') { let sg = sign(); const n = 3; for (let i = 0; i < n; i++) { f.obs.push({ t: 'cone', s0: s0 + 8 + i * 8, s1: s0 + 8.8 + i * 8, l0: sg * 2.2 - 0.4, l1: sg * 2.2 + 0.4, h: 1.0 }); sg = -sg; } }
  if (p === 'hurdle') { f.obs.push({ t: 'barrier', s0: s0 + 20, s1: s0 + 21, l0: -HW, l1: HW, h: 0.6 }); ring(s0 + 20.5, 0, 1.9); ring(s0 + 16.5, 0, 1.2); }
  if (p === 'kicker') { const lat = (r() - 0.5) * 4, h = 1.8 + r() * 0.4; f.ramps.push({ s0: s0 + 10, s1: s0 + 15, lat, w: 2.3, h }); for (let i = 1; i <= 3; i++) { const t = 0.12 + i * 0.12; ring(s0 + 15 + t * v, lat, arcY(h, 5, v, t) + 1.0); } if (tier) f.obs.push({ t: 'crate', s0: s0 + 20, s1: s0 + 21.6, l0: -lat * 0.8 - 0.8, l1: -lat * 0.8 + 0.8, h: 1.5 }); }
  if (p === 'rail') { const lat = sign() * 2.2; f.rails.push({ s0: s0 + 8, s1: s0 + 26, lat, h: 0.8 }); for (let i = 0; i < 3; i++) ring(s0 + 11 + i * 5, lat, 1.9); if (tier) f.obs.push({ t: 'crate', s0: s0 + 17, s1: s0 + 18.6, l0: -lat - 0.8, l1: -lat + 0.8, h: 1.5 }); }
  if (p === 'wall') { const gc = (r() - 0.5) * 5; f.obs.push({ t: 'wall', s0: s0 + 21, s1: s0 + 22.2, l0: -HW, l1: gc - 1.5, h: 2.2 }, { t: 'wall', s0: s0 + 21, s1: s0 + 22.2, l0: gc + 1.5, l1: HW, h: 2.2 }); f.obs.forEach((o) => { if (o.l1 - o.l0 < 0.2) o.l1 = o.l0 + 0.2; }); ring(s0 + 21.6, gc, 1.1); }
  if (p === 'barrel') { const n = 2 + tier; for (let i = 0; i < n; i++) f.mv.push({ t: 'barrel', s0: s0 + 9 + i * 6.5, ph: r() * 6, A: 3.4, w: 2.2 + 0.35 * tier, nm: false }); }
  if (p === 'car') { const l1 = sign() * 2.3; f.mv.push({ t: 'car', s0: s0 + 14, lat: l1, vc: 0.55 * v, t0: null, nm: false }); if (tier) f.mv.push({ t: 'car', s0: s0 + 24, lat: -l1 * 0.6, vc: 0.5 * v, t0: null, nm: false }); }
  if (p === 'laser') { const n = tier >= 2 ? 2 : 1; for (let i = 0; i < n; i++) f.mv.push({ t: 'laser', s0: s0 + 12 + i * 9, ph: r() * 3, per: 2.6 - 0.2 * tier, nm: false }); }
  return f;
}

// ---- physics queries ----
export const K = { kind: 0, railLat: 0, pit: false }; // 0 road, 2 rail
export function groundAt(s, lat, y) {
  const k = Math.floor(s / CH); let h = cy(s); K.kind = 0; K.pit = false;
  for (let kk = k - 1; kk <= k + 1; kk++) {
    if (kk < 0) continue; const f = feat(kk);
    if (f.chasm && s > f.chasm[0] && s < f.chasm[1]) { K.pit = true; return h - 60; }
    for (const r of f.ramps) if (s >= r.s0 && s <= r.s1 && Math.abs(lat - r.lat) <= r.w) h = Math.max(h, cy(s) + r.h * (s - r.s0) / (r.s1 - r.s0));
    for (const rl of f.rails) if (s >= rl.s0 && s <= rl.s1 && Math.abs(lat - rl.lat) < 0.8 && y >= cy(s) + rl.h - 0.4) { h = cy(s) + rl.h; K.kind = 2; K.railLat = rl.lat; }
  }
  return h;
}
// obstacle test; returns obstacle or null
export function hitTest(s, lat, y) {
  const k = Math.floor(s / CH), base = cy(s);
  for (let kk = k - 1; kk <= k + 1; kk++) {
    if (kk < 0) continue; const f = feat(kk);
    for (const o of f.obs) if (s >= o.s0 - 0.4 && s <= o.s1 + 0.4 && lat >= o.l0 - 0.45 && lat <= o.l1 + 0.45 && y < base + o.h - 0.1) return o;
    for (const rl of f.rails) if (s >= rl.s0 - 0.3 && s <= rl.s1 && Math.abs(lat - rl.lat) < 0.55 && y < base + rl.h - 0.45) return rl;
  }
  return null;
}
export function hitMover(s, lat, y) {
  const k = Math.floor(s / CH), base = cy(s);
  for (let kk = k - 4; kk <= k + 3; kk++) {
    if (kk < 0) continue; const f = feat(kk);
    for (const m of f.mv) {
      const q = moverPos(m, RT.clock);
      if (m.t === 'car') { if (Math.abs(s - q.s) < 2.0 && Math.abs(lat - q.lat) < 1.35 && y < base + 1.1) return m; }
      else if (m.t === 'barrel') { if (Math.abs(s - q.s) < 0.95 && Math.abs(lat - q.lat) < 1.0 && y < base + 0.95) return m; }
      else if (q.on && Math.abs(s - q.s) < 0.6 && y < base + 0.6) return m;
    }
  }
  return null;
}
// close calls: returns number of newly counted near misses this step
export function nearMiss(s, lat, y) {
  let n = 0; const k = Math.floor(s / CH), base = cy(s);
  if (y > base + 0.8) return 0;
  for (let kk = k - 4; kk <= k + 3; kk++) {
    if (kk < 0) continue; const f = feat(kk);
    for (const o of f.obs) { if (o.nm || o.t === 'barrier' || s < o.s0 || s > o.s1 + 0.6) continue; const gap = lat < o.l0 ? o.l0 - lat : lat > o.l1 ? lat - o.l1 : 0; if (gap > 0.45 && gap < 1.35) { o.nm = true; n++; } }
    for (const m of f.mv) { if (m.nm || m.t === 'laser') continue; const q = moverPos(m, RT.clock), half = m.t === 'car' ? 0.9 : 0.55, ls = m.t === 'car' ? 2.0 : 0.95; if (Math.abs(s - q.s) < ls) { const gap = Math.abs(lat - q.lat) - half; if (gap > 0.45 && gap < 1.45) { m.nm = true; n++; } } }
  }
  return n;
}
export function chasmAt(s) { const k = Math.floor(s / CH); for (let kk = k - 1; kk <= k + 1; kk++) { if (kk < 0) continue; const f = feat(kk); if (f.chasm && s > f.chasm[0] - 12 && s < f.chasm[1]) return f; } return null; }
