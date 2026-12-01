// Уличные гонщики без браузера (этап 7.2): кто зовёт, финиш, кто впереди, ставка, заезд гонщика на кривых улицах с настоящей
// физикой (тот же водитель, что у полиции) против «идеальной» Жиги на том же маршруте. node tools/test/street.mjs
import { RoadNet } from '../../game/src/play/roadnet.js';
import { policeDrive, unitState } from '../../game/src/play/police.js';
import { driveGround } from '../../game/src/vehicles/drive.js';
import { VEH } from '../../game/src/vehicles/specs.js';
import { RACERS, SR, pickRacer, pickFinish, remain, lead, lossOf, srNextIn, band, pathTo } from '../../game/src/play/street.js';

let fails = 0, n = 0;
function ok(c, msg) { n++; if (!c) { fails++; console.log('FAIL', msg); } else if (process.env.V) console.log('ok  ', msg); }
let sd = 11; const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };

/* ---------- кто зовёт ---------- */
{ let same = 0, maj = 0; const seen = {};
  for (let i = 0; i < 400; i++) { const prev = RACERS[i % RACERS.length].id, r = pickRacer(rnd, prev, 0); if (r.id === prev) same++; if (r.id === 'arseny') maj++; }
  for (let i = 0; i < 400; i++) seen[pickRacer(rnd, 'zheka', 3).id] = 1;
  ok(same === 0, 'тот же гонщик два раза подряд не зовёт');
  ok(maj === 0, 'Мажор (самый быстрый) - не в первых двух гонках');
  ok(Object.keys(seen).length === RACERS.length - 1, 'потом зовут все, кроме прошлого: ' + Object.keys(seen).join(', ')); }
{ let lo = 1e9, hi = 0; for (let i = 0; i < 300; i++) { const v = srNextIn(rnd); lo = Math.min(lo, v); hi = Math.max(hi, v); }
  ok(lo >= SR.every[0] && hi <= SR.every[1], 'следующий вызов через ' + Math.round(lo) + '-' + Math.round(hi) + ' с'); }
ok(RACERS.every((r) => VEH[r.car] && r.stake > 0 && r.spK >= 0.75 && r.spK < 1 && r.vK >= 0.5 && r.vK <= 1 && r.line && r.pass && r.win && r.lose), 'у всех гонщиков есть машина, ставка, скорость и фразы');
ok(RACERS.every((r) => !/—/.test(r.line + r.pass + r.win + r.lose)), 'в фразах дефис, а не длинное тире');

/* ---------- ставка ---------- */
ok(lossOf(800, 5000) === 400 && lossOf(800, 300) === 300 && lossOf(800, 0) === 0 && lossOf(800, -50) === 0 && lossOf(1500, 734) === 730 && lossOf(2500, 9000) === 1250, 'проигрыш - половина ставки, но не больше выручки смены');

/* ---------- кривые улицы 13x13 перекрёстков через 58 м (как в police.mjs) ---------- */
const V = [], G = 13, S = 58, id = {};
function vid(i, j) { const k = i + ',' + j; if (id[k] === undefined) { id[k] = V.length; V.push({ x: 0, z: 0, n: [], w: 11 }); } return id[k]; }
function lk(a, b) { if (V[a].n.indexOf(b) < 0) V[a].n.push(b); if (V[b].n.indexOf(a) < 0) V[b].n.push(a); }
const J = []; for (let i = 0; i < G; i++) { J.push([]); for (let j = 0; j < G; j++) J[i].push([i * S + (rnd() - 0.5) * 9, j * S + (rnd() - 0.5) * 9]); }
for (let i = 0; i < G; i++) for (let j = 0; j < G; j++) {
  const a = vid(i, j); V[a].x = J[i][j][0]; V[a].z = J[i][j][1];
  [[1, 0], [0, 1]].forEach(function (d) { const i2 = i + d[0], j2 = j + d[1]; if (i2 >= G || j2 >= G) return; let p = a;
    for (let k = 1; k <= 2; k++) { const f = k / 3, q = V.length; V.push({ x: J[i][j][0] + (J[i2][j2][0] - J[i][j][0]) * f + (rnd() - 0.5) * 2, z: J[i][j][1] + (J[i2][j2][1] - J[i][j][1]) * f + (rnd() - 0.5) * 2, n: [], w: 11 }); lk(p, q); p = q; }
    lk(p, vid(i2, j2)); });
}
const isl = V.length; for (let k = 0; k < 4; k++) { V.push({ x: 900 + k * 17.3, z: 900, n: [], w: 6 }); if (k) lk(isl + k - 1, isl + k); } // обрывок - не финиш
const net = new RoadNet(V);

