// «Свободный город» (этап 5.2): одиночная смена - заказы без конца, розыск 1-5 звёзд и полиция под
// управлением «режиссёра». Клей между логикой (roadnet, wanted, director, police) и объектом гонки RACE.
// Мир и модели подаёт игра (game/src/game/) через cityInit(K): K.RW, K.los, K.roadDist, K.inWater, K.unitAdd/unitDrop
// (машины полиции из пула моделей), K.haz (блокпост, шипы), K.cap, K.prof, K.snd, K.hap, K.repaint.
import { RoadNet } from './roadnet.js';
import { Wanted, WANT } from './wanted.js';
import { Director, skillOf } from './director.js';
import { policeDrive, unitState } from './police.js';

let K = { snd: {}, hap: function () {} };
export function cityInit(k) { K = Object.assign(K, k); }
function snd(n, a) { const f = K.snd && K.snd[n]; if (f) try { f(a); } catch (e) { /* звук не обязателен */ } }
function rub(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' ₽'; }
const STAR_TXT = ['', 'ОДНА ЗВЕЗДА', 'ДВЕ ЗВЕЗДЫ', 'ТРИ ЗВЕЗДЫ', 'ЧЕТЫРЕ ЗВЕЗДЫ', 'ПЯТЬ ЗВЁЗД'];
const STAR_SAY = ['', 'патруль на хвосте', 'подкрепление и блокпосты', 'УАЗы и шипы', 'вертолёт с прожектором', 'ОМОН на «буханках»'];
export const PAINTS = ['#2f4f7a', '#6f7f3a', '#c9a227', '#7c8896', '#d9d2bd', '#1d3a2a', '#a33224', '#e8e8e6', '#3a1d3f'];

let NET = null;
function net() { if (!NET) NET = new RoadNet(K.RW.gv); return NET; }
export function cityNet() { return net(); } // этап 7.2: та же сеть (с разведёнными мостами) - уличным гонщикам
/* деревья - укрытие от вертолёта: сетка 8 м, сколько деревьев рядом */
let TREES = null;
function canopy(x, z) {
  if (!TREES) { TREES = new Map(); const T = (K.RW.spb && K.RW.spb.trees) || []; T.forEach(function (p) { const k = Math.floor(p[0] / 8) * 100003 + Math.floor(p[1] / 8); TREES.set(k, (TREES.get(k) || 0) + 1); }); }
  const cx = Math.floor(x / 8), cz = Math.floor(z / 8); let n = 0;
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) n += TREES.get((cx + i) * 100003 + cz + j) || 0;
  return n >= 4;
}

/* ---------- этап 5.4: разводные мосты - перекрыть рёбра графа и «погоня осталась на том берегу» ---------- */
export function cityRoadCut(list, on) { net().setCut(list, on); }
export function cityBridgeJump(R, x, z) {
  const C = R.city; if (!C) return false; const W = C.W;
  if (W.state !== 'pursuit' && W.state !== 'search') return false;
  W.state = 'search'; W.lostT = Math.max(W.lostT, 9); W.ev = Math.max(W.ev, 0.5); W.lx = x; W.lz = z; C.seen = false;
  return true;
}

/* ---------- старт смены ---------- */
export function cityStart(R) {
  const N = net(), prof = K.prof ? K.prof() : {};
  R.city = {
    W: new Wanted(), D: new Director({ cap: K.cap ? K.cap() : 5, skill: skillOf(prof) }), units: [], uid: 0,
    fC: new Float32Array(N.N), fI: new Float32Array(N.N), fZ: new Float32Array(N.N), fCT: 0, fIT: 0.25, fZT: 0.6, // поля - в разных кадрах haveC: false, haveI: false, haveZ: false,
    sightT: 0, seen: false, seenBy: null, spawnT: 4, spawnCd: 0, speedT: 0, hide: 1, hideK: '', hideT: 0, shootT: 0,
    heli: { on: false, x: 0, y: 40, z: 0, a: 0, seen: false }, plan: null, icpt: null, busted: false, evadeMoney: 0, maxStars: 0, pursuits: 0, washN: 0, wasCalm: true,
  };
  R.arK = 1;
}
export function cityStop(R) { if (!R.city) return; R.city.units.slice().forEach(function (c) { K.unitDrop(R, c); }); R.city.units.length = 0; }

