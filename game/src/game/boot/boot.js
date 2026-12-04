// загрузка, прогрев видеокарты, облако, меню, пауза
// Этап 13: перенесено из game.js без изменений логики (tools/modules/split.mjs). Описание системы - docs/modules/.
import * as THREE from 'three';
import * as QL from '../../core/quality.js';
import { renderFrame } from '../../render/post.js';
import { TEX } from '../../render/textures.js';
import { spbRoofH } from '../../world/spb.js';
import { P as PREF } from '../../core/prefs.js';
import * as HUD from '../../ui/hud.js';
import * as PROFILE from '../../ui/profile.js';
import { Load, menuRefresh, settingsRender, settingsBind } from '../../ui/screens.js';
import { PPL, pplHero, PAL_MODELS } from '../../chars/people.js';
import { playEvent, playInit, playOrder } from '../../play/race.js';
import { cityInit, cityHud } from '../../play/city.js';
import { cosItem, SHOP_BY, modelOpts } from '../../play/garage.js';
import { buildGarage } from '../../render/garage.js';
import { bundle as cloudBundle, cloudMeta, decide as cloudDecide, cloudPull, applyBundle, cloudPush } from '../../core/cloud.js';
import { MAPID, PBR, SPB, sunAt } from './pre.js';
import { Snd } from '../audio/snd.js';
import { $, GLOW, HDRI, PPL_T0, TEX_READY, camera, clamp, fmt, hap, renderer, scene, staticCheck } from '../state.js';
import { netSessLoad, raceRejoin } from '../net/transport.js';
import { BOOT_ROOM, IS_TOUCH, TGA, lobbyJoin, netReset, set_BOOT_ROOM } from '../net/lobby.js';
import { Game, loadMissions } from '../core/game.js';
import { RW, rwLOS } from '../world/rw.js';
import { rwClear, rwInWater, rwRoadDist } from '../world/rwgraph.js';
import { propCull } from '../world/props.js';
import { RABIL, RACE_LIMIT, RACE_PK, TASKS_WIN, ULT_COST } from '../vehicles/vcmodel.js';
import { makeCarModel } from '../vehicles/carmodel.js';
import { carRepaint } from '../vehicles/cardamage.js';
import { RACE } from '../core/race.js';
import { RA } from '../core/racectl.js';
import { TASKDEF, raceTaskProg, raceUltMenu, raceUseItem } from '../oldmodes/extras.js';
import { BENCH, renderSettings } from '../ui/quality.js';
import { RACE_PREP, UI, cityUnitAdd, cityUnitDrop, raceStreetAt } from '../play/citycops.js';
import { coopCap, coopEv } from '../net/coop.js';
import { skyCube } from '../render/weather.js';
import { milMesh } from '../sbx/mil.js';


/* загрузка: мир гонки строим по шагам, чтобы было видно прогресс */
/* 11 (оптимизация): шейдеры, заказанные на загрузке (precompile), видеокарта собирает в фоне, а three проверяет их только при первом
   кадре с ними - раньше это и был фриз на секунды при нажатии ИГРАТЬ. Здесь, ещё на экране загрузки, ждём готовности каждой программы
   (KHR_parallel_shader_compile - без блокировки) и сразу делаем её «первое использование» (проверка, адреса uniform) - по нескольку за раз,
   чтобы экран загрузки не замирал. Дольше 20 с не ждём. */
