// Этап 7.5: бабушка с корюшкой - побочный квест «Свободного города». Без зависимостей от игры - проверяется в node (tools/test/babushka.mjs).
//
// Раз в 3-4 минуты, пока нет погони и уличной гонки, на набережной встаёт бабушка Зина с корюшкой (столик, таз, картонка), над ней
// голубой столб света. Подъехал и притормозил - «внучек, отвези сестре, пока свежая»: сестра Валя ждёт в 600-1100 м (лучше - за водой),
// у корюшки срок свежести по длине пути по улицам. Довёз свежей - деньги и пирожки (ремонт), опоздал - меньше; каждый сильный удар -
// «помялась». Погоня до того, как взял, - бабушка сворачивается («ой, милиция!»); с корюшкой в багажнике погоня не мешает - вези.
// Пронёсся мимо неё на скорости вплотную - обиделась и звонит 02.

import { hyp } from '../core/fmath.js'; // 14: быстрый корень вместо Math.hypot
export const BQ = {
  first: 150, every: [200, 260], offerT: 75, acceptR: 9, acceptV: 6, ring: [140, 380], minD: 600, maxD: 1100, finR: 6.5,
  base: 800, perM: 0.5, perS: 6, max: 2200, late: 450, dentPay: 150, dentMax: 5, dentCd: 0.8, dentImp: 10, rudeV: 9, rudeR: 2.2,
  warn: 20, pies: 35, hideD: 150, doneT: 4, spacing: 70,
};

export const GRANNY = { n: 'Бабушка Зина', s: 'Валя' };
export const LINES = {
  call: ['Внучек, подь сюда! Корюшка свежая!', 'Касатик, помоги бабушке!', 'Сынок, тормозни, дело есть!', 'Эй, на «Жигулях»! Подь сюда!'],
  ask: ['Отвези корюшку сестре, пока свежая!', 'Валька без корюшки весну не встретит!', 'Довезёшь свежей - пирожков дам!', 'Только не гони... хотя нет, гони!'],
  smell: ['Вася: чё у тебя в багажнике огурцами пахнет?', 'Вася: корюшка? Огурцом пахнет - значит, свежая', 'Вася: только не тряси её, она нежная'],
  dent: ['корюшка помялась', 'рыбка ударилась головой', 'бабушка бы не одобрила'],
  warn: ['корюшка подвядает - жми!', 'огурцом пахнет всё меньше', 'корюшка начинает грустить'],
  stale: ['корюшка подвяла - заплатят меньше', 'всё, не огурцом уже пахнет'],
  fresh: ['Ой, свеженькая! Держи пирожков!', 'Зинка не обманула - огурцом пахнет!', 'Вот уважил, внучек! Пирожки с капустой!'],
  late: ['Подвяла, но ничего, пожарю', 'Долго ехал, касатик...', 'Ну хоть довёз, спасибо'],
  cops: ['Ой, милиция! Сворачиваюсь!', 'Без меня, без меня!', 'Корюшка не при делах!'],
  gone: ['бабушка Зина распродалась и ушла', 'бабушка Зина не дождалась'],
  rude: ['Ирод! Чуть не задавил!', 'Хулиган! Сейчас милицию позову!', 'Ах ты ж! Номер запомнила!'],
};

export function line(kind, rnd) { const a = LINES[kind]; return a[Math.floor((rnd || Math.random)() * a.length) % a.length]; }

/** через сколько секунд следующая бабушка */
export function bqNextIn(rnd) { return BQ.every[0] + (rnd || Math.random)() * (BQ.every[1] - BQ.every[0]); }

/** Места на набережных. От вершин улицы (N - RoadNet: N, x, z, w, deg, bad, okMain) в 16 сторон: первая точка вне проезжей части
 *  (тротуар у бордюра), дальше по той же стороне в пределах 14 м - вода. Бабушка - в 1,2 м за бордюром, вода за ней не ближе 2,5 м.
 *  P: { onRoad(x, z), inWater(x, z), inBld(x, z) }; rMax - не дальше от центра; sp - не ближе друг к другу.
 *  Возвращает [{ x, z, dx, dz, v }]: dx, dz - от дороги к воде (бабушка лицом к дороге), v - вершина улицы. */
