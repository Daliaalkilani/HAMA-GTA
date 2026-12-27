// سماء حماة — free-flight over a 3D Hama built from OpenStreetMap data.
// Controls: MPU-6050 on Arduino Uno over Web Serial ("roll,pitch,button\n"), or keyboard.
/* global THREE, HAMA */
'use strict';
const D = HAMA;
// the game is no longer tied to any school (user 2026-12-27): drop the old school landmark (campus, logo, start point)
D.lm = D.lm.filter((l) => l.id !== 'school');
const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (() => { let s = 12345; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();

// ---------- quality ----------
const Q = { level: localGet('hq', 'auto') };
// weak school laptops (e.g. Celeron N4020, 2 threads, 4 GB, no real graphics card) get the «lite» mode by themselves
const WEAK = !(matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window) && ((navigator.hardwareConcurrency || 4) <= 2 || (navigator.deviceMemory || 8) <= 4);
function localGet(k, d) { try { return localStorage.getItem('hama_' + k) || d; } catch (e) { return d; } }
function localSet(k, v) { try { localStorage.setItem('hama_' + k, v); } catch (e) {} }
const HIGH = () => Q.cur === 'high';
const TOUCH = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window;

// ---------- renderer / scene ----------
const canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: !WEAK, powerPreference: 'high-performance' });
// if the graphics card drops the picture (black screen on weak laptops), keep the page alive, let three.js rebuild it and lower the quality one step
let ctxLost = 0;
canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); ctxLost++; const o = document.getElementById('ctxmsg'); if (o) o.style.display = 'flex'; }, false);
canvas.addEventListener('webglcontextrestored', () => { const o = document.getElementById('ctxmsg'); if (o) o.style.display = 'none'; try { setQuality(ctxLost > 1 || Q.cur === 'mid' ? 'low' : 'mid'); } catch (e) {} }, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const FOG = new THREE.Color('#dfe4e9'); // HD: afternoon haze (was golden-hour #e9c9a0)
scene.fog = new THREE.FogExp2(FOG, 0.00042);
const camera = new THREE.PerspectiveCamera(62, 16 / 9, 2, 9000);

function setQuality(q) {
  Q.cur = q;
  // phones: render at a share of the REAL screen pixels (low 55%, mid 80%, high 100%); before, phones started at 0.7 CSS px = a quarter of the screen = blurry
  const d = window.devicePixelRatio || 1, sw = screen.width, sh = screen.height;
  let pr = Math.min(d, q === 'high' ? 1.5 : q === 'mid' ? 1 : q === 'low' ? 0.7 : 0.55);
  if (TOUCH && sw && sh) { const phys = (innerWidth > innerHeight ? Math.max(sw, sh) : Math.min(sw, sh)) * d; pr = Math.min(2.5, phys * (q === 'high' ? 1 : q === 'mid' ? 0.8 : q === 'low' ? 0.55 : 0.45) / Math.max(innerWidth, 1)); }
  renderer.setPixelRatio(pr);
  renderer.shadowMap.enabled = q === 'mid' || q === 'high';
  sun.shadow.mapSize.set(q === 'high' ? 2048 : 1024, q === 'high' ? 2048 : 1024);
  if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
  scene.traverse((o) => { if (o.material) { const m = Array.isArray(o.material) ? o.material : [o.material]; m.forEach((x) => (x.needsUpdate = true)); } });
  resize();
  // HD streaming + graphics for this quality step (how far the city is drawn, haze, shadows, bloom, reflections, dynamic resolution)
  if (typeof HD !== 'undefined') HD.apply(q);
}
function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);

// ---------- light & sky (golden hour) ----------
const SUN_DIR = new THREE.Vector3(-0.7, 0.62, 0.42).normalize();   // afternoon sun in the west-south-west (HD)
const sun = new THREE.DirectionalLight('#fff0da', 3.0);
sun.castShadow = true;
sun.shadow.camera.left = -420; sun.shadow.camera.right = 420;
sun.shadow.camera.top = 420; sun.shadow.camera.bottom = -420;
sun.shadow.camera.near = 10; sun.shadow.camera.far = 2600;
sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.8;
scene.add(sun, sun.target);
const hemi = new THREE.HemisphereLight('#bcd3f0', '#a08060', 1.15);
scene.add(hemi);

