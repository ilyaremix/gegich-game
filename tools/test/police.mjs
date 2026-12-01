// Розыск и полиция без браузера (этап 5.2): дорожная сеть (поле Дейкстры, прогноз пути, место для подкрепления),
// звёзды и уход от погони, «режиссёр», вождение экипажей на игрушечной сетке улиц. node tools/test/police.mjs
import { RoadNet } from '../../game/src/play/roadnet.js';
import { Wanted, WANT } from '../../game/src/play/wanted.js';
import { Director, COMP, skillOf } from '../../game/src/play/director.js';
import { policeDrive, unitState } from '../../game/src/play/police.js';
import { driveGround } from '../../game/src/vehicles/drive.js';
import { VEH } from '../../game/src/vehicles/specs.js';

let fails = 0, n = 0;
function ok(c, msg) { n++; if (!c) { fails++; console.log('FAIL', msg); } else if (process.env.V) console.log('ok  ', msg); }

/* ---------- сетка улиц 9x9 перекрёстков через 60 м, между ними - вершины через 20 м (как densify в игре) ---------- */
const V = [], G = 9, S = 60, STEP = 20, id = {};
function vid(x, z) { const k = x + ',' + z; if (id[k] === undefined) { id[k] = V.length; V.push({ x: x, z: z, n: [], w: 10 }); } return id[k]; }
function link(a, b) { if (V[a].n.indexOf(b) < 0) V[a].n.push(b); if (V[b].n.indexOf(a) < 0) V[b].n.push(a); }
for (let i = 0; i < G; i++) for (let j = 0; j < G; j++) {
  const x = i * S, z = j * S;
  if (i < G - 1) { let p = vid(x, z); for (let s = STEP; s <= S; s += STEP) { const q = vid(x + s, z); link(p, q); p = q; } }
  if (j < G - 1) { let p = vid(x, z); for (let s = STEP; s <= S; s += STEP) { const q = vid(x, z + s); link(p, q); p = q; } }
}
const net = new RoadNet(V);
ok(net.N === V.length, 'вершин ' + net.N);
const c0 = net.nearest(1, 2); ok(net.x[c0] === 0 && net.z[c0] === 0, 'ближайшая вершина');
const far = net.nearest(479, 481); ok(net.x[far] === 480 && net.z[far] === 480, 'ближайшая в углу');
const F = net.field(c0);
ok(Math.abs(F[far] - 960) < 1e-3, 'поле Дейкстры = манхэттен ' + F[far]);
let v = far, steps = 0, prev = -1; while (v !== c0 && steps < 200) { const nx = net.next(F, v, prev); if (nx < 0) break; prev = v; v = nx; steps++; }
ok(v === c0, 'шаг по полю приводит к цели за ' + steps + ' шагов');
const t0 = performance.now(); for (let k = 0; k < 50; k++) net.field(k * 7 % net.N); const tf = (performance.now() - t0) / 50;
console.log('поле на', net.N, 'вершин:', tf.toFixed(3), 'мс');
// прогноз: едем по оси x от (0, 120) - через 150 м будем в (150, 120)
const pv = net.nearest(0, 120), pr = net.predict(pv, 1, 0, 150);
ok(Math.abs(pr.x - 150) < 1 && Math.abs(pr.z - 120) < 1, 'прогноз прямо: ' + pr.x.toFixed(1) + ',' + pr.z.toFixed(1));
const pr2 = net.predict(net.nearest(480, 120), 1, 0, 100); ok(pr2.left > 0 || pr2.x <= 480, 'прогноз у края не уходит в пустоту');
// подкрепление: в кольце 100-200 м и чаще не впереди по курсу
let ahead = 0, ring = 0; const P0 = [240, 240];
for (let k = 0; k < 300; k++) { const s = net.spawnSpot(P0[0], P0[1], 1, 0, 100, 200); const d = Math.hypot(net.x[s] - P0[0], net.z[s] - P0[1]); if (d >= 100 && d <= 200) ring++; if (net.x[s] - P0[0] > 0.5 * d) ahead++; }
ok(ring === 300, 'подкрепление в кольце 100-200 м'); ok(ahead < 90, 'подкрепление редко прямо по курсу: ' + ahead + '/300');

