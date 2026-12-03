// Этап 10.3-10.4: военная техника без файлов-моделей - танк (как Т-90), вертолёт (как Ми-24 «Крокодил»), штурмовик (как Су-25 «Грач»).
// Корпуса - «лофт» по сечениям-суперэллипсам (фюзеляж, балка, гондолы, обтекатели), броня - выдавленные профили с фасками,
// катки, колёса, стволы - тела вращения. Камуфляж - пятнами по вершинам (шум по координатам), материал - кузовной (машин):
// цвет, шероховатость, металл в вершинах (у краски pbr.z = 0 - матовая, без лака). Вперёд - -z, вверх - y, вправо - +x.
// Подвижное - отдельными геометриями: башня и пушка танка, несущий и рулевой винт вертолёта.
import * as THREE from 'three';
import { MB, mt, T } from './geo.js';
import { side, top, lathe } from '../chars/guns3d.js';

const PI = Math.PI;
/* ---------- шум для камуфляжа ---------- */
function h3(x, y, z) { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); }
function vn(x, y, z) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z), fx = x - ix, fy = y - iy, fz = z - iz;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = fz * fz * (3 - 2 * fz);
  const L = (a, b, t) => a + (b - a) * t;
  return L(L(L(h3(ix, iy, iz), h3(ix + 1, iy, iz), u), L(h3(ix, iy + 1, iz), h3(ix + 1, iy + 1, iz), u), v),
    L(L(h3(ix, iy, iz + 1), h3(ix + 1, iy, iz + 1), u), L(h3(ix, iy + 1, iz + 1), h3(ix + 1, iy + 1, iz + 1), u), v), w);
}
/** перекрасить вершины MB с номера from в камуфляж из списка цветов (пятна размера sc метров) */
function camo(mb, from, cols, sc, seed) {
  const C = cols.map((h) => new THREE.Color(h)), n = C.length, P = mb.pos, col = mb.col, s = seed || 0;
  for (let i = from; i < mb.count; i++) {
    const x = P[i * 3] / sc + s, y = P[i * 3 + 1] / sc, z = P[i * 3 + 2] / sc;
    const f = vn(x, y, z) * 0.65 + vn(x * 2.3, y * 2.3, z * 2.3) * 0.35, k = Math.min(n - 1, Math.floor(f * n * 1.08));
    // только краска (у неё r в pbr > 0,55 и металл < 0,3) - стёкла, резина, сталь не трогаем
    if (mb.pbr[i * 3] < 0.55 || mb.pbr[i * 3 + 1] > 0.3) continue;
    col[i * 3] = C[k].r; col[i * 3 + 1] = C[k].g; col[i * 3 + 2] = C[k].b;
  }
}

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
      const nx = ty, ny = -tx, nl = Math.hypot(nx, ny) || 1, cxr = r[j][0] - (secs[i][5] || 0), cyr = r[j][1] - secs[i][1];
      const dr = ((Math.hypot(rn[0] - (secs[Math.min(secs.length - 1, i + 1)][5] || 0), rn[1] - secs[Math.min(secs.length - 1, i + 1)][1]) - Math.hypot(ri[0] - (secs[Math.max(0, i - 1)][5] || 0), ri[1] - secs[Math.max(0, i - 1)][1])) / dz);
      void cxr; void cyr;
      const len = Math.hypot(nx / nl, ny / nl, dr) || 1;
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
    for (let q = n0; q < n1; q++) { const k = (q - n0) * 3, l = Math.hypot(acc[k], acc[k + 1], acc[k + 2]) || 1; mb.nor[q * 3] = acc[k] / l; mb.nor[q * 3 + 1] = acc[k + 1] / l; mb.nor[q * 3 + 2] = acc[k + 2] / l; } }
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