const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { sunDir: { value: SUN_DIR }, uT: { value: 0 }, uNight: { value: 0 } },
  vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); vec4 p = modelViewMatrix*vec4(position,1.); gl_Position = projectionMatrix*p; gl_Position.z = gl_Position.w; }',
  // HD sky (2026-12-27): clear afternoon blue + drifting cumulus and streaky cirrus clouds drawn in the shader (no textures, works offline)
  fragmentShader: `varying vec3 vD; uniform vec3 sunDir; uniform float uT; uniform float uNight;
    float h31(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,37.719))) * 43758.5453); }
    float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
    float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h21(i), h21(i+vec2(1.,0.)), f.x), mix(h21(i+vec2(0.,1.)), h21(i+vec2(1.,1.)), f.x), f.y); }
    float fbm(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += a * n2(p); p = p * 2.03 + vec2(1.7, 9.2); a *= .5; } return s; }
    void main(){ vec3 d = normalize(vD); float h = d.y;
      vec3 top = vec3(.16,.40,.80), mid = vec3(.50,.69,.92), hor = vec3(.86,.88,.90);
      vec3 c = mix(hor, mid, smoothstep(0.,.2,h)); c = mix(c, top, smoothstep(.2,.75,h));
      float s = max(dot(d, sunDir), 0.);
      c += vec3(1.,.82,.6)*pow(s,6.)*.3 + vec3(1.,.96,.88)*pow(s,1400.)*7.;
      float cv = 0.;
      if (h > 0.0) { vec2 uv = d.xz / (h + .12) * 1.3 + vec2(uT * .004, uT * .002);
        float cu = fbm(uv * 1.2), ci = fbm(uv * vec2(.6, 3.5) + 5.);
        float cov = smoothstep(.5, .78, cu) * smoothstep(0., .12, h), cir = smoothstep(.56, .86, ci) * .45 * smoothstep(.05, .3, h);
        vec3 cc = mix(vec3(.74,.77,.84), vec3(1.,.99,.96), smoothstep(.5, .92, cu)) + vec3(1.,.86,.62) * pow(s, 4.) * .45;
        c = mix(c, cc, max(cov, cir)); cv = max(cov, cir); }
      c = mix(vec3(.80,.79,.74), c, smoothstep(-.06,.02,h));
      if (uNight > 0.001) { // night mode: dark blue sky, stars, moon, dim clouds
        vec3 nc = mix(vec3(.05,.07,.12), vec3(.008,.014,.04), smoothstep(0.,.55,h));
        vec3 sd = d * 260.; float st = step(.9965, h31(floor(sd))) * smoothstep(.02,.2,h) * (1. - cv) * (.6 + .4 * sin(uT * 2. + h31(floor(sd)) * 40.));
        nc += vec3(.9,.92,1.) * st + vec3(.95,.95,1.) * smoothstep(.99955,.9997, s) * 1.6 + vec3(.25,.3,.45) * pow(s, 60.) * .25;
        nc = mix(nc, vec3(.06,.07,.1), cv * .85); nc = mix(vec3(.03,.035,.05), nc, smoothstep(-.06,.02,h));
        c = mix(c, nc, uNight); }
      gl_FragColor = vec4(c,0.); }` // alpha 0 = sky: the HD post pass shows it as painted (not tone mapped)
});
const sky = new THREE.Mesh(new THREE.SphereGeometry(4200, 32, 16), skyMat);
sky.renderOrder = -1; sky.frustumCulled = false;
scene.add(sky);

// clouds: soft sprites
(function clouds() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 128;
  const g = cv.getContext('2d');
  for (let i = 0; i < 14; i++) {
    const x = 30 + rand() * 68, y = 50 + rand() * 30, r = 18 + rand() * 22;
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, 'rgba(255,245,235,.85)'); gr.addColorStop(1, 'rgba(255,245,235,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false, opacity: 0.85, color: '#ffe6cc' });
  for (let i = 0; i < 26; i++) {
    const s = new THREE.Sprite(mat);
    const a = rand() * Math.PI * 2, d = 1800 + rand() * 3500;
    s.position.set(Math.cos(a) * d, 650 + rand() * 500, Math.sin(a) * d);
    const sc = 700 + rand() * 900; s.scale.set(sc, sc * 0.45, 1);
    scene.add(s);
  }
})();

