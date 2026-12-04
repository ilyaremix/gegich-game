// точка сборки
// Этап 13: перенесено из game.js без изменений логики (tools/modules/split.mjs). Описание системы - docs/modules/.
// Внешние модули - первыми и в прежнем порядке (порядок их выполнения не меняется).
import 'three';
import 'peerjs';
import '../assets/track.mp3?url';
import '../play/dances.js';
import '../audio/dance.js';
import '../ui/dancewheel.js';
import '../assets/dance/techno.mp3?url';
import '../assets/dance/party.mp3?url';
import '../assets/dance/funky.mp3?url';
import '../assets/dance/hamster.mp3?url';
import '../assets/dance/bumps.mp3?url';
import '../assets/dance/field.mp3?url';
import '../assets/dance/race.mp3?url';
import '../assets/dance/swans.mp3?url';
import '../assets/dance/korob.mp3?url';
import '../core/quality.js';
import '../render/post.js';
import '../render/camera.js';
import '../render/particles.js';
import '../render/nuke.js';
import '../render/env.js';
import '../world/facadeKit.js';
import '../world/curbKit.js';
import '../render/ground.js';
import '../render/hdri.js';
import '../render/mirror.js';
import '../render/textures.js';
import '../world/spb.js';
import '../core/prefs.js';
import '../ui/notify.js';
import '../ui/hud.js';
import '../ui/profile.js';
import '../ui/screens.js';
import '../ui/flavor.js';
import '../vehicles/models.js';
import '../vehicles/mats.js';
import '../vehicles/geo.js';
import '../vehicles/specs.js';
import '../vehicles/drive.js';
import '../audio/cars.js';
import '../chars/people.js';
import '../ui/modelstatus.js';
import '../play/race.js';
import '../play/city.js';
import '../render/skyline.js';
import '../render/neon.js';
import '../play/stash.js';
import '../play/babushka.js';
import '../play/orders.js';
import '../play/street.js';
import '../play/police.js';
import '../play/arsenal.js';
import '../play/foes.js';
import '../ui/combat.js';
import '../audio/guns.js';
import '../chars/arms.js';
import '../chars/skin.js';
import '../world/trees.js';
import '../play/garage.js';
import '../render/garage.js';
import '../world/bridges.js';
import '../play/rally.js';
import '../play/roadnet.js';
import '../audio/voices.js';
import '../net/interp.js';
import '../net/room.js';
import '../net/sign.js';
import '../net/wire.js';
import '../vehicles/mil.js';
import '../vehicles/milmat.js';
import '../vehicles/milphys.js';
import '../core/cloud.js';
import * as THREE from 'three';
import * as QL from '../core/quality.js';
import { renderFrame, precompile, slowLook, bloomTune } from '../render/post.js';
import { ChaseRig, FootRig, Shaker, Cine, smooth01 } from '../render/camera.js';
import { NukeFx } from '../render/nuke.js';
import { bakeEnv } from '../render/env.js';
import { GU, makeStreaks, noiseTex } from '../render/ground.js';
import { NOMIR } from '../render/mirror.js';
import { TEX } from '../render/textures.js';
import { spbBase, SW as SPB_SW } from '../world/spb.js';
import { P as PREF } from '../core/prefs.js';
import * as Notify from '../ui/notify.js';
import * as HUD from '../ui/hud.js';
import * as PROFILE from '../ui/profile.js';
import { share, BOT_URL, resultsFill, Load, menuRefresh, settingsRender, settingsBind } from '../ui/screens.js';
import { VERDICT, reasonLine, CASE_LINES } from '../ui/flavor.js';
import { vehType, VEH, vehCol } from '../vehicles/specs.js';
import { driveAir, driveGround, bodyMotion, GEARS } from '../vehicles/drive.js';
import { EngineVoice, SirenVoice, SquealVoice, NoiseVoice, starter, engineInput, engineProfile, spatial } from '../audio/cars.js';
import { PPL, pplCrowd, pplHero, banditLook, npcLook, PAL_MODELS } from '../chars/people.js';
import { playStart, playSlots, playHit, playEvent, playDeliver, playResult, playTick } from '../play/race.js';
import { cityStop, cityStart, starsTxt, cityOffense, cityResult, cityBust, cityTick, cityWash } from '../play/city.js';
import { makeSkyline, makeFarMarks, skylineUpdate } from '../render/skyline.js';
import { neonAtlas, makeNeon } from '../render/neon.js';
import { STASH_N } from '../play/stash.js';
import { bqDent, line as bqLine, BQ } from '../play/babushka.js';
import { WEAPONS } from '../play/arsenal.js';
import { cosItem, SHOP_BY, modelOpts } from '../play/garage.js';
import { buildGarage } from '../render/garage.js';
import { voiceUrl, voicePlay, voiceFx } from '../audio/voices.js';
import { bundle as cloudBundle, cloudMeta, decide as cloudDecide, cloudPull, applyBundle, cloudPush } from '../core/cloud.js';
import { LIGHT_K, LOOK, MAPID, PBR, POINT_K, SPB, sunAt } from '../game/boot/pre.js';
import { Snd } from '../game/audio/snd.js';
import { $, BH, CylG, DAY, DRONE_Y, GLOW, GRAV, HDRI, LANE, MENU_HERO, PFX, PPL_T0, RBox, ROAD, SPAWN_Z, SphG, TEX_READY, cam, camera, clamp, fmt, freeOnUpload, glow, hap, mat, mesh, perfMatFix, pick, rbox, renderer, resize, rnd, scene, set_MENU_HERO, spotSync, staticCheck, staticFreeze, textTex } from '../game/state.js';
import { buildCar, buildGegich, buildGuard, freeMesh, prewarm } from '../game/oldmodes/runnermodels.js';
import { CITY, buildCity, emit, initFx, updateCity, updateFx } from '../game/oldmodes/runnercity.js';
import { addOutline } from '../game/render/toon.js';
import { applyTOD } from '../game/render/sky.js';
import { DeathFX, PROPS, buildProps } from '../game/oldmodes/runnerdeaths.js';
import { NET, RAND, VS, lobbyStatus, netSend, netSessLoad, otherRole, raceRejoin, seededRand, set_RAND, set_VS } from '../game/net/transport.js';
import { BOOT_ROOM, IS_TOUCH, TGA, goFullscreen, lobbyCreate, lobbyJoin, netBotsFree, netReset, renderPlayers, roomBroadcast, rotateRoles, set_BOOT_ROOM, vsHostStart, vsOverRefresh } from '../game/net/lobby.js';
import { RNET } from '../game/net/racenet.js';
import { CAMW, RW, boxG, geoMerge, rwBox, rwInBuilding, rwQuery, rwSeg, rwSegHit, rwSky } from '../game/world/rw.js';
import { rwBaseY, rwBridgeAngle, rwBridgeClosed, rwGroundH, rwInWater, rwNearV, tlNow } from '../game/world/rwgraph.js';
import { rwBuild } from '../game/world/rwbuild.js';
import { rwWetMask } from '../game/world/rwextras.js';
import { RPROPS, grassTick, propCull, tlightTick } from '../game/world/props.js';
import { CAR_R, CIRC1, DETACH, RACE_LIMIT, RACE_PK, RSPEC, TASKS_WIN, TCIRC1, carKg } from '../game/vehicles/vcmodel.js';
import { buildCopCar, buildGegCar, buildTrafficCar, carGround, carM, carPartSet, carRestore, makeCarModel } from '../game/vehicles/carmodel.js';
import { CarBatch, GlowBatch, buildBeacon, buildVasya, carImpact, carNormals, carPrep, carRepair } from '../game/vehicles/cardamage.js';
import { RFx, pruneShadowCasters } from '../game/render/rfx.js';
import { RTRAF } from '../game/world/traffic.js';
import { GEG_HORN, MEGAPHONE, RITEMS, TRAFFIC_LINES, raceAddPts, raceBuyUlt, raceExtrasPrepare, raceExtrasStart, raceExtrasStop, raceExtrasTick, raceHudSlow, raceMinimap, raceOnLand, raceStat, raceSurface, raceTrack, raceUltMenu, raceUseItem } from '../game/oldmodes/extras.js';
import { raceNpcHit, raceNpcSpawn } from '../game/world/peds.js';
import { menuHeroTick, racePeopleDraw } from '../game/chars/peopleglue.js';
import { raceCloud, raceNuke, raceZap } from '../game/oldmodes/ults.js';
import { race3Camera, race3Hud, race3Tick, race3Visual, raceFocus } from '../game/render/frame.js';
import { BENCH, fpsHudTick, qualityLowered, qualityScale, raceDrawDistance, raceUiState, renderSettings, saverOn } from '../game/ui/quality.js';
import { RACE_PREP, RHAZ, UI } from '../game/play/citycops.js';
import { carFarShadow, coopBust, coopEv, coopFree, coopPalDrop, coopPalModel, coopPhanContact, coopPhanDrop, coopPhanTick, coopReset, coopSendPhan, coopSpawn, coopUnitContact, srOn, stashStart, stashStop, stashTick, streetStart, streetStop, streetTick } from '../game/net/coop.js';
import { bqStart, bqStop, bqTick, gpuSettle } from '../game/oldmodes/babushka.js';
import { SKYL, carWrecked, raceWeather, sunDiskMesh } from '../game/render/weather.js';
import { bridgeCar, bridgeLand, bridgePrep, bridgeTakeoff, bridgeTick } from '../game/world/rwbridges.js';
import { rallyResults, rallyStart, rallyStop, rallyTick } from '../game/oldmodes/rally.js';
import { POREB, SHAWA, garTick, onbStart, onbTick, raceGarage, racePerk, rwRoadNearPt, shawaGeo } from '../game/garage/glue.js';
import { raceSandbox, sbxAudio, sbxKey, sbxStart, sbxStop } from '../game/sbx/core.js';
import { sbxHurt } from '../game/sbx/shoot.js';
import { sbxDraw } from '../game/sbx/hud.js';
import { sbxJump, sbxLand } from '../game/sbx/net.js';
import { sbxBoard, sbxPalCar, sbxPassStep, sbxUnboard, shareTick } from '../game/net/share.js';
import { danceStop } from '../game/sbx/dance.js';
import { MILC, milEnter, milExit, milNearest, milStep } from '../game/sbx/mil.js';
import { milSound } from '../game/sbx/milbots.js';
import { GRUN } from '../game/oldmodes/runner.js';
import { GVS } from '../game/oldmodes/versus.js';
import { RCHASE } from '../game/oldmodes/chase.js';
import { init as pre_init } from '../game/boot/pre.js';
import { init as snd_init } from '../game/audio/snd.js';
import { init as state_init } from '../game/state.js';
import { init as runnermodels_init } from '../game/oldmodes/runnermodels.js';
import { init as facades_init } from '../game/world/facades.js';
import { init as toon_init } from '../game/render/toon.js';
import { init as sky_init } from '../game/render/sky.js';
import { init as transport_init } from '../game/net/transport.js';
import { init as lobby_init } from '../game/net/lobby.js';
import { init as rw_init } from '../game/world/rw.js';
import { init as cardamage_init } from '../game/vehicles/cardamage.js';
import { init as rfx_init } from '../game/render/rfx.js';
import { init as extras_init } from '../game/oldmodes/extras.js';
import { init as peopleglue_init } from '../game/chars/peopleglue.js';
import { init as quality_init } from '../game/ui/quality.js';
import { init as citycops_init } from '../game/play/citycops.js';
import { init as babushka_init } from '../game/oldmodes/babushka.js';
import { init as rwbridges_init } from '../game/world/rwbridges.js';
import { init as glue_init } from '../game/garage/glue.js';
import { init as core_init } from '../game/sbx/core.js';
import { init as shoot_init } from '../game/sbx/shoot.js';
import { init as hud_init } from '../game/sbx/hud.js';
import { init as dance_init } from '../game/sbx/dance.js';
import { init as mil_init } from '../game/sbx/mil.js';

export var carBtn, Game, RACE;
var menuEl, overEl, hudEl, sndBtn, downPt, lastTap, tapTimer, glc;
/* ================= ИГРА ================= */
export var DISTRICTS = ['Невский проспект', 'Купчино', 'Васильевский остров', 'Дворы-колодцы', 'Дворцовый мост', 'Девяткино', 'Парнас', 'Рубинштейна', 'Петроградка', 'Крестовский'];
export var LINES = ['ом-ном', 'это моё', 'ещё', '*жуёт*', 'вкусно', 'НОМ'];
export var CATCH = 'Я люблю наркотики';
var OB = { babka: { h: 1.25 }, samokat: { h: 1.3 }, kassa: { h: 1.15 }, courier: { h: 1.4 }, icicle: { h: 1.1 }, barrier: { h: 1.05 }, trap: { h: 0.45 }, post: { h: 1.1 } };
export var ENEMY_NAMES = { courier: 'НОВЫЙ ВРАГ: КУРЬЕР', kassa: 'НОВЫЙ ВРАГ: КАССИРША', icicle: 'НОВЫЙ ВРАГ: СОСУЛЬКИ', belaz: 'БЕЛАЗЫ! ЗАБИРАЙСЯ ПО ЛЕСТНИЦЕ', barrier: 'ОГРАЖДЕНИЕ: ПРЫГАЙ ↑', arch: 'РЕМОНТ: ПОДКАТ ↓' };
export var REASONS = {
  babka: 'Снёс бабушку с тележкой. У бабушки перелом, у Гегича - позор.',
  samokat: 'Сбит самокатчиком. Классика.',
  belaz: 'Размазало по решётке БелАЗа. Водитель даже не заметил.',
  guard: 'Споткнулся дважды - охрана догнала и скрутила.',
  courier: 'Влетел в курьера. Термокороб приземлился прямо на голову.',
  icicle: 'Сосулька с крыши. Гегич теперь экспонат Эрмитажа.',
  kassa: 'Кассирша спросила «Пакет нужен?» и упаковала Гегича целиком.',
  barrier: 'Врезался в ограждение. Надо было прыгать.',
  arch: 'Не сделал подкат под ремонтом.'
};

export var GEG, CAR, LIGHT, HEMI, GUARD;
var SHARED = [];
var MPOOL = [
  { k: 'packets', txt: 'Собери {n} пакетиков', ns: [60, 150, 300] },
  { k: 'flips', txt: 'Сделай {n} сальто', ns: [10, 25, 40] },
  { k: 'slides', txt: 'Сделай {n} подкатов', ns: [5, 12, 20] },
  { k: 'dist', txt: 'Пробеги {n} метров', ns: [400, 900, 1600] },
  { k: 'roof', txt: 'Пробеги {n} м по крышам БелАЗов', ns: [30, 80, 150] },
  { k: 'powers', txt: 'Подбери {n} способности', ns: [2, 4, 6] },
  { k: 'car', txt: 'Прокатись на Гегич-мобиле', ns: [1] },
  { k: 'vsWin', txt: 'Победи в онлайн-матче', ns: [1] },
  { k: 'netHits', txt: 'Попади сеткой в Гегича {n} раза (онлайн)', ns: [2, 3] },
  { k: 'trapHits', txt: 'Подставь охраннику ловушку {n} раза (онлайн)', ns: [2, 3] },
  { k: 'chWins', txt: 'Выиграй {n} состязания онлайн', ns: [1, 2] }
];
export var MS = { cur: [] };
export function newMission() {
  var used = MS.cur.map(function (m) { return m && m.k; }), opts = MPOOL.filter(function (p) { return used.indexOf(p.k) < 0; });
  var p = opts[Math.floor(Math.random() * opts.length)], n = p.ns[Math.floor(Math.random() * p.ns.length)];
  return { k: p.k, n: n, txt: p.txt.replace('{n}', n) };
}
export function missionVal(m, g) { if (m.k === 'packets') return g.packets; if (m.k === 'dist') return g.dist; return g.stat[m.k] || 0; }
export function saveMissions() { try { localStorage.setItem('gegich_missions', JSON.stringify(MS.cur.map(function (m) { return { k: m.k, n: m.n, txt: m.txt }; }))); } catch (e) {} }
export function loadMissions() {
  try { var s = JSON.parse(localStorage.getItem('gegich_missions') || 'null'); if (s && s.length === 3) MS.cur = s; } catch (e) {}
  while (MS.cur.length < 3) MS.cur.push(newMission());
  saveMissions();
}
export function renderMissions() {
  var g = Game.g;
  var html = '<div class="mt">ЗАДАНИЯ · награда: ключи от 2104</div>' + MS.cur.map(function (m) { m.done = false; var v = g && Game.screen === 'over' ? Math.min(m.n, Math.floor(missionVal(m, g))) : 0; return '<div class="mi"><span>' + m.txt + '</span><b><u style="width:' + (v / m.n * 100) + '%"></u></b></div>'; }).join('');
  $('missions').innerHTML = html; $('missions2').innerHTML = html;
}
export function flyCoin(it) {
  var v = new THREE.Vector3(it.x, it.y + 0.6, -it.z).project(camera);
  var x = (v.x + 1) / 2 * window.innerWidth, y = (1 - v.y) / 2 * window.innerHeight;
  var d = document.createElement('div'); d.className = 'fly'; d.style.left = x + 'px'; d.style.top = y + 'px';
  document.body.appendChild(d);
  var tgt = $('coinIcon').getBoundingClientRect();
  requestAnimationFrame(function () { d.style.transform = 'translate(' + (tgt.left + 6 - x) + 'px,' + (tgt.top + 6 - y) + 'px) scale(.6)'; d.style.opacity = 0.4; });
  setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 470);
}
export function updCar() { carBtn.innerHTML = '<b>ГЕГИЧ-МОБИЛЬ</b> ×' + Game.cars + '<span>двойной тап / E</span>'; carBtn.classList.toggle('empty', Game.cars <= 0); }
function raceRecText() { var s; try { s = JSON.parse(localStorage.getItem('gegich_race') || '{}'); } catch (e) { s = {}; } return 'твой счёт в гонках · за Жигу: ' + (s.gW || 0) + ' побед / ' + (s.gL || 0) + ' пораж. · за полицию: ' + (s.cW || 0) + ' / ' + (s.cL || 0); }
export function showLobby() {
  $('lobbyRec').textContent = raceRecText();
  if (!$('nickIn').value) $('nickIn').value = PROFILE.name() === 'Гость' ? '' : PROFILE.name();
  ['menu', 'over', 'vsOver'].forEach(function (id) { $(id).classList.add('hidden'); });
  $('lobby').classList.remove('hidden'); $('lobbyMain').classList.remove('hidden'); $('lobbyRoom').classList.add('hidden');
  lobbyStatus(''); Game.screen = 'menu';
}
export function setLobbyMode(m) {
  NET.mode = m;
  document.querySelectorAll('.msel').forEach(function (x) { x.classList.toggle('on', x.getAttribute('data-mode') === m); });
  var race = m === 'race';
  document.querySelectorAll('.rsel').forEach(function (b) { b.textContent = b.getAttribute('data-role') === 'gegich' ? (race ? 'ЖИГА' : 'ГЕГИЧ') : (race ? 'ПОЛИЦИЯ' : 'ОХРАНА'); });
  $('soloRaceBtn').classList.toggle('hidden', !race);
  if (NET.connected) renderPlayers();
}
function updSnd() { sndBtn.classList.toggle('off', !Snd.on); }

/* ---------- звук гонки ---------- */
/* ---------- звук гонки (этап 3.4): моторы, коробка, шины, ветер, нитро, сирены - синтез в src/audio/cars.js ---------- */
export var RA = {
  on: false, pk: 1, // pk - высота моторов и сирен (в замедлении ниже)
  start: function () {
    Snd.start(); if (!Snd.ctx || this.on) return; var c = Snd.ctx, i; this.on = true;
    var bus = this.bus = c.createGain(); bus.gain.value = 1; bus.connect(Snd.sfx);
    var low = QL.Q.id === 'low'; // на слабых телефонах голосов меньше
    this.eng = []; for (i = 0; i < (low ? 2 : 4); i++) this.eng.push(new EngineVoice(c, bus));
    this.sir = []; for (i = 0; i < (low ? 1 : 2); i++) this.sir.push(new SirenVoice(c, bus));
    this.sq = new SquealVoice(c, bus);
    this.wind = new NoiseVoice(c, bus, 'lowpass', 520, 0.6, 'highpass', 70);
    this.hiss = new NoiseVoice(c, bus, 'highpass', 2800, 0.7);
    this.lastU = c.currentTime; this.ign = 0; this.music = 0.28; this.nWas = false; this.thT = 0;
    Snd.music.gain.setTargetAtTime(0.28, c.currentTime, 0.4);
  },
  /* заводка на старте: Жига схватывает со второго раза, патрульные - с первого */
  ignite: function (car) {
    if (!this.on || !Snd.ctx || !car) return; var c = Snd.ctx; // контекст может ещё просыпаться (resume) - расписание сыграет после
    this.ign = starter(c, this.bus, c.currentTime + 0.2, car.role === 'gegich' ? 2 : 1, 0.05); this.eng[0].mute = true;
  },
  stop: function () {
    if (!this.on) return; this.on = false; var c = Snd.ctx, t = c.currentTime, bus = this.bus;
    this.eng.concat(this.sir, [this.sq, this.wind, this.hiss]).forEach(function (v) { v.stop(t); });
    setTimeout(function () { try { bus.disconnect(); } catch (e) { /* уже */ } }, 900);
    Snd.music.gain.setTargetAtTime(0.55, t, 0.4);
    try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) { /* нет синтеза речи */ }
  },
  /* мотор одной машины: обороты в передаче - как в коробке (gearAcc), у машин по сети и трафика - по скорости */
  drive: function (V, car, t, dt, vol, pan, dop) {
    var S = car.spec || car.spec0 || VSPEC.zhiga, I = engineInput(car, S, GEARS); V.profile(engineProfile(S));
    if (car._sg !== undefined && I.g > car._sg && vol > 0.004 && V.car === car) V.shift(t, vol);
    car._sg = I.g; V.car = car; I.vol = vol; I.pan = pan; I.dop = dop;
    if (V.update(t, I, dt)) car.popT = 0.08; // хлопок в выхлоп - вспышка у глушителя (placeModels)
  },
  update: function (R) {
    if (!this.on || !Snd.ok()) return;
    var c = Snd.ctx, t = c.currentTime, dt = t - this.lastU; if (dt < 1 / 40) return; this.lastU = t;
    var self = this, me = R.me, e = R.cam.matrixWorld.elements, rl = Math.hypot(e[0], e[2]) || 1, rx = e[0] / rl, rz = e[2] / rl;
    var L = { x: me.x, z: me.z, vx: me.foot ? 0 : me.vx, vz: me.foot ? 0 : me.vz }, end = R.ended, i;
    // свой мотор (после заводки)
    if (this.ign && t >= this.ign) { this.ign = 0; this.eng[0].mute = false; this.eng[0].flare(0.5); }
    if (me.mv && !end) milSound(this, R, t, dt); else this.drive(this.eng[0], me, t, dt, end || me.foot || me.sunk ? 0 : 0.065, 0, this.pk); // 10.3: свой мотор техники
    // чужие моторы: ближайшие машины гонки и одна из потока - громкость по расстоянию, панорама, Доплер
    var cand = [];
    R.list.forEach(function (o) { if (o === me || o.foot || !o.M || o.sunk) return; var sp = spatial(L, o, rx, rz); if (sp.gain > 0.02) cand.push({ c: o, sp: sp, v: 0.07 * sp.gain }); });
    var tb = null, td = 70; R.traffic.forEach(function (T) { if (T.stolen || T.wreck > 0) return; var d = Math.abs(T.x - me.x) + Math.abs(T.z - me.z); if (d < td) { td = d; tb = T; } });
    if (tb) {
      var tc = tb._snd || (tb._snd = { traf: true, thr: 0.35, hp: 100, spec: VSPEC[tb.m.userData.type] || VSPEC.zhiga });
      tc.x = tb.x; tc.z = tb.z; tc.vx = tb.vx; tc.vz = tb.vz; tc.vF = Math.hypot(tb.vx, tb.vz); tc.thr = tc.vF > 1 ? 0.35 : 0;
      var ts = spatial(L, tc, rx, rz); cand.push({ c: tc, sp: ts, v: 0.045 * ts.gain });
    }
    cand.sort(function (a, b) { return b.v - a.v; });
    for (i = 1; i < this.eng.length; i++) { var q = cand[i - 1]; if (q) this.drive(this.eng[i], q.c, t, dt, end ? 0 : q.v, q.sp.pan, q.sp.dop * this.pk); else this.eng[i].update(t, { rpm: 0, thr: 0, standing: true, vol: 0, hp: 100 }, dt); }
    // сирены: ближайшие патрульные; вой или быстрый «йелп» по экипажу, рядом - крякалка; после мегафона - «кря» как раньше
    var cops = [];
    R.list.forEach(function (o) { if (o.role === 'guard' && !o.foot && !(o.wreck > 0) && !o.sunk && !o.calm) { var d = Math.hypot(o.x - me.x, o.z - me.z); cops.push({ c: o, d: d }); if (o !== me && R.role !== 'guard' && d < 30 && !(o._kry > 0) && Math.random() < dt * 0.12) o._kry = 1; if (o._kry > 0) o._kry -= dt; } });
    cops.sort(function (a, b) { return a.d - b.d; });
    for (i = 0; i < this.sir.length; i++) {
      var k = cops[i], S2 = this.sir[i];
      if (!k || end) { S2.update(t, { mode: 'off', ph: 0, vol: 0 }); continue; }
      var own = k.c === me, sp2 = own ? { pan: 0, dop: 1, d: 0 } : spatial(L, k.c, rx, rz), ci = k.c.ci || 0;
      var mode = R.quack > 0 ? 'quack' : (k.c._kry > 0 ? 'kryak' : (ci % 2 || k.d < 40 ? 'yelp' : 'wail'));
      S2.update(t, { mode: mode, ph: R.t + ci * 1.37, vol: own ? 0.03 : 0.11 / Math.pow(1 + k.d / 40, 1.2), pan: sp2.pan, dop: sp2.dop * this.pk, dist: sp2.d });
    }
    // шины: занос, ручник, торможение в пол; ветер на скорости; шипение нитро
    var drv = !me.foot && !me.air && !(me.fly > 0) && !me.sunk && !end, vF = Math.abs(me.vF || 0), spd = Math.hypot(me.vx, me.vz);
    var sk = drv ? Math.max(clamp((me.slip - 3) / 7, 0, 1), me.hb && vF > 6 ? 0.5 : 0, me.brake > 0.5 && me.vF > 14 ? 0.45 : 0) * clamp(vF / 8, 0, 1) : 0;
    this.sq.update(t, sk, clamp((me.slip || 0) / 12, 0, 1), 0.08, 0);
    this.wind.update(t, me.foot || end ? 0 : Math.min(1, Math.pow(spd / 45, 2)) * 0.05 + (me.fly > 0 ? 0.03 : 0));
    var nit = !!me.nOn && !end; this.hiss.update(t, nit ? 0.035 : 0, nit ? 0.03 : 0.12); if (nit && !this.nWas) Snd.whoosh(); this.nWas = nit;
    // музыка тише в напряжённые моменты: полиция вплотную, идёт задержание, кузов при смерти
    var dc = 999; if (R.role === 'guard') { if (R.geg) dc = Math.hypot(R.geg.x - me.x, R.geg.z - me.z); } else if (cops[0]) dc = cops[0].d;
    var tense = clamp(Math.max((R.ar || 0) * 1.4, clamp(1 - dc / 45, 0, 1) * 0.7, me.hp < 30 ? 0.35 : 0), 0, 1), mg = (raceTrack.playing ? 0.03 : 0.28) * (1 - 0.55 * tense) * (1 - 0.94 * (R.dnK || 0)); // 10.1: песня танца глушит фон
    if (Math.abs(mg - this.music) > 0.004) { this.music = mg; Snd.music.gain.setTargetAtTime(mg, t, 0.5); }
  },
  /* бордюр, яма: глухой удар подвески */
  thump: function (k) { if (!Snd.ok()) return; var t = Snd.ctx.currentTime; if (t - this.thT < 0.15) return; this.thT = t; Snd.tone('sine', 70, t, 0.12, 0.2 * k, 400, Snd.sfx); Snd.nz(t, 0.05, 0.1 * k, 'lowpass', 600, Snd.sfx); },
  melody: function (k) {
    if (!Snd.ok()) return; var t = Snd.ctx.currentTime, M = pick([[76, 79, 83, 88, 83, 88], [72, 72, 79, 79, 84, 0, 79], [88, 86, 84, 83, 81, 79, 91], [79, 79, 79, 75, 82, 79, 75, 82, 79]]);
    for (var i = 0; i < M.length; i++) if (M[i]) { Snd.tone('square', 440 * Math.pow(2, (M[i] - 69) / 12), t + i * 0.1, 0.09, 0.09 * k, 5000, Snd.sfx); Snd.tone('square', 440 * Math.pow(2, (M[i] - 57) / 12), t + i * 0.1, 0.09, 0.05 * k, 3000, Snd.sfx); }
  },
  radio: function (k) { if (!Snd.ok()) return; var t = Snd.ctx.currentTime; Snd.tone('sine', 1900, t, 0.08, 0.06 * k, 8000, Snd.sfx); Snd.nz(t + 0.05, 0.25, 0.08 * k, 'bandpass', 1800, Snd.sfx); },
  bell: function () { if (!Snd.ok()) return; var t = Snd.ctx.currentTime; for (var i = 0; i < 6; i++) Snd.tone('triangle', 1568, t + i * 0.22, 0.2, 0.06, 9000, Snd.sfx); },
  pop: function () { if (!Snd.ok()) return; var t = Snd.ctx.currentTime; Snd.nz(t, 0.3, 0.4, 'highpass', 1200, Snd.sfx); Snd.tone('sawtooth', 90, t, 0.4, 0.15, 600, Snd.sfx); },
  splash: function () { if (!Snd.ok()) return; var t = Snd.ctx.currentTime; Snd.nz(t, 0.8, 0.45, 'lowpass', 1400, Snd.sfx); Snd.nz(t + 0.1, 0.5, 0.2, 'bandpass', 600, Snd.sfx); },
  boom: function (k) { if (!Snd.ok()) return; var t = Snd.ctx.currentTime; Snd.nz(t, 1.2, 0.7 * k, 'lowpass', 900, Snd.sfx); Snd.tone('sine', 55, t, 0.8, 0.4 * k, 300, Snd.sfx); Snd.nz(t, 0.3, 0.3 * k, 'highpass', 3000, Snd.sfx); },
  glass: function () { if (!Snd.ok()) return; var t = Snd.ctx.currentTime; for (var i = 0; i < 7; i++) Snd.tone('triangle', 2500 + Math.random() * 3000, t + i * 0.025, 0.08, 0.04, 12000, Snd.sfx); },
  shot: function (k) { if (!Snd.ok() || k < 0.03) return; var t = Snd.ctx.currentTime; Snd.nz(t, 0.06, 0.35 * k, 'bandpass', 1600, Snd.sfx); Snd.tone('square', 120, t, 0.05, 0.12 * k, 800, Snd.sfx); },
  ping: function () { if (!Snd.ok()) return; var t = Snd.ctx.currentTime; Snd.tone('triangle', 2200 + Math.random() * 800, t, 0.1, 0.06, 9000, Snd.sfx); },
  click: function () { if (!Snd.ok()) return; var t = Snd.ctx.currentTime; Snd.nz(t, 0.05, 0.3, 'highpass', 4000, Snd.sfx); Snd.tone('sine', 3000, t + 0.05, 0.15, 0.05, 9000, Snd.sfx); }
};
var RVOICE = null;
export function rSay(text, pitch, rate) {
  if (!Snd.on || PREF.voice < 0.02) return;
  // этап 5.4: запись голоса друга, если есть (src/assets/voice), иначе синтез
  var vu = voiceUrl(text); if (vu && Snd.ok() && voicePlay(Snd.ctx, Snd.sfx, vu, PREF.voice * 1.4, 1, voiceFx(text))) { try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) {} return; }
  try {
    if (window.speechSynthesis && window.SpeechSynthesisUtterance) {
      if (!RVOICE) { var vs = speechSynthesis.getVoices() || []; RVOICE = vs.filter(function (v) { return /ru/i.test(v.lang); })[0] || null; }
      var u = new SpeechSynthesisUtterance(text); u.lang = 'ru-RU'; if (RVOICE) u.voice = RVOICE; u.pitch = pitch; u.rate = rate; u.volume = PREF.voice;
      speechSynthesis.cancel(); speechSynthesis.speak(u); return;
    }
  } catch (e) {}
  if (Snd.ok()) { var t = Snd.ctx.currentTime; for (var i = 0; i < 8; i++) Snd.tone('square', 200 + Math.random() * 500 * pitch, t + i * 0.09, 0.08, 0.05, 2500, Snd.sfx); }
}

