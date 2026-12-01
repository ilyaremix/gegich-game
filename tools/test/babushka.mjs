// Этап 7.5: бабушка с корюшкой без браузера - места на набережной (синтетическая карта), выбор места, сестра «за водой», срок и оплата.
import { BQ, LINES, line, bqNextIn, grannySpots, pickGranny, crossesWater, sisterOrder, bqTime, bqPay, bqDent } from '../../game/src/play/babushka.js';

let fail = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fail++; };
function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

// синтетический город: улица вдоль x (z от -5 до 5 - проезжая часть), к югу тротуар до z = 11, дальше канал (вода z > 11 до 30),
// за каналом снова набережная; к северу - тротуар до z = -9, дальше дома. Вершины улицы каждые 20 м, мост через канал не нужен.
const P = {
  onRoad: (x, z) => z >= -5 && z <= 5 || z > 34 && z < 44,
  inWater: (x, z) => z > 11 && z < 30,
  inBld: (x, z) => z < -9 || (x > 100 && x < 130 && z > -9 && z < -6),
};
function net(pts) {
  const N = { N: pts.length, x: new Float32Array(pts.length), z: new Float32Array(pts.length), deg: new Uint8Array(pts.length), bad: new Uint8Array(pts.length), okMain: () => true };
  pts.forEach((p, i) => { N.x[i] = p[0]; N.z[i] = p[1]; N.deg[i] = p[2] === undefined ? 2 : p[2]; });
  return N;
}
const road = []; for (let x = -400; x <= 400; x += 20) road.push([x, 0]);
road.push([0, 0, 3]); // перекрёсток - не место
road.push([500, 20]); // в воде (мост) - не место
const N = net(road);
const C = grannySpots(N, P, 0, 70);
ok(C.length >= 9 && C.length <= 13, 'места на набережной: ' + C.length + ' (через 70 м на 800 м)');
ok(C.every((c) => !P.onRoad(c.x, c.z) && !P.inWater(c.x, c.z) && !P.inBld(c.x, c.z)), 'бабушка - на тротуаре: не на дороге, не в воде, не в доме');
ok(C.every((c) => c.z > 5 && c.z < 8 && Math.abs(c.dz - 1) < 0.01), 'стоит у бордюра со стороны канала, лицом к дороге (от дороги к воде - +z)');
ok(C.every((c) => !P.inWater(c.x, c.z + 2.4)), 'за спиной у неё не меньше 2,4 м тротуара (столик встанет)');
let minSp = 1e9; for (let i = 0; i < C.length; i++) for (let j = i + 1; j < C.length; j++) minSp = Math.min(minSp, Math.hypot(C[i].x - C[j].x, C[i].z - C[j].z));
ok(minSp >= 70, 'не ближе 70 м друг к другу: ' + minSp.toFixed(0));
// улица без воды рядом - мест нет
const dry = { onRoad: (x, z) => Math.abs(z) <= 5, inWater: () => false, inBld: (x, z) => Math.abs(z) > 12 };
ok(grannySpots(net([[0, 0], [40, 0], [80, 0]]), dry, 0, 70).length === 0, 'нет воды - нет бабушки (двор и обычная улица - не набережная)');
// узкая набережная (вода сразу за бордюром) - не место
const narrow = { onRoad: (x, z) => Math.abs(z) <= 5, inWater: (x, z) => z > 7, inBld: () => false };
ok(grannySpots(net([[0, 0], [40, 0]]), narrow, 0, 70).length === 0, 'тротуар уже 3,7 м - столик не ставим');
// далеко от центра карты - не место
ok(grannySpots(N, P, 200, 70).every((c) => Math.hypot(c.x, c.z) <= 210), 'дальше rMax от центра - не ставим');

