// фасады: палитра, материалы фасадов
// Этап 13: перенесено из game.js без изменений логики (tools/modules/split.mjs). Описание системы - docs/modules/.
import * as THREE from 'three';
import { facadePatch } from '../../render/ground.js';
import { litMat } from '../../legacy/game.js';
import { PBR } from '../boot/pre.js';
import { cachedTex, canvasTex, hash } from '../state.js';
import { rwHash } from './rw.js';

var SPB_COLS;

/* ================= ГОРОД (все кварталы собираются заранее) ================= */
export var FACADES = ['#e8c26a', '#d9a6a0', '#a9c2d4', '#c9d6b0', '#e6d3b3', '#b9a7c9', '#e0b48a', '#9fb8a8'];
export var FAC_RACE = null, ROOF_M = [], FAC_SPB = null, ROOF_SPB = null; // SPB: дома Петербурга кусками, цвет - в вершинах
export function facCol(a, b) { return SPB_COLS[Math.floor(rwHash(a * 3 + 1, b * 7 + 2) * SPB_COLS.length)]; }
export var SIGNS = [['ПЫШКИ', '#ff4f8b'], ['ШАВЕРМА', '#ffd23f'], ['24 ЧАСА', '#3bd1ff'], ['ПРОДУКТЫ', '#7CFF4F'], ['КОФЕ', '#ff9a3c'], ['АПТЕКА', '#38f28b'], ['ПАКЕТЫ', '#ffd23f'], ['ЧЕБУРЕЧНАЯ', '#ff6a3d']];
export var FMAT = [], SIGNM = [];
var FAC_PLACE = null; // 1x1 штукатурка до загрузки атласа фасадов
export function makeFacadeMat(col, seed) {
  if (PBR) {
    if (!FAC_PLACE) { FAC_PLACE = new THREE.DataTexture(new Uint8Array([226, 224, 218, 255]), 1, 1); FAC_PLACE.colorSpace = THREE.SRGBColorSpace; FAC_PLACE.needsUpdate = true; }
    var mp = litMat({ map: FAC_PLACE, color: col, emissive: '#ffffff', emissiveIntensity: 0.85, roughness: 0.86 }); mp.userData.cached = true; mp.userData.fac = true;
    return facadePatch(mp);
  }
  // PBR: все окна в текстуре - тёмное стекло, какие горят и каким цветом - решает шейдер (facadePatch).
  // Этап 2.2: петербургская штукатурка - междуэтажные карнизы, пилястры, наличники с замковым камнем, подоконники.
  var map = canvasTex(256, 256, function (c, W, H) {
    c.fillStyle = col; c.fillRect(0, 0, W, H);
    var gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, 'rgba(255,255,255,0.06)'); gr.addColorStop(1, 'rgba(0,0,0,0.08)'); c.fillStyle = gr; c.fillRect(0, 0, W, H);
    var rs = seed * 977 + 13; function rnd() { rs = (rs * 16807) % 2147483647; return rs / 2147483647; }
    for (var q = 0; q < 900; q++) { c.fillStyle = rnd() < 0.5 ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.05)'; c.fillRect(rnd() * W, rnd() * H, 1 + rnd() * 3, 1 + rnd() * 2); }
    for (var w0 = 0; w0 < 4; w0++) { var px0 = 14 + w0 * 62 - 10; c.fillStyle = 'rgba(255,255,255,0.13)'; c.fillRect(px0, 0, 6, H); c.fillStyle = 'rgba(0,0,0,0.12)'; c.fillRect(px0 + 6, 0, 1, H); }
    for (var y = 0; y < H; y += 64) { c.fillStyle = 'rgba(255,255,255,0.2)'; c.fillRect(0, y + 55, W, 4); c.fillStyle = 'rgba(0,0,0,0.16)'; c.fillRect(0, y + 59, W, 3); }
    for (var f = 0; f < 4; f++) for (var w = 0; w < 4; w++) {
      var x = 14 + w * 62, y2 = 10 + f * 64;
      c.fillStyle = 'rgba(0,0,0,0.12)'; c.beginPath(); c.moveTo(x - 7, y2 + 4); c.arc(x + 16, y2 + 4, 23, Math.PI, 0); c.lineTo(x + 39, y2 + 48); c.lineTo(x - 7, y2 + 48); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.45)'; c.beginPath(); c.moveTo(x - 5, y2 + 4); c.arc(x + 16, y2 + 4, 21, Math.PI, 0); c.lineTo(x + 37, y2 + 48); c.lineTo(x - 5, y2 + 48); c.fill();
      var lit = !PBR && hash(seed * 31 + f, w) > 0.58;
      c.fillStyle = lit ? '#ffd98a' : (PBR ? '#232a40' : '#2a3150'); c.beginPath(); c.moveTo(x, y2 + 6); c.arc(x + 16, y2 + 6, 16, Math.PI, 0); c.lineTo(x + 32, y2 + 44); c.lineTo(x, y2 + 44); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.5)'; c.fillRect(x + 15, y2 - 8, 2, 52); c.fillRect(x, y2 + 20, 32, 2);
      c.fillStyle = 'rgba(255,255,255,0.6)'; c.beginPath(); c.moveTo(x + 12, y2 - 18); c.lineTo(x + 20, y2 - 18); c.lineTo(x + 19, y2 - 10); c.lineTo(x + 13, y2 - 10); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.55)'; c.fillRect(x - 8, y2 + 45, 48, 3);
      c.fillStyle = 'rgba(0,0,0,0.2)'; c.fillRect(x - 6, y2 + 48, 44, 4);
    }
  });
  var em = PBR ? cachedTex('winmask', function () { return winMaskTex(true); }) : canvasTex(256, 256, function (c, W, H) {
    c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
    for (var f = 0; f < 4; f++) for (var w = 0; w < 4; w++) if (hash(seed * 31 + f, w) > 0.58) { var x = 14 + w * 62, y2 = 10 + f * 64; c.fillStyle = '#ffcf7a'; c.beginPath(); c.moveTo(x, y2 + 6); c.arc(x + 16, y2 + 6, 16, Math.PI, 0); c.lineTo(x + 32, y2 + 44); c.lineTo(x, y2 + 44); c.fill(); }
  });
  map.wrapS = map.wrapT = em.wrapS = em.wrapT = THREE.RepeatWrapping;
  map.repeat.set(0.25, 0.25); em.repeat.set(0.25, 0.25); // UV фасада - в пролётах и этажах, старый рисунок - 4x4 окна на повтор
  var m = litMat({ map: map, emissiveMap: em, emissive: PBR ? '#ffffff' : '#ffcf7a', emissiveIntensity: 0.85, roughness: 0.86 }); m.userData.cached = true;
  if (PBR) facadePatch(m);
  return m;
}
/* маска всех окон фасада (белым по чёрному) - общая для всех цветов домов */
function winMaskTex() {
  return canvasTex(256, 256, function (c, W, H) {
    c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.fillStyle = '#fff';
    for (var f = 0; f < 4; f++) for (var w = 0; w < 4; w++) { var x = 14 + w * 62, y2 = 10 + f * 64; c.beginPath(); c.moveTo(x, y2 + 6); c.arc(x + 16, y2 + 6, 16, Math.PI, 0); c.lineTo(x + 32, y2 + 44); c.lineTo(x, y2 + 44); c.fill(); }
    c.fillStyle = '#000'; for (f = 0; f < 4; f++) for (w = 0; w < 4; w++) { x = 14 + w * 62; y2 = 10 + f * 64; c.fillRect(x + 15, y2 - 8, 2, 52); c.fillRect(x, y2 + 20, 32, 2); }
  });
}
export function facadeGeo(w, h, d) {
  // этап 2.4: UV в пролётах (~3,3 м) и этажах (~3,6 м), целое число на грань - окна не режутся на углах
  var geo = new THREE.BoxGeometry(w, h, d), uv = geo.attributes.uv;
  var dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (var f = 0; f < 6; f++) for (var v = 0; v < 4; v++) { var i = f * 4 + v; uv.setXY(i, uv.getX(i) * Math.max(1, Math.round(dims[f][0] / 3.3)), uv.getY(i) * Math.max(1, Math.round(dims[f][1] / 3.6))); }
  return geo;
}

/* исполняемый код (по порядку исходного game.js; зовёт точка сборки) */
export function init() {
/* этап 2.4: петербургская палитра фасадов - охра, жёлтый, терракота, розовый, фисташковый, голубой, крем, серый */
SPB_COLS = ['#d8b25a', '#e6cc88', '#c77d62', '#d9a29c', '#a9bf98', '#9fb5c9', '#e4d6b4', '#b6b2a8', '#dfa57e', '#9cc4b2', '#c9b98f', '#e8bfa0'].map(function (c) { return new THREE.Color(c); });
}
export function set_FAC_RACE(v) { return FAC_RACE = v; }
export function set_ROOF_M(v) { return ROOF_M = v; }
export function set_FAC_SPB(v) { return FAC_SPB = v; }
export function set_ROOF_SPB(v) { return ROOF_SPB = v; }
