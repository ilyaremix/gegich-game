// Этап 12 (переделка 10.3-10.4): военная техника без файлов-моделей - танк (как Т-90А), вертолёт (как Ми-24В), штурмовик (как Су-25УБ, двухместный).
// Корпуса - «лофт» по сечениям-суперэллипсам и выдавленные профили с фасками, катки, колёса, стволы - тела вращения.
// Материал - свой (milmat.js): камуфляж пятнами в шейдере (резкие края), швы, заклёпки у авиации, сколы на кромках, пыль и грязь.
// Вид поверхности - в вершинах (pbr.z, см. milmat.js). Вперёд - -z, вверх - y, вправо - +x.
// Подвижное - узлы (nodes): башня, пушка, турели стрелков (mNy - поворот, mNp - наклон), винты; катки - экземплярами (крутятся),
// гусеницы - лента с траками в шейдере (едут). milModel собирает дерево узлов (одинаково для игры и витрины dev/milview.html).
import * as THREE from 'three';
import { MB, mt, T, box, cyl } from './geo.js';
import { side, top, lathe } from '../chars/guns3d.js';
import { milMeshU } from './milmat.js';
import { hyp, hyp3 } from '../core/fmath.js'; // 14: быстрый корень вместо Math.hypot

const PI = Math.PI;
/* ---------- лофт: сечения [z, cy, rx, ry, p (суперэллипс: 2 - эллипс, 4+ - почти прямоугольник), cx] ---------- */
export function loft(mb, m, secs, seg, capA, capB) {
  seg = seg || 20; const base = mb.count, idx0 = mb.idx.length, rings = [];
  const pts = (s) => { const out = []; for (let j = 0; j < seg; j++) { const a = j / seg * PI * 2, c = Math.cos(a), sn = Math.sin(a), p = 2 / (s[4] || 2); out.push([(s[5] || 0) + Math.sign(c) * Math.pow(Math.abs(c), p) * s[2], s[1] + Math.sign(sn) * Math.pow(Math.abs(sn), p) * s[3]]); } return out; };
  secs.forEach((s) => rings.push(pts(s)));
  for (let i = 0; i < secs.length; i++) {
    const r = rings[i], z = secs[i][0], zp = secs[Math.max(0, i - 1)][0], zn = secs[Math.min(secs.length - 1, i + 1)][0];
    for (let j = 0; j < seg; j++) {
      const a = r[(j + seg - 1) % seg], b = r[(j + 1) % seg], tx = b[0] - a[0], ty = b[1] - a[1];
      // нормаль: поперёк обвода и с учётом сужения вдоль z
      const ri = rings[Math.max(0, i - 1)][j], rn = rings[Math.min(secs.length - 1, i + 1)][j], dz = (zn - zp) || 1;
      const nx = ty, ny = -tx, nl = hyp(nx, ny) || 1, cxr = r[j][0] - (secs[i][5] || 0), cyr = r[j][1] - secs[i][1];
      const dr = ((hyp(rn[0] - (secs[Math.min(secs.length - 1, i + 1)][5] || 0), rn[1] - secs[Math.min(secs.length - 1, i + 1)][1]) - hyp(ri[0] - (secs[Math.max(0, i - 1)][5] || 0), ri[1] - secs[Math.max(0, i - 1)][1])) / dz);
      void cxr; void cyr;
      const len = hyp3(nx / nl, ny / nl, dr) || 1;
      mb.vtx(r[j][0], r[j][1], z, nx / nl / len, ny / nl / len, -dr / len * Math.sign(zn - zp || 1), m, 0, -1, j / seg, i);
    }
  }
  for (let i = 0; i < secs.length - 1; i++) for (let j = 0; j < seg; j++) {
    const a = base + i * seg + j, b = base + i * seg + (j + 1) % seg, c = base + (i + 1) * seg + (j + 1) % seg, d = base + (i + 1) * seg + j;
    if (secs[i + 1][0] > secs[i][0]) mb.quad(a, d, c, b); else mb.quad(a, b, c, d);
  }
  // нормали боковой поверхности - среднее нормалей граней (гладко и без «штриховки»)
  { const n0 = base, n1 = base + secs.length * seg, acc = new Float32Array((n1 - n0) * 3), P = mb.pos, I = mb.idx;
    for (let t = idx0; t < I.length; t += 3) { const a = I[t], b = I[t + 1], c = I[t + 2]; if (a < n0 || a >= n1 || b >= n1 || c >= n1) continue;
      const ux = P[b * 3] - P[a * 3], uy = P[b * 3 + 1] - P[a * 3 + 1], uz = P[b * 3 + 2] - P[a * 3 + 2], vx = P[c * 3] - P[a * 3], vy = P[c * 3 + 1] - P[a * 3 + 1], vz = P[c * 3 + 2] - P[a * 3 + 2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      for (const q of [a, b, c]) { acc[(q - n0) * 3] += nx; acc[(q - n0) * 3 + 1] += ny; acc[(q - n0) * 3 + 2] += nz; } }
    // швы колец (первая и последняя точка обвода - разные вершины, но одно место): нормали по кругу и так замкнуты
    for (let q = n0; q < n1; q++) { const k = (q - n0) * 3, l = hyp3(acc[k], acc[k + 1], acc[k + 2]) || 1; mb.nor[q * 3] = acc[k] / l; mb.nor[q * 3 + 1] = acc[k + 1] / l; mb.nor[q * 3 + 2] = acc[k + 2] / l; } }
  const cap = (i, dir) => { const r = rings[i], z = secs[i][0], c0 = mb.vtx(secs[i][5] || 0, secs[i][1], z, 0, 0, dir, m, 0), st = mb.count; r.forEach((p) => mb.vtx(p[0], p[1], z, 0, 0, dir, m, 0)); for (let j = 0; j < seg; j++) { const a = st + j, b = st + (j + 1) % seg; if (dir > 0) mb.tri(c0, a, b); else mb.tri(c0, b, a); } };
  const zf = Math.sign(secs[secs.length - 1][0] - secs[0][0]) || 1;
  if (capA) cap(0, -zf); if (capB) cap(secs.length - 1, zf);
}
/** крыло/оперение: профиль по размаху - корень [x0, z0 (передняя кромка), хорда, толщина] -> конец; с поперечным V (dy) */
function wing(mb, m, root, tip, y, dy, thick, seg) {
  seg = seg || 1; const N = 7, base = mb.count;
  const prof = []; for (let k = 0; k <= N; k++) { const t = k / N; prof.push([t, 0.5 * thick * Math.sin(PI * Math.pow(t, 0.7))]); }
  const S = [root, tip];
  for (let s = 0; s < 2; s++) {
    const [x, z0, ch, th] = S[s], yy = y + (s ? dy : 0);
    for (let k = 0; k <= N; k++) mb.vtx(x, yy + prof[k][1] * th / thick, z0 + prof[k][0] * ch, 0, 1, 0, m, 0);
    for (let k = 0; k <= N; k++) mb.vtx(x, yy - prof[k][1] * th / thick * 0.6, z0 + prof[k][0] * ch, 0, -1, 0, m, 0);
  }
  const R = N + 1;
  for (let k = 0; k < N; k++) {
    const a = base + k, b = base + k + 1, c = base + 2 * R + k + 1, d = base + 2 * R + k;
    if (tip[0] > root[0]) { mb.quad(a, b, c, d); } else { mb.quad(a, d, c, b); }
    const e = base + R + k, f = base + R + k + 1, g = base + 3 * R + k + 1, hh = base + 3 * R + k;
    if (tip[0] > root[0]) { mb.quad(e, hh, g, f); } else { mb.quad(e, f, g, hh); }
  }
  // законцовка
  const ta = base + 2 * R, tb = base + 3 * R; for (let k = 0; k < N; k++) { if (tip[0] > root[0]) mb.quad(ta + k, tb + k, tb + k + 1, ta + k + 1); else mb.quad(ta + k, ta + k + 1, tb + k + 1, tb + k); }
  void seg;
}
function star(mb, x, y, z, r, mtx) {
  const W = mt('#f1f1ee', 0.5, 0), Rd = mt('#b5121b', 0.45, 0), pts = (rr) => { const o = []; for (let k = 0; k < 10; k++) { const a = PI / 2 + k * PI / 5, q = k % 2 ? rr * 0.4 : rr; o.push(new THREE.Vector2(Math.cos(a) * q, Math.sin(a) * q)); } return o; };
  const g1 = new THREE.ShapeGeometry(new THREE.Shape(pts(r))), g2 = new THREE.ShapeGeometry(new THREE.Shape(pts(r * 0.78)));
  mb.push(mtx); mb.geo(g1, W, 0, T(x, y, z)); mb.geo(g2, Rd, 0, T(x, y, z + 0.004)); mb.pop(); g1.dispose(); g2.dispose();
}


/* ---------- материалы вершин: [цвет, шероховатость, металл, вид] (вид - см. milmat.js) ---------- */
const CAMO_T = 0.94, CAMO_H = 0.96, CAMO_P = 0.975;
const M = () => ({
  olive: mt('#4b5534', 0.74, 0.05, CAMO_T), heli: mt('#4f5838', 0.68, 0.06, CAMO_H), plane: mt('#6c7563', 0.6, 0.08, CAMO_P), olive2: mt('#3c4430', 0.72, 0.08, 0),
  dark: mt('#2c302a', 0.7, 0.12, 0), steel: mt('#5b5e60', 0.42, 0.8, 0.65), gun: mt('#3c4038', 0.5, 0.35, 0.65), rub: mt('#17181a', 0.92, 0, 0.5),
  black: mt('#0c0d0e', 0.62, 0.2, 0), track: mt('#3e3c37', 0.55, 0.6, 0.35), wood: mt('#5b4632', 0.85, 0, 0), tarp: mt('#4d4a36', 0.95, 0, 0),
  glass: mt('#1c2a33', 0.06, 0.6), white: mt('#e9eae6', 0.5, 0), red: mt('#9e1a1f', 0.5, 0), grey: mt('#8a9095', 0.55, 0.3, 0.65),
  yel: mt('#b58a2a', 0.5, 0.2, 0), blade: mt('#262826', 0.55, 0.15, 0),
});
const EM = { lamp: mt('#6e6a5e'), red: mt('#ff2020'), green: mt('#20ff40'), shtora: mt('#5a0808'), noz: mt('#ff9a3c'), lens: mt('#0f2a33') };
function cylX(mb, m, x, y, z, r, len, seg) { cyl(mb, m, 0, T(x, y, z, 0, 0, PI / 2), r, r, len, seg || 14); }
function cylZ(mb, m, x, y, z, r, len, seg, r2) { cyl(mb, m, 0, T(x, y, z, PI / 2, 0, 0), r, r2 === undefined ? r : r2, len, seg || 14); }
function cylY(mb, m, x, y, z, r, len, seg, r2) { cyl(mb, m, 0, T(x, y, z), r2 === undefined ? r : r2, r, len, seg || 14); }
/** лента гусеницы: замкнутый путь [z, y] (середина толщины), ширина w, толщина t, по центру x; uv.x - метры по ленте (траки в шейдере) */
function trackBelt(mb, m, path, x, w, t) {
  const n = path.length, s = [0]; for (let i = 1; i <= n; i++) { const a = path[i - 1], b = path[i % n]; s.push(s[i - 1] + hyp(b[0] - a[0], b[1] - a[1])); }
  const nor = path.map((p, i) => { const a = path[(i + n - 1) % n], b = path[(i + 1) % n], dz = b[0] - a[0], dy = b[1] - a[1], l = hyp(dz, dy) || 1; return [-dy / l, dz / l]; }); // наружу: слева по ходу (обход по часовой в z-y)
  const ring = [];
  for (let i = 0; i <= n; i++) {
    const p = path[i % n], q = nor[i % n], u = s[i], o = [p[0] + q[0] * t / 2, p[1] + q[1] * t / 2], ii = [p[0] - q[0] * t / 2, p[1] - q[1] * t / 2];
    ring.push([
      mb.vtx(x - w / 2, o[1], o[0], 0, q[1], q[0], m, 0, -1, u, 0), mb.vtx(x + w / 2, o[1], o[0], 0, q[1], q[0], m, 0, -1, u, 1),
      mb.vtx(x - w / 2, ii[1], ii[0], 0, -q[1], -q[0], m, 0, -1, u, 0.3), mb.vtx(x + w / 2, ii[1], ii[0], 0, -q[1], -q[0], m, 0, -1, u, 0.7),
      mb.vtx(x - w / 2, o[1], o[0], -1, 0, 0, m, 0, -1, u, 0.5), mb.vtx(x - w / 2, ii[1], ii[0], -1, 0, 0, m, 0, -1, u, 0.5),
      mb.vtx(x + w / 2, o[1], o[0], 1, 0, 0, m, 0, -1, u, 0.5), mb.vtx(x + w / 2, ii[1], ii[0], 1, 0, 0, m, 0, -1, u, 0.5),
    ]);
  }
  for (let i = 0; i < n; i++) {
    const a = ring[i], b = ring[i + 1];
    mb.tri(a[0], b[0], b[1]); mb.tri(a[0], b[1], a[1]); // наружная
    mb.tri(a[2], b[3], b[2]); mb.tri(a[2], a[3], b[3]); // внутренняя
    mb.tri(a[4], b[5], b[4]); mb.tri(a[4], a[5], b[5]); // левый бок
    mb.tri(a[6], b[6], b[7]); mb.tri(a[6], b[7], a[7]); // правый бок
  }
}
/** путь по окружностям колёс (центр [z, y], радиус) - выпуклая оболочка обходом по часовой (вид слева: z вправо, y вверх) */
function beltPath(wheels, step) {
  // касательные между соседними колёсами по порядку обхода; дуги - по шагу
  const out = [], n = wheels.length;
  for (let i = 0; i < n; i++) {
    const A = wheels[i], B = wheels[(i + 1) % n], C = wheels[(i + n - 1) % n];
    const tin = tang(C, A), tout = tang(A, B);
    let a0 = Math.atan2(tin[3] - A[1], tin[2] - A[0]), a1 = Math.atan2(tout[1] - A[1], tout[0] - A[0]);
    while (a1 > a0) a1 -= PI * 2; // по часовой - угол убывает
    const k = Math.max(1, Math.ceil((a0 - a1) * A[2] / step));
    for (let j = 0; j <= k; j++) { const a = a0 + (a1 - a0) * j / k; out.push([A[0] + Math.cos(a) * A[2], A[1] + Math.sin(a) * A[2]]); }
    const L = hyp(tout[2] - tout[0], tout[3] - tout[1]), m = Math.floor(L / step);
    for (let j = 1; j < m; j++) out.push([tout[0] + (tout[2] - tout[0]) * j / m, tout[1] + (tout[3] - tout[1]) * j / m]);
  }
  return out;
}
/** внешняя касательная двух окружностей при обходе по часовой: точки [z1, y1, z2, y2] */
function tang(A, B) {
  const dz = B[0] - A[0], dy = B[1] - A[1], d = hyp(dz, dy), ux = dz / d, uy = dy / d, c = (A[2] - B[2]) / d, sn = Math.sqrt(Math.max(0, 1 - c * c));
  const nx = ux * c - uy * sn, ny = uy * c + ux * sn; // нормаль слева от направления (обход по часовой - снаружи слева)
  return [A[0] + nx * A[2], A[1] + ny * A[2], B[0] + nx * B[2], B[1] + ny * B[2]];
}

/* ================= ТАНК (как Т-90А) ================= */
// корпус: низ 0,5 м, палуба 1,45 м; гусеницы по бокам (центр ±1,37, ширина 0,58); башня - узел tur (центр погона [0, 1.45, -0.35])
export function tankGeo() {
  const m = M(), hull = new MB(), emT = new MB(), tur = new MB(), gun = new MB(), em = new MB(), mg = new MB(), mgP = new MB(), agl = new MB(), aglP = new MB(), rw = new MB(), spr = new MB(), idl = new MB();
  const O = m.olive, D = m.dark;
  // ---- корпус: профиль сбоку [y, z] - нижний лобовой лист, верхний лобовой (68°), палуба, корма
  side(hull, O, [[0.5, -2.9], [0.92, -3.42], [1.02, -3.44], [1.45, -2.15], [1.47, 3.05], [1.3, 3.42], [0.62, 3.42], [0.5, 3.1]], 2.18, 0.04);
  // надгусеничные полки: от корпуса до края, передняя часть - с загибом
  for (const sd of [-1, 1]) {
    top(hull, O, [[sd * 1.06, -3.25], [sd * 1.8, -3.25], [sd * 1.8, 3.42], [sd * 1.06, 3.42]], 0.035, 1.4, 0.008);
    side(hull, O, [[1.2, -3.55], [1.43, -3.25], [1.435, -3.18], [1.22, -3.5]], 0.74, 0.01, sd * 1.43); // передний брызговик
    // бортовые экраны с резиной снизу; первые три - с динамической защитой (толще)
    for (let k = 0; k < 7; k++) {
      const z0 = -3.1 + k * 0.92, era = k < 3, th = era ? 0.11 : 0.03;
      side(hull, era ? O : O, [[0.82, z0], [1.39, z0], [1.39, z0 + 0.89], [0.82, z0 + 0.89]], th, 0.006, sd * (1.8 + th / 2 - 0.015));
      if (era) for (let r = 0; r < 2; r++) box(hull, D, 0, sd * (1.8 + th), 0.97 + r * 0.25, z0 + 0.45, 0.01, 0.02, 0.86, 0);
      box(hull, m.rub, 0, sd * 1.81, 0.74, z0 + 0.45, 0.02, 0.16, 0.88, 0.005);
    }
    // ящики ЗИП и бак на полках
    for (const [z, l] of [[0.35, 0.9], [1.4, 0.9]]) { box(hull, m.olive2, 0, sd * 1.46, 1.56, z, 0.58, 0.3, l, 0.03); box(hull, m.steel, 0, sd * 1.46, 1.715, z, 0.5, 0.012, 0.06, 0); }
    cylZ(hull, O, sd * 1.47, 1.62, 2.75, 0.2, 1.0, 14); // бак
    // фары с решёткой на полке у лобового
    cylZ(hull, m.black, sd * 1.45, 1.6, -3.0, 0.1, 0.14, 14); cylY(hull, O, sd * 1.45, 1.47, -3.0, 0.03, 0.12, 6);
    em.geo(new THREE.CircleGeometry(0.085, 14), EM.lamp, 0, T(sd * 1.45, 1.6, -3.075, 0, PI, 0));
    for (let r = -1; r <= 1; r++) box(hull, m.steel, 0, sd * 1.45 + r * 0.06, 1.6, -3.12, 0.012, 0.26, 0.012, 0);
    // буксирные крюки и трос вдоль борта
    box(hull, m.steel, 0, sd * 0.7, 0.75, -3.46, 0.12, 0.16, 0.18, 0.03);
    const tc = new THREE.TorusGeometry(0.035, 0.018, 5, 8); for (let k = 0; k < 22; k++) hull.geo(tc, m.steel, 0, T(sd * 1.18, 1.47, -2.2 + k * 0.19, 0, PI / 2, 0)); tc.dispose();
  }
  // динамическая защита на лобовом листе: два ряда плит (ложатся по наклону 68°)
  { const a = Math.atan2(1.45 - 1.02, 3.44 - 2.15); hull.push(T(0, 1.24, -2.8, -a, 0, 0));
    for (let r = 0; r < 2; r++) for (let c = -3; c <= 3; c++) { if (r === 1 && Math.abs(c) < 1) continue; box(hull, O, 0, c * 0.3, 0.08, -0.32 + r * 0.62, 0.28, 0.11, 0.56, 0.015); }
    box(hull, D, 0, 0, 0.13, 0.31, 0.5, 0.04, 0.5, 0.01); hull.pop(); }
  cylY(hull, O, 0, 1.47, -2.0, 0.27, 0.06, 18, 0.29); for (let k = 0; k < 3; k++) box(hull, m.black, 0, -0.18 + k * 0.18, 1.53, -2.28, 0.13, 0.06, 0.07, 0.01); // люк мехвода и приборы
  // моторное отделение: решётки, крышки
  top(hull, D, [[-0.95, 1.5], [0.95, 1.5], [0.95, 3.25], [-0.95, 3.25]], 0.03, 1.47, 0.005);
  for (let k = 0; k < 15; k++) box(hull, m.black, 0, 0, 1.51, 1.58 + k * 0.11, 1.8, 0.015, 0.05, 0);
  for (const sd of [-1, 1]) box(hull, O, 0, sd * 0.55, 1.49, 0.9, 0.7, 0.04, 0.9, 0.01);
  // выхлоп слева над гусеницей
  box(hull, D, 0, -1.6, 1.5, 2.5, 0.35, 0.12, 0.55, 0.02); for (let k = 0; k < 4; k++) box(hull, m.black, 0, -1.6, 1.565, 2.3 + k * 0.13, 0.3, 0.01, 0.06, 0);
  // корма: бочки, бревно самовытаскивания с цепями
  for (const sd of [-1, 1]) { cylX(hull, D, sd * 0.62, 1.72, 3.6, 0.3, 0.95, 18); for (const rg of [-0.32, 0, 0.32]) cylX(hull, D, sd * 0.62 + rg, 1.72, 3.6, 0.31, 0.03, 18); box(hull, m.steel, 0, sd * 0.62, 1.72, 3.38, 0.9, 0.06, 0.04, 0); }
  cylX(hull, m.wood, 0, 1.32, 3.66, 0.14, 3.0, 12); for (const sd of [-1, 1]) cylX(hull, m.wood, sd * 1.5, 1.32, 3.66, 0.145, 0.015, 12);
  for (const sd of [-1, 1]) { const ch = new THREE.TorusGeometry(0.04, 0.012, 4, 6); for (let k = 0; k < 6; k++) hull.geo(ch, m.steel, 0, T(sd * 1.1, 1.32 + Math.sin(k) * 0.02, 3.5 + k * 0.03, k * 0.7, 0, 0)); ch.dispose(); }
  // ---- ходовая: ленивец спереди, ведущее колесо сзади, 6 катков, 3 поддерживающих ролика (катки, ленивцы, звёздочки - узлы, крутятся)
  const RW_Z = [-2.42, -1.47, -0.52, 0.43, 1.38, 2.33], RW_Y = 0.44, RW_R = 0.36, IDL = [-3.12, 0.66, 0.36], SPR = [3.0, 0.72, 0.4], RR = [[-1.95, 1.06], [-0.05, 1.06], [1.85, 1.06]];
  for (const sd of [-1, 1]) {
    const wh = [[IDL[0], IDL[1], IDL[2] + 0.05]].concat(RR.map((r) => [r[0], r[1], 0.1 + 0.04])).concat([[SPR[0], SPR[1], SPR[2] + 0.05]]).concat(RW_Z.slice().reverse().map((z) => [z, RW_Y, RW_R + 0.04]));
    trackBelt(hull, m.track, beltPath(wh, 0.09), sd * 1.37, 0.58, 0.08);
    for (const r of RR) cylX(hull, D, sd * 1.37, r[0] === r[0] ? r[1] : 0, r[0], 0.1, 0.42, 12); // ролики
  }
  // каток: сдвоенный с резиной и ступицей (ось - x)
  lathe(rw, m.rub, [[0.001, -0.3], [0.29, -0.3], [0.345, -0.27], [0.36, -0.22], [0.36, -0.06], [0.345, -0.03], [0.29, -0.03], [0.29, 0.03], [0.345, 0.03], [0.36, 0.06], [0.36, 0.22], [0.345, 0.27], [0.29, 0.3], [0.001, 0.3]].map(([r, z]) => [r, z]), 0, 22);
  lathe(rw, m.olive2, [[0.001, -0.33], [0.1, -0.33], [0.12, -0.31], [0.27, -0.3], [0.29, -0.305], [0.001, -0.305]], 0, 18); lathe(rw, m.olive2, [[0.001, 0.305], [0.29, 0.305], [0.27, 0.31], [0.12, 0.33], [0.1, 0.36], [0.001, 0.36]], 0, 18);
  for (let k = 0; k < 8; k++) { const a = k / 8 * PI * 2; rw.geo(new THREE.CylinderGeometry(0.018, 0.018, 0.03, 6), m.steel, 0, T(Math.cos(a) * 0.075, Math.sin(a) * 0.075, 0.37, PI / 2, 0, 0)); }
  // повернуть ось колеса вдоль x: тела вращения выше построены вдоль z
  // ведущее колесо: венцы с зубьями
  lathe(spr, m.olive2, [[0.001, -0.25], [0.18, -0.25], [0.3, -0.2], [0.3, 0.2], [0.18, 0.28], [0.08, 0.33], [0.001, 0.33]], 0, 18);
  for (const zz of [-0.17, 0.17]) for (let k = 0; k < 13; k++) { const a = k / 13 * PI * 2; spr.geo(new THREE.BoxGeometry(0.1, 0.13, 0.07), m.olive2, 0, T(Math.cos(a) * 0.37, Math.sin(a) * 0.37, zz, 0, 0, a)); }
  lathe(spr, m.olive2, [[0.3, -0.22], [0.36, -0.2], [0.36, -0.14], [0.3, -0.12]], 0, 26); lathe(spr, m.olive2, [[0.3, 0.12], [0.36, 0.14], [0.36, 0.2], [0.3, 0.22]], 0, 26);
  lathe(idl, m.olive2, [[0.001, -0.3], [0.3, -0.3], [0.36, -0.26], [0.36, -0.04], [0.3, -0.02], [0.3, 0.02], [0.36, 0.04], [0.36, 0.26], [0.3, 0.3], [0.001, 0.32]], 0, 20);
  for (let k = 0; k < 6; k++) { const a = k / 6 * PI * 2; idl.geo(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 8), D, 0, T(Math.cos(a) * 0.18, Math.sin(a) * 0.18, 0.31, PI / 2, 0, 0)); }

  // ---- башня (центр погона - начало координат башни): сварная, клинья «Контакт-5» на лбу, «Штора», командирская башенка
  top(tur, O, [[-0.6, -1.5], [0.6, -1.5], [1.42, -1.12], [1.7, -0.25], [1.62, 0.9], [1.22, 1.52], [-1.22, 1.52], [-1.62, 0.9], [-1.7, -0.25], [-1.42, -1.12]], 0.7, 0.0, 0.08);
  top(tur, O, [[-1.15, -0.95], [1.15, -0.95], [1.4, -0.2], [1.32, 0.85], [0.95, 1.35], [-0.95, 1.35], [-1.32, 0.85], [-1.4, -0.2]], 0.12, 0.68, 0.04); // крыша выше к корме
  box(tur, O, 0, 0, 0.18, 0.15, 3.3, 0.36, 2.6, 0.06); // погонный пояс
  for (const sd of [-1, 1]) {
    // клинья: лоб башни слева и справа от пушки
    tur.push(T(sd * 1.02, 0, -1.48, 0, -sd * 0.33, 0));
    side(tur, O, [[0.04, -0.62], [0.46, -0.62], [0.7, -0.05], [0.7, 0.18], [0.04, 0.18]], 1.02, 0.03);
    for (let k = 0; k < 4; k++) box(tur, D, 0, -0.38 + k * 0.25, 0.61, -0.18, 0.012, 0.012, 0.6, 0, 0.42, 0, 0);
    tur.pop();
    // «Штора»: коробки с красными окнами у маски
    box(tur, D, 0, sd * 0.62, 0.66, -1.62, 0.36, 0.3, 0.34, 0.03);
    emT.geo(new THREE.CircleGeometry(0.1, 16), EM.shtora, 0, T(sd * 0.62, 0.66, -1.795, 0, PI, 0));
    // дымовые гранатомёты по 6
    for (let k = 0; k < 6; k++) { cyl(tur, D, 0, T(sd * (1.62 - Math.floor(k / 2) * 0.03), 0.42 + (k % 2) * 0.11, -0.7 + Math.floor(k / 2) * 0.2, -1.1, sd * 0.25, 0), 0.045, 0.05, 0.3, 10); }
    box(tur, D, 0, sd * 1.6, 0.45, -0.5, 0.1, 0.3, 0.7, 0.02);
  }
  // маска пушки и резиновый чехол
  box(tur, O, 0, 0, 0.42, -1.55, 0.78, 0.5, 0.3, 0.06); cylZ(tur, m.tarp, 0, 0.42, -1.78, 0.2, 0.22, 16, 0.14);
  box(tur, m.black, 0, 0.3, 0.4, -1.72, 0.08, 0.08, 0.06, 0.01); // спаренный пулемёт
  // прицел наводчика (справа спереди), прибор слева, командирская башенка справа, люк наводчика слева
  box(tur, O, 0, 0.55, 0.88, -0.72, 0.42, 0.32, 0.46, 0.04); box(tur, m.black, 0, 0.55, 0.88, -0.96, 0.3, 0.18, 0.02, 0.01);
  emT.geo(new THREE.PlaneGeometry(0.26, 0.14), EM.lens, 0, T(0.55, 0.88, -0.975, 0, PI, 0));
  box(tur, O, 0, -0.62, 0.84, -0.78, 0.3, 0.24, 0.32, 0.03);
  cylY(tur, O, 0.6, 0.8, 0.15, 0.36, 0.18, 20, 0.4); cylY(tur, D, 0.6, 0.9, 0.15, 0.3, 0.06, 20, 0.33);
  for (let k = 0; k < 5; k++) { const a = k / 5 * PI * 2; box(tur, m.black, 0, 0.6 + Math.sin(a) * 0.33, 0.86, 0.15 + Math.cos(a) * 0.33, 0.09, 0.07, 0.06, 0.01, 0, a, 0); }
  cylY(tur, O, -0.55, 0.76, 0.3, 0.32, 0.1, 18, 0.34);
  // корма башни: корзина с брезентом, ящик, мачта ветра, антенны, шноркель
  top(tur, D, [[-1.2, 1.45], [1.2, 1.45], [1.15, 2.0], [-1.15, 2.0]], 0.04, 0.25, 0.01);
  for (const x of [-1.15, -0.6, 0, 0.6, 1.15]) box(tur, D, 0, x, 0.5, 1.98, 0.03, 0.5, 0.03, 0);
  box(tur, D, 0, 0, 0.73, 1.98, 2.3, 0.03, 0.03, 0); for (const sd of [-1, 1]) box(tur, D, 0, sd * 1.17, 0.5, 1.72, 0.03, 0.5, 0.55, 0);
  cylX(tur, m.tarp, -0.35, 0.48, 1.72, 0.2, 1.4, 12); box(tur, m.tarp, 0, 0.62, 0.45, 1.72, 0.7, 0.36, 0.48, 0.08);
  cylY(tur, D, 0, 1.0, 1.3, 0.025, 0.7, 6); box(tur, D, 0, 0, 1.37, 1.3, 0.2, 0.04, 0.04, 0);
  for (const x of [-0.95, 0.95]) cyl(tur, m.black, 0, T(x, 1.75, 1.25), 0.006, 0.014, 2.3, 5);
  cylZ(tur, D, -1.45, 0.78, 0.6, 0.11, 1.6, 12);
  // ---- пушка 2А46: от цапфы вперёд; теплозащитный кожух кольцами, эжектор, датчик у дульного среза
  box(gun, O, 0, 0, 0, -0.05, 0.5, 0.42, 0.55, 0.05);
  lathe(gun, m.gun, [[0.001, 0.1], [0.115, 0.1], [0.115, -0.4], [0.1, -0.42], [0.1, -1.6], [0.165, -1.65], [0.165, -2.35], [0.1, -2.42], [0.098, -4.95], [0.12, -5.0], [0.12, -5.18], [0.065, -5.2], [0.065, -5.21], [0.001, -5.21]].map(([r, z]) => [r, z]).reverse().map(([r, z]) => [r, z]), 0, 18);
  for (let k = 0; k < 6; k++) { const z0 = -0.5 - k * 0.62; if (z0 < -1.55 && z0 > -2.45) continue; cylZ(gun, O, 0, 0, z0 - 0.28, 0.122, 0.5, 16); cylZ(gun, D, 0, 0, z0 - 0.555, 0.128, 0.05, 16); }
  for (let k = 0; k < 4; k++) { const z0 = -2.5 - k * 0.62; cylZ(gun, O, 0, 0, z0 - 0.28, 0.118, 0.5, 16); cylZ(gun, D, 0, 0, z0 - 0.555, 0.124, 0.05, 16); }
  box(gun, D, 0, 0, 0.16, -5.02, 0.06, 0.07, 0.08, 0.01);
  gun.geo(new THREE.CircleGeometry(0.06, 14), m.black, 0, T(0, 0, -5.212, 0, PI, 0));
  // ---- турель стрелка: «Корд» на командирской башенке (mg - поворот, mgP - наклон; дуло - -z)
  cylY(mg, D, 0, 0.05, 0, 0.08, 0.1, 10); box(mg, D, 0, 0, 0.2, 0, 0.06, 0.24, 0.06, 0.01);
  box(mgP, O, 0, 0, 0.06, -0.32, 0.5, 0.36, 0.03, 0.01); // щиток
  box(mgP, m.gun, 0, 0, 0, -0.1, 0.13, 0.14, 0.62, 0.015); cylZ(mgP, m.gun, 0, 0.0, -0.95, 0.024, 1.1, 8); cylZ(mgP, m.gun, 0, 0, -1.48, 0.04, 0.12, 10);
  box(mgP, O, 0, 0.13, -0.05, -0.05, 0.12, 0.18, 0.3, 0.01); box(mgP, m.steel, 0, -0.04, 0.0, 0.25, 0.03, 0.03, 0.14, 0);
  // ---- турель АГС-30 слева сзади башни (agl - поворот, aglP - наклон)
  cylY(agl, D, 0, 0.12, 0, 0.05, 0.25, 8);
  box(aglP, m.gun, 0, 0, 0.04, -0.12, 0.22, 0.2, 0.55, 0.02); cylZ(aglP, m.gun, 0, 0.06, -0.6, 0.035, 0.55, 10); cylZ(aglP, m.gun, 0, 0.06, -0.9, 0.048, 0.1, 10);
  cylX(aglP, O, -0.2, 0.0, -0.05, 0.14, 0.12, 14); box(aglP, m.steel, 0, 0.02, 0.13, 0.12, 0.03, 0.03, 0.2, 0);

  return {
    parts: [['body', hull, 'paint'], ['body', em, 'em'], ['tur', tur, 'paint'], ['tur', emT, 'em'], ['gun', gun, 'paint'], ['m1y', mg, 'paint'], ['m1p', mgP, 'paint'], ['m2y', agl, 'paint'], ['m2p', aglP, 'paint']],
    nodes: { tur: ['body', [0, 1.45, -0.35]], gun: ['tur', [0, 0.42, -1.6]], m1y: ['tur', [0.6, 0.99, 0.15]], m1p: ['m1y', [0, 0.34, 0]], m2y: ['tur', [-0.95, 0.62, 1.1]], m2p: ['m2y', [0, 0.28, 0]] },
    wheels: [
      { geo: rw, at: [].concat(...[-1, 1].map((sd) => RW_Z.map((z) => [sd * 1.37, RW_Y, z]))), r: RW_R },
      { geo: spr, at: [[-1.37, SPR[1], SPR[0]], [1.37, SPR[1], SPR[0]]], r: SPR[2] },
      { geo: idl, at: [[-1.37, IDL[1], IDL[0]], [1.37, IDL[1], IDL[0]]], r: IDL[2] },
    ],
    muzzle: [0, 0, -5.3], mg: [0.3, -0.02, -0.15], mounts: { 1: [0, 0, -1.55], 2: [0, 0.06, -0.97] },
    L: 7.6, W: 3.7, H: 2.6, seat: [0, 2.2, 0], exhaust: [[-1.6, 1.6, 2.5]], panel: 0, mud: 1.1,
  };
}

