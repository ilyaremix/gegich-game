// мир: вода и земля, дорожный граф, светофоры, статичные пачки
// Этап 13: перенесено из game.js без изменений логики (tools/modules/split.mjs). Описание системы - docs/modules/.
import { spbInWater, spbBase, spbRoofH } from '../../world/spb.js';
import { spanGround } from '../../world/bridges.js';
import { clamp } from '../state.js';
import { RW, RWQ_G, rwQuery, rwSegHit } from './rw.js';
import { hyp } from '../../core/fmath.js'; // 14: быстрый корень вместо Math.hypot

/* ---------- вода и земля ---------- */
export function rwCoast(z) { return -335 + 8 * Math.sin(z * 0.035) + 5 * Math.sin(z * 0.011 + 1); }
export function rwInWater(x, z) {
  if (RW.spanOn) { var sg = spanGround(RW.spans, x, z); if (sg && sg.gap) return true; }
  if (RW.spb) return spbInWater(RW, x, z);
  var i;
  for (i = 0; i < RW.piers.length; i++) { var p = RW.piers[i]; if (x > p.x0 && x < p.x1 && Math.abs(z - p.z) < p.w / 2) return false; }
  if (x < rwCoast(z)) return true;
  if (Math.abs(z) < RW.CW && x < RW.canalEnd) { for (i = 0; i < RW.bridges.length; i++) if (Math.abs(x - RW.bridges[i].x) < RW.bridges[i].w / 2) return false; return true; }
  for (i = 0; i < RW.lakes.length; i++) { var L = RW.lakes[i], dx = (x - L.x) / L.rx, dz = (z - L.z) / L.rz; if (dx * dx + dz * dz < 1) return !(L.isl && hyp(x - L.x, z - L.z) < L.isl); }
  return false;
}
/** Уровень земли без построек и трамплинов: в Петербурге тротуар выше проезжей части на бордюр. */
export function rwBaseY(x, z) { return RW.spb ? spbBase(RW, x, z) : 0; }
export function rwGroundH(x, z, y) {
  var i, yy = y === undefined ? 0 : y;
  if (RW.spanOn) { var sg = spanGround(RW.spans, x, z); if (sg) { if (sg.gap) return -1.3; return sg.steep && yy < 0.3 && sg.h > 0.15 ? sg.h + 3 : sg.h; } } // этап 5.4: крыло разводного моста или Нева между крыльями
  var h = RW.spb ? spbBase(RW, x, z) : 0; // Петербург: тротуары и дворы на бордюр выше
  for (i = 0; i < RW.ramps.length; i++) {
    var r = RW.ramps[i], dx = x - r.x, dz = z - r.z;
    if (dx * dx + dz * dz > r.len * r.len) continue;
    var al = dx * r.fx + dz * r.fz, sd = dx * r.fz - dz * r.fx;
    if (Math.abs(sd) < r.w / 2 && al > -r.len / 2 && al < r.len / 2) { if (r.b && yy < r.b - 0.8) continue; h = Math.max(h, r.b + r.h * (al + r.len / 2) / r.len); }
  }
  var L = rwQuery(x, z, 0.1, RWQ_G);
  for (i = 0; i < L.length; i++) { var c = L[i]; if (c.plat && c.box && x > c.x0 && x < c.x1 && z > c.z0 && z < c.z1 && yy >= c.h - 0.8) h = Math.max(h, c.h); }
  if (RW.spb) { var hb = spbRoofH(RW, x, z); if (hb > h && yy >= hb - 0.8) h = hb; } // крыши Петербурга
  if (h < 0.01 && rwInWater(x, z)) h = -1.3;
  return h;
}
export function rwBridgeClosed() { return false; }
export function rwBridgeAngle() { return 0; }
export function rwNearRound(x, z, r) { for (var i = 0; i < RW.rounds.length; i++) if (hyp(x - RW.rounds[i].x, z - RW.rounds[i].z) < r) return RW.rounds[i]; return null; }
export function rwRectHitsRound(x0, z0, x1, z1, r) { for (var i = 0; i < RW.rounds.length; i++) { var R = RW.rounds[i], qx = clamp(R.x, x0, x1), qz = clamp(R.z, z0, z1); if (hyp(R.x - qx, R.z - qz) < r) return true; } return false; }
function rwIsRoundNode() { return false; }
/* совместимость со старой сеткой */
function rwLX(i) { return RW.GX[clamp(i, 0, RW.GX.length - 1)]; }
function rwLZ(j) { return RW.GZ[clamp(j, 0, RW.GZ.length - 1)]; }

