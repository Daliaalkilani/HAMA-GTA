// سماء حماة — part 5 of 9 (files run in order and share one scope)
'use strict';
// ---------- the plane ----------
const plane = new THREE.Group();
(function buildPlane() {
  const white = new THREE.MeshStandardMaterial({ color: '#f5f5f2', roughness: 0.35, metalness: 0.2 });
  const accent = new THREE.MeshStandardMaterial({ color: '#19bfc4', roughness: 0.35, metalness: 0.2 }); // Techno Enjaz teal
  const navy = new THREE.MeshStandardMaterial({ color: '#0d2a4a', roughness: 0.4 });
  const prof = []; const L = 8.4;
  for (let i = 0; i <= 20; i++) { const t = i / 20; const r = t < 0.15 ? 0.55 + t * 3 : t < 0.55 ? 1 : 1 - (t - 0.55) * 1.6; prof.push(new THREE.Vector2(Math.max(r, 0.18) * 0.62, t * L)); }
  const fus = new THREE.Mesh(new THREE.LatheGeometry(prof, 16), white); fus.rotation.x = Math.PI / 2; fus.position.z = -L / 2; plane.add(fus); // nose at +z
  const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.64, 0.5, 16, 1, true), accent); stripe.rotation.x = Math.PI / 2; stripe.position.z = 1.6; plane.add(stripe);
  const wing = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.16, 1.6), white); wing.position.set(0, 0.25, 1.0); plane.add(wing);
  [-1, 1].forEach((s) => { const tip = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.18, 1.62), accent); tip.position.set(s * 4.7, 0.25, 1.0); plane.add(tip); });
  const tail = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.12, 0.9), white); tail.position.set(0, 0.2, -3.6); plane.add(tail);
  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.5, 1.1), accent); fin.position.set(0, 0.9, -3.6); plane.add(fin);
  const cab = new THREE.Mesh(new THREE.SphereGeometry(0.62, 12, 8, 0, 6.283, 0, 1.4), M.glass); cab.scale.set(0.9, 0.8, 1.7); cab.position.set(0, 0.45, 1.6); plane.add(cab);
  const spin = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.6, 10), navy); spin.rotation.x = Math.PI / 2; spin.position.z = L / 2 + 0.25; plane.add(spin);
  const prop = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.18, 0.06), navy); prop.position.z = L / 2 + 0.1; plane.add(prop); plane.userData.prop = prop;
  const disc = new THREE.Mesh(new THREE.CircleGeometry(1.35, 24), new THREE.MeshBasicMaterial({ color: '#888', transparent: true, opacity: 0.18, depthWrite: false })); disc.position.z = L / 2 + 0.12; plane.add(disc);
  [-1, 1].forEach((s) => { const w = cyl(0.3, 0.3, 0.2, navy, 10, s * 1.1, -1.15, 1.6); w.rotation.z = Math.PI / 2; plane.add(w); const leg = box(0.1, 0.8, 0.1, navy, s * 1.0, -1.0, 1.6); plane.add(leg); });
  shade(plane);
})();
scene.add(plane);

// smoke puff for crashes
const puffs = []; const puffMat = new THREE.MeshBasicMaterial({ color: '#d8d0c8', transparent: true, opacity: 0.7, depthWrite: false });
function puff(p) { for (let i = 0; i < 18; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(1.5 + rand() * 2, 8, 6), puffMat.clone()); m.position.copy(p); m.userData.v = new THREE.Vector3(rand() - 0.5, rand() * 0.8, rand() - 0.5).multiplyScalar(14); m.userData.t = 0; scene.add(m); puffs.push(m); } }

// ---------- flight state ----------
const S = { pos: new THREE.Vector3(), yaw: 0, pitch: 0, roll: 0, speed: 44, hearts: 3, state: 'menu', found: new Set(), crashT: 0, t: 0 };

const SCH = (() => { const l = LM.jisriya, n = nearestRiver(l.x, l.z); return { x: n.x, z: n.z, y: 11, nx: -n.dx, nz: -n.dz }; })(); // start point: the Jisriya norias on the Orontes (start along the river, facing the wheels)
function spawn() {
  // every free flight starts over the Orontes, facing the Jisriya norias, then flies over them
  S.pos.set(SCH.x + SCH.nx * 130, 42, SCH.z + SCH.nz * 130); S.pos.y += groundH(S.pos.x, S.pos.z);
  S.yaw = Math.atan2(-SCH.nx, -SCH.nz);
  S.pitch = 0; S.roll = 0; S.speed = 44;
}
spawn();

// ---------- input: keyboard + Web Serial (MPU-6050) ----------
const keys = {};
// the laptop keyboard does nothing in the game (students must fly with the sensor); only F-keys (fullscreen etc.) pass
const KB = { on: false, test: false };
// teacher's secret shortcut (user 2026-12-27): Ctrl + Shift + K turns the keyboard on / off for this session only (kids never see a hint)
function kbToast(t) { let d = document.getElementById('kbtoast'); if (!d) { d = document.createElement('div'); d.id = 'kbtoast'; d.style.cssText = 'position:fixed;top:14px;left:50%;transform:translateX(-50%);z-index:99;background:rgba(10,20,30,.85);color:#fff;padding:8px 16px;border-radius:12px;font:600 15px sans-serif;pointer-events:none;transition:opacity .4s'; document.body.appendChild(d); }
  d.textContent = t; d.style.opacity = 1; clearTimeout(d._t); d._t = setTimeout(() => (d.style.opacity = 0), 2200); }
const kbBlock = (e) => { if (e.type === 'keydown' && e.ctrlKey && e.shiftKey && e.code === 'KeyK') { e.stopImmediatePropagation(); e.preventDefault(); if (!e.repeat) { KB.on = KB.test = !KB.test; kbToast(KB.test ? '⌨️ الكيبورد شغّال: الأسهم للطيران، Shift للتسريع، Enter انطلق' : '🔒 الكيبورد مطفى'); } return; }
  if (!KB.test && S.state !== 'walk' && !/^F\d+$/.test(e.code)) { e.stopImmediatePropagation(); e.preventDefault(); } };
