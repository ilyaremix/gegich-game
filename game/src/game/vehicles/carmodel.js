// машины: модели игрока, полиции, потока, отрыв деталей
// Этап 13: перенесено из game.js без изменений логики (tools/modules/split.mjs). Описание системы - docs/modules/.
import * as THREE from 'three';
import { decalAtlas, buildVehicle } from '../../vehicles/models.js';
import { carMats, cloneMat, crackPatch } from '../../vehicles/mats.js';
import { PART_NAME, PART } from '../../vehicles/geo.js';
import { vehType, vehCol } from '../../vehicles/specs.js';
import { pplRifle } from '../../chars/people.js';
import { CLEARCOAT, LOOK, PBR } from '../boot/pre.js';
import { cachedTex, canvasTex, glow, mat, renderer } from '../state.js';
import { rwGroundH } from '../world/rwgraph.js';
import { hlConeTex } from './vcmodel.js';
import { personSlot } from '../chars/peopleglue.js';

/* ================= МАШИНЫ (этап 3): модели из src/vehicles =================
   Кузов машины игрока и полиции - один меш (детали отрываются схлопыванием своих вершин, вмятины продавливают
   их же), огни - второй (стоп-сигналы ярче при торможении), стёкла - третий, номера и надписи - четвёртый,
   колёса - один InstancedMesh. Было 20-35 вызовов отрисовки на машину, стало 6-8. */
