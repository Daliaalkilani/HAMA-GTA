// سماء حماة — part 9 of 9 (files run in order and share one scope)
'use strict';
// ---------- game flow ----------
function startPress(free) {
  audio(); if (AC && AC.state === 'suspended') AC.resume();
  if (S.state === 'menu' && free !== true) { openSel(); return; }
  if (S.state === 'sel') { openBrief(Math.max(0, nextIdx())); return; }
  if (S.state === 'brief') { startMission(); return; }
  if (S.state === 'result') { if (performance.now() - (S.resT || 0) > 1500) resultPress('auto'); return; }
  if (S.state === 'menu' || S.state === 'over') { MS.mode = 'free'; cleanupMission(); showOnly(null); $('found').dataset.i = '📍'; S.hearts = 3; S.found.clear(); hearts(); foundCount(); spawn(); S.state = 'fly'; $('menu').classList.add('hide'); $('over').classList.add('hide'); $('hud').classList.remove('hide'); musicStart(); countdown(); }
}
$('play').addEventListener('click', startPress);
$('mute').addEventListener('click', (e) => { e.stopPropagation(); musicToggle(); $('mute').innerHTML = HY.on ? ICON.vol : ICON.mute; });
// ---------- pause, settings, help, about + phone/Android back button ----------
const UI = { panel: null };
const clk = (id, f) => $(id).addEventListener('click', (e) => { e.stopPropagation(); unlockAudio(); f(e); });
function setPaused(on) {
  if (on && document.pointerLockElement) document.exitPointerLock();
  S.paused = on; $('pause').classList.toggle('hide', !on);
  if (AC) { if (on) AC.suspend().catch(() => {}); else AC.resume().catch(() => {}); }
  if (on && window.__ZS) { (ZS.list || []).forEach((z) => z.a.pause()); (ZS.seq || []).forEach((el) => el.pause()); }
}
function goHome() { if (document.pointerLockElement) document.exitPointerLock(); closePanel(); setPaused(false); cleanupMission(); MS.mode = 'free'; S.state = 'menu'; $('hud').classList.add('hide'); showOnly('menu'); }
function openPanel(id) { closePanel(); UI.panel = id; $(id).classList.remove('hide'); if (id === 'psettings') setLabels(); }
function closePanel() { if (UI.panel) $(UI.panel).classList.add('hide'); UI.panel = null; }
function setLabels() { $('smus').textContent = HY.on ? 'شغالة' : 'طافية'; $('smus').classList.toggle('on', HY.on); $('mute').innerHTML = HY.on ? ICON.vol : ICON.mute;
  $('sq').querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.q === Q.cur)); $('stime').querySelectorAll('button').forEach((b) => b.classList.toggle('on', (b.dataset.t === 'night') === HD.isNight())); invLabel(); }
$('helptxt').innerHTML = (MOB.on
  ? ['✈️ ميّل الموبايل يمين ويسار لتلف، ولقدّام ولورا لتنزل وتطلع.', '👆 أو اسحب بإصبعك على الشاشة إذا ما بدك تميّل.', '🟡 كبسة «تسريع» بتخلّي الطيارة تسرع.', '⟳ إذا الطيارة عم تميل لحالها، امسك الموبايل مستوي وكبوس ⟳.']
  : ['🔌 وصّل حساس الجايروسكوب (الأردوينو) وميّله بإيدك: يمين ويسار للف، قدّام وورا للنزول والطلوع، والزر D2 للتسريع.', '⌨️ الكيبورد مقفول. لتفتحه: Ctrl + Shift + K، وبعدها الأسهم للطيران، Shift للتسريع، Enter للبدء.', '🚶 «تمشّى بحماة»: WASD للمشي، Shift ركض، Space نط، الماوس للتطلع، 📍 أو T للتنقل السريع.'])
  .concat(['⭐ بكل مهمة اجمع النجوم، وكل مهمة بتفتح يلي بعدها.', '🗺️ «طيران حر»: طير وين ما بدك واكتشف معالم حماة، والخريطة الصغيرة بتدلّك.', '❤️ إذا خبطت بشي بتخسر قلب، انتبه للعمارات والنواعير!', '⏸ بتوقف اللعب ساعة ما بدك من زر الاستراحة.'])
  .map((t) => '<li>' + t + '</li>').join('');
