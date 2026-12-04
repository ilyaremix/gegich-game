// деревья, трава, ломаемые мелочи
// Этап 13: перенесено из game.js без изменений логики (tools/modules/split.mjs). Описание системы - docs/modules/.
import * as THREE from 'three';
import * as QL from '../../core/quality.js';
import { GU, makeStreaks } from '../../render/ground.js';
import { TEX } from '../../render/textures.js';
import { spbBase } from '../../world/spb.js';
import { playEvent } from '../../play/race.js';
import { cityOffense } from '../../play/city.js';
import { makeHaze } from '../../render/neon.js';
import { foliagePatch, makeTree, makeBush, GrassField, makeTuft } from '../../world/trees.js';
import { GRASSF, LOOK, PBR, TREE_TEX } from '../boot/pre.js';
import { Snd } from '../audio/snd.js';
import { ConeG, CylG, GLOW, RBox, SphG, cachedTex, canvasTex, emis, hash, mat, pick, rnd } from '../state.js';
import { litMat } from '../render/toon.js';
import { RW, boxG, geoMerge } from './rw.js';
import { rwBaseY } from './rwgraph.js';
import { rwWetMask } from './rwextras.js';
import { CAR_R } from '../vehicles/vcmodel.js';
import { hyp } from '../../core/fmath.js'; // 14: быстрый корень вместо Math.hypot

/* 7.18: HDRI-окружение (Poly Haven) - ночь и рассвет белых ночей; мир гонки ждёт ночное до 8 с, иначе процедурное (bakeEnv) */
var LAMP_BULB = null; // 9.5: лампа фонаря - днём не горит

/* ---------- дерево (этап 2.4) ---------- */
/* этап 9: деревья с ветками (world/trees.js) на всех пресетах - ствол и ветки трубами по изогнутым осям с корой,
   листва - карточки «веточек» с вырезом (атлас twig_a), а не шары; кусты - пучки тех же веточек. Атлас и кора на Низко
   грузятся отдельно (без остальных фото-текстур). */
