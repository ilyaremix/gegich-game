// песочница: стрельба, РПГ, паника, урон игроку
// Этап 13: перенесено из game.js без изменений логики (tools/modules/split.mjs). Описание системы - docs/modules/.
import * as THREE from 'three';
import * as PROFILE from '../../ui/profile.js';
import { cityOffense } from '../../play/city.js';
import { dmgAt, WIDX, rayPerson, hitDamage, WEAPONS } from '../../play/arsenal.js';
import { foeHear, foeDamage, foeKnock } from '../../play/foes.js';
import { Snd } from '../audio/snd.js';
import { $, clamp, hap, pick } from '../state.js';
import { netSend } from '../net/transport.js';
import { IS_TOUCH } from '../net/lobby.js';
import { RW, rwInBuilding, rwLOS } from '../world/rw.js';
import { rwBaseY, rwGroundH, rwInWater, rwVertsNear } from '../world/rwgraph.js';
import { RA } from '../core/racectl.js';
import { raceTracer } from '../play/race3.js';
import { raceNpcHit, raceNpcSay } from '../world/peds.js';
import { pplNpcClip } from '../chars/peopleglue.js';
import { cityUnitDrop } from '../play/citycops.js';
import { coopEv } from '../net/coop.js';
import { SBX, SBX_KILL, SBX_LOOT, sbxAudio } from './core.js';
import { sbxBotHurt } from './bots.js';
import { danceStop } from './dance.js';
import { MILC, milGuide, milHurt } from './mil.js';
import { milShot } from './milbots.js';

export var SBX_V2;
var SBX_V, SBX_V3, _saV;
export function sbxShoot(R, e) {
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
export function sbxTrace(R, ox, oy, oz, dx, dy, dz, t0, range, skip, skipV) {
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
export function sbxApply(R, h, w, d, base, x, y, z) {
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
export function sbxNum(R, x, y, z, v, crit) { if (SBX.hud && v > 0) SBX.hud.num(x, y, z, (crit ? 'КРИТ -' : '-') + v, crit); }
export function sbxLaw(R) { return !!(R.city && R.city.W.stars > 0); }
/* после попадания во врага: розыск за полицию, награда за убитого, крики */
export function sbxAfterHit(R, f, r, w) {
  if (f.T.law && R.city) cityOffense(R, r.dead ? 'copkill' : 'copshot');
  if (!r.dead) return;
  f.deathClip = Math.random() < 0.5 ? 'death' : 'death2';
  R.sbKills[f.type] = (R.sbKills[f.type] || 0) + 1; R.stat('knock', 1); R.addPts(1);
  var L = SBX_LOOT[f.type] || [0, 0], m = Math.round((L[0] + Math.random() * (L[1] - L[0])) / 10) * 10;
  if (m > 0) { R.earn += m; R.toast(pick(SBX_KILL[f.type]) + ' · +' + PROFILE.rub(m), '#9be564'); } else R.toast(pick(SBX_KILL[f.type]), '#ff8c42');
}
export function sbxHitPhantom(R, q, dmg, head, dx, dz, push) {
  netSend({ t: 'rfh', o: q.own, f: q.fid, d: Math.round(dmg), h: head ? 1 : 0, x: Math.round(dx * 10) / 10, z: Math.round(dz * 10) / 10, p: Math.round(push || 0) });
  sbxNum(R, q.x, q.y + 1.95, q.z, Math.round(dmg), head); if (SBX.hud) SBX.hud.hit(false);
}

/* ---------- РПГ: ракета летит, дымит, взрывается о стену, землю, человека или машину ---------- */
export function sbxRocketFire(R, e, from) {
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
export function sbxRockets(R, dt) {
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
export function sbxExplode(R, x, y, z, own, kk) {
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
export function sbxPanic(R, x, z, r) {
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
export function sbxPedCalm(R, n) {
  if (!n.call || !R.sbx) return false; n.call = false;
  n.st = 'stand'; n.t = 5 + Math.random() * 3; pplNpcClip(n, 'phone');
  if (n.sayCd <= 0) { n.sayCd = 10; raceNpcSay(R, n, pick(['Алло, полиция? Тут стреляют!', 'Алло! Тут какой-то псих с пушкой!', 'Скорее! Невский, стрельба!', 'Алло, 112? Гегич опять...'])); }
  return true;
}
/** 10.2: куда смотрит прицел (раз в 0,15 с): враг под прицелом - R.sbAimAt (злятся или пугаются), прохожий - поднимает руки и пятится */
export function sbxAimSense(R, dt) {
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
export function sbxGangUp(R, f, A) {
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
export function sbxPedSense(R, n, dt) {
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
export function sbxHurt(R, p, amt, why, src) {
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
export function sbxRespawn(R) {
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
export function sbxSpot(R, dmin, dmax, hidden) {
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

/* исполняемый код (по порядку исходного game.js; зовёт точка сборки) */
export function init() {

/* ---------- стрельба: луч от камеры (прицел в центре экрана), трассер - от дула ---------- */
SBX_V = new THREE.Vector3(); SBX_V2 = new THREE.Vector3(); SBX_V3 = new THREE.Vector3();
_saV = new THREE.Vector3();
}
