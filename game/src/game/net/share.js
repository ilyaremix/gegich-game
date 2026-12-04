// общий мир онлайн и пассажир
// Этап 13: перенесено из game.js без изменений логики (tools/modules/split.mjs). Описание системы - docs/modules/.
import * as THREE from 'three';
import { stateRoute, SVC } from '../../net/room.js';
import { clamp, hap } from '../state.js';
import { NET, netPeerIds, netSend, seededRand } from './transport.js';
import { IS_TOUCH } from './lobby.js';
import { RW, rwInBuilding } from '../world/rw.js';
import { rwGroundH, rwInWater, rwVertsNear } from '../world/rwgraph.js';
import { setBurnt } from '../vehicles/carmodel.js';
import { RA } from '../core/racectl.js';
import { raceNpcHit } from '../world/peds.js';
import { pplNpcAnim, pplNpcClip } from '../chars/peopleglue.js';
import { SBX } from '../sbx/core.js';
import { hyp } from '../../core/fmath.js'; // 14: быстрый корень вместо Math.hypot



/* ---------- 9.9: общий мир онлайн и место пассажира ----------
   В открытом городе онлайн поток машин и прохожих ведёт хост (как и раньше - около всех игроков), гости его рисуют:
   машины - маршрут по зерну ('rtf': номер маршрута, вершина, зерно, полоса, скорость) + где на маршруте и как быстро ('rtq', 2 раза в
   секунду), прохожие - место, взгляд, состояние и клип ('rnp', ~3 раза в секунду, только рядом с гостями); сбитого гостем прохожего
   хост роняет у себя ('rnh'), разбитая кем-то машина потока - у всех ('rtw'). Пассажир: G у машины друга - сесть рядом (поле 'ps' в 'rs'),
   камера - за машиной друга, G/F - выйти. Хост сменился - поток ведёт новый (те же маршруты). */
var SHARE = { qEvery: 0.5, fEvery: 5, pEvery: 0.33, near: 180, lag: 0.08 };
var PED_ST = { walk: 1, stand: 2, flee: 3, fly: 4, down: 5, up: 6 }, PED_STN = ['off', 'walk', 'stand', 'flee', 'fly', 'down', 'up'];
var PED_CL = ['walk', 'idle', 'sprint', 'phone', 'talk', 'look', 'impact', 'getup', 'airfall', 'knock', 'scared', 'no', 'arms', 'cheer', 'dance', 'dmac', 'dduck']; // 10.1: + зрители танцев (в конце - старые версии читают как ходьбу)
export function shareOn(R) { return !!(R && R.sbx && R.coop && !R.solo && R.list.some(function (c) { return c.remote && !c.bot; })); }
export function shareGuest(R) { return shareOn(R) && !NET.host; }
export function shareHost(R) { return shareOn(R) && !!NET.host; }
export function sharePlayers(R) { return R.list.filter(function (c) { return c === R.me || (c.remote && !c.bot); }); }
function shareDist(R, x, z, onlyRemote) { var d = 1e9; R.list.forEach(function (c) { if ((c === R.me && !onlyRemote) || (c.remote && !c.bot)) d = Math.min(d, hyp(c.x - x, c.z - z)); }); return d; }
/* машина потока: маршрут по своему зерну - его можно передать гостям */
export function trafSeedRoute(R, T, cur, seed) { T.rseed = seed; T.rcur = cur; T.gen = ((T.gen || 0) + 1) % 1000; R.trafRoute(T, cur, seededRand(seed)); }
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
export function shareTick(R, dt) {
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
export function shareNet(R, m) {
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
      if (n.st === 'off' || !n.netAt || hyp(x - n.x, z - n.z) > 6) { n.x = x; n.z = z; n.y = a[3] / 10; }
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
export function shareGuestTraffic(R, T, dt) {
  if (T.sAt === undefined) return T.sp;
  var age = ((performance.now() - T.sAt) / 1000 + SHARE.lag) * (R.shRate || 1), tgt = T.sNet + T.vNet * Math.min(age, 2), cur = T.s0 + T.sp * R.t, e = tgt - cur;
  if (T.snap || Math.abs(e) > 25) { T.s0 += e; T.snap = false; T.ci = 0; T.hx = undefined; }
  else T.s0 += e * Math.min(1, dt * 2.5);
  return age > 3 ? T.sp : T.vNet;
}
/* гость: прохожие хоста - плавно к присланному месту, клип и взгляд от хоста; сбить - у себя сразу и хосту ('rnh') */
export function shareGuestPeds(R, dt) {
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
    var spd = dt > 0 ? hyp(n.x - ox, n.z - oz) / dt : 0;
    var dy = n.nyaw - n.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2; n.yaw += dy * Math.min(1, dt * 8);
    n.y = n.st === 'fly' ? n.y + (n.ny - n.y) * k : rwGroundH(n.x, n.z, n.y);
    n.fall = n.st === 'down' || n.st === 'fly' ? 1.5 : 0;
    n.ph += spd * dt * 4;
    // своя машина сбивает прохожего у себя сразу (хост повторит у всех)
    if (!me.foot && !me.pass && me.wreck <= 0 && (n.st === 'walk' || n.st === 'stand' || n.st === 'flee')) {
      var cx = n.x - me.x, cz = n.z - me.z, cs = hyp(me.vx, me.vz);
      if (cs > 4 && cx * cx + cz * cz < 3.6 && (me.y || 0) < 2) { var vx = me.vx * 0.6 + cx, vz = me.vz * 0.6 + cz; raceNpcHit(R, n, vx, vz, false); R.stat('npc', 1); }
    }
    pplNpcAnim(n, dt, spd);
  });
}

