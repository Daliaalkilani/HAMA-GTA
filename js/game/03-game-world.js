// سماء حماة — part 3 of 9 (files run in order and share one scope)
'use strict';
const mashSpots = [];
const FILLED = fillCity();
// true when any corner or the centre of a footprint is inside a landmark plot
function clearHit(pts, cx, cz) { return CLEAR.some((c) => (c[0] - cx) ** 2 + (c[1] - cz) ** 2 < c[2] * c[2] || pts.some((q) => (c[0] - q[0]) ** 2 + (c[1] - q[1]) ** 2 < c[2] * c[2])); }
function buildCity() {
  const W = { pos: [], uv: [], col: [], nor: [] }, O = { pos: [], uv: [], col: [], nor: [] }, R = { pos: [], uv: [], col: [] };
  const tc = new THREE.Color();
  D.b.forEach(([pts, lv], bi) => {
    if (pts.some((q) => groundH(q[0], q[1]) > 2)) return; // nothing on the citadel tell
    let cx = 0, cz = 0; pts.forEach((q) => { cx += q[0]; cz += q[1]; }); cx /= pts.length; cz /= pts.length;
    if (clearHit(pts, cx, cz)) return; // keep landmark plots open (centre AND every corner, so big blocks can't poke into a plot)
    const old = Math.hypot(cx - (-250), cz - (-230)) < OLD_R && lv <= 2;
    let tLo = 1e9, tHi = -1e9; [...pts, [cx, cz]].forEach((q) => { const t = Math.max(0, terH(q[0], q[1])); tLo = Math.min(tLo, t); tHi = Math.max(tHi, t); });
    for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; const t = Math.max(0, terH((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)); tLo = Math.min(tLo, t); tHi = Math.max(tHi, t); }
    const L = tHi, base = tLo - 0.8;
    const h = lv * 3.3 + 0.6;
    const T = old ? O : W;
    tc.set(old ? PAL_OLD[bi % 3] : PAL[bi % PAL.length]);
    // signed area
    let s = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; s += a[0] * b[1] - b[0] * a[1]; }
    const sgn = s > 0 ? 1 : -1;
    let per = (bi * 7.3) % 24; // random atlas offset
    const vOff = ((bi * 3) % 8) * 3.3;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); if (l < 0.2) continue;
      const nx = (dz / l) * sgn, nz = (-dx / l) * sgn;
      const u0 = per / (old ? 6 : 3 * 8), u1 = (per + l) / (old ? 6 : 3 * 8); per += l;
      const v0 = (vOff - (L - base)) / (old ? 4 : 3.3 * 8), v1 = (vOff + h) / (old ? 4 : 3.3 * 8);
      const A0 = [a[0], base, a[1]], B0 = [b[0], base, b[1]], B1 = [b[0], L + h, b[1]], A1 = [a[0], L + h, a[1]];
      // cross(d, up) = (-dz, 0, dx); CCW-from-outside if it matches outward normal
      const ccw = (-dz * nx + dx * nz) > 0;
      const tri = ccw ? [[A0, u0, v0], [B0, u1, v0], [B1, u1, v1], [A0, u0, v0], [B1, u1, v1], [A1, u0, v1]]
                      : [[A0, u0, v0], [B1, u1, v1], [B0, u1, v0], [A0, u0, v0], [A1, u0, v1], [B1, u1, v1]];
      for (const [P, u, v] of tri) { T.pos.push(P[0], P[1], P[2]); T.uv.push(u, v); T.nor.push(nx, 0, nz); T.col.push(tc.r, tc.g, tc.b); }
    }
    // roof
    const c2 = pts.map((q) => new THREE.Vector2(q[0], q[1]));
    let tris = []; try { tris = THREE.ShapeUtils.triangulateShape(c2, []); } catch (e) {}
    const rc = old ? 0.93 : 0.88 + (bi % 5) * 0.03;
    for (const t of tris) {
      const [p0, p1, p2] = t.map((k) => c2[k]);
      const up = (p1.x - p0.x) * (p2.y - p0.y) - (p2.x - p0.x) * (p1.y - p0.y) < 0; // from above (+y) CCW
      for (const q of up ? [p0, p1, p2] : [p0, p2, p1]) { R.pos.push(q.x, L + h, q.y); R.col.push(rc, rc, rc * 0.97); }
    }
    // collision + roof props
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; pts.forEach((q) => { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); z0 = Math.min(z0, q[1]); z1 = Math.max(z1, q[1]); });
    const id = colliders.push({ pts, h: L + h, x0, x1, z0, z1, abs: true }) - 1;
    for (let gx = Math.floor(x0 / GRID); gx <= Math.floor(x1 / GRID); gx++) for (let gz = Math.floor(z0 / GRID); gz <= Math.floor(z1 / GRID); gz++) {
      const k = gx + ',' + gz; if (!grid.has(k)) grid.set(k, []); grid.get(k).push(id);
    }
    if (old && lv === 2 && rand() < 0.7) { // red wooden mashrabiya bay on the longest wall
      let bl = 0, bk = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > bl) { bl = l; bk = i; } }
      if (bl > 5) { const a = pts[bk], b = pts[(bk + 1) % pts.length], dx = (b[0] - a[0]) / bl, dz = (b[1] - a[1]) / bl; const nx = dz * sgn, nz = -dx * sgn;
        mashSpots.push([(a[0] + b[0]) / 2 + nx * 0.7, (a[1] + b[1]) / 2 + nz * 0.7, Math.atan2(-dz, dx), Math.min(bl * 0.45, 6), L]); }
    }
    if (!old && lv >= 2 && (x1 - x0) > 9 && (z1 - z0) > 9 && rand() < 0.62) solarSpots.push([cx, L + h, cz, Math.atan2(pts[1][1] - pts[0][1], pts[1][0] - pts[0][0])]);
  });
  const mk = (T, mat) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(T.pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(T.uv, 2));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(T.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(T.col, 3));
    const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; m.userData.noDrape = true; scene.add(m); return m;
  };
  mk(W, new THREE.MeshStandardMaterial({ map: facadeTex, vertexColors: true, roughness: 0.85, metalness: 0 }));
  mk(O, new THREE.MeshStandardMaterial({ map: stoneTex, vertexColors: true, roughness: 0.95 }));
  const rg = new THREE.BufferGeometry();
  rg.setAttribute('position', new THREE.Float32BufferAttribute(R.pos, 3));
  rg.setAttribute('color', new THREE.Float32BufferAttribute(R.col, 3));
  const ruv = []; for (let i = 0; i < R.pos.length; i += 3) ruv.push(R.pos[i] / 10, R.pos[i + 2] / 10);
  rg.setAttribute('uv', new THREE.Float32BufferAttribute(ruv, 2));
  rg.computeVertexNormals();
  const rm = new THREE.Mesh(rg, new THREE.MeshStandardMaterial({ map: roofTex, vertexColors: true, roughness: 0.95 }));
  rm.receiveShadow = true; rm.castShadow = false; rm.userData.noDrape = true; scene.add(rm);
}
// Asi Square is ringed by 5-7 storey blocks with shops (photos)
if (LM0('clock')) { const K = LM0('clock'); D.b.forEach((b) => { let cx = 0, cz = 0; b[0].forEach((q) => { cx += q[0]; cz += q[1]; }); cx /= b[0].length; cz /= b[0].length; if (Math.hypot(cx - K.x, cz - K.z) < 170 && b[1] < 5) b[1] = 5 + Math.round(rand() * 2); }); }
buildCity();

// mashrabiya: projecting red-brown wooden lattice bays of old Hama houses
(function mashrabiya() {
  const n = mashSpots.length; if (!n) return;
  const lat = canvasTex(128, 128, (c, w, h) => { c.fillStyle = '#6e2f1f'; c.fillRect(0, 0, w, h); c.strokeStyle = '#3a160d'; c.lineWidth = 3;
    for (let i = -w; i < w * 2; i += 12) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i + h, h); c.stroke(); c.beginPath(); c.moveTo(i, h); c.lineTo(i + h, 0); c.stroke(); }
    c.fillStyle = '#8b3b26'; c.fillRect(0, 0, w, 10); c.fillRect(0, h - 14, w, 14); c.fillRect(0, 0, 8, h); c.fillRect(w - 8, 0, 8, h); });
  const g = new THREE.BoxGeometry(1, 2.4, 1.3);
  const B = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ map: lat, roughness: 0.8 }), n);
  const Cn = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.25, 1.7), new THREE.MeshLambertMaterial({ color: '#4a1f14' }), n);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  mashSpots.forEach(([x, z, a, w, L], i) => { e.set(0, a, 0); q.setFromEuler(e);
    m.compose(new THREE.Vector3(x, 4.6 + L, z), q, new THREE.Vector3(w, 1, 1)); B.setMatrixAt(i, m);
    m.compose(new THREE.Vector3(x, 5.9 + L, z), q, new THREE.Vector3(w + 0.4, 1, 1)); Cn.setMatrixAt(i, m); });
  B.castShadow = true; B.userData.noDrape = Cn.userData.noDrape = true; scene.add(B, Cn);
})();
// solar panels + water tanks on roofs (very typical of Hama today)
(function roofProps() {
  const n = solarSpots.length;
  const panel = new THREE.BoxGeometry(6, 0.15, 2.4); panel.translate(0, 0, 0); panel.rotateX(-0.45);
  const pm = new THREE.MeshStandardMaterial({ color: '#1f3550', roughness: 0.25, metalness: 0.6 });
  const frame = new THREE.BoxGeometry(6, 1.4, 0.15);
  const tank = new THREE.CylinderGeometry(0.8, 0.8, 1.6, 10);
  const P = new THREE.InstancedMesh(panel, pm, n * 2), F = new THREE.InstancedMesh(frame, new THREE.MeshLambertMaterial({ color: '#8a8a8a' }), n * 2);
  const Tk = new THREE.InstancedMesh(tank, new THREE.MeshLambertMaterial({ color: '#e9e4da' }), n);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), S = new THREE.Vector3(1, 1, 1);
  solarSpots.forEach(([x, h, z, a], i) => {
    for (let k = 0; k < 2; k++) {
      e.set(0, -a + (k ? 0 : 0), 0); q.setFromEuler(e);
      const off = (k - 0.5) * 3.2;
      m.compose(new THREE.Vector3(x + Math.sin(a) * off, h + 1.4, z - Math.cos(a) * off), q, S); P.setMatrixAt(i * 2 + k, m);
      m.compose(new THREE.Vector3(x + Math.sin(a) * off, h + 0.7, z - Math.cos(a) * off + 0.0), q, S); F.setMatrixAt(i * 2 + k, m);
    }
    m.compose(new THREE.Vector3(x + Math.cos(a) * 4, h + 0.8, z + Math.sin(a) * 4), q.identity(), S); Tk.setMatrixAt(i, m);
  });
  [P, F, Tk].forEach((o) => { o.castShadow = true; o.userData.noDrape = true; scene.add(o); });
})();

function pointInPoly(x, z, p) {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    if (((p[i][1] > z) !== (p[j][1] > z)) && (x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0])) c = !c;
  }
  return c;
}
const extraColliders = []; // landmarks: {x,z,r,h}
function hitTest(x, y, z) {
  if (y < groundH(x, z) + 1.5) return 'ground';
  const k = Math.floor(x / GRID) + ',' + Math.floor(z / GRID); const L = grid.get(k);
  if (L) for (const id of L) { const b = colliders[id]; if (y < b.h && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && pointInPoly(x, z, b.pts)) return 'building'; }
  for (const c of extraColliders) if (y < c.h && (x - c.x) ** 2 + (z - c.z) ** 2 < c.r * c.r) return 'building';
  return null;
}

