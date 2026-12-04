// мир RW: склейка геометрии, пачки, столкновения, видимость
// Этап 13: перенесено из game.js без изменений логики (tools/modules/split.mjs). Описание системы - docs/modules/.
import * as THREE from 'three';
import * as QL from '../../core/quality.js';
import { copyPatch, SKY_STARS } from '../../render/ground.js';
import { spbRoofH } from '../../world/spb.js';
import { LOOK, PBR } from '../boot/pre.js';
import { ConeG, CylG, RBox, SphG, TorG, cachedTex, canvasTex, glow, hash, mat, mesh, rbox, renderer, textTex } from '../state.js';
import { buildCar } from '../oldmodes/runnermodels.js';
import { FAC_RACE, FMAT, ROOF_M, SIGNM, SIGNS, facCol, facadeGeo } from './facades.js';
import { rwGroundH, rwInWater, rwNearRound, rwRectHitsRound } from './rwgraph.js';
import { mergeModel } from '../vehicles/vcmodel.js';
import { hyp } from '../../core/fmath.js'; // 14: быстрый корень вместо Math.hypot

export var BATCH_MATS, BATCH_GEO;

/* =====================================================================
   ГОНКА v3: БОЛЬШАЯ ОТКРЫТАЯ КАРТА - порт с причалами, центр с кольцами,
   бульвар, огромный парк с озёрами в кольцевой, окраины. Всё мелкое - ломается.
   ===================================================================== */
export var RW = {
  W: 18, CW: 9, built: false, LIMX: 430, LIMZ: 268, LIM: 430, canalEnd: -141,
  GX: [-268, -200, -130, -60, 10], GZ: [-245, -165, -85, -20, 20, 85, 165, 245],
  PC: [225, 0], PR: 165, PIERS: [-205, -125, 60, 140, 215],
  boxes: [], circles: [], grid: {}, cell: 16, ramps: [], spots: [], nitroSpots: [], canSpots: [], crateSpots: [], cams: [], puddles: [], pits: [],
  shooters: [], arches: [], rounds: [], parks: [], props: [], blocks: [], parkedSpots: [], roads: [], gv: [], junc: [], lakes: [], piers: [], bridges: [], leaves: [], bridgeAng: 0
};
export function rwHash(a, b) { return hash(a * 13.17 + 5.3, b * 7.71 + 220); }
var RW_TAGH = { parapet: 0.9, rail: 1.0, booth: 3.6, lamp: 5, tree: 6, fountain: 1.0, column: 30, fence: 2.2, pipe: 1.6, statue: 6, crane: 40, garage: 2.4, pole: 2.5 };

/* --- слияние геометрии --- */
export function geoMerge(parts) {
  var nV = 0, nI = 0;
  parts.forEach(function (p) { nV += p.geo.attributes.position.count; nI += p.geo.index ? p.geo.index.count : p.geo.attributes.position.count; });
  var pos = new Float32Array(nV * 3), nor = new Float32Array(nV * 3), uv = new Float32Array(nV * 2), idx = new Uint32Array(nI), hasC = parts.every(function (p) { return !!p.geo.attributes.color; }), col = hasC ? new Float32Array(nV * 3) : null;
  var vo = 0, io = 0, m = new THREE.Matrix4(), nm = new THREE.Matrix3(), v = new THREE.Vector3();
  parts.forEach(function (p) {
    var g = p.geo, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, i;
    if (p.m) m.copy(p.m);
    else { m.makeRotationY(p.ry || 0); if (p.rx) m.multiply(new THREE.Matrix4().makeRotationX(p.rx)); if (p.rz) m.multiply(new THREE.Matrix4().makeRotationZ(p.rz)); m.setPosition(p.x || 0, p.y || 0, p.z || 0); }
    nm.getNormalMatrix(m);
    for (i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(m); pos[(vo + i) * 3] = v.x; pos[(vo + i) * 3 + 1] = v.y; pos[(vo + i) * 3 + 2] = v.z;
      v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); nor[(vo + i) * 3] = v.x; nor[(vo + i) * 3 + 1] = v.y; nor[(vo + i) * 3 + 2] = v.z;
      if (U) { uv[(vo + i) * 2] = U.getX(i); uv[(vo + i) * 2 + 1] = U.getY(i); }
      if (col) { var Cc = g.attributes.color; col[(vo + i) * 3] = Cc.getX(i); col[(vo + i) * 3 + 1] = Cc.getY(i); col[(vo + i) * 3 + 2] = Cc.getZ(i); }
    }
    if (g.index) for (i = 0; i < g.index.count; i++) idx[io + i] = g.index.getX(i) + vo;
    else for (i = 0; i < P.count; i++) idx[io + i] = vo + i;
    vo += P.count; io += g.index ? g.index.count : P.count;
  });
  var out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  if (col) out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  out.setIndex(new THREE.BufferAttribute(idx, 1)); out.computeBoundingSphere();
  return out;
}
export function Batch() { this.list = {}; this.mats = {}; }
/* «простой» материал (без текстур, правок шейдера, прозрачности) - можно слить с такими же, отличающимися цветом */
function plainClass(m) {
  if (!(m.isMeshStandardMaterial || m.isMeshLambertMaterial) || m.isMeshPhysicalMaterial) return null;
  if (m.map || m.emissiveMap || m.normalMap || m.roughnessMap || m.metalnessMap || m.alphaMap || m.aoMap || m.lightMap || m.envMap) return null;
  if (m.transparent || m.vertexColors || m.alphaTest > 0 || m.userData.paint || m.userData.gk) return null;
  if (m.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile && !m.userData.keepPatch) return null; // 7.12: камень с текстурой - сливается по своему классу
  return [m.userData.keepPatch ? 'stone' + m.userData.sk : '', m.type, m.roughness, m.metalness, m.emissive ? m.emissive.getHexString() : '', m.emissiveIntensity, m.side, m.flatShading, m.envMapIntensity, m.fog, m.opacity].join('|');
}
var BATCH_WHITE = {};
export function batchMat(m) { var c = BATCH_MATS.get(m); if (!c) { c = m.clone(); copyPatch(m, c); BATCH_MATS.set(m, c); } return c; }
function batchGeo(g) {
  var n = BATCH_GEO.get(g); if (n) return n;
  n = new THREE.BufferGeometry(); var cnt = g.attributes.position.count;
  n.setAttribute('position', g.attributes.position);
  n.setAttribute('normal', g.attributes.normal || (g.computeVertexNormals(), g.attributes.normal));
  n.setAttribute('uv', g.attributes.uv || new THREE.BufferAttribute(new Float32Array(cnt * 2), 2));
  if (g.attributes.color) n.setAttribute('color', g.attributes.color);
  if (g.index) n.setIndex(g.index); else { var ix = new Uint32Array(cnt); for (var i = 0; i < cnt; i++) ix[i] = i; n.setIndex(new THREE.BufferAttribute(ix, 1)); }
  BATCH_GEO.set(g, n); return n;
}
function batchBuild(items, material, colored) {
  var ids = new Map(), vC = 0, iC = 0;
  items.forEach(function (p) { var g = batchGeo(p.geo); if (!ids.has(g)) { ids.set(g, -1); vC += g.attributes.position.count; iC += g.index.count; } });
  var bm = new THREE.BatchedMesh(items.length, vC, iC, material);
  bm.sortObjects = false; bm.perObjectFrustumCulled = true;
  var m = new THREE.Matrix4(), t = new THREE.Matrix4();
  items.forEach(function (p) {
    var g = batchGeo(p.geo), id = ids.get(g); if (id < 0) { id = bm.addGeometry(g); ids.set(g, id); }
    if (p.m) m.copy(p.m);
    else { m.makeRotationY(p.ry || 0); if (p.rx) m.multiply(t.makeRotationX(p.rx)); if (p.rz) m.multiply(t.makeRotationZ(p.rz)); m.setPosition(p.x || 0, p.y || 0, p.z || 0); }
    var ii = bm.addInstance(id); bm.setMatrixAt(ii, m);
    if (colored) bm.setColorAt(ii, p.col);
  });
  return bm;
}
var BOXG = {};
export function boxG(w, h, d) { var k = w + '_' + h + '_' + d; return BOXG[k] || (BOXG[k] = new THREE.BoxGeometry(w, h, d)); }