/* ---------- обратный отсчёт и управление ---------- */
export function raceCountdown(seed, roster, solo) {
  ['lobby', 'vsOver', 'menu', 'over', 'garage', 'tasks', 'rally', 'settings', 'benchRes'].forEach(function (id) { $(id).classList.add('hidden'); }); UI.garage = false;
  RACE.start(seed, roster, solo); var role = RACE.role, nc = RACE.cops.length;
  var cd = $('countdown'); cd.classList.remove('hidden');
  var n = 3;
  $('cdRole').textContent = RACE.coop ? 'ГОРОД ВМЕСТЕ: ИГРОКОВ ' + RACE.list.length + '. У КАЖДОГО СВОИ ЗАКАЗЫ И СВОЯ ПОЛИЦИЯ. СМЕНУ СДАЁШЬ В ПАУЗЕ' : RACE.mode === 'city' ? 'СВОБОДНЫЙ ГОРОД. РАЗВОЗИ ЗАКАЗЫ И НЕ ПОПАДАЙСЯ ПОЛИЦИИ. СМЕНУ СДАЁШЬ В ПАУЗЕ' : role === 'gegich' ? 'ТЫ - ЖИГА' + (nc > 1 ? ', ЗА ТОБОЙ ' + nc + ' ПАТРУЛЬКИ' : '') + '. ДОСТАВЬ ' + RACE_PK + ' ЗАКАЗОВ, ПРОДЕРЖИСЬ 3:00 ИЛИ СДЕЛАЙ ' + TASKS_WIN + ' ЗАДАНИЙ' : (nc > 1 ? 'ВАС ' + nc + ' ПОЛИЦЕЙСКИХ. ' : 'ТЫ - ПОЛИЦИЯ. ') + 'ПРИЖМИ ЖИГУ ИЛИ СДЕЛАЙ ' + TASKS_WIN + ' ЗАДАНИЙ';
  $('cdRole').style.color = role === 'gegich' ? '#D9261C' : '#2453FF';
  function step() {
    if (!RACE.active) { cd.classList.add('hidden'); return; }
    $('cdNum').textContent = n > 0 ? n : 'ПОЕХАЛИ!';
    $('cdNum').className = 'hd' + (n > 0 ? '' : ' go'); void $('cdNum').offsetWidth; $('cdNum').classList.add('pop');
    if (Snd.ok()) Snd.tone('square', n > 0 ? 660 : 990, Snd.ctx.currentTime, 0.18, 0.1, 5000, Snd.sfx);
    if (n <= 0) { setTimeout(function () { cd.classList.add('hidden'); RACE.go(); }, 350); return; }
    n--; setTimeout(step, 800);
  }
  step();
}
export function raceSolo(role) { goFullscreen(); Snd.start(); raceTrack.prime(); netReset(); NET.mode = 'race'; raceCountdown(Math.floor(Math.random() * 1e9), role || 'gegich', true); }
export function raceCity() { RACE.nextMode = 'city'; raceSolo('gegich'); } // этап 5.2: «Свободный город»
export function raceRally(id) { RACE.nextMode = 'rally'; RACE.rallyId = id || 'nevsky'; raceSolo('gegich'); } // этап 5.4: «Пакетное ралли»
var RKEYS = { KeyW: 'gas', ArrowUp: 'gas', KeyS: 'brake', ArrowDown: 'brake', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', Space: 'hb', ControlLeft: 'fire', ControlRight: 'fire', ShiftLeft: 'nitro', ShiftRight: 'nitro' };
/* =====================================================================
   v4: пешком и вид от первого лица, оружие, угон машин, прохожие с фразами,
   ядерка, автомойки, грузовые дропы, дискотека, радар, джойстик, коробка передач
   ===================================================================== */
export var VSPEC = VEH; // этап 3: машины трафика и угона - src/vehicles/specs.js (тип по номеру: vehType, цвет: vehCol)
// коробка передач - gearAcc в src/vehicles/drive.js (этап 3.3)
export var NPC_LINES = ['Гегич, верни долг!', 'Опять эти гонки...', 'Это что, Жига летит?!', 'Пышки сегодня свежие!', 'Ты куда без поворотника?!', 'Шаверма лучше пышек!', 'Полиция, он туда поехал!', 'Вася опять что-то раздаёт', 'Я блогер, сними меня!', 'Тише едешь - дальше будешь', 'А ну стой, я свидетель!', 'Мне на работу, а тут погоня', 'Кто разбил фонарь?!', 'Это ваш Гегич? Он должен мне 300 рублей', 'Слышал, на заправке моют бесплатно', 'Говорят, в парке дискотека', 'Не дави газон!', 'Купите семечки!', 'У меня кот в машине остался', 'Сегодня точно что-то бахнет', 'Красивая жига, продашь?', 'Опять менты всех гоняют', 'Я в кино снимаюсь, не мешай'];
export var NPC_SCREAM = ['АААА!', 'МАМОЧКИ!', 'УБИВАЮТ!', 'Я ВСЁ СНЯЛ НА ТЕЛЕФОН!', 'ПОЛИЦИЯ!!!', 'ОСТОРОЖНО!', 'МОЯ НОГА!', 'ТЫ ЧЁ, СЛЕПОЙ?!'];
var NPC_DRIVER = ['ЭЙ! МОЯ ЛАДА!', 'ВЕРНИ ТАЧКУ!', 'Я ЕЁ В КРЕДИТ БРАЛ!', 'ЛАДНО, ЗАБИРАЙ...', 'ГДЕ МОЯ ШАВЕРМА?!'];
var NPC_N = 34;

/* ---------- модели ---------- */
function buildCivCar(n) { var M = makeCarModel(vehType(n), { paint: vehCol(n), police: false, packet: false }); M.civ = n; return M; }
function raceCivModel(R, n) {
  var L = R.civPool[n] = R.civPool[n] || []; for (var i = 0; i < L.length; i++) if (!L[i].used) { L[i].used = true; R.resetModel(L[i]); L[i].root.visible = true; return L[i]; }
  var M = buildCivCar(n); M.used = true; R.scene.add(M.root); L.push(M); return M;
}
export function raceFreeModel(M) { if (M && M.civ !== undefined) { M.used = false; M.root.visible = false; } }
export function buildRacer(role) {
  // 9.2: игрок пешком без загруженных моделей - не рисуется (людей из фигур больше нет); с моделями - racePersonTick
  var g = new THREE.Group(), legs = [new THREE.Group(), new THREE.Group()], arms = [new THREE.Group(), new THREE.Group()];
  legs.concat(arms).forEach(function (o) { g.add(o); });
  return { root: g, legs: legs, arms: arms, ph: 0 };
}

/* ---------- подготовка ---------- */
function race3Prepare(R) {
  var sc = R.scene; R.civPool = {}; R.person = {};
  /* прохожие: 3 инстанс-меша на всех */
  var torsoG = geoMerge([{ geo: RBox(0.5, 0.68, 0.3, 0.06), y: 1.15 }, { geo: boxG(0.13, 0.58, 0.13), x: -0.33, y: 1.12 }, { geo: boxG(0.13, 0.58, 0.13), x: 0.33, y: 1.12 }]);
  var headG = geoMerge([{ geo: SphG(0.19, 10, 8), y: 1.68 }, { geo: boxG(0.36, 0.1, 0.36), y: 1.84 }]), legG = geoMerge([{ geo: boxG(0.17, 0.82, 0.19), y: -0.41 }]);
  R.npcT = new THREE.InstancedMesh(torsoG, mat('#ffffff'), NPC_N); R.npcH = new THREE.InstancedMesh(headG, mat('#ffffff'), NPC_N); R.npcL = new THREE.InstancedMesh(legG, mat('#ffffff'), NPC_N * 2);
  var shirts = ['#e63946', '#2a9d8f', '#e9c46a', '#577590', '#f4a261', '#9b5de5', '#f15bb5', '#00bbf9', '#ffffff', '#3d405b'], pants = ['#1d3557', '#2b2d35', '#6b4f33', '#3d405b', '#1d1f26'], heads = ['#f1c27d', '#e0ac69', '#c68642', '#8d5524'], C = new THREE.Color();
  for (var i = 0; i < NPC_N; i++) {
    R.npcT.setColorAt(i, C.set(shirts[i % shirts.length])); R.npcH.setColorAt(i, C.set(heads[i % heads.length]));
    R.npcL.setColorAt(i * 2, C.set(pants[i % pants.length])); R.npcL.setColorAt(i * 2 + 1, C.set(pants[i % pants.length]));
  }
  [R.npcT, R.npcH, R.npcL].forEach(function (m) { m.castShadow = true; m.frustumCulled = false; sc.add(m); });
  R.say = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthTest: false })); R.say.scale.set(5.2, 1.3, 1); R.say.visible = false; R.say.renderOrder = 10; sc.add(R.say);
  /* трассеры */
  R.trc = []; for (i = 0; i < 24; i++) { var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3)); var l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: '#ffe08a', transparent: true, opacity: 0 })); l.frustumCulled = false; l.visible = false; sc.add(l); R.trc.push({ l: l, t: 0 }); }
  R.muz = glow('#ffd27a', 2.2, sc, 0, null, true);
  /* ствол в руках для вида от первого лица */
  R.fpGun = new THREE.Group(); rbox(0.09, 0.12, 0.55, 0.03, mat('#2b2d35'), 0, 0, -0.25, R.fpGun); rbox(0.08, 0.2, 0.12, 0.02, mat('#3a3d48'), 0, -0.13, -0.02, R.fpGun); rbox(0.12, 0.12, 0.2, 0.03, mat('#f1c27d'), 0.02, -0.17, 0.08, R.fpGun);
  R.fpGun.position.set(0.28, -0.26, -0.55); R.cam.add(R.fpGun); sc.add(R.cam); R.fpGun.visible = false;
  /* автомойки */
  R.wash = (RW.washSpots || [[95, -205], [100, 205]]).map(function (p) {
    var g = new THREE.Group(); g.position.set(p[0], 0, p[1]); sc.add(g);
    for (var s = -1; s <= 1; s += 2) { rbox(0.5, 4.2, 9, 0.1, mat('#d8dde4'), s * 3.8, 2.1, 0, g); rwBox(p[0] + s * 3.8 - 0.3, p[1] - 4.5, p[0] + s * 3.8 + 0.3, p[1] + 4.5, 'wall', 4.2); }
    rbox(8.2, 0.4, 9.2, 0.1, mat('#1f8fd1'), 0, 4.4, 0, g);
    var sg = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.1), new THREE.MeshBasicMaterial({ map: textTex(['АВТОМОЙКА · РЕМОНТ'], '#1f8fd1', '#ffffff', 512, 96, 40), side: THREE.DoubleSide })); sg.position.set(0, 5.2, -4.6); g.add(sg);
    var br = []; for (s = -1; s <= 1; s += 2) { var b = mesh(CylG(0.7, 0.7, 3.4, 12), mat('#5cc8ff', { emissive: '#1a4a8a', emissiveIntensity: 0.6 }), s * 2.6, 1.8, 0, g); br.push(b); }
    return { x: p[0], z: p[1], g: g, br: br, cd: 0 };
  });
  bridgePrep(R); // этап 5.4: крылья разводных мостов
  // этап 5.4: шаверма-ларьки - одна склеенная модель на все (экземпляры), ремонт и еда для пешего Гегича
  R.shawa = []; var SP = RW.shawaSpots || [];
  if (SP.length) {
    var KG = shawaGeo(), KM = carM().body, KI = new THREE.InstancedMesh(KG, KM, SP.length), KS = new THREE.InstancedMesh(new THREE.PlaneGeometry(2.6, 0.62), new THREE.MeshBasicMaterial({ map: textTex(['ШАВЕРМА 24/7'], '#c4161c', '#ffe9b0', 512, 120, 50), toneMapped: false }), SP.length * 2);
    var KQ = new THREE.Object3D();
    SP.forEach(function (p, i) {
      var rp = rwRoadNearPt(p[0], p[1]) || [p[0], p[1] + 1], a = Math.atan2(rp[0] - p[0], rp[1] - p[1]), y = rwBaseY(p[0], p[1]); // окошком к дороге
      KQ.position.set(p[0], y, p[1]); KQ.rotation.set(0, a, 0); KQ.updateMatrix(); KI.setMatrixAt(i, KQ.matrix);
      for (var k = 0; k < 2; k++) { var sg = new THREE.Object3D(); sg.position.set(0, 2.72, k ? -1.03 : 1.03); sg.rotation.y = k ? Math.PI : 0; KQ.add(sg); KQ.updateMatrixWorld(true); KS.setMatrixAt(i * 2 + k, sg.matrixWorld); KQ.remove(sg); }
      var c = Math.cos(a), sn = Math.sin(a); rwSeg(p[0] - c * 1.3, p[1] + sn * 1.3, p[0] + c * 1.3, p[1] - sn * 1.3, 1.05, 'wall', 2.6);
      R.shawa.push({ x: p[0], z: p[1], y: y, a: a, cd: 0 });
    });
    KI.castShadow = !!QL.Q.p.shadows; KI.receiveShadow = true; sc.add(KI); sc.add(KS); R.shawaM = KI;
  }
  /* дискотека на площади */
  var dx = RW.discoSpot ? RW.discoSpot[0] : -95, dz = RW.discoSpot ? RW.discoSpot[1] : 0; R.disco = { x: dx, z: dz, w: 30, d: 18 };
  R.discoTiles = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.9, 1.9), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.75 }), 15 * 9);
  var M4 = new THREE.Matrix4(); for (i = 0; i < 15 * 9; i++) { M4.makeRotationX(-Math.PI / 2); M4.setPosition(dx - 14 + (i % 15) * 2, 0.16 + (RW.spb ? SPB_SW : 0), dz - 8 + Math.floor(i / 15) * 2); R.discoTiles.setMatrixAt(i, M4); R.discoTiles.setColorAt(i, C.setHSL(i * 0.13 % 1, 1, 0.55)); }
  sc.add(R.discoTiles);
  R.discoBall = mesh(SphG(1.4, 16, 12), new THREE.MeshPhongMaterial({ color: '#dfe6f0', emissive: '#4a4a6a', shininess: 200, flatShading: true }), dx, 10, dz, sc);
  R.discoBeams = []; for (i = 0; i < 4; i++) { var cb = new THREE.Mesh(new THREE.ConeGeometry(3.5, 10, 16, 1, true), new THREE.MeshBasicMaterial({ color: '#ff4fd8', transparent: true, opacity: 0.18, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); cb.position.set(dx, 5, dz); sc.add(cb); R.discoBeams.push(cb); }
  var ds = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.6), new THREE.MeshBasicMaterial({ map: textTex(['ДИСКОТЕКА «У ГЕГИЧА»'], '#9b5de5', '#ffffff', 512, 96, 40), side: THREE.DoubleSide })); ds.position.set(dx, 7.4, dz - 9.5); sc.add(ds);
  /* грузовой дроп */
  var dg = R.dropM = new THREE.Group(); rbox(1.6, 1.6, 1.6, 0.1, mat('#6b8e23'), 0, 0.8, 0, dg); rbox(1.7, 0.2, 1.7, 0.05, mat('#ffd23f'), 0, 1.2, 0, dg);
  var can = new THREE.Mesh(new THREE.SphereGeometry(4, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat('#ff5a5f', { side: THREE.DoubleSide })); can.position.y = 7; can.scale.y = 0.6; dg.add(can); dg.userData.can = can;
  for (i = 0; i < 4; i++) { var a = i / 4 * Math.PI * 2, st = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 6.2, 4), mat('#eeeeee')); st.position.set(Math.cos(a) * 1.9, 4.2, Math.sin(a) * 1.9); st.rotation.set(Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3); dg.add(st); }
  dg.visible = false; sc.add(dg);
  R.nukes = []; R.clouds = []; R.fakes = []; R.parked = [];
  R.parkedCars.forEach(function (P) { P.m0 = P.m; });
}

/* ---------- этап 2.5: Петербург - надписи «где я» и самолётики с Дома Зингера ---------- */
var PLANE_GEO = null;
function planeMesh() {
  if (!PLANE_GEO) {
    PLANE_GEO = new THREE.BufferGeometry(); // сложенная купюра: два крыла и киль, нос - вперёд (-z)
    PLANE_GEO.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.75, -0.55, 0.05, 0.45, 0, 0, 0.45, 0, 0, -0.75, 0, 0, 0.45, 0.55, 0.05, 0.45, 0, 0, -0.75, 0, -0.18, 0.45, 0, 0, 0.45], 3));
    PLANE_GEO.computeVertexNormals();
  }
  var g = new THREE.Group(), m = new THREE.Mesh(PLANE_GEO, new THREE.MeshBasicMaterial({ color: '#ffb47a', side: THREE.DoubleSide }));
  m.scale.setScalar(1.5); g.add(m);
  var gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: '#ffcf7a', transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending })); gl.scale.set(3.2, 3.2, 1); g.add(gl);
  return g;
}
function raceSpbStart(R) {
  R.place = { t: 0, seen: {} };
  if (R.planes) R.planes.forEach(function (P) { R.scene.remove(P.g); });
  R.planes = []; R.planeT = 10 + Math.random() * 10; R.planeN = 0;
}
export function raceSpbTick(R, dt) {
  var me = R.me, S = RW.spb; if (!me || !S || R.frozen) return;
  var P = R.place; P.t -= dt;
  if (P.t <= 0 && S.places) { P.t = 0.6; S.places.forEach(function (p) { if (!P.seen[p.n] && Math.hypot(me.x - p.x, me.z - p.z) < p.r) { P.seen[p.n] = 1; R.toast('📍 ' + p.n, '#7bdff2'); } }); }
  var sg = S.singer; if (!sg) return;
  // из окна Дома Зингера время от времени вылетает бумажный самолётик-пятитысячная и садится на Невский
  if (Math.hypot(me.x - sg.x, me.z - sg.z) < 260 && R.planeN < 3 && R.planes.length < 2 && (R.planeT -= dt) <= 0) {
    R.planeT = 24 + Math.random() * 16; R.planeN++;
    var vi = rwNearV(sg.x + rnd(-45, 45), sg.z + rnd(-45, 45), function (v) { return !rwInWater(v.x, v.z) && !v.round; }), v = RW.gv[vi];
    var g = planeMesh(); g.position.set(sg.x, sg.y, sg.z); R.scene.add(g);
    R.planes.push({ g: g, x0: sg.x, z0: sg.z, x1: v.x + rnd(-3, 3), z1: v.z + rnd(-3, 3), t: 0, T: 7 + Math.random() * 2, life: 30, ph: Math.random() * 6 });
    if (!P.seen.plane) { P.seen.plane = 1; R.toast('🛩 ИЗ ОКНА ДОМА ЗИНГЕРА ЛЕТЯТ ПЯТИТЫСЯЧНЫЕ - ЛОВИ!', '#ffd23f'); }
  }
  for (var i = R.planes.length - 1; i >= 0; i--) {
    var Q = R.planes[i], u = Math.min(1, Q.t / Q.T), e = u * u * (3 - 2 * u), rr = 7 * (1 - u), an = Q.ph + u * Math.PI * 5;
    Q.t += dt;
    var x = Q.x0 + (Q.x1 - Q.x0) * e + Math.cos(an) * rr, z = Q.z0 + (Q.z1 - Q.z0) * e + Math.sin(an) * rr, y = u < 1 ? 0.35 + (sg.y - 0.35) * Math.pow(1 - u, 1.25) : 0.35 + Math.sin(R.t * 3 + Q.ph) * 0.06;
    var dx = x - Q.g.position.x, dz = z - Q.g.position.z;
    if (u < 1 && (dx || dz)) { Q.g.rotation.set(0, Math.atan2(-dx, -dz), 0); Q.g.children[0].rotation.z = -0.6 * Math.sin(an); } else if (u >= 1) { Q.g.children[0].rotation.z = 0; Q.life -= dt; }
    Q.g.position.set(x, y, z);
    var reach = me.foot ? 1.6 : 3.2;
    if (y < 3.5 && Math.hypot(me.x - x, me.z - z) < reach) {
      R.stat('plane', 1); Snd.coin(); hap('medium'); playEvent(R, 'plane');
      R.toast('💸 +5000 ₽ - САМОЛЁТИК ПОЙМАН!', '#ffd23f');
      R.fx.emit('spark', x, y + 0.5, z, '#ffd27a', 16, 4, 0.6, 2);
      R.scene.remove(Q.g); R.planes.splice(i, 1); continue;
    }
    if (Q.life <= 0) { R.scene.remove(Q.g); R.planes.splice(i, 1); }
  }
}

/* ---------- старт заезда ---------- */
function race3Start(R) {
  if (RW.spb) raceSpbStart(R);
  R.list.forEach(function (c) { c.airX = c.airZ = undefined; c.M0 = c.M; c.vm = 'own'; c.foot = false; c.gear = 0; c.rpm = 0; c.spec = null; });
  (R.parked || []).forEach(function (P) { if (P.M.civ !== undefined) raceFreeModel(P.M); else P.M.root.visible = false; }); R.parked = [];
  for (var k in R.civPool) R.civPool[k].forEach(function (M) { raceFreeModel(M); });
  for (k in R.person) R.person[k].root.visible = false;
  R.parkedCars.forEach(function (P) { P.m.visible = true; P.box.h = 1.6; P.taken = false; });
  R.nukes.forEach(function (N) { R.scene.remove(N.g); }); R.nukes = []; if (R.nukeFx) R.nukeFx.reset(); R.clouds.forEach(function (c) { R.scene.remove(c.g); }); R.clouds = []; R.fakes = [];
  R.gun = { mag: 24, max: 24, rel: 0, cd: 0, res: 24 }; /* этап 5.5: магазин и запас; запас пополняют ящики «?» */ R.firing = false; R.mouseFire = false; R.footYaw = 0; R.footPitch = 0; R.trBuf = []; R.trT = 0; R.discoT = 0; R.discoPts = 0;
  R.drop = { k: -1, on: false, taken: {} }; R.dropM.visible = false; R.sayT = 0; R.wastedT = 0;
  R.npcs = []; for (var i = 0; i < (R.crowd ? R.npcCap : NPC_N); i++) R.npcs.push({ st: 'off', x: 0, y: 0, z: 0, yaw: 0, ph: Math.random() * 6, fall: 0, sayCd: 0, look: R.crowd ? npcLook(i) : null, clip: 'walk', at: Math.random() * 3, w2: 0 });
  for (var k2 in R.person) { var Pp = R.person[k2]; if (Pp.rider) { Pp.rider.mode = 'car'; Pp.foot = false; Pp.root.visible = false; } }
  document.body.classList.remove('onfoot', 'disco'); document.body.classList.add('racing'); $('rWasted').classList.remove('on'); R.flashN = 0; $('rNuke').style.opacity = 0;
  if (!$('rGear')) { var gb = document.createElement('b'); gb.id = 'rGear'; $('rSpeed').appendChild(gb); }
}

/* ---------- ввод ---------- */
function race3Key(c) {
  var R = RACE;
  if (R.sbx && sbxKey(R, c)) return true; // этап 8
  if (c === 'KeyG') { raceDoor(R); return true; }
  if (c === 'KeyV' || c === 'KeyC') { R.camMode = (R.camMode + 1) % 3; R.camPos = null; return true; }
  if (c === 'KeyX') { R.ability(R.me, 2); return true; }
  return false;
}
function raceLook(dx, dy) {
  var R = RACE;
  if (R.me && R.me.foot) { R.footYaw -= dx * 0.0032; R.footPitch = clamp(R.footPitch - dy * 0.0026, -0.9, 0.8); }
  else if (R.camMode === 2) { R.camYaw -= dx * 0.003; R.fpPitch = clamp((R.fpPitch || 0) - dy * 0.0024, -0.6, 0.5); R.camIdle = 0; }
  else { R.camYaw -= dx * 0.005; R.camIdle = 0; }
}

