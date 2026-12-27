// سماء حماة — part 8 of 9 (files run in order and share one scope)
'use strict';
// ---------- walk mode (user 2026-12-27: «عملي شخص يقدر يمشي ... متل gta بالاماكن ويعمل جامب وغيرها ويسرع», «وحركة راس الشخصية») ----------
// Third-person character on the real streets: walk, run, jump, swim in the Orontes; head turns into curves, glances around and looks at nearby places.
// Rounded (bevelled) body parts on a small bone rig: hips → spine → neck → head, shoulders → upper arm → forearm, hips → thigh → shin → foot.
const WK = (() => {
  const skin = new THREE.MeshStandardMaterial({ color: '#c99a76', roughness: 0.6 }), hair = new THREE.MeshStandardMaterial({ color: '#2a1c14', roughness: 0.8 });
  const shirt = new THREE.MeshStandardMaterial({ color: '#1f6f78', roughness: 0.75 }), jeans = new THREE.MeshStandardMaterial({ color: '#2b3f63', roughness: 0.85 });
  const shoe = new THREE.MeshStandardMaterial({ color: '#f2f2f2', roughness: 0.5 }), sole = new THREE.MeshStandardMaterial({ color: '#333', roughness: 0.9 }), eye = new THREE.MeshStandardMaterial({ color: '#1a1a1a', roughness: 0.3 });
  const cap = (r, l, m) => { const o = new THREE.Mesh(new THREE.CapsuleGeometry(r, l, 4, 10), m); o.castShadow = true; return o; };
  const bone = (parent, x, y, z) => { const b = new THREE.Group(); b.position.set(x, y, z); parent.add(b); return b; };
  const root = new THREE.Group(), hips = bone(root, 0, 0.98, 0);
  const pelvis = cap(0.17, 0.12, jeans); pelvis.rotation.z = Math.PI / 2; pelvis.scale.set(1, 1, 0.75); hips.add(pelvis);
  const spine = bone(hips, 0, 0.08, 0), torso = cap(0.2, 0.32, shirt); torso.position.y = 0.26; torso.scale.set(1.05, 1, 0.68); spine.add(torso);
  const collar = cap(0.08, 0.3, shirt); collar.rotation.z = Math.PI / 2; collar.position.y = 0.5; spine.add(collar);
  const neck = bone(spine, 0, 0.56, 0); const nk = cap(0.055, 0.06, skin); nk.position.y = 0.04; neck.add(nk);
  const head = bone(neck, 0, 0.1, 0); const hd = new THREE.Mesh(new THREE.SphereGeometry(0.115, 16, 12), skin); hd.scale.set(0.92, 1.08, 1); hd.position.y = 0.11; hd.castShadow = true; head.add(hd);
  const hr = new THREE.Mesh(new THREE.SphereGeometry(0.122, 16, 10, 0, Math.PI * 2, 0, 1.75), hair); hr.position.set(0, 0.14, -0.012); hr.scale.set(0.95, 1, 1.03); head.add(hr);
  [-0.04, 0.04].forEach((x) => { const e = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 6), eye); e.position.set(x, 0.13, 0.102); head.add(e); });
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.04, 6), skin); nose.rotation.x = Math.PI / 2; nose.position.set(0, 0.1, 0.115); head.add(nose);
  const arm = (s) => { const sh = bone(spine, s * 0.25, 0.46, 0), up = cap(0.055, 0.2, shirt); up.position.y = -0.13; sh.add(up);
    const el = bone(sh, 0, -0.28, 0), lo = cap(0.045, 0.2, skin); lo.position.y = -0.13; el.add(lo); const hand = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 6), skin); hand.position.y = -0.28; hand.scale.set(0.8, 1.1, 0.6); el.add(hand); return { sh, el }; };
  const leg = (s) => { const th = bone(hips, s * 0.1, -0.04, 0), up = cap(0.075, 0.32, jeans); up.position.y = -0.22; th.add(up);
    const kn = bone(th, 0, -0.45, 0), lo = cap(0.062, 0.32, jeans); lo.position.y = -0.21; kn.add(lo);
    const ft = bone(kn, 0, -0.44, 0), sh = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.26), shoe); sh.position.set(0, -0.02, 0.05); sh.castShadow = true; ft.add(sh);
    const so = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.025, 0.27), sole); so.position.set(0, -0.065, 0.05); ft.add(so); return { th, kn, ft }; };
  const A = [arm(-1), arm(1)], Lg = [leg(-1), leg(1)];
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.42, 20), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.28, depthWrite: false })); shadow.rotation.x = -Math.PI / 2; root.add(shadow);
  root.visible = false; scene.add(root); // added after HD batching, so it is never merged or streamed out
  // roads: a coarse grid of road centre points so a road bridge over the river is walkable (no swimming there)
  const RG = 20, rgrid = new Map();
  roads.forEach((r) => { const hw = (RW[r.c] || 6.5) / 2 + 3.4; for (let i = 1; i < r.p.length; i++) { const a = r.p[i - 1], b = r.p[i], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3);
    for (let k = 0; k <= n; k++) { const x = a[0] + (b[0] - a[0]) * k / n, z = a[1] + (b[1] - a[1]) * k / n, key = Math.floor(x / RG) + ',' + Math.floor(z / RG); let L = rgrid.get(key); if (!L) rgrid.set(key, (L = [])); L.push(x, z, hw); } } });
  const onRoad = (x, z) => { const gx = Math.floor(x / RG), gz = Math.floor(z / RG); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const L = rgrid.get((gx + i) + ',' + (gz + j)); if (L) for (let k = 0; k < L.length; k += 3) if ((L[k] - x) ** 2 + (L[k + 1] - z) ** 2 < L[k + 2] * L[k + 2]) return true; } return false; };
  return { root, hips, spine, neck, head, A, Lg, shadow, onRoad, pos: new THREE.Vector3(), yaw: 0, vy: 0, sp: 0, ph: 0, air: false, swim: false, look: 0, lookT: 0, glance: 0, btnT: 0, btnWas: false, jumpQ: false, cam: new THREE.Vector3(), camYaw: 0, steps: 0 };
})();
// small props (CITY.props, oriented boxes): blocked when the box top is higher than a step (y = feet + 0.6)
function propEach(x, z, r, f) { const P = CITY.props; if (!P) return; const a = P.G.get(Math.floor(x / 8) + ',' + Math.floor(z / 8)); if (!a) return;
  for (const i of a) { const e = P.L[i], dx = x - e[0], dz = z - e[1], lx = dx * e[2] + dz * e[3], lz = dx * e[8] + dz * e[9]; if (Math.abs(lx) < e[4] + r && Math.abs(lz) < e[5] + r && f(e)) return true; } }
