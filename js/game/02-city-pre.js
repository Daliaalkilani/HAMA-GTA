// سماء حماة — part 2 of 9 (files run in order and share one scope)
'use strict';
const CITY = {}, CITY_BOX = [];
// ---------- real places (before the city is built) ----------
// Saint George's Cathedral (Wikidata Q96336865) + clear plots for real hospitals from OpenStreetMap
D.lm.push({ id: 'st_george', ar: 'كاتدرائية القديس جاورجيوس', x: -740.7, z: -195.1 });
{ const c = D.lm.find((l) => l.id === 'clock'); if (c) c.ar = 'ساحة العاصي · ساعة حماة'; }
const POI = (D.poi || []).map(([k, n, x, z]) => ({ k, n, x, z }));
const HOSP = POI.filter((p) => p.k === 'hospital' && /مستشفى|مشفى/.test(p.n) && Math.hypot(p.x, p.z) < 2500);
CLEAR.push([-740.7, -195.1, 30]);
HOSP.forEach((h) => CLEAR.push([h.x, h.z, 24]));
CLEAR.forEach((c, i) => { const L = LM0('school'); if (L && c[0] === L.x && c[1] === L.z) c[2] = 88; const K = LM0('clock'); if (K && c[0] === K.x && c[1] === K.z) c[2] = 44; });
function LM0(id) { return D.lm.find((l) => l.id === id); }
// ---- more real places from OpenStreetMap (schools, colleges, stadiums, pitches) + requested buildings: keep their plots open ----
const EXT = D.ext || { school: [], pitch: [], stadium: [], college: [], node: [] };
const BANKS = POI.filter((p) => p.k === 'bank' && /بنك|مصرف/.test(p.n));
const HOTEL = { x: -79, z: -272 }, ENG = { x: 1010, z: 216, n: 'نقابة المهندسين - فرع حماة' };
EXT.stadium.forEach((s) => CLEAR.push([s[2], s[3], s[1] === 'horse_racing' ? Math.max(s[4], s[5]) / 2 + 6 : Math.hypot(s[4], s[5]) / 2 + 8]));
EXT.pitch.forEach((s) => CLEAR.push([s[2], s[3], Math.hypot(s[4], s[5]) / 2 + 4]));
EXT.school.forEach((s) => CLEAR.push([s[2], s[3], Math.min(Math.max(s[4], s[5]) / 2, 60)]));
EXT.college.forEach((s) => CLEAR.push([s[2], s[3], Math.min(Math.max(s[4], s[5]) / 2, 70)]));
EXT.node.forEach((s) => CLEAR.push([s[2], s[3], 26]));
BANKS.forEach((b) => CLEAR.push([b.x, b.z, 12]));
CLEAR.push([HOTEL.x, HOTEL.z, 58], [ENG.x, ENG.z, 24]);
// Hama Municipality (OSM way «مجلس مدينة حماه», front on the road at z≈246) + Palace of Justice (OSM courthouse «القصر العدلي بحماة»), modelled from the user's photos
const MUNI = { x: 866, z: 222 }, COURT = { x: 605.3, z: 490.3 };
CLEAR.push([866, 212, 60], [COURT.x, COURT.z, 30]);
// Arnaout palace: not in OSM; user: «امام مبنى المحافظة قليلا مو مباشرة امامه» → across the road east of the Governorate, a little to the north (towards the river)
const ARN = { x: 228, z: 218, r: -Math.PI / 2 };
CLEAR.push([ARN.x, ARN.z, 32]);
CLEAR.push([155, 1398, 75]); // new Ain al-Lawza crossroads
// roundabout by the Municipality / Palace of Justice (OSM ring, centre ≈ 778,266): user wants no building in it, a green island instead
const RB_MUNI = { x: 778, z: 266, r: 26 };
CLEAR.push([RB_MUNI.x, RB_MUNI.z, RB_MUNI.r + 8]);
// median in front of the Governorate on the road to the clock (between the two carriageways): two fountain pools + flowers (user)
const GOVMED = { a: [189.6, 252], b: [198.6, 304], w: 6 };
