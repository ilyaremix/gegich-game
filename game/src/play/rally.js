// «Пакетное ралли» (этап 5.4): маршрут по настоящим улицам через знаковые места, контрольные пункты на время,
// призрак своего лучшего заезда. Без зависимостей от игры (проверяется в node: tools/test/rally.mjs):
// дорожная сеть - RoadNet (play/roadnet.js), места - RW.spb.places ({ n, x, z }).

// a - опорные места (названия из RW.spb.places), step - примерно через сколько метров контрольный пункт
import { hyp } from '../core/fmath.js'; // 14: быстрый корень вместо Math.hypot
export const ROUTES = [
  { id: 'nevsky', n: 'Невский спринт', d: 'от Восстания по Невскому до Дворцовой', a: ['ПЛОЩАДЬ ВОССТАНИЯ', 'АНИЧКОВ МОСТ', 'ГОСТИНЫЙ ДВОР', 'КАЗАНСКИЙ СОБОР', 'ДВОРЦОВАЯ ПЛОЩАДЬ'], step: 300 },
  { id: 'bridges', n: 'Через Неву', d: 'Марсово поле, Троицкий, мечеть, Литейный, Финляндский', a: ['МАРСОВО ПОЛЕ', 'ТРОИЦКИЙ МОСТ', 'СОБОРНАЯ МЕЧЕТЬ', 'ЛИТЕЙНЫЙ МОСТ', 'ФИНЛЯНДСКИЙ ВОКЗАЛ'], step: 320 },
  { id: 'castle', n: 'Вокруг замка', d: 'Спас на Крови, Михайловский замок, Летний сад', a: ['СПАС НА КРОВИ', 'МИХАЙЛОВСКИЙ ЗАМОК', 'ЛЕТНИЙ САД', 'МАРСОВО ПОЛЕ', 'СПАС НА КРОВИ'], step: 230 },
];
export const CP_R = 11;      // радиус контрольного пункта (м)
export const GHOST_DT = 0.1; // призрак: запись 10 раз в секунду

/** путь по улицам через опорные места: [[x, z], ...] (null - не построился) */
export function routePath(N, places, route) {
  const P = route.a.map(function (name) { return places.filter(function (p) { return p.n === name; })[0]; });
  if (P.some(function (p) { return !p; })) return null;
  const V = P.map(function (p) { return N.nearest(p.x, p.z, N.okMain); });
  if (V.some(function (v) { return v < 0; })) return null;
  const path = [[N.x[V[0]], N.z[V[0]]]], F = new Float32Array(N.N);
  for (let k = 0; k < V.length - 1; k++) {
    N.field(V[k + 1], F, 6000);
    if (!isFinite(F[V[k]])) return null;
    let v = V[k], prev = -1;
    for (let s = 0; s < 6000 && v !== V[k + 1]; s++) { const u = N.next(F, v, prev); if (u < 0) return null; path.push([N.x[u], N.z[u]]); prev = v; v = u; }
    if (v !== V[k + 1]) return null;
  }
  return path;
}
/** контрольные пункты вдоль пути: через ~step метров, последний - финиш. Возвращает [{ x, z, d (метров от старта) }] */
export function checkpoints(path, step) {
  const out = []; let acc = 0;
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], b = path[i], L = hyp(b[0] - a[0], b[1] - a[1]); if (L < 1e-3) continue;
    let s = step - acc;
    while (s <= L) { out.push({ x: a[0] + (b[0] - a[0]) * s / L, z: a[1] + (b[1] - a[1]) * s / L, d: 0 }); s += step; }
    acc = (acc + L) % step;
  }
  const end = path[path.length - 1];
  if (out.length && hyp(out[out.length - 1].x - end[0], out[out.length - 1].z - end[1]) < step * 0.45) out.pop();
  out.push({ x: end[0], z: end[1], fin: true, d: 0 });
  // длина пути до каждого пункта (для «метров до финиша»)
  let d = 0, j = 0;
  for (let i = 1; i < path.length && j < out.length; i++) {
    const a = path[i - 1], b = path[i], L = hyp(b[0] - a[0], b[1] - a[1]);
    while (j < out.length && segHas(a, b, out[j])) { out[j].d = d + hyp(out[j].x - a[0], out[j].z - a[1]); j++; }
    d += L;
  }
  for (; j < out.length; j++) out[j].d = d;
  return out;
}
function segHas(a, b, p) { const dx = b[0] - a[0], dz = b[1] - a[1], L = hyp(dx, dz) || 1e-6, t = ((p.x - a[0]) * dx + (p.z - a[1]) * dz) / (L * L), q = Math.abs((p.x - a[0]) * dz - (p.z - a[1]) * dx) / L; return t >= -1e-6 && t <= 1 + 1e-6 && q < 0.05; }