function gpuSceneTex(sc) {
  var set = new Set(), add = function (v) { if (v && v.isTexture && !v.isRenderTargetTexture && v.image && (v.image.width || (v.image.data && v.image.data.length) || v.image.length)) set.add(v); };
  sc.traverse(function (o) {
    var ms = o.material; if (!ms) return; ms = Array.isArray(ms) ? ms : [ms];
    for (var i = 0; i < ms.length; i++) { var m = ms[i]; for (var k in m) { var v = m[k]; if (v && v.isTexture) add(v); } if (m.uniforms) for (var u in m.uniforms) { var uu = m.uniforms[u]; if (uu && uu.value && uu.value.isTexture) add(uu.value); } }
  });
  return Array.from(set);
}
function gpuSettle(cb) {
  var t0 = performance.now(), done = false, texQ = null;
  function fin() { if (!done) { done = true; cb(); } }
  // небо золотого часа: панорама -> куб для фона (раньше - в первом кадре игры, на телефоне ~0,3 с и больше)
  try { if (HDRI.skyGold && RACE.cam) { var bs = new THREE.Scene(), brt = new THREE.WebGLRenderTarget(4, 4); bs.background = skyCube(HDRI.skyGold); renderer.setRenderTarget(brt); renderer.render(bs, RACE.cam); renderer.setRenderTarget(null); brt.dispose(); } } catch (e) { /* в игре соберётся сам */ } // и программа фона
  (function poll() {
    try {
      // текстуры мира - в видеокарту заранее (three грузит их при первом кадре, где они видны: фриз на старте); по 30 мс за шаг
      if (!texQ) texQ = RACE.scene ? gpuSceneTex(RACE.scene) : [];
      var tt = performance.now();
      while (texQ.length && performance.now() - tt < 30) renderer.initTexture(texQ.pop());
      if (texQ.length) { setTimeout(poll, 16); return; }
      var P = renderer.info.programs || [], all = true, t1 = performance.now();
      for (var i = 0; i < P.length; i++) {
        var pr = P[i]; if (pr.__warm) continue;
        if (!pr.isReady || pr.isReady() || performance.now() - t0 > 20000) { if (pr.getUniforms && renderer.getContext().getProgramParameter(pr.program, 0x8B82)) { pr.getUniforms(); pr.getAttributes(); } pr.__warm = 1; /* не собралась - не трогаем (её никто не рисует, а проверка пишет ошибку) */ if (performance.now() - t1 > 40) { all = false; break; } }
        else all = false;
      }
      if (all) { warmFrame(); fin(); return; }
    } catch (e) { fin(); return; }
    setTimeout(poll, 16);
  })();
  // один невидимый кадр с места старта (под экраном загрузки): геометрия в видеокарту, шейдеры теней - не в первом кадре игры
  function warmFrame() {
    try {
      var c = RACE.cam, sp = RW.spawnG; if (!c || !sp || !RACE.scene) return;
      var a = sp[2] || 0; c.position.set(sp[0] + Math.sin(a) * 6, 3, sp[1] + Math.cos(a) * 6); c.lookAt(sp[0], 1.5, sp[1]); c.updateMatrixWorld();
      if (RACE.pcull) propCull(RACE, c);
      if (RACE.sun) sunAt(RACE.sun, sp[0], 0, sp[1]);
      // техника (танк, вертолёт, самолёт) стоит далеко от старта - её геометрия уходила в видеокарту при первом взгляде (танк - ~0,2 с);
      // ставим их на этот кадр перед камерой (геометрия общая - milGeo), потом убираем
      var tmp = []; try { ['tank', 'heli', 'plane'].forEach(function (k, i) { var o = milMesh(k); o.root.position.set(sp[0] + (i - 1) * 6, -40, sp[1]); o.root.traverse(function (q) { q.frustumCulled = false; }); RACE.scene.add(o.root); tmp.push(o.root); }); } catch (e) { /* без техники */ }
      staticCheck(); renderFrame(renderer, RACE.scene, c, 0.016);
      tmp.forEach(function (r) { RACE.scene.remove(r); });
    } catch (e) { /* не страшно - соберётся в игре */ }
  }
}
export function bootRace() {
  Load.set('city', 'ok'); Load.set('world', 'run');
  var fl = (document.fonts && document.fonts.load) ? Promise.all(['800 40px Unbounded', '400 20px "Rubik Mono One"', '400 14px "PT Mono"', '700 20px Caveat'].map(function (f) { return document.fonts.load(f).catch(function () {}); })) : Promise.resolve();
  Promise.race([fl, new Promise(function (res) { setTimeout(res, 2500); })]).then(function () {
    function step() {
      if (RACE.built) { if (!RACE.gpuWait) { RACE.gpuWait = 1; gpuSettle(function () { Load.done(afterBoot); }); } return; } // 11: ждём, пока видеокарта соберёт шейдеры
      if (!RACE.prepI && MAPID === 'spb' && !SPB.data && !SPB.err) { setTimeout(step, 50); return; } // ждём карту Петербурга
      if (!RACE.prepI && HDRI.pend && !(HDRI.gold_city && HDRI.skyGold) && performance.now() - HDRI.t0 < 8000) { setTimeout(step, 50); return; } // 9.5: ждём дневное HDRI и небо
      var nxs = RACE_PREP[RACE.prepI || 0]; if (nxs && nxs.k === 'people' && !PPL.ready && !PPL.err && performance.now() - PPL_T0 < 60000) { setTimeout(step, 60); return; } // ждём персонажей (настоящие модели .glb, до 60 с)
      try { var k = RACE.prepNext(); Load.set(k, 'ok'); var nx = RACE_PREP[RACE.prepI]; if (nx) Load.set(nx.k, 'run'); }
      catch (e) { if (window.console) console.error(e); RACE.built = true; }
      setTimeout(step, 30);
    }
    setTimeout(step, 30);
  });
}
/* этап 7.1: прогресс в облаке Telegram (core/cloud.js). При старте - сверка с облаком: пришло новее (с другого устройства) -
   берём его и перечитываем профиль; своё новее - отправляем. Потом раз в 5 с: что-то поменялось - отправляем (не чаще раза в
   10 с) и сразу при уходе в фон. Вне Telegram облака нет - всё как раньше. Тесты подставляют window.__cloudMock (только #debug). */
