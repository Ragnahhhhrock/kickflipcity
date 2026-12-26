import * as THREE from 'three';
import { CH, HW, ZONES, ZONE_LEN, cx, cy, groundY, feat, rng, zoneIdx } from './track.js';
const mkMat = (c) => new THREE.LineBasicMaterial({ color: c });

const colCache = {};
const C = (hex) => colCache[hex] || (colCache[hex] = new THREE.Color(hex));
const tmpO = new THREE.Object3D(), V = new THREE.Vector3();
const niCache = new Map(), edgeCache = new Map();
const ni = (g) => { let n = niCache.get(g); if (!n) { n = g.index ? g.toNonIndexed() : g; niCache.set(g, n); } return n; };
const edges = (g, thr) => { const key = g.uuid + thr; let e = edgeCache.get(key); if (!e) { e = new THREE.EdgesGeometry(g, thr); edgeCache.set(key, e); } return e; };

export const G = {
  cone: new THREE.ConeGeometry(0.5, 1, 6), box: new THREE.BoxGeometry(1, 1, 1), cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 6), sph: new THREE.SphereGeometry(0.5, 7, 5),
  ramp: (() => { const g = new THREE.BufferGeometry(); const v = [-1, 0, 0, 1, 0, 0, -1, 0, -1, 1, 0, -1, -1, 1, -1, 1, 1, -1]; g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex([0, 1, 5, 0, 5, 4, 0, 4, 2, 1, 3, 5, 2, 4, 5, 2, 5, 3, 0, 2, 3, 0, 3, 1]); g.computeVertexNormals(); return g; })(),
  ring: new THREE.TorusGeometry(0.7, 0.08, 6, 18),
};

class Builder {
  constructor() { this.fp = []; this.fc = []; this.ep = []; this.ec = []; }
  mesh(geo, px, py, pz, sx, sy, sz, fill, edge, o = {}) {
    tmpO.position.set(px, py, pz); tmpO.scale.set(sx, sy, sz); tmpO.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ'); tmpO.updateMatrix();
    const m = tmpO.matrix, fc = C(fill), ec = C(edge), g = ni(geo), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { V.fromBufferAttribute(p, i).applyMatrix4(m); this.fp.push(V.x, V.y, V.z); this.fc.push(fc.r, fc.g, fc.b); }
    const e = edges(geo, o.thr || 30).attributes.position;
    for (let i = 0; i < e.count; i++) { V.fromBufferAttribute(e, i).applyMatrix4(m); this.ep.push(V.x, V.y, V.z); this.ec.push(ec.r, ec.g, ec.b); }
  }
  line(ax, ay, az, bx, by, bz, color, k = 1) { const c = C(color); this.ep.push(ax, ay, az, bx, by, bz); this.ec.push(c.r * k, c.g * k, c.b * k, c.r * k, c.g * k, c.b * k); }
  tri(a, b, c, color) { const cc = C(color); this.fp.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) this.fc.push(cc.r, cc.g, cc.b); }
}
const fillMat = new THREE.MeshBasicMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
const lineMat = new THREE.LineBasicMaterial({ vertexColors: true });
const ringMat = new THREE.MeshBasicMaterial({ color: '#c9a21e' });

function groundGrid(B, z, s0, s1, lats, fillCol, gridCol, yfn, pit, dim = 1) {
  const ss = []; for (let s = s0; s <= s1 + 0.01; s += 5) ss.push(s);
  const P = ss.map((s) => lats.map((l) => { let y = yfn(s, l); if (pit && s >= pit[0] - 0.01 && s <= pit[1] + 0.01 && Math.abs(l) <= 7.5) y -= 26; return [cx(s) + l, y, -s]; }));
  for (let i = 0; i < ss.length - 1; i++) for (let j = 0; j < lats.length - 1; j++) { const a = P[i][j], b = P[i][j + 1], c = P[i + 1][j], d = P[i + 1][j + 1]; B.tri(a, b, c, fillCol); B.tri(b, d, c, fillCol); }
  const off = (p) => [p[0], p[1] + 0.03, p[2]];
  for (let i = 0; i < ss.length; i++) for (let j = 0; j < lats.length; j++) {
    const a = off(P[i][j]);
    if (j < lats.length - 1 && !(Math.abs(lats[j]) < 7.5 && lats[j + 1] > 0 && lats[j] < 0 && !pit)) { const b = off(P[i][j + 1]); B.line(a[0], a[1], a[2], b[0], b[1], b[2], gridCol, dim); }
    if (i < ss.length - 1 && !(Math.abs(lats[j]) < 6 && !pit)) { const b = off(P[i + 1][j]); B.line(a[0], a[1], a[2], b[0], b[1], b[2], gridCol, dim); }
  }
}
const GL = [-80, -60, -45, -32, -22, -15, -10, -7, 7, 10, 15, 22, 32, 45, 60, 80];

