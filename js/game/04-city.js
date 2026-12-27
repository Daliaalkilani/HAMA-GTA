// سماء حماة — part 4 of 9 (files run in order and share one scope)
'use strict';
// ---------- a lived-in Hama: shop fronts with real names, mosques, hospitals, cathedral, people, lamps ----------
(function city() {
  const PI = Math.PI;
  // road lookup grid
  const RG = 30, rgrid = new Map(), rkey = (x, z) => Math.floor(x / RG) + ',' + Math.floor(z / RG);
  roads.forEach((r) => { for (let i = 1; i < r.p.length; i++) { const a = r.p[i - 1], b = r.p[i], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 5); for (let k = 0; k <= n; k++) { const x = lerp(a[0], b[0], k / n), z = lerp(a[1], b[1], k / n), kk = rkey(x, z); if (!rgrid.has(kk)) rgrid.set(kk, []); rgrid.get(kk).push([x, z, RW[r.c] / 2, r.c]); } } });
  const roadNear = (x, z, m) => { const gx = Math.floor(x / RG), gz = Math.floor(z / RG); let best = null, bd = 1e9; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const L = rgrid.get((gx + i) + ',' + (gz + j)); if (L) for (const q of L) { const d = Math.hypot(q[0] - x, q[1] - z) - q[2]; if (d < m && d < bd) { bd = d; best = q; } } } return best; };

  // ---- 1. shop spots: the street-facing wall of buildings along roads ----
  const spots = [];
  D.b.forEach(([pts, lv], bi) => {
    if (pts.some((q) => groundH(q[0], q[1]) > 2)) return;
    let cx = 0, cz = 0; pts.forEach((q) => { cx += q[0]; cz += q[1]; }); cx /= pts.length; cz /= pts.length;
    if (clearHit(pts, cx, cz)) return;
    const old = Math.hypot(cx + 250, cz + 230) < OLD_R && lv <= 2;
    if (lv < 2 && !old) return;
    let s = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; s += a[0] * b[1] - b[0] * a[1]; }
    const sgn = s > 0 ? 1 : -1;
    let best = null;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 5) continue;
      const nx = ((b[1] - a[1]) / l) * sgn, nz = (-(b[0] - a[0]) / l) * sgn, mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
      const r = roadNear(mx + nx * 3, mz + nz * 3, 5); if (!r) continue;
      if (!best || l > best.l) best = { l, mx, mz, nx, nz, dx: (b[0] - a[0]) / l, dz: (b[1] - a[1]) / l, c: r[3] };
    }
    if (!best || rand() < 0.12) return;
    spots.push({ x: best.mx, z: best.mz, nx: best.nx, nz: best.nz, dx: best.nz, dz: -best.nx, w: Math.min(best.l - 1, 13), old, h: lv * 3.3 + 0.6, k: null, n: '' });
  });
  // ---- 2. real names from OpenStreetMap go on the nearest shop front ----
  const SG = 40, sgrid = new Map(); spots.forEach((s, i) => { const k = Math.floor(s.x / SG) + ',' + Math.floor(s.z / SG); if (!sgrid.has(k)) sgrid.set(k, []); sgrid.get(k).push(i); });
  const SHOPK = { food: 1, shop: 1, pharmacy: 1, bakery: 1, bank: 1, hotel: 1, fuel: 1 };
  // banks on «شارع البنوك» (user 2026-12-27: they are all on this street; not in OpenStreetMap, so placed along it, alternating sides)
  const BANK_ST = [[211, 326], [272, 320], [331, 313], [390, 307], [457, 298], [517, 291], [567, 285], [628, 280], [730, 270]];
  const BANK_NAMES = ['بنك الشام', 'بنك البركة', 'بنك سورية الدولي الإسلامي', 'بنك بيمو السعودي الفرنسي', 'بنك سورية والمهجر', 'بنك بيبلوس', 'فرنسبنك', 'البنك الوطني الإسلامي', 'المصرف العقاري', 'مصرف التوفير', 'المصرف الصناعي', 'المصرف الزراعي التعاوني'];
  const EXTRA = BANK_NAMES.map((n, i) => { const t = 0.06 + i / BANK_NAMES.length * 0.9, L = BANK_ST.length - 1, f = t * L, k = Math.min(L - 1, f | 0), u = f - k, a = BANK_ST[k], b = BANK_ST[k + 1];
    const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), s = i % 2 ? 16 : -16; return { k: 'bank', n, x: a[0] + dx * u - dz / l * s, z: a[1] + dz * u + dx / l * s }; });
  CITY.banksSt = EXTRA;
  POI.filter((p) => SHOPK[p.k]).concat(EXTRA).forEach((p) => {
    let bi = -1, bd = 45 * 45; const gx = Math.floor(p.x / SG), gz = Math.floor(p.z / SG);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) (sgrid.get((gx + i) + ',' + (gz + j)) || []).forEach((k) => { const s = spots[k]; if (s.k) return; const d = (s.x - p.x) ** 2 + (s.z - p.z) ** 2; if (d < bd) { bd = d; bi = k; } });
    if (bi >= 0) { spots[bi].k = p.k; spots[bi].n = p.n; spots[bi].real = true; }
  });
  // unnamed fronts only say what they sell (no invented names)
  const GEN = [['grocery', 'بقالية'], ['grocery', 'سوبر ماركت'], ['grocery', 'خضار وفواكه'], ['bakery', 'فرن'], ['food', 'حلويات'], ['shop', 'ملحمة'], ['shop', 'ألبسة'], ['shop', 'أحذية'], ['shop', 'موبايلات'], ['shop', 'حلاق'], ['shop', 'مكتبة وقرطاسية'], ['food', 'عصير وكوكتيل'], ['food', 'فلافل'], ['shop', 'كهربائيات'], ['shop', 'أدوات منزلية'], ['food', 'شاورما'], ['grocery', 'بقالية'], ['shop', 'عطورات']];
  const LABELS = new Map(); const label = (k, n) => { const key = k + '|' + n; if (!LABELS.has(key)) LABELS.set(key, { k, n, i: LABELS.size }); return LABELS.get(key); };
  GEN.forEach(([k, n]) => label(k, n));
  const CELLS = 256;
  spots.forEach((s, i) => {
    if (s.real && s.n && LABELS.size < CELLS) s.L = label(s.k, s.n);
    else if (s.real && !s.n) s.L = label(s.k, { food: 'مطعم', pharmacy: 'صيدلية', bakery: 'فرن', bank: 'مصرف', hotel: 'فندق', fuel: 'محطة وقود', shop: 'محل' }[s.k]);
    else if (s.real) { const g = GEN[(i * 7) % GEN.length]; s.L = label(g[0], g[1]); }
    else { const g = GEN[(i * 13 + (i >> 3)) % GEN.length]; s.L = label(g[0], g[1]); }
  });
  // ---- 3. sign atlas (256 cells of 256x64) ----
  const SC = { food: ['#c62828', '#fff'], pharmacy: ['#1b8a3c', '#fff'], bakery: ['#8d5524', '#fff8e8'], bank: ['#0d2a4a', '#ffd34d'], hotel: ['#3a2a5e', '#fff'], fuel: ['#e65100', '#fff'], shop: ['#1f5fa8', '#fff'], grocery: ['#2e7d32', '#fffde7'] };
  const ICON = { food: '🍽', pharmacy: '✚', bakery: '🥖', bank: '🏦', hotel: '🛏', fuel: '⛽', grocery: '🛒', shop: '' };
  const atlasCv = document.createElement('canvas'); atlasCv.width = 2048; atlasCv.height = 2048;
  const atlas = new THREE.CanvasTexture(atlasCv); atlas.colorSpace = THREE.SRGBColorSpace; atlas.anisotropy = 4;
  function drawAtlas() {
    const g = atlasCv.getContext('2d');
    LABELS.forEach((L) => {
      const x = (L.i % 8) * 256, y = Math.floor(L.i / 8) * 64, [bg, fg] = SC[L.k] || SC.shop;
      g.fillStyle = bg; g.fillRect(x, y, 256, 64); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(x, y, 256, 6); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x, y + 58, 256, 6);
      g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl';
      const ic = ICON[L.k] || ''; let fs = 36; g.font = `900 ${fs}px Cairo, sans-serif`;
      const room = ic ? 196 : 236; while (g.measureText(L.n).width > room && fs > 14) { fs -= 2; g.font = `900 ${fs}px Cairo, sans-serif`; }
      g.fillText(L.n, x + (ic ? 110 : 128), y + 34);
      if (ic) { g.font = '30px "Segoe UI Emoji","Noto Color Emoji",sans-serif'; g.fillText(ic, x + 230, y + 34); }
    });
    atlas.needsUpdate = true;
  }
  drawAtlas(); if (document.fonts && document.fonts.load) document.fonts.load('900 36px Cairo').then(drawAtlas).catch(() => {});
  // ---- 4. merged geometry: glass shop fronts, coloured awnings, signs ----
  const F = { p: [], u: [], c: [] }, A = { p: [], u: [], c: [] }, Sg = { p: [], u: [] };
  const quad = (T, P, U, col) => { [0, 1, 2, 0, 2, 3].forEach((k) => { T.p.push(...P[k]); T.u.push(...U[k]); if (col) T.c.push(col.r, col.g, col.b); }); };
  const AWN = ['#c62828', '#1f5fa8', '#2e7d32', '#f4b400', '#e65100', '#00897b', '#6a1b9a', '#455a64', '#b23a48', '#19bfc4'];
  const tc = new THREE.Color();
  spots.forEach((s, i) => {
    const { x, z, nx, nz, dx, dz } = s, w = s.w, hw = w / 2, o = 0.14;
    const at = (u, y, off) => [x + dx * u + nx * off, y, z + dz * u + nz * off];
    const L = s.L, kc = SC[L.k] || SC.shop;
    tc.set(s.old ? '#8a6a4a' : '#ffffff'); quad(F, [at(-hw, 0.2, o), at(hw, 0.2, o), at(hw, 3.1, o), at(-hw, 3.1, o)], [[0, 0], [w / 4.2, 0], [w / 4.2, 1], [0, 1]], tc);
    tc.set(s.old ? '#7a4a2a' : (L.k === 'grocery' || L.k === 'shop') ? AWN[i % AWN.length] : kc[0]);
    quad(A, [at(-hw, 3.25, 0.1), at(hw, 3.25, 0.1), at(hw, 2.65, 1.7), at(-hw, 2.65, 1.7)].reverse(), [[0, 0], [w / 2, 0], [w / 2, 1], [0, 1]], tc);
    const sw = Math.min(w * 0.95, s.real && s.n ? 10 : 7), sh = sw / 4, cu = (L.i % 8) / 8, cv = 1 - Math.floor(L.i / 8) / 32;
    if (s.h > 4.6) quad(Sg, [at(-sw / 2, 3.45, o + 0.06), at(sw / 2, 3.45, o + 0.06), at(sw / 2, 3.45 + sh, o + 0.06), at(-sw / 2, 3.45 + sh, o + 0.06)], [[cu, cv - 1 / 32], [cu + 1 / 8, cv - 1 / 32], [cu + 1 / 8, cv], [cu, cv]]);
  });
  const shopTex = canvasTex(256, 128, (c, w, h) => {
    c.fillStyle = '#3b4350'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#6d8aa6'; c.fillRect(10, 14, 150, 104); c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.moveTo(10, 14); c.lineTo(70, 14); c.lineTo(10, 80); c.fill();
    const cols = ['#e8b04a', '#d9534f', '#5cb85c', '#f0f0f0', '#5bc0de'];
    for (let r = 0; r < 3; r++) for (let k = 0; k < 7; k++) { c.fillStyle = cols[(r * 3 + k) % 5]; c.fillRect(18 + k * 20, 30 + r * 30, 14, 18); }
    c.fillStyle = '#2a2f37'; c.fillRect(172, 14, 74, 114); c.fillStyle = '#556677'; c.fillRect(178, 20, 62, 100);
    c.fillStyle = '#9aa4ae'; for (let y = 20; y < 120; y += 7) c.fillRect(178, y, 62, 2);
  });
  shopTex.wrapS = THREE.RepeatWrapping;
  const awnTex = canvasTex(64, 32, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(255,255,255,.0)'; c.fillStyle = '#d8d8d8'; for (let x = 0; x < w; x += 16) c.fillRect(x, 0, 8, h); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(0, h - 5, w, 5); });
  awnTex.wrapS = THREE.RepeatWrapping;
  const mkG = (T, col) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(T.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T.u, 2)); if (col) g.setAttribute('color', new THREE.Float32BufferAttribute(T.c, 3)); g.computeVertexNormals(); return g; };
  scene.add(new THREE.Mesh(mkG(F, true), new THREE.MeshStandardMaterial({ map: shopTex, vertexColors: true, roughness: 0.4, metalness: 0.2, polygonOffset: true, polygonOffsetFactor: -2 })));
  const aw = new THREE.Mesh(mkG(A, true), new THREE.MeshStandardMaterial({ map: awnTex, vertexColors: true, roughness: 0.7, side: THREE.DoubleSide })); aw.castShadow = true; scene.add(aw);
  scene.add(new THREE.Mesh(mkG(Sg), new THREE.MeshBasicMaterial({ map: atlas, polygonOffset: true, polygonOffsetFactor: -3, side: THREE.DoubleSide })));

  // ---- 5. people on the pavements ----
  const NP = Math.min(900, spots.length);
  const body = new THREE.CylinderGeometry(0.3, 0.36, 1.15, 6).translate(0, 0.95, 0), head = new THREE.SphereGeometry(0.24, 8, 6).translate(0, 1.75, 0), legs = new THREE.CylinderGeometry(0.26, 0.2, 0.75, 6).translate(0, 0.38, 0);
  const PB = new THREE.InstancedMesh(body, new THREE.MeshLambertMaterial(), NP), PH = new THREE.InstancedMesh(head, new THREE.MeshLambertMaterial({ color: '#c89a78' }), NP), PL = new THREE.InstancedMesh(legs, new THREE.MeshLambertMaterial({ color: '#2b3340' }), NP);
  const CLOTH = ['#1f5fa8', '#c62828', '#f4f4f4', '#2e7d32', '#6d4c41', '#37474f', '#f4b400', '#0d2a4a', '#8e24aa', '#ef6c00', '#1b1b1b', '#5d8aa8'];
  const ppl = [];
  for (let i = 0; i < NP; i++) { const s = spots[Math.floor(rand() * spots.length)]; ppl.push({ s, u: (rand() - 0.5) * s.w, v: 0.8 + rand() * 0.6, dir: rand() < 0.5 ? 1 : -1, off: 2.4 + rand() * 1.2, sc: 1.15 + rand() * 0.25 }); PB.setColorAt(i, new THREE.Color(CLOTH[i % CLOTH.length])); }
  [PB, PH, PL].forEach((m) => { m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m); });
  const pm = new THREE.Matrix4(), pq = new THREE.Quaternion(), pe = new THREE.Euler(), pv = new THREE.Vector3(), ps = new THREE.Vector3();
  CITY.people = (dt, t) => {
    for (let i = 0; i < NP; i++) {
      const p = ppl[i], s = p.s; p.u += p.v * p.dir * dt; const lim = s.w / 2 + 4; if (Math.abs(p.u) > lim) { p.dir *= -1; p.u = Math.sign(p.u) * lim; }
      pv.set(s.x + s.dx * p.u + s.nx * p.off, Math.abs(Math.sin(t * 7 + i)) * 0.08, s.z + s.dz * p.u + s.nz * p.off); if (TER.on) pv.y += terH(pv.x, pv.z);
      pe.set(0, Math.atan2(s.dx * p.dir, s.dz * p.dir), 0); pq.setFromEuler(pe); ps.setScalar(p.sc); pm.compose(pv, pq, ps);
      PB.setMatrixAt(i, pm); PH.setMatrixAt(i, pm); PL.setMatrixAt(i, pm);
    }
    PB.instanceMatrix.needsUpdate = PH.instanceMatrix.needsUpdate = PL.instanceMatrix.needsUpdate = true;
  };
  CITY.dyn = (CITY.dyn || []).concat([PB, PH, PL]);

  // ---- 6. street lamps along main roads ----
  const lampPts = [];
  roads.filter((r) => r.c >= 2).forEach((r) => { let acc = 0; for (let i = 1; i < r.p.length; i++) { const a = r.p[i - 1], b = r.p[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let t = (34 - acc) % 34; t < l; t += 34) { const x = a[0] + (b[0] - a[0]) * t / l, z = a[1] + (b[1] - a[1]) * t / l, nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l, off = RW[r.c] / 2 + 1; if (groundH(x, z) > 0.5) continue; lampPts.push([x + nx * off, z + nz * off, Math.atan2(nx, nz)]); } acc = (acc + l) % 34; } });
  const NL = lampPts.length, pole = new THREE.CylinderGeometry(0.12, 0.16, 8, 5).translate(0, 4, 0), arm = new THREE.BoxGeometry(0.18, 0.18, 2.2).translate(0, 7.9, -1), lampH = new THREE.BoxGeometry(0.5, 0.2, 0.9).translate(0, 7.8, -2);
  const LP = new THREE.InstancedMesh(pole, new THREE.MeshLambertMaterial({ color: '#59606a' }), NL), LA = new THREE.InstancedMesh(arm, new THREE.MeshLambertMaterial({ color: '#59606a' }), NL), LH = new THREE.InstancedMesh(lampH, new THREE.MeshBasicMaterial({ color: '#fff3c4' }), NL);
  lampPts.forEach(([x, z, a], i) => { pe.set(0, a, 0); pq.setFromEuler(pe); pm.compose(pv.set(x, 0, z), pq, ps.setScalar(1)); LP.setMatrixAt(i, pm); LA.setMatrixAt(i, pm); LH.setMatrixAt(i, pm); });
  scene.add(LP, LA, LH); CITY.lampH = LH;

  // ---- helpers for buildings with real collision ----
  function boxCollider(cx, cz, w, d, rot, h) {
    const c = Math.cos(rot), s = Math.sin(rot);
    const pts = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([u, v]) => [cx + c * u + s * v, cz - s * u + c * v]);
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; pts.forEach((q) => { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); z0 = Math.min(z0, q[1]); z1 = Math.max(z1, q[1]); });
    const id = colliders.push({ pts, h, x0, x1, z0, z1 }) - 1;
    for (let gx = Math.floor(x0 / GRID); gx <= Math.floor(x1 / GRID); gx++) for (let gz = Math.floor(z0 / GRID); gz <= Math.floor(z1 / GRID); gz++) { const k = gx + ',' + gz; if (!grid.has(k)) grid.set(k, []); grid.get(k).push(id); }
  }
  CITY.boxCollider = boxCollider;
  CITY_BOX.forEach((b) => boxCollider(...b));
  function colliderAt(x, z) { const L = grid.get(Math.floor(x / GRID) + ',' + Math.floor(z / GRID)); if (L) for (const id of L) { const b = colliders[id]; if (x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && pointInPoly(x, z, b.pts)) return b; } return null; }
  const signTex = (txt, bg, fg, w, h, fs) => canvasTex(w || 512, h || 96, (c, W, H) => { c.fillStyle = bg; c.fillRect(0, 0, W, H); c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = 'rtl'; let f = fs || 54; c.font = `900 ${f}px Cairo, sans-serif`; while (c.measureText(txt).width > W - 30 && f > 16) { f -= 2; c.font = `900 ${f}px Cairo, sans-serif`; } c.fillText(txt, W / 2, H / 2 + 3); });

  // inside (or within m metres of) a sports pitch / stadium rectangle
  function inField(x, z, m) { return EXT.pitch.concat(EXT.stadium).some((s) => { const dx = x - s[2], dz = z - s[3], c = Math.cos(s[6] || 0), sn = Math.sin(s[6] || 0), u = dx * c + dz * sn, v = -dx * sn + dz * c; return Math.abs(u) < s[4] / 2 + m && Math.abs(v) < s[5] / 2 + m || Math.hypot(dx, dz) < Math.min(s[4], s[5]) / 2 + m; }); }
  // ---- 7. mosques from the map: dome on the roof + minaret ----
  const big = ['great_mosque', 'abulfida_mosque', 'nouri'].map((id) => LM[id]).filter(Boolean);
  const MQ = POI.filter((p) => p.k === 'mosque' && !big.some((l) => Math.hypot(l.x - p.x, l.z - p.z) < 70) && !CLEAR.some((c) => Math.hypot(c[0] - p.x, c[1] - p.z) < c[2] + 10) && Math.hypot(p.x, p.z) < 2600 && groundH(p.x, p.z) < 0.5 && !inField(p.x, p.z, 18));
  const domeG = new THREE.SphereGeometry(1, 16, 8, 0, PI * 2, 0, PI / 2), drumG = new THREE.CylinderGeometry(1, 1, 1, 16), shaftG = new THREE.CylinderGeometry(1, 1, 1, 8), balG = new THREE.CylinderGeometry(1.7, 1.2, 0.7, 10), capG = new THREE.ConeGeometry(1.1, 3.2, 8), tipG = new THREE.SphereGeometry(0.35, 8, 6);
  const n = MQ.length, DC = ['#2f8f6f', '#3aa39a', '#d9d9d9', '#c9b27a', '#2e6f9e', '#eaeaea'];
  const Dm = new THREE.InstancedMesh(domeG, new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.3 }), n), Dr = new THREE.InstancedMesh(drumG, new THREE.MeshLambertMaterial({ color: '#efe6d3' }), n);
  const Sh = new THREE.InstancedMesh(shaftG, new THREE.MeshLambertMaterial({ color: '#f1e9d8' }), n), Ba = new THREE.InstancedMesh(balG, new THREE.MeshLambertMaterial({ color: '#e2d6bd' }), n * 2), Cp = new THREE.InstancedMesh(capG, new THREE.MeshStandardMaterial({ color: '#2f8f6f', roughness: 0.4, metalness: 0.3 }), n), Tp = new THREE.InstancedMesh(tipG, new THREE.MeshStandardMaterial({ color: '#d4af37', metalness: 0.8, roughness: 0.3 }), n);
  const plainBox = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), Pb = new THREE.InstancedMesh(plainBox, new THREE.MeshLambertMaterial({ color: '#ece3cf' }), n); let npb = 0;
  const I = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1);
  const places = [];
  MQ.forEach((p, i) => {
    let b = colliderAt(p.x, p.z), cx = p.x, cz = p.z, h, rw;
    if (b) { cx = (b.x0 + b.x1) / 2; cz = (b.z0 + b.z1) / 2; h = b.h; rw = Math.min(b.x1 - b.x0, b.z1 - b.z0); }
    else { h = 7; rw = 15; pm.compose(pv.set(cx, 0, cz), I, ps.set(16, 7, 16)); Pb.setMatrixAt(npb++, pm); boxCollider(cx, cz, 16, 16, 0, 7); }
    const R = clamp(rw / 3, 2.4, 7);
    pm.compose(pv.set(cx, h, cz), I, ps.set(R * 0.9, R * 0.35, R * 0.9)); Dr.setMatrixAt(i, pm);
    pm.compose(pv.set(cx, h + R * 0.35, cz), I, ps.set(R, R * 1.05, R)); Dm.setMatrixAt(i, pm); Dm.setColorAt(i, new THREE.Color(DC[i % DC.length]));
    const mx = (b ? b.x0 : cx - 8) + 1.6, mz = (b ? b.z0 : cz - 8) + 1.6, MH = h + 14 + (i % 4) * 3, r = 1.05;
    pm.compose(pv.set(mx, MH / 2, mz), I, ps.set(r, MH, r)); Sh.setMatrixAt(i, pm);
    pm.compose(pv.set(mx, MH * 0.78, mz), I, one); Ba.setMatrixAt(i * 2, pm); pm.compose(pv.set(mx, MH, mz), I, ps.set(0.8, 0.6, 0.8)); Ba.setMatrixAt(i * 2 + 1, pm);
    pm.compose(pv.set(mx, MH + 1.8, mz), I, one); Cp.setMatrixAt(i, pm); pm.compose(pv.set(mx, MH + 3.6, mz), I, one); Tp.setMatrixAt(i, pm);
    extraColliders.push({ x: mx, z: mz, r: 1.8, h: MH + 3 });
    if (p.n) places.push({ x: cx, z: cz, ar: p.n, k: 'mosque' });
  });
  Pb.count = npb;
  [Dm, Dr, Sh, Ba, Cp, Tp, Pb].forEach((m) => { m.castShadow = true; m.receiveShadow = true; scene.add(m); });

  // ---- 8. hospitals from the map: white blocks, red crescent, roof helipad ----
  const crescent = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = '#d32f2f'; c.beginPath(); c.arc(128, 128, 92, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(160, 116, 80, 0, 7); c.fill(); });
  const heli = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#5b6168'; c.fillRect(0, 0, w, h); c.strokeStyle = '#f4b400'; c.lineWidth = 14; c.beginPath(); c.arc(128, 128, 104, 0, 7); c.stroke(); c.fillStyle = '#fff'; c.font = '900 150px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('H', 128, 138); });
  const hospWall = gridTex(6, 5, '#f4f6f7', '#6f9fc0', false);
  HOSP.forEach((p, i) => {
    const g = new THREE.Group(), W = 34, Dd = 20, H = 18 + (i % 3) * 3.3, rot = ((i * 37) % 90) * PI / 180;
    g.add(texBox(W, H, Dd, hospWall, 2, 1.4, 0, 0, 0));
    g.add(box(W + 0.6, 0.8, Dd + 0.6, M.white, 0, H, 0));
    const hp = new THREE.Mesh(new THREE.PlaneGeometry(13, 13), new THREE.MeshLambertMaterial({ map: heli })); hp.rotation.x = -PI / 2; hp.position.set(4, H + 0.86, 0); g.add(hp);
    const st = signTex(p.n, '#ffffff', '#c62828', 512, 96);
    [1, -1].forEach((sd) => {
      const sm = new THREE.Mesh(new THREE.PlaneGeometry(20, 3.75), new THREE.MeshBasicMaterial({ map: st })); sm.position.set(-3, H - 3, sd * (Dd / 2 + 0.25)); if (sd < 0) sm.rotation.y = PI; g.add(sm);
      const cm = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 4.5), new THREE.MeshBasicMaterial({ map: crescent })); cm.position.set(W / 2 - 4, H - 3, sd * (Dd / 2 + 0.25)); if (sd < 0) cm.rotation.y = PI; g.add(cm);
    });
    const amb = new THREE.Group(); amb.add(box(5, 2.2, 2.2, M.white, 0, 0.3, 0)); amb.add(box(5.05, 0.4, 2.25, new THREE.MeshLambertMaterial({ color: '#d32f2f' }), 0, 1.1, 0)); amb.position.set(-8, 0, Dd / 2 + 5); g.add(amb);
    g.position.set(p.x, 0, p.z); g.rotation.y = rot; scene.add(shade(g));
    boxCollider(p.x, p.z, W, Dd, rot, H + 1);
    places.push({ x: p.x, z: p.z, ar: p.n, k: 'hospital' });
  });

  // ---- 9. Saint George's Cathedral (from its photo): stone basilica, dome on a drum, three-tier bell tower ----
  if (LM.st_george) {
    const l = LM.st_george, g = new THREE.Group();
    const stoneC = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#cdbb98'; c.fillRect(0, 0, w, h); noise(c, w, h, 3000, 0.25, ['#a8936c', '#e6d8b8']); c.strokeStyle = 'rgba(90,70,40,.35)'; c.lineWidth = 2; for (let y = 0; y < h; y += 16) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); for (let x = (y / 16) % 2 * 24; x < w; x += 48) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 16); c.stroke(); } } });
    const sm = new THREE.MeshStandardMaterial({ map: stoneC, roughness: 0.9 }), dark = new THREE.MeshLambertMaterial({ color: '#2d2a26' }), gold = new THREE.MeshStandardMaterial({ color: '#d4af37', metalness: 0.8, roughness: 0.3 });
    g.add(sbox(30, 11, 18, sm, 0, 0, 0));
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, 30, 20, 1, false, 0, PI), sm); roof.rotation.z = PI / 2; roof.rotation.y = 0; roof.position.y = 11; roof.scale.set(1, 1, 0.45); g.add(roof);
    for (let k = -2; k <= 2; k++) { g.add(box(1.6, 4.2, 0.3, dark, k * 5.5, 3.5, 9.05)); g.add(box(1.6, 4.2, 0.3, dark, k * 5.5, 3.5, -9.05)); }
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(5, 5, 4, 20), sm); drum.position.set(-2, 15, 0); g.add(drum);
    for (let k = 0; k < 10; k++) { const a = k / 10 * PI * 2; g.add(box(0.8, 2, 0.3, dark, -2 + Math.cos(a) * 5.05, 14, Math.sin(a) * 5.05)); }
    const dome = new THREE.Mesh(new THREE.SphereGeometry(5.3, 20, 10, 0, PI * 2, 0, PI / 2), new THREE.MeshStandardMaterial({ color: '#b9a888', roughness: 0.7 })); dome.position.set(-2, 17, 0); g.add(dome);
    const cross = (x, y, z, s) => { g.add(box(0.25 * s, 2.4 * s, 0.25 * s, gold, x, y, z)); g.add(box(1.4 * s, 0.25 * s, 0.25 * s, gold, x, y + 1.5 * s, z)); };
    cross(-2, 22.3, 0, 1);
    const T = new THREE.Group(); T.position.set(17, 0, 6);
    T.add(sbox(7, 14, 7, sm, 0, 0, 0)); T.add(sbox(5.6, 6, 5.6, sm, 0, 14, 0)); T.add(sbox(4.4, 4.5, 4.4, sm, 0, 20, 0));
    [[14, 2.6, 4], [20, 2, 3]].forEach(([y, w, hh]) => [0, 1, 2, 3].forEach((s) => { const a = s * PI / 2; T.add(box(w * 0.55, hh, 0.3, dark, Math.sin(a) * (w + 0.2), y + 1, Math.cos(a) * (w + 0.2))); }));
    const cup = new THREE.Mesh(new THREE.SphereGeometry(2.4, 12, 8, 0, PI * 2, 0, PI / 2), new THREE.MeshStandardMaterial({ color: '#b9a888' })); cup.position.y = 24.5; T.add(cup);
    g.add(T); cross(17, 27.3, 6, 1.1);
    g.position.set(l.x, 0, l.z); g.rotation.y = 0.5; scene.add(shade(g));
    boxCollider(l.x, l.z, 30, 18, 0.5, 22); extraColliders.push({ x: l.x + Math.cos(0.5) * 17 + Math.sin(0.5) * 6, z: l.z - Math.sin(0.5) * 17 + Math.cos(0.5) * 6, r: 5, h: 29 });
  }

  // ---- 10. Asi Square: the clock stands on a small kerbed roundabout in the road (as in the photos); no extra plaza clutter

  // ---- 12. more real places (all names and positions from OpenStreetMap; shapes from photos where we have them) ----
  {
    // merge many boxes per material into one mesh (few draw calls on school laptops)
    const BAT = new Map(), tmpM = new THREE.Matrix4(), tq = new THREE.Quaternion(), te = new THREE.Euler(), tv = new THREE.Vector3(), ts = new THREE.Vector3(1, 1, 1);
    const put = (mat, geo, x, y, z, rot) => { te.set(0, rot || 0, 0); tq.setFromEuler(te); tmpM.compose(tv.set(x, y, z), tq, ts); const g = geo.clone().applyMatrix4(tmpM); if (!BAT.has(mat)) BAT.set(mat, []); BAT.get(mat).push(g.index ? g.toNonIndexed() : g); };
    // box of size w,h,d whose base centre is at local (u, y, v) of a frame at (cx, cz) turned by rot
    const at = (cx, cz, rot, u, v) => { const c = Math.cos(rot), s = Math.sin(rot); return [cx + c * u + s * v, cz - s * u + c * v]; };
    const bx = (mat, cx, cz, rot, u, v, w, h, d, y) => { const p = at(cx, cz, rot, u, v); put(mat, new THREE.BoxGeometry(w, h, d), p[0], (y || 0) + h / 2, p[1], rot); };
    const flat = (mat, cx, cz, rot, w, d, y) => { const g = new THREE.PlaneGeometry(w, d).rotateX(-PI / 2); put(mat, g, cx, y, cz, rot); };
    function flush() {
      BAT.forEach((list, mat) => {
        let n = 0; list.forEach((g) => { n += g.attributes.position.count; });
        const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2); let o = 0;
        list.forEach((g) => { P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); U.set(g.attributes.uv.array, o * 2); o += g.attributes.position.count; });
        const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.BufferAttribute(N, 3)); G.setAttribute('uv', new THREE.BufferAttribute(U, 2));
        const m = new THREE.Mesh(G, mat); m.castShadow = true; m.receiveShadow = true; scene.add(m);
      });
      BAT.clear();
    }
    // name signs share atlases: 4 x 16 cells of 512 x 128
    const ATL = [];
    function signCell(txt, bg, fg) {
      let A = ATL[ATL.length - 1];
      if (!A || A.n >= 64) { const cv = document.createElement('canvas'); cv.width = cv.height = 2048; const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; A = { cv, t, n: 0, q: [], items: [] }; A.mat = new THREE.MeshBasicMaterial({ map: t }); ATL.push(A); }
      const i = A.n++, cx = (i % 4) * 512, cy = Math.floor(i / 4) * 128; A.items.push([txt, bg, fg, cx, cy]);
      return { A, u0: cx / 2048, u1: (cx + 512) / 2048, v0: 1 - (cy + 128) / 2048, v1: 1 - cy / 2048 };
    }
    function drawAtlases() { ATL.forEach((A) => { const c = A.cv.getContext('2d'); A.items.forEach(([txt, bg, fg, x, y]) => { c.fillStyle = bg; c.fillRect(x, y, 512, 128); c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = 'rtl'; let f = 64; c.font = `900 ${f}px Cairo, sans-serif`; while (c.measureText(txt).width > 480 && f > 18) { f -= 2; c.font = `900 ${f}px Cairo, sans-serif`; } c.fillText(txt, x + 256, y + 68); }); A.t.needsUpdate = true; }); }
    // a sign facing outwards from a wall: centre at local (u, y, v), facing +v (sd = 1) or -v (sd = -1)
    function sign(cell, cx, cz, rot, u, y, v, w, sd) {
      const h = w / 4, p = at(cx, cz, rot, u, v), g = new THREE.PlaneGeometry(w, h); const uv = g.attributes.uv;
      for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) ? cell.u1 : cell.u0, uv.getY(k) ? cell.v1 : cell.v0);
      if (sd < 0) g.rotateY(PI); te.set(0, rot, 0); tq.setFromEuler(te); tmpM.compose(tv.set(p[0], y, p[1]), tq, ts); g.applyMatrix4(tmpM); cell.A.q.push(g.toNonIndexed());
    }
    function flushSigns() { ATL.forEach((A) => { if (!A.q.length) return; let n = 0; A.q.forEach((g) => { n += g.attributes.position.count; }); const P = new Float32Array(n * 3), U = new Float32Array(n * 2); let o = 0; A.q.forEach((g) => { P.set(g.attributes.position.array, o * 3); U.set(g.attributes.uv.array, o * 2); o += g.attributes.position.count; }); const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(P, 3)); G.setAttribute('uv', new THREE.BufferAttribute(U, 2)); scene.add(new THREE.Mesh(G, A.mat)); }); }

    const L = (c) => new THREE.MeshLambertMaterial({ color: c });
    const mWall = L('#ece3cf'), mCream = L('#f3ecdc'), mBlue = L('#5b8fb9'), mWin = L('#46586a'), mYard = L('#cfc4ae'), mGreen = L('#4f8f3a'), mRoof = L('#d9d2c2'), mFence = L('#7d8790'), mDark = L('#3b3f45'), mRed = L('#b5452f');
    const schoolWin = gridTex(8, 3, '#efe5cf', '#4d6478', false), collegeWin = gridTex(6, 4, '#e9e4da', '#3f5568', false);
    const mSchool = new THREE.MeshLambertMaterial({ map: schoolWin }), mCollege = new THREE.MeshLambertMaterial({ map: collegeWin });
    const nearSchool = (x, z) => LM.school && Math.hypot(x - LM.school.x, z - LM.school.z) < 170;
    let nSchools = 0, nColl = 0;

    // schools: walled yard + classroom block (3 floors, blue band) + name sign; unnamed ones just say «مدرسة»
    function school(nm, cx, cz, w, d, rot, kind) {
      if (nearSchool(cx, cz) || groundH(cx, cz) > 1 || EXT.stadium.some((t) => Math.hypot(t[2] - cx, t[3] - cz) < Math.max(t[4], t[5]) / 2 + 25)) return;
      if (w < d) { [w, d] = [d, w]; rot += PI / 2; }
      w = Math.min(w, 120); d = Math.min(d, 90);
      if (!nm && EXT.pitch.some((p) => Math.hypot(p[2] - cx, p[3] - cz) < (Math.max(w, d) + Math.max(p[4], p[5])) / 2 - 4)) return; // unnamed school yard overlapping a real pitch (user: Bab Qibli pitch had a building inside)
      flat(mYard, cx, cz, rot, w, d, 0.22);
      [[0, -d / 2, w, 0.5], [0, d / 2, w, 0.5], [-w / 2, 0, 0.5, d], [w / 2, 0, 0.5, d]].forEach(([u, v, ww, dd]) => bx(mWall, cx, cz, rot, u, v, ww, 2.4, dd));
      const college = kind === 'college', bw = Math.min(w * 0.8, college ? 90 : 60), bd = 13, fl = college ? 4 : 3, H = fl * 3.4;
      bx(college ? mCollege : mSchool, cx, cz, rot, 0, -d / 2 + 4 + bd / 2, bw, H, bd);
      bx(mRoof, cx, cz, rot, 0, -d / 2 + 4 + bd / 2, bw + 0.6, 0.6, bd + 0.6, H);
      bx(college ? mWin : mBlue, cx, cz, rot, 0, -d / 2 + 4 + bd / 2, bw + 0.2, 0.5, bd + 0.2, 3.2);
      if (w > 70 && d > 45) { bx(college ? mCollege : mSchool, cx, cz, rot, -w / 2 + 4 + 6.5, 0, 13, H, Math.min(d * 0.6, 40)); }
      const nmT = nm || (college ? 'كلية' : 'مدرسة');
      const cell = signCell(nmT, college ? '#1d3b5c' : '#ffffff', college ? '#ffffff' : '#1d4f86');
      sign(cell, cx, cz, rot, 0, H - 1.6, -d / 2 + 4 + bd + 0.08, Math.min(bw * 0.7, 24), 1);
      sign(cell, cx, cz, rot, 0, H - 1.6, -d / 2 + 4 - 0.08, Math.min(bw * 0.7, 24), -1);
      const p = at(cx, cz, rot, 0, -d / 2 + 4 + bd / 2); boxCollider(p[0], p[1], bw, bd, rot, H + 1);
      if (nm) places.push({ x: cx, z: cz, ar: nm, k: college ? 'college' : 'school' });
      college ? nColl++ : nSchools++;
    }
    EXT.school.forEach((s) => school(s[0], s[2], s[3], s[4], s[5], s[6], /كلية/.test(s[0]) ? 'college' : 'school'));
    EXT.college.filter((s) => s[0] !== 'جامعة حماه').forEach((s) => school(s[0], s[2], s[3], s[4], s[5], s[6], 'college'));
    // user 2026-12-27: «الثانوية المهنية الصناعية» stood in the Ain al-Lawza junction → moved back off the crossing, facing it
    const NODEFIX = { 'الثانوية المهنية الصناعية': [192, 1452, 0.61] };
    EXT.node.forEach((s, i) => NODEFIX[s[0]] ? school(s[0], NODEFIX[s[0]][0], NODEFIX[s[0]][1], 56, 40, NODEFIX[s[0]][2], 'school') : school(s[0], s[2], s[3], s[1] === 'school' ? 56 : 80, s[1] === 'school' ? 40 : 50, ((i * 53) % 180) * PI / 180, s[1] === 'school' && !/كلية/.test(s[0]) ? 'school' : 'college'));

    // Hama University main building: 5 floors, big name on top
    {
      const u = EXT.college.find((c) => c[0] === 'جامعة حماه');
      if (u) { const [, , x, z, w, d, rot] = u; bx(mCollege, x, z, rot, 0, 0, w, 17, d); bx(mRoof, x, z, rot, 0, 0, w + 0.6, 0.6, d + 0.6, 17); const c = signCell('جامعة حماة', '#0d2a4a', '#ffffff'); sign(c, x, z, rot, 0, 19.5, d / 2 + 0.25, 22, 1); sign(c, x, z, rot, 0, 19.5, -d / 2 - 0.25, 22, -1); bx(mDark, x, z, rot, 0, d / 2, 22.4, 5.8, 0.3, 16.6); bx(mDark, x, z, rot, 0, -d / 2, 22.4, 5.8, 0.3, 16.6); boxCollider(x, z, w, d, rot, 24); places.push({ x, z, ar: 'جامعة حماة', k: 'college' }); }
    }

    // sports pitches (soccer green with lines, basketball/tennis courts)
    const fieldTex = (kind) => canvasTex(256, 160, (c, w, h) => {
      c.fillStyle = kind === 'tennis' ? '#b65b3a' : kind === 'basketball' ? '#2f6f8f' : '#3d8b3a'; c.fillRect(0, 0, w, h);
      if (kind === 'soccer' || !kind) for (let k = 0; k < 8; k++) { c.fillStyle = k % 2 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.05)'; c.fillRect(k * 32, 0, 32, h); }
      c.strokeStyle = '#fff'; c.lineWidth = 3; c.strokeRect(10, 10, w - 20, h - 20); c.beginPath(); c.moveTo(w / 2, 10); c.lineTo(w / 2, h - 10); c.stroke(); c.beginPath(); c.arc(w / 2, h / 2, 20, 0, 7); c.stroke();
      if (kind !== 'tennis') { c.strokeRect(10, h / 2 - 34, 34, 68); c.strokeRect(w - 44, h / 2 - 34, 34, 68); }
    }, false);
    const FT = {}; const fieldMat = (k) => FT[k] || (FT[k] = new THREE.MeshLambertMaterial({ map: fieldTex(k), polygonOffset: true, polygonOffsetFactor: -2 }));
    EXT.pitch.forEach((s) => {
      let [nm, sport, x, z, w, d, rot] = s; if (groundH(x, z) > 1 || sport === 'horse_racing') return; if (w < d) { [w, d] = [d, w]; rot += PI / 2; }
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), fieldMat(sport === 'tennis' || sport === 'basketball' ? sport : 'soccer')); m.rotation.set(-PI / 2, 0, rot); m.position.set(x, 0.3, z); m.receiveShadow = true; scene.add(m);
      [[0, -d / 2 - 1, w + 2, 0.15], [0, d / 2 + 1, w + 2, 0.15], [-w / 2 - 1, 0, 0.15, d + 2], [w / 2 + 1, 0, 0.15, d + 2]].forEach(([u, v, ww, dd]) => bx(mFence, x, z, rot, u, v, ww, 3, dd));
      if (sport === 'soccer' || !sport) [-1, 1].forEach((sd) => { bx(M.white, x, z, rot, sd * (w / 2 - 1), -3.6, 0.3, 2.4, 0.3); bx(M.white, x, z, rot, sd * (w / 2 - 1), 3.6, 0.3, 2.4, 0.3); bx(M.white, x, z, rot, sd * (w / 2 - 1), 0, 0.3, 0.3, 7.5, 2.3); });
      if (nm) places.push({ x, z, ar: nm, k: 'pitch' });
    });

    // stadiums: oval stands around a pitch + running track + four floodlight towers + name (Hama Municipal Stadium, Othman al-Hourani)
    const trackM = new THREE.MeshLambertMaterial({ color: '#b5563a', polygonOffset: true, polygonOffsetFactor: -1 });
    const seatA = L('#d8d2c4'), seatB = L('#c94f3d');
    EXT.stadium.forEach((s, si) => {
      let [nm, sport, x, z, w, d, rot] = s; if (!nm || w < 120) return; if (w < d) { [w, d] = [d, w]; rot += PI / 2; }
      const a = w / 2, b = d / 2, ai = a * 0.78, bi = b * 0.74, N = 56, Hs = 13;
      const tr = new THREE.Mesh(new THREE.CircleGeometry(1, 48), trackM); tr.scale.set(ai, bi, 1); tr.rotation.set(-PI / 2, 0, rot); tr.position.set(x, 0.28, z); scene.add(tr);
      const pf = new THREE.Mesh(new THREE.PlaneGeometry(ai * 1.36, bi * 1.2), fieldMat('soccer')); pf.rotation.set(-PI / 2, 0, rot); pf.position.set(x, 0.34, z); scene.add(pf);
      for (let k = 0; k < N; k++) {
        const t0 = (k / N) * PI * 2, t1 = ((k + 1) / N) * PI * 2, tm = (t0 + t1) / 2;
        for (let r = 0; r < 4; r++) { // 4 tiers rising outwards
          const f = r / 4, ra = ai + (a - ai) * (f + 0.125), rb = bi + (b - bi) * (f + 0.125);
          const u = Math.cos(tm) * ra, v = Math.sin(tm) * rb, segL = Math.hypot(Math.cos(t1) * ra - Math.cos(t0) * ra, Math.sin(t1) * rb - Math.sin(t0) * rb) + 0.3;
          const ang = Math.atan2(-(Math.cos(tm) * rb), -Math.sin(tm) * ra); // tangent direction
          const p = at(x, z, rot, u, v); put(k % 7 === 0 ? seatB : seatA, new THREE.BoxGeometry(segL, Hs * (r + 1) / 4, (a - ai) / 4 + 0.2), p[0], Hs * (r + 1) / 8, p[1], rot + ang);
        }
      }
      [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([i, j]) => { const p = at(x, z, rot, i * a * 0.8, j * b * 0.8); scene.add(shade(cyl(0.6, 0.9, 34, M.dark || mDark, 6, p[0], 0, p[1]))); const hd = box(7, 3.4, 1, M.white, p[0], 33, p[1]); hd.rotation.y = rot + Math.atan2(i, j); scene.add(hd); extraColliders.push({ x: p[0], z: p[1], r: 2, h: 37 }); });
      const c = signCell(nm, '#0d2a4a', '#ffffff'); [1, -1].forEach((sd) => sign(c, x, z, rot, 0, Hs + 4, sd * (b + 0.6), 40, sd)); bx(mDark, x, z, rot, 0, b + 0.3, 41, 10.6, 0.4, Hs - 1.3); bx(mDark, x, z, rot, 0, -b - 0.3, 41, 10.6, 0.4, Hs - 1.3);
      // stands are solid, the pitch stays open to fly into
      for (let k = 0; k < 12; k++) { const t = (k / 12) * PI * 2, p = at(x, z, rot, Math.cos(t) * (a + ai) / 2, Math.sin(t) * (b + bi) / 2); extraColliders.push({ x: p[0], z: p[1], r: Math.min(a - ai, b - bi) * 0.55 + 4, h: Hs }); }
      places.push({ x, z, ar: nm, k: 'stadium' });
    });

    // Engineers' Syndicate, Hama branch (OSM: 36 x 37 m building) — modern office block with glass front and name
    {
      const { x, z, n } = ENG, rot = 0.05, W = 34, Dd = 26, H = 19;
      bx(new THREE.MeshLambertMaterial({ map: gridTex(6, 5, '#e8e1d2', '#3e5a70', false) }), x, z, rot, 0, 0, W, H, Dd);
      bx(M.glass, x, z, rot, 0, Dd / 2, 10, H - 1, 0.6); bx(mRoof, x, z, rot, 0, 0, W + 0.6, 0.7, Dd + 0.6, H);
      const c = signCell(n, '#ffffff', '#0d3c6e'); sign(c, x, z, rot, 0, H + 2.6, Dd / 2 - 2, 22, 1); sign(c, x, z, rot, 0, H + 2.6, -Dd / 2 + 2, 22, -1); bx(mDark, x, z, rot, 0, 0, 22.4, 5.8, Dd - 4.4, H + 0.2);
      boxCollider(x, z, W, Dd, rot, H + 6); places.push({ x, z, ar: n, k: 'office' });
      // entrance gate from the user's photo: stone portico on round columns, inscription «نقابة المهندسين السوريين» with two round seals, green wrought-iron gates, emblem panel
      { const gz = Dd / 2 + 9, stoneG = L('#e7dccb'), ironG = L('#1f3d33');
        [-7.5, -2.6, 2.6, 7.5].forEach((u) => put(stoneG, new THREE.CylinderGeometry(0.45, 0.5, 4.2, 10).translate(0, 2.1, 0), ...at(x, z, rot, u, gz).flatMap((q, k) => k ? [q] : [q, 0]), rot));
        bx(stoneG, x, z, rot, 0, gz, 17, 0.6, 3.2, 4.2); bx(stoneG, x, z, rot, 0, gz, 13, 2.2, 0.6, 4.8);
        const ins = canvasTex(512, 96, (c, w, h) => { c.fillStyle = '#ece3d3'; c.fillRect(0, 0, w, h); c.strokeStyle = '#8b8070'; c.lineWidth = 3; c.strokeRect(6, 6, w - 12, h - 12); c.beginPath(); c.arc(50, 48, 28, 0, 7); c.stroke(); c.beginPath(); c.arc(w - 50, 48, 28, 0, 7); c.stroke();
          c.fillStyle = '#5a5246'; c.font = '900 44px Cairo, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = 'rtl'; c.fillText('نقابة المهندسين السوريين', w / 2, 52, w - 140); });
        { const q = at(x, z, rot, 0, gz + 0.32); put(new THREE.MeshBasicMaterial({ map: ins }), new THREE.PlaneGeometry(12.6, 2.1), q[0], 5.9, q[1], rot); }
        bx(ironG, x, z, rot, 0, gz, 4.6, 3.6, 0.15, 0); bx(ironG, x, z, rot, -5, gz, 4.2, 3.2, 0.12, 0); bx(ironG, x, z, rot, 5, gz, 4.2, 3.2, 0.12, 0);
        bx(L('#d9d4c8'), x, z, rot, 0, gz - 4.5, 4, 0.08, 9, 0); }
    }

    // banks with real names: 3-floor stone/glass branch, coloured fascia, name, ATM by the door
    BANKS.forEach((b, i) => {
      const rot = ((i * 41) % 90) * PI / 180, W = 18, Dd = 14, H = 11;
      bx(new THREE.MeshLambertMaterial({ map: gridTex(4, 3, '#ddd3bf', '#3b4a58', false) }), b.x, b.z, rot, 0, 0, W, H, Dd);
      bx(M.glass, b.x, b.z, rot, 0, Dd / 2, W - 2, 3.4, 0.4);
      const col = ['#0b4f8a', '#1f6b3a', '#7a1f2b', '#0d2a4a'][i % 4];
      bx(L(col), b.x, b.z, rot, 0, Dd / 2 + 0.2, W, 1.6, 0.4, 3.6);
      const c = signCell(b.n, col, '#ffffff'); sign(c, b.x, b.z, rot, 0, 4.4, Dd / 2 + 0.45, 12, 1); sign(c, b.x, b.z, rot, 0, H - 1.5, -Dd / 2 - 0.05, 12, -1);
      bx(L('#cfd6dc'), b.x, b.z, rot, W / 2 - 2, Dd / 2 + 0.6, 1.2, 2.2, 0.8);
      boxCollider(b.x, b.z, W, Dd, rot, H + 1); places.push({ x: b.x, z: b.z, ar: b.n, k: 'bank' });
    });

    // Afamia Cham hotel (OSM node «أفاميا الشام», tourism=hotel, sport=swimming): tall white hotel, walled garden, pool, name on the roof
    {
      let hx = HOTEL.x, hz = HOTEL.z; const W = 92, Dd = 66; let rot = 0.5;
      const ok = (x, z, r) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const p = at(x, z, r, i * W / 2, j * Dd / 2); if (inWater(p[0], p[1])) return false; } return true; };
      outer: for (let rr = 0; rr <= 40; rr += 8) for (let k = 0; k < 8; k++) for (const r of [0.5, 0.5 + PI / 2]) { const x = HOTEL.x + Math.cos(k * PI / 4) * rr, z = HOTEL.z + Math.sin(k * PI / 4) * rr; if (ok(x, z, r)) { hx = x; hz = z; rot = r; break outer; } }
      // curved fan-shaped tower from the user's photos: ~13 floors of faceted bays along an arc, cream with beige floor bands, white podium, glass entrance
      const hTex = (cols) => canvasTex(256, 512, (c, w, h) => { const F = 13, rh = h / F, cw = w / cols; c.fillStyle = '#efe6d4'; c.fillRect(0, 0, w, h);
        for (let r = 0; r < F; r++) { c.fillStyle = '#dcc49a'; c.fillRect(0, r * rh, w, rh * 0.3); c.fillStyle = '#b3a58f'; for (let k = 0; k < cols; k++) c.fillRect(k * cw + cw * 0.2, r * rh + rh * 0.4, cw * 0.6, rh * 0.38); c.fillStyle = '#fbf8f1'; c.fillRect(0, r * rh + rh * 0.86, w, rh * 0.14); } }, false);
      const tA = new THREE.MeshLambertMaterial({ map: hTex(3) }), tS = new THREE.MeshLambertMaterial({ map: hTex(3) });
      // closed ring wrapped around an empty inner court (user's marked drone photo): faceted bays, white piers + cream bands, terraces stepping down into the court
      const AC = [14, -8], AR = 18, NB = 13, mSol = L('#1f3550'), mWhite = L('#fbfaf6'), mGl = L('#2f5f7a');
      const bay = (a, rr) => { const q = at(hx, hz, rot, AC[0] + rr * Math.sin(a), AC[1] - rr * Math.cos(a)); return [q[0], q[1], rot - a]; };
      let topBay = null; const FH = 3.2;
      for (let i = 0; i < NB; i++) {
        const a = i / NB * 2 * PI, off = (i % 2) * 1.2, H = Math.round((29 + 13 * (0.5 + 0.5 * Math.cos(a))) / FH) * FH;
        const [x, z, r] = bay(a, AR + 2 + off), [xi, zi] = bay(a, AR - 3.2);
        bx(tA, x, z, r, 0, 0, 9.6, H, 6); bx(mWhite, x, z, r, 4.4, 0, 1.1, H + 0.4, 6.4); bx(mCream, x, z, r, 0, 0, 9.9, 0.8, 6.4, H);
        bx(tS, xi, zi, r, 0, 0, 8.4, H - 2 * FH, 4.4); bx(mCream, xi, zi, r, 0, 0, 8.6, 0.6, 4.6, H - 2 * FH);
        if (i % 3 === 1) for (let k = -1; k <= 1; k++) { const g = new THREE.BoxGeometry(2.4, 0.15, 4.6).rotateZ(0.35); const q = at(x, z, r, k * 2.8, 0); put(mSol, g, q[0], H + 1.3, q[1], r); }
        boxCollider(x, z, 10, 7, r, H + 2); boxCollider(xi, zi, 9, 5, r, H); if (i === 0) topBay = [x, z, r, H];
      }
      { const p = at(hx, hz, rot, AC[0], AC[1]); const m = new THREE.Mesh(new THREE.CircleGeometry(12.8, 26), L('#d9cfbd')); m.rotation.x = -PI / 2; m.position.set(p[0], 0.33, p[1]); scene.add(m); } // paved inner court
      // white podium + glass entrance on the garden side
      for (let k = -1; k <= 1; k++) { const [x, z, r] = bay(PI + k * 0.33, AR + 10); bx(mWhite, x, z, r, 0, 0, 10.5, 6.5, 8); bx(mCream, x, z, r, 0, 0, 10.9, 0.6, 8.4, 6.5); boxCollider(x, z, 11, 8, r, 7); }
      { const [x, z, r] = bay(PI, AR + 14.2); bx(mGl, x, z, r, 0, 0, 7, 5, 0.5); }
      // name sign on the inner wall of the highest bays, facing into the court (as marked in the photo)
      { const [x, z, r, H] = topBay; const c = signCell('فندق أفاميا الشام', '#fbfaf6', '#2a2420'), c2 = signCell('APAMEE CHAM PALACE', '#fbfaf6', '#2a2420');
        sign(c, x, z, r, 0, H - 2.2, 3.06, 9, 1); sign(c2, x, z, r, 0, H - 4.6, 3.06, 9, 1);
        const [x2, z2, r2] = bay(PI * 1.85, AR + 2); sign(c, x2, z2, r2, 0, H - 2.8, -3.1, 9, -1); }
      // pool courtyard with white party tents around it (as in the photo)
      flat(L('#79a85a'), hx, hz, rot, W, Dd, 0.24);
      [[0, -Dd / 2, W, 0.8], [0, Dd / 2, W, 0.8], [-W / 2, 0, 0.8, Dd], [W / 2, 0, 0.8, Dd]].forEach(([u, v, ww, dd]) => bx(mWall, hx, hz, rot, u, v, ww, 3.2, dd));
      bx(mRed, hx, hz, rot, -30, Dd / 2, 9, 4.4, 1.4); // gate
      const pool = new THREE.Mesh(new THREE.PlaneGeometry(20, 12), new THREE.MeshStandardMaterial({ color: '#2fa9e0', roughness: 0.15, metalness: 0.1, polygonOffset: true, polygonOffsetFactor: -3 }));
      const pp = at(hx, hz, rot, -26, 20); flat(L('#e6dccb'), pp[0], pp[1], rot, 30, 22, 0.27); pool.rotation.set(-PI / 2, 0, rot); pool.position.set(pp[0], 0.32, pp[1]); scene.add(pool);
      const tentM = L('#f7f7f4');
      const tent = (u, v, len, along) => { const r2 = rot + (along ? 0 : PI / 2); bx(tentM, hx, hz, rot, u, v, along ? len : 4, 0.35, along ? 4 : len, 3); const p = at(hx, hz, rot, u, v); const g = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, len, 3, 1), tentM); g.rotation.set(0, r2, PI / 2); g.position.set(p[0], 4.1, p[1]); g.castShadow = true; scene.add(g);
        for (const e of [-len / 2 + 0.3, len / 2 - 0.3]) for (const f of [-1.8, 1.8]) bx(mFence, hx, hz, rot, u + (along ? e : f), v + (along ? f : e), 0.2, 3, 0.2); };
      tent(-26, 33.5 - 3, 30, true); tent(-40.5, 18, 22, false); tent(-7, 20, 18, false);
      // pines around the plot (trees are merged here because the city tree pass already ran)
      const mPine = L('#2f5a2c'), mTrunk = L('#6b4a2e'), pine = (u, v, s2) => { const p = at(hx, hz, rot, u, v); if (inWater(p[0], p[1]) || roadNear(p[0], p[1], 1)) return; put(mTrunk, new THREE.CylinderGeometry(0.3, 0.4, 3 * s2, 5), p[0], 1.5 * s2, p[1]); put(mPine, new THREE.ConeGeometry(3 * s2, 9 * s2, 7), p[0], 7.5 * s2, p[1]); };
      for (let k = 0; k < 10; k++) pine(-44 + k * 9.5, Dd / 2 + 6, 1 + (k % 3) * 0.15);
      for (let k = 0; k < 6; k++) pine(-W / 2 - 6, -28 + k * 11, 1.2);
      for (let k = 0; k < 4; k++) pine(W / 2 - 6, 6 + k * 7, 0.9);
      places.push({ x: hx, z: hz, ar: 'فندق أفاميا الشام', k: 'hotel' }); CITY.hotel = [hx, hz];
    }

    // «حماة ترحب بكم» signs where the main roads enter the city (blue board, yellow frame, like the real ones)
    {
      const wb = canvasTex(1024, 512, (c, w, h) => { c.fillStyle = '#f4c20d'; c.fillRect(0, 0, w, h); c.fillStyle = '#1f2f8c'; c.fillRect(22, 22, w - 44, h - 44); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = 'rtl'; c.font = '900 210px Cairo, sans-serif'; c.fillText('حماة', w / 2, 150); c.font = '900 110px Cairo, sans-serif'; c.fillText('ترحب بكم', w / 2, 320); c.direction = 'ltr'; c.font = 'bold 66px Arial, sans-serif'; c.fillText('WELCOME TO HAMA', w / 2, 440); });
      const boardM = new THREE.MeshBasicMaterial({ map: wb }), pole = L('#f4c20d');
      const cand = []; roads.filter((r) => r.c >= 3).forEach((r) => r.p.forEach((q, i) => { const dd = Math.hypot(q[0], q[1]); if (dd > 1900 && dd < 2500 && i > 0) cand.push([q[0], q[1], Math.atan2(q[1] - r.p[i - 1][1], q[0] - r.p[i - 1][0]), Math.atan2(q[1], q[0])]); }));
      const used = [];
      cand.sort((A, B) => Math.hypot(A[0], A[1]) - Math.hypot(B[0], B[1])).forEach((q) => {
        if (used.length >= 5 || used.some((u) => Math.abs(((u - q[3] + PI * 3) % (PI * 2)) - PI) < 0.9)) return; used.push(q[3]);
        const g = new THREE.Group(); const side = 14;
        g.add(box(16, 8, 0.5, M.white, 0, 9, 0)); const bd = new THREE.Mesh(new THREE.PlaneGeometry(16, 8), boardM); bd.position.set(0, 13, 0.27); g.add(bd); const bk = bd.clone(); bk.rotation.y = PI; bk.position.z = -0.27; g.add(bk);
        [-6, 0, 6].forEach((u) => g.add(cyl(0.3, 0.3, u ? 18.5 : 18, pole, 6, u, 0, -0.5)));
        const nx = -Math.sin(q[2]), nz = Math.cos(q[2]); g.position.set(q[0] + nx * side, 0, q[1] + nz * side); g.rotation.y = Math.atan2(Math.cos(q[3]), Math.sin(q[3])); scene.add(shade(g));
        extraColliders.push({ x: g.position.x, z: g.position.z, r: 8.5, h: 18 }); (CITY.welcomePts = CITY.welcomePts || []).push([g.position.x, g.position.z, g.rotation.y]);
      });
      CITY.nWelcome = used.length;
    }

    // red-canopy pleasure boats on the Orontes by the norias (as in the user's river videos)
    if (LM.jisriya) { const hullM = L('#f2b632'), canM = L('#d7263d'), rimM = L('#c0282d');
      [[-60, 30], [40, -20], [120, 10], [-140, -10]].forEach(([dx, dz], i) => { const r = nearestRiver(LM.jisriya.x + dx, LM.jisriya.z + dz); if (!r || !inWater(r.x, r.z)) return; const rot = Math.atan2(r.dx, r.dz) + (i % 2) * 0.4;
        bx(hullM, r.x, r.z, rot, 0, 0, 2.6, 0.9, 6, 0.05); bx(rimM, r.x, r.z, rot, 0, 0, 2.7, 0.2, 6.1, 0.95); for (const u of [-1.1, 1.1]) for (const v of [-2.2, 2.2]) bx(M.white, r.x, r.z, rot, u, v, 0.1, 1.9, 0.1, 0.95); bx(canM, r.x, r.z, rot, 0, 0, 2.9, 0.25, 5.4, 2.85); }); }
    if (LM.clock) places.push({ x: LM.clock.x + Math.cos(2.5) * 16, z: LM.clock.z + Math.sin(2.5) * 16, ar: 'طرطيرة حموية 🛺', k: 'spot' });
    if (LM.kilaniya_bridge) places.push({ x: LM.kilaniya_bridge.x, z: LM.kilaniya_bridge.z, ar: 'جسر الكيلانية · النكسة الحموية 💦', k: 'spot' });

    // «I ♥ Hama» letters on the riverside promenade by the Jisriya norias (no flags or symbols on the letters)
    if (LM.jisriya) {
      // open promenade spot: 30-60 m from the water, clear of buildings, norias and their arches
      const NOR = ['jisriya', 'kilaniya_noria', 'muhammadiya', 'four_norias'].map((id) => LM[id]).filter(Boolean);
      let px = 0, pz = 0, nx = 0, nz = 1, bestS = -1;
      for (let gx = -260; gx <= 260; gx += 10) for (let gz = -260; gz <= 260; gz += 10) {
        const x = LM.jisriya.x + gx, z = LM.jisriya.z + gz, r = nearestRiver(x, z); if (r.dist < 34 || r.dist > 70) continue;
        if (NOR.some((l) => Math.hypot(l.x - x, l.z - z) < 85)) continue;
        const ux = (x - r.x) / r.dist, uz = (z - r.z) / r.dist, tx = -uz, tz = ux; let ok = true;
        for (let a2 = -18; a2 <= 18 && ok; a2 += 4.5) for (const b2 of [-8, 0, 8, 16, 24, 32]) { const qx = x + tx * a2 + ux * b2, qz = z + tz * a2 + uz * b2; if (inWater(qx, qz) || hitTest(qx, 3, qz) || hitTest(qx, 9, qz) || roadNear(qx, qz, 3)) { ok = false; break; } }
        if (!ok) continue;
        if (bestS === -1 || Math.hypot(gx, gz) < bestS) { bestS = Math.hypot(gx, gz); px = x; pz = z; nx = ux; nz = uz; }
      }
      if (bestS < 0) { const r = nearestRiver(LM.jisriya.x, LM.jisriya.z); px = r.x - r.dz * 60; pz = r.z + r.dx * 60; nx = -r.dz; nz = r.dx; }
      const g = new THREE.Group();
      const letters = [['I', '#f5f5f5'], ['♥', '#d62839'], ['H', '#1b2a4a'], ['a', '#2fa84f'], ['m', '#f5f5f5'], ['a', '#2fa84f']];
      // the whole word on one canvas so the letters sit side by side, then stacked layers give it thickness
      const mk = (shade) => canvasTex(1400, 400, (c, w, h) => { c.clearRect(0, 0, w, h); c.textBaseline = 'alphabetic'; c.font = 'bold 330px Georgia, serif';
        const ws = letters.map(([ch]) => c.measureText(ch).width + 30); let x = (w - ws.reduce((A, B) => A + B, 0)) / 2;
        letters.forEach(([ch, col], k) => { c.fillStyle = shade ? '#8d8d8d' : col; if (ch === '♥') { c.save(); c.font = '300px Georgia, serif'; } c.fillText(ch, x + 15, 340); if (ch === '♥') c.restore(); x += ws[k]; }); });
      const front = new THREE.MeshBasicMaterial({ map: mk(false), transparent: true, alphaTest: 0.5, side: THREE.DoubleSide }), side = new THREE.MeshBasicMaterial({ map: mk(true), transparent: true, alphaTest: 0.5, side: THREE.DoubleSide });
      // letters bent along an arc that opens towards the plaza (user: «مقوّس شوية كمان»)
      const BR = 11, bend = (geo, oz) => { const P = geo.attributes.position; for (let k = 0; k < P.count; k++) { const r = BR - (P.getZ(k) + oz), t = P.getX(k) / BR; P.setX(k, r * Math.sin(t)); P.setZ(k, BR - r * Math.cos(t)); } geo.computeVertexNormals(); return geo; };
      for (let l = 0; l < 7; l++) { const oz = -0.45 + l * 0.15, m = new THREE.Mesh(bend(new THREE.PlaneGeometry(16, 4.6, 40, 1), oz), l === 0 || l === 6 ? front : side); m.position.set(0, 2.55, 0); g.add(m); }
      g.add(new THREE.Mesh(bend(new THREE.BoxGeometry(15, 0.35, 1.6, 30, 1, 1), 0), L('#5b3f9e')));
      g.position.set(px, 0.2, pz); g.rotation.y = Math.atan2(nx, nz); g.scale.setScalar(1.8); scene.add(g);
      // as in the drone photos: letters stand on a red-earth bed facing a round two-step stone plaza
      { const bed = new THREE.Mesh(bend(new THREE.BoxGeometry(17.5, 0.12, 3.4, 30, 1, 1), 0), L('#a2513a')); bed.position.y = -0.1; g.add(bed); }
      flat(L('#5d6168'), px + nx * 12, pz + nz * 12, Math.atan2(nx, nz), 52, 54, 0.21); // dark cobbled promenade as in the photo
      { const cx = px + nx * 25, cz = pz + nz * 25;
        const disc = (r, h, col, y) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 40), L(col)); m.position.set(cx, y, cz); m.receiveShadow = true; scene.add(m); };
        disc(13, 0.3, '#cfc7b8', 0.25); disc(8.5, 0.6, '#d9cdb2', 0.4);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(8.5, 0.18, 4, 48), L('#9c9384')); ring.rotation.x = -Math.PI / 2; ring.position.set(cx, 0.72, cz); scene.add(ring);
        for (let k = 0; k < 9; k++) { const a = k / 9 * 6.283; const t = new THREE.Group(); t.add(cyl(0.18, 0.22, 3, M.wood, 5, 0, 0)); const cr = new THREE.Mesh(new THREE.ConeGeometry(1.9, 5.5, 7), L('#2f5a2c')); cr.position.y = 4.8; t.add(cr); t.position.set(cx + Math.cos(a) * 17, 0.2, cz + Math.sin(a) * 17); if (!inWater(t.position.x, t.position.z) && !roadNear(t.position.x, t.position.z, 2)) scene.add(shade(t)); }
      }
      places.push({ x: px, z: pz, ar: 'I ♥ Hama', k: 'spot' });
    }

    // restaurants and cafés (real OSM names on their shop fronts): tables with sunshades outside so you can spot them
    {
      const tblG = new THREE.CylinderGeometry(0.55, 0.55, 0.08, 10).translate(0, 0.75, 0), legG = new THREE.CylinderGeometry(0.06, 0.06, 0.75, 5).translate(0, 0.37, 0), poleG = new THREE.CylinderGeometry(0.05, 0.05, 2.4, 5).translate(0, 1.2, 0), shadeG = new THREE.ConeGeometry(1.35, 0.6, 8).translate(0, 2.5, 0), chairG = new THREE.BoxGeometry(0.45, 0.45, 0.45).translate(0, 0.22, 0);
      const mT = L('#f4f1ea'), mS1 = L('#c0392b'), mS2 = L('#f4b400'), mCh = L('#6b4a2c');
      let nf = 0;
      spots.forEach((sp, i) => {
        if (sp.k !== 'food' || !sp.real) return;
        const n = 2 + (i % 2);
        for (let k = 0; k < n; k++) {
          const off = (k - (n - 1) / 2) * 3.2, x = sp.x + sp.nx * 3.4 + sp.dx * off, z = sp.z + sp.nz * 3.4 + sp.dz * off;
          put(mT, tblG, x, 0, z); put(mT, legG, x, 0, z); put(mT, poleG, x, 0, z); put(k % 2 ? mS2 : mS1, shadeG, x, 0, z);
          put(mCh, chairG, x + 0.8, 0, z); put(mCh, chairG, x - 0.8, 0, z);
        }
        if (sp.n) places.push({ x: sp.x, z: sp.z, ar: sp.n, k: 'food' }); nf++;
      });
      CITY.nFood = nf;
    }

    // Hama airport (OSM aeroway runway / taxiways / apron, name «مطار حماه»): grey runway with markings, hangars and a tower; no aircraft or military detail
    if (EXT.air && EXT.air.runway.length) {
      const asph = L('#55595e'), taxiM = L('#6a6e72'), apronM = L('#7b7f83'), lineM = new THREE.MeshBasicMaterial({ color: '#f2f2f2' }), hang = L('#b9bec4'), tw = L('#e9e4d8');
      const strip = (pts, w, mat, y) => { for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 1) continue; const g = new THREE.PlaneGeometry(l + w * 0.3, w).rotateX(-PI / 2); put(mat, g, (a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2, -Math.atan2(b[1] - a[1], b[0] - a[0])); } };
      EXT.air.apron.forEach((p) => { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; p.forEach((q) => { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); z0 = Math.min(z0, q[1]); z1 = Math.max(z1, q[1]); }); flat(apronM, (x0 + x1) / 2, (z0 + z1) / 2, 0, x1 - x0, z1 - z0, 0.2); });
      EXT.air.taxi.forEach((p) => strip(p, 16, taxiM, 0.22));
      EXT.air.runway.forEach((p) => {
        strip(p, 45, asph, 0.25);
        for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l, rot = -Math.atan2(uz, ux);
          for (let t = 15; t < l - 15; t += 60) put(lineM, new THREE.PlaneGeometry(30, 1).rotateX(-PI / 2), a[0] + ux * t, 0.3, a[1] + uz * t, rot); }
      });
      // hangars + control tower near the apron (first apron or the runway's east end)
      const ap = EXT.air.apron[0] || EXT.air.runway[0], cx = ap.reduce((A, q) => A + q[0], 0) / ap.length, cz = ap.reduce((A, q) => A + q[1], 0) / ap.length;
      for (let k = 0; k < 3; k++) { const x = cx + 70 + k * 38, z = cz - 30; const hg = new THREE.CylinderGeometry(12, 12, 30, 12, 1, false, 0, PI).rotateZ(PI / 2).rotateY(PI / 2).translate(0, 0, 0); put(hang, hg, x, 0, z); boxCollider(x, z, 24, 30, 0, 12); }
      put(tw, new THREE.CylinderGeometry(2.2, 2.6, 22, 10).translate(0, 11, 0), cx + 40, 0, cz + 40); put(M.glass, new THREE.CylinderGeometry(4, 3.4, 4, 10).translate(0, 24, 0), cx + 40, 0, cz + 40); extraColliders.push({ x: cx + 40, z: cz + 40, r: 4.5, h: 27 });
      const c = signCell(EXT.airName || 'مطار حماة', '#ffffff', '#0d2a4a'); sign(c, cx + 70, cz - 30, 0, 0, 13.5, 15.2, 20, 1);
      places.push({ x: cx, z: cz, ar: EXT.airName || 'مطار حماة', k: 'airport' }); CITY.airport = [cx, cz];
    }
    // neighbourhood names (OSM place nodes) for the small «where are we» label
    CITY.hoods = (EXT.hood || []).map(([n, x, z]) => ({ n, x, z }));

    // the new Ain al-Lawza crossroads (user's drone photos, 2025): big signalised junction replacing the roundabout,
    // zebra crossings on all four arms, red-earth triangle islands with yellow flower rings, signal arms and tall lamps
    const junctionX = (cx, cz, rot, name, box) => {
      const asphalt = new THREE.MeshLambertMaterial({ color: '#3b3e43', polygonOffset: true, polygonOffsetFactor: -6 }), zebra = new THREE.MeshBasicMaterial({ color: '#e9e9e9', polygonOffset: true, polygonOffsetFactor: -8 });
      const earth = L('#a5532f'), kerbM = L('#d8d4cc'), flowerM = L('#e8b21c'), poleM = L('#9aa0a6'), sigM = L('#1c1c1c');
      const fl = (mat, u, v, w, d, y, r2) => { const p = at(cx, cz, rot, u, v); put(mat, new THREE.PlaneGeometry(w, d).rotateX(-PI / 2), p[0], y, p[1], rot + (r2 || 0)); };
      fl(asphalt, 0, 0, 60, 60, 0.36); [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([i, j]) => { fl(asphalt, i * 75, j * 75, i ? 90 : 44, j ? 90 : 44, 0.36); });
      // zebra crossings
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([i, j]) => { for (let t = -19; t <= 19; t += 2.2) { if (i) fl(zebra, i * 33, t, 6, 1.1, 0.4); else fl(zebra, t, j * 33, 1.1, 6, 0.4); } });
      // lane dashes on the arms
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([i, j]) => { for (let d = 40; d < 118; d += 7) for (const l of [-14, -7, 7, 14]) { if (i) fl(zebra, i * d, l, 3, 0.3, 0.4); else fl(zebra, l, j * d, 0.3, 3, 0.4); } fl(earth, i ? i * 78 : 0, j ? j * 78 : 0, i ? 80 : 2.4, j ? 80 : 2.4, 0.42); });
      // triangle islands at the four corners + flower rings
      [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([i, j]) => {
        const p = at(cx, cz, rot, i * 44, j * 44), tri = new THREE.CircleGeometry(16, 3).rotateX(-PI / 2); put(earth, tri, p[0], 0.45, p[1], rot + Math.atan2(-j, i) + PI / 2 + PI / 6);
        put(kerbM, new THREE.TorusGeometry(16.3, 0.3, 4, 3).rotateX(-PI / 2), p[0], 0.5, p[1], rot + Math.atan2(-j, i) + PI / 2 + PI / 6);
        put(flowerM, new THREE.TorusGeometry(2.2, 0.45, 5, 18).rotateX(-PI / 2), p[0], 0.6, p[1]);
        // signal pole with an arm over the road, and a tall double lamp
        const q = at(cx, cz, rot, i * 31, j * 31); put(poleM, new THREE.CylinderGeometry(0.25, 0.3, 7, 8).translate(0, 3.5, 0), q[0], 0, q[1]);
        const armA = rot + (i * j > 0 ? 0 : PI / 2); const ap = at(q[0], q[1], armA, -i * j * 0 + (i > 0 ? -6 : 6), 0); put(poleM, new THREE.BoxGeometry(12, 0.25, 0.25).translate(0, 6.8, 0), ap[0], 0, ap[1], armA);
        for (const k of [-3, -6, -9]) { const sp = at(q[0], q[1], armA, (i > 0 ? 1 : -1) * k, 0); put(sigM, new THREE.BoxGeometry(0.5, 1.4, 0.5).translate(0, 6, 0), sp[0], 0, sp[1], armA); }
        const lp = at(cx, cz, rot, i * 36, j * 24); put(poleM, new THREE.CylinderGeometry(0.18, 0.25, 13, 6).translate(0, 6.5, 0), lp[0], 0, lp[1]); put(new THREE.MeshBasicMaterial({ color: '#fff6d8' }), new THREE.BoxGeometry(3, 0.25, 0.6).translate(0, 13, 0), lp[0], 0, lp[1], rot);
        extraColliders.push({ x: q[0], z: q[1], r: 0.8, h: 7.5 });
      });
      // yellow box-junction grid (Bahra knot, user's drone photo)
      if (box) { const ym = new THREE.MeshBasicMaterial({ color: '#e8c21e', polygonOffset: true, polygonOffsetFactor: -9 });
        for (let t = -26; t <= 26; t += 4.4) { fl(ym, t, 0, 0.35, 60, 0.41, PI / 4); fl(ym, 0, t, 60, 0.35, 0.41, PI / 4); }
        [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([i, j]) => { fl(ym, i * 29, j * 29, i ? 0.4 : 58, j ? 0.4 : 58, 0.41); }); }
      places.push({ x: cx, z: cz, ar: name, k: 'junction' });
      if (box) return;
      // the yellow monument in the park on one corner
      const mp = at(cx, cz, rot, 62, -62); flat(L('#d9d2c4'), mp[0], mp[1], rot, 30, 24, 0.3); put(L('#f2b316'), new THREE.BoxGeometry(5, 14, 1.6).translate(0, 7, 0), mp[0], 0, mp[1], rot); put(L('#f4f2ee'), new THREE.BoxGeometry(6.4, 2, 2.4).translate(0, 1, 0), mp[0], 0, mp[1], rot);
      extraColliders.push({ x: mp[0], z: mp[1], r: 3.5, h: 15 });
    };
    junctionX(157, 1395, -25 * PI / 180, 'تقاطع عين اللوزة', false);
    // «دوار البحرة» became «عقدة البحرة» (user 2026-12-27): same kind of signalised crossroads, with the yellow box grid
    junctionX(-55, -1622, -12 * PI / 180, 'عقدة البحرة', true);


    // ---- «مضمار الخيل - نادي الفروسية» (OSM leisure=horse_riding node + the horse_racing stadium outline near Al-Sharia): sand oval, white rails, grandstand, stables, show-jumping ring, horses ----
    CITY.horses = [];
    const coats = ['#6b3e1f', '#3a2414', '#a0642f', '#f0ebe0', '#5a4a3a', '#2b2b2b', '#8a5a2b'], silks = ['#d63a2f', '#2a6f97', '#f2b316', '#19bfc4', '#7b3f8c', '#2e8b57'];
    const horse = (coat, silk) => { const g = new THREE.Group(), m = L(coat), dk = L('#2a1a10');
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.85, 2.2), m); body.position.y = 1.75; g.add(body);
      const neck = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.1, 0.5), m); neck.position.set(0, 2.35, 1.05); neck.rotation.x = 0.6; g.add(neck);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.38, 0.85), m); head.position.set(0, 2.75, 1.55); head.rotation.x = 0.35; g.add(head);
      const mane = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.0, 0.25), dk); mane.position.set(0, 2.45, 0.85); mane.rotation.x = 0.6; g.add(mane);
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.9, 0.18), dk); tail.position.set(0, 1.55, -1.2); tail.rotation.x = -0.35; g.add(tail);
      const legs = []; for (const [lx, lz] of [[-0.25, 0.85], [0.25, 0.85], [-0.25, -0.85], [0.25, -0.85]]) { const lg = new THREE.Group(); lg.position.set(lx, 1.4, lz); const l = new THREE.Mesh(new THREE.BoxGeometry(0.17, 1.4, 0.17).translate(0, -0.7, 0), m); lg.add(l); const hf = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.15, 0.22), dk); hf.position.y = -1.36; lg.add(hf); g.add(lg); legs.push(lg); }
      if (silk) { const j = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.6, 0.35), L(silk)); j.position.set(0, 2.45, 0.2); j.rotation.x = 0.5; g.add(j); const hm = new THREE.Mesh(new THREE.SphereGeometry(0.17, 8, 6), L(silk)); hm.position.set(0, 2.85, 0.42); g.add(hm); }
      g.scale.setScalar(1.25); scene.add(g); return { g, legs }; };
    { const hr = EXT.stadium.find((t) => t[1] === 'horse_racing' && t[4] > 200);
      if (hr) { let [, , x, z, w, d, rot] = hr; if (w < d) { [w, d] = [d, w]; rot += PI / 2; }
        const a = w / 2 * 0.9, b = d / 2 * 0.86, sand = L('#c0643a'), rail = L('#f4f4f0'), grass = L('#a8714c'); // red earth track + earth infield as in the user's photos
        const ring = (k0, k1, col, y) => { const m = new THREE.Mesh(new THREE.RingGeometry(k0, k1, 72), col); m.scale.set(a, b, 1); m.rotation.set(-PI / 2, 0, rot); m.position.set(x, y, z); m.receiveShadow = true; scene.add(m); };
        ring(0.84, 1, sand, 0.46); { const g = new THREE.Mesh(new THREE.CircleGeometry(0.84, 72), grass); g.scale.set(a, b, 1); g.rotation.set(-PI / 2, 0, rot); g.position.set(x, 0.45, z); scene.add(g); }
        for (const k of [0.845, 0.995]) { const N = 150; for (let i = 0; i < N; i++) { const t0 = i / N * PI * 2, t1 = (i + 1) / N * PI * 2, u0 = Math.cos(t0) * a * k, v0 = Math.sin(t0) * b * k, u1 = Math.cos(t1) * a * k, v1 = Math.sin(t1) * b * k;
          const p = at(x, z, rot, (u0 + u1) / 2, (v0 + v1) / 2), L2 = Math.hypot(u1 - u0, v1 - v0) + 0.1, an = rot - Math.atan2(v1 - v0, u1 - u0);
          put(rail, new THREE.BoxGeometry(L2, 0.14, 0.14).translate(0, 1.15, 0), p[0], 0, p[1], an); put(rail, new THREE.BoxGeometry(0.16, 1.2, 0.16).translate(0, 0.6, 0), p[0], 0, p[1], an); } }
        // grandstand with a roof on one long side + name
        bx(L('#e8e2d4'), x, z, rot, 0, -b - 9, 90, 3, 6); bx(L('#e8e2d4'), x, z, rot, 0, -b - 12, 90, 6, 5); bx(L('#e8e2d4'), x, z, rot, 0, -b - 15.5, 90, 9, 4);
        for (let i = -4; i <= 4; i++) bx(mDark, x, z, rot, i * 11, -b - 6.6, 0.4, 12, 0.4);
        bx(L('#2a6f97'), x, z, rot, 0, -b - 11, 94, 0.5, 13, 12);
        const cH = signCell('مضمار الخيل · نادي الفروسية', '#2a6f97', '#ffffff'); sign(cH, x, z, rot, 0, 14.2, -b - 4.3, 36, 1); sign(cH, x, z, rot, 0, 14.2, -b - 17.8, 36, -1); bx(L('#2a6f97'), x, z, rot, 0, -b - 11, 37, 9.4, 13.2, 12.4);
        boxCollider(...at(x, z, rot, 0, -b - 11), 92, 13, rot, 13);
        // stables (long low blocks with red roofs) behind the stand
        for (let k = 0; k < 3; k++) { const u = -70 + k * 55; bx(L('#efe6d4'), x, z, rot, u, -b - 36, 42, 4.5, 10); const rf = at(x, z, rot, u, -b - 36); put(L('#b5452f'), new THREE.CylinderGeometry(6.2, 6.2, 43, 3, 1).rotateZ(PI / 2).scale(1, 0.35, 1).translate(0, 4.5, 0), rf[0], 0, rf[1], rot);
          for (let j = -4; j <= 4; j++) bx(L('#6b4a2e'), x, z, rot, u + j * 4.4, -b - 30.9, 2, 3, 0.2); boxCollider(rf[0], rf[1], 42, 10, rot, 7); }
        // show-jumping ring inside the oval: sand square + colourful jumps
        flat(L('#c98a5a'), x, z, rot, 90, 60, 0.48); const jc = ['#d63a2f', '#ffffff', '#2a6f97', '#f2b316'];
        [[-30, -15, 0], [0, -18, 0.3], [28, -12, 0], [25, 16, PI / 2], [-5, 18, 0], [-32, 12, 0.4]].forEach(([u, v, r2], n) => { for (const e of [-2.2, 2.2]) bx(L('#ffffff'), x, z, rot + r2, u, v + e, 0.3, 1.8, 0.3); for (let h = 0; h < 3; h++) bx(L(jc[(n + h) % 4]), x, z, rot + r2, u, v, 0.18, 0.18, 4.6, 0.5 + h * 0.5); });
        // horses: 6 racing with jockeys around the track, 3 trotting in the jumping ring, 4 standing by the stables
        for (let i = 0; i < 6; i++) { const h = horse(coats[i], silks[i]); CITY.horses.push({ ...h, cx: x, cz: z, rot, A: a * (0.89 + (i % 3) * 0.025), B: b * (0.89 + (i % 3) * 0.025), t: i * 0.07 + (i % 2) * 0.03, w: 13.5 / ((a + b) / 2) * (1 + i * 0.015), gait: 9 }); }
        for (let i = 0; i < 3; i++) { const h = horse(coats[(i + 3) % 7], i === 1 ? '#2e8b57' : null); CITY.horses.push({ ...h, cx: x, cz: z, rot, A: 30 + i * 4, B: 18 + i * 3, t: i * 2, w: (i % 2 ? 1 : -1) * 0.12, gait: 5 }); }
        for (let i = 0; i < 4; i++) { const h = horse(coats[(i + 1) % 7], null); const p = at(x, z, rot, -80 + i * 9, -b - 26); h.g.position.set(p[0], 0.3, p[1]); h.g.rotation.y = rot + 0.4 * i; CITY.horses.push({ ...h, still: true }); }
        places.push({ x, z, ar: 'مضمار الخيل · نادي الفروسية 🐎', k: 'spot' });
      } }

    // ---- camel + horse for photos by the noria at Umm al-Hasan garden (user: always brought there, people take pictures next to them) ----
    if (LM.umm_hasan && LM.jisriya) { const l = LM.umm_hasan, j = LM.jisriya; let px = 0, pz = 0, ok = false;
      for (let k = 0; k <= 20 && !ok; k++) { const f = 0.35 + k * 0.03; px = l.x + (j.x - l.x) * f; pz = l.z + (j.z - l.z) * f; for (const o of [0, 12, -12, 24, -24]) { const qx = px + o * 0.7, qz = pz + o * 0.7; if (!inWater(qx, qz) && nearestRiver(qx, qz).dist > 26 && !hitTest(qx, 2, qz) && !roadNear(qx, qz, 3)) { px = qx; pz = qz; ok = true; break; } } }
      if (ok) { const cam = new THREE.Group(), cm = L('#c8a06a'), dk = L('#5a4030'), rr = new THREE.Group();
        cam.add(box(1.0, 1.1, 2.6, cm, 0, 2.0, 0)); { const h = new THREE.Mesh(new THREE.SphereGeometry(0.75, 10, 8), cm); h.scale.set(1, 1, 1.3); h.position.y = 3.1; cam.add(h); }
        const nk = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.8, 0.5), cm); nk.position.set(0, 3.0, 1.55); nk.rotation.x = 0.5; cam.add(nk);
        const hd = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.45, 0.9), cm); hd.position.set(0, 3.85, 2.1); cam.add(hd);
        for (const [x, z] of [[-0.35, 1.0], [0.35, 1.0], [-0.35, -1.0], [0.35, -1.0]]) cam.add(box(0.2, 2.0, 0.2, cm, x, 0, z));
        // decorated saddle cloth with tassels, like the photo-camels in Hama
        cam.add(box(1.25, 0.12, 1.6, L('#c0392b'), 0, 3.55, 0)); ['#f2b316', '#19bfc4', '#2e8b57', '#f2b316', '#7b3f8c'].forEach((c, i) => { cam.add(box(0.12, 0.5, 0.12, L(c), 0.62, 3.05, -0.7 + i * 0.35)); cam.add(box(0.12, 0.5, 0.12, L(c), -0.62, 3.05, -0.7 + i * 0.35)); });
        cam.scale.setScalar(1.3); cam.position.set(px, 0.2, pz); cam.rotation.y = Math.atan2(j.x - l.x, j.z - l.z) + PI / 2; scene.add(shade(cam));
        const hs = horse('#f0ebe0', null); const hp = at(px, pz, cam.rotation.y, 0, 5); hs.g.position.set(hp[0], 0.2, hp[1]); hs.g.rotation.y = cam.rotation.y + 0.3; hs.g.add(box(0.85, 0.1, 0.9, L('#c0392b'), 0, 2.2, 0)); CITY.horses.push({ ...hs, still: true });
        // owner holding the rope + a family taking a photo
        const ppl = (c, u, v, s2) => { const p = at(px, pz, cam.rotation.y, u, v); put(L(c), new THREE.CylinderGeometry(0.3 * s2, 0.26 * s2, 1.1 * s2, 7).translate(0, 1.15 * s2, 0), p[0], 0, p[1]); put(L('#3b3f45'), new THREE.CylinderGeometry(0.22 * s2, 0.22 * s2, 0.7 * s2, 6).translate(0, 0.35 * s2, 0), p[0], 0, p[1]); put(L('#c99a72'), new THREE.SphereGeometry(0.22 * s2, 8, 6).translate(0, 1.95 * s2, 0), p[0], 0, p[1]); };
        ppl('#e8e2d4', 2.2, 1.5, 1); ppl('#2a6f97', -6, 2, 1); ppl('#d63a2f', -6.8, 3.2, 0.7); ppl('#7b3f8c', -5.5, 3.6, 0.95);
        extraColliders.push({ x: px, z: pz, r: 3, h: 6 }); places.push({ x: px, z: pz, ar: 'الجمل والحصان · صورة تذكارية 📸', k: 'spot' }); } }

    // ---- Hama Municipality «مجلس مدينة حماة» (from the user's photo): long cream stone front with big arched windows on the left, steel-grid windows, a taller central block with arched top windows, fence along the street ----
    { const x = MUNI.x, z = MUNI.z, rot = 0, fv = 21;
      const fac = (kind) => canvasTex(256, 128, (c, w, h) => { c.fillStyle = '#e9dcc4'; c.fillRect(0, 0, w, h); c.fillStyle = '#d8c8ac'; for (let y = 0; y < h; y += 10) c.fillRect(0, y, w, 1);
        if (kind === 'arch') { c.fillStyle = '#2b2b2b'; for (const ax of [40, 150]) { c.fillRect(ax, 60, 60, 60); c.beginPath(); c.arc(ax + 30, 60, 30, Math.PI, 0); c.fill(); } c.fillStyle = '#3a3a3a'; for (const sx of [12, 115, 225]) c.fillRect(sx, 30, 14, 90); }
        if (kind === 'grid') { c.fillStyle = '#2b2b2b'; for (let i = 0; i < 3; i++) c.fillRect(10 + i * 82, 20, 72, 50); c.strokeStyle = '#e9dcc4'; c.lineWidth = 3; for (let i = 0; i < 3; i++) { for (let k = 1; k < 6; k++) { c.beginPath(); c.moveTo(10 + i * 82 + k * 12, 20); c.lineTo(10 + i * 82 + k * 12, 70); c.stroke(); } c.beginPath(); c.moveTo(10 + i * 82, 45); c.lineTo(82 + i * 82, 45); c.stroke(); } c.fillStyle = '#2b2b2b'; for (let i = 0; i < 6; i++) c.fillRect(12 + i * 42, 84, 28, 38); }
        if (kind === 'tower') { c.fillStyle = '#2b2b2b'; for (let i = 0; i < 3; i++) { const ax = 25 + i * 80; c.fillRect(ax, 22, 46, 22); c.beginPath(); c.arc(ax + 23, 22, 23, Math.PI, 0); c.fill(); for (let r = 0; r < 3; r++) c.fillRect(ax - 4, 56 + r * 24, 54, 9); } } }, false);
      const mA = new THREE.MeshLambertMaterial({ map: fac('arch') }), mG = new THREE.MeshLambertMaterial({ map: fac('grid') }), mT = new THREE.MeshLambertMaterial({ map: fac('tower') }), cr = L('#e9dcc4');
      bx(mA, x, z, rot, -34, fv - 8, 32, 10, 16); bx(mG, x, z, rot, 4, fv - 8, 44, 9, 16); bx(mT, x, z, rot, 6, fv - 14, 28, 24, 16); bx(mG, x, z, rot, 38, fv - 9, 20, 12, 18); bx(cr, x, z, rot, -6, -8, 80, 9, 34);
      bx(cr, x, z, rot, 6, fv - 14, 29, 0.7, 17, 24); bx(L('#888'), x, z, rot, 4, fv - 18, 0.3, 6, 0.3, 24); bx(L('#888'), x, z, rot, 9, fv - 16, 0.3, 4, 0.3, 24);
      const cM = signCell('مجلس مدينة حماة', '#e9dcc4', '#5a4a34'), cE = signCell('HAMA MUNICIPALITY', '#e9dcc4', '#5a4a34'); sign(cM, x, z, rot, -24, 7.2, fv + 0.05, 9, 1); sign(cE, x, z, rot, -24, 5.6, fv + 0.05, 6, 1);
      { const p = at(x, z, rot, -24, fv + 0.1); put(L('#2e7d32'), new THREE.CircleGeometry(0.75, 20), p[0], 8.9, p[1], rot); }
      bx(L('#c7a98a'), x, z, rot, 0, fv + 3, 96, 0.8, 0.5); for (let i = -24; i <= 24; i++) bx(mDark, x, z, rot, i * 2, fv + 3, 0.08, 2, 0.08, 0.8); bx(mDark, x, z, rot, 0, fv + 3, 96, 0.1, 0.1, 2.7);
      bx(L('#d9cfa8'), x, z, rot, 32, fv + 5, 22, 0.25, 4, 3.6); for (const e of [-10, 0, 10]) bx(mDark, x, z, rot, 32 + e, fv + 6.6, 0.15, 3.6, 0.15);
      boxCollider(...at(x, z, rot, -2, fv - 12), 96, 26, rot, 25); places.push({ x, z, ar: 'مجلس مدينة حماة', k: 'office' }); }

    // ---- Palace of Justice «القصر العدلي بحماة» (from the user's photos): stone block with three stacked ribbon-window bands in the middle, plain stone sides with the scales sign, fence with stone pillars, red-tiled gate kiosk, palms ----
    { let x = COURT.x, z = COURT.z, rot = 0, best = 1e9; D.r.forEach(([pts]) => { for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l2)), qx = a[0] + dx * t, qz = a[1] + dz * t, d = Math.hypot(x - qx, z - qz); if (d < best) { best = d; rot = Math.atan2(qx - x, qz - z); } } });
      // rot points from the building to the road: local +v faces the road
      const win = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#e6d7b8'; c.fillRect(0, 0, w, h); for (let r = 0; r < 3; r++) { const y = 18 + r * 80; c.fillStyle = '#cdb98f'; c.fillRect(0, y + 52, w, 8); c.fillStyle = '#5c6a72'; for (let k = 0; k < 8; k++) c.fillRect(12 + k * 30, y, 24, 46); c.fillStyle = '#c9b48a'; c.fillRect(0, y - 6, w, 5); } }, false);
      const st = L('#e6d7b8'), mW = new THREE.MeshLambertMaterial({ map: win });
      bx(mW, x, z, rot, 0, -2, 44, 20, 22); bx(mW, x, z, rot, -3, 9.4, 20, 16, 0.6, 2); bx(st, x, z, rot, 0, -2, 44.6, 0.7, 22.6, 20);
      for (let r = 0; r < 3; r++) bx(L('#d4c29c'), x, z, rot, -3, 10.3, 21, 0.35, 1.4, 2 + 5.3 * r + 4.6);
      const cJ = signCell('⚖ القصر العدلي', '#e6d7b8', '#4a3c28'); sign(cJ, x, z, rot, 14, 15.5, 9.05, 8, 1);
      for (let i = -11; i <= 11; i++) bx(i % 4 === 0 ? st : mDark, x, z, rot, i * 2.2, 15, i % 4 === 0 ? 0.8 : 0.08, i % 4 === 0 ? 2.6 : 2.2, i % 4 === 0 ? 0.8 : 0.08);
      bx(st, x, z, rot, 0, 15, 50, 0.7, 0.5); bx(L('#e6d7b8'), x, z, rot, 22, 14, 5, 3, 4); { const p = at(x, z, rot, 22, 14); put(L('#b5452f'), new THREE.ConeGeometry(4.2, 2, 4).rotateY(PI / 4).translate(0, 4, 0), p[0], 0, p[1], rot); }
      for (const [u, v] of [[-14, 12.5], [6, 12.5], [-24, 6]]) { const p = at(x, z, rot, u, v); put(L('#7a5a3a'), new THREE.CylinderGeometry(0.3, 0.45, 12, 6).translate(0, 6, 0), p[0], 0, p[1]); put(L('#3f7a2c'), new THREE.ConeGeometry(3.4, 2.2, 7).translate(0, 12.4, 0), p[0], 0, p[1]); }
      boxCollider(...at(x, z, rot, 0, -2), 44, 22, rot, 22); places.push({ x, z, ar: 'القصر العدلي', k: 'office' }); }

    // ---- street vendors with fruit & vegetable carts (very common in Hama) along the busy streets of the centre; no names (generic carts) ----
    if (LM.clock) { let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
      const wood = L('#8a5a32'), tyre = L('#222'), fr = ['#f39c12', '#d63a2f', '#5aa832', '#f2d43a', '#7b3f8c', '#e8572a', '#9bc53d'].map(L), umb = ['#d63a2f', '#2a6f97', '#f2b316', '#19bfc4', '#2e8b57'].map(L), shirt = ['#3a5f8a', '#7a3b2e', '#e8e2d4', '#4b6b3a'].map(L), skin = L('#c99a72');
      let n = 0;
      for (let tries = 0; tries < 4000 && n < 70; tries++) { const r = D.r[(rnd() * D.r.length) | 0], pts = r[0]; if (pts.length < 2) continue; const i = (rnd() * (pts.length - 1)) | 0, A2 = pts[i], B2 = pts[i + 1];
        const mx = (A2[0] + B2[0]) / 2, mz = (A2[1] + B2[1]) / 2; if (Math.hypot(mx - LM.clock.x, mz - LM.clock.z) > 1300) continue;
        const dx = B2[0] - A2[0], dz = B2[1] - A2[1], l = Math.hypot(dx, dz); if (l < 10) continue; const sgn = rnd() < 0.5 ? 1 : -1; let cx = 0, cz = 0, okc = false;
        for (const off of [7, 9, 11, 13, 15]) { const ox = -dz / l * off * sgn, oz = dx / l * off * sgn; cx = mx + ox; cz = mz + oz; if (!inWater(cx, cz) && !hitTest(cx, 2, cz) && !hitTest(cx + ox * 0.25, 2, cz + oz * 0.25) && !roadNear(cx, cz, 1)) { okc = true; break; } }
        if (!okc) continue;
        const ro = Math.atan2(dx, dz) + PI / 2; n++;
        bx(wood, cx, cz, ro, 0, 0, 1.5, 0.22, 2.6, 0.85); bx(wood, cx, cz, ro, 0.72, 0, 0.08, 0.3, 2.6, 1.05); bx(wood, cx, cz, ro, -0.72, 0, 0.08, 0.3, 2.6, 1.05);
        for (const e of [-0.85, 0.85]) { const p = at(cx, cz, ro, e, -0.3); put(tyre, new THREE.CylinderGeometry(0.45, 0.45, 0.14, 12).rotateZ(PI / 2).translate(0, 0.45, 0), p[0], 0, p[1], ro); }
        for (const e of [-0.6, 0.6]) bx(wood, cx, cz, ro, e, 1.75, 0.08, 0.08, 1.1, 0.9);
        for (let k = 0; k < 4; k++) { const p = at(cx, cz, ro, (k % 2 ? 0.35 : -0.35), -0.9 + (k >> 1) * 1.05); put(fr[(rnd() * fr.length) | 0], new THREE.SphereGeometry(0.42, 8, 5, 0, PI * 2, 0, PI / 2).scale(1, 0.6, 1.2), p[0], 1.07, p[1], ro); }
        if (rnd() < 0.7) { const p = at(cx, cz, ro, 0, -0.2); put(wood, new THREE.CylinderGeometry(0.04, 0.04, 2.2, 5).translate(0, 2, 0), p[0], 0, p[1]); put(umb[(rnd() * umb.length) | 0], new THREE.ConeGeometry(1.7, 0.6, 8).translate(0, 3.2, 0), p[0], 0, p[1]); }
        const vp = at(cx, cz, ro, 1.3, 0.6); put(shirt[(rnd() * 4) | 0], new THREE.CylinderGeometry(0.28, 0.24, 1.0, 7).translate(0, 1.1, 0), vp[0], 0, vp[1]); put(L('#3b3f45'), new THREE.CylinderGeometry(0.2, 0.2, 0.65, 6).translate(0, 0.33, 0), vp[0], 0, vp[1]); put(skin, new THREE.SphereGeometry(0.2, 8, 6).translate(0, 1.82, 0), vp[0], 0, vp[1]); }
      CITY.nCarts = n; CITY.cartTries = [0]; }

    flush(); flushSigns();
    document.fonts.load('900 40px Cairo').then(drawAtlases, drawAtlases); drawAtlases();
    CITY.nSchools = nSchools; CITY.nColleges = nColl;
  }