// ---------- procedural textures ----------
function canvasTex(w, h, draw, repeat) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  return t;
}
function noise(g, w, h, n, a, cols) {
  for (let i = 0; i < n; i++) { g.fillStyle = cols[(rand() * cols.length) | 0]; g.globalAlpha = a * rand(); g.fillRect(rand() * w, rand() * h, 1 + rand() * 3, 1 + rand() * 3); }
  g.globalAlpha = 1;
}
// facade atlas: 8 x 8 cells of (one window, one floor); white-ish so vertex colour tints it
const CELL = 64;
const WIN = []; // facade atlas windows [x0,y0,x1,y1 (cell-local, from bottom), lit, shutter] per cell, for the fake-interior shader
const facadeTex = canvasTex(CELL * 8, CELL * 8, (g, w, h) => {
  g.fillStyle = '#f4efe6'; g.fillRect(0, 0, w, h);
  noise(g, w, h, 9000, 0.25, ['#d8cbb5', '#fffaf0', '#c9b9a0']);
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
    const x = c * CELL, y = r * CELL, k = rand();
    g.fillStyle = 'rgba(120,100,80,.18)'; g.fillRect(x, y + CELL - 4, CELL, 4); // floor slab line
    if (k < 0.12) { WIN[r * 8 + c] = [0, 0, 0, 0, 0, 1]; continue; } // blank wall
    const ww = 26 + rand() * 14, wh = 30 + rand() * 6, wx = x + (CELL - ww) / 2, wy = y + 12;
    g.fillStyle = '#5a4a3a'; g.fillRect(wx - 2, wy - 2, ww + 4, wh + 4);
    const lit = rand() < 0.16;
    const gl = g.createLinearGradient(0, wy, 0, wy + wh);
    gl.addColorStop(0, lit ? '#ffd9a0' : '#6f8fb0'); gl.addColorStop(1, lit ? '#f0a860' : '#2e4258');
    g.fillStyle = gl; g.fillRect(wx, wy, ww, wh);
    const shut = rand() < 0.45; WIN[r * 8 + c] = [(wx - x) / CELL, 1 - (wy + wh - y) / CELL, (wx + ww - x) / CELL, 1 - (wy - y) / CELL, lit ? 1 : 0, shut ? 1 : 0];
    if (shut) { g.fillStyle = rand() < 0.5 ? '#3f6f8f' : '#7a5a3a'; for (let i = 0; i < 5; i++) g.fillRect(wx, wy + i * wh / 5, ww, wh / 10); } // shutters
    else { g.fillStyle = '#4a3a2a'; g.fillRect(wx + ww / 2 - 1, wy, 2, wh); }
    if (rand() < 0.3) { g.fillStyle = '#ddd'; g.fillRect(wx + ww - 10, wy + wh - 12, 14, 10); g.fillStyle = '#999'; g.fillRect(wx + ww - 8, wy + wh - 10, 10, 2); } // AC unit
    if (rand() < 0.35) { g.fillStyle = 'rgba(60,50,40,.85)'; g.fillRect(x + 4, wy + wh - 2, CELL - 8, 3); for (let i = x + 6; i < x + CELL - 4; i += 5) g.fillRect(i, wy + wh - 12, 1.5, 11); } // balcony rail
  }
}, true);
const facadeEmis = canvasTex(CELL * 8, CELL * 8, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); }, true);
// old city stone with black/white ablaq bands
const stoneTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#e8dcc4'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 16) for (let x = (y / 16) % 2 ? -12 : 0; x < w; x += 26) {
    const dark = (y / 16) % 6 === 5 && rand() < 0.8;
    g.fillStyle = dark ? '#3c3a38' : ['#e6d8bd', '#d9c8a8', '#efe3cb', '#cdb894'][(rand() * 4) | 0];
    g.fillRect(x + 1, y + 1, 24, 14);
  }
  noise(g, w, h, 4000, 0.3, ['#8a7a60', '#fff']);
  g.fillStyle = '#4b3b2b'; g.fillRect(100, 150, 40, 70); g.fillStyle = '#6b4a2a'; g.fillRect(104, 154, 32, 66); // door
  g.fillStyle = '#2a3440'; g.fillRect(30, 60, 22, 30); g.fillRect(190, 60, 22, 30);
}, true);
const roofTex = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#d2c6b2'; g.fillRect(0, 0, w, h); noise(g, w, h, 3000, 0.5, ['#b8ab96', '#e6dccb', '#a89a84']); }, true);
const groundTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#cdb896'; g.fillRect(0, 0, w, h); noise(g, w, h, 12000, 0.35, ['#b9a27c', '#ddc9a6', '#a8936e', '#9aa070']); }, true);
groundTex.repeat.set(120, 120);
const pavedTex = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#b9b0a2'; g.fillRect(0, 0, w, h); noise(g, w, h, 4000, 0.4, ['#a39a8c', '#cfc6b6', '#9a9184']); }, true);
const grassTex = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#6f9a4a'; g.fillRect(0, 0, w, h); noise(g, w, h, 6000, 0.6, ['#5a8a3a', '#86ad5a', '#4f7a34']); }, true);
const asphaltTex = canvasTex(64, 256, (g, w, h) => {
  g.fillStyle = '#4a4a4c'; g.fillRect(0, 0, w, h); noise(g, w, h, 2500, 0.4, ['#3a3a3c', '#5c5c5e']);
  g.fillStyle = '#d8d0b0'; g.fillRect(1, 0, 2, h); g.fillRect(w - 3, 0, 2, h);
  g.fillStyle = '#e8e0c0'; for (let y = 0; y < h; y += 64) g.fillRect(w / 2 - 1.5, y, 3, 34);
}, true);

