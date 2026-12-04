// Этап 6.1: плавные чужие машины в онлайне. Без зависимостей от игры - проверяется в node (tools/test/netinterp.mjs).
//
// Раньше игра брала последнее пришедшее состояние и досчитывала его вперёд по времени ПРИХОДА: сообщения через
// публичные брокеры приходят пачками, и цель скакала то вперёд, то назад - машина друга дёргалась.
// Теперь отправитель кладёт в состояние 'rs' своё время ts (performance.now(), мс); у старых версий его нет -
// берём время гонки tm. Для каждого игрока держим буфер снимков и сдвиг часов off = минимум (приход - ts) за 4 с
// (самая быстрая доставка): так известен настоящий возраст каждого снимка, сколько бы он ни шёл по сети.
// Расчётная точка - момент (сейчас - off - D) по часам друга. D = 0 (настройки qJ/qI/dMin позволяют показывать
// с задержкой и интерполяцией Эрмита между снимками, но на модели сети предсказание оказалось лучше и по
// плавности, и по отставанию): от последнего снимка - по дуге (вектор скорости поворачивается, как между двумя
// последними снимками), не дальше 0,8 с, дальше машина стоит. Видимая машина догоняет расчётную точку пружиной
// второго порядка с критическим затуханием (0,15 с): скорость меняется плавно, ровное движение - без отставания.
// Дальше 14 м от расчётной точки (возрождение, мойка) - прыжок. Место пешехода (pv) - так же, первым порядком.

import { hyp } from '../core/fmath.js'; // 14: быстрый корень вместо Math.hypot
export const NI = {
  win: 4000,     // окно оценки сдвига часов и разброса, мс
  qJ: 0,         // задержка показа D = qJ * J + qI * интервал + dPad (J - 90-й процентиль задержки сверх самой быстрой)
  qI: 0,
  dMin: 0,       // задержка показа, мс: не меньше
  dMax: 220,     //   и не больше
  dPad: 0,       //   запас
  rate: 0.06,    // скорость подстройки задержки: мс на мс (6%)
  extra: 800,    // экстраполяция после последнего снимка не дальше, мс
  curve: true,   // экстраполяция по дуге (скорость поворачивается, как в последних снимках)
  order2: true,  // пружина второго порядка (плавная скорость) вместо первого
  tau: 0.15,     // пружина видимой машины к расчётной точке, с
  pvTau: 0.1,    // пружина места пешехода, с
  pvEx: 300,     // экстраполяция места пешехода не дальше, мс
  tauY: 0.08,    //   по высоте
  snap: 14,      // дальше - прыжок, м
  keep: 24,      // снимков в буфере
  wMax: 3,       // угловая скорость при экстраполяции не больше, рад/с
};

export function wrapA(d) { while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; }
function lerpPv(p, q, u) {
  if (!p || !q) return q || p || null;
  return [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u, p[2] + wrapA(q[2] - p[2]) * u];
}

