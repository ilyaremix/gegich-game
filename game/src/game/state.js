// общие объекты: рендер, сцена, камера, материалы, текстуры, помощники геометрии
// Этап 13: перенесено из game.js без изменений логики (tools/modules/split.mjs). Описание системы - docs/modules/.
import * as THREE from 'three';
import * as QL from '../core/quality.js';
import { setupPost, POST, resizePost } from '../render/post.js';
import { noiseTex, applyPhoto, stoneTexture, FAC_U, facadeTexture, groundTexture, isGroundLike } from '../render/ground.js';
import { loadSky, loadHdri } from '../render/hdri.js';
import { NOMIR, MIR } from '../render/mirror.js';
import { TEX, loadTextures } from '../render/textures.js';
import { P as PREF } from '../core/prefs.js';
import { MODELS as PMODELS, pplLoad, PPL } from '../chars/people.js';
import { modelStatusInit } from '../ui/modelstatus.js';
import { LOOK, PBR } from './boot/pre.js';
import { FAC_RACE, FAC_SPB, FMAT } from './world/facades.js';
import { toon } from './render/toon.js';
import { netSessSave } from './net/transport.js';
import { TGA } from './net/lobby.js';
import { BATCH_MATS, RW } from './world/rw.js';
import { applyTreeTex } from './world/props.js';
import { CM } from './vehicles/carmodel.js';
import { RACE } from './core/race.js';
import { personSlotsFill } from './chars/peopleglue.js';

export var renderer, PPL_T0, MENU_HERO, PFX, HDRI, scene, camera, GLOW;
var MOBILE, FOG;

/* ================= 3D: ОБЩЕЕ ================= */
export var LANE = 2.0, ROAD = 3.3, WALK = 4.7, SPAWN_Z = 104, SEG = 7, NSEG = 18, NVAR = 30;
export var GRAV = 32, JUMP_V = 11.5, SUPER_V = 16, DRONE_Y = 4.6, BH = 3.3, RAMP = 3.6, BL = 7.2;
export function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
export function rnd(a, b) { return a + Math.random() * (b - a); }
export function fmt(t) { var m = Math.floor(t / 60), s = Math.floor(t % 60); return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s; }
export function hash(i, s) { var x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); }
/* этап 2.3: фото-текстуры поверхностей (Poly Haven, CC0): Высоко/Ультра - 1024, Средне - 512, Низко - без них */
export var TEX_READY = false;
var TEXSET = { road: ['asphalt', { ts: 0.25, ns: 1.0, rk: 0.8, tint: '#d7dbe3' }], walk: ['slab', { ts: 0.286, ns: 1.3, rk: 1.0, tint: '#ece8e2' }], /* 7.18: плиты 0,7 м - фото Poly Haven granite_tile_04 */
  cobble: ['cobble', { ts: 0.5, ns: 1.2, rk: 0.95, tint: '#e0d6c8' }], grass: ['grass', { ts: 0.33, ns: 0.9, rk: 1.0, tint: '#a9c48e' }],
  conc: ['concrete', { ts: 0.2, ns: 0.8, rk: 0.95, tint: '#e2e2e6' }], paved: ['concrete', { ts: 0.2, ns: 0.8, rk: 0.95, tint: '#cfcfd4' }],
  granite: ['granite', { ts: 0.45, ns: 1.0, rk: 0.95, tint: '#d8ccc4' }], curb: ['granite', { ts: 0.9, ns: 1.0, rk: 0.95, tint: '#d6d2ce' }], path: ['granite', { ts: 1.1, ns: 0.7, rk: 1.0, tint: '#c99a84' }] }; // дорожки садов - красная гранитная крошка