export function buildChunk(k) {
  const grp = new THREE.Group(), B = new Builder(), s0 = k * CH, s1 = s0 + CH, zi = zoneIdx(s0), Z = ZONES[zi], f = feat(k), r = rng(k + 99), pit = f.chasm;
  groundGrid(B, zi, s0, s1, GL, Z.fill, Z.grid, groundY, pit, 0.9);
  if (zi === 3) groundGrid(B, zi, s0, s1, [22, 40, 60, 90], '#02101a', '#00e5ff', (s) => cy(s) - 2, null, 0.7);
  // road
  const ranges = pit ? [[s0, pit[0]], [pit[1], s1]] : [[s0, s1]];
  ranges.forEach(([a, b]) => {
    if (b - a < 0.5) return;
    const n = Math.max(1, Math.round((b - a) / 5)), step = (b - a) / n;
    for (let i = 0; i < n; i++) { const sa = a + i * step, sb = sa + step; const p = (s, l) => [cx(s) + l, cy(s), -s]; B.tri(p(sa, -HW), p(sa, HW), p(sb, -HW), '#0a0120'); B.tri(p(sa, HW), p(sb, HW), p(sb, -HW), '#0a0120'); }
    for (let s = a; s < b - 0.01; s += 1.5) for (const l of [-HW, HW]) { const e = Math.min(b, s + 1.5); B.line(cx(s) + l, cy(s) + 0.05, -s, cx(e) + l, cy(e) + 0.05, -e, Z.road); }
    for (let s = Math.ceil(a / 6) * 6; s < b - 2; s += 6) { for (const l of [-1.7, 1.7]) B.line(cx(s) + l, cy(s) + 0.05, -s, cx(s + 2.2) + l, cy(s + 2.2) + 0.05, -(s + 2.2), '#ffffff', 0.55); }
  });
  // features
  const yawAt = (s) => -Math.atan(cx(s + 1) - cx(s)), pitchAt = (a, b) => Math.atan((cy(b) - cy(a)) / (b - a));
  f.ramps.forEach((rp) => { const L = rp.s1 - rp.s0; B.mesh(G.ramp, cx(rp.s0) + rp.lat, cy(rp.s0), -rp.s0, rp.w, rp.h, L, '#2a0a00', rp.big ? '#ff9a1f' : '#ffb000', { ry: yawAt(rp.s0 + L / 2), rx: pitchAt(rp.s0, rp.s1) }); });
  f.rails.forEach((rl) => {
    const L = rl.s1 - rl.s0, sm_ = (rl.s0 + rl.s1) / 2, yw = yawAt(sm_), pt = pitchAt(rl.s0, rl.s1);
    B.mesh(G.box, cx(sm_) + rl.lat, cy(sm_) + rl.h - 0.06, -sm_, 0.14, 0.12, L, '#1a1400', '#ffe14a', { ry: yw, rx: pt });
    for (let i = 0; i < 5; i++) { const s = rl.s0 + (i + 0.5) * L / 5; B.mesh(G.box, cx(s) + rl.lat, cy(s) + rl.h / 2 - 0.05, -s, 0.1, rl.h - 0.1, 0.1, '#111', '#8888aa'); }
  });
  f.obs.forEach((o) => {
    const sm_ = (o.s0 + o.s1) / 2, lm = (o.l0 + o.l1) / 2, w = o.l1 - o.l0, d = o.s1 - o.s0, x = cx(sm_) + lm, y = cy(sm_), yw = yawAt(sm_);
    if (o.t === 'cone') { B.mesh(G.cone, x, y + 0.5, -sm_, 0.9, 1, 0.9, '#2a0508', '#ff3b5c'); B.mesh(G.box, x, y + 0.04, -sm_, 1, 0.08, 1, '#2a0508', '#ff3b5c'); }
    else if (o.t === 'barrier') { B.mesh(G.box, x, y + o.h / 2, -sm_, w, o.h, d, '#1a0420', '#ff2fd0', { ry: yw }); for (let i = 0; i < 4; i++) B.line(cx(sm_) + o.l0 + (i + 0.5) * w / 4 - 0.5, y, -sm_ + 0.0, cx(sm_) + o.l0 + (i + 0.5) * w / 4 + 0.5, y + o.h, -sm_ + 0.0, '#ffe14a', 0.8); }
    else if (o.t === 'crate') { B.mesh(G.box, x, y + o.h / 2, -sm_, w, o.h, d, '#1f1400', '#ffb000', { ry: yw }); }
    else { B.mesh(G.box, x, y + o.h / 2, -sm_, w, o.h, d, '#2a0008', '#ff2a4d', { ry: yw }); for (let i = 1; i < 4; i++) B.line(x - w / 2, y + o.h * i / 4, -sm_ + d / 2, x + w / 2, y + o.h * i / 4, -sm_ + d / 2, '#ff6a8a', 0.8); }
  });
  if (f.gate) {
    const s = f.gate.s, x = cx(s), y = cy(s), yw = yawAt(s);
    [-HW - 0.6, HW + 0.6].forEach((l) => B.mesh(G.box, x + l, y + 3.5, -s, 0.6, 7, 0.6, '#0a1a22', '#00f0ff', { ry: yw }));
    B.mesh(G.box, x, y + 7.2, -s, HW * 2 + 2.4, 0.8, 0.8, '#220a22', '#ff2fd0', { ry: yw });
    for (let i = -4; i <= 4; i++) B.line(x + i * 1.2, y + 7.2, -s, x + i * 1.2 + 0.7, y + 4.4, -s, '#ffe14a', 0.55);
    grp.userData.gate = f.gate;
  }
  f.pads.forEach((pd) => { for (let q = 0; q < 3; q++) { const s = pd.s + q * 1.2, x = cx(s) + pd.lat, y = cy(s) + 0.07, w = 1.5; B.line(x - w, y, -s - 0.7, x, y, -s + 0.2, q % 2 ? '#ffe14a' : '#00f0ff'); B.line(x + w, y, -s - 0.7, x, y, -s + 0.2, q % 2 ? '#ffe14a' : '#00f0ff'); B.line(x - w, y, -s - 0.9, x, y, -s, q % 2 ? '#ffe14a' : '#00f0ff'); B.line(x + w, y, -s - 0.9, x, y, -s, q % 2 ? '#ffe14a' : '#00f0ff'); } });
  // zone props
  const N = zi === 1 ? 9 : 8;
  for (let i = 0; i < N; i++) {
    const s = s0 + r() * CH, side = i % 2 ? 1 : -1, lat = side * (9 + r() * 28);
    if (zi === 3 && lat > 11) continue; if (pit && s > pit[0] - 2 && s < pit[1] + 2 && Math.abs(lat) < 14) continue;
    const x = cx(s) + lat, y = groundY(s, lat), z = -s, a = Z.a, b = Z.b;
    if (zi === 0) { const h = 5 + r() * 6; B.mesh(G.cyl, x, y + 1, z, 0.6, 2, 0.6, '#0a0a05', '#7a4a1a'); B.mesh(G.cone, x, y + 2 + h * 0.5, z, 3.2 + r() * 1.5, h, 3.2, '#021a0c', a, { thr: 20 }); B.mesh(G.cone, x, y + 2 + h * 0.8, z, 2.2, h * 0.5, 2.2, '#021a0c', b, { thr: 20 }); }
    else if (zi === 1) { const h = 8 + r() * 28, w = 5 + r() * 4, col = [a, b, '#ff2fd0', '#9b7bff'][Math.floor(r() * 4)]; B.mesh(G.box, x, y + h / 2, z, w, h, w, '#0a0414', col); for (let q = 1; q < h / 2.6; q++) { const yy = y + q * 2.6; B.line(x - w / 2, yy, z + w / 2, x + w / 2, yy, z + w / 2, col, 0.5); B.line(x + w / 2, yy, z - w / 2, x + w / 2, yy, z + w / 2, col, 0.5); } }
    else if (zi === 2) { if (r() < 0.6) { const h = 3 + r() * 3; B.mesh(G.cyl, x, y + h / 2, z, 1, h, 1, '#1a0a00', a); B.mesh(G.box, x + 1, y + h * 0.6, z, 1.4, 0.4, 0.4, '#1a0a00', a); B.mesh(G.box, x + 1.6, y + h * 0.8, z, 0.4, 1.2, 0.4, '#1a0a00', a); } else B.mesh(G.sph, x, y + 0.8, z, 4 + r() * 3, 3 + r() * 2, 4 + r() * 3, '#1a0600', b); }
    else if (zi === 3) { const h = 5 + r() * 2; B.mesh(G.cyl, x, y + h / 2, z, 0.5, h, 0.5, '#101010', '#00f0ff'); B.mesh(G.sph, x, y + h, z, 4, 1.2, 4, '#1a0414', a); B.mesh(G.sph, x + 0.8, y + h - 0.4, z + 0.8, 3, 0.8, 3, '#1a0414', b); }
    else { const h = 8 + r() * 10, w = 4 + r() * 3; B.mesh(G.cone, x, y + h / 2, z, w * 2, h, w * 2, '#0a0a18', a, { thr: 15 }); if (r() < 0.5) B.mesh(G.cone, x, y + h * 0.84, z, 3.6, h * 0.32, 3.6, '#101028', '#ffffff', { thr: 15 }); }
  }
  for (let i = 0; i < 2; i++) { const s = s0 + r() * CH, side = i ? 1 : -1, lat = side * (70 + r() * 40), h = 40 + r() * 50; if (zi === 3 && side > 0) continue; B.mesh(G.cone, cx(s) + lat, groundY(s, side * 60) + h / 2 - 4, -s, 44 + r() * 28, h, 44, '#06020e', '#7b4bff', { thr: 15 }); }
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(B.fp, 3)); fg.setAttribute('color', new THREE.Float32BufferAttribute(B.fc, 3));
  const eg = new THREE.BufferGeometry(); eg.setAttribute('position', new THREE.Float32BufferAttribute(B.ep, 3)); eg.setAttribute('color', new THREE.Float32BufferAttribute(B.ec, 3));
  const fm = new THREE.Mesh(fg, fillMat), em = new THREE.LineSegments(eg, lineMat); fm.frustumCulled = em.frustumCulled = false;
  grp.add(fm, em);
  grp.userData.rings = [];
  f.rings.forEach((rg) => { const m = new THREE.Mesh(G.ring, ringMat); m.position.set(cx(rg.s) + rg.lat, cy(rg.s) + rg.y, -rg.s); m.rotation.y = -Math.atan(cx(rg.s + 1) - cx(rg.s)); m.userData.rg = rg; grp.add(m); grp.userData.rings.push(m); });
  grp.userData.movers = f.mv.map((m) => { const o = makeMover(m); grp.add(o.root); return o; });
  grp.userData.geos = [fg, eg];
  return grp;
}
export function disposeChunk(grp) { grp.userData.geos.forEach((g) => g.dispose()); }