clk('bhelp', () => openPanel('phelp')); clk('phelpb', () => openPanel('phelp'));
clk('bset', () => openPanel('psettings')); clk('pset', () => openPanel('psettings'));
clk('babout', () => openPanel('pabout'));
document.querySelectorAll('.panel').forEach((p) => p.addEventListener('click', (e) => { e.stopPropagation(); if (e.target === p || e.target.classList.contains('x')) closePanel(); }));
clk('smus', () => { musicToggle(); setLabels(); });
$('stime').querySelectorAll('button').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); HD.night(b.dataset.t === 'night'); localSet('night', b.dataset.t === 'night' ? '1' : '0'); setLabels(); }));
if (localGet('night', '0') === '1') HD.night(true);
$('sq').querySelectorAll('button').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); Q.level = b.dataset.q; localSet('hq', Q.level); setQuality(Q.level); setLabels(); }));
clk('srecal', () => { if (MOB.recal) MOB.recal(); toast('تم تصفير الميلان ⚖️'); });
clk('bpause', () => setPaused(true)); clk('presume', () => setPaused(false)); clk('phome', () => goHome());
document.addEventListener('visibilitychange', () => { if (document.hidden && (S.state === 'fly' || S.state === 'crash' || S.state === 'walk') && !S.paused) setPaused(true); });
// Android back button (the app calls this): close a panel → pause the flight → step back a screen; returns 0 at the main menu so the app can close
window.__back = () => {
  if (UI.panel) { closePanel(); return 1; }
  if (S.paused) { setPaused(false); return 1; }
  if (S.state === 'fly' || S.state === 'crash' || S.state === 'walk') { setPaused(true); return 1; }
  if (S.state === 'brief') { openSel(); return 1; }
  if (S.state === 'sel' || S.state === 'over' || S.state === 'result') { goHome(); return 1; }
  return 0;
};
$('mute').innerHTML = HY.on ? ICON.vol : ICON.mute;
$('again').addEventListener('click', startPress);
$('bwalk').addEventListener('click', (e) => { e.stopPropagation(); unlockAudio(); if (MOB.start) MOB.start(); startWalk(); });
if (MOB.on) { const jb = $('jump'); jb.addEventListener('touchstart', (e) => { MOB.jump = true; jb.classList.add('on'); e.preventDefault(); }, { passive: false }); jb.addEventListener('touchend', () => jb.classList.remove('on')); }
addEventListener('keydown', (e) => { if (S.state === 'walk' && (e.code === 'Escape' || e.code === 'KeyP')) setPaused(!S.paused); });
$('conn').addEventListener('click', connectSerial);
$('conn2').addEventListener('click', connectSerial);
$('cal').addEventListener('click', (e) => { e.stopPropagation(); calibrate(); });
function invLabel() { $('inv').textContent = IN.invert ? 'معكوس' : 'عادي'; $('inv').classList.toggle('on', IN.invert); }
$('inv').addEventListener('click', (e) => { e.stopPropagation(); IN.invert = !IN.invert; localSet('inv', IN.invert ? '1' : '0'); invLabel(); toast(IN.invert ? 'الميلان لقدّام = طلوع' : 'الميلان لقدّام = نزول'); }); invLabel();
function crashFx() { HY.shake = 0.7; flash('rgba(255,60,60,.5)'); impact(false); }
function crash(kind) {
  if (MS.mode === 'mission') { puff(S.pos.clone()); thud(); crashFx(); HY.lvl = 0; MS.crashes++; penalty(5); if (MS.def.crash) MS.def.crash(); S.crashT = 1.6; S.state = 'crash'; return; }
  puff(S.pos.clone()); thud(); crashFx(); HY.lvl = 0; S.hearts--; hearts(); S.crashT = 1.6; S.state = 'crash';
  if (S.hearts <= 0) setTimeout(() => { S.state = 'over'; $('over').classList.remove('hide'); $('ofound').textContent = S.found.size + ' / ' + D.lm.length; }, 1500);
}
function cycleQuality() { const o = ['lite', 'low', 'mid', 'high']; const n = o[(o.indexOf(Q.cur) + 1) % 4]; localSet('hq', n); setQuality(n); toast('الجودة: ' + { lite: 'خفيفة جداً', low: 'خفيفة', mid: 'متوسطة', high: 'عالية' }[n]); }

