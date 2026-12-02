// Карта центра Петербурга (этап 2.5). Данные - src/assets/map/spb.json (скрипт tools/map/osm_spb.py,
// © участники OpenStreetMap, ODbL). Масштаб 1:1, круг радиусом 1935 м: от площади Восстания по Невскому
// до Адмиралтейства и через Неву до «Горьковской». Координаты: x - восток, z - юг (север = -z).
//
// Модуль заполняет те же структуры RW, что и старая карта (дороги -> граф, коллизии, точки), поэтому полиция,
// трафик, пакеты и остальная логика игры работают как раньше. Что здесь нового:
//  - вода и дома - растры 2 м (S.wg - вода, S.hg - высота дома): «в воде ли», «на крыше ли», «в доме ли»;
//  - стены домов - односторонние отрезки (коллизия rwSeg с нормалью наружу), парапеты и перила - двусторонние;
//  - мелкие повторяющиеся детали (парапеты, мосты, сады) склеиваются кусками по 256 м.
import * as THREE from 'three';
import { assetLog, assetBytes } from '../core/assetlog.js';
import mapUrl from '../assets/map/spb.json?url';
import { buildLandmarks } from './landmarks.js';

export function loadSpb() {
  const t0 = performance.now();
  return fetch(mapUrl).then(function (r) { if (!r.ok) throw new Error('map ' + r.status); return r.json(); })
    .then(function (d) { assetLog('карта', 'spb.json (центр Петербурга 1:1)', '© участники OpenStreetMap, ODbL', true, { ms: performance.now() - t0, bytes: assetBytes(mapUrl), url: mapUrl }); return d; },
      function (e) { assetLog('карта', 'spb.json', 'OpenStreetMap', false, { url: mapUrl, note: String(e) }); throw e; });
}

const CARK = { primary: 'ave', secondary: 'ave', trunk: 'ave', motorway: 'ave', primary_link: 'st', secondary_link: 'st', trunk_link: 'st',
  tertiary: 'st', tertiary_link: 'st', unclassified: 'st', residential: 'st', living_street: 'st' };
const CHURCH = { cathedral: 1, church: 1, chapel: 1, mosque: 1, synagogue: 1, temple: 1, religious: 1, monastery: 1, shrine: 1 }; // храмы - без окон-квартир
const LATIN = /Лютеран|Базилик|Лурд|Святой Марии|вятой Екатерины|Миссия|Армянск/; // не православные - латинский крест

function dec(a, q) { const o = new Array(a.length >> 1); for (let i = 0, k = 0; i < a.length; i += 2, k++) o[k] = [a[i] / q, a[i + 1] / q]; return o; }
function inRing(x, z, P) { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if (((a[1] > z) !== (b[1] > z)) && (x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0])) c = !c; } return c; }
function inPoly(x, z, rings) { if (!inRing(x, z, rings[0])) return false; for (let k = 1; k < rings.length; k++) if (inRing(x, z, rings[k])) return false; return true; }
function ringArea(P) { let A = 0; for (let i = 0, k = P.length - 1; i < P.length; k = i++) A += P[k][0] * P[i][1] - P[i][0] * P[k][1]; return A / 2; }
function bbox(P) { let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; P.forEach(function (p) { if (p[0] < x0) x0 = p[0]; if (p[0] > x1) x1 = p[0]; if (p[1] < z0) z0 = p[1]; if (p[1] > z1) z1 = p[1]; }); return [x0, z0, x1, z1]; }
function segDist(ax, az, bx, bz, x, z) { const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz, t = L2 > 0 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2)) : 0; return Math.hypot(x - ax - dx * t, z - az - dz * t); }
function h2(a, b) { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); }

/** Заливка многоугольников (чёт-нечет) по клеткам: fill(ряд, первая клетка, последняя) для клеток, чей центр внутри.
    Рёбра сортируются по первому ряду и держатся в списке активных - быстро и на тысячах колец. */
function scanFill(rings, cell, org, n, fill) {
  const E = [];
  rings.forEach(function (P) {
    for (let i = 0, k = P.length - 1; i < P.length; k = i++) {
      const a = P[k], b = P[i]; if (a[1] === b[1]) continue;
      const za = Math.min(a[1], b[1]), zb = Math.max(a[1], b[1]), j0 = Math.max(0, Math.ceil((za - org) / cell - 0.5)), j1 = Math.min(n - 1, Math.floor((zb - org) / cell - 0.5));
      if (j1 >= j0) E.push({ ax: a[0], az: a[1], bx: b[0], bz: b[1], j0: j0, j1: j1 });
    }
  });
  if (!E.length) return;
  E.sort(function (a, b) { return a.j0 - b.j0; });
  const act = [], xs = []; let ptr = 0;
  for (let j = E[0].j0; ptr < E.length || act.length; j++) {
    if (j >= n) break;
    while (ptr < E.length && E[ptr].j0 <= j) act.push(E[ptr++]);
    let w = 0; for (let k = 0; k < act.length; k++) if (act[k].j1 >= j) act[w++] = act[k]; act.length = w;
    if (!act.length) { if (ptr < E.length) j = E[ptr].j0 - 1; continue; }
    const zc = org + (j + 0.5) * cell; xs.length = 0;
    for (let k = 0; k < act.length; k++) { const e = act[k]; if ((e.az > zc) !== (e.bz > zc)) xs.push(e.ax + (zc - e.az) * (e.bx - e.ax) / (e.bz - e.az)); }
    if (xs.length < 2) continue;
    xs.sort(function (a, b) { return a - b; });
    for (let k = 0; k + 1 < xs.length; k += 2) {
      const i0 = Math.max(0, Math.ceil((xs[k] - org) / cell - 0.5)), i1 = Math.min(n - 1, Math.floor((xs[k + 1] - org) / cell - 0.5));
      if (i1 >= i0) fill(j, i0, i1);
    }
  }
}
function bitFill(bits, n1) { return function (j, i0, i1) { for (let i = i0; i <= i1; i++) { const b = j * n1 + i; bits[b >> 3] |= 1 << (b & 7); } }; }
function decD(L, q) { // кольца с дельта-кодированием (этап 2.5б): [x0, z0, dx, dz, ...]
  return (L || []).map(function (p) { return p.map(function (r) { const o = new Array(r.length >> 1); let x = 0, z = 0; for (let i = 0, k = 0; i < r.length; i += 2, k++) { x += r[i]; z += r[i + 1]; o[k] = [x / q, z / q]; } return o; }); }).filter(function (p) { return p[0].length >= 3; });
}
/** Высота тротуара (бордюр): всё, что не проезжая часть, приподнято. */
export const SW = 0.12;

/** Рёбра колец с нормалью наружу из «тела» многоугольника (у дворов-дыр - внутрь двора). */
function outEdges(rings) {
  const E = [];
  rings.forEach(function (P, ri) {
    const s = (ringArea(P) > 0 ? 1 : -1) * (ri ? -1 : 1);
    for (let i = 0; i < P.length; i++) {
      const a = P[i], b = P[(i + 1) % P.length], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
      if (L < 0.2) continue;
      E.push({ ax: a[0], az: a[1], bx: b[0], bz: b[1], nx: s * dz / L, nz: -s * dx / L, L: L });
    }
  });
  return E;
}

/* ---------- геометрия ---------- */
/** Потолок проезда под аркой: та же фигура, что крыша, но смотрит вниз (этап 7.7). */
function underGeo(rings, y) {
  const g = shapeGeo(rings, y), N = g.attributes.normal, ix = g.index;
  for (let i = 0; i < N.count; i++) N.setXYZ(i, 0, -1, 0);
  if (ix) for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i + 1); ix.setX(i + 1, ix.getX(i + 2)); ix.setX(i + 2, a); }
  return g;
}
export const LIFT_M = 4.5; // этап 7.7: нижняя отметка корпуса, под которой проезд
function shapeGeo(rings, y, cx, cz) {
  cx = cx || 0; cz = cz || 0;
  const toV = function (P) { return P.map(function (p) { return new THREE.Vector2(p[0] - cx, -(p[1] - cz)); }); };
  const sh = new THREE.Shape(toV(rings[0]));
  for (let k = 1; k < rings.length; k++) sh.holes.push(new THREE.Path(toV(rings[k])));
  const g = new THREE.ShapeGeometry(sh), P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv;
  for (let i = 0; i < P.count; i++) { const px = P.getX(i), py = P.getY(i); P.setXYZ(i, px, y, -py); N.setXYZ(i, 0, 1, 0); U.setXY(i, px * 0.25, py * 0.25); }
  return g;
}

