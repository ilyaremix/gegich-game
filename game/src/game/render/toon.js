// материалы: litMat, paintMat, контур
// Этап 13: перенесено из game.js без изменений логики (tools/modules/split.mjs). Описание системы - docs/modules/.
import * as THREE from 'three';
import * as QL from '../../core/quality.js';
import { PBR } from '../boot/pre.js';
import { MATS, mat } from '../state.js';

export var TOON_GRAD;
export function toon(color, o) {
  o = Object.assign({}, o || {});
  var key = 'm' + color + JSON.stringify(o);
  if (!MATS[key]) { MATS[key] = litMat(Object.assign({ color: color }, o)); MATS[key].userData.cached = true; }
  return MATS[key];
}
/* освещаемый материал: PBR (шероховатость по умолчанию матовая) или Ламберт на «Низко» */
export function litMat(p) {
  p = Object.assign({}, p); delete p.gradientMap;
  if (PBR) { if (p.roughness === undefined) p.roughness = 0.82; if (p.metalness === undefined) p.metalness = 0; return new THREE.MeshStandardMaterial(p); }
  delete p.roughness; delete p.metalness; return new THREE.MeshLambertMaterial(p);
}
/* краска машин: глянец, на Высоко/Ультра - лак (clearcoat) */
export function paintMat(color) { var m = mat(color, { roughness: 0.3, metalness: 0.35 }); m.userData.paint = true; return m; }
var OLM = {};
function outlineMat(th) {
  var k = th.toFixed(3);
  if (OLM[k]) return OLM[k];
  var m = new THREE.MeshBasicMaterial({ color: '#17131f', side: THREE.BackSide });
  m.onBeforeCompile = function (sh) { sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = vec3(position) + normal * ' + k + ';'); };
  m.customProgramCacheKey = function () { return 'outline' + k; };
  m.userData.cached = true;
  return OLM[k] = m;
}
export function addOutline(root, th) {
  if (!QL.Q.p.outline) return root; // этап 2: контуров нет ни на одном пресете
  var list = [];
  root.traverse(function (o) { if (o.isMesh && !o.userData.noOutline && !o.userData.skipOutline && !(o.material && !Array.isArray(o.material) && o.material.transparent) && !(o.material && o.material.isMeshBasicMaterial)) list.push(o); });
  list.forEach(function (o) { var ol = new THREE.Mesh(o.geometry, outlineMat(th)); ol.castShadow = false; ol.receiveShadow = false; ol.userData.noOutline = true; ol.userData.isOutline = true; ol.visible = QL.Q.p.outline; ol.name = ''; o.add(ol); });
  return root;
}

/* исполняемый код (по порядку исходного game.js; зовёт точка сборки) */
export function init() {
/* ================= МУЛЬТЯШНЫЙ ШЕЙДИНГ И КОНТУР ================= */
TOON_GRAD = (function () { var d = new Uint8Array([90, 160, 215, 255]); var t = new THREE.DataTexture(d, 4, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
}
