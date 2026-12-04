// онбординг, шаверма, машина Гегича из гаража, гараж
// Этап 13: перенесено из game.js без изменений логики (tools/modules/split.mjs). Описание системы - docs/modules/.
import * as THREE from 'three';
import { DANCES } from '../../play/dances.js';
import * as QL from '../../core/quality.js';
import { POST } from '../../render/post.js';
import { MIR } from '../../render/mirror.js';
import { spbOnRoad, spbRoofH } from '../../world/spb.js';
import { P as PREF } from '../../core/prefs.js';
import * as Notify from '../../ui/notify.js';
import * as HUD from '../../ui/hud.js';
import * as PROFILE from '../../ui/profile.js';
import { garageSel, garageTab, garageRender, garageOpen, menuRefresh, tasksRender, seasonRender, share } from '../../ui/screens.js';
import { MB, mt as vmt, box as vbox, cyl as vcyl, T as vT } from '../../vehicles/geo.js';
import { PPL, MODELS as PMODELS } from '../../chars/people.js';
import { playEvent, playOrder, playTick } from '../../play/race.js';
import { starsTxt, cityHud, cityOffense, cityNet } from '../../play/city.js';
import { unitState, policeDrive } from '../../play/police.js';
import { WEAPONS } from '../../play/arsenal.js';
import { modelKey, cosOf, lookPack, SHOP_BY, carSpec, lookUnpack } from '../../play/garage.js';
import { voiceList, voiceFiles, voiceLast, voiceState, voiceBuf, voiceChain } from '../../audio/voices.js';
import { keyId } from '../../net/sign.js';
import { CLOUD, GAR3D, Game, RA, RACE, VSPEC, carDispose, cloudTick, garModel, garRoom, heroLook, loadMissions, pauseOpen, rSay, raceCity, raceCountdown, raceDoor, raceRally, raceSolo, renderMissions } from '../../legacy/game.js';
import { LOOK, MAPID } from '../boot/pre.js';
import { Snd } from '../audio/snd.js';
import { $, MENU_HERO, clamp, hap, renderer } from '../state.js';
import { FMAT } from '../world/facades.js';
import { NET } from '../net/transport.js';
import { BATCH_MATS, CAMW, RW, rwInBuilding, rwLOS } from '../world/rw.js';
import { TL, rwClear, rwGroundH, rwInWater, tlPhase } from '../world/rwgraph.js';
import { rwCrossAt } from '../world/rwbuild.js';
import { RACE_PK } from '../vehicles/vcmodel.js';
import { carGround, makeCarModel } from '../vehicles/carmodel.js';
import { carImpact, carPrep, carRepair } from '../vehicles/cardamage.js';
import { ONB_LINES } from '../oldmodes/extras.js';
import { PEDS, raceNpcs } from '../world/peds.js';
import { raceNuke } from '../oldmodes/ults.js';
import { BENCH, applyQualityRuntime } from '../ui/quality.js';
import { UI } from '../play/citycops.js';
import { streetAI } from '../net/coop.js';
import { bqCands, carRepaint } from '../oldmodes/babushka.js';
import { rallyOpen, rallyRecs } from '../oldmodes/rally.js';
import { SBX, raceSandbox, sbxSelect } from '../sbx/core.js';
import { sbxExplode, sbxHurt, sbxSpot, sbxTrace } from '../sbx/shoot.js';
import { sbxFoeSpawn } from '../sbx/foes.js';
import { sbxPalCar, shareOn } from '../net/share.js';
import { DNC, danceStart, danceStop, danceWheel } from '../sbx/dance.js';
import { MILC, MIL_SEATS, milEnter, milExit, milFire, milNearest, milOcc, milSeat, milSpots, milXZ } from '../sbx/mil.js';

var GAR_SPEC;
/* ---------- этап 5.4: онбординг на 60 секунд - первая смена в «Свободном городе» ----------
   Звонок Васи → газ и руль → первый заказ → патруль (1 звезда) → способности → уход → «Красава. Дальше сам». Пропускается.
   Потом подсказки - только если игрок застрял (долго без заказа). Сенная площадь за краем карты - Вася звонит про Казанскую. */