/* 7.18: фото-материалы (камень Пассажа, ливнёвки, люки): карты ставятся, когда загрузились текстуры */
var PHOTO = [];
export function photoReg(m, key, rep) { PHOTO.push([m, key, rep]); if (TEX_READY) applyPhoto(m, TEX[key], rep); }
export function applyTextures() {
  if (!TEX_READY) return;
  PHOTO.forEach(function (p) { applyPhoto(p[0], TEX[p[1]], p[2]); });
  var facs = FMAT.concat(FAC_RACE ? [FAC_RACE] : [], FAC_SPB && PBR ? [FAC_SPB] : []);
  if (TEX.facade && TEX.facade.a && TEX.facade.n) {
    FAC_U.uFD.value = TEX.facade.n;
    if (TEX.peel && TEX.peel.a) FAC_U.uPL.value = TEX.peel.a; // 7.18
    facs.forEach(function (m) { m.map = TEX.facade.a; var c = BATCH_MATS.get(m); if (c) c.map = TEX.facade.a; });
  }
  facs.forEach(function (m) { facadeTexture(m, TEX.plaster); });
  stoneTexture(TEX.plaster, TEX.granite); // этап 7.12: камень знаковых зданий
  applyTreeTex();
  if (!RW.gm) return;
  for (var k in TEXSET) { var m = RW.gm[k], d = TEXSET[k]; if (!m) continue; groundTexture(m, TEX[d[0]], d[1]); var c = BATCH_MATS.get(m); if (c) c.color.copy(m.color); }
}
export function perfMatFix(sc) {
  if (!sc || !PFX.done) return;
  if (!PFX.dInst) { PFX.dInst = new THREE.MeshDepthMaterial(); PFX.dInstC = new THREE.MeshDepthMaterial(); PFX.dBatch = new THREE.MeshDepthMaterial(); PFX.dBatchC = new THREE.MeshDepthMaterial(); PFX.dSkin = new THREE.MeshDepthMaterial(); }
  var box = PFX.box || (PFX.box = new THREE.Box3()), sz = PFX.sz || (PFX.sz = new THREE.Vector3());
  sc.traverse(function (o) {
    if (!o.isMesh || PFX.done.has(o)) return;
    PFX.done.add(o);
    var m = o.material, g = o.geometry;
    if (m && !Array.isArray(m) && m.transparent && m.side === THREE.DoubleSide && PFX.mat.get(m) !== 0 && g && g.attributes && g.attributes.position) {
      var flat = false;
      if (!o.isSkinnedMesh && (g.boundingBox || g.attributes.position.array)) { if (!g.boundingBox) g.computeBoundingBox(); box.copy(g.boundingBox).getSize(sz); var mx = Math.max(sz.x, sz.y, sz.z), mn = Math.min(sz.x, sz.y, sz.z); flat = mx > 0 && mn <= mx * 0.02; }
      if (flat) { if (!m.forceSinglePass && !PFX.mat.has(m)) { m.forceSinglePass = true; PFX.mat.set(m, 1); PFX.n1++; } } // плоское - один проход
      else { if (PFX.mat.get(m) === 1) m.forceSinglePass = false; PFX.mat.set(m, 0); } // материал есть и у объёмного - как было
    }
    if (o.castShadow && o.customDepthMaterial === undefined && m && !Array.isArray(m) && !(m.alphaTest > 0) && !m.alphaMap && !m.displacementMap && !m.alphaToCoverage && !(m.clippingPlanes && m.clippingPlanes.length)) {
      var d = o.isInstancedMesh ? (o.instanceColor ? PFX.dInstC : o.morphTexture ? null : PFX.dInst) : o.isBatchedMesh ? (o._colorsTexture ? PFX.dBatchC : PFX.dBatch) : o.isSkinnedMesh ? (g && g.morphAttributes && g.morphAttributes.position ? null : PFX.dSkin) : null; // с цветом экземпляров - своя программа
      if (d) { o.customDepthMaterial = d; PFX.n2++; }
    }
  });
}
/* 11 (оптимизация): город (всё, что построено до машин и людей) - тысячи объектов, three каждый кадр заново собирал им матрицы
   из положения/поворота/масштаба и перемножал с родителем. Здесь им выключается автообновление матрицы, а раз в кадр (перед отрисовкой)
   сравниваются 10 чисел положения/поворота/масштаба со снимком: сдвинули (мост, небо за камерой, фонарь) - матрица пересчитывается
   в этом же кадре, как раньше. Подвижное (userData.dyn) и кости не трогаем. */