const camPos = new THREE.Vector3(), camLook = new THREE.Vector3(), fwd = new THREE.Vector3();
let lastNear = null, lastNearT = 0;
function step(dt) {
  S.t += dt;
  const inp = readInput();
  if (window.__cam) { const c = window.__cam; camera.position.set(c[0], c[1], c[2]); camera.lookAt(c[3], c[4], c[5]); const q = window.__camPlane; plane.visible = !!q; if (q) { plane.position.set(q[0], q[1], q[2]); plane.rotation.set(q[3], q[4], q[5], 'YXZ'); plane.scale.setScalar(q[6] || 1); } return; } // dev hook: store art / icons
  if (S.state === 'walk') { plane.visible = false; walkStep(dt); return; }
  if (WK.root.visible) { WK.root.visible = false; document.body.classList.remove('walking'); $('boost').textContent = 'تسريع'; }
  if (S.state === 'result') {
    const a = S.t * 0.18; camera.position.set(S.pos.x + Math.cos(a) * 42, S.pos.y + 12, S.pos.z + Math.sin(a) * 42); camera.lookAt(S.pos);
    plane.visible = true; plane.position.copy(S.pos); plane.userData.prop.rotation.z += dt * 60; return;
  }
  if (S.state === 'menu' || S.state === 'sel' || S.state === 'brief') {
    // attract mode: slow orbit around the norias
    const a = S.t * 0.05, c = LM.jisriya; camera.position.set(c.x + Math.cos(a) * 420, 160, c.z + Math.sin(a) * 420); camera.lookAt(c.x, 20, c.z);
    plane.visible = false; return;
  }
  plane.visible = S.state !== 'crash' || S.crashT > 1.2;
  if (S.state === 'fly') {
    if (S.cd > 0) { S.cd -= dt; inp.roll = 0; inp.pitch = 0; inp.boost = 0; }
    const tRoll = inp.roll * 0.85, tPitch = inp.pitch * 0.38; // easier flying (user: «صعبة»)
    S.roll = lerp(S.roll, tRoll, 1 - Math.exp(-3.2 * dt));
    S.pitch = lerp(S.pitch, tPitch, 1 - Math.exp(-2.4 * dt));
    S.yaw -= (9.81 * Math.tan(S.roll) / Math.max(S.speed, 20)) * 2.1 * dt;
    // aim assist: close to the next ring / balloon / target and roughly pointing at it, the plane is gently pulled to its centre
    if (MS.mode === 'mission' && MS.target && !(S.cd > 0)) { const T = MS.target, dx = T.x - S.pos.x, dz = T.z - S.pos.z, d = Math.hypot(dx, dz);
      if (d < 170 && d > 3) { let e = Math.atan2(dx, dz) - S.yaw; e = Math.atan2(Math.sin(e), Math.cos(e));
        if (Math.abs(e) < 0.75) { const w = (1 - d / 170) * 0.9 + 0.35; S.yaw += e * w * 1.6 * dt; S.pos.y += clamp(T.y - S.pos.y, -14, 14) * w * 0.9 * dt; } } }
    const tSpeed = inp.boost ? 80 : 44; S.speed = lerp(S.speed, tSpeed, 1 - Math.exp(-0.9 * dt));
    fwd.set(Math.sin(S.yaw) * Math.cos(S.pitch), -Math.sin(S.pitch), Math.cos(S.yaw) * Math.cos(S.pitch));
    if (!(S.cd > 0 && MS.mode !== 'mission')) S.pos.addScaledVector(fwd, S.speed * dt); // free flight waits at the school during 3-2-1
    if (S.pos.y > 650) { S.pos.y = 650; S.pitch = Math.max(S.pitch, 0); }
    // soft world edge: turn back towards the city
    const r = Math.hypot(S.pos.x, S.pos.z);
    if (r > 2600 && !(S.pos.x < -2200 && S.pos.x > -4300 && S.pos.z > 900 && S.pos.z < 2500) || r > 4400) { const want = Math.atan2(-S.pos.x, -S.pos.z); let d = want - S.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); S.yaw += d * dt * 0.8; if (!toastT) toast('ارجع لحماة ↩'); }
    const hit = hitTest(S.pos.x, S.pos.y, S.pos.z) || hitTest(S.pos.x + fwd.x * 4, S.pos.y, S.pos.z + fwd.z * 4);
    if (hit) crash(hit);
    if (MS.mode === 'mission') { if (S.state === 'fly') missionStep(dt); }
    // landmarks
    let near = null, nd = 1e9;
    for (const l of D.lm) { const d = Math.hypot(l.x - S.pos.x, l.z - S.pos.z); if (d < nd) { nd = d; near = l; } }
    if (CITY.places && (S.plT = (S.plT || 0) - dt) < 0) {
      S.plT = 0.4; let pb = null, pd = 110; whereTick();
      if (S.pos.y < 220) for (const q of CITY.places) { const d = Math.hypot(q.x - S.pos.x, q.z - S.pos.z); if (d < pd) { pd = d; pb = q; } }
      S.nearPlace = pb;
    }
    if (MS.mode === 'free' && near && nd < 210 && S.pos.y < 260) {
      if (!S.found.has(near.id)) { S.found.add(near.id); foundCount(); chime(); celebrate(near); showName(near, true); lastNear = near; lastNearT = S.t; }
      else if (lastNear !== near && S.t - lastNearT > 4) { showName(near, false); lastNear = near; lastNearT = S.t; }
    }
  } else if (S.state === 'crash') {
    S.crashT -= dt;
    if (MS.mode === 'mission') {
      if (!MS.ended) { MS.t += dt; hudTimer(); if (MS.t >= MS.limit) missionEnd(false); }
      if (S.crashT <= 0 && !MS.ended) { S.pos.copy(MS.cp.p); S.yaw = MS.cp.yaw; S.pitch = 0; S.roll = 0; S.speed = 44; S.state = 'fly'; HY.lvl = 1; impact(false); camPos.set(0, 0, 0); }
    } else if (S.crashT <= 0 && S.hearts > 0) { spawn(); S.state = 'fly'; HY.lvl = 1; impact(false); toast('يلّا كمان مرة!'); }
  }
  plane.position.copy(S.pos);
  plane.rotation.set(0, 0, 0); plane.rotateY(S.yaw); plane.rotateX(S.pitch); plane.rotateZ(-S.roll);
  plane.userData.prop.rotation.z += dt * 60;
  // chase camera
  const back = new THREE.Vector3(-Math.sin(S.yaw), 0, -Math.cos(S.yaw));
  const want = S.pos.clone().addScaledVector(back, 22).add(new THREE.Vector3(0, 6.5 + S.pitch * 8, 0));
  want.y = Math.max(want.y, groundH(want.x, want.z) + 3);
  camPos.lerp(want, 1 - Math.exp(-4.5 * dt));
  if (camPos.distanceTo(S.pos) > 80) camPos.copy(want);
  camera.position.copy(camPos);
  camLook.copy(S.pos).addScaledVector(fwd.set(Math.sin(S.yaw), -Math.sin(S.pitch) * 0.6, Math.cos(S.yaw)), 18);
  camera.up.set(Math.sin(S.roll) * 0.18 * Math.cos(S.yaw), 1, -Math.sin(S.roll) * 0.18 * Math.sin(S.yaw)).normalize();
  camera.lookAt(camLook);
  camera.fov = lerp(camera.fov, 60 + (S.speed - 44) * 0.22, 1 - Math.exp(-2 * dt)); camera.updateProjectionMatrix();
  if (S.state === 'fly' && !(S.cd > 0)) { const b = inp.boost > 0; if (b !== HY.boostWas) { const bp = document.getElementById('bpill'); if (bp) bp.classList.toggle('on', b); } if (b && !HY.boostWas) whoosh(); HY.boostWas = b; HY.lvl = b ? 2 : 1; } else if (HY.boostWas) { HY.boostWas = false; const bp = document.getElementById('bpill'); if (bp) bp.classList.remove('on'); }
  const sl = clamp((S.speed - 58) / 30, 0, 1); $('speed').style.opacity = (S.state === 'fly' ? sl : 0).toFixed(2);
  // every start: during 3-2-1 the camera glides towards the Jisriya norias, then cuts to the plane at the mission start
  if (S.cd > 0 && S.state === 'fly') { const k = 1 - S.cd / 3.6, d = 75 - 40 * k, sd = 14 - 14 * k; const gy = SCH.gy == null ? (SCH.gy = groundH(SCH.x, SCH.z)) : SCH.gy; camera.position.set(SCH.x + SCH.nx * d + SCH.nz * sd, 20 - 3 * k + gy, SCH.z + SCH.nz * d - SCH.nx * sd); camera.up.set(0, 1, 0); camera.lookAt(SCH.x, SCH.y + gy, SCH.z); plane.visible = false; }
  if (HY.shake > 0) { HY.shake -= dt; const a = HY.shake * 1.6; camera.position.x += (Math.random() - 0.5) * a; camera.position.y += (Math.random() - 0.5) * a; }
  // HUD numbers
  $('spd').textContent = Math.round(S.speed * 3.6);
  $('alt').textContent = Math.max(0, Math.round(S.pos.y - groundH(S.pos.x, S.pos.z)));
  if (eng) { const k = S.speed / 92; eng.o1.frequency.value = 60 + k * 70; eng.o2.frequency.value = 30 + k * 35; eng.f.frequency.value = 350 + k * 900; eng.g.gain.value = S.state === 'fly' ? 0.035 : 0.0; eng.ng.gain.value = S.state === 'fly' ? 0.02 + k * 0.05 : 0; }
}

