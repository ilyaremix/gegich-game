// склейка моделей с цветами вершин, PBR из вершин
// Этап 13: перенесено из game.js без изменений логики (tools/modules/split.mjs). Описание системы - docs/modules/.
import * as THREE from 'three';
import { CLEARCOAT, LOOK, PBR } from '../boot/pre.js';
import { cachedTex, canvasTex, glow, mat, rbox } from '../state.js';
import { addOutline, paintMat } from '../render/toon.js';
import { geoMerge } from '../world/rw.js';

export var RACE_LIMIT = 180, RACE_PK = 8, CAR_R = 1.5, TASKS_WIN = 5, ULT_COST = 10, CIRC1 = [[0, 1.5]], TCIRC1 = [[0, 1.6]];
export function carKg(c) { var S = c.spec || c.spec0; return (S && S.kg) || 1100; }
export var RSPEC = { gegich: { max: 33, acc: 17, turn: 2.35, grip: 7.5, arm: 1 }, guard: { max: 34.5, acc: 18, turn: 2.2, grip: 8, arm: 0.8 } };
export var RABIL = {
  gegich: [{ id: 'oil', name: 'МАСЛО', ico: '🛢️', cd: 9, key: 'E' }, { id: 'ketchup', name: 'КЕТЧУП', ico: '🍅', cd: 15, key: 'Q' }, { id: 'smoke', name: 'ДЫМ', ico: '💨', cd: 18, key: 'X' }],
  guard: [{ id: 'spikes', name: 'ШИПЫ', ico: '📌', cd: 10, key: 'E' }, { id: 'block', name: 'БЛОКПОСТ', ico: '🚧', cd: 20, key: 'Q' }, { id: 'taser', name: 'ТАЗЕР', ico: '⚡', cd: 16, key: 'X' }]
};
// [порог здоровья для чужой машины, деталь, порог для своей и бота] - у своих детали отлетают по месту удара (carImpact), это запасной путь (пули, взрывы)
export var DETACH = [[88, 'mirror', 50], [84, 'mirrorR', 46], [72, 'bumpF', 40], [62, 'hood', 32], [52, 'doorL', 28], [48, 'glass', 26], [40, 'bumpR', 22], [36, 'rack', 18], [28, 'trunk', 14], [18, 'doorR', 10], [10, 'packet', 9], [30, 'hlL', 16], [30, 'hlR', 12], [26, 'tlL', 15], [26, 'tlR', 11]];
var DETACH_SET = { mirror: 1, bumpF: 1, bumpR: 1, rack: 1, packet: 1, hood: 1, trunk: 1, doorL: 1, doorR: 1 };

/* ---------- модели ---------- */
export function mergeModel(root, keepFn) {
  root.updateMatrixWorld(true);
  var inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), groups = {}, mats = {}, out = new THREE.Group(), loose = [];
  function relM(o) { return new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld); }
  function push(o) { var k = o.material.uuid; (groups[k] = groups[k] || []).push({ geo: o.geometry, m: relM(o) }); mats[k] = o.material; }
  function walk(o) {
    var kids = o.children.slice();
    if (o !== root && keepFn && keepFn(o)) {
      if (o.name === 'wheel') kids.forEach(function (c) { if (c.position.y > 0.2 && c.isMesh) { push(c); o.remove(c); } });
      loose.push([o, relM(o)]); return;
    }
    if (o.isMesh && !Array.isArray(o.material) && !o.material.transparent && !o.userData.noOutline) push(o);
    else if (o.isMesh || o.isSprite) loose.push([o, relM(o)]);
    kids.forEach(function (c) { if (!c.userData.noOutline) walk(c); });
  }
  walk(root);
  for (var k in groups) {
    var parts = groups[k].map(function (p) { var g = p.geo.clone(); g.applyMatrix4(p.m); return { geo: g }; });
    var ms = new THREE.Mesh(geoMerge(parts), mats[k]); ms.castShadow = true; ms.receiveShadow = true; out.add(ms);
  }
  loose.forEach(function (L) { var o = L[0]; if (o.parent) o.parent.remove(o); L[1].decompose(o.position, o.quaternion, o.scale); out.add(o); });
  return out;
}
/* Склейка моделей машин в меши с цветами вершин.
   Раньше: отдельный меш на каждый материал + копия для обводки (~16 вызовов отрисовки
   у машины трафика, ~90 у машины игрока). Теперь: обычные детали - один меш с цветами
   вершин, светящиеся (фары, стопы) - второй, стёкла - третий; отрываемые детали и колёса
   остаются отдельными объектами, но внутри тоже склеены. */