/* ---------- нарушение (зовут хуки игры) ---------- */
const OFF_CD = { copshot: 0.6, kill: 0.5, copkill: 0.2, smash: 0.5, crash: 0.7, ped: 0.8, shoot: 1, wreck: 0.3, ram: 0.8, steal: 2, order: 0.5 };
export const SBX_OFF = { kill: 1, copkill: 1, wreck: 1, takedown: 1, nuke: 1 };
export function cityOffense(R, kind, k) {
  const C = R.city; if (!C || R.frozen || R.ended) return;
  const ot = C.offT || (C.offT = {}); if ((ot[kind] || -9) > R.t) return; ot[kind] = R.t + (OFF_CD[kind] || 0);
  // 12: в песочнице полицию зовут только взорванная машина и убитый человек (прохожий или полицейский) - их видят свидетели
  if (R.sbx && !SBX_OFF[kind]) return;
  const me = R.me, seen = R.sbx || C.seen || C.footSeen > 0 || kind === 'camera' || kind === 'nuke' || kind === 'copshot' || kind === 'copkill';
  const add = C.W.offense(kind, seen, me.x, me.z, k);
  if (add > 0) { const o = C.offN || (C.offN = {}); o[kind] = Math.round(((o[kind] || 0) + add) * 100) / 100; } // сколько жара от чего (для баланса)
}
/* автомойка: минус звезда и перекраска - полиция теряет описание машины */
export function cityWash(R) {
  const C = R.city; if (!C || !C.W.stars) return false;
  if (!C.W.wash()) return false;
  C.washN++; const me = R.me;
  if (!me.foot && me.M && K.repaint) { const cur = me.M.paint || ''; let p = PAINTS[Math.floor(Math.random() * PAINTS.length)]; if (p === cur) p = PAINTS[(PAINTS.indexOf(p) + 1) % PAINTS.length]; K.repaint(me.M, p); }
  return true;
}