/** полоса-рамка вокруг сечения (переплёт фонаря): тонкое кольцо по сечению [z, cy, rx, ry, p] */
function frameRing(mb, m, s, w, d) { const o = d || 0.02; loft(mb, m, [[s[0] - w / 2, s[1], s[2] + o, s[3] + o, s[4]], [s[0] + w / 2, s[1], s[2] + o, s[3] + o, s[4]]], 20, false, false); }

/* ================= ВЕРТОЛЁТ (как Ми-24В) ================= */
export function heliGeo() {
  const m = M(), body = new MB(), glass = new MB(), rotor = new MB(), tail = new MB(), em = new MB(), nose = new MB(), noseP = new MB(), dgL = new MB(), dgLP = new MB(), dgR = new MB(), dgRP = new MB();
  const O = m.heli, D = m.dark;
  // фюзеляж: нос с кабиной оператора, ступенька, кабина лётчика, грузовая кабина (плоские борта), хвостовая балка
  loft(body, O, [
    [-8.35, 1.2, 0.05, 0.05, 2], [-8.2, 1.18, 0.3, 0.32, 2.2], [-7.8, 1.17, 0.58, 0.55, 2.4], [-7.0, 1.2, 0.76, 0.72, 2.8], [-6.2, 1.28, 0.84, 0.86, 3.2],
    [-5.4, 1.42, 0.92, 1.05, 3.6], [-4.4, 1.6, 1.02, 1.25, 4.2], [-3.2, 1.72, 1.1, 1.38, 4.8], [-1.0, 1.76, 1.13, 1.42, 5], [1.4, 1.78, 1.12, 1.38, 5],
    [2.6, 1.92, 1.0, 1.18, 4], [3.5, 2.18, 0.72, 0.82, 3.2], [4.6, 2.45, 0.44, 0.52, 2.6], [7.5, 2.76, 0.3, 0.34, 2.4], [9.6, 2.96, 0.22, 0.26, 2.3], [9.95, 2.98, 0.1, 0.12, 2],
  ], 28, true, true);
  // гаргрот: капот двигателей и редуктора
  loft(body, O, [[-4.0, 3.0, 0.15, 0.12, 2], [-3.6, 3.12, 0.62, 0.22, 3], [-2.0, 3.2, 0.82, 0.26, 3.4], [1.0, 3.2, 0.82, 0.26, 3.4], [2.6, 3.0, 0.62, 0.2, 3], [3.6, 2.7, 0.3, 0.1, 2.4]], 20, true, true);
  for (const sd of [-1, 1]) {
    loft(body, O, [[-3.75, 3.22, 0.1, 0.1, 2, sd * 0.62], [-3.5, 3.3, 0.4, 0.4, 2.2, sd * 0.66], [-2.0, 3.36, 0.48, 0.48, 2.4, sd * 0.7], [0.6, 3.33, 0.47, 0.47, 2.4, sd * 0.68], [1.4, 3.22, 0.4, 0.4, 2.2, sd * 0.64], [1.8, 3.14, 0.34, 0.34, 2, sd * 0.6]], 18, false, true);
    lathe(body, D, [[0.001, -3.95], [0.16, -3.9], [0.3, -3.75], [0.36, -3.6], [0.001, -3.58]], 3.3, 16, sd * 0.66); // пылезащитный купол заборника
    // выхлоп ЭВУ: коробка, отведённая вбок-назад
    side(body, D, [[3.05, 1.2], [3.42, 1.25], [3.38, 2.55], [3.0, 2.6]], 0.42, 0.04, sd * 1.05);
    box(body, m.black, 0, sd * 1.27, 3.2, 2.55, 0.02, 0.3, 0.35, 0);
  }
  box(body, D, 0, 0, 3.45, -0.8, 0.5, 0.3, 1.3, 0.1); cylY(body, D, 0, 3.6, -0.8, 0.22, 0.4, 14, 0.26); // редуктор и вал
  // кабины: стёкла и переплёты
  const cg = [[-7.9, 1.78, 0.05, 0.05, 2], [-7.65, 1.86, 0.42, 0.33, 2.2], [-7.05, 1.95, 0.6, 0.5, 2.5], [-6.25, 2.02, 0.62, 0.55, 2.6], [-5.72, 1.98, 0.56, 0.45, 2.4], [-5.5, 1.92, 0.3, 0.2, 2]];
  const cp = [[-5.62, 2.44, 0.05, 0.05, 2], [-5.32, 2.55, 0.48, 0.35, 2.2], [-4.62, 2.68, 0.66, 0.52, 2.6], [-3.82, 2.72, 0.66, 0.5, 2.6], [-3.42, 2.64, 0.5, 0.3, 2.2], [-3.22, 2.56, 0.2, 0.1, 2]];
  loft(glass, m.glass, cg, 18, true, true); loft(glass, m.glass, cp, 18, true, true);
  for (const s of [cg[2], cg[3], cp[1], cp[2], cp[3]]) frameRing(body, D, s, 0.05, 0.015);
  for (const c of [cg, cp]) for (const sx of [-1, 0, 1]) { const s0 = c[1], s1 = c[4]; box(body, D, 0, sx * s0[2] * 0.45, (s0[1] + s1[1]) / 2 + s0[3] * (sx ? 0.75 : 0.98), (s0[0] + s1[0]) / 2, 0.04, 0.04, Math.abs(s1[0] - s0[0]) + 0.1, 0.01); }
  // окна десантной кабины, створки дверей (швы)
  for (const sd of [-1, 1]) {
    for (let k = 0; k < 3; k++) box(glass, m.glass, 0, sd * 1.13, 1.95, -1.9 + k * 0.85, 0.04, 0.42, 0.5, 0.06);
    for (let k = 0; k < 3; k++) box(body, D, 0, sd * 1.135, 1.95, -1.9 + k * 0.85, 0.03, 0.5, 0.58, 0.06);
    box(body, D, 0, sd * 1.14, 1.75, -1.0, 0.01, 0.02, 1.4, 0); box(body, D, 0, sd * 1.14, 1.75, -1.7, 0.01, 1.2, 0.02, 0); box(body, D, 0, sd * 1.14, 1.75, -0.3, 0.01, 1.2, 0.02, 0);
  }
  // крылья с обратным V, 2 пилона, на законцовках - направляющие ПТУР; блоки НАР Б8В20
  for (const sd of [-1, 1]) {
    wing(body, O, [sd * 1.05, -0.85, 1.95, 0.2], [sd * 3.35, -0.45, 1.35, 0.11], 1.65, -0.58, 0.2);
    for (const k of [0, 1]) {
      const x = sd * (1.85 + k * 0.95), y = 1.65 - 0.58 * (Math.abs(x) - 1.05) / 2.3;
      box(body, D, 0, x, y - 0.2, -0.15, 0.1, 0.32, 0.85, 0.02);
      lathe(body, m.grey, [[0.001, -1.05], [0.12, -1.0], [0.26, -0.82], [0.28, -0.6], [0.28, 0.75], [0.24, 0.95], [0.001, 0.98]], y - 0.58, 16, x);
      for (let r = 0; r < 7; r++) { const a = r / 7 * PI * 2, rr = r ? 0.17 : 0; body.geo(new THREE.CircleGeometry(0.035, 8), m.black, 0, T(x + Math.cos(a) * rr, y - 0.58 + Math.sin(a) * rr, -1.06, 0, PI, 0)); }
    }
    side(body, D, [[0.75, -1.2], [1.3, -1.2], [1.3, 0.6], [0.75, 0.6]], 0.08, 0.01, sd * 3.38);
    for (const yy of [0.88, 1.12]) cylZ(body, m.grey, sd * 3.48, yy, -0.25, 0.075, 1.55, 10);
  }
  // хвост: киль, стабилизатор, звёзды
  side(body, O, [[2.7, 8.9], [5.4, 10.7], [5.4, 11.35], [4.4, 11.05], [2.75, 10.0]], 0.22, 0.03, 0);
  for (const sd of [-1, 1]) wing(body, O, [sd * 0.2, 8.05, 1.25, 0.1], [sd * 1.95, 8.55, 0.78, 0.06], 2.82, 0, 0.1);
  for (const sd of [-1, 1]) star(body, 0, 0, 0, 0.42, T(sd * 0.345, 2.75, 7.0, 0, sd * PI / 2, 0));
  // нос: «Радуга» слева, штанга ДУАС справа
  body.push(T(0, 0, -7.45)); lathe(body, D, [[0.001, -0.35], [0.12, -0.3], [0.16, 0.1], [0.14, 0.3], [0.001, 0.32]], 0.95, 12, -0.5); body.pop(); body.geo(new THREE.CircleGeometry(0.1, 12), m.glass, 0, T(-0.5, 0.95, -7.81, 0, PI, 0));
  cyl(body, m.steel, 0, T(0.42, 1.3, -8.6, PI / 2, 0, 0), 0.02, 0.04, 2.2, 6); cyl(body, m.steel, 0, T(0.42, 1.3, -9.75, PI / 2, 0, 0), 0.008, 0.02, 0.4, 6);
  // шасси: основные под крылом, носовая двойная
  for (const sd of [-1, 1]) { cylX(body, m.rub, sd * 1.55, 0.36, -0.35, 0.36, 0.26, 18); cylX(body, D, sd * 1.55, 0.36, -0.35, 0.2, 0.28, 12); box(body, D, 0, sd * 1.35, 0.95, -0.35, 0.1, 1.1, 0.12, 0.02, 0, 0, sd * 0.35); box(body, D, 0, sd * 1.25, 0.8, -0.8, 0.08, 0.08, 1.0, 0.02, 0.5, 0, 0); }
  for (const sd of [-1, 1]) { cylX(body, m.rub, sd * 0.2, 0.3, -6.0, 0.3, 0.17, 16); cylX(body, D, sd * 0.2, 0.3, -6.0, 0.16, 0.19, 10); }
  box(body, D, 0, 0, 0.72, -6.0, 0.1, 0.85, 0.12, 0.02);
  // антенны, огни
  for (const [x, y, z, h] of [[0, 3.5, 2.2, 0.5], [0, 0.2, -2.5, 0.4], [0.3, 3.4, 4.0, 0.35]]) cyl(body, m.black, 0, T(x, y, z, 0, 0, 0), 0.008, 0.02, h, 5);
  em.geo(new THREE.SphereGeometry(0.06, 8, 6), EM.red, 0, T(-3.45, 1.15, -0.45)); em.geo(new THREE.SphereGeometry(0.06, 8, 6), EM.green, 0, T(3.45, 1.15, -0.45));
  em.geo(new THREE.SphereGeometry(0.08, 8, 6), EM.red, 0, T(0, 3.7, 1.0)); em.geo(new THREE.SphereGeometry(0.05, 8, 6), mt('#ffffff'), 0, T(0, 3.0, 9.95));
  // турель УСПУ-24 под носом (оператор): nose - поворот, noseP - наклон; 4 ствола ЯкБ-12,7
  lathe(nose, D, [[0.001, -0.3], [0.28, -0.25], [0.32, 0.05], [0.26, 0.28], [0.001, 0.3]], 0, 16);
  sphM(noseP, D, 0, 0, 0, 0.24); for (let k = 0; k < 4; k++) { const a = k / 4 * PI * 2 + PI / 4; cylZ(noseP, m.gun, Math.cos(a) * 0.05, Math.sin(a) * 0.05, -0.7, 0.02, 1.0, 6); }
  cylZ(noseP, m.gun, 0, 0, -0.35, 0.09, 0.3, 12); cylZ(noseP, m.gun, 0, 0, -1.15, 0.085, 0.08, 12);
  // бортовые пулемёты ПКТ в окнах десантной кабины (dgL/dgR - поворот, *P - наклон)
  for (const [y0, p0] of [[dgL, dgLP], [dgR, dgRP]]) {
    cylY(y0, D, 0, 0.1, 0, 0.03, 0.2, 6);
    box(p0, m.gun, 0, 0, 0, 0.05, 0.08, 0.1, 0.5, 0.01); cylZ(p0, m.gun, 0, 0.01, -0.5, 0.016, 0.6, 6); cylZ(p0, m.gun, 0, 0.01, -0.82, 0.024, 0.06, 8);
    box(p0, m.gun, 0, 0.07, -0.03, 0.0, 0.06, 0.12, 0.16, 0.01); box(p0, m.steel, 0, 0, -0.06, 0.32, 0.04, 0.1, 0.12, 0.01);
  }
  // несущий винт: втулка + 5 лопастей с законцовками
  cylY(rotor, D, 0, -0.05, 0, 0.36, 0.3, 16, 0.4); sphM(rotor, D, 0, 0.1, 0, 0.3); cylY(rotor, D, 0, -0.45, 0, 0.18, 0.6, 12, 0.22);
  for (let k = 0; k < 5; k++) {
    const a = k / 5 * PI * 2; rotor.push(T(0, 0, 0, 0, a, 0));
    side(rotor, m.blade, [[-0.035, 0.29], [0.045, 0.29], [0.035, -0.29], [-0.025, -0.29]], 8.2, 0, 4.85);
    box(rotor, m.yel, 0, 8.85, 0.005, 0, 0.3, 0.075, 0.58, 0.01);
    box(rotor, D, 0, 0.55, 0, 0, 0.6, 0.12, 0.22, 0.03); cylX(rotor, D, 0.62, 0.14, 0.18, 0.05, 0.5, 8);
    rotor.pop();
  }
  // рулевой винт (вращается вокруг x), слева на киле
  cylX(tail, D, 0, 0, 0, 0.13, 0.28, 12);
  for (let k = 0; k < 3; k++) { tail.push(T(0, 0, 0, k / 3 * PI * 2, 0, 0)); side(tail, m.blade, [[0.05, -0.12], [1.75, -0.1], [1.75, 0.1], [0.05, 0.12]], 0.05, 0.005, -0.08); box(tail, m.yel, 0, -0.08, 1.65, 0, 0.06, 0.16, 0.22, 0.005); tail.pop(); }
  return {
    parts: [['body', body, 'paint'], ['body', em, 'em'], ['body', glass, 'glass'], ['rot', rotor, 'paint'], ['tail', tail, 'paint'], ['m1y', nose, 'paint'], ['m1p', noseP, 'paint'], ['m2y', dgL, 'paint'], ['m2p', dgLP, 'paint'], ['m3y', dgR, 'paint'], ['m3p', dgRP, 'paint']],
    nodes: { rot: ['body', [0, 3.85, -0.8]], tail: ['body', [-0.36, 4.62, 10.62]], m1y: ['body', [0, 0.72, -7.45]], m1p: ['m1y', [0, -0.12, 0]],
      m2y: ['body', [-1.16, 1.62, -1.05]], m2p: ['m2y', [0, 0.22, 0]], m3y: ['body', [1.16, 1.62, -1.05]], m3p: ['m3y', [0, 0.22, 0]] },
    rest: { m2y: [0, PI / 2, 0], m3y: [0, -PI / 2, 0] },
    gunAt: [0, 0.6, -8.6], pods: [[-1.85, 1.07, -1.2], [1.85, 1.07, -1.2], [-2.8, 0.85, -1.2], [2.8, 0.85, -1.2]], mounts: { 1: [0, 0, -1.2], 2: [0, 0.01, -0.86], 3: [0, 0.01, -0.86] },
    L: 18, W: 7, H: 4.2, R: 8.9, seat: [0, 2.6, -4.4], panel: 1, mud: 0.6,
  };
}
function sphM(mb, m, x, y, z, r) { mb.geo(new THREE.SphereGeometry(r, 14, 10), m, 0, T(x, y, z)); }

