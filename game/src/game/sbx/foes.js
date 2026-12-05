// песочница: враги
// Этап 13: перенесено из game.js без изменений логики (tools/modules/split.mjs). Описание системы - docs/modules/.
import * as QL from '../../core/quality.js';
import { FLAG as PFLAG, banditLook } from '../../chars/people.js';
import { makeFoe, FOE_TYPES, foeTick, foeClip, foeDamage } from '../../play/foes.js';
import { clamp, pick } from '../state.js';
import { rwInBuilding, rwLOS, rwQuery, rwSegHit } from '../world/rw.js';
import { rwBaseY, rwGroundH, rwInWater } from '../world/rwgraph.js';
import { RA } from '../core/racectl.js';
import { raceTracer } from '../play/race3.js';
import { raceNpcSay } from '../world/peds.js';
import { pplNpcAnim, pplNpcClip } from '../chars/peopleglue.js';
import { coopBust } from '../net/coop.js';
import { SBX, sbxAudio } from './core.js';
import { sbxGangUp, sbxHurt, sbxLaw, sbxSpot, sbxTrace } from './shoot.js';
import { sbxBotHurt } from './bots.js';
import { MILC } from './mil.js';
import { hyp, hyp3 } from '../../core/fmath.js'; // 14: быстрый корень вместо Math.hypot