/* ---------- кадр ---------- */
export function cityTick(R, dt) {
  const C = R.city; if (!C || !R.me) return;
  const me = R.me, W = C.W, N = net(), live = !R.frozen && !R.ended, sp = Math.hypot(me.vx || 0, me.vz || 0);
  // 1. кто видит Жигу: экипажи (по прямой, без домов), вертолёт сверху (не видит под деревьями)
  C.sightT -= dt;
  if (C.sightT <= 0) {
    C.sightT = 0.2; C.seen = false; C.seenBy = null;
    const door = me.foot && sp < 1.2 && K.nearWall && K.nearWall(me.x, me.z); // этап 5.4: пеший Гегич в парадной
    const pk = me.perk && !me.foot && (!me.vm || me.vm === 'own') ? me.perk : null, tint = pk && pk.sightK ? pk.sightK : 1; // этап 5.3: тонировка Приоры
    const cy = me.y + 1;
    for (let i = 0; i < C.units.length; i++) {
      const u = C.units[i]; if (u.wreck > 0 || u.sunk) continue;
      const d = Math.hypot(u.x - me.x, u.z - me.z), rng = u.calm ? 60 * tint : 95;
      if (door && d > 7) continue; // в парадной видно, только если подошли вплотную
      if (d < rng && (d < 8 || K.los(u.x, u.y + 1.3, u.z, me.x, cy, me.z))) { C.seen = true; C.seenBy = u; break; }
    }
    if (C.footSeen > 0 && !C.seen) { C.seen = true; C.seenBy = null; } // этап 8: пеший патруль ППС/ОМОН видит игрока
    const H = C.heli; H.seen = false;
    if (H.on && Math.hypot(H.x - me.x, H.z - me.z) < 120 && !canopy(me.x, me.z)) { H.seen = true; C.seen = true; }
    // укрытие: под деревьями, во дворе (дальше 10 м от проезжей части), стоишь тихо
    const cn = canopy(me.x, me.z), yard = K.roadDist(me.x, me.z) > 10, still = sp < 3;
    C.hide = (cn ? 2.5 : 1) * (yard ? 1.8 : 1) * (still ? 1.3 : 1) * (door ? 3 : 1); C.hideK = door ? 'в парадной' : (cn ? 'под деревьями' : (yard ? 'во дворе' : ''));
    if (door && !C.doorSaid && W.state !== 'calm') { C.doorSaid = true; R.toast('ГЕГИЧ НЫРНУЛ В ПАРАДНУЮ', '#9be564'); } if (!door) C.doorSaid = false;
  }
  if (live) {
    // превышение на глазах у патруля - повод начать погоню (в погоне все гонят, жар от этого не растёт)
    if (C.seen && sp > 25 && !me.foot && W.state === 'calm') { C.speedT += dt; if (C.speedT > 0.8) { C.speedT = 0; cityOffense(R, 'speed'); } } else C.speedT = 0;
    if (C.wasCalm && W.state !== 'calm') C.pursuits++; // новая погоня (из тишины)
    const ev = W.tick(dt, { seen: C.seen, x: me.x, z: me.z, hide: C.hide });
    for (let i = 0; i < ev.length; i++) cityEvent(R, ev[i]);
    ev.length = 0; C.wasCalm = W.state === 'calm';
    C.maxStars = Math.max(C.maxStars, W.stars);
  }
  // 2. режиссёр: сколько машин, тактики, блокпосты и шипы
  const us = C.units.map(function (u) { return { id: u.id, type: u.unit.type, d: Math.hypot(u.x - me.x, u.z - me.z), wreck: u.wreck > 0 }; });
  const plan = C.plan = C.D.update(dt, { stars: W.stars, state: W.state, ar: R.ar || 0, pT: W.pT, sp: sp, units: us });
  R.arK = plan.arrestK;
  if (live) { syncUnits(R, C, plan, dt); plan.req.forEach(function (k) { placeHaz(R, C, k); }); }
  // 3. поля для маршрутов: погоня - к игроку, перехват - к точке впереди по его курсу, поиск - к центру зоны
  const pv = N.nearest(me.x, me.z, N.okMain, 200);
  if (W.state === 'pursuit' && pv >= 0) {
    if ((C.fCT -= dt) <= 0) { C.fCT = 0.5; N.field(pv, C.fC, 2200); C.haveC = true; }
    if ((C.fIT -= dt) <= 0) { C.fIT = 1; const ahead = Math.max(60, Math.min(160, sp * 5)), pr = sp > 4 ? N.predict(pv, me.vx, me.vz, ahead) : { v: pv, x: me.x, z: me.z }; C.icpt = pr; C.icptD = sp > 4 ? ahead : 0; N.field(pr.v, C.fI, 2200); C.haveI = true; }
  } else if (W.state === 'search') {
    if ((C.fZT -= dt) <= 0) { C.fZT = 2; const zv = N.nearest(W.lx, W.lz, N.okMain, 300); if (zv >= 0) { N.field(zv, C.fZ, 2200); C.haveZ = true; } }
  }
  // 4. вертолёт: летит к Жиге (или к зоне поиска) не быстрее 26 м/с, на высоте 38 м
  const H = C.heli; H.on = plan.heli && W.state !== 'calm';
  if (H.on) {
    const tx = W.state === 'pursuit' ? me.x : W.lx + Math.sin(R.t * 0.4) * W.zoneR * 0.6, tz = W.state === 'pursuit' ? me.z : W.lz + Math.cos(R.t * 0.37) * W.zoneR * 0.6;
    if (!H.was) { H.x = me.x - 160; H.z = me.z - 120; H.was = true; R.toast('ВЕРТОЛЁТ', '#D9261C', 'b'); snd('radio'); }
    const dx = tx - H.x, dz = tz - H.z, d = Math.hypot(dx, dz), v = Math.min(d, 26 * dt);
    if (d > 0.01) { H.x += dx / d * v; H.z += dz / d * v; H.a = Math.atan2(-dx, -dz); }
    H.y = (me.y || 0) + 38;
  } else H.was = false;
  // 5. машинам полиции - скорость по плану (дальние догоняют, ближние не душат)
  for (let i = 0; i < C.units.length; i++) { const u = C.units[i], d = Math.hypot(u.x - me.x, u.z - me.z); u.spK = plan.speedK * (d > 140 ? plan.farK : (d < 30 ? plan.nearK : 1)) * (u.calm ? 0.7 : 1); }
}