/* ---------- розыск ---------- */
const W = new Wanted();
W.offense('speed', false, 0, 0); ok(W.state === 'calm' && W.stars === 0, 'нарушение без свидетелей - погони нет');
W.offense('crash', true, 10, 20); ok(W.state === 'pursuit' && W.stars === 1 && W.out.some((e) => e.e === 'spotted'), 'на глазах у патруля - 1 звезда');
W.out.length = 0;
for (let i = 0; i < Math.ceil(WANT.escT[1] / 0.1) + 2; i++) W.tick(0.1, { seen: true, x: 0, z: 0 });
ok(W.stars === 2 && W.out.some((e) => e.e === 'star' && e.stars === 2), 'на виду ' + WANT.escT[1] + ' с - вторая звезда');
W.offense('takedown', true, 0, 0); W.offense('takedown', true, 0, 0); ok(W.stars >= 3, 'такедауны поднимают розыск: ' + W.stars);
W.out.length = 0; let t = 0;
while (W.state === 'pursuit' && t < 10) { W.tick(0.1, { seen: false }); t += 0.1; }
ok(W.state === 'search' && Math.abs(t - WANT.lostT) < 0.25, 'потеряли из виду через ' + t.toFixed(1) + ' с');
const z1 = W.zoneR; W.tick(1, { seen: false }); ok(W.zoneR > z1, 'зона поиска растёт');
W.tick(0.1, { seen: true, x: 5, z: 5 }); ok(W.state === 'pursuit' && W.out.some((e) => e.e === 'regained'), 'снова увидели - погоня');
const st = W.stars; t = 0; while (W.state !== 'calm' && t < 60) { W.tick(0.1, { seen: false, hide: 1 }); t += 0.1; }
ok(W.state === 'calm' && W.stars === 0 && W.out.some((e) => e.e === 'evaded' && e.bounty > 0), 'ушёл от погони за ' + t.toFixed(1) + ' с при ' + st + ' звёздах');
const W2 = new Wanted(); W2.offense('crash', true, 0, 0); W2.offense('ram', true, 0, 0); W2.offense('takedown', true, 0, 0); const s2 = W2.stars;
let t2 = 0; while (W2.state !== 'calm' && t2 < 60) { W2.tick(0.1, { seen: false, hide: 2.5 }); t2 += 0.1; }
const W3 = new Wanted(); W3.offense('crash', true, 0, 0); W3.offense('ram', true, 0, 0); W3.offense('takedown', true, 0, 0);
let t3 = 0; while (W3.state !== 'calm' && t3 < 60) { W3.tick(0.1, { seen: false, hide: 1 }); t3 += 0.1; }
ok(t2 < t3 * 0.6, 'в укрытии уходишь быстрее: ' + t2.toFixed(1) + ' против ' + t3.toFixed(1) + ' с (' + s2 + ' зв.)');
const W4 = new Wanted(); W4.offense('camera', true, 0, 0); W4.offense('camera', true, 0, 0); W4.offense('camera', true, 0, 0); const s4 = W4.stars; W4.wash();
ok(W4.stars === s4 - 1 && W4.state === 'search', 'мойка: минус звезда и поиск (' + s4 + ' -> ' + W4.stars + ')');
const W5 = new Wanted(); W5.offense('crash', true, 0, 0); W5.wash(); ok(W5.state === 'calm' && W5.stars === 0, 'мойка с одной звездой - чисто');
const W6 = new Wanted(); W6.offense('camera', false, 0, 0); ok(W6.stars === 1 && W6.state === 'pursuit', 'камера - звезда без свидетелей');
const W7 = new Wanted(); W7.offense('nuke', false, 0, 0); ok(W7.stars >= 2, 'ядерка - сразу ' + W7.stars + ' звезды');
const W8 = new Wanted(); for (let k = 0; k < 40; k++) W8.offense('takedown', true, 0, 0); ok(W8.stars === 5, 'больше пяти звёзд не бывает');
const W9 = new Wanted(); W9.offense('crash', true, 0, 0); for (let k = 0; k < 5; k++) W9.offense('ped', true, 0, 0); const h9 = W9.heat;
ok(h9 < 2.6 && h9 > 1.8, 'пять сбитых подряд - не плюс две звезды, каждый следующий весит меньше: жар ' + h9.toFixed(2));
for (let k = 0; k < 150; k++) W9.tick(0.1, { seen: false }); const W9b = W9.heat; W9.offense('ped', true, 0, 0); ok(W9.heat - W9b > 0.3, 'через 15 с нарушение снова весит почти полностью: +' + (W9.heat - W9b).toFixed(2));