// green island inside the roundabout next to the Palace of Justice (user)
{ const g = new THREE.Group();
  const lawn = new THREE.Mesh(new THREE.CylinderGeometry(RB_MUNI.r, RB_MUNI.r, 0.6, 48), new THREE.MeshLambertMaterial({ map: grassTex })); lawn.position.y = 0.3; lawn.receiveShadow = true; g.add(lawn);
  const kerb = new THREE.Mesh(new THREE.TorusGeometry(RB_MUNI.r, 0.35, 6, 64), new THREE.MeshLambertMaterial({ color: '#e8e2d2' })); kerb.rotation.x = Math.PI / 2; kerb.position.y = 0.45; g.add(kerb);
  const bed = new THREE.Mesh(new THREE.CylinderGeometry(7, 7, 0.8, 32), new THREE.MeshLambertMaterial({ color: '#c0643a' })); bed.position.y = 0.4; g.add(bed);
  const bush = new THREE.MeshLambertMaterial({ color: '#4f8a3a' }), bg = new THREE.IcosahedronGeometry(1.8, 0);
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, m = new THREE.Mesh(bg, bush); m.position.set(Math.cos(a) * 16, 1.4, Math.sin(a) * 16); m.scale.y = 0.8; m.castShadow = true; g.add(m); }
  g.position.set(RB_MUNI.x, 0, RB_MUNI.z); scene.add(g); }