const M = () => ({
  olive: mt('#4e5a32', 0.78, 0.08, 0), dark: mt('#2a2e2a', 0.72, 0.15), steel: mt('#4a4d4f', 0.45, 0.75, 0.15), rub: mt('#151617', 0.92, 0),
  black: mt('#0e0f10', 0.7, 0.1), track: mt('#2d2c29', 0.6, 0.55, 0.15), sand: mt('#8a7c55', 0.8, 0.05, 0), glass: mt('#1c2a33', 0.06, 0.6),
  grey: mt('#7c8287', 0.6, 0.25, 0), white: mt('#e9eae6', 0.5, 0), red: mt('#9e1a1f', 0.5, 0), brass: mt('#9a7a3a', 0.35, 0.85, 0.15),
});

/* ================= ТАНК ================= */
export function tankGeo() {
  const m = M(), hull = new MB(), tur = new MB(), gun = new MB(), em = new MB();
  // нижний корпус: профиль сбоку [y, z]
  side(hull, m.olive, [[0.42, -3.3], [1.02, -3.78], [1.22, -3.72], [1.64, -2.62], [1.66, 3.2], [1.5, 3.42], [0.55, 3.42], [0.42, 3.2]], 2.36, 0.05);
  // надгусеничные полки и бортовые экраны
  for (const sd of [-1, 1]) {
    top(hull, m.olive, [[sd * 1.16, -3.62], [sd * 1.82, -3.62], [sd * 1.82, 3.36], [sd * 1.16, 3.36]], 0.06, 1.38, 0.015);
    for (let k = 0; k < 5; k++) side(hull, m.olive, [[0.88, -3.55 + k * 1.36], [1.4, -3.55 + k * 1.36], [1.4, -2.22 + k * 1.36], [0.88, -2.22 + k * 1.36]], 0.05, 0.012, sd * 1.8);
    // ящики ЗИП на полках
    top(hull, m.olive, [[sd * 1.25, 0.2], [sd * 1.75, 0.2], [sd * 1.75, 1.8], [sd * 1.25, 1.8]], 0.32, 1.44, 0.03);
  }
  // гусеницы: обвод с катками, звенья
  for (const sd of [-1, 1]) {
    const x = sd * 1.48, out = [], inn = [];
    const loop = (ofs) => { const P = []; const cr = 0.47 - ofs, cf = 0.42 - ofs;
      for (let k = 0; k <= 10; k++) { const a = -PI / 2 + k / 10 * PI; P.push([0.47 + Math.sin(a) * cr, 3.05 + Math.cos(a) * cr]); }
      P.push([0.96 - ofs, 1.2], [1.0 - ofs, -1.4]);
      for (let k = 0; k <= 10; k++) { const a = PI / 2 + k / 10 * PI; P.push([0.62 + Math.sin(a) * cf, -3.22 + Math.cos(a) * cf]); }
      P.push([0.0 + ofs, -2.5], [0.0 + ofs, 2.6]); return P; };
    side(hull, m.track, loop(0), 0.66, 0.02, x, [loop(0.09)]);
    // звенья по низу и верху
    for (let k = 0; k < 56; k++) { const z = -2.55 + k * 0.1; hull.geo(new THREE.BoxGeometry(0.68, 0.035, 0.05), m.track, 0, T(x, 0.02, z)); }
    for (let k = 0; k < 26; k++) { const z = -1.35 + k * 0.1; hull.geo(new THREE.BoxGeometry(0.66, 0.03, 0.045), m.track, 0, T(x, 0.985 - k * 0.0015, z)); }
  }
  // (катки: отдельно повёрнутые тела вращения)
  for (const sd of [-1, 1]) for (let k = 0; k < 6; k++) {
    const g = new THREE.LatheGeometry([[0.001, -0.17], [0.34, -0.17], [0.38, -0.13], [0.38, 0.13], [0.3, 0.16], [0.12, 0.19], [0.001, 0.2]].map((p) => new THREE.Vector2(p[0], p[1])), 18);
    hull.geo(g, m.dark, 0, T(sd * 1.48, 0.42, -2.45 + k * 0.98, 0, 0, sd * PI / 2)); g.dispose();
  }
  for (const sd of [-1, 1]) {
    const sp = new THREE.LatheGeometry([[0.001, -0.18], [0.42, -0.18], [0.46, -0.1], [0.46, 0.1], [0.4, 0.18], [0.001, 0.2]].map((p) => new THREE.Vector2(p[0], p[1])), 14);
    hull.geo(sp, m.steel, 0, T(sd * 1.48, 0.62, 3.05, 0, 0, sd * PI / 2)); hull.geo(sp, m.dark, 0, T(sd * 1.48, 0.62, -3.22, 0, 0, sd * PI / 2)); sp.dispose();
    for (let k = 0; k < 3; k++) { const rr = new THREE.CylinderGeometry(0.13, 0.13, 0.3, 10); hull.geo(rr, m.dark, 0, T(sd * 1.48, 0.95, -1.4 + k * 1.3, 0, 0, PI / 2)); rr.dispose(); }
  }
  // корма: бочки, выхлоп, фары спереди
  for (const sd of [-1, 1]) {
    const b = new THREE.CylinderGeometry(0.29, 0.29, 0.95, 16); hull.geo(b, m.dark, 0, T(sd * 0.55, 1.4, 3.75, 0, 0, PI / 2)); b.dispose();
    for (const ring of [-0.3, 0.3]) { const t = new THREE.TorusGeometry(0.295, 0.018, 6, 18); hull.geo(t, m.dark, 0, T(sd * 0.55 + ring, 1.4, 3.75, 0, PI / 2, 0)); t.dispose(); }
    const hl = new THREE.CylinderGeometry(0.09, 0.08, 0.1, 12); hull.geo(hl, m.black, 0, T(sd * 0.95, 1.45, -3.3, PI / 2, 0, 0)); hl.dispose();
    const lens = new THREE.CircleGeometry(0.075, 12); em.geo(lens, mt('#fff0cf'), 0, T(sd * 0.95, 1.45, -3.36, 0, PI, 0)); lens.dispose();
  }
  top(hull, m.dark, [[-0.7, 2.6], [0.7, 2.6], [0.7, 3.3], [-0.7, 3.3]], 0.04, 1.66, 0.01); // решётка МТО
  for (let k = 0; k < 8; k++) hull.geo(new THREE.BoxGeometry(1.36, 0.02, 0.03), m.black, 0, T(0, 1.71, 2.65 + k * 0.085));
  // буксирные тросы и люк мехвода
  for (const sd of [-1, 1]) { const tc = new THREE.TorusGeometry(0.03, 0.022, 5, 8); for (let k = 0; k < 18; k++) hull.geo(tc, m.steel, 0, T(sd * 0.95, 1.7, -2.0 + k * 0.2, 0, PI / 2, 0)); tc.dispose(); }
  hull.geo(new THREE.CylinderGeometry(0.32, 0.34, 0.1, 16), m.olive, 0, T(0.55, 1.71, -2.85)); // люк мехвода
  camo(hull, 0, ['#4c5831', '#5e6a3b', '#3b3f2a', '#6b6447'], 1.6, 3);

  // ---------- башня (центр погона - начало координат башни) ----------
  top(tur, m.olive, [[-0.45, -1.45], [0.45, -1.45], [1.35, -0.95], [1.62, -0.2], [1.55, 0.9], [1.1, 1.55], [-1.1, 1.55], [-1.55, 0.9], [-1.62, -0.2], [-1.35, -0.95]], 0.72, 0.02, 0.07);
  // броня «Контакт» клиньями
  for (const sd of [-1, 1]) {
    side(tur, m.olive, [[0.06, -1.42], [0.72, -1.42], [0.82, -0.55], [0.06, -0.55]], 0.9, 0.03, sd * 0.85);
    for (let k = 0; k < 4; k++) side(tur, m.dark, [[0.74, -1.38 + k * 0.22], [0.8, -1.38 + k * 0.22], [0.8, -1.2 + k * 0.22], [0.74, -1.2 + k * 0.22]], 0.82, 0.01, sd * 0.85);
  }
  tur.geo(new THREE.CylinderGeometry(0.36, 0.4, 0.28, 16), m.olive, 0, T(0.55, 0.86, 0.3)); tur.geo(new THREE.CylinderGeometry(0.3, 0.34, 0.08, 16), m.dark, 0, T(0.55, 1.04, 0.3)); // командирская башенка
  tur.geo(new THREE.CylinderGeometry(0.33, 0.37, 0.22, 16), m.olive, 0, T(-0.5, 0.86, 0.35));
  // пулемёт на башенке
  { const g = new THREE.CylinderGeometry(0.025, 0.025, 1.4, 8); tur.geo(g, m.black, 0, T(0.55, 1.22, -0.4, PI / 2, 0, 0)); g.dispose(); tur.geo(new THREE.BoxGeometry(0.14, 0.18, 0.5), m.black, 0, T(0.55, 1.2, 0.1)); }
  // дымовые гранатомёты
  for (const sd of [-1, 1]) for (let k = 0; k < 3; k++) { const g = new THREE.CylinderGeometry(0.045, 0.045, 0.34, 8); tur.geo(g, m.dark, 0, T(sd * (1.25 + k * 0.08), 0.75, -0.7 + k * 0.18, -0.6, 0, 0)); g.dispose(); }
  // корзина, антенна, прицел
  top(tur, m.dark, [[-1.15, 1.5], [1.15, 1.5], [1.15, 2.05], [-1.15, 2.05]], 0.04, 0.35, 0.01);
  for (const sd of [-1, 1]) tur.geo(new THREE.BoxGeometry(0.04, 0.4, 0.55), m.dark, 0, T(sd * 1.15, 0.55, 1.78));
  tur.geo(new THREE.BoxGeometry(2.3, 0.04, 0.04), m.dark, 0, T(0, 0.74, 2.05));
  { const g = new THREE.CylinderGeometry(0.008, 0.012, 2.4, 5); tur.geo(g, m.black, 0, T(-0.9, 1.9, 1.2)); g.dispose(); }
  tur.geo(new THREE.BoxGeometry(0.38, 0.3, 0.42), m.dark, 0, T(-0.72, 0.85, -0.85));
  em.geo(new THREE.PlaneGeometry(0.28, 0.16), mt('#3ad6ff'), 0, T(-0.72, 0.85, -1.07, 0, PI, 0)); // стекло прицела - отблеск
  camo(tur, 0, ['#4c5831', '#5e6a3b', '#3b3f2a', '#6b6447'], 1.6, 7);

  // ---------- пушка: от цапфы вперёд (-z) ----------
  side(gun, m.olive, [[-0.22, 0.25], [0.24, 0.25], [0.28, -0.25], [-0.25, -0.25]], 0.7, 0.04);
  const barrel = [[0.001, 0.1], [0.12, 0.1], [0.12, -0.6], [0.105, -0.65], [0.105, -2.2], [0.15, -2.3], [0.15, -2.95], [0.105, -3.05], [0.095, -4.9], [0.11, -4.95], [0.11, -5.25], [0.06, -5.27], [0.001, -5.27]];
  lathe(gun, m.olive, barrel.map(([r, z]) => [r, -z]).reverse().map(([r, z]) => [r, -z]), 0, 16);
  // (дульный срез - тёмный)
  { const g = new THREE.CircleGeometry(0.07, 14); gun.geo(g, m.black, 0, T(0, 0, -5.272, 0, PI, 0)); g.dispose(); }
  camo(gun, 0, ['#4c5831', '#5e6a3b', '#3b3f2a'], 1.6, 11);

  return {
    body: hull.build(), turret: tur.build(), gun: gun.build(), em: em.build(), glass: null,
    turretAt: [0, 1.66, -0.15], gunAt: [0, 0.42, -1.3], muzzle: [0, 0, -5.3], mg: [0, 0.05, -0.9], L: 7.6, W: 3.6, H: 2.6,
    seat: [0, 2.2, 0], exhaust: [[0, 1.6, 3.4]],
  };
}