function propHit(x, z, y, r) { return !!propEach(x, z, r, (e) => e[7] > y - 0.05 && e[6] < y + 1.2); }
function wBlocked(x, z, y, r) { // building or landmark at this height (r = body radius)
  if (propHit(x, z, y, r)) return true;
  for (const [dx, dz] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) { const px = x + dx, pz = z + dz, L = grid.get(Math.floor(px / GRID) + ',' + Math.floor(pz / GRID));
    if (L) for (const id of L) { const b = colliders[id]; if (y < b.h - 0.3 && px > b.x0 && px < b.x1 && pz > b.z0 && pz < b.z1 && pointInPoly(px, pz, b.pts)) return true; } }
  for (const c of extraColliders) if (y < c.h && (x - c.x) ** 2 + (z - c.z) ** 2 < (c.r + r) * (c.r + r)) return true;
  return false;
}
function wFloor(x, z) { // ground under the feet; the river bed when swimming
  const g = groundH(x, z); if (inWater(x, z) && !WK.onRoad(x, z) && g < 0.5) return { y: -0.95, water: true };
  return { y: g + 0.05, water: false };
}
function startWalk() {
  audio(); if (AC && AC.state === 'suspended') AC.resume();
  cleanupMission(); MS.mode = 'free'; showOnly(null);
  // start on the clock square sidewalk, facing the clock; spiral out to the first free spot
  const c = LM.clock || { x: 200, z: 329 }; let px = c.x + 18, pz = c.z + 22;
  for (let r = 0, a = 0; r < 80; r += 0.6, a += 0.7) { const x = c.x + 18 + Math.cos(a) * r, z = c.z + 22 + Math.sin(a) * r; if (!wBlocked(x, z, 0.5, 0.6) && !inWater(x, z)) { px = x; pz = z; break; } }
  WK.pos.set(px, wFloor(px, pz).y, pz); WK.yaw = Math.atan2(c.x - px, c.z - pz) + 0.9; WK.vy = 0; WK.sp = 0; WK.air = false;
  WK.camYaw = WK.cy = WK.yaw; WK.cp = 0; WK.cam.set(px - Math.sin(WK.yaw) * 5, WK.pos.y + 2.2, pz - Math.cos(WK.yaw) * 5);
  S.state = 'walk'; S.pos.copy(WK.pos); S.yaw = WK.yaw; S.speed = 0; WK.root.visible = true; plane.visible = false;
  $('menu').classList.add('hide'); $('hud').classList.remove('hide'); document.body.classList.add('walking');
  musicStart(); HY.lvl = 1; $('boost').textContent = 'ركض';
  toast(MOB.on ? 'اسحب لتمشي · زر «ركض» للركض · زر «نط» للنط' : 'WASD أو الأسهم للمشي · Shift ركض · Space نط · كبسة عالشاشة والماوس للتطلع · T تنقّل سريع');
}
function walkInput() {
  let f = 0, t = 0, run = false, jump = false;
  if (keys.ArrowUp || keys.KeyW) f += 1; if (keys.ArrowDown || keys.KeyS) f -= 1; if (keys.ArrowLeft) t -= 1; if (keys.ArrowRight) t += 1; let st = 0; if (keys.KeyA) st -= 1; if (keys.KeyD) st += 1; if (WK.mouse) { st += t; t = 0; }
  if (keys.ShiftLeft || keys.ShiftRight) run = true; if (keys.Space) jump = true;
  // no sensor while walking (user: «بالمشي مابدنا حساس»): keyboard + mouse on a PC, touch buttons on a phone
  if (MOB.on) { if (MOB.touch) { f = clamp(f - MOB.tp * 1.3, -1, 1); t = clamp(t + MOB.tr * 1.2, -1, 1); } if (MOB.boost) run = true; if (MOB.jump) { jump = true; MOB.jump = false; } }
  if (f > 0.85 && (keys.ShiftLeft || keys.ShiftRight)) run = true;
  return { f, t, s: clamp(st, -1, 1), run, jump };
}
const _wv = new THREE.Vector3(), _wl = new THREE.Vector3();
function walkStep(dt) {
  const W = WK, inp = walkInput();
  // turning + speed (walk 4.2 m/s brisk, run 10 m/s, swim 2.2 m/s; user: normal walk was too slow)
  // controls (user: «التحكم كتير صعب»): with the mouse, W/S/A/D move relative to the camera and the body turns to face the way it walks;
  // without the mouse, ←/→ turn, ↑/↓ walk, A/D side-step; the camera follows quicker
  const top = W.swim ? 2.2 : inp.run ? 10 : 4.2; let want = 0, wantS = 0;
  if (W.mouse) { const mag = Math.min(1, Math.hypot(inp.f, inp.s)); if (mag > 0.1) { const ty = W.cy + Math.atan2(-inp.s, inp.f); let a = ty - W.yaw; a = Math.atan2(Math.sin(a), Math.cos(a)); W.yaw += a * (1 - Math.exp(-12 * dt)); want = mag * top * Math.max(0.25, Math.cos(a)); } }
  else { const turn = inp.t * (W.swim ? 1.8 : 2.8) * dt; W.yaw -= turn; W.cy = W.yaw; W.cp = lerp(W.cp, 0, 1 - Math.exp(-2 * dt)); want = inp.f * (inp.f < 0 ? Math.min(top, 2.4) : top); wantS = inp.s * Math.min(top, 3.5); }
  W.sp = lerp(W.sp, want, 1 - Math.exp(-(W.air ? 1.2 : 9) * dt)); W.ss = lerp(W.ss || 0, wantS, 1 - Math.exp(-(W.air ? 1.2 : 9) * dt));
  const fx = Math.sin(W.yaw), fz = Math.cos(W.yaw), qx = W.pos.x + (fx * W.sp - fz * W.ss) * dt, qz = W.pos.z + (fz * W.sp + fx * W.ss) * dt, by = W.pos.y + 0.6;
  if (!wBlocked(qx, qz, by, 0.32)) { W.pos.x = qx; W.pos.z = qz; }
  else if (!wBlocked(qx, W.pos.z, by, 0.32)) W.pos.x = qx; // slide along walls
  else if (!wBlocked(W.pos.x, qz, by, 0.32)) W.pos.z = qz;
  else W.sp *= 0.3;
  const r = Math.hypot(W.pos.x, W.pos.z); if (r > 3000) { W.pos.x *= 3000 / r; W.pos.z *= 3000 / r; if (!toastT) toast('ارجع لحماة ↩'); }
  // gravity, jump, landing on a roof if you come down on one
  const fl = wFloor(W.pos.x, W.pos.z); let floor = fl.y;
  { const L = grid.get(Math.floor(W.pos.x / GRID) + ',' + Math.floor(W.pos.z / GRID)); if (L) for (const id of L) { const b = colliders[id]; if (b.h > 0 && W.pos.y >= b.h - 0.35 && W.pos.x > b.x0 && W.pos.x < b.x1 && W.pos.z > b.z0 && W.pos.z < b.z1 && pointInPoly(W.pos.x, W.pos.z, b.pts)) floor = Math.max(floor, b.h); } }
  propEach(W.pos.x, W.pos.z, 0.15, (e) => { if (W.pos.y >= e[7] - 0.62) floor = Math.max(floor, e[7]); return false; });
  if (inp.jump && !W.air && !W.jumpHeld) { W.vy = W.swim ? 3.2 : 5.6; W.air = true; whoosh && HY.mg && whoosh(); }
  W.jumpHeld = inp.jump;
  W.vy -= 15 * dt; W.pos.y += W.vy * dt;
  if (W.pos.y <= floor) { if (W.air && W.vy < -7) HY.shake = 0.15; W.pos.y = floor; W.vy = 0; W.air = false; }
  else if (W.pos.y > floor + 0.08) W.air = true;
  W.swim = fl.water && W.pos.y < 0;
  // rig animation
  const k = Math.min(Math.abs(W.sp) / 10, 1), running = Math.abs(W.sp) > 6;
  W.ph += dt * (W.swim ? 3 : 2.6 + Math.abs(W.sp) * 0.95) * Math.sign(W.sp || 1);
  const s = Math.sin(W.ph), c2 = Math.cos(W.ph), amp = W.swim ? 0 : Math.min(Math.abs(W.sp) / 4.2, 1) * (running ? 0.95 : 0.55);
  const R = W.root; R.position.copy(W.pos); R.rotation.y = W.yaw;
  W.hips.position.y = 0.98 + (W.air ? 0 : Math.abs(c2) * 0.05 * amp) - (W.swim ? 0.25 : 0);
  W.spine.rotation.x = running ? 0.22 : W.swim ? 1.1 : 0.04 * amp; W.hips.rotation.y = s * 0.12 * amp; W.spine.rotation.y = -s * 0.18 * amp;
  W.Lg.forEach((l, i) => { const ss = i ? -s : s; if (W.air && !W.swim) { l.th.rotation.x = -0.9 + i * 0.5; l.kn.rotation.x = 1.3; l.ft.rotation.x = -0.2; }
    else if (W.swim) { l.th.rotation.x = Math.sin(W.ph * 2 + i * 3) * 0.35; l.kn.rotation.x = 0.3; l.ft.rotation.x = 0.6; }
    else { l.th.rotation.x = -ss * amp * 0.75; l.kn.rotation.x = Math.max(0, (i ? c2 : -c2)) * amp * 1.3 + 0.05; l.ft.rotation.x = -ss * amp * 0.25; } });
  W.A.forEach((a, i) => { const ss = i ? s : -s; if (W.air && !W.swim) { a.sh.rotation.x = -2.4; a.sh.rotation.z = (i ? 1 : -1) * -0.3; a.el.rotation.x = -0.3; }
    else if (W.swim) { a.sh.rotation.x = -W.ph * 1 + i * Math.PI; a.sh.rotation.z = 0; a.el.rotation.x = -0.2; }
    else { a.sh.rotation.x = -ss * amp * 0.9; a.sh.rotation.z = (i ? -1 : 1) * 0.08; a.el.rotation.x = -(0.15 + amp * (running ? 1.3 : 0.4)); } });
  // head: looks into the turn, glances around when idle, turns to a nearby named place
  W.lookT -= dt; if (W.lookT < 0) { W.lookT = 2.5 + Math.random() * 3; W.glance = Math.abs(W.sp) < 0.4 ? (Math.random() - 0.5) * 1.6 : (Math.random() - 0.5) * 0.5; }
  let target = -inp.t * 0.55 + W.glance * (Math.abs(W.sp) < 0.4 ? 1 : 0.4);
  const pb = S.nearPlace; if (pb && Math.hypot(pb.x - W.pos.x, pb.z - W.pos.z) < 35) { let a = Math.atan2(pb.x - W.pos.x, pb.z - W.pos.z) - W.yaw; a = Math.atan2(Math.sin(a), Math.cos(a)); if (Math.abs(a) < 1.3) target = a * 0.8; }
  if (W.mouse) { let a = W.cy - W.yaw; a = Math.atan2(Math.sin(a), Math.cos(a)); target = clamp(a, -1.25, 1.25); }
  W.look = lerp(W.look, clamp(target, -1.25, 1.25), 1 - Math.exp(-(W.mouse ? 10 : 4) * dt));
  W.neck.rotation.y = W.look * 0.45; W.head.rotation.y = W.look * 0.55; W.head.rotation.x = (running ? -0.18 : 0) + Math.sin(S.t * 1.3) * 0.03 + (W.swim ? -0.9 : 0) - W.cp * 0.75; W.neck.rotation.x = -W.cp * 0.25;
  W.shadow.position.y = Math.max(0.03, floor - W.pos.y + 0.03); W.shadow.material.opacity = 0.28 * clamp(1 - (W.pos.y - floor) / 4, 0.2, 1); W.shadow.visible = !W.swim;
  // footstep ticks
  if (!W.air && !W.swim && Math.abs(W.sp) > 0.5) { const st = Math.floor(W.ph / Math.PI); if (st !== W.steps) { W.steps = st; if (AC && HY.mg && HY.on) { const t = AC.currentTime; nz(t, running ? 900 : 600, 0.8, running ? 0.08 : 0.05, 0.08, 'lowpass'); } } }
  // third-person camera: behind and above, follows the yaw smoothly, pulled in so it never ends up inside a building
  let dy = (W.mouse ? W.cy : W.yaw) - W.camYaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); W.camYaw += dy * (1 - Math.exp(-(W.mouse ? 18 : 6) * dt));
  const dist = running ? 5.6 : 4.6, hgt = W.swim ? 1.6 : 2.1, hx = W.pos.x, hz = W.pos.z, hy = W.pos.y + 1.55;
  let d = dist; for (let q = 0.6; q <= dist; q += 0.4) { const x = hx - Math.sin(W.camYaw) * q, z = hz - Math.cos(W.camYaw) * q; if (wBlocked(x, z, hy + (hgt - 1.55) * q / dist, 0.25)) { d = Math.max(0.6, q - 0.5); break; } }
  const cpc = Math.cos(W.cp); _wv.set(hx - Math.sin(W.camYaw) * d * cpc, W.pos.y + 1.55 + (hgt - 1.55) * d / dist + 0.25 - Math.sin(W.cp) * d * 0.9, hz - Math.cos(W.camYaw) * d * cpc);
  _wv.y = Math.max(_wv.y, groundH(_wv.x, _wv.z) + 0.4);
  W.cam.lerp(_wv, 1 - Math.exp(-10 * dt)); camera.position.copy(W.cam); camera.up.set(0, 1, 0);
  _wl.set(hx + Math.sin(W.camYaw) * 2.2, W.pos.y + 1.35 + Math.tan(W.cp) * 2.6, hz + Math.cos(W.camYaw) * 2.2); camera.lookAt(_wl);
  camera.fov = lerp(camera.fov, running ? 68 : 60, 1 - Math.exp(-3 * dt)); camera.updateProjectionMatrix();
  if (HY.shake > 0) { HY.shake -= dt; camera.position.y += (Math.random() - 0.5) * HY.shake; }
  // shared world state: minimap, place names, sun, streaming
  S.pos.copy(W.pos); S.yaw = W.yaw; S.speed = Math.abs(W.sp);
  $('spd').textContent = Math.round(Math.abs(W.sp) * 3.6); $('alt').textContent = Math.max(0, Math.round(W.pos.y - groundH(W.pos.x, W.pos.z)));
  if ((S.plT = (S.plT || 0) - dt) < 0) { S.plT = 0.4; whereTick(); let pb2 = null, pd = 60; for (const q of CITY.places || []) { const dd = Math.hypot(q.x - W.pos.x, q.z - W.pos.z); if (dd < pd) { pd = dd; pb2 = q; } } S.nearPlace = pb2;
    let near = null, nd = 1e9; for (const l of D.lm) { const dd = Math.hypot(l.x - W.pos.x, l.z - W.pos.z); if (dd < nd) { nd = dd; near = l; } }
    if (near && nd < 90 && !S.found.has(near.id)) { S.found.add(near.id); foundCount(); chime(); showName(near, true); } }
  if (eng) { eng.g.gain.value = 0; eng.ng.gain.value = 0; }
}

