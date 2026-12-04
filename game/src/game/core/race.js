// RACE - смена: подготовка, старт, кадр, конец
// Этап 13: перенесено из game.js без изменений логики (tools/modules/split.mjs). Описание системы - docs/modules/.
import * as THREE from 'three';
import * as QL from '../../core/quality.js';
import { precompile, slowLook, bloomTune, renderFrame } from '../../render/post.js';
import { ChaseRig, FootRig, Shaker, Cine, smooth01 } from '../../render/camera.js';
import { NukeFx } from '../../render/nuke.js';
import { bakeEnv } from '../../render/env.js';
import { GU, makeStreaks, noiseTex } from '../../render/ground.js';
import { NOMIR } from '../../render/mirror.js';
import { spbBase } from '../../world/spb.js';
import { P as PREF } from '../../core/prefs.js';
import * as Notify from '../../ui/notify.js';
import * as HUD from '../../ui/hud.js';
import * as PROFILE from '../../ui/profile.js';
import { resultsFill } from '../../ui/screens.js';
import { VERDICT, reasonLine, CASE_LINES } from '../../ui/flavor.js';
import { vehType } from '../../vehicles/specs.js';
import { driveAir, driveGround, bodyMotion } from '../../vehicles/drive.js';
import { PPL, pplCrowd, pplHero, banditLook } from '../../chars/people.js';
import { playStart, playSlots, playHit, playEvent, playDeliver, playResult, playTick } from '../../play/race.js';
import { cityStop, cityStart, starsTxt, cityOffense, cityResult, cityBust, cityTick } from '../../play/city.js';
import { makeSkyline, makeFarMarks, skylineUpdate } from '../../render/skyline.js';
import { neonAtlas, makeNeon } from '../../render/neon.js';
import { STASH_N } from '../../play/stash.js';
import { bqDent, line as bqLine, BQ } from '../../play/babushka.js';
import { LOOK, PBR, POINT_K, sunAt } from '../boot/pre.js';
import { Snd } from '../audio/snd.js';
import { $, CylG, DAY, GLOW, HDRI, MENU_HERO, PFX, clamp, fmt, freeOnUpload, hap, mat, perfMatFix, pick, rbox, renderer, rnd, scene, set_MENU_HERO, spotSync, staticCheck, staticFreeze, textTex } from '../state.js';
import { NET, netSend, otherRole, seededRand } from '../net/transport.js';
import { IS_TOUCH, vsOverRefresh } from '../net/lobby.js';
import { RNET } from '../net/racenet.js';
import { Game, LIGHT, carBtn, hudEl } from './game.js';
import { CAMW, RW, rwBox, rwInBuilding, rwQuery, rwSeg, rwSegHit, rwSky } from '../world/rw.js';
import { rwBaseY, rwBridgeAngle, rwBridgeClosed, rwGroundH, rwInWater, rwNearV, tlNow } from '../world/rwgraph.js';
import { rwBuild } from '../world/rwbuild.js';
import { rwWetMask } from '../world/rwextras.js';
import { RPROPS, grassTick, propCull, tlightTick } from '../world/props.js';
import { CAR_R, CIRC1, DETACH, RACE_LIMIT, RACE_PK, RSPEC, TASKS_WIN, TCIRC1, carKg } from '../vehicles/vcmodel.js';
import { buildCopCar, buildGegCar, buildTrafficCar, carGround, carPartSet, carRestore } from '../vehicles/carmodel.js';
import { CarBatch, GlowBatch, buildBeacon, buildVasya, carImpact, carNormals, carPrep, carRepair } from '../vehicles/cardamage.js';
import { RFx, pruneShadowCasters } from '../render/rfx.js';
import { RTRAF } from '../world/traffic.js';
import { RA, rSay } from './racectl.js';
import { GEG_HORN, MEGAPHONE, TRAFFIC_LINES, raceAddPts, raceExtrasPrepare, raceExtrasStart, raceExtrasStop, raceExtrasTick, raceHudSlow, raceMinimap, raceOnLand, raceStat, raceSurface, raceTrack } from '../oldmodes/extras.js';
import { VSPEC, race3Prepare, race3Start, raceFootHurt, raceFootStep } from '../play/race3.js';
import { racePeopleDraw } from '../chars/peopleglue.js';
import { race3Camera, race3Hud, race3Tick, race3Visual, raceFocus } from '../render/frame.js';
import { raceDrawDistance } from '../ui/quality.js';
import { RACE_PREP, RHAZ } from '../play/citycops.js';
import { carFarShadow, coopBust, coopEv, coopFree, coopPalDrop, coopPalModel, coopPhanContact, coopPhanDrop, coopPhanTick, coopReset, coopSendPhan, coopSpawn, coopUnitContact } from '../net/coop.js';
import { srOn, streetStart, streetStop, streetTick } from '../oldmodes/street.js';
import { stashStart, stashStop, stashTick } from '../oldmodes/stash.js';
import { bqStart, bqStop, bqTick } from '../oldmodes/babushka.js';
import { PAUSE, TILT, heroLook, pauseClose } from '../boot/boot.js';
import { SKYL, carWrecked, raceWeather, sunDiskMesh } from '../render/weather.js';
import { bridgeCar, bridgeLand, bridgeTakeoff, bridgeTick } from '../world/rwbridges.js';
import { rallyResults, rallyStart, rallyStop, rallyTick } from '../oldmodes/rally.js';
import { onbStart, onbTick } from '../oldmodes/onb.js';
import { POREB, raceGarage, racePerk } from '../garage/glue.js';
import { sbxStart, sbxStop } from '../sbx/core.js';
import { sbxDraw } from '../sbx/hud.js';
import { sbxPassStep, shareTick } from '../net/share.js';
import { milStep } from '../sbx/mil.js';
import { RCHASE } from '../oldmodes/chase.js';

export var RACE;


/* исполняемый код (по порядку исходного game.js; зовёт точка сборки) */
export function init() {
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
};
}
