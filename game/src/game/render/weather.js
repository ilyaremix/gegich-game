// погода, небо в куб, дождь, солнце
// Этап 13: перенесено из game.js без изменений логики (tools/modules/split.mjs). Описание системы - docs/modules/.
import * as THREE from 'three';
import * as QL from '../../core/quality.js';
import { sunLook, gradeLook, POST } from '../../render/post.js';
import { GU, STONE_FL } from '../../render/ground.js';
import { SKY_SUN } from '../../render/hdri.js';
import { MIR, NOMIR } from '../../render/mirror.js';
import { SKIN } from '../../chars/skin.js';
import { VSPEC } from '../../legacy/game.js';
import { LOOK, PBR, sunDirSet } from '../boot/pre.js';
import { DAY, HDRI, renderer } from '../state.js';

/* ---------- этап 5.3: машина Гегича в гонке ----------
   Соло: машина из гаража (прокачка - в spec0, роль - в perk). Онлайн: стоковая Жига (прокачка не решает), но с внешним
   видом игрока; вид уходит в сеть полем lk сообщения rs (старая версия его не читает и видит обычную Жигу). */
export function carWrecked(id) { var n = (VSPEC[id] || VSPEC.zhiga).n, g = { uazC: 'Й', merc: 'Й', paz: 'Й', sport: 'Й', kamaz: 'Й', taxi: 'О' }[id]; return id && id !== 'zhiga' ? n + (g === 'Й' ? ' РАЗБИТ' : (g === 'О' ? ' РАЗБИТО' : ' РАЗБИТА')) : 'ЖИГА РАЗБИТА'; }
/* ---------- этап 5.4: погода - ночь, белые ночи, дождь (по зерну гонки: у всех в комнате одинаково) ----------
   Белые ночи: небо светлое (сиреневое с персиковым низом), туман светлее и дальше, меньше окон горит.
   Дождь: косые струи вокруг камеры (одна линия на каплю, движение - в шейдере), туман ближе, отражения огней ярче;
   в одиночной игре на мокром асфальте шины держат на 10% хуже. */
export var SKYL = { // этап 7.3: дальние кварталы (окна, дымка), неон, дымка у фонарей - по погоде
  day: { winK: 0.0, haze: 0.85, neon: 0.12, lampHaze: 0.0, flood: 0.0 },
  night: { winK: 0.75, haze: 0.42, neon: 1.7, lampHaze: 0.13, flood: 0.55 },
  white: { winK: 0.28, haze: 0.58, neon: 0.9, lampHaze: 0.03, flood: 0.12 },
  rain: { winK: 0.7, haze: 0.6, neon: 1.9, lampHaze: 0.22, flood: 0.6 },
};
var WEATHER = {
  // 9.5: пасмурный день (как GTA 5 с модом Network Graphics) - теперь основная погода: небо-панорама облаков, рассеянный свет неба,
  // солнце сквозь облака (мягкие тени), сухой матовый асфальт, фонари и вывески выключены, светлая холодная дымка
  /* 9.7: золотой час как в трейлерах GTA 6 - низкое тёплое солнце (18°, с запада-юго-запада), ясное небо, длинные тени, тёплая дымка к солнцу и лучи */
  gold: { day: 1, gold: 1, fog: '#a9bfd6', near: 90, far: 1200, exp: 1.08, hemiC: ['#8fb2e0', '#5e4a38', 0.32], sunC: ['#ffcf98', 4.2], envK: 0.32, lit: 0.03, streak: 0, dry: 1, say: '',
    sunDir: [-0.91, 0.317, 0.27], haze: ['#ffbf80', 0.0007], rays: ['#ffcd92', 0.85], grade: [1, 0.12, 0.12] },
  day: { day: 1, fog: '#c8d0d8', near: 40, far: 900, exp: 1.05, hemiC: ['#dde4ec', '#2b2d30', 0.75], sunC: ['#f4f1ea', 1.7], envK: 0.6, lit: 0.04, streak: 0, dry: 1, say: '' },
  night: { sky: null, fog: null, near: 80, far: 430, exp: 1, hemi: 1, moon: 1, lit: 1, streak: 1 },
  white: { sky: ['#5f74a8', '#a8afc8', '#e9cdb2'], fog: '#9da3b6', near: 110, far: 470, exp: 1.45, hemi: 2.4, moon: 1.8, lit: 0.45, streak: 0.5, say: 'БЕЛЫЕ НОЧИ: светло почти как днём' },
  rain: { sky: ['#06080f', '#1a2030', '#33302c'], fog: '#1c2029', near: 50, far: 330, exp: 1, hemi: 0.85, moon: 0.6, lit: 1.15, streak: 1.7, rain: 1, say: 'ДОЖДЬ: мокро, заносит сильнее' },
};
/* 11 (оптимизация): небо-панорама -> куб для фона - сами, а не внутри three: у three в кубе фона ещё и буфер глубины на каждую грань
   (6 x 2048 x 2048 - 96 МБ видеопамяти, для перевода панорамы он не нужен), и панорама остаётся в видеопамяти (ещё 43 МБ). Куб тот же
   (сторона = высота панорамы, те же мипы и фильтры) - картинка один в один. */