// ---- sky ----
export function makeSky() {
  const skyMat = new THREE.ShaderMaterial({ uniforms: { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() } }, vertexShader: 'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 top;uniform vec3 hor;varying vec3 vP;void main(){float h=normalize(vP).y;vec3 c=mix(hor,top,pow(clamp(h,0.,1.),.5));if(h<0.)c=hor*.5;gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}', side: THREE.BackSide, depthWrite: false, fog: false });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(500, 24, 12), skyMat); dome.renderOrder = -3; dome.frustumCulled = false;
  const tex = (draw, sz = 256) => { const c = document.createElement('canvas'); c.width = c.height = sz; draw(c.getContext('2d'), sz); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const sunTex = tex((g, n) => { const gr = g.createLinearGradient(0, 0, 0, n); gr.addColorStop(0, '#ffe14a'); gr.addColorStop(0.5, '#ff5ec8'); gr.addColorStop(1, '#a020f0'); g.fillStyle = gr; g.beginPath(); g.arc(n / 2, n / 2, n / 2 - 2, 0, 7); g.fill(); g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 7; i++) { const y = n * (0.5 + i * 0.075), h = 2 + i * 2.2; g.fillRect(0, y, n, h); } });
  const moonTex = tex((g, n) => { g.fillStyle = '#bff6ff'; g.beginPath(); g.arc(n / 2, n / 2, n / 2 - 2, 0, 7); g.fill(); g.fillStyle = '#6fd0e8'; [[0.38, 0.4, 0.09], [0.6, 0.55, 0.12], [0.5, 0.25, 0.06], [0.35, 0.68, 0.07]].forEach(([x, y, r]) => { g.beginPath(); g.arc(n * x, n * y, n * r, 0, 7); g.fill(); }); });
  const sun = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), new THREE.MeshBasicMaterial({ map: sunTex, transparent: true, fog: false, depthWrite: false }));
  const moon = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshBasicMaterial({ map: moonTex, transparent: true, fog: false, depthWrite: false }));
  sun.renderOrder = moon.renderOrder = -2;
  const sp = []; for (let i = 0; i < 280; i++) { const a = Math.random() * 6.28, b = Math.random() * 1.3 + 0.08, rr = 450; sp.push(Math.cos(a) * Math.cos(b) * rr, Math.sin(b) * rr, Math.sin(a) * Math.cos(b) * rr); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  const stars = new THREE.Points(sg, new THREE.PointsMaterial({ size: 2.2, color: '#ffffff', fog: false, sizeAttenuation: false, depthWrite: false })); stars.renderOrder = -2;
  return { dome, sun, moon, stars, skyMat };
}

