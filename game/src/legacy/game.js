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
import { Peer } from 'peerjs';
import trackUrl from '../assets/track.mp3?url';
import { DANCES, danceIdx, SONG_LOOP, DANCE_TOASTS, watchChance, WATCH_CLIPS, WATCH_LINES } from '../play/dances.js';
import { DanceMusic } from '../audio/dance.js';
import { DanceWheel } from '../ui/dancewheel.js';
import dsong_techno from '../assets/dance/techno.mp3?url';
import dsong_party from '../assets/dance/party.mp3?url';
import dsong_funky from '../assets/dance/funky.mp3?url';
import dsong_hamster from '../assets/dance/hamster.mp3?url';
import dsong_bumps from '../assets/dance/bumps.mp3?url';
import dsong_field from '../assets/dance/field.mp3?url';
import dsong_race from '../assets/dance/race.mp3?url';
import dsong_swans from '../assets/dance/swans.mp3?url';
import dsong_korob from '../assets/dance/korob.mp3?url';
import * as QL from '../core/quality.js';
import { setupPost, POST, resizePost, renderFrame, precompile, slowLook, bloomTune, punch as postPunch, focus as postFocus, sunLook, gradeLook } from '../render/post.js';
import { ChaseRig, FootRig, Shaker, Cine, smooth01, FOOT_SBX as SBX_RIG } from '../render/camera.js';
import { GpuFx } from '../render/particles.js';
import { NukeFx } from '../render/nuke.js';
import { bakeEnv } from '../render/env.js';
import { makeFacadeKit } from '../world/facadeKit.js';
import { makeCurbKit } from '../world/curbKit.js';
import { GU, noiseTex, applyPhoto, stoneTexture, FAC_U, facadeTexture, groundTexture, isGroundLike, facadePatch, copyPatch, SKY_STARS, stoneMat, interiorMat, groundMat, waterMat, grimeMat, photoMat, makeStreaks, STONE_FL } from '../render/ground.js';
import { loadSky, loadHdri, SKY_SUN } from '../render/hdri.js';
import { NOMIR, MIR, GroundMirror } from '../render/mirror.js';
import { TEX, loadTextures } from '../render/textures.js';
import { loadSpb, spbRoofH, spbInWater, spbBase, spbLayout, spbBuild, spbSpawns, spbFindPlace, spbOnRoad, spbWetMask, spbMinimap, SW as SPB_SW } from '../world/spb.js';
import { P as PREF } from '../core/prefs.js';
import * as Notify from '../ui/notify.js';
import * as HUD from '../ui/hud.js';
import * as PROFILE from '../ui/profile.js';
import { Load, share, BOT_URL, resultsFill, menuRefresh, settingsRender, settingsBind, rallyRender, garageSel, garageTab, garageRender, garageOpen, tasksRender, seasonRender } from '../ui/screens.js';
import { VERDICT, reasonLine, CASE_LINES } from '../ui/flavor.js';
import { decalAtlas, buildVehicle } from '../vehicles/models.js';
import { carMats, cloneMat, crackPatch } from '../vehicles/mats.js';
import { PART_NAME, PART, MB, mt as vmt, box as vbox, cyl as vcyl, T as vT, tor as vtor, sph as vsph } from '../vehicles/geo.js';
import { vehType, vehCol, VEH } from '../vehicles/specs.js';
import { driveAir, driveGround, bodyMotion, GEARS } from '../vehicles/drive.js';
import { EngineVoice, SirenVoice, SquealVoice, NoiseVoice, starter, engineInput, engineProfile, spatial } from '../audio/cars.js';
import { MODELS as PMODELS, pplLoad, PPL, pplHero, pplRifle, pplCrowd, banditLook, npcLook, Rider, FLAG as PFLAG, PAL_MODELS } from '../chars/people.js';
import { modelStatusInit } from '../ui/modelstatus.js';
import { playStart, playSlots, playEvent, playHit, playDeliver, playResult, playTick, playInit, playOrder } from '../play/race.js';
import { cityStop, cityStart, starsTxt, cityOffense, cityAI, cityResult, cityBust, cityTick, cityHud, cityWash, cityNet, cityInit, cityRoadCut, cityBridgeJump } from '../play/city.js';
import { makeSkyline, makeFarMarks, skylineUpdate } from '../render/skyline.js';
import { neonAtlas, makeNeon, makeHaze } from '../render/neon.js';
import { STASH_N, pickStashes, foundSet, nearestHidden, hintCircle, STASH_ALL } from '../play/stash.js';
import { bqDent, line as bqLine, BQ, grannySpots, bqNextIn, pickGranny, GRANNY, sisterOrder, bqTime, bqPay } from '../play/babushka.js';
import { shortStreet } from '../play/orders.js';
import { SR, srNextIn, lossOf, RACERS, pickRacer, pickFinish, pathTo as srPath, remain as srRemain, lead as srLead, band as srBand } from '../play/street.js';
import { unitState, policeDrive } from '../play/police.js';
import { WEAPONS, Arsenal, meleeTargets, dmgAt, WIDX, rayPerson, hitDamage } from '../play/arsenal.js';
import { foeDamage, foeKnock, foeHear, makeFoe, FOE_TYPES, foeTick, foeClip } from '../play/foes.js';
import { CombatHud } from '../ui/combat.js';
import { GunAudio } from '../audio/guns.js';
import { ArmsView } from '../chars/arms.js';
import { SKIN } from '../chars/skin.js';
import { foliagePatch, makeTree, makeBush, GrassField, makeTuft } from '../world/trees.js';
import { SHOP_BY, lookUnpack, modelKey, modelOpts, cosItem, cosOf, lookPack, carSpec } from '../play/garage.js';
import { buildGarage } from '../render/garage.js';
import { spanGround, findSpans, spanAt, spansTick, spanEdges, JUMPA, spanLocal } from '../world/bridges.js';
import { ROUTES, routePath, checkpoints, Ghost, RallyRun, fmtT, fmtD, rallyPay } from '../play/rally.js';
import { RoadNet } from '../play/roadnet.js';
import { voiceUrl, voicePlay, voiceFx, voiceRegister, voiceList, voiceFiles, voiceLast, voiceState, voiceBuf, voiceChain } from '../audio/voices.js';
import { NetTrack, netTs } from '../net/interp.js';
import { svcSlim, svcProbe, stateRoute, SVC, stateBin, rosterKeyed, NV, liveCount, hostMoveOk, hostBeats, electPick, rosterAfterElect, bkCode, drDue, drRates } from '../net/room.js';
import { signJson, tagBin, checkBin, checkJson, ekNew, hmacKey, kWrap, kUnwrap, b64, b64d, keyId } from '../net/sign.js';
import { RS_BIN, rsEncode, rsDecode } from '../net/wire.js';
import { milModel, milWheels, milLod } from '../vehicles/mil.js';
import { milMats } from '../vehicles/milmat.js';
import { milState, MIL, tankStep, heliStep, planeStep } from '../vehicles/milphys.js';
import { bundle as cloudBundle, cloudMeta, decide as cloudDecide, cloudPull, applyBundle, cloudPush } from '../core/cloud.js';

var SUN_OFF, SUN_Z, SUN_X, SUN_Y, SUN_T, MAPID, SPB, LIGHT_K, POINT_K, PBR, CLEARCOAT, MOBILE, renderer, PPL_T0, MENU_HERO, PFX, HDRI, scene, FOG, camera, GLOW, BUILDERS, SPB_COLS, TOON_GRAD, TODC, TC, NET, IS_TOUCH, BOOT_ROOM, menuEl, overEl, hudEl, sndBtn, carBtn, downPt, lastTap, tapTimer, glc, BATCH_MATS, BATCH_GEO, CB_SV, CB_EMPTY, CB_M, CB_DARK, CB_DARKP, CB_WHITE, GB_V, GB_M, GB_C, PSH_M, PSH_S, QL_BOOT, fpsEl, fpsT, RACE_PREP, BQ_ZINA, BQV, BR_M, BR_Q, BR_P, BR_S, BR_X, BR_Y, BR_Z, BR_F, BR_L, GAR_SPEC, SBX_V, SBX_V2, SBX_V3, _saV, SBX_P, _dnV, _mlV, _mlV2, _mlM, MILC;
const DANCE_SONGS = { 'techno.mp3': dsong_techno, 'party.mp3': dsong_party, 'funky.mp3': dsong_funky, 'hamster.mp3': dsong_hamster, 'bumps.mp3': dsong_bumps, 'field.mp3': dsong_field, 'race.mp3': dsong_race, 'swans.mp3': dsong_swans, 'korob.mp3': dsong_korob };
/* 9.7: направление солнца (на солнце) и область теней: низкое солнце золотого часа - тени длинные, поэтому камера теней дальше и шире
   (ширина - по пресету: Ультра ±100 м при карте 4096, Высоко ±75, Средне ±55; вдоль солнца на земле она и так растянута в 1/sin(высоты) раз) */
function sunDirSet(sun, dir, ext) {
  SUN_Z.copy(dir).normalize(); SUN_X.crossVectors(new THREE.Vector3(0, 1, 0), SUN_Z).normalize(); SUN_Y.crossVectors(SUN_Z, SUN_X);
  var L = ext > 60 ? 260 : 90; SUN_OFF.copy(SUN_Z).multiplyScalar(L);
  if (!sun) return; var c = sun.shadow.camera; c.left = c.bottom = -ext; c.right = c.top = ext; c.near = 1; c.far = L + ext * 1.6 + 60; c.updateProjectionMatrix();
}
function sunAt(sun, x, y, z) {
  var c = sun.shadow.camera, tex = (c.right - c.left) / Math.max(1, sun.shadow.mapSize.x);
  SUN_T.set(x, y, z);
  var a = Math.round(SUN_T.dot(SUN_X) / tex) * tex, b = Math.round(SUN_T.dot(SUN_Y) / tex) * tex, d = SUN_T.dot(SUN_Z);
  SUN_T.copy(SUN_X).multiplyScalar(a).addScaledVector(SUN_Y, b).addScaledVector(SUN_Z, d);
  sun.target.position.copy(SUN_T); sun.position.copy(SUN_T).add(SUN_OFF);
}
var LOOK = {
  menuK: 2.2, menuEnv: { top: '#2a2b5e', mid: '#c8705e', bot: '#2a2228', glow: '#ff9a6a', lights: 50, lightK: 2.2, city: { n: 34, lit: 0.3, k: 1.5 }, seed: 7 },
  raceEnv: { top: '#05070f', mid: '#18203a', bot: '#0c0c10', glow: '#b8743a', lights: 80, lightK: 4, city: { n: 40, lit: 0.42, k: 2.2 }, moon: [-160, 120, -340], moonK: 5, seed: 2104 },
  raceSky: ['#04060d', '#121a30', '#3b2c24'], raceFog: '#161a27', raceExp: 0.97, raceEnvK: 0.85, hdriK: 0.6, hdriMenu: 1.0, /* 7.18: яркость HDRI-окружения в гонке и в меню */ /* 7.16: ночь без розового - холодное небо, тёплое зарево натрия у горизонта */
  hemi: ['#6a7cb0', '#151311', 1.05], moon: ['#aebde8', 1.45], winK: 2.4, signK: 2.2,
  streak: ['#ffa858', 1.0], carStreak: 0.45, glowK: 0.75, hlSpot: ['#fff0d8', 160], hlPool: '#a89a86', menuLit: 0.34, raceLit: 0.5,
};
var TREE_TEX = { bark: null, leaves: null }; // материалы деревьев, кустов, травы (этап 9: объявлены до меню - там тоже деревья)
var GRASSF = { f: null }; // этап 9: трава у камеры (world/trees.js GrassField)
/* ================= МУЗЫКА И ЗВУКИ (всё генерируется) ================= */
var STEP = 60 / 132 / 4;
function mf(m) { return 440 * Math.pow(2, (m - 69) / 12); }
var PROG = [[45, 'm'], [41, 'M'], [48, 'M'], [43, 'M'], [45, 'm'], [41, 'M'], [43, 'M'], [40, 'M']];
var MELODY = {
  4: [[0, 76, 6], [6, 74, 2], [8, 72, 4], [12, 71, 4]],
  5: [[0, 72, 6], [6, 74, 2], [8, 76, 8]],
  6: [[0, 79, 6], [6, 77, 2], [8, 76, 4], [12, 74, 4]],
  7: [[0, 71, 4], [4, 76, 4], [8, 80, 8]]
};
var KICK = { 0: 1, 3: 0.55, 6: 0.75, 8: 1, 11: 0.55, 14: 0.7 };
var ARP = [0, 1, 2, 1, 0, 1, 2, 3, 0, 1, 2, 1, 0, 2, 1, 3];
var Snd = {
  ctx: null, on: true, master: null, music: null, sfx: null, rev: null, noise: null,
  timer: null, next: 0, step: 0, bars: 0, intense: false, lastCoin: 0,
  init: function () {
    if (this.ctx) return;
    var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    var c = this.ctx = new AC();
    var comp = c.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4; comp.connect(c.destination);
    this.master = c.createGain(); this.master.gain.value = this.on ? 0.85 : 0; this.master.connect(comp);
    // этап 4.2: в замедлении музыка и машины глохнут (фильтр между громкостями и мастером), «вжух» идёт мимо фильтра
    this.lp = c.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 20000; this.lp.Q.value = 0.5; this.lp.connect(this.master);
    this.dry = c.createGain(); this.dry.gain.value = PREF.sfx * 0.7; this.dry.connect(this.master);
    this.uMusic = c.createGain(); this.uMusic.connect(this.lp); this.uSfx = c.createGain(); this.uSfx.connect(this.lp);
    this.music = c.createGain(); this.music.gain.value = 0.55; this.music.connect(this.uMusic);
    this.sfx = c.createGain(); this.sfx.gain.value = 0.7; this.sfx.connect(this.uSfx);
    this.uMusic.gain.value = PREF.music; this.uSfx.gain.value = PREF.sfx;
    var len = Math.floor(c.sampleRate * 2.4), ir = c.createBuffer(2, len, c.sampleRate);
    for (var ch = 0; ch < 2; ch++) { var d = ir.getChannelData(ch); for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
    this.rev = c.createConvolver(); this.rev.buffer = ir;
    var rg = c.createGain(); rg.gain.value = 0.4; this.rev.connect(rg); rg.connect(this.music);
    var nb = c.createBuffer(1, c.sampleRate, c.sampleRate), nd = nb.getChannelData(0);
    for (var j = 0; j < nd.length; j++) nd[j] = Math.random() * 2 - 1;
    this.noise = nb;
  },
  start: function () {
    this.init(); if (!this.ctx) return;
    if (this.ctx.state === 'suspended') this.ctx.resume();
    if (!this.timer) {
      var self = this; this.next = this.ctx.currentTime + 0.1; this.step = 0; this.bars = 0;
      this.timer = setInterval(function () { self.schedule(); }, 25);
    }
  },
  applyVol: function () {
    if (this.ctx) { this.uMusic.gain.setTargetAtTime(PREF.music, this.ctx.currentTime, 0.05); this.uSfx.gain.setTargetAtTime(PREF.sfx, this.ctx.currentTime, 0.05); this.dry.gain.setTargetAtTime(PREF.sfx * 0.7, this.ctx.currentTime, 0.05); }
    if (raceTrack.el && raceTrack.playing) raceTrack.el.volume = 0.9 * PREF.music;
  },
  duck: function (on) { if (this.ctx) this.sfx.gain.setTargetAtTime(on ? 0 : 0.7, this.ctx.currentTime, 0.05); },
  toggle: function () {
    this.on = !this.on;
    if (this.ctx) this.master.gain.setTargetAtTime(this.on ? 0.85 : 0, this.ctx.currentTime, 0.05);
    return this.on;
  },
  schedule: function () {
    var c = this.ctx; if (!c || c.state !== 'running') return;
    if (this.next < c.currentTime - 0.1) this.next = c.currentTime + 0.05;
    while (this.next < c.currentTime + 0.15) { this.play(this.step, this.next); this.next += STEP; this.step = (this.step + 1) % 128; }
  },
  tone: function (type, freq, t, dur, gain, cut, dest, att, detune, send) {
    var c = this.ctx, o = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter();
    o.type = type; o.frequency.value = freq; if (detune) o.detune.value = detune;
    f.type = 'lowpass'; f.frequency.value = cut || 18000; att = att || 0.005;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + att);
    g.gain.setValueAtTime(gain, t + Math.max(att, dur * 0.6)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(f); f.connect(g); g.connect(dest || this.music); if (send) g.connect(this.rev);
    o.start(t); o.stop(t + dur + 0.05);
  },
  nz: function (t, dur, gain, ftype, ff, dest, send) {
    var c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noise; f.type = ftype; f.frequency.value = ff;
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f); f.connect(g); g.connect(dest || this.music); if (send) g.connect(this.rev);
    s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
  },
  taiko: function (t, v, dest) {
    var c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.25);
    g.gain.setValueAtTime(0.95 * v, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
    o.connect(g); g.connect(dest || this.music); o.start(t); o.stop(t + 0.55);
    this.nz(t, 0.07, 0.25 * v, 'lowpass', 900, dest);
  },
  tom: function (t, f0) {
    var c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f0 * 0.55, t + 0.2);
    g.gain.setValueAtTime(0.6, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
    o.connect(g); g.connect(this.music); g.connect(this.rev); o.start(t); o.stop(t + 0.32);
  },
  play: function (step, t) {
    var bar = Math.floor(step / 16), s = step % 16, ch = PROG[bar];
    var root = ch[0], n = [root, root + (ch[1] === 'm' ? 3 : 4), root + 7];
    if (s === 0) this.bars++;
    var big = this.bars > 4, hot = this.intense;
    if (s === 0) {
      for (var i = 0; i < 3; i++) {
        this.tone('sawtooth', mf(n[i] + 12), t, STEP * 16, 0.035, hot ? 2600 : 1500, null, 0.35, -8, true);
        this.tone('sawtooth', mf(n[i] + 12), t, STEP * 16, 0.035, hot ? 2600 : 1500, null, 0.35, 8, true);
      }
      this.tone('sawtooth', mf(root + 24), t, STEP * 16, 0.02, 2000, null, 0.5, 0, true);
    }
    if (s % 2 === 0) this.tone('sawtooth', mf(s % 4 === 2 ? root + 12 : root), t, STEP * 1.7, 0.16, hot ? 900 : 600, null, 0.004);
    if (KICK[s]) this.taiko(t, KICK[s]);
    if (s === 4 || s === 12) { this.nz(t, 0.2, 0.32, 'highpass', 1800, null, true); this.tone('triangle', 190, t, 0.1, 0.14); }
    if (s % 2 === 1 || hot) this.nz(t, 0.04, hot ? 0.09 : 0.06, 'highpass', 8000);
    if (bar === 7 && s >= 12) this.tom(t, [220, 180, 150, 120][s - 12]);
    if (s === 0 && bar === 0) this.nz(t, 1.4, 0.18, 'highpass', 5000, null, true);
    if (this.bars > 2) {
      var an = [n[0] + 12, n[1] + 12, n[2] + 12, n[0] + 24][ARP[s]];
      this.tone('square', mf(an + 12), t, STEP * 0.8, 0.028, hot ? 4000 : 2400, null, 0.003, 0, true);
    }
    if (big && MELODY[bar]) {
      var mel = MELODY[bar];
      for (var k = 0; k < mel.length; k++) if (mel[k][0] === s) {
        var d = mel[k][2] * STEP;
        this.tone('sawtooth', mf(mel[k][1]), t, d, 0.06, 2200, null, 0.03, -6, true);
        this.tone('square', mf(mel[k][1]), t, d, 0.03, 1800, null, 0.03, 6, true);
        this.tone('sawtooth', mf(mel[k][1] - 12), t, d, 0.04, 1500, null, 0.03, 0, true);
      }
    }
  },
  ok: function () { return this.ctx && this.ctx.state === 'running'; },
  coin: function () {
    if (!this.ok()) return; var t = this.ctx.currentTime; if (t - this.lastCoin < 0.04) return; this.lastCoin = t;
    this.tone('triangle', 1318, t, 0.07, 0.09, 8000, this.sfx); this.tone('triangle', 1976, t + 0.05, 0.12, 0.07, 8000, this.sfx);
  },
  jump: function () { if (!this.ok()) return; var c = this.ctx, t = c.currentTime, o = c.createOscillator(), g = c.createGain(); o.type = 'square'; o.frequency.setValueAtTime(300, t); o.frequency.exponentialRampToValueAtTime(700, t + 0.12); g.gain.setValueAtTime(0.06, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.15); o.connect(g); g.connect(this.sfx); o.start(t); o.stop(t + 0.16); },
  whoosh: function () { if (!this.ok()) return; this.nz(this.ctx.currentTime, 0.12, 0.12, 'bandpass', 1500, this.sfx); },
  /* замедление (этап 4.2): k - скорость времени; фильтр глушит всё, кроме «вжуха» на входе и выходе */
  slowFx: function (k) { if (!this.lp) return; var f = k >= 0.999 ? 20000 : Math.max(420, 20000 * Math.pow(k, 2.6)); this.lp.frequency.setTargetAtTime(f, this.ctx.currentTime, 0.05); },
  slowSwoosh: function (inn) {
    if (!this.ok()) return; var c = this.ctx, t = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), d = inn ? 0.55 : 0.4;
    s.buffer = this.noise; f.type = 'bandpass'; f.Q.value = 1.3; f.frequency.setValueAtTime(inn ? 3200 : 350, t); f.frequency.exponentialRampToValueAtTime(inn ? 280 : 2600, t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(inn ? 0.34 : 0.2, t + d * 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    s.connect(f); f.connect(g); g.connect(this.dry); s.start(t, Math.random() * 0.4); s.stop(t + d + 0.05);
    if (inn) this.tone('sine', 52, t, 0.55, 0.3, 400, this.dry, 0.01);
  },
  power: function () { if (!this.ok()) return; var t = this.ctx.currentTime, ns = [72, 76, 79, 84, 88, 91]; for (var i = 0; i < ns.length; i++) this.tone('square', mf(ns[i]), t + i * 0.05, 0.14, 0.07, 6000, this.sfx, 0.003, 0, true); },
  hit: function () { if (!this.ok()) return; var t = this.ctx.currentTime; this.taiko(t, 1, this.sfx); this.tone('sawtooth', 110, t, 0.35, 0.18, 800, this.sfx); this.nz(t, 0.25, 0.4, 'lowpass', 2000, this.sfx); },
  smash: function () { if (!this.ok()) return; var t = this.ctx.currentTime; this.taiko(t, 0.8, this.sfx); this.nz(t, 0.15, 0.3, 'bandpass', 1200, this.sfx); },
  steal: function () { if (!this.ok()) return; var t = this.ctx.currentTime, ns = [76, 72, 67]; for (var i = 0; i < 3; i++) this.tone('square', mf(ns[i]), t + i * 0.07, 0.08, 0.06, 4000, this.sfx); },
  horn: function () { if (!this.ok()) return; var t = this.ctx.currentTime; this.tone('square', 415, t, 0.16, 0.12, 2500, this.sfx); this.tone('square', 523, t, 0.16, 0.08, 2500, this.sfx); this.tone('square', 415, t + 0.22, 0.28, 0.12, 2500, this.sfx); this.tone('square', 523, t + 0.22, 0.28, 0.08, 2500, this.sfx); },
  crash: function () { if (!this.ok()) return; var t = this.ctx.currentTime; this.taiko(t, 1, this.sfx); this.nz(t, 0.6, 0.5, 'lowpass', 3000, this.sfx); this.nz(t + 0.05, 0.4, 0.3, 'highpass', 4000, this.sfx); },
  land: function () { if (!this.ok()) return; this.taiko(this.ctx.currentTime, 0.35, this.sfx); },
  honk: function () { if (!this.ok()) return; var t = this.ctx.currentTime; this.tone('sawtooth', 147, t, 0.7, 0.16, 900, this.sfx); this.tone('sawtooth', 175, t, 0.7, 0.12, 900, this.sfx); },
  rustle: function () { if (!this.ok()) return; var t = this.ctx.currentTime; for (var i = 0; i < 6; i++) this.nz(t + i * 0.07, 0.12, 0.25, 'highpass', 3000 + i * 500, this.sfx); },
  freeze: function () { if (!this.ok()) return; var t = this.ctx.currentTime, ns = [96, 91, 88, 84, 79]; for (var i = 0; i < ns.length; i++) this.tone('triangle', mf(ns[i]), t + i * 0.05, 0.3, 0.07, 9000, this.sfx, 0.002, 0, true); this.nz(t, 0.5, 0.2, 'highpass', 6000, this.sfx); },
  die: function () {
    if (!this.ok()) return; var c = this.ctx, t = c.currentTime, o = c.createOscillator(), g = c.createGain();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(320, t); o.frequency.exponentialRampToValueAtTime(50, t + 0.9);
    g.gain.setValueAtTime(0.2, t); g.gain.exponentialRampToValueAtTime(0.001, t + 1);
    o.connect(g); g.connect(this.sfx); o.start(t); o.stop(t + 1.05);
  }
};

/* ================= 3D: ОБЩЕЕ ================= */
var LANE = 2.0, ROAD = 3.3, WALK = 4.7, SPAWN_Z = 104, SEG = 7, NSEG = 18, NVAR = 30;
var GRAV = 32, JUMP_V = 11.5, SUPER_V = 16, DRONE_Y = 4.6, BH = 3.3, RAMP = 3.6, BL = 7.2;
function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
function rnd(a, b) { return a + Math.random() * (b - a); }
function fmt(t) { var m = Math.floor(t / 60), s = Math.floor(t % 60); return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s; }
function hash(i, s) { var x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); }
/* этап 2.3: фото-текстуры поверхностей (Poly Haven, CC0): Высоко/Ультра - 1024, Средне - 512, Низко - без них */
var TEX_READY = false;
var TEXSET = { road: ['asphalt', { ts: 0.25, ns: 1.0, rk: 0.8, tint: '#d7dbe3' }], walk: ['slab', { ts: 0.286, ns: 1.3, rk: 1.0, tint: '#ece8e2' }], /* 7.18: плиты 0,7 м - фото Poly Haven granite_tile_04 */
  cobble: ['cobble', { ts: 0.5, ns: 1.2, rk: 0.95, tint: '#e0d6c8' }], grass: ['grass', { ts: 0.33, ns: 0.9, rk: 1.0, tint: '#a9c48e' }],
  conc: ['concrete', { ts: 0.2, ns: 0.8, rk: 0.95, tint: '#e2e2e6' }], paved: ['concrete', { ts: 0.2, ns: 0.8, rk: 0.95, tint: '#cfcfd4' }],
  granite: ['granite', { ts: 0.45, ns: 1.0, rk: 0.95, tint: '#d8ccc4' }], curb: ['granite', { ts: 0.9, ns: 1.0, rk: 0.95, tint: '#d6d2ce' }], path: ['granite', { ts: 1.1, ns: 0.7, rk: 1.0, tint: '#c99a84' }] }; // дорожки садов - красная гранитная крошка
/* 7.18: фото-материалы (камень Пассажа, ливнёвки, люки): карты ставятся, когда загрузились текстуры */
var PHOTO = [];
function photoReg(m, key, rep) { PHOTO.push([m, key, rep]); if (TEX_READY) applyPhoto(m, TEX[key], rep); }
function applyTextures() {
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
function perfMatFix(sc) {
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
function spotSync(R) {
  var M = R.G, sp = M && M.spot, A = M && M.spotA; if (!sp || !A) return;
  var vis = true, o = A[0]; for (; o; o = o.parent) { if (!o.visible) { vis = false; break; } if (!o.parent) break; }
  if (!vis || o !== R.scene) { sp.intensity = 0; return; } // машина скрыта - яркость 0 (свет не выключаем)
  A[0].updateWorldMatrix(true, false); A[1].updateWorldMatrix(true, false);
  sp.position.setFromMatrixPosition(A[0].matrixWorld); sp.target.position.setFromMatrixPosition(A[1].matrixWorld); sp.target.updateMatrixWorld();
}
/* 11 (оптимизация): у пачек (BatchedMesh: дома, знаковые места, поток машин, детали фасадов) геометрия после сборки не меняется -
   после загрузки в видеокарту массивы вершин в памяти JS не нужны (~40 МБ). Только телефон (Telegram на iPhone выгружает тяжёлую
   страницу). Потерю контекста WebGL страница с освобождёнными массивами пережить не может - тогда перезагрузка (онлайн вернёт в комнату, 6.4). */
function freeOnUpload(sc) {
  var drop = function () { this.array = null; }, n = 0;
  sc.traverse(function (o) {
    if (!o.isBatchedMesh || !o.geometry) return;
    var GI = o._geometryInfo || [], bb = new THREE.Box3(), bs = new THREE.Sphere(); // рамки частей пачки three считает лениво по вершинам - считаем сейчас, пока вершины есть
    for (var i = 0; i < GI.length; i++) if (GI[i] && GI[i].active !== false && GI[i].count > 0) { o.getBoundingBoxAt(i, bb); o.getBoundingSphereAt(i, bs); }
    var g = o.geometry; for (var k in g.attributes) { g.attributes[k].onUpload(drop); n++; } // индекс не трогаем: BatchedMesh читает его тип каждый кадр
  });
  if (n && !RW.ctxReload) { RW.ctxReload = true; renderer.domElement.addEventListener('webglcontextrestored', function () { try { if (RACE.active && !RACE.solo) netSessSave(); } catch (e) { /* */ } location.reload(); }); }
}
function staticFreeze(sc) {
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
function staticCheck() {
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
/* 7.18: HDRI-окружение (Poly Haven) - ночь и рассвет белых ночей; мир гонки ждёт ночное до 8 с, иначе процедурное (bakeEnv) */
var LAMP_BULB = null; // 9.5: лампа фонаря - днём не горит
var DAY = { on: false, glow: 1 }; // 9.5: днём ореолы фар и мигалок слабее, пятно фар на асфальте не видно
var cam = { x: 0, y: 3.9, shake: 0 };
function resize() {
  var w = window.innerWidth, h = window.innerHeight;
  if (POST.composer) resizePost(w, h); else renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.userData.baseFov = w / h < 1 ? 80 : 62; camera.updateProjectionMatrix();
}

var MATS = {};
function mat(color, o) {
  return toon(color, o);
}
function emis(color, k) { return mat(color, { emissive: color, emissiveIntensity: k || 1.2 }); }
function canvasTex(w, h, draw) {
  var c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  var t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = THREE.Texture.DEFAULT_ANISOTROPY; return t;
}
var TEXCACHE = {};
function cachedTex(key, fn) { if (!TEXCACHE[key]) TEXCACHE[key] = fn(); return TEXCACHE[key]; }
function textTex(lines, bg, fg, w, h, font) {
  var key = JSON.stringify([lines, bg, fg, w, h, font]); if (TEXCACHE[key]) return TEXCACHE[key];
  return TEXCACHE[key] = canvasTex(w || 256, h || 128, function (c, W, H) {
    if (bg) { c.fillStyle = bg; c.fillRect(0, 0, W, H); }
    c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle';
    for (var i = 0; i < lines.length; i++) { c.font = (i === 0 ? '800 ' : '700 ') + (font || 44) / (i ? 1.6 : 1) + 'px Unbounded, Inter, sans-serif'; c.fillText(lines[i], W / 2, H / 2 + (i - (lines.length - 1) / 2) * (font || 44) * 0.95); }
  });
}

/* --- скруглённая геометрия --- */
var GC = {};
function RBox(w, h, d, r, s) {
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
function CapG(r, l) { var k = 'cap' + r + '_' + l; if (!GC[k]) { GC[k] = new THREE.CapsuleGeometry(r, l, 8, 16); GC[k].userData.shared = true; } return GC[k]; }
function SphG(r, w, h, ts, tl) { var k = 'sph' + [r, w, h, ts, tl].join('_'); if (!GC[k]) { GC[k] = new THREE.SphereGeometry(r, w || 24, h || 16, 0, Math.PI * 2, ts || 0, tl || Math.PI); GC[k].userData.shared = true; } return GC[k]; }
function CylG(rt, rb, h, s) { var k = 'cyl' + [rt, rb, h, s].join('_'); if (!GC[k]) { GC[k] = new THREE.CylinderGeometry(rt, rb, h, s || 20); GC[k].userData.shared = true; } return GC[k]; }
function TorG(R, t, a) { var k = 'tor' + [R, t, a].join('_'); if (!GC[k]) { GC[k] = new THREE.TorusGeometry(R, t, 12, 32, a || Math.PI * 2); GC[k].userData.shared = true; } return GC[k]; }
function ConeG(r, h) { var k = 'cone' + r + '_' + h; if (!GC[k]) { GC[k] = new THREE.ConeGeometry(r, h, 20); GC[k].userData.shared = true; } return GC[k]; }
function mesh(geo, m, x, y, z, parent, name) { var o = new THREE.Mesh(geo, m); o.position.set(x || 0, y || 0, z || 0); o.castShadow = true; o.receiveShadow = true; if (name) o.name = name; if (parent) parent.add(o); return o; }
function rbox(w, h, d, r, m, x, y, z, parent, name) { return mesh(RBox(w, h, d, r), m, x, y, z, parent, name); }
function grp(parent, x, y, z, name) { var g = new THREE.Group(); g.position.set(x || 0, y || 0, z || 0); if (name) g.name = name; if (parent) parent.add(g); return g; }
var GLOWM = {};
function glow(color, size, parent, op, name, own) {
  var key = color + '_' + (op || 0.8), m;
  if (own) m = new THREE.SpriteMaterial({ map: GLOW, color: color, transparent: true, opacity: op || 0.8, blending: THREE.AdditiveBlending, depthWrite: false });
  else { if (!GLOWM[key]) { GLOWM[key] = new THREE.SpriteMaterial({ map: GLOW, color: color, transparent: true, opacity: op || 0.8, blending: THREE.AdditiveBlending, depthWrite: false }); GLOWM[key].userData.cached = true; } m = GLOWM[key]; }
  var s = new THREE.Sprite(m); s.scale.set(size, size, 1); if (name) s.name = name; if (parent) parent.add(s); return s;
}
function shadowsOn(g) { g.traverse(function (o) { if (o.isMesh && !(o.material && o.material.transparent)) { o.castShadow = true; } }); return g; }

/* ================= ЛЮДИ ================= */
/* 9.2: людей из цилиндров, сфер и капсул больше нет. personSlot - место под человека: в него садится настоящая модель (.glb,
   Microsoft Rocketbox, chars/models.js) в позе клипа, как только модели загрузятся (personSlotsFill). До этого - пусто. */
var PSLOTS = [];
function personSlot(model, clip, headAt) { var g = new THREE.Group(); g.name = 'person'; g.userData.dyn = true; if (headAt) g.userData.headAt = true; var sl = { g: g, model: model || 'man1', clip: clip }; PSLOTS.push(sl); if (PPL.ready) personSlotFill(sl); return g; }
function personSlotFill(sl) {
  if (sl.h || !PPL.ready) return;
  try {
    var h = sl.h = pplHero(sl.model); h.gun = false;
    if (sl.clip) h.play(sl.clip, { fade: 0, hold: true });
    h.move(0, 0, 0, 0); h.update(0.4);
    h.root.traverse(function (o) { o.userData.dyn = true; });
    sl.g.add(h.root);
    if (sl.g.userData.headAt && h.bones.Head) { // водитель: модель сдвигается так, чтобы глаза были в точке места (как камера из салона)
      h.root.updateMatrixWorld(true); var hp = h.bones.Head.getWorldPosition(new THREE.Vector3()); sl.g.worldToLocal(hp);
      h.root.position.set(-hp.x, -hp.y - 0.1, -hp.z + 0.02);
      // голени и ступни в позе «за рулём» уходят к педалям сквозь пол низкой Жиги - у водителя их не рисуем (их всё равно не видно)
      var m = h.mesh, g = m.geometry, bn = m.skeleton.bones.map(function (b) { return /^(calf|foot|ball)/.test(b.name); }), si = g.attributes.skinIndex, sw = g.attributes.skinWeight, src = g.index.array, keep = [];
      var low = function (v) { var w = 0; for (var k = 0; k < 4; k++) if (bn[si.getComponent(v, k)]) w += sw.getComponent(v, k); return w > 0.5; };
      for (var t = 0; t < src.length; t += 3) if (!(low(src[t]) || low(src[t + 1]) || low(src[t + 2]))) keep.push(src[t], src[t + 1], src[t + 2]);
      var dg = new THREE.BufferGeometry(); for (var an in g.attributes) dg.setAttribute(an, g.attributes[an]); dg.setIndex(keep); dg.userData = g.userData; dg.boundingSphere = g.boundingSphere; m.geometry = dg;
    }
  } catch (e) { if (window.console) console.error('personSlot', e); }
}
function personSlotsFill() { PSLOTS.forEach(personSlotFill); }
function buildPerson(o) { return personSlot(o && o.model); }

/* ================= ВАЗ-2104 ================= */
var PLATE = null;
function buildCar(driver) {
  var g = new THREE.Group();
  var body = paintMat('#8e1616'), dark = mat('#4a0b0b', { metalness: 0.3, roughness: 0.5 });
  var glass = new THREE.MeshStandardMaterial({ color: '#1f2f3f', metalness: 0.7, roughness: 0.08, transparent: true, opacity: 0.6 }); glass.userData.cached = true; glass.userData.glass = true;
  var chrome = mat('#d6dae0', { metalness: 0.95, roughness: 0.15 }), tire = mat('#151515', { roughness: 0.9 }), black = mat('#1c1c1c', { roughness: 0.6 });
  rbox(1.74, 0.62, 4.16, 0.16, body, 0, 0.66, 0, g);
  rbox(1.76, 0.06, 4.18, 0.03, dark, 0, 0.95, 0, g);
  rbox(1.6, 0.66, 2.95, 0.14, body, 0, 1.28, 0.55, g);
  rbox(1.44, 0.5, 0.06, 0.03, glass, 0, 1.3, 2.03, g);
  var ws = rbox(1.44, 0.55, 0.06, 0.03, glass, 0, 1.28, -0.94, g); ws.rotation.x = -0.4;
  rbox(0.04, 0.44, 2.6, 0.02, glass, -0.8, 1.32, 0.55, g); rbox(0.04, 0.44, 2.6, 0.02, glass, 0.8, 1.32, 0.55, g);
  rbox(0.04, 0.48, 0.07, 0.02, body, -0.8, 1.32, 0.3, g); rbox(0.04, 0.48, 0.07, 0.02, body, 0.8, 1.32, 0.3, g);
  for (var b = -1; b <= 1; b += 2) rbox(0.06, 0.05, 2.4, 0.02, black, b * 0.6, 1.66, 0.6, g, 'rack');
  for (b = 0; b < 3; b++) rbox(1.3, 0.04, 0.06, 0.02, black, 0, 1.7, -0.2 + b * 0.8, g, 'rack');
  var pk = rbox(0.75, 0.45, 0.5, 0.12, mat('#ffc83d', { roughness: 0.5 }), 0, 1.95, 0.7, g, 'packet'); pk.rotation.y = 0.2;
  var red = emis('#ff2020', 1.8), amber = emis('#ff9a1a', 1.5), head = emis('#fff6d0', 1.8);
  rbox(0.44, 0.18, 0.06, 0.04, red, -0.56, 0.8, 2.07, g); rbox(0.44, 0.18, 0.06, 0.04, red, 0.56, 0.8, 2.07, g);
  rbox(0.13, 0.18, 0.06, 0.04, amber, -0.84, 0.8, 2.07, g); rbox(0.13, 0.18, 0.06, 0.04, amber, 0.84, 0.8, 2.07, g);
  var gl1 = glow('#ff3030', 1.2, g, 0.5); gl1.position.set(-0.6, 0.8, 2.2); var gl2 = glow('#ff3030', 1.2, g, 0.5); gl2.position.set(0.6, 0.8, 2.2);
  if (!PLATE) { PLATE = new THREE.MeshStandardMaterial({ map: textTex(['Г220ЕГ 78'], '#ffffff', '#111111', 256, 64, 38), roughness: 0.4 }); PLATE.userData.cached = true; }
  var pl = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.15), PLATE); pl.position.set(0, 0.55, 2.1); g.add(pl);
  rbox(1.86, 0.16, 0.2, 0.07, chrome, 0, 0.38, 2.12, g, 'bumpR'); rbox(1.86, 0.16, 0.2, 0.07, chrome, 0, 0.38, -2.12, g, 'bumpF');
  rbox(0.5, 0.16, 0.06, 0.05, head, -0.52, 0.72, -2.1, g); rbox(0.5, 0.16, 0.06, 0.05, head, 0.52, 0.72, -2.1, g);
  rbox(0.9, 0.18, 0.04, 0.03, black, 0, 0.72, -2.1, g);
  for (b = -1; b <= 1; b += 2) { var mir = rbox(0.18, 0.12, 0.08, 0.04, body, b * 0.95, 1.12, -0.6, g, 'mirror'); }
  var ex = mesh(CylG(0.055, 0.055, 0.25, 12), chrome, 0.5, 0.3, 2.12, g); ex.rotation.x = Math.PI / 2;
  for (var sx = -1; sx <= 1; sx += 2) for (var sz = -1; sz <= 1; sz += 2) {
    var w = grp(g, sx * 0.8, 0.36, sz * 1.3, 'wheel');
    var t = mesh(TorG(0.25, 0.11), tire, 0, 0, 0, w); t.rotation.y = Math.PI / 2;
    var hc = mesh(CylG(0.17, 0.17, 0.2, 18), chrome, 0, 0, 0, w); hc.rotation.z = Math.PI / 2;
    rbox(0.22, 0.05, 0.26, 0.02, black, 0, 0, 0, w);
    rbox(0.34, 0.1, 0.8, 0.05, dark, sx * 0.02, 0.36, 0, w).position.y = 0.32;
  }
  if (driver) {
    // 9.2: водитель - не голова-шар, а место под настоящую модель (сидит, видно только голову и плечи)
    var drv = personSlot('gegich', 'drive'); drv.position.set(-0.36, 0.22, 0.3); drv.rotation.y = Math.PI; g.add(drv);
    var wheelS = mesh(TorG(0.17, 0.025), black, -0.36, 1.2, -0.25, g); wheelS.rotation.x = 1.1;
  }
  return shadowsOn(g);
}

/* ================= БЕЛАЗ ================= */
var BELAZ_LBL = null;
function buildBelaz(ramp, colVar) {
  var g = new THREE.Group();
  var yel = colVar ? mat('#eef0f2', { roughness: 0.45, metalness: 0.1 }) : mat('#f4bd00', { roughness: 0.42, metalness: 0.15 });
  var yel2 = colVar ? mat('#b8bec6', { roughness: 0.5 }) : mat('#c99600', { roughness: 0.55 });
  var dark = mat('#23262d', { roughness: 0.6 }), tire = mat('#141414', { roughness: 0.95 }), hub = mat('#6c7380', { metalness: 0.7, roughness: 0.35 });
  var L = BL, top = BH, r = ramp ? RAMP : 0;
  var body = grp(g, 0, 0, -r);
  rbox(1.5, 0.6, L - 0.4, 0.15, dark, 0, 1.0, -L / 2, body);
  var bedLen = ramp ? L : L - 1.85, bedZ = ramp ? -L / 2 : -(1.85 + bedLen / 2);
  rbox(2.12, 1.72, bedLen, 0.18, yel, 0, top - 0.86, bedZ, body);
  for (var k = 0; k < 6; k++) { var rz = bedZ - bedLen / 2 + (k + 0.5) * bedLen / 6; rbox(2.22, 1.45, 0.16, 0.06, yel2, 0, top - 0.92, rz, body); }
  rbox(2.24, 0.16, bedLen + 0.12, 0.07, yel2, 0, top - 0.05, bedZ, body);
  if (!ramp) {
    rbox(2.12, 1.55, 1.8, 0.25, yel, 0, top - 0.78, -0.9, body);
    if (!BELAZ_LBL) { BELAZ_LBL = new THREE.MeshStandardMaterial({ map: textTex(['БЕЛАЗ'], '#1d2026', '#f4bd00', 256, 64, 40), roughness: 0.4 }); BELAZ_LBL.userData.cached = true; }
    var lbl = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.3), BELAZ_LBL); lbl.position.set(0, top - 0.2, 0.012); body.add(lbl);
    rbox(1.7, 0.6, 0.08, 0.06, new THREE.MeshStandardMaterial({ color: '#1c2a38', metalness: 0.8, roughness: 0.08 }), 0, top - 0.75, 0.02, body);
    for (var gi = 0; gi < 4; gi++) rbox(1.3, 0.07, 0.06, 0.03, dark, 0, top - 1.25 - gi * 0.11, 0.03, body);
    var hl = emis('#fff4c8', 2.4);
    rbox(0.3, 0.22, 0.07, 0.06, hl, -0.78, top - 1.28, 0.03, body); rbox(0.3, 0.22, 0.07, 0.06, hl, 0.78, top - 1.28, 0.03, body);
    var l0 = glow('#fff1c0', 2.4, body, 0.7, 'light'); l0.position.set(-0.78, top - 1.28, 0.25);
    var l1 = glow('#fff1c0', 2.4, body, 0.7, 'light'); l1.position.set(0.78, top - 1.28, 0.25);
    rbox(2.3, 0.2, 0.25, 0.08, dark, 0, 0.75, 0.05, body);
  } else {
    rbox(2.14, 1.72, 0.12, 0.05, yel2, 0, top - 0.86, 0.02, body);
    for (var st = 0; st < 5; st++) { var sp = rbox(0.2, 1.1, 0.04, 0.02, st % 2 ? dark : yel, -0.8 + st * 0.4, top - 0.86, 0.09, body); sp.rotation.z = 0.5; }
  }
  var wz = [-1.3, -(L - 1.45)];
  for (var w = 0; w < 2; w++) for (var sx = -1; sx <= 1; sx += 2) {
    var wg = grp(body, sx * 1.08, 0.95, wz[w], 'wheel');
    var t = mesh(TorG(0.62, 0.33), tire, 0, 0, 0, wg); t.rotation.y = Math.PI / 2;
    var h = mesh(CylG(0.45, 0.45, 0.5, 20), hub, 0, 0, 0, wg); h.rotation.z = Math.PI / 2;
    for (var lug = 0; lug < 6; lug++) { var la = lug / 6 * Math.PI * 2; mesh(SphG(0.06, 8, 6), dark, sx * 0.25, Math.cos(la) * 0.28, Math.sin(la) * 0.28, wg); }
  }
  mesh(CylG(0.11, 0.11, 1.1, 14), dark, 0.78, top + 0.45, -1.25, body);
  mesh(CylG(0.15, 0.11, 0.15, 14), dark, 0.78, top + 1.0, -1.25, body);
  if (ramp) {
    var rg = grp(g, 0, 0, 0);
    var ang = Math.atan2(top, r), hyp = Math.hypot(top, r);
    var plank = rbox(1.9, 0.14, hyp, 0.05, mat('#8a919c', { metalness: 0.65, roughness: 0.35 }), 0, top / 2, -r / 2, rg); plank.rotation.x = ang;
    var rung = mat('#ffd23f', { roughness: 0.35 });
    for (k = 1; k < 10; k++) { var f = k / 10, rb = mesh(CylG(0.045, 0.045, 1.8, 10), rung, 0, top * f + 0.1, -r * f, rg); rb.rotation.z = Math.PI / 2; }
    for (var sd = -1; sd <= 1; sd += 2) {
      var rail = mesh(CylG(0.04, 0.04, hyp, 10), mat('#2b2d42', { metalness: 0.5, roughness: 0.4 }), sd * 0.95, top / 2 + 0.6, -r / 2, rg); rail.rotation.x = Math.PI / 2 - ang;
      for (var pk = 0; pk < 3; pk++) { var pf = (pk + 0.5) / 3; mesh(CylG(0.035, 0.035, 0.6, 8), mat('#2b2d42', { metalness: 0.5 }), sd * 0.95, top * pf + 0.3, -r * pf, rg); }
      mesh(CylG(0.07, 0.07, top * 0.5, 10), dark, sd * 0.85, top * 0.25, -r * 0.55, rg);
    }
  }
  return shadowsOn(g);
}

/* ================= ПРЕПЯТСТВИЯ ================= */
function buildEnemy(kind) {
  var g = new THREE.Group();
  if (kind === 'babka') {
    var p = buildPerson({ model: 'woman3' });
    p.position.x = -0.25; p.name = 'bob'; g.add(p);
    var cart = grp(g, 0.4, 0, 0.3, 'cart');
    rbox(0.46, 0.52, 0.38, 0.08, mat('#3d348b', { roughness: 0.8 }), 0, 0.6, 0, cart);
    rbox(0.48, 0.05, 0.4, 0.02, mat('#c1121f'), 0, 0.85, 0, cart);
    mesh(CylG(0.02, 0.02, 0.6, 8), mat('#999', { metalness: 0.7 }), 0, 1.05, -0.2, cart);
    for (var s = -1; s <= 1; s += 2) { var wh = mesh(TorG(0.09, 0.03), mat('#111'), s * 0.22, 0.12, 0, cart, 'spinw'); wh.rotation.y = Math.PI / 2; }
  } else if (kind === 'samokat') {
    var sc2 = grp(g, 0, 0, 0, 'bob');
    rbox(0.24, 0.07, 0.95, 0.03, mat('#151515'), 0, 0.15, 0, sc2);
    mesh(CylG(0.03, 0.03, 1.05, 10), mat('#444', { metalness: 0.7 }), 0, 0.66, 0.44, sc2).rotation.x = -0.1;
    var hb = mesh(CylG(0.025, 0.025, 0.6, 8), mat('#333'), 0, 1.16, 0.48, sc2); hb.rotation.z = Math.PI / 2;
    for (var s2 = -1; s2 <= 1; s2 += 2) { var ww = mesh(TorG(0.09, 0.035), mat('#111'), 0, 0.12, s2 * 0.42, sc2, 'spinw'); ww.rotation.y = Math.PI / 2; }
    var rider = buildPerson({ model: 'man3' });
    rider.position.y = 0.18; rider.name = 'rider'; sc2.add(rider);
    rbox(0.14, 0.1, 0.06, 0.03, emis('#fff6b0', 2.2), 0, 0.92, 0.5, sc2);
    var lg = glow('#fff6b0', 1.8, sc2, 0.8, 'light'); lg.position.set(0, 0.92, 0.7);
  } else if (kind === 'courier') {
    var bike = grp(g, 0, 0, 0, 'bob');
    for (var s3 = -1; s3 <= 1; s3 += 2) { var w3 = mesh(TorG(0.33, 0.04), mat('#111'), 0, 0.37, s3 * 0.55, bike, 'spinw'); w3.rotation.y = Math.PI / 2; mesh(CylG(0.03, 0.03, 0.08, 8), mat('#aaa'), 0, 0.37, s3 * 0.55, bike).rotation.z = Math.PI / 2; }
    var fr = mesh(CylG(0.035, 0.035, 1.1, 8), mat('#2a9d8f', { metalness: 0.5 }), 0, 0.6, 0, bike); fr.rotation.x = Math.PI / 2;
    mesh(CylG(0.03, 0.03, 0.6, 8), mat('#2a9d8f', { metalness: 0.5 }), 0, 0.75, 0.45, bike);
    var c = buildPerson({ model: 'thug' });
    c.position.y = 0.2; c.name = 'rider'; bike.add(c);
    rbox(0.62, 0.62, 0.48, 0.1, mat('#2a9d8f', { roughness: 0.6 }), 0, 1.45, -0.35, bike);
    rbox(0.64, 0.08, 0.5, 0.03, mat('#ffd23f'), 0, 1.45, -0.35, bike);
    var arr = grp(g, 0, 2.6, 0, 'arrow');
    var cone = mesh(ConeG(0.25, 0.4), emis('#ffd23f', 1.8), 0.32, 0, 0, arr); cone.rotation.z = -Math.PI / 2;
    rbox(0.42, 0.15, 0.15, 0.06, emis('#ffd23f', 1.8), 0, 0, 0, arr);
  } else if (kind === 'kassa') {
    rbox(1.8, 1.0, 0.75, 0.12, mat('#adb5bd', { metalness: 0.35, roughness: 0.4 }), 0, 0.5, 0.25, g);
    rbox(1.7, 0.05, 0.5, 0.02, mat('#1d2026'), 0, 1.02, 0.3, g);
    rbox(0.42, 0.32, 0.32, 0.06, mat('#495057'), 0.5, 1.18, 0.25, g); rbox(0.26, 0.1, 0.02, 0.01, emis('#9be564', 1.8), 0.5, 1.26, 0.42, g);
    var cs = buildPerson({ model: 'woman2' });
    cs.position.z = -0.4; cs.name = 'bob'; g.add(cs);
    var sign = new THREE.Sprite(new THREE.SpriteMaterial({ map: textTex(['ПАКЕТ НУЖЕН?'], '#ffffff', '#1d2026', 512, 96, 46) })); sign.material.userData.cached = true;
    sign.scale.set(2.2, 0.42, 1); sign.position.y = 2.3; sign.name = 'sign'; g.add(sign);
  } else if (kind === 'icicle') {
    var im = new THREE.MeshStandardMaterial({ color: '#d4f1ff', roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.88, emissive: '#7fc8ff', emissiveIntensity: 0.3 }); im.userData.cached = true;
    var ice = grp(g, 0, 0, 0, 'ice');
    var c1 = mesh(ConeG(0.26, 1.3), im, 0, 0.65, 0, ice); c1.rotation.x = Math.PI;
    var c2 = mesh(ConeG(0.14, 0.8), im, 0.2, 0.85, 0.05, ice); c2.rotation.x = Math.PI;
    var c3 = mesh(ConeG(0.12, 0.6), im, -0.18, 0.95, -0.05, ice); c3.rotation.x = Math.PI;
    mesh(SphG(0.3, 16, 8, 0, Math.PI / 2), mat('#ffffff', { roughness: 0.9 }), 0, 1.28, 0, ice).scale.y = 0.4;
    var rm = new THREE.MeshBasicMaterial({ color: '#ff3040', transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false }); rm.userData.cached = true;
    var ring = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.72, 32), rm); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.04; ring.name = 'ring'; g.add(ring);
  } else if (kind === 'barrier') {
    var stripes = cachedTex('stripes', function () { return canvasTex(256, 64, function (c, W, H) { c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); c.fillStyle = '#e63946'; for (var i = -2; i < 10; i++) { c.beginPath(); c.moveTo(i * 32, H); c.lineTo(i * 32 + 16, H); c.lineTo(i * 32 + 48, 0); c.lineTo(i * 32 + 32, 0); c.fill(); } }); });
    var bm = mat('#ffffff', { map: stripes, roughness: 0.45 });
    rbox(1.9, 0.5, 0.12, 0.06, bm, 0, 0.82, 0, g);
    for (var s4 = -1; s4 <= 1; s4 += 2) {
      mesh(CylG(0.05, 0.05, 1.05, 10), mat('#2b2d42', { metalness: 0.5 }), s4 * 0.82, 0.52, 0, g);
      rbox(0.5, 0.12, 0.5, 0.05, mat('#e63946'), s4 * 0.82, 0.06, 0, g);
      mesh(SphG(0.09, 12, 8), emis('#ffb703', 2.4), s4 * 0.82, 1.15, 0, g, 'blink');
      var gl4 = glow('#ffb703', 1.2, g, 0.8, 'blinkg'); gl4.position.set(s4 * 0.82, 1.15, 0.05);
    }
  } else if (kind === 'trap') {
    rbox(1.3, 0.1, 1.0, 0.05, toon('#ffc83d'), 0, 0.06, 0, g);
    for (var tq = 0; tq < 5; tq++) { var bb = mesh(SphG(0.18 + tq * 0.02, 10, 8), toon('#ffd75e'), -0.4 + tq * 0.2, 0.12, (tq % 2 ? 0.2 : -0.2), g); bb.scale.y = 0.45; }
    var tl = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.26), new THREE.MeshBasicMaterial({ map: textTex(['ПАКЕТ'], null, '#1d2026', 256, 72, 52), transparent: true }));
    tl.rotation.x = -Math.PI / 2; tl.position.y = 0.12; g.add(tl);
    var tg = glow('#ffd23f', 2.0, g, 0.5); tg.position.y = 0.3;
  } else if (kind === 'post') {
    var pm2 = toon('#1f2d44');
    for (var ps = -1; ps <= 1; ps += 2) { mesh(CylG(0.12, 0.14, 1.3, 14), toon('#c9ced6'), ps * 0.85, 0.65, 0, g); mesh(SphG(0.1, 10, 8), emis('#3b8bff', 2.4), ps * 0.85, 1.38, 0, g, 'blink'); var pg2 = glow('#3b8bff', 1.3, g, 0.8, 'blinkg'); pg2.position.set(ps * 0.85, 1.38, 0.05); }
    rbox(1.8, 0.5, 0.12, 0.06, mat('#ffffff', { map: textTex(['ОХРАНА'], '#1f2d44', '#ffd23f', 256, 72, 46) }), 0, 0.95, 0, g);
    rbox(1.6, 0.08, 0.1, 0.03, toon('#e63946'), 0, 0.55, 0, g);
  } else if (kind === 'arch') {
    var sm = mat('#ffffff', { map: textTex(['РЕМОНТ', 'ПОДКАТ ↓'], '#ff8c1a', '#1d2026', 512, 200, 70), roughness: 0.45 });
    rbox(2.0, 0.75, 0.12, 0.06, sm, 0, 2.48, 0, g);
    for (var s5 = -1; s5 <= 1; s5 += 2) {
      mesh(CylG(0.06, 0.06, 3.2, 10), mat('#3a3e45', { metalness: 0.5 }), s5 * 0.98, 1.6, 0, g);
      rbox(0.45, 0.1, 0.45, 0.04, mat('#3a3e45'), s5 * 0.98, 0.05, 0, g);
      mesh(SphG(0.1, 12, 8), emis('#ff2a2a', 2.4), s5 * 0.98, 3.26, 0, g, 'blink');
      var gl5 = glow('#ff3030', 1.3, g, 0.8, 'blinkg'); gl5.position.set(s5 * 0.98, 3.26, 0.05);
      var cn = grp(g, s5 * 1.3, 0, 0.5);
      mesh(ConeG(0.2, 0.6), mat('#ff6a00', { roughness: 0.5 }), 0, 0.32, 0, cn); mesh(CylG(0.13, 0.15, 0.08, 16), mat('#ffffff'), 0, 0.36, 0, cn); rbox(0.42, 0.04, 0.42, 0.02, mat('#ff6a00'), 0, 0.02, 0, cn);
    }
  }
  return shadowsOn(g);
}

/* ================= БОЛЬШАЯ АРКА ================= */
function buildBigArch() {
  var g = new THREE.Group(), XW = WALK + 7, TOP = 12, R = ROAD + 0.4, OH = 4.6;
  var shape = new THREE.Shape(); shape.moveTo(-XW, 0); shape.lineTo(XW, 0); shape.lineTo(XW, TOP); shape.lineTo(-XW, TOP); shape.lineTo(-XW, 0);
  var hole = new THREE.Path(); hole.moveTo(-R, 0); hole.lineTo(-R, OH); hole.absarc(0, OH, R, Math.PI, 0, true); hole.lineTo(R, 0); hole.lineTo(-R, 0);
  shape.holes.push(hole);
  var geo = new THREE.ExtrudeGeometry(shape, { depth: 3.2, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.12, bevelSegments: 3, curveSegments: 36 }); geo.translate(0, 0, -3.2);
  var am = mat('#e3b964', { roughness: 0.8 }), wm = mat('#f4e8c8', { roughness: 0.7 });
  mesh(geo, am, 0, 0, 0, g);
  var cols = [R + 0.8, R + 2.3, R + 3.9];
  for (var c = 0; c < cols.length; c++) for (var s = -1; s <= 1; s += 2) { mesh(CylG(0.28, 0.32, OH + R + 0.6, 20), wm, s * cols[c], (OH + R + 0.6) / 2, 0.3, g); rbox(0.8, 0.3, 0.8, 0.08, wm, s * cols[c], OH + R + 0.75, 0.3, g); }
  rbox(XW * 2 + 0.6, 0.55, 3.9, 0.15, wm, 0, TOP + 0.08, -1.6, g);
  rbox(XW * 2, 0.32, 0.5, 0.12, wm, 0, OH + R + 1.05, 0.25, g);
  var arcLine = mesh(TorG(R + 0.15, 0.18, Math.PI), wm, 0, OH, 0.14, g);
  var gr = mat('#2f6f60', { metalness: 0.6, roughness: 0.35 });
  rbox(3.6, 0.5, 1.8, 0.12, gr, 0, TOP + 0.6, -1.6, g);
  for (var h = 0; h < 4; h++) {
    var hx = -1.2 + h * 0.8, horse = grp(g, hx, TOP + 0.85, -1.4);
    mesh(CapG(0.2, 0.55), gr, 0, 0.55, 0, horse).rotation.x = Math.PI / 2 - 0.3;
    mesh(CapG(0.1, 0.3), gr, 0, 0.95, -0.45, horse).rotation.x = -0.5;
    for (var l = 0; l < 2; l++) mesh(CapG(0.05, 0.35), gr, (l - 0.5) * 0.18, 0.2, -0.25, horse);
  }
  var nike = grp(g, 0, TOP + 1.2, -2.0);
  mesh(CapG(0.2, 0.8), gr, 0, 0.6, 0, nike); mesh(SphG(0.17), gr, 0, 1.2, 0, nike);
  var wing = mesh(RBox(1.4, 0.5, 0.06, 0.2), gr, 0, 0.9, 0.15, nike); wing.rotation.x = 0.2;
  return shadowsOn(g);
}

/* ================= ПАКЕТИКИ И СПОСОБНОСТИ ================= */
var COIN_MATS = {};
function coinMat(type) {
  if (COIN_MATS[type]) return COIN_MATS[type];
  var col = type === 'gold' ? '#7ed957' : (type === 'neest' ? '#ffffff' : '#ffc83d'), label = type === 'gold' ? 'x10' : (type === 'neest' ? 'НЕ ЕСТЬ' : 'ПАКЕТ');
  var tex = canvasTex(128, 160, function (c, W, H) {
    c.fillStyle = col; c.fillRect(0, 0, W, H);
    c.fillStyle = 'rgba(0,0,0,0.2)'; for (var z = 0; z < 8; z++) { c.beginPath(); c.moveTo(z * 16, 0); c.lineTo(z * 16 + 8, 14); c.lineTo(z * 16 + 16, 0); c.fill(); }
    c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(12, 26, 14, 120);
    c.fillStyle = type === 'neest' ? '#d62828' : '#1d2026'; c.font = '800 ' + (type === 'neest' ? 22 : 26) + 'px Unbounded, sans-serif'; c.textAlign = 'center'; c.fillText(label, W / 2, 96);
    if (type === 'neest') { c.strokeStyle = '#d62828'; c.lineWidth = 5; c.strokeRect(10, 62, W - 20, 48); }
  });
  var side = mat(col, { roughness: 0.4, metalness: 0.1, emissive: col, emissiveIntensity: 0.12 });
  var face = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4, metalness: 0.1, emissive: col, emissiveIntensity: 0.15 }); face.userData.cached = true;
  return COIN_MATS[type] = [side, side, side, side, face, face];
}
function buildCoin(type) {
  var g = new THREE.Group(), sp = grp(g, 0, 0, 0, 'spin');
  var m = mesh(RBox(0.48, 0.58, 0.15, 0.06, 2), coinMat(type), 0, 0, 0, sp); m.castShadow = false;
  var crimp = mesh(RBox(0.5, 0.06, 0.12, 0.02, 2), coinMat(type)[0], 0, 0.3, 0, sp); crimp.castShadow = false;
  if (type === 'gold') { sp.scale.setScalar(1.35); glow('#9be564', 1.8, g, 0.6); }
  return g;
}
var PWDEF = {
  magnet:  { name: 'МАГНИТ', col: '#ff4d5a', dur: 10, w: 3 },
  card:    { name: 'БОНУСНАЯ КАРТА x2', col: '#ff4fd8', dur: 10, w: 2.5 },
  helmet:  { name: 'КАСКА', col: '#ff8c1a', dur: 0, w: 2.5 },
  drone:   { name: 'ДРОН ДОСТАВКИ', col: '#7bdff2', dur: 7, w: 2 },
  energy:  { name: 'ЭНЕРГЕТИК', col: '#7CFF4F', dur: 6, w: 1.6 },
  sneakers:{ name: 'КРОССОВКИ', col: '#3bd1ff', dur: 10, w: 2 },
  pyshka:  { name: 'ПЫШКА', col: '#ff8fa3', dur: 0, w: 2 }
};
function buildPickup(t) {
  var g = new THREE.Group(), inner = grp(g, 0, 0, 0, 'inner');
  var col = t === 'keys' ? '#7bdff2' : PWDEF[t].col;
  glow(col, 2.8, g, 0.7, 'halo');
  var ring = mesh(TorG(0.64, 0.035), emis(col, 2.2), 0, 0, 0, g, 'ring'); ring.castShadow = false;
  var ring2 = mesh(TorG(0.5, 0.02), emis(col, 2.2), 0, 0, 0, g, 'ring2'); ring2.castShadow = false;
  if (t === 'magnet') {
    var tor = mesh(TorG(0.24, 0.09, Math.PI), mat('#e63946', { roughness: 0.35, metalness: 0.2 }), 0, 0.05, 0, inner); tor.rotation.z = Math.PI;
    var chrome = mat('#e6e9ef', { metalness: 0.9, roughness: 0.15 });
    rbox(0.19, 0.2, 0.19, 0.05, chrome, -0.24, 0.12, 0, inner); rbox(0.19, 0.2, 0.19, 0.05, chrome, 0.24, 0.12, 0, inner);
  } else if (t === 'card') {
    var ct = cachedTex('card', function () { return canvasTex(256, 160, function (c, W, H) { var gr = c.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#ff4fd8'); gr.addColorStop(1, '#7b2ff7'); c.fillStyle = gr; c.fillRect(0, 0, W, H); c.fillStyle = '#ffd23f'; c.fillRect(20, 30, 50, 36); c.fillStyle = '#fff'; c.font = '800 54px Unbounded, sans-serif'; c.fillText('x2', 140, 110); c.font = '700 20px Inter, sans-serif'; c.fillText('БОНУСЫ', 20, 140); }); });
    var cm = mat('#ffffff', { map: ct, roughness: 0.25, metalness: 0.25 }), ce = mat('#7b2ff7', { roughness: 0.3 });
    mesh(RBox(0.8, 0.52, 0.035, 0.015, 2), [ce, ce, ce, ce, cm, cm], 0, 0, 0, inner);
  } else if (t === 'helmet') {
    var hm = mat('#ff8c1a', { roughness: 0.3 });
    mesh(SphG(0.36, 24, 12, 0, Math.PI / 2), hm, 0, -0.1, 0, inner); mesh(CylG(0.44, 0.44, 0.04, 28), hm, 0, -0.1, -0.04, inner); rbox(0.07, 0.05, 0.7, 0.02, hm, 0, 0.26, 0, inner);
  } else if (t === 'drone') {
    rbox(0.44, 0.15, 0.44, 0.06, mat('#ffd23f', { roughness: 0.35 }), 0, 0, 0, inner);
    for (var a = 0; a < 4; a++) { var an = a * Math.PI / 2 + Math.PI / 4; mesh(CylG(0.2, 0.2, 0.015, 20), mat('#cfd4dc'), Math.cos(an) * 0.4, 0.09, Math.sin(an) * 0.4, inner); }
    rbox(0.26, 0.26, 0.26, 0.04, mat('#c9a06b', { roughness: 0.9 }), 0, -0.32, 0, inner);
  } else if (t === 'energy') {
    var et = cachedTex('energy', function () { return canvasTex(256, 128, function (c, W, H) { c.fillStyle = '#111'; c.fillRect(0, 0, W, H); c.strokeStyle = '#7CFF4F'; c.lineWidth = 10; c.beginPath(); c.moveTo(20, 100); c.lineTo(80, 30); c.lineTo(120, 90); c.lineTo(180, 20); c.lineTo(240, 100); c.stroke(); c.fillStyle = '#7CFF4F'; c.font = '800 26px Unbounded, sans-serif'; c.textAlign = 'center'; c.fillText('ЭНЕРГИЯ', W / 2, 70); }); });
    var chm = mat('#c9ced6', { metalness: 0.9, roughness: 0.2 });
    mesh(CylG(0.18, 0.18, 0.52, 24), [mat('#ffffff', { map: et, metalness: 0.5, roughness: 0.3 }), chm, chm], 0, 0, 0, inner);
    mesh(TorG(0.15, 0.03), chm, 0, 0.27, 0, inner).rotation.x = Math.PI / 2;
  } else if (t === 'sneakers') {
    for (var s = -1; s <= 1; s += 2) { var sg = grp(inner, s * 0.17, 0, 0); rbox(0.24, 0.17, 0.5, 0.08, mat('#3bd1ff', { roughness: 0.4 }), 0, 0, 0, sg); rbox(0.26, 0.07, 0.52, 0.03, mat('#ffffff'), 0, -0.1, 0, sg); rbox(0.22, 0.18, 0.2, 0.08, mat('#3bd1ff'), 0, 0.14, 0.13, sg); }
  } else if (t === 'pyshka') {
    mesh(TorG(0.24, 0.12), mat('#d9a066', { roughness: 0.8 }), 0, 0, 0, inner);
    for (var p = 0; p < 16; p++) { var an2 = p / 16 * Math.PI * 2; mesh(SphG(0.028, 6, 4), mat('#ffffff'), Math.cos(an2) * 0.24, Math.sin(an2) * 0.24, -0.11, inner); }
  } else if (t === 'keys') {
    var mc = buildCar(false); mc.scale.setScalar(0.2); mc.rotation.y = Math.PI * 0.8; mc.position.y = -0.22; inner.add(mc);
    var key = grp(inner, 0.3, 0.25, 0);
    var gm = mat('#ffd23f', { metalness: 0.9, roughness: 0.2 });
    mesh(TorG(0.09, 0.03), gm, 0, 0, 0, key); rbox(0.05, 0.3, 0.03, 0.01, gm, 0, -0.22, 0, key); rbox(0.08, 0.03, 0.03, 0.01, gm, 0.04, -0.33, 0, key);
  }
  return shadowsOn(g);
}

/* ================= ПУЛ ОБЪЕКТОВ (без подгрузок во время игры) ================= */
var POOL = {};
function indexRefs(m) { m.refs = {}; m.traverse(function (o) { if (o.name) (m.refs[o.name] = m.refs[o.name] || []).push(o); }); }
function getMesh(key) {
  var p = POOL[key] || (POOL[key] = { tpl: null, free: [] });
  var m;
  if (p.free.length) { m = p.free.pop(); m.visible = true; }
  else { if (!p.tpl) p.tpl = BUILDERS[key](); m = p.tpl.clone(true); m.userData.key = key; indexRefs(m); scene.add(m); }
  m.rotation.set(0, 0, 0); m.scale.set(1, 1, 1);
  return m;
}
function freeMesh(m) { if (!m) return; m.visible = false; POOL[m.userData.key].free.push(m); }
function prewarm() {
  var made = [];
  for (var k in BUILDERS) { var n = k.indexOf('coin') === 0 ? 30 : (k.indexOf('belaz') === 0 ? 6 : (k === 'bigarch' ? 1 : 4)); for (var i = 0; i < n; i++) { var m = getMesh(k); m.position.set((i % 5 - 2) * 3, 0, -20 - i); made.push(m); } }
  return made;
}

/* ================= ГОРОД (все кварталы собираются заранее) ================= */
var FACADES = ['#e8c26a', '#d9a6a0', '#a9c2d4', '#c9d6b0', '#e6d3b3', '#b9a7c9', '#e0b48a', '#9fb8a8'];
var FAC_RACE = null, ROOF_M = [], FAC_SPB = null, ROOF_SPB = null; // SPB: дома Петербурга кусками, цвет - в вершинах
function facCol(a, b) { return SPB_COLS[Math.floor(rwHash(a * 3 + 1, b * 7 + 2) * SPB_COLS.length)]; }
var SIGNS = [['ПЫШКИ', '#ff4f8b'], ['ШАВЕРМА', '#ffd23f'], ['24 ЧАСА', '#3bd1ff'], ['ПРОДУКТЫ', '#7CFF4F'], ['КОФЕ', '#ff9a3c'], ['АПТЕКА', '#38f28b'], ['ПАКЕТЫ', '#ffd23f'], ['ЧЕБУРЕЧНАЯ', '#ff6a3d']];
var FMAT = [], SIGNM = [];
var FAC_PLACE = null; // 1x1 штукатурка до загрузки атласа фасадов
function makeFacadeMat(col, seed) {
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
function facadeGeo(w, h, d) {
  // этап 2.4: UV в пролётах (~3,3 м) и этажах (~3,6 м), целое число на грань - окна не режутся на углах
  var geo = new THREE.BoxGeometry(w, h, d), uv = geo.attributes.uv;
  var dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (var f = 0; f < 6; f++) for (var v = 0; v < 4; v++) { var i = f * 4 + v; uv.setXY(i, uv.getX(i) * Math.max(1, Math.round(dims[f][0] / 3.3)), uv.getY(i) * Math.max(1, Math.round(dims[f][1] / 3.6))); }
  return geo;
}
var CITY = { slots: [], variants: [] };
function buildVariant(vi) {
  var g = new THREE.Group(); g.visible = false; scene.add(g);
  for (var s = -1; s <= 1; s += 2) {
    var parts = hash(vi, s + 11) > 0.55 ? 2 : 1, plen = SEG / parts;
    for (var p = 0; p < parts; p++) {
      var seed = vi * 7 + p * 3 + (s + 1);
      var h = 6.2 + Math.floor(hash(seed, 1) * 5) * 1.5, fv = Math.floor(hash(seed, 2) * 8), zc = -(p + 0.5) * plen;
      var roof = mat('#4a4458', { roughness: 0.9 });
      var b = new THREE.Mesh(facadeGeo(6, h, plen - 0.2), [FMAT[fv], FMAT[fv], roof, roof, FMAT[fv], FMAT[fv]]);
      b.position.set(s * (WALK + 3), h / 2, zc); b.receiveShadow = true; g.add(b);
      var trim = mat('#f4e8c8', { roughness: 0.7 });
      rbox(0.5, 0.45, plen - 0.1, 0.12, trim, s * (WALK + 0.15), h - 0.3, zc, g).castShadow = false;
      rbox(0.35, 0.25, plen - 0.1, 0.08, trim, s * (WALK + 0.1), 2.3, zc, g).castShadow = false;
      rbox(6.4, 0.4, plen + 0.05, 0.12, mat('#3d3a4c', { roughness: 0.8 }), s * (WALK + 3), h + 0.2, zc, g).castShadow = false;
      if (hash(seed, 3) > 0.5) mesh(CylG(0.25, 0.25, 1.2, 12), mat('#7a5c50'), s * (WALK + 2.5), h + 0.9, zc + 0.6, g);
      if (hash(seed, 4) > 0.45) {
        for (var f = 1; f < Math.floor(h / 1.6) - 1; f += 2) {
          var by = 2.9 + f * 1.6;
          rbox(0.7, 0.12, 1.4, 0.04, trim, s * (WALK - 0.3), by, zc, g);
          for (var r = 0; r < 5; r++) mesh(CylG(0.025, 0.025, 0.55, 6), mat('#2b2d42', { metalness: 0.6 }), s * (WALK - 0.6), by + 0.3, zc - 0.6 + r * 0.3, g);
          rbox(0.06, 0.06, 1.4, 0.03, mat('#2b2d42', { metalness: 0.6 }), s * (WALK - 0.6), by + 0.58, zc, g);
        }
      }
      if (hash(seed, 5) > 0.35) {
        var si = Math.floor(hash(seed, 6) * SIGNS.length);
        var aw = rbox(1.0, 0.1, plen * 0.6, 0.05, mat(['#e63946', '#2a9d8f', '#3d5a80', '#f4a261'][Math.floor(hash(seed, 7) * 4)], { roughness: 0.8 }), s * (WALK - 0.45), 2.7, zc, g);
        aw.rotation.z = s * 0.4;
        rbox(0.08, 1.5, plen * 0.5, 0.03, mat('#2a2420', { emissive: '#ffb35c', emissiveIntensity: 0.55, roughness: 0.15, metalness: 0.4 }), s * (WALK - 0.02), 1.15, zc, g).castShadow = false;
        var sg = new THREE.Mesh(new THREE.PlaneGeometry(plen * 0.55, 0.5), SIGNM[si]); sg.position.set(s * (WALK - 0.06), 3.25, zc); sg.rotation.y = -s * Math.PI / 2; g.add(sg);
        var sgl = glow(SIGNS[si][1], 2.2, g, 0.35); sgl.position.set(s * (WALK - 0.5), 3.25, zc);
      } else {
        rbox(0.1, 2.0, 1.1, 0.05, mat('#5a3b2c', { roughness: 0.6 }), s * (WALK - 0.03), 1.0, zc, g);
        rbox(0.12, 0.3, 1.4, 0.05, trim, s * (WALK - 0.05), 2.15, zc, g);
      }
    }
    // фонарь
    var lx = s * (ROAD + 0.6), lz = -SEG / 2;
    var pm = mat('#1f2228', { metalness: 0.6, roughness: 0.4 });
    mesh(CylG(0.09, 0.13, 0.4, 14), pm, lx, 0.2, lz, g);
    mesh(CylG(0.05, 0.07, 4.2, 12), pm, lx, 2.3, lz, g);
    var arm = mesh(CylG(0.035, 0.035, 0.95, 8), pm, lx - s * 0.45, 4.42, lz, g); arm.rotation.z = Math.PI / 2;
    mesh(SphG(0.06, 10, 8), pm, lx, 4.42, lz, g);
    var lampHead = mesh(SphG(0.2, 16, 10, 0, Math.PI / 2), pm, lx - s * 0.9, 4.42, lz, g); lampHead.rotation.x = Math.PI;
    mesh(SphG(0.12, 12, 8), emis('#fff1c4', 3), lx - s * 0.9, 4.32, lz, g).castShadow = false;
    var gl = glow('#ffd27a', 1.4, g, 0.32); gl.position.set(lx - s * 0.9, 4.25, lz);
    // дерево или скамейка
    var dec = hash(vi, s + 20);
    if (dec > 0.62) {
      var tz = -SEG * 0.15, tx = s * (WALK - 1.0);
      mesh(CylG(0.45, 0.45, 0.35, 16), mat('#6c757d'), tx, 0.3, tz, g);
      // этап 9: молодое дерево в кадке - тот же генератор с ветками, что в городе (world/trees.js), уменьшенное
      menuTreeParts().forEach(function (pt) { var o = mesh(pt[0], pt[1], tx, 0.42, tz, g); o.scale.setScalar(0.52); o.rotation.y = hash(vi, s + 21) * 6.28; });
    } else if (dec > 0.4) {
      var bz = -SEG * 0.8, bx = s * (WALK - 0.8), wood = mat('#8b5a2b', { roughness: 0.8 });
      for (var sl = 0; sl < 3; sl++) rbox(0.12, 0.06, 1.5, 0.02, wood, bx + s * (sl * 0.14 - 0.14), 0.55, bz, g);
      rbox(0.06, 0.4, 1.5, 0.02, wood, bx + s * 0.22, 0.85, bz, g);
      rbox(0.4, 0.5, 0.06, 0.02, pm, bx, 0.28, bz - 0.65, g); rbox(0.4, 0.5, 0.06, 0.02, pm, bx, 0.28, bz + 0.65, g);
    }
  }
  return g;
}
function buildCity() {
  for (var v = 0; v < 8; v++) FMAT.push(makeFacadeMat(FACADES[v], v + 1));
  for (var si = 0; si < SIGNS.length; si++) {
    var st = textTex([SIGNS[si][0]], 'rgba(10,10,20,0.85)', SIGNS[si][1], 512, 96, 54);
    var sm = new THREE.MeshBasicMaterial({ map: st, toneMapped: false }); sm.userData.cached = true; SIGNM.push(sm);
  }
  buildSky();
  var sky = canvasTex(2048, 512, function (c, W, H) {
    c.fillStyle = '#3a3157';
    for (var i = 0; i < 60; i++) { var bw = 40 + hash(i, 1) * 60, bh = 40 + hash(i, 2) * 120, bx = i * 36; c.fillRect(bx, H - bh, bw, bh); }
    var dx = 700; c.fillRect(dx - 90, H - 200, 180, 200); c.fillRect(dx - 55, H - 270, 110, 80); c.beginPath(); c.arc(dx, H - 270, 60, Math.PI, 0); c.fill(); c.fillRect(dx - 8, H - 380, 16, 60);
    var sx = 1300; c.fillRect(sx - 30, H - 190, 60, 190); c.beginPath(); c.moveTo(sx - 22, H - 190); c.lineTo(sx, H - 500); c.lineTo(sx + 22, H - 190); c.fill();
    c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(sx, H - 500, 6, 0, 7); c.fill();
  });
  var skyl = new THREE.Mesh(new THREE.PlaneGeometry(420, 105), new THREE.MeshBasicMaterial({ map: sky, transparent: true, fog: false, depthWrite: false })); skyl.renderOrder = -5;
  skyl.position.set(0, 26, -230); scene.add(skyl); CITY.skyline = skyl;
  var moonG = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: '#ffd98a', transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); moonG.scale.set(34, 34, 1); moonG.position.set(70, 72, -220); scene.add(moonG); CITY.moonG = moonG;
  var moon = new THREE.Mesh(new THREE.CircleGeometry(7, 40), new THREE.MeshBasicMaterial({ color: '#ffe2a0', fog: false })); moon.renderOrder = -6; moon.position.set(70, 72, -219); scene.add(moon); CITY.moon = moon;
  var cloudT = canvasTex(256, 128, function (c, W, H) { for (var i = 0; i < 14; i++) { var x = 30 + Math.random() * 196, y = 40 + Math.random() * 50, r = 20 + Math.random() * 30; var g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(255,255,255,0.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H); } });
  CITY.clouds = [];
  for (var cl = 0; cl < 7; cl++) { var cs = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudT, color: '#c9a3c4', transparent: true, opacity: 0.45, fog: false, depthWrite: false })); cs.scale.set(rnd(50, 90), rnd(18, 30), 1); cs.position.set(rnd(-150, 150), rnd(50, 90), -210); scene.add(cs); CITY.clouds.push(cs); }
  var roadTex = canvasTex(256, 512, function (c, W, H) {
    c.fillStyle = '#34373e'; c.fillRect(0, 0, W, H);
    for (var i = 0; i < 2200; i++) { c.fillStyle = 'rgba(255,255,255,' + (Math.random() * 0.05) + ')'; c.fillRect(Math.random() * W, Math.random() * H, 2, 2); }
    c.fillStyle = 'rgba(240,240,240,0.85)';
    var l1 = W * (ROAD - LANE / 2) / (2 * ROAD), l2 = W * (ROAD + LANE / 2) / (2 * ROAD);
    c.fillRect(l1 - 3, 0, 6, H * 0.45); c.fillRect(l2 - 3, 0, 6, H * 0.45);
    c.fillStyle = 'rgba(200,205,215,0.9)'; c.fillRect(0, 0, 6, H); c.fillRect(W - 6, 0, 6, H);
  });
  roadTex.wrapT = THREE.RepeatWrapping; roadTex.repeat.set(1, 30);
  var road = new THREE.Mesh(new THREE.PlaneGeometry(ROAD * 2, 240), new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.45, metalness: 0.2 }));
  road.rotation.x = -Math.PI / 2; road.position.z = -110; road.receiveShadow = true; scene.add(road); CITY.road = roadTex;
  var walkTex = canvasTex(256, 256, function (c, W, H) { c.fillStyle = '#8a8f98'; c.fillRect(0, 0, W, H); for (var i = 0; i < 16; i++) { c.fillStyle = 'rgba(0,0,0,' + (Math.random() * 0.06) + ')'; c.fillRect((i % 4) * 64, Math.floor(i / 4) * 64, 64, 64); } c.strokeStyle = 'rgba(0,0,0,0.22)'; c.lineWidth = 3; for (i = 0; i <= 4; i++) { c.beginPath(); c.moveTo(0, i * 64); c.lineTo(W, i * 64); c.stroke(); c.beginPath(); c.moveTo(i * 64, 0); c.lineTo(i * 64, H); c.stroke(); } });
  walkTex.wrapS = walkTex.wrapT = THREE.RepeatWrapping; walkTex.repeat.set(2, 60);
  for (var s = -1; s <= 1; s += 2) {
    var wk = new THREE.Mesh(new THREE.PlaneGeometry(WALK - ROAD + 4, 240), new THREE.MeshStandardMaterial({ map: walkTex, roughness: 0.8 }));
    wk.rotation.x = -Math.PI / 2; wk.position.set(s * (ROAD + (WALK - ROAD + 4) / 2), 0.14, -110); wk.receiveShadow = true; scene.add(wk);
    var curb = rbox(0.28, 0.28, 240, 0.08, mat('#c9ccd2', { roughness: 0.6 }), s * (ROAD + 0.12), 0.06, -110, scene); curb.castShadow = false;
  }
  CITY.walk = walkTex;
  for (var vi = 0; vi < NVAR; vi++) CITY.variants.push(buildVariant(vi));
  for (var i = 0; i < NSEG; i++) CITY.slots.push(-999);
  var N = 800, pos = new Float32Array(N * 6);
  for (var r = 0; r < N; r++) { var x = rnd(-30, 30), y = rnd(0, 30), z = rnd(-80, 8); pos.set([x, y, z, x - 0.05, y - 0.7, z + 0.1], r * 6); }
  var rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  CITY.rain = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: '#c8d7eb', transparent: true, opacity: 0.35 }));
  CITY.rain.frustumCulled = false; scene.add(CITY.rain);
}
var CITY_SHOWN = {};
function updateCity(dist, dt) {
  var base = Math.floor(dist / SEG) - 2, want = {};
  for (var k = 0; k < NSEG; k++) {
    var i = base + k, v = ((i % NVAR) + NVAR) % NVAR;
    var g = CITY.variants[v]; g.visible = true; g.position.z = -(i * SEG - dist); want[v] = 1;
  }
  for (var vv in CITY_SHOWN) if (!want[vv]) CITY.variants[vv].visible = false;
  CITY_SHOWN = want;
  CITY.road.offset.y = dist / 8; CITY.walk.offset.y = dist / 4;
  for (var c = 0; c < CITY.clouds.length; c++) { var cl = CITY.clouds[c]; cl.position.x += (dt || 0) * 1.5; if (cl.position.x > 180) cl.position.x = -180; }
}

/* ================= ЧАСТИЦЫ ================= */
function makePoints(n, size, op, additive) {
  var geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  var pm = new THREE.PointsMaterial({ size: size, map: GLOW, vertexColors: true, transparent: true, opacity: op, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending });
  var p = new THREE.Points(geo, pm); p.frustumCulled = false; scene.add(p);
  return { pts: p, n: n, list: [] };
}
var FX = {};
function initFx() { FX.spark = makePoints(800, 0.32, 1, true); FX.smoke = makePoints(300, 1.4, 0.35, false); FX.dust = makePoints(500, 0.22, 0.8, false); }
function emit(sys, x, y, z, col, n, spd, life, up, grow) {
  var S = FX[sys], c = new THREE.Color(col);
  for (var i = 0; i < n; i++) {
    if (S.list.length >= S.n) S.list.shift();
    var a = rnd(0, 6.283), b = rnd(-1, 1);
    S.list.push({ x: x, y: y, z: z, vx: Math.cos(a) * spd * rnd(0.3, 1), vy: (up || 0) + Math.abs(b) * spd * 0.8, vz: Math.sin(a) * spd * rnd(0.3, 1), t: life * rnd(0.6, 1), max: life, c: c, g: grow ? 0 : 1 });
  }
}
function updateFx(dt, sp) {
  for (var k in FX) {
    var S = FX[k], pos = S.pts.geometry.attributes.position.array, col = S.pts.geometry.attributes.color.array;
    S.list = S.list.filter(function (p) { return p.t > 0; });
    for (var i = 0; i < S.n; i++) {
      var p = S.list[i];
      if (p) {
        p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += (p.vz + sp) * dt; p.vy -= 12 * dt * p.g;
        if (k === 'smoke') { p.vy += 13 * dt; p.vx *= 0.98; }
        if (p.y < 0.02 && p.g) { p.y = 0.02; p.vy *= -0.3; }
        var f = clamp(p.t / p.max, 0, 1);
        pos[i * 3] = p.x; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = p.z;
        if (k === 'smoke') { col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = 0.55 * f; }
        else { col[i * 3] = p.c.r * f; col[i * 3 + 1] = p.c.g * f; col[i * 3 + 2] = p.c.b * f; }
      } else pos[i * 3 + 1] = -100;
    }
    S.pts.geometry.attributes.position.needsUpdate = true; S.pts.geometry.attributes.color.needsUpdate = true;
  }
}

var NETPOOL = [];
function buildNetMesh() {
  var g = new THREE.Group();
  var rim = mesh(TorG(0.75, 0.05), toon('#c9ced6'), 0, 0, 0, g);
  var nm = new THREE.MeshBasicMaterial({ color: '#e8e4ff', wireframe: true, transparent: true, opacity: 0.8 });
  var web = new THREE.Mesh(new THREE.CircleGeometry(0.72, 10, 0, Math.PI * 2), nm); g.add(web);
  for (var i = 0; i < 6; i++) { var a = i / 6 * Math.PI * 2; mesh(SphG(0.07, 8, 6), toon('#555'), Math.cos(a) * 0.75, Math.sin(a) * 0.75, 0, g); }
  glow('#c8b6ff', 2.2, g, 0.5);
  scene.add(g); return g;
}
function toon(color, o) {
  o = Object.assign({}, o || {});
  var key = 'm' + color + JSON.stringify(o);
  if (!MATS[key]) { MATS[key] = litMat(Object.assign({ color: color }, o)); MATS[key].userData.cached = true; }
  return MATS[key];
}
/* освещаемый материал: PBR (шероховатость по умолчанию матовая) или Ламберт на «Низко» */
function litMat(p) {
  p = Object.assign({}, p); delete p.gradientMap;
  if (PBR) { if (p.roughness === undefined) p.roughness = 0.82; if (p.metalness === undefined) p.metalness = 0; return new THREE.MeshStandardMaterial(p); }
  delete p.roughness; delete p.metalness; return new THREE.MeshLambertMaterial(p);
}
/* краска машин: глянец, на Высоко/Ультра - лак (clearcoat) */
function paintMat(color) { var m = mat(color, { roughness: 0.3, metalness: 0.35 }); m.userData.paint = true; return m; }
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
function addOutline(root, th) {
  if (!QL.Q.p.outline) return root; // этап 2: контуров нет ни на одном пресете
  var list = [];
  root.traverse(function (o) { if (o.isMesh && !o.userData.noOutline && !o.userData.skipOutline && !(o.material && !Array.isArray(o.material) && o.material.transparent) && !(o.material && o.material.isMeshBasicMaterial)) list.push(o); });
  list.forEach(function (o) { var ol = new THREE.Mesh(o.geometry, outlineMat(th)); ol.castShadow = false; ol.receiveShadow = false; ol.userData.noOutline = true; ol.userData.isOutline = true; ol.visible = QL.Q.p.outline; ol.name = ''; o.add(ol); });
  return root;
}

/* ================= ГЕГИЧ (стиль Subway Surfers, только лучше) ================= */
/* 9.2: «пустые кости» для старого кода раннера, который крутил части самодельного Гегича (руки, веки, рот...):
   любое поле - невидимый Object3D (или список из двух), поэтому старая анимация раннера ничего не ломает и ничего не рисует */
function rigDummy() {
  var o = new THREE.Object3D();
  return new Proxy(o, { get: function (t, k) {
    if (k in t) return t[k];
    if (typeof k === 'symbol') return undefined;
    if (k === 'length') return 2;
    if (k === 'forEach') return function (f) { f(t._0 || (t._0 = rigDummy()), 0); f(t._1 || (t._1 = rigDummy()), 1); };
    var key = '_' + k; return t[key] || (t[key] = rigDummy());
  } });
}
function buildGegich() {
  // 9.2: Гегич меню-раннера - настоящая модель (место под неё; в меню его подменяет MENU_HERO)
  var R = { root: new THREE.Group() };
  R.flip = grp(R.root, 0, 1.0, 0); R.model = grp(R.flip, 0, -1.0, 0);
  R.model.add(personSlot('gegich'));
  return new Proxy(R, { get: function (t, k) { if (k in t || typeof k === 'symbol') return t[k]; return t[k] = rigDummy(); } });
}
function buildGuard() {
  var w = new THREE.Group(); w.add(personSlot('cop')); indexRefs(w); // 9.2: охранник - модель ДПС/ППС
  return w;
}

/* ================= НЕБО И СМЕНА ВРЕМЕНИ СУТОК ================= */
var SKY = null;
var TOD = [
  { name: 'ДЕНЬ', top: '#2f6fd0', mid: '#8ec5ff', bot: '#dbe6f2', fog: '#c9d8e8', hs: '#dfe8ff', hg: '#6a5e58', hi: 0.5, sun: '#fff1dc', si: 1.35, win: 0.05, lamp: 0.0, rain: 0, exp: 0.82, cloud: '#ffffff', sunPos: [60, 110, -200], body: '#fff6d8' },
  { name: 'ЗАКАТ', top: '#2a2b5e', mid: '#e0735a', bot: '#ffb07a', fog: '#d9997f', hs: '#ffd2b0', hg: '#6a4a48', hi: 0.5, sun: '#ff9a5a', si: 1.3, win: 0.45, lamp: 0.45, rain: 0, exp: 0.95, cloud: '#ffb48f', sunPos: [-80, 22, -210], body: '#ffb36b' },
  { name: 'НОЧЬ', top: '#0d1029', mid: '#35305e', bot: '#8a6a86', fog: '#8a6a86', hs: '#a9b4ff', hg: '#5a4048', hi: 0.45, sun: '#ffd0a0', si: 0.95, win: 0.95, lamp: 1.0, rain: 1, exp: 0.95, cloud: '#7d6a9a', sunPos: [70, 72, -220], body: '#ffe2a0' },
  { name: 'БЕЛЫЕ НОЧИ', top: '#4a5a9a', mid: '#c9a7d8', bot: '#f2d4e0', fog: '#e2c6d6', hs: '#e6e2ff', hg: '#7a6a78', hi: 0.5, sun: '#ffe0f0', si: 1.15, win: 0.35, lamp: 0.35, rain: 0, exp: 0.92, cloud: '#f5d9ea', sunPos: [90, 30, -210], body: '#ffe7f0' }
];
function buildSky() {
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
function applyTOD(phase) {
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
/* ================= СМЕРТИ: у каждого препятствия своя анимация ================= */
var PROPS = {};
function textSprite(text, color, w) {
  var m = new THREE.SpriteMaterial({ map: canvasTex(512, 160, function (c, W, H) {
    c.font = '800 92px Unbounded, Inter, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.lineWidth = 18; c.strokeStyle = '#17131f'; c.lineJoin = 'round'; c.strokeText(text, W / 2, H / 2); c.fillStyle = color; c.fillText(text, W / 2, H / 2);
  }), transparent: true, depthTest: false });
  var s = new THREE.Sprite(m); s.scale.set(w || 3.2, (w || 3.2) * 160 / 512, 1); s.renderOrder = 20; s.visible = false; scene.add(s); return s;
}
function buildProps() {
  // гигантский пакет кассирши
  var bag = new THREE.Group();
  var bm = litMat({ color: '#f3f6fa', transparent: true, opacity: 0.6, roughness: 0.4, side: THREE.DoubleSide, depthWrite: false });
  mesh(RBox(2.0, 2.9, 1.5, 0.6), bm, 0, 1.45, 0, bag).castShadow = false;
  for (var s = -1; s <= 1; s += 2) { var h = mesh(TorG(0.32, 0.07, Math.PI), toon('#f3f6fa'), s * 0.45, 2.85, 0, bag); }
  PROPS.knot = mesh(SphG(0.22), toon('#f3f6fa'), 0, 2.95, 0, bag);
  var lbl = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.38), new THREE.MeshBasicMaterial({ map: textTex(['ПАКЕТ'], null, '#ffb000', 256, 72, 52), transparent: true, depthWrite: false }));
  lbl.position.set(0, 1.7, 0.77); bag.add(lbl);
  bag.visible = false; scene.add(bag); PROPS.bag = bag;
  // ледяная глыба
  var ice = new THREE.Group();
  var im = litMat({ color: '#bfe9ff', transparent: true, opacity: 0.55, roughness: 0.1, emissive: '#5fb8ff', emissiveIntensity: 0.25, depthWrite: false });
  mesh(RBox(1.7, 2.9, 1.4, 0.22), im, 0, 1.45, 0, ice).castShadow = false;
  for (var k = 0; k < 3; k++) { var sh = rbox(0.06, 1.2 - k * 0.3, 0.02, 0.02, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.6 }), -0.5 + k * 0.18, 1.8, 0.72, ice); sh.rotation.z = 0.3; sh.castShadow = false; }
  ice.visible = false; scene.add(ice); PROPS.ice = ice;
  // звёздочки над головой
  function stars() { var g = new THREE.Group(); for (var i = 0; i < 5; i++) { var st = mesh(new THREE.OctahedronGeometry(0.11, 0), emis('#ffd23f', 1.6), 0, 0, 0, g); st.castShadow = false; } g.visible = false; scene.add(g); return g; }
  PROPS.stars = stars(); PROPS.stars2 = stars();
  // коробка курьера
  var box = new THREE.Group(); rbox(0.66, 0.6, 0.5, 0.1, toon('#2a9d8f'), 0, 0, 0, box); rbox(0.68, 0.08, 0.52, 0.03, toon('#ffd23f'), 0, 0, 0, box);
  addOutline(box, 0.02); box.visible = false; scene.add(box); PROPS.box = box;
  PROPS.txt = {
    belaz: textSprite('ХРЯСЬ!', '#ffd23f', 4), babka: textSprite('ХРУСЬ!', '#ff5a5f'), samokat: textSprite('БДЫЩ!', '#7CFF4F'),
    courier: textSprite('ДЗЫНЬ!', '#7bdff2'), kassa: textSprite('ШУРШ!', '#ffffff'), icicle: textSprite('ДЗЗЗ!', '#bfe9ff'),
    barrier: textSprite('БАМС!', '#ff8c42'), arch: textSprite('БУМ!', '#ffd23f'), guard: textSprite('ПОПАЛСЯ!', '#ff5a5f', 4)
  };
}
var DEATH_TITLE = {
  belaz: 'В ЛЕПЁШКУ ОБ БЕЛАЗ', babka: 'БАБУШКА В ГИПСЕ, ГЕГИЧ НА АСФАЛЬТЕ', samokat: 'ДТП НА ТРОТУАРЕ', courier: 'ЗАКАЗ ДОСТАВЛЕН. НА ГОЛОВУ',
  kassa: 'ГЕГИЧ УПАКОВАН', icicle: 'ЗАМОРОЖЕН', barrier: 'ЛИЦОМ В АСФАЛЬТ', arch: 'ГОЛОВОЙ ОБ РЕМОНТ', guard: 'ПОЙМАН ОХРАНОЙ'
};
function easeOut(x) { x = clamp(x, 0, 1); return 1 - (1 - x) * (1 - x); }
function easeIO(x) { x = clamp(x, 0, 1); return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; }

var DeathFX = {
  resetGegich: function () {
    var R = GEG;
    R.root.scale.set(1, 1, 1); R.root.rotation.set(0, 0, 0); R.flip.rotation.set(0, 0, 0); R.flip.position.set(0, 1.0, 0);
    R.model.rotation.set(0, 0, 0); R.upper.rotation.set(0, 0, 0); R.head.rotation.set(0, 0, 0);
    for (var i = 0; i < 2; i++) { R.legs[i].hip.rotation.set(0, 0, 0); R.legs[i].knee.rotation.set(0, 0, 0); R.legs[i].foot.rotation.set(0, 0, 0); R.arms[i].sh.rotation.set(0, 0, 0); R.arms[i].el.rotation.set(0, 0, 0); }
    R.lids.forEach(function (l) { l.rotation.x = -0.35; });
    R.mouth.scale.y = 1;
    for (var k in PROPS.txt) PROPS.txt[k].visible = false;
    PROPS.bag.visible = PROPS.ice.visible = PROPS.stars.visible = PROPS.stars2.visible = PROPS.box.visible = false;
  },
  pose: function (p, L) {
    var R = GEG;
    function lp(o, prop, v) { if (v !== undefined) o[prop] += (v - o[prop]) * L; }
    lp(R.pelvis.position, 'y', p.pel); lp(R.upper.rotation, 'x', p.up); lp(R.head.rotation, 'x', p.head);
    for (var i = 0; i < 2; i++) {
      if (p.legs) { lp(R.legs[i].hip.rotation, 'x', p.legs[i][0]); lp(R.legs[i].knee.rotation, 'x', p.legs[i][1]); lp(R.legs[i].hip.rotation, 'z', p.legs[i][2] || 0); }
      if (p.arms) { lp(R.arms[i].sh.rotation, 'x', p.arms[i][0]); lp(R.arms[i].sh.rotation, 'z', p.arms[i][1]); lp(R.arms[i].el.rotation, 'x', p.arms[i][2]); }
    }
  },
  starsAt: function (S, x, y, z, t) {
    S.visible = true; S.position.set(x, y, z);
    for (var i = 0; i < S.children.length; i++) { var a = t * 4 + i / S.children.length * Math.PI * 2; S.children[i].position.set(Math.cos(a) * 0.5, Math.sin(a * 2) * 0.06, Math.sin(a) * 0.5); S.children[i].rotation.y = t * 6; }
  },
  showText: function (kind, x, y, z, T) {
    var s = PROPS.txt[kind]; if (!s) return;
    s.visible = T < 1.6; s.position.set(x, y + T * 0.6, z);
    var k = T < 0.15 ? T / 0.15 * 1.3 : (T < 0.3 ? 1.3 - (T - 0.15) * 2 : 1);
    var base = kind === 'belaz' || kind === 'guard' ? 4 : 3.2; s.scale.set(base * k, base * k * 160 / 512, 1);
    s.material.opacity = clamp((1.6 - T) * 2, 0, 1);
  },
  start: function (g, kind, it) {
    this.resetGegich();
    g.deathKind = kind; g.deathIt = it; g.deathT = 0;
    g.d0 = { x: g.px, y: g.py, z: 0 };
    if (it) { it.deathAnim = true; g.di0 = { x: it.x, z: it.z, y: it.y }; }
    var t = $('deathTitle'); t.textContent = DEATH_TITLE[kind] || 'ГЕГИЧ ВСЁ'; t.classList.remove('show'); void t.offsetWidth; t.classList.add('show');
    cam.shake = kind === 'belaz' ? 1.2 : 0.7;
    if (kind === 'belaz') { Snd.crash(); Snd.honk(); } else if (kind === 'kassa') Snd.rustle(); else if (kind === 'icicle') Snd.freeze(); else Snd.crash();
    emit('spark', g.px, g.py + 1.2, 0, '#ffffff', 30, 6, 0.6, 2);
  },
  tick: function (g, dt) {
    var R = GEG, T = g.deathT, k = g.deathKind, it = g.deathIt, m = it && it.mesh, L = Math.min(1, dt * 10), t = T;
    R.root.visible = true; CAR.visible = false;
    var x0 = g.d0.x, y0 = g.d0.y;
    var head = new THREE.Vector3();
    if (k === 'belaz') {
      var fz = -it.z + 0.16;
      var sq = easeOut(T / 0.12);
      R.root.position.set(x0, Math.max(0, y0 - Math.max(0, T - 0.2) * 0.35), fz);
      if (T < 1.5) {
        R.root.scale.set(1 + 0.5 * sq, 1 + 0.15 * sq, 1 - 0.85 * sq);
        this.pose({ pel: 1.0, up: 0, head: 0, legs: [[0, 0, 0.45], [0, 0, -0.45]], arms: [[-0.2, 1.5, 0], [-0.2, -1.5, 0]] }, 1);
        R.flip.rotation.x = 0;
      } else {
        var p = easeIO((T - 1.5) / 0.5);
        R.flip.rotation.x = 1.5 * p; R.flip.position.y = 1.0 - 0.9 * p;
        R.root.position.z = fz + p * 0.4;
        R.root.scale.set(1.5, 1.15, 0.15 + 0.1 * p);
      }
      R.mouth.scale.y = 4; R.lids.forEach(function (l) { l.rotation.x = 0.4; });
      if (m) m.position.set(it.x, Math.sin(T * 60) * 0.03 * Math.max(0, 1 - T * 2), -it.z);
      this.showText('belaz', x0, y0 + 3.6, fz + 0.5, T);
    } else if (k === 'babka' || k === 'barrier' || k === 'guard') {
      var tp = clamp(T / 0.9, 0, 1), arc = Math.sin(Math.PI * tp) * (k === 'guard' ? 0.4 : 1.3);
      var dz = -easeOut(tp) * 3.2 - (T > 0.9 ? (T - 0.9) * 0.6 * Math.max(0, 1.6 - T) : 0);
      R.root.position.set(x0, y0 + arc, dz);
      var ang = k === 'guard' ? -1.45 * easeIO(tp) : -(Math.PI * 2 + 1.45) * easeIO(tp);
      R.flip.rotation.x = ang; R.flip.position.y = 1.0 - 0.72 * easeIO(clamp((T - 0.55) / 0.4, 0, 1));
      this.pose(T < 0.9 ? { pel: 1, up: 0.5, legs: [[1.2, -1.8], [1.0, -1.8]], arms: [[-2.6, 0.6, 0.6], [-2.6, -0.6, 0.6]], head: 0.3 } : { pel: 1, up: 0, legs: [[0.1, -0.2], [-0.1, -0.6]], arms: [[-2.9, 0.7, 0.1], [-2.9, -0.7, 0.1]], head: -0.3 }, L);
      if (T > 0.9 && T < 1.4 && Math.random() < 0.4) emit('dust', x0, 0.1, dz, '#c8d4e6', 3, 2, 0.5, 1);
      if (k === 'babka' && m) {
        var Rb = m.refs, f = easeOut(T / 0.6);
        m.position.set(it.x, 0, -it.z);
        Rb.bob[0].rotation.x = -1.4 * f; Rb.bob[0].position.y = 0.22 * f; Rb.bob[0].position.z = -0.1 * f;
        if (Rb.legL) { Rb.legL[0].rotation.x = 1.6 * f; Rb.legL[0].rotation.z = 0.9 * f; Rb.legR[0].rotation.x = 0.4 * f; }
        if (Rb.armL) { Rb.armL[0].rotation.x = -2.6 * f; Rb.armR[0].rotation.x = -2.2 * f; }
        Rb.cart[0].position.set(0.4 + T * 0.6, Math.max(0, Math.sin(Math.min(T, 1) * Math.PI) * 0.8), 0.3 + T * 1.6); Rb.cart[0].rotation.x = T * 5;
        if (T > 0.5) { Rb.bob[0].getWorldPosition(head); this.starsAt(PROPS.stars2, head.x - 0.2, 0.75, head.z - 0.9, T); }
        this.showText('babka', it.x, 2.6, -it.z, T);
        if (T > 0.35 && T < 2.2) { g.bubble = { text: 'Ой, нога-а-а!', t: 1 }; g.bubbleAnchor = [it.x - 0.3, 1.4, -it.z - 0.8]; }
      }
      if (k === 'barrier' && m) { m.position.set(it.x + T * 0.5, Math.max(0, Math.sin(Math.min(T * 1.5, 1) * Math.PI) * 1.2), -it.z - T * 2.5); m.rotation.x = -T * 6 * Math.max(0, 1 - T * 0.5); m.rotation.z = T * 1.5; this.showText('barrier', x0, 2.4, dz + 1, T); }
      if (k === 'guard') {
        var gp = clamp(T / 0.7, 0, 1);
        GUARD.visible = true; GUARD.position.set(x0 + 0.15, Math.sin(Math.PI * gp) * 1.4 + 0.5 * easeIO(gp), 2.4 - gp * 2.6 + dz * 0.95);
        GUARD.rotation.x = -1.3 * easeIO(gp); GUARD.children[0].position.y = 0;
        var Rg = GUARD.refs; Rg.armL[0].rotation.x = -2.8; Rg.armR[0].rotation.x = -2.8; Rg.legL[0].rotation.x = 0.4; Rg.legR[0].rotation.x = -0.3;
        this.showText('guard', x0, 2.8, dz, T);
      }
      if (T > 1.0) { R.head.getWorldPosition(head); this.starsAt(PROPS.stars, head.x, head.y + 0.35, head.z, T); }
    } else if (k === 'samokat') {
      var sp2 = clamp(T / 1.15, 0, 1);
      R.root.position.set(x0 + sp2 * 0.8, y0 + Math.sin(Math.PI * sp2) * 3.2, easeOut(sp2) * 4.5);
      R.flip.rotation.y = sp2 * Math.PI * 4; R.flip.rotation.x = sp2 * (Math.PI * 2 + 1.45); R.flip.position.y = 1.0 - 0.72 * easeIO(clamp((T - 0.9) / 0.3, 0, 1));
      this.pose(T < 1.15 ? { pel: 1, up: 0, legs: [[0.6, -0.4, 0.4], [-0.3, -0.2, -0.4]], arms: [[-2.8, 1.2, 0.2], [-2.8, -1.2, 0.2]], head: -0.4 } : { pel: 1, up: 0, legs: [[0.2, 0], [0.4, -0.3]], arms: [[-0.4, 1.3, 0.3], [-0.3, -1.3, 0.3]], head: 0.2 }, L);
      if (m) { var mf2 = easeOut(T / 0.9); m.position.set(it.x - mf2 * 1.8, Math.sin(Math.min(T, 0.9) / 0.9 * Math.PI) * 1.5, -it.z + mf2 * 1.5); m.rotation.z = mf2 * 1.6; m.rotation.y = mf2 * 2.5; if (m.refs.rider) m.refs.rider[0].rotation.z = mf2 * 1.3; }
      this.showText('samokat', x0, 3.4, 1.5, T);
      if (T > 1.2) { R.head.getWorldPosition(head); this.starsAt(PROPS.stars, head.x, head.y + 0.4, head.z, T); }
    } else if (k === 'courier') {
      R.root.position.set(x0, Math.max(0, y0 - T * 4), 0.4 * easeOut(T / 0.4));
      R.flip.rotation.x = 0.25 * easeOut(T / 0.3); R.flip.position.y = 1.0 - 0.42 * easeOut(T / 0.3);
      this.pose({ pel: 0.55, up: 0.2, legs: [[1.45, -0.2], [1.35, -0.4]], arms: [[0.6, 1.0, 0.4], [0.6, -1.0, 0.4]], head: 0.15 }, L);
      if (m) { var cf = easeOut(T / 0.7); m.position.set(it.x + cf * 1.2, Math.sin(Math.min(T, 0.7) / 0.7 * Math.PI) * 1.0, -it.z - cf * 1.5); m.rotation.z = -cf * 1.55; if (m.refs.rider) m.refs.rider[0].rotation.x = -cf * 0.6; }
      var bp = clamp((T - 0.05) / 0.6, 0, 1);
      R.head.getWorldPosition(head);
      PROPS.box.visible = true;
      var sx = it.x, sz = -it.z;
      PROPS.box.position.set(sx + (head.x - sx) * bp, 1.5 + Math.sin(Math.PI * bp) * 2.5 + (head.y + 0.72 - 1.5) * bp, sz + (head.z - sz) * bp); PROPS.box.scale.setScalar(1.15);
      PROPS.box.rotation.set(bp * 6, bp * 3, 0);
      if (bp >= 1) { PROPS.box.rotation.set(0.08 * Math.sin(T * 5), 0.2, 0.05); }
      if (T < 0.1) emit('spark', sx, 1.4, sz, '#ffd23f', 20, 5, 0.9, 3);
      this.showText('courier', x0, 3.2, 0, T);
    } else if (k === 'kassa') {
      R.root.position.set(x0, y0, 0);
      this.pose({ pel: 1, up: -0.1, legs: [[0, 0], [0, 0]], arms: T < 0.6 ? [[-2.8, 0.5, 0.4], [-2.8, -0.5, 0.4]] : [[-2.4 + Math.sin(T * 18) * 0.5, 0.6, 0.6], [-2.4 - Math.sin(T * 18) * 0.5, -0.6, 0.6]], head: -0.5 }, L);
      var fp = clamp((T - 0.15) / 0.45, 0, 1), bounce = fp >= 1 ? Math.sin((T - 0.6) * 14) * Math.exp(-(T - 0.6) * 4) * 0.12 : 0;
      PROPS.bag.visible = true; PROPS.bag.position.set(x0, y0 + (1 - easeIO(fp)) * 6, 0);
      PROPS.bag.scale.set(1 + bounce, 1 - bounce, 1 + bounce);
      PROPS.bag.rotation.z = fp >= 1 ? Math.sin(T * 9) * 0.06 : 0;
      PROPS.knot.scale.setScalar(T > 1.0 ? easeOut((T - 1.0) / 0.3) * 1.2 : 0.01);
      if (m && m.refs.armR) { m.refs.armR[0].rotation.x = -2.9; m.refs.armR[0].rotation.z = 0.2 + Math.sin(T * 6) * 0.2; }
      this.showText('kassa', x0, 3.8, 0, T);
      if (T > 0.1 && T < 2.4) { g.bubble = { text: 'Пакет нужен? Пакет нужен!', t: 1 }; g.bubbleAnchor = [it.x, 2.0, -it.z]; }
    } else if (k === 'icicle') {
      var ip = clamp(T / 0.25, 0, 1), slide = Math.max(0, T - 0.4);
      R.root.position.set(x0, y0, -easeOut(slide / 1.2) * 1.6);
      PROPS.ice.visible = true; PROPS.ice.position.copy(R.root.position); PROPS.ice.scale.setScalar(easeOut(ip) * 1.0 + 0.0001);
      var tip = clamp((T - 1.3) / 0.4, 0, 1);
      R.root.rotation.x = -1.45 * easeIO(tip) * 0; PROPS.ice.rotation.x = 0;
      R.flip.rotation.x = -1.5 * easeIO(tip); R.flip.position.y = 1.0 - 0.3 * easeIO(tip);
      PROPS.ice.rotation.x = -1.5 * easeIO(tip); PROPS.ice.position.y = y0 + 0.4 * easeIO(tip); PROPS.ice.position.z = R.root.position.z - 0.5 * easeIO(tip);
      if (m) m.visible = T < 0.08;
      if (T < 0.25 && Math.random() < 0.7) emit('spark', x0 + rnd(-0.6, 0.6), rnd(0.2, 2.6), 0, '#bfe9ff', 2, 2, 0.6, 0.5);
      R.lids.forEach(function (l) { l.rotation.x = 0.1; }); R.mouth.scale.y = 3;
      this.showText('icicle', x0, 3.6, 0, T);
    } else if (k === 'arch') {
      R.root.position.set(x0, y0, 0.4 * easeOut(T / 0.5));
      var ap = clamp((T - 0.15) / 0.5, 0, 1);
      R.flip.rotation.x = 1.45 * easeIO(ap); R.flip.position.y = 1.0 - 0.72 * easeIO(ap);
      this.pose({ pel: 1, up: T < 0.2 ? 0.9 : 0.1, legs: [[-0.4, -0.2], [0.5, -0.6]], arms: [[-0.6, 1.3, 0.3], [-0.4, -1.3, 0.3]], head: T < 0.3 ? -0.6 : 0.2 }, L);
      if (m) { m.position.set(it.x, 0, -it.z); m.rotation.x = Math.sin(T * 12) * 0.35 * Math.exp(-T * 1.5); }
      if (T > 0.6) { R.head.getWorldPosition(head); this.starsAt(PROPS.stars, head.x, head.y + 0.35, head.z, T); }
      R.lids.forEach(function (l) { l.rotation.x = 0.3; });
      this.showText('arch', x0, 3.6, -it.z, T);
    } else {
      R.root.position.set(x0, y0, 0);
      R.flip.rotation.x = 1.45 * easeIO(T / 0.6); R.flip.position.y = 1.0 - 0.72 * easeIO(T / 0.6);
    }
  },
  cam: function (g) {
    var k = g.deathKind, r = GEG.root.position, a = Math.min(1, g.deathT / 1.4);
    var sd = r.x > 0.5 ? -1 : 1;
    if (k === 'belaz') return [new THREE.Vector3(r.x + sd * 4.4, 1.8 + g.d0.y, r.z + 1.0), new THREE.Vector3(r.x, 1.2 + g.d0.y, r.z - 0.3)];
    if (k === 'kassa') return [new THREE.Vector3(r.x + sd * 4.2, 2.6 + g.d0.y, r.z + 1.2 - a), new THREE.Vector3(r.x, 1.5 + g.d0.y, r.z - 0.3)];
    if (k === 'icicle') return [new THREE.Vector3(r.x + sd * (3.0 - a), 2.4 + g.d0.y, r.z - 4.2), new THREE.Vector3(r.x, 1.3 + g.d0.y, r.z)];
    var ang = 0.5 + a * 1.0, rad = 6.5 - a * 2.0;
    return [new THREE.Vector3(r.x + sd * Math.sin(ang) * rad, 1.4 + r.y + (1 - a) * 2.2, r.z + Math.cos(ang) * rad), new THREE.Vector3(r.x, r.y + 0.6, r.z)];
  }
};
/* ================= ОНЛАЙН: ГЕГИЧ ПРОТИВ ОХРАНЫ ================= */
var RAND = Math.random;
function rndS(a, b) { return a + RAND() * (b - a); }
function seededRand(seed) { var s = seed >>> 0; return function () { s += 0x6D2B79F5; var t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
var VS = null;            // активный матч
var VS_LIMIT = 150, VS_START_GAP = 15;
var ICE = { iceServers: [
  { urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun1.l.google.com:19302' }, { urls: 'stun:stun.cloudflare.com:3478' },
  { urls: 'turn:openrelay.metered.ca:80', username: 'openrelayproject', credential: 'openrelayproject' },
  { urls: 'turn:openrelay.metered.ca:443?transport=tcp', username: 'openrelayproject', credential: 'openrelayproject' }
] };
// резервные каналы связи: публичные MQTT-брокеры по WSS (работают через любой NAT и мобильный интернет)
// этап 6.1: без китайского broker-cn.emqx.io - сообщения идут по всем брокерам сразу, лишний только добавлял трафика (старые версии шлют и туда, но остальные четыре у нас общие)
var BROKERS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt', 'wss://mqtt.eclipseprojects.io:443/mqtt'];
/* этап 6.2: версия сетевых правил - игрок сообщает её в join/hb/room. 2: состояние 'rs' идёт в свою подтему (комната/id)
   и только в два самых быстрых брокера, общих со всеми в гонке; передача хоста. Старые версии слушают только общую тему -
   пока в гонке есть кто-то без nv >= 2, 'rs' идёт по-старому: в общую тему во все брокеры. */
function bkMine() { var s = ''; NET.mq.forEach(function (c) { if (c && c.open) s += c.code; }); return s; } // NV, bkCode, bkHas - net/room.js
var CODE_ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function genCode() { var s = ''; for (var i = 0; i < 5; i++) s += CODE_ABC[Math.floor(Math.random() * CODE_ABC.length)]; return s; }
var LOBBY_COL = { '#9be564': '#7ee08a', '#ff5a5f': '#ff6b5e', '#ff8c42': '#ffb067', '#ffd23f': '#FFD400' };
function lobbyStatus(t, col) { var e = $('lobbyStatus'); e.textContent = t; e.style.color = LOBBY_COL[col] || '#c9c3b4'; }
function roleName(r) { return NET.mode === 'race' ? (r === 'gegich' ? 'ЖИГА' : 'ПОЛИЦИЯ') : (r === 'gegich' ? 'ГЕГИЧ' : 'ОХРАНА'); }
function otherRole(r) { return r === 'gegich' ? 'guard' : 'gegich'; }
function topicName() { return (MAPID === 'spb' ? 'gegichpr/spb1/' : 'gegichpr/v2/') + NET.code; }
function netPeerId() { return (MAPID === 'spb' ? 'gegich-ps-' : 'gegich-pr-') + NET.code; } // другая карта - другие комнаты: старая версия не зайдёт в новую

/* --- мини-клиент MQTT 3.1.1 поверх WebSocket --- */
function MqttWS(url, onMsg, onOpen, onClose) {
  var self = this, ws, buf = new Uint8Array(0), pid = 1, ping = null, te = new TextEncoder(), td = new TextDecoder();
  self.open = false; self.dead = false; self.url = url; self.lastRx = 0; self.lastTx = 0; // этап 6.1: для поиска «тихо умершего» соединения
  function str(s) { var b = te.encode(s), o = new Uint8Array(2 + b.length); o[0] = b.length >> 8; o[1] = b.length & 255; o.set(b, 2); return o; }
  function vlen(n) { var a = []; do { var d = n % 128; n = Math.floor(n / 128); if (n > 0) d |= 128; a.push(d); } while (n > 0); return a; }
  function pkt(type, parts) { var len = 0; parts.forEach(function (p) { len += p.length; }); var h = [type].concat(vlen(len)), o = new Uint8Array(h.length + len), off = h.length; o.set(h, 0); parts.forEach(function (p) { o.set(p, off); off += p.length; }); return o; }
  self.sub = function (topic) { try { ws.send(pkt(0x82, [new Uint8Array([pid >> 8, pid & 255]), str(topic), new Uint8Array([0])])); pid++; } catch (e) {} };
  self.subs = {}; self.subOnce = function (topic) { if (self.subs[topic]) return; self.subs[topic] = 1; self.sub(topic); }; // этап 6.2: подтемы игроков
  self.pub = function (topic, s) { if (!self.open) return; self.lastTx = performance.now(); try { ws.send(pkt(0x30, [str(topic), typeof s === 'string' ? te.encode(s) : s])); } catch (e) {} }; // этап 6.3: s - строка или байты
  self.kill = function () { try { ws.close(); } catch (e) {} fail(); }; // оборвать и переподключиться (onClose)
  self.close = function () { self.dead = true; self.open = false; clearInterval(ping); try { ws.send(new Uint8Array([0xE0, 0])); ws.close(); } catch (e) {} };
  function handle(type, flags, body) {
    if (type === 2) { if (body[1] !== 0) { fail(); return; } self.open = true; self.lastRx = performance.now(); ping = setInterval(function () { try { ws.send(new Uint8Array([0xC0, 0])); } catch (e) {} }, 20000); if (onOpen) onOpen(self); }
    else if (type === 3) { var tl = (body[0] << 8) | body[1], off = 2 + tl; if (((flags >> 1) & 3) > 0) off += 2; var pl = body.subarray(off); onMsg(td.decode(body.subarray(2, 2 + tl)), pl.length && (pl[0] & 0xFE) === RS_BIN ? pl.slice() : td.decode(pl)); } // этап 6.3: двоичное состояние - байтами
  }
  function parse() {
    while (buf.length >= 2) {
      var mult = 1, len = 0, i = 1, b;
      do { if (i >= buf.length) return; b = buf[i++]; len += (b & 127) * mult; mult *= 128; } while (b & 128);
      if (buf.length < i + len) return;
      handle(buf[0] >> 4, buf[0] & 15, buf.subarray(i, i + len));
      buf = buf.slice(i + len);
    }
  }
  function fail() { if (self.dead) return; self.dead = true; self.open = false; clearInterval(ping); if (onClose) onClose(self); }
  try { ws = new WebSocket(url, ['mqtt']); } catch (e) { setTimeout(fail, 0); return; }
  ws.binaryType = 'arraybuffer';
  ws.onopen = function () { ws.send(pkt(0x10, [str('MQTT'), new Uint8Array([4, 2, 0, 30]), str('gp' + Math.random().toString(36).slice(2, 12))])); };
  ws.onmessage = function (ev) { self.lastRx = performance.now(); var d = new Uint8Array(ev.data), nb = new Uint8Array(buf.length + d.length); nb.set(buf); nb.set(d, buf.length); buf = nb; parse(); };
  ws.onclose = fail; ws.onerror = fail;
  setTimeout(function () { if (!self.open) { try { ws.close(); } catch (e) {} fail(); } }, 9000);
}

/* --- общая отправка/приём: комната до 5 игроков, все каналы сразу, отсев дублей --- */
function netMax() { return NET.mode === 'race' ? 5 : 2; }
function netNick() { var n = ''; try { n = localStorage.getItem('gegich_nick') || ''; } catch (e) {} return n || ('Игрок ' + (10 + Math.floor(Math.random() * 89))); }
function escH(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
/* этап 6.3: есть ключ комнаты - каждое сообщение уходит с подписью (поле g, net/sign.js; старые версии его не читают) */
function netWire(env) { var s = JSON.stringify(env); return NET.mac ? signJson(NET.mac, s) : s; }
function netSend(m, T) { // T - в какие брокеры (этап 7.8: экономные room/hb); без него - во все открытые
  var s = netWire({ f: NET.id, s: ++NET.seq, m: m });
  if (m.t !== 'rs') NET.sentAt[NET.seq] = performance.now(); // этап 6.2: по своему эху - задержка каждого брокера
  T = T || NET.mq;
  for (var i = 0; i < T.length; i++) if (T[i] && T[i].open) T[i].pub(topicName(), s);
  netSendP2P(s);
}
/* этап 7.8: служебные room/hb - основная часть трафика после 6.3 (уходили во все 4 брокера и возвращались эхом каждому).
   Если все остальные в комнате - версии 5+ (svcSlim), room/hb идут в два общих брокера, как состояние машины, а каждое 4-е -
   во все (по эху меряется задержка всех брокеров, «тихую смерть» соединения по-прежнему видно); hb - раз в 2 с, room в
   гонке - раз в 4 с (хоста и так слышно по его машине). Со старой версией в комнате - как раньше. */
function netPeerIds() { return NET.roster.filter(function (x) { return x.id !== NET.id; }).map(function (x) { return x.id; }); }
function netSlim(now) { return NET.mq.length >= 2 && svcSlim(netPeerIds(), NET.caps, now || performance.now()); }
function netSendSvc(m) {
  var now = performance.now(), T = null;
  if (netSlim(now)) { NET.svcN = (NET.svcN || 0) + 1; if (!svcProbe(NET.svcN)) T = stateRoute(NET.mq, netPeerIds(), NET.caps, now, SVC.staleT); NET.svcR = T ? 2 : 4; }
  else NET.svcR = 0;
  netSend(m, T);
}
function netSendP2P(s) {
  if (NET.conn && NET.conn.open) { try { NET.conn.send(s); } catch (e) {} }
  NET.conns.forEach(function (c) { if (c.open) { try { c.send(s); } catch (e) {} } });
  if (NET.bc) { try { NET.bc.postMessage(s); } catch (e) {} }
}
/* этап 6.2: состояние машины 'rs' (до 15 раз в секунду) - самая большая часть трафика. Раньше уходило во все брокеры
   и возвращалось эхом от каждого: 4 копии наверх и 4 эха + 4 копии от каждого друга вниз. Теперь, если все в гонке
   на новой версии, - в свою подтему (её слушают только остальные, эха нет) и только в два самых быстрых брокера из тех,
   что открыты у всех; иначе - как раньше. */
function netStatePeers() { return RACE.list.filter(function (c) { return c.remote && !c.gone && !c.nbot; }).map(function (c) { return c.id; }); } // боты - не получатели
function netStateRoute(ids) {
  if (NET.mq.length < 2 || !RACE.active || RACE.solo) return null;
  var now = performance.now(); return stateRoute(NET.mq, ids, NET.caps, now, netSlim(now) ? SVC.staleT : 5000); // этап 7.8: hb реже - свежесть дольше
}
/* этап 6.3: если все в гонке - новой версии, состояние в подтеме идёт двоичным (net/wire.js): ~35-40 байт с подписью вместо
   ~150-230 JSON. С версией 6.2 в гонке - JSON в подтеме, со старыми - JSON в общей теме (как раньше). Запасные каналы
   (PeerJS, BroadcastChannel) - всегда JSON. NET.stR: 3 - двоичное в подтеме, 2 - JSON в подтеме, 0 - общая тема. */
function netSendState(m, as) { // as - id бота хоста (этап 6.5): отдельный отправитель со своими номерами и своей подтемой
  var f = as || NET.id, seq = as ? (NET.bseq[as] = (NET.bseq[as] || 0) + 1) : ++NET.seq, ids = netStatePeers(), T = netStateRoute(ids), i, s = null, b = null, tp = topicName() + '/' + f;
  if (T && stateBin(ids, NET.caps, performance.now())) b = rsEncode(seq, m, NET.mac ? function (u) { return tagBin(NET.mac, f, u); } : null);
  if (b) { for (i = 0; i < T.length; i++) T[i].pub(tp, b); NET.stR = 3; NET.stB = b.length; }
  else {
    s = netWire({ f: f, s: seq, m: m });
    if (T) { for (i = 0; i < T.length; i++) T[i].pub(tp, s); NET.stR = 2; }
    else { for (i = 0; i < NET.mq.length; i++) if (NET.mq[i] && NET.mq[i].open) NET.mq[i].pub(topicName(), s); NET.stR = 0; }
    NET.stB = s.length;
  }
  if ((NET.conn && NET.conn.open) || NET.bc || NET.conns.some(function (c) { return c.open; })) netSendP2P(s || netWire({ f: f, s: seq, m: m }));
}
/* подписаться на подтемы всех из состава (на одном брокере или на всех) */
function netSubPeers(c) {
  var ids = NET.roster.map(function (x) { return x.id; }).concat((NET.raceBots || []).map(function (x) { return x.id; })).filter(function (id) { return id && id !== NET.id; }); // этап 6.5: и подтемы ботов
  (c ? [c] : NET.mq).forEach(function (q) { if (q && q.open) ids.forEach(function (id) { q.subOnce(topicName() + '/' + id); }); });
}
function netRecv(s, fromConn, mq, topic) {
  var p, raw = null, bin = null;
  if (typeof s === 'string') { raw = s; try { p = JSON.parse(s); } catch (e) { return; } }
  else if (s instanceof Uint8Array) { // этап 6.3: двоичное состояние из подтемы игрока - id отправителя в подтеме
    var pre = topicName() + '/', f0 = typeof topic === 'string' && topic.indexOf(pre) === 0 ? topic.slice(pre.length) : '';
    if (!/^[a-z0-9]{1,16}$/.test(f0)) return;
    var dc = rsDecode(s); if (!dc) return; p = { f: f0, s: dc.s, m: dc.m }; bin = s;
  } else p = s;
  if (!p || !p.m || typeof p.m !== 'object' || typeof p.f !== 'string') return;
  if (p.f === NET.id) { var t0 = mq && NET.sentAt[p.s]; if (t0) { var rt = performance.now() - t0; mq.rtt = mq.rtt == null ? rt : mq.rtt * 0.8 + rt * 0.2; } return; } // этап 6.2: своё эхо - задержка брокера
  var L = NET.last[p.f] || (NET.last[p.f] = { seen: {}, max: 0, st: 0 });
  if (L.seen[p.s]) return;
  /* этап 6.3: подпись. true - верна; null - у меня нет ключа комнаты или отправитель не подписывает (старая версия) - как раньше;
     false - отправитель подписывает (kk в составе), а подписи нет или она неверна: подделка. В seen попадает только принятое -
     поддельное сообщение не «съест» номер настоящего. */
  var au = netAuth(p.f, raw, bin);
  if (au === false) { NET.bad++; return; }
  if (au && L.max - p.s > 600) return; // подписанное, но давно устаревшее - повтор записанного
  L.seen[p.s] = 1;
  if (p.s > L.max) { L.max = p.s; if (p.s % 200 === 0) for (var k in L.seen) if (k < p.s - 600) delete L.seen[k]; }
  if (au) { NET.authN++; netKeyedNow(p.f); }
  if (fromConn && NET.host && raw) NET.conns.forEach(function (c) { if (c !== fromConn && c.open) { try { c.send(raw); } catch (e) {} } });
  var m = p.m;
  if ((m.t === 's' || m.t === 'rs') && p.s < (L.st[m.t] || 0)) return; if (typeof L.st !== 'object') L.st = {}; L.st[m.t] = p.s;
  if (m.to && m.to !== NET.id && !netMyBot(m.to)) return; // этап 6.5: кетчуп, ЭМИ, выстрел - моему боту
  m._f = p.f;
  var now = performance.now();
  NET.seen[p.f] = now;
  if (m.nv) NET.caps[p.f] = { nv: m.nv, bk: typeof m.bk === 'string' ? m.bk : '', hh: m.hh, at: now };
  if (typeof m.ek === 'string' && m.ek.length < 100 && m.t !== 'room' && NET.ekOf[p.f] !== m.ek) { NET.ekOf[p.f] = m.ek; delete NET.kwBusy[p.f]; } // этап 6.3: открытая половина ECDH игрока без ключа комнаты
  if (NET.peers[p.f] && m.t !== 'join') NET.peers[p.f].heard = now; // этап 6.2: «стучится» снова и снова, но не принимает состав (старая версия после смены хоста) - не держим
  if (p.f === NET.hostId) NET.hostHeard = now;
  if (m.t === 'join') { if (NET.host) { hostJoin(p.f, m); netWrapFor(p.f); } return; }
  if (m.t === 'room') { roomUpdate(p.f, m); return; }
  if (m.t === 'full') { if (!NET.inRoom) lobbyStatus('Комната заполнена: максимум ' + m.max + ' игроков', '#ff5a5f'); return; }
  if (m.t === 'hb') { if (NET.host) netWrapFor(p.f); return; }
  onNet(m);
}
/* этап 6.3: подпись сообщений комнаты (net/sign.js). Ключ комнаты K делает хост; игрок без ключа шлёт в join/hb открытую
   половину ECDH (ek), хост отвечает в 'room' ключом, зашифрованным для него (kw[id]); проверив его подпись, хост ставит ему
   в составе kk = 1 - дальше от него принимается только подписанное. У кого нет WebCrypto (небезопасная страница) - всё как раньше. */
function netSubtle() { try { return window.crypto && window.crypto.subtle && window.isSecureContext !== false ? window.crypto.subtle : null; } catch (e) { return null; } }
function netAuth(f, raw, bin) {
  if (!NET.mac) return null; // у меня ключа нет - принимаю всё, как раньше
  var good = bin ? ((bin[0] & 1) ? checkBin(NET.mac, f, bin) : false) : (raw ? checkJson(NET.mac, raw) : null);
  if (good) return true;
  return rosterKeyed(NET.roster, NET.botBy[f] || f) ? false : null; // этап 6.5: бот подписывает ключом своего хоста
}
function netHi(m) { if (!NET.mac && NET.ekp && (m.t === 'join' || NET.hkh)) m.ek = NET.ekp.pub; return m; } // join/hb: пока нет ключа комнаты - своя открытая половина (в hb - если у хоста ключ есть: kh в 'room')
function netKeysInit(host) {
  var S = netSubtle(); if (!S) return;
  if (host && !NET.K) { NET.K = window.crypto.getRandomValues(new Uint8Array(32)); NET.mac = hmacKey(NET.K); }
  var gen = NET.gen;
  ekNew(S).then(function (e) { if (NET.gen !== gen) return; NET.ekp = e; if (NET.host) NET.roster.forEach(function (x) { netWrapFor(x.id); }); }, function () {});
}
function netWrapFor(f) { // хост: ключ комнаты для игрока f
  if (!NET.host || !NET.K || !NET.ekp || f === NET.id || NET.kw[f] || NET.kwBusy[f] || !NET.ekOf[f] || rosterKeyed(NET.roster, f) || !NET.roster.some(function (x) { return x.id === f; })) return;
  var S = netSubtle(); if (!S) return;
  var gen = NET.gen, ek = NET.ekOf[f]; NET.kwBusy[f] = 1;
  kWrap(S, function (u) { return window.crypto.getRandomValues(u); }, NET.ekp.priv, ek, NET.code, f, NET.K).then(function (w) {
    if (NET.gen !== gen) return; delete NET.kwBusy[f]; if (NET.ekOf[f] !== ek) return; NET.kw[f] = w; roomBroadcast();
  }, function () { if (NET.gen === gen && NET.ekOf[f] === ek) NET.kwBusy[f] = 2; }); // мусор вместо ключа - не повторяем, пока не пришлёт другой
}
function netKw() { // хост: ключ для тех, у кого его ещё нет
  if (!NET.K || !NET.ekp) return null; var o = null;
  NET.roster.forEach(function (x) { if (!x.kk && NET.kw[x.id]) (o || (o = {}))[x.id] = NET.kw[x.id]; });
  return o;
}
function netUnwrap(hostPub, w) { // игрок: достать ключ комнаты из 'room'
  var S = netSubtle(), now = performance.now(); if (!S || !NET.ekp || NET.mac || now - NET.unwr < 3000) return;
  NET.unwr = now; var gen = NET.gen;
  kUnwrap(S, NET.ekp.priv, hostPub, NET.code, NET.id, w).then(function (K) {
    if (NET.gen !== gen || NET.mac || K.length !== 32) return;
    NET.K = K; NET.mac = hmacKey(K); NET.unwr = 0;
    if (NET.inRoom && !NET.host) netSend({ t: 'hb', nv: NV, bk: bkMine(), hh: performance.now() - NET.hostHeard < 3000 ? 1 : 0 }); // сразу подписанное - хост отметит в составе
  }, function () {});
}
function netKeyedNow(f) { // хост: подпись игрока верна - в составе kk
  if (!NET.host) return; var e = NET.roster.filter(function (x) { return x.id === f; })[0];
  if (!e || e.kk) return; e.kk = 1; delete NET.kw[f]; setTimeout(roomBroadcast, 0);
}
/* этап 6.4: возврат в гонку после перезапуска. Telegram на iPhone выгружает тяжёлую страницу в фоне и открывает её заново -
   раньше игрок выпадал из гонки (Жига - гонка кончалась у всех). Теперь раз в секунду (и при уходе в фон) комната, свой id, ключ
   комнаты, номер сообщений и своя машина сохраняются; игра открылась в течение 30 с - тот же игрок возвращается в ту же гонку
   (остальные ждут его 16 с, как при обрыве сети) или в лобби комнаты. Сетевые сообщения те же - работает и со старыми версиями. */
var RJ_KEY = 'gegich_rj';
function netSessSave() {
  if (!NET.code || !(NET.inRoom || NET.host) || !NET.id || !NET.timers.length) return; // комната работает (её таймеры идут; вышли - netReset их снял)
  var o = { v: 1, at: Date.now(), code: NET.code, id: NET.id, nick: NET.nick, host: !!NET.host, hostId: NET.hostId, ep: NET.ep, rk: NET.rk, hrk: NET.hrk, hlv: NET.hlv,
    mode: NET.mode, roster: NET.roster, seq: NET.seq, K: NET.K ? b64(NET.K) : null, race: null, coop: NET.coop ? 1 : 0 };
  var R = RACE;
  if (R.active && !R.solo && !R.ended && R.netRoster && R.me) {
    var m = R.me;
    o.race = { seed: R.seed, roster: R.netRoster, t: R.t, pk: R.pk, pkPtr: R.pkPtr, ar: R.ar, tk: R.tasksDone || 0,
      me: { x: m.x, z: m.z, y: m.y, a: m.a, hp: m.hp, foot: !!m.foot, pv: m.pv || null },
      bots: R.list.filter(function (c) { return c.nbot; }).map(function (c) { return { id: c.id, by: c.by, x: c.x, z: c.z, a: c.a, hp: c.hp }; }), bseq: NET.bseq }; // этап 6.5
    if (R.coop) { o.race.coop = 1; o.race.earn = Math.round(R.earn || 0); } // этап 7.20: «Город вместе» - выручка смены
  }
  try { localStorage.setItem(RJ_KEY, JSON.stringify(o)); } catch (e) {}
}
function netSessLoad() {
  try { var o = JSON.parse(localStorage.getItem(RJ_KEY) || 'null'), dt = o ? Date.now() - o.at : 1e9; return o && o.v === 1 && dt < 30000 && dt > -5000 && /^[A-Z0-9]{5}$/.test(o.code) && typeof o.id === 'string' ? o : null; } catch (e) { return null; }
}
function netSessClear() { try { localStorage.removeItem(RJ_KEY); } catch (e) {} }
function raceRejoin(rj) {
  netReset();
  NET.id = rj.id; NET.code = rj.code; NET.nick = rj.nick || netNick(); NET.host = !!rj.host; NET.hostId = rj.host ? null : rj.hostId;
  NET.seq = (rj.seq | 0) + 2000; // всё, что ушло после последнего сохранения, - позади: у друзей номера идут дальше
  NET.ep = rj.ep | 0; NET.rk = rj.rk | 0; NET.hrk = rj.hrk | 0; NET.hlv = rj.hlv | 0;
  NET.roster = Array.isArray(rj.roster) ? rj.roster : []; NET.inRoom = !NET.host; NET.hostHeard = performance.now();
  var now = performance.now(); NET.peers = {}; if (NET.host) NET.roster.forEach(function (x) { if (x.id !== NET.id) NET.peers[x.id] = { heard: now }; });
  var K = rj.K ? b64d(rj.K) : null; if (K && K.length === 32) { NET.K = K; NET.mac = hmacKey(K); }
  netKeysInit(false); // своя пара ECDH - новая (хосту - раздавать ключ вошедшим)
  NET.coop = !!rj.coop; setLobbyMode(rj.mode || 'race'); showLobby(); $('lobbyMain').classList.add('hidden'); $('lobbyRoom').classList.remove('hidden'); $('roomCode').textContent = NET.code;
  afterRoster(); startChannels(); startTimers(); chanStatus();
  NET.rejoins = (NET.rejoins || 0) + 1; NET.rjT = performance.now();
  var g = rj.race;
  if (!g || !Array.isArray(g.roster) || !g.roster.some(function (x) { return x.id === NET.id; })) { lobbyStatus('Вернулся в комнату ' + NET.code, '#9be564'); return; }
  ['lobby', 'vsOver', 'menu', 'over', 'garage', 'tasks', 'rally', 'settings', 'benchRes'].forEach(function (id) { $(id).classList.add('hidden'); }); UI.garage = false;
  var gb = {}; (g.bots || []).forEach(function (b) { gb[b.id] = b; }); // этап 6.5: боты - у кого какой (хозяин мог смениться)
  var roster = g.roster.map(function (x) { return x.bot && gb[x.id] ? Object.assign({}, x, { by: gb[x.id].by }) : x; });
  NET.raceBots = roster.filter(function (x) { return x.bot; }); NET.botBy = {}; NET.raceBots.forEach(function (x) { NET.botBy[x.id] = x.by; });
  for (var bq in (g.bseq || {})) NET.bseq[bq] = (g.bseq[bq] | 0) + 2000;
  netSubPeers();
  if (g.coop) { RACE.nextMode = 'city'; RACE.nextCoop = true; } // этап 7.20
  RACE.start(g.seed, roster, false);
  var R = RACE, m = R.me, s0 = g.me || {}, lag = Math.min(30, Math.max(0, (Date.now() - rj.at) / 1000));
  R.t = Math.max(0, +g.t || 0) + lag;
  if (R.role === 'gegich') { R.pk = g.pk | 0; R.pkPtr = g.pkPtr | 0; R.ar = Math.min(1, Math.max(0, +g.ar || 0)); R.tasksDone = g.tk | 0; } // Жига сама считает заказы и задержание
  if (R.coop) R.earn = Math.max(0, +g.earn || 0); // этап 7.20
  var px = s0.foot && s0.pv ? s0.pv[0] : s0.x, pz = s0.foot && s0.pv ? s0.pv[1] : s0.z;
  if (isFinite(px) && isFinite(pz)) { m.x = px; m.z = pz; m.a = isFinite(s0.a) ? s0.a : m.a; m.y = rwGroundH(m.x, m.z, (s0.y || 0) + 1); m.vx = m.vz = 0; m.vF = 0; if (isFinite(s0.hp)) m.hp = Math.max(5, s0.hp); }
  R.list.forEach(function (c) { var b = gb[c.id]; if (c.bot && c.nbot && b && isFinite(b.x)) { c.x = b.x; c.z = b.z; c.a = b.a; c.y = rwGroundH(c.x, c.z, 2); if (isFinite(b.hp)) c.hp = Math.max(5, b.hp); } }); // свои боты - на места
  R.camA = m.a; R.camPos = null; R.frozen = false;
  R.toast('ВЕРНУЛСЯ В ГОНКУ', '#12A150', 'b');
  try { R.send(); } catch (e) {}
}
function netChannels() { var n = 0; NET.mq.forEach(function (c) { if (c.open) n++; }); if ((NET.conn && NET.conn.open) || NET.conns.some(function (c) { return c.open; })) n++; if (NET.bc) n++; return n; }
function netMyBot(id) { var c = RACE.active && RACE.byId[id]; return !!(c && c.bot && c.nbot); }
/* этап 6.5: ботов можно, только если все в комнате - версии с ботами (NV >= 4): старые не поймут чужих отправителей-ботов */
function netBotsOk() { var now = performance.now(); return NET.roster.every(function (x) { if (x.id === NET.id) return true; var C = NET.caps[x.id]; return !!C && C.nv >= 4 && now - C.at < 8000; }); }
/* этап 7.20: «Город вместе» - только если все в комнате версии 6+ (старые не знают режима и не поймут 'rcg'/'rcev') */
function netCoopOk() { var now = performance.now(); return NET.roster.every(function (x) { if (x.id === NET.id) return true; var C = NET.caps[x.id]; return !!C && C.nv >= NV && now - C.at < 8000; }); } // 9.9: общий мир и пассажир - NV 8; 12: техника и места стрелков - NV 9 (все на той же версии)
function netCoopOn() { return !!NET.coop && NET.mode === 'race' && netCoopOk(); }
function netBotsFree() { var r = NET.roster, cops = r.filter(function (x) { return x.role !== 'gegich'; }).length; return Math.max(0, Math.min(4 - cops, netMax() - r.length)); }
function netReset() {
  netSessClear(); // этап 6.4: из комнаты вышли - возвращаться некуда
  NET.timers.forEach(function (t) { clearInterval(t); clearTimeout(t); }); NET.timers = [];
  NET.gen = (NET.gen || 0) + 1; // этап 6.1: отложенные переподключения прошлой комнаты не сработают
  NET.mq.forEach(function (c) { clearTimeout(c.retry); c.close(); }); NET.mq = [];
  try { if (NET.conn) NET.conn.close(); } catch (e) {}
  NET.conns.forEach(function (c) { try { c.close(); } catch (e) {} });
  try { if (NET.peer) NET.peer.destroy(); } catch (e) {}
  try { if (NET.bc) NET.bc.close(); } catch (e) {}
  NET.peer = null; NET.conn = null; NET.conns = []; NET.bc = null; NET.connected = false; NET.inRoom = false; NET.last = {}; NET.seq = 0;
  NET.roster = []; NET.peers = {}; NET.hostId = null; NET.hostHeard = 0;
  NET.seen = {}; NET.caps = {}; NET.sentAt = {}; NET.ep = 0; NET.rk = 0; NET.hrk = 0; NET.hlv = 0; NET.stR = 0; NET.online = false; NET.onlineSince = 0;
  NET.K = null; NET.mac = null; NET.ekp = null; NET.ekOf = {}; NET.kw = {}; NET.kwBusy = {}; NET.unwr = 0; NET.bad = 0; NET.authN = 0; NET.stB = 0; NET.hkh = false; // этап 6.3
  NET.rjT = 0; // этап 6.4
  NET.roomBots = 0; NET.raceBots = []; NET.botBy = {}; NET.bseq = {}; // этап 6.5
  NET.coop = true; // этап 8: в комнате только открытый город (песочница; раньше - погоня или «Город вместе»)
  NET.id = Math.random().toString(36).slice(2, 12);
}
/* хост: кто-то стучится в комнату */
function hostJoin(f, m) {
  var r = NET.roster, ex = r.filter(function (x) { return x.id === f; })[0];
  if (!ex) {
    if (r.length >= netMax()) { netSend({ t: 'full', to: f, max: netMax() }); return; }
    var hasG = r.some(function (x) { return x.role === 'gegich'; });
    r.push({ id: f, role: NET.mode === 'run' ? otherRole(r[0].role) : (hasG ? 'guard' : 'gegich'), nick: String(m.nick || 'Игрок').slice(0, 14) });
    NET.peers[f] = { heard: performance.now() }; Snd.power();
  } else if (m.nick) ex.nick = String(m.nick).slice(0, 14);
  roomBroadcast();
}
function roomBroadcast() {
  if (!NET.host) return;
  var m = { t: 'room', mode: NET.mode, roster: NET.roster, max: netMax(), nv: NV, bk: bkMine(), ep: NET.ep, rk: NET.rk, lv: netLive() }, kw = netKw();
  if (NET.K) m.kh = 1; if (kw) { m.ek = NET.ekp.pub; m.kw = kw; } // этап 6.3: у хоста есть ключ комнаты; ключ тем, у кого его нет
  var nb = NET.mode === 'race' && !netCoopOn() && netBotsOk() ? Math.min(NET.bots, netBotsFree()) : 0; if (nb) m.bots = nb; NET.roomBots = nb; // этап 6.5
  if (netCoopOn()) m.cm = 1; // этап 7.20: «Город вместе» (старые версии поле не читают - но с ними режим и не включается)
  netSendSvc(m); afterRoster();
}
function netLive() { if (NET.rjT && performance.now() - NET.rjT < 10000) return 1; return liveCount(NET.roster, NET.id, NET.seen, performance.now()); } // этап 6.4: вернулся после перезапуска - первые 10 с «слышу только себя»: если без меня выбрали хоста, спор выигрывает он
function afterRoster() {
  var me = NET.roster.filter(function (x) { return x.id === NET.id; })[0];
  if (me) NET.role = me.role;
  NET.connected = NET.roster.length >= 2 && !!me;
  netSubPeers();
  renderPlayers(); chanStatus(); vsOverRefresh();
}
function vsOverRefresh() { // этап 6.2: хост сменился, пока открыт итог онлайн-игры - реванш теперь у нового хоста
  var el = $('vsOver'); if (!el || el.classList.contains('hidden') || (RACE.active && RACE.solo)) return;
  var co = RACE.active && RACE.coop, canAgain = NET.connected && NET.host && (!co || coopAllOff()); // этап 7.20: новую смену - когда сдали все
  $('vsAgain').classList.toggle('hidden', !canAgain); $('vsSwap').classList.toggle('hidden', !canAgain || co);
  $('vsWait').classList.toggle('hidden', canAgain || !NET.connected);
  $('vsWait').textContent = co ? (NET.host ? 'ждём, пока все сдадут смену...' : 'ждём, пока хост позовёт на новую смену...') : 'ждём, пока хост запустит реванш...';
}
/* игрок: пришёл состав комнаты от хоста */
function roomUpdate(f, m) {
  var nw = typeof m.ep === 'number', H = { lv: m.lv, ep: m.ep, rk: m.rk, id: f }; // этап 6.2: у старых версий эпохи нет
  if (NET.host) { if (f !== NET.id && nw && hostMoveOk(NET.roster, f) && hostBeats(H, { lv: netLive(), ep: NET.ep, rk: NET.rk, id: NET.id })) hostStepDown(f, m); else return; } // есть хост главнее - уступаем и дальше как гость
  if (NET.hostId && f !== NET.hostId) {
    if (!nw || !hostMoveOk(NET.roster, f) || !hostBeats(H, { lv: performance.now() - NET.hostHeard < 4000 ? NET.hlv : 0, ep: NET.ep, rk: NET.hrk, id: NET.hostId })) return; // чужая комната, проигравший спор (замолчавший хост - уже без живых) или не из состава (этап 6.3: чужой с кодом комнаты)
    var was = NET.hostId; NET.hostId = f; netHostMoved(was, f); // хост сменился
  }
  if (nw) { NET.ep = m.ep | 0; NET.hrk = m.rk | 0; NET.hlv = m.lv | 0; }
  NET.roomBots = Math.min(4, Math.max(0, m.bots | 0)); // этап 6.5
  NET.coop = !!m.cm; // этап 7.20
  var inR = (m.roster || []).some(function (x) { return x.id === NET.id; });
  if (!inR) { if (NET.inRoom) { NET.inRoom = false; NET.roster = []; afterRoster(); lobbyStatus('Хост убрал тебя из комнаты', '#ff5a5f'); if (RACE.active && !RACE.solo && !RACE.ended) RACE.end(RACE.role, 'disconnect', false); } return; }
  NET.hostId = f; NET.hostHeard = performance.now();
  NET.hkh = !!m.kh; if (!NET.mac && m.kw && typeof m.kw[NET.id] === 'string' && typeof m.ek === 'string') netUnwrap(m.ek, m.kw[NET.id]); // этап 6.3
  if (!NET.inRoom) { NET.inRoom = true; Snd.power(); }
  var old = NET.roster; NET.roster = m.roster;
  if ((m.mode || 'run') !== NET.mode) setLobbyMode(m.mode || 'run');
  old.forEach(function (o) { if (!m.roster.some(function (x) { return x.id === o.id; })) playerLeft(o.id, o.nick); });
  afterRoster();
}
function playerLeft(id, nick) {
  if (VS && !VS.ended) { Game.toast('ДРУГ ОТКЛЮЧИЛСЯ', '#ff5a5f'); Game.vsEnd(NET.role, 'disconnect', true); }
  if (RACE.active && !RACE.solo) RACE.dropPlayer(id);
  if ($('lobby') && !$('lobby').classList.contains('hidden')) lobbyStatus((nick || 'Игрок') + ' вышел', '#ff8c42');
}
/* этап 6.2: передача хоста. Хост молчит дольше 8 с в гонке (6 с в лобби), у меня самого связь есть уже 3+ с (своё эхо
   приходит), остальные хоста тоже не слышат (в hb каждый сообщает hh - слышит ли хоста) - хостом становится первый по составу
   живой игрок новой версии. Его 'room' несёт, скольких он слышит (lv), эпоху ep (у первого хоста 0) и место в прошлом составе rk;
   спор решает hostBeats (net/room.js). Старый хост, услышав комнату главнее, уступает: если он ещё в составе - играет
   дальше гостем, иначе заходит заново. Сам ушедший выпадает из состава как раньше - через 16 с в гонке (9 с в лобби):
   кто вернулся раньше, продолжает гонку. Никого не слышу - жду до обычного предела и держу комнату сам (гонка при этом
   кончается, как раньше). */
function netElect(now, late) { // правила - electPick в net/room.js; late - тишина дольше обычного предела
  var el = electPick(NET.roster, NET.id, NET.hostId, NET.caps, NET.seen, now, netSlim(now) ? { hhT: SVC.hhT } : null); // этап 7.8: hb раз в 2 с - «слышит хоста» свежее 5 с
  if (el === 'host' || (el === 'alone' && late)) { becomeHost(now); return 'host'; } // никого не слышу давно - комнату держу я (сам ушёл - мою комнату перебьют по lv)
  return el;
}
function becomeHost(now) {
  var old = NET.hostId, oh = NET.hostHeard, r = NET.roster, me = r.filter(function (x) { return x.id === NET.id; })[0]; if (!me) return;
  NET.rk = r.indexOf(me); NET.ep = (NET.ep || 0) + 1; NET.host = true; NET.hostId = NET.id; NET.hostHeard = now; NET.inRoom = true;
  NET.roster = rosterAfterElect(r, NET.id);
  if (NET.mac) NET.roster[0].kk = 1; // этап 6.3: ключ комнаты остаётся прежним; без ключа новый хост его не придумывает (у остальных он может быть)
  NET.kw = {}; NET.kwBusy = {};
  NET.peers = {}; NET.roster.forEach(function (x) { if (x.id !== NET.id) NET.peers[x.id] = { heard: x.id === old ? oh : (NET.seen[x.id] || now - 4000) }; });
  netHostMoved(old, NET.id);
  NET.roster.forEach(function (x) { netWrapFor(x.id); });
  roomBroadcast();
}
function hostStepDown(f, m) {
  var inR = (m.roster || []).some(function (x) { return x.id === NET.id; });
  NET.host = false; NET.hostId = f; NET.hostHeard = performance.now(); NET.peers = {}; NET.rk = 0; NET.ep = m.ep | 0; NET.hrk = m.rk | 0; NET.hlv = m.lv | 0; NET.inRoom = false;
  if (!inR && RACE.active && !RACE.solo && !RACE.ended) RACE.end(RACE.role, 'disconnect', false); // меня уже убрали из гонки
  netHostMoved(NET.id, f);
}
function netHostMoved(was, now) {
  for (var bk in NET.botBy) if (NET.botBy[bk] === was) NET.botBy[bk] = now; // этап 6.5: боты ушедшего хоста теперь ведёт новый
  (NET.raceBots || []).forEach(function (x) { if (x.by === was) x.by = now; });
  if (RACE.active && !RACE.solo) RACE.list.forEach(function (c) {
    if (!c.nbot || c.by !== was) return; c.by = now;
    if (now === NET.id && !c.bot) { c.bot = true; c.remote = false; c.ai = { path: [], tPlan: 0, stuck: 0, rev: 0, abT: 3 }; c.nls = null; c.lastSend = 0; var L = NET.last[c.id]; NET.bseq[c.id] = (L ? L.max : 0) + 300; }
    else if (now !== NET.id && c.bot) { c.bot = false; c.remote = true; c.trk = null; c.net = null; c.heard = performance.now(); } // уступил хост - бота ведёт другой
  });
  var nick = (NET.roster.filter(function (x) { return x.id === now; })[0] || {}).nick, msg = now === NET.id ? 'ТЕПЕРЬ ХОСТ ТЫ' : 'ХОСТ ТЕПЕРЬ ' + String(nick || 'ДРУГ').toUpperCase();
  if (RACE.active && !RACE.solo && !RACE.ended) RACE.toast(msg, '#ffd23f');
  else if ($('lobby') && !$('lobby').classList.contains('hidden')) lobbyStatus(now === NET.id ? 'Хост вышел - теперь хост ты' : 'Хост сменился: ' + (nick || 'друг'), '#ffd23f');
  NET.hostMoves = (NET.hostMoves || 0) + 1;
}
function hostLost() {
  NET.inRoom = false; NET.connected = false;
  if (VS && !VS.ended) { Game.toast('ДРУГ ОТКЛЮЧИЛСЯ', '#ff5a5f'); Game.vsEnd(NET.role, 'disconnect', true); }
  if (RACE.active && !RACE.solo && !RACE.ended) RACE.end(RACE.role, 'disconnect', false);
  NET.roster = []; renderPlayers();
  lobbyStatus('Связь с хостом потеряна. Переподключаюсь...', '#ff8c42');
}
function setGegich(id) {
  if (!NET.host) return;
  NET.roster.forEach(function (x) { x.role = x.id === id ? 'gegich' : 'guard'; });
  roomBroadcast();
}
function rotateRoles() {
  var r = NET.roster; if (r.length < 2) return;
  if (NET.mode === 'run') { r.forEach(function (x) { x.role = otherRole(x.role); }); }
  else { var gi = 0; r.forEach(function (x, i) { if (x.role === 'gegich') gi = i; }); setGegich(r[(gi + 1) % r.length].id); return; }
  roomBroadcast();
}
function roleLabel(role) { return NET.mode === 'race' ? (role === 'gegich' ? '🚗 ЖИГА' : '🚓 ПОЛИЦИЯ') : (role === 'gegich' ? '🏃 ГЕГИЧ' : '💂 ОХРАНА'); }
function renderPlayers() {
  var coop = NET.mode === 'race'; // этап 8: в комнате только открытый город - все игроки, ролей нет
  var r = NET.roster, max = netMax(), html = '', pick = NET.host && NET.mode === 'race' && r.length > 1 && !coop;
  $('rosterCap').textContent = 'СОСТАВ · ' + r.length + ' ИЗ ' + max;
  $('rosterHint').textContent = pick ? 'нажми на игрока - он будет Жигой' : '';
  if (!r.length && !NET.host) html = '<div class="prow free"><span>-</span><span class="nm">ищу комнату...</span><span class="wt">ждём…</span></div>';
  var nbots = NET.mode === 'race' && !coop ? NET.roomBots : 0; // этап 6.5: боты-полицейские хоста
  for (var i = 0; i < max && (r.length || NET.host); i++) {
    var p = r[i];
    if (p) html += '<div class="prow' + (pick ? ' pick' : '') + '" data-id="' + escH(p.id) + '"><span class="role ' + (coop || p.role === 'gegich' ? 'g' : 'c') + '">' + (coop ? 'ИГРОК' : roleName(p.role)) + '</span><span class="nm">' + (p.id === NET.id ? 'Ты' : escH(p.nick)) + (i === 0 ? ' (хост)' : '') + '</span><span class="ok">в комнате ✓</span></div>';
    else if (nbots > 0) { nbots--; html += '<div class="prow bot"><span class="role c">' + roleName('guard') + '</span><span class="nm">Бот ДПС</span><span class="wt">бот</span></div>'; }
    else html += '<div class="prow free"><span>-</span><span class="nm">свободно</span><span class="wt">ждём…</span></div>';
  }
  $('players').innerHTML = html;
  if (pick) Array.prototype.forEach.call($('players').querySelectorAll('.prow.pick'), function (el) { el.addEventListener('click', function () { setGegich(el.getAttribute('data-id')); }); });
  $('vsStart').classList.toggle('hidden', !(NET.host && NET.connected));
  $('vsSwapLobby').classList.toggle('hidden', !(NET.host && NET.connected) || coop);
  $('vsSwapLobby').textContent = NET.mode === 'race' ? 'передать Жигу следующему' : 'поменяться ролями';
  var bb = $('vsBots'); if (bb) { var bok = netBotsOk(), bfree = netBotsFree(); bb.classList.toggle('hidden', !(NET.host && NET.connected && NET.mode === 'race') || coop);
    bb.disabled = !bok || !bfree; bb.textContent = !bok ? 'боты: у кого-то старая версия' : !bfree ? 'ботам нет места' : (Math.min(NET.bots, bfree) ? '+ бот ДПС ×' + Math.min(NET.bots, bfree) : '+ бот ДПС: нет'); } // этап 6.5
  roomModeShow(coop);
  if (NET.connected && !NET.host) lobbyStatus('Ты в комнате (' + r.length + '/' + max + ')' + (coop ? ', открытый город' : '') + '. Ждём, пока хост нажмёт СТАРТ', '#9be564');
  if (NET.connected && NET.host && coop && !netCoopOk()) lobbyStatus('Игроков: ' + r.length + '/' + max + '. У кого-то старая версия игры - пусть закроет и откроет игру заново', '#ff5a5f');
  else if (NET.connected && NET.host && coop) lobbyStatus('Открытый город: игроков ' + r.length + '/' + max + '. Пешком, со стволами и на тачках - у каждого свой розыск. Жми СТАРТ!', '#9be564');
  else if (NET.connected && NET.host) lobbyStatus(NET.mode === 'race' ? 'Игроков: ' + r.length + '/' + max + '. Нажми на игрока, чтобы сделать его Жигой. Жми СТАРТ!' : 'Друг в комнате! Жми СТАРТ', '#9be564');
}
/* этап 7.20: выбор режима комнаты - ПОГОНЯ или ГОРОД ВМЕСТЕ (меняет только хост, остальные видят) */
function roomModeShow(coop) {
  var ok = netCoopOk();
  Array.prototype.forEach.call(document.querySelectorAll('#roomMode .ck[data-cm]'), function (el) {
    var c = el.getAttribute('data-cm') === '1'; el.classList.toggle('on', c === coop); el.classList.toggle('pick', !!NET.host && NET.mode === 'race');
    if (c) el.classList.toggle('soon', !ok);
  });
  var n = $('roomModeNote'); if (n) n.textContent = !ok ? 'у кого-то старая версия - пусть обновит игру' : 'ночной город: пешком, со стволами и на угнанных тачках' || (coop ? 'свободный город: заказы, звёзды, гонщики, бабушка, заначки - каждый на своей машине из гаража' : 'одна Жига, остальные - полиция');
}
function chanStatus() {
  var n = netChannels(), el = $('chanInfo'); if (!el) return;
  el.textContent = 'связь: каналов ' + n + (n === 0 ? ' - проверь интернет' : '');
  el.style.color = n ? '#12A150' : '#D9261C';
  if (!NET.connected && !$('lobbyRoom').classList.contains('hidden')) {
    if (NET.host) lobbyStatus(n ? 'Комната готова. Отправь код друзьям и жди' : 'Подключаюсь к серверам связи...', n ? '#ffd23f' : '#d6d9e0');
    else if (!NET.inRoom) lobbyStatus(n ? 'Ищу комнату ' + NET.code + '...' : 'Подключаюсь к серверам связи...');
  }
}
/* этап 6.1: брокер отвалился (сеть моргнула, телефон уснул) - переподключаемся через 1; 1,5; 2; 2; 3; 5; 8 с (гонка ждёт игрока 16 с); комнату закрыли - нет */
var MQ_RETRY = [1000, 1500, 2000, 2000, 3000, 5000, 8000];
function mqOpen(url, i, gen, tries) {
  var c = new MqttWS(url, function (topic, payload) { netRecv(payload, null, c, topic); }, function (cc) { cc.tries = 0; cc.subOnce(topicName()); netSubPeers(cc); chanStatus(); }, function (cc) {
    chanStatus();
    if (NET.gen !== gen || NET.mq[i] !== cc) return;
    cc.retry = setTimeout(function () { if (NET.gen === gen && NET.mq[i] === cc) mqOpen(url, i, gen, (cc.tries || 0) + 1); }, MQ_RETRY[Math.min(MQ_RETRY.length - 1, cc.tries || 0)]);
  });
  c.tries = tries || 0; c.code = bkCode(url); NET.mq[i] = c;
}
/* вернулись из фона или в сеть: умершие брокеры - сразу заново, у живых проверяем, что они правда отвечают */
function netWake() {
  if (!NET.mq.length) return;
  var now = performance.now();
  NET.mq.forEach(function (c, i) { if (!c) return; if (c.dead) { clearTimeout(c.retry); mqOpen(c.url, i, NET.gen, 0); } else if (c.open) c.lastRx = Math.min(c.lastRx, now - 3000); });
  if (RACE.active && !RACE.solo) { try { RACE.send(); } catch (e) {} }
  chanStatus();
}
function startChannels() {
  var gen = NET.gen;
  BROKERS.forEach(function (url, i) { mqOpen(url, i, gen, 0); });
  if (typeof Peer !== 'undefined') {
    try {
      if (NET.host) {
        NET.peer = new Peer(netPeerId(), { config: ICE, debug: 0 });
        NET.peer.on('connection', function (c) {
          if (NET.conns.length >= 4) { c.close(); return; }
          NET.conns.push(c); c.on('data', function (d) { netRecv(d, c); }); c.on('open', chanStatus);
          c.on('close', function () { var k = NET.conns.indexOf(c); if (k >= 0) NET.conns.splice(k, 1); chanStatus(); });
        });
      } else {
        NET.peer = new Peer(undefined, { config: ICE, debug: 0 });
        NET.peer.on('open', function () { var c = NET.peer.connect(netPeerId(), { reliable: true }); NET.conn = c; c.on('data', function (d) { netRecv(d); }); c.on('open', function () { chanStatus(); if (!NET.inRoom) netSend(netHi({ t: 'join', nick: NET.nick, nv: NV, bk: bkMine() })); }); c.on('close', chanStatus); });
      }
      NET.peer.on('error', function () { chanStatus(); });
    } catch (e) {}
  }
}
function startTimers() {
  var tick = 0;
  NET.timers.push(setInterval(function () {
    tick++; var now = performance.now(), gap = now - (NET.lastTick || now); NET.lastTick = now;
    NET.mq.forEach(function (c) { if (c && c.open && c.lastTx && now - c.lastTx < 2500 && now - c.lastRx > 6000) c.kill(); }); // этап 6.1: брокер молчит, хотя мы шлём - обрываем и переподключаемся
    var on = !!NET.bc || NET.mq.some(function (c) { return c && c.open && now - c.lastRx < 3000; }); // этап 6.2: у меня связь есть (своё эхо приходит)
    if (on && !NET.online) NET.onlineSince = now; NET.online = on;
    if (gap > 2500) { for (var pk in NET.peers) NET.peers[pk].heard = Math.max(NET.peers[pk].heard, now - 1000); NET.hostHeard = Math.max(NET.hostHeard, now - 1000); }
    var lim = (RACE.active || (VS && !VS.ended)) ? 16000 : 9000;
    if (NET.host) {
      var gone = [];
      NET.roster = NET.roster.filter(function (x) { if (x.id === NET.id) return true; var P = NET.peers[x.id]; if (!P || now - P.heard > lim) { gone.push(x); return false; } return true; });
      gone.forEach(function (x) { delete NET.peers[x.id]; playerLeft(x.id, x.nick); });
      if (NET.mode === 'race' && NET.roster.length && !NET.roster.some(function (x) { return x.role === 'gegich'; })) NET.roster[0].role = 'gegich';
      if (NET.mode === 'run' && NET.roster.length === 2 && NET.roster[0].role === NET.roster[1].role) NET.roster[1].role = otherRole(NET.roster[0].role);
      var rEv = netSlim(now) && RACE.active && !RACE.solo ? SVC.roomRace : 2; // этап 7.8: в гонке хоста слышно по его машине
      if (gone.length || tick % rEv === 0) roomBroadcast(); else chanStatus();
    } else {
      if (!NET.inRoom) netSend(netHi({ t: 'join', nick: NET.nick, nv: NV, bk: bkMine() }));
      else {
        if (!netSlim(now) || tick % SVC.hbEvery === 0 || !NET.mac) netSendSvc(netHi({ t: 'hb', nv: NV, bk: bkMine(), hh: now - NET.hostHeard < 3000 ? 1 : 0 })); // этап 7.8: без ключа комнаты - каждую секунду (ключ быстрее)
        var sil = now - NET.hostHeard, onT = NET.online ? now - (NET.onlineSince || 0) : 0; // хоста не слышно, а у меня связь есть уже 3 с - выборы (этап 6.2)
        var el = sil > ((RACE.active || (VS && !VS.ended)) ? 8000 : 6000) && onT > 3000 ? netElect(now, sil > lim) : null;
        if (el !== 'host' && sil > lim) hostLost();
      }
      chanStatus();
    }
    if (tick % 5 === 0) for (var sq in NET.sentAt) if (now - NET.sentAt[sq] > 6000) delete NET.sentAt[sq];
    netSessSave(); // этап 6.4: на случай, если Telegram перезапустит страницу
  }, NET.bc ? 500 : 1000));
  NET.timers.push(setTimeout(function () { if (!NET.inRoom && !NET.host) lobbyStatus('Комната не отвечает. Проверь код и что хост не закрыл комнату', '#ff8c42'); }, 15000));
}
function localTransport() {
  NET.bc = new BroadcastChannel((MAPID === 'spb' ? 'gegich-spb-' : 'gegich-') + NET.code);
  NET.bc.onmessage = function (ev) { netRecv(ev.data); };
}
function lobbyCreate() {
  netReset(); NET.host = true; NET.nick = netNick();
  NET.code = genCode();
  NET.roster = [{ id: NET.id, role: NET.role || 'gegich', nick: NET.nick }];
  netKeysInit(true); if (NET.mac) NET.roster[0].kk = 1; // этап 6.3: ключ комнаты
  $('lobbyMain').classList.add('hidden'); $('lobbyRoom').classList.remove('hidden');
  $('roomCode').textContent = NET.code; renderPlayers();
  if (location.hash.indexOf('local') >= 0) localTransport(); else startChannels();
  startTimers(); chanStatus();
}
function lobbyJoin() {
  var code = ($('codeIn').value || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (code.length !== 5) { lobbyStatus('Код из 5 символов', '#ff5a5f'); return; }
  netReset(); NET.host = false; NET.code = code; NET.nick = netNick(); netKeysInit(false); // этап 6.3: своя пара ECDH
  $('lobbyMain').classList.add('hidden'); $('lobbyRoom').classList.remove('hidden');
  $('roomCode').textContent = code; renderPlayers();
  if (location.hash.indexOf('local') >= 0) localTransport(); else startChannels();
  startTimers(); chanStatus();
}
function onNet(m) {
  if (!m || !m.t) return;
  if (RACE.active && /^r(?!oom$)[a-z0-9]{1,6}$/.test(m.t)) { RACE.onNet(m); return; }
  if (m.t === 'start') { if (!m.roster || !m.roster.some(function (x) { return x.id === NET.id; })) return; if (NET.host || (NET.hostId && m._f !== NET.hostId)) return; /* этап 6.2: старт - только от хоста (после смены хоста старый не уведёт всех в свою гонку) */ NET.roster = m.roster; NET.coop = !!m.cm; NET.raceBots = NET.coop ? [] : netBotList(m.bots, m._f); afterRoster(); setLobbyMode(m.mode || 'run'); vsCountdown(m.seed); return; }
  if (!VS) return;
  if (m.t === 's') { VS.r = m; VS.rRecv = performance.now(); if (VS.rd === null) VS.rd = m.d; VS.lastHeard = performance.now(); return; }
  if (m.t === 'trap' && VS.role === 'guard' && Game.g) { var z = m.w - Game.g.dist; if (z > 3) Game.add({ kind: 'trap', x: (m.l - 1) * LANE, y: 0, z: z, len: 0.8, ph: 0 }); return; }
  if (m.t === 'end') { Game.vsEnd(m.w, m.r, false); return; }
  if (m.t === 'net' && VS.role === 'gegich') { VS.nets.push({ w: m.w, l: m.l, mine: false }); Game.toast('ОХРАНА КИНУЛА СЕТКУ!', '#7bdff2'); return; }
  if (m.t === 'post' && VS.role === 'gegich' && Game.g) { var pz = m.w - Game.g.dist; if (pz > 12) { Game.add({ kind: 'post', x: (m.l - 1) * LANE, y: 0, z: pz, len: 0.5, ph: 0 }); Game.toast('ОХРАНА ВЫЗВАЛА ПОСТ ВПЕРЕДИ!', '#7bdff2'); } return; }
  if (m.t === 'ketchup' && VS.role === 'guard') { ketchupScreen(); Game.toast('КЕТЧУП В ЛИЦО!', '#ff5a5f'); Snd.hit(); return; }
  if (m.t === 'hitby') { Game.vsHitConfirm(m.what); return; }
  if (m.t === 'chr') { VS.chRemote[m.i] = m.s; Game.vsResolveChallenge(m.i); return; }
  if (m.t === 'again') { NET.remoteReady = true; return; }
}
function ketchupScreen() {
  var k = $('ketchup'); k.innerHTML = '';
  for (var i = 0; i < 9; i++) { var s = document.createElement('i'); var sz = 120 + Math.random() * 220; s.style.cssText = 'left:' + (Math.random() * 90) + '%;top:' + (Math.random() * 80) + '%;width:' + sz + 'px;height:' + sz * (0.7 + Math.random() * 0.5) + 'px;transform:rotate(' + (Math.random() * 360) + 'deg)'; k.appendChild(s); }
  k.classList.remove('on'); void k.offsetWidth; k.classList.add('on');
}
function vsStats() { try { return JSON.parse(localStorage.getItem('gegich_vs') || '{}'); } catch (e) { return {}; } }
function vsStatsSave(s) { try { localStorage.setItem('gegich_vs', JSON.stringify(s)); } catch (e) {} }
function vsStatsText() { var s = vsStats(); return 'Твой онлайн-счёт · Гегичем: ' + (s.gW || 0) + ' побед / ' + (s.gL || 0) + ' пораж. · Охраной: ' + (s.oW || 0) + ' / ' + (s.oL || 0); }
function vsHostStart(swap) {
  if (!NET.host || !NET.connected) return;
  if (swap) rotateRoles();
  var seed = Math.floor(Math.random() * 1e9);
  if (!netCoopOk()) { lobbyStatus('У кого-то в комнате старая версия игры - пусть обновит (закроет и откроет игру)', '#ff5a5f'); return; } // этап 8: погони больше нет, только открытый город
  NET.coop = true; var coop = netCoopOn(); // этап 7.20: «Город вместе» - без ботов
  var nb = NET.mode === 'race' && !coop && netBotsOk() ? Math.min(NET.bots, netBotsFree()) : 0; // этап 6.5: боты-полицейские хоста
  NET.raceBots = []; for (var bi = 0; bi < nb; bi++) NET.raceBots.push({ id: 'q' + bi + Math.random().toString(36).slice(2, 9), role: 'guard', nick: 'Бот ДПС', bot: 1, by: NET.id });
  var sm = { t: 'start', seed: seed, mode: NET.mode, roster: NET.roster }; if (nb) sm.bots = NET.raceBots; if (coop) sm.cm = 1;
  netSend(sm);
  vsCountdown(seed);
}
/* этап 6.5: боты из 'start' - только от хоста, не больше 4, id как у игрока (буквы и цифры) */
function netBotList(a, by) {
  var out = []; if (!Array.isArray(a)) return out;
  a.slice(0, 4).forEach(function (x) { if (x && typeof x.id === 'string' && /^[a-z0-9]{2,16}$/.test(x.id)) out.push({ id: x.id, role: 'guard', nick: 'Бот ДПС', bot: 1, by: by }); });
  return out;
}
function vsCountdown(seed) {
  NET.botBy = {}; (NET.raceBots || []).forEach(function (x) { NET.botBy[x.id] = x.by; }); netSubPeers(); // этап 6.5
  if (NET.mode === 'race') { if (RACE.active) { if (RACE.coop && !RACE.ended) RACE.cityResults('gegich', 'shift', true); RACE.stop(); } if (NET.coop) { RACE.nextMode = 'city'; RACE.nextCoop = true; } raceCountdown(seed, NET.roster.slice().concat(NET.coop ? [] : (NET.raceBots || [])), false); return; } // этап 7.20: недосданная смена - в карман
  if (RACE.active) RACE.stop();
  ['lobby', 'vsOver', 'menu', 'over'].forEach(function (id) { $(id).classList.add('hidden'); });
  var cd = $('countdown'); cd.classList.remove('hidden');
  var n = 3, role = NET.role;
  $('cdRole').textContent = role === 'gegich' ? 'ТЫ - ГЕГИЧ. УБЕГАЙ!' : 'ТЫ - ОХРАНА. ДОГОНИ ГЕГИЧА!';
  $('cdRole').style.color = role === 'gegich' ? '#ffd23f' : '#7bdff2';
  function step() {
    $('cdNum').textContent = n > 0 ? n : 'ВПЕРЁД!';
    $('cdNum').classList.remove('pop'); void $('cdNum').offsetWidth; $('cdNum').classList.add('pop');
    Snd.start(); if (Snd.ok()) Snd.tone('square', n > 0 ? 660 : 990, Snd.ctx.currentTime, 0.18, 0.1, 5000, Snd.sfx);
    if (n <= 0) { setTimeout(function () { cd.classList.add('hidden'); Game.startVersus(seed, role); }, 350); return; }
    n--; setTimeout(step, 800);
  }
  step();
}
var CMP = false;
/* интерфейс «Протокола» рисуется в пикселях макета 956×440 и масштабируется через --k */
function uiLayout() {
  var W = window.innerWidth, H = window.innerHeight, port = H > W * 1.05, st = document.documentElement.style;
  document.body.classList.toggle('port', port);
  var k = port ? clamp(W / 400, 0.8, 1.3) : clamp(Math.min(W / 956, H / 440), 0.72, 1.45);
  var probe = document.getElementById('safeProbe'), pr = probe ? getComputedStyle(probe) : null, e = pr ? { t: parseFloat(pr.paddingTop) || 0, r: parseFloat(pr.paddingRight) || 0, b: parseFloat(pr.paddingBottom) || 0, l: parseFloat(pr.paddingLeft) || 0 } : { t: 0, r: 0, b: 0, l: 0 };
  var a = (TGA && TGA.safeAreaInset) || {}, c = (TGA && TGA.contentSafeAreaInset) || {};
  var T = Math.max(e.t, (a.top || 0) + (c.top || 0)), Rr = Math.max(e.r, (a.right || 0) + (c.right || 0)), B = Math.max(e.b, (a.bottom || 0) + (c.bottom || 0)), L = Math.max(e.l, (a.left || 0) + (c.left || 0));
  st.setProperty('--k', k.toFixed(4));
  st.setProperty('--sl', (L / k + 14).toFixed(1) + 'px'); st.setProperty('--sr', (Rr / k + 14).toFixed(1) + 'px');
  st.setProperty('--st', (T / k + 12).toFixed(1) + 'px'); st.setProperty('--sb', (B / k + 12).toFixed(1) + 'px');
  st.setProperty('--slx', L + 'px'); st.setProperty('--sbx', B + 'px');
}
function layoutMode() {
  uiLayout();
  var c = IS_TOUCH || window.innerHeight < 520 || window.innerWidth < 760;
  if (c !== CMP) { CMP = c; document.body.classList.toggle('cmp', c); var ab = document.getElementById('abil'); if (ab) Array.prototype.forEach.call(ab.children, function (b) { b.innerHTML = ''; }); }
  document.body.classList.toggle('fs', !!(document.fullscreenElement || document.webkitFullscreenElement || (TGA && TGA.isFullscreen)));
}
var TGA = null;
function tgSafe() {
  if (!TGA) return;
  var a = TGA.safeAreaInset || {}, c = TGA.contentSafeAreaInset || {}, st = document.documentElement.style;
  st.setProperty('--tgtop', ((a.top || 0) + (c.top || 0)) + 'px'); st.setProperty('--tgb', ((a.bottom || 0) + (c.bottom || 0)) + 'px');
  st.setProperty('--tgl', ((a.left || 0) + (c.left || 0)) + 'px'); st.setProperty('--tgr', ((a.right || 0) + (c.right || 0)) + 'px');
  uiLayout();
}
function tgInit() {
  var tg = window.Telegram && window.Telegram.WebApp;
  if (!tg || TGA || !tg.platform || tg.platform === 'unknown') return;
  TGA = tg; document.body.classList.add('tg');
  try { var tu = tg.initDataUnsafe && tg.initDataUnsafe.user; if (tu && tu.first_name) PROFILE.setTgName(tu.first_name); var sp = tg.initDataUnsafe && tg.initDataUnsafe.start_param; if (sp && /^[A-Za-z0-9]{5}$/.test(sp)) BOOT_ROOM = sp.toUpperCase(); } catch (e) {}
  try {
    tg.ready(); tg.expand();
    if (tg.disableVerticalSwipes) tg.disableVerticalSwipes();
    if (tg.setHeaderColor) tg.setHeaderColor('#0e0f16'); if (tg.setBackgroundColor) tg.setBackgroundColor('#0e0f16'); if (tg.setBottomBarColor) tg.setBottomBarColor('#0e0f16');
    if (tg.enableClosingConfirmation) tg.enableClosingConfirmation();
    ['safeAreaChanged', 'contentSafeAreaChanged', 'fullscreenChanged', 'viewportChanged'].forEach(function (ev) { try { tg.onEvent(ev, function () { tgSafe(); setTimeout(resize, 80); }); } catch (e) {} });
    tgSafe();
  } catch (e) {}
}
function hap(k) { if (!PREF.vibro) return; try { if (TGA && TGA.HapticFeedback) TGA.HapticFeedback.impactOccurred(k || 'light'); else if (navigator.vibrate) navigator.vibrate(k === 'heavy' ? 40 : 18); } catch (e) {} }
function goFullscreen() {
  if (TGA) { try { if (TGA.isVersionAtLeast && TGA.isVersionAtLeast('8.0') && !TGA.isFullscreen) TGA.requestFullscreen(); } catch (e) {} return; }
  if (!IS_TOUCH) return;
  var d = document.documentElement, f = d.requestFullscreen || d.webkitRequestFullscreen;
  if (!f || document.fullscreenElement || document.webkitFullscreenElement) return;
  try { var p = f.call(d, { navigationUI: 'hide' }); var lock = function () { try { screen.orientation.lock('landscape').catch(function () {}); } catch (e) {} }; if (p && p.then) p.then(lock).catch(function () {}); else lock(); } catch (e) {}
}
/* ================= ИГРА ================= */
var DISTRICTS = ['Невский проспект', 'Купчино', 'Васильевский остров', 'Дворы-колодцы', 'Дворцовый мост', 'Девяткино', 'Парнас', 'Рубинштейна', 'Петроградка', 'Крестовский'];
var LINES = ['ом-ном', 'это моё', 'ещё', '*жуёт*', 'вкусно', 'НОМ'];
var CATCH = 'Я люблю наркотики';
var OB = { babka: { h: 1.25 }, samokat: { h: 1.3 }, kassa: { h: 1.15 }, courier: { h: 1.4 }, icicle: { h: 1.1 }, barrier: { h: 1.05 }, trap: { h: 0.45 }, post: { h: 1.1 } };
var ENEMY_NAMES = { courier: 'НОВЫЙ ВРАГ: КУРЬЕР', kassa: 'НОВЫЙ ВРАГ: КАССИРША', icicle: 'НОВЫЙ ВРАГ: СОСУЛЬКИ', belaz: 'БЕЛАЗЫ! ЗАБИРАЙСЯ ПО ЛЕСТНИЦЕ', barrier: 'ОГРАЖДЕНИЕ: ПРЫГАЙ ↑', arch: 'РЕМОНТ: ПОДКАТ ↓' };
var REASONS = {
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
var $ = function (id) { return document.getElementById(id); };

var GEG, CAR, LIGHT, HEMI, GUARD;
var Game = {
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

  clearItems: function () {
    if (!this.g) return;
    for (var i = 0; i < this.g.items.length; i++) this.dropMesh(this.g.items[i]);
    this.g.items = [];
  },
  startGame: function () {
    if (VS && !this._vsStarting) { VS = null; RAND = Math.random; }
    if (!VS) updCar();
    Snd.start();
    this.clearItems();
    this.g = {
      t: 0, dist: 0, sp: 13, lane: 1, px: 0, py: 0, vy: 0, air: false, land: 0, run: 0, slide: 0, slideQ: false,
      coyote: 0, jumpBuf: 0, flipT: -1, hitT: 0, deathT: -1, chase: 3.5, guardZ: 3.5, tod: 0, todName: 'ДЕНЬ', stat: { flips: 0, slides: 0, roof: 0, powers: 0, car: 0 }, flipType: 0, flipN: 1, jumps: 0,
      fat: 0, fatMsg: false, packets: 0, eaten: 0, items: [], cursor: 18, wpos: 0, nextPower: 200, nextKeys: 330, archAt: 140, slowT: 0, stunT: 0, sprintT: 0, energy: 1, trapCd: 0,
      revives: 0, prevLane: 1, inv: 0, helmet: false, seen: {}, wasDrone: false, car: 0, kick: 0, groundY: 0,
      fx: { magnet: 0, card: 0, drone: 0, energy: 0, sneakers: 0 }, fxMax: {}, flash: 0, hurt: 0, splashT: 0, chew: 0,
      bubble: { text: CATCH, t: 2.5 }, bubbleAnchor: null, district: 0, over: false
    };
    $('toasts').innerHTML = ''; $('powers').innerHTML = ''; DeathFX.resetGegich(); $('deathTitle').classList.remove('show'); GUARD.rotation.x = 0; this._lookAt = null;
    this.banner(DISTRICTS[0]);
    this.showHint();
    camera.position.set(0, 7, 12); cam.x = 0; cam.y = 4.2;
    this.setScreen('play');
  },
  showHint: function () {
    var h = $('hint'); h.style.opacity = 1;
    h.textContent = (IS_TOUCH || window.innerWidth < 760) ? 'Свайпы ← → ↑ ↓ · двойной тап - Гегич-мобиль' : '← → полосы · ↑ прыжок-сальто · ↓ подкат · E / двойной клик - Гегич-мобиль';
    clearTimeout(this._hint); this._hint = setTimeout(function () { h.style.opacity = 0; }, 6000);
  },
  banner: function (text, lbl) { var b = $('banner'); $('bannerTxt').textContent = text; $('bannerLbl').textContent = lbl || 'РАЙОН'; b.classList.remove('show'); void b.offsetWidth; b.classList.add('show'); },
  toast: function (text, color) {
    var box = $('toasts'), d = document.createElement('div'); d.className = 'toast'; d.textContent = text; d.style.color = color || '#ffd23f';
    box.appendChild(d); while (box.children.length > 3) box.removeChild(box.firstChild);
    setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 1700);
  },
  say: function (text) { if (this.g) this.g.bubble = { text: text, t: 1.8 }; },
  flash: function (col, k) { var f = $('flash'); f.style.transition = 'none'; f.style.background = col; f.style.opacity = k || 0.45; void f.offsetWidth; f.style.transition = 'opacity .45s'; f.style.opacity = 0; },
  live: function () { var g = this.g; return g && !g.over && this.screen === 'play'; },

  move: function (d) {
    var g = this.g; if (!this.live()) return;
    var nl = Math.max(0, Math.min(2, g.lane + d));
    if (nl !== g.lane) { g.prevLane = g.lane; g.lane = nl; Snd.whoosh(); }
  },
  doJump: function () {
    var g = this.g, sup = g.fx.sneakers > 0;
    g.vy = sup ? SUPER_V : JUMP_V; g.air = true; g.coyote = 0; g.jumpBuf = 0; g.slide = 0;
    g.flipT = 0; g.jumps++; g.stat.flips++; g.flipType = sup ? 0 : [0, 1, 0, 2][g.jumps % 4]; g.flipN = sup ? 2 : 1;
    Snd.jump();
    emit('dust', g.px, g.py + 0.05, 0, '#c8d4e6', 12, 2.5, 0.45, 1);
  },
  jump: function () {
    var g = this.g; if (!this.live() || g.fx.drone > 0) return;
    if (!g.air || g.coyote > 0) this.doJump(); else g.jumpBuf = 0.2;
  },
  down: function () {
    var g = this.g; if (!this.live() || g.fx.drone > 0) return;
    if (g.air) { g.vy = Math.min(g.vy, -24); g.slideQ = true; g.jumpBuf = 0; }
    else if (g.slide <= 0) { g.slide = 0.75; g.stat.slides++; Snd.whoosh(); emit('dust', g.px, g.py + 0.05, -0.5, '#c8d4e6', 16, 3, 0.5, 0.5); }
  },
  useCar: function () {
    var g = this.g; if (!this.live()) return;
    if (VS) { this.vsAbility(0); return; }
    if (g.car > 0) return;
    if (this.cars <= 0) { this.toast('НЕТ КЛЮЧЕЙ ОТ 2104', '#aab0bc'); return; }
    this.cars--; this.saveCars();
    g.car = 30; g.fxMax.car = 30; g.kick = 1; g.carDrop = 1; g.stat.car++;
    this.flash('#ff6b6b', 0.4); this.toast('ГЕГИЧ-МОБИЛЬ!', '#ff6b6b'); this.say('би-би');
    Snd.horn();
    emit('spark', g.px, g.py + 1, 0, '#ff6b6b', 40, 6, 0.8, 3);
  },

  enemyKind: function () {
    var m = this.g.wpos, pool = [['babka', 4], ['samokat', 3]];
    if (m > 100) { pool.push(['barrier', 3]); pool.push(['arch', 3]); }
    if (m > 200) pool.push(['courier', 3]);
    if (m > 420) pool.push(['kassa', 2.5]);
    if (m > 560) pool.push(['icicle', 2]);
    var tot = 0, i; for (i = 0; i < pool.length; i++) tot += pool[i][1];
    var r = RAND() * tot;
    for (i = 0; i < pool.length; i++) { r -= pool[i][1]; if (r <= 0) return pool[i][0]; }
    return 'babka';
  },
  announce: function (kind) { var g = this.g; if (ENEMY_NAMES[kind] && !g.seen[kind]) { g.seen[kind] = true; this.toast(ENEMY_NAMES[kind], '#ff8c42'); } },
  add: function (it) {
    var k = it.kind, key;
    if (k === 'belaz') key = 'belaz_' + (it.ramp ? 1 : 0) + it.col;
    else if (k === 'coin') key = 'coin_' + it.type;
    else if (k === 'power') key = 'pw_' + it.type;
    else if (k === 'keys') key = 'pw_keys';
    else key = k;
    it.mesh = getMesh(key); this.place(it, 0);
    this.g.items.push(it); return it;
  },
  dropMesh: function (it) {
    if (!it.mesh) return;
    freeMesh(it.mesh); it.mesh = null;
  },
  makeEnemy: function (kind, l, Z, obs) {
    var it = { kind: kind, lane: l, x: (l - 1) * LANE, y: 0, z: Z, len: 0.6, ph: rndS(0, 6), vz: 0 };
    if (kind === 'samokat') it.vz = 5;
    if (kind === 'babka') it.vz = 1.1;
    if (kind === 'courier') {
      var opts = []; if (l > 0) opts.push(l - 1); if (l < 2) opts.push(l + 1);
      var freeOpts = opts.filter(function (o) { return !obs[o]; });
      var pickFrom = freeOpts.length ? freeOpts : opts;
      it.to = pickFrom[Math.floor(RAND() * pickFrom.length)]; it.vz = 1.5; it.from = l;
    }
    if (kind === 'icicle') it.y = 9;
    if (kind === 'arch' || kind === 'barrier') it.len = 0.4;
    this.announce(kind);
    return this.add(it);
  },
  makeBelaz: function (l, z, ramp) {
    var r = ramp ? RAMP : 0;
    return this.add({ kind: 'belaz', lane: l, x: (l - 1) * LANE, y: 0, z: z, ramp: r, len: r + BL, ph: rndS(0, 6), col: RAND() < 0.75 ? 0 : 1 });
  },
  pickPower: function () {
    var g = this.g, pool = [], tot = 0;
    for (var k in PWDEF) {
      if (VS) { if (k === 'drone' || k === 'pyshka') continue; pool.push(k); tot += PWDEF[k].w; continue; }
      if (k === 'helmet' && g.helmet) continue;
      if (g.fx[k] > 0) continue;
      pool.push(k); tot += PWDEF[k].w;
    }
    if (!pool.length) return null;
    var r = RAND() * tot;
    for (var i = 0; i < pool.length; i++) { r -= PWDEF[pool[i]].w; if (r <= 0) return pool[i]; }
    return pool[0];
  },
  placePickups: function (freeLanes, Z) {
    var g = this.g; if (!freeLanes.length) return;
    var fl = freeLanes[Math.floor(RAND() * freeLanes.length)];
    if (g.wpos >= g.nextPower) {
      var pt = this.pickPower();
      if (pt) { this.add({ kind: 'power', type: pt, x: (fl - 1) * LANE, y: 0, z: Z + 9, ph: 0 }); g.nextPower = g.wpos + rndS(280, 420); return; }
    }
    if (!VS && g.wpos >= g.nextKeys) { this.add({ kind: 'keys', x: (fl - 1) * LANE, y: 0, z: Z + 9, ph: 0 }); g.nextKeys = g.wpos + rndS(600, 900); }
  },
  coinTrail: function (lane, start, cnt, yfn) {
    for (var k = 0; k < cnt; k++) {
      var cz = start + k * 1.6, r = RAND(), type = r < 0.025 ? 'gold' : (r < 0.04 ? 'neest' : 'coin');
      this.add({ kind: 'coin', type: type, x: (lane - 1) * LANE, y: yfn ? yfn(cz) : 0, z: cz, ph: k * 0.5 });
    }
  },

  spawnSegment: function (Z) {
    var g = this.g, d = Math.min(1, g.wpos / 2600), k;
    if (g.wpos > g.archAt) { this.add({ kind: 'bigarch', x: 0, y: 0, z: Z + 10, len: 3.2 }); g.archAt += rndS(320, 480); }
    if (!VS && g.fx.drone > 0.8) {
      var hl = Math.floor(RAND() * 3);
      for (k = 0; k < 10; k++) {
        if (k === 5 && RAND() < 0.6) hl = clamp(hl + (RAND() < 0.5 ? -1 : 1), 0, 2);
        this.add({ kind: 'coin', type: 'coin', x: (hl - 1) * LANE, y: DRONE_Y - 0.4, z: Z + k * 1.7, ph: k * 0.5 });
      }
      return 17;
    }
    var lanes = [0, 1, 2];
    for (var s = 2; s > 0; s--) { var j = Math.floor(RAND() * (s + 1)), tmp = lanes[s]; lanes[s] = lanes[j]; lanes[j] = tmp; }
    if (g.wpos < 70) { this.coinTrail(1, Z, 8); return 16; }
    if (g.wpos > 220 && RAND() < 0.3 + 0.15 * d) return this.spawnTrains(lanes, Z, d);
    return this.spawnRow(lanes, Z, d);
  },
  spawnTrains: function (lanes, Z, d) {
    var g = this.g, nT = RAND() < 0.45 + 0.3 * d ? 2 : 1, maxLen = 0;
    for (var i = 0; i < nT; i++) {
      var l = lanes[i], cnt = 1 + Math.floor(RAND() * (d > 0.4 ? 3 : 2)), ramp = RAND() < 0.6;
      var z = Z + rndS(0, 5), z0 = z, first = true, train = [];
      for (var c = 0; c < cnt; c++) { var it = this.makeBelaz(l, z, first && ramp); train.push(it); z += it.len + 0.5; first = false; }
      this.announce('belaz');
      if (ramp) {
        this.coinTrail(l, z0 + 1.0, Math.floor((z - z0 - 1.5) / 1.6), function (cz) {
          for (var q = 0; q < train.length; q++) { var t = train[q], dd = cz - t.z; if (dd >= -0.1 && dd <= t.len + 0.6) return t.ramp && dd < t.ramp ? BH * Math.max(0, dd) / t.ramp : BH; }
          return BH;
        });
      }
      maxLen = Math.max(maxLen, z - Z);
    }
    var free = lanes.slice(nT);
    if (free.length) {
      if (RAND() < 0.5) this.makeEnemy(this.enemyKind(), free[0], Z + rndS(2, 8), {});
      else this.coinTrail(free[0], Z, 8);
    }
    this.placePickups(free, Z);
    return maxLen + rndS(6, 12) - 3 * d;
  },
  spawnRow: function (lanes, Z, d) {
    var g = this.g, k, r = RAND();
    var n = r < 0.18 + 0.32 * d ? 2 : (r < 0.85 ? 1 : 0);
    var obs = {};
    for (k = 0; k < n; k++) obs[lanes[k]] = this.enemyKind();
    if (g.wpos > 320 && n < 2 && RAND() < 0.2) { var bl = lanes[n]; this.makeBelaz(bl, Z, false); obs[bl] = 'belaz'; n++; this.announce('belaz'); }
    for (k = 0; k < 3; k++) if (obs[lanes[k]] && obs[lanes[k]] !== 'belaz') this.makeEnemy(obs[lanes[k]], lanes[k], Z, obs);
    var tl = lanes[Math.min(n, 2)], o0 = obs[lanes[0]];
    if (o0 && o0 !== 'belaz' && o0 !== 'courier' && RAND() < 0.4) tl = lanes[0];
    var ok = obs[tl];
    this.coinTrail(tl, Z - 5, 6 + Math.floor(RAND() * 6), function (cz) {
      if (!ok) return 0;
      var rel = (cz - Z) / 2.8;
      if (ok === 'arch') return 0;
      if (Math.abs(rel) < 1) return 2.2 * (1 - rel * rel);
      return 0;
    });
    var free = []; for (k = 0; k < 3; k++) if (!obs[lanes[k]] && lanes[k] !== tl) free.push(lanes[k]);
    if (!free.length) for (k = 0; k < 3; k++) if (!obs[lanes[k]]) free.push(lanes[k]);
    this.placePickups(free, Z);
    return rndS(17, 25) - 5 * d;
  },

  grant: function (type, it) {
    var g = this.g, fx = g.fx, pw = PWDEF[type];
    Snd.power(); this.flash(pw.col, 0.35); g.kick = 1; g.stat.powers++;
    emit('spark', it.x, 1.2 + g.py, 0, pw.col, 45, 7, 0.8, 3);
    if (pw.dur) { fx[type] = pw.dur; g.fxMax[type] = pw.dur; }
    if (type === 'energy') { this.toast('ЭНЕРГЕТИК! СНОСИ ВСЁ', pw.col); this.say('ЭЭЭЭ'); }
    else if (type === 'magnet') this.toast('МАГНИТ', pw.col);
    else if (type === 'card') this.toast('БОНУСНАЯ КАРТА: ПАКЕТИКИ x2', pw.col);
    else if (type === 'drone') { g.vy = 0; g.slide = 0; this.toast('ДРОН ДОСТАВКИ', pw.col); this.say('я лечу'); }
    else if (type === 'sneakers') this.toast('КРОССОВКИ: СУПЕРПРЫЖОК', pw.col);
    else if (type === 'helmet') { g.helmet = true; this.toast('КАСКА: ЗАЩИТА', pw.col); }
    else if (type === 'pyshka') { this.pyshki++; this.savePysh(); this.toast('ПЫШКА +1 (ВОСКРЕШЕНИЕ)', pw.col); }
  },
  collect: function (it) {
    var g = this.g, mult = g.fx.card > 0 ? 2 : 1;
    it.vanish = 0.16;
    var add = it.type === 'gold' ? 10 : (it.type === 'neest' ? 5 : 1);
    g.packets += add * mult; g.eaten++; g.chew = 0.35;
    Snd.coin();
    emit('spark', it.x, it.y + 0.55, -it.z, it.type === 'gold' ? '#9be564' : '#ffd23f', it.type === 'coin' ? 6 : 20, 3.5, 0.45, 1);
    flyCoin(it);
    if (it.type === 'gold') this.toast('ПАКЕТ С ПАКЕТАМИ! +' + (10 * mult), '#9be564');
    if (it.type === 'neest') { this.toast('АЧИВКА: ЧИТАТЬ НЕ ОБУЧЕН', '#7bdff2'); this.say(CATCH); }
    g.fat = Math.min(10, g.fat + 0.05 * add);
    if (g.fat >= 10 && !g.fatMsg) { g.fatMsg = true; this.toast('ГЕГИЧ РАЗЪЕЛСЯ', '#ff8c42'); this.say('я не толстый, я пухлый'); }
    if (g.eaten % 40 === 0) this.say(CATCH);
    else if (Math.random() < 0.04) this.say(LINES[Math.floor(Math.random() * LINES.length)]);
  },
  smashing: function () { return this.g.fx.energy > 0; },
  knock: function (it) {
    it.dead = true; it.fly = true; it.fvx = (it.x >= this.g.px ? 1 : -1) * rnd(5, 9); it.fvy = rnd(8, 12); it.rot = 0; it.fz = it.z;
    this.g.kick = 0.6; cam.shake = 0.3; Snd.smash();
    emit('spark', it.x, 1, -it.z, '#ffffff', 20, 6, 0.5, 2);
  },
  hit: function (it, side) {
    var g = this.g;
    if (it.kind === 'trap' || it.kind === 'post') { if (g.inv > 0) return; netSend({ t: 'hitby', what: it.kind }); it.dead = true; this.knock(it); g.slowT = it.kind === 'post' ? 1.6 : 1.3; g.hitT = 0.6; cam.shake = 0.4; Snd.hit(); this.toast(it.kind === 'post' ? 'ВЛЕТЕЛ В ПОСТ ОХРАНЫ!' : 'ПОСКОЛЬЗНУЛСЯ НА ПАКЕТЕ!', '#ffd23f'); return; }
    if (this.smashing()) { if (it.kind !== 'belaz' || !side) { this.knock(it); this.toast('БАМ', '#7CFF4F'); } return; }
    if (g.fx.drone > 0 || g.inv > 0) return;
    if (side) { this.stumble(it); return; }
    var big = it.kind === 'belaz';
    if (VS && VS.role === 'guard') {
      if (g.helmet) { g.helmet = false; g.inv = 1.3; if (!big) this.knock(it); else this.toRoof(); this.toast('КАСКА СПАСЛА', '#ff8c1a'); Snd.smash(); return; }
      if (!big) this.knock(it); else this.toRoof();
      g.stunT = 1.2; g.inv = 2.2; cam.shake = 0.6; Snd.hit(); this.toast('ОХРАННИК УПАЛ! -1.2 сек', '#ff5a5f');
      return;
    }
    if (g.car > 0) {
      g.car = 0; g.inv = 1.6; cam.shake = 0.7; this.flash('#ffb703', 0.5);
      if (!big) this.knock(it); else this.toRoof();
      emit('spark', g.px, g.py + 0.8, 0, '#ff6b6b', 40, 8, 0.8, 3); emit('spark', g.px, g.py + 0.8, 0, '#d0d4da', 30, 7, 0.8, 3); emit('smoke', g.px, g.py + 1, 0, '#777', 14, 1.5, 1.4, 1, true);
      Snd.crash(); this.toast('ЖИГА ВСЁ! ГЕГИЧ ЖИВ', '#ffb703');
      return;
    }
    if (g.helmet) { g.helmet = false; g.inv = 1.3; if (!big) this.knock(it); else this.toRoof(); this.toast('КАСКА СПАСЛА', '#ff8c1a'); Snd.smash(); return; }
    this.die(it.kind, it);
  },
  toRoof: function () { var g = this.g; g.py = BH; g.vy = 5; g.air = true; g.flipT = -1; emit('dust', g.px, g.py, 0, '#ffd27a', 16, 3, 0.5, 1); },
  stumble: function (it) {
    var g = this.g;
    g.lane = g.prevLane; g.inv = 0.7; g.hitT = 0.5; cam.shake = 0.35; Snd.hit();
    if (VS) { g.slowT = 1.0; this.toast('СПОТКНУЛСЯ!', '#ff8c42'); return; }
    var hu = $('hurt'); hu.style.transition = 'none'; hu.style.opacity = 0.6; void hu.offsetWidth; hu.style.transition = 'opacity .6s'; hu.style.opacity = 0;
    if (g.chase > 0.3) { this.die('guard', null); return; }
    g.chase = 6; this.toast('СПОТКНУЛСЯ! ОХРАНА ДОГОНЯЕТ', '#ff8c42'); this.say('ой');
  },
  die: function (kind, it) {
    var g = this.g; g.over = true; g.car = 0; g.slide = 0; Snd.die(); carBtn.classList.add('hidden');
    g.deathReason = kind; g.chaseAtDeath = g.chase > 0;
    if (VS && !VS.ended) { VS.ended = true; VS.result = { w: 'guard', r: kind }; netSend({ t: 'end', w: 'guard', r: kind }); }
    DeathFX.start(g, kind, it);
    $('hint').style.opacity = 0; $('banner').classList.remove('show');
  },
  finishDeath: function () {
    if (VS) { this.vsShowResult(); return; }
    var g = this.g, rec = g.packets > this.best;
    if (rec) { this.best = g.packets; try { localStorage.setItem('gegich_best', String(this.best)); } catch (e) {} }
    var cost = 1 << g.revives;
    $('reviveBtn').classList.toggle('hidden', this.pyshki < cost);
    $('reviveBtn').innerHTML = 'ВОСКРЕСНУТЬ <span>' + cost + ' ' + (cost === 1 ? 'пышка' : 'пышки') + ' · есть ' + this.pyshki + '</span>';
    this.setScreen('over', { reason: REASONS[g.deathReason] || 'Гегич всё.', packets: g.packets, meters: Math.floor(g.dist), time: fmt(g.t), belaz: (g.packets / 300).toFixed(3).replace('.', ','), best: this.best, rec: rec });
  },
  revive: function () {
    var g = this.g; if (!g || !g.over) return;
    var cost = 1 << g.revives; if (this.pyshki < cost) return;
    this.pyshki -= cost; this.savePysh(); g.revives++;
    var self = this;
    g.items = g.items.filter(function (it) { var kill = it.deathAnim || (it.kind !== 'coin' && it.kind !== 'power' && it.kind !== 'keys' && it.kind !== 'bigarch' && it.z < 40); if (kill) self.dropMesh(it); return !kill; });
    DeathFX.resetGegich(); $('deathTitle').classList.remove('show');
    g.over = false; g.deathT = -1; g.inv = 2.5; g.chase = 0; g.py = 0; g.vy = 0; g.air = false; g.flipT = -1; g.bubbleAnchor = null;
    GUARD.rotation.x = 0;
    g.sp = Math.min(30, 13 + g.t * 0.1);
    this.setScreen('play'); this.flash('#ff8fa3', 0.5); this.toast('ВОСКРЕС НА ПЫШКЕ!', '#ff8fa3'); this.say('я вернулся'); Snd.power();
  },
  savePysh: function () { try { localStorage.setItem('gegich_pysh', String(this.pyshki)); } catch (e) {} },
  surf: function (it) {
    var dd = -it.z;
    if (it.ramp) { if (dd < -0.05 || dd > it.len + 0.7) return -1; return dd < it.ramp ? BH * Math.max(0, dd) / it.ramp : BH; }
    if (dd < -0.15 || dd > it.len + 0.7) return -1;
    return BH;
  },

  place: function (it, t) {
    var m = it.mesh; if (!m || it.deathAnim) return;
    var R = m.refs || {};
    if (it.vanish !== undefined) {
      var gg = this.g, k = clamp(it.vanish / 0.16, 0, 1);
      m.position.set(it.x + (gg.px - it.x) * (1 - k), it.y + 0.6 + (gg.py + 1.4 - it.y - 0.6) * (1 - k), -it.z * k);
      m.scale.setScalar(0.3 + 0.9 * k); if (R.spin) R.spin[0].rotation.y += 0.6; return;
    }
    if (it.fly) { m.position.set(it.x, it.y, -it.z); m.rotation.x = it.rot; m.rotation.z = it.rot * 0.6; return; }
    if (it.kind === 'belaz') {
      m.position.set(it.x, 0, -it.z);
      if (R.light) { var b = 0.55 + 0.25 * Math.sin(t * 5 + it.ph); R.light[0].material.opacity = b; }
      return;
    }
    if (it.kind === 'coin') { m.position.set(it.x, it.y + 0.62 + Math.sin(t * 5 + it.ph) * 0.08, -it.z); R.spin[0].rotation.y = t * 3.5 + it.ph; return; }
    if (it.kind === 'power' || it.kind === 'keys') {
      m.position.set(it.x, it.y + 1.05 + Math.sin(t * 3 + it.ph) * 0.15, -it.z); R.inner[0].rotation.y = t * 2; R.inner[0].rotation.z = Math.sin(t * 2.5) * 0.2;
      R.ring[0].rotation.x = Math.PI / 2 + Math.sin(t * 2) * 0.4; R.ring[0].rotation.y = t * 1.5;
      R.ring2[0].rotation.x = Math.cos(t * 1.7) * 0.8; R.ring2[0].rotation.y = -t * 2.1;
      R.halo[0].material.opacity = 0.55 + 0.25 * Math.sin(t * 6); return;
    }
    if (it.kind === 'bigarch') { m.position.set(0, 0, -it.z); return; }
    m.position.set(it.x, 0, -it.z);
    var ph = t * 7 + it.ph;
    if (it.kind === 'babka') {
      var bob = R.bob[0]; bob.position.y = Math.abs(Math.sin(ph)) * 0.04; bob.rotation.z = Math.sin(ph) * 0.05;
      if (R.legL) { R.legL[0].rotation.x = Math.sin(ph) * 0.5; R.legR[0].rotation.x = -Math.sin(ph) * 0.5; }
      if (R.armR) { R.armR[0].rotation.x = -0.9; R.armL[0].rotation.x = -0.6 + Math.sin(ph) * 0.2; }
      if (R.cart) R.cart[0].position.y = Math.abs(Math.sin(ph * 2)) * 0.02;
      if (R.spinw) for (var w = 0; w < R.spinw.length; w++) R.spinw[w].rotation.x = t * 6;
    } else if (it.kind === 'samokat') {
      R.bob[0].rotation.z = Math.sin(t * 3 + it.ph) * 0.1; R.bob[0].position.y = 0.02;
      if (R.armL) { R.armL[0].rotation.x = -1.3; R.armR[0].rotation.x = -1.3; R.legL[0].rotation.x = 0.25; R.legR[0].rotation.x = -0.2; }
      if (R.spinw) for (var w2 = 0; w2 < R.spinw.length; w2++) R.spinw[w2].rotation.x = t * 20;
      if (R.light) R.light[0].material.opacity = 0.6 + 0.3 * Math.sin(t * 9);
    } else if (it.kind === 'courier') {
      R.bob[0].rotation.z = Math.sin(t * 2 + it.ph) * 0.06;
      if (R.legL) { R.legL[0].rotation.x = -0.9 + Math.sin(t * 9) * 0.6; R.legR[0].rotation.x = -0.9 - Math.sin(t * 9) * 0.6; R.armL[0].rotation.x = -1.1; R.armR[0].rotation.x = -1.1; }
      if (R.spinw) for (var w3 = 0; w3 < R.spinw.length; w3++) R.spinw[w3].rotation.x = t * 10;
      if (R.arrow) { R.arrow[0].visible = !it.switched && Math.floor(t * 6) % 2 === 0; R.arrow[0].rotation.y = it.to > it.from ? 0 : Math.PI; R.arrow[0].position.y = 2.6 + Math.sin(t * 8) * 0.1; }
    } else if (it.kind === 'kassa') {
      if (R.armR) { R.armR[0].rotation.x = -2.6; R.armR[0].rotation.z = 0.3 + Math.sin(t * 8) * 0.4; }
      if (R.bob) R.bob[0].rotation.y = Math.sin(t * 1.5) * 0.2;
      if (R.sign) R.sign[0].position.y = 2.3 + Math.sin(t * 3) * 0.06;
    } else if (it.kind === 'icicle') {
      R.ice[0].position.y = it.y; R.ice[0].rotation.z = it.y > 8.5 ? Math.sin(t * 30) * 0.06 : 0;
      R.ring[0].visible = it.y > 0.3; R.ring[0].material.opacity = 0.5 + 0.4 * Math.sin(t * 14); R.ring[0].scale.setScalar(1 + Math.sin(t * 14) * 0.08);
    }
    if (R.blink) { var on = Math.floor(t * 4 + it.ph) % 2 === 0; for (var q = 0; q < R.blink.length; q++) { R.blink[q].visible = on; R.blinkg[q].visible = on; } }
  },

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

  startVersus: function (seed, role) {
    var crng = seededRand(seed + 77), types = [{ id: 'coins', txt: 'КТО БОЛЬШЕ ПАКЕТИКОВ', dur: 15 }, { id: 'flips', txt: 'КТО БОЛЬШЕ САЛЬТО', dur: 15 }, { id: 'slides', txt: 'КТО БОЛЬШЕ ПОДКАТОВ', dur: 15 }, { id: 'roof', txt: 'КТО ДОЛЬШЕ ПО КРЫШАМ БЕЛАЗОВ', dur: 20 }];
    var chList = [22, 58, 95, 125].map(function (at) { var c = types[Math.floor(crng() * types.length)]; return { id: c.id, txt: c.txt, dur: c.dur, at: at }; });
    VS = { role: role, seed: seed, cd: {}, nets: [], chList: chList, chMine: {}, chRemote: {}, chDone: {}, chIdx: -1, chScore: 0, r: null, rd: null, rx: 0, ry: 0, rrun: 0, rRecv: 0, lastHeard: performance.now(), sendT: 0, ended: false, result: null, gapS: VS_START_GAP };
    RAND = seededRand(seed);
    this._vsStarting = true; this.startGame(); this._vsStarting = false;
    var g = this.g;
    g.dist = role === 'gegich' ? VS_START_GAP : 0; g.chase = 0; g.guardZ = 99; g.bubble = { text: '', t: 0 };
    GUARD.visible = true; GUARD.rotation.set(0, Math.PI, 0);
    VS.rd = role === 'gegich' ? 0 : VS_START_GAP;
    $('ketchup').classList.remove('on'); $('chal').classList.add('hidden');
    this.toast(role === 'gegich' ? 'УБЕГАЙ ОТ ОХРАНЫ!' : 'ДОГОНИ ГЕГИЧА!', role === 'gegich' ? '#ffd23f' : '#7bdff2');
    $('hint').textContent = IS_TOUCH ? 'Свайпы - бег · круглые кнопки по краям - способности' : (role === 'gegich' ? '← → ↑ ↓ бег · E ловушка · Q кетчуп · R рывок' : '← → ↑ ↓ бег · E рывок · Q сетка · R рация');
  },
  vsGap: function () { var g = this.g; if (!VS || VS.rd === null) return VS_START_GAP; return VS.role === 'gegich' ? g.dist - VS.rd : VS.rd - g.dist; },
  vsAbilityDefs: function () {
    return VS.role === 'gegich'
      ? [{ id: 'trap', key: 'E', name: 'ПАКЕТ-ЛОВУШКА', sh: 'ЛОВУШКА', ico: '🛍️', cd: 7, col: '#ffd23f' }, { id: 'ketchup', key: 'Q', name: 'КЕТЧУП В ЛИЦО', sh: 'КЕТЧУП', ico: '🍅', cd: 14, col: '#ff5a5f' }, { id: 'dash', key: 'R', name: 'РЫВОК', sh: 'РЫВОК', ico: '⚡', cd: 12, col: '#9be564' }]
      : [{ id: 'sprint', key: 'E', name: 'РЫВОК', sh: 'РЫВОК', ico: '⚡', cd: 7, col: '#7bdff2' }, { id: 'net', key: 'Q', name: 'СЕТКА', sh: 'СЕТКА', ico: '🕸️', cd: 10, col: '#c8b6ff' }, { id: 'post', key: 'R', name: 'РАЦИЯ: ПОСТ', sh: 'ПОСТ', ico: '📻', cd: 16, col: '#ff8c42' }];
  },
  vsAbility: function (idx) {
    var g = this.g, defs = this.vsAbilityDefs(), d = defs[idx || 0]; if (!d) return;
    if (VS.cd[d.id] > 0) { this.toast(d.name + ': ещё ' + Math.ceil(VS.cd[d.id]) + ' с', '#aab0bc'); return; }
    VS.cd[d.id] = d.cd;
    if (d.id === 'trap') { netSend({ t: 'trap', w: g.dist - 1.0, l: g.lane }); emit('spark', g.px, g.py + 0.4, 0.6, '#ffd23f', 18, 3, 0.5, 1); Snd.whoosh(); this.toast('ПАКЕТ-ЛОВУШКА!', '#ffd23f'); }
    else if (d.id === 'ketchup') { netSend({ t: 'ketchup' }); emit('spark', g.px, g.py + 1.4, 1, '#d62828', 30, 5, 0.6, 3); Snd.whoosh(); this.toast('КЕТЧУП-БОМБА ПОЛЕТЕЛА!', '#ff5a5f'); }
    else if (d.id === 'dash' || d.id === 'sprint') { g.sprintT = d.id === 'dash' ? 1.1 : 1.4; g.kick = 1; Snd.power(); this.flash(d.col, 0.25); this.toast('РЫВОК!', d.col); }
    else if (d.id === 'net') { netSend({ t: 'net', w: g.dist + 0.5, l: g.lane }); VS.nets.push({ w: g.dist + 0.5, l: g.lane, mine: true }); Snd.whoosh(); this.toast('СЕТКА ПОЛЕТЕЛА!', d.col); }
    else if (d.id === 'post') { var rl = VS.r ? VS.r.l : 1; netSend({ t: 'post', w: VS.rd + 45, l: rl }); Snd.honk(); this.toast('ПОСТ ОХРАНЫ ВЫЗВАН!', d.col); }
  },
  vsHitConfirm: function (what) {
    var g = this.g; if (!g) return;
    if (what === 'net') { g.stat.netHits = (g.stat.netHits || 0) + 1; this.toast('СЕТКА ПОПАЛА!', '#9be564'); }
    else if (what === 'trap') { g.stat.trapHits = (g.stat.trapHits || 0) + 1; this.toast('ОХРАННИК ПОСКОЛЬЗНУЛСЯ!', '#9be564'); }
    else if (what === 'post') { this.toast('ГЕГИЧ ВЛЕТЕЛ В ПОСТ!', '#9be564'); }
    Snd.coin();
  },
  vsNets: function (g, dt) {
    var keep = [];
    for (var i = 0; i < VS.nets.length; i++) {
      var nt = VS.nets[i];
      nt.w += ((g.sp || 13) + 20) * dt; nt.age = (nt.age || 0) + dt;
      var gegDist = VS.role === 'gegich' ? g.dist : VS.rd;
      var hit = false;
      if (nt.w >= gegDist - 0.3) {
        if (VS.role === 'gegich') {
          if (g.lane === nt.l && g.slide <= 0 && g.fx.drone <= 0 && g.inv <= 0) {
            g.slowT = 1.8; g.hitT = 0.6; cam.shake = 0.4; Snd.hit(); this.toast('НА ТЕБЕ СЕТКА! ЗАМЕДЛЕНИЕ', '#c8b6ff'); netSend({ t: 'hitby', what: 'net' });
            emit('spark', g.px, g.py + 1.2, 0, '#c8b6ff', 25, 4, 0.6, 2); hit = true;
          } else if (!nt.toasted) { nt.toasted = true; this.toast('УВЕРНУЛСЯ ОТ СЕТКИ', '#9be564'); }
        }
        if (hit || nt.w > gegDist + 6) { if (nt.mesh) nt.mesh.visible = false; NETPOOL.push(nt.mesh); continue; }
      }
      if (!nt.mesh) { nt.mesh = NETPOOL.pop() || buildNetMesh(); }
      nt.mesh.visible = true;
      nt.mesh.position.set((nt.l - 1) * LANE, 1.2 + Math.sin(nt.age * 10) * 0.1, -(nt.w - g.dist));
      nt.mesh.rotation.z = nt.age * 8; nt.mesh.rotation.x = Math.PI / 2 - 0.2;
      keep.push(nt);
    }
    VS.nets = keep;
    // предупреждение для Гегича
    if (VS.role === 'gegich') {
      var warn = VS.nets.some(function (n) { return n.l === g.lane && g.dist - n.w < 22; });
      $('netWarn').classList.toggle('on', warn);
    }
  },
  vsChallenges: function (g) {
    var CH = VS.chList, t = g.t;
    for (var i = 0; i < CH.length; i++) {
      var c = CH[i];
      if (!c.started && t >= c.at) { c.started = true; c.base = this.vsChScore(c, g); this.banner(c.txt, 'СОСТЯЗАНИЕ · ' + c.dur + ' сек'); Snd.horn(); }
      if (c.started && !c.done) {
        var my = this.vsChScore(c, g) - c.base; VS.chScore = my; VS.chIdx = i;
        var rem = c.at + c.dur - t, rs = VS.r && VS.r.ci === i ? VS.r.cs : 0;
        $('chal').classList.remove('hidden');
        $('chalT').textContent = c.txt; $('chalS').innerHTML = 'ТЫ <b>' + Math.floor(my) + '</b> : <b>' + Math.floor(rs) + '</b> СОПЕРНИК · ' + Math.max(0, Math.ceil(rem)) + ' с';
        if (rem <= 0) { c.done = true; VS.chMine[i] = my; netSend({ t: 'chr', i: i, s: my }); this.vsResolveChallenge(i); $('chal').classList.add('hidden'); }
      }
    }
  },
  vsChScore: function (c, g) { if (c.id === 'coins') return g.packets; if (c.id === 'flips') return g.stat.flips; if (c.id === 'slides') return g.stat.slides; if (c.id === 'roof') return g.stat.roof; return 0; },
  vsResolveChallenge: function (i) {
    if (!VS || VS.chMine[i] === undefined || VS.chRemote[i] === undefined || VS.chDone[i]) return;
    VS.chDone[i] = true;
    var me = VS.chMine[i], them = VS.chRemote[i], g = this.g;
    if (me > them) {
      g.stat.chWins = (g.stat.chWins || 0) + 1;
      for (var k in VS.cd) VS.cd[k] = 0; g.sprintT = 2.2; g.kick = 1;
      this.toast('СОСТЯЗАНИЕ ВЫИГРАНО! ' + Math.floor(me) + ':' + Math.floor(them), '#9be564'); setTimeout(function () { Game.toast('НАГРАДА: РЫВОК + ВСЕ СПОСОБНОСТИ', '#9be564'); }, 700);
      Snd.power(); this.flash('#9be564', 0.3);
    } else if (me < them) { this.toast('СОСТЯЗАНИЕ ПРОИГРАНО ' + Math.floor(me) + ':' + Math.floor(them), '#ff5a5f'); }
    else this.toast('НИЧЬЯ В СОСТЯЗАНИИ', '#aab0bc');
  },
  vsTick: function (g, dt, t) {
    var now = performance.now();
    for (var ck in VS.cd) if (VS.cd[ck] > 0) VS.cd[ck] -= dt;
    this.vsNets(g, dt);
    this.vsChallenges(g);
    this.checkMissions(g);
    // отправка своего состояния
    VS.sendT -= dt;
    if (VS.sendT <= 0) { VS.sendT = 1 / 15; netSend({ t: 's', d: g.dist, x: g.px, y: g.py, l: g.lane, sl: g.slide > 0 ? 1 : 0, a: g.air ? 1 : 0, ft: g.flipT, fy: g.flipType, sp: g.sp, st: g.stunT > 0 ? 1 : 0, sw: g.slowT > 0 ? 1 : 0, sr: g.sprintT > 0 ? 1 : 0, ci: VS.chIdx, cs: VS.chScore }); }
    // соперник
    var r = VS.r;
    if (r) {
      var ex = Math.min(0.3, (now - VS.rRecv) / 1000), est = r.d + r.sp * ex;
      VS.rd += (est - VS.rd) * Math.min(1, dt * 10);
      VS.rx += (r.x - VS.rx) * Math.min(1, dt * 12); VS.ry += (r.y - VS.ry) * Math.min(1, dt * 12);
      VS.rrun += dt * (7 + (r.sp || 13) * 0.42);
    } else if (VS.rd !== null) VS.rd += g.sp * dt;
    var gap = this.vsGap(); VS.gapS += (gap - VS.gapS) * Math.min(1, dt * 8);
    // свой персонаж и соперник
    if (VS.role === 'gegich') {
      this.animPlayer(g, dt, t);
      this.animRemoteGuard(g, dt, t, gap);
      if (!VS.ended && r && gap <= 1.0) { VS.ended = true; VS.result = { w: 'guard', r: 'caught' }; netSend({ t: 'end', w: 'guard', r: 'caught' }); this.die('guard', null); }
      else if (!VS.ended && (g.t >= VS_LIMIT || gap >= 80)) this.vsEnd('gegich', gap >= 80 ? 'far' : 'time', true);
    } else {
      this.animLocalGuard(g, dt, t, false);
      this.animRemoteGegich(g, dt, t, gap);
    }
    if (r && now - VS.lastHeard > 6000 && !VS.ended) { this.toast('СВЯЗЬ ПОТЕРЯНА', '#ff5a5f'); this.vsEnd(VS.role, 'disconnect', true); }
    // HUD
    var gp = clamp(gap / 40, 0, 1), bar = $('vsGapFill');
    bar.style.width = (gp * 100) + '%'; bar.style.background = gap < 6 ? '#ff5a5f' : (gap < 14 ? '#ffb703' : '#9be564');
    $('vsGapTxt').textContent = (VS.role === 'gegich' ? 'ОХРАНА СЗАДИ: ' : 'ГЕГИЧ ВПЕРЕДИ: ') + Math.max(0, gap).toFixed(1) + ' м';
    $('time').textContent = fmt(Math.max(0, VS_LIMIT - g.t));
    var defs = this.vsAbilityDefs(), btns = $('abil').children;
    for (var bi = 0; bi < 3; bi++) {
      var d = defs[bi], cdv = VS.cd[d.id] || 0, el = btns[bi];
      var txt = (CMP ? '<i>' + d.ico + '</i><b>' + d.sh + '</b>' + (cdv > 0 ? '<em>' + Math.ceil(cdv) + '</em>' : '') : '<b>' + d.name + '</b><span>' + (cdv > 0 ? Math.ceil(cdv) + ' с' : (IS_TOUCH ? 'ЖМИ!' : 'ГОТОВО · ' + d.key)) + '</span>') + '<u style="height:' + (cdv > 0 ? cdv / d.cd * 100 : 0) + '%"></u>';
      if (el.innerHTML !== txt) el.innerHTML = txt;
      el.style.borderColor = d.col; el.classList.toggle('cd', cdv > 0);
    }
    // радар
    var rg2 = clamp(gap / 45, 0, 1), me = $('radMe'), th = $('radThem');
    var myL = g.lane, thL = r ? r.l : 1;
    if (VS.role === 'gegich') { me.style.top = '6%'; th.style.top = (6 + rg2 * 86) + '%'; } else { th.style.top = '6%'; me.style.top = (6 + rg2 * 86) + '%'; }
    me.style.left = (16 + myL * 34) + '%'; th.style.left = (16 + thL * 34) + '%';
    $('radTxt').textContent = Math.max(0, gap).toFixed(0) + ' м';
  },
  vsEnd: function (winner, reason, local) {
    if (!VS) return;
    var g = this.g;
    if (local && !VS.ended) netSend({ t: 'end', w: winner, r: reason });
    if (VS.ended && !local && VS.result) return;
    VS.ended = true; VS.result = { w: winner, r: reason };
    if (VS.role === 'gegich' && reason !== 'caught' && winner === 'guard') return; // своя смерть уже идёт
    if (g && !g.over) { g.over = true; g.vsFreeze = true; }
    var self = this; setTimeout(function () { self.vsShowResult(); }, winner === 'gegich' && VS.role === 'gegich' ? 300 : 900);
    if (winner === NET.role) { Snd.power(); this.flash('#9be564', 0.4); } else Snd.die();
  },
  vsShowResult: function () {
    if (!VS || !VS.result) return;
    var res = VS.result, win = res.w === VS.role, g = this.g;
    if (!VS.counted) {
      VS.counted = true; var st = vsStats(), key = (VS.role === 'gegich' ? 'g' : 'o') + (win ? 'W' : 'L'); st[key] = (st[key] || 0) + 1; vsStatsSave(st);
      if (g && win) { g.stat.vsWin = 1; this.checkMissions(g); }
    }
    $('abil').classList.add('hidden'); $('radar').classList.add('hidden'); $('chal').classList.add('hidden'); $('netWarn').classList.remove('on');
    $('vsRec').textContent = vsStatsText();
    var titles = {
      caught: res.w === 'guard' ? 'ОХРАНА ПОЙМАЛА ГЕГИЧА' : '',
      time: 'ГЕГИЧ ПРОДЕРЖАЛСЯ ' + fmt(VS_LIMIT) + ' И СБЕЖАЛ',
      far: 'ГЕГИЧ ОТОРВАЛСЯ НА 80 МЕТРОВ',
      disconnect: 'СОПЕРНИК ОТКЛЮЧИЛСЯ'
    };
    var sub = titles[res.r] || ('ГЕГИЧ РАЗБИЛСЯ: ' + (DEATH_TITLE[res.r] || res.r));
    $('vsTitle').textContent = win ? 'ПОБЕДА!' : 'ПОРАЖЕНИЕ';
    $('vsTitle').style.color = win ? '#9be564' : '#ff5a5f';
    $('vsSub').textContent = sub;
    $('vsRole').textContent = 'Ты играл за: ' + roleName(VS.role);
    if ($('vsT')) { $('vsT').textContent = fmt(g ? Math.min(g.t, VS_LIMIT) : 0); $('vsP').textContent = g ? g.packets : 0; $('vsG').textContent = Math.max(0, VS.gapS).toFixed(1) + ' м'; }
    var canAgain = NET.connected && NET.host;
    $('vsAgain').classList.toggle('hidden', !canAgain); $('vsSwap').classList.toggle('hidden', !canAgain);
    $('vsWait').classList.toggle('hidden', canAgain || !NET.connected);
    this.screen = 'vsover';
    ['menu', 'over'].forEach(function (id) { $(id).classList.add('hidden'); });
    $('vsOver').classList.remove('hidden'); carBtn.classList.add('hidden'); $('vsBar').classList.add('hidden');
  },
  animRemoteGuard: function (g, dt, t, gap) {
    var r = VS.r || {};
    GUARD.visible = gap < 45;
    GUARD.rotation.set(0, Math.PI, 0);
    var z = Math.max(0.6, gap);
    GUARD.position.set(VS.rx, VS.ry, z);
    this.poseGuard(GUARD, VS.rrun, !!r.a, !!r.sl, !!r.st, t, !!r.sr);
  },
  animLocalGuard: function (g, dt, t, frozen) {
    GUARD.visible = true; GUARD.rotation.set(0, Math.PI, 0);
    GUARD.position.set(g.px, g.py, 0);
    var blink = g.inv > 0 && Math.floor(g.inv * 12) % 3 === 0;
    GUARD.visible = !blink;
    if (frozen) { this.poseGuard(GUARD, 0, false, false, false, t, false, true); return; }
    this.poseGuard(GUARD, g.run, g.air, g.slide > 0, g.stunT > 0, t, g.sprintT > 0);
    var lean = clamp(((g.lane - 1) * LANE - g.px) * 0.15, -0.3, 0.3); GUARD.rotation.z = -lean;
    GEG.root.visible = false;
  },
  poseGuard: function (G, run, air, slide, stun, t, sprint, cheer) {
    var Rf = G.refs, inner = G.children[0], s = Math.sin(run * (sprint ? 1.25 : 1));
    inner.rotation.set(0, 0, 0); inner.position.set(0, 0, 0);
    if (cheer) { Rf.armL[0].rotation.x = -2.9 + Math.sin(t * 10) * 0.3; Rf.armR[0].rotation.x = -2.9 - Math.sin(t * 10) * 0.3; Rf.legL[0].rotation.x = 0; Rf.legR[0].rotation.x = 0; inner.position.y = Math.abs(Math.sin(t * 6)) * 0.3; return; }
    if (stun) { inner.rotation.x = 1.4; inner.position.y = 0.25; Rf.armL[0].rotation.x = -2.6; Rf.armR[0].rotation.x = -2.6; return; }
    if (slide) { inner.rotation.x = -1.1; inner.position.y = 0.3; Rf.legL[0].rotation.x = -1.2; Rf.legR[0].rotation.x = -0.9; Rf.armL[0].rotation.x = -0.5; Rf.armR[0].rotation.x = -0.5; return; }
    if (air) { Rf.legL[0].rotation.x = 1.2; Rf.legR[0].rotation.x = 0.7; Rf.armL[0].rotation.x = -2.6; Rf.armR[0].rotation.x = -2.6; return; }
    Rf.legL[0].rotation.x = s * 0.95; Rf.legR[0].rotation.x = -s * 0.95;
    Rf.armL[0].rotation.x = -s * 0.9; Rf.armR[0].rotation.x = s * 0.9 - 0.2;
    Rf.upper[0].rotation.x = sprint ? -0.45 : -0.25;
    inner.position.y = Math.abs(Math.cos(run)) * 0.08;
  },
  animRemoteGegich: function (g, dt, t, gap) {
    var r = VS.r || {};
    var ft = (r.ft !== undefined && r.ft >= 0) ? r.ft + (performance.now() - VS.rRecv) / 1000 : -1;
    var ps = { px: VS.rx, py: VS.ry, lane: r.l === undefined ? 1 : r.l, run: VS.rrun, air: !!r.a, slide: r.sl ? 1 : 0, flipT: r.a ? ft : -1, flipType: r.fy || 0, flipN: 1, fx: { magnet: 0, card: 0, drone: 0, energy: 0, sneakers: 0 }, fat: 0, car: 0, helmet: false, land: 0, chew: 0, bubble: null, inv: 0, hitT: r.sw ? 0.3 : 0, sp: r.sp || 13, zpos: -Math.max(0.6, gap) };
    this.animPlayer(ps, dt, t);
    GEG.root.visible = gap < 60;
  },
  animGuard: function (g, dt, t, death) {
    GUARD.rotation.x = 0;
    var target = g.chase > 0 ? (death ? 1.6 : 2.4) : 16;
    g.guardZ += (target - g.guardZ) * Math.min(1, dt * (g.chase > 0 ? 2.5 : 0.8));
    GUARD.visible = g.guardZ < 15;
    if (!GUARD.visible) return;
    var side = g.lane === 2 ? -1.35 : 1.35;
    var gx = GUARD.position.x + (g.px + (death ? 0.9 : side) - GUARD.position.x) * Math.min(1, dt * 3);
    GUARD.position.set(gx, Math.max(0, death ? g.groundY : g.py * 0.6), g.guardZ);
    var R = GUARD.refs, ph = t * 13;
    if (death) ph = t * 3;
    R.legL[0].rotation.x = Math.sin(ph) * 0.9; R.legR[0].rotation.x = -Math.sin(ph) * 0.9;
    R.armL[0].rotation.x = death ? -2.5 : -Math.sin(ph) * 0.9; R.armR[0].rotation.x = death ? -0.3 : Math.sin(ph) * 0.9 - 0.4;
    R.upper[0].rotation.x = death ? 0 : -0.25; GUARD.children[0].position.y = Math.abs(Math.cos(ph)) * 0.08;
  },
  checkMissions: function (g) {
    var self = this;
    MS.cur.forEach(function (m, i) {
      if (m.done) return;
      var v = missionVal(m, g);
      if (v >= m.n) {
        m.done = true; self.cars++; self.saveCars(); Snd.power(); self.flash('#9be564', 0.3);
        self.toast('ЗАДАНИЕ: ' + m.txt + ' ✓', '#9be564'); setTimeout(function () { self.toast('+1 КЛЮЧИ ОТ 2104', '#7bdff2'); }, 600);
        MS.cur[i] = newMission(); saveMissions();
      }
    });
  },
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
  animDeath: function (g, dt) {
    var R = GEG, a = Math.min(1, g.deathT / 0.7);
    R.root.visible = true; CAR.visible = false;
    if (g.py > g.groundY) { g.py = Math.max(g.groundY, g.py - dt * 6); }
    R.root.position.set(g.px, g.py, -Math.min(1, g.deathT) * 1.2);
    R.flip.rotation.x += ((1.45) - R.flip.rotation.x) * Math.min(1, dt * 7);
    R.flip.position.y = 1.0 - a * 0.65;
    R.flip.rotation.z = Math.sin(g.deathT * 20) * 0.08 * (1 - a);
    var L = Math.min(1, dt * 8);
    for (var i = 0; i < 2; i++) {
      R.arms[i].sh.rotation.x += (-2.8 - R.arms[i].sh.rotation.x) * L; R.arms[i].sh.rotation.z += ((i ? -1 : 1) * 0.9 - R.arms[i].sh.rotation.z) * L;
      R.legs[i].hip.rotation.x += ((i ? 0.5 : 0.2) - R.legs[i].hip.rotation.x) * L; R.legs[i].knee.rotation.x += (-0.4 - R.legs[i].knee.rotation.x) * L;
    }
    R.head.rotation.y += (0 - R.head.rotation.y) * L;
    R.mouth.scale.y = 3;
  },
  animPlayer: function (g, dt, t) {
    var R = GEG, car = g.car > 0;
    R.root.visible = !car; CAR.visible = car;
    R.flip.position.y = 1.0;
    var blink = g.inv > 0 && Math.floor(g.inv * 12) % 2 === 0;
    if (car) {
      CAR.position.set(g.px, g.py + (g.carDrop || 0) * 6, 0);
      var lean = clamp(((g.lane - 1) * LANE - g.px) * 0.12, -0.25, 0.25);
      CAR.rotation.z = -lean * 0.6; CAR.rotation.y = lean * 0.6;
      CAR.rotation.x = g.air ? -0.12 : Math.sin(g.run * 1.4) * 0.012;
      CAR.position.y += g.air ? 0 : Math.abs(Math.sin(g.run * 1.4)) * 0.03;
      if (!CAR.refs) indexRefs(CAR);
      for (var w = 0; w < CAR.refs.wheel.length; w++) CAR.refs.wheel[w].rotation.x -= (g.sp || 13) * dt / 0.36;
      CAR.refs.packet[0].rotation.z = Math.sin(t * 9) * 0.05;
      CAR.visible = !(blink && g.inv > 0);
      this.bubbleAt(g, CAR.position.x, CAR.position.y + 2.4, 0);
      return;
    }
    R.root.position.set(g.px, g.py, g.zpos || 0);
    R.root.visible = !blink;
    var drone = g.fx.drone > 0, sl = g.slide > 0, air = g.air && !drone;
    var s = Math.sin(g.run), c = Math.cos(g.run);
    var pelY = 1.0, upX = 0.16, upY = 0, legA = [0, 0], kneeA = [0, 0], armX = [0, 0], armZ = [0.15, -0.15], elb = [0.3, 0.3], headX = 0;
    if (drone) {
      legA = [Math.sin(t * 3) * 0.25, -Math.sin(t * 3) * 0.25]; kneeA = [-0.4, -0.5]; armX = [-3.0, -3.0]; armZ = [-0.15, 0.15]; elb = [0.1, 0.1]; upX = 0;
    } else if (sl) {
      pelY = 0.8; upX = 1.1; legA = [1.25, 0.95]; kneeA = [-0.05, -0.75]; armX = [-0.3, -2.7]; armZ = [1.1, -0.3]; elb = [0.2, 0.6]; headX = -0.6;
    } else if (air) {
      var tuck = g.flipT >= 0 ? 1 : 0.4;
      legA = [1.0 * tuck + 0.2, 0.85 * tuck + 0.1]; kneeA = [-1.8 * tuck - 0.2, -1.8 * tuck - 0.2]; armX = [-2.4, -2.6]; armZ = [0.5, -0.5]; elb = [0.8 * tuck, 0.8 * tuck]; upX = 0.1 + 0.45 * tuck; headX = 0.2 * tuck;
    } else {
      legA = [s * 0.9, -s * 0.9];
      kneeA = [-(Math.max(0, -c) * 1.4 + 0.15), -(Math.max(0, c) * 1.4 + 0.15)];
      armX = [-s * 1.0, s * 1.0]; elb = [1.2 + s * 0.25, 1.2 - s * 0.25];
      pelY = 1.0 + Math.abs(c) * 0.08; upX = 0.22; upY = s * 0.18; headX = Math.abs(c) * 0.05;
    }
    var L = Math.min(1, dt * (air || sl ? 14 : 30));
    R.pelvis.position.y += (pelY - R.pelvis.position.y) * L;
    R.upper.rotation.x += (upX - R.upper.rotation.x) * L;
    R.upper.rotation.y += (upY - R.upper.rotation.y) * L;
    R.pelvis.rotation.y = -upY * 0.5;
    for (var i = 0; i < 2; i++) {
      R.legs[i].hip.rotation.x += (legA[i] - R.legs[i].hip.rotation.x) * L;
      R.legs[i].knee.rotation.x += (kneeA[i] - R.legs[i].knee.rotation.x) * L;
      R.legs[i].foot.rotation.x = air ? 0.4 : -R.legs[i].knee.rotation.x * 0.25;
      R.arms[i].sh.rotation.x += (armX[i] - R.arms[i].sh.rotation.x) * L;
      R.arms[i].sh.rotation.z += (armZ[i] - R.arms[i].sh.rotation.z) * L;
      R.arms[i].el.rotation.x += (elb[i] - R.arms[i].el.rotation.x) * L;
    }
    var fr = 0, fy = 0;
    if (air && g.flipT >= 0) {
      var dur = g.flipN > 1 ? 0.9 : 0.55, p = Math.min(1, g.flipT / dur), e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      var ang = e * Math.PI * 2 * g.flipN;
      if (g.flipType === 0) fr = -ang; else if (g.flipType === 2) fr = ang; else fy = ang;
    }
    R.flip.rotation.x = fr; R.flip.rotation.y = fy;
    R.model.rotation.y += ((sl ? -1.15 : 0) - R.model.rotation.y) * Math.min(1, dt * 16);
    R.flip.rotation.z = g.hitT > 0 ? Math.sin(g.hitT * 30) * 0.25 * g.hitT : 0;
    var lean = clamp(((g.lane - 1) * LANE - g.px) * 0.15, -0.3, 0.3);
    R.root.rotation.z = -lean; R.root.rotation.y = lean * 0.4;
    var land = g.land || 0;
    R.root.scale.set(1 + land * 1.2, 1 - land * 1.6, 1 + land * 1.2);
    var f = g.fat || 0;
    R.torso.scale.set(1 + f * 0.075, 1 + f * 0.02, 0.86 * (1 + f * 0.075));
    R.mouth.scale.y = g.chew > 0 ? 1 + Math.abs(Math.sin(g.chew * 30)) * 4 : 1;
    var look = (g.bubble && g.bubble.t > 0 && !air && !sl && !drone) ? Math.PI * 0.8 : 0;
    R.head.rotation.y += (look - R.head.rotation.y) * Math.min(1, dt * 8);
    R.head.rotation.x += (headX - R.head.rotation.x) * L;
    R.brows[0].rotation.z = g.hitT > 0 ? 0.4 : 0; R.brows[1].rotation.z = g.hitT > 0 ? -0.4 : 0;
    R.helmet.visible = !!g.helmet;
    R.drone.visible = drone;
    if (drone) { for (var r = 0; r < 4; r++) R.rotors[r].rotation.y += dt * 40; R.drone.position.y = 3.0 + Math.sin(t * 4) * 0.06; R.drone.rotation.z = Math.sin(t * 2) * 0.05; }
    var en = g.fx.energy > 0;
    R.aura.material.opacity += ((en ? 0.55 + 0.2 * Math.sin(t * 12) : 0) - R.aura.material.opacity) * Math.min(1, dt * 6);
    var sn = g.fx.sneakers > 0;
    for (var q = 0; q < 2; q++) R.shoes[q].material = sn ? emis('#3bd1ff', 1.2) : mat('#f8f9fa', { roughness: 0.45 });
    this.bubbleAt(g, g.px, g.py + 2.75 + (drone ? 0.6 : 0), 0);
  },
  bubbleAt: function (g, x, y, z) {
    var b = $('bubble');
    if (!g.bubble || g.bubble.t <= 0) { b.classList.remove('show'); return; }
    var v = new THREE.Vector3(x, y, z).project(camera);
    b.style.left = ((v.x + 1) / 2 * window.innerWidth) + 'px'; b.style.top = ((1 - v.y) / 2 * window.innerHeight) + 'px';
    if (b.textContent !== g.bubble.text) b.textContent = g.bubble.text;
    b.classList.add('show');
  },

  updHud: function (g) {
    var c = $('coins'), txt = String(g.packets);
    if (c.textContent !== txt) { c.textContent = txt; c.classList.add('pop'); clearTimeout(this._pop); this._pop = setTimeout(function () { c.classList.remove('pop'); }, 90); }
    c.classList.toggle('x2', g.fx.card > 0); $('coinLbl').textContent = g.fx.card > 0 ? 'ПАКЕТИКИ x2' : 'ПАКЕТИКИ';
    $('time').textContent = VS ? fmt(Math.max(0, VS_LIMIT - g.t)) : fmt(g.t); $('fatBar').classList.toggle('hidden', !!VS); $('dist').textContent = Math.floor(g.dist); $('distLbl').textContent = 'МЕТРОВ · рекорд ' + this.best;
    var hs = $('pyshCount'); var i;
    var pt = 'ПЫШКИ ×' + this.pyshki; if (hs.textContent !== pt) hs.textContent = pt;
    $('fatFill').style.width = (g.fat * 10) + '%';
    var list = [];
    if (g.car > 0) list.push(['ГЕГИЧ-МОБИЛЬ', g.car / 30, '#ff6b6b']);
    for (var k in PWDEF) if (g.fx[k] > 0) list.push([PWDEF[k].name, g.fx[k] / (g.fxMax[k] || 1), PWDEF[k].col]);
    if (g.helmet) list.push(['КАСКА', 1, PWDEF.helmet.col]);
    var box = $('powers');
    while (box.children.length < list.length) { var d = document.createElement('div'); d.className = 'pw'; d.innerHTML = '<i></i><span></span><b><u></u></b>'; box.appendChild(d); }
    while (box.children.length > list.length) box.removeChild(box.lastChild);
    for (i = 0; i < list.length; i++) {
      var el = box.children[i];
      el.children[0].style.background = list[i][2]; el.children[1].textContent = list[i][0];
      el.children[2].children[0].style.width = (clamp(list[i][1], 0, 1) * 100) + '%'; el.children[2].children[0].style.background = list[i][2];
      el.classList.toggle('low', list[i][1] < 0.2);
    }
  }
};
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
var MS = { cur: [] };
function newMission() {
  var used = MS.cur.map(function (m) { return m && m.k; }), opts = MPOOL.filter(function (p) { return used.indexOf(p.k) < 0; });
  var p = opts[Math.floor(Math.random() * opts.length)], n = p.ns[Math.floor(Math.random() * p.ns.length)];
  return { k: p.k, n: n, txt: p.txt.replace('{n}', n) };
}
function missionVal(m, g) { if (m.k === 'packets') return g.packets; if (m.k === 'dist') return g.dist; return g.stat[m.k] || 0; }
function saveMissions() { try { localStorage.setItem('gegich_missions', JSON.stringify(MS.cur.map(function (m) { return { k: m.k, n: m.n, txt: m.txt }; }))); } catch (e) {} }
function loadMissions() {
  try { var s = JSON.parse(localStorage.getItem('gegich_missions') || 'null'); if (s && s.length === 3) MS.cur = s; } catch (e) {}
  while (MS.cur.length < 3) MS.cur.push(newMission());
  saveMissions();
}
function renderMissions() {
  var g = Game.g;
  var html = '<div class="mt">ЗАДАНИЯ · награда: ключи от 2104</div>' + MS.cur.map(function (m) { m.done = false; var v = g && Game.screen === 'over' ? Math.min(m.n, Math.floor(missionVal(m, g))) : 0; return '<div class="mi"><span>' + m.txt + '</span><b><u style="width:' + (v / m.n * 100) + '%"></u></b></div>'; }).join('');
  $('missions').innerHTML = html; $('missions2').innerHTML = html;
}
function flyCoin(it) {
  var v = new THREE.Vector3(it.x, it.y + 0.6, -it.z).project(camera);
  var x = (v.x + 1) / 2 * window.innerWidth, y = (1 - v.y) / 2 * window.innerHeight;
  var d = document.createElement('div'); d.className = 'fly'; d.style.left = x + 'px'; d.style.top = y + 'px';
  document.body.appendChild(d);
  var tgt = $('coinIcon').getBoundingClientRect();
  requestAnimationFrame(function () { d.style.transform = 'translate(' + (tgt.left + 6 - x) + 'px,' + (tgt.top + 6 - y) + 'px) scale(.6)'; d.style.opacity = 0.4; });
  setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 470);
}
function updCar() { carBtn.innerHTML = '<b>ГЕГИЧ-МОБИЛЬ</b> ×' + Game.cars + '<span>двойной тап / E</span>'; carBtn.classList.toggle('empty', Game.cars <= 0); }
function raceRecText() { var s; try { s = JSON.parse(localStorage.getItem('gegich_race') || '{}'); } catch (e) { s = {}; } return 'твой счёт в гонках · за Жигу: ' + (s.gW || 0) + ' побед / ' + (s.gL || 0) + ' пораж. · за полицию: ' + (s.cW || 0) + ' / ' + (s.cL || 0); }
function showLobby() {
  $('lobbyRec').textContent = raceRecText();
  if (!$('nickIn').value) $('nickIn').value = PROFILE.name() === 'Гость' ? '' : PROFILE.name();
  ['menu', 'over', 'vsOver'].forEach(function (id) { $(id).classList.add('hidden'); });
  $('lobby').classList.remove('hidden'); $('lobbyMain').classList.remove('hidden'); $('lobbyRoom').classList.add('hidden');
  lobbyStatus(''); Game.screen = 'menu';
}
function setLobbyMode(m) {
  NET.mode = m;
  document.querySelectorAll('.msel').forEach(function (x) { x.classList.toggle('on', x.getAttribute('data-mode') === m); });
  var race = m === 'race';
  document.querySelectorAll('.rsel').forEach(function (b) { b.textContent = b.getAttribute('data-role') === 'gegich' ? (race ? 'ЖИГА' : 'ГЕГИЧ') : (race ? 'ПОЛИЦИЯ' : 'ОХРАНА'); });
  $('soloRaceBtn').classList.toggle('hidden', !race);
  if (NET.connected) renderPlayers();
}
function updSnd() { sndBtn.classList.toggle('off', !Snd.on); }

/* =====================================================================
   ГОНКА v3: БОЛЬШАЯ ОТКРЫТАЯ КАРТА - порт с причалами, центр с кольцами,
   бульвар, огромный парк с озёрами в кольцевой, окраины. Всё мелкое - ломается.
   ===================================================================== */
var RW = {
  W: 18, CW: 9, built: false, LIMX: 430, LIMZ: 268, LIM: 430, canalEnd: -141,
  GX: [-268, -200, -130, -60, 10], GZ: [-245, -165, -85, -20, 20, 85, 165, 245],
  PC: [225, 0], PR: 165, PIERS: [-205, -125, 60, 140, 215],
  boxes: [], circles: [], grid: {}, cell: 16, ramps: [], spots: [], nitroSpots: [], canSpots: [], crateSpots: [], cams: [], puddles: [], pits: [],
  shooters: [], arches: [], rounds: [], parks: [], props: [], blocks: [], parkedSpots: [], roads: [], gv: [], junc: [], lakes: [], piers: [], bridges: [], leaves: [], bridgeAng: 0
};
function rwHash(a, b) { return hash(a * 13.17 + 5.3, b * 7.71 + 220); }
var RW_TAGH = { parapet: 0.9, rail: 1.0, booth: 3.6, lamp: 5, tree: 6, fountain: 1.0, column: 30, fence: 2.2, pipe: 1.6, statue: 6, crane: 40, garage: 2.4, pole: 2.5 };

/* --- слияние геометрии --- */
function geoMerge(parts) {
  var nV = 0, nI = 0;
  parts.forEach(function (p) { nV += p.geo.attributes.position.count; nI += p.geo.index ? p.geo.index.count : p.geo.attributes.position.count; });
  var pos = new Float32Array(nV * 3), nor = new Float32Array(nV * 3), uv = new Float32Array(nV * 2), idx = new Uint32Array(nI), hasC = parts.every(function (p) { return !!p.geo.attributes.color; }), col = hasC ? new Float32Array(nV * 3) : null;
  var vo = 0, io = 0, m = new THREE.Matrix4(), nm = new THREE.Matrix3(), v = new THREE.Vector3();
  parts.forEach(function (p) {
    var g = p.geo, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, i;
    if (p.m) m.copy(p.m);
    else { m.makeRotationY(p.ry || 0); if (p.rx) m.multiply(new THREE.Matrix4().makeRotationX(p.rx)); if (p.rz) m.multiply(new THREE.Matrix4().makeRotationZ(p.rz)); m.setPosition(p.x || 0, p.y || 0, p.z || 0); }
    nm.getNormalMatrix(m);
    for (i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(m); pos[(vo + i) * 3] = v.x; pos[(vo + i) * 3 + 1] = v.y; pos[(vo + i) * 3 + 2] = v.z;
      v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); nor[(vo + i) * 3] = v.x; nor[(vo + i) * 3 + 1] = v.y; nor[(vo + i) * 3 + 2] = v.z;
      if (U) { uv[(vo + i) * 2] = U.getX(i); uv[(vo + i) * 2 + 1] = U.getY(i); }
      if (col) { var Cc = g.attributes.color; col[(vo + i) * 3] = Cc.getX(i); col[(vo + i) * 3 + 1] = Cc.getY(i); col[(vo + i) * 3 + 2] = Cc.getZ(i); }
    }
    if (g.index) for (i = 0; i < g.index.count; i++) idx[io + i] = g.index.getX(i) + vo;
    else for (i = 0; i < P.count; i++) idx[io + i] = vo + i;
    vo += P.count; io += g.index ? g.index.count : P.count;
  });
  var out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  if (col) out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  out.setIndex(new THREE.BufferAttribute(idx, 1)); out.computeBoundingSphere();
  return out;
}
function Batch() { this.list = {}; this.mats = {}; }
/* «простой» материал (без текстур, правок шейдера, прозрачности) - можно слить с такими же, отличающимися цветом */
function plainClass(m) {
  if (!(m.isMeshStandardMaterial || m.isMeshLambertMaterial) || m.isMeshPhysicalMaterial) return null;
  if (m.map || m.emissiveMap || m.normalMap || m.roughnessMap || m.metalnessMap || m.alphaMap || m.aoMap || m.lightMap || m.envMap) return null;
  if (m.transparent || m.vertexColors || m.alphaTest > 0 || m.userData.paint || m.userData.gk) return null;
  if (m.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile && !m.userData.keepPatch) return null; // 7.12: камень с текстурой - сливается по своему классу
  return [m.userData.keepPatch ? 'stone' + m.userData.sk : '', m.type, m.roughness, m.metalness, m.emissive ? m.emissive.getHexString() : '', m.emissiveIntensity, m.side, m.flatShading, m.envMapIntensity, m.fog, m.opacity].join('|');
}
var BATCH_WHITE = {};
function batchMat(m) { var c = BATCH_MATS.get(m); if (!c) { c = m.clone(); copyPatch(m, c); BATCH_MATS.set(m, c); } return c; }
function batchGeo(g) {
  var n = BATCH_GEO.get(g); if (n) return n;
  n = new THREE.BufferGeometry(); var cnt = g.attributes.position.count;
  n.setAttribute('position', g.attributes.position);
  n.setAttribute('normal', g.attributes.normal || (g.computeVertexNormals(), g.attributes.normal));
  n.setAttribute('uv', g.attributes.uv || new THREE.BufferAttribute(new Float32Array(cnt * 2), 2));
  if (g.attributes.color) n.setAttribute('color', g.attributes.color);
  if (g.index) n.setIndex(g.index); else { var ix = new Uint32Array(cnt); for (var i = 0; i < cnt; i++) ix[i] = i; n.setIndex(new THREE.BufferAttribute(ix, 1)); }
  BATCH_GEO.set(g, n); return n;
}
function batchBuild(items, material, colored) {
  var ids = new Map(), vC = 0, iC = 0;
  items.forEach(function (p) { var g = batchGeo(p.geo); if (!ids.has(g)) { ids.set(g, -1); vC += g.attributes.position.count; iC += g.index.count; } });
  var bm = new THREE.BatchedMesh(items.length, vC, iC, material);
  bm.sortObjects = false; bm.perObjectFrustumCulled = true;
  var m = new THREE.Matrix4(), t = new THREE.Matrix4();
  items.forEach(function (p) {
    var g = batchGeo(p.geo), id = ids.get(g); if (id < 0) { id = bm.addGeometry(g); ids.set(g, id); }
    if (p.m) m.copy(p.m);
    else { m.makeRotationY(p.ry || 0); if (p.rx) m.multiply(t.makeRotationX(p.rx)); if (p.rz) m.multiply(t.makeRotationZ(p.rz)); m.setPosition(p.x || 0, p.y || 0, p.z || 0); }
    var ii = bm.addInstance(id); bm.setMatrixAt(ii, m);
    if (colored) bm.setColorAt(ii, p.col);
  });
  return bm;
}
var BOXG = {};
function boxG(w, h, d) { var k = w + '_' + h + '_' + d; return BOXG[k] || (BOXG[k] = new THREE.BoxGeometry(w, h, d)); }

/* --- коллизии --- */
function rwCellKeys(x0, z0, x1, z1) { var c = RW.cell, out = []; for (var i = Math.floor(x0 / c); i <= Math.floor(x1 / c); i++) for (var j = Math.floor(z0 / c); j <= Math.floor(z1 / c); j++) out.push(i + ',' + j); return out; }
/** 11: сетка «зебр» с числовыми ключами (строится один раз из RW.xgrid; та же клетка 32 м, те же списки) */
function xgN() {
  var G = RW.xgrid; if (!G) return null;
  if (RW.xgridN && RW.xgridSrc === G) return RW.xgridN;
  var M = new Map(); for (var k in G) { var c = k.indexOf(','); M.set(rwGK(+k.slice(0, c), +k.slice(c + 1)), G[k]); }
  RW.xgridN = M; RW.xgridSrc = G; return M;
}
function rwGK(i, j) { return (i + 2048) * 4096 + (j + 2048); } // 11: числовой ключ клетки (строка «i,j» в каждом запросе - мусор)
function rwAdd(col) { var c = RW.cell; for (var i = Math.floor(col.x0 / c); i <= Math.floor(col.x1 / c); i++) for (var j = Math.floor(col.z0 / c); j <= Math.floor(col.z1 / c); j++) { var k = i + ',' + j, L = RW.grid[k]; if (!L) { L = RW.grid[k] = []; (RW.gridN || (RW.gridN = new Map())).set(rwGK(i, j), L); } L.push(col); } }
function rwBox(x0, z0, x1, z1, tag, h, plat, y0) { var b = { box: true, x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1), tag: tag || 'wall', h: h || RW_TAGH[tag] || 99, plat: !!plat, y0: y0 || 0 }; RW.boxes.push(b); rwAdd(b); return b; }
function rwCircle(x, z, r, tag, h) { var c = { box: false, x: x, z: z, r: r, x0: x - r, x1: x + r, z0: z - r, z1: z + r, tag: tag || 'pole', h: h || RW_TAGH[tag] || 99, y0: 0 }; RW.circles.push(c); rwAdd(c); return c; }
/* этап 2.5: стена-отрезок. С нормалью (nx, nz) - односторонняя (стена дома: выталкивает наружу, даже если машина
   заехала за линию на пару метров), без нормали - двусторонняя (парапет, перила, граница карты). */
function rwSeg(ax, az, bx, bz, r, tag, h, nx, nz) {
  var p = (nx || nz) ? r + 2 : r;
  var c = { box: false, seg: true, ax: ax, az: az, bx: bx, bz: bz, r: r, nx: nx || 0, nz: nz || 0, x: (ax + bx) / 2, z: (az + bz) / 2, x0: Math.min(ax, bx) - p, x1: Math.max(ax, bx) + p, z0: Math.min(az, bz) - p, z1: Math.max(az, bz) + p, tag: tag || 'wall', h: h || RW_TAGH[tag] || 99, y0: 0 };
  rwAdd(c); return c;
}
var SEGH = { nx: 0, nz: 0, pen: 0 };
/* касание круга (x, z, rad) со стеной-отрезком: нормаль выталкивания и глубина или null */
function rwSegHit(c, x, z, rad) {
  var dx = c.bx - c.ax, dz = c.bz - c.az, L2 = dx * dx + dz * dz, t = L2 > 1e-9 ? ((x - c.ax) * dx + (z - c.az) * dz) / L2 : 0, rr = rad + c.r;
  if (c.nx || c.nz) {
    var sd = (x - c.ax) * c.nx + (z - c.az) * c.nz;
    if (sd >= rr || sd < -3) return null;
    if (t >= 0 && t <= 1) { SEGH.nx = c.nx; SEGH.nz = c.nz; SEGH.pen = rr - sd; return SEGH; }
    if (sd <= 0) return null;
  }
  var tc = t < 0 ? 0 : (t > 1 ? 1 : t), ex = x - c.ax - dx * tc, ez = z - c.az - dz * tc, d2 = ex * ex + ez * ez;
  if (d2 >= rr * rr) return null;
  var d = Math.sqrt(d2);
  if (d < 1e-5) { var L = Math.sqrt(L2) || 1; ex = -dz / L; ez = dx / L; d = 1; SEGH.pen = rr; } else SEGH.pen = rr - d;
  SEGH.nx = ex / d; SEGH.nz = ez / d; return SEGH;
}
var RW_STAMP = 0;
function rwQuery(x, z, r, into) {
  RW_STAMP++; var out = into || [], G = RW.gridN, cs = RW.cell; if (into) into.length = 0; if (!G) return out;
  for (var i = Math.floor((x - r) / cs), i1 = Math.floor((x + r) / cs); i <= i1; i++) for (var k = Math.floor((z - r) / cs), k1 = Math.floor((z + r) / cs); k <= k1; k++) {
    var L = G.get(rwGK(i, k)); if (!L) continue; for (var j = 0; j < L.length; j++) { var c = L[j]; if (c._s !== RW_STAMP) { c._s = RW_STAMP; out.push(c); } } }
  return out;
}
var RWQ_B = [], RWQ_G = []; // 11: общие списки для частых проверок (дом, земля) - результат читается сразу, вложенных запросов нет
var SPB_IN = { spb: true };
function rwInBuilding(x, z, y) { if (RW.spb) { var hb = spbRoofH(RW, x, z); if (hb > 3 && y < hb && y > -0.5) return SPB_IN; } var L = rwQuery(x, z, 0.1, RWQ_B); for (var i = 0; i < L.length; i++) { var c = L[i]; if (c.box && c.h > 3 && x > c.x0 && x < c.x1 && z > c.z0 && z < c.z1 && y < c.h && y > c.y0 - 0.5) return c; } return null; }
/* видимость по прямой (дома перекрывают) */
function rwLOS(x0, y0, z0, x1, y1, z1) {
  var d = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(d / 3);
  for (var k = 1; k < n; k++) { var f = k / n, x = x0 + (x1 - x0) * f, z = z0 + (z1 - z0) * f, y = y0 + (y1 - y0) * f; if (rwInBuilding(x, z, y)) return false; }
  return true;
}
/* мир для кино-камеры (этап 4.2, render/camera.js): дома, край карты, земля, вода, видимость */
var CAMW = {
  blocked: function (x, y, z) { return Math.abs(x) > RW.LIMX + 1 || Math.abs(z) > RW.LIMZ + 1 || !!rwInBuilding(x, z, y); },
  ground: function (x, z, y) { return rwGroundH(x, z, y); },
  water: function (x, z) { return rwInWater(x, z); },
  los: function (x0, y0, z0, x1, y1, z1) { return rwLOS(x0, y0, z0, x1, y1, z1); }
};

/* --- небо --- */
function rwSky(sc) {
  var m = new THREE.ShaderMaterial({
    uniforms: { top: { value: new THREE.Color(LOOK.raceSky[0]) }, mid: { value: new THREE.Color(LOOK.raceSky[1]) }, bot: { value: new THREE.Color(LOOK.raceSky[2]) } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 mid; uniform vec3 bot; varying vec3 vP; void main(){ float h = normalize(vP).y; vec3 c = h > 0.06 ? mix(mid, top, smoothstep(0.06, 0.5, h)) : mix(bot, mid, smoothstep(-0.02, 0.06, h));' + (PBR ? SKY_STARS : '') + ' gl_FragColor = vec4(c, 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',
    side: THREE.BackSide, depthWrite: false, fog: false
  });
  var s = new THREE.Mesh(new THREE.SphereGeometry(470, 32, 16), m); s.renderOrder = -10; sc.add(s);
  var moon = new THREE.Mesh(new THREE.SphereGeometry(9, 24, 16), new THREE.MeshBasicMaterial({ color: '#fff3d6', fog: false })); moon.position.set(-160, 120, -340); s.add(moon);
  var mg = glow('#ffd9a0', 70, s, 0.45, null, true); mg.position.copy(moon.position); mg.material.fog = false;
  return s;
}

/* --- трамплин (может стоять на крыше: base) --- */
function rwRampMake(x, z, ang, len, w, h, base, col) {
  var fx = -Math.sin(ang), fz = -Math.cos(ang), r = { x: x, z: z, fx: fx, fz: fz, len: len, w: w, h: h, b: base || 0, ang: ang };
  var shape = new THREE.Shape(); shape.moveTo(-len / 2, 0); shape.lineTo(len / 2, 0); shape.lineTo(len / 2, h); shape.lineTo(-len / 2, 0);
  var geo = new THREE.ExtrudeGeometry(shape, { depth: w, bevelEnabled: false }); geo.translate(0, 0, -w / 2);
  var m = new THREE.Mesh(geo, mat(col || '#f4bd00')); m.rotation.y = Math.atan2(-fz, fx); m.position.set(x, (base || 0) + 0.02, z); m.castShadow = m.receiveShadow = true; RW.scene.add(m);
  var st = new THREE.Mesh(new THREE.PlaneGeometry(Math.hypot(len, h) * 0.96, w * 0.86), new THREE.MeshBasicMaterial({ map: cachedTex('rampst', function () { return canvasTex(128, 64, function (c) { c.fillStyle = '#f4bd00'; c.fillRect(0, 0, 128, 64); c.fillStyle = '#1d2026'; for (var k = -4; k < 12; k++) { c.beginPath(); c.moveTo(k * 16, 64); c.lineTo(k * 16 + 8, 64); c.lineTo(k * 16 + 40, 0); c.lineTo(k * 16 + 32, 0); c.fill(); } }); }) }));
  var holder = new THREE.Group(); holder.position.set(x, (base || 0) + h / 2 + 0.06, z); holder.rotation.y = Math.atan2(-fz, fx); RW.scene.add(holder);
  var tilt = new THREE.Group(); tilt.rotation.z = Math.atan2(h, len); holder.add(tilt); st.rotation.x = -Math.PI / 2; tilt.add(st);
  RW.ramps.push(r); return r;
}

/* --- обычный квартал --- */
function rwBuildingsBlock(bt, b) {
  var i = b.i, j = b.j, ins = 3, X0 = b.x0 + ins, X1 = b.x1 - ins, Z0 = b.z0 + ins, Z1 = b.z1 - ins, h0 = rwHash(i, j), al = 6, parts = [];
  if (h0 < 0.3) { var mx = (X0 + X1) / 2; parts.push([X0, Z0, mx - al / 2, Z1], [mx + al / 2, Z0, X1, Z1]); }
  else if (h0 < 0.6) { var mz = (Z0 + Z1) / 2; parts.push([X0, Z0, X1, mz - al / 2], [X0, mz + al / 2, X1, Z1]); }
  else if (h0 < 0.85) { var mx2 = (X0 + X1) / 2, mz2 = (Z0 + Z1) / 2; parts.push([X0, Z0, mx2 - al / 2, mz2 - al / 2], [mx2 + al / 2, Z0, X1, mz2 - al / 2], [X0, mz2 + al / 2, mx2 - al / 2, Z1], [mx2 + al / 2, mz2 + al / 2, X1, Z1]); }
  else parts.push([X0, Z0, X1, Z1]);
  parts.forEach(function (p, n) {
    if (rwRectHitsRound(p[0], p[1], p[2], p[3], 17)) {
      var R = rwNearRound((p[0] + p[2]) / 2, (p[1] + p[3]) / 2, 90);
      if (R) { if (Math.abs(R.x - p[0]) < Math.abs(R.x - p[2])) p[0] = Math.max(p[0], R.x + 17); else p[2] = Math.min(p[2], R.x - 17); }
      if (p[2] - p[0] < 6 || rwRectHitsRound(p[0], p[1], p[2], p[3], 17)) return;
    }
    rwHouse(bt, p, i * 7 + n, j + 3, true);
  });
  for (var q = 0; q < 3; q++) {
    var ex = rwHash(q, i * 9 + j) > 0.5, px = ex ? (rwHash(q + 1, j) > 0.5 ? b.x0 + 1.2 : b.x1 - 1.2) : b.x0 + 4 + rwHash(q, j * 3 + i) * (b.w - 8);
    var pz = ex ? b.z0 + 4 + rwHash(q + 2, i) * (b.d - 8) : (rwHash(q + 3, i) > 0.5 ? b.z0 + 1.2 : b.z1 - 1.2);
    if (!rwNearRound(px, pz, 16)) RW.props.push({ x: px, z: pz, kind: q % 3 });
  }
}
function rwHouse(bt, p, s1, s2, signs, hOver) {
  var w = p[2] - p[0], d = p[3] - p[1], cx = (p[0] + p[2]) / 2, cz = (p[1] + p[3]) / 2;
  var h = hOver || (10 + Math.floor(rwHash(s1, s2) * 6) * 2.4), fv = Math.floor(rwHash(s1 + 3, s2 * 5) * 8);
  if (FAC_RACE) bt.addC('fac', FAC_RACE, facadeGeo(w, h, d), cx, h / 2, cz, facCol(s1, s2)); else bt.add('fac' + fv, FMAT[fv], facadeGeo(w, h, d), cx, h / 2, cz);
  bt.add('roof', ROOF_M[Math.floor(rwHash(cx * 0.37 + 5, cz * 0.53) * ROOF_M.length)] || RW.mats.roof, boxG(w + 0.8, 0.5, d + 0.8), cx, h + 0.25, cz);
  bt.add('trim', RW.mats.trim, boxG(w + 0.5, 0.4, d + 0.5), cx, h - 0.4, cz);
  bt.add('trim', RW.mats.trim, boxG(w + 0.3, 0.25, d + 0.3), cx, 3.0, cz);
  if (rwHash(s1, s2 + 1) > 0.4) bt.add('chim', mat('#7a5c50'), boxG(0.8, 1.6, 0.8), cx + w * 0.25, h + 1.0, cz - d * 0.2);
  rwBox(p[0], p[1], p[2], p[3], 'building', h + 0.5, true);
  if (signs) {
    var si = Math.floor(rwHash(s1 * 3, s2 * 11) * SIGNS.length);
    if (SIGNM[si] && rwHash(s1 + 4, s2) > 0.25) {
      bt.add('sign' + si, SIGNM[si], new THREE.PlaneGeometry(Math.min(w * 0.6, 9), 1.1), cx, 3.7, p[3] + 0.06, 0);
      bt.add('sign' + si, SIGNM[si], new THREE.PlaneGeometry(Math.min(w * 0.6, 9), 1.1), cx, 3.7, p[1] - 0.06, Math.PI);
    }
  }
  return h;
}
/* --- двор-колодец с арками --- */
function rwYard(bt, b) {
  var D = 9, AW = 6.6, AH = 4.6, ns = (b.i + b.j) % 2 === 0, h = 12 + Math.floor(rwHash(b.i, b.j) * 4) * 2.4, fv = Math.floor(rwHash(b.j, b.i) * 8);
  var x0 = b.x0 + 2, x1 = b.x1 - 2, z0 = b.z0 + 2, z1 = b.z1 - 2, ax = (x0 + x1) / 2, az = (z0 + z1) / 2;
  function house(p) { if (p[2] - p[0] > 1 && p[3] - p[1] > 1) rwHouse(bt, p, b.i * 11 + Math.round(p[0]), b.j, false, h); }
  function arch(cx, cz, alongZ, outer) {
    var w = alongZ ? AW : D, d = alongZ ? D : AW;
    bt.add('fac' + fv, FMAT[fv], facadeGeo(w, h - AH, d), cx, AH + (h - AH) / 2, cz);
    bt.add('roof', ROOF_M[Math.floor(rwHash(cx * 0.37 + 5, cz * 0.53) * ROOF_M.length)] || RW.mats.roof, boxG(w + 0.8, 0.5, d + 0.8), cx, h + 0.25, cz);
    bt.add('archin', mat('#3a3440'), boxG(w - 0.2, 0.3, d - 0.2), cx, AH - 0.1, cz);
    rwBox(cx - w / 2, cz - d / 2, cx + w / 2, cz + d / 2, 'archtop', h + 0.5, true, AH);
    RW.arches.push({ x: cx, z: cz, alongZ: alongZ, w: w, d: d, gx: alongZ ? cx : outer, gz: alongZ ? outer : cz });
  }
  if (ns) {
    house([x0, z0, ax - AW / 2, z0 + D]); house([ax + AW / 2, z0, x1, z0 + D]); arch(ax, z0 + D / 2, true, z0 + 0.4);
    house([x0, z1 - D, ax - AW / 2, z1]); house([ax + AW / 2, z1 - D, x1, z1]); arch(ax, z1 - D / 2, true, z1 - 0.4);
    house([x0, z0 + D, x0 + D, z1 - D]); house([x1 - D, z0 + D, x1, z1 - D]);
  } else {
    house([x0, z0, x0 + D, az - AW / 2]); house([x0, az + AW / 2, x0 + D, z1]); arch(x0 + D / 2, az, false, x0 + 0.4);
    house([x1 - D, z0, x1, az - AW / 2]); house([x1 - D, az + AW / 2, x1, z1]); arch(x1 - D / 2, az, false, x1 - 0.4);
    house([x0 + D, z0, x1 - D, z0 + D]); house([x0 + D, z1 - D, x1 - D, z1]);
  }
  var ix0 = x0 + D, ix1 = x1 - D, iz0 = z0 + D, iz1 = z1 - D;
  if (ix1 - ix0 > 12 && iz1 - iz0 > 12) {
    var gm = mat('#7d8a96');
    for (var g = 0; g < 3; g++) { var gx = ix0 + 1 + g * 3.4, gz = iz0 + 2.6; rbox(3.2, 2.4, 4.2, 0.15, gm, gx + 1.6, 1.2, gz, RW.scene); rwBox(gx, gz - 2.1, gx + 3.2, gz + 2.1, 'garage', 2.4, true); }
    var sw = mat('#e63946'); rbox(0.15, 2.4, 0.15, 0.05, sw, ix1 - 3, 1.2, iz1 - 4, RW.scene); rbox(0.15, 2.4, 0.15, 0.05, sw, ix1 - 3, 1.2, iz1 - 1.6, RW.scene); rbox(0.15, 0.15, 2.6, 0.05, sw, ix1 - 3, 2.4, iz1 - 2.8, RW.scene);
    rwCircle(ix1 - 3, iz1 - 2.8, 1.3, 'pole', 2.5);
    for (var q = 0; q < 4; q++) RW.props.push({ x: ix0 + 2 + q * 1.4, z: iz1 - 1.5, kind: q % 2 ? 0 : 3 });
    RW.crateSpots.push([(ix0 + ix1) / 2, (iz0 + iz1) / 2]);
    RW.shooters.push({ x: ix1 - 2, z: iz0 + 2, y: 0 });
  }
}
/* --- паркинг с выездом на крышу --- */
function rwGarage(bt, b) {
  var top = 6, px0 = b.x0 + 3, px1 = b.x1 - 3, pz0 = b.z0 + 5, pz1 = b.z0 + 23, gm = mat('#8a8f98'), dark = mat('#4a4f58');
  bt.add('garage', gm, boxG(px1 - px0, top, pz1 - pz0), (px0 + px1) / 2, top / 2, (pz0 + pz1) / 2);
  for (var f = 0; f < 2; f++) bt.add('gstrip', dark, boxG(px1 - px0 + 0.1, 0.9, pz1 - pz0 + 0.1), (px0 + px1) / 2, 1.5 + f * 2.6, (pz0 + pz1) / 2);
  bt.add('groof', mat('#55585f'), boxG(px1 - px0, 0.1, pz1 - pz0), (px0 + px1) / 2, top + 0.05, (pz0 + pz1) / 2);
  for (var m = px0 + 10; m < px1 - 2; m += 4) bt.add('mark', RW.mats.white, boxG(0.15, 0.02, 4), m, top + 0.11, pz1 - 3);
  rwBox(px0, pz0, px1, pz1, 'building', top, true);
  var lbl = new THREE.Mesh(new THREE.PlaneGeometry(10, 1.6), new THREE.MeshBasicMaterial({ map: textTex(['ПАРКИНГ · ЗАЕЗД НА КРЫШУ'], '#1f4fd1', '#ffffff', 512, 96, 36) })); lbl.position.set((px0 + px1) / 2 + 6, 4.6, pz1 + 0.06); RW.scene.add(lbl);
  rwRampMake(px0 + 4, (pz1 + b.z1) / 2 + 3, 0, b.z1 - pz1 + 6, 6.5, top, 0, '#9aa0a8');
  bt.add('rrail', mat('#e63946'), boxG(0.25, 0.6, pz1 - pz0), px1 - 0.1, top + 0.3, (pz0 + pz1) / 2);
  rwRampMake((px0 + px1) / 2 + 6, pz0 + 3.2, 0, 6, 5, 1.7, top, '#ff8c42');
  var kick = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.2), new THREE.MeshBasicMaterial({ map: textTex(['ПРЫГАЙ ЧЕРЕЗ КАНАЛ!'], '#ff8c42', '#1d2026', 512, 64, 34), side: THREE.DoubleSide })); kick.position.set((px0 + px1) / 2 + 6, top + 3.4, pz0 + 7); RW.scene.add(kick);
  RW.spots.push([(px0 + px1) / 2 - 8, (pz0 + pz1) / 2, top]);
  RW.shooters.push({ x: px1 - 3, z: pz1 - 2, y: top });
  RW.crateSpots.push([px1 - 6, (pz0 + pz1) / 2, top]);
  for (var c = 0; c < 3; c++) RW.parkedSpots.push([px0 + 16 + c * 4.2, b.z1 - 5, Math.PI]);
}
/* --- стройка --- */
function rwConstruction(bt, b) {
  var fence = mat('#2f6b3a'), pipeM = mat('#c75b39'), conc = mat('#a7a29a');
  var x0 = b.x0 + 1, x1 = b.x1 - 1, z0 = b.z0 + 1, z1 = b.z1 - 1, gx = (x0 + x1) / 2, gz = (z0 + z1) / 2;
  function fenceSeg(ax, az, bx2, bz2) { var w = Math.abs(bx2 - ax) || 0.2, d = Math.abs(bz2 - az) || 0.2; bt.add('fence', fence, boxG(w, 2.2, d), (ax + bx2) / 2, 1.1, (az + bz2) / 2); rwBox(ax - 0.1, az - 0.1, bx2 + 0.1, bz2 + 0.1, 'fence'); }
  fenceSeg(x0, z0, gx - 7, z0); fenceSeg(gx + 7, z0, x1, z0); fenceSeg(x0, z1, gx - 7, z1); fenceSeg(gx + 7, z1, x1, z1); fenceSeg(x0, z0, x0, z1); fenceSeg(x1, z0, x1, gz - 7); fenceSeg(x1, gz + 7, x1, z1);
  var sign = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.4), new THREE.MeshBasicMaterial({ map: textTex(['СТРОЙКА · ЖК «ГЕГИЧ-ПАРК»'], '#ffd23f', '#1d2026', 512, 80, 34), side: THREE.DoubleSide })); sign.position.set(x0 + 12, 2.9, z0 - 0.1); RW.scene.add(sign);
  var sx0 = x0 + 4, sx1 = x0 + 26, sz0 = z1 - 22, sz1 = z1 - 4, top = 3.2;
  bt.add('slabC', conc, boxG(sx1 - sx0, 0.6, sz1 - sz0), (sx0 + sx1) / 2, top - 0.3, (sz0 + sz1) / 2);
  for (var cx = sx0 + 1; cx <= sx1 - 1; cx += 6.6) for (var cz = sz0 + 1; cz <= sz1 - 1; cz += 5.6) { bt.add('colC', conc, boxG(0.7, top - 0.6, 0.7), cx, (top - 0.6) / 2, cz); bt.add('colC', conc, boxG(0.6, 3, 0.6), cx, top + 1.5, cz); rwCircle(cx, cz, 0.5, 'pole', top - 0.6); }
  rwBox(sx0, sz0, sx1, sz1, 'slab', top, true, top - 0.6);
  rwRampMake(sx1 + 4.5, (sz0 + sz1) / 2, Math.PI / 2, 9, 5, top, 0, '#b08850');
  RW.spots.push([(sx0 + sx1) / 2, (sz0 + sz1) / 2, top]);
  RW.shooters.push({ x: sx0 + 3, z: sz0 + 3, y: top });
  rwRampMake(x1 - 12, gz - 8, Math.PI / 2, 7, 5, 1.6, 0, '#d9b36c'); rwRampMake(x1 - 19, gz - 8, -Math.PI / 2, 7, 5, 1.6, 0, '#d9b36c');
  for (var p = 0; p < 4; p++) { var pp = mesh(CylG(0.55, 0.55, 7, 14), pipeM, x1 - 15, 0.55 + (p > 2 ? 1 : 0), z0 + 5 + p * 1.15, RW.scene); pp.rotation.z = Math.PI / 2; }
  rwBox(x1 - 18.5, z0 + 4.4, x1 - 11.5, z0 + 9.2, 'pipe', 1.6);
  var cr = mat('#ffcc00'); bt.add('crane', cr, boxG(1.6, 30, 1.6), gx + 4, 15, gz + 2); bt.add('crane', cr, boxG(26, 1.2, 1.2), gx + 10, 29.5, gz + 2); bt.add('crane', mat('#33363d'), boxG(3, 2, 3), gx + 4, 31, gz + 2);
  bt.add('crane', mat('#5a5f69'), boxG(3, 1.5, 3), gx + 4, 0.75, gz + 2); rwBox(gx + 2.5, gz + 0.5, gx + 5.5, gz + 3.5, 'crane');
  mesh(CylG(0.04, 0.04, 14, 6), mat('#222'), gx + 18, 22, gz + 2, RW.scene); mesh(RBox(1.6, 1.2, 1.6, 0.1), mat('#7a5c50'), gx + 18, 14.5, gz + 2, RW.scene);
  for (var q = 0; q < 8; q++) RW.props.push({ x: x0 + 30 + (q % 4) * 2.2, z: z0 + 8 + Math.floor(q / 4) * 3, kind: q % 2 ? 3 : 1 });
  RW.crateSpots.push([gx + 8, gz + 10]);
}
/* --- рынок --- */
function rwMarket(bt, b) {
  var cols = ['#e63946', '#2a9d8f', '#f4a261', '#3d5a80', '#e9c46a'];
  for (var r = 0; r < 3; r++) for (var c = 0; c < 4; c++) {
    var x = b.x0 + 7 + c * ((b.w - 14) / 3), z = b.z0 + 8 + r * ((b.d - 16) / 2), col = cols[(r * 4 + c) % cols.length];
    bt.add('awn' + col, mat(col), boxG(4.2, 0.12, 3), x, 2.6, z, 0, 0, 0.12);
    for (var k = 0; k < 4; k++) bt.add('mpost', mat('#555555'), CylG(0.05, 0.05, 2.6, 6), x + (k % 2 ? 1.9 : -1.9), 1.3, z + (k > 1 ? 1.3 : -1.3));
    RW.props.push({ x: x - 1, z: z, kind: 2 }, { x: x + 1, z: z, kind: 2 }, { x: x, z: z + 0.9, kind: 3 });
  }
  var sign = new THREE.Mesh(new THREE.PlaneGeometry(10, 1.6), new THREE.MeshBasicMaterial({ map: textTex(['РЫНОК «У ВАСИ»'], '#e63946', '#ffffff', 512, 80, 40), side: THREE.DoubleSide })); sign.position.set(b.cx, 4.2, b.z1 - 0.5);
  RW.scene.add(sign); bt.add('mpost', mat('#555555'), CylG(0.12, 0.12, 4, 8), b.cx - 5, 2, b.z1 - 0.5); bt.add('mpost', mat('#555555'), CylG(0.12, 0.12, 4, 8), b.cx + 5, 2, b.z1 - 0.5);
  RW.shooters.push({ x: b.x1 - 3, z: b.z0 + 3, y: 0 }); RW.crateSpots.push([b.cx, b.cz]);
}
function rwPark(bt, b) {
  var cx = b.cx, cz = b.cz, i = b.i, j = b.j;
  bt.add('path', mat('#c8b48e'), boxG(b.w - 2, 0.16, 5), cx, 0.08, cz); bt.add('path', mat('#c8b48e'), boxG(5, 0.16, b.d - 2), cx, 0.08, cz);
  var trees = [];
  for (var n = 0; n < 22; n++) {
    var tx = b.x0 + 3 + rwHash(n, i * 31 + j) * (b.w - 6), tz = b.z0 + 3 + rwHash(n + 50, j * 17 + i) * (b.d - 6);
    if (Math.abs(tx - cx) < 5 || Math.abs(tz - cz) < 5 || rwNearRound(tx, tz, 17)) continue;
    trees.push([tx, tz, 0.8 + rwHash(n, 9) * 0.5]);
  }
  trees.forEach(function (t) { RW.props.push({ x: t[0], z: t[1], kind: 'tree', s: t[2] }); });
  if ((i + j) % 2 === 0) {
    var fm = mat('#a7a29a');
    mesh(CylG(3, 3.2, 0.7, 28), fm, cx, 0.35, cz, RW.scene); mesh(CylG(2.6, 2.6, 0.1, 28), new THREE.MeshPhongMaterial({ color: '#4fa3d8', emissive: '#103a5a', shininess: 80 }), cx, 0.66, cz, RW.scene);
    mesh(CylG(0.4, 0.6, 2.2, 14), fm, cx, 1.4, cz, RW.scene); mesh(SphG(0.7, 16, 10), mat('#d8c46a', { emissive: '#4a3a00', emissiveIntensity: 0.4 }), cx, 2.7, cz, RW.scene);
    rwCircle(cx, cz, 3.2, 'fountain');
  } else rwRampMake(cx, cz + 0.001, (i % 2) ? 0 : Math.PI / 2, 9, 4.6, 1.9);
  var o = Math.min(b.w, b.d) / 2 - 8;
  rwRampMake(cx + o, cz, -Math.PI / 2, 7, 4.4, 1.7); rwRampMake(cx - o, cz, Math.PI / 2, 7, 4.4, 1.7);
  rwRampMake(cx, cz - o, 0, 7, 4.4, 1.7); rwRampMake(cx, cz + o, Math.PI, 7, 4.4, 1.7);
  RW.crateSpots.push([cx + 8, cz + 8]);
}
function rwSquare(bt, b) {
  var cx = b.cx, cz = b.cz, st = mat('#9b8778'), gold = mat('#e7b53c', { emissive: '#5a3c00', emissiveIntensity: 0.5 });
  mesh(CylG(3.2, 3.6, 2.4, 8), st, cx, 1.2, cz, RW.scene); mesh(CylG(1.1, 1.3, 22, 24), mat('#b5463d'), cx, 13.4, cz, RW.scene);
  mesh(CylG(1.6, 1.3, 1.4, 16), st, cx, 25, cz, RW.scene); mesh(CylG(0.5, 0.8, 1.6, 12), gold, cx, 26.5, cz, RW.scene); mesh(SphG(0.6, 14, 10), gold, cx, 27.8, cz, RW.scene);
  mesh(RBox(0.25, 2.2, 0.25, 0.08), gold, cx, 29.4, cz, RW.scene); mesh(RBox(1.2, 0.25, 0.25, 0.08), gold, cx, 29.8, cz, RW.scene);
  rwCircle(cx, cz, 3.6, 'column');
  for (var r = 6; r < 18; r += 4) { var ring = new THREE.Mesh(new THREE.RingGeometry(r, r + 0.4, 48), mat('#8d7b68')); ring.rotation.x = -Math.PI / 2; ring.position.set(cx, 0.15, cz); RW.scene.add(ring); }
  rwRampMake(cx, cz + 12, Math.PI, 8, 5, 2.2); rwRampMake(cx, cz - 12, 0, 8, 5, 2.2);
  RW.shooters.push({ x: b.x0 + 3, z: b.z1 - 3, y: 0 });
}
function rwAdmiralty(bt, b) {
  var yel = mat('#e8c26a'), white = mat('#f4efe4'), gold = mat('#e7b53c', { emissive: '#6a4800', emissiveIntensity: 0.6 });
  var cx = b.cx, w = b.w - 4, d = 12, h = 12, z = b.z0 + 4 + d / 2;
  rbox(w, h, d, 0.3, yel, cx, h / 2, z, RW.scene); rbox(w + 1, 0.8, d + 1, 0.2, white, cx, h + 0.4, z, RW.scene);
  for (var k = -Math.floor(w / 4.4); k <= Math.floor(w / 4.4); k++) mesh(CylG(0.35, 0.35, 8, 12), white, cx + k * 2.2, 4.4, z + d / 2 + 0.6, RW.scene);
  rbox(8, 10, 8, 0.3, yel, cx, h + 5, z, RW.scene); rbox(8.8, 0.8, 8.8, 0.2, white, cx, h + 10.4, z, RW.scene);
  mesh(CylG(2.6, 3.4, 4, 8), gold, cx, h + 12.8, z, RW.scene); mesh(ConeG(1.4, 22), gold, cx, h + 25.8, z, RW.scene); mesh(SphG(0.8, 12, 8), gold, cx, h + 37.2, z, RW.scene);
  rwBox(cx - w / 2, z - d / 2, cx + w / 2, z + d / 2, 'building', h + 0.8, true);
  rbox(w, 0.2, b.z1 - z - d / 2 - 2, 0.05, mat('#4f8a3c'), cx, 0.18, (z + d / 2 + b.z1) / 2, RW.scene);
  RW.shooters.push({ x: b.x1 - 3, z: b.z1 - 3, y: 0 });
}
function rwRoundabouts(bt) {
  RW.rounds.forEach(function (R) {
    bt.add('rgrass', mat('#4f8a3c'), new THREE.CylinderGeometry(R.r, R.r + 0.3, 0.4, 32), R.x, 0.2, R.z);
    var ring = new THREE.Mesh(new THREE.RingGeometry(10.2, 10.45, 56), RW.mats.white); ring.rotation.x = -Math.PI / 2; ring.position.set(R.x, 0.014, R.z); RW.scene.add(ring);
    var gold = mat('#e7b53c', { emissive: '#6a4800', emissiveIntensity: 0.6 });
    mesh(CylG(1.6, 2, 2.4, 12), mat('#9b8778'), R.x, 1.4, R.z, RW.scene);
    if (R.kind === 'pyshka') { var t = mesh(TorG(1.6, 0.8), gold, R.x, 5, R.z, RW.scene); t.rotation.y = 0.6; var lb = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.6), new THREE.MeshBasicMaterial({ map: textTex(['ПЫШКА ВЕЧНА'], '#3a2a10', '#ffd23f', 256, 48, 26) })); lb.position.set(R.x, 1.5, R.z + 2.05); RW.scene.add(lb); }
    else { var z = mergeModel(buildCar(false), null); z.traverse(function (o) { if (o.isMesh) o.material = gold; }); z.scale.setScalar(0.75); z.position.set(R.x, 3.2, R.z); z.rotation.set(-0.35, 0.8, 0); RW.scene.add(z); }
    rwCircle(R.x, R.z, R.r + 0.4, 'statue');
  });
}
/* ---------- вода и земля ---------- */
function rwCoast(z) { return -335 + 8 * Math.sin(z * 0.035) + 5 * Math.sin(z * 0.011 + 1); }
function rwInWater(x, z) {
  if (RW.spanOn) { var sg = spanGround(RW.spans, x, z); if (sg && sg.gap) return true; }
  if (RW.spb) return spbInWater(RW, x, z);
  var i;
  for (i = 0; i < RW.piers.length; i++) { var p = RW.piers[i]; if (x > p.x0 && x < p.x1 && Math.abs(z - p.z) < p.w / 2) return false; }
  if (x < rwCoast(z)) return true;
  if (Math.abs(z) < RW.CW && x < RW.canalEnd) { for (i = 0; i < RW.bridges.length; i++) if (Math.abs(x - RW.bridges[i].x) < RW.bridges[i].w / 2) return false; return true; }
  for (i = 0; i < RW.lakes.length; i++) { var L = RW.lakes[i], dx = (x - L.x) / L.rx, dz = (z - L.z) / L.rz; if (dx * dx + dz * dz < 1) return !(L.isl && Math.hypot(x - L.x, z - L.z) < L.isl); }
  return false;
}
/** Уровень земли без построек и трамплинов: в Петербурге тротуар выше проезжей части на бордюр. */
function rwBaseY(x, z) { return RW.spb ? spbBase(RW, x, z) : 0; }
function rwGroundH(x, z, y) {
  var i, yy = y === undefined ? 0 : y;
  if (RW.spanOn) { var sg = spanGround(RW.spans, x, z); if (sg) { if (sg.gap) return -1.3; return sg.steep && yy < 0.3 && sg.h > 0.15 ? sg.h + 3 : sg.h; } } // этап 5.4: крыло разводного моста или Нева между крыльями
  var h = RW.spb ? spbBase(RW, x, z) : 0; // Петербург: тротуары и дворы на бордюр выше
  for (i = 0; i < RW.ramps.length; i++) {
    var r = RW.ramps[i], dx = x - r.x, dz = z - r.z;
    if (dx * dx + dz * dz > r.len * r.len) continue;
    var al = dx * r.fx + dz * r.fz, sd = dx * r.fz - dz * r.fx;
    if (Math.abs(sd) < r.w / 2 && al > -r.len / 2 && al < r.len / 2) { if (r.b && yy < r.b - 0.8) continue; h = Math.max(h, r.b + r.h * (al + r.len / 2) / r.len); }
  }
  var L = rwQuery(x, z, 0.1, RWQ_G);
  for (i = 0; i < L.length; i++) { var c = L[i]; if (c.plat && c.box && x > c.x0 && x < c.x1 && z > c.z0 && z < c.z1 && yy >= c.h - 0.8) h = Math.max(h, c.h); }
  if (RW.spb) { var hb = spbRoofH(RW, x, z); if (hb > h && yy >= hb - 0.8) h = hb; } // крыши Петербурга
  if (h < 0.01 && rwInWater(x, z)) h = -1.3;
  return h;
}
function rwBridgeClosed() { return false; }
function rwBridgeAngle() { return 0; }
function rwNearRound(x, z, r) { for (var i = 0; i < RW.rounds.length; i++) if (Math.hypot(x - RW.rounds[i].x, z - RW.rounds[i].z) < r) return RW.rounds[i]; return null; }
function rwRectHitsRound(x0, z0, x1, z1, r) { for (var i = 0; i < RW.rounds.length; i++) { var R = RW.rounds[i], qx = clamp(R.x, x0, x1), qz = clamp(R.z, z0, z1); if (Math.hypot(R.x - qx, R.z - qz) < r) return true; } return false; }
function rwIsRoundNode() { return false; }
/* совместимость со старой сеткой */
function rwLX(i) { return RW.GX[clamp(i, 0, RW.GX.length - 1)]; }
function rwLZ(j) { return RW.GZ[clamp(j, 0, RW.GZ.length - 1)]; }

/* ---------- дорожный граф ---------- */
function rwRoad(pts, w, kind, closed) { var r = { pts: pts, w: w, kind: kind || 'st', closed: !!closed }; RW.roads.push(r); return r; }
function rwRingPt(a, R) { R = R || RW.PR; return [RW.PC[0] + Math.cos(a) * R, RW.PC[1] + Math.sin(a) * R]; }
function rwLoopR(a) { return 85 + 20 * Math.sin(4 * a); }
function rwNormA(a) { a %= Math.PI * 2; if (a < 0) a += Math.PI * 2; return a; }
function rwDensify(P, closed, step) {
  var out = [], n = P.length, m = closed ? n : n - 1;
  for (var i = 0; i < m; i++) { var a = P[i], b = P[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(1, Math.ceil(L / step)); for (var s = 0; s < k; s++) out.push([a[0] + (b[0] - a[0]) * s / k, a[1] + (b[1] - a[1]) * s / k]); }
  if (!closed) out.push(P[n - 1]);
  return out;
}
function rwLayout() {
  var GX = RW.GX, GZ = RW.GZ, k;
  var a85 = Math.atan2(-85, -Math.sqrt(RW.PR * RW.PR - 85 * 85));
  RW.SPOKES = [22.5, 112.5, 202.5, 292.5].map(function (d) { return d * Math.PI / 180; });
  GX.forEach(function (x, i) {
    var zs = GZ.slice(); if (i === 0) zs = zs.concat(RW.PIERS); if (x === 10) zs.push(0);
    zs.sort(function (a, b) { return a - b; });
    rwRoad(zs.map(function (z) { return [x, z]; }), i === 0 ? 16 : (x === 10 ? 22 : 18), i === 0 ? 'quay' : (x === 10 ? 'ave' : 'st'));
  });
  GZ.forEach(function (z) {
    var xs = GX.slice(); if (Math.abs(z) === 245) xs.push(225, 410);
    var pts = xs.map(function (x) { return [x, z]; });
    if (Math.abs(z) === 85) pts.push(rwRingPt(z < 0 ? a85 : -a85));
    rwRoad(pts, 18, 'st');
  });
  var ja = [Math.PI, a85, -a85, -Math.PI / 2, Math.PI / 2, 0].concat(RW.SPOKES).map(rwNormA), angs = ja.slice();
  for (k = 0; k < 90; k++) { var a = k * Math.PI * 2 / 90; if (!ja.some(function (b) { var d = Math.abs(a - b); return Math.min(d, Math.PI * 2 - d) < 0.035; })) angs.push(a); }
  angs.sort(function (a, b) { return a - b; });
  rwRoad(angs.map(function (a) { return rwRingPt(a); }), 20, 'ring', true);
  var la = RW.SPOKES.map(rwNormA); for (k = 0; k < 120; k++) { var b2 = k * Math.PI * 2 / 120; if (!la.some(function (b) { var d = Math.abs(b2 - b); return Math.min(d, Math.PI * 2 - d) < 0.026; })) la.push(b2); }
  la.sort(function (a, b) { return a - b; });
  rwRoad(la.map(function (a) { return rwRingPt(a, rwLoopR(a)); }), 12, 'park', true);
  RW.SPOKES.forEach(function (a) { rwRoad([rwRingPt(a, rwLoopR(a)), rwRingPt(a)], 11, 'park'); });
  rwRoad([[10, 0], rwRingPt(Math.PI)], 18, 'st');
  rwRoad([rwRingPt(-Math.PI / 2), [225, -245]], 18, 'st'); rwRoad([rwRingPt(Math.PI / 2), [225, 245]], 18, 'st');
  rwRoad([rwRingPt(0), [410, 0]], 18, 'st'); rwRoad([[410, -245], [410, 0], [410, 245]], 18, 'st');
  RW.PIERS.forEach(function (pz) { rwRoad([[-268, pz], [-428, pz]], 12, 'pier'); RW.piers.push({ x0: -442, x1: rwCoast(pz) + 3, z: pz, w: 26 }); });
  RW.lakes.push({ x: 225, z: 0, rx: 30, rz: 30, isl: 9 });
  [[67.5, 24, 16], [157.5, 24, 13], [337.5, 22, 16]].forEach(function (l) { var p = rwRingPt(l[0] * Math.PI / 180, 120); RW.lakes.push({ x: p[0], z: p[1], rx: l[1], rz: l[2] }); });
  RW.bridges.push({ x: -268, w: 17.6 }, { x: -200, w: 19.6 });
  RW.rounds.push({ x: -130, z: -85, r: 5.2, kind: 'pyshka' }, { x: -60, z: 165, r: 5.2, kind: 'zhiga' });
  RW.spawnG = [14, 60, 0];
  RW.spawnC = [[-90, -81, -Math.PI / 2], [225, -161, Math.PI / 2], [-264, 120, 0], [225, 161, -Math.PI / 2]];
}
function rwBuildGraph() {
  var V = RW.gv = [], H = {};
  function vid(x, z) {
    var kx = Math.round(x / 5), kz = Math.round(z / 5), a, b, q;
    for (a = -1; a <= 1; a++) for (b = -1; b <= 1; b++) { var L = H[(kx + a) + ',' + (kz + b)]; if (L) for (q = 0; q < L.length; q++) { var v = V[L[q]]; if (Math.abs(v.x - x) < 2.5 && Math.abs(v.z - z) < 2.5) return L[q]; } }
    V.push({ x: x, z: z, n: [], w: 0, k: '' }); (H[kx + ',' + kz] = H[kx + ',' + kz] || []).push(V.length - 1); return V.length - 1;
  }
  function link(a, b) { if (a === b) return; if (V[a].n.indexOf(b) < 0) V[a].n.push(b); if (V[b].n.indexOf(a) < 0) V[b].n.push(a); }
  /* 9.6: у ребра - ширина своей улицы (у узла w - самая широкая из сходящихся) и одностороннее движение (OSM oneway, по порядку точек) */
  RW.ew = new Map(); RW.owF = new Set();
  function edge(a, b, r) { if (a === b) return; var k = a < b ? a * 1e6 + b : b * 1e6 + a; if (!RW.ew.has(k) || RW.ew.get(k) < r.w) RW.ew.set(k, r.w); if (r.oneway) RW.owF.add(b * 1e6 + a); }
  RW.segs = []; RW.sgrid = {};
  RW.roads.forEach(function (r) {
    var D = rwDensify(r.pts, r.closed, 22), ids = D.map(function (p) { var i = vid(p[0], p[1]); if (r.w > V[i].w) { V[i].w = r.w; V[i].k = r.kind; } return i; });
    r.ids = ids;
    for (var i = 0; i < ids.length - 1; i++) { link(ids[i], ids[i + 1]); edge(ids[i], ids[i + 1], r); } if (r.closed) { link(ids[ids.length - 1], ids[0]); edge(ids[ids.length - 1], ids[0], r); }
    var n = r.pts.length, m = r.closed ? n : n - 1;
    for (i = 0; i < m; i++) {
      var A = r.pts[i], B = r.pts[(i + 1) % n], s = { ax: A[0], az: A[1], bx: B[0], bz: B[1], w: r.w, r: r };
      RW.segs.push(s);
      for (var cx = Math.floor((Math.min(A[0], B[0]) - r.w) / 40); cx <= Math.floor((Math.max(A[0], B[0]) + r.w) / 40); cx++)
        for (var cz = Math.floor((Math.min(A[1], B[1]) - r.w) / 40); cz <= Math.floor((Math.max(A[1], B[1]) + r.w) / 40); cz++) (RW.sgrid[cx + ',' + cz] = RW.sgrid[cx + ',' + cz] || []).push(s);
    }
  });
  V.forEach(function (v, i) { v.i = i; v.round = !!rwNearRound(v.x, v.z, 3); v.j = v.n.length >= 3; });
  RW.owF.forEach(function (k) { var a = Math.floor(k / 1e6), b = k - a * 1e6; if (!RW.owF.has(b * 1e6 + a)) return; RW.owF.delete(k); RW.owF.delete(b * 1e6 + a); }); // встречные одностороннние на одном ребре - двустороннее
  RW.junc = V.filter(function (v) { return v.j || v.n.length === 1; });
  // этап 2.5: сетки для быстрых запросов на большой карте
  RW.jgrid = {}; RW.junc.forEach(function (J) { var k = Math.floor(J.x / 32) + ',' + Math.floor(J.z / 32); (RW.jgrid[k] = RW.jgrid[k] || []).push(J); });
  RW.vgrid = V.length > 3000 ? {} : null; if (RW.vgrid) V.forEach(function (v, i) { var k = Math.floor(v.x / 64) + ',' + Math.floor(v.z / 64); (RW.vgrid[k] = RW.vgrid[k] || []).push(i); });
}
function rwJuncNear(x, z, pad) {
  var cx = Math.floor(x / 32), cz = Math.floor(z / 32);
  for (var i = cx - 1; i <= cx + 1; i++) for (var j = cz - 1; j <= cz + 1; j++) { var L = RW.jgrid[i + ',' + j]; if (L) for (var q = 0; q < L.length; q++) { var J = L[q]; if (Math.hypot(J.x - x, J.z - z) < J.w / 2 + pad) return true; } }
  return false;
}
function rwEdgeW(a, b) { var w = RW.ew && RW.ew.get(a < b ? a * 1e6 + b : b * 1e6 + a); return w || Math.min(RW.gv[a].w, RW.gv[b].w); }
function rwEdgeOk(a, b) { return !RW.owF || !RW.owF.has(a * 1e6 + b); } // можно ли ехать a -> b
function rwEdgeOw(a, b) { return !!RW.owF && RW.owF.has(b * 1e6 + a); } // a -> b - улица с односторонним движением
/* 9.6: фаза светофоров (все светофоры города - одна фаза, как tlightTick): 0-15 машинам зелёный, 15-18 жёлтый, 18-32 красный (пешеходам зелёный), 32-34 жёлтый */
var TL = { off: 0 }; // сдвиг часов светофоров (тест крутит время вперёд)
function tlNow() { return performance.now() / 1000 + TL.off; }
function tlPhase() { return tlNow() % 34; }
function rwVertsNear(x, z, rad) {
  var out = [], V = RW.gv;
  for (var i = Math.floor((x - rad) / 64); i <= Math.floor((x + rad) / 64); i++) for (var j = Math.floor((z - rad) / 64); j <= Math.floor((z + rad) / 64); j++) { var L = RW.vgrid[i + ',' + j]; if (L) for (var q = 0; q < L.length; q++) { var v = V[L[q]]; if (Math.hypot(v.x - x, v.z - z) <= rad) out.push(L[q]); } }
  return out;
}
/* проезды (во дворах, вдоль домов) - не в графе, но фонари и деревья на них не ставим */
function rwMinorNear(x, z, pad) {
  var S = RW.spb; if (!S) return false;
  if (!S.mg) { S.mg = {}; S.minor.concat(S.ped).forEach(function (r) { for (var i = 0; i < r.pts.length - 1; i++) { var a = r.pts[i], b = r.pts[i + 1], sg = [a[0], a[1], b[0], b[1], r.w / 2]; for (var gx = Math.floor((Math.min(a[0], b[0]) - 8) / 32); gx <= Math.floor((Math.max(a[0], b[0]) + 8) / 32); gx++) for (var gz = Math.floor((Math.min(a[1], b[1]) - 8) / 32); gz <= Math.floor((Math.max(a[1], b[1]) + 8) / 32); gz++) (S.mg[gx + ',' + gz] = S.mg[gx + ',' + gz] || []).push(sg); } }); }
  var L = S.mg[Math.floor(x / 32) + ',' + Math.floor(z / 32)]; if (!L) return false;
  for (var i = 0; i < L.length; i++) { var g = L[i], dx = g[2] - g[0], dz = g[3] - g[1], L2 = dx * dx + dz * dz, t = L2 > 0 ? clamp(((x - g[0]) * dx + (z - g[1]) * dz) / L2, 0, 1) : 0; if (Math.hypot(x - g[0] - dx * t, z - g[1] - dz * t) < g[4] + pad) return true; }
  return false;
}
function rwSegDist(s, x, z) {
  var dx = s.bx - s.ax, dz = s.bz - s.az, L2 = dx * dx + dz * dz, t = L2 > 0 ? clamp(((x - s.ax) * dx + (z - s.az) * dz) / L2, 0, 1) : 0;
  return Math.hypot(x - s.ax - dx * t, z - s.az - dz * t);
}
/* расстояние от точки до края ближайшей дороги (<0 - на дороге) */
function rwRoadDist(x, z) {
  var L = RW.sgrid[Math.floor(x / 40) + ',' + Math.floor(z / 40)], best = 99;
  if (L) for (var i = 0; i < L.length; i++) { var d = rwSegDist(L[i], x, z) - L[i].w / 2; if (d < best) best = d; }
  return best;
}
function rwNearV(x, z, filt) {
  var V = RW.gv, b = -1, bd = 1e9;
  if (RW.vgrid) { // этап 2.5: по сетке, кольцами от ближней клетки
    var cx = Math.floor(x / 64), cz = Math.floor(z / 64), G = RW.vgrid;
    for (var r = 0; r < 70; r++) {
      for (var gi = cx - r; gi <= cx + r; gi++) for (var gj = cz - r; gj <= cz + r; gj++) {
        if (Math.max(Math.abs(gi - cx), Math.abs(gj - cz)) !== r) continue;
        var L = G[gi + ',' + gj]; if (!L) continue;
        for (var q = 0; q < L.length; q++) { var v = V[L[q]], d = (v.x - x) * (v.x - x) + (v.z - z) * (v.z - z); if (d < bd && (!filt || filt(v))) { bd = d; b = L[q]; } }
      }
      if (b >= 0 && Math.sqrt(bd) <= r * 64) break;
    }
    if (b >= 0) return b;
  }
  for (var i = 0; i < V.length; i++) { var d = (V[i].x - x) * (V[i].x - x) + (V[i].z - z) * (V[i].z - z); if (d < bd && (!filt || filt(V[i]))) { bd = d; b = i; } }
  return b;
}
/* нет ли на прямой воды и стен (для ботов) */
function rwClear(x0, z0, x1, z1) {
  var d = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(d / 3);
  for (var k = 1; k <= n; k++) {
    var f = k / n, x = x0 + (x1 - x0) * f, z = z0 + (z1 - z0) * f;
    if (rwInWater(x, z) || (RW.spb && spbRoofH(RW, x, z) > 1.2)) return false;
    var L = rwQuery(x, z, 1.8);
    for (var i = 0; i < L.length; i++) { var c = L[i]; if ((c.y0 || 0) > 1.5 || (c.h || 99) < 1.2) continue; if (c.box ? (x > c.x0 - 1.8 && x < c.x1 + 1.8 && z > c.z0 - 1.8 && z < c.z1 + 1.8) : (c.seg ? rwSegHit(c, x, z, 1.8) : Math.hypot(x - c.x, z - c.z) < c.r + 1.8)) return false; }
  }
  return true;
}

/* ---------- весь мир ---------- */
/*
 * Этап 2.2: одиночные неподвижные меши мира (Адмиралтейство, колонны, рампы, памятники, гаражи, фонтаны,
 * земля...) после постройки перекладываются в батчи по материалу: было ~140 вызовов отрисовки, по одному на меш.
 * Берётся только то, что добавлено в сцену за время rwBuild; прозрачное, шейдерное, одиночки по материалу -
 * остаются как есть. Подвижное помечать userData.dyn = true.
 */
function rwStaticBatch(sc, bt, before) {
  sc.updateMatrixWorld(true);
  var groups = {}, n = 0;
  function key(o) {
    var m = o.material;
    if (m.isMeshBasicMaterial) return 'b' + (m.map ? m.map.uuid : '') + m.color.getHexString() + m.side + m.opacity + (m.toneMapped ? 1 : 0) + (m.fog ? 1 : 0);
    return 'm' + m.uuid;
  }
  function visibleChain(o) { for (var q = o; q && q !== sc; q = q.parent) { if (!q.visible || q.userData.dyn) return false; } return true; }
  sc.children.forEach(function (root) {
    if (before.has(root)) return;
    root.traverse(function (o) {
      if (!o.isMesh || o.isInstancedMesh || o.isBatchedMesh || o.isSkinnedMesh || !o.geometry || !o.geometry.attributes.position) return;
      var m = o.material;
      if (Array.isArray(m) || m.transparent || m.isShaderMaterial || m.alphaTest > 0 || o.renderOrder || o.morphTargetInfluences) return;
      if (!(m.isMeshStandardMaterial || m.isMeshLambertMaterial || m.isMeshBasicMaterial || m.isMeshPhongMaterial)) return;
      if (!visibleChain(o)) return;
      var k = (o.castShadow ? 'st' : 'slabst') + key(o);
      (groups[k] = groups[k] || []).push(o);
    });
  });
  for (var k in groups) {
    var L = groups[k]; if (L.length < 2) continue;
    L.forEach(function (o) { bt.addM(k, o.material, o.geometry, o.matrixWorld.clone()); o.parent.remove(o); n++; });
  }
  // пустые группы после переноса (держатели рамп и т.п.) - из сцены
  var empty = []; sc.traverse(function (o) { if (o.isGroup && o !== sc && !before.has(o) && !o.children.length) empty.push(o); });
  empty.forEach(function (o) { o.parent.remove(o); });
  return n;
}
/* ---------- этап 2.5: центр Петербурга (src/world/spb.js) ---------- */
var MATC = {}, COLC = {};
function normCol(c) { return /^([0-9a-f]{3}){1,2}$/i.test(c) ? '#' + c : c; } // в OSM цвет бывает без #
function matC(c, rough, metal) { c = normCol(c); var k = c + '|' + rough + '|' + metal; return MATC[k] || (MATC[k] = mat(c, { roughness: rough === undefined ? 0.8 : rough, metalness: metal || 0 })); }
/* подсвеченный фасад (вечерняя архитектурная подсветка): общий тёплый оттенок свечения - материалы сливаются в один батч */
function matE(c, rough, metal, k, ec) { c = normCol(c); ec = ec || '#ffcf96'; if (!PBR && k < 0.2) k = 0.07; // на «Низко» (Ламберт) слабое свечение одно - материалы сливаются в один батч
 var key = 'E' + c + '|' + rough + '|' + metal + '|' + k + '|' + ec; return MATC[key] || (MATC[key] = mat(c, { roughness: rough === undefined ? 0.8 : rough, metalness: metal || 0, emissive: ec, emissiveIntensity: k || 0 })); }
/* этап 7.12: камень знаковых зданий с фото-текстурой (PBR); на «Низко» - прежний matE */
function stoneM(c, rough, metal, kind, ec, k) { c = normCol(c); if (!PBR) return matE(c, rough, metal, k || 0, ec); var key = 'S' + c + '|' + rough + '|' + metal + '|' + kind + '|' + (ec || '') + '|' + (k || 0); return MATC[key] || (MATC[key] = stoneMat(c, rough, metal, kind, ec, k)); }
function intM(kind, k) { if (!PBR) return kind === 'shop' ? matE('#3a2a1a', 0.22, 0.25, 0.62, '#ffad5c') : matE('#2a2420', 0.2, 0.3, 0.3, '#ffb36b'); var key = 'I' + kind + '|' + (k || 1); return MATC[key] || (MATC[key] = interiorMat(kind, k)); }
function colOf(c) { c = normCol(c); return COLC[c] || (COLC[c] = new THREE.Color(c)); }
function rwBuildSpb(sc, bt, whiteM) {
  var D = SPB.data, gm = RW.gm, t0 = performance.now();
  gm.road = PBR ? groundMat('#3e414b', 1, 0.62) : mat('#3b3e48'); // асфальт: и вся проезжая часть, и мосты, и проезды во дворах
  gm.path = PBR ? groundMat('#9a6f5a', 7, 0.95) : mat('#9a6f5a'); // дорожки садов - гранитная крошка
  var K = { RW: RW, bt: bt, textTex: textTex, stoneM: stoneM, intM: intM, photo: photoReg, rr: RW.rr, rwRoad: rwRoad, rwSeg: rwSeg, rwCircle: rwCircle, rwRoadDist: rwRoadDist, rwFreeRect: rwFreeRect, facCol: facCol, colOf: colOf, matC: matC, matE: matE, mat: mat, lod: Math.min(2, QL.Q.p.post || 0),
    geoMerge: geoMerge, facadeGeo: facadeGeo, boxG: boxG, unitBox: boxG(1, 1, 1),
    mats: { water: PBR ? waterMat((2 * D.R + 1200) / 16) : new THREE.MeshPhongMaterial({ color: '#2b5f86', emissive: '#0d2236', shininess: 90, specular: '#9fd0ff', transparent: true, opacity: 0.92 }),
      land: gm.walk, grass: gm.grass, cobble: gm.cobble, granite: gm.granite, road: gm.road, path: gm.path, curb: gm.curb || gm.granite, grime: PBR ? grimeMat() : null, bridge: mat('#55585f'), rail: mat('#2b2d35'), facade: FAC_RACE, fmat: FMAT, roofs: ROOF_M,
      facadeV: FAC_SPB, roofV: ROOF_SPB, roofCols: ROOF_M.map(function (m) { return m.color; }) } };
  spbLayout(D, K); rwBuildGraph();
  RW.spans = findSpans(RW.spb.bridges, function (x, z) { return spbInWater(RW, x, z); }); // этап 5.4: разводные пролёты
  RW.spb.stat = spbBuild(sc, K);
  // этап 7.16: ливнёвки у поребриков и люки - чугун с рельефом (2 вызова на весь город)
  if (PBR && RW.grates && RW.grates.length) {
    // 7.18: фото-сканы ambientCG (CC0): ливнёвка Grate001 (решётка в бетонной обойме), люк ManholeCover005; края - по альфе
    var gr = RW.grates, ng = 0, nh = 0, q, Mt = new THREE.Matrix4(), Qr = new THREE.Quaternion(), Vp = new THREE.Vector3(), Vs = new THREE.Vector3(1, 1, 1), Eu = new THREE.Euler();
    for (q = 0; q < gr.length; q += 4) { if (gr[q + 3]) nh++; else ng++; }
    var mkI = function (geo, key, n) { var m = photoMat(key, { metalness: 0.5, alphaTest: 0.5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); photoReg(m, key, 1); var im = new THREE.InstancedMesh(geo, m, Math.max(1, n)); im.count = 0; im.receiveShadow = true; sc.add(im); return im; };
    var gG = new THREE.PlaneGeometry(0.95, 0.95); gG.rotateX(-Math.PI / 2); var hG = new THREE.PlaneGeometry(0.95, 0.95); hG.rotateX(-Math.PI / 2);
    var Ig = mkI(gG, 'grate', ng), Ih = mkI(hG, 'manhole', nh);
    for (q = 0; q < gr.length; q += 4) { var I = gr[q + 3] ? Ih : Ig; Qr.setFromEuler(Eu.set(0, gr[q + 2], 0)); Vp.set(gr[q], 0.024, gr[q + 1]); Mt.compose(Vp, Qr, Vs); I.setMatrixAt(I.count++, Mt); }
    RW.grateM = [Ig, Ih];
  }
  // этап 7.15: объёмные детали фасадов у камеры (наличники, балконы, карнизы, цоколь, трубы) - Средне и выше
  if (PBR && RW.facE && RW.facE.length && (QL.Q.p.post || 0) >= 1) {
    var fq = QL.Q.p.post || 1, fkM = stoneMat('#ffffff', 0.8, 0, 'q', '#000000', 0); fkM.vertexColors = true;
    RW.fkit = makeFacadeKit(RW.facE, fkM, { r: fq >= 3 ? 125 : (fq >= 2 ? 95 : 60), max: fq >= 3 ? 14000 : (fq >= 2 ? 9000 : 3000), bal: fq >= 2 });
    sc.add(RW.fkit.mesh);
    if (fq >= 2 && POST.composer && QL.Q.p.mirror !== false && !/[#&]nomir\b/.test(location.hash)) { /* 11: на телефоне без планарных отражений */ RW.mirror = new GroundMirror(renderer, { scale: fq >= 3 ? 0.6 : 0.45, half: !!POST.hdr, h: 0.03, far: fq >= 3 ? 260 : 170 }); RW.mirT = -1e9; } // 7.18: отражения в мокром асфальте и воде
    if (RW.curbE && RW.curbE.length) { RW.ckit = makeCurbKit(RW.curbE, stoneMat('#a7a29d', 0.72, 0, 'k'), { r: fq >= 3 ? 90 : (fq >= 2 ? 70 : 40), max: fq >= 3 ? 6000 : (fq >= 2 ? 4500 : 2000), sw: 0.12 }); sc.add(RW.ckit.mesh); } // 7.17
  }
  RW.spbBt = bt; rwRoadMeshes(sc, whiteM, RW.spb.minor); RW.spbBt = null;
  spbSpawns(K);
  // автомойки - у площади Восстания и у Финляндского вокзала, дискотека - на Дворцовой площади
  RW.washSpots = [[980, 1180], [760, -1180]].map(function (p) { return spbFindPlace(K, p[0], p[1], 10, 11, 6); }).filter(Boolean);
  if (!RW.washSpots.length) RW.washSpots = null;
  RW.discoSpot = spbFindPlace(K, -1395, 610, 32, 20, 0);
  // этап 5.4: шаверма-ларьки (ремонт) - на тротуарах у больших улиц
  RW.shawaSpots = [[640, 1080], [210, 960], [-280, 830], [-820, 690], [-1180, 540], [420, 260], [180, -420], [-640, -640], [560, -930], [-260, 300]].map(function (p) { return spbFindPlace(K, p[0], p[1], 4, 4, 3); }).filter(Boolean);
  rwSpbParked();
  rwSpbExtras(K);
  RW.spb.stat.ms = Math.round(performance.now() - t0);
}
/* трамплины через каналы (с набережной на другой берег), трамплины на площадях, бандиты на тротуарах */
function rwSpbExtras(K) {
  var S = RW.spb, rr = RW.rr, cand = [], RL = 10, RH = 3.4;
  RW.roads.concat(S.minor).forEach(function (r) {
    if (!r.name || r.name.indexOf('набережная') < 0 || r.bridge) return;
    for (var i = 0; i < r.pts.length - 1; i++) {
      var a = r.pts[i], b = r.pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 20) continue;
      var ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L;
      for (var s0 = 10; s0 < L - 10; s0 += 25) for (var sd = -1; sd <= 1; sd += 2) {
        var nx = -uz * sd, nz = ux * sd, px = a[0] + ux * s0, pz = a[1] + uz * s0, e = r.w / 2 + 1, d0 = -1, d1 = -1, k;
        for (k = 0; k < 12; k++) if (rwInWater(px + nx * (e + k), pz + nz * (e + k))) { d0 = k; break; }
        if (d0 < 2) continue;
        for (k = d0; k < d0 + 40; k++) if (!rwInWater(px + nx * (e + k), pz + nz * (e + k))) { d1 = k; break; }
        if (d1 < 0 || d1 - d0 < 14 || d1 - d0 > 26) continue;
        var lx = px + nx * (e + d1 + 9), lz = pz + nz * (e + d1 + 9);
        if (rwInWater(lx, lz) || spbRoofH(RW, lx, lz) || spbRoofH(RW, lx + nx * 8, lz + nz * 8)) continue; // за каналом - есть куда приземлиться
        var hx = px + nx * (e + d0 - 1.2 - RL / 2), hz = pz + nz * (e + d0 - 1.2 - RL / 2);
        if (spbRoofH(RW, hx, hz)) continue;
        cand.push({ x: hx, z: hz, ang: Math.atan2(-nx, -nz), w: d1 - d0 });
      }
    }
  });
  for (var i = cand.length - 1; i > 0; i--) { var j = Math.floor(rr() * (i + 1)), t = cand[i]; cand[i] = cand[j]; cand[j] = t; }
  var got = [];
  cand.forEach(function (c) { if (got.length >= 7 || got.some(function (g) { return Math.hypot(g.x - c.x, g.z - c.z) < 380; })) return; got.push(c); rwRampMake(c.x, c.z, c.ang, RL, 5.5, RH, spbBase(RW, c.x, c.z), '#ff8c42'); });
  S.canalRamps = got.length;
  // трамплины на площадях: Дворцовая, Марсово поле, площадь Ленина
  [[59.9386, 30.3149, 0.4], [59.9433, 30.3312, 2.2], [59.9553, 30.3551, -1.1]].forEach(function (q) {
    var x = (q[1] - 30.34082) * 111320 * Math.cos(59.94396 * Math.PI / 180), z = -(q[0] - 59.94396) * 110574, p = spbFindPlace(K, x, z, 14, 14, 0);
    if (p) { rwRampMake(p[0], p[1], q[2], 9, 5.5, 2.8, spbBase(RW, p[0], p[1]), '#f4bd00'); RW.spots.push([p[0] + Math.sin(q[2]) * 14, p[1] + Math.cos(q[2]) * 14, 0]); }
  });
  // бандиты с пулемётами - на тротуарах, по одному на район
  var V = RW.gv.filter(function (v) { return v.n.length === 2 && v.w >= 8 && !rwInWater(v.x, v.z); });
  for (i = V.length - 1; i > 0; i--) { j = Math.floor(rr() * (i + 1)); t = V[i]; V[i] = V[j]; V[j] = t; }
  V.forEach(function (v) {
    if (RW.shooters.length >= 14) return;
    var nb = RW.gv[v.n[0]], dx = nb.x - v.x, dz = nb.z - v.z, l = Math.hypot(dx, dz) || 1, sd = rr() < 0.5 ? 1 : -1, o = v.w / 2 + 2.2, x = v.x - dz / l * o * sd, z = v.z + dx / l * o * sd;
    if (RW.shooters.some(function (s) { return Math.hypot(s.x - x, s.z - z) < 260; })) return;
    if (rwInWater(x, z) || spbRoofH(RW, x, z) || spbRoofH(RW, x + 1.5, z) || spbRoofH(RW, x - 1.5, z) || spbRoofH(RW, x, z + 1.5) || spbRoofH(RW, x, z - 1.5) || rwMinorNear(x, z, 0.6)) return;
    RW.shooters.push({ x: x, z: z, y: spbBase(RW, x, z) });
  });
}
/* машины, припаркованные по-питерски - на краю тротуара, вдоль улиц */
function rwSpbParked() {
  var rr = RW.rr, V = RW.gv, used = [];
  var cand = V.filter(function (v) { return v.n.length === 2 && v.k === 'st' && v.w >= 8 && !rwInWater(v.x, v.z) && !rwJuncNear(v.x, v.z, 14); });
  for (var i = cand.length - 1; i > 0; i--) { var j = Math.floor(rr() * (i + 1)), t = cand[i]; cand[i] = cand[j]; cand[j] = t; }
  cand.forEach(function (v) {
    if (RW.parkedSpots.length >= 16 || used.some(function (u) { return Math.hypot(u.x - v.x, u.z - v.z) < 110; })) return;
    var nb = V[v.n[0]], dx = nb.x - v.x, dz = nb.z - v.z, l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    var sd = rr() < 0.5 ? 1 : -1, o = v.w / 2 + 0.9, x = v.x - dz * o * sd, z = v.z + dx * o * sd;
    for (var a = -2.4; a <= 2.4; a += 1.2) for (var b = -1.2; b <= 1.2; b += 1.2) { var px = x + dx * a - dz * b, pz = z + dz * a + dx * b; if (rwInWater(px, pz) || spbRoofH(RW, px, pz) || rwMinorNear(px, pz, 0.5)) return; }
    used.push(v); RW.parkedSpots.push([x, z, Math.atan2(-dx, -dz)]);
  });
}
function rwBuild(sc) {
  if (RW.built) return; RW.built = true; RW.scene = sc;
  var before = new Set(sc.children);
  if (!FMAT.length) { for (var v = 0; v < 8; v++) FMAT.push(makeFacadeMat(FACADES[v], v + 1)); }
  if (PBR && !FAC_RACE) FAC_RACE = makeFacadeMat('#ffffff', 0); // гонка: один материал на все дома, цвет - у экземпляра
  if (MAPID === 'spb' && !FAC_SPB) { FAC_SPB = makeFacadeMat('#ffffff', 3); FAC_SPB.vertexColors = true; if (PBR) FAC_SPB.defines.FAC_BID = 1; ROOF_SPB = mat('#ffffff', { roughness: 0.55, metalness: 0.35 }); ROOF_SPB.vertexColors = true; }
  if (!ROOF_M.length) ROOF_M = ['#5e3a33', '#3f4c45', '#55585f', '#4a3f3a', '#6a4a3a'].map(function (c) { return mat(c, { roughness: 0.55, metalness: 0.35 }); }); // крашеное кровельное железо
  var bt = new Batch(), i, j, k, rr = seededRand(0xC0FFEE);
  RW.rr = rr;
  // PBR: узоры и лужи в шейдере (render/ground.js); Низко - плоские цвета, как раньше
  var G = PBR ? groundMat : function (c) { return mat(c); };
  var walkM = G('#8a8582', 3, 0.82), grass = G(PBR ? '#3f6b34' : '#4f8a3c', 5, 0.95), cobble = G('#ad9a82', 4, 0.72), dirt = G('#8f714e', 7, 0.95), conc = G('#8a8c90', 6, 0.86), paved = G('#77757a', 6, 0.84);
  var granite = G('#7d6f6a', 8, 0.72), curbM = G('#8e8a88', 9, 0.68); RW.gm = { walk: walkM, grass: grass, cobble: cobble, conc: conc, paved: paved, granite: granite, curb: curbM };
  var water = PBR ? waterMat(3000 / 16) : new THREE.MeshPhongMaterial({ color: '#2b5f86', emissive: '#0d2236', shininess: 90, specular: '#9fd0ff', transparent: true, opacity: 0.92 });
  var whiteM = mat('#eeeeee', { emissive: '#777777', emissiveIntensity: 0.25 });
  RW.mats = { roof: mat('#4a4458'), trim: mat('#f4e8c8'), white: whiteM };
  if (MAPID === 'spb' && !SPB.data) MAPID = 'old'; // карта не загрузилась - играем на старой (и в старых комнатах)
  if (MAPID === 'spb') rwBuildSpb(sc, bt, whiteM);
  else {
  rwLayout(); rwBuildGraph();
  /* вода */
  var wtr = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), water); wtr.rotation.x = -Math.PI / 2; wtr.position.y = -1.3; wtr.renderOrder = 1; sc.add(wtr); // после земли: скрытые пиксели воды не считаются
  /* земля */
  function shapeMesh(pts, holes, m, y) {
    var s = new THREE.Shape(); pts.forEach(function (p, n) { if (n) s.lineTo(p[0], -p[1]); else s.moveTo(p[0], -p[1]); });
    (holes || []).forEach(function (h) { var hp = new THREE.Path(); h.forEach(function (p, n) { if (n) hp.lineTo(p[0], -p[1]); else hp.moveTo(p[0], -p[1]); }); s.holes.push(hp); });
    var ms = new THREE.Mesh(new THREE.ShapeGeometry(s), m); ms.rotation.x = -Math.PI / 2; ms.position.y = y || 0; ms.receiveShadow = true; sc.add(ms); return ms;
  }
  function coastPoly(z0, z1, xE) { var p = [], z; for (z = z0; z <= z1 + 0.01; z += 6) p.push([rwCoast(Math.min(z, z1)), Math.min(z, z1)]); p.push([xE, z1], [xE, z0]); return p; }
  shapeMesh(coastPoly(-340, -RW.CW, 24), null, paved, 0); shapeMesh(coastPoly(RW.CW, 340, 24), null, paved, 0);
  shapeMesh([[RW.canalEnd, -RW.CW - 0.5], [24, -RW.CW - 0.5], [24, RW.CW + 0.5], [RW.canalEnd, RW.CW + 0.5]], null, paved, 0);
  shapeMesh(coastPoly(-340, -RW.CW, -277), null, conc, 0.004); shapeMesh(coastPoly(RW.CW, 340, -277), null, conc, 0.004);
  var holes = RW.lakes.map(function (L) { var h = []; for (var a = 0; a < 48; a++) { var t = -a / 48 * Math.PI * 2; h.push([L.x + Math.cos(t) * L.rx, L.z + Math.sin(t) * L.rz]); } return h; });
  shapeMesh([[23.9, -340], [560, -340], [560, 340], [23.9, 340]], holes, grass, 0);
  /* набережные */
  var cw = []; for (var z = -340; z < 340; z += 6) { if (z + 6 > -RW.CW && z < RW.CW) continue; cw.push([z, z + 6]); }
  cw.forEach(function (s) { var x0 = rwCoast(s[0]), x1 = rwCoast(s[1]), len = Math.hypot(x1 - x0, 6); bt.add('quay', granite, boxG(1.2, 3.2, len + 0.3), (x0 + x1) / 2 - 0.5, -1.5, (s[0] + s[1]) / 2, Math.atan2(x1 - x0, 6)); });
  var cx0 = rwCoast(0) - 4, clen = RW.canalEnd - cx0;
  for (var sd = -1; sd <= 1; sd += 2) {
    bt.add('canal', granite, boxG(clen, 3.2, 1.2), cx0 + clen / 2, -1.5, sd * (RW.CW + 0.6));
    var gaps = RW.bridges.map(function (b) { return [b.x - b.w / 2, b.x + b.w / 2]; }), prev = cx0;
    gaps.concat([[RW.canalEnd, RW.canalEnd]]).forEach(function (g) { var len = g[0] - prev; if (len > 1) { bt.add('parapet', granite, boxG(len, 0.9, 0.6), prev + len / 2, 0.45, sd * (RW.CW + 0.3)); rwBox(prev, sd * RW.CW, g[0], sd * (RW.CW + 0.6), 'parapet'); } prev = g[1]; });
  }
  bt.add('canal', granite, boxG(1.2, 3.2, RW.CW * 2 + 2), RW.canalEnd + 0.6, -1.5, 0); rwBox(RW.canalEnd - 0.3, -RW.CW, RW.canalEnd + 0.6, RW.CW, 'parapet');
  RW.bridges.forEach(function (b) {
    bt.add('bridge', mat('#55585f'), boxG(b.w, 1.0, RW.CW * 2 + 1.4), b.x, -0.506, 0);
    for (var s2 = -1; s2 <= 1; s2 += 2) { bt.add('rail', mat('#2b2d35'), boxG(0.35, 1.0, RW.CW * 2), b.x + s2 * (b.w / 2 - 0.2), 0.5, 0); rwBox(b.x + s2 * (b.w / 2) - 0.3, -RW.CW, b.x + s2 * (b.w / 2) + 0.3, RW.CW, 'rail'); }
  });
  rwRampMake(-235, -16.5, Math.PI, 9, 5.5, 2.6); rwRampMake(-165, 16.5, 0, 9, 5.5, 2.6);
  /* причалы */
  RW.piers.forEach(function (p, n) {
    var len = p.x1 - p.x0; bt.add('pier', mat('#5b5e66'), boxG(len, 1.6, p.w), p.x0 + len / 2, -0.8, p.z);
    for (var q = p.x0 + 6; q < p.x1 - 4; q += 12) for (var e = -1; e <= 1; e += 2) bt.add('pile', mat('#3b3d44'), boxG(1, 4, 1), q, -2.8, p.z + e * (p.w / 2 - 1));
    for (q = p.x0 + 3; q < p.x1 - 8; q += 9) for (e = -1; e <= 1; e += 2) bt.add('bollard', mat('#f4bd00'), CylG(0.3, 0.35, 0.6, 10), q, 0.3, p.z + e * (p.w / 2 - 0.6));
    RW.spots.push([p.x0 + 26, p.z + (n % 2 ? 4 : -4), 0]);
    for (q = -1; q <= 1; q++) RW.props.push({ x: p.x0 + 12, z: p.z + q * 2.6, kind: 'barrier', ry: Math.PI / 2 });
  });
  [60, -125].forEach(function (pz) { rwCrane(bt, -385, pz); });
  rwPort(bt);
  /* дороги, разметка */
  rwRoadMeshes(sc, whiteM);
  rwRoundabouts(bt);
  /* центр: кварталы */
  var TYPES = { '0,0': 'yard', '0,1': 'build', '0,2': 'market', '0,4': 'garage', '0,5': 'build', '0,6': 'yard', '1,0': 'build', '1,1': 'park', '1,2': 'build', '1,4': 'yard', '1,5': 'construction', '1,6': 'build',
    '2,0': 'square', '2,1': 'build', '2,2': 'yard', '2,3': 'plaza', '2,4': 'build', '2,5': 'park', '2,6': 'build', '3,0': 'build', '3,1': 'admiralty', '3,2': 'park', '3,3': 'plaza', '3,4': 'market', '3,5': 'build', '3,6': 'construction' };
  for (i = 0; i < RW.GX.length - 1; i++) for (j = 0; j < RW.GZ.length - 1; j++) {
    var ty = TYPES[i + ',' + j]; if (!ty) continue;
    var wx0 = i === 0 ? 8 : 9, wx1 = i === 3 ? 11 : 9;
    var x0 = RW.GX[i] + wx0 + 0.5, x1 = RW.GX[i + 1] - wx1 - 0.5, z0 = RW.GZ[j] + 9.5, z1 = RW.GZ[j + 1] - 9.5;
    var b = { i: i, j: j, x0: x0, x1: x1, z0: z0, z1: z1, cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0, type: ty };
    RW.blocks.push(b);
    bt.add('slab' + ty, ty === 'park' ? grass : (ty === 'square' || ty === 'market' || ty === 'plaza' ? cobble : (ty === 'construction' ? dirt : walkM)), boxG(b.w, 0.14, b.d), b.cx, 0.07, b.cz);
    if (ty === 'plaza') { rwPlaza(bt, b); continue; }
    ({ build: rwBuildingsBlock, park: rwPark, square: rwSquare, admiralty: rwAdmiralty, yard: rwYard, garage: rwGarage, construction: rwConstruction, market: rwMarket })[ty](bt, b);
  }
  /* парк и окрестности */
  rwParkBig(bt);
  rwSuburbs(bt);
  /* край карты */
  var LX = RW.LIMX, LZ = RW.LIMZ, ring = [];
  for (k = -300; k < 480; k += 24) { ring.push([k, -LZ - 26]); ring.push([k, LZ + 26]); }
  for (k = -LZ - 26; k <= LZ + 26; k += 24) ring.push([LX + 26, k]);
  ring.forEach(function (p, n) { var h = 14 + rwHash(n, 3) * 22, fv = Math.floor(rwHash(n, 4) * 8); if (FAC_RACE) bt.addC('fac', FAC_RACE, facadeGeo(23, h, 23), p[0], h / 2, p[1], facCol(n, 77)); else bt.add('fac' + fv, FMAT[fv], facadeGeo(23, h, 23), p[0], h / 2, p[1]); bt.add('roof', RW.mats.roof, boxG(23.6, 0.6, 23.6), p[0], h + 0.3, p[1]); });
  for (k = -LZ; k <= LZ; k += 4) bt.add('edgewall', conc, boxG(0.5, 1.6, 4.05), LX + 2, 0.8, k);
  for (k = -278; k <= LX + 2; k += 4) for (var e2 = -1; e2 <= 1; e2 += 2) bt.add('edgewall', conc, boxG(4.05, 1.6, 0.5), k, 0.8, e2 * (LZ + 2));
  rwBox(-470, -LZ - 60, LX + 60, -LZ - 1.5, 'edge'); rwBox(-470, LZ + 1.5, LX + 60, LZ + 60, 'edge');
  rwBox(-500, -LZ - 60, -446, LZ + 60, 'edge'); rwBox(LX + 1.5, -LZ - 60, LX + 60, LZ + 60, 'edge');
  for (k = 0; k < 5; k++) { var shx = -560 - rwHash(k, 9) * 120, shz = -240 + k * 120; bt.add('ship', mat('#2a2e38'), boxG(60, 8, 14), shx, 2, shz); bt.add('ship', mat('#c8553d'), boxG(14, 10, 12), shx + 18, 9, shz); }
  }
  rwLampsAndSigns();
  rwRoadStuff(bt);
  RW.staticBatched = rwStaticBatch(sc, bt, before);
  bt.flush(sc);
  applyTextures();
  FMAT.concat(FAC_RACE ? [FAC_RACE] : [], FAC_SPB ? [FAC_SPB] : []).forEach(function (m) { var c = BATCH_MATS.get(m); if (c) c.emissiveIntensity = LOOK.winK; });
  SIGNM.forEach(function (m) { var c = BATCH_MATS.get(m); if (c) c.color.setScalar(LOOK.signK); });
  rwSpots();
  rwMinimap();
  BATCH_GEO.clear(); // исходные геометрии уже скопированы в батчи
  if (RW.spb) { rwWetMask(); stashList(); /* этап 7.4: места заначек - пока дорожки садов ещё в памяти */ var S = RW.spb; S.D = S.b = S.parts = S.land = S.walk = S.grass = S.paths = S.cob = S.trees = null; SPB.data = null; } // данные карты больше не нужны - память телефона
}
/* разметка и асфальт по графу */
/* 9.6: перекрёсток по геометрии - точка лежит на поперечной улице (не параллельной dx,dz, не проезд) в пределах её ширины + pad.
   Узлы графа у широких перекрёстков стоят не по центру и по несколько - по ним разметка «пролезала» через перекрёсток. */
function rwCrossAt(x, z, dx, dz, pad, self) {
  var L = RW.sgrid[Math.floor(x / 40) + ',' + Math.floor(z / 40)];
  if (L) for (var i = 0; i < L.length; i++) { var g = L[i]; if (g.r === self || g.r.minor) continue;
    var ex = g.bx - g.ax, ez = g.bz - g.az, el = Math.hypot(ex, ez) || 1; if (Math.abs((ex * dx + ez * dz) / el) > 0.82) continue;
    if (rwSegDist(g, x, z) < g.w / 2 + pad) return true; }
  return false;
}
/* сегмент своей улицы (почти параллельный направлению), ближайший к точке */
function rwSegAlong(x, z, dx, dz) {
  var L = RW.sgrid[Math.floor(x / 40) + ',' + Math.floor(z / 40)], b = null, bd = 1e9;
  if (L) for (var i = 0; i < L.length; i++) { var g = L[i], ex = g.bx - g.ax, ez = g.bz - g.az, el = Math.hypot(ex, ez) || 1;
    if (Math.abs((ex * dx + ez * dz) / el) < 0.9) continue; var d = rwSegDist(g, x, z); if (d < bd) { bd = d; b = g; } }
  return bd < 3 ? b : null;
}
/* у «зебры»: точка на её полосе (вдоль дороги ±along, поперёк - ширина + 1 м) */
function rwXwalkNear(x, z, along) {
  var G = xgN(); if (!G) return false; var cx = Math.floor(x / 32), cz = Math.floor(z / 32);
  for (var i = cx - 1; i <= cx + 1; i++) for (var j = cz - 1; j <= cz + 1; j++) { var L = G.get(rwGK(i, j)); if (L) for (var q = 0; q < L.length; q++) { var X = L[q], ox = x - X.x, oz = z - X.z;
    if (Math.abs(ox * X.dx + oz * X.dz) < along && Math.abs(-ox * X.dz + oz * X.dx) < X.w / 2 + 1) return true; } }
  return false;
}
function rwRoadMeshes(sc, whiteM, extra) {
  var pos = [], idx = [], mk = [], mi = [];
  function addQuad(P, I, a, b, c, d, y) { var o = P.length / 3; P.push(a[0], y, a[1], b[0], y, b[1], c[0], y, c[1], d[0], y, d[1]); I.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); }
  // порядок углов как у полосы дороги (левый, правый, ...): лицом вверх - иначе разметку отсекает (была невидима с этапа 2.1)
  function rect(P, I, cx, cz, dx, dz, len, wid, y) { var px = -dz, pz = dx, l = len / 2, w = wid / 2; addQuad(P, I, [cx - dx * l + px * w, cz - dz * l + pz * w], [cx - dx * l - px * w, cz - dz * l - pz * w], [cx + dx * l + px * w, cz + dz * l + pz * w], [cx + dx * l - px * w, cz + dz * l - pz * w], y); }
  var DS = RW.spb ? 10 : 20;
  function disc(P, I, cx, cz, r, y) { var o = P.length / 3; P.push(cx, y, cz); for (var a = 0; a <= DS; a++) { var t = a / DS * Math.PI * 2; P.push(cx + Math.cos(t) * r, y, cz + Math.sin(t) * r); if (a) I.push(o, o + a + 1, o + a); } }
  /* 9.6: «зебры» и стоп-линии - до продольной разметки (она их обходит). От узла идём по улице, пока точка лежит на поперечной
     улице, - «зебра» сразу за перекрёстком, по ширине своей улицы; рядом с уже поставленной (другой узел того же перекрёстка) - не ставим. */
  RW.xwalks = []; RW.xgrid = {};
  if (!RW.spb) RW.gv.forEach(function (J) { // старая карта - как было
    if (!J.j || J.round || J.x > 14 || J.x < -270) return;
    J.n.forEach(function (ni) {
      var N = RW.gv[ni], dx = N.x - J.x, dz = N.z - J.z, l = Math.hypot(dx, dz); dx /= l; dz /= l;
      var cx = J.x + dx * (J.w / 2 + 2.4), cz = J.z + dz * (J.w / 2 + 2.4), w = Math.min(J.w, N.w);
      if (rwInWater(cx, cz)) return;
      for (var s = -w / 2 + 1; s <= w / 2 - 1; s += 1.1) rect(mk, mi, cx - dz * s, cz + dx * s, dx, dz, 2.8, 0.55, 0.036);
    });
  });
  if (RW.spb) RW.gv.forEach(function (J) {
    if (!J.j || J.round || J.w < 9 || rwHash(Math.round(J.x), Math.round(J.z)) < 0.12) return; // 9.6: «зебры» почти на всех перекрёстках (было - треть пропускали, и только от 11 м)
    J.n.forEach(function (ni) {
      var N = RW.gv[ni], dx = N.x - J.x, dz = N.z - J.z, l = Math.hypot(dx, dz); if (l < 1) return; dx /= l; dz /= l;
      var sg0 = rwSegAlong(J.x + dx * 3, J.z + dz * 3, dx, dz); if (!sg0 || sg0.r.minor || sg0.w < 7) return;
      var self = sg0.r, s0 = 0;
      while (s0 < 40 && rwCrossAt(J.x + dx * s0, J.z + dz * s0, dx, dz, 0.6, self)) s0 += 0.5;
      if (s0 >= 40) return;
      var cx = J.x + dx * (s0 + 1.8), cz = J.z + dz * (s0 + 1.8), sx = J.x + dx * (s0 + 4.6), sz = J.z + dz * (s0 + 4.6);
      var sg = rwSegAlong(cx, cz, dx, dz) || sg0, w = sg.w;
      if (rwInWater(cx, cz) || !spbOnRoad(RW, cx, cz) || !spbOnRoad(RW, sx, sz) || rwCrossAt(sx, sz, dx, dz, 0.3, self) || rwJuncNear(sx, sz, -2)) return;
      // за «зеброй» улица идёт дальше (не перемычка между двумя проезжими частями внутри перекрёстка)
      for (var e2 = 9; e2 <= 15; e2 += 3) { var fx = J.x + dx * (s0 + e2), fz = J.z + dz * (s0 + e2); if (!spbOnRoad(RW, fx, fz) || rwCrossAt(fx, fz, dx, dz, 0.3, self) || !rwSegAlong(fx, fz, dx, dz)) return; }
      if (RW.xwalks.some(function (X) { return Math.hypot(X.x - cx, X.z - cz) < 9 || (Math.abs(X.dx * dx + X.dz * dz) > 0.7 && Math.abs((cx - X.x) * X.dx + (cz - X.z) * X.dz) < 9 && Math.abs(-(cx - X.x) * X.dz + (cz - X.z) * X.dx) < (X.w + w) / 2 + 1); })) return;
      // «зебра» ложится по оси сегмента своей улицы (узел может стоять сбоку от оси)
      var ex = sg.bx - sg.ax, ez = sg.bz - sg.az, el = Math.hypot(ex, ez) || 1, t = ((cx - sg.ax) * ex + (cz - sg.az) * ez) / (el * el);
      if (t > 0 && t < 1) { var ox = sg.ax + ex * t, oz = sg.az + ez * t; sx += ox - cx; sz += oz - cz; cx = ox; cz = oz; }
      for (var s = -w / 2 + 0.9; s <= w / 2 - 0.9; s += 1.1) rect(mk, mi, cx - dz * s, cz + dx * s, dx, dz, 2.8, 0.55, 0.036);
      // стоп-линия - на полосах, которые едут к перекрёстку (правостороннее движение: справа от направления к J)
      for (var q = 0.3; q < w / 2 - 0.5; q += 0.5) rect(mk, mi, sx + dz * (q + 0.25), sz - dx * (q + 0.25), dx, dz, 0.4, 0.52, 0.036);
      var X = { x: cx, z: cz, dx: dx, dz: dz, w: w }; RW.xwalks.push(X);
      var k = Math.floor(cx / 32) + ',' + Math.floor(cz / 32); (RW.xgrid[k] = RW.xgrid[k] || []).push(X); RW.xgridN = null; // 11: числовую сетку - заново
    });
  });
  RW.roads.concat(extra || []).forEach(function (r) {
    var P = r.pts, n = P.length, hw = r.w / 2, L = [], R = [], i;
    for (i = 0; i < n; i++) {
      var cur = P[i], hasP = i > 0 || r.closed, hasN = i < n - 1 || r.closed, d1 = null, d2 = null;
      if (hasP) { var pv = P[(i - 1 + n) % n], l1 = Math.hypot(cur[0] - pv[0], cur[1] - pv[1]); d1 = [(cur[0] - pv[0]) / l1, (cur[1] - pv[1]) / l1]; }
      if (hasN) { var nx = P[(i + 1) % n], l2 = Math.hypot(nx[0] - cur[0], nx[1] - cur[1]); d2 = [(nx[0] - cur[0]) / l2, (nx[1] - cur[1]) / l2]; }
      var t = d1 && d2 ? [d1[0] + d2[0], d1[1] + d2[1]] : (d1 || d2), tl = Math.hypot(t[0], t[1]) || 1; t = [t[0] / tl, t[1] / tl];
      var px = -t[1], pz = t[0], mit = d1 && d2 ? 1 / Math.max(0.5, px * -d1[1] + pz * d1[0]) : 1;
      L.push([cur[0] + px * hw * mit, cur[1] + pz * hw * mit]); R.push([cur[0] - px * hw * mit, cur[1] - pz * hw * mit]);
    }
    var m = r.closed ? n : n - 1;
    if (!RW.spb || r.bridge) for (i = 0; i < m; i++) { var b2 = (i + 1) % n; addQuad(pos, idx, L[i], R[i], L[b2], R[b2], 0.02); }
    if (r.minor) return; // проезды - без кругов на концах и без разметки
    if (!r.closed && !RW.spb) { disc(pos, idx, P[0][0], P[0][1], hw, 0.021); disc(pos, idx, P[n - 1][0], P[n - 1][1], hw, 0.021); } // проезды - без разметки
    /* 7.16: разметка по ГОСТу - широкие улицы (2+ полосы в сторону): двойная сплошная 1.3 по оси и прерывистые 1.5 между полосами
       (штрих 3 м, разрыв 9 м); узкие - одна прерывистая по оси. У перекрёстков разметки нет (там стоп-линии и «зебры» ниже). */
    var lanes = RW.spb ? Math.max(1, Math.floor((hw - 0.3) / 3.4)) : 1, wide = RW.spb && r.w >= 13 && lanes >= 2;
    for (i = 0; i < m; i++) {
      var A = P[i], B = P[(i + 1) % n], len = Math.hypot(B[0] - A[0], B[1] - A[1]), dx = (B[0] - A[0]) / len, dz = (B[1] - A[1]) / len;
      if (wide) {
        var run0 = -1, flush = function (a, b) { if (b - a < 0.5) return; var mx0 = A[0] + dx * (a + b) / 2, mz0 = A[1] + dz * (a + b) / 2;
          rect(mk, mi, mx0 + dz * 0.13, mz0 - dx * 0.13, dx, dz, b - a, 0.12, 0.035); rect(mk, mi, mx0 - dz * 0.13, mz0 + dx * 0.13, dx, dz, b - a, 0.12, 0.035); };
        for (var s0 = 0; s0 <= len; s0 += 1.5) { // двойная сплошная - отрезками (обрывается у перекрёстков, вне проезжей части, над водой)
          var qx = A[0] + dx * Math.min(s0, len), qz = A[1] + dz * Math.min(s0, len), good = !(rwJuncNear(qx, qz, 2) || rwCrossAt(qx, qz, dx, dz, 4, r) || rwXwalkNear(qx, qz, 6) || (RW.spb && !spbOnRoad(RW, qx, qz)) || rwInWater(qx, qz));
          if (good && run0 < 0) run0 = s0; if ((!good || s0 + 1.5 > len) && run0 >= 0) { flush(run0, good ? len : s0); run0 = -1; }
        }
        for (var ln = 1; ln < lanes; ln++) for (var sg = -1; sg <= 1; sg += 2) {
          var off = ln * (hw / lanes) * sg;
          for (var s = 2; s < len - 1.5; s += 12) { var cx = A[0] + dx * s + dz * off, cz = A[1] + dz * s - dx * off; if (rwJuncNear(cx, cz, 2) || rwCrossAt(cx, cz, dx, dz, 4, r) || rwXwalkNear(cx, cz, 6) || !spbOnRoad(RW, cx, cz) || !spbOnRoad(RW, cx - dx * 1.6, cz - dz * 1.6) || !spbOnRoad(RW, cx + dx * 1.6, cz + dz * 1.6) || rwInWater(cx, cz)) continue; rect(mk, mi, cx, cz, dx, dz, 3, 0.12, 0.035); }
        }
        continue;
      }
      for (var s = 3; s < len - 1.5; s += 6.5) {
        var cx = A[0] + dx * s, cz = A[1] + dz * s;
        if (rwJuncNear(cx, cz, RW.spb ? 1 : 4) || (RW.spb && (rwCrossAt(cx, cz, dx, dz, 5, r) || rwXwalkNear(cx, cz, 6)))) continue;
        if ((rwInWater(cx, cz) && r.kind !== 'pier') || (RW.spb && (!spbOnRoad(RW, cx, cz) || !spbOnRoad(RW, cx - dx * 1.6, cz - dz * 1.6) || !spbOnRoad(RW, cx + dx * 1.6, cz + dz * 1.6)))) continue;
        rect(mk, mi, cx, cz, dx, dz, 3, 0.2, 0.035);
        if (r.w >= 20) { rect(mk, mi, cx + dz * (hw - 1.2), cz - dx * (hw - 1.2), dx, dz, 6.5, 0.16, 0.035); rect(mk, mi, cx - dz * (hw - 1.2), cz + dx * (hw - 1.2), dx, dz, 6.5, 0.16, 0.035); }
      }
    }
  });
  function geo(P, I) { var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g; }
  var roadM = (RW.gm && RW.gm.road) || (PBR ? groundMat('#3e414b', 1, 0.62) : mat('#3b3e48'));
  if (RW.spb && RW.spbBt) RW.spbBt.add('slabroad', roadM, geo(pos, idx), 0, 0, 0); // Петербург: асфальт мостов - в одном батче со всей проезжей частью
  else { var road = new THREE.Mesh(geo(pos, idx), roadM); road.receiveShadow = true; sc.add(road); }
  if (RW.gm) RW.gm.road = roadM;
  var marks = new THREE.Mesh(geo(mk, mi), PBR ? groundMat('#d9d7cf', 2, 0.6, { emissive: '#777777', emissiveIntensity: 0.07 }) : whiteM); marks.receiveShadow = true; sc.add(marks);
  if (RW.spb && PBR) { rwRuts(sc); rwGuardrails(sc); } // 9.5: колея и отбойники - Средне и выше
}
/* 9.5: колея - тёмные накатанные следы шин по два на каждую полосу движения (мягкие края, пятнами вдоль), одной сеткой на город */
function rwRuts(sc) {
  var P = [], U = [], I = [], pieces = 0;
  RW.roads.forEach(function (r) {
    if (r.minor || r.bridge) return;
    var pts = r.pts, n = pts.length, hw = r.w / 2, lanes = Math.max(1, Math.floor((hw - 0.3) / 3.4)), m = r.closed ? n : n - 1;
    for (var i = 0; i < m; i++) {
      var A = pts[i], B = pts[(i + 1) % n], len = Math.hypot(B[0] - A[0], B[1] - A[1]); if (len < 2) continue;
      var dx = (B[0] - A[0]) / len, dz = (B[1] - A[1]) / len;
      for (var sg = -1; sg <= 1; sg += 2) for (var ln = 0; ln < lanes; ln++) for (var tk = -1; tk <= 1; tk += 2) {
        var off = ((ln + 0.5) * (hw / lanes) + tk * 0.78) * sg;
        for (var s0 = 0; s0 < len; s0 += 8) {
          var s1 = Math.min(len, s0 + 8), mx = A[0] + dx * (s0 + s1) / 2 + dz * off, mz = A[1] + dz * (s0 + s1) / 2 - dx * off;
          if (rwJuncNear(mx, mz, 5) || !spbOnRoad(RW, mx, mz) || rwInWater(mx, mz)) continue;
          var o = P.length / 3, w = 0.3, y = rwBaseY(mx, mz) + 0.032;
          var ax = A[0] + dx * s0 + dz * off, az = A[1] + dz * s0 - dx * off, bx = A[0] + dx * s1 + dz * off, bz = A[1] + dz * s1 - dx * off;
          P.push(ax + dz * w, y, az - dx * w, ax - dz * w, y, az + dx * w, bx + dz * w, y, bz - dx * w, bx - dz * w, y, bz + dx * w);
          var v0 = (s0 + i * 13.7 + off * 3.1) / 6, v1 = v0 + (s1 - s0) / 6;
          U.push(0, v0, 1, v0, 0, v1, 1, v1); I.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); pieces++;
        }
      }
    }
  });
  if (!pieces) return;
  var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
  var tex = cachedTex('ruts', function () { return canvasTex(64, 512, function (c) {
    var im = c.createImageData(64, 512), d = im.data;
    for (var y = 0; y < 512; y++) { var along = 0.55 + 0.45 * Math.sin(y * 0.031) * Math.sin(y * 0.0117 + 1.3) + 0.2 * Math.sin(y * 0.29);
      for (var x = 0; x < 64; x++) { var u = x / 63, e = Math.pow(Math.sin(u * Math.PI), 1.4), n = 0.75 + 0.25 * Math.random(), a = Math.max(0, Math.min(1, e * along * n));
        var k = (y * 64 + x) * 4; d[k] = d[k + 1] = d[k + 2] = Math.round(a * 255); d[k + 3] = 255; } }
    c.putImageData(im, 0, 0); }); });
  tex.wrapS = THREE.ClampToEdgeWrapping; tex.wrapT = THREE.RepeatWrapping;
  var m = new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.42, alphaMap: tex, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  var M = new THREE.Mesh(g, m); M.receiveShadow = true; M.renderOrder = 1; M.userData.dyn = true; M.frustumCulled = false; sc.add(M); RW.ruts = pieces; RW.rutM = M;
}
/* 9.5: металлические дорожные отбойники (оцинкованная «волна» на стойках) вдоль самых широких проспектов и набережных - по краю
   тротуара, с разрывами у перекрёстков, «зебр», въездов и над водой. Только для вида (машины и люди сквозь них проходят, как сквозь кусты) */
function rwGuardrails(sc) {
  var segs = [];
  RW.roads.forEach(function (r) {
    if (r.minor || r.bridge || r.w < 15.5) return;
    var pts = r.pts, n = pts.length, hw = r.w / 2, m = r.closed ? n : n - 1;
    for (var i = 0; i < m; i++) {
      var A = pts[i], B = pts[(i + 1) % n], len = Math.hypot(B[0] - A[0], B[1] - A[1]); if (len < 4) continue;
      var dx = (B[0] - A[0]) / len, dz = (B[1] - A[1]) / len;
      for (var sg = -1; sg <= 1; sg += 2) for (var s0 = 2; s0 + 4 <= len - 2; s0 += 4) {
        var off = (hw + 0.55) * sg, mx = A[0] + dx * (s0 + 2) + dz * off, mz = A[1] + dz * (s0 + 2) - dx * off, rx = A[0] + dx * (s0 + 2) + dz * (hw - 0.8) * sg, rz = A[1] + dz * (s0 + 2) - dx * (hw - 0.8) * sg;
        if (rwJuncNear(mx, mz, 9) || spbOnRoad(RW, mx, mz) || !spbOnRoad(RW, rx, rz) || rwInWater(mx, mz) || rwInBuilding(mx, mz, 1)) continue;
        var nearX = (RW.xwalks || []).some(function (X) { return Math.hypot(X.x - mx, X.z - mz) < 9; }); if (nearX) continue;
        segs.push(mx, rwBaseY(mx, mz), mz, Math.atan2(dx, dz));
      }
    }
  });
  var N = segs.length / 4; if (!N) return;
  // профиль «волны» (сечение 0,31 м), вытянут на 4 м; стойка - швеллер 1 м
  var sh = new THREE.Shape(); sh.moveTo(0, -0.155); [[0.03, -0.12], [0.0, -0.06], [0.03, 0], [0.0, 0.06], [0.03, 0.12], [0, 0.155], [-0.005, 0.155], [0.025, 0.12], [-0.005, 0.06], [0.025, 0], [-0.005, -0.06], [0.025, -0.12], [-0.005, -0.155]].forEach(function (q) { sh.lineTo(q[0], q[1]); });
  var beam = new THREE.ExtrudeGeometry(sh, { depth: 4.02, bevelEnabled: false, curveSegments: 1 }); beam.translate(0, 0.62, -2.01);
  var post = new THREE.BoxGeometry(0.08, 0.78, 0.12); post.translate(-0.07, 0.39, 0);
  var metal = new THREE.MeshStandardMaterial({ color: '#a2a7ad', metalness: 0.75, roughness: 0.42, envMapIntensity: 1.1 }), dark = new THREE.MeshStandardMaterial({ color: '#56595e', metalness: 0.5, roughness: 0.6 });
  var IB = new THREE.InstancedMesh(beam, metal, N), IP = new THREE.InstancedMesh(post, dark, N), Mx = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), S1 = new THREE.Vector3(1, 1, 1), Pp = new THREE.Vector3();
  for (var k = 0; k < N; k++) { Q.setFromAxisAngle(Y, segs[k * 4 + 3]); Pp.set(segs[k * 4], segs[k * 4 + 1], segs[k * 4 + 2]); Mx.compose(Pp, Q, S1); IB.setMatrixAt(k, Mx); IP.setMatrixAt(k, Mx); }
  [IB, IP].forEach(function (M) { M.castShadow = !!QL.Q.p.detailShadows; M.receiveShadow = true; M.userData.dyn = true; M.computeBoundingSphere(); sc.add(M); });
  RW.rails = N;
}
/* портальный кран на причале */
function rwCrane(bt, x, z) {
  var y = mat('#f4bd00'), d = mat('#2b2d35');
  for (var a = -1; a <= 1; a += 2) for (var b = -1; b <= 1; b += 2) { bt.add('crane', y, boxG(1.2, 22, 1.2), x + a * 5, 11, z + b * 11); rwCircle(x + a * 5, z + b * 11, 0.9, 'crane'); }
  for (b = -1; b <= 1; b += 2) bt.add('crane', y, boxG(12, 1.4, 1.4), x, 22, z + b * 11);
  bt.add('crane', y, boxG(1.6, 1.6, 24), x - 5, 23.4, z); bt.add('crane', y, boxG(1.6, 1.6, 24), x + 5, 23.4, z);
  bt.add('crane', y, boxG(46, 1.2, 2.4), x - 14, 25, z); bt.add('cranec', d, boxG(6, 4, 5), x + 4, 27, z);
  bt.add('cranec', d, boxG(0.15, 14, 0.15), x - 28, 17.5, z); bt.add('crane', mat('#c8553d'), boxG(12.2, 2.6, 2.45), x - 28, 9.5, z);
}
/* порт: контейнеры */
function rwPort(bt) {
  var cols = ['#c8553d', '#2f6b9a', '#3d8a5a', '#d9a13b', '#7a4fa0', '#a8aeb8'], rows = 0, rr = RW.rr;
  for (var z = -248; z <= 248; z += 3.2) {
    rows++;
    if (rows % 4 === 0) continue;
    if (Math.abs(z) < 18 || RW.PIERS.some(function (pz) { return Math.abs(z - pz) < 15; })) { rows = 0; continue; }
    for (var c = 0; c < 2; c++) {
      var x = -318 + c * 17; if (x - 6.4 < rwCoast(z) + 3 || rwCoast(z - 1.6) + 3 > x - 6.4 || rr() < 0.18) continue;
      var n = 1 + Math.floor(rr() * 3);
      for (var s = 0; s < n; s++) { var ci = Math.floor(rr() * cols.length); bt.add('cont' + ci, mat(cols[ci]), boxG(12.2, 2.55, 2.45), x, 1.3 + s * 2.6, z); }
      rwBox(x - 6.1, z - 1.25, x + 6.1, z + 1.25, 'cont', n * 2.6);
    }
  }
  [[-285, -40], [-285, 100], [-285, -165], [-285, 180]].forEach(function (p) { if (!rwInBuilding(p[0], p[1], 0.5)) RW.shooters.push({ x: p[0], z: p[1], y: 0 }); });
  RW.crateSpots.push([-285, 35], [-285, -90]);
}
/* площадь у канала */
function rwPlaza(bt, b) {
  for (var q = 0; q < 6; q++) RW.props.push({ x: b.x0 + 5 + q * (b.w - 10) / 5, z: b.z0 + 2.5, kind: q % 2 ? 'bench' : 'urn', ry: 0 }, { x: b.x0 + 5 + q * (b.w - 10) / 5, z: b.z1 - 2.5, kind: q % 2 ? 'urn' : 'bench', ry: Math.PI });
  RW.spots.push([b.cx, b.cz, 0]);
}
/* большой парк в кольце */
function rwParkBig(bt) {
  var rr = RW.rr, i, C = RW.PC;
  RW.lakes.forEach(function (L, n) {
    var wall = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 3.2, 48, 1, true), mat('#6f6a63', { side: THREE.DoubleSide })); wall.scale.set(L.rx, 1, L.rz); wall.position.set(L.x, -1.5, L.z); RW.scene.add(wall);
    var rim = new THREE.Mesh(new THREE.RingGeometry(1, 1.06, 48), mat('#b9a58c')); rim.rotation.x = -Math.PI / 2; rim.scale.set(L.rx, L.rz, 1); rim.position.set(L.x, 0.03, L.z); RW.scene.add(rim);
    if (L.isl) {
      bt.add('isl', mat('#4f8a3c'), CylG(L.isl, L.isl + 0.4, 3.3, 32), L.x, -1.63, L.z);
      bt.add('isl', mat('#9b8778'), CylG(2.2, 2.8, 2.6, 16), L.x, 1.3, L.z);
      var z2 = mergeModel(buildCar(false), null), gold = mat('#e7b53c', { emissive: '#6a4800', emissiveIntensity: 0.6 }); z2.traverse(function (o) { if (o.isMesh) o.material = gold; }); z2.scale.setScalar(1.1); z2.position.set(L.x, 4.2, L.z); z2.rotation.set(-0.3, 0.6, 0); RW.scene.add(z2);
      var lb = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 0.7), new THREE.MeshBasicMaterial({ map: textTex(['ПАМЯТНИК ЖИГЕ'], '#3a2a10', '#ffd23f', 256, 40, 22), side: THREE.DoubleSide })); lb.position.set(L.x, 1.4, L.z + 2.9); RW.scene.add(lb);
      rwCircle(L.x, L.z, 3, 'statue');
    }
  });
  var L1 = RW.lakes[2]; rwRampMake(L1.x, L1.z + L1.rz + 7, 0, 9, 5.5, 3, 0, '#ff8c42');
  var L2 = RW.lakes[3]; rwRampMake(L2.x, L2.z - L2.rz - 7, Math.PI, 9, 5.5, 3, 0, '#ff8c42');
  /* деревья */
  var trees = [], tries = 0;
  while (trees.length < 240 && tries < 6000) {
    tries++;
    var a = rr() * Math.PI * 2, rad = 34 + rr() * 118, x = C[0] + Math.cos(a) * rad, z = C[1] + Math.sin(a) * rad;
    if (rwRoadDist(x, z) < 3 || rwInWater(x, z) || rwLakeNear(x, z, 3) || RW.ramps.some(function (r) { return Math.hypot(r.x - x, r.z - z) < 10; })) continue;
    if (trees.some(function (t) { return Math.abs(t[0] - x) < 7 && Math.abs(t[1] - z) < 7; })) continue;
    trees.push([x, z]); RW.props.push({ x: x, z: z, kind: 'tree', s: 0.8 + rr() * 0.55, ry: rr() * 6 });
  }
  /* лавочки вдоль петли */
  var lp = RW.roads.filter(function (r) { return r.kind === 'park' && r.closed; })[0];
  for (i = 0; i < lp.pts.length; i += 9) {
    var p = lp.pts[i], an = Math.atan2(p[1] - C[1], p[0] - C[0]), o = 8.5, bx = p[0] + Math.cos(an) * o, bz = p[1] + Math.sin(an) * o;
    if (rwInWater(bx, bz) || rwRoadDist(bx, bz) < 1) continue;
    RW.props.push({ x: bx, z: bz, kind: 'bench', ry: Math.atan2(-Math.cos(an), -Math.sin(an)) }, { x: bx + Math.sin(an) * 1.6, z: bz - Math.cos(an) * 1.6, kind: 'urn' });
  }
  RW.spots.push([C[0] + 104, C[1] - 60, 0], [C[0] - 60, C[1] + 100, 0]);
  RW.shooters.push({ x: C[0] + 45, z: C[1] + 42, y: 0 }, { x: C[0] - 120, z: C[1] - 55, y: 0 });
  RW.crateSpots.push([C[0] + 30, C[1] - 40], [C[0] - 40, C[1] + 35], [C[0] + 120, C[1] + 70]);
}
function rwLakeNear(x, z, m) { for (var i = 0; i < RW.lakes.length; i++) { var L = RW.lakes[i], dx = (x - L.x) / (L.rx + m), dz = (z - L.z) / (L.rz + m); if (dx * dx + dz * dz < 1) return true; } return false; }
function rwFreeRect(x0, z0, x1, z1, m) {
  for (var x = x0; x <= x1 + 0.01; x += Math.max(2, (x1 - x0) / 6)) for (var z = z0; z <= z1 + 0.01; z += Math.max(2, (z1 - z0) / 6)) {
    if (rwRoadDist(x, z) < m || rwInWater(x, z) || (RW.spb && spbRoofH(RW, x, z) > 0) || Math.hypot(x - RW.PC[0], z - RW.PC[1]) < RW.PR + 10 + m || Math.abs(x) > RW.LIMX - 4 || Math.abs(z) > RW.LIMZ - 4) return false;
  }
  return !rwQuery((x0 + x1) / 2, (z0 + z1) / 2, Math.max(x1 - x0, z1 - z0) / 2 + 1).some(function (c) { return c.box || c.seg ? !(c.x1 < x0 || c.x0 > x1 || c.z1 < z0 || c.z0 > z1) : (c.x > x0 - c.r && c.x < x1 + c.r && c.z > z0 - c.r && c.z < z1 + c.r); });
}
/* окраины: заправка, ТЦ, частный сектор, трамплины */
function rwSuburbs(bt) {
  var rr = RW.rr, k;
  /* заправка */
  var gx = 62, gz = -205;
  bt.add('gasroof', mat('#e63946'), boxG(26, 0.8, 14), gx, 5.6, gz); bt.add('gasroof', mat('#f4f1de'), boxG(26.2, 0.3, 14.2), gx, 5.1, gz);
  for (var a = -1; a <= 1; a += 2) for (var b = -1; b <= 1; b += 2) { bt.add('gascol', mat('#d8d8d8'), boxG(0.5, 5, 0.5), gx + a * 11, 2.5, gz + b * 5); rwCircle(gx + a * 11, gz + b * 5, 0.4, 'pole', 5); }
  for (k = 0; k < 4; k++) RW.props.push({ x: gx - 7.5 + k * 5, z: gz, kind: 'pump', ry: 0 });
  rwHouse(bt, [gx - 10, gz - 26, gx + 10, gz - 16], 77, 3, true, 5);
  var gs = new THREE.Mesh(new THREE.PlaneGeometry(10, 1.6), new THREE.MeshBasicMaterial({ map: textTex(['АЗС ЖИГУЛИ-ОЙЛ'], '#e63946', '#ffffff', 512, 80, 40), side: THREE.DoubleSide })); gs.position.set(gx, 6.6, gz + 7.2); RW.scene.add(gs);
  RW.spots.push([gx, gz + 10, 0]); RW.crateSpots.push([gx + 18, gz + 8]);
  /* ТЦ с парковкой */
  var mx = 62, mz = 218;
  rwHouse(bt, [mx - 26, mz - 9, mx + 26, mz + 13], 91, 5, false, 13);
  var ms = new THREE.Mesh(new THREE.PlaneGeometry(22, 3), new THREE.MeshBasicMaterial({ map: textTex(['ТЦ «ГЕГИЧ-МОЛЛ»'], '#1f4fd1', '#ffffff', 512, 80, 44) })); ms.position.set(mx, 10, mz - 9.1); ms.rotation.y = Math.PI; RW.scene.add(ms);
  for (k = 0; k < 7; k++) { if (k === 3) continue; RW.parkedSpots.push([mx - 24 + k * 8, mz - 30, 0]); }
  for (k = 0; k < 6; k++) RW.props.push({ x: mx - 22 + k * 9, z: mz - 16, kind: k % 2 ? 'urn' : 'bench', ry: Math.PI });
  RW.spots.push([mx - 12, mz - 40, 0]); RW.shooters.push({ x: mx + 30, z: mz - 20, y: 0 });
  /* частный сектор с заборами */
  var lots = [], tries = 0;
  while (lots.length < 26 && tries < 900) {
    tries++;
    var hx = 120 + rr() * 285, hz = (rr() < 0.5 ? -1 : 1) * (95 + rr() * 150), w = 10 + rr() * 5, d = 9 + rr() * 4;
    if (hz > 150 && hx > 110 && hx < 320) continue;
    var X0 = hx - w / 2 - 3, X1 = hx + w / 2 + 3, Z0 = hz - d / 2 - 3, Z1 = hz + d / 2 + 3;
    if (!rwFreeRect(X0 - 1, Z0 - 1, X1 + 1, Z1 + 1, 2.5)) continue;
    if (lots.some(function (l) { return !(l[2] + 3 < X0 || l[0] - 3 > X1 || l[3] + 3 < Z0 || l[1] - 3 > Z1); })) continue;
    lots.push([X0, Z0, X1, Z1]);
    rwHouse(bt, [hx - w / 2, hz - d / 2, hx + w / 2, hz + d / 2], 200 + lots.length, 9, false, 6 + Math.floor(rr() * 3) * 1.2);
    var gate = Math.floor(rr() * 4);
    [[X0, Z0, X1, Z0], [X1, Z0, X1, Z1], [X1, Z1, X0, Z1], [X0, Z1, X0, Z0]].forEach(function (e, ei) {
      var L = Math.hypot(e[2] - e[0], e[3] - e[1]), n = Math.max(1, Math.round(L / 3)), ry = Math.atan2(-(e[3] - e[1]), e[2] - e[0]);
      for (var s = 0; s < n; s++) { if (ei === gate && (s === Math.floor(n / 2) || s === Math.floor(n / 2) - 1)) continue; var f = (s + 0.5) / n; RW.props.push({ x: e[0] + (e[2] - e[0]) * f, z: e[1] + (e[3] - e[1]) * f, kind: 'fence', ry: ry, sx: L / n / 3 }); }
    });
    if (lots.length % 3 === 0) RW.props.push({ x: X0 + 1.5, z: Z0 - 1.5, kind: 'hydrant' });
  }
  /* площадка с трамплинами */
  var sx = 215, sz = 205;
  bt.add('dirt', mat('#9a7b55'), new THREE.CylinderGeometry(36, 36, 0.1, 40), sx, 0.05, sz);
  rwRampMake(sx - 18, sz, -Math.PI / 2, 8, 6, 2.4, 0, '#d9b36c'); rwRampMake(sx + 18, sz, Math.PI / 2, 8, 6, 2.4, 0, '#d9b36c');
  rwRampMake(sx, sz - 14, 0, 7, 5, 1.8, 0, '#d9b36c'); rwRampMake(sx + 2, sz + 16, Math.PI, 10, 6, 3.4, 0, '#ff8c42');
  for (k = 0; k < 10; k++) { var an = k / 10 * Math.PI * 2; RW.props.push({ x: sx + Math.cos(an) * 30, z: sz + Math.sin(an) * 30, kind: k % 2 ? 'barrel' : 'crate' }); }
  RW.spots.push([sx, sz, 0]); RW.crateSpots.push([sx + 6, sz - 6]);
}
/* фонари, знаки, гидранты */
function rwSignOK(x, z, m) {
  if (rwRoadDist(x, z) < m || rwInWater(x, z) || rwLakeNear(x, z, 1.5) || Math.abs(x) > RW.LIMX - 2 || Math.abs(z) > RW.LIMZ - 2) return false;
  if (RW.spb && (spbRoofH(RW, x, z) || spbRoofH(RW, x + 1.2, z) || spbRoofH(RW, x - 1.2, z) || spbRoofH(RW, x, z + 1.2) || spbRoofH(RW, x, z - 1.2) || rwMinorNear(x, z, 0.8))) return false;
  if (rwQuery(x, z, 1.4).some(function (c) { return c.box ? (x > c.x0 - 1.2 && x < c.x1 + 1.2 && z > c.z0 - 1.2 && z < c.z1 + 1.2) : (c.seg ? !!rwSegHit(c, x, z, 1.2) : Math.hypot(x - c.x, z - c.z) < c.r + 1.2); })) return false;
  if (RW.ramps.some(function (r) { return Math.hypot(r.x - x, r.z - z) < r.len / 2 + 3; })) return false;
  var key = Math.floor(x / 4) + ',' + Math.floor(z / 4); if (RW.pgrid[key]) return false; RW.pgrid[key] = 1;
  return true;
}
function rwLampsAndSigns() {
  var rr = RW.rr; RW.pgrid = {};
  RW.props.forEach(function (p) { RW.pgrid[Math.floor(p.x / 4) + ',' + Math.floor(p.z / 4)] = 1; });
  RW.parkedSpots.forEach(function (p) { for (var a = -2.4; a <= 2.4; a += 2.4) RW.pgrid[Math.floor((p[0] - Math.sin(p[2]) * a) / 4) + ',' + Math.floor((p[1] - Math.cos(p[2]) * a) / 4)] = 1; });
  RW.roads.forEach(function (r) {
    var P = r.pts, n = P.length, m = r.closed ? n : n - 1, step = RW.spb ? 34 : (r.kind === 'park' ? 36 : 30), acc = 12, sides = r.kind === 'park' || (RW.spb && r.w < 14) ? [1] : [-1, 1];
    for (var i = 0; i < m; i++) {
      var A = P[i], B = P[(i + 1) % n], len = Math.hypot(B[0] - A[0], B[1] - A[1]), dx = (B[0] - A[0]) / len, dz = (B[1] - A[1]) / len;
      for (; acc < len; acc += step) {
        var cx = A[0] + dx * acc, cz = A[1] + dz * acc;
        if (rwJuncNear(cx, cz, 6)) continue;
        sides.forEach(function (sd) {
          var off = r.w / 2 + (r.kind === 'pier' ? 1.6 : 1.3), x = cx - dz * off * sd, z = cz + dx * off * sd;
          if (!rwSignOK(x, z, 0.6)) return;
          RW.props.push({ x: x, z: z, kind: 'lamp', ry: Math.atan2(dz * sd, -dx * sd) });
          if (RW.spb && r.w >= 12 && rr() < 0.14) { var nx2 = x + dx * 4, nz2 = z + dz * 4; if (rwSignOK(nx2, nz2, 0.5)) RW.props.push({ x: nx2, z: nz2, kind: 'sign5', ry: Math.atan2(-dx * sd, -dz * sd) }); }
          if (r.kind === 'st' && x < 10 && rr() < 0.18) { var hx = x + dx * 3, hz = z + dz * 3; if (rwSignOK(hx, hz, 0.6)) RW.props.push({ x: hx, z: hz, kind: 'hydrant' }); }
        });
      }
      acc -= len;
    }
  });
  RW.gv.forEach(function (J) {
    if (!J.j || J.round) return;
    J.n.forEach(function (ni) {
      if (rr() < (RW.spb ? 0.8 : 0.45)) return;
      var N = RW.gv[ni], dx = N.x - J.x, dz = N.z - J.z, l = Math.hypot(dx, dz); dx /= l; dz /= l;
      var along = J.w / 2 + 5, off = N.w / 2 + 1.3, x = J.x + dx * along + dz * off, z = J.z + dz * along - dx * off;
      if (!rwSignOK(x, z, 0.5)) return;
      var h = rwHash(Math.round(x), Math.round(z)), t = h < 0.3 ? 'sign0' : (h < 0.55 ? 'sign1' : (h < 0.8 ? 'sign3' : 'sign2'));
      RW.props.push({ x: x, z: z, kind: t, ry: Math.atan2(dx, dz) });
    });
  });
  // 7.16: у «зебр» - знаки «Пешеходный переход», светофоры (справа по ходу к перекрёстку), чугунные ограждения на широких улицах
  if (RW.spb && RW.xwalks) RW.xwalks.forEach(function (X) {
    var dx = X.dx, dz = X.dz, hw = X.w / 2, ok = function (x, z) { return !rwInWater(x, z) && !spbRoofH(RW, x, z) && !spbOnRoad(RW, x, z) && rwRoadDist(x, z) > 0.4; };
    [-1, 1].forEach(function (sg) {
      var x = X.x - dz * (hw + 1.0) * sg, z = X.z + dx * (hw + 1.0) * sg;
      if (rwSignOK(x, z, 0.5)) RW.props.push({ x: x, z: z, kind: 'sign4', ry: Math.atan2(dx, dz) + (sg > 0 ? 0 : Math.PI) });
    });
    var tx = X.x + dz * (hw + 0.8) + dx * 1.8, tz = X.z - dx * (hw + 0.8) + dz * 1.8;
    if (ok(tx, tz)) { RW.props.push({ x: tx, z: tz, kind: 'tlight', ry: Math.atan2(dx, dz) }); X.tl = true; } // 9.6: у этой «зебры» светофор - машины стоят на красный, люди идут на зелёный
    if (X.w >= 13) [-1, 1].forEach(function (sg) { for (var k = 0; k < 5; k++) {
      var a = 3.2 + k * 2.5, fx = X.x + dx * a - dz * (hw + 0.45) * sg, fz = X.z + dz * a + dx * (hw + 0.45) * sg;
      if (!ok(fx, fz)) break; RW.props.push({ x: fx, z: fz, kind: 'ifence', ry: Math.atan2(-dz, dx) });
    } });
  });
}
/* лужи, ремонт, камеры */
function rwRoadStuff(bt) {
  var rr = RW.rr, cand = RW.gv.filter(function (v) { return v.n.length === 2 && !v.round && v.k !== 'park' && v.k !== 'pier' && !rwInWater(v.x, v.z) && !rwJuncNear(v.x, v.z, 8); });
  for (var i = cand.length - 1; i > 0; i--) { var j = Math.floor(rr() * (i + 1)), t = cand[i]; cand[i] = cand[j]; cand[j] = t; }
  var puddleTex = cachedTex('puddle', function () { return canvasTex(128, 128, function (c) { var g = c.createRadialGradient(64, 64, 10, 64, 64, 62); g.addColorStop(0, 'rgba(20,24,40,0.95)'); g.addColorStop(0.8, 'rgba(40,60,110,0.7)'); g.addColorStop(1, 'rgba(40,60,110,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); }); });
  var pm = new THREE.MeshPhongMaterial({ map: puddleTex, transparent: true, shininess: 140, specular: '#bfa0ff', depthWrite: false }), used = [];
  function far(v, d) { return !used.some(function (u) { return Math.hypot(u.x - v.x, u.z - v.z) < d; }); }
  cand.forEach(function (v) {
    if (!far(v, 70)) return;
    var nb = RW.gv[v.n[0]], dx = nb.x - v.x, dz = nb.z - v.z, l = Math.hypot(dx, dz); dx /= l; dz /= l;
    var sd = rr() < 0.5 ? 1 : -1, x = v.x - dz * 3.5 * sd, z = v.z + dx * 3.5 * sd;
    if (RW.puddles.length < (RW.spb ? 30 : 10)) { used.push(v); var p = new THREE.Mesh(new THREE.PlaneGeometry(6, 4.4), pm); p.rotation.x = -Math.PI / 2; p.rotation.z = Math.atan2(dz, dx); p.position.set(x, 0.04, z); RW.scene.add(p); RW.puddles.push({ x: x, z: z, r: 2.6 }); }
    else if (RW.pits.length < (RW.spb ? 18 : 7)) {
      used.push(v); bt.add('pit', mat('#6b4f33'), new THREE.CylinderGeometry(3.6, 3.8, 0.1, 20), x, 0.05, z);
      for (var k = 0; k < 8; k++) { var a = k / 8 * Math.PI * 2; RW.props.push({ x: x + Math.cos(a) * 4.4, z: z + Math.sin(a) * 4.4, kind: 'cone' }); }
      var sg = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.6), new THREE.MeshBasicMaterial({ map: textTex(['РЕМОНТ', 'ДОРОГИ'], '#e63946', '#ffffff', 256, 160, 40), side: THREE.DoubleSide })); sg.position.set(x - dz * 5.4 * sd, 1.6, z + dx * 5.4 * sd); sg.rotation.y = Math.atan2(dx, dz); RW.scene.add(sg);
      RW.pits.push({ x: x, z: z, r: 3.7 });
    } else if (RW.cams.length < (RW.spb ? 36 : 9) && v.w >= 18) {
      used.push(v); var off = v.w / 2 + 1.3, px = v.x - dz * off, pz = v.z + dx * off;
      bt.add('campole', mat('#2b2d35'), boxG(0.2, 5, 0.2), px, 2.5, pz); bt.add('cambox', mat('#e0e0e0'), boxG(0.7, 0.5, 0.7), px + dz * 1, 5, pz - dx * 1);
      var fl = glow('#ffffff', 5, RW.scene, 0, null, true); fl.position.set(px + dz * 1, 5, pz - dx * 1);
      RW.cams.push({ x: v.x, z: v.z, fl: fl, cd: 0 });
    }
  });
}
/* точки пакетов, нитро, банок, ящиков */
function rwSpots() {
  var rr = RW.rr, V = RW.gv.filter(function (v) { return !v.round && !rwInWater(v.x, v.z) && v.n.length === 2 && !rwJuncNear(v.x, v.z, 6); });
  for (var i = V.length - 1; i > 0; i--) { var j = Math.floor(rr() * (i + 1)), t = V[i]; V[i] = V[j]; V[j] = t; }
  function pickSpread(d, max, fn) { var got = []; V.forEach(function (v) { if (got.length >= max || got.some(function (u) { return Math.hypot(u.x - v.x, u.z - v.z) < d; })) return; got.push(v); fn(v, got.length); }); }
  function lane(v, o) { var nb = RW.gv[v.n[0]], dx = nb.x - v.x, dz = nb.z - v.z, l = Math.hypot(dx, dz); return [v.x - dz / l * o, v.z + dx / l * o]; }
  var big = RW.spb ? 9 : 1; // большая карта - больше точек, плотность как раньше
  pickSpread(58, 50 * big, function (v, n) { var p = lane(v, n % 2 ? 3.5 : -3.5); RW.spots.push([p[0], p[1], 0]); });
  pickSpread(80, 40 * big * 0.7, function (v, n) { var p = lane(v, n % 2 ? 2.2 : -2.2); RW.nitroSpots.push(p); });
  pickSpread(26, 150 * (RW.spb ? 5 : 1), function (v) { var p = lane(v, (rr() - 0.5) * (v.w - 5)); if (!rwInBuilding(p[0], p[1], 0.5)) RW.canSpots.push(p); });
  pickSpread(110, 12 * (RW.spb ? 5 : 1), function (v) { var p = lane(v, 0); RW.crateSpots.push(p); });
  RW.spots = RW.spots.filter(function (s) { return !rwInWater(s[0], s[1]) && !(s[2] < 0.5 && rwInBuilding(s[0], s[1], 0.5)); });
  if (RW.spb) RW.spots.concat(RW.crateSpots).forEach(function (s) { s[2] = Math.max(s[2] || 0, rwBaseY(s[0], s[1])); }); // точки на тротуаре - на высоте бордюра
}
/* мини-карта (вся карта; в игре показываем окно вокруг машины) */
/* где асфальт мокрый и отражает огни: дороги, площади, тротуары, бетон; трава и вода - нет. 2 м на пиксель */
function rwWetMask() {
  if (RW.wetMask) return RW.wetMask;
  if (RW.spb) return (RW.wetMask = spbWetMask(RW));
  var N = 512, X0 = -470, S = 940, k = N / S, c = document.createElement('canvas'); c.width = c.height = N; var x = c.getContext('2d');
  function X(v) { return (v - X0) * k; } function Y(v) { return (v - X0) * k; }
  x.fillStyle = '#000'; x.fillRect(0, 0, N, N);
  x.fillStyle = '#999'; x.beginPath(); x.moveTo(X(rwCoast(-340)), Y(-340)); for (var z = -340; z <= 340; z += 6) x.lineTo(X(rwCoast(z)), Y(z)); x.lineTo(X(24), Y(340)); x.lineTo(X(24), Y(-340)); x.fill();
  x.fillStyle = '#000'; x.fillRect(X(rwCoast(0) - 4), Y(-RW.CW), (RW.canalEnd - rwCoast(0) + 4) * k, RW.CW * 2 * k);
  RW.piers.forEach(function (p) { x.fillStyle = '#999'; x.fillRect(X(p.x0), Y(p.z - p.w / 2), (p.x1 - p.x0) * k, p.w * k); });
  var v = { park: '#000', construction: '#444', square: '#aaa', market: '#aaa', plaza: '#aaa' };
  RW.blocks.forEach(function (b) { x.fillStyle = v[b.type] || '#8c8c8c'; x.fillRect(X(b.x0), Y(b.z0), b.w * k, b.d * k); });
  RW.lakes.forEach(function (L) { x.fillStyle = '#000'; x.beginPath(); x.ellipse(X(L.x), Y(L.z), L.rx * k, L.rz * k, 0, 0, 7); x.fill(); });
  x.strokeStyle = '#fff'; x.lineCap = 'round'; x.lineJoin = 'round';
  RW.roads.forEach(function (r) { x.lineWidth = (r.w + 1) * k; x.beginPath(); r.pts.forEach(function (p, n) { if (n) x.lineTo(X(p[0]), Y(p[1])); else x.moveTo(X(p[0]), Y(p[1])); }); if (r.closed) x.closePath(); x.stroke(); });
  RW.bridges.forEach(function (b) { x.fillStyle = '#fff'; x.fillRect(X(b.x - b.w / 2), Y(-RW.CW), b.w * k, RW.CW * 2 * k); });
  var t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.flipY = false;
  return (RW.wetMask = { tex: t, x0: X0, z0: X0, size: S });
}
function rwMinimap() {
  if (RW.spb) { RW.mmK = 0.55; RW.mmX0 = RW.mmZ0 = -RW.spb.R; RW.mm = spbMinimap(RW, RW.mmK); return; }
  var X0 = -445, Z0 = -285, k = 1.15, Wd = Math.round(890 * k), Hd = Math.round(570 * k), c = document.createElement('canvas'); c.width = Wd; c.height = Hd; var x = c.getContext('2d');
  RW.mmK = k; RW.mmX0 = X0; RW.mmZ0 = Z0;
  function X(v) { return (v - X0) * k; } function Y(v) { return (v - Z0) * k; }
  x.fillStyle = '#2f6ea0'; x.fillRect(0, 0, Wd, Hd);
  x.fillStyle = '#41444f'; x.beginPath(); x.moveTo(X(rwCoast(-300)), Y(-300)); for (var z = -300; z <= 300; z += 6) x.lineTo(X(rwCoast(z)), Y(z)); x.lineTo(X(24), Y(300)); x.lineTo(X(24), Y(-300)); x.fill();
  x.fillStyle = '#3a6b35'; x.fillRect(X(24), 0, Wd, Hd);
  x.fillStyle = '#2f6ea0'; x.fillRect(X(rwCoast(0) - 4), Y(-RW.CW), (RW.canalEnd - rwCoast(0) + 4) * k, RW.CW * 2 * k);
  RW.piers.forEach(function (p) { x.fillStyle = '#5b5e66'; x.fillRect(X(p.x0), Y(p.z - p.w / 2), (p.x1 - p.x0) * k, p.w * k); });
  var cols = { park: '#3f7a3a', square: '#a08a70', market: '#a08a70', construction: '#7a6040', plaza: '#a08a70' };
  RW.blocks.forEach(function (b) { x.fillStyle = cols[b.type] || '#30333d'; x.fillRect(X(b.x0), Y(b.z0), b.w * k, b.d * k); });
  x.strokeStyle = '#6a6e7c'; x.lineCap = 'round'; x.lineJoin = 'round';
  RW.roads.forEach(function (r) { x.lineWidth = r.w * k; x.beginPath(); r.pts.forEach(function (p, n) { if (n) x.lineTo(X(p[0]), Y(p[1])); else x.moveTo(X(p[0]), Y(p[1])); }); if (r.closed) x.closePath(); x.stroke(); });
  RW.bridges.forEach(function (b) { x.fillStyle = '#c9a227'; x.fillRect(X(b.x - b.w / 2), Y(-RW.CW), b.w * k, RW.CW * 2 * k); });
  RW.lakes.forEach(function (L) { x.fillStyle = '#2f6ea0'; x.beginPath(); x.ellipse(X(L.x), Y(L.z), L.rx * k, L.rz * k, 0, 0, 7); x.fill(); if (L.isl) { x.fillStyle = '#3f7a3a'; x.beginPath(); x.arc(X(L.x), Y(L.z), L.isl * k, 0, 7); x.fill(); } });
  RW.boxes.forEach(function (b) { if (b.tag === 'building' || b.tag === 'archtop' || b.tag === 'cont') { x.fillStyle = b.tag === 'archtop' ? '#6a6070' : (b.tag === 'cont' ? '#7a4a3a' : '#121318'); x.fillRect(X(b.x0), Y(b.z0), (b.x1 - b.x0) * k, (b.z1 - b.z0) * k); } });
  RW.rounds.forEach(function (R) { x.fillStyle = '#3f7a3a'; x.beginPath(); x.arc(X(R.x), Y(R.z), R.r * k, 0, 7); x.fill(); });
  RW.mm = c;
}

/* ---------- дерево (этап 2.4) ---------- */
/* этап 9: деревья с ветками (world/trees.js) на всех пресетах - ствол и ветки трубами по изогнутым осям с корой,
   листва - карточки «веточек» с вырезом (атлас twig_a), а не шары; кусты - пучки тех же веточек. Атлас и кора на Низко
   грузятся отдельно (без остальных фото-текстур). */
function foliageMats() {
  if (TREE_TEX.leafM) return TREE_TEX;
  var q = QL.Q.p.post >= 2 && PBR ? 2 : PBR ? 1 : 0;
  var ph = function (c) { var t = new THREE.DataTexture(new Uint8Array(c), 1, 1); t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
  TREE_TEX.q = q;
  TREE_TEX.barkM = litMat({ map: ph([92, 70, 54, 255]), color: '#c4b4a4', roughness: 0.95 });
  // до загрузки атласа - невидимо (альфа 0), потом - веточки с листьями
  TREE_TEX.leafM = foliagePatch(litMat({ map: ph([60, 90, 40, 0]), color: '#c9dcb2', roughness: 0.78, alphaTest: 0.45, side: THREE.DoubleSide, vertexColors: true }), GU.uTime, 0.07, 'tree');
  TREE_TEX.bushM = foliagePatch(litMat({ map: TREE_TEX.leafM.map, color: '#b9cfa0', roughness: 0.8, alphaTest: 0.45, side: THREE.DoubleSide, vertexColors: true }), GU.uTime, 0.04, 'bush');
  applyTreeTex();
  return TREE_TEX;
}
function treeParts() {
  var F = foliageMats(), t = makeTree({ seed: 0x7EE, q: F.q, h: 7.2 });
  return [[t.wood, F.barkM], [t.leaves, F.leafM]];
}
var MENU_TREE = null;
function menuTreeParts() { return MENU_TREE || (MENU_TREE = treeParts()); }
function bushParts() { var F = foliageMats(); return [[makeBush({ seed: 31, q: F.q }), F.bushM]]; }
/* трава: радиус по пресету (Низко 16 м ... Ультра 50 м), материал - листвы (атлас twig_a, ячейка 3) */
function grassTick(cam, sc) {
  if (!RW.grassPts || !RW.grassPts.length || !sc) return;
  if (GRASSF.f && GRASSF.f.mesh.parent !== sc) { if (GRASSF.f.mesh.parent) GRASSF.f.mesh.parent.remove(GRASSF.f.mesh); sc.add(GRASSF.f.mesh); }
  if (!GRASSF.f || GRASSF.pts !== RW.grassPts) {
    if (GRASSF.f && GRASSF.f.mesh.parent) GRASSF.f.mesh.parent.remove(GRASSF.f.mesh);
    var F = foliageMats(), p = QL.Q.p, rad = !PBR ? 16 : p.post >= 3 ? 50 : p.post >= 2 ? 40 : 26;
    if (!TREE_TEX.grassM) TREE_TEX.grassM = foliagePatch(litMat({ map: F.leafM.map, color: '#c8d4a8', roughness: 0.9, alphaTest: 0.4, side: THREE.DoubleSide, vertexColors: true }), GU.uTime, 0.05, 'grass');
    GRASSF.f = new GrassField(RW.grassPts, makeTuft({ seed: 53, n: PBR ? 3 : 2 }), TREE_TEX.grassM, rad, rwBaseY); GRASSF.pts = RW.grassPts;
    sc.add(GRASSF.f.mesh); applyTreeTex();
  }
  GRASSF.f.update(cam);
}
function applyTreeTex() {
  var tw = TEX.twig && TEX.twig.a, bk = TEX.bark && TEX.bark.a;
  if (TREE_TEX.barkM && bk) { bk.repeat.set(1, 1); TREE_TEX.barkM.map = bk; TREE_TEX.barkM.needsUpdate = true; }
  if (TREE_TEX.leafM && tw) { tw.wrapS = tw.wrapT = THREE.ClampToEdgeWrapping; tw.needsUpdate = true; [TREE_TEX.leafM, TREE_TEX.bushM, TREE_TEX.grassM].forEach(function (m) { if (m) { m.map = tw; m.needsUpdate = true; } }); if (GRASSF.f) GRASSF.f.setMap(tw); }
}
/* ---------- ломаемые мелочи: типы ---------- */
var PROPKINDS = null;
/* этап 2.5: мелочи на карте тысячи (фонари, деревья, знаки) - в буфер экземпляров кладём только те, что в ячейках 48 м
   перед камерой (и все в 50 м вокруг - для теней). Матрицы всех - в K.src, у частей вида общий буфер. */
function propCullInit(R) {
  var C = { cell: 48, list: [], last: new THREE.Vector3(1e9, 0, 0), lq: new THREE.Quaternion(), fov: 0, fr: new THREE.Frustum(), pm: new THREE.Matrix4(), box: new THREE.Box3(), vis: [], force: true }, map = {};
  R.propK.forEach(function (K) {
    var m0 = K.parts[0], cap = m0.instanceMatrix.count, attr = new THREE.InstancedBufferAttribute(new Float32Array(cap * 16), 16);
    attr.setUsage(THREE.DynamicDrawUsage); K.src = new Float32Array(cap * 16); K.attr = attr;
    K.parts.forEach(function (m) { m.instanceMatrix = attr; m.count = 0; });
  });
  R.props.forEach(function (p) {
    var k = Math.floor(p.hx / C.cell) + ',' + Math.floor(p.hz / C.cell), e = map[k];
    if (!e) { e = map[k] = { cx: (Math.floor(p.hx / C.cell) + 0.5) * C.cell, cz: (Math.floor(p.hz / C.cell) + 0.5) * C.cell, by: [] }; C.list.push(e); }
    (e.by[p.k] = e.by[p.k] || []).push(p.ii);
  });
  return C;
}
function propCull(R, cam) {
  var C = R.pcull, moved = C.force || cam.position.distanceToSquared(C.last) > 2 || cam.quaternion.angleTo(C.lq) > 0.02 || Math.abs(cam.fov - C.fov) > 0.5;
  if (moved) {
    cam.updateMatrixWorld(); C.pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); C.fr.setFromProjectionMatrix(C.pm);
    var px = cam.position.x, pz = cam.position.z, rmax = Math.min(cam.far, 560) + C.cell, h = C.cell / 2 + 6; C.vis.length = 0; // 9.6: мелочь не дальше 560 м, даже если дальность больше
    for (var i = 0; i < C.list.length; i++) {
      var e = C.list[i], dx = e.cx - px, dz = e.cz - pz, d2 = dx * dx + dz * dz; if (d2 > rmax * rmax) continue;
      C.box.min.set(e.cx - h, -2, e.cz - h); C.box.max.set(e.cx + h, 16, e.cz + h);
      if (d2 < 2500 || C.fr.intersectsBox(C.box)) C.vis.push(e);
    }
    C.last.copy(cam.position); C.lq.copy(cam.quaternion); C.fov = cam.fov; C.force = false;
  }
  R.propK.forEach(function (K, ki) {
    if (!moved && !K.dirty) return;
    var a = K.attr.array, src = K.src, n = 0;
    for (var c = 0; c < C.vis.length; c++) { var L = C.vis[c].by[ki]; if (!L) continue; for (var q = 0; q < L.length; q++) { var o = L[q] * 16, w = n * 16; for (var k = 0; k < 16; k++) a[w + k] = src[o + k]; n++; } }
    K.attr.clearUpdateRanges(); K.attr.addUpdateRange(0, Math.max(16, n * 16)); K.attr.needsUpdate = true;
    K.parts.forEach(function (m) { m.count = n; });
    K.dirty = false;
  });
}
function racePropKinds() {
  if (PROPKINDS) return PROPKINDS;
  function G(parts) { return geoMerge(parts); }
  function signTex(kind) {
    return canvasTex(128, 128, function (c) {
      c.clearRect(0, 0, 128, 128);
      if (kind === 0) { c.fillStyle = '#d62828'; c.beginPath(); for (var i = 0; i < 8; i++) { var a = (i + 0.5) / 8 * Math.PI * 2; c.lineTo(64 + Math.cos(a) * 60, 64 + Math.sin(a) * 60); } c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 5; c.stroke(); c.fillStyle = '#fff'; c.font = 'bold 34px Inter, Arial'; c.textAlign = 'center'; c.fillText('СТОП', 64, 77); }
      else if (kind === 1) { c.fillStyle = '#fff'; c.beginPath(); c.arc(64, 64, 60, 0, 7); c.fill(); c.lineWidth = 13; c.strokeStyle = '#d62828'; c.beginPath(); c.arc(64, 64, 52, 0, 7); c.stroke(); c.fillStyle = '#111'; c.font = 'bold 50px Inter, Arial'; c.textAlign = 'center'; c.fillText('60', 64, 82); }
      else if (kind === 2) { c.fillStyle = '#7a4a22'; c.fillRect(4, 24, 120, 80); c.strokeStyle = '#fff'; c.lineWidth = 4; c.strokeRect(9, 29, 110, 70); c.fillStyle = '#fff'; c.font = 'bold 22px Inter, Arial'; c.textAlign = 'center'; c.fillText('ВАСЯ', 64, 60); c.fillText('→ 300 м', 64, 88); }
      else if (kind === 3) { c.fillStyle = '#fff'; c.beginPath(); c.moveTo(64, 4); c.lineTo(124, 64); c.lineTo(64, 124); c.lineTo(4, 64); c.fill(); c.fillStyle = '#ffd23f'; c.beginPath(); c.moveTo(64, 22); c.lineTo(106, 64); c.lineTo(64, 106); c.lineTo(22, 64); c.fill(); }
      else if (kind === 4) { // 5.19.1 «Пешеходный переход»: синий квадрат, белый треугольник, человек на «зебре»
        c.fillStyle = '#fff'; c.fillRect(4, 4, 120, 120); c.fillStyle = '#1f5fb8'; c.fillRect(9, 9, 110, 110); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(64, 16); c.lineTo(112, 108); c.lineTo(16, 108); c.fill();
        c.fillStyle = '#111'; for (var zx = 34; zx < 96; zx += 12) c.fillRect(zx, 96, 7, 8); c.beginPath(); c.arc(66, 46, 7, 0, 7); c.fill(); c.lineWidth = 6; c.strokeStyle = '#111'; c.beginPath(); c.moveTo(64, 54); c.lineTo(60, 74); c.lineTo(50, 90); c.moveTo(60, 74); c.lineTo(72, 90); c.moveTo(63, 60); c.lineTo(76, 68); c.moveTo(62, 60); c.lineTo(50, 68); c.stroke(); }
      else { // 3.27 «Остановка запрещена»: синий круг, красный кант и крест
        c.fillStyle = '#d62828'; c.beginPath(); c.arc(64, 64, 60, 0, 7); c.fill(); c.fillStyle = '#1f5fb8'; c.beginPath(); c.arc(64, 64, 49, 0, 7); c.fill(); c.strokeStyle = '#d62828'; c.lineWidth = 11; c.beginPath(); c.moveTo(30, 30); c.lineTo(98, 98); c.moveTo(98, 30); c.lineTo(30, 98); c.stroke(); }
    });
  }
  var pole = mat('#9aa0a8'), dark = mat('#1f2228');
  var tor = function (r) { var g = new THREE.TorusGeometry(r, 0.018, 4, 10); return g; };
  TLM = { r: emis('#ff2a14', 0.2), y: emis('#ffae1a', 0.2), g: emis('#25ff8a', 0.2) };
  var signPole = G([{ geo: CylG(0.05, 0.05, 2.6, 8), y: 1.3 }]);
  var plate = new THREE.PlaneGeometry(0.95, 0.95); plate.translate(0, 2.35, 0.07);
  var list = [
    { id: 'urn', r: 0.5, y: 0.45, slow: 0.96, parts: [[CylG(0.32, 0.26, 0.9, 12), mat('#2f6b3a')]] },
    { id: 'cone', r: 0.45, y: 0.45, slow: 0.98, spark: '#ff7a1a', parts: [[ConeG(0.35, 0.9), mat('#ff7a1a', { emissive: '#5a2000', emissiveIntensity: 0.5 })]] },
    { id: 'crate', r: 0.55, y: 0.4, slow: 0.94, parts: [[RBox(0.8, 0.7, 0.8, 0.08), mat('#c89a5a')]] },
    { id: 'barrel', r: 0.5, y: 0.47, slow: 0.94, parts: [[CylG(0.38, 0.38, 0.95, 14), mat('#3d6fb3')]] },
    { id: 'bench', r: 1.0, y: 0.45, slow: 0.92, parts: [[G([{ geo: boxG(1.8, 0.1, 0.5) }, { geo: boxG(1.8, 0.4, 0.08), y: 0.25, z: -0.22 }, { geo: boxG(0.1, 0.45, 0.45), x: -0.75, y: -0.25 }, { geo: boxG(0.1, 0.45, 0.45), x: 0.75, y: -0.25 }]), mat('#8a5a33')]] },
    { id: 'hydrant', r: 0.4, y: 0.42, slow: 0.9, jet: 1, spark: '#9fd0ff', parts: [[G([{ geo: CylG(0.18, 0.22, 0.7, 10) }, { geo: SphG(0.19, 10, 8), y: 0.36 }, { geo: boxG(0.55, 0.12, 0.12), y: 0.1 }]), mat('#d62828')]] },
    { id: 'fence', r: 1.3, y: 0.6, slow: 0.93, parts: [[G([{ geo: boxG(3, 0.08, 0.06), y: 0.25 }, { geo: boxG(3, 0.08, 0.06), y: -0.25 }, { geo: boxG(0.1, 1.2, 0.1), x: -1.45 }, { geo: boxG(0.1, 1.2, 0.1), x: 1.45 }, { geo: boxG(0.08, 1.1, 0.04), x: -0.75 }, { geo: boxG(0.08, 1.1, 0.04) }, { geo: boxG(0.08, 1.1, 0.04), x: 0.75 }]), mat('#e8e2d0')]] },
    { id: 'barrier', r: 1.1, y: 0.45, slow: 0.84, dmg: 3, parts: [[boxG(2.2, 0.9, 0.6), mat('#c9c3bb')], [G([{ geo: boxG(2.22, 0.16, 0.62), y: 0.18 }]), mat('#e63946')]] },
    { id: 'pump', r: 0.6, y: 0.8, slow: 0.86, dmg: 2, parts: [[RBox(0.8, 1.6, 0.6, 0.08), mat('#e63946')]] },
    { id: 'lamp', r: 0.4, top: 1, slow: 0.88, dmg: 2, lines: ['МИНУС ФОНАРЬ!', 'СВЕТ ВЫРУБИЛ!', 'ЖКХ ЗАПЛАЧЕТ!'], parts: [[G([{ geo: CylG(0.08, 0.12, 5.2, 8), y: 2.6 }, { geo: boxG(0.08, 0.08, 1.05), y: 5.12, z: 0.5 }]), dark], [G([{ geo: SphG(0.22, 10, 8), y: 5.12, z: 1.0 }]), (LAMP_BULB = emis('#ffc890', 2.6), LAMP_BULB.userData.bulb = 1, LAMP_BULB)]] },
    // 7.16: светофор (секции горят по циклу - TLM в game.js) и чугунное пешеходное ограждение (секция 2,5 м)
    { id: 'tlight', r: 0.35, top: 1, slow: 0.9, dmg: 2, lines: ['СВЕТОФОР СНЕСЁН!', 'ЗЕЛЁНЫЙ НАВСЕГДА!', 'ГИБДД ЗАПЛАЧЕТ!'], parts: [[G([{ geo: CylG(0.07, 0.085, 3.5, 8), y: 1.75 }, { geo: boxG(0.36, 1.02, 0.26), y: 3.0, z: 0.05 }, { geo: boxG(0.52, 1.2, 0.03), y: 3.0, z: -0.09 },
      { geo: boxG(0.3, 0.05, 0.16), y: 3.36, z: 0.24 }, { geo: boxG(0.3, 0.05, 0.16), y: 3.05, z: 0.24 }, { geo: boxG(0.3, 0.05, 0.16), y: 2.74, z: 0.24 }]), mat('#23262a', { roughness: 0.55, metalness: 0.4 })],
      [G([{ geo: CylG(0.105, 0.105, 0.04, 16), y: 3.3, z: 0.18, rx: Math.PI / 2 }]), TLM.r], [G([{ geo: CylG(0.105, 0.105, 0.04, 16), y: 3.0, z: 0.18, rx: Math.PI / 2 }]), TLM.y], [G([{ geo: CylG(0.105, 0.105, 0.04, 16), y: 2.7, z: 0.18, rx: Math.PI / 2 }]), TLM.g]] },
    { id: 'ifence', r: 1.2, y: 0, slow: 0.95, parts: [[G((function () { var L = [{ geo: boxG(2.5, 0.05, 0.05), y: 0.95 }, { geo: boxG(2.5, 0.04, 0.04), y: 0.22 }, { geo: CylG(0.045, 0.06, 1.05, 8), x: -1.25, y: 0.52 }, { geo: SphG(0.07, 8, 6), x: -1.25, y: 1.08 }];
      for (var b = -0.96; b <= 0.97; b += 0.32) L.push({ geo: boxG(0.022, 0.7, 0.022), x: b, y: 0.58 }); L.push({ geo: tor(0.12), x: 0, y: 0.6 }); return L; })()), mat('#17191b', { roughness: 0.5, metalness: 0.55 })]] },
    { id: 'tree', r: 0.6, top: 1, slow: 0.82, dmg: 3, lie: 1.42, spark: '#5a9a45', lines: ['ДЕРЕВО СРУБИЛ!', 'ЛЕСОРУБ НА ЖИГЕ!', 'МИНУС БЕРЁЗКА!'], parts: treeParts(G) },
    { id: 'bush', r: 0.55, slow: 0.93, dmg: 0, lie: 0.9, spark: '#4a7a35', lines: ['ПО КУСТАМ!', 'ОЗЕЛЕНЕНИЕ - ВСЁ', 'ГАЗОН НЕ ТРОГАЛ - КУСТ ТРОГАЛ'], parts: bushParts() }
  ];
  for (var s = 0; s < 6; s++) list.push({ id: 'sign' + s, r: 0.35, top: 1, slow: 0.96, lines: ['ЗНАК СНЕСЁН!', 'ПДД? НЕ СЛЫШАЛ!', 'ГАИ ЭТО ЗАПОМНИТ!'], parts: [[signPole, pole], [plate, litMat({ map: signTex(s), roughness: 0.45, metalness: 0.3, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide })]] });
  var idx = {}; list.forEach(function (d, i) { idx[d.id] = i; });
  PROPKINDS = { list: list, idx: idx };
  return PROPKINDS;
}

/* =====================================================================
   ГОНКА v2: ЖИГА 2104 против ПОЛИЦИИ - ядро (машины, физика, урон, сеть)
   ===================================================================== */
var TLM = null; // 7.16: секции светофоров (общие материалы - один цикл на весь город)
function tlightTick(t) { if (!TLM) return; var c = t % 34, g = c < 15, y = (c >= 15 && c < 18) || (c >= 32), r = c >= 18 && c < 32;
  TLM.r.emissiveIntensity = r ? 3.2 : 0.12; TLM.y.emissiveIntensity = y ? 3.0 : 0.12; TLM.g.emissiveIntensity = g ? (c > 12 && Math.floor(c * 2) % 2 ? 0.12 : 3.0) : 0.12; }
var RACE_LIMIT = 180, RACE_PK = 8, CAR_R = 1.5, TASKS_WIN = 5, ULT_COST = 10, CIRC1 = [[0, 1.5]], TCIRC1 = [[0, 1.6]];
function carKg(c) { var S = c.spec || c.spec0; return (S && S.kg) || 1100; }
var RSPEC = { gegich: { max: 33, acc: 17, turn: 2.35, grip: 7.5, arm: 1 }, guard: { max: 34.5, acc: 18, turn: 2.2, grip: 8, arm: 0.8 } };
var RABIL = {
  gegich: [{ id: 'oil', name: 'МАСЛО', ico: '🛢️', cd: 9, key: 'E' }, { id: 'ketchup', name: 'КЕТЧУП', ico: '🍅', cd: 15, key: 'Q' }, { id: 'smoke', name: 'ДЫМ', ico: '💨', cd: 18, key: 'X' }],
  guard: [{ id: 'spikes', name: 'ШИПЫ', ico: '📌', cd: 10, key: 'E' }, { id: 'block', name: 'БЛОКПОСТ', ico: '🚧', cd: 20, key: 'Q' }, { id: 'taser', name: 'ТАЗЕР', ico: '⚡', cd: 16, key: 'X' }]
};
// [порог здоровья для чужой машины, деталь, порог для своей и бота] - у своих детали отлетают по месту удара (carImpact), это запасной путь (пули, взрывы)
var DETACH = [[88, 'mirror', 50], [84, 'mirrorR', 46], [72, 'bumpF', 40], [62, 'hood', 32], [52, 'doorL', 28], [48, 'glass', 26], [40, 'bumpR', 22], [36, 'rack', 18], [28, 'trunk', 14], [18, 'doorR', 10], [10, 'packet', 9], [30, 'hlL', 16], [30, 'hlR', 12], [26, 'tlL', 15], [26, 'tlR', 11]];
var DETACH_SET = { mirror: 1, bumpF: 1, bumpR: 1, rack: 1, packet: 1, hood: 1, trunk: 1, doorL: 1, doorR: 1 };
function pick(a) { return a[Math.floor(Math.random() * a.length)]; }

/* ---------- модели ---------- */
function mergeModel(root, keepFn) {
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
var VC_TOON = null, EM_VC = null, EM_K = 3;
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
function vcMats() {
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
function vcCollapse(o, vm) {
  if (o.isMesh) { if (!o.children.length && vcPlain(o.material)) { o.geometry = vcGeo([{ geo: o.geometry, m: new THREE.Matrix4(), c: [o.material.color.r, o.material.color.g, o.material.color.b], r: vcPbr(o.material) }]); o.material = vm; } return; }
  o.updateMatrixWorld(true);
  var inv = new THREE.Matrix4().copy(o.matrixWorld).invert(), acc = vcAcc(), list = [];
  o.traverse(function (c) { if (c.isMesh && !c.userData.noOutline) list.push(c); });
  if (list.length < 2) return;
  list.forEach(function (c) { vcClassify(c, inv, acc); c.parent.remove(c); });
  vcEmit(acc, o, vm);
}
function mergeModelVC(root, keepFn, vm) {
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
function hlConeTex() { // 7.16: мягкое пятно фар на асфальте - два овала с плавным спадом, без острых краёв «треугольника»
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
/* ================= МАШИНЫ (этап 3): модели из src/vehicles =================
   Кузов машины игрока и полиции - один меш (детали отрываются схлопыванием своих вершин, вмятины продавливают
   их же), огни - второй (стоп-сигналы ярче при торможении), стёкла - третий, номера и надписи - четвёртый,
   колёса - один InstancedMesh. Было 20-35 вызовов отрисовки на машину, стало 6-8. */
var CM = null;
function carM() {
  if (CM) return CM;
  CM = carMats(PBR, CLEARCOAT, 1); CM.dec.map = decalAtlas(); pplRifle(CM.body); // 7.17: автомат героев - кузовной материал
  CM.sh = new THREE.MeshBasicMaterial({ map: cachedTex('carsh', function () { return canvasTex(64, 128, function (c) { var gr = c.createRadialGradient(32, 64, 4, 32, 64, 60); gr.addColorStop(0, 'rgba(0,0,0,0.82)'); gr.addColorStop(0.55, 'rgba(0,0,0,0.6)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); /* 9.5: гуще - машина «впечатана» в асфальт */ c.fillStyle = gr; c.fillRect(0, 0, 64, 128); }); }), transparent: true, depthWrite: false });
  return CM;
}
/* склейка геометрий машины (кузов + колёса для трафика): позиции, нормали, цвет, PBR, номер детали */
function vcMerge(list) {
  var nV = 0, nI = 0; list.forEach(function (p) { nV += p.g.attributes.position.count; nI += p.g.index.count; });
  var pos = new Float32Array(nV * 3), nor = new Float32Array(nV * 3), col = new Float32Array(nV * 3), pb = new Float32Array(nV * 3), part = new Uint8Array(nV), idx = new Uint32Array(nI), vo = 0, io = 0, v = new THREE.Vector3(), nm = new THREE.Matrix3();
  list.forEach(function (p) {
    var g = p.g, P = g.attributes.position, N = g.attributes.normal, C = g.attributes.color, B = g.attributes.pbr, I = g.index, pa = g.userData.part, i;
    if (p.m) nm.getNormalMatrix(p.m);
    for (i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i); if (p.m) v.applyMatrix4(p.m); v.toArray(pos, (vo + i) * 3);
      v.fromBufferAttribute(N, i); if (p.m) v.applyMatrix3(nm).normalize(); v.toArray(nor, (vo + i) * 3);
      col[(vo + i) * 3] = C.getX(i); col[(vo + i) * 3 + 1] = C.getY(i); col[(vo + i) * 3 + 2] = C.getZ(i);
      pb[(vo + i) * 3] = B.getX(i); pb[(vo + i) * 3 + 1] = B.getY(i); pb[(vo + i) * 3 + 2] = B.getZ(i);
      part[vo + i] = pa ? pa[i] : 0;
    }
    for (i = 0; i < I.count; i++) idx[io + i] = I.getX(i) + vo;
    vo += P.count; io += I.count;
  });
  var out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.BufferAttribute(col, 3)); out.setAttribute('pbr', new THREE.BufferAttribute(pb, 3));
  out.setIndex(new THREE.BufferAttribute(idx, 1)); out.computeBoundingSphere(); out.userData.part = part;
  return out;
}
/* модель для гонки: интерфейс как у прежней (root, body, wheels, hl, br, nf, jets, cone, shadow, mats, off) */
function makeCarModel(type, o) {
  o = o || {};
  var V = buildVehicle(type, Object.assign({ glass: true }, o)), C = carM(), i;
  var root = new THREE.Group(), out = new THREE.Group(); out.rotation.order = 'YXZ'; root.add(out);
  var bodyM = cloneMat(C.body), emM = cloneMat(C.em);
  var body = new THREE.Mesh(V.body, bodyM); body.castShadow = true; body.receiveShadow = true; out.add(body);
  var em = null; if (V.em) { em = new THREE.Mesh(V.em, emM); out.add(em); }
  var gm = null, glM = null; if (V.glass) { glM = crackPatch(C.glass.clone()); glM.opacity = V.glassOp; if (V.tint) glM.color.set(V.tint); gm = new THREE.Mesh(V.glass, glM); gm.renderOrder = 2; out.add(gm); }
  var dec = null; if (V.dec) { dec = new THREE.Mesh(V.dec, C.dec); dec.receiveShadow = true; out.add(dec); }
  var M = { v3: true, root: root, body: out, V: V, type: type, L: V.L, W: V.W, H: V.H, bodyMesh: body, emMesh: em, glassMesh: gm, decMesh: dec, emM: emM,
    wheels: [], wim: [], hl: [], br: [], nf: [], jets: [], parts: {}, glass: gm ? [gm] : [], mats: [{ m: bodyM, base: bodyM.color.clone() }], off: {}, hpShown: 100,
    glM: glM, zoff: {}, offP: new Uint8Array(32), crack: 0, crackP: glM ? glM.userData.uCrackP.value : new THREE.Vector3() };
  // колёса: невидимые «держатели» (крутит логика) -> матрицы экземпляров
  var byG = new Map();
  V.wheels.forEach(function (w) { var g = V.wheelGeos[w.g]; if (!byG.has(g)) byG.set(g, []); byG.get(g).push(w); });
  byG.forEach(function (ws, g) {
    var im = new THREE.InstancedMesh(g, C.body, ws.length); im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; root.add(im); M.wim.push(im);
    ws.forEach(function (w, k) {
      var p = new THREE.Object3D(); p.name = 'wheel'; p.position.set(w.x, w.y, w.z); p.rotation.order = 'YZX'; p.rotation.y = w.side < 0 ? Math.PI : 0;
      p.userData = { side: w.side, steer: w.steer, y0: w.y, r: w.r, im: im, k: k, rear: w.rear }; p.updateMatrix(); im.setMatrixAt(k, p.matrix); M.wheels.push(p);
    });
  });
  var rw = M.wheels.filter(function (w) { return w.userData.rear; }); M.rearZ = rw.length ? rw[rw.length - 1].position.z : V.L * 0.3; M.trackR = rw.length ? Math.abs(rw[0].position.x) : 0.75;
  V.hl.forEach(function (p) { var h = glow('#fff1c4', 1.5, out, 0.9, null, true); h.position.set(p[0], p[1], p[2]); M.hl.push(h); });
  V.tl.forEach(function (p) { var b = glow('#ff2a2a', 1.0, out, 0.35, null, true); b.position.set(p[0], p[1], p[2]); M.br.push(b); });
  var ex = V.ex[0] || [0.45, 0.3, V.L / 2 + 0.2];
  for (i = 0; i < 2; i++) { var f = glow(i ? '#ffd23f' : '#3bb4ff', 1.2 - i * 0.4, out, 0, null, true); f.position.set(ex[0], ex[1], ex[2] + i * 0.25); M.nf.push(f); }
  M.wheels.slice(0, 4).forEach(function (w) { var j = glow('#5cc8ff', 2.2, out, 0, null, true); j.position.set(w.position.x, -0.1, w.position.z); M.jets.push(j); });
  var cone = new THREE.Mesh(new THREE.PlaneGeometry(6, 13), new THREE.MeshBasicMaterial({ map: cachedTex('hlcone3', hlConeTex), color: LOOK.hlPool, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  cone.rotation.x = -Math.PI / 2; cone.position.set(0, 0.05, -V.L / 2 - 6.5); out.add(cone); M.cone = cone;
  var shadow = new THREE.Mesh(new THREE.PlaneGeometry(V.W * 1.45, V.L * 1.2), C.sh); shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.04; root.add(shadow); M.shadow = shadow;
  if (V.red) { M.redM = C.lamp('#ff1a26'); M.bluM = C.lamp('#1e52ff'); M.redM.userData.anim = M.bluM.userData.anim = true; out.add(new THREE.Mesh(V.red, M.redM)); out.add(new THREE.Mesh(V.blue, M.bluM)); }
  var pa = V.body.userData.part, seen = {}; for (i = 0; i < pa.length; i++) seen[pa[i]] = 1; for (var k in seen) if (PART_NAME[k]) M.parts[PART_NAME[k]] = true;
  if (gm) M.parts.glass = true;
  // 9.2: водитель - настоящая модель (Гегич, ДПС, прохожий) в позе за рулём; голова там, где камера из салона (V.seat)
  if (o.driver && !o.lite && V.seat) {
    var dm = o.driver === 'gegich' ? 'gegich' : o.driver === 'cop' ? 'cop' : 'man2', drv = personSlot(dm, 'drive', true); // 9.8б: флаг «глаза в точку места» - до посадки модели (иначе водитель сидел на крыше)
    drv.position.set(V.seat[0], V.seat[1], V.seat[2]); out.add(drv); M.driver = drv; // место = глаза водителя
  }
  return M;
}
/* высота земли под каждым колесом (относительно машины): наклон кузова по земле и ход подвески */
function carGround(car, M) {
  var ca = Math.cos(car.a), sa = Math.sin(car.a), W = M.wheels, G = M.gnd || (M.gnd = new Float32Array(W.length)), hF = 0, nF = 0, hB = 0, nB = 0, hL = 0, nL = 0, hR = 0, nR = 0;
  if (!M.wb) { var zs = W.map(function (w) { return w.position.z; }); M.wb = Math.max(1, Math.max.apply(null, zs) - Math.min.apply(null, zs)); }
  for (var i = 0; i < W.length; i++) {
    var p = W[i].position, h = rwGroundH(car.x + p.x * ca + p.z * sa, car.z - p.x * sa + p.z * ca, car.y + 0.5) - car.y;
    h = h < -0.5 ? -0.5 : (h > 0.5 ? 0.5 : h); G[i] = h;
    if (p.z < 0) { hF += h; nF++; } else { hB += h; nB++; }
    if (p.x < 0) { hL += h; nL++; } else { hR += h; nR++; }
  }
  hF /= nF || 1; hB /= nB || 1; hL /= nL || 1; hR /= nR || 1;
  return { pitch: Math.atan2(hF - hB, M.wb), roll: -Math.atan2(hL - hR, (M.trackR || 0.75) * 2), dy: (hF + hB) / 2, h: G };
}
function buildGegCar() { return makeCarModel('zhiga', { driver: 'gegich' }); }
function buildCopCar(ci, type) {
  var C = makeCarModel(type || (ci % 2 ? 'uaz' : 'vesta'), { police: true, driver: 'cop' }), V = C.V, B = V.bar; C.copType = type || (ci % 2 ? 'uaz' : 'vesta');
  C.lr = glow('#ff2030', 2.6, C.body, 0.9, null, true); C.lb = glow('#2a5bff', 2.6, C.body, 0.9, null, true);
  if (B) { C.lr.position.set(B.red[0], B.red[1] + 0.1, B.red[2]); C.lb.position.set(B.blue[0], B.blue[1] + 0.1, B.blue[2]); } else { C.lr.position.set(-0.45, 2.0, 0); C.lb.position.set(0.45, 2.0, 0); }
  var pool = cachedTex('sirpool', function () { return canvasTex(128, 128, function (c) { var gr = c.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,0.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, 128, 128); }); });
  C.pr = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.MeshBasicMaterial({ map: pool, color: '#ff2030', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); C.pr.rotation.x = -Math.PI / 2; C.pr.position.set(-2.5, 0.06, 0); C.root.add(C.pr);
  C.pb = C.pr.clone(); C.pb.material = C.pr.material.clone(); C.pb.material.color.set('#2a5bff'); C.pb.position.x = 2.5; C.root.add(C.pb);
  return C;
}
/* трафик и парковки: на тип машины - одна облегчённая геометрия с белой краской (цвет - у экземпляра батча) */
var TRAF_GEO = {};
function trafGeo(type, paint) {
  var key = type + (paint || ''); if (TRAF_GEO[key]) return TRAF_GEO[key];
  var V = buildVehicle(type, { paint: paint || null, lite: true, glass: false, police: false, packet: false }), list = [{ g: V.body }];
  V.wheels.forEach(function (w) { var m = new THREE.Matrix4().makeRotationY(w.side < 0 ? Math.PI : 0); m.setPosition(w.x, w.y, w.z); list.push({ g: V.wheelGeos[w.g], m: m }); });
  V.bodyAll = vcMerge(list); V.body.dispose();
  return TRAF_GEO[key] = V;
}
var HAS_MD = null;
function buildTrafficCar(n) {
  if (HAS_MD === null) HAS_MD = renderer.extensions.has('WEBGL_multi_draw');
  var type = vehType(n), col = vehCol(n), C = carM(), g = new THREE.Group(), V = trafGeo(type, HAS_MD ? null : col);
  var b = new THREE.Mesh(V.bodyAll, C.body); b.castShadow = true; b.receiveShadow = true; b.userData.tint = new THREE.Color(col); g.add(b);
  if (V.em) g.add(new THREE.Mesh(V.em, C.em));
  if (V.dec) g.add(new THREE.Mesh(V.dec, C.dec));
  V.hl.forEach(function (p) { var h = glow('#fff1c4', 1.3, g, 0.75, null, true); h.position.set(p[0], p[1], p[2]); });
  V.tl.forEach(function (p) { var h = glow('#ff2a2a', 0.9, g, 0.35, null, true); h.position.set(p[0], p[1], p[2]); });
  var orig = []; g.traverse(function (o) { if (o.isMesh) orig.push([o, o.material]); }); g.userData.orig = orig; g.userData.type = type; g.userData.L = V.L; g.userData.W = V.W;
  return g;
}
var BURNT = null;
function setBurnt(m, on) { if (!BURNT) BURNT = mat('#2a2522'); m.userData.burnt = !!on; (m.userData.orig || []).forEach(function (p) { p[0].material = on ? (p[1].transparent ? p[1] : BURNT) : p[1]; }); }
/* отрыв детали: треугольники детали -> обломок (с вмятинами как есть), её вершины в кузове схлопываются */
function carPartGeo(g, pid) {
  var I = g.index.array, pa = g.userData.part, A = g.attributes, map = new Map(), n = 0, sel = [];
  for (var t = 0; t < I.length; t += 3) if (pa[I[t]] === pid && pa[I[t + 1]] === pid && pa[I[t + 2]] === pid) sel.push(I[t], I[t + 1], I[t + 2]);
  if (!sel.length) return null;
  var idx = new Uint32Array(sel.length); sel.forEach(function (v, k) { var m = map.get(v); if (m === undefined) { m = n++; map.set(v, m); } idx[k] = m; });
  var out = new THREE.BufferGeometry();
  ['position', 'normal', 'color', 'pbr', 'uv'].forEach(function (nm) { var a = A[nm]; if (!a) return; var s = a.itemSize, arr = new Float32Array(n * s); map.forEach(function (m, v) { for (var q = 0; q < s; q++) arr[m * s + q] = a.array[v * s + q]; }); out.setAttribute(nm, new THREE.BufferAttribute(arr, s)); });
  out.setIndex(new THREE.BufferAttribute(idx, 1)); out.computeBoundingSphere();
  return out;
}
function carPartSet(R, M, name, off, car) {
  if (name === 'glass') {
    if (M.glassMesh) M.glassMesh.visible = !off;
    if (off && R) { var gp = new THREE.Vector3(0, 1.3, 0); M.body.localToWorld(gp); R.fx.emit('spark', gp.x, gp.y, gp.z, '#cfe8ff', 26, 5, 0.6, 3); }
    return;
  }
  var pid = PART[name]; if (pid === undefined) return;
  if (M.offP) M.offP[pid] = off ? 1 : 0;
  if (name === 'rack' && off && M.bodyMesh && !M.off.packet) { // багажник оторвало - пакет ложится на крышу
    var bg = M.bodyMesh.geometry, bp = bg.userData.part, ba = bg.attributes.position.array; if (!bg.userData.orig) bg.userData.orig = ba.slice();
    for (var bv = 0; bv < bp.length; bv++) if (bp[bv] === PART.packet) ba[bv * 3 + 1] -= 0.1;
    bg.attributes.position.needsUpdate = true;
  }
  var pieces = [];
  [M.bodyMesh, M.emMesh, M.decMesh, M.glassMesh].forEach(function (ms) {
    if (!ms) return; var g = ms.geometry, P = g.attributes.position, pa = g.userData.part; if (!pa) return;
    var o = g.userData.orig, arr = P.array, hit = false, cx = 0, cy = 0, cz = 0, cnt = 0, v;
    for (v = 0; v < pa.length; v++) if (pa[v] === pid) { hit = true; break; }
    if (!hit) return;
    if (!o) o = g.userData.orig = arr.slice();
    if (off) {
      if (R && ms !== M.glassMesh) { var pg = carPartGeo(g, pid); if (pg) pieces.push(new THREE.Mesh(pg, ms.material)); }
      for (v = 0; v < pa.length; v++) if (pa[v] === pid) { cx += arr[v * 3]; cy += arr[v * 3 + 1]; cz += arr[v * 3 + 2]; cnt++; }
      cx /= cnt; cy /= cnt; cz /= cnt;
      for (v = 0; v < pa.length; v++) if (pa[v] === pid) { arr[v * 3] = cx; arr[v * 3 + 1] = cy; arr[v * 3 + 2] = cz; }
    } else for (v = 0; v < pa.length; v++) if (pa[v] === pid) { arr[v * 3] = o[v * 3]; arr[v * 3 + 1] = o[v * 3 + 1]; arr[v * 3 + 2] = o[v * 3 + 2]; }
    P.needsUpdate = true;
  });
  if (pieces.length && R) R.fx.flingPieces(pieces, M.body, car);
}
function carRestore(M) {
  [M.bodyMesh, M.emMesh, M.decMesh, M.glassMesh].forEach(function (ms) {
    if (!ms) return; var g = ms.geometry, o = g.userData.orig;
    if (o) { g.attributes.position.array.set(o); g.attributes.position.needsUpdate = true; }
    if (g.userData.dented) { if (g.userData.origN) { g.attributes.normal.array.set(g.userData.origN); g.attributes.normal.needsUpdate = true; } g.userData.dented = false; }
    if (g.userData.dl) g.userData.dl.length = 0;
  });
  if (M.glassMesh) M.glassMesh.visible = true;
}
/* ---------- повреждения (этап 3.2): вмятина в месте удара, детали отлетают по зоне удара (перед, зад, борта),
   стёкла трескаются от места удара и потом бьются, фары и фонари бьются, дым и огонь - по уровню (placeModels) ---------- */
var ZONE = { F: [[15, 'bumpF'], [24, 'hl'], [40, 'hood'], [58, 'hl2']], B: [[15, 'bumpR'], [24, 'tl'], [44, 'trunk'], [60, 'tl2']], L: [[8, 'mirror'], [36, 'doorL']], R: [[8, 'mirrorR'], [36, 'doorR']] };
function hash01(v) { return ((Math.imul(v, 2654435761) >>> 0) % 10007) / 10007; }
/* продавить кузов: вершины ближе rad к точке (px, py, pz) уходят внутрь по (-nx, -nz) и чуть вверх/вниз (смятие).
   Шум - по точке сетки сечений (weld), чтобы копии вершины на стыке деталей двигались вместе и швы не расходились. */
function carDent(M, px, py, pz, nx, nz, D, rad) {
  var r2 = rad * rad, offP = M.offP;
  [M.bodyMesh, M.emMesh, M.decMesh, M.glassMesh].forEach(function (ms) {
    if (!ms) return; var g = ms.geometry, P = g.attributes.position, a = P.array, n = P.count, pa = g.userData.part, W = g.userData.weld, v;
    if (!g.userData.origN) g.userData.origN = g.attributes.normal.array.slice();
    var o = g.userData.orig || (g.userData.orig = a.slice()), dl = g.userData.dl || (g.userData.dl = []), d0 = dl.length;
    for (v = 0; v < n; v++) {
      if (pa && offP[pa[v]]) continue; // оторванные детали не трогаем (их вершины схлопнуты)
      var i3 = v * 3, ox = o[i3], oy = o[i3 + 1], oz = o[i3 + 2], dx = ox - px, dy = (oy - py) * 0.7, dz = oz - pz, d2 = dx * dx + dy * dy + dz * dz;
      if (d2 >= r2) continue;
      var f = 1 - Math.sqrt(d2) / rad; f *= f * (0.7 + 0.6 * hash01(W && W[v] >= 0 ? W[v] : v));
      var cx = a[i3] - nx * D * f - ox, cy = a[i3 + 1] + (oy > py + 0.15 ? 0.3 : -0.12) * D * f - oy, cz = a[i3 + 2] - nz * D * f - oz, cl = Math.sqrt(cx * cx + cy * cy + cz * cz);
      if (cl > 0.3) { var k = 0.3 / cl; cx *= k; cy *= k; cz *= k; }
      a[i3] = ox + cx; a[i3 + 1] = oy + cy; a[i3 + 2] = oz + cz; dl.push(v);
    }
    if (dl.length > d0) { P.needsUpdate = true; g.userData.dented = true; if (ms !== M.glassMesh) M.dirtyN = true; else dl.length = 0; }
  });
}
/* нормали после вмятин - только вокруг сдвинутых вершин (весь кузов пересчитывать дорого: ~20 мс на среднем телефоне):
   соседние треугольники -> их вершины -> нормаль по всем их треугольникам; копии вершины на стыках деталей - общая нормаль */
function carAdj(g) {
  if (g.userData.adj) return g.userData.adj;
  var I = g.index.array, n = g.attributes.position.count, off = new Int32Array(n + 1), k;
  for (k = 0; k < I.length; k++) off[I[k] + 1]++;
  for (k = 0; k < n; k++) off[k + 1] += off[k];
  var fill = off.slice(0, n), tri = new Int32Array(I.length), W = g.userData.weld, wmap = null;
  for (k = 0; k < I.length; k++) tri[fill[I[k]]++] = (k / 3) | 0;
  if (W) { wmap = new Map(); for (k = 0; k < n; k++) if (W[k] >= 0) { var L = wmap.get(W[k]); if (!L) wmap.set(W[k], L = []); L.push(k); } }
  return (g.userData.adj = { off: off, tri: tri, wmap: wmap, mv: new Uint32Array(n), mt: new Uint32Array(I.length / 3), st: 0 });
}
function carNormalsLocal(g) {
  var dl = g.userData.dl; if (!dl || !dl.length) return;
  var A = carAdj(g), I = g.index.array, P = g.attributes.position.array, N = g.attributes.normal.array, W = g.userData.weld, st = ++A.st, V = [], k, q, v, u, t;
  for (k = 0; k < dl.length; k++) { v = dl[k]; for (q = A.off[v]; q < A.off[v + 1]; q++) { t = A.tri[q]; if (A.mt[t] === st) continue; A.mt[t] = st; for (var e = 0; e < 3; e++) { u = I[t * 3 + e]; if (A.mv[u] !== st) { A.mv[u] = st; V.push(u); } } } }
  dl.length = 0;
  for (k = 0; k < V.length; k++) {
    v = V[k]; var sx = 0, sy = 0, sz = 0;
    for (q = A.off[v]; q < A.off[v + 1]; q++) {
      var t3 = A.tri[q] * 3, a = I[t3] * 3, b = I[t3 + 1] * 3, c = I[t3 + 2] * 3;
      var ax = P[b] - P[a], ay = P[b + 1] - P[a + 1], az = P[b + 2] - P[a + 2], bx = P[c] - P[a], by = P[c + 1] - P[a + 1], bz = P[c + 2] - P[a + 2];
      sx += ay * bz - az * by; sy += az * bx - ax * bz; sz += ax * by - ay * bx;
    }
    var l = Math.sqrt(sx * sx + sy * sy + sz * sz); if (l > 1e-12) { N[v * 3] = sx / l; N[v * 3 + 1] = sy / l; N[v * 3 + 2] = sz / l; }
  }
  if (A.wmap) {
    var done = new Set();
    for (k = 0; k < V.length; k++) {
      v = V[k]; if (W[v] < 0 || done.has(W[v])) continue; done.add(W[v]);
      var L = A.wmap.get(W[v]); if (!L || L.length < 2) continue;
      var nx = 0, ny = 0, nz = 0; for (q = 0; q < L.length; q++) { nx += N[L[q] * 3]; ny += N[L[q] * 3 + 1]; nz += N[L[q] * 3 + 2]; }
      var ln = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; for (q = 0; q < L.length; q++) { N[L[q] * 3] = nx / ln; N[L[q] * 3 + 1] = ny / ln; N[L[q] * 3 + 2] = nz / ln; }
    }
  }
  g.attributes.normal.needsUpdate = true;
}
/* заранее (на экране загрузки): копии исходных позиций и нормалей и соседство треугольников - первый удар без рывка */
function carPrep(M) {
  if (!M || !M.v3) return;
  [M.bodyMesh, M.emMesh, M.decMesh, M.glassMesh].forEach(function (ms) {
    if (!ms) return; var g = ms.geometry;
    if (!g.userData.orig) g.userData.orig = g.attributes.position.array.slice();
    if (!g.userData.origN) g.userData.origN = g.attributes.normal.array.slice();
    if (ms !== M.glassMesh) carAdj(g);
  });
  // прогрев: вмятина нулевой глубины и пересчёт нормалей - функции компилируются заранее, потом всё возвращаем
  for (var k = 0; k < 4; k++) { carDent(M, 0, 0.6, -M.L / 2, 0, -1, 0, 0.6); carNormals(M); }
  [M.bodyMesh, M.emMesh, M.decMesh, M.glassMesh].forEach(function (ms) { if (!ms) return; var g = ms.geometry; g.attributes.normal.array.set(g.userData.origN); g.attributes.normal.needsUpdate = true; g.userData.dented = false; if (g.userData.dl) g.userData.dl.length = 0; });
  M.dirtyN = false;
}
function carNormals(M) { [M.bodyMesh, M.emMesh, M.decMesh].forEach(function (ms) { if (ms) carNormalsLocal(ms.geometry); }); }
function carDetach(R, car, name) {
  var M = car.M; if (!M || !M.v3 || !M.parts[name] || M.off[name]) return;
  M.zoff[name] = 1; M.off[name] = 1; carPartSet(R, M, name, true, car);
  if (/^(hl|tl)/.test(name)) { var p = new THREE.Vector3((name.slice(-1) === 'L' ? -1 : 1) * M.W * 0.33, 0.7, (name[0] === 'h' ? -1 : 1) * M.L * 0.5); M.body.localToWorld(p); R.fx.emit('spark', p.x, p.y, p.z, name[0] === 'h' ? '#eef6ff' : '#ff5040', 10, 3, 0.5, 2); if (car.local) RA.glass(); }
  else if (name === 'glass' && car.local) RA.glass();
}
/* удар в точке (wx, wz) с силой imp: вмятина, урон зоне, детали зоны, трещины стёкол. visual - только вмятина (чужая машина) */
function carImpact(R, car, wx, wz, imp, visual) {
  var M = car.M; if (!M || !M.v3 || car.foot || imp < 6.5) return;
  var dx = wx - car.x, dz = wz - car.z, ca = Math.cos(car.a), sa = Math.sin(car.a);
  var lx = dx * ca - dz * sa, lz = dx * sa + dz * ca, hx = M.W / 2, hz = M.L / 2;
  var t = Math.min(hx / Math.max(1e-3, Math.abs(lx)), hz / Math.max(1e-3, Math.abs(lz))), px = lx * t, pz = lz * t, nl = Math.hypot(px, pz) || 1;
  var S = car.spec || car.spec0 || RSPEC[car.role] || {}, arm = clamp(S.arm || 1, 0.25, 1.4), py = Math.min(M.H * 0.42, 0.75);
  carDent(M, px, py, pz, px / nl, pz / nl, clamp((imp - 6) * 0.011 * (0.5 + arm * 0.5), 0.008, 0.15), clamp(0.4 + imp * 0.025, 0.45, 1.05));
  if (visual) return;
  var zone = Math.abs(lz) / hz > Math.abs(lx) / hx ? (lz < 0 ? 'F' : 'B') : (lx < 0 ? 'L' : 'R');
  var zd = car.zd || (car.zd = { F: 0, B: 0, L: 0, R: 0 }), add = (imp - 6) * 1.6 * arm, before = zd[zone];
  zd[zone] += add;
  ZONE[zone].forEach(function (q) {
    if (before >= q[0] || zd[zone] < q[0]) return;
    var nm = q[1];
    if (nm === 'hl' || nm === 'hl2' || nm === 'tl' || nm === 'tl2') nm = nm.slice(0, 2) + (((lx < 0) === (nm.length === 2)) ? 'L' : 'R');
    carDetach(R, car, nm);
  });
  // стёкла: трещины от места удара, при сильных ударах - вдребезги
  M.crack = Math.min(1.2, (M.crack || 0) + add / 70); M.crackP.set(px * 0.8, Math.max(py, M.H * 0.6), pz * 0.8);
  if (M.crack >= 1) carDetach(R, car, 'glass');
}
/* ремонт (мойка, возрождение): кузов как новый */
function carRepair(car) {
  var M = car.M; if (!M || !M.v3) return;
  carRestore(M); M.off = {}; M.zoff = {}; M.offP.fill(0); M.crack = 0; M.dirtyN = false; car.zd = null;
  M.mats.forEach(function (m) { m.m.color.copy(m.base); }); M.hpShown = -1;
}
function CarBatch() { this.items = []; this.byMat = new Map(); this.batches = []; this.bs = new THREE.Sphere(new THREE.Vector3(0, -1e5, 0), 1); this.box = new THREE.Box3(); }
/*
 * Этап 2.2: ореолы фар, стопов, нитро и мигалок всех машин - одним вызовом отрисовки (было по спрайту на огонёк).
 * Спрайты остаются в моделях (игра включает/гасит их как раньше), но рисуются не сами - их переводят в слой 1,
 * а положение, размер и цвет каждый кадр переносятся в общий набор экземпляров. Дальние - гаснут в тумане.
 */
function GlowBatch(max) {
  var g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  this.pos = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3).setUsage(THREE.DynamicDrawUsage);
  this.size = new THREE.InstancedBufferAttribute(new Float32Array(max), 1).setUsage(THREE.DynamicDrawUsage);
  this.col = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3).setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('iPos', this.pos); g.setAttribute('iSize', this.size); g.setAttribute('iCol', this.col); g.instanceCount = 0;
  this.mat = new THREE.ShaderMaterial({
    uniforms: { uMap: { value: GLOW }, uFog: { value: new THREE.Vector2(80, 430) } },
    vertexShader: 'attribute vec3 iPos; attribute float iSize; attribute vec3 iCol; uniform vec2 uFog; varying vec2 vUv; varying vec3 vCol;'
      + ' void main() { vec4 mv = viewMatrix * vec4(iPos, 1.0); mv.xy += position.xy * iSize; vUv = position.xy + 0.5;'
      + ' vCol = iCol * (1.0 - smoothstep(uFog.x, uFog.y, -mv.z)); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform sampler2D uMap; varying vec2 vUv; varying vec3 vCol; void main() { vec4 t = texture2D(uMap, vUv); gl_FragColor = vec4(vCol * t.rgb, t.a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 3;
  this.list = []; this.max = max;
}
function buildVasya() {
  // 9.2: Вася - настоящая модель (до загрузки - место под неё); в гонке его заменяет pplHero('vasya')
  var p = personSlot('vasya');
  var tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: textTex(['ВАСЯ НАРКОМАН'], 'rgba(20,20,30,0.75)', '#ffd23f', 512, 96, 44), depthTest: false })); tag.scale.set(3.4, 0.64, 1); tag.position.y = 2.45; p.add(tag);
  p.refs = {}; ['armL', 'armR', 'legL', 'legR', 'head', 'upper', 'pelvis', 'wbag'].forEach(function (n) { p.refs[n] = new THREE.Object3D(); p.add(p.refs[n]); });
  return p;
}
function buildBeacon() {
  var g = new THREE.Group();
  var tex = cachedTex('beam', function () { return canvasTex(16, 128, function (c) { var gr = c.createLinearGradient(0, 128, 0, 0); gr.addColorStop(0, 'rgba(255,230,120,0.75)'); gr.addColorStop(1, 'rgba(255,230,120,0)'); c.fillStyle = gr; c.fillRect(0, 0, 16, 128); }); });
  var beam = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 46, 20, 1, true), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); beam.position.y = 23; g.add(beam);
  var ring = new THREE.Mesh(new THREE.RingGeometry(3, 3.6, 40), new THREE.MeshBasicMaterial({ color: '#ffd23f', transparent: true, opacity: 0.8, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.08; g.add(ring);
  var bag = new THREE.Group(); bag.position.y = 2; g.add(bag);
  rbox(1.3, 1.5, 0.9, 0.2, mat('#ffc83d'), 0, 0, 0, bag); var lb = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.4), new THREE.MeshBasicMaterial({ map: textTex(['ПАКЕТ'], null, '#1d2026', 256, 80, 50), transparent: true })); lb.position.set(0, 0.1, 0.47); bag.add(lb);
  mesh(TorG(0.3, 0.05, Math.PI), mat('#ffc83d'), 0, 0.75, 0, bag);
  addOutline(bag, 0.03);
  var gl = glow('#ffd23f', 5, g, 0.6, null, true); gl.position.y = 2;
  g.userData = { bag: bag, ring: ring };
  return g;
}

/* ---------- частицы, следы, обломки ---------- */
function RFx(sc) {
  // этап 4.3: частицы на видеокарте (render/particles.js) - процессор только записывает рождение частицы
  var q = QL.Q.p.particles, cap = q >= 1.5 ? 2560 : (q >= 1 ? 1536 : (q >= 0.5 ? 1024 : 512));
  this.gpu = new GpuFx({ scene: sc, noise: noiseTex(), cap: cap, q: q, pbr: PBR, debris: q >= 1 ? 320 : 160, casings: q >= 1 ? 96 : 48, ground: function (x, z, y) { var b = rwBaseY(x, z); return y - b > 2.5 ? rwGroundH(x, z, y) : b; } }); // земля для отскока: растр (быстро), высоко над ним (мост) - точно
  this.q = q;
  var sk = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.28, 0.9), new THREE.MeshBasicMaterial({ color: '#111111', transparent: true, opacity: 0.45, depthWrite: false }), 360);
  var M = new THREE.Matrix4(); M.makeScale(0, 0, 0); for (var i = 0; i < 360; i++) sk.setMatrixAt(i, M); sc.add(sk); this.sk = sk; this.skI = 0; sk.frustumCulled = false;
  this.debris = []; this.sc = sc;
}
/* как раньше: облако частиц вида sys (spark, smoke, splash, fire, dark, ember, dust, steam, spray, flash) - теперь на GPU */
var RFX_COL = { dark: '#3a3431', steam: '#e8e8e8', dust: '#8c8276', fire: '#ffffff' }; // огонь красит шкала жара, цвет вызова не нужен

/* мелочь (фары, зеркала, ручки) тень не отбрасывает: на карте теней 1024 px её всё равно не видно */
function pruneShadowCasters(root) {
  var v = new THREE.Vector3(), n = 0;
  root.updateMatrixWorld(true);
  root.traverse(function (o) {
    if (!o.isMesh || !o.castShadow || o.isBatchedMesh || o.isInstancedMesh) return;
    var g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere();
    o.getWorldScale(v);
    if (g.boundingSphere.radius * Math.max(v.x, v.y, v.z) < 0.3) { o.castShadow = false; n++; }
  });
  return n;
}
/* ---------- сам режим ---------- */
var RACE = {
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
      if (!MENU_HERO) { MENU_HERO = pplHero('gegich'); MENU_HERO.root.scale.setScalar(1.32); MENU_HERO.gun = false; MENU_HERO.menuI = -1; MENU_HERO.menuT = 0; scene.add(MENU_HERO.root); MENU_HERO.root.visible = false; heroLook(MENU_HERO, PROFILE.PROF.gar.look); }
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
  buildTraffic: function (seed) {
    var rr = seededRand(seed ^ 0x51ED), V = RW.gv, self = this;
    var ok = this.tOk = function (i) { var v = V[i]; return !v.round && v.k !== 'park' && v.k !== 'pier'; };
    var starts = []; V.forEach(function (v, i) { if (ok(i) && v.n.length === 2) starts.push(i); });
    // этап 2.5: на большой карте трафик стартует вокруг места старта, дальше его подтягивает к игроку updTraffic
    if (RW.vgrid && RW.spawnG) { var near = rwVertsNear(RW.spawnG[0], RW.spawnG[1], 420).filter(function (i) { return ok(i) && V[i].n.length === 2; }); if (near.length > 20) starts = near; }
    this.traffic.forEach(function (T) {
      self.trafRoute(T, starts[Math.floor(rr() * starts.length)], rr);
      T.stolen = false; T.m.visible = true; T.sp = T.sp0 && T.sp0.big ? 7 + rr() * 3 : 9 + rr() * 5; T.s0 = rr() * 30; T.v = T.sp; T.hx = undefined; T.ci = 0; T.x = T.pts[0][0]; T.z = T.pts[0][1]; T.vx = 0; T.vz = 0; T.honk = 0; T.hp = 60; T.wreck = 0; T.rc = Math.random() * 1.5;
      setBurnt(T.m, false); T.m.scale.set(1, 1, 1);
    });
  },
  trafRoute: function (T, cur, rr) {
    var V = RW.gv, ok = this.tOk, prev = -1, route = [cur], s;
    if (T.ln === undefined) T.ln = rr() < 0.6 ? 0 : 1; // 9.6: полоса (0 - крайняя правая)
    for (s = 0; s < 160; s++) {
      var opts = TR_OPTS, nb = V[cur].n; opts.length = 0; // 11: без filter и нового массива на каждом из 160 шагов
      for (var oi = 0; oi < nb.length; oi++) { var ob = nb[oi]; if (ok(ob) && ob !== prev && rwEdgeOk(cur, ob)) opts.push(ob); } // 9.6: по односторонним - только по ходу
      if (!opts.length) opts.push(prev >= 0 ? prev : cur);
      var nx = opts[Math.floor(rr() * opts.length)]; prev = cur; cur = nx; route.push(cur);
    }
    var pts = [], L = [0];
    for (s = 0; s < route.length - 1; s++) {
      var A = V[route[s]], B = V[route[s + 1]], len = Math.hypot(B.x - A.x, B.z - A.z) || 1, dx = (B.x - A.x) / len, dz = (B.z - A.z) / len, o;
      /* 9.6: своя полоса по ширине ребра: двусторонняя - справа от оси (полос в сторону - как в разметке), односторонняя - на всю ширину */
      var w = RW.spb ? rwEdgeW(route[s], route[s + 1]) : Math.min(A.w, B.w), k;
      if (!RW.spb) o = Math.min(A.w, B.w) / 4 + 0.6;
      else if (rwEdgeOw(route[s], route[s + 1])) { var nl = Math.max(1, Math.floor((w - 0.6) / 3.4)); k = Math.min(T.ln, nl - 1); o = -w / 2 + (nl - k - 0.5) * w / nl; }
      else { var ns = Math.max(1, Math.floor((w / 2 - 0.3) / 3.4)); k = Math.min(T.ln, ns - 1); o = (ns - k - 0.5) * (w / 2) / ns; }
      var ox = -dz * o, oz = dx * o, e = Math.min(A.j || B.j ? 5 : 3, len / 3);
      pts.push([A.x + ox + dx * e, A.z + oz + dz * e], [B.x + ox - dx * e, B.z + oz - dz * e]);
    }
    for (s = 1; s < pts.length; s++) L.push(L[s - 1] + Math.hypot(pts[s][0] - pts[s - 1][0], pts[s][1] - pts[s - 1][1]));
    T.pts = pts; T.L = L; T.ci = 0;
  },
  /* этап 2.5: машина трафика уехала далеко - появляется заново в 150-300 м от игрока, не перед камерой */
  trafRespawn: function (T, me) {
    var V = RW.gv, ok = this.tOk, fx = -Math.sin(me.a), fz = -Math.cos(me.a);
    var cand = rwVertsNear(me.x, me.z, 300).filter(function (i) { var v = V[i], dx = v.x - me.x, dz = v.z - me.z, d = Math.hypot(dx, dz); return ok(i) && v.n.length === 2 && d > 150 && dx * fx + dz * fz < d * 0.2; });
    if (!cand.length) return;
    var cur0 = cand[Math.floor(Math.random() * cand.length)];
    if (shareHost(this)) trafSeedRoute(this, T, cur0, (Math.random() * 1e9) | 0); else this.trafRoute(T, cur0, Math.random); // 9.9: маршрут по зерну - гостям
    T.s0 = -T.sp * this.t; T.v = T.sp; T.hx = undefined; T.x = T.pts[0][0]; T.z = T.pts[0][1]; T.vx = T.vz = 0;
  },
  tSample: function (T, s, out) {
    var L = T.L, P = T.pts; s = clamp(s, 0, L[L.length - 1] - 0.01);
    while (T.ci > 0 && L[T.ci] > s) T.ci--;
    while (T.ci < L.length - 2 && L[T.ci + 1] < s) T.ci++;
    var i = T.ci, f = (s - L[i]) / Math.max(0.001, L[i + 1] - L[i]);
    out = out || [0, 0]; out[0] = P[i][0] + (P[i + 1][0] - P[i][0]) * f; out[1] = P[i][1] + (P[i + 1][1] - P[i][1]) * f; return out; // 11: можно в готовый массив
  },
  _tsP: [0, 0], _tsQ: [0, 0], _tsR: [0, 0],
  updTraffic: function (dt) {
    for (var n = 0; n < this.traffic.length; n++) {
      var T = this.traffic[n]; if (T.stolen) continue;
      if (T.wreck > 0) {
        T.wreck -= dt; T.vx = T.vz = 0;
        if (T.wreck > 6) { if (Math.random() < 0.7) this.fx.emit('fire', T.x, 1.1, T.z, '#ffffff', 1, 0.8, 0.9, 1.8, 0, 0, { size: 0.85, spread: 2.2 }); if (Math.random() < 0.12) this.fx.emit('ember', T.x, 1.6, T.z, '#ff9a3a', 1, 1, 2, 2.5, 0, 0, { spread: 1.5 }); }
        if (Math.random() < (T.wreck > 6 ? 0.22 : 0.4)) this.fx.emit('dark', T.x, 2.2, T.z, '#3a3431', 1, 0.6, 3, 1.8, 0, 0, { size: 1.6, spread: 1.2 });
        if (T.wreck <= 0) { setBurnt(T.m, false); T.hp = 60; T.m.scale.set(1, 1, 1); } else continue;
      }
      var shG = shareGuest(this), shH = !shG && shareHost(this); // 9.9: онлайн поток ведёт хост около всех игроков, гости его рисуют
      if (!shG && RW.vgrid && this.me && (T.rc -= dt) <= 0) { T.rc = 1.2 + Math.random(); var shP = shH ? sharePlayers(this) : null, own = shP ? shP[n % shP.length] : this.me; if (Math.hypot(T.x - own.x, T.z - own.z) > (shP ? 300 : Math.max(260, Math.min(this.cam.far, 560) - 60))) this.trafRespawn(T, own); } // 9.9: онлайн у каждой машины свой игрок - поток поровну около всех
      var want = T.sp;
      if (shG) want = shareGuestTraffic(this, T, dt);
      else if (RW.spanOn) { var ah = this.tSample(T, T.s0 + T.sp * this.t + 8), spH = spanAt(RW.spans, ah[0], ah[1], 4); if (spH && spH.st !== 'closed' && !spanAt(RW.spans, T.x, T.z, 0)) want = 0; } // этап 5.4: ждёт, пока мост сведут
      if (!shG && RW.spb && dt > 0) { T.milW = 0; want = Math.min(want, this.trafWant(T, n)); if (T.milW && want < 0.5) { T.milT = (T.milT || 0) + dt; if (T.milT > 7 && Math.hypot(T.x - this.me.x, T.z - this.me.z) > 40) { T.milT = 0; this.trafRespawn(T, this.me); } } else T.milT = 0; } // 9.6: держит дистанцию, стоит на красный и перед людьми на «зебре»; 12: долго стоит перед техникой - переезжает
      if (T.v === undefined) T.v = T.sp;
      T.v += clamp(want - T.v, -9 * dt, 3.5 * dt); T.s0 -= (T.sp - T.v) * dt;
      var s = T.s0 + T.sp * this.t, p = this.tSample(T, s, this._tsP), q = this.tSample(T, s + 2.5, this._tsQ), r = this.tSample(T, s - 2.5, this._tsR);
      var x = (p[0] * 2 + q[0] + r[0]) / 4, z = (p[1] * 2 + q[1] + r[1]) / 4;
      T.vx = dt > 0 ? (x - T.x) / dt : 0; T.vz = dt > 0 ? (z - T.z) / dt : 0; T.x = x; T.z = z;
      if (Math.hypot(T.vx, T.vz) > 40) T.vx = T.vz = 0;
      T.m.position.set(x, 0, z); T.m.rotation.y = Math.atan2(-(q[0] - r[0]), -(q[1] - r[1])); var hl = Math.hypot(q[0] - r[0], q[1] - r[1]); if (hl > 0.1) { T.hx = (q[0] - r[0]) / hl; T.hz = (q[1] - r[1]) / hl; }
      if (T.honk > 0) T.honk -= dt;
    }
  },
  /* 9.6: желаемая скорость машины потока: машина впереди в своей полосе (та же сторона), игрок/полиция на пути, красный свет, люди на «зебре» */
  trafWant: function (T, idx) {
    var hx = T.hx, hz = T.hz, want = 99; if (hx === undefined) return want;
    for (var i = 0; i < this.traffic.length; i++) { if (i === idx) continue; var U = this.traffic[i]; if (U.stolen) continue;
      var ox = U.x - T.x, oz = U.z - T.z; if (Math.abs(ox) > 16 || Math.abs(oz) > 16) continue;
      var al = ox * hx + oz * hz, lat = Math.abs(-ox * hz + oz * hx); if (al <= 0.5 || al > 16 || lat > 1.9) continue;
      if (U.wreck <= 0 && U.hx !== undefined && U.hx * hx + U.hz * hz < 0.5) continue; // поперёк - не ждём (иначе встречные на перекрёстке ждут друг друга)
      want = Math.min(want, Math.max(0, (al - 5.2) * 1.1)); }
    for (var j = 0; j < this.list.length; j++) { var c = this.list[j]; if (c.foot || c.wreck > 0) continue;
      var px = c.x - T.x, pz = c.z - T.z, pa = px * hx + pz * hz, pl = Math.abs(-px * hz + pz * hx); if (pa > 0.5 && pa < 14 && pl < 2.2) want = Math.min(want, Math.max(0, (pa - 5.5) * 1.1)); }
    for (var mq = 0; mq < MILC.length; mq++) { var MQ = MILC[mq]; if (MQ.y0 > 1.5 || MQ.h < 0.3) continue; var mqx = MQ.x - T.x, mqz = MQ.z - T.z, mqa = mqx * hx + mqz * hz, mql = Math.abs(-mqx * hz + mqz * hx); if (mqa > 0 && mqa < 18 && mql < MQ.r + 1.3) { want = Math.min(want, Math.max(0, (mqa - MQ.r - 3) * 1.1)); T.milW = 1; } } // 12: танк/вертолёт/самолёт на пути - ждёт
    var G = xgN(); if (!G) return want;
    var ax = T.x + hx * 14, az = T.z + hz * 14, gx = Math.floor(ax / 32), gz = Math.floor(az / 32), ph = tlPhase(), now = tlNow();
    for (var a = gx - 1; a <= gx + 1; a++) for (var b = gz - 1; b <= gz + 1; b++) { var L = G.get(rwGK(a, b)); if (L) for (var q = 0; q < L.length; q++) { var X = L[q];
      if (hx * X.dx + hz * X.dz > -0.7) continue; // едет не к перекрёстку через эту «зебру»
      var dx = T.x - X.x, dz = T.z - X.z, al2 = dx * X.dx + dz * X.dz, lt = Math.abs(-dx * X.dz + dz * X.dx);
      if (al2 < 4.4 || al2 > 34 || lt > X.w / 2 + 0.5) continue;
      if ((X.tl && (ph >= 18 || (ph >= 15 && al2 > 11))) || (X.busy || 0) > now) want = Math.min(want, Math.max(0, (al2 - 5.4) * 1.1));
    } }
    return want;
  },
  trafficHit: function (T, dmg, by) {
    if (T.wreck > 0) return; T.hp -= dmg;
    if (T.hp <= 0) { if (by && by.local) { playEvent(this, 'wreck'); if (this.city) cityOffense(this, 'wreck'); if (shareOn(this)) netSend({ t: 'rtw', i: this.traffic.indexOf(T) }); } T.wreck = 14; setBurnt(T.m, true); T.m.scale.set(1.04, 0.82, 0.96); this.boom(T.x, 1, T.z, 0.6); this.stat('wreckT', 1); this.toast(pick(['ТАЧКА ВСМЯТКУ!', 'МИНУС ЛАДА!', 'СТРАХОВАЯ ПЛАЧЕТ!']), '#ff8c42'); }
  },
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
  nearNode: function (x, z) { return rwNearV(x, z, function (v) { return !rwInWater(v.x, v.z); }); },
  nodePos: function (n) { var v = RW.gv[n]; return [v.x, v.z]; },
  bfs: function (a, b) {
    var V = RW.gv, prev = {}, q = [a], seen = {}, qi = 0; seen[a] = 1;
    while (qi < q.length) { var c = q[qi++]; if (c === b) break; V[c].n.forEach(function (n) { if (seen[n]) return; seen[n] = 1; prev[n] = c; q.push(n); }); }
    var path = [], cur = b; while (cur !== undefined && cur !== a) { path.unshift(cur); cur = prev[cur]; }
    return path;
  },
  aiInput: function (car, dt) {
    if (car.racer) return streetAI(this, car, dt); // этап 7.2: уличный гонщик
    if (car.unit && this.city) return cityAI(this, car, dt); // этап 5.2: полиция «Свободного города»
    var tgt, ai = car.ai, other = car.role === 'guard' ? this.geg : (this.copNear(car.x, car.z) || car);
    if (car.role === 'guard') {
      var vis = (Math.hypot(other.x - car.x, other.z - car.z) < 75 && other.ghost <= 0) || this.botReveal > 0;
      if (vis) { ai.last = [other.x, other.z]; tgt = [other.x + other.vx * 0.5, other.z + other.vz * 0.5]; }
      else if (ai.last && Math.hypot(ai.last[0] - car.x, ai.last[1] - car.z) > 12) tgt = ai.last;
      else { ai.last = null; var ps = this.pkSpot(); tgt = [ps[0], ps[1]]; }
    } else { var s = this.pkSpot(); tgt = [s[0], s[1]]; }
    var dT = Math.hypot(tgt[0] - car.x, tgt[1] - car.z);
    ai.tPlan -= dt;
    if (ai.tPlan <= 0) { ai.tPlan = 0.8; ai.direct = dT < 150 && rwClear(car.x, car.z, tgt[0], tgt[1]); if (!ai.direct) ai.path = this.bfs(this.nearNode(car.x, car.z), this.nearNode(tgt[0], tgt[1])); }
    var wp = tgt;
    if (dT > 30 && !ai.direct && ai.path.length) {
      var n0 = ai.path[0], p0 = this.nodePos(n0);
      if (Math.hypot(p0[0] - car.x, p0[1] - car.z) < 10 && ai.path.length > 1) { ai.path.shift(); n0 = ai.path[0]; p0 = this.nodePos(n0); }
      if (RW.gv[n0].round) { var vx0 = p0[0] - car.x, vz0 = p0[1] - car.z, l0 = Math.hypot(vx0, vz0) || 1; p0 = [p0[0] - vz0 / l0 * 8, p0[1] + vx0 / l0 * 8]; }
      wp = p0;
    }
    var want = Math.atan2(-(wp[0] - car.x), -(wp[1] - car.z)), diff = want - car.a;
    while (diff > Math.PI) diff -= Math.PI * 2; while (diff < -Math.PI) diff += Math.PI * 2;
    var spd = Math.hypot(car.vx, car.vz), inp = { gas: 1, brake: 0, steer: clamp(-diff * 2.4, -1, 1), hb: false, nitro: false };
    if (Math.abs(diff) > 0.9 && spd > 15) { inp.gas = 0; inp.brake = 1; }
    if (Math.abs(diff) > 1.2 && spd > 9) inp.hb = true;
    if (car.blind > 0) inp.steer = clamp(inp.steer + Math.sin(this.t * 7) * 0.9, -1, 1);
    if (spd < 2.2 && !this.frozen && car.wreck <= 0) ai.stuck += dt; else ai.stuck = Math.max(0, ai.stuck - dt * 2);
    if (ai.stuck > 1.1) { ai.rev = 1.2; ai.stuck = 0; ai.stuckN = (this.t - (ai.stuckT || -99) < 14 ? ai.stuckN || 0 : 0) + 1; ai.stuckT = this.t; if (ai.stuckN >= 4 && RW.spb) { ai.stuckN = 0; this.respawn(car); } } // застрял насмерть - на ближайшую дорогу
    if (ai.rev > 0) { ai.rev -= dt; inp.gas = 0; inp.brake = 1; inp.steer = -inp.steer || 1; }
    var dO = Math.hypot(other.x - car.x, other.z - car.z);
    inp.nitro = Math.abs(diff) < 0.25 && (car.role === 'guard' ? dO > 60 : dO < 35) && spd > 12; // полиция жмёт нитро, только чтобы догнать
    ai.abT -= dt;
    if (ai.abT <= 0 && !this.frozen) {
      ai.abT = 1;
      var toO = Math.atan2(-(other.x - car.x), -(other.z - car.z)) - car.a; while (toO > Math.PI) toO -= Math.PI * 2; while (toO < -Math.PI) toO += Math.PI * 2;
      if (car.role === 'guard') { if (dO < 38 && Math.abs(toO) < 0.3 && Math.random() < 0.5) this.ability(car, 0); else if (dO > 60 && dO < 120 && Math.random() < 0.12) this.ability(car, 1); }
      else { if (dO < 25 && Math.abs(toO) > 2.4 && Math.random() < 0.5) this.ability(car, 0); else if (dO < 35 && Math.random() < 0.08) this.ability(car, 1); }
    }
    return inp;
  },
  ability: function (car, idx) {
    var defs = RABIL[car.role], d = defs[idx]; if (!d || this.frozen || this.ended || car.wreck > 0) return;
    if (car.foot) { if (car.local) this.toast('СПОСОБНОСТИ - ТОЛЬКО ИЗ МАШИНЫ', '#aab0bc'); return; }
    if (d.id === 'smoke' || d.id === 'taser') { race3Ability(this, car, d); return; }
    if (car.emp > 0) { if (car.local) this.toast('ЭМИ! СПОСОБНОСТИ НЕ РАБОТАЮТ', '#aab0bc'); return; }
    var cdk = (car.local ? 'me' : 'bot') + d.id; if ((this.cd[cdk] || 0) > 0) { if (car.local) this.toast(d.name + ': ещё ' + Math.ceil(this.cd[cdk]) + ' с', '#aab0bc'); return; }
    this.cd[cdk] = d.cd;
    var fx = -Math.sin(car.a), fz = -Math.cos(car.a), sp = Math.hypot(car.vx, car.vz), h;
    if (d.id === 'oil') h = { k: 'oil', x: car.x - fx * 3.6, z: car.z - fz * 3.6, a: car.a };
    else if (d.id === 'spikes') { var v = Math.max(sp, 8) + 15; h = { k: 'spikes', x: car.x + fx * 3.4, z: car.z + fz * 3.4, a: car.a, vx: fx * v, vz: fz * v }; }
    else if (d.id === 'block') { h = this.blockSpot(); if (!h) { if (car.local) this.toast('НЕКУДА СТАВИТЬ ПОСТ', '#aab0bc'); this.cd[cdk] = 2; return; } }
    else if (d.id === 'ketchup') {
      var cop = this.copNear(car.x, car.z), dd = cop ? Math.hypot(cop.x - car.x, cop.z - car.z) : 999;
      Snd.whoosh(); this.fx.emit('spark', car.x, car.y + 1.6, car.z, '#d62828', 26, 6, 0.7, 4);
      if (dd > 45) { if (car.local) this.toast('КЕТЧУП МИМО - ПОЛИЦИЯ ДАЛЕКО', '#aab0bc'); return; }
      if (car.local) this.toast('КЕТЧУП НА ЛОБОВОЕ!', '#ff5a5f');
      if (cop.remote) netSend({ t: 'rket', to: cop.id }); else if (cop.bot) cop.blind = 3.4; else { ketchupScreen(); Snd.hit(); this.toast('КЕТЧУП НА ЛОБОВОМ!', '#ff5a5f'); }
      return;
    }
    if (h) { h.o = car.id; this.addHaz(h, car.local); if ((car.local || (car.bot && car.nbot)) && !this.solo) netSend({ t: 'rhz', h: h }); } // этап 6.5: и шипы/блокпост ботов
    if (car.local) this.toast({ oil: 'МАСЛО НА ДОРОГЕ!', spikes: 'ШИПЫ ПОЛЕТЕЛИ!', block: 'БЛОКПОСТ ВПЕРЕДИ ЖИГИ!' }[d.id], '#ffd23f');
    Snd.whoosh();
  },
  blockSpot: function () {
    var g = this.geg, fx = -Math.sin(g.a), fz = -Math.cos(g.a), sp = Math.hypot(g.vx, g.vz), dist = clamp(sp * 1.6, 28, 55);
    if (sp > 3) { fx = g.vx / sp; fz = g.vz / sp; }
    var px = g.x + fx * dist, pz = g.z + fz * dist, vi = rwNearV(px, pz), v = RW.gv[vi];
    if (!v || v.round || Math.hypot(v.x - px, v.z - pz) > 30 || rwInWater(v.x, v.z)) return null;
    var best = null, bd = -2; v.n.forEach(function (ni) { var n = RW.gv[ni], dx = n.x - v.x, dz = n.z - v.z, l = Math.hypot(dx, dz), d = Math.abs((dx * fx + dz * fz) / l); if (d > bd) { bd = d; best = [dx / l, dz / l]; } });
    if (!best) return null;
    var w = v.w, x = v.x, z = v.z;
    if (v.j) { x += best[0] * (w / 2 + 6) * Math.sign(best[0] * fx + best[1] * fz || 1); z += best[1] * (w / 2 + 6) * Math.sign(best[0] * fx + best[1] * fz || 1); }
    return { k: 'block', x: x, z: z, ang: Math.atan2(-best[0], -best[1]), len: w - 4.4, gap: this.rng() < 0.5 ? -1 : 1 };
  },
  addHaz: function (h, mine) {
    var H = { o: h.o, k: h.k, x: h.x, z: h.z, a: h.a || 0, vx: h.vx || 0, vz: h.vz || 0, life: h.k === 'block' ? 14 : (h.k === 'smoke' ? 12 : 20), mine: mine, hit: {}, mesh: new THREE.Group() };
    var g = H.mesh, s;
    if (h.k === 'oil') { var o = new THREE.Mesh(new THREE.CircleGeometry(2.6, 24), new THREE.MeshPhongMaterial({ color: '#0d0d12', shininess: 120, specular: '#8a6cff', transparent: true, opacity: 0.9 })); o.rotation.x = -Math.PI / 2; o.position.y = 0.05; o.scale.set(1, 0.75, 1); g.add(o); }
    else if (h.k === 'spikes' || h.k === 'nails') { var wd = h.k === 'nails' ? 6 : 4.2; rbox(wd, 0.12, 0.5, 0.04, mat('#2b2d35'), 0, 0.1, 0, g); for (s = -Math.floor(wd / 0.64); s <= Math.floor(wd / 0.64); s++) mesh(ConeG(0.09, 0.32), mat(h.k === 'nails' ? '#b0b4ba' : '#d6dae0'), s * 0.32, 0.3, 0, g); g.rotation.y = h.a; }
    else if (h.k === 'smoke') { H.cloud = true; for (s = 0; s < 6; s++) { var c = glow('#9a9aa6', 9 + Math.random() * 4, g, 0.55, null, true); c.material.blending = THREE.NormalBlending; c.position.set(rnd(-3, 3), 1.5 + Math.random() * 2, rnd(-3, 3)); } }
    else if (h.k === 'block') {
      var len = h.len || 13.6, off = h.gap * 2.2, strip = mat('#e63946'), wh = mat('#f4f1de');
      for (var b = 0; b < 4; b++) { var bx = -len / 2 + (b + 0.5) * len / 4; rbox(len / 4 - 0.2, 0.9, 0.5, 0.1, b % 2 ? strip : wh, bx, 0.75, 0, g); rbox(0.12, 0.6, 0.6, 0.04, mat('#2b2d35'), bx, 0.3, 0, g); }
      var sg = new THREE.Mesh(new THREE.PlaneGeometry(3, 0.7), new THREE.MeshBasicMaterial({ map: textTex(['СТОЙ! ПОСТ ДПС'], '#1f4fd1', '#ffffff', 512, 96, 46), side: THREE.DoubleSide })); sg.position.set(0, 1.8, 0); g.add(sg);
      for (var cc = 0; cc < 4; cc++) mesh(ConeG(0.3, 0.8), mat('#ff7a1a'), -len / 2 + cc * len / 3, 0.4, 1.2, g);
      var gl1 = glow('#2a5bff', 2.4, g, 0.8, null, true); gl1.position.set(-len / 2, 1.4, 0); var gl2 = glow('#ff2030', 2.4, g, 0.8, null, true); gl2.position.set(len / 2, 1.4, 0); H.gl = [gl1, gl2];
      g.children.forEach(function (ch) { ch.position.x += off; });
      var ang = h.ang !== undefined ? h.ang : (h.ax ? 0 : Math.PI / 2), ux = Math.cos(ang), uz = -Math.sin(ang); g.rotation.y = ang;
      H.cols = [];
      for (var q = -len / 2 + 0.3; q <= len / 2 - 0.3; q += 0.8) { var cq = { box: false, x: h.x + ux * (q + off), z: h.z + uz * (q + off), r: 0.45, h: 1.3 }; cq.x0 = cq.x - 0.45; cq.x1 = cq.x + 0.45; cq.z0 = cq.z - 0.45; cq.z1 = cq.z + 0.45; H.cols.push(cq); this.dyn.push(cq); }
      H.col = H.cols[0];
      this.fx.emit('smoke', h.x, 1, h.z, '#ccc', 14, 2, 1.2, 1);
    }
    // этап 2.2: блокпост и шипы - десяток мешей склеиваются в 1-2 (цвета в вершинах); склеенные геометрии потом удаляем
    if (h.k === 'block' || h.k === 'spikes' || h.k === 'nails') {
      var had = new Set(); g.traverse(function (o) { if (o.geometry) had.add(o.geometry); });
      var mg = mergeModelVC(g, null); mg.rotation.copy(g.rotation); H.own = [];
      mg.traverse(function (o) { if (o.geometry && !had.has(o.geometry)) H.own.push(o.geometry); });
      H.mesh = g = mg;
    }
    g.position.set(H.x, rwGroundH(H.x, H.z, 0), H.z); this.scene.add(g); this.haz.push(H);
  },
  updHaz: function (dt) {
    var self = this;
    for (var i = this.haz.length - 1; i >= 0; i--) {
      var H = this.haz[i]; H.life -= dt;
      if (H.k === 'spikes' && (H.vx || H.vz)) { H.x += H.vx * dt; H.z += H.vz * dt; var dmp = Math.exp(-2.6 * dt); H.vx *= dmp; H.vz *= dmp; if (Math.hypot(H.vx, H.vz) < 1) H.vx = H.vz = 0; H.mesh.position.set(H.x, 0, H.z); }
      if (H.gl) { var on = Math.floor(this.t * 6) % 2; H.gl[0].material.opacity = on ? 0.9 : 0.1; H.gl[1].material.opacity = on ? 0.1 : 0.9; }
      if (H.cloud) H.mesh.children.forEach(function (c) { c.material.opacity = Math.min(0.55, H.life / 3); });
      if (H.life < 1 && !H.cloud) H.mesh.scale.setScalar(Math.max(0.01, H.life));
      if (H.life <= 0) { var self2 = this; this.scene.remove(H.mesh); if (H.own) H.own.forEach(function (gg) { gg.dispose(); }); (H.cols || (H.col ? [H.col] : [])).forEach(function (c) { var k = self2.dyn.indexOf(c); if (k >= 0) self2.dyn.splice(k, 1); }); this.haz.splice(i, 1); continue; }
      self.locals().forEach(function (car) {
        if (!car || car.air || car.fly > 0 || (H.hit[car.id] || 0) > self.t) return;
        var d = Math.hypot(car.x - H.x, car.z - H.z);
        if (H.k === 'oil' && car.role === 'guard' && d < 2.8) { H.hit[car.id] = self.t + 2; car.spin = 1.4; car.spinDir = Math.random() < 0.5 ? -1 : 1; Snd.whoosh(); self.hazHit(car, 'oil', H.o); }
        if (H.k === 'spikes' && car.role === 'gegich' && d < 2.4 && racePerk(car).spikes) { H.hit[car.id] = self.t + 3; if (car.local && !(self.cd.spkMsg > 0)) { self.cd.spkMsg = 4; self.toast('УАЗУ ШИПЫ НЕ СТРАШНЫ', '#9be564'); } return; } // этап 5.3
        if ((H.k === 'spikes' && car.role === 'gegich' && d < 2.4) || (H.k === 'nails' && car.role === 'guard' && d < 3.2)) { H.hit[car.id] = self.t + 3; car.flat = 3.5; RA.pop(); self.damage(car, 8, 'spikes'); self.fx.emit('smoke', car.x, 0.5, car.z, '#888', 14, 3, 1, 1); self.hazHit(car, H.k, H.o); H.life = Math.min(H.life, 1.5); }
        if (H.k === 'smoke' && car.role === 'guard' && d < 6.5) { car.smoke = 0.4; if (car.local && !(self.cd.smokeMsg > 0)) { self.cd.smokeMsg = 3; $('rSmoke').classList.add('on'); setTimeout(function () { $('rSmoke').classList.remove('on'); }, 2400); self.toast('НИЧЕГО НЕ ВИДНО!', '#aab0bc'); } if (car.bot) car.blind = 2; }
      });
    }
  },
  hazHit: function (car, what, owner) {
    var txt = { oil: car.local ? 'ЗАНЕСЛО НА МАСЛЕ!' : 'ПОЛИЦИЮ ЗАНЕСЛО НА МАСЛЕ!', spikes: car.local ? 'ПРОБИЛ КОЛЁСА! ЕДЕШЬ МЕДЛЕННО' : 'ЖИГА ПРОБИЛА КОЛЁСА!', nails: car.local ? 'ГВОЗДИ! КОЛЁСА В РЕШЕТО' : 'ПОЛИЦИЯ СЛОВИЛА ГВОЗДИ!' }[what];
    this.toast(txt, car.local ? '#ff5a5f' : '#9be564');
    if (!car.local && what === 'spikes' && owner === this.me.id) this.stat('spike', 1);
    if (car.local && !this.solo) netSend({ t: 'rhit', w: what, o: owner, n: car.nick });
  },
  horn: function (car) {
    if (this.frozen && car.local) return;
    var key = (car.local ? 'me' : 'bot') + 'horn'; if ((this.cd[key] || 0) > 0) return; this.cd[key] = 2.2;
    var d = car.local ? 0 : Math.hypot(car.x - this.me.x, car.z - this.me.z), k = clamp(1 - d / 140, 0.05, 1);
    if (car.role === 'gegich') { RA.melody(k); if (car.local) this.toast(pick(GEG_HORN), '#ffd23f'); if (!car.local && this.role === 'guard') { this.reveal = Math.max(this.reveal || 0, 3); this.toast('ГЕГИЧ ПОСИГНАЛИЛ - ЗАСЕКЛИ!', '#9be564'); } }
    else { this.quack = 1.3; RA.radio(k); var line = pick(MEGAPHONE); if (k > 0.25) setTimeout(function () { rSay(line, 0.7, 1.05); }, 250); if (car.local || k > 0.25) this.toast('📢 ' + line.toUpperCase(), '#7bdff2'); }
    if (car.local && !this.solo) netSend({ t: 'rhorn' });
  },
  /* этап 6.2: признаки состояния одной строкой - поменялся хоть один, шлём сразу */
  netKey: function () {
    var m = this.me;
    return (m.nOn ? 'n' : '') + (m.brake ? 'b' : '') + (m.spin > 0 ? 's' : '') + (m.flat > 0 ? 'f' : '') + (m.sunk ? 'k' : '') + (m.wreck > 0 ? 'w' : '') + (m.fly > 0 ? 'y' : '') + (m.ghost > 0 ? 'g' : '') + (m.boost > 0 ? 'o' : '') + (m.armor > 0 ? 'a' : '') + (m.foot ? 'F' : '') + (this.firing ? 'S' : '') +
      '|' + Math.round(m.hp) + '|' + (this.tasksDone || 0) + '|' + (m.vm || 'own') + '|' + this.pk + '|' + this.pkPtr + '|' + (m.pv ? m.pv.join(',') : '') + (this.sbx ? '|' + sbxNetKey(this) : '') + (m.pass ? '|P' + m.pass : '');
  },
  /* этап 6.2: слать ли состояние сейчас. Друг досчитывает машину от последнего снимка по дуге (NetTrack); пока досчёт
     сходится с настоящей машиной (пороги DR в net/room.js: место 0,2 м, скорость 1,5 м/с, курс 3°, высота, руль) и
     признаки те же - не шлём, но не реже 4 раз в секунду. На путях из игры: 6-8 снимков в секунду вместо 12-13, ошибка та же
     (её почти целиком даёт задержка сети, а не частота снимков). */
  sendDue: function () {
    var m = this.me, L = this.ls; if (!L) return true;
    if (this.netKey() !== L.k) return true;
    if (this.role === 'gegich' ? Math.abs(this.ar - L.ar) > 0.04 : Math.abs(this.netGd() - L.gd) > 0.4) return true;
    return drDue(L, m, this.t - L.t); // досчёт - net/room.js
  },
  netGd: function () { var g = this.geg, m = this.me; if (!g || g.local) return 99; var d = Math.hypot(g.x - m.x, g.z - m.z); return d < 30 ? Math.round(d * 10) / 10 : 99; },
  send: function () {
    var m = this.me, r2 = function (v) { return Math.round(v * 100) / 100; }, r1 = function (v) { return Math.round(v * 10) / 10; };
    var p = { t: 'rs', x: r2(m.x), z: r2(m.z), y: r2(m.y), a: r2(m.a), vx: r1(m.vx), vz: r1(m.vz), st: Math.round(m.st * 100), tm: r2(this.t), ts: Math.round(performance.now()), hp: Math.round(m.hp) };
    /* этап 6.2: признаки шлём, только когда они есть (старые версии отсутствующее читают как «нет») */
    if (m.nOn) p.n = 1; if (m.brake) p.b = 1; if (m.spin > 0) p.sp = 1; if (m.flat > 0) p.fl = 1; if (m.sunk) p.sk = 1; if (m.wreck > 0) p.wr = 1; if (m.fly > 0) p.fy = 1;
    if (m.ghost > 0) p.gh = 1; if (m.boost > 0) p.bo = 1; if (m.armor > 0) p.ar2 = 1; if (this.tasksDone) p.tk = this.tasksDone; if (m.foot) p.ft = 1; if (m.vm && m.vm !== 'own') p.vm = m.vm; if (this.firing) p.sht = 1;
    if (m.foot && m.pv) p.pv = m.pv;
    if (m.pass) p.ps = m.pass; // 9.9: сидит пассажиром у друга
    if (m.lkS && this.t - (this.lkT == null ? -9 : this.lkT) > 2) { p.lk = m.lkS; this.lkT = this.t; if (this.coop) p.ci = m.carId || 'zhiga'; } // этап 5.3 (7.20: и какая машина)
    if (this.sbx) sbxNetFields(this, p); // этап 8: оружие, прицел, броня
    if (this.coop) coopCp(this, p); // этап 7.20: звёзды, погоня, выручка, заказы: внешний вид раз в 2 с (старые версии поле не читают)
    if (this.role === 'gegich') { p.ar = r2(this.ar); p.pk = this.pk; p.pp = this.pkPtr; }
    var gd = this.role === 'gegich' ? 99 : this.netGd(); if (gd < 30) p.gd = gd; /* этап 6.2: как полиция видит расстояние до Жиги - задержание по двум взглядам */
    var L = this.ls, Rt = drRates(L, p, L ? this.t - L.t : 0);
    this.ls = { t: this.t, x: p.x, z: p.z, y: m.y, a: p.a, vx: p.vx, vz: p.vz, st: m.st, q: Rt.q, w: Rt.w, k: this.netKey(), ar: this.ar, gd: gd }; /* досчёт друга - от того, что ушло в сеть (округлено) */
    this.sends = (this.sends || 0) + 1;
    netSendState(p);
  },
  /* этап 6.5: состояние бота-полицейского хоста - так же, по досчёту (от его имени, в его подтему) */
  sendBots: function (dt) {
    var self = this;
    this.list.forEach(function (c) {
      if (!(c.bot && c.nbot)) return;
      c.lastSend = (c.lastSend || 0) + dt; if (c.lastSend <= 1 / 15) return;
      var L = c.nls, gd = self.netGdOf(c), key = (c.nOn ? 'n' : '') + (c.brake ? 'b' : '') + (c.spin > 0 ? 's' : '') + (c.flat > 0 ? 'f' : '') + (c.sunk ? 'k' : '') + (c.wreck > 0 ? 'w' : '') + (c.fly > 0 ? 'y' : '') + '|' + Math.round(c.hp);
      if (L && L.k === key && Math.abs(gd - L.gd) <= 0.4 && !drDue(L, c, self.t - L.t)) return;
      c.lastSend = 0;
      var r2 = function (v) { return Math.round(v * 100) / 100; }, r1 = function (v) { return Math.round(v * 10) / 10; };
      var p = { t: 'rs', x: r2(c.x), z: r2(c.z), y: r2(c.y), a: r2(c.a), vx: r1(c.vx), vz: r1(c.vz), st: Math.round(c.st * 100), tm: r2(self.t), ts: Math.round(performance.now()), hp: Math.round(c.hp) };
      if (c.nOn) p.n = 1; if (c.brake) p.b = 1; if (c.spin > 0) p.sp = 1; if (c.flat > 0) p.fl = 1; if (c.sunk) p.sk = 1; if (c.wreck > 0) p.wr = 1; if (c.fly > 0) p.fy = 1;
      if (gd < 30) p.gd = gd;
      var Rt = drRates(L, p, L ? self.t - L.t : 0);
      c.nls = { t: self.t, x: p.x, z: p.z, y: c.y, a: p.a, vx: p.vx, vz: p.vz, st: c.st, q: Rt.q, w: Rt.w, k: key, gd: gd };
      self.botSends = (self.botSends || 0) + 1;
      netSendState(p, c.id);
    });
  },
  netGdOf: function (c) { var g = this.geg; if (!g || g === c) return 99; var d = Math.hypot(g.x - c.x, g.z - c.z); return d < 30 ? Math.round(d * 10) / 10 : 99; },
  /* этап 6.5: боты хоста толкаются с машинами друзей (свою машину друг толкает сам, как от любого игрока) и между собой */
  botContact: function () {
    var self = this, L = this.list;
    L.forEach(function (a, ia) {
      if (!(a.bot && a.nbot) || a.wreck > 0) return;
      L.forEach(function (b, ib) {
        if (b === a || b.local || b.foot || b.wreck > 0 || (b.bot && ib < ia)) return;
        var dx = a.x - b.x, dz = a.z - b.z, d = Math.hypot(dx, dz), rr = CAR_R * 2;
        if (d >= rr || d < 1e-4 || Math.abs(a.y - b.y) > 1.4) return;
        var nx = dx / d, nz = dz / d, pen = rr - d, rv = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz, both = !!b.bot;
        var ma = Math.sqrt(carKg(a)), mb = Math.sqrt(carKg(b)), qa = 2 * mb / (ma + mb), qb = 2 * ma / (ma + mb);
        if (both) { a.x += nx * pen / 2 * qa; a.z += nz * pen / 2 * qa; b.x -= nx * pen / 2 * qb; b.z -= nz * pen / 2 * qb; } else { a.x += nx * pen; a.z += nz * pen; }
        if (rv < 0) {
          var j = -rv * 0.65; a.vx += nx * j * qa; a.vz += nz * j * qa; if (both) { b.vx -= nx * j * qb; b.vz -= nz * j * qb; }
          if (-rv > 6) { self.damage(a, (-rv - 6) * 1.1, 'ram'); if (both) self.damage(b, (-rv - 6) * 1.1, 'ram'); }
        }
      });
    });
  },
  onNet: function (m) {
    if (!this.active) return;
    if (this.coop) { // этап 7.20: в «Городе вместе» у каждого свой город - из погони принимаем только машины, гудок, трассеры, нитро
      if (m.t === 'rcg' || m.t === 'rcev') { coopNet(this, m, this.byId[m._f]); return; }
      if (this.sbx && sbxNet(this, m)) return; // этап 8: действия, враги друзей, попадания
      if (this.sbx && shareNet(this, m)) return; // 9.9: общий поток машин и прохожих
      if (m.t !== 'rs' && m.t !== 'rhorn' && m.t !== 'rtr' && m.t !== 'rnit' && !(this.sbx && (m.t === 'rshot' || m.t === 'rsteal'))) return;
    }
    if (m.to && m.to !== NET.id) { var tb = this.byId[m.to]; if (tb && tb.bot && tb.nbot) raceBotHit(this, tb, m); return; } // этап 6.5: друг попал в моего бота
    if (m.t === 'rdec') this.list.forEach(function (c) { if (c.bot && c.nbot && RACE.geg) c.ai.last = [RACE.geg.x + rnd(-120, 120), RACE.geg.z + rnd(-120, 120)]; }); // двойник Жиги сбивает и ботов
    var o = this.byId[m._f];
    if (m.t === 'rs') {
      if (!o || o.local) return;
      var nowR = performance.now(); o.heard = nowR; o.net = m; o.netAt = nowR; if (this.sbx) sbxNetIn(this, o, m);
      (o.trk || (o.trk = new NetTrack())).push(netTs(m), nowR, m); /* этап 6.1: буфер состояний по часам отправителя */
      if (o.role === 'guard' && this.role === 'gegich') { o.gd = typeof m.gd === 'number' ? Math.max(0, m.gd) : undefined; o.gdAt = nowR; }
      if (o.role === 'gegich' && this.role === 'guard' && m.ar !== undefined) { this.ar = m.ar; this.pk = m.pk; this.pkPtr = m.pp; if (Math.abs(m.tm - this.t) > 1.5) this.t += (m.tm - this.t) * 0.2; }
      if (m.wr && !(o.wreck > 0)) { this.boom(o.x, o.y + 0.8, o.z, 1); o.wreck = 1; if (o.role === 'guard' && this.me.role === 'gegich' && o.lastRamBy === this.me.id && this.t - (o.lastRamT || -9) < 2.5) playEvent(this, 'takedown'); } else if (!m.wr) o.wreck = 0;
      if (this.coop) { var lk1 = typeof m.lk === 'string' && m.lk.length < 64 ? m.lk : null; if (lk1 !== null || typeof m.ci === 'string') coopLook(this, o, lk1 !== null ? lk1 : (o.lkS || ''), typeof m.ci === 'string' ? m.ci : (o.carId || 'zhiga')); if (m.cp) coopCpIn(this, o, m.cp); } // этап 7.20: машина друга из его гаража
      else if (m.lk && o.role === 'gegich' && typeof m.lk === 'string' && m.lk.length < 64 && m.lk !== o.lkS) raceRemoteLook(this, o, m.lk);
      o.foot = !!m.ft; o.shooting = !!m.sht; o.pv = m.pv || null; o.pass = typeof m.ps === 'string' ? m.ps : null; if ((m.vm || 'own') !== o.vm) race3RemoteModel(this, o, m.vm || 'own');
      o.hp = m.hp; o.fly = m.fy ? 1 : 0; o.ghost = m.gh ? 1 : 0; o.boost = m.bo ? 1 : 0; o.armor = m.ar2 ? 1 : 0; o.tk = m.tk || 0;
      return;
    }
    if (m.t === 'rpk') { if (!o || o.role !== 'gegich') return; this.pk = m.n; this.pkPtr = m.p; /* этап 6.3: заказы засчитывает только Жига */ Snd.steal(); this.toast('ЖИГА ДОСТАВИЛА ЗАКАЗ ' + m.n + '/' + RACE_PK, '#FF8A1F', 'b'); return; }
    if (m.t === 'rnit') { this.nitro[m.i] = 12; return; }
    if (m.t === 'rhz') { this.addHaz(m.h, false); var msg = { block: 'ВПЕРЕДИ БЛОКПОСТ ДПС!', spikes: 'ПОЛИЦИЯ КИНУЛА ШИПЫ!', oil: 'ЖИГА РАЗЛИЛА МАСЛО!', nails: 'ЖИГА РАСКИДАЛА ГВОЗДИ!', smoke: 'ДЫМОВУХА!' }[m.h.k]; if (msg) this.toast(msg, '#7bdff2'); if (m.h.k === 'block') RA.radio(1); return; }
    if (m.t === 'rket') { ketchupScreen(); Snd.hit(); this.toast('КЕТЧУП НА ЛОБОВОМ!', '#ff5a5f'); return; }
    if (m.t === 'rhit') {
      if (m.o === this.me.id) { this.toast({ oil: 'ПОЛИЦИЮ ЗАНЕСЛО НА ТВОЁМ МАСЛЕ!', spikes: 'ЖИГА НАЕХАЛА НА ТВОИ ШИПЫ!', nails: 'ПОЛИЦИЯ СЛОВИЛА ТВОИ ГВОЗДИ!' }[m.w] || 'ПОПАЛ!', '#9be564'); if (m.w === 'spikes') this.stat('spike', 1); Snd.power(); }
      else if (m.w === 'spikes' && this.role === 'guard') this.toast('ЖИГА ПРОБИЛА КОЛЁСА!', '#9be564');
      return;
    }
    if (m.t === 'rhorn') { if (o) this.horn(o); return; }
    if (m.t === 'rend') { if (!o || (typeof m.sd === 'number' && m.sd !== this.seed)) return; this.end(m.w, m.r, false); return; } // этап 6.3: конец гонки - только от её участника и этой гонки
    if (race3Net(this, m)) return;
    raceExtrasNet(this, m);
  },
  netFollow: function (o, dt) { // этап 6.1: по часам друга с досчётом по дуге и пружиной (net/interp.js)
    var m = o.net; if (!m) return;
    var S = o.trk ? o.trk.sample(performance.now(), dt) : null; if (!S) return;
    var dts = Math.max(dt, 1e-3), vF0 = o.vF || 0, q = S.m || m;
    o.x = S.x; o.z = S.z; o.y = S.y; o.a = S.a;
    o.w = (o.w || 0) + (S.w - (o.w || 0)) * Math.min(1, dt * 6);
    o.vx = S.vx; o.vz = S.vz; var st1 = (q.st || 0) / 100; o.st = isFinite(o.st) ? o.st + (st1 - o.st) * Math.min(1, dt * 14) : st1; /* этап 6.2: снимки реже - руль плавно */ o.nOn = !!q.n; o.brake = q.b; o.flat = q.fl ? 1 : 0; o.spin = q.sp ? 1 : 0; o.sunk = q.sk ? 1 : 0;
    if (o.foot && S.pv) o.pv = S.pv;
    var fx = -Math.sin(o.a), fz = -Math.cos(o.a); o.vF = o.vx * fx + o.vz * fz; o.vR = o.vx * Math.cos(o.a) - o.vz * Math.sin(o.a); o.slip = Math.abs(o.vR);
    o.axS = (o.axS || 0) + (clamp((o.vF - vF0) / dts, -40, 40) - (o.axS || 0)) * Math.min(1, dt * 4); o.thr = q.n ? 1 : 0.6; o.air = o.y > 0.3 && !o.fly && rwGroundH(o.x, o.z, o.y) < o.y - 0.3;
  },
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
  buildProps: function (sc) {
    var K = racePropKinds(), self = this, cnt = {};
    this.props = RW.props.map(function (p) {
      var k = typeof p.kind === 'number' ? ['urn', 'cone', 'crate', 'barrel'][p.kind] : p.kind, ki = K.idx[k];
      cnt[ki] = (cnt[ki] || 0) + 1;
      return { k: ki, ii: cnt[ki] - 1, hx: p.x, hz: p.z, by: RW.spb ? spbBase(RW, p.x, p.z) : 0, hry: p.ry !== undefined ? p.ry : hash(p.x * 1.3, p.z * 0.7) * 6.28, s: p.s || 1, sx: p.sx || 1 };
    });
    this.propK = K.list.map(function (D, ki) {
      var n = Math.max(1, cnt[ki] || 0);
      var parts = D.parts.map(function (pt) { var m = new THREE.InstancedMesh(pt[0], pt[1], n); m.count = cnt[ki] || 0; m.castShadow = D.shadow !== false && (!!QL.Q.p.detailShadows || (D.id === 'tree' && QL.Q.p.post >= 2)); /* тени мелочи - только на Ультра; деревья (этап 9) - с Высоко */ m.receiveShadow = true; m.frustumCulled = false; sc.add(m); return m; });
      return { D: D, parts: parts, dirty: false };
    });
    var lamps = this.props.filter(function (p) { return K.list[p.k].id === 'lamp'; });
    lamps.forEach(function (p, n) { p.li = n; });
    var lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(Math.max(1, lamps.length) * 3), 3));
    this.lampHaze = makeHaze(lg.attributes.position.array, GLOW, '#ffad5e', [4.2, 0.55]); sc.add(this.lampHaze); // этап 7.3: пятно лампы и дымка - один вызов (точки фонарей больше не рисуются)
    this.lampPts = new THREE.Points(lg, new THREE.PointsMaterial({ size: 4.2, map: GLOW, color: '#ffcf7a', transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending })); this.lampPts.frustumCulled = false; this.lampPts.visible = false; sc.add(this.lampPts);
    var poolTex = cachedTex('rwpool2', function () { return canvasTex(128, 128, function (c) { var g = c.createRadialGradient(64, 64, 0, 64, 64, 64); for (var q = 0; q <= 10; q++) { var r = q / 10, a = 0.34 / (1 + 22 * r * r) * (1 - r * r); g.addColorStop(r, 'rgba(255,168,86,' + a.toFixed(3) + ')'); } c.fillStyle = g; c.fillRect(0, 0, 128, 128); }); }); /* 7.15: натриевый свет 2700K, спад ~1/d² */
    this.lampPool = new THREE.InstancedMesh(new THREE.PlaneGeometry(13, 13), new THREE.MeshBasicMaterial({ map: poolTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), Math.max(1, lamps.length)); this.lampPool.frustumCulled = false; sc.add(this.lampPool);
    this.lampStreak = PBR ? makeStreaks(lamps.length, LOOK.streak[0], 5.1) : null;
    if (this.lampStreak) { var SU = this.lampStreak.material.uniforms, wm = rwWetMask(); SU.uK.value = LOOK.streak[1]; SU.uMask.value = wm.tex; SU.uMaskT.value.set(wm.x0, wm.z0, 1 / wm.size, 0); sc.add(this.lampStreak); }
    this.lamps = lamps; this.propAct = [];
    // этап 2.5: большая карта - рисуем только мелочь у камеры, удары ищем по сетке
    this.pcull = this.props.length > 1500 ? propCullInit(this) : null; this.pgrid = null;
    if (this.pcull) { var pg = this.pgrid = {}; this.props.forEach(function (p, i) { var k = Math.floor(p.hx / 16) + ',' + Math.floor(p.hz / 16); (pg[k] = pg[k] || []).push(i); }); }
  },
  lampLight: function (p, on) {
    var a = this.lampPts.geometry.attributes.position.array, M = new THREE.Matrix4(), fx = Math.sin(p.hry), fz = Math.cos(p.hry);
    a[p.li * 3] = p.hx + fx * 1.0; a[p.li * 3 + 1] = on ? 5.0 + p.by : -50; a[p.li * 3 + 2] = p.hz + fz * 1.0; this.lampPts.geometry.attributes.position.needsUpdate = true; if (this.lampHaze) this.lampHaze.userData.attr.needsUpdate = true;
    if (on) { M.makeRotationX(-Math.PI / 2); M.setPosition(p.hx + fx * 1.6, 0.05 + p.by, p.hz + fz * 1.6); } else M.makeScale(0, 0, 0);
    this.lampPool.setMatrixAt(p.li, M); this.lampPool.instanceMatrix.needsUpdate = true;
    if (this.lampStreak) { if (on) M.makeTranslation(p.hx + fx * 1.0, 0.045, p.hz + fz * 1.0); this.lampStreak.setMatrixAt(p.li, M); this.lampStreak.instanceMatrix.needsUpdate = true; }
  },
  resetProps: function () {
    var self = this;
    this.props.forEach(function (p) { var D = self.propK[p.k].D; p.x = p.hx; p.z = p.hz; p.y = (D.y || 0) + p.by; p.ry = p.hry; p.rx = 0; p.st = 0; p.t = 0; p.jet = 0; self.propMat(p); if (p.li !== undefined) self.lampLight(p, true); });
    this.propAct = [];
    this.propK.forEach(function (K) { K.parts.forEach(function (m) { m.instanceMatrix.needsUpdate = true; }); });
  },
  propMat: function (p) {
    var M = this._pM || (this._pM = new THREE.Matrix4()), Q = this._pQ || (this._pQ = new THREE.Quaternion()), E = this._pE || (this._pE = new THREE.Euler(0, 0, 0, 'YXZ')), S = this._pS || (this._pS = new THREE.Vector3()), P = this._pP || (this._pP = new THREE.Vector3());
    E.set(p.rx, p.ry, 0); Q.setFromEuler(E); P.set(p.x, p.y, p.z); S.set(p.s * p.sx, p.s, p.s); M.compose(P, Q, S);
    var K = this.propK[p.k]; if (K.src) M.toArray(K.src, p.ii * 16); else K.parts.forEach(function (m) { m.setMatrixAt(p.ii, M); }); K.dirty = true;
  },
  propHit: function (car, real) {
    var sp = Math.hypot(car.vx, car.vz); if (sp < 2.5 || car.y > 3 || car.wreck > 0) return;
    if (this.pgrid) {
      var g = this.pgrid, gx = Math.floor(car.x / 16), gz = Math.floor(car.z / 16);
      for (var a = gx - 1; a <= gx + 1; a++) for (var b = gz - 1; b <= gz + 1; b++) { var L = g[a + ',' + b]; if (L) for (var q = 0; q < L.length; q++) this.propTry(this.props[L[q]], car, sp, real); }
      return;
    }
    for (var i = 0; i < this.props.length; i++) this.propTry(this.props[i], car, sp, real);
  },
  propTry: function (P, car, sp, real) {
    if (P.st) return;
    var D = this.propK[P.k].D, rr = CAR_R + D.r * P.s, dx = P.x - car.x, dz = P.z - car.z;
    if (dx > rr || dx < -rr || dz > rr || dz < -rr || dx * dx + dz * dz > rr * rr) return;
    this.knock(P, D, car, sp, real);
  },
  knock: function (P, D, car, sp, real) {
    var dx = P.x - car.x, dz = P.z - car.z;
    if (D.top) { P.st = 2; P.ry = Math.atan2(car.vx + dx, car.vz + dz); P.rx = 0; P.wr = 1.2 + sp * 0.1; P.vx = car.vx * 0.2; P.vz = car.vz * 0.2; }
    else { P.st = 1; P.t = 3.2; P.vx = car.vx * 1.1 + dx * 2; P.vz = car.vz * 1.1 + dz * 2; P.vy = 3.5 + sp * 0.25; P.wx = rnd(-8, 8); P.wz = rnd(-8, 8); }
    this.propAct.push(P);
    if (P.li !== undefined) this.lampLight(P, false);
    if (D.jet) P.jet = 7;
    this.fx.emit('spark', P.x, 0.8, P.z, D.spark || '#c8b48e', D.top ? 12 : 8, 4, 0.5, 2);
    if (!real) return;
    car.vx *= D.slow; car.vz *= D.slow;
    if (D.dmg && sp > 12) this.damage(car, D.dmg, 'prop');
    if (car.local) { playEvent(this, 'smash', D.top ? 35 : 15); if (this.city) cityOffense(this, 'smash'); Snd.smash(); this.shake = Math.max(this.shake, D.top ? 0.25 : 0.15); this.shk.kick(-Math.sin(car.a), 0.3, -Math.cos(car.a), D.top ? 0.1 : 0.05, { f: 5, d: 9, dur: 0.5 }); this.stat('smash', 1); if (D.top && sp > 14 && Math.random() < 0.35) this.toast(pick(D.lines || ['СНЁС!']), '#ffb020'); }
  },
  updProps: function (dt) {
    var A = this.propAct, self = this;
    for (var i = A.length - 1; i >= 0; i--) {
      var p = A[i], D = this.propK[p.k].D;
      if (p.jet > 0) { p.jet -= dt; if (Math.random() < 0.7) this.fx.emit('splash', p.hx, 0.6, p.hz, '#9fd0ff', 3, 5, 0.9, 1); }
      if (p.st === 1) {
        p.t -= dt; p.vy -= 20 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.rx += p.wx * dt; p.ry += p.wz * dt;
        var gy = (D.y || 0.4) * 0.8 + p.by; if (p.y < gy) { p.y = gy; p.vy *= -0.35; p.vx *= 0.7; p.vz *= 0.7; p.wx *= 0.6; p.wz *= 0.6; }
        if (p.t <= 0) { p.st = 3; p.t = 35; }
        this.propMat(p);
      } else if (p.st === 2) {
        p.wr += 7 * dt; p.rx = Math.min(D.lie || 1.48, p.rx + p.wr * dt); p.x += p.vx * dt; p.z += p.vz * dt; p.vx *= 0.96; p.vz *= 0.96;
        if (p.rx >= (D.lie || 1.48)) { p.st = 3; p.t = 40; this.fx.emit('dust', p.x + Math.sin(p.ry) * 3, (p.by || 0) + 0.4, p.z + Math.cos(p.ry) * 3, '#9a8d7e', 8, 2.5, 1.4, 0.6, 0, 0, { size: 1.4 }); }
        this.propMat(p);
      } else if (p.st === 3) {
        p.t -= dt;
        if (p.t <= 0) {
          var near = this.list.some(function (c) { return Math.hypot(c.x - p.hx, c.z - p.hz) < 30; });
          if (near) p.t = 3; else { p.x = p.hx; p.z = p.hz; p.y = (D.y || 0) + p.by; p.ry = p.hry; p.rx = 0; p.st = 0; this.propMat(p); if (p.li !== undefined) this.lampLight(p, true); }
        }
      }
      if (!p.st && !(p.jet > 0)) A.splice(i, 1);
    }
    if (!this.pcull) this.propK.forEach(function (K) { if (K.dirty) { K.parts.forEach(function (m) { m.instanceMatrix.needsUpdate = true; }); K.dirty = false; } });
  },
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

/* ---------- звук гонки ---------- */
/* ---------- звук гонки (этап 3.4): моторы, коробка, шины, ветер, нитро, сирены - синтез в src/audio/cars.js ---------- */
var RA = {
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
function rSay(text, pitch, rate) {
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
function raceCountdown(seed, roster, solo) {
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
function raceSolo(role) { goFullscreen(); Snd.start(); raceTrack.prime(); netReset(); NET.mode = 'race'; raceCountdown(Math.floor(Math.random() * 1e9), role || 'gegich', true); }
function raceCity() { RACE.nextMode = 'city'; raceSolo('gegich'); } // этап 5.2: «Свободный город»
function raceRally(id) { RACE.nextMode = 'rally'; RACE.rallyId = id || 'nevsky'; raceSolo('gegich'); } // этап 5.4: «Пакетное ралли»
var RKEYS = { KeyW: 'gas', ArrowUp: 'gas', KeyS: 'brake', ArrowDown: 'brake', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', Space: 'hb', ControlLeft: 'fire', ControlRight: 'fire', ShiftLeft: 'nitro', ShiftRight: 'nitro' };

/* =====================================================================
   ГОНКА v2: бандиты с пулемётами, Вася с бустом и треком, капсулы,
   ящики-сюрпризы, ульты, задания, камеры, шлагбаумы, глюки
   ===================================================================== */
var TRACK_URL = trackUrl;
/* ---------- фразочки ---------- */
var VASYA_LINES = [
  'Я видел, как голубь обогнал ласточку на самокате!', 'Гегич, верни мой кетчуп! Это был подарок от Луны!', 'Нева - это просто очень длинная лужа, мне дед сказал!',
  'Я вчера разговаривал с батоном. Он всё понял!', 'Полиция, я вам не Вася, я Василий Третий!', 'Кто спрятал мои тапки в Эрмитаже?!',
  'Пышки правят миром! Запомните это!', 'Я жду маршрутку с две тысячи седьмого года!', 'Жигули - это ламборгини для души!',
  'Эй, водила! У тебя колесо круглое!', 'Я продал голубя за три крышки от кефира!', 'Велосипед придумали гуси, я точно знаю!',
  'Где тут выход из Питера? Я с понедельника ищу!', 'Я тоже когда-то был машиной!', 'Кетчуп - это соус, а я - личность!',
  'Сегодня вторник? Тогда я ещё не проснулся!', 'Гегич, ты пакет забыл! А, нет, это моя душа!', 'Мост развели, а меня нет! Обидно!',
  'Купите слона! Ну хоть семечку купите!', 'Я король шавермы! На колени, голуби!', 'У меня есть план. Но он в другой куртке!',
  'Я разговариваю с фонарями. Они хотя бы светятся, когда я прихожу!', 'Если долго смотреть на Неву, Нева начнёт смотреть на тебя!',
  'Вчера меня укусил комар. Сегодня я комар!', 'Мне сосед сказал, что я странный. А у самого четыре колеса!',
  'Я видел НЛО. Оно припарковалось на газоне, представляешь?!', 'Кто здесь главный? Я? Отлично, тогда всем пышки!',
  'Тсс! Асфальт подслушивает!', 'Я на диете. Ем только то, что падает с неба!', 'Не трогай мои капсулы, они мне маршрут показывают!'
];
var VASYA_CALL = ['Тормози, братан! Встань на кружок!', 'Эй, Жига! Сюда! На кружочек вставай!', 'Стой-стой-стой! У меня для тебя кое-что есть!', 'Притормози, я тебе ускорение дам!'];
var VASYA_GIVE = ['Держи, братан! Только никому!', 'Вот, это заряжает лучше трёх энергетиков!', 'Это мой фирменный буст! Газуй!', 'Бери, пока я добрый! И пока я тут!'];
var VASYA_BAD = ['Ой... кажется, это был не тот пакетик...', 'Упс. Этот я на солнце забыл...', 'Странно, раньше он был белый...'];
var VASYA_COP = ['Менты! А, нет, это мороженщик!', 'Товарищ полицейский, у вас мигалка мигает!', 'Не стреляйте, я просто дерево!', 'Полиция! Я ничего не видел! Я вообще моргаю!'];
var VASYA_GEG = ['Гегич! Подкинь до Луны, плачу семечками!', 'Гегич, газуй! Они близко! Или далеко! Я не вижу!', 'О, Жигули! Моя первая любовь!', 'Гегич, ты легенда! Распишись мне на кепке!'];
var VASYA_DODGE = ['Аааа! Мои семечки!', 'Эй! Я пешеход высшей категории!', 'Чуть не задавили легенду!', 'Вжух! Я как ниндзя!'];
var MEGAPHONE = ['Водитель Жигулей, прижмитесь к обочине!', 'Гегич, отдай пакеты по-хорошему!', 'Гражданин, вы превысили скорость поедания пышек!',
  'ВАЗ две тысячи сто четыре, заглушите двигатель!', 'Не заставляйте меня включать крякалку!', 'Гегич, у тебя фара не горит! Шучу, стоять!',
  'Внимание! Разыскивается Жига с пакетами!', 'Гегич, мама звонила, сказала - сдавайся!', 'Это последнее предупреждение! Ну, предпоследнее!', 'Всем постам! Жига уходит дворами!'];
var GEG_HORN = ['ПИ-ПИ! ДОРОГУ ЛЕГЕНДЕ!', 'ПИЛИК-ПИЛИК!', 'ЖИГА ИДЁТ НА РЕКОРД!', 'ТУ-ТУ, Я ПОЕЗД!'];
var GEG_PACK = ['ПАКЕТ МОЙ!', 'ДОСТАВКА ПО-ГЕГИЧЕВСКИ!', 'КЛИЕНТ ДОВОЛЕН!', 'ЕЩЁ ТЁПЛЫЙ!'];
var TRAFFIC_LINES = ['ЭЙ, КУДА ПРЁШЬ?!', 'У МЕНЯ КРЕДИТ ЗА МАШИНУ!', 'ПРАВА КУПИЛ?!', 'Я ЖЕ С ДАЧИ ЕДУ!', 'МОЯ ЛАСТОЧКА!', 'ВИДЕОРЕГИСТРАТОР ВСЁ ПИШЕТ!'];
var BANDIT_LINES = ['Стоять, Жига!', 'Пакеты гони!', 'Это наш район!', 'Тра-та-та, я художник!', 'Полиция? Не слышали!', 'Кто тут без пропуска?!', 'Гегич, должок!', 'Гони пышки!'];
var ONB_LINES = ['Гегич, пакет на Казанской, у тебя минута!', 'Красава. Дальше сам.']; // этап 5.4: онбординг
var STUNT_LINES = ['ВОТ ЭТО ПОЛЁТ!', 'ЖИГА УМЕЕТ ЛЕТАТЬ!', 'ГРАВИТАЦИЯ? НЕ СЛЫШАЛИ!', 'КАСКАДЁР ГОДА!', 'ПРИЗЕМЛЕНИЕ НА ПЯТЁРКУ!'];
var HALU_TEXT = ['ПОЧЕМУ АСФАЛЬТ ФИОЛЕТОВЫЙ?', 'ГЕГИЧ, ТЫ КТО?', 'ФОНАРИ ПОЮТ...', 'Я СЛЫШУ ЦВЕТА', 'ПЫШКА СМОТРИТ НА МЕНЯ', 'КТО ВКЛЮЧИЛ РАДУГУ?', 'ДОРОГА ДЫШИТ...', 'ВАСЯ, ЧТО ЭТО БЫЛО?!'];
var HALU_EMOJI = ['🐘', '🦄', '🍩', '🌈', '👁️', '🐙', '🥒', '🦩', '🍄', '🐸', '⭐', '🌀', '🐌', '🦖'];

/* ---------- трек в машине ---------- */
var raceTrack = {
  el: null, primed: false, playing: false, fadeI: null,
  init: function () { if (this.el) return; this.el = new Audio(TRACK_URL); this.el.preload = 'auto'; },
  prime: function () {
    this.init(); if (!this.el || this.primed) return; var e = this.el, self = this; e.muted = true;
    try { var p = e.play(); if (p && p.then) p.then(function () { if (!self.playing) e.pause(); e.muted = false; self.primed = true; }).catch(function () { e.muted = false; }); else { e.pause(); e.muted = false; } } catch (er) { e.muted = false; }
  },
  play: function (rate) {
    this.init(); var e = this.el; if (!e) return;
    clearInterval(this.fadeI);
    try {
      if (e.paused && (e.currentTime < 23 || e.currentTime > 186)) e.currentTime = 23;
      e.playbackRate = rate || 1; e.preservesPitch = e.mozPreservesPitch = e.webkitPreservesPitch = !(rate && rate !== 1);
      e.volume = 0.9 * PREF.music; e.muted = !Snd.on; var p = e.play(); if (p && p.catch) p.catch(function () {});
      this.playing = true; if (Snd.ctx) Snd.music.gain.setTargetAtTime(0.03, Snd.ctx.currentTime, 0.3);
    } catch (er) {}
  },
  rate: function (r) { if (this.el) { this.el.playbackRate = r; this.el.preservesPitch = this.el.webkitPreservesPitch = r === 1; } },
  stop: function () {
    if (!this.el || !this.playing) return; this.playing = false; var e = this.el, self = this;
    var n = 0; clearInterval(this.fadeI); this.fadeI = setInterval(function () { e.volume = Math.max(0, e.volume - 0.08); if (e.volume <= 0.01 || ++n > 14) { clearInterval(self.fadeI); e.pause(); } }, 60); // на iPhone volume не меняется - пауза по счётчику
    if (Snd.ctx) Snd.music.gain.setTargetAtTime(RACE.active ? 0.28 : 0.55, Snd.ctx.currentTime, 0.6);
  },
  sync: function () { if (this.el) this.el.muted = !Snd.on; },
  tick: function () { if (this.playing && this.el && this.el.currentTime > 188) this.el.currentTime = 23; }
};

/* ---------- модели ---------- */
function buildShooter() {
  // 9.2: бандит на крыше - тело рисует толпа (настоящая модель бандита), здесь держатель, дуло и вспышка
  var root = new THREE.Group(), mz = new THREE.Vector3(0.02, 1.43, 0.62);
  var fl = glow('#ffd27a', 1.6, root, 0, null, true); fl.position.copy(mz);
  return { root: root, body: null, muz: mz, flash: fl };
}
function buildHeli() {
  var g = new THREE.Group(), dk = mat('#20304a');
  rbox(2.4, 1.6, 4.2, 0.6, dk, 0, 0, 0, g); rbox(0.4, 0.4, 4, 0.1, dk, 0, 0.2, 3.6, g); rbox(0.2, 1.2, 0.8, 0.05, dk, 0, 0.8, 5.4, g);
  var lb = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.5), new THREE.MeshBasicMaterial({ map: textTex(['ДПС'], null, '#ffffff', 256, 64, 52), transparent: true, side: THREE.DoubleSide })); lb.rotation.y = Math.PI / 2; lb.position.set(1.22, 0, 0); g.add(lb);
  var rot = new THREE.Group(); rot.position.y = 1.1; g.add(rot); rbox(9, 0.06, 0.4, 0.02, mat('#111111'), 0, 0, 0, rot); rbox(0.4, 0.06, 9, 0.02, mat('#111111'), 0, 0, 0, rot);
  var cone = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 7, 30, 24, 1, true), new THREE.MeshBasicMaterial({ color: '#fff4c8', transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
  cone.position.y = -15; g.add(cone);
  var spot = new THREE.Mesh(new THREE.CircleGeometry(7, 32), new THREE.MeshBasicMaterial({ color: '#fff4c8', transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending })); spot.rotation.x = -Math.PI / 2;
  g.userData = { rot: rot, spot: spot };
  return g;
}

/* ---------- подготовка ---------- */
function raceExtrasPrepare(R) {
  var sc = R.scene;
  R.sh = RW.shooters.map(function (s) { var M = buildShooter(); M.root.position.set(s.x, s.y + 0.14, s.z); sc.add(M.root); return { x: s.x, z: s.z, y: s.y, M: M }; });
  // пули (трассеры)
  R.bul = []; var bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(160 * 6), 3));
  R.bulL = new THREE.LineSegments(bg, new THREE.LineBasicMaterial({ color: '#ffd27a', transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false })); R.bulL.frustumCulled = false; sc.add(R.bulL);
  // капсулы и энергетики
  var N = 220;
  var capW = new THREE.CapsuleGeometry(0.16, 0.34, 4, 10), capR = new THREE.CapsuleGeometry(0.168, 0.16, 4, 10); capR.translate(0, 0.13, 0);
  R.cW = new THREE.InstancedMesh(capW, mat('#ffffff', { emissive: '#ffffff', emissiveIntensity: 0.35 }), N);
  R.cR = new THREE.InstancedMesh(capR, mat('#e63946', { emissive: '#e63946', emissiveIntensity: 0.5 }), N);
  R.cC = new THREE.InstancedMesh(CylG(0.17, 0.17, 0.52, 14), mat('#2a6bff', { emissive: '#1d3d9a', emissiveIntensity: 0.7 }), N);
  R.cT = new THREE.InstancedMesh(CylG(0.15, 0.15, 0.06, 12), mat('#d6dae0'), N);
  [R.cW, R.cR, R.cC, R.cT].forEach(function (m) { m.frustumCulled = false; m.count = 0; sc.add(m); });
  var gp = new THREE.BufferGeometry(); gp.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); gp.setAttribute('color', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
  R.cG = new THREE.Points(gp, new THREE.PointsMaterial({ size: 1.6, map: GLOW, vertexColors: true, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending })); R.cG.frustumCulled = false; sc.add(R.cG);
  // ящики-сюрпризы
  var qtex = cachedTex('crateq', function () { return canvasTex(128, 128, function (c) { c.fillStyle = '#b5823c'; c.fillRect(0, 0, 128, 128); c.strokeStyle = '#7a5420'; c.lineWidth = 10; c.strokeRect(5, 5, 118, 118); c.beginPath(); c.moveTo(5, 5); c.lineTo(123, 123); c.stroke(); c.fillStyle = '#ffd23f'; c.font = '900 84px Unbounded, Inter, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.strokeStyle = '#1d2026'; c.lineWidth = 8; c.strokeText('?', 64, 70); c.fillText('?', 64, 70); }); });
  R.crM = new THREE.InstancedMesh(new THREE.BoxGeometry(1.3, 1.3, 1.3), new THREE.MeshToonMaterial({ map: qtex, gradientMap: TOON_GRAD, emissive: '#3a2a00', emissiveIntensity: 0.4 }), RW.crateSpots.length); R.crM.frustumCulled = false; sc.add(R.crM);
  // зона у Васи, летящий пакетик, трос гарпуна, вертолёт
  R.vZone = new THREE.Mesh(new THREE.RingGeometry(2.4, 3.2, 40), new THREE.MeshBasicMaterial({ color: '#c77dff', transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false })); R.vZone.rotation.x = -Math.PI / 2; R.vZone.visible = false; sc.add(R.vZone);
  R.vZoneTxt = new THREE.Sprite(new THREE.SpriteMaterial({ map: textTex(['ВСТАНЬ СЮДА'], 'rgba(120,40,200,0.85)', '#ffffff', 512, 96, 46), depthTest: false })); R.vZoneTxt.scale.set(3.6, 0.68, 1); R.vZoneTxt.visible = false; sc.add(R.vZoneTxt);
  R.flyBag = rbox(0.4, 0.3, 0.12, 0.04, mat('#ffffff', { emissive: '#ffffff', emissiveIntensity: 0.6 }), 0, -50, 0, sc); R.flyBag.visible = false;
  var cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
  R.cable = new THREE.Line(cg, new THREE.LineBasicMaterial({ color: '#d6dae0' })); R.cable.frustumCulled = false; R.cable.visible = false; sc.add(R.cable);
  R.heli = buildHeli(); R.heli.visible = false; sc.add(R.heli); sc.add(R.heli.userData.spot); R.heli.userData.spot.visible = false;
  // шлагбаумы в арках
  R.gates = RW.arches.map(function (a) {
    var g = new THREE.Group(); g.position.set(a.gx, 0, a.gz); sc.add(g);
    var w = a.alongZ ? a.w : a.d; rbox(0.3, 1.1, 0.3, 0.05, mat('#2b2d35'), -w / 2 + 0.3, 0.55, 0, g);
    var arm = new THREE.Group(); arm.position.set(-w / 2 + 0.3, 1.05, 0); g.add(arm);
    for (var k = 0; k < 6; k++) rbox(w / 6 - 0.02, 0.14, 0.14, 0.04, mat(k % 2 ? '#e63946' : '#f4f1de'), (k + 0.5) * (w - 0.6) / 6, 0, 0, arm);
    vcMats(); vcCollapse(arm, VC_TOON); // этап 2.2: 6 полосок стрелы - один меш (стрела поднимается целиком)
    if (!a.alongZ) g.rotation.y = Math.PI / 2;
    var col = a.alongZ ? { box: true, x0: a.gx - w / 2, x1: a.gx + w / 2, z0: a.gz - 0.3, z1: a.gz + 0.3, h: 1.2 } : { box: true, x0: a.gx - 0.3, x1: a.gx + 0.3, z0: a.gz - w / 2, z1: a.gz + w / 2, h: 1.2 };
    return { a: a, g: g, arm: arm, col: col, st: 0, t: 0, cd: 0, ang: 1.45, inG: false };
  });
}

/* ---------- старт/стоп ---------- */
var TASKDEF = {
  plane: { t: 'Поймай самолётик с Дома Зингера', g: 1 }, // только счётчик (в TASKPOOL нет): самолётики летают лишь на карте Петербурга
  jump: { t: 'Прыгни с трамплина', g: 3 }, canal: { t: 'Перелети канал или озеро', g: 1 }, arch: { t: 'Проедь через арки дворов', g: 3 }, smash: { t: 'Снеси знаки, фонари, урны', g: 15 },
  caps: { t: 'Собери капсулы и энергетики', g: 10 }, steal: { t: 'Угони машину', g: 1 }, npc: { t: 'Сбей прохожих (бедняги)', g: 3 }, nuke: { t: 'Скинь ядерку', g: 1 }, vasya: { t: 'Возьми буст у Васи', g: 1 }, far: { t: 'Оторвись от полиции на 160 м', g: 160, max: true, u: ' м' },
  drift: { t: 'Дрифтуй без остановки', g: 3, max: true, u: ' с' }, knock: { t: 'Сбей бандитов с пулемётами', g: 2 }, speed: { t: 'Разгонись до 110 км/ч', g: 110, max: true, u: '' },
  roof: { t: 'Заедь на крышу паркинга или стройки', g: 1 }, crate: { t: 'Используй предметы из ящиков', g: 2 }, wreckT: { t: 'Разбей машины в потоке', g: 2 },
  ram: { t: 'Протарань Жигу', g: 3 }, spike: { t: 'Попади шипами по Жиге', g: 1 }, close: { t: 'Держись рядом с Жигой', g: 10, u: ' с' }, cams: { t: 'Камеры засекли Жигу', g: 2 }
};
var TASKPOOL = { gegich: ['steal', 'npc', 'jump', 'canal', 'arch', 'smash', 'caps', 'vasya', 'far', 'drift', 'knock', 'speed', 'roof', 'crate', 'wreckT'], guard: ['ram', 'steal', 'spike', 'close', 'cams', 'jump', 'arch', 'smash', 'caps', 'vasya', 'drift', 'knock', 'speed', 'roof', 'crate', 'wreckT'] };
var RITEMS = {
  gegich: [{ id: 'smoke', n: 'ДЫМОВУХА', i: '💨' }, { id: 'nails', n: 'ГВОЗДИ', i: '🔩' }, { id: 'emp', n: 'ЭМИ', i: '⚡' }, { id: 'decoy', n: 'ДВОЙНИК', i: '👥' }, { id: 'fix', n: 'РЕМКОМПЛЕКТ', i: '🔧' }],
  guard: [{ id: 'harpoon', n: 'ГАРПУН', i: '🪝' }, { id: 'drone', n: 'ДРОН-ШИПЫ', i: '🛸' }, { id: 'emp', n: 'ЭМИ', i: '⚡' }, { id: 'tip', n: 'НАВОДКА', i: '📡' }, { id: 'fix', n: 'РЕМКОМПЛЕКТ', i: '🔧' }]
};
var RULTS = {
  gegich: [{ id: 'fly', n: 'ЛЕТАЮЩАЯ ЖИГА', i: '🛸', d: '9 секунд летишь над крышами' }, { id: 'nuke', n: 'ЯДЕРКА', i: '☢️', d: 'бомба на ближайшего мента через 4 с' }, { id: 'fakes', n: 'ТРИ ДВОЙНИКА', i: '👥', d: '12 с у ментов на радаре 4 Жиги' }, { id: 'cloud', n: 'ОБЛАКО ВАСИ', i: '🍄', d: 'менты в облаке ловят глюки' }],
  guard: [{ id: 'fly', n: 'ЛЕТАЮЩАЯ ПАТРУЛЬКА', i: '🚀', d: '9 секунд летишь над крышами' }, { id: 'nuke', n: 'ЯДЕРКА', i: '☢️', d: 'бомба по Жиге через 4 с' }, { id: 'heli', n: 'ВЕРТОЛЁТ ДПС', i: '🚁', d: '12 с Жига медленнее на 22%' }, { id: 'jam', n: 'ГЛУШИЛКА', i: '📡', d: 'до 130 м: Жига глохнет, способности off' }]
};
function raceExtrasStart(R) {
  R.pts = 0; R.item = null; R.reveal = 0; R.botReveal = 0; R.heliT = 0; R.decoyT = 0; R.lastSeen = null; R.tasksDone = 0; R.otTasks = 0; R.cableT = 0; R.haluT = 0; R.haluFx = 0;
  R.bul = []; R.st = {}; R.base = {}; R.driftT = 0; R.roofDone = false; R.met = false;
  // в Петербурге нет заданий про арки дворов и крыши паркингов
  var pool = TASKPOOL[R.role].filter(function (k) { return !RW.spb || (k !== 'arch' && k !== 'roof'); }); for (var i = pool.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = pool[i]; pool[i] = pool[j]; pool[j] = t; }
  R.taskQ = pool; R.tasks = [];
  for (i = 0; i < 3; i++) raceNextTask(R);
  R.sh.forEach(function (s) { s.st = 'idle'; s.cd = 1 + Math.random() * 2; s.burst = 0; s.bt = 0; s.losT = 0; s.los = false; s.said = 0; s.fall = 0; s.M.root.position.set(s.x, s.y + 0.14, s.z); s.M.root.rotation.set(0, Math.random() * 6, 0); s.yaw = s.M.root.rotation.y; });
  R.coll = RW.canSpots.map(function (p) { return { x: p[0], z: p[1], y: 0, type: 'can', alive: true, resp: 0, perm: true }; });
  R.crates = RW.crateSpots.map(function (p) { return { x: p[0], z: p[1], y: p[2] || 0, alive: true, resp: 0 }; });
  RW.cams.forEach(function (c) { c.cd = 0; c.fl.material.opacity = 0; c.fl.visible = false; });
  R.gates.forEach(function (G) { G.st = 0; G.t = 0; G.cd = 0; G.ang = 1.45; G.arm.rotation.z = 1.45; var k = R.dyn.indexOf(G.col); if (k >= 0) R.dyn.splice(k, 1); });
  var V = R.vasya; V.on = false; V.st = 'off'; V.m.visible = false; V.next = 10 + Math.random() * 8; R.vZone.visible = R.vZoneTxt.visible = false; R.flyBag.visible = false;
  R.heli.visible = false; R.heli.userData.spot.visible = false; R.cable.visible = false;
  document.body.classList.remove('halu'); $('rHalu').innerHTML = ''; $('rUlt').classList.remove('show'); $('rEmp').classList.remove('on');
}
function raceExtrasStop(R) { raceTrack.stop(); document.body.classList.remove('halu'); $('rHalu').innerHTML = ''; $('rUlt').classList.remove('show'); $('rEmp').classList.remove('on'); if (R.scene) R.scene.fog.color.set(LOOK.raceFog); }

/* ---------- задания и очки ---------- */
function raceNextTask(R) {
  while (R.taskQ.length) { var k = R.taskQ.shift(); if (R.tasks.some(function (t) { return t.k === k; })) continue; R.tasks.push({ k: k, base: TASKDEF[k].max ? 0 : (R.st[k] || 0) }); return; }
}
function raceTaskProg(R, t) { var d = TASKDEF[t.k], v = R.st[t.k] || 0; return d.max ? v : v - t.base; }
function raceStat(R, k, v) {
  if (!R.st || R.ended || R.frozen) return;
  var d = TASKDEF[k]; if (!d) return;
  if (d.max) R.st[k] = Math.max(R.st[k] || 0, v); else R.st[k] = (R.st[k] || 0) + v;
  for (var i = 0; i < R.tasks.length; i++) {
    var t = R.tasks[i];
    if (t.k === k && raceTaskProg(R, t) >= d.g) {
      R.tasks.splice(i, 1); R.tasksDone++; R.addPts(3); Snd.power(); R.earn = (R.earn || 0) + PROFILE.TASK_PAY;
      R.toast('ЗАДАНИЕ ' + R.tasksDone + (R.city ? '' : '/' + TASKS_WIN) + ' ✓', '#12A150', 'b'); R.toast(d.t + ' · +' + PROFILE.rub(PROFILE.TASK_PAY), '#9be564');
      if (R.tasksDone >= TASKS_WIN && R.mode !== 'city') { R.end(R.role, 'tasks', true); return; }
      raceNextTask(R); break;
    }
  }
}
function raceAddPts(R, n) {
  var was = R.pts; R.pts += n;
  if (was < ULT_COST && R.pts >= ULT_COST) { R.toast('УЛЬТА ГОТОВА', '#FFD400', 'b'); R.toast(IS_TOUCH ? 'жми жёлтую наклейку «ульта»' : 'жми F', '#ffd23f'); RA.ping(); }
}
function raceUltMenu(R) {
  if (R.frozen || R.ended) return;
  var box = $('rUlt');
  if (box.classList.contains('show')) { box.classList.remove('show'); return; }
  if (R.pts < ULT_COST) { R.toast('для ульты нужно ' + ULT_COST + ' молний, есть ' + R.pts, '#aab0bc'); return; }
  var html = '<div class="pp uc"><div class="uh"><span>ВЫБЕРИ УЛЬТУ</span><span>' + ULT_COST + ' МОЛНИЙ</span></div>';
  RULTS[R.role].forEach(function (u, i) { html += '<button type="button" data-i="' + i + '"><b>' + u.n + '</b><span>' + u.d + '</span><s>' + (IS_TOUCH ? '' : i + 1) + '</s></button>'; });
  box.innerHTML = html + '</div>'; box.classList.add('show');
  Array.prototype.forEach.call(box.querySelectorAll('button'), function (b) { b.addEventListener('pointerdown', function (e) { e.stopPropagation(); e.preventDefault(); raceBuyUlt(R, +b.getAttribute('data-i')); }); });
}
function raceBuyUlt(R, i) {
  var u = RULTS[R.role][i]; if (!u || R.pts < ULT_COST) return;
  $('rUlt').classList.remove('show');
  if (raceUlt4(R, u) === false) return;
  R.pts -= ULT_COST; Snd.power(); R.flash = 1; R.stat('ult', 1); postPunch(1);
}
function raceUseItem(R) {
  var me = R.me, it = R.item;
  if (R.frozen || R.ended || me.wreck > 0) return;
  if (me.foot && it && it.id !== 'fix' && it.id !== 'emp' && it.id !== 'tip') { R.toast('ЭТОТ ПРЕДМЕТ - ИЗ МАШИНЫ', '#aab0bc'); return; }
  if (!it) { R.toast('ПРЕДМЕТА НЕТ - ИЩИ ЯЩИКИ "?"', '#aab0bc'); return; }
  if (me.emp > 0) { R.toast('ЭМИ! ПРЕДМЕТЫ НЕ РАБОТАЮТ', '#aab0bc'); return; }
  var fx = -Math.sin(me.a), fz = -Math.cos(me.a), h = null, g = R.geg || me, ot = R.ot;
  R.item = null; R.stat('crate', 1); Snd.whoosh();
  if (it.id === 'smoke') { h = { k: 'smoke', x: me.x - fx * 5, z: me.z - fz * 5 }; R.toast('ДЫМОВАЯ ЗАВЕСА! 💨', '#d6d9e0'); }
  else if (it.id === 'nails') { h = { k: 'nails', x: me.x - fx * 4, z: me.z - fz * 4, a: me.a }; R.toast('ГВОЗДИ НА ДОРОГЕ! 🔩', '#d6d9e0'); }
  else if (it.id === 'emp') {
    R.fx.emit('spark', me.x, me.y + 1, me.z, '#5cc8ff', 60, 14, 0.6, 1); var hitN = 0;
    R.list.forEach(function (c) { if (c.role === me.role || Math.hypot(c.x - me.x, c.z - me.z) > 90) return; hitN++; if (c.remote) netSend({ t: 'remp', to: c.id }); else if (c.bot) c.emp = 6; });
    R.toast(hitN ? 'ЭМИ-ИМПУЛЬС! У СОПЕРНИКОВ ВСЁ ЗАГЛОХЛО ⚡ (' + hitN + ')' : 'ЭМИ ВПУСТУЮ - НИКОГО РЯДОМ', '#5cc8ff');
  }
  else if (it.id === 'decoy') { if (!R.solo) netSend({ t: 'rdec' }); else if (ot.bot) { ot.ai.last = [me.x + rnd(-120, 120), me.z + rnd(-120, 120)]; R.botReveal = 0; } R.toast('ДВОЙНИК ЗАПУЩЕН! ПОЛИЦИЯ ГОНИТСЯ ЗА ФАНТОМОМ 👥', '#c8b6ff'); }
  else if (it.id === 'fix') { me.hp = Math.min(100, me.hp + 45); R.toast('РЕМКОМПЛЕКТ! +45 🔧', '#9be564'); }
  else if (it.id === 'harpoon') {
    var d = Math.hypot(g.x - me.x, g.z - me.z); R.cableT = 0.8;
    if (d < 42) { R.toast('ГАРПУН В ЖИГУ! 🪝', '#7bdff2'); if (g.remote) netSend({ t: 'rharp', to: g.id }); else if (g.bot) { g.flat = 2.5; g.vx *= 0.45; g.vz *= 0.45; R.damage(g, 6, 'harpoon'); } }
    else R.toast('ГАРПУН НЕ ДОСТАЛ - ЖИГА ДАЛЕКО', '#aab0bc');
  }
  else if (it.id === 'drone') { var gf = Math.hypot(g.vx, g.vz) > 3 ? [g.vx / Math.hypot(g.vx, g.vz), g.vz / Math.hypot(g.vx, g.vz)] : [-Math.sin(g.a), -Math.cos(g.a)]; h = { k: 'spikes', x: g.x + gf[0] * 16, z: g.z + gf[1] * 16, a: Math.atan2(-gf[0], -gf[1]) }; R.toast('ДРОН СБРОСИЛ ШИПЫ ПЕРЕД ЖИГОЙ! 🛸', '#7bdff2'); }
  else if (it.id === 'tip') { R.reveal = 10; R.botReveal = 10; R.toast('НАВОДКА: ЖИГА НА КАРТЕ 10 СЕКУНД 📡', '#7bdff2'); }
  if (h) { R.addHaz(h, true); if (!R.solo) netSend({ t: 'rhz', h: h }); }
}

/* ---------- поверхность: лужи, грязь ---------- */
function raceSurface(R, car) {
  car.mud = 0; if (car.y > 0.6 || car.fly > 0) return;
  for (var i = 0; i < RW.pits.length; i++) { var p = RW.pits[i]; if (Math.hypot(car.x - p.x, car.z - p.z) < p.r) { car.mud = 1; if (Math.random() < 0.4) R.fx.emit('spark', car.x, 0.3, car.z, '#6b4f33', 2, 3, 0.5, 2); if (car.local && !(R.cd.mudMsg > 0)) { R.cd.mudMsg = 4; R.toast('ГРЯЗЬ! РЕМОНТ ДОРОГИ', '#c8a070'); } } }
  for (i = 0; i < RW.puddles.length; i++) { var q = RW.puddles[i]; if (Math.hypot(car.x - q.x, car.z - q.z) < q.r) { car.slick = 0.8; if (Math.random() < 0.5) R.fx.emit('splash', car.x, 0.2, car.z, '#9fc6ff', 2, 3, 0.5, 2); if (Math.hypot(car.vx, car.vz) > 8 && Math.random() < 0.6) R.fx.emit('spray', car.x + Math.sin(car.a) * 1.5, car.y + 0.3, car.z + Math.cos(car.a) * 1.5, '#d8e8f2', 1, 1.2, 0.9, 0.8, car.vx * 0.35, car.vz * 0.35); if (car.local && !(R.cd.slickMsg > 0)) { R.cd.slickMsg = 4; R.toast('СКОЛЬЗКО!', '#9fc6ff'); } } }
}
function raceOnLand(R, car) {
  if (car.airT > 0.6) { R.stat('jump', 1); playEvent(R, 'jump', Math.round(40 + 100 * Math.min(4, car.airT))); }
  if (car.airT > 1.2) { R.toast(pick(STUNT_LINES), '#7bdff2'); R.addPts(1); }
  if (car.airX !== undefined && Math.hypot(car.x - car.airX, car.z - car.airZ) > 12 && rwInWater((car.x + car.airX) / 2, (car.z + car.airZ) / 2) && !rwInWater(car.x, car.z)) { R.stat('canal', 1); R.addPts(2); R.toast('ПЕРЕЛЁТ ЧЕРЕЗ ВОДУ! +2 ⚡', '#ffd23f'); playEvent(R, 'water'); }
  car.airX = car.airZ = undefined; // точка отрыва - только для этого прыжка
}

/* ---------- видимость Гегича для полиции ---------- */
function raceGegVisible(R) { return true; }
/* ---------- кадр систем ---------- */
function raceExtrasTick(R, dt) {
  var me = R.me, ot = R.ot, t = R.t;
  ['reveal', 'botReveal', 'heliT', 'decoyT', 'cableT'].forEach(function (k) { if (R[k] > 0) R[k] -= dt; });
  ['boost', 'halu', 'nonitro'].forEach(function (k) { R.list.forEach(function (c) { if (c[k] > 0) c[k] -= dt; }); });
  if (me.boost <= 0 && raceTrack.playing) raceTrack.stop();
  raceTrack.tick();
  if (!R.sbx) raceShooters(R, dt); else (R.sh || []).forEach(function (s) { s.M.root.visible = false; });
  raceBullets(R, dt);
  if (R.sbx) { raceCams(R, dt); raceGates(R, dt); R.dropM.visible = false; R.drop.on = false; if (R.crM) R.crM.visible = false; R.crates.forEach(function (c) { c.alive = false; c.resp = 1e9; }); if (R.vasya && R.vasya.h) R.vasya.h.root.visible = false; return; } // этап 8: в песочнице нет ящиков, дропов, Васи с бустом и дискотек
  raceCollect(R, dt);
  raceVasya(R, dt);
  raceCams(R, dt);
  raceGates(R, dt);
  raceHalu(R, dt);
  // видимость и последняя засечка
  if (R.role === 'guard') { if (raceGegVisible(R)) R.lastSeen = { x: ot.x, z: ot.z, t: t }; }
  if (R.decoyT > 0) { var D = R.decoy; D.x += D.vx * dt; D.z += D.vz * dt; if (Math.abs(D.x) > RW.LIMX - 10) D.vx *= -1; if (Math.abs(D.z) > RW.LIMZ - 10) D.vz *= -1; }
  // статистика для заданий
  if (!R.frozen && !R.ended) {
    var sp = Math.abs(me.vF || 0) * 3.6; R.stat('speed', Math.round(sp));
    var dO = Math.hypot(me.x - ot.x, me.z - ot.z);
    if (R.role === 'gegich') { if (dO < 40) R.met = true; if (R.met) R.stat('far', Math.round(dO)); } else if (dO < 20 && ot.wreck <= 0) R.stat('close', dt);
    if (me.slip > 5 && sp > 25 && !me.air) { R.driftT += dt; R.stat('drift', Math.floor(R.driftT * 10) / 10); } else R.driftT = 0;
    if (!me.air && me.y > 2.8 && !R.roofDone) { R.roofDone = true; R.stat('roof', 1); R.toast('НА КРЫШЕ! ВИД ОТСЮДА ШИКАРНЫЙ', '#ffd23f'); }
    RW.arches.forEach(function (a) { var inA = Math.abs(me.x - a.x) < a.w / 2 && Math.abs(me.z - a.z) < a.d / 2 && me.y < 4; if (inA && !a.inMe) R.stat('arch', 1); a.inMe = inA; });
  }
  // ящики
  for (var i = 0; i < R.crates.length; i++) {
    var c = R.crates[i];
    if (!c.alive) { c.resp -= dt; if (c.resp <= 0) c.alive = true; continue; }
    if (R.item && R.gun && (R.gun.res || 0) < 96 && Math.hypot(me.x - c.x, me.z - c.z) < 2.6 && Math.abs(me.y - c.y) < 2 && !R.frozen) { c.alive = false; c.resp = 20; R.gun.res = Math.min(144, R.gun.res + 48); if (R.gun.mag <= 0 && R.gun.rel <= 0) R.gun.rel = 0.6; Snd.coin(); R.toast('ЯЩИК: +48 ПАТРОНОВ', '#9be564'); continue; } // этап 5.5
    if (!R.item && Math.hypot(me.x - c.x, me.z - c.z) < 2.6 && Math.abs(me.y - c.y) < 2 && !R.frozen) {
      c.alive = false; c.resp = 20; R.item = pick(RITEMS[R.role]); Snd.power(); R.fx.emit('spark', c.x, c.y + 1, c.z, '#ffd23f', 24, 5, 0.6, 3);
      R.toast('ЯЩИК: ' + R.item.n + ' ' + R.item.i + (IS_TOUCH ? '' : ' (R)'), '#9be564');
      if (R.gun) { R.gun.res = Math.min(144, (R.gun.res || 0) + 48); if (R.gun.mag <= 0 && R.gun.rel <= 0) R.gun.rel = 0.6; R.toast('+48 патронов', '#9be564'); } // этап 5.5
    }
  }
  var M = new THREE.Matrix4(), Rm = new THREE.Matrix4(), Z = new THREE.Matrix4().makeScale(0, 0, 0);
  R.crates.forEach(function (c, i) { if (c.alive) { Rm.makeRotationY(t * 1.2 + i); M.makeTranslation(c.x, c.y + 0.9 + Math.sin(t * 2 + i) * 0.15, c.z).multiply(Rm); R.crM.setMatrixAt(i, M); } else R.crM.setMatrixAt(i, Z); });
  R.crM.instanceMatrix.needsUpdate = true;
  // вертолёт и трос
  var g = R.geg;
  var CH = R.city && R.city.heli.on ? R.city.heli : null; // этап 5.2: вертолёт розыска - летит сам, прожектор на Жиге, когда видит
  R.heli.visible = R.heliT > 0 || !!CH; R.heli.userData.spot.visible = R.heli.visible;
  if (CH) {
    R.heli.position.set(CH.x, CH.y, CH.z); R.heli.rotation.y = CH.a + Math.sin(t * 0.5) * 0.15; R.heli.userData.rot.rotation.y = t * 30;
    var sx = CH.seen ? me.x : CH.x + Math.sin(t * 0.9) * 12, sz = CH.seen ? me.z : CH.z + Math.cos(t * 0.8) * 12; R.heli.userData.spot.position.set(sx, rwGroundH(sx, sz, 0) + 0.12, sz);
    if (Snd.ok() && Math.floor(t * 11) !== Math.floor((t - dt) * 11)) Snd.tone('sine', 62, Snd.ctx.currentTime, 0.06, 0.08 * clamp(1 - Math.hypot(CH.x - me.x, CH.z - me.z) / 260, 0.1, 1), 400, Snd.sfx);
  } else if (R.heliT > 0) {
    R.heli.position.set(g.x + Math.sin(t * 0.7) * 6, g.y + 30, g.z + 10 + Math.cos(t * 0.6) * 4); R.heli.rotation.y = t * 0.3; R.heli.userData.rot.rotation.y = t * 30;
    R.heli.userData.spot.position.set(g.x, g.y + 0.1, g.z);
    if (Snd.ok() && Math.floor(t * 11) !== Math.floor((t - dt) * 11)) Snd.tone('sine', 62, Snd.ctx.currentTime, 0.06, 0.08, 400, Snd.sfx);
  }
  R.cable.visible = R.cableT > 0;
  if (R.cableT > 0) { var cp = R.cable.geometry.attributes.position.array, cop = R.copNear(g.x, g.z) || g; cp[0] = cop.x; cp[1] = cop.y + 1; cp[2] = cop.z; cp[3] = g.x; cp[4] = g.y + 1; cp[5] = g.z; R.cable.geometry.attributes.position.needsUpdate = true; }
  if (me.emp > 0) $('rEmp').classList.add('on'); else $('rEmp').classList.remove('on');
}

/* ---------- бандиты с пулемётами ---------- */
function raceShooters(R, dt) {
  var me = R.me, cars = R.list;
  R.sh.forEach(function (s) {
    var root = s.M.root, dMe = Math.hypot(me.x - s.x, me.z - s.z);
    root.visible = dMe < 130;
    s.M.flash.material.opacity = Math.max(0, s.M.flash.material.opacity - dt * 20);
    if (dMe > 130 || R.frozen) return;
    if (s.st === 'down') {
      s.fall -= dt;
      if (s.fly > 0) { s.fly -= dt; s.vy -= 20 * dt; root.position.x += s.vx * dt; root.position.z += s.vz * dt; root.position.y = Math.max(s.y + 0.3, root.position.y + s.vy * dt); if (R.crowd) pplNpcClip(s, 'airfall'); else root.rotation.x -= dt * 9; }
      else if (R.crowd) { root.position.y = s.y + 0.14; pplNpcClip(s, s.fall < 1.3 ? 'getup' : 'impact'); } else root.rotation.x = -Math.PI / 2;
      if (R.crowd) pplNpcAnim(s, dt, 0);
      if (s.fall <= 0) { s.st = 'idle'; root.rotation.x = 0; root.position.set(s.x, s.y + 0.14, s.z); s.cd = 2; }
      return;
    }
    // наезд
    for (var c = 0; c < cars.length; c++) {
      var car = cars[c], dd = Math.hypot(car.x - root.position.x, car.z - root.position.z), sp = Math.hypot(car.vx, car.vz);
      if (dd < 2 && Math.abs(car.y - s.y) < 1.6 && sp > 4) {
        s.st = 'down'; s.fall = 9; s.fly = 0.8; s.vy = 7; s.vx = car.vx * 0.5; s.vz = car.vz * 0.5; Snd.smash();
        R.fx.emit('spark', root.position.x, s.y + 1, root.position.z, '#ffd27a', 14, 5, 0.5, 3);
        if (car === me) { R.stat('knock', 1); R.addPts(1); R.toast(pick(['БАНДИТ ОТДЫХАЕТ!', 'СТРАЙК!', 'МИНУС ПУЛЕМЁТЧИК!']), '#9be564'); }
        return;
      }
    }
    // цель
    var best = null, bd = 64;
    cars.forEach(function (car) { if (car.wreck > 0 || car.sunk || (car.ghost > 0 && car !== me) || racePerk(car).bandit) return; var d = Math.hypot(car.x - s.x, car.z - s.z); if (d < bd && Math.abs(car.y - s.y) < 14) { bd = d; best = car; } });
    if (R.crowd) { pplNpcClip(s, s.burst > 0 ? 'shoot' : best && s.los ? 'aim' : 'look'); pplNpcAnim(s, dt, 0); }
    if (!best) { s.burst = 0; return; }
    s.losT -= dt; if (s.losT <= 0) { s.losT = 0.4; s.los = rwLOS(s.x, s.y + 1.5, s.z, best.x, best.y + 0.9, best.z); }
    if (!s.los) { s.burst = 0; return; }
    var want = Math.atan2(best.x - s.x, best.z - s.z), da = want - s.yaw; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2;
    s.yaw += da * Math.min(1, dt * 6); root.rotation.y = s.yaw;
    if (best === me && t0(s, R)) { s.said = R.t + 12; R.toast('🔫 БАНДИТ: ' + pick(BANDIT_LINES).toUpperCase(), '#ff5a5f'); }
    if (s.burst > 0) { s.bt -= dt; if (s.bt <= 0) { s.bt = 0.1; s.burst--; raceShoot(R, s, best); } }
    else { s.cd -= dt; if (s.cd <= 0 && Math.abs(da) < 0.4) { s.burst = 5 + Math.floor(Math.random() * 4); s.cd = 1.5 + Math.random() * 1.2; if (R.crowd) { s.clip = 'aim'; pplNpcClip(s, 'shoot'); } } }
  });
}
function t0(s, R) { return R.t > (s.said || 0); }
function raceShoot(R, s, tgt) {
  var root = s.M.root; root.updateMatrixWorld(true);
  var mp = s.M.muz.clone().applyMatrix4(root.matrixWorld), d = Math.hypot(tgt.x - mp.x, tgt.z - mp.z), lead = d / 58 * 0.8;
  var ax = tgt.x + tgt.vx * lead + rnd(-1.3, 1.3), ay = tgt.y + 0.6 + Math.random() * 0.7, az = tgt.z + tgt.vz * lead + rnd(-1.3, 1.3);
  var vx = ax - mp.x, vy = ay - mp.y, vz = az - mp.z, l = Math.hypot(vx, vy, vz) || 1;
  if (R.bul.length > 150) R.bul.shift();
  R.bul.push({ x: mp.x, y: mp.y, z: mp.z, vx: vx / l * 58, vy: vy / l * 58, vz: vz / l * 58, life: 1.5 });
  s.M.flash.material.opacity = 1; s.M.flash.scale.setScalar(1.2 + Math.random());
  if (Math.hypot(R.me.x - s.x, R.me.z - s.z) < 90) { var bry = s.yaw || 0; R.fx.gpu.casing(mp.x - Math.sin(bry) * 0.3, mp.y, mp.z - Math.cos(bry) * 0.3, -Math.cos(bry), Math.sin(bry)); }
  RA.shot(clamp(1 - Math.hypot(R.me.x - s.x, R.me.z - s.z) / 95, 0, 1));
}
function raceBullets(R, dt) {
  var pos = R.bulL.geometry.attributes.position.array, me = R.me, cars = R.list, n = 0;
  for (var i = R.bul.length - 1; i >= 0; i--) {
    var b = R.bul[i], ox = b.x, oy = b.y, oz = b.z, dead = false;
    b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.life -= dt;
    for (var c = 0; c < cars.length && !dead; c++) {
      var car = cars[c]; if (car.wreck > 0 || car.sunk) continue;
      var cx = car.x, cy = car.y + 0.8, cz = car.z, sx = b.x - ox, sy = b.y - oy, sz = b.z - oz, L2 = sx * sx + sy * sy + sz * sz || 1;
      var f = clamp(((cx - ox) * sx + (cy - oy) * sy + (cz - oz) * sz) / L2, 0, 1), qx = ox + sx * f - cx, qy = oy + sy * f - cy, qz = oz + sz * f - cz;
      if (qx * qx + qy * qy * 2 + qz * qz < 1.7 * 1.7) {
        dead = true; R.fx.emit('spark', cx + qx, cy + qy, cz + qz, '#ffe08a', 6, 4, 0.3, 1);
        if (car.local || car.bot) R.damage(car, 2.2, 'bullet');
        if (car === me) { RA.ping(); R.shake = Math.max(R.shake, 0.12); }
      }
    }
    if (!dead && (b.y < 0.05 || b.life <= 0 || rwInBuilding(b.x, b.z, b.y))) { dead = true; if (b.life > 0 && Math.hypot(b.x - me.x, b.z - me.z) < 120) R.fx.impact(ox, Math.max(0.15, oy), oz, '#a89f92'); }
    if (dead) { R.bul.splice(i, 1); continue; }
    if (n < 160) { var l = Math.hypot(b.vx, b.vy, b.vz) || 1; pos[n * 6] = b.x; pos[n * 6 + 1] = b.y; pos[n * 6 + 2] = b.z; pos[n * 6 + 3] = b.x - b.vx / l * 2.4; pos[n * 6 + 4] = b.y - b.vy / l * 2.4; pos[n * 6 + 5] = b.z - b.vz / l * 2.4; n++; }
  }
  for (var k = n; k < 160; k++) { pos[k * 6 + 1] = -50; pos[k * 6 + 4] = -50; }
  R.bulL.geometry.attributes.position.needsUpdate = true;
}

/* ---------- капсулы и энергетики ---------- */
function raceCollect(R, dt) {
  var me = R.me, t = R.t, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(1, 1, 1), P = new THREE.Vector3();
  var nc = 0, nk = 0, gp = R.cG.geometry.attributes.position.array, gc = R.cG.geometry.attributes.color.array, ng = 0;
  for (var i = R.coll.length - 1; i >= 0; i--) {
    var c = R.coll[i];
    if (!c.alive) { if (c.perm) { c.resp -= dt; if (c.resp <= 0) c.alive = true; } else { R.coll.splice(i, 1); } continue; }
    var dx = me.x - c.x, dz = me.z - c.z, d2 = dx * dx + dz * dz;
    if (d2 < 2.4 * 2.4 && Math.abs(me.y - c.y) < 2 && !R.frozen && me.wreck <= 0) {
      c.alive = false; c.resp = 25; R.addPts(1); R.stat('caps', 1); Snd.coin(); R.fx.emit('spark', c.x, c.y + 0.8, c.z, c.type === 'can' ? '#5c9dff' : '#ff6a8a', 8, 3, 0.4, 2);
      if (!c.perm) R.coll.splice(i, 1);
      continue;
    }
    if (d2 > 140 * 140) continue;
    var y = c.y + 0.7 + Math.sin(t * 3 + i) * 0.12;
    if (c.type === 'cap') {
      if (nc >= 220) continue; E.set(0.5, t * 2 + i, 1.2); Q.setFromEuler(E); P.set(c.x, y, c.z); M.compose(P, Q, S); R.cW.setMatrixAt(nc, M); R.cR.setMatrixAt(nc, M); nc++;
    } else {
      if (nk >= 220) continue; E.set(0, t * 2 + i, 0.25); Q.setFromEuler(E); P.set(c.x, y, c.z); M.compose(P, Q, S); R.cC.setMatrixAt(nk, M); P.set(c.x, y + 0.27, c.z); M.compose(P, Q, S); R.cT.setMatrixAt(nk, M); nk++;
    }
    if (ng < 220) { gp[ng * 3] = c.x; gp[ng * 3 + 1] = y; gp[ng * 3 + 2] = c.z; var col = c.type === 'can' ? [0.3, 0.5, 1] : [1, 0.35, 0.5]; gc[ng * 3] = col[0]; gc[ng * 3 + 1] = col[1]; gc[ng * 3 + 2] = col[2]; ng++; }
  }
  R.cW.count = R.cR.count = nc; R.cC.count = R.cT.count = nk;
  [R.cW, R.cR, R.cC, R.cT].forEach(function (m) { m.instanceMatrix.needsUpdate = true; });
  for (var k = ng; k < 220; k++) gp[k * 3 + 1] = -50;
  R.cG.geometry.attributes.position.needsUpdate = true; R.cG.geometry.attributes.color.needsUpdate = true;
}

/* ---------- Вася: след из капсул, кружок, пакетик, буст, трек, глюки ---------- */
function raceVasyaSpot(R) {
  var me = R.me, V = RW.gv, near = RW.vgrid ? rwVertsNear(me.x, me.z, 165) : null;
  for (var tries = 0; tries < 60; tries++) {
    var v = near ? V[near[Math.floor(Math.random() * near.length)]] : V[Math.floor(Math.random() * V.length)]; if (!v) return null;
    if (v.round || v.n.length !== 2 || v.k === 'pier') continue;
    var nb = V[v.n[0]], dx = nb.x - v.x, dz = nb.z - v.z, l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    var side = Math.random() < 0.5 ? -1 : 1, px = -dz * side, pz = dx * side, x = v.x + px * (v.w / 2 + 1.3), z = v.z + pz * (v.w / 2 + 1.3);
    var d = Math.hypot(x - me.x, z - me.z);
    if (d < 60 || d > 160 || rwInWater(x, z) || rwInBuilding(x, z, 0.5) || rwNearRound(x, z, 18) || rwJuncNear(v.x, v.z, 6)) continue;
    return { x: x, z: z, zx: v.x + px * 3.5, zz: v.z + pz * 3.5, face: Math.atan2(-px, -pz) };
  }
  return null;
}
function raceVasyaTrail(R, sp) {
  var me = R.me, fx = -Math.sin(me.a), fz = -Math.cos(me.a), t0 = [me.x + fx * 16, me.z + fz * 16];
  var path = R.bfs(R.nearNode(t0[0], t0[1]), R.nearNode(sp.zx, sp.zz)).map(R.nodePos);
  var pts = [t0].concat(path).concat([[sp.zx, sp.zz]]), acc = 6, items = 0;
  for (var i = 0; i < pts.length - 1 && items < 40; i++) {
    var a = pts[i], b = pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    while (acc < L && items < 40) { var f = acc / L, x = a[0] + (b[0] - a[0]) * f + rnd(-0.8, 0.8), z = a[1] + (b[1] - a[1]) * f + rnd(-0.8, 0.8); if (!rwInWater(x, z) && !rwInBuilding(x, z, 0.5)) { R.coll.push({ x: x, z: z, y: 0, type: items % 3 === 2 ? 'can' : 'cap', alive: true, trail: true }); items++; } acc += 7; }
    acc -= L;
  }
  for (var k = 0; k < 10; k++) { var an = Math.random() * 6.28, r = 1.2 + Math.random() * 2.2; R.coll.push({ x: sp.x + Math.cos(an) * r, z: sp.z + Math.sin(an) * r, y: 0.1, type: k % 2 ? 'can' : 'cap', alive: true, trail: true }); }
}
function raceVasya(R, dt) {
  var V = R.vasya, m = V.m, me = R.me, t;
  if (V.st === 'off' || !V.st) {
    V.next -= dt; if (V.next > 0 || R.frozen || R.ended) return;
    var sp = raceVasyaSpot(R); if (!sp) { V.next = 3; return; }
    V.st = 'on'; V.on = true; V.t = 0; V.gave = 0; V.x = sp.x; V.z = sp.z; V.zx = sp.zx; V.zz = sp.zz; V.face = sp.face; V.said = 0; V.called = 0; V.react = 0; V.dodge = 0; V.hold = 0;
    m.visible = true; m.position.set(sp.x, Math.max(0.14, rwBaseY(sp.x, sp.z) + 0.02), sp.z); m.rotation.set(0, sp.face, 0); m.refs.wbag.visible = false;
    if (V.h) { m.position.y = rwBaseY(sp.x, sp.z) + 0.01; m.rotation.set(0, sp.face + Math.PI, 0); V.h.play('dance', { fade: 0 }); V.flip = false; }
    R.vZone.position.set(sp.zx, rwBaseY(sp.zx, sp.zz) + 0.06, sp.zz); R.vZone.visible = true; R.vZoneTxt.position.set(sp.zx, 2.4, sp.zz); R.vZoneTxt.visible = true;
    raceVasyaTrail(R, sp);
    R.toast('💊 ВАСЯ ГДЕ-ТО РЯДОМ - ИДИ ПО СЛЕДУ ИЗ КАПСУЛ!', '#c77dff');
    return;
  }
  V.t += dt; t = V.t;
  var Rf = m.refs, dme = Math.hypot(me.x - V.x, me.z - V.z), dz = Math.hypot(me.x - V.zx, me.z - V.zz), ot = R.ot, dot = Math.hypot(ot.x - V.x, ot.z - V.z);
  R.vZone.material.opacity = 0.5 + Math.sin(R.t * 6) * 0.35; R.vZone.scale.setScalar(1 + Math.sin(R.t * 4) * 0.06);
  if (V.st === 'on') {
    if (!V.said && dme < 45) { V.said = 1; raceVasSay(R, pick(VASYA_LINES)); }
    else if (V.said && !V.called && dme < 24) { V.called = 1; setTimeout(function () { if (V.st === 'on') raceVasSay(R, pick(VASYA_CALL)); }, 2600); }
    if (V.said && !V.react && dot < 14 && t > 3) { V.react = 1; raceVasSay(R, ot.role === 'guard' ? pick(VASYA_COP) : pick(VASYA_GEG)); }
    if (V.dodge <= 0 && ((dme < 4 && Math.hypot(me.vx, me.vz) > 6) || (dot < 4 && Math.hypot(ot.vx, ot.vz) > 6))) { V.dodge = 0.001; raceVasSay(R, pick(VASYA_DODGE)); }
    if (V.h) raceVasyaHero(R, V, dt, 'on');
    var wob = Math.sin(t * 9);
    Rf.armL.rotation.set(Math.sin(t * 11) * 0.5, 0, -2.4 - Math.sin(t * 13) * 0.6); Rf.armR.rotation.set(Math.cos(t * 10) * 0.5, 0, 2.4 + Math.cos(t * 12) * 0.6);
    Rf.legL.rotation.x = Math.sin(t * 9) * 0.5; Rf.legR.rotation.x = -Math.sin(t * 9) * 0.5; Rf.head.rotation.z = Math.sin(t * 5) * 0.35; Rf.head.rotation.y = Math.sin(t * 3.3) * 0.5; Rf.upper.rotation.z = wob * 0.12;
    var y = 0.14 + Math.abs(Math.sin(t * 6)) * 0.25;
    if (V.h) { y = m.position.y; if (V.dodge > 0) { V.dodge += dt; if (V.dodge > 1.8) V.dodge = 0; } }
    else if (V.dodge > 0) { V.dodge += dt; var k = clamp((V.dodge - 0.001) / 0.8, 0, 1); y += Math.sin(k * Math.PI) * 2.5; m.rotation.x = -k * Math.PI * 2; if (k >= 1) { V.dodge = 0; m.rotation.x = 0; } }
    m.position.y = y;
    if (Math.random() < 0.02 && !R.frozen) R.coll.push({ x: V.x + rnd(-1.5, 1.5), z: V.z + rnd(-1.5, 1.5), y: 0.1, type: 'cap', alive: true, trail: true });
    // встал на кружок и почти стоит
    if (dz < 3.4 && Math.hypot(me.vx, me.vz) < 3.5 && me.y < 1 && me.wreck <= 0) { V.hold += dt; if (V.hold > 0.5) { V.st = 'give'; V.gt = 0; Snd.steal(); } } else V.hold = 0;
    if (t > 80 && dme > 40) raceVasyaLeave(R);
  } else if (V.st === 'give') {
    V.gt += dt; var gt = V.gt;
    var want = Math.atan2(me.x - V.x, me.z - V.z); m.rotation.set(0, want, 0); m.position.y = 0.14;
    if (V.h) { raceVasyaHero(R, V, dt, 'give', want); }
    else Rf.armL.rotation.set(0, 0, -0.2); Rf.legL.rotation.x = Rf.legR.rotation.x = 0; Rf.head.rotation.set(0, 0, 0);
    if (!V.h) Rf.armR.rotation.set(-clamp(gt / 0.5, 0, 1) * 1.5, 0, 0); Rf.wbag.visible = V.h ? gt < 1.15 : gt < 0.9;
    if (gt < 0.9) { var step = clamp(gt / 0.9, 0, 1) * 1.2; m.position.x = V.x + Math.sin(want) * step; m.position.z = V.z + Math.cos(want) * step; }
    if (gt >= 0.9 && gt < 1.4) {
      var f = (gt - 0.9) / 0.5, hp = new THREE.Vector3(); if (V.h) { V.h.root.updateMatrixWorld(true); V.h.bones.hand_r.getWorldPosition(hp); } else { Rf.armR.updateMatrixWorld(true); hp.set(0, -0.55, 0.08).applyMatrix4(Rf.armR.matrixWorld); }
      R.flyBag.visible = true; R.flyBag.position.set(hp.x + (me.x - hp.x) * f, hp.y + (me.y + 1.2 - hp.y) * f + Math.sin(f * Math.PI) * 1.4, hp.z + (me.z - hp.z) * f); R.flyBag.rotation.set(f * 8, f * 5, 0);
    }
    if (gt >= 1.4 && !V.gave) {
      V.gave = 1; R.flyBag.visible = false;
      var bad = Math.random() < 0.25;
      me.boost = 18; me.nitro = 1; R.stat('vasya', 1); R.addPts(2);
      R.fx.emit('spark', me.x, me.y + 1.5, me.z, '#ffffff', 40, 8, 0.8, 3);
      if (bad) { raceVasSay(R, pick(VASYA_BAD)); if (PREF.glitch !== false) { me.halu = 7; R.toast('БРАКОВАННЫЙ ПАКЕТИК! ГЛЮКИ', '#c77dff'); raceTrack.play(0.9); } else R.toast('бракованный пакетик - Вася извиняется', '#c77dff'); } // этап 5.5: короче, мягче, выключается
      else { raceVasSay(R, pick(VASYA_GIVE)); R.toast('🚀 БУСТ ОТ ВАСИ! 18 СЕКУНД', '#ffd23f'); raceTrack.play(1); }
      if (!R.solo) R.send();
    }
    if (gt > 2.2) raceVasyaLeave(R);
  } else if (V.st === 'leave') {
    V.lt += dt; var lt = V.lt;
    if (V.h) raceVasyaHero(R, V, dt, 'leave');
    else { Rf.armL.rotation.set(0, 0, -2.6 - Math.sin(lt * 14) * 0.4); Rf.armR.rotation.set(0, 0, 2.6 + Math.sin(lt * 14) * 0.4); }
    if (lt > 1.5) { var away = V.face + Math.PI; m.rotation.y = V.h ? away + Math.PI : away; m.position.x += Math.sin(away) * 2.5 * dt; m.position.z += Math.cos(away) * 2.5 * dt; if (!V.h) { Rf.legL.rotation.x = Math.sin(lt * 10) * 0.6; Rf.legR.rotation.x = -Math.sin(lt * 10) * 0.6; } }
    if (lt > 3.5) { m.visible = false; V.st = 'off'; V.on = false; V.next = 30 + Math.random() * 20; for (var i = R.coll.length - 1; i >= 0; i--) if (R.coll[i].trail && Math.hypot(R.coll[i].x - V.x, R.coll[i].z - V.z) < 6) R.coll.splice(i, 1); }
  }
}
function raceVasyaLeave(R) { var V = R.vasya; V.st = 'leave'; V.lt = 0; V.gave = 0; if (V.h) V.h.play('cheer', { fade: 0.2, speed: 1.2 }); R.vZone.visible = R.vZoneTxt.visible = false; V.m.refs.wbag.visible = false; R.flyBag.visible = false; }
function raceVasSay(R, line) {
  var b = $('vasBubble'); $('vasTxt').textContent = line; b.classList.remove('show'); void b.offsetWidth; b.classList.add('show');
  clearTimeout(R._vb); R._vb = setTimeout(function () { b.classList.remove('show'); }, 3800);
  rSay(line, 1.85, 1.2);
}

/* ---------- камеры скорости ---------- */
function raceCams(R, dt) {
  var g = R.geg, sim = g.local || g.bot;
  RW.cams.forEach(function (c, i) {
    if (c.cd > 0) c.cd -= dt; c.fl.material.opacity = Math.max(0, c.fl.material.opacity - dt * 3); c.fl.visible = c.fl.material.opacity > 0.01;
    if (!sim || c.cd > 0 || R.frozen || R.ended) return;
    if (Math.hypot(g.x - c.x, g.z - c.z) < 7.5 && Math.hypot(g.vx, g.vz) > 16.7 && g.y < 2) {
      c.cd = 10; c.fl.material.opacity = 1; if (Math.hypot(R.me.x - c.x, R.me.z - c.z) < 60) RA.click();
      if (g.local) { R.toast('КАМЕРА ЗАСЕКЛА', '#FF8A1F', 'b'); R.toast('полиция знает, где ты', '#ff8c42'); if (!R.solo) netSend({ t: 'rcam', i: i }); else R.botReveal = 6; if (R.city) cityOffense(R, 'camera'); }
      else { R.reveal = 6; R.stat('cams', 1); R.toast('📸 КАМЕРА ЗАСЕКЛА ЖИГУ!', '#9be564'); }
    }
  });
}
/* ---------- шлагбаумы в арках: падают за Гегичем ---------- */
function raceGates(R, dt) {
  var g = R.geg;
  R.gates.forEach(function (G) {
    var a = G.a, inA = Math.abs(g.x - a.x) < a.w / 2 + 0.5 && Math.abs(g.z - a.z) < a.d / 2 + 0.5 && g.y < 4;
    if (G.cd > 0) G.cd -= dt;
    if (inA && !G.inG && G.st === 0 && G.cd <= 0) { G.st = 1; G.t = 1.0; }
    G.inG = inA;
    if (G.st === 1) { G.t -= dt; if (G.t <= 0) { G.st = 2; G.t = 6; R.dyn.push(G.col); if (Math.hypot(R.me.x - a.gx, R.me.z - a.gz) < 60) { RA.click(); if (R.role === 'gegich') R.toast('ШЛАГБАУМ ЗАКРЫЛСЯ ЗА ТОБОЙ!', '#9be564'); else R.toast('ШЛАГБАУМ! ЖИГА УШЛА ДВОРАМИ', '#ff8c42'); } } }
    else if (G.st === 2) { G.t -= dt; if (G.t <= 0) { G.st = 0; G.cd = 10; var k = R.dyn.indexOf(G.col); if (k >= 0) R.dyn.splice(k, 1); } }
    var tgt = G.st === 2 ? 0 : 1.45; G.ang += (tgt - G.ang) * Math.min(1, dt * 6); G.arm.rotation.z = G.ang;
  });
}
/* ---------- глюки ---------- */
function raceHalu(R, dt) {
  var me = R.me, on = me.halu > 0;
  document.body.classList.toggle('halu', on);
  if (!on) { if (R.haluWas) { R.haluWas = false; $('rHalu').innerHTML = ''; R.scene.fog.color.set(LOOK.raceFog); if (raceTrack.playing) raceTrack.rate(1); } return; }
  R.haluWas = true;
  R.scene.fog.color.setHSL((R.t * 0.08) % 1, 0.35, 0.4); // этап 5.5: туман переливается медленнее и бледнее
  R.haluFx -= dt;
  if (R.haluFx <= 0) {
    R.haluFx = 0.9; var box = $('rHalu'), e = document.createElement('span');
    if (Math.random() < 0.22) { e.className = 'ht'; e.textContent = pick(HALU_TEXT); } else { e.textContent = pick(HALU_EMOJI); e.style.fontSize = (30 + Math.random() * 70) + 'px'; }
    e.style.left = (5 + Math.random() * 85) + '%'; e.style.top = (10 + Math.random() * 70) + '%'; e.style.animationDuration = (2.5 + Math.random() * 2) + 's';
    box.appendChild(e); setTimeout(function () { if (e.parentNode) e.parentNode.removeChild(e); }, 4500);
    while (box.children.length > 6) box.removeChild(box.firstChild);
  }
}

/* ---------- сеть ---------- */
function raceExtrasNet(R, m) {
  var me = R.me;
  if (m.t === 'rcam') { if (R.role !== 'guard') return; R.reveal = 6; R.stat('cams', 1); var c = RW.cams[m.i]; if (c) c.fl.material.opacity = 1; R.toast('📸 КАМЕРА ЗАСЕКЛА ЖИГУ!', '#9be564'); RA.radio(1); return; }
  if (m.t === 'remp') { me.emp = 6; R.toast('ЭМИ!', '#2453FF', 'b'); R.toast('нитро, способности и предметы отключены', '#5cc8ff'); RA.radio(1); return; }
  if (m.t === 'rdec') { if (R.role !== 'guard') return; R.decoyT = 10; var a = Math.random() * 6.28; R.decoy = { x: (R.geg || me).x + Math.cos(a) * 70, z: (R.geg || me).z + Math.sin(a) * 70, vx: Math.cos(a + 1) * 22, vz: Math.sin(a + 1) * 22 }; return; }
  if (m.t === 'rharp') { me.flat = 2.5; me.vx *= 0.45; me.vz *= 0.45; R.damage(me, 6, 'harpoon'); R.cableT = 0.8; R.toast('ГАРПУН! ЗАЦЕПИЛИ', '#D9261C', 'b'); Snd.hit(); return; }
  if (m.t === 'rheli') { R.heliT = 12; if (R.role === 'gegich') { me.heliSlow = 12; R.toast('ВЫЗВАЛИ ВЕРТОЛЁТ', '#D9261C', 'b'); R.toast('машина едет медленнее', '#ff5a5f'); } else { R.reveal = 12; R.toast('🚁 НАПАРНИК ВЫЗВАЛ ВЕРТОЛЁТ!', '#7bdff2'); } return; }
}

/* ---------- интерфейс ---------- */
function raceHudSlow(R) {
  var vb = $('vasBubble'), V = R.vasya;
  if (V.on && vb.classList.contains('show')) {
    var v = new THREE.Vector3(V.m.position.x, V.m.position.y + 3.4, V.m.position.z).project(R.cam);
    if (v.z < 1 && Math.abs(v.x) < 0.85 && v.y < 0.75 && v.y > -0.6) { vb.style.left = ((v.x + 1) / 2 * window.innerWidth) + 'px'; vb.style.top = ((1 - v.y) / 2 * window.innerHeight) + 'px'; vb.classList.remove('free'); } else vb.classList.add('free');
  } else if (!V.on) vb.classList.add('free');
}
function raceMinimap(R) {
  var cv = $('rMap'), x = cv.getContext('2d'), S = cv.width, me = R.me, t = R.t, VW = 240, s = S / VW, k = RW.mmK, cx = me.x, cz = me.z;
  function X(v) { return (v - cx) * s + S / 2; } function Y(v) { return (v - cz) * s + S / 2; }
  x.fillStyle = '#2f6ea0'; x.fillRect(0, 0, S, S);
  x.drawImage(RW.mm, (cx - VW / 2 - RW.mmX0) * k, (cz - VW / 2 - RW.mmZ0) * k, VW * k, VW * k, 0, 0, S, S);
  function edge(px, pz, col, r) {
    var ex = X(px), ey = Y(pz), m = 10;
    if (ex >= m && ex <= S - m && ey >= m && ey <= S - m) { x.fillStyle = col; x.beginPath(); x.arc(ex, ey, r, 0, 7); x.fill(); return; }
    var ang = Math.atan2(ey - S / 2, ex - S / 2), q = Math.min((S / 2 - m) / Math.abs(Math.cos(ang) || 1e-6), (S / 2 - m) / Math.abs(Math.sin(ang) || 1e-6));
    x.save(); x.translate(S / 2 + Math.cos(ang) * q, S / 2 + Math.sin(ang) * q); x.rotate(ang); x.fillStyle = col; x.strokeStyle = '#111'; x.lineWidth = 2; x.beginPath(); x.moveTo(9, 0); x.lineTo(-6, -7); x.lineTo(-6, 7); x.closePath(); x.fill(); x.stroke(); x.restore();
  }
  x.fillStyle = '#ff6a3d'; for (var n = 0; n < RW.nitroSpots.length; n++) if (R.nitro[n] <= 0) x.fillRect(X(RW.nitroSpots[n][0]) - 2, Y(RW.nitroSpots[n][1]) - 2, 4, 4);
  x.fillStyle = '#9be564'; x.font = 'bold 11px Inter, sans-serif'; R.crates.forEach(function (c) { if (c.alive) x.fillText('?', X(c.x) - 3, Y(c.z) + 4); });
  x.fillStyle = '#ffffff'; RW.cams.forEach(function (c) { x.fillRect(X(c.x) - 1.5, Y(c.z) - 1.5, 3, 3); });
  R.haz.forEach(function (h) { if (h.k === 'block') { x.fillStyle = '#ff2030'; x.fillRect(X(h.x) - 4, Y(h.z) - 4, 8, 8); } });
  x.fillStyle = '#ff6a8a'; R.coll.forEach(function (c) { if (c.trail && c.alive && Math.hypot(c.x - me.x, c.z - me.z) < 90) x.fillRect(X(c.x) - 1.5, Y(c.z) - 1.5, 3, 3); });
  var V = R.vasya; if (V.on && Math.hypot(V.x - me.x, V.z - me.z) < 90) { x.fillStyle = '#c77dff'; x.beginPath(); x.arc(X(V.x), Y(V.z), 5, 0, 7); x.fill(); }
  x.fillStyle = '#ff4060'; R.sh.forEach(function (sh) { if (sh.st !== 'down' && Math.hypot(sh.x - me.x, sh.z - me.z) < 90) x.fillRect(X(sh.x) - 2, Y(sh.z) - 2, 4, 4); });
  var CHd = R.city ? cityHud(R) : null; // этап 5.2: зона поиска и вертолёт
  if (CHd && CHd.zone) { x.save(); x.strokeStyle = 'rgba(255,70,60,0.9)'; x.fillStyle = 'rgba(255,70,60,0.13)'; x.lineWidth = 2; x.setLineDash([6, 4]); x.beginPath(); x.arc(X(CHd.zone.x), Y(CHd.zone.z), Math.max(8, CHd.zone.r * s), 0, 7); x.fill(); x.stroke(); x.restore(); }
  if (CHd && CHd.heli) { var hx = X(CHd.heli.x), hy = Y(CHd.heli.z); if (hx > 4 && hx < S - 4 && hy > 4 && hy < S - 4) { x.strokeStyle = '#7bdff2'; x.lineWidth = 2; x.beginPath(); x.moveTo(hx - 6, hy - 6); x.lineTo(hx + 6, hy + 6); x.moveTo(hx + 6, hy - 6); x.lineTo(hx - 6, hy + 6); x.stroke(); } }
  if (RW.spanOn) (RW.spans || []).forEach(function (sp) { if (sp.st === 'closed') return; x.save(); x.strokeStyle = sp.st === 'warn' ? '#ffd23f' : '#ff2030'; x.lineWidth = 5; x.beginPath(); x.moveTo(X(sp.x - sp.nx * 14), Y(sp.z - sp.nz * 14)); x.lineTo(X(sp.x + sp.nx * 14), Y(sp.z + sp.nz * 14)); x.stroke(); x.restore(); }); // этап 5.4: разводят
  (R.extra || []).forEach(function (e) { var sx = R.spotOf(e.ptr); edge(sx[0], sx[1], '#ff8c42', 5 + Math.sin(t * 6 + 1) * 1.5); }); // этап 5.3: доп. заказы
  var STh = R.stz && R.stz.hint; // этап 7.4: подсказка, где заначка
  if (STh) { x.save(); x.strokeStyle = 'rgba(255,225,74,0.95)'; x.fillStyle = 'rgba(255,225,74,0.12)'; x.lineWidth = 2; x.setLineDash([5, 4]); x.beginPath(); x.arc(X(STh.x), Y(STh.z), Math.max(7, STh.r * s), 0, 7); x.fill(); x.stroke(); x.restore(); if (Math.hypot(STh.x - cx, STh.z - cz) > VW / 2 - 12) edge(STh.x, STh.z, '#ffe14a', 5); } // круг за краем - стрелка
  var BQs = R.bq; // этап 7.5: бабушка с корюшкой (зовёт) и Валя (ждёт корюшку) - пунктир маршрута
  if (BQs && BQs.ph === 'offer' && BQs.g) edge(BQs.g.x, BQs.g.z, '#4fd2ff', 6 + Math.sin(t * 7) * 2);
  if (BQs && BQs.ph === 'carry' && BQs.s) {
    var BP = BQs.path; if (BP && BP.length > 3) { x.save(); x.strokeStyle = 'rgba(79,210,255,0.9)'; x.lineWidth = 3; x.setLineDash([7, 5]); x.lineJoin = 'round'; x.beginPath(); x.moveTo(X(BP[0]), Y(BP[1])); for (var bi = 2; bi < BP.length; bi += 2) x.lineTo(X(BP[bi]), Y(BP[bi + 1])); x.stroke(); x.restore(); }
    edge(BQs.s.x, BQs.s.z, '#4fd2ff', 6 + Math.sin(t * 7) * 2);
  }
  var SRp = srOn(R) ? R.sr.path : null; // этап 7.2: маршрут уличной гонки
  if (SRp && SRp.length > 3) { x.save(); x.strokeStyle = 'rgba(216,255,58,0.9)'; x.lineWidth = 3; x.lineJoin = 'round'; x.beginPath(); x.moveTo(X(SRp[0]), Y(SRp[1])); for (var pi = 2; pi < SRp.length; pi += 2) x.lineTo(X(SRp[pi]), Y(SRp[pi + 1])); x.stroke(); x.restore(); }
  if (!R.sbx) { var s0 = R.pkSpot(); edge(s0[0], s0[1], SRp ? '#d8ff3a' : '#ffd23f', 6 + Math.sin(t * 6) * 2); }
  else { // этап 8: песочница - враги точками (полиция синяя, бандиты красные; в бою мигают), боты-игроки, своя тачка
    (R.foes || []).forEach(function (f) { if (f.st === 'dead' || Math.hypot(f.x - me.x, f.z - me.z) > 110) return; x.fillStyle = f.T.law ? (f.hostile && Math.floor(t * 5) % 2 ? '#ffffff' : '#3b6bff') : (f.hostile ? '#ff3b3b' : '#b8616a'); x.beginPath(); x.arc(X(f.x), Y(f.z), f.hostile ? 3.5 : 2.5, 0, 7); x.fill(); });
    (R.sbBots || []).forEach(function (b) { if (b.dead) return; x.fillStyle = '#7bdff2'; x.beginPath(); x.arc(X(b.x), Y(b.z), 3.5, 0, 7); x.fill(); });
    (R.parked || []).forEach(function (P) { if (P.own) edge(P.x, P.z, '#ffd23f', 5); });
    milMinimap(R, x, X, Y); // 10.3
  }
  function car(c, col, isMe, a) {
    var ex = X(c.x), ey = Y(c.z);
    if (ex < 6 || ex > S - 6 || ey < 6 || ey > S - 6) { edge(c.x, c.z, col, 5); return; }
    x.save(); x.translate(ex, ey); x.rotate(-(a === undefined ? c.a : a)); x.fillStyle = col; x.strokeStyle = isMe ? '#ffffff' : '#111'; x.lineWidth = 2; x.beginPath(); x.moveTo(0, -9); x.lineTo(6, 7); x.lineTo(-6, 7); x.closePath(); x.fill(); x.stroke(); x.restore();
  }
  var g = R.geg, flash = Math.floor(t * 5) % 2 ? '#3b6bff' : '#ffffff';
  R.cops.forEach(function (c) { if (c !== me && R.role === 'gegich' && Math.hypot(c.x - me.x, c.z - me.z) > 150) return; car(c, c === me ? '#7bdff2' : (c.calm ? '#9aa0aa' : flash), c === me); });
  var SRc = R.sr && R.sr.car && !R.sr.car.gone && R.sr.ph !== 'done' ? R.sr.car : null; if (SRc) car(SRc, '#d8ff3a', false); // этап 7.2: уличный гонщик
  if (R.coop) { // этап 7.20: полиция друзей и сами друзья (в погоне - мигают)
    (R.phan || []).forEach(function (ph) { car(ph, ph.fl & 1 ? '#9aa0aa' : flash, false); });
    R.list.forEach(function (c) { if (c.remote && !c.off) car(c, c.cst === 1 && Math.floor(t * 4) % 2 ? '#ff5a4a' : '#ffd23f', false, c.foot ? 0 : undefined); });
  }
  if (!g) return;
  if (R.role === 'gegich') car(g, '#ff4d4d', true);
  else {
    if (raceGegVisible(R)) car(g, '#ff4d4d', false);
    else if (R.decoyT > 0) car(R.decoy, '#ff4d4d', false, 0);
    else if (R.lastSeen) { x.fillStyle = 'rgba(255,77,77,0.6)'; x.font = 'bold 14px Inter, sans-serif'; x.fillText('?', X(R.lastSeen.x) - 4, Y(R.lastSeen.z) + 5); }
    if (R.reveal > 0 || R.heliT > 0) { x.strokeStyle = '#ff4d4d'; x.lineWidth = 2; x.beginPath(); x.arc(X(g.x), Y(g.z), 10 + Math.sin(t * 8) * 3, 0, 7); x.stroke(); }
  }
}
/* =====================================================================
   v4: пешком и вид от первого лица, оружие, угон машин, прохожие с фразами,
   ядерка, автомойки, грузовые дропы, дискотека, радар, джойстик, коробка передач
   ===================================================================== */
var VSPEC = VEH; // этап 3: машины трафика и угона - src/vehicles/specs.js (тип по номеру: vehType, цвет: vehCol)
// коробка передач - gearAcc в src/vehicles/drive.js (этап 3.3)
var NPC_LINES = ['Гегич, верни долг!', 'Опять эти гонки...', 'Это что, Жига летит?!', 'Пышки сегодня свежие!', 'Ты куда без поворотника?!', 'Шаверма лучше пышек!', 'Полиция, он туда поехал!', 'Вася опять что-то раздаёт', 'Я блогер, сними меня!', 'Тише едешь - дальше будешь', 'А ну стой, я свидетель!', 'Мне на работу, а тут погоня', 'Кто разбил фонарь?!', 'Это ваш Гегич? Он должен мне 300 рублей', 'Слышал, на заправке моют бесплатно', 'Говорят, в парке дискотека', 'Не дави газон!', 'Купите семечки!', 'У меня кот в машине остался', 'Сегодня точно что-то бахнет', 'Красивая жига, продашь?', 'Опять менты всех гоняют', 'Я в кино снимаюсь, не мешай'];
var NPC_SCREAM = ['АААА!', 'МАМОЧКИ!', 'УБИВАЮТ!', 'Я ВСЁ СНЯЛ НА ТЕЛЕФОН!', 'ПОЛИЦИЯ!!!', 'ОСТОРОЖНО!', 'МОЯ НОГА!', 'ТЫ ЧЁ, СЛЕПОЙ?!'];
var NPC_DRIVER = ['ЭЙ! МОЯ ЛАДА!', 'ВЕРНИ ТАЧКУ!', 'Я ЕЁ В КРЕДИТ БРАЛ!', 'ЛАДНО, ЗАБИРАЙ...', 'ГДЕ МОЯ ШАВЕРМА?!'];
var NPC_N = 34;

/* ---------- модели ---------- */
function buildCivCar(n) { var M = makeCarModel(vehType(n), { paint: vehCol(n), police: false, packet: false }); M.civ = n; return M; }
function raceCivModel(R, n) {
  var L = R.civPool[n] = R.civPool[n] || []; for (var i = 0; i < L.length; i++) if (!L[i].used) { L[i].used = true; R.resetModel(L[i]); L[i].root.visible = true; return L[i]; }
  var M = buildCivCar(n); M.used = true; R.scene.add(M.root); L.push(M); return M;
}
function raceFreeModel(M) { if (M && M.civ !== undefined) { M.used = false; M.root.visible = false; } }
function buildRacer(role) {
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
function raceSpbTick(R, dt) {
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
function raceDoor(R) {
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
function race3RemoteModel(R, o, vm) {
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
function raceFootHurt(R, p, amt, why) {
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
function raceFire(R, dt) {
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
function raceTracer(R, ax, ay, az, bx, by, bz) {
  var T = R.trc.shift(); R.trc.push(T); var p = T.l.geometry.attributes.position.array; p[0] = ax; p[1] = ay; p[2] = az; p[3] = bx; p[4] = by; p[5] = bz; T.l.geometry.attributes.position.needsUpdate = true; T.l.material.opacity = 0.95; T.l.visible = true; T.t = 0.09;
}

/* ---------- прохожие ---------- */
/* 9.6: прохожие ходят по тротуарам и переходят улицу по «зебре» (со светофором - на зелёный, без него - когда машин рядом нет).
   n.off - отступ тротуара от оси улицы (по ширине ребра, не на проезжей части), n.lead - угол квартала не доходя до перекрёстка,
   n.cw: 0 - идёт, 3 - идёт к «зебре», 1 - ждёт, 2 - переходит (n.X - «зебра», n.ax/az, n.bx/bz - концы, n.nu - улица после перехода). */
function pedOff(v, u, side) {
  if (!RW.spb) return Math.min(v.w, u.w) / 2 + 2.3;
  var w = rwEdgeW(v.i, u.i), off = w / 2 + 1.5, dx = u.x - v.x, dz = u.z - v.z, l = Math.hypot(dx, dz) || 1, px = -dz / l * side, pz = dx / l * side, mx = (v.x + u.x) / 2, mz = (v.z + u.z) / 2;
  while (off < w / 2 + 3.5 && spbOnRoad(RW, mx + px * off, mz + pz * off)) off += 0.5;
  if (spbOnRoad(RW, mx + px * off, mz + pz * off)) return -1; // тротуара с этой стороны нет (площадь, проезд)
  if (rwInBuilding(mx + px * off, mz + pz * off, 0.4) && off > w / 2 + 1) off = Math.max(w / 2 + 0.9, off - 0.8);
  return off;
}
/* сошёл на проезжую часть (улица шире, чем в OSM, или кривая) - отходит к ближнему краю тротуара поперёк улицы */
function pedKeepWalk(n, px, pz, dt) {
  for (var k = 1; k <= 8; k++) { var e = k * 0.5;
    if (!spbOnRoad(RW, n.x + px * e, n.z + pz * e) && !rwInBuilding(n.x + px * e, n.z + pz * e, 0.4)) { var st = Math.min(e, 2.5 * dt + 0.05); n.x += px * st; n.z += pz * st; n.off = Math.min(n.off + st, 30); return; }
    if (!spbOnRoad(RW, n.x - px * e, n.z - pz * e) && !rwInBuilding(n.x - px * e, n.z - pz * e, 0.4) && e < 2) { var st2 = Math.min(e, 2.5 * dt + 0.05); n.x -= px * st2; n.z -= pz * st2; n.off -= st2; return; } }
}
var PEDS = { turn: 0, cross: 0, nox: 0 };
function pedLead(u, v) { if (!RW.spb || u.n.length < 3) return 0; var m = 0; u.n.forEach(function (q) { if (RW.gv[q] !== v) m = Math.max(m, rwEdgeW(u.i, q)); }); return m / 2 + 1.8; }
function pedXwalk(u, ax, az) { // «зебра» на ребре от узла u в сторону (ax, az)
  var G = xgN(), b = null, bd = 30; if (!G) return null; var gx = Math.floor(u.x / 32), gz = Math.floor(u.z / 32);
  for (var i = gx - 1; i <= gx + 1; i++) for (var j = gz - 1; j <= gz + 1; j++) { var L = G.get(rwGK(i, j)); if (L) for (var q = 0; q < L.length; q++) { var X = L[q];
    if (Math.abs(X.dx * ax + X.dz * az) < 0.85) continue; var ox = X.x - u.x, oz = X.z - u.z, al = ox * ax + oz * az, lt = Math.abs(-ox * az + oz * ax);
    if (al > 0 && al < bd && lt < 7) { bd = al; b = X; } } }
  return b;
}
function pedTurn(R, n) {
  var V = RW.gv, v = n.v, u = n.u, dx = u.x - v.x, dz = u.z - v.z, l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
  var px = -dz * n.side, pz = dx * n.side, sideA = null, sv = 0.5, str = null, stv = 0.6, any = [];
  u.n.forEach(function (q) { var N = V[q]; if (N === v || N.k === 'pier') return; var ex = N.x - u.x, ez = N.z - u.z, el = Math.hypot(ex, ez) || 1; ex /= el; ez /= el;
    any.push(N); var a = ex * px + ez * pz, b = ex * dx + ez * dz; if (a > sv) { sv = a; sideA = N; } if (b > stv) { stv = b; str = N; } });
  function go(N, sd) { var o = pedOff(u, N, sd); if (o < 0 && N !== v) { N = v; sd = -n.side; o = pedOff(u, N, sd); } n.v = u; n.u = N; n.side = sd; n.off = Math.abs(o); n.lead = pedLead(N, u); n.cw = 0; }
  if (!any.length || Math.random() < 0.06) { go(v, -n.side); return; } // тупик или передумал - назад по своему тротуару
  if (!sideA) { go(str || any[Math.floor(Math.random() * any.length)], n.side); return; } // с моей стороны улицы нет - переходить нечего
  PEDS.turn++;
  if (str && Math.random() < 0.55) { // прямо - через поперечную улицу с моей стороны, по «зебре»
    var X = pedXwalk(u, (sideA.x - u.x) / (Math.hypot(sideA.x - u.x, sideA.z - u.z) || 1), (sideA.z - u.z) / (Math.hypot(sideA.x - u.x, sideA.z - u.z) || 1));
    if (X) { var qx = -X.dz, qz = X.dx, e = X.w / 2 + 0.9, sg = ((n.x - X.x) * qx + (n.z - X.z) * qz) > 0 ? 1 : -1;
      n.X = X; n.ax = X.x + qx * e * sg; n.az = X.z + qz * e * sg; n.bx = X.x - qx * e * sg; n.bz = X.z - qz * e * sg; n.nu = str; n.cw = 3; PEDS.cross++; return; }
    PEDS.nox++;
  }
  go(sideA, n.side); // поворот за угол - без перехода
}
function pedCross(R, n, dt) {
  var X = n.X, tx, tz, sp = n.spd;
  if (n.cw === 3) { tx = n.ax; tz = n.az; }
  else if (n.cw === 2) { tx = n.bx; tz = n.bz; sp = Math.max(1.5, n.spd); }
  else { // ждёт: светофор - зелёный людям (красный машинам) и успеет перейти; без светофора - рядом нет машин
    n.yaw = Math.atan2(-(n.bx - n.x), -(n.bz - n.z)); var ph = tlPhase(), need = (X.w + 1.8) / 1.5, okGo;
    if (X.tl) okGo = ph >= 18.5 && ph < 32 - need * 0.6;
    else { okGo = true; for (var i = 0; i < R.traffic.length && okGo; i++) { var T = R.traffic[i]; if (!T.stolen && T.wreck <= 0 && Math.hypot(T.x - X.x, T.z - X.z) < 20 && Math.hypot(T.vx, T.vz) > 2) okGo = false; }
      for (var j = 0; j < R.list.length && okGo; j++) { var c = R.list[j]; if (!c.foot && Math.hypot(c.x - X.x, c.z - X.z) < 22 && Math.hypot(c.vx, c.vz) > 3) okGo = false; } }
    if (okGo) { n.cw = 2; X.busy = Math.max(X.busy || 0, tlNow() + need + 1.5); }
    n.y = rwGroundH(n.x, n.z, n.y); return 0;
  }
  var wx = tx - n.x, wz = tz - n.z, wl = Math.hypot(wx, wz);
  if (wl < 0.5) { if (n.cw === 3) n.cw = 1; else { n.v = n.u; n.u = n.nu; n.off = Math.abs(pedOff(n.v, n.u, n.side)); n.lead = pedLead(n.u, n.v); n.cw = 0; n.X = null; } return 0; }
  var st = Math.min(wl, sp * dt); n.x += wx / wl * st; n.z += wz / wl * st; n.yaw = Math.atan2(-wx, -wz);
  if (n.cw === 2) X.busy = Math.max(X.busy || 0, tlNow() + 1);
  n.y = rwGroundH(n.x, n.z, n.y); return sp;
}
function raceNpcPlace(R, n, near, ctr) {
  var V = RW.gv, me = ctr || R.me, near = RW.vgrid ? rwVertsNear(me.x, me.z, 170) : null;
  for (var tr = 0; tr < 25; tr++) {
    var v = near ? V[near[Math.floor(Math.random() * near.length)]] : V[Math.floor(Math.random() * V.length)]; if (!v || v.round || v.k === 'pier') continue;
    var d = Math.hypot(v.x - me.x, v.z - me.z); if (near ? (d > 140 || d < 25) : d > 170) continue;
    var u = V[v.n[Math.floor(Math.random() * v.n.length)]], side = Math.random() < 0.5 ? -1 : 1, dx = u.x - v.x, dz = u.z - v.z, l = Math.hypot(dx, dz) || 1, off = pedOff(v, u, side), f = Math.random(); if (off < 0) continue;
    var x = v.x + dx * f - dz / l * off * side, z = v.z + dz * f + dx / l * off * side;
    if (rwInWater(x, z) || rwInBuilding(x, z, 0.5) || (RW.spb && spbOnRoad(RW, x, z))) continue; // 9.6: только на тротуаре
    n.st = 'walk'; n.x = x; n.z = z; n.y = rwGroundH(x, z, 0); n.v = v; n.u = u; n.side = side; n.off = off; n.lead = pedLead(u, v); n.cw = 0; n.fall = 0; n.spd = 1.1 + Math.random() * 0.6; return true;
  }
  n.st = 'off'; return false;
}
function raceNpcSpawn(R, x, z, st, line) {
  var n = R.npcs.filter(function (q) { return q.st === 'off'; })[0] || R.npcs[Math.floor(Math.random() * R.npcs.length)];
  n.x = x; n.z = z; n.y = 0; n.fall = 0; n.st = 'flee'; n.t = 2.5; var a = Math.random() * 6.28; n.vx = Math.cos(a) * 5; n.vz = Math.sin(a) * 5; n.v = null;
  if (line) raceNpcSay(R, n, line, true);
}
function raceNpcSay(R, n, text, loud) {
  if (R.sayT > 0 && !loud) return; R.sayT = 3; R.sayN = n;
  var c = document.createElement('canvas'); c.width = 512; c.height = 128; var x = c.getContext('2d');
  x.font = 'bold 30px Inter, Arial'; var w = Math.min(500, x.measureText(text).width + 40);
  x.fillStyle = loud ? 'rgba(255,90,95,0.95)' : 'rgba(255,255,255,0.95)'; x.beginPath(); if (x.roundRect) x.roundRect(256 - w / 2, 14, w, 74, 22); else x.rect(256 - w / 2, 14, w, 74); x.fill();
  x.beginPath(); x.moveTo(240, 86); x.lineTo(256, 112); x.lineTo(272, 86); x.fill();
  x.fillStyle = loud ? '#fff' : '#1d1f26'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 256, 52, 480);
  if (R.say.material.map) R.say.material.map.dispose(); R.say.material.map = new THREE.CanvasTexture(c); R.say.material.needsUpdate = true; R.say.visible = true;
  if (Math.hypot(n.x - R.me.x, n.z - R.me.z) < 40 && Math.random() < 0.55) rSay(text, 0.8 + Math.random() * 0.8, 1.1);
}
function raceNpcHit(R, n, vx, vz, shot, remote) {
  if (R.city && !remote) cityOffense(R, 'ped');
  if (!remote && shareGuest(R)) { var ni = R.npcs.indexOf(n); n.lockT = 1.2; if (ni >= 0) netSend({ t: 'rnh', i: ni, vx: Math.round(vx * 10) / 10, vz: Math.round(vz * 10) / 10, s: shot ? 1 : 0 }); } // 9.9: хост уронит его у всех
  n.st = 'fly'; n.vx = vx; n.vz = vz; n.vy = shot ? 3 : 6.5; n.spin = 0; n.t = 6; Snd.hit();
  R.fx.emit('spark', n.x, 1, n.z, '#ffd27a', 8, 4, 0.4, 2);
  if (Math.random() < 0.6) raceNpcSay(R, n, pick(NPC_SCREAM), true);
}
var TR_OPTS = []; // 11: варианты поворота машины потока (trafRoute)
var RNP = null; // 11: рабочие матрицы прохожих и списки - без new в каждом кадре
function raceNpcs(R, dt) {
  if (!RNP) RNP = { M: new THREE.Matrix4(), Q: new THREE.Quaternion(), E: new THREE.Euler(0, 0, 0, 'YXZ'), P: new THREE.Vector3(), S: new THREE.Vector3(1, 1, 1), L: new THREE.Matrix4(), Z: new THREE.Matrix4().makeScale(0, 0, 0), mv: [], dn: [] };
  var me = R.me, M = RNP.M, Q = RNP.Q, E = RNP.E, P = RNP.P, S = RNP.S, L = RNP.L, Z = RNP.Z;
  if (R.sayT > 0) { R.sayT -= dt; if (R.sayN) R.say.position.set(R.sayN.x, R.sayN.y + 2.7, R.sayN.z); if (R.sayT <= 0) R.say.visible = false; }
  if (shareGuest(R)) { shareGuestPeds(R, dt); return; } // 9.9: онлайн прохожих ведёт хост
  var shH = shareHost(R), shP = shH ? sharePlayers(R) : null;
  var movers = RNP.mv, dancers = RNP.dn, mi; movers.length = 0; dancers.length = 0;
  for (mi = 0; mi < R.list.length; mi++) { var mc = R.list[mi]; if (!mc.foot && mc.wreck <= 0) movers.push(mc); if (R.sbx && mc.foot && mc.dance && !mc.wasted) dancers.push(mc); } // 10.1: на танцора смотрят
  for (mi = 0; mi < R.traffic.length; mi++) { var mt = R.traffic[mi]; if (!mt.stolen && mt.wreck <= 0) movers.push(mt); }
  R.npcs.forEach(function (n, i) {
    var own = shP ? shP[i % shP.length] : me; // 9.9: онлайн у каждого прохожего свой игрок - люди поровну около всех
    if (n.st === 'off' || Math.hypot(n.x - own.x, n.z - own.z) > 200) raceNpcPlace(R, n, n.st !== 'off' || R.t > 1, own);
    if (n.st === 'off') { if (!R.crowd) { R.npcT.setMatrixAt(i, Z); R.npcH.setMatrixAt(i, Z); R.npcL.setMatrixAt(i * 2, Z); R.npcL.setMatrixAt(i * 2 + 1, Z); } return; }
    n.sayCd -= dt; var spd = 0;
    if (n.st === 'fly') {
      n.vy -= 20 * dt; n.x += n.vx * dt; n.z += n.vz * dt; n.y += n.vy * dt; n.fall = Math.min(1.5, n.fall + dt * 5);
      var gh = rwGroundH(n.x, n.z, n.y); if (n.y <= gh) { n.y = gh; n.vx *= 0.5; n.vz *= 0.5; if (Math.abs(n.vy) < 2) { n.st = 'down'; n.t = 5; pplNpcClip(n, 'impact'); } n.vy = -n.vy * 0.3; }
      if (rwInWater(n.x, n.z) && n.y < -0.5) { n.st = 'off'; }
    } else if (n.st === 'down') { n.t -= dt; n.fall = 1.5; if (n.t <= 0) { n.fall = 0; if (R.crowd) { n.st = 'up'; n.t = 1.3; pplNpcClip(n, 'getup'); } else { n.st = 'walk'; if (!n.v) raceNpcPlace(R, n, true); } } }
    else if (n.st === 'up') { n.t -= dt; if (n.t <= 0) { n.st = 'walk'; if (!n.v) raceNpcPlace(R, n, true); } }
    else if (n.st === 'stand') { n.t -= dt; n.y = rwGroundH(n.x, n.z, n.y); if (n.t <= 0) { var nx0 = n.next; n.next = null; if (nx0) { n.st = nx0.st; n.t = nx0.t; n.vx = nx0.vx; n.vz = nx0.vz; n.call = nx0.call; } else n.st = 'walk'; } } // 10.2: присел - потом бежать
    else if (n.st === 'flee') {
      n.t -= dt; n.x += n.vx * dt; n.z += n.vz * dt; spd = 5; n.yaw = Math.atan2(-n.vx, -n.vz);
      if (rwInBuilding(n.x, n.z, 0.5) || rwInWater(n.x, n.z)) { n.x -= n.vx * dt; n.z -= n.vz * dt; n.vx = -n.vx; n.vz = -n.vz; }
      if (n.t <= 0 && !sbxPedCalm(R, n)) { n.st = 'walk'; if (!n.v) raceNpcPlace(R, n, true); }
    } else if (R.sbx && n.st === 'walk' && sbxPedSense(R, n, dt)) { spd = 5; }
    else if (dancers.length && n.st === 'walk' && !n.cw && danceWatch(R, n, dancers, dt)) { spd = 0; }
    else if (RW.spb && n.cw) { spd = pedCross(R, n, dt); }
    else {
      if (n.off === undefined) { n.off = Math.abs(pedOff(n.v, n.u, n.side)); n.lead = pedLead(n.u, n.v); n.cw = 0; }
      var dx = n.u.x - n.v.x, dz = n.u.z - n.v.z, l = Math.hypot(dx, dz) || 1, off = RW.spb ? n.off : Math.min(n.v.w, n.u.w) / 2 + 2.3, ld = RW.spb ? n.lead : off + 1, tx = n.u.x - dz / l * off * n.side - dx / l * ld, tz = n.u.z + dx / l * off * n.side - dz / l * ld;
      var wx = tx - n.x, wz = tz - n.z, wl = Math.hypot(wx, wz);
      if (wl < 1) { if (RW.spb) pedTurn(R, n); else { var nxt = n.u.n.filter(function (q) { return RW.gv[q] !== n.v; }), ni = nxt.length ? nxt[Math.floor(Math.random() * nxt.length)] : n.u.n[0]; n.v = n.u; n.u = RW.gv[ni]; } if (n.st === 'walk' && !n.cw && R.crowd && Math.random() < 0.22) { n.st = 'stand'; n.t = 3 + Math.random() * 6; pplNpcClip(n, pick(['phone', 'phone', 'talk', 'look', 'idle'])); } }
      else { var nx2 = n.x + wx / wl * n.spd * dt, nz2 = n.z + wz / wl * n.spd * dt;
        if (rwInBuilding(nx2, nz2, 0.5) || rwInWater(nx2, nz2)) { if (RW.spb) { var t0 = n.v; n.v = n.u; n.u = t0; n.side = -n.side; n.off = Math.abs(pedOff(n.v, n.u, n.side)); n.lead = pedLead(n.u, n.v); } else n.side = -n.side; } // 9.6: упёрся - разворачивается по своему тротуару, а не бежит через дорогу
        else { n.x = nx2; n.z = nz2; if (RW.spb && spbOnRoad(RW, n.x, n.z)) { pedKeepWalk(n, -dz / l * n.side, dx / l * n.side, dt); n.roadT = (n.roadT || 0) + dt; if (n.roadT > 3 && Math.hypot(n.x - me.x, n.z - me.z) > 45) { n.roadT = 0; raceNpcPlace(R, n, true); } } else n.roadT = 0; } spd = n.spd; n.yaw = Math.atan2(-wx, -wz); }
      n.y = rwGroundH(n.x, n.z, n.y);
      if (n.sayCd <= 0 && !me.foot && Math.hypot(me.x - n.x, me.z - n.z) < 11 && Math.hypot(me.vx, me.vz) < 7 && Math.random() < dt * 0.8) { n.sayCd = 25; raceNpcSay(R, n, pick(NPC_LINES)); }
      if (n.sayCd <= 0 && me.foot && Math.hypot(me.x - n.x, me.z - n.z) < 4 && Math.random() < dt) { n.sayCd = 25; raceNpcSay(R, n, pick(NPC_LINES)); }
    }
    if (n.st === 'walk' || n.st === 'flee' || n.st === 'stand') {
      for (var k = 0; k < movers.length; k++) {
        var c = movers[k], cx = n.x - c.x, cz = n.z - c.z, cd = cx * cx + cz * cz; if (cd > 144) continue;
        var cs = Math.hypot(c.vx, c.vz); if (cs < 4) continue;
        if (cd < 3.6 && (c.y || 0) < 2) { raceNpcHit(R, n, c.vx * 0.6 + cx, c.vz * 0.6 + cz, false); if (c === me) { R.stat('npc', 1); } break; }
        if ((n.st === 'walk' || n.st === 'stand') && cs > 9 && (cx * c.vx + cz * c.vz) > 0) { n.st = 'flee'; n.t = 1.2; var pr = (cx * -c.vz + cz * c.vx) > 0 ? 1 : -1; n.vx = -c.vz / cs * 5 * pr; n.vz = c.vx / cs * 5 * pr; if (n.sayCd <= 0 && Math.random() < 0.3) { n.sayCd = 10; raceNpcSay(R, n, pick(NPC_SCREAM), true); } break; }
      }
    }
    n.ph += spd * dt * 4;
    if (R.crowd) { pplNpcAnim(n, dt, spd); return; }
    E.set(-n.fall, n.yaw, 0); Q.setFromEuler(E); P.set(n.x, n.y + (n.fall > 0.1 ? 0.25 : 0), n.z); M.compose(P, Q, S);
    R.npcT.setMatrixAt(i, M); R.npcH.setMatrixAt(i, M);
    for (var s = 0; s < 2; s++) { L.makeTranslation(s ? 0.12 : -0.12, 0.84, 0); L.multiply(new THREE.Matrix4().makeRotationX(Math.sin(n.ph + s * Math.PI) * 0.6 * (spd > 0 ? 1 : 0))); R.npcL.setMatrixAt(i * 2 + s, M.clone().multiply(L)); }
  });
  if (!R.crowd) R.npcT.instanceMatrix.needsUpdate = R.npcH.instanceMatrix.needsUpdate = R.npcL.instanceMatrix.needsUpdate = true;
}

/* ---------- этап 4: люди (Quaternius) ---------- */
/** сменить клип прохожего/бандита с плавным переходом (прошлый клип гаснет за 0,22 с) */
function pplNpcClip(n, clip) {
  if (n.clip === clip) return;
  if (n.clip) { n.clip2 = n.clip; n.t2 = n.at || 0; n.w2 = 1; }
  n.clip = clip; n.at = 0;
}
function pplNpcAnim(n, dt, spd) {
  var c = n.clip, k = c === 'walk' ? Math.max(0.6, spd / 1.45) : c === 'sprint' ? Math.max(0.6, spd / 6.2) : c === 'getup' ? 1.2 : 1;
  n.at = (n.at || 0) + dt * k;
  if (n.w2 > 0) { n.w2 = Math.max(0, n.w2 - dt / 0.22); n.t2 += dt; }
}
/** клип прохожего по состоянию (ходьба/бег/полёт); стоящие и упавшие выбирают клип сами */
function pplNpcState(n) {
  if (n.st === 'walk') pplNpcClip(n, n.cw === 1 ? 'idle' : 'walk'); // 9.6: у «зебры» ждёт стоя
  else if (n.st === 'flee') pplNpcClip(n, 'sprint');
  else if (n.st === 'fly') pplNpcClip(n, 'airfall');
}
function racePeopleDraw(R) {
  var C = R.crowd; R.cam.updateMatrixWorld(); C.begin(R.cam);
  if (R.bq) bqPeople(R, C); // этап 7.5: бабушка Зина и Валя
  for (var i = 0; i < R.npcs.length; i++) {
    var n = R.npcs[i]; if (n.st === 'off' || !n.look) continue;
    pplNpcState(n);
    C.add({ x: n.x, y: n.y, z: n.z, yaw: n.yaw || 0, look: n.look, clip: n.clip, t: n.at, clip2: n.clip2, t2: n.t2, w2: n.w2 });
  }
  if (R.sbx) sbxFoesDraw(R, C); // этап 8
  (R.sh || []).forEach(function (s) {
    var r = s.M.root; if (!r.visible || !s.look) return;
    C.add({ x: r.position.x, y: r.position.y - 0.14, z: r.position.z, yaw: (s.yaw || 0) + Math.PI, look: s.look, clip: s.clip || 'look', t: s.at || 0, clip2: s.clip2, t2: s.t2, w2: s.w2 });
  });
  C.end();
  peopleShadows(R);
}
function peopleShadows(R) {
  if (!CM || !CM.sh) return;
  if (!R.pShd) { var g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2); R.pShd = new THREE.InstancedMesh(g, CM.sh, 96); R.pShd.frustumCulled = false; R.pShd.renderOrder = 1; R.pShd.userData.dyn = true; R.scene.add(R.pShd); }
  var S = R.pShd, n = 0, cx = R.cam.position.x, cz = R.cam.position.z;
  var put = function (x, y, z, k) { if (n >= 96 || (x - cx) * (x - cx) + (z - cz) * (z - cz) > 2025) return; PSH_M.makeScale(PSH_S.x * k, 1, PSH_S.z * k); PSH_M.setPosition(x, y + 0.03, z); S.setMatrixAt(n++, PSH_M); };
  for (var i = 0; i < R.npcs.length; i++) { var q = R.npcs[i]; if (q.st === 'off' || !q.look || q.st === 'fly') continue; put(q.x, q.y, q.z, 1); }
  (R.sh || []).forEach(function (s) { var r = s.M.root; if (r.visible && s.look && !s.fly) put(r.position.x, r.position.y - 0.14, r.position.z, 1); });
  (R.foes || []).forEach(function (f) { if (!f.knock || !f.knock.air) put(f.x, f.y, f.z, 1); }); for (var pk in (R.pfoes || {})) { var pq = R.pfoes[pk]; put(pq.x, pq.y, pq.z, 1); } (R.sbBots || []).forEach(function (b) { put(b.x, b.y, b.z, 1.05); });
  for (var id in R.person) { var P = R.person[id]; if (P && P.root.visible && P.rider.mode !== 'car') put(P.root.position.x, P.root.position.y, P.root.position.z, 1.05); }
  if (R.vasya && R.vasya.h && R.vasya.h.root.visible) { var vr = R.vasya.h.root.position; put(vr.x, vr.y, vr.z, 1.1); }
  S.count = n; S.instanceMatrix.needsUpdate = true;
}
/** игрок пешком: герой Quaternius (Гегич или ДПС), выход из машины и посадка - анимацией */
function racePersonTick(R, c, dt) {
  var me = R.me, P = R.person[c.id];
  if (!P) {
    if (!c.foot) return;
    var h = pplHero(c === R.me ? 'gegich' : (R.sbx || R.coop || c.role === 'gegich') ? palModel(c.id) : 'cop'); h.root.visible = false; R.scene.add(h.root); if (c === R.me) heroLook(h, c.lk ? c.lk.o : 'classic'); // 9.2: друзья - разные люди
    P = R.person[c.id] = { root: h.root, hero: h, rider: new Rider(h), foot: false };
    P.rider.mode = 'car';
  }
  if (c.mv || c.ms) { P.root.visible = false; P.foot = c.foot; return; } // 10.3: в технике - не виден (12: и стрелки)
  var pc = c.pass ? R.byId[c.pass] : null; // 9.9: пассажир - сидит в машине друга
  if (pc && pc.M && !pc.foot) { P.foot = c.foot; sbxSeat(R, c, P, pc, dt); return; }
  if (P.seat) { P.seat = 0; P.hoff = null; P.hoffN = 0; P.hero.release(0.2); P.rider.mode = 'foot'; }
  if (c.foot !== P.foot) {
    if (c.foot) P.rider.exitCar({ x: c.pv ? c.pv[0] : c.x, z: c.pv ? c.pv[1] : c.z, a: c.pv ? c.pv[2] : c.a });
    else if (P.last) P.rider.enterCar(P.last, { x: c.x, z: c.z, a: c.a });
    else P.rider.mode = 'car';
    P.foot = c.foot;
  }
  var aim = c === me ? ((R.firing || R.camMode === 2 || R.gunT > 0) ? 1 : 0) : (c.shooting ? 1 : 0);
  var sbT = 0, sbP = 0; if (R.sbx) { aim = c.sbAim ? 1 : 0; sbxPersonEv(R, c, P.hero); var ly = c.sbYaw === undefined ? c.a : c.sbYaw; sbT = ly - c.a; while (sbT > Math.PI) sbT -= Math.PI * 2; while (sbT < -Math.PI) sbT += Math.PI * 2; sbP = c.sbPit || 0; } // этап 8: оружие, поворот торса и головы к прицелу
  // 9.1: торс крутится к прицелу только в бою (тело и так смотрит туда же - поворот небольшой); без боя тело смотрит, куда идёт,
  // и поворачивается лишь голова - и только если взгляд впереди (бежишь на камеру - голова прямо, без «выкручивания» назад)
  var sbTw = 0, sbTk = 0;
  if (R.sbx && c.foot) { if (c.sbAim) { sbTw = clamp(sbT, -0.8, 0.8); sbTk = 1; } else if (Math.abs(sbT) < 1.2) { sbTw = sbT * 0.45; sbP *= 0.5; sbTk = 0.6; } else sbP = 0; }
  var dnc = R.sbx && danceHero(R, c, P); if (dnc) { aim = 0; sbTw = 0; sbP = 0; sbTk = 0; }
  var busy = P.rider.update(dt, { x: c.x, y: c.y, z: c.z, a: c.a, vx: dnc ? 0 : c.vx, vz: dnc ? 0 : c.vz, aim: aim, pitch: R.sbx ? clamp(sbP / 0.8, -1, 1) : (c === me ? clamp((R.footPitch || 0) / 0.8, -1, 1) : 0), down: c.down, dead: c.wasted, gun: true, wid: R.sbx ? (dnc ? 'fist' : (c.sbW || 'ak')) : null, twY: sbTw, twP: sbP, tw: sbTk }, function (x, z) { return rwGroundH(x, z, c.y); });
  P.root.visible = (c.foot || busy) && !(c === me && R.camMode === 2) && P.rider.mode !== 'car';
  if (c.foot) P.last = { x: c.x, y: c.y, z: c.z, a: c.a };
  if (c.remote && c.M && c.pv && c.foot) { c.M.root.visible = true; c.M.root.position.set(c.pv[0], rwGroundH(c.pv[0], c.pv[1], 0), c.pv[1]); c.M.root.rotation.y = c.pv[2]; }
}
/** Вася-герой: танцует, сальто, когда уворачивается; шаг к игроку и бросок пакета; уходит, махая руками */
function raceVasyaHero(R, V, dt, st, want) {
  var h = V.h;
  if (st === 'on') {
    if (V.dodge > 0 && !V.flip) { V.flip = true; h.play('flip', { fade: 0.08, speed: 1.15, then: function () { V.flip = false; h.play('dance', { fade: 0.2 }); } }); }
    h.move(0, 0, 0, 0);
  } else if (st === 'give') {
    var gt = V.gt; h.root.rotation.set(0, want + Math.PI, 0); h.root.position.y = rwBaseY(h.root.position.x, h.root.position.z) + 0.01;
    if (gt < 0.9) { if (h.fullName === 'dance' || h.fullName === 'flip') h.release(0.15); h.move(1.35, 0, 0, 0); }
    else { h.move(0, 0, 0, 0); if (!V.threw) { V.threw = 1; h.play('throw', { fade: 0.1, speed: 1.6 }); } }
  } else if (st === 'leave') {
    if (V.lt > 1.5) { if (h.fullName === 'cheer' && !h.fullOut) h.release(0.2); h.move(2.5, 0, 0, 0); } else h.move(0, 0, 0, 0);
  }
  if (st !== 'give') V.threw = 0;
  h.update(dt);
}
/** меню: Гегич стоит, оглядывается, болтает по телефону, делает сальто и радуется */
var MENU_SEQ = [['idle', 3.2], ['look', 4.6], ['phone', 5.9], ['idle', 1.6], ['flip', 1.75], ['cheer', 3.6], ['talk', 3.0]];
function menuHeroTick(dt) {
  var h = MENU_HERO; h.root.visible = true; h.root.position.set(0, 0, 0); h.root.rotation.set(0, 0, 0);
  h.menuT -= dt;
  if (h.menuT <= 0) {
    h.menuI = (h.menuI + 1) % MENU_SEQ.length; var it = MENU_SEQ[h.menuI]; h.menuT = it[1];
    if (it[0] === 'idle') h.release(0.35); else h.play(it[0], { fade: 0.35, speed: it[0] === 'flip' ? 1.1 : 1 });
  }
  h.move(0, 0, 0, 0); h.update(dt);
}

/* ---------- ядерка ---------- */
function raceNuke(R, x, z, own) {
  var g = new THREE.Group(); R.scene.add(g);
  var ring = new THREE.Mesh(new THREE.RingGeometry(54, 57, 64), new THREE.MeshBasicMaterial({ color: '#ff2030', transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.set(x, 0.3, z); g.add(ring);
  var disc = new THREE.Mesh(new THREE.CircleGeometry(54, 48), new THREE.MeshBasicMaterial({ color: '#ff2030', transparent: true, opacity: 0.12, depthWrite: false })); disc.rotation.x = -Math.PI / 2; disc.position.set(x, 0.25, z); g.add(disc);
  var bomb = new THREE.Group(); mesh(CylG(0.9, 0.9, 4.2, 14), mat('#3d4a2a'), 0, 0, 0, bomb); mesh(SphG(0.9, 14, 10), mat('#3d4a2a'), 0, -2.1, 0, bomb);
  for (var i = 0; i < 4; i++) { var f = rbox(0.1, 1.2, 1.2, 0.02, mat('#2b2d35'), 0, 2.2, 0, bomb); f.rotation.y = i * Math.PI / 2; f.position.x = Math.cos(i * Math.PI / 2) * 0.6; f.position.z = Math.sin(i * Math.PI / 2) * 0.6; }
  var lb = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.5), new THREE.MeshBasicMaterial({ map: textTex(['☢ ГЕГИЧ'], '#ffd23f', '#111', 256, 80, 44), side: THREE.DoubleSide })); lb.position.set(0, 0.6, 0.92); bomb.add(lb);
  bomb.position.set(x, 170, z); g.add(bomb);
  R.nukes.push({ x: x, z: z, t: 0, own: own, g: g, ring: ring, disc: disc, bomb: bomb, boom: false, beep: 0 });
  var d = Math.hypot(R.me.x - x, R.me.z - z);
  R.toast(d < 70 ? 'ЯДЕРКА! БЕГИ ИЗ КРУГА' : 'ЯДЕРКА ЧЕРЕЗ 4 С', '#D9261C', 'b'); hap('heavy');
}
function raceNukes(R, dt) {
  var me = R.me;
  R.nukes.slice().forEach(function (N) {
    N.t += dt;
    if (!N.boom) {
      var f = Math.min(1, N.t / 4); N.bomb.position.y = 170 * (1 - f * f) + 2; N.bomb.rotation.y += dt * 2;
      N.ring.material.opacity = 0.5 + Math.sin(N.t * 14) * 0.4; N.disc.material.opacity = 0.1 + f * 0.15;
      if (Math.random() < 0.8) R.fx.emit('smoke', N.x, N.bomb.position.y + 3, N.z, '#ddd', 1, 0.5, 1.2, 0.5);
      N.beep -= dt; if (N.beep <= 0) { N.beep = Math.max(0.12, 0.5 - N.t * 0.1); if (Snd.ok()) Snd.tone('square', 880, Snd.ctx.currentTime, 0.08, 0.05); }
      if (N.t >= 4) raceNukeBoom(R, N);
      return;
    }
    var k = N.t - 4, gy = N.gy || 0;
    if (k < 9 && Math.random() < 0.6) R.fx.gpu.burst('fire', N.x + rnd(-26, 26), gy + 0.6, N.z + rnd(-26, 26), '#ffffff', 1, 1, 1.3, 1.6, 0, 0, { size: 2.2 });
    if (k < 16 && Math.random() < 0.15) R.fx.gpu.burst('dark', N.x + rnd(-22, 22), gy + 1.5, N.z + rnd(-22, 22), '#3a3431', 1, 1, 4.5, 2.5, 0, 0, { size: 3 });
    if (k > 40) { R.scene.remove(N.g); R.nukes.splice(R.nukes.indexOf(N), 1); }
  });
}
function raceNukeBoom(R, N) {
  N.boom = true; N.g.remove(N.bomb); N.g.remove(N.ring); N.g.remove(N.disc); if (Math.hypot(R.me.x - N.x, R.me.z - N.z) < 220) postPunch(1);
  var x = N.x, z = N.z, me = R.me, gy = rwBaseY(x, z), F = R.fx, G = F.gpu; N.gy = gy;
  N.fxB = R.nukeFx.boom(x, gy, z);
  // пыльная стена: кольцо больших клубов несётся от центра и оседает
  for (var di = 0, dn = F.n(64); di < dn; di++) { var da = di / dn * 6.283 + Math.random() * 0.15, ds = 34 + Math.random() * 28, dr = 8 + Math.random() * 10; G.one('dust', x + Math.cos(da) * dr, gy + 1.5 + Math.random() * 4, z + Math.sin(da) * dr, Math.cos(da) * ds, 1.5 + Math.random() * 4, Math.sin(da) * ds, 5.5 + Math.random() * 3, '#7b7066', 9 + Math.random() * 7, 0.85); }
  G.burst('spark', x, gy + 4, z, '#ffd27a', F.n(90), 32, 2.4, 14);
  G.burst('ember', x, gy + 10, z, '#ff8a2a', F.n(70), 9, 6.5, 9, 0, 0, { spread: 18 });
  G.debris(x, gy + 1, z, '#3b3a38', F.n(42), 26, 15, 0.32, 0, 0, 8);
  G.one('flash', x, gy + 14, z, 0, 0, 0, 0.55, '#fff3d0', 110);
  var dm = Math.hypot(me.x - x, me.z - z); R.flashN = clamp(0.85 - dm / 600, 0.2, 0.75);
  R.shake = Math.max(R.shake, clamp(1.8 - dm / 250, 0.3, 1.8)); hap('heavy');
  // земля гудит несколько секунд, ударная волна доходит до камеры позже (120 м/с), общий план с грибом
  var nk = clamp(1 - dm / 400, 0.15, 1); R.shk.rumble(0.28 * nk, 3.4, { f: 6, rot: 0.028 * nk, att: 0.2 }); R.shk.kick(me.x - x, 0.35, me.z - z, 0.55 * nk, { f: 2.6, d: 3.5, rp: 0.045 * nk, delay: dm / 120, dur: 1.6 });
  R.cine.nuke(x, z, me);
  if (Snd.ok()) { RA.boom(3); setTimeout(function () { RA.boom(2); }, 250); setTimeout(function () { RA.boom(1.5); }, 600); }
  for (var i = 0; i < 60; i++) R.fx.emit(i % 2 ? 'fire' : 'dark', x + rnd(-15, 15), rnd(1, 12), z + rnd(-15, 15), '#ff7a1a', 2, 14, 2.5, 6);
  R.props.forEach(function (P) { if (P.st) return; var dx = P.x - x, dz = P.z - z, d = Math.hypot(dx, dz); if (d > 65) return; var D = R.propK[P.k].D; R.knock(P, D, { x: x, z: z, vx: dx / (d || 1) * 30, vz: dz / (d || 1) * 30 }, 30, false); });
  R.traffic.forEach(function (T) { if (!T.stolen && Math.hypot(T.x - x, T.z - z) < 65) R.trafficHit(T, 999); });
  R.npcs.forEach(function (n) { if ((n.st === 'walk' || n.st === 'flee' || n.st === 'down' || n.st === 'stand' || n.st === 'up') && Math.hypot(n.x - x, n.z - z) < 75) { var dx = n.x - x, dz = n.z - z, d = Math.hypot(dx, dz) || 1; raceNpcHit(R, n, dx / d * 18, dz / d * 18, false); n.vy = 12; } });
  R.sh.forEach(function (s) { if (s.st !== 'down' && Math.hypot(s.x - x, s.z - z) < 65) { s.st = 'down'; s.fall = 12; s.fly = 1; s.vy = 12; s.vx = (s.x - x) * 0.3; s.vz = (s.z - z) * 0.3; } });
  R.locals().forEach(function (c) {
    var dx = c.x - x, dz = c.z - z, d = Math.hypot(dx, dz); if (d > 60) return;
    var k = 1 - d / 60, nx = dx / (d || 1), nz = dz / (d || 1);
    if (c.foot) raceFootHurt(R, c, 40 + 80 * k, 'nuke');
    else { c.vx += nx * 30 * k; c.vz += nz * 30 * k; c.air = true; c.airT = 0; c.vy = 6 + 10 * k; R.damage(c, 25 + 70 * k, 'nuke'); }
  });
  if (N.own) { R.stat('nuke', 1); }
}

/* ---------- ульты / способности v4 ---------- */
function race3Ability(R, car, d) {
  var cdk = (car.local ? 'me' : 'bot') + d.id;
  if (car.emp > 0) { if (car.local) R.toast('ЭМИ! СПОСОБНОСТИ НЕ РАБОТАЮТ', '#aab0bc'); return; }
  if ((R.cd[cdk] || 0) > 0) { if (car.local) R.toast(d.name + ': ещё ' + Math.ceil(R.cd[cdk]) + ' с', '#aab0bc'); return; }
  var fx = -Math.sin(car.a), fz = -Math.cos(car.a);
  if (d.id === 'smoke') { R.cd[cdk] = d.cd; var h = { k: 'smoke', x: car.x - fx * 5, z: car.z - fz * 5 }; h.o = car.id; R.addHaz(h, car.local); if (car.local && !R.solo) netSend({ t: 'rhz', h: h }); if (car.local) R.toast('ДЫМОВАЯ ЗАВЕСА! 💨', '#d6d9e0'); Snd.whoosh(); }
  else if (d.id === 'taser') {
    var g = R.geg; if (!g) return; var dd = Math.hypot(g.x - car.x, g.z - car.z);
    if (dd > 48 || !rwLOS(car.x, car.y + 1.5, car.z, g.x, g.y + 1, g.z)) { if (car.local) R.toast('ТАЗЕР НЕ ДОСТАЁТ (48 м И ВИДИМОСТЬ)', '#aab0bc'); R.cd[cdk] = 2; return; }
    R.cd[cdk] = d.cd; raceZap(R, car, g);
    if (g.remote) netSend({ t: 'rtaz', to: g.id, f: car.id }); else { g.stall = 2.5; g.emp = Math.max(g.emp || 0, 4); if (g.local) R.toast('ТАЗЕР! МОТОР ЗАГЛОХ', '#D9261C', 'b'); }
    if (car.local) { R.toast('ТАЗЕР! ЖИГА ЗАГЛОХЛА ⚡', '#7bdff2'); R.stat('spike', 1); }
    if (!R.solo && (car.local || (car.bot && car.nbot))) netSend({ t: 'rzap', a: car.id });
  }
}
function raceZap(R, a, b) {
  var pts = [], n = 10; for (var i = 0; i <= n; i++) { var f = i / n; pts.push(new THREE.Vector3(a.x + (b.x - a.x) * f + (i && i < n ? rnd(-0.8, 0.8) : 0), a.y + 1.5 + (b.y - a.y) * f + (i && i < n ? rnd(-0.8, 0.8) : 0), a.z + (b.z - a.z) * f + (i && i < n ? rnd(-0.8, 0.8) : 0))); }
  var l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: '#7bdff2', transparent: true })); R.scene.add(l);
  R.fx.emit('spark', b.x, b.y + 1, b.z, '#5cc8ff', 30, 6, 0.6, 2); RA.radio(1);
  var t = 0, iv = setInterval(function () { t++; l.material.opacity = 1 - t / 6; if (t >= 6) { clearInterval(iv); R.scene.remove(l); } }, 60);
}
function raceUlt4(R, u) {
  var me = R.me;
  if (u.id === 'fly') { if (me.foot) { R.toast('ДЛЯ ПОЛЁТА СЯДЬ В МАШИНУ', '#aab0bc'); return false; } me.fly = 9; me.air = false; R.toast(R.role === 'gegich' ? 'ЖИГА ВЗЛЕТАЕТ! 🛸' : 'ПАТРУЛЬКА В НЕБЕ! 🚀', '#7bdff2'); Snd.whoosh(); }
  else if (u.id === 'nuke') {
    var t = R.role === 'gegich' ? R.copNear(me.x, me.z) : R.geg, x, z;
    if (t && t !== me) { x = t.x + t.vx * 1.5; z = t.z + t.vz * 1.5; } else { x = me.x - Math.sin(me.a) * 90; z = me.z - Math.cos(me.a) * 90; }
    x = clamp(x, -RW.LIMX + 10, RW.LIMX - 10); z = clamp(z, -RW.LIMZ + 10, RW.LIMZ - 10);
    raceNuke(R, x, z, true); if (!R.solo) netSend({ t: 'rnuke', x: Math.round(x), z: Math.round(z) }); if (R.city) cityOffense(R, 'nuke');
  }
  else if (u.id === 'fakes') { R.toast('ТРИ ДВОЙНИКА ЖИГИ НА РАДАРАХ ПОЛИЦИИ! 👥', '#c8b6ff'); if (!R.solo) netSend({ t: 'rfake', x: Math.round(me.x), z: Math.round(me.z) }); else R.cops.forEach(function (c) { if (c.bot) { c.ai.last = [me.x + rnd(-150, 150), me.z + rnd(-150, 150)]; R.botReveal = 0; } }); }
  else if (u.id === 'cloud') { raceCloud(R, me.x, me.z); if (!R.solo) netSend({ t: 'rcloud', x: Math.round(me.x), z: Math.round(me.z) }); R.toast('ОБЛАКО ВАСИ! МЕНТЫ ПОПЛЫЛИ 🍄', '#c77dff'); }
  else if (u.id === 'heli') { R.heliT = 12; R.reveal = 12; if (!R.solo) netSend({ t: 'rheli' }); else if (R.geg && R.geg.bot) R.geg.heliSlow = 12; R.toast('ВЕРТОЛЁТ ДПС! ЖИГА ТЕПЕРЬ ЕДЕТ МЕДЛЕННЕЕ 🚁', '#7bdff2'); }
  else if (u.id === 'jam') {
    var g = R.geg, d = g ? Math.hypot(g.x - me.x, g.z - me.z) : 999; raceWave(R, me.x, me.z, '#5cc8ff');
    if (d < 130) { if (g.remote) netSend({ t: 'rjam', to: g.id }); else { g.stall = 3.5; g.emp = 9; } R.toast('ГЛУШИЛКА! У ЖИГИ ВСЁ ЗАГЛОХЛО ⚡', '#7bdff2'); }
    else R.toast('ГЛУШИЛКА ВПУСТУЮ - ЖИГА ДАЛЬШЕ 130 м', '#aab0bc');
  }
  return true;
}
function raceWave(R, x, z, col) {
  var m = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 48), new THREE.MeshBasicMaterial({ color: col, transparent: true, depthWrite: false, side: THREE.DoubleSide })); m.rotation.x = -Math.PI / 2; m.position.set(x, 1, z); R.scene.add(m);
  var t = 0, iv = setInterval(function () { t += 0.05; m.scale.setScalar(1 + t * 160); m.material.opacity = 1 - t; if (t >= 1) { clearInterval(iv); R.scene.remove(m); } }, 50);
}
function raceCloud(R, x, z) {
  var g = new THREE.Group(); g.position.set(x, 0, z); R.scene.add(g);
  for (var i = 0; i < 14; i++) { var c = glow(i % 2 ? '#c77dff' : '#ff4fd8', 14 + Math.random() * 8, g, 0.45, null, true); c.material.blending = THREE.NormalBlending; c.position.set(rnd(-16, 16), 2 + Math.random() * 6, rnd(-16, 16)); }
  R.clouds.push({ x: x, z: z, t: 12, g: g });
}

/* ---------- зоны: мойка, дискотека, дроп ---------- */
function raceZones(R, dt) {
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
function raceBotHit(R, b, m) {
  if (m.t === 'rket') b.blind = 3.4;
  else if (m.t === 'remp') b.emp = 6;
  else if (m.t === 'rshot' && isFinite(m.d)) R.damage(b, Math.min(40, Math.max(0, m.d)), 'bullet');
}
function race3Net(R, m) {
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

/* ---------- кадр ---------- */
function race3Tick(R, dt) {
  if (RW.spb) raceSpbTick(R, dt);
  var me = R.me;
  R.list.forEach(function (c) { ['stall', 'heliSlow', 'door'].forEach(function (k) { if (c[k] > 0) c[k] -= dt; }); });
  if (R.gunT > 0) R.gunT -= dt;
  if (me.foot && !me.wasted && !me.pass) {
    R.list.concat(R.traffic).forEach(function (c) {
      if (c === me || c.foot || c.stolen || (c.wreck > 0 && c.role)) return;
      var dx = me.x - c.x, dz = me.z - c.z, d = Math.hypot(dx, dz), rs = Math.hypot(c.vx - me.vx, c.vz - me.vz);
      if (d < 2 && rs > 5 && (c.y || 0) < me.y + 1.5 && !(me.down > 0)) { me.down = 1.6; me.vx = c.vx * 0.7 + dx * 2; me.vz = c.vz * 0.7 + dz * 2; Snd.hit(); raceFootHurt(R, me, 6 + rs * 1.1, 'car'); }
    });
  }
  if (R.sbx) { sbxTick(R, dt); if (!me.foot) { R.gun.res = 999; if (R.gun.mag <= 0 && R.gun.rel <= 0) R.gun.rel = 0.8; raceFire(R, dt); } } else raceFire(R, dt);
  R.trT += dt; if (R.trT > 0.25) { R.trT = 0; if (R.trBuf.length && !R.solo) netSend({ t: 'rtr', s: R.trBuf.slice(-4) }); R.trBuf = []; }
  R.trc.forEach(function (T) { if (T.t > 0) { T.t -= dt; if (T.t <= 0) { T.l.material.opacity = 0; T.l.visible = false; } } });
  R.muz.material.opacity = Math.max(0, R.muz.material.opacity - dt * 18);
  raceNpcs(R, dt); raceNukes(R, dt); raceZones(R, dt);
  if (R.flashN > 0 || R.flashN0) { R.flashN = Math.max(0, (R.flashN || 0) - (R.rdt || dt) * 1.1); /* вспышка - в настоящем времени (не тянется в замедлении) */ R.flashN0 = R.flashN > 0; $('rNuke').style.opacity = R.flashN.toFixed(3); }
}
function race3Visual(R, dt) {
  var me = R.me;
  // 9.2: водитель-модель виден, только когда в машине кто-то едет (и не у камеры из салона)
  R.list.forEach(function (c) { var M = c.M; if (M && M.driver) M.driver.visible = !c.foot && !c.wasted && !(c === me && R.camMode === 2); });
  (R.parked || []).forEach(function (P) { if (P.M && P.M.driver) P.M.driver.visible = false; });
  R.list.forEach(function (c) {
    var P = R.person[c.id];
    if (R.crowd && PPL.ready) { racePersonTick(R, c, dt); return; }
    if (c.foot) {
      if (!P) { P = R.person[c.id] = buildRacer(c.role); R.scene.add(P.root); }
      P.root.visible = !(c === me && R.camMode === 2);
      P.root.position.set(c.x, c.y, c.z); P.root.rotation.set(0, c.a, 0);
      var sp = Math.hypot(c.vx, c.vz), sw = Math.sin((c.walk || 0) * 3) * Math.min(1, sp / 4) * 0.8;
      P.legs[0].rotation.x = sw; P.legs[1].rotation.x = -sw; P.arms[0].rotation.x = -sw * 0.8;
      P.arms[1].rotation.x = (c === me && R.firing) || c.shooting ? -Math.PI / 2 + (R.footPitch || 0) : sw * 0.8;
      if (c.down > 0) P.root.rotation.x = -1.4;
      if (c.remote && c.M && c.pv) { c.M.root.visible = true; c.M.root.position.set(c.pv[0], rwGroundH(c.pv[0], c.pv[1], 0), c.pv[1]); c.M.root.rotation.y = c.pv[2]; }
    } else if (P) P.root.visible = false;
  });
  if (!me.foot && me.M && R.camMode === 2) me.M.root.visible = false;
  R.fpGun.visible = me.foot && R.camMode === 2 && !me.wasted && !R.sbx;
  if (R.fpGun.visible) { R.fpGun.position.z += (-0.55 - R.fpGun.position.z) * Math.min(1, dt * 12); R.fpGun.rotation.x = R.gun.rel > 0 ? 0.6 : 0; }
  document.body.classList.toggle('aiming', me.foot || R.camMode === 2);
}
/** 9.3: глубина резкости как в кино - фокус на герое (пешком) или машине, дальний план мягко размыт; от 1-го лица -
 *  фокус на руках, фон слегка мягче; в прицеле и с выключенными кино-ракурсами - резко всё (только Высоко/Ультра, post.js) */
function raceFocus(R, dt) {
  if (!POST.dof) return;
  var me = R.me, cam = R.cam, k = 0, d = 4, rg = 8;
  if (PREF.cine !== false && !me.wasted) {
    if (R.camMode === 2) { if (!R.aimHeld) { d = 0.55; rg = 2.2; k = 0.3; } }
    else {
      var hy = (me.y || 0) + (me.foot ? 1.3 : 0.8);
      d = Math.max(1.5, Math.hypot(cam.position.x - me.x, cam.position.y - hy, cam.position.z - me.z));
      rg = Math.max(8, d * 2.4); k = me.foot ? (R.aimHeld ? 0.3 : 0.75) : 0.45;
    }
  }
  var a = 1 - Math.exp(-dt * 6);
  R.dofK = (R.dofK || 0) + (k - (R.dofK || 0)) * a; R.dofD = (R.dofD || d) + (d - (R.dofD || d)) * a; R.dofR = (R.dofR || rg) + (rg - (R.dofR || rg)) * a;
  postFocus(R.dofD, R.dofR, R.dofK);
}
function race3Camera(R, dt, rdt) {
  var me = R.me;
  if (me.pass) { if (SBX.vm) SBX.vm.root.visible = false; return null; }
  if (me.mv) { if (SBX.vm) SBX.vm.root.visible = false; return milCamera(R, rdt); } // 10.3
  if (!me.foot && R.camMode !== 2) return null;
  var o = R._fp || (R._fp = { pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 72, roll: 0 }), yaw, pit, px, py, pz;
  if (me.foot) {
    yaw = R.footYaw; pit = R.footPitch;
    // из-за плеча: пружинная стрела (у стены - ближе), при прицеливании - ближе и уже
    if (R.camMode !== 2) { if (!R.camPos) R.frig.reset(); var f = R.frig.update(me, yaw, pit, R.sbx ? !!(R.aimHeld || (R.firing && R.ars && R.ars.w.kind !== 'melee')) : !!(R.firing || R.gunT > 0), rdt, R.sbx ? SBX_RIG : null); R.camPos = f.pos; if (SBX.vm) SBX.vm.root.visible = false; return f; }
    px = me.x; py = me.y + 1.62; pz = me.z;
    if (R.sbx) { var sbs = Math.hypot(me.vx, me.vz), sbb = (R._bob = (R._bob || 0) + rdt * (me.sprint ? 13 : 9.5) * Math.min(1, sbs / 4)); if (!me.jmp && sbs > 0.4) { py += Math.abs(Math.sin(sbb)) * 0.045 * Math.min(1, sbs / 5) - 0.02; px += Math.cos(yaw) * Math.sin(sbb) * 0.02; pz -= Math.sin(yaw) * Math.sin(sbb) * 0.02; } if (me.down > 0 || me.wasted) py -= 1.1; var vm = sbxViewModel(R); if (vm) { vm.root.visible = !me.wasted && !(me.door > 0); vm.update(rdt, { speed: sbs, aim: R.aimHeld, reload: R.ars ? R.ars.relK : 0, relT: R.ars ? R.ars.w.reload : 1.6, sprint: me.sprint && sbs > 5.5, air: me.jmp }); } } // этап 8: покачивание головы и оружие в руках
  } else {
    yaw = me.a + R.camYaw; pit = (R.fpPitch || 0) + (me.air ? clamp(-me.vy * 0.02, -0.2, 0.2) : 0);
    var fx = -Math.sin(me.a), fz = -Math.cos(me.a), rx2 = Math.cos(me.a), rz2 = -Math.sin(me.a);
    var st = me.M && me.M.V && me.M.V.seat ? me.M.V.seat : [-0.38, 1.32, -0.2];
    px = me.x + rx2 * st[0] - fx * st[2]; pz = me.z + rz2 * st[0] - fz * st[2]; py = me.y + st[1];
    R.camIdle += rdt; if (R.camIdle > 1.2) { R.camYaw *= Math.exp(-rdt * 2.5); R.fpPitch = (R.fpPitch || 0) * Math.exp(-rdt * 2.5); }
  }
  o.pos.set(px, py, pz); var cp = Math.cos(pit); o.look.set(px - Math.sin(yaw) * cp * 20, py + Math.sin(pit) * 20, pz - Math.cos(yaw) * cp * 20);
  var fov = me.foot ? (R.sbx && R.aimHeld ? (R.ars && R.ars.w.id === 'deagle' ? 54 : 58) : 72) : 78 + clamp(Math.abs(me.vF || 0) / 40, 0, 1) * 10; o.fov += (fov - o.fov) * Math.min(1, rdt * (R.sbx ? 9 : 4)); o.roll = 0;
  R.camPos = o.pos;
  return o;
}
function race3Hud(R) { HUD.radar(R); }
function saverOn() { return !!PREF.saver; } // 11.4: экономия батареи (30 кадров) - только если включить в настройках (автор: на телефоне нужно 120)
function qualityScale(sc) { renderer.setPixelRatio(QL.baseDpr() * sc); if (POST.composer) resizePost(window.innerWidth, window.innerHeight); }
function qualityLowered(id) { applyQualityRuntime(); if (RACE.active) RACE.toast('КАЧЕСТВО: ' + QL.PRESETS[id].name.toUpperCase() + ' - ДЛЯ ПЛАВНОСТИ', '#7bdff2'); }
function raceDrawDistance() {
  if (!RACE.scene || !RACE.cam) return;
  var far = QL.Q.p.fogFar;
  RACE.scene.fog.far = far; RACE.scene.fog.near = Math.min(80, far * 0.3);
  RACE.cam.far = far + 90; RACE.cam.updateProjectionMatrix();
  if (RACE.sky) RACE.sky.scale.setScalar(Math.min(1, (RACE.cam.far - 15) / 470));
}
function applyQualityRuntime() {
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
function fpsHudTick(dt) {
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
function raceUiState() {
  var on = RACE.active;
  if (on === inRaceFlag) return;
  inRaceFlag = on; document.body.classList.toggle('in-race', on); orientLock();
}
function platformShort() {
  var ua = navigator.userAgent, m = ua.match(/iPhone|iPad|Android [\d.]+(?:; [^;)]+){0,2}|Windows NT [\d.]+|Mac OS X [\d_]+|Linux/);
  return m ? m[0].replace(/_/g, '.') : 'неизвестно';
}
function renderSettings() {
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
var BENCH = { active: false, t: 0, dts: [], calls: 0, n: 0, txt: '' };

/* ================= ИНТЕРФЕЙС «ПРОТОКОЛ» (этап 1) ================= */
var UI = { garage: false, back: '', backBound: false };
/* этап 5.1: адрес заказа - ближайшая улица с названием (сетка отрезков дорог 40 м) */
function raceStreetAt(x, z) {
  var best = '', bd = 1e9, cx = Math.floor(x / 40), cz = Math.floor(z / 40);
  for (var i = cx - 1; i <= cx + 1; i++) for (var j = cz - 1; j <= cz + 1; j++) { var L = RW.sgrid && RW.sgrid[i + ',' + j]; if (L) for (var q = 0; q < L.length; q++) { var sg = L[q]; if (!sg.r || !sg.r.name) continue; var d = rwSegDist(sg, x, z); if (d < bd) { bd = d; best = sg.r.name; } } }
  return bd < 60 ? best : '';
}
/* этап 5.2: машины полиции «Свободного города» - из пула моделей (4 патрульные + 2 «буханки» ОМОН) */
function cityUnitAdd(R, type, x, z, a) {
  var all = R.Cs.concat(R.Om || []), M = null, i;
  for (i = 0; i < all.length && !M; i++) if (!all[i].used && all[i].copType === type) M = all[i];
  for (i = 0; i < all.length && !M; i++) if (!all[i].used && type !== 'omon' && all[i].copType !== 'omon') M = all[i]; // нужного типа нет - любой патрульный
  if (!M) return null;
  M.used = true; R.resetModel(M); M.root.visible = true;
  var car = R.mkCar('guard', x, z, a); car.M = M; car.spec0 = VSPEC[M.copType] || VSPEC.vesta; car.bot = true; car.local = false; car.remote = false; car.nick = 'ДПС';
  car.ci = all.indexOf(M); car.heard = performance.now(); car.y = rwGroundH(x, z, 4); car.airX = car.airZ = undefined; car.M0 = M; car.vm = 'own';
  R.list.push(car); R.cops.push(car); R.updOt();
  return car;
}
function cityUnitDrop(R, car) {
  var i = R.list.indexOf(car); if (i >= 0) R.list.splice(i, 1); i = R.cops.indexOf(car); if (i >= 0) R.cops.splice(i, 1);
  if (car.M) { car.M.root.visible = false; car.M.used = false; } car.gone = true; R.updOt();
}

/* =====================================================================
   Этап 7.20: «Город вместе» - «Свободный город» онлайн (комната версии 6+, хост выбирает режим в лобби).
   Все - курьеры, каждый на своей машине из гаража (прокачка и роль машины работают), у каждого свои заказы, свой розыск
   и своя полиция, свои уличные гонщики, бабушки и заначки: город считает телефон каждого (общие - зерно, погода, время
   и мосты). Машины друзей - по сети, как в погоне ('rs', вид lk + машина ci, раз в 2 с; cp - звёзды, погоня, выручка,
   заказы). Полиция друга видна у себя - «призраки» ('rcg' 4 раза в секунду, до 5 машин; рисуем ближайшие 1-3 из своего
   пула моделей, толкают только меня). Задержали или разнесли в погоне - отсидка 5 с, штраф 30% выручки, розыск снят,
   смена идёт дальше. Смену сдаёт каждый сам (пауза - СДАТЬ СМЕНУ), друзья видят «сдал смену», новую смену хост
   запускает, когда сдали все. События (погоня, 3+ звезды, ушёл, задержали, гонщик, заначка, корюшка) - лентой у друзей ('rcev').
   ===================================================================== */
var COOP = { phMax: { low: 1, medium: 2, high: 2, ultra: 3 }, cgEvery: 0.25, jailT: 5 };
function coopCap() { var c = { low: 3, medium: 4, high: 5, ultra: 6 }[QL.Q.id] || 4; return RACE.coop ? Math.max(2, c - 1) : c; } // в «Городе вместе» своих машин полиции на одну меньше: рядом машины друзей и их полиция
function coopReset(R) {
  (R.palMs || []).forEach(function (M) { glowForget(R, M); carDispose(M); }); R.palMs = [];
  (R.phan || []).forEach(function (ph) { ph.M.root.visible = false; ph.M.phUsed = false; }); R.phan = []; R.phSrc = {};
  R.cgT = 0; R.cgN = 0; R.jail = 0; R.cpT = -9; R.cpS = ''; R.offRes = {}; R.cityBanked = false;
}
function glowForget(R, M) { if (R.glowB) R.glowB.list = R.glowB.list.filter(function (sp) { for (var o = sp; o; o = o.parent) if (o === M.root) return false; return true; }); }
/* место на старте: друг за другом позади точки старта (номер - место в составе, у всех одинаковый) */
function coopSpawn(i) {
  var s = RW.spawnG, a = s[2], bx = Math.sin(a), bz = Math.cos(a), rx = Math.cos(a), rz = -Math.sin(a), b = 6.5 * i, sd = i % 2 ? 1.3 : 0;
  return [s[0] + bx * b + rx * sd, s[1] + bz * b + rz * sd, a];
}
/* модель машины друга: его машина из гаража в его виде (строится заново, только если вид или машина поменялись) */
function coopPalModel(R, car, id, lkS) {
  id = SHOP_BY[id] ? id : 'zhiga';
  var u = lookUnpack(lkS), cos = { p: u.p, r: u.r, s: u.s, k: u.k }, key = modelKey(id, cos, u.o), old = car.M0;
  car.lk = u; car.lkS = lkS; car.carId = id; car.spec0 = VSPEC[id] || VSPEC.zhiga;
  if (old && old.key === key) return old;
  var M = garModel(id, cos, u.o); M.key = key; carPrep(M); M.root.visible = false; R.scene.add(M.root);
  if (R.glowB) { R.glowB.scan([M.root]); M.glowScanned = true; }
  R.palMs.push(M); car.M0 = M;
  if (old) { R.palMs.splice(R.palMs.indexOf(old), 1); if (old.tag) { old.root.remove(old.tag); old.tag.material.map.dispose(); old.tag.material.dispose(); old.tag = null; } glowForget(R, old); carDispose(old); }
  return M;
}
function coopLook(R, o, lk, ci) {
  var id = SHOP_BY[ci] ? ci : 'zhiga'; if (o.lkS === lk && o.carId === id && o.M0) return;
  var was = o.M, own = !o.vm || o.vm === 'own';
  try { coopPalModel(R, o, id, lk); } catch (e) { if (window.console) console.error(e); return; }
  if (own) { o.M = o.M0; R.resetModel(o.M); R.nameTag(o); if (was && was !== o.M && was.root) was.root.visible = false; }
  var P = R.person && R.person[o.id]; if (P && P.hero) heroLook(P.hero, o.lk.o);
}
function coopPalDrop(R, c) {
  if (c.M && c.M !== c.M0 && c.M.civ !== undefined) raceFreeModel(c.M);
  var M = c.M0; if (M) { var i = R.palMs.indexOf(M); if (i >= 0) R.palMs.splice(i, 1); glowForget(R, M); carDispose(M); c.M0 = null; }
  var P = R.person && R.person[c.id]; if (P) P.root.visible = false;
}
/* событие - друзьям лентой */
function coopEv(R, e, v) { if (!R || !R.coop || !R.active) return; var m = { t: 'rcev', e: e }; if (v !== undefined) m.v = Math.round(v); netSend(m); }
var COOP_EV = { dead: ['ПОТРАЧЕНО', '#ff5a5f'], bust: ['ЗАДЕРЖАЛИ', '#ff8c42'], evade: ['УШЁЛ ОТ ПОГОНИ', '#9be564'], star: ['РОЗЫСК', '#ff5a5f'], chase: ['ЗА НИМ ПОГОНЯ', '#ff5a5f'], sr: ['ВЫИГРАЛ УЛИЧНУЮ ГОНКУ', '#d8ff3a'], stash: ['НАШЁЛ ЗАНАЧКУ', '#ffe14a'], bq: ['ДОВЁЗ КОРЮШКУ', '#4fd2ff'] };
function coopNet(R, m, o) {
  if (m.t === 'rcg') { if (o && Array.isArray(m.u)) R.phSrc[o.id] = { at: performance.now(), u: m.u.slice(0, 6).filter(function (q) { return Array.isArray(q) && q.length >= 8 && typeof q[0] === 'string' && q.slice(2, 7).every(function (v) { return typeof v === 'number' && isFinite(v); }); }) }; return; }
  if (m.t !== 'rcev' || !o || typeof m.e !== 'string') return;
  var nick = String(o.nick || 'ДРУГ').toUpperCase();
  if (m.e === 'off') { // сдал смену: машину убираем, в итог - его выручка
    R.offRes[o.id] = { nick: o.nick, pk: o.cpk || 0, earn: typeof m.v === 'number' ? m.v : (o.earn || 0) };
    o.off = true; R.toast(nick + ' СДАЛ СМЕНУ' + (m.v ? ' · ' + PROFILE.rub(m.v) : ''), '#12A150'); R.dropPlayer(o.id); return;
  }
  var E = COOP_EV[m.e]; if (!E) return;
  if (m.e === 'star' && !(m.v >= 3)) return;
  R.toast(nick + ': ' + E[0] + (m.e === 'star' ? ' ' + starsTxt(Math.min(5, m.v | 0)).replace(/☆/g, '') : (m.v > 0 && m.e !== 'chase' ? (m.e === 'bust' ? ' · штраф ' : ' · +') + PROFILE.rub(m.v) : '')), E[1]);
}
/* полиция друга - «призраки»: ближайшие к моей машине, из своего маленького пула моделей */
function coopPhanModel(R, type) {
  var P = R.phM || (R.phM = []), i;
  for (i = 0; i < P.length; i++) if (!P[i].phUsed && P[i].copType === type) return P[i];
  if (P.length >= 4) { for (i = 0; i < P.length; i++) if (!P[i].phUsed && type !== 'omon' && P[i].copType !== 'omon') return P[i]; return null; }
  var M = buildCopCar(10 + P.length, type); M.root.visible = false; R.scene.add(M.root); if (R.glowB) R.glowB.scan([M.root]); P.push(M);
  return M;
}
function coopPhanDrop(R, fid) { delete R.phSrc[fid]; }
function coopSendPhan(R, dt) {
  R.cgT += dt; if (R.cgT < COOP.cgEvery) return; R.cgT = 0;
  var C = R.city, u = [], r1 = function (v) { return Math.round(v * 10) / 10; }, r2 = function (v) { return Math.round(v * 100) / 100; };
  if (C && !R.ended) C.units.forEach(function (c) { if (c.gone || c.sunk || u.length >= 5) return; var ty = c.M && c.M.copType; u.push([c.id, ty === 'omon' ? 'o' : (ty === 'uaz' ? 'u' : 'v'), r1(c.x), r1(c.z), r2(c.a), r1(c.vx), r1(c.vz), (c.calm ? 1 : 0) | (c.wreck > 0 ? 2 : 0)]); });
  if (!u.length && !R.cgN) return; R.cgN = u.length;
  netSend({ t: 'rcg', u: u }, netStateRoute(netStatePeers()));
}
function sirenVis(C, tt, off) {
  var phase = Math.floor(tt * 7) % 4, redOn = phase === 0, bluOn = phase === 2;
  if (Math.floor(tt * 7) % 8 >= 4) { redOn = phase % 2 === 0; bluOn = !redOn; }
  if (off) redOn = bluOn = false;
  C.lr.material.opacity = redOn ? 1 : 0.08; C.lb.material.opacity = bluOn ? 1 : 0.08; C.redM.emissiveIntensity = redOn ? 3 : 0.3; C.bluM.emissiveIntensity = bluOn ? 3 : 0.3;
  C.pr.material.opacity = redOn ? 0.4 : 0; C.pb.material.opacity = bluOn ? 0.4 : 0;
  return redOn || bluOn;
}
function coopPhanTick(R, dt) {
  var now = performance.now(), me = R.me, cand = [];
  for (var fid in R.phSrc) {
    var S = R.phSrc[fid]; if (now - S.at > 1500 || !R.byId[fid]) { delete R.phSrc[fid]; continue; }
    var age = Math.min(0.6, (now - S.at) / 1000);
    for (var i = 0; i < S.u.length; i++) { var q = S.u[i], x = q[2] + q[5] * age, z = q[3] + q[6] * age, d = Math.hypot(x - me.x, z - me.z); if (d < 200) cand.push({ key: fid + ':' + q[0], t: q[1] === 'o' ? 'omon' : (q[1] === 'u' ? 'uaz' : 'vesta'), x: x, z: z, a: q[4], vx: q[5], vz: q[6], fl: q[7] | 0, d: d }); }
  }
  cand.sort(function (a, b) { return a.d - b.d; });
  var own = R.city ? R.city.units.length : 0, cap = Math.min(COOP.phMax[QL.Q.id] || 2, Math.max(1, coopCap() + 1 - own));
  if (R.ended || R.dbgNoPal) cap = 0; if (cand.length > cap) cand.length = cap;
  var keep = {}; cand.forEach(function (c) { keep[c.key] = c; });
  R.phan = R.phan.filter(function (ph) { if (keep[ph.key]) return true; ph.M.root.visible = false; ph.M.phUsed = false; return false; });
  var k = Math.min(1, dt * 7);
  cand.forEach(function (c) {
    var ph = null; for (var j = 0; j < R.phan.length; j++) if (R.phan[j].key === c.key) ph = R.phan[j];
    if (!ph) { var M = coopPhanModel(R, c.t); if (!M) return; M.phUsed = true; R.resetModel(M); ph = { key: c.key, M: M, x: c.x, z: c.z, a: c.a, y: rwGroundH(c.x, c.z, 4), vx: c.vx, vz: c.vz, wr: 0, fl: c.fl }; R.phan.push(ph); }
    if (Math.hypot(c.x - ph.x, c.z - ph.z) > 25) { ph.x = c.x; ph.z = c.z; ph.a = c.a; }
    ph.x += (c.x - ph.x) * k; ph.z += (c.z - ph.z) * k; var da = c.a - ph.a; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2; ph.a += da * k;
    ph.vx = c.vx; ph.vz = c.vz; ph.fl = c.fl; ph.y = rwGroundH(ph.x, ph.z, ph.y + 1);
  });
  R.phan.forEach(function (ph, n) {
    var M = ph.M, vF = ph.vx * -Math.sin(ph.a) + ph.vz * -Math.cos(ph.a);
    M.root.visible = true; M.root.position.set(ph.x, ph.y, ph.z); M.root.rotation.y = ph.a; M.body.rotation.set(0, 0, 0); M.body.position.y = 0; carFarShadow(M, Math.hypot(ph.x - R.cam.position.x, ph.z - R.cam.position.z) > 60);
    ph.wr += vF * dt / (M.v3 ? M.wheels[0].userData.r : 0.36);
    if (M.v3) { for (var wi = 0; wi < M.wheels.length; wi++) { var w = M.wheels[wi], u = w.userData; w.position.y = u.y0; w.rotation.y = u.side < 0 ? Math.PI : 0; w.rotation.x = u.side < 0 ? ph.wr : -ph.wr; w.rotation.z = 0; w.updateMatrix(); u.im.setMatrixAt(u.k, w.matrix); } for (wi = 0; wi < M.wim.length; wi++) M.wim[wi].instanceMatrix.needsUpdate = true; }
    if (M.shadow) { M.shadow.visible = true; M.shadow.position.y = 0.04; }
    if (M.lr) sirenVis(M, R.t + n * 0.41 + 0.2, (ph.fl & 3) !== 0);
    if (ph.fl & 2 && Math.random() < 0.4) R.fx.emit('dark', ph.x, ph.y + 2, ph.z, '#3a3431', 1, 0.6, 3, 1.8, 0, 0, { size: 1.5, spread: 1 });
  });
}
/* призраки толкают только мою машину (их ведёт телефон друга) */
function coopPhanContact(R) {
  var a = R.me; if (a.foot || a.wreck > 0 || !R.phan.length) return;
  R.phan.forEach(function (b) {
    var dx = a.x - b.x, dz = a.z - b.z, d = Math.hypot(dx, dz), rr = CAR_R * 2;
    if (d >= rr || d < 1e-4 || Math.abs(a.y - b.y) > 1.4) return;
    var nx = dx / d, nz = dz / d, rv = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz; a.x += nx * (rr - d); a.z += nz * (rr - d);
    if (rv < 0) { a.vx -= nx * rv * 1.3; a.vz -= nz * rv * 1.3; R.crashFx(a, -rv, a.x - nx * CAR_R, a.z - nz * CAR_R, 'car'); if (-rv > 6) R.damage(a, (-rv - 6) * 1.1, 'ram'); }
  });
}
/* моё состояние для друзей: звёзды, погоня/поиск, выручка, заказы - раз в секунду или при перемене */
function coopCp(R, p) {
  var C = R.city, W = C && C.W, st = W ? (W.state === 'pursuit' ? 1 : (W.state === 'search' ? 2 : 0)) : 0, cp = [W ? W.stars : 0, st, Math.round((R.earn || 0) / 10) * 10, R.pk | 0, R.jail > 0 ? 1 : 0], key = cp.join(',');
  if (key !== R.cpS || R.t - R.cpT > 2) { R.cpS = key; R.cpT = R.t; p.cp = cp; }
}
function coopCpIn(R, o, cp) {
  if (!Array.isArray(cp) || cp.length < 4) return;
  var st = Math.min(5, Math.max(0, cp[0] | 0)), cs = cp[1] | 0; o.earn = +cp[2] || 0; o.cpk = cp[3] | 0; o.jail = !!cp[4];
  if (st !== o.stars || cs !== o.cst) { o.stars = st; o.cst = cs; if (o.M && (o.tagS !== st || o.tagC !== cs)) { o.tagC = cs; R.nameTag(o); } }
}
/* задержали (или разнесли на глазах у полиции): отсидка, потом штраф, розыск снят, машина у точки старта */
function coopBust(R, why) {
  if (R.jail > 0) return;
  R.jail = COOP.jailT; R.jailWhy = why;
  R.toast(why === 'wreck' ? 'РАЗНЕСЛИ НА ГЛАЗАХ У ПОЛИЦИИ' : 'ЗАДЕРЖАН', '#D9261C', 'b');
  R.toast('отсидка ' + COOP.jailT + ' с и штраф 30% выручки - потом снова в город', '#ff8c42');
  Snd.die(); hap('heavy'); playHit(R, 0, true); /* цепочка стиля срывается */
}
function coopFree(R) {
  var me = R.me, fine = cityBust(R), idx = 0; R.jail = 0;
  if (R.sbx) { R.toast('ОТПУСТИЛИ' + (fine ? ' · ШТРАФ ' + PROFILE.rub(fine) : ''), '#2453FF', 'b'); (R.foes || []).forEach(function (f) { if (f.T.law) { f.hostile = false; f.angry = null; f.tgtId = undefined; } }); if (!me.foot) { R.parked.push({ M: me.M, spec: me.spec, key: me.vm, hp: me.hp, x: me.x, z: me.z, a: me.a, own: me.vm === 'own' }); me.foot = true; me.M = null; me.hp = me.hpFoot || 100; document.body.classList.add('onfoot'); var ex = me.x - Math.cos(me.a) * 2.2, ez = me.z + Math.sin(me.a) * 2.2; if (!rwInBuilding(ex, ez, 0.5) && !rwInWater(ex, ez)) { me.x = ex; me.z = ez; } } me.vx = me.vz = 0; me.y = rwGroundH(me.x, me.z, 2); coopEv(R, 'bust', fine); return; } // этап 8: песочница - отпустили там же, пешком
  (R.netRoster || []).forEach(function (x, i) { if (x.id === me.id) idx = i; });
  if (me.foot) {
    var own = (R.parked || []).filter(function (P) { return P.own; })[0];
    if (own) { R.parked.splice(R.parked.indexOf(own), 1); me.M = own.M; me.spec = own.spec; me.vm = 'own'; }
    else { me.M = me.M0; me.spec = null; me.vm = 'own'; }
    me.M.root.visible = true; me.foot = false; me.hpFoot = 100; me.pv = null; document.body.classList.remove('onfoot');
  }
  var sp = coopSpawn(idx); me.x = sp[0]; me.z = sp[1]; me.a = sp[2]; R.respawn(me);
  me.hp = 100; me.wreck = 0; me.flat = 0; me.spin = 0; me.armor = 2; carRepair(me); me.y = rwGroundH(me.x, me.z, 2);
  R.camPos = null; R.camA = me.a; R.rig.reset(); R.cine.reset();
  R.toast('ОТПУСТИЛИ' + (fine ? ' · ШТРАФ ' + PROFILE.rub(fine) : ''), '#2453FF', 'b'); R.toast('машину вернули со штрафстоянки', '#7bdff2');
  coopEv(R, 'bust', fine);
}
/* моя полиция толкается о машины друзей (их машины ведут их телефоны - двигаем только своих) */
function coopUnitContact(R) {
  var C = R.city; if (!C || !C.units.length) return;
  R.list.forEach(function (b) {
    if (!b.remote || b.foot || b.off) return;
    C.units.forEach(function (a) {
      if (a.wreck > 0) return;
      var dx = a.x - b.x, dz = a.z - b.z, d = Math.hypot(dx, dz), rr = CAR_R * 2;
      if (d >= rr || d < 1e-4 || Math.abs(a.y - b.y) > 1.4) return;
      var nx = dx / d, nz = dz / d, rv = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz; a.x += nx * (rr - d); a.z += nz * (rr - d);
      if (rv < 0) { a.vx -= nx * rv * 1.3; a.vz -= nz * rv * 1.3; if (-rv > 6) R.damage(a, (-rv - 6) * 1.1, 'ram'); }
    });
  });
}
/* тень от машины - только вблизи (каждая машина с тенью - ещё 4-5 вызовов в проходе теней) */
function carFarShadow(M, far) {
  if (M.farS === far) return; M.farS = far;
  M.root.traverse(function (o) { if (!o.isMesh) return; if (o.userData.cs0 === undefined) o.userData.cs0 = o.castShadow; o.castShadow = far ? false : o.userData.cs0; });
}
function coopAllOff() { return !RACE.list.some(function (c) { return c.remote && !c.off; }); }
/* этап 7.2: уличные гонщики «Свободного города» (play/street.js). Пока погони нет, раз в 1,5-2,5 мин где-то впереди за домами встаёт
   гонщик и зовёт гоняться (лента и штамп, над машиной - кислотный столб света). Подъехал и притормозил рядом - 3-2-1 (обе машины держим на месте),
   финиш в 600-950 м по улицам: маяк, рулетка и миникарта ведут туда, карточка - «уличная гонка» (кто впереди). Кто первым доехал,
   тот и выиграл; гонщик разбился - победа твоя; ставка - в выручку смены. Водитель гонщика - полицейский (policeDrive, «погоня» к точке
   финиша по полю расстояний), скорость урезана (spK) - обогнать можно. Таран гонщика - не задержание (carContact). */
function srOn(R) { return !!(R.sr && (R.sr.ph === 'count' || R.sr.ph === 'race') && R.sr.finSp); } // идёт гонка: маяк, рулетка и миникарта - на финиш
function streetStart(R) { R.sr = { ph: 'idle', next: SR.first, prev: null, n: 0, won: 0, money: 0, t: 0 }; R.srRes = R.sr; }
function streetStop(R) { var S = R.sr; if (S && S.car) srCarDrop(R, S.car); R.sr = null; }
function srModel(R, rc) {
  var key = rc.car + '|' + rc.id, M = (R.srM || (R.srM = {}))[key];
  if (!M) {
    M = makeCarModel(rc.car, Object.assign({}, modelOpts(rc.car, rc.cos, ''), { driver: 'civ', police: false })); carPrep(M); R.scene.add(M.root); R.srM[key] = M;
    if (R.glowB) R.glowB.scan([M.root]); // огни - в общий вызов ореолов (иначе +5 вызовов на машину)
  }
  R.resetModel(M); M.root.visible = true;
  if (!R.srBeam) R.srBeam = questBeam(R, '#8cff3a'); // столб света над гонщиком, пока зовёт (как маяк заказа, только кислотный)
  return M;
}
function srCarAdd(R, rc, x, z, a) {
  var M = srModel(R, rc), car = R.mkCar('racer', x, z, a);
  var sp0 = VSPEC[rc.car] || VSPEC.zhiga; car.M = M; car.M0 = M; car.spec0 = Object.assign({}, sp0, { arm: sp0.arm * SR.armK }); car.bot = true; /* водитель-бот бьётся чаще человека - машина крепче */ car.local = false; car.remote = false; car.racer = true; car.nick = rc.n;
  car.spK = rc.spK; car.srVK = rc.vK; car.id = 'sr-' + rc.id; car.heard = performance.now(); car.y = rwGroundH(x, z, 4); car.vm = 'own'; car.srU = unitState(); car.airX = car.airZ = undefined;
  R.list.push(car); return car;
}
function srCarDrop(R, car) { var i = R.list.indexOf(car); if (i >= 0) R.list.splice(i, 1); if (car.M) car.M.root.visible = false; if (R.srBeam) R.srBeam.visible = false; car.gone = true; }
function srSpot(R, N) { // за домами впереди по ходу, на главной сети, не в воде и не на мосту
  var me = R.me, hx = me.vx || -Math.sin(me.a), hz = me.vz || -Math.cos(me.a), hl = Math.hypot(hx, hz) || 1, L = N.within(me.x, me.z, SR.spawn[1], []), best = -1, bs = -9;
  for (var i = 0; i < L.length; i++) {
    var v = L[i]; if (N.bad[v] || !N.okMain(v) || N.deg[v] < 2) continue;
    var dx = N.x[v] - me.x, dz = N.z[v] - me.z, d = Math.hypot(dx, dz); if (d < SR.spawn[0]) continue;
    var sc = (dx * hx + dz * hz) / (hl * d) + Math.random() * 0.6;
    if (sc > bs && !rwInWater(N.x[v], N.z[v]) && !rwLOS(N.x[v], 2, N.z[v], me.x, me.y + 1, me.z)) { bs = sc; best = v; }
  }
  return best;
}
function srEnd(R, S, txt, col, res) { // res: 1 - выиграл, -1 - проиграл, 0 - не состоялась
  S.ph = 'done'; S.doneT = 3; S.next = srNextIn(Math.random);
  if (res > 0) { R.earn = (R.earn || 0) + S.rc.stake; S.won++; S.money += S.rc.stake; Snd.coin(); hap('heavy'); coopEv(R, 'sr', S.rc.stake); }
  if (res < 0) { var loss = lossOf(S.rc.stake, R.earn); R.earn = (R.earn || 0) - loss; S.money -= loss; if (loss) txt += ' · -' + PROFILE.rub(loss); }
  R.toast(txt, col, 'b');
}
function srGrid(R, S, c) { // гонщик встаёт рядом с Жигой (слева или справа, где есть место), обе - носом в одну сторону
  var me = R.me, rx = Math.cos(me.a), rz = -Math.sin(me.a), side = (c.x - me.x) * rx + (c.z - me.z) * rz >= 0 ? 1 : -1;
  for (var k = 0; k < 2; k++) {
    var sd = k ? -side : side, x = me.x + rx * 3.4 * sd, z = me.z + rz * 3.4 * sd, y = rwGroundH(x, z, me.y + 1);
    if (rwInWater(x, z) || rwInBuilding(x, z, y + 0.5) || !rwClear(me.x, me.z, x, z) || Math.abs(y - me.y) > 0.6) continue;
    c.x = x; c.z = z; c.y = y; c.a = me.a; c.vx = c.vz = 0; c.w = 0; c.srU = unitState(); return true;
  }
  return false;
}
function srSay(R, S, line) { R.toast(S.rc.n + ': «' + line + '»', '#e8ffb0'); }
function streetTick(R, dt) {
  var S = R.sr, me = R.me; if (!S || R.ended || !R.city) return;
  var rdt = R.rdt || dt, calm = R.city.W.state === 'calm';
  if (S.ph === 'idle') {
    if (R.frozen || me.foot || !calm || R.onb || R.mode !== 'city' || bqBusy(R)) return; // этап 7.5: пока бабушка зовёт или корюшка в багажнике - без гонок
    if ((S.next -= dt) > 0) return;
    var N = cityNet(), v = srSpot(R, N); if (v < 0) { S.next = 8; return; }
    var rc = (R.srForce && RACERS.filter(function (q) { return q.id === R.srForce; })[0]) || pickRacer(Math.random, S.prev, S.n), dir = N.dirAt(v, me.x - N.x[v], me.z - N.z[v]) || [0, -1];
    S.rc = rc; S.prev = rc.id; S.v = v; S.car = srCarAdd(R, rc, N.x[v], N.z[v], Math.atan2(-dir[0], -dir[1])); S.ph = 'offer'; S.t = 0; S.carName = (VSPEC[rc.car] || {}).name || '';
    S.lead = 0; S.myRem = S.hisRem = Infinity; S.said = 0; if (R.srBeam) { R.srBeam.visible = true; R.srBeam.position.set(S.car.x, S.car.y + 17, S.car.z); }
    R.toast('ГОНКА? ' + rc.n.toUpperCase(), '#d8ff3a', 'b'); R.toast(rc.n + ' (' + S.carName.toLowerCase() + '): «' + rc.line + '»', '#e8ffb0');
    R.toast('ставка ' + PROFILE.rub(rc.stake) + ', проиграешь - отдашь ' + PROFILE.rub(Math.round(rc.stake * SR.lossK)), '#e8ffb0'); R.toast('подъедь к нему и притормози', '#e8ffb0'); RA.ping && RA.ping();
    return;
  }
  var c = S.car; if (!c || c.gone) { S.ph = 'idle'; S.next = srNextIn(Math.random); S.car = null; return; }
  S.t += rdt;
  if (S.ph === 'count' || S.ph === 'race') { if (R.ord) R.ord.t0 += rdt; (R.extra || []).forEach(function (e) { if (e.ord) e.ord.t0 += rdt; }); } // заказ подождёт
  if (R.srBeam) { R.srBeam.visible = S.ph === 'offer'; R.srBeam.position.set(c.x, c.y + 17, c.z); }
  if (S.ph === 'offer') {
    c.vx = c.vz = 0;
    var d = Math.hypot(me.x - c.x, me.z - c.z);
    if (!calm || S.t > SR.offerT || c.wreck > 0 || c.sunk) {
      srCarDrop(R, c); S.car = null; S.ph = 'idle'; S.next = srNextIn(Math.random);
      R.toast(!calm ? S.rc.n + ': с хвостом не гоняюсь' : S.rc.n + ' не дождался и уехал', '#aab0bc'); return;
    }
    if (d < SR.acceptR && Math.hypot(me.vx, me.vz) < SR.acceptV && !me.foot && !me.air) {
      var N2 = cityNet(), F = new Float32Array(N2.N), v0 = N2.nearest(c.x, c.z, N2.okMain, 120); if (v0 < 0) { srEnd(R, S, 'ГОНКИ НЕ БУДЕТ', '#aab0bc', 0); return; }
      N2.field(v0, F, SR.maxD + 80);
      var fv = pickFinish(N2, F, Math.random, SR.minD, SR.maxD, c.x, c.z); if (fv < 0) fv = pickFinish(N2, F, Math.random, 400, SR.maxD + 60);
      if (fv < 0) { srEnd(R, S, 'НЕКУДА ГНАТЬ - ' + S.rc.n.toUpperCase() + ' УЕХАЛ', '#aab0bc', 0); return; }
      S.fin = [N2.x[fv], N2.z[fv]]; S.finSp = [S.fin[0], S.fin[1], rwBaseY(S.fin[0], S.fin[1])]; S.Ff = N2.field(fv, new Float32Array(N2.N), 3000); S.len = Math.max(1, F[fv]);
      srGrid(R, S, c); // на старт - рядом, носом туда же, куда Жига
      S.ph = 'count'; S.t = 0; S.cnt = 3; S.sx = me.x; S.sz = me.z; S.n++; S.path = srPath(N2, S.Ff, me.x, me.z, S.path); S.myRem = S.len; S.lead = 0;
      R.toast('3', '#d8ff3a', 'b'); R.toast('финиш - по маяку, ' + Math.round(S.len / 10) * 10 + ' м', '#e8ffb0'); RA.ping && RA.ping();
    }
    return;
  }
  if (S.ph === 'count') {
    c.vx = c.vz = 0;
    if (me.foot || me.wreck > 0 || me.sunk) { srEnd(R, S, 'ГОНКА ОТМЕНЕНА', '#aab0bc', 0); srSay(R, S, 'так не гоняются'); return; }
    me.x = S.sx; me.z = S.sz; me.vx = me.vz = 0; // на старте держим: газуй сколько хочешь, тронешься на «ПОЕХАЛИ!»
    var k = 3 - Math.floor(S.t); if (k !== S.cnt) { S.cnt = k; if (k > 0) { R.toast(String(k), '#d8ff3a', 'b'); RA.ping && RA.ping(); } else { S.ph = 'race'; S.t = 0; S.upd = 0; R.toast('ПОЕХАЛИ!', '#12A150', 'b'); Snd.whoosh(); hap('light'); } }
    return;
  }
  if (S.ph === 'race') {
    var N3 = cityNet(), fx = S.fin[0], fz = S.fin[1]; S.upd -= rdt;
    if (S.upd <= 0) {
      S.upd = 0.4; S.myRem = srRemain(N3, S.Ff, me.x, me.z); S.hisRem = srRemain(N3, S.Ff, c.x, c.z);
      var ld = srLead(S.myRem, S.hisRem), was = S.lead, bd = srBand(ld); S.lead = ld; c.spK = S.rc.spK * bd[0]; c.srVK = S.rc.vK * bd[1];
      S.path = srPath(N3, S.Ff, me.x, me.z, S.path); // маршрут на миникарте
      if (S.t > 4 && was > 15 && ld < -15 && S.said < 3) { S.said++; srSay(R, S, S.rc.pass); } // обогнал Жигу
      else if (S.t > 4 && was < -15 && ld > 15 && S.said < 3) { S.said++; R.toast('ОБОШЁЛ ' + S.rc.n.toUpperCase(), '#d8ff3a'); playEvent(R, 'near'); }
      // застрял: пока Жига не видит (или застрял совсем) - переставить на пару вершин дальше по маршруту (иначе водитель-бот ждёт эвакуатор)
      var seen = Math.hypot(c.x - me.x, c.z - me.z) < 90 && rwLOS(c.x, 2, c.z, me.x, me.y + 1, me.z);
      if (c.srU.stuckN >= 3 && (!seen || c.srU.stuckN >= 6)) {
        var w = N3.nearest(c.x, c.z, N3.okMain, 80), w1 = w >= 0 ? N3.next(S.Ff, w, -1) : -1, w2 = w1 >= 0 ? N3.next(S.Ff, w1, w) : -1, w3 = w2 >= 0 ? N3.next(S.Ff, w2, w1) : -1;
        if (w2 >= 0 && !rwInWater(N3.x[w2], N3.z[w2])) {
          c.x = N3.x[w2]; c.z = N3.z[w2]; c.y = rwGroundH(c.x, c.z, 4); c.vx = c.vz = 0; c.w = 0; c.fly = 0; c.air = false;
          var tx = w3 >= 0 ? N3.x[w3] : fx, tz = w3 >= 0 ? N3.z[w3] : fz; c.a = Math.atan2(-(tx - c.x), -(tz - c.z)); c.srU = unitState();
        } else c.srU.stuckN = 0;
      }
    }
    if (Math.hypot(me.x - fx, me.z - fz) < SR.finR && !me.foot) { srEnd(R, S, 'ОБОГНАЛ ' + S.rc.n.toUpperCase() + ' · +' + PROFILE.rub(S.rc.stake), '#12A150', 1); srSay(R, S, S.rc.lose); return; }
    if (Math.hypot(c.x - fx, c.z - fz) < SR.finR) { srEnd(R, S, S.rc.n.toUpperCase() + ' ПЕРВЫЙ', '#D9261C', -1); srSay(R, S, S.rc.win); return; }
    if (c.sunk) { srEnd(R, S, S.rc.n.toUpperCase() + ' НЫРНУЛ · +' + PROFILE.rub(S.rc.stake), '#12A150', 1); return; }
    if (c.wreck > 0) { srEnd(R, S, S.rc.n.toUpperCase() + ' РАЗБИЛСЯ · +' + PROFILE.rub(S.rc.stake), '#12A150', 1); return; }
    if (S.t > SR.maxT) { srEnd(R, S, 'НИЧЬЯ', '#aab0bc', 0); srSay(R, S, 'долго, мне на смену'); return; }
    return;
  }
  if (S.ph === 'done') { if ((S.doneT -= rdt) <= 0) { srCarDrop(R, c); S.car = null; S.ph = 'idle'; } }
}
function streetAI(R, car, dt) {
  var S = R.sr, stop = { gas: 0, brake: 1, steer: 0, hb: false, nitro: false };
  if (!S || S.car !== car || R.frozen || R.ended) return stop;
  if (S.ph === 'done') return { gas: 0.4, brake: 0, steer: 0, hb: false, nitro: false }; // проехал финиш - катится дальше
  if (S.ph !== 'race') return stop;
  var f = S.fin, dx = f[0] - car.x, dz = f[1] - car.z, d = Math.hypot(dx, dz) || 1;
  // цель «едет» от гонщика к финишу - водитель не тормозит у точки, а проходит её на скорости
  var ctx = { net: cityNet(), fChase: S.Ff, fIcpt: null, iD: 0, fZone: null, P: { x: f[0], z: f[1], vx: dx / d * 8, vz: dz / d * 8, a: 0 }, zone: { x: f[0], z: f[1], r: 10 }, t: R.t, dt: dt, clear: rwClear, vK: car.srVK || 1 };
  var inp = policeDrive(car, car.srU, 'chase', ctx);
  inp.nitro = d > 70 && Math.abs(inp.steer || 0) < 0.25 && Math.hypot(car.vx, car.vz) > 12 && S.t > 2;
  inp.ram = false;
  return inp;
}
/* этап 7.4: заначки Гегича (play/stash.js) - 24 места в тупиках дворовых проездов и в садах, подальше от больших улиц; места считаются из
   карты одним способом (зерно), найденные - PROF.stash (облако). Пакет с заначкой - один вызов на все (экземпляры, найденные - нулевой масштаб),
   рядом искрит. Подсказка раз в ~2 мин (без погони и гонки): Вася - «где-то у <улица>», на миникарте жёлтый круг 70 м, на рулетке метка. */
function stashCands() {
  var S = RW.spb, out = [], R0 = S.R - 70;
  S.minor.forEach(function (r) { var P = r.pts; if (P.length < 2) return; [P[0], P[P.length - 1]].forEach(function (p) { if (Math.hypot(p[0], p[1]) < R0) out.push({ x: p[0], z: p[1], k: 'yard' }); }); });
  (S.paths || []).forEach(function (poly) { (poly[0] || []).forEach(function (p, i) { if (i % 3 === 0 && Math.hypot(p[0], p[1]) < R0) out.push({ x: p[0], z: p[1], k: 'park' }); }); });
  return out;
}
function stashOk(x, z) { // не в воде и не в доме, до большой улицы дальше 16 м (во дворе или в саду)
  if (rwInWater(x, z) || rwInBuilding(x, z, 1)) return false;
  for (var k = 0; k < 10; k++) { var a = k / 10 * Math.PI * 2, qx = x + Math.cos(a) * 16, qz = z + Math.sin(a) * 16; if (spbOnRoad(RW, qx, qz) && !rwInWater(qx, qz)) return false; }
  return true;
}
function stashList() {
  if (!RW.spb) return [];
  if (!RW.stash) { RW.stash = pickStashes(stashCands(), STASH_N, 7744, stashOk, 230); RW.stash.forEach(function (s) { s.y = rwBaseY(s.x, s.z); }); }
  return RW.stash;
}
function stashMesh(R, L) {
  if (R.stashM) return R.stashM;
  var g = geoMerge([{ geo: new THREE.BoxGeometry(0.62, 0.7, 0.42), y: 0.35 }, { geo: new THREE.TorusGeometry(0.15, 0.035, 6, 12, Math.PI), y: 0.7 }, { geo: new THREE.BoxGeometry(0.66, 0.08, 0.46), y: 0.5 }]); // пакет: тело, ручка, полоска
  var m = new THREE.MeshStandardMaterial({ color: '#ffd84a', emissive: '#ffb020', emissiveIntensity: PBR ? 0.9 : 0.6, roughness: 0.55 });
  var im = new THREE.InstancedMesh(g, m, Math.max(1, L.length)); im.frustumCulled = false; im.userData.dyn = true; im.name = 'stash'; R.scene.add(im);
  return (R.stashM = im);
}
function stashPlace(R, now) {
  var S = R.stz, M = R.stashM, Mx = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), Sc = new THREE.Vector3(), E = new THREE.Euler();
  S.list.forEach(function (s, i) {
    if (S.found.has(s.id)) Sc.set(0, 0, 0); else Sc.set(1.25, 1.25, 1.25);
    E.set(0, now * 1.3 + i, 0); Q.setFromEuler(E); P.set(s.x, s.y + 0.15 + Math.sin(now * 2 + i) * 0.08, s.z); Mx.compose(P, Q, Sc); M.setMatrixAt(i, Mx);
  });
  M.instanceMatrix.needsUpdate = true;
}
function stashStart(R) {
  var L = stashList(); if (!L.length) { R.stz = null; return; }
  var F = foundSet(PROFILE.PROF.stash);
  R.stz = { list: L, found: F, total0: F.size, n: 0, money: 0, hintT: 50, hint: null, sparkT: 0, placeT: 0 }; R.stRes = { n: 0, money: 0, total: F.size };
  stashMesh(R, L).visible = true; stashPlace(R, 0);
}
function stashStop(R) { if (R.stashM) R.stashM.visible = false; R.stz = null; }
function stashTick(R, dt) {
  var S = R.stz, me = R.me; if (!S || R.ended) return;
  var now = R.t;
  if ((S.placeT -= dt) <= 0) { S.placeT = 1 / 20; stashPlace(R, now); } // покачивание - 20 раз в секунду хватает
  // нашёл: подъехал или подошёл ближе 4 м
  for (var i = 0; i < S.list.length; i++) {
    var s = S.list[i]; if (S.found.has(s.id)) continue;
    var d = Math.hypot(me.x - s.x, me.z - s.z);
    if (d < 50 && (S.sparkT -= dt / S.list.length) <= 0) { S.sparkT = 0.5; R.fx.emit('spark', s.x, s.y + 1.1, s.z, '#ffe14a', 3, 1.4, 0.7, 1.5); }
    if (d < 4 && Math.abs(me.y - s.y) < 2.5 && !R.frozen) { stashGot(R, S, s); break; }
  }
  // подсказка
  if (S.hint && (S.hint.t -= dt) <= 0 || (S.hint && S.found.has(S.hint.id))) S.hint = null;
  if (!S.hint && (S.hintT -= dt) <= 0) {
    S.hintT = 100 + Math.random() * 40;
    var calm = !R.city || R.city.W.state === 'calm', busy = R.sr && R.sr.ph !== 'idle';
    if (calm && !busy && !R.onb && S.found.size < S.list.length) {
      var h = nearestHidden(S.list, S.found, me.x, me.z, 140);
      if (h) { S.hint = hintCircle(h, Math.random, 70); S.hint.t = 75; var st = raceStreetAt(S.hint.x, S.hint.z); R.toast('Вася: заначка ' + (st ? 'у «' + shortStreet(st) + '»' : 'где-то рядом'), '#ffe14a'); R.toast('где-то в жёлтом круге на миникарте', '#fff1b0'); RA.ping && RA.ping(); }
    }
  }
}
function stashGot(R, S, s) {
  var it = s.it, me = R.me;
  S.found.add(s.id); var total = PROFILE.stashFound(s.id); S.n++; S.money += it.pay; R.earn = (R.earn || 0) + it.pay; coopEv(R, 'stash', it.pay);
  R.stRes = { n: S.n, money: S.money, total: total };
  if (it.fx === 'fix') { me.hp = Math.min(100, me.hp + 40); if (!me.foot && me.hp > 70) carRepair(me); }
  else if (it.fx === 'hp') me.hp = Math.min(100, me.hp + (me.foot ? 60 : 25));
  else if (it.fx === 'nitro') me.nitro = 1;
  else if (it.fx === 'ammo' && R.gun) R.gun.res = Math.min(144, (R.gun.res || 0) + 48);
  R.toast('ЗАНАЧКА ' + total + '/' + S.list.length, '#ffe14a', 'b'); R.toast(it.t + ' · +' + PROFILE.rub(it.pay) + ({ fix: ' · ремонт', hp: ' · подкрепился', nitro: ' · нитро', ammo: ' · патроны' }[it.fx] || ''), '#fff1b0');
  Snd.coin(); hap('medium'); R.fx.emit('spark', s.x, s.y + 1, s.z, '#ffe14a', 30, 5, 0.9, 4); playEvent(R, 'stash');
  if (S.hint && S.hint.id === s.id) S.hint = null;
  if (total >= S.list.length && !PROFILE.PROF.stashAll) { PROFILE.PROF.stashAll = 1; PROFILE.save(); R.earn += STASH_ALL; S.money += STASH_ALL; R.stRes.money = S.money; R.toast('ПАКЕТ ПАКЕТОВ! ВСЕ ЗАНАЧКИ · +' + PROFILE.rub(STASH_ALL), '#ffd23f', 'b'); }
  stashPlace(R, R.t);
}
var BQ_VALYA = { sx: 'f', top: 0x8a5a3a, bot: 0x3d4250, shoe: 0x1b1b1e, hair: 0xd0d0d0, skin: 0.08, style: 2, flags: 0 };
function bqBusy(R) { var S = R.bq; return !!(S && (S.ph === 'offer' || S.ph === 'carry')); }
function bqCands() { // места на набережных - один раз на карту (растр воды без разведённых мостов)
  if (RW.bqC) return RW.bqC;
  if (!RW.spb) return (RW.bqC = []);
  RW.bqC = grannySpots(cityNet(), { onRoad: function (x, z) { return spbOnRoad(RW, x, z); }, inWater: function (x, z) { return spbInWater(RW, x, z); }, inBld: function (x, z) { return spbRoofH(RW, x, z) > 3; } }, RW.spb.R - 90, BQ.spacing);
  return RW.bqC;
}
function bqSidewalk(x, z) { // тротуар у точки заказа (она на краю полосы): Валя - на 0,8 м за бордюром, лицом к дороге
  for (var s = 0.5; s <= 9; s += 0.5) for (var k = 0; k < 12; k++) {
    var a = k / 12 * Math.PI * 2, dx = Math.cos(a), dz = Math.sin(a), qx = x + dx * s, qz = z + dz * s;
    if (spbOnRoad(RW, qx, qz) || rwInWater(qx, qz) || rwInBuilding(qx, qz, 1)) continue;
    var px = qx + dx * 0.8, pz = qz + dz * 0.8; if (spbOnRoad(RW, px, pz) || rwInWater(px, pz) || rwInBuilding(px, pz, 1)) { px = qx; pz = qz; }
    return [px, pz, Math.atan2(dx, dz)];
  }
  return [x, z, 0];
}
function questBeam(R, col) { // столб света над точкой (как маяк заказа): материал - как у маяка, шейдер уже собран
  var bm = null; R.beacon.traverse(function (o) { if (!bm && o.isMesh && o.material && o.material.map && o.material.blending === THREE.AdditiveBlending) bm = o.material; });
  var b = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 34, 16, 1, true), new THREE.MeshBasicMaterial({ map: bm && bm.map, color: col, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
  b.visible = false; b.userData.dyn = true; R.scene.add(b); return b;
}
function bqStallMesh(R) { // столик: клеёнка, эмалированный таз с горкой корюшки, рыбки на газете, ведро; картонка «КОРЮШКА» - на краю столика
  if (R.bqStall) return R.bqStall;
  var mb = new MB(), Tb = vmt('#d9dccf', 0.6, 0.05), Lg = vmt('#3a3d44', 0.45, 0.6), Bs = vmt('#2f67b5', 0.3, 0.1), Bi = vmt('#e9ecef', 0.3, 0.05), Fs = vmt('#c3ccd0', 0.28, 0.7), Fb = vmt('#7d958e', 0.35, 0.5), Np = vmt('#e6dfcb', 0.9, 0), Bk = vmt('#9aa1a6', 0.35, 0.75), f;
  vbox(mb, Tb, 0, 0, 0.76, -0.7, 1.0, 0.035, 0.6, 0.008);
  for (var i = -1; i <= 1; i += 2) for (var j = -1; j <= 1; j += 2) vcyl(mb, Lg, 0, vT(i * 0.44, 0.38, -0.7 + j * 0.25), 0.014, 0.014, 0.76, 6);
  vcyl(mb, Bs, 0, vT(-0.2, 0.855, -0.7), 0.29, 0.2, 0.15, 20, true);
  vcyl(mb, Bi, 0, vT(-0.2, 0.855, -0.7), 0.285, 0.195, 0.148, 20, true, 0, 0, true);
  vcyl(mb, Bi, 0, vT(-0.2, 0.785, -0.7), 0.195, 0.195, 0.006, 20);
  vtor(mb, Bi, 0, vT(-0.2, 0.93, -0.7, Math.PI / 2, 0, 0), 0.29, 0.012, 0, 6, 24);
  vsph(mb, Fs, 0, vT(-0.2, 0.86, -0.7, 0, 0, 0, 1, 0.38, 1), 0.25, 16, 8, 0, Math.PI / 2);
  for (f = 0; f < 7; f++) { var an = f * 2.4, rr = 0.05 + (f % 3) * 0.06; vsph(mb, f % 2 ? Fb : Fs, 0, vT(-0.2 + Math.cos(an) * rr, 0.95 - rr * 0.3, -0.7 + Math.sin(an) * rr, 0, an, 0.1, 0.085, 0.02, 0.028), 1, 8, 5); }
  vbox(mb, Np, 0, 0.24, 0.781, -0.72, 0.4, 0.005, 0.3, 0);
  for (f = 0; f < 5; f++) vsph(mb, f === 2 ? Fb : Fs, 0, vT(0.24, 0.797, -0.82 + f * 0.05, 0, 0.12 * (f - 2), 0, 0.09, 0.016, 0.024), 1, 8, 5);
  vcyl(mb, Bk, 0, vT(0.74, 0.17, -0.38), 0.15, 0.12, 0.34, 14, true); vcyl(mb, Bk, 0, vT(0.74, 0.17, -0.38), 0.146, 0.116, 0.338, 14, true, 0, 0, true);
  vcyl(mb, Bk, 0, vT(0.74, 0.005, -0.38), 0.12, 0.12, 0.01, 14); vtor(mb, Lg, 0, vT(0.74, 0.34, -0.38, 0, 0, 0), 0.15, 0.006, Math.PI, 4, 12);
  var body = new THREE.Mesh(mb.build(), carM().body); body.castShadow = !!QL.Q.p.detailShadows; body.receiveShadow = true;
  var tex = canvasTex(512, 224, function (c, W, H) {
    c.fillStyle = '#a8814f'; c.fillRect(0, 0, W, H); c.fillStyle = 'rgba(70,45,20,0.18)'; for (var q = 0; q < W; q += 14) c.fillRect(q, 0, 5, H); // картон
    c.strokeStyle = 'rgba(230,225,200,0.55)'; c.lineWidth = 16; c.beginPath(); c.moveTo(-10, 30); c.lineTo(80, -10); c.moveTo(W - 80, -10); c.lineTo(W + 10, 30); c.stroke(); // скотч по углам
    c.fillStyle = '#1d140b'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.save(); c.translate(W / 2, 94); c.rotate(-0.035); c.font = '700 104px Caveat, cursive'; c.fillText('КОРЮШКА', 0, 0); c.restore();
    c.font = '700 44px Caveat, cursive'; c.fillText('свежая! пахнет огурцом', W / 2, 182);
  });
  var sg = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.37), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }));
  sg.position.set(0, 0.515, -1.025); sg.rotation.set(0, Math.PI, 0); // чуть ниже края столешницы - видна щель, тень от угла не съедает надпись
  var g = new THREE.Group(); g.add(body); g.add(sg); g.visible = false; g.name = 'babushka'; [g, body, sg].forEach(function (o) { o.userData.dyn = true; });
  R.scene.add(g); return (R.bqStall = g);
}
function bqStallAt(R, G) { var M = bqStallMesh(R); M.position.set(G.x, G.y, G.z); M.rotation.set(0, G.a, 0); M.visible = true; }
function bqBeamAt(R, p) { if (!R.bqBeam) R.bqBeam = questBeam(R, '#3aa8ff'); R.bqBeam.position.set(p.x, p.y + 17, p.z); R.bqBeam.visible = true; }
function bqHide(R) { if (R.bqStall) R.bqStall.visible = false; if (R.bqBeam) R.bqBeam.visible = false; }
function bqInView(R, p) { // видно ли место (чтобы бабушка не пропадала на глазах)
  if (!p || Math.hypot(p.x - R.cam.position.x, p.z - R.cam.position.z) > 90) return false;
  BQV.set(p.x, p.y + 1, p.z).project(R.cam); return BQV.z < 1 && Math.abs(BQV.x) < 1.15 && Math.abs(BQV.y) < 1.15;
}
function bqStart(R) { R.bq = { ph: 'idle', next: BQ.first, n: 0, got: 0, fresh: 0, money: 0, t: 0, g: null, s: null }; R.bqRes = null; }
function bqStop(R) { bqHide(R); R.bq = null; }
function bqGone(R, S, txt, clip) { R.toast(txt, '#aab0bc'); if (S.g) pplNpcClip(S.g, clip || 'no'); S.ph = 'gone'; S.t = 0; if (R.bqBeam) R.bqBeam.visible = false; }
function bqIdle(R, S) { S.g = S.s = null; bqHide(R); S.ph = 'idle'; S.t = 0; S.next = bqNextIn(Math.random); }
function bqTick(R, dt) {
  var S = R.bq, me = R.me; if (!S || R.ended || !R.city) return;
  var rdt = R.rdt || dt, calm = R.city.W.state === 'calm';
  if (S.g) pplNpcAnim(S.g, rdt, 0); if (S.s) pplNpcAnim(S.s, rdt, 0);
  if (S.ph === 'idle') {
    if (R.frozen || me.foot || !calm || (R.sr && R.sr.ph !== 'idle') || R.onb || R.mode !== 'city') return;
    if ((S.next -= dt) > 0 && !R.bqForce) return;
    var C = bqCands(), hx = me.vx || -Math.sin(me.a), hz = me.vz || -Math.cos(me.a), i = pickGranny(C, me.x, me.z, hx, hz, Math.random);
    if (i < 0) { S.next = 10; return; }
    var c = C[i]; R.bqForce = false;
    S.g = { x: c.x, z: c.z, y: rwBaseY(c.x, c.z), a: Math.atan2(c.dx, c.dz), dx: c.dx, dz: c.dz, v: c.v }; pplNpcClip(S.g, 'talk');
    S.s = null; S.ph = 'offer'; S.t = 0; S.gst = raceStreetAt(c.x, c.z);
    bqStallAt(R, S.g); bqBeamAt(R, S.g);
    R.toast('БАБУШКА С КОРЮШКОЙ', '#4fd2ff', 'b'); R.toast(GRANNY.n + ': «' + bqLine('call') + '»', '#bfefff');
    R.toast('подъедь к ней и притормози' + (S.gst ? ' · ' + shortStreet(S.gst) : ''), '#bfefff'); RA.ping && RA.ping();
    return;
  }
  S.t += rdt;
  if (S.ph === 'offer') {
    var G = S.g, d = Math.hypot(me.x - G.x, me.z - G.z), sp = Math.hypot(me.vx || 0, me.vz || 0);
    pplNpcClip(G, d < 45 ? 'talk' : 'idle'); if (R.bqBeam) R.bqBeam.visible = d > 25; // вблизи столб не нужен (и красит бабушку)
    if (!calm) { bqGone(R, S, GRANNY.n + ': «' + bqLine('cops') + '»', 'scared'); return; }
    if (S.t > BQ.offerT) { bqGone(R, S, bqLine('gone'), 'no'); return; }
    if (d < BQ.rudeR && sp > BQ.rudeV && !me.foot) { bqGone(R, S, GRANNY.n + ': «' + bqLine('rude') + '»', 'scared'); cityOffense(R, 'ped'); hap('heavy'); R.fx.emit('spark', G.x - G.dx * 0.7, G.y + 0.9, G.z - G.dz * 0.7, '#c3ccd0', 18, 4, 0.7, 2); return; } // корюшка - по всей набережной
    if (d < BQ.acceptR && sp < BQ.acceptV && !me.air && Math.abs(me.y - G.y) < 2.5) bqAccept(R, S);
    return;
  }
  if (S.ph === 'gone') { if (S.t > 2.5 && (!bqInView(R, S.g) || S.t > 14)) bqIdle(R, S); return; }
  if (S.ph === 'carry') {
    var Sv = S.s, left = S.T - (R.t - S.t0), N = cityNet();
    if (S.g && S.t > 3 && Math.hypot(me.x - S.g.x, me.z - S.g.z) > BQ.hideD && !bqInView(R, S.g)) { S.g = null; if (R.bqStall) R.bqStall.visible = false; }
    if (left < BQ.warn && left > 0 && !S.warned) { S.warned = 1; R.toast(bqLine('warn'), '#ffd27a'); }
    if (left < 0 && !S.stale) { S.stale = 1; R.toast(bqLine('stale'), '#ff8a6a'); }
    if (S.smellT > 0 && (S.smellT -= rdt) <= 0 && left > 10) R.toast(bqLine('smell'), '#c77dff');
    if ((S.fieldT -= rdt) <= 0) { S.fieldT = 4; N.field(Sv.v, S.Ff, 4000); } // мосты разводят - путь на миникарте пересчитать
    if ((S.pathT -= rdt) <= 0) { S.pathT = 0.5; S.path = srPath(N, S.Ff, me.x, me.z, S.path); }
    var dS = Math.hypot(me.x - Sv.x, me.z - Sv.z); if (R.bqBeam) R.bqBeam.visible = dS > 25;
    if (dS < BQ.finR && Math.abs(me.y - Sv.y) < 2.5 && !me.air) bqDeliver(R, S, left);
    return;
  }
  if (S.ph === 'done') { if (S.t > BQ.doneT && (!bqInView(R, S.s) || S.t > 12)) bqIdle(R, S); }
}
function bqAccept(R, S) {
  var N = cityNet(), G = S.g, cur = R.pkSpot(), vg = N.nearest(G.x, G.z, N.okMain, 120);
  var F = S.Ff || (S.Ff = new Float32Array(N.N)), L = vg < 0 ? [] : sisterOrder(RW.spots, G.x, G.z, Math.random, rwInWater, function (i) { var q = RW.spots[i]; return Math.hypot(q[0] - cur[0], q[1] - cur[1]) < 80; });
  for (var k = 0; k < L.length && k < 8; k++) {
    var q = RW.spots[L[k]], v = N.nearest(q[0], q[1], N.okMain, 60); if (v < 0) continue;
    N.field(v, F, 4000); if (!isFinite(F[vg])) continue;
    var P = bqSidewalk(q[0], q[1]), st = raceStreetAt(P[0], P[1]);
    S.s = { x: P[0], z: P[1], y: rwBaseY(P[0], P[1]), a: P[2], v: v }; pplNpcClip(S.s, 'look');
    S.road = F[vg] + Math.hypot(G.x - N.x[vg], G.z - N.z[vg]) + Math.hypot(q[0] - N.x[v], q[1] - N.z[v]);
    S.T = bqTime(S.road); S.t0 = R.t; S.dents = 0; S.dentT = -9; S.warned = S.stale = 0; S.smellT = 14 + Math.random() * 18;
    S.ph = 'carry'; S.t = 0; S.n++; S.fieldT = 4; S.pathT = 0; S.addr = st ? shortStreet(st) : 'к Вале';
    pplNpcClip(G, 'cheer'); bqBeamAt(R, S.s);
    R.toast('КОРЮШКА В БАГАЖНИКЕ', '#4fd2ff', 'b'); R.toast(GRANNY.n + ': «' + bqLine('ask') + '»', '#bfefff');
    R.toast('сестра ' + GRANNY.s + (st ? ', ' + S.addr : '') + ' · срок ' + (S.T / 60 | 0) + ':' + ('0' + S.T % 60).slice(-2), '#bfefff'); Snd.whoosh(); hap('light');
    return;
  }
  bqGone(R, S, GRANNY.n + ': «Ой, Валька на даче... в другой раз»', 'no');
}
function bqDeliver(R, S, left) {
  var me = R.me, pay = bqPay(S.road, left, S.dents), fresh = left >= 0;
  R.earn = (R.earn || 0) + pay; S.got++; S.money += pay; if (fresh) S.fresh++; coopEv(R, 'bq', pay);
  R.bqRes = { n: S.got, fresh: S.fresh, money: S.money };
  if (fresh) { me.hp = Math.min(100, me.hp + BQ.pies); if (!me.foot && me.hp > 70) carRepair(me); playEvent(R, 'koryushka'); }
  R.toast((fresh ? 'ВАЛЯ ДОВОЛЬНА' : 'КОРЮШКА ПОДВЯЛА') + ' · +' + PROFILE.rub(pay), fresh ? '#12A150' : '#ffd27a', 'b');
  R.toast(GRANNY.s + ': «' + bqLine(fresh ? 'fresh' : 'late') + '»', '#bfefff');
  if (fresh) R.toast('пирожки с капустой · ремонт +' + BQ.pies, '#bfefff');
  Snd.coin(); hap('medium'); R.fx.emit('spark', S.s.x, S.s.y + 1.2, S.s.z, '#4fd2ff', 30, 5, 0.9, 4);
  pplNpcClip(S.s, 'cheer'); S.ph = 'done'; S.t = 0; if (R.bqBeam) R.bqBeam.visible = false;
}
function bqPeople(R, C) { // бабушка и Валя - в общей толпе (первыми, чтобы им хватило места)
  var S = R.bq; if (!S) return;
  if (S.g) C.add({ x: S.g.x, y: S.g.y, z: S.g.z, yaw: S.g.a, look: BQ_ZINA, clip: S.g.clip, t: S.g.at, clip2: S.g.clip2, t2: S.g.t2, w2: S.g.w2 });
  if (S.s) C.add({ x: S.s.x, y: S.s.y, z: S.s.z, yaw: S.s.a, look: BQ_VALYA, clip: S.s.clip, t: S.s.at, clip2: S.s.clip2, t2: S.s.t2, w2: S.s.w2 });
}
/* перекраска своей машины: основная краска - вершины с признаком pbr.z = 1 (мойка в «Свободном городе», позже - гараж) */
function carRepaint(M, hex) {
  if (!M || !M.bodyMesh) return; var g = M.bodyMesh.geometry, col = g.attributes.color, pb = g.attributes.pbr; if (!col || !pb) return;
  var c = new THREE.Color(hex); for (var i = 0; i < pb.count; i++) if (pb.getZ(i) > 0.75) col.setXYZ(i, c.r, c.g, c.b);
  col.needsUpdate = true; M.paint = hex;
}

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
var CLOUD = { store: null, meta: null, h: '', busy: false, lastPush: 0, state: 'off', pulls: 0, pushes: 0 };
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
function cloudTick(now) {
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
    BOOT_ROOM = '';
    try { raceRejoin(rj); return; } catch (e) { if (window.console) console.error(e); try { if (RACE.active) RACE.stop(); } catch (e2) {} netReset(); $('lobby').classList.add('hidden'); $('menu').classList.remove('hidden'); Game.screen = 'menu'; }
  }
  if (BOOT_ROOM) { var c = BOOT_ROOM; BOOT_ROOM = ''; $('onlineBtn').click(); $('codeIn').value = c; lobbyJoin(); }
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
function settingsOpen(ctx) {
  var s = $('settings'); s.setAttribute('data-ctx', ctx);
  $('setTitle').textContent = ctx === 'pause' ? 'ПАУЗА' : 'НАСТРОЙКИ';
  $('setNote').textContent = ctx === 'pause' ? (RACE.coop ? 'город не ждёт: друзья катаются дальше. Сдать смену - деньги в карман' : RACE.mode === 'city' ? 'город стоит, пока ты здесь. Сдать смену - деньги в карман' : (RACE.solo ? 'гонка стоит, пока ты здесь' : 'в онлайне игра не стоит - полиция едет дальше')) : 'графика, звук, управление и подсказки';
  $('pQuit').textContent = ctx === 'pause' && RACE.sbx ? 'ЗАКОНЧИТЬ И ЗАБРАТЬ ₽' : ctx === 'pause' && RACE.mode === 'city' ? 'СДАТЬ СМЕНУ' : (ctx === 'pause' && RACE.mode === 'rally' ? 'СОЙТИ С ДИСТАНЦИИ' : 'ВЫЙТИ В МЕНЮ');
  s.classList.remove('hidden'); renderSettings(); settingsRender();
}
var PAUSE = { on: false };
function pauseOpen() {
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
var GAR3D = { cur: null, id: '', key: '', cache: {}, order: [], room: null, hero: null, t: 0 };
function garRoom() {
  if (GAR3D.room) return GAR3D.room;
  var tx = PBR && TEX_READY && TEX.concrete && TEX.concrete.a ? { floor: TEX.concrete.a, wall: TEX.plaster && TEX.plaster.a } : null;
  GAR3D.room = buildGarage({ pbr: PBR, shadows: !!QL.Q.p.shadows, env: PBR ? scene.environment : null, tex: tx, glow: GLOW });
  if (PPL.ready) { try { var h = GAR3D.hero = pplHero('gegich'); h.gun = false; h.root.position.set(2.55, 0, -3.35); h.root.rotation.y = 0.35; h.root.scale.setScalar(1.02); GAR3D.room.scene.add(h.root); heroLook(h, PROFILE.PROF.gar.look); } catch (e) { GAR3D.hero = null; } }
  return GAR3D.room;
}
/** образ Гегича на герое (пешком, в меню, в гараже) */
/** 9.2: друг / другой игрок - модель по номеру (одинаково у всех в комнате) */
function palModel(id) { var s = 0, t = String(id || ''); for (var i = 0; i < t.length; i++) s = (s * 31 + t.charCodeAt(i)) >>> 0; return PAL_MODELS[s % PAL_MODELS.length]; }
function heroLook(h, id) { if (!h || !h.setLook) return; var L = cosItem('o', id || 'classic'); h.setLook(L.top, L.bot, L.shoe); }
/** модель машины для гаража и гонки: Гегич за рулём, всё купленное на ней */
function garModel(id, cos, look) {
  var pol = id === 'vesta' || id === 'uaz' || id === 'omon', shop = !!SHOP_BY[id];
  var o = Object.assign({ driver: shop ? 'gegich' : (pol ? 'cop' : 'civ'), police: pol }, shop ? modelOpts(id, cos, look) : {});
  return makeCarModel(id, o);
}
function carDispose(M) {
  if (!M) return; if (M.root.parent) M.root.parent.remove(M.root);
  [M.bodyMesh, M.emMesh, M.glassMesh, M.decMesh].forEach(function (ms) { if (ms) ms.geometry.dispose(); });
  [M.mats[0] && M.mats[0].m, M.emM, M.glM].forEach(function (m) { if (m) m.dispose(); });
}
/* ---------- этап 5.3: машина Гегича в гонке ----------
   Соло: машина из гаража (прокачка - в spec0, роль - в perk). Онлайн: стоковая Жига (прокачка не решает), но с внешним
   видом игрока; вид уходит в сеть полем lk сообщения rs (старая версия его не читает и видит обычную Жигу). */
function carWrecked(id) { var n = (VSPEC[id] || VSPEC.zhiga).n, g = { uazC: 'Й', merc: 'Й', paz: 'Й', sport: 'Й', kamaz: 'Й', taxi: 'О' }[id]; return id && id !== 'zhiga' ? n + (g === 'Й' ? ' РАЗБИТ' : (g === 'О' ? ' РАЗБИТО' : ' РАЗБИТА')) : 'ЖИГА РАЗБИТА'; }
/* ---------- этап 5.4: погода - ночь, белые ночи, дождь (по зерну гонки: у всех в комнате одинаково) ----------
   Белые ночи: небо светлое (сиреневое с персиковым низом), туман светлее и дальше, меньше окон горит.
   Дождь: косые струи вокруг камеры (одна линия на каплю, движение - в шейдере), туман ближе, отражения огней ярче;
   в одиночной игре на мокром асфальте шины держат на 10% хуже. */
var SKYL = { // этап 7.3: дальние кварталы (окна, дымка), неон, дымка у фонарей - по погоде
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
function skyCube(t) {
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
function raceWeather(R) {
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
function sunDiskMesh() {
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
function bridgePrep(R) {
  var S = RW.spans || []; if (!S.length) return;
  var unit = new THREE.BoxGeometry(1, 1, 1), lamp = new THREE.SphereGeometry(0.16, 10, 8), dm = mat('#55585f'), rm = mat('#2b2d35'), lm = new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 0.25, 0.2), toneMapped: false });
  // у каждого моста свои меши: дальние мосты отсекаются по камере и дальности (вызовов отрисовки - только у видимого)
  R.leaf = S.map(function (sp) {
    var D = new THREE.InstancedMesh(unit, dm, 2), Rr = new THREE.InstancedMesh(unit, rm, 4), Lm = new THREE.InstancedMesh(lamp, lm, 4), bs = new THREE.Sphere(new THREE.Vector3(sp.x, 8, sp.z), sp.L + sp.hw + 6);
    [D, Rr, Lm].forEach(function (m) { m.boundingSphere = bs; m.castShadow = m !== Lm && !!QL.Q.p.shadows; m.receiveShadow = m !== Lm; R.scene.add(m); });
    return { D: D, R: Rr, L: Lm, a: -1, on: -1 };
  });
  R.spanE = null; R.spanCut = S.map(function () { return false; });
  bridgeDraw(R, 0);
}
/* матрицы крыльев: шарнир у конца пролёта, крыло тянется к середине и поднимается на угол sp.a */
function bridgeDraw(R, t) {
  var S = RW.spans || []; if (!R.leaf) return;
  var cam = R.cam ? R.cam.position : null;
  S.forEach(function (sp, i) {
    var M = R.leaf[i], vis = !cam || Math.hypot(cam.x - sp.x, cam.z - sp.z) < 520, on = sp.st !== 'closed' && Math.floor(t * 3) % 2 === 0 ? 1 : 0; // огни на концах крыльев мигают, пока мост разводят
    M.D.visible = M.R.visible = vis; M.L.visible = vis && sp.st !== 'closed';
    if (!vis || (M.a === sp.a && M.on === on)) return;
    M.a = sp.a; M.on = on;
    for (var k = 0; k < 2; k++) {
      var sd = k ? 1 : -1, a = sp.a, ux = -sd * sp.ux, uz = -sd * sp.uz; // направление от шарнира к середине
      BR_P.set(sp.x + sd * sp.ux * sp.L, 0, sp.z + sd * sp.uz * sp.L);
      BR_X.set(ux * Math.cos(a), Math.sin(a), uz * Math.cos(a)); BR_Y.set(-ux * Math.sin(a), Math.cos(a), -uz * Math.sin(a)); BR_Z.crossVectors(BR_X, BR_Y);
      BR_F.makeBasis(BR_X, BR_Y, BR_Z).setPosition(BR_P);
      BR_L.compose(BR_S.set(sp.L / 2, -0.55, 0), BR_Q.identity(), BR_P.set(sp.L + 0.02, 1.1, sp.hw * 2)); BR_M.multiplyMatrices(BR_F, BR_L); M.D.setMatrixAt(k, BR_M);
      for (var q = 0; q < 2; q++) {
        BR_L.compose(BR_S.set(sp.L / 2, 0.5, (q ? 1 : -1) * (sp.hw - 0.12)), BR_Q, BR_P.set(sp.L, 1.0, 0.22)); BR_M.multiplyMatrices(BR_F, BR_L); M.R.setMatrixAt(k * 2 + q, BR_M);
        BR_L.compose(BR_S.set(sp.L - 0.3, 1.15, (q ? 1 : -1) * (sp.hw - 0.12)), BR_Q, BR_P.setScalar(on ? 1 : 0.001)); BR_M.multiplyMatrices(BR_F, BR_L); M.L.setMatrixAt(k * 2 + q, BR_M);
      }
    }
    M.D.instanceMatrix.needsUpdate = M.R.instanceMatrix.needsUpdate = M.L.instanceMatrix.needsUpdate = true;
  });
}
function bridgeTick(R, dt) {
  var S = RW.spans || []; if (!S.length || !R.leaf) return;
  RW.spanOn = !!(R.solo || R.coop) && MAPID === 'spb' && R.mode !== 'rally'; // 7.20: в «Городе вместе» время у всех общее - мосты разводятся одинаково
  spansTick(S, R.t, RW.spanOn);
  var me = R.me;
  S.forEach(function (sp, i) {
    if (sp.prev !== sp.st && sp.prev && !R.frozen) {
      var d = Math.hypot(sp.x - me.x, sp.z - me.z);
      if (sp.st === 'warn' && d < 900) R.toast('РАЗВОДЯТ ' + sp.short + ' · ' + Math.ceil(sp.left) + ' С', '#FF8A1F', 'b');
      else if (sp.st === 'rise' && d < 700) R.toast(sp.short.toLowerCase() + ' разводится - разгонись и перепрыгни', '#ffd23f');
      else if (sp.st === 'closed' && d < 700) R.toast(sp.short.toLowerCase() + ' мост свели', '#d6d9e0');
    }
    // полиция не строит маршрут через разведённый мост (Дейкстра в city.js)
    var cut = sp.st !== 'closed' && sp.st !== 'warn';
    if (R.city && cut !== R.spanCut[i]) { if (!R.spanE) R.spanE = spanEdges(S, RW.gv); cityRoadCut(R.spanE[i], cut); R.spanCut[i] = cut; }
  });
  bridgeDraw(R, R.t);
}
/* машина на крутом крыле сползает вниз; прыжок с крыла и приземление на другой стороне - бонус */
function bridgeCar(R, car, dt) {
  if (!RW.spanOn || car.foot) return;
  if (!car.air) {
    var g = spanGround(RW.spans, car.x, car.z);
    if (g && !g.gap && g.sp.a > 0.32 && g.h > 0.2) { var k = 9.8 * Math.sin(g.sp.a) * dt * 0.8; car.vx += g.side * g.sp.ux * k; car.vz += g.side * g.sp.uz * k; }
  }
}
function bridgeTakeoff(R, car) {
  if (!RW.spanOn || !car.local) return;
  var sp = spanAt(RW.spans, car.x, car.z, 3); if (!sp || sp.a < JUMPA) { car.bj = null; return; }
  car.bj = { sp: sp, side: spanLocal(sp, car.x, car.z).s < 0 ? -1 : 1, x: car.x, z: car.z, a: sp.a };
}
function bridgeLand(R, car, h) {
  var B = car.bj; car.bj = null; if (!B || h < -0.5) return;
  var q = spanLocal(B.sp, car.x, car.z); if ((q.s < 0 ? -1 : 1) === B.side || Math.abs(q.l) > B.sp.hw + 6) return;
  R.bridgeN = (R.bridgeN || 0) + 1; var pay = 1500; R.earn = (R.earn || 0) + pay; R.bridgePay = (R.bridgePay || 0) + pay;
  playEvent(R, 'bridge'); R.toast('+' + PROFILE.rub(pay) + ' · ' + B.sp.short.toLowerCase() + ' позади', '#12A150');
  if (R.city && cityBridgeJump(R, B.x, B.z)) R.toast('ПОГОНЯ ОСТАЛАСЬ НА ТОМ БЕРЕГУ', '#9be564', 'b');
  RA.melody(0.6); hap('heavy');
}
/* ---------- этап 5.4: «Пакетное ралли» - контрольные пункты на время, призрак лучшего заезда ----------
   Маршрут строится по графу улиц через знаковые места (src/play/rally.js), пункты - через ~300 м. Погода - ночь, мосты сведены
   (рекорды честные). Лучший заезд (время, отсечки, призрак) - localStorage 'gegich_rally'. */
var RALLY_NET = null, RALLY_ROUTES = {};
function rallyRecs() { try { return JSON.parse(localStorage.getItem('gegich_rally') || '{}') || {}; } catch (e) { return {}; } }
function rallySaveRec(id, rec) { var all = rallyRecs(); all[id] = rec; try { localStorage.setItem('gegich_rally', JSON.stringify(all)); } catch (e) { /* место кончилось - без призрака */ try { rec.ghost = ''; all[id] = rec; localStorage.setItem('gegich_rally', JSON.stringify(all)); } catch (e2) {} } }
function rallyRoute(id) {
  if (RALLY_ROUTES[id]) return RALLY_ROUTES[id];
  var route = ROUTES.filter(function (r) { return r.id === id; })[0] || ROUTES[0];
  if (!RALLY_NET) RALLY_NET = new RoadNet(RW.gv);
  var path = RW.spb ? routePath(RALLY_NET, RW.spb.places || [], route) : null;
  if (!path) return null;
  return (RALLY_ROUTES[id] = { route: route, path: path, cps: checkpoints(path, route.step) });
}
function rallyStart(R) {
  var RT = rallyRoute(R.rallyId); if (!RT) { R.toast('маршрут не построился', '#ff5a5f'); return; }
  var me = R.me, P = RT.path, k = Math.min(P.length - 1, 3), best = rallyRecs()[RT.route.id] || null;
  me.x = P[0][0]; me.z = P[0][1]; me.y = rwBaseY(me.x, me.z); me.a = Math.atan2(-(P[k][0] - P[0][0]), -(P[k][1] - P[0][1])); me.vx = me.vz = 0;
  var gh = best && best.ghost ? Ghost.unpack(best.ghost) : null, gm = null;
  if (gh && gh.len) {
    var GM = garModel(best.car && SHOP_BY[best.car] ? best.car : 'zhiga', STOCK_COS, 'classic');
    gm = new THREE.Mesh(GM.V.body, new THREE.MeshBasicMaterial({ color: '#8fe3ff', transparent: true, opacity: 0.22, depthWrite: false })); gm.renderOrder = 3; R.scene.add(gm);
    GM.V.glass && GM.V.glass.dispose(); GM.V.em && GM.V.em.dispose(); GM.V.dec && GM.V.dec.dispose();
  }
  R.rally = { RT: RT, run: new RallyRun(RT.route, RT.cps, best), rec: new Ghost(), ghost: gh, gm: gm, t0: -1, best: best, gp: {} };
  R.toast('РАЛЛИ: ' + RT.route.n.toUpperCase(), '#FFD400', 'b');
  R.toast(RT.cps.length + ' пунктов · ' + (best ? 'рекорд ' + fmtT(best.t) + ' - догоняй призрака' : 'первый заезд'), '#ffe9b0');
}
function rallyStop(R) { var L = R.rally; if (L && L.gm) { R.scene.remove(L.gm); L.gm.geometry.dispose(); L.gm.material.dispose(); } }
function rallyTick(R, dt) {
  var L = R.rally, me = R.me; if (!L || R.ended) return;
  if (R.frozen) return;
  if (L.t0 < 0) L.t0 = R.t;
  var t = R.t - L.t0, ev = L.run.tick(t, me.x, me.z);
  L.rec.rec(t, me.x, me.z, me.a);
  if (ev) {
    var dl = ev.delta === null ? '' : ' · ' + fmtD(ev.delta);
    if (ev.e === 'fin') { L.finT = t; Snd.coin(); R.end('gegich', 'rally', true); }
    else { R.toast('КП ' + (ev.i + 1) + '/' + L.RT.cps.length + dl, ev.delta === null ? '#FFD400' : (ev.delta < 0 ? '#12A150' : '#D9261C'), 'b'); Snd.coin(); hap('light'); }
  }
  if (L.gm) { var p = L.ghost.at(t, L.gp); if (p) { L.gm.visible = !p.end; L.gm.position.set(p.x, rwBaseY(p.x, p.z) + 0.02, p.z); L.gm.rotation.y = p.a; } }
}
function rallyResults(R, w, r) {
  var L = R.rally, fin = r === 'rally' && L && L.finT !== undefined, t = fin ? L.finT : (L ? L.run.t : 0), best = L ? L.best : null, record = fin && (!best || t < best.t - 0.01);
  var cpN = L ? L.run.splits.length : 0, pay = rallyPay(cpN, fin, record), kmh = Math.round(R.maxSpd * 3.6), id = L ? L.RT.route.id : R.rallyId;
  if (record) rallySaveRec(id, { t: t, splits: L.run.splits.slice(), ghost: L.rec.pack(), car: R.geg ? R.geg.carId : 'zhiga', date: Date.now() });
  var res = { role: 'gegich', win: fin, solo: true, mode: 'rally', fin: fin, record: record, pk: 0, tasks: 0, kmh: kmh, st: R.st || {}, reason: r, t: R.t, car: R.geg ? R.geg.carId : 'zhiga', rallyPay: pay.money, rallyXp: pay.xp };
  var got = PROFILE.applyRace(res); R.lastRes = res;
  var lines = [['маршрут', L ? L.RT.route.n : '-'], ['время', fin ? fmtT(t) : 'сошёл на ' + fmtT(t)], ['пункты', cpN + ' из ' + (L ? L.RT.cps.length : 0)]];
  if (best) lines.push(['прошлый рекорд', fmtT(best.t) + (fin ? ' · ' + fmtD(t - best.t) + ' с' : '')]);
  if (R.geg && R.geg.carId && R.geg.carId !== 'zhiga') lines.push(['машина', (VSPEC[R.geg.carId] || VSPEC.zhiga).name]);
  lines.push(['макс. скорость', kmh + ' км/ч']);
  resultsFill({ verdict: record ? 'НОВЫЙ РЕКОРД' : (fin ? 'ФИНИШ · ' + fmtT(t) : 'СОШЁЛ С ДИСТАНЦИИ'), win: fin, who: 'пакетное ралли · ' + (L ? L.RT.route.n.toLowerCase() : ''),
    sub: record ? fmtT(t) + ' - теперь это твой призрак' : (fin ? (best ? 'рекорд остался ' + fmtT(best.t) : '') : 'без финиша рекорд не считается'),
    money: got.money, xp: got.xp, lvl: got.lvl, up: got.up, daily: got.daily, season: got.season, lines: lines,
    players: [{ g: true, nick: 'Ты', note: fin ? fmtT(t) : 'сошёл' }, { g: true, nick: 'Призрак', note: best ? fmtT(best.t) : 'нет' }],
    caseLine: record ? 'Вася засёк по телефону. Говорит, «быстрее, чем такси»' : (fin ? 'секундомер не врёт: ещё попытка' : 'пакет вернулся в гараж') });
  $('vsAgain').classList.remove('hidden'); $('vsSwap').classList.add('hidden'); $('vsWait').classList.add('hidden');
  $('vsAgain').children[0].textContent = 'ЕЩЁ ЗАЕЗД'; $('vsAgain').children[1].textContent = 'тот же маршрут';
  $('vsOver').classList.remove('hidden'); Game.screen = 'vsover'; document.body.classList.add('results');
  raceTrack.stop();
}
function rallyOpen() { $('menu').classList.add('hidden'); $('rally').classList.remove('hidden'); rallyRender(ROUTES, rallyRecs(), fmtT, function (id) { $('rally').classList.add('hidden'); raceRally(id); }); }
/* ---------- этап 5.4: онбординг на 60 секунд - первая смена в «Свободном городе» ----------
   Звонок Васи → газ и руль → первый заказ → патруль (1 звезда) → способности → уход → «Красава. Дальше сам». Пропускается.
   Потом подсказки - только если игрок застрял (долго без заказа). Сенная площадь за краем карты - Вася звонит про Казанскую. */
function onbNeed() { try { return !localStorage.getItem('gegich_onb'); } catch (e) { return false; } }
function onbDone(R, quiet) {
  try { localStorage.setItem('gegich_onb', '1'); } catch (e) {}
  $('onbCall').classList.add('hidden'); if (!R.onb) return; R.onb = null;
  if (!quiet) { R.toast('КРАСАВА. ДАЛЬШЕ САМ', '#12A150', 'b'); rSay(ONB_LINES[1], 1.85, 1.15); }
}
function onbStart(R) {
  R.onb = null; R.hintT = 0; $('onbCall').classList.add('hidden');
  if (R.mode !== 'city' || !onbNeed()) return;
  R.onb = { st: 0, t: 0, x: R.me.x, z: R.me.z };
  $('onbTxt').textContent = '«' + ONB_LINES[0] + '»'; $('onbCall').classList.remove('hidden'); hap('medium');
  setTimeout(function () { if (R.onb && R.onb.st === 0) rSay(ONB_LINES[0], 1.85, 1.2); }, 600);
}
function onbTick(R, dt) {
  var me = R.me, O = R.onb;
  if (!O) { // уже обучен: подсказка, только если долго без заказа и без погони
    if (R.mode !== 'city' || R.frozen || R.ended || R.sbx) return;
    R.hintT += dt; if (R.lastPk !== R.pk) { R.lastPk = R.pk; R.hintT = 0; }
    if (R.hintT > 75 && R.city && R.city.W.state === 'calm') { R.hintT = 0; R.toast('пакет ждут у жёлтого столба света - стрелка на рулетке сверху', '#ffe9b0'); }
    return;
  }
  if (R.frozen || R.ended) return;
  O.t += dt; var T = document.body.classList.contains('touch');
  if (O.st === 0 && O.t > 4.5) { O.st = 1; $('onbCall').classList.add('hidden'); R.toast(T ? 'газ - справа, руль - джойстик слева' : 'W - газ, A и D - руль, S - тормоз', '#ffe9b0'); }
  if (O.st === 1 && Math.hypot(me.x - O.x, me.z - O.z) > 30) { O.st = 2; R.toast('вези пакет к жёлтому столбу света - метры в карточке слева', '#ffe9b0'); }
  if (O.st === 2 && R.pk >= 1) {
    O.st = 3; O.t3 = O.t;
    if (R.city) R.city.W.offense('speed', true, me.x, me.z, 1.6);
    R.toast('ПАТРУЛЬ НА ХВОСТЕ', '#D9261C', 'b');
    R.toast(T ? 'кнопки справа - дым и масло: сбрось хвост' : 'E и Q - дым и масло: сбрось хвост', '#ffe9b0');
    R.toast('потом во двор или под деревья - и затаись', '#ffe9b0');
  }
  if (O.st === 3 && O.t - O.t3 > 4 && (!R.city || R.city.W.state === 'calm' || O.t - O.t3 > 55)) onbDone(R);
  if (O.t > 150) onbDone(R, true);
}
/* этап 5.4: шаверма-ларёк - бело-синий киоск с окошком, вертелом и козырьком (одна геометрия, цвета в вершинах) */
var SHAWA = ['шаверма - топливо Петербурга', 'с собой, двойной сыр', 'в Москве это шаурма. мы не в Москве', 'шаверма лечит всё, кроме розыска', 'Гегич взял две - вторая Васе'];
var SHAWA_G = null;
function shawaGeo() {
  if (SHAWA_G) return SHAWA_G;
  var mb = new MB(), W = vmt('#eef0ec', 0.55, 0.1), B = vmt('#1e4fa0', 0.45, 0.2), D = vmt('#2a2d33', 0.6, 0.3), G = vmt('#ffd98a', 0.2, 0), M = vmt('#8a4a22', 0.7, 0), R = vmt('#c4161c', 0.5, 0);
  vbox(mb, W, 0, 0, 1.2, 0, 2.6, 2.4, 2.0, 0.04);          // корпус
  vbox(mb, B, 0, 0, 0.18, 0, 2.66, 0.36, 2.06, 0.02);       // синий цоколь
  vbox(mb, B, 0, 0, 2.46, 0, 2.7, 0.14, 2.1, 0.02);         // синий пояс под козырьком
  vbox(mb, R, 0, 0, 2.58, 0.3, 3.0, 0.08, 2.9, 0.02);       // красный козырёк над окошком
  vbox(mb, G, 0, 0, 1.45, 1.005, 1.7, 0.8, 0.02, 0);        // окошко (тёплый свет изнутри)
  vbox(mb, D, 0, 0, 1.02, 1.12, 1.9, 0.06, 0.26, 0.01);     // прилавок
  vcyl(mb, M, 0, vT(0.45, 1.45, 0.75), 0.05, 0.17, 0.62, 10); // вертел с мясом за стеклом
  vbox(mb, D, 0, 0, 1.0, -1.005, 0.8, 1.9, 0.02, 0);        // дверь сзади
  SHAWA_G = mb.build(); return SHAWA_G;
}
function rwRoadNearPt(x, z) { var best = null, bd = 1e9; RW.gv.forEach(function (v) { var d = (v.x - x) * (v.x - x) + (v.z - z) * (v.z - z); if (d < bd) { bd = d; best = [v.x, v.z]; } }); return best; }
var POREB = ['ПОРЕБРИК! не бордюр, а поребрик', 'поребрик посчитал - подвеска запомнила', 'это не бордюр. это поребрик', 'ПОРЕБРИК. Москвичи не поймут', 'поребрик сказал: «здравствуйте»'];
var NOPERK = {}, STOCK_COS = { p: 'stock', r: 'stock', s: 'none', k: 'bag' };
function racePerk(car) { return car && car.perk && !car.foot && (!car.vm || car.vm === 'own') ? car.perk : NOPERK; }
/** модель машины Гегича: R.G0 - стоковая Жига (строится при загрузке), R.Gc - своя (одна, прошлая выбрасывается) */
function raceUseG(R, id, cos, look) {
  var key = modelKey(id, cos, look), M;
  if (!R.G0) { R.G0 = R.G; R.G0.key = modelKey('zhiga', STOCK_COS, 'classic'); R.G0.glowScanned = true; }
  if (R.G.key === key) return R.G;
  var prev = R.Gc;
  if (R.G0.key === key) M = R.G0;
  else if (R.Gc && R.Gc.key === key) M = R.Gc;
  else { M = garModel(id, cos, look); M.key = key; carPrep(M); M.root.visible = false; R.scene.add(M.root); R.Gc = M; }
  var old = R.G;
  if (old !== M) {
    old.root.visible = false;
    if (old.spot) { var sp = old.spot, hz = -M.L / 2 - 0.25, SA = old.spotA; if (SA) { M.body.add(SA[0]); M.body.add(SA[1]); SA[0].position.set(0, 0.75, hz); SA[1].position.set(0, -0.3, hz - 14); } else { M.body.add(sp); M.body.add(sp.target); sp.position.set(0, 0.75, hz); sp.target.position.set(0, -0.3, hz - 14); } M.spot = sp; M.spotA = SA; old.spot = null; old.spotA = null; old.cone.material.visible = true; M.cone.material.visible = false; }
    if (!M.glowScanned && R.glowB) { R.glowB.scan([M.root]); M.glowScanned = true; }
    R.G = M;
  }
  if (prev && prev !== M && prev !== R.G0) {
    if (R.glowB) R.glowB.list = R.glowB.list.filter(function (sp) { for (var o = sp; o; o = o.parent) if (o === prev.root) return false; return true; });
    carDispose(prev); if (R.Gc === prev) R.Gc = null;
  }
  return M;
}
function raceGarage(R, solo) {
  var g = R.geg; R.slots = 1; R.payK = 1; if (!g) return;
  var gar = PROFILE.PROF.gar, id = 'zhiga', cos = STOCK_COS, look = 'classic', spec = VSPEC.zhiga, perk = NOPERK;
  if (g.local) {
    look = gar.look;
    if (solo) { id = gar.cur; perk = SHOP_BY[id] ? SHOP_BY[id].perk : NOPERK; spec = carSpec(VSPEC[id] || VSPEC.zhiga, gar.up[id], perk); spec.n = (VSPEC[id] || VSPEC.zhiga).n; }
    cos = cosOf(gar, id); g.lkS = lookPack(gar, id);
  } else g.lkS = '';
  g.carId = id; g.perk = perk; g.spec0 = spec; g.lk = { p: cos.p, r: cos.r, s: cos.s, k: cos.k, o: look };
  try { g.M = raceUseG(R, id, cos, look); } catch (e) { if (window.console) console.error(e); g.M = R.G; }
  if (g.local && solo) { R.slots = perk.slots || 1; R.payK = perk.payK || 1; }
}
/** вид чужого Гегича пришёл по сети: Жига в его краске, дисках, наклейках, с его грузом; образ - на герое пешком */
function raceRemoteLook(R, o, s) {
  var u = lookUnpack(s); o.lk = u; o.lkS = s;
  try { var M = raceUseG(R, 'zhiga', { p: u.p, r: u.r, s: u.s, k: u.k }, u.o); if (o.M0 !== M) { var was = o.M; o.M0 = M; if (!o.vm || o.vm === 'own') { o.M = M; R.resetModel(M); M.root.visible = true; R.nameTag(o); if (was && was !== M) was.root.visible = false; } } } catch (e) { if (window.console) console.error(e); }
  var P = R.person && R.person[o.id]; if (P && P.hero) heroLook(P.hero, u.o);
}
function garKey(id) { var g = PROFILE.PROF.gar; return SHOP_BY[id] ? modelKey(id, cosOf(g, id), g.look) : id; }
function garShow(id) {
  var key = garKey(id), room = garRoom();
  if (GAR3D.key === key && GAR3D.cur) return;
  if (GAR3D.cur) GAR3D.cur.root.visible = false;
  var M = GAR3D.cache[key];
  if (!M) {
    var g = PROFILE.PROF.gar; M = GAR3D.cache[key] = garModel(id, cosOf(g, id), g.look);
    M.cone.visible = false; M.jets.concat(M.nf).forEach(function (s) { s.visible = false; }); room.scene.add(M.root);
    GAR3D.order.push(key);
    while (GAR3D.order.length > 4) { var old = GAR3D.order.shift(); if (old !== key) { carDispose(GAR3D.cache[old]); delete GAR3D.cache[old]; } }
  }
  M.root.visible = false; GAR3D.cur = M; GAR3D.id = id; GAR3D.key = key;
}
function garTick(dt) {
  var room = garRoom(); GAR3D.t += dt; room.update(GAR3D.t, dt);
  if (!GAR3D.cur) garShow(garageSel());
  var M = GAR3D.cur; M.root.visible = true; M.root.position.set(0, 0, room.carZ); M.root.rotation.set(0, GAR3D.t * 0.45, 0);
  var h = GAR3D.hero; if (h) {
    // на вкладке «ГЕГИЧ» он выходит вперёд, к камере; иначе стоит сбоку (у длинных машин - не помещается)
    var geg = garageTab() === 'geg', big = M.W > 2.05 || M.L > 5.2; h.root.visible = geg || !big;
    var tx = geg ? 1.35 : M.W / 2 + 1.55, tz = geg ? room.carZ + 3.3 : room.carZ + 0.9; h.gx = h.gx === undefined ? tx : h.gx + (tx - h.gx) * Math.min(1, dt * 4); h.gz = h.gz === undefined ? tz : h.gz + (tz - h.gz) * Math.min(1, dt * 4);
    var sp = Math.hypot(tx - h.gx, tz - h.gz) > 0.05 ? 1.4 : 0; h.root.position.set(h.gx, 0, h.gz); h.root.rotation.y = geg ? 0.05 : -0.3; h.move(sp, 0, 0, 0); h.update(dt);
  }
}
function garSpec(id) {
  var g = PROFILE.PROF.gar, own = g.own.indexOf(id) >= 0, s = SHOP_BY[id] && own ? carSpec(VSPEC[id], g.up[id], SHOP_BY[id].perk) : (VSPEC[id] || VSPEC.zhiga);
  var b = function (v, lo, hi) { return clamp(Math.round((v - lo) / (hi - lo) * 5), 1, 5); };
  return { kmh: s.kmh || Math.round(s.max * 3.6), sp: b(s.max, 22, 42), acc: b(s.acc, 9, 24), turn: b(s.turn, 1.4, 2.8), arm: b(1.6 - s.arm, 0.2, 1.4), hp: s.hp, kg: s.kg };
}
function raceRec() { try { return JSON.parse(localStorage.getItem('gegich_race') || '{}'); } catch (e) { return {}; } }
function openTasks() { $('menu').classList.add('hidden'); $('tasks').classList.remove('hidden'); tasksRender(raceRec()); }
function seasonOpen() { $('menu').classList.add('hidden'); $('season').classList.remove('hidden'); seasonRender(); } // этап 7.6
/* ================= ЭТАП 8: ПЕСОЧНИЦА - открытый город пешком (уровня GTA) =================
   Единый режим вместо раздельных (доставка, погоня, ралли): игрок появляется пешком на улице ночного Петербурга,
   в руках - весь арсенал (play/arsenal.js: кулаки, нож, Desert Eagle, АК, дробовик, РПГ; патроны бесконечны),
   по городу - гопники, бандиты, пешие ППС и ОМОН (play/foes.js) с полосками жизни и цифрами урона (ui/combat.js),
   звук - синтез (audio/guns.js), вид от первого лица с оружием в руках (chars/weapons.js ViewModel).
   Машины по-прежнему угоняются (G - сесть, F/G - выйти), розыск и полиция на машинах - из «Свободного города» (city.js).
   Онлайн - тот же «Город вместе» (NV 7): друзья пешком с их оружием, выстрелы, взрывы, враги друга видны и бьются.
   Если играешь один - по городу ходят боты-игроки с никами (как будто онлайн). R.sbx - флаг режима; RACE.noSbx - старый
   «Свободный город» для старых тестов. */
var SBX = { hud: null, ga: null, vm: null, foeMax: 14, botNicks: ['Вася_SPB', 'ЖЕКА_2104', 'Гоша228', 'Lera_neva', 'Тёма_Девятка', 'Mazhor_Ars', 'dimon_pyshki', 'Кетчуп_Гегич'] };
var SBX_LOOT = { thug: [60, 140], bandit: [150, 320], gunner: [220, 420], cop: [0, 0], swat: [0, 0] };
var SBX_KILL = { thug: ['ГОПНИК ОТДЫХАЕТ', 'МИНУС ГОПНИК', 'РАЙОН ЧИЩЕ'], bandit: ['БАНДИТ ВЫБЫЛ', 'В ЯБЛОЧКО', 'МИНУС СТВОЛ'], gunner: ['ПУЛЕМЁТЧИК ВСЁ', 'КАЛАШ ЗАМОЛЧАЛ'], cop: ['ППС ВЫБЫЛ - РОЗЫСК РАСТЁТ'], swat: ['ОМОН ВЫБЫЛ - РОЗЫСК РАСТЁТ'] };
function raceSandbox() { RACE.nextMode = 'city'; raceSolo('gegich'); }
function sbxNorm(a) { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; }

/* ---------- подготовка (один раз на сцену): звук, вид от первого лица, ракеты, HUD ---------- */
function sbxPrepare(R) {
  if (!SBX.hud) SBX.hud = new CombatHud(document.querySelector('#rHud .sc'), WEAPONS, function (i) { if (RACE.active && RACE.sbx) sbxSelect(RACE, i); });
  if (!R.sbRk) {
    R.sbRk = [];
    var rg = new THREE.CylinderGeometry(0.05, 0.05, 0.55, 8); rg.rotateX(Math.PI / 2);
    var rm = new THREE.MeshBasicMaterial({ color: '#4a5a32' }), fm = new THREE.MeshBasicMaterial({ color: '#ffd27a', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
    for (var i = 0; i < 12; i++) { var g = new THREE.Group(), b = new THREE.Mesh(rg, rm), f = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), fm); f.position.z = 0.32; g.add(b, f); g.visible = false; g.userData.dyn = true; R.scene.add(g); R.sbRk.push({ g: g, on: false }); }
  }
}
function sbxAudio() { if (!SBX.ga && Snd.ctx && Snd.sfx && Snd.noise) SBX.ga = new GunAudio(Snd.ctx, Snd.sfx, Snd.noise); return Snd.ok() ? SBX.ga : null; }
function sbxViewModel(R) {
  if (!SBX.vm && PPL.ready) { SBX.vm = new ArmsView(pplHero('gegich')); SBX.vm.root.visible = false; if (R.ars) SBX.vm.setWeapon(R.ars.w.id); } // этап 9: руки - настоящая скелетная модель
  if (SBX.vm && SBX.vm.root.parent !== R.cam) R.cam.add(SBX.vm.root);
  return SBX.vm;
}

/* ---------- старт смены в песочнице: пешком у своей машины ---------- */
function sbxStart(R) {
  sbxPrepare(R);
  var me = R.me;
  R.ars = new Arsenal(); R.foes = []; R.foeId = 0; R.pfoes = {}; R.sbD = { gangT: 2.5, lawT: 1, tick: 0, sendT: 0, phT: 0 }; R.sbCombatT = 0; R.rmb = false; R.aimHeld = false;
  R.sbKills = { thug: 0, bandit: 0, gunner: 0, cop: 0, swat: 0 }; R.sbDeaths = 0; R.sbShots = 0; R.sbHits = 0;
  me.hpFoot = 100; me.armorF = 50; me.sbW = WEAPONS[R.ars.cur].id; me.sbEv = [];
  // выходим из машины: она остаётся рядом, на ней можно уехать
  R.parked.push({ M: me.M, spec: me.spec, key: me.vm, hp: me.hp, x: me.x, z: me.z, a: me.a, own: true });
  me.pv = [Math.round(me.x * 10) / 10, Math.round(me.z * 10) / 10, Math.round(me.a * 100) / 100];
  var rx = Math.cos(me.a), rz = -Math.sin(me.a), ex = me.x - rx * 2.4, ez = me.z - rz * 2.4;
  if (rwInWater(ex, ez) || rwInBuilding(ex, ez, 0.5)) { ex = me.x + rx * 2.4; ez = me.z + rz * 2.4; }
  me.foot = true; me.M = null; me.x = ex; me.z = ez; me.vx = me.vz = 0; me.vF = 0; me.hpCar = me.hp; me.hp = 100; me.down = 0; me.y = rwGroundH(ex, ez, 0);
  R.footYaw = me.a; R.footPitch = -0.05; R.camPos = null; R.camMode = 0; document.body.classList.add('onfoot', 'sbx'); SBX.hud.show(true); SBX.hud.clear();
  R.sbBots = []; if (R.solo) sbxBotsStart(R);
  milInit(R); // 10.3
  if (R.sbBots.length) R.toast('В ГОРОДЕ ИГРОКИ: ' + R.sbBots.map(function (b) { return b.nick; }).join(', '), '#7bdff2');
  R.toast(IS_TOUCH ? 'ОТКРЫТЫЙ ГОРОД: стволы сверху, ОГОНЬ, ЦЕЛЬ, ПРЫЖОК' : 'ОТКРЫТЫЙ ГОРОД: 1-6 оружие · ЛКМ огонь · ПКМ прицел · C камера · G машина', '#ffd23f', 'b');
}
function sbxStop(R) {
  (R.foes || []).length = 0; R.pfoes = {}; milStop(R); // 10.3
  (R.sbBots || []).forEach(function (b) { if (b.h) { R.scene.remove(b.h.root); try { if (b.h.mesh && b.h.mesh.skeleton) b.h.mesh.skeleton.dispose(); if (b.h.mixer) b.h.mixer.stopAllAction(); } catch (e) { /* */ } } }); R.sbBots = []; // 11: текстура костей бота - освобождаем (новые боты - каждую смену)
  (R.sbRk || []).forEach(function (k) { k.on = false; k.g.visible = false; });
  if (SBX.hud) { SBX.hud.show(false); SBX.hud.clear(); }
  if (SBX.vm) SBX.vm.root.visible = false;
  if (R.crM) R.crM.visible = true;
  document.body.classList.remove('sbx', 'melee', 'sbpass', 'dancing'); if (RACE.me) { RACE.me.pass = null; RACE.me.dance = null; } if (DNC.wheel) DNC.wheel.close(); if (DNC.mus) DNC.mus.stop(); R.dnK = 0;
}

/* ---------- ввод ---------- */
function sbxKey(R, c) {
  if (DNC.wheel && DNC.wheel.key(c)) return true; // 10.1: колесо танцев открыто
  if (c === 'KeyB') { danceWheel(R); return true; }
  if (/^Digit[1-6]$/.test(c)) { if (R.me.mv) { milSeat(R, +c.slice(5) - 1); return true; } sbxSelect(R, +c.slice(5) - 1); return true; } // 12: в технике - место
  if (c === 'KeyR') { if (R.me.foot && R.ars && R.ars.reload()) sbxOnEvents(R, [{ e: 'reload', w: R.ars.w, t: R.ars.w.reload }]); return true; }
  if (c === 'KeyF') { if (!R.me.foot || R.me.pass || R.me.mv) raceDoor(R); return true; }
  if (c === 'KeyC' || c === 'KeyV') { if (R.me.pass || R.me.mv) return true; if (R.me.foot) { R.camMode = R.camMode === 2 ? 0 : 2; R.camPos = null; R.frig.reset(); } else { R.camMode = (R.camMode + 1) % 3; R.camPos = null; } return true; }
  if (c === 'KeyE' || c === 'KeyQ' || c === 'KeyX' || c === 'KeyU') return true; // способности погони в песочнице не нужны
  return false;
}
function sbxSelect(R, i) {
  if (!R.ars || !R.me.foot) return;
  if (R.ars.select(i)) { R.me.sbW = R.ars.w.id; R.me.sbEv.push({ k: 'draw' }); var ga = sbxAudio(); if (ga) ga.draw(R.ars.w.id); if (SBX.vm) SBX.vm.setWeapon(R.ars.w.id); hap('light'); if (!R.solo) netSend({ t: 'rsx', k: 'w', w: R.ars.cur }); }
}

/* ---------- кадр (из race3Tick) ---------- */
function sbxTick(R, dt) {
  var me = R.me, A = R.ars; if (!A) return;
  if (R.city) R.city.footSeen = Math.max(0, (R.city.footSeen || 0) - dt);
  R.sbCombatT = Math.max(0, R.sbCombatT - dt);
  if (R.sbRec > 0) { var rr = R.sbRec * Math.min(1, dt * (R.firing ? 2.2 : 7)); R.footPitch -= rr; R.sbRec -= rr; } // отдача: ствол возвращается к прицелу
  if (R.sbWastedT > 0) { R.sbWastedT -= dt; if (R.sbWastedT <= 0) sbxRespawn(R); }
  var melee = A.w.kind === 'melee'; document.body.classList.toggle('melee', melee);
  R.aimHeld = !!(R.rmb || R.tc.aim) && !melee && me.foot && !me.mv;
  var heavy = melee && !!(R.rmb || R.tc.heavy || R.keys.heavyK);
  if (R.tc.reload && !R.tcRel0) sbxKey(R, 'KeyR'); R.tcRel0 = !!R.tc.reload;
  if (me.dance && (R.keys.fire || R.tc.fire || R.mouseFire || R.rmb || R.tc.aim || !me.foot || me.wasted || me.down > 0)) { danceStop(R); R.mouseFire = false; R.keys.fire = false; } // 10.1
  danceTick(R, dt); sbxAimSense(R, dt); milTick(R, dt); // 10.1, 10.2, 10.3
  var trig = !!(R.keys.fire || R.tc.fire || R.mouseFire) && me.foot && !me.pass && !me.mv && !me.wasted && !(me.down > 0) && !R.frozen && !R.ended && !(R.jail > 0) && !(me.door > 0);
  var moving = Math.hypot(me.vx, me.vz) > 1.2 || me.jmp;
  if (me.foot && !me.mv) { var ev = A.update(dt, trig, heavy, moving, R.aimHeld || R.camMode === 2); sbxOnEvents(R, ev); }
  R.firing = trig && !melee;
  // что видят друзья и аниматор героя
  me.sbW = A.w.id; me.sbAim = me.foot && !melee && (R.aimHeld || R.sbCombatT > 0 || R.camMode === 2); me.sbYaw = R.footYaw; me.sbPit = R.footPitch;
  // здоровье: само восстанавливается до 50, если 6 с без урона
  if (me.foot && !me.wasted && me.hp < 50 && R.t - (me.lastDmg || -99) > 6) me.hp = Math.min(50, me.hp + dt * 4);
  sbxRockets(R, dt);
  sbxFoes(R, dt);
  if (R.sbBots && R.sbBots.length) sbxBots(R, dt);
  sbxPhantoms(R, dt);
  if (!R.solo) sbxSendFoes(R, dt);
}

/* события арсенала -> мир */
function sbxOnEvents(R, ev) {
  var me = R.me, ga = sbxAudio(), vm = SBX.vm;
  for (var i = 0; i < ev.length; i++) {
    var e = ev[i], w = e.w;
    if (e.e === 'fire') { R.sbCombatT = 1.6; R.sbFired = R.t; if (w.kind === 'rocket') sbxRocketFire(R, e); else sbxShoot(R, e); }
    else if (e.e === 'swing') {
      R.sbCombatT = 1.2; sbxMeleeAssist(R, e.s);
      var spd = Math.hypot(me.vx, me.vz), up = !e.heavy && spd > 1.2;
      me.sbEv.push({ k: 'sw', clip: e.s.clip, sp: e.s.speed, up: up });
      if (vm) vm.swing(e.heavy, e.step < 0 ? 0 : e.step);
      if (!R.solo) netSend({ t: 'rsx', k: 'm', c: e.s.clip, u: up ? 1 : 0 });
      R.sbSwingHit = false;
    } else if (e.e === 'hit') { var hit = sbxMeleeHit(R, e); if (ga) ga.swing(e.s.sfx, hit, 1); }
    else if (e.e === 'reload') { me.sbEv.push({ k: 'rel', t: e.t }); if (ga) ga.reload(w.id, e.t); if (!R.solo) netSend({ t: 'rsx', k: 'r', d: Math.round(e.t * 10) }); }
    else if (e.e === 'pump') { if (ga) ga.pump(1); }
    else if (e.e === 'draw') { if (vm) vm.setWeapon(w.id); }
  }
}
/* ближний бой: доводка корпуса на ближайшего врага впереди */
function sbxMeleeAssist(R, s) {
  var me = R.me, best = null, bd = s.range + 1.4;
  (R.foes || []).forEach(function (f) { if (f.st === 'dead') return; var d = Math.hypot(f.x - me.x, f.z - me.z); if (d < bd) { var a = Math.atan2(-(f.x - me.x), -(f.z - me.z)); if (Math.abs(sbxNorm(a - R.footYaw)) < 1.4) { bd = d; best = a; } } });
  if (best !== null) { me.a = best; if (R.camMode !== 2) R.footYaw += sbxNorm(best - R.footYaw) * 0.35; }
}
function sbxMeleeHit(R, e) {
  var me = R.me, s = e.s, T = [], any = false, ga = sbxAudio();
  (R.foes || []).forEach(function (f) { if (f.st !== 'dead' && Math.abs(f.y - me.y) < 1.6) T.push({ x: f.x, z: f.z, r: 0.35, k: 'foe', o: f }); });
  for (var id in R.pfoes) { var q = R.pfoes[id]; if (!q.dead && Math.abs(q.y - me.y) < 1.6) T.push({ x: q.x, z: q.z, r: 0.35, k: 'pf', o: q }); }
  (R.sbBots || []).forEach(function (b) { if (!b.dead) T.push({ x: b.x, z: b.z, r: 0.35, k: 'bot', o: b }); });
  R.list.forEach(function (c) { if (c.remote && c.foot && !c.wasted) T.push({ x: c.x, z: c.z, r: 0.35, k: 'pl', o: c }); });
  R.npcs.forEach(function (n) { if (n.st === 'walk' || n.st === 'stand' || n.st === 'flee') T.push({ x: n.x, z: n.z, r: 0.35, k: 'npc', o: n }); });
  var hits = meleeTargets({ x: me.x, z: me.z, a: me.a }, s, T), fx = -Math.sin(me.a), fz = -Math.cos(me.a), w = e.w, src = { id: me.id };
  for (var i = 0; i < hits.length && i < (e.heavy ? 3 : 1); i++) {
    var t = T[hits[i].i], o = t.o; any = true;
    if (t.k === 'foe') {
      var armor = o.armor > 0 ? Math.min(o.armor, s.dmg * 0.3) : 0, r = foeDamage(o, s.dmg - armor, armor, src);
      sbxNum(R, o.x, o.y + 1.95, o.z, Math.round(r.dmg), false);
      o.vx += fx * s.push; o.vz += fz * s.push;
      if (e.heavy || r.dead) foeKnock(o, fx * s.push * 0.8, e.heavy ? 4.5 : 2.5, fz * s.push * 0.8); else { o.hitHead = e.step === 2; }
      R.fx.emit('spark', o.x, o.y + 1.3, o.z, s.bleed ? '#8a0f12' : '#e8d6c0', s.bleed ? 10 : 5, 3, 0.35, 1.5);
      sbxAfterHit(R, o, r, w);
    } else if (t.k === 'pf') sbxHitPhantom(R, o, s.dmg, false, fx, fz, s.push);
    else if (t.k === 'bot') sbxBotHurt(R, o, s.dmg, me, fx * s.push, fz * s.push);
    else if (t.k === 'pl') { netSend({ t: 'rshot', to: o.id, d: Math.round(s.dmg), f: 1 }); sbxNum(R, o.x, o.y + 1.95, o.z, Math.round(s.dmg), false); }
    else if (t.k === 'npc') raceNpcHit(R, o, fx * s.push * 1.2, fz * s.push * 1.2, true);
  }
  if (any) { R.shk.kick(fx, 0, fz, e.heavy ? 0.05 : 0.025, { f: 9, d: 14, rp: e.heavy ? 0.012 : 0.006, dur: 0.25 }); if (SBX.hud) SBX.hud.hit(false); hap(e.heavy ? 'medium' : 'light'); foeHear(R.foes || [], me.x, me.z, 14, { law: sbxLaw(R) }); }
  return any;
}
function sbxShoot(R, e) {
  var me = R.me, w = e.w, cam = R.cam, ga = sbxAudio();
  var dir = cam.getWorldDirection(SBX_V).clone(), cp = cam.position.clone();
  // дуло: у героя (3-е лицо) или справа внизу у камеры (1-е лицо)
  var mz, P = R.person[me.id];
  if (R.camMode === 2 || !P || !P.hero) { var rgt = SBX_V2.crossVectors(dir, new THREE.Vector3(0, 1, 0)).normalize(); mz = cp.clone().addScaledVector(dir, 0.55).addScaledVector(rgt, 0.12).add(new THREE.Vector3(0, -0.12, 0)); }
  else { mz = P.hero.muzzle.getWorldPosition(new THREE.Vector3()); P.hero.shot(); }
  // луч начинается у героя (не цепляем то, что между камерой и героем)
  var t0 = R.camMode === 2 ? 0.3 : Math.max(0.5, Math.hypot(cp.x - me.x, cp.z - me.z) + 0.4);
  sbxAssist(R, dir, cp, w.range, t0);
  var yaw = Math.atan2(-dir.x, -dir.z), up = new THREE.Vector3(0, 1, 0), right = new THREE.Vector3().crossVectors(dir, up).normalize(), upv = new THREE.Vector3().crossVectors(right, dir).normalize();
  var hitAny = false, kills = 0;
  for (var i = 0; i < e.dirs.length; i++) {
    var d = e.dirs[i], pd = dir.clone().addScaledVector(right, Math.tan(d[0])).addScaledVector(upv, Math.tan(d[1])).normalize();
    var h = sbxTrace(R, cp.x, cp.y, cp.z, pd.x, pd.y, pd.z, t0, w.range);
    var ex = cp.x + pd.x * h.t, ey = cp.y + pd.y * h.t, ez = cp.z + pd.z * h.t, dist = h.t - t0 + 0.5;
    if (h.k !== 'none') { var r = sbxApply(R, h, w, pd, dmgAt(w, dist), ex, ey, ez); if (r) { hitAny = true; if (r.dead) kills++; } }
    if (w.tracer >= 1 || Math.random() < (w.tracer || 0) || e.dirs.length > 1) raceTracer(R, mz.x, mz.y, mz.z, ex, ey, ez);
    if (i < 3) R.trBuf.push([mz.x, mz.y, mz.z, ex, ey, ez].map(function (v) { return Math.round(v * 10) / 10; }));
  }
  R.sbShots++; if (hitAny) { R.sbHits++; if (SBX.hud) SBX.hud.hit(kills > 0); }
  // вспышка, гильза, звук, отдача, тряска
  R.fx.gpu.one('flash', mz.x + dir.x * 0.2, mz.y + dir.y * 0.2, mz.z + dir.z * 0.2, 0, 0, 0, 0.05 + 0.02 * w.flash, '#ffcf80', 0.6 * w.flash);
  R.muz.position.set(mz.x + dir.x * 0.3, mz.y + dir.y * 0.3, mz.z + dir.z * 0.3); R.muz.material.opacity = Math.min(1, 0.6 + 0.3 * w.flash); R.muz.scale.setScalar(0.6 + 0.4 * w.flash);
  if (w.casing) { var hl = Math.hypot(dir.x, dir.z) || 1; R.fx.gpu.casing(mz.x - dir.x * 0.25, mz.y, mz.z - dir.z * 0.25, -dir.z / hl, dir.x / hl, me.vx, me.vz); if (ga) ga.casing(); }
  if (ga) ga.shot(w.sfx, 1, 0); else RA.shot(0.55);
  var rk = R.aimHeld || R.camMode === 2 ? 0.7 : 1;
  var rp = w.recoil.p * rk; R.footPitch = clamp(R.footPitch + rp, -0.9, 0.8); R.sbRec = (R.sbRec || 0) + rp; R.footYaw += (Math.random() - 0.5) * 2 * w.recoil.y * rk;
  R.shk.kick(-dir.x, 0, -dir.z, 0.012 * w.shake, { rp: 0.006 + 0.01 * w.shake, ry: (Math.random() - 0.5) * 0.006, f: 7, d: 14, dur: 0.3 });
  if (SBX.vm) SBX.vm.kick(w.recoil.kick);
  if (R.city) cityOffense(R, 'shoot');
  foeHear(R.foes || [], me.x, me.z, w.id === 'deagle' || w.id === 'shotgun' ? 75 : 60, { law: sbxLaw(R), id: me.id });
  sbxPanic(R, me.x, me.z, 45);
  if (!R.solo && R.trBuf.length) { netSend({ t: 'rtr', s: R.trBuf.slice(-4), w: WIDX[w.id] }); R.trBuf = []; }
}
/** мягкая доводка прицела: враг рядом с центром экрана (ПК - 3,5°, телефон - 9°, в прицеле уже) - луч к его груди (голове, если целился в неё) */
function sbxAssist(R, dir, cp, range, t0) {
  var cone = (IS_TOUCH ? 0.988 : 0.9981) + (R.aimHeld ? 0.0012 : 0), best = null, bc = cone, me = R.me;
  var cand = function (x, y, z, crouch) {
    var hy = y + (crouch ? 1.12 : 1.62), cy = y + (crouch ? 0.85 : 1.2), dx = x - cp.x, dz = z - cp.z, d = Math.hypot(dx, cy - cp.y, dz); if (d > range || d < t0) return;
    var c1 = (dx * dir.x + (cy - cp.y) * dir.y + dz * dir.z) / d, dh = Math.hypot(dx, hy - cp.y, dz), c2 = (dx * dir.x + (hy - cp.y) * dir.y + dz * dir.z) / dh;
    var c = Math.max(c1, c2); if (c <= bc) return;
    if (!rwLOS(cp.x, cp.y, cp.z, x, cy, z)) return;
    bc = c; best = c2 > c1 && c2 > 0.9993 ? [x, hy, z] : [x, cy, z];
  };
  (R.foes || []).forEach(function (f) { if (f.st !== 'dead') cand(f.x, f.y, f.z, f.crouch); });
  for (var id in R.pfoes) { var q = R.pfoes[id]; if (!q.dead) cand(q.x, q.y, q.z, q.cr); }
  if (best && Math.hypot(best[0] - me.x, best[2] - me.z) > 0.8) dir.set(best[0] - cp.x, best[1] - cp.y, best[2] - cp.z).normalize();
}
/** трассировка: ближайшее из стен/земли, врагов, призраков врагов друзей, ботов, друзей, прохожих, машин */
function sbxTrace(R, ox, oy, oz, dx, dy, dz, t0, range, skip, skipV) {
  var best = { t: range, k: 'none', o: null, head: false };
  // стены и земля: шаг 0,7 м, потом уточнение
  var prev = t0;
  for (var s = t0; s < range; s += 0.7) {
    var px = ox + dx * s, py = oy + dy * s, pz = oz + dz * s;
    if (py < rwGroundH(px, pz, py) - 0.04 || rwInBuilding(px, pz, py) || (py < -0.3 && rwInWater(px, pz))) {
      var a = prev, b = s; for (var k = 0; k < 5; k++) { var m = (a + b) / 2, mx = ox + dx * m, my = oy + dy * m, mzz = oz + dz * m; if (my < rwGroundH(mx, mzz, my) - 0.04 || rwInBuilding(mx, mzz, my)) b = m; else a = m; }
      best = { t: b, k: 'wall', o: null }; break;
    }
    prev = s;
  }
  var tryP = function (x, y, z, crouch, k, o) { if (o === skip) return; var dd = (x - ox) * dx + (z - oz) * dz; if (dd < t0 - 1 || dd > best.t + 1) return; var h = rayPerson(ox, oy, oz, dx, dy, dz, x, y, z, crouch); if (h && h.t < best.t && h.t > t0 * 0.5) best = { t: h.t, k: k, o: o, head: h.head }; };
  (R.foes || []).forEach(function (f) { if (f.st !== 'dead') tryP(f.x, f.y, f.z, f.crouch && Math.hypot(f.vx, f.vz) < 0.6, 'foe', f); });
  for (var id in R.pfoes) { var q = R.pfoes[id]; if (!q.dead) tryP(q.x, q.y, q.z, q.cr, 'pf', q); }
  (R.sbBots || []).forEach(function (b) { if (!b.dead && !b.mv) tryP(b.x, b.y, b.z, false, 'bot', b); });
  R.list.forEach(function (c) { if (c.remote && c.foot && !c.wasted && !c.mv && !c.ms) tryP(c.x, c.y, c.z, false, 'pl', c); }); // в технике - попадаешь в технику
  R.npcs.forEach(function (n) { if (n.st === 'walk' || n.st === 'flee' || n.st === 'stand') tryP(n.x, n.y, n.z, false, 'npc', n); });
  var trySph = function (x, y, z, r, k, o) { var lx = x - ox, ly = y - oy, lz = z - oz, tc = lx * dx + ly * dy + lz * dz; if (tc < t0 || tc > best.t) return; var d2 = lx * lx + ly * ly + lz * lz - tc * tc; if (d2 < r * r) best = { t: tc - Math.sqrt(r * r - d2) * 0.7, k: k, o: o }; };
  R.traffic.forEach(function (T) { if (!T.stolen && T.wreck <= 0) trySph(T.x, (T.y || 0) + 0.8, T.z, 1.5, 'traf', T); });
  R.list.forEach(function (c) { if (c !== R.me && !c.foot && c.wreck <= 0 && c.M) trySph(c.x, c.y + 0.8, c.z, 1.6, 'car', c); });
  R.parkedCars.forEach(function (P) { if (!P.taken) trySph(P.x, 0.8 + (P.y || 0), P.z, 1.5, 'pc', P); });
  for (var mc = 0; mc < MILC.length; mc++) { var C = MILC[mc]; if (C.mil !== skipV && C.h > C.y0 && C.mil.id !== R.me.mv) trySph(C.x, (C.y0 + C.h) / 2, C.z, Math.max(C.r, (C.h - C.y0) / 2) * 0.95, 'mil', C.mil); } // 12: танки, вертолёты, самолёты
  return best;
}
/** попадание: урон, цифры, эффекты. Вернёт {dead} или null */
function sbxApply(R, h, w, d, base, x, y, z) {
  var me = R.me, src = { id: me.id }, ga = sbxAudio();
  if (h.k === 'wall') { R.fx.impact(x - d.x * 0.15, y - d.y * 0.15, z - d.z * 0.15); if (ga && Math.random() < 0.12) ga.ric(0.6); return null; }
  if (h.k === 'foe') {
    var f = h.o, r0 = hitDamage(w, base, h.head, f.armor), r = foeDamage(f, r0.dmg, r0.armorDmg, src);
    sbxNum(R, x, y + 0.35, z, Math.round(r0.dmg + r0.armorDmg), h.head);
    f.vx += d.x * w.push; f.vz += d.z * w.push; f.hitHead = h.head;
    R.fx.emit('spark', x, y, z, '#7a0b10', h.head ? 14 : 8, 3.5, 0.45, 1.6); if (ga) ga.flesh(0.8);
    var imp = w.push * (w.pellets || 1);
    if (r.dead && (imp > 6 || w.id === 'deagle')) foeKnock(f, d.x * Math.min(14, imp * 0.9), 2.5 + Math.min(4, imp * 0.2), d.z * Math.min(14, imp * 0.9));
    else if (!r.dead && w.id === 'shotgun' && Math.hypot(f.x - me.x, f.z - me.z) < 7 && Math.random() < 0.5) foeKnock(f, d.x * 8, 3, d.z * 8);
    sbxAfterHit(R, f, r, w);
    return r;
  }
  if (h.k === 'pf') { sbxHitPhantom(R, h.o, Math.round(hitDamage(w, base, h.head, 0).dmg), h.head, d.x, d.z, w.push); return { dead: false }; }
  if (h.k === 'bot') { sbxBotHurt(R, h.o, hitDamage(w, base, h.head, h.o.armor).dmg, me, d.x * w.push, d.z * w.push, h.head); return { dead: h.o.dead }; }
  if (h.k === 'pl') { var dm = Math.round(hitDamage(w, base, h.head, 0).dmg); netSend({ t: 'rshot', to: h.o.id, d: dm, f: 1 }); sbxNum(R, x, y + 0.35, z, dm, h.head); return { dead: false }; }
  if (h.k === 'npc') { raceNpcHit(R, h.o, d.x * 7, d.z * 7, true); R.fx.emit('spark', x, y, z, '#7a0b10', 8, 3, 0.4, 1.6); if (R.city) cityOffense(R, 'kill'); return { dead: true }; }
  if (h.k === 'traf') { R.trafficHit(h.o, base * 0.22, me); R.fx.emit('spark', x, y, z, '#ffd27a', 5, 4, 0.3, 2); if (ga && Math.random() < 0.3) ga.ric(0.5); return null; }
  if (h.k === 'car') { if (h.o.bot || h.o.unit) R.damage(h.o, base * 0.12, 'bullet'); R.fx.emit('spark', x, y, z, '#ffd27a', 5, 4, 0.3, 2); return null; }
  if (h.k === 'pc') { R.fx.emit('spark', x, y, z, '#ffd27a', 5, 4, 0.3, 2); return null; }
  if (h.k === 'mil') { R.fx.emit('spark', x, y, z, '#ffd27a', 7, 5, 0.3, 2); if (ga && Math.random() < 0.4) ga.ric(0.6); milShot(R, h.o, base, false); return null; }
  return null;
}
function sbxNum(R, x, y, z, v, crit) { if (SBX.hud && v > 0) SBX.hud.num(x, y, z, (crit ? 'КРИТ -' : '-') + v, crit); }
function sbxLaw(R) { return !!(R.city && R.city.W.stars > 0); }
/* после попадания во врага: розыск за полицию, награда за убитого, крики */
function sbxAfterHit(R, f, r, w) {
  if (f.T.law && R.city) cityOffense(R, r.dead ? 'copkill' : 'copshot');
  if (!r.dead) return;
  f.deathClip = Math.random() < 0.5 ? 'death' : 'death2';
  R.sbKills[f.type] = (R.sbKills[f.type] || 0) + 1; R.stat('knock', 1); R.addPts(1);
  var L = SBX_LOOT[f.type] || [0, 0], m = Math.round((L[0] + Math.random() * (L[1] - L[0])) / 10) * 10;
  if (m > 0) { R.earn += m; R.toast(pick(SBX_KILL[f.type]) + ' · +' + PROFILE.rub(m), '#9be564'); } else R.toast(pick(SBX_KILL[f.type]), '#ff8c42');
}
function sbxHitPhantom(R, q, dmg, head, dx, dz, push) {
  netSend({ t: 'rfh', o: q.own, f: q.fid, d: Math.round(dmg), h: head ? 1 : 0, x: Math.round(dx * 10) / 10, z: Math.round(dz * 10) / 10, p: Math.round(push || 0) });
  sbxNum(R, q.x, q.y + 1.95, q.z, Math.round(dmg), head); if (SBX.hud) SBX.hud.hit(false);
}

/* ---------- РПГ: ракета летит, дымит, взрывается о стену, землю, человека или машину ---------- */
function sbxRocketFire(R, e, from) {
  var me = R.me, cam = R.cam, dir = cam.getWorldDirection(new THREE.Vector3()), P = R.person[me.id], o;
  if (from) { o = new THREE.Vector3(from.x, from.y, from.z); dir.set(from.dx, from.dy, from.dz); }
  else if (R.camMode !== 2 && P && P.hero) o = P.hero.muzzle.getWorldPosition(new THREE.Vector3());
  else o = cam.position.clone().addScaledVector(dir, 0.8).add(new THREE.Vector3(0, -0.1, 0));
  if (!from) {
    // прицел камеры: ракета летит в точку, куда смотрит центр экрана
    var t0 = R.camMode === 2 ? 0.3 : Math.max(0.5, Math.hypot(cam.position.x - me.x, cam.position.z - me.z) + 0.4), cp = cam.position;
    var h = sbxTrace(R, cp.x, cp.y, cp.z, dir.x, dir.y, dir.z, t0, 220), tx = cp.x + dir.x * h.t, ty = cp.y + dir.y * h.t, tz = cp.z + dir.z * h.t;
    dir.set(tx - o.x, ty - o.y, tz - o.z).normalize();
    var d = e.dirs[0]; dir.x += d[0] * 0.5; dir.z += d[1] * 0.5; dir.normalize();
    if (!R.solo) netSend({ t: 'rsx', k: 'k', p: [o.x, o.y, o.z, dir.x, dir.y, dir.z].map(function (v) { return Math.round(v * 100) / 100; }) });
    var ga = sbxAudio(); if (ga) ga.rocket(1);
    R.shk.kick(-dir.x, 0.2, -dir.z, 0.06, { rp: 0.03, f: 5, d: 9, dur: 0.5 }); if (SBX.vm) SBX.vm.kick(1.5);
    R.footPitch = clamp(R.footPitch + 0.06, -0.9, 0.8); R.sbRec = (R.sbRec || 0) + 0.06;
    R.fx.emit('smoke', o.x - dir.x * 1.2, o.y, o.z - dir.z * 1.2, '#bbb', 10, 2, 1.2, 1.5); // выхлоп назад
    if (R.city) cityOffense(R, 'shoot'); foeHear(R.foes || [], me.x, me.z, 90, { law: sbxLaw(R), id: me.id }); sbxPanic(R, me.x, me.z, 60);
  }
  var k = R.sbRk.filter(function (q) { return !q.on; })[0] || R.sbRk[0];
  k.on = true; k.own = !from; k.kk = 1; k.x = o.x; k.y = o.y; k.z = o.z; k.vx = dir.x * 54; k.vy = dir.y * 54; k.vz = dir.z * 54; k.t = 0; k.g.visible = true;
  k.g.position.copy(o); k.g.lookAt(o.x + dir.x, o.y + dir.y, o.z + dir.z);
}
function sbxRockets(R, dt) {
  (R.sbRk || []).forEach(function (k) {
    if (!k.on) return;
    k.t += dt; k.vy -= (k.grav || 1.2) * dt; if (k.guide) milGuide(R, k, dt); var steps = 3, sd = dt / steps; // 12: гранаты и бомбы тяжелее, управляемые ракеты доворачивают
    for (var s = 0; s < steps && k.on; s++) {
      k.x += k.vx * sd; k.y += k.vy * sd; k.z += k.vz * sd;
      var hit = k.t > (k.life || 4) || k.y < rwGroundH(k.x, k.z, k.y) || rwInBuilding(k.x, k.z, k.y) || (k.y < -0.2 && rwInWater(k.x, k.z));
      if (!hit && k.t > 0.06) {
        (R.foes || []).forEach(function (f) { if (f.st !== 'dead' && Math.hypot(f.x - k.x, f.z - k.z) < 0.7 && k.y > f.y && k.y < f.y + 1.9) hit = true; });
        for (var id in R.pfoes) { var q = R.pfoes[id]; if (!q.dead && Math.hypot(q.x - k.x, q.z - k.z) < 0.7 && k.y > q.y && k.y < q.y + 1.9) hit = true; }
        R.traffic.forEach(function (T) { if (!T.stolen && T.wreck <= 0 && Math.hypot(T.x - k.x, T.z - k.z) < 1.8 && k.y < 2.2) hit = true; });
        R.list.forEach(function (c) { if (c !== R.me && !c.foot && c.wreck <= 0 && Math.hypot(c.x - k.x, c.z - k.z) < 1.9 && k.y < c.y + 2.2) hit = true; });
        R.parkedCars.forEach(function (P) { if (!P.taken && Math.hypot(P.x - k.x, P.z - k.z) < 1.7 && k.y < 2) hit = true; });
        for (var mc = 0; mc < MILC.length && !hit; mc++) { var C = MILC[mc]; if (C.mil !== k.src && C.h > k.y && C.y0 < k.y && Math.hypot(C.x - k.x, C.z - k.z) < C.r) hit = true; } // 12: в технику
      }
      if (hit) { k.on = false; k.g.visible = false; sbxExplode(R, k.x - k.vx * sd * 0.5, k.y - k.vy * sd * 0.5, k.z - k.vz * sd * 0.5, k.own, k.kk || 1); }
    }
    if (!k.on) return;
    k.g.position.set(k.x, k.y, k.z); k.g.lookAt(k.x + k.vx, k.y + k.vy, k.z + k.vz);
    R.fx.emit('smoke', k.x, k.y, k.z, '#c8c4bc', 2, 0.6, 1.4, 0.9); if (Math.random() < 0.7) R.fx.emit('fire', k.x, k.y, k.z, '#ffb050', 1, 0.5, 0.18, 0.5);
  });
}
function sbxExplode(R, x, y, z, own, kk) {
  kk = kk || 1; var me = R.me, W = WEAPONS[WIDX.rpg], rad = W.radius * Math.sqrt(kk), ga = sbxAudio(), dcam = Math.hypot(R.cam.position.x - x, R.cam.position.z - z);
  R.boom(x, Math.max(y, rwGroundH(x, z, y) + 0.3), z, 1.4 * kk);
  if (ga) ga.boom(clamp(1.2 - dcam / 160, 0.15, 1.2), 0);
  R.shk.rumble(clamp(0.5 - dcam / 120, 0, 0.5), 0.9, { f: 9, rot: 0.02 });
  sbxPanic(R, x, z, 70); foeHear(R.foes || [], x, z, 90, { law: own && sbxLaw(R), id: own ? me.id : null });
  if (!own) return; // взрыв друга: урон считает его игра (его враги), у меня - картинка и звук
  if (!R.solo) netSend({ t: 'rsx', k: 'x', p: [Math.round(x * 10) / 10, Math.round(y * 10) / 10, Math.round(z * 10) / 10] });
  var src = { id: me.id }, kills = 0;
  (R.foes || []).forEach(function (f) {
    if (f.st === 'dead') return; var dx = f.x - x, dz = f.z - z, dd = Math.hypot(dx, dz, f.y + 1 - y); if (dd > rad) return;
    var k = 1 - dd / rad, dmg = W.dmg * kk * (0.25 + 0.75 * k), ab = Math.min(f.armor, dmg * 0.3), r = foeDamage(f, dmg - ab, ab, src);
    sbxNum(R, f.x, f.y + 1.95, f.z, Math.round(dmg), k > 0.7); var nx = dx / (Math.hypot(dx, dz) || 1), nz = dz / (Math.hypot(dx, dz) || 1);
    foeKnock(f, nx * W.push * k, 5 + 7 * k, nz * W.push * k); sbxAfterHit(R, f, r, W); if (r.dead) kills++;
  });
  for (var id in R.pfoes) { var q = R.pfoes[id]; if (q.dead) continue; var dq = Math.hypot(q.x - x, q.z - z); if (dq < rad) sbxHitPhantom(R, q, W.dmg * (0.25 + 0.75 * (1 - dq / rad)), false, (q.x - x) / (dq || 1), (q.z - z) / (dq || 1), W.push); }
  (R.sbBots || []).forEach(function (b) { var db = Math.hypot(b.x - x, b.z - z); if (!b.dead && db < rad) sbxBotHurt(R, b, W.dmg * 0.6 * (1 - db / rad), me, (b.x - x) * 2, (b.z - z) * 2); });
  R.list.forEach(function (c) { if (c.remote && Math.hypot(c.x - x, c.z - z) < rad) netSend({ t: 'rshot', to: c.id, d: Math.round(W.dmg * 0.5 * (1 - Math.hypot(c.x - x, c.z - z) / rad)), f: c.foot ? 1 : 0 }); });
  R.npcs.forEach(function (n) { var dn = Math.hypot(n.x - x, n.z - z); if ((n.st === 'walk' || n.st === 'flee' || n.st === 'stand') && dn < rad * 1.3) { raceNpcHit(R, n, (n.x - x) / (dn || 1) * 14, (n.z - z) / (dn || 1) * 14, false); n.vy = 8; } });
  R.traffic.forEach(function (T) { if (!T.stolen && Math.hypot(T.x - x, T.z - z) < rad + 1.5) R.trafficHit(T, 999, me); });
  (R.mil || []).forEach(function (V) { if (V.remoteBy || V.id === me.mv || V.dead > 0) return; var dv = Math.hypot(V.st.x - x, V.st.z - z, V.st.y + 1 - y); if (dv < rad + 3) milShot(R, V, W.dmg * kk * (1 - dv / (rad + 3)), true); }); // 12: пустая техника
  R.list.forEach(function (c) { if ((c.bot || c.unit) && !c.foot && Math.hypot(c.x - x, c.z - z) < rad + 1.5) { R.damage(c, 70, 'nuke'); c.vx += (c.x - x) * 2; c.vz += (c.z - z) * 2; } });
  if (R.city && R.city.units) R.city.units.forEach(function (u) { var du = Math.hypot(u.x - x, u.z - z); if (du < rad + 1.5) { R.damage(u, 80, 'nuke'); u.vx += (u.x - x) / (du || 1) * 12; u.vz += (u.z - z) / (du || 1) * 12; } });
  R.props.forEach(function (P) { if (P.st) return; var dx = P.x - x, dz = P.z - z, dd = Math.hypot(dx, dz); if (dd > rad * 1.6) return; R.knock(P, R.propK[P.k].D, { x: x, z: z, vx: dx / (dd || 1) * 20, vz: dz / (dd || 1) * 20 }, 20, false); });
  var dm = Math.hypot(me.x - x, me.z - z, me.y + 1 - y);
  if (dm < rad) { if (me.foot) { sbxHurt(R, me, W.dmg * 0.55 * (1 - dm / rad), 'boom'); me.down = 1.3; me.vx += (me.x - x) / (dm || 1) * 9; me.vz += (me.z - z) / (dm || 1) * 9; } else R.damage(me, 40 * (1 - dm / rad), 'nuke'); }
  if (kills > 1) R.toast('МУЛЬТИКИЛЛ ×' + kills, '#FFD400', 'b');
}

/* ---------- прохожие разбегаются от стрельбы ---------- */
// 10.2: рядом - сначала пригибаются (присед 0,6-1,4 с), потом бегут прочь от выстрела; дальние оглядываются и уходят;
// кто убежал - часть звонит в полицию (стоит с телефоном)
function sbxPanic(R, x, z, r) {
  R.npcs.forEach(function (n) {
    if (n.st !== 'walk' && n.st !== 'stand' && n.st !== 'flee') return; var dx = n.x - x, dz = n.z - z, d = Math.hypot(dx, dz); if (d > r) return;
    var a = Math.atan2(dx, dz) + (Math.random() - 0.5) * 0.7, v = 5.4 + Math.random() * 0.8, run = { st: 'flee', vx: Math.sin(a) * v, vz: Math.cos(a) * v, t: 4 + Math.random() * 3, call: Math.random() < 0.3 };
    if (n.st === 'flee') { n.vx = run.vx; n.vz = run.vz; n.t = Math.max(n.t, 2.5); return; }
    if (d < 25 && Math.random() < 0.55) { n.st = 'stand'; n.t = 0.6 + Math.random() * 0.8; n.next = run; pplNpcClip(n, 'crouch'); }
    else { n.st = 'flee'; n.t = run.t; n.vx = run.vx; n.vz = run.vz; n.call = run.call; }
    if (n.sayCd <= 0 && Math.random() < 0.18) { n.sayCd = 8; raceNpcSay(R, n, pick(['Стреляют!', 'Мама!', 'Полиция!', 'Ложись!', 'Ну нафиг', 'Это Гегич опять!', 'Только не в лицо!']), true); }
  });
}
/** 10.2: прохожий кончил бежать: иногда звонит в полицию */
function sbxPedCalm(R, n) {
  if (!n.call || !R.sbx) return false; n.call = false;
  n.st = 'stand'; n.t = 5 + Math.random() * 3; pplNpcClip(n, 'phone');
  if (n.sayCd <= 0) { n.sayCd = 10; raceNpcSay(R, n, pick(['Алло, полиция? Тут стреляют!', 'Алло! Тут какой-то псих с пушкой!', 'Скорее! Невский, стрельба!', 'Алло, 112? Гегич опять...'])); }
  return true;
}
/** 10.2: куда смотрит прицел (раз в 0,15 с): враг под прицелом - R.sbAimAt (злятся или пугаются), прохожий - поднимает руки и пятится */
function sbxAimSense(R, dt) {
  R.sbAimS = (R.sbAimS || 0) - dt; if (R.sbAimS > 0) return; R.sbAimS = 0.15;
  var me = R.me, A = R.ars; R.sbAimAt = null;
  if (!me.foot || !A || A.w.kind === 'melee' || me.dance || !(R.aimHeld || R.camMode === 2 || R.firing)) return;
  var cp = R.cam.position, d = R.cam.getWorldDirection(_saV), best = 0.996, bo = null;
  (R.foes || []).forEach(function (f) { if (f.st === 'dead') return; var x = f.x - cp.x, y = f.y + 1.2 - cp.y, z = f.z - cp.z, l = Math.hypot(x, y, z); if (l > 45 || l < 0.5) return; var c = (x * d.x + y * d.y + z * d.z) / l; if (c > best) { best = c; bo = f; } });
  if (bo) R.sbAimAt = bo.id;
  R.npcs.forEach(function (n) {
    if (n.st !== 'walk' && n.st !== 'stand') return; var x = n.x - cp.x, y = n.y + 1.1 - cp.y, z = n.z - cp.z, l = Math.hypot(x, y, z); if (l > 28 || l < 0.5) return;
    if ((x * d.x + y * d.y + z * d.z) / l < 0.997 || n.clip === 'scared') return;
    var a = Math.atan2(n.x - me.x, n.z - me.z), v = 5.6; n.st = 'stand'; n.t = 1.2 + Math.random() * 0.8; n.yaw = Math.atan2(me.x - n.x, me.z - n.z); pplNpcClip(n, 'scared');
    n.next = { st: 'flee', vx: Math.sin(a) * v, vz: Math.cos(a) * v, t: 4 + Math.random() * 2, call: Math.random() < 0.5 };
    if (n.sayCd <= 0) { n.sayCd = 8; raceNpcSay(R, n, pick(['Не стреляйте!', 'Всё отдам!', 'У меня дети!', 'Я просто мимо шёл!', 'Только не в лицо!']), true); }
  });
}
/** 10.2: банда друг за друга - одного задели, вся банда рядом заступается; полиция - так же; двое обходят с флангов */
function sbxGangUp(R, f, A) {
  var tid = A.tgt && A.tgt.id; if (tid === undefined || !f.gang) return;
  var mates = (R.foes || []).filter(function (g) { return g.gang === f.gang && g.st !== 'dead' && Math.hypot(g.x - f.x, g.z - f.z) < (f.T.law ? 60 : 45); });
  var k = 0;
  mates.forEach(function (g) {
    if (g !== f && (!g.hostile || g.tgtId === undefined)) { g.hostile = true; g.alertT = 25; g.mood = 1; g.tgtId = tid; if (g.T.law && (A.why === 'hit' || A.why === 'aim')) g.angry = tid; /* в розыск - задерживают, напал/целился - стреляют */ if (g.st === 'idle' || g.st === 'patrol' || g.st === 'mug') { g.st = 'alert'; g.stT = 0; } g.lastSeen = { x: A.tgt.x === undefined ? f.x : A.tgt.x, z: A.tgt.z === undefined ? f.z : A.tgt.z }; }
    if (g.T.gun) { g.flank = k % 3 === 1 ? 1 : k % 3 === 2 ? -1 : 0; k++; }
  });
  if (!f.T.law && mates.length > 1 && f.gang !== R.gangSaid) { R.gangSaid = f.gang; raceNpcSay(R, f, pick(['Пацаны, наших бьют!', 'Все сюда!', 'Обходи его!']), true); }
}
/** 10.2: прохожий рядом с телом - кричит и убегает; игрок пешком вплотную - отходит в сторону */
function sbxPedSense(R, n, dt) {
  var me = R.me;
  if (me.foot && n.st === 'walk') {
    var bx = n.x - me.x, bz = n.z - me.z, bd = Math.hypot(bx, bz);
    if (bd < 1.1 && bd > 0.01) { n.x += bx / bd * dt * 2.2; n.z += bz / bd * dt * 2.2; if (n.sayCd <= 0 && Math.random() < 0.4) { n.sayCd = 12; raceNpcSay(R, n, pick(['Аккуратнее!', 'Смотри куда прёшь', 'Извините...', 'Э, полегче'])); } }
  }
  n.bodyT = (n.bodyT || 0) - dt; if (n.bodyT > 0 || n.st !== 'walk') return false; n.bodyT = 0.6;
  var F = R.foes || [];
  for (var i = 0; i < F.length; i++) {
    var f = F[i]; if (f.st !== 'dead' || f.deadT > 20) continue; var dx = n.x - f.x, dz = n.z - f.z, d = Math.hypot(dx, dz); if (d > 7) continue;
    var a = Math.atan2(dx, dz), v = 5.2; n.st = 'flee'; n.t = 4; n.vx = Math.sin(a) * v; n.vz = Math.cos(a) * v; n.call = Math.random() < 0.6;
    if (n.sayCd <= 0) { n.sayCd = 8; raceNpcSay(R, n, pick(['А-а-а! Труп!', 'Он не дышит!', 'Скорую! Нет, полицию!', 'Я ничего не видел!']), true); }
    return true;
  }
  return false;
}

/* ---------- урон игроку: броня берёт 60%, смерть - больница ---------- */
function sbxHurt(R, p, amt, why, src) {
  if (!p.local || p.wasted || R.jail > 0) return;
  if (p.mv) { milHurt(R, p, amt, why); return; } // 10.3: бьют по технике
  if (p.dance) danceStop(R); // 10.1
  var a = p.armorF || 0, ab = Math.min(a, amt * 0.6); p.armorF = a - ab; amt -= ab;
  p.hp -= amt; p.lastDmg = R.t; $('rDmg').classList.add('on'); setTimeout(function () { $('rDmg').classList.remove('on'); }, 160);
  if (SBX.hud) SBX.hud.hurt(amt + ab); R.shk.kick(Math.random() - 0.5, 0, Math.random() - 0.5, 0.02, { rp: 0.01, f: 8, d: 12, dur: 0.25 }); hap('light');
  var P = R.person[p.id]; if (P && P.hero && amt > 6) P.hero.hit();
  if (p.hp > 0) return;
  p.wasted = true; p.hp = 0; R.sbDeaths++; $('rWasted').classList.add('on'); Snd.die();
  R.toast(why === 'car' ? 'ТЕБЯ СБИЛИ!' : why === 'boom' ? 'ПОДОРВАЛСЯ!' : why === 'melee' ? 'ЗАБИЛИ НАСМЕРТЬ' : 'ТЕБЯ ПОДСТРЕЛИЛИ!', '#D9261C', 'b');
  if (!R.solo) coopEv(R, 'dead');
  R.sbWastedT = 3.2; // больница - по времени игры (пауза не торопит)
}
function sbxRespawn(R) {
  var me = R.me; $('rWasted').classList.remove('on');
  var bill = Math.min(Math.round((R.earn || 0) * 0.1 / 10) * 10, 2000); R.earn = Math.max(0, (R.earn || 0) - bill);
  if (R.city) { var C = R.city, W = C.W, ev = W.evaded, bo = W.bounty, mx = W.maxStars; C.units.slice().forEach(function (c) { cityUnitDrop(R, c); }); C.units.length = 0; W.reset(); W.evaded = ev; W.bounty = bo; W.maxStars = mx; C.heli.on = false; C.seen = false; C.footSeen = 0; C.spawnT = 8; C.offT = {}; R.ar = 0; }
  (R.foes || []).forEach(function (f) { if (f.T.law) f.deadT = 99, f.st = 'dead'; else { f.hostile = false; f.tgt = null; f.tgtId = undefined; f.alertT = 0; } });
  // больница: ближайшая к месту улица в 60-120 м
  var s = sbxSpot(R, 40, 110, false) || [me.x, me.z]; me.x = s[0]; me.z = s[1]; me.y = rwGroundH(me.x, me.z, 2); me.vx = me.vz = 0;
  me.wasted = false; me.hp = 100; me.armorF = 30; me.down = 0; me.foot = true; R.camPos = null; R.frig.reset();
  R.toast('ВЫПИСАЛИ ИЗ БОЛЬНИЦЫ' + (bill ? ' · СЧЁТ ' + PROFILE.rub(bill) : ''), '#7bdff2', 'b'); R.toast('розыск снят, бандиты тебя забыли', '#aab0bc');
}

/* ---------- точки на тротуаре в кольце вокруг игрока (лучше - за спиной у камеры) ---------- */
function sbxSpot(R, dmin, dmax, hidden) {
  var me = R.me, V = RW.gv, near = RW.vgrid ? rwVertsNear(me.x, me.z, dmax) : null; if (!near || !near.length) return null;
  var cf = R.cam.getWorldDirection(SBX_V3), best = null;
  for (var tr = 0; tr < 30; tr++) {
    var v = V[near[Math.floor(Math.random() * near.length)]]; if (!v || v.round || v.k === 'pier' || !v.n || !v.n.length) continue;
    var u = V[v.n[Math.floor(Math.random() * v.n.length)]], side = Math.random() < 0.5 ? -1 : 1, dx = u.x - v.x, dz = u.z - v.z, l = Math.hypot(dx, dz) || 1, off = Math.min(v.w, u.w) / 2 + 2.2, f = Math.random();
    var x = v.x + dx * f - dz / l * off * side, z = v.z + dz * f + dx / l * off * side, d = Math.hypot(x - me.x, z - me.z);
    if (d < dmin || d > dmax || rwInWater(x, z) || rwInBuilding(x, z, rwBaseY(x, z) + 0.6)) continue;
    var dot = ((x - me.x) * cf.x + (z - me.z) * cf.z) / d;
    if (hidden && dot > 0.35 && rwLOS(R.cam.position.x, R.cam.position.y, R.cam.position.z, x, rwBaseY(x, z) + 1.5, z) && tr < 24) { best = best || [x, z]; continue; }
    return [x, z];
  }
  return best;
}

/* ---------- враги: режиссёр (сколько и кого), ИИ, действия, отрисовка ---------- */
function sbxFoeSpawn(R, type, x, z, home, gang) {
  var f = makeFoe(type, x, rwGroundH(x, z, rwBaseY(x, z) + 1), z, Math.random, ++R.foeId, gang || (FOE_TYPES[type].law ? -1 : 0));
  if (home) f.home = home;
  var L = type === 'thug' ? { sx: 'm', mdl: 'thug', top: pick([0x23262e, 0x1d3a6e, 0x7a1f2b, 0x2a6f6f, 0x3c4a3a]), bot: pick([0x1d1f26, 0x2b3448]), shoe: 0xe8e8e8, hair: 0x16100c, skin: Math.random() * 0.12, style: 2, flags: Math.random() < 0.5 ? PFLAG.hat : 0 }
    : type === 'bandit' ? { sx: 'm', mdl: Math.random() < 0.5 ? 'bandit' : 'bandit2', top: 0x16171c, bot: 0x16171c, shoe: 0xe8e8e8, hair: 0x111111, skin: Math.random() * 0.1, style: 2, flags: PFLAG.gun | (Math.random() < 0.6 ? PFLAG.mask : 0) }
    : type === 'gunner' ? banditLook(0)
    : type === 'cop' ? { sx: 'm', mdl: 'cop', top: 0x2b3448, bot: 0x22283a, shoe: 0x111111, hair: 0x2a1a10, skin: Math.random() * 0.12, style: 2, flags: PFLAG.gun | PFLAG.hat }
    : { sx: 'm', mdl: 'swat', top: 0x0e1012, bot: 0x14161a, shoe: 0x111111, hair: 0x111111, skin: 0, style: 2, flags: PFLAG.gun | PFLAG.mask | PFLAG.hat };
  f.look = L; f.clip = 'look'; f.at = Math.random() * 2;
  R.foes.push(f); return f;
}
function sbxFoeW(R) {
  var me = R.me, W = R.sbW || (R.sbW = { rng: Math.random, los: rwLOS, ground: function (x, z, y) { return rwGroundH(x, z, y); }, targets: [], coverCalls: 2,
    free: function (x, z) { return !rwInWater(x, z) && !rwInBuilding(x, z, rwBaseY(x, z) + 0.6); }, move: sbxMove });
  W.t = R.t; W.coverCalls = 2; W.noArrest = !!R.sbx; var T = W.targets; T.length = 0;
  var law = sbxLaw(R);
  var stars = R.city ? R.city.W.stars : 0;
  if (!me.wasted && !(R.jail > 0)) T.push({ id: me.id, x: me.x, y: me.y, z: me.z, vx: me.vx, vz: me.vz, alive: true, law: law, me: true, car: !me.foot, armed: !!me.mv || !!(me.foot && R.ars && R.ars.w.kind !== 'melee'), aimAt: R.sbAimAt || null, fired: R.sbFired === undefined ? -99 : R.sbFired, stars: stars, dancing: !!me.dance });
  (R.sbBots || []).forEach(function (b) { if (!b.dead) T.push({ id: b.id, x: b.x, y: b.y, z: b.z, vx: b.vx, vz: b.vz, alive: true, law: !!b.wanted, bot: b, armed: true, fired: b.fired || -99 }); });
  // 10.2: враги друг другу - полицейские (бандиты бьют их только в ответ) и стреляющие бандиты (их берёт полиция)
  var loss = W.gangLoss || (W.gangLoss = {}); for (var gk in loss) loss[gk] = 0;
  (R.foes || []).forEach(function (f) {
    if (f.st === 'dead') { if (f.gang > 0) loss[f.gang] = (loss[f.gang] || 0) + 1; return; }
    if (f.T.law) T.push({ id: 'f' + f.id, x: f.x, y: f.y, z: f.z, vx: f.vx, vz: f.vz, alive: true, law: false, cop: true, foe: f });
    else if (f.hostile && R.t - (f.fired || -99) < 4) T.push({ id: 'f' + f.id, x: f.x, y: f.y, z: f.z, vx: f.vx, vz: f.vz, alive: true, law: true, foe: f });
  });
  return W;
}
/** движение пешехода с упором в дома и столбы (как raceFootStep); вернёт true, если упёрся */
function sbxMove(p, vx, vz, dt) {
  var nx = p.x + vx * dt, nz = p.z + vz * dt, r = 0.4, ox = nx, oz = nz;
  if (rwInWater(nx, nz)) { nx = p.x; nz = p.z; }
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
  var moved = Math.hypot(nx - p.x, nz - p.z), want = Math.hypot(vx, vz) * dt;
  p.x = nx; p.z = nz;
  if (!p.knock || !p.knock.air) { if (h < p.y - 0.05) { p.fy = (p.fy || 0) - 22 * dt; p.y = Math.max(h, p.y + p.fy * dt); } else { p.y = h; p.fy = 0; } }
  void ox; void oz;
  return want > 0.001 && moved < want * 0.5;
}
function sbxFoes(R, dt) {
  var me = R.me, D = R.sbD, foes = R.foes, W = sbxFoeW(R), cap = QL.Q.id === 'low' ? 9 : QL.Q.id === 'medium' ? 12 : SBX.foeMax;
  // режиссёр раз в секунду
  D.tick -= dt;
  if (D.tick <= 0 && !R.frozen) {
    D.tick = 1;
    for (var i = foes.length - 1; i >= 0; i--) { var f = foes[i], d = Math.hypot(f.x - me.x, f.z - me.z); if ((f.st === 'dead' && f.deadT > 22) || d > 175 || (f.T.law && !sbxLaw(R) && !f.angry && d > 70 && f.hostile)) foes.splice(i, 1); }
    var alive = foes.filter(function (q) { return q.st !== 'dead'; }), gang = alive.filter(function (q) { return !q.T.law; }).length, law = alive.filter(function (q) { return q.T.law; }).length;
    var stars = R.city ? R.city.W.stars : 0, mins = R.t / 60;
    D.gangT -= 1;
    var wantG = Math.min(10, 5 + Math.floor(mins / 2));
    if (gang < wantG && D.gangT <= 0 && alive.length < cap) {
      D.gangT = 7 + Math.random() * 7;
      var s = sbxSpot(R, 45, 115, true);
      if (s) { var n = 2 + Math.floor(Math.random() * (mins > 3 ? 3 : 2)), home = { x: s[0], z: s[1] }, gid = R.gangN = (R.gangN || 0) + 1; // 10.2: своя банда - друг за друга
        for (var k = 0; k < n && alive.length + k < cap; k++) { var r = Math.random(), t = r < 0.5 - Math.min(0.2, mins * 0.03) ? 'thug' : r < 0.85 ? 'bandit' : 'gunner'; sbxFoeSpawn(R, t, s[0] + (Math.random() - 0.5) * 4, s[1] + (Math.random() - 0.5) * 4, home, gid); } }
    }
    // пешая полиция: спокойный патруль без розыска, по звёздам - ППС и ОМОН
    var wantL = [1, 2, 3, 4, 6, 7][stars] || 0;
    D.lawT -= 1;
    if (law < wantL && D.lawT <= 0 && alive.length < cap + 2) {
      D.lawT = stars ? 4 : 20;
      var s2 = sbxSpot(R, stars ? 35 : 60, stars ? 80 : 130, true);
      if (s2) { var n2 = stars ? Math.min(wantL - law, stars >= 3 ? 3 : 2) : 1;
        for (var k2 = 0; k2 < n2; k2++) { var lf = sbxFoeSpawn(R, stars >= 3 && Math.random() < 0.65 ? 'swat' : 'cop', s2[0] + (Math.random() - 0.5) * 3, s2[1] + (Math.random() - 0.5) * 3, { x: s2[0], z: s2[1] }); if (stars) { lf.hostile = true; lf.alertT = 30; lf.lastSeen = { x: me.x, z: me.z }; lf.st = 'alert'; } } }
    }
  }
  // ИИ и действия
  var ga = sbxAudio(), cpos = R.cam.position;
  for (var j = 0; j < foes.length; j++) {
    var f2 = foes[j];
    if (Math.hypot(f2.x - me.x, f2.z - me.z) > 150 && f2.st !== 'dead') { f2.vx = f2.vz = 0; continue; }
    foeTick(f2, dt, W);
    if (f2.T.law && f2.st !== 'dead' && f2.los && f2.tgt && f2.tgt.me && R.city) R.city.footSeen = 0.6;
    for (var a = 0; a < f2.act.length; a++) sbxFoeAct(R, f2, f2.act[a], ga, cpos);
    pplNpcClip(f2, foeClip(f2)); pplNpcAnim(f2, dt, Math.hypot(f2.vx, f2.vz));
  }
}
function sbxFoeAct(R, f, A, ga, cpos) {
  var me = R.me, dc = Math.hypot(f.x - cpos.x, f.z - cpos.z), vol = clamp(1 - dc / 140, 0, 1), pan = clamp(((f.x - cpos.x) * Math.cos(R.footYaw) - (f.z - cpos.z) * Math.sin(R.footYaw)) / (dc || 1), -1, 1);
  if (A.a === 'shoot') {
    var t = A.tgt, yw = f.yaw, mx = f.x + Math.sin(yw) * 0.55, my = f.y + (f.crouch ? 1.05 : 1.42), mz = f.z + Math.cos(yw) * 0.55;
    var tx = t.x, ty = t.y + (t.car ? 0.9 : 1.2), tz = t.z;
    if (!A.hit) { var ang = Math.random() * 6.28, off = 0.8 + Math.random() * 2.2; tx += Math.cos(ang) * off; tz += Math.sin(ang) * off; ty += (Math.random() - 0.3) * 1.2; }
    // пуля летит дальше цели, если промах - до стены
    var dx = tx - mx, dy = ty - my, dz = tz - mz, l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l;
    var ex = tx, ey = ty, ez = tz;
    if (!A.hit) { var h = sbxTrace(R, mx, my, mz, dx, dy, dz, 0.5, l + 25, f); ex = mx + dx * h.t; ey = my + dy * h.t; ez = mz + dz * h.t; if (h.k === 'wall') R.fx.impact(ex, ey, ez); if (h.k === 'foe' && h.o !== f) { var rf = foeDamage(h.o, A.dmg * 0.7, 0, { id: 'ff' }); void rf; } }
    raceTracer(R, mx, my, mz, ex, ey, ez);
    R.fx.gpu.one('flash', mx, my, mz, 0, 0, 0, 0.05, '#ffcf80', 0.6); f.shooting = 0.2;
    if (ga) ga.shot(A.kind === 'rifle' ? 'rifle' : 'pistol', vol * 0.85, pan);
    if (A.hit) {
      if (t.me) { if (me.foot) sbxHurt(R, me, A.dmg, 'shot', f); else { R.damage(me, A.dmg * 0.35, 'bullet'); RA.ping(); } }
      else if (t.bot) sbxBotHurt(R, t.bot, A.dmg, f, 0, 0);
      else if (t.foe && t.foe.st !== 'dead') { var rr = foeDamage(t.foe, A.dmg * 1.3, 0, { id: 'f' + f.id }); if (rr.dead) { t.foe.deathClip = 'death2'; if (f.T.law && !t.foe.T.law) R.toast(f.name + ' ЗАДЕРЖАЛ БАНДИТА НАВСЕГДА', '#7bdff2'); } } // 10.2: полиция против банды
    } else if (t.me && ga) {
      // пролёт пули рядом: «вжик»
      var px = me.x - mx, pz = me.z - mz, tp = px * dx + pz * dz, qx = px - dx * tp, qz = pz - dz * tp; if (tp > 0 && Math.hypot(qx, qz) < 3) ga.whiz(0.8);
    }
  } else if (A.a === 'melee') {
    var t2 = A.tgt;
    if (t2.me && me.foot) { sbxHurt(R, me, A.dmg, 'melee', f); var nx = me.x - f.x, nz = me.z - f.z, nl = Math.hypot(nx, nz) || 1; me.vx += nx / nl * A.push; me.vz += nz / nl * A.push; if (A.clip === 'kick') me.down = 0.9; if (ga) ga.swing(A.clip === 'kick' ? 'kick' : 'punch', true, vol); }
    else if (t2.bot) sbxBotHurt(R, t2.bot, A.dmg, f, 0, 0);
    else if (t2.foe) foeDamage(t2.foe, A.dmg, 0, { id: 'f' + f.id });
  } else if (A.a === 'hostile') sbxGangUp(R, f, A);
  else if (A.a === 'arrest') { if (A.tgt && A.tgt.me && me.foot && !(R.jail > 0) && !me.wasted && !R.sbx) { raceNpcSay(R, f, pick(['Попался!', 'Всё, отбегался', 'Поехали в отдел']), true); coopBust(R, 'arrest'); } }
  else if (A.a === 'say') { if (dc < 45) raceNpcSay(R, f, A.text, true); }
  else if (A.a === 'die') { f.deathClip = f.deathClip || (Math.random() < 0.5 ? 'death' : 'death2'); if (ga) ga.flesh(vol); }
  else if (A.a === 'land') { R.fx.emit('dust', f.x, f.y + 0.2, f.z, '#857b70', 4, 1.5, 0.6, 1); }
}
/* в толпу: враги (свои и призраки друзей) */
function sbxFoesDraw(R, C) {
  (R.foes || []).forEach(function (f) {
    if (Math.hypot(f.x - R.me.x, f.z - R.me.z) > 160) return;
    if (f.st === 'dead' && f.deadT > 20) return;
    C.add({ x: f.x, y: f.y, z: f.z, yaw: f.yaw + Math.PI, look: f.look, clip: f.clip || 'look', t: f.at || 0, clip2: f.clip2, t2: f.t2, w2: f.w2 });
  });
  for (var id in R.pfoes) { var q = R.pfoes[id]; C.add({ x: q.x, y: q.y, z: q.z, yaw: q.yaw + Math.PI, look: q.look, clip: q.clip, t: q.at || 0, clip2: q.clip2, t2: q.t2, w2: q.w2 }); }
}

/* ---------- боты-игроки (если играешь один): гуляют, дерутся с бандитами, прыгают, меняют стволы ---------- */
function sbxBotsStart(R) {
  if (!PPL.ready) return;
  var n = QL.Q.id === 'low' ? 1 : QL.Q.id === 'medium' ? 2 : 3, nicks = SBX.botNicks.slice().sort(function () { return Math.random() - 0.5; });
  for (var i = 0; i < n; i++) {
    var s = sbxSpot(R, 25, 70, false); if (!s) continue;
    var h = pplHero(PAL_MODELS[(i * 2 + 1) % PAL_MODELS.length]); // 9.2: боты-игроки - разные люди (Вася, прохожие, бандиты)
    h.root.visible = true; R.scene.add(h.root);
    var b = { id: 'bot' + i, nick: nicks[i], x: s[0], z: s[1], y: rwGroundH(s[0], s[1], 2), a: Math.random() * 6.28, vx: 0, vz: 0, hp: 100, armor: 50, h: h, rider: new Rider(h), wid: pick(['ak', 'deagle', 'shotgun', 'ak']), ars: new Arsenal(), aimP: 0, tgt: null, wp: null, t: 0, dead: false, deadT: 0, jumpT: 3 + Math.random() * 6, angry: 0, losT: 0, los: false };
    b.ars.select(WIDX[b.wid]); b.rider.mode = 'foot';
    R.sbBots.push(b);
  }
}
function sbxBotHurt(R, b, dmg, by, pvx, pvz, head) {
  if (b.dead) return;
  var ab = Math.min(b.armor, dmg * 0.6); b.armor -= ab; dmg -= ab; b.hp -= dmg; b.showBar = 4; b.vx += pvx || 0; b.vz += pvz || 0;
  if (by === R.me) { b.angry = 15; sbxNum(R, b.x, b.y + 1.95, b.z, Math.round(dmg + ab), !!head); }
  b.h.hit();
  if (b.hp <= 0) { b.dead = true; b.deadT = 0; b.hp = 0; R.toast(b.nick + (by === R.me ? ' ВЫБЫЛ ОТ ТЕБЯ' : ' ВЫБЫЛ'), by === R.me ? '#ff8c42' : '#aab0bc'); }
}
function sbxBots(R, dt) {
  var me = R.me, ga = sbxAudio(), cpos = R.cam.position;
  R.sbBots.forEach(function (b) {
    b.t += dt; b.showBar = Math.max(0, (b.showBar || 0) - dt); if (b.angry > 0) b.angry -= dt;
    if (b.dead) {
      b.deadT += dt; b.rider.update(dt, { x: b.x, y: b.y, z: b.z, a: b.a, vx: 0, vz: 0, aim: 0, dead: true, wid: b.wid }, function (x, z) { return rwGroundH(x, z, b.y); });
      if (b.deadT > 9) { var s0 = sbxSpot(R, 40, 90, true); if (s0) { b.x = s0[0]; b.z = s0[1]; b.y = rwGroundH(b.x, b.z, 2); } b.dead = false; b.hp = 100; b.armor = 50; b.h.release(0.2); b.rider.st = 'ok'; R.toast(b.nick + ' СНОВА В ИГРЕ', '#7bdff2'); }
      return;
    }
    if (b.mv) { milBotCrew(R, b, dt); return; } // 12: бот - стрелок в твоей технике
    // далеко убежал от игрока - переносим поближе (за кадр)
    if (Math.hypot(b.x - me.x, b.z - me.z) > 160) { var s1 = sbxSpot(R, 40, 90, true); if (s1) { b.x = s1[0]; b.z = s1[1]; b.y = rwGroundH(b.x, b.z, 2); } }
    // цель: ближайший враждебный враг или игрок, если он обидел бота
    b.losT -= dt;
    if (b.losT <= 0) {
      b.losT = 0.35; b.tgt = null; var bd = 45;
      (R.foes || []).forEach(function (f) { if (f.st === 'dead' || (f.T.law && !b.wanted)) return; if (!f.hostile && f.T.law) return; var d = Math.hypot(f.x - b.x, f.z - b.z); if (d < bd) { bd = d; b.tgt = f; } });
      if (b.angry > 0 && !me.wasted) { var dm = Math.hypot(me.x - b.x, me.z - b.z); if (dm < 50) { b.tgt = me; bd = dm; } }
      b.los = !!b.tgt && rwLOS(b.x, b.y + 1.5, b.z, b.tgt.x, b.tgt.y + 1.3, b.tgt.z);
    }
    var mx = 0, mz = 0, sp = 0, A = b.ars, ev = [], t = b.tgt;
    if (danceBot(R, b, dt, t && b.los)) { b.rider.update(dt, { x: b.x, y: b.y, z: b.z, a: b.a, vx: 0, vz: 0, aim: 0, wid: 'fist', twY: 0, twP: 0, tw: 0, dead: false }, function (x, z) { return rwGroundH(x, z, b.y); }); return; } // 10.1
    if (t && b.los) {
      var d = Math.hypot(t.x - b.x, t.z - b.z), ux = (t.x - b.x) / (d || 1), uz = (t.z - b.z) / (d || 1), want = A.w.id === 'shotgun' ? 9 : 18;
      var fw = d > want + 5 ? 1 : d < want - 6 ? -0.7 : 0, side = Math.sin(b.t * 0.9) > 0 ? 1 : -1;
      mx = ux * fw + uz * side * 0.6; mz = uz * fw - ux * side * 0.6; sp = 3.2;
      b.a += sbxNorm(Math.atan2(-ux, -uz) - b.a) * Math.min(1, dt * 8);
      b.aimP = Math.atan2(t.y + 1.2 - (b.y + 1.45), d);
      ev = A.update(dt, Math.cos(sbxNorm(Math.atan2(-ux, -uz) - b.a)) > 0.95, false, true, true);
    } else {
      ev = A.update(dt, false, false, false, false);
      if (!b.wp || b.t > b.wpT || Math.hypot(b.wp.x - b.x, b.wp.z - b.z) < 2) { var s = sbxSpot(R, 15, 60, false); b.wp = s ? { x: s[0], z: s[1] } : null; b.wpT = b.t + 15; if (Math.random() < 0.15) { b.ars.select(pick([2, 3, 3, 4, 4, 2, 5])); b.wid = b.ars.w.id; } }
      if (b.wp) { var ww = Math.hypot(b.wp.x - b.x, b.wp.z - b.z) || 1; mx = (b.wp.x - b.x) / ww; mz = (b.wp.z - b.z) / ww; sp = Math.random() < 0.001 ? 0 : (b.run ? 6.2 : 4.3); }
      if (Math.random() < dt * 0.08) b.run = !b.run;
      if (Math.hypot(mx, mz) > 0.1) b.a += sbxNorm(Math.atan2(-mx, -mz) - b.a) * Math.min(1, dt * 7);
      b.aimP *= 0.9;
    }
    b.wid = A.w.id;
    // огонь бота: луч с разбросом в цель
    ev.forEach(function (e) {
      if (e.e === 'fire' && t) {
        var ox = b.x - Math.sin(b.a) * 0.5, oy = b.y + 1.42, oz = b.z - Math.cos(b.a) * 0.5, tx = t.x - ox, ty = t.y + 1.2 - oy, tz = t.z - oz, l = Math.hypot(tx, ty, tz) || 1;
        e.dirs.forEach(function (dd, k) {
          var dx = tx / l + dd[0] * 2 + (Math.random() - 0.5) * 0.06, dy = ty / l + dd[1] * 2 + (Math.random() - 0.5) * 0.04, dz = tz / l + (Math.random() - 0.5) * 0.06, n = Math.hypot(dx, dy, dz); dx /= n; dy /= n; dz /= n;
          if (e.w.kind === 'rocket') { sbxRocketFire(R, e, { x: ox, y: oy, z: oz, dx: dx, dy: dy, dz: dz }); return; }
          var h = sbxTrace(R, ox, oy, oz, dx, dy, dz, 0.4, e.w.range, b), ex = ox + dx * h.t, ey = oy + dy * h.t, ez = oz + dz * h.t;
          if (h.k === 'foe') { var r = foeDamage(h.o, hitDamage(e.w, dmgAt(e.w, h.t), h.head, h.o.armor).dmg * 0.6, 0, { id: b.id }); if (r.dead) { h.o.deathClip = 'death2'; foeKnock(h.o, dx * 4, 2, dz * 4); } }
          else if (h.k === 'wall') R.fx.impact(ex, ey, ez);
          else if (h.k === 'pl' || (t === me && h.t >= l - 1.5 && Math.random() < 0.35)) { if (me.foot) sbxHurt(R, me, e.w.dmg * 0.4, 'shot'); }
          if (k < 3) raceTracer(R, ox, oy, oz, ex, ey, ez);
        });
        b.h.shot(); R.fx.gpu.one('flash', ox, oy, oz, 0, 0, 0, 0.05, '#ffcf80', 0.6);
        var dc = Math.hypot(b.x - cpos.x, b.z - cpos.z); if (ga) ga.shot(e.w.sfx, clamp(1 - dc / 140, 0, 1) * 0.85, 0);
        foeHear(R.foes || [], b.x, b.z, 50, { law: !!b.wanted, id: b.id });
      } else if (e.e === 'reload') b.h.playUpper('reload', { speed: 1.7 / e.t });
    });
    // прыжки иногда (как живые игроки)
    b.jumpT -= dt; if (b.jumpT <= 0 && !b.jy) { b.jumpT = 4 + Math.random() * 9; b.jy = 6; b.h.play('jumpS', { fade: 0.08, speed: 2.2, then: function (h) { h.play('jumpL', { fade: 0.1 }); } }); }
    if (b.jy !== undefined && b.jy !== false) { b.jy -= 22 * dt; b.y += b.jy * dt; var g = rwGroundH(b.x, b.z, b.y); if (b.y <= g && b.jy < 0) { b.y = g; b.jy = false; b.h.play('land', { fade: 0.06, speed: 1.6 }); } }
    var acc = Math.min(1, dt * 8); b.vx += (mx * sp - b.vx) * acc; b.vz += (mz * sp - b.vz) * acc;
    if (sbxMove(b, b.vx, b.vz, dt) && !t) b.wp = null;
    if (b.jy === false || b.jy === undefined) { /* земля - в sbxMove */ }
    var aimOn = !!t && b.los && A.w.kind !== 'melee';
    b.rider.update(dt, { x: b.x, y: b.y, z: b.z, a: b.a, vx: b.vx, vz: b.vz, aim: aimOn ? 1 : 0, pitch: clamp(b.aimP / 0.8, -1, 1), wid: b.wid, twY: 0, twP: b.aimP, tw: aimOn ? 1 : 0.6, dead: false }, function (x, z) { return rwGroundH(x, z, b.y); });
  });
}
function sbxDraw(R, rdt) {
  var H = SBX.hud; if (!H) return;
  var me = R.me, A = R.ars, cam = R.cam, W2 = window.innerWidth / 2, H2 = window.innerHeight / 2;
  H.vitals(me.foot ? me.hp : Math.max(0, me.hp), me.foot ? (me.armorF || 0) : 0, rdt);
  if (A) { var w = A.w; H.weapon(A.cur, w.kind === 'melee' ? null : A.mag[A.cur], w.mag || 1, A.relK); }
  var proj = function (x, y, z) { SBX_P.set(x, y, z).project(cam); return [(SBX_P.x + 1) * W2, (1 - SBX_P.y) * H2, SBX_P.z < 1 && SBX_P.z > -1]; };
  // прицел: раскрытие по разбросу, красный - если враг в центре
  if (me.foot && A) {
    var sp = A.spreadNow(Math.hypot(me.vx, me.vz) > 1.2, R.aimHeld || R.camMode === 2), px = Math.tan(sp) / Math.tan(cam.fov * Math.PI / 360) * H2;
    var onFoe = false; if (A.w.kind !== 'melee') { var d = cam.getWorldDirection(SBX_V2); var h = sbxAimCache(R, d); onFoe = h === 'foe'; }
    H.crosshair(4 + px, A.w.kind === 'melee' ? 'melee' : (onFoe ? 'gun foe' : 'gun'));
  }
  // полоски жизни: враги в бою или раненые, друзья и боты - всегда (ближе 70 м)
  H.begin();
  var cp = cam.position, n = 0, Q = [], placed = [];
  var bar = function (x, y, z, hp, ar, name, type, col, force) { var d = Math.hypot(x - cp.x, z - cp.z); if (d <= 70) Q.push([d, x, y, z, hp, ar, name, type, col, force]); };
  (R.foes || []).forEach(function (f) {
    if (f.st === 'dead') return;
    var show = f.hostile || f.showBar > 0 || f.hp < f.hp0; if (!show) return;
    if (Math.hypot(f.x - cp.x, f.z - cp.z) > 15 && !rwLOS(cp.x, cp.y, cp.z, f.x, f.y + 1.9, f.z)) return;
    bar(f.x, f.y + (f.crouch ? 1.5 : 2.05), f.z, f.hp / f.hp0, f.armor0 ? f.armor / f.armor0 : 0, f.name, f.T.name, f.T.color);
  });
  for (var id in R.pfoes) { var q = R.pfoes[id]; if (!q.dead && q.hb) bar(q.x, q.y + 2.05, q.z, q.hp, 0, q.nm || '', q.tn || '', q.col || '#ff5a5f'); }
  (R.sbBots || []).forEach(function (b) { if (!b.dead) bar(b.x, b.y + 2.1, b.z, b.hp / 100, b.armor / 100, b.nick, 'ИГРОК', '#7bdff2', true); });
  R.list.forEach(function (c) { if (c.remote && !c.gone) { var y = c.foot ? c.y + 2.1 : c.y + 2.3; bar(c.x, y, c.z, clamp((c.hp || 0) / 100, 0, 1), 0, c.nick || 'Игрок', c.stars ? starsTxt(c.stars).replace(/☆/g, '') : 'ДРУГ', '#ffd23f', true); } });
  // ближние - первыми; полоска, которая налезла бы на уже стоящую, не рисуется (толпа не превращается в кашу)
  Q.sort(function (a, b) { return a[0] - b[0]; });
  for (var qi = 0; qi < Q.length && n < 12; qi++) {
    var q = Q[qi], p = proj(q[1], q[2], q[3]); if (!p[2]) continue;
    var sc = clamp(1.15 - q[0] / 90, 0.55, 1.1), w2 = 46 * sc, h2 = 22 * sc, hit = false;
    for (var pi = 0; pi < placed.length && !hit; pi++) { var o = placed[pi]; if (Math.abs(o[0] - p[0]) < (o[2] + w2) * 0.9 && Math.abs(o[1] - p[1]) < (o[3] + h2) * 0.5) hit = true; }
    if (hit) continue;
    placed.push([p[0], p[1], w2, h2]); H.bar(p[0], p[1], q[4], q[5], q[6], q[7], q[8], q[9] ? 1 : clamp(1.4 - q[0] / 60, 0.3, 1), sc); n++;
  }
  H.end();
  H.numsTick(rdt, proj);
}
function sbxAimCache(R, d) {
  var t = performance.now(); if (R._aimC && t - R._aimC.t < 90) return R._aimC.k;
  var me = R.me, cp = R.cam.position, t0 = R.camMode === 2 ? 0.3 : Math.max(0.5, Math.hypot(cp.x - me.x, cp.z - me.z) + 0.4);
  var h = sbxTrace(R, cp.x, cp.y, cp.z, d.x, d.y, d.z, t0, R.ars.w.range || 100);
  R._aimC = { t: t, k: h.k === 'foe' || h.k === 'pf' ? 'foe' : h.k }; return R._aimC.k;
}

/* ---------- сеть: оружие и прицел в 'rs', действия 'rsx', враги друзей 'rfo' (4 раза в секунду), попадания 'rfh' ---------- */
function sbxNetKey(R) { var me = R.me, mvV = me.mv && R.milById ? R.milById[me.mv] : null; if (mvV && me.mseat > 0) { var mt = mvV.mt[me.mseat] || [0, 0]; return 'S' + me.mv + me.mseat + '|' + Math.round(mt[0] * 8) + '|' + Math.round(mt[1] * 8); } if (mvV) return 'M' + me.mv + Math.round(mvV.st.hp / 50) + Math.round(mvV.st.tur * 5) + '|' + Math.round(mvV.st.gun * 10) + '|' + Math.round(mvV.st.roll * 6) + '|' + Math.round(mvV.st.pitch * 6); return me.foot && R.ars ? R.ars.cur + (me.sbAim ? 'A' : '') + Math.round((R.footPitch || 0) * 8) + '|' + Math.round(sbxNorm(R.footYaw - me.a) * 6) + (me.wasted ? 'W' : '') + (me.dance ? 'D' + me.dance : '') : ''; }
function sbxNetFields(R, p) { var me = R.me; if (me.mv && R.milById && R.milById[me.mv]) { var mV = R.milById[me.mv], ms = mV.st; if (me.mseat > 0) { var mt = mV.mt[me.mseat] || [0, 0]; p.ms = [me.mv, me.mseat, Math.round(mt[0] * 100), Math.round(mt[1] * 100)]; } else p.mv = [me.mv, Math.round(ms.a * 100), Math.round(ms.pitch * 100), Math.round(ms.roll * 100), Math.round(ms.tur * 100), Math.round(ms.gun * 100), Math.round(ms.rpm * 100), Math.round(ms.hp)]; } /* 12: стрелок - ms, у водителя ещё hp техники */ if (!me.foot || !R.ars) return; p.sw = [R.ars.cur, me.sbAim ? 1 : 0, Math.round((R.footPitch || 0) * 100), Math.round((R.footYaw || 0) * 100)]; if (me.wasted) p.dd = 1; if (me.armorF) p.af = Math.round(me.armorF); if (me.dance) p.dn = danceIdx(me.dance) + 1; } // 10.1: dn - танец
function sbxNetIn(R, o, m) { // из 'rs' друга
  o.mv = Array.isArray(m.mv) && typeof m.mv[0] === 'string' ? m.mv : null; // 10.3: друг в технике
  o.ms = Array.isArray(m.ms) && typeof m.ms[0] === 'string' ? m.ms : null; // 12: друг - стрелок в технике
  if (!m.sw || !Array.isArray(m.sw)) { o.sbW = 'ak'; return; }
  var w = WEAPONS[m.sw[0] | 0]; o.sbW = w ? w.id : 'ak'; o.sbAim = !!m.sw[1]; o.sbPit = (m.sw[2] || 0) / 100; o.sbYaw = (m.sw[3] || 0) / 100; o.wasted = !!m.dd; o.dance = m.dn && DANCES[m.dn - 1] ? DANCES[m.dn - 1].id : null;
}
function sbxNet(R, m) {
  var o = R.byId[m._f];
  if (m.t === 'rmv' || m.t === 'rmh') { milNet(R, m); return true; } // 10.3: друг вылез из техники / взорвал её; 12: урон технике от стрелка или чужого выстрела
  if (m.t === 'rsx') {
    if (!o) return true; o.sbEv = o.sbEv || [];
    var ga = sbxAudio(), dc = Math.hypot(o.x - R.cam.position.x, o.z - R.cam.position.z), vol = clamp(1 - dc / 140, 0, 1);
    if (m.k === 'w') { var w = WEAPONS[m.w | 0]; if (w) o.sbW = w.id; o.sbEv.push({ k: 'draw' }); }
    else if (m.k === 'm') { o.sbEv.push({ k: 'sw', clip: String(m.c || 'jab'), sp: 1.35, up: !!m.u }); if (ga && dc < 30) ga.swing('punch', false, vol); }
    else if (m.k === 'r') o.sbEv.push({ k: 'rel', t: (m.d || 15) / 10 });
    else if (m.k === 'j') o.sbEv.push({ k: 'jump' });
    else if (m.k === 'l') o.sbEv.push({ k: 'land' });
    else if (m.k === 'k' && Array.isArray(m.p)) sbxRocketFire(R, { dirs: [[0, 0]] }, { x: m.p[0], y: m.p[1], z: m.p[2], dx: m.p[3], dy: m.p[4], dz: m.p[5] });
    else if (m.k === 'x' && Array.isArray(m.p)) sbxExplode(R, m.p[0], m.p[1], m.p[2], false);
    return true;
  }
  if (m.t === 'rfo') { sbxPhantomIn(R, m); return true; }
  if (m.t === 'rfh') { // друг попал в моего врага
    if (m.o !== NET.id) return true;
    var f = (R.foes || []).filter(function (q) { return q.id === m.f; })[0]; if (!f || f.st === 'dead') return true;
    var dmg = clamp(+m.d || 0, 0, 400), r = foeDamage(f, dmg, 0, { id: m._f }); f.vx += (+m.x || 0) * (+m.p || 0) * 0.5; f.vz += (+m.z || 0) * (+m.p || 0) * 0.5;
    if (r.dead) { f.deathClip = 'death2'; if ((+m.p || 0) > 6) foeKnock(f, (+m.x || 0) * 6, 3, (+m.z || 0) * 6); }
    return true;
  }
  return false;
}
/* мои враги - друзьям: [id, x, z, y, yaw, клип, hp, тип, флаги, ник] раз в 0,25 с, ближние к игроку, до 12 */
var SBX_CLIPS = ['look', 'idle', 'walk', 'jog', 'sprint', 'aim', 'shoot', 'crouch', 'jab', 'cross', 'kick', 'knock', 'hithead', 'airfall', 'impact', 'getup', 'death', 'death2'];
var SBX_TYPES = ['thug', 'bandit', 'gunner', 'cop', 'swat'];
function sbxSendFoes(R, dt) {
  var D = R.sbD; D.sendT -= dt; if (D.sendT > 0) return; D.sendT = 0.25;
  var me = R.me, L = (R.foes || []).filter(function (f) { return Math.hypot(f.x - me.x, f.z - me.z) < 140 && !(f.st === 'dead' && f.deadT > 15); }).slice(0, 12);
  netSend({ t: 'rfo', f: L.map(function (f) { var ci = SBX_CLIPS.indexOf(f.clip); return [f.id, Math.round(f.x * 10) / 10, Math.round(f.z * 10) / 10, Math.round(f.y * 10) / 10, Math.round(f.yaw * 100) / 100, ci < 0 ? 0 : ci, Math.round(f.hp / f.hp0 * 100), SBX_TYPES.indexOf(f.type), (f.hostile ? 1 : 0) | (f.crouch ? 2 : 0) | (f.st === 'dead' ? 4 : 0), f.name]; }) });
}
function sbxPhantomIn(R, m) {
  var own = m._f; if (!own || own === NET.id || !Array.isArray(m.f)) return;
  var seen = {};
  m.f.slice(0, 16).forEach(function (a) {
    if (!Array.isArray(a) || a.length < 9) return; var key = own + ':' + a[0]; seen[key] = 1;
    var q = R.pfoes[key], ty = SBX_TYPES[a[7] | 0] || 'bandit', T = FOE_TYPES[ty];
    if (!q) q = R.pfoes[key] = { own: own, fid: a[0], x: +a[1], z: +a[2], y: +a[3], yaw: +a[4], look: null, clip: 'look', at: 0 };
    q.tx = +a[1]; q.tz = +a[2]; q.ty = +a[3]; q.tyaw = +a[4]; q.hp = clamp((+a[6] || 0) / 100, 0, 1); q.dead = !!((a[8] | 0) & 4); q.cr = !!((a[8] | 0) & 2); q.hb = !!((a[8] | 0) & 1) || q.hp < 1;
    q.nm = String(a[9] || '').slice(0, 24); q.tn = T.name; q.col = T.color; q.at0 = R.t;
    if (!q.look) q.look = sbxLookFor(ty);
    var cl = SBX_CLIPS[a[5] | 0] || 'look'; if (q.clip !== cl) pplNpcClip(q, cl);
  });
  for (var k in R.pfoes) if (R.pfoes[k].own === own && !seen[k]) delete R.pfoes[k];
}
function sbxLookFor(ty) {
  return ty === 'thug' ? { sx: 'm', mdl: 'thug', top: 0x1d3a6e, bot: 0x1d1f26, shoe: 0xe8e8e8, hair: 0x16100c, skin: 0.05, style: 2, flags: 0 } : ty === 'cop' ? { sx: 'm', mdl: 'cop', top: 0x2b3448, bot: 0x22283a, shoe: 0x111111, hair: 0x2a1a10, skin: 0.05, style: 2, flags: PFLAG.gun | PFLAG.hat }
    : ty === 'swat' ? { sx: 'm', mdl: 'swat', top: 0x0e1012, bot: 0x1e2226, shoe: 0x111111, hair: 0x111111, skin: 0, style: 2, flags: PFLAG.gun | PFLAG.mask | PFLAG.hat } : banditLook(0);
}
function sbxPhantoms(R, dt) {
  for (var k in R.pfoes) {
    var q = R.pfoes[k];
    if (R.t - q.at0 > 2.5) { delete R.pfoes[k]; continue; }
    var kk = Math.min(1, dt * 8); q.x += (q.tx - q.x) * kk; q.z += (q.tz - q.z) * kk; q.y += (q.ty - q.y) * kk; q.yaw += sbxNorm(q.tyaw - q.yaw) * kk;
    pplNpcAnim(q, dt, 2);
  }
}
/* оружие, прицел и разовые клипы героя (свой, друзья): вызывается из racePersonTick до rider.update */
function sbxPersonEv(R, c, h) {
  if (c.sbW) h.setWeapon(c.sbW);
  var E = c.sbEv; if (!E || !E.length) return;
  for (var i = 0; i < E.length; i++) {
    var e = E[i];
    if (e.k === 'sw') { if (e.up) h.playUpper(e.clip, { speed: e.sp || 1.3 }); else h.play(e.clip, { fade: 0.06, speed: e.sp || 1.3 }); }
    else if (e.k === 'rel') { var cl = h.clips.reload; h.playUpper('reload', { speed: cl ? cl.duration / Math.max(0.5, e.t) : 1.2 }); }
    else if (e.k === 'jump') h.play('jumpS', { fade: 0.08, speed: 2.2, then: function (hh) { hh.play('jumpL', { fade: 0.12 }); } });
    else if (e.k === 'land') h.play('land', { fade: 0.06, speed: 1.7 });
  }
  E.length = 0;
}
function sbxJump(R, p) {
  if (p.jmp || p.down > 0 || p.wasted || R.jail > 0) return;
  p.jmp = true; p.vy = 6.3; p.y += 0.02; p.sbEv.push({ k: 'jump' }); if (!R.solo) netSend({ t: 'rsx', k: 'j' });
}
function sbxLand(R, p, vy) {
  p.jmp = false; p.sbEv.push({ k: 'land' }); if (!R.solo) netSend({ t: 'rsx', k: 'l' });
  if (vy < -14) sbxHurt(R, p, (-vy - 14) * 4, 'fall');
  R.shk.kick(0, -1, 0, clamp(-vy / 200, 0.01, 0.06), { f: 6, d: 10, dur: 0.35 });
}


/* ---------- 9.9: общий мир онлайн и место пассажира ----------
   В открытом городе онлайн поток машин и прохожих ведёт хост (как и раньше - около всех игроков), гости его рисуют:
   машины - маршрут по зерну ('rtf': номер маршрута, вершина, зерно, полоса, скорость) + где на маршруте и как быстро ('rtq', 2 раза в
   секунду), прохожие - место, взгляд, состояние и клип ('rnp', ~3 раза в секунду, только рядом с гостями); сбитого гостем прохожего
   хост роняет у себя ('rnh'), разбитая кем-то машина потока - у всех ('rtw'). Пассажир: G у машины друга - сесть рядом (поле 'ps' в 'rs'),
   камера - за машиной друга, G/F - выйти. Хост сменился - поток ведёт новый (те же маршруты). */
var SHARE = { qEvery: 0.5, fEvery: 5, pEvery: 0.33, near: 180, lag: 0.08 };
var PED_ST = { walk: 1, stand: 2, flee: 3, fly: 4, down: 5, up: 6 }, PED_STN = ['off', 'walk', 'stand', 'flee', 'fly', 'down', 'up'];
var PED_CL = ['walk', 'idle', 'sprint', 'phone', 'talk', 'look', 'impact', 'getup', 'airfall', 'knock', 'scared', 'no', 'arms', 'cheer', 'dance', 'dmac', 'dduck']; // 10.1: + зрители танцев (в конце - старые версии читают как ходьбу)
function shareOn(R) { return !!(R && R.sbx && R.coop && !R.solo && R.list.some(function (c) { return c.remote && !c.bot; })); }
function shareGuest(R) { return shareOn(R) && !NET.host; }
function shareHost(R) { return shareOn(R) && !!NET.host; }
function sharePlayers(R) { return R.list.filter(function (c) { return c === R.me || (c.remote && !c.bot); }); }
function shareDist(R, x, z, onlyRemote) { var d = 1e9; R.list.forEach(function (c) { if ((c === R.me && !onlyRemote) || (c.remote && !c.bot)) d = Math.min(d, Math.hypot(c.x - x, c.z - z)); }); return d; }
/* машина потока: маршрут по своему зерну - его можно передать гостям */
function trafSeedRoute(R, T, cur, seed) { T.rseed = seed; T.rcur = cur; T.gen = ((T.gen || 0) + 1) % 1000; R.trafRoute(T, cur, seededRand(seed)); }
function trafWreck(R, T) { if (T.wreck > 0) return; T.hp = 0; T.wreck = 14; setBurnt(T.m, true); T.m.scale.set(1.04, 0.82, 0.96); R.boom(T.x, 1, T.z, 0.6); }
/* хост: при первом кадре общего мира - все машины на маршруты по зерну (около того места, где они сейчас) */
function shareInitTraffic(R) {
  var V = RW.gv, ok = R.tOk;
  R.traffic.forEach(function (T) {
    if (T.rseed !== undefined) return;
    var c = RW.vgrid ? rwVertsNear(T.x, T.z, 60).filter(function (i) { return ok(i) && V[i].n.length === 2; }) : [];
    var cur = c.length ? c[0] : (T.rcur !== undefined ? T.rcur : 0);
    trafSeedRoute(R, T, cur, (Math.random() * 1e9) | 0); T.s0 = -T.sp * R.t; T.x = T.pts[0][0]; T.z = T.pts[0][1]; T.hx = undefined;
  });
}
function shareTick(R, dt) {
  if (!shareOn(R)) { R.shInit = false; return; }
  if (NET.host) {
    if (!R.shInit) { R.shInit = true; shareInitTraffic(R); R.shF = 0; }
    R.shQ = (R.shQ || 0) - dt; R.shF = (R.shF || 0) - dt; R.shP = (R.shP || 0) - dt;
    var full = R.shF <= 0, rf = [];
    if (full) R.shF = SHARE.fEvery;
    R.traffic.forEach(function (T, i) {
      var key = (T.gen || 0) * 4 + (T.stolen ? 2 : 0) + (T.wreck > 0 ? 1 : 0); // 11: число вместо строки (каждый кадр, на каждую машину)
      if (!full && T.shKey === key) return; T.shKey = key;
      rf.push([i, T.gen | 0, T.rcur | 0, T.rseed | 0, T.ln | 0, Math.round(T.sp * 10), T.stolen ? 1 : 0, T.wreck > 0 ? 1 : 0]);
    });
    if (rf.length) { netSend({ t: 'rtf', r: rf }); R.shSent = (R.shSent || 0) + 1; }
    if (R.shQ <= 0) {
      R.shQ = SHARE.qEvery; var q = [];
      R.traffic.forEach(function (T, i) { if (T.stolen || T.rseed === undefined || shareDist(R, T.x, T.z, true) > SHARE.near + 120) return; q.push([i, Math.round((T.s0 + T.sp * R.t) * 10), Math.round((T.v === undefined ? T.sp : T.v) * 10)]); });
      if (q.length) netSend({ t: 'rtq', q: q, tm: Math.round(R.t * 100) / 100, ts: Math.round(performance.now()) }, shareRoute());
    }
    if (R.shP <= 0) {
      R.shP = SHARE.pEvery; var p = [];
      R.npcs.forEach(function (n, i) { var s = PED_ST[n.st]; if (!s || shareDist(R, n.x, n.z, true) > SHARE.near) return; var ci = PED_CL.indexOf(n.clip); p.push([i, Math.round(n.x * 10), Math.round(n.z * 10), Math.round((n.y || 0) * 10), Math.round(n.yaw * 100), s, ci < 0 ? 1 : ci]); });
      if (p.length) netSend({ t: 'rnp', p: p }, shareRoute());
    }
  }
}
/* частые сообщения общего мира - в два общих брокера, как состояние машины (этап 6.2), если можно */
function shareRoute() { try { var now = performance.now(), T = stateRoute(NET.mq, netPeerIds(), NET.caps, now, SVC.staleT); return T && T.length ? T : null; } catch (e) { return null; } }
function shareNet(R, m) {
  var t = m.t; if (t === 'rtf' || t === 'rtq' || t === 'rnp') R.shGot = (R.shGot || 0) + 1;
  if (t === 'rtf' && !NET.host && Array.isArray(m.r)) {
    m.r.forEach(function (a) {
      if (!Array.isArray(a) || a.length < 8) return; var T = R.traffic[a[0]]; if (!T || !RW.gv[a[2]]) return;
      if (T.gen !== a[1] || T.rseed !== a[3]) { T.ln = a[4] | 0; T.sp = a[5] / 10; T.rseed = a[3]; T.rcur = a[2]; T.gen = a[1]; R.trafRoute(T, a[2], seededRand(a[3])); T.snap = true; T.hx = undefined; T.ci = 0; }
      if (a[6] && !T.stolen) { T.stolen = true; T.m.visible = false; } else if (!a[6] && T.stolen && !T.mine) { T.stolen = false; T.m.visible = true; }
      if (a[7] && !(T.wreck > 0)) trafWreck(R, T);
    });
    return true;
  }
  if (t === 'rtq' && !NET.host && Array.isArray(m.q)) {
    var now = performance.now();
    // темп игрового времени хоста (на слабом устройстве ниже 20 FPS шаг режется - машины у него едут медленнее настоящих секунд)
    if (typeof m.tm === 'number' && typeof m.ts === 'number') { var L = R.shLast; if (L && m.ts - L.ts > 200 && m.ts - L.ts < 5000) R.shRate = clamp((R.shRate || 1) * 0.7 + clamp((m.tm - L.tm) * 1000 / (m.ts - L.ts), 0.1, 1.2) * 0.3, 0.1, 1.2); R.shLast = { tm: m.tm, ts: m.ts }; }
    m.q.forEach(function (a) { var T = Array.isArray(a) && R.traffic[a[0]]; if (!T) return; T.sNet = a[1] / 10; T.vNet = a[2] / 10; T.sAt = now; });
    return true;
  }
  if (t === 'rnp' && !NET.host && Array.isArray(m.p)) {
    var nw = performance.now();
    m.p.forEach(function (a) {
      var n = Array.isArray(a) && R.npcs[a[0]]; if (!n || (n.lockT || 0) > 0) return;
      var x = a[1] / 10, z = a[2] / 10, st = PED_STN[a[5]] || 'walk', dtn = n.netAt ? (nw - n.netAt) / 1000 : 0;
      if (n.netAt && dtn > 0.05 && dtn < 1.5 && n.nx !== undefined) { n.nvx = (x - n.nx) / dtn; n.nvz = (z - n.nz) / dtn; } else { n.nvx = n.nvz = 0; }
      if (n.st === 'off' || !n.netAt || Math.hypot(x - n.x, z - n.z) > 6) { n.x = x; n.z = z; n.y = a[3] / 10; }
      n.nx = x; n.nz = z; n.ny = a[3] / 10; n.nyaw = a[4] / 100; n.netAt = nw; n.st = st; n.v = n.v || null;
      pplNpcClip(n, PED_CL[a[6]] || 'walk');
    });
    return true;
  }
  if (t === 'rnh' && NET.host) { var n2 = R.npcs[m.i]; if (n2 && (n2.st === 'walk' || n2.st === 'stand' || n2.st === 'flee') && isFinite(m.vx) && isFinite(m.vz)) raceNpcHit(R, n2, clamp(m.vx, -40, 40), clamp(m.vz, -40, 40), !!m.s, true); return true; }
  if (t === 'rtw') { var T2 = R.traffic[m.i]; if (T2 && !(T2.wreck > 0)) trafWreck(R, T2); return true; }
  return false;
}
/* гость: машины потока идут по маршрутам хоста, место на маршруте подтягивается к присланному */
function shareGuestTraffic(R, T, dt) {
  if (T.sAt === undefined) return T.sp;
  var age = ((performance.now() - T.sAt) / 1000 + SHARE.lag) * (R.shRate || 1), tgt = T.sNet + T.vNet * Math.min(age, 2), cur = T.s0 + T.sp * R.t, e = tgt - cur;
  if (T.snap || Math.abs(e) > 25) { T.s0 += e; T.snap = false; T.ci = 0; T.hx = undefined; }
  else T.s0 += e * Math.min(1, dt * 2.5);
  return age > 3 ? T.sp : T.vNet;
}
/* гость: прохожие хоста - плавно к присланному месту, клип и взгляд от хоста; сбить - у себя сразу и хосту ('rnh') */
function shareGuestPeds(R, dt) {
  var now = performance.now(), me = R.me;
  R.npcs.forEach(function (n, i) {
    if (n.lockT > 0) { n.lockT -= dt; }
    if (n.st === 'fly' && n.lockT > 0) {
      n.vy -= 20 * dt; n.x += n.vx * dt; n.z += n.vz * dt; n.y += n.vy * dt; var gh = rwGroundH(n.x, n.z, n.y); if (n.y <= gh) { n.y = gh; n.vx *= 0.5; n.vz *= 0.5; n.vy = -n.vy * 0.3; }
      pplNpcAnim(n, dt, 0); return;
    }
    if (!n.netAt || now - n.netAt > 1500) { n.st = 'off'; return; }
    var age = Math.min(0.8, (now - n.netAt) / 1000), tx = n.nx + (n.nvx || 0) * age, tz = n.nz + (n.nvz || 0) * age, k = Math.min(1, dt * 6);
    var ox = n.x, oz = n.z; n.x += (tx - n.x) * k; n.z += (tz - n.z) * k;
    var spd = dt > 0 ? Math.hypot(n.x - ox, n.z - oz) / dt : 0;
    var dy = n.nyaw - n.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2; n.yaw += dy * Math.min(1, dt * 8);
    n.y = n.st === 'fly' ? n.y + (n.ny - n.y) * k : rwGroundH(n.x, n.z, n.y);
    n.fall = n.st === 'down' || n.st === 'fly' ? 1.5 : 0;
    n.ph += spd * dt * 4;
    // своя машина сбивает прохожего у себя сразу (хост повторит у всех)
    if (!me.foot && !me.pass && me.wreck <= 0 && (n.st === 'walk' || n.st === 'stand' || n.st === 'flee')) {
      var cx = n.x - me.x, cz = n.z - me.z, cs = Math.hypot(me.vx, me.vz);
      if (cs > 4 && cx * cx + cz * cz < 3.6 && (me.y || 0) < 2) { var vx = me.vx * 0.6 + cx, vz = me.vz * 0.6 + cz; raceNpcHit(R, n, vx, vz, false); R.stat('npc', 1); }
    }
    pplNpcAnim(n, dt, spd);
  });
}

/* ---------- пассажир ---------- */
function sbxPalCar(R, maxD) { var me = R.me, best = null, bd = maxD; R.list.forEach(function (c) { if (!c.remote || c.bot || c.foot || c.pass || c.wreck > 0 || c.sunk || !c.M) return; var d = Math.hypot(c.x - me.x, c.z - me.z); if (d < bd) { bd = d; best = c; } }); return best; }
function sbxBoard(R, c) {
  var me = R.me; me.pass = c.id; me.vx = me.vz = 0; R.aimHeld = false; R.rmb = false; R.mouseFire = false; R.camMode = 0; R.camPos = null; if (SBX.vm) SBX.vm.root.visible = false;
  R.camYaw = 0; R.camPitch = 0; if (R.rig) R.rig.reset();
  document.body.classList.add('sbpass'); RA.click(); hap('light'); R.toast('СЕЛ К ' + (c.nick || 'ДРУГУ').toUpperCase() + ' · ' + (IS_TOUCH ? 'кнопка - выйти' : 'G - выйти'), '#9be564');
}
function sbxUnboard(R, why) {
  var me = R.me, c = R.byId[me.pass]; me.pass = null; R.camPos = null; document.body.classList.remove('sbpass');
  if (c) {
    var rx = Math.cos(c.a), rz = -Math.sin(c.a), ex = c.x + rx * 2.2, ez = c.z + rz * 2.2;
    if (rwInWater(ex, ez) || rwInBuilding(ex, ez, 0.5)) { ex = c.x - rx * 2.2; ez = c.z - rz * 2.2; }
    me.x = ex; me.z = ez; R.footYaw = c.a;
  }
  me.y = rwGroundH(me.x, me.z, 2); me.vx = me.vz = 0; RA.click();
  if (why) R.toast(why, '#aab0bc');
}
function sbxPassStep(R, me, dt) {
  var c = R.byId[me.pass];
  if (!c || !c.remote || c.foot || !R.list.includes(c) || me.wasted) { sbxUnboard(R, c && c.foot ? 'ДРУГ ВЫШЕЛ ИЗ МАШИНЫ' : null); return; }
  if (c.wreck > 0 || c.sunk) { sbxUnboard(R, 'МАШИНА РАЗБИТА - ВЫСКОЧИЛ'); return; }
  var rx = Math.cos(c.a), rz = -Math.sin(c.a);
  me.x = c.x + rx * 0.4; me.z = c.z + rz * 0.4; me.y = c.y || 0; me.a = c.a; me.vx = c.vx; me.vz = c.vz; me.jmp = false; me.down = 0;
}
/* место пассажира в машине друга: глаза - в точку зеркально месту водителя (V.seat), тело сидит (клип посадки, последний кадр) */
var _seatV = null;
function sbxSeat(R, c, P, pc, dt) {
  var h = P.hero, M = pc.M;
  if (!P.seat) { P.seat = 1; h.setWeapon('fist'); var cl = h.clips.sitin; h.play('sitin', { fade: 0.12, hold: true, from: cl ? Math.max(0, cl.duration - 0.03) : 0 }); P.hoff = null; }
  h.move(0, 0, 0, 0); h.aimTwist(0, 0, 0); h.update(dt);
  if (!P.hoff || P.hoffN < 3) { h.root.position.set(0, 0, 0); h.root.rotation.set(0, 0, 0); h.update(0); h.root.updateMatrixWorld(true); P.hoff = h.bones.Head.getWorldPosition(new THREE.Vector3()); P.hoffN = (P.hoffN || 0) + 1; }
  var S = M.V && M.V.seat ? M.V.seat : [-0.36, 0.95, 0.15]; if (!_seatV) _seatV = new THREE.Vector3();
  M.root.updateMatrixWorld(true); _seatV.set(-S[0], S[1], S[2]); (M.body || M.root).localToWorld(_seatV);
  var a = pc.a, ca = Math.cos(a), sa = Math.sin(a), hx = P.hoff.x * ca + P.hoff.z * sa, hz = -P.hoff.x * sa + P.hoff.z * ca;
  h.root.rotation.set(0, a, 0); h.root.position.set(_seatV.x - hx, _seatV.y - P.hoff.y - 0.1, _seatV.z - hz);
  P.root.visible = !(c === R.me && R.camMode === 2) && M.root.visible !== false;
}


/* ---------- этап 10.1: танцы (эмоции как в Fortnite) - колесо B / «ТАНЕЦ», песня, зрители, боты подхватывают ---------- */
var DNC = { wheel: null, mus: null, urls: {} }, DANCE_SET = {};
function danceWheel(R) {
  if (!R.active || !R.sbx) return;
  if (!DNC.wheel) DNC.wheel = new DanceWheel(function (i) { if (RACE.active && RACE.sbx) danceStart(RACE, i); });
  if (!DNC.wheel.open && (!R.me.foot || R.me.pass || R.me.mv)) { R.toast('ТАНЦЕВАТЬ - ТОЛЬКО ПЕШКОМ', '#ff7a1a'); return; }
  DNC.wheel.toggle();
  if (DNC.wheel.open && Snd.ok()) danceMusic(); // заранее: пока выбираешь, песни начинают грузиться
}
function danceMusic() {
  if (!DNC.mus && Snd.ctx && Snd.uMusic) DNC.mus = new DanceMusic(Snd.ctx, Snd.uMusic, DNC.urls, SONG_LOOP);
  return DNC.mus;
}
function danceStart(R, i) {
  var me = R.me, d = DANCES[i]; if (!d) return;
  if (!me.foot || me.pass || me.mv || me.wasted || me.down > 0 || me.jmp || R.jail > 0 || me.door > 0) { R.toast('ТАНЦЕВАТЬ - ТОЛЬКО ПЕШКОМ', '#ff7a1a'); return; }
  if (R.camMode === 2) { R.camMode = 0; R.camPos = null; if (R.frig) R.frig.reset(); }
  var first = !me.dance;
  me.dance = d.id; me.danceT = 0; me.vx = me.vz = 0; R.rmb = false; R.mouseFire = false;
  if (first) me.a = R.footYaw + Math.PI; // лицом к камере
  document.body.classList.add('dancing');
  var m = danceMusic(); if (m) m.load(d.song);
  R.toast(d.icon + ' ' + d.name + ' · ' + pick(DANCE_TOASTS), '#ff5fd2');
  R.sbDances = (R.sbDances || 0) + 1; hap('light');
}
function danceStop(R) {
  var me = R.me; if (!me || !me.dance) return;
  me.dance = null; document.body.classList.remove('dancing');
}
/** герой (я, друг): танцевальный клип по c.dance; true - танцует (руки без оружия, без прицела) */
function danceHero(R, c, P) {
  var h = P.hero, want = c.foot && c.dance && !c.wasted && !(c.down > 0) && !c.pass && P.rider.mode === 'foot' ? c.dance : null;
  if (want) { if (h.fullName !== want || h.fullOut) h.play(want, { fade: 0.35 }); P.danced = 1; return true; }
  if (P.danced) { P.danced = 0; if (DANCE_SET[h.fullName] && !h.fullOut) h.release(0.3); }
  return false;
}
/** прохожий рядом с танцором: снимает на телефон, хлопает, подтанцовывает или в ужасе */
function danceWatch(R, n, D, dt) {
  for (var k = 0; k < D.length; k++) {
    var c = D[k], dx = c.x - n.x, dz = c.z - n.z, d = Math.hypot(dx, dz);
    if (Math.random() < watchChance(d, dt)) {
      n.st = 'stand'; n.t = 6 + Math.random() * 9; n.yaw = Math.atan2(-dx, -dz);
      pplNpcClip(n, d < 5 && Math.random() < 0.3 ? 'scared' : pick(WATCH_CLIPS));
      if (n.sayCd <= 0 && Math.random() < 0.35) { n.sayCd = 12; raceNpcSay(R, n, pick(WATCH_LINES)); }
      return true;
    }
  }
  return false;
}
/** боты-игроки: подхватывают мой танец, иногда танцуют сами; бой важнее */
function danceBot(R, b, dt, fight) {
  var me = R.me, h = b.h;
  if (b.dance) {
    b.danceT -= dt;
    if (fight || b.danceT <= 0 || (b.jy !== undefined && b.jy !== false)) { b.dance = null; if (DANCE_SET[h.fullName] && !h.fullOut) h.release(0.3); return false; }
    if (h.fullName !== b.dance || h.fullOut) h.play(b.dance, { fade: 0.35 });
    b.vx = b.vz = 0;
    if (Math.hypot(me.x - b.x, me.z - b.z) < 40) b.a += sbxNorm(Math.atan2(-(me.x - b.x), -(me.z - b.z)) - b.a) * Math.min(1, dt * 3);
    return true;
  }
  if (fight) return false;
  var dm = Math.hypot(me.x - b.x, me.z - b.z);
  if ((me.dance && dm < 35 && Math.random() < dt * 0.5) || Math.random() < dt * 0.002) {
    b.dance = me.dance && Math.random() < 0.5 ? me.dance : pick(DANCES).id; b.danceT = 7 + Math.random() * 9;
    if (dm < 70) R.toast(b.nick + ' ' + pick(['ПОДХВАТЫВАЕТ', 'ТОЖЕ УМЕЕТ', 'ВРЫВАЕТСЯ В ТАНЕЦ', 'НЕ ВЫДЕРЖАЛ']), '#ff5fd2');
    return true;
  }
  return false;
}
/** кадр: свой танец, песня (своя - громко, друг или бот рядом - тише и в панораме), приглушение фона */
function danceTick(R, dt) {
  var me = R.me, key = null, vol = 0, pan = 0;
  if (me.dance) { me.danceT = (me.danceT || 0) + dt; var dd = DANCES[danceIdx(me.dance)]; if (dd) { key = dd.song; vol = 1; } }
  else {
    var best = 32, who = null, cp = R.cam.position;
    R.list.forEach(function (c) { if (c === me || !c.foot || !c.dance) return; var d = Math.hypot(c.x - cp.x, c.z - cp.z); if (d < best) { best = d; who = c; } });
    (R.sbBots || []).forEach(function (b) { if (!b.dance || b.dead) return; var d = Math.hypot(b.x - cp.x, b.z - cp.z); if (d < best) { best = d; who = b; } });
    if (who) {
      var w = DANCES[danceIdx(who.dance)]; key = w ? w.song : null; vol = clamp(1 - best / 32, 0, 1) * 0.75;
      _dnV.set(1, 0, 0).applyQuaternion(R.cam.quaternion); var dx = who.x - cp.x, dz = who.z - cp.z, l = Math.hypot(dx, dz) || 1; pan = clamp((dx * _dnV.x + dz * _dnV.z) / l, -1, 1) * 0.7;
    }
  }
  R.dnK = (R.dnK || 0) + ((key ? vol : 0) - (R.dnK || 0)) * Math.min(1, dt * 2.5);
  if (Snd.ok() && (key || DNC.mus)) { var m = danceMusic(); if (m) m.update(key, vol * 0.9, pan); }
}


/* ---------- этап 10.3-10.4, переделка 12: военная техника - танки, вертолёты, штурмовики ----------
 * по нескольку на город (места - milSpots: открытые площади и прямые проспекты-«полосы», считаются по карте одинаково у всех).
 * Места в технике (MIL_SEATS): 0 - водитель/пилот (ведёт и стреляет основным), 1+ - стрелки со своими турелями (друзья онлайн или боты).
 * Сел (G) - me.mv = id, me.mseat = место; пешеход остаётся «пешком» (me.foot), но шаг, камера, оружие, звук - свои.
 * Физика - vehicles/milphys.js; модели - vehicles/mil.js (свой материал milmat.js). Друзьям: водитель - поле mv в 'rs' (+ hp),
 * стрелок - поле ms [id, место, поворот, наклон]; урон по технике у стрелка - водителю ('rmh'); вылез/взорвал - 'rmv'. */
var MIL_N = { tank: 5, heli: 4, plane: 3 };
var MIL_FIX = [ // знаковые места первыми: танк на Дворцовой, вертолёт на Марсовом поле, штурмовик на Невском (1,4 км без домов)
  { kind: 'tank', ll: [59.93862, 30.31690], a: -2.0 },
  { kind: 'heli', ll: [59.94430, 30.33280], a: 0.4 },
  { kind: 'plane', xz: [-1318, 825], dir: [0.971, 0.238] },
];
var MIL_ENG = {
  tank: { cyl: 12, idle: 600, red: 2300, body: 60, k0: 2, bright: 0.5, rough: 0.5, half: 0.6, noise: 0.7, pops: 0, diesel: 1, turbo: 0.8 },
  heli: { cyl: 2, idle: 330, red: 820, body: 50, k0: 2, bright: 0.55, rough: 0.15, half: 0.2, noise: 0.9, pops: 0, turbo: 1 },
  plane: { cyl: 16, idle: 2600, red: 9500, body: 300, k0: 6, bright: 1.4, rough: 0.05, half: 0.05, noise: 1, pops: 0, turbo: 1 },
};
// оружие места: [ЛКМ, ПКМ]; sh - снаряд (скорость, сила взрыва), hs - очередь (урон, дальность, разброс), salvo/rest - залп и пауза,
// guide - ракета доворачивает на прицел стрелка, grav - тяжесть снаряда (гранаты, бомбы), from - точки пуска модели (pods/rails/bombs)
var MIL_SEATS = {
  tank: [
    { n: 'КОМАНДИР', w: [{ n: 'ПУШКА', cd: 2.3, sh: [150, 1.8] }, { n: 'ПУЛЕМЁТ', cd: 0.09, hs: [24, 280, 0.012] }] },
    { n: 'ПУЛЕМЁТЧИК', m: 1, pl: [-0.3, 0.95], cam: [7.5, 2.8], w: [{ n: '«КОРД»', cd: 0.075, hs: [30, 330, 0.011] }, { n: '«КОРД»', cd: 0.075, hs: [30, 330, 0.011] }] },
    { n: 'ГРАНАТОМЁТЧИК', m: 2, pl: [-0.35, 0.75], cam: [7.5, 2.8], w: [{ n: 'АГС-30', cd: 0.3, sh: [75, 0.75], grav: 5 }, { n: 'АГС-30', cd: 0.3, sh: [75, 0.75], grav: 5 }] },
  ],
  heli: [
    { n: 'ПИЛОТ', w: [{ n: 'РАКЕТЫ', cd: 0.2, sh: [95, 1.15], salvo: 8, rest: 3.2, from: 'pods' }, { n: 'ПУШКА', cd: 0.08, hs: [32, 330, 0.014] }] },
    { n: 'ОПЕРАТОР', m: 1, yl: [-1.4, 1.4], pl: [-1.2, 0.25], cam: [14, 3.5], w: [{ n: 'ЯКБ-12,7', cd: 0.045, hs: [26, 380, 0.016] }, { n: 'ПТУР «ШТУРМ»', cd: 3.5, sh: [80, 2.4], guide: 1.8 }] },
    { n: 'БОРТСТРЕЛОК СЛЕВА', m: 2, yl: [-1.25, 1.25], pl: [-1.25, 0.35], cam: [12, 2.5], w: [{ n: 'ПКТ', cd: 0.07, hs: [22, 300, 0.015] }, { n: 'ПКТ', cd: 0.07, hs: [22, 300, 0.015] }] },
    { n: 'БОРТСТРЕЛОК СПРАВА', m: 3, yl: [-1.25, 1.25], pl: [-1.25, 0.35], cam: [12, 2.5], w: [{ n: 'ПКТ', cd: 0.07, hs: [22, 300, 0.015] }, { n: 'ПКТ', cd: 0.07, hs: [22, 300, 0.015] }] },
  ],
  plane: [
    { n: 'ПИЛОТ', w: [{ n: 'ПУШКА', cd: 0.055, hs: [30, 400, 0.01] }, { n: 'РАКЕТЫ', cd: 0.18, sh: [120, 1.2], salvo: 8, rest: 3.2, from: 'pods' }] },
    { n: 'ШТУРМАН-ОПЕРАТОР', m: 0, cam: [24, 5], w: [{ n: 'РАКЕТЫ Х-25', cd: 2.4, sh: [115, 2.0], guide: 2.2, from: 'rails' }, { n: 'БОМБЫ ФАБ-250', cd: 1.1, sh: [0, 2.6], bomb: 1, grav: 9.8, from: 'bombs' }] },
  ],
};
// круги столкновений: [вперёд, вбок, радиус, низ, верх] (м от центра модели) - машины не проезжают сквозь технику
var MIL_COL = {
  tank: [[2.5, 0, 1.85, 0, 2.3], [0.8, 0, 1.85, 0, 2.3], [-0.85, 0, 1.85, 0, 2.3], [-2.5, 0, 1.85, 0, 2.3]],
  heli: [[6.6, 0, 0.9, 0.3, 2.4], [4.6, 0, 1.15, 0, 2.8], [2.4, 0, 1.25, 0, 3.4], [0.3, 0, 1.25, 0, 3.4], [-1.6, 0, 1.2, 0.2, 3.4], [0.2, -2.4, 0.75, 0.6, 1.9], [0.2, 2.4, 0.75, 0.6, 1.9]],
  plane: [[6.6, 0, 0.6, 0.9, 2.8], [4.0, 0, 0.9, 0.5, 3.0], [1.5, 0, 1.6, 0, 3.2], [-1.2, 0, 1.7, 0, 3.2], [-4.0, 0, 1.4, 1.0, 3.2], [1.8, -2.5, 0.5, 1.0, 2.1], [1.8, 2.5, 0.5, 1.0, 2.1], [1.6, -4.4, 0.5, 1.0, 2.1], [1.6, 4.4, 0.5, 1.0, 2.1]],
};
var MIL_REACH = { tank: 6.5, heli: 8, plane: 9 }, MIL_DIST = { tank: [11, 3.4], heli: [19, 5], plane: [22, 4.5] };
var MIL_LTR = { tank: 'Т', heli: 'В', plane: 'С' };
function milXZ(ll) { return [(ll[1] - 30.34082) * 111320 * Math.cos(59.94396 * Math.PI / 180), -(ll[0] - 59.94396) * 110574]; }
var MILMM = null;
function milMats0() { return MILMM || (MILMM = milMats(PBR, CM)); }
function milMesh(kind, seed) { return milModel(kind, milMats0(), seed || 0); }
/** свободно ли место радиуса r: не дом, не вода, земля ровная (без платформ и ступеней) */
function milOpen(x, z, r, n) {
  var y0 = rwBaseY(x, z); if (rwInWater(x, z)) return false;
  for (var k = 0; k < (n || 10); k++) { var a = k * Math.PI * 2 / (n || 10), px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
    if (rwInWater(px, pz) || rwInBuilding(px, pz, y0 + 1.2) || Math.abs(rwGroundH(px, pz, y0 + 3) - y0) > 0.45) return false; }
  return true;
}
function milFree(x, z, r) {
  for (var i = 0; i < 60; i++) { var a = i * 2.4, d = i * 1.6, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; if (milOpen(px, pz, r, 8) && milOpen(px, pz, r * 0.5, 6)) return [px, pz]; }
  return [x, z];
}
/** деревья рядом (вертолёту винт) */
function milTrees(R, x, z, r) {
  if (!R.pgrid || !R.props) return false; var gx = Math.floor(x / 16), gz = Math.floor(z / 16), w = Math.ceil(r / 16);
  for (var a = gx - w; a <= gx + w; a++) for (var b = gz - w; b <= gz + w; b++) { var L = R.pgrid[a + ',' + b]; if (L) for (var q = 0; q < L.length; q++) { var P = R.props[L[q]], D = R.propK[P.k].D; if ((D.id === 'tree' || D.r > 0.5) && Math.hypot(P.hx - x, P.hz - z) < r) return true; } }
  return false;
}
/** места техники по карте: знаковые + открытые площади (танки, вертолёты) + прямые проспекты-полосы (самолёты). Одинаково у всех (зависит только от карты). */
function milSpots(R) {
  if (RW.milSpots) return RW.milSpots;
  var out = [], t0 = performance.now();
  MIL_FIX.forEach(function (S) {
    var p = S.xz ? S.xz.slice() : milXZ(S.ll), a = S.dir ? Math.atan2(-S.dir[0], -S.dir[1]) : S.a;
    if (S.kind !== 'plane') p = milFree(p[0], p[1], S.kind === 'tank' ? 4.2 : 9);
    out.push({ kind: S.kind, x: p[0], z: p[1], a: a });
  });
  var far = function (x, z, kind, dk, da) { for (var i = 0; i < out.length; i++) { var o = out[i], d = Math.hypot(o.x - x, o.z - z); if (d < da || (o.kind === kind && d < dk)) return false; } return true; };
  // открытые места: сетка 30 м, «простор» - какой радиус свободен
  var C = [], RM = 1720;
  for (var gx = -RM; gx <= RM; gx += 30) for (var gz = -RM; gz <= RM; gz += 30) {
    if (gx * gx + gz * gz > RM * RM) continue; var x = gx + (hash(gx, gz) - 0.5) * 12, z = gz + (hash(gz, gx) - 0.5) * 12;
    if (!milOpen(x, z, 4.5, 8)) continue; var r = 4.5; for (var rr = 7; rr <= 22; rr += 5) { if (milOpen(x, z, rr, 14)) r = rr; else break; }
    C.push({ x: x, z: z, r: r });
  }
  // разнести по городу: каждый следующий - самый далёкий от уже поставленных (одинаково у всех - порядок кандидатов задан сеткой)
  var minD = function (x, z) { var m = 1e9; for (var i = 0; i < out.length; i++) m = Math.min(m, Math.hypot(out[i].x - x, out[i].z - z)); return m; };
  var pickFar = function (list, kind, n, mk) { for (var k = 0; k < n; k++) { var best = null, bd = 0; for (var i = 0; i < list.length; i++) { var c = list[i], d = minD(c.x, c.z); if (d > bd) { bd = d; best = c; } } if (!best || bd < 250) return; out.push(mk(best)); } };
  var offRoad = function (x, z, r) { if (!RW.spb || spbOnRoad(RW, x, z)) return !RW.spb; for (var k = 0; k < 8; k++) { var a = k * Math.PI / 4; if (spbOnRoad(RW, x + Math.cos(a) * r, z + Math.sin(a) * r)) return false; } return true; }; // площади и дворы, не проезжая часть
  pickFar(C.filter(function (c) { return c.r >= 17 && c.x * c.x + c.z * c.z < 1550 * 1550 && offRoad(c.x, c.z, 9) && !milTrees(R, c.x, c.z, 11); }), 'heli', MIL_N.heli - 1, function (c) { return { kind: 'heli', x: c.x, z: c.z, a: hash(c.x, 3) * 6.28 }; });
  pickFar(C.filter(function (c) { return c.r >= 7 && c.x * c.x + c.z * c.z < 1550 * 1550 && offRoad(c.x, c.z, 4); }), 'tank', MIL_N.tank - 1, function (c) { return { kind: 'tank', x: c.x, z: c.z, a: hash(c.z, 5) * 6.28 }; });
  // полосы для штурмовиков: от открытой точки по 24 направлениям - сколько метров без домов и воды полосой ±7,5 м
  var best = [];
  C.forEach(function (c) {
    if (c.r < 7 || c.x * c.x + c.z * c.z > 1600 * 1600) return; var bestA = null;
    for (var k = 0; k < 24; k++) {
      var a = k / 24 * Math.PI * 2, fx = -Math.sin(a), fz = -Math.cos(a), rx = Math.cos(a), rz = -Math.sin(a), y0 = rwBaseY(c.x, c.z) + 3, d = 0;
      for (d = 10; d <= 700; d += 10) { var px = c.x + fx * d, pz = c.z + fz * d, ok = !rwInWater(px, pz); for (var o = -7.5; o <= 7.5 && ok; o += 7.5) if (rwInBuilding(px + rx * o, pz + rz * o, y0)) ok = false; if (!ok) break; }
      if (d >= 450 && (!bestA || d > bestA.d)) bestA = { x: c.x, z: c.z, a: a, d: d };
    }
    if (bestA) best.push(bestA);
  });
  pickFar(best, 'plane', MIL_N.plane - 1, function (b) { return { kind: 'plane', x: b.x, z: b.z, a: b.a, run: b.d }; });
  var n = { tank: 0, heli: 0, plane: 0 };
  out.forEach(function (o) { n[o.kind]++; o.id = o.kind + (n[o.kind] > 1 ? n[o.kind] : ''); });
  RW.milSpots = out; RW.milSpotsMs = Math.round(performance.now() - t0);
  return out;
}
function milReset(R, V) {
  var S = V.spot;
  V.st = milState(V.kind, S.x, rwGroundH(S.x, S.z, rwBaseY(S.x, S.z) + 1), S.z, S.a);
  V.dead = 0; V.by = null; V.remoteBy = null; V.idleT = 0; V.stolen = false; V.cd = [0, 0]; V.salvo = 0; V.rest = 0; V.pod = 0; V.home = [S.x, S.z];
  V.mt = {}; V.mcd = {}; V.crew = {}; V.m.root.visible = true; V.trk0 = null;
}
function milInit(R) {
  milStop(R);
  R.mil = []; R.milById = {}; MILC.length = 0;
  milSpots(R).forEach(function (S, i) {
    var V = { id: S.id, kind: S.kind, spot: S, m: milMesh(S.kind, i * 1.7 + 0.3), rotA: 0, tailA: 0, col: [] };
    (MIL_COL[S.kind] || []).forEach(function () { var c = { x: 0, z: 0, r: 1, h: 2, y0: 0, mil: V }; V.col.push(c); MILC.push(c); R.dyn.push(c); });
    R.scene.add(V.m.root); milReset(R, V); R.mil.push(V); R.milById[V.id] = V;
  });
  if (!$('milHud')) { var h = document.createElement('div'); h.id = 'milHud'; h.className = 'pp'; h.innerHTML = '<b class="n"></b><span class="mlbar"><i></i></span><span class="s mono"></span><span class="w"></span><span class="c"></span>'; (document.querySelector('#rHud .sc') || document.body).appendChild(h); }
}
function milStop(R) {
  (R.mil || []).forEach(function (V) { R.scene && R.scene.remove(V.m.root); (V.col || []).forEach(function (c) { var k = R.dyn ? R.dyn.indexOf(c) : -1; if (k >= 0) R.dyn.splice(k, 1); }); });
  R.mil = []; R.milById = {}; R.milNear = null; MILC.length = 0;
  if (R.me) { R.me.mv = null; R.me.mseat = 0; } document.body.classList.remove('milon');
  (R.sbBots || []).forEach(function (b) { if (b.mv) { b.mv = null; if (b.h) b.h.root.visible = true; } });
}
function milWorld(kind) {
  if (kind === 'tank') return { ground: function (x, z, y) { return rwGroundH(x, z, y); },
    block: function (x, z, y, r) { if (rwInWater(x, z)) return true; for (var k = 0; k < 6; k++) { var a = k * Math.PI / 3; if (rwInBuilding(x + Math.cos(a) * r * 0.85, z + Math.sin(a) * r * 0.85, y + 1.2)) return true; } return false; } };
  return { ground: function (x, z, y) { return rwGroundH(x, z, y); }, block: function (x, z, y, r) { return !!rwInBuilding(x, z, y + 0.5) || !!rwInBuilding(x + r, z, y + 1) || !!rwInBuilding(x - r, z, y + 1) || !!rwInBuilding(x, z + r, y + 1) || !!rwInBuilding(x, z - r, y + 1); },
    water: function (x, z) { return rwInWater(x, z); } };
}
/** кто где сидит: [место] = id (водитель - V.by/V.remoteBy, стрелки - я, друзья по полю ms, боты) */
function milOcc(R, V) {
  var occ = [V.by || V.remoteBy || null], me = R.me;
  if (me.mv === V.id && me.mseat > 0) occ[me.mseat] = me.id;
  R.list.forEach(function (c) { if (c.remote && Array.isArray(c.ms) && c.ms[0] === V.id) { var s = c.ms[1] | 0; if (s > 0 && !occ[s]) occ[s] = c.id; } });
  (R.sbBots || []).forEach(function (b) { if (b.mv && b.mv.V === V && !occ[b.mv.s]) occ[b.mv.s] = b.id; });
  return occ;
}
function milFreeSeat(R, V, from) { var occ = milOcc(R, V), S = MIL_SEATS[V.kind]; for (var i = from || 0; i < S.length; i++) if (!occ[i]) return i; return -1; }
function milNearest(R) {
  var me = R.me, best = null, bd = 1e9;
  (R.mil || []).forEach(function (V) { if (V.dead > 0) return; var d = Math.hypot(V.st.x - me.x, V.st.z - me.z); if (d < MIL_REACH[V.kind] && d < bd && me.y < V.st.y + 3.5 && milFreeSeat(R, V) >= 0) { bd = d; best = V; } });
  return best;
}
function milHint(R, V, seat) {
  var S = MIL_SEATS[V.kind][seat], k = V.kind;
  if (seat > 0) return IS_TOUCH ? 'экран - прицел · ОГОНЬ - ' + S.w[0].n + (S.w[1].n !== S.w[0].n ? ' · ЦЕЛЬ - ' + S.w[1].n : '') : 'мышь - прицел · ЛКМ - ' + S.w[0].n + (S.w[1].n !== S.w[0].n ? ' · ПКМ - ' + S.w[1].n : '') + ' · 1-' + MIL_SEATS[k].length + ' - место · G - вылезти';
  return IS_TOUCH ? (k === 'tank' ? 'джойстик - ход, экран - башня, ОГОНЬ - пушка, ЦЕЛЬ - пулемёт' : k === 'heli' ? 'ПРЫЖОК - вверх, нитро - вниз, джойстик - наклон, экран - курс' : 'джойстик вверх - газ, экран - куда лететь, ОГОНЬ - пушка, ЦЕЛЬ - ракеты')
    : (k === 'tank' ? 'W/S - ход · A/D - разворот · мышь - башня · ЛКМ - пушка · ПКМ - пулемёт · 1-3 - место · G - вылезти' : k === 'heli' ? 'пробел - вверх · Shift - вниз · W/S - вперёд-назад · A/D - вбок · мышь - курс · ЛКМ - ракеты · ПКМ - пушка · 1-4 - место' : 'W - газ · S - тормоз · мышь - куда лететь · A/D - крен · ЛКМ - пушка · ПКМ - ракеты · взлёт от 130 км/ч · 2 - штурман');
}
function milEnter(R, V, seat) {
  var me = R.me, s = V.st; if (me.dance) danceStop(R);
  if (seat === undefined) seat = milFreeSeat(R, V); if (seat < 0) { R.toast('МЕСТ НЕТ', '#aab0bc'); return; }
  me.mv = V.id; me.mseat = seat; if (seat === 0) { V.by = me.id; V.remoteBy = null; } V.idleT = 0; me.vx = me.vz = 0; me.down = 0; R.camMode = 0; R.camPos = null; R.aimHeld = false; R.rmb = false; R.mouseFire = false;
  R.footYaw = s.a; R.footPitch = V.kind === 'plane' && !seat ? 0.04 : -0.16; V.aimT = 0; V.aim = null; R.milCam = null; R.milD = undefined;
  document.body.classList.add('milon'); if (SBX.vm) SBX.vm.root.visible = false; RA.click(); hap('medium');
  R.toast(MIL[V.kind].n + ' · ' + MIL_SEATS[V.kind][seat].n, '#9be564', 'b');
  milHint(R, V, seat).split(/ · |, /).reduce(function (a, w) { var l = a[a.length - 1]; if (l && (l + ' · ' + w).length <= 44) a[a.length - 1] = l + ' · ' + w; else a.push(w); return a; }, []).forEach(function (l) { R.toast(l, '#d6d9e0'); });
  V.stolen = true; // 12: угон техники розыска не даёт (полицию зовут только взрыв машины и убийство)
  if (seat === 0) { R.sbMil = (R.sbMil || 0) + 1; R.stat('steal', 1); }
}
/** пересесть на место n (1-4); с места пилота в воздухе - нельзя */
function milSeat(R, n) {
  var me = R.me, V = R.milById && R.milById[me.mv]; if (!V) return false;
  var S = MIL_SEATS[V.kind]; if (n < 0 || n >= S.length || n === me.mseat) return true;
  if (milOcc(R, V)[n]) { R.toast('МЕСТО ЗАНЯТО', '#aab0bc'); return true; }
  if (me.mseat === 0 && V.kind !== 'tank' && !V.st.ground) { R.toast('В ВОЗДУХЕ ПИЛОТА НЕ БРОСИШЬ', '#ff7a1a'); return true; }
  if (me.mseat === 0) { V.by = null; V.st.vF = 0; }
  if (n === 0) { if (V.remoteBy) { R.toast('МЕСТО ЗАНЯТО', '#aab0bc'); return true; } V.by = me.id; }
  me.mseat = n; R.milCam = null; R.milD = undefined; V.aimT = 0; RA.click();
  R.toast(MIL_SEATS[V.kind][n].n, '#9be564', 'b'); return true;
}
/** вылезти; force - без проверки (разбился, сменился режим) */
function milExit(R, force) {
  var me = R.me, V = R.milById && R.milById[me.mv]; if (!V) { me.mv = null; me.mseat = 0; document.body.classList.remove('milon'); return; }
  var s = V.st;
  if (!force) {
    if (V.kind === 'tank' ? Math.abs(s.vF || 0) > 3 || (s.sp || 0) > 3 : (!s.ground || Math.hypot(s.vx, s.vz) > 4)) { R.toast(V.kind === 'tank' ? 'СНАЧАЛА ОСТАНОВИСЬ' : 'СНАЧАЛА ПРИЗЕМЛИСЬ', '#aab0bc'); return; }
  }
  var seat = me.mseat || 0, side = (V.kind === 'tank' ? 2.9 : V.kind === 'heli' ? 3.2 : 4.4) * (seat % 2 ? 1 : -1), rx = Math.cos(s.a), rz = -Math.sin(s.a), ex = s.x - rx * side, ez = s.z - rz * side;
  if (rwInWater(ex, ez) || rwInBuilding(ex, ez, s.y + 0.5)) { ex = s.x + rx * side; ez = s.z + rz * side; }
  if (rwInWater(ex, ez) || rwInBuilding(ex, ez, s.y + 0.5)) { ex = s.x; ez = s.z; }
  if (seat === 0) V.by = null;
  me.mv = null; me.mseat = 0; V.idleT = 0; me.x = ex; me.z = ez; me.y = rwGroundH(ex, ez, s.y + 1.5); me.vx = me.vz = 0; me.vy = 0; me.jmp = false; me.a = s.a;
  if (!force && seat === 0) { s.vx = s.vz = s.vy = 0; s.vF = 0; s.w = 0; }
  R.footYaw = s.a; R.footPitch = -0.05; R.camPos = null; R.milCam = null; if (R.frig) R.frig.reset();
  document.body.classList.remove('milon'); RA.click();
  (R.sbBots || []).forEach(function (b) { if (b.mv && b.mv.V === V) milBotOut(R, b); }); // боты-стрелки вылезают с тобой
  if (!R.solo && seat === 0) netSend({ t: 'rmv', i: V.id, p: [Math.round(s.x * 10) / 10, Math.round(s.y * 10) / 10, Math.round(s.z * 10) / 10, Math.round(s.a * 100) / 100] });
}
/* шаг: вместо raceFootStep, когда me.mv */
function milStep(R, me, inp, dt) {
  var V = R.milById && R.milById[me.mv]; if (!V || V.dead > 0) { milExit(R, true); return; }
  var s = V.st;
  if ((me.mseat || 0) > 0) { me.x = s.x; me.z = s.z; me.y = s.y; me.a = s.a; me.vx = s.vx || 0; me.vz = s.vz || 0; me.vy = 0; me.vF = s.sp || 0; me.jmp = false; me.down = 0; me.sprint = false; return; } // стрелок едет с техникой
  var W = V.W || (V.W = milWorld(V.kind)), lock = me.wasted || R.jail > 0 || R.frozen || R.ended;
  var mi = { mz: lock ? 0 : inp.mz || 0, mx: lock ? 0 : inp.mx || 0, up: !lock && inp.jump ? 1 : 0, down: !lock && inp.nitro ? 1 : 0, yaw: R.footYaw, pitch: R.footPitch };
  var x0 = s.x, z0 = s.z, a0 = s.a;
  if (V.kind === 'tank') { mi.yaw = V.aimYaw === undefined ? R.footYaw : V.aimYaw; mi.pitch = V.aimPit || 0; tankStep(s, mi, dt, W); if (s.hit) { s.hit = 0; if (Math.abs(s.vF) > 4) R.shk.kick(0, 0.3, 0, 0.05, { f: 6, d: 10, dur: 0.4 }); } milCrush(R, V); }
  else if (V.kind === 'heli') { heliStep(s, mi, dt, W); if (s.hit) { s.hit = 0; milHurt(R, me, 30, 'wall'); } if (s.rpm > 0.5 && s.alt < 4) milCrush(R, V); }
  else { planeStep(s, mi, dt, W); if (s.ground && s.sp > 3) milCrush(R, V); }
  if (s.crash) { milDestroy(R, V, true, s.crash); return; }
  me.x = s.x; me.z = s.z; me.y = s.y; me.a = s.a; me.vx = s.vx; me.vz = s.vz; me.vy = 0; me.vF = s.sp; me.jmp = false; me.down = 0; me.sprint = false;
}
/** гусеницы и катки: сколько проехала каждая сторона (ход + разворот) */
function milTracks(V, dt) {
  if (V.kind !== 'tank' || !V.m.wheels.length) return;
  var s = V.st, p = V.trk0 || (V.trk0 = [s.x, s.z, s.a]), dx = s.x - p[0], dz = s.z - p[1], fw = dx * -Math.sin(s.a) + dz * -Math.cos(s.a), da = sbxNorm(s.a - p[2]);
  p[0] = s.x; p[1] = s.z; p[2] = s.a; if (Math.abs(fw) > 20) return;
  var turn = da * 1.37; milWheels(V.m, fw - turn, fw + turn);
}
/** танк давит машины, людей, мелочь; самолёт на разбеге и вертолёт у земли - тоже */
function milCrush(R, V) {
  var s = V.st, me = R.me, sp = Math.hypot(s.vx, s.vz); if (sp < 1.2) return;
  var r = V.kind === 'tank' ? 3.6 : V.kind === 'heli' ? 5 : 6.5, ux = s.vx / sp, uz = s.vz / sp;
  R.traffic.forEach(function (T) { if (T.stolen || T.wreck > 0) return; if (Math.hypot(T.x - s.x, T.z - s.z) < r + 1.2) { R.trafficHit(T, 999, me); RA.boom && RA.crash && RA.crash(0.6); R.shk.kick(ux, 0.4, uz, 0.05, { f: 5, d: 9, dur: 0.4 }); } });
  R.parkedCars.forEach(function (P) { if (!P.taken && !P.crushed && Math.hypot(P.x - s.x, P.z - s.z) < r + 1) { P.crushed = 1; R.boom(P.x, (P.y || 0) + 0.6, P.z, 0.7); if (P.m) P.m.scale.y = 0.45; if (R.city) cityOffense(R, 'wreck'); } });
  R.npcs.forEach(function (n) { if ((n.st === 'walk' || n.st === 'flee' || n.st === 'stand') && Math.hypot(n.x - s.x, n.z - s.z) < r) { raceNpcHit(R, n, ux * sp * 0.8, uz * sp * 0.8, true); if (R.city) cityOffense(R, 'kill'); } });
  (R.foes || []).forEach(function (f) { if (f.st === 'dead' || Math.hypot(f.x - s.x, f.z - s.z) > r || f.y > s.y + 3) return; var q = foeDamage(f, 999, 0, { id: me.id }); foeKnock(f, ux * 9, 4, uz * 9); sbxAfterHit(R, f, q, WEAPONS[WIDX.rpg]); });
  var crushP = function (P) { if (P.st || Math.hypot(P.x - s.x, P.z - s.z) > r) return; R.knock(P, R.propK[P.k].D, { x: s.x, z: s.z, vx: s.vx * 1.3, vz: s.vz * 1.3 }, sp, false); };
  if (R.pgrid) { var gx = Math.floor(s.x / 16), gz = Math.floor(s.z / 16); for (var a = gx - 1; a <= gx + 1; a++) for (var b = gz - 1; b <= gz + 1; b++) { var L = R.pgrid[a + ',' + b]; if (L) for (var q = 0; q < L.length; q++) crushP(R.props[L[q]]); } }
  else R.props.forEach(crushP);
}
var MIL_ARM = { tank: [0.12, 0.5], heli: [0.55, 1], plane: [0.55, 1] };
/** урон технике: я за рулём - сразу; стрелок - водителю ('rmh'), если он друг; техника без водителя - у меня */
function milHurt(R, me, amt, why, net) {
  var V = R.milById && R.milById[me.mv]; if (!V || V.dead > 0) return;
  var A = MIL_ARM[V.kind], k = why === 'boom' ? A[1] : A[0], d = amt * k;
  V.hitT = 0.25; R.shk.kick(Math.random() - 0.5, 0, Math.random() - 0.5, 0.015, { rp: 0.008, f: 8, d: 12, dur: 0.25 }); hap('light');
  if (SBX.hud) SBX.hud.hurt(d * 0.3);
  if (V.remoteBy && V.by !== me.id) { if (!net) netSend({ t: 'rmh', i: V.id, d: Math.round(d), to: V.remoteBy }); return; }
  V.st.hp -= d; if (V.st.hp <= 0) milDestroy(R, V, true, why);
}
/** взорвался: внутри - выкидывает и «ПОТРАЧЕНО» */
function milDestroy(R, V, mine, why) {
  var s = V.st, me = R.me, inside = me.mv === V.id;
  if (V.dead > 0) return; V.dead = 40; // сразу: взрыв ниже бьёт по технике рядом (и по этой же - без повторного взрыва)
  R.boom(s.x, s.y + 1.2, s.z, 2.2); setTimeout(function () { if (RACE.active) RACE.boom(s.x + 2, s.y + 2, s.z - 1, 1.4); }, 260);
  R.fx.gpu.burst('dark', s.x, s.y + 2, s.z, '#2a2624', R.fx.n(26), 3, 5, 3, 0, 0, { size: 4, spread: 4 });
  if (inside) { milExit(R, true); sbxExplode(R, s.x, s.y + 1, s.z, true, 1.6); if (me.hp > 0 && !me.wasted) sbxHurt(R, me, 999, 'boom'); }
  else if (mine) sbxExplode(R, s.x, s.y + 1, s.z, true, 1.4);
  if (why === 'water' && R.fx) R.fx.emit('splash', s.x, 0, s.z, '#cfe8ff', 40, 9, 1.2, 3);
  (R.sbBots || []).forEach(function (b) { if (b.mv && b.mv.V === V) { milBotOut(R, b); sbxBotHurt(R, b, 999, null, 0, 0); } });
  V.m.root.visible = false; V.by = null; V.remoteBy = null;
  R.toast(why === 'water' ? MIL[V.kind].n + ' - НА ДНЕ' : MIL[V.kind].n + ' - В КЛОЧЬЯ', '#ff7a1a');
  if (!R.solo && mine) netSend({ t: 'rmv', i: V.id, d: 1 });
}
/** куда смотрит прицел: точка на стене/земле/цели (10 раз в секунду) */
function milAim(R, V, dt) {
  V.aimT = (V.aimT || 0) - dt; if (V.aimT > 0 && V.aim) return V.aim;
  V.aimT = 0.1; var cam = R.cam, s = V.st, d = cam.getWorldDirection(_mlV), cp = cam.position;
  var t0 = Math.hypot(cp.x - s.x, cp.y - s.y - 1.5, cp.z - s.z) + (V.kind === 'tank' ? 4.5 : 9), h = sbxTrace(R, cp.x, cp.y, cp.z, d.x, d.y, d.z, t0, 650, null, V);
  V.aim = [cp.x + d.x * h.t, cp.y + d.y * h.t, cp.z + d.z * h.t];
  if (V.kind === 'tank' && !(R.me.mseat > 0)) { var gy = s.y + 2.1, dx = V.aim[0] - s.x, dz = V.aim[2] - s.z; V.aimYaw = Math.atan2(-dx, -dz); V.aimPit = Math.atan2(V.aim[1] - gy, Math.hypot(dx, dz)) - s.pitch; }
  return V.aim;
}
function milPt(V, local, node) { _mlV2.fromArray(local); (node || V.m.body).localToWorld(_mlV2); return _mlV2.clone(); }
/** турель места: поворот и наклон к точке aim (с пределами), плавно */
function milMountAim(V, seat, aim, dt) {
  var S = MIL_SEATS[V.kind][seat], m = S.m, N = V.m.N; if (!m || !N['m' + m + 'y']) return;
  var Y = N['m' + m + 'y'], P = N['m' + m + 'p'], cur = V.mt[seat] || (V.mt[seat] = [0, 0]);
  Y.parent.updateMatrixWorld(true); _mlM.copy(Y.parent.matrixWorld).invert(); _mlV.fromArray(aim).applyMatrix4(_mlM).sub(Y.position);
  var rest = Y.userData.r0 === undefined ? (Y.userData.r0 = Y.rotation.y) : Y.userData.r0;
  var yaw = sbxNorm(Math.atan2(-_mlV.x, -_mlV.z) - rest), pit = Math.atan2(_mlV.y - (P ? P.position.y : 0), Math.hypot(_mlV.x, _mlV.z));
  if (S.yl) yaw = clamp(yaw, S.yl[0], S.yl[1]); pit = clamp(pit, S.pl[0], S.pl[1]);
  var k = Math.min(1, dt * 7); cur[0] += sbxNorm(yaw - cur[0]) * k; cur[1] += (pit - cur[1]) * k;
}
function milMountPose(V) {
  var N = V.m.N; for (var s in V.mt) { var S = MIL_SEATS[V.kind][s]; if (!S || !S.m) continue; var Y = N['m' + S.m + 'y'], P = N['m' + S.m + 'p']; if (!Y) continue; if (Y.userData.r0 === undefined) Y.userData.r0 = Y.rotation.y; Y.rotation.y = Y.userData.r0 + V.mt[s][0]; if (P) P.rotation.x = V.mt[s][1]; }
}
/** выстрел снарядом/ракетой/гранатой/бомбой из пула ракет РПГ (sbxRockets летит, sbxExplode взрывает) */
function milProj(R, o, dir, sp, kk, w, vx, vy, vz, src) {
  var k = R.sbRk.filter(function (q) { return !q.on; })[0] || R.sbRk[0];
  k.on = true; k.own = true; k.kk = kk; k.x = o.x; k.y = o.y; k.z = o.z; k.vx = dir.x * sp + (vx || 0); k.vy = dir.y * sp + (vy || 0); k.vz = dir.z * sp + (vz || 0); k.t = 0; k.g.visible = true;
  k.grav = w && w.grav || 0; k.guide = w && w.guide || 0; k.life = w && (w.bomb || w.grav) ? 9 : 4; k.bomb = !!(w && w.bomb); k.aimV = null; k.src = src || null;
  k.g.position.copy(o); k.g.lookAt(o.x + dir.x, o.y + dir.y, o.z + dir.z);
  if (!R.solo) netSend({ t: 'rsx', k: 'k', p: [o.x, o.y, o.z, k.vx / Math.max(1, Math.hypot(k.vx, k.vy, k.vz)), k.vy / Math.max(1, Math.hypot(k.vx, k.vy, k.vz)), k.vz / Math.max(1, Math.hypot(k.vx, k.vy, k.vz))].map(function (v) { return Math.round(v * 100) / 100; }) });
  return k;
}
/** стрельба места seat (0 - водитель); who - кто стреляет (я или бот), aim - точка прицела */
function milFire(R, V, wi, dt, seat, aim, bot) {
  seat = seat || 0; var S = MIL_SEATS[V.kind][seat], w = S.w[wi], s = V.st, me = R.me, ga = sbxAudio(), G = V.m.G, key = seat + '_' + wi;
  if (!w) return;
  if (w.salvo && (V.rest || 0) > 0) return;
  if ((V.mcd[key] || 0) > 0) return; V.mcd[key] = w.cd;
  aim = aim || milAim(R, V, 0);
  V.m.root.updateMatrixWorld(true);
  var o, dir;
  if (seat === 0 && V.kind === 'tank') { o = wi === 0 ? milPt(V, G.muzzle, V.m.gun) : milPt(V, G.mg, V.m.gun); dir = milPt(V, [0, 0, -100], V.m.gun).sub(milPt(V, [0, 0, 0], V.m.gun)).normalize(); if (wi === 1) dir = new THREE.Vector3(aim[0] - o.x, aim[1] - o.y, aim[2] - o.z).normalize(); }
  else if (S.m) { var P = V.m.N['m' + S.m + 'p']; o = milPt(V, G.mounts[S.m], P); var bd = milPt(V, [0, 0, -100], P).sub(milPt(V, [0, 0, 0], P)).normalize(); dir = new THREE.Vector3(aim[0] - o.x, aim[1] - o.y, aim[2] - o.z).normalize(); if (dir.dot(bd) < 0.985) dir.copy(bd); }
  else { var list = w.from ? G[w.from] : null, at = list ? list[(V.pod++) % list.length] : G.gunAt; o = milPt(V, at); dir = new THREE.Vector3(aim[0] - o.x, aim[1] - o.y, aim[2] - o.z).normalize(); var fw = milPt(V, [0, 0, -100]).sub(milPt(V, [0, 0, 0])).normalize(); if (!w.guide && dir.dot(fw) < 0.5) dir.lerp(fw, 0.6).normalize(); if (w.bomb) dir.set(0, -1, 0); }
  if (w.sh) {
    var k = milProj(R, o, dir, w.sh[0] + (V.kind === 'tank' || w.bomb ? 0 : Math.hypot(s.vx, s.vz) * 0.9), w.sh[1], w, w.bomb ? s.vx : 0, w.bomb ? s.vy : 0, w.bomb ? s.vz : 0, V);
    if (w.guide) { k.aimV = V; k.seat = seat; k.bot = bot || null; }
    if (ga) { if (V.kind === 'tank' && !seat) ga.boom(0.9, 0); else if (w.bomb) ga.shot(WEAPONS[WIDX.deagle].sfx, 0.3, 0); else ga.rocket(w.grav ? 0.45 : 0.8); }
    R.fx.gpu.one('flash', o.x + dir.x, o.y + dir.y, o.z + dir.z, 0, 0, 0, 0.12, '#ffcf80', V.kind === 'tank' && !seat ? 4 : 1.6);
    if (!w.bomb) R.fx.emit('smoke', o.x, o.y, o.z, '#bbb', V.kind === 'tank' && !seat ? 18 : 6, V.kind === 'tank' && !seat ? 4 : 1.5, 1.4, V.kind === 'tank' && !seat ? 2.2 : 1.2);
    if (!bot) { if (V.kind === 'tank' && !seat) { R.shk.kick(-dir.x, 0.3, -dir.z, 0.09, { rp: 0.04, f: 4, d: 7, dur: 0.6 }); s.vF -= 1.2; } else R.shk.kick(-dir.x, 0, -dir.z, 0.012, { rp: 0.006, f: 7, d: 12, dur: 0.25 }); }
    if (w.salvo) { V.salvo++; if (V.salvo >= w.salvo) { V.salvo = 0; V.rest = w.rest; } }
  } else {
    var sp = w.hs[2], up = _mlV.set(0, 1, 0), rt = new THREE.Vector3().crossVectors(dir, up).normalize(), uv = new THREE.Vector3().crossVectors(rt, dir).normalize();
    var pd = dir.clone().addScaledVector(rt, (Math.random() - 0.5) * 2 * sp).addScaledVector(uv, (Math.random() - 0.5) * 2 * sp).normalize();
    var h = sbxTrace(R, o.x, o.y, o.z, pd.x, pd.y, pd.z, 0.8, w.hs[1], null, V), ex = o.x + pd.x * h.t, ey = o.y + pd.y * h.t, ez = o.z + pd.z * h.t;
    var wo = V.wo || (V.wo = Object.assign({}, WEAPONS[WIDX.ak], { id: 'mil' + V.kind, push: 5, head: 1.3, pellets: 1 }));
    if (h.k !== 'none' && !(bot && h.k === 'pl')) { var r = sbxApply(R, h, wo, pd, w.hs[0], ex, ey, ez); if (r && SBX.hud && !bot) SBX.hud.hit(!!r.dead); if (h.k === 'wall' && Math.random() < 0.3) R.fx.emit('dust', ex, ey, ez, '#9a9088', 3, 2, 0.6, 1.2); }
    raceTracer(R, o.x, o.y, o.z, ex, ey, ez); R.trBuf.push([o.x, o.y, o.z, ex, ey, ez].map(function (v) { return Math.round(v * 10) / 10; }));
    R.fx.gpu.one('flash', o.x + pd.x * 0.5, o.y + pd.y * 0.5, o.z + pd.z * 0.5, 0, 0, 0, 0.04, '#ffcf80', 0.9);
    if (ga) { var dc = Math.hypot(o.x - R.cam.position.x, o.z - R.cam.position.z); ga.shot(seat || V.kind === 'tank' ? WEAPONS[WIDX.ak].sfx : WEAPONS[WIDX.deagle].sfx, bot ? clamp(0.6 - dc / 120, 0.08, 0.5) : 0.75, 0); }
    if (!bot) R.shk.kick(-dir.x, 0, -dir.z, 0.004, { rp: 0.002, f: 9, d: 14, dur: 0.15 });
    if (!R.solo && R.trBuf.length >= 3) { netSend({ t: 'rtr', s: R.trBuf.slice(-4), w: WIDX.ak }); R.trBuf = []; }
  }
  if (!bot) { R.sbShots++; R.sbCombatT = 3; R.sbFired = R.t; }
  foeHear(R.foes || [], s.x, s.z, 110, { law: sbxLaw(R), id: me.id }); sbxPanic(R, s.x, s.z, 70);
}
/** управляемые ракеты доворачивают на прицел стрелка (из sbxRockets) */
function milGuide(R, k, dt) {
  if (!k.guide || !k.aimV) return; var V = k.aimV, me = R.me, aim = null;
  if (k.bot) aim = k.bot.mvAim; else if (me.mv === V.id && (me.mseat || 0) === k.seat) aim = V.aim;
  if (!aim) return;
  var sp = Math.hypot(k.vx, k.vy, k.vz) || 1, tx = aim[0] - k.x, ty = aim[1] - k.y, tz = aim[2] - k.z, tl = Math.hypot(tx, ty, tz) || 1;
  var f = Math.min(1, dt * k.guide); k.vx += (tx / tl * sp - k.vx) * f; k.vy += (ty / tl * sp - k.vy) * f; k.vz += (tz / tl * sp - k.vz) * f;
  var l = Math.hypot(k.vx, k.vy, k.vz) || 1; k.vx *= sp / l; k.vy *= sp / l; k.vz *= sp / l;
}
/* ---------- боты-стрелки (одиночная игра): садятся к тебе в технику и стреляют по бандитам ---------- */
function milBots(R, V, dt) {
  if (!R.sbBots || !R.sbBots.length || R.me.mseat !== 0) return;
  V.botT = (V.botT || 3) - dt; if (V.botT > 0) return; V.botT = 2.5 + Math.random() * 3;
  var seat = milFreeSeat(R, V, 1); if (seat < 0) return;
  var s = V.st; if (V.kind !== 'tank' && !s.ground) return; if (V.kind === 'tank' && (s.sp || 0) > 4) return;
  var b = R.sbBots.filter(function (q) { return !q.dead && !q.mv && !q.dance && Math.hypot(q.x - s.x, q.z - s.z) < 45; })[0]; if (!b) return;
  b.mv = { V: V, s: seat }; b.mvAim = null; b.mvT = 0; if (b.h) b.h.root.visible = false;
  R.toast(b.nick + ': ' + pick(['Я НА ПУЛЕМЁТ!', 'ПОДВИНЬСЯ, Я СТРЕЛОК', 'ВОЗЬМИ МЕНЯ!', 'ПРИКРОЮ!']) + ' · ' + MIL_SEATS[V.kind][seat].n, '#7bdff2');
}
function milBotOut(R, b) {
  var V = b.mv && b.mv.V; b.mv = null; if (b.h) b.h.root.visible = true; if (!V) return;
  var s = V.st, a = Math.random() * 6.28; b.x = s.x + Math.cos(a) * 4; b.z = s.z + Math.sin(a) * 4; if (rwInBuilding(b.x, b.z, s.y + 0.5) || rwInWater(b.x, b.z)) { b.x = s.x; b.z = s.z; } b.y = rwGroundH(b.x, b.z, s.y + 1.5); b.vx = b.vz = 0;
}
/** бот в технике: ищет враждебного врага, наводит турель, стреляет очередями */
function milBotCrew(R, b, dt) {
  var V = b.mv.V, seat = b.mv.s, s = V.st; if (!V || V.dead > 0) { milBotOut(R, b); return; }
  b.x = s.x; b.z = s.z; b.y = s.y; b.vx = b.vz = 0; b.mvT = (b.mvT || 0) - dt;
  if (b.mvT <= 0) {
    b.mvT = 0.4; b.mvTgt = null; var bd = 140;
    (R.foes || []).forEach(function (f) { if (f.st === 'dead' || !f.hostile || (f.T.law && !b.wanted)) return; var d = Math.hypot(f.x - s.x, f.z - s.z); if (d < bd && rwLOS(s.x, s.y + 2.5, s.z, f.x, f.y + 1.2, f.z)) { bd = d; b.mvTgt = f; } });
  }
  var t = b.mvTgt; if (t && t.st === 'dead') t = b.mvTgt = null;
  if (!t) return;
  b.mvAim = [t.x + (Math.random() - 0.5) * 1.2, t.y + 1.1, t.z + (Math.random() - 0.5) * 1.2];
  milMountAim(V, seat, b.mvAim, dt);
  var S = MIL_SEATS[V.kind][seat]; b.burst = (b.burst || 0) - dt; if (b.burst < -1.2) b.burst = 0.9 + Math.random() * 0.8;
  if (b.burst > 0 && S.m !== 0) milFire(R, V, S.w[1] && S.w[1].guide && Math.random() < 0.02 ? 1 : 0, dt, seat, b.mvAim, b);
}
/* каждый кадр (из sbxTick): модели, чужие водители и стрелки, турели, стрельба, звук, HUD, столкновения, возврат брошенной техники */
function milTick(R, dt) {
  if (!R.mil || !R.mil.length) return;
  var me = R.me, cp = R.cam.position;
  // чужие игроки в технике: водитель (mv) и стрелки (ms); спор за место - уступает больший id
  R.list.forEach(function (c) {
    if (!c.remote) return;
    if (Array.isArray(c.mv)) { var V = R.milById[c.mv[0]]; if (V) { if (V.by === me.id) { if (c.id < me.id) { var fs = milFreeSeat(R, V, 1); if (fs > 0) { V.by = null; me.mseat = fs; R.toast('ЗА РУЛЁМ ДРУГ - ТЫ ' + MIL_SEATS[V.kind][fs].n, '#ffd23f'); } else milExit(R, true); V.remoteBy = c.id; } } else V.remoteBy = c.id; } }
    if (Array.isArray(c.ms) && me.mv === c.ms[0] && (me.mseat || 0) === (c.ms[1] | 0) && me.mseat > 0 && c.id < me.id) { var V2 = R.milById[me.mv], f2 = V2 ? milFreeSeat(R, V2, 1) : -1; if (f2 > 0 && f2 !== me.mseat) me.mseat = f2; else milExit(R, true); }
  });
  R.milNear = me.foot && !me.mv && !me.pass && !me.wasted ? milNearest(R) : null;
  R.mil.forEach(function (V) {
    var s = V.st, m = V.m, c0;
    if (V.dead > 0) { V.dead -= dt; V.col.forEach(function (c) { c.h = -99; }); if (V.dead <= 0) milReset(R, V); return; }
    if (V.remoteBy) {
      var c = R.byId[V.remoteBy];
      if (!c || !Array.isArray(c.mv) || c.mv[0] !== V.id) { V.remoteBy = null; s.y = rwGroundH(s.x, s.z, s.y + 2); s.pitch = s.roll = 0; s.vx = s.vz = 0; s.sp = 0; }
      else { s.x = c.x; s.z = c.z; s.y = c.y || 0; s.a = c.mv[1] / 100; s.pitch = c.mv[2] / 100; s.roll = c.mv[3] / 100; s.tur = c.mv[4] / 100; s.gun = c.mv[5] / 100; s.rpm = c.mv[6] / 100; s.thr = s.rpm; if (c.mv[7] !== undefined) s.hp = c.mv[7];
        s.vx = c.vx || 0; s.vz = c.vz || 0; s.sp = Math.hypot(s.vx, s.vz); s.vF = s.sp; var gh = rwGroundH(s.x, s.z, s.y + 1); s.alt = s.y - gh; s.ground = s.alt < 0.6; }
    }
    if (V.by !== me.id && !V.remoteBy) {
      s.rpm = Math.max(0, s.rpm - dt * 0.25);
      var gH = rwGroundH(s.x, s.z, s.y + 1); if (s.y > gH + 0.05) { s.vy = (s.vy || 0) - 9.8 * dt; s.y = Math.max(gH, s.y + s.vy * dt); if (s.y <= gH) { s.vy = 0; s.pitch = s.roll = 0; s.ground = true; } } // брошенная в воздухе - падает
      var near = Math.hypot(s.x - me.x, s.z - me.z) < 300 || me.mv === V.id; R.list.forEach(function (c2) { if (c2.remote && Math.hypot(c2.x - s.x, c2.z - s.z) < 300) near = true; });
      if (Math.hypot(s.x - V.home[0], s.z - V.home[1]) > 30 && !near) { V.idleT += dt; if (V.idleT > 60) milReset(R, V); } else V.idleT = 0;
    }
    // турели стрелков: свои - к моему прицелу (ниже), друзья - по полю ms
    R.list.forEach(function (c3) { if (c3.remote && Array.isArray(c3.ms) && c3.ms[0] === V.id && c3.ms[1] > 0) { V.mt[c3.ms[1]] = [(c3.ms[2] || 0) / 100, (c3.ms[3] || 0) / 100]; } });
    // столкновения: круги вдоль корпуса
    var fx = -Math.sin(s.a), fz = -Math.cos(s.a), rx = Math.cos(s.a), rz = -Math.sin(s.a), CC = MIL_COL[V.kind];
    for (var q = 0; q < V.col.length; q++) { c0 = V.col[q]; var d = CC[q]; c0.x = s.x + fx * d[0] + rx * d[1]; c0.z = s.z + fz * d[0] + rz * d[1]; c0.r = d[2]; c0.y0 = s.y + d[3]; c0.h = s.y + d[4]; }
    milTracks(V, dt);
    var dcam = Math.hypot(s.x - cp.x, s.z - cp.z), vis = dcam < (V.by || V.remoteBy ? 1100 : 700); m.root.visible = vis; if (!vis) return; milLod(m, dcam < 140);
    m.root.position.set(s.x, s.y, s.z); m.root.rotation.set(s.pitch, s.a, -s.roll, 'YXZ');
    if (m.tur) { m.tur.rotation.y = s.tur; m.gun.rotation.x = s.gun; }
    if (m.rot) { V.rotA += s.rpm * dt * 26; m.rot.rotation.y = V.rotA; V.tailA += s.rpm * dt * 70; m.tail.rotation.x = V.tailA; }
    milMountPose(V);
    if (V.by || V.remoteBy) {
      if (V.kind === 'tank' && Math.random() < dt * 8) { var ex = m.G.exhaust[0]; m.root.updateMatrixWorld(true); var pe = milPt(V, ex); R.fx.emit('dark', pe.x, pe.y, pe.z, '#3d3a37', 1, 0.8, 1.2, 1.4); }
      if (V.kind === 'heli' && s.rpm > 0.6 && (s.alt || 0) < 14 && Math.random() < dt * 14) { var ga2 = Math.random() * 6.283, gr = 4 + Math.random() * 5, gy = rwGroundH(s.x, s.z, s.y); R.fx.gpu.one('dust', s.x + Math.cos(ga2) * gr, gy + 0.4, s.z + Math.sin(ga2) * gr, Math.cos(ga2) * 9, 0.6, Math.sin(ga2) * 9, 1.4, '#9c9186', 2.2, 0.7); }
      if (V.kind === 'plane' && s.thr > 0.5 && Math.random() < dt * 20) { m.root.updateMatrixWorld(true); m.G.nozzles.forEach(function (nz) { var pn = milPt(V, nz); R.fx.gpu.one('fire', pn.x, pn.y, pn.z, s.vx * 0.6, s.vy * 0.6, s.vz * 0.6, 0.12, '#ffb46a', 0.7 * s.thr, 0.6); }); }
    }
    if (s.hp < MIL[V.kind].hp * 0.35 && Math.random() < dt * 6) R.fx.emit('dark', s.x, s.y + 2.2, s.z, '#2b2826', 1, 1, 1.5, 1.8); // подбит - дымит
    for (var kk in V.mcd) V.mcd[kk] = Math.max(0, V.mcd[kk] - dt);
  });
  (R.sbBots || []).forEach(function (b) { if (b.mv && (!b.mv.V || b.mv.V.dead > 0)) milBotOut(R, b); });
  if (!me.mv) return;
  var V = R.milById[me.mv]; if (!V || V.dead > 0) return;
  if (V.rest > 0) { V.rest -= dt; }
  var aim = milAim(R, V, dt), seat = me.mseat || 0;
  if (seat > 0) milMountAim(V, seat, aim, dt);
  var lock = me.wasted || R.jail > 0 || R.frozen || R.ended;
  if (!lock && (R.keys.fire || R.tc.fire || R.mouseFire)) milFire(R, V, 0, dt, seat);
  if (!lock && (R.rmb || R.tc.aim)) milFire(R, V, 1, dt, seat);
  if (seat === 0) milBots(R, V, dt);
  R.milHudT = (R.milHudT || 0) - dt; if (R.milHudT <= 0) { R.milHudT = 0.1; milHud(R, V); }
}
function milHud(R, V) {
  var h = $('milHud'); if (!h) return; var s = V.st, S = MIL[V.kind], seat = R.me.mseat || 0, SE = MIL_SEATS[V.kind], W = SE[seat].w;
  h.querySelector('.n').textContent = S.n + (seat ? ' · ' + SE[seat].n : '');
  h.querySelector('.mlbar i').style.width = Math.max(0, s.hp / S.hp * 100).toFixed(0) + '%';
  h.classList.toggle('low', s.hp < S.hp * 0.35);
  var kmh = Math.round(Math.hypot(s.vx || 0, s.vy || 0, s.vz || 0) * 3.6), alt = V.kind === 'tank' ? '' : ' · ВЫС ' + Math.max(0, Math.round(s.alt || 0)) + ' м';
  h.querySelector('.s').textContent = kmh + ' км/ч' + alt + (V.kind === 'plane' && !seat ? ' · ГАЗ ' + Math.round(s.thr * 100) + '%' : '');
  var ws = W.map(function (w, i) { if (i && w.n === W[0].n) return null; var rd = w.salvo && V.rest > 0 ? 'ПЕРЕЗАРЯДКА' : (V.mcd[seat + '_' + i] || 0) > 0.3 ? 'ПЕРЕЗАРЯДКА' : 'ГОТОВ'; return (i ? (IS_TOUCH ? 'ЦЕЛЬ' : 'ПКМ') : (IS_TOUCH ? 'ОГОНЬ' : 'ЛКМ')) + ': ' + w.n + (w.sh ? ' - ' + rd : ''); }).filter(Boolean);
  h.querySelector('.w').textContent = ws.join(' · ');
  var occ = milOcc(R, V), crew = SE.map(function (q, i) { var id = occ[i], nm = !id ? '-' : id === R.me.id ? 'ТЫ' : ((R.byId[id] && R.byId[id].nick) || ((R.sbBots || []).filter(function (b) { return b.id === id; })[0] || {}).nick || 'друг'); return (i + 1) + ' ' + q.n.toLowerCase() + ': ' + nm; });
  h.querySelector('.c').textContent = crew.join(' · ');
  if (V.kind === 'plane' && !s.ground && s.sp < MIL.plane.vStall * 1.15 && !seat) h.querySelector('.s').textContent += ' · СВАЛИВАНИЕ!';
}
/* камера: за техникой по направлению взгляда (мышь), стрела не в дома и не под землю; у стрелков - своя дистанция */
function milCamera(R, rdt) {
  var me = R.me, V = R.milById[me.mv]; if (!V) return null;
  var s = V.st, seat = me.mseat || 0, SC = MIL_SEATS[V.kind][seat], D = SC.cam || MIL_DIST[V.kind], yaw = R.footYaw, pit = R.footPitch, cpit = Math.cos(pit);
  var dx = -Math.sin(yaw) * cpit, dy = Math.sin(pit), dz = -Math.cos(yaw) * cpit;
  var o = R._mc || (R._mc = { pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 70, roll: 0 }), tx = s.x, ty = s.y + D[1] * 0.6, tz = s.z;
  if (SC.m && V.m.N['m' + SC.m + 'y']) { V.m.root.updateMatrixWorld(true); var mp = V.m.N['m' + SC.m + 'y'].getWorldPosition(_mlV2); tx = mp.x; ty = mp.y + D[1] * 0.35; tz = mp.z; }
  var dist = D[0] * (1 + Math.min(0.35, (s.sp || 0) / 260)), dd = dist;
  for (var k = 1; k <= 10; k++) { var f = k / 10 * dist, px = tx - dx * f, py = ty - dy * f + D[1] * 0.4 * k / 10, pz = tz - dz * f; if (rwInBuilding(px, pz, py) || py < rwGroundH(px, pz, py) + 0.6) { dd = Math.max(3, f - 1); break; } }
  R.milD = R.milD === undefined ? dd : (dd < R.milD ? dd : R.milD + (dd - R.milD) * Math.min(1, rdt * 2));
  var cx = tx - dx * R.milD, cy = ty - dy * R.milD + D[1] * 0.4 * R.milD / dist, cz = tz - dz * R.milD;
  cy = Math.max(cy, rwGroundH(cx, cz, cy) + 0.8);
  if (!R.milCam) { R.milCam = new THREE.Vector3(cx, cy, cz); } else { var kk = 1 - Math.exp(-rdt * 14); R.milCam.x += (cx - R.milCam.x) * kk; R.milCam.y += (cy - R.milCam.y) * kk; R.milCam.z += (cz - R.milCam.z) * kk; }
  o.pos.copy(R.milCam); o.look.set(tx + dx * 60, ty + dy * 60, tz + dz * 60);
  var fov = 68 + clamp((s.sp || 0) / 120, 0, 1) * 12; o.fov += (fov - o.fov) * Math.min(1, rdt * 4);
  o.roll = seat ? 0 : V.kind === 'plane' ? -s.roll * 0.25 : V.kind === 'heli' ? -s.roll * 0.12 : 0;
  R.camPos = o.pos; return o;
}
function milSound(RAo, R, t, dt) {
  var me = R.me, V = R.milById[me.mv]; if (!V) return; var s = V.st, E = RAo.eng[0];
  E.profile(MIL_ENG[V.kind]);
  var thr = V.kind === 'tank' ? Math.min(1, Math.abs(s.vF || 0) / 10 + (s.rpm > 0.5 ? 0.3 : 0)) : V.kind === 'heli' ? 0.4 + 0.6 * s.rpm : s.thr;
  E.update(t, { rpm: V.kind === 'tank' ? s.rpm : V.kind === 'heli' ? s.rpm * 0.9 : 0.15 + 0.85 * s.rpm, thr: thr, g: 1, standing: false, vol: V.kind === 'heli' ? 0.09 * (0.2 + 0.8 * s.rpm) : 0.075, pan: 0, dop: 1, hp: 100 }, dt);
}
/* миникарта: техника - буквы */
function milMinimap(R, x, X, Y) {
  (R.mil || []).forEach(function (V) {
    if (V.dead > 0 || V.id === R.me.mv) return; var s = V.st, px = X(s.x), py = Y(s.z); if (px < 4 || py < 4 || px > x.canvas.width - 4 || py > x.canvas.height - 4) return;
    x.fillStyle = V.by || V.remoteBy ? '#3a1d12' : '#1d2a12'; x.beginPath(); x.arc(px, py, 7, 0, 7); x.fill(); x.fillStyle = '#b8e86a'; x.font = 'bold 10px Inter, sans-serif'; x.fillText(MIL_LTR[V.kind], px - 3.5, py + 3.5);
  });
}
/* сеть: друг вылез/взорвал - ставим технику туда же; урон от стрелка - мне, если я за рулём */
function milNet(R, m) {
  var V = R.milById && R.milById[m.i]; if (!V) return;
  if (m.t === 'rmh') { if (V.by === R.me.id && m.to === R.me.id) { V.st.hp -= Math.max(0, +m.d || 0); V.hitT = 0.25; if (V.st.hp <= 0) milDestroy(R, V, true, 'boom'); } return; }
  if (m.d) {
    if (V.dead <= 0) { V.m.root.visible = false; V.dead = 40; R.boom(V.st.x, V.st.y + 1.2, V.st.z, 2); }
    if (R.me.mv === V.id && V.by !== R.me.id) { milExit(R, true); if (R.me.hp > 0 && !R.me.wasted) sbxHurt(R, R.me, 999, 'boom'); } // сидел стрелком - взорвался вместе с техникой
    V.by = V.by === R.me.id ? V.by : null; V.remoteBy = null; return;
  }
  if (Array.isArray(m.p) && V.by !== R.me.id) { V.remoteBy = null; V.st.x = +m.p[0] || 0; V.st.y = +m.p[1] || 0; V.st.z = +m.p[2] || 0; V.st.a = +m.p[3] || 0; V.st.pitch = V.st.roll = 0; V.st.vx = V.st.vz = V.st.vy = 0; V.st.ground = true; }
}
/** попадание по технике пулей/взрывом от меня: чужой водитель - ему ('rmh'), пустая - у меня (и всем, если взорвалась) */
function milShot(R, V, dmg, boom) {
  if (!V || V.dead > 0) return; var A = MIL_ARM[V.kind], d = dmg * (boom ? A[1] : A[0]);
  if (V.by === R.me.id) return;
  if (V.remoteBy) { netSend({ t: 'rmh', i: V.id, d: Math.round(d), to: V.remoteBy }); return; }
  V.st.hp -= d; if (V.st.hp <= 0) milDestroy(R, V, true, 'boom');
}

/* запуск: исполняемый код всех модулей строго в исходном порядке */
/* 7.19: антиалиасинг бликов (Kaplanyan/Tokuyoshi): если нормаль (с картой рельефа) быстро меняется от пикселя к пикселю - на мокром
   асфальте, плитке, камне, лаке вдали - шероховатость поднимается на дисперсию нормали в пикселе. Иначе узкие блики фонарей «искрят» и мерцают при движении. */
THREE.ShaderChunk.lights_physical_fragment = THREE.ShaderChunk.lights_physical_fragment.replace('material.roughness = min( material.roughness, 1.0 );',
  '{ vec3 sdu = dFdx( normal ), sdv = dFdy( normal ); float sk = min( 0.5 * ( dot( sdu, sdu ) + dot( sdv, sdv ) ), 0.18 ); material.roughness = sqrt( min( material.roughness * material.roughness + sk, 1.0 ) ); }\nmaterial.roughness = min( material.roughness, 1.0 );');
/* 7.19: камера теней луны ходит за машиной шагами в один тексель карты теней (в осях света) - иначе края теней «плывут» и мерцают при движении */
SUN_OFF = new THREE.Vector3(-35, 70, 28); SUN_Z = SUN_OFF.clone().normalize(); SUN_X = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), SUN_Z).normalize(); SUN_Y = new THREE.Vector3().crossVectors(SUN_Z, SUN_X); SUN_T = new THREE.Vector3();
/* 7.18: рассеянный свет HDRI-окружения слабее отражённого (ночью стены освещают фонари, а не небо), блики и отражения - в полную силу */
/* 9.5: днём небо светит в полную силу - ослабление рассеянного света окружения убрано (ночь теперь только по R.weatherForce) */
/* 9.5: дымка перспективы как FogExp2 (плотнее к горизонту, мягкое начало), но на прежних fogNear/fogFar - свои шейдеры
   (дальние кварталы, неон, частицы) и культинг по дальности продолжают работать с near/far */
THREE.ShaderChunk.fog_fragment = THREE.ShaderChunk.fog_fragment.replace('float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );',
  'float fogD = max( vFogDepth - fogNear, 0.0 ) / max( fogFar - fogNear, 1.0 ); float fogFactor = max( 1.0 - exp( - fogD * fogD * 1.4 ), smoothstep( 0.8, 1.0, fogD ) );');
Load.set('code', 'ok'); Load.set('city', 'run'); Load.tip();
/* этап 2.5: карта - центр Петербурга по OpenStreetMap (1:1); старая выдуманная карта - #map=old */
MAPID = /[#&]map=old\b/.test(location.hash) ? 'old' : 'spb'; SPB = { data: null, err: null };
if (MAPID === 'spb') {
  loadSpb().then(function (d) { SPB.data = d; }).catch(function (e) { SPB.err = e; if (window.console) console.error(e); });
  (function () { var wl = document.querySelector('.ld-ln[data-s="world"] span'); if (wl) wl.textContent = 'Невский, дома и дворы'; })();
}
QL.init(); // пресет качества выбираем до создания рендера: от него зависит сглаживание
/* этап 2: управление цветом включено, свет в физических единицах; множители - для перевода старых значений */
LIGHT_K = 1; POINT_K = 4 * Math.PI; PBR = QL.Q.p.pbr; CLEARCOAT = !!QL.Q.p.clearcoat;
GU.uLit.value = LOOK.menuLit;
document.addEventListener('visibilitychange', function () {
  if (!Snd.ctx) return;
  if (document.hidden) Snd.ctx.suspend(); else Snd.ctx.resume();
});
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
  var heavy = (RW.mirLast || 0) - (MIR.k.value > 0.02 ? RW.mirror.calls : 0) > 230;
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
BUILDERS = {
  coin_coin: function () { return buildCoin('coin'); }, coin_gold: function () { return buildCoin('gold'); }, coin_neest: function () { return buildCoin('neest'); },
  belaz_00: function () { return buildBelaz(false, 0); }, belaz_01: function () { return buildBelaz(false, 1); }, belaz_10: function () { return buildBelaz(true, 0); }, belaz_11: function () { return buildBelaz(true, 1); },
  bigarch: buildBigArch
};
['babka', 'samokat', 'courier', 'kassa', 'icicle', 'barrier', 'arch', 'trap', 'post'].forEach(function (k) { BUILDERS[k] = function () { return addOutline(buildEnemy(k), 0.02); }; });
['magnet', 'card', 'helmet', 'drone', 'energy', 'sneakers', 'pyshka', 'keys'].forEach(function (k) { BUILDERS['pw_' + k] = function () { return addOutline(buildPickup(k), 0.018); }; });
['belaz_00', 'belaz_01', 'belaz_10', 'belaz_11', 'coin_coin', 'coin_gold', 'coin_neest'].forEach(function (k) { var b = BUILDERS[k]; BUILDERS[k] = function () { return addOutline(b(), k.indexOf('coin') === 0 ? 0.016 : 0.03); }; });
/* этап 2.4: петербургская палитра фасадов - охра, жёлтый, терракота, розовый, фисташковый, голубой, крем, серый */
SPB_COLS = ['#d8b25a', '#e6cc88', '#c77d62', '#d9a29c', '#a9bf98', '#9fb5c9', '#e4d6b4', '#b6b2a8', '#dfa57e', '#9cc4b2', '#c9b98f', '#e8bfa0'].map(function (c) { return new THREE.Color(c); });
/* ================= МУЛЬТЯШНЫЙ ШЕЙДИНГ И КОНТУР ================= */
TOON_GRAD = (function () { var d = new Uint8Array([90, 160, 215, 255]); var t = new THREE.DataTexture(d, 4, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
TODC = TOD.map(function (k) { var o = {}; for (var p in k) o[p] = (typeof k[p] === 'string' && k[p][0] === '#') ? new THREE.Color(k[p]) : k[p]; return o; });
TC = new THREE.Color();
NET = { mode: 'run', conns: [], roster: [], peers: {}, inRoom: false, hostId: null, hostHeard: 0, nick: '', peer: null, conn: null, host: false, role: 'gegich', connected: false, bc: null, mq: [], id: '', seq: 0, last: {}, peerFrom: null, heard: 0, timers: [],
  seen: {}, caps: {}, sentAt: {}, ep: 0, rk: 0, hrk: 0, hlv: 0, // этап 6.2: кого когда слышали, что умеют (nv, брокеры), когда что отправили (задержка брокеров по эху), эпоха хоста
  K: null, mac: null, ekp: null, ekOf: {}, kw: {}, kwBusy: {}, unwr: 0, bad: 0, authN: 0, // этап 6.3
  bots: (function () { try { return Math.min(2, Math.max(0, +localStorage.getItem('gegich_bots') || 0)); } catch (e) { return 0; } })(), roomBots: 0, raceBots: [], botBy: {}, bseq: {} }; // этап 6.5: боты-полицейские хоста в онлайн-погоне: ключ комнаты и его HMAC, своя пара ECDH, открытые половины игроков, ключ для них (у хоста); отброшено/проверено
(function () { var m = location.hash.match(/broker=([^&]+)/); if (m) BROKERS = decodeURIComponent(m[1]).split('|'); })(); // для тестов: свой брокер или несколько через |
document.addEventListener('visibilitychange', function () { if (document.hidden) netSessSave(); });
window.addEventListener('pagehide', function () { netSessSave(); });
Array.prototype.forEach.call(document.querySelectorAll('#roomMode .ck[data-cm]'), function (el) {
  el.addEventListener('click', function () {
    if (!NET.host || NET.mode !== 'race') return;
    var c = el.getAttribute('data-cm') === '1';
    if (c && !netCoopOk()) { lobbyStatus('Город вместе: у кого-то в комнате старая версия игры', '#ff5a5f'); return; }
    NET.coop = c; Snd.click && Snd.click(); roomBroadcast(); renderPlayers();
  });
});
document.addEventListener('visibilitychange', function () { if (!document.hidden) netWake(); });
window.addEventListener('online', netWake);
IS_TOUCH = (window.matchMedia && matchMedia('(pointer: coarse)').matches) || ('ontouchstart' in window);
if (IS_TOUCH) document.body.classList.add('touch');
BOOT_ROOM = (function () { var m = location.hash.match(/room=([A-Za-z0-9]{5})/); return m ? m[1].toUpperCase() : ''; })();
window.__tgLoaded = tgInit; setTimeout(tgInit, 0);
layoutMode();
window.addEventListener('resize', function () { layoutMode(); setTimeout(resize, 60); });
document.addEventListener('fullscreenchange', function () { layoutMode(); setTimeout(resize, 120); });
menuEl = $('menu'); overEl = $('over'); hudEl = $('hud'); sndBtn = $('snd'); carBtn = $('carBtn');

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
  RACE.stop(); netReset(); VS = null; RAND = Math.random;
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
Batch.prototype.add = function (key, material, geo, x, y, z, ry, rx, rz) { if (!this.list[key]) { this.list[key] = []; this.mats[key] = material; } this.list[key].push({ geo: geo, x: x, y: y, z: z, ry: ry, rx: rx, rz: rz }); };
Batch.prototype.addC = function (key, material, geo, x, y, z, col, ry) { this.add(key, material, geo, x, y, z, ry); var L = this.list[key]; L[L.length - 1].col = col; };
Batch.prototype.addM = function (key, material, geo, matrix) { if (!this.list[key]) { this.list[key] = []; this.mats[key] = material; } this.list[key].push({ geo: geo, m: matrix }); };
Batch.prototype.flush = function (parent) {
  var multi = renderer.extensions.has('WEBGL_multi_draw'), cls = {}, k;
  function put(ms, cast) { ms.castShadow = cast; ms.receiveShadow = true; ms.matrixAutoUpdate = false; ms.updateMatrix(); parent.add(ms); }
  for (k in this.list) {
    var cast = !!QL.Q.p.shadows && !/^(mark|slab|curb|pit)/.test(k) && (!/^st/.test(k) || !!QL.Q.p.detailShadows), pc = multi ? plainClass(this.mats[k]) : null; // без теней - не делим батчи
    // BatchedMesh: один вызов отрисовки на материал, но с отсечением каждого объекта
    // по камере и по камере теней. Без WEBGL_multi_draw - старая склейка.
    if (pc) { pc = (cast ? 'c' : 'n') + pc; (cls[pc] = cls[pc] || { cast: cast, keys: [] }).keys.push(k); continue; }
    var colored = multi && !!this.list[k][0].col;
    put(multi ? batchBuild(this.list[k], batchMat(this.mats[k]), colored) : new THREE.Mesh(geoMerge(this.list[k]), this.mats[k]), cast);
  }
  // этап 2.2: батчи, у которых материалы отличаются только цветом, сливаются в один - цвет хранится у экземпляра
  for (var c in cls) {
    var C = cls[c], self = this;
    if (C.keys.length === 1) { put(batchBuild(this.list[C.keys[0]], batchMat(this.mats[C.keys[0]])), C.cast); continue; }
    var items = [];
    C.keys.forEach(function (kk) { var col = self.mats[kk].color; self.list[kk].forEach(function (it) { it.col = col; items.push(it); }); });
    var wm = BATCH_WHITE[c]; if (!wm) { var m0 = this.mats[C.keys[0]]; wm = BATCH_WHITE[c] = m0.clone(); if (m0.userData.keepPatch) copyPatch(m0, wm); wm.color.set(1, 1, 1); } /* 7.12: камень с текстурой не теряет шейдер */
    put(batchBuild(items, wm, true), C.cast);
  }
  this.list = {}; this.mats = {};
};
/* у батчей свои копии материалов: иначе общий материал переключает шейдер обычный/батч каждый кадр */
BATCH_MATS = new Map();
/* геометрия для батча: только position/normal/uv и обязательно с индексом */
BATCH_GEO = new Map();
/*
 * Этап 2.2: машины трафика и припаркованные рисуются через BatchedMesh - по одному вызову на материал на все машины
 * (было ~2-3 вызова на каждую). Логика игры по-прежнему двигает модель машины (T.m), а её непрозрачные меши
 * скрыты: каждый кадр их матрицы и видимость переносятся в батч. Обгоревшая машина - тёмный цвет экземпляра.
 */
CB_SV = new THREE.Vector3();
CarBatch.prototype.add = function (root) {
  root.updateMatrixWorld(true);
  var self = this, inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), rec = { root: root, parts: [], burnt: false };
  root.traverse(function (o) {
    if (!o.isMesh || o.isInstancedMesh || o.isBatchedMesh || Array.isArray(o.material) || o.material.transparent || !o.visible) return;
    var B = self.byMat.get(o.material); if (!B) { B = { mat: o.material, parts: [] }; self.byMat.set(o.material, B); }
    var part = { o: o, B: B, local: new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld), id: -1, tint: o.userData.tint ? new THREE.Vector4(o.userData.tint.r, o.userData.tint.g, o.userData.tint.b, 1) : null };
    B.parts.push(part); rec.parts.push(part);
  });
  this.items.push(rec);
};
CarBatch.prototype.build = function (sc) {
  var self = this;
  this.byMat.forEach(function (B) {
    var names = Object.keys(B.parts[0].o.geometry.attributes).sort().join(), vC = 0, iC = 0, geos = new Map();
    if (B.parts.some(function (p) { return Object.keys(p.o.geometry.attributes).sort().join() !== names; })) return; // разный набор атрибутов - оставляем как есть
    B.parts.forEach(function (p) { var g = p.o.geometry; if (!g.index) { var c = g.attributes.position.count, ix = new Uint32Array(c); for (var i = 0; i < c; i++) ix[i] = i; g.setIndex(new THREE.BufferAttribute(ix, 1)); } if (!geos.has(g)) { geos.set(g, -1); vC += g.attributes.position.count; iC += g.index.count; } });
    var m = batchMat(B.mat), bm = new THREE.BatchedMesh(B.parts.length, vC, iC, m);
    bm.sortObjects = false; bm.perObjectFrustumCulled = true; bm.castShadow = true; bm.receiveShadow = true;
    bm.boundingSphere = self.bs; // общая сфера всех машин - пересчитывается каждый кадр (иначе батч отсекался по старым местам машин, и машины пропадали)
    B.parts.forEach(function (p) { var g = p.o.geometry, gid = geos.get(g); if (gid < 0) { gid = bm.addGeometry(g); geos.set(g, gid); } p.id = bm.addInstance(gid); bm.setColorAt(p.id, p.tint || CB_WHITE); p.o.visible = false; p.bm = bm; });
    sc.add(bm); self.batches.push(bm);
  });
  // исходные геометрии моделей теперь лежат в батчах - у скрытых мешей их убираем (память телефона: ~1 МБ на машину)
  this.items.forEach(function (R) { R.parts.forEach(function (p) { if (p.bm) p.o.geometry = CB_EMPTY; }); });
};
CB_EMPTY = new THREE.BufferGeometry();
CB_M = new THREE.Matrix4(); CB_DARK = new THREE.Vector4(0.3, 0.28, 0.27, 1); CB_DARKP = new THREE.Vector4(0.1, 0.09, 0.08, 0.35); CB_WHITE = new THREE.Vector4(1, 1, 1, 1);
GlowBatch.prototype.scan = function (roots) {
  var self = this;
  roots.forEach(function (r) { r.traverse(function (o) { if (o.isSprite && o.material.map === GLOW && o.material.blending === THREE.AdditiveBlending && self.list.length < self.max) { o.layers.set(1); self.list.push(o); } }); });
};
GB_V = new THREE.Vector3();
GlowBatch.prototype.update = function (fog) {
  var n = 0, P = this.pos.array, S = this.size.array, C = this.col.array;
  for (var i = 0; i < this.list.length; i++) {
    var s = this.list[i], m = s.material, op = m.opacity, o = s, vis = op > 0.01;
    while (vis && o) { if (!o.visible) vis = false; o = o.parent; }
    if (!vis) continue;
    s.updateWorldMatrix(true, false);
    var e = s.matrixWorld.elements; P[n * 3] = e[12]; P[n * 3 + 1] = e[13]; P[n * 3 + 2] = e[14];
    S[n] = GB_V.set(e[0], e[1], e[2]).length();
    op *= LOOK.glowK * DAY.glow; C[n * 3] = m.color.r * op; C[n * 3 + 1] = m.color.g * op; C[n * 3 + 2] = m.color.b * op; n++;
  }
  this.mesh.geometry.instanceCount = n; this.pos.needsUpdate = this.size.needsUpdate = this.col.needsUpdate = true;
  if (fog) this.mat.uniforms.uFog.value.set(fog.near, fog.far);
  // отражения: огни на высоте машины (не пламя нитро под днищем) - полосой на мокром асфальте под ними
  var SK = this.streak;
  if (SK && DAY.on) SK.count = 0; // 9.5: днём асфальт сухой - отражений огней нет
  if (SK && !DAY.on) {
    var k = 0, M = GB_M, cc = GB_C;
    for (var j = 0; j < n && k < SK.instanceMatrix.count; j++) {
      var y = P[j * 3 + 1]; if (y < 0.35 || y > 2.6 || S[j] < 0.7) continue;
      M.makeTranslation(P[j * 3], 0.046, P[j * 3 + 2]); SK.setMatrixAt(k, M);
      cc.setRGB(C[j * 3], C[j * 3 + 1], C[j * 3 + 2]); SK.setColorAt(k, cc); k++;
    }
    SK.count = k; SK.instanceMatrix.needsUpdate = true; if (SK.instanceColor) SK.instanceColor.needsUpdate = true;
  }
};
GB_M = new THREE.Matrix4(); GB_C = new THREE.Color();
CarBatch.prototype.update = function (cam) {
  var box = this.box; box.makeEmpty();
  if (!this.shd && CM && CM.sh && this.items.length) { // 7.16: мягкая тень-пятно под каждой машиной потока (один вызов)
    var sg = new THREE.PlaneGeometry(1, 1); sg.rotateX(-Math.PI / 2); this.shd = new THREE.InstancedMesh(sg, CM.sh, this.items.length); this.shd.frustumCulled = false; this.shd.renderOrder = 1;
    this.items.forEach(function (R) { var b = new THREE.Box3().setFromObject(R.root), sz = b.getSize(new THREE.Vector3()); R.sw = Math.max(1.6, Math.min(sz.x, sz.z)) * 1.35; R.sl = Math.max(3.5, Math.max(sz.x, sz.z)) * 1.12; });
    (this.batches[0] && this.batches[0].parent || RW.scene).add(this.shd);
  }
  var SH = this.shd, sn = 0;
  for (var i = 0; i < this.items.length; i++) {
    var R = this.items[i], root = R.root, vis = root.visible && (!root.parent || root.parent.visible), burnt = !!root.userData.burnt;
    if (vis && cam) { var cdx = root.position.x - cam.position.x, cdz = root.position.z - cam.position.z; vis = cdx * cdx + cdz * cdz < 52900; } // дальше 230 м машины - точки в тумане
    if (vis) { root.updateMatrix(); box.expandByPoint(root.position); if (SH) { CB_M.makeRotationY(root.rotation.y); CB_M.scale(CB_SV.set(R.sw, 1, R.sl)); CB_M.setPosition(root.position.x, root.position.y + 0.045, root.position.z); SH.setMatrixAt(sn++, CB_M); } }
    for (var j = 0; j < R.parts.length; j++) {
      var p = R.parts[j]; if (!p.bm) continue;
      p.bm.setVisibleAt(p.id, vis);
      if (vis) p.bm.setMatrixAt(p.id, CB_M.multiplyMatrices(root.matrix, p.local));
      if (burnt !== R.burnt) p.bm.setColorAt(p.id, burnt ? (p.tint ? CB_DARKP : CB_DARK) : (p.tint || CB_WHITE));
    }
    R.burnt = burnt;
  }
  if (SH) { SH.count = sn; SH.instanceMatrix.needsUpdate = true; }
  if (box.isEmpty()) { this.bs.center.set(0, -1e5, 0); this.bs.radius = 1; } else { box.getBoundingSphere(this.bs); this.bs.radius += 7; } // + длина машины и поднятый кузов
};
RFx.prototype.emit = function (sys, x, y, z, col, n, spd, life, up, vx, vz, o) {
  if (n > 2) n = Math.max(2, Math.round(n * this.q));
  else if (this.q < 1 && Math.random() > this.q * 1.6) return; // поштучные (каждый кадр) - реже на слабых пресетах
  this.gpu.burst(sys, x, y, z, RFX_COL[sys] && (sys !== 'dust' || !col) ? RFX_COL[sys] : col, n, spd, life, up, vx, vz, o);
};
/* сколько частиц на пресете (для составных эффектов) */
RFx.prototype.n = function (v) { return Math.max(1, Math.round(v * this.q)); };
/* попадание пули или осколка в стену/землю: искры, пыль, крошка */
RFx.prototype.impact = function (x, y, z, col) {
  var G = this.gpu; G.burst('spark', x, y, z, '#ffd9a0', this.n(3), 3, 0.3, 1);
  G.burst('dust', x, y, z, col || '#9a9086', 1 + (Math.random() < this.q ? 1 : 0), 0.6, 0.9, 0.5, 0, 0, { size: 0.5 });
  if (Math.random() < this.q) G.debris(x, y, z, col || '#8a8580', 2, 2.2, 2, 0.035, 0, 0, 2.5);
};
RFx.prototype.skid = function (x, z, a, y) {
  var M = new THREE.Matrix4(), R = new THREE.Matrix4(); M.makeRotationY(a); R.makeRotationX(-Math.PI / 2); M.multiply(R); M.setPosition(x, (y || 0) + 0.035, z);
  this.sk.setMatrixAt(this.skI, M); this.skI = (this.skI + 1) % 360; this.sk.instanceMatrix.needsUpdate = true;
};
RFx.prototype.update = function (dt) {
  this.gpu.update(dt);
  for (var d = this.debris.length - 1; d >= 0; d--) {
    var D = this.debris[d]; D.t -= dt;
    if (!D.rest) { D.vy -= 20 * dt; D.o.position.x += D.vx * dt; D.o.position.y += D.vy * dt; D.o.position.z += D.vz * dt; D.o.rotation.x += D.wx * dt; D.o.rotation.z += D.wz * dt; if (D.o.position.y < 0.1) { D.o.position.y = 0.1; D.vy *= -0.3; D.vx *= 0.6; D.vz *= 0.6; D.wx *= 0.5; D.wz *= 0.5; if (Math.abs(D.vy) < 1) D.rest = true; } }
    if (D.t < 1) D.o.scale.setScalar(Math.max(0.01, D.t));
    if (D.t <= 0) { this.sc.remove(D.o); if (D.own) D.own.forEach(function (gg) { gg.dispose(); }); this.debris.splice(d, 1); }
  }
};
RFx.prototype.flingPieces = function (pieces, body, car) {
  body.updateMatrixWorld(true);
  var g = new THREE.Group(), bb = new THREE.Box3(), c = new THREE.Vector3();
  pieces.forEach(function (m) { m.geometry.computeBoundingBox(); bb.union(m.geometry.boundingBox); });
  bb.getCenter(c); pieces.forEach(function (m) { m.geometry.translate(-c.x, -c.y, -c.z); m.castShadow = true; g.add(m); });
  body.matrixWorld.decompose(g.position, g.quaternion, g.scale); g.position.copy(c.applyMatrix4(body.matrixWorld));
  this.sc.add(g);
  this.debris.push({ o: g, vx: (car.vx || 0) * 0.6 + rnd(-4, 4), vy: rnd(4, 8), vz: (car.vz || 0) * 0.6 + rnd(-4, 4), wx: rnd(-9, 9), wz: rnd(-9, 9), t: 9, own: pieces.map(function (m) { return m.geometry; }) });
};
RFx.prototype.fling = function (src, car) {
  src.updateMatrixWorld(true);
  var o = src.clone(); src.matrixWorld.decompose(o.position, o.quaternion, o.scale); this.sc.add(o);
  this.debris.push({ o: o, vx: (car.vx || 0) * 0.6 + rnd(-4, 4), vy: rnd(4, 8), vz: (car.vz || 0) * 0.6 + rnd(-4, 4), wx: rnd(-9, 9), wz: rnd(-9, 9), t: 9 });
  src.visible = false;
};
window.addEventListener('keydown', function (e) {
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
voiceRegister('vasya', ONB_LINES.concat(VASYA_CALL, VASYA_GIVE, VASYA_BAD, VASYA_COP, VASYA_GEG, VASYA_DODGE, VASYA_LINES), 'Вася'); voiceRegister('dps', MEGAPHONE, 'ДПС (мегафон)', 'mega'); // этап 5.4: голоса друзей
['pointerdown', 'keydown', 'touchend'].forEach(function (ev) { document.addEventListener(ev, function f() { raceTrack.prime(); document.removeEventListener(ev, f); }); });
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
/** 7.17: мягкое пятно-тень под ногами прохожих, бандитов и пеших игроков (один вызов, ближе 45 м к камере) */
PSH_M = new THREE.Matrix4(); PSH_S = new THREE.Vector3(0.95, 1, 0.95);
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
RACE_PREP = [{ k: 'world', f: RACE.prepWorld }, { k: 'cars', f: RACE.prepCars }, { k: 'people', f: RACE.prepPeople }, { k: 'gpu', f: RACE.prepGpu }];
/* ---------- этап 7.5: бабушка с корюшкой (src/play/babushka.js) - побочный квест «Свободного города» ----------
   R.bq: ph idle -> offer (бабушка Зина зовёт у столика) -> carry (корюшка в багажнике, сестра Валя ждёт) -> done (Валя радуется) -> idle;
   gone - бабушка ушла (погоня, не дождалась, обидели): пропадает, только когда её не видно. Люди - в толпе (racePeopleDraw),
   столик - свой меш (материал кузова машин и вывески мойки - шейдеры уже собраны), столб света - как у уличного гонщика. */
BQ_ZINA = { sx: 'f', top: 0x5d4a6e, bot: 0x2b3448, shoe: 0x2a2420, hair: 0x9a9a9a, skin: 0.05, style: 3, flags: PFLAG.hat };
BQV = new THREE.Vector3();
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
/* ---------- этап 5.4: разводные мосты - крылья пролёта, расписание, события, перекрытие маршрутов полиции ----------
   Пролёты находит src/world/bridges.js (findSpans), земля и вода на них - spanGround в rwGroundH/rwInWater.
   Разводятся только в одиночной игре (RW.spanOn): в онлайне у старой версии мосты сведены - не разъедемся. */
BR_M = new THREE.Matrix4(); BR_Q = new THREE.Quaternion(); BR_P = new THREE.Vector3(); BR_S = new THREE.Vector3(); BR_X = new THREE.Vector3(); BR_Y = new THREE.Vector3(); BR_Z = new THREE.Vector3(); BR_F = new THREE.Matrix4(); BR_L = new THREE.Matrix4();
GAR_SPEC = garSpec('zhiga');
garageRender.hooks = {
  // покупка: звук, вибро, задания дня из гаража; смена вида - перестроить модель на круге
  buy: function (what) { Snd.coin(); hap('medium'); var d = what === 'upg' ? PROFILE.dailyBump('buyup', 1) : (/^[prsk]$/.test(what) ? PROFILE.dailyBump('look', 1) : []); d.forEach(function (x) { Notify.stamp('ЗАДАНИЕ ДНЯ · +' + PROFILE.rub(x.pay), '#12A150'); }); },
  change: function (what) { if (/^[prsk]$/.test(what)) { var d = PROFILE.dailyBump('look', 1); d.forEach(function (x) { Notify.stamp('ЗАДАНИЕ ДНЯ · +' + PROFILE.rub(x.pay), '#12A150'); }); } },
  fail: function () { Snd.hit && Snd.hit(); hap('light'); },
  look: function (id) { heroLook(GAR3D.hero, id); heroLook(MENU_HERO, id); },
  sel: function (id) { garShow(id); },
};
garageRender.specOf = garSpec; garageRender.onSel = garShow;
$('garageBtn').addEventListener('click', function () { garageOpen(); $('menu').classList.add('hidden'); $('garage').classList.remove('hidden'); UI.garage = true; garageRender._spec = GAR_SPEC; garageRender(GAR_SPEC); garShow(garageSel()); });
$('garBack').addEventListener('click', function () { $('garage').classList.add('hidden'); $('menu').classList.remove('hidden'); UI.garage = false; if (GAR3D.cur) GAR3D.cur.root.visible = false; menuRefresh(); });
$('tasksBtn').addEventListener('click', openTasks);
$('mnDaily').addEventListener('click', openTasks);
$('tasksBack').addEventListener('click', function () { $('tasks').classList.add('hidden'); $('menu').classList.remove('hidden'); });
$('rallyBtn').addEventListener('click', rallyOpen); // этап 5.4
$('mnSeason').addEventListener('click', seasonOpen);
$('seasonBack').addEventListener('click', function () { $('season').classList.add('hidden'); $('menu').classList.remove('hidden'); menuRefresh(); });
$('onbSkip').addEventListener('pointerdown', function (e) { e.stopPropagation(); e.preventDefault(); onbDone(RACE, true); RACE.toast('обучение пропущено', '#d6d9e0'); });
$('rallyBack').addEventListener('click', function () { $('rally').classList.add('hidden'); $('menu').classList.remove('hidden'); });

/* поделиться итогом */
$('shareBtn').addEventListener('click', function () {
  var r = RACE.lastRes; if (!r) return;
  var head = r.role === 'gegich' ? (r.win ? 'Ушёл от полиции на Жиге' : 'Меня прижали на Жиге') : (r.win ? 'Задержал Жигу Гегича' : 'Жига от меня ушла');
  if (r.mode === 'city') head = r.busted ? 'Меня задержали на Жиге' : 'Отработал смену на Жиге';
  var how = share(head + ' в «Гегич: Пакетный режим»: ' + (r.mode === 'city' ? 'свободный город, заказы ' + r.pk + ', выручка ' + PROFILE.rub(r.cityPay || 0) + ', розыск ' + starsTxt(r.maxStars || 0) : 'заказы ' + r.pk + '/' + RACE_PK) + ', ' + r.kmh + ' км/ч, заданий ' + r.tasks + '. Сможешь лучше?');
  if (how === 'copy') $('shareBtn').textContent = 'СКОПИРОВАНО';
});

loadMissions();
Game.init();
renderMissions();
// отладочный доступ для тестового стенда: открыть игру с #debug в адресе
if (/debug/.test(location.hash)) window.__G = { milEnter: milEnter, milExit: milExit, milNearest: milNearest, milXZ: milXZ, milSpots: milSpots, milSeat: milSeat, milOcc: milOcc, MIL_SEATS: MIL_SEATS, MILC: MILC, milFire: milFire, danceStart: danceStart, danceStop: danceStop, danceWheel: danceWheel, DANCES: DANCES, get DNC() { return DNC; }, makeCarModel: makeCarModel, raceDoor: raceDoor, sbxPalCar: sbxPalCar, shareOn: shareOn, spbOnRoad: spbOnRoad, rwCrossAt: rwCrossAt, tlPhase: tlPhase, TL: TL, PEDS: PEDS, raceNpcs: raceNpcs, MIR: MIR, POST: POST, RW: RW, PPL: PPL, PMODELS: PMODELS, raceSandbox: raceSandbox, get SBX() { return SBX; }, WEAPONS: WEAPONS, sbxSelect: sbxSelect, sbxTrace: sbxTrace, sbxFoeSpawn: sbxFoeSpawn, sbxSpot: sbxSpot, sbxExplode: sbxExplode, sbxHurt: sbxHurt, rwLOS: rwLOS, rwGroundH: rwGroundH,  rwInWater: rwInWater, rwInBuilding: rwInBuilding, bqCands: bqCands, bqDrive: function (car) { // этап 7.5: «идеальный» водитель к Вале (тот же, что у полиции и гонщиков) - проверить срок свежести
  var S = RACE.bq; if (!S || !S.s) return { gas: 0, brake: 1, steer: 0 }; if (!car.srU) car.srU = unitState(); var f = S.s, d = Math.hypot(f.x - car.x, f.z - car.z);
  var inp = policeDrive(car, car.srU, 'chase', { net: cityNet(), fChase: S.Ff, fIcpt: null, iD: 0, fZone: null, P: { x: f.x, z: f.z, vx: 0, vz: 0, a: 0 }, zone: { x: f.x, z: f.z, r: 10 }, t: RACE.t, dt: 1 / 30, clear: rwClear, vK: 1 });
  inp.nitro = d > 70 && Math.abs(inp.steer || 0) < 0.25 && Math.hypot(car.vx, car.vz) > 12; inp.ram = false; return inp; }, srDrive: function (car, vK) { if (!car.srU) car.srU = unitState(); car.srVK = vK || 1; var sv = RACE.sr.car; RACE.sr.car = car; var inp = streetAI(RACE, car, 1 / 30); RACE.sr.car = sv; return inp; }, CLOUD: CLOUD, cloudTick: cloudTick, netKeyId: function () { return NET.K ? keyId(NET.K) : null; }, THREE: THREE, playEvent: playEvent, playOrder: playOrder, playTick: playTick, raceCity: raceCity, cityHud: cityHud, cityOffense: cityOffense, carRepaint: carRepaint, renderer: renderer, RACE: RACE, RW: RW, MAP: function () { return MAPID; }, spbRoofH: spbRoofH, NET: NET, Game: Game, raceSolo: raceSolo, raceCountdown: raceCountdown, QL: QL, BENCH: BENCH, applyQualityRuntime: applyQualityRuntime, Notify: Notify, HUD: HUD, PROFILE: PROFILE, PREF: PREF, UI: UI, pauseOpen: pauseOpen, menuRefresh: menuRefresh, POST: POST, LOOK: LOOK, FMAT: FMAT, BATCH_MATS: BATCH_MATS, raceDoor: raceDoor, VSPEC: VSPEC, GAR3D: GAR3D, carImpact: carImpact, carRepair: carRepair, rwGroundH: rwGroundH, carGround: carGround, Snd: Snd, RA: RA, CAMW: CAMW, raceNuke: raceNuke, rwLOS: rwLOS, garModel: garModel, carPrep: carPrep, raceRally: raceRally, rallyRecs: rallyRecs, voiceList: voiceList, voiceFiles: voiceFiles, voiceLast: voiceLast, voiceState: voiceState, voiceBuf: voiceBuf, voiceChain: voiceChain, rSay: rSay };
(function () {
  var gl = $('gl');
  gl.addEventListener('pointerdown', function (e) { if (RACE.active && RACE.sbx && e.pointerType === 'mouse' && e.button === 2) { RACE.rmb = true; e.preventDefault(); } });
  window.addEventListener('pointerup', function (e) { if (e.pointerType === 'mouse' && e.button === 2) RACE.rmb = false; });
  gl.addEventListener('contextmenu', function (e) { if (RACE.active) e.preventDefault(); });
  gl.addEventListener('wheel', function (e) { if (!RACE.active || !RACE.sbx || !RACE.me.foot || !RACE.ars) return; e.preventDefault(); var t = performance.now(); if (t - (RACE.wheelT || 0) < 110) return; RACE.wheelT = t; sbxSelect(RACE, RACE.ars.cur + (e.deltaY > 0 ? 1 : -1)); }, { passive: false });
})();

/* ---------- стрельба: луч от камеры (прицел в центре экрана), трассер - от дула ---------- */
SBX_V = new THREE.Vector3(); SBX_V2 = new THREE.Vector3(); SBX_V3 = new THREE.Vector3();
_saV = new THREE.Vector3();

/* ---------- HUD песочницы: здоровье, оружие, прицел, полоски врагов, цифры урона (после камеры) ---------- */
SBX_P = new THREE.Vector3();
DANCES.forEach(function (d) { DANCE_SET[d.id] = 1; });
Object.keys(DANCE_SONGS).forEach(function (k) { var m = /([a-z0-9_]+)\.mp3$/.exec(k); if (m) DNC.urls[m[1]] = DANCE_SONGS[k]; });
_dnV = new THREE.Vector3();
(function () {
  var b = document.getElementById('pDance'); if (!b) return;
  b.addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); danceWheel(RACE); });
})();
_mlV = new THREE.Vector3(); _mlV2 = new THREE.Vector3(); _mlM = new THREE.Matrix4(); MILC = [];