export function skyCube(t) {
  if (!t || !t.image || !(t.image.height > 0)) return t;
  if (t.userData.cube) return t.userData.cube;
  try {
    var rt = new THREE.WebGLCubeRenderTarget(t.image.height, { depthBuffer: false });
    rt.fromEquirectangularTexture(renderer, t);
    rt.texture.mapping = THREE.CubeReflectionMapping;
    t.userData.cube = rt.texture; t.userData.cubeRT = rt;
    t.dispose(); // панорама нужна была только для перевода
    return rt.texture;
  } catch (e) { return t; }
}
export function raceWeather(R) {
  var k = R.weatherForce || 'gold', W = WEATHER[k] || WEATHER.gold, N = WEATHER.night; // 9.7: всегда золотой час (пасмурно 'day', ночь, белые ночи, дождь - только R.weatherForce)
  R.weather = k; var U = R.sky.material.uniforms, sky = W.sky || LOOK.raceSky, day = !!W.day;
  U.top.value.set(sky[0]); U.mid.value.set(sky[1]); U.bot.value.set(sky[2]);
  var skyT = W.gold ? HDRI.skyGold : HDRI.sky;
  R.sky.visible = !(day && skyT); R.scene.background = day && skyT ? skyCube(skyT) : null; R.scene.backgroundIntensity = 1.0; // небо-панорама (облака / ясное золотого часа)
  /* 9.7: солнце - с направления W.sunDir; панорамы неба и города повёрнуты так, чтобы их солнце стояло там же (SKY_SUN - солнце в исходных панорамах) */
  var sd = W.sunDir ? new THREE.Vector3(W.sunDir[0], W.sunDir[1], W.sunDir[2]).normalize() : new THREE.Vector3(-35, 70, 28).normalize();
  var ext = W.gold ? ({ ultra: 100, high: 75 }[QL.Q.id] || 55) : 48; sunDirSet(R.sun, sd, ext);
  if (R.sun) { R.sun.shadow.bias = W.gold ? -0.0003 : -0.0005; R.sun.shadow.normalBias = W.gold ? 0.06 : 0.02; } // низкое солнце - больше сдвиг по нормали (иначе «рябь» тени на земле)
  function rotFor(src) { return src ? Math.atan2(src[2], src[0]) - Math.atan2(sd.z, sd.x) : 0; }
  R.scene.backgroundRotation.set(0, W.gold ? rotFor(SKY_SUN.gold) : 0, 0); R.scene.environmentRotation.set(0, W.gold ? rotFor(SKY_SUN.gold_city) : 0, 0);
  R.sunD = W.gold ? sd : null; if (R.sunDisk) R.sunDisk.visible = !!W.gold;
  sunLook(sd, new THREE.Color(W.haze ? W.haze[0] : '#000'), new THREE.Color(W.rays ? W.rays[0] : '#000'), W.haze ? W.haze[1] : 0, W.rays ? W.rays[1] : 0, !!W.gold);
  gradeLook(W.grade ? W.grade[0] : 0, W.grade ? W.grade[1] : (day ? -0.25 : 0), W.grade ? W.grade[2] : 0.08);
  R.scene.fog.color.set(W.fog || LOOK.raceFog); R.scene.fog.near = W.near; R.scene.fog.far = Math.min(W.far, QL.Q.p.fogFar || W.far);
  renderer.toneMappingExposure = day ? W.exp : LOOK.raceExp * W.exp;
  if (R.hemi) { var hc = W.hemiC || LOOK.hemi; R.hemi.color.set(hc[0]); R.hemi.groundColor.set(hc[1]); R.hemi.intensity = W.hemiC ? hc[2] : LOOK.hemi[2] * W.hemi; }
  var ht = W.gold ? (HDRI.gold_city || HDRI.overcast_city || HDRI.dawn) : day ? (HDRI.overcast_city || HDRI.dawn) : k === 'white' ? (HDRI.dawn || HDRI.night) : HDRI.night; // 7.18: HDRI по погоде; 9.5: день - пасмурный город
  MIR.wa.value = day ? 0.0 : W.rain ? 1 : (k === 'white' ? 0.12 : 0.25); // 7.18: мокрота земли для отражений; днём сухо
  GU.uDry.value = W.dry || 0;
  if (PBR && ht) { R.scene.environment = ht; R.scene.environmentIntensity = day ? W.envK : LOOK.hdriK * (W.envK || 1); }
  if (R.sun) { var sc2 = W.sunC || LOOK.moon; R.sun.color.set(sc2[0]); R.sun.intensity = W.sunC ? sc2[1] : LOOK.moon[1] * W.moon; R.sunDay = day; }
  if (R.lampPool) R.lampPool.visible = !day;
  R.scene.traverse(function (o) { var m = o.material; if (m && !Array.isArray(m) && m.userData && m.userData.bulb) m.emissiveIntensity = day ? 0.0 : 2.6; }); // и копии в пачках
  R.scene.backgroundIntensity = day ? 1.3 : 1; DAY.on = day; DAY.glow = day ? 0.28 : 1;
  GU.uLit.value = day ? W.lit : LOOK.raceLit * W.lit;
  if (R.carStreak) R.carStreak.material.uniforms.uK.value = LOOK.carStreak * W.streak;
  if (!R.rain) { R.rain = rainMesh(); R.scene.add(R.rain); }
  R.rain.visible = !!W.rain; R.wetK = W.rain && (R.solo || R.coop) ? 0.9 : 1;
  var SL = R.skyL = SKYL[k] || (W.day ? SKYL.day : null) || SKYL.night; // этап 7.3
  STONE_FL.value = SL.flood; // 7.12: подсветка знаковых зданий
  // 9.3: свет на людях - контровой (тёплые натриевые фонари), заполняющий (небо); в белые ночи мягче и холоднее
  var SKL = { gold: [[1, 0.8, 0.58, 0.3], [0.62, 0.74, 0.92, 0.12]], day: [[0.92, 0.95, 1.0, 0.16], [0.72, 0.78, 0.86, 0.12]], night: [[1, 0.62, 0.36, 0.55], [0.55, 0.62, 0.78, 0.1]], rain: [[1, 0.66, 0.42, 0.5], [0.5, 0.58, 0.72, 0.09]], white: [[1, 0.86, 0.72, 0.32], [0.72, 0.74, 0.82, 0.16]] }[k] || [[1, 0.62, 0.36, 0.55], [0.55, 0.62, 0.78, 0.1]];
  SKIN.uRimC.value.setRGB(SKL[0][0], SKL[0][1], SKL[0][2]).multiplyScalar(SKL[0][3]); SKIN.uFillC.value.setRGB(SKL[1][0], SKL[1][1], SKL[1][2]).multiplyScalar(SKL[1][3]);
  if (R.neon) R.neon.material.uniforms.uK.value = POST.composer && POST.hdr ? SL.neon : Math.min(1.25, SL.neon); /* без HDR-буфера ярче 1 - белая клякса */
  if (R.neonStreak) R.neonStreak.material.uniforms.uK.value = LOOK.streak[1] * 0.75 * W.streak;
  if (R.lampHaze) { R.lampHaze.material.uniforms.uK.value = SL.lampHaze; R.lampHaze.visible = !day; } // 9.5: днём фонари не горят - ни пятна лампы, ни дымки
  if (R.lampStreak) { R.lampStreak.material.uniforms.uK.value = day ? 0 : LOOK.streak[1]; R.lampStreak.visible = !day; }
  if (W.say) R.toast(W.say, k === 'rain' ? '#7bdff2' : '#ffe9b0');
}
/* 9.7: диск солнца - квадрат на 820 м по направлению солнца (всегда лицом к камере), мягкий край; цвет ярче 1 - в HDR-буфере светится в bloom.
   Дома и деревья закрывают его (тест глубины), туман не действует. */
