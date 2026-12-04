// Этап 7.15: объёмные фасады обычных домов у камеры. Дома города - плоские стены с атласом (окна нарисованы, проёмы утоплены
// параллаксом в шейдере фасада). Вблизи поверх них ставятся настоящие детали: наличники, подоконники, сандрики и фронтончики,
// арки окон модерна с замковым камнем, балконы с решёткой, козырьки парадных, короба вывесок, межэтажные тяги, венчающий
// карниз, гранитный цоколь, водосточные трубы. Ряд клетки (витрина/парадная/окно/балкон) и стиль дома считаются тем же хешем,
// что в шейдере фасада (ground.js, F_MAP) - детали совпадают с нарисованными окнами. Всё - один BatchedMesh (1 вызов),
// пересобирается, когда камера ушла на 30 м. Без зависимостей от игры: данные стен - массив RW.facE (spb.js).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { hyp } from '../core/fmath.js'; // 14: быстрый корень вместо Math.hypot

const F = Math.fround;
function fr(x) { return x - Math.floor(x); }
/** Хеш как gH12 в шейдере (float32). */
export function gH12(x, y) {
  let a = F(fr(F(F(x) * F(0.1031)))), b = F(fr(F(F(y) * F(0.1031)))), c = a;
  const d = F(F(F(a * F(b + F(33.33))) + F(b * F(c + F(33.33)))) + F(c * F(a + F(33.33))));
  a = F(a + d); b = F(b + d); c = F(c + d);
  return fr(F(F(a + b) * c));
}
/** Зерно, стиль и ряд клетки - как в шейдере фасада. */
// 7.19: как в шейдере - зерно округлено до 1/8 (fSd = floor(vSeed * 8 + 0.5) * 0.125)
export function facSeed(bid) { const v = F(fr(F(F(bid) * F(0.6180339) + F(0.37))) * F(97)); return F(Math.floor(F(v * 8) + 0.5) * 0.125); }
export function facStyle(seed) { const h = gH12(F(seed * F(0.731)), 3.7); return h < 0.3 ? 0 : (h < 0.58 ? 1 : (h < 0.86 ? 2 : 3)); }
export function facRow(seed, bay, fl) {
  const h = gH12(F(F(bay * F(1.13)) + F(seed * F(0.37))), F(F(fl * F(1.7)) + F(5.1)));
  return fl < 0.5 ? (h < 0.3 ? 3 : 0) : ((fl < 1.5 && h < 0.45) || h < 0.1 ? 2 : 1);
}
export const FE = 14; // полей на ребро в RW.facE: lx, lz, rx, rz, nx, nz, y0, h, floors, nb, bid, r, g, b

/* ---------- заготовки в номинальной клетке 3,3 x 3,6 м (x вправо, y вверх, z наружу); пиксели атласа -> метры ---------- */
const CW = 3.3, CH = 3.6, px = function (p) { return p / 256 * CW; }, py = function (p) { return (256 - p) / 256 * CH; };
function paint(g, c) { const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c[0]; a[i * 3 + 1] = c[1]; a[i * 3 + 2] = c[2]; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }
const WH = [1, 1, 1], DK = [0.09, 0.09, 0.1], SG = [0.07, 0.075, 0.09];
/** Коробка по пикселям атласа: x0..x1 (слева), y0..y1 (сверху вниз), глубина z0..z1 (м). */
function boxP(x0, x1, y0, y1, z0, z1, c) { const a = px(x0), b = px(x1), t = py(y0), u = py(y1); return boxM(a, b, Math.min(t, u), Math.max(t, u), z0, z1, c); }
function boxM(x0, x1, y0, y1, z0, z1, c) { const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); return paint(g.toNonIndexed(), c || WH); }
function shapeP(pts, z0, z1, c) { const sh = new THREE.Shape(pts.map(function (p) { return new THREE.Vector2(px(p[0]), py(p[1])); })); const g = new THREE.ExtrudeGeometry(sh, { depth: z1 - z0, bevelEnabled: false, curveSegments: 6 }); g.translate(0, 0, z0); return paint(g.index ? g.toNonIndexed() : g, c || WH); }
/** Полукольцо арки (в пикселях): центр cx, cy, радиусы r0 < r1. */
function arcRing(cx, cy, r0, r1, z0, z1) { const pts = []; for (let j = 0; j <= 16; j++) { const a = Math.PI * j / 16; pts.push([cx + Math.cos(a) * r1, cy - Math.sin(a) * r1]); } for (let j = 16; j >= 0; j--) { const a = Math.PI * j / 16; pts.push([cx + Math.cos(a) * r0, cy - Math.sin(a) * r0]); } return shapeP(pts, z0, z1); }
function merge(list) { const g = mergeGeometries(list.map(function (q) { return q.index ? q.toNonIndexed() : q; })); g.computeBoundingSphere(); return g; }