// ---------- main loop + auto quality ----------
let last = performance.now(), fpsAcc = 0, fpsN = 0, autoDone = Q.level !== 'auto';
Q.cur = Q.level === 'auto' ? (WEAK || TOUCH ? 'mid' : 'high') : Q.level; // high resolution by default; streaming + dynamic resolution keep it smooth
setQuality(Q.cur);
hearts(); foundCount();
function frameBody(now) {
  const dt = Math.min((now - last) / 1000, 0.05); last = now;
  document.body.classList.toggle('inflight', S.state === 'fly' || S.state === 'crash' || S.state === 'walk');
  if (S.paused) { HD.render(0); return; }
  const LITE = Q.cur === 'lite'; LF = (LF + 1) % 2;
  step(dt); if (!LITE || LF) updateCars(LITE ? dt * 2 : dt); updateFW(dt); if (CITY.people && (!LITE || !LF)) CITY.people(LITE ? dt * 2 : dt, S.t);
  for (let i = puffs.length - 1; i >= 0; i--) { const p = puffs[i]; p.userData.t += dt; p.position.addScaledVector(p.userData.v, dt); p.scale.multiplyScalar(1 + dt * 1.2); p.material.opacity = 0.7 * (1 - p.userData.t / 1.8); if (p.userData.t > 1.8) { scene.remove(p); puffs.splice(i, 1); } }
  if (CITY.horses) { const T = performance.now() / 1000; CITY.horses.forEach((h, i) => { if (h.still) { h.g.children[2].rotation.x = 0.35 + Math.max(0, Math.sin(T * 0.5 + i)) * 0.9; return; }
      if (Math.abs(h.cx - S.pos.x) > 1600 || Math.abs(h.cz - S.pos.z) > 1600) return;
      h.t += h.w * dt; const u = Math.cos(h.t) * h.A, v = Math.sin(h.t) * h.B, c = Math.cos(h.rot), s = Math.sin(h.rot);
      h.g.position.set(h.cx + c * u + s * v, 0.3 + Math.abs(Math.sin(T * h.gait)) * 0.12, h.cz - s * u + c * v); if (TER.on) h.g.position.y += terH(h.g.position.x, h.g.position.z);
      const tu = -Math.sin(h.t) * h.A * Math.sign(h.w), tv = Math.cos(h.t) * h.B * Math.sign(h.w); h.g.rotation.y = Math.atan2(c * tu + s * tv, -s * tu + c * tv);
      h.legs.forEach((l, k) => { l.rotation.x = Math.sin(T * h.gait + (k === 0 || k === 3 ? 0 : Math.PI) + (k > 1 ? 0.6 : 0)) * 0.55; }); }); }
  if (CITY.tick && Q.cur !== 'lite') { const T2 = performance.now() / 1000; CITY.tick.forEach((f) => f(dt, T2)); }
  spinners.forEach((w, i) => (w.rotation.z -= dt * (0.35 + (i % 3) * 0.05)));
  ducks.forEach((K) => { K.a += K.w * dt; const ca = Math.cos(K.a) * K.R1, sa = Math.sin(K.a) * K.R2; K.d.position.set(K.C[0] + K.al[0] * ca + K.pp[0] * sa, 0.35 + Math.sin(K.a * 9) * 0.04, K.C[1] + K.al[1] * ca + K.pp[1] * sa); const vu = -Math.sin(K.a) * K.R1 * K.w, vv = Math.cos(K.a) * K.R2 * K.w; K.d.rotation.y = Math.atan2(K.al[0] * vu + K.pp[0] * vv, K.al[1] * vu + K.pp[1] * vv); });
  // challenge sounds (home copy only: window.__ZS holds the user's own clips), never in free flight (user): «النكسة» clip at the Kilaniya bridge jump in the river race (fades with distance), the boat clip through the whole halawa delivery; both over the game music
  if (window.__ZS) { if (!ZS.list) ZS.list = [['river', 'kilaniya_bridge', __ZS.nakse]].filter((z) => z[2] && (!z[1] || LM[z[1]])).map(([m, id, u]) => { const a = new Audio(u); a.loop = true; a.volume = 0; return { m, l: id && LM[id], a }; });
    const on = S.state === 'fly' && MS.mode === 'mission' && MS.def && HY.on;
    // background music from the user's own clips (home copy only): «النكسة» tune, then the boat tune, then the long tune (loops); starts over at the beginning of every challenge / free flight
    if (zsSeqMake()) { const fl = S.state === 'fly' || S.state === 'crash' || S.state === 'walk'; // the same song while walking (user)
      if (fl && !ZS.wasFl) { ZS.seq.forEach((el) => { el.pause(); try { el.currentTime = 0; } catch (e) {} }); ZS.si = 0; }
      ZS.wasFl = fl || (ZS.wasFl && S.state === 'crash');
      const cur = ZS.seq[ZS.si], clip = ZS.list.some((z) => z.a.volume > 0.05), want = HY.on && fl && !clip;
      ZS.seq.forEach((el, i) => { if (i !== ZS.si && !el.paused) el.pause(); });
      if (want && cur.paused) cur.play().catch(() => {}); else if (!want && !cur.paused) cur.pause();
      if (HY.mg) HY.mg.gain.value = HY.on && !fl ? 0.42 : 0; }
    ZS.list.forEach((z) => { let v = 0; if (on && MS.def.id === z.m) v = z.l ? Math.min(1, Math.max(0, (230 - Math.hypot(S.pos.x - z.l.x, S.pos.z - z.l.z)) / 120)) : 0.7; z.a.volume = v; if (v > 0 && z.a.paused) z.a.play().catch(() => {}); else if (v === 0 && !z.a.paused) z.a.pause(); }); }
  jumpers.forEach((J) => { J.t = (J.t + dt) % 4; const t = J.t; if (t < 1) { J.jumper.position.set(30, 7, 4.6); J.jumper.rotation.z = 0; } else if (t < 2) { const u = t - 1; J.jumper.position.set(30 + 1.2 * u, 7 + 2.2 * u - 9.5 * u * u + 0.3, 4.6 + 3 * u); J.jumper.rotation.z = -Math.min(1, u * 1.6) * 1.45; /* «نكسة جنابية»: falls on his side/shoulder */ } else { J.jumper.position.set(30, -3, 8); } const sp = t > 1.85 && t < 2.8 ? (t - 1.85) / 0.95 : 0; J.splash.visible = sp > 0; J.splash.position.set(30, 0.2 + sp * 1.2, 7.6); J.splash.scale.set(0.5 + sp, 0.4 + Math.sin(sp * 3.14) * 1.2, 0.5 + sp); J.splash.material.opacity = 0.9 * (1 - sp); });
  // sun follows the plane so shadows stay sharp around it
  const c = S.state === 'menu' ? camera.position : S.pos;
  sun.position.set(c.x + SUN_DIR.x * 1200, SUN_DIR.y * 1200, c.z + SUN_DIR.z * 1200); sun.target.position.set(c.x, 0, c.z);
  sky.position.copy(camera.position);
  if (toastT > 0) { toastT -= dt; if (toastT <= 0) { $('toast').classList.remove('on'); toastT = 0; } }
  if (nameT > 0) { nameT -= dt; if (nameT <= 0) $('lmname').classList.remove('on'); }
  missionVisuals(dt);
  if (S.state === 'fly' || S.state === 'crash' || S.state === 'walk') drawMinimap();
  HD.render(dt); grabSnap();
  // auto quality: keep checking every ~150 frames (only while nobody picked a quality in settings): slow → step down, smooth → step up once
  if (Q.level === 'auto' && now > 4000) { fpsAcc += 1 / Math.max(dt, 0.001); fpsN++; if (fpsN > 150) { const fps = fpsAcc / fpsN; fpsAcc = fpsN = 0;
      // first the resolution drops a little by itself (HD dynamic resolution); only when it is already at its lowest, the quality steps down
      if (fps < 24 && Q.cur !== 'lite' && HD.dr() <= 0.71) { setQuality(Q.cur === 'high' ? 'mid' : Q.cur === 'mid' ? 'low' : 'lite'); Q.down = true; } else if (fps > 55 && !Q.down && (Q.cur === 'low' || (Q.cur === 'mid' && !WEAK))) setQuality(Q.cur === 'low' ? 'mid' : 'high'); } }
}
// one bad frame (e.g. while the graphics card is being reset) must never stop the game loop
let LF = 0, lastDraw = 0;
function frame(now) { requestAnimationFrame(frame); if (Q.cur === 'lite' && now - lastDraw < 31) return; lastDraw = now; if (ctxLost && renderer.getContext().isContextLost()) return; try { frameBody(now); } catch (e) { console.error(e); } }
requestAnimationFrame(frame);
window.__hama = { plane, ZS, CITY, KB, renderer, scene, MS, MISSIONS, cbox, spinners, startMission, openBrief, missionEnd, FILLED, NB: D.b.length, S, LM, spawn, startPress, setQuality, camera, IN };
$('loading').classList.add('hide');
