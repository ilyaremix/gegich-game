// небо и время суток
// Этап 13: перенесено из game.js без изменений логики (tools/modules/split.mjs). Описание системы - docs/modules/.
import * as THREE from 'three';
import { HEMI, LIGHT } from '../../legacy/game.js';
import { LOOK } from '../boot/pre.js';
import { GLOWM, clamp, emis, renderer, scene } from '../state.js';
import { FMAT, SIGNM } from '../world/facades.js';
import { CITY } from '../oldmodes/runnercity.js';

var TODC, TC;

/* ================= НЕБО И СМЕНА ВРЕМЕНИ СУТОК ================= */
var SKY = null;
var TOD = [
  { name: 'ДЕНЬ', top: '#2f6fd0', mid: '#8ec5ff', bot: '#dbe6f2', fog: '#c9d8e8', hs: '#dfe8ff', hg: '#6a5e58', hi: 0.5, sun: '#fff1dc', si: 1.35, win: 0.05, lamp: 0.0, rain: 0, exp: 0.82, cloud: '#ffffff', sunPos: [60, 110, -200], body: '#fff6d8' },
  { name: 'ЗАКАТ', top: '#2a2b5e', mid: '#e0735a', bot: '#ffb07a', fog: '#d9997f', hs: '#ffd2b0', hg: '#6a4a48', hi: 0.5, sun: '#ff9a5a', si: 1.3, win: 0.45, lamp: 0.45, rain: 0, exp: 0.95, cloud: '#ffb48f', sunPos: [-80, 22, -210], body: '#ffb36b' },
  { name: 'НОЧЬ', top: '#0d1029', mid: '#35305e', bot: '#8a6a86', fog: '#8a6a86', hs: '#a9b4ff', hg: '#5a4048', hi: 0.45, sun: '#ffd0a0', si: 0.95, win: 0.95, lamp: 1.0, rain: 1, exp: 0.95, cloud: '#7d6a9a', sunPos: [70, 72, -220], body: '#ffe2a0' },
  { name: 'БЕЛЫЕ НОЧИ', top: '#4a5a9a', mid: '#c9a7d8', bot: '#f2d4e0', fog: '#e2c6d6', hs: '#e6e2ff', hg: '#7a6a78', hi: 0.5, sun: '#ffe0f0', si: 1.15, win: 0.35, lamp: 0.35, rain: 0, exp: 0.92, cloud: '#f5d9ea', sunPos: [90, 30, -210], body: '#ffe7f0' }
];
export function buildSky() {
  var m = new THREE.ShaderMaterial({
    uniforms: { top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, bot: { value: new THREE.Color() } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 mid; uniform vec3 bot; varying vec3 vP; void main(){ float h = vP.y; vec3 c = h > 0.08 ? mix(mid, top, smoothstep(0.08, 0.55, h)) : mix(bot, mid, smoothstep(-0.02, 0.08, h)); gl_FragColor = vec4(c, 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',
    side: THREE.BackSide, depthWrite: false, fog: false
  });
  SKY = new THREE.Mesh(new THREE.SphereGeometry(420, 32, 16), m); SKY.renderOrder = -10; scene.add(SKY);
  scene.background = null;
}
var TODSTATE = { idx: -1 };
function lerpC(out, a, b, t) { return out.copy(a).lerp(b, t); }
export function applyTOD(phase) {
  var n = TOD.length, f = ((phase % 1) + 1) % 1 * n, i = Math.floor(f), t = f - i;
  var hold = 0.55; t = clamp((t - hold) / (1 - hold), 0, 1); t = t * t * (3 - 2 * t);
  var A = TODC[i], B = TODC[(i + 1) % n];
  var u = SKY.material.uniforms;
  lerpC(u.top.value, A.top, B.top, t); lerpC(u.mid.value, A.mid, B.mid, t); lerpC(u.bot.value, A.bot, B.bot, t);
  lerpC(scene.fog.color, A.fog, B.fog, t);
  if (HEMI) { lerpC(HEMI.color, A.hs, B.hs, t); lerpC(HEMI.groundColor, A.hg, B.hg, t); HEMI.intensity = (A.hi + (B.hi - A.hi) * t) * LOOK.menuK; }
  if (LIGHT) { lerpC(LIGHT.color, A.sun, B.sun, t); LIGHT.intensity = (A.si + (B.si - A.si) * t) * LOOK.menuK; }
  var win = A.win + (B.win - A.win) * t, lamp = A.lamp + (B.lamp - A.lamp) * t, rain = A.rain + (B.rain - A.rain) * t;
  for (var k = 0; k < FMAT.length; k++) FMAT[k].emissiveIntensity = win;
  if (GLOWM['#ffd27a_0.32']) GLOWM['#ffd27a_0.32'].opacity = 0.32 * lamp;
  var bulb = emis('#fff1c4', 3); bulb.emissiveIntensity = 0.3 + 2.7 * lamp;
  for (var sg = 0; sg < SIGNM.length; sg++) SIGNM[sg].color.setScalar(0.55 + 0.45 * Math.max(lamp, 0.3));
  CITY.rain.material.opacity = 0.35 * rain; CITY.rain.visible = rain > 0.02;
  renderer.toneMappingExposure = A.exp + (B.exp - A.exp) * t;
  lerpC(TC, A.cloud, B.cloud, t); for (var c = 0; c < CITY.clouds.length; c++) CITY.clouds[c].material.color.copy(TC);
  var sp = [A.sunPos[0] + (B.sunPos[0] - A.sunPos[0]) * t, A.sunPos[1] + (B.sunPos[1] - A.sunPos[1]) * t, A.sunPos[2] + (B.sunPos[2] - A.sunPos[2]) * t];
  CITY.moon.position.set(sp[0], sp[1], sp[2]); CITY.moonG.position.set(sp[0], sp[1], sp[2] - 1);
  lerpC(CITY.moon.material.color, A.body, B.body, t); lerpC(CITY.moonG.material.color, A.body, B.body, t);
  CITY.skyline.material.color.copy(scene.fog.color).multiplyScalar(0.75).lerp(new THREE.Color('#ffffff'), 0.25);
  return { name: (t < 0.5 ? A : B).name, rain: rain };
}

/* исполняемый код (по порядку исходного game.js; зовёт точка сборки) */
export function init() {
TODC = TOD.map(function (k) { var o = {}; for (var p in k) o[p] = (typeof k[p] === 'string' && k[p][0] === '#') ? new THREE.Color(k[p]) : k[p]; return o; });
TC = new THREE.Color();
}