addEventListener('keydown', kbBlock, true); addEventListener('keyup', kbBlock, true);
function kbHint() { const el = document.querySelector('#menu .keys'); if (el) el.textContent = 'الطيران بالحساس بس 🎮 · وصّل الأردوينو'; }
setTimeout(kbHint, 0);
addEventListener('keydown', (e) => { keys[e.code] = true; if (e.code === 'Enter' || e.code === 'Space') startPress(); if (e.code === 'KeyC') calibrate(); if (e.code === 'KeyI') { IN.invert = !IN.invert; localSet('inv', IN.invert ? '1' : '0'); toast(IN.invert ? 'الميلان لقدّام = طلوع' : 'الميلان لقدّام = نزول'); } if (e.code === 'KeyQ') cycleQuality(); if (e.code === 'KeyM') musicToggle(); });
addEventListener('keyup', (e) => { keys[e.code] = false; });
const IN = { roll: 0, pitch: 0, btn: 0, r0: 0, p0: 0, raw: null, connected: false, invert: localGet('inv', '0') === '1', last: 0, lines: 0, junk: 0, bytes: 0, baud: 0, err: '', abytes: 0, alines: 0, mpuErr: 0, hello: false };
function calibrate() { if (IN.raw) { IN.r0 = IN.raw[0]; IN.p0 = IN.raw[1]; IN.win = []; toast('تم ضبط الوضع المستوي ✓'); } }
// angle difference that never jumps at ±180°
const adiff = (a, b) => { let d = a - b; while (d > 180) d -= 360; while (d < -180) d += 360; return d; };
const relR = () => adiff(IN.raw[0], IN.r0), relP = () => adiff(IN.raw[1], IN.p0);
// auto level (2026-12-07, user: plane always tilted): for 10 s after the sensor starts talking, whenever it is held still ~0.6 s that pose becomes "flat"
function autoLevel(r, q) {
  const now = performance.now(); if (!IN.lvlT) IN.lvlT = now; if (now - IN.lvlT > 10000) return;
  IN.win = IN.win || []; IN.win.push([r, q]); if (IN.win.length > 30) IN.win.shift(); if (IN.win.length < 30) return;
  let mr = 0, mq = 0; for (const [a, b] of IN.win) { mr += adiff(a, IN.win[0][0]); mq += adiff(b, IN.win[0][1]); } mr = IN.win[0][0] + mr / 30; mq = IN.win[0][1] + mq / 30;
  let v = 0; for (const [a, b] of IN.win) v = Math.max(v, Math.abs(adiff(a, mr)), Math.abs(adiff(b, mq)));
  if (v < 2.5) { const first = !IN.lvlOK; IN.r0 = mr; IN.p0 = mq; IN.lvlOK = true; if (first) toast('تم ضبط الوضع المستوي ✓'); }
}
// Web Serial (fixed 2026-12-06): ONE connection at a time (a second open no longer starts a second reader that closed the port),
// waits long enough for the Uno reset (opening the port restarts the board), switches speed only when garbage bytes arrive,
// recoverable read errors keep the port, a lost reader is re-opened by itself, «ERR,MPU» from the board = sensor wiring problem.
let SPORT = null, SGEN = 0, SRD = null;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function serialLine(line) {
  if (!line) return;
  if (/^HAMASKY/i.test(line)) { IN.hello = true; return; }
  if (/^ERR/i.test(line)) { IN.mpuErr = performance.now(); IN.alines++; const p = line.split(','); IN.btn = parseInt(p[2] || '0', 10) || 0; return; }
  let r, q, b;
  const m = /X:\s*([+-]?[\d.]+).*?Y:\s*([+-]?[\d.]+)/i.exec(line); // the readable test sketch (GyroReadable.ino) works too
  if (m) { r = parseFloat(m[1]); q = parseFloat(m[2]); b = /Button:\s*ON/i.test(line) ? 1 : 0; }
  else { const p = line.split(/[,;\t ]+/); if (p.length < 2) { IN.junk++; return; } r = parseFloat(p[0]); q = parseFloat(p[1]); b = parseInt(p[2] || '0', 10) || 0; }
  if (isNaN(r) || isNaN(q)) { IN.junk++; return; }
  IN.lines++; IN.alines++; IN.mpuErr = 0;
  IN.raw = [r, q]; IN.last = performance.now(); autoLevel(r, q);
  if (b && !IN.btn && performance.now() - (IN.bT || 0) > 400) { IN.bT = performance.now(); startPress(); } // debounce: one press = one step
  IN.btn = b;
}
function serialState(on) { IN.connected = on; $('conn').classList.toggle('on', on); }
// read until the port is lost ('lost'), the speed looks wrong ('baud') or we were told to stop ('stop')
async function readLoop(port, gen) {
  const dec = new TextDecoder(); let buf = '', why = '';
  const t0 = performance.now(); IN.abytes = 0; IN.alines = 0;
  const watch = setInterval(() => {
    if (gen !== SGEN) { why = 'stop'; clearInterval(watch); try { SRD && SRD.cancel(); } catch (e) {} return; }
    // 6 s after opening: bytes came but not one good line → wrong speed. No bytes at all → keep waiting (board without the code / still booting)
    if (!IN.alines && IN.abytes > 20 && performance.now() - t0 > 6000) { why = 'baud'; clearInterval(watch); try { SRD && SRD.cancel(); } catch (e) {} }
    if (IN.alines) clearInterval(watch);
  }, 250);
  let firstGood = false;
  while (port.readable && gen === SGEN && !why) {
    try { SRD = port.readable.getReader(); } catch (e) { await sleep(100); continue; }
    try {
      for (;;) {
        const { value, done } = await SRD.read(); if (done) break;
        IN.abytes += value.length; IN.bytes += value.length;
        buf += dec.decode(value, { stream: true }); let i;
        while ((i = buf.indexOf('\n')) >= 0) { serialLine(buf.slice(0, i).replace(/\r/g, '').trim()); buf = buf.slice(i + 1); }
        if (buf.length > 4096) buf = '';
        if (!firstGood && IN.alines && IN.raw) { firstGood = true; IN.lvlT = 0; IN.lvlOK = false; IN.win = []; }
      }
    } catch (e) { buf = ''; /* break / framing / overrun: the port stays open, take a new reader */ }
    finally { try { SRD.releaseLock(); } catch (e) {} SRD = null; }
    if (!why) await sleep(50);
  }
  clearInterval(watch);
  return why || (gen !== SGEN ? 'stop' : 'lost');
}
async function openPort(port, first) {
  if (SPORT === port) { if (first) toast(IN.connected ? 'الأردوينو موصول ✓' : 'عم يوصل للأردوينو…'); return; }
  if (SPORT) stopSerial();
  SPORT = port; const gen = ++SGEN; IN.err = ''; IN.mpuErr = 0;
  const BAUDS = [115200, 9600]; let bi = 0, lost = 0;
  while (gen === SGEN) {
    const baud = BAUDS[bi % 2];
    try { await port.open({ baudRate: baud, bufferSize: 65536 }); }
    catch (e) {
      const msg = String(e && e.message);
      if (/already open/i.test(msg)) { try { await port.close(); } catch (e2) {} await sleep(400); if (++lost < 4) continue; }
      IN.err = 'busy'; if (first) toast('ما قدرت أوصل للأردوينو · سكّر Serial Monitor وجرّب'); break;
    }
    IN.baud = baud; serialState(true); if (first) { toast('الأردوينو موصول ✓ امسك البلاكة مستوية'); first = false; }
    const why = await readLoop(port, gen);
    try { await port.close(); } catch (e) {}
    if (why === 'stop' || gen !== SGEN) return;
    if (why === 'baud') { bi++; continue; }
    if (++lost > 6) break;            // reader lost: open the same port again
    await sleep(600);
  }
  if (gen === SGEN) { SPORT = null; serialState(false); toast('انفصل الأردوينو · اكبس 🔌 مرة تانية'); }
}
function stopSerial() { SGEN++; const p = SPORT; SPORT = null; serialState(false); try { SRD && SRD.cancel(); } catch (e) {} if (p) setTimeout(() => { p.close().catch(() => {}); }, 300); }
// on-screen sensor status (always visible while flying)
setInterval(() => {
  const el = document.getElementById('sens'); if (!el) return;
  const now = performance.now(), fresh = IN.raw && now - IN.last < 1500;
  let t, c;
  if (!('serial' in navigator)) { t = 'الحساس: افتح اللعبة بـ Chrome أو Edge'; c = 'bad'; }
  else if (!IN.connected) { t = IN.err === 'busy' ? 'الحساس: البورت مشغول · سكّر Serial Monitor' : 'الحساس مو موصول · اكبس 🔌'; c = 'off'; }
  else if (IN.mpuErr && now - IN.mpuErr < 2000) { t = 'الأردوينو شغال بس الحساس ما عم يرد · تأكد SDA→A4  SCL→A5  VCC→5V  GND→GND'; c = 'warn'; }
  else if (!fresh) { t = IN.abytes > 20 ? 'موصول بس القراءات مو مفهومة · ارفع كود اللعبة HamaSky.ino' : (IN.hello ? 'الأردوينو عم يضبط الحساس… خلي البلاكة ثابتة' : 'موصول · عم استنى قراءات (إذا طوّلت ارفع كود HamaSky.ino)'); c = 'warn'; }
  else { const f = (v) => (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(0) + '°'; t = '🎮 الحساس شغال  X ' + f(relR()) + '  Y ' + f(relP()) + (IN.btn ? '  ●' : ''); c = 'ok'; }
  el.textContent = t; el.className = c;
}, 250);
async function connectSerial() {
  if (!('serial' in navigator)) { toast('افتح اللعبة بمتصفح Chrome أو Edge لتشتغل مع الأردوينو'); return; }
  let port; try { port = await navigator.serial.requestPort(); } catch (e) { return; }
  openPort(port, true);
}
if ('serial' in navigator) {
  navigator.serial.addEventListener('connect', (e) => { const p = e.target; if (!SPORT) setTimeout(() => { if (!SPORT) openPort(p, false); }, 1000); });
  navigator.serial.addEventListener('disconnect', (e) => { if (e.target === SPORT) { stopSerial(); toast('انفصل الأردوينو · رح يرجع لحالو أول ما ينوصل'); } });
  // a board allowed before (same browser) opens by itself when the game starts
  navigator.serial.getPorts().then((ps) => { if (ps.length === 1) setTimeout(() => { if (!SPORT) openPort(ps[0], false); }, 1500); }).catch(() => {});
}
function readInput() {
  let roll = 0, pitch = 0, boost = 0;
  if (KB.on || KB.test) {
    if (keys.ArrowLeft || keys.KeyA) roll -= 1; if (keys.ArrowRight || keys.KeyD) roll += 1;
    if (keys.ArrowUp || keys.KeyW) pitch -= 1; if (keys.ArrowDown || keys.KeyS) pitch += 1;
    if (keys.ShiftLeft || keys.ShiftRight) boost = 1;
  }
  if (IN.raw && performance.now() - IN.last < 1500) {
    // gentle sensor steering (user: «التحكم كتير صعب»): bigger dead zone, more tilt needed for full turn, soft curve near the centre, smoothed
    const dz = (v, z) => (Math.abs(v) < z ? 0 : v - Math.sign(v) * z), soft = (x) => { x = clamp(x, -1, 1); return x * (0.35 + 0.65 * Math.abs(x)); };
    const r = soft(dz(relR(), 7) / 45), p = soft(dz(relP(), 7) / 42) * 0.8;
    const now = performance.now(), k = 1 - Math.exp(-(now - (IN.st || now)) / 140); IN.st = now;
    IN.sr = lerp(IN.sr || 0, r, k); IN.sp = lerp(IN.sp || 0, p, k);
    roll = clamp(roll + IN.sr, -1, 1); pitch = clamp(pitch + (IN.invert ? -IN.sp : IN.sp), -1, 1);
    if (IN.btn) boost = 1;
  }
  if (MOB.on) {
    if (MOB.gyro && performance.now() - MOB.gyroT < 600) { roll = clamp(roll + MOB.gr, -1, 1); pitch = clamp(pitch + MOB.gp, -1, 1); }
    if (MOB.touch) { roll = clamp(roll + MOB.tr, -1, 1); pitch = clamp(pitch + MOB.tp, -1, 1); }
    if (MOB.boost) boost = 1;
  }
  return { roll, pitch, boost };
}
// ---------- phone: tilt the phone (gyroscope) or drag a finger ----------
const MOB = { on: matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window, gyro: false, gyroT: 0, gr: 0, gp: 0, b0: null, g0: 0, touch: false, tr: 0, tp: 0, boost: false, inv: localGet('minv', '0') === '1' };
if (MOB.on) {
  document.body.classList.add('mobile');
  const ang = () => (screen.orientation && screen.orientation.angle != null ? screen.orientation.angle : window.orientation || 0);
  const dzs = (v, z, k) => clamp((Math.abs(v) < z ? 0 : v - Math.sign(v) * z) / k, -1, 1);
  addEventListener('deviceorientation', (e) => {
    if (e.beta == null) return;
    const a = ((ang() % 360) + 360) % 360;
    let r, p;
    if (a === 90) { r = e.beta; p = -e.gamma; } else if (a === 270) { r = -e.beta; p = e.gamma; } else { r = e.gamma; p = e.beta; }
    if (MOB.b0 === null || MOB.a0 !== a) { MOB.b0 = r; MOB.g0 = p; MOB.a0 = a; }
    MOB.gyro = true; MOB.gyroT = performance.now();
    MOB.gr = dzs(r - MOB.b0, 3, 28); MOB.gp = dzs(p - MOB.g0, 3, 25) * (MOB.inv ? -1 : 1);
  });
  MOB.recal = () => { MOB.b0 = null; toast('تم التصفير: هي الوضعية المستوية'); };
  // finger drag anywhere on the canvas = virtual stick
  let tid = null, tx = 0, ty = 0;
  canvas.addEventListener('touchstart', (e) => { const t = e.changedTouches[0]; tid = t.identifier; tx = t.clientX; ty = t.clientY; MOB.touch = true; MOB.tr = MOB.tp = 0; }, { passive: true });
  canvas.addEventListener('touchmove', (e) => { for (const t of e.changedTouches) if (t.identifier === tid) { const s = Math.min(innerWidth, innerHeight) * 0.25; MOB.tr = clamp((t.clientX - tx) / s, -1, 1); MOB.tp = clamp((t.clientY - ty) / s, -1, 1); } e.preventDefault(); }, { passive: false });
  const end = (e) => { for (const t of e.changedTouches) if (t.identifier === tid) { tid = null; MOB.touch = false; MOB.tr = MOB.tp = 0; } };
  canvas.addEventListener('touchend', end); canvas.addEventListener('touchcancel', end);
  const bb = $('boost');
  bb.addEventListener('touchstart', (e) => { MOB.boost = true; bb.classList.add('on'); e.preventDefault(); }, { passive: false });
  const be = () => { MOB.boost = false; bb.classList.remove('on'); }; bb.addEventListener('touchend', be); bb.addEventListener('touchcancel', be);
  $('recal').addEventListener('click', () => MOB.recal());
  // start: ask iPhone for motion permission, go fullscreen landscape when allowed
  MOB.start = () => {
    document.body.classList.add('playing');
    try { if (window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission === 'function') DeviceOrientationEvent.requestPermission().catch(() => {}); } catch (e) {}
    try { const de = document.documentElement; const r = de.requestFullscreen ? de.requestFullscreen() : null; if (r && r.then) r.then(() => { try { screen.orientation.lock('landscape').catch(() => {}); } catch (e) {} }).catch(() => {}); } catch (e) {}
    setTimeout(() => { MOB.b0 = null; toast(MOB.gyro ? 'ميّل الموبايل لتطير · ⟳ للتصفير' : 'اسحب بإصبعك على الشاشة لتطير'); }, 1200);
  };
  $('play').addEventListener('click', () => MOB.start());
}

// ---------- audio ----------
let AC = null, eng = null;
function audio() {
  if (AC) return; try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
  const o1 = AC.createOscillator(), o2 = AC.createOscillator(), f = AC.createBiquadFilter(), g = AC.createGain();
  o1.type = 'sawtooth'; o2.type = 'square'; o1.frequency.value = 70; o2.frequency.value = 35;
  f.type = 'lowpass'; f.frequency.value = 500; g.gain.value = 0.0;
  const nb = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  const ns = AC.createBufferSource(); ns.buffer = nb; ns.loop = true; const nf = AC.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = 900; const ng = AC.createGain(); ng.gain.value = 0;
  o1.connect(f); o2.connect(f); f.connect(g); g.connect(AC.destination); ns.connect(nf); nf.connect(ng); ng.connect(AC.destination);
  o1.start(); o2.start(); ns.start();
  eng = { o1, o2, f, g, ng };
}
// phones block sound until a real tap: on EVERY tap create/resume the AudioContext inside the gesture, play a silent blip
// (iOS unlock), ask iOS to treat it as media so the silent switch doesn't mute it, and prime the clip <audio> elements
function unlockAudio() {
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
  audio(); if (!AC) return;
  if (AC.state !== 'running') AC.resume().catch(() => {});
  if (!unlockAudio.done) { try { const b = AC.createBuffer(1, 1, 22050), s = AC.createBufferSource(); s.buffer = b; s.connect(AC.destination); s.start(0); } catch (e) {} }
  if (window.__ZS && !unlockAudio.done) {
    if (!ZS.list) ZS.list = [['river', 'kilaniya_bridge', __ZS.nakse]].filter((z) => z[2] && (!z[1] || LM[z[1]])).map(([m, id, u]) => { const a = new Audio(u); a.loop = true; a.volume = 0; return { m, l: id && LM[id], a }; });
    zsSeqMake();
    [...ZS.list.map((z) => z.a), ...(ZS.seq || [])].filter(Boolean).forEach((el) => { const v = el.volume; el.muted = true; el.play().then(() => { el.pause(); el.muted = false; el.volume = v; }).catch(() => { el.muted = false; }); });
  }
  unlockAudio.done = AC.state === 'running' || unlockAudio.done;
}
['touchend', 'pointerup', 'click', 'keydown'].forEach((ev) => window.addEventListener(ev, unlockAudio, { capture: true, passive: true }));
document.addEventListener('visibilitychange', () => { if (!document.hidden && AC && AC.state !== 'running') AC.resume().catch(() => {}); });
function chime() { if (!AC) return; [659, 880, 1175].forEach((fq, i) => { const o = AC.createOscillator(), g = AC.createGain(); o.type = 'sine'; o.frequency.value = fq; g.gain.setValueAtTime(0, AC.currentTime + i * 0.09); g.gain.linearRampToValueAtTime(0.16, AC.currentTime + i * 0.09 + 0.02); g.gain.exponentialRampToValueAtTime(0.001, AC.currentTime + i * 0.09 + 0.6); o.connect(g); g.connect(AC.destination); o.start(AC.currentTime + i * 0.09); o.stop(AC.currentTime + i * 0.09 + 0.7); }); }
function thud() { if (!AC) return; const b = AC.createBuffer(1, AC.sampleRate * 0.6, AC.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3); const s = AC.createBufferSource(); s.buffer = b; const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 700; const g = AC.createGain(); g.gain.value = 0.6; s.connect(f); f.connect(g); g.connect(AC.destination); s.start(); }


// ---------- HYPE: original 128 BPM music, countdown, impacts, fireworks, speed lines ----------
const HY = { on: localGet('mus', '1') === '1', lvl: 0, next: 0, step: 0, timer: null, mg: null, shake: 0, streak: 0, lastFind: -99, boostWas: false };
const BPM = 128, SIX = 60 / BPM / 4;
// D minor epic: Dm  Bb  F  C (bass roots, chord tones)
const PROG = [[38, [62, 65, 69]], [34, [58, 62, 65]], [41, [60, 65, 69]], [36, [60, 64, 67]]];
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
let NOISE = null;
function noiseBuf() { if (NOISE) return NOISE; NOISE = AC.createBuffer(1, AC.sampleRate, AC.sampleRate); const d = NOISE.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return NOISE; }
function env(g, t, a, peak, dec) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec); }
function kick(t, v) { const o = AC.createOscillator(), g = AC.createGain(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12); env(g, t, 0.002, v || 0.9, 0.32); o.connect(g); g.connect(HY.mg); o.start(t); o.stop(t + 0.4); }
function nz(t, f, q, v, dec, type) { const s = AC.createBufferSource(); s.buffer = noiseBuf(); const fl = AC.createBiquadFilter(); fl.type = type || 'highpass'; fl.frequency.value = f; fl.Q.value = q || 0.7; const g = AC.createGain(); env(g, t, 0.001, v, dec); s.connect(fl); fl.connect(g); g.connect(HY.mg); s.start(t, Math.random() * 0.5); s.stop(t + dec + 0.05); }
function tone(t, m, type, v, dec, cut) { const o = AC.createOscillator(), g = AC.createGain(), f = AC.createBiquadFilter(); o.type = type; o.frequency.value = mtof(m); f.type = 'lowpass'; f.frequency.value = cut || 2400; env(g, t, 0.005, v, dec); o.connect(f); f.connect(g); g.connect(HY.mg); o.start(t); o.stop(t + dec + 0.05); }
function supersaw(t, notes, v, dec, cut) { notes.forEach((m) => [-9, 0, 9].forEach((det) => { const o = AC.createOscillator(), g = AC.createGain(), f = AC.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = mtof(m); o.detune.value = det; f.type = 'lowpass'; f.frequency.setValueAtTime(cut, t); f.frequency.exponentialRampToValueAtTime(cut * 0.35, t + dec); env(g, t, 0.01, v, dec); o.connect(f); f.connect(g); g.connect(HY.mg); o.start(t); o.stop(t + dec + 0.05); })); }
function schedStep(i, t) {
  const bar = Math.floor(i / 16) % 4, st = i % 16, [root, ch] = PROG[bar], L = HY.lvl;
  if (L === 0) { if (st === 0) supersaw(t, ch.map((m) => m - 12), 0.035, SIX * 15, 900); if (st % 4 === 2) tone(t, ch[st % 3] + 12, 'triangle', 0.04, 0.3, 3000); return; }
  if (st % 4 === 0) kick(t, 0.85);
  if (st === 4 || st === 12) { nz(t, 1400, 0.8, 0.28, 0.16, 'bandpass'); nz(t, 4000, 0.5, 0.12, 0.08); }
  if (st % 4 === 2) nz(t, 8000, 0.7, L > 1 ? 0.16 : 0.1, L > 1 ? 0.12 : 0.04);
  if (st % 2 === 1 && L > 1) nz(t, 9000, 0.7, 0.05, 0.03);
  if (st % 4 === 2 || st === 15) { tone(t, root, 'sawtooth', 0.2, SIX * 1.6, 380); tone(t, root - 12, 'sine', 0.26, SIX * 1.8, 200); }
  if (st === 0 || st === 6 || st === 10) supersaw(t, ch, 0.03, SIX * 2.5, L > 1 ? 4200 : 2200);
  if (L > 1) { const arp = [ch[0] + 12, ch[1] + 12, ch[2] + 12, ch[1] + 24]; tone(t, arp[st % 4], 'square', 0.045, SIX * 0.9, 3600); }
  if (bar === 3 && st >= 12 && L > 0) nz(t, 2000 + (st - 12) * 1500, 1, 0.05 + (st - 12) * 0.03, 0.1); // fill into next loop
}
function musicStart() {
  if (!AC || HY.timer) return;
  HY.mg = AC.createGain(); HY.mg.gain.value = HY.on ? 0.42 : 0; const comp = AC.createDynamicsCompressor(); HY.mg.connect(comp); comp.connect(AC.destination);
  HY.next = AC.currentTime + 0.1; HY.step = 0;
  HY.timer = setInterval(() => { while (HY.next < AC.currentTime + 0.12) { schedStep(HY.step, HY.next); HY.next += SIX; HY.step++; } }, 25);
}
function musicToggle() { HY.on = !HY.on; localSet('mus', HY.on ? '1' : '0'); if (HY.mg) HY.mg.gain.setTargetAtTime(HY.on ? 0.42 : 0, AC.currentTime, 0.05); toast(HY.on ? '🔊 الموسيقى شغالة' : '🔇 الموسيقى طافية'); }
function impact(big) { if (!AC || !HY.mg) return; const t = AC.currentTime; kick(t, 1); nz(t, 120, 0.5, big ? 0.7 : 0.4, big ? 1.4 : 0.6, 'lowpass'); nz(t, 3000, 0.5, 0.25, big ? 1.2 : 0.5); if (big) supersaw(t, [62, 69, 74, 77], 0.05, 1.4, 5000); }
function riser(dur) { if (!AC || !HY.mg) return; const t = AC.currentTime, s = AC.createBufferSource(); s.buffer = noiseBuf(); s.loop = true; const f = AC.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 2; f.frequency.setValueAtTime(400, t); f.frequency.exponentialRampToValueAtTime(9000, t + dur); const g = AC.createGain(); g.gain.setValueAtTime(0.01, t); g.gain.linearRampToValueAtTime(0.35, t + dur); g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.05); s.connect(f); f.connect(g); g.connect(HY.mg); s.start(t); s.stop(t + dur + 0.1); }
function beep(m) { if (!AC || !HY.mg) return; const t = AC.currentTime; tone(t, m, 'square', 0.18, 0.35, 4000); kick(t, 0.7); }
function whoosh() { if (!AC || !HY.mg) return; const t = AC.currentTime, s = AC.createBufferSource(); s.buffer = noiseBuf(); const f = AC.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.5; f.frequency.setValueAtTime(600, t); f.frequency.exponentialRampToValueAtTime(5000, t + 0.5); const g = AC.createGain(); env(g, t, 0.15, 0.4, 0.5); s.connect(f); f.connect(g); g.connect(HY.mg); s.start(t); s.stop(t + 0.8); }
function flash(color) { const el = $('flash'); el.style.background = color || '#fff'; el.classList.remove('go'); void el.offsetWidth; el.classList.add('go'); }
// fireworks: GPU points with per-particle velocity, gravity and fade
const fwDot = canvasTex(64, 64, (c, w, h) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,.8)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
const FW = []; const fwMat = new THREE.PointsMaterial({ map: fwDot, size: 4.5, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true });
const FWCOL = ['#ffd34d', '#ff4d6d', '#38e1ff', '#7dff8a', '#ffffff', '#ff9f1c'];
function firework(x, y, z) {
  const n = 220, g = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), col = new Float32Array(n * 3), vel = []; const c = new THREE.Color(FWCOL[Math.floor(rand() * FWCOL.length)]), c2 = new THREE.Color(FWCOL[Math.floor(rand() * FWCOL.length)]);
  for (let i = 0; i < n; i++) { pos.set([x, y, z], i * 3); const u = rand() * 2 - 1, a = rand() * Math.PI * 2, r = Math.sqrt(1 - u * u), sp = 28 + rand() * 18; vel.push(new THREE.Vector3(r * Math.cos(a) * sp, u * sp, r * Math.sin(a) * sp)); (i % 2 ? c : c2).toArray(col, i * 3); }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const pts = new THREE.Points(g, fwMat.clone()); pts.frustumCulled = false; pts.userData = { vel, t: 0 }; scene.add(pts); FW.push(pts);
}
function updateFW(dt) {
  for (let k = FW.length - 1; k >= 0; k--) { const p = FW[k], a = p.geometry.attributes.position; p.userData.t += dt;
    p.userData.vel.forEach((v, i) => { v.y -= 9 * dt; v.multiplyScalar(1 - 1.2 * dt); a.array[i * 3] += v.x * dt; a.array[i * 3 + 1] += v.y * dt; a.array[i * 3 + 2] += v.z * dt; });
    a.needsUpdate = true; p.material.opacity = Math.max(0, 1 - p.userData.t / 2.2);
    if (p.userData.t > 2.2) { scene.remove(p); p.geometry.dispose(); FW.splice(k, 1); } }
}
function celebrate(l) {
  impact(true); flash('rgba(255,211,77,.55)'); HY.shake = 0.5;
  const ahead = S.pos.clone().addScaledVector(new THREE.Vector3(Math.sin(S.yaw), 0, Math.cos(S.yaw)), 90);
  [0, 0.25, 0.5].forEach((d, i) => setTimeout(() => firework(ahead.x + (i - 1) * 40, S.pos.y + 25 + i * 12, ahead.z + (rand() - 0.5) * 30), d * 1000));
  HY.streak = S.t - HY.lastFind < 20 ? HY.streak + 1 : 1; HY.lastFind = S.t;
}
function countdown(after) {
  const el = $('cd'); let n = 3; HY.lvl = 0; S.cd = 3.6; riser(3);
  const tick = () => { el.textContent = n > 0 ? n : 'انطلق!'; el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
    if (n > 0) { beep(74); n--; setTimeout(tick, 900); } else { S.cd = 0; impact(true); flash(); HY.lvl = 1; HY.shake = 0.35; setTimeout(() => el.classList.remove('pop'), 700); if (after) after(); } };
  tick();
}
// ---------- HUD ----------
let toastT = 0;
function toast(t) { const el = $('toast'); el.textContent = t; el.classList.add('on'); toastT = 2.6; }
let nameT = 0;
function showName(l, first) {
  const el = $('lmname'); el.querySelector('b').textContent = l.ar; el.querySelector('i').textContent = first ? (HY.streak > 1 ? '🔥 ×' + HY.streak + ' سلسلة' : 'معلم جديد!') : '';
  el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); nameT = 3.2;
}
function hearts() { $('hearts').innerHTML = [0, 1, 2].map((i) => `<span class="${i < S.hearts ? '' : 'off'}">❤</span>`).join(''); }
const TOTAL = D.lm.length;
function foundCount() { $('found').innerHTML = `<b>${S.found.size}</b><small>/${D.lm.length}</small>`; }