var SFZ = { list: [], snap: null };
export function spotSync(R) {
  var M = R.G, sp = M && M.spot, A = M && M.spotA; if (!sp || !A) return;
  var vis = true, o = A[0]; for (; o; o = o.parent) { if (!o.visible) { vis = false; break; } if (!o.parent) break; }
  if (!vis || o !== R.scene) { sp.intensity = 0; return; } // машина скрыта - яркость 0 (свет не выключаем)
  A[0].updateWorldMatrix(true, false); A[1].updateWorldMatrix(true, false);
  sp.position.setFromMatrixPosition(A[0].matrixWorld); sp.target.position.setFromMatrixPosition(A[1].matrixWorld); sp.target.updateMatrixWorld();
}
/* 11 (оптимизация): у пачек (BatchedMesh: дома, знаковые места, поток машин, детали фасадов) геометрия после сборки не меняется -
   после загрузки в видеокарту массивы вершин в памяти JS не нужны (~40 МБ). Только телефон (Telegram на iPhone выгружает тяжёлую
   страницу). Потерю контекста WebGL страница с освобождёнными массивами пережить не может - тогда перезагрузка (онлайн вернёт в комнату, 6.4). */
export function freeOnUpload(sc) {
  var drop = function () { this.array = null; }, n = 0;
  sc.traverse(function (o) {
    if (!o.isBatchedMesh || !o.geometry) return;
    var GI = o._geometryInfo || [], bb = new THREE.Box3(), bs = new THREE.Sphere(); // рамки частей пачки three считает лениво по вершинам - считаем сейчас, пока вершины есть
    for (var i = 0; i < GI.length; i++) if (GI[i] && GI[i].active !== false && GI[i].count > 0) { o.getBoundingBoxAt(i, bb); o.getBoundingSphereAt(i, bs); }
    var g = o.geometry; for (var k in g.attributes) { g.attributes[k].onUpload(drop); n++; } // индекс не трогаем: BatchedMesh читает его тип каждый кадр
  });
  if (n && !RW.ctxReload) { RW.ctxReload = true; renderer.domElement.addEventListener('webglcontextrestored', function () { try { if (RACE.active && !RACE.solo) netSessSave(); } catch (e) { /* */ } location.reload(); }); }
}
export function staticFreeze(sc) {
  var L = [];
  (function walk(o, dyn) {
    for (var i = 0; i < o.children.length; i++) { var c = o.children[i], d = dyn || !!(c.userData && c.userData.dyn) || c.isBone || c.isCamera || c.isLight;
      if (!d && c.matrixAutoUpdate) L.push(c);
      walk(c, d); }
  })(sc, false);
  var S = new Float32Array(L.length * 10);
  for (var k = 0; k < L.length; k++) { var o = L[k]; o.updateMatrix(); o.matrixAutoUpdate = false; sfzPut(S, k * 10, o); }
  SFZ.list = L; SFZ.snap = S;
}
function sfzPut(S, j, o) { var p = o.position, q = o.quaternion, z = o.scale; S[j] = p.x; S[j + 1] = p.y; S[j + 2] = p.z; S[j + 3] = q.x; S[j + 4] = q.y; S[j + 5] = q.z; S[j + 6] = q.w; S[j + 7] = z.x; S[j + 8] = z.y; S[j + 9] = z.z; }
export function staticCheck() {
  var L = SFZ.list, S = SFZ.snap, f = Math.fround;
  for (var k = 0, j = 0; k < L.length; k++, j += 10) {
    var o = L[k], p = o.position, q = o.quaternion, z = o.scale;
    if (S[j] !== f(p.x) || S[j + 1] !== f(p.y) || S[j + 2] !== f(p.z) || S[j + 3] !== f(q.x) || S[j + 4] !== f(q.y) || S[j + 5] !== f(q.z) || S[j + 6] !== f(q.w) || S[j + 7] !== f(z.x) || S[j + 8] !== f(z.y) || S[j + 9] !== f(z.z)) { o.updateMatrix(); sfzPut(S, j, o); }
  }
}
/* 7.18: планарные отражения - перед основным проходом (post.js POST.pre); раз в 3 с метим землю, тени-пятна, полосы бликов и дождь слоем NOMIR */
function mirrorTag(sc) {
  // в зеркальный проход - только крупное: дома и потоки машин (пачки), кузова, небо, неон, дымка фонарей, дальние кварталы, стена Пассажа;
  // земля и всё мелкое (детали патрульных, мигалки, колёса, фонари, деревья, знаки, люди) - в слое NOMIR: в лужах не разглядеть, а вызовов - десятки
  sc.traverse(function (o) {
    if (!o.isMesh && !o.isLine && !o.isPoints && !o.isSprite) return;
    if (o.isSprite && o.layers.mask === 2) return; // одиночные ореолы слоя 1 - их рисует GlowBatch, зеркальная камера слой 1 не видит
    var m = o.material, keep = !o.userData.nomir && !isGroundLike(m) && !(CM && m === CM.sh) && !(m && m.uniforms && m.uniforms.uMask) && RACE.rain !== o
      && (o.isBatchedMesh || o.isPoints || (m && m.isShaderMaterial) || (m && m.isMeshPhysicalMaterial && !o.isInstancedMesh) || /^passage-(wall|orn)$/.test(o.name));
    if (!keep) o.layers.set(NOMIR);
  });
}
export var DAY = { on: false, glow: 1 }; // 9.5: днём ореолы фар и мигалок слабее, пятно фар на асфальте не видно
export var cam = { x: 0, y: 3.9, shake: 0 };
export function resize() {
  var w = window.innerWidth, h = window.innerHeight;
  if (POST.composer) resizePost(w, h); else renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.userData.baseFov = w / h < 1 ? 80 : 62; camera.updateProjectionMatrix();
}