// ---------- ground ----------
const ground = new THREE.Mesh(new THREE.PlaneGeometry(14000, 14000), new THREE.MeshLambertMaterial({ map: groundTex }));
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
scene.add(ground);

// castle tell: Hama citadel is a big teardrop mound (real OSM outline) with a flat park on top
// (aerial photos: dirt track along the rim, red-earth circle, ring gardens, grid of paths, green slopes with yellow flowers)
const castle = (() => {
  const p = D.castle; let cx = 0, cz = 0; p.forEach((q) => { cx += q[0]; cz += q[1]; }); cx /= p.length; cz /= p.length;
  let rx = 0, rz = 0; p.forEach((q) => { rx = Math.max(rx, Math.abs(q[0] - cx)); rz = Math.max(rz, Math.abs(q[1] - cz)); });
  // radius of the real outline in each direction (ray cast from the centre), 180 samples
  const NA = 180, rad = new Float32Array(NA);
  for (let k = 0; k < NA; k++) {
    const a = (k / NA) * Math.PI * 2, dx = Math.cos(a), dz = Math.sin(a); let best = 0;
    for (let i = 0; i < p.length; i++) { const A = p[i], B = p[(i + 1) % p.length];
      const ex = B[0] - A[0], ez = B[1] - A[1], den = dx * ez - dz * ex; if (Math.abs(den) < 1e-9) continue;
      const t = ((A[0] - cx) * ez - (A[1] - cz) * ex) / den, u = ((A[0] - cx) * dz - (A[1] - cz) * dx) / den;
      if (t > 0 && u >= 0 && u <= 1) best = Math.max(best, t); }
    rad[k] = best || Math.max(rx, rz);
  }
  return { cx, cz, rx: rx * 1.05, rz: rz * 1.05, H: 40, rad, NA, R: Math.max(rx, rz) * 1.15 };
})();
function castleD(x, z) { // 1 = on the real outline
  const dx = x - castle.cx, dz = z - castle.cz; let a = Math.atan2(dz, dx); if (a < 0) a += Math.PI * 2;
  const f = (a / (Math.PI * 2)) * castle.NA, i = Math.floor(f) % castle.NA, j = (i + 1) % castle.NA, t = f - Math.floor(f);
  return Math.hypot(dx, dz) / (castle.rad[i] * (1 - t) + castle.rad[j] * t);
}
// ---------- real terrain (SRTM heights relative to the local Orontes water level, see terrain.py) ----------
// heights live on a 20 m grid; terH() interpolates on exactly the same triangles as the terrain mesh, so everything sits on the ground.
// TER.on stays false while the city is being built (all placement code works on flat ground), then drapeTerrain() lifts the whole scene.
const TER = (() => { const b = atob(window.HAMA_TERRAIN), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return { a, n: 481, s: 20, o: -4800, on: false, off: true }; })();
function terH(x, z) {
  if (TER.off) return 0;
  const n = TER.n, fx = clamp((x - TER.o) / TER.s, 0, n - 1.0001), fz = clamp((z - TER.o) / TER.s, 0, n - 1.0001), i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, a = TER.a;
  const A = a[j * n + i], B = a[(j + 1) * n + i], C = a[(j + 1) * n + i + 1], Dd = a[j * n + i + 1];
  const h = u + v <= 1 ? A + (Dd - A) * u + (B - A) * v : C + (B - C) * (1 - u) + (Dd - C) * (1 - v);
  return h / 4 - 12;
}
function groundH(x, z) { return castleH(x, z) + (TER.on ? terH(x, z) : 0); }
function castleH(x, z) {
  if (Math.abs(x - castle.cx) > castle.R * 1.3 || Math.abs(z - castle.cz) > castle.R * 1.3) return 0;
  const d = castleD(x, z);
  if (d >= 1.08) return 0;
  const t = clamp((1.08 - d) / 0.3, 0, 1);
  return castle.H * t * t * (3 - 2 * t) + (d < 0.78 ? Math.sin(x * 0.05) * Math.cos(z * 0.04) * 0.8 * (0.78 - d) : 0);
}
// park texture for the whole mound, drawn from the real outline
const castleTex = (() => {
  const S = 1024, W = castle.R * 2.4, toC = (x, z) => [((x - castle.cx) / W + 0.5) * S, ((z - castle.cz) / W + 0.5) * S];
  const cv = document.createElement('canvas'); cv.width = cv.height = S; const c = cv.getContext('2d');
  const outline = (k) => { c.beginPath(); for (let i = 0; i <= castle.NA; i++) { const a = (i / castle.NA) * Math.PI * 2, r = castle.rad[i % castle.NA] * k; const q = toC(castle.cx + Math.cos(a) * r, castle.cz + Math.sin(a) * r); i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); } c.closePath(); };
  c.fillStyle = '#6f9a3c'; c.fillRect(0, 0, S, S);
  let sd = 7; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  // slopes: green grass with yellow flower patches
  for (let i = 0; i < 2600; i++) { const x = rnd() * S, y = rnd() * S; c.fillStyle = rnd() < 0.45 ? 'rgba(206,214,60,.55)' : rnd() < 0.5 ? 'rgba(70,120,40,.5)' : 'rgba(150,190,60,.45)'; c.beginPath(); c.arc(x, y, 3 + rnd() * 9, 0, 7); c.fill(); }
  // dirt track along the rim
  outline(0.86); c.lineWidth = 16; c.strokeStyle = '#a0673f'; c.stroke();
  // plateau: mixed earth and lawn
  outline(0.8); c.fillStyle = '#6b6a3a'; c.fill(); c.save(); outline(0.8); c.clip();
  for (let i = 0; i < 1600; i++) { const x = rnd() * S, y = rnd() * S; c.fillStyle = ['rgba(150,90,55,.45)', 'rgba(45,95,40,.55)', 'rgba(110,140,60,.45)'][i % 3]; c.beginPath(); c.arc(x, y, 3 + rnd() * 10, 0, 7); c.fill(); }
  const P = (u, v) => toC(castle.cx + u * castle.rx, castle.cz + v * castle.rz);
  // big lawn on the west, red-earth circle in the middle-north, ring gardens and a grid of paths in the south
  let q = P(-0.25, 0.15); c.fillStyle = '#3f8a35'; c.beginPath(); c.ellipse(q[0], q[1], S * 0.09, S * 0.12, 0.4, 0, 7); c.fill();
  q = P(0.05, -0.3); c.fillStyle = '#b8552e'; c.beginPath(); c.arc(q[0], q[1], S * 0.065, 0, 7); c.fill();
  c.strokeStyle = '#c9b48f'; c.lineWidth = 5; c.beginPath(); c.arc(q[0], q[1], S * 0.075, 0, 7); c.stroke();
  for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; c.beginPath(); c.moveTo(q[0] + Math.cos(a) * S * 0.075, q[1] + Math.sin(a) * S * 0.075); c.lineTo(q[0] + Math.cos(a) * S * 0.12, q[1] + Math.sin(a) * S * 0.12); c.stroke(); }
  [[0.35, 0.25, 0.05], [0.25, -0.05, 0.035], [0.15, 0.5, 0.03], [-0.1, 0.55, 0.03], [0.4, 0.5, 0.03]].forEach(([u, v, r]) => { const o = P(u, v); c.lineWidth = 4; for (const k of [1, 0.6]) { c.beginPath(); c.arc(o[0], o[1], S * r * k, 0, 7); c.stroke(); } });
  c.lineWidth = 4; for (let k = -3; k <= 3; k++) { let a1 = P(-0.45, 0.38 + k * 0.06), a2 = P(0.5, 0.38 + k * 0.06); if (k >= -1) { c.beginPath(); c.moveTo(a1[0], a1[1]); c.lineTo(a2[0], a2[1]); c.stroke(); } a1 = P(-0.4 + (k + 3) * 0.13, 0.25); a2 = P(-0.4 + (k + 3) * 0.13, 0.62); c.beginPath(); c.moveTo(a1[0], a1[1]); c.lineTo(a2[0], a2[1]); c.stroke(); }
  for (let i = 0; i < 14; i++) { const a = rnd() * 7, r = rnd() * 0.6; const o = P(Math.cos(a) * r, Math.sin(a) * r), o2 = P(Math.cos(a + 1.2) * r * 0.8, Math.sin(a + 1.2) * r * 0.8); c.beginPath(); c.moveTo(o[0], o[1]); c.quadraticCurveTo((o[0] + o2[0]) / 2 + 30, (o[1] + o2[1]) / 2, o2[0], o2[1]); c.stroke(); }
  c.restore();
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return { t, W };
})();
(function buildTell() {
  const N = 120, R = 40, pos = [], idx = [], uv = [];
  for (let r = 0; r <= R; r++) for (let a = 0; a <= N; a++) {
    const d = (r / R) * 1.12, ang = (a / N) * Math.PI * 2, rr = castle.rad[Math.round((a / N) * castle.NA) % castle.NA];
    const x = castle.cx + Math.cos(ang) * d * rr, z = castle.cz + Math.sin(ang) * d * rr;
    pos.push(x, groundH(x, z) - (r === R ? 0.5 : 0), z); uv.push((x - castle.cx) / castleTex.W + 0.5, 1 - ((z - castle.cz) / castleTex.W + 0.5));
  }
  for (let r = 0; r < R; r++) for (let a = 0; a < N; a++) {
    const i = r * (N + 1) + a, j = i + N + 1;
    idx.push(i, i + 1, j, i + 1, j + 1, j);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: castleTex.t }));
  m.receiveShadow = true; scene.add(m);
})();

