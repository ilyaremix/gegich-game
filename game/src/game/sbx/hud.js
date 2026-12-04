// песочница: HUD боя
// Этап 13: перенесено из game.js без изменений логики (tools/modules/split.mjs). Описание системы - docs/modules/.
import * as THREE from 'three';
import { starsTxt } from '../../play/city.js';
import { clamp } from '../state.js';
import { rwLOS } from '../world/rw.js';
import { SBX } from './core.js';
import { SBX_V2, sbxTrace } from './shoot.js';
import { hyp } from '../../core/fmath.js'; // 14: быстрый корень вместо Math.hypot

var SBX_P;
export function sbxDraw(R, rdt) {
  var H = SBX.hud; if (!H) return;
  var me = R.me, A = R.ars, cam = R.cam, W2 = window.innerWidth / 2, H2 = window.innerHeight / 2;
  H.vitals(me.foot ? me.hp : Math.max(0, me.hp), me.foot ? (me.armorF || 0) : 0, rdt);
  if (A) { var w = A.w; H.weapon(A.cur, w.kind === 'melee' ? null : A.mag[A.cur], w.mag || 1, A.relK); }
  var proj = function (x, y, z) { SBX_P.set(x, y, z).project(cam); return [(SBX_P.x + 1) * W2, (1 - SBX_P.y) * H2, SBX_P.z < 1 && SBX_P.z > -1]; };
  // прицел: раскрытие по разбросу, красный - если враг в центре
  if (me.foot && A) {
    var sp = A.spreadNow(hyp(me.vx, me.vz) > 1.2, R.aimHeld || R.camMode === 2), px = Math.tan(sp) / Math.tan(cam.fov * Math.PI / 360) * H2;
    var onFoe = false; if (A.w.kind !== 'melee') { var d = cam.getWorldDirection(SBX_V2); var h = sbxAimCache(R, d); onFoe = h === 'foe'; }
    H.crosshair(4 + px, A.w.kind === 'melee' ? 'melee' : (onFoe ? 'gun foe' : 'gun'));
  }
  // полоски жизни: враги в бою или раненые, друзья и боты - всегда (ближе 70 м)
  H.begin();
  var cp = cam.position, n = 0, Q = [], placed = [];
  var bar = function (x, y, z, hp, ar, name, type, col, force) { var d = hyp(x - cp.x, z - cp.z); if (d <= 70) Q.push([d, x, y, z, hp, ar, name, type, col, force]); };
  (R.foes || []).forEach(function (f) {
    if (f.st === 'dead') return;
    var show = f.hostile || f.showBar > 0 || f.hp < f.hp0; if (!show) return;
    if (hyp(f.x - cp.x, f.z - cp.z) > 15 && !rwLOS(cp.x, cp.y, cp.z, f.x, f.y + 1.9, f.z)) return;
    bar(f.x, f.y + (f.crouch ? 1.5 : 2.05), f.z, f.hp / f.hp0, f.armor0 ? f.armor / f.armor0 : 0, f.name, f.T.name, f.T.color);
  });
  for (var id in R.pfoes) { var q = R.pfoes[id]; if (!q.dead && q.hb) bar(q.x, q.y + 2.05, q.z, q.hp, 0, q.nm || '', q.tn || '', q.col || '#ff5a5f'); }
  (R.sbBots || []).forEach(function (b) { if (!b.dead) bar(b.x, b.y + 2.1, b.z, b.hp / 100, b.armor / 100, b.nick, 'ИГРОК', '#7bdff2', true); });
  R.list.forEach(function (c) { if (c.remote && !c.gone) { var y = c.foot ? c.y + 2.1 : c.y + 2.3; bar(c.x, y, c.z, clamp((c.hp || 0) / 100, 0, 1), 0, c.nick || 'Игрок', c.stars ? starsTxt(c.stars).replace(/☆/g, '') : 'ДРУГ', '#ffd23f', true); } });
  // ближние - первыми; полоска, которая налезла бы на уже стоящую, не рисуется (толпа не превращается в кашу)
  Q.sort(function (a, b) { return a[0] - b[0]; });
  for (var qi = 0; qi < Q.length && n < 12; qi++) {
    var q = Q[qi], p = proj(q[1], q[2], q[3]); if (!p[2]) continue;
    var sc = clamp(1.15 - q[0] / 90, 0.55, 1.1), w2 = 46 * sc, h2 = 22 * sc, hit = false;
    for (var pi = 0; pi < placed.length && !hit; pi++) { var o = placed[pi]; if (Math.abs(o[0] - p[0]) < (o[2] + w2) * 0.9 && Math.abs(o[1] - p[1]) < (o[3] + h2) * 0.5) hit = true; }
    if (hit) continue;
    placed.push([p[0], p[1], w2, h2]); H.bar(p[0], p[1], q[4], q[5], q[6], q[7], q[8], q[9] ? 1 : clamp(1.4 - q[0] / 60, 0.3, 1), sc); n++;
  }
  H.end();
  H.numsTick(rdt, proj);
}
function sbxAimCache(R, d) {
  var t = performance.now(); if (R._aimC && t - R._aimC.t < 90) return R._aimC.k;
  var me = R.me, cp = R.cam.position, t0 = R.camMode === 2 ? 0.3 : Math.max(0.5, hyp(cp.x - me.x, cp.z - me.z) + 0.4);
  var h = sbxTrace(R, cp.x, cp.y, cp.z, d.x, d.y, d.z, t0, R.ars.w.range || 100);
  R._aimC = { t: t, k: h.k === 'foe' || h.k === 'pf' ? 'foe' : h.k }; return R._aimC.k;
}

/* исполняемый код (по порядку исходного game.js; зовёт точка сборки) */
export function init() {

/* ---------- HUD песочницы: здоровье, оружие, прицел, полоски врагов, цифры урона (после камеры) ---------- */
SBX_P = new THREE.Vector3();
}