/* --- коллизии --- */
function rwCellKeys(x0, z0, x1, z1) { var c = RW.cell, out = []; for (var i = Math.floor(x0 / c); i <= Math.floor(x1 / c); i++) for (var j = Math.floor(z0 / c); j <= Math.floor(z1 / c); j++) out.push(i + ',' + j); return out; }
/** 11: сетка «зебр» с числовыми ключами (строится один раз из RW.xgrid; та же клетка 32 м, те же списки) */
export function xgN() {
  var G = RW.xgrid; if (!G) return null;
  if (RW.xgridN && RW.xgridSrc === G) return RW.xgridN;
  var M = new Map(); for (var k in G) { var c = k.indexOf(','); M.set(rwGK(+k.slice(0, c), +k.slice(c + 1)), G[k]); }
  RW.xgridN = M; RW.xgridSrc = G; return M;
}
export function rwGK(i, j) { return (i + 2048) * 4096 + (j + 2048); } // 11: числовой ключ клетки (строка «i,j» в каждом запросе - мусор)
function rwAdd(col) { var c = RW.cell; for (var i = Math.floor(col.x0 / c); i <= Math.floor(col.x1 / c); i++) for (var j = Math.floor(col.z0 / c); j <= Math.floor(col.z1 / c); j++) { var k = i + ',' + j, L = RW.grid[k]; if (!L) { L = RW.grid[k] = []; (RW.gridN || (RW.gridN = new Map())).set(rwGK(i, j), L); } L.push(col); } }
export function rwBox(x0, z0, x1, z1, tag, h, plat, y0) { var b = { box: true, x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1), tag: tag || 'wall', h: h || RW_TAGH[tag] || 99, plat: !!plat, y0: y0 || 0 }; RW.boxes.push(b); rwAdd(b); return b; }
export function rwCircle(x, z, r, tag, h) { var c = { box: false, x: x, z: z, r: r, x0: x - r, x1: x + r, z0: z - r, z1: z + r, tag: tag || 'pole', h: h || RW_TAGH[tag] || 99, y0: 0 }; RW.circles.push(c); rwAdd(c); return c; }
/* этап 2.5: стена-отрезок. С нормалью (nx, nz) - односторонняя (стена дома: выталкивает наружу, даже если машина
   заехала за линию на пару метров), без нормали - двусторонняя (парапет, перила, граница карты). */