export function grannySpots(N, P, rMax, sp) {
  const out = [], cell = sp || BQ.spacing, grid = new Map();
  const ok = (x, z) => { const k = Math.floor(x / cell) * 100003 + Math.floor(z / cell); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const L = grid.get(k + i * 100003 + j); if (L) for (const q of L) if (hyp(q.x - x, q.z - z) < cell) return false; } return true; };
  const put = (c) => { const k = Math.floor(c.x / cell) * 100003 + Math.floor(c.z / cell); let L = grid.get(k); if (!L) grid.set(k, L = []); L.push(c); out.push(c); };
  for (let v = 0; v < N.N; v++) {
    if (N.bad[v] || N.deg[v] !== 2 || (N.okMain && !N.okMain(v))) continue; // середина улицы: не перекрёсток, не тупик, не пирс
    const x0 = N.x[v], z0 = N.z[v]; if (rMax && hyp(x0, z0) > rMax) continue;
    if (P.inWater(x0, z0) || !P.onRoad(x0, z0)) continue; // вершина на мосту или вне проезжей части
    let wet = false; // быстрая проверка: вода в 6-30 м есть? (большинство улиц - не набережные)
    for (let k = 0; k < 16 && !wet; k++) { const a = k / 16 * Math.PI * 2, dx = Math.cos(a), dz = Math.sin(a); for (let s = 6; s <= 30 && !wet; s += 4) wet = P.inWater(x0 + dx * s, z0 + dz * s); }
    if (!wet) continue;
    let best = null; // сторона, где вода ближе всего (поперёк улицы): ширину тротуара меряем только там - по косой он кажется шире
    for (let k = 0; k < 16; k++) {
      const a = k / 16 * Math.PI * 2, dx = Math.cos(a), dz = Math.sin(a);
      let c = -1; for (let s = 0.5; s <= 16; s += 0.5) { const x = x0 + dx * s, z = z0 + dz * s; if (P.inWater(x, z) || P.inBld(x, z)) break; if (!P.onRoad(x, z)) { c = s; break; } }
      if (c < 0) continue;
      let w = -1; for (let s = c + 0.5; s <= c + 14; s += 0.5) { const x = x0 + dx * s, z = z0 + dz * s; if (P.inBld(x, z)) break; if (P.inWater(x, z)) { w = s; break; } }
      if (w > 0 && (!best || w < best.w)) best = { dx, dz, c, w };
    }
    if (!best || best.w - best.c < 3.7) continue; // тротуар уже 3,7 м - столик не встанет
    const gx = x0 + best.dx * (best.c + 1.2), gz = z0 + best.dz * (best.c + 1.2);
    if (P.onRoad(gx, gz) || P.inWater(gx, gz) || P.inBld(gx, gz) || P.inBld(gx - best.dx * 1.2, gz - best.dz * 1.2)) continue;
    best = { x: gx, z: gz, dx: best.dx, dz: best.dz, v };
    if (best && ok(best.x, best.z)) put(best);
  }
  return out;
}

/** где встанет: место в кольце ring от игрока, лучше впереди по ходу (hx, hz); -1 - некуда */
export function pickGranny(cands, px, pz, hx, hz, rnd, ring) {
  ring = ring || BQ.ring; rnd = rnd || Math.random; const hl = hyp(hx, hz) || 1; let best = -1, bs = -9;
  for (let i = 0; i < cands.length; i++) {
    const c = cands[i], dx = c.x - px, dz = c.z - pz, d = hyp(dx, dz); if (d < ring[0] || d > ring[1]) continue;
    const s = (dx * hx + dz * hz) / (hl * d) + rnd() * 0.8; if (s > bs) { bs = s; best = i; }
  }
  return best;
}
/** на прямой между точками есть вода (канал, Нева) - значит, ехать через мост */
export function crossesWater(x0, z0, x1, z1, inWater, n) {
  n = n || 32; for (let i = 1; i < n; i++) { const t = i / n; if (inWater(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t)) return true; } return false;
}
/** куда везти: индексы мест (spots - [x, z, ...]) в minD-maxD по прямой, сначала «за водой», перемешанные; skip(i) - пропустить */
export function sisterOrder(spots, gx, gz, rnd, inWater, skip, minD, maxD) {
  minD = minD || BQ.minD; maxD = maxD || BQ.maxD; rnd = rnd || Math.random; const W = [], A = [];
  for (let i = 0; i < spots.length; i++) {
    const s = spots[i], d = hyp(s[0] - gx, s[1] - gz); if (d < minD || d > maxD || (skip && skip(i))) continue;
    (inWater && crossesWater(gx, gz, s[0], s[1], inWater) ? W : A).push(i);
  }
  const mix = (L) => { for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)) % (i + 1), t = L[i]; L[i] = L[j]; L[j] = t; } return L; };
  return mix(W).concat(mix(A));
}
/** срок свежести (с) по длине пути по улицам: туже, чем у заказа, - корюшка ждать не любит */
export function bqTime(road) { return Math.max(45, Math.round((22 + road / 13) / 5) * 5); }
/** сколько заплатят: свежая - база + за путь и запас времени, минус вмятины; опоздал - «подвяла» */
export function bqPay(road, left, dents) {
  const d = Math.min(BQ.dentMax, dents || 0) * BQ.dentPay;
  if (left < 0) return Math.max(200, BQ.late - d);
  return Math.max(BQ.late, Math.min(BQ.max, Math.round((BQ.base + road * BQ.perM + left * BQ.perS - d) / 10) * 10));
}
/** удар засчитан как «помялась»: сильный и не чаще dentCd */
export function bqDent(S, t, imp) {
  if (!S || S.ph !== 'carry' || imp < BQ.dentImp || t - (S.dentT || -9) < BQ.dentCd || S.dents >= BQ.dentMax) return false;
  S.dentT = t; S.dents = (S.dents || 0) + 1; return true;
}
