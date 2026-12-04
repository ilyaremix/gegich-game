// заначки (только без песочницы)
// Этап 13: перенесено из game.js без изменений логики (tools/modules/split.mjs). Описание системы - docs/modules/.
import * as THREE from 'three';
import { spbOnRoad } from '../../world/spb.js';
import * as PROFILE from '../../ui/profile.js';
import { playEvent } from '../../play/race.js';
import { pickStashes, STASH_N, foundSet, nearestHidden, hintCircle, STASH_ALL } from '../../play/stash.js';
import { shortStreet } from '../../play/orders.js';
import { PBR } from '../boot/pre.js';
import { Snd } from '../audio/snd.js';
import { hap } from '../state.js';
import { RW, geoMerge, rwInBuilding } from '../world/rw.js';
import { rwBaseY, rwInWater } from '../world/rwgraph.js';
import { carRepair } from '../vehicles/cardamage.js';
import { RA } from '../core/racectl.js';
import { raceStreetAt } from '../play/citycops.js';
import { coopEv } from '../net/coop.js';
import { hyp } from '../../core/fmath.js'; // 14: быстрый корень вместо Math.hypot

/* этап 7.4: заначки Гегича (play/stash.js) - 24 места в тупиках дворовых проездов и в садах, подальше от больших улиц; места считаются из
   карты одним способом (зерно), найденные - PROF.stash (облако). Пакет с заначкой - один вызов на все (экземпляры, найденные - нулевой масштаб),
   рядом искрит. Подсказка раз в ~2 мин (без погони и гонки): Вася - «где-то у <улица>», на миникарте жёлтый круг 70 м, на рулетке метка. */
