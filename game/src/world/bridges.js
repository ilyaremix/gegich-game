// Разводные мосты (этап 5.4): Дворцовый, Троицкий и Литейный разводятся по расписанию времени гонки.
// Пролёт - два крыла на шарнирах у концов; поднимаются от середины. Пока крылья невысоко, крыло - трамплин:
// разгонись и перепрыгни (большой бонус, погоня остаётся на том берегу); крыло круче ~32° - стена, между крыльями - Нева.
// Без зависимостей от игры (проверяется в node: tools/test/bridges.mjs): мир подаётся функциями.

// at - где на переправе пролёт (доля длины над водой), half - полудлина пролёта (длина крыла), off - сдвиг в расписании (с)
import { hyp } from '../core/fmath.js'; // 14: быстрый корень вместо Math.hypot
export const DRAW = [
  { name: 'Дворцовый мост', at: 0.5, half: 24, off: 25, short: 'ДВОРЦОВЫЙ' },
  { name: 'Троицкий мост', at: 0.62, half: 24, off: 85, short: 'ТРОИЦКИЙ' },
  { name: 'Литейный мост', at: 0.78, half: 22, off: 145, short: 'ЛИТЕЙНЫЙ' },
];
// расписание (с): цикл, предупреждение, подъём, разведён, опускание
export const SCHED = { cycle: 180, warn: 15, rise: 14, open: 28, fall: 12 };
export const MAXA = 1.12;    // разведён: ~64°
export const STEEP = 0.56;   // круче ~32° на крыло не заехать - стена
export const JUMPA = 0.06;   // перепрыгнуть «считается» от ~3,5°

function segDist(ax, az, bx, bz, x, z) {
  const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1e-9, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
  return hyp(ax + dx * t - x, az + dz * t - z);
}
function polyLen(P) { let L = 0; for (let i = 0; i < P.length - 1; i++) L += hyp(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]); return L; }

/**
 * Найти пролёты. bridges - дороги-мосты [{ pts, w, name }], inWater(x, z) - вода ли (по растру; мосты там - суша).
 * Возвращает [{ name, short, x, z, ux, uz (вдоль), nx, nz (поперёк), L, hw, off, a, st }]
 */
export function findSpans(bridges, inWater) {
  const out = [];
  DRAW.forEach(function (D) {
    const roads = bridges.filter(function (r) { return r.name && r.name.indexOf(D.name) >= 0 && r.pts.length >= 2; });
    if (!roads.length) return;
    const main = roads.reduce(function (a, r) { return polyLen(r.pts) > polyLen(a.pts) ? r : a; });
    // точки вдоль моста через 2 м: над водой ли (вода с обеих сторон за краем проезжей части)
    const S = []; const P = main.pts;
    for (let i = 0; i < P.length - 1; i++) {
      const a = P[i], b = P[i + 1], L = hyp(b[0] - a[0], b[1] - a[1]); if (L < 0.5) continue;
      const ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, o = main.w / 2 + 40; // дальше второй половины моста (у Троицкого, Литейного и Дворцового две проезжие части)
      for (let s = 0; s < L; s += 2) {
        const x = a[0] + ux * s, z = a[1] + uz * s;
        S.push({ x: x, z: z, ux: ux, uz: uz, w: inWater(x - uz * o, z + ux * o) && inWater(x + uz * o, z - ux * o) });
      }
    }
    let best = null, i0 = -1;
    for (let i = 0; i <= S.length; i++) {
      if (i < S.length && S[i].w) { if (i0 < 0) i0 = i; continue; }
      if (i0 >= 0) { if (!best || i - i0 > best[1] - best[0]) best = [i0, i]; i0 = -1; }
    }
    if (!best || (best[1] - best[0]) * 2 < D.half * 2 + 10) return;
    const run = best[1] - best[0], ci = best[0] + Math.round(run * D.at), lo = best[0] + Math.ceil(D.half / 2) + 2, hi = best[1] - Math.ceil(D.half / 2) - 3;
    const c = S[Math.max(lo, Math.min(hi, ci))], nx = -c.uz, nz = c.ux;
    // ширина: все проезжие части с этим именем в сечении (у Дворцового может быть две половины)
    let lmin = -main.w / 2, lmax = main.w / 2;
    roads.forEach(function (r) {
      if (r === main) return;
      let bd = 1e9, bl = 0;
      for (let i = 0; i < r.pts.length - 1; i++) {
        const d = segDist(r.pts[i][0], r.pts[i][1], r.pts[i + 1][0], r.pts[i + 1][1], c.x, c.z); if (d < bd) { bd = d; const mx = (r.pts[i][0] + r.pts[i + 1][0]) / 2, mz = (r.pts[i][1] + r.pts[i + 1][1]) / 2; bl = (mx - c.x) * nx + (mz - c.z) * nz; }
      }
      if (bd < 40) { lmin = Math.min(lmin, bl - r.w / 2); lmax = Math.max(lmax, bl + r.w / 2); }
    });
    const mid = (lmin + lmax) / 2;
    out.push({ name: D.name, short: D.short, x: c.x + nx * mid, z: c.z + nz * mid, ux: c.ux, uz: c.uz, nx: nx, nz: nz, L: D.half, hw: (lmax - lmin) / 2 + 0.75, off: D.off, a: 0, st: 'closed', left: 0 });
  });
  return out;
}