/** Наличник окна/двери: проём x0..x1, y0 (верх) .. y1 (низ), стиль дома; sill - подоконник, hood - сандрик/фронтончик. */
function surround(x0, x1, y0, y1, style, sill, hood) {
  const L = [], arch = style === 2, r = (x1 - x0) / 2, cx = (x0 + x1) / 2;
  L.push(boxP(x0 - 12, x0, y0 - 2, y1 + 2, 0, 0.075), boxP(x1, x1 + 12, y0 - 2, y1 + 2, 0, 0.075)); // откосы-наличники
  if (arch) { L.push(arcRing(cx, y0, r, r + 12, 0, 0.075), boxP(cx - 6, cx + 6, y0 - r - 14, y0 - r + 4, 0, 0.13)); } // арка и замковый камень
  else L.push(boxP(x0 - 12, x1 + 12, y0 - 12, y0, 0, 0.075)); // верх наличника
  if (sill) { L.push(boxP(x0 - 14, x1 + 14, y1 + 2, y1 + 11, 0, 0.17), boxP(x0 - 8, x1 + 8, y1 + 11, y1 + 16, 0, 0.06)); }
  if (hood && !arch) {
    const top = y0 - 12;
    if (style === 1) L.push(shapeP([[x0 - 20, top], [x1 + 20, top], [cx, top - 28]], 0, 0.12), boxP(x0 - 22, x1 + 22, top - 2, top + 2, 0, 0.16));
    else if (style === 0) L.push(boxP(x0 - 18, x1 + 18, top - 14, top, 0, 0.12), boxP(x0 - 22, x1 + 22, top - 18, top - 14, 0, 0.19));
  }
  return L;
}
function buildTemplates() {
  const T = {};
  for (let st = 0; st < 4; st++) {
    T['w' + st] = merge(surround(82, 174, 56, 204, st, true, true)); // окно этажа
    const bal = surround(82, 174, 60, 214, st, false, true), sy = py(214), ry = sy + 0.95; // балкон: плита, решётка
    bal.push(boxP(52, 204, 214, 228, 0, 0.95), boxM(px(52), px(204), ry - 0.05, ry, 0.86, 0.94, DK));
    for (let x = px(56); x < px(202); x += 0.13) bal.push(boxM(x, x + 0.025, sy, ry, 0.88, 0.91, DK));
    for (const ex of [px(52), px(204) - 0.04]) { bal.push(boxM(ex, ex + 0.04, ry - 0.05, ry, 0, 0.94, DK)); for (let z = 0.1; z < 0.9; z += 0.13) bal.push(boxM(ex + 0.01, ex + 0.03, sy, ry, z, z + 0.025, DK)); }
    T['b' + st] = merge(bal);
    const door = surround(88, 168, 70, 226, st, false, false); door.push(boxP(72, 184, 52, 62, 0, 0.45), boxP(70, 186, 48, 52, 0.0, 0.5)); // козырёк
    T['d' + st] = merge(door);
  }
  T.shop = merge([boxP(34, 222, 40, 66, 0, 0.14, SG), boxP(30, 226, 36, 40, 0, 0.18, DK)]); // короб вывески
  T.box = merge([boxM(-0.5, 0.5, -0.5, 0.5, -0.5, 0.5)]);
  const pipe = new THREE.CylinderGeometry(0.075, 0.075, 1, 8, 1, true); pipe.translate(0, 0.5, 0.11); T.pipe = merge([paint(pipe.toNonIndexed(), WH)]);
  const fun = new THREE.CylinderGeometry(0.17, 0.08, 0.32, 8); fun.translate(0, 0, 0.11); T.fun = merge([paint(fun.toNonIndexed(), WH)]);
  return T;
}