/* ---------- дорожный граф ---------- */
export function rwRoad(pts, w, kind, closed) { var r = { pts: pts, w: w, kind: kind || 'st', closed: !!closed }; RW.roads.push(r); return r; }
function rwRingPt(a, R) { R = R || RW.PR; return [RW.PC[0] + Math.cos(a) * R, RW.PC[1] + Math.sin(a) * R]; }
function rwLoopR(a) { return 85 + 20 * Math.sin(4 * a); }
function rwNormA(a) { a %= Math.PI * 2; if (a < 0) a += Math.PI * 2; return a; }
function rwDensify(P, closed, step) {
  var out = [], n = P.length, m = closed ? n : n - 1;
  for (var i = 0; i < m; i++) { var a = P[i], b = P[(i + 1) % n], L = hyp(b[0] - a[0], b[1] - a[1]), k = Math.max(1, Math.ceil(L / step)); for (var s = 0; s < k; s++) out.push([a[0] + (b[0] - a[0]) * s / k, a[1] + (b[1] - a[1]) * s / k]); }
  if (!closed) out.push(P[n - 1]);
  return out;
}
export function rwLayout() {
  var GX = RW.GX, GZ = RW.GZ, k;
  var a85 = Math.atan2(-85, -Math.sqrt(RW.PR * RW.PR - 85 * 85));
  RW.SPOKES = [22.5, 112.5, 202.5, 292.5].map(function (d) { return d * Math.PI / 180; });
  GX.forEach(function (x, i) {
    var zs = GZ.slice(); if (i === 0) zs = zs.concat(RW.PIERS); if (x === 10) zs.push(0);
    zs.sort(function (a, b) { return a - b; });
    rwRoad(zs.map(function (z) { return [x, z]; }), i === 0 ? 16 : (x === 10 ? 22 : 18), i === 0 ? 'quay' : (x === 10 ? 'ave' : 'st'));
  });
  GZ.forEach(function (z) {
    var xs = GX.slice(); if (Math.abs(z) === 245) xs.push(225, 410);
    var pts = xs.map(function (x) { return [x, z]; });
    if (Math.abs(z) === 85) pts.push(rwRingPt(z < 0 ? a85 : -a85));
    rwRoad(pts, 18, 'st');
  });
  var ja = [Math.PI, a85, -a85, -Math.PI / 2, Math.PI / 2, 0].concat(RW.SPOKES).map(rwNormA), angs = ja.slice();
  for (k = 0; k < 90; k++) { var a = k * Math.PI * 2 / 90; if (!ja.some(function (b) { var d = Math.abs(a - b); return Math.min(d, Math.PI * 2 - d) < 0.035; })) angs.push(a); }
  angs.sort(function (a, b) { return a - b; });
  rwRoad(angs.map(function (a) { return rwRingPt(a); }), 20, 'ring', true);
  var la = RW.SPOKES.map(rwNormA); for (k = 0; k < 120; k++) { var b2 = k * Math.PI * 2 / 120; if (!la.some(function (b) { var d = Math.abs(b2 - b); return Math.min(d, Math.PI * 2 - d) < 0.026; })) la.push(b2); }
  la.sort(function (a, b) { return a - b; });
  rwRoad(la.map(function (a) { return rwRingPt(a, rwLoopR(a)); }), 12, 'park', true);
  RW.SPOKES.forEach(function (a) { rwRoad([rwRingPt(a, rwLoopR(a)), rwRingPt(a)], 11, 'park'); });
  rwRoad([[10, 0], rwRingPt(Math.PI)], 18, 'st');
  rwRoad([rwRingPt(-Math.PI / 2), [225, -245]], 18, 'st'); rwRoad([rwRingPt(Math.PI / 2), [225, 245]], 18, 'st');
  rwRoad([rwRingPt(0), [410, 0]], 18, 'st'); rwRoad([[410, -245], [410, 0], [410, 245]], 18, 'st');
  RW.PIERS.forEach(function (pz) { rwRoad([[-268, pz], [-428, pz]], 12, 'pier'); RW.piers.push({ x0: -442, x1: rwCoast(pz) + 3, z: pz, w: 26 }); });
  RW.lakes.push({ x: 225, z: 0, rx: 30, rz: 30, isl: 9 });
  [[67.5, 24, 16], [157.5, 24, 13], [337.5, 22, 16]].forEach(function (l) { var p = rwRingPt(l[0] * Math.PI / 180, 120); RW.lakes.push({ x: p[0], z: p[1], rx: l[1], rz: l[2] }); });
  RW.bridges.push({ x: -268, w: 17.6 }, { x: -200, w: 19.6 });
  RW.rounds.push({ x: -130, z: -85, r: 5.2, kind: 'pyshka' }, { x: -60, z: 165, r: 5.2, kind: 'zhiga' });
  RW.spawnG = [14, 60, 0];
  RW.spawnC = [[-90, -81, -Math.PI / 2], [225, -161, Math.PI / 2], [-264, 120, 0], [225, 161, -Math.PI / 2]];
}
export function rwBuildGraph() {
  var V = RW.gv = [], H = {};
  function vid(x, z) {
    var kx = Math.round(x / 5), kz = Math.round(z / 5), a, b, q;
    for (a = -1; a <= 1; a++) for (b = -1; b <= 1; b++) { var L = H[(kx + a) + ',' + (kz + b)]; if (L) for (q = 0; q < L.length; q++) { var v = V[L[q]]; if (Math.abs(v.x - x) < 2.5 && Math.abs(v.z - z) < 2.5) return L[q]; } }
    V.push({ x: x, z: z, n: [], w: 0, k: '' }); (H[kx + ',' + kz] = H[kx + ',' + kz] || []).push(V.length - 1); return V.length - 1;
  }
  function link(a, b) { if (a === b) return; if (V[a].n.indexOf(b) < 0) V[a].n.push(b); if (V[b].n.indexOf(a) < 0) V[b].n.push(a); }
  /* 9.6: у ребра - ширина своей улицы (у узла w - самая широкая из сходящихся) и одностороннее движение (OSM oneway, по порядку точек) */
  RW.ew = new Map(); RW.owF = new Set();
  function edge(a, b, r) { if (a === b) return; var k = a < b ? a * 1e6 + b : b * 1e6 + a; if (!RW.ew.has(k) || RW.ew.get(k) < r.w) RW.ew.set(k, r.w); if (r.oneway) RW.owF.add(b * 1e6 + a); }
  RW.segs = []; RW.sgrid = {};
  RW.roads.forEach(function (r) {
    var D = rwDensify(r.pts, r.closed, 22), ids = D.map(function (p) { var i = vid(p[0], p[1]); if (r.w > V[i].w) { V[i].w = r.w; V[i].k = r.kind; } return i; });
    r.ids = ids;
    for (var i = 0; i < ids.length - 1; i++) { link(ids[i], ids[i + 1]); edge(ids[i], ids[i + 1], r); } if (r.closed) { link(ids[ids.length - 1], ids[0]); edge(ids[ids.length - 1], ids[0], r); }
    var n = r.pts.length, m = r.closed ? n : n - 1;
    for (i = 0; i < m; i++) {
      var A = r.pts[i], B = r.pts[(i + 1) % n], s = { ax: A[0], az: A[1], bx: B[0], bz: B[1], w: r.w, r: r };
      RW.segs.push(s);
      for (var cx = Math.floor((Math.min(A[0], B[0]) - r.w) / 40); cx <= Math.floor((Math.max(A[0], B[0]) + r.w) / 40); cx++)
        for (var cz = Math.floor((Math.min(A[1], B[1]) - r.w) / 40); cz <= Math.floor((Math.max(A[1], B[1]) + r.w) / 40); cz++) (RW.sgrid[cx + ',' + cz] = RW.sgrid[cx + ',' + cz] || []).push(s);
    }
  });
  V.forEach(function (v, i) { v.i = i; v.round = !!rwNearRound(v.x, v.z, 3); v.j = v.n.length >= 3; });
  RW.owF.forEach(function (k) { var a = Math.floor(k / 1e6), b = k - a * 1e6; if (!RW.owF.has(b * 1e6 + a)) return; RW.owF.delete(k); RW.owF.delete(b * 1e6 + a); }); // встречные одностороннние на одном ребре - двустороннее
  RW.junc = V.filter(function (v) { return v.j || v.n.length === 1; });
  // этап 2.5: сетки для быстрых запросов на большой карте
  RW.jgrid = {}; RW.junc.forEach(function (J) { var k = Math.floor(J.x / 32) + ',' + Math.floor(J.z / 32); (RW.jgrid[k] = RW.jgrid[k] || []).push(J); });
  RW.vgrid = V.length > 3000 ? {} : null; if (RW.vgrid) V.forEach(function (v, i) { var k = Math.floor(v.x / 64) + ',' + Math.floor(v.z / 64); (RW.vgrid[k] = RW.vgrid[k] || []).push(i); });
}
export function rwJuncNear(x, z, pad) {
  var cx = Math.floor(x / 32), cz = Math.floor(z / 32);
  for (var i = cx - 1; i <= cx + 1; i++) for (var j = cz - 1; j <= cz + 1; j++) { var L = RW.jgrid[i + ',' + j]; if (L) for (var q = 0; q < L.length; q++) { var J = L[q]; if (hyp(J.x - x, J.z - z) < J.w / 2 + pad) return true; } }
  return false;
}
export function rwEdgeW(a, b) { var w = RW.ew && RW.ew.get(a < b ? a * 1e6 + b : b * 1e6 + a); return w || Math.min(RW.gv[a].w, RW.gv[b].w); }
export function rwEdgeOk(a, b) { return !RW.owF || !RW.owF.has(a * 1e6 + b); } // можно ли ехать a -> b
export function rwEdgeOw(a, b) { return !!RW.owF && RW.owF.has(b * 1e6 + a); } // a -> b - улица с односторонним движением
/* 9.6: фаза светофоров (все светофоры города - одна фаза, как tlightTick): 0-15 машинам зелёный, 15-18 жёлтый, 18-32 красный (пешеходам зелёный), 32-34 жёлтый */
export var TL = { off: 0 }; // сдвиг часов светофоров (тест крутит время вперёд)
export function tlNow() { return performance.now() / 1000 + TL.off; }
export function tlPhase() { return tlNow() % 34; }
export function rwVertsNear(x, z, rad) {
  var out = [], V = RW.gv;
  for (var i = Math.floor((x - rad) / 64); i <= Math.floor((x + rad) / 64); i++) for (var j = Math.floor((z - rad) / 64); j <= Math.floor((z + rad) / 64); j++) { var L = RW.vgrid[i + ',' + j]; if (L) for (var q = 0; q < L.length; q++) { var v = V[L[q]]; if (hyp(v.x - x, v.z - z) <= rad) out.push(L[q]); } }
  return out;
}
/* проезды (во дворах, вдоль домов) - не в графе, но фонари и деревья на них не ставим */
export function rwMinorNear(x, z, pad) {
  var S = RW.spb; if (!S) return false;
  if (!S.mg) { S.mg = {}; S.minor.concat(S.ped).forEach(function (r) { for (var i = 0; i < r.pts.length - 1; i++) { var a = r.pts[i], b = r.pts[i + 1], sg = [a[0], a[1], b[0], b[1], r.w / 2]; for (var gx = Math.floor((Math.min(a[0], b[0]) - 8) / 32); gx <= Math.floor((Math.max(a[0], b[0]) + 8) / 32); gx++) for (var gz = Math.floor((Math.min(a[1], b[1]) - 8) / 32); gz <= Math.floor((Math.max(a[1], b[1]) + 8) / 32); gz++) (S.mg[gx + ',' + gz] = S.mg[gx + ',' + gz] || []).push(sg); } }); }
  var L = S.mg[Math.floor(x / 32) + ',' + Math.floor(z / 32)]; if (!L) return false;
  for (var i = 0; i < L.length; i++) { var g = L[i], dx = g[2] - g[0], dz = g[3] - g[1], L2 = dx * dx + dz * dz, t = L2 > 0 ? clamp(((x - g[0]) * dx + (z - g[1]) * dz) / L2, 0, 1) : 0; if (hyp(x - g[0] - dx * t, z - g[1] - dz * t) < g[4] + pad) return true; }
  return false;
}
export function rwSegDist(s, x, z) {
  var dx = s.bx - s.ax, dz = s.bz - s.az, L2 = dx * dx + dz * dz, t = L2 > 0 ? clamp(((x - s.ax) * dx + (z - s.az) * dz) / L2, 0, 1) : 0;
  return hyp(x - s.ax - dx * t, z - s.az - dz * t);
}
/* расстояние от точки до края ближайшей дороги (<0 - на дороге) */
export function rwRoadDist(x, z) {
  var L = RW.sgrid[Math.floor(x / 40) + ',' + Math.floor(z / 40)], best = 99;
  if (L) for (var i = 0; i < L.length; i++) { var d = rwSegDist(L[i], x, z) - L[i].w / 2; if (d < best) best = d; }
  return best;
}
export function rwNearV(x, z, filt) {
  var V = RW.gv, b = -1, bd = 1e9;
  if (RW.vgrid) { // этап 2.5: по сетке, кольцами от ближней клетки
    var cx = Math.floor(x / 64), cz = Math.floor(z / 64), G = RW.vgrid;
    for (var r = 0; r < 70; r++) {
      for (var gi = cx - r; gi <= cx + r; gi++) for (var gj = cz - r; gj <= cz + r; gj++) {
        if (Math.max(Math.abs(gi - cx), Math.abs(gj - cz)) !== r) continue;
        var L = G[gi + ',' + gj]; if (!L) continue;
        for (var q = 0; q < L.length; q++) { var v = V[L[q]], d = (v.x - x) * (v.x - x) + (v.z - z) * (v.z - z); if (d < bd && (!filt || filt(v))) { bd = d; b = L[q]; } }
      }
      if (b >= 0 && Math.sqrt(bd) <= r * 64) break;
    }
    if (b >= 0) return b;
  }
  for (var i = 0; i < V.length; i++) { var d = (V[i].x - x) * (V[i].x - x) + (V[i].z - z) * (V[i].z - z); if (d < bd && (!filt || filt(V[i]))) { bd = d; b = i; } }
  return b;
}
/* нет ли на прямой воды и стен (для ботов) */
export function rwClear(x0, z0, x1, z1) {
  var d = hyp(x1 - x0, z1 - z0), n = Math.ceil(d / 3);
  for (var k = 1; k <= n; k++) {
    var f = k / n, x = x0 + (x1 - x0) * f, z = z0 + (z1 - z0) * f;
    if (rwInWater(x, z) || (RW.spb && spbRoofH(RW, x, z) > 1.2)) return false;
    var L = rwQuery(x, z, 1.8);
    for (var i = 0; i < L.length; i++) { var c = L[i]; if ((c.y0 || 0) > 1.5 || (c.h || 99) < 1.2) continue; if (c.box ? (x > c.x0 - 1.8 && x < c.x1 + 1.8 && z > c.z0 - 1.8 && z < c.z1 + 1.8) : (c.seg ? rwSegHit(c, x, z, 1.8) : hyp(x - c.x, z - c.z) < c.r + 1.8)) return false; }
  }
  return true;
}

