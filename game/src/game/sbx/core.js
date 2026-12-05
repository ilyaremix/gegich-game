// песочница: старт, ввод, кадр
// Этап 13: перенесено из game.js без изменений логики (tools/modules/split.mjs). Описание системы - docs/modules/.
import * as THREE from 'three';
import { PPL, pplHero } from '../../chars/people.js';
import { WEAPONS, Arsenal, meleeTargets } from '../../play/arsenal.js';
import { foeDamage, foeKnock, foeHear } from '../../play/foes.js';
import { CombatHud } from '../../ui/combat.js';
import { GunAudio } from '../../audio/guns.js';
import { ArmsView } from '../../chars/arms.js';
import { Snd } from '../audio/snd.js';
import { $, hap } from '../state.js';
import { netSend } from '../net/transport.js';
import { IS_TOUCH } from '../net/lobby.js';
import { rwInBuilding } from '../world/rw.js';
import { rwGroundH, rwInWater } from '../world/rwgraph.js';
import { RACE } from '../core/race.js';
import { raceSolo } from '../core/racectl.js';
import { raceDoor } from '../play/race3.js';
import { raceNpcHit } from '../world/peds.js';
import { sbxAfterHit, sbxAimSense, sbxHitPhantom, sbxLaw, sbxNum, sbxRespawn, sbxRocketFire, sbxRockets, sbxShoot } from './shoot.js';
import { sbxFoes } from './foes.js';
import { sbxBotHurt, sbxBots, sbxBotsStart } from './bots.js';
import { sbxPhantoms, sbxSendFoes } from './net.js';
import { DNC, danceStop, danceTick, danceWheel } from './dance.js';
import { milInit, milSeat, milStop } from './mil.js';
import { milTick } from './milbots.js';
import { milSightSet } from './mil.js';
import { hyp } from '../../core/fmath.js'; // 14: быстрый корень вместо Math.hypot

/* ================= ЭТАП 8: ПЕСОЧНИЦА - открытый город пешком (уровня GTA) =================
   Единый режим вместо раздельных (доставка, погоня, ралли): игрок появляется пешком на улице ночного Петербурга,
   в руках - весь арсенал (play/arsenal.js: кулаки, нож, Desert Eagle, АК, дробовик, РПГ; патроны бесконечны),
   по городу - гопники, бандиты, пешие ППС и ОМОН (play/foes.js) с полосками жизни и цифрами урона (ui/combat.js),
   звук - синтез (audio/guns.js), вид от первого лица с оружием в руках (chars/weapons.js ViewModel).
   Машины по-прежнему угоняются (G - сесть, F/G - выйти), розыск и полиция на машинах - из «Свободного города» (city.js).
   Онлайн - тот же «Город вместе» (NV 7): друзья пешком с их оружием, выстрелы, взрывы, враги друга видны и бьются.
   Если играешь один - по городу ходят боты-игроки с никами (как будто онлайн). R.sbx - флаг режима; RACE.noSbx - старый
   «Свободный город» для старых тестов. */
export var SBX = { hud: null, ga: null, vm: null, foeMax: 14, botNicks: ['Вася_SPB', 'ЖЕКА_2104', 'Гоша228', 'Lera_neva', 'Тёма_Девятка', 'Mazhor_Ars', 'dimon_pyshki', 'Кетчуп_Гегич'] };
export var SBX_LOOT = { thug: [60, 140], bandit: [150, 320], gunner: [220, 420], cop: [0, 0], swat: [0, 0] };
export var SBX_KILL = { thug: ['ГОПНИК ОТДЫХАЕТ', 'МИНУС ГОПНИК', 'РАЙОН ЧИЩЕ'], bandit: ['БАНДИТ ВЫБЫЛ', 'В ЯБЛОЧКО', 'МИНУС СТВОЛ'], gunner: ['ПУЛЕМЁТЧИК ВСЁ', 'КАЛАШ ЗАМОЛЧАЛ'], cop: ['ППС ВЫБЫЛ - РОЗЫСК РАСТЁТ'], swat: ['ОМОН ВЫБЫЛ - РОЗЫСК РАСТЁТ'] };
export function raceSandbox() { RACE.nextMode = 'city'; raceSolo('gegich'); }
export function sbxNorm(a) { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; }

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
export function sbxAudio() { if (!SBX.ga && Snd.ctx && Snd.sfx && Snd.noise) SBX.ga = new GunAudio(Snd.ctx, Snd.sfx, Snd.noise); return Snd.ok() ? SBX.ga : null; }
export function sbxViewModel(R) {
  if (!SBX.vm && PPL.ready) { SBX.vm = new ArmsView(pplHero('gegich')); SBX.vm.root.visible = false; if (R.ars) SBX.vm.setWeapon(R.ars.w.id); } // этап 9: руки - настоящая скелетная модель
  if (SBX.vm && SBX.vm.root.parent !== R.cam) R.cam.add(SBX.vm.root);
  return SBX.vm;
}