export var CM = null;
export function carM() {
  if (CM) return CM;
  CM = carMats(PBR, CLEARCOAT, 1); CM.dec.map = decalAtlas(); pplRifle(CM.body); // 7.17: автомат героев - кузовной материал
  CM.sh = new THREE.MeshBasicMaterial({ map: cachedTex('carsh', function () { return canvasTex(64, 128, function (c) { var gr = c.createRadialGradient(32, 64, 4, 32, 64, 60); gr.addColorStop(0, 'rgba(0,0,0,0.82)'); gr.addColorStop(0.55, 'rgba(0,0,0,0.6)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); /* 9.5: гуще - машина «впечатана» в асфальт */ c.fillStyle = gr; c.fillRect(0, 0, 64, 128); }); }), transparent: true, depthWrite: false });
  return CM;
}
/* склейка геометрий машины (кузов + колёса для трафика): позиции, нормали, цвет, PBR, номер детали */
function vcMerge(list) {
  var nV = 0, nI = 0; list.forEach(function (p) { nV += p.g.attributes.position.count; nI += p.g.index.count; });
  var pos = new Float32Array(nV * 3), nor = new Float32Array(nV * 3), col = new Float32Array(nV * 3), pb = new Float32Array(nV * 3), part = new Uint8Array(nV), idx = new Uint32Array(nI), vo = 0, io = 0, v = new THREE.Vector3(), nm = new THREE.Matrix3();
  list.forEach(function (p) {
    var g = p.g, P = g.attributes.position, N = g.attributes.normal, C = g.attributes.color, B = g.attributes.pbr, I = g.index, pa = g.userData.part, i;
    if (p.m) nm.getNormalMatrix(p.m);
    for (i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i); if (p.m) v.applyMatrix4(p.m); v.toArray(pos, (vo + i) * 3);
      v.fromBufferAttribute(N, i); if (p.m) v.applyMatrix3(nm).normalize(); v.toArray(nor, (vo + i) * 3);
      col[(vo + i) * 3] = C.getX(i); col[(vo + i) * 3 + 1] = C.getY(i); col[(vo + i) * 3 + 2] = C.getZ(i);
      pb[(vo + i) * 3] = B.getX(i); pb[(vo + i) * 3 + 1] = B.getY(i); pb[(vo + i) * 3 + 2] = B.getZ(i);
      part[vo + i] = pa ? pa[i] : 0;
    }
    for (i = 0; i < I.count; i++) idx[io + i] = I.getX(i) + vo;
    vo += P.count; io += I.count;
  });
  var out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.BufferAttribute(col, 3)); out.setAttribute('pbr', new THREE.BufferAttribute(pb, 3));
  out.setIndex(new THREE.BufferAttribute(idx, 1)); out.computeBoundingSphere(); out.userData.part = part;
  return out;
}
/* модель для гонки: интерфейс как у прежней (root, body, wheels, hl, br, nf, jets, cone, shadow, mats, off) */
export function makeCarModel(type, o) {
  o = o || {};
  var V = buildVehicle(type, Object.assign({ glass: true }, o)), C = carM(), i;
  var root = new THREE.Group(), out = new THREE.Group(); out.rotation.order = 'YXZ'; root.add(out);
  var bodyM = cloneMat(C.body), emM = cloneMat(C.em);
  var body = new THREE.Mesh(V.body, bodyM); body.castShadow = true; body.receiveShadow = true; out.add(body);
  var em = null; if (V.em) { em = new THREE.Mesh(V.em, emM); out.add(em); }
  var gm = null, glM = null; if (V.glass) { glM = crackPatch(C.glass.clone()); glM.opacity = V.glassOp; if (V.tint) glM.color.set(V.tint); gm = new THREE.Mesh(V.glass, glM); gm.renderOrder = 2; out.add(gm); }
  var dec = null; if (V.dec) { dec = new THREE.Mesh(V.dec, C.dec); dec.receiveShadow = true; out.add(dec); }
  var M = { v3: true, root: root, body: out, V: V, type: type, L: V.L, W: V.W, H: V.H, bodyMesh: body, emMesh: em, glassMesh: gm, decMesh: dec, emM: emM,
    wheels: [], wim: [], hl: [], br: [], nf: [], jets: [], parts: {}, glass: gm ? [gm] : [], mats: [{ m: bodyM, base: bodyM.color.clone() }], off: {}, hpShown: 100,
    glM: glM, zoff: {}, offP: new Uint8Array(32), crack: 0, crackP: glM ? glM.userData.uCrackP.value : new THREE.Vector3() };
  // колёса: невидимые «держатели» (крутит логика) -> матрицы экземпляров
  var byG = new Map();
  V.wheels.forEach(function (w) { var g = V.wheelGeos[w.g]; if (!byG.has(g)) byG.set(g, []); byG.get(g).push(w); });
  byG.forEach(function (ws, g) {
    var im = new THREE.InstancedMesh(g, C.body, ws.length); im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; root.add(im); M.wim.push(im);
    ws.forEach(function (w, k) {
      var p = new THREE.Object3D(); p.name = 'wheel'; p.position.set(w.x, w.y, w.z); p.rotation.order = 'YZX'; p.rotation.y = w.side < 0 ? Math.PI : 0;
      p.userData = { side: w.side, steer: w.steer, y0: w.y, r: w.r, im: im, k: k, rear: w.rear }; p.updateMatrix(); im.setMatrixAt(k, p.matrix); M.wheels.push(p);
    });
  });
  var rw = M.wheels.filter(function (w) { return w.userData.rear; }); M.rearZ = rw.length ? rw[rw.length - 1].position.z : V.L * 0.3; M.trackR = rw.length ? Math.abs(rw[0].position.x) : 0.75;
  V.hl.forEach(function (p) { var h = glow('#fff1c4', 1.5, out, 0.9, null, true); h.position.set(p[0], p[1], p[2]); M.hl.push(h); });
  V.tl.forEach(function (p) { var b = glow('#ff2a2a', 1.0, out, 0.35, null, true); b.position.set(p[0], p[1], p[2]); M.br.push(b); });
  var ex = V.ex[0] || [0.45, 0.3, V.L / 2 + 0.2];
  for (i = 0; i < 2; i++) { var f = glow(i ? '#ffd23f' : '#3bb4ff', 1.2 - i * 0.4, out, 0, null, true); f.position.set(ex[0], ex[1], ex[2] + i * 0.25); M.nf.push(f); }
  M.wheels.slice(0, 4).forEach(function (w) { var j = glow('#5cc8ff', 2.2, out, 0, null, true); j.position.set(w.position.x, -0.1, w.position.z); M.jets.push(j); });
  var cone = new THREE.Mesh(new THREE.PlaneGeometry(6, 13), new THREE.MeshBasicMaterial({ map: cachedTex('hlcone3', hlConeTex), color: LOOK.hlPool, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  cone.rotation.x = -Math.PI / 2; cone.position.set(0, 0.05, -V.L / 2 - 6.5); out.add(cone); M.cone = cone;
  var shadow = new THREE.Mesh(new THREE.PlaneGeometry(V.W * 1.45, V.L * 1.2), C.sh); shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.04; root.add(shadow); M.shadow = shadow;
  if (V.red) { M.redM = C.lamp('#ff1a26'); M.bluM = C.lamp('#1e52ff'); M.redM.userData.anim = M.bluM.userData.anim = true; out.add(new THREE.Mesh(V.red, M.redM)); out.add(new THREE.Mesh(V.blue, M.bluM)); }
  var pa = V.body.userData.part, seen = {}; for (i = 0; i < pa.length; i++) seen[pa[i]] = 1; for (var k in seen) if (PART_NAME[k]) M.parts[PART_NAME[k]] = true;
  if (gm) M.parts.glass = true;
  // 9.2: водитель - настоящая модель (Гегич, ДПС, прохожий) в позе за рулём; голова там, где камера из салона (V.seat)
  if (o.driver && !o.lite && V.seat) {
    var dm = o.driver === 'gegich' ? 'gegich' : o.driver === 'cop' ? 'cop' : 'man2', drv = personSlot(dm, 'drive', true); // 9.8б: флаг «глаза в точку места» - до посадки модели (иначе водитель сидел на крыше)
    drv.position.set(V.seat[0], V.seat[1], V.seat[2]); out.add(drv); M.driver = drv; // место = глаза водителя
  }
  return M;
}
/* высота земли под каждым колесом (относительно машины): наклон кузова по земле и ход подвески */
export function carGround(car, M) {
  var ca = Math.cos(car.a), sa = Math.sin(car.a), W = M.wheels, G = M.gnd || (M.gnd = new Float32Array(W.length)), hF = 0, nF = 0, hB = 0, nB = 0, hL = 0, nL = 0, hR = 0, nR = 0;
  if (!M.wb) { var zs = W.map(function (w) { return w.position.z; }); M.wb = Math.max(1, Math.max.apply(null, zs) - Math.min.apply(null, zs)); }
  for (var i = 0; i < W.length; i++) {
    var p = W[i].position, h = rwGroundH(car.x + p.x * ca + p.z * sa, car.z - p.x * sa + p.z * ca, car.y + 0.5) - car.y;
    h = h < -0.5 ? -0.5 : (h > 0.5 ? 0.5 : h); G[i] = h;
    if (p.z < 0) { hF += h; nF++; } else { hB += h; nB++; }
    if (p.x < 0) { hL += h; nL++; } else { hR += h; nR++; }
  }
  hF /= nF || 1; hB /= nB || 1; hL /= nL || 1; hR /= nR || 1;
  return { pitch: Math.atan2(hF - hB, M.wb), roll: -Math.atan2(hL - hR, (M.trackR || 0.75) * 2), dy: (hF + hB) / 2, h: G };
}
export function buildGegCar() { return makeCarModel('zhiga', { driver: 'gegich' }); }
export function buildCopCar(ci, type) {
  var C = makeCarModel(type || (ci % 2 ? 'uaz' : 'vesta'), { police: true, driver: 'cop' }), V = C.V, B = V.bar; C.copType = type || (ci % 2 ? 'uaz' : 'vesta');
  C.lr = glow('#ff2030', 2.6, C.body, 0.9, null, true); C.lb = glow('#2a5bff', 2.6, C.body, 0.9, null, true);
  if (B) { C.lr.position.set(B.red[0], B.red[1] + 0.1, B.red[2]); C.lb.position.set(B.blue[0], B.blue[1] + 0.1, B.blue[2]); } else { C.lr.position.set(-0.45, 2.0, 0); C.lb.position.set(0.45, 2.0, 0); }
  var pool = cachedTex('sirpool', function () { return canvasTex(128, 128, function (c) { var gr = c.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,0.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, 128, 128); }); });
  C.pr = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.MeshBasicMaterial({ map: pool, color: '#ff2030', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); C.pr.rotation.x = -Math.PI / 2; C.pr.position.set(-2.5, 0.06, 0); C.root.add(C.pr);
  C.pb = C.pr.clone(); C.pb.material = C.pr.material.clone(); C.pb.material.color.set('#2a5bff'); C.pb.position.x = 2.5; C.root.add(C.pb);
  return C;
}
/* трафик и парковки: на тип машины - одна облегчённая геометрия с белой краской (цвет - у экземпляра батча) */
var TRAF_GEO = {};
function trafGeo(type, paint) {
  var key = type + (paint || ''); if (TRAF_GEO[key]) return TRAF_GEO[key];
  var V = buildVehicle(type, { paint: paint || null, lite: true, glass: false, police: false, packet: false }), list = [{ g: V.body }];
  V.wheels.forEach(function (w) { var m = new THREE.Matrix4().makeRotationY(w.side < 0 ? Math.PI : 0); m.setPosition(w.x, w.y, w.z); list.push({ g: V.wheelGeos[w.g], m: m }); });
  V.bodyAll = vcMerge(list); V.body.dispose();
  return TRAF_GEO[key] = V;
}
var HAS_MD = null;
export function buildTrafficCar(n) {
  if (HAS_MD === null) HAS_MD = renderer.extensions.has('WEBGL_multi_draw');
  var type = vehType(n), col = vehCol(n), C = carM(), g = new THREE.Group(), V = trafGeo(type, HAS_MD ? null : col);
  var b = new THREE.Mesh(V.bodyAll, C.body); b.castShadow = true; b.receiveShadow = true; b.userData.tint = new THREE.Color(col); g.add(b);
  if (V.em) g.add(new THREE.Mesh(V.em, C.em));
  if (V.dec) g.add(new THREE.Mesh(V.dec, C.dec));
  V.hl.forEach(function (p) { var h = glow('#fff1c4', 1.3, g, 0.75, null, true); h.position.set(p[0], p[1], p[2]); });
  V.tl.forEach(function (p) { var h = glow('#ff2a2a', 0.9, g, 0.35, null, true); h.position.set(p[0], p[1], p[2]); });
  var orig = []; g.traverse(function (o) { if (o.isMesh) orig.push([o, o.material]); }); g.userData.orig = orig; g.userData.type = type; g.userData.L = V.L; g.userData.W = V.W;
  return g;
}
var BURNT = null;
export function setBurnt(m, on) { if (!BURNT) BURNT = mat('#2a2522'); m.userData.burnt = !!on; (m.userData.orig || []).forEach(function (p) { p[0].material = on ? (p[1].transparent ? p[1] : BURNT) : p[1]; }); }
/* отрыв детали: треугольники детали -> обломок (с вмятинами как есть), её вершины в кузове схлопываются */
function carPartGeo(g, pid) {
  var I = g.index.array, pa = g.userData.part, A = g.attributes, map = new Map(), n = 0, sel = [];
  for (var t = 0; t < I.length; t += 3) if (pa[I[t]] === pid && pa[I[t + 1]] === pid && pa[I[t + 2]] === pid) sel.push(I[t], I[t + 1], I[t + 2]);
  if (!sel.length) return null;
  var idx = new Uint32Array(sel.length); sel.forEach(function (v, k) { var m = map.get(v); if (m === undefined) { m = n++; map.set(v, m); } idx[k] = m; });
  var out = new THREE.BufferGeometry();
  ['position', 'normal', 'color', 'pbr', 'uv'].forEach(function (nm) { var a = A[nm]; if (!a) return; var s = a.itemSize, arr = new Float32Array(n * s); map.forEach(function (m, v) { for (var q = 0; q < s; q++) arr[m * s + q] = a.array[v * s + q]; }); out.setAttribute(nm, new THREE.BufferAttribute(arr, s)); });
  out.setIndex(new THREE.BufferAttribute(idx, 1)); out.computeBoundingSphere();
  return out;
}
export function carPartSet(R, M, name, off, car) {
  if (name === 'glass') {
    if (M.glassMesh) M.glassMesh.visible = !off;
    if (off && R) { var gp = new THREE.Vector3(0, 1.3, 0); M.body.localToWorld(gp); R.fx.emit('spark', gp.x, gp.y, gp.z, '#cfe8ff', 26, 5, 0.6, 3); }
    return;
  }
  var pid = PART[name]; if (pid === undefined) return;
  if (M.offP) M.offP[pid] = off ? 1 : 0;
  if (name === 'rack' && off && M.bodyMesh && !M.off.packet) { // багажник оторвало - пакет ложится на крышу
    var bg = M.bodyMesh.geometry, bp = bg.userData.part, ba = bg.attributes.position.array; if (!bg.userData.orig) bg.userData.orig = ba.slice();
    for (var bv = 0; bv < bp.length; bv++) if (bp[bv] === PART.packet) ba[bv * 3 + 1] -= 0.1;
    bg.attributes.position.needsUpdate = true;
  }
  var pieces = [];
  [M.bodyMesh, M.emMesh, M.decMesh, M.glassMesh].forEach(function (ms) {
    if (!ms) return; var g = ms.geometry, P = g.attributes.position, pa = g.userData.part; if (!pa) return;
    var o = g.userData.orig, arr = P.array, hit = false, cx = 0, cy = 0, cz = 0, cnt = 0, v;
    for (v = 0; v < pa.length; v++) if (pa[v] === pid) { hit = true; break; }
    if (!hit) return;
    if (!o) o = g.userData.orig = arr.slice();
    if (off) {
      if (R && ms !== M.glassMesh) { var pg = carPartGeo(g, pid); if (pg) pieces.push(new THREE.Mesh(pg, ms.material)); }
      for (v = 0; v < pa.length; v++) if (pa[v] === pid) { cx += arr[v * 3]; cy += arr[v * 3 + 1]; cz += arr[v * 3 + 2]; cnt++; }
      cx /= cnt; cy /= cnt; cz /= cnt;
      for (v = 0; v < pa.length; v++) if (pa[v] === pid) { arr[v * 3] = cx; arr[v * 3 + 1] = cy; arr[v * 3 + 2] = cz; }
    } else for (v = 0; v < pa.length; v++) if (pa[v] === pid) { arr[v * 3] = o[v * 3]; arr[v * 3 + 1] = o[v * 3 + 1]; arr[v * 3 + 2] = o[v * 3 + 2]; }
    P.needsUpdate = true;
  });
  if (pieces.length && R) R.fx.flingPieces(pieces, M.body, car);
}
export function carRestore(M) {
  [M.bodyMesh, M.emMesh, M.decMesh, M.glassMesh].forEach(function (ms) {
    if (!ms) return; var g = ms.geometry, o = g.userData.orig;
    if (o) { g.attributes.position.array.set(o); g.attributes.position.needsUpdate = true; }
    if (g.userData.dented) { if (g.userData.origN) { g.attributes.normal.array.set(g.userData.origN); g.attributes.normal.needsUpdate = true; } g.userData.dented = false; }
    if (g.userData.dl) g.userData.dl.length = 0;
  });
  if (M.glassMesh) M.glassMesh.visible = true;
}