/* ---------- весь мир ---------- */
/*
 * Этап 2.2: одиночные неподвижные меши мира (Адмиралтейство, колонны, рампы, памятники, гаражи, фонтаны,
 * земля...) после постройки перекладываются в батчи по материалу: было ~140 вызовов отрисовки, по одному на меш.
 * Берётся только то, что добавлено в сцену за время rwBuild; прозрачное, шейдерное, одиночки по материалу -
 * остаются как есть. Подвижное помечать userData.dyn = true.
 */
export function rwStaticBatch(sc, bt, before) {
  sc.updateMatrixWorld(true);
  var groups = {}, n = 0;
  function key(o) {
    var m = o.material;
    if (m.isMeshBasicMaterial) return 'b' + (m.map ? m.map.uuid : '') + m.color.getHexString() + m.side + m.opacity + (m.toneMapped ? 1 : 0) + (m.fog ? 1 : 0);
    return 'm' + m.uuid;
  }
  function visibleChain(o) { for (var q = o; q && q !== sc; q = q.parent) { if (!q.visible || q.userData.dyn) return false; } return true; }
  sc.children.forEach(function (root) {
    if (before.has(root)) return;
    root.traverse(function (o) {
      if (!o.isMesh || o.isInstancedMesh || o.isBatchedMesh || o.isSkinnedMesh || !o.geometry || !o.geometry.attributes.position) return;
      var m = o.material;
      if (Array.isArray(m) || m.transparent || m.isShaderMaterial || m.alphaTest > 0 || o.renderOrder || o.morphTargetInfluences) return;
      if (!(m.isMeshStandardMaterial || m.isMeshLambertMaterial || m.isMeshBasicMaterial || m.isMeshPhongMaterial)) return;
      if (!visibleChain(o)) return;
      var k = (o.castShadow ? 'st' : 'slabst') + key(o);
      (groups[k] = groups[k] || []).push(o);
    });
  });
  for (var k in groups) {
    var L = groups[k]; if (L.length < 2) continue;
    L.forEach(function (o) { bt.addM(k, o.material, o.geometry, o.matrixWorld.clone()); o.parent.remove(o); n++; });
  }
  // пустые группы после переноса (держатели рамп и т.п.) - из сцены
  var empty = []; sc.traverse(function (o) { if (o.isGroup && o !== sc && !before.has(o) && !o.children.length) empty.push(o); });
  empty.forEach(function (o) { o.parent.remove(o); });
  return n;
}