/* события розыска -> надписи, звук, деньги */
function cityEvent(R, e) {
  const C = R.city; if (K.ev) try { K.ev(R, e); } catch (er) { /* этап 7.20: событие - друзьям, не обязательно */ }
  if (e.e === 'spotted') { R.toast('ПОГОНЯ', '#D9261C', 'b'); R.toast(spottedLine(e.kind), '#ff5a5f'); snd('radio'); K.hap('heavy'); }
  else if (e.e === 'star') { R.toast('РОЗЫСК: ' + STAR_TXT[e.stars], '#D9261C', 'b'); if (STAR_SAY[e.stars]) R.toast(STAR_SAY[e.stars], '#ff8c42'); snd('radio'); }
  else if (e.e === 'lost') R.toast('ПОТЕРЯЛИ ИЗ ВИДУ - ЗАТАИСЬ', '#7bdff2');
  else if (e.e === 'regained') R.toast('СНОВА ЗАСЕКЛИ', '#ff5a5f');
  else if (e.e === 'evaded') {
    R.earn = (R.earn || 0) + e.bounty; C.evadeMoney += e.bounty;
    R.toast('УШЁЛ ОТ ПОГОНИ · +' + rub(e.bounty), '#12A150', 'b'); snd('power'); K.hap('medium');
    if (K.style) K.style(R, 'evade', 150 + e.stars * 120); // в шкалу стиля
  } else if (e.e === 'washed') { R.toast(e.stars ? 'ПЕРЕКРАСИЛИ · МИНУС ЗВЕЗДА' : 'ПЕРЕКРАСИЛИ · РОЗЫСК СНЯТ', '#2453FF', 'b'); R.toast('полиция ищет другую машину', '#7bdff2'); }
}
function spottedLine(k) {
  return ({ speed: 'патруль засёк превышение', crash: 'патруль видел аварию', wreck: 'патруль видел, как ты разнёс машину', ram: 'ты протаранил патрульную', takedown: 'патрульная в хлам - теперь всерьёз', smash: 'патруль видел погром', ped: 'патруль видел, как ты сбил человека', shoot: 'стрельба на улице', camera: 'камера сдала Жигу', order: 'патруль видел передачу пакета', nuke: 'ядерка - это перебор', steal: 'патруль видел угон' })[k] || 'тебя засекли';
}

