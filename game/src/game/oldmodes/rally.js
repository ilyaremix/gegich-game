// пакетное ралли
// Этап 13: перенесено из game.js без изменений логики (tools/modules/split.mjs). Описание системы - docs/modules/.
import * as THREE from 'three';
import * as PROFILE from '../../ui/profile.js';
import { resultsFill, rallyRender } from '../../ui/screens.js';
import { SHOP_BY } from '../../play/garage.js';
import { ROUTES, routePath, checkpoints, Ghost, RallyRun, fmtT, fmtD, rallyPay } from '../../play/rally.js';
import { RoadNet } from '../../play/roadnet.js';
import { Snd } from '../audio/snd.js';
import { $, hap } from '../state.js';
import { Game } from '../core/game.js';
import { RW } from '../world/rw.js';
import { rwBaseY } from '../world/rwgraph.js';
import { raceRally } from '../core/racectl.js';
import { raceTrack } from './extras.js';
import { VSPEC } from '../play/race3.js';
import { garModel } from '../boot/boot.js';
import { STOCK_COS } from '../garage/glue.js';

/* ---------- этап 5.4: «Пакетное ралли» - контрольные пункты на время, призрак лучшего заезда ----------
   Маршрут строится по графу улиц через знаковые места (src/play/rally.js), пункты - через ~300 м. Погода - ночь, мосты сведены
   (рекорды честные). Лучший заезд (время, отсечки, призрак) - localStorage 'gegich_rally'. */
