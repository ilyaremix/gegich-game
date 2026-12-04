// «Город вместе»: машины и полиция друзей, события, отсидка
// Этап 13: перенесено из game.js без изменений логики (tools/modules/split.mjs). Описание системы - docs/modules/.
import * as THREE from 'three';
import * as QL from '../../core/quality.js';
import { spbOnRoad } from '../../world/spb.js';
import * as PROFILE from '../../ui/profile.js';
import { playHit, playEvent } from '../../play/race.js';
import { starsTxt, cityBust, cityNet } from '../../play/city.js';
import { pickStashes, STASH_N, foundSet, nearestHidden, hintCircle, STASH_ALL } from '../../play/stash.js';
import { shortStreet } from '../../play/orders.js';
import { SR, srNextIn, lossOf, RACERS, pickRacer, pickFinish, pathTo as srPath, remain as srRemain, lead as srLead, band as srBand } from '../../play/street.js';
import { unitState, policeDrive } from '../../play/police.js';
import { SHOP_BY, lookUnpack, modelKey, modelOpts } from '../../play/garage.js';
import { RA, RACE, VSPEC, carDispose, garModel, heroLook, raceFreeModel } from '../../legacy/game.js';
import { PBR } from '../boot/pre.js';
import { Snd } from '../audio/snd.js';
import { hap } from '../state.js';
import { netSend, netStatePeers, netStateRoute } from './transport.js';
import { RW, geoMerge, rwInBuilding, rwLOS } from '../world/rw.js';
import { rwBaseY, rwClear, rwGroundH, rwInWater } from '../world/rwgraph.js';
import { CAR_R } from '../vehicles/vcmodel.js';
import { buildCopCar, makeCarModel } from '../vehicles/carmodel.js';
import { carPrep, carRepair } from '../vehicles/cardamage.js';
import { raceStreetAt } from '../play/citycops.js';
import { bqBusy, questBeam } from '../oldmodes/babushka.js';


/* =====================================================================
   Этап 7.20: «Город вместе» - «Свободный город» онлайн (комната версии 6+, хост выбирает режим в лобби).
   Все - курьеры, каждый на своей машине из гаража (прокачка и роль машины работают), у каждого свои заказы, свой розыск
   и своя полиция, свои уличные гонщики, бабушки и заначки: город считает телефон каждого (общие - зерно, погода, время
   и мосты). Машины друзей - по сети, как в погоне ('rs', вид lk + машина ci, раз в 2 с; cp - звёзды, погоня, выручка,
   заказы). Полиция друга видна у себя - «призраки» ('rcg' 4 раза в секунду, до 5 машин; рисуем ближайшие 1-3 из своего
   пула моделей, толкают только меня). Задержали или разнесли в погоне - отсидка 5 с, штраф 30% выручки, розыск снят,
   смена идёт дальше. Смену сдаёт каждый сам (пауза - СДАТЬ СМЕНУ), друзья видят «сдал смену», новую смену хост
   запускает, когда сдали все. События (погоня, 3+ звезды, ушёл, задержали, гонщик, заначка, корюшка) - лентой у друзей ('rcev').
   ===================================================================== */