/** Стены по рёбрам (локально вокруг cx, cz): UV в пролётах (~3,3 м) и этажах, v0 - номер первого этажа. */
function wallsGeo(E, cx, cz, y0, h, floors, v0) {
  const pos = [], nor = [], uv = [], idx = [];
  v0 = v0 || 0;
  E.forEach(function (e) {
    let lx = e.ax, lz = e.az, rx = e.bx, rz = e.bz;
    if ((e.bx - e.ax) * e.nz - (e.bz - e.az) * e.nx < 0) { lx = e.bx; lz = e.bz; rx = e.ax; rz = e.az; } // слева направо, если смотреть снаружи
    const nb = Math.max(1, Math.round(e.L / 3.3)), o = pos.length / 3;
    lx -= cx; rx -= cx; lz -= cz; rz -= cz;
    pos.push(lx, y0, lz, rx, y0, rz, rx, h, rz, lx, h, lz);
    for (let k = 0; k < 4; k++) nor.push(e.nx, 0, e.nz);
    uv.push(0, v0, nb, v0, nb, v0 + floors, 0, v0 + floors);
    idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  return g;
}

/** Бордюр: вертикальная грань от асфальта до тротуара, лицом к проезжей части (нормаль e - наружу из тротуара). */
function curbGeo(e) {
  const g = new THREE.BufferGeometry(), y0 = 0.0, y1 = SW + 0.004;
  let ax = e.ax, az = e.az, bx = e.bx, bz = e.bz;
  if ((bx - ax) * e.nz - (bz - az) * e.nx < 0) { ax = e.bx; az = e.bz; bx = e.ax; bz = e.az; }
  g.setAttribute('position', new THREE.Float32BufferAttribute([ax, y0, az, bx, y0, bz, bx, y1, bz, ax, y1, az], 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute([e.nx, 0, e.nz, e.nx, 0, e.nz, e.nx, 0, e.nz, e.nx, 0, e.nz], 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, e.L, 0, e.L, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]);
  return g;
}

/** 7.17: полосы грязи/сырости на земле (свои куски 256 м, обычные меши - у материала прозрачность и альфа в вершинах).
 *  Куски 768 м (вызовов мало). Полоса вдоль ребра (ax,az)-(bx,bz): от ребра на w в сторону (dx, dz), альфа a0 у ребра -> 0. */
function Strips() { this.m = new Map(); }
Strips.prototype.add = function (kind, mat, ax, az, bx, bz, dx, dz, w, y, a0) { // kind: 0 - грязь, 1 - мокрый лоток (цвет вершины r)
  const k = Math.floor((ax + bx) / 1536) + ',' + Math.floor((az + bz) / 1536);
  let e = this.m.get(k); if (!e) { e = { mat: mat, p: [], c: [], i: [] }; this.m.set(k, e); }
  const o = e.p.length / 3, c = (bx - ax) * dz - (bz - az) * dx;
  e.p.push(ax, y, az, bx, y, bz, bx + dx * w, y, bz + dz * w, ax + dx * w, y, az + dz * w);
  e.c.push(kind, 1, 1, a0, kind, 1, 1, a0, kind, 1, 1, 0, kind, 1, 1, 0);
  if (c < 0) e.i.push(o, o + 1, o + 2, o, o + 2, o + 3); else e.i.push(o, o + 2, o + 1, o, o + 3, o + 2);
};
Strips.prototype.flush = function (sc) {
  let n = 0;
  this.m.forEach(function (e) {
    const g = new THREE.BufferGeometry(), nv = e.p.length / 3, nor = new Float32Array(nv * 3);
    for (let i = 0; i < nv; i++) nor[i * 3 + 1] = 1;
    g.setAttribute('position', new THREE.Float32BufferAttribute(e.p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(e.c, 4)); g.setIndex(nv > 65535 ? new THREE.Uint32BufferAttribute(e.i, 1) : new THREE.Uint16BufferAttribute(e.i, 1));
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, e.mat); m.renderOrder = 2; m.matrixAutoUpdate = false; m.userData.dyn = true; sc.add(m); n++;
  });
  this.m.clear(); return n;
};

/** Купол (1), луковица (2), шатёр/конус (3) - вокруг (0, y, 0), полуоси rx, rz, высота hgt. */
function capGeo(shape, rx, rz, y, hgt) {
  const prof = [];
  if (shape === 3) prof.push(new THREE.Vector2(1, 0), new THREE.Vector2(0.02, 1));
  else if (shape === 2) { for (let i = 0; i <= 16; i++) { const t = i / 16, w = t < 0.55 ? 0.78 + 0.5 * Math.sin(t / 0.55 * Math.PI * 0.62) : 1.17 * Math.pow(Math.max(0, (1 - t) / 0.45), 1.6); prof.push(new THREE.Vector2(Math.max(0.02, w), t)); } }
  else { for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI / 2; prof.push(new THREE.Vector2(Math.max(0.02, Math.cos(a)), Math.sin(a))); } }
  const g = new THREE.LatheGeometry(prof, 20);
  g.scale(rx, hgt, rz); g.translate(0, y, 0);
  return g;
}

/** Ленты дорог (тротуарные улицы, проезды): полосы с подрезкой углов. */
function ribbonGeo(list, y) {
  const pos = [], idx = [];
  list.forEach(function (r) {
    const P = r.pts, n = P.length, hw = r.w / 2, L = [], Rr = [];
    for (let i = 0; i < n; i++) {
      const cur = P[i]; let d1 = null, d2 = null;
      if (i > 0) { const pv = P[i - 1], l1 = Math.hypot(cur[0] - pv[0], cur[1] - pv[1]) || 1; d1 = [(cur[0] - pv[0]) / l1, (cur[1] - pv[1]) / l1]; }
      if (i < n - 1) { const nx = P[i + 1], l2 = Math.hypot(nx[0] - cur[0], nx[1] - cur[1]) || 1; d2 = [(nx[0] - cur[0]) / l2, (nx[1] - cur[1]) / l2]; }
      let t = d1 && d2 ? [d1[0] + d2[0], d1[1] + d2[1]] : (d1 || d2); const tl = Math.hypot(t[0], t[1]) || 1; t = [t[0] / tl, t[1] / tl];
      const px = -t[1], pz = t[0], mit = d1 && d2 ? 1 / Math.max(0.5, px * -d1[1] + pz * d1[0]) : 1;
      L.push([cur[0] + px * hw * mit, cur[1] + pz * hw * mit]); Rr.push([cur[0] - px * hw * mit, cur[1] - pz * hw * mit]);
    }
    for (let i = 0; i < n - 1; i++) {
      const o = pos.length / 3;
      pos.push(L[i][0], y, L[i][1], Rr[i][0], y, Rr[i][1], L[i + 1][0], y, L[i + 1][1], Rr[i + 1][0], y, Rr[i + 1][1]);
      idx.push(o, o + 2, o + 1, o + 1, o + 2, o + 3);
    }
  });
  const g = new THREE.BufferGeometry(), nor = new Float32Array(pos.length), uv = new Float32Array(pos.length / 3 * 2);
  for (let i = 1; i < nor.length; i += 3) nor[i] = 1;
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
  return g;
}

/** Накопитель геометрии куска карты (мировые координаты, цвет в вершинах): стены и крыши сотен домов -
    один экземпляр батча, отсечение по камере - кусками, а не по каждому дому. */
function MeshAcc() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
MeshAcc.prototype.walls = function (E, y0, h, floors, v0, uo, col) {
  const P = this.p, N = this.n, U = this.u, C = this.c, I = this.i;
  E.forEach(function (e) {
    let lx = e.ax, lz = e.az, rx = e.bx, rz = e.bz;
    if ((e.bx - e.ax) * e.nz - (e.bz - e.az) * e.nx < 0) { lx = e.bx; lz = e.bz; rx = e.ax; rz = e.az; }
    const nb = Math.max(1, Math.round(e.L / 3.3)), o = P.length / 3;
    P.push(lx, y0, lz, rx, y0, rz, rx, h, rz, lx, h, lz);
    for (let k = 0; k < 4; k++) { N.push(e.nx, 0, e.nz); C.push(col.r, col.g, col.b); }
    U.push(uo, v0, uo + nb, v0, uo + nb, v0 + floors, uo, v0 + floors); // uo - номер дома x 1000 (зерно фасада в шейдере)
    I.push(o, o + 1, o + 2, o, o + 2, o + 3);
  });
};
MeshAcc.prototype.geom = function (g, col) {
  const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, o = this.p.length / 3;
  for (let i = 0; i < P.count; i++) { this.p.push(P.getX(i), P.getY(i), P.getZ(i)); this.n.push(N.getX(i), N.getY(i), N.getZ(i)); this.u.push(U ? U.getX(i) : 0, U ? U.getY(i) : 0); this.c.push(col.r, col.g, col.b); }
  const ix = g.index; if (ix) for (let i = 0; i < ix.count; i++) this.i.push(ix.getX(i) + o); else for (let i = 0; i < P.count; i++) this.i.push(o + i);
  g.dispose();
};
MeshAcc.prototype.build = function () {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.p), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.n), 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(this.u), 2)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(this.c), 3));
  g.setIndex(new THREE.BufferAttribute(new Uint32Array(this.i), 1));
  return g;
};