// ---------- trees ----------
const trees = { palm: [], cypress: [], round: [] };
const HRE = (() => { const t = EXT.stadium.find((q) => q[1] === 'horse_racing' && q[4] > 200); if (!t) return null; let [, , x, z, w, d, r] = t; if (w < d) { [w, d] = [d, w]; r += Math.PI / 2; } return { x, z, a: w / 2 + 4, b: d / 2 + 4, c: Math.cos(r), s: Math.sin(r) }; })();
const inHippo = (x, z) => { if (!HRE) return false; const dx = x - HRE.x, dz = z - HRE.z, u = HRE.c * dx - HRE.s * dz, v = HRE.s * dx + HRE.c * dz; return (u / HRE.a) ** 2 + (v / HRE.b) ** 2 < 1; };
function addTree(kind, x, z, s) { if (hitTest(x, 3, z) === 'building' || inWater(x, z) || inHippo(x, z)) return; trees[kind].push([x, groundH(x, z), z, s || 1]); }
// along the river banks
river.forEach((r) => { const p = r.p; for (let i = 1; i < p.length; i++) {
  const a = p[i - 1], b = p[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); const dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l;
  for (let t = 0; t < l; t += 13) for (const side of [-1, 1]) {
    if (rand() < 0.45) continue;
    const off = side * (25 + rand() * 18); const x = a[0] + dx * t - dz * off, z = a[1] + dz * t + dx * off;
    addTree(rand() < 0.35 ? 'cypress' : rand() < 0.5 ? 'palm' : 'round', x, z, 0.8 + rand() * 0.6);
  }
} });
// parks
D.g.forEach((p) => {
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; p.forEach((q) => { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); z0 = Math.min(z0, q[1]); z1 = Math.max(z1, q[1]); });
  const n = Math.min(80, ((x1 - x0) * (z1 - z0)) / 500);
  for (let i = 0; i < n; i++) { const x = lerp(x0, x1, rand()), z = lerp(z0, z1, rand()); if (pointInPoly(x, z, p)) addTree(rand() < 0.3 ? 'cypress' : rand() < 0.3 ? 'palm' : 'round', x, z, 0.8 + rand() * 0.7); }
});
// palms on the medians of main roads
// (only where the road runs straight between junctions, each palm on a kerbed red-earth median strip — never loose on the asphalt)
{ const JN = new Map(), key = (q) => Math.round(q[0] / 3) + ',' + Math.round(q[1] / 3);
  roads.forEach((r) => { const seen = new Set(); r.p.forEach((q) => { const k = key(q); if (!seen.has(k)) { seen.add(k); JN.set(k, (JN.get(k) || 0) + 1); } }); });
  const J = []; roads.forEach((r) => r.p.forEach((q) => { if (JN.get(key(q)) > 1) J.push(q); }));
  const JG = new Map(); J.forEach((q) => { const k = Math.floor(q[0] / 50) + ',' + Math.floor(q[1] / 50); if (!JG.has(k)) JG.set(k, []); JG.get(k).push(q); });
  const nearJ = (x, z, d) => { const gx = Math.floor(x / 50), gz = Math.floor(z / 50); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const L = JG.get((gx + i) + ',' + (gz + j)); if (L) for (const q of L) if ((q[0] - x) ** 2 + (q[1] - z) ** 2 < d * d) return true; } return false; };
  const med = []; const CL = D.lm.find((q) => q.id === 'clock');
  roads.filter((r) => r.c === 3).forEach((r) => { const p = r.p; for (let i = 1; i < p.length; i++) {
    const a = p[i - 1], b = p[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 40) continue;
    for (let t = 20; t < l - 20; t += 30) { const s = t / l, x = lerp(a[0], b[0], s), z = lerp(a[1], b[1], s);
      if (nearJ(x, z, 32) || (CL && Math.hypot(x - CL.x, z - CL.z) < 70) || inWater(x, z) || Math.hypot(x - (GOVMED.a[0] + GOVMED.b[0]) / 2, z - (GOVMED.a[1] + GOVMED.b[1]) / 2) < 45) continue;
      med.push([x, z, Math.atan2(b[0] - a[0], b[1] - a[1])]); addTree('palm', x, z, 0.9 + rand() * 0.3); }
  } });
  if (med.length) { const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1.8, 0.3, 26), new THREE.MeshLambertMaterial({ color: '#9c5a3c' }), med.length), ik = new THREE.InstancedMesh(new THREE.BoxGeometry(2.3, 0.22, 26.4), new THREE.MeshLambertMaterial({ color: '#d9d4c8' }), med.length);
    const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e4 = new THREE.Euler(), v4 = new THREE.Vector3(), s4 = new THREE.Vector3(1, 1, 1);
    med.forEach(([x, z, r], i) => { e4.set(0, r, 0); q4.setFromEuler(e4); m4.compose(v4.set(x, 0.42, z), q4, s4); im.setMatrixAt(i, m4); m4.compose(v4.set(x, 0.33, z), q4, s4); ik.setMatrixAt(i, m4); });
    im.receiveShadow = ik.receiveShadow = true; scene.add(ik, im); } }
// citadel park trees
for (let i = 0; i < 140; i++) { const x = castle.cx + (rand() * 2 - 1) * castle.rx, z = castle.cz + (rand() * 2 - 1) * castle.rz, d = castleD(x, z); if (d > 0.76 || (x > castle.cx + castle.rx * 0.2 && rand() < 0.7)) continue; addTree(rand() < 0.3 ? 'cypress' : 'round', x, z, 0.7 + rand() * 0.6); }

function treeGeo(kind) {
  const parts = [];
  if (kind === 'palm') {
    const t = new THREE.CylinderGeometry(0.25, 0.4, 11, 6); t.translate(0, 5.5, 0); parts.push([t, '#8a6a48']);
    for (let i = 0; i < 7; i++) { const f = new THREE.ConeGeometry(0.9, 6, 4, 1); f.translate(0, 3, 0); f.rotateX(1.9); f.rotateY((i / 7) * Math.PI * 2); f.translate(0, 11, 0); parts.push([f, '#4f7f35']); }
  } else if (kind === 'cypress') {
    const t = new THREE.ConeGeometry(1.4, 13, 7); t.translate(0, 7.2, 0); parts.push([t, '#2f4f2a']);
  } else {
    const t = new THREE.CylinderGeometry(0.25, 0.35, 3, 5); t.translate(0, 1.5, 0); parts.push([t, '#7a5a3a']);
    const c = new THREE.IcosahedronGeometry(3.2, 0); c.translate(0, 5, 0); parts.push([c, '#5f8a3f']);
  }
  return parts;
}
Object.keys(trees).forEach((kind) => {
  const L = trees[kind]; if (!L.length) return;
  treeGeo(kind).forEach(([g, col]) => {
    const im = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ color: col }), L.length);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    L.forEach(([x, y, z, s], i) => { e.set(0, (i * 2.4) % 6.28, 0); q.setFromEuler(e); m.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(s, s, s)); im.setMatrixAt(i, m); });
    im.castShadow = true; scene.add(im);
  });
});

// ---------- cars ----------
const carRoads = roads.filter((r) => r.c >= 2 && r.p.length > 1 && groundH(r.p[0][0], r.p[0][1]) < 0.5).map((r) => {
  const len = [0]; for (let i = 1; i < r.p.length; i++) len.push(len[i - 1] + Math.hypot(r.p[i][0] - r.p[i - 1][0], r.p[i][1] - r.p[i - 1][1]));
  return { p: r.p, len, total: len[len.length - 1], c: r.c };
}).filter((r) => r.total > 80);
// traffic like in Hama: private cars, yellow taxis (roof sign), white servees minibuses, motorbikes with a rider
const mergeG = (parts) => { const pos = [], col = []; parts.forEach(([g, c]) => { const n = g.toNonIndexed(); pos.push(...n.attributes.position.array); const cc = new THREE.Color(c); for (let i = 0; i < n.attributes.position.count; i++) col.push(cc.r, cc.g, cc.b); }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g; };
const BG = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x || 0, y || 0, z || 0);
const VEH = [
  { n: 260, v: [8, 15], lane: 1, geo: mergeG([[BG(4.3, 1.05, 1.85, 0, 0.85), '#ffffff'], [BG(2.3, 0.75, 1.65, -0.25, 1.75), '#ffffff'], [BG(2.35, 0.55, 1.68, -0.25, 1.75), '#2b3440']]), cols: ['#ffffff', '#d8d8d8', '#1d1d1d', '#9a2a2a', '#2a4a8a', '#c0c0c0', '#e8e8e8', '#5a6b4a'] },
  { n: 140, v: [9, 15], lane: 1, geo: mergeG([[BG(4.3, 1.05, 1.85, 0, 0.85), '#f2c200'], [BG(2.3, 0.75, 1.65, -0.25, 1.75), '#f2c200'], [BG(2.35, 0.55, 1.68, -0.25, 1.75), '#2b3440'], [BG(0.5, 0.3, 1.0, -0.25, 2.27), '#ffffff']]), cols: ['#ffffff'] },
  { n: 60, v: [7, 12], lane: 1.1, geo: mergeG([[BG(5.6, 1.9, 2.1, 0, 1.45), '#f4f4f0'], [BG(5.62, 0.6, 2.12, 0.2, 2.0), '#2b3440'], [BG(5.64, 0.25, 2.14, 0, 1.0), '#2d7fb8']]), cols: ['#ffffff'] },
  { n: 120, v: [10, 17], lane: 0.7, geo: mergeG([[BG(1.9, 0.5, 0.35, 0, 0.75), '#26282c'], [new THREE.CylinderGeometry(0.33, 0.33, 0.16, 8).rotateX(Math.PI / 2).translate(0.75, 0.33, 0), '#111'], [new THREE.CylinderGeometry(0.33, 0.33, 0.16, 8).rotateX(Math.PI / 2).translate(-0.75, 0.33, 0), '#111'], [BG(0.4, 0.85, 0.45, -0.15, 1.35), '#3a5a8a'], [new THREE.SphereGeometry(0.22, 8, 6).translate(-0.05, 2.0, 0), '#e9e9e9']]), cols: ['#ffffff', '#ffffff', '#ffffff'] },
];
const vehMeshes = [], carState = [], centreRoads = carRoads.filter((r) => Math.hypot(r.p[0][0], r.p[0][1]) < 1300);
VEH.forEach((V, kind) => {
  const m = new THREE.InstancedMesh(V.geo, new THREE.MeshStandardMaterial({ roughness: 0.4, metalness: 0.3, vertexColors: true }), V.n);
  m.castShadow = true; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  for (let i = 0; i < V.n; i++) {
    const r = rand() < 0.75 ? centreRoads[(rand() * centreRoads.length) | 0] : carRoads[(rand() * carRoads.length) | 0];
    carState.push({ m, i, r, d: rand() * r.total, dir: rand() < 0.5 ? 1 : -1, v: V.v[0] + rand() * (V.v[1] - V.v[0]), lane: V.lane });
    m.setColorAt(i, new THREE.Color(V.cols[i % V.cols.length]));
  }
  scene.add(m); vehMeshes.push(m);
});
const NCARS = carState.length, cars = vehMeshes[0];
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1), _e = new THREE.Euler();
function updateCars(dt) {
  for (let n = 0; n < NCARS; n++) {
    const c = carState[n]; c.d += c.v * c.dir * dt;
    if (c.d > c.r.total || c.d < 0) { c.dir *= -1; c.d = clamp(c.d, 0, c.r.total); }
    const L = c.r.len; let k = 1; while (k < L.length - 1 && L[k] < c.d) k++;
    const a = c.r.p[k - 1], b = c.r.p[k], t = (c.d - L[k - 1]) / ((L[k] - L[k - 1]) || 1);
    const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
    const lane = (c.r.c === 3 ? 3.6 : 2.3) * c.dir * c.lane;
    _v.set(lerp(a[0], b[0], t) + (-dz / l) * lane, 0.2, lerp(a[1], b[1], t) + (dx / l) * lane); if (TER.on) _v.y += terH(_v.x, _v.z);
    _e.set(0, Math.atan2(-dz * c.dir, dx * c.dir), 0); _q.setFromEuler(_e);
    _m.compose(_v, _q, _s); c.m.setMatrixAt(c.i, _m);
  }
  vehMeshes.forEach((m) => { m.instanceMatrix.needsUpdate = true; });
}
updateCars(0);