/* ---------- выйти / сесть / угнать ---------- */
export function raceDoor(R) {
  if (R.me && R.me.dance) danceStop(R); // 10.1
  var me = R.me; if (!R.active || R.frozen || R.ended || me.wreck > 0 || me.sunk) return;
  if (me.pass) { sbxUnboard(R); return; } // 9.9: пассажир выходит
  if (me.mv) { milExit(R); return; } // 10.3
  if (me.foot && R.sbx) { var mlv = milNearest(R); if (mlv) { milEnter(R, mlv); return; } } // 10.3: танк, вертолёт, самолёт
  if (me.foot && R.sbx && R.coop) { var pal = sbxPalCar(R, 5.5); if (pal) { sbxBoard(R, pal); return; } } // 9.9: к другу в машину - пассажиром
  if (!me.foot) {
    if (Math.hypot(me.vx, me.vz) > 6) { R.toast('СНАЧАЛА ОСТАНОВИСЬ', '#aab0bc'); return; }
    if (me.fly > 0 || me.air) return;
    R.parked.push({ M: me.M, spec: me.spec, key: me.vm, hp: me.hp, x: me.x, z: me.z, a: me.a, own: me.vm === 'own' });
    me.pv = [Math.round(me.x * 10) / 10, Math.round(me.z * 10) / 10, Math.round(me.a * 100) / 100];
    var rx = Math.cos(me.a), rz = -Math.sin(me.a), ex = me.x - rx * 2.1, ez = me.z - rz * 2.1;
    if (rwInWater(ex, ez) || rwInBuilding(ex, ez, 0.5)) { ex = me.x + rx * 2.1; ez = me.z + rz * 2.1; }
    me.foot = true; me.M = null; me.x = ex; me.z = ez; me.vx = me.vz = 0; me.vF = 0; me.hpCar = me.hp; me.hp = me.hpFoot || 100; me.down = 0;
    R.footYaw = me.a; R.footPitch = 0; R.camPos = null; document.body.classList.add('onfoot'); RA.click(); if (R.crowd) me.door = 0.75;
    R.toast(IS_TOUCH ? 'вышел: садись или угоняй тачку рядом' : 'вышел: G - сесть или угнать тачку', '#d6d9e0'); return;
  }
  var best = null, bd = 5.2;
  R.parked.forEach(function (P) { var d = Math.hypot(P.x - me.x, P.z - me.z); if (d < bd) { bd = d; best = { k: 'park', P: P }; } });
  R.traffic.forEach(function (T, i) { if (T.stolen || T.wreck > 0) return; var d = Math.hypot(T.x - me.x, T.z - me.z); if (d < bd) { bd = d; best = { k: 'traf', T: T, i: i }; } });
  R.parkedCars.forEach(function (P, i) { if (P.taken) return; var d = Math.hypot(P.x - me.x, P.z - me.z); if (d < bd) { bd = d; best = { k: 'pc', P: P, i: i }; } });
  if (!best) { R.toast('РЯДОМ НЕТ МАШИНЫ', '#aab0bc'); return; }
  me.hpFoot = me.hp;
  if (best.k === 'park') { var P = best.P; R.parked.splice(R.parked.indexOf(P), 1); me.M = P.M; me.spec = P.spec; me.vm = P.key; me.hp = P.hp; me.x = P.x; me.z = P.z; me.a = P.a; }
  else if (best.k === 'traf') {
    var T = best.T; T.stolen = true; T.mine = true; T.m.visible = false; me.M = raceCivModel(R, T.n); me.spec = VSPEC[vehType(T.n)]; me.vm = 'c' + T.n; me.hp = 100; me.x = T.x; me.z = T.z; me.a = T.m.rotation.y;
    if (!R.solo) netSend({ t: 'rsteal', ti: best.i }); R.stat('steal', 1); if (R.city) cityOffense(R, 'steal');
    raceNpcSpawn(R, T.x + Math.cos(me.a) * 2.4, T.z - Math.sin(me.a) * 2.4, 'flee', pick(NPC_DRIVER));
    R.toast('УГНАЛ: ' + me.spec.n + '!', '#ffd23f');
  } else {
    var Q = best.P; Q.taken = true; Q.m.visible = false; Q.box.h = 0.01; me.M = raceCivModel(R, Q.n); me.spec = VSPEC[vehType(Q.n)]; me.vm = 'c' + Q.n; me.hp = 100; me.x = Q.x; me.z = Q.z; me.a = Q.a;
    if (!R.solo) netSend({ t: 'rsteal', pi: best.i }); R.stat('steal', 1); R.toast('УГНАЛ С ПАРКОВКИ: ' + me.spec.n + '!', '#ffd23f');
  }
  me.foot = false; me.pv = null; me.vx = me.vz = 0; me.vF = 0; me.y = rwGroundH(me.x, me.z, 0); me.gear = 0; me.air = false; me.w = 0; me.roll = me.pitch = me.rollV = me.pitchV = 0;
  R.camA = me.a; R.camPos = null; document.body.classList.remove('onfoot'); if (document.pointerLockElement && R.camMode !== 2) try { document.exitPointerLock(); } catch (e) {}
  if (R.crowd) me.door = 0.55;
  RA.click(); Snd.honk();
}
export function race3RemoteModel(R, o, vm) {
  if (o.M && o.M !== o.M0) raceFreeModel(o.M);
  o.vm = vm;
  if (vm === 'own') o.M = o.M0; else { var n = +vm.slice(1); o.M = raceCivModel(R, n); o.spec = VSPEC[vehType(n)]; }
}

/* ---------- пешком ---------- */
function raceFootStep(R, p, inp, dt) {
  var yaw = p.local ? R.footYaw : p.a, fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
  var mx = inp.mx || 0, mz = inp.mz || 0, l = Math.hypot(mx, mz); if (l > 1) { mx /= l; mz /= l; }
  if (p.local && p.dance && (l > 0.2 || inp.jump)) danceStop(R); // 10.1: пошёл - танец кончился
  if (p.down > 0) { p.down -= dt; mx = mz = 0; }
  if (p.door > 0) mx = mz = 0;
  var sp = 7;
  if (R.sbx && p.local) { var aimS = R.aimHeld || (R.firing && R.ars && R.ars.w.kind !== 'melee'), spr = !!inp.nitro || (IS_TOUCH && l > 0.97 && !aimS); sp = aimS ? 3.1 : spr ? 7.3 : 4.6; if (R.ars && R.ars.mel) sp *= R.ars.mel.heavy ? 0.15 : 0.45; p.sprint = spr && !aimS; if (inp.jump) sbxJump(R, p); } // этап 8: шаг, бег, рывок, прыжок
  var tvx = (fx * mz + rx * mx) * sp, tvz = (fz * mz + rz * mx) * sp, k = Math.min(1, dt * 10);
  p.vx += (tvx - p.vx) * k; p.vz += (tvz - p.vz) * k;
  var nx = p.x + p.vx * dt, nz = p.z + p.vz * dt, r = 0.45;
  if (rwInWater(nx, nz)) { nx = p.x; nz = p.z; p.vx = p.vz = 0; }
  var L = rwQuery(nx, nz, r + 1);
  for (var i = 0; i < L.length; i++) {
    var c = L[i]; if (p.y > (c.h || 99) - 0.4 || p.y + 1.7 < (c.y0 || 0) || c.plat && p.y >= c.h - 0.8) continue;
    if (c.box) { var qx = clamp(nx, c.x0, c.x1), qz = clamp(nz, c.z0, c.z1), dx = nx - qx, dz = nz - qz, d = Math.hypot(dx, dz); if (d < r) { if (d < 1e-4) { nx = p.x; nz = p.z; } else { nx = qx + dx / d * r; nz = qz + dz / d * r; } } }
    else if (c.seg) { var sh = rwSegHit(c, nx, nz, r); if (sh) { nx += sh.nx * sh.pen; nz += sh.nz * sh.pen; } }
    else { var ex = nx - c.x, ez = nz - c.z, e = Math.hypot(ex, ez); if (e < c.r + r) { if (e < 1e-4) { ex = 1; e = 1; } nx = c.x + ex / e * (c.r + r); nz = c.z + ez / e * (c.r + r); } }
  }
  for (var mq = 0; mq < MILC.length; mq++) { var MQ = MILC[mq]; if (p.y > MQ.h - 0.3 || p.y + 1.7 < MQ.y0) continue; var mqx = nx - MQ.x, mqz = nz - MQ.z, mqd = Math.hypot(mqx, mqz); if (mqd < MQ.r + r) { if (mqd < 1e-4) { mqx = 1; mqd = 1; } nx = MQ.x + mqx / mqd * (MQ.r + r); nz = MQ.z + mqz / mqd * (MQ.r + r); } } // 12: сквозь технику не пройти
  var h = rwGroundH(nx, nz, p.y);
  if (h - p.y > 0.7) { nx = p.x; nz = p.z; h = rwGroundH(nx, nz, p.y); }
  p.x = nx; p.z = nz;
  if (h < p.y - 0.05 || (p.jmp && p.vy > 0)) { p.vy = (p.vy || 0) - 22 * dt; var ny = p.y + p.vy * dt; if (ny <= h) { var lv = p.vy; p.y = h; p.vy = 0; if (p.jmp && R.sbx) sbxLand(R, p, lv); } else p.y = ny; } else { if (p.jmp && R.sbx) sbxLand(R, p, p.vy || 0); p.y = h; p.vy = 0; }
  if (p.y < -0.6 && rwInWater(p.x, p.z)) { p.y = 0; }
  var s = Math.hypot(p.vx, p.vz); p.vF = s; p.walk = (p.walk || 0) + s * dt * 1.7;
  if (p.local && R.sbx) { var comb = R.aimHeld || R.sbCombatT > 0; if (R.camMode === 2) p.a = yaw; else if (comb) { var dA = yaw - p.a; while (dA > Math.PI) dA -= Math.PI * 2; while (dA < -Math.PI) dA += Math.PI * 2; p.a += dA * Math.min(1, dt * 11); } else if (s > 0.5) { var wa2 = Math.atan2(-p.vx, -p.vz), da2 = wa2 - p.a; while (da2 > Math.PI) da2 -= Math.PI * 2; while (da2 < -Math.PI) da2 += Math.PI * 2; p.a += da2 * Math.min(1, dt * 10); } }
  else if (p.local) { if (R.firing || R.camMode === 2) p.a = yaw; else if (s > 0.5) { var wa = Math.atan2(-p.vx, -p.vz), da = wa - p.a; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2; p.a += da * Math.min(1, dt * 12); } }
}
export function raceFootHurt(R, p, amt, why) {
  if (R.sbx) { sbxHurt(R, p, amt, why); return; } // этап 8: броня, больница
  if (!p.local || p.wasted) return;
  p.hp -= amt; p.lastDmg = R.t; $('rDmg').classList.add('on'); setTimeout(function () { $('rDmg').classList.remove('on'); }, 180);
  if (p.hp <= 0) {
    p.wasted = true; p.hp = 0; $('rWasted').classList.add('on'); Snd.die(); R.toast(why === 'car' ? 'ТЕБЯ СБИЛИ!' : 'ТЕБЯ ПОДСТРЕЛИЛИ!', '#D9261C', 'b');
    setTimeout(function () {
      $('rWasted').classList.remove('on'); p.wasted = false; if (!R.active || !p.foot) return;
      var own = R.parked.filter(function (P) { return P.own; })[0];
      if (own) { R.parked.splice(R.parked.indexOf(own), 1); p.M = own.M; p.spec = own.spec; p.vm = 'own'; p.x = own.x; p.z = own.z; p.a = own.a; }
      else { p.M = p.M0; p.spec = null; p.vm = 'own'; p.M.root.visible = true; R.respawn(p); }
      p.foot = false; p.hp = 70; p.hpFoot = 100; p.pv = null; p.vx = p.vz = 0; p.y = rwGroundH(p.x, p.z, 0); p.gear = 0; R.camPos = null; document.body.classList.remove('onfoot');
    }, 2200);
  }
}

/* ---------- стрельба ---------- */
export function raceFire(R, dt) {
  var G = R.gun, me = R.me;
  if (G.cd > 0) G.cd -= dt;
  if (G.rel > 0) { G.rel -= dt; if (G.rel <= 0) { var take = Math.min(G.max, G.res || 0); G.mag = take; G.res -= take; RA.click(); } }
  R.firing = !!(R.keys.fire || R.tc.fire || R.mouseFire);
  if (!R.firing || G.cd > 0 || G.rel > 0 || R.frozen || R.ended || me.wreck > 0 || me.sunk || me.wasted || (me.foot && me.down > 0)) return;
  if (G.mag <= 0) { if (!(R.cd.noAmmo > 0)) { R.cd.noAmmo = 3; R.toast('ПАТРОНЫ КОНЧИЛИСЬ - ищи ящики «?»', '#aab0bc'); RA.click(); } return; }
  G.cd = 0.11; G.mag--; if (G.mag <= 0) { if ((G.res || 0) > 0) { G.rel = 1.7; R.toast('ПЕРЕЗАРЯДКА...', '#aab0bc'); } else R.toast('ПОСЛЕДНИЙ МАГАЗИН КОНЧИЛСЯ', '#aab0bc'); }
  if (R.city) cityOffense(R, 'shoot');
  var cam = R.cam, dir = new THREE.Vector3(); cam.getWorldDirection(dir);
  var ox = me.x, oy = me.y + (me.foot ? 1.45 : 1.35), oz = me.z, Pm = R.person[me.id];
  var gunHero = me.foot && R.camMode !== 2 && Pm && Pm.hero;
  if (gunHero) { var mw = Pm.hero.muzzle.getWorldPosition(new THREE.Vector3()); ox = mw.x; oy = mw.y; oz = mw.z; Pm.hero.shot(); } R.gunT = 0.9;
  if (!me.foot && R.camMode !== 2) dir.set(-Math.sin(me.a), 0.02, -Math.cos(me.a));
  if (!me.foot) { ox += -Math.sin(me.a) * 1.2; oz += -Math.cos(me.a) * 1.2; }
  var T = [];
  R.list.forEach(function (c) { if (c === me || c.role === me.role || c.wreck > 0 || c.sunk) return; T.push({ x: c.x, y: c.y + (c.foot ? 1.1 : 0.9), z: c.z, r: c.foot ? 0.6 : 1.8, k: 'car', o: c }); });
  R.traffic.forEach(function (Tc) { if (!Tc.stolen && Tc.wreck <= 0) T.push({ x: Tc.x, y: 0.9, z: Tc.z, r: 1.8, k: 'traf', o: Tc }); });
  R.npcs.forEach(function (n) { if (n.st === 'walk' || n.st === 'flee' || n.st === 'stand') T.push({ x: n.x, y: n.y + 1.1, z: n.z, r: 0.6, k: 'npc', o: n }); });
  R.sh.forEach(function (s) { if (s.st !== 'down') T.push({ x: s.M.root.position.x, y: s.y + 1.2, z: s.M.root.position.z, r: 0.7, k: 'band', o: s }); });
  var cone = IS_TOUCH ? 0.955 : 0.988, best = null, bdot = cone;
  T.forEach(function (t) { var vx = t.x - ox, vy = t.y - oy, vz = t.z - oz, d = Math.hypot(vx, vy, vz); if (d > 140 || d < 0.5) return; var dt2 = (vx * dir.x + vy * dir.y + vz * dir.z) / d; if (dt2 > bdot && (t.k === 'car' || t.k === 'band' || d < 70)) { bdot = dt2; best = t; } });
  if (best) { dir.set(best.x - ox, best.y - oy, best.z - oz).normalize(); }
  var range = 150, wall = range; for (var s = 2; s < range; s += 2.5) { var px = ox + dir.x * s, py = oy + dir.y * s, pz = oz + dir.z * s; if (py < rwGroundH(px, pz, py) - 0.1 || rwInBuilding(px, pz, py)) { wall = s; break; } }
  var hit = null, ht = wall;
  T.forEach(function (t) { var vx = t.x - ox, vy = t.y - oy, vz = t.z - oz, tp = vx * dir.x + vy * dir.y + vz * dir.z; if (tp < 0 || tp > ht) return; var px2 = vx - dir.x * tp, py2 = vy - dir.y * tp, pz2 = vz - dir.z * tp; if (px2 * px2 + py2 * py2 + pz2 * pz2 < t.r * t.r) { ht = tp; hit = t; } });
  var ex = ox + dir.x * ht, ey = oy + dir.y * ht, ez = oz + dir.z * ht;
  for (var i = 0; i < R.props.length && !hit; i++) { var P = R.props[i]; if (P.st) continue; var D = R.propK[P.k].D, vx = P.x - ox, vz = P.z - oz, tp = vx * dir.x + vz * dir.z; if (tp < 0 || tp > ht || tp > 80) continue; var qx = vx - dir.x * tp, qz = vz - dir.z * tp, qy = oy + dir.y * tp; if (qx * qx + qz * qz < (D.r + 0.2) * (D.r + 0.2) && qy < (D.top ? 4.5 : 1.3)) { R.knock(P, D, { x: P.x - dir.x * 2, z: P.z - dir.z * 2, vx: dir.x * 18, vz: dir.z * 18 }, 18, false); ex = P.x; ez = P.z; ey = qy; if (me.local) R.stat('smash', 1); break; } }
  if (hit) {
    var o = hit.o;
    if (hit.k === 'car') { var dmg = o.foot ? 14 : 2.4; if (o.remote) netSend({ t: 'rshot', to: o.id, d: dmg, f: o.foot ? 1 : 0 }); else if (o.bot) R.damage(o, dmg, 'bullet'); R.fx.emit('spark', ex, ey, ez, '#ffd27a', 6, 4, 0.3, 2); RA.ping(); }
    else if (hit.k === 'traf') { R.trafficHit(o, 7); R.fx.emit('spark', ex, ey, ez, '#ffd27a', 5, 4, 0.3, 2); }
    else if (hit.k === 'npc') raceNpcHit(R, o, dir.x * 7, dir.z * 7, true);
    else if (hit.k === 'band') { o.st = 'down'; o.fall = 9; o.fly = 0.5; o.vy = 5; o.vx = dir.x * 6; o.vz = dir.z * 6; R.stat('knock', 1); R.addPts(1); R.toast(pick(['БАНДИТ ОТДЫХАЕТ!', 'В ЯБЛОЧКО!', 'МИНУС ПУЛЕМЁТЧИК!']), '#9be564'); }
  } else if (ht < range) R.fx.impact(ex - dir.x * 0.2, ey - dir.y * 0.2, ez - dir.z * 0.2);
  // гильза вылетает вправо от затвора, у дула - вспышка
  var hl = Math.hypot(dir.x, dir.z) || 1, grx = -dir.z / hl, grz = dir.x / hl;
  if (gunHero) R.fx.gpu.casing(ox - dir.x * 0.35, oy, oz - dir.z * 0.35, grx, grz, me.vx, me.vz);
  R.fx.gpu.one('flash', ox + dir.x * 0.25, oy + dir.y * 0.25, oz + dir.z * 0.25, 0, 0, 0, 0.06, '#ffcf80', 0.8);
  raceTracer(R, ox, oy, oz, ex, ey, ez); R.trBuf.push([ox, oy, oz, ex, ey, ez].map(function (v) { return Math.round(v * 10) / 10; }));
  R.muz.position.set(ox + dir.x * 0.8, oy + dir.y * 0.8, oz + dir.z * 0.8); R.muz.material.opacity = 1;
  RA.shot(0.55); R.shk.kick(0, 0, 0, 0, { rp: 0.011, ry: (Math.random() - 0.5) * 0.006, f: 7, d: 16, dur: 0.3 }); // отдача
  if (R.fpGun.visible) R.fpGun.position.z = -0.48;
}
export function raceTracer(R, ax, ay, az, bx, by, bz) {
  var T = R.trc.shift(); R.trc.push(T); var p = T.l.geometry.attributes.position.array; p[0] = ax; p[1] = ay; p[2] = az; p[3] = bx; p[4] = by; p[5] = bz; T.l.geometry.attributes.position.needsUpdate = true; T.l.material.opacity = 0.95; T.l.visible = true; T.t = 0.09;
}

/* ---------- зоны: мойка, дискотека, дроп ---------- */
export function raceZones(R, dt) {
  var me = R.me, t = R.t, sp = Math.hypot(me.vx, me.vz);
  R.wash.forEach(function (W) {
    W.br.forEach(function (b, i) { b.rotation.y += dt * 8 * (i ? 1 : -1); });
    if (W.cd > 0) W.cd -= dt;
    var inW = !me.foot && Math.abs(me.x - W.x) < 3.4 && Math.abs(me.z - W.z) < 4.4;
    if (inW && Math.random() < 0.8) R.fx.emit('splash', me.x + rnd(-1.5, 1.5), 2.5, me.z + rnd(-2, 2), '#bfe8ff', 2, 2, 0.8, 1);
    if (inW && W.cd <= 0 && sp < 9) { W.cd = 15; me.hp = 100; me.flat = 0; carRepair(me); R.toast('🧽 АВТОМОЙКА: ТАЧКА КАК НОВАЯ!', '#5cc8ff'); Snd.power(); R.addPts(1); if (R.city) cityWash(R); }
  });
  (R.shawa || []).forEach(function (K) {
    if (K.cd > 0) { K.cd -= dt; return; }
    var d = Math.hypot(me.x - K.x, me.z - K.z);
    if (d < (me.foot ? 3.2 : 6.5) && sp < 2.5 && Math.abs(me.y - K.y) < 2) {
      K.cd = 30; me.flat = 0;
      if (me.foot) { me.hp = Math.min(100, me.hp + 60); R.toast('ШАВЕРМА! ГЕГИЧ ОЖИЛ', '#ffd23f', 'b'); }
      else { me.hp = Math.min(100, me.hp + 45); if (me.hp > 70) carRepair(me); R.toast('ШАВЕРМА: +45 К КУЗОВУ', '#ffd23f', 'b'); }
      R.toast(pick(SHAWA), '#ffe9b0'); Snd.coin(); hap('light'); R.fx.emit('steam', K.x, K.y + 2.4, K.z, '#ffffff', 10, 1, 1.6, 1.2);
    }
  });
  var D = R.disco, inD = Math.abs(me.x - D.x) < D.w / 2 && Math.abs(me.z - D.z) < D.d / 2;
  R.discoBall.rotation.y += dt * 1.5;
  R.discoBeams.forEach(function (b, i) { var a = t * 1.3 + i * Math.PI / 2; b.rotation.set(Math.sin(a) * 0.6, 0, Math.cos(a) * 0.6); b.material.color.setHSL((t * 0.3 + i * 0.25) % 1, 1, 0.6); });
  if (Math.floor(t * 4) !== R.discoF) { R.discoF = Math.floor(t * 4); var C = new THREE.Color(); for (var i = 0; i < 15 * 9; i++) R.discoTiles.setColorAt(i, C.setHSL(((i * 7 + R.discoF * 3) % 15) / 15, 1, Math.random() < 0.3 ? 0.25 : 0.55)); R.discoTiles.instanceColor.needsUpdate = true; }
  document.body.classList.toggle('disco', inD);
  if (inD) {
    if (!R.inDisco) R.toast('🪩 ДИСКОТЕКА! КРУТИСЬ И ДРИФТУЙ - ПОЛУЧАЙ ⚡', '#ff4fd8');
    if (sp > 3 && R.discoPts < 6) { R.discoT += dt * (me.slip > 4 ? 2 : 1); if (R.discoT > 2.5) { R.discoT = 0; R.discoPts++; R.addPts(1); Snd.coin(); } }
    if (Math.random() < 0.15) R.fx.emit('spark', me.x + rnd(-6, 6), 3, me.z + rnd(-6, 6), '#' + new THREE.Color().setHSL(Math.random(), 1, 0.6).getHexString(), 3, 3, 0.8, 2);
  } else if (R.inDisco) R.discoPts = Math.max(0, R.discoPts - 6) && 0;
  R.inDisco = inD;
  /* дроп: одинаковое расписание у всех по seed */
  var k = Math.floor((t - 25) / 35);
  if (k >= 0 && k !== R.drop.k && !R.ended) {
    R.drop.k = k; var n = RW.spots.length, s = RW.spots[Math.abs((R.seed * 7 + k * 13 + 5) | 0) % n];
    R.drop.x = s[0]; R.drop.z = s[1]; R.drop.y0 = s[2] || 0; R.drop.t0 = 25 + k * 35; R.drop.on = !R.drop.taken[k];
    if (R.drop.on) { R.toast('🪂 ГРУЗОВОЙ ДРОП! КТО ПЕРВЫЙ - ТОТ +5 ⚡', '#9be564'); RA.radio(1); }
  }
  var dg = R.dropM; dg.visible = R.drop.on;
  if (R.drop.on) {
    var e = t - R.drop.t0, y = Math.max(R.drop.y0, 70 - e * 9); dg.position.set(R.drop.x, y, R.drop.z); dg.rotation.y = e * 0.5; dg.userData.can.visible = y > R.drop.y0 + 0.3;
    if (Math.random() < 0.6) R.fx.emit('smoke', R.drop.x, R.drop.y0 + 0.5, R.drop.z, '#ff4040', 1, 2, 1.8, 3);
    if (y <= R.drop.y0 + 0.3 && Math.hypot(me.x - R.drop.x, me.z - R.drop.z) < 3.6 && Math.abs(me.y - R.drop.y0) < 2) {
      R.drop.on = false; R.drop.taken[R.drop.k] = 1; R.addPts(5); R.item = pick(RITEMS[R.role]); Snd.power(); R.toast('ДРОП ТВОЙ! +5 ⚡ И ' + R.item.n, '#9be564'); R.stat('crate', 1);
      if (!R.solo) netSend({ t: 'rdrop', k: R.drop.k });
    }
  }
  R.clouds.slice().forEach(function (c) {
    c.t -= dt; c.g.rotation.y += dt * 0.3; c.g.children.forEach(function (s) { s.material.opacity = Math.min(0.45, c.t * 0.15); });
    if (me.role === 'guard' && Math.hypot(me.x - c.x, me.z - c.z) < 22) { if (!(me.halu > 0)) R.toast('🍄 ТЫ ВЪЕХАЛ В ОБЛАКО ВАСИ...', '#c77dff'); me.halu = Math.max(me.halu || 0, 5); }
    R.cops.forEach(function (b) { if (b.bot && Math.hypot(b.x - c.x, b.z - c.z) < 22) b.blind = 1; });
    if (c.t <= 0) { R.scene.remove(c.g); R.clouds.splice(R.clouds.indexOf(c), 1); }
  });
  R.fakes = R.fakes.filter(function (f) { f.t -= dt; f.x += f.vx * dt; f.z += f.vz * dt; return f.t > 0; });
}

