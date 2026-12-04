// техника: боты-стрелки, кадр, HUD, камера, звук, сеть
// Этап 13: перенесено из game.js без изменений логики (tools/modules/split.mjs). Описание системы - docs/modules/.
import * as THREE from 'three';
import { milLod } from '../../vehicles/mil.js';
import { MIL } from '../../vehicles/milphys.js';
import { $, clamp, pick } from '../state.js';
import { netSend } from '../net/transport.js';
import { IS_TOUCH } from '../net/lobby.js';
import { rwInBuilding, rwLOS } from '../world/rw.js';
import { rwGroundH, rwInWater } from '../world/rwgraph.js';
import { sbxHurt } from './shoot.js';
import { MIL_ARM, MIL_COL, MIL_DIST, MIL_ENG, MIL_LTR, MIL_SEATS, _mlV2, milAim, milDestroy, milExit, milFire, milFreeSeat, milMountAim, milMountPose, milNearest, milOcc, milPt, milReset, milTracks } from './mil.js';
import { hyp, hyp3 } from '../../core/fmath.js'; // 14: быстрый корень вместо Math.hypot

/* ---------- боты-стрелки (одиночная игра): садятся к тебе в технику и стреляют по бандитам ---------- */
function milBots(R, V, dt) {
  if (!R.sbBots || !R.sbBots.length || R.me.mseat !== 0) return;
  V.botT = (V.botT || 3) - dt; if (V.botT > 0) return; V.botT = 2.5 + Math.random() * 3;
  var seat = milFreeSeat(R, V, 1); if (seat < 0) return;
  var s = V.st; if (V.kind !== 'tank' && !s.ground) return; if (V.kind === 'tank' && (s.sp || 0) > 4) return;
  var b = R.sbBots.filter(function (q) { return !q.dead && !q.mv && !q.dance && hyp(q.x - s.x, q.z - s.z) < 45; })[0]; if (!b) return;
  b.mv = { V: V, s: seat }; b.mvAim = null; b.mvT = 0; if (b.h) b.h.root.visible = false;
  R.toast(b.nick + ': ' + pick(['Я НА ПУЛЕМЁТ!', 'ПОДВИНЬСЯ, Я СТРЕЛОК', 'ВОЗЬМИ МЕНЯ!', 'ПРИКРОЮ!']) + ' · ' + MIL_SEATS[V.kind][seat].n, '#7bdff2');
}
export function milBotOut(R, b) {
  var V = b.mv && b.mv.V; b.mv = null; if (b.h) b.h.root.visible = true; if (!V) return;
  var s = V.st, a = Math.random() * 6.28; b.x = s.x + Math.cos(a) * 4; b.z = s.z + Math.sin(a) * 4; if (rwInBuilding(b.x, b.z, s.y + 0.5) || rwInWater(b.x, b.z)) { b.x = s.x; b.z = s.z; } b.y = rwGroundH(b.x, b.z, s.y + 1.5); b.vx = b.vz = 0;
}
/** бот в технике: ищет враждебного врага, наводит турель, стреляет очередями */
export function milBotCrew(R, b, dt) {
  var V = b.mv.V, seat = b.mv.s, s = V.st; if (!V || V.dead > 0) { milBotOut(R, b); return; }
  b.x = s.x; b.z = s.z; b.y = s.y; b.vx = b.vz = 0; b.mvT = (b.mvT || 0) - dt;
  if (b.mvT <= 0) {
    b.mvT = 0.4; b.mvTgt = null; var bd = 140;
    (R.foes || []).forEach(function (f) { if (f.st === 'dead' || !f.hostile || (f.T.law && !b.wanted)) return; var d = hyp(f.x - s.x, f.z - s.z); if (d < bd && rwLOS(s.x, s.y + 2.5, s.z, f.x, f.y + 1.2, f.z)) { bd = d; b.mvTgt = f; } });
  }
  var t = b.mvTgt; if (t && t.st === 'dead') t = b.mvTgt = null;
  if (!t) return;
  b.mvAim = [t.x + (Math.random() - 0.5) * 1.2, t.y + 1.1, t.z + (Math.random() - 0.5) * 1.2];
  milMountAim(V, seat, b.mvAim, dt);
  var S = MIL_SEATS[V.kind][seat]; b.burst = (b.burst || 0) - dt; if (b.burst < -1.2) b.burst = 0.9 + Math.random() * 0.8;
  if (b.burst > 0 && S.m !== 0) milFire(R, V, S.w[1] && S.w[1].guide && Math.random() < 0.02 ? 1 : 0, dt, seat, b.mvAim, b);
}
/* каждый кадр (из sbxTick): модели, чужие водители и стрелки, турели, стрельба, звук, HUD, столкновения, возврат брошенной техники */
export function milTick(R, dt) {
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
        s.vx = c.vx || 0; s.vz = c.vz || 0; s.sp = hyp(s.vx, s.vz); s.vF = s.sp; var gh = rwGroundH(s.x, s.z, s.y + 1); s.alt = s.y - gh; s.ground = s.alt < 0.6; }
    }
    if (V.by !== me.id && !V.remoteBy) {
      s.rpm = Math.max(0, s.rpm - dt * 0.25);
      var gH = rwGroundH(s.x, s.z, s.y + 1); if (s.y > gH + 0.05) { s.vy = (s.vy || 0) - 9.8 * dt; s.y = Math.max(gH, s.y + s.vy * dt); if (s.y <= gH) { s.vy = 0; s.pitch = s.roll = 0; s.ground = true; } } // брошенная в воздухе - падает
      var near = hyp(s.x - me.x, s.z - me.z) < 300 || me.mv === V.id; R.list.forEach(function (c2) { if (c2.remote && hyp(c2.x - s.x, c2.z - s.z) < 300) near = true; });
      if (hyp(s.x - V.home[0], s.z - V.home[1]) > 30 && !near) { V.idleT += dt; if (V.idleT > 60) milReset(R, V); } else V.idleT = 0;
    }
    // турели стрелков: свои - к моему прицелу (ниже), друзья - по полю ms
    R.list.forEach(function (c3) { if (c3.remote && Array.isArray(c3.ms) && c3.ms[0] === V.id && c3.ms[1] > 0) { V.mt[c3.ms[1]] = [(c3.ms[2] || 0) / 100, (c3.ms[3] || 0) / 100]; } });
    // столкновения: круги вдоль корпуса
    var fx = -Math.sin(s.a), fz = -Math.cos(s.a), rx = Math.cos(s.a), rz = -Math.sin(s.a), CC = MIL_COL[V.kind];
    for (var q = 0; q < V.col.length; q++) { c0 = V.col[q]; var d = CC[q]; c0.x = s.x + fx * d[0] + rx * d[1]; c0.z = s.z + fz * d[0] + rz * d[1]; c0.r = d[2]; c0.y0 = s.y + d[3]; c0.h = s.y + d[4]; }
    milTracks(V, dt);
    var dcam = hyp(s.x - cp.x, s.z - cp.z), vis = dcam < (V.by || V.remoteBy ? 1100 : 700); m.root.visible = vis; if (!vis) return; milLod(m, dcam < 140);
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
  var kmh = Math.round(hyp3(s.vx || 0, s.vy || 0, s.vz || 0) * 3.6), alt = V.kind === 'tank' ? '' : ' · ВЫС ' + Math.max(0, Math.round(s.alt || 0)) + ' м';
  h.querySelector('.s').textContent = kmh + ' км/ч' + alt + (V.kind === 'plane' && !seat ? ' · ГАЗ ' + Math.round(s.thr * 100) + '%' : '');
  var ws = W.map(function (w, i) { if (i && w.n === W[0].n) return null; var rd = w.salvo && V.rest > 0 ? 'ПЕРЕЗАРЯДКА' : (V.mcd[seat + '_' + i] || 0) > 0.3 ? 'ПЕРЕЗАРЯДКА' : 'ГОТОВ'; return (i ? (IS_TOUCH ? 'ЦЕЛЬ' : 'ПКМ') : (IS_TOUCH ? 'ОГОНЬ' : 'ЛКМ')) + ': ' + w.n + (w.sh ? ' - ' + rd : ''); }).filter(Boolean);
  h.querySelector('.w').textContent = ws.join(' · ');
  var occ = milOcc(R, V), crew = SE.map(function (q, i) { var id = occ[i], nm = !id ? '-' : id === R.me.id ? 'ТЫ' : ((R.byId[id] && R.byId[id].nick) || ((R.sbBots || []).filter(function (b) { return b.id === id; })[0] || {}).nick || 'друг'); return (i + 1) + ' ' + q.n.toLowerCase() + ': ' + nm; });
  h.querySelector('.c').textContent = crew.join(' · ');
  if (V.kind === 'plane' && !s.ground && s.sp < MIL.plane.vStall * 1.15 && !seat) h.querySelector('.s').textContent += ' · СВАЛИВАНИЕ!';
}
/* камера: за техникой по направлению взгляда (мышь), стрела не в дома и не под землю; у стрелков - своя дистанция */
export function milCamera(R, rdt) {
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
export function milSound(RAo, R, t, dt) {
  var me = R.me, V = R.milById[me.mv]; if (!V) return; var s = V.st, E = RAo.eng[0];
  E.profile(MIL_ENG[V.kind]);
  var thr = V.kind === 'tank' ? Math.min(1, Math.abs(s.vF || 0) / 10 + (s.rpm > 0.5 ? 0.3 : 0)) : V.kind === 'heli' ? 0.4 + 0.6 * s.rpm : s.thr;
  E.update(t, { rpm: V.kind === 'tank' ? s.rpm : V.kind === 'heli' ? s.rpm * 0.9 : 0.15 + 0.85 * s.rpm, thr: thr, g: 1, standing: false, vol: V.kind === 'heli' ? 0.09 * (0.2 + 0.8 * s.rpm) : 0.075, pan: 0, dop: 1, hp: 100 }, dt);
}
/* миникарта: техника - буквы */
export function milMinimap(R, x, X, Y) {
  (R.mil || []).forEach(function (V) {
    if (V.dead > 0 || V.id === R.me.mv) return; var s = V.st, px = X(s.x), py = Y(s.z); if (px < 4 || py < 4 || px > x.canvas.width - 4 || py > x.canvas.height - 4) return;
    x.fillStyle = V.by || V.remoteBy ? '#3a1d12' : '#1d2a12'; x.beginPath(); x.arc(px, py, 7, 0, 7); x.fill(); x.fillStyle = '#b8e86a'; x.font = 'bold 10px Inter, sans-serif'; x.fillText(MIL_LTR[V.kind], px - 3.5, py + 3.5);
  });
}
/* сеть: друг вылез/взорвал - ставим технику туда же; урон от стрелка - мне, если я за рулём */
export function milNet(R, m) {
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
export function milShot(R, V, dmg, boom) {
  if (!V || V.dead > 0) return; var A = MIL_ARM[V.kind], d = dmg * (boom ? A[1] : A[0]);
  if (V.by === R.me.id) return;
  if (V.remoteBy) { netSend({ t: 'rmh', i: V.id, d: Math.round(d), to: V.remoteBy }); return; }
  V.st.hp -= d; if (V.st.hp <= 0) milDestroy(R, V, true, 'boom');
}