// ---------- landmark models ----------
const LM = {}; D.lm.forEach((l, i) => { LM[l.id] = l; l.n = i + 1; });
const M = {
  stone: new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.95 }),
  stoneW: new THREE.MeshStandardMaterial({ color: '#e7dcc6', roughness: 0.9 }),
  wood: new THREE.MeshStandardMaterial({ color: '#5a3e26', roughness: 0.9 }),
  woodL: new THREE.MeshStandardMaterial({ color: '#7a5634', roughness: 0.9 }),
  red: new THREE.MeshStandardMaterial({ color: '#c0503a', roughness: 0.8 }),
  white: new THREE.MeshStandardMaterial({ color: '#f1ece2', roughness: 0.8 }),
  brick: new THREE.MeshStandardMaterial({ color: '#b3583a', roughness: 0.9 }),
  dark: new THREE.MeshStandardMaterial({ color: '#2b2b2b', roughness: 0.9 }),
  glass: new THREE.MeshStandardMaterial({ color: '#7fa6c4', roughness: 0.05, metalness: 0.8 }),
  green: new THREE.MeshStandardMaterial({ color: '#2f6f5a', roughness: 0.6 }),
};
function shade(o) { o.traverse((c) => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } }); return o; }
function box(w, h, d, mat, x, y, z) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x || 0, (y || 0) + h / 2, z || 0); return m; }
function cyl(r1, r2, h, mat, seg, x, y, z) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg || 12), mat); m.position.set(x || 0, (y || 0) + h / 2, z || 0); return m; }
// ablaq stone (Hama's black & white banded masonry) for landmarks
const ablaqTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#e9dcc0'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 16) for (let x = (y / 16) % 2 ? -14 : 0; x < w; x += 28) {
    const row = (y / 16) % 8, dark = (row === 2 || row === 6) ? rand() < 0.85 : rand() < 0.06;
    g.fillStyle = dark ? ['#3b3936', '#4a4743', '#2f2d2b'][(rand() * 3) | 0] : ['#e8d9bb', '#dccaa6', '#efe2c6', '#d3bf98', '#c9b48c'][(rand() * 5) | 0];
    g.fillRect(x + 1, y + 1, 26, 14);
  }
  noise(g, w, h, 5000, 0.3, ['#8a7a60', '#fff', '#6a5a40']);
}, true);
M.ablaq = new THREE.MeshStandardMaterial({ map: ablaqTex, roughness: 0.95 });
M.cream = new THREE.MeshStandardMaterial({ color: '#efe6d3', roughness: 0.85 });
M.redW = new THREE.MeshStandardMaterial({ color: '#7a3424', roughness: 0.8 });
M.foam = new THREE.MeshStandardMaterial({ color: '#f4f7f6', roughness: 0.6, transparent: true, opacity: 0.85 });
M.wheel = new THREE.MeshStandardMaterial({ color: '#3e2a1a', roughness: 0.95 });
M.wheelL = new THREE.MeshStandardMaterial({ color: '#6a4a2c', roughness: 0.95 });
function setUV(geo, su, sv) { const uv = geo.attributes.uv, p = geo.attributes.position, n = geo.attributes.normal; for (let i = 0; i < uv.count; i++) { const ax = Math.abs(n.getX(i)), az = Math.abs(n.getZ(i)); const u = ax > az ? p.getZ(i) : p.getX(i); uv.setXY(i, u / su, p.getY(i) / sv); } return geo; }
function sbox(w, h, d, mat, x, y, z) { const m = new THREE.Mesh(setUV(new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), 7, 3.5), mat); m.position.set(x || 0, y || 0, z || 0); return m; }
// stone wall with round arches (aqueduct / qanater / bridge) built along +x, length L
function arcade(L, H, n, thick, opt) {
  opt = opt || {};
  const g = new THREE.Group(); const span = L / n;
  const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(L, 0); sh.lineTo(L, H); sh.lineTo(0, H); sh.lineTo(0, 0);
  for (let i = 0; i < n; i++) {
    const cx = span * (i + 0.5), w = span * (opt.open || 0.66), top = H * (opt.spring || 0.55);
    const hole = new THREE.Path(); hole.moveTo(cx - w / 2, 0); hole.lineTo(cx - w / 2, top); hole.absarc(cx, top, w / 2, Math.PI, 0, true); hole.lineTo(cx + w / 2, 0); hole.lineTo(cx - w / 2, 0);
    sh.holes.push(hole);
  }
  const geo = new THREE.ExtrudeGeometry(sh, { depth: thick, bevelEnabled: false, curveSegments: 12 });
  const uvs = geo.attributes.uv; for (let i = 0; i < uvs.count; i++) uvs.setXY(i, uvs.getX(i) / 7, uvs.getY(i) / 3.5);
  geo.translate(0, 0, -thick / 2);
  g.add(new THREE.Mesh(geo, M.ablaq));
  // cornice + water channel parapets on top
  g.add(sbox(L, 0.5, thick + 0.6, M.stoneW, L / 2, H, 0));
  if (opt.channel) { for (const sd of [1, -1]) { g.add(sbox(L, 0.5, 0.5, M.stoneW, L / 2, H + 0.25, sd * (thick / 2 - 0.25)));
      if (opt.fence) { const ir = opt.fence; g.add(sbox(L, 0.07, 0.09, ir, L / 2, H + 1.5, sd * (thick / 2 - 0.25))); g.add(sbox(L, 0.06, 0.08, ir, L / 2, H + 0.65, sd * (thick / 2 - 0.25)));
        for (let x = 0.25; x < L; x += 0.5) g.add(sbox(0.04, 1.0, 0.04, ir, x, H + 0.5, sd * (thick / 2 - 0.25)));
        for (let x = 0; x <= L + 0.01; x += 4) g.add(sbox(0.24, 1.2, 0.24, ir, x, H + 0.5, sd * (thick / 2 - 0.25)));
        for (let x = 6; x < L; x += 12) { g.add(sbox(0.14, 4.0, 0.14, ir, x, H + 0.5, sd * (thick / 2 - 0.25))); g.add(sbox(0.4, 0.55, 0.4, ir, x, H + 4.5, sd * (thick / 2 - 0.25))); } }
      else g.add(sbox(L, 0.9, 0.4, M.stoneW, L / 2, H + 0.5, sd * (thick / 2 - 0.2))); } }
  return g;
}
const spinners = [], jumpers = [], ducks = [], ZS = {};
function zsSeqMake() {
  if (ZS.seq) return true; if (!window.__ZS) return false;
  const urls = [__ZS.nakse, __ZS.boat, __ZS.tune].filter(Boolean); if (!urls.length) return false;
  ZS.seq = urls.map((u, i) => { const a = new Audio(u); a.volume = 0.55; a.loop = i === urls.length - 1; a.addEventListener('ended', () => { if (ZS.si === i && i < urls.length - 1) ZS.si = i + 1; }); return a; }); ZS.si = 0; return true;
}
// Hama noria, after the measured MWNF elevation drawing: wooden wheel with a close double rim and dense cross slats,
// ~16 long spokes per face that run past the hub off-centre (tangent to a small circle, so they cross like the real ones),
// an inner ring at about half the radius, a square hub, a stepped stone pyramid pier on the river side up to the axle,
// and the tall stone tower/wall on the bank side that carries the aqueduct at the top
function noria(R) {
  const g = new THREE.Group(), w = new THREE.Group();
  const seg = (x1, y1, x2, y2, z, t, mat) => {
    const l = Math.hypot(x2 - x1, y2 - y1); const b = new THREE.Mesh(new THREE.BoxGeometry(l, t, t * 0.8), mat);
    b.position.set((x1 + x2) / 2, (y1 + y2) / 2, z); b.rotation.z = Math.atan2(y2 - y1, x2 - x1); w.add(b);
  };
  const r0 = R * 0.075, NS = 16;
  [-1.05, 1.05].forEach((z, f) => {
    for (const [rr, t] of [[R, 0.2], [R * 0.93, 0.18], [R * 0.55, 0.14]]) { const rim = new THREE.Mesh(new THREE.TorusGeometry(rr, t, 4, 72), M.wheel); rim.position.z = z; w.add(rim); }
    for (let i = 0; i < NS; i++) {
      const a = (i / NS) * Math.PI * 2 + f * (Math.PI / NS), px = Math.cos(a) * R * 0.95, py = Math.sin(a) * R * 0.95;
      const ta = a + Math.acos(r0 / (R * 0.95)), tx = Math.cos(ta) * r0, ty = Math.sin(ta) * r0; // tangent point on the small circle
      const ex = tx + (tx - px) * 0.06, ey = ty + (ty - py) * 0.06; // runs a little past it, like the drawing
      seg(px, py, ex, ey, z, 0.26, i % 3 ? M.wheel : M.wheelL);
    }
  });
  // close slats across the double rim (the dense ladder look) + bucket boards outside the rim
  const nb = Math.round(R * 9);
  const slat = new THREE.BoxGeometry(0.16, 0.16, 2.5), board = new THREE.BoxGeometry(0.12, 0.9, 2.3);
  for (let i = 0; i < nb; i++) {
    const a = (i / nb) * Math.PI * 2;
    const s1 = new THREE.Mesh(slat, M.wheel); s1.position.set(Math.cos(a) * R * 0.965, Math.sin(a) * R * 0.965, 0); w.add(s1);
    if (i % 2 === 0) { const bd = new THREE.Mesh(board, M.wheelL); bd.position.set(Math.cos(a) * (R + 0.4), Math.sin(a) * (R + 0.4), 0); bd.rotation.z = a; w.add(bd); }
  }
  const hub = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.6, 3.2), M.wheel); w.add(hub);
  const ax = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 8, 10), M.wheelL); ax.rotation.x = Math.PI / 2; w.add(ax);
  const cy = R - 1.2; w.position.y = cy; g.add(w); spinners.push(w);
  // tall stone tower on the bank side (behind the wheel), as wide as about the wheel radius, up to the wheel top
  g.add(sbox(R * 0.95, 2 * R - 0.2, 3, M.ablaq, 0, -1.5, -3.4));
  // stepped stone pyramid pier on the river side, from the water up to the axle
  const steps = 9, base = R * 1.05, top = R * 0.3, sh = (cy + 1.5) / steps;
  for (let k = 0; k < steps; k++) g.add(sbox(base - (base - top) * (k / (steps - 1)), sh + 0.02, 2.2, M.ablaq, 0, -1.5 + k * sh, 2.5));
  g.add(sbox(top * 0.7, 0.8, 2.6, M.stoneW, 0, cy - 0.2, 2.5)); // bearing block under the axle
  // white water where the wheel dips into the river
  const foam = new THREE.Mesh(new THREE.BoxGeometry(R * 0.9, 0.25, 3.4), M.foam); foam.position.set(0, 0.12, 0); g.add(foam);
  return g;
}
function placeOnRiver(obj, l, off, yaw) {
  const r = nearestRiver(l.x, l.z);
  const side = Math.sign((l.x - r.x) * -r.dz + (l.z - r.z) * r.dx) || 1;
  obj.position.set(r.x + -r.dz * side * off, 0, r.z + r.dx * side * off);
  obj.rotation.y = Math.atan2(-r.dz, r.dx) + (side < 0 ? Math.PI : 0) + (yaw || 0);
  return { r, side };
}
// window-grid facade texture for tall modern buildings
function gridTex(cols, rows, wall, win, balcony) {
  return canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = wall; c.fillRect(0, 0, w, h); noise(c, w, h, 2000, 0.2, ['#b8ab96', '#fff']);
    const cw = w / cols, rh = h / rows;
    for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) {
      c.fillStyle = win; c.fillRect(k * cw + cw * 0.18, r * rh + rh * 0.22, cw * 0.64, rh * 0.55);
      if (balcony) { c.fillStyle = 'rgba(255,255,255,.9)'; c.fillRect(k * cw, r * rh + rh * 0.8, cw, rh * 0.12); }
    }
  }, true);
}
function texBox(w, h, d, tex, rx, ry, x, y, z) {
  const t = tex.clone(); t.needsUpdate = true; t.repeat.set(rx, ry);
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 }), new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 }), M.cream, M.cream, new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 }), new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 })]);
  m.position.set(x || 0, (y || 0) + h / 2, z || 0); return m;
}
function merlons(g, len, y, z, step, s, rotY) {
  for (let x = -len / 2; x <= len / 2 + 0.01; x += step) { const m = box(s, s * 1.3, s * 0.8, M.cream, 0, y, 0); const c = Math.cos(rotY || 0), sn = Math.sin(rotY || 0); m.position.x = x * c + z * sn; m.position.z = -x * sn + z * c; m.rotation.y = rotY || 0; g.add(m); }
}
function addLandmarks() {
  // ---- norias of Hama ----
  const nor = (id, R, n, gap, aq, off) => {
    const l = LM[id]; if (!l) return;
    const grp = new THREE.Group();
    for (let i = 0; i < n; i++) { const w = noria(R * (i % 2 ? 0.86 : 1)); w.position.x = (i - (n - 1) / 2) * gap; grp.add(w); }
    if (aq) { const a = arcade(aq, R * 2 - 2, Math.max(3, Math.round(aq / 6.5)), 3.4, { channel: true, spring: 0.62 }); a.rotation.y = -Math.PI / 2; a.position.set((n - 1) / 2 * gap, 0, 4.8); grp.add(a); }
    placeOnRiver(grp, l, off || 9);
    scene.add(shade(grp));
    extraColliders.push({ x: grp.position.x, z: grp.position.z, r: R + 3, h: R * 2 + 1 });
  };
  nor('jisriya', 10, 2, 24, 45);
  nor('muhammadiya', 11, 1, 0, 80);
  nor('four_norias', 8.5, 4, 18, 0);
  nor('kilaniya_noria', 9, 2, 15, 32);
  // user's photo: in front of the Kilaniya norias a long old stone building stands with its big arches in the water, white domes on the roof and a minaret; a stone weir/walkway runs through the water to the wheels
  if (LM.kilaniya_noria) { const l = LM.kilaniya_noria, r = nearestRiver(l.x, l.z), side = Math.sign((l.x - r.x) * -r.dz + (l.z - r.z) * r.dx) || 1, nx = -r.dz * side, nz = r.dx * side;
    const g = new THREE.Group(), L2 = 56, stone = M.stoneW || new THREE.MeshLambertMaterial({ color: '#cdbfa6' });
    const a = arcade(L2, 11, 4, 9, { open: 0.62, spring: 0.55 }); a.position.set(-L2 / 2, 0, 0); g.add(a);
    g.add(box(L2, 7, 9, stone, 0, 11, 0)); g.add(box(L2 + 0.6, 0.6, 9.6, stone, 0, 18, 0));
    for (let i = 0; i < 9; i++) g.add(box(1.1, 2.2, 0.3, M.dark, -L2 / 2 + 4 + i * 6, 13.5, 4.6));
    [-14, 0, 14].forEach((x) => { const d = new THREE.Mesh(new THREE.SphereGeometry(4.2, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), M.white); d.position.set(x, 18.3, 0); g.add(d); g.add(cyl(4.3, 4.3, 0.8, stone, 16, x, 18, 0)); });
    { const mn = new THREE.Group(); mn.add(box(4.2, 22, 4.2, stone, 0, 0, 0)); mn.add(box(5.2, 1, 5.2, stone, 0, 22, 0)); mn.add(box(3.2, 4, 3.2, M.white, 0, 23, 0)); mn.add(cyl(1.3, 1.6, 2.5, M.white, 8, 0, 27, 0)); const c2 = new THREE.Mesh(new THREE.ConeGeometry(1.4, 2.4, 8), M.white); c2.position.y = 30.7; mn.add(c2); mn.position.set(L2 / 2 - 6, 18, -1); g.add(mn); }
    const t = Math.atan2(-r.dz, r.dx); g.rotation.y = t + (side < 0 ? Math.PI : 0);
    const bx0 = r.x + nx * 17 + r.dx * 48, bz0 = r.z + nz * 17 + r.dz * 48; g.position.set(bx0, 0, bz0); // user 2026-12-27 «في قباب قدام جسر الكيلانية شيله كله»: the domed building is still built (keeps the build order) but no longer added to the scene, no colliders
    // stone weir / walkway in the water from the bank towards the wheels
    const wr = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.9, 44), new THREE.MeshLambertMaterial({ color: '#d9d2c2' })); wr.position.set(r.x + nx * 4 + r.dx * 10, 0.3, r.z + nz * 4 + r.dz * 10); wr.rotation.y = Math.atan2(r.dx, r.dz) + 0.25; scene.add(shade(wr)); }
  // ---- Bab al-Nahr qanater: free-standing round arches by the roundabout ----
  if (LM.qanater) { const a = arcade(48, 9.5, 6, 3, { open: 0.72, spring: 0.5 }); a.position.set(LM.qanater.x + 20, 0, LM.qanater.z + 28); a.rotation.y = 0.35; scene.add(shade(a)); }
  // ---- Hama clock tower (photo: cream shaft, red/white banded base with horseshoe arch, clock, triple-arch belfry, merlons) ----
  if (LM.clock) {
    // rebuilt from the user's photos: open base with 4 horseshoe arches in red/cream bands, lattice double-arch
    // stage, one lit clock per face, double-arch belfry, carved cornice and stepped merlons; yellow/black kerb
    const g = new THREE.Group(), l = LM.clock, W = 4.6;
    const cream = new THREE.MeshStandardMaterial({ color: '#eadfc8', roughness: 0.85 });
    const stone = canvasTex(64, 64, (c, w, h) => { c.fillStyle = '#e6dac2'; c.fillRect(0, 0, w, h); noise(c, w, h, 300, 0.12, ['#b9a98d']); }, true);
    const bands = canvasTex(64, 256, (c, w, h) => { c.fillStyle = '#eadfc8'; c.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 32) { c.fillStyle = '#d07a5a'; c.fillRect(0, y, w, 13); } }, false);
    const bandM = new THREE.MeshStandardMaterial({ map: bands, roughness: 0.85 });
    // base: corner piers + arched faces (horseshoe opening cut out of the texture)
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(box(1.25, 7, 1.25, bandM, sx * (W / 2 - 0.62), 0, sz * (W / 2 - 0.62)));
    const archT = canvasTex(256, 384, (c, w, h) => {
      c.fillStyle = '#eadfc8'; c.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 36) { c.fillStyle = '#d07a5a'; c.fillRect(0, y, w, 14); }
      // banded voussoirs around the horseshoe arch
      const cx = 128, cy = 200, R = 96;
      for (let i = 0; i < 14; i++) { const a0 = Math.PI * (0.78 + i * 0.104), a1 = a0 + Math.PI * 0.104; c.fillStyle = i % 2 ? '#eadfc8' : '#d07a5a'; c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, R, a0, a1); c.closePath(); c.fill(); }
      c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.arc(cx, cy, R - 22, Math.PI * 0.78, Math.PI * 2.22); c.lineTo(cx + (R - 22) * Math.cos(Math.PI * 0.22) - 6, h); c.lineTo(cx - (R - 22) * Math.cos(Math.PI * 0.22) + 6, h); c.closePath(); c.fill();
      c.globalCompositeOperation = 'source-over'; c.fillStyle = '#c9b99c'; c.fillRect(0, 0, w, 10);
    }, false);
    const archM = new THREE.MeshStandardMaterial({ map: archT, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.85 });
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; for (const off of [0.02, 1.1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.1, 7), archM); m.position.set(Math.sin(a) * (W / 2 + off - 1.1 + 0.02) , 3.5, Math.cos(a) * (W / 2 + off - 1.1 + 0.02)); m.rotation.y = a; g.add(m); } }
    g.add(box(W - 2.4, 0.15, W - 2.4, M.dark, 0, 0, 0));
    g.add(box(W + 0.35, 0.45, W + 0.35, cream, 0, 7, 0));
    // lattice stage: double horseshoe window with warm light behind the lattice
    const latT = canvasTex(256, 384, (c, w, h) => {
      c.fillStyle = '#e8dcc4'; c.fillRect(0, 0, w, h); noise(c, w, h, 1200, 0.1, ['#b9a98d']);
      c.fillStyle = '#cdbd9e'; c.fillRect(20, 40, w - 40, 300); c.fillStyle = '#e8dcc4'; c.fillRect(30, 52, w - 60, 280);
      const win = (x, ww) => { c.fillStyle = '#f2c76e'; c.beginPath(); c.moveTo(x, 320); c.lineTo(x, 150); c.arc(x + ww / 2, 150, ww / 2, Math.PI, 0); c.lineTo(x + ww, 320); c.fill();
        c.strokeStyle = 'rgba(120,80,30,.55)'; c.lineWidth = 2; for (let k = -10; k < 20; k++) { c.beginPath(); c.moveTo(x + k * 9, 90); c.lineTo(x + k * 9 + 240, 330); c.moveTo(x + k * 9 + 240, 90); c.lineTo(x + k * 9, 330); c.stroke(); } };
      c.save(); c.beginPath(); c.rect(40, 60, w - 80, 270); c.clip(); win(48, 70); win(138, 70); c.restore();
      c.fillStyle = '#e8dcc4'; c.fillRect(40, 320, w - 80, 20); [44, 122, 210].forEach((x) => { c.fillStyle = '#d8ccb2'; c.fillRect(x, 150, 6, 175); });
      c.fillStyle = '#c4b291'; for (let x = 24; x < w - 24; x += 12) c.fillRect(x, 20, 6, 14);
    }, false);
    const latM = new THREE.MeshStandardMaterial({ map: latT, roughness: 0.85, emissive: '#3a2a10', emissiveIntensity: 0.25 });
    g.add(box(W, 6, W, [latM, latM, cream, cream, latM, latM], 0, 7.45, 0)); // BoxGeometry with material array
    g.add(box(W + 0.4, 0.5, W + 0.4, cream, 0, 13.45, 0));
    // clock stage
    const clkT = canvasTex(256, 256, (c, w, h) => {
      c.fillStyle = '#d8ccb4'; c.fillRect(0, 0, w, h); noise(c, w, h, 900, 0.1, ['#a89a80']);
      c.fillStyle = '#b45a40'; c.beginPath(); c.arc(128, 128, 100, 0, 7); c.fill();
      c.fillStyle = '#eadfc8'; for (let i = 0; i < 24; i += 2) { c.beginPath(); c.moveTo(128, 128); c.arc(128, 128, 100, i / 24 * 6.283, (i + 1) / 24 * 6.283); c.fill(); }
    }, false);
    const clkM = new THREE.MeshStandardMaterial({ map: clkT, roughness: 0.85 });
    g.add(box(W, 4.6, W, [clkM, clkM, cream, cream, clkM, clkM], 0, 13.95, 0));
    const dial = canvasTex(256, 256, (c, w, h) => {
      c.fillStyle = '#fbfdf8'; c.beginPath(); c.arc(128, 128, 126, 0, 7); c.fill(); c.strokeStyle = '#2b2b2b'; c.lineWidth = 5; c.beginPath(); c.arc(128, 128, 118, 0, 7); c.stroke();
      c.fillStyle = '#222'; c.font = 'bold 30px Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      for (let i = 1; i <= 12; i++) { const a = i / 12 * 6.283 - Math.PI / 2; c.fillText(String(i), 128 + Math.cos(a) * 94, 128 + Math.sin(a) * 94); }
      c.lineCap = 'round'; c.lineWidth = 9; c.beginPath(); c.moveTo(128, 128); c.lineTo(128 + 40 * Math.cos(-0.3), 128 + 40 * Math.sin(-0.3) + 30); c.stroke();
      c.lineWidth = 6; c.beginPath(); c.moveTo(128, 128); c.lineTo(128, 50); c.stroke(); c.beginPath(); c.arc(128, 128, 8, 0, 7); c.fill();
    }, false);
    const dialM = new THREE.MeshBasicMaterial({ map: dial, transparent: true, alphaTest: 0.3 });
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, m = new THREE.Mesh(new THREE.CircleGeometry(1.55, 36), dialM); m.position.set(Math.sin(a) * (W / 2 + 0.04), 16.25, Math.cos(a) * (W / 2 + 0.04)); m.rotation.y = a; g.add(m); }
    g.add(box(W + 0.4, 0.45, W + 0.4, cream, 0, 18.55, 0));
    // belfry: double arch with columns, lit
    const belT = canvasTex(256, 320, (c, w, h) => {
      c.fillStyle = '#e8dcc4'; c.fillRect(0, 0, w, h); noise(c, w, h, 900, 0.1, ['#b9a98d']);
      const win = (x, ww) => { c.fillStyle = '#f0c46a'; c.beginPath(); c.moveTo(x, 280); c.lineTo(x, 120); c.arc(x + ww / 2, 120, ww / 2, Math.PI, 0); c.lineTo(x + ww, 280); c.fill(); c.fillStyle = '#5a4630'; c.fillRect(x + 8, 150, ww - 16, 130); };
      win(46, 74); win(136, 74); c.fillStyle = '#d6c8ac'; [38, 122, 212].forEach((x) => c.fillRect(x, 110, 8, 175));
      c.fillStyle = '#c4b291'; for (let x = 10; x < w - 10; x += 14) { c.beginPath(); c.arc(x + 7, 22, 6, 0, 7); c.fill(); }
    }, false);
    const belM = new THREE.MeshStandardMaterial({ map: belT, roughness: 0.85, emissive: '#3a2a10', emissiveIntensity: 0.25 });
    g.add(box(W - 0.2, 5, W - 0.2, [belM, belM, cream, cream, belM, belM], 0, 19, 0));
    g.add(box(W + 0.7, 0.6, W + 0.7, cream, 0, 24, 0));
    for (let i = 0; i < 4; i++) merlons(g, W + 0.6, 24.6, W / 2 + 0.2, 0.9, 0.45, i * Math.PI / 2);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(box(0.6, 1.3, 0.6, cream, sx * (W / 2 + 0.1), 24.6, sz * (W / 2 + 0.1)));
    // roundabout kerb: yellow/black blocks around a flower bed (as in the photo)
    const yk = new THREE.MeshLambertMaterial({ color: '#e8c21a' }), bk = new THREE.MeshLambertMaterial({ color: '#1d1d1d' });
    for (let k = 0; k < 28; k++) { const a = k / 28 * 6.283, kb = box(0.75, 0.45, 0.35, k % 2 ? yk : bk, Math.cos(a) * 5.2, -0.15, Math.sin(a) * 5.2); kb.rotation.y = -a + Math.PI / 2; g.add(kb); }
    g.add(cyl(5.1, 5.1, 0.3, new THREE.MeshLambertMaterial({ color: '#5a7d3a' }), 28, 0, -0.15, 0));
    for (let k = 0; k < 14; k++) { const a = k / 14 * 6.283; const fl = new THREE.Mesh(new THREE.SphereGeometry(0.35, 6, 4), new THREE.MeshLambertMaterial({ color: k % 3 ? '#f2b632' : '#e0525a' })); fl.position.set(Math.cos(a) * 4.3, 0.3, Math.sin(a) * 4.3); g.add(fl); }
    g.position.set(l.x, 0.3, l.z); g.rotation.y = 0.3; g.scale.setScalar(1.75); scene.add(shade(g));
    // warm night-style uplight glow on the shaft
    extraColliders.push({ x: l.x, z: l.z, r: 6.5, h: 45 });
    // decorated «طرطيرة حموية» (user's photos): painted blue/red body, fringe, crown of coloured lamps, striped cargo bed
    const tuk = () => { const t = new THREE.Group();
      const paint = canvasTex(128, 64, (c, w, h) => { c.fillStyle = '#1f3f9a'; c.fillRect(0, 0, w, h); c.fillStyle = '#c0282d'; c.fillRect(0, h * 0.55, w, h * 0.45);
        const fl = ['#ff7ab8', '#ffd23f', '#3ec1c9', '#ffffff']; for (let i = 0; i < 18; i++) { c.fillStyle = fl[i % 4]; const x = (i * 37) % w, y = (i * 23) % h; for (let k = 0; k < 5; k++) { c.beginPath(); c.arc(x + Math.cos(k * 1.26) * 3, y + Math.sin(k * 1.26) * 3, 2.2, 0, 7); c.fill(); } }
        c.fillStyle = '#e8e8e8'; for (let x = 0; x < w; x += 10) { c.beginPath(); c.moveTo(x, h * 0.55); c.lineTo(x + 5, h * 0.45); c.lineTo(x + 10, h * 0.55); c.fill(); } }, false);
      const pm = new THREE.MeshLambertMaterial({ map: paint }), red = new THREE.MeshLambertMaterial({ color: '#c0282d' }), teal = new THREE.MeshLambertMaterial({ color: '#16807f' });
      t.add(box(1.4, 1.1, 1.3, pm, 0, 0.45, 1.0)); t.add(box(0.9, 0.9, 0.6, pm, 0, 0.45, 1.9)); // cab + nose
      t.add(box(1.5, 0.08, 1.9, teal, 0, 1.75, 1.0)); // roof
      t.add(box(1.52, 0.25, 0.05, new THREE.MeshLambertMaterial({ color: '#f2c230' }), 0, 1.5, 1.97)); // fringe
      const bed = canvasTex(64, 64, (c, w, h) => { ['#1f3f9a', '#ffd23f', '#c0282d', '#ffd23f', '#16807f', '#ffd23f', '#1f3f9a'].forEach((col, i) => { c.fillStyle = col; c.fillRect(0, i * h / 7, w, h / 7); }); }, false);
      t.add(box(1.5, 0.12, 1.7, new THREE.MeshLambertMaterial({ map: bed }), 0, 0.45, -0.75));
      for (const sx of [-0.74, 0.74]) { t.add(box(0.05, 0.6, 1.7, pm, sx, 0.57, -0.75)); t.add(box(0.06, 0.06, 1.7, M.white, sx, 1.2, -0.75)); }
      t.add(box(1.5, 0.6, 0.05, pm, 0, 0.57, -1.6));
      const wheel = (x, z) => { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.18, 14), M.dark); w.rotation.z = Math.PI / 2; w.position.set(x, 0.32, z); t.add(w); const hb = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.2, 10), red); hb.rotation.z = Math.PI / 2; hb.position.set(x, 0.32, z); t.add(hb); };
      wheel(0, 2.05); wheel(-0.72, -0.9); wheel(0.72, -0.9);
      const lc = ['#ffd23f', '#2b59c3', '#d7263d', '#ff8c1a', '#ffd23f', '#2b59c3', '#d7263d', '#9bdcf2'];
      for (let i = 0; i < 16; i++) { const a = (i % 8) / 7 - 0.5, r2 = i < 8 ? 0 : 1; const b = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), new THREE.MeshBasicMaterial({ color: lc[i % 8] })); b.position.set(a * 1.3, 1.95 + r2 * 0.28, 1.75 - r2 * 0.15); t.add(b); }
      const hl = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), new THREE.MeshBasicMaterial({ color: '#fff6c8' })); hl.position.set(0, 0.95, 2.22); t.add(hl);
      t.scale.setScalar(1.8); return t; };
    { const a = 0.3 + 2.2, k1 = tuk(); k1.position.set(l.x + Math.cos(a) * 16, 0.3, l.z + Math.sin(a) * 16); k1.rotation.y = -a; scene.add(shade(k1));
 }
    // Syrian Telecom, Hama branch, facing the clock square (user's photos 2026-12-27): white art-deco block, stepped central tower with 3 tall barred windows,
    // red/blue «السورية للاتصالات · SYRIAN TELECOM» sign, three dark doors over a few steps, an LED screen on the corner
    const tg = new THREE.Group(), tW = new THREE.MeshStandardMaterial({ color: '#f1eee6', roughness: 0.8 }), tD = new THREE.MeshStandardMaterial({ color: '#23272c', roughness: 0.5 });
    tg.add(texBox(40, 12, 18, gridTex(6, 3, '#f1eee6', '#4a4f55', false), 3, 1, 0, 0, -1));
    tg.add(box(41, 0.7, 19, tW, 0, 12, -1)); tg.add(box(40.4, 0.4, 18.4, tW, 0, 4.2, -1));
    tg.add(box(14, 17, 3, tW, 0, 0, 8.6)); tg.add(box(11, 19.5, 2.4, tW, 0, 0, 8.3)); tg.add(box(7, 21, 1.8, tW, 0, 0, 8));   // stepped tower front
    [-3.2, 0, 3.2].forEach((x) => { tg.add(box(1.7, 5.2, 0.3, tD, x, 9.4, 10.2)); for (let k = 0; k < 4; k++) tg.add(box(0.08, 5.2, 0.1, M.white, x - 0.6 + k * 0.4, 9.4, 10.4)); tg.add(box(2.3, 0.3, 0.6, tW, x, 14.8, 10.2)); });
    [-3.6, 0, 3.6].forEach((x) => tg.add(box(2.8, 3.4, 0.3, tD, x, 0.9, 10.2)));                                       // three dark doors
    for (let s = 0; s < 3; s++) tg.add(box(14 - s, 0.3, 1.2, M.stoneW || tW, 0, s * 0.3, 11.4 - s * 0.6));             // steps
    const sign = canvasTex(512, 128, (c, w, h) => { c.fillStyle = '#f1eee6'; c.fillRect(0, 0, w, h); c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = 'rtl';
      c.fillStyle = '#1f4fa8'; c.font = '900 50px Cairo, sans-serif'; c.fillText('السورية للاتصالات', w / 2 + 30, 40); c.fillStyle = '#d2302a'; c.font = 'italic 900 40px Cairo, sans-serif'; c.direction = 'ltr'; c.fillText('SYRIAN TELECOM', w / 2 + 30, 96);
      c.lineWidth = 9; [['#d2302a', 0], ['#1f4fa8', 2.1], ['#9aa3ad', 4.2]].forEach(([col, a0]) => { c.strokeStyle = col; c.beginPath(); c.arc(70, 64, 34, a0, a0 + 1.8); c.stroke(); }); });
    const sm = new THREE.Mesh(new THREE.PlaneGeometry(10, 2.5), new THREE.MeshBasicMaterial({ map: sign })); sm.position.set(0, 5.2, 10.16); tg.add(sm);
    const scr = canvasTex(256, 128, (c, w, h) => { const gr = c.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#1d3b8a'); gr.addColorStop(1, '#c0282d'); c.fillStyle = gr; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = '900 34px Cairo, sans-serif'; c.textAlign = 'center'; c.direction = 'rtl'; c.fillText('حماة', w / 2, h / 2 + 10); });
    const sc = new THREE.Mesh(new THREE.PlaneGeometry(7, 3.6), new THREE.MeshBasicMaterial({ map: scr })); sc.position.set(-14, 6.5, 8.06); tg.add(sc); tg.add(box(7.4, 4, 0.3, tD, -14, 4.5, 7.85));
    tg.add(texBox(40, 12, 50, gridTex(6, 3, '#f1eee6', '#4a4f55', false), 3, 1, 0, 0, -35)); tg.add(box(41, 0.7, 51, tW, 0, 12, -35));   // the long wing back along the street
    tg.position.set(246.7, 0, 347); tg.rotation.y = -2.817; scene.add(shade(tg)); // user 2026-12-27: real place = OSM «مركز بريد القوتلي» (Syrian Telecom), front on its north side by the clock square
    // free Wi-Fi kiosk of Syrian Telecom on the square (blue column, orange Wi-Fi panels)
    { const k = new THREE.Group(), blue = new THREE.MeshStandardMaterial({ color: '#1d3f8f', roughness: 0.5 }), og = new THREE.MeshStandardMaterial({ color: '#f26722', roughness: 0.5 });
      const wf = canvasTex(128, 256, (c, w, h) => { c.fillStyle = '#f26722'; c.fillRect(0, 0, w, h); c.strokeStyle = '#fff'; c.lineWidth = 10; c.lineCap = 'round'; [20, 38, 56].forEach((r) => { c.beginPath(); c.arc(64, 150, r, -2.4, -0.74); c.stroke(); }); c.fillStyle = '#fff'; c.beginPath(); c.arc(64, 150, 8, 0, 7); c.fill(); c.font = 'bold 18px sans-serif'; c.textAlign = 'center'; c.fillText('FREE WI-FI', 64, 196); });
      k.add(box(1.6, 3.6, 1.6, blue, 0, 0, 0)); k.add(box(1.9, 0.5, 1.9, blue, 0, 3.6, 0)); [0.3, 0.55].forEach((y) => k.add(box(1.62, 0.1, 1.62, og, 0, y, 0)));
      [0, Math.PI / 2].forEach((r) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.8), new THREE.MeshBasicMaterial({ map: wf })); p.position.set(Math.sin(r) * 0.82, 2.2, Math.cos(r) * 0.82); p.rotation.y = r; k.add(p); });
      k.position.set(l.x - 22, 0, l.z + 6); k.rotation.y = 0.6; scene.add(shade(k)); }

  }
  // ---- minaret (photo of Nouri: square ablaq shaft, octagonal arcaded stage, wooden balcony + canopy, white top) ----
  const minaret = (x, z, h, white) => {
    const g = new THREE.Group();
    const t = canvasTex(64, 256, (c, w, H) => { c.fillStyle = '#e3d1ad'; c.fillRect(0, 0, w, H); for (let y = 40; y < H - 20; y += 18) { const r = (y / 18) % 4; if (r < 1) { c.fillStyle = '#2f2c2a'; c.fillRect(0, y, w, 8); } else if (r < 2) { c.fillStyle = '#2f2c2a'; for (let x = 0; x < w; x += 16) { c.beginPath(); c.moveTo(x, y + 8); c.lineTo(x + 8, y); c.lineTo(x + 16, y + 8); c.lineTo(x + 8, y + 4); c.fill(); } } } noise(c, w, H, 700, 0.3, ['#8a7a60']); }, false);
    const tm = new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 });
    const s = new THREE.Mesh(new THREE.BoxGeometry(4.2, h, 4.2), [tm, tm, M.stoneW, M.stoneW, tm, tm]); s.position.y = h / 2; g.add(s);
    g.add(cyl(2.6, 2.6, 0.5, M.stoneW, 8, 0, h, 0));
    const oct = cyl(2.3, 2.3, 3, white ? M.white : M.stoneW, 8, 0, h + 0.5, 0); g.add(oct);
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + 0.39; const win = box(0.7, 1.6, 0.3, M.dark, Math.cos(a) * 2.25, h + 1.1, Math.sin(a) * 2.25); win.rotation.y = -a + Math.PI / 2; g.add(win); }
    g.add(cyl(3.3, 3.3, 0.3, M.wood, 8, 0, h + 3.5, 0));
    for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; g.add(box(0.1, 1, 0.1, M.wood, Math.cos(a) * 3.2, h + 3.8, Math.sin(a) * 3.2)); }
    g.add(cyl(1.3, 1.5, 2.4, M.white, 8, 0, h + 3.8, 0));
    const can = new THREE.Mesh(new THREE.ConeGeometry(3.6, 1.2, 8), M.wood); can.position.y = h + 6.8; g.add(can);
    g.add(cyl(0.9, 1, 1.6, M.white, 8, 0, h + 7.2, 0));
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.9, 10, 6, 0, 6.283, 0, 1.6), M.white); dome.position.y = h + 8.8; g.add(dome);
    g.add(cyl(0.07, 0.07, 1.6, new THREE.MeshStandardMaterial({ color: '#c9a13a', metalness: 0.8, roughness: 0.3 }), 4, 0, h + 9.4, 0));
    g.position.set(x, groundH(x, z), z); scene.add(shade(g));
    extraColliders.push({ x, z, r: 3.4, h: h + 10 });
    return g;
  };
  const wdome = (g, r, x, y, z, drum) => { if (drum) g.add(cyl(r * 1.02, r * 1.02, drum, M.white, 16, x, y, z)); const d = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 8, 0, 6.283, 0, 1.57), M.white); d.position.set(x, y + (drum || 0), z); g.add(d); g.add(cyl(0.06, 0.06, r * 0.5, new THREE.MeshStandardMaterial({ color: '#c9a13a', metalness: 0.8, roughness: 0.3 }), 4, x, y + (drum || 0) + r - 0.05, z)); };
  // ---- Nuri mosque on the riverbank (photos): ablaq stone hall, arched river wall, white domes, ablaq minaret ----
  if (LM.nouri) {
    const l = LM.nouri, r = nearestRiver(l.x, l.z), ang = Math.atan2(r.x - l.x, r.z - l.z); // +z of the group faces the river
    const g = new THREE.Group();
    g.add(sbox(30, 8, 20, M.ablaq, 0, 0, 0)); g.add(sbox(30.6, 0.5, 20.6, M.stoneW, 0, 8, 0));
    wdome(g, 4.2, -6, 8.5, 0, 1.2); wdome(g, 3, 6, 8.5, -3, 0.8); wdome(g, 2.4, 6, 8.5, 5, 0.6); wdome(g, 2, -12, 8.5, -7, 0.5);
    const ar = arcade(34, 7, 7, 1.6, { open: 0.6, spring: 0.55 }); ar.position.set(-17, 0, 11.5); g.add(ar);
    for (let k = 0; k < 4; k++) { const p = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.2, 1.4), new THREE.MeshLambertMaterial({ color: '#1f3a5f' })); p.position.set(-9 + k * 4, 8.9, -6); p.rotation.x = -0.5; g.add(p); }
    g.position.set(l.x, 0, l.z); g.rotation.y = ang; scene.add(shade(g));
    minaret(l.x + Math.sin(ang + 1.57) * 17, l.z + Math.cos(ang + 1.57) * 17, 21);
    extraColliders.push({ x: l.x, z: l.z, r: 15, h: 13 });
  }
  // ---- Great Mosque of Hama (drone photos): stone walls, prayer hall with 5 white domes, black/white paved
  //      courtyard with an arcade and a domed ablution kiosk, corner domes, ornate octagonal minaret + square diamond minaret ----
  if (LM.great_mosque) {
    const l = LM.great_mosque, g = new THREE.Group(), W = 66, D = 50;
    g.add(sbox(W, 9, 18, M.stoneW, 0, 0, -D / 2 + 9)); // prayer hall (south)
    g.add(sbox(W + 0.6, 0.5, 18.6, M.ablaq, 0, 9, -D / 2 + 9));
    [-24, -12, 0, 12, 24].forEach((x, i) => wdome(g, i === 2 ? 4.6 : 3.4, x, 9.5, -D / 2 + 9, i === 2 ? 1.6 : 0.9));
    for (let k = 0; k < 5; k++) { const p = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.2, 1.4), new THREE.MeshLambertMaterial({ color: '#1f3a5f' })); p.position.set(-28 + k * 3 + (k > 2 ? 40 : 0), 10.4, -D / 2 + 3); p.rotation.x = -0.5; g.add(p); }
    // outer walls
    g.add(sbox(W, 7, 1.4, M.stoneW, 0, 0, D / 2)); g.add(sbox(1.4, 7, D, M.stoneW, -W / 2, 0, 0)); g.add(sbox(1.4, 7, D, M.stoneW, W / 2, 0, 0));
    // courtyard paving (black/white geometric)
    const pave = canvasTex(512, 512, (c, w, h) => { c.fillStyle = '#e9e3d6'; c.fillRect(0, 0, w, h); c.fillStyle = '#2c2a28';
      for (let y = 0; y < h; y += 64) for (let x = 0; x < w; x += 64) { c.beginPath(); c.moveTo(x + 32, y + 4); c.lineTo(x + 60, y + 32); c.lineTo(x + 32, y + 60); c.lineTo(x + 4, y + 32); c.closePath(); c.fill(); c.fillStyle = '#e9e3d6'; c.beginPath(); c.arc(x + 32, y + 32, 12, 0, 7); c.fill(); c.fillStyle = '#2c2a28'; }
      c.strokeStyle = '#2c2a28'; c.lineWidth = 6; for (let x = 0; x <= w; x += 128) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.moveTo(0, x); c.lineTo(w, x); c.stroke(); } }, true);
    pave.repeat.set(3, 2);
    const yard = new THREE.Mesh(new THREE.PlaneGeometry(W - 2, D - 19), new THREE.MeshLambertMaterial({ map: pave, polygonOffset: true, polygonOffsetFactor: -3 })); yard.rotation.x = -Math.PI / 2; yard.position.set(0, 0.35, 8.5); yard.receiveShadow = true; g.add(yard);
    // arcade on the north side + roof over it
    const ar = arcade(W - 4, 5.5, 11, 1.2, { open: 0.66, spring: 0.55 }); ar.position.set(-(W - 4) / 2, 0, D / 2 - 6); g.add(ar);
    g.add(sbox(W - 4, 0.5, 5.5, M.stoneW, 0, 5.5, D / 2 - 3.5));
    // domed ablution kiosk
    g.add(cyl(2.6, 2.6, 3.4, M.stoneW, 8, 0, 0, 8)); g.add(cyl(2.9, 2.9, 0.35, M.ablaq, 8, 0, 3.4, 8)); wdome(g, 2.4, 0, 3.75, 8, 0.4);
    // corner domes on the outer wall
    [[-W / 2 + 3, D / 2 - 3], [W / 2 - 3, D / 2 - 3]].forEach(([x, z]) => { g.add(sbox(6, 7.5, 6, M.stoneW, x, 0, z)); wdome(g, 2.6, x, 7.5, z, 0.6); });
    // octagonal minaret with dark bands, wooden balcony, lantern and small dome (north-west corner)
    { const mx = -W / 2 + 3, mz = -2, band = canvasTex(64, 256, (c, w, h) => { c.fillStyle = '#e3d4b4'; c.fillRect(0, 0, w, h); for (let y = 10; y < h; y += 26) { c.fillStyle = '#3a3532'; c.fillRect(0, y, w, 6); } noise(c, w, h, 600, 0.25, ['#9c8b70']); }, false);
      const bm = new THREE.MeshStandardMaterial({ map: band, roughness: 0.9 });
      g.add(sbox(5.2, 9, 5.2, M.stoneW, mx, 0, mz));
      const sh = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.4, 20, 8), bm); sh.position.set(mx, 19, mz); g.add(sh);
      g.add(cyl(3.2, 3.2, 0.35, M.wood, 8, mx, 29, mz)); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; g.add(box(0.1, 1, 0.1, M.wood, mx + Math.cos(a) * 3.1, 29.35, mz + Math.sin(a) * 3.1)); }
      g.add(cyl(1.5, 1.7, 3.2, M.stoneW, 8, mx, 29.35, mz)); g.add(cyl(1.9, 1.9, 0.3, M.wood, 8, mx, 32.5, mz)); wdome(g, 1.3, mx, 32.8, mz, 0.6); }
    // square minaret covered in a black/white diamond pattern (north-east)
    { const mx = W / 2 - 3, mz = -2, dia = canvasTex(64, 256, (c, w, h) => { c.fillStyle = '#ece4d2'; c.fillRect(0, 0, w, h); c.fillStyle = '#2f2c2a'; for (let y = 0; y < h; y += 16) for (let x = (y / 16) % 2 ? 8 : 0; x < w; x += 16) { c.beginPath(); c.moveTo(x + 8, y); c.lineTo(x + 16, y + 8); c.lineTo(x + 8, y + 16); c.lineTo(x, y + 8); c.fill(); } }, false);
      const dm = new THREE.MeshStandardMaterial({ map: dia, roughness: 0.9 });
      const sq = new THREE.Mesh(new THREE.BoxGeometry(4.2, 18, 4.2), [dm, dm, M.stoneW, M.stoneW, dm, dm]); sq.position.set(mx, 9 + 9, mz); g.add(sq);
      g.add(sbox(4.2, 9, 4.2, M.stoneW, mx, 0, mz)); g.add(sbox(5, 0.5, 5, M.stoneW, mx, 27, mz)); g.add(sbox(3, 2.5, 3, M.stoneW, mx, 27.5, mz)); wdome(g, 1.3, mx, 30, mz, 0); }
    g.position.set(l.x, 0, l.z); g.rotation.y = 0.15; scene.add(shade(g));
    for (const u of [-24, -8, 8, 24]) extraColliders.push({ x: l.x + Math.cos(0.15) * u + Math.sin(0.15) * (-D / 2 + 9), z: l.z - Math.sin(0.15) * u + Math.cos(0.15) * (-D / 2 + 9), r: 9.5, h: 15 });
    extraColliders.push({ x: l.x + Math.cos(0.15) * (-W / 2 + 3), z: l.z - Math.sin(0.15) * (-W / 2 + 3), r: 3.6, h: 35 }, { x: l.x + Math.cos(0.15) * (W / 2 - 3), z: l.z - Math.sin(0.15) * (W / 2 - 3), r: 3.4, h: 32 });
  }
  if (LM.abulfida_mosque) minaret(LM.abulfida_mosque.x, LM.abulfida_mosque.z, 18, true);
  // ---- Umm al-Hasan garden: red-brick beehive dome with arched openings + wooden-railed footbridge ----
  if (LM.umm_hasan) {
    const l = LM.umm_hasan, g = new THREE.Group();
    const brickTex = canvasTex(128, 128, (c, w, h) => { c.fillStyle = '#9a4a30'; c.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 8) for (let x = (y / 8) % 2 ? -8 : 0; x < w; x += 16) { c.fillStyle = ['#b85a3a', '#a9502f', '#c46a48'][(rand() * 3) | 0]; c.fillRect(x + 1, y + 1, 14, 6); } }, true);
    brickTex.repeat.set(6, 4);
    const prof = []; for (let i = 0; i <= 24; i++) { const t = i / 24; prof.push(new THREE.Vector2(6 * Math.pow(Math.max(0, 1 - Math.pow(t, 2.2)), 0.55) + 0.05, t * 12.5)); }
    g.add(new THREE.Mesh(new THREE.LatheGeometry(prof, 28), new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.9 })));
    for (let i = 0; i < 4; i++) { const a = i / 4 * 6.283; const ar = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.6, 12, 1, false, 0, Math.PI), M.dark); ar.rotation.set(Math.PI / 2, 0, 0); ar.position.set(Math.cos(a) * 5.9, 2.2, Math.sin(a) * 5.9); ar.rotation.y = -a + Math.PI / 2; g.add(ar); g.add(box(1.8, 2.2, 0.6, M.dark, Math.cos(a) * 5.9, 0, Math.sin(a) * 5.9)); g.children[g.children.length - 1].rotation.y = -a + Math.PI / 2; }
    g.add(cyl(9, 9, 0.3, new THREE.MeshLambertMaterial({ color: '#c79a6a' }), 24, 0, 0, 0));
    // as in the user's drone photo: the duck house stands on a small green island in the Orontes, a little footbridge joins it to the garden, ducks swim around it
    const hx0 = l.x + 18, hz0 = l.z + 8, rv = nearestRiver(hx0, hz0), px0 = (hx0 - rv.x) / (rv.dist || 1), pz0 = (hz0 - rv.z) / (rv.dist || 1);
    const IC = [rv.x + px0 * 2, rv.z + pz0 * 2], ang = Math.atan2(rv.dx, rv.dz);
    // curved kidney-shaped island following the river (drone photo): green lawn, red-earth path, hedge rim; the small duck house sits at its wide end
    const isl = new THREE.Group(), Rc = 34, A0 = 0.55, sag = Rc * (1 - Math.cos(A0)), side = (px0 * rv.dz - pz0 * rv.dx) >= 0 ? 1 : -1;
    const cl = (t) => { const th = t * A0; return [side * (Rc * (1 - Math.cos(th)) - sag / 2), Rc * Math.sin(th)]; }, wd = (t) => 1 + 6.5 * Math.pow(Math.max(0, 1 - t * t), 0.6) * (1 + 0.25 * t);
    const outline = (k) => { const L2 = [], R2 = []; for (let i = 0; i <= 40; i++) { const t = -1 + i / 20, c = cl(t), w = wd(t) * k; L2.push(new THREE.Vector2(c[0] - w, c[1])); R2.push(new THREE.Vector2(c[0] + w, c[1])); } return new THREE.Shape(L2.concat(R2.reverse())); };
    const ext = (k, h, col, y) => { const m = new THREE.Mesh(new THREE.ExtrudeGeometry(outline(k), { depth: h, bevelEnabled: false, curveSegments: 4 }).rotateX(Math.PI / 2), new THREE.MeshLambertMaterial({ color: col })); m.position.y = y; isl.add(m); return m; };
    ext(1.08, 1.6, '#3f7a2c', 0.4); ext(1, 0.2, '#5f9a3c', 1.3); ext(0.25, 0.05, '#b0583a', 1.36);
    for (let i = 0; i <= 26; i++) { const t = -0.95 + i / 13.68, c = cl(t), w = wd(t) * 1.02; [-1, 1].forEach((e) => { const bush = new THREE.Mesh(new THREE.SphereGeometry(0.75, 6, 5), new THREE.MeshLambertMaterial({ color: '#4c8a34' })); bush.position.set(c[0] + e * w, 1.6, c[1]); isl.add(bush); }); }
    const HP = cl(0.5); { const pad = new THREE.Mesh(new THREE.CircleGeometry(4.2, 20), new THREE.MeshLambertMaterial({ color: '#b0583a' })); pad.rotation.x = -Math.PI / 2; pad.position.set(HP[0], 1.38, HP[1]); isl.add(pad); }
    isl.position.set(IC[0], 0, IC[1]); isl.rotation.y = Math.atan2(rv.dx, rv.dz); isl.updateMatrixWorld(); scene.add(shade(isl));
    const hw = new THREE.Vector3(HP[0], 1.3, HP[1]).applyMatrix4(isl.matrixWorld);
    { const c0 = cl(-0.2), e0 = c0[0] * side + wd(-0.2), bl = Math.max(6, 19 - e0), fb = new THREE.Group(); fb.add(box(2.4, 0.3, bl, new THREE.MeshLambertMaterial({ color: '#6d5a48' }), 0, 1.4, 0));
      for (let z = -bl / 2; z <= bl / 2; z += 0.9) [-1.1, 1.1].forEach((x) => fb.add(box(0.1, 0.9, 0.1, M.dark, x, 1.9, z)));
      [-1.1, 1.1].forEach((x) => fb.add(box(0.14, 0.12, bl, M.dark, x, 2.4, 0)));
      fb.position.set(side * (e0 + bl / 2), 0, c0[1]); fb.rotation.y = Math.PI / 2; isl.add(fb); }
    { const C = IC;
      const mW = new THREE.MeshLambertMaterial({ color: '#f6f3ea' }), mB = new THREE.MeshLambertMaterial({ color: '#f29a1d' }), mG = new THREE.MeshLambertMaterial({ color: '#2e6b3a' }), mBr = new THREE.MeshLambertMaterial({ color: '#8a6a44' });
      for (let i = 0; i < 9; i++) { const d = new THREE.Group(), brown = i % 3 === 2;
        const body = new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 8), brown ? mBr : mW); body.scale.set(1, 0.7, 1.5); d.add(body);
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 6), brown ? mG : mW); head.position.set(0, 0.5, 0.55); d.add(head);
        const bk = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.32, 6), mB); bk.rotation.x = Math.PI / 2; bk.position.set(0, 0.46, 0.88); d.add(bk);
        const tail = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.4, 5), brown ? mBr : mW); tail.rotation.x = -2.2; tail.position.set(0, 0.25, -0.75); d.add(tail);
        d.scale.setScalar(1.6); scene.add(d); ducks.push({ d, R1: 22 + (i % 3) * 1.4, R2: 11 + (i % 3) * 1.1, a: i * 0.8, w: (i % 2 ? 1 : -1) * (0.1 + 0.02 * i), C, al: [rv.dx, rv.dz], pp: [px0, pz0] }); } }
    g.scale.setScalar(0.3); g.position.copy(hw); scene.add(shade(g));
    extraColliders.push({ x: IC[0], z: IC[1], r: 7, h: 3 });
  }
  // ---- Kilaniya bridge: stone arches across the river ----
  if (LM.kilaniya_bridge) { const b = arcade(48, 6.5, 4, 10, { open: 0.7, spring: 0.35, channel: true, fence: new THREE.MeshStandardMaterial({ color: '#1f4a3a', metalness: 0.55, roughness: 0.45 }) }); placeOnRiver(b, LM.kilaniya_bridge, 0, Math.PI / 2); b.position.x -= Math.cos(b.rotation.y) * 24; b.position.z += Math.sin(b.rotation.y) * 24; scene.add(shade(b)); window.__kilB = b;
    // «النكسة الحموية»: boys on the parapet of the Kilaniya bridge jumping into the Orontes (summer tradition)
    const kid = (shirt) => { const k = new THREE.Group(); k.add(cyl(0.22, 0.2, 0.8, M.dark, 6, 0, 0, 0)); k.add(cyl(0.26, 0.24, 0.7, new THREE.MeshLambertMaterial({ color: shirt }), 6, 0, 0.8, 0)); const h = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), new THREE.MeshLambertMaterial({ color: '#c99a72' })); h.position.y = 1.72; k.add(h); k.scale.setScalar(1.5); return k; };
    ['#2a8c8c', '#3a7bd5', '#8b2c2c', '#2a8c8c', '#e8e8e8', '#1f6f8b'].forEach((c, i) => { const k = kid(c); k.position.set(17 + i * 2.2, 7, 4.6); k.rotation.y = 0.3 * Math.sin(i * 2.3); b.add(k); });
    const jumper = kid('#2f6db5'), splash = new THREE.Mesh(new THREE.ConeGeometry(1.2, 2.4, 10, 1, true), new THREE.MeshBasicMaterial({ color: '#eaf6ff', transparent: true, opacity: 0.85 })); b.add(jumper); b.add(splash);
    jumpers.push({ jumper, splash, t: 0 });
  }
  // (Afamia Cham hotel moved to city places.js at its real OSM position, with wall + pool + name)
  // ---- Azm palace: ablaq courtyard house with domes ----
  // ---- Azm palace (user's photos): stone courtyard house; riwaq of black/white (ablaq) pointed arches on slender white columns under a wooden eave, ablaq door/window bands, big white dome with a lantern, fountain ----
  if (LM.azm) {
    const l = LM.azm, g = new THREE.Group(), st = new THREE.MeshLambertMaterial({ color: '#e3d3b3' }), wood = new THREE.MeshLambertMaterial({ color: '#7a5434' });
    g.add(sbox(44, 9, 6, st, 0, 0, -17), sbox(44, 9, 6, st, 0, 0, 17), sbox(6, 9, 28, st, -19, 0, 0), sbox(6, 9, 28, st, 19, 0, 0));
    // ablaq bands at the foot of the courtyard walls
    for (let k = 0; k < 4; k++) { const c = k % 2 ? M.white : M.dark; g.add(sbox(32, 0.4, 0.2, c, 0, 0.6 + k * 0.4, -13.9), sbox(32, 0.4, 0.2, c, 0, 0.6 + k * 0.4, 13.9)); }
    // riwaq on the north side: 5 ablaq arches + white columns + wooden eave
    const rq = arcade(32, 7, 5, 0.9, { open: 0.8, spring: 0.58 }); rq.position.set(-16, 0, -8); g.add(rq);
    for (let i = 0; i <= 5; i++) g.add(cyl(0.32, 0.32, 4, M.white, 8, -16 + i * 6.4, 0, -8));
    g.add(sbox(33, 0.5, 6.4, st, 0, 7.2, -11)); g.add(sbox(34, 0.35, 2.2, wood, 0, 7.4, -7.3));
    // windows (dark, barred) in the other courtyard walls
    for (let i = -3; i <= 3; i++) { g.add(sbox(1.6, 2.4, 0.15, M.dark, i * 4.4, 1.5, 13.95)); g.add(sbox(1.2, 1.6, 0.15, M.dark, i * 4.4, 5.4, 13.95)); }
    for (let i = -2; i <= 2; i++) { g.add(sbox(0.15, 2.4, 1.6, M.dark, 15.95, 1.5, i * 4.4)); g.add(sbox(0.15, 2.4, 1.6, M.dark, -15.95, 1.5, i * 4.4)); }
    // big white dome on a drum with a small lantern on top, plus small domes
    { const dg = new THREE.Group(); dg.add(cyl(5.2, 5.2, 2.2, st, 20, 0, 0, 0)); const d = new THREE.Mesh(new THREE.SphereGeometry(5, 20, 10, 0, 6.283, 0, 1.57), M.white); d.position.y = 2.2; dg.add(d); dg.add(cyl(0.9, 1.1, 1.4, M.white, 8, 0, 7, 0)); dg.add(cyl(1.4, 1.4, 0.3, M.dark, 8, 0, 8.4, 0)); const c2 = new THREE.Mesh(new THREE.ConeGeometry(0.9, 1.2, 8), M.white); c2.position.y = 9.2; dg.add(c2); dg.position.set(-12, 9, -17); g.add(dg); }
    [[14, 17], [16, -17]].forEach(([x, z]) => { const d = new THREE.Mesh(new THREE.SphereGeometry(2.6, 14, 7, 0, 6.283, 0, 1.6), M.white); d.position.set(x, 9, z); g.add(d); });
    // paved courtyard + fountain
    g.add(sbox(32, 0.12, 22, new THREE.MeshLambertMaterial({ color: '#cfc6b4' }), 0, 0.02, 2));
    g.add(cyl(2.4, 2.4, 0.7, M.stoneW, 16, 2, 0, 4)); g.add(cyl(2, 2, 0.4, new THREE.MeshStandardMaterial({ color: '#4d7f8e', roughness: 0.1 }), 16, 2, 0.45, 4));
    g.position.set(l.x, 0, l.z); scene.add(shade(g));
  }
  // ---- Arnaout palace «قصر الأرناؤوط» (user: a little in front of the Governorate building, not straight in front; from the user's photos): two-storey stone palace with scattered black stones, tall round-topped upper windows, barred ground windows, arched portal, inner courtyard ----
  if (LM.governorate) { const px = ARN.x, pz = ARN.z, g = new THREE.Group();
    const wt = canvasTex(256, 128, (c, w, h) => { c.fillStyle = '#e4d6bb'; c.fillRect(0, 0, w, h); for (let i = 0; i < 160; i++) { c.fillStyle = Math.random() < 0.6 ? '#4a4540' : '#cdbd9c'; c.fillRect((Math.random() * 32 | 0) * 8, (Math.random() * 21 | 0) * 6, 8, 6); }
      c.fillStyle = '#2b2622'; for (let i = 0; i < 6; i++) { const x = 14 + i * 42; c.fillRect(x, 14, 14, 36); c.beginPath(); c.arc(x + 7, 14, 7, Math.PI, 0); c.fill(); c.fillRect(x + 2, 84, 10, 22); } }, true);
    wt.repeat.set(2, 1); const wm = new THREE.MeshLambertMaterial({ map: wt });
    g.add(box(50, 12, 7, wm, 0, 0, -13.5), box(50, 12, 7, wm, 0, 0, 13.5), box(7, 12, 20, wm, -21.5, 0, 0), box(7, 12, 20, wm, 21.5, 0, 0));
    g.add(box(50.6, 0.5, 7.6, new THREE.MeshLambertMaterial({ color: '#cdbd9c' }), 0, 11.8, -13.5), box(50.6, 0.5, 7.6, new THREE.MeshLambertMaterial({ color: '#cdbd9c' }), 0, 11.8, 13.5));
    // arched portal with a stone frame on the front
    g.add(sbox(5.6, 6.4, 0.6, new THREE.MeshLambertMaterial({ color: '#d9c9a5' }), -10, 0, 17.2)); g.add(sbox(3.2, 3.6, 0.3, new THREE.MeshLambertMaterial({ color: '#56656d' }), -10, 0, 17.6));
    { const ar = new THREE.Mesh(new THREE.CircleGeometry(1.6, 16, 0, Math.PI), new THREE.MeshLambertMaterial({ color: '#56656d' })); ar.position.set(-10, 3.6, 17.76); g.add(ar); }
    g.add(sbox(10, 0.5, 1.2, new THREE.MeshLambertMaterial({ color: '#d9c9a5' }), -10, 6.4, 17.3));
    // grass on the old roof + low wall
    g.add(sbox(14, 0.15, 6, new THREE.MeshLambertMaterial({ color: '#6c9a3e' }), 8, 12, -13.5)); g.add(sbox(10, 0.15, 5, new THREE.MeshLambertMaterial({ color: '#6c9a3e' }), -18, 12, 10));
    g.position.set(px, 0, pz); g.rotation.y = ARN.r; scene.add(shade(g));
    extraColliders.push({ x: px, z: pz, r: 25, h: 13 });
    CITY.arnaout = [px, pz];
  }
  // ---- Governorate building (photo): long white crenellated wings, central gate tower, red/white pointed arch, 3-arch portico ----
  if (LM.governorate) {
    const l = LM.governorate, g = new THREE.Group();
    const wing = gridTex(6, 2, '#efe6d3', '#3a4048', false);
    g.add(texBox(80, 12, 16, wing, 4, 1, 0, 0, 0));
    g.add(box(18, 19, 18, M.cream, 0, 0, 1.5));
    merlons(g, 80, 12, 8.2, 1.6, 0.7, 0); merlons(g, 18, 19, 10.6, 1.5, 0.8, 0);
    // red/white striped pointed arch over a window
    const at = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#efe6d3'; c.fillRect(0, 0, w, h); for (let i = 0; i < 12; i++) { c.fillStyle = i % 2 ? '#efe6d3' : '#c8553d'; c.beginPath(); c.moveTo(128, 200); c.arc(128, 200, 110, Math.PI + i * Math.PI / 12, Math.PI + (i + 1) * Math.PI / 12); c.fill(); } c.fillStyle = '#2a2a2a'; c.beginPath(); c.arc(128, 200, 70, Math.PI, 0); c.fill(); c.fillRect(58, 200, 140, 56); });
    const ap = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), new THREE.MeshStandardMaterial({ map: at, roughness: 0.8 })); ap.position.set(0, 12.5, 10.6); g.add(ap);
    // portico with three arches
    const por = arcade(14, 6.5, 3, 4, { open: 0.7, spring: 0.55 }); por.position.set(-7, 0, 12); g.add(por);
    // modern office block behind (as in the photo)
    g.add(texBox(22, 24, 14, gridTex(5, 6, '#e6d7b8', '#5a5040', false), 1, 2, 26, 0, -10));
    g.position.set(l.x, 0, l.z); g.rotation.y = 1.73; scene.add(shade(g)); // user 2026-12-27: front faces east toward the Arnaout palace (a little off-axis), wings along the compound's long side
    extraColliders.push({ x: l.x, z: l.z, r: 34, h: 24 });
  }
  // ---- citadel top: low ruined walls ----
  (function citadelTop() {
    const g = new THREE.Group();
    for (let i = 0; i < 3; i++) { const a = i / 3 * 6.283 + 2; const wl = sbox(10 + rand() * 8, 2 + rand() * 3, 2.5, M.ablaq, Math.cos(a) * castle.rx * 0.35, 0, Math.sin(a) * castle.rz * 0.35); wl.rotation.y = -a; g.add(wl); }
    g.position.set(castle.cx, castle.H - 0.5, castle.cz); scene.add(shade(g));
  })();
  // ---- Al-Manara Model Schools (حي الوادي) ----
  // ---- museum + cultural centre ----
  if (LM.museum) { scene.add(shade(sbox(50, 12, 30, M.ablaq, LM.museum.x, 0, LM.museum.z))); const a = arcade(30, 7, 5, 2, { open: 0.7 }); a.position.set(LM.museum.x - 15, 0, LM.museum.z + 16); scene.add(shade(a)); }
  if (LM.cultural) { scene.add(shade(texBox(44, 16, 44, gridTex(6, 3, '#e9e0cc', '#4a5a6a', false), 2, 1, LM.cultural.x, 0, LM.cultural.z))); scene.add(shade(cyl(14, 14, 4, M.glass, 24, LM.cultural.x, 16, LM.cultural.z))); }
}
addLandmarks();
