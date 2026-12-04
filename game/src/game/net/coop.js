// «Город вместе»: машины и полиция друзей, события, отсидка
// Этап 13: перенесено из game.js без изменений логики (tools/modules/split.mjs). Описание системы - docs/modules/.
import * as QL from '../../core/quality.js';
import * as PROFILE from '../../ui/profile.js';
import { playHit } from '../../play/race.js';
import { starsTxt, cityBust } from '../../play/city.js';
import { SHOP_BY, lookUnpack, modelKey } from '../../play/garage.js';
import { Snd } from '../audio/snd.js';
import { hap } from '../state.js';
import { netSend, netStatePeers, netStateRoute } from './transport.js';
import { RW, rwInBuilding } from '../world/rw.js';
import { rwGroundH, rwInWater } from '../world/rwgraph.js';
import { CAR_R } from '../vehicles/vcmodel.js';
import { buildCopCar } from '../vehicles/carmodel.js';
import { carPrep, carRepair } from '../vehicles/cardamage.js';
import { RACE } from '../core/race.js';
import { VSPEC, raceFreeModel } from '../play/race3.js';
import { carDispose, garModel, heroLook } from '../boot/boot.js';
import { hyp } from '../../core/fmath.js'; // 14: быстрый корень вместо Math.hypot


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
    for (var i = 0; i < S.u.length; i++) { var q = S.u[i], x = q[2] + q[5] * age, z = q[3] + q[6] * age, d = hyp(x - me.x, z - me.z); if (d < 200) cand.push({ key: fid + ':' + q[0], t: q[1] === 'o' ? 'omon' : (q[1] === 'u' ? 'uaz' : 'vesta'), x: x, z: z, a: q[4], vx: q[5], vz: q[6], fl: q[7] | 0, d: d }); }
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
    if (hyp(c.x - ph.x, c.z - ph.z) > 25) { ph.x = c.x; ph.z = c.z; ph.a = c.a; }
    ph.x += (c.x - ph.x) * k; ph.z += (c.z - ph.z) * k; var da = c.a - ph.a; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2; ph.a += da * k;
    ph.vx = c.vx; ph.vz = c.vz; ph.fl = c.fl; ph.y = rwGroundH(ph.x, ph.z, ph.y + 1);
  });
  R.phan.forEach(function (ph, n) {
    var M = ph.M, vF = ph.vx * -Math.sin(ph.a) + ph.vz * -Math.cos(ph.a);
    M.root.visible = true; M.root.position.set(ph.x, ph.y, ph.z); M.root.rotation.y = ph.a; M.body.rotation.set(0, 0, 0); M.body.position.y = 0; carFarShadow(M, hyp(ph.x - R.cam.position.x, ph.z - R.cam.position.z) > 60);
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
    var dx = a.x - b.x, dz = a.z - b.z, d = hyp(dx, dz), rr = CAR_R * 2;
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
      var dx = a.x - b.x, dz = a.z - b.z, d = hyp(dx, dz), rr = CAR_R * 2;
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