/* ---------- пассажир ---------- */
export function sbxPalCar(R, maxD) { var me = R.me, best = null, bd = maxD; R.list.forEach(function (c) { if (!c.remote || c.bot || c.foot || c.pass || c.wreck > 0 || c.sunk || !c.M) return; var d = hyp(c.x - me.x, c.z - me.z); if (d < bd) { bd = d; best = c; } }); return best; }
export function sbxBoard(R, c) {
  var me = R.me; me.pass = c.id; me.vx = me.vz = 0; R.aimHeld = false; R.rmb = false; R.mouseFire = false; R.camMode = 0; R.camPos = null; if (SBX.vm) SBX.vm.root.visible = false;
  R.camYaw = 0; R.camPitch = 0; if (R.rig) R.rig.reset();
  document.body.classList.add('sbpass'); RA.click(); hap('light'); R.toast('СЕЛ К ' + (c.nick || 'ДРУГУ').toUpperCase() + ' · ' + (IS_TOUCH ? 'кнопка - выйти' : 'G - выйти'), '#9be564');
}
export function sbxUnboard(R, why) {
  var me = R.me, c = R.byId[me.pass]; me.pass = null; R.camPos = null; document.body.classList.remove('sbpass');
  if (c) {
    var rx = Math.cos(c.a), rz = -Math.sin(c.a), ex = c.x + rx * 2.2, ez = c.z + rz * 2.2;
    if (rwInWater(ex, ez) || rwInBuilding(ex, ez, 0.5)) { ex = c.x - rx * 2.2; ez = c.z - rz * 2.2; }
    me.x = ex; me.z = ez; R.footYaw = c.a;
  }
  me.y = rwGroundH(me.x, me.z, 2); me.vx = me.vz = 0; RA.click();
  if (why) R.toast(why, '#aab0bc');
}
export function sbxPassStep(R, me, dt) {
  var c = R.byId[me.pass];
  if (!c || !c.remote || c.foot || !R.list.includes(c) || me.wasted) { sbxUnboard(R, c && c.foot ? 'ДРУГ ВЫШЕЛ ИЗ МАШИНЫ' : null); return; }
  if (c.wreck > 0 || c.sunk) { sbxUnboard(R, 'МАШИНА РАЗБИТА - ВЫСКОЧИЛ'); return; }
  var rx = Math.cos(c.a), rz = -Math.sin(c.a);
  me.x = c.x + rx * 0.4; me.z = c.z + rz * 0.4; me.y = c.y || 0; me.a = c.a; me.vx = c.vx; me.vz = c.vz; me.jmp = false; me.down = 0;
}
/* место пассажира в машине друга: глаза - в точку зеркально месту водителя (V.seat), тело сидит (клип посадки, последний кадр) */
var _seatV = null;
export function sbxSeat(R, c, P, pc, dt) {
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
