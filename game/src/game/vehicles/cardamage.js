// повреждения машин, пачки потока CarBatch, ореолы GlowBatch
// Этап 13: перенесено из game.js без изменений логики (tools/modules/split.mjs). Описание системы - docs/modules/.
import * as THREE from 'three';
import { LOOK } from '../boot/pre.js';
import { DAY, GLOW, TorG, cachedTex, canvasTex, clamp, glow, mat, mesh, rbox, textTex } from '../state.js';
import { addOutline } from '../render/toon.js';
import { RW, batchMat } from '../world/rw.js';
import { RSPEC } from './vcmodel.js';
import { CM, carPartSet, carRestore } from './carmodel.js';
import { RA } from '../core/racectl.js';
import { personSlot } from '../chars/peopleglue.js';
import { hyp } from '../../core/fmath.js'; // 14: быстрый корень вместо Math.hypot

var CB_SV, CB_EMPTY, CB_M, CB_DARK, CB_DARKP, CB_WHITE, GB_V, GB_M, GB_C;
/* ---------- повреждения (этап 3.2): вмятина в месте удара, детали отлетают по зоне удара (перед, зад, борта),
   стёкла трескаются от места удара и потом бьются, фары и фонари бьются, дым и огонь - по уровню (placeModels) ---------- */
var ZONE = { F: [[15, 'bumpF'], [24, 'hl'], [40, 'hood'], [58, 'hl2']], B: [[15, 'bumpR'], [24, 'tl'], [44, 'trunk'], [60, 'tl2']], L: [[8, 'mirror'], [36, 'doorL']], R: [[8, 'mirrorR'], [36, 'doorR']] };
function hash01(v) { return ((Math.imul(v, 2654435761) >>> 0) % 10007) / 10007; }
/* продавить кузов: вершины ближе rad к точке (px, py, pz) уходят внутрь по (-nx, -nz) и чуть вверх/вниз (смятие).
   Шум - по точке сетки сечений (weld), чтобы копии вершины на стыке деталей двигались вместе и швы не расходились. */
function carDent(M, px, py, pz, nx, nz, D, rad) {
  var r2 = rad * rad, offP = M.offP;
  [M.bodyMesh, M.emMesh, M.decMesh, M.glassMesh].forEach(function (ms) {
    if (!ms) return; var g = ms.geometry, P = g.attributes.position, a = P.array, n = P.count, pa = g.userData.part, W = g.userData.weld, v;
    if (!g.userData.origN) g.userData.origN = g.attributes.normal.array.slice();
    var o = g.userData.orig || (g.userData.orig = a.slice()), dl = g.userData.dl || (g.userData.dl = []), d0 = dl.length;
    for (v = 0; v < n; v++) {
      if (pa && offP[pa[v]]) continue; // оторванные детали не трогаем (их вершины схлопнуты)
      var i3 = v * 3, ox = o[i3], oy = o[i3 + 1], oz = o[i3 + 2], dx = ox - px, dy = (oy - py) * 0.7, dz = oz - pz, d2 = dx * dx + dy * dy + dz * dz;
      if (d2 >= r2) continue;
      var f = 1 - Math.sqrt(d2) / rad; f *= f * (0.7 + 0.6 * hash01(W && W[v] >= 0 ? W[v] : v));
      var cx = a[i3] - nx * D * f - ox, cy = a[i3 + 1] + (oy > py + 0.15 ? 0.3 : -0.12) * D * f - oy, cz = a[i3 + 2] - nz * D * f - oz, cl = Math.sqrt(cx * cx + cy * cy + cz * cz);
      if (cl > 0.3) { var k = 0.3 / cl; cx *= k; cy *= k; cz *= k; }
      a[i3] = ox + cx; a[i3 + 1] = oy + cy; a[i3 + 2] = oz + cz; dl.push(v);
    }
    if (dl.length > d0) { P.needsUpdate = true; g.userData.dented = true; if (ms !== M.glassMesh) M.dirtyN = true; else dl.length = 0; }
  });
}
/* нормали после вмятин - только вокруг сдвинутых вершин (весь кузов пересчитывать дорого: ~20 мс на среднем телефоне):
   соседние треугольники -> их вершины -> нормаль по всем их треугольникам; копии вершины на стыках деталей - общая нормаль */