// mouse look while walking only (user: «بالمشي ... المفروض بالماوس تتم هي الحركة (تنفتح الماوس بس بالمشي)»): click the game to lock the pointer, move the mouse to look around, Esc to free it
WK.cy = 0; WK.cp = 0; WK.mouse = false;
renderer.domElement.addEventListener('mousedown', () => { if (S.state === 'walk' && !S.paused && !MOB.on && UI && !UI.panel && document.pointerLockElement !== renderer.domElement) { const r = renderer.domElement.requestPointerLock && renderer.domElement.requestPointerLock(); r && r.catch && r.catch(() => {}); } });
document.addEventListener('pointerlockchange', () => { const on = document.pointerLockElement === renderer.domElement; document.body.classList.toggle('mlook', on); if (on) { WK.mouse = true; if (!WK.mHint) { WK.mHint = 1; toast('🖱️ حرّك الماوس لتتطلع حواليك · Esc لتطلع الماوس'); } } });
addEventListener('mousemove', (e) => { if (S.state !== 'walk' || S.paused) return; const locked = document.pointerLockElement === renderer.domElement; if (!locked && !(e.buttons & 1)) return;
  WK.mouse = true; WK.cy -= e.movementX * 0.0026; WK.cp = clamp(WK.cp - e.movementY * 0.0022, -0.55, 0.85); });
