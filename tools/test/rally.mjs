// «Пакетное ралли» без браузера (этап 5.4): маршрут по улицам, контрольные пункты, отсечки, призрак.
//   node tools/test/rally.mjs
import { RoadNet } from '../../game/src/play/roadnet.js';
import { ROUTES, routePath, checkpoints, RallyRun, Ghost, fmtT, fmtD, rallyPay, CP_R } from '../../game/src/play/rally.js';

let n = 0, bad = 0;
function ok(c, m) { n++; if (!c) { bad++; console.log('FAIL', m); } }

// сетка улиц 10 x 10, шаг 100 м
const V = [], W = 10; for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) V.push({ x: i * 100, z: j * 100, n: [] });
for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) { const k = j * W + i; if (i < W - 1) { V[k].n.push(k + 1); V[k + 1].n.push(k); } if (j < W - 1) { V[k].n.push(k + W); V[k + W].n.push(k); } }
const N = new RoadNet(V);
const places = [{ n: 'A', x: 5, z: 3 }, { n: 'B', x: 900, z: 0 }, { n: 'C', x: 900, z: 900 }];
const route = { id: 't', n: 'тест', a: ['A', 'B', 'C'], step: 250 };
const path = routePath(N, places, route);
ok(path && path.length > 10, 'путь построен (' + (path && path.length) + ' точек)');
let L = 0; for (let i = 1; i < path.length; i++) L += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]);
ok(Math.abs(L - 1800) < 1, 'длина пути по улицам 1800 м (' + L + ')');
ok(routePath(N, places, { a: ['A', 'X'] }) === null, 'нет места - нет пути');
const cps = checkpoints(path, route.step);
ok(cps.length === 7 && cps[cps.length - 1].fin, 'пунктов 7 (через 250 м, пункт у самого финиша убран, + финиш): ' + cps.length);
ok(cps.every(function (c, i) { return i === 0 || c.d > cps[i - 1].d; }) && Math.abs(cps[cps.length - 1].d - 1800) < 1, 'пункты по порядку, финиш на 1800 м');

// заезд: проезжаем пункты по порядку; пропущенный не засчитывается
const run = new RallyRun(route, cps, null);
ok(run.tick(1, cps[1].x, cps[1].z) === null, 'второй пункт раньше первого не считается');
let ev = null; cps.forEach(function (c, i) { ev = run.tick(10 + i * 10, c.x + CP_R * 0.5, c.z); });
ok(ev && ev.e === 'fin' && run.done && run.splits.length === cps.length, 'финиш после всех пунктов');
const run2 = new RallyRun(route, cps, { t: run.t, splits: run.splits });
const e1 = run2.tick(8, cps[0].x, cps[0].z); ok(e1 && Math.abs(e1.delta - (-2)) < 1e-9, 'отсечка: на 2 с быстрее лучшего');

// призрак: запись 10 раз в секунду, упаковка, интерполяция
const g = new Ghost(); for (let t = 0; t <= 5; t += 1 / 60) g.rec(t, 100 + t * 20, -50 + t * 5, 0.3 + t * 0.1);
ok(Math.abs(g.len - 51) <= 1, 'призрак: 10 отсчётов в секунду (' + g.len + ')');
const s = g.pack(), g2 = Ghost.unpack(s), p = g2.at(2.55);
ok(s.length < 2000 && g2.len === g.len, 'упаковка: ' + s.length + ' символов');
ok(Math.abs(p.x - (100 + 2.55 * 20)) < 0.2 && Math.abs(p.z - (-50 + 2.55 * 5)) < 0.2 && Math.abs(p.a - (0.3 + 0.255)) < 0.01, 'призрак на 2,55 с: ' + JSON.stringify(p));
const g3 = new Ghost(); g3.rec(0, 0, 0, 3.1); g3.rec(0.1, 0, 0, -3.1); const pa = g3.at(0.05); ok(Math.abs(Math.abs(pa.a) - Math.PI) < 0.05, 'курс через ±π - по короткой дуге');
ok(Ghost.unpack('%%%').len === 0, 'испорченная запись - пустой призрак');
ok(fmtT(134.32) === '2:14.3' && fmtT(5) === '0:05.0' && fmtD(-1.24) === '−1.2' && fmtD(0.8) === '+0.8', 'форматы времени');
const pz = rallyPay(8, true, true), pn = rallyPay(3, false, false); ok(pz.money > pn.money && pz.xp > pn.xp, 'награда: финиш и рекорд дороже');
ok(ROUTES.length >= 3 && ROUTES.every(function (r) { return r.a.length >= 3; }), 'маршрутов: ' + ROUTES.length);

console.log(bad ? bad + ' из ' + n + ' проверок провалено' : 'ралли: ' + n + ' проверок - ок');
process.exit(bad ? 1 : 0);
