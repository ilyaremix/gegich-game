// военная техника
// Этап 13: перенесено из game.js без изменений логики (tools/modules/split.mjs). Описание системы - docs/modules/.
import * as THREE from 'three';
import { spbOnRoad } from '../../world/spb.js';
import { spanGround } from '../../world/bridges.js';
import { cityOffense } from '../../play/city.js';
import { WEAPONS, WIDX } from '../../play/arsenal.js';
import { foeDamage, foeKnock, foeHear } from '../../play/foes.js';
import { milModel, milWheels, milBurn, milRestNodes, milRotor } from '../../vehicles/mil.js';
import { milMats } from '../../vehicles/milmat.js';
import { milState, MIL, tankStep, heliStep, planeStep } from '../../vehicles/milphys.js';
import { PBR } from '../boot/pre.js';
import { $, clamp, hap, hash } from '../state.js';
import { netSend } from '../net/transport.js';
import { IS_TOUCH } from '../net/lobby.js';
import { RW, rwInBuilding } from '../world/rw.js';
import { rwBaseY, rwGroundH, rwInWater } from '../world/rwgraph.js';
import { CM } from '../vehicles/carmodel.js';
import { RACE } from '../core/race.js';
import { RA } from '../core/racectl.js';
import { raceTracer } from '../play/race3.js';
import { raceNpcHit } from '../world/peds.js';
import { SBX, sbxAudio, sbxNorm } from './core.js';
import { sbxAfterHit, sbxApply, sbxExplode, sbxHurt, sbxLaw, sbxPanic, sbxTrace } from './shoot.js';
import { sbxBotHurt } from './bots.js';
import { danceStop } from './dance.js';
import { milBotOut } from './milbots.js';
import { hyp, hyp3 } from '../../core/fmath.js'; // 14: быстрый корень вместо Math.hypot

export var _mlV2, MILC;
var _mlV, _mlM;


/* ---------- этап 10.3-10.4, переделка 12: военная техника - танки, вертолёты, штурмовики ----------
 * по нескольку на город (места - milSpots: открытые площади и прямые проспекты-«полосы», считаются по карте одинаково у всех).
 * Места в технике (MIL_SEATS): 0 - водитель/пилот (ведёт и стреляет основным), 1+ - стрелки со своими турелями (друзья онлайн или боты).
 * Сел (G) - me.mv = id, me.mseat = место; пешеход остаётся «пешком» (me.foot), но шаг, камера, оружие, звук - свои.
 * Физика - vehicles/milphys.js; модели - vehicles/mil.js (свой материал milmat.js). Друзьям: водитель - поле mv в 'rs' (+ hp),
 * стрелок - поле ms [id, место, поворот, наклон]; урон по технике у стрелка - водителю ('rmh'); вылез/взорвал - 'rmv'. */
