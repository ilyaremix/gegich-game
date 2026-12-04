// качество: настройки, FPS, тест
// Этап 13: перенесено из game.js без изменений логики (tools/modules/split.mjs). Описание системы - docs/modules/.
import * as QL from '../../core/quality.js';
import { POST, resizePost, setupPost, renderFrame } from '../../render/post.js';
import { P as PREF } from '../../core/prefs.js';
import { skylineUpdate } from '../../render/skyline.js';
import { sunAt } from '../boot/pre.js';
import { $, renderer, scene, staticCheck } from '../state.js';
import { escH } from '../net/transport.js';
import { TGA } from '../net/lobby.js';
import { RW } from '../world/rw.js';
import { grassTick, propCull } from '../world/props.js';
import { RACE } from '../core/race.js';
import { settingsOpen } from '../boot/boot.js';
import { SKYL } from '../render/weather.js';

var QL_BOOT, fpsEl, fpsT;
export function saverOn() { return !!PREF.saver; } // 11.4: экономия батареи (30 кадров) - только если включить в настройках (автор: на телефоне нужно 120)
export function qualityScale(sc) { renderer.setPixelRatio(QL.baseDpr() * sc); if (POST.composer) resizePost(window.innerWidth, window.innerHeight); }
export function qualityLowered(id) { applyQualityRuntime(); if (RACE.active) RACE.toast('КАЧЕСТВО: ' + QL.PRESETS[id].name.toUpperCase() + ' - ДЛЯ ПЛАВНОСТИ', '#7bdff2'); }
export function raceDrawDistance() {
  if (!RACE.scene || !RACE.cam) return;
  var far = QL.Q.p.fogFar;
  RACE.scene.fog.far = far; RACE.scene.fog.near = Math.min(80, far * 0.3);
  RACE.cam.far = far + 90; RACE.cam.updateProjectionMatrix();
  if (RACE.sky) RACE.sky.scale.setScalar(Math.min(1, (RACE.cam.far - 15) / 470));
}
export function applyQualityRuntime() {
  var p = QL.Q.p, scenes = [scene, RACE.scene];
  renderer.setPixelRatio(QL.baseDpr() * QL.Q.scale);
  if (POST.level !== p.post || (POST.composer && POST.composer.multisampling !== (p.msaa || 0))) { setupPost(renderer, p); resizePost(window.innerWidth, window.innerHeight); if (!POST.composer) renderer.setSize(window.innerWidth, window.innerHeight, false); }
  if (renderer.shadowMap.enabled !== p.shadows) {
    renderer.shadowMap.enabled = p.shadows;
    scenes.forEach(function (sc) { if (sc) sc.traverse(function (o) { if (o.material) [].concat(o.material).forEach(function (m) { m.needsUpdate = true; }); }); });
  }
  if (RACE.sun && RACE.sun.shadow.mapSize.x !== p.shadowMap) { RACE.sun.shadow.mapSize.set(p.shadowMap, p.shadowMap); if (RACE.sun.shadow.map) { RACE.sun.shadow.map.dispose(); RACE.sun.shadow.map = null; } }
  scenes.forEach(function (sc) { if (sc) sc.traverse(function (o) { if (o.userData.isOutline) o.visible = p.outline; }); });
  raceDrawDistance(); renderSettings();
}
export function fpsHudTick(dt) {
  if (!QL.Q.showFps) { if (fpsEl.style.display !== 'none') fpsEl.style.display = 'none'; return; }
  fpsT += dt; if (fpsT < 0.5) return; fpsT = 0;
  var i = renderer.info.render;
  fpsEl.style.display = 'block';
  fpsEl.textContent = Math.round(QL.fps()) + ' FPS · ' + i.calls + ' выз. · ' + (i.triangles / 1e6).toFixed(2) + ' млн тр. · ' + QL.Q.p.name + (QL.Q.auto ? ' (авто)' : '') + ' · ' + Math.round(QL.Q.scale * 100) + '%';
}
var inRaceFlag = false;
function orientLock() {
  try {
    if (!TGA || !TGA.isVersionAtLeast || !TGA.isVersionAtLeast('8.0')) return;
    if (inRaceFlag && window.innerWidth > window.innerHeight) TGA.lockOrientation(); else if (!inRaceFlag) TGA.unlockOrientation();
  } catch (e) {}
}
export function raceUiState() {
  var on = RACE.active;
  if (on === inRaceFlag) return;
  inRaceFlag = on; document.body.classList.toggle('in-race', on); orientLock();
}
function platformShort() {
  var ua = navigator.userAgent, m = ua.match(/iPhone|iPad|Android [\d.]+(?:; [^;)]+){0,2}|Windows NT [\d.]+|Mac OS X [\d_]+|Linux/);
  return m ? m[0].replace(/_/g, '.') : 'неизвестно';
}
export function renderSettings() {
  var box = $('qBtns'); if (!box) return;
  var cur = QL.Q.auto ? 'auto' : QL.Q.id;
  box.innerHTML = ['auto'].concat(QL.ORDER).map(function (id) { return '<button class="ck' + (id === cur ? ' on' : '') + '" data-q="' + id + '" type="button">' + (id === 'auto' ? 'авто' : QL.PRESETS[id].name.toLowerCase()) + '</button>'; }).join('');
  Array.prototype.forEach.call(box.children, function (b) { b.addEventListener('click', function () { var id = b.getAttribute('data-q'); QL.setPreset(id, id === 'auto'); applyQualityRuntime(); }); });
  $('qInfo').textContent = (QL.Q.auto ? 'авто выбрало «' + QL.Q.p.name.toLowerCase() + '»' : 'сейчас «' + QL.Q.p.name.toLowerCase() + '»');
  $('qInfo').title = (QL.Q.reason || '') + ' · ' + (QL.Q.gpu || '');
  $('fpsTgl').classList.toggle('on', QL.Q.showFps);
  var reload = QL.Q.p.aa !== QL_BOOT.aa || QL.Q.p.traffic !== QL_BOOT.traffic || QL.Q.p.pbr !== QL_BOOT.pbr || !!QL.Q.p.clearcoat !== QL_BOOT.clearcoat;
  $('qNote').innerHTML = (reload ? 'Материалы и число машин поменяются после перезапуска. <button class="linkb" id="qReload" type="button">перезапустить</button> · ' : '') + 'видеокарта: ' + escH(QL.Q.gpu || 'неизвестна');
  var rb = $('qReload'); if (rb) rb.addEventListener('click', function () { location.reload(); });
}