/* машины полиции: добрать до плана, лишние и далёкие - убрать, разбитые - увезти */
function syncUnits(R, C, plan, dt) {
  const me = R.me, N = net(), W = C.W, calm = W.state === 'calm';
  for (let i = C.units.length - 1; i >= 0; i--) {
    const u = C.units[i], d = Math.hypot(u.x - me.x, u.z - me.z);
    u.calm = calm; u.unit.tac = calm ? 'patrol' : (plan.tac[u.id] || (W.state === 'search' ? 'search' : 'chase'));
    const gone = (u.wreck > 0 && u.wreck < 0.3) || u.sunk > 1 || (d > (calm ? 420 : 380) && !(C.seenBy === u)) || u.unit.st.stuckN >= 4 || u.gone;
    if (gone) { K.unitDrop(R, u); C.units.splice(i, 1); if (u.wreck > 0) C.spawnCd = Math.max(C.spawnCd, 5); }
  }
  // лишние по типу (звёзды упали): ближние остаются, лишние уезжают, когда далеко и не видят
  const want = plan.types.slice();
  C.units.slice().sort(function (a, b) { return Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(b.x - me.x, b.z - me.z); }).forEach(function (u) {
    const k = want.indexOf(u.unit.type); if (k >= 0) { want.splice(k, 1); return; }
    if (Math.hypot(u.x - me.x, u.z - me.z) > 110 && C.seenBy !== u) { K.unitDrop(R, u); C.units.splice(C.units.indexOf(u), 1); }
  });
  // недостающие - по одной, за кадром
  C.spawnCd -= dt;
  if (want.length && C.spawnCd <= 0 && !R.frozen) {
    const type = want[0], hx = me.vx || -Math.sin(me.a), hz = me.vz || -Math.cos(me.a);
    const r0 = calm ? 120 : (W.state === 'search' ? 90 : 140), r1 = calm ? 260 : 230;
    let v = -1;
    for (let tr = 0; tr < 8 && v < 0; tr++) { const c = N.spawnSpot(me.x, me.z, hx, hz, r0, r1); if (c >= 0 && !K.inWater(N.x[c], N.z[c]) && !K.los(N.x[c], 2, N.z[c], me.x, me.y + 1, me.z)) v = c; }
    if (v >= 0) {
      const dir = N.dirAt(v, me.x - N.x[v], me.z - N.z[v]) || [0, -1], a = Math.atan2(-dir[0], -dir[1]);
      const car = K.unitAdd(R, type, N.x[v], N.z[v], a);
      if (car) { car.unit = { type: type, tac: calm ? 'patrol' : 'chase', st: unitState() }; car.id = 'u' + (++C.uid); car.calm = calm; C.units.push(car); if (type === 'omon' && !C.omonSaid) { C.omonSaid = true; R.toast('ОМОН', '#D9261C', 'b'); R.toast('«буханки» идут на таран', '#ff5a5f'); } }
      C.spawnCd = calm ? 4 : 2.2;
    } else C.spawnCd = 1;
  }
}

/* блокпост или шипы на вероятном пути Жиги, метрах в 80-110 впереди */
function placeHaz(R, C, k) {
  const me = R.me, N = net(), sp = Math.hypot(me.vx, me.vz); if (sp < 8 || me.foot) return;
  const pv = N.nearest(me.x, me.z, N.okMain, 200); if (pv < 0) return;
  const pr = N.predict(pv, me.vx, me.vz, k === 'spikes' ? 70 + sp * 1.2 : 85 + sp * 1.5, []); if (pr.left > 30) return;
  let v = pr.v; for (let i = pr.path.length - 1; i >= 0; i--) { const q = pr.path[i]; if (N.deg[q] === 2 && !N.bad[q]) { v = q; break; } }
  if (N.deg[v] !== 2 || K.inWater(N.x[v], N.z[v])) return;
  const dir = N.dirAt(v, me.vx, me.vz); if (!dir) return;
  const a = Math.atan2(-dir[0], -dir[1]);
  if (k === 'block') K.haz(R, { k: 'block', x: N.x[v], z: N.z[v], ang: a, len: Math.max(4, N.w[v] - 4.4), gap: Math.random() < 0.5 ? -1 : 1 });
  else K.haz(R, { k: 'spikes', x: pr.x, z: pr.z, a: a, vx: 0, vz: 0 });
  R.toast(k === 'block' ? 'ВПЕРЕДИ БЛОКПОСТ' : 'ПОЛИЦИЯ КИНУЛА ШИПЫ НА ДОРОГУ', '#ff8c42');
}

