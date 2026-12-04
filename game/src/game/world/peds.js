// прохожие: тротуары, переходы, реакция
// Этап 13: перенесено из game.js без изменений логики (tools/modules/split.mjs). Описание системы - docs/modules/.
import * as THREE from 'three';
import { spbOnRoad } from '../../world/spb.js';
import { cityOffense } from '../../play/city.js';
import { Snd } from '../audio/snd.js';
import { pick } from '../state.js';
import { netSend } from '../net/transport.js';
import { RW, rwGK, rwInBuilding, xgN } from './rw.js';
import { rwEdgeW, rwGroundH, rwInWater, rwVertsNear, tlNow, tlPhase } from './rwgraph.js';
import { rSay } from '../core/racectl.js';
import { NPC_LINES, NPC_SCREAM } from '../play/race3.js';
import { pplNpcAnim, pplNpcClip } from '../chars/peopleglue.js';
import { sbxPedCalm, sbxPedSense } from '../sbx/shoot.js';
import { shareGuest, shareGuestPeds, shareHost, sharePlayers } from '../net/share.js';
import { danceWatch } from '../sbx/dance.js';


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
export var PEDS = { turn: 0, cross: 0, nox: 0 };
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
export function raceNpcSpawn(R, x, z, st, line) {
  var n = R.npcs.filter(function (q) { return q.st === 'off'; })[0] || R.npcs[Math.floor(Math.random() * R.npcs.length)];
  n.x = x; n.z = z; n.y = 0; n.fall = 0; n.st = 'flee'; n.t = 2.5; var a = Math.random() * 6.28; n.vx = Math.cos(a) * 5; n.vz = Math.sin(a) * 5; n.v = null;
  if (line) raceNpcSay(R, n, line, true);
}
export function raceNpcSay(R, n, text, loud) {
  if (R.sayT > 0 && !loud) return; R.sayT = 3; R.sayN = n;
  var c = document.createElement('canvas'); c.width = 512; c.height = 128; var x = c.getContext('2d');
  x.font = 'bold 30px Inter, Arial'; var w = Math.min(500, x.measureText(text).width + 40);
  x.fillStyle = loud ? 'rgba(255,90,95,0.95)' : 'rgba(255,255,255,0.95)'; x.beginPath(); if (x.roundRect) x.roundRect(256 - w / 2, 14, w, 74, 22); else x.rect(256 - w / 2, 14, w, 74); x.fill();
  x.beginPath(); x.moveTo(240, 86); x.lineTo(256, 112); x.lineTo(272, 86); x.fill();
  x.fillStyle = loud ? '#fff' : '#1d1f26'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 256, 52, 480);
  if (R.say.material.map) R.say.material.map.dispose(); R.say.material.map = new THREE.CanvasTexture(c); R.say.material.needsUpdate = true; R.say.visible = true;
  if (Math.hypot(n.x - R.me.x, n.z - R.me.z) < 40 && Math.random() < 0.55) rSay(text, 0.8 + Math.random() * 0.8, 1.1);
}
export function raceNpcHit(R, n, vx, vz, shot, remote) {
  if (R.city && !remote) cityOffense(R, 'ped');
  if (!remote && shareGuest(R)) { var ni = R.npcs.indexOf(n); n.lockT = 1.2; if (ni >= 0) netSend({ t: 'rnh', i: ni, vx: Math.round(vx * 10) / 10, vz: Math.round(vz * 10) / 10, s: shot ? 1 : 0 }); } // 9.9: хост уронит его у всех
  n.st = 'fly'; n.vx = vx; n.vz = vz; n.vy = shot ? 3 : 6.5; n.spin = 0; n.t = 6; Snd.hit();
  R.fx.emit('spark', n.x, 1, n.z, '#ffd27a', 8, 4, 0.4, 2);
  if (Math.random() < 0.6) raceNpcSay(R, n, pick(NPC_SCREAM), true);
}
export var TR_OPTS = []; // 11: варианты поворота машины потока (trafRoute)
var RNP = null; // 11: рабочие матрицы прохожих и списки - без new в каждом кадре
export function raceNpcs(R, dt) {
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