/* ---------- финиш ---------- */
const st = net.nearest(120, 110, net.okMain), F = net.field(st, new Float32Array(net.N), SR.maxD + 80);
let bad = 0, loop = 0, okN = 0;
for (let i = 0; i < 200; i++) {
  const v = pickFinish(net, F, rnd, SR.minD, SR.maxD, net.x[st], net.z[st]); if (v < 0) { bad++; continue; }
  if (!(F[v] >= SR.minD && F[v] <= SR.maxD) || !net.okMain(v) || v >= isl) bad++;
  if (Math.hypot(net.x[v] - net.x[st], net.z[v] - net.z[st]) < F[v] * 0.55) loop++; else okN++;
}
ok(bad === 0, 'финиш - на главной сети, в ' + SR.minD + '-' + SR.maxD + ' м по улицам');
ok(loop === 0 && okN === 200, 'финиш не за углом того же квартала: по прямой хотя бы половина пути');
{ const tiny = new RoadNet([{ x: 0, z: 0, n: [1], w: 8 }, { x: 30, z: 0, n: [0], w: 8 }]), Ft = tiny.field(0); ok(pickFinish(tiny, Ft, rnd) === -1, 'некуда гнать - -1, а не ошибка'); }

/* ---------- кто впереди ---------- */
const fv = pickFinish(net, F, rnd, SR.minD, SR.maxD, net.x[st], net.z[st]), Ff = net.field(fv, new Float32Array(net.N), 3000);
{ let v = st, prev = -1, r0 = remain(net, Ff, net.x[st], net.z[st]), mono = true, steps = 0;
  ok(Math.abs(r0 - F[fv]) < 60, 'до финиша со старта ' + Math.round(r0) + ' м ~ поле ' + Math.round(F[fv]) + ' м');
  while (v !== fv && steps < 300) { const nx = net.next(Ff, v, prev); if (nx < 0) break; const r = remain(net, Ff, net.x[nx], net.z[nx]); if (r > r0 + 1) mono = false; r0 = r; prev = v; v = nx; steps++; }
  ok(v === fv && mono, 'по маршруту до финиша метров только меньше (' + steps + ' вершин)'); }
ok(band(-200)[0] < 0.9 && band(-60)[0] < 1 && band(-60)[0] > band(-200)[0] && band(200)[0] > 1 && band(50)[0] === 1 && band(-20)[1] === 1, 'подтяжка: ушёл далеко - сбавляет, отстал - поднажимает, рядом - как есть');
{ const P = pathTo(net, Ff, net.x[st] + 3, net.z[st] + 2); ok(P.length > 10 && Math.hypot(P[P.length - 2] - net.x[fv], P[P.length - 1] - net.z[fv]) < 1, 'маршрут на миникарте доходит до финиша: ' + (P.length / 2) + ' точек'); }
ok(lead(300, 420) === 120 && lead(500, 200) === -300 && lead(Infinity, 5) === 0, 'кто впереди: плюс - Жига, минус - гонщик');