function foliageMats() {
  if (TREE_TEX.leafM) return TREE_TEX;
  var q = QL.Q.p.post >= 2 && PBR ? 2 : PBR ? 1 : 0;
  var ph = function (c) { var t = new THREE.DataTexture(new Uint8Array(c), 1, 1); t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
  TREE_TEX.q = q;
  TREE_TEX.barkM = litMat({ map: ph([92, 70, 54, 255]), color: '#c4b4a4', roughness: 0.95 });
  // до загрузки атласа - невидимо (альфа 0), потом - веточки с листьями
  TREE_TEX.leafM = foliagePatch(litMat({ map: ph([60, 90, 40, 0]), color: '#c9dcb2', roughness: 0.78, alphaTest: 0.45, side: THREE.DoubleSide, vertexColors: true }), GU.uTime, 0.07, 'tree');
  TREE_TEX.bushM = foliagePatch(litMat({ map: TREE_TEX.leafM.map, color: '#b9cfa0', roughness: 0.8, alphaTest: 0.45, side: THREE.DoubleSide, vertexColors: true }), GU.uTime, 0.04, 'bush');
  applyTreeTex();
  return TREE_TEX;
}
function treeParts() {
  var F = foliageMats(), t = makeTree({ seed: 0x7EE, q: F.q, h: 7.2 });
  return [[t.wood, F.barkM], [t.leaves, F.leafM]];
}
var MENU_TREE = null;
export function menuTreeParts() { return MENU_TREE || (MENU_TREE = treeParts()); }
function bushParts() { var F = foliageMats(); return [[makeBush({ seed: 31, q: F.q }), F.bushM]]; }
/* трава: радиус по пресету (Низко 16 м ... Ультра 50 м), материал - листвы (атлас twig_a, ячейка 3) */
export function grassTick(cam, sc) {
  if (!RW.grassPts || !RW.grassPts.length || !sc) return;
  if (GRASSF.f && GRASSF.f.mesh.parent !== sc) { if (GRASSF.f.mesh.parent) GRASSF.f.mesh.parent.remove(GRASSF.f.mesh); sc.add(GRASSF.f.mesh); }
  if (!GRASSF.f || GRASSF.pts !== RW.grassPts) {
    if (GRASSF.f && GRASSF.f.mesh.parent) GRASSF.f.mesh.parent.remove(GRASSF.f.mesh);
    var F = foliageMats(), p = QL.Q.p, rad = !PBR ? 16 : p.post >= 3 ? 50 : p.post >= 2 ? 40 : 26;
    if (!TREE_TEX.grassM) TREE_TEX.grassM = foliagePatch(litMat({ map: F.leafM.map, color: '#c8d4a8', roughness: 0.9, alphaTest: 0.4, side: THREE.DoubleSide, vertexColors: true }), GU.uTime, 0.05, 'grass');
    GRASSF.f = new GrassField(RW.grassPts, makeTuft({ seed: 53, n: PBR ? 3 : 2 }), TREE_TEX.grassM, rad, rwBaseY); GRASSF.pts = RW.grassPts;
    sc.add(GRASSF.f.mesh); applyTreeTex();
  }
  GRASSF.f.update(cam);
}
export function applyTreeTex() {
  var tw = TEX.twig && TEX.twig.a, bk = TEX.bark && TEX.bark.a;
  if (TREE_TEX.barkM && bk) { bk.repeat.set(1, 1); TREE_TEX.barkM.map = bk; TREE_TEX.barkM.needsUpdate = true; }
  if (TREE_TEX.leafM && tw) { tw.wrapS = tw.wrapT = THREE.ClampToEdgeWrapping; tw.needsUpdate = true; [TREE_TEX.leafM, TREE_TEX.bushM, TREE_TEX.grassM].forEach(function (m) { if (m) { m.map = tw; m.needsUpdate = true; } }); if (GRASSF.f) GRASSF.f.setMap(tw); }
}
/* ---------- ломаемые мелочи: типы ---------- */
var PROPKINDS = null;
/* этап 2.5: мелочи на карте тысячи (фонари, деревья, знаки) - в буфер экземпляров кладём только те, что в ячейках 48 м
   перед камерой (и все в 50 м вокруг - для теней). Матрицы всех - в K.src, у частей вида общий буфер. */
function propCullInit(R) {
  var C = { cell: 48, list: [], last: new THREE.Vector3(1e9, 0, 0), lq: new THREE.Quaternion(), fov: 0, fr: new THREE.Frustum(), pm: new THREE.Matrix4(), box: new THREE.Box3(), vis: [], force: true }, map = {};
  R.propK.forEach(function (K) {
    var m0 = K.parts[0], cap = m0.instanceMatrix.count, attr = new THREE.InstancedBufferAttribute(new Float32Array(cap * 16), 16);
    attr.setUsage(THREE.DynamicDrawUsage); K.src = new Float32Array(cap * 16); K.attr = attr;
    K.parts.forEach(function (m) { m.instanceMatrix = attr; m.count = 0; });
  });
  R.props.forEach(function (p) {
    var k = Math.floor(p.hx / C.cell) + ',' + Math.floor(p.hz / C.cell), e = map[k];
    if (!e) { e = map[k] = { cx: (Math.floor(p.hx / C.cell) + 0.5) * C.cell, cz: (Math.floor(p.hz / C.cell) + 0.5) * C.cell, by: [] }; C.list.push(e); }
    (e.by[p.k] = e.by[p.k] || []).push(p.ii);
  });
  return C;
}
export function propCull(R, cam) {
  var C = R.pcull, moved = C.force || cam.position.distanceToSquared(C.last) > 2 || cam.quaternion.angleTo(C.lq) > 0.02 || Math.abs(cam.fov - C.fov) > 0.5;
  if (moved) {
    cam.updateMatrixWorld(); C.pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); C.fr.setFromProjectionMatrix(C.pm);
    var px = cam.position.x, pz = cam.position.z, rmax = Math.min(cam.far, 560) + C.cell, h = C.cell / 2 + 6; C.vis.length = 0; // 9.6: мелочь не дальше 560 м, даже если дальность больше
    for (var i = 0; i < C.list.length; i++) {
      var e = C.list[i], dx = e.cx - px, dz = e.cz - pz, d2 = dx * dx + dz * dz; if (d2 > rmax * rmax) continue;
      C.box.min.set(e.cx - h, -2, e.cz - h); C.box.max.set(e.cx + h, 16, e.cz + h);
      if (d2 < 2500 || C.fr.intersectsBox(C.box)) C.vis.push(e);
    }
    C.last.copy(cam.position); C.lq.copy(cam.quaternion); C.fov = cam.fov; C.force = false;
  }
  R.propK.forEach(function (K, ki) {
    if (!moved && !K.dirty) return;
    var a = K.attr.array, src = K.src, n = 0;
    for (var c = 0; c < C.vis.length; c++) { var L = C.vis[c].by[ki]; if (!L) continue; for (var q = 0; q < L.length; q++) { var o = L[q] * 16, w = n * 16; for (var k = 0; k < 16; k++) a[w + k] = src[o + k]; n++; } }
    K.attr.clearUpdateRanges(); K.attr.addUpdateRange(0, Math.max(16, n * 16)); K.attr.needsUpdate = true;
    K.parts.forEach(function (m) { m.count = n; });
    K.dirty = false;
  });
}
function racePropKinds() {
  if (PROPKINDS) return PROPKINDS;
  function G(parts) { return geoMerge(parts); }
  function signTex(kind) {
    return canvasTex(128, 128, function (c) {
      c.clearRect(0, 0, 128, 128);
      if (kind === 0) { c.fillStyle = '#d62828'; c.beginPath(); for (var i = 0; i < 8; i++) { var a = (i + 0.5) / 8 * Math.PI * 2; c.lineTo(64 + Math.cos(a) * 60, 64 + Math.sin(a) * 60); } c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 5; c.stroke(); c.fillStyle = '#fff'; c.font = 'bold 34px Inter, Arial'; c.textAlign = 'center'; c.fillText('СТОП', 64, 77); }
      else if (kind === 1) { c.fillStyle = '#fff'; c.beginPath(); c.arc(64, 64, 60, 0, 7); c.fill(); c.lineWidth = 13; c.strokeStyle = '#d62828'; c.beginPath(); c.arc(64, 64, 52, 0, 7); c.stroke(); c.fillStyle = '#111'; c.font = 'bold 50px Inter, Arial'; c.textAlign = 'center'; c.fillText('60', 64, 82); }
      else if (kind === 2) { c.fillStyle = '#7a4a22'; c.fillRect(4, 24, 120, 80); c.strokeStyle = '#fff'; c.lineWidth = 4; c.strokeRect(9, 29, 110, 70); c.fillStyle = '#fff'; c.font = 'bold 22px Inter, Arial'; c.textAlign = 'center'; c.fillText('ВАСЯ', 64, 60); c.fillText('→ 300 м', 64, 88); }
      else if (kind === 3) { c.fillStyle = '#fff'; c.beginPath(); c.moveTo(64, 4); c.lineTo(124, 64); c.lineTo(64, 124); c.lineTo(4, 64); c.fill(); c.fillStyle = '#ffd23f'; c.beginPath(); c.moveTo(64, 22); c.lineTo(106, 64); c.lineTo(64, 106); c.lineTo(22, 64); c.fill(); }
      else if (kind === 4) { // 5.19.1 «Пешеходный переход»: синий квадрат, белый треугольник, человек на «зебре»
        c.fillStyle = '#fff'; c.fillRect(4, 4, 120, 120); c.fillStyle = '#1f5fb8'; c.fillRect(9, 9, 110, 110); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(64, 16); c.lineTo(112, 108); c.lineTo(16, 108); c.fill();
        c.fillStyle = '#111'; for (var zx = 34; zx < 96; zx += 12) c.fillRect(zx, 96, 7, 8); c.beginPath(); c.arc(66, 46, 7, 0, 7); c.fill(); c.lineWidth = 6; c.strokeStyle = '#111'; c.beginPath(); c.moveTo(64, 54); c.lineTo(60, 74); c.lineTo(50, 90); c.moveTo(60, 74); c.lineTo(72, 90); c.moveTo(63, 60); c.lineTo(76, 68); c.moveTo(62, 60); c.lineTo(50, 68); c.stroke(); }
      else { // 3.27 «Остановка запрещена»: синий круг, красный кант и крест
        c.fillStyle = '#d62828'; c.beginPath(); c.arc(64, 64, 60, 0, 7); c.fill(); c.fillStyle = '#1f5fb8'; c.beginPath(); c.arc(64, 64, 49, 0, 7); c.fill(); c.strokeStyle = '#d62828'; c.lineWidth = 11; c.beginPath(); c.moveTo(30, 30); c.lineTo(98, 98); c.moveTo(98, 30); c.lineTo(30, 98); c.stroke(); }
    });
  }
  var pole = mat('#9aa0a8'), dark = mat('#1f2228');
  var tor = function (r) { var g = new THREE.TorusGeometry(r, 0.018, 4, 10); return g; };
  TLM = { r: emis('#ff2a14', 0.2), y: emis('#ffae1a', 0.2), g: emis('#25ff8a', 0.2) };
  var signPole = G([{ geo: CylG(0.05, 0.05, 2.6, 8), y: 1.3 }]);
  var plate = new THREE.PlaneGeometry(0.95, 0.95); plate.translate(0, 2.35, 0.07);
  var list = [
    { id: 'urn', r: 0.5, y: 0.45, slow: 0.96, parts: [[CylG(0.32, 0.26, 0.9, 12), mat('#2f6b3a')]] },
    { id: 'cone', r: 0.45, y: 0.45, slow: 0.98, spark: '#ff7a1a', parts: [[ConeG(0.35, 0.9), mat('#ff7a1a', { emissive: '#5a2000', emissiveIntensity: 0.5 })]] },
    { id: 'crate', r: 0.55, y: 0.4, slow: 0.94, parts: [[RBox(0.8, 0.7, 0.8, 0.08), mat('#c89a5a')]] },
    { id: 'barrel', r: 0.5, y: 0.47, slow: 0.94, parts: [[CylG(0.38, 0.38, 0.95, 14), mat('#3d6fb3')]] },
    { id: 'bench', r: 1.0, y: 0.45, slow: 0.92, parts: [[G([{ geo: boxG(1.8, 0.1, 0.5) }, { geo: boxG(1.8, 0.4, 0.08), y: 0.25, z: -0.22 }, { geo: boxG(0.1, 0.45, 0.45), x: -0.75, y: -0.25 }, { geo: boxG(0.1, 0.45, 0.45), x: 0.75, y: -0.25 }]), mat('#8a5a33')]] },
    { id: 'hydrant', r: 0.4, y: 0.42, slow: 0.9, jet: 1, spark: '#9fd0ff', parts: [[G([{ geo: CylG(0.18, 0.22, 0.7, 10) }, { geo: SphG(0.19, 10, 8), y: 0.36 }, { geo: boxG(0.55, 0.12, 0.12), y: 0.1 }]), mat('#d62828')]] },
    { id: 'fence', r: 1.3, y: 0.6, slow: 0.93, parts: [[G([{ geo: boxG(3, 0.08, 0.06), y: 0.25 }, { geo: boxG(3, 0.08, 0.06), y: -0.25 }, { geo: boxG(0.1, 1.2, 0.1), x: -1.45 }, { geo: boxG(0.1, 1.2, 0.1), x: 1.45 }, { geo: boxG(0.08, 1.1, 0.04), x: -0.75 }, { geo: boxG(0.08, 1.1, 0.04) }, { geo: boxG(0.08, 1.1, 0.04), x: 0.75 }]), mat('#e8e2d0')]] },
    { id: 'barrier', r: 1.1, y: 0.45, slow: 0.84, dmg: 3, parts: [[boxG(2.2, 0.9, 0.6), mat('#c9c3bb')], [G([{ geo: boxG(2.22, 0.16, 0.62), y: 0.18 }]), mat('#e63946')]] },
    { id: 'pump', r: 0.6, y: 0.8, slow: 0.86, dmg: 2, parts: [[RBox(0.8, 1.6, 0.6, 0.08), mat('#e63946')]] },
    { id: 'lamp', r: 0.4, top: 1, slow: 0.88, dmg: 2, lines: ['МИНУС ФОНАРЬ!', 'СВЕТ ВЫРУБИЛ!', 'ЖКХ ЗАПЛАЧЕТ!'], parts: [[G([{ geo: CylG(0.08, 0.12, 5.2, 8), y: 2.6 }, { geo: boxG(0.08, 0.08, 1.05), y: 5.12, z: 0.5 }]), dark], [G([{ geo: SphG(0.22, 10, 8), y: 5.12, z: 1.0 }]), (LAMP_BULB = emis('#ffc890', 2.6), LAMP_BULB.userData.bulb = 1, LAMP_BULB)]] },
    // 7.16: светофор (секции горят по циклу - TLM в game.js) и чугунное пешеходное ограждение (секция 2,5 м)
    { id: 'tlight', r: 0.35, top: 1, slow: 0.9, dmg: 2, lines: ['СВЕТОФОР СНЕСЁН!', 'ЗЕЛЁНЫЙ НАВСЕГДА!', 'ГИБДД ЗАПЛАЧЕТ!'], parts: [[G([{ geo: CylG(0.07, 0.085, 3.5, 8), y: 1.75 }, { geo: boxG(0.36, 1.02, 0.26), y: 3.0, z: 0.05 }, { geo: boxG(0.52, 1.2, 0.03), y: 3.0, z: -0.09 },
      { geo: boxG(0.3, 0.05, 0.16), y: 3.36, z: 0.24 }, { geo: boxG(0.3, 0.05, 0.16), y: 3.05, z: 0.24 }, { geo: boxG(0.3, 0.05, 0.16), y: 2.74, z: 0.24 }]), mat('#23262a', { roughness: 0.55, metalness: 0.4 })],
      [G([{ geo: CylG(0.105, 0.105, 0.04, 16), y: 3.3, z: 0.18, rx: Math.PI / 2 }]), TLM.r], [G([{ geo: CylG(0.105, 0.105, 0.04, 16), y: 3.0, z: 0.18, rx: Math.PI / 2 }]), TLM.y], [G([{ geo: CylG(0.105, 0.105, 0.04, 16), y: 2.7, z: 0.18, rx: Math.PI / 2 }]), TLM.g]] },
    { id: 'ifence', r: 1.2, y: 0, slow: 0.95, parts: [[G((function () { var L = [{ geo: boxG(2.5, 0.05, 0.05), y: 0.95 }, { geo: boxG(2.5, 0.04, 0.04), y: 0.22 }, { geo: CylG(0.045, 0.06, 1.05, 8), x: -1.25, y: 0.52 }, { geo: SphG(0.07, 8, 6), x: -1.25, y: 1.08 }];
      for (var b = -0.96; b <= 0.97; b += 0.32) L.push({ geo: boxG(0.022, 0.7, 0.022), x: b, y: 0.58 }); L.push({ geo: tor(0.12), x: 0, y: 0.6 }); return L; })()), mat('#17191b', { roughness: 0.5, metalness: 0.55 })]] },
    { id: 'tree', r: 0.6, top: 1, slow: 0.82, dmg: 3, lie: 1.42, spark: '#5a9a45', lines: ['ДЕРЕВО СРУБИЛ!', 'ЛЕСОРУБ НА ЖИГЕ!', 'МИНУС БЕРЁЗКА!'], parts: treeParts(G) },
    { id: 'bush', r: 0.55, slow: 0.93, dmg: 0, lie: 0.9, spark: '#4a7a35', lines: ['ПО КУСТАМ!', 'ОЗЕЛЕНЕНИЕ - ВСЁ', 'ГАЗОН НЕ ТРОГАЛ - КУСТ ТРОГАЛ'], parts: bushParts() }
  ];
  for (var s = 0; s < 6; s++) list.push({ id: 'sign' + s, r: 0.35, top: 1, slow: 0.96, lines: ['ЗНАК СНЕСЁН!', 'ПДД? НЕ СЛЫШАЛ!', 'ГАИ ЭТО ЗАПОМНИТ!'], parts: [[signPole, pole], [plate, litMat({ map: signTex(s), roughness: 0.45, metalness: 0.3, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide })]] });
  var idx = {}; list.forEach(function (d, i) { idx[d.id] = i; });
  PROPKINDS = { list: list, idx: idx };
  return PROPKINDS;
}

