// Этап 7.2: уличные гонщики «Свободного города». Без зависимостей от игры - проверяется в node (tools/test/street.mjs).
//
// Пока погони нет, раз в 1,5-2,5 минуты где-то впереди за домами встаёт стритрейсер и зовёт гоняться на деньги. Подъехал к нему
// и притормозил - 3-2-1, финиш - точка в 600-950 м по улицам (маяк, рулетка и миникарта ведут туда, как к заказу). Кто первым
// доехал - тот и выиграл ставку (проиграл - отдаёшь половину ставки из выручки смены, но не больше, чем заработал). Гонщик едет по полю расстояний
// до финиша (тот же водитель, что у полиции), разбился или утонул - победа твоя. Началась погоня или ждёт дольше 45 с - уезжает.
// Гонщик слабее идеальной Жиги: spK - потолок скорости, vK - скорость в поворотах (у водителя-бота). На том же маршруте и тем же
// водителем Жига быстрее Гоши на ~34%, Жеки ~26%, Тёмы ~24%, Валеры ~14%, Мажора ~4% (16 маршрутов) - человек водит хуже бота,
// зато знает дворы. Ушёл вперёд - сбавляет, далеко отстал - поднажимает (rubber band), чтобы гонка шла рядом. Машины гонщиков вдвое крепче (armK).

import { hyp } from '../core/fmath.js'; // 14: быстрый корень вместо Math.hypot
export const RACERS = [
  { id: 'zheka', n: 'Жека', car: 'priora', cos: { p: 'black', r: 'black', s: 'num' }, stake: 800, spK: 0.82, vK: 0.55,
    line: 'Приора не тормозит. До финиша?', pass: 'Тонировка - минус вес', win: 'Приора - сила', lose: 'Это я сцепление проверял' },
  { id: 'tema', n: 'Тёма', car: 'nine', cos: { p: 'lime', r: 'star', s: 'spb' }, stake: 1000, spK: 0.84, vK: 0.6,
    line: 'Девятка в нуле, ставлю косарь', pass: 'Мокрый асфальт, детка', win: 'Девятка - легенда', lose: 'Карбюратор подвёл' },
  { id: 'gosha', n: 'Таксист Гоша', car: 'taxi', cos: { p: 'stock', r: 'stock', s: 'none' }, stake: 700, spK: 0.8, vK: 0.5,
    line: 'Счётчик включён. Догонишь - не плачу', pass: 'Пассажир, пристегнитесь', win: 'С вас по тарифу', lose: 'Поездка отменена водителем' },
  { id: 'valera', n: 'Дядя Валера', car: 'merc', cos: { p: 'black', r: 'chrome', s: 'none' }, stake: 1500, spK: 0.85, vK: 0.68,
    line: 'В девяносто восьмом я так от ментов уходил', pass: 'Учись, сынок', win: '«Мерс» - это навсегда', lose: 'Раньше машины были быстрее' },
  { id: 'arseny', n: 'Мажор Арсений', car: 'sport', cos: { p: 'pink', r: 'gold', s: 'flame' }, stake: 2500, spK: 0.82, vK: 0.78,
    line: 'Папа купил, я гоняю. Слабо?', pass: 'Это даже не спорт-режим', win: 'Папе расскажу', lose: 'Папа, забери меня' },
];
export const SR = { band: 120, armK: 0.5, lossK: 0.5, first: 45, every: [90, 150], offerT: 45, acceptR: 12, acceptV: 7, count: 3, finR: 14, minD: 600, maxD: 950, spawn: [110, 200], maxT: 150 };

/** через сколько секунд следующий вызов */
export function srNextIn(rng) { return SR.every[0] + rng() * (SR.every[1] - SR.every[0]); }
/** кто зовёт: не тот же, что в прошлый раз; Мажор - не раньше третьей гонки (самый быстрый) */
export function pickRacer(rng, prevId, n) {
  const L = RACERS.filter(function (r) { return r.id !== prevId && (r.id !== 'arseny' || (n || 0) >= 2); });
  return L[Math.floor(rng() * L.length) % L.length];
}
/** финиш: вершина главной сети в minD-maxD по улицам от старта (F - поле расстояний от старта), подальше по прямой; иначе -1 */
export function pickFinish(N, F, rng, minD, maxD, sx, sz) {
  const c = []; minD = minD || SR.minD; maxD = maxD || SR.maxD;
  for (let v = 0; v < F.length; v++) {
    if (!(F[v] >= minD && F[v] <= maxD) || (N.okMain && !N.okMain(v)) || (N.deg && N.deg[v] < 2) || (N.bad && N.bad[v])) continue;
    if (sx !== undefined && hyp(N.x[v] - sx, N.z[v] - sz) < F[v] * 0.55) continue; // не петля вокруг квартала: по прямой хотя бы половина пути
    c.push(v);
  }
  return c.length ? c[Math.floor(rng() * c.length) % c.length] : -1;
}
/** сколько ехать до финиша по улицам из точки (Ff - поле до финиша): лучшая из ближних вершин + до неё по прямой */
export function remain(N, Ff, x, z) {
  const L = N.within(x, z, 40, []); let best = Infinity;
  for (let i = 0; i < L.length; i++) { const v = L[i]; if (!isFinite(Ff[v])) continue; const r = Ff[v] + hyp(N.x[v] - x, N.z[v] - z); if (r < best) best = r; }
  if (best === Infinity) { const v = N.nearest(x, z, null, 300); if (v >= 0 && isFinite(Ff[v])) best = Ff[v] + hyp(N.x[v] - x, N.z[v] - z); }
  return best;
}
/** кто впереди: > 0 - игрок на столько метров впереди */
export function lead(myRem, hisRem) { return isFinite(myRem) && isFinite(hisRem) ? hisRem - myRem : 0; }
/** сколько отдать при проигрыше: половина ставки, но не больше заработанного за смену */
export function lossOf(stake, earn) { return Math.max(0, Math.min(Math.round(stake * SR.lossK / 10) * 10, Math.floor((earn || 0) / 10) * 10)); }
/** подтяжка (rubber band): гонщик впереди дальше 20 м - плавно сбавляет, отстал дальше 120 м - поднажимает; [скорость, повороты] */
export function band(ld) {
  if (ld < -20) { const k = Math.min(1, (-ld - 20) / 100); return [1 - 0.25 * k, 1 - 0.25 * k]; } // ушёл вперёд - чем дальше, тем больше сбавляет
  if (ld > SR.band) { const k = Math.min(1, (ld - SR.band) / 150); return [1 + 0.06 * k, 1 + 0.1 * k]; } // далеко отстал - поднажимает
  return [1, 1];
}
/** путь от точки до финиша по полю (для миникарты): [x0, z0, x1, z1, ...] */
export function pathTo(N, Ff, x, z, out, maxN) {
  out = out || []; out.length = 0; let v = N.nearest(x, z, N.okMain, 120), prev = -1;
  if (v < 0) return out; out.push(x, z);
  for (let k = 0; k < (maxN || 90) && v >= 0; k++) { out.push(N.x[v], N.z[v]); if (Ff[v] <= 0.5) break; const nx = N.next(Ff, v, prev); prev = v; v = nx; }
  return out;
}