export var MATS = {};
export function mat(color, o) {
  return toon(color, o);
}
export function emis(color, k) { return mat(color, { emissive: color, emissiveIntensity: k || 1.2 }); }
export function canvasTex(w, h, draw) {
  var c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  var t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = THREE.Texture.DEFAULT_ANISOTROPY; return t;
}
var TEXCACHE = {};
export function cachedTex(key, fn) { if (!TEXCACHE[key]) TEXCACHE[key] = fn(); return TEXCACHE[key]; }
export function textTex(lines, bg, fg, w, h, font) {
  var key = JSON.stringify([lines, bg, fg, w, h, font]); if (TEXCACHE[key]) return TEXCACHE[key];
  return TEXCACHE[key] = canvasTex(w || 256, h || 128, function (c, W, H) {
    if (bg) { c.fillStyle = bg; c.fillRect(0, 0, W, H); }
    c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle';
    for (var i = 0; i < lines.length; i++) { c.font = (i === 0 ? '800 ' : '700 ') + (font || 44) / (i ? 1.6 : 1) + 'px Unbounded, Inter, sans-serif'; c.fillText(lines[i], W / 2, H / 2 + (i - (lines.length - 1) / 2) * (font || 44) * 0.95); }
  });
}

/* --- скруглённая геометрия --- */
var GC = {};
export function RBox(w, h, d, r, s) {
  s = s || 3; r = Math.max(0.002, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001));
  var key = 'rb' + [w, h, d, r, s].join('_'); if (GC[key]) return GC[key];
  var n = 2 * s + 1, geo = new THREE.BoxGeometry(1, 1, 1, n, n, n);
  var pos = geo.attributes.position, nor = geo.attributes.normal, hs = [w / 2, h / 2, d / 2], v = [0, 0, 0], p = [0, 0, 0], dl = [0, 0, 0];
  for (var i = 0; i < pos.count; i++) {
    v[0] = pos.getX(i); v[1] = pos.getY(i); v[2] = pos.getZ(i);
    var len = 0;
    for (var a = 0; a < 3; a++) {
      var j = Math.round((v[a] + 0.5) * n), H = hs[a];
      var c = j <= s ? -H + r * j / s : H - r + r * (j - s - 1) / s;
      var inner = clamp(c, -(H - r), H - r); p[a] = inner; dl[a] = c - inner; len += dl[a] * dl[a];
    }
    len = Math.sqrt(len);
    if (len > 1e-6) { for (a = 0; a < 3; a++) p[a] += dl[a] / len * r; nor.setXYZ(i, dl[0] / len, dl[1] / len, dl[2] / len); }
    pos.setXYZ(i, p[0], p[1], p[2]);
  }
  pos.needsUpdate = true; nor.needsUpdate = true; geo.computeBoundingSphere(); geo.computeBoundingBox();
  geo.userData.shared = true; return GC[key] = geo;
}
export function CapG(r, l) { var k = 'cap' + r + '_' + l; if (!GC[k]) { GC[k] = new THREE.CapsuleGeometry(r, l, 8, 16); GC[k].userData.shared = true; } return GC[k]; }
export function SphG(r, w, h, ts, tl) { var k = 'sph' + [r, w, h, ts, tl].join('_'); if (!GC[k]) { GC[k] = new THREE.SphereGeometry(r, w || 24, h || 16, 0, Math.PI * 2, ts || 0, tl || Math.PI); GC[k].userData.shared = true; } return GC[k]; }
export function CylG(rt, rb, h, s) { var k = 'cyl' + [rt, rb, h, s].join('_'); if (!GC[k]) { GC[k] = new THREE.CylinderGeometry(rt, rb, h, s || 20); GC[k].userData.shared = true; } return GC[k]; }
export function TorG(R, t, a) { var k = 'tor' + [R, t, a].join('_'); if (!GC[k]) { GC[k] = new THREE.TorusGeometry(R, t, 12, 32, a || Math.PI * 2); GC[k].userData.shared = true; } return GC[k]; }
export function ConeG(r, h) { var k = 'cone' + r + '_' + h; if (!GC[k]) { GC[k] = new THREE.ConeGeometry(r, h, 20); GC[k].userData.shared = true; } return GC[k]; }
export function mesh(geo, m, x, y, z, parent, name) { var o = new THREE.Mesh(geo, m); o.position.set(x || 0, y || 0, z || 0); o.castShadow = true; o.receiveShadow = true; if (name) o.name = name; if (parent) parent.add(o); return o; }
export function rbox(w, h, d, r, m, x, y, z, parent, name) { return mesh(RBox(w, h, d, r), m, x, y, z, parent, name); }
export function grp(parent, x, y, z, name) { var g = new THREE.Group(); g.position.set(x || 0, y || 0, z || 0); if (name) g.name = name; if (parent) parent.add(g); return g; }
export var GLOWM = {};
export function glow(color, size, parent, op, name, own) {
  var key = color + '_' + (op || 0.8), m;
  if (own) m = new THREE.SpriteMaterial({ map: GLOW, color: color, transparent: true, opacity: op || 0.8, blending: THREE.AdditiveBlending, depthWrite: false });
  else { if (!GLOWM[key]) { GLOWM[key] = new THREE.SpriteMaterial({ map: GLOW, color: color, transparent: true, opacity: op || 0.8, blending: THREE.AdditiveBlending, depthWrite: false }); GLOWM[key].userData.cached = true; } m = GLOWM[key]; }
  var s = new THREE.Sprite(m); s.scale.set(size, size, 1); if (name) s.name = name; if (parent) parent.add(s); return s;
}
export function shadowsOn(g) { g.traverse(function (o) { if (o.isMesh && !(o.material && o.material.transparent)) { o.castShadow = true; } }); return g; }
export function hap(k) { if (!PREF.vibro) return; try { if (TGA && TGA.HapticFeedback) TGA.HapticFeedback.impactOccurred(k || 'light'); else if (navigator.vibrate) navigator.vibrate(k === 'heavy' ? 40 : 18); } catch (e) {} }
export var $ = function (id) { return document.getElementById(id); };
export function pick(a) { return a[Math.floor(Math.random() * a.length)]; }