/* ---------- режиссёр ---------- */
const D = new Director({ cap: 5, skill: 0 });
ok(D.types(0, 'calm').length === 2, 'тихо - два патруля');
ok(D.types(1, 'pursuit').length === 1, '1 звезда - один экипаж');
const t5 = D.types(5, 'pursuit'); ok(t5.length === 5 && t5.filter((x) => x === 'omon').length === 2, '5 звёзд - пятеро, из них ОМОН: ' + t5.join(','));
ok(new Director({ cap: 3 }).types(5, 'pursuit').length === 3, 'на слабом телефоне не больше трёх машин');
const t3s = D.types(3, 'pursuit'); ok(t3s.indexOf('uaz') >= 0, '3 звезды - УАЗ: ' + t3s.join(','));
let pl = D.update(0.1, { stars: 3, state: 'pursuit', ar: 0, pT: 5, sp: 20, units: [{ id: 'a', type: 'vesta', d: 30 }, { id: 'b', type: 'uaz', d: 80 }, { id: 'c', type: 'vesta', d: 140 }] });
ok(pl.tac.a === 'pit' || pl.tac.a === 'chase', 'ближний - погоня/ПИТ: ' + pl.tac.a); ok(pl.tac.b === 'intercept', 'второй - перехват'); ok(pl.tac.c === 'block', 'третий - перекрыть перекрёсток');
ok(pl.arrestK < 0.6, 'первые 20 с погони задержание медленнее: ' + pl.arrestK.toFixed(2));
let reqs = []; for (let i = 0; i < 600; i++) { pl = D.update(0.1, { stars: 3, state: 'pursuit', ar: 0, pT: 30, sp: 20, units: [] }); reqs = reqs.concat(pl.req); }
ok(reqs.filter((r) => r === 'block').length >= 1 && reqs.filter((r) => r === 'spikes').length >= 1, 'за минуту - блокпост и шипы: ' + reqs.join(','));
const D2 = new Director({ skill: 0 }); D2.update(0.1, { stars: 2, state: 'pursuit', ar: 0.6, pT: 40, sp: 5, units: [] }); const p2 = D2.update(1, { stars: 2, state: 'pursuit', ar: 0.6, pT: 40, sp: 5, units: [] });
ok(p2.arrestK < 1 && D2.relief > 0, 'почти задержали - передышка');
ok(skillOf({ lvl: 1 }) === 0 && skillOf({ lvl: 8, evaded: 6 }) > 0.5, 'опыт игрока');
pl = new Director().update(0.1, { stars: 4, state: 'pursuit', units: [] }); ok(pl.heli, '4 звезды - вертолёт');