/** Склейка мелочи кусками карты: один экземпляр батча на кусок вместо сотен. */
function Chunks(size) { this.s = size; this.m = new Map(); }
Chunks.prototype.add = function (key, material, geo, x, z, m) {
  const k = key + '|' + Math.floor(x / this.s) + ',' + Math.floor(z / this.s);
  let e = this.m.get(k); if (!e) { e = { key: key, mat: material, parts: [] }; this.m.set(k, e); }
  e.parts.push(m ? { geo: geo, m: m } : { geo: geo });
};
Chunks.prototype.flush = function (bt, merge) { this.m.forEach(function (e) { bt.add(e.key, e.mat, merge(e.parts), 0, 0, 0); }); this.m.clear(); };

/* ---------- раскладка ---------- */
/** Дороги (граф строит игра), растр воды, мосты. Вызывать до rwBuildGraph. */
export function spbLayout(D, K) {
  const RW = K.RW, q = D.q, R = D.R;
  const S = RW.spb = { R: R, D: D, minor: [], ped: [], bridges: [], cell: 2 };
  RW.LIMX = RW.LIMZ = RW.LIM = R; RW.PC = [1e6, 1e6]; RW.PR = 0; RW.CW = 0; RW.canalEnd = -1e6;
  const polys = function (L) { return (L || []).filter(Boolean).map(function (p) { return p.map(function (r) { return dec(r, q); }); }).filter(function (p) { return p[0].length >= 3; }); };
  S.land = polys(D.land); S.walk = decD(D.wk, q); S.grass = decD(D.gr, q); S.paths = decD(D.ph, q); S.cob = decD(D.cb, q); S.mon = D.mon || []; S.pk = D.pk || [];
  // памятники (статуи, бюсты, вечный огонь), фонтаны, стенки и площадка мемориала, открытые газоны (этап 2.5б)
  S.st = (D.st || []).map(function (o) { return { t: o.t, x: o.x / q, z: o.z / q, n: (o.n || '').replace(/\u00a0/g, ' '), h: o.h || 0 }; }); // в OSM в именах бывает неразрывный пробел
  S.fn = (D.fn || []).map(function (o) { return o.p ? { rings: o.p.map(function (r) { return dec(r, q); }) } : { x: o.x / q, z: o.z / q, r: o.r }; }).filter(function (f) { return !f.rings || f.rings[0].length >= 3; });
  S.mw = (D.mw || []).map(function (o) { return { rings: o.p.map(function (r) { return dec(r, q); }), h: o.h }; });
  S.mp = polys(D.mp); S.op = polys(D.op);
  const objs = function (L) { return L.map(function (o) { const c = Object.assign({}, o); c.rings = o.p.map(function (r) { return dec(r, q); }); delete c.p; return c; }).filter(function (o) { return o.rings[0].length >= 3; }); };
  S.b = objs(D.b); S.parts = objs(D.parts);
  S.trees = []; for (let i = 0; i + 1 < D.trees.length; i += 2) S.trees.push([D.trees[i] / q, D.trees[i + 1] / q]);
  D.roads.forEach(function (r) {
    const P = dec(r.p, q); if (P.length < 2) return;
    const ck = CARK[r.k]; let road;
    if (ck) road = K.rwRoad(P, r.w, ck);
    else { road = { pts: P, w: r.w, kind: r.k === 'pedestrian' ? 'ped' : 'svc', closed: false, minor: true }; (r.k === 'pedestrian' ? S.ped : S.minor).push(road); }
    road.osm = r.k; if (r.n) road.name = r.n; if (r.o) road.oneway = true;
    if (r.b) { road.bridge = true; S.bridges.push(road); }
  });
  // вода: 1, суша: 0 (клетки 2 м); мосты - суша
  const cell = S.cell, n = S.n = Math.ceil(2 * R / cell), wg = S.wg = new Uint8Array(n * n).fill(1);
  const rings = []; S.land.forEach(function (p) { p.forEach(function (r) { rings.push(r); }); });
  scanFill(rings, cell, -R, n, function (j, i0, i1) { wg.fill(0, j * n + i0, j * n + i1 + 1); });
  S.bridges.forEach(function (r) {
    const hw = r.w / 2 + 1.5;
    for (let i = 0; i < r.pts.length - 1; i++) {
      const a = r.pts[i], b = r.pts[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); if (L < 1e-3) continue;
      const ux = dx / L, uz = dz / L;
      for (let s = -hw; s <= L + hw; s += 1) for (let t = -hw; t <= hw; t += 1) {
        const ci = Math.floor((a[0] + ux * s - uz * t + R) / cell), cj = Math.floor((a[1] + uz * s + ux * t + R) / cell);
        if (ci >= 0 && cj >= 0 && ci < n && cj < n) wg[cj * n + ci] = 0;
      }
    }
  });
  S.hg = new Uint8Array(n * n); // высоты домов (м), заполняет spbBuild
  // тротуары, дворы, сады - растр 1 м (бит): на них машина приподнята на бордюр, остальное на суше - проезжая часть
  const n1 = S.n1 = Math.ceil(2 * R), wb = S.wb = new Uint8Array(Math.ceil(n1 * n1 / 8)), wr = [];
  S.walk.forEach(function (p) { p.forEach(function (r) { wr.push(r); }); });
  scanFill(wr, 1, -R, n1, bitFill(wb, n1));
}

/** Вода ли в точке (по растру; мосты - суша; за краем карты - вода). */
export function spbInWater(RW, x, z) {
  const S = RW.spb, i = Math.floor((x + S.R) / S.cell), j = Math.floor((z + S.R) / S.cell);
  if (i < 0 || j < 0 || i >= S.n || j >= S.n) return true;
  return S.wg[j * S.n + i] === 1;
}
/** Проезжая часть ли (не тротуар; воду проверяет spbInWater). */
export function spbOnRoad(RW, x, z) {
  const S = RW.spb, i = Math.floor(x + S.R), j = Math.floor(z + S.R);
  if (i < 0 || j < 0 || i >= S.n1 || j >= S.n1) return false;
  const b = j * S.n1 + i; return !(S.wb[b >> 3] & (1 << (b & 7)));
}
/** Уровень земли без построек: проезжая часть и вода - 0, тротуар - SW. */
export function spbBase(RW, x, z) { return spbInWater(RW, x, z) || spbOnRoad(RW, x, z) ? 0 : SW; }
/** Высота дома в точке (0 - не дом). */
export function spbRoofH(RW, x, z) {
  const S = RW.spb, i = Math.floor((x + S.R) / S.cell), j = Math.floor((z + S.R) / S.cell);
  if (i < 0 || j < 0 || i >= S.n || j >= S.n) return 0;
  return S.hg[j * S.n + i];
}