/* ================= ВЕРТОЛЁТ (как Ми-24) ================= */
export function heliGeo() {
  const m = M(), body = new MB(), glass = new MB(), rotor = new MB(), tail = new MB(), em = new MB();
  // фюзеляж: нос (-z) с кабиной стрелка, ступенька, кабина лётчика, грузовая кабина, хвостовая балка
  loft(body, m.olive, [
    [-8.3, 1.15, 0.05, 0.05, 2], [-8.1, 1.2, 0.32, 0.36, 2.3], [-7.6, 1.25, 0.62, 0.62, 2.5], [-6.8, 1.3, 0.78, 0.8, 2.8], [-6.0, 1.35, 0.86, 0.95, 3],
    [-5.2, 1.5, 0.95, 1.12, 3.4], [-4.2, 1.65, 1.05, 1.3, 3.8], [-3.0, 1.75, 1.1, 1.4, 4], [-1.0, 1.78, 1.12, 1.42, 4.2], [1.5, 1.8, 1.1, 1.38, 4.2],
    [2.8, 1.95, 0.98, 1.15, 3.6], [3.6, 2.2, 0.7, 0.8, 3], [4.6, 2.45, 0.42, 0.5, 2.6], [7.5, 2.75, 0.3, 0.34, 2.4], [9.6, 2.95, 0.22, 0.26, 2.3], [9.9, 2.98, 0.12, 0.14, 2],
  ], 24, true, true);
  // гондолы двигателей сверху
  for (const sd of [-1, 1]) {
    loft(body, m.olive, [[-3.6, 3.05, 0.12, 0.12, 2, sd * 0.62], [-3.3, 3.12, 0.42, 0.42, 2.2, sd * 0.66], [-2.0, 3.18, 0.5, 0.5, 2.4, sd * 0.68], [0.6, 3.15, 0.48, 0.48, 2.4, sd * 0.66], [1.6, 3.05, 0.38, 0.38, 2.2, sd * 0.62], [2.2, 2.95, 0.3, 0.3, 2, sd * 0.55]], 16, false, true);
    lathe(body, m.dark, [[0.36, -3.25], [0.3, -3.6], [0.001, -3.62]].map(([r, z]) => [r, -z]), 3.12, 14, sd * 0.66); // заборник (тёмный торец)
    // выхлоп вбок
    { const g = new THREE.CylinderGeometry(0.2, 0.26, 0.6, 12, 1, true); body.geo(g, m.dark, 0, T(sd * 1.05, 2.95, 1.5, 0, 0, sd * 1.2)); g.dispose(); }
  }
  // кабины: стёкла (отдельным мешем)
  loft(glass, m.glass, [[-7.85, 1.75, 0.05, 0.05, 2], [-7.6, 1.82, 0.42, 0.32, 2.2], [-7.0, 1.9, 0.6, 0.5, 2.5], [-6.2, 1.98, 0.62, 0.55, 2.6], [-5.7, 1.95, 0.56, 0.45, 2.4], [-5.5, 1.9, 0.3, 0.2, 2]], 18, true, true);
  loft(glass, m.glass, [[-5.6, 2.4, 0.05, 0.05, 2], [-5.3, 2.5, 0.48, 0.35, 2.2], [-4.6, 2.62, 0.66, 0.52, 2.6], [-3.8, 2.66, 0.66, 0.5, 2.6], [-3.4, 2.58, 0.5, 0.3, 2.2], [-3.2, 2.5, 0.2, 0.1, 2]], 18, true, true);
  // крылья с подвесками
  for (const sd of [-1, 1]) {
    wing(body, m.olive, [sd * 1.0, -0.8, 1.9, 0.18], [sd * 3.3, -0.4, 1.3, 0.1], 1.65, -0.55, 0.18);
    for (const k of [0, 1]) { const x = sd * (1.85 + k * 0.95), y = 1.65 - 0.55 * (Math.abs(x) - 1) / 2.3;
      body.geo(new THREE.BoxGeometry(0.1, 0.32, 0.8), m.dark, 0, T(x, y - 0.18, -0.15));
      lathe(body, m.dark, [[0.001, -1.0], [0.16, -0.92], [0.27, -0.7], [0.27, 0.75], [0.22, 0.95], [0.001, 0.97]], y - 0.55, 14, x); // блок НАР
      for (let r = 0; r < 6; r++) { const g = new THREE.CircleGeometry(0.035, 8); body.geo(g, m.black, 0, T(x + Math.cos(r * 1.05) * 0.14, y - 0.55 + Math.sin(r * 1.05) * 0.14, -1.0, 0, PI, 0)); g.dispose(); }
    }
    // законцовка: пусковые ПТУР
    for (const yy of [0, 1]) { const g = new THREE.CylinderGeometry(0.07, 0.07, 1.5, 10); body.geo(g, m.dark, 0, T(sd * 3.35, 1.0 - yy * 0.22, -0.4, PI / 2, 0, 0)); g.dispose(); }
  }
  // хвост: киль (справа рулевой винт), стабилизатор
  side(body, m.olive, [[2.7, 8.9], [5.3, 10.6], [5.3, 11.3], [4.3, 11.0], [2.7, 10.0]], 0.22, 0.03, 0);
  for (const sd of [-1, 1]) wing(body, m.olive, [sd * 0.2, 8.0, 1.2, 0.1], [sd * 1.9, 8.5, 0.75, 0.06], 2.8, 0, 0.1);
  // подвижная пушка в носу, колёса
  lathe(body, m.dark, [[0.001, -0.25], [0.26, -0.2], [0.27, 0.15], [0.001, 0.2]], 0.55, 14, 0); body.geo(new THREE.CylinderGeometry(0.06, 0.06, 1.0, 8), m.black, 0, T(0, 0.5, -8.3, PI / 2, 0, 0));
  for (const [x, z] of [[-1.25, -1.0], [1.25, -1.0], [0, -6.0]]) {
    const g = new THREE.CylinderGeometry(0.3, 0.3, 0.2, 14); body.geo(g, m.rub, 0, T(x, 0.3, z, 0, 0, PI / 2)); g.dispose();
    body.geo(new THREE.BoxGeometry(0.08, 0.6, 0.08), m.dark, 0, T(x * 0.85, 0.7, z));
  }
  // звёзды и бортовой номер
  for (const sd of [-1, 1]) star(body, 0, 0, 0, 0.42, T(sd * 0.34, 2.75, 7.0, 0, sd * PI / 2, 0));
  // огни
  em.geo(new THREE.SphereGeometry(0.06, 8, 6), mt('#ff2020'), 0, T(-3.35, 0.9, -0.4)); em.geo(new THREE.SphereGeometry(0.06, 8, 6), mt('#20ff40'), 0, T(3.35, 0.9, -0.4));
  em.geo(new THREE.SphereGeometry(0.07, 8, 6), mt('#ff3030'), 0, T(0, 3.5, 1.0));
  camo(body, 0, ['#4f5b35', '#6d6a48', '#3c4129', '#7a6a4a'], 2.4, 5);
  // несущий винт: втулка + 5 лопастей (вращается вокруг y)
  rotor.geo(new THREE.SphereGeometry(0.38, 14, 8, 0, PI * 2, 0, PI / 2), m.dark, 0, T(0, -0.05, 0)); rotor.geo(new THREE.CylinderGeometry(0.38, 0.32, 0.18, 14), m.dark, 0, T(0, -0.12, 0));
  rotor.geo(new THREE.CylinderGeometry(0.16, 0.2, 0.7, 12), m.dark, 0, T(0, -0.4, 0));
  for (let k = 0; k < 5; k++) {
    const a = k / 5 * PI * 2; rotor.push(T(0, 0, 0, 0, a, 0));
    side(rotor, m.dark, [[-0.03, 0.3], [0.04, 0.3], [0.03, -0.3], [-0.02, -0.3]], 8.4, 0, 4.6);
    rotor.geo(new THREE.BoxGeometry(0.3, 0.02, 0.62), m.olive, 0, T(8.6, 0.01, 0));
    rotor.pop();
  }
  // рулевой винт (вращается вокруг x), на правой стороне киля
  tail.geo(new THREE.CylinderGeometry(0.12, 0.12, 0.25, 10), m.dark, 0, T(0, 0, 0, 0, 0, PI / 2));
  for (let k = 0; k < 3; k++) { tail.push(T(0, 0, 0, k / 3 * PI * 2, 0, 0)); tail.geo(new THREE.BoxGeometry(0.06, 1.75, 0.22), m.dark, 0, T(0.1, 0.9, 0)); tail.pop(); }
  return {
    body: body.build(), glass: glass.build({ pbr: false, color: false }), rotor: rotor.build(), tail: tail.build(), em: em.build(),
    rotorAt: [0, 3.75, -0.8], tailAt: [0.35, 4.6, 10.6], gunAt: [0, 0.5, -8.6], pods: [[-1.85, 1.0, -1.2], [1.85, 1.0, -1.2], [-2.8, 0.85, -1.2], [2.8, 0.85, -1.2]],
    L: 18, W: 6.8, H: 4, R: 8.9, seat: [0, 2.6, -4.4],
  };
}