const moverGeo = { box: new THREE.BoxGeometry(1, 1, 1), cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 8) };
const moverEdges = { box: new THREE.EdgesGeometry(moverGeo.box), cyl: new THREE.EdgesGeometry(moverGeo.cyl, 20) };
const darkMat = new THREE.MeshBasicMaterial({ color: '#0a0420' });
function addBox(parent, geoKey, x, y, z, sx, sy, sz, edge) { const m = new THREE.Mesh(moverGeo[geoKey], darkMat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.add(new THREE.LineSegments(moverEdges[geoKey], mkMat(edge))); parent.add(m); return m; }
function makeMover(m) {
  const root = new THREE.Group(), o = { root, m };
  if (m.t === 'car') { addBox(root, 'box', 0, 0.5, 0, 1.8, 0.7, 3.6, '#ff2fd0'); addBox(root, 'box', 0, 1.1, 0.2, 1.4, 0.5, 1.8, '#00f0ff'); addBox(root, 'box', 0, 0.55, 1.85, 1.5, 0.15, 0.1, '#ff3b5c'); addBox(root, 'box', 0, 0.55, -1.85, 1.5, 0.15, 0.1, '#ffffff'); }
  else if (m.t === 'barrel') { o.spin = new THREE.Object3D(); const c = addBox(o.spin, 'cyl', 0, 0, 0, 1.0, 1.4, 1.0, '#ff9a1f'); c.rotation.x = Math.PI / 2; o.spin.position.y = 0.5; root.add(o.spin); }
  else { addBox(root, 'box', -HW - 0.2, 0.7, 0, 0.3, 1.4, 0.3, '#ff3b5c'); addBox(root, 'box', HW + 0.2, 0.7, 0, 0.3, 1.4, 0.3, '#ff3b5c'); o.beam = addBox(root, 'box', 0, 0.28, 0, HW * 2, 0.12, 0.16, '#ff3b5c'); o.beam.material = new THREE.MeshBasicMaterial({ color: '#ff3b5c' }); }
  return o;
}
