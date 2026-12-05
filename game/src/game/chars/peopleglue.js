// люди в игре: клипы прохожих, отрисовка толпы, игроки пешком, места водителей
// Этап 13: перенесено из game.js без изменений логики (tools/modules/split.mjs). Описание системы - docs/modules/.
import * as THREE from 'three';
import { PPL, pplHero, Rider } from '../../chars/people.js';
import { MENU_HERO, clamp } from '../state.js';
import { rwBaseY, rwGroundH, rwInWater } from '../world/rwgraph.js';
import { CM } from '../vehicles/carmodel.js';
import { bqPeople } from '../oldmodes/babushka.js';
import { heroLook, palModel } from '../boot/boot.js';
import { sbxFoesDraw } from '../sbx/foes.js';
import { sbxPersonEv } from '../sbx/net.js';
import { sbxSeat } from '../net/share.js';
import { danceHero } from '../sbx/dance.js';

var PSH_M, PSH_S;

/* ================= ЛЮДИ ================= */
/* 9.2: людей из цилиндров, сфер и капсул больше нет. personSlot - место под человека: в него садится настоящая модель (.glb,
   Microsoft Rocketbox, chars/models.js) в позе клипа, как только модели загрузятся (personSlotsFill). До этого - пусто. */
var PSLOTS = [];
export function personSlot(model, clip, headAt) { var g = new THREE.Group(); g.name = 'person'; g.userData.dyn = true; if (headAt) g.userData.headAt = true; var sl = { g: g, model: model || 'man1', clip: clip }; PSLOTS.push(sl); if (PPL.ready) personSlotFill(sl); return g; }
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
export function personSlotsFill() { PSLOTS.forEach(personSlotFill); }
export function buildPerson(o) { return personSlot(o && o.model); }

/* ---------- этап 4: люди (Quaternius) ---------- */
/** сменить клип прохожего/бандита с плавным переходом (прошлый клип гаснет за 0,22 с) */
export function pplNpcClip(n, clip) {
  if (n.clip === clip) return;
  if (n.clip) { n.clip2 = n.clip; n.t2 = n.at || 0; n.w2 = 1; }
  n.clip = clip; n.at = 0;
}
export function pplNpcAnim(n, dt, spd) {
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
var NPC_P = { x: 0, y: 0, z: 0, yaw: 0, look: null, clip: null, t: 0, clip2: null, t2: 0, w2: 0 };
export function racePeopleDraw(R) {
  var C = R.crowd; R.cam.updateMatrixWorld(); C.begin(R.cam);
  if (R.bq) bqPeople(R, C); // этап 7.5: бабушка Зина и Валя
  for (var i = 0; i < R.npcs.length; i++) {
    var n = R.npcs[i]; if (n.st === 'off' || !n.look) continue;
    pplNpcState(n);
    var q = NPC_P; q.x = n.x; q.y = n.y; q.z = n.z; q.yaw = n.yaw || 0; q.look = n.look; q.clip = n.clip; q.t = n.at; q.clip2 = n.clip2; q.t2 = n.t2; q.w2 = n.w2;
    C.add(q); /* 14: один объект на всех прохожих - Crowd.add сразу переписывает его в свои массивы */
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
  if (!R.pShd) { var g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2); R.pShd = new THREE.InstancedMesh(g, pplShdMat(), 96); /* 15.8: своя круглая тень (машинная - вытянутая, на человеке давала квадрат) */ R.pShd.frustumCulled = false; R.pShd.renderOrder = 1; R.pShd.userData.dyn = true; R.scene.add(R.pShd); }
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
export function racePersonTick(R, c, dt) {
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
  if (R.sbx && c.foot) { if (c.sbAim) { sbTw = clamp(sbT, -1.0, 1.0); sbTk = 1; } /* 15.8: до 1 рад - ноги к ходу */ else if (Math.abs(sbT) < 1.2) { sbTw = sbT * 0.45; sbP *= 0.5; sbTk = 0.6; } else sbP = 0; }
  var dnc = R.sbx && danceHero(R, c, P); if (dnc) { aim = 0; sbTw = 0; sbP = 0; sbTk = 0; }
  var busy = P.rider.update(dt, { x: c.x, y: c.y, z: c.z, a: c.a, vx: dnc ? 0 : c.vx, vz: dnc ? 0 : c.vz, aim: aim, pitch: R.sbx ? clamp(sbP / 0.8, -1, 1) : (c === me ? clamp((R.footPitch || 0) / 0.8, -1, 1) : 0), down: c.down, dead: c.wasted, swim: c.local !== false && c === me ? c.swim || 0 : (c.y < -1.6 && rwInWater(c.x, c.z) ? 1 : 0), gun: true, wid: R.sbx ? (dnc ? 'fist' : (c.sbW || 'ak')) : null, twY: sbTw, twP: sbP, tw: sbTk }, function (x, z) { return rwGroundH(x, z, c.y); });
  P.root.visible = (c.foot || busy) && !(c === me && R.camMode === 2) && P.rider.mode !== 'car';
  if (c.foot) P.last = { x: c.x, y: c.y, z: c.z, a: c.a };
  if (c.remote && c.M && c.pv && c.foot) { c.M.root.visible = true; c.M.root.position.set(c.pv[0], rwGroundH(c.pv[0], c.pv[1], 0), c.pv[1]); c.M.root.rotation.y = c.pv[2]; }
}
/** Вася-герой: танцует, сальто, когда уворачивается; шаг к игроку и бросок пакета; уходит, махая руками */
export function raceVasyaHero(R, V, dt, st, want) {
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
export function menuHeroTick(dt) {
  var h = MENU_HERO; h.root.visible = true; h.root.position.set(0, 0, 0); h.root.rotation.set(0, 0, 0);
  h.menuT -= dt;
  if (h.menuT <= 0) {
    h.menuI = (h.menuI + 1) % MENU_SEQ.length; var it = MENU_SEQ[h.menuI]; h.menuT = it[1];
    if (it[0] === 'idle') h.release(0.35); else h.play(it[0], { fade: 0.35, speed: it[0] === 'flip' ? 1.1 : 1 });
  }
  h.move(0, 0, 0, 0); h.update(dt);
}

/* исполняемый код (по порядку исходного game.js; зовёт точка сборки) */
export function init() {
/** 7.17: мягкое пятно-тень под ногами прохожих, бандитов и пеших игроков (один вызов, ближе 45 м к камере) */
PSH_M = new THREE.Matrix4(); PSH_S = new THREE.Vector3(1.25, 1, 1.25); // 15.8: круглая тень крупнее (края прозрачные)
}
/** 15.8: круглое мягкое пятно-тень человека: к краю прозрачно (без углов квадрата) */
var PSH_MAT = null;
function pplShdMat() {
  if (PSH_MAT) return PSH_MAT; var c = document.createElement('canvas'); c.width = c.height = 64; var x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 2, 32, 32, 31);
  gr.addColorStop(0, 'rgba(0,0,0,0.88)'); gr.addColorStop(0.4, 'rgba(0,0,0,0.7)'); gr.addColorStop(0.75, 'rgba(0,0,0,0.3)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  var tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
  return (PSH_MAT = new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false }));
}