function carAdj(g) {
  if (g.userData.adj) return g.userData.adj;
  var I = g.index.array, n = g.attributes.position.count, off = new Int32Array(n + 1), k;
  for (k = 0; k < I.length; k++) off[I[k] + 1]++;
  for (k = 0; k < n; k++) off[k + 1] += off[k];
  var fill = off.slice(0, n), tri = new Int32Array(I.length), W = g.userData.weld, wmap = null;
  for (k = 0; k < I.length; k++) tri[fill[I[k]]++] = (k / 3) | 0;
  if (W) { wmap = new Map(); for (k = 0; k < n; k++) if (W[k] >= 0) { var L = wmap.get(W[k]); if (!L) wmap.set(W[k], L = []); L.push(k); } }
  return (g.userData.adj = { off: off, tri: tri, wmap: wmap, mv: new Uint32Array(n), mt: new Uint32Array(I.length / 3), st: 0 });
}
function carNormalsLocal(g) {
  var dl = g.userData.dl; if (!dl || !dl.length) return;
  var A = carAdj(g), I = g.index.array, P = g.attributes.position.array, N = g.attributes.normal.array, W = g.userData.weld, st = ++A.st, V = [], k, q, v, u, t;
  for (k = 0; k < dl.length; k++) { v = dl[k]; for (q = A.off[v]; q < A.off[v + 1]; q++) { t = A.tri[q]; if (A.mt[t] === st) continue; A.mt[t] = st; for (var e = 0; e < 3; e++) { u = I[t * 3 + e]; if (A.mv[u] !== st) { A.mv[u] = st; V.push(u); } } } }
  dl.length = 0;
  for (k = 0; k < V.length; k++) {
    v = V[k]; var sx = 0, sy = 0, sz = 0;
    for (q = A.off[v]; q < A.off[v + 1]; q++) {
      var t3 = A.tri[q] * 3, a = I[t3] * 3, b = I[t3 + 1] * 3, c = I[t3 + 2] * 3;
      var ax = P[b] - P[a], ay = P[b + 1] - P[a + 1], az = P[b + 2] - P[a + 2], bx = P[c] - P[a], by = P[c + 1] - P[a + 1], bz = P[c + 2] - P[a + 2];
      sx += ay * bz - az * by; sy += az * bx - ax * bz; sz += ax * by - ay * bx;
    }
    var l = Math.sqrt(sx * sx + sy * sy + sz * sz); if (l > 1e-12) { N[v * 3] = sx / l; N[v * 3 + 1] = sy / l; N[v * 3 + 2] = sz / l; }
  }
  if (A.wmap) {
    var done = new Set();
    for (k = 0; k < V.length; k++) {
      v = V[k]; if (W[v] < 0 || done.has(W[v])) continue; done.add(W[v]);
      var L = A.wmap.get(W[v]); if (!L || L.length < 2) continue;
      var nx = 0, ny = 0, nz = 0; for (q = 0; q < L.length; q++) { nx += N[L[q] * 3]; ny += N[L[q] * 3 + 1]; nz += N[L[q] * 3 + 2]; }
      var ln = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; for (q = 0; q < L.length; q++) { N[L[q] * 3] = nx / ln; N[L[q] * 3 + 1] = ny / ln; N[L[q] * 3 + 2] = nz / ln; }
    }
  }
  g.attributes.normal.needsUpdate = true;
}
/* заранее (на экране загрузки): копии исходных позиций и нормалей и соседство треугольников - первый удар без рывка */
export function carPrep(M) {
  if (!M || !M.v3) return;
  [M.bodyMesh, M.emMesh, M.decMesh, M.glassMesh].forEach(function (ms) {
    if (!ms) return; var g = ms.geometry;
    if (!g.userData.orig) g.userData.orig = g.attributes.position.array.slice();
    if (!g.userData.origN) g.userData.origN = g.attributes.normal.array.slice();
    if (ms !== M.glassMesh) carAdj(g);
  });
  // прогрев: вмятина нулевой глубины и пересчёт нормалей - функции компилируются заранее, потом всё возвращаем
  for (var k = 0; k < 4; k++) { carDent(M, 0, 0.6, -M.L / 2, 0, -1, 0, 0.6); carNormals(M); }
  [M.bodyMesh, M.emMesh, M.decMesh, M.glassMesh].forEach(function (ms) { if (!ms) return; var g = ms.geometry; g.attributes.normal.array.set(g.userData.origN); g.attributes.normal.needsUpdate = true; g.userData.dented = false; if (g.userData.dl) g.userData.dl.length = 0; });
  M.dirtyN = false;
}
export function carNormals(M) { [M.bodyMesh, M.emMesh, M.decMesh].forEach(function (ms) { if (ms) carNormalsLocal(ms.geometry); }); }
function carDetach(R, car, name) {
  var M = car.M; if (!M || !M.v3 || !M.parts[name] || M.off[name]) return;
  M.zoff[name] = 1; M.off[name] = 1; carPartSet(R, M, name, true, car);
  if (/^(hl|tl)/.test(name)) { var p = new THREE.Vector3((name.slice(-1) === 'L' ? -1 : 1) * M.W * 0.33, 0.7, (name[0] === 'h' ? -1 : 1) * M.L * 0.5); M.body.localToWorld(p); R.fx.emit('spark', p.x, p.y, p.z, name[0] === 'h' ? '#eef6ff' : '#ff5040', 10, 3, 0.5, 2); if (car.local) RA.glass(); }
  else if (name === 'glass' && car.local) RA.glass();
}
/* удар в точке (wx, wz) с силой imp: вмятина, урон зоне, детали зоны, трещины стёкол. visual - только вмятина (чужая машина) */
export function carImpact(R, car, wx, wz, imp, visual) {
  var M = car.M; if (!M || !M.v3 || car.foot || imp < 6.5) return;
  var dx = wx - car.x, dz = wz - car.z, ca = Math.cos(car.a), sa = Math.sin(car.a);
  var lx = dx * ca - dz * sa, lz = dx * sa + dz * ca, hx = M.W / 2, hz = M.L / 2;
  var t = Math.min(hx / Math.max(1e-3, Math.abs(lx)), hz / Math.max(1e-3, Math.abs(lz))), px = lx * t, pz = lz * t, nl = hyp(px, pz) || 1;
  var S = car.spec || car.spec0 || RSPEC[car.role] || {}, arm = clamp(S.arm || 1, 0.25, 1.4), py = Math.min(M.H * 0.42, 0.75);
  carDent(M, px, py, pz, px / nl, pz / nl, clamp((imp - 6) * 0.011 * (0.5 + arm * 0.5), 0.008, 0.15), clamp(0.4 + imp * 0.025, 0.45, 1.05));
  if (visual) return;
  var zone = Math.abs(lz) / hz > Math.abs(lx) / hx ? (lz < 0 ? 'F' : 'B') : (lx < 0 ? 'L' : 'R');
  var zd = car.zd || (car.zd = { F: 0, B: 0, L: 0, R: 0 }), add = (imp - 6) * 1.6 * arm, before = zd[zone];
  zd[zone] += add;
  ZONE[zone].forEach(function (q) {
    if (before >= q[0] || zd[zone] < q[0]) return;
    var nm = q[1];
    if (nm === 'hl' || nm === 'hl2' || nm === 'tl' || nm === 'tl2') nm = nm.slice(0, 2) + (((lx < 0) === (nm.length === 2)) ? 'L' : 'R');
    carDetach(R, car, nm);
  });
  // стёкла: трещины от места удара, при сильных ударах - вдребезги
  M.crack = Math.min(1.2, (M.crack || 0) + add / 70); M.crackP.set(px * 0.8, Math.max(py, M.H * 0.6), pz * 0.8);
  if (M.crack >= 1) carDetach(R, car, 'glass');
}
/* ремонт (мойка, возрождение): кузов как новый */
export function carRepair(car) {
  var M = car.M; if (!M || !M.v3) return;
  carRestore(M); M.off = {}; M.zoff = {}; M.offP.fill(0); M.crack = 0; M.dirtyN = false; car.zd = null;
  M.mats.forEach(function (m) { m.m.color.copy(m.base); }); M.hpShown = -1;
}
export function CarBatch() { this.items = []; this.byMat = new Map(); this.batches = []; this.bs = new THREE.Sphere(new THREE.Vector3(0, -1e5, 0), 1); this.box = new THREE.Box3(); }
/*
 * Этап 2.2: ореолы фар, стопов, нитро и мигалок всех машин - одним вызовом отрисовки (было по спрайту на огонёк).
 * Спрайты остаются в моделях (игра включает/гасит их как раньше), но рисуются не сами - их переводят в слой 1,
 * а положение, размер и цвет каждый кадр переносятся в общий набор экземпляров. Дальние - гаснут в тумане.
 */
