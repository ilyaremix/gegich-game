// Знаковые места центра Петербурга (этап 2.5, детализация - этап 2.5б). В OpenStreetMap у них только контуры и простые
// 3D-части, а узнают их по деталям: колоннада Казанского собора, стеклянный глобус и валькирии Дома Зингера, белые колонны
// и статуи на крыше Зимнего дворца, ангел Александровской колонны, колесница Славы на арке Главного штаба, ростры
// Ростральной колонны, бирюзовый купол и минареты мечети, узорные луковицы Спаса на Крови, вечный огонь на Марсовом поле,
// памятники, фонтаны, кресты на куполах. Всё строится поверх данных карты (в тех же координатах, масштаб 1:1).
import * as THREE from 'three';
import { ornamentAtlas, ORN } from '../render/ornament.js';
import { floodPatch } from '../render/ground.js';

const LAT0 = 59.94396, LON0 = 30.34082, KX = 111320 * Math.cos(LAT0 * Math.PI / 180), KZ = 110574;
/** Широта/долгота -> координаты карты (x - восток, z - юг). */
export function ll(lat, lon) { return [(lon - LON0) * KX, -(lat - LAT0) * KZ]; }

// названия мест для надписи «где я» в гонке: из OSM (здание b, мост br, 3D-часть p, памятник m) или по координатам
const PLACES = [
  { n: 'КАЗАНСКИЙ СОБОР', b: 'Казанский собор', r: 95 }, { n: 'ДОМ ЗИНГЕРА', b: 'Дом Зингера', r: 60 },
  { n: 'СПАС НА КРОВИ', b: 'Собор Воскресения Христова на Крови', r: 70 }, { n: 'АДМИРАЛТЕЙСТВО', p: 'Главная арка адмиралтейства', r: 120 },
  { n: 'ДВОРЦОВАЯ ПЛОЩАДЬ', ll: [59.93906, 30.31583], r: 110 }, { n: 'ЗИМНИЙ ДВОРЕЦ', b: 'Зимний дворец', r: 60 },
  { n: 'ПЕТРОПАВЛОВСКАЯ КРЕПОСТЬ', b: 'Петропавловский собор', r: 160 }, { n: 'ПЛОЩАДЬ ВОССТАНИЯ', m: 'Обелиск «Городу-Герою Ленинграду»', r: 90 },
  { n: 'АНИЧКОВ МОСТ', br: 'Аничков мост', r: 50 }, { n: 'ГОСТИНЫЙ ДВОР', b: 'Большой Гостиный Двор', r: 50 },
  { n: 'МИХАЙЛОВСКИЙ ЗАМОК', b: 'Михайловский замок', r: 70 }, { n: 'МАРСОВО ПОЛЕ', ll: [59.94355, 30.33183], r: 120 },
  { n: 'ЛЕТНИЙ САД', ll: [59.94508, 30.33553], r: 110 }, { n: 'ТРОИЦКИЙ МОСТ', br: 'Троицкий мост', r: 70 },
  { n: 'ЛИТЕЙНЫЙ МОСТ', br: 'Литейный мост', r: 70 }, { n: 'ФИНЛЯНДСКИЙ ВОКЗАЛ', b: 'Финляндский вокзал', r: 90 },
  { n: 'ГОРЬКОВСКАЯ', ll: [59.95608, 30.31893], r: 80 }, { n: 'БАШНЯ ГОРОДСКОЙ ДУМЫ', p: 'Башня Городской Думы', r: 40 },
  { n: 'ЕЛИСЕЕВСКИЙ', b: 'Дом торгового товарищества «Братья Елисеевы»', r: 40 }, { n: 'ДВОРЦОВЫЙ МОСТ', br: 'Дворцовый мост', r: 60 },
  { n: 'АЛЕКСАНДРОВСКАЯ КОЛОННА', m: 'Александровская колонна', r: 30 }, { n: 'АРКА ГЛАВНОГО ШТАБА', b: 'Арка Главного штаба', r: 55 },
  { n: 'СОБОРНАЯ МЕЧЕТЬ', b: 'Соборная мечеть', r: 75 }, { n: 'РОСТРАЛЬНАЯ КОЛОННА', m: 'Ростральная колонна', r: 60 },
  { n: 'ВЕЧНЫЙ ОГОНЬ', f: 1, r: 45 },
];

function cen(P) { let x = 0, z = 0; P.forEach(function (p) { x += p[0]; z += p[1]; }); return [x / P.length, z / P.length]; }
function bb(P) { let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; P.forEach(function (p) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); }); return [x0, z0, x1, z1]; }

/** Многоугольник по одну сторону прямой (точка o, нормаль n): остаётся (p - o)·n >= 0 (Сазерленд - Ходжман). */
function clipHalf(P, ox, oz, nx, nz) {
  const out = [], sd = function (p) { return (p[0] - ox) * nx + (p[1] - oz) * nz; };
  for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length], da = sd(a), db = sd(b);
    if (da >= 0) out.push(a);
    if ((da >= 0) !== (db >= 0)) { const t = da / (da - db); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
  }
  return out;
}

/* ---------- геометрия: примитивы и фигуры (части { geo, m } склеивает K.geoMerge) ---------- */
const V = function (x, y, z) { return new THREE.Vector3(x, y, z); };
const V2 = function (x, y) { return new THREE.Vector2(x, y); };
/** Матрица: сдвиг, поворот (Эйлер XYZ), масштаб (один - на все оси). */
function M(x, y, z, rx, ry, rz, sx, sy, sz) {
  if (sx === undefined) sx = 1; if (sy === undefined) sy = sx; if (sz === undefined) sz = sx;
  return new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0)), V(sx, sy, sz));
}
const Y1 = V(0, 1, 0);
/** Цилиндр от точки a (радиус r0) до точки b (радиус r1). */
function seg(a, b, r0, r1, n) {
  const d = V(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length();
  const q = new THREE.Quaternion().setFromUnitVectors(Y1, d.multiplyScalar(1 / L));
  return { geo: new THREE.CylinderGeometry(r1 === undefined ? r0 : r1, r0, L, n || 7), m: new THREE.Matrix4().compose(V((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), q, V(1, 1, 1)) };
}
let SPH = null, BOX = null;
function sph() { return SPH || (SPH = new THREE.SphereGeometry(1, 10, 7)); }
function ubox() { return BOX || (BOX = new THREE.BoxGeometry(1, 1, 1)); }
function ball(c, r, sx, sy, sz) { return { geo: sph(), m: M(c[0], c[1], c[2], 0, 0, 0, r * (sx || 1), r * (sy || 1), r * (sz || 1)) }; }
function bx(w, h, d, x, y, z, ry, rx, rz) { return { geo: ubox(), m: M(x, y, z, rx || 0, ry || 0, rz || 0, w, h, d) }; }
function lathe(P, n) { return new THREE.LatheGeometry(P.map(function (p) { return V2(p[0], p[1]); }), n || 12); }
/** Перенести набор частей матрицей W. */
function xf(list, W) { return list.map(function (p) { return { geo: p.geo, m: new THREE.Matrix4().multiplyMatrices(W, p.m) }; }); }
/** Раскрасить геометрию по треугольникам: fn(x, y, z) -> THREE.Color (узоры луковиц, шатров, куполов). */
function paint(g, fn) {
  const n = g.index ? g.toNonIndexed() : g, P = n.attributes.position, col = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i += 3) {
    const c = fn((P.getX(i) + P.getX(i + 1) + P.getX(i + 2)) / 3, (P.getY(i) + P.getY(i + 1) + P.getY(i + 2)) / 3, (P.getZ(i) + P.getZ(i + 1) + P.getZ(i + 2)) / 3);
    for (let k = 0; k < 3; k++) { col[(i + k) * 3] = c.r; col[(i + k) * 3 + 1] = c.g; col[(i + k) * 3 + 2] = c.b; }
  }
  n.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return n;
}
const CC = {}; function cc(h) { return CC[h] || (CC[h] = new THREE.Color(h)); }

/** Крыло (в плоскости XY, вверх - y, наружу - x; mirror - левое). */
function wingGeo(mirror) {
  const s = mirror ? -1 : 1, P = [[0, 0], [0.38, 0.32], [0.7, 0.95], [0.8, 1.55], [0.64, 2.15], [0.5, 1.74], [0.42, 1.38], [0.3, 1.04], [0.18, 0.68], [0.06, 0.34]];
  return new THREE.ExtrudeGeometry(new THREE.Shape(P.map(function (p) { return V2(p[0] * s, p[1]); })), { depth: 0.07, bevelEnabled: false, curveSegments: 3 });
}
/** Пятиконечная звезда (в плоскости XY, толщина d по z). */
function starGeo(R, r, d) {
  const P = []; for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r : R; P.push(V2(Math.cos(a) * rr, Math.sin(a) * rr)); }
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(P), { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); return g;
}
/** Полумесяц рогами вверх (в плоскости XY). */
function crescentGeo(R, d) {
  const P = [], a0 = 0.75, cx = 0.35 * R, ex = Math.cos(a0) * R - cx, ey = Math.sin(a0) * R, rho = Math.hypot(ex, ey), f0 = Math.atan2(ey, ex);
  for (let i = 0; i <= 16; i++) { const a = a0 + (2 * Math.PI - 2 * a0) * i / 16; P.push(V2(Math.cos(a) * R, Math.sin(a) * R)); }
  for (let i = 15; i >= 1; i--) { const f = f0 + (2 * Math.PI - 2 * f0) * i / 16; P.push(V2(cx + Math.cos(f) * rho, Math.sin(f) * rho)); }
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(P.map(function (p) { return V2(-p.y, p.x); })), { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); return g;
}
/** Арочный проём (прямоугольник с полукругом), ширина 1, высота 2, лицом к +z. */
let ARCH = null;
function archGeo() {
  if (ARCH) return ARCH;
  const sh = new THREE.Shape(); sh.moveTo(-0.5, 0); sh.lineTo(0.5, 0); sh.lineTo(0.5, 1.5); sh.absarc(0, 1.5, 0.5, 0, Math.PI, false); sh.lineTo(-0.5, 0);
  return (ARCH = new THREE.ShapeGeometry(sh, 6));
}
/** Стрельчатая арка (окна мечети), ширина 1, высота 2. */
let PARCH = null;
function pointedGeo() {
  if (PARCH) return PARCH;
  const sh = new THREE.Shape(); sh.moveTo(-0.5, 0); sh.lineTo(0.5, 0); sh.lineTo(0.5, 1.35);
  sh.quadraticCurveTo(0.45, 1.75, 0, 2.0); sh.quadraticCurveTo(-0.45, 1.75, -0.5, 1.35); sh.lineTo(-0.5, 0);
  return (PARCH = new THREE.ShapeGeometry(sh, 5));
}

/* фигуры (масштаб 1 - чуть больше человека; лицом к +z, ноги в y = 0) */
function manP(pose) { // стоящий в сюртуке
  const P = [
    seg([-0.12, 0, -0.02], [-0.11, 0.86, 0], 0.1, 0.12), seg([0.13, 0, 0.12], [0.11, 0.86, 0], 0.1, 0.12),
    seg([0, 0.52, 0], [0, 1.2, 0], 0.37, 0.27, 10), seg([0, 1.12, 0], [0, 1.56, 0], 0.27, 0.29, 10),
    ball([0, 1.57, 0], 0.33, 1.08, 0.42, 0.66), seg([0, 1.6, 0], [0, 1.75, 0.02], 0.075, 0.07), ball([0, 1.87, 0.02], 0.13, 0.92, 1.12, 1.0),
    seg([-0.34, 1.57, 0], [-0.39, 1.02, 0.06], 0.075, 0.062), bx(0.66, 1.15, 0.06, 0, 1.02, -0.25, 0, 0.12, 0),
  ];
  if (pose === 1) P.push(seg([0.34, 1.57, 0], [0.66, 1.78, 0.42], 0.075, 0.062)); // рука вперёд
  else if (pose === 2) P.push(seg([0.34, 1.57, 0], [0.16, 1.3, 0.27], 0.075, 0.062)); // рука на груди
  else P.push(seg([0.34, 1.57, 0], [0.4, 1.02, 0.08], 0.075, 0.062));
  return P;
}
function bustP() { return [seg([0, 0, 0], [0, 0.22, 0], 0.26, 0.32, 10), ball([0, 0.28, 0], 0.35, 1, 0.42, 0.66), seg([0, 0.32, 0], [0, 0.46, 0.02], 0.085, 0.08), ball([0, 0.6, 0.02], 0.155, 0.92, 1.12, 1)]; }
function horseP() { // конь шагом: длина ~2,6, в холке ~1,65
  return [
    ball([0, 1.3, 0.02], 1, 0.33, 0.38, 0.78), ball([0, 1.34, 0.55], 0.37, 0.95, 1.05, 1.0), ball([0, 1.37, -0.5], 0.38, 1.0, 1.0, 1.0),
    seg([0, 1.48, 0.72], [0, 2.08, 1.02], 0.22, 0.13, 8), seg([0, 2.12, 0.98], [0, 1.86, 1.43], 0.13, 0.075, 8), seg([0, 2.17, 0.95], [0, 1.6, 0.6], 0.05, 0.08, 4),
    seg([-0.07, 2.18, 1.0], [-0.09, 2.36, 0.96], 0.035, 0.01, 4), seg([0.07, 2.18, 1.0], [0.09, 2.36, 0.96], 0.035, 0.01, 4),
    seg([-0.15, 1.08, 0.58], [-0.15, 0.03, 0.64], 0.075, 0.05), seg([0.15, 1.08, 0.58], [0.17, 0.48, 0.86], 0.075, 0.055), seg([0.17, 0.48, 0.86], [0.16, 0.12, 0.76], 0.055, 0.05),
    seg([-0.15, 1.12, -0.55], [-0.16, 0.03, -0.64], 0.085, 0.05), seg([0.15, 1.12, -0.55], [0.15, 0.03, -0.46], 0.085, 0.05),
    seg([0, 1.5, -0.86], [0, 0.82, -1.08], 0.085, 0.04),
  ];
}
function riderP() { // всадник
  return [
    seg([-0.23, 1.62, 0.02], [-0.27, 1.2, 0.18], 0.1, 0.085), seg([-0.27, 1.2, 0.18], [-0.27, 0.85, 0.1], 0.085, 0.07),
    seg([0.23, 1.62, 0.02], [0.27, 1.2, 0.18], 0.1, 0.085), seg([0.27, 1.2, 0.18], [0.27, 0.85, 0.1], 0.085, 0.07),
    seg([0, 1.6, -0.05], [0, 2.22, 0], 0.27, 0.29, 10), ball([0, 2.22, 0], 0.32, 1.08, 0.42, 0.66),
    seg([0, 2.26, 0], [0, 2.4, 0.03], 0.075, 0.07), ball([0, 2.52, 0.04], 0.13, 0.92, 1.12, 1.0),
    seg([-0.33, 2.22, 0], [-0.3, 1.82, 0.36], 0.072, 0.06), seg([0.33, 2.22, 0], [0.52, 2.35, 0.5], 0.072, 0.06),
  ];
}
function angelP(cross) { // крылатая фигура: ангел с крестом, Слава, валькирия; рост ~3
  const P = [
    seg([0, 0, 0], [0, 1.85, 0], 0.47, 0.25, 10), seg([0, 1.8, 0], [0, 2.45, 0], 0.25, 0.28, 10),
    ball([0, 2.46, 0], 0.3, 1.08, 0.42, 0.66), seg([0, 2.5, 0], [0, 2.64, 0.03], 0.075, 0.07), ball([0, 2.77, 0.06], 0.14, 0.92, 1.12, 1.0),
    seg([0.31, 2.46, 0], [0.5, 3.22, 0.16], 0.07, 0.058), seg([-0.31, 2.46, 0], [-0.44, 2.05, 0.3], 0.07, 0.058),
    { geo: wingGeo(false), m: M(0.1, 2.0, -0.2, -0.3, 0.45, -0.22) }, { geo: wingGeo(true), m: M(-0.1, 2.0, -0.2, -0.3, -0.45, 0.22) },
  ];
  if (cross) P.push(bx(0.12, 5.3, 0.12, -0.46, 2.65, 0.32), bx(2.05, 0.16, 0.12, -0.46, 4.2, 0.32));
  return P;
}
function seatedP() { // сидящая фигура (у Ростральной колонны)
  return [
    bx(1.3, 1.0, 1.1, 0, 0.5, -0.25),
    seg([-0.22, 1.05, 0], [-0.24, 1.0, 0.75], 0.17, 0.14), seg([0.22, 1.05, 0], [0.24, 1.0, 0.75], 0.17, 0.14),
    seg([-0.24, 1.0, 0.75], [-0.26, 0.05, 0.85], 0.13, 0.1), seg([0.24, 1.0, 0.75], [0.26, 0.05, 0.85], 0.13, 0.1),
    seg([0, 1.0, -0.05], [0, 1.75, -0.05], 0.36, 0.3, 10), ball([0, 1.78, -0.05], 0.33, 1.08, 0.45, 0.68),
    seg([0, 1.82, -0.05], [0, 1.96, -0.02], 0.08, 0.075), ball([0, 2.1, 0], 0.15, 0.92, 1.12, 1),
    seg([-0.34, 1.75, -0.05], [-0.42, 1.2, 0.3], 0.08, 0.065), seg([0.34, 1.75, -0.05], [0.55, 1.45, 0.25], 0.08, 0.065), seg([0.6, 0.2, 0.3], [0.6, 2.3, 0.3], 0.04, 0.04, 5),
  ];
}
function roofStatP() { // статуя на крыше - низкополигональная (их сотни, видны издалека)
  const b6 = function (c, r, sx, sy, sz) { return { geo: sph6(), m: M(c[0], c[1], c[2], 0, 0, 0, r * (sx || 1), r * (sy || 1), r * (sz || 1)) }; };
  return [bx(0.62, 0.28, 0.62, 0, 0.14, 0), seg([0, 0.28, 0], [0, 1.55, 0], 0.3, 0.2, 6), b6([0, 1.58, 0], 0.24, 1.08, 0.46, 0.7), b6([0, 1.86, 0.02], 0.13, 0.92, 1.1, 1), seg([0.22, 1.55, 0], [0.38, 2.05, 0.12], 0.06, 0.05, 4), seg([-0.22, 1.55, 0], [-0.3, 1.1, 0.12], 0.06, 0.05, 4)];
}
function vaseP() { return [{ geo: lathe([[0, 0], [0.3, 0], [0.13, 0.22], [0.34, 0.6], [0.36, 0.82], [0.24, 1.0], [0.28, 1.08], [0, 1.25]], 6), m: M(0, 0, 0) }]; }
function eagleP() { // двуглавый орёл
  return [ball([0, 0.45, 0], 0.28, 0.9, 1.3, 0.8), seg([0, 0.75, 0], [-0.18, 1.0, 0.05], 0.06, 0.05, 5), seg([0, 0.75, 0], [0.18, 1.0, 0.05], 0.06, 0.05, 5), ball([-0.2, 1.04, 0.07], 0.08), ball([0.2, 1.04, 0.07], 0.08),
    bx(0.6, 0.5, 0.05, -0.38, 0.62, -0.02, 0.2, 0, 0.5), bx(0.6, 0.5, 0.05, 0.38, 0.62, -0.02, -0.2, 0, -0.5), bx(0.25, 0.3, 0.06, 0, 0.1, -0.12)];
}
/** Колонна ордера: база, ствол с утонением, капитель; r - радиус, h - высота. */
function colP(r, h, n) { return [bx(r * 2.5, 0.35, r * 2.5, 0, 0.175, 0), { geo: new THREE.CylinderGeometry(r * 0.86, r, h - 0.8, n || 10, 1, true), m: M(0, 0.35 + (h - 0.8) / 2, 0) }, seg([0, h - 0.45, 0], [0, h - 0.25, 0], r * 0.9, r * 1.25, n || 10), bx(r * 2.6, 0.25, r * 2.6, 0, h - 0.125, 0)]; }
/** Лёгкая колонна (их сотни - склеиваются кусками карты): база, ствол без торцов, капитель. */
let COLQ = 0; // 7.12: качество колонн (от пресета): 0 - восьмигранник, 1+ - каннелюры, база с валиком, капитель с эхином
function flutedShaft(r0, r1, h) { const n = 28, g = new THREE.CylinderGeometry(r0, r1, h, n, 1, true), P = g.attributes.position;
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i), a = Math.atan2(z, x), k = 1 - 0.05 * Math.max(0, Math.cos(a * 14)); P.setX(i, x * k); P.setZ(i, z * k); }
  g.computeVertexNormals(); return g; }
