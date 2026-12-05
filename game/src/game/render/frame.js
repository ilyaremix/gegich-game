// кадр смены: логика кадра, камера, HUD, фокус
// Этап 13: перенесено из game.js без изменений логики (tools/modules/split.mjs). Описание системы - docs/modules/.
import * as THREE from 'three';
import { POST, focus as postFocus, renderFrame } from '../../render/post.js';
import { FOOT_SBX as SBX_RIG } from '../../render/camera.js';
import { P as PREF } from '../../core/prefs.js';
import * as HUD from '../../ui/hud.js';
import { PPL } from '../../chars/people.js';
import { Snd } from '../audio/snd.js';
import { $, clamp, renderer } from '../state.js';
import { netSend } from '../net/transport.js';
import { RW } from '../world/rw.js';
import { rwGroundH } from '../world/rwgraph.js';
import { buildRacer, raceFire, raceFootHurt, raceSpbTick, raceZones } from '../play/race3.js';
import { raceNpcs } from '../world/peds.js';
import { racePersonTick } from '../chars/peopleglue.js';
import { raceNukes } from '../oldmodes/ults.js';
import { SBX, sbxTick, sbxViewModel } from '../sbx/core.js';
import { milCamera } from '../sbx/milbots.js';
import { hyp, hyp3 } from '../../core/fmath.js'; // 14: быстрый корень вместо Math.hypot


/* ---------- кадр ---------- */
export function race3Tick(R, dt) {
  if (RW.spb) raceSpbTick(R, dt);
  var me = R.me;
  R.list.forEach(function (c) { ['stall', 'heliSlow', 'door'].forEach(function (k) { if (c[k] > 0) c[k] -= dt; }); });
  if (R.gunT > 0) R.gunT -= dt;
  if (me.foot && !me.wasted && !me.pass) {
    R.list.concat(R.traffic).forEach(function (c) {
      if (c === me || c.foot || c.stolen || (c.wreck > 0 && c.role)) return;
      var dx = me.x - c.x, dz = me.z - c.z, d = hyp(dx, dz), rs = hyp(c.vx - me.vx, c.vz - me.vz);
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
export function race3Visual(R, dt) {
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
      var sp = hyp(c.vx, c.vz), sw = Math.sin((c.walk || 0) * 3) * Math.min(1, sp / 4) * 0.8;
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
export function raceFocus(R, dt) {
  if (!POST.dof) return;
  var me = R.me, cam = R.cam, k = 0, d = 4, rg = 8;
  if (PREF.cine !== false && !me.wasted) {
    if (R.camMode === 2) { if (!R.aimHeld) { d = 0.55; rg = 2.2; k = 0.3; } }
    else {
      var hy = (me.y || 0) + (me.foot ? 1.3 : 0.8);
      d = Math.max(1.5, hyp3(cam.position.x - me.x, cam.position.y - hy, cam.position.z - me.z));
      rg = Math.max(8, d * 2.4); k = me.foot ? (R.aimHeld ? 0.3 : 0.75) : 0.45;
    }
  }
  var a = 1 - Math.exp(-dt * 6);
  R.dofK = (R.dofK || 0) + (k - (R.dofK || 0)) * a; R.dofD = (R.dofD || d) + (d - (R.dofD || d)) * a; R.dofR = (R.dofR || rg) + (rg - (R.dofR || rg)) * a;
  postFocus(R.dofD, R.dofR, R.dofK);
}
export function race3Camera(R, dt, rdt) {
  var me = R.me;
  if (me.pass) { if (SBX.vm) SBX.vm.root.visible = false; return null; }
  if (me.mv) { if (SBX.vm) SBX.vm.root.visible = false; return milCamera(R, rdt); } // 10.3
  if (!me.foot && R.camMode !== 2) return null;
  var o = R._fp || (R._fp = { pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 72, roll: 0 }), yaw, pit, px, py, pz;
  if (me.foot) {
    yaw = R.footYaw; pit = R.footPitch;
    // из-за плеча: пружинная стрела (у стены - ближе), при прицеливании - ближе и уже
    if (R.camMode !== 2) { if (!R.camPos) R.frig.reset(); var yS = me.y; if (me.swim > 0) me.y = Math.max(me.y, -1.9); /* 15.7: в воде камера над водой */ var f = R.frig.update(me, yaw, pit, R.sbx ? !!(R.aimHeld || (R.firing && R.ars && R.ars.w.kind !== 'melee')) : !!(R.firing || R.gunT > 0), rdt, R.sbx ? SBX_RIG : null); me.y = yS; R.camPos = f.pos; if (SBX.vm) SBX.vm.root.visible = false; return f; }
    px = me.x; py = me.y + 1.62; pz = me.z;
    if (R.sbx) { var sbs = hyp(me.vx, me.vz), sbb = (R._bob = (R._bob || 0) + rdt * (me.sprint ? 13 : 9.5) * Math.min(1, sbs / 4)); if (!me.jmp && sbs > 0.4) { py += Math.abs(Math.sin(sbb)) * 0.045 * Math.min(1, sbs / 5) - 0.02; px += Math.cos(yaw) * Math.sin(sbb) * 0.02; pz -= Math.sin(yaw) * Math.sin(sbb) * 0.02; } if (me.down > 0 || me.wasted) py -= 1.1; var vm = sbxViewModel(R); if (vm) { vm.root.visible = !me.wasted && !(me.door > 0); vm.update(rdt, { speed: sbs, aim: R.aimHeld, reload: R.ars ? R.ars.relK : 0, relT: R.ars ? R.ars.w.reload : 1.6, sprint: me.sprint && sbs > 5.5, air: me.jmp }); } } // этап 8: покачивание головы и оружие в руках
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
export function race3Hud(R) { HUD.radar(R); }

/**
 * 14: кадр смены. Раньше каждый проход отрисовки (отражение, основной, два прохода прозрачности N8AO) заново пересчитывал матрицы
 * всей сцены (~2 000 объектов) и заново рисовал карту теней (на Ультра 4096x4096). Теперь - один раз на кадр, до всех проходов:
 * между проходами в кадре ничего не двигается, картинка та же. Слои теней - как у основной камеры: иначе в первом проходе
 * (отражении) тени считались бы без объектов слоя NOMIR. Флаги возвращаются после кадра (меню и гараж рисуются как раньше).
 */
export function frameOnce(R, sc, cam, rdt) {
  var SM = renderer.shadowMap, au = SM.autoUpdate;
  sc.updateMatrixWorld();
  if (R.sun && R.sun.castShadow) R.sun.shadow.camera.layers.mask = cam.layers.mask;
  sc.matrixWorldAutoUpdate = false; SM.autoUpdate = false; SM.needsUpdate = true;
  try { renderFrame(renderer, sc, cam, rdt); } finally { sc.matrixWorldAutoUpdate = true; SM.autoUpdate = au; }
}