/* ---------- вождение: игрушечная машина ---------- */
function carSim(car, inp, dt) {
  let sp = Math.hypot(car.vx, car.vz); const fwd = (-Math.sin(car.a) * car.vx - Math.cos(car.a) * car.vz) >= 0 ? 1 : -1; sp *= fwd;
  sp += ((inp.gas || 0) * 7 - (inp.brake || 0) * (sp > 0.5 ? 12 : 4) - 0.25 * sp) * dt; if (inp.brake && !inp.gas && sp < 0.5 && inp.steer) sp = Math.max(sp, -4);
  sp = Math.min(sp, 30);
  car.a += -inp.steer * 2.0 * dt * Math.min(1, Math.abs(sp) / 4) * Math.sign(sp || 1);
  car.vx = -Math.sin(car.a) * sp; car.vz = -Math.cos(car.a) * sp; car.x += car.vx * dt; car.z += car.vz * dt;
}
function run(tac, car, P, sec, fields) {
  const u = unitState(), dt = 1 / 30; let t = 0, minD = 1e9;
  const pv = net.nearest(P.x, P.z), fC = net.field(pv);
  for (; t < sec; t += dt) {
    const C = Object.assign({ net: net, fChase: fC, fIcpt: fields && fields.icpt, iD: fields && fields.iD, fZone: fields && fields.zone, P: P, zone: fields && fields.zoneObj, t: t, dt: dt, clear: (x0, z0, x1, z1) => Math.abs(x0 - x1) < 6 || Math.abs(z0 - z1) < 6 }, {});
    const inp = policeDrive(car, u, tac, C); carSim(car, inp, dt);
    minD = Math.min(minD, Math.hypot(car.x - P.x, car.z - P.z));
    if (minD < 6 && tac !== 'block') break;
  }
  return { t: t, minD: minD, u: u, car: car };
}
let r = run('chase', { x: 0, z: 0, a: Math.PI / 2, vx: 0, vz: 0 }, { x: 360, z: 300, vx: 0, vz: 0, a: 0 }, 60);
ok(r.minD < 6, 'погоня: доехал по улицам до стоящей Жиги за ' + r.t.toFixed(1) + ' с (через весь город)');
r = run('pit', { x: 120, z: 0, a: 0, vx: 0, vz: 0 }, { x: 120, z: 200, vx: 0, vz: 0, a: 0 }, 40);
ok(r.minD < 6, 'ПИТ-экипаж тоже доезжает: ' + r.t.toFixed(1) + ' с');
const pp = net.nearest(240, 240), prd = net.predict(pp, 1, 0, 120), fI = net.field(prd.v);
r = run('block', { x: 480, z: 480, a: 0, vx: 0, vz: 0 }, { x: 240, z: 240, vx: 0, vz: 0, a: 0 }, 50, { icpt: fI, iD: 400 }); // Жига далеко от перекрёстка - экипаж успевает встать
ok(Math.hypot(r.car.x - prd.x, r.car.z - prd.z) < 22 && r.u.hold > 1, 'перекрытие: встал на перекрёстке впереди игрока (' + Math.round(Math.hypot(r.car.x - prd.x, r.car.z - prd.z)) + ' м), держит ' + r.u.hold.toFixed(1) + ' с');
const pc = { x: 0, z: 0, a: Math.PI / 2, vx: 0, vz: 0 }; let moved = 0; { const u = unitState(); for (let i = 0; i < 900; i++) { const x0 = pc.x, z0 = pc.z; carSim(pc, policeDrive(pc, u, 'patrol', { net: net, P: { x: 999, z: 999, vx: 0, vz: 0, a: 0 }, t: i / 30, dt: 1 / 30, clear: () => false }), 1 / 30); moved += Math.hypot(pc.x - x0, pc.z - z0); } }
ok(moved > 200 && moved < 420, 'патруль катается не спеша: ' + Math.round(moved) + ' м за 30 с');
const zc = net.nearest(300, 300), fZ = net.field(zc);
r = run('search', { x: 0, z: 0, a: Math.PI / 2, vx: 0, vz: 0 }, { x: 999, z: 999, vx: 0, vz: 0, a: 0 }, 50, { zone: fZ, zoneObj: { x: 300, z: 300, r: 60 } });
ok(Math.hypot(r.car.x - 300, r.car.z - 300) < 90, 'прочёсывание: доехал до зоны поиска (' + Math.round(Math.hypot(r.car.x - 300, r.car.z - 300)) + ' м от центра)');
// застрял: стена (машина не едет) - задний ход
{ const u = unitState(), car = { x: 0, z: 0, a: 0, vx: 0, vz: 0 }; let rev = false; for (let i = 0; i < 90; i++) { const inp = policeDrive(car, u, 'chase', { net: net, fChase: net.field(far), P: { x: 480, z: 480, vx: 0, vz: 0, a: 0 }, t: i / 30, dt: 1 / 30, clear: () => false }); if (inp.brake && !inp.gas && u.rev > 0) rev = true; } ok(rev, 'застрял - сдаёт назад'); }