function stashCands() {
  var S = RW.spb, out = [], R0 = S.R - 70;
  S.minor.forEach(function (r) { var P = r.pts; if (P.length < 2) return; [P[0], P[P.length - 1]].forEach(function (p) { if (hyp(p[0], p[1]) < R0) out.push({ x: p[0], z: p[1], k: 'yard' }); }); });
  (S.paths || []).forEach(function (poly) { (poly[0] || []).forEach(function (p, i) { if (i % 3 === 0 && hyp(p[0], p[1]) < R0) out.push({ x: p[0], z: p[1], k: 'park' }); }); });
  return out;
}
function stashOk(x, z) { // не в воде и не в доме, до большой улицы дальше 16 м (во дворе или в саду)
  if (rwInWater(x, z) || rwInBuilding(x, z, 1)) return false;
  for (var k = 0; k < 10; k++) { var a = k / 10 * Math.PI * 2, qx = x + Math.cos(a) * 16, qz = z + Math.sin(a) * 16; if (spbOnRoad(RW, qx, qz) && !rwInWater(qx, qz)) return false; }
  return true;
}
export function stashList() {
  if (!RW.spb) return [];
  if (!RW.stash) { RW.stash = pickStashes(stashCands(), STASH_N, 7744, stashOk, 230); RW.stash.forEach(function (s) { s.y = rwBaseY(s.x, s.z); }); }
  return RW.stash;
}
function stashMesh(R, L) {
  if (R.stashM) return R.stashM;
  var g = geoMerge([{ geo: new THREE.BoxGeometry(0.62, 0.7, 0.42), y: 0.35 }, { geo: new THREE.TorusGeometry(0.15, 0.035, 6, 12, Math.PI), y: 0.7 }, { geo: new THREE.BoxGeometry(0.66, 0.08, 0.46), y: 0.5 }]); // пакет: тело, ручка, полоска
  var m = new THREE.MeshStandardMaterial({ color: '#ffd84a', emissive: '#ffb020', emissiveIntensity: PBR ? 0.9 : 0.6, roughness: 0.55 });
  var im = new THREE.InstancedMesh(g, m, Math.max(1, L.length)); im.frustumCulled = false; im.userData.dyn = true; im.name = 'stash'; R.scene.add(im);
  return (R.stashM = im);
}
function stashPlace(R, now) {
  var S = R.stz, M = R.stashM, Mx = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), Sc = new THREE.Vector3(), E = new THREE.Euler();
  S.list.forEach(function (s, i) {
    if (S.found.has(s.id)) Sc.set(0, 0, 0); else Sc.set(1.25, 1.25, 1.25);
    E.set(0, now * 1.3 + i, 0); Q.setFromEuler(E); P.set(s.x, s.y + 0.15 + Math.sin(now * 2 + i) * 0.08, s.z); Mx.compose(P, Q, Sc); M.setMatrixAt(i, Mx);
  });
  M.instanceMatrix.needsUpdate = true;
}
export function stashStart(R) {
  var L = stashList(); if (!L.length) { R.stz = null; return; }
  var F = foundSet(PROFILE.PROF.stash);
  R.stz = { list: L, found: F, total0: F.size, n: 0, money: 0, hintT: 50, hint: null, sparkT: 0, placeT: 0 }; R.stRes = { n: 0, money: 0, total: F.size };
  stashMesh(R, L).visible = true; stashPlace(R, 0);
}
export function stashStop(R) { if (R.stashM) R.stashM.visible = false; R.stz = null; }
export function stashTick(R, dt) {
  var S = R.stz, me = R.me; if (!S || R.ended) return;
  var now = R.t;
  if ((S.placeT -= dt) <= 0) { S.placeT = 1 / 20; stashPlace(R, now); } // покачивание - 20 раз в секунду хватает
  // нашёл: подъехал или подошёл ближе 4 м
  for (var i = 0; i < S.list.length; i++) {
    var s = S.list[i]; if (S.found.has(s.id)) continue;
    var d = hyp(me.x - s.x, me.z - s.z);
    if (d < 50 && (S.sparkT -= dt / S.list.length) <= 0) { S.sparkT = 0.5; R.fx.emit('spark', s.x, s.y + 1.1, s.z, '#ffe14a', 3, 1.4, 0.7, 1.5); }
    if (d < 4 && Math.abs(me.y - s.y) < 2.5 && !R.frozen) { stashGot(R, S, s); break; }
  }
  // подсказка
  if (S.hint && (S.hint.t -= dt) <= 0 || (S.hint && S.found.has(S.hint.id))) S.hint = null;
  if (!S.hint && (S.hintT -= dt) <= 0) {
    S.hintT = 100 + Math.random() * 40;
    var calm = !R.city || R.city.W.state === 'calm', busy = R.sr && R.sr.ph !== 'idle';
    if (calm && !busy && !R.onb && S.found.size < S.list.length) {
      var h = nearestHidden(S.list, S.found, me.x, me.z, 140);
      if (h) { S.hint = hintCircle(h, Math.random, 70); S.hint.t = 75; var st = raceStreetAt(S.hint.x, S.hint.z); R.toast('Вася: заначка ' + (st ? 'у «' + shortStreet(st) + '»' : 'где-то рядом'), '#ffe14a'); R.toast('где-то в жёлтом круге на миникарте', '#fff1b0'); RA.ping && RA.ping(); }
    }
  }
}
function stashGot(R, S, s) {
  var it = s.it, me = R.me;
  S.found.add(s.id); var total = PROFILE.stashFound(s.id); S.n++; S.money += it.pay; R.earn = (R.earn || 0) + it.pay; coopEv(R, 'stash', it.pay);
  R.stRes = { n: S.n, money: S.money, total: total };
  if (it.fx === 'fix') { me.hp = Math.min(100, me.hp + 40); if (!me.foot && me.hp > 70) carRepair(me); }
  else if (it.fx === 'hp') me.hp = Math.min(100, me.hp + (me.foot ? 60 : 25));
  else if (it.fx === 'nitro') me.nitro = 1;
  else if (it.fx === 'ammo' && R.gun) R.gun.res = Math.min(144, (R.gun.res || 0) + 48);
  R.toast('ЗАНАЧКА ' + total + '/' + S.list.length, '#ffe14a', 'b'); R.toast(it.t + ' · +' + PROFILE.rub(it.pay) + ({ fix: ' · ремонт', hp: ' · подкрепился', nitro: ' · нитро', ammo: ' · патроны' }[it.fx] || ''), '#fff1b0');
  Snd.coin(); hap('medium'); R.fx.emit('spark', s.x, s.y + 1, s.z, '#ffe14a', 30, 5, 0.9, 4); playEvent(R, 'stash');
  if (S.hint && S.hint.id === s.id) S.hint = null;
  if (total >= S.list.length && !PROFILE.PROF.stashAll) { PROFILE.PROF.stashAll = 1; PROFILE.save(); R.earn += STASH_ALL; S.money += STASH_ALL; R.stRes.money = S.money; R.toast('ПАКЕТ ПАКЕТОВ! ВСЕ ЗАНАЧКИ · +' + PROFILE.rub(STASH_ALL), '#ffd23f', 'b'); }
  stashPlace(R, R.t);
}