/* исполняемый код (по порядку исходного game.js; зовёт точка сборки) */
export function init() {
MOBILE = Math.min(window.innerWidth, window.innerHeight) < 600;

renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('gl'), antialias: QL.Q.p.aa, powerPreference: 'high-performance', stencil: false });
/* этап 4: персонажи Quaternius - грузятся параллельно с городом; не загрузились - остаются старые фигурки */
PPL_T0 = performance.now(); MENU_HERO = null; modelStatusInit(PMODELS); pplLoad(renderer, QL.Q.id, PBR, QL.Q.p.skin).then(function () { if (PPL.ready) personSlotsFill(); }); // 9.2: модели людей .glb + индикатор загрузки
renderer.setPixelRatio(QL.baseDpr());
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
setupPost(renderer, QL.Q.p);
THREE.Texture.DEFAULT_ANISOTROPY = renderer.capabilities.getMaxAnisotropy(); // 9.6: все текстуры - максимальная анизотропия видеокарты
if (PBR) noiseTex(renderer.capabilities.getMaxAnisotropy());
/* 11 (оптимизация): материалы, из-за которых three каждый кадр заново подбирал шейдер (getParameters + ключ программы ~3-4 КБ мусора
   на вызов, ~40 вызовов в кадр). 1) прозрачные двусторонние плоские (пятна, колея, отметки): three рисует их двумя проходами - задняя
   сторона, потом передняя, и каждый раз помечает материал изменённым. У плоской фигуры передняя и задняя стороны не перекрываются -
   один проход даёт ту же картинку и на вызов отрисовки меньше. 2) тени: у всех теней один общий материал глубины, а объекты разного
   вида (экземпляры, пачки, скелетные) переключают ему программу туда-обратно - даём каждому виду свой (те же программы, что и были). */