var COOP = { phMax: { low: 1, medium: 2, high: 2, ultra: 3 }, cgEvery: 0.25, jailT: 5 };
export function coopCap() { var c = { low: 3, medium: 4, high: 5, ultra: 6 }[QL.Q.id] || 4; return RACE.coop ? Math.max(2, c - 1) : c; } // в «Городе вместе» своих машин полиции на одну меньше: рядом машины друзей и их полиция
export function coopReset(R) {
  (R.palMs || []).forEach(function (M) { glowForget(R, M); carDispose(M); }); R.palMs = [];
  (R.phan || []).forEach(function (ph) { ph.M.root.visible = false; ph.M.phUsed = false; }); R.phan = []; R.phSrc = {};
  R.cgT = 0; R.cgN = 0; R.jail = 0; R.cpT = -9; R.cpS = ''; R.offRes = {}; R.cityBanked = false;
}
function glowForget(R, M) { if (R.glowB) R.glowB.list = R.glowB.list.filter(function (sp) { for (var o = sp; o; o = o.parent) if (o === M.root) return false; return true; }); }
/* место на старте: друг за другом позади точки старта (номер - место в составе, у всех одинаковый) */
export function coopSpawn(i) {
  var s = RW.spawnG, a = s[2], bx = Math.sin(a), bz = Math.cos(a), rx = Math.cos(a), rz = -Math.sin(a), b = 6.5 * i, sd = i % 2 ? 1.3 : 0;
  return [s[0] + bx * b + rx * sd, s[1] + bz * b + rz * sd, a];
}
/* модель машины друга: его машина из гаража в его виде (строится заново, только если вид или машина поменялись) */
export function coopPalModel(R, car, id, lkS) {
  id = SHOP_BY[id] ? id : 'zhiga';
  var u = lookUnpack(lkS), cos = { p: u.p, r: u.r, s: u.s, k: u.k }, key = modelKey(id, cos, u.o), old = car.M0;
  car.lk = u; car.lkS = lkS; car.carId = id; car.spec0 = VSPEC[id] || VSPEC.zhiga;
  if (old && old.key === key) return old;
  var M = garModel(id, cos, u.o); M.key = key; carPrep(M); M.root.visible = false; R.scene.add(M.root);
  if (R.glowB) { R.glowB.scan([M.root]); M.glowScanned = true; }
  R.palMs.push(M); car.M0 = M;
  if (old) { R.palMs.splice(R.palMs.indexOf(old), 1); if (old.tag) { old.root.remove(old.tag); old.tag.material.map.dispose(); old.tag.material.dispose(); old.tag = null; } glowForget(R, old); carDispose(old); }
  return M;
}
export function coopLook(R, o, lk, ci) {
  var id = SHOP_BY[ci] ? ci : 'zhiga'; if (o.lkS === lk && o.carId === id && o.M0) return;
  var was = o.M, own = !o.vm || o.vm === 'own';
  try { coopPalModel(R, o, id, lk); } catch (e) { if (window.console) console.error(e); return; }
  if (own) { o.M = o.M0; R.resetModel(o.M); R.nameTag(o); if (was && was !== o.M && was.root) was.root.visible = false; }
  var P = R.person && R.person[o.id]; if (P && P.hero) heroLook(P.hero, o.lk.o);
}
export function coopPalDrop(R, c) {
  if (c.M && c.M !== c.M0 && c.M.civ !== undefined) raceFreeModel(c.M);
  var M = c.M0; if (M) { var i = R.palMs.indexOf(M); if (i >= 0) R.palMs.splice(i, 1); glowForget(R, M); carDispose(M); c.M0 = null; }
  var P = R.person && R.person[c.id]; if (P) P.root.visible = false;
}
/* событие - друзьям лентой */
export function coopEv(R, e, v) { if (!R || !R.coop || !R.active) return; var m = { t: 'rcev', e: e }; if (v !== undefined) m.v = Math.round(v); netSend(m); }
var COOP_EV = { dead: ['ПОТРАЧЕНО', '#ff5a5f'], bust: ['ЗАДЕРЖАЛИ', '#ff8c42'], evade: ['УШЁЛ ОТ ПОГОНИ', '#9be564'], star: ['РОЗЫСК', '#ff5a5f'], chase: ['ЗА НИМ ПОГОНЯ', '#ff5a5f'], sr: ['ВЫИГРАЛ УЛИЧНУЮ ГОНКУ', '#d8ff3a'], stash: ['НАШЁЛ ЗАНАЧКУ', '#ffe14a'], bq: ['ДОВЁЗ КОРЮШКУ', '#4fd2ff'] };
export function coopNet(R, m, o) {
  if (m.t === 'rcg') { if (o && Array.isArray(m.u)) R.phSrc[o.id] = { at: performance.now(), u: m.u.slice(0, 6).filter(function (q) { return Array.isArray(q) && q.length >= 8 && typeof q[0] === 'string' && q.slice(2, 7).every(function (v) { return typeof v === 'number' && isFinite(v); }); }) }; return; }
  if (m.t !== 'rcev' || !o || typeof m.e !== 'string') return;
  var nick = String(o.nick || 'ДРУГ').toUpperCase();
  if (m.e === 'off') { // сдал смену: машину убираем, в итог - его выручка
    R.offRes[o.id] = { nick: o.nick, pk: o.cpk || 0, earn: typeof m.v === 'number' ? m.v : (o.earn || 0) };
    o.off = true; R.toast(nick + ' СДАЛ СМЕНУ' + (m.v ? ' · ' + PROFILE.rub(m.v) : ''), '#12A150'); R.dropPlayer(o.id); return;
  }
  var E = COOP_EV[m.e]; if (!E) return;
  if (m.e === 'star' && !(m.v >= 3)) return;
  R.toast(nick + ': ' + E[0] + (m.e === 'star' ? ' ' + starsTxt(Math.min(5, m.v | 0)).replace(/☆/g, '') : (m.v > 0 && m.e !== 'chase' ? (m.e === 'bust' ? ' · штраф ' : ' · +') + PROFILE.rub(m.v) : '')), E[1]);
}
/* полиция друга - «призраки»: ближайшие к моей машине, из своего маленького пула моделей */
function coopPhanModel(R, type) {
  var P = R.phM || (R.phM = []), i;
  for (i = 0; i < P.length; i++) if (!P[i].phUsed && P[i].copType === type) return P[i];
  if (P.length >= 4) { for (i = 0; i < P.length; i++) if (!P[i].phUsed && type !== 'omon' && P[i].copType !== 'omon') return P[i]; return null; }
  var M = buildCopCar(10 + P.length, type); M.root.visible = false; R.scene.add(M.root); if (R.glowB) R.glowB.scan([M.root]); P.push(M);
  return M;
}
export function coopPhanDrop(R, fid) { delete R.phSrc[fid]; }
export function coopSendPhan(R, dt) {
  R.cgT += dt; if (R.cgT < COOP.cgEvery) return; R.cgT = 0;
  var C = R.city, u = [], r1 = function (v) { return Math.round(v * 10) / 10; }, r2 = function (v) { return Math.round(v * 100) / 100; };
  if (C && !R.ended) C.units.forEach(function (c) { if (c.gone || c.sunk || u.length >= 5) return; var ty = c.M && c.M.copType; u.push([c.id, ty === 'omon' ? 'o' : (ty === 'uaz' ? 'u' : 'v'), r1(c.x), r1(c.z), r2(c.a), r1(c.vx), r1(c.vz), (c.calm ? 1 : 0) | (c.wreck > 0 ? 2 : 0)]); });
  if (!u.length && !R.cgN) return; R.cgN = u.length;
  netSend({ t: 'rcg', u: u }, netStateRoute(netStatePeers()));
}
function sirenVis(C, tt, off) {
  var phase = Math.floor(tt * 7) % 4, redOn = phase === 0, bluOn = phase === 2;
  if (Math.floor(tt * 7) % 8 >= 4) { redOn = phase % 2 === 0; bluOn = !redOn; }
  if (off) redOn = bluOn = false;
  C.lr.material.opacity = redOn ? 1 : 0.08; C.lb.material.opacity = bluOn ? 1 : 0.08; C.redM.emissiveIntensity = redOn ? 3 : 0.3; C.bluM.emissiveIntensity = bluOn ? 3 : 0.3;
  C.pr.material.opacity = redOn ? 0.4 : 0; C.pb.material.opacity = bluOn ? 0.4 : 0;
  return redOn || bluOn;
}
export function coopPhanTick(R, dt) {
  var now = performance.now(), me = R.me, cand = [];
  for (var fid in R.phSrc) {
    var S = R.phSrc[fid]; if (now - S.at > 1500 || !R.byId[fid]) { delete R.phSrc[fid]; continue; }
    var age = Math.min(0.6, (now - S.at) / 1000);
    for (var i = 0; i < S.u.length; i++) { var q = S.u[i], x = q[2] + q[5] * age, z = q[3] + q[6] * age, d = Math.hypot(x - me.x, z - me.z); if (d < 200) cand.push({ key: fid + ':' + q[0], t: q[1] === 'o' ? 'omon' : (q[1] === 'u' ? 'uaz' : 'vesta'), x: x, z: z, a: q[4], vx: q[5], vz: q[6], fl: q[7] | 0, d: d }); }
  }
  cand.sort(function (a, b) { return a.d - b.d; });
  var own = R.city ? R.city.units.length : 0, cap = Math.min(COOP.phMax[QL.Q.id] || 2, Math.max(1, coopCap() + 1 - own));
  if (R.ended || R.dbgNoPal) cap = 0; if (cand.length > cap) cand.length = cap;
  var keep = {}; cand.forEach(function (c) { keep[c.key] = c; });
  R.phan = R.phan.filter(function (ph) { if (keep[ph.key]) return true; ph.M.root.visible = false; ph.M.phUsed = false; return false; });
  var k = Math.min(1, dt * 7);
  cand.forEach(function (c) {
    var ph = null; for (var j = 0; j < R.phan.length; j++) if (R.phan[j].key === c.key) ph = R.phan[j];
    if (!ph) { var M = coopPhanModel(R, c.t); if (!M) return; M.phUsed = true; R.resetModel(M); ph = { key: c.key, M: M, x: c.x, z: c.z, a: c.a, y: rwGroundH(c.x, c.z, 4), vx: c.vx, vz: c.vz, wr: 0, fl: c.fl }; R.phan.push(ph); }
    if (Math.hypot(c.x - ph.x, c.z - ph.z) > 25) { ph.x = c.x; ph.z = c.z; ph.a = c.a; }
    ph.x += (c.x - ph.x) * k; ph.z += (c.z - ph.z) * k; var da = c.a - ph.a; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2; ph.a += da * k;
    ph.vx = c.vx; ph.vz = c.vz; ph.fl = c.fl; ph.y = rwGroundH(ph.x, ph.z, ph.y + 1);
  });
  R.phan.forEach(function (ph, n) {
    var M = ph.M, vF = ph.vx * -Math.sin(ph.a) + ph.vz * -Math.cos(ph.a);
    M.root.visible = true; M.root.position.set(ph.x, ph.y, ph.z); M.root.rotation.y = ph.a; M.body.rotation.set(0, 0, 0); M.body.position.y = 0; carFarShadow(M, Math.hypot(ph.x - R.cam.position.x, ph.z - R.cam.position.z) > 60);
    ph.wr += vF * dt / (M.v3 ? M.wheels[0].userData.r : 0.36);
    if (M.v3) { for (var wi = 0; wi < M.wheels.length; wi++) { var w = M.wheels[wi], u = w.userData; w.position.y = u.y0; w.rotation.y = u.side < 0 ? Math.PI : 0; w.rotation.x = u.side < 0 ? ph.wr : -ph.wr; w.rotation.z = 0; w.updateMatrix(); u.im.setMatrixAt(u.k, w.matrix); } for (wi = 0; wi < M.wim.length; wi++) M.wim[wi].instanceMatrix.needsUpdate = true; }
    if (M.shadow) { M.shadow.visible = true; M.shadow.position.y = 0.04; }
    if (M.lr) sirenVis(M, R.t + n * 0.41 + 0.2, (ph.fl & 3) !== 0);
    if (ph.fl & 2 && Math.random() < 0.4) R.fx.emit('dark', ph.x, ph.y + 2, ph.z, '#3a3431', 1, 0.6, 3, 1.8, 0, 0, { size: 1.5, spread: 1 });
  });
}
/* призраки толкают только мою машину (их ведёт телефон друга) */
export function coopPhanContact(R) {
  var a = R.me; if (a.foot || a.wreck > 0 || !R.phan.length) return;
  R.phan.forEach(function (b) {
    var dx = a.x - b.x, dz = a.z - b.z, d = Math.hypot(dx, dz), rr = CAR_R * 2;
    if (d >= rr || d < 1e-4 || Math.abs(a.y - b.y) > 1.4) return;
    var nx = dx / d, nz = dz / d, rv = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz; a.x += nx * (rr - d); a.z += nz * (rr - d);
    if (rv < 0) { a.vx -= nx * rv * 1.3; a.vz -= nz * rv * 1.3; R.crashFx(a, -rv, a.x - nx * CAR_R, a.z - nz * CAR_R, 'car'); if (-rv > 6) R.damage(a, (-rv - 6) * 1.1, 'ram'); }
  });
}
/* моё состояние для друзей: звёзды, погоня/поиск, выручка, заказы - раз в секунду или при перемене */
export function coopCp(R, p) {
  var C = R.city, W = C && C.W, st = W ? (W.state === 'pursuit' ? 1 : (W.state === 'search' ? 2 : 0)) : 0, cp = [W ? W.stars : 0, st, Math.round((R.earn || 0) / 10) * 10, R.pk | 0, R.jail > 0 ? 1 : 0], key = cp.join(',');
  if (key !== R.cpS || R.t - R.cpT > 2) { R.cpS = key; R.cpT = R.t; p.cp = cp; }
}
export function coopCpIn(R, o, cp) {
  if (!Array.isArray(cp) || cp.length < 4) return;
  var st = Math.min(5, Math.max(0, cp[0] | 0)), cs = cp[1] | 0; o.earn = +cp[2] || 0; o.cpk = cp[3] | 0; o.jail = !!cp[4];
  if (st !== o.stars || cs !== o.cst) { o.stars = st; o.cst = cs; if (o.M && (o.tagS !== st || o.tagC !== cs)) { o.tagC = cs; R.nameTag(o); } }
}
/* задержали (или разнесли на глазах у полиции): отсидка, потом штраф, розыск снят, машина у точки старта */
export function coopBust(R, why) {
  if (R.jail > 0) return;
  R.jail = COOP.jailT; R.jailWhy = why;
  R.toast(why === 'wreck' ? 'РАЗНЕСЛИ НА ГЛАЗАХ У ПОЛИЦИИ' : 'ЗАДЕРЖАН', '#D9261C', 'b');
  R.toast('отсидка ' + COOP.jailT + ' с и штраф 30% выручки - потом снова в город', '#ff8c42');
  Snd.die(); hap('heavy'); playHit(R, 0, true); /* цепочка стиля срывается */
}
export function coopFree(R) {
  var me = R.me, fine = cityBust(R), idx = 0; R.jail = 0;
  if (R.sbx) { R.toast('ОТПУСТИЛИ' + (fine ? ' · ШТРАФ ' + PROFILE.rub(fine) : ''), '#2453FF', 'b'); (R.foes || []).forEach(function (f) { if (f.T.law) { f.hostile = false; f.angry = null; f.tgtId = undefined; } }); if (!me.foot) { R.parked.push({ M: me.M, spec: me.spec, key: me.vm, hp: me.hp, x: me.x, z: me.z, a: me.a, own: me.vm === 'own' }); me.foot = true; me.M = null; me.hp = me.hpFoot || 100; document.body.classList.add('onfoot'); var ex = me.x - Math.cos(me.a) * 2.2, ez = me.z + Math.sin(me.a) * 2.2; if (!rwInBuilding(ex, ez, 0.5) && !rwInWater(ex, ez)) { me.x = ex; me.z = ez; } } me.vx = me.vz = 0; me.y = rwGroundH(me.x, me.z, 2); coopEv(R, 'bust', fine); return; } // этап 8: песочница - отпустили там же, пешком
  (R.netRoster || []).forEach(function (x, i) { if (x.id === me.id) idx = i; });
  if (me.foot) {
    var own = (R.parked || []).filter(function (P) { return P.own; })[0];
    if (own) { R.parked.splice(R.parked.indexOf(own), 1); me.M = own.M; me.spec = own.spec; me.vm = 'own'; }
    else { me.M = me.M0; me.spec = null; me.vm = 'own'; }
    me.M.root.visible = true; me.foot = false; me.hpFoot = 100; me.pv = null; document.body.classList.remove('onfoot');
  }
  var sp = coopSpawn(idx); me.x = sp[0]; me.z = sp[1]; me.a = sp[2]; R.respawn(me);
  me.hp = 100; me.wreck = 0; me.flat = 0; me.spin = 0; me.armor = 2; carRepair(me); me.y = rwGroundH(me.x, me.z, 2);
  R.camPos = null; R.camA = me.a; R.rig.reset(); R.cine.reset();
  R.toast('ОТПУСТИЛИ' + (fine ? ' · ШТРАФ ' + PROFILE.rub(fine) : ''), '#2453FF', 'b'); R.toast('машину вернули со штрафстоянки', '#7bdff2');
  coopEv(R, 'bust', fine);
}
/* моя полиция толкается о машины друзей (их машины ведут их телефоны - двигаем только своих) */
export function coopUnitContact(R) {
  var C = R.city; if (!C || !C.units.length) return;
  R.list.forEach(function (b) {
    if (!b.remote || b.foot || b.off) return;
    C.units.forEach(function (a) {
      if (a.wreck > 0) return;
      var dx = a.x - b.x, dz = a.z - b.z, d = Math.hypot(dx, dz), rr = CAR_R * 2;
      if (d >= rr || d < 1e-4 || Math.abs(a.y - b.y) > 1.4) return;
      var nx = dx / d, nz = dz / d, rv = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz; a.x += nx * (rr - d); a.z += nz * (rr - d);
      if (rv < 0) { a.vx -= nx * rv * 1.3; a.vz -= nz * rv * 1.3; if (-rv > 6) R.damage(a, (-rv - 6) * 1.1, 'ram'); }
    });
  });
}
/* тень от машины - только вблизи (каждая машина с тенью - ещё 4-5 вызовов в проходе теней) */
export function carFarShadow(M, far) {
  if (M.farS === far) return; M.farS = far;
  M.root.traverse(function (o) { if (!o.isMesh) return; if (o.userData.cs0 === undefined) o.userData.cs0 = o.castShadow; o.castShadow = far ? false : o.userData.cs0; });
}
export function coopAllOff() { return !RACE.list.some(function (c) { return c.remote && !c.off; }); }
/* этап 7.2: уличные гонщики «Свободного города» (play/street.js). Пока погони нет, раз в 1,5-2,5 мин где-то впереди за домами встаёт
   гонщик и зовёт гоняться (лента и штамп, над машиной - кислотный столб света). Подъехал и притормозил рядом - 3-2-1 (обе машины держим на месте),
   финиш в 600-950 м по улицам: маяк, рулетка и миникарта ведут туда, карточка - «уличная гонка» (кто впереди). Кто первым доехал,
   тот и выиграл; гонщик разбился - победа твоя; ставка - в выручку смены. Водитель гонщика - полицейский (policeDrive, «погоня» к точке
   финиша по полю расстояний), скорость урезана (spK) - обогнать можно. Таран гонщика - не задержание (carContact). */