// small «where are we» label by the minimap: neighbourhood + the nearest real place
const PICON = { bus: '🚐', fuel: '⛽', park: '🌳', hospital: '🏥', mosque: '🕌', school: '🏫', college: '🎓', stadium: '🏟️', pitch: '⚽', bank: '🏦', hotel: '🏨', office: '🏢', spot: '📸', food: '🍽️', airport: '✈️', church: '⛪', junction: '🚦' };
function whereTick() {
  const el = $('where'); if (!el) return;
  let hood = null, hd = 1e9; (CITY.hoods || []).forEach((h) => { const d = Math.hypot(h.x - S.pos.x, h.z - S.pos.z); if (d < hd) { hd = d; hood = h; } }); for (const p of CITY.hoodPolys || []) if (pointInPoly(S.pos.x, S.pos.z, p.pts)) { hood = p; hd = 0; break; }
  let lm = null, ld = 230; D.lm.forEach((l) => { const d = Math.hypot(l.x - S.pos.x, l.z - S.pos.z); if (d < ld) { ld = d; lm = l; } });
  const pb = S.nearPlace, parts = [];
  if (lm && (!pb || ld < Math.hypot(pb.x - S.pos.x, pb.z - S.pos.z) + 40)) parts.push('📍 ' + lm.ar); else if (pb) parts.push((PICON[pb.k] || '📍') + ' ' + pb.ar);
  if (hood && hd < 1100) parts.push(hood.n.startsWith('حي') ? hood.n : 'حي ' + hood.n);
  const t = parts.join(' · ') || 'حماة'; if (el.textContent !== t) el.textContent = t;
}
// minimap: pre-rendered map canvas, drawn rotated around the plane
const MAP = (() => {
  const sc = 0.12, W = 5200 * sc, H = 4600 * sc, ox = 2550, oz = 2250;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
  g.fillStyle = '#d9c7a6'; g.fillRect(0, 0, W, H);
  const P = (q) => [(q[0] + ox) * sc, (q[1] + oz) * sc];
  g.fillStyle = '#9cc27a'; D.g.forEach((p) => { g.beginPath(); p.forEach((q, i) => { const [x, y] = P(q); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.fill(); });
  g.fillStyle = '#efe5d2'; D.b.forEach(([p]) => { g.beginPath(); p.forEach((q, i) => { const [x, y] = P(q); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.fill(); });
  g.lineCap = 'round'; g.lineJoin = 'round';
  [[1, 1.2, '#ffffff'], [2, 2, '#fff2c8'], [3, 3, '#ffcf6e']].forEach(([c, w, col]) => { g.strokeStyle = col; g.lineWidth = w; roads.filter((r) => r.c === c).forEach((r) => { g.beginPath(); r.p.forEach((q, i) => { const [x, y] = P(q); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke(); }); });
  g.strokeStyle = '#3d9be0'; g.lineWidth = 5; river.forEach((r) => { g.beginPath(); r.p.forEach((q, i) => { const [x, y] = P(q); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke(); });
  g.fillStyle = '#7fae5a'; g.beginPath(); g.ellipse((castle.cx + ox) * sc, (castle.cz + oz) * sc, castle.rx * sc, castle.rz * sc, 0, 0, 7); g.fill();
  return { cv, sc, ox, oz };
})();
const mm = $('mm'), mg = mm.getContext('2d');
function drawMinimap() {
  const R = mm.width / 2, sc = MAP.sc * 1.6;
  mg.save(); mg.clearRect(0, 0, mm.width, mm.height);
  mg.beginPath(); mg.arc(R, R, R - 2, 0, 7); mg.clip();
  mg.fillStyle = '#d9c7a6'; mg.fillRect(0, 0, mm.width, mm.height);
  mg.translate(R, R); mg.rotate(S.yaw + Math.PI); mg.scale(1.6, 1.6);
  mg.drawImage(MAP.cv, -(S.pos.x + MAP.ox) * MAP.sc, -(S.pos.z + MAP.oz) * MAP.sc);
  mg.setTransform(1, 0, 0, 1, 0, 0);
  // landmark dots
  D.lm.forEach((l) => {
    const dx = (l.x - S.pos.x) * sc, dz = (l.z - S.pos.z) * sc, a = S.yaw + Math.PI;
    let x = dx * Math.cos(a) - dz * Math.sin(a), y = dx * Math.sin(a) + dz * Math.cos(a);
    const d = Math.hypot(x, y); if (d > R - 10) { x *= (R - 10) / d; y *= (R - 10) / d; }
    if (MS.mode === 'mission' && l.id !== 'school') { mg.fillStyle = 'rgba(80,60,40,.45)'; mg.beginPath(); mg.arc(R + x, R + y, 3, 0, 7); mg.fill(); return; }
    mg.fillStyle = l.id === 'school' ? '#f4b400' : S.found.has(l.id) ? '#19bfc4' : '#d6336c';
    mg.beginPath(); mg.arc(R + x, R + y, l.id === 'school' ? 6 : 4.5, 0, 7); mg.fill(); mg.strokeStyle = '#fff'; mg.lineWidth = 1.5; mg.stroke();
  });
  // icons of real places near the plane (mosque, hospital, school, college, bank, restaurant ...)
  if (CITY.places) { const a = S.yaw + Math.PI, ca = Math.cos(a), sa = Math.sin(a), lim = (R - 8) / sc; mg.font = '11px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif'; mg.textAlign = 'center'; mg.textBaseline = 'middle';
    for (const q of CITY.places) { const ddx = q.x - S.pos.x, ddz = q.z - S.pos.z; if (Math.abs(ddx) > lim || Math.abs(ddz) > lim) continue; const dx = ddx * sc, dz = ddz * sc, x = dx * ca - dz * sa, y = dx * sa + dz * ca; if (Math.hypot(x, y) > R - 8) continue; const ic = PICON[q.k]; if (!ic) continue; mg.fillStyle = 'rgba(255,255,255,.85)'; mg.beginPath(); mg.arc(R + x, R + y, 7, 0, 7); mg.fill(); mg.fillStyle = '#000'; mg.fillText(ic, R + x, R + y + 1); } }
  if (MS.mode === 'mission') MS.marks.forEach((m) => {
    const dx = (m.x - S.pos.x) * sc, dz = (m.z - S.pos.z) * sc, a = S.yaw + Math.PI;
    let x = dx * Math.cos(a) - dz * Math.sin(a), y = dx * Math.sin(a) + dz * Math.cos(a);
    const d = Math.hypot(x, y); if (d > R - 10) { if (!m.big) return; x *= (R - 10) / d; y *= (R - 10) / d; }
    const r = m.big ? 7 + Math.sin(S.t * 6) * 1.5 : 4;
    mg.fillStyle = m.c; mg.beginPath(); mg.arc(R + x, R + y, r, 0, 7); mg.fill(); mg.strokeStyle = '#0d2a4a'; mg.lineWidth = 2; mg.stroke();
  });
  // plane arrow
  mg.fillStyle = '#fff'; mg.strokeStyle = '#0d2a4a'; mg.lineWidth = 2;
  mg.beginPath(); mg.moveTo(R, R - 11); mg.lineTo(R + 8, R + 9); mg.lineTo(R, R + 4); mg.lineTo(R - 8, R + 9); mg.closePath(); mg.fill(); mg.stroke();
  mg.restore();
  mg.strokeStyle = 'rgba(255,255,255,.9)'; mg.lineWidth = 4; mg.beginPath(); mg.arc(R, R, R - 2, 0, 7); mg.stroke();
}

// ---------- lift the finished city onto the real terrain ----------
function tessellate(g, maxL) {
  // split long triangle edges (in x/z) so flat things (roads, parks, rivers banks) can bend with the ground
  if (g.index) g = g.toNonIndexed();
  const names = Object.keys(g.attributes), src = names.map((k) => g.attributes[k]), out = names.map(() => []);
  const P = g.attributes.position, m2 = maxL * maxL, tri = [], cnt = P.count;
  const get = (ai, i) => { const s = src[ai], r = []; for (let k = 0; k < s.itemSize; k++) r.push(s.array[i * s.itemSize + k]); return r; };
  const vtx = (i) => names.map((_, ai) => get(ai, i));
  const mid = (a, b) => a.map((arr, ai) => arr.map((x, k) => (x + b[ai][k]) / 2));
  const pi = names.indexOf('position');
  const d2 = (a, b) => (a[pi][0] - b[pi][0]) ** 2 + (a[pi][2] - b[pi][2]) ** 2;
  let budget = 400000;
  const split = (a, b, c, depth) => {
    const ab = d2(a, b), bc = d2(b, c), ca = d2(c, a), mx = Math.max(ab, bc, ca);
    if (mx <= m2 || depth > 12 || budget <= 0) { [a, b, c].forEach((v) => v.forEach((arr, ai) => out[ai].push(...arr))); budget--; return; }
    if (mx === ab) { const m = mid(a, b); split(a, m, c, depth + 1); split(m, b, c, depth + 1); }
    else if (mx === bc) { const m = mid(b, c); split(a, b, m, depth + 1); split(a, m, c, depth + 1); }
    else { const m = mid(c, a); split(a, b, m, depth + 1); split(m, b, c, depth + 1); }
  };
  for (let i = 0; i + 2 < cnt; i += 3) split(vtx(i), vtx(i + 1), vtx(i + 2), 0);
  const ng = new THREE.BufferGeometry(); names.forEach((k, ai) => ng.setAttribute(k, new THREE.Float32BufferAttribute(out[ai], src[ai].itemSize)));
  ng.groups = []; return ng;
}
// highest ground within r metres (things never get buried on a slope); nothing goes below the water level
function hiAt(x, z, r) { let m = terH(x, z); if (r) for (const [a, b] of [[r, 0], [-r, 0], [0, r], [0, -r]]) m = Math.max(m, terH(x + a, z + b)); return Math.max(0, m); }
function drapeTerrain() {
  if (TER.off) return;
  scene.updateMatrixWorld(true);
  const done = new Set(), skip = new Set([sky, sun, sun.target, hemi, plane, ...vehMeshes, ...ducks.map((k) => k.d)]);
  (CITY.dyn || []).forEach((o) => skip.add(o));
  const box = new THREE.Box3(), sz = new THREE.Vector3(), ctr = new THREE.Vector3(), v = new THREE.Vector3(), inv = new THREE.Matrix4(), m4 = new THREE.Matrix4(), pv = new THREE.Vector3(), pq = new THREE.Quaternion(), ps = new THREE.Vector3();
  const lift = (o, dy) => { // move an object up by dy world metres
    if (!dy) return; const par = o.parent; if (par && par !== scene) { par.getWorldPosition(v); const w = v.y; v.set(0, 0, 0); const loc = par.worldToLocal(o.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, dy, 0))); o.position.copy(loc); } else o.position.y += dy; };
  const perVertex = (m) => {
    let g = m.geometry; if (done.has(g)) g = g.clone(); 
    if (g.attributes.position.count < 2e6) g = tessellate(g, 14);
    m.geometry = g; done.add(g);
    m.updateMatrixWorld(true); inv.copy(m.matrixWorld).invert();
    const P = g.attributes.position;
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld); v.y += terH(v.x, v.z); v.applyMatrix4(inv); P.setXYZ(i, v.x, v.y, v.z); }
    P.needsUpdate = true; if (g.attributes.normal) g.computeVertexNormals(); g.computeBoundingSphere(); g.computeBoundingBox();
  };
  const visit = (o) => {
    if (skip.has(o) || o.isLight || o.isCamera || o.userData.noDrape) return;
    if (o.isMesh && o.material && (o.material === waterMat)) return;
    if (o.isInstancedMesh) {
      o.updateMatrixWorld(true);
      for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m4); m4.decompose(pv, pq, ps); v.copy(pv).applyMatrix4(o.matrixWorld); pv.y += hiAt(v.x, v.z, 6) / (o.parent ? o.parent.getWorldScale(ps.clone()).y || 1 : 1); m4.compose(pv, pq, ps); o.setMatrixAt(i, m4); }
      o.instanceMatrix.needsUpdate = true; if (o.computeBoundingSphere) o.computeBoundingSphere(); return;
    }
    box.setFromObject(o); if (box.isEmpty()) { o.children.slice().forEach(visit); return; }
    box.getSize(sz); box.getCenter(ctr);
    if (ctr.y > 150 && box.min.y > 60) return; // clouds, sky things
    if (Math.max(sz.x, sz.z) < 70 && !o.isPoints) { lift(o, terH(ctr.x, ctr.z) < 0.3 ? 0 : Math.max(hiAt(ctr.x, ctr.z, 0), terH(box.min.x, box.min.z), terH(box.max.x, box.min.z), terH(box.min.x, box.max.z), terH(box.max.x, box.max.z), 0)); o.updateMatrixWorld(true); return; }
    if (o.isMesh) perVertex(o);
    o.children.slice().forEach(visit);
  };
  // the terrain itself: a 20 m grid over the 9.6 km map whose vertices are exactly the height samples; the old flat plane stays below it as the far horizon
  const n = TER.n, tg = new THREE.PlaneGeometry(TER.s * (n - 1), TER.s * (n - 1), n - 1, n - 1); tg.rotateX(-Math.PI / 2);
  const TP = tg.attributes.position, half = TER.s * (n - 1) / 2;
  for (let i = 0; i < TP.count; i++) { const x = TP.getX(i) + TER.o + half, z = TP.getZ(i) + TER.o + half; TP.setXYZ(i, x, TER.a[(Math.round((z - TER.o) / TER.s)) * n + Math.round((x - TER.o) / TER.s)] / 4 - 12, z); }
  tg.computeVertexNormals();
  const UV = tg.attributes.uv; for (let i = 0; i < UV.count; i++) UV.setXY(i, UV.getX(i) * (TER.s * (n - 1) / 14000) * 1, UV.getY(i) * (TER.s * (n - 1) / 14000)); 
  const terr = new THREE.Mesh(tg, ground.material); terr.receiveShadow = true; ground.position.y = -3;
  scene.children.slice().forEach(visit);
  scene.add(terr);
  colliders.forEach((b) => { if (b.abs) return; let cx = 0, cz = 0; b.pts.forEach((q) => { cx += q[0]; cz += q[1]; }); cx /= b.pts.length; cz /= b.pts.length; b.h += terH(cx, cz); });
  extraColliders.forEach((c) => { c.h += terH(c.x, c.z); });
  (CITY.horses || []).forEach((h) => { if (h.still) return; });
  TER.on = true;
}
drapeTerrain();
// ---------- performance: cut the giant city meshes into 600 m tiles so the camera and the sun's shadow only draw what is near ----------
// (one mesh for all 19 000 buildings was drawn whole every frame, twice with shadows; weak laptop GPUs then reset = black screen)
function tileBigMeshes() {
  const TS = 600, list = [];
  scene.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && o.parent === scene && !Array.isArray(o.material) && o !== sky && o.geometry && o.geometry.attributes.position && o.geometry.attributes.position.count > 30000 && o.position.lengthSq() === 0 && o.rotation.x === 0 && o.rotation.y === 0 && o.scale.x === 1) list.push(o); });
  let made = 0;
  list.forEach((o) => {
    let g = o.geometry; if (g.groups && g.groups.length > 1) return; if (g.index) g = g.toNonIndexed();
    const P = g.attributes.position, names = Object.keys(g.attributes), buckets = new Map();
    for (let t = 0; t < P.count; t += 3) { const cx = (P.getX(t) + P.getX(t + 1) + P.getX(t + 2)) / 3, cz = (P.getZ(t) + P.getZ(t + 1) + P.getZ(t + 2)) / 3, k = Math.floor(cx / TS) + ',' + Math.floor(cz / TS); let b = buckets.get(k); if (!b) buckets.set(k, (b = [])); b.push(t); }
    if (buckets.size < 2) return;
    buckets.forEach((tris) => {
      const ng = new THREE.BufferGeometry();
      names.forEach((nm) => { const a = g.attributes[nm], sz = a.itemSize, src = a.array, out = new src.constructor(tris.length * 3 * sz); let w = 0; for (const t of tris) for (let v = 0; v < 3; v++) { const i0 = (t + v) * sz; for (let k = 0; k < sz; k++) out[w++] = src[i0 + k]; } ng.setAttribute(nm, new THREE.BufferAttribute(out, sz, a.normalized)); });
      ng.computeBoundingSphere(); ng.computeBoundingBox();
      const m = new THREE.Mesh(ng, o.material); m.castShadow = o.castShadow; m.receiveShadow = o.receiveShadow; m.renderOrder = o.renderOrder; m.userData = o.userData; scene.add(m); made++;
    });
    scene.remove(o); o.geometry.dispose(); if (g !== o.geometry) g.dispose();
  });
  CITY.tiles = made;
}
tileBigMeshes();
camera.far = 4600; camera.updateProjectionMatrix(); // fog has hidden everything past ~4 km anyway
