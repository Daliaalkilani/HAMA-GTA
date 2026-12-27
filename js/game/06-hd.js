// سماء حماة — part 6 of 9 (files run in order and share one scope)
'use strict';
// ---------- HD: high resolution + streaming the city by distance + the 12 realistic-graphics techniques (game-graphics-12) ----------
// Idea: everything near the plane is drawn in full detail and full resolution; far parts are dropped behind the haze
// (they are back the moment the plane gets closer), and the picture keeps its frame rate by itself (dynamic resolution).
const HD = (() => {
  const HDr = (() => { let s = 98765; return () => (s = (s * 16807) % 2147483647) / 2147483647; })(); // own random numbers: rand() must stay untouched
  const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tier = () => ({ lite: 0, low: 1, mid: 2, high: 3 })[Q.cur] || 0;
  // per quality: [see buildings up to, small details up to, roof clutter up to, shadow casters up to, fog]
  const RANGE = [[1500, 900, 520, 0, 0.00105], [2200, 1250, 750, 0, 0.0007], [2900, 1700, 1100, 520, 0.00054], [3700, 2300, 1500, 700, 0.00042]];

  // ===== 1) static batching: 5 000 small separate meshes (trees, kiosks, signs, palms ...) = 3 400 draw calls per frame.
  //          Merge the ones that never move, per material and per 400 m cell -> a few hundred draw calls, each cell streamable.
  const CELL = 400, items = [];
  const animRoots = new Set([plane, ...spinners, ...ducks.map((k) => k.d), ...jumpers.flatMap((j) => [j.jumper, j.splash]), ...(CITY.horses || []).map((h) => h.g), ...(CITY.anim || []), ...(CITY.dyn || []), ...vehMeshes]);
  function moving(o) { for (let q = o; q && q !== scene; q = q.parent) if (animRoots.has(q) || !q.visible) return true; return false; }
  const matKey = (m) => [m.type, m.color && m.color.getHexString(), m.map && m.map.uuid, m.emissive && m.emissive.getHexString(), m.emissiveMap && m.emissiveMap.uuid, m.roughness, m.metalness, m.vertexColors, m.side, m.polygonOffset, m.polygonOffsetFactor, m.polygonOffsetUnits, m.flatShading, m.alphaTest, m.envMapIntensity, m.emissiveIntensity, m.fog].join('|');
  function batch() {
    scene.updateMatrixWorld(true);
    const groups = new Map(), why = {}; const no = (k) => { why[k] = (why[k] || 0) + 1; };
    scene.traverse((o) => {
      if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || o === sky) return;
      if (Array.isArray(o.material)) return no('multi');
      const m = o.material, g = o.geometry, P = g && g.attributes.position;
      if (!P || P.count > 20000) return no('big'); if (m.isShaderMaterial) return no('shader'); if (m.transparent) return no('transp'); if (Object.prototype.hasOwnProperty.call(m, 'onBeforeCompile')) return no('obc'); if (g.morphAttributes.position) return no('morph');
      if (moving(o)) return no('moving');
      if (!g.boundingSphere) g.computeBoundingSphere();
      const c = g.boundingSphere.center.clone().applyMatrix4(o.matrixWorld);
      const k = Math.floor(c.x / CELL) + ',' + Math.floor(c.z / CELL) + '|' + matKey(m) + '|' + o.castShadow + o.receiveShadow + '|' + (o.renderOrder | 0);
      let G = groups.get(k); if (!G) groups.set(k, (G = { m, list: [], cs: o.castShadow, rs: o.receiveShadow, ro: o.renderOrder | 0 }));
      G.list.push(o);
    });
    let merged = 0, removed = 0;
    // noria wheels spin as a whole: merge each wheel's 150 little parts into a few meshes in the wheel's own space
    spinners.forEach((w) => { const by = new Map(); w.traverse((o) => { if (o.isMesh && !Array.isArray(o.material) && !o.material.transparent) { const k = matKey(o.material) + o.castShadow; if (!by.has(k)) by.set(k, []); by.get(k).push(o); } });
      const inv = w.matrixWorld.clone().invert();
      by.forEach((list) => { if (list.length < 2) return; const g = mergeGeo(list, list[0].material, inv); const m = new THREE.Mesh(g, list[0].material); m.castShadow = list[0].castShadow; m.receiveShadow = list[0].receiveShadow; w.add(m); list.forEach((o) => { o.parent.remove(o); removed++; }); merged++; }); });
    groups.forEach((G) => {
      if (G.list.length < 2) return no('single');
      const ng = mergeGeo(G.list, G.m, null);
      const mesh = new THREE.Mesh(ng, G.m); mesh.castShadow = G.cs; mesh.receiveShadow = G.rs; mesh.renderOrder = G.ro; mesh.userData.hdKind = 1; scene.add(mesh); merged++;
      G.list.forEach((o) => { o.parent.remove(o); removed++; });
    });
    return { merged, removed, why };
  }
  const _wm = new THREE.Matrix4();
  function mergeGeo(list, mat, inv) {
    const G = { list, m: mat };
    {
      const useUV = !!(G.m.map || G.m.normalMap || G.m.emissiveMap), useCol = !!G.m.vertexColors;
      let nv = 0, ni = 0; G.list.forEach((o) => { const g = o.geometry; nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; });
      const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = useUV ? new Float32Array(nv * 2) : null, col = useCol ? new Float32Array(nv * 3) : null;
      const idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
      const v = new THREE.Vector3(), nm = new THREE.Matrix3(); let vo = 0, io = 0;
      G.list.forEach((o) => {
        const g = o.geometry, P = g.attributes.position; if (!g.attributes.normal) g.computeVertexNormals();
        const W = inv ? _wm.multiplyMatrices(inv, o.matrixWorld) : o.matrixWorld;
        const N = g.attributes.normal, U = g.attributes.uv, C = g.attributes.color; nm.getNormalMatrix(W);
        for (let i = 0; i < P.count; i++) {
          v.fromBufferAttribute(P, i).applyMatrix4(W); pos[(vo + i) * 3] = v.x; pos[(vo + i) * 3 + 1] = v.y; pos[(vo + i) * 3 + 2] = v.z;
          v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); nor[(vo + i) * 3] = v.x; nor[(vo + i) * 3 + 1] = v.y; nor[(vo + i) * 3 + 2] = v.z;
          if (uv) { uv[(vo + i) * 2] = U ? U.getX(i) : 0; uv[(vo + i) * 2 + 1] = U ? U.getY(i) : 0; }
          if (col) { col[(vo + i) * 3] = C ? C.getX(i) : 1; col[(vo + i) * 3 + 1] = C ? C.getY(i) : 1; col[(vo + i) * 3 + 2] = C ? C.getZ(i) : 1; }
        }
        const flip = W.determinant() < 0, I = g.index, n = I ? I.count : P.count;
        for (let t = 0; t < n; t += 3) { const a = I ? I.getX(t) : t, b = I ? I.getX(t + 1) : t + 1, c = I ? I.getX(t + 2) : t + 2; idx[io++] = vo + a; idx[io++] = vo + (flip ? c : b); idx[io++] = vo + (flip ? b : c); }
        vo += P.count;
      });
      const ng = new THREE.BufferGeometry();
      ng.setAttribute('position', new THREE.BufferAttribute(pos, 3)); ng.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      if (uv) ng.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); if (col) ng.setAttribute('color', new THREE.BufferAttribute(col, 3));
      ng.setIndex(new THREE.BufferAttribute(idx, 1)); ng.computeBoundingSphere();
      return ng;
    }
  }

  // ===== 2) roof clutter (tanks, solar panels, lamps, domes, sidewalks ...) is instanced: cut it into 500 m chunks so each chunk streams
  function chunkInstances() {
    const list = []; scene.traverse((o) => { if (o.isInstancedMesh && o.parent === scene && o.count > 300 && !animRoots.has(o) && o.instanceMatrix.usage !== THREE.DynamicDrawUsage) list.push(o); });
    const m = new THREE.Matrix4(), p = new THREE.Vector3(), C = 1000; let made = 0;
    list.forEach((o) => {
      const b = new Map();
      for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); p.setFromMatrixPosition(m); const k = Math.floor(p.x / C) + ',' + Math.floor(p.z / C); let a = b.get(k); if (!a) b.set(k, (a = [])); a.push(i); }
      if (b.size < 2) { o.userData.hdKind = 2; return; }
      const col = new THREE.Color();
      b.forEach((ids) => {
        const n = new THREE.InstancedMesh(o.geometry, o.material, ids.length);
        ids.forEach((i, j) => { o.getMatrixAt(i, m); n.setMatrixAt(j, m); if (o.instanceColor) { o.getColorAt(i, col); n.setColorAt(j, col); } });
        n.castShadow = o.castShadow; n.receiveShadow = o.receiveShadow; n.renderOrder = o.renderOrder; n.userData = { ...o.userData, hdKind: 2 };
        n.computeBoundingSphere(); scene.add(n); made++;
      });
      scene.remove(o); o.dispose();
    });
    return made;
  }

  // ===== streaming table: every object straight under the scene with a known centre + radius
  function collect() {
    items.length = 0; const box = new THREE.Box3(), sph = new THREE.Sphere();
    scene.children.forEach((o) => {
      if (o === sky || o === plane || o.isLight || o.isCamera || animRoots.has(o) || o.isSprite || o.isPoints) return;
      if (o.isInstancedMesh) { if (!o.boundingSphere) o.computeBoundingSphere(); sph.copy(o.boundingSphere).applyMatrix4(o.matrixWorld); }
      else if (o.isMesh) { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); sph.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld); }
      else if (o.isGroup || o.isObject3D) { box.setFromObject(o); if (box.isEmpty()) return; box.getBoundingSphere(sph); }
      if (!isFinite(sph.radius) || sph.radius > 2500) return; // the ground, the river and other huge things always stay
      const big = o.isMesh && !o.isInstancedMesh && o.geometry.attributes.position.count > 20000; // building tiles
      const kind = o.isInstancedMesh ? 2 : big ? 0 : 1;
      items.push({ o, x: sph.center.x, z: sph.center.z, r: sph.radius, kind, cs: !!o.castShadow, vis: true });
    });
  }
  let sx = 1e9, sz = 1e9, stier = -1;
  function stream(force) {
    const c = S.state === 'fly' || S.state === 'crash' ? S.pos : camera.position, t = tier(), R = RANGE[t];
    if (!force && Math.abs(c.x - sx) < 40 && Math.abs(c.z - sz) < 40 && t === stier) return;
    sx = c.x; sz = c.z; stier = t;
    for (const it of items) {
      const d = Math.hypot(it.x - c.x, it.z - c.z) - it.r, vis = d < R[it.kind];
      if (vis !== it.vis) { it.vis = vis; it.o.visible = vis; }
      if (it.cs) it.o.castShadow = d < R[3];
    }
  }

  // ===== procedural normal map (2: surface detail): soft noise turned into a tangent-space normal texture
  function normalTex(size, octaves, strength) {
    const h = new Float32Array(size * size);
    for (let o = 0; o < octaves; o++) { const n = 4 << o, g = []; for (let i = 0; i < n * n; i++) g.push(HDr());
      for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const fx = x / size * n, fy = y / size * n, x0 = fx | 0, y0 = fy | 0, tx = fx - x0, ty = fy - y0, a = g[(y0 % n) * n + x0 % n], b = g[(y0 % n) * n + (x0 + 1) % n], c = g[((y0 + 1) % n) * n + x0 % n], d = g[((y0 + 1) % n) * n + (x0 + 1) % n];
        const sx2 = tx * tx * (3 - 2 * tx), sy2 = ty * ty * (3 - 2 * ty); h[y * size + x] += (a + (b - a) * sx2 + (c - a + (a - b + d - c) * sx2) * sy2) / (1 << o); } }
    const cv = document.createElement('canvas'); cv.width = cv.height = size; const g = cv.getContext('2d'), im = g.createImageData(size, size);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const H = (xx, yy) => h[((yy + size) % size) * size + (xx + size) % size];
      let nx = (H(x - 1, y) - H(x + 1, y)) * strength, ny = (H(x, y + 1) - H(x, y - 1)) * strength; const l = Math.hypot(nx, ny, 1); const i = (y * size + x) * 4;
      im.data[i] = (nx / l * 0.5 + 0.5) * 255; im.data[i + 1] = (ny / l * 0.5 + 0.5) * 255; im.data[i + 2] = (1 / l * 0.5 + 0.5) * 255; im.data[i + 3] = 255; }
    g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; return t;
  }


  // ===== realistic city surfaces (user 2026-12-27: «البيوت بدي ياها واقعية، الشوارع وكلشي»): the same atlases redrawn at 4x detail
  // facade atlas keeps its 8 x 8 layout (one window bay x one floor per cell), so every building keeps its look and size
  function redrawFacade() {
    const C = 128, cv = document.createElement('canvas'); cv.width = cv.height = C * 8; const g = cv.getContext('2d'), R = HDr;
    // limestone cladding: horizontal courses of cut blocks with thin joints, slight colour variation per block
    g.fillStyle = '#efe7d8'; g.fillRect(0, 0, C * 8, C * 8);
    for (let y = 0; y < C * 8; y += 10) { let x = -R() * 30; const off = (y / 10) % 2 ? 14 : 0; while (x < C * 8) { const bw = 22 + R() * 18, v = 225 + R() * 22 | 0;
      g.fillStyle = `rgb(${v},${v - 6 - (R() * 5 | 0)},${v - 18 - (R() * 8 | 0)})`; g.fillRect(x + off, y, bw - 1, 9); x += bw; } }
    g.fillStyle = 'rgba(120,105,85,.18)'; for (let y = 9; y < C * 8; y += 10) g.fillRect(0, y, C * 8, 1);
    for (let i = 0; i < 26000; i++) { g.fillStyle = R() < 0.5 ? 'rgba(90,75,60,.08)' : 'rgba(255,255,255,.10)'; g.fillRect(R() * C * 8, R() * C * 8, 1 + R() * 2, 1 + R() * 2); }
    const W = [];
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
      const x = c * C, y = r * C, k = R();
      // concrete floor band + dirt streaks running down from it
      g.fillStyle = 'rgba(205,196,180,1)'; g.fillRect(x, y + C - 9, C, 9); g.fillStyle = 'rgba(110,95,75,.25)'; g.fillRect(x, y + C - 2, C, 2);
      for (let s = 0; s < 3; s++) { const sx = x + R() * C, gr = g.createLinearGradient(0, y, 0, y + 40 + R() * 50); gr.addColorStop(0, 'rgba(90,80,65,.18)'); gr.addColorStop(1, 'rgba(90,80,65,0)'); g.fillStyle = gr; g.fillRect(sx, y, 2 + R() * 4, 90); }
      if (k < 0.12) { W[r * 8 + c] = [0, 0, 0, 0, 0, 1]; continue; } // blank wall
      const door = k > 0.94, ww = door ? 46 : 52 + R() * 26, wh = door ? 92 : 58 + R() * 12, wx = x + (C - ww) / 2, wy = door ? y + C - 9 - wh : y + 26;
      // stone surround + sill
      g.fillStyle = '#d9cfbd'; g.fillRect(wx - 7, wy - 7, ww + 14, wh + 14); g.fillStyle = '#c9bea9'; g.fillRect(wx - 9, wy + wh + 4, ww + 18, 5);
      // rolling-shutter box on top (أباجور) and the aluminium frame
      g.fillStyle = '#e9e6df'; g.fillRect(wx - 2, wy - 12, ww + 4, 10); g.fillStyle = '#b9b5ad'; g.fillRect(wx - 2, wy - 3, ww + 4, 2);
      g.fillStyle = '#f2f2ef'; g.fillRect(wx, wy, ww, wh);
      const lit = R() < 0.15, glass = g.createLinearGradient(0, wy, 0, wy + wh);
      glass.addColorStop(0, lit ? '#ffe2b0' : '#9fb8cc'); glass.addColorStop(0.5, lit ? '#f6c47e' : '#4d6578'); glass.addColorStop(1, lit ? '#e9a660' : '#2a3a48');
      g.fillStyle = glass; g.fillRect(wx + 3, wy + 3, ww - 6, wh - 6);
      g.fillStyle = '#f2f2ef'; g.fillRect(wx + ww / 2 - 1.5, wy, 3, wh); // two sashes
      // shutter: closed / half / open (closed ones are slats over the glass)
      const sk = R(), shut = sk < 0.3 ? 1 : sk < 0.62 ? 0.25 + R() * 0.5 : 0, sc = ['#e8e4da', '#d2cdc2', '#8e6a4a', '#7d8b93'][(R() * 4) | 0];
      if (shut > 0) { const hh = (wh - 4) * shut; g.fillStyle = sc; g.fillRect(wx + 2, wy + 2, ww - 4, hh); g.fillStyle = 'rgba(0,0,0,.16)'; for (let s = wy + 4; s < wy + 2 + hh; s += 4) g.fillRect(wx + 2, s, ww - 4, 1); }
      // iron security grille (common on low floors)
      const grille = R() < 0.3 && !door; if (grille) { g.strokeStyle = 'rgba(40,40,42,.9)'; g.lineWidth = 2; for (let s = wx + 6; s < wx + ww - 2; s += 8) { g.beginPath(); g.moveTo(s, wy + 1); g.lineTo(s, wy + wh - 1); g.stroke(); } g.beginPath(); g.moveTo(wx, wy + wh / 2); g.lineTo(wx + ww, wy + wh / 2); g.stroke(); }
      // balcony slab + railing in front of some windows
      const bal = !door && R() < 0.32; if (bal) { g.fillStyle = '#e0d8c8'; g.fillRect(x + 4, wy + wh + 6, C - 8, 7); g.fillStyle = 'rgba(70,60,50,.25)'; g.fillRect(x + 4, wy + wh + 13, C - 8, 3);
        g.fillStyle = R() < 0.5 ? 'rgba(60,62,66,.92)' : 'rgba(235,235,230,.95)'; g.fillRect(x + 4, wy + wh - 18, C - 8, 3); for (let s = x + 6; s < x + C - 4; s += 6) g.fillRect(s, wy + wh - 18, 2, 24);
        if (R() < 0.35) { const cl = ['#c0392b', '#2e86c1', '#f4d03f', '#f5f5f5', '#27ae60']; for (let s = 0; s < 4; s++) { g.fillStyle = cl[(R() * cl.length) | 0]; g.fillRect(x + 14 + s * 22, wy + wh - 16, 14, 12 + R() * 8); } } } // laundry
      // split air-conditioner + its pipe
      if (!door && R() < 0.38) { const ax = R() < 0.5 ? wx - 30 : wx + ww + 4, ay = wy + wh - 22; g.fillStyle = '#f4f4f2'; g.fillRect(ax, ay, 26, 20); g.fillStyle = '#9a9a9a'; g.fillRect(ax + 3, ay + 4, 20, 1.5); g.fillRect(ax + 3, ay + 8, 20, 1.5); g.fillRect(ax + 3, ay + 12, 20, 1.5); g.fillStyle = 'rgba(80,80,80,.6)'; g.fillRect(ax + 12, ay + 20, 1.5, 18); }
      if (!door && R() < 0.06) { g.fillStyle = '#e8e8e8'; g.beginPath(); g.ellipse(x + C - 18, y + 20, 10, 12, -0.4, 0, 7); g.fill(); g.fillStyle = '#999'; g.fillRect(x + C - 19, y + 20, 2, 12); } // satellite dish
      const gx0 = wx + 3, gy0 = wy + 3 + (shut > 0 ? (wh - 4) * shut : 0), gx1 = wx + ww - 3, gy1 = wy + wh - 3;
      W[r * 8 + c] = shut >= 1 || gy1 - gy0 < 8 ? [0, 0, 0, 0, 0, 1] : [(gx0 - x) / C, 1 - (gy1 - y) / C, (gx1 - x) / C, 1 - (gy0 - y) / C, lit ? 1 : 0, grille ? 1 : 0];
      if (grille) W[r * 8 + c][5] = 0; // grilles are drawn in front, the room behind still shows
    }
    for (let i = 0; i < 64; i++) WIN[i] = W[i];
    facadeTex.image = cv; facadeTex.needsUpdate = true; facadeTex.anisotropy = 8;
    return cv;
  }
  function redrawAsphalt() {
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 1024; const g = cv.getContext('2d'), R = HDr, w = 256, h = 1024;
    g.fillStyle = '#47474a'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 60000; i++) { const v = 50 + R() * 40 | 0; g.fillStyle = `rgba(${v},${v},${v + 2},${0.25 + R() * 0.4})`; g.fillRect(R() * w, R() * h, 1 + R() * 2, 1 + R() * 2); }
    for (let i = 0; i < 7; i++) { g.fillStyle = `rgba(${R() < 0.5 ? '35,35,37' : '90,90,92'},.5)`; g.fillRect(20 + R() * (w - 90), R() * h, 30 + R() * 60, 30 + R() * 90); } // patches
    for (let i = 0; i < 10; i++) { const x = R() * w, y = R() * h, rg = g.createRadialGradient(x, y, 0, x, y, 10 + R() * 16); rg.addColorStop(0, 'rgba(20,20,22,.45)'); rg.addColorStop(1, 'rgba(20,20,22,0)'); g.fillStyle = rg; g.fillRect(x - 30, y - 30, 60, 60); } // oil
    g.strokeStyle = 'rgba(25,25,27,.75)'; g.lineWidth = 1.2; for (let i = 0; i < 14; i++) { let x = R() * w, y = R() * h; g.beginPath(); g.moveTo(x, y); for (let s = 0; s < 8; s++) { x += (R() - 0.5) * 22; y += R() * 14; g.lineTo(x, y); } g.stroke(); } // cracks
    g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(0, 0, 10, h); g.fillRect(w - 10, 0, 10, h); // gutters
    const paint = (x, y, ww, hh) => { g.fillStyle = 'rgba(232,226,200,.9)'; g.fillRect(x, y, ww, hh); g.fillStyle = 'rgba(70,70,72,.5)'; for (let i = 0; i < ww * hh / 6; i++) g.fillRect(x + R() * ww, y + R() * hh, 1.5, 1.5); }; // worn paint
    paint(5, 0, 6, h); paint(w - 11, 0, 6, h);
    for (let y = 0; y < h; y += 256) paint(w / 2 - 5, y, 10, 136);
    asphaltTex.image = cv; asphaltTex.needsUpdate = true; asphaltTex.anisotropy = 8;
  }
  function redrawRoof() {
    const cv = document.createElement('canvas'); cv.width = cv.height = 512; const g = cv.getContext('2d'), R = HDr;
    g.fillStyle = '#cfc6b6'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 40000; i++) { const v = 170 + R() * 60 | 0; g.fillStyle = `rgba(${v},${v - 6},${v - 16},.35)`; g.fillRect(R() * 512, R() * 512, 1 + R() * 2, 1 + R() * 2); }
    for (let i = 0; i < 9; i++) { const x = R() * 512, y = R() * 512, rr = 30 + R() * 70, rg = g.createRadialGradient(x, y, 0, x, y, rr); rg.addColorStop(0, 'rgba(110,100,85,.28)'); rg.addColorStop(1, 'rgba(110,100,85,0)'); g.fillStyle = rg; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); } // water stains
    g.fillStyle = 'rgba(60,60,62,.55)'; for (let i = 0; i < 3; i++) g.fillRect(R() * 400, R() * 400, 40 + R() * 80, 30 + R() * 60); // tar patches
    g.strokeStyle = 'rgba(120,110,95,.35)'; g.lineWidth = 1; for (let y = 0; y < 512; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); g.beginPath(); g.moveTo(y, 0); g.lineTo(y, 512); g.stroke(); } // screed joints
    roofTex.image = cv; roofTex.needsUpdate = true;
  }
  function redrawGround() {
    const cv = document.createElement('canvas'); cv.width = cv.height = 512; const g = cv.getContext('2d'), R = HDr;
    g.fillStyle = '#c9b38f'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 14; i++) { const x = R() * 512, y = R() * 512, rr = 40 + R() * 110, rg = g.createRadialGradient(x, y, 0, x, y, rr); rg.addColorStop(0, R() < 0.5 ? 'rgba(175,150,112,.25)' : 'rgba(215,198,165,.25)'); rg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = rg; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
    for (let i = 0; i < 70000; i++) { const t = R(); g.fillStyle = t < 0.4 ? 'rgba(160,135,100,.28)' : t < 0.8 ? 'rgba(222,207,178,.28)' : 'rgba(120,104,78,.35)'; g.fillRect(R() * 512, R() * 512, 1 + R() * 2.5, 1 + R() * 2.5); }
    for (let i = 0; i < 260; i++) { const x = R() * 512, y = R() * 512; g.strokeStyle = R() < 0.6 ? 'rgba(140,140,80,.55)' : 'rgba(170,150,90,.55)'; g.lineWidth = 1; for (let s = 0; s < 5; s++) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 6, y - 3 - R() * 5); g.stroke(); } } // dry grass tufts
    for (let i = 0; i < 500; i++) { const v = 120 + R() * 90 | 0; g.fillStyle = `rgb(${v},${v - 10},${v - 25})`; g.beginPath(); g.arc(R() * 512, R() * 512, 0.8 + R() * 1.6, 0, 7); g.fill(); } // pebbles
    groundTex.image = cv; groundTex.needsUpdate = true; groundTex.repeat.set(140, 140);
  }
  // normal map straight from a drawn atlas (stone joints, frames and sills get real relief)
  function normalFrom(cv, strength) {
    const w = cv.width, h = cv.height, src = cv.getContext('2d').getImageData(0, 0, w, h).data, L = new Float32Array(w * h);
    for (let i = 0; i < w * h; i++) L[i] = (src[i * 4] * 0.3 + src[i * 4 + 1] * 0.59 + src[i * 4 + 2] * 0.11) / 255;
    const out = document.createElement('canvas'); out.width = w; out.height = h; const og = out.getContext('2d'), im = og.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const H = (xx, yy) => L[((yy + h) % h) * w + (xx + w) % w];
      const nx = (H(x - 1, y) - H(x + 1, y)) * strength, ny = (H(x, y + 1) - H(x, y - 1)) * strength, l = Math.hypot(nx, ny, 1), i = (y * w + x) * 4;
      im.data[i] = (nx / l * 0.5 + 0.5) * 255; im.data[i + 1] = (ny / l * 0.5 + 0.5) * 255; im.data[i + 2] = (1 / l * 0.5 + 0.5) * 255; im.data[i + 3] = 255; }
    og.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(out); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; return t;
  }
  const FACADE_CV = redrawFacade(); redrawAsphalt(); redrawRoof(); redrawGround();

  // ===== 3) fake interiors behind the windows of the city facade (interior mapping, no extra geometry)
  const winU = []; for (let i = 0; i < 64; i++) { const w = WIN[i] || [0, 0, 0, 0, 0, 1]; winU.push(new THREE.Vector4(w[0], w[1], w[2], w[3])); }
  const winF = []; for (let i = 0; i < 64; i++) { const w = WIN[i] || [0, 0, 0, 0, 0, 1]; winF.push(w[5] ? -1 : w[4]); }
  const UNI = { uNight: { value: 0 }, uInt: { value: 1 }, uWin: { value: winU }, uWinF: { value: winF }, uTime: { value: 0 } };
  function interiorMat(mat) {
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, UNI);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <project_vertex>', '#include <project_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vWP; uniform float uNight; uniform float uInt; uniform vec4 uWin[64]; uniform float uWinF[64];
float hh(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,37.719))) * 43758.5453); }`).replace('#include <map_fragment>', `#include <map_fragment>
  diffuseColor.rgb *= mix(0.5, 1.0, smoothstep(0.0, 2.8, vWP.y));                       // ambient occlusion where the wall meets the street
  diffuseColor.rgb *= 1.0 - 0.10 * smoothstep(6.0, 0.0, vWP.y) * (1.0 - smoothstep(0.0, 0.5, fract(vWP.x * 0.37 + vWP.z * 0.29)));`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{ float fdist = length(vViewPosition);
  if (uInt > 0.5 && fdist < 520.0 + uNight * 150.0 && abs(normal.y) < 0.4) {
    vec2 a = fract(vMapUv) * 8.0; vec2 cell = floor(a); vec2 lc = fract(a); int ci = int((7.0 - cell.y) * 8.0 + cell.x);
    vec4 w = uWin[ci]; float f = uWinF[ci];
    if (f > -0.5 && lc.x > w.x && lc.x < w.z && lc.y > w.y && lc.y < w.w) {
      // tangent frame from screen derivatives (works on the merged city mesh, any wall direction)
      vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition); vec2 s0 = dFdx(vMapUv), s1 = dFdy(vMapUv);
      vec3 N = normalize(normal), q1p = cross(q1, N), q0p = cross(N, q0);
      vec3 T = q1p * s0.x + q0p * s1.x, B = q1p * s0.y + q0p * s1.y; float det = max(dot(T, T), dot(B, B)); float sc = det == 0.0 ? 0.0 : inversesqrt(det); T *= sc; B *= sc;
      vec3 r = -normalize(vViewPosition); vec3 rd = vec3(dot(r, T), dot(r, B), dot(r, N)); rd.z = min(rd.z, -0.05);
      vec2 wl = (lc - w.xy) / (w.zw - w.xy);           // 0..1 inside the window
      vec3 p = vec3(wl.x * 1.6, wl.y * 1.4, 0.0);       // room 1.6 x 1.4 window-units, 2.2 deep
      vec3 tt = vec3((rd.x > 0.0 ? 1.6 - p.x : -p.x) / rd.x, (rd.y > 0.0 ? 1.4 - p.y : -p.y) / rd.y, -2.2 / rd.z);
      float t = min(min(tt.x, tt.y), tt.z); vec3 hp = p + rd * t;
      float id = hh(floor(vWP / vec3(3.0, 3.3, 3.0)) + cell.xyy);
      vec3 wallC = mix(vec3(.80,.70,.58), vec3(.62,.72,.78), step(0.6, id)); vec3 c;
      if (t == tt.z) { c = wallC * 0.9; if (id > 0.35 && abs(hp.x - 0.8) < 0.35 && abs(hp.y - 0.85) < 0.22) c = mix(vec3(.25,.35,.45), vec3(.7,.5,.3), fract(id * 7.0)); }
      else if (t == tt.x) c = wallC * 0.7;
      else if (rd.y < 0.0) c = vec3(.42,.30,.22) * (0.7 + 0.3 * step(0.5, fract(hp.z * 2.0)));
      else c = vec3(.92,.9,.86);
      c *= 0.55 + 0.45 * smoothstep(-2.2, 0.0, hp.z);   // deeper = darker
      bool lit = f > 0.5 || id > 0.86 - uNight * 0.48;
      if (id > 0.7 && id < 0.8 && t == tt.z && hp.x > 0.55 && hp.x < 1.0 && hp.y < 0.95) c *= 0.15;  // someone standing in the room
      float cur = step(0.45, fract(id * 13.0)) * (smoothstep(0.78, 0.86, abs(wl.x - 0.5) * 2.0));
      c = mix(c, vec3(.85,.78,.62), cur * 0.9);           // curtains at the sides
      vec3 room = c * (lit ? vec3(1.35,1.05,.7) * (1.0 + uNight * 1.6) : vec3(.28,.3,.34) * (1.0 - uNight * 0.75));
      float k = (1.0 - smoothstep(320.0 + uNight * 150.0, 520.0 + uNight * 150.0, fdist));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.015), k);
      roughnessFactor = mix(roughnessFactor, 0.08, k);
      totalEmissiveRadiance += room * k;
    }
  } }`);
    };
    mat.customProgramCacheKey = () => 'hd-interior';
    mat.needsUpdate = true;
  }

  // ===== 7) planar reflections on the Orontes (half-quarter resolution, every 2nd frame) + Fresnel on top of the sky reflection
  const REF = { rt: null, on: false, mat: new THREE.Matrix4(), cam: new THREE.PerspectiveCamera(), str: { value: 0 }, tex: { value: null }, frame: 0 };
  function waterShader() {
    waterMat.onBeforeCompile = (sh) => {
      sh.uniforms.tRefl = REF.tex; sh.uniforms.uRefl = REF.str; sh.uniforms.uTexM = { value: REF.mat }; sh.uniforms.uTime = UNI.uTime; sh.uniforms.uNor = { value: norU }; sh.uniforms.uSunW = { value: SUN_DIR };
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWW; attribute vec2 aFlow; varying vec2 vFlow;').replace('#include <project_vertex>', '#include <project_vertex>\nvWW = (modelMatrix * vec4(transformed, 1.0)).xyz; vFlow = aFlow;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vWW; varying vec2 vFlow; uniform vec3 uSunW; uniform sampler2D tRefl; uniform float uRefl; uniform mat4 uTexM; uniform float uTime; uniform vec3 uNor[12];\n float wH(vec2 p, vec2 f, float t){ vec2 g = vec2(-f.y, f.x); float a = dot(p, f), c = dot(p, g); return sin(a * 0.35 - t * 1.7 + 2.0 * sin(c * 0.21)) * 0.5 + sin(a * 0.9 + c * 0.6 - t * 2.9) * 0.25 + sin(a * 2.3 - c * 1.4 - t * 4.3) * 0.12 + sin(a * 5.1 + c * 2.7 - t * 6.5) * 0.02; }\n float wFoam(vec2 p){ float m = 0.0; for (int i = 0; i < 12; i++) { vec3 n = uNor[i]; float d = length(p - n.xy); m = max(m, 1.0 - smoothstep(n.z * 0.2, n.z * 1.2, d)); } return m; }`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          { vec2 f = length(vFlow) > 0.1 ? normalize(vFlow) : vec2(-1.0, 0.0); vec2 p = vWW.xz; float e = 0.6, h0 = wH(p, f, uTime);
            vec2 gr = vec2(wH(p + vec2(e, 0.0), f, uTime) - h0, wH(p + vec2(0.0, e), f, uTime) - h0) / e;
            normal = normalize(normal + (viewMatrix * vec4(-gr.x * 0.09, 0.0, -gr.y * 0.09, 0.0)).xyz); }`)
        .replace('#include <opaque_fragment>', `
          if (uRefl > 0.0) { vec4 rc = uTexM * vec4(vWW, 1.0); vec2 ruv = rc.xy / rc.w + normal.xz * 0.025;
            vec3 rf = texture2D(tRefl, ruv).rgb; float fr = 0.18 + 0.82 * pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 4.0);
            outgoingLight = mix(outgoingLight, rf * vec3(.58,.72,.70), fr * uRefl * 0.85); }
          { vec2 f = length(vFlow) > 0.1 ? normalize(vFlow) : vec2(-1.0, 0.0); vec2 g = vec2(-f.y, f.x); float a = dot(vWW.xz, f), c = dot(vWW.xz, g);
            float st = smoothstep(0.82, 1.0, sin(a * 0.25 - uTime * 2.2 + sin(c * 0.7) * 2.0) * sin(c * 1.9 + a * 0.05)) * 0.05;  // drifting foam streaks
            float fm = wFoam(vWW.xz); float ch = sin(a * 1.7 - uTime * 5.0 + sin(c * 2.3)) * 0.5 + 0.5;          // white churned water at the norias
            outgoingLight += vec3(0.85, 0.92, 0.95) * (st + fm * (0.2 + 0.3 * ch)); }
          { vec3 V = normalize(vViewPosition), L = normalize((viewMatrix * vec4(uSunW, 0.0)).xyz);
            float fr = pow(1.0 - clamp(dot(V, normal), 0.0, 1.0), 5.0);                                   // Fresnel: grazing water shows the sky
            if (uRefl <= 0.0) outgoingLight = mix(outgoingLight, vec3(0.62, 0.76, 0.86), fr * 0.55);
            float sp = pow(max(dot(reflect(-L, normal), V), 0.0), 220.0);                                  // sun glitter on the ripples
            float gl = step(0.55, fract(sin(dot(floor(vWW.xz * 1.5), vec2(12.9898, 78.233))) * 43758.5 + uTime * 0.7));
            outgoingLight += vec3(1.0, 0.92, 0.75) * sp * (1.2 + 3.0 * gl); }
          #include <opaque_fragment>`);
    };
    waterMat.customProgramCacheKey = () => 'hd-water'; waterMat.needsUpdate = true;
  }
  const waterMeshes = []; scene.traverse((o) => { if (o.isMesh && o.material === waterMat) waterMeshes.push(o); });
  const WY = 0.1, _n = new THREE.Vector3(0, 1, 0), _p = new THREE.Plane(), _c4 = new THREE.Vector4(), _q4 = new THREE.Vector4(), _rm = new THREE.Matrix4(), _la = new THREE.Vector3(), _tg = new THREE.Vector3(), _vw = new THREE.Vector3(), _rp = new THREE.Vector3(0, WY, 0);
  function renderReflection() {
    const cam = camera, vc = REF.cam;
    if (cam.position.y < WY + 1) return false;
    if ((REF.frame++ & 15) === 0) REF.near = nearestRiver(cam.position.x, cam.position.z).dist < 700 + cam.position.y; if (!REF.near) return false;
    _vw.set(cam.position.x, 2 * WY - cam.position.y, cam.position.z);
    _rm.extractRotation(cam.matrixWorld); _la.set(0, 0, -1).applyMatrix4(_rm).add(cam.position);
    _tg.copy(_la); _tg.y = 2 * WY - _tg.y;
    vc.position.copy(_vw); vc.up.set(0, 1, 0).applyMatrix4(_rm); vc.up.y = -vc.up.y; vc.lookAt(_tg);
    vc.fov = cam.fov; vc.aspect = cam.aspect; vc.near = cam.near; vc.far = 1400; vc.updateProjectionMatrix(); vc.updateMatrixWorld(); vc.matrixWorldInverse.copy(vc.matrixWorld).invert();
    REF.mat.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(vc.projectionMatrix).multiply(vc.matrixWorldInverse);
    // oblique near plane = the water surface, so nothing under the water shows up in the mirror
    _p.setFromNormalAndCoplanarPoint(_n, _rp).applyMatrix4(vc.matrixWorldInverse); _c4.set(_p.normal.x, _p.normal.y, _p.normal.z, _p.constant);
    const e = vc.projectionMatrix.elements; _q4.set((Math.sign(_c4.x) + e[8]) / e[0], (Math.sign(_c4.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]);
    _c4.multiplyScalar(2 / _c4.dot(_q4)); e[2] = _c4.x; e[6] = _c4.y; e[10] = _c4.z + 1 - 0.003; e[14] = _c4.w;
    waterMeshes.forEach((m) => (m.visible = false)); const pv = plane.visible, fogD = scene.fog.density; scene.fog.density *= 1.4;
    renderer.setRenderTarget(REF.rt); renderer.clear(); renderer.render(scene, vc); renderer.setRenderTarget(null);
    waterMeshes.forEach((m) => (m.visible = true)); plane.visible = pv; scene.fog.density = fogD;
    return true;
  }

  // ===== 4) contact shadow under the plane (a soft dark blob on the ground / roof below, darker the lower we fly)
  const blobTex = canvasTex(128, 128, (g, w, h) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(0,0,0,.85)'); r.addColorStop(0.45, 'rgba(0,0,0,.45)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); });
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, opacity: 0.6, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6, fog: false }));
  blob.renderOrder = 2; scene.add(blob);
  function roofAt(x, z) { const L = grid.get(Math.floor(x / GRID) + ',' + Math.floor(z / GRID)); let h = 0; if (L) for (const id of L) { const c = colliders[id]; if (x > c.x0 && x < c.x1 && z > c.z0 && z < c.z1 && c.h > h && pointInPoly(x, z, c.pts)) h = c.h; } return h; }
  function updateBlob() {
    const on = plane.visible && (S.state === 'fly' || window.__camPlane);
    blob.visible = !!on; if (!on) return;
    const p = plane.position, gy = Math.max(groundH(p.x, p.z), roofAt(p.x, p.z)), alt = p.y - gy;
    const k = clamp(1 - alt / 70, 0, 1); blob.visible = k > 0.02;
    blob.position.set(p.x, gy + 0.25, p.z); blob.rotation.y = plane.rotation.y; blob.scale.set(11 + alt * 0.12, 1, 9 + alt * 0.12); blob.material.opacity = 0.62 * k;
  }

  // ===== 8) golden dust in the air (GPU particles: the shader wraps them around the camera, nothing moves on the CPU)
  const NDUST = 2200, dg = new THREE.BufferGeometry(), dp = new Float32Array(NDUST * 3), ds = new Float32Array(NDUST);
  for (let i = 0; i < NDUST; i++) { dp[i * 3] = HDr(); dp[i * 3 + 1] = HDr(); dp[i * 3 + 2] = HDr(); ds[i] = 0.5 + HDr(); }
  dg.setAttribute('position', new THREE.BufferAttribute(dp, 3)); dg.setAttribute('sz', new THREE.BufferAttribute(ds, 1));
  const dust = new THREE.Points(dg, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uCam: { value: new THREE.Vector3() }, uT: UNI.uTime, uPx: { value: 1 } },
    vertexShader: `attribute float sz; uniform vec3 uCam; uniform float uT, uPx; varying float vA;
      void main(){ vec3 B = vec3(160.0, 70.0, 160.0); vec3 p = position * B + vec3(uT * 1.6, sin(uT * 0.3 + position.x * 6.0) * 2.0, uT * 0.9);
        p = mod(p - uCam + B * 0.5, B) - B * 0.5 + uCam; vec4 mv = modelViewMatrix * vec4(p, 1.0); float d = -mv.z;
        vA = smoothstep(4.0, 12.0, d) * (1.0 - smoothstep(55.0, 80.0, d)) * (0.5 + 0.5 * sin(uT * 2.0 + position.y * 40.0));
        gl_PointSize = sz * uPx * 55.0 / max(d, 1.0); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying float vA; void main(){ vec2 c = gl_PointCoord - 0.5; float a = smoothstep(0.5, 0.0, length(c)) * vA; if (a < 0.01) discard; gl_FragColor = vec4(vec3(1.0, 0.9, 0.7), a * 0.28); }`,
  }));
  dust.frustumCulled = false; dust.renderOrder = 5; scene.add(dust);

  // ===== 11 + 12) post: HDR render -> bloom of the brightest lights -> ACES tone mapping, plus speed blur when boosting (the plane stays sharp)
  const PP = { rt: null, a: null, b: null, c: null, d: null, w: 0, h: 0, on: false, blur: 0 };
  const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), qs = new THREE.Scene(); qs.add(quad); quad.frustumCulled = false;
  const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  const brightM = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, px: { value: new THREE.Vector2() } }, vertexShader: VS, depthTest: false, depthWrite: false,
    fragmentShader: `uniform sampler2D t; uniform vec2 px; varying vec2 vUv;
      void main(){ vec3 c = (texture2D(t, vUv + px * vec2(-1.,-1.)).rgb + texture2D(t, vUv + px * vec2(1.,-1.)).rgb + texture2D(t, vUv + px * vec2(-1.,1.)).rgb + texture2D(t, vUv + px * vec2(1.,1.)).rgb) * 0.25;
        float l = max(c.r, max(c.g, c.b)); float k = smoothstep(1.35, 2.6, l); gl_FragColor = vec4(min(c * k, vec3(8.0)), 1.0); }` });
  const blurM = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, dir: { value: new THREE.Vector2() } }, vertexShader: VS, depthTest: false, depthWrite: false,
    fragmentShader: `uniform sampler2D t; uniform vec2 dir; varying vec2 vUv;
      void main(){ vec3 c = texture2D(t, vUv).rgb * 0.227; c += (texture2D(t, vUv + dir * 1.385).rgb + texture2D(t, vUv - dir * 1.385).rgb) * 0.316; c += (texture2D(t, vUv + dir * 3.231).rgb + texture2D(t, vUv - dir * 3.231).rgb) * 0.070; gl_FragColor = vec4(c, 1.0); }` });
  const compM = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, b1: { value: null }, b2: { value: null }, uBlur: { value: 0 }, uExp: { value: 1 }, uAsp: { value: 1 }, uBloom: { value: 1 }, uSun: { value: new THREE.Vector3(0.5, 0.5, 0) } }, vertexShader: VS, depthTest: false, depthWrite: false,
    fragmentShader: `uniform sampler2D t, b1, b2; uniform float uBlur, uExp, uAsp, uBloom; uniform vec3 uSun; varying vec2 vUv;
      vec3 hdRRT(vec3 v){ vec3 a = v * (v + 0.0245786) - 0.000090537; vec3 b = v * (0.983729 * v + 0.4329510) + 0.238081; return a / b; }
      vec3 aces(vec3 c){ const mat3 I = mat3(vec3(0.59719,0.07600,0.02840), vec3(0.35458,0.90834,0.13383), vec3(0.04823,0.01566,0.83777));
        const mat3 O = mat3(vec3(1.60475,-0.10208,-0.00327), vec3(-0.53108,1.10813,-0.07276), vec3(-0.07367,-0.00605,1.07602)); c *= uExp / 0.6; c = I * c; c = hdRRT(c); c = O * c; return clamp(c, 0.0, 1.0); }
      vec3 srgb(vec3 c){ return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
      void main(){ vec4 c4 = texture2D(t, vUv); vec3 c = c4.rgb;
        if (uBlur > 0.001) { vec2 d = vUv - 0.5; float m = smoothstep(0.10, 0.42, length(d * vec2(uAsp, 1.0))); vec3 acc = c; for (int i = 1; i < 8; i++) acc += texture2D(t, vUv - d * uBlur * m * float(i) / 8.0).rgb; c = acc / 8.0; }
        c += (texture2D(b1, vUv).rgb * 0.55 + texture2D(b2, vUv).rgb * 0.45) * uBloom;
        if (uSun.z > 0.01) { vec2 dv = (uSun.xy - vUv) / 20.0; vec2 uv = vUv; float acc = 0.0, w = 1.0;   // volumetric light shafts
          for (int i = 0; i < 20; i++) { uv += dv; float sky = 1.0 - texture2D(t, clamp(uv, 0.0, 1.0)).a; acc += sky * w; w *= 0.93; }
          float fall = 1.0 - smoothstep(0.0, 0.9, length((vUv - uSun.xy) * vec2(uAsp, 1.0)));
          c += vec3(1.0, 0.86, 0.62) * acc / 20.0 * fall * uSun.z * 0.32; }
        c = mix(min(c, vec3(1.0)), srgb(aces(c)), clamp(c4.a, 0.0, 1.0));
        // colour grade: gentle S-curve, warm highlights / cool shadows, a little more saturation (film look)
        float lu = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = mix(vec3(lu), c, 1.12);
        c = mix(c, c * c * (3.0 - 2.0 * c), 0.35);
        c += mix(vec3(-0.012, 0.0, 0.022), vec3(0.03, 0.012, -0.02), smoothstep(0.2, 0.8, lu)) * c4.a; c = clamp(c, 0.0, 1.0); vec2 v = vUv - 0.5; c *= 1.0 - dot(v, v) * 0.28;
        c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0; gl_FragColor = vec4(c, 1.0); }` });
  function ppSize() {
    const s = renderer.getDrawingBufferSize(new THREE.Vector2()), w = Math.max(2, s.x), h = Math.max(2, s.y), msaa = tier() >= 3 && !WEAK ? 4 : 0;
    if (PP.rt && PP.w === w && PP.h === h && PP.rt.samples === msaa) return;
    [PP.rt, PP.a, PP.b, PP.c, PP.d].forEach((r) => r && r.dispose());
    const o = { type: THREE.HalfFloatType, depthBuffer: false };
    PP.rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: msaa });
    PP.a = new THREE.WebGLRenderTarget(w >> 2, h >> 2, o); PP.b = new THREE.WebGLRenderTarget(w >> 2, h >> 2, o);
    PP.c = new THREE.WebGLRenderTarget(w >> 3, h >> 3, o); PP.d = new THREE.WebGLRenderTarget(w >> 3, h >> 3, o);
    PP.w = w; PP.h = h;
  }
  function pass(m, out) { quad.material = m; renderer.setRenderTarget(out); renderer.render(qs, quadCam); }
  function blur2(src, tmp, w, h) { blurM.uniforms.t.value = src.texture; blurM.uniforms.dir.value.set(1 / w, 0); pass(blurM, tmp); blurM.uniforms.t.value = tmp.texture; blurM.uniforms.dir.value.set(0, 1 / h); pass(blurM, src); }

  // ===== dynamic resolution: stay smooth by lowering the pixel count a little first (0.7x .. 1x), only then the quality step
  const DR = { scale: 1, acc: 0, n: 0, t: 0 };
  function dynRes(dt) {
    if (S.paused || document.hidden) return; DR.acc += dt; DR.n++; DR.t += dt;
    if (DR.t < 1.5) return; const fps = DR.n / DR.acc; DR.acc = DR.n = DR.t = 0;
    let s = DR.scale; if (fps < 28) s -= 0.1; else if (fps > 50) s += 0.05; s = clamp(s, 0.7, 1);
    if (Math.abs(s - DR.scale) > 0.01) { DR.scale = s; applyPR(); }
  }
  let basePR = 1; function applyPR() { renderer.setPixelRatio(basePR * DR.scale); resize(); }

  // ===== 9) clearcoat on the plane, 6) glowing lamps, 1-2) PBR + normal maps on the city materials, 5) richer sky light
  function materials() {
    const nWall = normalTex(256, 4, 2.2), nRough = normalTex(256, 5, 4.0), nGround = normalTex(256, 5, 3.0);
    const fN = normalFrom(FACADE_CV, 3.0);
    const gN = nGround.clone(); gN.repeat.copy(groundTex.repeat).multiplyScalar(3); gN.needsUpdate = true;
    scene.traverse((o) => { if (!o.material || Array.isArray(o.material)) return; const m = o.material; if (m.userData.hd) return; m.userData.hd = 1;
      if (m.map === facadeTex) { m.normalMap = fN; m.normalScale.set(0.9, 0.9); m.roughness = 0.82; interiorMat(m); }
      else if (m.map === stoneTex) { m.normalMap = nRough; m.normalScale.set(0.7, 0.7); }
      else if (m.map === roofTex) { m.normalMap = nRough; m.normalScale.set(0.6, 0.6); }
      else if (m.map === groundTex) { m.normalMap = gN; m.normalScale.set(0.8, 0.8); }
      else if (m.map === asphaltTex) { m.normalMap = nRough; m.normalScale.set(0.45, 0.45); }
      else if (m.map === pavedTex || m.map === grassTex) { m.normalMap = nRough; m.normalScale.set(0.5, 0.5); }
      if (m.normalMap) m.needsUpdate = true; });
    plane.traverse((o) => { if (!o.isMesh || !o.material.isMeshStandardMaterial || o.material === M.glass) return; const s = o.material;
      const p = new THREE.MeshPhysicalMaterial({ color: s.color, roughness: 0.32, metalness: 0.15, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 1.2 }); o.material = p; });
    if (CITY.lampH) { CITY.lampH.material.color.setRGB(3.2, 2.6, 1.6); CITY.lampH.material.toneMapped = true; }
    waterMat.roughness = 0.06; waterMat.metalness = 0.1; waterMat.color.set('#2c5a50');
    waterShader();
    // 5) environment light: sky + warm sandy ground bounce + sun glow, prefiltered once (PMREM)
    const pm = new THREE.PMREMGenerator(renderer), es = new THREE.Scene();
    es.add(new THREE.Mesh(new THREE.SphereGeometry(100, 32, 16), skyMat.clone()));
    const gr = new THREE.Mesh(new THREE.CircleGeometry(300, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#b89a72' })); gr.position.y = -6; es.add(gr);
    const sunG = new THREE.Mesh(new THREE.SphereGeometry(6, 16, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 7, 5) })); sunG.position.copy(SUN_DIR).multiplyScalar(90); es.add(sunG);
    if (scene.environment) scene.environment.dispose(); scene.environment = pm.fromScene(es, 0.03).texture; pm.dispose();
    hemi.intensity = 0.8;
  }

  // ===== 10) atmosphere: haze takes the sun's colour when looking towards the sun (in-scattering), cooler away from it
  (function fogChunks() {
    const C = THREE.ShaderChunk, s = SUN_DIR;
    C.fog_pars_vertex = C.fog_pars_vertex.replace('varying float vFogDepth;', 'varying float vFogDepth; varying vec3 vFogW;');
    C.fog_vertex = C.fog_vertex.replace('vFogDepth = - mvPosition.z;', 'vFogDepth = - mvPosition.z; vFogW = transpose(mat3(viewMatrix)) * mvPosition.xyz;');
    C.fog_pars_fragment = C.fog_pars_fragment.replace('varying float vFogDepth;', 'varying float vFogDepth; varying vec3 vFogW;');
    C.fog_fragment = C.fog_fragment.replace('gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );',
      `vec3 fw = normalize(vFogW); float sd = max(dot(fw, vec3(${s.x.toFixed(4)}, ${s.y.toFixed(4)}, ${s.z.toFixed(4)})), 0.0);
       vec3 fc = mix(fogColor * vec3(0.95, 0.98, 1.03), vec3(1.0, 0.88, 0.7) * 1.08, pow(sd, 5.0) * 0.55);
       fc = mix(fc, fogColor * 1.05, smoothstep(0.0, 0.35, fw.y) * 0.4);
       gl_FragColor.rgb = mix( gl_FragColor.rgb, fc, fogFactor );`);
  })();


  // ===== moving water (user 2026-12-27, from the reel): the Orontes flows, white water pours off every noria, foam + spray where it hits
  const NOR = []; // wheel centres in world space + radius
  scene.updateMatrixWorld(true);
  spinners.forEach((w) => { let R = 0; w.children.forEach((c) => { if (c.geometry && c.geometry.type === 'TorusGeometry') R = Math.max(R, c.geometry.parameters.radius); }); if (!R) return;
    const p = new THREE.Vector3(); w.getWorldPosition(p); NOR.push({ w, g: w.parent, R, p }); });
  const norU = []; for (let i = 0; i < 12; i++) { const n = NOR[i]; norU.push(n ? new THREE.Vector3(n.p.x, n.p.z, n.R) : new THREE.Vector3(1e6, 1e6, 1)); }
  // flow direction per water vertex (along the river, downstream = towards Muhammadiya in the west)
  scene.traverse((o) => { if (!o.isMesh || o.material !== waterMat) return; const P = o.geometry.attributes.position, f = new Float32Array(P.count * 2);
    for (let i = 0; i < P.count; i++) { const r = nearestRiver(P.getX(i), P.getZ(i)); f[i * 2] = r.dx; f[i * 2 + 1] = r.dz; }
    o.geometry.setAttribute('aFlow', new THREE.BufferAttribute(f, 2)); });
  const curtainM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uT: UNI.uTime },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vUv; uniform float uT;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1.,0.)), f.x), mix(h(i+vec2(0.,1.)), h(i+vec2(1.,1.)), f.x), f.y); }
      void main(){ vec2 q = vec2(vUv.x * 14.0, vUv.y * 2.2 + uT * 2.6);
        float s = n(q) * 0.6 + n(q * vec2(2.3, 3.1) + 7.0) * 0.4;
        float a = smoothstep(0.32, 0.75, s) * smoothstep(0.0, 0.12, vUv.x) * smoothstep(1.0, 0.88, vUv.x) * smoothstep(0.0, 0.08, vUv.y) * (0.55 + 0.45 * smoothstep(1.0, 0.6, vUv.y));
        if (a < 0.02) discard; gl_FragColor = vec4(vec3(0.92, 0.97, 1.0) * 1.35, a * 0.85); }` });
  const splashM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: UNI.uTime },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vUv; uniform float uT;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1.,0.)), f.x), mix(h(i+vec2(0.,1.)), h(i+vec2(1.,1.)), f.x), f.y); }
      void main(){ vec2 c = vUv - 0.5; float r = length(c) * 2.0; float ang = atan(c.y, c.x);
        float rings = sin(r * 22.0 - uT * 5.0) * 0.5 + 0.5; float fo = n(vec2(ang * 4.0, r * 6.0 - uT * 1.5)) * 0.7 + rings * 0.3;
        float a = smoothstep(0.45, 0.85, fo) * (1.0 - smoothstep(0.35, 1.0, r)) + (1.0 - smoothstep(0.0, 0.35, r)) * 0.45;
        if (a < 0.02) discard; gl_FragColor = vec4(vec3(0.95, 0.98, 1.0) * 1.2, a * 0.8); }` });
  const mistM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: UNI.uTime, uPx: { value: 1 } },
    vertexShader: `attribute vec4 seed; uniform float uT, uPx; varying float vA;
      void main(){ float t = fract(uT * (0.25 + seed.w * 0.2) + seed.z); vec3 p = position + vec3(seed.x * 3.0 * t, t * (3.0 + seed.y * 4.0) - t * t * 2.0, seed.y * 2.0 * t);
        vec4 mv = modelViewMatrix * vec4(p, 1.0); vA = sin(t * 3.14159) * 0.5; gl_PointSize = (1.2 + t * 3.5) * uPx * 160.0 / max(-mv.z, 1.0); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: 'varying float vA; void main(){ float a = smoothstep(0.5, 0.0, length(gl_PointCoord - 0.5)) * vA; if (a < 0.01) discard; gl_FragColor = vec4(vec3(1.0), a * 0.5); }' });
  const mistPts = [];
  NOR.forEach((N) => { const R = N.R, cy = N.w.position.y, x0 = N.w.position.x;
    // the rising side of the wheel (it turns clockwise seen from +z) carries the water up and spills it all the way down
    const cu = new THREE.Mesh(new THREE.PlaneGeometry(2.4, cy + R * 0.55, 1, 1).rotateY(Math.PI / 2), curtainM); cu.position.set(x0 - R * 0.93, (cy + R * 0.55) / 2, 0); N.g.add(cu);
    const cu2 = new THREE.Mesh(new THREE.PlaneGeometry(2.4, cy + R * 0.2, 1, 1).rotateY(Math.PI / 2), curtainM); cu2.position.set(x0 - R * 0.62, (cy + R * 0.2) / 2, 0.2); N.g.add(cu2);
    const sp = new THREE.Mesh(new THREE.PlaneGeometry(R * 1.6, R * 1.6).rotateX(-Math.PI / 2), splashM); sp.position.set(x0 - R * 0.6, 0.35, 0); sp.renderOrder = 3; N.g.add(sp);
    const n = 70, pos = new Float32Array(n * 3), sd = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) { pos[i * 3] = x0 - R * (0.4 + HDr() * 0.6); pos[i * 3 + 1] = 0.3; pos[i * 3 + 2] = (HDr() - 0.5) * 3; sd[i * 4] = HDr() - 0.5; sd[i * 4 + 1] = HDr(); sd[i * 4 + 2] = HDr(); sd[i * 4 + 3] = HDr(); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('seed', new THREE.BufferAttribute(sd, 4));
    const pts = new THREE.Points(g, mistM); pts.frustumCulled = false; pts.renderOrder = 4; N.g.add(pts); mistPts.push(pts); });



  // ===== Hama fixes (user 2026-12-27 11:13): petrol stations from OpenStreetMap, and «حديقة التحرير» (ex «حديقة طب الأسنان») in al-Sharia from the user's drone photo
  const XM = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.6 }, o));
  const nameTex = (txt, bg, fg, w = 512, hh = 128) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = hh; const g = cv.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, w, hh);
    g.fillStyle = fg; g.font = `900 ${hh * 0.5}px Cairo, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl'; g.fillText(txt, w / 2, hh * 0.54, w * 0.92); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; };
  function roadDir(x, z) { let bd = 1e9, ang = 0, px = x, pz = z;
    for (const r of carRoads) { const p = r.p; if (Math.abs(p[0][0] - x) > 1500 && Math.abs(p[p.length - 1][0] - x) > 1500) continue;
      for (let i = 1; i < p.length; i++) { const ax = p[i - 1][0], az = p[i - 1][1], dx = p[i][0] - ax, dz = p[i][1] - az, L2 = dx * dx + dz * dz || 1, t = clamp(((x - ax) * dx + (z - az) * dz) / L2, 0, 1), qx = ax + dx * t, qz = az + dz * t, d = (qx - x) ** 2 + (qz - z) ** 2;
        if (d < bd) { bd = d; ang = Math.atan2(dx, dz); px = qx; pz = qz; } } }
    return { ang, px, pz, d: Math.sqrt(bd) }; }
  const FUEL = [['محطة الكيلاني', -125, -1510], ['محطة دبج', -72, -1403], ['محطة وقود', -143, -1341], ['محطة وقود دبج', -79, -1310], ['محطة العزي للمحروقات', 1796, -1032], ['محطة الشعار', -1534, 197], ['محطة النعمة', 259, -3608]];
  const fuelM = { white: XM('#f4f4f2'), red: XM('#c62828'), green: XM('#1b7a3e'), dark: XM('#2b2d31'), steel: XM('#b8bdc3', { metalness: 0.6, roughness: 0.35 }), conc: XM('#b9b4aa', { roughness: 0.9 }), glass: XM('#2a3a46', { roughness: 0.1, metalness: 0.3 }),
    light: new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#fff6e0', emissiveIntensity: 2.2 }) };
  FUEL.forEach(([n, x, z]) => {
    const R = roadDir(x, z), g = new THREE.Group(), side = Math.sign((x - R.px) * Math.cos(R.ang) - (z - R.pz) * Math.sin(R.ang)) || 1;
    const B = (w, hh, d, m, px, py, pz) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, hh, d), m); o.position.set(px, py + hh / 2, pz); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
    B(30, 0.12, 24, fuelM.conc, 0, 0, 0);                                                                    // forecourt
    [[-7, -4.5], [7, -4.5], [-7, 4.5], [7, 4.5]].forEach(([a, b]) => B(0.6, 5.6, 0.6, fuelM.white, a, 0, b)); // columns
    B(20, 1.0, 13, fuelM.white, 0, 5.6, 0); B(20.2, 0.5, 13.2, fuelM.red, 0, 6.1, 0); B(20.3, 0.18, 13.3, fuelM.green, 0, 5.6, 0); // canopy with the red/green band
    [-4, 0, 4].forEach((a) => B(2.4, 0.06, 0.5, fuelM.light, a, 5.52, -3), (a) => 0); [-4, 0, 4].forEach((a) => B(2.4, 0.06, 0.5, fuelM.light, a, 5.52, 3));
    [-4.5, 4.5].forEach((b) => { B(9, 0.3, 1.4, fuelM.conc, 0, 0.12, b); [-2.6, 2.6].forEach((a) => { B(0.9, 1.9, 0.6, fuelM.white, a, 0.42, b); B(0.92, 0.4, 0.62, fuelM.red, a, 1.9, b); B(0.5, 0.35, 0.05, fuelM.dark, a, 1.4, b + 0.33); }); });
    B(9, 3.6, 6, fuelM.white, 0, 0, -10.5); B(7.5, 2.2, 0.1, fuelM.glass, 0, 0.3, -7.45); B(9.2, 0.6, 6.2, fuelM.green, 0, 3.6, -10.5); // shop
    const pole = B(0.5, 9, 0.5, fuelM.steel, 13, 0, 9); const sm = new THREE.MeshStandardMaterial({ map: nameTex(n, '#1b7a3e', '#ffffff'), emissive: '#ffffff', emissiveMap: null, roughness: 0.5 });
    const s1 = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.6), sm); s1.position.set(13, 8.6, 9.3); g.add(s1); const s2 = s1.clone(); s2.rotation.y = Math.PI; s2.position.z = 8.7; g.add(s2);
    const ln = new THREE.Mesh(new THREE.PlaneGeometry(12, 1.0), new THREE.MeshStandardMaterial({ map: nameTex(n, '#c62828', '#ffffff', 768, 96) })); ln.position.set(0, 6.35, 6.62); g.add(ln);
    const off = R.d > 30 ? 0 : 16 - R.d;                                                                     // keep the forecourt off the asphalt
    g.position.set(x + Math.cos(R.ang) * side * off, 0.02, z - Math.sin(R.ang) * side * off); g.rotation.y = R.ang + (side > 0 ? -Math.PI / 2 : Math.PI / 2);
    scene.add(g); CITY.places && CITY.places.push({ x, z, ar: n, k: 'fuel' }); extraColliders.push({ x, z, r: 12, h: 7 });
  });
  // ===== user 2026-12-27 13:29-13:31: «بناء عبد الباقي» on the empty lot in front of the governorate (photo), and the Al-Manara school building back as a landmark (no logos, no flag)
  // added after the city is built (no rand(), the city layout stays the same); city blocks on their footprints are hidden below
  const addCol = (pts, h) => { const xs = pts.map((p) => p[0]), zs = pts.map((p) => p[1]); const b = { pts, h, x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) }, id = colliders.length; colliders.push(b);
    for (let gx = Math.floor(b.x0 / GRID); gx <= Math.floor(b.x1 / GRID); gx++) for (let gz = Math.floor(b.z0 / GRID); gz <= Math.floor(b.z1 / GRID); gz++) { const k = gx + ',' + gz; if (!grid.has(k)) grid.set(k, []); grid.get(k).push(id); } };
  const NEWP = [];
  const SCHL = { id: 'manara', ar: 'مدارس المنارة النموذجية', x: 1684.2, z: 1105.4 };
  { const R = -0.3, c = Math.cos(R), s = Math.sin(R), W = (u, v) => [SCHL.x + c * u + s * v, SCHL.z - s * u + c * v]; NEWP.push([W(-63, -38), W(70, -38), W(70, 76), W(-63, 76)]); }
  // ---- Al-Manara Model Schools (bigger campus): marble + glass wings, wooden centre block with the school logo, yard, court, flag with the logo ----
  {
    const l = SCHL, g = new THREE.Group(), PI = Math.PI;
    const logoSrc = null; // no logos (user)
    // the logo is cut into a soft circle (no square corners behind it)
    const logoCv = document.createElement('canvas'); logoCv.width = logoCv.height = 512;
    const logoTex = logoSrc ? new THREE.CanvasTexture(logoCv) : null; if (logoTex) logoTex.colorSpace = THREE.SRGBColorSpace;
    const roundLogo = (im, c, cx, cy, r) => { c.save(); c.beginPath(); c.arc(cx, cy, r, 0, 7); c.closePath(); c.fillStyle = '#ffffff'; c.fill(); c.clip(); const k = Math.min((r * 1.7) / im.width, (r * 1.7) / im.height); c.drawImage(im, cx - im.width * k / 2, cy - im.height * k / 2, im.width * k, im.height * k); c.restore(); };
    if (logoSrc) { const im0 = new Image(); im0.onload = () => { const c = logoCv.getContext('2d'); c.clearRect(0, 0, 512, 512); roundLogo(im0, c, 256, 256, 250); c.lineWidth = 10; c.strokeStyle = '#19bfc4'; c.beginPath(); c.arc(256, 256, 245, 0, 7); c.stroke(); logoTex.needsUpdate = true; }; im0.src = logoSrc; }
    const marble = new THREE.MeshStandardMaterial({ color: '#f3f1ec', roughness: 0.4 });
    const navy = new THREE.MeshStandardMaterial({ color: '#0d2a4a', roughness: 0.6 }), teal = new THREE.MeshStandardMaterial({ color: '#19bfc4', roughness: 0.5 });
    // main wing from the school's own photos: 3 floors, grey cladding bands with mirror-glass strips and small
    // angled awnings, wood-clad corner block with the logo + name, white lattice panel and teal-framed glass entrance
    const facade = canvasTex(1024, 256, (c, w, h) => { c.fillStyle = '#8f8c88'; c.fillRect(0, 0, w, h);
      for (const [y0, y1] of [[18, 92], [128, 202]]) { const gr = c.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, '#9fc6e6'); gr.addColorStop(0.5, '#e7f2fb'); gr.addColorStop(1, '#7da7cc'); c.fillStyle = gr; c.fillRect(0, y0, w, y1 - y0);
        c.fillStyle = '#2b2b2b'; for (let x = 0; x <= w; x += 64) c.fillRect(x, y0, 3, y1 - y0); c.fillStyle = '#3d74c4'; for (let x = 40; x < w; x += 128) { c.beginPath(); c.moveTo(x, y0 + 6); c.lineTo(x + 18, y1 - 6); c.lineTo(x + 26, y1 - 6); c.closePath(); c.fill(); } }
      c.fillStyle = '#7b7874'; for (let y = 0; y < h; y += 8) if (!((y > 18 && y < 92) || (y > 128 && y < 202))) c.fillRect(0, y, w, 1); }, false);
    const fm = new THREE.MeshStandardMaterial({ map: facade, roughness: 0.35, metalness: 0.15 }), grey = new THREE.MeshStandardMaterial({ color: '#8f8c88', roughness: 0.7 });
    g.add(box(76, 15, 22, [grey, grey, M.stoneW, M.stoneW, fm, fm], 8, 0, 0)); // BoxGeometry faces: +x,-x,+y,-y,+z,-z
    g.add(box(77, 0.6, 23, M.dark, 8, 15, 0));
    // wood-clad corner block (left) — the logo sits here
    const planks = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#9a6a45'; c.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 16) for (let x = (y / 16) % 2 ? -40 : 0; x < w; x += 80) { c.fillStyle = ['#a06e48', '#8d5f3d', '#a87752', '#94653f'][((x + y) / 16 | 0) % 4]; c.fillRect(x + 1, y + 1, 78, 14); } noise(c, w, h, 1500, 0.12, ['#5e3c24']); }, true);
    planks.repeat.set(2, 3); const woodF = new THREE.MeshStandardMaterial({ map: planks, roughness: 0.8 });
    g.add(box(20, 16, 24, woodF, -38, 0, 0)); g.add(box(20.6, 0.5, 24.6, M.dark, -38, 16, 0));
    // white lattice panel (right of the entrance)
    const lat = canvasTex(128, 512, (c, w, h) => { c.fillStyle = '#b89a62'; c.fillRect(0, 0, w, h); c.fillStyle = '#f4f4f2'; let sd = 7; const r = () => (sd = (sd * 9301 + 49297) % 233280) / 233280;
      for (let y = 4; y < h - 40; y += 44) for (let x = 4; x < w - 30; x += 40) { const px = x + r() * 3, py = y + r() * 3; c.beginPath(); c.moveTo(px, py + 6 + r() * 8); c.lineTo(px + 14 + r() * 10, py); c.lineTo(px + 35, py + 4 + r() * 8); c.lineTo(px + 34, py + 30 + r() * 8); c.lineTo(px + 18 + r() * 8, py + 40); c.lineTo(px + 1, py + 34 + r() * 4); c.closePath(); c.fill(); } }, false);
    g.add(box(8, 16, 2, new THREE.MeshStandardMaterial({ map: lat, roughness: 0.6 }), 36, 0, 11.6));
    // teal-framed glass entrance with steps
    const tealF = new THREE.MeshStandardMaterial({ color: '#1fb3c2', roughness: 0.5 });
    g.add(box(12, 0.8, 1.6, tealF, 25, 4.6, 11.8)); g.add(box(0.8, 5.4, 1.6, tealF, 19.4, 0, 11.8)); g.add(box(0.8, 5.4, 1.6, tealF, 30.6, 0, 11.8));
    g.add(box(10.4, 4.6, 0.3, M.glass, 25, 0, 11.5));
    for (let k = 0; k < 3; k++) g.add(box(12, 0.3, 1.2, grey, 25, k * 0.3, 13.2 + (2 - k) * 1.1));
    if (logoSrc) {
      // as on the real facade: the logo + «مدارس المنارة النموذجية» mounted straight on the wood (white background removed)
      const cv = document.createElement('canvas'); cv.width = 512; cv.height = 860; const wt = new THREE.CanvasTexture(cv); wt.colorSpace = THREE.SRGBColorSpace;
      const im1 = new Image(); im1.onload = () => { const c = cv.getContext('2d'); c.clearRect(0, 0, 512, 860); c.drawImage(im1, 0, 0, 512, 860);
        const d = c.getImageData(0, 0, 512, 860), p = d.data; for (let i = 0; i < p.length; i += 4) { const m = Math.min(p[i], p[i + 1], p[i + 2]); if (m > 200) p[i + 3] = Math.max(0, Math.min(255, (240 - m) * 6.4)); } c.putImageData(d, 0, 0); wt.needsUpdate = true; }; im1.src = logoSrc;
      const lm = new THREE.MeshBasicMaterial({ map: wt, transparent: true, alphaTest: 0.1 });
      const lg = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 12.7), lm); lg.position.set(-38, 9.2, 12.08); g.add(lg);
      const lg2 = lg.clone(); lg2.position.set(-38, 9.2, -12.08); lg2.rotation.y = PI; g.add(lg2);
    }
    // side wing (L shape) towards the back
    g.add(box(22, 13, 46, marble, 56, 0, -12));
    for (let z = -32; z <= 8; z += 6) for (const y of [1.2, 5.2, 9.2]) { g.add(box(0.4, 2.8, 4.2, M.glass, 67.1, y, z)); g.add(box(0.4, 2.8, 4.2, M.glass, 44.9, y, z)); }
    g.add(box(23, 0.8, 47, M.stoneW, 56, 13, -12));
    // yard: paving, basketball court, trees, three yellow buses (no. 4 first)
    const yard = new THREE.Mesh(new THREE.PlaneGeometry(120, 62), new THREE.MeshLambertMaterial({ color: '#cfc8ba' })); yard.rotation.x = -PI / 2; yard.position.set(0, 0.26, 43); g.add(yard);
    const court = canvasTex(256, 140, (c, w, h) => { c.fillStyle = '#2f7d6a'; c.fillRect(0, 0, w, h); c.strokeStyle = '#fff'; c.lineWidth = 3; c.strokeRect(8, 8, w - 16, h - 16); c.beginPath(); c.moveTo(w / 2, 8); c.lineTo(w / 2, h - 8); c.stroke(); c.beginPath(); c.arc(w / 2, h / 2, 18, 0, 7); c.stroke(); c.beginPath(); c.arc(8, h / 2, 38, -1.57, 1.57); c.stroke(); c.beginPath(); c.arc(w - 8, h / 2, 38, 1.57, 4.71); c.stroke(); }, false);
    const ct = new THREE.Mesh(new THREE.PlaneGeometry(30, 16), new THREE.MeshLambertMaterial({ map: court })); ct.rotation.x = -PI / 2; ct.position.set(-28, 0.3, 46); g.add(ct);
    [-1, 1].forEach((sd) => { g.add(cyl(0.15, 0.15, 3.6, M.dark, 6, -28 + sd * 14.5, 0, 46)); g.add(box(0.2, 1.1, 1.8, M.white, -28 + sd * 14.2, 3.2, 46)); });
    const busMat = new THREE.MeshStandardMaterial({ color: '#f4b400', roughness: 0.5 });
    [4, 7, 12].forEach((num, k) => {
      const bus = new THREE.Group(); bus.add(box(11, 3, 2.6, busMat, 0, 0.4, 0)); bus.add(box(11.05, 1, 2.65, M.glass, 0, 2, 0));
      const nt = canvasTex(64, 64, (c) => { c.fillStyle = '#fff'; c.fillRect(0, 0, 64, 64); c.fillStyle = '#0d2a4a'; c.font = 'bold 46px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(num), 32, 36); });
      const nm = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.2), new THREE.MeshBasicMaterial({ map: nt })); nm.position.set(5.53, 2.4, 0); nm.rotation.y = PI / 2; bus.add(nm);
      bus.position.set(22 + k * 4, 0, 40 + k * 0.2); bus.rotation.y = PI / 2; g.add(bus);
    });
    for (let k = 0; k < 6; k++) { const t = new THREE.Group(); t.add(cyl(0.3, 0.4, 3, M.wood, 6)); const cr = new THREE.Mesh(new THREE.SphereGeometry(2.4, 8, 6), new THREE.MeshLambertMaterial({ color: '#4c8a3e' })); cr.position.y = 4.2; t.add(cr); t.position.set(-54 + k * 21.5, 0, 72); g.add(t); }
    g.position.set(l.x, groundH(l.x, l.z), l.z); g.rotation.y = -0.3; scene.add(shade(g));
    // colliders follow the real shapes (main wing, centre block, side wing)
    const R = -0.3, c = Math.cos(R), s = Math.sin(R), W = (u, v) => [l.x + c * u + s * v, l.z - s * u + c * v];
    const addB = (u, v, w, d, h) => { const p = W(u, v), co = Math.cos(R), si = Math.sin(R), pts = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([a2, b2]) => [p[0] + co * a2 + si * b2, p[1] - si * a2 + co * b2]); addCol(pts, h + groundH(p[0], p[1])); };
    addB(8, 0, 77, 23, 16); addB(-38, 0, 21, 25, 17); addB(56, -12, 23, 47, 14);
  }

  { const AB = { id: 'abdulbaqi', ar: 'بناء عبد الباقي', x: 245, z: 278 }, L2 = LM.governorate || { x: 148, z: 253 }, ry = Math.atan2(L2.x - AB.x, L2.z - AB.z), gy = groundH(AB.x, AB.z);
    const Wd = 42, Dp = 16, FL = 8, FH = 3.4, GF = 4.6, H = GF + FL * FH, g = new THREE.Group();
    const fac = canvasTex(1024, 1024, (c2, w, h) => { const R2 = HDr; c2.fillStyle = '#d9c7a6'; c2.fillRect(0, 0, w, h);
      for (let i = 0; i < 5000; i++) { c2.fillStyle = R2() < 0.5 ? 'rgba(120,100,70,.08)' : 'rgba(255,255,255,.08)'; c2.fillRect(R2() * w, R2() * h, 3, 3); }
      const fh = h / FL; for (let f = 0; f < FL; f++) { const y = f * fh; c2.fillStyle = '#cdb994'; c2.fillRect(0, y + fh * 0.78, w, fh * 0.22);
        for (let k = 0; k < 12; k++) { const x = k * w / 12 + 8, ww = w / 12 - 16, dark = R2() < 0.3; c2.fillStyle = dark ? '#1d2228' : '#5d7286'; c2.fillRect(x, y + fh * 0.12, ww, fh * 0.6); c2.fillStyle = 'rgba(255,255,255,.25)'; c2.fillRect(x, y + fh * 0.12, ww, 3);
          c2.fillStyle = '#e8e2d6'; c2.fillRect(x + ww / 2 - 2, y + fh * 0.12, 4, fh * 0.6); if (R2() < 0.25) { c2.fillStyle = '#efefe9'; c2.fillRect(x + ww * 0.6, y + fh * 0.5, ww * 0.3, fh * 0.18); } } } });
    const facM = new THREE.MeshStandardMaterial({ map: fac, roughness: 0.85 }), plain = XM('#d2bf9c');
    const body = new THREE.Mesh(new THREE.BoxGeometry(Wd, FL * FH, Dp), [facM, facM, plain, plain, facM, facM]); body.position.y = GF + FL * FH / 2; g.add(body);
    const gf = new THREE.Mesh(new THREE.BoxGeometry(Wd, GF, Dp), XM('#bfae8e')); gf.position.y = GF / 2; g.add(gf);
    const shopT = canvasTex(1024, 128, (c2, w, h) => { const cols = ['#1f5f8b', '#b8322a', '#2c7a4b', '#d79a1e', '#5a3d8a', '#1f5f8b', '#2c7a4b', '#b8322a']; const N = 8; for (let k = 0; k < N; k++) { const x = k * w / N; c2.fillStyle = '#2b2f33'; c2.fillRect(x + 6, 40, w / N - 12, 88); c2.fillStyle = cols[k]; c2.fillRect(x + 4, 0, w / N - 8, 38); c2.fillStyle = '#fff'; c2.fillRect(x + 20, 14, w / N - 40, 8); } });
    [1, -1].forEach((sd) => { const sp = new THREE.Mesh(new THREE.PlaneGeometry(Wd - 0.4, GF - 0.4), new THREE.MeshStandardMaterial({ map: shopT, roughness: 0.6 })); sp.position.set(0, GF / 2, sd * (Dp / 2 + 0.03)); if (sd < 0) sp.rotation.y = Math.PI; g.add(sp); });
    const roof = new THREE.Mesh(new THREE.BoxGeometry(Wd + 0.4, 0.5, Dp + 0.4), XM('#bdb19a')); roof.position.y = H + 0.25; g.add(roof);
    // rooftop: green name board «بناء عبد الباقي» (front left, like the photo) + two big empty billboard frames
    const signT = canvasTex(512, 256, (c2, w, h) => { c2.fillStyle = '#1f6b4f'; c2.fillRect(0, 0, w, h); c2.strokeStyle = '#e9f2ee'; c2.lineWidth = 8; c2.strokeRect(10, 10, w - 20, h - 20); c2.fillStyle = '#fff'; c2.textAlign = 'center'; c2.textBaseline = 'middle'; c2.font = '900 78px Cairo, sans-serif'; c2.direction = 'rtl'; c2.fillText('بناء', w / 2, 82); c2.fillText('عبد الباقي', w / 2, 176); });
    const sign = new THREE.Mesh(new THREE.BoxGeometry(9, 4.6, 0.3), [XM('#174f3a'), XM('#174f3a'), XM('#174f3a'), XM('#174f3a'), new THREE.MeshStandardMaterial({ map: signT, roughness: 0.5 }), XM('#174f3a')]); sign.position.set(-9, H + 3.2, Dp / 2 - 1.5); g.add(sign);
    const frM = XM('#6f7478', { metalness: 0.5 }), panM = XM('#9aa0a4');
    [5, 15].forEach((x) => { const p = new THREE.Mesh(new THREE.BoxGeometry(9.5, 5, 0.25), panM); p.position.set(x, H + 4, -1); g.add(p); [-4, 4].forEach((o) => { const st = new THREE.Mesh(new THREE.BoxGeometry(0.25, 6.5, 0.25), frM); st.position.set(x + o, H + 3.2, -1.3); g.add(st); }); });
    const acM = XM('#ecebe6'); for (let f = 0; f < FL; f += 1) for (let k = 0; k < 4; k++) { const ac = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.6, 0.5), acM); ac.position.set(-Wd / 2 + 4 + ((f * 7 + k * 11) % 34), GF + f * FH + 0.6, Dp / 2 + 0.25); g.add(ac); }
    g.position.set(AB.x, gy, AB.z); g.rotation.y = ry; scene.add(shade(g));
    const co = Math.cos(ry), si = Math.sin(ry), pts = [[-Wd / 2, -Dp / 2], [Wd / 2, -Dp / 2], [Wd / 2, Dp / 2], [-Wd / 2, Dp / 2]].map(([a2, b2]) => [AB.x + co * a2 + si * b2, AB.z - si * a2 + co * b2]);
    addCol(pts, gy + H + 1); NEWP.push(pts.map(([x, z]) => [AB.x + (x - AB.x) * 1.25, AB.z + (z - AB.z) * 1.25]));
    for (const l of [SCHL, AB]) if (!LM[l.id]) { D.lm.push(l); LM[l.id] = l; l.n = D.lm.length; }
    CITY.places && CITY.places.push({ x: AB.x, z: AB.z, ar: AB.ar, k: 'office' }); }
  // remove city blocks that stand inside landmarks (user: a house inside the Muhammadiya aqueduct «القناطر»): collapse their vertices, no rand() involved
  { const HIDE = [[-1009, -990, -287, -263]], HIDEC = [[-55, -1622, 33]], HIDEP = [[[260.9, 329.8], [272.4, 406.5], [226.2, 413.9], [216.8, 351.9], [226.2, 341.4]], [[-993, 396], [-1034, 424], [-1059, 390], [-1052, 388], [-1010, 374]]]; // + Bab Qibli pitch (OSM way 204509243, user: a building stands inside it) // + city block on the Telecom footprint // aqueduct house; blocks standing in the new Bahra knot
    // sidewalk triangles crossing the Bab Qibli pitch go too (a footway ran straight across the field)
    scene.traverse((o) => { if (!o.userData || !o.userData.sidewalk) return; const a = o.geometry.attributes.position, pg = HIDEP[HIDEP.length - 1]; let ch = false;
      for (let t = 0; t < a.count; t += 3) { let hit = false; for (let k = 0; k < 3; k++) if (pointInPoly(a.getX(t + k), a.getZ(t + k), pg)) hit = true; if (hit) { for (let k = 0; k < 3; k++) a.setXYZ(t + k, a.getX(t), -50, a.getZ(t)); ch = true; } }
      if (ch) { a.needsUpdate = true; o.geometry.computeBoundingSphere(); } });
    // a building that only touches a hidden area is hidden whole (collapsing half of it left slanted walls), and every hidden building loses its collider
    { HIDEP.splice(HIDEP.length - 1, 0, ...NEWP); const TOUCH = [HIDEP[HIDEP.length - 1], ...NEWP]; for (const b of colliders) { if (!b.abs || !b.pts) continue; if (TOUCH.some((pg) => b.pts.some((q) => pointInPoly(q[0], q[1], pg)) || pg.some((q) => pointInPoly(q[0], q[1], b.pts)))) {
        let cx = 0, cz = 0; b.pts.forEach((q) => { cx += q[0]; cz += q[1]; }); cx /= b.pts.length; cz /= b.pts.length; HIDEP.push(b.pts.map((q) => [cx + (q[0] - cx) * 1.06, cz + (q[1] - cz) * 1.06])); } }
      for (const b of colliders) { if (!b.pts || !b.abs) continue; let cx = 0, cz = 0; b.pts.forEach((q) => { cx += q[0]; cz += q[1]; }); cx /= b.pts.length; cz /= b.pts.length;
        if (HIDE.some(([x0, x1, z0, z1]) => cx > x0 && cx < x1 && cz > z0 && cz < z1) || HIDEC.some(([x, z, r]) => (cx - x) ** 2 + (cz - z) ** 2 < r * r) || HIDEP.some((pg) => pointInPoly(cx, cz, pg))) { b.h = -100; b.hidden = true; } } }
    scene.traverse((o) => { if (!o.isMesh || o.isInstancedMesh) return; const ms = Array.isArray(o.material) ? o.material : [o.material]; if (!ms.some((m) => m && (m.map === facadeTex || m.map === roofTex))) return;
      const a = o.geometry.attributes.position; if (!a) return; o.updateMatrixWorld(); const v = new THREE.Vector3(), e = o.matrixWorld; let ch = false;
      for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(e); let hit = false; for (const [x0, x1, z0, z1] of HIDE) if (v.x > x0 && v.x < x1 && v.z > z0 && v.z < z1) hit = true; for (const [cx2, cz2, r2] of HIDEC) if ((v.x - cx2) ** 2 + (v.z - cz2) ** 2 < r2 * r2) hit = true; for (const pg of HIDEP) if (pointInPoly(v.x, v.z, pg)) hit = true;
        if (hit) { a.setXYZ(i, a.getX(i), -50, a.getZ(i)); ch = true; } }
      if (ch) { a.needsUpdate = true; o.geometry.computeBoundingSphere(); } }); }
  // neighbourhood names (user 2026-12-27 «ليش مناطق الشريعة اغلبها باسم حماة»): all OSM place=neighbourhood/suburb nodes + named residential areas as polygons + a few areas named after their OSM bus stations
  { const HD0 = {"pts":[["النصر",-1425,1694],["الشهباء",-408,-1395],["العائدين",-772,-1024],["الزنبقي",-74,-416],["باب القبلي",-1098,89],["الأندلس",-1562,576],["حي السبيل",1068,-2578],["جنوب الملعب",825,2233],["الرياضي",569,2038],["تشرين",-210,-2739],["حي عين اللوزة",-233,1684],["حارة الطب",-800,2127],["غرب المشتل",-354,2252],["شمالية",359,-687],["البارودية",720,-140],["مشاع الفروسية",1836,2067],["حي الحميدية",959,-786],["الفيحاء",898,-1577],["البعث",-64,246],["الحاضر",174,-249],["المرابط",-50,380],["باب طرابلس",-505,1101],["الدباغة",-282,251]],"polys":[["حي مشاع الأربعين",[[123,-2325],[171,-2283],[241,-2265],[320,-2250],[430,-2228],[501,-2224],[600,-2223],[730,-2219],[826,-2216],[902,-2221],[950,-2227],[990,-2233],[1014,-2238],[1070,-2249],[1158,-2272],[1221,-2296],[1277,-2323],[1374,-2364],[1443,-2392],[1493,-2405],[1533,-2411],[1606,-2410],[1663,-2400],[1742,-2374],[1800,-2340],[1858,-2292],[1933,-2213],[1955,-2197],[2039,-2263],[1813,-2437],[1483,-2609],[1091,-2786],[892,-2876],[758,-2936],[514,-3025],[442,-3025],[328,-2982],[264,-2915],[223,-2854],[204,-2815],[171,-2672],[153,-2562],[117,-2366]]],["المدينة",[[-1016,-153],[-1006,-151],[-877,-149],[-718,-124],[-612,-97],[-587,88],[-744,131],[-762,140],[-777,154],[-783,166],[-778,188],[-763,247],[-753,282],[-750,291],[-820,329],[-825,327],[-878,299],[-940,282],[-1047,261],[-1117,250],[-1109,199],[-1108,185],[-1111,147],[-1104,95],[-1141,-15],[-1142,-39],[-1043,-77],[-1029,-111],[-1016,-153]]],["الشريعة",[[770,316],[794,303],[815,286],[838,272],[976,264],[1055,264],[1111,277],[1142,286],[1174,302],[1214,328],[1255,354],[1292,383],[1312,400],[1342,415],[1368,423],[1406,422],[1462,418],[1544,414],[1539,536],[1535,558],[1536,606],[1508,692],[1485,789],[1484,793],[1450,932],[1423,1017],[1419,1038],[1418,1059],[1314,1088],[1249,1106],[1016,1116],[949,1119],[835,941],[800,875],[732,766],[694,657],[681,583],[678,509],[689,421],[732,352],[770,316]]],["الشرقية",[[204,-244],[330,-282],[515,-348],[655,-392],[710,-403],[789,-412],[1104,-313],[1150,-299],[1348,-300],[1364,-284],[1367,-261],[1343,-249],[1308,-246],[1273,-243],[1226,-231],[1190,-217],[1167,-204],[1123,-170],[1110,-160],[1101,-154],[1097,-153],[1095,-154],[1090,-157],[1085,-158],[1082,-156],[1075,-151],[1067,-137],[1037,-93],[1016,-58],[1008,-46],[1000,-38],[989,-33],[971,-29],[944,-28],[926,-24],[903,-15],[875,6],[848,30],[817,63],[796,92],[780,118],[764,140],[747,156],[733,167],[723,174],[697,194],[684,203],[670,210],[655,213],[636,214],[614,213],[587,208],[557,204],[486,199],[444,199],[396,195],[358,183],[327,167],[306,154],[295,149],[282,146],[263,145],[243,145],[195,137],[191,136],[187,131],[168,10],[207,-171],[204,-244]]],["الصابونية",[[1023,1288],[830,964],[749,969],[719,1033],[714,1010],[711,1015],[659,1029],[553,1058],[340,1116],[277,1227],[350,1406],[373,1468],[467,1516],[481,1515],[1023,1288]]],["العليليات",[[672,654],[705,748],[723,976],[714,1010],[680,1023],[622,1039],[553,1058],[520,1067],[487,1076],[438,1089],[340,1116],[285,1225],[232,1234],[298,1074],[316,952],[311,889],[286,752],[450,704],[453,703],[458,701],[500,689],[523,682],[530,680],[558,672],[578,665],[623,659],[646,657],[672,654]]],["حي الوادي",[[1231,1228],[1331,1201],[1435,1197],[1515,1207],[1622,1227],[1688,1241],[1694,1241],[1702,1243],[1715,1246],[1754,1253],[1770,1259],[1946,1296],[1954,1096],[1957,1036],[1958,1001],[1960,956],[1891,957],[1721,1002],[1719,1003],[1615,1028],[1515,1058],[1511,1059],[1424,1081],[1320,1148],[1313,1153],[1225,1209],[1220,1212],[1231,1228]]],["جنوب الملعب",[[583,2031],[755,1994],[826,1982],[854,1977],[930,1965],[1013,2255],[1012,2284],[1008,2342],[997,2457],[988,2474],[883,2502],[715,2547],[664,2356],[636,2251],[583,2031]]],["جنوب الملعب",[[602,2036],[1352,1938],[1293,2859],[805,2829],[602,2036]]],["الصحة",[[522,-679],[621,-1009],[695,-1008],[730,-992],[739,-986],[763,-957],[834,-864],[869,-808],[841,-743],[817,-747],[806,-749],[747,-730],[734,-726],[595,-682],[515,-661],[522,-679]]],["المناخ",[[263,-670],[405,-675],[476,-677],[522,-679],[515,-661],[510,-644],[458,-441],[278,-411],[263,-670]]],["التكية",[[606,-960],[392,-956],[384,-987],[383,-992],[359,-980],[318,-949],[222,-903],[314,-728],[263,-670],[522,-679],[606,-960]]]]}; CITY.hoods = HD0.pts.map(([n, x, z]) => ({ n, x, z })); CITY.hoodPolys = HD0.polys.map(([n, pts]) => ({ n, pts })); }
  // roof life (user 2026-12-27 «عالاسطحة في دشات كبير وصغير في انتيلات في خزانات مي ومازوت»): plastic water tanks, horizontal diesel tanks on legs, big + small satellite dishes facing south, TV antennas. HDr only.
  { const mg = (parts) => { let n = 0; const G = parts.map((g) => { const q = g.index ? g.toNonIndexed() : g; q.deleteAttribute('uv'); n += q.attributes.position.count; return q; });
      const P = new Float32Array(n * 3), N = new Float32Array(n * 3); let o = 0; for (const q of G) { P.set(q.attributes.position.array, o * 3); N.set(q.attributes.normal.array, o * 3); o += q.attributes.position.count; }
      const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.BufferAttribute(P, 3)); r.setAttribute('normal', new THREE.BufferAttribute(N, 3)); return r; };
    const gTank = mg([new THREE.CylinderGeometry(0.62, 0.62, 1.25, 9).translate(0, 0.75, 0), new THREE.CylinderGeometry(0.22, 0.22, 0.14, 7).translate(0, 1.44, 0), new THREE.BoxGeometry(1.4, 0.12, 1.4).translate(0, 0.06, 0)]);
    const gDsl = mg([new THREE.CylinderGeometry(0.55, 0.55, 1.9, 9).rotateZ(Math.PI / 2).translate(0, 1.05, 0), new THREE.BoxGeometry(0.08, 0.6, 1.0).translate(-0.6, 0.3, 0), new THREE.BoxGeometry(0.08, 0.6, 1.0).translate(0.6, 0.3, 0), new THREE.CylinderGeometry(0.03, 0.03, 0.9, 4).translate(0.8, 0.45, 0.35)]);
    const dish = (R) => { const prof = [], k = 6; for (let i = 0; i <= k; i++) { const t = i / k; prof.push(new THREE.Vector2(R * t, R * 0.32 * t * t)); }
      const bowl = new THREE.LatheGeometry(prof, 12).rotateX(Math.PI / 2 - 0.75).translate(0, 1.2 * (R > 0.6 ? 1.4 : 1), 0); // bowl faces +z (south) tilted up
      const H = 1.2 * (R > 0.6 ? 1.4 : 1); return mg([bowl, new THREE.CylinderGeometry(0.04, 0.05, H, 5).translate(0, H / 2, -0.1), new THREE.CylinderGeometry(0.02, 0.02, R * 1.1, 4).rotateX(-0.85).translate(0, H + R * 0.2, R * 0.45), new THREE.BoxGeometry(0.1, 0.1, 0.12).translate(0, H + R * 0.55, R * 0.85), new THREE.BoxGeometry(0.5, 0.06, 0.5).translate(0, 0.03, -0.1)]); };
    const gAnt = mg([new THREE.CylinderGeometry(0.03, 0.04, 3.4, 5).translate(0, 1.7, 0), new THREE.BoxGeometry(1.3, 0.03, 0.03).translate(0, 3.2, 0), new THREE.BoxGeometry(1.0, 0.03, 0.03).translate(0, 2.9, 0), new THREE.BoxGeometry(0.7, 0.03, 0.03).translate(0, 2.6, 0), new THREE.BoxGeometry(0.03, 0.03, 1.4).translate(0, 3.05, 0)]);
    const KIND = [[gTank, 0.5, true], [gDsl, 0.6, true], [dish(0.95), 0.4, false], [dish(0.45), 0.4, false], [gAnt, 0.5, false]], LIST = KIND.map(() => []);
    const TANK = ['#1c1c1c', '#202020', '#f0ede6', '#e8e4da', '#2f5d9c', '#d9c9a0', '#9aa1a8'], DSL = ['#8d949b', '#7b6b5a', '#a3a8ad', '#6f7a70', '#9a5a3a'], DISH = ['#eeeeee', '#e2e2e2', '#d4d4d0', '#c9ccd0'];
    const HB = [[-1009, -990, -287, -263]], HC = [[-55, -1622, 33]], HP2 = [[260.9, 329.8], [272.4, 406.5], [226.2, 413.9], [216.8, 351.9], [226.2, 341.4]];
    for (const b of colliders) { if (!b.abs || !b.pts || b.pts.length < 3 || b.hidden) continue; const w = b.x1 - b.x0, d = b.z1 - b.z0; if (w * d < 45 || w < 5 || d < 5) continue;
      let cx = 0, cz = 0; b.pts.forEach((q) => { cx += q[0]; cz += q[1]; }); cx /= b.pts.length; cz /= b.pts.length;
      if (HB.some(([a0, a1, c0, c1]) => cx > a0 && cx < a1 && cz > c0 && cz < c1) || HC.some(([x, z, r]) => (cx - x) ** 2 + (cz - z) ** 2 < r * r) || pointInPoly(cx, cz, HP2) || pointInPoly(cx, cz, [[-993, 396], [-1034, 424], [-1059, 390], [-1052, 388], [-1010, 374]])) continue;
      const a = Math.atan2(b.pts[1][1] - b.pts[0][1], b.pts[1][0] - b.pts[0][0]); const big = w * d > 160;
      const spot = (m) => { for (let t = 0; t < 7; t++) { const x = b.x0 + m + HDr() * (w - 2 * m), z = b.z0 + m + HDr() * (d - 2 * m); if (pointInPoly(x - m, z, b.pts) && pointInPoly(x + m, z, b.pts) && pointInPoly(x, z - m, b.pts) && pointInPoly(x, z + m, b.pts)) return [x, z]; } return null; };
      const put = (k, rot, col, m) => { const p = spot(m); if (p) LIST[k].push([p[0], b.h, p[1], rot, col]); };
      const nT = HDr() < 0.85 ? 1 + (HDr() < (big ? 0.6 : 0.3) ? 1 : 0) + (big && HDr() < 0.3 ? 1 : 0) : 0, tc = TANK[Math.floor(HDr() * TANK.length)];
      for (let i = 0; i < nT; i++) put(0, HDr() * 6.3, HDr() < 0.75 ? tc : TANK[Math.floor(HDr() * TANK.length)], 1.0);
      if (HDr() < 0.4) put(1, -a + (HDr() < 0.5 ? 0 : Math.PI / 2), DSL[Math.floor(HDr() * DSL.length)], 1.3);
      const sw = -0.35 + (HDr() - 0.5) * 0.5; // dishes look south-south-west (Nilesat / Arabsat)
      if (HDr() < 0.55) put(2, sw, DISH[Math.floor(HDr() * DISH.length)], 1.2);
      const nS = HDr() < 0.6 ? 1 + (HDr() < 0.45 ? 1 : 0) + (big && HDr() < 0.4 ? 1 : 0) : 0; for (let i = 0; i < nS; i++) put(3, sw + (HDr() - 0.5) * 0.3, DISH[Math.floor(HDr() * DISH.length)], 0.7);
      if (HDr() < 0.35) put(4, HDr() * 3.1, '#6b6f74', 0.8); }
    const mm = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), col = new THREE.Color(); let tot = 0;
    KIND.forEach(([g, rough, cs], k) => { const L = LIST[k]; if (!L.length) return; const m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: rough, metalness: k === 1 || k === 4 ? 0.5 : 0.1, side: k === 2 || k === 3 ? THREE.DoubleSide : THREE.FrontSide }), L.length);
      L.forEach(([x, y, z, r, c], i) => { e.set(0, r, 0); q.setFromEuler(e); mm.compose(v.set(x, y, z), q, one); m.setMatrixAt(i, mm); m.setColorAt(i, col.set(c)); });
      m.castShadow = cs; m.receiveShadow = true; m.userData.noDrape = true; scene.add(m); tot += L.length; });
    CITY.roofProps = LIST.map((l) => l.length); CITY.roofSample = LIST[2].filter((p) => Math.hypot(p[0] - 600, p[2] - 450) < 300).slice(0, 4).map((p) => p.slice(0, 3).map(Math.round)); }
  // railings on every road bridge over the Orontes (user 2026-12-27 «جسر الكيلانية ماله سور؟ وحتى الجسر يلي بودي عالشرقية», photos: stone kerb + dark wrought-iron fence with square posts + old lanterns)
  { const K = [], F = [], P = [], LP = [];
    for (const r of roads) { if (!r.p || r.p.length < 2) continue; const hw = (RW[r.c] || 6.5) / 2 + 0.5;
      for (let i = 1; i < r.p.length; i++) { const ax = r.p[i - 1][0], az = r.p[i - 1][1], dx = r.p[i][0] - ax, dz = r.p[i][1] - az, L = Math.hypot(dx, dz); if (L < 0.5) continue;
        const n = Math.ceil(L / 2), ux = dx / L, uz = dz / L, ang = Math.atan2(dx, dz);
        for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, mx = ax + dx * t, mz = az + dz * t; if (!inWater(mx, mz)) continue;
          const seg = L / n + 0.04;
          for (const s of [-1, 1]) { const px = mx - uz * hw * s, pz = mz + ux * hw * s;
            K.push([px, pz, ang, seg, 0, 0.45, 0.6]);                       // stone kerb
            F.push([px, pz, ang, seg, 1.45, 0.07, 0.09], [px, pz, ang, seg, 0.55, 0.06, 0.08]); // top + bottom rail
            for (let b = 0; b < 4; b++) { const o = (b / 4 - 0.375) * seg; F.push([px + ux * o, pz + uz * o, ang, 0.035, 0.55, 0.9, 0.035]); } // bars
            if (k % 2 === 0) P.push([px, pz, ang, 0.22, 0.45, 1.1, 0.22]);   // square post
            if (k % 8 === 0) LP.push([px, pz, ang]); } } } }
    const inst = (T, mat) => { if (!T.length) return; const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat, T.length), mm = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3();
      T.forEach(([x, z, ang, len, y, hh, w], i) => { e.set(0, ang, 0); q.setFromEuler(e); mm.compose(v.set(x, y + hh / 2, z), q, sc.set(w, hh, len)); m.setMatrixAt(i, mm); });
      m.castShadow = m.receiveShadow = true; scene.add(m); return m; };
    const iron = new THREE.MeshStandardMaterial({ color: '#1d2b24', metalness: 0.6, roughness: 0.45 });
    inst(K, new THREE.MeshStandardMaterial({ color: '#bdb3a0', roughness: 0.9 })); inst(F, iron); inst(P, iron);
    // old-style lanterns on the bridges (like the photos)
    const LT = []; for (const [x, z, ang] of LP) { LT.push([x, z, ang, 0.14, 0, 4.2, 0.14], [x, z, ang, 0.38, 4.2, 0.55, 0.38]); }
    inst(LT, iron); const glow = LP.map(([x, z, ang]) => [x, z, ang, 0.3, 4.25, 0.4, 0.3]); inst(glow, new THREE.MeshBasicMaterial({ color: '#fff1c8' }));
    CITY.bridgeRails = K.length; CITY.bridgeRailPts = K.filter((_, i) => i % 20 === 0).map(t => [t[0] | 0, t[1] | 0]); }
  // Tahrir garden: oval park with red-earth beds, pale curving paths, a round fountain plaza, a kidney-shaped paved court, a small white service building, fence
  { const PK = [[1096, 610], [1099, 617], [1086, 633], [946, 639], [938, 634], [935, 625], [950, 598], [961, 581], [978, 567], [996, 559], [1012, 556], [1029, 555], [1046, 563], [1057, 569], [1071, 580], [1096, 610]];
    const cx = 1018, cz = 600, g = new THREE.Group(), Y = 0.5;
    const shp = new THREE.Shape(); PK.forEach(([x, z], i) => (i ? shp.lineTo(x - cx, -(z - cz)) : shp.moveTo(x - cx, -(z - cz))));
    const flat = (geo, m, y) => { const o = new THREE.Mesh(geo, m); o.rotation.x = -Math.PI / 2; o.position.y = y; o.receiveShadow = true; g.add(o); return o; };
    // v2 from the municipality plan board + user («فيها كراسي حديقة كتير وهي اسمنتية وفيها اماكن زراعية»): cement paths and plazas, green planted beds with flowers and shrubs,
    // central fountain plaza with entrance axis from the road, sandy playground on the west, lawns on the east, many benches, white lattice fence on a low wall
    const X0 = 935, Z0 = 555, WW = 164, HH = 84, CW = 1024, CH = 512, R = HDr, sx = CW / WW, sz = CH / HH;
    const cv = document.createElement('canvas'); cv.width = CW; cv.height = CH; const c2 = cv.getContext('2d');
    const P = (x, z) => [(x - X0) * sx, (z - Z0) * sz];
    const poly = (pts) => { c2.beginPath(); pts.forEach(([x, z], i) => { const [a, b] = P(x, z); i ? c2.lineTo(a, b) : c2.moveTo(a, b); }); c2.closePath(); };
    const line = (pts, w, col) => { c2.strokeStyle = col; c2.lineWidth = w * sx; c2.lineCap = c2.lineJoin = 'round'; c2.beginPath(); pts.forEach(([x, z], i) => { const [a, b] = P(x, z); i ? c2.lineTo(a, b) : c2.moveTo(a, b); }); c2.stroke(); };
    const circ = (x, z, r, col) => { const [a, b] = P(x, z); c2.fillStyle = col; c2.beginPath(); c2.ellipse(a, b, r * sx, r * sz, 0, 0, Math.PI * 2); c2.fill(); };
    const CEM = '#cdc8bd', FX = 1012, FZ = 606;
    c2.fillStyle = CEM; c2.fillRect(0, 0, CW, CH);
    const INS = PK.map(([x, z]) => [FX + (x - FX) * 0.9, FZ + (z - FZ) * 0.86]);          // planted area inside a cement edge band
    poly(INS); c2.fillStyle = '#4c7a32'; c2.fill();
    for (let i = 0; i < 14000; i++) { c2.fillStyle = R() < 0.5 ? 'rgba(40,80,25,.55)' : 'rgba(120,160,70,.4)'; c2.fillRect(R() * CW, R() * CH, 2 + R() * 3, 2 + R() * 3); }
    [[1048, 588, 13, 8], [1076, 606, 11, 9], [1012, 572, 12, 6]].forEach(([x, z, rx, rz]) => { const [a, b] = P(x, z); c2.fillStyle = '#6fa043'; c2.beginPath(); c2.ellipse(a, b, rx * sx, rz * sz, 0, 0, 7); c2.fill(); });   // lawns
    const LOOP = PK.map(([x, z]) => [FX + (x - FX) * 0.78, FZ + (z - FZ) * 0.7]);
    const PATHS = [[LOOP, 3.4], [[[942, 629], [1092, 621]], 3.6], [[[FX, 640], [FX, FZ]], 6.5],
      [[[FX, FZ], [995, 588], [980, 572], [972, 562]], 3.4], [[[FX, FZ], [1030, 588], [1045, 572], [1052, 563]], 3.4],
      [[[FX, FZ], [990, 612], [968, 616], [948, 622]], 3.2], [[[FX, FZ], [1035, 612], [1062, 614], [1088, 618]], 3.2],
      [[[1048, 600], [1062, 592], [1076, 597], [1068, 612], [1052, 610], [1048, 600]], 2.8]];
    PATHS.forEach(([p, w]) => line(p, w + 0.6, '#a9a296')); PATHS.forEach(([p, w]) => line(p, w, CEM));
    circ(FX, FZ, 15.5, '#a9a296'); circ(FX, FZ, 15, CEM); circ(FX, FZ, 11, '#b9b3a8'); circ(FX, FZ, 10.4, CEM); circ(FX, FZ, 6.5, '#8d877c'); circ(FX, FZ, 6, '#d8d3c8');
    { const [a, b] = P(FX, FZ); c2.fillStyle = '#2d6fb0'; c2.beginPath(); for (let i = 0; i < 16; i++) { const r = (i % 2 ? 2.4 : 3.6) * sx, t = i / 16 * Math.PI * 2; c2.lineTo(a + Math.cos(t) * r, b + Math.sin(t) * r * sz / sx); } c2.fill(); }
    // playground (sand) on the west
    const PG = [[956, 600], [966, 592], [978, 596], [982, 607], [975, 616], [962, 617], [954, 610]];
    line([...PG, PG[0]], 2.6, CEM); poly(PG); c2.fillStyle = '#d9b07a'; c2.fill();
    for (let i = 0; i < 2500; i++) { const x = 954 + R() * 30, z = 590 + R() * 28; if (pointInPoly(x, z, PG)) { const [a, b] = P(x, z); c2.fillStyle = R() < 0.5 ? 'rgba(160,120,70,.5)' : 'rgba(240,210,160,.5)'; c2.fillRect(a, b, 2, 2); } }
    const img = c2.getImageData(0, 0, CW, CH).data, green = (x, z) => { const [a, b] = P(x, z), i = ((b | 0) * CW + (a | 0)) * 4; return img[i + 1] > img[i] + 20; };
    for (let i = 0; i < 2600; i++) { const x = X0 + R() * WW, z = Z0 + R() * HH; if (!green(x, z)) continue; const [a, b] = P(x, z); c2.fillStyle = ['#c43c6e', '#e08a2e', '#8a4bc0', '#f1d34a', '#d9483a'][(R() * 5) | 0]; c2.fillRect(a, b, 3, 3); }  // flowers
    for (let i = 0; i < 9000; i++) { const a = R() * CW, b = R() * CH; c2.fillStyle = R() < 0.5 ? 'rgba(0,0,0,.05)' : 'rgba(255,255,255,.06)'; c2.fillRect(a, b, 2, 2); }
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    { const geo = new THREE.ShapeGeometry(shp), pa = geo.attributes.position, uv = geo.attributes.uv; for (let i = 0; i < pa.count; i++) uv.setXY(i, (pa.getX(i) + cx - X0) / WW, (-pa.getY(i) + cz - Z0) / HH * -1 + 1); uv.needsUpdate = true;
      flat(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.92 }), Y); }
    // fountain basin + jets
    { const f = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.4, 0.7, 32), XM('#e2ddd2')); f.position.set(FX - cx, Y + 0.35, FZ - cz); g.add(f);
      const w = new THREE.Mesh(new THREE.CylinderGeometry(3.9, 3.9, 0.1, 32), new THREE.MeshStandardMaterial({ color: '#2f78a8', roughness: 0.05, metalness: 0.2 })); w.position.set(FX - cx, Y + 0.66, FZ - cz); g.add(w);
      const s = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.8, 1.6, 12), XM('#e9e4da')); s.position.set(FX - cx, Y + 1.2, FZ - cz); g.add(s);
      const j = new THREE.Mesh(new THREE.ConeGeometry(0.7, 3, 12, 1, true), new THREE.MeshBasicMaterial({ color: '#dff3ff', transparent: true, opacity: 0.55, depthWrite: false })); j.position.set(FX - cx, Y + 3.4, FZ - cz); j.rotation.x = Math.PI; g.add(j); }
    // entrance steps from the road
    for (let k = 0; k < 3; k++) { const st = new THREE.Mesh(new THREE.BoxGeometry(9, 0.18, 1), XM('#d8d3c8')); st.position.set(FX - cx, Y + 0.09 + k * 0.17 - 0.3, 638 - k * 0.9 - cz); g.add(st); }
    // benches: wooden slats on cement legs, many, along the paths and around the plaza, facing the path
    const BN = [];
    const along = (pts, step, off) => { for (let i = 1; i < pts.length; i++) { const [ax, az] = pts[i - 1], [bx, bz] = pts[i], L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L;
      for (let d = step / 2; d < L; d += step) for (const s of [-1, 1]) { const x = ax + ux * d - uz * off * s, z = az + uz * d + ux * off * s; if (pointInPoly(x, z, PK) && Math.hypot(x - FX, z - FZ) > 16 && !pointInPoly(x, z, PG)) BN.push([x, z, Math.atan2(ux, uz) + (s > 0 ? Math.PI / 2 : -Math.PI / 2)]); } } };
    PATHS.slice(0, 7).forEach(([p, w]) => along(p, 9, w / 2 + 0.7));
    for (let i = 0; i < 12; i++) { const t = i / 12 * Math.PI * 2 + 0.26; if (Math.abs(Math.sin(t)) > 0.97) continue; BN.push([FX + Math.cos(t) * 13, FZ + Math.sin(t) * 13, Math.atan2(-Math.cos(t), -Math.sin(t))]); }
    { const seat = new THREE.BoxGeometry(1.9, 0.08, 0.5), back = new THREE.BoxGeometry(1.9, 0.45, 0.07), leg = new THREE.BoxGeometry(0.16, 0.42, 0.5);
      const mk = (geo, mat, n) => { const m = new THREE.InstancedMesh(geo, mat, n); m.castShadow = true; m.receiveShadow = true; g.add(m); return m; };
      const n = BN.length, mS = mk(seat, XM('#9a6438'), n), mB = mk(back, XM('#9a6438'), n), mL = mk(leg, XM('#bdb7ab'), n * 2), mm = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1), v = new THREE.Vector3(), o = new THREE.Vector3();
      BN.forEach(([x, z, r], i) => { e.set(0, r, 0); q.setFromEuler(e); const bx = x - cx, bz = z - cz;
        mm.compose(v.set(bx, Y + 0.46, bz), q, one); mS.setMatrixAt(i, mm);
        o.set(0, 0, -0.24).applyQuaternion(q); mm.compose(v.set(bx + o.x, Y + 0.75, bz + o.z), q, one); mB.setMatrixAt(i, mm);
        [-0.75, 0.75].forEach((lx, k) => { o.set(lx, 0, 0).applyQuaternion(q); mm.compose(v.set(bx + o.x, Y + 0.21, bz + o.z), q, one); mL.setMatrixAt(i * 2 + k, mm); }); });
      CITY.tahrirBenches = n; }
    // shrubs + small palms in the planted beds
    { const SH = [], PL = []; for (let i = 0; i < 4000 && SH.length < 280; i++) { const x = X0 + R() * WW, z = Z0 + R() * HH; if (green(x, z) && green(x + 1.5, z) && green(x - 1.5, z) && green(x, z + 1.5) && green(x, z - 1.5)) (R() < 0.08 && PL.length < 26 ? PL : SH).push([x, z, 0.6 + R() * 0.9]); }
      const sm = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), XM('#3f6e2c'), SH.length), mm = new THREE.Matrix4(), col = new THREE.Color();
      SH.forEach(([x, z, s], i) => { mm.makeScale(s * 1.2, s * 0.8, s * 1.2).setPosition(x - cx, Y + s * 0.6, z - cz); sm.setMatrixAt(i, mm); sm.setColorAt(i, col.setHSL(0.25 + R() * 0.07, 0.45, 0.24 + R() * 0.1)); }); sm.castShadow = true; g.add(sm);
      PL.forEach(([x, z]) => { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.32, 4.5, 6), XM('#7a6248')); t.position.set(x - cx, Y + 2.25, z - cz); g.add(t);
        for (let k = 0; k < 7; k++) { const fr = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 2.6), XM('#4d7d2e')); fr.position.set(x - cx, Y + 4.4, z - cz); fr.rotation.set(0.45, k / 7 * Math.PI * 2, 0, 'YXZ'); fr.translateZ(1.1); g.add(fr); } }); }
    // playground: slide, swings, seesaw
    { const pc = XM('#e0412f'), pb = XM('#2f7fd0'), py = XM('#f2c12e'), add = (geo, m, x, y, z, ry, rx) => { const o = new THREE.Mesh(geo, m); o.position.set(x - cx, Y + y, z - cz); o.rotation.set(rx || 0, ry || 0, 0, 'YXZ'); o.castShadow = true; g.add(o); return o; };
      add(new THREE.BoxGeometry(2, 0.15, 2), pb, 964, 2, 604); [[963.2, 603.2], [964.8, 603.2], [963.2, 604.8], [964.8, 604.8]].forEach(([x, z]) => add(new THREE.CylinderGeometry(0.08, 0.08, 2), py, x, 1, z));
      add(new THREE.BoxGeometry(0.9, 0.08, 3.6), pc, 964, 1.05, 606.6, 0, 0.55);
      add(new THREE.BoxGeometry(0.1, 2.4, 0.1), py, 972, 1.2, 600).position.x -= 1.6; add(new THREE.BoxGeometry(0.1, 2.4, 0.1), py, 975.2, 1.2, 600); add(new THREE.BoxGeometry(3.4, 0.12, 0.12), py, 972.6, 2.4, 600);
      [971.8, 973.6].forEach((x) => add(new THREE.BoxGeometry(0.5, 0.06, 0.25), pc, x, 0.6, 600));
      add(new THREE.BoxGeometry(3.2, 0.1, 0.35), pb, 968, 0.5, 612, 0.3, 0.12); add(new THREE.CylinderGeometry(0.15, 0.2, 0.45), py, 968, 0.22, 612); }
    // lamp posts along the main paths
    { const lm = XM('#2a2c2e', { metalness: 0.5 }), bulb = new THREE.MeshBasicMaterial({ color: '#fff3d6' });
      [[FX - 4, 628], [FX + 4, 628], [FX - 4, 618], [FX + 4, 618], ...LOOP.filter((_, i) => i % 2 === 0)].forEach(([x, z]) => { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 3.6, 6), lm); p.position.set(x - cx, Y + 1.8, z - cz); g.add(p);
        const b = new THREE.Mesh(new THREE.SphereGeometry(0.25, 8, 6), bulb); b.position.set(x - cx, Y + 3.7, z - cz); g.add(b); }); }
    // white geometric lattice fence on a low cement wall (like the photo)
    { const fc = document.createElement('canvas'); fc.width = 256; fc.height = 128; const f2 = fc.getContext('2d'); f2.strokeStyle = '#f2f0ea'; f2.lineWidth = 6;
      f2.strokeRect(3, 3, 250, 122); for (let k = 0; k < 4; k++) { const x0 = k * 64 + 32; f2.beginPath(); f2.moveTo(x0, 4); f2.lineTo(x0, 28); f2.lineTo(x0 - 18, 46); f2.lineTo(x0 - 18, 82); f2.lineTo(x0, 100); f2.lineTo(x0, 124); f2.moveTo(x0, 28); f2.lineTo(x0 + 18, 46); f2.lineTo(x0 + 18, 82); f2.lineTo(x0, 100); f2.stroke(); f2.beginPath(); f2.moveTo(x0 - 32, 64); f2.lineTo(x0 - 18, 64); f2.moveTo(x0 + 18, 64); f2.lineTo(x0 + 32, 64); f2.stroke(); }
      const ft = new THREE.CanvasTexture(fc); ft.wrapS = THREE.RepeatWrapping; ft.colorSpace = THREE.SRGBColorSpace; const fm = new THREE.MeshStandardMaterial({ map: ft, alphaTest: 0.5, transparent: false, side: THREE.DoubleSide, roughness: 0.6 });
      fc.getContext('2d'); { const d = f2.getImageData(0, 0, 256, 128); for (let i = 0; i < d.data.length; i += 4) d.data[i + 3] = d.data[i] > 100 ? 255 : 0; f2.putImageData(d, 0, 0); ft.needsUpdate = true; }
      const pts = PK.map(([x, z]) => new THREE.Vector3(x - cx, 0, z - cz)), wm = XM('#d8d2c6');
      for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], L = a.distanceTo(b), ry = Math.atan2(b.x - a.x, b.z - a.z), mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2;
        const o = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.7, L), wm); o.position.set(mx, Y + 0.35, mz); o.rotation.y = ry; o.castShadow = true; g.add(o);
        const fg = new THREE.PlaneGeometry(L, 1.5); const uv = fg.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setX(k, uv.getX(k) * L / 2.6); const f = new THREE.Mesh(fg, fm); f.position.set(mx, Y + 1.45, mz); f.rotation.y = ry + Math.PI / 2; g.add(f);
        for (let d = 0; d < L; d += 5) { const t = d / L, pp = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.8, 0.4), wm); pp.position.set(a.x + (b.x - a.x) * t, Y + 1.25, a.z + (b.z - a.z) * t); g.add(pp); } } }
    { const b = new THREE.Mesh(new THREE.BoxGeometry(7, 3.6, 7), XM('#eeeae2')); b.position.set(990 - cx, Y + 1.8, 600 - cz); b.castShadow = true; g.add(b); const r = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.35, 7.6), XM('#d0c9bc')); r.position.set(990 - cx, Y + 3.7, 600 - cz); g.add(r); }   // small white building next to the playground (from the plan)
    const trunk = XM('#6b4a2e'), leaf = XM('#4f7a34'), pine = XM('#2f5a2a');
    [[958, 626, 0], [1090, 614, 1], [1040, 566, 0], [985, 572, 0], [1066, 628, 1], [944, 628, 1], [1078, 586, 0], [1000, 562, 0], [1025, 560, 1], [1058, 574, 0]].forEach(([x, z, p]) => { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.4, 3, 6), trunk); t.position.set(x - cx, Y + 1.5, z - cz); g.add(t);
      const c = p ? new THREE.Mesh(new THREE.ConeGeometry(2.6, 8, 8), pine) : new THREE.Mesh(new THREE.IcosahedronGeometry(3.2, 1), leaf); c.position.set(x - cx, Y + (p ? 6.5 : 5), z - cz); c.castShadow = true; g.add(c); });
    g.position.set(cx, 0, cz); scene.add(g);
    // clear the old generic trees / clutter of the park so the new layout reads like the photo
    scene.traverse((o) => { if (!o.isInstancedMesh || o.instanceMatrix.usage === THREE.DynamicDrawUsage) return; const m = new THREE.Matrix4(), p = new THREE.Vector3(); let ch = false;
      for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); p.setFromMatrixPosition(m); if (Math.abs(p.x - cx) < 90 && Math.abs(p.z - cz) < 50 && pointInPoly(p.x, p.z, PK)) { o.setMatrixAt(i, new THREE.Matrix4().makeScale(0, 0, 0)); ch = true; } }
      if (ch) o.instanceMatrix.needsUpdate = true; });
    CITY.places && CITY.places.push({ x: cx, z: cz, ar: 'حديقة التحرير', k: 'park' });
  }

  // ===== realistic vehicles (user 2026-12-27: «بدي سيارات واقعية», «حطلنا موتورات وبسكليتات»), hard-surface style:
  // rounded extruded bodies with wheel arches + tumblehome, glass, door gaps, handles, mirrors, grille, plates, lathe tyres + spoked rims,
  // emissive head/tail lights (vertex colour > 1 glows), paint takes the instance colour only where aPaint = 1
  const VP = []; // parts of the vehicle being built: [geometry, colour, paint, taper]
  const vPart = (g, c, paint = 0, taper = 1) => VP.push([g, c, paint, taper]);
  const vBox = (w, h, d, x, y, z, c, paint = 0, taper = 1) => vPart(new THREE.BoxGeometry(w, h, d).translate(x, y, z), c, paint, taper);
  const vCyl = (r, d, x, y, z, c, seg = 10) => vPart(new THREE.CylinderGeometry(r, r, d, seg).rotateX(Math.PI / 2).translate(x, y, z), c, 0, 0);
  const vExtrude = (shape, depth, c, paint, bev, curveSegments = 6) => { const g = new THREE.ExtrudeGeometry(shape, { depth, curveSegments, bevelEnabled: bev > 0, bevelSize: bev, bevelThickness: bev * 1.2, bevelSegments: 2 }); g.translate(0, 0, -depth / 2); vPart(g, c, paint); };
  const polyShape = (pts) => { const s = new THREE.Shape(); pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); return s; };
  const LIT = new THREE.Color(3.2, 3.1, 2.8), TAILC = new THREE.Color(2.6, 0.18, 0.12), AMB = new THREE.Color(2.6, 1.4, 0.2), CHROME = '#d5d9de', DARK = '#141518', TYRE = '#18191b';
  function vWheel(x, y, z, r, w, rimC = '#c3c7cc', spokes = 5) {
    const t = r * 0.64, pts = [[t, -w / 2], [r * 0.9, -w / 2 - 0.005], [r, -w * 0.3], [r * 1.01, 0], [r, w * 0.3], [r * 0.9, w / 2 + 0.005], [t, w / 2]].map(([a, b]) => new THREE.Vector2(a, b));
    vPart(new THREE.LatheGeometry(pts, 14).rotateX(Math.PI / 2).translate(x, y, z), TYRE, 0, 0);
    const side = Math.sign(z) || 1;
    vCyl(t, w * 0.9, x, y, z, rimC, 12); vCyl(t * 0.3, w * 0.96, x, y, z, '#5c6066', 8);
    for (let i = 0; i < spokes; i++) { const a = (i + 0.5) / spokes * Math.PI * 2; vPart(new THREE.BoxGeometry(t * 0.42, t * 0.42, 0.02).translate(Math.cos(a) * t * 0.6 + x, Math.sin(a) * t * 0.6 + y, z + side * w * 0.46), '#2a2d31', 0, 0); }
  }
  function vBuild(belt, k) { // merge parts; taper (tumblehome) narrows everything above the belt line
    const pos = [], col = [], paint = [];
    VP.forEach(([g, c, p, tp]) => { const n = g.index ? g.toNonIndexed() : g, a = n.attributes.position, cc = c.isColor ? c : new THREE.Color(c);
      for (let i = 0; i < a.count; i++) { let x = a.getX(i), y = a.getY(i), z = a.getZ(i); if (tp && y > belt) z *= 1 - (y - belt) * k; pos.push(x, y, z); col.push(cc.r, cc.g, cc.b); paint.push(p); } });
    VP.length = 0;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('aPaint', new THREE.Float32BufferAttribute(paint, 1));
    g.computeVertexNormals(); return g;
  }
  function sedanGeo(taxi) {
    const W = 1.66, body = taxi ? '#f2c200' : '#ffffff', s = new THREE.Shape();
    s.moveTo(2.24, 0.36); s.lineTo(2.27, 0.62); s.quadraticCurveTo(2.25, 0.84, 1.9, 0.87); s.lineTo(1.0, 0.96); s.lineTo(0.26, 1.38); s.quadraticCurveTo(0.05, 1.46, -0.2, 1.46);
    s.lineTo(-0.85, 1.45); s.quadraticCurveTo(-1.06, 1.44, -1.16, 1.37); s.lineTo(-1.62, 1.0); s.lineTo(-2.1, 0.96); s.quadraticCurveTo(-2.3, 0.93, -2.29, 0.7); s.lineTo(-2.24, 0.36);
    s.lineTo(-1.86, 0.36); s.absarc(-1.38, 0.33, 0.47, Math.PI, 0, true); s.lineTo(0.9, 0.36); s.absarc(1.38, 0.33, 0.47, Math.PI, 0, true); s.lineTo(2.24, 0.36);
    vExtrude(s, W - 0.24, body, 1, 0.1);
    vExtrude(polyShape([[1.07, 1.0], [0.32, 1.47], [-0.92, 1.47], [-1.22, 1.45], [-1.7, 1.08], [-1.62, 0.99]]), W + 0.02, '#16202a', 0, 0);   // glasshouse
    vBox(0.1, 0.5, W + 0.05, -0.32, 1.22, 0, body, 1); vBox(0.08, 0.36, W + 0.05, -1.5, 1.14, 0, body, 1);                                     // B + C pillars
    vBox(0.08, 0.36, W + 0.05, 0.98, 1.1, 0, body, 1);
    [0.96, -0.3, -1.5].forEach((x) => vBox(0.022, 0.56, W + 0.03, x, 0.68, 0, DARK));                                                          // door gaps
    [0.32, -0.92].forEach((x) => vBox(0.17, 0.04, W + 0.045, x, 0.86, 0, CHROME));                                                              // handles
    vBox(4.4, 0.035, W + 0.035, -0.05, 0.97, 0, CHROME);                                                                                        // window trim
    [1, -1].forEach((sd) => vBox(0.2, 0.12, 0.16, 0.86, 1.04, sd * (W / 2 + 0.1), body, 1, 0));                                                  // mirrors
    vBox(0.9, 0.46, W - 0.1, 1.38, 0.56, 0, '#0d0d0f'); vBox(0.9, 0.46, W - 0.1, -1.38, 0.56, 0, '#0d0d0f');                                     // arch liners
    vBox(4.3, 0.05, W - 0.2, 0, 0.32, 0, '#0d0d0f');
    vBox(0.06, 0.15, 0.9, 2.33, 0.6, 0, '#1b1c1f'); vBox(0.065, 0.025, 0.9, 2.335, 0.66, 0, CHROME);                                              // grille
    vBox(4.7, 0.13, W + 0.06, 0, 0.4, 0, '#2b2c2f');                                                                                            // bumper strip
    [1, -1].forEach((sd) => { vBox(0.06, 0.12, 0.34, 2.3, 0.72, sd * 0.58, LIT); vBox(0.05, 0.06, 0.08, 2.31, 0.72, sd * 0.8, AMB);
      vBox(0.06, 0.14, 0.36, -2.31, 0.76, sd * 0.56, TAILC); });
    vBox(0.02, 0.12, 0.44, 2.37, 0.5, 0, '#f4f4f4'); vBox(0.02, 0.12, 0.44, -2.3, 0.56, 0, '#f4f4f4');                                            // plates
    [[1.38, 1], [1.38, -1], [-1.38, 1], [-1.38, -1]].forEach(([x, sd]) => vWheel(x, 0.33, sd * (W / 2 - 0.08), 0.34, 0.22));
    if (taxi) { vBox(0.55, 0.2, 0.9, -0.3, 1.66, 0, '#ffffff'); vBox(0.57, 0.06, 0.92, -0.3, 1.57, 0, '#1a1a1a'); vBox(0.56, 0.08, 0.91, -0.3, 1.66, 0, '#e8b400'); }
    return vBuild(0.97, 0.3);
  }
  function vanGeo() { // Hama servees: white minivan with the blue band
    const W = 1.96, s = new THREE.Shape();
    s.moveTo(2.8, 0.4); s.lineTo(2.85, 0.92); s.quadraticCurveTo(2.82, 1.17, 2.55, 1.26); s.lineTo(2.0, 1.96); s.quadraticCurveTo(1.86, 2.16, 1.6, 2.17); s.lineTo(-2.6, 2.2);
    s.quadraticCurveTo(-2.82, 2.2, -2.82, 2.0); s.lineTo(-2.82, 0.4); s.lineTo(-2.35, 0.4); s.absarc(-1.85, 0.36, 0.5, Math.PI, 0, true); s.lineTo(1.35, 0.4); s.absarc(1.85, 0.36, 0.5, Math.PI, 0, true); s.lineTo(2.8, 0.4);
    vExtrude(s, W - 0.24, '#f4f4f0', 1, 0.1);
    vExtrude(polyShape([[2.64, 1.34], [2.09, 2.04], [-2.62, 2.06], [-2.94, 2.0], [-2.94, 1.38], [-2.6, 1.34]]), W + 0.02, '#16202a', 0, 0);
    [1.6, 0.3, -1.2, -2.5].forEach((x) => vBox(0.12, 0.72, W + 0.05, x, 1.7, 0, '#f4f4f0', 1));
    vBox(5.75, 0.2, W + 0.035, 0, 1.13, 0, '#2d7fb8');
    [1.75, 0.95, -0.7].forEach((x) => vBox(0.022, 0.75, W + 0.03, x, 0.75, 0, DARK)); vBox(2.0, 0.03, W + 0.03, -0.1, 1.34, 0, '#888');           // doors + slide rail
    [1, -1].forEach((sd) => vBox(0.22, 0.16, 0.16, 2.2, 1.45, sd * (W / 2 + 0.11), '#1b1c1f', 0, 0));
    vBox(1.0, 0.5, W - 0.1, 1.85, 0.6, 0, '#0d0d0f'); vBox(1.0, 0.5, W - 0.1, -1.85, 0.6, 0, '#0d0d0f'); vBox(5.4, 0.05, W - 0.2, 0, 0.36, 0, '#0d0d0f');
    vBox(0.06, 0.22, 1.1, 2.92, 0.7, 0, '#1b1c1f'); vBox(5.9, 0.16, W + 0.06, 0, 0.45, 0, '#2b2c2f');
    [1, -1].forEach((sd) => { vBox(0.06, 0.16, 0.38, 2.9, 0.92, sd * 0.68, LIT); vBox(0.06, 0.34, 0.16, -2.93, 0.95, sd * 0.78, TAILC); });
    vBox(0.02, 0.12, 0.44, 2.97, 0.55, 0, '#f4f4f4'); vBox(0.02, 0.12, 0.44, -2.94, 0.62, 0, '#f4f4f4');
    [[1.85, 1], [1.85, -1], [-1.85, 1], [-1.85, -1]].forEach(([x, sd]) => vWheel(x, 0.36, sd * (W / 2 - 0.1), 0.36, 0.24));
    return vBuild(1.34, 0.12);
  }
  function motoGeo() { // street motorbike + rider (helmet, jacket), facing +x
    vWheel(0.72, 0.31, 0, 0.31, 0.12, '#8d939a', 6); vWheel(-0.66, 0.31, 0, 0.31, 0.14, '#8d939a', 6);
    vExtrude(polyShape([[0.55, 0.52], [0.25, 0.9], [-0.15, 0.92], [-0.45, 0.78], [-0.75, 0.82], [-0.85, 0.7], [-0.4, 0.5], [0.1, 0.42]]), 0.24, '#ffffff', 1, 0.04);   // tank / fairing (paint)
    vBox(0.62, 0.08, 0.26, -0.45, 0.86, 0, '#1b1b1d');                                                          // seat
    vBox(0.42, 0.3, 0.26, -0.02, 0.4, 0, '#3a3d42'); vCyl(0.07, 0.3, -0.05, 0.36, 0, '#9aa0a6', 8);               // engine block
    vPart(new THREE.CylinderGeometry(0.035, 0.05, 0.9, 6).rotateZ(Math.PI / 2 + 0.12).translate(-0.4, 0.32, 0.15), CHROME, 0, 0); // exhaust
    [0.06, -0.06].forEach((z) => vPart(new THREE.CylinderGeometry(0.022, 0.022, 0.62, 6).rotateZ(-0.38).translate(0.62, 0.6, z), '#b0b4b8', 0, 0)); // forks
    vBox(0.05, 0.04, 0.62, 0.5, 0.94, 0, '#222'); vBox(0.08, 0.1, 0.12, 0.62, 0.86, 0, LIT); vBox(0.04, 0.06, 0.1, -0.86, 0.72, 0, TAILC);
    vBox(0.08, 0.04, 0.16, 0.74, 0.62, 0, '#ffffff', 1);                                                        // front mudguard
    // rider
    vBox(0.3, 0.5, 0.36, -0.28, 1.17, 0, '#2c3440'); vPart(new THREE.SphereGeometry(0.15, 10, 8).translate(-0.18, 1.56, 0), '#1d1f24', 0, 0); vBox(0.06, 0.08, 0.2, -0.06, 1.56, 0, '#3b5d7a', 0, 0);
    [0.13, -0.13].forEach((z) => { vPart(new THREE.CylinderGeometry(0.05, 0.05, 0.62, 6).rotateZ(1.15).translate(0.12, 1.12, z * 1.6), '#2c3440', 0, 0);
      vPart(new THREE.CylinderGeometry(0.065, 0.065, 0.45, 6).rotateZ(1.4).translate(-0.12, 0.86, z * 1.4), '#2e3a52', 0, 0); vPart(new THREE.CylinderGeometry(0.06, 0.06, 0.42, 6).rotateZ(-0.35).translate(0.08, 0.6, z * 1.5), '#2e3a52', 0, 0); });
    return vBuild(9, 0);
  }
  function bikeGeo() { // bicycle + rider
    vWheel(0.55, 0.34, 0, 0.34, 0.05, '#cfd3d8', 0); vWheel(-0.52, 0.34, 0, 0.34, 0.05, '#cfd3d8', 0);
    [[0, 0.34, 0], [0.55, 0.34, 0]].forEach(() => 0);
    const tube = (x1, y1, x2, y2, r, c) => { const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy); vPart(new THREE.CylinderGeometry(r, r, L, 6).rotateZ(Math.atan2(dy, dx) - Math.PI / 2).translate((x1 + x2) / 2, (y1 + y2) / 2, 0), c, 1, 0); };
    tube(-0.02, 0.36, 0.42, 0.8, 0.025, '#ffffff'); tube(-0.02, 0.36, -0.12, 0.82, 0.025, '#ffffff'); tube(-0.12, 0.8, 0.42, 0.8, 0.022, '#ffffff');
    tube(-0.52, 0.34, -0.02, 0.36, 0.018, '#ffffff'); tube(-0.52, 0.34, -0.12, 0.8, 0.018, '#ffffff'); tube(0.55, 0.34, 0.44, 0.92, 0.02, '#ffffff');
    vBox(0.04, 0.03, 0.5, 0.42, 0.95, 0, '#222'); vBox(0.2, 0.05, 0.1, -0.13, 0.86, 0, '#1b1b1d'); vCyl(0.06, 0.04, -0.02, 0.36, 0, '#777', 8);
    vBox(0.26, 0.5, 0.32, -0.08, 1.15, 0, '#ffffff', 0, 0); vPart(new THREE.SphereGeometry(0.11, 10, 8).translate(0.02, 1.52, 0), '#c99b7a', 0, 0); vPart(new THREE.SphereGeometry(0.115, 10, 6, 0, Math.PI * 2, 0, 1.4).translate(0.0, 1.56, 0), '#222', 0, 0);
    [0.1, -0.1].forEach((z) => { vPart(new THREE.CylinderGeometry(0.04, 0.04, 0.5, 6).rotateZ(1.0).translate(0.2, 1.12, z * 1.5), '#c99b7a', 0, 0);
      vPart(new THREE.CylinderGeometry(0.055, 0.055, 0.42, 6).rotateZ(1.2).translate(0.0, 0.86, z), '#2e3a52', 0, 0); vPart(new THREE.CylinderGeometry(0.05, 0.05, 0.42, 6).rotateZ(-0.2).translate(0.06, 0.55, z * 1.3), '#2e3a52', 0, 0); });
    return vBuild(9, 0);
  }
  const vehMat = () => { const m = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.2, clearcoat: 0.9, clearcoatRoughness: 0.1 });
    m.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aPaint; varying vec3 vLP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLP = position;')
        .replace('#include <color_vertex>', 'vColor = vec3(1.0);\n#ifdef USE_COLOR\nvColor *= color;\n#endif\n#ifdef USE_INSTANCING_COLOR\nvColor *= mix(vec3(1.0), instanceColor.rgb, aPaint);\n#endif');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLP;')
        .replace('#include <map_fragment>', '#include <map_fragment>\n{ float n = fract(sin(dot(floor(vLP * 22.0), vec3(12.99, 78.23, 37.72))) * 43758.5); float dirt = (1.0 - smoothstep(0.25, 0.75, vLP.y)) * (0.55 + 0.45 * n); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.55, 0.47, 0.37), dirt * 0.45); }')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += max(vColor.rgb - 1.0, 0.0) * 0.9;'); };
    m.customProgramCacheKey = () => 'hdveh'; return m; };
  const GEO_HI = [sedanGeo(false), sedanGeo(true), vanGeo(), motoGeo()], GEO_LO = vehMeshes.slice(0, 4).map((m) => m.geometry);
  GEO_LO.forEach((g) => { if (!g.attributes.aPaint) g.setAttribute('aPaint', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(1), 1)); });
  vehMeshes.slice(0, 4).forEach((m) => { m.material = vehMat(); });
  // motorbikes: varied paint (they were all white)
  { const MC = ['#c0392b', '#1d1d1d', '#2a4a8a', '#e8e8e8', '#d35400', '#5a6b4a'], m = vehMeshes[3]; for (let i = 0; i < m.count; i++) m.setColorAt(i, new THREE.Color(MC[(HDr() * MC.length) | 0])); m.instanceColor.needsUpdate = true; }
  // bicycles: own instanced mesh + state (HDr only, so the city's rand() order never changes), ride near the kerb
  const BIKE_N = 90, BIKE_GEO = bikeGeo(), bikes = new THREE.InstancedMesh(BIKE_GEO, vehMat(), BIKE_N), bikeState = [];
  bikes.castShadow = true; bikes.frustumCulled = false; bikes.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  { const BC = ['#c0392b', '#27ae60', '#2e86c1', '#f1c40f', '#ecf0f1', '#8e44ad', '#1d1d1d'];
    for (let i = 0; i < BIKE_N; i++) { const r = centreRoads[(HDr() * centreRoads.length) | 0]; bikeState.push({ r, d: HDr() * r.total, dir: HDr() < 0.5 ? 1 : -1, v: 3.5 + HDr() * 3, ph: HDr() * 6 }); bikes.setColorAt(i, new THREE.Color(BC[(HDr() * BC.length) | 0])); } }
  scene.add(bikes); animRoots.add(bikes);
  const _bm = new THREE.Matrix4(), _bp = new THREE.Vector3(), _bq = new THREE.Quaternion(), _be = new THREE.Euler(), _bs = new THREE.Vector3(1, 1, 1);
  function updateBikes(dt) {
    if (!bikes.visible) return;
    for (let n = 0; n < BIKE_N; n++) {
      const c = bikeState[n]; c.d += c.v * c.dir * dt; if (c.d > c.r.total || c.d < 0) { c.dir *= -1; c.d = clamp(c.d, 0, c.r.total); }
      const L = c.r.len; let k = 1; while (k < L.length - 1 && L[k] < c.d) k++;
      const a = c.r.p[k - 1], b = c.r.p[k], t = (c.d - L[k - 1]) / ((L[k] - L[k - 1]) || 1), dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
      const lane = (c.r.c === 3 ? 6.2 : 4.0) * c.dir;
      _bp.set(lerp(a[0], b[0], t) + (-dz / l) * lane, 0.2, lerp(a[1], b[1], t) + (dx / l) * lane);
      _be.set(Math.sin(S.t * 2 + c.ph) * 0.03, Math.atan2(-dz * c.dir, dx * c.dir), 0); _bq.setFromEuler(_be); _bm.compose(_bp, _bq, _bs); bikes.setMatrixAt(n, _bm);
    }
    bikes.instanceMatrix.needsUpdate = true;
  }
  // LOD: the detailed model is drawn only for the vehicles near the camera (HI_N per kind), the simple one for the rest
  const HI_N = 48, HI_R2 = 260 * 260, ZERO = new THREE.Matrix4().makeScale(0, 0, 0).elements;
  const hiMeshes = vehMeshes.slice(0, 4).map((m, k) => { const h = new THREE.InstancedMesh(GEO_HI[k], m.material, HI_N); h.count = 0; h.castShadow = true; h.frustumCulled = false;
    h.instanceMatrix.setUsage(THREE.DynamicDrawUsage); h.setColorAt(0, new THREE.Color(1, 1, 1)); scene.add(h); animRoots.add(h); return h; });
  // ---- more servees + «طرطيرات» (user 2026-12-27 «كتر طرطيرات وسرافيس»): own HDr state like the bicycles, so rand() order never changes
  function tukGeo() { // Syrian three-wheel cargo motorbike (طرطيرة), facing +x: motorbike front, bench seat, canvas roof, painted cargo bed with produce
    vWheel(1.32, 0.28, 0, 0.28, 0.12, '#8d939a', 5); vWheel(-0.75, 0.3, 0.66, 0.3, 0.16, '#8d939a', 5); vWheel(-0.75, 0.3, -0.66, 0.3, 0.16, '#8d939a', 5);
    [0.06, -0.06].forEach((z) => vPart(new THREE.CylinderGeometry(0.025, 0.025, 0.7, 6).rotateZ(-0.35).translate(1.22, 0.6, z), '#b0b4b8', 0, 0));
    vExtrude(polyShape([[1.25, 0.5], [1.12, 1.0], [0.88, 1.05], [0.8, 0.5]]), 0.5, '#ffffff', 1, 0.03);          // front fairing (paint)
    vBox(0.05, 0.04, 0.75, 1.08, 1.12, 0, '#222'); vBox(0.08, 0.12, 0.16, 1.2, 0.95, 0, LIT);
    vBox(1.1, 0.18, 0.5, 0.45, 0.42, 0, '#3a3d42'); vBox(0.5, 0.12, 0.9, 0.42, 0.72, 0, '#2a2420');                // engine + bench
    vBox(0.08, 0.4, 0.9, 0.12, 0.98, 0, '#2a2420');                                                                   // backrest
    [[0.95, 0.5], [0.95, -0.5], [0.08, 0.5], [0.08, -0.5]].forEach(([x, z]) => vBox(0.04, 1.2, 0.04, x, 1.35, z, '#555'));
    vBox(1.0, 0.05, 1.15, 0.5, 1.96, 0, '#c9b38a');                                                                    // canvas roof
    vBox(1.75, 0.08, 1.4, -0.82, 0.62, 0, '#3a3d42');                                                                  // bed floor
    vBox(1.75, 0.4, 0.05, -0.82, 0.86, 0.68, '#ffffff', 1); vBox(1.75, 0.4, 0.05, -0.82, 0.86, -0.68, '#ffffff', 1); vBox(0.05, 0.4, 1.4, -1.68, 0.86, 0, '#ffffff', 1); vBox(0.05, 0.5, 1.4, 0.04, 0.9, 0, '#ffffff', 1);
    vBox(0.06, 0.12, 0.12, -1.71, 0.7, 0.55, TAILC); vBox(0.06, 0.12, 0.12, -1.71, 0.7, -0.55, TAILC); vBox(0.02, 0.12, 0.36, -1.72, 0.85, 0, '#f4f4f4');
    [[-0.45, 0.32, '#d9822b'], [-0.45, -0.32, '#4f8a2b'], [-1.15, 0.32, '#c0392b'], [-1.15, -0.32, '#d9822b']].forEach(([x, z, c]) => { vBox(0.6, 0.32, 0.55, x, 0.82, z, '#a8834e'); vBox(0.56, 0.08, 0.5, x, 1.0, z, c); }); // crates of produce
    vBox(0.28, 0.5, 0.34, 0.45, 1.05, 0, '#3a4a5a', 0, 0); vPart(new THREE.SphereGeometry(0.12, 10, 8).translate(0.5, 1.45, 0), '#c99b7a', 0, 0); vBox(0.22, 0.08, 0.22, 0.5, 1.56, 0, '#e8e8e8', 0, 0);
    [0.13, -0.13].forEach((z) => vPart(new THREE.CylinderGeometry(0.045, 0.045, 0.6, 6).rotateZ(1.2).translate(0.78, 1.1, z * 1.6), '#3a4a5a', 0, 0));
    return vBuild(5, 0);
  }
  const EXTRA = [{ g: vanGeo(), n: 90, v: [7, 12], l3: 3.6 * 1.1, l2: 2.3 * 1.1, cols: ['#ffffff'] },
    { g: tukGeo(), n: 110, v: [5, 9], l3: 4.8, l2: 3.0, cols: ['#2e6fb5', '#2e6fb5', '#c0392b', '#2a8a4a', '#e0a020', '#4aa0c8', '#e8e8e8'] }].map((K) => {
    const m = new THREE.InstancedMesh(K.g, vehMat(), K.n), st = []; m.castShadow = true; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < K.n; i++) { const r = HDr() < 0.8 ? centreRoads[(HDr() * centreRoads.length) | 0] : carRoads[(HDr() * carRoads.length) | 0]; st.push({ r, d: HDr() * r.total, dir: HDr() < 0.5 ? 1 : -1, v: K.v[0] + HDr() * (K.v[1] - K.v[0]) }); m.setColorAt(i, new THREE.Color(K.cols[(HDr() * K.cols.length) | 0])); }
    scene.add(m); animRoots.add(m); return { m, st, K }; });
  function updateExtra(dt) {
    for (const { m, st, K } of EXTRA) { if (!m.visible) continue;
      for (let n = 0; n < st.length; n++) { const c = st[n]; c.d += c.v * c.dir * dt; if (c.d > c.r.total || c.d < 0) { c.dir *= -1; c.d = clamp(c.d, 0, c.r.total); }
        const L = c.r.len; let k = 1; while (k < L.length - 1 && L[k] < c.d) k++;
        const a = c.r.p[k - 1], b = c.r.p[k], t = (c.d - L[k - 1]) / ((L[k] - L[k - 1]) || 1), dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, lane = (c.r.c === 3 ? K.l3 : K.l2) * c.dir;
        _bp.set(lerp(a[0], b[0], t) + (-dz / l) * lane, 0.2, lerp(a[1], b[1], t) + (dx / l) * lane); if (TER.on) _bp.y += terH(_bp.x, _bp.z);
        _be.set(0, Math.atan2(-dz * c.dir, dx * c.dir), 0); _bq.setFromEuler(_be); _bm.compose(_bp, _bq, _bs); m.setMatrixAt(n, _bm); }
      m.instanceMatrix.needsUpdate = true; } }
  // servees stand on «المرابط» (user: people board there and the servees queue one behind the other); street = OSM way 112110657 (one-way, northbound), near «موقف حي الشريعة»
  { const Q = new THREE.InstancedMesh(EXTRA[0].K.g, vehMat(), 8), mm = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
    const A = [-35, 404], Bp = [-41, 318], dx = Bp[0] - A[0], dz = Bp[1] - A[1], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, rx = -uz, rz = ux; // right-hand kerb when driving north
    const side = rx > 0 ? 1 : -1, ox = rx * side * 4.4, oz = rz * side * 4.4;
    for (let i = 0; i < 8; i++) { const d = 8 + i * 6.6; v.set(A[0] + ux * d + ox, 0.2, A[1] + uz * d + oz); if (TER.on) v.y += terH(v.x, v.z); e.set(0, Math.atan2(-uz, ux) + Math.PI, 0); q.setFromEuler(e); mm.compose(v, q, one); Q.setMatrixAt(i, mm); Q.setColorAt(i, new THREE.Color('#ffffff')); }
    Q.castShadow = true; Q.userData.noDrape = true; scene.add(Q);
    const g = new THREE.Group(), hx = A[0] + ux * 66 + rx * side * 7.6, hz = A[1] + uz * 66 + rz * side * 7.6; g.position.set(hx, TER.on ? terH(hx, hz) : 0, hz); g.rotation.y = Math.atan2(-uz, ux);
    const st = XM('#4a5560', { metalness: 0.6, roughness: 0.4 }); const B = (w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y + h / 2, z); o.castShadow = true; g.add(o); return o; };
    [-4, 4].forEach((x) => { B(0.15, 2.8, 0.15, st, x, 0, 0.9); B(0.15, 2.6, 0.15, st, x, 0, -0.9); }); B(9, 0.12, 2.4, XM('#2d7fb8'), 0, 2.8, 0); B(8, 0.08, 0.5, XM('#8a6a44'), 0, 0.5, 0.5); B(8, 1.6, 0.05, XM('#9fb6c8', { transparent: true, opacity: 0.45 }), 0, 0.9, 1.0);
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(6, 0.75), new THREE.MeshStandardMaterial({ map: nameTex('موقف سرافيس المرابط', '#ffffff', '#1d5f99', 768, 96), })); sg.position.set(0, 3.35, -1.25); sg.rotation.y = Math.PI; g.add(sg); const sg2 = sg.clone(); sg2.position.z = 1.25; sg2.rotation.y = 0; g.add(sg2);
    // waiting people (simple, merged)
    for (let i = 0; i < 9; i++) { const c = ['#2c3e50', '#7f1d1d', '#e8e8e8', '#1f5f4a', '#3b3b3b', '#5a3e7a', '#c9b38a'][i % 7]; vBox(0.32, 0.8, 0.22, 0, 0.4, 0, '#2e3a52', 0, 0); vBox(0.38, 0.62, 0.26, 0, 1.11, 0, c, 0, 0); vPart(new THREE.SphereGeometry(0.12, 8, 6).translate(0, 1.56, 0), '#c99b7a', 0, 0);
      const pm = new THREE.Mesh(vBuild(5, 0), vehMat()); pm.position.set(-3.6 + i * 0.85 + (HDr() - 0.5) * 0.3, 0, -1.6 - HDr() * 0.8); pm.rotation.y = Math.PI / 2 + (HDr() - 0.5) * 1.2; pm.castShadow = true; g.add(pm); }
    scene.add(g); CITY.places.push({ x: hx, z: hz, ar: 'موقف سرافيس المرابط', k: 'bus' }); CITY.serveesStand = [Math.round(hx), Math.round(hz)]; }
  let vehHi = false;
  function vehDetail(hi) { vehHi = hi; hiMeshes.forEach((h) => { h.visible = hi; }); }
  function vehLOD() {
    if (!vehHi) return;
    const cx = camera.position.x, cz = camera.position.z;
    vehMeshes.slice(0, 4).forEach((m, k) => { const h = hiMeshes[k], A = m.instanceMatrix.array, HA = h.instanceMatrix.array, C = m.instanceColor && m.instanceColor.array, HC = h.instanceColor.array; let j = 0;
      for (let i = 0; i < m.count; i++) { const o = i * 16, dx = A[o + 12] - cx, dz = A[o + 14] - cz;
        if (j < HI_N && dx * dx + dz * dz < HI_R2) { for (let e = 0; e < 16; e++) HA[j * 16 + e] = A[o + e]; if (C) { HC[j * 3] = C[i * 3]; HC[j * 3 + 1] = C[i * 3 + 1]; HC[j * 3 + 2] = C[i * 3 + 2]; } j++; A.set(ZERO, o); } }
      h.count = j; h.instanceMatrix.needsUpdate = true; h.instanceColor.needsUpdate = true; m.instanceMatrix.needsUpdate = true; });
  }

  // ===== setup (runs once, before the first frame)
  const t0 = performance.now();
  scene.children.forEach((o) => { if (o.isSprite && o.position.y > 500) o.visible = false; }); // the old sprite clouds: the sky shader draws real clouds now
  // small solid props for walking mode (user: «قادر يمر بالمجسمات هي غلط», «لازم يطلع اذا في طلعة»): oriented boxes of every static mesh / instance
  // up to 30 m wide, recorded before batching merges them; low ones (kerbs, steps, benches) can be stepped onto, tall ones block
  { const G = new Map(), L = [], m4 = new THREE.Matrix4(), mw = new THREE.Matrix4(), bb = new THREE.Box3(), c = new THREE.Vector3(), ex = new THREE.Vector3(), ez = new THREE.Vector3(), ey = new THREE.Vector3();
    const add = (geo, M) => { if (!geo.boundingBox) geo.computeBoundingBox(); bb.copy(geo.boundingBox); if (bb.isEmpty()) return;
      ex.set(M.elements[0], M.elements[1], M.elements[2]); ey.set(M.elements[4], M.elements[5], M.elements[6]); ez.set(M.elements[8], M.elements[9], M.elements[10]);
      const sx = Math.hypot(ex.x, ex.z), sz = Math.hypot(ez.x, ez.z), syy = ey.y; if (sx < 1e-4 || sz < 1e-4 || Math.abs(ex.y) > 0.3 * ex.length() || Math.abs(ez.y) > 0.3 * ez.length()) return;
      const hx = (bb.max.x - bb.min.x) / 2 * sx, hz = (bb.max.z - bb.min.z) / 2 * sz; if (hx > 15 || hz > 15 || hx * hz < 0.004) return;
      bb.getCenter(c).applyMatrix4(M); const hy = (bb.max.y - bb.min.y) / 2 * Math.abs(syy); if (hy < 0.06) return;
      const y0 = c.y - hy, y1 = c.y + hy, gh = groundH(c.x, c.z); if (y0 > gh + 3.2 || y1 < gh + 0.12) return;
      const e = [c.x, c.z, ex.x / sx, ex.z / sx, hx, hz, y0, y1, ez.x / sz, ez.z / sz], i = L.length; L.push(e);
      const R = Math.hypot(hx, hz); for (let gx = Math.floor((c.x - R) / 8); gx <= Math.floor((c.x + R) / 8); gx++) for (let gz = Math.floor((c.z - R) / 8); gz <= Math.floor((c.z + R) / 8); gz++) { const k = gx + ',' + gz; let a = G.get(k); if (!a) G.set(k, (a = [])); a.push(i); } };
    scene.updateMatrixWorld(true);
    scene.traverse((o) => { if (!o.isMesh || o === sky || o.isSkinnedMesh || o.userData.noCollide || moving(o)) return; const m = o.material; if (Array.isArray(m) || m.transparent || m.isShaderMaterial || m.isMeshBasicMaterial) return;
      if (o.isInstancedMesh) { if (o.instanceMatrix.usage === THREE.DynamicDrawUsage || o.count > 60000) return; for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m4); mw.multiplyMatrices(o.matrixWorld, m4); add(o.geometry, mw); } }
      else add(o.geometry, o.matrixWorld); });
    CITY.props = { G, L }; }
  const B = batch(); const CH = chunkInstances(); collect(); materials();
  const info = { batched: B, chunks: CH, items: items.length, ms: Math.round(performance.now() - t0) };
  console.log('HD setup', info);

  // ===== per quality step
  function apply(q) {
    const t = tier(), R = RANGE[t];
    scene.fog.density = R[4]; camera.far = R[0] + 300; camera.updateProjectionMatrix();
    renderer.shadowMap.enabled = t >= 2 && !(WEAK && t < 3);
    renderer.shadowMap.autoUpdate = false;
    PP.on = t >= 2;
    REF.on = t >= 3;
    if (REF.on && !REF.rt) { REF.rt = new THREE.WebGLRenderTarget(512, 288, { type: THREE.HalfFloatType }); REF.tex.value = REF.rt.texture; }
    REF.str.value = REF.on ? 1 : 0;
    UNI.uInt.value = t >= 1 ? 1 : 0;
    dust.visible = t >= 1;
    sun.shadow.mapSize.set(t >= 3 ? 2048 : 1024, t >= 3 ? 2048 : 1024);
    basePR = renderer.getPixelRatio(); applyPR(); // setQuality just set the base ratio; dynamic resolution scales it
    vehDetail(t >= 3 || (t === 2 && !TOUCH)); bikes.visible = t >= 1; EXTRA[0].m.visible = EXTRA[1].m.visible = t >= 1;
    stream(true);
  }

  let sf = 0;
  const _sunP = new THREE.Vector3();
  function render(dt) {
    UNI.uTime.value += dt; skyMat.uniforms.uT.value = UNI.uTime.value; dust.material.uniforms.uCam.value.copy(camera.position); dust.material.uniforms.uPx.value = renderer.getPixelRatio(); mistM.uniforms.uPx.value = renderer.getPixelRatio();
    if ((sf++ & 7) === 0) stream(false);
    updateBlob(); nightTick(); dynRes(dt); updateBikes(dt); updateExtra(dt); if (dt > 0) vehLOD();
    const t = tier();
    // the sun's shadow map: every frame on high, every 2nd frame below (it follows the plane)
    if (renderer.shadowMap.enabled) renderer.shadowMap.needsUpdate = t >= 3 || (sf & 1) === 0;
    if (REF.on && (sf & 1) === 0) { const sh = renderer.shadowMap.needsUpdate; renderer.shadowMap.needsUpdate = false; if (!renderReflection()) REF.str.value = 0; else REF.str.value = 1; renderer.shadowMap.needsUpdate = sh; }
    // speed blur strength follows the speed (boost), the same at any frame rate; off for players who asked for less motion
    const want = REDUCED || S.state !== 'fly' || S.cd > 0 ? 0 : clamp((S.speed - 50) / 30, 0, 1) * 0.06;
    PP.blur = lerp(PP.blur, want, 1 - Math.exp(-6 * dt));
    if (!PP.on) { renderer.setRenderTarget(null); renderer.render(scene, camera); return; }
    ppSize();
    renderer.setRenderTarget(PP.rt); renderer.render(scene, camera);
    brightM.uniforms.t.value = PP.rt.texture; brightM.uniforms.px.value.set(1 / PP.w, 1 / PP.h); pass(brightM, PP.a);
    blur2(PP.a, PP.b, PP.a.width, PP.a.height);
    blurM.uniforms.t.value = PP.a.texture; blurM.uniforms.dir.value.set(0, 0); pass(blurM, PP.c); blur2(PP.c, PP.d, PP.c.width, PP.c.height); blur2(PP.c, PP.d, PP.c.width, PP.c.height);
    compM.uniforms.t.value = PP.rt.texture; compM.uniforms.b1.value = PP.a.texture; compM.uniforms.b2.value = PP.c.texture;
    compM.uniforms.uBlur.value = PP.blur; compM.uniforms.uExp.value = renderer.toneMappingExposure; compM.uniforms.uAsp.value = PP.w / PP.h; compM.uniforms.uBloom.value = 1;
    { const sp = _sunP.copy(camera.position).addScaledVector(SUN_DIR, 2000).project(camera), vis = sp.z < 1 && Math.abs(sp.x) < 1.6 && Math.abs(sp.y) < 1.6 ? 1 - Math.max(Math.abs(sp.x), Math.abs(sp.y)) / 1.6 : 0;
      compM.uniforms.uSun.value.set(sp.x * 0.5 + 0.5, sp.y * 0.5 + 0.5, (1 - NT.on) * vis * (Q.cur === 'high' ? 1 : 0.7)); }
    pass(compM, null);
  }
  // ===== night mode (user 2026-12-27 «عملي وضع ليلي»): moonlight, dark sky with stars + moon, lit windows, glowing street lamps with light pools, a warm street light around the player
  const NT = { on: 0, pools: null, day: null, pl: null };
  NT.pl = new THREE.PointLight('#ffcf8f', 0, 60, 1.4); scene.add(NT.pl);
  function night(on) {
    on = on ? 1 : 0; if (!NT.day) NT.day = { sc: sun.color.clone(), si: sun.intensity, hs: hemi.color.clone(), hg: hemi.groundColor.clone(), hi: hemi.intensity, fog: scene.fog.color.clone(), ex: renderer.toneMappingExposure, ei: scene.environmentIntensity == null ? 1 : scene.environmentIntensity };
    NT.on = on; const d = NT.day; skyMat.uniforms.uNight.value = on; UNI.uNight.value = on;
    if (on) { sun.color.set('#9fb3ff'); sun.intensity = 0.42; hemi.color.set('#3a4a70'); hemi.groundColor.set('#2a2420'); hemi.intensity = 0.38; scene.fog.color.set('#0d1424'); scene.environmentIntensity = 0.14; renderer.toneMappingExposure = d.ex * 1.1; }
    else { sun.color.copy(d.sc); sun.intensity = d.si; hemi.color.copy(d.hs); hemi.groundColor.copy(d.hg); hemi.intensity = d.hi; scene.fog.color.copy(d.fog); scene.environmentIntensity = d.ei; renderer.toneMappingExposure = d.ex; }
    dust.visible = !on; NT.pl.intensity = on ? 18 : 0;
    const LH = CITY.lampH; if (LH && LH.material) { const ms = Array.isArray(LH.material) ? LH.material : [LH.material]; ms.forEach((m) => { if (m.emissive) { m.emissive.set(on ? '#ffd29a' : '#000000'); m.emissiveIntensity = on ? 3 : 1; } }); }
    if (on && !NT.pools && LH) { const n = LH.count, cv = document.createElement('canvas'); cv.width = cv.height = 128; const c2 = cv.getContext('2d'), gr = c2.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,214,150,.85)'); gr.addColorStop(0.45, 'rgba(255,190,110,.35)'); gr.addColorStop(1, 'rgba(255,170,90,0)'); c2.fillStyle = gr; c2.fillRect(0, 0, 128, 128);
      const pm = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: true, polygonOffset: true, polygonOffsetFactor: -4 }), n);
      const m4 = new THREE.Matrix4(), v = new THREE.Vector3(), o = new THREE.Matrix4();
      for (let i = 0; i < n; i++) { LH.getMatrixAt(i, m4); v.set(0, 0, -2).applyMatrix4(m4); o.makeScale(16, 1, 16).setPosition(v.x, groundH(v.x, v.z) + 0.12, v.z); pm.setMatrixAt(i, o); }
      pm.frustumCulled = false; pm.renderOrder = 2; scene.add(pm); NT.pools = pm; }
    if (NT.pools) NT.pools.visible = !!on;
  }
  function nightTick() { if (!NT.on) return; const p = S.state === 'menu' ? camera.position : S.pos; NT.pl.position.set(p.x, groundH(p.x, p.z) + 9, p.z); }
  const state = () => ({ q: Q.cur, pr: +renderer.getPixelRatio().toFixed(2), dr: DR.scale, vis: items.filter((i) => i.vis).length + '/' + items.length, pp: PP.on, refl: REF.on, info });
  window.__hd = { cars: carState, bikes: bikeState,  state, items, stream, animRoots };
  return { night, isNight: () => !!NT.on, apply, render, state, dr: () => DR.scale, fog: () => RANGE[tier()][4] };
})();