/* ---------- «живой» город: кривые улицы (длины рёбер не круглые), обрывок сети отдельно, настоящая физика машины ---------- */
// Регрессия: поле Дейкстры в Float32Array терялось на некруглых длинах (раскрывалось 7 вершин из 7243 на карте Петербурга)
let sd = 7; const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
const V2 = [], G2 = 11, S2 = 58, id2 = {};
function vid2(i, j, s) { const k = i + ',' + j + ',' + s; if (id2[k] === undefined) { id2[k] = V2.length; V2.push({ x: 0, z: 0, n: [], w: 11, i: i, j: j, s: s }); } return id2[k]; }
function lk(a, b) { if (V2[a].n.indexOf(b) < 0) V2[a].n.push(b); if (V2[b].n.indexOf(a) < 0) V2[b].n.push(a); }
const J = []; for (let i = 0; i < G2; i++) { J.push([]); for (let j = 0; j < G2; j++) J[i].push([i * S2 + (rnd() - 0.5) * 9, j * S2 + (rnd() - 0.5) * 9]); }
for (let i = 0; i < G2; i++) for (let j = 0; j < G2; j++) {
  const a = vid2(i, j, 'c'); V2[a].x = J[i][j][0]; V2[a].z = J[i][j][1];
  [[1, 0], [0, 1]].forEach(function (d) { const i2 = i + d[0], j2 = j + d[1]; if (i2 >= G2 || j2 >= G2) return; let p = a;
    for (let k = 1; k <= 2; k++) { const f = k / 3, q = V2.length; V2.push({ x: J[i][j][0] + (J[i2][j2][0] - J[i][j][0]) * f + (rnd() - 0.5) * 2, z: J[i][j][1] + (J[i2][j2][1] - J[i][j][1]) * f + (rnd() - 0.5) * 2, n: [], w: 11 }); lk(p, q); p = q; }
    lk(p, vid2(i2, j2, 'c')); });
}
const isl0 = V2.length; for (let k = 0; k < 4; k++) { V2.push({ x: 160 + k * 17.3, z: 900, n: [], w: 6 }); if (k) lk(isl0 + k - 1, isl0 + k); } // обрывок дворового проезда
const net2 = new RoadNet(V2), main2 = V2.length - 4;
let fin = 0; const F2 = net2.field(net2.nearest(290, 290, net2.okMain)); for (let i = 0; i < net2.N; i++) if (isFinite(F2[i])) fin++;
ok(fin === main2, 'поле на кривых улицах доходит до всех вершин: ' + fin + ' из ' + main2);
ok(!net2.okMain(isl0) && net2.okMain(0), 'обрывок сети - не главный кусок');
let islN = 0; for (let k = 0; k < 300; k++) { const sp = net2.spawnSpot(200, 700, 1, 0, 40, 400); if (sp >= isl0) islN++; } ok(islN === 0, 'подкрепление не появляется на обрывке сети');
ok(net2.nearest(190, 905, net2.okMain) < isl0, 'цель погони - на главном куске, даже если рядом обрывок');
// Жига - точка, едет по улицам; экипаж - настоящая физика Весты (driveGround), как в игре
function pnt(x, z) { const v = net2.nearest(x, z, net2.okMain); return { x: net2.x[v], z: net2.z[v], vx: 0, vz: 0, a: 0, v: v, prev: -1, nx: -1 }; }
function pMove(P, sp, dt) { if (P.nx < 0) { let b = -1, bs = -9; for (let e = net2.off[P.v]; e < net2.off[P.v + 1]; e++) { const u = net2.adj[e]; if (u === P.prev) continue; const s = rnd(); if (s > bs) { bs = s; b = u; } } P.nx = b < 0 ? P.prev : b; }
  let left = sp * dt; for (let k = 0; k < 4 && left > 0; k++) { const dx = net2.x[P.nx] - P.x, dz = net2.z[P.nx] - P.z, d = Math.hypot(dx, dz);
    if (d <= left) { P.x = net2.x[P.nx]; P.z = net2.z[P.nx]; left -= d; P.prev = P.v; P.v = P.nx; P.nx = -1; pMove(P, 0, 0); } else { P.x += dx / d * left; P.z += dz / d * left; P.vx = dx / d * sp; P.vz = dz / d * sp; P.a = Math.atan2(-dx, -dz); left = 0; } } }
