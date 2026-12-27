// سماء حماة — part 7 of 9 (files run in order and share one scope)
'use strict';
// ---------- story mode: «مهرجان حماة» — six missions around Hama ----------
// Each mission: setup() builds its objects, tick(dt) runs the logic, done when MS.need reaches 0.
// Crash in a mission = respawn at the last checkpoint with a 5 s penalty (no hearts).
const MS = {
  mode: 'free', idx: 0, def: null, t: 0, limit: 60, objs: [], marks: [], target: null, cp: null, crashes: 0,
  got: 0, need: 0, photos: [], snap: false, storm: 0, lastTick: -1, carry: false, ended: false,
  // every time the game is opened the challenges start locked again (user 2026-12-02): progress lives only while the page is open
  stars: (() => { localSet('stars', '[]'); localSet('all', '0'); return []; })(),
};
const MS_FWD = new THREE.Vector3();
function saveStars() { localSet('stars', JSON.stringify(MS.stars)); }
const unlocked = (i) => i === 0 || (MS.stars[i - 1] || 0) > 0 || localGet('all', '0') === '1';

// ----- sounds -----
const PENTA = [74, 76, 79, 81, 83, 86, 88, 91, 93, 95, 98, 100];
function sDing(n) { if (!AC || !HY.mg) return; const t = AC.currentTime, m = PENTA[Math.min(n, PENTA.length - 1)]; tone(t, m, 'triangle', 0.22, 0.5, 6000); tone(t + 0.06, m + 12, 'sine', 0.1, 0.4, 8000); kick(t, 0.5); }
function sPick() { if (!AC || !HY.mg) return; const t = AC.currentTime; [69, 74, 78, 81].forEach((m, i) => tone(t + i * 0.07, m, 'square', 0.12, 0.25, 3500)); }
function sShutter() { if (!AC || !HY.mg) return; const t = AC.currentTime; nz(t, 2500, 0.8, 0.5, 0.04); nz(t + 0.09, 1800, 0.8, 0.45, 0.06); tone(t, 98, 'sine', 0.06, 0.08); }
function sPop() { if (!AC || !HY.mg) return; const t = AC.currentTime; nz(t, 900, 1.2, 0.7, 0.12, 'bandpass'); tone(t, 91 + Math.floor(Math.random() * 5), 'sine', 0.15, 0.12); }
function sThunder() { if (!AC || !HY.mg) return; const t = AC.currentTime; nz(t, 140, 0.5, 0.9, 2.6, 'lowpass'); nz(t + 0.05, 600, 0.6, 0.35, 0.8, 'lowpass'); kick(t, 0.8); }
function sTick(hi) { if (!AC || !HY.mg) return; tone(AC.currentTime, hi ? 93 : 88, 'square', 0.1, 0.07, 5000); }
function sWin() { if (!AC || !HY.mg) return; const t = AC.currentTime; [62, 66, 69, 74, 78, 81].forEach((m, i) => tone(t + i * 0.09, m, 'square', 0.13, 0.3, 4500)); supersaw(t + 0.55, [62, 66, 69, 74], 0.06, 1.8, 6000); kick(t + 0.55, 1); nz(t + 0.55, 3000, 0.5, 0.3, 1.2); }
function sFail() { if (!AC || !HY.mg) return; const t = AC.currentTime; [69, 65, 62, 57].forEach((m, i) => tone(t + i * 0.18, m, 'sawtooth', 0.12, 0.35, 1800)); }

