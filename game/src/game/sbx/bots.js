// песочница: боты-игроки
// Этап 13: перенесено из game.js без изменений логики (tools/modules/split.mjs). Описание системы - docs/modules/.
import * as QL from '../../core/quality.js';
import { PPL, pplHero, PAL_MODELS, Rider } from '../../chars/people.js';
import { Arsenal, WIDX, hitDamage, dmgAt } from '../../play/arsenal.js';
import { foeHear, foeDamage, foeKnock } from '../../play/foes.js';
import { clamp, pick } from '../state.js';
import { rwLOS } from '../world/rw.js';
import { rwGroundH } from '../world/rwgraph.js';
import { raceTracer } from '../play/race3.js';
import { SBX, sbxAudio, sbxNorm } from './core.js';
import { sbxHurt, sbxNum, sbxRocketFire, sbxSpot, sbxTrace } from './shoot.js';
import { sbxMove } from './foes.js';
import { danceBot } from './dance.js';
import { milBotCrew } from './milbots.js';
import { hyp, hyp3 } from '../../core/fmath.js'; // 14: быстрый корень вместо Math.hypot


/* ---------- боты-игроки (если играешь один): гуляют, дерутся с бандитами, прыгают, меняют стволы ---------- */
export function sbxBotsStart(R) {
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
export function sbxBotHurt(R, b, dmg, by, pvx, pvz, head) {
  if (b.dead) return;
  var ab = Math.min(b.armor, dmg * 0.6); b.armor -= ab; dmg -= ab; b.hp -= dmg; b.showBar = 4; b.vx += pvx || 0; b.vz += pvz || 0;
  if (by === R.me) { b.angry = 15; sbxNum(R, b.x, b.y + 1.95, b.z, Math.round(dmg + ab), !!head); }
  b.h.hit();
  if (b.hp <= 0) { b.dead = true; b.deadT = 0; b.hp = 0; R.toast(b.nick + (by === R.me ? ' ВЫБЫЛ ОТ ТЕБЯ' : ' ВЫБЫЛ'), by === R.me ? '#ff8c42' : '#aab0bc'); }
}
export function sbxBots(R, dt) {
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
    if (hyp(b.x - me.x, b.z - me.z) > 160) { var s1 = sbxSpot(R, 40, 90, true); if (s1) { b.x = s1[0]; b.z = s1[1]; b.y = rwGroundH(b.x, b.z, 2); } }
    // цель: ближайший враждебный враг или игрок, если он обидел бота
    b.losT -= dt;
    if (b.losT <= 0) {
      b.losT = 0.35; b.tgt = null; var bd = 45;
      (R.foes || []).forEach(function (f) { if (f.st === 'dead' || (f.T.law && !b.wanted)) return; if (!f.hostile && f.T.law) return; var d = hyp(f.x - b.x, f.z - b.z); if (d < bd) { bd = d; b.tgt = f; } });
      if (b.angry > 0 && !me.wasted) { var dm = hyp(me.x - b.x, me.z - b.z); if (dm < 50) { b.tgt = me; bd = dm; } }
      b.los = !!b.tgt && rwLOS(b.x, b.y + 1.5, b.z, b.tgt.x, b.tgt.y + 1.3, b.tgt.z);
    }
    var mx = 0, mz = 0, sp = 0, A = b.ars, ev = [], t = b.tgt;
    if (danceBot(R, b, dt, t && b.los)) { b.rider.update(dt, { x: b.x, y: b.y, z: b.z, a: b.a, vx: 0, vz: 0, aim: 0, wid: 'fist', twY: 0, twP: 0, tw: 0, dead: false }, function (x, z) { return rwGroundH(x, z, b.y); }); return; } // 10.1
    if (t && b.los) {
      var d = hyp(t.x - b.x, t.z - b.z), ux = (t.x - b.x) / (d || 1), uz = (t.z - b.z) / (d || 1), want = A.w.id === 'shotgun' ? 9 : 18;
      var fw = d > want + 5 ? 1 : d < want - 6 ? -0.7 : 0, side = Math.sin(b.t * 0.9) > 0 ? 1 : -1;
      mx = ux * fw + uz * side * 0.6; mz = uz * fw - ux * side * 0.6; sp = 3.2;
      b.a += sbxNorm(Math.atan2(-ux, -uz) - b.a) * Math.min(1, dt * 8);
      b.aimP = Math.atan2(t.y + 1.2 - (b.y + 1.45), d);
      ev = A.update(dt, Math.cos(sbxNorm(Math.atan2(-ux, -uz) - b.a)) > 0.95, false, true, true);
    } else {
      ev = A.update(dt, false, false, false, false);
      if (!b.wp || b.t > b.wpT || hyp(b.wp.x - b.x, b.wp.z - b.z) < 2) { var s = sbxSpot(R, 15, 60, false); b.wp = s ? { x: s[0], z: s[1] } : null; b.wpT = b.t + 15; if (Math.random() < 0.15) { b.ars.select(pick([2, 3, 3, 4, 4, 2, 5])); b.wid = b.ars.w.id; } }
      if (b.wp) { var ww = hyp(b.wp.x - b.x, b.wp.z - b.z) || 1; mx = (b.wp.x - b.x) / ww; mz = (b.wp.z - b.z) / ww; sp = Math.random() < 0.001 ? 0 : (b.run ? 6.2 : 4.3); }
      if (Math.random() < dt * 0.08) b.run = !b.run;
      if (hyp(mx, mz) > 0.1) b.a += sbxNorm(Math.atan2(-mx, -mz) - b.a) * Math.min(1, dt * 7);
      b.aimP *= 0.9;
    }
    b.wid = A.w.id;
    // огонь бота: луч с разбросом в цель
    ev.forEach(function (e) {
      if (e.e === 'fire' && t) {
        var ox = b.x - Math.sin(b.a) * 0.5, oy = b.y + 1.42, oz = b.z - Math.cos(b.a) * 0.5, tx = t.x - ox, ty = t.y + 1.2 - oy, tz = t.z - oz, l = hyp3(tx, ty, tz) || 1;
        e.dirs.forEach(function (dd, k) {
          var dx = tx / l + dd[0] * 2 + (Math.random() - 0.5) * 0.06, dy = ty / l + dd[1] * 2 + (Math.random() - 0.5) * 0.04, dz = tz / l + (Math.random() - 0.5) * 0.06, n = hyp3(dx, dy, dz); dx /= n; dy /= n; dz /= n;
          if (e.w.kind === 'rocket') { sbxRocketFire(R, e, { x: ox, y: oy, z: oz, dx: dx, dy: dy, dz: dz }); return; }
          var h = sbxTrace(R, ox, oy, oz, dx, dy, dz, 0.4, e.w.range, b), ex = ox + dx * h.t, ey = oy + dy * h.t, ez = oz + dz * h.t;
          if (h.k === 'foe') { var r = foeDamage(h.o, hitDamage(e.w, dmgAt(e.w, h.t), h.head, h.o.armor).dmg * 0.6, 0, { id: b.id }); if (r.dead) { h.o.deathClip = 'death2'; foeKnock(h.o, dx * 4, 2, dz * 4); } }
          else if (h.k === 'wall') R.fx.impact(ex, ey, ez);
          else if (h.k === 'pl' || (t === me && h.t >= l - 1.5 && Math.random() < 0.35)) { if (me.foot) sbxHurt(R, me, e.w.dmg * 0.4, 'shot'); }
          if (k < 3) raceTracer(R, ox, oy, oz, ex, ey, ez);
        });
        b.h.shot(); R.fx.gpu.one('flash', ox, oy, oz, 0, 0, 0, 0.05, '#ffcf80', 0.6);
        var dc = hyp(b.x - cpos.x, b.z - cpos.z); if (ga) ga.shot(e.w.sfx, clamp(1 - dc / 140, 0, 1) * 0.85, 0);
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