/**
 * makeFacadeKit(edges, material, o) -> { mesh, update(cx, cz, force) }.
 * edges - Float32Array из RW.facE; o.r - радиус (м), o.max - сколько деталей, o.bal - балконы.
 */
export function makeFacadeKit(E, mat, o) {
  const T = buildTemplates(), keys = Object.keys(T);
  let nv = 0; keys.forEach(function (k) { nv += T[k].attributes.position.count; });
  const MAX = o.max || 8000, bm = new THREE.BatchedMesh(MAX, nv, nv, mat), GID = {};
  keys.forEach(function (k) { GID[k] = bm.addGeometry(T[k]); });
  bm.sortObjects = false; bm.castShadow = false; bm.receiveShadow = true; bm.name = 'facade-kit'; bm.frustumCulled = false;
  const ids = []; for (let i = 0; i < MAX; i++) { ids.push(bm.addInstance(GID.box)); bm.setVisibleAt(ids[i], false); }
  const n = E.length / FE, M = new THREE.Matrix4(), C = new THREE.Color(), seedC = new Map();
  let used = 0, lx = 1e9, lz = 1e9, lastT = -1e9, R = o.r || 90;
  // 11 (оптимизация): сетка рёбер 64 м - при пересборке смотрим только клетки у камеры, а не все стены города
  const GC = 64, grid = new Map(), stamp = new Int32Array(n); let stampN = 0;
  for (let e = 0; e < n; e++) {
    const k = e * FE, x0 = Math.min(E[k], E[k + 2]), x1 = Math.max(E[k], E[k + 2]), z0 = Math.min(E[k + 1], E[k + 3]), z1 = Math.max(E[k + 1], E[k + 3]);
    for (let i = Math.floor(x0 / GC); i <= Math.floor(x1 / GC); i++) for (let j = Math.floor(z0 / GC); j <= Math.floor(z1 / GC); j++) { const gk = (i + 2048) * 4096 + (j + 2048); let a = grid.get(gk); if (!a) grid.set(gk, a = []); a.push(e); }
  }
  const list = [], KW = ['w0', 'w1', 'w2', 'w3'], KB = ['b0', 'b1', 'b2', 'b3'], KD = ['d0', 'd1', 'd2', 'd3'], vU = new THREE.Vector3(), vV = new THREE.Vector3(), vN = new THREE.Vector3();
  const byDist = function (p, q) { return p[0] - q[0] || p[1] - q[1]; };
  const put = function (g, m, r, gg, b) { if (used >= MAX) return; const id = ids[used++]; bm.setGeometryIdAt(id, GID[g]); bm.setMatrixAt(id, m); C.setRGB(r, gg, b); bm.setColorAt(id, C); bm.setVisibleAt(id, true); };
  function update(cx, cz, now, force) {
    if (!force && (cx - lx) * (cx - lx) + (cz - lz) * (cz - lz) < 900 && now - lastT < 6) return false;
    lx = cx; lz = cz; lastT = now;
    list.length = 0; stampN++;
    for (let gi = Math.floor((cx - R) / GC), gi1 = Math.floor((cx + R) / GC); gi <= gi1; gi++) for (let gj = Math.floor((cz - R) / GC), gj1 = Math.floor((cz + R) / GC); gj <= gj1; gj++) {
    const cellE = grid.get((gi + 2048) * 4096 + (gj + 2048)); if (!cellE) continue;
    for (let ci = 0; ci < cellE.length; ci++) {
      const e = cellE[ci]; if (stamp[e] === stampN) continue; stamp[e] = stampN;
      const k = e * FE, ax = E[k], az = E[k + 1], bx = E[k + 2], bz = E[k + 3], nx = E[k + 4], nz = E[k + 5];
      const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz; let t = ((cx - ax) * dx + (cz - az) * dz) / L2; t = t < 0 ? 0 : (t > 1 ? 1 : t);
      const qx = ax + dx * t - cx, qz = az + dz * t - cz, d2 = qx * qx + qz * qz;
      if (d2 > R * R) continue;
      if ((cx - (ax + bx) / 2) * nx + (cz - (az + bz) / 2) * nz < -3) continue; // стена смотрит от камеры
      list.push([d2, e]);
    } }
    list.sort(byDist); // при равном расстоянии - по номеру стены, как при прежнем полном переборе
    const prev = used; used = 0;
    for (let li = 0; li < list.length && used < MAX; li++) {
      const k = list[li][1] * FE, ax = E[k], az = E[k + 1], bx = E[k + 2], bz = E[k + 3], nx = E[k + 4], nz = E[k + 5];
      const y0 = E[k + 6], h = E[k + 7], fl = E[k + 8], nb = E[k + 9], bid = E[k + 10];
      const L = hyp(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L, cw = L / nb, ch = (h - y0) / fl;
      let sd = seedC.get(bid); if (sd === undefined) { sd = facSeed(bid); seedC.set(bid, sd); }
      const st = facStyle(sd), hr = E[k + 11], hg = E[k + 12], hb = E[k + 13];
      const tr = hr + (0.95 - hr) * 0.6, tg = hg + (0.93 - hg) * 0.6, tb = hb + (0.88 - hb) * 0.6; // белёный декор с оттенком дома
      const near = list[li][0] < (R * 0.75) * (R * 0.75);
      // клетки: наличники, балконы, парадные, вывески
      for (let j = 0; j < fl && used < MAX; j++) for (let i = 0; i < nb && used < MAX; i++) {
        const row = facRow(sd, i, j), ox = ax + ux * cw * i, oz = az + uz * cw * i, oy = y0 + ch * j, sx = cw / CW, sy = ch / CH;
        M.set(ux * sx, 0, nx, ox, 0, sy, 0, oy, uz * sx, 0, nz, oz, 0, 0, 0, 1);
        if (row === 1) put(KW[st], M, tr, tg, tb);
        else if (row === 2) { if (o.bal !== false && near) put(KB[st], M, tr, tg, tb); else put(KW[st], M, tr, tg, tb); }
        else if (row === 3) put(KD[st], M, tr, tg, tb);
        else put('shop', M, 1, 1, 1);
      }
      // по всей длине стены: межэтажные тяги, венчающий карниз, цоколь, трубы
      const bar = function (yA, yB, z0, z1, ext, r, g, b) { const cxm = (ax + bx) / 2, czm = (az + bz) / 2, ym = (yA + yB) / 2, zm = (z0 + z1) / 2;
        M.set(ux * (L + ext), 0, nx * (z1 - z0), cxm + nx * zm, 0, yB - yA, 0, ym, uz * (L + ext), 0, nz * (z1 - z0), czm + nz * zm, 0, 0, 0, 1); put('box', M, r, g, b); };
      for (let j = 1; j < fl; j++) { const yl = y0 + ch * j; bar(yl - 0.04, yl + 0.14, 0, 0.12, 0, tr, tg, tb); bar(yl + 0.14, yl + 0.2, 0, 0.17, 0, tr, tg, tb); }
      bar(h - 0.62, h - 0.42, 0, 0.14, 0.1, tr, tg, tb); bar(h - 0.42, h - 0.14, 0, 0.3, 0.3, tr, tg, tb); bar(h - 0.14, h + 0.02, 0, 0.5, 0.6, tr * 0.92, tg * 0.92, tb * 0.92);
      if (y0 < 0.5) bar(y0 - 0.2, y0 + 0.45, 0, 0.09, 0.05, 0.36, 0.34, 0.33);
      if (L > 9 && near) { const sx = L - 0.35, ox = ax + ux * sx, oz = az + uz * sx, top = h - 0.5;
        M.makeBasis(vU.set(ux, 0, uz), vV.set(0, top - y0, 0), vN.set(nx, 0, nz)); M.setPosition(ox, y0, oz); put('pipe', M, 0.42, 0.44, 0.45);
        M.makeBasis(vU.set(ux, 0, uz), vV.set(0, 1, 0), vN.set(nx, 0, nz)); M.setPosition(ox, top - 0.1, oz); put('fun', M, 0.42, 0.44, 0.45); }
    }
    for (let i = used; i < prev; i++) bm.setVisibleAt(ids[i], false);
    return true;
  }
  return { mesh: bm, update: update, count: function () { return used; } };
}