/* ================= ШТУРМОВИК (как Су-25) ================= */
export function planeGeo() {
  const m = M(), body = new MB(), glass = new MB(), em = new MB();
  loft(body, m.grey, [
    [-7.6, 1.95, 0.02, 0.02, 2], [-7.3, 1.95, 0.2, 0.2, 2], [-6.6, 1.98, 0.42, 0.42, 2.2], [-5.6, 2.02, 0.6, 0.62, 2.5], [-4.4, 2.08, 0.66, 0.72, 2.8],
    [-3.0, 2.1, 0.7, 0.8, 3], [0.0, 2.15, 0.72, 0.85, 3], [3.0, 2.25, 0.6, 0.72, 2.8], [5.5, 2.45, 0.38, 0.48, 2.4], [7.6, 2.6, 0.22, 0.26, 2.2], [7.9, 2.62, 0.08, 0.08, 2],
  ], 22, true, true);
  // гондолы двигателей по бокам фюзеляжа
  for (const sd of [-1, 1]) {
    loft(body, m.grey, [[-2.4, 2.05, 0.28, 0.32, 2.4, sd * 0.95], [-2.1, 2.05, 0.5, 0.58, 2.6, sd * 1.0], [-0.5, 2.05, 0.58, 0.62, 2.8, sd * 1.05], [3.5, 2.08, 0.55, 0.58, 2.6, sd * 1.02], [5.3, 2.12, 0.42, 0.45, 2.3, sd * 0.95], [5.6, 2.12, 0.38, 0.4, 2, sd * 0.93]], 18, false, false);
    lathe(body, m.dark, [[0.001, 0.02], [0.44, 0.0], [0.46, 0.05]].map(([r, z]) => [r, z]), 2.05, 14, sd * 0.98); // торец заборника
    // сопла
    const g = new THREE.CylinderGeometry(0.36, 0.4, 0.5, 14, 1, true); body.geo(g, m.dark, 0, T(sd * 0.93, 2.12, 5.85, PI / 2, 0, 0)); g.dispose();
    em.geo(new THREE.CircleGeometry(0.32, 14), mt('#ff9a3c'), 0, T(sd * 0.93, 2.12, 6.05));
  }
  // фонарь кабины
  loft(glass, m.glass, [[-5.3, 2.5, 0.05, 0.05, 2], [-5.0, 2.62, 0.38, 0.32, 2.2], [-4.2, 2.78, 0.5, 0.46, 2.4], [-3.2, 2.82, 0.5, 0.44, 2.4], [-2.6, 2.72, 0.38, 0.3, 2.2], [-2.3, 2.62, 0.1, 0.08, 2]], 18, true, true);
  // крыло (высокоплан), горизонтальное и вертикальное оперение
  for (const sd of [-1, 1]) {
    wing(body, m.grey, [sd * 0.6, -1.4, 3.6, 0.32], [sd * 7.2, 0.3, 1.5, 0.14], 2.35, -0.25, 0.32);
    lathe(body, m.dark, [[0.001, -1.0], [0.12, -0.8], [0.15, 0.5], [0.08, 0.8], [0.001, 0.85]], 2.1, 10, sd * 7.25); // законцовка (тормоз)
    // пилоны: блоки НАР и бомбы
    for (const k of [0, 1, 2]) {
      const x = sd * (2.2 + k * 1.5), y = 2.35 - 0.25 * (Math.abs(x) - 0.6) / 6.6, zc = -0.6 + k * 0.35;
      body.geo(new THREE.BoxGeometry(0.08, 0.3, 1.0), m.dark, 0, T(x, y - 0.25, zc));
      if (k < 2) { lathe(body, m.grey, [[0.001, -1.2], [0.16, -1.05], [0.25, -0.8], [0.25, 0.9], [0.18, 1.1], [0.001, 1.12]], y - 0.62, 14, x); for (let r = 0; r < 6; r++) body.geo(new THREE.CircleGeometry(0.035, 6), m.black, 0, T(x + Math.cos(r * 1.05) * 0.14, y - 0.62 + Math.sin(r * 1.05) * 0.14, zc - 1.2, 0, PI, 0)); }
      else lathe(body, m.dark, [[0.001, -1.0], [0.18, -0.8], [0.2, 0.4], [0.12, 0.85], [0.001, 0.9]], y - 0.6, 12, x);
    }
    wing(body, m.grey, [sd * 0.3, 5.6, 1.9, 0.1], [sd * 2.8, 6.4, 1.0, 0.06], 2.55, 0.25, 0.1);
  }
  side(body, m.grey, [[2.6, 4.8], [5.1, 6.6], [5.1, 7.5], [4.2, 7.4], [2.6, 7.7]], 0.18, 0.03, 0);
  // стойки шасси
  for (const [x, z, r] of [[-1.3, 0.6, 0.36], [1.3, 0.6, 0.36], [0, -5.4, 0.28]]) {
    const g = new THREE.CylinderGeometry(r, r, 0.24, 14); body.geo(g, m.rub, 0, T(x, r, z, 0, 0, PI / 2)); g.dispose();
    body.geo(new THREE.BoxGeometry(0.1, 1.65 - r, 0.1), m.dark, 0, T(x * 0.9, r + (1.65 - r) / 2, z));
  }
  // пушка под носом, звёзды на киле и крыльях
  body.geo(new THREE.CylinderGeometry(0.05, 0.05, 1.2, 8), m.black, 0, T(-0.3, 1.45, -5.4, PI / 2, 0, 0));
  for (const sd of [-1, 1]) star(body, 0, 0, 0, 0.5, T(sd * 0.1, 4.1, 6.6, 0, sd * PI / 2, 0));
  for (const sd of [-1, 1]) star(body, 0, 0, 0, 0.6, T(sd * 5.2, 2.32, 0.6, -PI / 2, 0, 0));
  em.geo(new THREE.SphereGeometry(0.06, 8, 6), mt('#ff2020'), 0, T(-7.3, 2.1, 0.5)); em.geo(new THREE.SphereGeometry(0.06, 8, 6), mt('#20ff40'), 0, T(7.3, 2.1, 0.5));
  camo(body, 0, ['#7f8a74', '#5e6b4f', '#8c7f60', '#6f777a'], 3.2, 9);
  return {
    body: body.build(), glass: glass.build({ pbr: false, color: false }), em: em.build(),
    gunAt: [-0.3, 1.45, -6.1], pods: [[-2.2, 1.6, -1.8], [2.2, 1.6, -1.8], [-3.7, 1.45, -1.5], [3.7, 1.45, -1.5]], nozzles: [[-0.93, 2.12, 6.1], [0.93, 2.12, 6.1]],
    L: 15.5, W: 14.5, H: 5.2, seat: [0, 2.9, -3.7], gear: 1.65,
  };
}