/* ---------- враги: режиссёр (сколько и кого), ИИ, действия, отрисовка ---------- */
export function sbxFoeSpawn(R, type, x, z, home, gang) {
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
var SBM_Q = []; // 14: общий список для rwQuery (результат читается сразу, вложенных запросов в цикле нет)
export function sbxMove(p, vx, vz, dt) {
  var nx = p.x + vx * dt, nz = p.z + vz * dt, r = 0.4, ox = nx, oz = nz;
  if (rwInWater(nx, nz)) { nx = p.x; nz = p.z; }
  var L = rwQuery(nx, nz, r + 1, SBM_Q);
  for (var i = 0; i < L.length; i++) {
    var c = L[i]; if (p.y > (c.h || 99) - 0.4 || p.y + 1.7 < (c.y0 || 0) || c.plat && p.y >= c.h - 0.8) continue;
    if (c.box) { var qx = clamp(nx, c.x0, c.x1), qz = clamp(nz, c.z0, c.z1), dx = nx - qx, dz = nz - qz, d = hyp(dx, dz); if (d < r) { if (d < 1e-4) { nx = p.x; nz = p.z; } else { nx = qx + dx / d * r; nz = qz + dz / d * r; } } }
    else if (c.seg) { var sh = rwSegHit(c, nx, nz, r); if (sh) { nx += sh.nx * sh.pen; nz += sh.nz * sh.pen; } }
    else { var ex = nx - c.x, ez = nz - c.z, e = hyp(ex, ez); if (e < c.r + r) { if (e < 1e-4) { ex = 1; e = 1; } nx = c.x + ex / e * (c.r + r); nz = c.z + ez / e * (c.r + r); } }
  }
  for (var mq = 0; mq < MILC.length; mq++) { var MQ = MILC[mq]; if (p.y > MQ.h - 0.3 || p.y + 1.7 < MQ.y0) continue; var mqx = nx - MQ.x, mqz = nz - MQ.z, mqd = hyp(mqx, mqz); if (mqd < MQ.r + r) { if (mqd < 1e-4) { mqx = 1; mqd = 1; } nx = MQ.x + mqx / mqd * (MQ.r + r); nz = MQ.z + mqz / mqd * (MQ.r + r); } } // 12: сквозь технику не пройти
  var h = rwGroundH(nx, nz, p.y);
  if (h - p.y > 0.7) { nx = p.x; nz = p.z; h = rwGroundH(nx, nz, p.y); }
  var moved = hyp(nx - p.x, nz - p.z), want = hyp(vx, vz) * dt;
  p.x = nx; p.z = nz;
  if (!p.knock || !p.knock.air) { if (h < p.y - 0.05) { p.fy = (p.fy || 0) - 22 * dt; p.y = Math.max(h, p.y + p.fy * dt); } else { p.y = h; p.fy = 0; } }
  void ox; void oz;
  return want > 0.001 && moved < want * 0.5;
}
export function sbxFoes(R, dt) {
  var me = R.me, D = R.sbD, foes = R.foes, W = sbxFoeW(R), cap = QL.Q.id === 'low' ? 9 : QL.Q.id === 'medium' ? 12 : SBX.foeMax;
  // режиссёр раз в секунду
  D.tick -= dt;
  if (D.tick <= 0 && !R.frozen) {
    D.tick = 1;
    for (var i = foes.length - 1; i >= 0; i--) { var f = foes[i], d = hyp(f.x - me.x, f.z - me.z); if ((f.st === 'dead' && f.deadT > 22) || d > 175 || (f.T.law && !sbxLaw(R) && !f.angry && d > 70 && f.hostile)) foes.splice(i, 1); }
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
    if (hyp(f2.x - me.x, f2.z - me.z) > 150 && f2.st !== 'dead') { f2.vx = f2.vz = 0; continue; }
    foeTick(f2, dt, W);
    if (f2.T.law && f2.st !== 'dead' && f2.los && f2.tgt && f2.tgt.me && R.city) R.city.footSeen = 0.6;
    for (var a = 0; a < f2.act.length; a++) sbxFoeAct(R, f2, f2.act[a], ga, cpos);
    pplNpcClip(f2, foeClip(f2)); pplNpcAnim(f2, dt, hyp(f2.vx, f2.vz));
  }
}
function sbxFoeAct(R, f, A, ga, cpos) {
  var me = R.me, dc = hyp(f.x - cpos.x, f.z - cpos.z), vol = clamp(1 - dc / 140, 0, 1), pan = clamp(((f.x - cpos.x) * Math.cos(R.footYaw) - (f.z - cpos.z) * Math.sin(R.footYaw)) / (dc || 1), -1, 1);
  if (A.a === 'shoot') {
    var t = A.tgt, yw = f.yaw, mx = f.x + Math.sin(yw) * 0.55, my = f.y + (f.crouch ? 1.05 : 1.42), mz = f.z + Math.cos(yw) * 0.55;
    var tx = t.x, ty = t.y + (t.car ? 0.9 : 1.2), tz = t.z;
    if (!A.hit) { var ang = Math.random() * 6.28, off = 0.8 + Math.random() * 2.2; tx += Math.cos(ang) * off; tz += Math.sin(ang) * off; ty += (Math.random() - 0.3) * 1.2; }
    // пуля летит дальше цели, если промах - до стены
    var dx = tx - mx, dy = ty - my, dz = tz - mz, l = hyp3(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l;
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
      var px = me.x - mx, pz = me.z - mz, tp = px * dx + pz * dz, qx = px - dx * tp, qz = pz - dz * tp; if (tp > 0 && hyp(qx, qz) < 3) ga.whiz(0.8);
    }
  } else if (A.a === 'melee') {
    var t2 = A.tgt;
    if (t2.me && me.foot) { sbxHurt(R, me, A.dmg, 'melee', f); var nx = me.x - f.x, nz = me.z - f.z, nl = hyp(nx, nz) || 1; me.vx += nx / nl * A.push; me.vz += nz / nl * A.push; if (A.clip === 'kick') me.down = 0.9; if (ga) ga.swing(A.clip === 'kick' ? 'kick' : 'punch', true, vol); }
    else if (t2.bot) sbxBotHurt(R, t2.bot, A.dmg, f, 0, 0);
    else if (t2.foe) foeDamage(t2.foe, A.dmg, 0, { id: 'f' + f.id });
  } else if (A.a === 'hostile') sbxGangUp(R, f, A);
  else if (A.a === 'arrest') { if (A.tgt && A.tgt.me && me.foot && !(R.jail > 0) && !me.wasted && !R.sbx) { raceNpcSay(R, f, pick(['Попался!', 'Всё, отбегался', 'Поехали в отдел']), true); coopBust(R, 'arrest'); } }
  else if (A.a === 'say') { if (dc < 45) raceNpcSay(R, f, A.text, true); }
  else if (A.a === 'die') { f.deathClip = f.deathClip || (Math.random() < 0.5 ? 'death' : 'death2'); if (ga) ga.flesh(vol); }
  else if (A.a === 'land') { R.fx.emit('dust', f.x, f.y + 0.2, f.z, '#857b70', 4, 1.5, 0.6, 1); }
}
/* в толпу: враги (свои и призраки друзей) */
export function sbxFoesDraw(R, C) {
  (R.foes || []).forEach(function (f) {
    if (hyp(f.x - R.me.x, f.z - R.me.z) > 160) return;
    if (f.st === 'dead' && f.deadT > 20) return;
    C.add({ x: f.x, y: f.y, z: f.z, yaw: f.yaw + Math.PI, look: f.look, clip: f.clip || 'look', t: f.at || 0, clip2: f.clip2, t2: f.t2, w2: f.w2 });
  });
  for (var id in R.pfoes) { var q = R.pfoes[id]; C.add({ x: q.x, y: q.y, z: q.z, yaw: q.yaw + Math.PI, look: q.look, clip: q.clip, t: q.at || 0, clip2: q.clip2, t2: q.t2, w2: q.w2 }); }
}