function chaseRun(tac, start, P, pSpd, sec) {
  const car = { x: start[0], z: start[1], a: start[2] || 0, vx: 0, vz: 0, w: 0, st: 0 }, u = unitState(), dt = 1 / 30, S = VEH.vesta;
  const fC = new Float32Array(net2.N), fI = new Float32Array(net2.N); let tC = 0, tI = 0, t = 0, reach = -1, vs = new Set(), tail = 0, tailN = 0;
  for (; t < sec; t += dt) {
    if (pSpd > 0) pMove(P, pSpd, dt);
    const pv = net2.nearest(P.x, P.z, net2.okMain, 200);
    if ((tC -= dt) <= 0) { tC = 0.5; net2.field(pv, fC, 2500); }
    if ((tI -= dt) <= 0) { tI = 1; const pr = pSpd > 4 ? net2.predict(pv, P.vx, P.vz, 110) : { v: pv }; net2.field(pr.v, fI, 2500); }
    const C = { net: net2, fChase: fC, fIcpt: fI, iD: pSpd > 4 ? 110 : 0, P: P, zone: { x: 0, z: 0, r: 0 }, t: t, dt: dt, clear: (x0, z0, x1, z1) => Math.hypot(x1 - x0, z1 - z0) < 30 };
    const inp = policeDrive(car, u, tac, C);
    car.st += (inp.steer - car.st) * Math.min(1, dt * 6); car.hb = !!inp.hb;
    driveGround(car, S, inp, dt, S.max * 0.93, { bot: true }); car.x += car.vx * dt; car.z += car.vz * dt; vs.add(u.v);
    const d = Math.hypot(car.x - P.x, car.z - P.z); if (d < 8 && reach < 0) reach = t; if (reach >= 0) { tail += d; tailN++; }
  }
  return { reach: reach, vs: vs.size, tail: tailN ? tail / tailN : 1e9, car: car, u: u };
}
let cr = chaseRun('chase', [0, 0, Math.PI], pnt(400, 420), 0, 45);
ok(cr.reach >= 0 && cr.reach < 50, 'настоящая физика: доехал через 800 м улиц до стоящей Жиги за ' + cr.reach.toFixed(1) + ' с (' + cr.vs + ' вершин маршрута)');
ok(cr.tail < 9, 'у стоящей Жиги встаёт рядом, а не нарезает круги: в среднем ' + cr.tail.toFixed(1) + ' м');
let hits = 0, tsum = 0; for (let k = 0; k < 5; k++) { const P = pnt(150 + k * 60, 520 - k * 50), st0 = [P.x + 170 * (k % 2 ? 1 : -1), P.z - 120]; const r2 = chaseRun('chase', st0, P, 20, 60); if (r2.reach >= 0) { hits++; tsum += r2.reach; } }
ok(hits >= 4, 'погоня за едущей Жигой (72 км/ч, случайные повороты): догнал ' + hits + ' из 5, в среднем за ' + (hits ? (tsum / hits).toFixed(1) : '-') + ' с');
hits = 0; for (let k = 0; k < 5; k++) { const P = pnt(120 + k * 70, 300 + k * 40); const r2 = chaseRun('intercept', [P.x - 150, P.z + 160, 0], P, 18, 60); if (r2.reach >= 0) hits++; }
ok(hits >= 4, 'перехват: доехал до точки впереди и встретил Жигу ' + hits + ' из 5');
{ const car = { x: net2.x[0], z: net2.z[0], a: Math.PI, vx: 0, vz: 0, w: 0, st: 0 }, u = unitState(), S = VEH.vesta; let path = 0; const vs = new Set();
  for (let i = 0; i < 900; i++) { const x0 = car.x, z0 = car.z, inp = policeDrive(car, u, 'patrol', { net: net2, P: { x: 9999, z: 9999, vx: 0, vz: 0, a: 0 }, t: i / 30, dt: 1 / 30, clear: () => false });
    car.st += (inp.steer - car.st) * 0.2; driveGround(car, S, inp, 1 / 30, S.max * 0.93, { bot: true }); car.x += car.vx / 30; car.z += car.vz / 30; path += Math.hypot(car.x - x0, car.z - z0); vs.add(u.v); }
  ok(path > 250 && path < 420 && vs.size > 12, 'патруль на кривых улицах катается, а не крутится на месте: ' + Math.round(path) + ' м, ' + vs.size + ' вершин'); }

console.log(fails ? 'ОШИБОК: ' + fails + ' из ' + n : 'всё хорошо: ' + n + ' проверок');
process.exit(fails ? 1 : 0);