export var CLOUD = { store: null, meta: null, h: '', busy: false, lastPush: 0, state: 'off', pulls: 0, pushes: 0 };
function cloudStore() {
  try { var tg = window.Telegram && window.Telegram.WebApp; if (tg && tg.CloudStorage && tg.initData && (!tg.isVersionAtLeast || tg.isVersionAtLeast('6.9'))) return tg.CloudStorage; } catch (e) {}
  return /[#&]debug\b/.test(location.hash) && window.__cloudMock ? window.__cloudMock : null;
}
function cloudLocal() { var b = cloudBundle(localStorage), at = 0; try { at = +(localStorage.getItem('gegich_cloud_at') || 0); } catch (e) {} return { b: b, at: at, first: !at, empty: !b.d.gegich_profile }; }
function cloudMark(at, h) { CLOUD.h = h; CLOUD.state = 'ok'; try { localStorage.setItem('gegich_cloud_at', String(at)); } catch (e) {} cloudUi(); }
function cloudUi() { var e = $('setCloud'); if (e) e.textContent = { off: 'прогресс хранится на этом устройстве', sync: 'прогресс: сверяю с облаком Telegram...', ok: 'прогресс сохраняется в облаке Telegram ✓', err: 'облако Telegram недоступно - прогресс на этом устройстве' }[CLOUD.state] || ''; }
function cloudInit() {
  var st = cloudStore(); if (!st) return;
  CLOUD.store = st; CLOUD.state = 'sync';
  var L0 = cloudLocal();
  cloudMeta(st).then(function (meta) {
    CLOUD.meta = meta;
    var L = cloudLocal(); if (L.b.h !== L0.b.h) return cloudPushNow(Date.now()); // пока читали облако, игрок что-то поменял - своё новее
    var dec = cloudDecide({ at: L.at, first: L.first, h: L.b.h, xp: L.b.xp, empty: L.empty }, meta);
    if (dec === 'pull') return cloudPull(st, meta).then(function (r) {
      if (!r) { CLOUD.state = 'err'; return; }
      if (cloudLocal().b.h !== L0.b.h) return cloudPushNow(Date.now());
      applyBundle(localStorage, r.d); cloudMark(meta.at, meta.h); CLOUD.pulls++; CLOUD.state = 'ok';
      PROFILE.reload(); loadMissions(); try { $('nickIn').value = localStorage.getItem('gegich_nick') || ''; } catch (e) {} menuRefresh(); // прогресс с другого устройства
    });
    if (dec === 'push') return cloudPushNow(L.at || Date.now());
    cloudMark(L.at || (meta && meta.at) || Date.now(), L.b.h); CLOUD.state = 'ok';
  }).catch(function () { CLOUD.state = 'err'; cloudUi(); });
  setInterval(function () { cloudTick(false); cloudUi(); }, 5000); cloudUi();
  document.addEventListener('visibilitychange', function () { if (document.hidden) cloudTick(true); });
}
export function cloudTick(now) {
  if (!CLOUD.store || CLOUD.state === 'sync' || CLOUD.busy) return;
  var L = cloudLocal(); if (L.b.h === CLOUD.h || L.empty) return;
  var t = performance.now(); if (!now && t - CLOUD.lastPush < 10000) return;
  cloudPushNow(Date.now());
}
function cloudPushNow(at) {
  if (!CLOUD.store || CLOUD.busy) return; var b = cloudBundle(localStorage); if (!b.d.gegich_profile) { CLOUD.state = 'ok'; return; }
  CLOUD.busy = true; CLOUD.lastPush = performance.now();
  return cloudPush(CLOUD.store, b, at, CLOUD.meta).then(function (meta) { CLOUD.meta = meta; cloudMark(at, b.h); CLOUD.busy = false; CLOUD.pushes++; CLOUD.state = 'ok'; },
    function () { CLOUD.busy = false; CLOUD.state = 'err'; cloudUi(); });
}
function afterBoot() {
  menuRefresh();
  cloudInit();
  var rj = netSessLoad(); // этап 6.4: страницу перезапустили посреди онлайна - возвращаемся туда же
  if (rj && (!BOOT_ROOM || BOOT_ROOM === rj.code)) {
    set_BOOT_ROOM('');
    try { raceRejoin(rj); return; } catch (e) { if (window.console) console.error(e); try { if (RACE.active) RACE.stop(); } catch (e2) {} netReset(); $('lobby').classList.add('hidden'); $('menu').classList.remove('hidden'); Game.screen = 'menu'; }
  }
  if (BOOT_ROOM) { var c = BOOT_ROOM; set_BOOT_ROOM(''); $('onlineBtn').click(); $('codeIn').value = c; lobbyJoin(); }
}

/* меню: Гегич справа от тёмной панели (в портрете - по центру), в гараже - Жига по центру */
export function menuView() {
  var W = window.innerWidth, H = window.innerHeight, port = document.body.classList.contains('port'), off = 0, offY = 0;
  if (!port) off = UI.garage ? W * 0.015 : -W * 0.17; else offY = UI.garage ? 0 : -H * 0.2;
  var v = camera.view;
  if (!v || !v.enabled || Math.abs(v.offsetX - off) > 0.5 || Math.abs(v.offsetY - offY) > 0.5 || v.fullWidth !== W || v.fullHeight !== H) camera.setViewOffset(W, H, off, offY, W, H);
}

/* состояние экранов: затемнение 3D позади, кнопка «назад» в Telegram, обновление меню */
var uiT = 0, uiWasMenu = null;
export function uiTick(dt) {
  uiT -= dt; if (uiT > 0) return; uiT = 0.2;
  var vis = function (id) { var e = $(id); return !!e && !e.classList.contains('hidden'); };
  var menuOn = vis('menu');
  if (menuOn && uiWasMenu !== true) menuRefresh();
  uiWasMenu = menuOn;
  document.body.classList.toggle('dimgl', !BENCH.active && (vis('lobby') || vis('tasks') || vis('season') || vis('settings') || vis('benchRes') || vis('vsOver')));
  if (TGA && TGA.BackButton) {
    if (!UI.backBound) { UI.backBound = true; try { TGA.BackButton.onClick(function () { if (UI.back && $(UI.back)) $(UI.back).click(); }); } catch (e) {} }
    var back = vis('lobby') ? 'lobbyBack' : vis('garage') ? 'garBack' : vis('tasks') ? 'tasksBack' : vis('season') ? 'seasonBack' : vis('rally') ? 'rallyBack' : (vis('settings') && PAUSE.on) ? 'pResume' : vis('settings') ? 'setBack' : vis('benchRes') ? 'benchBack' : '';
    if (back !== UI.back) { UI.back = back; try { if (back) TGA.BackButton.show(); else TGA.BackButton.hide(); } catch (e) {} }
  }
}

/* настройки (из меню) и пауза (из гонки) - один экран */
export function settingsOpen(ctx) {
  var s = $('settings'); s.setAttribute('data-ctx', ctx);
  $('setTitle').textContent = ctx === 'pause' ? 'ПАУЗА' : 'НАСТРОЙКИ';
  $('setNote').textContent = ctx === 'pause' ? (RACE.coop ? 'город не ждёт: друзья катаются дальше. Сдать смену - деньги в карман' : RACE.mode === 'city' ? 'город стоит, пока ты здесь. Сдать смену - деньги в карман' : (RACE.solo ? 'гонка стоит, пока ты здесь' : 'в онлайне игра не стоит - полиция едет дальше')) : 'графика, звук, управление и подсказки';
  $('pQuit').textContent = ctx === 'pause' && RACE.sbx ? 'ЗАКОНЧИТЬ И ЗАБРАТЬ ₽' : ctx === 'pause' && RACE.mode === 'city' ? 'СДАТЬ СМЕНУ' : (ctx === 'pause' && RACE.mode === 'rally' ? 'СОЙТИ С ДИСТАНЦИИ' : 'ВЫЙТИ В МЕНЮ');
  s.classList.remove('hidden'); renderSettings(); settingsRender();
}
export var PAUSE = { on: false };
export function pauseOpen() {
  if (!RACE.active || RACE.ended || RACE.frozen || PAUSE.on) return;
  PAUSE.on = true; RACE.keys = {}; RACE.tc = {}; RACE.mouseFire = false; $('rUlt').classList.remove('show');
  if (RACE.solo) { RACE.paused = true; Snd.duck(true); }
  if (document.pointerLockElement) try { document.exitPointerLock(); } catch (e) {}
  document.body.classList.add('paused');
  settingsOpen('pause');
}
export function pauseClose() {
  if (!PAUSE.on) return; PAUSE.on = false;
  if (RACE.paused) { RACE.paused = false; Snd.duck(false); }
  document.body.classList.remove('paused');
  $('settings').classList.add('hidden');
}
export function pauseToggle() { if (PAUSE.on) pauseClose(); else pauseOpen(); }
function pauseQuit() { pauseClose(); if (RACE.active && RACE.mode === 'city' && !RACE.ended) { RACE.end('gegich', 'shift', true); return; } if (RACE.active && RACE.mode === 'rally' && !RACE.ended) { RACE.end('guard', 'quit', true); return; } $('vsMenu').click(); }

/* руль наклоном телефона (iOS спрашивает разрешение по нажатию) */
export var TILT = { v: 0, on: false };
function tiltListen() {
  if (TILT.on) return; TILT.on = true;
  window.addEventListener('deviceorientation', function (e) {
    if (e.beta == null) return;
    var ang = (screen.orientation && typeof screen.orientation.angle === 'number') ? screen.orientation.angle : (window.orientation || 0);
    var a = ang === 90 ? e.beta : ((ang === 270 || ang === -90) ? -e.beta : e.gamma), dz = 3, x = Math.abs(a) < dz ? 0 : a - (a > 0 ? dz : -dz);
    TILT.v = clamp(x / 20, -1, 1);
  });
}
function tiltAsk(cb) {
  var D = window.DeviceOrientationEvent;
  if (!D) { cb(false); return; }
  if (typeof D.requestPermission === 'function') D.requestPermission().then(function (r) { var ok = r === 'granted'; if (ok) tiltListen(); cb(ok); }).catch(function () { cb(false); });
  else { tiltListen(); cb(true); }
}

/* гараж и задания */
/* этап 5.3: гараж - бокс ГСК «Пакет» (своя сцена, ~20 вызовов отрисовки вместо ~1 750 улицы раннера), машина на
   поворотном круге во всём, что куплено (краска, диски, наклейки, груз на крыше), рядом Гегич в выбранном образе */
export var GAR3D = { cur: null, id: '', key: '', cache: {}, order: [], room: null, hero: null, t: 0 };
export function garRoom() {
  if (GAR3D.room) return GAR3D.room;
  var tx = PBR && TEX_READY && TEX.concrete && TEX.concrete.a ? { floor: TEX.concrete.a, wall: TEX.plaster && TEX.plaster.a } : null;
  GAR3D.room = buildGarage({ pbr: PBR, shadows: !!QL.Q.p.shadows, env: PBR ? scene.environment : null, tex: tx, glow: GLOW });
  if (PPL.ready) { try { var h = GAR3D.hero = pplHero('gegich'); h.gun = false; h.root.position.set(2.55, 0, -3.35); h.root.rotation.y = 0.35; h.root.scale.setScalar(1.02); GAR3D.room.scene.add(h.root); heroLook(h, PROFILE.PROF.gar.look); } catch (e) { GAR3D.hero = null; } }
  return GAR3D.room;
}
/** образ Гегича на герое (пешком, в меню, в гараже) */
/** 9.2: друг / другой игрок - модель по номеру (одинаково у всех в комнате) */
export function palModel(id) { var s = 0, t = String(id || ''); for (var i = 0; i < t.length; i++) s = (s * 31 + t.charCodeAt(i)) >>> 0; return PAL_MODELS[s % PAL_MODELS.length]; }
export function heroLook(h, id) { if (!h || !h.setLook) return; var L = cosItem('o', id || 'classic'); h.setLook(L.top, L.bot, L.shoe); }
/** модель машины для гаража и гонки: Гегич за рулём, всё купленное на ней */
export function garModel(id, cos, look) {
  var pol = id === 'vesta' || id === 'uaz' || id === 'omon', shop = !!SHOP_BY[id];
  var o = Object.assign({ driver: shop ? 'gegich' : (pol ? 'cop' : 'civ'), police: pol }, shop ? modelOpts(id, cos, look) : {});
  return makeCarModel(id, o);
}
export function carDispose(M) {
  if (!M) return; if (M.root.parent) M.root.parent.remove(M.root);
  [M.bodyMesh, M.emMesh, M.glassMesh, M.decMesh].forEach(function (ms) { if (ms) ms.geometry.dispose(); });
  [M.mats[0] && M.mats[0].m, M.emM, M.glM].forEach(function (m) { if (m) m.dispose(); });
}

/* исполняемый код (по порядку исходного game.js; зовёт точка сборки) */
export function init() {
cityInit({ RW: RW, los: function (x0, y0, z0, x1, y1, z1) { return rwLOS(x0, y0, z0, x1, y1, z1); }, roadDist: rwRoadDist, inWater: rwInWater, clear: rwClear,
  unitAdd: cityUnitAdd, unitDrop: cityUnitDrop, haz: function (R, h) { h.o = 'police'; R.addHaz(h, false); },
  cap: coopCap, ev: function (R, e) { if (!R.coop) return; if (e.e === 'evaded') coopEv(R, 'evade', e.bounty); else if (e.e === 'star' && e.stars >= 3) coopEv(R, 'star', e.stars); else if (e.e === 'spotted') coopEv(R, 'chase', 1); }, /* этап 7.20: события - друзьям */ nearWall: function (x, z) { if (!RW.spb) return false; for (var a = 0; a < 6; a++) if (spbRoofH(RW, x + Math.cos(a * 1.047) * 1.7, z + Math.sin(a * 1.047) * 1.7) > 3) return true; return false; }, /* этап 5.4: парадные */ prof: function () { return { lvl: PROFILE.level(PROFILE.PROF.xp).lvl, evaded: PROFILE.PROF.evaded || 0, busted: PROFILE.PROF.busted || 0 }; },
  snd: { radio: function () { RA.radio(1); }, power: function () { Snd.power(); } }, hap: hap, repaint: carRepaint, style: function (R, k, p) { playEvent(R, k, p); } });
playInit({ RW: RW, streetAt: raceStreetAt, hap: hap, snd: { coin: function () { Snd.coin(); }, power: function () { Snd.power(); }, whoosh: function () { Snd.whoosh(); }, ping: function () { RA.ping(); } } });
HUD.init({
  order: playOrder, cityHud: cityHud,
  RACE_PK: RACE_PK, RACE_LIMIT: RACE_LIMIT, TASKS_WIN: TASKS_WIN, ULT_COST: ULT_COST, TASKDEF: TASKDEF, RABIL: RABIL, fmt: fmt, taskProg: raceTaskProg, isTouch: IS_TOUCH, hap: hap,
  onAbility: function (i) { RACE.ability(RACE.me, i); }, onItem: function () { raceUseItem(RACE); }, onUlt: function () { raceUltMenu(RACE); }, onHorn: function () { RACE.horn(RACE.me); }
});
$('pResume').addEventListener('click', function () { pauseClose(); });
$('pQuit').addEventListener('click', pauseQuit);
$('hPause').addEventListener('pointerdown', function (e) { e.stopPropagation(); e.preventDefault(); pauseOpen(); });
document.addEventListener('visibilitychange', function () { if (document.hidden && RACE.active && RACE.solo && !RACE.ended) pauseOpen(); });
if (PREF.tilt) document.addEventListener('pointerdown', function f() { document.removeEventListener('pointerdown', f); tiltAsk(function () {}); });
settingsBind({ volume: function () { Snd.applyVol(); }, tilt: tiltAsk, saverDef: false }); // 11.4: экономия батареи по умолчанию выключена
settingsRender();
}