// выбор: в кольце 140-380 м, впереди по ходу
const pick = pickGranny(C, 0, 0, 1, 0, rng(3));
ok(pick >= 0 && Math.hypot(C[pick].x, C[pick].z) >= 140 && Math.hypot(C[pick].x, C[pick].z) <= 380, 'место в кольце 140-380 м: ' + (pick >= 0 ? Math.hypot(C[pick].x, C[pick].z).toFixed(0) : '-'));
let ahead = 0; for (let k = 0; k < 200; k++) { const i = pickGranny(C, 0, 0, 1, 0, rng(100 + k)); if (i >= 0 && C[i].x > 0) ahead++; }
ok(ahead > 150, 'чаще впереди по ходу: ' + ahead + '/200');
ok(pickGranny(C, 5000, 5000, 1, 0, rng(1)) === -1, 'никого в кольце - -1');

// сестра: 600-1100 м по прямой, сначала «за водой»
const W = (x, z) => x > 300 && x < 340; // «Нева» поперёк x = 300...340
ok(crossesWater(0, 0, 600, 0, W) && !crossesWater(0, 0, 250, 0, W), 'вода на прямой - видно');
const spots = []; for (let i = 0; i < 60; i++) { const a = i * 2.39996, r = 300 + (i * 37) % 1200; spots.push([Math.cos(a) * r, Math.sin(a) * r, 0]); }
const ord = sisterOrder(spots, 0, 0, rng(7), W, (i) => i === 5);
ok(ord.length > 0 && ord.every((i) => { const d = Math.hypot(spots[i][0], spots[i][1]); return d >= 600 && d <= 1100; }), 'сестра в 600-1100 м: ' + ord.length + ' мест');
ok(!ord.includes(5), 'пропуск (точка текущего заказа) не берётся');
const nW = ord.filter((i) => crossesWater(0, 0, spots[i][0], spots[i][1], W)).length;
ok(nW > 0 && ord.slice(0, nW).every((i) => crossesWater(0, 0, spots[i][0], spots[i][1], W)), 'сначала - за водой (' + nW + '), потом остальные');

// срок и оплата
ok(bqTime(900) === 90 && bqTime(1500) === 135 && bqTime(200) === 45, 'срок: 900 м - 1:30, 1500 м - 2:15, минимум 45 с (' + [bqTime(900), bqTime(1500), bqTime(200)] + ')');
const p0 = bqPay(1200, 30, 0), p1 = bqPay(1200, 30, 2), pl = bqPay(1200, -5, 0), pmax = bqPay(4000, 200, 0);
ok(p0 === 1580, 'свежая, 1200 м, запас 30 с: ' + p0);
ok(p1 === p0 - 300, 'две вмятины - минус 300: ' + p1);
ok(pl === BQ.late && bqPay(1200, -5, 5) === 200, 'подвяла - ' + pl + ', с вмятинами - не меньше 200');
ok(pmax === BQ.max && bqPay(300, 0, 5) >= BQ.late, 'потолок ' + BQ.max + ', свежая не дешевле подвявшей');
// вмятины: сильный удар, не чаще 0,8 с, не больше 5
const S = { ph: 'carry', dents: 0 };
ok(bqDent(S, 1, 12) && !bqDent(S, 1.3, 20) && bqDent(S, 2, 15) && !bqDent(S, 3, 5), 'вмятина: сильный удар, не чаще 0,8 с, слабый - не считается');
for (let t = 4; t < 20; t++) bqDent(S, t, 30);
ok(S.dents === BQ.dentMax, 'вмятин не больше ' + BQ.dentMax + ': ' + S.dents);
ok(!bqDent({ ph: 'offer', dents: 0 }, 1, 30), 'без корюшки - не считается');

// фразы и интервал
ok(Object.keys(LINES).every((k) => LINES[k].length >= 2 && LINES[k].every((t) => t.length > 5 && !t.includes('—'))), 'фразы есть, без длинного тире');
const nx = []; for (let k = 0; k < 50; k++) nx.push(bqNextIn(rng(k)));
ok(Math.min(...nx) >= BQ.every[0] && Math.max(...nx) <= BQ.every[1], 'следующая бабушка - через ' + BQ.every.join('-') + ' с');
ok(typeof line('call', rng(1)) === 'string', 'line()');

console.log(fail ? fail + ' FAIL' : 'всё ок');
process.exit(fail ? 1 : 0);