/* ================= ШТУРМОВИК (как Су-25УБ, двухместный) ================= */
export function planeGeo() {
  const m = M(), body = new MB(), glass = new MB(), em = new MB();
  const O = m.plane, D = m.dark;
  loft(body, O, [
    [-8.6, 2.0, 0.02, 0.02, 2], [-8.4, 2.0, 0.17, 0.17, 2], [-7.6, 2.02, 0.36, 0.38, 2.2], [-6.6, 2.06, 0.52, 0.56, 2.4], [-5.6, 2.1, 0.62, 0.68, 2.6],
    [-4.4, 2.16, 0.68, 0.8, 2.8], [-3.0, 2.2, 0.72, 0.86, 3], [0.0, 2.22, 0.74, 0.86, 3], [3.0, 2.3, 0.62, 0.74, 2.8], [5.5, 2.48, 0.4, 0.5, 2.4], [7.6, 2.62, 0.24, 0.28, 2.2], [7.95, 2.64, 0.09, 0.09, 2],
  ], 26, true, true);
  body.geo(new THREE.CircleGeometry(0.15, 12), m.glass, 0, T(0, 2.0, -8.42, 0, PI, 0)); // окно лазерного дальномера
  // гаргрот за кабиной
  loft(body, O, [[-2.6, 2.78, 0.1, 0.1, 2], [-2.2, 2.85, 0.36, 0.28, 2.4], [1.0, 2.8, 0.3, 0.22, 2.4], [4.0, 2.7, 0.15, 0.12, 2]], 16, true, true);
  // гондолы двигателей с заборниками
  for (const sd of [-1, 1]) {
    loft(body, O, [[-2.45, 2.08, 0.3, 0.34, 2.6, sd * 0.98], [-2.15, 2.08, 0.5, 0.58, 2.8, sd * 1.02], [-0.5, 2.08, 0.58, 0.62, 3, sd * 1.06], [3.5, 2.1, 0.55, 0.58, 2.8, sd * 1.03], [5.4, 2.14, 0.42, 0.45, 2.4, sd * 0.96], [5.7, 2.14, 0.38, 0.4, 2, sd * 0.94]], 20, false, false);
    lathe(body, m.black, [[0.001, -2.3], [0.4, -2.38], [0.44, -2.42]], 2.08, 16, sd * 1.0);
    const g = new THREE.CylinderGeometry(0.36, 0.41, 0.55, 16, 1, true); body.geo(g, m.steel, 0, T(sd * 0.94, 2.14, 5.92, PI / 2, 0, 0)); g.dispose();
    em.geo(new THREE.CircleGeometry(0.3, 14), EM.noz, 0, T(sd * 0.94, 2.14, 6.1));
  }
  // фонарь: две кабины ступенькой (задняя выше), переплёты
  const c1 = [[-5.55, 2.58, 0.05, 0.05, 2], [-5.25, 2.7, 0.36, 0.3, 2.2], [-4.6, 2.84, 0.48, 0.42, 2.4], [-4.0, 2.86, 0.48, 0.42, 2.4]];
  const c2 = [[-4.0, 2.9, 0.47, 0.5, 2.4], [-3.3, 3.05, 0.48, 0.5, 2.4], [-2.65, 3.0, 0.42, 0.38, 2.2], [-2.25, 2.88, 0.15, 0.1, 2]];
  loft(glass, m.glass, c1, 18, true, false); loft(glass, m.glass, c2, 18, false, true);
  for (const s of [c1[1], c1[3], c2[1], c2[2]]) frameRing(body, D, s, 0.06, 0.015);
  box(body, D, 0, 0, 3.32, -3.6, 0.05, 0.05, 2.4, 0.01);
  // крыло: высокоплан, на законцовках - контейнеры тормозных щитков; 4 пилона на крыло
  for (const sd of [-1, 1]) {
    wing(body, O, [sd * 0.62, -1.5, 3.7, 0.34], [sd * 7.2, 0.25, 1.5, 0.14], 2.38, -0.28, 0.34);
    lathe(body, O, [[0.001, -1.1], [0.1, -0.95], [0.16, -0.6], [0.16, 0.6], [0.06, 0.95], [0.001, 1.0]], 2.12, 12, sd * 7.25);
    box(body, D, 0, sd * 7.25, 2.12, 0.55, 0.02, 0.3, 0.7, 0);
    for (const k of [0, 1, 2, 3]) {
      const x = sd * (1.9 + k * 1.25), y = 2.38 - 0.28 * (Math.abs(x) - 0.62) / 6.6, zc = -0.7 + k * 0.32;
      box(body, D, 0, x, y - 0.24, zc, 0.08, 0.3, 1.1, 0.02);
      if (k < 2) { lathe(body, m.grey, [[0.001, -1.25], [0.14, -1.15], [0.25, -0.9], [0.26, 0.85], [0.2, 1.1], [0.001, 1.12]], y - 0.62, 16, x); for (let r = 0; r < 7; r++) { const a = r / 7 * PI * 2, rr = r ? 0.17 : 0; body.geo(new THREE.CircleGeometry(0.035, 6), m.black, 0, T(x + Math.cos(a) * rr, y - 0.62 + Math.sin(a) * rr, zc - 1.26, 0, PI, 0)); } }
      else if (k === 2) { lathe(body, D, [[0.001, -1.05], [0.16, -0.85], [0.21, -0.3], [0.2, 0.45], [0.12, 0.85], [0.001, 0.9]], y - 0.6, 14, x); for (let f = 0; f < 4; f++) { const a = f * PI / 2 + PI / 4; body.geo(new THREE.BoxGeometry(0.01, 0.22, 0.25), D, 0, T(x + Math.cos(a) * 0.2, y - 0.6 + Math.sin(a) * 0.2, zc + 0.75, 0, 0, a)); } }
      else { lathe(body, m.white, [[0.001, -1.1], [0.06, -0.95], [0.065, 0.8], [0.001, 0.82]], y - 0.42, 10, x); for (let f = 0; f < 4; f++) { const a = f * PI / 2; body.geo(new THREE.BoxGeometry(0.01, 0.16, 0.2), m.white, 0, T(x + Math.cos(a) * 0.08, y - 0.42 + Math.sin(a) * 0.08, zc + 0.6, 0, 0, a)); } }
    }
    wing(body, O, [sd * 0.3, 5.55, 1.95, 0.1], [sd * 2.85, 6.4, 1.0, 0.06], 2.58, 0.28, 0.1);
  }
  side(body, O, [[2.62, 4.7], [5.25, 6.55], [5.25, 7.5], [4.3, 7.4], [2.62, 7.75]], 0.18, 0.03, 0);
  box(body, D, 0, 0, 3.6, 7.1, 0.19, 1.7, 0.02, 0, 0, 0, 0); // руль направления - шов
  // шасси: основное на гондолах, носовое смещено влево; пушка ГШ-30-2 под носом слева
  for (const [x, z, r] of [[-1.35, 0.7, 0.4], [1.35, 0.7, 0.4], [-0.25, -5.3, 0.33]]) {
    cylX(body, m.rub, x, r, z, r, 0.26, 18); cylX(body, D, x, r, z, r * 0.55, 0.28, 12);
    box(body, D, 0, x * 0.92, r + (1.75 - r) / 2, z, 0.12, 1.75 - r, 0.12, 0.02); box(body, D, 0, x * 0.92, r + 0.6, z + 0.45, 0.07, 0.07, 0.95, 0.01, -0.9, 0, 0);
  }
  box(body, D, 0, -0.35, 1.55, -5.0, 0.32, 0.2, 1.2, 0.04); cylZ(body, m.gun, -0.38, 1.5, -5.9, 0.045, 0.9, 8); cylZ(body, m.gun, -0.3, 1.5, -5.85, 0.045, 0.8, 8);
  cyl(body, m.steel, 0, T(0.18, 2.25, -9.1, PI / 2, 0, 0), 0.012, 0.03, 1.2, 6);
  // звёзды, бортовой номер жёлтым по краю киля нет - только звёзды на киле и под крылом
  for (const sd of [-1, 1]) star(body, 0, 0, 0, 0.5, T(sd * 0.1, 4.15, 6.65, 0, sd * PI / 2, 0));
  for (const sd of [-1, 1]) star(body, 0, 0, 0, 0.62, T(sd * 5.2, 2.31, 0.6, PI / 2, 0, 0));
  em.geo(new THREE.SphereGeometry(0.06, 8, 6), EM.red, 0, T(-7.35, 2.1, 0.5)); em.geo(new THREE.SphereGeometry(0.06, 8, 6), EM.green, 0, T(7.35, 2.1, 0.5));
  em.geo(new THREE.SphereGeometry(0.06, 8, 6), mt('#ffffff'), 0, T(0, 5.3, 7.5));
  return {
    parts: [['body', body, 'paint'], ['body', em, 'em'], ['body', glass, 'glass']], nodes: {},
    gunAt: [-0.34, 1.5, -6.4], pods: [[-1.9, 1.6, -2.0], [1.9, 1.6, -2.0], [-3.15, 1.45, -1.7], [3.15, 1.45, -1.7]], bombs: [[-4.4, 1.55, -0.1], [4.4, 1.55, -0.1]], rails: [[-5.65, 1.75, -1.3], [5.65, 1.75, -1.3]],
    nozzles: [[-0.94, 2.14, 6.15], [0.94, 2.14, 6.15]], L: 16.5, W: 14.5, H: 5.3, seat: [0, 2.95, -4.6], gear: 1.75, panel: 1, mud: 0.2,
  };
}