export function rwSeg(ax, az, bx, bz, r, tag, h, nx, nz) {
  var p = (nx || nz) ? r + 2 : r;
  var c = { box: false, seg: true, ax: ax, az: az, bx: bx, bz: bz, r: r, nx: nx || 0, nz: nz || 0, x: (ax + bx) / 2, z: (az + bz) / 2, x0: Math.min(ax, bx) - p, x1: Math.max(ax, bx) + p, z0: Math.min(az, bz) - p, z1: Math.max(az, bz) + p, tag: tag || 'wall', h: h || RW_TAGH[tag] || 99, y0: 0 };
  rwAdd(c); return c;
}
var SEGH = { nx: 0, nz: 0, pen: 0 };
/* касание круга (x, z, rad) со стеной-отрезком: нормаль выталкивания и глубина или null */
export function rwSegHit(c, x, z, rad) {
  var dx = c.bx - c.ax, dz = c.bz - c.az, L2 = dx * dx + dz * dz, t = L2 > 1e-9 ? ((x - c.ax) * dx + (z - c.az) * dz) / L2 : 0, rr = rad + c.r;
  if (c.nx || c.nz) {
    var sd = (x - c.ax) * c.nx + (z - c.az) * c.nz;
    if (sd >= rr || sd < -3) return null;
    if (t >= 0 && t <= 1) { SEGH.nx = c.nx; SEGH.nz = c.nz; SEGH.pen = rr - sd; return SEGH; }
    if (sd <= 0) return null;
  }
  var tc = t < 0 ? 0 : (t > 1 ? 1 : t), ex = x - c.ax - dx * tc, ez = z - c.az - dz * tc, d2 = ex * ex + ez * ez;
  if (d2 >= rr * rr) return null;
  var d = Math.sqrt(d2);
  if (d < 1e-5) { var L = Math.sqrt(L2) || 1; ex = -dz / L; ez = dx / L; d = 1; SEGH.pen = rr; } else SEGH.pen = rr - d;
  SEGH.nx = ex / d; SEGH.nz = ez / d; return SEGH;
}
var RW_STAMP = 0;
export function rwQuery(x, z, r, into) {
  RW_STAMP++; var out = into || [], G = RW.gridN, cs = RW.cell; if (into) into.length = 0; if (!G) return out;
  for (var i = Math.floor((x - r) / cs), i1 = Math.floor((x + r) / cs); i <= i1; i++) for (var k = Math.floor((z - r) / cs), k1 = Math.floor((z + r) / cs); k <= k1; k++) {
    var L = G.get(rwGK(i, k)); if (!L) continue; for (var j = 0; j < L.length; j++) { var c = L[j]; if (c._s !== RW_STAMP) { c._s = RW_STAMP; out.push(c); } } }
  return out;
}
export var RWQ_B = [], RWQ_G = []; // 11: общие списки для частых проверок (дом, земля) - результат читается сразу, вложенных запросов нет
var SPB_IN = { spb: true };
export function rwInBuilding(x, z, y) { if (RW.spb) { var hb = spbRoofH(RW, x, z); if (hb > 3 && y < hb && y > -0.5) return SPB_IN; } var L = rwQuery(x, z, 0.1, RWQ_B); for (var i = 0; i < L.length; i++) { var c = L[i]; if (c.box && c.h > 3 && x > c.x0 && x < c.x1 && z > c.z0 && z < c.z1 && y < c.h && y > c.y0 - 0.5) return c; } return null; }
/* видимость по прямой (дома перекрывают) */
export function rwLOS(x0, y0, z0, x1, y1, z1) {
  var d = hyp(x1 - x0, z1 - z0), n = Math.ceil(d / 3);
  for (var k = 1; k < n; k++) { var f = k / n, x = x0 + (x1 - x0) * f, z = z0 + (z1 - z0) * f, y = y0 + (y1 - y0) * f; if (rwInBuilding(x, z, y)) return false; }
  return true;
}
/* мир для кино-камеры (этап 4.2, render/camera.js): дома, край карты, земля, вода, видимость */
export var CAMW = {
  blocked: function (x, y, z) { return Math.abs(x) > RW.LIMX + 1 || Math.abs(z) > RW.LIMZ + 1 || !!rwInBuilding(x, z, y); },
  ground: function (x, z, y) { return rwGroundH(x, z, y); },
  water: function (x, z) { return rwInWater(x, z); },
  los: function (x0, y0, z0, x1, y1, z1) { return rwLOS(x0, y0, z0, x1, y1, z1); }
};