function onbNeed() { try { return !localStorage.getItem('gegich_onb'); } catch (e) { return false; } }
function onbDone(R, quiet) {
  try { localStorage.setItem('gegich_onb', '1'); } catch (e) {}
  $('onbCall').classList.add('hidden'); if (!R.onb) return; R.onb = null;
  if (!quiet) { R.toast('КРАСАВА. ДАЛЬШЕ САМ', '#12A150', 'b'); rSay(ONB_LINES[1], 1.85, 1.15); }
}
export function onbStart(R) {
  R.onb = null; R.hintT = 0; $('onbCall').classList.add('hidden');
  if (R.mode !== 'city' || !onbNeed()) return;
  R.onb = { st: 0, t: 0, x: R.me.x, z: R.me.z };
  $('onbTxt').textContent = '«' + ONB_LINES[0] + '»'; $('onbCall').classList.remove('hidden'); hap('medium');
  setTimeout(function () { if (R.onb && R.onb.st === 0) rSay(ONB_LINES[0], 1.85, 1.2); }, 600);
}
export function onbTick(R, dt) {
  var me = R.me, O = R.onb;
  if (!O) { // уже обучен: подсказка, только если долго без заказа и без погони
    if (R.mode !== 'city' || R.frozen || R.ended || R.sbx) return;
    R.hintT += dt; if (R.lastPk !== R.pk) { R.lastPk = R.pk; R.hintT = 0; }
    if (R.hintT > 75 && R.city && R.city.W.state === 'calm') { R.hintT = 0; R.toast('пакет ждут у жёлтого столба света - стрелка на рулетке сверху', '#ffe9b0'); }
    return;
  }
  if (R.frozen || R.ended) return;
  O.t += dt; var T = document.body.classList.contains('touch');
  if (O.st === 0 && O.t > 4.5) { O.st = 1; $('onbCall').classList.add('hidden'); R.toast(T ? 'газ - справа, руль - джойстик слева' : 'W - газ, A и D - руль, S - тормоз', '#ffe9b0'); }
  if (O.st === 1 && Math.hypot(me.x - O.x, me.z - O.z) > 30) { O.st = 2; R.toast('вези пакет к жёлтому столбу света - метры в карточке слева', '#ffe9b0'); }
  if (O.st === 2 && R.pk >= 1) {
    O.st = 3; O.t3 = O.t;
    if (R.city) R.city.W.offense('speed', true, me.x, me.z, 1.6);
    R.toast('ПАТРУЛЬ НА ХВОСТЕ', '#D9261C', 'b');
    R.toast(T ? 'кнопки справа - дым и масло: сбрось хвост' : 'E и Q - дым и масло: сбрось хвост', '#ffe9b0');
    R.toast('потом во двор или под деревья - и затаись', '#ffe9b0');
  }
  if (O.st === 3 && O.t - O.t3 > 4 && (!R.city || R.city.W.state === 'calm' || O.t - O.t3 > 55)) onbDone(R);
  if (O.t > 150) onbDone(R, true);
}
/* этап 5.4: шаверма-ларёк - бело-синий киоск с окошком, вертелом и козырьком (одна геометрия, цвета в вершинах) */
export var SHAWA = ['шаверма - топливо Петербурга', 'с собой, двойной сыр', 'в Москве это шаурма. мы не в Москве', 'шаверма лечит всё, кроме розыска', 'Гегич взял две - вторая Васе'];
var SHAWA_G = null;
export function shawaGeo() {
  if (SHAWA_G) return SHAWA_G;
  var mb = new MB(), W = vmt('#eef0ec', 0.55, 0.1), B = vmt('#1e4fa0', 0.45, 0.2), D = vmt('#2a2d33', 0.6, 0.3), G = vmt('#ffd98a', 0.2, 0), M = vmt('#8a4a22', 0.7, 0), R = vmt('#c4161c', 0.5, 0);
  vbox(mb, W, 0, 0, 1.2, 0, 2.6, 2.4, 2.0, 0.04);          // корпус
  vbox(mb, B, 0, 0, 0.18, 0, 2.66, 0.36, 2.06, 0.02);       // синий цоколь
  vbox(mb, B, 0, 0, 2.46, 0, 2.7, 0.14, 2.1, 0.02);         // синий пояс под козырьком
  vbox(mb, R, 0, 0, 2.58, 0.3, 3.0, 0.08, 2.9, 0.02);       // красный козырёк над окошком
  vbox(mb, G, 0, 0, 1.45, 1.005, 1.7, 0.8, 0.02, 0);        // окошко (тёплый свет изнутри)
  vbox(mb, D, 0, 0, 1.02, 1.12, 1.9, 0.06, 0.26, 0.01);     // прилавок
  vcyl(mb, M, 0, vT(0.45, 1.45, 0.75), 0.05, 0.17, 0.62, 10); // вертел с мясом за стеклом
  vbox(mb, D, 0, 0, 1.0, -1.005, 0.8, 1.9, 0.02, 0);        // дверь сзади
  SHAWA_G = mb.build(); return SHAWA_G;
}
export function rwRoadNearPt(x, z) { var best = null, bd = 1e9; RW.gv.forEach(function (v) { var d = (v.x - x) * (v.x - x) + (v.z - z) * (v.z - z); if (d < bd) { bd = d; best = [v.x, v.z]; } }); return best; }
export var POREB = ['ПОРЕБРИК! не бордюр, а поребрик', 'поребрик посчитал - подвеска запомнила', 'это не бордюр. это поребрик', 'ПОРЕБРИК. Москвичи не поймут', 'поребрик сказал: «здравствуйте»'];
export var NOPERK = {}, STOCK_COS = { p: 'stock', r: 'stock', s: 'none', k: 'bag' };
export function racePerk(car) { return car && car.perk && !car.foot && (!car.vm || car.vm === 'own') ? car.perk : NOPERK; }
/** модель машины Гегича: R.G0 - стоковая Жига (строится при загрузке), R.Gc - своя (одна, прошлая выбрасывается) */
function raceUseG(R, id, cos, look) {
  var key = modelKey(id, cos, look), M;
  if (!R.G0) { R.G0 = R.G; R.G0.key = modelKey('zhiga', STOCK_COS, 'classic'); R.G0.glowScanned = true; }
  if (R.G.key === key) return R.G;
  var prev = R.Gc;
  if (R.G0.key === key) M = R.G0;
  else if (R.Gc && R.Gc.key === key) M = R.Gc;
  else { M = garModel(id, cos, look); M.key = key; carPrep(M); M.root.visible = false; R.scene.add(M.root); R.Gc = M; }
  var old = R.G;
  if (old !== M) {
    old.root.visible = false;
    if (old.spot) { var sp = old.spot, hz = -M.L / 2 - 0.25, SA = old.spotA; if (SA) { M.body.add(SA[0]); M.body.add(SA[1]); SA[0].position.set(0, 0.75, hz); SA[1].position.set(0, -0.3, hz - 14); } else { M.body.add(sp); M.body.add(sp.target); sp.position.set(0, 0.75, hz); sp.target.position.set(0, -0.3, hz - 14); } M.spot = sp; M.spotA = SA; old.spot = null; old.spotA = null; old.cone.material.visible = true; M.cone.material.visible = false; }
    if (!M.glowScanned && R.glowB) { R.glowB.scan([M.root]); M.glowScanned = true; }
    R.G = M;
  }
  if (prev && prev !== M && prev !== R.G0) {
    if (R.glowB) R.glowB.list = R.glowB.list.filter(function (sp) { for (var o = sp; o; o = o.parent) if (o === prev.root) return false; return true; });
    carDispose(prev); if (R.Gc === prev) R.Gc = null;
  }
  return M;
}
export function raceGarage(R, solo) {
  var g = R.geg; R.slots = 1; R.payK = 1; if (!g) return;
  var gar = PROFILE.PROF.gar, id = 'zhiga', cos = STOCK_COS, look = 'classic', spec = VSPEC.zhiga, perk = NOPERK;
  if (g.local) {
    look = gar.look;
    if (solo) { id = gar.cur; perk = SHOP_BY[id] ? SHOP_BY[id].perk : NOPERK; spec = carSpec(VSPEC[id] || VSPEC.zhiga, gar.up[id], perk); spec.n = (VSPEC[id] || VSPEC.zhiga).n; }
    cos = cosOf(gar, id); g.lkS = lookPack(gar, id);
  } else g.lkS = '';
  g.carId = id; g.perk = perk; g.spec0 = spec; g.lk = { p: cos.p, r: cos.r, s: cos.s, k: cos.k, o: look };
  try { g.M = raceUseG(R, id, cos, look); } catch (e) { if (window.console) console.error(e); g.M = R.G; }
  if (g.local && solo) { R.slots = perk.slots || 1; R.payK = perk.payK || 1; }
}
/** вид чужого Гегича пришёл по сети: Жига в его краске, дисках, наклейках, с его грузом; образ - на герое пешком */
export function raceRemoteLook(R, o, s) {
  var u = lookUnpack(s); o.lk = u; o.lkS = s;
  try { var M = raceUseG(R, 'zhiga', { p: u.p, r: u.r, s: u.s, k: u.k }, u.o); if (o.M0 !== M) { var was = o.M; o.M0 = M; if (!o.vm || o.vm === 'own') { o.M = M; R.resetModel(M); M.root.visible = true; R.nameTag(o); if (was && was !== M) was.root.visible = false; } } } catch (e) { if (window.console) console.error(e); }
  var P = R.person && R.person[o.id]; if (P && P.hero) heroLook(P.hero, u.o);
}
function garKey(id) { var g = PROFILE.PROF.gar; return SHOP_BY[id] ? modelKey(id, cosOf(g, id), g.look) : id; }
function garShow(id) {
  var key = garKey(id), room = garRoom();
  if (GAR3D.key === key && GAR3D.cur) return;
  if (GAR3D.cur) GAR3D.cur.root.visible = false;
  var M = GAR3D.cache[key];
  if (!M) {
    var g = PROFILE.PROF.gar; M = GAR3D.cache[key] = garModel(id, cosOf(g, id), g.look);
    M.cone.visible = false; M.jets.concat(M.nf).forEach(function (s) { s.visible = false; }); room.scene.add(M.root);
    GAR3D.order.push(key);
    while (GAR3D.order.length > 4) { var old = GAR3D.order.shift(); if (old !== key) { carDispose(GAR3D.cache[old]); delete GAR3D.cache[old]; } }
  }
  M.root.visible = false; GAR3D.cur = M; GAR3D.id = id; GAR3D.key = key;
}
export function garTick(dt) {
  var room = garRoom(); GAR3D.t += dt; room.update(GAR3D.t, dt);
  if (!GAR3D.cur) garShow(garageSel());
  var M = GAR3D.cur; M.root.visible = true; M.root.position.set(0, 0, room.carZ); M.root.rotation.set(0, GAR3D.t * 0.45, 0);
  var h = GAR3D.hero; if (h) {
    // на вкладке «ГЕГИЧ» он выходит вперёд, к камере; иначе стоит сбоку (у длинных машин - не помещается)
    var geg = garageTab() === 'geg', big = M.W > 2.05 || M.L > 5.2; h.root.visible = geg || !big;
    var tx = geg ? 1.35 : M.W / 2 + 1.55, tz = geg ? room.carZ + 3.3 : room.carZ + 0.9; h.gx = h.gx === undefined ? tx : h.gx + (tx - h.gx) * Math.min(1, dt * 4); h.gz = h.gz === undefined ? tz : h.gz + (tz - h.gz) * Math.min(1, dt * 4);
    var sp = Math.hypot(tx - h.gx, tz - h.gz) > 0.05 ? 1.4 : 0; h.root.position.set(h.gx, 0, h.gz); h.root.rotation.y = geg ? 0.05 : -0.3; h.move(sp, 0, 0, 0); h.update(dt);
  }
}
function garSpec(id) {
  var g = PROFILE.PROF.gar, own = g.own.indexOf(id) >= 0, s = SHOP_BY[id] && own ? carSpec(VSPEC[id], g.up[id], SHOP_BY[id].perk) : (VSPEC[id] || VSPEC.zhiga);
  var b = function (v, lo, hi) { return clamp(Math.round((v - lo) / (hi - lo) * 5), 1, 5); };
  return { kmh: s.kmh || Math.round(s.max * 3.6), sp: b(s.max, 22, 42), acc: b(s.acc, 9, 24), turn: b(s.turn, 1.4, 2.8), arm: b(1.6 - s.arm, 0.2, 1.4), hp: s.hp, kg: s.kg };
}
function raceRec() { try { return JSON.parse(localStorage.getItem('gegich_race') || '{}'); } catch (e) { return {}; } }
function openTasks() { $('menu').classList.add('hidden'); $('tasks').classList.remove('hidden'); tasksRender(raceRec()); }
function seasonOpen() { $('menu').classList.add('hidden'); $('season').classList.remove('hidden'); seasonRender(); } // этап 7.6