function colLite(r, h) {
  if (!COLQ) return [bx(r * 2.5, 0.35, r * 2.5, 0, 0.175, 0), { geo: new THREE.CylinderGeometry(r * 0.86, r, h - 0.7, 8, 1, true), m: M(0, 0.35 + (h - 0.7) / 2, 0) }, bx(r * 2.6, 0.35, r * 2.6, 0, h - 0.175, 0)];
  const H = h - 1.05;
  return [bx(r * 2.5, 0.28, r * 2.5, 0, 0.14, 0), seg([0, 0.28, 0], [0, 0.46, 0], r * 1.22, r * 1.12, 12), seg([0, 0.46, 0], [0, 0.6, 0], r * 1.08, r, 12),
    { geo: flutedShaft(r * 0.86, r, H), m: M(0, 0.6 + H / 2, 0) },
    seg([0, h - 0.45, 0], [0, h - 0.3, 0], r * 0.86, r * 1.0, 12), seg([0, h - 0.3, 0], [0, h - 0.22, 0], r * 1.0, r * 1.28, 12), bx(r * 2.7, 0.22, r * 2.7, 0, h - 0.11, 0)];
}
let SPH6 = null; function sph6() { return SPH6 || (SPH6 = new THREE.SphereGeometry(1, 6, 4)); }
/** Нос корабля (ростра): от ствола (x = 0) вперёд по +x, сужается к носу. */
function prowGeo() {
  const g = new THREE.ExtrudeGeometry(new THREE.Shape([V2(0, -0.6), V2(1.6, -0.45), V2(2.5, -0.05), V2(2.75, 0.35), V2(2.45, 0.5), V2(1.5, 0.35), V2(0, 0.6)]), { depth: 1.0, bevelEnabled: false });
  g.translate(0, 0, -0.5);
  const P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setZ(i, P.getZ(i) * (1 - 0.62 * Math.max(0, P.getX(i)) / 2.75));
  g.computeVertexNormals(); return g;
}
function anchorP() { return [bx(0.16, 2.2, 0.16, 0, 1.1, 0), bx(1.2, 0.14, 0.14, 0, 2.05, 0, 0, 0, 0), seg([0, 0.1, 0], [0.62, 0.5, 0], 0.08, 0.06, 5), seg([0, 0.1, 0], [-0.62, 0.5, 0], 0.08, 0.06, 5), ball([0, 2.32, 0], 0.14)]; }
/** Ребристый купол (мечеть): луковичный профиль, ribs рёбер. */
function ribDome(R, H, ribs) {
  const prof = [];
  for (let i = 0; i <= 16; i++) { const t = i / 16, r = t < 0.3 ? 1 + 0.26 * Math.sin(t / 0.3 * Math.PI / 2) : 1.26 * Math.pow(Math.cos((t - 0.3) / 0.7 * Math.PI / 2), 0.85); prof.push(V2(Math.max(0.012, r * R), t * H)); }
  const g = new THREE.LatheGeometry(prof, ribs * 3), P = g.attributes.position;
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i), a = Math.atan2(z, x), f = 1 + 0.035 * (Math.abs(Math.cos(a * ribs / 2)) - 0.64); P.setX(i, x * f); P.setZ(i, z * f); }
  g.computeVertexNormals(); return g;
}

/**
 * X: { K, RW, S, bt, CH, MT, sc, boxM, capGeo, shapeGeo, outEdges, wallsGeo, SW, base(x, z), roadPoint(list, x, z) }.
 * Возвращает { done: здания, нарисованные здесь целиком, win(E, y0, y1): арочные окна храма, cross(x, y, z, s, latin): крест }.
 */