/* тест производительности: 20 секунд облёта города, итог можно скопировать */
export var BENCH = { active: false, t: 0, dts: [], calls: 0, n: 0, txt: '' };

/* исполняемый код (по порядку исходного game.js; зовёт точка сборки) */
export function init() {
/* ================= КАЧЕСТВО: настройки, FPS, тест производительности ================= */
QL_BOOT = { id: QL.Q.id, aa: QL.Q.p.aa, traffic: QL.Q.p.traffic, pbr: QL.Q.p.pbr, clearcoat: !!QL.Q.p.clearcoat };
fpsEl = $('fpsHud'); fpsT = 0;
window.addEventListener('resize', orientLock);
$('setBtn').addEventListener('click', function () { $('menu').classList.add('hidden'); settingsOpen('menu'); });
$('setBack').addEventListener('click', function () { $('settings').classList.add('hidden'); $('menu').classList.remove('hidden'); });
$('fpsTgl').addEventListener('click', function () { QL.Q.showFps = !QL.Q.showFps; QL.save(); renderSettings(); });
BENCH.start = function () {
  if (RACE.active) return;
  RACE.prepare(); raceDrawDistance();
  $('settings').classList.add('hidden'); $('menu').classList.add('hidden'); $('benchHud').classList.remove('hidden');
  RACE.cam.aspect = window.innerWidth / window.innerHeight; RACE.cam.updateProjectionMatrix();
  BENCH.active = true; BENCH.t = 0; BENCH.dts = []; BENCH.calls = 0; BENCH.n = 0;
};
BENCH.tick = function (dt) {
  var B = BENCH, cam = RACE.cam; B.t += dt;
  var c0 = RW.spb ? RW.spawnG[0] : -20, c1 = RW.spb ? RW.spawnG[1] : 0, u = B.t / 20 * Math.PI * 2, x = c0 + Math.cos(u) * 230, z = c1 + Math.sin(u) * 150, y = 34 + Math.sin(u * 3) * 6;
  cam.position.set(x, y, z); cam.lookAt(c0 + Math.cos(u + 0.3) * 170, 0, c1 + Math.sin(u + 0.3) * 100);
  if (RACE.sky) RACE.sky.position.copy(cam.position);
  if (RACE.skyline) skylineUpdate(RACE.skyline, RACE.farMarks, cam, RACE.scene.fog, RACE.skyL || SKYL.night);
  if (RACE.sun) sunAt(RACE.sun, x, 0, z);
  if (RACE.pcull) propCull(RACE, cam);
  grassTick(cam, RACE.scene);
  if (RW.fkit) RW.fkit.update(cam.position.x, cam.position.z, performance.now() / 1000);
  if (RW.ckit) RW.ckit.update(cam.position.x, cam.position.z);
  staticCheck(); renderFrame(renderer, RACE.scene, cam, dt);
  if (B.t > 1 && dt > 0 && dt < 1) { B.dts.push(dt); B.calls += renderer.info.render.calls; B.n++; }
  $('benchLeft').textContent = Math.max(0, Math.ceil(21 - B.t));
  if (B.t >= 21) BENCH.finish();
};
BENCH.finish = function () {
  var B = BENCH; B.active = false; $('benchHud').classList.add('hidden');
  var tot = B.dts.reduce(function (a, b) { return a + b; }, 0) || 1, avg = B.dts.length / tot;
  var sorted = B.dts.slice().sort(function (a, b) { return b - a; }), low = sorted.length ? 1 / sorted[Math.floor(sorted.length * 0.01)] : 0;
  B.txt = 'Бенч Гегича: ' + Math.round(avg) + ' FPS, 1% худших ' + Math.round(low) + ' FPS · ' + QL.Q.p.name + (QL.Q.auto ? ' (авто)' : '') + ' · '
    + Math.round(B.calls / Math.max(1, B.n)) + ' выз. · ' + renderer.domElement.width + '×' + renderer.domElement.height + ' · ' + (QL.Q.gpu || 'GPU ?') + ' · ' + platformShort();
  $('benchFps').textContent = Math.round(avg) + ' FPS'; $('benchTxt').textContent = B.txt;
  $('benchRes').classList.remove('hidden');
};
$('benchBtn').addEventListener('click', function () { BENCH.start(); });
$('benchCopy').addEventListener('click', function () {
  try { navigator.clipboard.writeText(BENCH.txt).then(function () { $('benchCopy').textContent = 'СКОПИРОВАНО'; }); } catch (e) {}
});
$('benchBack').addEventListener('click', function () { $('benchRes').classList.add('hidden'); $('benchCopy').textContent = 'СКОПИРОВАТЬ РЕЗУЛЬТАТ'; $('menu').classList.remove('hidden'); });
}
