// уличные гонщики (только без песочницы)
// Этап 13: перенесено из game.js без изменений логики (tools/modules/split.mjs). Описание системы - docs/modules/.
import * as PROFILE from '../../ui/profile.js';
import { playEvent } from '../../play/race.js';
import { cityNet } from '../../play/city.js';
import { SR, srNextIn, lossOf, RACERS, pickRacer, pickFinish, pathTo as srPath, remain as srRemain, lead as srLead, band as srBand } from '../../play/street.js';
import { unitState, policeDrive } from '../../play/police.js';
import { modelOpts } from '../../play/garage.js';
import { Snd } from '../audio/snd.js';
import { hap } from '../state.js';
import { rwInBuilding, rwLOS } from '../world/rw.js';
import { rwBaseY, rwClear, rwGroundH, rwInWater } from '../world/rwgraph.js';
import { makeCarModel } from '../vehicles/carmodel.js';
import { carPrep } from '../vehicles/cardamage.js';
import { RA } from '../core/racectl.js';
import { VSPEC } from '../play/race3.js';
import { coopEv } from '../net/coop.js';
import { bqBusy, questBeam } from './babushka.js';
import { hyp } from '../../core/fmath.js'; // 14: быстрый корень вместо Math.hypot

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
  var me = R.me, hx = me.vx || -Math.sin(me.a), hz = me.vz || -Math.cos(me.a), hl = hyp(hx, hz) || 1, L = N.within(me.x, me.z, SR.spawn[1], []), best = -1, bs = -9;
  for (var i = 0; i < L.length; i++) {
    var v = L[i]; if (N.bad[v] || !N.okMain(v) || N.deg[v] < 2) continue;
    var dx = N.x[v] - me.x, dz = N.z[v] - me.z, d = hyp(dx, dz); if (d < SR.spawn[0]) continue;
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
    var d = hyp(me.x - c.x, me.z - c.z);
    if (!calm || S.t > SR.offerT || c.wreck > 0 || c.sunk) {
      srCarDrop(R, c); S.car = null; S.ph = 'idle'; S.next = srNextIn(Math.random);
      R.toast(!calm ? S.rc.n + ': с хвостом не гоняюсь' : S.rc.n + ' не дождался и уехал', '#aab0bc'); return;
    }
    if (d < SR.acceptR && hyp(me.vx, me.vz) < SR.acceptV && !me.foot && !me.air) {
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
      var seen = hyp(c.x - me.x, c.z - me.z) < 90 && rwLOS(c.x, 2, c.z, me.x, me.y + 1, me.z);
      if (c.srU.stuckN >= 3 && (!seen || c.srU.stuckN >= 6)) {
        var w = N3.nearest(c.x, c.z, N3.okMain, 80), w1 = w >= 0 ? N3.next(S.Ff, w, -1) : -1, w2 = w1 >= 0 ? N3.next(S.Ff, w1, w) : -1, w3 = w2 >= 0 ? N3.next(S.Ff, w2, w1) : -1;
        if (w2 >= 0 && !rwInWater(N3.x[w2], N3.z[w2])) {
          c.x = N3.x[w2]; c.z = N3.z[w2]; c.y = rwGroundH(c.x, c.z, 4); c.vx = c.vz = 0; c.w = 0; c.fly = 0; c.air = false;
          var tx = w3 >= 0 ? N3.x[w3] : fx, tz = w3 >= 0 ? N3.z[w3] : fz; c.a = Math.atan2(-(tx - c.x), -(tz - c.z)); c.srU = unitState();
        } else c.srU.stuckN = 0;
      }
    }
    if (hyp(me.x - fx, me.z - fz) < SR.finR && !me.foot) { srEnd(R, S, 'ОБОГНАЛ ' + S.rc.n.toUpperCase() + ' · +' + PROFILE.rub(S.rc.stake), '#12A150', 1); srSay(R, S, S.rc.lose); return; }
    if (hyp(c.x - fx, c.z - fz) < SR.finR) { srEnd(R, S, S.rc.n.toUpperCase() + ' ПЕРВЫЙ', '#D9261C', -1); srSay(R, S, S.rc.win); return; }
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
  var f = S.fin, dx = f[0] - car.x, dz = f[1] - car.z, d = hyp(dx, dz) || 1;
  // цель «едет» от гонщика к финишу - водитель не тормозит у точки, а проходит её на скорости
  var ctx = { net: cityNet(), fChase: S.Ff, fIcpt: null, iD: 0, fZone: null, P: { x: f[0], z: f[1], vx: dx / d * 8, vz: dz / d * 8, a: 0 }, zone: { x: f[0], z: f[1], r: 10 }, t: R.t, dt: dt, clear: rwClear, vK: car.srVK || 1 };
  var inp = policeDrive(car, car.srU, 'chase', ctx);
  inp.nitro = d > 70 && Math.abs(inp.steer || 0) < 0.25 && hyp(car.vx, car.vz) > 12 && S.t > 2;
  inp.ram = false;
  return inp;
}