/* ---------- город ---------- */
/** Суша, сады, набережные, мосты, дома, 3D-части, деревья, граница. Вызывать после rwBuildGraph. */
export function spbBuild(sc, K) {
  const RW = K.RW, S = RW.spb, R = S.R, bt = K.bt, rr = K.rr, MT = K.mats, CH = new Chunks(256), n = S.n, cell = S.cell, hg = S.hg;
  const M = new THREE.Matrix4(), Q4 = new THREE.Quaternion(), V3 = new THREE.Vector3(), S3 = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  function boxM(x, y, z, ang, sx, sy, sz) { Q4.setFromAxisAngle(UP, ang); return new THREE.Matrix4().compose(V3.set(x, y, z), Q4, S3.set(sx, sy, sz)); }
  const stat = { b: 0, parts: 0, segs: 0, trees: 0 };
  // вода - одна плоскость под всем городом (после земли: скрытые пиксели не считаются)
  const wtr = new THREE.Mesh(new THREE.PlaneGeometry(2 * R + 1200, 2 * R + 1200), MT.water); wtr.rotation.x = -Math.PI / 2; wtr.position.y = -1.3; wtr.renderOrder = 1; sc.add(wtr);
  // проезжая часть - вся суша на уровне асфальта; поверх - приподнятые тротуары и дворы, на них сады, дорожки, брусчатка
  S.land.forEach(function (p) { bt.add('slabroad', MT.road, shapeGeo(p, 0.02), 0, 0, 0); });
  const layer = function (L, key, m, y) { L.forEach(function (p) { if (Math.abs(ringArea(p[0])) < 1) return; const b = bbox(p[0]); CH.add(key, m, shapeGeo(p, y), (b[0] + b[2]) / 2, (b[1] + b[3]) / 2); }); };
  layer(S.walk, 'slabwalk', MT.land, SW); layer(S.grass, 'slabpark', MT.grass, SW + 0.01); layer(S.paths, 'slabpath', MT.path, SW + 0.013); layer(S.cob, 'slabsq', MT.cobble, SW + 0.013);
  // бордюры: вертикальная грань по краю тротуара там, где за ним проезжая часть (не вода и не край карты)
  RW.grates = []; const CURBE = [], GST = new Strips();
  S.walk.forEach(function (p) {
    outEdges(p).forEach(function (e) {
      const mx = (e.ax + e.bx) / 2, mz = (e.az + e.bz) / 2, ox = mx + e.nx * 0.6, oz = mz + e.nz * 0.6;
      if (Math.hypot(mx, mz) > R - 3 || spbInWater(RW, ox, oz)) return;
      CH.add('curb', MT.curb, curbGeo(e), mx, mz); // 7.16: поребрик - свой материал (блоки, стыки, грязь у основания)
      // 7.17: поребрик блоками у камеры (curbKit), грязь на тротуаре у края и мокрый лоток на асфальте вдоль поребрика
      { let ax = e.ax, az = e.az, bx = e.bx, bz = e.bz; if ((bx - ax) * e.nz - (bz - az) * e.nx < 0) { ax = e.bx; az = e.bz; bx = e.ax; bz = e.az; } CURBE.push(ax, az, bx, bz, e.nx, e.nz); }
      if (MT.grime && e.L > 0.6) {
        GST.add(0, MT.grime, e.ax - e.nx * 0.3, e.az - e.nz * 0.3, e.bx - e.nx * 0.3, e.bz - e.nz * 0.3, -e.nx, -e.nz, 0.7, SW + 0.004, 0.38);
        GST.add(1, MT.grime, e.ax + e.nx * 0.005, e.az + e.nz * 0.005, e.bx + e.nx * 0.005, e.bz + e.nz * 0.005, e.nx, e.nz, 0.6, 0.026, 0.9);
      }
      // 7.16: ливнёвки у поребрика (через ~25-40 м) и люки на проезжей части рядом
      const ux = (e.bx - e.ax) / e.L, uz = (e.bz - e.az) / e.L;
      for (let t = 6 + h2(mx, mz) * 20; t < e.L - 2; t += 25 + h2(t, mx) * 15) {
        const gx = e.ax + ux * t + e.nx * 0.34, gz = e.az + uz * t + e.nz * 0.34;
        if (spbOnRoad(RW, gx + e.nx * 0.4, gz + e.nz * 0.4) && !spbInWater(RW, gx, gz)) RW.grates.push(gx, gz, Math.atan2(ux, uz), 0);
        if (h2(t * 1.7, mz) < 0.35) { const hx = gx + e.nx * (2.6 + h2(t, mz) * 2), hz = gz + e.nz * (2.6 + h2(t, mz) * 2); if (spbOnRoad(RW, hx, hz) && !spbInWater(RW, hx, hz)) RW.grates.push(hx, hz, h2(hx, hz) * 6.28, 1); }
      }
    });
  });
  RW.curbE = new Float32Array(CURBE);
  // проезды во дворах - асфальт на уровне тротуара (без бордюров), обрезаны у проезжей части
  const runs = [], offR = function (x, z) { return spbOnRoad(RW, x, z) || spbInWater(RW, x, z); };
  S.minor.forEach(function (r) { // точки куска - вершины проезда и места, где он заходит на проезжую часть или сходит с неё
    let cur = [], st = offR(r.pts[0][0], r.pts[0][1]);
    if (!st) cur.push(r.pts[0]);
    for (let i = 0; i < r.pts.length - 1; i++) {
      const a = r.pts[i], b = r.pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / 2));
      for (let k = 1; k <= n; k++) {
        const x = a[0] + (b[0] - a[0]) * k / n, z = a[1] + (b[1] - a[1]) * k / n, s2 = offR(x, z);
        if (s2 !== st) { if (st) cur = [[x, z]]; else { cur.push([x, z]); if (cur.length > 1) runs.push({ pts: cur, w: r.w }); cur = []; } st = s2; }
        else if (k === n && !st) cur.push(b);
      }
    }
    if (!st && cur.length > 1) runs.push({ pts: cur, w: r.w });
  });
  const svcC = new Map(); runs.forEach(function (r) { const k = Math.floor(r.pts[0][0] / 256) + ',' + Math.floor(r.pts[0][1] / 256); (svcC.get(k) || svcC.set(k, []).get(k)).push(r); });
  svcC.forEach(function (L) { bt.add('slabroad', MT.road, ribbonGeo(L, SW + 0.016), 0, 0, 0); }); // один батч с асфальтом

  // набережные: гранитная стенка и парапет по краю воды (кроме края карты и въездов на мосты)
  const bseg = [];
  S.bridges.forEach(function (r) { for (let i = 0; i < r.pts.length - 1; i++) bseg.push([r.pts[i], r.pts[i + 1], r.w / 2 + 1.4]); });
  const nearBridge = function (x, z) { for (let i = 0; i < bseg.length; i++) { const s = bseg[i]; if (Math.abs(x - s[0][0]) > 400 && Math.abs(x - s[1][0]) > 400) continue; if (segDist(s[0][0], s[0][1], s[1][0], s[1][1], x, z) < s[2]) return true; } return false; };
  S.land.forEach(function (p) {
    p.forEach(function (ring) {
      for (let i = 0; i < ring.length; i++) {
        const a = ring[i], b = ring[(i + 1) % ring.length], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
        if (L < 0.3 || Math.hypot((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) > R - 4) continue;
        const np = Math.max(1, Math.ceil(L / 2)), ang = -Math.atan2(dz, dx);
        let r0 = -1;
        for (let k = 0; k <= np; k++) {
          const gap = k === np || nearBridge(a[0] + dx * (k + 0.5) / np, a[1] + dz * (k + 0.5) / np);
          if (!gap && r0 < 0) r0 = k;
          if (gap && r0 >= 0) {
            const t0 = r0 / np, t1 = k / np, ax = a[0] + dx * t0, az = a[1] + dz * t0, bx = a[0] + dx * t1, bz = a[1] + dz * t1, len = L * (t1 - t0), mx = (ax + bx) / 2, mz = (az + bz) / 2;
            CH.add('quay', MT.granite, K.unitBox, mx, mz, boxM(mx, SW - 1.62, mz, ang, len + 0.3, 3.2, 1.0));
            CH.add('parapet', MT.granite, K.unitBox, mx, mz, boxM(mx, SW + 0.45, mz, ang, len + 0.1, 0.9, 0.55));
            K.rwSeg(ax, az, bx, bz, 0.3, 'parapet', SW + 0.95); stat.segs++;
            r0 = -1;
          }
        }
      }
    });
  });
  // мосты: плита под настилом и перила. Перила - только там, где снаружи вода, и не между двумя половинами
  // одного моста (у Невского у Казанского - две проезжие части): иначе машины упираются в перила посреди моста
  const otherBr = function (x, z, self) { for (let k = 0; k < S.bridges.length; k++) { const r = S.bridges[k]; if (r === self) continue; for (let i = 0; i < r.pts.length - 1; i++) if (segDist(r.pts[i][0], r.pts[i][1], r.pts[i + 1][0], r.pts[i + 1][1], x, z) < r.w / 2 + 1.2) return true; } return false; };
  S.bridges.forEach(function (r) {
    for (let i = 0; i < r.pts.length - 1; i++) {
      const a = r.pts[i], b = r.pts[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); if (L < 0.5) continue;
      const ang = -Math.atan2(dz, dx), mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, px = -dz / L, pz = dx / L, o = r.w / 2 + 0.45;
      // этап 5.4: на разводном пролёте настил и перила - у крыльев (game.js), здесь их пропускаем
      const spans = RW.spans || [], inSpan = function (x, z) { for (let q = 0; q < spans.length; q++) { const sp = spans[q], ddx = x - sp.x, ddz = z - sp.z; if (Math.abs(ddx * sp.nx + ddz * sp.nz) <= sp.hw + 1.2 && Math.abs(ddx * sp.ux + ddz * sp.uz) <= sp.L) return true; } return false; };
      const nd = Math.max(1, Math.ceil(L / 3)); let d0 = -1;
      for (let k = 0; k <= nd; k++) {
        const t = k / nd, cut = k < nd && inSpan(a[0] + dx * (t + 0.5 / nd), a[1] + dz * (t + 0.5 / nd));
        if (!cut && d0 < 0 && k < nd) d0 = k;
        if ((cut || k === nd) && d0 >= 0) { const t0 = d0 / nd, t1 = k / nd, cx = a[0] + dx * (t0 + t1) / 2, cz = a[1] + dz * (t0 + t1) / 2; CH.add('bridge', MT.bridge, K.unitBox, cx, cz, boxM(cx, -0.56, cz, ang, L * (t1 - t0) + (t0 === 0 || t1 === 1 ? 0.4 : 0.02), 1.1, r.w + 1.4)); d0 = -1; }
      }
      for (let sd = -1; sd <= 1; sd += 2) {
        const np = Math.max(1, Math.ceil(L / 2)); let r0 = -1;
        for (let k = 0; k <= np; k++) {
          const t = (k + 0.5) / np, x = a[0] + dx * t + px * o * sd, z = a[1] + dz * t + pz * o * sd;
          const gap = k === np || !spbInWater(RW, x + px * sd * 1.6, z + pz * sd * 1.6) || otherBr(x, z, r) || inSpan(x, z);
          if (!gap && r0 < 0) r0 = k;
          if (gap && r0 >= 0) {
            const t0 = r0 / np, t1 = k / np, ax = a[0] + dx * t0 + px * o * sd, az = a[1] + dz * t0 + pz * o * sd, bx = a[0] + dx * t1 + px * o * sd, bz = a[1] + dz * t1 + pz * o * sd;
            CH.add('rail', MT.rail, K.unitBox, (ax + bx) / 2, (az + bz) / 2, boxM((ax + bx) / 2, 0.5, (az + bz) / 2, ang, L * (t1 - t0) + 0.05, 1.0, 0.25));
            K.rwSeg(ax, az, bx, bz, 0.2, 'rail', 1.1); stat.segs++;
            r0 = -1;
          }
        }
      }
    }
  });

  // дома: стены с фасадами (свой цвет у каждого), крыши, коллизии (стены - отрезки наружу, крыша - растр высот)
  const BMX = function (x, y, z, ang, sx, sy, sz) { return boxM(x, y, z, ang, sx, sy, sz); };
  const LM = buildLandmarks({ K: K, RW: RW, S: S, bt: bt, CH: CH, MT: MT, sc: sc, boxM: BMX, capGeo: capGeo, shapeGeo: shapeGeo, outEdges: outEdges, wallsGeo: wallsGeo, SW: SW,
    base: function (x, z) { return spbBase(RW, x, z); }, onRoad: function (x, z) { return spbOnRoad(RW, x, z); }, roadPoint: function (list, x, z) { return roadPoint(RW, list, x, z); } }); // знаковые места - свои модели
  const LMD = LM.done;
  // этап 7.3: неоновые вывески над витринами - на стенах, перед которыми улица (в 4-13 м проезжая часть), не у каждого дома
  const NEON = RW.neon = [], NWORDS = 16;
  const neonOn = function (E, idx) {
    if (NEON.length >= 900) return;
    E.forEach(function (e, k) {
      if (e.L < 9 || h2(idx * 1.37 + k, 17.3) > 0.3) return;
      const t = 0.25 + h2(idx, k * 3.1) * 0.5, mx = e.ax + (e.bx - e.ax) * t, mz = e.az + (e.bz - e.az) * t;
      if (Math.hypot(mx, mz) > R - 30) return;
      let road = false; for (let d = 4; d <= 13 && !road; d += 3) { const qx = mx + e.nx * d, qz = mz + e.nz * d; road = spbOnRoad(RW, qx, qz) && !spbInWater(RW, qx, qz); }
      if (!road) return;
      const hh = 0.95 + h2(k, idx * 0.71) * 0.25, wi = Math.floor(h2(idx * 0.13, k + 5.5) * NWORDS) % NWORDS;
      NEON.push({ x: mx, y: SW + 3.3, z: mz, nx: e.nx, nz: e.nz, h: hh, wi: wi, s: h2(idx + k, 2.9), L: e.L * 0.8 }); // между верхом витрин и карнизом первого этажа
    });
  };
  const FACE = [], LME = [];
  const BCH = new Map(), bchunk = function (x, z) { const k = Math.floor(x / 192) + ',' + Math.floor(z / 192); let c = BCH.get(k); if (!c) { c = { f: new MeshAcc(), r: new MeshAcc() }; BCH.set(k, c); } return c; };
  S.b.forEach(function (o, idx) {
    const rings = o.rings, b = bbox(rings[0]);
    let cx = 0, cz = 0; rings[0].forEach(function (p) { cx += p[0]; cz += p[1]; }); cx /= rings[0].length; cz /= rings[0].length;
    const church = !!CHURCH[o.k];
    let h = Math.max(3, o.h || 16), top = 0;
    if (church && !o.x && h > 30) { top = h; h = Math.min(h, 24); } // высокий храм без 3D-частей: корпус + барабан и купол
    const hh = Math.min(250, Math.round(h));
    // этап 7.7: корпус над проездом (арка: в OSM - нижняя отметка 4,5 м и выше) - под ним едут и ходят: ни растра дома, ни стен для машины,
    // снизу - потолок проезда. Так открыт проход под аркой Главного штаба на Дворцовую.
    const lift = (o.m || 0) >= LIFT_M;
    if (lift) { o.lift = 1; RW.liftArch = RW.liftArch || []; RW.liftArch.push({ x: cx, z: cz, m: o.m, n: o.n || '' }); bchunk(cx, cz).r.geom(underGeo(rings, o.m), K.colOf('#4b4741')); }
    if (!lift) scanFill(rings, cell, -R, n, function (j, i0, i1) { for (let i = i0; i <= i1; i++) if (hg[j * n + i] < hh) hg[j * n + i] = hh; });
    const E = outEdges(rings);
    const pd = o.pad || 0; // у дворцов с колоннами стена для машины - по колоннам
    if (!lift) E.forEach(function (e) {
      if (!pd) { K.rwSeg(e.ax, e.az, e.bx, e.bz, 0, 'building', h + 0.5, e.nx, e.nz); return; }
      const ux = (e.bx - e.ax) / e.L * pd, uz = (e.bz - e.az) / e.L * pd;
      K.rwSeg(e.ax + e.nx * pd - ux, e.az + e.nz * pd - uz, e.bx + e.nx * pd + ux, e.bz + e.nz * pd + uz, 0, 'building', h + 0.5, e.nx, e.nz);
    }); stat.segs += E.length;
    if (LMD.has(o)) E.forEach(function (e) { LME.push(e); }); // 7.15: у знаковых мест детали соседей не ставим (лезли бы сквозь их фасад)
    if (o.x || LMD.has(o)) return; // контур с 3D-частями (рисуем части) или знаковое место (своя модель)
    const y0 = o.m || 0, floors = Math.max(1, o.l || Math.round((h - y0) / 3.6));
    if (church) {
      const col = o.c || '#d9cfb4';
      bt.add('pw' + col, K.matC(col, 0.82), wallsGeo(E, cx, cz, y0, h, 1, 0), cx, 0, cz);
      bt.add('pr' + (o.rc || '#5f6a64'), K.matC(o.rc || '#5f6a64', 0.5, 0.4), shapeGeo(rings, h, cx, cz), cx, 0, cz);
      LM.win(E, y0, h);
      if (!(top > h + 4) && o.k !== 'mosque') LM.cross(cx, h + 0.2, cz, Math.min(1.4, Math.max(0.7, (h - y0) / 14)), LATIN.test(o.n || ''));
      if (top > h + 4) {
        const rD = Math.max(3, Math.min(9, Math.min(b[2] - b[0], b[3] - b[1]) * 0.17)), tH = top - h, dTop = h + tH * 0.45, cTop = top - Math.min(9, tH * 0.18);
        bt.add('pw' + col, K.matC(col, 0.82), new THREE.CylinderGeometry(rD, rD, dTop - h, 16, 1, true).translate(0, (h + dTop) / 2, 0), cx, 0, cz);
        bt.add('dome' + (o.rc || '#4f7a6a'), K.matC(o.rc || '#4f7a6a', 0.45, 0.5), capGeo(3, rD * 1.05, rD * 1.05, dTop, cTop - dTop), cx, 0, cz);
        bt.add('dome#d6a838', K.matC('#d6a838', 0.3, 0.85), capGeo(2, rD * 0.55, rD * 0.55, cTop, top - cTop), cx, 0, cz);
        if (o.k !== 'mosque') LM.cross(cx, top - 0.1, cz, Math.min(1.6, rD * 0.22), LATIN.test(o.n || ''));
      }
    } else {
      const ch = bchunk(cx, cz), fcol = o.c ? K.colOf(o.c) : K.facCol(Math.round(cx), Math.round(cz));
      ch.f.walls(E, y0, h, floors, 0, (idx % 64) * 1000, fcol);
      // 7.15: рёбра фасада для объёмных деталей у камеры (facadeKit.js): слева направо, как UV стены
      if (h - y0 > 5 && floors >= 2 && !o.nokit) E.forEach(function (e) { if (e.L < 3) return; let lx = e.ax, lz = e.az, rx = e.bx, rz = e.bz;
        if ((e.bx - e.ax) * e.nz - (e.bz - e.az) * e.nx < 0) { lx = e.bx; lz = e.bz; rx = e.ax; rz = e.az; }
        FACE.push(lx, lz, rx, rz, e.nx, e.nz, y0, h, floors, Math.max(1, Math.round(e.L / 3.3)), idx % 64, fcol.r, fcol.g, fcol.b); });
      ch.r.geom(shapeGeo(rings, h), o.rc ? K.colOf(o.rc) : MT.roofCols[idx % MT.roofCols.length]);
      if (h >= 9 && y0 < 1) neonOn(E, idx);
    }
    stat.b++;
  });
  BCH.forEach(function (c) { bt.add('facspb', MT.facadeV, c.f.build(), 0, 0, 0); bt.add('roofspb', MT.roofV, c.r.build(), 0, 0, 0); });
  { // рёбра фасадов рядом со стенами знаковых мест (общая стена) - без объёмных деталей
    const keep = []; for (let k = 0; k < FACE.length; k += 14) {
      const mx = (FACE[k] + FACE[k + 2]) / 2, mz = (FACE[k + 1] + FACE[k + 3]) / 2;
      const bad = LME.some(function (e) { if (Math.abs(mx - (e.ax + e.bx) / 2) > e.L / 2 + 6 || Math.abs(mz - (e.az + e.bz) / 2) > e.L / 2 + 6) return false;
        const dx = e.bx - e.ax, dz = e.bz - e.az; let t = ((mx - e.ax) * dx + (mz - e.az) * dz) / (dx * dx + dz * dz); t = Math.max(0, Math.min(1, t)); return Math.hypot(e.ax + dx * t - mx, e.az + dz * t - mz) < 4; });
      if (!bad) for (let q = 0; q < 14; q++) keep.push(FACE[k + q]);
    }
    RW.facE = new Float32Array(keep);
  }
  // 7.17: грязь у цоколя - полоса на земле вдоль стен домов, стоящих на земле
  if (MT.grime) for (let k = 0; k < FACE.length; k += 14) { if (FACE[k + 6] > 0.6) continue;
    const ax = FACE[k], az = FACE[k + 1], bx = FACE[k + 2], bz = FACE[k + 3], nx = FACE[k + 4], nz = FACE[k + 5], mx = (ax + bx) / 2, mz = (az + bz) / 2;
    if (spbInWater(RW, mx + nx * 0.6, mz + nz * 0.6)) continue;
    GST.add(0, MT.grime, ax, az, bx, bz, nx, nz, 1.1, spbBase(RW, mx + nx * 0.6, mz + nz * 0.6) + 0.006, 0.6); }
  if (MT.grime) RW.grimeN = GST.flush(sc);
  // 3D-части знаковых зданий: соборы, купола, башни (стены - с окнами, если это не храм)
  const topOf = new Map(); // самые высокие низы частей одного здания: крест ставим, только если над куполом ничего нет
  S.parts.forEach(function (o) { if (o.pn && !o.skip) (topOf.get(o.pn) || topOf.set(o.pn, []).get(o.pn)).push(o); });
  S.parts.forEach(function (o) {
    if (o.skip) return;
    const rings = o.rings, b = bbox(rings[0]), w = b[2] - b[0], d = b[3] - b[1];
    const cx = (b[0] + b[2]) / 2, cz = (b[1] + b[3]) / 2;
    const capH = o.r === 1 || o.r === 2 || o.r === 3 ? (o.rh || Math.min(w, d) * (o.r === 2 ? 0.9 : 0.5)) : 0;
    const h = Math.max(1, o.h || 12), y0 = o.m || 0, top = Math.max(y0 + 0.3, h - capH);
    const E = outEdges(rings);
    if (top - y0 > 0.4) {
      if (!CHURCH[o.k] && MT.facade && top - y0 > 2.5 && Math.min(w, d) > 4.5) {
        const f0 = Math.round(y0 / 3.6), fl = Math.max(1, Math.round((top - y0) / 3.6));
        bt.addC('fac', MT.facade, wallsGeo(E, cx, cz, y0, top, fl, f0 > 0 ? f0 + 1 : 0), cx, 0, cz, o.c ? K.colOf(o.c) : K.facCol(Math.round(cx), Math.round(cz)));
      } else { const col = o.c || '#d8cdb6'; bt.add('pw' + col, K.matC(col, 0.8), wallsGeo(E, cx, cz, y0, top, 1, 0), cx, 0, cz); if (CHURCH[o.k]) LM.win(E, y0, top); }
    }
    if (capH > 0.3) {
      const col = o.rc || (o.r === 2 ? '#d6a838' : (o.r === 3 ? '#5f6a64' : '#7c8c82')), gold = /d6a838|gold/.test(col);
      bt.add('dome' + col, K.matC(col, gold ? 0.3 : 0.45, gold ? 0.85 : 0.45), capGeo(o.r, w / 2, d / 2, top, capH), cx, 0, cz);
      if (CHURCH[o.k] && o.k !== 'mosque' && o.r !== 3 && !(topOf.get(o.pn) || []).some(function (q) { if (q === o || (q.m || 0) < top + capH - 0.6) return false; const qb = bbox(q.rings[0]), qx = (qb[0] + qb[2]) / 2, qz = (qb[1] + qb[3]) / 2; return qx > b[0] && qx < b[2] && qz > b[1] && qz < b[3]; }))
        LM.cross(cx, top + capH - 0.1, cz, Math.max(0.5, Math.min(1.5, Math.min(w, d) * 0.12)), LATIN.test(o.pn || o.n || ''));
    } else bt.add('pr' + (o.rc || 'm'), o.rc ? K.matC(o.rc, 0.55, 0.35) : MT.roofs[0], shapeGeo(rings, top, cx, cz), cx, 0, cz);
    stat.parts++;
  });

  // деревья: из OSM (на тротуарах и во дворах) + посадки в садах; ломаются, как раньше
  const tg = new Set(), tk = function (x, z) { return Math.floor(x / 4.5) + ',' + Math.floor(z / 4.5); };
  const blk = S.block || [], inOpen = function (x, z) { for (let k = 0; k < S.op.length; k++) if (inPoly(x, z, S.op[k])) return true; return false; };
  const freeT = function (x, z, minor) {
    for (let k = 0; k < blk.length; k++) if (Math.abs(x - blk[k][0]) < blk[k][2] && Math.abs(z - blk[k][1]) < blk[k][2]) return false;
    if (spbInWater(RW, x, z) || spbRoofH(RW, x, z) > 0 || spbRoofH(RW, x + 1.5, z) > 0 || spbRoofH(RW, x - 1.5, z) > 0 || spbRoofH(RW, x, z + 1.5) > 0 || spbRoofH(RW, x, z - 1.5) > 0) return false;
    if (K.rwRoadDist(x, z) < minor) return false;
    const gx = Math.floor(x / 4.5), gz = Math.floor(z / 4.5);
    for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) if (tg.has((gx + a) + ',' + (gz + c))) return false;
    return true;
  };
  const addT = function (x, z) { tg.add(tk(x, z)); RW.props.push({ x: x, z: z, kind: 'tree', s: 0.8 + rr() * 0.55, ry: rr() * 6 }); stat.trees++; };
  S.trees.forEach(function (t) { if (freeT(t[0], t[1], 0.8)) addT(t[0], t[1]); });
  let extra = 0;
  const pb = new Uint8Array(S.wb.length), pr = []; S.paths.forEach(function (p) { p.forEach(function (r) { pr.push(r); }); }); scanFill(pr, 1, -R, S.n1, bitFill(pb, S.n1));
  const onPath = function (x, z) { const i = Math.floor(x + R), j = Math.floor(z + R), b = j * S.n1 + i; return i >= 0 && j >= 0 && i < S.n1 && j < S.n1 && !!(pb[b >> 3] & (1 << (b & 7))); };
  S.grass.forEach(function (p) {
    const A = Math.abs(ringArea(p[0])); if (A < 900 || extra > 2400) return;
    const b = bbox(p[0]);
    for (let x = b[0] + 5; x < b[2]; x += 10.5) for (let z = b[1] + 5; z < b[3]; z += 10.5) {
      const tx = x + (rr() - 0.5) * 6, tz = z + (rr() - 0.5) * 6;
      if (extra > 2400 || !inPoly(tx, tz, p) || !freeT(tx, tz, 2.4) || onPath(tx, tz) || onPath(tx + 1.5, tz) || onPath(tx - 1.5, tz) || onPath(tx, tz + 1.5) || onPath(tx, tz - 1.5)) continue;
      if (S.minor.length && minorNear(S, tx, tz, 2)) continue;
      if (S.op.length && inOpen(tx, tz)) continue;
      addT(tx, tz); extra++;
    }
  });
  // этап 9: кусты - живой изгородью вдоль края газонов (в 1,1 м внутрь), шаг ~2,6 м; трава - пучки по всему газону
  // (точки x, z в RW.grassPts; рисует только ближние GrassField в game.js). Не на дорожках и не у домов.
  const bush = [], gp = []; let nb = 0;
  S.grass.forEach(function (p) {
    const A = Math.abs(ringArea(p[0])); if (A < 60) return;
    const ring = p[0], cw = ringArea(ring) > 0 ? 1 : -1;
    for (let k = 0; k < ring.length && nb < 6000; k++) {
      const a = ring[k], c = ring[(k + 1) % ring.length], ex = c[0] - a[0], ez = c[1] - a[1], L = Math.hypot(ex, ez); if (L < 3) continue;
      const nx = -ez / L * cw, nz = ex / L * cw; // внутрь (знак по обходу кольца; проверяем точкой ниже)
      for (let d = 1.3; d < L - 1.3; d += 2.4 + rr() * 0.6) {
        let bx = a[0] + ex / L * d + nx * 1.1, bz = a[1] + ez / L * d + nz * 1.1;
        if (!inPoly(bx, bz, p)) { bx -= nx * 2.2; bz -= nz * 2.2; if (!inPoly(bx, bz, p)) continue; }
        if (onPath(bx, bz) || spbRoofH(RW, bx, bz) > 0 || spbInWater(RW, bx, bz) || K.rwRoadDist(bx, bz) < 1.6 || tg.has(tk(bx, bz)) && rr() < 0.7) continue;
        RW.props.push({ x: bx, z: bz, kind: 'bush', s: 0.75 + rr() * 0.5, ry: rr() * 6 }); nb++;
      }
    }
    const b = bbox(ring);
    for (let x = b[0] + 0.8; x < b[2]; x += 1.6) for (let z = b[1] + 0.8; z < b[3]; z += 1.6) {
      if (gp.length > 400000) return;
      const gx = x + (rr() - 0.5) * 1.3, gz = z + (rr() - 0.5) * 1.3;
      if (!inPoly(gx, gz, p) || onPath(gx, gz) || spbRoofH(RW, gx, gz) > 0) continue;
      gp.push(gx, gz);
    }
  });
  RW.grassPts = new Float32Array(gp); stat.bushes = nb; stat.tufts = gp.length / 2;

  // граница карты: гранитный парапет по кругу там, где суша, и стена-коллизия по всему кругу
  const segN = Math.ceil(2 * Math.PI * R / 8);
  for (let i = 0; i < segN; i++) {
    const a0 = i / segN * Math.PI * 2, a1 = (i + 1) / segN * Math.PI * 2, rb = R - 0.6;
    const x0 = Math.cos(a0) * rb, z0 = Math.sin(a0) * rb, x1 = Math.cos(a1) * rb, z1 = Math.sin(a1) * rb, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
    K.rwSeg(x0, z0, x1, z1, 0.6, 'edge', 99); stat.segs++;
    if (!spbInWater(RW, mx * 0.997, mz * 0.997)) CH.add('edge', MT.granite, K.unitBox, mx, mz, boxM(mx, SW + 0.6, mz, -Math.atan2(z1 - z0, x1 - x0), Math.hypot(x1 - x0, z1 - z0) + 0.2, 1.2, 0.8));
  }
  // за краем - продолжение города (кварталы без коллизий), чтобы не было обрыва; где Нева - открытая вода
  const ringN = Math.ceil(2 * Math.PI * R / 30);
  for (let i = 0; i < ringN; i++) {
    const a = (i + 0.5) / ringN * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
    if (spbInWater(RW, ca * (R - 10), sa * (R - 10)) && spbInWater(RW, ca * (R - 25), sa * (R - 25))) continue;
    const hgt = 14 + h2(i, 7) * 12, x = ca * (R + 17), z = sa * (R + 17), ry = Math.atan2(-ca, -sa);
    if (MT.facade) bt.addC('fac', MT.facade, K.facadeGeo(27, hgt, 24), x, hgt / 2, z, K.facCol(i, 91), ry);
    else { const fv = Math.floor(h2(i, 3) * MT.fmat.length); bt.add('fac' + fv, MT.fmat[fv], K.facadeGeo(27, hgt, 24), x, hgt / 2, z, ry); }
    bt.add('roof' + (i % MT.roofs.length), MT.roofs[i % MT.roofs.length], K.boxG(27.6, 0.6, 24.6), x, hgt + 0.3, z, ry);
  }
  CH.flush(bt, K.geoMerge);
  return stat;
}

