// техника: боты-стрелки, кадр, HUD, камера, звук, сеть
// Этап 13: перенесено из game.js без изменений логики (tools/modules/split.mjs). Описание системы - docs/modules/.
import * as THREE from 'three';
import { milLod, milCrew, milRecoil, milBurn, milRotor, milGear } from '../../vehicles/mil.js';
import { MIL } from '../../vehicles/milphys.js';
import { $, clamp, pick } from '../state.js';
import { netSend } from '../net/transport.js';
import { IS_TOUCH } from '../net/lobby.js';
import { rwInBuilding, rwLOS } from '../world/rw.js';
import { rwGroundH, rwInWater } from '../world/rwgraph.js';
import { sbxHurt } from './shoot.js';
import { milSeat, milSightSet, milWreck, milWreckTick } from './mil.js';
import { MilVoice } from '../../audio/mil.js';
import { spatial } from '../../audio/cars.js';
import { Snd } from '../audio/snd.js';
import { RA } from '../core/racectl.js';
import { MIL_EYE, MIL_ARM, MIL_COL, MIL_DIST, MIL_ENG, MIL_LTR, MIL_SEATS, _mlV2, milAim, milDestroy, milExit, milFire, milFreeSeat, milMountAim, milMountPose, milNearest, milOcc, milPt, milReset, milTracks } from './mil.js';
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
/** 15: звук техники - слои MilVoice (лязг гусениц, лопасти, реактивная струя) у своей и у ближних машин с водителем (друзья, боты):
 * громкость по расстоянию, панорама, Доплер; в прицеле/кабине своя - тише и глуше. Обновление ~30 раз в секунду. */