/* --- небо --- */
export function rwSky(sc) {
  var m = new THREE.ShaderMaterial({
    uniforms: { top: { value: new THREE.Color(LOOK.raceSky[0]) }, mid: { value: new THREE.Color(LOOK.raceSky[1]) }, bot: { value: new THREE.Color(LOOK.raceSky[2]) } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 mid; uniform vec3 bot; varying vec3 vP; void main(){ float h = normalize(vP).y; vec3 c = h > 0.06 ? mix(mid, top, smoothstep(0.06, 0.5, h)) : mix(bot, mid, smoothstep(-0.02, 0.06, h));' + (PBR ? SKY_STARS : '') + ' gl_FragColor = vec4(c, 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',
    side: THREE.BackSide, depthWrite: false, fog: false
  });
  var s = new THREE.Mesh(new THREE.SphereGeometry(470, 32, 16), m); s.renderOrder = -10; sc.add(s);
  var moon = new THREE.Mesh(new THREE.SphereGeometry(9, 24, 16), new THREE.MeshBasicMaterial({ color: '#fff3d6', fog: false })); moon.position.set(-160, 120, -340); s.add(moon);
  var mg = glow('#ffd9a0', 70, s, 0.45, null, true); mg.position.copy(moon.position); mg.material.fog = false;
  return s;
}

/* --- трамплин (может стоять на крыше: base) --- */
export function rwRampMake(x, z, ang, len, w, h, base, col) {
  var fx = -Math.sin(ang), fz = -Math.cos(ang), r = { x: x, z: z, fx: fx, fz: fz, len: len, w: w, h: h, b: base || 0, ang: ang };
  var shape = new THREE.Shape(); shape.moveTo(-len / 2, 0); shape.lineTo(len / 2, 0); shape.lineTo(len / 2, h); shape.lineTo(-len / 2, 0);
  var geo = new THREE.ExtrudeGeometry(shape, { depth: w, bevelEnabled: false }); geo.translate(0, 0, -w / 2);
  var m = new THREE.Mesh(geo, mat(col || '#f4bd00')); m.rotation.y = Math.atan2(-fz, fx); m.position.set(x, (base || 0) + 0.02, z); m.castShadow = m.receiveShadow = true; RW.scene.add(m);
  var st = new THREE.Mesh(new THREE.PlaneGeometry(hyp(len, h) * 0.96, w * 0.86), new THREE.MeshBasicMaterial({ map: cachedTex('rampst', function () { return canvasTex(128, 64, function (c) { c.fillStyle = '#f4bd00'; c.fillRect(0, 0, 128, 64); c.fillStyle = '#1d2026'; for (var k = -4; k < 12; k++) { c.beginPath(); c.moveTo(k * 16, 64); c.lineTo(k * 16 + 8, 64); c.lineTo(k * 16 + 40, 0); c.lineTo(k * 16 + 32, 0); c.fill(); } }); }) }));
  var holder = new THREE.Group(); holder.position.set(x, (base || 0) + h / 2 + 0.06, z); holder.rotation.y = Math.atan2(-fz, fx); RW.scene.add(holder);
  var tilt = new THREE.Group(); tilt.rotation.z = Math.atan2(h, len); holder.add(tilt); st.rotation.x = -Math.PI / 2; tilt.add(st);
  RW.ramps.push(r); return r;
}

/* --- обычный квартал --- */
export function rwBuildingsBlock(bt, b) {
  var i = b.i, j = b.j, ins = 3, X0 = b.x0 + ins, X1 = b.x1 - ins, Z0 = b.z0 + ins, Z1 = b.z1 - ins, h0 = rwHash(i, j), al = 6, parts = [];
  if (h0 < 0.3) { var mx = (X0 + X1) / 2; parts.push([X0, Z0, mx - al / 2, Z1], [mx + al / 2, Z0, X1, Z1]); }
  else if (h0 < 0.6) { var mz = (Z0 + Z1) / 2; parts.push([X0, Z0, X1, mz - al / 2], [X0, mz + al / 2, X1, Z1]); }
  else if (h0 < 0.85) { var mx2 = (X0 + X1) / 2, mz2 = (Z0 + Z1) / 2; parts.push([X0, Z0, mx2 - al / 2, mz2 - al / 2], [mx2 + al / 2, Z0, X1, mz2 - al / 2], [X0, mz2 + al / 2, mx2 - al / 2, Z1], [mx2 + al / 2, mz2 + al / 2, X1, Z1]); }
  else parts.push([X0, Z0, X1, Z1]);
  parts.forEach(function (p, n) {
    if (rwRectHitsRound(p[0], p[1], p[2], p[3], 17)) {
      var R = rwNearRound((p[0] + p[2]) / 2, (p[1] + p[3]) / 2, 90);
      if (R) { if (Math.abs(R.x - p[0]) < Math.abs(R.x - p[2])) p[0] = Math.max(p[0], R.x + 17); else p[2] = Math.min(p[2], R.x - 17); }
      if (p[2] - p[0] < 6 || rwRectHitsRound(p[0], p[1], p[2], p[3], 17)) return;
    }
    rwHouse(bt, p, i * 7 + n, j + 3, true);
  });
  for (var q = 0; q < 3; q++) {
    var ex = rwHash(q, i * 9 + j) > 0.5, px = ex ? (rwHash(q + 1, j) > 0.5 ? b.x0 + 1.2 : b.x1 - 1.2) : b.x0 + 4 + rwHash(q, j * 3 + i) * (b.w - 8);
    var pz = ex ? b.z0 + 4 + rwHash(q + 2, i) * (b.d - 8) : (rwHash(q + 3, i) > 0.5 ? b.z0 + 1.2 : b.z1 - 1.2);
    if (!rwNearRound(px, pz, 16)) RW.props.push({ x: px, z: pz, kind: q % 3 });
  }
}
export function rwHouse(bt, p, s1, s2, signs, hOver) {
  var w = p[2] - p[0], d = p[3] - p[1], cx = (p[0] + p[2]) / 2, cz = (p[1] + p[3]) / 2;
  var h = hOver || (10 + Math.floor(rwHash(s1, s2) * 6) * 2.4), fv = Math.floor(rwHash(s1 + 3, s2 * 5) * 8);
  if (FAC_RACE) bt.addC('fac', FAC_RACE, facadeGeo(w, h, d), cx, h / 2, cz, facCol(s1, s2)); else bt.add('fac' + fv, FMAT[fv], facadeGeo(w, h, d), cx, h / 2, cz);
  bt.add('roof', ROOF_M[Math.floor(rwHash(cx * 0.37 + 5, cz * 0.53) * ROOF_M.length)] || RW.mats.roof, boxG(w + 0.8, 0.5, d + 0.8), cx, h + 0.25, cz);
  bt.add('trim', RW.mats.trim, boxG(w + 0.5, 0.4, d + 0.5), cx, h - 0.4, cz);
  bt.add('trim', RW.mats.trim, boxG(w + 0.3, 0.25, d + 0.3), cx, 3.0, cz);
  if (rwHash(s1, s2 + 1) > 0.4) bt.add('chim', mat('#7a5c50'), boxG(0.8, 1.6, 0.8), cx + w * 0.25, h + 1.0, cz - d * 0.2);
  rwBox(p[0], p[1], p[2], p[3], 'building', h + 0.5, true);
  if (signs) {
    var si = Math.floor(rwHash(s1 * 3, s2 * 11) * SIGNS.length);
    if (SIGNM[si] && rwHash(s1 + 4, s2) > 0.25) {
      bt.add('sign' + si, SIGNM[si], new THREE.PlaneGeometry(Math.min(w * 0.6, 9), 1.1), cx, 3.7, p[3] + 0.06, 0);
      bt.add('sign' + si, SIGNM[si], new THREE.PlaneGeometry(Math.min(w * 0.6, 9), 1.1), cx, 3.7, p[1] - 0.06, Math.PI);
    }
  }
  return h;
}
/* --- двор-колодец с арками --- */
export function rwYard(bt, b) {
  var D = 9, AW = 6.6, AH = 4.6, ns = (b.i + b.j) % 2 === 0, h = 12 + Math.floor(rwHash(b.i, b.j) * 4) * 2.4, fv = Math.floor(rwHash(b.j, b.i) * 8);
  var x0 = b.x0 + 2, x1 = b.x1 - 2, z0 = b.z0 + 2, z1 = b.z1 - 2, ax = (x0 + x1) / 2, az = (z0 + z1) / 2;
  function house(p) { if (p[2] - p[0] > 1 && p[3] - p[1] > 1) rwHouse(bt, p, b.i * 11 + Math.round(p[0]), b.j, false, h); }
  function arch(cx, cz, alongZ, outer) {
    var w = alongZ ? AW : D, d = alongZ ? D : AW;
    bt.add('fac' + fv, FMAT[fv], facadeGeo(w, h - AH, d), cx, AH + (h - AH) / 2, cz);
    bt.add('roof', ROOF_M[Math.floor(rwHash(cx * 0.37 + 5, cz * 0.53) * ROOF_M.length)] || RW.mats.roof, boxG(w + 0.8, 0.5, d + 0.8), cx, h + 0.25, cz);
    bt.add('archin', mat('#3a3440'), boxG(w - 0.2, 0.3, d - 0.2), cx, AH - 0.1, cz);
    rwBox(cx - w / 2, cz - d / 2, cx + w / 2, cz + d / 2, 'archtop', h + 0.5, true, AH);
    RW.arches.push({ x: cx, z: cz, alongZ: alongZ, w: w, d: d, gx: alongZ ? cx : outer, gz: alongZ ? outer : cz });
  }
  if (ns) {
    house([x0, z0, ax - AW / 2, z0 + D]); house([ax + AW / 2, z0, x1, z0 + D]); arch(ax, z0 + D / 2, true, z0 + 0.4);
    house([x0, z1 - D, ax - AW / 2, z1]); house([ax + AW / 2, z1 - D, x1, z1]); arch(ax, z1 - D / 2, true, z1 - 0.4);
    house([x0, z0 + D, x0 + D, z1 - D]); house([x1 - D, z0 + D, x1, z1 - D]);
  } else {
    house([x0, z0, x0 + D, az - AW / 2]); house([x0, az + AW / 2, x0 + D, z1]); arch(x0 + D / 2, az, false, x0 + 0.4);
    house([x1 - D, z0, x1, az - AW / 2]); house([x1 - D, az + AW / 2, x1, z1]); arch(x1 - D / 2, az, false, x1 - 0.4);
    house([x0 + D, z0, x1 - D, z0 + D]); house([x0 + D, z1 - D, x1 - D, z1]);
  }
  var ix0 = x0 + D, ix1 = x1 - D, iz0 = z0 + D, iz1 = z1 - D;
  if (ix1 - ix0 > 12 && iz1 - iz0 > 12) {
    var gm = mat('#7d8a96');
    for (var g = 0; g < 3; g++) { var gx = ix0 + 1 + g * 3.4, gz = iz0 + 2.6; rbox(3.2, 2.4, 4.2, 0.15, gm, gx + 1.6, 1.2, gz, RW.scene); rwBox(gx, gz - 2.1, gx + 3.2, gz + 2.1, 'garage', 2.4, true); }
    var sw = mat('#e63946'); rbox(0.15, 2.4, 0.15, 0.05, sw, ix1 - 3, 1.2, iz1 - 4, RW.scene); rbox(0.15, 2.4, 0.15, 0.05, sw, ix1 - 3, 1.2, iz1 - 1.6, RW.scene); rbox(0.15, 0.15, 2.6, 0.05, sw, ix1 - 3, 2.4, iz1 - 2.8, RW.scene);
    rwCircle(ix1 - 3, iz1 - 2.8, 1.3, 'pole', 2.5);
    for (var q = 0; q < 4; q++) RW.props.push({ x: ix0 + 2 + q * 1.4, z: iz1 - 1.5, kind: q % 2 ? 0 : 3 });
    RW.crateSpots.push([(ix0 + ix1) / 2, (iz0 + iz1) / 2]);
    RW.shooters.push({ x: ix1 - 2, z: iz0 + 2, y: 0 });
  }
}
/* --- паркинг с выездом на крышу --- */
export function rwGarage(bt, b) {
  var top = 6, px0 = b.x0 + 3, px1 = b.x1 - 3, pz0 = b.z0 + 5, pz1 = b.z0 + 23, gm = mat('#8a8f98'), dark = mat('#4a4f58');
  bt.add('garage', gm, boxG(px1 - px0, top, pz1 - pz0), (px0 + px1) / 2, top / 2, (pz0 + pz1) / 2);
  for (var f = 0; f < 2; f++) bt.add('gstrip', dark, boxG(px1 - px0 + 0.1, 0.9, pz1 - pz0 + 0.1), (px0 + px1) / 2, 1.5 + f * 2.6, (pz0 + pz1) / 2);
  bt.add('groof', mat('#55585f'), boxG(px1 - px0, 0.1, pz1 - pz0), (px0 + px1) / 2, top + 0.05, (pz0 + pz1) / 2);
  for (var m = px0 + 10; m < px1 - 2; m += 4) bt.add('mark', RW.mats.white, boxG(0.15, 0.02, 4), m, top + 0.11, pz1 - 3);
  rwBox(px0, pz0, px1, pz1, 'building', top, true);
  var lbl = new THREE.Mesh(new THREE.PlaneGeometry(10, 1.6), new THREE.MeshBasicMaterial({ map: textTex(['ПАРКИНГ · ЗАЕЗД НА КРЫШУ'], '#1f4fd1', '#ffffff', 512, 96, 36) })); lbl.position.set((px0 + px1) / 2 + 6, 4.6, pz1 + 0.06); RW.scene.add(lbl);
  rwRampMake(px0 + 4, (pz1 + b.z1) / 2 + 3, 0, b.z1 - pz1 + 6, 6.5, top, 0, '#9aa0a8');
  bt.add('rrail', mat('#e63946'), boxG(0.25, 0.6, pz1 - pz0), px1 - 0.1, top + 0.3, (pz0 + pz1) / 2);
  rwRampMake((px0 + px1) / 2 + 6, pz0 + 3.2, 0, 6, 5, 1.7, top, '#ff8c42');
  var kick = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.2), new THREE.MeshBasicMaterial({ map: textTex(['ПРЫГАЙ ЧЕРЕЗ КАНАЛ!'], '#ff8c42', '#1d2026', 512, 64, 34), side: THREE.DoubleSide })); kick.position.set((px0 + px1) / 2 + 6, top + 3.4, pz0 + 7); RW.scene.add(kick);
  RW.spots.push([(px0 + px1) / 2 - 8, (pz0 + pz1) / 2, top]);
  RW.shooters.push({ x: px1 - 3, z: pz1 - 2, y: top });
  RW.crateSpots.push([px1 - 6, (pz0 + pz1) / 2, top]);
  for (var c = 0; c < 3; c++) RW.parkedSpots.push([px0 + 16 + c * 4.2, b.z1 - 5, Math.PI]);
}
/* --- стройка --- */
export function rwConstruction(bt, b) {
  var fence = mat('#2f6b3a'), pipeM = mat('#c75b39'), conc = mat('#a7a29a');
  var x0 = b.x0 + 1, x1 = b.x1 - 1, z0 = b.z0 + 1, z1 = b.z1 - 1, gx = (x0 + x1) / 2, gz = (z0 + z1) / 2;
  function fenceSeg(ax, az, bx2, bz2) { var w = Math.abs(bx2 - ax) || 0.2, d = Math.abs(bz2 - az) || 0.2; bt.add('fence', fence, boxG(w, 2.2, d), (ax + bx2) / 2, 1.1, (az + bz2) / 2); rwBox(ax - 0.1, az - 0.1, bx2 + 0.1, bz2 + 0.1, 'fence'); }
  fenceSeg(x0, z0, gx - 7, z0); fenceSeg(gx + 7, z0, x1, z0); fenceSeg(x0, z1, gx - 7, z1); fenceSeg(gx + 7, z1, x1, z1); fenceSeg(x0, z0, x0, z1); fenceSeg(x1, z0, x1, gz - 7); fenceSeg(x1, gz + 7, x1, z1);
  var sign = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.4), new THREE.MeshBasicMaterial({ map: textTex(['СТРОЙКА · ЖК «ГЕГИЧ-ПАРК»'], '#ffd23f', '#1d2026', 512, 80, 34), side: THREE.DoubleSide })); sign.position.set(x0 + 12, 2.9, z0 - 0.1); RW.scene.add(sign);
  var sx0 = x0 + 4, sx1 = x0 + 26, sz0 = z1 - 22, sz1 = z1 - 4, top = 3.2;
  bt.add('slabC', conc, boxG(sx1 - sx0, 0.6, sz1 - sz0), (sx0 + sx1) / 2, top - 0.3, (sz0 + sz1) / 2);
  for (var cx = sx0 + 1; cx <= sx1 - 1; cx += 6.6) for (var cz = sz0 + 1; cz <= sz1 - 1; cz += 5.6) { bt.add('colC', conc, boxG(0.7, top - 0.6, 0.7), cx, (top - 0.6) / 2, cz); bt.add('colC', conc, boxG(0.6, 3, 0.6), cx, top + 1.5, cz); rwCircle(cx, cz, 0.5, 'pole', top - 0.6); }
  rwBox(sx0, sz0, sx1, sz1, 'slab', top, true, top - 0.6);
  rwRampMake(sx1 + 4.5, (sz0 + sz1) / 2, Math.PI / 2, 9, 5, top, 0, '#b08850');
  RW.spots.push([(sx0 + sx1) / 2, (sz0 + sz1) / 2, top]);
  RW.shooters.push({ x: sx0 + 3, z: sz0 + 3, y: top });
  rwRampMake(x1 - 12, gz - 8, Math.PI / 2, 7, 5, 1.6, 0, '#d9b36c'); rwRampMake(x1 - 19, gz - 8, -Math.PI / 2, 7, 5, 1.6, 0, '#d9b36c');
  for (var p = 0; p < 4; p++) { var pp = mesh(CylG(0.55, 0.55, 7, 14), pipeM, x1 - 15, 0.55 + (p > 2 ? 1 : 0), z0 + 5 + p * 1.15, RW.scene); pp.rotation.z = Math.PI / 2; }
  rwBox(x1 - 18.5, z0 + 4.4, x1 - 11.5, z0 + 9.2, 'pipe', 1.6);
  var cr = mat('#ffcc00'); bt.add('crane', cr, boxG(1.6, 30, 1.6), gx + 4, 15, gz + 2); bt.add('crane', cr, boxG(26, 1.2, 1.2), gx + 10, 29.5, gz + 2); bt.add('crane', mat('#33363d'), boxG(3, 2, 3), gx + 4, 31, gz + 2);
  bt.add('crane', mat('#5a5f69'), boxG(3, 1.5, 3), gx + 4, 0.75, gz + 2); rwBox(gx + 2.5, gz + 0.5, gx + 5.5, gz + 3.5, 'crane');
  mesh(CylG(0.04, 0.04, 14, 6), mat('#222'), gx + 18, 22, gz + 2, RW.scene); mesh(RBox(1.6, 1.2, 1.6, 0.1), mat('#7a5c50'), gx + 18, 14.5, gz + 2, RW.scene);
  for (var q = 0; q < 8; q++) RW.props.push({ x: x0 + 30 + (q % 4) * 2.2, z: z0 + 8 + Math.floor(q / 4) * 3, kind: q % 2 ? 3 : 1 });
  RW.crateSpots.push([gx + 8, gz + 10]);
}
/* --- рынок --- */
export function rwMarket(bt, b) {
  var cols = ['#e63946', '#2a9d8f', '#f4a261', '#3d5a80', '#e9c46a'];
  for (var r = 0; r < 3; r++) for (var c = 0; c < 4; c++) {
    var x = b.x0 + 7 + c * ((b.w - 14) / 3), z = b.z0 + 8 + r * ((b.d - 16) / 2), col = cols[(r * 4 + c) % cols.length];
    bt.add('awn' + col, mat(col), boxG(4.2, 0.12, 3), x, 2.6, z, 0, 0, 0.12);
    for (var k = 0; k < 4; k++) bt.add('mpost', mat('#555555'), CylG(0.05, 0.05, 2.6, 6), x + (k % 2 ? 1.9 : -1.9), 1.3, z + (k > 1 ? 1.3 : -1.3));
    RW.props.push({ x: x - 1, z: z, kind: 2 }, { x: x + 1, z: z, kind: 2 }, { x: x, z: z + 0.9, kind: 3 });
  }
  var sign = new THREE.Mesh(new THREE.PlaneGeometry(10, 1.6), new THREE.MeshBasicMaterial({ map: textTex(['РЫНОК «У ВАСИ»'], '#e63946', '#ffffff', 512, 80, 40), side: THREE.DoubleSide })); sign.position.set(b.cx, 4.2, b.z1 - 0.5);
  RW.scene.add(sign); bt.add('mpost', mat('#555555'), CylG(0.12, 0.12, 4, 8), b.cx - 5, 2, b.z1 - 0.5); bt.add('mpost', mat('#555555'), CylG(0.12, 0.12, 4, 8), b.cx + 5, 2, b.z1 - 0.5);
  RW.shooters.push({ x: b.x1 - 3, z: b.z0 + 3, y: 0 }); RW.crateSpots.push([b.cx, b.cz]);
}
export function rwPark(bt, b) {
  var cx = b.cx, cz = b.cz, i = b.i, j = b.j;
  bt.add('path', mat('#c8b48e'), boxG(b.w - 2, 0.16, 5), cx, 0.08, cz); bt.add('path', mat('#c8b48e'), boxG(5, 0.16, b.d - 2), cx, 0.08, cz);
  var trees = [];
  for (var n = 0; n < 22; n++) {
    var tx = b.x0 + 3 + rwHash(n, i * 31 + j) * (b.w - 6), tz = b.z0 + 3 + rwHash(n + 50, j * 17 + i) * (b.d - 6);
    if (Math.abs(tx - cx) < 5 || Math.abs(tz - cz) < 5 || rwNearRound(tx, tz, 17)) continue;
    trees.push([tx, tz, 0.8 + rwHash(n, 9) * 0.5]);
  }
  trees.forEach(function (t) { RW.props.push({ x: t[0], z: t[1], kind: 'tree', s: t[2] }); });
  if ((i + j) % 2 === 0) {
    var fm = mat('#a7a29a');
    mesh(CylG(3, 3.2, 0.7, 28), fm, cx, 0.35, cz, RW.scene); mesh(CylG(2.6, 2.6, 0.1, 28), new THREE.MeshPhongMaterial({ color: '#4fa3d8', emissive: '#103a5a', shininess: 80 }), cx, 0.66, cz, RW.scene);
    mesh(CylG(0.4, 0.6, 2.2, 14), fm, cx, 1.4, cz, RW.scene); mesh(SphG(0.7, 16, 10), mat('#d8c46a', { emissive: '#4a3a00', emissiveIntensity: 0.4 }), cx, 2.7, cz, RW.scene);
    rwCircle(cx, cz, 3.2, 'fountain');
  } else rwRampMake(cx, cz + 0.001, (i % 2) ? 0 : Math.PI / 2, 9, 4.6, 1.9);
  var o = Math.min(b.w, b.d) / 2 - 8;
  rwRampMake(cx + o, cz, -Math.PI / 2, 7, 4.4, 1.7); rwRampMake(cx - o, cz, Math.PI / 2, 7, 4.4, 1.7);
  rwRampMake(cx, cz - o, 0, 7, 4.4, 1.7); rwRampMake(cx, cz + o, Math.PI, 7, 4.4, 1.7);
  RW.crateSpots.push([cx + 8, cz + 8]);
}
export function rwSquare(bt, b) {
  var cx = b.cx, cz = b.cz, st = mat('#9b8778'), gold = mat('#e7b53c', { emissive: '#5a3c00', emissiveIntensity: 0.5 });
  mesh(CylG(3.2, 3.6, 2.4, 8), st, cx, 1.2, cz, RW.scene); mesh(CylG(1.1, 1.3, 22, 24), mat('#b5463d'), cx, 13.4, cz, RW.scene);
  mesh(CylG(1.6, 1.3, 1.4, 16), st, cx, 25, cz, RW.scene); mesh(CylG(0.5, 0.8, 1.6, 12), gold, cx, 26.5, cz, RW.scene); mesh(SphG(0.6, 14, 10), gold, cx, 27.8, cz, RW.scene);
  mesh(RBox(0.25, 2.2, 0.25, 0.08), gold, cx, 29.4, cz, RW.scene); mesh(RBox(1.2, 0.25, 0.25, 0.08), gold, cx, 29.8, cz, RW.scene);
  rwCircle(cx, cz, 3.6, 'column');
  for (var r = 6; r < 18; r += 4) { var ring = new THREE.Mesh(new THREE.RingGeometry(r, r + 0.4, 48), mat('#8d7b68')); ring.rotation.x = -Math.PI / 2; ring.position.set(cx, 0.15, cz); RW.scene.add(ring); }
  rwRampMake(cx, cz + 12, Math.PI, 8, 5, 2.2); rwRampMake(cx, cz - 12, 0, 8, 5, 2.2);
  RW.shooters.push({ x: b.x0 + 3, z: b.z1 - 3, y: 0 });
}
export function rwAdmiralty(bt, b) {
  var yel = mat('#e8c26a'), white = mat('#f4efe4'), gold = mat('#e7b53c', { emissive: '#6a4800', emissiveIntensity: 0.6 });
  var cx = b.cx, w = b.w - 4, d = 12, h = 12, z = b.z0 + 4 + d / 2;
  rbox(w, h, d, 0.3, yel, cx, h / 2, z, RW.scene); rbox(w + 1, 0.8, d + 1, 0.2, white, cx, h + 0.4, z, RW.scene);
  for (var k = -Math.floor(w / 4.4); k <= Math.floor(w / 4.4); k++) mesh(CylG(0.35, 0.35, 8, 12), white, cx + k * 2.2, 4.4, z + d / 2 + 0.6, RW.scene);
  rbox(8, 10, 8, 0.3, yel, cx, h + 5, z, RW.scene); rbox(8.8, 0.8, 8.8, 0.2, white, cx, h + 10.4, z, RW.scene);
  mesh(CylG(2.6, 3.4, 4, 8), gold, cx, h + 12.8, z, RW.scene); mesh(ConeG(1.4, 22), gold, cx, h + 25.8, z, RW.scene); mesh(SphG(0.8, 12, 8), gold, cx, h + 37.2, z, RW.scene);
  rwBox(cx - w / 2, z - d / 2, cx + w / 2, z + d / 2, 'building', h + 0.8, true);
  rbox(w, 0.2, b.z1 - z - d / 2 - 2, 0.05, mat('#4f8a3c'), cx, 0.18, (z + d / 2 + b.z1) / 2, RW.scene);
  RW.shooters.push({ x: b.x1 - 3, z: b.z1 - 3, y: 0 });
}
export function rwRoundabouts(bt) {
  RW.rounds.forEach(function (R) {
    bt.add('rgrass', mat('#4f8a3c'), new THREE.CylinderGeometry(R.r, R.r + 0.3, 0.4, 32), R.x, 0.2, R.z);
    var ring = new THREE.Mesh(new THREE.RingGeometry(10.2, 10.45, 56), RW.mats.white); ring.rotation.x = -Math.PI / 2; ring.position.set(R.x, 0.014, R.z); RW.scene.add(ring);
    var gold = mat('#e7b53c', { emissive: '#6a4800', emissiveIntensity: 0.6 });
    mesh(CylG(1.6, 2, 2.4, 12), mat('#9b8778'), R.x, 1.4, R.z, RW.scene);
    if (R.kind === 'pyshka') { var t = mesh(TorG(1.6, 0.8), gold, R.x, 5, R.z, RW.scene); t.rotation.y = 0.6; var lb = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.6), new THREE.MeshBasicMaterial({ map: textTex(['ПЫШКА ВЕЧНА'], '#3a2a10', '#ffd23f', 256, 48, 26) })); lb.position.set(R.x, 1.5, R.z + 2.05); RW.scene.add(lb); }
    else { var z = mergeModel(buildCar(false), null); z.traverse(function (o) { if (o.isMesh) o.material = gold; }); z.scale.setScalar(0.75); z.position.set(R.x, 3.2, R.z); z.rotation.set(-0.35, 0.8, 0); RW.scene.add(z); }
    rwCircle(R.x, R.z, R.r + 0.4, 'statue');
  });
}