function minorNear(S, x, z, pad) {
  if (!S.mgrid) {
    S.mgrid = new Map();
    S.minor.forEach(function (r) { for (let i = 0; i < r.pts.length - 1; i++) { const a = r.pts[i], b = r.pts[i + 1], s = [a[0], a[1], b[0], b[1], r.w / 2]; for (let gx = Math.floor((Math.min(a[0], b[0]) - 8) / 32); gx <= Math.floor((Math.max(a[0], b[0]) + 8) / 32); gx++) for (let gz = Math.floor((Math.min(a[1], b[1]) - 8) / 32); gz <= Math.floor((Math.max(a[1], b[1]) + 8) / 32); gz++) { const k = gx + ',' + gz; (S.mgrid.get(k) || S.mgrid.set(k, []).get(k)).push(s); } } });
  }
  const L = S.mgrid.get(Math.floor(x / 32) + ',' + Math.floor(z / 32)); if (!L) return false;
  for (let i = 0; i < L.length; i++) { const s = L[i]; if (segDist(s[0], s[1], s[2], s[3], x, z) < s[4] + pad) return true; }
  return false;
}

/* ---------- точки появления и места ---------- */
function roadPoint(RW, list, x, z) {
  let best = null, bd = 1e18;
  list.forEach(function (r) {
    for (let i = 0; i < r.pts.length - 1; i++) {
      const a = r.pts[i], b = r.pts[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz; if (L2 < 1) continue;
      const t = Math.max(0.1, Math.min(0.9, ((x - a[0]) * dx + (z - a[1]) * dz) / L2)), px = a[0] + dx * t, pz = a[1] + dz * t, d = (px - x) * (px - x) + (pz - z) * (pz - z);
      if (d < bd) { bd = d; best = { x: px, z: pz, dx: dx / Math.sqrt(L2), dz: dz / Math.sqrt(L2), w: r.w }; }
    }
  });
  return best;
}
/** Старт: Жига - на Невском у Казанского собора (лицом к Адмиралтейству), полиция - в 250-450 м вокруг. */
export function spbSpawns(K) {
  const RW = K.RW;
  const nev = RW.roads.filter(function (r) { return r.name === 'Невский проспект' && !r.bridge; });
  let p = roadPoint(RW, nev.length ? nev : RW.roads, -860, 1000);
  let dx = p.dx, dz = p.dz; if (dx > 0) { dx = -dx; dz = -dz; }
  let a = Math.atan2(-dx, -dz), o = p.w / 4; // правая полоса
  RW.spawnG = [p.x + Math.cos(a) * o, p.z - Math.sin(a) * o, a];
  const big = RW.roads.filter(function (r) { return (r.kind === 'ave' || r.kind === 'st') && !r.bridge && r.w >= 8; });
  RW.spawnC = [[330, -150], [-320, -230], [190, 360], [-400, 230]].map(function (d) {
    const c = roadPoint(RW, big, RW.spawnG[0] + d[0], RW.spawnG[1] + d[1]);
    let ex = c.dx, ez = c.dz; if (ex * (RW.spawnG[0] - c.x) + ez * (RW.spawnG[1] - c.z) < 0) { ex = -ex; ez = -ez; } // лицом к Жиге
    return [c.x, c.z, Math.atan2(-ex, -ez)];
  });
}
/** Место под постройку w x d рядом с (x, z): не вода, не дом, не дорога, рядом с дорогой. */
export function spbFindPlace(K, x, z, w, d, near) {
  const RW = K.RW;
  for (let r = 0; r < 260; r += 4) {
    const steps = Math.max(1, Math.round(r * 2 * Math.PI / 6));
    for (let k = 0; k < steps; k++) {
      const a = k / steps * Math.PI * 2, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
      let ok = true;
      for (let sx = -w / 2; sx <= w / 2 && ok; sx += 2) for (let sz = -d / 2; sz <= d / 2 && ok; sz += 2) {
        if (spbInWater(RW, px + sx, pz + sz) || spbRoofH(RW, px + sx, pz + sz) > 0 || K.rwRoadDist(px + sx, pz + sz) < 0.5) ok = false;
      }
      if (!ok || !K.rwFreeRect(px - w / 2, pz - d / 2, px + w / 2, pz + d / 2, 0.5)) continue;
      if (near && K.rwRoadDist(px, pz) > Math.max(w, d) / 2 + near) continue;
      return [px, pz];
    }
  }
  return null;
}

/* ---------- текстуры-карты ---------- */
function drawPoly(x, rings, X, col) { x.fillStyle = col; x.beginPath(); rings.forEach(function (P) { P.forEach(function (p, i) { if (i) x.lineTo(X(p[0]), X(p[1])); else x.moveTo(X(p[0]), X(p[1])); }); x.closePath(); }); x.fill('evenodd'); }
function drawRoads(x, list, X, k, pad, col) { x.strokeStyle = col; list.forEach(function (r) { x.lineWidth = Math.max(1, (r.w + pad) * k); x.beginPath(); r.pts.forEach(function (p, i) { if (i) x.lineTo(X(p[0]), X(p[1])); else x.moveTo(X(p[0]), X(p[1])); }); x.stroke(); }); }

/** Маска мокрых мест для отражений огней: дороги и тротуары - да, сады и вода - нет. */
export function spbWetMask(RW) {
  const S = RW.spb, R = S.R, N = 1024, k = N / (2 * R), c = document.createElement('canvas'); c.width = c.height = N;
  const x = c.getContext('2d'), X = function (v) { return (v + R) * k; };
  x.fillStyle = '#000'; x.fillRect(0, 0, N, N);
  S.land.forEach(function (p) { drawPoly(x, p, X, '#fff'); });
  S.walk.forEach(function (p) { drawPoly(x, p, X, '#8c8c8c'); });
  S.cob.forEach(function (p) { drawPoly(x, p, X, '#aaa'); });
  S.grass.forEach(function (p) { drawPoly(x, p, X, '#000'); });
  S.paths.forEach(function (p) { drawPoly(x, p, X, '#000'); }); // гранитная крошка не блестит
  x.lineCap = 'round'; x.lineJoin = 'round'; drawRoads(x, S.minor, X, k, 0.5, '#bbb');
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.flipY = false;
  return { tex: t, x0: -R, z0: -R, size: 2 * R };
}

/** Мини-карта всего круга (k пикселей на метр). */
export function spbMinimap(RW, k) {
  const S = RW.spb, R = S.R, N = Math.round(2 * R * k), c = document.createElement('canvas'); c.width = c.height = N;
  const x = c.getContext('2d'), X = function (v) { return (v + R) * k; };
  x.fillStyle = '#2f6ea0'; x.fillRect(0, 0, N, N);
  S.land.forEach(function (p) { drawPoly(x, p, X, '#6a6e7c'); });
  S.walk.forEach(function (p) { drawPoly(x, p, X, '#41444f'); });
  S.grass.forEach(function (p) { drawPoly(x, p, X, '#3f7a3a'); });
  S.paths.forEach(function (p) { drawPoly(x, p, X, '#8a6f5e'); });
  S.cob.forEach(function (p) { drawPoly(x, p, X, '#8a7a66'); });
  x.lineCap = 'round'; x.lineJoin = 'round';
  drawRoads(x, S.minor, X, k, 0, '#565a66'); drawRoads(x, RW.roads, X, k, 0, '#6a6e7c'); drawRoads(x, S.bridges, X, k, 0, '#c9a227');
  S.b.forEach(function (o) { drawPoly(x, [o.rings[0]], X, (o.m || 0) >= LIFT_M ? '#3a3c45' : '#121318'); }); // этап 7.7: арка над проездом - светлее
  return c;
}