PFX = { done: typeof WeakSet !== 'undefined' ? new WeakSet() : null, mat: typeof WeakMap !== 'undefined' ? new WeakMap() : null, dInst: null, dBatch: null, dSkin: null, t: -9, n1: 0, n2: 0 };
POST.pre = function (sc, cam) {
  if (!RW.mirror || sc !== RACE.scene || QL.Q.p.post < 2) { MIR.on.value = 0; return; } // пресет понизился - без отражений
  var t = performance.now(); if (t - RW.mirT > 3000) { RW.mirT = t; mirrorTag(sc); }
  // бюджет вызовов: кадры тяжёлые (погоня на 4-5 звёздах - много машин) больше секунды - отражения плавно гаснут, лёгкие две секунды - возвращаются
  var heavy = (RW.mirLast || 0) - (MIR.k.value > 0.02 ? RW.mirror.calls : 0) > 220; // 14: было 230, но в счёт входили лишние проходы теней N8AO (~8-14 вызовов) - порог тот же по смыслу
  var dt = Math.min(0.25, (t - (RW.mirT0 || t)) / 1000); RW.mirT0 = t;
  RW.mirH = Math.max(-2, Math.min(1, (RW.mirH || 0) + (heavy ? dt : -dt))); // секунды: тяжело 1 с - гасим, легко 2 с - включаем
  MIR.k.value = Math.max(0, Math.min(1, MIR.k.value + (RW.mirH >= 1 ? -dt * 2 : (RW.mirH <= -2 ? dt * 1.5 : 0))));
  if (MIR.k.value < 0.02) { MIR.on.value = 0; return; }
  RW.mirror.update(sc, cam);
};
HDRI = { night: null, dawn: null, overcast_city: null, gold_city: null, sky: null, skyGold: null, pend: 0, t0: performance.now() };
// 11: на телефоне пасмурное небо и HDRI ночи/пасмурного города не грузим (в игре всегда золотой час; это ~40 МБ памяти и секунды разбора),
// а небо золотого часа - 2048x1024 вместо 4096x2048 (куб фона 1024 вместо 2048: ~130 МБ видеопамяти меньше)
if (QL.Q.desktop) loadSky('overcast').then(function (t) { HDRI.sky = t; }); // 9.5: небо пасмурного дня
loadSky('gold', QL.Q.desktop ? 0 : 2048).then(function (t) { HDRI.skyGold = t; }); // 9.7: ясное небо золотого часа (как в трейлерах GTA 6)
if (PBR) (QL.Q.desktop ? ['gold_city', 'overcast_city', 'night', 'dawn'] : ['gold_city', 'dawn']).forEach(function (k) { HDRI.pend++; loadHdri(renderer, k).then(function (t) { HDRI[k] = t; HDRI.pend--; if (k === 'dawn' && t && scene.environment && !HDRI.menu) { HDRI.menu = 1; scene.environment = t; scene.environmentIntensity = LOOK.hdriMenu; } }); });
if (!PBR) loadTextures(renderer, '512', ['twig', 'bark'], function () { applyTreeTex(); }); // этап 9: листва и кора нужны и на Низко
if (PBR) loadTextures(renderer, QL.Q.p.post >= 2 ? '1k' : '512', ['asphalt', 'cobble', 'grass', 'concrete', 'granite', 'plaster', 'facade', 'bark', 'twig', 'slab', 'sandst', 'peel', 'grate', 'manhole'], function () { TEX_READY = true; applyTextures(); });
renderer.shadowMap.enabled = QL.Q.p.shadows; renderer.shadowMap.type = THREE.PCFShadowMap;
scene = new THREE.Scene();
FOG = new THREE.Color('#8f6c88');
scene.fog = new THREE.Fog(FOG, 32, 100);
camera = new THREE.PerspectiveCamera(62, 16 / 9, 0.1, 500);
window.addEventListener('resize', resize);
GLOW = canvasTex(128, 128, function (c) { var g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(255,255,255,0.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); });
}
export function set_MENU_HERO(v) { return MENU_HERO = v; }