export var VC_TOON = null, EM_VC = null, EM_K = 3;
function emVcPatch(sh) { sh.fragmentShader = sh.fragmentShader.replace('vec3 totalEmissiveRadiance = emissive;', 'vec3 totalEmissiveRadiance = emissive * vColor.rgb;'); }
/* PBR-параметры из атрибута вершин: x - шероховатость, y - металл, z - лак */
function vcPbrPatch(sh) {
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 pbr;\nvarying vec3 vPbr;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPbr = pbr;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vPbr;')
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = vPbr.x;')
    .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = vPbr.y;')
    .replace('material.clearcoat = clearcoat;', 'material.clearcoat = clearcoat * vPbr.z;');
}
function vcPbrPatchEm(sh) { vcPbrPatch(sh); emVcPatch(sh); }
export function vcMats() {
  if (VC_TOON) return;
  if (!PBR) {
    VC_TOON = new THREE.MeshLambertMaterial({ color: '#ffffff', vertexColors: true });
    EM_VC = new THREE.MeshLambertMaterial({ color: '#ffffff', vertexColors: true, emissive: '#ffffff', emissiveIntensity: EM_K }); EM_VC.onBeforeCompile = emVcPatch;
  } else {
    var p = { color: '#ffffff', vertexColors: true, roughness: 1, metalness: 1 };
    VC_TOON = CLEARCOAT ? new THREE.MeshPhysicalMaterial(Object.assign({ clearcoat: 1, clearcoatRoughness: 0.1 }, p)) : new THREE.MeshStandardMaterial(p);
    VC_TOON.onBeforeCompile = vcPbrPatch; VC_TOON.customProgramCacheKey = function () { return 'vcpbr' + (CLEARCOAT ? 'cc' : ''); };
    EM_VC = new THREE.MeshStandardMaterial(Object.assign({ emissive: '#ffffff', emissiveIntensity: EM_K }, p));
    EM_VC.onBeforeCompile = vcPbrPatchEm; EM_VC.customProgramCacheKey = function () { return 'vcpbrem'; };
  }
  VC_TOON.userData.cached = true; EM_VC.userData.cached = true;
}
function isLit(mt) { return mt.isMeshStandardMaterial || mt.isMeshLambertMaterial; }
function vcPlain(mt) { return isLit(mt) && !mt.map && !mt.transparent && !mt.userData.anim && (mt.emissiveIntensity === 0 || mt.emissive.r + mt.emissive.g + mt.emissive.b === 0); }
function vcEmis(mt) { return isLit(mt) && !mt.map && !mt.transparent && !mt.userData.anim && !vcPlain(mt); }
function vcPbr(mt) { return [mt.roughness !== undefined ? mt.roughness : 0.82, mt.metalness || 0, mt.userData && mt.userData.paint ? 1 : 0]; }
function vcGeo(list) {
  var parts = list.map(function (p) { var g = p.geo.clone(); g.applyMatrix4(p.m); return { geo: g }; });
  var geo = geoMerge(parts), cnt = geo.attributes.position.count, col = new Float32Array(cnt * 3), pb = new Float32Array(cnt * 3), off = 0;
  list.forEach(function (p, i) {
    var n = parts[i].geo.attributes.position.count, q = p.r || [0.82, 0, 0];
    for (var j = 0; j < n; j++) { var o = (off + j) * 3; col[o] = p.c[0]; col[o + 1] = p.c[1]; col[o + 2] = p.c[2]; pb[o] = q[0]; pb[o + 1] = q[1]; pb[o + 2] = q[2]; }
    off += n;
  });
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setAttribute('pbr', new THREE.BufferAttribute(pb, 3));
  return geo;
}
function vcAcc() { return { vc: [], em: [], glass: [], other: {}, otherMat: {} }; }
function vcClassify(o, invM, acc) {
  var mt = o.material, m = new THREE.Matrix4().multiplyMatrices(invM, o.matrixWorld);
  if (vcPlain(mt)) acc.vc.push({ geo: o.geometry, m: m, c: [mt.color.r, mt.color.g, mt.color.b], r: vcPbr(mt) });
  else if (vcEmis(mt)) { var k = mt.emissiveIntensity / EM_K; acc.em.push({ geo: o.geometry, m: m, c: [mt.emissive.r * k, mt.emissive.g * k, mt.emissive.b * k], r: vcPbr(mt) }); }
  else if (mt.userData && mt.userData.glass) acc.glass.push({ geo: o.geometry, m: m, mat: mt });
  else { var u = mt.uuid; (acc.other[u] = acc.other[u] || []).push({ geo: o.geometry, m: m }); acc.otherMat[u] = mt; }
}
function vcEmit(acc, parent, vm) {
  function plainMerge(list) { return geoMerge(list.map(function (p) { var g = p.geo.clone(); g.applyMatrix4(p.m); return { geo: g }; })); }
  if (acc.vc.length) { var a = new THREE.Mesh(vcGeo(acc.vc), vm); a.castShadow = true; a.receiveShadow = true; parent.add(a); }
  if (acc.em.length) { var e = new THREE.Mesh(vcGeo(acc.em), EM_VC); e.receiveShadow = true; e.userData.skipOutline = true; parent.add(e); }
  if (acc.glass.length) { var gm = new THREE.Mesh(plainMerge(acc.glass), acc.glass[0].mat); parent.add(gm); }
  for (var u in acc.other) { var mt = acc.otherMat[u], om = new THREE.Mesh(plainMerge(acc.other[u]), mt); om.receiveShadow = true; om.castShadow = !!mt.userData.anim; if (!mt.isMeshToonMaterial) om.userData.skipOutline = true; parent.add(om); }
}
/* отрываемая деталь или колесо: склеиваем её содержимое внутри неё самой */
export function vcCollapse(o, vm) {
  if (o.isMesh) { if (!o.children.length && vcPlain(o.material)) { o.geometry = vcGeo([{ geo: o.geometry, m: new THREE.Matrix4(), c: [o.material.color.r, o.material.color.g, o.material.color.b], r: vcPbr(o.material) }]); o.material = vm; } return; }
  o.updateMatrixWorld(true);
  var inv = new THREE.Matrix4().copy(o.matrixWorld).invert(), acc = vcAcc(), list = [];
  o.traverse(function (c) { if (c.isMesh && !c.userData.noOutline) list.push(c); });
  if (list.length < 2) return;
  list.forEach(function (c) { vcClassify(c, inv, acc); c.parent.remove(c); });
  vcEmit(acc, o, vm);
}
export function mergeModelVC(root, keepFn, vm) {
  vcMats(); vm = vm || VC_TOON;
  root.updateMatrixWorld(true);
  var inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), acc = vcAcc(), out = new THREE.Group(), loose = [];
  function relM(o) { return new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld); }
  (function walk(o) {
    var kids = o.children.slice();
    if (o !== root && keepFn && keepFn(o)) {
      if (o.name === 'wheel') kids.forEach(function (c) { if (c.position.y > 0.2 && c.isMesh) { vcClassify(c, inv, acc); o.remove(c); } });
      loose.push([o, relM(o)]); return;
    }
    if (o.isMesh && !Array.isArray(o.material) && !o.userData.noOutline && (!o.material.transparent || (o.material.userData && o.material.userData.glass))) vcClassify(o, inv, acc);
    else if (o.isMesh || o.isSprite) loose.push([o, relM(o)]);
    kids.forEach(function (c) { if (!c.userData.noOutline) walk(c); });
  })(root);
  vcEmit(acc, out, vm);
  loose.forEach(function (L) { var o = L[0]; if (o.parent) o.parent.remove(o); L[1].decompose(o.position, o.quaternion, o.scale); out.add(o); if (keepFn && keepFn(o)) vcCollapse(o, vm); });
  return out;
}
function rcBodyRecolor(g, body, dark) {
  var B = paintMat('#8e1616'), D = mat('#4a0b0b', { metalness: 0.3, roughness: 0.5 });
  g.traverse(function (o) { if (o.isMesh) { if (o.material === B) o.material = body; else if (o.material === D && dark) o.material = dark; } });
  var pk = g.getObjectByName('packet'); if (pk && body !== B) pk.parent.remove(pk);
}
/* машина игрока: отрываемые детали, свои материалы для обгорания */
function rcFinish(g, bodyCol) {
  var bodyM = paintMat(bodyCol);
  rbox(1.5, 0.06, 1.25, 0.03, bodyM, 0, 0.99, -1.48, g, 'hood');
  rbox(1.5, 0.06, 0.75, 0.03, bodyM, 0, 0.99, 1.7, g, 'trunk');
  rbox(0.06, 0.5, 2.0, 0.03, bodyM, -0.9, 0.72, 0.1, g, 'doorL'); rbox(0.06, 0.5, 2.0, 0.03, bodyM, 0.9, 0.72, 0.1, g, 'doorR');
  var wheels = [], parts = {}, glass = [];
  var out = mergeModelVC(g, function (o) { return o.name === 'wheel' || DETACH_SET[o.name]; });
  out.children.slice().forEach(function (o) {
    if (o.name === 'wheel') { o.rotation.order = 'YXZ'; wheels.push(o); }
    else if (DETACH_SET[o.name]) (parts[o.name] = parts[o.name] || []).push({ o: o });
    else if (o.isMesh && o.material && o.material.userData && o.material.userData.glass) glass.push(o);
  });
  addOutline(out, 0.03);
  var mats = [], seen = {};
  out.traverse(function (o) {
    if (!o.isMesh || o.userData.noOutline || !o.material || o.material.transparent || !o.material.color) return;
    var k = o.material.uuid; if (!seen[k]) { var c = o.material.clone(); c.onBeforeCompile = o.material.onBeforeCompile; c.customProgramCacheKey = o.material.customProgramCacheKey; seen[k] = c; mats.push({ m: c, base: c.color.clone() }); }
    o.material = seen[k];
  });
  var root = new THREE.Group(); root.add(out); out.rotation.order = 'YXZ';
  var hl = [], br = [], nf = [], jets = [], i;
  for (i = -1; i <= 1; i += 2) { var h = glow('#fff1c4', 1.5, out, 0.9, null, true); h.position.set(i * 0.52, 0.74, -2.25); hl.push(h); }
  for (i = -1; i <= 1; i += 2) { var b = glow('#ff2a2a', 1.0, out, 0.35, null, true); b.position.set(i * 0.6, 0.8, 2.25); br.push(b); }
  for (i = 0; i < 2; i++) { var f = glow(i ? '#ffd23f' : '#3bb4ff', 1.2 - i * 0.4, out, 0, null, true); f.position.set(0.5, 0.32, 2.5 + i * 0.25); nf.push(f); }
  [[-0.8, -1.3], [0.8, -1.3], [-0.8, 1.3], [0.8, 1.3]].forEach(function (p) { var j = glow('#5cc8ff', 2.2, out, 0, null, true); j.position.set(p[0], -0.1, p[1]); jets.push(j); });
  var cone = new THREE.Mesh(new THREE.PlaneGeometry(6, 13), new THREE.MeshBasicMaterial({ map: cachedTex('hlcone3', hlConeTex), color: LOOK.hlPool, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  cone.rotation.x = -Math.PI / 2; cone.position.set(0, 0.05, -8.6); out.add(cone);
  var shadow = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 5), new THREE.MeshBasicMaterial({ map: cachedTex('carsh', function () { return canvasTex(64, 128, function (c) { var gr = c.createRadialGradient(32, 64, 4, 32, 64, 60); gr.addColorStop(0, 'rgba(0,0,0,0.82)'); gr.addColorStop(0.55, 'rgba(0,0,0,0.6)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); /* 9.5: гуще - машина «впечатана» в асфальт */ c.fillStyle = gr; c.fillRect(0, 0, 64, 128); }); }), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.04; root.add(shadow);
  return { root: root, body: out, wheels: wheels, hl: hl, br: br, nf: nf, jets: jets, cone: cone, shadow: shadow, parts: parts, glass: glass, mats: mats, off: {}, hpShown: 100 };
}
/* пятно света фар на асфальте: узкое у машины, шире и мягче вдаль */
export function hlConeTex() { // 7.16: мягкое пятно фар на асфальте - два овала с плавным спадом, без острых краёв «треугольника»
  return canvasTex(64, 128, function (c) {
    var im = c.createImageData(64, 128), d = im.data;
    for (var y = 0; y < 128; y++) for (var x = 0; x < 64; x++) {
      var t = 1 - y / 127, a = 0;
      for (var s = -1; s <= 1; s += 2) { var ex = (x / 63 - 0.5 - s * 0.16) / (0.18 + 0.2 * t), ey = (t - 0.3) / 0.34; a += Math.exp(-(ex * ex + ey * ey) * 2.2); }
      a *= Math.min(1, t * 6);
      var i = (y * 64 + x) * 4; d[i] = 255; d[i + 1] = 236; d[i + 2] = 205; d[i + 3] = Math.round(255 * Math.min(1, a * 0.55));
    }
    c.putImageData(im, 0, 0);
  });
}