var MIL_N = { tank: 5, heli: 4, plane: 3 };
var MIL_FIX = [ // знаковые места первыми: танк на Дворцовой, вертолёт на Марсовом поле, штурмовик на Невском (1,4 км без домов)
  { kind: 'tank', ll: [59.93862, 30.31690], a: -2.0 },
  { kind: 'heli', ll: [59.94430, 30.33280], a: 0.4 },
  { kind: 'plane', xz: [-1318, 825], dir: [0.971, 0.238] },
];
export var MIL_ENG = {
  tank: { cyl: 12, idle: 600, red: 2300, body: 60, k0: 2, bright: 0.5, rough: 0.5, half: 0.6, noise: 0.7, pops: 0, diesel: 1, turbo: 0.8 },
  heli: { cyl: 2, idle: 330, red: 820, body: 50, k0: 2, bright: 0.55, rough: 0.15, half: 0.2, noise: 0.9, pops: 0, turbo: 1 },
  plane: { cyl: 16, idle: 2600, red: 9500, body: 300, k0: 6, bright: 1.4, rough: 0.05, half: 0.05, noise: 1, pops: 0, turbo: 1 },
};
// оружие места: [ЛКМ, ПКМ]; sh - снаряд (скорость, сила взрыва), hs - очередь (урон, дальность, разброс), salvo/rest - залп и пауза,
// guide - ракета доворачивает на прицел стрелка, grav - тяжесть снаряда (гранаты, бомбы), from - точки пуска модели (pods/rails/bombs)
export var MIL_SEATS = {
  tank: [
    { n: 'КОМАНДИР', w: [{ n: 'ПУШКА', cd: 2.3, sh: [150, 1.8] }, { n: 'ПУЛЕМЁТ', cd: 0.09, hs: [24, 280, 0.012] }] },
    { n: 'ПУЛЕМЁТЧИК', m: 1, pl: [-0.3, 0.95], cam: [7.5, 2.8], w: [{ n: '«КОРД»', cd: 0.075, hs: [30, 330, 0.011] }, { n: '«КОРД»', cd: 0.075, hs: [30, 330, 0.011] }] },
    { n: 'ГРАНАТОМЁТЧИК', m: 2, pl: [-0.35, 0.75], cam: [7.5, 2.8], w: [{ n: 'АГС-30', cd: 0.3, sh: [75, 0.75], grav: 5 }, { n: 'АГС-30', cd: 0.3, sh: [75, 0.75], grav: 5 }] },
  ],
  heli: [
    { n: 'ПИЛОТ', w: [{ n: 'РАКЕТЫ', cd: 0.2, sh: [95, 1.15], salvo: 8, rest: 3.2, from: 'pods' }, { n: 'ПУШКА', cd: 0.08, hs: [32, 330, 0.014] }] },
    { n: 'ОПЕРАТОР', m: 1, yl: [-1.4, 1.4], pl: [-1.2, 0.25], cam: [14, 3.5], w: [{ n: 'ЯКБ-12,7', cd: 0.045, hs: [26, 380, 0.016] }, { n: 'ПТУР «ШТУРМ»', cd: 3.5, sh: [80, 2.4], guide: 1.8 }] },
    { n: 'БОРТСТРЕЛОК СЛЕВА', m: 2, yl: [-1.25, 1.25], pl: [-1.25, 0.35], cam: [12, 2.5], w: [{ n: 'ПКТ', cd: 0.07, hs: [22, 300, 0.015] }, { n: 'ПКТ', cd: 0.07, hs: [22, 300, 0.015] }] },
    { n: 'БОРТСТРЕЛОК СПРАВА', m: 3, yl: [-1.25, 1.25], pl: [-1.25, 0.35], cam: [12, 2.5], w: [{ n: 'ПКТ', cd: 0.07, hs: [22, 300, 0.015] }, { n: 'ПКТ', cd: 0.07, hs: [22, 300, 0.015] }] },
  ],
  plane: [
    { n: 'ПИЛОТ', w: [{ n: 'ПУШКА', cd: 0.055, hs: [30, 400, 0.01] }, { n: 'РАКЕТЫ', cd: 0.18, sh: [120, 1.2], salvo: 8, rest: 3.2, from: 'pods' }] },
    { n: 'ШТУРМАН-ОПЕРАТОР', m: 0, cam: [24, 5], w: [{ n: 'РАКЕТЫ Х-25', cd: 2.4, sh: [115, 2.0], guide: 2.2, from: 'rails' }, { n: 'БОМБЫ ФАБ-250', cd: 1.1, sh: [0, 2.6], bomb: 1, grav: 9.8, from: 'bombs' }] },
  ],
};
// круги столкновений: [вперёд, вбок, радиус, низ, верх] (м от центра модели) - машины не проезжают сквозь технику
export var MIL_COL = {
  tank: [[2.5, 0, 1.85, 0, 2.3], [0.8, 0, 1.85, 0, 2.3], [-0.85, 0, 1.85, 0, 2.3], [-2.5, 0, 1.85, 0, 2.3]],
  heli: [[6.6, 0, 0.9, 0.3, 2.4], [4.6, 0, 1.15, 0, 2.8], [2.4, 0, 1.25, 0, 3.4], [0.3, 0, 1.25, 0, 3.4], [-1.6, 0, 1.2, 0.2, 3.4], [0.2, -2.4, 0.75, 0.6, 1.9], [0.2, 2.4, 0.75, 0.6, 1.9]],
  plane: [[6.6, 0, 0.6, 0.9, 2.8], [4.0, 0, 0.9, 0.5, 3.0], [1.5, 0, 1.6, 0, 3.2], [-1.2, 0, 1.7, 0, 3.2], [-4.0, 0, 1.4, 1.0, 3.2], [1.8, -2.5, 0.5, 1.0, 2.1], [1.8, 2.5, 0.5, 1.0, 2.1], [1.6, -4.4, 0.5, 1.0, 2.1], [1.6, 4.4, 0.5, 1.0, 2.1]],
};
// 15: вид изнутри (V/C): [узел модели, точка глаза в узле, угол обзора, прицельная марка] - у командира танка прицел наводчика,
// у стрелков - прицел турели с увеличением, у пилотов - кабина
export var MIL_EYE = {
  tank: [['tur', [0.55, 1.02, -0.98], 20, 'tank'], ['m1p', [0, 0.17, 0.32], 30, 'mg'], ['m2p', [0, 0.21, 0.26], 30, 'agl']],
  heli: [['body', [0, 2.7, -4.3], 74, 'cab'], ['m1p', [0, 0.13, -0.45], 28, 'mg'], ['m2p', [0, 0.13, 0.36], 36, 'mg'], ['m3p', [0, 0.13, 0.36], 36, 'mg']],
  plane: [['body', [0, 2.98, -4.7], 76, 'hud'], ['body', [0, 3.2, -3.35], 60, 'bomb']],
};
export var MIL_REACH = { tank: 6.5, heli: 8, plane: 9 }, MIL_DIST = { tank: [11, 3.4], heli: [19, 5], plane: [22, 4.5] };
export var MIL_LTR = { tank: 'Т', heli: 'В', plane: 'С' };
export function milXZ(ll) { return [(ll[1] - 30.34082) * 111320 * Math.cos(59.94396 * Math.PI / 180), -(ll[0] - 59.94396) * 110574]; }
var MILMM = null;
function milMats0() { return MILMM || (MILMM = milMats(PBR, CM)); }
export function milMesh(kind, seed) { return milModel(kind, milMats0(), seed || 0); }
/** свободно ли место радиуса r: не дом, не вода, земля ровная (без платформ и ступеней) */
function milOpen(x, z, r, n) {
  var y0 = rwBaseY(x, z); if (rwInWater(x, z)) return false;
  for (var k = 0; k < (n || 10); k++) { var a = k * Math.PI * 2 / (n || 10), px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
    if (rwInWater(px, pz) || rwInBuilding(px, pz, y0 + 1.2) || Math.abs(rwGroundH(px, pz, y0 + 3) - y0) > 0.45) return false; }
  return true;
}
function milFree(x, z, r) {
  for (var i = 0; i < 60; i++) { var a = i * 2.4, d = i * 1.6, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; if (milOpen(px, pz, r, 8) && milOpen(px, pz, r * 0.5, 6)) return [px, pz]; }
  return [x, z];
}
/** деревья рядом (вертолёту винт) */
function milTrees(R, x, z, r) {
  if (!R.pgrid || !R.props) return false; var gx = Math.floor(x / 16), gz = Math.floor(z / 16), w = Math.ceil(r / 16);
  for (var a = gx - w; a <= gx + w; a++) for (var b = gz - w; b <= gz + w; b++) { var L = R.pgrid[a + ',' + b]; if (L) for (var q = 0; q < L.length; q++) { var P = R.props[L[q]], D = R.propK[P.k].D; if ((D.id === 'tree' || D.r > 0.5) && hyp(P.hx - x, P.hz - z) < r) return true; } }
  return false;
}
/** места техники по карте: знаковые + открытые площади (танки, вертолёты) + прямые проспекты-полосы (самолёты). Одинаково у всех (зависит только от карты). */
export function milSpots(R) {
  if (RW.milSpots) return RW.milSpots;
  var out = [], t0 = performance.now();
  MIL_FIX.forEach(function (S) {
    var p = S.xz ? S.xz.slice() : milXZ(S.ll), a = S.dir ? Math.atan2(-S.dir[0], -S.dir[1]) : S.a;
    if (S.kind !== 'plane') p = milFree(p[0], p[1], S.kind === 'tank' ? 4.2 : 9);
    out.push({ kind: S.kind, x: p[0], z: p[1], a: a });
  });
  var far = function (x, z, kind, dk, da) { for (var i = 0; i < out.length; i++) { var o = out[i], d = hyp(o.x - x, o.z - z); if (d < da || (o.kind === kind && d < dk)) return false; } return true; };
  // открытые места: сетка 30 м, «простор» - какой радиус свободен
  var C = [], RM = 1720;
  for (var gx = -RM; gx <= RM; gx += 30) for (var gz = -RM; gz <= RM; gz += 30) {
    if (gx * gx + gz * gz > RM * RM) continue; var x = gx + (hash(gx, gz) - 0.5) * 12, z = gz + (hash(gz, gx) - 0.5) * 12;
    if (!milOpen(x, z, 4.5, 8)) continue; var r = 4.5; for (var rr = 7; rr <= 22; rr += 5) { if (milOpen(x, z, rr, 14)) r = rr; else break; }
    C.push({ x: x, z: z, r: r });
  }
  // разнести по городу: каждый следующий - самый далёкий от уже поставленных (одинаково у всех - порядок кандидатов задан сеткой)
  var minD = function (x, z) { var m = 1e9; for (var i = 0; i < out.length; i++) m = Math.min(m, hyp(out[i].x - x, out[i].z - z)); return m; };
  var pickFar = function (list, kind, n, mk) { for (var k = 0; k < n; k++) { var best = null, bd = 0; for (var i = 0; i < list.length; i++) { var c = list[i], d = minD(c.x, c.z); if (d > bd) { bd = d; best = c; } } if (!best || bd < 250) return; out.push(mk(best)); } };
  var offRoad = function (x, z, r) { if (!RW.spb || spbOnRoad(RW, x, z)) return !RW.spb; for (var k = 0; k < 8; k++) { var a = k * Math.PI / 4; if (spbOnRoad(RW, x + Math.cos(a) * r, z + Math.sin(a) * r)) return false; } return true; }; // площади и дворы, не проезжая часть
  pickFar(C.filter(function (c) { return c.r >= 17 && c.x * c.x + c.z * c.z < 1550 * 1550 && offRoad(c.x, c.z, 9) && !milTrees(R, c.x, c.z, 11); }), 'heli', MIL_N.heli - 1, function (c) { return { kind: 'heli', x: c.x, z: c.z, a: hash(c.x, 3) * 6.28 }; });
  pickFar(C.filter(function (c) { return c.r >= 7 && c.x * c.x + c.z * c.z < 1550 * 1550 && offRoad(c.x, c.z, 4); }), 'tank', MIL_N.tank - 1, function (c) { return { kind: 'tank', x: c.x, z: c.z, a: hash(c.z, 5) * 6.28 }; });
  // полосы для штурмовиков: от открытой точки по 24 направлениям - сколько метров без домов и воды полосой ±7,5 м
  var best = [];
  C.forEach(function (c) {
    if (c.r < 7 || c.x * c.x + c.z * c.z > 1600 * 1600) return; var bestA = null;
    for (var k = 0; k < 24; k++) {
      var a = k / 24 * Math.PI * 2, fx = -Math.sin(a), fz = -Math.cos(a), rx = Math.cos(a), rz = -Math.sin(a), y0 = rwBaseY(c.x, c.z) + 3, d = 0;
      for (d = 10; d <= 700; d += 10) { var px = c.x + fx * d, pz = c.z + fz * d, ok = !rwInWater(px, pz); for (var o = -7.5; o <= 7.5 && ok; o += 7.5) if (rwInBuilding(px + rx * o, pz + rz * o, y0)) ok = false; if (!ok) break; }
      if (d >= 450 && (!bestA || d > bestA.d)) bestA = { x: c.x, z: c.z, a: a, d: d };
    }
    if (bestA) best.push(bestA);
  });
  pickFar(best, 'plane', MIL_N.plane - 1, function (b) { return { kind: 'plane', x: b.x, z: b.z, a: b.a, run: b.d }; });
  var n = { tank: 0, heli: 0, plane: 0 };
  out.forEach(function (o) { n[o.kind]++; o.id = o.kind + (n[o.kind] > 1 ? n[o.kind] : ''); });
  RW.milSpots = out; RW.milSpotsMs = Math.round(performance.now() - t0);
  return out;
}
export function milReset(R, V) {
  var S = V.spot;
  V.st = milState(V.kind, S.x, rwGroundH(S.x, S.z, rwBaseY(S.x, S.z) + 1), S.z, S.a);
  V.dead = 0; V.by = null; V.remoteBy = null; V.idleT = 0; V.stolen = false; V.cd = [0, 0]; V.salvo = 0; V.rest = 0; V.pod = 0; V.home = [S.x, S.z];
  V.mt = {}; V.mcd = {}; V.crew = {}; V.m.root.visible = true; V.trk0 = null;
  if (V.wk) { milRestNodes(V.m); V.wk = null; } milBurn(V.m, 0);
}
/** 15: остов вместо исчезновения: выгорел (uBurn 1), у танка срывает башню, вертолёт и самолёт падают; горит ~20 с, дымит до возврата */
export function milWreck(R, V) {
  var s = V.st, m = V.m, rnd = function (a, b) { return a + Math.random() * (b - a); };
  V.wk = { t: 0, fall: V.kind !== 'tank' && !s.ground, tv: null }; milBurn(m, 1);
  Object.keys(m.N).forEach(function (k) { if (/^c\d/.test(k)) m.N[k].visible = false; });
  if (m.tur) { V.wk.tv = [rnd(-2.5, 2.5), rnd(7, 10), rnd(-2, 2)]; V.wk.tw = [rnd(-3, 3), rnd(-2, 2), rnd(-3, 3)]; }
  if (m.tail) m.tail.visible = false; s.rpm = 0; s.vy = s.vy || 0; milRotor(m, 0);
  if (V.kind !== 'tank') V.col.forEach(function (c) { c.h = -99; });
}
/** 15: кадр остова: падение летающих, полёт башни, огонь и дым, в конце - уходит в землю (дальше milReset) */
export function milWreckTick(R, V, dt) {
  var w = V.wk; if (!w) return; var s = V.st, m = V.m; w.t += dt;
  if (w.fall) {
    s.vy -= 9.8 * dt; s.x += (s.vx || 0) * dt; s.z += (s.vz || 0) * dt; s.y += s.vy * dt; s.roll += dt * 1.6; s.pitch -= dt * 0.4; if (m.rot) m.rot.rotation.y += dt * 3;
    var g = rwGroundH(s.x, s.z, s.y + 2); if (s.y <= g) { s.y = g; w.fall = false; s.vx = s.vz = s.vy = 0; s.pitch = clamp(s.pitch, -0.25, 0.25); s.roll = clamp(s.roll, -0.6, 0.6); R.boom(s.x, s.y + 1, s.z, 1.3); }
    m.root.position.set(s.x, s.y, s.z); m.root.rotation.set(s.pitch, s.a, -s.roll, 'YXZ');
  }
  if (w.tv && m.tur) { // башня: вверх и вбок, кувырком; падает на корпус или рядом на землю
    var T0 = m.G.nodes.tur[1], p = m.tur.position, off = Math.abs(p.x - T0[0]) > 1.9 || Math.abs(p.z - T0[2]) > 3.6, floor = off ? 0.15 : T0[1];
    w.tv[1] -= 9.8 * dt; p.x += w.tv[0] * dt; p.y += w.tv[1] * dt; p.z += w.tv[2] * dt; m.tur.rotation.x += w.tw[0] * dt; m.tur.rotation.z += w.tw[2] * dt; m.tur.rotation.y += w.tw[1] * dt;
    if (p.y <= floor && w.tv[1] < 0) { p.y = floor; w.tv = null; m.tur.rotation.x = clamp(m.tur.rotation.x % 6.283, -0.5, 0.5); m.tur.rotation.z = clamp(m.tur.rotation.z % 6.283, -0.5, 0.5); }
  }
  var cdx = s.x - R.cam.position.x, cdz = s.z - R.cam.position.z, near = cdx * cdx + cdz * cdz < 360000;
  if (near && w.t < 22 && Math.random() < dt * 14) R.fx.gpu.one('fire', s.x + (Math.random() - 0.5) * 2.4, s.y + 1.4 + Math.random(), s.z + (Math.random() - 0.5) * 3, 0, 2.5, 0, 0.9, '#ff8a3a', 2.2, 0.9);
  if (near && V.dead > 3 && Math.random() < dt * (w.t < 22 ? 7 : 3)) R.fx.emit('dark', s.x, s.y + 2.2, s.z, '#24211f', 1, 1.2, 2.6, 2.4);
  if (V.dead < 2) m.root.position.y -= dt * 1.4;
}
export function milInit(R) {
  milStop(R);
  R.mil = []; R.milById = {}; MILC.length = 0;
  milSpots(R).forEach(function (S, i) {
    var V = { id: S.id, kind: S.kind, spot: S, m: milMesh(S.kind, i * 1.7 + 0.3), rotA: 0, tailA: 0, col: [] };
    (MIL_COL[S.kind] || []).forEach(function () { var c = { x: 0, z: 0, r: 1, h: 2, y0: 0, mil: V }; V.col.push(c); MILC.push(c); R.dyn.push(c); });
    R.scene.add(V.m.root); milReset(R, V); R.mil.push(V); R.milById[V.id] = V;
  });
  // 15: HUD техники - тёмная панель: значок корпуса и башни (или авиагоризонт), прочность, скорость/высота, оружие с перезарядкой, экипаж
  if (!$('milHud')) { var h = document.createElement('div'); h.id = 'milHud'; h.innerHTML = '<svg class="mi" viewBox="-24 -24 48 48"><g class="hz"><rect x="-60" y="-60" width="120" height="60" class="sky"/><rect x="-60" y="0" width="120" height="60" class="gnd"/><line x1="-60" y1="0" x2="60" y2="0"/></g><g class="hl"><rect x="-7" y="-12" width="14" height="24" rx="2"/><g class="tu"><circle r="5"/><line x1="0" y1="0" x2="0" y2="-17"/></g></g><g class="pl"><path d="M-14 0h9l3 4 3-4h9" /><circle r="1.4"/></g></svg>'
    + '<div class="mb"><b class="n"></b><span class="mlbar"><i></i></span><span class="s mono"></span></div><div class="w"></div><div class="c"></div>'; (document.querySelector('#rHud .sc') || document.body).appendChild(h); }
  if (!$('milGun')) { var gk = document.createElement('i'); gk.id = 'milGun'; document.body.appendChild(gk); }
}
export function milStop(R) {
  (R.mil || []).forEach(function (V) { R.scene && R.scene.remove(V.m.root); (V.col || []).forEach(function (c) { var k = R.dyn ? R.dyn.indexOf(c) : -1; if (k >= 0) R.dyn.splice(k, 1); }); });
  R.mil = []; R.milById = {}; R.milNear = null; MILC.length = 0;
  if (R.me) { R.me.mv = null; R.me.mseat = 0; } document.body.classList.remove('milon');
  (R.sbBots || []).forEach(function (b) { if (b.mv) { b.mv = null; if (b.h) b.h.root.visible = true; } });
}
function milWorld(kind) {
  if (kind === 'tank') return { ground: function (x, z, y) { return rwGroundH(x, z, y); },
    block: function (x, z, y, r) { if (rwInWater(x, z)) return true; for (var k = 0; k < 6; k++) { var a = k * Math.PI / 3; if (rwInBuilding(x + Math.cos(a) * r * 0.85, z + Math.sin(a) * r * 0.85, y + 1.2)) return true; } return false; } };
  // 15.7: поднятый пролёт разводного моста - «земля» только у самой его плоскости (±2,5 м); под ним и над ним - пролёт свободен
  // (раньше вся наклонная плоскость пролёта над рекой считалась землёй - самолёт «взрывался об ничто» на высоте 30-40 м)
  return { ground: function (x, z, y) { if (RW.spanOn && RW.spans) { var sg = spanGround(RW.spans, x, z); if (sg && !sg.gap && Math.abs(y - 2 - sg.h) > 2.5) return y - 2 > sg.h ? sg.h : -1.3; } return rwGroundH(x, z, y); }, block: function (x, z, y, r) { return !!rwInBuilding(x, z, y + 0.5) || !!rwInBuilding(x + r, z, y + 1) || !!rwInBuilding(x - r, z, y + 1) || !!rwInBuilding(x, z + r, y + 1) || !!rwInBuilding(x, z - r, y + 1); },
    water: function (x, z) { return rwInWater(x, z); } };
}
/** кто где сидит: [место] = id (водитель - V.by/V.remoteBy, стрелки - я, друзья по полю ms, боты) */
export function milOcc(R, V) {
  var occ = [V.by || V.remoteBy || null], me = R.me;
  if (me.mv === V.id && me.mseat > 0) occ[me.mseat] = me.id;
  R.list.forEach(function (c) { if (c.remote && Array.isArray(c.ms) && c.ms[0] === V.id) { var s = c.ms[1] | 0; if (s > 0 && !occ[s]) occ[s] = c.id; } });
  (R.sbBots || []).forEach(function (b) { if (b.mv && b.mv.V === V && !occ[b.mv.s]) occ[b.mv.s] = b.id; });
  return occ;
}
export function milFreeSeat(R, V, from) { var occ = milOcc(R, V), S = MIL_SEATS[V.kind]; for (var i = from || 0; i < S.length; i++) if (!occ[i]) return i; return -1; }
export function milNearest(R) {
  var me = R.me, best = null, bd = 1e9;
  (R.mil || []).forEach(function (V) { if (V.dead > 0) return; var d = hyp(V.st.x - me.x, V.st.z - me.z); if (d < MIL_REACH[V.kind] && d < bd && me.y < V.st.y + 3.5 && milFreeSeat(R, V) >= 0) { bd = d; best = V; } });
  return best;
}
function milHint(R, V, seat) {
  var S = MIL_SEATS[V.kind][seat], k = V.kind;
  if (seat > 0) return IS_TOUCH ? 'экран - прицел · ОГОНЬ - ' + S.w[0].n + (S.w[1].n !== S.w[0].n ? ' · ЦЕЛЬ - ' + S.w[1].n : '') : 'мышь - прицел · ЛКМ - ' + S.w[0].n + (S.w[1].n !== S.w[0].n ? ' · ПКМ - ' + S.w[1].n : '') + ' · 1-' + MIL_SEATS[k].length + ' - место · G - вылезти';
  return IS_TOUCH ? (k === 'tank' ? 'джойстик - ход, экран - башня, ОГОНЬ - пушка, ЦЕЛЬ - пулемёт' : k === 'heli' ? 'ПРЫЖОК - вверх, нитро - вниз, джойстик - наклон, экран - курс' : 'джойстик вверх - газ, экран - куда лететь, ОГОНЬ - пушка, ЦЕЛЬ - ракеты')
    : (k === 'tank' ? 'W/S - ход · A/D - разворот · мышь - башня · ЛКМ - пушка · ПКМ - пулемёт · 1-3 - место · G - вылезти' : k === 'heli' ? 'пробел - вверх · Shift - вниз · W/S - вперёд-назад · A/D - вбок · мышь - курс · ЛКМ - ракеты · ПКМ - пушка · 1-4 - место' : 'W - газ · S - тормоз · мышь - куда лететь · A/D - крен · ЛКМ - пушка · ПКМ - ракеты · взлёт от 130 км/ч · 2 - штурман');
}
export function milEnter(R, V, seat) {
  var me = R.me, s = V.st; if (me.dance) danceStop(R);
  if (seat === undefined) seat = milFreeSeat(R, V); if (seat < 0) { R.toast('МЕСТ НЕТ', '#aab0bc'); return; }
  me.mv = V.id; me.mseat = seat; if (seat === 0) { V.by = me.id; V.remoteBy = null; } V.idleT = 0; me.vx = me.vz = 0; me.down = 0; R.camMode = 0; R.camPos = null; R.aimHeld = false; R.rmb = false; R.mouseFire = false;
  R.footYaw = s.a; R.footPitch = V.kind === 'plane' && !seat ? 0.04 : -0.16; V.aimT = 0; V.aim = null; R.milCam = null; R.milD = undefined; milSightSet(R, false);
  document.body.classList.add('milon'); if (SBX.vm) SBX.vm.root.visible = false; RA.click(); hap('medium');
  R.toast(MIL[V.kind].n + ' · ' + MIL_SEATS[V.kind][seat].n, '#9be564', 'b');
  milHint(R, V, seat).split(/ · |, /).reduce(function (a, w) { var l = a[a.length - 1]; if (l && (l + ' · ' + w).length <= 44) a[a.length - 1] = l + ' · ' + w; else a.push(w); return a; }, []).forEach(function (l) { R.toast(l, '#d6d9e0'); });
  V.stolen = true; // 12: угон техники розыска не даёт (полицию зовут только взрыв машины и убийство)
  if (seat === 0) { R.sbMil = (R.sbMil || 0) + 1; R.stat('steal', 1); }
}
/** пересесть на место n (1-4); с места пилота в воздухе - нельзя */
export function milSeat(R, n) {
  var me = R.me, V = R.milById && R.milById[me.mv]; if (!V) return false;
  var S = MIL_SEATS[V.kind]; if (n < 0 || n >= S.length || n === me.mseat) return true;
  if (milOcc(R, V)[n]) { R.toast('МЕСТО ЗАНЯТО', '#aab0bc'); return true; }
  if (me.mseat === 0 && V.kind !== 'tank' && !V.st.ground) { R.toast('В ВОЗДУХЕ ПИЛОТА НЕ БРОСИШЬ', '#ff7a1a'); return true; }
  if (me.mseat === 0) { V.by = null; V.st.vF = 0; }
  if (n === 0) { if (V.remoteBy) { R.toast('МЕСТО ЗАНЯТО', '#aab0bc'); return true; } V.by = me.id; }
  me.mseat = n; R.milCam = null; R.milD = undefined; V.aimT = 0; RA.click(); milSightSet(R, R.milSight);
  R.toast(MIL_SEATS[V.kind][n].n, '#9be564', 'b'); return true;
}
/** вылезти; force - без проверки (разбился, сменился режим) */
export function milExit(R, force) {
  var me = R.me, V = R.milById && R.milById[me.mv]; if (!V) { me.mv = null; me.mseat = 0; document.body.classList.remove('milon'); return; }
  var s = V.st;
  if (!force) {
    if (V.kind === 'tank' ? Math.abs(s.vF || 0) > 3 || (s.sp || 0) > 3 : (!s.ground || hyp(s.vx, s.vz) > 4)) { R.toast(V.kind === 'tank' ? 'СНАЧАЛА ОСТАНОВИСЬ' : 'СНАЧАЛА ПРИЗЕМЛИСЬ', '#aab0bc'); return; }
  }
  var seat = me.mseat || 0, side = (V.kind === 'tank' ? 2.9 : V.kind === 'heli' ? 3.2 : 4.4) * (seat % 2 ? 1 : -1), rx = Math.cos(s.a), rz = -Math.sin(s.a), ex = s.x - rx * side, ez = s.z - rz * side;
  if (rwInWater(ex, ez) || rwInBuilding(ex, ez, s.y + 0.5)) { ex = s.x + rx * side; ez = s.z + rz * side; }
  if (rwInWater(ex, ez) || rwInBuilding(ex, ez, s.y + 0.5)) { ex = s.x; ez = s.z; }
  if (seat === 0) V.by = null;
  me.mv = null; me.mseat = 0; V.idleT = 0; me.x = ex; me.z = ez; me.y = rwGroundH(ex, ez, s.y + 1.5); me.vx = me.vz = 0; me.vy = 0; me.jmp = false; me.a = s.a;
  if (!force && seat === 0) { s.vx = s.vz = s.vy = 0; s.vF = 0; s.w = 0; }
  R.footYaw = s.a; R.footPitch = -0.05; R.camPos = null; R.milCam = null; if (R.frig) R.frig.reset(); milSightSet(R, false);
  document.body.classList.remove('milon'); RA.click();
  (R.sbBots || []).forEach(function (b) { if (b.mv && b.mv.V === V) milBotOut(R, b); }); // боты-стрелки вылезают с тобой
  if (!R.solo && seat === 0) netSend({ t: 'rmv', i: V.id, p: [Math.round(s.x * 10) / 10, Math.round(s.y * 10) / 10, Math.round(s.z * 10) / 10, Math.round(s.a * 100) / 100] });
}
/** 15: вид изнутри - прицел/кабина (V или C); марка прицела - #milSight по виду места */
export function milSightSet(R, on) {
  R.milSight = !!on; var V = R.milById && R.milById[R.me.mv], E = V && MIL_EYE[V.kind][R.me.mseat || 0];
  if (!E) R.milSight = false;
  var el = $('milSight'); if (!el) { el = document.createElement('div'); el.id = 'milSight'; el.innerHTML = '<i class="ms-c"></i><i class="ms-l"></i><i class="ms-r"></i><i class="ms-d"></i><b class="ms-z mono"></b>'; (document.querySelector('#rHud .sc') || document.body).appendChild(el); }
  el.className = R.milSight ? 'ms-' + E[3] : ''; document.body.classList.toggle('milsight', R.milSight); R.milCam = null;
}
/* шаг: вместо raceFootStep, когда me.mv */
export function milStep(R, me, inp, dt) {
  var V = R.milById && R.milById[me.mv]; if (!V || V.dead > 0) { milExit(R, true); return; }
  var s = V.st;
  if ((me.mseat || 0) > 0) { me.x = s.x; me.z = s.z; me.y = s.y; me.a = s.a; me.vx = s.vx || 0; me.vz = s.vz || 0; me.vy = 0; me.vF = s.sp || 0; me.jmp = false; me.down = 0; me.sprint = false; return; } // стрелок едет с техникой
  var W = V.W || (V.W = milWorld(V.kind)), lock = me.wasted || R.jail > 0 || R.frozen || R.ended;
  var mi = { mz: lock ? 0 : inp.mz || 0, mx: lock ? 0 : inp.mx || 0, up: !lock && inp.jump ? 1 : 0, down: !lock && inp.nitro ? 1 : 0, yaw: R.footYaw, pitch: R.footPitch };
  var x0 = s.x, z0 = s.z, a0 = s.a;
  if (V.kind === 'tank') { mi.yaw = V.aimYaw === undefined ? R.footYaw : V.aimYaw; mi.pitch = V.aimPit || 0; tankStep(s, mi, dt, W); if (s.hit) { s.hit = 0; if (Math.abs(s.vF) > 4) R.shk.kick(0, 0.3, 0, 0.05, { f: 6, d: 10, dur: 0.4 }); } milCrush(R, V); }
  else if (V.kind === 'heli') { heliStep(s, mi, dt, W); if (s.hit) { s.hit = 0; milHurt(R, me, 30, 'wall'); } if (s.rpm > 0.5 && s.alt < 4) milCrush(R, V); }
  else { planeStep(s, mi, dt, W); if (s.ground && s.sp > 3) milCrush(R, V); }
  if (s.crash) { milDestroy(R, V, true, s.crash); return; }
  me.x = s.x; me.z = s.z; me.y = s.y; me.a = s.a; me.vx = s.vx; me.vz = s.vz; me.vy = 0; me.vF = s.sp; me.jmp = false; me.down = 0; me.sprint = false;
}
/** гусеницы и катки: сколько проехала каждая сторона (ход + разворот) */
export function milTracks(V, dt) {
  if (V.kind !== 'tank' || !V.m.wheels.length) return;
  var s = V.st, p = V.trk0 || (V.trk0 = [s.x, s.z, s.a]), dx = s.x - p[0], dz = s.z - p[1], fw = dx * -Math.sin(s.a) + dz * -Math.cos(s.a), da = sbxNorm(s.a - p[2]);
  p[0] = s.x; p[1] = s.z; p[2] = s.a; if (Math.abs(fw) > 20) return;
  var turn = da * 1.37; milWheels(V.m, fw - turn, fw + turn);
}
/** танк давит машины, людей, мелочь; самолёт на разбеге и вертолёт у земли - тоже */
function milCrush(R, V) {
  var s = V.st, me = R.me, sp = hyp(s.vx, s.vz); if (sp < 1.2) return;
  var r = V.kind === 'tank' ? 3.6 : V.kind === 'heli' ? 5 : 6.5, ux = s.vx / sp, uz = s.vz / sp;
  R.traffic.forEach(function (T) { if (T.stolen || T.wreck > 0) return; if (hyp(T.x - s.x, T.z - s.z) < r + 1.2) { R.trafficHit(T, 999, me); RA.boom && RA.crash && RA.crash(0.6); R.shk.kick(ux, 0.4, uz, 0.05, { f: 5, d: 9, dur: 0.4 }); } });
  R.parkedCars.forEach(function (P) { if (!P.taken && !P.crushed && hyp(P.x - s.x, P.z - s.z) < r + 1) { P.crushed = 1; R.boom(P.x, (P.y || 0) + 0.6, P.z, 0.7); if (P.m) P.m.scale.y = 0.45; if (R.city) cityOffense(R, 'wreck'); } });
  R.npcs.forEach(function (n) { if ((n.st === 'walk' || n.st === 'flee' || n.st === 'stand') && hyp(n.x - s.x, n.z - s.z) < r) { raceNpcHit(R, n, ux * sp * 0.8, uz * sp * 0.8, true); if (R.city) cityOffense(R, 'kill'); } });
  (R.foes || []).forEach(function (f) { if (f.st === 'dead' || hyp(f.x - s.x, f.z - s.z) > r || f.y > s.y + 3) return; var q = foeDamage(f, 999, 0, { id: me.id }); foeKnock(f, ux * 9, 4, uz * 9); sbxAfterHit(R, f, q, WEAPONS[WIDX.rpg]); });
  var crushP = function (P) { if (P.st || hyp(P.x - s.x, P.z - s.z) > r) return; R.knock(P, R.propK[P.k].D, { x: s.x, z: s.z, vx: s.vx * 1.3, vz: s.vz * 1.3 }, sp, false); };
  if (R.pgrid) { var gx = Math.floor(s.x / 16), gz = Math.floor(s.z / 16); for (var a = gx - 1; a <= gx + 1; a++) for (var b = gz - 1; b <= gz + 1; b++) { var L = R.pgrid[a + ',' + b]; if (L) for (var q = 0; q < L.length; q++) crushP(R.props[L[q]]); } }
  else R.props.forEach(crushP);
}
export var MIL_ARM = { tank: [0.12, 0.5], heli: [0.55, 1], plane: [0.55, 1] };
/** урон технике: я за рулём - сразу; стрелок - водителю ('rmh'), если он друг; техника без водителя - у меня */
export function milHurt(R, me, amt, why, net) {
  var V = R.milById && R.milById[me.mv]; if (!V || V.dead > 0) return;
  var A = MIL_ARM[V.kind], k = why === 'boom' ? A[1] : A[0], d = amt * k;
  if (V.kind === 'plane' && !V.st.ground && why !== 'boom' && (V.st.sp || 0) > 40) d *= 0.3; // 15.7: по быстрому самолёту из автоматов с земли почти не попасть
  V.hitT = 0.25; R.shk.kick(Math.random() - 0.5, 0, Math.random() - 0.5, 0.015, { rp: 0.008, f: 8, d: 12, dur: 0.25 }); hap('light');
  if (SBX.hud) SBX.hud.hurt(d * 0.3);
  if (V.remoteBy && V.by !== me.id) { if (!net) netSend({ t: 'rmh', i: V.id, d: Math.round(d), to: V.remoteBy }); return; }
  V.st.hp -= d; if (V.st.hp <= 0) milDestroy(R, V, true, why);
}
/** взорвался: внутри - выкидывает и «ПОТРАЧЕНО» */
export function milDestroy(R, V, mine, why) {
  var s = V.st, me = R.me, inside = me.mv === V.id;
  if (V.dead > 0) return; V.dead = 40; // сразу: взрыв ниже бьёт по технике рядом (и по этой же - без повторного взрыва)
  R.boom(s.x, s.y + 1.2, s.z, 2.2); setTimeout(function () { if (RACE.active) RACE.boom(s.x + 2, s.y + 2, s.z - 1, 1.4); }, 260);
  R.fx.gpu.burst('dark', s.x, s.y + 2, s.z, '#2a2624', R.fx.n(26), 3, 5, 3, 0, 0, { size: 4, spread: 4 });
  if (inside) { milExit(R, true); sbxExplode(R, s.x, s.y + 1, s.z, true, 1.6); if (me.hp > 0 && !me.wasted) sbxHurt(R, me, 999, 'boom'); }
  else if (mine) sbxExplode(R, s.x, s.y + 1, s.z, true, 1.4);
  if (why === 'water' && R.fx) R.fx.emit('splash', s.x, 0, s.z, '#cfe8ff', 40, 9, 1.2, 3);
  (R.sbBots || []).forEach(function (b) { if (b.mv && b.mv.V === V) { milBotOut(R, b); sbxBotHurt(R, b, 999, null, 0, 0); } });
  if (why === 'water') V.m.root.visible = false; else milWreck(R, V); V.by = null; V.remoteBy = null;
  R.toast(MIL[V.kind].n + ' - ' + (why === 'water' ? 'НА ДНЕ' : why === 'wall' ? 'ВРЕЗАЛСЯ В ДОМ' : why === 'ground' ? 'РАЗБИЛСЯ О ЗЕМЛЮ' : 'СБИЛИ'), '#ff7a1a'); // 15.7: видно, отчего взорвался
  if (!R.solo && mine) netSend({ t: 'rmv', i: V.id, d: 1 });
}
/** куда смотрит прицел: точка на стене/земле/цели (10 раз в секунду) */
export function milAim(R, V, dt) {
  V.aimT = (V.aimT || 0) - dt; if (V.aimT > 0 && V.aim) return V.aim;
  V.aimT = 0.1; var cam = R.cam, s = V.st, d = cam.getWorldDirection(_mlV), cp = cam.position;
  var t0 = hyp3(cp.x - s.x, cp.y - s.y - 1.5, cp.z - s.z) + (V.kind === 'tank' ? 4.5 : 9), h = sbxTrace(R, cp.x, cp.y, cp.z, d.x, d.y, d.z, t0, 650, null, V);
  V.aim = [cp.x + d.x * h.t, cp.y + d.y * h.t, cp.z + d.z * h.t];
  if (V.kind === 'tank' && !(R.me.mseat > 0)) { var gy = s.y + 2.1, dx = V.aim[0] - s.x, dz = V.aim[2] - s.z; V.aimYaw = Math.atan2(-dx, -dz); V.aimPit = Math.atan2(V.aim[1] - gy, hyp(dx, dz)) - s.pitch; }
  return V.aim;
}
export function milPt(V, local, node) { _mlV2.fromArray(local); (node || V.m.body).localToWorld(_mlV2); return _mlV2.clone(); }
/** турель места: поворот и наклон к точке aim (с пределами), плавно */
export function milMountAim(V, seat, aim, dt) {
  var S = MIL_SEATS[V.kind][seat], m = S.m, N = V.m.N; if (!m || !N['m' + m + 'y']) return;
  var Y = N['m' + m + 'y'], P = N['m' + m + 'p'], cur = V.mt[seat] || (V.mt[seat] = [0, 0]);
  Y.parent.updateMatrixWorld(true); _mlM.copy(Y.parent.matrixWorld).invert(); _mlV.fromArray(aim).applyMatrix4(_mlM).sub(Y.position);
  var rest = Y.userData.r0 === undefined ? (Y.userData.r0 = Y.rotation.y) : Y.userData.r0;
  var yaw = sbxNorm(Math.atan2(-_mlV.x, -_mlV.z) - rest), pit = Math.atan2(_mlV.y - (P ? P.position.y : 0), hyp(_mlV.x, _mlV.z));
  if (S.yl) yaw = clamp(yaw, S.yl[0], S.yl[1]); pit = clamp(pit, S.pl[0], S.pl[1]);
  var k = Math.min(1, dt * 7); cur[0] += sbxNorm(yaw - cur[0]) * k; cur[1] += (pit - cur[1]) * k;
}
export function milMountPose(V) {
  var N = V.m.N; for (var s in V.mt) { var S = MIL_SEATS[V.kind][s]; if (!S || !S.m) continue; var Y = N['m' + S.m + 'y'], P = N['m' + S.m + 'p']; if (!Y) continue; if (Y.userData.r0 === undefined) Y.userData.r0 = Y.rotation.y; Y.rotation.y = Y.userData.r0 + V.mt[s][0]; if (P) P.rotation.x = V.mt[s][1]; }
}
/** выстрел снарядом/ракетой/гранатой/бомбой из пула ракет РПГ (sbxRockets летит, sbxExplode взрывает) */
function milProj(R, o, dir, sp, kk, w, vx, vy, vz, src) {
  var k = R.sbRk.filter(function (q) { return !q.on; })[0] || R.sbRk[0];
  k.on = true; k.own = true; k.kk = kk; k.x = o.x; k.y = o.y; k.z = o.z; k.vx = dir.x * sp + (vx || 0); k.vy = dir.y * sp + (vy || 0); k.vz = dir.z * sp + (vz || 0); k.t = 0; k.g.visible = true;
  k.grav = w && w.grav || 0; k.guide = w && w.guide || 0; k.life = w && (w.bomb || w.grav) ? 9 : 4; k.bomb = !!(w && w.bomb); k.aimV = null; k.src = src || null;
  k.g.position.copy(o); k.g.lookAt(o.x + dir.x, o.y + dir.y, o.z + dir.z);
  if (!R.solo) netSend({ t: 'rsx', k: 'k', p: [o.x, o.y, o.z, k.vx / Math.max(1, hyp3(k.vx, k.vy, k.vz)), k.vy / Math.max(1, hyp3(k.vx, k.vy, k.vz)), k.vz / Math.max(1, hyp3(k.vx, k.vy, k.vz))].map(function (v) { return Math.round(v * 100) / 100; }) });
  return k;
}
/** стрельба места seat (0 - водитель); who - кто стреляет (я или бот), aim - точка прицела */
export function milFire(R, V, wi, dt, seat, aim, bot) {
  seat = seat || 0; var S = MIL_SEATS[V.kind][seat], w = S.w[wi], s = V.st, me = R.me, ga = sbxAudio(), G = V.m.G, key = seat + '_' + wi;
  if (!w) return;
  if (w.salvo && (V.rest || 0) > 0) return;
  if ((V.mcd[key] || 0) > 0) return; V.mcd[key] = w.cd;
  aim = aim || milAim(R, V, 0);
  V.m.root.updateMatrixWorld(true);
  var o, dir;
  if (seat === 0 && V.kind === 'tank') { o = wi === 0 ? milPt(V, G.muzzle, V.m.gun) : milPt(V, G.mg, V.m.gun); dir = milPt(V, [0, 0, -100], V.m.gun).sub(milPt(V, [0, 0, 0], V.m.gun)).normalize(); if (wi === 1) dir = new THREE.Vector3(aim[0] - o.x, aim[1] - o.y, aim[2] - o.z).normalize(); }
  else if (S.m) { var P = V.m.N['m' + S.m + 'p']; o = milPt(V, G.mounts[S.m], P); var bd = milPt(V, [0, 0, -100], P).sub(milPt(V, [0, 0, 0], P)).normalize(); dir = new THREE.Vector3(aim[0] - o.x, aim[1] - o.y, aim[2] - o.z).normalize(); if (dir.dot(bd) < 0.985) dir.copy(bd); }
  else { var list = w.from ? G[w.from] : null, at = list ? list[(V.pod++) % list.length] : G.gunAt; o = milPt(V, at); dir = new THREE.Vector3(aim[0] - o.x, aim[1] - o.y, aim[2] - o.z).normalize(); var fw = milPt(V, [0, 0, -100]).sub(milPt(V, [0, 0, 0])).normalize(); if (!w.guide && dir.dot(fw) < 0.5) dir.lerp(fw, 0.6).normalize(); if (w.bomb) dir.set(0, -1, 0); }
  if (w.sh) {
    var k = milProj(R, o, dir, w.sh[0] + (V.kind === 'tank' || w.bomb ? 0 : hyp(s.vx, s.vz) * 0.9), w.sh[1], w, w.bomb ? s.vx : 0, w.bomb ? s.vy : 0, w.bomb ? s.vz : 0, V);
    if (w.guide) { k.aimV = V; k.seat = seat; k.bot = bot || null; }
    if (ga) { if (V.kind === 'tank' && !seat) ga.boom(0.9, 0); else if (w.bomb) ga.shot(WEAPONS[WIDX.deagle].sfx, 0.3, 0); else ga.rocket(w.grav ? 0.45 : 0.8); }
    R.fx.gpu.one('flash', o.x + dir.x, o.y + dir.y, o.z + dir.z, 0, 0, 0, 0.12, '#ffcf80', V.kind === 'tank' && !seat ? 4 : 1.6);
    if (!w.bomb) R.fx.emit('smoke', o.x, o.y, o.z, '#bbb', V.kind === 'tank' && !seat ? 18 : 6, V.kind === 'tank' && !seat ? 4 : 1.5, 1.4, V.kind === 'tank' && !seat ? 2.2 : 1.2);
    if (!bot) { if (V.kind === 'tank' && !seat) { R.shk.kick(-dir.x, 0.3, -dir.z, 0.09, { rp: 0.04, f: 4, d: 7, dur: 0.6 }); s.vF -= 1.2; } else R.shk.kick(-dir.x, 0, -dir.z, 0.012, { rp: 0.006, f: 7, d: 12, dur: 0.25 }); }
    if (V.kind === 'tank' && !seat && wi === 0) { // 15: откат ствола, корпус качнуло, пыль кольцом с земли от дульной волны
      V.recT = 0; V.shotN = (V.shotN || 0) + 1; s.dPv = (s.dPv || 0) + MIL.tank.kick * Math.cos(s.tur); s.dRv = (s.dRv || 0) - MIL.tank.kick * 0.7 * Math.sin(s.tur);
      var gy0 = rwGroundH(o.x + dir.x * 2, o.z + dir.z * 2, o.y); if (o.y - gy0 < 4) R.fx.emit('dust', o.x + dir.x * 2, gy0 + 0.3, o.z + dir.z * 2, '#a89c8c', 16, 7, 1.7, 0.5); }
    if (w.salvo) { V.salvo++; if (V.salvo >= w.salvo) { V.salvo = 0; V.rest = w.rest; } }
  } else {
    var sp = w.hs[2], up = _mlV.set(0, 1, 0), rt = new THREE.Vector3().crossVectors(dir, up).normalize(), uv = new THREE.Vector3().crossVectors(rt, dir).normalize();
    var pd = dir.clone().addScaledVector(rt, (Math.random() - 0.5) * 2 * sp).addScaledVector(uv, (Math.random() - 0.5) * 2 * sp).normalize();
    var h = sbxTrace(R, o.x, o.y, o.z, pd.x, pd.y, pd.z, 0.8, w.hs[1], null, V), ex = o.x + pd.x * h.t, ey = o.y + pd.y * h.t, ez = o.z + pd.z * h.t;
    var wo = V.wo || (V.wo = Object.assign({}, WEAPONS[WIDX.ak], { id: 'mil' + V.kind, push: 5, head: 1.3, pellets: 1 }));
    if (h.k !== 'none' && !(bot && h.k === 'pl')) { var r = sbxApply(R, h, wo, pd, w.hs[0], ex, ey, ez); if (r && SBX.hud && !bot) SBX.hud.hit(!!r.dead); if (h.k === 'wall' && Math.random() < 0.3) R.fx.emit('dust', ex, ey, ez, '#9a9088', 3, 2, 0.6, 1.2); }
    raceTracer(R, o.x, o.y, o.z, ex, ey, ez); R.trBuf.push([o.x, o.y, o.z, ex, ey, ez].map(function (v) { return Math.round(v * 10) / 10; }));
    R.fx.gpu.one('flash', o.x + pd.x * 0.5, o.y + pd.y * 0.5, o.z + pd.z * 0.5, 0, 0, 0, 0.04, '#ffcf80', 0.9);
    if (S.m || V.kind === 'tank') { var cdx = o.x - R.cam.position.x, cdz = o.z - R.cam.position.z; if (cdx * cdx + cdz * cdz < 3600) R.fx.gpu.casing(o.x - dir.x * 0.7, o.y, o.z - dir.z * 0.7, rt.x, rt.z, s.vx || 0, s.vz || 0); } // 15: гильзы из турелей
    if (ga) { var dc = hyp(o.x - R.cam.position.x, o.z - R.cam.position.z); ga.shot(seat || V.kind === 'tank' ? WEAPONS[WIDX.ak].sfx : WEAPONS[WIDX.deagle].sfx, bot ? clamp(0.6 - dc / 120, 0.08, 0.5) : 0.75, 0); }
    if (!bot) R.shk.kick(-dir.x, 0, -dir.z, 0.004, { rp: 0.002, f: 9, d: 14, dur: 0.15 });
    if (!R.solo && R.trBuf.length >= 3) { netSend({ t: 'rtr', s: R.trBuf.slice(-4), w: WIDX.ak }); R.trBuf = []; }
  }
  if (!bot) { R.sbShots++; R.sbCombatT = 3; R.sbFired = R.t; }
  foeHear(R.foes || [], s.x, s.z, 110, { law: sbxLaw(R), id: me.id }); sbxPanic(R, s.x, s.z, 70);
}
/** управляемые ракеты доворачивают на прицел стрелка (из sbxRockets) */
export function milGuide(R, k, dt) {
  if (!k.guide || !k.aimV) return; var V = k.aimV, me = R.me, aim = null;
  if (k.bot) aim = k.bot.mvAim; else if (me.mv === V.id && (me.mseat || 0) === k.seat) aim = V.aim;
  if (!aim) return;
  var sp = hyp3(k.vx, k.vy, k.vz) || 1, tx = aim[0] - k.x, ty = aim[1] - k.y, tz = aim[2] - k.z, tl = hyp3(tx, ty, tz) || 1;
  var f = Math.min(1, dt * k.guide); k.vx += (tx / tl * sp - k.vx) * f; k.vy += (ty / tl * sp - k.vy) * f; k.vz += (tz / tl * sp - k.vz) * f;
  var l = hyp3(k.vx, k.vy, k.vz) || 1; k.vx *= sp / l; k.vy *= sp / l; k.vz *= sp / l;
}

/* исполняемый код (по порядку исходного game.js; зовёт точка сборки) */
export function init() {
_mlV = new THREE.Vector3(); _mlV2 = new THREE.Vector3(); _mlM = new THREE.Matrix4(); MILC = [];
}