/* ---------- заезд: тот же водитель и физика, что в игре ---------- */
// ctx - как streetAI в game.js: цель «едет» от машины к финишу, нитро - на прямой дальше 70 м
function run(spec, maxK, opts) {
  const s0 = net.nearest(net.x[st] + 0.1, net.z[st]), n1 = net.next(Ff, s0, -1), a0 = Math.atan2(-(net.x[n1] - net.x[s0]), -(net.z[n1] - net.z[s0]));
  const car = { x: net.x[s0], z: net.z[s0], a: a0, vx: 0, vz: 0, w: 0, st: 0, nitro: 1 }, u = unitState(), dt = 1 / 30;
  let t = 0, fin = -1, vFin = 0, top = 0, stuck = 0, nitroT = 0;
  for (; t < 160; t += dt) {
    const f = [net.x[fv], net.z[fv]], dx = f[0] - car.x, dz = f[1] - car.z, d = Math.hypot(dx, dz) || 1;
    const C = { net: net, fChase: Ff, fIcpt: null, iD: 0, fZone: null, P: { x: f[0], z: f[1], vx: dx / d * 8, vz: dz / d * 8, a: 0 }, zone: { x: f[0], z: f[1], r: 10 }, t: t, dt: dt, vK: opts.vK || 1, clear: (x0, z0, x1, z1) => Math.hypot(x1 - x0, z1 - z0) < 40 };
    const inp = policeDrive(car, u, 'chase', C), sp = Math.hypot(car.vx, car.vz);
    inp.nitro = d > 70 && Math.abs(inp.steer) < 0.25 && sp > 12 && t > 2 && opts.nitro;
    const nOn = inp.nitro && car.nitro > 0.02; if (nOn) { car.nitro = Math.max(0, car.nitro - dt * 0.3); nitroT += dt; } else car.nitro = Math.min(1, car.nitro + dt * 0.035);
    car.st += (inp.steer - car.st) * Math.min(1, dt * 6); car.hb = !!inp.hb;
    driveGround(car, spec, inp, dt, spec.max * maxK * (nOn ? 1.25 : 1), { bot: opts.bot }); car.x += car.vx * dt; car.z += car.vz * dt;
    top = Math.max(top, sp); if (u.stuckN > 0) stuck = Math.max(stuck, u.stuckN);
    if (d < SR.finR) { fin = t; vFin = sp; break; }
  }
  return { fin: fin, vFin: vFin, top: top, stuck: stuck, nitroT: nitroT };
}
const zh = run(VEH.zhiga, 1, { bot: false, nitro: true });
ok(zh.fin > 0, 'Жига (водитель-бот, без потерь) доезжает: ' + zh.fin.toFixed(1) + ' с, ' + Math.round(F[fv]) + ' м');
const tab = [], times = {};
RACERS.forEach(function (r) {
  const q = run(VEH[r.car], 0.93 * r.spK, { bot: true, nitro: true, vK: r.vK });
  tab.push(r.n + ' ' + (q.fin > 0 ? q.fin.toFixed(1) + ' с' : 'не доехал') + ' (макс ' + Math.round(q.top * 3.6) + ' км/ч, нитро ' + q.nitroT.toFixed(1) + ' с)');
  ok(q.fin > 0 && q.fin < 120, r.n + ': доезжает до финиша за ' + (q.fin > 0 ? q.fin.toFixed(1) : '-') + ' с');
  ok(q.vFin > 10, r.n + ': финиш проходит на скорости (' + Math.round(q.vFin * 3.6) + ' км/ч), а не тормозит у точки');
  ok(q.stuck === 0, r.n + ': не застревает');
  // идеальная Жига (тот же водитель) быстрее всех; Мажор - почти вровень (на 0-6%), Гоша, Жека, Тёма - заметно медленнее (на 8%+)
  if (r.id === 'arseny') ok(q.fin > zh.fin * 0.97 && q.fin < zh.fin * 1.08, r.n + ' почти вровень с идеальной Жигой: ' + q.fin.toFixed(1) + ' против ' + zh.fin.toFixed(1) + ' с');
  else ok(q.fin > zh.fin * (r.id === 'valera' ? 1.03 : 1.08), r.n + ' медленнее идеальной Жиги: ' + q.fin.toFixed(1) + ' против ' + zh.fin.toFixed(1) + ' с');
  times[r.id] = q.fin;
});
ok(times.gosha > times.zheka && times.zheka > times.valera && times.valera > times.arseny, 'чем больше ставка, тем быстрее гонщик: Гоша > Жека > Валера > Мажор');
console.log('заезд ' + Math.round(F[fv]) + ' м: Жига ' + zh.fin.toFixed(1) + ' с; ' + tab.join('; '));

console.log(fails ? 'ОШИБОК: ' + fails + ' из ' + n : 'всё хорошо: ' + n + ' проверок');
process.exit(fails ? 1 : 0);