/* ---------- сеть ---------- */
/* этап 6.5: друг кинул кетчуп, ЭМИ или выстрелил в бота, которого веду я */
export function raceBotHit(R, b, m) {
  if (m.t === 'rket') b.blind = 3.4;
  else if (m.t === 'remp') b.emp = 6;
  else if (m.t === 'rshot' && isFinite(m.d)) R.damage(b, Math.min(40, Math.max(0, m.d)), 'bullet');
}
export function race3Net(R, m) {
  var me = R.me;
  if (m.t === 'rshot') { if (me.mv && (me.mseat || 0) > 0) return true; /* 12: стрелку - нет: урон технике получает водитель */ if (me.foot) raceFootHurt(R, me, m.d, 'shot'); else if (!m.f) R.damage(me, m.d, 'bullet'); RA.ping(); $('rDmg').classList.add('on'); setTimeout(function () { $('rDmg').classList.remove('on'); }, 120); return true; }
  if (m.t === 'rtr') { (m.s || []).forEach(function (s) { raceTracer(R, s[0], s[1], s[2], s[3], s[4], s[5]); }); var s0 = m.s && m.s[0]; if (s0) { var rv = clamp(1 - Math.hypot(s0[0] - me.x, s0[2] - me.z) / 140, 0, 1), rw = R.sbx && WEAPONS[m.w | 0], ga = rw && sbxAudio(); if (ga) { ga.shot(rw.sfx, rv * 0.9, 0); R.fx.gpu.one('flash', s0[0], s0[1], s0[2], 0, 0, 0, 0.05, '#ffcf80', 0.6); var fo = R.byId[m._f]; if (fo && R.person[fo.id] && R.person[fo.id].hero) R.person[fo.id].hero.shot(); if (fo) { fo.sbAim = true; fo.sbAimT = 1; } } else RA.shot(0.5 * rv); } return true; }
  if (m.t === 'rnuke') { raceNuke(R, m.x, m.z, false); return true; }
  if (m.t === 'rsteal') { if (m.ti !== undefined && R.traffic[m.ti]) { R.traffic[m.ti].stolen = true; R.traffic[m.ti].m.visible = false; } if (m.pi !== undefined && R.parkedCars[m.pi]) { var P = R.parkedCars[m.pi]; P.taken = true; P.m.visible = false; P.box.h = 0.01; } return true; }
  if (m.t === 'rdrop') { R.drop.taken[m.k] = 1; if (R.drop.k === m.k) { R.drop.on = false; R.toast('ДРОП ЗАБРАЛ СОПЕРНИК', '#aab0bc'); } return true; }
  if (m.t === 'rtaz') { me.stall = 2.5; me.emp = Math.max(me.emp || 0, 4); $('rEmp').classList.add('on'); setTimeout(function () { $('rEmp').classList.remove('on'); }, 1500); R.toast('ТАЗЕР! МОТОР ЗАГЛОХ', '#D9261C', 'b'); return true; }
  if (m.t === 'rzap') { var a = R.byId[m.a]; if (a && R.geg) raceZap(R, a, R.geg); return true; }
  if (m.t === 'rjam') { me.stall = 3.5; me.emp = 9; $('rEmp').classList.add('on'); setTimeout(function () { $('rEmp').classList.remove('on'); }, 2500); R.toast('ГЛУШИЛКА! ВСЁ ЗАГЛОХЛО', '#D9261C', 'b'); return true; }
  if (m.t === 'rcloud') { raceCloud(R, m.x, m.z); return true; }
  if (m.t === 'rfake') { if (me.role === 'guard') { for (var i = 0; i < 3; i++) { var a2 = Math.random() * 6.28; R.fakes.push({ x: m.x, z: m.z, vx: Math.cos(a2) * 22, vz: Math.sin(a2) * 22, t: 12 }); } R.toast('👥 НА РАДАРЕ ЧЕТЫРЕ ЖИГИ! КАКАЯ НАСТОЯЩАЯ?', '#c8b6ff'); } return true; }
  return false;
}
function bootRace() {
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
function menuView() {
  var W = window.innerWidth, H = window.innerHeight, port = document.body.classList.contains('port'), off = 0, offY = 0;
  if (!port) off = UI.garage ? W * 0.015 : -W * 0.17; else offY = UI.garage ? 0 : -H * 0.2;
  var v = camera.view;
  if (!v || !v.enabled || Math.abs(v.offsetX - off) > 0.5 || Math.abs(v.offsetY - offY) > 0.5 || v.fullWidth !== W || v.fullHeight !== H) camera.setViewOffset(W, H, off, offY, W, H);
}

/* состояние экранов: затемнение 3D позади, кнопка «назад» в Telegram, обновление меню */
var uiT = 0, uiWasMenu = null;
function uiTick(dt) {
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
var PAUSE = { on: false };
export function pauseOpen() {
  if (!RACE.active || RACE.ended || RACE.frozen || PAUSE.on) return;
  PAUSE.on = true; RACE.keys = {}; RACE.tc = {}; RACE.mouseFire = false; $('rUlt').classList.remove('show');
  if (RACE.solo) { RACE.paused = true; Snd.duck(true); }
  if (document.pointerLockElement) try { document.exitPointerLock(); } catch (e) {}
  document.body.classList.add('paused');
  settingsOpen('pause');
}
function pauseClose() {
  if (!PAUSE.on) return; PAUSE.on = false;
  if (RACE.paused) { RACE.paused = false; Snd.duck(false); }
  document.body.classList.remove('paused');
  $('settings').classList.add('hidden');
}
function pauseToggle() { if (PAUSE.on) pauseClose(); else pauseOpen(); }
function pauseQuit() { pauseClose(); if (RACE.active && RACE.mode === 'city' && !RACE.ended) { RACE.end('gegich', 'shift', true); return; } if (RACE.active && RACE.mode === 'rally' && !RACE.ended) { RACE.end('guard', 'quit', true); return; } $('vsMenu').click(); }

/* руль наклоном телефона (iOS спрашивает разрешение по нажатию) */
var TILT = { v: 0, on: false };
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

/* запуск: исполняемый код всех модулей строго в исходном порядке */
pre_init();
snd_init();
state_init();
runnermodels_init();
facades_init();
toon_init();
sky_init();
transport_init();
lobby_init();
menuEl = $('menu'); overEl = $('over'); hudEl = $('hud'); sndBtn = $('snd'); carBtn = $('carBtn');
Game = {
  screen: 'menu', best: 0, cars: 1, g: null, last: 0, demo: { dist: 0, t: 0, run: 0 }, menuCam: 1,

  init: function () {
    var self = this;
    try { this.best = parseInt(localStorage.getItem('gegich_best') || '0', 10) || 0; } catch (e) {}
    try { this.pyshki = parseInt(localStorage.getItem('gegich_pysh') || '0', 10) || 0; } catch (e) { this.pyshki = 0; }
    try { var c = localStorage.getItem('gegich_cars'); this.cars = c === null ? 1 : (parseInt(c, 10) || 0); } catch (e) {}
    resize();
    HEMI = new THREE.HemisphereLight('#a9b4ff', '#5a4048', 0.62 * LIGHT_K); scene.add(HEMI);
    LIGHT = new THREE.DirectionalLight('#ffd0a0', 1.5 * LIGHT_K); LIGHT.castShadow = true;
    LIGHT.shadow.mapSize.set(Math.min(2048, QL.Q.p.shadowMap), Math.min(2048, QL.Q.p.shadowMap)); var sc = LIGHT.shadow.camera; sc.left = -18; sc.right = 18; sc.top = 22; sc.bottom = -14; sc.near = 1; sc.far = 80;
    LIGHT.shadow.bias = -0.0005; LIGHT.shadow.normalBias = 0.02; scene.add(LIGHT); scene.add(LIGHT.target);
    var rim = new THREE.DirectionalLight('#6fa8ff', 0.45 * LOOK.menuK); rim.position.set(6, 6, -20); scene.add(rim);
    if (PBR) { scene.environment = bakeEnv(renderer, LOOK.menuEnv); scene.environmentIntensity = 0.7; }
    buildCity(); initFx();
    GEG = buildGegich(); scene.add(GEG.root);
    CAR = addOutline(buildCar(true), 0.025); CAR.visible = false; scene.add(CAR);
    GUARD = buildGuard(); GUARD.visible = false; scene.add(GUARD);
    applyTOD(0.3);
    updCar();
    buildProps();
    var warm = prewarm(); camera.position.set(0, 4, 8); camera.lookAt(0, 1, -20);
    CAR.visible = GUARD.visible = true; CAR.position.set(-3, 0, -10); GUARD.position.set(3, 0, -10);
    PROPS.bag.visible = PROPS.ice.visible = PROPS.box.visible = PROPS.stars.visible = true; PROPS.bag.position.set(0, 0, -14); PROPS.ice.position.set(2, 0, -14); PROPS.box.position.set(-2, 1, -12); PROPS.stars.position.set(0, 2, -10);
    for (var tk in PROPS.txt) { PROPS.txt[tk].visible = true; PROPS.txt[tk].position.set(0, 3, -12); }
    updateCity(0, 0); renderFrame(renderer, scene, camera, 0.016);
    CAR.visible = GUARD.visible = false; DeathFX.resetGegich();
    for (var wi = 0; wi < warm.length; wi++) freeMesh(warm[wi]);
    GEG.root.rotation.y = 0;
    bootRace();
    function loop(ts) {
      GU.uTime.value = (ts / 1000) % 3600;
      if (self.hold) { self.last = 0; requestAnimationFrame(loop); return; } // #debug: кадры рисует тест вручную
      var cap = QL.fpsCap(saverOn()); // 11.3: потолок кадров 120 (экономия батареи 30); кадр экрана пропускаем, если рано
      if (cap) { var iv = 1000 / cap; if (self.nextT && ts < self.nextT - Math.min(2, iv * 0.1)) { requestAnimationFrame(loop); return; } self.nextT = self.nextT && ts - self.nextT < iv ? self.nextT + iv : ts + iv; } else self.nextT = 0; // 144 Гц и потолок 120 - иногда кадр пропускаем, в среднем 120
      var raw = self.last ? (ts - self.last) / 1000 : 0.016, dt = Math.min(0.05, raw);
      self.last = ts;
      try { if (BENCH.active) BENCH.tick(raw); else if (RACE.active) { if (!RACE.paused) RACE.tick(dt); } else self.tick(dt); } catch (e) { if (window.console) console.error(e); }
      QL.watch(raw, RACE.active && !RACE.paused && !BENCH.active, qualityScale, qualityLowered, cap); fpsHudTick(raw); raceUiState(); uiTick(raw);
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
  },
  saveCars: function () { try { localStorage.setItem('gegich_cars', String(this.cars)); } catch (e) {} updCar(); },

  setScreen: function (screen, stats) {
    this.screen = screen;
    menuEl.classList.toggle('hidden', screen !== 'menu');
    overEl.classList.toggle('hidden', screen !== 'over');
    carBtn.classList.toggle('hidden', screen !== 'play');
    $('vsBar').classList.toggle('hidden', !(VS && screen === 'play'));
    $('abil').classList.toggle('hidden', !(VS && screen === 'play')); $('radar').classList.toggle('hidden', !(VS && screen === 'play'));
    if (VS) carBtn.classList.add('hidden');
    $('pyshCount').classList.toggle('hidden', !!VS);
    hudEl.classList.toggle('on', screen === 'play' || screen === 'over');
    if (screen !== 'play') renderMissions();
    if (stats) {
      $('reason').textContent = stats.reason; $('sPackets').textContent = stats.packets; $('sMeters').textContent = stats.meters;
      $('sTime').textContent = stats.time; $('sBelaz').textContent = stats.belaz; $('sBest').textContent = stats.best;
      $('newrec').classList.toggle('hidden', !stats.rec);
    }
  },
  clearItems: GRUN.clearItems,
  startGame: GRUN.startGame,
  showHint: GRUN.showHint,
  banner: function (text, lbl) { var b = $('banner'); $('bannerTxt').textContent = text; $('bannerLbl').textContent = lbl || 'РАЙОН'; b.classList.remove('show'); void b.offsetWidth; b.classList.add('show'); },
  toast: function (text, color) {
    var box = $('toasts'), d = document.createElement('div'); d.className = 'toast'; d.textContent = text; d.style.color = color || '#ffd23f';
    box.appendChild(d); while (box.children.length > 3) box.removeChild(box.firstChild);
    setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 1700);
  },
  say: function (text) { if (this.g) this.g.bubble = { text: text, t: 1.8 }; },
  flash: function (col, k) { var f = $('flash'); f.style.transition = 'none'; f.style.background = col; f.style.opacity = k || 0.45; void f.offsetWidth; f.style.transition = 'opacity .45s'; f.style.opacity = 0; },
  live: function () { var g = this.g; return g && !g.over && this.screen === 'play'; },
  move: GRUN.move,
  doJump: GRUN.doJump,
  jump: GRUN.jump,
  down: GRUN.down,
  useCar: GRUN.useCar,
  enemyKind: GRUN.enemyKind,
  announce: GRUN.announce,
  add: GRUN.add,
  dropMesh: GRUN.dropMesh,
  makeEnemy: GRUN.makeEnemy,
  makeBelaz: GRUN.makeBelaz,
  pickPower: GRUN.pickPower,
  placePickups: GRUN.placePickups,
  coinTrail: GRUN.coinTrail,
  spawnSegment: GRUN.spawnSegment,
  spawnTrains: GRUN.spawnTrains,
  spawnRow: GRUN.spawnRow,
  grant: GRUN.grant,
  collect: GRUN.collect,
  smashing: GRUN.smashing,
  knock: GRUN.knock,
  hit: GRUN.hit,
  toRoof: GRUN.toRoof,
  stumble: GRUN.stumble,
  die: GRUN.die,
  finishDeath: GRUN.finishDeath,
  revive: GRUN.revive,
  savePysh: GRUN.savePysh,
  surf: GRUN.surf,
  place: GRUN.place,

  tick: function (dt) {
    var g = this.g, playing = this.live(), i, it, t;
    if (playing) {
      var fx = g.fx;
      g.t += dt; t = g.t;
      for (var k in fx) if (fx[k] > 0) fx[k] = Math.max(0, fx[k] - dt);
      if (g.inv > 0) g.inv -= dt;
      if (g.hitT > 0) g.hitT -= dt;
      if (g.car > 0) { g.car -= dt; if (g.car <= 0) { this.toast('ЖИГА УЕХАЛА', '#aab0bc'); g.inv = Math.max(g.inv, 1); emit('smoke', g.px, 1, 0, '#777', 10, 1, 1.2, 1, true); } }
      var sp = Math.min(30, 13 + g.t * 0.1);
      if (fx.energy > 0) sp *= 1.25;
      if (fx.drone > 0) sp *= 1.15;
      if (g.car > 0) sp *= 1.08;
      if (g.slowT > 0) { g.slowT -= dt; sp *= 0.55; }
      if (g.stunT > 0) { g.stunT -= dt; sp *= 0.05; }
      if (g.sprintT > 0) { g.sprintT -= dt; sp *= 1.3; }
      g.sp = sp; g.dist += sp * dt;
      Snd.intense = fx.energy > 0 || fx.drone > 0 || g.car > 0;
      var nd = Math.floor(g.dist / 350) % DISTRICTS.length;
      if (nd !== g.district) { g.district = nd; this.banner(DISTRICTS[nd]); }
      if (g.bubble.t > 0) g.bubble.t -= dt;
      ['chew', 'land', 'slide', 'kick', 'coyote', 'jumpBuf', 'carDrop'].forEach(function (key) { if (g[key] > 0) g[key] = Math.max(0, g[key] - dt * (key === 'kick' ? 2 : (key === 'carDrop' ? 2.5 : 1))); });
      if (g.fatMsg && g.fat > 0) g.fat = Math.max(0, g.fat - dt * 0.02);
      // движение объектов
      for (i = 0; i < g.items.length; i++) {
        it = g.items[i];
        it.pz = it.z;
        if (it.vanish !== undefined) { it.vanish -= dt; continue; }
        if (it.fly) { it.x += it.fvx * dt; it.y += it.fvy * dt; it.fvy -= 24 * dt; it.rot += 8 * dt; it.z -= sp * dt * 0.3; continue; }
        it.z -= (sp + (it.vz || 0)) * dt;
        if (it.kind === 'courier') { if (!it.switched && it.z < 24) { it.switched = true; it.lane = it.to; } it.x += ((it.lane - 1) * LANE - it.x) * Math.min(1, 4 * dt); }
        if (it.kind === 'icicle') it.y = clamp((it.z - 6) * 0.45, 0, 9);
        if (it.kind === 'belaz' && it.z > 6 && it.z < 50 && Math.random() < 0.08) emit('smoke', it.x + 0.75, BH + 1, -(it.z + it.ramp + 1.2), '#777', 1, 0.3, 1.6, 1.5, true);
        if (it.kind === 'coin' && !it.dead && fx.magnet > 0 && it.z < 20 && it.z > -1) {
          var m = Math.min(1, 9 * dt);
          it.x += (g.px - it.x) * m; it.y += (g.py + 0.3 - it.y) * m; it.z += (0 - it.z) * Math.min(1, 6 * dt);
        }
      }
      // игрок, опора и прыжки
      var tx = (g.lane - 1) * LANE;
      g.px += (tx - g.px) * Math.min(1, 13 * dt);
      var ground = 0, gIt = null, wallIt = null;
      for (i = 0; i < g.items.length; i++) {
        it = g.items[i];
        if (it.kind !== 'belaz' || it.dead || Math.abs(it.x - g.px) > 0.95) continue;
        var sh = this.surf(it); if (sh > ground) { ground = sh; gIt = it; }
      }
      g.groundY = ground;
      if (fx.drone > 0) { g.py += (Math.max(DRONE_Y, ground + 1.2) - g.py) * Math.min(1, 4 * dt); g.vy = 0; g.air = true; g.slide = 0; g.flipT = -1; }
      else {
        if (g.wasDrone) { g.inv = Math.max(g.inv, 1.3); g.vy = 0; g.flipT = -1; }
        if (!g.air) {
          if (ground > g.py + 0.02) { if (ground - g.py < 1.0) g.py = ground; else wallIt = gIt; }
          else if (ground < g.py - 0.05) { g.air = true; g.vy = 0; g.coyote = 0.14; g.flipT = -1; }
        }
        if (g.air) {
          g.vy -= GRAV * dt; g.py += g.vy * dt;
          if (g.vy > 0 && g.py < ground && ground - g.py < 0.95) g.py = ground;
          if (g.flipT >= 0) g.flipT += dt;
          if (g.py <= ground && g.vy <= 0) {
            if (ground - g.py < 1.0) {
              g.py = ground; g.vy = 0; g.air = false; g.land = 0.15; g.flipT = -1;
              emit('dust', g.px, g.py + 0.05, 0, ground > 1 ? '#ffd27a' : '#c8d4e6', 14, 3, 0.45, 1); Snd.land();
              if (g.slideQ) { g.slide = 0.75; g.slideQ = false; }
              if (g.jumpBuf > 0) this.doJump();
            } else wallIt = gIt;
          }
        }
      }
      if (wallIt && fx.drone <= 0) {
        var frontal = -wallIt.z < 1.3 && Math.abs(g.px - tx) < 0.4;
        if (g.inv <= 0) this.hit(wallIt, !frontal);
        else if (!g.over && frontal) this.toRoof();
      }
      g.wasDrone = fx.drone > 0;
      g.run += dt * (7 + sp * 0.42);
      g.splashT -= dt;
      if (g.splashT <= 0 && !g.air && g.car <= 0) { g.splashT = 0.1; emit('dust', g.px + rnd(-0.2, 0.2), g.py + 0.05, 0.1, g.slide > 0 ? '#ffe2a8' : '#b9c9e0', g.slide > 0 ? 6 : 2, 2, 0.35, 1.2); }
      if (g.car > 0 && Math.random() < 0.5) emit('smoke', g.px + 0.5, g.py + 0.3, 2.2, '#777', 1, 0.4, 0.9, 0.5, true);
      if (fx.energy > 0 && Math.random() < 0.6) emit('spark', g.px + rnd(-0.5, 0.5), g.py + rnd(0.2, 1.8), rnd(-0.3, 0.3), '#7CFF4F', 1, 1, 0.4, 1);
      // спавн
      var guardN = 0;
      while (g.dist + SPAWN_Z >= g.cursor && guardN++ < 6) { g.wpos = g.cursor; g.cursor += this.spawnSegment(g.cursor - g.dist); }
      // столкновения
      var pr = g.car > 0 ? 1.0 : 0.85;
      for (i = 0; i < g.items.length; i++) {
        it = g.items[i];
        if (it.fly || it.dead || it.kind === 'belaz' || it.kind === 'bigarch' || it.vanish !== undefined) continue;
        var len = it.len || 0.5, pz = it.pz === undefined ? it.z : it.pz;
        if (!(Math.min(pz, it.z) < 0.5 && Math.max(pz, it.z) + len > -0.5)) continue;
        var dx = Math.abs(it.x - g.px);
        if (it.kind === 'coin') {
          if (dx < pr + 0.1 && Math.abs(it.y - (g.py + 0.3)) < 1.3) { it.dead = true; this.collect(it); }
        } else if (it.kind === 'power') {
          if (dx < pr + 0.2 && Math.abs(g.py - it.y) < 2.6) { it.dead = true; this.grant(it.type, it); }
        } else if (it.kind === 'keys') {
          if (dx < pr + 0.2 && Math.abs(g.py - it.y) < 2.6) {
            it.dead = true; this.cars++; this.saveCars();
            emit('spark', it.x, 1.2, 0, '#7bdff2', 40, 6, 0.8, 3); Snd.power(); this.flash('#7bdff2', 0.35);
            this.toast('КЛЮЧИ ОТ 2104! +1', '#7bdff2');
          }
        } else if (g.py > 2.4 || dx >= pr || fx.drone > 0) {
          continue;
        } else {
          if (it.kind === 'arch') { if (g.slide > 0 || g.py > 2.6) continue; }
          else if (it.kind === 'icicle') { if (it.y > 0.4 || g.py > 1.0) continue; }
          else { var ob = OB[it.kind]; if (ob && g.py > ob.h - 0.35) continue; }
          this.hit(it, pz < 0.45 && Math.abs(g.px - tx) > 0.25);
          if (g.over) break;
        }
      }
      var self = this;
      g.items = g.items.filter(function (it) {
        var keep = it.vanish !== undefined ? it.vanish > 0 : (it.fly ? (it.y > -4 && it.z > -8) : (!it.dead && it.z + (it.len || 0.5) > -9));
        if (!keep) self.dropMesh(it);
        return keep;
      });
      for (i = 0; i < g.items.length; i++) this.place(g.items[i], t);
      updateCity(g.dist, dt);
      if (g.py > 3 && !g.air) g.stat.roof += sp * dt;
      g.tod = g.t / 160;
      var td = applyTOD(g.tod);
      if (td.name !== g.todName) { g.todName = td.name; this.banner(td.name, 'ВРЕМЯ СУТОК'); }
      if (VS) this.vsTick(g, dt, t);
      else {
        if (g.chase > 0) g.chase -= dt;
        this.animGuard(g, dt, t);
        this.checkMissions(g);
        this.animPlayer(g, dt, t);
      }
      updateFx(dt, sp);
      this.updateCam(g, dt, false);
      this.updHud(g);
    } else {
      var dm = this.demo; dm.t += dt; t = dm.t;
      if (!g || this.screen === 'menu') {
        Snd.intense = false;
        // этап 5.3: гараж - своя сцена (бокс ГСК), улица раннера не обновляется и не рисуется
        if (UI.garage) { garTick(dt); this.updateCam(null, dt, true); renderFrame(renderer, GAR3D.room.scene, camera, dt); return; }
        updateCity(dm.dist, dt);
        applyTOD(0.3 + Math.sin(t * 0.05) * 0.02);
        GUARD.visible = false;
        this.menuIdle(dt, t);
        updateFx(dt, 0);
        this.updateCam(null, dt, true);
      } else {
        // кинематографичная смерть
        if (g.vsFreeze) { updateFx(dt, 0); if (VS && VS.role === 'guard') this.animLocalGuard(g, dt, g.t + dm.t, true); this.updateCam(g, dt, false); }
        else {
        g.deathT += dt;
        if (g.deathT > 2.6 && this.screen === 'play') this.finishDeath();
        var slow = Math.max(0, 1 - g.deathT * 1.5);
        g.sp = (g.sp || 13) * Math.pow(0.0005, dt);
        g.dist += g.sp * dt;
        for (i = 0; i < g.items.length; i++) { var di = g.items[i]; if (di.deathAnim) continue; if (!di.fly && di.vanish === undefined) di.z -= g.sp * dt; else if (di.fly) { di.x += di.fvx * dt * slow; di.y += di.fvy * dt * slow; di.fvy -= 24 * dt; } this.place(di, g.t + dm.t); }
        updateCity(g.dist, dt);
        DeathFX.tick(g, dt);
        if (g.deathKind !== 'guard' && g.chaseAtDeath) { g.chase = 1; this.animGuard(g, dt, g.t + dm.t, true); } else if (g.deathKind !== 'guard') GUARD.visible = false;
        if (g.bubbleAnchor && g.bubble.t > 0) { g.bubble.t -= dt * 0.3; this.bubbleAt(g, g.bubbleAnchor[0], g.bubbleAnchor[1], g.bubbleAnchor[2]); }
        updateFx(dt, g.sp);
        this.updateCam(g, dt, false, true);
        if (!g.bubbleAnchor || g.bubble.t <= 0) $('bubble').classList.remove('show');
        }
      }
    }
    var rp = CITY.rain.geometry.attributes.position.array;
    for (var r = 0; r < rp.length; r += 6) { rp[r + 1] -= 26 * dt; rp[r + 4] -= 26 * dt; if (rp[r + 1] < 0) { var y0 = rnd(22, 30); rp[r + 4] = y0 - 0.7; rp[r + 1] = y0; } }
    CITY.rain.geometry.attributes.position.needsUpdate = true;
    CITY.rain.position.x = camera.position.x;
    renderFrame(renderer, scene, camera, dt);
  },

  updateCam: function (g, dt, menu, death) {
    var k = Math.min(1, 5 * dt);
    if (death) {
      var dc = DeathFX.cam(g); dc[0].x = clamp(dc[0].x, -ROAD + 0.2, ROAD - 0.2);
      camera.position.lerp(dc[0], Math.min(1, 2.5 * dt));
      if (!this._lookAt) this._lookAt = dc[1].clone();
      this._lookAt.lerp(dc[1], Math.min(1, 4 * dt));
      if (cam.shake > 0) { camera.position.x += rnd(-1, 1) * cam.shake * 0.3; camera.position.y += rnd(-1, 1) * cam.shake * 0.3; cam.shake = Math.max(0, cam.shake - dt * 1.5); }
      camera.fov += (camera.userData.baseFov - 6 - camera.fov) * k; camera.updateProjectionMatrix();
      camera.lookAt(this._lookAt);
      return;
    }
    if (menu) {
      this.menuCam = Math.min(1, this.menuCam + dt);
      menuView();
      if (UI.garage) {
        var gm = GAR3D.cur, gk = gm ? Math.max(1, gm.L / 4.3) : 1, gh = gm ? Math.max(0, gm.H - 1.45) : 0;
        camera.position.lerp(new THREE.Vector3(1.1 * gk, 1.0 + 1.1 * gk + gh * 0.7, -6 + 7.6 * gk), Math.min(1, dt * 4));
        camera.fov = camera.userData.baseFov; camera.updateProjectionMatrix();
        camera.lookAt(0, 0.45 + 0.1 * gk + gh * 0.45, -6);
        LIGHT.position.set(-10, 20, 4); LIGHT.target.position.set(0, 0, -6);
        return;
      }
      var a = this.demo.t * 0.15;
      var px = Math.sin(a) * 3.4, pz = -5.2 + Math.cos(a) * 0.6;
      camera.position.lerp(new THREE.Vector3(px, 2.3, pz), k * 0.6);
      camera.fov = camera.userData.baseFov; camera.updateProjectionMatrix();
      camera.lookAt(0, 1.6, 0);
      LIGHT.position.set(-10, 20, 10); LIGHT.target.position.set(0, 0, -6);
      return;
    }
    if (camera.view && camera.view.enabled) camera.clearViewOffset();
    cam.x += (g.px * 0.55 - cam.x) * Math.min(1, 6 * dt);
    var far = VS && VS.role === 'gegich' && !VS.ended;
    cam.y += ((far ? 5.0 : 3.95) + g.py * 0.72 - cam.y) * k;
    var sx = cam.shake > 0 ? rnd(-1, 1) * cam.shake * 0.5 : 0, sy = cam.shake > 0 ? rnd(-1, 1) * cam.shake * 0.4 : 0;
    if (cam.shake > 0) cam.shake = Math.max(0, cam.shake - dt * 1.5);
    var target = new THREE.Vector3(cam.x + sx, cam.y + sy, far ? 9.8 : 7.0);
    camera.position.lerp(target, this.screen === 'play' && g.t < 1.0 ? Math.min(1, 5 * dt) : 1);
    var fovT = (far ? 5 : 0) + camera.userData.baseFov + (g.kick || 0) * 7 + clamp((g.sp - 13) / 17, 0, 1) * 6;
    camera.fov += (fovT - camera.fov) * k; camera.updateProjectionMatrix();
    camera.lookAt(cam.x * 0.7, 1.45 + g.py * 0.75, -14);
    this._lookAt = new THREE.Vector3(g.px, g.py + 1, 0);
    camera.rotateZ(clamp(((g.lane - 1) * LANE - g.px) * 0.02, -0.05, 0.05));
    LIGHT.position.set(g.px - 10, 22, 8); LIGHT.target.position.set(g.px, 0, -8);
  },
  startVersus: GVS.startVersus,
  vsGap: GVS.vsGap,
  vsAbilityDefs: GVS.vsAbilityDefs,
  vsAbility: GVS.vsAbility,
  vsHitConfirm: GVS.vsHitConfirm,
  vsNets: GVS.vsNets,
  vsChallenges: GVS.vsChallenges,
  vsChScore: GVS.vsChScore,
  vsResolveChallenge: GVS.vsResolveChallenge,
  vsTick: GVS.vsTick,
  vsEnd: GVS.vsEnd,
  vsShowResult: GVS.vsShowResult,
  animRemoteGuard: GVS.animRemoteGuard,
  animLocalGuard: GVS.animLocalGuard,
  poseGuard: GVS.poseGuard,
  animRemoteGegich: GVS.animRemoteGegich,
  animGuard: GVS.animGuard,
  checkMissions: GRUN.checkMissions,
  menuIdle: function (dt, t) {
    if (MENU_HERO) { menuHeroTick(dt); GEG.root.visible = false; CAR.visible = false; return; }
    var R = GEG; R.root.visible = true; CAR.visible = false;
    R.root.position.set(0, 0, 0); R.root.rotation.set(0, 0, 0); R.root.scale.set(1, 1, 1);
    var cyc = t % 6, L = Math.min(1, dt * 10);
    var st = { pel: 1.0 + Math.sin(t * 2) * 0.015, up: 0.02 + Math.sin(t * 2) * 0.02, legs: [[0, 0], [0, 0]], arms: [[0, 0.12, 0], [0, -0.12, 0]], head: [Math.sin(t * 0.7) * 0.35, Math.sin(t * 1.3) * 0.05] };
    var flipA = 0, jumpY = 0;
    if (cyc > 1.0 && cyc < 2.6) { var wv = (cyc - 1.0) / 1.6; st.arms[1] = [-2.7, -0.35 + Math.sin(t * 14) * 0.35, 0.4]; st.head = [0.15, -0.1]; }
    if (cyc > 3.6 && cyc < 4.4) {
      var p = (cyc - 3.6) / 0.8; jumpY = Math.sin(p * Math.PI) * 1.6;
      flipA = -(p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2) * Math.PI * 2;
      st.legs = [[1.1, -1.8], [0.9, -1.8]]; st.arms = [[-2.5, 0.5, 0], [-2.5, -0.5, 0]];
    }
    R.root.position.y = jumpY; R.flip.rotation.x = flipA;
    R.pelvis.position.y += (st.pel - R.pelvis.position.y) * L; R.upper.rotation.x += (st.up - R.upper.rotation.x) * L; R.upper.rotation.y = 0;
    for (var i = 0; i < 2; i++) {
      R.legs[i].hip.rotation.x += (st.legs[i][0] - R.legs[i].hip.rotation.x) * L; R.legs[i].knee.rotation.x += (st.legs[i][1] - R.legs[i].knee.rotation.x) * L;
      R.arms[i].sh.rotation.x += (st.arms[i][0] - R.arms[i].sh.rotation.x) * L; R.arms[i].sh.rotation.z += (st.arms[i][1] - R.arms[i].sh.rotation.z) * L; R.arms[i].el.rotation.x += (st.arms[i][2] - R.arms[i].el.rotation.x) * L;
    }
    R.head.rotation.y += (st.head[0] - R.head.rotation.y) * L; R.head.rotation.x += (st.head[1] - R.head.rotation.x) * L;
    R.helmet.visible = false; R.drone.visible = false; R.aura.material.opacity = 0;
    R.mouth.scale.y = 1;
  },
  animDeath: GRUN.animDeath,
  animPlayer: GRUN.animPlayer,
  bubbleAt: GRUN.bubbleAt,
  updHud: GRUN.updHud
};
/* ================= УПРАВЛЕНИЕ ================= */
$('startBtn').addEventListener('click', function () { raceSandbox(); }); // этап 8: песочница - единый открытый город пешком // этап 5.2: главный одиночный режим - «Свободный город»
$('chaseBtn').addEventListener('click', function () { raceSolo('gegich'); });
$('againBtn').addEventListener('click', function () { goFullscreen(); Game.startGame(); });
$('fsBtn').addEventListener('pointerdown', function (e) { e.stopPropagation(); });
$('fsBtn').addEventListener('click', function (e) { e.stopPropagation(); goFullscreen(); });
$('reviveBtn').addEventListener('click', function () { Game.revive(); });
Array.prototype.forEach.call($('abil').children, function (b, i) {
  b.addEventListener('pointerdown', function (e) { e.stopPropagation(); e.preventDefault(); b.classList.add('press'); Game.vsAbility(i); if (navigator.vibrate) try { navigator.vibrate(25); } catch (er) {} });
  b.addEventListener('pointerup', function () { b.classList.remove('press'); }); b.addEventListener('pointerleave', function () { b.classList.remove('press'); });
  b.addEventListener('touchstart', function (e) { e.stopPropagation(); }, { passive: true });
  b.addEventListener('contextmenu', function (e) { e.preventDefault(); });
});
$('onlineBtn').addEventListener('click', function () { goFullscreen(); Snd.start(); netReset(); setLobbyMode('race'); showLobby(); });
$('raceBtn').addEventListener('click', function () { goFullscreen(); Snd.start(); netReset(); setLobbyMode('race'); showLobby(); });
document.querySelectorAll('.msel').forEach(function (b) { b.addEventListener('click', function () { setLobbyMode(b.getAttribute('data-mode')); }); });
$('soloRaceBtn').addEventListener('click', function () { raceSolo(NET.role); });
document.querySelectorAll('.rsel').forEach(function (b) { b.addEventListener('click', function () { NET.role = b.getAttribute('data-role'); document.querySelectorAll('.rsel').forEach(function (x) { x.classList.toggle('on', x === b); }); }); });
$('createBtn').addEventListener('click', function () { lobbyCreate(false); });
$('joinBtn').addEventListener('click', lobbyJoin);
$('codeIn').addEventListener('keydown', function (e) { e.stopPropagation(); if (e.key === 'Enter') lobbyJoin(); });
$('copyBtn').addEventListener('click', function () { try { navigator.clipboard.writeText(NET.code); lobbyStatus('Код ' + NET.code + ' скопирован', '#9be564'); } catch (e) {} });
$('inviteBtn').addEventListener('click', function () { if (!NET.code) return; share('Залетай в «Гегич: Пакетный режим»! Код комнаты: ' + NET.code + '. Открой игру, «Онлайн с друзьями», введи код', BOT_URL + '?startapp=' + NET.code); });
$('vsStart').addEventListener('click', function () { vsHostStart(false); });
$('vsSwapLobby').addEventListener('click', function () { rotateRoles(); });
$('vsBots').addEventListener('click', function () { // этап 6.5: боты-полицейские - 0, 1, 2 (сколько влезает)
  if (!NET.host) return; var f = netBotsFree(); NET.bots = f ? (Math.min(NET.bots, f) + 1) % (Math.min(2, f) + 1) : 0;
  try { localStorage.setItem('gegich_bots', String(NET.bots)); } catch (e) {} roomBroadcast();
});
$('nickIn').value = (function () { try { return localStorage.getItem('gegich_nick') || ''; } catch (e) { return ''; } })();
$('nickIn').addEventListener('input', function () { try { localStorage.setItem('gegich_nick', $('nickIn').value.slice(0, 14)); } catch (e) {} });
$('nickIn').addEventListener('keydown', function (e) { e.stopPropagation(); });
$('lobbyBack').addEventListener('click', function () { netReset(); $('lobby').classList.add('hidden'); $('menu').classList.remove('hidden'); Game.screen = 'menu'; });
$('vsAgain').addEventListener('click', function () { if (RACE.active && RACE.solo) { var r0 = RACE.role, cm = RACE.mode === 'city', rl = RACE.mode === 'rally' ? RACE.rallyId : null; RACE.stop(); if (rl) raceRally(rl); else if (cm) raceCity(); else raceSolo(r0); return; } vsHostStart(false); });
$('vsSwap').addEventListener('click', function () { if (RACE.active && RACE.solo) { var r1 = otherRole(RACE.role); RACE.stop(); raceSolo(r1); return; } vsHostStart(true); });
$('vsMenu').addEventListener('click', function () {
  RACE.stop(); netReset(); set_VS(null); set_RAND(Math.random);
  $('vsOver').classList.add('hidden'); $('menu').classList.remove('hidden');
  if (Game.g) { Game.clearItems(); Game.g = null; }
  GUARD.visible = false; DeathFX.resetGegich(); Game.screen = 'menu'; Game.setScreen('menu'); updCar();
  UI.garage = false; $('shareBtn').textContent = 'ПОДЕЛИТЬСЯ';
});
sndBtn.addEventListener('click', function (e) { e.stopPropagation(); Snd.toggle(); Snd.start(); updSnd(); sndBtn.blur(); });
sndBtn.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
carBtn.addEventListener('click', function (e) { e.stopPropagation(); Game.useCar(); carBtn.blur(); });
carBtn.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
window.addEventListener('keydown', function (e) {
  if (e.repeat) return;
  var k = e.key;
  if (RACE.active || BENCH.active) return;
  if ((k === ' ' || k === 'Enter') && Game.screen === 'menu') { if (!$('menu').classList.contains('hidden') && !(e.target && e.target.tagName === 'INPUT')) { e.preventDefault(); raceCity(); } return; }
  if (k === 'ArrowLeft' || k === 'a' || k === 'A' || k === 'ф' || k === 'Ф') { Game.move(-1); e.preventDefault(); }
  else if (k === 'ArrowRight' || k === 'd' || k === 'D' || k === 'в' || k === 'В') { Game.move(1); e.preventDefault(); }
  else if (k === 'ArrowUp' || k === 'w' || k === 'W' || k === 'ц' || k === 'Ц') { Game.jump(); e.preventDefault(); }
  else if (k === 'ArrowDown' || k === 's' || k === 'S' || k === 'ы' || k === 'Ы') { Game.down(); e.preventDefault(); }
  else if (k === 'e' || k === 'E' || k === 'у' || k === 'У' || k === 'Shift') { Game.useCar(); e.preventDefault(); }
  else if (VS && Game.live() && (k === 'q' || k === 'Q' || k === 'й' || k === 'Й')) { Game.vsAbility(1); }
  else if (VS && Game.live() && (k === 'r' || k === 'R' || k === 'к' || k === 'К')) { Game.vsAbility(2); }
  else if (k === 'm' || k === 'M' || k === 'ь' || k === 'Ь') { Snd.toggle(); updSnd(); }
  else if (k === ' ' || k === 'Enter') { e.preventDefault(); if (Game.screen !== 'play') Game.startGame(); else if (k === ' ') Game.jump(); }
});
downPt = null; lastTap = 0; tapTimer = null; glc = $('gl');
glc.addEventListener('pointerdown', function (e) { downPt = { x: e.clientX, y: e.clientY }; });
glc.addEventListener('pointerup', function (e) {
  if (!downPt) return;
  var dx = e.clientX - downPt.x, dy = e.clientY - downPt.y, th = 32;
  downPt = null;
  if (Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > th) { if (dy < 0) Game.jump(); else Game.down(); return; }
  if (Math.abs(dx) > th) { Game.move(dx > 0 ? 1 : -1); return; }
  var now = Date.now();
  if (tapTimer && now - lastTap < 300) { clearTimeout(tapTimer); tapTimer = null; lastTap = 0; Game.useCar(); return; }
  lastTap = now;
  var rx = e.clientX / window.innerWidth;
  tapTimer = setTimeout(function () { tapTimer = null; if (rx < 0.38) Game.move(-1); else if (rx > 0.62) Game.move(1); else Game.jump(); }, 230);
});
glc.addEventListener('pointercancel', function () { downPt = null; });
rw_init();
cardamage_init();
rfx_init();
/* ---------- сам режим ---------- */
RACE = {
  active: false, built: false, keys: {}, tc: {}, camMode: 0, camYaw: 0, camPitch: 0, camZoom: 1, camIdle: 0,
  prepare: function () { while (!this.built) this.prepNext(); },
  prepNext: function () {
    var i = this.prepI || 0, S = RACE_PREP[i]; this.prepI = i + 1;
    if (this.prepI >= RACE_PREP.length) this.built = true;
    S.f.call(this);
    return S.k;
  },
  prepWorld: function () {
    var sc = this.scene = new THREE.Scene();
    sc.fog = new THREE.Fog(LOOK.raceFog, 80, 430);
    if (PBR) { var env0 = HDRI.gold_city || HDRI.night; sc.environment = env0 || bakeEnv(renderer, LOOK.raceEnv); sc.environmentIntensity = env0 ? LOOK.hdriK : LOOK.raceEnvK; } // 7.18: настоящее HDRI, если пришло; 11: сразу то, что будет в игре (золотой час) - шейдеры прогреваются с ним же
    this.cam = new THREE.PerspectiveCamera(64, window.innerWidth / window.innerHeight, 0.1, 520); // дальше 430 м всё равно туман, небо - сфера 470 м
    this.cam.layers.enable(NOMIR); // 7.18: слой «не отражать» основная камера видит
    this.rig = new ChaseRig(CAMW); this.frig = new FootRig(CAMW); this.shk = new Shaker(); this.cine = new Cine(CAMW); // кино-камера (этап 4.2)
    sc.add(this.hemi = new THREE.HemisphereLight(LOOK.hemi[0], LOOK.hemi[1], LOOK.hemi[2]));
    var sun = this.sun = new THREE.DirectionalLight(LOOK.moon[0], LOOK.moon[1]); sun.castShadow = true; var ms = QL.Q.p.shadowMap; sun.shadow.mapSize.set(ms, ms);
    var c = sun.shadow.camera; c.left = -48; c.right = 48; c.top = 48; c.bottom = -48; c.near = 1; c.far = 220; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.02; sc.add(sun); sc.add(sun.target);
    this.siren = new THREE.PointLight('#ff2030', 0, 18, 1.6); sc.add(this.siren);
    this.sky = rwSky(sc); rwBuild(sc);
    this.sunDisk = sunDiskMesh(); sc.add(this.sunDisk); // 9.7: диск солнца (яркий - светится в bloom, от него лучи)
    // этап 7.3: дальние кварталы за туманом (+ Исаакий, телебашня, Лахта по настоящим направлениям), неон над витринами
    this.skyline = makeSkyline(GU, 2104); sc.add(this.skyline);
    if (RW.spb) { this.farMarks = makeFarMarks(); sc.add(this.farMarks); }
    if (RW.neon && RW.neon.length) {
      var NA = neonAtlas(); this.neon = makeNeon(RW.neon, NA, GU); sc.add(this.neon);
      if (PBR) { // отражения вывесок в мокром асфальте - как у фонарей, своим цветом
        var NS = this.neonStreak = makeStreaks(RW.neon.length, '#ffffff', 4.2), NU = NS.material.uniforms, wmN = rwWetMask(), Mn = new THREE.Matrix4(), Cn = new THREE.Color();
        NU.uK.value = LOOK.streak[1] * 0.75; NU.uMask.value = wmN.tex; NU.uMaskT.value.set(wmN.x0, wmN.z0, 1 / wmN.size, 0); NU.uLen.value = 22; NU.uW.value = 1.6;
        RW.neon.forEach(function (s, i) { Mn.makeTranslation(s.x + s.nx * 1.4, 0.045, s.z + s.nz * 1.4); NS.setMatrixAt(i, Mn); NS.setColorAt(i, Cn.set(NA.rects[s.wi % NA.rects.length].col).multiplyScalar(0.9)); });
        NS.count = RW.neon.length; NS.instanceMatrix.needsUpdate = true; NS.instanceColor.needsUpdate = true; sc.add(NS);
      }
    }
    staticFreeze(sc); // 11: неподвижный город - без пересчёта матриц каждый кадр
  },
  prepCars: function () {
    var sc = this.scene;
    this.G = buildGegCar(); sc.add(this.G.root); this.Cs = []; for (var ci = 0; ci < 4; ci++) { var cm = buildCopCar(ci); cm.root.visible = false; sc.add(cm.root); this.Cs.push(cm); } this.C = this.Cs[0];
    // этап 5.2: «буханки» ОМОН для «Свободного города» (пять звёзд); пул полиции = 4 патрульные + 2 ОМОН
    this.Om = []; for (ci = 0; ci < 2; ci++) { var om = buildCopCar(4 + ci, 'omon'); om.root.visible = false; sc.add(om.root); this.Om.push(om); }
    carPrep(this.G); this.Cs.forEach(carPrep); this.Om.forEach(carPrep);
    this.fx = new RFx(sc); this.nukeFx = new NukeFx(sc, noiseTex()); // этап 4.3
    this.beacon = buildBeacon(); sc.add(this.beacon);
    // этап 5.3: маяки доп. заказов (Газель, ПАЗик) - оранжевые
    this.beaconX = [0, 1].map(function () { var b = buildBeacon(); b.traverse(function (o) { if (o.isMesh && o.material && o.material.blending === THREE.AdditiveBlending) { o.material = o.material.clone(); o.material.color.set('#ff8a3a'); } }); b.userData.ring.material = b.userData.ring.material.clone(); b.userData.ring.material.color.set('#ff8c42'); b.visible = false; sc.add(b); return b; });
    this.vasya = { m: buildVasya(), on: false, t: 0, next: 14 }; this.vasya.m.scale.setScalar(1.3); this.vasya.m.visible = false; sc.add(this.vasya.m);
    var nn = RW.nitroSpots.length;
    this.nitroM = new THREE.InstancedMesh(CylG(0.4, 0.4, 1.0, 14), mat('#d62828', { emissive: '#5a0000', emissiveIntensity: 0.6 }), nn);
    this.nitroC = new THREE.InstancedMesh(CylG(0.18, 0.18, 0.3, 10), mat('#e0e0e0'), nn);
    sc.add(this.nitroM); sc.add(this.nitroC);
    var gp = new THREE.BufferGeometry(); gp.setAttribute('position', new THREE.BufferAttribute(new Float32Array(nn * 3), 3));
    this.nitroG = new THREE.Points(gp, new THREE.PointsMaterial({ size: 3.2, map: GLOW, color: '#ff6a3d', transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending })); sc.add(this.nitroG);
    this.buildProps(sc);
    this.traffic = [];
    for (var i = 0; i < QL.Q.p.traffic; i++) { var tm = buildTrafficCar(i); sc.add(tm); this.traffic.push({ m: tm, n: i, sp0: VSPEC[vehType(i)] }); }
    // припаркованные: номера 100+ (свой список без автобусов и КамАЗов), отрезок столкновения - по длине машины
    var self0 = this; this.parkedCars = []; RW.parkedSpots.forEach(function (p, n) { var pn = 100 + n, pc = buildTrafficCar(pn), hl = Math.max(1.2, (pc.userData.L || 4.2) / 2 - 1.05); pc.position.set(p[0], RW.spb ? spbBase(RW, p[0], p[1]) : 0, p[1]); pc.rotation.y = p[2]; sc.add(pc); var bx = p[2] ? rwSeg(p[0] + Math.sin(p[2]) * hl, p[1] + Math.cos(p[2]) * hl, p[0] - Math.sin(p[2]) * hl, p[1] - Math.cos(p[2]) * hl, 1.05, 'parked', 1.6) : rwBox(p[0] - 1.1, p[1] - hl - 1, p[0] + 1.1, p[1] + hl + 1, 'parked', 1.6); self0.parkedCars.push({ m: pc, box: bx, x: p[0], z: p[1], a: p[2], n: pn }); });
    // трафик и припаркованные машины - батчами (нужен WEBGL_multi_draw; без него - как раньше)
    if (renderer.extensions.has('WEBGL_multi_draw')) {
      var CBt = this.carBatch = new CarBatch();
      this.traffic.forEach(function (T) { CBt.add(T.m); }); this.parkedCars.forEach(function (P) { CBt.add(P.m); });
      CBt.build(sc);
    }
    if (PBR && QL.Q.p.post >= 2) {
      var hs = new THREE.SpotLight(LOOK.hlSpot[0], LOOK.hlSpot[1], 46, 0.62, 0.7, 1.6), hz = -this.G.L / 2 - 0.25; hs.position.set(0, 0.75, hz); hs.target.position.set(0, -0.3, hz - 14);
      // 11: сам свет - прямо в сцене, на машине - только «точки крепления» (spotA): скрытая машина прятала свет, и three пересобирал ~40 шейдеров (фриз на втором старте)
      var sa0 = new THREE.Object3D(), sa1 = new THREE.Object3D(); sa0.position.copy(hs.position); sa1.position.copy(hs.target.position); this.G.body.add(sa0); this.G.body.add(sa1);
      sc.add(hs); sc.add(hs.target); this.G.spot = hs; this.G.spotA = [sa0, sa1]; this.G.cone.material.visible = false;
    }
    // ореолы всех машин - одним вызовом
    var GBr = [this.G.root].concat(this.Cs.map(function (c) { return c.root; }), this.Om.map(function (c) { return c.root; }), this.traffic.map(function (T) { return T.m; }), this.parkedCars.map(function (P) { return P.m; }));
    this.glowB = new GlowBatch(256); this.glowB.scan(GBr); sc.add(this.glowB.mesh);
    // отражения фар, стопов и мигалок в мокром асфальте - те же полосы, что у фонарей, но низкие и цветные
    if (PBR) {
      var CS = this.carStreak = makeStreaks(96, '#ffffff', 0.8), CSU = CS.material.uniforms, wm2 = rwWetMask();
      CSU.uK.value = LOOK.carStreak; CSU.uLen.value = 7; CSU.uW.value = 0.55; CSU.uDry.value = 0; CSU.uMask.value = wm2.tex; CSU.uMaskT.value.set(wm2.x0, wm2.z0, 1 / wm2.size, 0);
      CS.setColorAt(0, new THREE.Color(1, 1, 1)); CS.count = 0; sc.add(CS); this.glowB.streak = CS;
    }
    RW.nitroSpots.length = 0;
    raceExtrasPrepare(this); race3Prepare(this);
  },
  prepPeople: function () {
    var sc = this.scene, self = this; this.crowd = null;
    if (!PPL.ready) return;
    try {
      var nPed = QL.Q.p.peds || 30;
      this.npcCap = nPed;
      this.crowd = pplCrowd(sc, nPed + (this.sh ? this.sh.length : 0) + 36 /* этап 8: враги песочницы и враги друзей */, !!QL.Q.p.shadows, QL.Q.id === 'low' ? 16 : 26);
      // прохожие старого вида больше не рисуются
      [this.npcT, this.npcH, this.npcL].forEach(function (m) { if (m) sc.remove(m); });
      // бандиты: тело рисует толпа, остаются держатель (позиция, поворот) и вспышка
      (this.sh || []).forEach(function (s, i) { if (s.M.body) s.M.body.visible = false; s.M.muz.set(0.02, 1.43, 0.62); s.M.flash.position.copy(s.M.muz); s.look = banditLook(i); });
      // Вася
      var V = this.vasya; if (V && V.m) { sc.remove(V.m); }
      var vh = pplHero('vasya'); vh.root.scale.setScalar(1.06); vh.root.visible = false; sc.add(vh.root);
      var bag = rbox(0.24, 0.2, 0.08, 0.03, mat('#f7f7f7', { emissive: '#ffffff', emissiveIntensity: 0.4 }), 0, 0, 0, null); bag.position.set(0.02, 0.1, 0.06); vh.bones.hand_r.add(bag); bag.visible = false;
      var tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: textTex(['ВАСЯ НАРКОМАН'], 'rgba(20,20,30,0.75)', '#ffd23f', 512, 96, 44), depthTest: false })); tag.scale.set(3.2, 0.6, 1); tag.position.y = 2.45; vh.root.add(tag);
      vh.root.refs = { wbag: bag }; ['armL', 'armR', 'legL', 'legR', 'head', 'upper', 'pelvis'].forEach(function (k) { vh.root.refs[k] = new THREE.Object3D(); }); V.m = vh.root; V.h = vh;
      // меню: новый Гегич вместо большеголового
      if (!MENU_HERO) { set_MENU_HERO(pplHero('gegich')); MENU_HERO.root.scale.setScalar(1.32); MENU_HERO.gun = false; MENU_HERO.menuI = -1; MENU_HERO.menuT = 0; scene.add(MENU_HERO.root); MENU_HERO.root.visible = false; heroLook(MENU_HERO, PROFILE.PROF.gar.look); }
      // прогрев шейдеров: герои и толпа видимы на время prepGpu
      this.warmP = [pplHero('gegich'), pplHero('cop')];
      this.warmP.forEach(function (h, i) { h.root.position.set(i * 2, -50, 0); h.gun = true; h.update(0.01); sc.add(h.root); });
      vh.root.visible = true; vh.root.position.set(4, -50, 0); vh.update(0.01);
      this.crowd.list.forEach(function (im) { im.count = 1; im.visible = true; im.setMatrixAt(0, new THREE.Matrix4().makeTranslation(0, -50, 0)); });
    } catch (e) { if (window.console) console.error(e); this.crowd = null; }
  },
  prepGpu: function () {
    pruneShadowCasters(this.scene); raceDrawDistance();
    try { grassTick(this.cam, this.scene); } catch (e) { /* без травы */ } // 11: трава создаётся заранее - её шейдер собирается на загрузке, а не в первом кадре игры
    perfMatFix(this.scene); // 11
    if (!QL.Q.desktop) freeOnUpload(this.scene); // 11: телефон - копии геометрии пачек города в памяти JS не держим (они уже в видеокарте)
    if (this.nukeFx) this.nukeFx.warm(true);
    precompile(renderer, this.scene, this.cam);
    if (this.nukeFx) this.nukeFx.warm(false);
    if (this.warmP) { var sc = this.scene; this.warmP.forEach(function (h) { sc.remove(h.root); }); this.warmP = null; }
    if (this.vasya && this.vasya.h) this.vasya.h.root.visible = false;
    if (this.crowd) this.crowd.list.forEach(function (im) { im.count = 0; im.visible = false; });
  },
  start: function (seed, roster, solo) {
    this.prepare();
    if (LIGHT && LIGHT.shadow && LIGHT.shadow.map) { LIGHT.shadow.map.dispose(); LIGHT.shadow.map = null; } // 11: карта теней меню (2048, ~32 МБ видеопамяти) в игре не нужна - в меню создастся снова
    var self = this;
    if (typeof roster === 'string') roster = [{ id: 'me', role: roster, nick: 'Ты' }, { id: 'bot', role: otherRole(roster), nick: 'Бот' }];
    if (this.city) cityStop(this); this.city = null; if (this.sr) streetStop(this); if (this.bq) bqStop(this);
    this.mode = (solo || this.nextCoop) && this.nextMode ? this.nextMode : 'chase'; this.nextMode = null; // этап 5.2: 'city' - «Свободный город»
    this.coop = !solo && this.mode === 'city'; this.nextCoop = false;
    if (this.sbx) sbxStop(this); this.sbx = this.mode === 'city' && !this.noSbx; // этап 8: песочница - единый открытый мир пешком (RACE.noSbx - старый «Свободный город» для старых тестов) // этап 7.20: «Город вместе» - свободный город онлайн, все курьеры
    if (this.coop) roster = roster.filter(function (x) { return !x.bot; }).map(function (x) { return { id: x.id, role: 'gegich', nick: x.nick }; });
    else if (this.mode === 'city' || this.mode === 'rally') roster = [{ id: 'me', role: 'gegich', nick: 'Ты' }];
    coopReset(this);
    if (this.rally) rallyStop(this); this.rally = null;
    var myId = solo ? 'me' : NET.id;
    this.active = true; this.solo = !!solo; this.frozen = true; this.ended = false; this.t = 0; this.seed = seed;
    this.netRoster = solo ? null : roster.map(function (x) { var o = { id: x.id, role: x.role, nick: x.nick }; if (x.bot) { o.bot = 1; o.by = x.by; } return o; }); // этап 6.4: для возврата после перезапуска
    this.rng = seededRand(seed ^ 0x2104);
    var COPSP = RW.spawnC;
    this.list = []; this.byId = {}; var ci = 0;
    roster.forEach(function (p, pi) {
      var car;
      if (self.coop) { var sp0 = coopSpawn(pi); car = self.mkCar('gegich', sp0[0], sp0[1], sp0[2]); car.spec0 = VSPEC.zhiga; car.M = p.id === myId ? self.G : coopPalModel(self, car, 'zhiga', '', null); }
      else if (p.role === 'gegich' && !self.list.some(function (c) { return c.role === 'gegich'; })) { car = self.mkCar('gegich', RW.spawnG[0], RW.spawnG[1], RW.spawnG[2]); car.M = self.G; car.spec0 = VSPEC.zhiga; }
      else { if (ci >= 4) return; var sp = COPSP[ci]; car = self.mkCar('guard', sp[0], sp[1], sp[2]); car.ci = ci; car.M = self.Cs[ci]; car.spec0 = ci % 2 ? VSPEC.uaz : VSPEC.vesta; ci++; }
      car.id = p.id; car.nick = p.nick || 'Игрок'; car.local = p.id === myId; car.bot = !!solo && p.id === 'bot'; car.heard = performance.now();
      if (!solo && p.bot) { car.nbot = true; car.by = p.by; car.bot = p.by === myId; } // этап 6.5: бот-полицейский онлайн - ведёт хост, у остальных он как игрок
      car.remote = !car.local && !car.bot;
      self.list.push(car); self.byId[p.id] = car;
    });
    this.me = this.byId[myId] || this.list[0]; this.role = this.me.role;
    this.geg = this.coop ? this.me : this.list.filter(function (c) { return c.role === 'gegich'; })[0]; // этап 7.20: в «Городе вместе» у каждого Жига - своя
    this.cops = this.list.filter(function (c) { return c.role === 'guard'; });
    this.cars = { gegich: this.geg, guard: this.cops[0] };
    raceGarage(this, !!solo || this.coop); // этап 5.3 (7.20: в «Городе вместе» - тоже своя машина из гаража): машина Гегича из гаража (соло) или стоковая Жига с внешним видом игрока (онлайн)
    this.Cs.forEach(function (M, i) { M.root.visible = i < self.cops.length; M.used = i < self.cops.length; }); this.Om.forEach(function (M) { M.root.visible = false; M.used = false; });
    this.list.forEach(function (c) { self.resetModel(c.M); self.nameTag(c); });
    this.updOt(); race3Start(this);
    this.ar = 0; this.pk = 0; this.quack = 0; this.cd = {}; this.dyn = []; this.lastSend = 0; this.ls = null; this.lkT = null; this.sends = 0; this.lastHeard = performance.now();
    this.camA = this.me.a; this.camPos = null; this.shake = 0; this.cine.reset(); this.cine.solo = this.solo; this.shk.reset(); this.rig.reset(); this.frig.reset(); this.slowK = 1; Snd.slowFx(1); slowLook(0); RA.pk = 1; this.barsOn = false; document.body.classList.remove('cine'); this.ramCd = 0; this.maxSpd = 0; this.bellT = -1; this.hudT = 0; this.camYaw = this.camPitch = 0;
    (this.haz || []).forEach(function (h) { if (h.mesh) self.scene.remove(h.mesh); }); this.haz = [];
    var cix = this.coop ? Math.max(0, roster.map(function (x) { return x.id; }).indexOf(myId)) : 0; // этап 7.20: в «Городе вместе» у каждого свой порядок заказов (не толкаемся у одной двери)
    var idx = RW.spots.map(function (_, i) { return i; }), rr = seededRand(seed ^ 0x9e37 ^ (cix * 0x51f3));
    for (var i = idx.length - 1; i > 0; i--) { var j = Math.floor(rr() * (i + 1)), tmp = idx[i]; idx[i] = idx[j]; idx[j] = tmp; }
    this.extra = []; this.pkSeq = idx; this.pkPtr = this.nextPk(0, this.geg); this.pkMax = RACE_PK; playStart(this); // этап 5.1: заказы и стиль
    playSlots(this); // этап 5.3: Газель и ПАЗик берут несколько заказов
    if (this.sr) streetStop(this); if (this.stz) stashStop(this); if (this.bq) bqStop(this); if (this.mode === 'city') { this.pkMax = Infinity; cityStart(this); if (!this.sbx) { streetStart(this); stashStart(this); bqStart(this); } } this.arK = 1;
    if (this.mode === 'rally') { this.pkMax = Infinity; rallyStart(this); } // этап 5.4
    this.nitro = RW.nitroSpots.map(function () { return 0; });
    this.resetProps();
    this.buildTraffic(seed);
    raceExtrasStart(this);
    ['menu', 'over', 'lobby', 'vsOver'].forEach(function (id) { $(id).classList.add('hidden'); });
    hudEl.classList.remove('on'); carBtn.classList.add('hidden');
    $('rHud').classList.remove('hidden'); $('vasBubble').classList.remove('show');
    Game.screen = 'race';
    this.earn = 0; this.paused = false; document.body.classList.remove('results', 'paused');
    HUD.start(this);
    RA.start(); RA.ignite(this.me);
    if (this.expSave === undefined) this.expSave = renderer.toneMappingExposure; renderer.toneMappingExposure = LOOK.raceExp;
    bloomTune(QL.Q.p.bloomK || 1, 0.92); GU.uLit.value = LOOK.raceLit;
    raceWeather(this); // этап 5.4: ночь, белые ночи или дождь
    if (this.sbx) { this.onb = null; this.hintT = 0; $('onbCall').classList.add('hidden'); sbxStart(this); } else if (!this.coop) onbStart(this); else { this.onb = null; this.hintT = 0; $('onbCall').classList.add('hidden'); } // этап 5.4: первая смена - звонок Васи (в «Городе вместе» - нет)
    this.placeModels(0);
  },
  updOt: function () {
    var me = this.me;
    if (me.role === 'gegich') this.ot = this.copNear(me.x, me.z) || this.cops[0] || me; else this.ot = this.geg || me;
  },
  copNear: function (x, z) { var best = null, bd = 1e9; this.cops.forEach(function (c) { var d = Math.hypot(c.x - x, c.z - z) + (c.wreck > 0 ? 500 : 0); if (d < bd) { bd = d; best = c; } }); return best; },
  locals: function () { return this.list.filter(function (c) { return c.local || c.bot; }); },
  nameTag: function (c) {
    var M = c.M; if (M.tag) { M.root.remove(M.tag); if (this.coop) { M.tag.material.map.dispose(); M.tag.material.dispose(); } M.tag = null; }
    if (this.solo || c.local) return;
    var txt = c.nick + (this.coop && c.stars ? ' ' + starsTxt(c.stars).replace(/☆/g, '') : ''); c.tagS = c.stars || 0; // этап 7.20: звёзды друга над машиной
    var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: textTex([txt], this.coop && c.cst === 1 ? 'rgba(120,14,20,0.78)' : 'rgba(14,15,22,0.7)', c.role === 'gegich' ? '#ffd23f' : '#7bdff2', 256, 56, 30), depthTest: false, transparent: true }));
    sp.scale.set(3.2, 0.7, 1); sp.position.y = (M.H || 1.5) + 1.9; M.root.add(sp); M.tag = sp;
  },
  dropPlayer: function (id) {
    var c = this.byId[id]; if (!c || c.local) return;
    c.gone = true; c.M.root.visible = false; this.list.splice(this.list.indexOf(c), 1); delete this.byId[id];
    if (this.coop) { coopPalDrop(this, c); if (!c.off) this.toast((c.nick || 'ИГРОК') + ' ВЫШЕЛ', '#ff8c42'); coopPhanDrop(this, id); vsOverRefresh(); return; } // этап 7.20: остальные катаются дальше
    this.cops = this.list.filter(function (x) { return x.role === 'guard'; });
    this.toast((c.nick || 'ИГРОК') + ' ВЫШЕЛ', '#ff8c42', 'b');
    this.updOt();
    if (this.ended) return;
    if (c.role === 'gegich') this.end('guard', 'disconnect', false);
    else if (!this.cops.length) this.end('gegich', 'disconnect', false);
  },
  go: function () { this.frozen = false; this.toast(this.role === 'gegich' ? pick(['ГАЗУЙ! РАЗВЕЗИ ПАКЕТЫ!', 'ПАКЕТЫ САМИ СЕБЯ НЕ РАЗВЕЗУТ!', 'ЖИГА, ВПЕРЁД!']) : pick(['ВЗЯТЬ ЖИГУЛИ!', 'ВКЛЮЧАЮ МИГАЛКИ!', 'ГЕГИЧ, ТЕБЕ КРЫШКА!']), this.role === 'gegich' ? '#12A150' : '#2453FF', 'b'); },
  mkCar: function (role, x, z, a) { return { role: role, x: x, z: z, y: 0, vy: 0, a: a, vx: 0, vz: 0, vF: 0, vR: 0, st: 0, thr: 0, nitro: 1, nOn: false, spin: 0, spinDir: 1, flat: 0, air: false, airT: 0, wr: 0, roll: 0, pitch: 0, slip: 0, hb: false, brake: 0, blind: 0, slopeV: 0, hp: 100, wreck: 0, armor: 0, fly: 0, boost: 0, halu: 0, emp: 0, ghost: 0, mud: 0, slick: 0, smoke: 0, nonitro: 0, ai: { path: [], tPlan: 0, stuck: 0, rev: 0, abT: 3 } }; },
  stop: function () {
    document.body.classList.remove('racing', 'onfoot', 'disco', 'aiming', 'cine'); if (document.pointerLockElement) try { document.exitPointerLock(); } catch (e) {}
    if (this.cine) { this.cine.reset(); this.slowK = 1; this.barsOn = false; } Snd.slowFx(1); slowLook(0); RA.pk = 1;
    if (PAUSE.on) pauseClose(true);
    document.body.classList.remove('results');
    if (!this.active) return; this.active = false; this.paused = false; RA.stop(); raceExtrasStop(this); Notify.clear();
    if (this.city) { cityStop(this); this.city = null; } if (this.sr) streetStop(this); if (this.stz) stashStop(this); if (this.bq) bqStop(this);
    if (this.sbx) { sbxStop(this); this.sbx = false; } document.body.classList.remove('sbx');
    coopReset(this); // этап 7.20: машины друзей и призраки
    if (this.expSave !== undefined) { renderer.toneMappingExposure = this.expSave; this.expSave = undefined; }
    bloomTune(0.85, 1.0); GU.uLit.value = LOOK.menuLit;
    $('rHud').classList.add('hidden'); $('vasBubble').classList.remove('show');
  },
  nextPk: function (from, car) {
    var n = this.pkSeq.length;
    for (var k = from; k < from + n; k++) { if (this.spotBusy(k)) continue; var s = RW.spots[this.pkSeq[k % n]], d = Math.hypot(s[0] - car.x, s[1] - car.z); if (d > 100 && d < 270) return k; }
    for (k = from; k < from + n; k++) { if (this.spotBusy(k)) continue; s = RW.spots[this.pkSeq[k % n]]; if (Math.hypot(s[0] - car.x, s[1] - car.z) > 70) return k; }
    return from;
  },
  // этап 5.3: точка занята другим заказом (у Газели и ПАЗика заказов несколько; в онлайне extra пустой)
  spotBusy: function (k) {
    if (!this.extra || !this.extra.length) return false;
    var n = this.pkSeq.length, si = this.pkSeq[k % n];
    if (k !== this.pkPtr && this.pkSeq[this.pkPtr % n] === si) return true;
    for (var i = 0; i < this.extra.length; i++) if (this.extra[i].ptr !== k && this.pkSeq[this.extra[i].ptr % n] === si) return true;
    return false;
  },
  pkSpot: function () { if (srOn(this)) return this.sr.finSp; if (this.rally) { var c = this.rally.run.next; return c.sp || (c.sp = [c.x, c.z, rwBaseY(c.x, c.z)]); } return RW.spots[this.pkSeq[this.pkPtr % this.pkSeq.length]]; },
  spotOf: function (ptr) { return RW.spots[this.pkSeq[ptr % this.pkSeq.length]]; },
  buildTraffic: RTRAF.buildTraffic,
  trafRoute: RTRAF.trafRoute,
  trafRespawn: RTRAF.trafRespawn,
  tSample: RTRAF.tSample,
  _tsP: [0, 0], _tsQ: [0, 0], _tsR: [0, 0],
  updTraffic: RTRAF.updTraffic,
  trafWant: RTRAF.trafWant,
  trafficHit: RTRAF.trafficHit,
  boom: function (x, y, z, k) {
    var F = this.fx, G = F.gpu, gy = rwGroundH(x, z, y);
    G.one('flash', x, y + 0.6, z, 0, 0, 0, 0.25, '#ffc880', 3.5 * k + 2);
    G.burst('fire', x, y, z, '#ffffff', F.n(16 * k + 4), 5.5 * k, 1.05, 3, 0, 0, { size: 1.5 * k + 0.7, spread: 1.4 });
    G.burst('spark', x, y, z, '#ffd27a', F.n(44 * k), 15 * k, 1.1, 5);
    G.burst('ember', x, y + 0.5, z, '#ff9a3a', F.n(14 * k), 4, 2.6, 3, 0, 0, { spread: 1.5 });
    G.burst('dark', x, y + 1, z, '#3a3431', F.n(12 * k + 2), 2.2, 3.6, 2.2, 0, 0, { size: 1.8 * k + 0.9, spread: 2 });
    G.debris(x, y + 0.4, z, '#2e2e33', F.n(9 * k + 2), 9 * k, 6, 0.15);
    for (var di = 0, dn = F.n(10 * k + 2); di < dn; di++) { var da = di / dn * 6.283, ds = 7 + Math.random() * 5; G.one('dust', x + Math.cos(da) * 1.5, gy + 0.8, z + Math.sin(da) * 1.5, Math.cos(da) * ds, 0.8, Math.sin(da) * ds, 2.2 + Math.random(), '#857b70', 1.3 + k * 0.8, 0.8); }
    this.boomL = Math.max(this.boomL || 0, Math.min(1.2, k + 0.2)); this.boomP = [x, y + 2, z]; // отсвет взрыва на домах и асфальте (placeModels)
    var d = Math.hypot(x - this.me.x, z - this.me.z); if (d < 120) { RA.boom(clamp(1 - d / 120, 0.1, 1)); this.shake = Math.max(this.shake, clamp(1 - d / 40, 0, 1)); }
    if (d < 60) this.shk.kick(this.me.x - x, 0.5, this.me.z - z, (1 - d / 60) * 0.4 * Math.min(1, k + 0.3), { f: 3.2, d: 5, rp: (1 - d / 60) * 0.03, dur: 1.1 }); // взрывная волна толкает камеру от взрыва
  },
  step: function (car, inp, dt) {
    if (car.pass && car.local) { sbxPassStep(this, car, dt); return; } // 9.9: пассажир едет с другом
    if (car.mv && car.local) { milStep(this, car, inp, dt); return; } // 10.3: танк, вертолёт, самолёт
    if (car.foot) { raceFootStep(this, car, inp, dt); return; }
    var S = car.spec || car.spec0 || RSPEC[car.role], a = car.a, fx = -Math.sin(a), fz = -Math.cos(a), rx = Math.cos(a), rz = -Math.sin(a);
    var vF = car.vx * fx + car.vz * fz, vR = car.vx * rx + car.vz * rz;
    if (car.wreck > 0) inp = { gas: 0, brake: 1, steer: 0 };
    // нитро (этап 3.3): Shift, двойное нажатие на газ или кнопка-спидометр; у Васи-буста - бесконечное
    car.nOn = !!inp.nitro && car.nitro > 0.02 && !car.air && car.wreck <= 0 && !(car.emp > 0) && !(car.stall > 0) && !(car.nonitro > 0) && !(car.fly > 0) && (inp.gas > 0 || car.bot);
    if (car.nOn && car.boost <= 0) car.nitro = Math.max(0, car.nitro - dt * 0.3 * (S.nitD || 1)); else if (!car.nOn) car.nitro = Math.min(1, car.nitro + dt * (car.local ? 0.024 : 0.035) * (S.nitC || 1)); // этап 5.1: у игрока остальное заряжает стиль; 5.3: прокачка нитро
    var max = S.max * (car.flat > 0 ? 0.5 : 1) * (car.bot ? 0.93 : 1) * (car.spK || 1) * (car.heliSlow > 0 ? 0.78 : 1) * (car.mud > 0 ? 0.38 : 1) * (car.smoke > 0 ? 0.8 : 1) * (car.nOn ? 1.25 : 1);
    car.thr = inp.gas; car.brake = inp.brake; car.hb = !!inp.hb;
    var steerIn = inp.steer; if (car.halu > 0) steerIn = clamp(steerIn + Math.sin(this.t * 1.7) * 0.07, -1, 1); // этап 5.5: руль ведёт слабее
    car.st += (steerIn - car.st) * Math.min(1, dt * (car.bot ? 6 : 9));
    // физика (этап 3.3, src/vehicles/drive.js): рысканье с инерцией, занос по пределу сцепления, помощник дрифта, ручник
    if (this.wetK < 1 && car.local) { if (!car.wetS || car.wetS.base !== S) car.wetS = Object.assign({}, S, { latG: (S.latG || 36) * this.wetK, grip: S.grip * this.wetK, base: S }); S = car.wetS; } // этап 5.4: дождь - мокрый асфальт
    if (!car.air || car.fly > 0) { var axL = driveGround(car, S, inp, dt, max, { bot: car.bot }); car.axS = (car.axS || 0) + (axL - (car.axS || 0)) * Math.min(1, dt * 8); }
    else driveAir(car, inp, dt);
    ['spin', 'flat', 'blind', 'armor', 'emp', 'ghost', 'slick', 'smoke'].forEach(function (k) { if (car[k] > 0) car[k] -= dt; });
    if ((car.local || car.bot) && car.wreck <= 0 && car.hp < 100 && this.t - (car.lastDmg || 0) > 5) car.hp = Math.min(100, car.hp + dt * 1.5);
    var ox = car.x, oz = car.z;
    car.x += car.vx * dt; car.z += car.vz * dt;
    if (car.fly > 0) {
      car.fly -= dt; var ty = 24 + Math.sin(this.t * 2) * 0.6; car.y += (ty - car.y) * Math.min(1, dt * 1.6); car.vy = 0; car.air = false;
      if (car.fly <= 0) { if (rwInBuilding(car.x, car.z, car.y - 2)) car.fly = 0.3; else { car.air = true; car.vy = 0; car.airT = 0; } }
      this.collide(car, dt); return;
    }
    var h = rwGroundH(car.x, car.z, car.y);
    if (!car.air && h - car.y > 0.7) { car.x = ox; car.z = oz; car.vx *= -0.3; car.vz *= -0.3; this.crashFx(car, 12, undefined, undefined, 'wall'); h = rwGroundH(ox, oz, car.y); }
    if (rwBridgeClosed(car.x, car.z, CAR_R * 0.8) && car.y < 6) { if (Math.abs(oz) >= RW.CW + 0.3 + CAR_R * 0.8) { car.x = ox; car.z = oz; } else car.z = Math.sign(oz || 1) * (RW.CW + 0.4 + CAR_R * 0.8); var vz0 = Math.abs(car.vz); car.vz *= -0.35; car.vx *= 0.6; this.crashFx(car, vz0, undefined, undefined, 'wall'); }
    this.collide(car, dt); bridgeCar(this, car, dt);
    if (!car.air) {
      if (h < car.y - 0.4) { car.air = true; car.airT = 0; car.vy = clamp(car.slopeV, -2, 15); car.airZ = car.z; car.airX = car.x; bridgeTakeoff(this, car); }
      else { car.slopeV = dt > 0 ? clamp((h - car.y) / dt, -20, 20) : 0; car.y = h; }
    }
    if (car.air) {
      car.vy -= 25 * dt; car.y += car.vy * dt; car.airT += dt;
      var hh = rwGroundH(car.x, car.z, car.y + 0.5);
      if (car.y <= hh) {
        var imp = -car.vy; car.y = hh; car.air = false; car.vy = 0; car.slopeV = 0; if (car.bj) bridgeLand(this, car, hh);
        if (imp > 5) { if (car.local) { Snd.land(); this.shake = Math.max(this.shake, Math.min(0.6, imp / 32)); this.shk.kick(0, -1, 0, Math.min(0.55, imp * 0.03), { f: 2.4, d: 4.2, rp: -Math.min(0.05, imp * 0.0026), dur: 1.5 }); } this.fx.emit('dust', car.x, hh + 0.25, car.z, '#8c8276', Math.round(6 + Math.min(10, imp * 0.6)), 3 + imp * 0.2, 1.6, 0.5, car.vx * 0.3, car.vz * 0.3, { size: 1.3 }); car.bounce = Math.min(0.5, imp / 30); if (imp > 14) this.damage(car, (imp - 14) * 2, 'land'); }
        if (car.local) raceOnLand(this, car);
      }
    }
    if (car.y < -0.6 && rwInWater(car.x, car.z) && !car.sunk) this.sink(car);
    if (car.sunk) { car.sunk -= dt; car.vx = car.vz = 0; if (car.sunk <= 0) this.respawn(car); }
    if (car.wreck > 0) { car.wreck -= dt; if (Math.random() < 0.7) this.fx.emit('fire', car.x, car.y + 1, car.z, '#ffffff', 1, 0.8, 0.9, 1.8, 0, 0, { size: 0.85, spread: 2 }); if (Math.random() < 0.25) this.fx.emit('dark', car.x, car.y + 2, car.z, '#3a3431', 1, 0.6, 3, 1.8, 0, 0, { size: 1.5, spread: 1 }); if (car.wreck <= 0) this.respawn(car); }
  },
  collide: function (car, dt) {
    var S = car.spec || car.spec0, CC = S && S.circ ? S.circ : CIRC1, sa = Math.sin(car.a), ca = Math.cos(car.a);
    for (var q = 0; q < CC.length; q++) this.collideC(car, CC[q][0], CC[q][1], sa, ca);
    this.propHit(car, true);
  },
  /* один круг столкновений машины: смещение oz назад от центра, радиус R0 */
  collideC: function (car, oz, R0, sa, ca) {
    var px = car.x + sa * oz, pz = car.z + ca * oz, CAR_R = R0;
    var all = rwQuery(px, pz, CAR_R + 1).concat(this.dyn), i;
    for (i = 0; i < all.length; i++) {
      var c = all[i], ch = c.h || 99; if (car.y > ch - 0.4 || car.y + 1.4 < (c.y0 || 0)) continue;
      var nx, nz, pen;
      if (c.box) {
        var qx = clamp(px, c.x0, c.x1), qz = clamp(pz, c.z0, c.z1), dx = px - qx, dz = pz - qz, d2 = dx * dx + dz * dz;
        if (d2 >= CAR_R * CAR_R) continue;
        if (d2 < 1e-6) { var px0 = px - c.x0, px1 = c.x1 - px, pz0 = pz - c.z0, pz1 = c.z1 - pz, mn = Math.min(px0, px1, pz0, pz1); nx = mn === px0 ? -1 : (mn === px1 ? 1 : 0); nz = mn === pz0 ? -1 : (mn === pz1 ? 1 : 0); if (nx) nz = 0; pen = mn + CAR_R; }
        else { var d = Math.sqrt(d2); nx = dx / d; nz = dz / d; pen = CAR_R - d; }
      } else if (c.seg) { var sh = rwSegHit(c, px, pz, CAR_R); if (!sh) continue; nx = sh.nx; nz = sh.nz; pen = sh.pen; } else {
        var ddx = px - c.x, ddz = pz - c.z, dd = Math.hypot(ddx, ddz), rr = CAR_R + c.r; if (dd >= rr) continue;
        if (dd < 1e-4) { ddx = 1; dd = 1; } nx = ddx / dd; nz = ddz / dd; pen = rr - dd;
      }
      car.x += nx * pen; car.z += nz * pen; px += nx * pen; pz += nz * pen;
      var vn = car.vx * nx + car.vz * nz;
      if (vn < 0) { car.vx -= 1.3 * vn * nx; car.vz -= 1.3 * vn * nz; car.vx *= 0.92; car.vz *= 0.92; this.crashFx(car, -vn, px - nx * CAR_R, pz - nz * CAR_R, 'wall'); if (-vn > 8) this.damage(car, (-vn - 8) * 1.1, 'wall'); }
    }
    for (i = 0; i < this.traffic.length; i++) {
      var T = this.traffic[i]; if (car.y > 1.6 || T.stolen || Math.abs(car.x - T.x) > 12 || Math.abs(car.z - T.z) > 12) continue;
      var TC = T.sp0 && T.sp0.circ ? T.sp0.circ : TCIRC1, ts = Math.sin(T.m.rotation.y), tc = Math.cos(T.m.rotation.y), best = null;
      for (var k = 0; k < TC.length; k++) { var cxk = T.x + ts * TC[k][0], czk = T.z + tc * TC[k][0], dk = Math.hypot(px - cxk, pz - czk), rk = CAR_R + TC[k][1]; if (dk < rk && (!best || rk - dk > best[2])) best = [cxk, czk, rk - dk, dk]; }
      if (!best) continue;
      var tx = px - best[0], tz = pz - best[1], td = Math.max(1e-4, best[3]);
      var tnx = tx / td, tnz = tz / td; car.x += tnx * best[2]; car.z += tnz * best[2]; px += tnx * best[2]; pz += tnz * best[2];
      var rvn = (car.vx - T.vx) * tnx + (car.vz - T.vz) * tnz;
      if (rvn < 0) {
        var Sk = car.spec || car.spec0, mk = Sk && Sk.big ? clamp(1500 / carKg(car), 0.15, 1) : 1; // КамАЗ, автобус и Газель проходят сквозь поток
        car.vx -= 1.4 * mk * rvn * tnx; car.vz -= 1.4 * mk * rvn * tnz; this.crashFx(car, -rvn * Math.sqrt(mk), px - tnx * CAR_R, pz - tnz * CAR_R, 'traffic'); T._hitT = car._hitT = this.t;
        if (-rvn > 5) { this.damage(car, (-rvn - 5) * 0.9 * mk, 'traffic'); if (car.local || car.bot) this.trafficHit(T, (-rvn - 3) * 3 / mk, car); }
        if (car.local && T.honk <= 0 && -rvn > 4 && T.wreck <= 0) { T.honk = 3; Snd.honk(); this.toast(pick(TRAFFIC_LINES), '#ff8c42'); }
      }
    }
  },
  crashFx: function (car, imp, x, z, src) {
    if (imp < 6) return;
    if (car.local && imp >= 10) playHit(this, imp, src === 'wall'); // этап 5.1: хрупкий груз, удар в стену срывает цепочку стиля
    if (car.local && this.city && imp > 8 && src === 'traffic') cityOffense(this, 'crash');
    if (car.local && car === this.me && this.bq && bqDent(this.bq, this.t, imp)) this.toast(bqLine('dent') + ' · -' + PROFILE.rub(BQ.dentPay), '#ffb38a'); // этап 7.5: корюшка помялась
    x = x === undefined ? car.x : x; z = z === undefined ? car.z : z;
    if ((car.local || car.bot) && !this.frozen && !this.ended) { carImpact(this, car, x, z, imp); car.w = (car.w || 0) + (Math.random() - 0.5) * Math.min(imp, 25) * 0.05; }
    this.fx.emit('spark', x, car.y + 0.7, z, '#ffd27a', Math.min(30, imp * 1.5), 6, 0.5, 2);
    if (imp > 9) { this.fx.gpu.debris(x, car.y + 0.6, z, imp > 15 ? '#cfd8e0' : '#2c2c30', this.fx.n(imp > 15 ? 6 : 3), 3.5, 2.5, 0.06, (car.vx || 0) * 0.3, (car.vz || 0) * 0.3, 4); this.fx.gpu.burst('dust', x, car.y + 0.5, z, '#9a9086', this.fx.n(2), 1.5, 1.2, 0.6, 0, 0, { size: 0.8, alpha: 0.7 }); }
    if (car.local) { if (imp > 11) Snd.crash(); else Snd.hit(); this.shake = Math.max(this.shake, Math.min(1, imp / 30)); var sg = Math.random() < 0.5 ? -1 : 1; this.shk.kick(x - car.x, 0.2, z - car.z, Math.min(0.4, imp * 0.017), { f: 4.5, d: 7, ry: Math.min(0.035, imp * 0.0016) * sg, rr: -Math.min(0.045, imp * 0.002) * sg, dur: 0.9 }); hap(imp > 11 ? 'heavy' : 'medium'); }
    else if (Math.hypot(car.x - this.me.x, car.z - this.me.z) < 40) Snd.smash();
  },
  damage: function (car, amt, src) {
    if (car.foot) { if (car.local && !this.frozen && !this.ended) raceFootHurt(this, car, amt * 4, src); return; }
    if (!(car.local || car.bot) || car.wreck > 0 || car.sunk || this.frozen || this.ended || amt <= 0) return;
    if (car.armor > 0) { if (src === 'bullet') this.fx.emit('spark', car.x, car.y + 1, car.z, '#7bdff2', 3, 3, 0.3, 1); return; }
    car.hp = Math.max(0, car.hp - amt * (car.spec || car.spec0 || RSPEC[car.role]).arm); car.lastDmg = this.t;
    if (car.local && amt > 3) { var f = $('rDmg'); f.classList.remove('on'); void f.offsetWidth; f.classList.add('on'); }
    if (car.hp <= 0) this.wreck(car);
  },
  wreck: function (car) {
    car.wreck = 3.5; car.hp = 0; this.boom(car.x, car.y + 0.8, car.z, 1);
    if (car.local) this.cine.wreck(car, Math.atan2(this.cam.position.x - car.x, this.cam.position.z - car.z), 7.5 + (car.M && car.M.L ? Math.max(0, car.M.L - 4.3) : 0));
    else if ((car.role === 'guard' || car.racer) && this.role === 'gegich' && !this.me.foot && Math.hypot(car.x - this.me.x, car.z - this.me.z) < 35) this.cine.takedown(car, this.me);
    if ((car.role === 'guard' || car.racer) && this.me.role === 'gegich' && car.lastRamBy === this.me.id && this.t - (car.lastRamT || -9) < 2.5) playEvent(this, 'takedown');
    if (car.local) this.toast(pick(['ТАЧКА В ХЛАМ!', 'ВСЁ, ПРИЕХАЛИ...', 'ГДЕ МОИ ЗАПЧАСТИ?!']), '#D9261C', 'b');
    else if (!car.racer) this.toast(car.role === 'gegich' ? 'ЖИГУ РАЗНЕСЛО!' : 'ПАТРУЛЬКУ РАЗНЕСЛО!', '#12A150', 'b'); /* этап 7.2: про гонщика скажет streetTick */
    if (car.role === 'gegich' && car === this.geg && (this.solo || this.role === 'gegich')) { if (this.cops.some(function (c) { return c.wreck <= 0 && !c.calm && Math.hypot(c.x - car.x, c.z - car.z) < 45; })) { if (this.sbx) { /* 12: без задержаний */ } else if (this.coop) coopBust(this, 'wreck'); else this.end('guard', 'wreck', true); } } // 7.20: в «Городе вместе» - отсидка, смена дальше
    if (this.city && car.role === 'guard' && car.lastRamBy === this.me.id && car.lastRamAgg && this.t - (car.lastRamT || -9) < 2.5) cityOffense(this, 'takedown'); // полиция разбилась о Жигу сама - не в розыск
  },
  sink: function (car) {
    car.sunk = 1.8; RA.splash();
    this.fx.emit('splash', car.x, 0, car.z, '#bfe3ff', 60, 7, 1.2, 7); this.fx.emit('spray', car.x, 0.4, car.z, '#dcefff', 10, 4, 1.8, 2.5, 0, 0, { size: 1.3, spread: 3 });
    if ((car.local || car.bot) && !car.racer) this.toast(car.role === 'gegich' ? 'ГЕГИЧ ИСКУПАЛСЯ В КАНАЛЕ!' : 'ПОЛИЦИЯ НЫРНУЛА В КАНАЛ!', '#2453FF', car.local ? 'b' : '');
  },
  respawn: function (car) {
    var vi = rwNearV(car.x, car.z, function (v) { return !v.round && !rwInWater(v.x, v.z) && v.n.length >= 1; }), v = RW.gv[vi], nb = RW.gv[v.n[0]];
    var dx = nb.x - v.x, dz = nb.z - v.z, l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    var mv = Math.min(8, l / 2); car.x = v.x + dx * mv - dz * 3.5; car.z = v.z + dz * mv + dx * 3.5; car.y = 0; car.vy = 0; car.air = false; car.vx = car.vz = 0; car.fly = 0;
    car.a = Math.atan2(-dx, -dz); car.sunk = 0; car.w = 0; car.nOn = false; car.roll = car.pitch = car.rollV = car.pitchV = 0;
    if (car.hp <= 0) { car.hp = 100; car.wreck = 0; car.armor = 2; carRepair(car); }
    if (car.local) this.camPos = null;
  },
  resetModel: function (M) {
    if (M.v3) { carRestore(M); M.off = {}; M.zoff = {}; M.offP.fill(0); M.crack = 0; M.dirtyN = false; M.mats.forEach(function (m) { m.m.color.copy(m.base); }); M.hpShown = 100; M.wrShown = 0; M.body.scale.set(1, 1, 1); return; }
    for (var k in M.parts) M.parts[k].forEach(function (p) { p.o.visible = true; });
    M.glass.forEach(function (g) { g.visible = true; }); M.off = {};
    M.mats.forEach(function (m) { m.m.color.copy(m.base); }); M.hpShown = 100; M.body.scale.set(1, 1, 1);
  },
  updDamage: function (car, M) {
    var hp = car.hp, self = this, wr = car.wreck > 0 ? 1 : 0;
    if (Math.abs(hp - M.hpShown) < 0.5 && M.wrShown === wr) return;
    var own = car.local || car.bot;
    DETACH.forEach(function (d) {
      var name = d[1], off = hp < (M.v3 && own ? d[2] : d[0]) || !!(M.zoff && M.zoff[name]);
      if (off && !M.off[name]) {
        M.off[name] = 1;
        if (M.v3) { if (M.parts[name]) { carPartSet(self, M, name, true, car); if (name === 'glass' && car.local) RA.glass(); } }
        else if (name === 'glass') { M.glass.forEach(function (g) { g.visible = false; }); self.fx.emit('spark', car.x, car.y + 1.3, car.z, '#cfe8ff', 24, 5, 0.6, 3); if (car.local) RA.glass(); }
        else (M.parts[name] || []).forEach(function (p) { if (p.o.visible) self.fx.fling(p.o, car); });
      } else if (!off && M.off[name]) {
        M.off[name] = 0;
        if (M.v3) carPartSet(null, M, name, false, car);
        else if (name === 'glass') M.glass.forEach(function (g) { g.visible = true; }); else (M.parts[name] || []).forEach(function (p) { p.o.visible = true; });
      }
    });
    var k = clamp(1 - hp / 100, 0, 1) * 0.6 + wr * 0.35, dark = new THREE.Color('#1c1a1a');
    M.mats.forEach(function (m) { m.m.color.copy(m.base).lerp(dark, k); });
    M.body.scale.set(1 - k * 0.04, 1 - k * 0.08, 1 - k * 0.03);
    M.hpShown = hp; M.wrShown = wr;
  },
  input: function () {
    var k = this.keys, t = this.tc;
    var jx = t.jx || 0, jy = t.jy || 0, brk = (k.brake || t.brake) ? 1 : 0, gas = (k.gas || t.gas) ? 1 : 0;
    if (PREF.autogas && IS_TOUCH && !brk && this.me && !this.me.foot) gas = 1;
    var tilt = PREF.tilt && IS_TOUCH && this.me && !this.me.foot ? TILT.v : 0;
    var steer = clamp(((k.right || t.right) ? 1 : 0) - ((k.left || t.left) ? 1 : 0) + jx * 1.15 + tilt, -1, 1), hb = !!k.hb;
    // на телефоне ручника нет: тормоз + руль на скорости = занос (тормозит слабо, срывает зад)
    if (IS_TOUCH && brk && Math.abs(steer) > 0.5 && this.me && !this.me.foot && Math.abs(this.me.vF || 0) > 11) { hb = true; brk = 0.3; }
    return { jump: !!(k.hb || t.jump), gas: gas, brake: brk, steer: steer, hb: hb, nitro: !!(k.nitro || t.nitro), mx: clamp((k.right ? 1 : 0) - (k.left ? 1 : 0) + jx, -1, 1), mz: clamp((k.gas ? 1 : 0) - (k.brake ? 1 : 0) - jy, -1, 1) };
  },
  nearNode: RCHASE.nearNode,
  nodePos: RCHASE.nodePos,
  bfs: RCHASE.bfs,
  aiInput: RCHASE.aiInput,
  ability: RCHASE.ability,
  blockSpot: RHAZ.blockSpot,
  addHaz: RHAZ.addHaz,
  updHaz: RHAZ.updHaz,
  hazHit: RHAZ.hazHit,
  horn: function (car) {
    if (this.frozen && car.local) return;
    var key = (car.local ? 'me' : 'bot') + 'horn'; if ((this.cd[key] || 0) > 0) return; this.cd[key] = 2.2;
    var d = car.local ? 0 : Math.hypot(car.x - this.me.x, car.z - this.me.z), k = clamp(1 - d / 140, 0.05, 1);
    if (car.role === 'gegich') { RA.melody(k); if (car.local) this.toast(pick(GEG_HORN), '#ffd23f'); if (!car.local && this.role === 'guard') { this.reveal = Math.max(this.reveal || 0, 3); this.toast('ГЕГИЧ ПОСИГНАЛИЛ - ЗАСЕКЛИ!', '#9be564'); } }
    else { this.quack = 1.3; RA.radio(k); var line = pick(MEGAPHONE); if (k > 0.25) setTimeout(function () { rSay(line, 0.7, 1.05); }, 250); if (car.local || k > 0.25) this.toast('📢 ' + line.toUpperCase(), '#7bdff2'); }
    if (car.local && !this.solo) netSend({ t: 'rhorn' });
  },
  netKey: RNET.netKey,
  sendDue: RNET.sendDue,
  netGd: RNET.netGd,
  send: RNET.send,
  sendBots: RNET.sendBots,
  netGdOf: RNET.netGdOf,
  botContact: RNET.botContact,
  onNet: RNET.onNet,
  netFollow: RNET.netFollow,
  rules: function (dt) {
    var g = this.geg, auth = this.solo || this.role === 'gegich', self = this;
    var s = srOn(this) ? RW.spots[this.pkSeq[this.pkPtr % this.pkSeq.length]] : this.pkSpot(); // этап 7.2: маяк ведёт на финиш, заказ - на месте
    if (auth && g && !this.rally && !this.sbx && !g.air && g.wreck <= 0 && Math.hypot(g.x - s[0], g.z - s[1]) < 4.2 && Math.abs(g.y - (s[2] || 0)) < 2) {
      playDeliver(this, g); // этап 5.1: оплата заказа (чаевые, условие, множитель стиля) - до pk++, пока заказ текущий
      this.pk++; Snd.steal(); Snd.coin(); this.fx.emit('spark', s[0], (s[2] || 0) + 2, s[1], '#ffd23f', 40, 7, 0.9, 5);
      if (!g.local) this.toast('ЖИГА ДОСТАВИЛА ЗАКАЗ ' + this.pk + '/' + RACE_PK, '#FF8A1F', 'b');
      if (g.local) this.addPts(1);
      this.pkPtr = this.nextPk(this.pkPtr + 1, g);
      if (!this.solo && !this.coop) netSend({ t: 'rpk', n: this.pk, p: this.pkPtr }); // 7.20: в «Городе вместе» заказы у каждого свои
      if (this.city && g.local) cityOffense(this, 'order');
      if (this.pk >= RACE_PK && this.mode !== 'city') { this.end('gegich', 'packages', true); return; }
      playSlots(this);
    }
    // этап 5.3: дополнительные заказы (Газель, ПАЗик) - только у своей машины в одиночной игре
    if (auth && g && g.local && this.extra.length && !g.air && g.wreck <= 0) for (var xi = 0; xi < this.extra.length; xi++) {
      var xe = this.extra[xi], xs = RW.spots[this.pkSeq[xe.ptr % this.pkSeq.length]];
      if (Math.hypot(g.x - xs[0], g.z - xs[1]) < 4.2 && Math.abs(g.y - (xs[2] || 0)) < 2) {
        playDeliver(this, g, xe.ord); this.pk++; Snd.steal(); Snd.coin(); this.fx.emit('spark', xs[0], (xs[2] || 0) + 2, xs[1], '#ff8c42', 40, 7, 0.9, 5); this.addPts(1);
        this.extra.splice(xi, 1); playSlots(this);
        if (this.city) cityOffense(this, 'order');
        if (this.pk >= RACE_PK && this.mode !== 'city') { this.end('gegich', 'packages', true); return; }
        break;
      }
    }
    for (var i = 0; i < RW.nitroSpots.length; i++) {
      if (this.nitro[i] > 0) { this.nitro[i] -= dt; continue; }
      var ns = RW.nitroSpots[i];
      self.locals().forEach(function (car) {
        if (!car || self.nitro[i] > 0) return;
        if (Math.hypot(car.x - ns[0], car.z - ns[1]) < 2.6 && car.y < 2) { self.nitro[i] = 12; car.nitro = 1; if (car.local) { Snd.power(); self.toast('НИТРО ЗАПРАВЛЕНО!', '#ff6a3d'); if (!self.solo) netSend({ t: 'rnit', i: i }); } }
      });
    }
    if (!auth || !g) return;
    if (this.sbx) { this.ar = 0; return; } // 12: в песочнице не задерживают - полиция только атакует
    var gs = Math.hypot(g.vx, g.vz), near = 0, nowR = performance.now();
    this.cops.forEach(function (c) {
      if (c.wreck > 0 || c.calm || Math.abs(g.y - c.y) >= 2) return;
      var d = Math.hypot(g.x - c.x, g.z - c.z);
      if (c.gd !== undefined && nowR - c.gdAt < 600) d = (d + c.gd) / 2; /* этап 6.2: среднее своего взгляда и взгляда полиции (у каждого чужая машина досчитана по сети) */
      if (d < 7.5) near++;
    });
    if (near && !g.air && !g.sunk && g.fly <= 0) this.ar += dt * (gs < 7 ? 0.55 : (gs < 14 ? 0.2 : 0.05)) * (1 + 0.5 * (near - 1)) * (this.arK || 1) * (racePerk(g).arrestK || 1);
    else this.ar -= dt * 0.2;
    this.ar = clamp(this.ar, 0, 1);
    if (this.ar >= 1) { if (this.coop || this.sbx) { coopBust(this, 'arrest'); return; } this.end('guard', 'arrest', true); return; }
    if (this.t >= RACE_LIMIT && this.mode !== 'city' && this.mode !== 'rally') this.end('gegich', 'time', true);
  },
  carContact: function () {
    var a = this.me, self = this;
    if (a.foot) return;
    this.list.forEach(function (b) {
      if (b === a || b.foot) return;
      var dx = a.x - b.x, dz = a.z - b.z, d = Math.hypot(dx, dz), rr = CAR_R * 2;
      if (d >= rr || d < 1e-4 || Math.abs(a.y - b.y) > 1.4 || a.wreck > 0 || b.wreck > 0) return;
      var nx = dx / d, nz = dz / d, pen = rr - d, rv = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz;
      var ma = Math.sqrt(carKg(a)), mb = Math.sqrt(carKg(b)), qa = 2 * mb / (ma + mb), qb = 2 * ma / (ma + mb); // тяжёлый толкает лёгкого (мягко - по корню массы)
      if (b.bot) { a.x += nx * pen / 2 * qa; a.z += nz * pen / 2 * qa; b.x -= nx * pen / 2 * qb; b.z -= nz * pen / 2 * qb; } else { a.x += nx * pen; a.z += nz * pen; }
      if (rv < 0) {
        var va = -(a.vx * nx + a.vz * nz), vb = b.vx * nx + b.vz * nz; // кто на кого ехал (до удара)
        var j = -rv * 0.65; a.vx += nx * j * qa; a.vz += nz * j * qa; if (b.bot) { b.vx -= nx * j * qb; b.vz -= nz * j * qb; }
        self.crashFx(a, -rv, a.x - nx * CAR_R, a.z - nz * CAR_R, 'car'); b.lastRamBy = a.id; b.lastRamT = self.t; b.lastRamAgg = va > vb - 1; a._hitT = self.t;
        if (!self.frozen && !self.ended) carImpact(self, b, a.x - nx * CAR_R, a.z - nz * CAR_R, -rv, !b.bot); // вмятина и у второй машины (чужой - только вид)
        if (-rv > 6) { self.damage(a, (-rv - 6) * 1.1, 'ram'); if (b.bot) self.damage(b, (-rv - 6) * 1.1, 'ram'); }
        if (-rv > 9 && self.ramCd <= 0 && a.role !== b.role && !b.racer) { self.ramCd = 1; self.toast(pick(['ТАРАН!', 'БАБАХ!', 'ЖЕСТЬ, А НЕ ПАРКОВКА!']), '#ff5a5f'); playEvent(self, 'ram'); if (self.city && va > vb + 1) cityOffense(self, 'ram'); if (self.role === 'guard') self.stat('ram', 1); if (self.solo || self.role === 'gegich') self.ar = Math.min(1, self.ar + 0.2); }
        if (-rv > 9 && self.ramCd <= 0 && b.racer) { self.ramCd = 1; self.toast(pick(['ПОЦЕЛОВАЛИСЬ БАМПЕРАМИ', 'ПО-ДРУЖЕСКИ', String(b.nick).toUpperCase() + ' ОБИДЕЛСЯ']), '#d8ff3a'); playEvent(self, 'ram'); } // этап 7.2
        if (self.city && b.unit && -rv > 2.5) self.pitCheck(a, b); // этап 5.2: ПИТ - удар в заднее крыло разворачивает машину (и Жигу, и патрульную)
      }
    });
  },
  /* ПИТ-манёвр: передом в заднее крыло едущей машины - её разворачивает (полиция делает это Жиге, Жига может ответить) */
  pitCheck: function (me, cop) {
    var self = this;
    function rearHit(T, H) { // H бьёт T в заднее крыло?
      var fx = -Math.sin(T.a), fz = -Math.cos(T.a), rx = Math.cos(T.a), rz = -Math.sin(T.a), dx = H.x - T.x, dz = H.z - T.z;
      var lon = dx * fx + dz * fz, lat = dx * rx + dz * rz, side = lat < 0 ? -1 : 1, push = ((H.vx - T.vx) * rx + (H.vz - T.vz) * rz) * -side;
      if (lon > -0.7 || Math.abs(lat) < 0.45 || push < 2 || Math.hypot(T.vx, T.vz) < 8 || T.air || (T.pitT && self.t - T.pitT < 2.5)) return false;
      T.pitT = self.t; T.spin = clamp(0.24 + push * 0.035, 0.24, 0.48); T.spinDir = side < 0 ? 1 : -1; // слева в зад - нос уходит влево
      return true;
    }
    if (!cop.calm && rearHit(me, cop)) { this.toast('ПИТ-МАНЁВР', '#D9261C', 'b'); this.toast('Жигу развернули - держи руль', '#ff8c42'); this.ar = Math.min(1, this.ar + 0.12); hap('heavy'); Snd.whoosh(); }
    else if (rearHit(cop, me)) { playEvent(this, 'pit'); Snd.whoosh(); }
  },
  end: function (w, r, local) {
    if (this.ended) return; this.ended = true;
    var fc = this.geg || this.me; if (fc) this.cine.finale(fc, Math.atan2(this.cam.position.x - fc.x, this.cam.position.z - fc.z), fc.foot ? 5.5 : 8.5 + (fc.M && fc.M.L ? Math.max(0, fc.M.L - 4.3) * 1.2 : 0));
    if (this.coop) { var ce = Math.round(this.earn || 0); coopEv(this, 'off', ce); setTimeout(function () { coopEv(RACE, 'off', ce); }, 900); } // этап 7.20: сдал смену - друзьям (дважды: вдруг одно потеряется)
    else if (local && !this.solo) netSend({ t: 'rend', w: w, r: r, sd: this.seed }); // этап 6.3: sd - зерно гонки (повтор конца прошлой гонки не пройдёт)
    var win = w === this.role; if (win) Snd.power(); else Snd.die();
    if (PAUSE.on) pauseClose(true); $('rUlt').classList.remove('show');
    if (this.mode === 'rally') this.toast(r === 'rally' ? 'ФИНИШ' : 'СОШЁЛ С ДИСТАНЦИИ', r === 'rally' ? '#12A150' : '#D9261C', 'big');
    else if (this.mode === 'city') this.toast(win ? 'СМЕНА СДАНА' : (r === 'wreck' && this.city && this.city.W.state === 'calm' ? carWrecked(this.geg && this.geg.carId) : 'ЗАДЕРЖАН'), win ? '#12A150' : '#D9261C', 'big');
    else this.toast(win ? 'ПОБЕДА!' : 'ПОРАЖЕНИЕ', win ? '#12A150' : '#D9261C', 'big');
    var self = this; setTimeout(function () { self.showResult(w, r); }, 1800);
  },
  showResult: function (w, r) {
    if (!this.active) return;
    if (this.mode === 'city') { this.cityResults(w, r); return; } // этап 5.2: итог смены «Свободного города»
    if (this.mode === 'rally') { rallyResults(this, w, r); return; } // этап 5.4: итог ралли
    var win = w === this.role, st; try { st = JSON.parse(localStorage.getItem('gegich_race') || '{}'); } catch (e) { st = {}; }
    var key = (this.role === 'gegich' ? 'g' : 'c') + (win ? 'W' : 'L'); st[key] = (st[key] || 0) + 1; try { localStorage.setItem('gegich_race', JSON.stringify(st)); } catch (e) {}
    var me = this.me, rst = this.st || {}, kmh = Math.round(this.maxSpd * 3.6), self = this;
    var res = { role: this.role, win: win, solo: this.solo, pk: this.pk, tasks: this.tasksDone || 0, kmh: kmh, st: rst, reason: r, t: this.t, car: this.geg && this.geg.local ? this.geg.carId : undefined, payAdd: this.payAdd || 0 };
    playResult(this, res); // этап 5.1: деньги за заказы, стиль, чаевые
    var pay = PROFILE.applyRace(res); this.lastRes = res;
    var lines = [['время', fmt(Math.min(this.t, RACE_LIMIT))], ['заказы', this.pk + '/' + RACE_PK + (res.orderPay !== undefined ? ' · ' + PROFILE.rub(res.orderPay) : '')], ['задания', (this.tasksDone || 0) + '/' + TASKS_WIN], ['макс. скорость', kmh + ' км/ч']];
    if (res.style > 0) lines.splice(3, 0, ['стиль', res.style + (res.styleBest ? ' · лучшая цепочка ' + res.styleBest : '')]);
    if (res.tips > 0) lines.push(['из них чаевые', PROFILE.rub(res.tips)]);
    if (res.stylePay > 0) lines.push(['премия за стиль', PROFILE.rub(res.stylePay)]);
    [['снесено столбов и урн', rst.smash], ['угнано машин', rst.steal], ['прыжков с трамплина', rst.jump], ['сбито бандитов', rst.knock], ['перелётов через воду', rst.canal], ['самолётиков по 5000 ₽', rst.plane]].forEach(function (l) { if (l[1] > 0 && lines.length < 7) lines.push([l[0], String(l[1])]); });
    var players = this.list.map(function (c) { var g = c.role === 'gegich'; return { g: g, nick: c.local ? 'Ты' : (c.bot ? 'Бот' : c.nick || 'Игрок'), note: g ? 'заказы ' + self.pk + '/' + RACE_PK : 'заданий ' + (c.local ? (self.tasksDone || 0) : (c.tk || 0)) }; });
    var ck = (this.role === 'gegich' ? 'g' : 'c') + (win ? 'W' : 'L');
    resultsFill({ verdict: VERDICT[this.role][win ? 'win' : 'lose'], win: win, who: 'ты был ' + (this.role === 'gegich' ? 'Жигой' : 'полицией') + (this.solo ? ' · против бота' : ' · игроков ' + this.list.length),
      sub: reasonLine(r, w, RACE_PK, fmt(RACE_LIMIT), TASKS_WIN) + ' · ' + fmt(Math.min(this.t, RACE_LIMIT)), money: pay.money, xp: pay.xp, lvl: pay.lvl, up: pay.up, daily: pay.daily, season: pay.season,
      lines: lines, players: players, caseLine: pick(CASE_LINES[ck]) });
    var canAgain = this.solo || (NET.connected && NET.host);
    $('vsAgain').classList.toggle('hidden', !canAgain); $('vsSwap').classList.toggle('hidden', !canAgain);
    $('vsSwapSub').textContent = this.solo ? (this.role === 'gegich' ? 'за полицию' : 'за Жигу') : 'Жигу - следующему';
    $('vsAgain').children[0].textContent = 'РЕВАНШ'; $('vsAgain').children[1].textContent = 'те же роли';
    $('vsWait').classList.toggle('hidden', canAgain || !NET.connected); $('vsWait').textContent = 'ждём, пока хост запустит реванш...';
    $('vsOver').classList.remove('hidden'); Game.screen = 'vsover'; document.body.classList.add('results');
    raceTrack.stop();
  },
  /* итог смены «Свободного города»: заказы, уходы от погони, макс. розыск; задержали - штраф 30% выручки */
  cityResults: function (w, r, silent) {
    if (this.coop && this.jail > 0) { cityBust(this); this.jail = 0; } // этап 7.20: сдал смену в отсидке - штраф всё равно
    if (this.coop && this.cityBanked) return; this.cityBanked = !!this.coop; // этап 7.20: итог смены - один раз (хост мог позвать на новую смену раньше)
    // разбилась без погони - эвакуатор, без штрафа; задержали или разнесли в погоне - штраф 30% выручки
    var lost = w !== 'gegich', busted = lost && !(r === 'wreck' && this.city && this.city.W.state === 'calm'), rst = this.st || {}, kmh = Math.round(this.maxSpd * 3.6);
    var res = { role: 'gegich', win: !lost, solo: !this.coop, pk: this.pk, tasks: this.tasksDone || 0, kmh: kmh, st: rst, reason: r, t: this.t, car: this.geg ? this.geg.carId : 'zhiga', payAdd: this.payAdd || 0 };
    var SRr = this.srRes; if (SRr) { res.srN = SRr.n; res.srWon = SRr.won; res.srMoney = SRr.money; } // этап 7.2: уличные гонки (задание дня)
    var STr = this.stRes; if (STr) { res.stashN = STr.n; res.stashMoney = STr.money; } // этап 7.4: заначки
    var BQr = this.bqRes; if (BQr) { res.bqN = BQr.n; res.bqFresh = BQr.fresh; res.bqMoney = BQr.money; } // этап 7.5: корюшка
    playResult(this, res); cityResult(this, res, busted);
    var pay = PROFILE.applyRace(res); this.lastRes = res;
    if (silent) return;
    var lines = [['время смены', fmt(this.t)], ['заказы', this.pk + ' · ' + PROFILE.rub(res.orderPay || 0)]];
    if (this.sbx) { var K0 = this.sbKills || {}, kg = (K0.thug || 0) + (K0.bandit || 0) + (K0.gunner || 0), kl = (K0.cop || 0) + (K0.swat || 0); lines = [['время в городе', fmt(this.t)], ['вырубил бандитов', kg + ' · ' + PROFILE.rub(res.cityEarn || 0)], ['полиция', kl ? 'выбыло ' + kl : 'не трогал'], ['меткость', this.sbShots ? Math.round(this.sbHits / this.sbShots * 100) + '% из ' + this.sbShots : 'не стрелял'], ['потрачено', String(this.sbDeaths || 0)]]; } // этап 8: итог песочницы
    if (res.car && res.car !== 'zhiga') lines.splice(1, 0, ['машина', (VSPEC[res.car] || VSPEC.zhiga).name + (res.payAdd ? ' · шашечки +' + PROFILE.rub(res.payAdd) : '')]);
    if (res.pursuits > 0) lines.push(['ушёл от погони', res.evaded + ' из ' + res.pursuits + (res.evadeMoney ? ' · ' + PROFILE.rub(res.evadeMoney) : '')]);
    lines.push(['макс. розыск', res.maxStars ? starsTxt(res.maxStars) : 'не искали']);
    if (res.style > 0) lines.push(['стиль', res.style + (res.styleBest ? ' · лучшая цепочка ' + res.styleBest : '')]);
    if (res.fine > 0) lines.push(['штраф', '-' + PROFILE.rub(res.fine) + (res.busts > 1 ? ' · задерживали ' + res.busts + ' раза' : '')]);
    if (res.washN > 0 && lines.length < 7) lines.push(['перекрасился', String(res.washN)]);
    if (BQr && BQr.n && lines.length < 7) lines.push(['корюшка', (BQr.fresh === BQr.n ? (BQr.n > 1 ? BQr.n + ' · все свежие' : 'свежая') : BQr.n + ' · свежих ' + BQr.fresh) + ' · +' + PROFILE.rub(BQr.money)]); // этап 7.5
    if (STr && STr.n && lines.length < 7) lines.push(['заначки', '+' + STr.n + ' · всего ' + STr.total + '/' + STASH_N + (STr.money ? ' · +' + PROFILE.rub(STr.money) : '')]); // этап 7.4
    if (SRr && SRr.n && lines.length < 7) lines.push(['уличные гонки', SRr.won + ' из ' + SRr.n + (SRr.money ? ' · ' + (SRr.money > 0 ? '+' : '-') + PROFILE.rub(Math.abs(SRr.money)) : '')]); // этап 7.2
    if (lines.length < 7) lines.push(['макс. скорость', kmh + ' км/ч']);
    var self = this, pls = [{ g: true, nick: 'Ты', note: 'заказы ' + this.pk + ' · ' + PROFILE.rub(Math.round(this.earn || 0)) }];
    if (this.coop) { // этап 7.20: друзья - кто сдал смену и кто ещё катается
      for (var oid in this.offRes) { var q = this.offRes[oid]; pls.push({ g: true, nick: q.nick || 'Игрок', note: 'заказы ' + q.pk + ' · ' + PROFILE.rub(q.earn) + ' · сдал' }); }
      this.list.forEach(function (c) { if (c.remote && !c.off) pls.push({ g: true, nick: c.nick || 'Игрок', note: 'заказы ' + (c.cpk || 0) + ' · ' + PROFILE.rub(c.earn || 0) + ' · катается' }); });
    } else pls.push({ g: false, nick: 'ДПС города', note: 'погонь ' + (res.pursuits || 0) });
    resultsFill({ verdict: busted ? 'ГЕГИЧ ЗАДЕРЖАН' : (lost ? carWrecked(res.car) : 'СМЕНА СДАНА'), win: !lost, who: (this.coop ? 'город вместе · игроков ' + pls.length : 'свободный город') + ' · смена ' + fmt(this.t),
      sub: busted ? (r === 'wreck' ? 'Жигу разнесли на глазах у полиции' : 'полиция прижала Жигу') + ' · штраф 30% выручки' : (lost ? 'эвакуатор увёз Жигу, выручка в кармане' : 'смена сдана, выручка в кармане'),
      money: pay.money, xp: pay.xp, lvl: pay.lvl, up: pay.up, daily: pay.daily, season: pay.season, lines: lines,
      players: pls,
      caseLine: pick(CASE_LINES[busted ? 'cityL' : (lost ? 'cityR' : 'cityW')]) });
    $('vsAgain').classList.remove('hidden'); $('vsSwap').classList.add('hidden'); $('vsWait').classList.add('hidden');
    $('vsAgain').children[0].textContent = 'ЕЩЁ СМЕНУ'; $('vsAgain').children[1].textContent = this.coop ? 'всех снова в город' : 'снова в город';
    $('vsOver').classList.remove('hidden'); Game.screen = 'vsover'; document.body.classList.add('results');
    if (this.coop) vsOverRefresh(); // этап 7.20: кнопка новой смены - у хоста, когда сдали все
    raceTrack.stop();
  },
  // надпись во время гонки: по умолчанию - строка в ленте слева, 'b' - штамп под табло, 'big' - итог
  toast: function (text, color, kind) {
    if (kind === 'big') Notify.stamp(text, color, { big: true, ms: 1900 });
    else if (kind === 'b') Notify.stamp(text, color);
    else Notify.feed(text, color);
  },
  tick: function (dt) {
    if (!this.active) return;
    if (!this.crowd && PPL.ready && !this.lateP) { this.lateP = true; try { this.prepPeople(); } catch (e) { if (window.console) console.error('люди позже:', e); } } // 9.4: люди догрузились уже в игре (тяжёлый комплект ПК)
    // этап 4.2: замедление времени (только в соло - в онлайне время общее); камера, кадр и HUD - в настоящем времени
    var rdt = dt, sk = this.solo ? this.cine.slow.update(rdt) : 1; dt *= sk; this.rdt = rdt;
    if (sk !== this.slowK) { var was = this.slowK || 1; this.slowK = sk; Snd.slowFx(sk); slowLook(clamp((1 - sk) / 0.67, 0, 1)); RA.pk = 0.62 + 0.38 * sk; if (sk < 0.9 && was >= 0.9) Snd.slowSwoosh(true); else if (sk >= 0.9 && was < 0.9) Snd.slowSwoosh(false); }
    var self = this, me = this.me, ot = this.ot;
    if (!this.frozen && !this.ended) this.t += dt;
    for (var k in this.cd) if (this.cd[k] > 0) this.cd[k] -= dt;
    if (this.quack > 0) this.quack -= dt; if (this.ramCd > 0) this.ramCd -= dt;
    bridgeTick(this, dt); // этап 5.4: разводные мосты
    RW.bridgeAng = rwBridgeAngle(this.t);
    RW.leaves.forEach(function (L) { L.piv.rotation.x = L.s * RW.bridgeAng; var ph = ((self.t % 50) + 50) % 50, blink = (ph > 29 && ph < 49) ? (Math.floor(self.t * 4) % 2 ? 0.95 : 0.15) : 0; L.warn[0].material.opacity = L.warn[1].material.opacity = blink; });
    var ph = ((this.t % 50) + 50) % 50;
    if (RW.leaves.length && ph > 29 && ph < 30 && this.bellT !== Math.floor(this.t / 50) && Math.hypot(me.x, me.z) < 110) { this.bellT = Math.floor(this.t / 50); RA.bell(); this.toast('РАЗВОДЯТ МОСТ!', '#FF8A1F', 'b'); this.toast('прыгай или объезжай', '#ffb020'); }
    var inp = this.ended ? { gas: 0, brake: 1, steer: 0 } : (this.frozen ? { gas: 0, brake: 0, steer: 0 } : this.input());
    if (this.frozen) this.list.forEach(function (c) { c.vx = c.vz = 0; });
    if (me.sunk) inp = { gas: 0, brake: 0, steer: 0 };
    if (me.door > 0 && !me.foot) inp = { gas: 0, brake: 1, steer: 0 }; // садится в машину
    if (this.jail > 0) { inp = { gas: 0, brake: 1, steer: 0, mx: 0, mz: 0 }; if (!this.ended) { this.jail -= dt; if (this.jail <= 0) coopFree(this); } } // этап 7.20: отсидка
    raceSurface(this, me);
    this.step(me, inp, dt);
    this.list.forEach(function (c) {
      if (c.bot) { raceSurface(self, c); var ai = self.ended ? { gas: 0, brake: 1, steer: 0 } : (self.frozen ? { gas: 0, brake: 0, steer: 0 } : self.aiInput(c, dt)); self.step(c, ai, dt); }
      else if (c.remote) { self.netFollow(c, dt); self.propHit(c, false); }
    });
    this.updOt();
    this.updTraffic(dt);
    if (this.sbx) shareTick(this, dt); // 9.9: хост отдаёт поток и прохожих гостям
    this.carContact(); if (!this.solo) this.botContact(); // этап 6.5
    if (this.coop) { coopPhanContact(this); coopUnitContact(this); coopPhanTick(this, dt); coopSendPhan(this, dt); } // этап 7.20: полиция друзей
    this.updHaz(dt);
    if (!this.frozen && !this.ended) this.rules(dt);
    if (!this.sbx) playTick(this, dt); // этап 5.1: таймер заказа и шкала стиля (в песочнице заказов нет)
    if (this.city) cityTick(this, dt); // этап 5.2: розыск и полиция
    if (this.city) streetTick(this, dt); // этап 7.2: уличные гонщики
    if (this.stz) stashTick(this, dt); // этап 7.4: заначки (R.st - статистика гонки, не путать)
    if (this.bq) bqTick(this, dt); // этап 7.5: бабушка с корюшкой
    if (this.rally) rallyTick(this, dt); // этап 5.4: ралли
    onbTick(this, dt); // этап 5.4: онбординг и подсказки, если застрял
    this.maxSpd = Math.max(this.maxSpd, Math.abs(me.vF || 0));
    if (!this.solo) {
      this.lastSend += dt; if (this.lastSend > 1 / 15 && this.sendDue()) { this.lastSend = 0; this.send(); } // этап 6.2: не чаще 15 раз в секунду и только когда досчёт у друга разошёлся бы с машиной
      this.sendBots(dt); // этап 6.5
      var nowT = performance.now(); if (dt > 0.5 || nowT - (this.lastTk || nowT) > 2000) this.list.forEach(function (c) { c.heard = Math.max(c.heard || 0, nowT - 1000); }); this.lastTk = nowT; if (!this.ended && !this.frozen && this.list.length > 1 && !this.coop && this.list.every(function (c) { return c.local || nowT - (c.heard || 0) > 16000; })) this.end(this.role, 'disconnect', false);
    }
    raceExtrasTick(this, dt); race3Tick(this, dt);
    this.updProps(dt);
    this.placeModels(dt); race3Visual(this, dt);
    this.fx.update(dt); this.nukeFx.update(dt);
    RA.update(this);
    this.camera(dt, rdt);
    if (this.crowd) racePeopleDraw(this);
    if (this.sbx) sbxDraw(this, rdt); // этап 8: полоски жизни, цифры урона, прицел, здоровье
    if (this.carBatch) this.carBatch.update(this.cam);
    if (this.glowB) this.glowB.update(this.scene.fog);
    if (this.sky) this.sky.position.copy(this.cam.position);
    if (this.skyline) skylineUpdate(this.skyline, this.farMarks, this.cam, this.scene.fog, this.skyL || SKYL.night); // этап 7.3
    if (this.pcull) propCull(this, this.cam);
    if (performance.now() - PFX.t > 2000) { PFX.t = performance.now(); perfMatFix(this.scene); } // 11: новые объекты (пятна, модели) - раз в 2 с
    grassTick(this.cam, this.scene);
    if (RW.fkit) RW.fkit.update(this.cam.position.x, this.cam.position.z, performance.now() / 1000); // 7.15
    if (RW.ckit) RW.ckit.update(this.cam.position.x, this.cam.position.z);
    tlightTick(tlNow()); // 7.16
    spotSync(this); // 11: фара-прожектор за своей машиной (свет всегда в сцене)
    staticCheck(); // 11: сдвинутые объекты города - матрица в этом же кадре
    if (!this.dbgNoDraw) { renderFrame(renderer, this.scene, this.cam, rdt); RW.mirLast = renderer.info.render.calls; } // dbgNoDraw - тесты гоняют логику без кадров
    this.hud(rdt);
  },
  buildProps: RPROPS.buildProps,
  lampLight: RPROPS.lampLight,
  resetProps: RPROPS.resetProps,
  propMat: RPROPS.propMat,
  propHit: RPROPS.propHit,
  propTry: RPROPS.propTry,
  knock: RPROPS.knock,
  updProps: RPROPS.updProps,
  placeModels: function (dt) {
    var self = this, t = this.t;
    self.list.forEach(function (car) {
      if (car.foot || !car.M) return;
      var M = car.M, b = M.body; M.root.scale.y = M.root.scale.y || 1;
      self.updDamage(car, M);
      M.root.visible = (!car.sunk || car.sunk > 1.2) && !(car.ghost > 0 && car !== self.me && Math.hypot(car.x - self.me.x, car.z - self.me.z) > 14);
      if (self.coop && car.remote) { var dcm = Math.hypot(car.x - self.cam.position.x, car.z - self.cam.position.z); if (dcm > 320 || self.dbgNoPal) M.root.visible = false; carFarShadow(M, dcm > 60); } // этап 7.20: машины друзей - вдали без тени, за туманом не рисуем
      M.root.position.set(car.x, car.y + (car.sunk ? -(1.8 - car.sunk) * 1.2 : 0), car.z);
      M.root.rotation.y = car.a;
      // кузов на подвеске (этап 3.3): крен и клевок от ускорений - пружины; наклон и колёса - по земле под колёсами
      var S3 = car.spec || car.spec0 || RSPEC[car.role] || {}, grd = null;
      if (M.v3 && !car.air && !(car.fly > 0) && !car.sunk && Math.abs(car.x - self.cam.position.x) + Math.abs(car.z - self.cam.position.z) < 140) grd = carGround(car, M);
      bodyMotion(car, S3, dt, grd);
      if (grd && car === self.me) { var gp = M.gPrev || (M.gPrev = new Float32Array(grd.h.length)), jmp = 0; for (var gi = 0; gi < gp.length; gi++) { jmp = Math.max(jmp, Math.abs(grd.h[gi] - gp[gi])); gp[gi] = grd.h[gi]; } if (jmp > 0.07 && Math.abs(car.vF || 0) > 3) { RA.thump(clamp(Math.abs(car.vF) / 15, 0.3, 1)); if (jmp > 0.09 && Math.abs(car.vF) > 9 && self.t - (self.porebT || -99) > 25 && Math.random() < 0.5) { self.porebT = self.t; self.toast(pick(POREB), '#d6d9e0'); } } } // этап 5.4: «поребрик», а не бордюр
      if (car.bounce > 0) car.bounce = Math.max(0, car.bounce - dt * 2);
      b.rotation.set(car.pitch, 0, car.roll + (car.flat > 0 ? Math.sin(t * 30) * 0.02 : 0) + (car.fly > 0 ? Math.sin(t * 3) * 0.08 : 0)); b.position.y = (grd ? grd.dy : 0) - (car.bounce || 0) * 0.4 * Math.sin((car.bounce || 0) * 20);
      car.wr += (car.vF || 0) * dt / (M.v3 ? M.wheels[0].userData.r : 0.36);
      if (M.v3) {
        for (var wi = 0; wi < M.wheels.length; wi++) { var w = M.wheels[wi], u = w.userData; w.position.y = u.y0 + (grd ? clamp(grd.h[wi], -0.15, 0.25) : 0); w.rotation.y = (u.side < 0 ? Math.PI : 0) + (u.steer ? car.st * 0.5 : 0); w.rotation.x = u.side < 0 ? car.wr : -car.wr; w.rotation.z = car.fly > 0 ? 1.3 : (car.hp < 25 ? 0.15 : 0); w.updateMatrix(); u.im.setMatrixAt(u.k, w.matrix); }
        for (wi = 0; wi < M.wim.length; wi++) M.wim[wi].instanceMatrix.needsUpdate = true;
        var ub = M.emM.userData.uBrake; ub.value += ((car.brake ? 1 : 0) - ub.value) * Math.min(1, dt * 14);
      } else M.wheels.forEach(function (w) { w.rotation.x = -car.wr; if (w.position.z < 0) w.rotation.y = car.st * 0.5; w.rotation.z = car.fly > 0 ? (w.position.x < 0 ? -1.3 : 1.3) : (car.hp < 25 ? (w.position.x < 0 ? 0.15 : -0.15) : 0); });
      M.br.forEach(function (s, i) { s.material.opacity = car.brake ? 1 : 0.35; s.scale.setScalar(car.brake ? 1.6 : 1); s.visible = !M.off[i ? 'tlR' : 'tlL']; });
      if (M.v3) {
        if (M.dirtyN && t - (M.nT || -9) > 0.15) { carNormals(M); M.dirtyN = false; M.nT = t; }
        if (M.glM) M.glM.userData.uCrack.value = M.off.glass ? 0 : Math.min(1, M.crack || 0);
      }
      var pf = car.popT > 0; if (pf) car.popT -= dt; // хлопок в выхлоп (звук - src/audio/cars.js) - жёлтая вспышка
      M.nf.forEach(function (s, i) { var on = !!car.nOn || (pf && i === 1); s.material.opacity = on ? 0.6 + Math.random() * 0.4 : 0; s.visible = on; s.scale.setScalar((on ? 1.2 + Math.random() * 0.8 : 1) * (1 - i * 0.3)); });
      M.jets.forEach(function (s) { s.material.opacity = car.fly > 0 ? 0.7 + Math.random() * 0.3 : 0; s.visible = car.fly > 0; s.scale.setScalar(2 + Math.random()); });
      var lit = car.hp > 30 || Math.floor(t * 9) % 3 > 0; M.hl.forEach(function (s, i) { s.visible = lit && !M.off[i ? 'hlR' : 'hlL']; }); M.cone.visible = car.hp > 30 && !DAY.on;
      if (M.spot) M.spot.intensity = lit && !car.foot ? LOOK.hlSpot[1] * (car.hp > 30 ? 1 : 0.5) * (DAY.on ? 0.12 : 1) : 0; // свет не выключаем (иначе пересборка шейдеров), только яркость
      var gh = rwGroundH(car.x, car.z, car.y + 0.5); M.shadow.visible = car.y - gh < 30; M.shadow.position.y = gh - car.y + 0.04;
      if (car.nOn && Math.random() < 0.6) self.fx.emit('spark', car.x + Math.sin(car.a) * 2.4, car.y + 0.35, car.z + Math.cos(car.a) * 2.4, '#5cc8ff', 2, 1, 0.25, 0.5);
      if (car.boost > 0 && Math.random() < 0.7) { var hue = new THREE.Color().setHSL((t * 0.8) % 1, 1, 0.6); self.fx.emit('spark', car.x + Math.sin(car.a) * 2.2, car.y + 0.6, car.z + Math.cos(car.a) * 2.2, '#' + hue.getHexString(), 2, 1.5, 0.6, 0.6); }
      if (car.fly > 0 && Math.random() < 0.8) self.fx.emit('spark', car.x, car.y - 0.2, car.z, '#5cc8ff', 3, 2, 0.4, -4);
      // следы и дым шин: занос, ручник, торможение в пол (этап 3.3); след - вдоль скорости, а не кузова
      if (!car.air && car.fly <= 0 && Math.abs(car.vF) > 3 && !car.sunk && (car.slip > 4.5 || (car.hb && Math.abs(car.vF) > 6) || (car.brake > 0.5 && car.vF > 14))) {
        var trk = M.trackR || 0.8, rzz = M.rearZ || 1.3, va = Math.atan2(-car.vx, -car.vz);
        for (var s = -1; s <= 1; s += 2) { var wx = car.x + Math.cos(car.a) * trk * s + Math.sin(car.a) * rzz, wz = car.z - Math.sin(car.a) * trk * s + Math.cos(car.a) * rzz; self.fx.skid(wx, wz, va, car.y);
          if (Math.random() < clamp(car.slip / 11, 0.2, 0.75)) self.fx.emit('smoke', wx, car.y + 0.3, wz, '#c9c9c9', 1, 0.7, 1.5, 0.45, car.vx * 0.3, car.vz * 0.3, { size: 1.1 }); }
      }
      // мотор по уровню повреждений: пар из радиатора -> серый дым -> чёрный дым и огонь под капотом
      var eng = (M.L || 4.1) / 2 - 0.55, ey = (M.H || 1.45) * 0.72, ex = car.x - Math.sin(car.a) * eng, ez = car.z - Math.cos(car.a) * eng;
      if (car.hp < 72 && car.hp >= 50 && Math.random() < 0.2) self.fx.emit('steam', ex, car.y + ey, ez, '#ffffff', 1, 0.5, 1.1, 1.3, car.vx * 0.5, car.vz * 0.5);
      if (car.hp < 50 && Math.random() < (car.hp < 30 ? 0.75 : 0.35)) self.fx.emit('dark', ex, car.y + ey + 0.1, ez, '#333', 1, 0.8, 1.4, 1.5);
      if (car.hp < 25 && Math.random() < (car.hp < 12 ? 0.9 : 0.55)) self.fx.emit('fire', car.x - Math.sin(car.a) * (eng + 0.1), car.y + ey, car.z - Math.cos(car.a) * (eng + 0.1), '#ffffff', car.hp < 12 ? 2 : 1, 0.6, 0.55, 1.5, car.vx * 0.6, car.vz * 0.6, { size: 0.6, spread: 0.6 });
      if (car.flat > 0 && Math.random() < 0.2) self.fx.emit('spark', car.x, car.y + 0.2, car.z, '#ffd27a', 2, 2, 0.3, 1);
      if (car.spin > 0 && Math.random() < 0.5) self.fx.emit('smoke', car.x, car.y + 0.4, car.z, '#999', 1, 1, 0.8, 0.4);
      if (car.armor > 0 && Math.random() < 0.3) self.fx.emit('spark', car.x + rnd(-1, 1), car.y + 1, car.z + rnd(-2, 2), '#7bdff2', 1, 0.5, 0.5, 0.5);
    });
    var cn = this.copNear(this.me.x, this.me.z), lit = false;
    this.cops.forEach(function (cop, k) {
      if (!cop.M || !cop.M.lr) return; var C = cop.M, tt = t + k * 0.37, phase = Math.floor(tt * 7) % 4, redOn = phase === 0, bluOn = phase === 2;
      if (Math.floor(tt * 7) % 8 >= 4) { redOn = phase % 2 === 0; bluOn = !redOn; }
      if (cop.wreck > 0 || cop.calm) redOn = bluOn = false;
      C.lr.material.opacity = redOn ? 1 : 0.08; C.lb.material.opacity = bluOn ? 1 : 0.08; C.redM.emissiveIntensity = redOn ? 3 : 0.3; C.bluM.emissiveIntensity = bluOn ? 3 : 0.3;
      C.pr.material.opacity = redOn ? 0.4 : 0; C.pb.material.opacity = bluOn ? 0.4 : 0;
      if (cop === cn) { self.siren.position.set(cop.x, cop.y + 2.5, cop.z); self.siren.color.set(redOn ? '#ff2030' : '#2a5bff'); self.siren.intensity = ((redOn || bluOn) ? 1.5 : 0.2) * POINT_K * (DAY.on ? 0.15 : 1); /* 9.5: днём мигалка не заливает асфальт */ lit = true; }
    });
    if (!lit) this.siren.intensity = 0;
    if (this.boomL > 0) { var bp = this.boomP; this.siren.position.set(bp[0], bp[1], bp[2]); this.siren.color.set('#ff9a40'); this.siren.intensity = this.boomL * this.boomL * 26 * POINT_K; this.siren.distance = 55; this.boomL -= dt * 2.6; }
    else if (this.siren.distance !== 18) this.siren.distance = 18;
    var s0 = this.pkSpot(); this.beacon.position.set(s0[0], s0[2] || 0, s0[1]); this.beacon.visible = !this.ended && !this.sbx;
    var bFin = srOn(this), bU = this.beacon.userData; if (bU.fin !== bFin) { bU.fin = bFin; bU.bag.visible = !bFin; this.beacon.traverse(function (o) { if (o.isMesh && o.material && o.material.blending === THREE.AdditiveBlending) o.material.color.set(bFin ? '#8cff3a' : '#ffffff'); }); bU.ring.material.color.set(bFin ? '#8cff3a' : '#ffd23f'); } // этап 7.2: финиш уличной гонки
    for (var bxi = 0; bxi < this.beaconX.length; bxi++) { var bX = this.beaconX[bxi], eX = this.extra && this.extra[bxi]; bX.visible = !!eX && !this.ended; if (eX) { var sX = this.spotOf(eX.ptr); bX.position.set(sX[0], sX[2] || 0, sX[1]); bX.userData.bag.rotation.y = -t * 2; bX.userData.bag.position.y = 2 + Math.sin(t * 3 + bxi) * 0.3; } }
    var bu = this.beacon.userData; bu.bag.rotation.y = t * 2; bu.bag.position.y = 2 + Math.sin(t * 3) * 0.3; bu.ring.scale.setScalar(1 + Math.sin(t * 4) * 0.08);
    var Mx = new THREE.Matrix4(), Rm4 = new THREE.Matrix4(), Zm = new THREE.Matrix4().makeScale(0, 0, 0), gp = this.nitroG.geometry.attributes.position.array;
    for (var i = 0; i < RW.nitroSpots.length; i++) {
      var ns = RW.nitroSpots[i], on = this.nitro[i] <= 0;
      if (on) { Rm4.makeRotationY(t * 2 + i); Mx.makeTranslation(ns[0], 0.9 + Math.sin(t * 3 + i) * 0.15, ns[1]).multiply(Rm4); this.nitroM.setMatrixAt(i, Mx); Mx.makeTranslation(ns[0], 1.55 + Math.sin(t * 3 + i) * 0.15, ns[1]); this.nitroC.setMatrixAt(i, Mx); gp[i * 3] = ns[0]; gp[i * 3 + 1] = 1; gp[i * 3 + 2] = ns[1]; }
      else { this.nitroM.setMatrixAt(i, Zm); this.nitroC.setMatrixAt(i, Zm); gp[i * 3 + 1] = -50; }
    }
    this.nitroM.instanceMatrix.needsUpdate = true; this.nitroC.instanceMatrix.needsUpdate = true; this.nitroG.geometry.attributes.position.needsUpdate = true;
  },
  camera: function (dt, rdt) {
    if (rdt === undefined) rdt = dt;
    if (this.dbgCam) { var D = this.dbgCam, cm = this.cam; cm.position.set(D[0], D[1], D[2]); cm.lookAt(D[3], D[4], D[5]); cm.fov = D[6] || 64; cm.updateProjectionMatrix(); sunAt(this.sun, D[3], 0, D[5]); return; }
    var me = this.me, cam = this.cam, cine = this.cine, S = this.shk, sp = Math.hypot(me.vx, me.vz);
    if (cam.aspect !== window.innerWidth / window.innerHeight) { cam.aspect = window.innerWidth / window.innerHeight; cam.updateProjectionMatrix(); }
    cine.on = PREF.cine !== false && this.camMode !== 2 && !me.mv; cine.solo = !!this.solo; S.k = PREF.shake === false ? 0 : 1;
    // обычная камера: пешком и из салона - race3Camera, за машиной - пружинная стрела с обходом стен (render/camera.js)
    var base = race3Camera(this, dt, rdt);
    if (!base) {
      if (this.fpGun) this.fpGun.visible = false;
      this.camIdle += rdt; if (this.camIdle > 1.2 && !this.camDrag) { this.camYaw *= Math.exp(-rdt * 2.5); this.camPitch *= Math.exp(-rdt * 2.5); }
      var tg = me.pass && this.byId[me.pass] ? this.byId[me.pass] : me; // 9.9: пассажир - камера за машиной друга
      var bigL = tg.M && tg.M.L ? Math.max(0, tg.M.L - 4.3) : 0, bigH = tg.M && tg.M.H ? Math.max(0, tg.M.H - 1.5) : 0;
      if (!this.camPos) this.rig.reset();
      base = this.rig.update(tg, { mode: me.pass ? 0 : this.camMode, zoom: me.pass ? 1 : this.camZoom, yaw: this.camYaw, pitch: this.camPitch, bigL: bigL, bigH: bigH, t: this.t }, rdt);
      this.camPos = base.pos; this.camA = this.rig.yaw.x;
    }
    // режиссёр: ракурс (прыжок, снесённая патрульная, ядерка, своя разбитая машина, облёт в конце) поверх обычной камеры
    var w = cine.update(rdt, me, base), k = smooth01(w), P = this._cP || (this._cP = new THREE.Vector3()), L = this._cL || (this._cL = new THREE.Vector3());
    P.copy(base.pos); L.copy(base.look); var fov = base.fov, roll = base.roll || 0;
    if (k > 0) { P.lerp(cine.pos, k); L.lerp(cine.look, k); fov += (cine.fov - fov) * k; roll += (cine.roll - roll) * k; }
    // тряска по кривым: старые «толчки» (this.shake) - шумом с затуханием, дрожь на скорости, с нитро и в яме
    if (this.shake > 0) { var v = Math.min(1, this.shake); S.rumble(v * v * 0.42, 0.22 + this.shake * 0.55, { rot: v * 0.05 }); this.shake = 0; }
    S.humA = me.foot || me.air || this.ended ? 0 : clamp((sp - 28) / 30, 0, 1) * 0.02 + (me.nOn ? 0.016 : 0) + (me.mud ? 0.03 : 0);
    S.update(rdt);
    cam.position.copy(P).add(S.off); L.add(S.off);
    cam.lookAt(L);
    if (roll + S.rot.z) cam.rotateZ(roll + S.rot.z); if (S.rot.x) cam.rotateX(S.rot.x); if (S.rot.y) cam.rotateY(S.rot.y);
    if (me.halu > 0) cam.rotateZ(Math.sin(this.t * 1.3) * 0.045 * Math.min(1, me.halu / 2)); // этап 5.5: качка камеры мягче и затухает
    if (Math.abs(cam.fov - fov) > 0.01) { cam.fov = fov; cam.updateProjectionMatrix(); }
    if (cine.bars !== !!this.barsOn) { this.barsOn = cine.bars; document.body.classList.toggle('cine', cine.bars); }
    sunAt(this.sun, me.x, me.y, me.z);
    if (this.sunDisk && this.sunD) this.sunDisk.position.copy(cam.position).addScaledVector(this.sunD, 820);
    raceFocus(this, rdt);
  },
  hud: function (dt) {
    var me = this.me;
    this.hudT -= dt; var slow = this.hudT <= 0; if (slow) this.hudT = 0.1;
    if (slow) { HUD.slow(this); raceHudSlow(this); race3Hud(this); }
    this.mmT = (this.mmT || 0) - dt; if (QL.Q.desktop || this.mmT <= 0) { this.mmT = 1 / 30; raceMinimap(this); } // 11: на телефоне миникарта не чаще 30 раз в секунду (холст 2D)
  },
  renderAbil: function () { HUD.renderAbil(this); },
  stat: function (k, v) { raceStat(this, k, v); },
  addPts: function (n) { raceAddPts(this, n); }
};window.addEventListener('keydown', function (e) {
  if (!RACE.active || (e.target && e.target.tagName === 'INPUT')) return;
  var a = RKEYS[e.code];
  if (a) { RACE.keys[a] = true; e.preventDefault(); }
  else if (!e.repeat && Game.screen === 'race') {
    var c = e.code;
    if ($('rUlt').classList.contains('show') && /^Digit[1234]$/.test(c)) raceBuyUlt(RACE, +c.slice(5) - 1);
    else if (race3Key(c)) {}
    else if (c === 'KeyE') RACE.ability(RACE.me, 0); else if (c === 'KeyQ') RACE.ability(RACE.me, 1); else if (c === 'KeyH') RACE.horn(RACE.me);
    else if (c === 'KeyR') raceUseItem(RACE); else if (c === 'KeyF' || c === 'KeyU') raceUltMenu(RACE);
    else if (c === 'KeyM') { Snd.toggle(); updSnd(); raceTrack.sync(); }
    else if (c === 'Escape' || c === 'KeyP') { if ($('rUlt').classList.contains('show')) $('rUlt').classList.remove('show'); else pauseToggle(); }
  }
  else if (!e.repeat && (Game.screen === 'vsover' || PAUSE.on) && (e.code === 'Escape' || e.code === 'KeyP')) { if (PAUSE.on) pauseClose(); }
  e.stopImmediatePropagation();
}, true);
window.addEventListener('keyup', function (e) { var a = RKEYS[e.code]; if (a) RACE.keys[a] = false; }, true);
window.addEventListener('blur', function () { RACE.keys = {}; RACE.tc = {}; });
// нитро на телефоне: двойное нажатие на газ (держать) или нажать на спидометр
(function () {
  var g = $('pGas'), sp = $('rSpeed'), upT = 0;
  if (g) { g.addEventListener('pointerdown', function () { if (performance.now() - upT < 320) RACE.tc.nitro = true; }); ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (ev) { g.addEventListener(ev, function () { RACE.tc.nitro = false; upT = performance.now(); }); }); }
  if (sp) { sp.addEventListener('pointerdown', function (e) { e.preventDefault(); RACE.tc.nitro = true; RACE.tc.gas = true; try { sp.setPointerCapture(e.pointerId); } catch (er) {} }); ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (ev) { sp.addEventListener(ev, function () { RACE.tc.nitro = false; RACE.tc.gas = false; }); }); }
})();
Array.prototype.forEach.call(document.querySelectorAll('#rPads [data-k]'), function (b) {
  var k = b.getAttribute('data-k');
  b.addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); RACE.tc[k] = true; b.classList.add('press'); try { b.setPointerCapture(e.pointerId); } catch (er) {} });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (ev) { b.addEventListener(ev, function () { RACE.tc[k] = false; b.classList.remove('press'); }); });
  b.addEventListener('contextmenu', function (e) { e.preventDefault(); });
});
$('rCam').addEventListener('click', function (e) { e.stopPropagation(); RACE.camMode = (RACE.camMode + 1) % 3; RACE.camPos = null; });
(function () {
  var gl = $('gl'), last = null;
  gl.addEventListener('pointerdown', function (e) { if (!RACE.active || e.pointerType !== 'mouse' || e.button === 0 || document.pointerLockElement) return; RACE.camDrag = true; last = [e.clientX, e.clientY]; try { gl.setPointerCapture(e.pointerId); } catch (er) {} });
  gl.addEventListener('pointermove', function (e) {
    if (!RACE.active || !RACE.camDrag || !last || e.pointerType !== 'mouse') return;
    RACE.camYaw -= (e.clientX - last[0]) * 0.007; RACE.camPitch = clamp(RACE.camPitch + (e.clientY - last[1]) * 0.004, -0.25, 1.1); RACE.camIdle = 0; last = [e.clientX, e.clientY];
  });
  ['pointerup', 'pointercancel'].forEach(function (ev) { gl.addEventListener(ev, function () { RACE.camDrag = false; last = null; RACE.camIdle = 0; }); });
  gl.addEventListener('wheel', function (e) { if (!RACE.active) return; RACE.camZoom = clamp(RACE.camZoom * (e.deltaY > 0 ? 1.1 : 0.9), 0.6, 2); e.preventDefault(); }, { passive: false });
  gl.addEventListener('contextmenu', function (e) { if (RACE.active) e.preventDefault(); });
})();
extras_init();
(function () {
  var gl = $('gl'), joy = $('pJoy'), knob = $('pKnob'), jid = null, look = null;
  if (joy) {
    var setJ = function (e) { var r = joy.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, dx = e.clientX - cx, dy = e.clientY - cy, m = r.width * 0.38, l = Math.hypot(dx, dy); if (l > m) { dx = dx / l * m; dy = dy / l * m; } RACE.tc.jx = dx / m; RACE.tc.jy = dy / m; knob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)'; };
    joy.addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); jid = e.pointerId; try { joy.setPointerCapture(e.pointerId); } catch (er) {} setJ(e); joy.classList.add('press'); });
    joy.addEventListener('pointermove', function (e) { if (e.pointerId === jid) setJ(e); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (ev) { joy.addEventListener(ev, function (e) { if (e.pointerId !== jid) return; jid = null; RACE.tc.jx = RACE.tc.jy = 0; knob.style.transform = ''; joy.classList.remove('press'); }); });
  }
  var door = $('pDoor'); if (door) door.addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); raceDoor(RACE); hap('light'); });
  gl.addEventListener('pointerdown', function (e) {
    if (!RACE.active) return;
    if (e.pointerType === 'mouse' && e.button === 0) { RACE.mouseFire = true; if ((RACE.me.foot || RACE.camMode === 2) && !document.pointerLockElement && gl.requestPointerLock) try { gl.requestPointerLock(); } catch (er) {} }
    else if (e.pointerType !== 'mouse' && look === null) { look = { id: e.pointerId, x: e.clientX, y: e.clientY }; }
  });
  window.addEventListener('pointerup', function (e) { if (e.pointerType === 'mouse' && e.button === 0) RACE.mouseFire = false; if (look && e.pointerId === look.id) look = null; });
  window.addEventListener('pointercancel', function (e) { if (look && e.pointerId === look.id) look = null; });
  gl.addEventListener('pointermove', function (e) {
    if (!RACE.active || !look || e.pointerId !== look.id) return;
    var dx = e.clientX - look.x, dy = e.clientY - look.y; look.x = e.clientX; look.y = e.clientY; raceLook(dx * 1.6, dy * 1.2);
  });
  document.addEventListener('mousemove', function (e) { if (RACE.active && document.pointerLockElement === gl) raceLook(e.movementX, e.movementY); });
})();
peopleglue_init();
quality_init();
citycops_init();
babushka_init();
$('pResume').addEventListener('click', function () { pauseClose(); });
$('pQuit').addEventListener('click', pauseQuit);
$('hPause').addEventListener('pointerdown', function (e) { e.stopPropagation(); e.preventDefault(); pauseOpen(); });
document.addEventListener('visibilitychange', function () { if (document.hidden && RACE.active && RACE.solo && !RACE.ended) pauseOpen(); });
if (PREF.tilt) document.addEventListener('pointerdown', function f() { document.removeEventListener('pointerdown', f); tiltAsk(function () {}); });
settingsBind({ volume: function () { Snd.applyVol(); }, tilt: tiltAsk, saverDef: false }); // 11.4: экономия батареи по умолчанию выключена
settingsRender();
rwbridges_init();
glue_init();
core_init();
shoot_init();
hud_init();
dance_init();
mil_init();