// ---------- flat polygons (parks, water) ----------
function polyMesh(list, mat, y) {
  const pos = [], uv = [];
  for (const p of list) {
    if (p.length < 3) continue;
    const c = p.map((q) => new THREE.Vector2(q[0], q[1]));
    if (c[0].equals(c[c.length - 1])) c.pop();
    let tris; try { tris = THREE.ShapeUtils.triangulateShape(c, []); } catch (e) { continue; }
    for (const t of tris) for (const k of [t[0], t[2], t[1]]) { pos.push(c[k].x, y, c[k].y); uv.push(c[k].x / 12, c[k].y / 12); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true; scene.add(m); return m;
}
if (D.lu) polyMesh(D.lu, new THREE.MeshLambertMaterial({ map: pavedTex, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -0.5, polygonOffsetUnits: -1 }), 0.03);
polyMesh(D.g.filter((p) => !inCastle(p[0])), new THREE.MeshLambertMaterial({ map: grassTex, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }), 0.06);
function inCastle(q) { return groundH(q[0], q[1]) > 0.5; }

// ---------- ribbons (roads, river) ----------
function ribbon(lines, widthOf, y, mat, vScale) {
  const pos = [], uv = [], idx = [];
  let n = 0;
  for (const L of lines) {
    const p = L.p, w = widthOf(L) / 2; let v = 0;
    for (let i = 0; i < p.length; i++) {
      const a = p[Math.max(i - 1, 0)], b = p[Math.min(i + 1, p.length - 1)];
      let dx = b[0] - a[0], dz = b[1] - a[1]; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
      if (i > 0) v += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]) / vScale;
      const yy = y + groundH(p[i][0], p[i][1]);
      pos.push(p[i][0] - dz * w, yy, p[i][1] + dx * w, p[i][0] + dz * w, yy, p[i][1] - dx * w);
      uv.push(0, v, 1, v);
      if (i > 0) { const k = n + i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); }
    }
    n += p.length * 2;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  mat.side = THREE.DoubleSide;
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true; scene.add(m); return m;
}
const RW = { 3: 15, 2: 10, 1: 6.5 };
const roads = D.r.map(([p, c]) => ({ p, c }));
const roadMat = (o) => new THREE.MeshLambertMaterial({ map: asphaltTex, polygonOffset: true, polygonOffsetFactor: -2 - o, polygonOffsetUnits: -4 - o * 2 });
ribbon(roads.filter((r) => r.c === 1), (r) => RW[r.c], 0.12, roadMat(0), 40);
ribbon(roads.filter((r) => r.c === 2), (r) => RW[r.c], 0.16, roadMat(1), 28);
ribbon(roads.filter((r) => r.c === 3), (r) => RW[r.c], 0.2, roadMat(2), 22);