/* исполняемый код (по порядку исходного game.js; зовёт точка сборки) */
export function init() {
GAR_SPEC = garSpec('zhiga');
garageRender.hooks = {
  // покупка: звук, вибро, задания дня из гаража; смена вида - перестроить модель на круге
  buy: function (what) { Snd.coin(); hap('medium'); var d = what === 'upg' ? PROFILE.dailyBump('buyup', 1) : (/^[prsk]$/.test(what) ? PROFILE.dailyBump('look', 1) : []); d.forEach(function (x) { Notify.stamp('ЗАДАНИЕ ДНЯ · +' + PROFILE.rub(x.pay), '#12A150'); }); },
  change: function (what) { if (/^[prsk]$/.test(what)) { var d = PROFILE.dailyBump('look', 1); d.forEach(function (x) { Notify.stamp('ЗАДАНИЕ ДНЯ · +' + PROFILE.rub(x.pay), '#12A150'); }); } },
  fail: function () { Snd.hit && Snd.hit(); hap('light'); },
  look: function (id) { heroLook(GAR3D.hero, id); heroLook(MENU_HERO, id); },
  sel: function (id) { garShow(id); },
};
garageRender.specOf = garSpec; garageRender.onSel = garShow;
$('garageBtn').addEventListener('click', function () { garageOpen(); $('menu').classList.add('hidden'); $('garage').classList.remove('hidden'); UI.garage = true; garageRender._spec = GAR_SPEC; garageRender(GAR_SPEC); garShow(garageSel()); });
$('garBack').addEventListener('click', function () { $('garage').classList.add('hidden'); $('menu').classList.remove('hidden'); UI.garage = false; if (GAR3D.cur) GAR3D.cur.root.visible = false; menuRefresh(); });
$('tasksBtn').addEventListener('click', openTasks);
$('mnDaily').addEventListener('click', openTasks);
$('tasksBack').addEventListener('click', function () { $('tasks').classList.add('hidden'); $('menu').classList.remove('hidden'); });
$('rallyBtn').addEventListener('click', rallyOpen); // этап 5.4
$('mnSeason').addEventListener('click', seasonOpen);
$('seasonBack').addEventListener('click', function () { $('season').classList.add('hidden'); $('menu').classList.remove('hidden'); menuRefresh(); });
$('onbSkip').addEventListener('pointerdown', function (e) { e.stopPropagation(); e.preventDefault(); onbDone(RACE, true); RACE.toast('обучение пропущено', '#d6d9e0'); });
$('rallyBack').addEventListener('click', function () { $('rally').classList.add('hidden'); $('menu').classList.remove('hidden'); });

/* поделиться итогом */
$('shareBtn').addEventListener('click', function () {
  var r = RACE.lastRes; if (!r) return;
  var head = r.role === 'gegich' ? (r.win ? 'Ушёл от полиции на Жиге' : 'Меня прижали на Жиге') : (r.win ? 'Задержал Жигу Гегича' : 'Жига от меня ушла');
  if (r.mode === 'city') head = r.busted ? 'Меня задержали на Жиге' : 'Отработал смену на Жиге';
  var how = share(head + ' в «Гегич: Пакетный режим»: ' + (r.mode === 'city' ? 'свободный город, заказы ' + r.pk + ', выручка ' + PROFILE.rub(r.cityPay || 0) + ', розыск ' + starsTxt(r.maxStars || 0) : 'заказы ' + r.pk + '/' + RACE_PK) + ', ' + r.kmh + ' км/ч, заданий ' + r.tasks + '. Сможешь лучше?');
  if (how === 'copy') $('shareBtn').textContent = 'СКОПИРОВАНО';
});

loadMissions();
Game.init();
renderMissions();
// отладочный доступ для тестового стенда: открыть игру с #debug в адресе
if (/debug/.test(location.hash)) window.__G = { milEnter: milEnter, milExit: milExit, milNearest: milNearest, milXZ: milXZ, milSpots: milSpots, milSeat: milSeat, milOcc: milOcc, MIL_SEATS: MIL_SEATS, MILC: MILC, milFire: milFire, danceStart: danceStart, danceStop: danceStop, danceWheel: danceWheel, DANCES: DANCES, get DNC() { return DNC; }, makeCarModel: makeCarModel, raceDoor: raceDoor, sbxPalCar: sbxPalCar, shareOn: shareOn, spbOnRoad: spbOnRoad, rwCrossAt: rwCrossAt, tlPhase: tlPhase, TL: TL, PEDS: PEDS, raceNpcs: raceNpcs, MIR: MIR, POST: POST, RW: RW, PPL: PPL, PMODELS: PMODELS, raceSandbox: raceSandbox, get SBX() { return SBX; }, WEAPONS: WEAPONS, sbxSelect: sbxSelect, sbxTrace: sbxTrace, sbxFoeSpawn: sbxFoeSpawn, sbxSpot: sbxSpot, sbxExplode: sbxExplode, sbxHurt: sbxHurt, rwLOS: rwLOS, rwGroundH: rwGroundH,  rwInWater: rwInWater, rwInBuilding: rwInBuilding, bqCands: bqCands, bqDrive: function (car) { // этап 7.5: «идеальный» водитель к Вале (тот же, что у полиции и гонщиков) - проверить срок свежести
  var S = RACE.bq; if (!S || !S.s) return { gas: 0, brake: 1, steer: 0 }; if (!car.srU) car.srU = unitState(); var f = S.s, d = Math.hypot(f.x - car.x, f.z - car.z);
  var inp = policeDrive(car, car.srU, 'chase', { net: cityNet(), fChase: S.Ff, fIcpt: null, iD: 0, fZone: null, P: { x: f.x, z: f.z, vx: 0, vz: 0, a: 0 }, zone: { x: f.x, z: f.z, r: 10 }, t: RACE.t, dt: 1 / 30, clear: rwClear, vK: 1 });
  inp.nitro = d > 70 && Math.abs(inp.steer || 0) < 0.25 && Math.hypot(car.vx, car.vz) > 12; inp.ram = false; return inp; }, srDrive: function (car, vK) { if (!car.srU) car.srU = unitState(); car.srVK = vK || 1; var sv = RACE.sr.car; RACE.sr.car = car; var inp = streetAI(RACE, car, 1 / 30); RACE.sr.car = sv; return inp; }, CLOUD: CLOUD, cloudTick: cloudTick, netKeyId: function () { return NET.K ? keyId(NET.K) : null; }, THREE: THREE, playEvent: playEvent, playOrder: playOrder, playTick: playTick, raceCity: raceCity, cityHud: cityHud, cityOffense: cityOffense, carRepaint: carRepaint, renderer: renderer, RACE: RACE, RW: RW, MAP: function () { return MAPID; }, spbRoofH: spbRoofH, NET: NET, Game: Game, raceSolo: raceSolo, raceCountdown: raceCountdown, QL: QL, BENCH: BENCH, applyQualityRuntime: applyQualityRuntime, Notify: Notify, HUD: HUD, PROFILE: PROFILE, PREF: PREF, UI: UI, pauseOpen: pauseOpen, menuRefresh: menuRefresh, POST: POST, LOOK: LOOK, FMAT: FMAT, BATCH_MATS: BATCH_MATS, raceDoor: raceDoor, VSPEC: VSPEC, GAR3D: GAR3D, carImpact: carImpact, carRepair: carRepair, rwGroundH: rwGroundH, carGround: carGround, Snd: Snd, RA: RA, CAMW: CAMW, raceNuke: raceNuke, rwLOS: rwLOS, garModel: garModel, carPrep: carPrep, raceRally: raceRally, rallyRecs: rallyRecs, voiceList: voiceList, voiceFiles: voiceFiles, voiceLast: voiceLast, voiceState: voiceState, voiceBuf: voiceBuf, voiceChain: voiceChain, rSay: rSay };
}