/* =====================================================================
   ГОНКА v2: ЖИГА 2104 против ПОЛИЦИИ - ядро (машины, физика, урон, сеть)
   ===================================================================== */
var TLM = null; // 7.16: секции светофоров (общие материалы - один цикл на весь город)
export function tlightTick(t) { if (!TLM) return; var c = t % 34, g = c < 15, y = (c >= 15 && c < 18) || (c >= 32), r = c >= 18 && c < 32;
  TLM.r.emissiveIntensity = r ? 3.2 : 0.12; TLM.y.emissiveIntensity = y ? 3.0 : 0.12; TLM.g.emissiveIntensity = g ? (c > 12 && Math.floor(c * 2) % 2 ? 0.12 : 3.0) : 0.12; }

/* методы RACE, вынесенные сюда (в RACE - ссылки на них; this - RACE) */
export var RPROPS = {
  buildProps: function (sc) {
    var K = racePropKinds(), self = this, cnt = {};
    this.props = RW.props.map(function (p) {
      var k = typeof p.kind === 'number' ? ['urn', 'cone', 'crate', 'barrel'][p.kind] : p.kind, ki = K.idx[k];
      cnt[ki] = (cnt[ki] || 0) + 1;
      return { k: ki, ii: cnt[ki] - 1, hx: p.x, hz: p.z, by: RW.spb ? spbBase(RW, p.x, p.z) : 0, hry: p.ry !== undefined ? p.ry : hash(p.x * 1.3, p.z * 0.7) * 6.28, s: p.s || 1, sx: p.sx || 1 };
    });
    this.propK = K.list.map(function (D, ki) {
      var n = Math.max(1, cnt[ki] || 0);
      var parts = D.parts.map(function (pt) { var m = new THREE.InstancedMesh(pt[0], pt[1], n); m.count = cnt[ki] || 0; m.castShadow = D.shadow !== false && (!!QL.Q.p.detailShadows || (D.id === 'tree' && QL.Q.p.post >= 2)); /* тени мелочи - только на Ультра; деревья (этап 9) - с Высоко */ m.receiveShadow = true; m.frustumCulled = false; sc.add(m); return m; });
      return { D: D, parts: parts, dirty: false };
    });
    var lamps = this.props.filter(function (p) { return K.list[p.k].id === 'lamp'; });
    lamps.forEach(function (p, n) { p.li = n; });
    var lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(Math.max(1, lamps.length) * 3), 3));
    this.lampHaze = makeHaze(lg.attributes.position.array, GLOW, '#ffad5e', [4.2, 0.55]); sc.add(this.lampHaze); // этап 7.3: пятно лампы и дымка - один вызов (точки фонарей больше не рисуются)
    this.lampPts = new THREE.Points(lg, new THREE.PointsMaterial({ size: 4.2, map: GLOW, color: '#ffcf7a', transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending })); this.lampPts.frustumCulled = false; this.lampPts.visible = false; sc.add(this.lampPts);
    var poolTex = cachedTex('rwpool2', function () { return canvasTex(128, 128, function (c) { var g = c.createRadialGradient(64, 64, 0, 64, 64, 64); for (var q = 0; q <= 10; q++) { var r = q / 10, a = 0.34 / (1 + 22 * r * r) * (1 - r * r); g.addColorStop(r, 'rgba(255,168,86,' + a.toFixed(3) + ')'); } c.fillStyle = g; c.fillRect(0, 0, 128, 128); }); }); /* 7.15: натриевый свет 2700K, спад ~1/d² */
    this.lampPool = new THREE.InstancedMesh(new THREE.PlaneGeometry(13, 13), new THREE.MeshBasicMaterial({ map: poolTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), Math.max(1, lamps.length)); this.lampPool.frustumCulled = false; sc.add(this.lampPool);
    this.lampStreak = PBR ? makeStreaks(lamps.length, LOOK.streak[0], 5.1) : null;
    if (this.lampStreak) { var SU = this.lampStreak.material.uniforms, wm = rwWetMask(); SU.uK.value = LOOK.streak[1]; SU.uMask.value = wm.tex; SU.uMaskT.value.set(wm.x0, wm.z0, 1 / wm.size, 0); sc.add(this.lampStreak); }
    this.lamps = lamps; this.propAct = [];
    // этап 2.5: большая карта - рисуем только мелочь у камеры, удары ищем по сетке
    this.pcull = this.props.length > 1500 ? propCullInit(this) : null; this.pgrid = null;
    if (this.pcull) { var pg = this.pgrid = {}; this.props.forEach(function (p, i) { var k = Math.floor(p.hx / 16) + ',' + Math.floor(p.hz / 16); (pg[k] = pg[k] || []).push(i); }); }
  },
  lampLight: function (p, on) {
    var a = this.lampPts.geometry.attributes.position.array, M = new THREE.Matrix4(), fx = Math.sin(p.hry), fz = Math.cos(p.hry);
    a[p.li * 3] = p.hx + fx * 1.0; a[p.li * 3 + 1] = on ? 5.0 + p.by : -50; a[p.li * 3 + 2] = p.hz + fz * 1.0; this.lampPts.geometry.attributes.position.needsUpdate = true; if (this.lampHaze) this.lampHaze.userData.attr.needsUpdate = true;
    if (on) { M.makeRotationX(-Math.PI / 2); M.setPosition(p.hx + fx * 1.6, 0.05 + p.by, p.hz + fz * 1.6); } else M.makeScale(0, 0, 0);
    this.lampPool.setMatrixAt(p.li, M); this.lampPool.instanceMatrix.needsUpdate = true;
    if (this.lampStreak) { if (on) M.makeTranslation(p.hx + fx * 1.0, 0.045, p.hz + fz * 1.0); this.lampStreak.setMatrixAt(p.li, M); this.lampStreak.instanceMatrix.needsUpdate = true; }
  },
  resetProps: function () {
    var self = this;
    this.props.forEach(function (p) { var D = self.propK[p.k].D; p.x = p.hx; p.z = p.hz; p.y = (D.y || 0) + p.by; p.ry = p.hry; p.rx = 0; p.st = 0; p.t = 0; p.jet = 0; self.propMat(p); if (p.li !== undefined) self.lampLight(p, true); });
    this.propAct = [];
    this.propK.forEach(function (K) { K.parts.forEach(function (m) { m.instanceMatrix.needsUpdate = true; }); });
  },
  propMat: function (p) {
    var M = this._pM || (this._pM = new THREE.Matrix4()), Q = this._pQ || (this._pQ = new THREE.Quaternion()), E = this._pE || (this._pE = new THREE.Euler(0, 0, 0, 'YXZ')), S = this._pS || (this._pS = new THREE.Vector3()), P = this._pP || (this._pP = new THREE.Vector3());
    E.set(p.rx, p.ry, 0); Q.setFromEuler(E); P.set(p.x, p.y, p.z); S.set(p.s * p.sx, p.s, p.s); M.compose(P, Q, S);
    var K = this.propK[p.k]; if (K.src) M.toArray(K.src, p.ii * 16); else K.parts.forEach(function (m) { m.setMatrixAt(p.ii, M); }); K.dirty = true;
  },
  propHit: function (car, real) {
    var sp = hyp(car.vx, car.vz); if (sp < 2.5 || car.y > 3 || car.wreck > 0) return;
    if (this.pgrid) {
      var g = this.pgrid, gx = Math.floor(car.x / 16), gz = Math.floor(car.z / 16);
      for (var a = gx - 1; a <= gx + 1; a++) for (var b = gz - 1; b <= gz + 1; b++) { var L = g[a + ',' + b]; if (L) for (var q = 0; q < L.length; q++) this.propTry(this.props[L[q]], car, sp, real); }
      return;
    }
    for (var i = 0; i < this.props.length; i++) this.propTry(this.props[i], car, sp, real);
  },
  propTry: function (P, car, sp, real) {
    if (P.st) return;
    var D = this.propK[P.k].D, rr = CAR_R + D.r * P.s, dx = P.x - car.x, dz = P.z - car.z;
    if (dx > rr || dx < -rr || dz > rr || dz < -rr || dx * dx + dz * dz > rr * rr) return;
    this.knock(P, D, car, sp, real);
  },
  knock: function (P, D, car, sp, real) {
    var dx = P.x - car.x, dz = P.z - car.z;
    if (D.top) { P.st = 2; P.ry = Math.atan2(car.vx + dx, car.vz + dz); P.rx = 0; P.wr = 1.2 + sp * 0.1; P.vx = car.vx * 0.2; P.vz = car.vz * 0.2; }
    else { P.st = 1; P.t = 3.2; P.vx = car.vx * 1.1 + dx * 2; P.vz = car.vz * 1.1 + dz * 2; P.vy = 3.5 + sp * 0.25; P.wx = rnd(-8, 8); P.wz = rnd(-8, 8); }
    this.propAct.push(P);
    if (P.li !== undefined) this.lampLight(P, false);
    if (D.jet) P.jet = 7;
    this.fx.emit('spark', P.x, 0.8, P.z, D.spark || '#c8b48e', D.top ? 12 : 8, 4, 0.5, 2);
    if (!real) return;
    car.vx *= D.slow; car.vz *= D.slow;
    if (D.dmg && sp > 12) this.damage(car, D.dmg, 'prop');
    if (car.local) { playEvent(this, 'smash', D.top ? 35 : 15); if (this.city) cityOffense(this, 'smash'); Snd.smash(); this.shake = Math.max(this.shake, D.top ? 0.25 : 0.15); this.shk.kick(-Math.sin(car.a), 0.3, -Math.cos(car.a), D.top ? 0.1 : 0.05, { f: 5, d: 9, dur: 0.5 }); this.stat('smash', 1); if (D.top && sp > 14 && Math.random() < 0.35) this.toast(pick(D.lines || ['СНЁС!']), '#ffb020'); }
  },
  updProps: function (dt) {
    var A = this.propAct, self = this;
    for (var i = A.length - 1; i >= 0; i--) {
      var p = A[i], D = this.propK[p.k].D;
      if (p.jet > 0) { p.jet -= dt; if (Math.random() < 0.7) this.fx.emit('splash', p.hx, 0.6, p.hz, '#9fd0ff', 3, 5, 0.9, 1); }
      if (p.st === 1) {
        p.t -= dt; p.vy -= 20 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.rx += p.wx * dt; p.ry += p.wz * dt;
        var gy = (D.y || 0.4) * 0.8 + p.by; if (p.y < gy) { p.y = gy; p.vy *= -0.35; p.vx *= 0.7; p.vz *= 0.7; p.wx *= 0.6; p.wz *= 0.6; }
        if (p.t <= 0) { p.st = 3; p.t = 35; }
        this.propMat(p);
      } else if (p.st === 2) {
        p.wr += 7 * dt; p.rx = Math.min(D.lie || 1.48, p.rx + p.wr * dt); p.x += p.vx * dt; p.z += p.vz * dt; p.vx *= 0.96; p.vz *= 0.96;
        if (p.rx >= (D.lie || 1.48)) { p.st = 3; p.t = 40; this.fx.emit('dust', p.x + Math.sin(p.ry) * 3, (p.by || 0) + 0.4, p.z + Math.cos(p.ry) * 3, '#9a8d7e', 8, 2.5, 1.4, 0.6, 0, 0, { size: 1.4 }); }
        this.propMat(p);
      } else if (p.st === 3) {
        p.t -= dt;
        if (p.t <= 0) {
          var near = this.list.some(function (c) { return hyp(c.x - p.hx, c.z - p.hz) < 30; });
          if (near) p.t = 3; else { p.x = p.hx; p.z = p.hz; p.y = (D.y || 0) + p.by; p.ry = p.hry; p.rx = 0; p.st = 0; this.propMat(p); if (p.li !== undefined) this.lampLight(p, true); }
        }
      }
      if (!p.st && !(p.jet > 0)) A.splice(i, 1);
    }
    if (!this.pcull) this.propK.forEach(function (K) { if (K.dirty) { K.parts.forEach(function (m) { m.instanceMatrix.needsUpdate = true; }); K.dirty = false; } });
  }
};