export class NetTrack {
  constructor() { this.reset(); }
  reset() {
    this.buf = []; this.arr = []; this.off = null; this.J = 0; this.I = 80; this.D = null; this.lastNow = null; this.d = null; this.pv = null; this.resets = (this.resets || 0) + 1;
  }
  /** снимок: ts - время отправителя (мс), now - наше время прихода (мс), s - { x, z, y, a, vx, vz, pv? } (сохраняется целиком в .m) */
  push(ts, now, s) {
    if (!isFinite(ts) || !isFinite(s.x) || !isFinite(s.z)) return false;
    let b = this.buf, L = b[b.length - 1];
    if (L) {
      if (ts <= L.ts) { if (L.ts - ts > 1500) { this.reset(); b = this.buf; } else return false; } // повтор/старый снимок; часы отправителя сбросились - заново
      else if (ts - L.ts > 5000 && now - L.now < 2000) { this.reset(); b = this.buf; }           // часы отправителя прыгнули вперёд
    }
    b.push({ ts, now, g: typeof s.tm === 'number' ? s.tm * 1000 : null, x: s.x, z: s.z, y: s.y || 0, a: s.a || 0, vx: s.vx || 0, vz: s.vz || 0, pv: s.pv || null, m: s });
    if (b.length > NI.keep) b.shift();
    const A = this.arr; A.push([now, now - ts]);
    while (A.length > 1 && A[0][0] < now - NI.win) A.shift();
    let mn = Infinity; for (let i = 0; i < A.length; i++) if (A[i][1] < mn) mn = A[i][1];
    this.off = mn;
    const ds = A.map((p) => p[1] - mn).sort((u, v) => u - v);
    this.J = ds[Math.min(ds.length - 1, Math.floor(ds.length * 0.9))];
    if (b.length >= 3) { const st = []; for (let i = Math.max(1, b.length - 9); i < b.length; i++) st.push(b[i].ts - b[i - 1].ts); st.sort((u, v) => u - v); this.I = Math.min(250, st[st.length >> 1]); }
    return true;
  }
  /** задержка показа, к которой подтягиваемся */
  dTarget() { return Math.min(NI.dMax, Math.max(NI.dMin, NI.qJ * this.J + this.I * NI.qI + NI.dPad)); }
  yawRate(i) {
    const b = this.buf; if (i < 1) return 0;
    const s0 = b[i - 1], s1 = b[i], h = (s1.ts - s0.ts) / 1000; if (h <= 0) return 0;
    if (hyp(s1.x - s0.x, s1.z - s0.z) > NI.snap) return 0;
    return Math.max(-NI.wMax, Math.min(NI.wMax, wrapA(s1.a - s0.a) / h));
  }
  /** с какой скоростью у друга идёт время игры относительно настоящего (1 - как обычно; меньше - его телефон тормозит,
   *  игра режет шаг до 50 мс, и машина за настоящую секунду проезжает меньше, чем скорость в снимке) */
  gameRate(i) {
    const b = this.buf, j = Math.max(0, i - 5), s0 = b[j], s1 = b[i];
    if (i - j < 2 || s0.g == null || s1.g == null) return 1;
    const dw = s1.ts - s0.ts, dg = s1.g - s0.g; if (dw < 120) return 1;
    const r = dg / dw; return r > 1.15 || r < 0.15 ? 1 : Math.min(1, r); // скачок времени гонки (подстройка к Жиге) - не верим
  }
  /** как поворачивается вектор скорости (рад/с) по двум последним снимкам - для экстраполяции по дуге */
  turnRate(i) {
    const b = this.buf; if (i < 1) return 0;
    const s0 = b[i - 1], s1 = b[i], h = (s1.ts - s0.ts) / 1000; if (h <= 0) return 0;
    if (hyp(s0.vx, s0.vz) < 2 || hyp(s1.vx, s1.vz) < 2 || hyp(s1.x - s0.x, s1.z - s0.z) > NI.snap) return 0;
    return Math.max(-NI.wMax, Math.min(NI.wMax, wrapA(Math.atan2(s1.vx, s1.vz) - Math.atan2(s0.vx, s0.vz)) / h));
  }
  /** расчётная точка в момент now (наши мс): { x, z, y, a, vx, vz, w, pv, m, ex, hold } */
  target(now) {
    const b = this.buf; if (!b.length) return null;
    const Dt = this.dTarget();
    if (this.D == null) this.D = Dt;
    else if (this.lastNow != null) { const step = NI.rate * Math.max(0, Math.min(200, now - this.lastNow)); this.D += Math.max(-step, Math.min(step, Dt - this.D)); }
    this.lastNow = now;
    const T = now - this.off - this.D;
    let i = b.length - 1;
    if (T >= b[i].ts) { // после последнего снимка - по скорости (по дуге), не дальше extra
      const s = b[i], ex = T - s.ts, gr = this.gameRate(i), h = Math.min(ex, NI.extra) / 1000 * gr, hold = ex > NI.extra, w = this.yawRate(i) * gr;
      let x = s.x + s.vx * h, z = s.z + s.vz * h, vx = s.vx, vz = s.vz;
      const q = NI.curve ? this.turnRate(i) : 0;
      if (Math.abs(q) > 1e-3) { // вектор скорости поворачивается с угловой скоростью q: точный интеграл
        const c = Math.cos(q * h), sn = Math.sin(q * h);
        // поворот (vx, vz) на угол q*h в ту же сторону, что atan2(vx, vz)
        vx = s.vx * c + s.vz * sn; vz = -s.vx * sn + s.vz * c;
        x = s.x + (s.vx * sn + s.vz * (1 - c)) / q; z = s.z + (s.vz * sn - s.vx * (1 - c)) / q;
      }
      let pv = s.pv, pvv = null; // пешком: место человека - по его скорости (по двум последним снимкам), не дальше pvEx
      const p0 = i >= 1 ? b[i - 1].pv : null, hh = i >= 1 ? (s.ts - b[i - 1].ts) / 1000 : 0;
      if (s.pv && p0 && hh > 0 && hyp(s.pv[0] - p0[0], s.pv[1] - p0[1]) < 3) {
        const hp = Math.min(ex, NI.pvEx) / 1000; pvv = ex > NI.pvEx ? [0, 0] : [(s.pv[0] - p0[0]) / hh, (s.pv[1] - p0[1]) / hh];
        pv = [s.pv[0] + (s.pv[0] - p0[0]) / hh * hp, s.pv[1] + (s.pv[1] - p0[1]) / hh * hp, s.pv[2]];
      }
      return { x, z, y: s.y, a: wrapA(s.a + w * h / gr), vx: hold ? 0 : vx * gr, vz: hold ? 0 : vz * gr, w: hold ? 0 : w, pv, pvv, m: s.m, ex, hold };
    }
    while (i > 0 && b[i - 1].ts > T) i--;
    if (i === 0) { const s = b[0]; return { x: s.x, z: s.z, y: s.y, a: s.a, vx: s.vx, vz: s.vz, w: 0, pv: s.pv, m: s.m, ex: 0, hold: false }; }
    const s0 = b[i - 1], s1 = b[i], H = (s1.ts - s0.ts) / 1000, u = (T - s0.ts) / (s1.ts - s0.ts);
    if (hyp(s1.x - s0.x, s1.z - s0.z) > NI.snap) { // прыжок между снимками (возрождение) - без кривой
      const s = u < 0.5 ? s0 : s1; return { x: s.x, z: s.z, y: s.y, a: s.a, vx: s.vx, vz: s.vz, w: 0, pv: s.pv, m: s.m, ex: 0, hold: false };
    }
    const u2 = u * u, u3 = u2 * u;
    const h00 = 2 * u3 - 3 * u2 + 1, h10 = u3 - 2 * u2 + u, h01 = -2 * u3 + 3 * u2, h11 = u3 - u2;
    const d00 = (6 * u2 - 6 * u) / H, d10 = 3 * u2 - 4 * u + 1, d01 = (6 * u - 6 * u2) / H, d11 = 3 * u2 - 2 * u;
    const da = wrapA(s1.a - s0.a);
    return {
      x: h00 * s0.x + h10 * H * s0.vx + h01 * s1.x + h11 * H * s1.vx,
      z: h00 * s0.z + h10 * H * s0.vz + h01 * s1.z + h11 * H * s1.vz,
      vx: d00 * s0.x + d10 * s0.vx + d01 * s1.x + d11 * s1.vx,
      vz: d00 * s0.z + d10 * s0.vz + d01 * s1.z + d11 * s1.vz,
      y: s0.y + (s1.y - s0.y) * u, a: wrapA(s0.a + da * u), w: da / H,
      pv: lerpPv(s0.pv, s1.pv, u), pvv: s0.pv && s1.pv ? [(s1.pv[0] - s0.pv[0]) / H, (s1.pv[1] - s0.pv[1]) / H] : null, m: u < 1 ? s0.m : s1.m, ex: 0, hold: false,
    };
  }
  /** видимое положение в момент now (мс) через dt (с) после прошлого: расчётная точка + пружина */
  sample(now, dt) {
    const t = this.target(now); if (!t) return null;
    if (this.lastS != null) dt = Math.min(0.25, Math.max(0, (now - this.lastS) / 1000)); // по настоящему времени: шаг игры урезан до 50 мс
    this.lastS = now;
    const d = this.d;
    if (!d || !(dt > 0) || hyp(t.x - d.x, t.z - d.z) > NI.snap) this.d = { x: t.x, z: t.z, y: t.y, a: t.a, vx: t.vx, vz: t.vz, w: t.w };
    else if (NI.order2) { // пружина второго порядка с критическим затуханием: скорость видимой машины меняется плавно.
      // Ошибка e = видимая - расчётная (расчётная за кадр шла со своей скоростью) затухает точно: e(t) = (e0 + (e0' + w e0) t) exp(-w t).
      const w = 1 / NI.tau, E = Math.exp(-w * dt), ky = 1 - Math.exp(-dt / NI.tauY);
      const step = (p, v, tp, tv) => { const e0 = p - (tp - tv * dt), v0 = v - tv, c = v0 + w * e0; return [tp + (e0 + c * dt) * E, tv + (v0 - w * c * dt) * E]; };
      const X = step(d.x, d.vx, t.x, t.vx), Z = step(d.z, d.vz, t.z, t.vz);
      const ea = wrapA(d.a - (t.a - t.w * dt)), va = d.w - t.w, ca = va + w * ea;
      d.x = X[0]; d.vx = X[1]; d.z = Z[0]; d.vz = Z[1];
      d.a = wrapA(t.a + (ea + ca * dt) * E); d.w = t.w + (va - w * ca * dt) * E; d.y += (t.y - d.y) * ky;
    } else {
      const k = 1 - Math.exp(-dt / NI.tau), ky = 1 - Math.exp(-dt / NI.tauY);
      const px = d.x + t.vx * dt, pz = d.z + t.vz * dt, pa = d.a + t.w * dt;
      d.x = px + (t.x - px) * k; d.z = pz + (t.z - pz) * k; d.a = wrapA(pa + wrapA(t.a - pa) * k); d.y += (t.y - d.y) * ky;
    }
    if (t.pv) { // место пешехода: идёт со скоростью расчётного и догоняет его пружиной первого порядка
      const P = this.pv;
      if (!P || !(dt > 0) || hyp(t.pv[0] - P[0], t.pv[1] - P[1]) > 3) this.pv = t.pv.slice(0, 3);
      else {
        const k = 1 - Math.exp(-dt / NI.pvTau), px = P[0] + (t.pvv ? t.pvv[0] : 0) * dt, pz = P[1] + (t.pvv ? t.pvv[1] : 0) * dt;
        P[0] = px + (t.pv[0] - px) * k; P[1] = pz + (t.pv[1] - pz) * k; P[2] = wrapA(P[2] + wrapA(t.pv[2] - P[2]) * k);
      }
    } else this.pv = null;
    const o = this.d, o2 = NI.order2 && o.vx !== undefined;
    return { x: o.x, z: o.z, y: o.y, a: o.a, vx: o2 ? o.vx : t.vx, vz: o2 ? o.vz : t.vz, w: o2 ? o.w : t.w, pv: this.pv ? this.pv.slice() : null, m: t.m, ex: t.ex, hold: t.hold, D: this.D, J: this.J };
  }
}

/** время отправителя из состояния 'rs': ts новых версий или время гонки tm (с) у старых */
export function netTs(m) { return typeof m.ts === 'number' ? m.ts : (typeof m.tm === 'number' ? m.tm * 1000 : NaN); }