/** нормали без нулей и NaN (ноль в шейдере после normalize даёт NaN -> чёрные квадраты через bloom) */
function fixNormals(g) {
  const n = g.attributes.normal; if (!n) return g; const a = n.array; let bad = 0;
  for (let i = 0; i < a.length; i += 3) { const l = hyp3(a[i], a[i + 1], a[i + 2]); if (!(l > 1e-4)) { a[i] = 0; a[i + 1] = 1; a[i + 2] = 0; bad++; } else if (Math.abs(l - 1) > 1e-3) { a[i] /= l; a[i + 1] /= l; a[i + 2] /= l; } }
  for (const k of Object.keys(g.attributes)) { const b = g.attributes[k].array; for (let i = 0; i < b.length; i++) if (!Number.isFinite(b[i])) b[i] = 0; }
  g.userData.badNormals = bad; return g;
}
const GEO = { tank: tankGeo, heli: heliGeo, plane: planeGeo }, GC = {};
/** описание модели (геометрии собраны один раз на вид) */
export function milGeo(kind) {
  if (GC[kind]) return GC[kind];
  const G = GEO[kind]();
  G.parts = G.parts.map(([node, mb, mat]) => [node, fixNormals(mb.build({ uv: true, color: mat !== 'glass', pbr: mat !== 'glass' })), mat]).filter((p) => p[1].attributes.position.count > 0);
  (G.wheels || []).forEach((w) => { w.geo = fixNormals(w.geo.build({ uv: true })); });
  return (GC[kind] = G);
}
/** собрать модель: root -> body -> узлы (башня, пушка, турели, винты); катки - экземплярами. MM - { paint, em, glass }; seed - зерно камуфляжа */
export function milModel(kind, MM, seed) {
  const G = milGeo(kind), root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const N = { body: body }, mats = { paint: MM.paint, em: MM.em, glass: MM.glass }, U = [];
  const node = (k) => { if (N[k]) return N[k]; const d = G.nodes[k], g = new THREE.Group(); g.position.fromArray(d[1]); if (G.rest && G.rest[k]) g.rotation.fromArray(G.rest[k]); node(d[0]).add(g); N[k] = g; return g; };
  const meshes = [], smalls = [];
  G.parts.forEach(([nk, geo, mk]) => {
    const small = mk === 'em' || /^m\d/.test(nk), ms = new THREE.Mesh(geo, mats[mk]); ms.castShadow = mk === 'paint' && !small; ms.receiveShadow = mk !== 'glass'; ms.userData.dyn = true; node(nk).add(ms); meshes.push(ms); if (small) smalls.push(ms);
    if (mk === 'paint') U.push(milMeshU(ms, { seed: seed || 0, panel: G.panel, mud: G.mud }));
  });
  const wheels = (G.wheels || []).map((w) => {
    const im = new THREE.InstancedMesh(w.geo, MM.paint, w.at.length); im.castShadow = false; im.receiveShadow = true; smalls.push(im); im.userData.dyn = true; im.frustumCulled = false;
    U.push(milMeshU(im, { seed: seed || 0, panel: G.panel, mud: G.mud })); body.add(im); return { im: im, at: w.at, r: w.r };
  });
  Object.keys(G.nodes || {}).forEach(node);
  root.userData.dyn = true;
  const o = { root: root, body: body, G: G, N: N, U: U, wheels: wheels, meshes: meshes, smalls: smalls, near: true, tur: N.tur, gun: N.gun, rot: N.rot, tail: N.tail, spin: [0, 0], trk: [0, 0] };
  milWheels(o, 0, 0);
  return o;
}
const _wm = new THREE.Matrix4(), _wq = new THREE.Quaternion(), _we = new THREE.Euler(), _wp = new THREE.Vector3(), _ws = new THREE.Vector3(1, 1, 1);
/** гусеницы и катки: dl, dr - сколько проехала левая и правая гусеница (м) */
export function milWheels(o, dl, dr) {
  if (!o.wheels.length) return;
  o.trk[0] += dl; o.trk[1] += dr; o.U.forEach((u) => { u.trk[0] = -o.trk[0]; u.trk[1] = -o.trk[1]; });
  o.wheels.forEach((w) => {
    for (let i = 0; i < w.at.length; i++) {
      const p = w.at[i], sd = p[0] < 0 ? -1 : 1, ang = -(sd < 0 ? o.trk[0] : o.trk[1]) / w.r;
      _we.set(0, sd * PI / 2, 0, 'YXZ'); _wq.setFromEuler(_we); const q2 = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), ang * sd);
      _wq.multiply(q2); _wm.compose(_wp.fromArray(p), _wq, _ws); w.im.setMatrixAt(i, _wm);
    }
    w.im.instanceMatrix.needsUpdate = true;
  });
}
/** мелкие детали (турели стрелков, огни, катки) - только вблизи: меньше вызовов отрисовки издалека */
export function milLod(o, near) { if (o.near === near) return; o.near = near; o.smalls.forEach((m) => { m.visible = near; }); }