export function sunDiskMesh() {
  var cv = document.createElement('canvas'); cv.width = cv.height = 128; var g = cv.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.16, 'rgba(255,255,255,1)'); gr.addColorStop(0.24, 'rgba(255,240,215,0.35)'); gr.addColorStop(0.55, 'rgba(255,220,170,0.08)'); gr.addColorStop(1, 'rgba(255,210,160,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  var t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  var m = new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(POST.hdr ? 14 : 1.6, POST.hdr ? 12 : 1.45, POST.hdr ? 9 : 1.2), transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending });
  var M = new THREE.Mesh(new THREE.PlaneGeometry(70, 70), m); M.frustumCulled = false; M.renderOrder = -1; M.visible = false; M.layers.set(NOMIR);
  M.onBeforeRender = function (r, s2, cam) { M.quaternion.copy(cam.quaternion); };
  return M;
}
function rainMesh() {
  var N = QL.Q.id === 'low' ? 500 : 1300, pos = new Float32Array(N * 6), off = new Float32Array(N * 2);
  for (var i = 0; i < N; i++) { var x = Math.random() * 60 - 30, y = Math.random() * 26, z = Math.random() * 60 - 30; pos.set([x, y, z, x, y, z], i * 6); off[i * 2] = 0; off[i * 2 + 1] = 1; }
  var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aOff', new THREE.BufferAttribute(off, 1));
  var m = new THREE.ShaderMaterial({
    uniforms: { uT: GU.uTime, uC: { value: new THREE.Vector3() } },
    vertexShader: 'attribute float aOff; uniform float uT; uniform vec3 uC; varying float vA; void main() { vec3 p = position;'
      + ' p.x = uC.x + mod(p.x - uC.x + 30.0, 60.0) - 30.0 + aOff * 0.08; p.z = uC.z + mod(p.z - uC.z + 30.0, 60.0) - 30.0 - aOff * 0.05;'
      + ' p.y = uC.y - 7.0 + mod(p.y - uT * 23.0, 26.0) - aOff * 0.85; vec4 mv = modelViewMatrix * vec4(p, 1.0);'
      + ' vA = (1.0 - smoothstep(10.0, 30.0, -mv.z)) * (1.0 - aOff * 0.7); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'varying float vA; void main() { gl_FragColor = vec4(0.62, 0.72, 0.86, 0.34 * vA); }',
    transparent: true, depthWrite: false,
  });
  var L = new THREE.LineSegments(g, m); L.frustumCulled = false; L.renderOrder = 4; L.visible = false;
  L.onBeforeRender = function (r, s, cam) { m.uniforms.uC.value.copy(cam.position); };
  return L;
}