/** ход заезда: следующий пункт, отсечки, разница с лучшим. best - { t, splits } или null */
export class RallyRun {
  constructor(route, cps, best) { this.route = route; this.cps = cps; this.i = 0; this.t = 0; this.splits = []; this.best = best || null; this.done = false; this.delta = null; }
  /** кадр: позиция машины, время заезда. Возвращает событие { e: 'cp' | 'fin', i, delta } или null */
  tick(t, x, z) {
    if (this.done) return null; this.t = t;
    const c = this.cps[this.i]; if (!c || hyp(x - c.x, z - c.z) > CP_R) return null;
    this.splits.push(t); const b = this.best && this.best.splits ? this.best.splits[this.i] : undefined;
    this.delta = b === undefined ? null : t - b; const ev = { e: c.fin ? 'fin' : 'cp', i: this.i, delta: this.delta };
    this.i++; if (c.fin) this.done = true;
    return ev;
  }
  get next() { return this.cps[Math.min(this.i, this.cps.length - 1)]; }
  get left() { return this.cps.length - this.i; }
}

/* ---------- призрак: x, z (дециметры) и курс (миллирадианы) в Int16, base64 ---------- */
export class Ghost {
  constructor() { this.a = []; this.t = 0; }
  rec(t, x, z, ang) { const q = Math.round(((ang % 6.2832) + 6.2832) % 6.2832 * 1000 - 3142); while (this.a.length / 3 * GHOST_DT <= t + 1e-6) this.a.push(Math.round(x * 10), Math.round(z * 10), q); } // отсчёт k - момент k·0,1 с
  pack() {
    const n = this.a.length, b = new Uint8Array(n * 2);
    for (let i = 0; i < n; i++) { const v = Math.max(-32768, Math.min(32767, this.a[i])) & 0xffff; b[i * 2] = v & 255; b[i * 2 + 1] = v >> 8; }
    let s = ''; for (let i = 0; i < b.length; i += 4096) s += String.fromCharCode.apply(null, b.subarray(i, i + 4096));
    return btoa(s);
  }
  static unpack(str) {
    const g = new Ghost(); if (!str) return g;
    try { const s = atob(str); for (let i = 0; i + 1 < s.length; i += 2) { let v = s.charCodeAt(i) | (s.charCodeAt(i + 1) << 8); if (v > 32767) v -= 65536; g.a.push(v); } } catch (e) { g.a = []; }
    return g;
  }
  get len() { return Math.floor(this.a.length / 3); }
  /** положение в момент t (интерполяция; курс - по кратчайшей дуге) */
  at(t, out) {
    out = out || {}; const n = this.len; if (!n) return null;
    const f = Math.max(0, Math.min(n - 1, t / GHOST_DT)), i = Math.min(n - 2, Math.floor(f)), k = n > 1 ? f - i : 0, A = this.a, j = Math.max(0, i) * 3, q = Math.min(n - 1, i + 1) * 3;
    out.x = (A[j] + (A[q] - A[j]) * k) / 10; out.z = (A[j + 1] + (A[q + 1] - A[j + 1]) * k) / 10;
    let a0 = (A[j + 2] + 3142) / 1000, a1 = (A[q + 2] + 3142) / 1000, da = a1 - a0; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2;
    out.a = a0 + da * k; out.end = f >= n - 1; return out;
  }
}
/** 2:14.3 */
export function fmtT(s) { s = Math.max(0, s); const m = Math.floor(s / 60), r = s - m * 60; return m + ':' + (r < 10 ? '0' : '') + r.toFixed(1); }
/** −1.2 / +0.8 */
export function fmtD(d) { return (d < 0 ? '−' : '+') + Math.abs(d).toFixed(1); }
/** награда за заезд: деньги и опыт (за пункты, за финиш, за рекорд) */
export function rallyPay(cpN, fin, record) { return { money: (fin ? 300 : 0) + cpN * 40 + (record ? 600 : 0), xp: 40 + cpN * 10 + (record ? 120 : 0) }; }