export function GlowBatch(max) {
  var g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  this.pos = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3).setUsage(THREE.DynamicDrawUsage);
  this.size = new THREE.InstancedBufferAttribute(new Float32Array(max), 1).setUsage(THREE.DynamicDrawUsage);
  this.col = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3).setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('iPos', this.pos); g.setAttribute('iSize', this.size); g.setAttribute('iCol', this.col); g.instanceCount = 0;
  this.mat = new THREE.ShaderMaterial({
    uniforms: { uMap: { value: GLOW }, uFog: { value: new THREE.Vector2(80, 430) } },
    vertexShader: 'attribute vec3 iPos; attribute float iSize; attribute vec3 iCol; uniform vec2 uFog; varying vec2 vUv; varying vec3 vCol;'
      + ' void main() { vec4 mv = viewMatrix * vec4(iPos, 1.0); mv.xy += position.xy * iSize; vUv = position.xy + 0.5;'
      + ' vCol = iCol * (1.0 - smoothstep(uFog.x, uFog.y, -mv.z)); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform sampler2D uMap; varying vec2 vUv; varying vec3 vCol; void main() { vec4 t = texture2D(uMap, vUv); gl_FragColor = vec4(vCol * t.rgb, t.a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 3;
  this.list = []; this.max = max;
}
export function buildVasya() {
  // 9.2: Вася - настоящая модель (до загрузки - место под неё); в гонке его заменяет pplHero('vasya')
  var p = personSlot('vasya');
  var tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: textTex(['ВАСЯ НАРКОМАН'], 'rgba(20,20,30,0.75)', '#ffd23f', 512, 96, 44), depthTest: false })); tag.scale.set(3.4, 0.64, 1); tag.position.y = 2.45; p.add(tag);
  p.refs = {}; ['armL', 'armR', 'legL', 'legR', 'head', 'upper', 'pelvis', 'wbag'].forEach(function (n) { p.refs[n] = new THREE.Object3D(); p.add(p.refs[n]); });
  return p;
}
export function buildBeacon() {
  var g = new THREE.Group();
  var tex = cachedTex('beam', function () { return canvasTex(16, 128, function (c) { var gr = c.createLinearGradient(0, 128, 0, 0); gr.addColorStop(0, 'rgba(255,230,120,0.75)'); gr.addColorStop(1, 'rgba(255,230,120,0)'); c.fillStyle = gr; c.fillRect(0, 0, 16, 128); }); });
  var beam = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 46, 20, 1, true), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); beam.position.y = 23; g.add(beam);
  var ring = new THREE.Mesh(new THREE.RingGeometry(3, 3.6, 40), new THREE.MeshBasicMaterial({ color: '#ffd23f', transparent: true, opacity: 0.8, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.08; g.add(ring);
  var bag = new THREE.Group(); bag.position.y = 2; g.add(bag);
  rbox(1.3, 1.5, 0.9, 0.2, mat('#ffc83d'), 0, 0, 0, bag); var lb = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.4), new THREE.MeshBasicMaterial({ map: textTex(['ПАКЕТ'], null, '#1d2026', 256, 80, 50), transparent: true })); lb.position.set(0, 0.1, 0.47); bag.add(lb);
  mesh(TorG(0.3, 0.05, Math.PI), mat('#ffc83d'), 0, 0.75, 0, bag);
  addOutline(bag, 0.03);
  var gl = glow('#ffd23f', 5, g, 0.6, null, true); gl.position.y = 2;
  g.userData = { bag: bag, ring: ring };
  return g;
}
/* перекраска своей машины: основная краска - вершины с признаком pbr.z = 1 (мойка в «Свободном городе», позже - гараж) */
export function carRepaint(M, hex) {
  if (!M || !M.bodyMesh) return; var g = M.bodyMesh.geometry, col = g.attributes.color, pb = g.attributes.pbr; if (!col || !pb) return;
  var c = new THREE.Color(hex); for (var i = 0; i < pb.count; i++) if (pb.getZ(i) > 0.75) col.setXYZ(i, c.r, c.g, c.b);
  col.needsUpdate = true; M.paint = hex;
}