var MV = [], MV_BUS = null;
function milAudio(R) {
  if (!RA.on || !RA.bus || !Snd.ok() || !Snd.noise) return; var c = Snd.ctx, t = c.currentTime; if (t - (R.mlAuT || 0) < 1 / 30) return; R.mlAuT = t;
  if (MV_BUS !== RA.bus) { MV.forEach(function (v) { v.stop(t); }); MV = []; MV_BUS = RA.bus; }
  var me = R.me, e = R.cam.matrixWorld.elements, rl = hyp(e[0], e[2]) || 1, rx = e[0] / rl, rz = e[2] / rl, L = { x: R.cam.position.x, z: R.cam.position.z, vx: me.vx || 0, vz: me.vz || 0 }, cand = [];
  R.mil.forEach(function (V) {
    if (V.dead > 0) return; var s = V.st, own = me.mv === V.id; if (!own && !V.by && !V.remoteBy && !(s.rpm > 0.05)) return;
    var sp = own ? { gain: 1, pan: 0, dop: 1 } : spatial(L, s, rx, rz); if (!own && sp.gain < 0.02) return; cand.push([V, sp, own ? 1 : 0]);
  });
  cand.sort(function (a, b) { return (b[2] - a[2]) || (b[1].gain - a[1].gain); });
  for (var i = 0; i < 3; i++) {
    var v = MV[i] || (MV[i] = new MilVoice(c, RA.bus, Snd.noise)), q = cand[i];
    if (!q) { v.update(t, { kind: v.kind || 'tank', vol: 0 }); continue; }
    var V = q[0], s = V.st, inside = q[2] && R.milSight;
    v.update(t, { kind: V.kind, sp: V.kind === 'tank' ? (s.vF || s.sp || 0) : s.sp, rpm: s.rpm, thr: s.thr, turW: s.turW, w: s.w, vol: { tank: 0.11, heli: 0.16, plane: 0.14 }[V.kind] * q[1].gain * (inside ? 0.6 : 1), pan: q[1].pan, dop: q[1].dop, muffle: inside ? 0.85 : 0 });
  }
}
export function milTick(R, dt) {
  if (!R.mil || !R.mil.length) return;
  milAudio(R);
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
    if (V.dead > 0) { V.dead -= dt; if (V.wk) m.root.visible = hyp(s.x - cp.x, s.z - cp.z) < 700; milWreckTick(R, V, dt); if (!V.wk) V.col.forEach(function (c) { c.h = -99; }); if (V.dead <= 0) milReset(R, V); return; } // 15: остов (виден и тем, кто подошёл позже)
    if (V.remoteBy) {
      var c = R.byId[V.remoteBy];
      if (!c || !Array.isArray(c.mv) || c.mv[0] !== V.id) { V.remoteBy = null; s.y = rwGroundH(s.x, s.z, s.y + 2); s.pitch = s.roll = 0; s.vx = s.vz = 0; s.sp = 0; }
      else { s.x = c.x; s.z = c.z; s.y = c.y || 0; s.a = c.mv[1] / 100; s.pitch = c.mv[2] / 100; s.roll = c.mv[3] / 100; s.tur = c.mv[4] / 100; s.gun = c.mv[5] / 100; s.rpm = c.mv[6] / 100; s.thr = s.rpm; if (c.mv[7] !== undefined) s.hp = c.mv[7];
        s.vx = c.vx || 0; s.vz = c.vz || 0; s.sp = hyp(s.vx, s.vz); s.vF = s.sp; var gh = rwGroundH(s.x, s.z, s.y + 1); s.alt = s.y - gh; s.ground = s.alt < 0.6;
        // 15: хвост mv (старые версии его не шлют): счётчик выстрелов пушки -> откат у друга, качание корпуса на подвеске
        if (c.mv[8] !== undefined) { if (V.shotSeen !== undefined && c.mv[8] !== V.shotSeen) V.recT = 0; V.shotSeen = c.mv[8]; }
        s.dP = c.mv[9] !== undefined ? c.mv[9] / 1000 : 0; s.dR = c.mv[10] !== undefined ? c.mv[10] / 1000 : 0; }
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
    // 15: корпус танка качается на подвеске (узел hb), ходовая с гусеницами - по земле; дрожь мотора; откат ствола; экипаж в люках; следы
    var hP = m.hb ? (s.dP || 0) : 0, hR = m.hb ? (s.dR || 0) : 0;
    m.root.position.set(s.x, s.y, s.z); m.root.rotation.set(s.pitch - hP, s.a, -(s.roll - hR), 'YXZ');
    if (m.hb) { m.hb.rotation.set(hP, 0, -hR); m.hb.position.y = (s.rpm || 0) * 0.005 * Math.sin(R.t * 52 + V.spot.x); }
    if (m.tur) { m.tur.rotation.y = s.tur; m.gun.rotation.x = s.gun; }
    if (m.brl) { V.recT = (V.recT === undefined ? 9 : V.recT) + dt; if (V.recT < 1) milRecoil(m, V.recT); else if (m.brl.position.z) m.brl.position.z = 0; }
    if (m.G.crew && dcam < 140) milCrew(m, milOcc(R, V), dt, me.mv === V.id && R.milSight ? me.mseat || 0 : -1);
    if (V.kind === 'tank' && dcam < 160) milTrackFx(R, V, dt);
    if (m.rot) { V.rotA += s.rpm * dt * 26; m.rot.rotation.y = V.rotA; V.tailA += s.rpm * dt * 70; m.tail.rotation.x = V.tailA; milRotor(m, s.rpm); }
    if (m.G.gearN) { // 15: шасси - убирается в полёте (вертолёт: выше 9 м и быстрее 36 км/ч; самолёт - milPlaneGear), выпускается к посадке
      var gT = V.kind === 'heli' ? (s.ground || (s.alt || 0) < 9 || (s.sp || 0) < 10 ? 1 : 0) : V.gearWant === undefined ? 1 : V.gearWant;
      V.gearT = V.gearT === undefined ? 1 : V.gearT + clamp(gT - V.gearT, -dt * 0.45, dt * 0.45); if (V.gearT !== m.gear) milGear(m, V.gearT); }
    milMountPose(V); if (V.kind === 'plane' && dcam < 300) milPlaneAnim(V, dt);
    if (V.by || V.remoteBy) {
      if (V.kind === 'tank' && Math.random() < dt * 8) { var ex = m.G.exhaust[0]; m.root.updateMatrixWorld(true); var pe = milPt(V, ex); R.fx.emit('dark', pe.x, pe.y, pe.z, '#3d3a37', 1, 0.8, 1.2, 1.4); }
      if (V.kind === 'heli' && s.rpm > 0.6 && (s.alt || 0) < 16 && Math.random() < dt * 16 * (1 - (s.alt || 0) / 18)) { // пыль от винта, над водой - брызги кольцом (15)
        var ga2 = Math.random() * 6.283, gr = 4 + Math.random() * 5, wx2 = s.x + Math.cos(ga2) * gr, wz2 = s.z + Math.sin(ga2) * gr, wet = rwInWater(wx2, wz2), gy = wet ? 0 : rwGroundH(s.x, s.z, s.y);
        if (wet) R.fx.gpu.one('spray', wx2, gy + 0.2, wz2, Math.cos(ga2) * 11, 1.2, Math.sin(ga2) * 11, 0.9, '#e6f0f5', 1.6, 0.6);
        else R.fx.gpu.one('dust', wx2, gy + 0.4, wz2, Math.cos(ga2) * 9, 0.6, Math.sin(ga2) * 9, 1.4, '#9c9186', 2.2, 0.7); }
      if (V.kind === 'plane' && s.thr > 0.5 && Math.random() < dt * 20) { m.root.updateMatrixWorld(true); m.G.nozzles.forEach(function (nz) { var pn = milPt(V, nz); R.fx.gpu.one('fire', pn.x, pn.y, pn.z, s.vx * 0.6, s.vy * 0.6, s.vz * 0.6, 0.12, '#ffb46a', 0.7 * s.thr, 0.6); }); }
    }
    // 15: стадии урона: до 60% - серый дымок, до 35% - чёрный дым (было), до 15% - огонь из моторного отсека; корпус в пятнах копоти
    var hk = s.hp / MIL[V.kind].hp; milBurn(m, hk < 0.6 ? Math.round((0.6 - hk) / 0.6 * 0.45 * 20) / 20 : 0);
    if (hk < 0.6 && dcam < 400) { var ep = V.kind === 'plane' ? [0, 2.4, 5.2] : V.kind === 'heli' ? [0, 3.4, 1.2] : m.G.exhaust[0];
      if (Math.random() < dt * (hk < 0.35 ? 6 : 3)) { m.root.updateMatrixWorld(true); var pd = milPt(V, ep); R.fx.emit(hk < 0.35 ? 'dark' : 'smoke', pd.x, pd.y + 0.3, pd.z, hk < 0.35 ? '#2b2826' : '#8d8a86', 1, 1, 1.5, 1.8); if (hk < 0.15) R.fx.gpu.one('fire', pd.x, pd.y + 0.2, pd.z, 0, 2, 0, 0.6, '#ff8a3a', 1.3, 0.9); } }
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
  milGunMark(R, V);
}
/** 15: самолёт - рули и элероны по скорости изменения крена/тангажа/курса (у друзей - так же, без новых полей сети), закрылки и шасси
 * к посадке, фонарь открыт на стоянке, пламя сопел по газу */
function milPlaneAnim(V, dt) {
  var s = V.st, N = V.m.N, p = V.pa || (V.pa = { r: s.roll, p: s.pitch, a: s.a, ail: 0, el: 0, ru: 0, fl: 0, cn: 1 }), k = Math.min(1, dt * 8), idt = 1 / Math.max(dt, 1e-3), da = s.a - p.a;
  da = Math.atan2(Math.sin(da), Math.cos(da));
  p.ail += (clamp((s.roll - p.r) * idt * 0.45, -1, 1) - p.ail) * k; p.el += (clamp((s.pitch - p.p) * idt * 0.9, -1, 1) - p.el) * k; p.ru += (clamp(da * idt * 0.8, -1, 1) - p.ru) * k;
  p.r = s.roll; p.p = s.pitch; p.a = s.a; var alt = s.alt || 0, sp = s.sp || 0;
  p.fl += clamp(((!s.ground && sp < 70 && alt < 80) || (s.ground && sp > 3) ? 1 : 0) - p.fl, -dt * 0.5, dt * 0.5); // 15.6: на стоянке убраны, на разбеге и заходе - выпущены
  p.cn += clamp((s.ground && sp < 1 && (s.thr || 0) < 0.2 ? 1 : 0) - p.cn, -dt * 0.7, dt * 0.7);
  V.gearWant = s.ground ? 1 : alt < 35 && sp < 85 ? 1 : alt > 12 ? 0 : V.gearWant === undefined ? 1 : V.gearWant;
  if (N.aL) { N.aL.rotation.x = p.ail * 0.35; N.aR.rotation.x = -p.ail * 0.35; N.eL.rotation.x = N.eR.rotation.x = p.el * 0.4; N.rd.rotation.y = p.ru * 0.4; N.fL.rotation.x = N.fR.rotation.x = -p.fl * 0.35; N.cnp.rotation.z = -p.cn * 1.0; }
  if (N.nz) { var th = s.thr || 0; N.nz.visible = th > 0.25 && V.m.near; N.nz.scale.set(1, 1, 0.6 + 0.8 * th); }
}
/** 15: следы гусениц (отпечаток каждые 0,62 м пути или при развороте на месте) и пыль из-под кормы на скорости */
function milTrackFx(R, V, dt) {
  var s = V.st, tm = V.tmk || (V.tmk = [s.x, s.z, s.a]), d = hyp(s.x - tm[0], s.z - tm[1]), da = s.a - tm[2]; da = Math.abs(Math.atan2(Math.sin(da), Math.cos(da)));
  if (d > 0.62 || da > 0.14) {
    if (d < 6) { var rx = Math.cos(s.a), rz = -Math.sin(s.a); for (var sd = -1; sd <= 1; sd += 2) R.fx.trk(s.x + rx * sd * 1.37, s.z + rz * sd * 1.37, s.a, s.y); }
    tm[0] = s.x; tm[1] = s.z; tm[2] = s.a;
  }
  var sp = Math.abs(s.vF || 0); if (sp > 4 && Math.random() < dt * sp * 0.45) { var fx = -Math.sin(s.a), fz = -Math.cos(s.a), sd2 = Math.random() < 0.5 ? -1 : 1;
    R.fx.emit('dust', s.x - fx * 3.4 + Math.cos(s.a) * sd2 * 1.4, s.y + 0.35, s.z - fz * 3.4 - Math.sin(s.a) * sd2 * 1.4, '#a2988a', 1, 1.1, 1.5, 0.7, -s.vx * 0.15, -s.vz * 0.15); }
}
/** 15: HUD техники: значок (танк - корпус и башня, авиация - авиагоризонт), прочность, скорость/высота/вертикальная, оружие с полосой
 * перезарядки, экипаж по местам (нажать 1-4 - пересесть, на телефоне - кнопки) */
function milHud(R, V) {
  var h = $('milHud'); if (!h) return; var s = V.st, S = MIL[V.kind], seat = R.me.mseat || 0, SE = MIL_SEATS[V.kind], W = SE[seat].w;
  if (h.dataset.k !== V.kind + seat) { h.dataset.k = V.kind + seat; h.className = 'mk-' + V.kind; h._w = null; h._c = null; }
  h.querySelector('.n').textContent = S.n + (seat ? ' · ' + SE[seat].n : '');
  h.querySelector('.mlbar i').style.width = Math.max(0, s.hp / S.hp * 100).toFixed(0) + '%';
  h.classList.toggle('low', s.hp < S.hp * 0.35);
  var kmh = Math.round(hyp3(s.vx || 0, s.vy || 0, s.vz || 0) * 3.6), txt;
  if (V.kind === 'tank') { txt = kmh + ' км/ч · ' + (Math.abs(s.vF || 0) < 0.3 ? 'СТОП' : s.vF > 0 ? 'ВПЕРЁД' : 'НАЗАД'); h.querySelector('.tu').setAttribute('transform', 'rotate(' + (-s.tur * 57.3).toFixed(1) + ')'); }
  else {
    var vy = Math.round(s.vy || 0), alt = Math.max(0, Math.round(s.alt || 0));
    txt = kmh + ' км/ч · ВЫС ' + alt + ' м · ' + (vy > 0 ? '▲' : vy < 0 ? '▼' : '') + Math.abs(vy) + ' м/с';
    if (V.kind === 'heli') txt += ' · ВИНТ ' + Math.round(s.rpm * 100) + '%';
    else { var aoa = s.ground ? 0 : Math.round((s.pitch - Math.atan2(s.vy || 0, hyp(s.vx, s.vz) || 1)) * 57.3); txt += ' · ГАЗ ' + Math.round(s.thr * 100) + '% · α ' + aoa + '° · ШАССИ ' + (V.gearT === undefined || V.gearT > 0.5 ? 'ВЫП' : 'УБР'); }
    h.querySelector('.hz').setAttribute('transform', 'rotate(' + (s.roll * 57.3).toFixed(1) + ') translate(0 ' + (clamp(s.pitch, -0.6, 0.6) * 30).toFixed(1) + ')');
  }
  if (V.kind === 'plane' && !s.ground && s.sp < MIL.plane.vStall * 1.15 && !seat) txt += ' · СВАЛИВАНИЕ!';
  h.querySelector('.s').textContent = txt;
  var wEl = h.querySelector('.w'); if (!h._w) { h._w = []; wEl.innerHTML = ''; W.forEach(function (w, i) { if (i && w.n === W[0].n) return; var d = document.createElement('span'); d.innerHTML = '<em>' + (i ? (IS_TOUCH ? 'ЦЕЛЬ' : 'ПКМ') : (IS_TOUCH ? 'ОГОНЬ' : 'ЛКМ')) + '</em>' + w.n + '<u><i></i></u>'; wEl.appendChild(d); h._w.push([i, d.querySelector('u i'), d]); }); }
  h._w.forEach(function (q) { var w = W[q[0]], cd = V.mcd[seat + '_' + q[0]] || 0, k = w.salvo && V.rest > 0 ? 1 - V.rest / w.rest : cd > 0 ? 1 - cd / w.cd : 1; q[1].style.width = Math.round(clamp(k, 0, 1) * 100) + '%'; q[2].classList.toggle('mlok', k >= 1); });
  var occ = milOcc(R, V), cEl = h.querySelector('.c'); if (!h._c) { cEl.innerHTML = SE.map(function (q, i) { return '<span data-s="' + i + '"><b>' + (i + 1) + '</b>' + q.n.toLowerCase() + '<em></em></span>'; }).join('') + '<span class="vw"><b>V</b>прицел / кабина</span>'; h._c = [].slice.call(cEl.children, 0, SE.length);
    // 15: на телефоне места и вид - кнопками (на ПК - клавиши 1-4 и V)
    h._c.forEach(function (el, i) { el.onpointerdown = function (e) { e.stopPropagation(); milSeat(R, i); }; }); cEl.lastChild.onpointerdown = function (e) { e.stopPropagation(); milSightSet(R, !R.milSight); }; }
  h._c.forEach(function (el, i) { var id = occ[i], nm = !id ? 'свободно' : id === R.me.id ? 'ты' : ((R.byId[id] && R.byId[id].nick) || ((R.sbBots || []).filter(function (b) { return b.id === id; })[0] || {}).nick || 'друг'); el.lastChild.textContent = nm; el.classList.toggle('me', id === R.me.id); el.classList.toggle('busy', !!id && id !== R.me.id); });
}
/** 15: куда смотрит ствол танка (кружок; отстаёт от прицела, пока башня доворачивает) - каждый кадр */
function milGunMark(R, V) {
  var el = $('milGun'); if (!el) return; var on = V.kind === 'tank' && !(R.me.mseat > 0) && !R.milSight && V.m.gun;
  if (!on) { if (el.style.display !== 'none') el.style.display = 'none'; return; }
  var a = V.aim, cp = R.cam.position, d = a ? hyp3(a[0] - cp.x, a[1] - cp.y, a[2] - cp.z) : 200; V.m.root.updateMatrixWorld(true);
  var f = milPt(V, [0, 0, -5.3 - d], V.m.gun).project(R.cam);
  if (f.z > 1) { el.style.display = 'none'; return; }
  el.style.display = 'block'; el.style.transform = 'translate(' + ((f.x * 0.5 + 0.5) * innerWidth).toFixed(0) + 'px,' + ((-f.y * 0.5 + 0.5) * innerHeight).toFixed(0) + 'px)';
  el.classList.toggle('mlok', !((V.mcd['0_0'] || 0) > 0)); /* не .rd - занят точками радара (style.css) */
}
/* камера: за техникой по направлению взгляда (мышь), стрела не в дома и не под землю; у стрелков - своя дистанция */
export function milCamera(R, rdt) {
  var me = R.me, V = R.milById[me.mv]; if (!V) return null;
  var s = V.st, seat = me.mseat || 0, SC = MIL_SEATS[V.kind][seat], D = SC.cam || MIL_DIST[V.kind], yaw = R.footYaw, pit = R.footPitch, cpit = Math.cos(pit);
  var dx = -Math.sin(yaw) * cpit, dy = Math.sin(pit), dz = -Math.cos(yaw) * cpit;
  var o = R._mc || (R._mc = { pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 70, roll: 0 }), tx = s.x, ty = s.y + D[1] * 0.6, tz = s.z;
  // 15: вид изнутри - глаз в узле модели (прицел наводчика, турель, кабина), увеличение - углом обзора, мышь медленнее
  var E = R.milSight && MIL_EYE[V.kind][seat];
  if (E && V.m.N[E[0]]) {
    V.m.root.updateMatrixWorld(true); var ep = _mlV2.fromArray(E[1]); V.m.N[E[0]].localToWorld(ep);
    o.pos.copy(ep); o.look.set(ep.x + dx * 60, ep.y + dy * 60, ep.z + dz * 60); R.milCam = null; R.milD = undefined;
    var sh = E[3] === 'cab' || E[3] === 'hud' ? Math.min(1, (s.sp || 0) / 60) * 0.003 : (V.kind === 'tank' ? Math.min(1, Math.abs(s.vF || 0) / 15) * 0.0025 : 0);
    if (sh) { o.look.x += (Math.random() - 0.5) * sh * 60; o.look.y += (Math.random() - 0.5) * sh * 60; }
    o.fov += (E[2] - o.fov) * Math.min(1, rdt * 8); R.milSens = o.fov / 68;
    o.roll = E[3] === 'cab' || E[3] === 'hud' || E[3] === 'bomb' ? -s.roll : 0; R.camPos = o.pos; milSightHud(R, V, E, o); return o;
  }
  R.milSens = 1;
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
/** 15: марка прицела: дальность до точки прицела, у танка - куда смотрит ствол (отстаёт при повороте башни) */
function milSightHud(R, V, E, o) {
  var el = $('milSight'); if (!el) return; R.msT = (R.msT || 0) - 1; if (R.msT > 0) return; R.msT = 3;
  var a = V.aim, z = el.querySelector('.ms-z'); if (z) z.textContent = (a ? Math.round(hyp3(a[0] - o.pos.x, a[1] - o.pos.y, a[2] - o.pos.z)) : '---') + ' м · ×' + (68 / o.fov).toFixed(1);
}
export function milSound(RAo, R, t, dt) {
  var me = R.me, V = R.milById[me.mv]; if (!V) return; var s = V.st, E = RAo.eng[0];
  E.profile(MIL_ENG[V.kind]);
  var thr = V.kind === 'tank' ? Math.min(1, Math.abs(s.vF || 0) / 10 + (s.rpm > 0.5 ? 0.3 : 0)) : V.kind === 'heli' ? 0.4 + 0.6 * s.rpm : s.thr;
  E.update(t, { rpm: V.kind === 'tank' ? s.rpm : V.kind === 'heli' ? s.rpm * 0.9 : 0.15 + 0.85 * s.rpm, thr: thr, g: 1, standing: false, vol: (V.kind === 'heli' ? 0.09 * (0.2 + 0.8 * s.rpm) : 0.075) * (R.milSight ? 0.55 : 1), pan: 0, dop: 1, hp: 100 }, dt); // 15: в прицеле/кабине тише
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
    if (V.dead <= 0) { V.dead = 40; milWreck(R, V); R.boom(V.st.x, V.st.y + 1.2, V.st.z, 2); } // 15: у друзей тоже остов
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