// the Orontes (العاصي)
const waterMat = new THREE.MeshStandardMaterial({ color: '#4d7f6e', roughness: 0.12, metalness: 0.35, envMapIntensity: 1.3, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
const river = D.wl.map((p) => ({ p }));
ribbon(river, () => 34, 0.09, waterMat, 30);
polyMesh(D.w, waterMat, 0.1);
// river banks (stone embankment strips)
ribbon(river, () => 42, 0.07, new THREE.MeshLambertMaterial({ color: '#b7a98c' }), 30);
const riverPts = []; river.forEach((r) => r.p.forEach((q) => riverPts.push(q)));
function nearestRiver(x, z) {
  let best = 1e9, bi = 0;
  for (let i = 0; i < riverPts.length; i++) { const d = (riverPts[i][0] - x) ** 2 + (riverPts[i][1] - z) ** 2; if (d < best) { best = d; bi = i; } }
  const a = riverPts[Math.max(bi - 1, 0)], b = riverPts[Math.min(bi + 1, riverPts.length - 1)];
  const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
  return { x: riverPts[bi][0], z: riverPts[bi][1], dx: dx / l, dz: dz / l, dist: Math.sqrt(best) };
}

// environment map from the sky, for water / glass reflections
(function env() {
  const pm = new THREE.PMREMGenerator(renderer);
  const s = new THREE.Scene(); s.add(new THREE.Mesh(new THREE.SphereGeometry(100, 32, 16), skyMat.clone()));
  scene.environment = pm.fromScene(s, 0.02).texture;
})();

// ---------- buildings (one merged mesh per style) ----------
const OLD_R = 720; // old city radius around the citadel/Kilaniya
const PAL = ['#efe6d6', '#e6d9c2', '#f3ede2', '#dccbb0', '#e9dfcc', '#d6c8b4', '#efe2c8', '#e0d6c8', '#e8d3c0', '#d9d4cc', '#f0dcc4', '#cfc4b0'];
const PAL_OLD = ['#efe4cc', '#e2d2b4', '#d8c6a4'];
const colliders = []; const GRID = 60; const grid = new Map();
const solarSpots = [];
// OSM is missing many buildings in Hama: fill empty frontage along streets with plausible blocks
function fillCity() {
  const RG = 30, rg = new Map(), key = (x, z) => Math.floor(x / RG) + ',' + Math.floor(z / RG);
  roads.forEach((r) => { for (let i = 1; i < r.p.length; i++) { const a = r.p[i - 1], b = r.p[i], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6); for (let k = 0; k <= n; k++) { const x = lerp(a[0], b[0], k / n), z = lerp(a[1], b[1], k / n), kk = key(x, z); if (!rg.has(kk)) rg.set(kk, []); rg.get(kk).push([x, z, RW[r.c] / 2]); } } });
  const nearRoad = (x, z, m) => { const gx = Math.floor(x / RG), gz = Math.floor(z / RG); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const L = rg.get((gx + i) + ',' + (gz + j)); if (L) for (const q of L) if ((q[0] - x) ** 2 + (q[1] - z) ** 2 < (q[2] + m) ** 2) return true; } return false; };
  const OC = 5, occ = new Set(), ok = (x, z) => Math.floor(x / OC) + ',' + Math.floor(z / OC);
  const mark = (p) => { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; p.forEach((q) => { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); z0 = Math.min(z0, q[1]); z1 = Math.max(z1, q[1]); }); for (let x = x0; x <= x1 + OC; x += OC) for (let z = z0; z <= z1 + OC; z += OC) occ.add(ok(x, z)); };
  const MK = 120, mask = new Map(); D.b.forEach(([p]) => { const k = Math.floor(p[0][0] / MK) + ',' + Math.floor(p[0][1] / MK); mask.set(k, (mask.get(k) || 0) + 1); mark(p); });
  // OSM has whole neighbourhoods with streets but no building outlines (e.g. around Jami' al-Tawhid / the passports office in the south):
  // a dense street grid near the centre also counts as city
  const rmask = new Map(); roads.forEach((r) => { for (let i = 1; i < r.p.length; i++) { const a = r.p[i - 1], b = r.p[i], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6); for (let k = 0; k <= n; k++) { const kk = Math.floor(lerp(a[0], b[0], k / n) / MK) + ',' + Math.floor(lerp(a[1], b[1], k / n) / MK); rmask.set(kk, (rmask.get(kk) || 0) + 1); } } });
  const CKL = D.lm.find((q) => q.id === 'clock') || { x: 200, z: 330 };
  const streetCity = (x, z) => { if (Math.hypot(x - CKL.x, z - CKL.z) > 2900) return false; let n = 0; const gx = Math.floor(x / MK), gz = Math.floor(z / MK); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) n += rmask.get((gx + i) + ',' + (gz + j)) || 0; return n >= 320; };
  const urban = (x, z) => { let n = 0; const gx = Math.floor(x / MK), gz = Math.floor(z / MK); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) n += mask.get((gx + i) + ',' + (gz + j)) || 0; return n >= 6 || Math.hypot(x + 250, z + 230) < OLD_R * 0.85 || streetCity(x, z); };
  const parkHit = (x, z) => D.g.some((p) => Math.abs(p[0][0] - x) < 900 && Math.abs(p[0][1] - z) < 900 && pointInPoly(x, z, p));
  const lmNear = (x, z) => D.lm.some((l) => (l.x - x) ** 2 + (l.z - z) ** 2 < 75 * 75);
  const add = [];
  roads.forEach((r) => {
    const w = RW[r.c] / 2;
    for (let i = 1; i < r.p.length; i++) {
      const a = r.p[i - 1], b = r.p[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 12) continue;
      const dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l;
      for (let t = 6; t < l - 6; t += 13) for (const side of [-1, 1]) {
        const fw = 10 + rand() * 4, fd = 10 + rand() * 7, off = w + 2.5 + fd / 2;
        const cx = a[0] + dx * t - dz * off * side, cz = a[1] + dz * t + dx * off * side;
        if (!urban(cx, cz) || groundH(cx, cz) > 0 || lmNear(cx, cz)) continue;
        const pts = [[-fw / 2, -fd / 2], [fw / 2, -fd / 2], [fw / 2, fd / 2], [-fw / 2, fd / 2]].map(([u, v]) => [cx + dx * u - dz * v, cz + dz * u + dx * v]);
        if (pts.concat([[cx, cz]]).some((q) => occ.has(ok(q[0], q[1])) || nearRoad(q[0], q[1], 1.2))) continue;
        if (nearestRiver(cx, cz).dist < 40 || pts.some((q) => inWater(q[0], q[1])) || parkHit(cx, cz)) continue;
        mark(pts); add.push([pts, (r.c === 3 ? 4 : 2) + Math.round(rand() * (r.c === 3 ? 4 : 3))]);
      }
    }
  });
  // second pass: courtyard blocks inside dense neighbourhoods (OSM leaves block interiors empty)
  for (let x = -2600; x < 2600; x += 17) for (let z = -2400; z < 2600; z += 17) {
    const cx = x + (rand() - 0.5) * 5, cz = z + (rand() - 0.5) * 5, fw = 9 + rand() * 5, fd = 9 + rand() * 5, a = rand() < 0.5 ? 0 : 0.2;
    if (!urban(cx, cz) || groundH(cx, cz) > 0 || lmNear(cx, cz)) continue;
    const ca = Math.cos(a), sa = Math.sin(a);
    const pts = [[-fw / 2, -fd / 2], [fw / 2, -fd / 2], [fw / 2, fd / 2], [-fw / 2, fd / 2]].map(([u, v]) => [cx + ca * u - sa * v, cz + sa * u + ca * v]);
    if (pts.concat([[cx, cz]]).some((q) => occ.has(ok(q[0], q[1])) || nearRoad(q[0], q[1], 2))) continue;
    if (nearestRiver(cx, cz).dist < 40 || pts.some((q) => inWater(q[0], q[1])) || parkHit(cx, cz)) continue;
    mark(pts); add.push([pts, Math.hypot(cx + 250, cz + 230) < OLD_R ? 1 + Math.round(rand() * 1.3) : 2 + Math.round(rand() * 2)]);
  }
  D.b.push(...add);
  return add.length;
}
const waterBB = D.w.map((p) => { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; p.forEach((q) => { a = Math.min(a, q[0]); b = Math.max(b, q[0]); c = Math.min(c, q[1]); d = Math.max(d, q[1]); }); return [a, b, c, d, p]; });
function inWater(x, z) { if (nearestRiver(x, z).dist < 21) return true; for (const w of waterBB) if (x > w[0] && x < w[1] && z > w[2] && z < w[3] && pointInPoly(x, z, w[4])) return true; return false; }
const CLEAR = [['school', 60], ['clock', 16], ['governorate', 48], ['azm', 38], ['museum', 42], ['cultural', 32], ['umm_hasan', 26], ['nouri', 18], ['great_mosque', 26], ['abulfida_mosque', 18]]
  .map(([id, r]) => { const l = D.lm.find((q) => q.id === id); return l ? [l.x, l.z, r] : null; }).filter(Boolean).concat([[-8, -272, 34]]);