function walkExit() { if (document.pointerLockElement) document.exitPointerLock(); WK.mouse = false; }
// fast travel between landmarks while walking
function travelTo(l) {
  let px = l.x, pz = l.z, ok = false;
  for (let r = 14, a = 0; r < 160 && !ok; r += 0.8, a += 0.55) { const x = l.x + Math.cos(a) * r, z = l.z + Math.sin(a) * r; if (!wBlocked(x, z, 0.5, 0.7) && !inWater(x, z) && !wBlocked(x, z, 1.6, 0.7)) { px = x; pz = z; ok = true; } }
  WK.pos.set(px, wFloor(px, pz).y, pz); WK.vy = 0; WK.sp = 0; WK.air = false; WK.yaw = WK.cy = WK.camYaw = Math.atan2(l.x - px, l.z - pz); WK.cp = 0.12;
  WK.cam.set(px - Math.sin(WK.yaw) * 5, WK.pos.y + 2.2, pz - Math.cos(WK.yaw) * 5); S.pos.copy(WK.pos);
  closePanel(); setPaused(false); flash('rgba(255,255,255,.75)'); showName(l, false);
}
function openTravel() {
  if (S.state !== 'walk') return; walkExit();
  const box = $('tlist'); box.innerHTML = '';
  D.lm.slice().sort((a, b) => a.ar.localeCompare(b.ar, 'ar')).forEach((l) => { const b = document.createElement('button'); b.innerHTML = (S.found.has(l.id) ? '✓ ' : '📍 ') + l.ar; b.onclick = () => travelTo(l); box.appendChild(b); });
  openPanel('ptravel');
}
$('btravel').addEventListener('click', (e) => { e.stopPropagation(); openTravel(); });
addEventListener('keydown', (e) => { if (S.state === 'walk' && e.code === 'KeyT' && !e.ctrlKey && !UI.panel) openTravel(); });
window.__wk = WK; window.__wkB = wBlocked; window.__wkIn = walkInput;