/* ---------- вождение полиции (зовёт aiInput игры) ---------- */
export function cityAI(R, car, dt) {
  const C = R.city, me = R.me, W = C.W;
  const ctx = { net: net(), fChase: C.haveC ? C.fC : null, fIcpt: C.haveI ? C.fI : null, iD: C.icptD || 120, fZone: C.haveZ ? C.fZ : null, P: { x: me.x, z: me.z, vx: me.vx || 0, vz: me.vz || 0, a: me.a },
    zone: { x: W.lx, z: W.lz, r: W.zoneR }, t: R.t, dt: dt, clear: K.clear };
  if (R.frozen || R.ended) return { gas: 0, brake: 1, steer: 0 };
  let tac = car.unit.tac;
  if ((tac === 'chase' || tac === 'pit' || tac === 'ram' || tac === 'intercept' || tac === 'block') && !ctx.fChase) tac = 'search';
  if (tac === 'search' && !ctx.fZone) tac = 'patrol';
  const inp = policeDrive(car, car.unit.st, tac, ctx);
  if (tac === 'ram') inp.nitro = inp.nitro || (Math.hypot(me.x - car.x, me.z - car.z) < 40 && inp.ram);
  return inp;
}

/* ---------- для HUD ---------- */
export function cityHud(R) {
  const C = R.city; if (!C) return null; const W = C.W;
  return { stars: W.stars, state: W.state, ev: W.ev, seen: C.seen, hide: C.hide, hideK: C.hideK, zone: W.state === 'search' ? { x: W.lx, z: W.lz, r: W.zoneR } : null, heli: C.heli.on ? C.heli : null, units: C.units.length };
}

/* ---------- этап 7.20: «Город вместе» - задержали или разнесли в погоне: штраф 30% выручки, розыск снят, полиция уезжает,
   смена идёт дальше (друзья катаются). Счёт уходов и макс. звёзды сохраняются. Вернёт штраф. ---------- */
export function cityBust(R) {
  const C = R.city; if (!C) return 0;
  const earn = Math.max(0, Math.round(R.earn || 0)), fine = Math.round(earn * 0.3 / 10) * 10;
  R.earn = earn - fine; C.fines = (C.fines || 0) + fine; C.busts = (C.busts || 0) + 1;
  C.units.slice().forEach(function (c) { K.unitDrop(R, c); }); C.units.length = 0;
  const W = C.W, ev = W.evaded, bo = W.bounty, mx = W.maxStars; W.reset(); W.evaded = ev; W.bounty = bo; W.maxStars = mx;
  C.heli.on = false; C.heli.was = false; C.seen = false; C.seenBy = null; C.wasCalm = true; C.spawnT = 8; C.offT = {}; C.haveC = C.haveI = C.haveZ = false;
  R.ar = 0;
  return fine;
}

/* ---------- итог смены ---------- */
export function cityResult(R, res, busted) {
  const C = R.city || { evadeMoney: 0, maxStars: 0, W: { evaded: 0 }, pursuits: 0, washN: 0 };
  const earn = Math.round(R.earn || 0), fine = busted ? Math.round(earn * 0.3 / 10) * 10 : 0;
  res.mode = 'city'; res.busted = !!busted; res.cityEarn = earn; res.fine = fine + (C.fines || 0); res.cityPay = Math.max(0, earn - fine); res.busts = C.busts || 0; // 7.20: штрафы по ходу смены - уже вычтены из выручки
  res.evaded = C.W.evaded || 0; res.evadeMoney = C.evadeMoney || 0; res.maxStars = C.maxStars || 0; res.pursuits = C.pursuits || 0; res.washN = C.washN || 0;
  return res;
}
export function starsTxt(n) { let s = ''; for (let i = 0; i < 5; i++) s += i < n ? '★' : '☆'; return s; }