export function buildLandmarks(X) {
  const K = X.K, RW = X.RW, S = X.S, bt = X.bt, CH = X.CH, done = new Set(), lod = K.lod || 0, SW = X.SW || 0; COLQ = lod >= 2 ? 1 : 0;
  const byName = {}; S.b.forEach(function (o) { if (o.n && !byName[o.n]) byName[o.n] = o; });
  const partBy = {}; S.parts.forEach(function (o) { if (o.n && !partBy[o.n]) partBy[o.n] = o; });
  const monBy = {}; (S.mon || []).forEach(function (o) { monBy[o.n] = o; });
  const bridge = function (n) { return S.bridges.filter(function (r) { return r.name === n; }); };
  const matE = K.matE || function (c, r, m) { return K.matC(c, r, m); };
  // материалы: бронза, золото, гранит; «подсвеченные» (вечерняя подсветка фасадов) - со слабым тёплым свечением
  // четыре класса материалов на все детали (каждый класс - один вызов отрисовки на весь город): камень, полированный
  // гранит и майолика, бронза и медь, окна со светом; цвет хранится у экземпляра
  const ST = function (c) { return K.stoneM ? K.stoneM(c, 0.62, 0.03, 'p', '#ffcf96', 0.08) : matE(c, 0.62, 0.03, 0.08); }, PO = ST; // камень, штукатурка, гранит, майолика - один класс (7.12: с фото-текстурой)
  const GR = function (c) { return K.stoneM ? K.stoneM(c, 0.5, 0.04, 'g', '#ffcf96', 0.05) : matE(c, 0.5, 0.04, 0.05); }; // гранит
  const GLIT = K.intM ? K.intM('flat', 0.6) : matE('#3a2a1a', 0.22, 0.25, 0.62, '#ffad5c'), GDARK = GLIT, GSHOP = K.intM ? K.intM('shop', 0.5) : GLIT; // 7.12: стекло - горит изнутри или тёмное с отражением
  const WOOD = matE('#6e4c2e', 0.7, 0.0, 0.03);
  const BZ = function (c) { return matE(c, 0.45, 0.6, 0.05); }, GL = function (c) { return K.intM ? GLIT : matE(c, 0.25, 0.3, 0.42, '#ff9f45'); }; // окна: 7.12 - стекло с комнатами (Низко - янтарный свет)
  const GOLD = K.matC('#d6a838', 0.3, 0.85), BRONZE = BZ('#3b3a33'), BRONZE2 = BZ('#6f6650'), GRANITE = PO('#8a5f58');
  const WHITE = ST('#f1ede2'), DARK = K.matC('#2a231d', 0.82), GLASSD = GL('#26303d');
  // ключ батча - с uuid материала: у одного ключа всегда один материал (батчи с похожими материалами сольются при сборке)
  const add = function (key, m, g, x, y, z, ry) { bt.add(key + '|' + m.uuid, m, g, x, y, z, ry); };
  const chA = function (key, m, g, x, z, mm) { CH.add(key + '|' + m.uuid, m, g, x, z, mm); };
  const addM = function (key, m, g, mm) { bt.addM(key + '|' + m.uuid, m, g, mm); }; // экземпляр общей геометрии (колонны, статуи): в памяти - одна копия
  // свои материалы - через K.mat: на «Низко» это Ламберт, как у всей игры
  const glassM = K.mat('#8fcfc4', { roughness: 0.12, metalness: 0.7, emissive: '#1f5a58', emissiveIntensity: 0.6 });
  const vcM = K.mat('#ffffff', { vertexColors: true, roughness: 0.38, metalness: 0.08, emissive: '#ffffff', emissiveIntensity: 0.03 }); // узорные купола
  const F = function (key, fn) { return fig(K, key, fn); };
  const block = S.block = []; // места памятников: деревья здесь не сажаем
  const face = function (x, z) { const p = X.roadPoint ? X.roadPoint(RW.roads, x, z) : null; return p ? Math.atan2(p.x - x, p.z - z) : 0; };
  const cross = function (x, y, z, s, latin) { // крест на куполе: православный (с косой перекладиной) или латинский
    const W = M(x, y, z, 0, 0, 0, s);
    const P = latin ? [bx(0.1, 1.7, 0.1, 0, 0.85, 0), bx(0.8, 0.1, 0.1, 0, 1.2, 0)] : [bx(0.1, 1.8, 0.1, 0, 0.9, 0), bx(0.9, 0.1, 0.1, 0, 1.25, 0), bx(0.46, 0.08, 0.08, 0, 1.55, 0), bx(0.62, 0.08, 0.08, 0, 0.5, 0, 0, 0, 0.38), ball([0, 0, 0], 0.12)];
    xf(P, W).forEach(function (p) { chA('stcross', GOLD, p.geo, x, z, p.m); });
  };
  const win = function (E, y0, y1) { // арочные окна храма: тёмное стекло с тёплым светом
    if (y1 - y0 < 5) return;
    const hw = Math.min(6.5, (y1 - y0) * 0.42), wy = y0 + (y1 - y0) * 0.28, ww = Math.min(1.6, hw * 0.36);
    E.forEach(function (e) {
      if (e.L < 3.4) return;
      const n = Math.max(1, Math.floor((e.L - 1) / 3.8)), ry = Math.atan2(e.nx, e.nz);
      for (let k = 0; k < n; k++) {
        const t = (k + 0.5) / n, x = e.ax + (e.bx - e.ax) * t + e.nx * 0.05, z = e.az + (e.bz - e.az) * t + e.nz * 0.05;
        chA('stwin', GLASSD, archGeo(), x, z, M(x, wy, z, 0, ry, 0, ww, hw / 2, 1));
      }
    });
  };

  /* --- Казанский собор: корпус-крест + колоннада полукругом к Невскому --- */
  const kz = byName['Казанский собор'];
  if (kz) {
    const ring = kz.rings[0], c0 = cen(ring);
    let dc = c0, bd = 1e9; S.parts.forEach(function (p) { if (p.r !== 1) return; const c = cen(p.rings[0]), d = Math.hypot(c[0] - c0[0], c[1] - c0[1]); if (d < 110 && d < bd) { bd = d; dc = c; } });
    // ось - вдоль Невского; корпус - по ту сторону прямой в 18 м от купола к Невскому
    let ux = 0.968, uz = 0.25, best = 1e9;
    RW.roads.forEach(function (r) { if (r.name !== 'Невский проспект') return; for (let i = 0; i < r.pts.length - 1; i++) { const a = r.pts[i], b = r.pts[i + 1], mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, d = Math.hypot(mx - dc[0], mz - dc[1]); if (d < best) { best = d; const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; ux = (b[0] - a[0]) / L; uz = (b[1] - a[1]) / L; } } });
    if (ux < 0) { ux = -ux; uz = -uz; }
    let nx = -uz, nz = ux; const nv = RW.roads.filter(function (r) { return r.name === 'Невский проспект'; });
    if (nv.length) { const p = nv[0].pts[0]; if ((p[0] - dc[0]) * nx + (p[1] - dc[1]) * nz > 0) { nx = -nx; nz = -nz; } } // нормаль - от Невского к корпусу
    const ox = dc[0] - nx * 18, oz = dc[1] - nz * 18;
    const stone = ST('#bdb293'), body = clipHalf(ring, ox, oz, nx, nz), band = clipHalf(ring, ox, oz, -nx, -nz);
    if (body.length >= 3) {
      const E = X.outEdges([body]);
      add('pw#bdb293', stone, X.wallsGeo(E, c0[0], c0[1], 0, kz.h || 22, 1, 0), c0[0], 0, c0[1]);
      add('pr#5f6a64', K.matC('#5f6a64', 0.5, 0.4), X.shapeGeo([body], kz.h || 22, c0[0], c0[1]), c0[0], 0, c0[1]);
      win(E, 0, kz.h || 22);
    }
    if (band.length >= 3) { // крыша колоннады: сверху и снизу (видно из-под колонн)
      add('pw#bdb293', stone, X.shapeGeo([band], 14.2, c0[0], c0[1]), c0[0], 0, c0[1]);
      const under = X.shapeGeo([band], 12.2, c0[0], c0[1]), ix = under.index.array, N = under.attributes.normal;
      for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; }
      for (let i = 0; i < N.count; i++) N.setXYZ(i, 0, -1, 0);
      add('pw#bdb293', stone, under, c0[0], 0, c0[1]);
    }
    const kzc = F('kzcol', function () { return colLite(0.7, 12.15); });
    X.outEdges([ring]).forEach(function (e) {
      const sa = (e.ax - ox) * nx + (e.az - oz) * nz, sb = (e.bx - ox) * nx + (e.bz - oz) * nz;
      if (sa >= 0 && sb >= 0) return; // ребро корпуса
      let t0 = 0, t1 = 1; if (sa >= 0) t0 = sa / (sa - sb); else if (sb >= 0) t1 = sa / (sa - sb);
      const ax = e.ax + (e.bx - e.ax) * t0, az = e.az + (e.bz - e.az) * t0, bx2 = e.ax + (e.bx - e.ax) * t1, bz2 = e.az + (e.bz - e.az) * t1, L = Math.hypot(bx2 - ax, bz2 - az);
      if (L < 1.5) return;
      const ix = -e.nx * 0.9, iz = -e.nz * 0.9, ang = -Math.atan2(bz2 - az, bx2 - ax), n = Math.max(1, Math.round(L / 3.3)), mx = (ax + bx2) / 2 + ix, mz = (az + bz2) / 2 + iz;
      for (let k = 0; k <= n; k++) {
        const x = ax + (bx2 - ax) * k / n + ix, z = az + (bz2 - az) * k / n + iz;
        chA('kzcol', stone, kzc, x, z, M(x, 0, z));
      }
      chA('kzcol', stone, K.unitBox, mx, mz, X.boxM(mx, 13.2, mz, ang, L + 1.2, 2.0, 1.9)); // антаблемент
      chA('kzcol', stone, K.unitBox, mx, mz, X.boxM(mx, 14.65, mz, ang, L + 1.0, 0.9, 1.3)); // аттик
    });
    // Кутузов и Барклай-де-Толли перед собором - из общего списка памятников
    done.add(kz);
  }

  /* --- Дом Зингера: угловая башня с окнами-лентами, медный купол со стеклом, глобус с кольцами, валькирии --- */
  const sg = byName['Дом Зингера'];
  if (sg) {
    sg.c = '#d6cfc2'; // светлый гранит и штукатурка
    const ring = sg.rings[0], c = cen(ring), kb = bridge('Казанский мост');
    let tx = c[0] + 20, tz = c[1] + 20;
    if (kb.length) { let x = 0, z = 0, n = 0; kb.forEach(function (r) { r.pts.forEach(function (p) { x += p[0]; z += p[1]; n++; }); }); tx = x / n; tz = z / n; }
    let corner = ring[0], cd = 1e9; ring.forEach(function (p) { const d = Math.hypot(p[0] - tx, p[1] - tz); if (d < cd) { cd = d; corner = p; } });
    const dx = c[0] - corner[0], dz = c[1] - corner[1], dl = Math.hypot(dx, dz) || 1, x = corner[0] + dx / dl * 5.5, z = corner[1] + dz / dl * 5.5;
    const plaster = ST('#d8cfbf'), patina = BZ('#5f9482');
    add('pw#d8cfbf', plaster, new THREE.CylinderGeometry(4.6, 4.6, 32, 8, 1, true), x, 16, z);
    for (let k = 0; k < 8; k++) { // восемь граней башни: арочные окна по этажам, карниз
      const a = (k + 0.5) * Math.PI / 4, fx = Math.sin(a), fz = Math.cos(a);
      for (let f = 0; f < 5; f++) { const wy = 8.6 + f * 3.6; chA('stwin', GLASSD, archGeo(), x + fx * 4.3, z + fz * 4.3, M(x + fx * 4.3, wy, z + fz * 4.3, 0, a, 0, 1.25, 1.3, 1)); }
      chA('lmsgw', WHITE, ubox(), x, z, M(x + fx * 4.3, 7.6, z + fz * 4.3, 0, a, 0, 3.4, 0.4, 0.3));
    }
    add('pw#d8cfbf', plaster, new THREE.CylinderGeometry(5.2, 5.2, 1.2, 16), x, 32.4, z);
    add('lmpat', patina, new THREE.CylinderGeometry(4.5, 4.6, 1.0, 16, 1, true), x, 33.4, z);
    add('lmglass', glassM, X.capGeo(1, 4.4, 4.4, 33.9, 8.5), x, 0, z);
    for (let k = 0; k < 8; k++) { // медные рёбра купола
      const a = k * Math.PI / 4;
      for (let i = 0; i < 5; i++) {
        const a0 = i / 5 * Math.PI / 2, a1 = (i + 1) / 5 * Math.PI / 2, r0 = Math.cos(a0) * 4.48, r1 = Math.cos(a1) * 4.48;
        const p = seg([x + Math.sin(a) * r0, 33.9 + Math.sin(a0) * 8.56, z + Math.cos(a) * r0], [x + Math.sin(a) * r1, 33.9 + Math.sin(a1) * 8.56, z + Math.cos(a) * r1], 0.13, 0.13, 5);
        chA('lmpat', patina, p.geo, x, z, p.m);
      }
    }
    add('lmpat', patina, new THREE.CylinderGeometry(0.5, 0.9, 2.6, 8), x, 43.4, z);
    const globe = new THREE.Mesh(new THREE.SphereGeometry(2.1, 18, 12), K.mat('#cfefff', { roughness: 0.15, metalness: 0.4, emissive: '#7fd8ff', emissiveIntensity: 1.1 }));
    globe.position.set(x, 46.6, z); X.sc.add(globe);
    const tor = new THREE.TorusGeometry(2.2, 0.08, 5, 36);
    add('lmgold', GOLD, tor, x, 46.6, z); add('lmgold', GOLD, tor, x, 46.6, z, Math.PI / 2);
    const eq = new THREE.TorusGeometry(2.22, 0.12, 5, 36).rotateX(Math.PI / 2); add('lmgold', GOLD, eq, x, 46.6, z);
    // голубые окна верхнего этажа - бывший офис соцсети (без логотипов)
    const wnd = new THREE.Mesh(new THREE.CylinderGeometry(4.65, 4.65, 2.2, 16, 1, true), new THREE.MeshBasicMaterial({ color: '#5a8fd8', side: THREE.DoubleSide }));
    wnd.position.set(x, 26.5, z); X.sc.add(wnd);
    // валькирии у основания купола - по сторонам угла, лицом наружу
    const out = Math.atan2(-dx, -dz);
    [-0.75, 0.75].forEach(function (s) {
      const a = out + s, px = x + Math.sin(a) * 4.9, pz = z + Math.cos(a) * 4.9;
      add('lmbr2', BRONZE2, F('angel0', function () { return angelP(false); }), px, 33.0, pz, a);
    });
    S.singer = { x: x, z: z, y: 26.5 };
  }

  /* --- Спас на Крови: кирпичные стены с белыми поясами, узорный шатёр, пять луковиц в полоску, колокольня --- */
  const sp = byName['Собор Воскресения Христова на Крови'];
  if (sp) {
    const ring = sp.rings[0], c = cen(ring), top = sp.h || 81, H = 24, E = X.outEdges([ring]);
    // оси здания: вдоль самой длинной стены; u - на восток
    let lu = null; E.forEach(function (e) { if (!lu || e.L > lu.L) lu = e; });
    let ux = (lu.bx - lu.ax) / lu.L, uz = (lu.bz - lu.az) / lu.L; if (Math.abs(ux) < Math.abs(uz)) { const t = ux; ux = -uz; uz = t; } if (ux < 0) { ux = -ux; uz = -uz; }
    const vx = -uz, vz = ux; let a = 0, b = 0;
    ring.forEach(function (p) { a = Math.max(a, Math.abs((p[0] - c[0]) * ux + (p[1] - c[1]) * uz)); b = Math.max(b, Math.abs((p[0] - c[0]) * vx + (p[1] - c[1]) * vz)); });
    const P = function (u, v) { return [c[0] + ux * u + vx * v, c[1] + uz * u + vz * v]; };
    const brick = ST('#9d4c39'), stoneW = ST('#ece2cf');
    add('pw#9d4c39', brick, X.wallsGeo(E, c[0], c[1], 0, H, 1, 0), c[0], 0, c[1]);
    add('pr#4f7a6a', K.matC('#4f7a6a', 0.5, 0.4), X.shapeGeo([ring], H, c[0], c[1]), c[0], 0, c[1]);
    E.forEach(function (e) { // белые пояса и карниз
      if (e.L < 1) return;
      const mx = (e.ax + e.bx) / 2, mz = (e.az + e.bz) / 2, ang = -Math.atan2(e.bz - e.az, e.bx - e.ax);
      [[3.2, 0.5], [11, 0.45], [17.5, 0.45], [H - 0.5, 1.0]].forEach(function (q) { chA('lmspas', stoneW, K.unitBox, mx, mz, X.boxM(mx + e.nx * 0.12, q[0], mz + e.nz * 0.12, ang, e.L + 0.25, q[1], 0.35)); });
    });
    win(E, 0, H);
    // центральный шатёр: восьмигранный барабан, шатёр в ромбах, золотая главка
    const rD = Math.max(4, Math.min(a, b) * 0.36), tH = Math.max(20, top - H - 30);
    add('pw#9d4c39', brick, new THREE.CylinderGeometry(rD, rD, 12, 8, 1, true), c[0], H + 6, c[1]);
    for (let k = 0; k < 8; k++) { // кокошники вокруг барабана
      const ang = k * Math.PI / 4 + Math.PI / 8, px = c[0] + Math.sin(ang) * rD * 0.95, pz = c[1] + Math.cos(ang) * rD * 0.95;
      add('lmgold', GOLD, archGeo(), px, H + 12, pz, ang);
    }
    const tp = []; for (let i = 0; i <= 14; i++) { const t = i / 14; tp.push(V2(rD * 1.02 * (1 - t) * (1 - 0.12 * Math.sin(t * Math.PI)) + 0.5 * t, t * tH)); }
    const tent = paint(new THREE.LatheGeometry(tp, 24), function (x, y, z) {
      const t = y / tH, a2 = Math.atan2(z, x) / (Math.PI * 2) * 12; return ((Math.floor(a2 + t * 7) + Math.floor(a2 - t * 7)) & 1) ? cc('#3f8a5c') : cc('#e6d8a2');
    });
    add('lmvc', vcM, tent, c[0], H + 12, c[1]);
    add('dome#d9ad45', GOLD, X.capGeo(2, 1.9, 1.9, H + 12 + tH, 6.5), c[0], 0, c[1]);
    cross(c[0], H + 12 + tH + 6.4, c[1], 1.8);
    // четыре луковицы по углам вокруг шатра - каждая в своих полосах
    const pal = [['#2f5fb3', '#eef0f4'], ['#3d8a55', '#d8b24a'], ['#e0c04a', '#3a7a4a'], ['#b8423a', '#e9dcc0']];
    [[1, 1], [-1, 1], [1, -1], [-1, -1]].forEach(function (s, i) {
      const p = P(s[0] * a * 0.36, s[1] * b * 0.42), cp = pal[i];
      add('pw#9d4c39', brick, new THREE.CylinderGeometry(2.7, 2.7, 9, 8, 1, true), p[0], H + 4.5, p[1]);
      const on = paint(X.capGeo(2, 3.4, 3.4, 0, 8.5), function (x, y, z) { const f = Math.atan2(z, x) / (Math.PI * 2) * 8 + y / 8.5 * 2.2; return (Math.floor(f * 2) & 1) ? cc(cp[0]) : cc(cp[1]); });
      add('lmvc', vcM, on, p[0], H + 9, p[1]);
      cross(p[0], H + 17.4, p[1], 1.1);
    });
    // колокольня на западе (над местом ранения Александра II) и главки над апсидами на востоке
    const bw = P(-a + 4, 0);
    add('pw#9d4c39', brick, new THREE.BoxGeometry(7.5, H + 18, 7.5), bw[0], (H + 18) / 2, bw[1], Math.atan2(ux, uz));
    add('pw#ece2cf', stoneW, new THREE.CylinderGeometry(2.6, 3.1, 6, 8, 1, true), bw[0], H + 21, bw[1]);
    add('dome#d9ad45', GOLD, X.capGeo(2, 3.0, 3.0, H + 24, 7), bw[0], 0, bw[1]);
    cross(bw[0], H + 30.8, bw[1], 1.2);
    [-1, 0, 1].forEach(function (s) { const p = P(a - 3, s * b * 0.45); add('dome#d9ad45', GOLD, X.capGeo(2, 1.8, 1.8, H - 2, 4.5), p[0], 0, p[1]); cross(p[0], H + 2.4, p[1], 0.7); });
    done.add(sp);
  }

  /* --- Адмиралтейство: башня над аркой и золотой шпиль с корабликом --- */
  const ap = partBy['Главная арка адмиралтейства'];
  if (ap) {
    const c = cen(ap.rings[0]), y0 = 25;
    add('pw#e8c26a', ST('#e8c26a'), new THREE.BoxGeometry(10, 8, 10), c[0], y0 + 4, c[1]);
    add('pw#f4ead2', WHITE, new THREE.CylinderGeometry(4.2, 4.6, 6, 12), c[0], y0 + 11, c[1]);
    for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; add('stcol', WHITE, F('col03_6', function () { return colP(0.3, 6, 8); }), c[0] + Math.sin(a) * 4.9, y0 + 8, c[1] + Math.cos(a) * 4.9); }
    add('dome#d9ad45', GOLD, X.capGeo(1, 3.6, 3.6, y0 + 14, 4), c[0], 0, c[1]);
    add('dome#d9ad45', GOLD, new THREE.CylinderGeometry(0.04, 0.85, 32, 8), c[0], y0 + 34, c[1]);
    add('dome#d9ad45', GOLD, new THREE.BoxGeometry(2.2, 1.4, 0.25), c[0], y0 + 50.5, c[1]);
  }
  if (byName['Адмиралтейство']) byName['Адмиралтейство'].c = '#ecd27e';

  /* --- Петропавловский собор: колокольня и шпиль 122 м с ангелом --- */
  const pp = byName['Петропавловский собор'];
  if (pp) {
    const c0 = cen(pp.rings[0]); let tw = null, th = 0;
    S.parts.forEach(function (p) { const c = cen(p.rings[0]); if (Math.hypot(c[0] - c0[0], c[1] - c0[1]) < 60 && (p.h || 0) > th) { th = p.h; tw = c; } });
    const c = tw || c0, y0 = th || 24, wl = ST('#efe2b0');
    add('pw#efe2b0', wl, new THREE.BoxGeometry(9, 12, 9), c[0], y0 + 6, c[1]);
    add('pw#efe2b0', wl, new THREE.BoxGeometry(6.5, 9, 6.5), c[0], y0 + 16.5, c[1]);
    add('dome#d9ad45', GOLD, X.capGeo(1, 3.6, 3.6, y0 + 21, 5), c[0], 0, c[1]);
    add('dome#d9ad45', GOLD, new THREE.CylinderGeometry(0.06, 1.05, 122 - y0 - 28, 8), c[0], (122 + y0 + 26) / 2, c[1]);
    add('lmgold', GOLD, F('angel1', function () { return angelP(true); }), c[0], 119.5, c[1], 0.3);
  }
  if (byName['Михайловский замок']) byName['Михайловский замок'].c = '#c9714b';

  /* --- Зимний дворец: бирюзовые стены, два яруса белых колонн, карнизы, балюстрада со статуями и вазами --- */
  const wp = byName['Зимний дворец'];
  if (wp) {
    wp.c = '#9fd08f'; wp.rc = '#56625d'; wp.pad = 0.9;
    const H = wp.h || 22, by = X.base(cen(wp.rings[0])[0], cen(wp.rings[0])[1]);
    const STAT = BZ('#4a4b46'), c1 = F('wpc1', function () { return colLite(0.34, H * 0.31); }), c2 = F('wpc2', function () { return colLite(0.44, H * 0.5); });
    const st = F('roofst', roofStatP), vs = F('vase', vaseP), balG = new THREE.CylinderGeometry(0.075, 0.09, 0.75, 4, 1, true); // балясина - четырёхгранная
    X.outEdges([wp.rings[0]]).forEach(function (e) {
      if (e.L < 2.5) return;
      const mx = (e.ax + e.bx) / 2, mz = (e.az + e.bz) / 2, ang = -Math.atan2(e.bz - e.az, e.bx - e.ax), nb = Math.max(1, Math.round(e.L / 3.3));
      const belt = function (y, h, d, o) { chA('lmwp', WHITE, K.unitBox, mx, mz, X.boxM(mx + e.nx * o, by + y, mz + e.nz * o, ang, e.L + 2 * o, h, d)); };
      belt(0.6, 1.2, 0.5, 0.25); belt(H * 0.33, 0.8, 0.9, 0.45); belt(H * 0.86 + 0.25, 0.5, 1.2, 0.6); belt(H - 0.7, 1.4, 1.1, 0.55); // цоколь, межъярусный карниз, архитрав, карниз
      // балюстрада по краю крыши
      belt(H + 0.15, 0.3, 0.6, 0.2); belt(H + 1.1, 0.2, 0.55, 0.2);
      if (lod >= 2) { const nbl = Math.floor(e.L / 0.5); for (let k = 0; k < nbl; k++) { const t = (k + 0.5) / nbl, px = e.ax + (e.bx - e.ax) * t + e.nx * 0.2, pz = e.az + (e.bz - e.az) * t + e.nz * 0.2; chA('lmbal', WHITE, balG, px, pz, M(px, by + H + 0.62, pz, 0, -ang + Math.PI / 4, 0)); } }
      else belt(H + 0.62, 0.75, 0.3, 0.1);
      for (let k = 1; k <= nb; k++) {
        const t = k / nb, px = e.ax + (e.bx - e.ax) * t + e.nx * 0.5, pz = e.az + (e.bz - e.az) * t + e.nz * 0.5;
        chA('lmwpc', WHITE, c1, px, pz, M(px, by + 1.2, pz));
        chA('lmwpc', WHITE, c2, px, pz, M(px, by + H * 0.33 + 0.4, pz));
        if (lod && k % 2 === 0) { const sx = px - e.nx * 0.3, sz = pz - e.nz * 0.3; chA('stroof', STAT, k % 4 ? vs : st, sx, sz, M(sx, by + H + 1.2, sz, 0, Math.atan2(e.nx, e.nz), 0, 1.15)); }
      }
    });
  }

  /* --- этап 7.9: Большой Гостиный двор - двухъярусная аркада по всему контуру: жёлтые арки (нижние - до земли), белые пилястры,
         карнизы по ярусам, за арками галерея 1,7 м (сквозь арки видна стена дома с витринами). Машине - стена по фронту аркады. --- */
  const gd = byName['Большой Гостиный Двор'];
  if (gd && gd.rings) {
    const YG = ST('#efd38f'), GD = 1.7, T1 = 7.0, T2 = 13.0, TOP = 14.4, PW = 0.6;
    gd.h = TOP + 1.2; gd.c = '#efd38f'; gd.nokit = 1; /* 7.15: без объёмных деталей обычных домов */ // за аттиком - крыша дома чуть выше (как у настоящего)
    const bayGeo = function (w) { // пролёт шириной w: в местных осях x - вдоль фасада от 0 до w, y - вверх, лицом в +z
      return F('gdbay' + Math.round(w * 10), function () {
        const o1 = w * 0.64, r1 = o1 / 2, y1 = T1 - 0.8 - r1, a1 = (w - o1) / 2, N = 10;
        const s1 = new THREE.Shape(); s1.moveTo(0, 0); s1.lineTo(a1, 0); s1.lineTo(a1, y1);
        for (let k = 1; k < N; k++) { const a = Math.PI - Math.PI * k / N; s1.lineTo(w / 2 + Math.cos(a) * r1, y1 + Math.sin(a) * r1); }
        s1.lineTo(a1 + o1, y1); s1.lineTo(a1 + o1, 0); s1.lineTo(w, 0); s1.lineTo(w, T1); s1.lineTo(0, T1); s1.closePath();
        const o2 = w * 0.56, r2 = o2 / 2, b2 = T1 + 0.95, y2 = T2 - 0.75 - r2, a2 = (w - o2) / 2;
        const s2 = new THREE.Shape(); s2.moveTo(0, T1); s2.lineTo(w, T1); s2.lineTo(w, T2); s2.lineTo(0, T2); s2.closePath();
        const h2 = new THREE.Path(); h2.moveTo(a2, b2); h2.lineTo(a2 + o2, b2); h2.lineTo(a2 + o2, y2);
        for (let k = 1; k < N; k++) { const a = Math.PI * k / N; h2.lineTo(w / 2 + Math.cos(a) * r2, y2 + Math.sin(a) * r2); }
        h2.lineTo(a2, y2); h2.closePath(); s2.holes.push(h2);
        return [{ geo: new THREE.ShapeGeometry(s1) }, { geo: new THREE.ShapeGeometry(s2) }]; // fig сама склеивает части
      });
    };
    const solidGeo = F('gdsolid', function () { const s0 = new THREE.Shape(); s0.moveTo(0, 0); s0.lineTo(1, 0); s0.lineTo(1, TOP); s0.lineTo(0, TOP); s0.closePath(); return [{ geo: new THREE.ShapeGeometry(s0) }]; });
    const basis = function (e, ox, oz, sx) { const m = new THREE.Matrix4().makeBasis(new THREE.Vector3((e.bx - e.ax) / e.L * sx, 0, (e.bz - e.az) / e.L * sx), new THREE.Vector3(0, 1, 0), new THREE.Vector3(e.nx, 0, e.nz)); m.setPosition(ox, X.base(ox, oz), oz); return m; };
    let bays = 0; const gdDep = [];
    X.outEdges([gd.rings[0]]).forEach(function (e) {
      if (e.L < 0.8) return;
      const ux = (e.bx - e.ax) / e.L, uz = (e.bz - e.az) / e.L;
      // глубина галереи - по месту: где проезжая часть подходит к стене (Садовая), аркада ложится на стену и не отнимает полосу
      let clr = GD + 0.6;
      if (X.onRoad) for (let t = 0.5; t < e.L; t += 2) for (let d = 0.4; d < clr; d += 0.3) if (X.onRoad(e.ax + ux * t + e.nx * d, e.az + uz * t + e.nz * d)) { clr = d; break; }
      const dep = Math.max(0.1, Math.min(GD, clr - 0.6)), ox = e.nx * dep, oz = e.nz * dep;
      const ax = e.ax + ox - ux * 0.1, az = e.az + oz - uz * 0.1, L = e.L + 0.2, mx = ax + ux * L / 2, mz = az + uz * L / 2, ang = -Math.atan2(uz, ux), by = X.base(mx, mz);
      if (L < 4.2) chA('gdarc', YG, solidGeo, mx, mz, basis(e, ax, az, 1).multiply(new THREE.Matrix4().makeScale(L, 1, 1))); // скруглённый угол - простенок
      else {
        const n = Math.max(1, Math.round(L / 5.6)), w = L / n;
        for (let k = 0; k < n; k++) {
          const x = ax + ux * w * k, z = az + uz * w * k; chA('gdarc', YG, bayGeo(w), x, z, basis(e, x, z, 1)); bays++;
        }
        for (let k = 0; k <= n; k++) { // пилястры на обоих ярусах
          const x = ax + ux * w * k + e.nx * 0.1, z = az + uz * w * k + e.nz * 0.1, b = X.base(x, z);
          chA('gdpil', WHITE, K.unitBox, x, z, X.boxM(x, b + T1 / 2, z, ang, PW, T1, 0.24));
          chA('gdpil', WHITE, K.unitBox, x, z, X.boxM(x, b + (T1 + T2) / 2, z, ang, PW * 0.8, T2 - T1, 0.2));
        }
      }
      // карнизы и перекрытия галереи: от стены до аркады (снизу видно из-под арок), аттик сверху
      const cx = mx - e.nx * (dep / 2 - 0.15), cz = mz - e.nz * (dep / 2 - 0.15);
      chA('gdpil', WHITE, K.unitBox, cx, cz, X.boxM(cx, by + T1 + 0.2, cz, ang, L + 0.3, 0.45, dep + 0.6));
      chA('gdpil', WHITE, K.unitBox, cx, cz, X.boxM(cx, by + T2 + 0.25, cz, ang, L + 0.3, 0.5, dep + 0.6));
      chA('gdarc', YG, K.unitBox, cx, cz, X.boxM(cx, by + (T2 + TOP) / 2 + 0.25, cz, ang, L + 0.1, TOP - T2 - 0.5, dep + 0.3));
      chA('gdpil', WHITE, K.unitBox, cx, cz, X.boxM(cx, by + TOP + 0.15, cz, ang, L + 0.4, 0.3, dep + 0.8));
      gdDep.push(Math.round(dep * 10) / 10);
      if (K.rwSeg && e.L >= 0.8) K.rwSeg(ax, az, ax + ux * L, az + uz * L, 0, 'building', TOP, e.nx, e.nz); // машине - фронт аркады
    });
    gd.arcade = bays; RW.gostiny = { bays: bays, dep: gdDep };
  }

  /* --- этап 7.10: Елисеевский магазин (Невский, 56) - тёмный гранит, огромные окна в два этажа с бронзовыми переплётами и тёплым
         светом изнутри, бронзовые аллегории между окнами по Невскому, окна третьего этажа, карнизы, аттик с фигурами над серединой.
         Фасады - на Невский и на Малую Садовую (рёбра, смотрящие на юг и на запад); перед стеной на 0,25 м, машине - стена по фасаду. --- */
  const el = byName['Дом торгового товарищества «Братья Елисеевы»'];
  if (el && el.rings) {
    el.nokit = 1;
    const GRAN = GR('#3a3540'), BRZ = BZ('#6a5a3e'), GLW = GL('#8a6434'), H = el.h || 18, OF = 0.25, T1 = 11.0;
    const sit = F('elsit', seatedP), rst = F('roofst', roofStatP);
    let faces = 0;
    X.outEdges([el.rings[0]]).forEach(function (e) {
      const nev = e.nz > 0.8, sad = e.nx < -0.8; if (!(nev || sad) || e.L < 20) return; faces++;
      const ux = (e.bx - e.ax) / e.L, uz = (e.bz - e.az) / e.L, L = e.L, n = Math.max(2, Math.round(L / (nev ? 14 : 12.5))), w = L / n, ang = -Math.atan2(uz, ux);
      const by = X.base((e.ax + e.bx) / 2, (e.az + e.bz) / 2), ww = w * 0.64, rise = 1.7, y0 = 1.2;
      // гранитная обшивка с проёмами: окно в два этажа (лучковый верх) и три окна третьего этажа в каждом пролёте
      const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(L, 0); sh.lineTo(L, H); sh.lineTo(0, H); sh.closePath();
      const glass = [];
      for (let k = 0; k < n; k++) {
        const x0 = k * w + (w - ww) / 2, x1 = x0 + ww, yt = T1 - rise, R = (ww * ww / 4 + rise * rise) / (2 * rise), cyc = yt + rise - R;
        const hp = new THREE.Path(); hp.moveTo(x0, y0); hp.lineTo(x1, y0); hp.lineTo(x1, yt);
        const a0 = Math.asin((ww / 2) / R); for (let j = 1; j < 12; j++) { const a = -a0 + 2 * a0 * j / 12; hp.lineTo(x0 + ww / 2 - Math.sin(a) * R, cyc + Math.cos(a) * R); }
        hp.lineTo(x0, yt); hp.closePath(); sh.holes.push(hp); glass.push([x0, y0, ww, T1 - y0]);
        for (let j = 0; j < 3; j++) { const wx = k * w + w * (0.2 + 0.3 * j) - w * 0.08, hp2 = new THREE.Path(); hp2.moveTo(wx, 12.7); hp2.lineTo(wx + w * 0.16, 12.7); hp2.lineTo(wx + w * 0.16, 15.9); hp2.lineTo(wx, 15.9); hp2.closePath(); sh.holes.push(hp2); glass.push([wx, 12.7, w * 0.16, 3.2]); }
      }
      const W0 = new THREE.Matrix4().makeBasis(new THREE.Vector3(ux, 0, uz), new THREE.Vector3(0, 1, 0), new THREE.Vector3(e.nx, 0, e.nz)); W0.setPosition(e.ax + e.nx * OF, by, e.az + e.nz * OF);
      const mx = (e.ax + e.bx) / 2 + e.nx * OF, mz = (e.az + e.bz) / 2 + e.nz * OF;
      chA('elgr', GRAN, new THREE.ExtrudeGeometry(sh, { depth: 0.32, bevelEnabled: false, curveSegments: 4 }), mx, mz, W0); // 7.12: в глубину - откосы проёмов
      // стёкла (тёплый свет изнутри) - чуть глубже обшивки; бронзовые переплёты
      glass.forEach(function (g) {
        const gx = g[0] + g[2] / 2, gy = g[1] + g[3] / 2, px = e.ax + ux * gx + e.nx * (OF - 0.12), pz = e.az + uz * gx + e.nz * (OF - 0.12);
        const lit = g[3] > 5 || ((Math.sin(gx * 12.9 + g[1]) * 43758.5) % 1 + 1) % 1 < 0.5; chA(g[3] > 5 ? 'paglS' : 'paglL', g[3] > 5 ? GSHOP : GLIT, K.unitBox, px, pz, X.boxM(px, by + gy + (g[3] > 5 ? 0.6 : 0), pz, ang, g[2], g[3] + (g[3] > 5 ? 1.4 : 0), 0.05));
        if (g[3] > 5) { // большое окно: две стойки, две поперечины
          for (let j = 1; j <= 2; j++) { const qx = e.ax + ux * (g[0] + g[2] * j / 3) + e.nx * (OF - 0.02), qz = e.az + uz * (g[0] + g[2] * j / 3) + e.nz * (OF - 0.02); chA('elbr', BRZ, K.unitBox, qx, qz, X.boxM(qx, by + g[1] + g[3] / 2, qz, ang, 0.16, g[3], 0.12)); }
          [4.6, 8.0].forEach(function (yy) { const qx = e.ax + ux * gx + e.nx * (OF - 0.02), qz = e.az + uz * gx + e.nz * (OF - 0.02); chA('elbr', BRZ, K.unitBox, qx, qz, X.boxM(qx, by + yy, qz, ang, g[2], 0.18, 0.12)); });
        }
      });
      // карнизы: над окнами в два этажа и венчающий
      chA('elgr', GRAN, K.unitBox, mx, mz, X.boxM(mx + e.nx * 0.2, by + T1 + 0.45, mz + e.nz * 0.2, ang, L + 0.6, 0.6, 0.7));
      chA('elgr', GRAN, K.unitBox, mx, mz, X.boxM(mx + e.nx * 0.3, by + H - 0.4, mz + e.nz * 0.3, ang, L + 0.9, 0.9, 1.0));
      chA('elgr', GRAN, K.unitBox, mx, mz, X.boxM(mx + e.nx * 0.1, by + 0.5, mz + e.nz * 0.1, ang, L + 0.3, 1.0, 0.5)); // цоколь
      if (nev) { // бронзовые аллегории на консолях между окнами и аттик с фигурами над серединой
        for (let k = 0; k <= n; k++) {
          const t = Math.min(L - 1.2, Math.max(1.2, k * w)), px = e.ax + ux * t + e.nx * (OF + 0.55), pz = e.az + uz * t + e.nz * (OF + 0.55);
          chA('elgr', GRAN, K.unitBox, px, pz, X.boxM(px, by + 4.1, pz, ang, 1.7, 0.45, 1.2));
          chA('elbr', BRZ, sit, px, pz, M(px, by + 4.35, pz, 0, Math.atan2(e.nx, e.nz), 0, 1.3));
        }
        const cx = mx + e.nx * 0.2, cz = mz + e.nz * 0.2;
        chA('elgr', GRAN, K.unitBox, cx, cz, X.boxM(cx, by + H + 1.6, cz, ang, Math.min(14, L * 0.35), 3.2, 1.2));
        [-0.32, 0, 0.32].forEach(function (f) { const px = cx + ux * f * Math.min(14, L * 0.35) + e.nx * 0.2, pz = cz + uz * f * Math.min(14, L * 0.35) + e.nz * 0.2; chA('elbr', BRZ, rst, px, pz, M(px, by + H + 3.2, pz, 0, Math.atan2(e.nx, e.nz), 0, f ? 1.5 : 1.9)); });
      }
      if (K.rwSeg) K.rwSeg(e.ax + e.nx * (OF + 0.32), e.az + e.nz * (OF + 0.32), e.bx + e.nx * (OF + 0.32), e.bz + e.nz * (OF + 0.32), 0, 'building', H, e.nx, e.nz);
    });
    el.c = '#34303a'; RW.eliseev = faces;
  }

  /* --- этап 7.11-7.14: Пассаж (Невский, 48) по фото. 9 пролётов. Стена 0,42 м с проёмами в глубину; камень - текстура блоков (ashlarTex:
         швы, фаски, тон каждого блока, выщербленность); лепнина - атлас ornamentAtlas (фриз с гирляндами, картуши над арками, акант между
         арками, филёнки под окнами) с картами нормалей и шероховатости. Первый этаж - арочные витрины в тёмных металлических рамах, портик с
         колоннами и фронтоном у входа; второй - арочные окна с архивольтами; третий - окна с наличниками и сандриками (треугольные и лучковые
         через одно); пилястры с базами и капителями; карниз с сухариками и модульонами; аттик - открытая балюстрада между тумбами с вазами,
         в середине парапет с лучковым фронтоном и надписью «ПАССАЖЪ»; водосточные трубы по краям. Низко - без текстур (камень как раньше). --- */
  const pa = byName['Пассаж'];
  if (pa && pa.rings) {
    const STC = '#b9b4a3', SKA = ST('#b4b0a0'), SKB = ST('#a29e8f'), TOP = 17.2, ATT = 19.3, TEX = lod >= 1 && typeof document !== 'undefined';
    const FRM = matE('#2a2d28', 0.45, 0.55, 0.02), WFR = matE('#e6e1d4', 0.55, 0.0, 0.02), MET = matE('#55595b', 0.42, 0.7, 0.02);
    let wallM = null, ornM = null;
    if (TEX) {
      const sz = lod >= 2 ? 1024 : 512;
      if (!PASS_TEX[sz]) PASS_TEX[sz] = { orn: ornamentAtlas(sz) };
      const T = PASS_TEX[sz];
      // 7.18: камень стены - фото Poly Haven large_sandstone_blocks (3 x 3 м, руст с тягой), карты приходят с загрузкой текстур (K.photo)
      wallM = new THREE.MeshStandardMaterial({ color: '#d8d4c4', normalScale: new THREE.Vector2(1.3, 1.3) }); wallM.userData.packedN = true;
      if (K.photo) K.photo(wallM, 'sandst', 1 / 3); // подтёки - по ребру ниже (floodPatch)
      ornM = floodPatch(new THREE.MeshStandardMaterial({ color: STC, map: T.orn.map, normalMap: T.orn.normalMap, roughnessMap: T.orn.roughnessMap, normalScale: new THREE.Vector2(2.2, 2.2),
        polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    }
    pa.h = TOP; pa.c = STC; pa.nokit = 1;
    let built = 0;
    X.outEdges([pa.rings[0]]).forEach(function (e) {
      if (!(e.nz > 0.8) || e.L < 20) return; built++;
      const ux = (e.bx - e.ax) / e.L, uz = (e.bz - e.az) / e.L, L = e.L, by = X.base((e.ax + e.bx) / 2, (e.az + e.bz) / 2), D0 = 0.06, DW = 0.42;
      const NB = 9, B = L / NB, mx = (e.ax + e.bx) / 2, mz = (e.az + e.bz) / 2;
      if (wallM && !wallM.userData.str) floodPatch(wallM, { ox: e.ax + ux * 0 + e.nx * 0.06, oz: e.az + e.nz * 0.06, ux: ux, uz: uz, B: L / 9, by: by, win: 0.46,
        sill: [[6.88, 1.5], [11.42, 1.6], [3.4, 0.9]], corn: [[16.2, 3.0], [10.32, 1.1], [5.58, 1.0], [17.2, 1.2]] }); // 7.15: подтёки под подоконниками и карнизами
      // местные оси: s - вдоль фасада от e.a, y - вверх, d - наружу от стены дома
      const W0 = new THREE.Matrix4().makeBasis(new THREE.Vector3(ux, 0, uz), new THREE.Vector3(0, 1, 0), new THREE.Vector3(e.nx, 0, e.nz)); W0.setPosition(e.ax + e.nx * D0, by, e.az + e.nz * D0);
      const LM = function (sx, y, d) { return new THREE.Matrix4().makeTranslation(sx, y, d).premultiply(W0); };
      const at = function (sx, y, d, sw, h, dd, key, m) { // коробка в местных осях
        const px = e.ax + ux * sx + e.nx * (D0 + d), pz = e.az + uz * sx + e.nz * (D0 + d);
        chA(key, m, K.unitBox, px, pz, X.boxM(px, by + y, pz, -Math.atan2(uz, ux), sw, h, dd));
      };
      const put = function (key, m, geo, sx, y, d) { chA(key, m, geo, mx, mz, LM(sx, y, d)); }; // готовая геометрия в местных осях
      const arc = function (P, x0, y0, w, ys) { P.moveTo(x0, y0); P.lineTo(x0 + w, y0); P.lineTo(x0 + w, ys); for (let j = 1; j < 16; j++) { const a = Math.PI * j / 16; P.lineTo(x0 + w / 2 + Math.cos(a) * w / 2, ys + Math.sin(a) * w / 2); } P.lineTo(x0, ys); P.closePath(); return P; };
      const rect = function (P, x0, y0, w, h) { P.moveTo(x0, y0); P.lineTo(x0 + w, y0); P.lineTo(x0 + w, y0 + h); P.lineTo(x0, y0 + h); P.closePath(); return P; };
      const ext = function (sh, d) { return new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false, curveSegments: 4 }); };
      const glass = function (sh, shop) { const g = new THREE.ShapeGeometry(sh); chA(shop ? 'paglS' : 'paglL', shop ? GSHOP : GLIT, g, mx, mz, new THREE.Matrix4().makeTranslation(0, 0, 0.08).premultiply(W0)); };
      // архивольт: полукольцо-тяга вокруг арки + полосы по сторонам до низа проёма
      const archivolt = function (c, y0, w, ys, t, dd, m) {
        const sh = new THREE.Shape(), R0 = w / 2, R1 = w / 2 + t; sh.moveTo(c + R1, ys); for (let j = 0; j <= 16; j++) { const a = Math.PI * j / 16; sh.lineTo(c + Math.cos(a) * R1, ys + Math.sin(a) * R1); }
        sh.lineTo(c - R0, ys); for (let j = 16; j >= 0; j--) { const a = Math.PI * j / 16; sh.lineTo(c + Math.cos(a) * R0, ys + Math.sin(a) * R0); } sh.closePath();
        put('pawall', m, ext(sh, dd), 0, 0, DW); at(c - R0 - t / 2, (y0 + ys) / 2, DW + dd / 2, t, ys - y0, dd, 'pawall', m); at(c + R0 + t / 2, (y0 + ys) / 2, DW + dd / 2, t, ys - y0, dd, 'pawall', m);
      };
      // лепнина: квадраты атласа (регион ORN, отражение по u, повтор по u для фриза)
      const orn = [];
      const ornQ = function (reg, sx, y, w, h, d, flip, rep) {
        if (!ornM) return;
        const g = new THREE.PlaneGeometry(w, h), U = g.attributes.uv, i0 = 2 / 1024, u0 = reg[0] / 1024 + (rep ? 0 : i0), u1 = reg[2] / 1024 - (rep ? 0 : i0), vt = 1 - reg[1] / 512 - i0, vb = 1 - reg[3] / 512 + i0;
        for (let i = 0; i < U.count; i++) { let u = U.getX(i); if (flip) u = 1 - u; U.setXY(i, rep ? u * rep : u0 + u * (u1 - u0), vb + U.getY(i) * (vt - vb)); }
        orn.push({ geo: g, m: LM(sx, y, DW + d) });
      };

      // --- проёмы и стены ---
      const h1 = [], h2 = [], h3 = [], y1 = 0.45, w1 = B * 0.6, ys1 = 3.35, wM = B * 0.72, ysM = 3.6, w2 = B * 0.42, y2 = 6.95, s2 = 8.9, w3 = B * 0.36, y3 = 11.5, t3 = 2.35;
      for (let k = 0; k < NB; k++) {
        const c = k * B + B / 2, mid = k === 4, w = mid ? wM : w1, ys = mid ? ysM : ys1, yb = mid ? 0.06 : y1;
        h1.push(arc(new THREE.Path(), c - w / 2, yb, w, ys)); glass(arc(new THREE.Shape(), c - w / 2, yb, w, ys), true);
        h2.push(arc(new THREE.Path(), c - w2 / 2, y2, w2, s2)); glass(arc(new THREE.Shape(), c - w2 / 2, y2, w2, s2), false);
        h3.push(rect(new THREE.Path(), c - w3 / 2, y3, w3, t3)); glass(rect(new THREE.Shape(), c - w3 / 2, y3, w3, t3), false);
      }
      const wall = function (sh) { if (wallM) { orn.wall = orn.wall || []; orn.wall.push({ geo: ext(sh, DW), m: W0 }); } else chA('pawall', SKA, ext(sh, DW), mx, mz, W0); };
      const band = function (y0, y1b, holes) { const sh = rect(new THREE.Shape(), 0, y0, L, y1b - y0); holes.forEach(function (h) { sh.holes.push(h); }); wall(sh); };
      band(0, 5.6, h1); band(5.6, 10.6, h2);
      { // верхний пояс: до карниза по всей длине, над ним - парапет только у трёх средних пролётов
        const c0 = 3 * B, c1 = 6 * B, sh = new THREE.Shape();
        sh.moveTo(0, 10.6); sh.lineTo(L, 10.6); sh.lineTo(L, TOP + 0.05); sh.lineTo(c1, TOP + 0.05); sh.lineTo(c1, ATT); sh.lineTo(c0, ATT); sh.lineTo(c0, TOP + 0.05); sh.lineTo(0, TOP + 0.05); sh.closePath();
        h3.forEach(function (h) { sh.holes.push(h); }); wall(sh);
      }

      // --- первый этаж: цоколь, рамы витрин, картуши над арками, портик ---
      at(L / 2, 0.22, DW + 0.08, L, 0.44, 0.16, 'pawall', SKB); // гранитный цоколь
      for (let k = 0; k < NB; k++) {
        const c = k * B + B / 2, mid = k === 4, w = mid ? wM : w1, ys = mid ? ysM : ys1, yb = mid ? 0.06 : y1, fd = DW - 0.12;
        archivolt(c, yb, w, ys, 0.28, 0.1, SKA);
        // металлическая рама витрины: стойки, фрамуга, радиальные горбыльки в полукруге, низ
        at(c, ys, fd, w, 0.12, 0.1, 'pafrm', FRM); at(c, yb + 0.06, fd, w, 0.12, 0.1, 'pafrm', FRM);
        for (const q of [-0.5, -1 / 6, 1 / 6, 0.5]) at(c + q * (w - 0.1), (yb + ys) / 2, fd, 0.1, ys - yb, 0.1, 'pafrm', FRM);
        for (let j = 1; j < 4; j++) { const a = Math.PI * j / 4, r = w / 2; /* радиальные горбыльки */
          const px = c + Math.cos(a) * r / 2, py = ys + Math.sin(a) * r / 2, gb = new THREE.BoxGeometry(0.07, r, 0.08); gb.rotateZ(a - Math.PI / 2); put('pafrm', FRM, gb, px, py, fd); }
        if (mid) { at(c, ys - 1.0, fd + 0.02, w, 0.1, 0.1, 'pafrm', FRM); at(c, (yb + ys - 1) / 2, fd + 0.02, 0.08, ys - 1 - yb, 0.12, 'pafrm', FRM); } // двери входа
        ornQ(ORN.cart, c, ys + w / 2 + 0.42, 0.95, 0.95, 0.06, false); at(c, ys + w / 2 + 0.42, DW + 0.03, 0.7, 0.8, 0.06, 'pawall', SKA);
        if (k > 0) { const sx = k * B; ornQ(ORN.panel, sx, 2.6, 0.7, 0.7, 0.02, false); at(sx, 4.6, DW + 0.08, 0.5, 0.18, 0.16, 'pawall', SKA); } // филёнки и кронштейн-полочка на простенках
      }
      { // портик у входа: две колонны, антаблемент с надписью, треугольный фронтон
        const c = 4 * B + B / 2, cw = wM / 2 + 0.55;
        [-1, 1].forEach(function (sg) { put('pawall', SKA, F('pacol2', function () { return colLite(0.27, 5.15); }), c + sg * cw, 0, DW + 0.45); });
        at(c, 5.32, DW + 0.42, 2 * cw + 1.0, 0.36, 0.95, 'pawall', SKA); at(c, 5.55, DW + 0.45, 2 * cw + 1.2, 0.12, 1.05, 'pawall', SKA);
        const ps = new THREE.Shape(); ps.moveTo(-cw - 0.6, 0); ps.lineTo(cw + 0.6, 0); ps.lineTo(0, 0.75); ps.closePath();
        put('pawall', SKA, ext(ps, 0.5), c, 5.62, DW + 0.42);
        const pi = new THREE.Shape(); pi.moveTo(-cw - 0.3, 0); pi.lineTo(cw + 0.3, 0); pi.lineTo(0, 0.55); pi.closePath(); put('pawall', SKB, ext(pi, 0.06), c, 5.72, DW + 0.9);
      }

      // --- пояс между 1 и 2 этажами, филёнки под окнами 2-го этажа, архивольты и картуши, акант между арками ---
      at(L / 2, 5.72, DW + 0.24, L + 0.3, 0.3, 0.5, 'pawall', SKA); at(L / 2, 5.95, DW + 0.32, L + 0.4, 0.14, 0.66, 'pawall', SKA); at(L / 2, 6.12, DW + 0.14, L + 0.1, 0.22, 0.3, 'pawall', SKA);
      for (let k = 0; k < NB; k++) {
        const c = k * B + B / 2;
        archivolt(c, y2, w2, s2, 0.2, 0.08, SKA);
        ornQ(ORN.cart, c, s2 + w2 / 2 + 0.3, 0.62, 0.62, 0.1, false);
        ornQ(ORN.panel, c, 6.6, w2 * 0.9, 0.55, 0.01, false); at(c, y2 - 0.07, DW + 0.12, w2 + 0.45, 0.14, 0.32, 'pawall', SKA); // подоконник
        at(c, y2 - 0.16, DW + 0.18, w2 + 0.5, 0.04, 0.42, 'pamet', MET); // отлив
        // светлые рамы окна: стойки, фрамуга, полукруглый переплёт
        at(c, (y2 + s2) / 2, DW - 0.1, 0.07, s2 - y2, 0.07, 'pawfr', WFR); at(c, s2, DW - 0.1, w2, 0.07, 0.07, 'pawfr', WFR); at(c, y2 + 0.04, DW - 0.1, w2, 0.08, 0.07, 'pawfr', WFR);
        at(c - w2 / 2 + 0.04, (y2 + s2) / 2, DW - 0.1, 0.08, s2 - y2, 0.07, 'pawfr', WFR); at(c + w2 / 2 - 0.04, (y2 + s2) / 2, DW - 0.1, 0.08, s2 - y2, 0.07, 'pawfr', WFR);
        if (k > 0) [-1, 1].forEach(function (sg) { ornQ(ORN.acanth, k * B + sg * (0.31 + 0.72), s2 + 0.5, 1.3, 0.65, 0.01, sg < 0); });
      }
      // --- третий этаж: наличники, сандрики (треугольный / лучковый через один), подоконники, филёнки ---
      at(L / 2, 10.45, DW + 0.18, L + 0.2, 0.26, 0.4, 'pawall', SKA); // междуэтажный пояс
      for (let k = 0; k < NB; k++) {
        const c = k * B + B / 2;
        [-1, 1].forEach(function (sg) { at(c + sg * (w3 / 2 + 0.1), y3 + t3 / 2, DW + 0.06, 0.2, t3 + 0.2, 0.12, 'pawall', SKA); });
        at(c, y3 + t3 + 0.1, DW + 0.06, w3 + 0.4, 0.2, 0.12, 'pawall', SKA); // верх наличника
        at(c, y3 + t3 + 0.34, DW + 0.14, w3 + 0.8, 0.16, 0.34, 'pawall', SKA); // карнизик сандрика
        if (k % 2 === 0) { const t = new THREE.Shape(); t.moveTo(-(w3 + 0.8) / 2, 0); t.lineTo((w3 + 0.8) / 2, 0); t.lineTo(0, 0.42); t.closePath(); put('pawall', SKA, ext(t, 0.3), c, y3 + t3 + 0.42, DW + 0.0); }
        else { const t = new THREE.Shape(), hw = (w3 + 0.8) / 2; t.moveTo(-hw, 0); t.lineTo(hw, 0); for (let j = 1; j < 10; j++) { const a = j / 10; t.lineTo(hw - 2 * hw * a, Math.sin(Math.PI * a) * 0.3); } t.closePath(); put('pawall', SKA, ext(t, 0.3), c, y3 + t3 + 0.42, DW + 0.0); }
        at(c, y3 - 0.08, DW + 0.12, w3 + 0.5, 0.16, 0.3, 'pawall', SKA); at(c, y3 - 0.17, DW + 0.18, w3 + 0.55, 0.04, 0.4, 'pamet', MET);
        ornQ(ORN.panel, c, 10.98, w3 + 0.2, 0.62, 0.01, false);
        at(c, y3 + t3 * 0.68, DW - 0.1, w3, 0.07, 0.07, 'pawfr', WFR); at(c, y3 + t3 / 2, DW - 0.1, 0.07, t3, 0.07, 'pawfr', WFR);
        at(c - w3 / 2 + 0.04, y3 + t3 / 2, DW - 0.1, 0.08, t3, 0.07, 'pawfr', WFR); at(c + w3 / 2 - 0.04, y3 + t3 / 2, DW - 0.1, 0.08, t3, 0.07, 'pawfr', WFR);
        at(c, y3 + 0.04, DW - 0.1, w3, 0.08, 0.07, 'pawfr', WFR); at(c, y3 + t3 - 0.04, DW - 0.1, w3, 0.08, 0.07, 'pawfr', WFR);
      }
      // --- пилястры через 2-й и 3-й этажи: база, ствол, капитель с волютами ---
      for (let k = 0; k <= NB; k++) {
        const s0 = Math.min(L - 0.35, Math.max(0.35, k * B));
        at(s0, 6.45, DW + 0.2, 0.86, 0.3, 0.4, 'pawall', SKA); at(s0, 6.66, DW + 0.18, 0.74, 0.12, 0.36, 'pawall', SKA);
        at(s0, 10.7, DW + 0.13, 0.62, 8.1, 0.26, 'pawall', SKA);
        for (const q of [-0.21, 0, 0.21]) at(s0 + q, 10.7, DW + 0.27, 0.07, 7.6, 0.03, 'pawall', SKB); // каннелюры-полосы
        at(s0, 14.85, DW + 0.24, 0.92, 0.3, 0.48, 'pawall', SKA); at(s0, 15.1, DW + 0.28, 1.02, 0.2, 0.56, 'pawall', SKA);
        [-1, 1].forEach(function (sg) { put('pawall', SKA, F('pavol', function () { return [{ geo: new THREE.TorusGeometry(0.11, 0.05, 6, 12), m: M(0, 0, 0) }]; }), s0 + sg * 0.36, 14.82, DW + 0.48); });
      }
      // --- фриз с гирляндами, сухарики, карниз на модульонах ---
      at(L / 2, 15.72, DW + 0.05, L, 0.95, 0.1, 'pawall', SKB);
      ornQ(ORN.frieze, L / 2, 15.72, L, 0.92, 0.11, false, Math.max(1, Math.round(L / (0.92 * 4))));
      at(L / 2, 16.26, DW + 0.22, L + 0.4, 0.16, 0.5, 'pawall', SKA);
      for (let x = 0.15; x < L; x += 0.24) at(x, 16.4, DW + 0.45, 0.12, 0.14, 0.2, 'pawall', SKA); // сухарики
      at(L / 2, 16.52, DW + 0.4, L + 0.6, 0.1, 0.8, 'pawall', SKA);
      for (let x = 0.3; x < L; x += 0.72) { at(x, 16.66, DW + 0.55, 0.16, 0.22, 1.0, 'pawall', SKA); at(x, 16.58, DW + 0.95, 0.14, 0.1, 0.2, 'pawall', SKA); } // модульоны
      at(L / 2, 16.86, DW + 0.66, L + 1.2, 0.2, 1.34, 'pawall', SKA); at(L / 2, 17.02, DW + 0.6, L + 1.1, 0.12, 1.22, 'pawall', SKA); at(L / 2, 17.12, DW + 0.3, L + 0.8, 0.1, 0.7, 'pawall', SKA);
      // --- аттик: тумбы с вазами, открытая балюстрада, в середине парапет с лучковым фронтоном ---
      const c0 = 3 * B, c1 = 6 * B, bal = F('pabal', function () { return [{ geo: lathe([[0, 0], [0.13, 0], [0.13, 0.08], [0.07, 0.16], [0.12, 0.42], [0.06, 0.66], [0.1, 0.72], [0.1, 0.8], [0, 0.8]], 8), m: M(0, 0, 0) }]; });
      for (let k = 0; k <= NB; k++) {
        const s0 = Math.min(L - 0.4, Math.max(0.4, k * B)); if (s0 > c0 + 0.5 && s0 < c1 - 0.5) continue;
        at(s0, 18.0, DW - 0.05, 0.62, 1.6, 0.56, 'pawall', SKA); at(s0, 18.86, DW - 0.05, 0.76, 0.14, 0.7, 'pawall', SKA);
        put('pawall', SKA, F('vase', vaseP), s0, 18.93, DW - 0.05);
      }
      [[0, c0], [c1, L]].forEach(function (seg) {
        at((seg[0] + seg[1]) / 2, 17.3, DW - 0.05, seg[1] - seg[0], 0.2, 0.5, 'pawall', SKA); at((seg[0] + seg[1]) / 2, 18.26, DW - 0.05, seg[1] - seg[0], 0.14, 0.52, 'pawall', SKA);
        for (let x = seg[0] + 0.3; x < seg[1] - 0.25; x += 0.31) { if (((x / B) % 1 + 1) % 1 < 0.08 || ((x / B) % 1 + 1) % 1 > 0.92) continue; put('pawall', SKA, bal, x, 17.4, DW - 0.05); }
      });
      at((c0 + c1) / 2, ATT + 0.05, DW + 0.05, c1 - c0 + 0.3, 0.22, 0.7, 'pawall', SKA); // карниз парапета
      [c0, c1].forEach(function (sx) { at(sx, (TOP + ATT) / 2, DW + 0.1, 0.7, ATT - TOP, 0.5, 'pawall', SKA); });
      ornQ(ORN.panel, c0 + B * 0.5, 18.3, 1.4, 1.4, 0.01, false); ornQ(ORN.panel, c1 - B * 0.5, 18.3, 1.4, 1.4, 0.01, false);
      at((c0 + c1) / 2, 18.25, DW + 0.08, 4.9, 1.0, 0.1, 'pawall', SKB); // доска надписи
      { const fw = B * 2.2, fr = 1.5, fs = new THREE.Shape(); fs.moveTo(-fw / 2, 0); fs.lineTo(fw / 2, 0); for (let j = 1; j < 18; j++) { const a = j / 18; fs.lineTo(fw / 2 - fw * a, Math.sin(Math.PI * a) * fr); } fs.closePath();
        put('pawall', SKA, ext(fs, 0.55), (c0 + c1) / 2, ATT + 0.16, DW - 0.25);
        const fi = new THREE.Shape(); fi.moveTo(-fw / 2 + 0.4, 0); fi.lineTo(fw / 2 - 0.4, 0); for (let j = 1; j < 18; j++) { const a = j / 18; fi.lineTo(fw / 2 - 0.4 - (fw - 0.8) * a, Math.sin(Math.PI * a) * (fr - 0.35)); } fi.closePath();
        put('pawall', SKB, ext(fi, 0.04), (c0 + c1) / 2, ATT + 0.26, DW + 0.3);
        ornQ(ORN.cart, (c0 + c1) / 2, ATT + 0.78, 0.9, 0.9, 0.36, false); }
      // --- водосточные трубы по краям ---
      [0.22, L - 0.22].forEach(function (sx) {
        put('pamet', MET, F('papipe', function () { return [{ geo: new THREE.CylinderGeometry(0.075, 0.075, TOP - 0.3, 8, 1, true), m: M(0, (TOP - 0.3) / 2 + 0.3, 0) }, { geo: new THREE.CylinderGeometry(0.2, 0.08, 0.35, 8), m: M(0, TOP - 0.4, 0) }]; }), sx, 0, DW + 0.26);
        for (let y = 2; y < TOP; y += 2.6) at(sx, y, DW + 0.13, 0.05, 0.05, 0.2, 'pamet', MET);
      });
      // --- надписи «ПАССАЖЪ»: на парапете и над входом ---
      if (K.textTex && X.sc) [[18.25, 'ПАССАЖЪ', 4.4, 0.85, DW + 0.14], [5.32, 'ПАССАЖЪ', 2.8, 0.34, DW + 0.9]].forEach(function (q) {
        const sg = new THREE.Mesh(new THREE.PlaneGeometry(q[2], q[3]), new THREE.MeshBasicMaterial({ map: K.textTex([q[1]], null, '#d9b45e', 512, 96, 74), transparent: true }));
        const px = e.ax + ux * L / 2 + e.nx * (D0 + q[4]), pz = e.az + uz * L / 2 + e.nz * (D0 + q[4]);
        sg.position.set(px, by + q[0], pz); sg.rotation.y = Math.atan2(e.nx, e.nz); sg.name = 'passage-sign'; X.sc.add(sg);
      });
      // --- меши с картами: стена и лепнина (по одному вызову) ---
      if (wallM && orn.wall) { const m = new THREE.Mesh(K.geoMerge(orn.wall), wallM); m.castShadow = true; m.receiveShadow = true; m.name = 'passage-wall'; X.sc.add(m); }
      if (ornM && orn.length) { const m = new THREE.Mesh(K.geoMerge(orn), ornM); m.receiveShadow = true; m.name = 'passage-orn'; X.sc.add(m); }
      if (K.rwSeg) K.rwSeg(e.ax + e.nx * (D0 + DW + 0.2), e.az + e.nz * (D0 + DW + 0.2), e.bx + e.nx * (D0 + DW + 0.2), e.bz + e.nz * (D0 + DW + 0.2), 0, 'building', TOP, e.nx, e.nz);
    });
    RW.passage = built;
  }

  /* --- этап 7.7: проезд под аркой - простенки с полукруглым проёмом на обоих фасадах, свод и стены прохода, коллизия по простенкам.
         Блок арки в OSM поднят на 6,8 м (spb.js рисует его от этой высоты и не ставит ему стен для машины). --- */
  function archPassage(fe, be, by, top, mF, mIn) {
    const R0 = 4, ys = Math.max(1.2, top - 0.4 - R0), N = 14; // проём 8 м, пята свода, сегментов полуокружности
    const face = function (e) {
      const L = e.L, ux = (e.bx - e.ax) / L, uz = (e.bz - e.az) / L, mx = (e.ax + e.bx) / 2, mz = (e.az + e.bz) / 2;
      const sh = new THREE.Shape(); sh.moveTo(-L / 2, 0); sh.lineTo(-R0, 0); sh.lineTo(-R0, ys);
      for (let k = 1; k < N; k++) { const a = Math.PI - Math.PI * k / N; sh.lineTo(Math.cos(a) * R0, ys + Math.sin(a) * R0); }
      sh.lineTo(R0, ys); sh.lineTo(R0, 0); sh.lineTo(L / 2, 0); sh.lineTo(L / 2, top); sh.lineTo(-L / 2, top); sh.closePath();
      const g = new THREE.ShapeGeometry(sh), m = new THREE.Matrix4().makeBasis(new THREE.Vector3(ux, 0, uz), new THREE.Vector3(0, 1, 0), new THREE.Vector3(e.nx, 0, e.nz));
      m.setPosition(mx + e.nx * 0.03, by, mz + e.nz * 0.03); g.applyMatrix4(m); add('lmarch', mF, g, 0, 0, 0);
      // простенки - твёрдые (стена фасада по обе стороны проёма)
      if (K.rwSeg) [[-L / 2, -R0], [R0, L / 2]].forEach(function (q) { K.rwSeg(mx + ux * q[0], mz + uz * q[0], mx + ux * q[1], mz + uz * q[1], 0, 'building', top, e.nx, e.nz); });
      return { mx: mx, mz: mz, ux: ux, uz: uz };
    };
    const F = face(fe), B = face(be);
    // проход: ось от фасада к фасаду; стены по краям проёма и свод - смотрят внутрь
    const ax = F.mx, az = F.mz, bx2 = B.mx, bz2 = B.mz, d = Math.hypot(bx2 - ax, bz2 - az), dx = (bx2 - ax) / d, dz = (bz2 - az) / d, sx = -dz, sz = dx;
    const P = [], NN = [], I = [], quad = function (p0, p1, p2, p3, n) { const o = P.length / 3; [p0, p1, p2, p3].forEach(function (q) { P.push(q[0], q[1], q[2]); NN.push(n[0], n[1], n[2]); }); I.push(o, o + 1, o + 2, o, o + 2, o + 3); };
    const pt = function (s, y, t) { return [ax + sx * s + dx * t, by + y, az + sz * s + dz * t]; };
    const ring = []; ring.push([-R0, 0]); for (let k = 0; k <= N; k++) { const a = Math.PI - Math.PI * k / N; ring.push([Math.cos(a) * R0, ys + Math.sin(a) * R0]); } ring.push([R0, 0]);
    for (let k = 0; k + 1 < ring.length; k++) {
      const a = ring[k], b = ring[k + 1], mxs = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
      let nx2 = -(b[1] - a[1]), ny2 = b[0] - a[0]; const nl = Math.hypot(nx2, ny2) || 1; nx2 /= nl; ny2 /= nl; // нормаль внутрь прохода
      if (nx2 * -mxs + ny2 * (ys - my) < 0) { nx2 = -nx2; ny2 = -ny2; }
      const n = [sx * nx2, ny2, sz * nx2];
      // обход против часовой при взгляде изнутри
      const q0 = pt(a[0], a[1], 0), q1 = pt(b[0], b[1], 0), q2 = pt(b[0], b[1], d), q3 = pt(a[0], a[1], d);
      const e1 = [q1[0] - q0[0], q1[1] - q0[1], q1[2] - q0[2]], e2 = [q3[0] - q0[0], q3[1] - q0[1], q3[2] - q0[2]];
      const cr = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
      if (cr[0] * n[0] + cr[1] * n[1] + cr[2] * n[2] > 0) quad(q0, q1, q2, q3, n); else quad(q0, q3, q2, q1, n);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(NN, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(P.length / 3 * 2).fill(0), 2)); g.setIndex(I); add('lmarchin', mIn, g, 0, 0, 0);
    if (K.rwSeg) [-R0, R0].forEach(function (s) { K.rwSeg(ax + sx * s, az + sz * s, ax + sx * s + dx * d, az + sz * s + dz * d, 0.3, 'parapet', top); }); // стены прохода
  }

  /* --- Главный штаб: жёлтое здание, арка с колоннами и колесницей Славы --- */
  const arch = byName['Арка Главного штаба'], col = monBy['Александровская колонна'];
  if (arch) {
    const ac = cen(arch.rings[0]);
    S.b.forEach(function (o) {
      if (!(o.n && /Главн(ый|ого) штаб/.test(o.n)) && !(o.k === 'government' && Math.hypot(cen(o.rings[0])[0] - ac[0], cen(o.rings[0])[1] - ac[1]) < 260)) return;
      o.c = '#e8c46e'; o.rc = '#6a6158'; o.h = Math.max(o.h || 0, 22);
    });
    const H = arch.h = 26, by = X.base(ac[0], ac[1]), E = X.outEdges([arch.rings[0]]), tgt = col ? [col.x, col.z] : [ac[0] - 60, ac[1] - 60];
    let fe = null, fs = -1e9; E.forEach(function (e) { const mx = (e.ax + e.bx) / 2, mz = (e.az + e.bz) / 2, d = Math.hypot(tgt[0] - mx, tgt[1] - mz), s = ((tgt[0] - mx) * e.nx + (tgt[1] - mz) * e.nz) / d * Math.min(e.L, 24); if (s > fs) { fs = s; fe = e; } });
    let be = null, bs = 1e9; E.forEach(function (e) { const s = e.nx * fe.nx + e.nz * fe.nz; if (s < bs) { bs = s; be = e; } });
    const YEL = ST('#e8c46e');
    archPassage(fe, be, by, arch.m || 6.8, YEL, ST('#b59a5a'));
    [fe, be].forEach(function (e, i) {
      const mx = (e.ax + e.bx) / 2, mz = (e.az + e.bz) / 2, ry = Math.atan2(e.nx, e.nz), w = Math.min(14, e.L * 0.5);
      // этап 7.7: проём настоящий - блок арки поднят на 6,8 м (spb.js: корпус над проездом), под ним проезд на Дворцовую
      if (i) return;
      const ang = -Math.atan2(e.bz - e.az, e.bx - e.ax), ux = (e.bx - e.ax) / e.L, uz = (e.bz - e.az) / e.L;
      [-1, 1].forEach(function (s) { [w / 2 + 1.4, w / 2 + 3.4].forEach(function (o) { const px = mx + ux * o * s + e.nx * 1.0, pz = mz + uz * o * s + e.nz * 1.0; add('stcol', WHITE, F('gscol', function () { return colP(0.6, H * 0.72, 12); }), px, by + 1.0, pz); if (K.rwSeg) { K.rwSeg(px - 0.55, pz, px + 0.55, pz, 0.55, 'parapet', H); K.rwSeg(px, pz - 0.55, px, pz + 0.55, 0.55, 'parapet', H); } }); }); // колонны - твёрдые
      chA('lmwp', WHITE, K.unitBox, mx, mz, X.boxM(mx + e.nx * 1.0, by + H * 0.72 + 1.6, mz + e.nz * 1.0, ang, w + 9, 1.4, 2.2)); // антаблемент над колоннами
      chA('lmwp', YEL, K.unitBox, mx, mz, X.boxM(mx + e.nx * 0.4, by + H + 1.5, mz + e.nz * 0.4, ang, w + 8, 3.0, 3.0)); // аттик
      // колесница Славы: шестёрка коней, колесница, крылатая Слава с венком и штандартом, два воина
      const ry2 = Math.atan2(e.nx, e.nz), cx = mx + e.nx * 0.6, cz = mz + e.nz * 0.6, W0 = M(cx, by + H + 3.0, cz, 0, ry2, 0, 1.45);
      const parts = [];
      for (let k = 0; k < 6; k++) parts.push.apply(parts, xf(horseP(), M((k - 2.5) * 0.95, 0, 1.2, k % 2 ? -0.12 : -0.2, (k - 2.5) * 0.05, 0)));
      parts.push(bx(2.6, 1.0, 1.4, 0, 1.1, -0.9), seg([-1.4, 0.75, -1.0], [1.4, 0.75, -1.0], 0.08, 0.08, 6));
      [-1.45, 1.45].forEach(function (x) { parts.push({ geo: new THREE.TorusGeometry(0.7, 0.07, 5, 14), m: M(x, 0.75, -1.0, 0, Math.PI / 2, 0) }); });
      parts.push.apply(parts, xf(angelP(false), M(0, 1.2, -1.1, 0, 0, 0, 1.2)));
      parts.push(seg([0.75, 1.6, -0.9], [0.75, 6.0, -0.9], 0.05, 0.05, 5), { geo: new THREE.TorusGeometry(0.32, 0.06, 5, 12), m: M(0.62, 5.2, -0.8, 0, 0, 0) }, bx(0.7, 0.55, 0.06, 0.75, 6.2, -0.9));
      [-3.3, 3.3].forEach(function (x) { parts.push.apply(parts, xf(manP(1), M(x, 0, 2.2, 0, x > 0 ? -0.4 : 0.4, 0, 1.05))); });
      add('lmbr2', BRONZE2, K.geoMerge(xf(parts, W0)), 0, 0, 0);
    });
  }

  /* --- Александровская колонна: ступени, постамент с бронзовыми барельефами и орлами, гранитный ствол 25,6 м,
         бронзовая капитель, ангел с крестом (размеры и высоты - по 3D-частям OSM) --- */
  if (col) {
    const x = col.x, z = col.z, by = X.base(x, z) - 0.1, ry = -53.5 * Math.PI / 180;
    const GR = ST('#9a8178'), PED = PO('#8a5d53'), SH = PO('#b28273');
    const sq = function (key, m, s, y0, y1) { add(key, m, ubox().clone().scale(s, y1 - y0, s), x, by + (y0 + y1) / 2, z, ry); };
    sq('lmalx', GR, 10.15, 0, 0.5); sq('lmalx', GR, 9.15, 0.5, 1.0); sq('lmalx', GR, 8.13, 1.0, 1.5);
    sq('lmalx', GR, 6.3, 1.5, 3.45); sq('lmalx', PED, 6.0, 3.45, 5.04); sq('lmalx', PED, 5.05, 5.04, 7.81);
    sq('lmalx', GR, 6.3, 7.81, 8.21); sq('lmalx', PED, 5.7, 8.21, 9.0); sq('lmalx', GR, 5.05, 9.0, 9.79);
    for (let k = 0; k < 4; k++) { // барельефы, гирлянды и орлы
      const a = ry + k * Math.PI / 2, fx = Math.sin(a), fz = Math.cos(a);
      add('lmbr2', BRONZE2, ubox().clone().scale(4.1, 2.1, 0.16), x + fx * 2.55, by + 6.42, z + fz * 2.55, a);
      add('lmbr2', BRONZE2, ubox().clone().scale(4.6, 0.35, 0.12), x + fx * 2.88, by + 8.6, z + fz * 2.88, a);
      const ca = a + Math.PI / 4, ex = x + Math.sin(ca) * 4.1, ez = z + Math.cos(ca) * 4.1;
      add('lmbr2', BRONZE2, F('eagle', eagleP), ex, by + 8.21, ez, ca);
      const ox = x + fx * 5.9, oz = z + fz * 5.9; // гранитные тумбы вокруг
      add('lmalx', GR, ubox().clone().scale(1.0, 1.25, 1.0), ox, by + 0.62, oz, ry); add('lmalx', GR, X.capGeo(3, 0.7, 0.7, 0, 0.5), ox, by + 1.25, oz);
    }
    add('lmbr2', BRONZE2, new THREE.TorusGeometry(1.95, 0.3, 6, 28).rotateX(Math.PI / 2), x, by + 10.1, z); // бронзовая гирлянда у базы
    add('lmshaft', SH, lathe([[1.9, 0], [1.9, 0.25], [1.76, 0.45], [1.75, 4], [1.74, 9], [1.69, 16], [1.62, 22], [1.58, 25.6], [1.66, 25.85], [0, 25.86]], 28), x, by + 10.25, z);
    add('lmbr2', BRONZE2, lathe([[1.6, 0], [1.95, 0.25], [2.2, 0.55], [0, 0.56]], 20), x, by + 35.6, z); // эхин капители
    sq('lmbr2', BRONZE2, 5.05, 36.07, 37.25); // абака
    add('lmbr2', BRONZE2, new THREE.CylinderGeometry(1.47, 1.47, 1.73, 20), x, by + 38.11, z);
    add('lmbr2', BRONZE2, new THREE.CylinderGeometry(1.76, 1.76, 0.25, 20), x, by + 39.1, z);
    add('lmbr2', BRONZE2, X.capGeo(1, 1.47, 1.47, 0, 1.73), x, by + 39.23, z);
    const wpc = wp ? cen(wp.rings[0]) : [x, z - 100];
    add('lmbr2', BRONZE2, F('angel1', function () { return angelP(true); }), x, by + 40.9, z, Math.atan2(wpc[0] - x, wpc[1] - z));
    K.rwCircle(x, z, 5.6, 'statue', 50); block.push([x, z, 9]);
    S.column = [x, z];
  }

  /* --- обелиск «Городу-герою Ленинграду» на площади Восстания: гранитный ствол, бронза внизу, золотая звезда --- */
  const ob = monBy['Обелиск «Городу-Герою Ленинграду»'];
  if (ob) {
    const x = ob.x, z = ob.z, by = X.base(x, z) - 0.1, ry = -86 * Math.PI / 180, gm = PO('#7a625d'), G2 = ST('#8c827c');
    add('lmob', G2, ubox().clone().scale(16.1, 0.2, 15.2), x, by + 0.1, z, ry); add('lmob', G2, ubox().clone().scale(12.4, 0.4, 11.9), x, by + 0.2, z, ry);
    add('lmob', G2, ubox().clone().scale(9.0, 1.0, 8.5), x, by + 0.5, z, ry);
    add('lmob', gm, ubox().clone().scale(3.3, 8.0, 3.3), x, by + 5.0, z, ry);
    const sh = new THREE.CylinderGeometry(1.1, 1.92, 25.2, 4, 1).rotateY(Math.PI / 4); // квадратный ствол с утонением
    add('lmob', gm, sh, x, by + 9.0 + 12.6, z, ry); add('lmob', gm, new THREE.ConeGeometry(1.12, 0.9, 4).rotateY(Math.PI / 4), x, by + 34.65, z, ry);
    for (let k = 0; k < 4; k++) { // бронза: лавровые ветви и медаль
      const a = ry + k * Math.PI / 2, fx = Math.sin(a), fz = Math.cos(a);
      add('lmbr2', BRONZE2, new THREE.TorusGeometry(0.95, 0.12, 5, 16), x + fx * 1.7, by + 6.2, z + fz * 1.7, a);
      add('lmgold', GOLD, starGeo(0.42, 0.18, 0.08), x + fx * 1.72, by + 6.2, z + fz * 1.72, a);
    }
    const star = starGeo(1.05, 0.45, 0.28);
    add('lmgold', GOLD, star, x, by + 36.0, z, ry); add('lmgold', GOLD, star, x, by + 36.0, z, ry + Math.PI / 2);
    K.rwCircle(x, z, 4.7, 'statue', 40); block.push([x, z, 8]);
  }

  /* --- Ростральная колонна на Стрелке: красный ствол, четыре яруса ростр, якоря, сидящие фигуры, треножник --- */
  const rc = monBy['Ростральная колонна'];
  if (rc) {
    const x = rc.x, z = rc.z, by = X.base(x, z) - 0.1, GS = ST('#b9b0a6'), RED = ST('#a3432f'), BR = BZ('#585b48');
    add('lmros', GS, new THREE.BoxGeometry(9, 1.8, 9), x, by + 0.9, z); add('lmros', GS, new THREE.BoxGeometry(9.6, 0.4, 9.6), x, by + 2.0, z);
    add('lmros', GS, new THREE.BoxGeometry(7, 3.8, 7), x, by + 4.1, z); add('lmros', GS, new THREE.BoxGeometry(7.6, 0.35, 7.6), x, by + 6.18, z);
    add('lmros', GS, new THREE.BoxGeometry(4.6, 0.5, 4.6), x, by + 6.6, z);
    add('lmrosr', RED, lathe([[1.8, 0], [1.75, 0.4], [1.72, 6], [1.62, 13], [1.52, 19.4], [0, 19.41]], 20), x, by + 6.85, z);
    const prow = fig(K, 'prow', function () { return [{ geo: prowGeo(), m: M(0, 0, 0) }, ball([2.7, 0.35, 0], 0.22)]; });
    for (let t = 0; t < 4; t++) for (let k = 0; k < 4; k++) { // ростры
      const a = k * Math.PI / 2 + (t % 2) * Math.PI / 4, y = by + 9.6 + t * 4.3, r = 1.66 - t * 0.05;
      add('lmbr', BR, prow, x + Math.cos(a) * r, y, z - Math.sin(a) * r, a);
    }
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4; add('lmbr', BR, F('anchor', anchorP), x + Math.cos(a) * 2.0, by + 6.9, z - Math.sin(a) * 2.0, a + Math.PI / 2); }
    add('lmbr', BR, lathe([[1.5, 0], [2.0, 0.45], [2.15, 0.75], [0, 0.76]], 16), x, by + 26.2, z);
    add('lmbr', BR, new THREE.BoxGeometry(4.0, 0.45, 4.0), x, by + 27.2, z);
    const tri = []; for (let k = 0; k < 3; k++) { const a = k * Math.PI * 2 / 3; tri.push(seg([Math.cos(a) * 1.3, 0, Math.sin(a) * 1.3], [Math.cos(a) * 0.55, 3.0, Math.sin(a) * 0.55], 0.12, 0.09, 6)); }
    tri.push({ geo: lathe([[0, 0], [0.9, 0.05], [1.5, 0.5], [1.62, 0.9], [1.3, 1.0], [0, 0.95]], 16), m: M(0, 3.0, 0) });
    add('lmbr', BR, K.geoMerge(tri), x, by + 27.45, z);
    // две сидящие фигуры на своих постаментах - по сторонам, к Неве
    [0, Math.PI].forEach(function (a0) {
      const a = a0 + Math.PI / 4, px = x + Math.sin(a) * 6.0, pz = z + Math.cos(a) * 6.0;
      add('lmros', GS, new THREE.BoxGeometry(3.7, 1.85, 3.7), px, by + 0.92, pz, a);
      add('lmros', GS, F('seated', seatedP), px, by + 1.85, pz, a);
    });
    K.rwCircle(x, z, 6.2, 'statue', 35); block.push([x, z, 10]);
  }

  /* --- Соборная мечеть: серый гранит, стрельчатые окна, бирюзовый пояс, портал, ребристый купол, два минарета --- */
  const mq = byName['Соборная мечеть'];
  if (mq) {
    const ring = mq.rings[0], c = cen(ring), E = X.outEdges([ring]), H = Math.min(mq.h || 22, 20), by = X.base(c[0], c[1]);
    const GRY = ST('#7d8186'), TURQ = PO('#2aa3b8'), BLUE = PO('#1d4f86'), DGL = GL('#1b2c44');
    const mp = S.parts.filter(function (p) { return p.pn === 'Соборная мечеть'; });
    mp.forEach(function (p) { p.skip = true; });
    add('pw#7d8186', GRY, X.wallsGeo(E, c[0], c[1], 0, H, 1, 0), c[0], 0, c[1]);
    add('pr#5d6160', K.matC('#5d6160', 0.5, 0.4), X.shapeGeo([ring], H, c[0], c[1]), c[0], 0, c[1]);
    E.forEach(function (e) {
      if (e.L < 2) return;
      const mx = (e.ax + e.bx) / 2, mz = (e.az + e.bz) / 2, ang = -Math.atan2(e.bz - e.az, e.bx - e.ax), ry = Math.atan2(e.nx, e.nz);
      chA('lmmq', TURQ, K.unitBox, mx, mz, X.boxM(mx + e.nx * 0.12, H - 1.6, mz + e.nz * 0.12, ang, e.L + 0.25, 1.8, 0.3)); // майоликовый пояс
      chA('lmmq', GRY, K.unitBox, mx, mz, X.boxM(mx + e.nx * 0.2, H - 0.3, mz + e.nz * 0.2, ang, e.L + 0.4, 0.6, 0.5));
      const n = Math.floor((e.L - 1.5) / 4.6);
      for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, px = e.ax + (e.bx - e.ax) * t + e.nx * 0.06, pz = e.az + (e.bz - e.az) * t + e.nz * 0.06; chA('stwin', DGL, pointedGeo(), px, pz, M(px, by + 3.5, pz, 0, ry, 0, 1.7, 4.4, 1)); }
    });
    // портал (пештак) - к Кронверкскому проспекту
    const kp = RW.roads.filter(function (r) { return r.name === 'Кронверкский проспект'; }), rp = X.roadPoint ? X.roadPoint(kp.length ? kp : RW.roads, c[0], c[1]) : null;
    let pe = E[0], ps = -1e9;
    if (rp) E.forEach(function (e) { const mx = (e.ax + e.bx) / 2, mz = (e.az + e.bz) / 2, d = Math.hypot(rp.x - mx, rp.z - mz) || 1, s = ((rp.x - mx) * e.nx + (rp.z - mz) * e.nz) / d + Math.min(e.L, 20) * 0.01; if (s > ps) { ps = s; pe = e; } });
    { const e = pe, mx = (e.ax + e.bx) / 2 + e.nx * 1.6, mz = (e.az + e.bz) / 2 + e.nz * 1.6, ry = Math.atan2(e.nx, e.nz), ang = -Math.atan2(e.bz - e.az, e.bx - e.ax), PW = Math.min(16, e.L * 0.7);
      chA('lmmq', GRY, K.unitBox, mx, mz, X.boxM(mx, by + 13, mz, ang, PW, 26, 3.2));
      chA('lmmq', TURQ, K.unitBox, mx, mz, X.boxM(mx + e.nx * 1.62, by + 13.5, mz + e.nz * 1.62, ang, PW - 1.6, 23, 0.06));
      add('lmmqb', BLUE, pointedGeo().clone().scale(PW * 0.55, 9.5, 1), mx + e.nx * 1.7, by + 1.0, mz + e.nz * 1.7, ry);
      [-1, 1].forEach(function (s) { const ux = (e.bx - e.ax) / e.L, uz = (e.bz - e.az) / e.L, px = mx + ux * s * PW / 2, pz = mz + uz * s * PW / 2; add('lmmq', GRY, new THREE.CylinderGeometry(0.75, 0.85, 28, 10), px, by + 14, pz); add('lmmq', TURQ, X.capGeo(1, 0.9, 0.9, 0, 1.6), px, by + 28, pz); });
    }
    // купол на барабане
    const dp = mp.filter(function (p) { const b2 = bb(p.rings[0]); return b2[2] - b2[0] > 10; })[0], dc = dp ? cen(dp.rings[0]) : c;
    const dw = dp ? Math.min(bb(dp.rings[0])[2] - bb(dp.rings[0])[0], bb(dp.rings[0])[3] - bb(dp.rings[0])[1]) / 2 : 8, dTop = dp ? dp.h : 39;
    add('pw#7d8186', GRY, new THREE.CylinderGeometry(dw * 0.82, dw * 0.86, 6, 24, 1, true), dc[0], H + 3, dc[1]);
    add('lmmq', TURQ, new THREE.CylinderGeometry(dw * 0.84, dw * 0.84, 1.4, 24, 1, true), dc[0], H + 5.2, dc[1]);
    const dwg = pointedGeo().clone().scale(1.2, 1.6, 1);
    for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2, px = dc[0] + Math.sin(a) * dw * 0.83, pz = dc[1] + Math.cos(a) * dw * 0.83; add('lmmqw', DGL, dwg, px, by + H + 0.6, pz, a); }
    const dome = paint(ribDome(dw * 0.84, Math.max(8, dTop - H - 6), 24), function (px, py, pz) { const f = Math.atan2(pz, px) / (Math.PI * 2) * 24; return (Math.floor(f + 0.5) & 1) ? cc('#2ea9be') : cc('#2194ab'); });
    add('lmvc', vcM, dome, dc[0], H + 6, dc[1]);
    const tipY = H + 6 + Math.max(8, dTop - H - 6);
    add('lmgold', GOLD, new THREE.CylinderGeometry(0.08, 0.16, 2.4, 6), dc[0], tipY + 1.0, dc[1]);
    add('lmgold', GOLD, crescentGeo(0.7, 0.12), dc[0], tipY + 2.6, dc[1], Math.atan2(c[0] - dc[0], c[1] - dc[1]));
    // минареты (49 м): ствол, бирюзовые пояса, балкон, фонарь, голубой купол с полумесяцем
    mp.filter(function (p) { const b2 = bb(p.rings[0]); return b2[2] - b2[0] < 9; }).forEach(function (p) {
      const m = cen(p.rings[0]), top = p.h || 48, r = Math.max(1.6, Math.min(2.4, (bb(p.rings[0])[2] - bb(p.rings[0])[0]) / 2 * 0.8));
      add('lmmq', GRY, new THREE.CylinderGeometry(r * 0.9, r, top - 12, 12), m[0], by + (top - 12) / 2, m[1]);
      [0.35, 0.6].forEach(function (f) { add('lmmq', TURQ, new THREE.CylinderGeometry(r * 0.96, r * 0.96, 1.2, 12, 1, true), m[0], by + (top - 12) * f, m[1]); });
      add('lmmq', GRY, new THREE.CylinderGeometry(r * 1.5, r * 0.9, 1.2, 12), m[0], by + top - 11.4, m[1]); // балкон
      add('lmmq', TURQ, new THREE.CylinderGeometry(r * 1.5, r * 1.5, 0.9, 12, 1, true), m[0], by + top - 10.4, m[1]);
      add('lmmq', GRY, new THREE.CylinderGeometry(r * 0.75, r * 0.8, 5, 10), m[0], by + top - 7.5, m[1]);
      add('lmmq', TURQ, X.capGeo(2, r * 0.95, r * 0.95, 0, 4.6), m[0], by + top - 5, m[1]);
      add('lmgold', GOLD, crescentGeo(0.45, 0.1), m[0], by + top + 0.2, m[1], Math.atan2(c[0] - m[0], c[1] - m[1]));
    });
    done.add(mq);
  }

  /* --- Марсово поле: гранитная площадка и стенки мемориала «Борцам революции», вечный огонь --- */
  (S.mp || []).forEach(function (p) { const b2 = bb(p[0]), cx = (b2[0] + b2[2]) / 2, cz = (b2[1] + b2[3]) / 2; chA('slabmem', X.MT.land, X.shapeGeo(p, SW + 0.03, 0, 0), cx, cz); });
  (S.mw || []).forEach(function (w) {
    const r = w.rings, E = X.outEdges(r), c = cen(r[0]), h = SW + (w.h || 2.6), GW = PO('#6d5550');
    // три уступа: каждый следующий - к центру стенки (стенки мемориала сложены террасами из гранитных блоков)
    [[0, 0.45, 1], [0.45, 0.8, 0.93], [0.8, 1, 0.86]].forEach(function (q) {
      const rr = r.map(function (ring) { return ring.map(function (pt) { return [c[0] + (pt[0] - c[0]) * q[2], c[1] + (pt[1] - c[1]) * q[2]]; }); }), E2 = X.outEdges(rr);
      add('lmmw', GW, X.wallsGeo(E2, c[0], c[1], h * q[0], h * q[1], 1, 0), c[0], 0, c[1]);
      add('lmmw', GW, X.shapeGeo(rr, h * q[1], c[0], c[1]), c[0], 0, c[1]);
    });
    E.forEach(function (e) { K.rwSeg(e.ax, e.az, e.bx, e.bz, 0, 'building', h + 0.5, e.nx, e.nz); });
    block.push([c[0], c[1], 14]);
  });
  S.flames = [];
  (S.st || []).forEach(function (o) {
    if (o.t !== 'f') return;
    const by = X.base(o.x, o.z), GW = PO('#6c5a55');
    add('lmmw', GW, starGeo(2.4, 1.15, 0.45).rotateX(-Math.PI / 2), o.x, by + 0.22, o.z);
    add('lmbr', BRONZE, lathe([[0, 0], [0.7, 0], [0.75, 0.3], [0.55, 0.45], [0, 0.46]], 16), o.x, by + 0.45, o.z);
    const fl = new THREE.Group(), cols = [[3.2, 1.3, 0.35], [2.6, 0.7, 0.12], [1.6, 1.4, 0.9]];
    cols.forEach(function (cl, i) {
      const m = new THREE.Mesh(new THREE.ConeGeometry(0.42 - i * 0.1, 1.7 - i * 0.35, 8, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color(cl[0], cl[1], cl[2]), transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
      m.position.y = (1.7 - i * 0.35) / 2; fl.add(m);
      if (!i) { m.userData.fl = fl; m.onBeforeRender = flameTick; } // функция - вне этой области: замыкание здесь держало бы в памяти все данные сборки карты
    });
    fl.position.set(o.x, by + 0.85, o.z); X.sc.add(fl);
    K.rwCircle(o.x, o.z, 2.6, 'statue', 2); block.push([o.x, o.z, 4]);
    S.flames.push([o.x, o.z]);
  });

  /* --- памятники (OSM: статуи, бюсты, скульптуры): гранитный постамент и бронзовая фигура лицом к улице --- */
  const PG = PO('#6e5f59');
  (S.st || []).forEach(function (o) {
    if (o.t === 'f' || (col && Math.hypot(o.x - col.x, o.z - col.z) < 8)) return;
    const n = o.n || '', by = X.base(o.x, o.z), ry = face(o.x, o.z);
    const big = /Екатерин/.test(n), eq = /^Пётр I$|Александру III/.test(n), car = /броневик/.test(n);
    let ph = o.t === 'b' ? 1.7 : (o.t === 'c' ? 0.45 : 2.6), fs = o.t === 'b' ? 1.25 : (o.t === 'c' ? 1.0 : 1.55);
    if (o.h && o.t !== 'c') { ph = Math.max(0.8, o.h * 0.55); fs = Math.max(0.9, o.h * 0.45 / (o.t === 'b' ? 0.75 : 1.95)); }
    if (big) { ph = 7; fs = 2.3; } if (eq) { ph = 3.6; fs = 1.35; }
    const pw = big ? 4.4 : (eq ? 2.3 : (o.t === 'b' ? 0.95 : (o.t === 'c' ? 1.3 : 1.7 * Math.min(1.4, fs / 1.55)))), pd = eq ? 4.2 : pw;
    const P = [];
    if (car) { // Ленин на броневике: постамент-броневик
      P.push(bx(2.6, 1.6, 5.2, 0, 1.2, 0), bx(2.2, 0.9, 2.6, 0, 2.45, -0.4), seg([0, 2.6, -0.4], [0, 3.3, -0.4], 0.55, 0.5, 10), bx(2.9, 0.4, 5.6, 0, 0.2, 0));
      [-1.4, 1.4].forEach(function (s) { [-1.6, 1.6].forEach(function (zz) { P.push({ geo: new THREE.CylinderGeometry(0.55, 0.55, 0.35, 12).rotateZ(Math.PI / 2), m: M(s, 0.55, zz) }); }); });
      P.push.apply(P, xf(manP(1), M(0, 3.3, -0.4, 0, 0, 0, 1.6)));
      add('lmbr', BRONZE, K.geoMerge(P), o.x, by, o.z, ry); K.rwCircle(o.x, o.z, 2.8, 'statue', 6); block.push([o.x, o.z, 5]);
      return;
    }
    if (big) addM('lmped', PG, F('pedbig', function () { return [{ geo: new THREE.CylinderGeometry(0.62, 0.75, 1, 8), m: M(0, 0.5, 0) }, { geo: new THREE.CylinderGeometry(0.95, 1, 0.115, 8), m: M(0, 0.057, 0) }]; }), M(o.x, by, o.z, 0, ry, 0, pw, ph, pw));
    else addM('lmped', PG, F('ped', function () { return [bx(1.3, 0.13, 1.3, 0, 0.065, 0), bx(1, 0.74, 1, 0, 0.5, 0), bx(1.2, 0.13, 1.2, 0, 0.935, 0)]; }), M(o.x, by, o.z, 0, ry, 0, pw, ph, pd));
    const pose = /Пушкин|Ленин|Ломоносов|Кутузов/.test(n) ? 1 : (n.length % 3 === 1 ? 2 : 0);
    const fg = eq ? F('equestrian', function () { return horseP().concat(riderP()); }) : (o.t === 'b' ? F('bust', bustP) : F('man' + pose, function () { return manP(pose); }));
    addM('lmbr', BRONZE, fg, M(o.x, by + ph, o.z, 0, ry, 0, fs));
    if (big) for (let k = 0; k < 9; k++) { // сподвижники вокруг постамента - на нижнем уступе
      const a = ry + (k + 0.5) / 9 * Math.PI * 2;
      addM('lmbr', BRONZE, F('man' + (k % 3), function () { return manP(k % 3); }), M(o.x + Math.sin(a) * pw * 0.86, by + 0.8, o.z + Math.cos(a) * pw * 0.86, 0, a, 0, 1.2));
    }
    K.rwCircle(o.x, o.z, Math.max(pw, pd) * 0.62 + 0.3, 'statue', ph + 2); block.push([o.x, o.z, Math.max(pw, pd) + 1.5]);
  });

  /* --- фонтаны: гранитная чаша с бортиком, вода, струи --- */
  const WATER = K.mat('#173a52', { roughness: 0.05, metalness: 0.1 });
  const JET = K.mat('#e4f4ff', { roughness: 0.2, transparent: true, opacity: 0.55, emissive: '#5f97bf', emissiveIntensity: 0.5, depthWrite: false });
  const jetG = lathe([[0.32, 0], [0.18, 0.8], [0.1, 2.2], [0.03, 3.0], [0, 3.05]], 10);
  (S.fn || []).forEach(function (f) {
    if (f.rings) {
      const r = f.rings, E = X.outEdges([r[0]]), c = cen(r[0]), by = X.base(c[0], c[1]), b2 = bb(r[0]), A = (b2[2] - b2[0]) * (b2[3] - b2[1]);
      add('lmfn', GRANITE, X.wallsGeo(E, c[0], c[1], by - 0.1, by + 0.55, 1, 0), c[0], 0, c[1]);
      add('lmfnw', WATER, X.shapeGeo([r[0]], by + 0.38, c[0], c[1]), c[0], 0, c[1]);
      E.forEach(function (e) {
        const mx = (e.ax + e.bx) / 2, mz = (e.az + e.bz) / 2;
        chA('lmfnr', GRANITE, K.unitBox, mx, mz, X.boxM(mx - e.nx * 0.18, by + 0.55, mz - e.nz * 0.18, -Math.atan2(e.bz - e.az, e.bx - e.ax), e.L + 0.3, 0.14, 0.42));
        K.rwSeg(e.ax, e.az, e.bx, e.bz, 0.25, 'parapet', by + 0.6);
      });
      if (A > 12 && lod) add('lmjet', JET, jetG, c[0], by + 0.38, c[1], 0);
      block.push([c[0], c[1], Math.max(b2[2] - b2[0], b2[3] - b2[1]) / 2 + 2]);
    } else {
      const by = X.base(f.x, f.z), r = f.r || 2.2;
      add('lmfn', GRANITE, new THREE.CylinderGeometry(r, r + 0.1, 0.6, 20, 1, true), f.x, by + 0.2, f.z);
      add('lmfn', GRANITE, new THREE.TorusGeometry(r - 0.05, 0.14, 5, 24).rotateX(Math.PI / 2), f.x, by + 0.5, f.z);
      add('lmfnw', WATER, new THREE.CircleGeometry(r - 0.1, 20).rotateX(-Math.PI / 2), f.x, by + 0.36, f.z);
      add('lmfn', GRANITE, lathe([[0.5, 0], [0.3, 0.6], [0.9, 1.1], [0.95, 1.25], [0, 1.26]], 12), f.x, by + 0.36, f.z);
      if (lod) add('lmjet', JET, jetG, f.x, by + 1.6, f.z, 0);
      K.rwCircle(f.x, f.z, r + 0.1, 'statue', 1.5); block.push([f.x, f.z, r + 2]);
    }
  });

  /* --- кони Клодта на Аничковом мосту --- */
  const an = bridge('Аничков мост');
  if (an.length) {
    const P = []; an.forEach(function (r) { P.push(r.pts[0], r.pts[r.pts.length - 1]); });
    const c = cen(P); let a = P[0], b = P[1], md = 0;
    P.forEach(function (p) { P.forEach(function (q) { const d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (d > md) { md = d; a = p; b = q; } }); });
    const ux = (b[0] - a[0]) / md, uz = (b[1] - a[1]) / md, w = Math.max.apply(null, an.map(function (r) { return r.w; }));
    let span = 0; an.forEach(function (r) { r.pts.forEach(function (p) { span = Math.max(span, Math.abs((p[0] - c[0]) * -uz + (p[1] - c[1]) * ux)); }); });
    const half = md / 2 + 2, side = span + w / 2 + 1.8;
    [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(function (s, i) {
      const x = c[0] + ux * half * s[0] - uz * side * s[1], z = c[1] + uz * half * s[0] + ux * side * s[1], ry = Math.atan2(ux * s[0], uz * s[0]);
      add('lmgr', GRANITE, new THREE.BoxGeometry(2.2, 2.2, 4.4), x, 1.1, z, ry);
      // вздыбленный конь и укротитель
      const parts = xf(horseP(), M(0, 0.35 + (i % 2 ? 0.2 : 0.45), 0.25, i % 2 ? -0.38 : -0.55, 0, 0, 1.25));
      parts.push.apply(parts, xf(manP(i % 2 ? 1 : 0), M(0.75, 0, -0.6, 0, -0.5, i % 2 ? 0.25 : 0.4, 1.1)));
      add('lmbr', BRONZE, K.geoMerge(parts), x, 2.2, z, ry);
      K.rwCircle(x, z, 1.6, 'statue', 6);
    });
  }

  // места для надписей «где я»
  S.places = [];
  PLACES.forEach(function (P) {
    let c = null;
    if (P.b && byName[P.b]) c = cen(byName[P.b].rings[0]);
    else if (P.p && partBy[P.p]) c = cen(partBy[P.p].rings[0]);
    else if (P.m && monBy[P.m]) c = [monBy[P.m].x, monBy[P.m].z];
    else if (P.f && S.flames.length) c = S.flames[0];
    else if (P.br) { const L = bridge(P.br); if (L.length) { const pts = []; L.forEach(function (r) { r.pts.forEach(function (p) { pts.push(p); }); }); c = cen(pts); } }
    else if (P.ll) c = ll(P.ll[0], P.ll[1]);
    if (c) S.places.push({ n: P.n, x: c[0], z: c[1], r: P.r });
  });
  return { done: done, win: win, cross: cross };
}
/** Пламя вечного огня колышется (вызывается при отрисовке, this - первый конус пламени). */
function flameTick() { const fl = this.userData.fl, t = performance.now() / 1000; fl.scale.set(1 + 0.08 * Math.sin(t * 13), 1 + 0.18 * Math.sin(t * 9.7) + 0.08 * Math.sin(t * 23.0), 1 + 0.08 * Math.cos(t * 11)); fl.rotation.y = t * 0.8; fl.updateMatrixWorld(true); }
/** Фигуры кэшируются: одна геометрия на все экземпляры. */
const FIG = {};
const PASS_TEX = {}; // 7.14: текстуры Пассажа по размеру - считаются один раз
function fig(K, key, fn) { return FIG[key] || (FIG[key] = K.geoMerge(fn())); }