// ----- shared 3D helpers -----
const glow = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
const ringGeo = new THREE.TorusGeometry(9, 1.35, 10, 40), ringMatOn = new THREE.MeshBasicMaterial({ color: '#ffd34d', fog: false }), ringMatOff = new THREE.MeshBasicMaterial({ color: '#ffb000', transparent: true, opacity: 0.35, depthWrite: false });
const ringHalo = glow('#ffe58a', 0.25), haloGeo = new THREE.TorusGeometry(9, 2.6, 8, 40);
function addObj(o) { scene.add(o); MS.objs.push(o); return o; }
function clearObjs() { MS.objs.forEach((o) => { scene.remove(o); }); MS.objs = []; MS.marks = []; MS.target = null; }
function blockedAt(x, y, z, r) {
  if (hitTest(x, y, z)) return true;
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; if (hitTest(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.8, z + Math.sin(a) * r)) return true; }
  return false;
}
function segBlocked(a, b) { const n = Math.ceil(a.distanceTo(b) / 6); for (let i = 1; i < n; i++) { const p = a.clone().lerp(b, i / n); if (hitTest(p.x, p.y, p.z) || hitTest(p.x, p.y - 4, p.z)) return true; } return false; }
// rings along a list of points; each ring is pushed up (or sideways for the river) until it and the line to it are clear
function makeRings(pts, opt) {
  opt = opt || {};
  const out = [], sc = (opt.scale || 1) * 1.35, cl = 10.5 * sc; // bigger rings (user: hard to fly through)
  pts.forEach((p, i) => {
    const q = p.clone(); q.y += terH(q.x, q.z);
    if (opt.side) { const offs = [0, 6, -6, 11, -11]; let ok = false; for (const o of offs) { const t = q.clone().addScaledVector(opt.side[i], o); if (!blockedAt(t.x, t.y, t.z, cl)) { q.copy(t); ok = true; break; } } if (!ok) while (blockedAt(q.x, q.y, q.z, cl) && q.y < 400) q.y += 4; }
    else while (blockedAt(q.x, q.y, q.z, cl) && q.y < 400) q.y += 4;
    out.push(q);
  });
  for (let pass = 0; pass < 6; pass++) for (let i = 1; i < out.length; i++) if (segBlocked(out[i - 1], out[i])) { out[i].y += 6; out[i - 1].y += 3; }
  return out.map((p, i) => {
    const nx = out[Math.min(i + 1, out.length - 1)], pv = out[Math.max(i - 1, 0)];
    const dir = nx.clone().sub(pv); dir.y *= 0.5; dir.normalize();
    const g = new THREE.Group(); g.position.copy(p);
    const m = new THREE.Mesh(ringGeo, ringMatOff); g.add(m);
    const h = new THREE.Mesh(haloGeo, ringHalo); h.visible = false; g.add(h);
    // rings on a bend are bigger (user: «الحلقة التاسعة صعب الفوتة فيها اثناء الانعطاف»): up to +70% for a sharp turn
    let k = 1; if (i > 0 && i < out.length - 1) { const u = p.clone().sub(pv).setY(0).normalize(), w = nx.clone().sub(p).setY(0).normalize(); k = 1 + Math.min(0.7, Math.acos(clamp(u.dot(w), -1, 1)) / 0.9); }
    const sk = sc * k; g.lookAt(p.clone().add(dir)); g.scale.setScalar(sk); addObj(g);
    return { g, m, h, p, n: dir, prev: null, sc: sk, R: 13.5 * sk };
  });
}
function beacon(x, z, col, r) {
  const g = new THREE.Group(); g.position.set(x, groundH(x, z), z);
  const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 520, 24, 1, true), glow(col, 0.22)); c.position.y = 260; g.add(c);
  const c2 = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.35, r * 0.35, 520, 12, 1, true), glow(col, 0.35)); c2.position.y = 260; g.add(c2);
  const base = new THREE.Mesh(new THREE.TorusGeometry(r, 1.4, 6, 40), glow(col, 0.8)); base.rotation.x = Math.PI / 2; base.position.y = 2; g.add(base);
  g.userData = { r, base }; return addObj(g);
}
// top view of a tray (صدر) of halawet el-jibn, drawn on a canvas (used for the icons instead of an emoji)
function drawTray(g, cx, cy, R) {
  g.fillStyle = '#c8963e'; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill(); g.strokeStyle = '#8a5f1f'; g.lineWidth = R * 0.07; g.stroke();
  g.lineCap = 'round';
  [[0.72, 12], [0.45, 8], [0.18, 4]].forEach(([r, n], k) => { for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + k * 0.3, x = cx + Math.cos(a) * r * R, y = cy + Math.sin(a) * r * R, dx = Math.cos(a) * R * 0.1, dy = Math.sin(a) * R * 0.1;
    g.strokeStyle = '#d9cfb6'; g.lineWidth = R * 0.17; g.beginPath(); g.moveTo(x - dx, y - dy); g.lineTo(x + dx, y + dy); g.stroke();
    g.strokeStyle = '#f7efdc'; g.lineWidth = R * 0.13; g.stroke();
    g.fillStyle = '#6fa83a'; g.beginPath(); g.arc(x, y, R * 0.04, 0, 7); g.fill(); } });
}
const TRAY_URL = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; drawTray(c.getContext('2d'), 64, 64, 60); return c.toDataURL(); })();
// one consistent icon set for the challenge cards (flat, navy outline, game palette, each tied to Hama) instead of device emoji
const ICO = (() => {
  const N = '#1b2a4a', sv = (b) => `<svg viewBox="0 0 64 64" width="1em" height="1em" style="vertical-align:-0.12em;overflow:visible" stroke-linejoin="round" stroke-linecap="round">${b}</svg>`;
  let tray = `<circle cx="32" cy="32" r="27" fill="#e3b04b" stroke="${N}" stroke-width="3"/><circle cx="32" cy="32" r="21.5" fill="#f6efdc" stroke="#c89335" stroke-width="2"/>`;
  [[15, 10, 0], [7.5, 5, 0.6]].forEach(([r, n, o]) => { for (let i = 0; i < n; i++) { const a = i / n * 6.283 + o, x = 32 + Math.cos(a) * r, y = 32 + Math.sin(a) * r; tray += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="5.2" ry="2.6" transform="rotate(${(a * 57.3 + 90).toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})" fill="#fffaf0" stroke="#d2bf93" stroke-width="1.2"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="1.3" fill="#6fa83a"/>`; } });
  tray += `<circle cx="32" cy="32" r="2.4" fill="#6fa83a"/>`;
  let spokes = ''; for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; spokes += `<line x1="32" y1="26" x2="${(32 + Math.cos(a) * 19).toFixed(1)}" y2="${(26 + Math.sin(a) * 19).toFixed(1)}" stroke="#8a5a32" stroke-width="2.4"/>`; }
  return {
    rings: sv(`<circle cx="32" cy="32" r="24" fill="none" stroke="#f2662f" stroke-width="9"/><circle cx="32" cy="32" r="28.5" fill="none" stroke="${N}" stroke-width="2.5"/><circle cx="32" cy="32" r="19.5" fill="none" stroke="${N}" stroke-width="2.5"/><path d="M27 47V23h10v24z" fill="#f3e6c8" stroke="${N}" stroke-width="2.5"/><path d="M25.5 23L32 15l6.5 8z" fill="#f2662f" stroke="${N}" stroke-width="2.5"/><circle cx="32" cy="29" r="3.3" fill="#fff" stroke="${N}" stroke-width="1.8"/><path d="M30 47v-6a2 2 0 0 1 4 0v6" fill="${N}"/>`),
    balloons: sv(`<path d="M21 33Q25 46 32 58M43 31Q38 46 32 58M32 26V58" fill="none" stroke="${N}" stroke-width="1.8"/><ellipse cx="21" cy="22" rx="9.5" ry="11.5" fill="#f2662f" stroke="${N}" stroke-width="2.6"/><ellipse cx="43" cy="20" rx="9.5" ry="11.5" fill="#2bb5c0" stroke="${N}" stroke-width="2.6"/><ellipse cx="32" cy="14" rx="9" ry="11" fill="#ffd34d" stroke="${N}" stroke-width="2.6"/><ellipse cx="29" cy="9.5" rx="2.2" ry="3.4" fill="#fff" opacity=".8"/><ellipse cx="18" cy="17.5" rx="2.2" ry="3.4" fill="#fff" opacity=".7"/><ellipse cx="40" cy="15.5" rx="2.2" ry="3.4" fill="#fff" opacity=".7"/>`),
    photo: sv(`<rect x="20" y="10" width="18" height="10" rx="3" fill="${N}"/><rect x="5" y="17" width="54" height="38" rx="8" fill="#2bb5c0" stroke="${N}" stroke-width="3"/><circle cx="32" cy="36" r="14" fill="${N}"/><circle cx="32" cy="36" r="10" fill="#f7e3b5"/><path d="M22.5 40Q27 30 32 30Q37 30 41.5 40Q32 46 22.5 40z" fill="#6a9a45"/><rect x="29" y="27.5" width="6" height="4" fill="#d9c49a"/><circle cx="50" cy="25" r="2.8" fill="#ffd34d" stroke="${N}" stroke-width="1.5"/>`),
    deliver: sv(tray),
    river: sv(`<circle cx="32" cy="26" r="19" fill="none" stroke="#8a5a32" stroke-width="4"/>${spokes}<circle cx="32" cy="26" r="4" fill="#8a5a32" stroke="${N}" stroke-width="2"/><path d="M28 30h8l3 18H25z" fill="#e9d9b8" stroke="${N}" stroke-width="2.5"/><path d="M2 46q7.5-6 15 0t15 0t15 0t15 0V60H2z" fill="#2bb5c0" stroke="${N}" stroke-width="2.6"/><path d="M8 54q4-3 8 0M36 54q4-3 8 0" fill="none" stroke="#fff" stroke-width="2"/>`),
    storm: sv(`<path d="M8 20H38a8 8 0 1 0-8-8" fill="none" stroke="#c98d3f" stroke-width="5"/><path d="M4 33H46a8 8 0 1 1-8 8" fill="none" stroke="#e0b06b" stroke-width="5"/><path d="M12 46H30" fill="none" stroke="#c98d3f" stroke-width="5"/><circle cx="52" cy="14" r="9" fill="#ffd34d" opacity=".35"/><circle cx="52" cy="14" r="5.5" fill="#ffb21d" stroke="${N}" stroke-width="2.4"/>`),
    free: sv(`<rect x="28" y="5" width="8" height="52" rx="4" fill="#fff" stroke="${N}" stroke-width="2.6"/><rect x="3" y="24" width="58" height="11" rx="5.5" fill="#ffd34d" stroke="${N}" stroke-width="2.6"/><rect x="18" y="49" width="28" height="7" rx="3.5" fill="#ffd34d" stroke="${N}" stroke-width="2.4"/><path d="M24 4h16" stroke="${N}" stroke-width="3"/><circle cx="32" cy="15" r="2.6" fill="#2bb5c0"/>`),
    lock: sv(`<path d="M22 29v-8a10 10 0 0 1 20 0v8" fill="none" stroke="${N}" stroke-width="5"/><rect x="13" y="28" width="38" height="29" rx="7" fill="#c9d1da" stroke="${N}" stroke-width="3"/><circle cx="32" cy="40" r="3.6" fill="${N}"/><path d="M32 42v7" stroke="${N}" stroke-width="3.4"/>`),
  };
})();
function iconSprite(txt, size) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d');
  g.fillStyle = 'rgba(13,42,74,.85)'; g.beginPath(); g.arc(64, 64, 58, 0, 7); g.fill(); g.lineWidth = 6; g.strokeStyle = '#ffd34d'; g.stroke();
  if (txt === 'TRAY') drawTray(g, 64, 64, 42); else { g.font = '64px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 64, 70); }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), fog: false, depthTest: false, transparent: true }));
  s.scale.set(size, size, 1); s.renderOrder = 10; return s;
}
const BAL_COL = ['#ff3b5c', '#ffd34d', '#19bfc4', '#7dff8a', '#ff9f1c', '#b46cff', '#ff6fd8'];
function balloon(x, y, z, i) {
  y += terH(x, z);
  const g = new THREE.Group(); g.position.set(x, y, z);
  const mat = new THREE.MeshStandardMaterial({ color: BAL_COL[i % BAL_COL.length], roughness: 0.25, metalness: 0.05, emissive: BAL_COL[i % BAL_COL.length], emissiveIntensity: 0.25 });
  const b = new THREE.Mesh(new THREE.SphereGeometry(4.6, 16, 12), mat); b.scale.y = 1.2; g.add(b);
  const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: fwDot, color: BAL_COL[i % BAL_COL.length], transparent: true, opacity: 0.55, depthWrite: false, fog: false, blending: THREE.AdditiveBlending })); gl.scale.set(30, 30, 1); g.add(gl);
  const k = new THREE.Mesh(new THREE.ConeGeometry(0.9, 1.4, 8), mat); k.position.y = -5.9; g.add(k);
  const s = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 9, 4), new THREE.MeshBasicMaterial({ color: '#ffffff' })); s.position.y = -11; g.add(s);
  g.userData = { y0: y, ph: i * 1.7, alive: true }; return addObj(g);
}
// tray (صدر) of Hama halawet el-jibn hanging under the plane while carried: brass tray, cream rolls in rings, pistachio on top
const cbox = (() => {
  const g = new THREE.Group(), rolls = []; g.userData.rolls = rolls;
  const brass = new THREE.MeshStandardMaterial({ color: '#c8963e', metalness: 0.75, roughness: 0.32 });
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(2.45, 2.25, 0.16, 32), brass));
  const rim = new THREE.Mesh(new THREE.TorusGeometry(2.42, 0.09, 6, 36), brass); rim.rotation.x = Math.PI / 2; rim.position.y = 0.1; g.add(rim);
  const cream = new THREE.MeshStandardMaterial({ color: '#f5ecd6', roughness: 0.55 }), pist = new THREE.MeshStandardMaterial({ color: '#6fa83a', roughness: 0.7 });
  const roll = new THREE.CylinderGeometry(0.21, 0.21, 0.85, 10).rotateZ(Math.PI / 2), nut = new THREE.SphereGeometry(0.07, 5, 4);
  [[1.75, 14], [1.1, 9], [0.45, 4]].forEach(([r, n], ring) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + ring * 0.3, m = new THREE.Mesh(roll, cream);
      m.position.set(Math.cos(a) * r, 0.3, Math.sin(a) * r); m.rotation.y = -a; g.add(m); // rolls point to the centre like a real tray
      const nuts = []; for (const t of [-0.25, 0.05, 0.3]) { const p = new THREE.Mesh(nut, pist); p.position.set(Math.cos(a) * (r + t), 0.5, Math.sin(a) * (r + t)); g.add(p); nuts.push(p); }
      rolls.push({ m, nuts, ring });
    }
  });
  const ash = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 6), cream); ash.scale.y = 0.5; ash.position.y = 0.55; g.add(ash); // ashta in the middle
  const ropeM = new THREE.MeshBasicMaterial({ color: '#333' });
  for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI * 2, x = Math.cos(a) * 2.2, z = Math.sin(a) * 2.2;
    const rp = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1, 4), ropeM), L = Math.hypot(x, 4, z);
    rp.scale.y = L; rp.position.set(x / 2, 2.1, z / 2); rp.lookAt(0, 4.2, 0); rp.rotateX(Math.PI / 2); g.add(rp); }
  g.scale.setScalar(1.15); g.visible = false; scene.add(g); return g;
})();
// guide arrow floating in front of the plane, pointing at the current target
const guide = (() => {
  const g = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: '#ffd34d', fog: false, depthTest: false, transparent: true, opacity: 0.95, side: THREE.DoubleSide });
  const edge = new THREE.MeshBasicMaterial({ color: '#0d2a4a', fog: false, depthTest: false, transparent: true, opacity: 0.9, side: THREE.DoubleSide });
  const sh = new THREE.Shape(); sh.moveTo(0, 3.4); sh.lineTo(2.2, 0.6); sh.lineTo(0.8, 0.6); sh.lineTo(0.8, -2.4); sh.lineTo(-0.8, -2.4); sh.lineTo(-0.8, 0.6); sh.lineTo(-2.2, 0.6); sh.closePath();
  const geo = new THREE.ShapeGeometry(sh).rotateX(-Math.PI / 2).scale(1, 1, -1); // tip along +Z, lying flat
  const big = geo.clone().scale(1.18, 1, 1.12).translate(0, 0, -0.1);
  [0, Math.PI / 2].forEach((rz) => { const o = new THREE.Mesh(big, edge); o.rotation.z = rz; o.renderOrder = 9; g.add(o); const m = new THREE.Mesh(geo, mat); m.rotation.z = rz; m.renderOrder = 10; g.add(m); });
  g.visible = false; scene.add(g); return g;
})();
// dust storm particles around the camera
const dust = (() => {
  const n = 1400, pos = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) pos[i] = (Math.random() - 0.5) * 160;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ map: fwDot, color: '#e0bf94', size: 1.6, transparent: true, opacity: 0.85, depthWrite: false, fog: false }));
  p.visible = false; scene.add(p); return p;
})();
const dome = new THREE.Mesh(new THREE.SphereGeometry(2500, 24, 12), new THREE.MeshBasicMaterial({ color: '#7a6048', side: THREE.BackSide, transparent: true, opacity: 0, fog: false, depthWrite: false }));
dome.renderOrder = -1; dome.visible = false; scene.add(dome);
let FOG0 = scene.fog.density; const FOGC0 = scene.fog.color.clone(), FOGS = new THREE.Color('#8f7559');

// ----- helpers -----
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const L2 = (id, dy) => V(LM[id].x, dy || 0, LM[id].z);
function setStart(p, look) { p = p.clone(); p.y += terH(p.x, p.z); S.pos.copy(p); S.yaw = Math.atan2(look.x - p.x, look.z - p.z); S.pitch = 0; S.roll = 0; S.speed = 44; MS.cp = { p: p.clone(), yaw: S.yaw }; }
function setCP(p, yawTo) { p = p.clone(); p.y = Math.max(p.y, groundH(p.x, p.z) + 50); MS.cp = { p, yaw: Math.atan2(yawTo.x - p.x, yawTo.z - p.z) }; }
function hdist(a, x, z) { return Math.hypot(a.x - x, a.z - z); }
function facing(x, z, maxDeg) { const a = Math.atan2(x - S.pos.x, z - S.pos.z); let d = a - S.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); return Math.abs(d) < (maxDeg * Math.PI) / 180; }
function bump() { MS.got++; MS.need = Math.max(0, MS.need - 1); hudObj(); }
function pathLen(pts) { let l = 0; for (let i = 1; i < pts.length; i++) l += pts[i].distanceTo(pts[i - 1]); return l; }
// rings: shared tick (pass = crossing the ring plane inside the radius)
function ringTick(rs) {
  const i = MS.got; if (i >= rs.length) return;
  const r = rs[i], d = S.pos.clone().sub(r.p), s = d.dot(r.n), lat = d.clone().addScaledVector(r.n, -s).length();
  rs.forEach((q, k) => { q.m.material = k === i ? ringMatOn : ringMatOff; q.h.visible = k === i; q.g.visible = k >= i && k < i + 6; });
  r.g.scale.setScalar(r.sc * (1 + Math.sin(S.t * 6) * 0.06));
  MS.target = r.p; MS.marks = rs.slice(i, i + 4).map((q, k) => ({ x: q.p.x, z: q.p.z, c: k ? '#ffb000' : '#ffd34d', big: !k }));
  if (r.prev !== null && Math.sign(s) !== Math.sign(r.prev) && Math.abs(s) < 18 && lat < r.R) {
    r.g.visible = false; sDing(i); flash('rgba(255,211,77,.25)'); HY.shake = Math.max(HY.shake, 0.12);
    setCP(r.p, rs[Math.min(i + 1, rs.length - 1)].p); bump(); if (rs[i + 1]) rs[i + 1].prev = null;
    return;
  }
  r.prev = s;
}

// ----- the six missions -----
const MISSIONS = [
  { id: 'rings', icon: ICO.rings, title: 'سباق الحلقات', story: 'الحفل قرّب! مرّ من كل الحلقات لعند ساعة حماة', unit: '⭕',
    setup() {
      const a = L2('alamein'), c = L2('clock'), sh = L2('sharia');
      const ctrl = [V(a.x - 40, 70, a.z - 30), V((a.x + sh.x) / 2, 80, (a.z + sh.z) / 2 + 60), V(sh.x - 60, 62, sh.z + 75), V(sh.x + 70, 60, sh.z + 40), V(sh.x + 60, 64, sh.z - 90), V((sh.x + c.x) / 2, 95, (sh.z + c.z) / 2 - 40), V(c.x + 120, 70, c.z + 40), V(c.x + 10, 65, c.z - 10)];
      const curve = new THREE.CatmullRomCurve3(ctrl), n = Math.round(curve.getLength() / 120);
      MS.rings = makeRings(curve.getSpacedPoints(n).slice(1));
      { const r0 = MS.rings[0], st = r0.p.clone().addScaledVector(r0.n, -300); st.y = r0.p.y; while (blockedAt(st.x, st.y, st.z, 12) && st.y < 400) st.y += 4; setStart(st, r0.p); } // start straight in front of ring 1 (user: «ماعم ابدا من اول حلقة»)
      MS.need = MS.rings.length; MS.limit = Math.round(pathLen(MS.rings.map((r) => r.p)) / 44 * 1.6 + 15);
    },
    tick() { ringTick(MS.rings); },
  },
  { id: 'balloons', icon: ICO.balloons, title: 'بالونات المهرجان', story: 'بالونات الزينة هربت فوق العاصي! اجمع ٥ منها', unit: '🎈',
    setup() {
      const c = V(-40, 0, -10); let k = 0, tries = 0; MS.balls = [];
      while (MS.balls.length < 14 && tries++ < 600) {
        const a = rand() * Math.PI * 2, d = 90 + rand() * 330, x = c.x + Math.cos(a) * d, z = c.z + Math.sin(a) * d, y = 28 + rand() * 60;
        if (blockedAt(x, y, z, 9) || blockedAt(x, y - 12, z, 6) || MS.balls.some((b) => b.position.distanceTo(V(x, y, z)) < 60)) continue;
        MS.balls.push(balloon(x, y, z, k++));
      }
      setStart(V(c.x + 620, 90, c.z + 380), c);
      MS.need = 5; MS.limit = 70; // user: keep 14 balloons, collect only 5
    },
    tick() {
      let best = null, bd = 1e9;
      MS.balls.forEach((b) => {
        if (!b.userData.alive) return;
        b.position.y = b.userData.y0 + Math.sin(S.t * 1.3 + b.userData.ph) * 3; b.rotation.y += 0.01;
        const d = b.position.distanceTo(S.pos);
        if (d < 10) { b.userData.alive = false; b.visible = false; sPop(); firework(b.position.x, b.position.y, b.position.z); flash('rgba(255,255,255,.18)'); bump(); return; }
        if (d < bd) { bd = d; best = b; }
      });
      MS.target = best ? best.position : null;
      MS.marks = MS.balls.filter((b) => b.userData.alive).map((b) => ({ x: b.position.x, z: b.position.z, c: '#ff6fd8', big: b === best }));
    },
  },
  { id: 'photo', icon: ICO.photo, title: 'مصوّر المهرجان', story: 'صوّر قلعة حماة من ٣ جهات: مرّ من حلقات الكاميرا وانت متجه للقلعة', unit: '📷',
    setup() {
      const cx = castle.cx, cz = castle.cz; MS.cc = V(cx, 40, cz); MS.zones = [];
      const camMat = new THREE.MeshBasicMaterial({ color: '#38e1ff', fog: false });
      [[0.35, 60], [2.45, 135], [4.45, 75]].forEach(([a, y]) => {
        let d = 340, x, z; do { x = cx + Math.cos(a) * d; z = cz + Math.sin(a) * d; d += 20; } while (blockedAt(x, y, z, 26) && d < 520);
        y += terH(x, z); const g = new THREE.Group(); g.position.set(x, y, z);
        g.add(new THREE.Mesh(ringGeo, camMat)); const h = new THREE.Mesh(haloGeo, glow('#9ff3ff', 0.3)); g.add(h);
        const ic = iconSprite('📷', 9); ic.position.y = 14; g.add(ic);
        g.lookAt(cx, y, cz); g.scale.setScalar(2.1); addObj(g);
        const n = V(cx - x, 0, cz - z).normalize();
        MS.zones.push({ g, p: V(x, y, z), n, x, z, done: false, prev: null, appr: V(x - n.x * 190, y, z - n.z * 190) });
      });
      const z0 = MS.zones[0]; setStart(V(z0.appr.x - z0.n.x * 260, 80, z0.appr.z - z0.n.z * 260), z0.p);
      MS.need = 3; MS.limit = 95; MS.photos = [];
    },
    tick() {
      let best = null, bd = 1e9;
      MS.zones.forEach((zn) => {
        if (zn.done) return;
        zn.g.scale.setScalar(2.1 * (1 + Math.sin(S.t * 5) * 0.05));
        const d = S.pos.clone().sub(zn.p), sd = d.dot(zn.n), lat = d.clone().addScaledVector(zn.n, -sd).length();
        if (zn.prev !== null && Math.sign(sd) !== Math.sign(zn.prev) && Math.abs(sd) < 16 && lat < 24) {
          zn.done = true; zn.g.visible = false; MS.snap = true; sShutter(); flash('rgba(255,255,255,.9)'); setCP(zn.p.clone().addScaledVector(zn.n, 40), MS.cc); bump(); return;
        }
        zn.prev = sd;
        const hd = hdist(S.pos, zn.x, zn.z); if (hd < bd) { bd = hd; best = zn; }
      });
      if (best) {
        // line up first: aim for a point outside the ring, then fly through it towards the castle
        const lined = facing(MS.cc.x, MS.cc.z, 50) && S.pos.clone().sub(best.p).dot(best.n) < -20;
        MS.target = lined ? best.p : best.appr;
        if (hdist(S.pos, best.appr.x, best.appr.z) < 70) best.lined = true;
        if (best.lined && S.pos.clone().sub(best.p).dot(best.n) < 0) MS.target = best.p;
      } else MS.target = null;
      MS.marks = MS.zones.filter((z) => !z.done).map((z) => ({ x: z.x, z: z.z, c: '#38e1ff', big: z === best }));
    },
  },
  { id: 'deliver', icon: ICO.deliver, title: 'حلاوة الجبن', story: 'جيب حلاوة الجبن من السوق لساحة الساعة. حافظ على توازن الصدر: كل حبة بتوقع بتنقص من وقتك 3 ثواني!', unit: '',
    setup() {
      const s = L2('souq'), a = L2('clock');
      MS.pick = beacon(s.x, s.z, '#7dff8a', 42); const i1 = iconSprite('TRAY', 22); i1.position.y = 110; MS.pick.add(i1);
      MS.drop = beacon(a.x, a.z, '#ffd34d', 46); const i2 = iconSprite('🕰️', 22); i2.position.y = 110; MS.drop.add(i2); MS.drop.visible = false;
      // start close to the souq (user: the way there was too long and boring): ~320 m before it, on the line from the clock square
      const dd = hdist(s, a.x, a.z), ux = (a.x - s.x) / dd, uz = (a.z - s.z) / dd, st = V(s.x + ux * 320, 80, s.z + uz * 320);
      MS.carry = false; setStart(st, s);
      MS.need = 2; MS.limit = Math.round((320 + dd) / 44 * 1.15 + 22);
    },
    tick() {
      const s = MS.pick.position, a = MS.drop.position;
      if (!MS.carry) {
        MS.target = V(s.x, 60 + terH(s.x, s.z), s.z); MS.marks = [{ x: s.x, z: s.z, c: '#7dff8a', big: true }];
        if (hdist(S.pos, s.x, s.z) < 42 && S.pos.y < 170) { MS.carry = true; cbox.visible = true; trayReset(); MS.pick.visible = false; MS.drop.visible = true; sPick(); flash('rgba(125,255,138,.3)'); setCP(V(s.x, 90, s.z), a); if (MS.got === 0) bump(); toast('معك صدر الحلاوة، طير بهدوء لساحة الساعة 🕰️'); }
      } else {
        MS.target = V(a.x, 60 + terH(a.x, a.z), a.z); MS.marks = [{ x: a.x, z: a.z, c: '#ffd34d', big: true }];
        if (hdist(S.pos, a.x, a.z) < 46 && S.pos.y < 170) { MS.carry = false; cbox.visible = false; MS.drop.visible = false; sPick(); bump(); }
      }
    },
    crash() { if (MS.carry) { MS.carry = false; cbox.visible = false; MS.pick.visible = true; MS.drop.visible = false; const s = MS.pick.position; MS.cp = { p: V(s.x + 160, 90 + terH(s.x + 160, s.z + 160), s.z + 160), yaw: Math.atan2(-160, -160) }; setTimeout(() => toast('وقع صدر الحلاوة! ارجع للسوق'), 300); } },
  },
  { id: 'river', icon: ICO.river, title: 'سباق العاصي', story: 'طير واطي فوق العاصي بين النواعير، من الجسرية لعند المحمدية', unit: '🌊',
    setup() {
      const w = D.wl[0], raw = new THREE.CatmullRomCurve3(w.slice(5, 79).map((q) => V(q[0], 18, q[1])));
      // smooth the river line so no bend is tighter than the plane can turn
      let sm = raw.getSpacedPoints(Math.round(raw.getLength() / 20));
      for (let pass = 0; pass < 3; pass++) sm = sm.map((p, i) => { const a = sm.slice(Math.max(0, i - 5), i + 6); return a.reduce((s, q) => s.add(q), V(0, 0, 0)).multiplyScalar(1 / a.length); });
      const seg = sm, curve = new THREE.CatmullRomCurve3(sm), n = Math.round(curve.getLength() / 150), pts = curve.getSpacedPoints(n).slice(1);
      const side = pts.map((p, i) => { const t = curve.getTangentAt(Math.min((i + 1) / n, 1)); return V(-t.z, 0, t.x).normalize(); });
      MS.rings = makeRings(pts, { side, scale: 1.5 });
      const t0 = MS.rings[1].p.clone().sub(MS.rings[0].p).setY(0).normalize(), p0 = MS.rings[0].p.clone().addScaledVector(t0, -230); p0.y = 30;
      setStart(p0, MS.rings[0].p);
      MS.need = MS.rings.length; MS.limit = Math.round(pathLen(MS.rings.map((r) => r.p)) / 44 * 1.6 + 32);
    },
    tick() { ringTick(MS.rings); },
  },
  { id: 'storm', icon: ICO.storm, title: 'العاصفة', story: 'عاصفة غبار! لاحق الأضواء وارجع اهبط عند حديقة الشريعة', unit: '💡',
    setup() {
      const a = L2('sharia');
      const way = [V(60, 0, 70), V(210, 0, 330), V(700, 0, 450), V(1140, 0, 590), V(1440, 0, 880)];
      MS.lights = way.map((p) => { let x = p.x, z = p.z, k = 0; while (blockedAt(x, 70, z, 25) && k++ < 20) { x += 15; z += 10; } return { b: beacon(x, z, '#ff9f1c', 40), x, z, done: false }; });
      // landing gate: a low ring at the Sharia park, approached from the last light
      const last = MS.lights[MS.lights.length - 1], dir = V(a.x - last.x, 0, a.z - last.z).normalize();
      const land = makeRings([V(a.x - dir.x * 120, 24, a.z - dir.z * 120), V(a.x - dir.x * 60, 22, a.z - dir.z * 60)]);
      MS.land = land; land.forEach((r) => { r.g.visible = false; });
      setStart(V(-260, 110, -240), V(MS.lights[0].x, 0, MS.lights[0].z));
      MS.need = MS.lights.length + 1; MS.limit = 105; MS.storm = 0; MS.gust = 0; MS.bolt = 4;
    },
    tick(dt) {
      MS.storm = Math.min(1, MS.storm + dt / 4);
      const li = MS.lights.findIndex((l) => !l.done);
      if (li >= 0) {
        const l = MS.lights[li]; MS.target = V(l.x, S.pos.y, l.z);
        MS.marks = MS.lights.filter((q) => !q.done).map((q, k) => ({ x: q.x, z: q.z, c: '#ff9f1c', big: !k }));
        MS.lights.forEach((q, k) => { q.b.visible = !q.done && k <= li + 1; });
        if (hdist(S.pos, l.x, l.z) < 40 && S.pos.y < 300) { l.done = true; l.b.visible = false; sDing(li * 2); flash('rgba(255,159,28,.35)'); const nx = MS.lights[li + 1] || MS.land[0]; setCP(V(l.x, Math.max(S.pos.y, 80), l.z), nx.p || V(nx.x, 0, nx.z)); bump(); }
      } else {
        // final approach: pass the low landing ring at the Sharia park
        MS.land[0].g.visible = true; const r = MS.land[0]; r.g.scale.setScalar(1.6); r.sc = 1.6;
        const d = S.pos.clone().sub(r.p), s = d.dot(r.n), lat = d.clone().addScaledVector(r.n, -s).length();
        r.m.material = ringMatOn; r.h.visible = true; MS.target = r.p; MS.marks = [{ x: r.p.x, z: r.p.z, c: '#ffd34d', big: true }];
        if (r.prev !== null && Math.sign(s) !== Math.sign(r.prev) && Math.abs(s) < 14 && lat < 16) { r.g.visible = false; sDing(10); bump(); }
        r.prev = s;
      }
      // wind gusts + lightning
      MS.gust += dt; const gx = Math.sin(MS.gust * 0.7) * Math.sin(MS.gust * 0.23), w = 9 * MS.storm;
      S.pos.x += Math.cos(S.yaw) * gx * w * dt; S.pos.z -= Math.sin(S.yaw) * gx * w * dt; S.roll += gx * 0.25 * dt;
      MS.bolt -= dt; if (MS.bolt <= 0) { MS.bolt = 5 + Math.random() * 6; flash('rgba(255,255,255,.75)'); setTimeout(sThunder, 250); HY.shake = Math.max(HY.shake, 0.3); }
    },
  },
];

// ----- HUD -----
function hudObj() {
  const m = MS.def; if (!m) return;
  $('found').dataset.i = m.unit;
  const total = MS.got + MS.need;
  $('found').innerHTML = `<b>${MS.got}</b><small>/${total}</small>`;
}
function fmt(s) { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
function hudTimer() {
  const left = MS.limit - MS.t, el = $('timer');
  el.textContent = fmt(left); el.classList.toggle('low', left <= 10);
  if (left <= 10 && left > 0) { const k = Math.ceil(left); if (k !== MS.lastTick) { MS.lastTick = k; sTick(k <= 3); } }
  if (MS.target) { const d = Math.round(hdist(S.pos, MS.target.x, MS.target.z)); $('dist').textContent = d > 30 ? d + ' م' : ''; } else $('dist').textContent = '';
}
function penalty(sec) { MS.t += sec; const el = $('pen'); el.textContent = '−' + sec + ' ث'; el.classList.remove('go'); void el.offsetWidth; el.classList.add('go'); }

// ----- halawa tray balance (user idea): sharp banking or diving tips the tray; every roll that slides off costs 3 s -----
const FALL = [];
function trayReset() { cbox.userData.rolls.forEach((r) => { r.m.visible = true; r.nuts.forEach((n) => (n.visible = true)); }); MS.slosh = 0; MS.lost = 0; MS.warned = false; }
function trayBalance(dt) {
  const R = Math.abs(S.roll), P = Math.abs(S.pitch), over = Math.max(0, (R - 0.7) / 0.4, (P - 0.38) / 0.25);
  MS.slosh = over > 0 ? MS.slosh + dt * (0.6 + over * 1.5) : Math.max(0, MS.slosh - dt * 1.0);
  if (over > 0 && !MS.warned) { MS.warned = true; toast('⚠️ على مهلك! الصدر عم يميل'); }
  if (MS.slosh < 1.2) return;
  MS.slosh = 0;
  const left = cbox.userData.rolls.filter((r) => r.m.visible); if (!left.length) return;
  const outer = left.filter((r) => r.ring === Math.min(...left.map((q) => q.ring))), r = outer[(Math.random() * outer.length) | 0];
  r.m.visible = false; r.nuts.forEach((n) => (n.visible = false));
  const f = r.m.clone(); r.m.getWorldPosition(f.position); r.m.getWorldQuaternion(f.quaternion); f.scale.setScalar(1.15); f.visible = true; scene.add(f);
  FALL.push({ o: f, v: V(Math.sin(S.yaw) * S.speed * 0.9 + (Math.random() - 0.5) * 6, 2, Math.cos(S.yaw) * S.speed * 0.9 + (Math.random() - 0.5) * 6), t: 0 });
  MS.lost++; penalty(3); thud(); toast('وقعت حبة حلاوة! −3 ثواني · باقي ' + (left.length - 1));
}
function fallStep(dt) { for (let i = FALL.length - 1; i >= 0; i--) { const q = FALL[i]; q.t += dt; q.v.y -= 9.8 * dt; q.o.position.addScaledVector(q.v, dt); q.o.rotation.x += dt * 6; q.o.rotation.z += dt * 4; if (q.t > 4 || q.o.position.y < groundH(q.o.position.x, q.o.position.z)) { scene.remove(q.o); FALL.splice(i, 1); } } }

// ----- screens -----
function showOnly(id) { ['menu', 'msel', 'brief', 'result', 'over'].forEach((k) => $(k).classList.toggle('hide', k !== id)); }
function buildSel() {
  const total = MS.stars.reduce((a, b) => a + (b || 0), 0);
  $('mtotal').textContent = total + ' / ' + MISSIONS.length * 3;
  $('cards').innerHTML = MISSIONS.map((m, i) => {
    const on = unlocked(i), st = MS.stars[i] || 0;
    return `<button class="card${on ? '' : ' lock'}${i === nextIdx() ? ' next' : ''}" data-i="${i}"><span class="n">${i + 1}</span><span class="ic">${on ? m.icon : ICO.lock}</span><b>${m.title}</b><span class="st">${[0, 1, 2].map((k) => `<i class="${k < st ? 'on' : ''}">★</i>`).join('')}</span></button>`;
  }).join('') + `<button class="card free" data-i="free"><span class="ic">${ICO.free}</span><b>طيران حر</b><span class="st">اكتشف المعالم</span></button>`;
  $('cards').querySelectorAll('.card').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); audio(); const v = b.dataset.i; if (v === 'free') startFree(); else if (unlocked(+v)) openBrief(+v); }));
}
function nextIdx() { for (let i = 0; i < MISSIONS.length; i++) if (!(MS.stars[i] > 0)) return unlocked(i) ? i : i - 1; return MISSIONS.length - 1; }
function openSel() { S.state = 'sel'; buildSel(); showOnly('msel'); $('hud').classList.add('hide'); cleanupMission(); }
function openBrief(i) {
  MS.idx = i; MS.def = MISSIONS[i]; S.state = 'brief';
  $('bnum').textContent = 'المهمة ' + (i + 1); $('bic').innerHTML = MS.def.icon; $('btitle').textContent = MS.def.title; $('bstory').textContent = MS.def.story;
  showOnly('brief'); whoosh();
}
function cleanupMission() {
  clearObjs(); cbox.visible = false; guide.visible = false; dust.visible = false; dome.visible = false; MS.storm = 0; MS.carry = false;
  FOG0 = HD.fog(); scene.fog.density = FOG0; scene.fog.color.copy(FOGC0); $('storm').style.opacity = 0; document.body.classList.remove('mission');
  $('photos').innerHTML = '';
}
function startMission() {
  cleanupMission(); audio(); if (AC && AC.state === 'suspended') AC.resume();
  MS.mode = 'mission'; MS.t = 0; MS.got = 0; MS.crashes = 0; MS.lastTick = -1; MS.ended = false; MS.photos = [];
  MS.def.setup(); hudObj(); hudTimer();
  showOnly(null); $('hud').classList.remove('hide'); document.body.classList.add('mission');
  S.state = 'fly'; camPos.set(0, 0, 0); musicStart(); countdown();
}
function startFree() {
  cleanupMission(); MS.mode = 'free'; MS.def = null;
  S.state = 'menu'; startPress(true);
}
function missionEnd(win) {
  if (MS.ended) return; MS.ended = true;
  S.state = 'result'; S.resT = performance.now(); HY.lvl = 0; guide.visible = false;
  const left = MS.limit - MS.t, frac = left / MS.limit;
  const st = win ? (frac >= 0.33 && MS.crashes === 0 ? 3 : frac >= 0.15 ? 2 : 1) : 0;
  if (win && st > (MS.stars[MS.idx] || 0)) { MS.stars[MS.idx] = st; saveStars(); }
  const last = MS.idx === MISSIONS.length - 1;
  $('rtitle').textContent = win ? (last ? '🎉 مهرجان حماة بلّش!' : 'أحسنت يا كابتن!') : 'خلص الوقت ⏰';
  $('rstars').innerHTML = [0, 1, 2].map((k) => `<i class="${k < st ? 'on' : ''}" style="animation-delay:${0.25 + k * 0.3}s">★</i>`).join('');
  $('rinfo').textContent = win ? 'الوقت الباقي ' + fmt(left) + (MS.crashes ? ' · خبطات ' + MS.crashes : ' · بدون ولا خبطة') : 'جرّب مرة تانية!';
  setTimeout(() => { $('rphotos').innerHTML = MS.photos.map((u) => `<img src="${u}" alt="">`).join(''); }, 150);
  $('rnext').classList.toggle('hide', !win || last); $('rretry').textContent = win ? '↻ عيدها' : '↻ مرة تانية';
  showOnly('result'); $('hud').classList.add('hide');
  if (win) {
    sWin(); flash('rgba(255,211,77,.5)'); HY.shake = 0.4;
    const n = last ? 14 : 5; for (let k = 0; k < n; k++) setTimeout(() => { const c = last ? LM.clock : S.pos; firework(c.x + (rand() - 0.5) * 140, (last ? 60 : S.pos.y) + 20 + rand() * 50, c.z + (rand() - 0.5) * 140); if (k % 2 === 0) impact(false); }, k * (last ? 380 : 260));
  } else sFail();
}
function resultPress(which) {
  if (which === 'next' || (which === 'auto' && MS.stars[MS.idx] > 0 && MS.idx < MISSIONS.length - 1)) openBrief(MS.idx + 1);
  else if (which === 'menu') openSel();
  else openBrief(MS.idx);
}

// ----- per-frame mission logic (called from step while flying) -----
function missionStep(dt) {
  if (S.cd > 0 || MS.ended) return;
  MS.t += dt; MS.def.tick(dt); hudTimer();
  if (MS.need <= 0) { missionEnd(true); return; }
  if (MS.t >= MS.limit) { missionEnd(false); return; }
  if (MS.limit - MS.t < 10) HY.lvl = 2;
}
function missionVisuals(dt) {
  // guide arrow
  if (MS.mode === 'mission' && MS.target && (S.state === 'fly' || S.state === 'crash')) {
    guide.visible = S.state === 'fly';
    MS_FWD.set(Math.sin(S.yaw), 0, Math.cos(S.yaw));
    guide.position.copy(S.pos).addScaledVector(MS_FWD, 12).add(V(0, 4.2, 0));
    guide.lookAt(MS.target); const s = 1 + Math.sin(S.t * 5) * 0.08; guide.scale.setScalar(s);
  } else guide.visible = false;
  if (cbox.visible) { const w = 1 + (MS.slosh || 0) * 1.6; cbox.position.copy(S.pos).add(V(0, -5.2, 0)); cbox.rotation.y = S.yaw + Math.sin(S.t * 2) * 0.2; cbox.rotation.z = Math.sin(S.t * 3 * w) * 0.12 * w - S.roll * 0.4; cbox.rotation.x = S.pitch * 0.4; if (S.state === 'fly' && MS.carry && !(S.cd > 0)) trayBalance(dt); }
  fallStep(dt);
  // storm look
  const k = MS.storm;
  if (k > 0) {
    scene.fog.density = lerp(HD.fog(), 0.0034, k); scene.fog.color.copy(FOGC0).lerp(FOGS, k); $('storm').style.opacity = (0.55 * k).toFixed(2);
    dome.visible = true; dome.position.copy(camera.position); dome.material.opacity = 0.9 * k;
    dust.visible = true; dust.position.copy(camera.position); const a = dust.geometry.attributes.position;
    for (let i = 0; i < a.count; i++) { let x = a.array[i * 3] + dt * 55, y = a.array[i * 3 + 1] - dt * 6; if (x > 80) x -= 160; if (y < -80) y += 160; a.array[i * 3] = x; a.array[i * 3 + 1] = y; }
    a.needsUpdate = true;
  }
}
// polaroid snapshot of the frame just rendered (photo mission)
const snapCv = document.createElement('canvas'); snapCv.width = 320; snapCv.height = 180;
function grabSnap() {
  if (!MS.snap) return; MS.snap = false;
  try {
    const keep = camera.position.clone(), kq = camera.quaternion.clone(), kf = camera.fov;
    camera.position.copy(S.pos).add(V(0, 3, 0)); if (MS.cc) camera.lookAt(MS.cc); camera.fov = 50; camera.updateProjectionMatrix();
    plane.visible = false; guide.visible = false;
    // render through the HD pipeline (sky + post) so the sky is not black, with the shadow map reused (no stutter); no second restore render
    const sh = renderer.shadowMap.needsUpdate; renderer.shadowMap.needsUpdate = false; HD.render(0); renderer.shadowMap.needsUpdate = sh;
    const g = snapCv.getContext('2d'), c = renderer.domElement, ar = c.width / c.height, w = c.height * (16 / 9);
    const sk = g.createLinearGradient(0, 0, 0, 180); sk.addColorStop(0, '#6f9fd8'); sk.addColorStop(1, '#dfe4e9'); g.fillStyle = sk; g.fillRect(0, 0, 320, 180);
    g.drawImage(c, (c.width - Math.min(w, c.width)) / 2, 0, Math.min(w, c.width), c.height, 0, 0, 320, 180);
    const u = snapCv.toDataURL('image/jpeg', 0.7); MS.photos.push(u);
    camera.position.copy(keep); camera.quaternion.copy(kq); camera.fov = kf; camera.updateProjectionMatrix(); plane.visible = true;
    const img = document.createElement('img'); img.src = u; img.style.transform = `rotate(${(MS.photos.length % 2 ? -1 : 1) * (4 + MS.photos.length * 2)}deg)`; $('photos').appendChild(img);
  } catch (e) {}
}
document.addEventListener('keydown', (e) => {
  if (e.code === 'Escape' && S.state !== 'menu' && S.state !== 'walk') { cleanupMission(); MS.mode = 'free'; openSel(); }
  if (e.code === 'KeyU' && S.state === 'sel' && window.__TEACH) { localSet('all', '1'); buildSel(); toast('كل المهام مفتوحة 🔓'); }
});
$('mback').addEventListener('click', (e) => { e.stopPropagation(); S.state = 'menu'; showOnly('menu'); });
$('bgo').addEventListener('click', (e) => { e.stopPropagation(); startMission(); });
$('bback').addEventListener('click', (e) => { e.stopPropagation(); openSel(); });
$('rnext').addEventListener('click', (e) => { e.stopPropagation(); resultPress('next'); });
$('rretry').addEventListener('click', (e) => { e.stopPropagation(); resultPress('retry'); });
$('rmenu').addEventListener('click', (e) => { e.stopPropagation(); resultPress('menu'); });
$('omenu').addEventListener('click', (e) => { e.stopPropagation(); openSel(); });