/* исполняемый код (по порядку исходного game.js; зовёт точка сборки) */
export function init() {
/*
 * Этап 2.2: машины трафика и припаркованные рисуются через BatchedMesh - по одному вызову на материал на все машины
 * (было ~2-3 вызова на каждую). Логика игры по-прежнему двигает модель машины (T.m), а её непрозрачные меши
 * скрыты: каждый кадр их матрицы и видимость переносятся в батч. Обгоревшая машина - тёмный цвет экземпляра.
 */
CB_SV = new THREE.Vector3();
CarBatch.prototype.add = function (root) {
  root.updateMatrixWorld(true);
  var self = this, inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), rec = { root: root, parts: [], burnt: false };
  root.traverse(function (o) {
    if (!o.isMesh || o.isInstancedMesh || o.isBatchedMesh || Array.isArray(o.material) || o.material.transparent || !o.visible) return;
    var B = self.byMat.get(o.material); if (!B) { B = { mat: o.material, parts: [] }; self.byMat.set(o.material, B); }
    var part = { o: o, B: B, local: new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld), id: -1, tint: o.userData.tint ? new THREE.Vector4(o.userData.tint.r, o.userData.tint.g, o.userData.tint.b, 1) : null };
    B.parts.push(part); rec.parts.push(part);
  });
  this.items.push(rec);
};
CarBatch.prototype.build = function (sc) {
  var self = this;
  this.byMat.forEach(function (B) {
    var names = Object.keys(B.parts[0].o.geometry.attributes).sort().join(), vC = 0, iC = 0, geos = new Map();
    if (B.parts.some(function (p) { return Object.keys(p.o.geometry.attributes).sort().join() !== names; })) return; // разный набор атрибутов - оставляем как есть
    B.parts.forEach(function (p) { var g = p.o.geometry; if (!g.index) { var c = g.attributes.position.count, ix = new Uint32Array(c); for (var i = 0; i < c; i++) ix[i] = i; g.setIndex(new THREE.BufferAttribute(ix, 1)); } if (!geos.has(g)) { geos.set(g, -1); vC += g.attributes.position.count; iC += g.index.count; } });
    var m = batchMat(B.mat), bm = new THREE.BatchedMesh(B.parts.length, vC, iC, m);
    bm.sortObjects = false; bm.perObjectFrustumCulled = true; bm.castShadow = true; bm.receiveShadow = true;
    bm.boundingSphere = self.bs; // общая сфера всех машин - пересчитывается каждый кадр (иначе батч отсекался по старым местам машин, и машины пропадали)
    B.parts.forEach(function (p) { var g = p.o.geometry, gid = geos.get(g); if (gid < 0) { gid = bm.addGeometry(g); geos.set(g, gid); } p.id = bm.addInstance(gid); bm.setColorAt(p.id, p.tint || CB_WHITE); p.o.visible = false; p.bm = bm; });
    sc.add(bm); self.batches.push(bm);
  });
  // исходные геометрии моделей теперь лежат в батчах - у скрытых мешей их убираем (память телефона: ~1 МБ на машину)
  this.items.forEach(function (R) { R.parts.forEach(function (p) { if (p.bm) p.o.geometry = CB_EMPTY; }); });
};
CB_EMPTY = new THREE.BufferGeometry();
CB_M = new THREE.Matrix4(); CB_DARK = new THREE.Vector4(0.3, 0.28, 0.27, 1); CB_DARKP = new THREE.Vector4(0.1, 0.09, 0.08, 0.35); CB_WHITE = new THREE.Vector4(1, 1, 1, 1);
GlowBatch.prototype.scan = function (roots) {
  var self = this;
  roots.forEach(function (r) { r.traverse(function (o) { if (o.isSprite && o.material.map === GLOW && o.material.blending === THREE.AdditiveBlending && self.list.length < self.max) { o.layers.set(1); self.list.push(o); } }); });
};
GB_V = new THREE.Vector3();
GlowBatch.prototype.update = function (fog) {
  var n = 0, P = this.pos.array, S = this.size.array, C = this.col.array;
  for (var i = 0; i < this.list.length; i++) {
    var s = this.list[i], m = s.material, op = m.opacity, o = s, vis = op > 0.01;
    while (vis && o) { if (!o.visible) vis = false; o = o.parent; }
    if (!vis) continue;
    s.updateWorldMatrix(true, false);
    var e = s.matrixWorld.elements; P[n * 3] = e[12]; P[n * 3 + 1] = e[13]; P[n * 3 + 2] = e[14];
    S[n] = GB_V.set(e[0], e[1], e[2]).length();
    op *= LOOK.glowK * DAY.glow; C[n * 3] = m.color.r * op; C[n * 3 + 1] = m.color.g * op; C[n * 3 + 2] = m.color.b * op; n++;
  }
  this.mesh.geometry.instanceCount = n; this.pos.needsUpdate = this.size.needsUpdate = this.col.needsUpdate = true;
  if (fog) this.mat.uniforms.uFog.value.set(fog.near, fog.far);
  // отражения: огни на высоте машины (не пламя нитро под днищем) - полосой на мокром асфальте под ними
  var SK = this.streak;
  if (SK && DAY.on) SK.count = 0; // 9.5: днём асфальт сухой - отражений огней нет
  if (SK && !DAY.on) {
    var k = 0, M = GB_M, cc = GB_C;
    for (var j = 0; j < n && k < SK.instanceMatrix.count; j++) {
      var y = P[j * 3 + 1]; if (y < 0.35 || y > 2.6 || S[j] < 0.7) continue;
      M.makeTranslation(P[j * 3], 0.046, P[j * 3 + 2]); SK.setMatrixAt(k, M);
      cc.setRGB(C[j * 3], C[j * 3 + 1], C[j * 3 + 2]); SK.setColorAt(k, cc); k++;
    }
    SK.count = k; SK.instanceMatrix.needsUpdate = true; if (SK.instanceColor) SK.instanceColor.needsUpdate = true;
  }
};
GB_M = new THREE.Matrix4(); GB_C = new THREE.Color();
CarBatch.prototype.update = function (cam) {
  var box = this.box; box.makeEmpty();
  if (!this.shd && CM && CM.sh && this.items.length) { // 7.16: мягкая тень-пятно под каждой машиной потока (один вызов)
    var sg = new THREE.PlaneGeometry(1, 1); sg.rotateX(-Math.PI / 2); this.shd = new THREE.InstancedMesh(sg, CM.sh, this.items.length); this.shd.frustumCulled = false; this.shd.renderOrder = 1;
    this.items.forEach(function (R) { var b = new THREE.Box3().setFromObject(R.root), sz = b.getSize(new THREE.Vector3()); R.sw = Math.max(1.6, Math.min(sz.x, sz.z)) * 1.35; R.sl = Math.max(3.5, Math.max(sz.x, sz.z)) * 1.12; });
    (this.batches[0] && this.batches[0].parent || RW.scene).add(this.shd);
  }
  var SH = this.shd, sn = 0;
  for (var i = 0; i < this.items.length; i++) {
    var R = this.items[i], root = R.root, vis = root.visible && (!root.parent || root.parent.visible), burnt = !!root.userData.burnt;
    if (vis && cam) { var cdx = root.position.x - cam.position.x, cdz = root.position.z - cam.position.z; vis = cdx * cdx + cdz * cdz < 52900; } // дальше 230 м машины - точки в тумане
    if (vis) { root.updateMatrix(); box.expandByPoint(root.position); if (SH) { CB_M.makeRotationY(root.rotation.y); CB_M.scale(CB_SV.set(R.sw, 1, R.sl)); CB_M.setPosition(root.position.x, root.position.y + 0.045, root.position.z); SH.setMatrixAt(sn++, CB_M); } }
    for (var j = 0; j < R.parts.length; j++) {
      var p = R.parts[j]; if (!p.bm) continue;
      p.bm.setVisibleAt(p.id, vis);
      if (vis) p.bm.setMatrixAt(p.id, CB_M.multiplyMatrices(root.matrix, p.local));
      if (burnt !== R.burnt) p.bm.setColorAt(p.id, burnt ? (p.tint ? CB_DARKP : CB_DARK) : (p.tint || CB_WHITE));
    }
    R.burnt = burnt;
  }
  if (SH) { SH.count = sn; SH.instanceMatrix.needsUpdate = true; }
  if (box.isEmpty()) { this.bs.center.set(0, -1e5, 0); this.bs.radius = 1; } else { box.getBoundingSphere(this.bs); this.bs.radius += 7; } // + длина машины и поднятый кузов
};
}