function sm(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }
/** состояние пролёта во время t: { a - угол крыльев, st - closed|warn|rise|open|fall, left - сколько до следующего состояния (с) } */
export function spanState(sp, t) {
  const S = SCHED, c = (((t - sp.off) % S.cycle) + S.cycle) % S.cycle;
  if (c < S.warn) return { a: 0, st: 'warn', left: S.warn - c };
  let k = c - S.warn;
  if (k < S.rise) return { a: MAXA * sm(k / S.rise), st: 'rise', left: S.rise - k };
  k -= S.rise; if (k < S.open) return { a: MAXA, st: 'open', left: S.open - k };
  k -= S.open; if (k < S.fall) return { a: MAXA * (1 - sm(k / S.fall)), st: 'fall', left: S.fall - k };
  return { a: 0, st: 'closed', left: S.cycle - c };
}
/** обновить все пролёты на время t (enabled = false - всегда сведены: онлайн, старая карта) */
export function spansTick(spans, t, enabled) {
  for (let i = 0; i < spans.length; i++) { const sp = spans[i], s = enabled ? spanState(sp, t) : { a: 0, st: 'closed', left: 1e9 }; sp.prev = sp.st; sp.a = s.a; sp.st = s.st; sp.left = s.left; }
}
/** точка в координатах пролёта: s - вдоль (от середины), l - поперёк */
export function spanLocal(sp, x, z) { const dx = x - sp.x, dz = z - sp.z; return { s: dx * sp.ux + dz * sp.uz, l: dx * sp.nx + dz * sp.nz }; }
/** какой пролёт под точкой (с запасом m по длине) */
export function spanAt(spans, x, z, m) {
  m = m || 0;
  for (let i = 0; i < spans.length; i++) { const sp = spans[i], dx = x - sp.x, dz = z - sp.z; if (Math.abs(dx * sp.nx + dz * sp.nz) <= sp.hw && Math.abs(dx * sp.ux + dz * sp.uz) <= sp.L + m) return sp; } // 11: без объекта на каждый вызов
  return null;
}
/**
 * Земля на пролёте: null - точка не на пролёте (или он сведён); { h } - высота крыла; { gap: true } - между крыльями (вода).
 * Крыло круче STEEP подняться не даёт: высота + 3 м (физика машины считает это стеной).
 */
export function spanGround(spans, x, z) {
  for (let i = 0; i < spans.length; i++) {
    const sp = spans[i]; if (sp.a < 0.003) continue;
    const dx = x - sp.x, dz = z - sp.z, qs = dx * sp.ux + dz * sp.uz, ql = dx * sp.nx + dz * sp.nz; if (Math.abs(ql) > sp.hw || Math.abs(qs) > sp.L) continue; // 11: без объекта
    const d = sp.L - Math.abs(qs), ca = Math.cos(sp.a);
    if (d > sp.L * ca) return { gap: true, sp: sp };
    return { h: d * Math.tan(sp.a), sp: sp, steep: sp.a > STEEP, side: qs < 0 ? -1 : 1 };
  }
  return null;
}
/** рёбра дорожного графа через пролёт (оба конца по разные стороны середины или внутри): для блокировки маршрутов */
export function spanEdges(spans, V) {
  const out = spans.map(function () { return []; });
  for (let i = 0; i < V.length; i++) {
    const v = V[i];
    for (let q = 0; q < v.n.length; q++) {
      const j = v.n[q], u = V[j];
      spans.forEach(function (sp, k) {
        const a = spanLocal(sp, v.x, v.z), b = spanLocal(sp, u.x, u.z);
        if (Math.abs(a.l) > sp.hw + 2 || Math.abs(b.l) > sp.hw + 2) return;
        if ((a.s < 0) !== (b.s < 0) || Math.abs(a.s) < sp.L || Math.abs(b.s) < sp.L) out[k].push([i, q]);
      });
    }
  }
  return out;
}