export function srOn(R) { return !!(R.sr && (R.sr.ph === 'count' || R.sr.ph === 'race') && R.sr.finSp); } // идёт гонка: маяк, рулетка и миникарта - на финиш
export function streetStart(R) { R.sr = { ph: 'idle', next: SR.first, prev: null, n: 0, won: 0, money: 0, t: 0 }; R.srRes = R.sr; }
export function streetStop(R) { var S = R.sr; if (S && S.car) srCarDrop(R, S.car); R.sr = null; }
function srModel(R, rc) {
  var key = rc.car + '|' + rc.id, M = (R.srM || (R.srM = {}))[key];
  if (!M) {
    M = makeCarModel(rc.car, Object.assign({}, modelOpts(rc.car, rc.cos, ''), { driver: 'civ', police: false })); carPrep(M); R.scene.add(M.root); R.srM[key] = M;
    if (R.glowB) R.glowB.scan([M.root]); // огни - в общий вызов ореолов (иначе +5 вызовов на машину)
  }
  R.resetModel(M); M.root.visible = true;
  if (!R.srBeam) R.srBeam = questBeam(R, '#8cff3a'); // столб света над гонщиком, пока зовёт (как маяк заказа, только кислотный)
  return M;
}
function srCarAdd(R, rc, x, z, a) {
  var M = srModel(R, rc), car = R.mkCar('racer', x, z, a);
  var sp0 = VSPEC[rc.car] || VSPEC.zhiga; car.M = M; car.M0 = M; car.spec0 = Object.assign({}, sp0, { arm: sp0.arm * SR.armK }); car.bot = true; /* водитель-бот бьётся чаще человека - машина крепче */ car.local = false; car.remote = false; car.racer = true; car.nick = rc.n;
  car.spK = rc.spK; car.srVK = rc.vK; car.id = 'sr-' + rc.id; car.heard = performance.now(); car.y = rwGroundH(x, z, 4); car.vm = 'own'; car.srU = unitState(); car.airX = car.airZ = undefined;
  R.list.push(car); return car;
}
function srCarDrop(R, car) { var i = R.list.indexOf(car); if (i >= 0) R.list.splice(i, 1); if (car.M) car.M.root.visible = false; if (R.srBeam) R.srBeam.visible = false; car.gone = true; }
function srSpot(R, N) { // за домами впереди по ходу, на главной сети, не в воде и не на мосту
  var me = R.me, hx = me.vx || -Math.sin(me.a), hz = me.vz || -Math.cos(me.a), hl = Math.hypot(hx, hz) || 1, L = N.within(me.x, me.z, SR.spawn[1], []), best = -1, bs = -9;
  for (var i = 0; i < L.length; i++) {
    var v = L[i]; if (N.bad[v] || !N.okMain(v) || N.deg[v] < 2) continue;
    var dx = N.x[v] - me.x, dz = N.z[v] - me.z, d = Math.hypot(dx, dz); if (d < SR.spawn[0]) continue;
    var sc = (dx * hx + dz * hz) / (hl * d) + Math.random() * 0.6;
    if (sc > bs && !rwInWater(N.x[v], N.z[v]) && !rwLOS(N.x[v], 2, N.z[v], me.x, me.y + 1, me.z)) { bs = sc; best = v; }
  }
  return best;
}
function srEnd(R, S, txt, col, res) { // res: 1 - выиграл, -1 - проиграл, 0 - не состоялась
  S.ph = 'done'; S.doneT = 3; S.next = srNextIn(Math.random);
  if (res > 0) { R.earn = (R.earn || 0) + S.rc.stake; S.won++; S.money += S.rc.stake; Snd.coin(); hap('heavy'); coopEv(R, 'sr', S.rc.stake); }
  if (res < 0) { var loss = lossOf(S.rc.stake, R.earn); R.earn = (R.earn || 0) - loss; S.money -= loss; if (loss) txt += ' · -' + PROFILE.rub(loss); }
  R.toast(txt, col, 'b');
}
function srGrid(R, S, c) { // гонщик встаёт рядом с Жигой (слева или справа, где есть место), обе - носом в одну сторону
  var me = R.me, rx = Math.cos(me.a), rz = -Math.sin(me.a), side = (c.x - me.x) * rx + (c.z - me.z) * rz >= 0 ? 1 : -1;
  for (var k = 0; k < 2; k++) {
    var sd = k ? -side : side, x = me.x + rx * 3.4 * sd, z = me.z + rz * 3.4 * sd, y = rwGroundH(x, z, me.y + 1);
    if (rwInWater(x, z) || rwInBuilding(x, z, y + 0.5) || !rwClear(me.x, me.z, x, z) || Math.abs(y - me.y) > 0.6) continue;
    c.x = x; c.z = z; c.y = y; c.a = me.a; c.vx = c.vz = 0; c.w = 0; c.srU = unitState(); return true;
  }
  return false;
}
function srSay(R, S, line) { R.toast(S.rc.n + ': «' + line + '»', '#e8ffb0'); }
export function streetTick(R, dt) {
  var S = R.sr, me = R.me; if (!S || R.ended || !R.city) return;
  var rdt = R.rdt || dt, calm = R.city.W.state === 'calm';
  if (S.ph === 'idle') {
    if (R.frozen || me.foot || !calm || R.onb || R.mode !== 'city' || bqBusy(R)) return; // этап 7.5: пока бабушка зовёт или корюшка в багажнике - без гонок
    if ((S.next -= dt) > 0) return;
    var N = cityNet(), v = srSpot(R, N); if (v < 0) { S.next = 8; return; }
    var rc = (R.srForce && RACERS.filter(function (q) { return q.id === R.srForce; })[0]) || pickRacer(Math.random, S.prev, S.n), dir = N.dirAt(v, me.x - N.x[v], me.z - N.z[v]) || [0, -1];
    S.rc = rc; S.prev = rc.id; S.v = v; S.car = srCarAdd(R, rc, N.x[v], N.z[v], Math.atan2(-dir[0], -dir[1])); S.ph = 'offer'; S.t = 0; S.carName = (VSPEC[rc.car] || {}).name || '';
    S.lead = 0; S.myRem = S.hisRem = Infinity; S.said = 0; if (R.srBeam) { R.srBeam.visible = true; R.srBeam.position.set(S.car.x, S.car.y + 17, S.car.z); }
    R.toast('ГОНКА? ' + rc.n.toUpperCase(), '#d8ff3a', 'b'); R.toast(rc.n + ' (' + S.carName.toLowerCase() + '): «' + rc.line + '»', '#e8ffb0');
    R.toast('ставка ' + PROFILE.rub(rc.stake) + ', проиграешь - отдашь ' + PROFILE.rub(Math.round(rc.stake * SR.lossK)), '#e8ffb0'); R.toast('подъедь к нему и притормози', '#e8ffb0'); RA.ping && RA.ping();
    return;
  }
  var c = S.car; if (!c || c.gone) { S.ph = 'idle'; S.next = srNextIn(Math.random); S.car = null; return; }
  S.t += rdt;
  if (S.ph === 'count' || S.ph === 'race') { if (R.ord) R.ord.t0 += rdt; (R.extra || []).forEach(function (e) { if (e.ord) e.ord.t0 += rdt; }); } // заказ подождёт
  if (R.srBeam) { R.srBeam.visible = S.ph === 'offer'; R.srBeam.position.set(c.x, c.y + 17, c.z); }
  if (S.ph === 'offer') {
    c.vx = c.vz = 0;
    var d = Math.hypot(me.x - c.x, me.z - c.z);
    if (!calm || S.t > SR.offerT || c.wreck > 0 || c.sunk) {
      srCarDrop(R, c); S.car = null; S.ph = 'idle'; S.next = srNextIn(Math.random);
      R.toast(!calm ? S.rc.n + ': с хвостом не гоняюсь' : S.rc.n + ' не дождался и уехал', '#aab0bc'); return;
    }
    if (d < SR.acceptR && Math.hypot(me.vx, me.vz) < SR.acceptV && !me.foot && !me.air) {
      var N2 = cityNet(), F = new Float32Array(N2.N), v0 = N2.nearest(c.x, c.z, N2.okMain, 120); if (v0 < 0) { srEnd(R, S, 'ГОНКИ НЕ БУДЕТ', '#aab0bc', 0); return; }
      N2.field(v0, F, SR.maxD + 80);
      var fv = pickFinish(N2, F, Math.random, SR.minD, SR.maxD, c.x, c.z); if (fv < 0) fv = pickFinish(N2, F, Math.random, 400, SR.maxD + 60);
      if (fv < 0) { srEnd(R, S, 'НЕКУДА ГНАТЬ - ' + S.rc.n.toUpperCase() + ' УЕХАЛ', '#aab0bc', 0); return; }
      S.fin = [N2.x[fv], N2.z[fv]]; S.finSp = [S.fin[0], S.fin[1], rwBaseY(S.fin[0], S.fin[1])]; S.Ff = N2.field(fv, new Float32Array(N2.N), 3000); S.len = Math.max(1, F[fv]);
      srGrid(R, S, c); // на старт - рядом, носом туда же, куда Жига
      S.ph = 'count'; S.t = 0; S.cnt = 3; S.sx = me.x; S.sz = me.z; S.n++; S.path = srPath(N2, S.Ff, me.x, me.z, S.path); S.myRem = S.len; S.lead = 0;
      R.toast('3', '#d8ff3a', 'b'); R.toast('финиш - по маяку, ' + Math.round(S.len / 10) * 10 + ' м', '#e8ffb0'); RA.ping && RA.ping();
    }
    return;
  }
  if (S.ph === 'count') {
    c.vx = c.vz = 0;
    if (me.foot || me.wreck > 0 || me.sunk) { srEnd(R, S, 'ГОНКА ОТМЕНЕНА', '#aab0bc', 0); srSay(R, S, 'так не гоняются'); return; }
    me.x = S.sx; me.z = S.sz; me.vx = me.vz = 0; // на старте держим: газуй сколько хочешь, тронешься на «ПОЕХАЛИ!»
    var k = 3 - Math.floor(S.t); if (k !== S.cnt) { S.cnt = k; if (k > 0) { R.toast(String(k), '#d8ff3a', 'b'); RA.ping && RA.ping(); } else { S.ph = 'race'; S.t = 0; S.upd = 0; R.toast('ПОЕХАЛИ!', '#12A150', 'b'); Snd.whoosh(); hap('light'); } }
    return;
  }
  if (S.ph === 'race') {
    var N3 = cityNet(), fx = S.fin[0], fz = S.fin[1]; S.upd -= rdt;
    if (S.upd <= 0) {
      S.upd = 0.4; S.myRem = srRemain(N3, S.Ff, me.x, me.z); S.hisRem = srRemain(N3, S.Ff, c.x, c.z);
      var ld = srLead(S.myRem, S.hisRem), was = S.lead, bd = srBand(ld); S.lead = ld; c.spK = S.rc.spK * bd[0]; c.srVK = S.rc.vK * bd[1];
      S.path = srPath(N3, S.Ff, me.x, me.z, S.path); // маршрут на миникарте
      if (S.t > 4 && was > 15 && ld < -15 && S.said < 3) { S.said++; srSay(R, S, S.rc.pass); } // обогнал Жигу
      else if (S.t > 4 && was < -15 && ld > 15 && S.said < 3) { S.said++; R.toast('ОБОШЁЛ ' + S.rc.n.toUpperCase(), '#d8ff3a'); playEvent(R, 'near'); }
      // застрял: пока Жига не видит (или застрял совсем) - переставить на пару вершин дальше по маршруту (иначе водитель-бот ждёт эвакуатор)
      var seen = Math.hypot(c.x - me.x, c.z - me.z) < 90 && rwLOS(c.x, 2, c.z, me.x, me.y + 1, me.z);
      if (c.srU.stuckN >= 3 && (!seen || c.srU.stuckN >= 6)) {
        var w = N3.nearest(c.x, c.z, N3.okMain, 80), w1 = w >= 0 ? N3.next(S.Ff, w, -1) : -1, w2 = w1 >= 0 ? N3.next(S.Ff, w1, w) : -1, w3 = w2 >= 0 ? N3.next(S.Ff, w2, w1) : -1;
        if (w2 >= 0 && !rwInWater(N3.x[w2], N3.z[w2])) {
          c.x = N3.x[w2]; c.z = N3.z[w2]; c.y = rwGroundH(c.x, c.z, 4); c.vx = c.vz = 0; c.w = 0; c.fly = 0; c.air = false;
          var tx = w3 >= 0 ? N3.x[w3] : fx, tz = w3 >= 0 ? N3.z[w3] : fz; c.a = Math.atan2(-(tx - c.x), -(tz - c.z)); c.srU = unitState();
        } else c.srU.stuckN = 0;
      }
    }
    if (Math.hypot(me.x - fx, me.z - fz) < SR.finR && !me.foot) { srEnd(R, S, 'ОБОГНАЛ ' + S.rc.n.toUpperCase() + ' · +' + PROFILE.rub(S.rc.stake), '#12A150', 1); srSay(R, S, S.rc.lose); return; }
    if (Math.hypot(c.x - fx, c.z - fz) < SR.finR) { srEnd(R, S, S.rc.n.toUpperCase() + ' ПЕРВЫЙ', '#D9261C', -1); srSay(R, S, S.rc.win); return; }
    if (c.sunk) { srEnd(R, S, S.rc.n.toUpperCase() + ' НЫРНУЛ · +' + PROFILE.rub(S.rc.stake), '#12A150', 1); return; }
    if (c.wreck > 0) { srEnd(R, S, S.rc.n.toUpperCase() + ' РАЗБИЛСЯ · +' + PROFILE.rub(S.rc.stake), '#12A150', 1); return; }
    if (S.t > SR.maxT) { srEnd(R, S, 'НИЧЬЯ', '#aab0bc', 0); srSay(R, S, 'долго, мне на смену'); return; }
    return;
  }
  if (S.ph === 'done') { if ((S.doneT -= rdt) <= 0) { srCarDrop(R, c); S.car = null; S.ph = 'idle'; } }
}
export function streetAI(R, car, dt) {
  var S = R.sr, stop = { gas: 0, brake: 1, steer: 0, hb: false, nitro: false };
  if (!S || S.car !== car || R.frozen || R.ended) return stop;
  if (S.ph === 'done') return { gas: 0.4, brake: 0, steer: 0, hb: false, nitro: false }; // проехал финиш - катится дальше
  if (S.ph !== 'race') return stop;
  var f = S.fin, dx = f[0] - car.x, dz = f[1] - car.z, d = Math.hypot(dx, dz) || 1;
  // цель «едет» от гонщика к финишу - водитель не тормозит у точки, а проходит её на скорости
  var ctx = { net: cityNet(), fChase: S.Ff, fIcpt: null, iD: 0, fZone: null, P: { x: f[0], z: f[1], vx: dx / d * 8, vz: dz / d * 8, a: 0 }, zone: { x: f[0], z: f[1], r: 10 }, t: R.t, dt: dt, clear: rwClear, vK: car.srVK || 1 };
  var inp = policeDrive(car, car.srU, 'chase', ctx);
  inp.nitro = d > 70 && Math.abs(inp.steer || 0) < 0.25 && Math.hypot(car.vx, car.vz) > 12 && S.t > 2;
  inp.ram = false;
  return inp;
}
/* этап 7.4: заначки Гегича (play/stash.js) - 24 места в тупиках дворовых проездов и в садах, подальше от больших улиц; места считаются из
   карты одним способом (зерно), найденные - PROF.stash (облако). Пакет с заначкой - один вызов на все (экземпляры, найденные - нулевой масштаб),
   рядом искрит. Подсказка раз в ~2 мин (без погони и гонки): Вася - «где-то у <улица>», на миникарте жёлтый круг 70 м, на рулетке метка. */
function stashCands() {
  var S = RW.spb, out = [], R0 = S.R - 70;
  S.minor.forEach(function (r) { var P = r.pts; if (P.length < 2) return; [P[0], P[P.length - 1]].forEach(function (p) { if (Math.hypot(p[0], p[1]) < R0) out.push({ x: p[0], z: p[1], k: 'yard' }); }); });
  (S.paths || []).forEach(function (poly) { (poly[0] || []).forEach(function (p, i) { if (i % 3 === 0 && Math.hypot(p[0], p[1]) < R0) out.push({ x: p[0], z: p[1], k: 'park' }); }); });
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
    var d = Math.hypot(me.x - s.x, me.z - s.z);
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