var RALLY_NET = null, RALLY_ROUTES = {};
export function rallyRecs() { try { return JSON.parse(localStorage.getItem('gegich_rally') || '{}') || {}; } catch (e) { return {}; } }
function rallySaveRec(id, rec) { var all = rallyRecs(); all[id] = rec; try { localStorage.setItem('gegich_rally', JSON.stringify(all)); } catch (e) { /* место кончилось - без призрака */ try { rec.ghost = ''; all[id] = rec; localStorage.setItem('gegich_rally', JSON.stringify(all)); } catch (e2) {} } }
function rallyRoute(id) {
  if (RALLY_ROUTES[id]) return RALLY_ROUTES[id];
  var route = ROUTES.filter(function (r) { return r.id === id; })[0] || ROUTES[0];
  if (!RALLY_NET) RALLY_NET = new RoadNet(RW.gv);
  var path = RW.spb ? routePath(RALLY_NET, RW.spb.places || [], route) : null;
  if (!path) return null;
  return (RALLY_ROUTES[id] = { route: route, path: path, cps: checkpoints(path, route.step) });
}
export function rallyStart(R) {
  var RT = rallyRoute(R.rallyId); if (!RT) { R.toast('маршрут не построился', '#ff5a5f'); return; }
  var me = R.me, P = RT.path, k = Math.min(P.length - 1, 3), best = rallyRecs()[RT.route.id] || null;
  me.x = P[0][0]; me.z = P[0][1]; me.y = rwBaseY(me.x, me.z); me.a = Math.atan2(-(P[k][0] - P[0][0]), -(P[k][1] - P[0][1])); me.vx = me.vz = 0;
  var gh = best && best.ghost ? Ghost.unpack(best.ghost) : null, gm = null;
  if (gh && gh.len) {
    var GM = garModel(best.car && SHOP_BY[best.car] ? best.car : 'zhiga', STOCK_COS, 'classic');
    gm = new THREE.Mesh(GM.V.body, new THREE.MeshBasicMaterial({ color: '#8fe3ff', transparent: true, opacity: 0.22, depthWrite: false })); gm.renderOrder = 3; R.scene.add(gm);
    GM.V.glass && GM.V.glass.dispose(); GM.V.em && GM.V.em.dispose(); GM.V.dec && GM.V.dec.dispose();
  }
  R.rally = { RT: RT, run: new RallyRun(RT.route, RT.cps, best), rec: new Ghost(), ghost: gh, gm: gm, t0: -1, best: best, gp: {} };
  R.toast('РАЛЛИ: ' + RT.route.n.toUpperCase(), '#FFD400', 'b');
  R.toast(RT.cps.length + ' пунктов · ' + (best ? 'рекорд ' + fmtT(best.t) + ' - догоняй призрака' : 'первый заезд'), '#ffe9b0');
}
export function rallyStop(R) { var L = R.rally; if (L && L.gm) { R.scene.remove(L.gm); L.gm.geometry.dispose(); L.gm.material.dispose(); } }
export function rallyTick(R, dt) {
  var L = R.rally, me = R.me; if (!L || R.ended) return;
  if (R.frozen) return;
  if (L.t0 < 0) L.t0 = R.t;
  var t = R.t - L.t0, ev = L.run.tick(t, me.x, me.z);
  L.rec.rec(t, me.x, me.z, me.a);
  if (ev) {
    var dl = ev.delta === null ? '' : ' · ' + fmtD(ev.delta);
    if (ev.e === 'fin') { L.finT = t; Snd.coin(); R.end('gegich', 'rally', true); }
    else { R.toast('КП ' + (ev.i + 1) + '/' + L.RT.cps.length + dl, ev.delta === null ? '#FFD400' : (ev.delta < 0 ? '#12A150' : '#D9261C'), 'b'); Snd.coin(); hap('light'); }
  }
  if (L.gm) { var p = L.ghost.at(t, L.gp); if (p) { L.gm.visible = !p.end; L.gm.position.set(p.x, rwBaseY(p.x, p.z) + 0.02, p.z); L.gm.rotation.y = p.a; } }
}
export function rallyResults(R, w, r) {
  var L = R.rally, fin = r === 'rally' && L && L.finT !== undefined, t = fin ? L.finT : (L ? L.run.t : 0), best = L ? L.best : null, record = fin && (!best || t < best.t - 0.01);
  var cpN = L ? L.run.splits.length : 0, pay = rallyPay(cpN, fin, record), kmh = Math.round(R.maxSpd * 3.6), id = L ? L.RT.route.id : R.rallyId;
  if (record) rallySaveRec(id, { t: t, splits: L.run.splits.slice(), ghost: L.rec.pack(), car: R.geg ? R.geg.carId : 'zhiga', date: Date.now() });
  var res = { role: 'gegich', win: fin, solo: true, mode: 'rally', fin: fin, record: record, pk: 0, tasks: 0, kmh: kmh, st: R.st || {}, reason: r, t: R.t, car: R.geg ? R.geg.carId : 'zhiga', rallyPay: pay.money, rallyXp: pay.xp };
  var got = PROFILE.applyRace(res); R.lastRes = res;
  var lines = [['маршрут', L ? L.RT.route.n : '-'], ['время', fin ? fmtT(t) : 'сошёл на ' + fmtT(t)], ['пункты', cpN + ' из ' + (L ? L.RT.cps.length : 0)]];
  if (best) lines.push(['прошлый рекорд', fmtT(best.t) + (fin ? ' · ' + fmtD(t - best.t) + ' с' : '')]);
  if (R.geg && R.geg.carId && R.geg.carId !== 'zhiga') lines.push(['машина', (VSPEC[R.geg.carId] || VSPEC.zhiga).name]);
  lines.push(['макс. скорость', kmh + ' км/ч']);
  resultsFill({ verdict: record ? 'НОВЫЙ РЕКОРД' : (fin ? 'ФИНИШ · ' + fmtT(t) : 'СОШЁЛ С ДИСТАНЦИИ'), win: fin, who: 'пакетное ралли · ' + (L ? L.RT.route.n.toLowerCase() : ''),
    sub: record ? fmtT(t) + ' - теперь это твой призрак' : (fin ? (best ? 'рекорд остался ' + fmtT(best.t) : '') : 'без финиша рекорд не считается'),
    money: got.money, xp: got.xp, lvl: got.lvl, up: got.up, daily: got.daily, season: got.season, lines: lines,
    players: [{ g: true, nick: 'Ты', note: fin ? fmtT(t) : 'сошёл' }, { g: true, nick: 'Призрак', note: best ? fmtT(best.t) : 'нет' }],
    caseLine: record ? 'Вася засёк по телефону. Говорит, «быстрее, чем такси»' : (fin ? 'секундомер не врёт: ещё попытка' : 'пакет вернулся в гараж') });
  $('vsAgain').classList.remove('hidden'); $('vsSwap').classList.add('hidden'); $('vsWait').classList.add('hidden');
  $('vsAgain').children[0].textContent = 'ЕЩЁ ЗАЕЗД'; $('vsAgain').children[1].textContent = 'тот же маршрут';
  $('vsOver').classList.remove('hidden'); Game.screen = 'vsover'; document.body.classList.add('results');
  raceTrack.stop();
}
export function rallyOpen() { $('menu').classList.add('hidden'); $('rally').classList.remove('hidden'); rallyRender(ROUTES, rallyRecs(), fmtT, function (id) { $('rally').classList.add('hidden'); raceRally(id); }); }