// ===== round 6 (user): football match in the stadiums, kids' playgrounds in parks, sidewalks, Governorate median =====
CITY.tick = CITY.tick || []; CITY.anim = CITY.anim || []; // CITY.anim: moving objects (never merged into static batches)
{ const PI = Math.PI, LM_ = (c) => new THREE.MeshLambertMaterial({ color: c });
  const near = (x, z, R) => Math.abs(x - S.pos.x) < R && Math.abs(z - S.pos.z) < R;

  // ---- football: Syria national team kit (red shirt, white shorts, red socks) vs a team in white, ball passed around ----
  const skinC = ['#e0b48a', '#c99a6e', '#b5835a', '#d8a77c'].map(LM_), hairM = LM_('#2a1d15');
  const kits = { syr: [LM_('#c8102e'), LM_('#f4f4f4'), LM_('#c8102e')], opp: [LM_('#f4f4f4'), LM_('#1f2f5a'), LM_('#f4f4f4')], gk1: [LM_('#2e8b57'), LM_('#1d1d1d'), LM_('#2e8b57')], gk2: [LM_('#f2b316'), LM_('#1d1d1d'), LM_('#f2b316')] };
  const torsoG = new THREE.BoxGeometry(0.62, 0.75, 0.34), legG = new THREE.BoxGeometry(0.22, 0.5, 0.24).translate(0, -0.25, 0), sockG = new THREE.BoxGeometry(0.2, 0.42, 0.22).translate(0, -0.71, 0), shoeG = new THREE.BoxGeometry(0.22, 0.12, 0.34).translate(0, -0.96, 0.05), armG = new THREE.BoxGeometry(0.16, 0.62, 0.18).translate(0, -0.3, 0), headG = new THREE.SphereGeometry(0.19, 10, 8), shoeM = LM_('#111');
  const player = (kit, i) => { const g = new THREE.Group(), [sh, pa, so] = kits[kit], sk = skinC[i % 4];
    const t = new THREE.Mesh(torsoG, sh); t.position.y = 1.35; g.add(t);
    const hd = new THREE.Mesh(headG, sk); hd.position.y = 1.93; g.add(hd); const hr = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 6, 0, PI * 2, 0, PI / 2), hairM); hr.position.y = 1.96; g.add(hr);
    const legs = []; for (const sx of [-0.15, 0.15]) { const l = new THREE.Group(); l.position.set(sx, 0.98, 0); l.add(new THREE.Mesh(legG, pa), new THREE.Mesh(sockG, so), new THREE.Mesh(shoeG, shoeM)); g.add(l); legs.push(l); }
    const arms = []; for (const sx of [-0.4, 0.4]) { const a = new THREE.Group(); a.position.set(sx, 1.68, 0); a.add(new THREE.Mesh(armG, sk)); g.add(a); arms.push(a); }
    g.scale.setScalar(1.5); scene.add(g); return { g, legs, arms }; };
  EXT.stadium.forEach((s) => {
    let [nm, sport, x, z, w, d, rot] = s; if (!nm || w < 120 || sport === 'horse_racing') return; if (w < d) { [w, d] = [d, w]; rot += PI / 2; }
    const a = w / 2 * 0.78, b = d / 2 * 0.74, HW = a * 0.68 - 2, HD = b * 0.6 - 2; // half pitch (inside the running track)
    const W = (u, v) => [x + Math.cos(rot) * u + Math.sin(rot) * v, z - Math.sin(rot) * u + Math.cos(rot) * v];
    // home spots in a 4-4-2 for each side (u along the pitch)
    const F = [[-0.95, 0], [-0.7, -0.6], [-0.7, -0.2], [-0.7, 0.2], [-0.7, 0.6], [-0.4, -0.65], [-0.4, -0.22], [-0.4, 0.22], [-0.4, 0.65], [-0.12, -0.3], [-0.12, 0.3]];
    const P = []; F.forEach(([u, v], i) => { P.push({ ...player(i ? 'syr' : 'gk1', i), hu: u * HW, hv: v * HD, side: 1 }); P.push({ ...player(i ? 'opp' : 'gk2', i + 3), hu: -u * HW, hv: -v * HD, side: -1 }); });
    P.forEach((p) => { p.u = p.hu; p.v = p.hv; p.ph = Math.random() * 6; });
    const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(0.33, 1), new THREE.MeshLambertMaterial({ color: '#ffffff' })); scene.add(ball); CITY.anim.push(ball); P.forEach((p) => CITY.anim.push(p.g));
    const B = { u: 0, v: 0, fu: 0, fv: 0, tu: 0, tv: 0, t: 1, dur: 1, owner: P[19] };
    const pass = () => { const o = B.owner, mates = P.filter((q) => q !== o && (Math.random() < 0.8 ? q.side === o.side : q.side !== o.side) && Math.hypot(q.u - o.u, q.v - o.v) < HW * 0.9);
      const q = mates.length ? mates[(Math.random() * mates.length) | 0] : P[(Math.random() * P.length) | 0];
      B.fu = B.u; B.fv = B.v; B.tu = q.u; B.tv = q.v; B.t = 0; B.dur = 0.6 + Math.hypot(q.u - B.u, q.v - B.v) / 22; B.owner = q; o.kick = 0.35; };
    pass();
    CITY.tick.push((dt, T) => {
      if (!near(x, z, 900)) return;
      B.t += dt / B.dur; if (B.t >= 1) { B.t = 1; B.u = B.tu; B.v = B.tv; B.hold = (B.hold || 0) + dt; if (B.hold > 0.5 + Math.random() * 0.8) { B.hold = 0; pass(); } }
      else { B.u = lerp(B.fu, B.tu, B.t); B.v = lerp(B.fv, B.tv, B.t); }
      const bp = W(B.u, B.v); ball.position.set(bp[0], 0.85 + (B.t < 1 ? Math.sin(B.t * PI) * Math.min(3, B.dur * 1.4) : 0), bp[1]); ball.rotation.x += dt * 8;
      P.forEach((p, i) => { // drift towards a spot between home and the ball; the receiver runs to the ball
        let gu = p.hu * 0.6 + B.u * 0.4, gv = p.hv * 0.6 + B.v * 0.4; if (p === B.owner) { gu = B.tu; gv = B.tv; } if (i < 2) { gu = p.hu; gv = clamp(B.v * 0.3, -6, 6); }
        const du = gu - p.u, dv = gv - p.v, L2 = Math.hypot(du, dv), sp = Math.min(L2, (p === B.owner ? 7 : 3.5) * dt); if (L2 > 0.05) { p.u += du / L2 * sp; p.v += dv / L2 * sp; }
        const run = Math.min(1, L2 / 2); p.ph += dt * (4 + run * 7);
        const wp = W(p.u, p.v); p.g.position.set(wp[0], 0.35 + Math.abs(Math.sin(p.ph)) * 0.08 * run, wp[1]);
        const fu = (L2 > 0.3 ? du : B.u - p.u), fv = (L2 > 0.3 ? dv : B.v - p.v); p.g.rotation.y = rot + Math.atan2(fu, fv);
        const sw = Math.sin(p.ph) * 0.7 * run; p.legs[0].rotation.x = sw; p.legs[1].rotation.x = -sw; p.arms[0].rotation.x = -sw * 0.8; p.arms[1].rotation.x = sw * 0.8;
        if (p.kick > 0) { p.kick -= dt; p.legs[1].rotation.x = -1.2; } });
    });
  });

  // ---- kids' playgrounds (swings, slide, seesaw) in some parks of the city ----
  const red = LM_('#d63a2f'), yel = LM_('#f2b316'), blu = LM_('#2a6fb7'), grn = LM_('#2e9b57'), steel = LM_('#9aa3ab'), mat = LM_('#c0643a'), sandM = LM_('#e3cf9a');
  const mk = (geo, m, x, y, z, ry, rx, rz) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx || 0, ry || 0, rz || 0); o.castShadow = true; return o; };
  const playground = (x, z, ro) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ro;
    const base = new THREE.Mesh(new THREE.BoxGeometry(22, 0.25, 15), mat); base.position.y = 0.2; base.receiveShadow = true; g.add(base);
    // swings: A-frames + top bar + 2 seats on chains
    const pole = new THREE.CylinderGeometry(0.12, 0.12, 4.4, 6);
    for (const sx of [-4, 4]) for (const sz of [-1, 1]) g.add(mk(pole, blu, -5 + sx * 0.75, 2.4, sz * 0.4, 0, -sz * 0.18, 0));
    g.add(mk(new THREE.CylinderGeometry(0.13, 0.13, 6.4, 6), yel, -5, 4.45, 0, 0, 0, PI / 2));
    const swings = []; for (const sx of [-1.4, 1.4]) { const sw = new THREE.Group(); sw.position.set(-5 + sx, 4.4, 0); const ch = new THREE.CylinderGeometry(0.03, 0.03, 3.2, 4);
      sw.add(mk(ch, steel, -0.35, -1.6, 0), mk(ch, steel, 0.35, -1.6, 0), mk(new THREE.BoxGeometry(0.9, 0.1, 0.45), red, 0, -3.2, 0)); g.add(sw); swings.push(sw); }
    // slide: platform + ladder + chute
    g.add(mk(new THREE.BoxGeometry(1.6, 0.2, 1.6), grn, 4, 2.3, -3), mk(new THREE.BoxGeometry(0.15, 2.4, 0.15), yel, 3.3, 1.2, -3.7), mk(new THREE.BoxGeometry(0.15, 2.4, 0.15), yel, 4.7, 1.2, -3.7), mk(new THREE.BoxGeometry(0.15, 2.4, 0.15), yel, 3.3, 1.2, -2.3), mk(new THREE.BoxGeometry(0.15, 2.4, 0.15), yel, 4.7, 1.2, -2.3));
    for (let k = 0; k < 5; k++) g.add(mk(new THREE.BoxGeometry(1.4, 0.08, 0.08), steel, 4, 0.45 + k * 0.45, -4.0 - k * 0.0));
    g.add(mk(new THREE.BoxGeometry(0.1, 2.6, 0.1), steel, 3.4, 1.3, -4.1), mk(new THREE.BoxGeometry(0.1, 2.6, 0.1), steel, 4.6, 1.3, -4.1));
    const chute = mk(new THREE.BoxGeometry(1.1, 0.12, 4.4), red, 4, 1.25, -0.25, 0, -0.5); g.add(chute);
    g.add(mk(new THREE.BoxGeometry(0.1, 0.35, 4.4), yel, 3.45, 1.45, -0.25, 0, -0.5), mk(new THREE.BoxGeometry(0.1, 0.35, 4.4), yel, 4.55, 1.45, -0.25, 0, -0.5));
    g.add(mk(new THREE.BoxGeometry(1.8, 0.3, 1.8), sandM, 4, 0.3, 1.9));
    // seesaw
    g.add(mk(new THREE.BoxGeometry(0.5, 0.7, 0.5), blu, 4, 0.6, 5)); const ss = mk(new THREE.BoxGeometry(0.4, 0.12, 5), yel, 4, 1.0, 5); g.add(ss);
    // roundabout (spinner) + bench
    const sp = mk(new THREE.CylinderGeometry(1.6, 1.6, 0.18, 16), red, -5, 0.55, 5); g.add(sp); sp.add(mk(new THREE.CylinderGeometry(0.06, 0.06, 1, 5), steel, 0, 0.5, 0));
    g.add(mk(new THREE.BoxGeometry(3, 0.1, 0.6), LM_('#8a5a32'), 0, 0.75, -6.6), mk(new THREE.BoxGeometry(3, 0.6, 0.1), LM_('#8a5a32'), 0, 1.1, -6.9));
    scene.add(g);
    CITY.anim.push(...swings, ss, sp); CITY.tick.push((dt, T) => { if (!near(x, z, 700)) return; swings.forEach((s, i) => (s.rotation.x = Math.sin(T * 1.9 + i * 1.7) * 0.6)); ss.rotation.x = Math.sin(T * 1.3) * 0.22; sp.rotation.y += dt * 1.2; });
  };
  const CK = LM.clock || { x: 200, z: 330 }; let nPG = 0;
  const area = (p) => { let s = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) s += (p[j][0] + p[i][0]) * (p[j][1] - p[i][1]); return Math.abs(s / 2); };
  D.g.map((p) => { let cx = 0, cz = 0; p.forEach((q) => { cx += q[0]; cz += q[1]; }); return { p, cx: cx / p.length, cz: cz / p.length, A: area(p) }; })
    .filter((o) => o.A > 1800 && o.A < 90000 && Math.hypot(o.cx - CK.x, o.cz - CK.z) < 2400 && !inCastle([o.cx, o.cz]))
    .sort((a, b) => Math.hypot(a.cx - CK.x, a.cz - CK.z) - Math.hypot(b.cx - CK.x, b.cz - CK.z))
    .forEach((o) => { if (nPG >= 14) return;
      for (const [du, dv] of [[0, 0], [12, 0], [-12, 0], [0, 12], [0, -12], [18, 18], [-18, -18]]) { const x = o.cx + du, z = o.cz + dv;
        const corners = [[-12, -8], [12, -8], [12, 8], [-12, 8], [0, 0]].map(([u, v]) => [x + u, z + v]);
        if (corners.some((q) => !pointInPoly(q[0], q[1], o.p) || inWater(q[0], q[1]) || hitTest(q[0], 2, q[1]) || groundH(q[0], q[1]) > 0.5)) continue;
        if (CLEAR.some((c) => Math.hypot(c[0] - x, c[1] - z) < c[2])) continue;
        playground(x, z, 0); nPG++; (CITY.pg = CITY.pg || []).push([x, z]); break; } });
  CITY.nPlaygrounds = nPG;

  // ---- sidewalks: raised paving strips with a kerb along both sides of the streets in the city ----
  { const RG = 24, rg = new Map(), key = (x, z) => Math.floor(x / RG) + ',' + Math.floor(z / RG);
    roads.forEach((r) => { for (let i = 1; i < r.p.length; i++) { const a = r.p[i - 1], b2 = r.p[i], n = Math.ceil(Math.hypot(b2[0] - a[0], b2[1] - a[1]) / 4); for (let k = 0; k <= n; k++) { const x = lerp(a[0], b2[0], k / n), z = lerp(a[1], b2[1], k / n), kk = key(x, z); if (!rg.has(kk)) rg.set(kk, []); rg.get(kk).push([x, z, RW[r.c] / 2]); } } });
    const onRoad = (x, z, m) => { const gx = Math.floor(x / RG), gz = Math.floor(z / RG); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const L2 = rg.get((gx + i) + ',' + (gz + j)); if (L2) for (const q of L2) if ((q[0] - x) ** 2 + (q[1] - z) ** 2 < (q[2] + m) ** 2) return true; } return false; };
    const pos = [], col = [], cTop = new THREE.Color('#bdb4a4'), cTop2 = new THREE.Color('#ab a294'.replace(' ', '')), cKerb = new THREE.Color('#f2ede2'), SW = 3.2, H = 0.42, PL = 5; // HD: wider, clearer sidewalks with alternating paving tones
    const quad = (A, Bq, C, Dq, c) => { pos.push(...A, ...Bq, ...C, ...A, ...C, ...Dq); for (let k = 0; k < 6; k++) col.push(c.r, c.g, c.b); };
    roads.forEach((r) => { const hw = RW[r.c] / 2;
      for (let i = 1; i < r.p.length; i++) { const a = r.p[i - 1], b2 = r.p[i], l = Math.hypot(b2[0] - a[0], b2[1] - a[1]); if (l < 2) continue;
        const dx = (b2[0] - a[0]) / l, dz = (b2[1] - a[1]) / l, nx = -dz, nz = dx, n = Math.max(1, Math.round(l / PL));
        for (let k = 0; k < n; k++) { const t0 = k / n * l, t1 = (k + 1) / n * l, tm = (t0 + t1) / 2, mx = a[0] + dx * tm, mz = a[1] + dz * tm;
          if (Math.hypot(mx - CK.x, mz - CK.z) > 3200) continue; // whole city now (HD streaming draws only the near part)
          for (const sd of [-1, 1]) { const o0 = hw + 0.05, o1 = hw + SW, om = (o0 + o1) / 2, cx = mx + nx * om * sd, cz = mz + nz * om * sd;
            if (onRoad(cx, cz, 0.3) || inWater(cx, cz) || groundH(cx, cz) > 0.3 || Math.hypot(cx - CK.x, cz - CK.z) < 30) continue;
            const P0 = (t, o) => [a[0] + dx * t + nx * o * sd, a[1] + dz * t + nz * o * sd];
            const i0 = P0(t0, o0), i1 = P0(t1, o0), e0 = P0(t0, o1), e1 = P0(t1, o1);
            quad([i0[0], H, i0[1]], [i1[0], H, i1[1]], [e1[0], H, e1[1]], [e0[0], H, e0[1]], k % 2 ? cTop2 : cTop);
            quad([i0[0], 0.1, i0[1]], [i1[0], 0.1, i1[1]], [i1[0], H, i1[1]], [i0[0], H, i0[1]], cKerb); } } } });
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.computeVertexNormals();
    const sw = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); sw.receiveShadow = true; sw.userData.sidewalk = true; scene.add(sw); CITY.sidewalkTris = pos.length / 9; }

  // ---- Governorate median towards the clock: kerbed strip, two round fountain pools, flower beds ----
  { const [ax, az] = GOVMED.a, [bx2, bz] = GOVMED.b, L2 = Math.hypot(bx2 - ax, bz - az), ro = Math.atan2(bx2 - ax, bz - az), cx = (ax + bx2) / 2, cz = (az + bz) / 2, g = new THREE.Group();
    g.position.set(cx, 0, cz); g.rotation.y = ro;
    const kerb = new THREE.Mesh(new THREE.BoxGeometry(GOVMED.w, 0.4, L2), LM_('#ece6d8')); kerb.position.y = 0.2; g.add(kerb);
    const lawn = new THREE.Mesh(new THREE.BoxGeometry(GOVMED.w - 0.6, 0.44, L2 - 0.6), new THREE.MeshLambertMaterial({ map: grassTex })); lawn.position.y = 0.22; lawn.receiveShadow = true; g.add(lawn);
    const stone = LM_('#e8e0cc'), water = new THREE.MeshStandardMaterial({ color: '#3d9bd1', roughness: 0.15, metalness: 0.2 }), jetM = new THREE.MeshLambertMaterial({ color: '#dff3ff', transparent: true, opacity: 0.75 });
    const jets = [];
    for (const v of [-L2 * 0.22, L2 * 0.22]) {
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 0.7, 28), stone); rim.position.set(0, 0.35, v); g.add(rim);
      const wt = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.3, 0.1, 28), water); wt.position.set(0, 0.68, v); g.add(wt);
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.5, 1.2, 10), stone); ped.position.set(0, 1, v); g.add(ped);
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 0.4, 0.35, 16), stone); bowl.position.set(0, 1.7, v); g.add(bowl);
      const jet = new THREE.Mesh(new THREE.ConeGeometry(0.35, 2.4, 8, 1, true), jetM); jet.position.set(0, 2.9, v); g.add(jet); jets.push(jet);
      for (let k = 0; k < 6; k++) { const a = k / 6 * PI * 2, j2 = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.12, 1.1, 5), jetM); j2.position.set(Math.cos(a) * 1.6, 1.1, v + Math.sin(a) * 1.6); j2.rotation.set(Math.sin(a) * -0.5, 0, Math.cos(a) * 0.5); g.add(j2); }
    }
    // flower beds (red, yellow, pink, white roses) along the strip and around the pools
    const fl = ['#d63a2f', '#f2b316', '#e86aa6', '#ffffff', '#ff7f2a', '#b03a8c'].map(LM_), fg = new THREE.IcosahedronGeometry(0.28, 0), leaf = LM_('#3f7f35'), bushG = new THREE.IcosahedronGeometry(0.55, 0);
    let sd = 11; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    for (let v = -L2 / 2 + 1.2; v < L2 / 2 - 1; v += 0.9) for (const u of [-2.1, -1.2, 1.2, 2.1]) { if (Math.abs(Math.abs(v) - L2 * 0.22) < 3.1 && Math.abs(u) < 3) continue;
      const b3 = new THREE.Mesh(bushG, leaf); b3.position.set(u, 0.6, v); b3.scale.y = 0.6; g.add(b3);
      for (let k = 0; k < 3; k++) { const f = new THREE.Mesh(fg, fl[(rnd() * fl.length) | 0]); f.position.set(u + (rnd() - 0.5) * 0.6, 0.85 + rnd() * 0.15, v + (rnd() - 0.5) * 0.6); g.add(f); } }
    scene.add(g);
    jets.forEach((j) => CITY.anim.push(j)); CITY.tick.push((dt, T) => { if (!near(cx, cz, 600)) return; jets.forEach((j, i) => { j.scale.y = 1 + Math.sin(T * 3 + i) * 0.12; }); });
  }
}

  // ---- 11. names of real places pop up when flying low past them (free flight) ----
  EXTRA.forEach((b) => places.push({ x: b.x, z: b.z, ar: b.n, k: 'bank' }));
  CITY.places = places; CITY.nSpots = spots.length; CITY.nLamps = NL; CITY.nMosq = MQ.length;
})();