/* исполняемый код (по порядку исходного game.js; зовёт точка сборки) */
export function init() {
Batch.prototype.add = function (key, material, geo, x, y, z, ry, rx, rz) { if (!this.list[key]) { this.list[key] = []; this.mats[key] = material; } this.list[key].push({ geo: geo, x: x, y: y, z: z, ry: ry, rx: rx, rz: rz }); };
Batch.prototype.addC = function (key, material, geo, x, y, z, col, ry) { this.add(key, material, geo, x, y, z, ry); var L = this.list[key]; L[L.length - 1].col = col; };
Batch.prototype.addM = function (key, material, geo, matrix) { if (!this.list[key]) { this.list[key] = []; this.mats[key] = material; } this.list[key].push({ geo: geo, m: matrix }); };
Batch.prototype.flush = function (parent) {
  var multi = renderer.extensions.has('WEBGL_multi_draw'), cls = {}, k;
  function put(ms, cast) { ms.castShadow = cast; ms.receiveShadow = true; ms.matrixAutoUpdate = false; ms.updateMatrix(); parent.add(ms); }
  for (k in this.list) {
    var cast = !!QL.Q.p.shadows && !/^(mark|slab|curb|pit)/.test(k) && (!/^st/.test(k) || !!QL.Q.p.detailShadows), pc = multi ? plainClass(this.mats[k]) : null; // без теней - не делим батчи
    // BatchedMesh: один вызов отрисовки на материал, но с отсечением каждого объекта
    // по камере и по камере теней. Без WEBGL_multi_draw - старая склейка.
    if (pc) { pc = (cast ? 'c' : 'n') + pc; (cls[pc] = cls[pc] || { cast: cast, keys: [] }).keys.push(k); continue; }
    var colored = multi && !!this.list[k][0].col;
    put(multi ? batchBuild(this.list[k], batchMat(this.mats[k]), colored) : new THREE.Mesh(geoMerge(this.list[k]), this.mats[k]), cast);
  }
  // этап 2.2: батчи, у которых материалы отличаются только цветом, сливаются в один - цвет хранится у экземпляра
  for (var c in cls) {
    var C = cls[c], self = this;
    if (C.keys.length === 1) { put(batchBuild(this.list[C.keys[0]], batchMat(this.mats[C.keys[0]])), C.cast); continue; }
    var items = [];
    C.keys.forEach(function (kk) { var col = self.mats[kk].color; self.list[kk].forEach(function (it) { it.col = col; items.push(it); }); });
    var wm = BATCH_WHITE[c]; if (!wm) { var m0 = this.mats[C.keys[0]]; wm = BATCH_WHITE[c] = m0.clone(); if (m0.userData.keepPatch) copyPatch(m0, wm); wm.color.set(1, 1, 1); } /* 7.12: камень с текстурой не теряет шейдер */
    put(batchBuild(items, wm, true), C.cast);
  }
  this.list = {}; this.mats = {};
};
/* у батчей свои копии материалов: иначе общий материал переключает шейдер обычный/батч каждый кадр */
BATCH_MATS = new Map();
/* геометрия для батча: только position/normal/uv и обязательно с индексом */
BATCH_GEO = new Map();
}
