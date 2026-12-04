// старая погоня: ядерка, ульты
// Этап 13: перенесено из game.js без изменений логики (tools/modules/split.mjs). Описание системы - docs/modules/.
import * as THREE from 'three';
import { punch as postPunch } from '../../render/post.js';
import { cityOffense } from '../../play/city.js';
import { Snd } from '../audio/snd.js';
import { CylG, SphG, clamp, glow, hap, mat, mesh, rbox, rnd, textTex } from '../state.js';
import { netSend } from '../net/transport.js';
import { RW, rwLOS } from '../world/rw.js';
import { rwBaseY } from '../world/rwgraph.js';
import { RA } from '../core/racectl.js';
import { raceFootHurt } from '../play/race3.js';
import { raceNpcHit } from '../world/peds.js';
import { hyp } from '../../core/fmath.js'; // 14: быстрый корень вместо Math.hypot


/* ---------- ядерка ---------- */
export function raceNuke(R, x, z, own) {
  var g = new THREE.Group(); R.scene.add(g);
  var ring = new THREE.Mesh(new THREE.RingGeometry(54, 57, 64), new THREE.MeshBasicMaterial({ color: '#ff2030', transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.set(x, 0.3, z); g.add(ring);
  var disc = new THREE.Mesh(new THREE.CircleGeometry(54, 48), new THREE.MeshBasicMaterial({ color: '#ff2030', transparent: true, opacity: 0.12, depthWrite: false })); disc.rotation.x = -Math.PI / 2; disc.position.set(x, 0.25, z); g.add(disc);
  var bomb = new THREE.Group(); mesh(CylG(0.9, 0.9, 4.2, 14), mat('#3d4a2a'), 0, 0, 0, bomb); mesh(SphG(0.9, 14, 10), mat('#3d4a2a'), 0, -2.1, 0, bomb);
  for (var i = 0; i < 4; i++) { var f = rbox(0.1, 1.2, 1.2, 0.02, mat('#2b2d35'), 0, 2.2, 0, bomb); f.rotation.y = i * Math.PI / 2; f.position.x = Math.cos(i * Math.PI / 2) * 0.6; f.position.z = Math.sin(i * Math.PI / 2) * 0.6; }
  var lb = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.5), new THREE.MeshBasicMaterial({ map: textTex(['☢ ГЕГИЧ'], '#ffd23f', '#111', 256, 80, 44), side: THREE.DoubleSide })); lb.position.set(0, 0.6, 0.92); bomb.add(lb);
  bomb.position.set(x, 170, z); g.add(bomb);
  R.nukes.push({ x: x, z: z, t: 0, own: own, g: g, ring: ring, disc: disc, bomb: bomb, boom: false, beep: 0 });
  var d = hyp(R.me.x - x, R.me.z - z);
  R.toast(d < 70 ? 'ЯДЕРКА! БЕГИ ИЗ КРУГА' : 'ЯДЕРКА ЧЕРЕЗ 4 С', '#D9261C', 'b'); hap('heavy');
}
export function raceNukes(R, dt) {
  var me = R.me;
  R.nukes.slice().forEach(function (N) {
    N.t += dt;
    if (!N.boom) {
      var f = Math.min(1, N.t / 4); N.bomb.position.y = 170 * (1 - f * f) + 2; N.bomb.rotation.y += dt * 2;
      N.ring.material.opacity = 0.5 + Math.sin(N.t * 14) * 0.4; N.disc.material.opacity = 0.1 + f * 0.15;
      if (Math.random() < 0.8) R.fx.emit('smoke', N.x, N.bomb.position.y + 3, N.z, '#ddd', 1, 0.5, 1.2, 0.5);
      N.beep -= dt; if (N.beep <= 0) { N.beep = Math.max(0.12, 0.5 - N.t * 0.1); if (Snd.ok()) Snd.tone('square', 880, Snd.ctx.currentTime, 0.08, 0.05); }
      if (N.t >= 4) raceNukeBoom(R, N);
      return;
    }
    var k = N.t - 4, gy = N.gy || 0;
    if (k < 9 && Math.random() < 0.6) R.fx.gpu.burst('fire', N.x + rnd(-26, 26), gy + 0.6, N.z + rnd(-26, 26), '#ffffff', 1, 1, 1.3, 1.6, 0, 0, { size: 2.2 });
    if (k < 16 && Math.random() < 0.15) R.fx.gpu.burst('dark', N.x + rnd(-22, 22), gy + 1.5, N.z + rnd(-22, 22), '#3a3431', 1, 1, 4.5, 2.5, 0, 0, { size: 3 });
    if (k > 40) { R.scene.remove(N.g); R.nukes.splice(R.nukes.indexOf(N), 1); }
  });
}
function raceNukeBoom(R, N) {
  N.boom = true; N.g.remove(N.bomb); N.g.remove(N.ring); N.g.remove(N.disc); if (hyp(R.me.x - N.x, R.me.z - N.z) < 220) postPunch(1);
  var x = N.x, z = N.z, me = R.me, gy = rwBaseY(x, z), F = R.fx, G = F.gpu; N.gy = gy;
  N.fxB = R.nukeFx.boom(x, gy, z);
  // пыльная стена: кольцо больших клубов несётся от центра и оседает
  for (var di = 0, dn = F.n(64); di < dn; di++) { var da = di / dn * 6.283 + Math.random() * 0.15, ds = 34 + Math.random() * 28, dr = 8 + Math.random() * 10; G.one('dust', x + Math.cos(da) * dr, gy + 1.5 + Math.random() * 4, z + Math.sin(da) * dr, Math.cos(da) * ds, 1.5 + Math.random() * 4, Math.sin(da) * ds, 5.5 + Math.random() * 3, '#7b7066', 9 + Math.random() * 7, 0.85); }
  G.burst('spark', x, gy + 4, z, '#ffd27a', F.n(90), 32, 2.4, 14);
  G.burst('ember', x, gy + 10, z, '#ff8a2a', F.n(70), 9, 6.5, 9, 0, 0, { spread: 18 });
  G.debris(x, gy + 1, z, '#3b3a38', F.n(42), 26, 15, 0.32, 0, 0, 8);
  G.one('flash', x, gy + 14, z, 0, 0, 0, 0.55, '#fff3d0', 110);
  var dm = hyp(me.x - x, me.z - z); R.flashN = clamp(0.85 - dm / 600, 0.2, 0.75);
  R.shake = Math.max(R.shake, clamp(1.8 - dm / 250, 0.3, 1.8)); hap('heavy');
  // земля гудит несколько секунд, ударная волна доходит до камеры позже (120 м/с), общий план с грибом
  var nk = clamp(1 - dm / 400, 0.15, 1); R.shk.rumble(0.28 * nk, 3.4, { f: 6, rot: 0.028 * nk, att: 0.2 }); R.shk.kick(me.x - x, 0.35, me.z - z, 0.55 * nk, { f: 2.6, d: 3.5, rp: 0.045 * nk, delay: dm / 120, dur: 1.6 });
  R.cine.nuke(x, z, me);
  if (Snd.ok()) { RA.boom(3); setTimeout(function () { RA.boom(2); }, 250); setTimeout(function () { RA.boom(1.5); }, 600); }
  for (var i = 0; i < 60; i++) R.fx.emit(i % 2 ? 'fire' : 'dark', x + rnd(-15, 15), rnd(1, 12), z + rnd(-15, 15), '#ff7a1a', 2, 14, 2.5, 6);
  R.props.forEach(function (P) { if (P.st) return; var dx = P.x - x, dz = P.z - z, d = hyp(dx, dz); if (d > 65) return; var D = R.propK[P.k].D; R.knock(P, D, { x: x, z: z, vx: dx / (d || 1) * 30, vz: dz / (d || 1) * 30 }, 30, false); });
  R.traffic.forEach(function (T) { if (!T.stolen && hyp(T.x - x, T.z - z) < 65) R.trafficHit(T, 999); });
  R.npcs.forEach(function (n) { if ((n.st === 'walk' || n.st === 'flee' || n.st === 'down' || n.st === 'stand' || n.st === 'up') && hyp(n.x - x, n.z - z) < 75) { var dx = n.x - x, dz = n.z - z, d = hyp(dx, dz) || 1; raceNpcHit(R, n, dx / d * 18, dz / d * 18, false); n.vy = 12; } });
  R.sh.forEach(function (s) { if (s.st !== 'down' && hyp(s.x - x, s.z - z) < 65) { s.st = 'down'; s.fall = 12; s.fly = 1; s.vy = 12; s.vx = (s.x - x) * 0.3; s.vz = (s.z - z) * 0.3; } });
  R.locals().forEach(function (c) {
    var dx = c.x - x, dz = c.z - z, d = hyp(dx, dz); if (d > 60) return;
    var k = 1 - d / 60, nx = dx / (d || 1), nz = dz / (d || 1);
    if (c.foot) raceFootHurt(R, c, 40 + 80 * k, 'nuke');
    else { c.vx += nx * 30 * k; c.vz += nz * 30 * k; c.air = true; c.airT = 0; c.vy = 6 + 10 * k; R.damage(c, 25 + 70 * k, 'nuke'); }
  });
  if (N.own) { R.stat('nuke', 1); }
}

/* ---------- ульты / способности v4 ---------- */
export function race3Ability(R, car, d) {
  var cdk = (car.local ? 'me' : 'bot') + d.id;
  if (car.emp > 0) { if (car.local) R.toast('ЭМИ! СПОСОБНОСТИ НЕ РАБОТАЮТ', '#aab0bc'); return; }
  if ((R.cd[cdk] || 0) > 0) { if (car.local) R.toast(d.name + ': ещё ' + Math.ceil(R.cd[cdk]) + ' с', '#aab0bc'); return; }
  var fx = -Math.sin(car.a), fz = -Math.cos(car.a);
  if (d.id === 'smoke') { R.cd[cdk] = d.cd; var h = { k: 'smoke', x: car.x - fx * 5, z: car.z - fz * 5 }; h.o = car.id; R.addHaz(h, car.local); if (car.local && !R.solo) netSend({ t: 'rhz', h: h }); if (car.local) R.toast('ДЫМОВАЯ ЗАВЕСА! 💨', '#d6d9e0'); Snd.whoosh(); }
  else if (d.id === 'taser') {
    var g = R.geg; if (!g) return; var dd = hyp(g.x - car.x, g.z - car.z);
    if (dd > 48 || !rwLOS(car.x, car.y + 1.5, car.z, g.x, g.y + 1, g.z)) { if (car.local) R.toast('ТАЗЕР НЕ ДОСТАЁТ (48 м И ВИДИМОСТЬ)', '#aab0bc'); R.cd[cdk] = 2; return; }
    R.cd[cdk] = d.cd; raceZap(R, car, g);
    if (g.remote) netSend({ t: 'rtaz', to: g.id, f: car.id }); else { g.stall = 2.5; g.emp = Math.max(g.emp || 0, 4); if (g.local) R.toast('ТАЗЕР! МОТОР ЗАГЛОХ', '#D9261C', 'b'); }
    if (car.local) { R.toast('ТАЗЕР! ЖИГА ЗАГЛОХЛА ⚡', '#7bdff2'); R.stat('spike', 1); }
    if (!R.solo && (car.local || (car.bot && car.nbot))) netSend({ t: 'rzap', a: car.id });
  }
}
export function raceZap(R, a, b) {
  var pts = [], n = 10; for (var i = 0; i <= n; i++) { var f = i / n; pts.push(new THREE.Vector3(a.x + (b.x - a.x) * f + (i && i < n ? rnd(-0.8, 0.8) : 0), a.y + 1.5 + (b.y - a.y) * f + (i && i < n ? rnd(-0.8, 0.8) : 0), a.z + (b.z - a.z) * f + (i && i < n ? rnd(-0.8, 0.8) : 0))); }
  var l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: '#7bdff2', transparent: true })); R.scene.add(l);
  R.fx.emit('spark', b.x, b.y + 1, b.z, '#5cc8ff', 30, 6, 0.6, 2); RA.radio(1);
  var t = 0, iv = setInterval(function () { t++; l.material.opacity = 1 - t / 6; if (t >= 6) { clearInterval(iv); R.scene.remove(l); } }, 60);
}
export function raceUlt4(R, u) {
  var me = R.me;
  if (u.id === 'fly') { if (me.foot) { R.toast('ДЛЯ ПОЛЁТА СЯДЬ В МАШИНУ', '#aab0bc'); return false; } me.fly = 9; me.air = false; R.toast(R.role === 'gegich' ? 'ЖИГА ВЗЛЕТАЕТ! 🛸' : 'ПАТРУЛЬКА В НЕБЕ! 🚀', '#7bdff2'); Snd.whoosh(); }
  else if (u.id === 'nuke') {
    var t = R.role === 'gegich' ? R.copNear(me.x, me.z) : R.geg, x, z;
    if (t && t !== me) { x = t.x + t.vx * 1.5; z = t.z + t.vz * 1.5; } else { x = me.x - Math.sin(me.a) * 90; z = me.z - Math.cos(me.a) * 90; }
    x = clamp(x, -RW.LIMX + 10, RW.LIMX - 10); z = clamp(z, -RW.LIMZ + 10, RW.LIMZ - 10);
    raceNuke(R, x, z, true); if (!R.solo) netSend({ t: 'rnuke', x: Math.round(x), z: Math.round(z) }); if (R.city) cityOffense(R, 'nuke');
  }
  else if (u.id === 'fakes') { R.toast('ТРИ ДВОЙНИКА ЖИГИ НА РАДАРАХ ПОЛИЦИИ! 👥', '#c8b6ff'); if (!R.solo) netSend({ t: 'rfake', x: Math.round(me.x), z: Math.round(me.z) }); else R.cops.forEach(function (c) { if (c.bot) { c.ai.last = [me.x + rnd(-150, 150), me.z + rnd(-150, 150)]; R.botReveal = 0; } }); }
  else if (u.id === 'cloud') { raceCloud(R, me.x, me.z); if (!R.solo) netSend({ t: 'rcloud', x: Math.round(me.x), z: Math.round(me.z) }); R.toast('ОБЛАКО ВАСИ! МЕНТЫ ПОПЛЫЛИ 🍄', '#c77dff'); }
  else if (u.id === 'heli') { R.heliT = 12; R.reveal = 12; if (!R.solo) netSend({ t: 'rheli' }); else if (R.geg && R.geg.bot) R.geg.heliSlow = 12; R.toast('ВЕРТОЛЁТ ДПС! ЖИГА ТЕПЕРЬ ЕДЕТ МЕДЛЕННЕЕ 🚁', '#7bdff2'); }
  else if (u.id === 'jam') {
    var g = R.geg, d = g ? hyp(g.x - me.x, g.z - me.z) : 999; raceWave(R, me.x, me.z, '#5cc8ff');
    if (d < 130) { if (g.remote) netSend({ t: 'rjam', to: g.id }); else { g.stall = 3.5; g.emp = 9; } R.toast('ГЛУШИЛКА! У ЖИГИ ВСЁ ЗАГЛОХЛО ⚡', '#7bdff2'); }
    else R.toast('ГЛУШИЛКА ВПУСТУЮ - ЖИГА ДАЛЬШЕ 130 м', '#aab0bc');
  }
  return true;
}
function raceWave(R, x, z, col) {
  var m = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 48), new THREE.MeshBasicMaterial({ color: col, transparent: true, depthWrite: false, side: THREE.DoubleSide })); m.rotation.x = -Math.PI / 2; m.position.set(x, 1, z); R.scene.add(m);
  var t = 0, iv = setInterval(function () { t += 0.05; m.scale.setScalar(1 + t * 160); m.material.opacity = 1 - t; if (t >= 1) { clearInterval(iv); R.scene.remove(m); } }, 50);
}
export function raceCloud(R, x, z) {
  var g = new THREE.Group(); g.position.set(x, 0, z); R.scene.add(g);
  for (var i = 0; i < 14; i++) { var c = glow(i % 2 ? '#c77dff' : '#ff4fd8', 14 + Math.random() * 8, g, 0.45, null, true); c.material.blending = THREE.NormalBlending; c.position.set(rnd(-16, 16), 2 + Math.random() * 6, rnd(-16, 16)); }
  R.clouds.push({ x: x, z: z, t: 12, g: g });
}