/* ---------- старт смены в песочнице: пешком у своей машины ---------- */
export function sbxStart(R) {
  sbxPrepare(R);
  var me = R.me;
  R.ars = new Arsenal(); R.foes = []; R.foeId = 0; R.pfoes = {}; R.sbD = { gangT: 2.5, lawT: 1, tick: 0, sendT: 0, phT: 0 }; R.sbCombatT = 0; R.rmb = false; R.aimHeld = false;
  R.sbKills = { thug: 0, bandit: 0, gunner: 0, cop: 0, swat: 0 }; R.sbDeaths = 0; R.sbShots = 0; R.sbHits = 0;
  me.hpFoot = 100; me.armorF = 50; me.sbW = WEAPONS[R.ars.cur].id; me.sbEv = [];
  // выходим из машины: она остаётся рядом, на ней можно уехать
  R.parked.push({ M: me.M, spec: me.spec, key: me.vm, hp: me.hp, x: me.x, z: me.z, a: me.a, own: true });
  if (me.M && me.M.root) { var oy = rwGroundH(me.x, me.z, (me.y || 0) + 1); me.M.root.position.set(me.x, oy, me.z); me.M.root.rotation.set(0, me.a, 0); me.M.root.visible = true; me.M.root.updateMatrixWorld(true); } // 15.7: своя машина на месте сразу (раньше модель стояла в начале координат, пока не сядешь)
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
export function sbxStop(R) {
  (R.foes || []).length = 0; R.pfoes = {}; milStop(R); // 10.3
  (R.sbBots || []).forEach(function (b) { if (b.h) { R.scene.remove(b.h.root); try { if (b.h.mesh && b.h.mesh.skeleton) b.h.mesh.skeleton.dispose(); if (b.h.mixer) b.h.mixer.stopAllAction(); } catch (e) { /* */ } } }); R.sbBots = []; // 11: текстура костей бота - освобождаем (новые боты - каждую смену)
  (R.sbRk || []).forEach(function (k) { k.on = false; k.g.visible = false; });
  if (SBX.hud) { SBX.hud.show(false); SBX.hud.clear(); }
  if (SBX.vm) SBX.vm.root.visible = false;
  if (R.crM) R.crM.visible = true;
  document.body.classList.remove('sbx', 'melee', 'sbpass', 'dancing'); if (RACE.me) { RACE.me.pass = null; RACE.me.dance = null; } if (DNC.wheel) DNC.wheel.close(); if (DNC.mus) DNC.mus.stop(); R.dnK = 0;
}

/* ---------- ввод ---------- */
export function sbxKey(R, c) {
  if (DNC.wheel && DNC.wheel.key(c)) return true; // 10.1: колесо танцев открыто
  if (c === 'KeyB') { danceWheel(R); return true; }
  if (/^Digit[1-6]$/.test(c)) { if (R.me.mv) { milSeat(R, +c.slice(5) - 1); return true; } sbxSelect(R, +c.slice(5) - 1); return true; } // 12: в технике - место
  if (c === 'KeyR') { if (R.me.foot && R.ars && R.ars.reload()) sbxOnEvents(R, [{ e: 'reload', w: R.ars.w, t: R.ars.w.reload }]); return true; }
  if (c === 'KeyF') { if (!R.me.foot || R.me.pass || R.me.mv) raceDoor(R); return true; }
  if (c === 'KeyC' || c === 'KeyV') { if (R.me.mv) { milSightSet(R, !R.milSight); return true; } if (R.me.pass) return true; /* 15: в технике - прицел/кабина */ if (R.me.foot) { R.camMode = R.camMode === 2 ? 0 : 2; R.camPos = null; R.frig.reset(); } else { R.camMode = (R.camMode + 1) % 3; R.camPos = null; } return true; }
  if (c === 'KeyE' || c === 'KeyQ' || c === 'KeyX' || c === 'KeyU') return true; // способности погони в песочнице не нужны
  return false;
}
export function sbxSelect(R, i) {
  if (!R.ars || !R.me.foot) return;
  if (R.ars.select(i)) { R.me.sbW = R.ars.w.id; R.me.sbEv.push({ k: 'draw' }); var ga = sbxAudio(); if (ga) ga.draw(R.ars.w.id); if (SBX.vm) SBX.vm.setWeapon(R.ars.w.id); hap('light'); if (!R.solo) netSend({ t: 'rsx', k: 'w', w: R.ars.cur }); }
}

/* ---------- кадр (из race3Tick) ---------- */
export function sbxTick(R, dt) {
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
  var moving = hyp(me.vx, me.vz) > 1.2 || me.jmp;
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
      var spd = hyp(me.vx, me.vz), up = !e.heavy && spd > 1.2;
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
  (R.foes || []).forEach(function (f) { if (f.st === 'dead') return; var d = hyp(f.x - me.x, f.z - me.z); if (d < bd) { var a = Math.atan2(-(f.x - me.x), -(f.z - me.z)); if (Math.abs(sbxNorm(a - R.footYaw)) < 1.4) { bd = d; best = a; } } });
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

/* исполняемый код (по порядку исходного game.js; зовёт точка сборки) */
export function init() {
(function () {
  var gl = $('gl');
  gl.addEventListener('pointerdown', function (e) { if (RACE.active && RACE.sbx && e.pointerType === 'mouse' && e.button === 2) { RACE.rmb = true; e.preventDefault(); } });
  window.addEventListener('pointerup', function (e) { if (e.pointerType === 'mouse' && e.button === 2) RACE.rmb = false; });
  gl.addEventListener('contextmenu', function (e) { if (RACE.active) e.preventDefault(); });
  gl.addEventListener('wheel', function (e) { if (!RACE.active || !RACE.sbx || !RACE.me.foot || !RACE.ars) return; e.preventDefault(); var t = performance.now(); if (t - (RACE.wheelT || 0) < 110) return; RACE.wheelT = t; sbxSelect(RACE, RACE.ars.cur + (e.deltaY > 0 ? 1 : -1)); }, { passive: false });
})();
}
