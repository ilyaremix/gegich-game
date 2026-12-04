// мир: старая карта (порт, парк, окраины), фонари и знаки, лужи, точки, мини-карта, мокрые места
// Этап 13: перенесено из game.js без изменений логики (tools/modules/split.mjs). Описание системы - docs/modules/.
import * as THREE from 'three';
import { spbRoofH, spbOnRoad, spbWetMask, spbMinimap } from '../../world/spb.js';
import { CylG, cachedTex, canvasTex, glow, mat, textTex } from '../state.js';
import { buildCar } from '../oldmodes/runnermodels.js';
import { RW, boxG, rwBox, rwCircle, rwHash, rwHouse, rwInBuilding, rwQuery, rwRampMake, rwSegHit } from './rw.js';
import { rwBaseY, rwCoast, rwInWater, rwJuncNear, rwMinorNear, rwRoadDist } from './rwgraph.js';
import { mergeModel } from '../vehicles/vcmodel.js';
import { hyp } from '../../core/fmath.js'; // 14: быстрый корень вместо Math.hypot

/* портальный кран на причале */
export function rwCrane(bt, x, z) {
  var y = mat('#f4bd00'), d = mat('#2b2d35');
  for (var a = -1; a <= 1; a += 2) for (var b = -1; b <= 1; b += 2) { bt.add('crane', y, boxG(1.2, 22, 1.2), x + a * 5, 11, z + b * 11); rwCircle(x + a * 5, z + b * 11, 0.9, 'crane'); }
  for (b = -1; b <= 1; b += 2) bt.add('crane', y, boxG(12, 1.4, 1.4), x, 22, z + b * 11);
  bt.add('crane', y, boxG(1.6, 1.6, 24), x - 5, 23.4, z); bt.add('crane', y, boxG(1.6, 1.6, 24), x + 5, 23.4, z);
  bt.add('crane', y, boxG(46, 1.2, 2.4), x - 14, 25, z); bt.add('cranec', d, boxG(6, 4, 5), x + 4, 27, z);
  bt.add('cranec', d, boxG(0.15, 14, 0.15), x - 28, 17.5, z); bt.add('crane', mat('#c8553d'), boxG(12.2, 2.6, 2.45), x - 28, 9.5, z);
}
/* порт: контейнеры */
export function rwPort(bt) {
  var cols = ['#c8553d', '#2f6b9a', '#3d8a5a', '#d9a13b', '#7a4fa0', '#a8aeb8'], rows = 0, rr = RW.rr;
  for (var z = -248; z <= 248; z += 3.2) {
    rows++;
    if (rows % 4 === 0) continue;
    if (Math.abs(z) < 18 || RW.PIERS.some(function (pz) { return Math.abs(z - pz) < 15; })) { rows = 0; continue; }
    for (var c = 0; c < 2; c++) {
      var x = -318 + c * 17; if (x - 6.4 < rwCoast(z) + 3 || rwCoast(z - 1.6) + 3 > x - 6.4 || rr() < 0.18) continue;
      var n = 1 + Math.floor(rr() * 3);
      for (var s = 0; s < n; s++) { var ci = Math.floor(rr() * cols.length); bt.add('cont' + ci, mat(cols[ci]), boxG(12.2, 2.55, 2.45), x, 1.3 + s * 2.6, z); }
      rwBox(x - 6.1, z - 1.25, x + 6.1, z + 1.25, 'cont', n * 2.6);
    }
  }
  [[-285, -40], [-285, 100], [-285, -165], [-285, 180]].forEach(function (p) { if (!rwInBuilding(p[0], p[1], 0.5)) RW.shooters.push({ x: p[0], z: p[1], y: 0 }); });
  RW.crateSpots.push([-285, 35], [-285, -90]);
}
/* площадь у канала */
export function rwPlaza(bt, b) {
  for (var q = 0; q < 6; q++) RW.props.push({ x: b.x0 + 5 + q * (b.w - 10) / 5, z: b.z0 + 2.5, kind: q % 2 ? 'bench' : 'urn', ry: 0 }, { x: b.x0 + 5 + q * (b.w - 10) / 5, z: b.z1 - 2.5, kind: q % 2 ? 'urn' : 'bench', ry: Math.PI });
  RW.spots.push([b.cx, b.cz, 0]);
}
/* большой парк в кольце */
export function rwParkBig(bt) {
  var rr = RW.rr, i, C = RW.PC;
  RW.lakes.forEach(function (L, n) {
    var wall = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 3.2, 48, 1, true), mat('#6f6a63', { side: THREE.DoubleSide })); wall.scale.set(L.rx, 1, L.rz); wall.position.set(L.x, -1.5, L.z); RW.scene.add(wall);
    var rim = new THREE.Mesh(new THREE.RingGeometry(1, 1.06, 48), mat('#b9a58c')); rim.rotation.x = -Math.PI / 2; rim.scale.set(L.rx, L.rz, 1); rim.position.set(L.x, 0.03, L.z); RW.scene.add(rim);
    if (L.isl) {
      bt.add('isl', mat('#4f8a3c'), CylG(L.isl, L.isl + 0.4, 3.3, 32), L.x, -1.63, L.z);
      bt.add('isl', mat('#9b8778'), CylG(2.2, 2.8, 2.6, 16), L.x, 1.3, L.z);
      var z2 = mergeModel(buildCar(false), null), gold = mat('#e7b53c', { emissive: '#6a4800', emissiveIntensity: 0.6 }); z2.traverse(function (o) { if (o.isMesh) o.material = gold; }); z2.scale.setScalar(1.1); z2.position.set(L.x, 4.2, L.z); z2.rotation.set(-0.3, 0.6, 0); RW.scene.add(z2);
      var lb = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 0.7), new THREE.MeshBasicMaterial({ map: textTex(['ПАМЯТНИК ЖИГЕ'], '#3a2a10', '#ffd23f', 256, 40, 22), side: THREE.DoubleSide })); lb.position.set(L.x, 1.4, L.z + 2.9); RW.scene.add(lb);
      rwCircle(L.x, L.z, 3, 'statue');
    }
  });
  var L1 = RW.lakes[2]; rwRampMake(L1.x, L1.z + L1.rz + 7, 0, 9, 5.5, 3, 0, '#ff8c42');
  var L2 = RW.lakes[3]; rwRampMake(L2.x, L2.z - L2.rz - 7, Math.PI, 9, 5.5, 3, 0, '#ff8c42');
  /* деревья */
  var trees = [], tries = 0;
  while (trees.length < 240 && tries < 6000) {
    tries++;
    var a = rr() * Math.PI * 2, rad = 34 + rr() * 118, x = C[0] + Math.cos(a) * rad, z = C[1] + Math.sin(a) * rad;
    if (rwRoadDist(x, z) < 3 || rwInWater(x, z) || rwLakeNear(x, z, 3) || RW.ramps.some(function (r) { return hyp(r.x - x, r.z - z) < 10; })) continue;
    if (trees.some(function (t) { return Math.abs(t[0] - x) < 7 && Math.abs(t[1] - z) < 7; })) continue;
    trees.push([x, z]); RW.props.push({ x: x, z: z, kind: 'tree', s: 0.8 + rr() * 0.55, ry: rr() * 6 });
  }
  /* лавочки вдоль петли */
  var lp = RW.roads.filter(function (r) { return r.kind === 'park' && r.closed; })[0];
  for (i = 0; i < lp.pts.length; i += 9) {
    var p = lp.pts[i], an = Math.atan2(p[1] - C[1], p[0] - C[0]), o = 8.5, bx = p[0] + Math.cos(an) * o, bz = p[1] + Math.sin(an) * o;
    if (rwInWater(bx, bz) || rwRoadDist(bx, bz) < 1) continue;
    RW.props.push({ x: bx, z: bz, kind: 'bench', ry: Math.atan2(-Math.cos(an), -Math.sin(an)) }, { x: bx + Math.sin(an) * 1.6, z: bz - Math.cos(an) * 1.6, kind: 'urn' });
  }
  RW.spots.push([C[0] + 104, C[1] - 60, 0], [C[0] - 60, C[1] + 100, 0]);
  RW.shooters.push({ x: C[0] + 45, z: C[1] + 42, y: 0 }, { x: C[0] - 120, z: C[1] - 55, y: 0 });
  RW.crateSpots.push([C[0] + 30, C[1] - 40], [C[0] - 40, C[1] + 35], [C[0] + 120, C[1] + 70]);
}
function rwLakeNear(x, z, m) { for (var i = 0; i < RW.lakes.length; i++) { var L = RW.lakes[i], dx = (x - L.x) / (L.rx + m), dz = (z - L.z) / (L.rz + m); if (dx * dx + dz * dz < 1) return true; } return false; }
export function rwFreeRect(x0, z0, x1, z1, m) {
  for (var x = x0; x <= x1 + 0.01; x += Math.max(2, (x1 - x0) / 6)) for (var z = z0; z <= z1 + 0.01; z += Math.max(2, (z1 - z0) / 6)) {
    if (rwRoadDist(x, z) < m || rwInWater(x, z) || (RW.spb && spbRoofH(RW, x, z) > 0) || hyp(x - RW.PC[0], z - RW.PC[1]) < RW.PR + 10 + m || Math.abs(x) > RW.LIMX - 4 || Math.abs(z) > RW.LIMZ - 4) return false;
  }
  return !rwQuery((x0 + x1) / 2, (z0 + z1) / 2, Math.max(x1 - x0, z1 - z0) / 2 + 1).some(function (c) { return c.box || c.seg ? !(c.x1 < x0 || c.x0 > x1 || c.z1 < z0 || c.z0 > z1) : (c.x > x0 - c.r && c.x < x1 + c.r && c.z > z0 - c.r && c.z < z1 + c.r); });
}
/* окраины: заправка, ТЦ, частный сектор, трамплины */
export function rwSuburbs(bt) {
  var rr = RW.rr, k;
  /* заправка */
  var gx = 62, gz = -205;
  bt.add('gasroof', mat('#e63946'), boxG(26, 0.8, 14), gx, 5.6, gz); bt.add('gasroof', mat('#f4f1de'), boxG(26.2, 0.3, 14.2), gx, 5.1, gz);
  for (var a = -1; a <= 1; a += 2) for (var b = -1; b <= 1; b += 2) { bt.add('gascol', mat('#d8d8d8'), boxG(0.5, 5, 0.5), gx + a * 11, 2.5, gz + b * 5); rwCircle(gx + a * 11, gz + b * 5, 0.4, 'pole', 5); }
  for (k = 0; k < 4; k++) RW.props.push({ x: gx - 7.5 + k * 5, z: gz, kind: 'pump', ry: 0 });
  rwHouse(bt, [gx - 10, gz - 26, gx + 10, gz - 16], 77, 3, true, 5);
  var gs = new THREE.Mesh(new THREE.PlaneGeometry(10, 1.6), new THREE.MeshBasicMaterial({ map: textTex(['АЗС ЖИГУЛИ-ОЙЛ'], '#e63946', '#ffffff', 512, 80, 40), side: THREE.DoubleSide })); gs.position.set(gx, 6.6, gz + 7.2); RW.scene.add(gs);
  RW.spots.push([gx, gz + 10, 0]); RW.crateSpots.push([gx + 18, gz + 8]);
  /* ТЦ с парковкой */
  var mx = 62, mz = 218;
  rwHouse(bt, [mx - 26, mz - 9, mx + 26, mz + 13], 91, 5, false, 13);
  var ms = new THREE.Mesh(new THREE.PlaneGeometry(22, 3), new THREE.MeshBasicMaterial({ map: textTex(['ТЦ «ГЕГИЧ-МОЛЛ»'], '#1f4fd1', '#ffffff', 512, 80, 44) })); ms.position.set(mx, 10, mz - 9.1); ms.rotation.y = Math.PI; RW.scene.add(ms);
  for (k = 0; k < 7; k++) { if (k === 3) continue; RW.parkedSpots.push([mx - 24 + k * 8, mz - 30, 0]); }
  for (k = 0; k < 6; k++) RW.props.push({ x: mx - 22 + k * 9, z: mz - 16, kind: k % 2 ? 'urn' : 'bench', ry: Math.PI });
  RW.spots.push([mx - 12, mz - 40, 0]); RW.shooters.push({ x: mx + 30, z: mz - 20, y: 0 });
  /* частный сектор с заборами */
  var lots = [], tries = 0;
  while (lots.length < 26 && tries < 900) {
    tries++;
    var hx = 120 + rr() * 285, hz = (rr() < 0.5 ? -1 : 1) * (95 + rr() * 150), w = 10 + rr() * 5, d = 9 + rr() * 4;
    if (hz > 150 && hx > 110 && hx < 320) continue;
    var X0 = hx - w / 2 - 3, X1 = hx + w / 2 + 3, Z0 = hz - d / 2 - 3, Z1 = hz + d / 2 + 3;
    if (!rwFreeRect(X0 - 1, Z0 - 1, X1 + 1, Z1 + 1, 2.5)) continue;
    if (lots.some(function (l) { return !(l[2] + 3 < X0 || l[0] - 3 > X1 || l[3] + 3 < Z0 || l[1] - 3 > Z1); })) continue;
    lots.push([X0, Z0, X1, Z1]);
    rwHouse(bt, [hx - w / 2, hz - d / 2, hx + w / 2, hz + d / 2], 200 + lots.length, 9, false, 6 + Math.floor(rr() * 3) * 1.2);
    var gate = Math.floor(rr() * 4);
    [[X0, Z0, X1, Z0], [X1, Z0, X1, Z1], [X1, Z1, X0, Z1], [X0, Z1, X0, Z0]].forEach(function (e, ei) {
      var L = hyp(e[2] - e[0], e[3] - e[1]), n = Math.max(1, Math.round(L / 3)), ry = Math.atan2(-(e[3] - e[1]), e[2] - e[0]);
      for (var s = 0; s < n; s++) { if (ei === gate && (s === Math.floor(n / 2) || s === Math.floor(n / 2) - 1)) continue; var f = (s + 0.5) / n; RW.props.push({ x: e[0] + (e[2] - e[0]) * f, z: e[1] + (e[3] - e[1]) * f, kind: 'fence', ry: ry, sx: L / n / 3 }); }
    });
    if (lots.length % 3 === 0) RW.props.push({ x: X0 + 1.5, z: Z0 - 1.5, kind: 'hydrant' });
  }
  /* площадка с трамплинами */
  var sx = 215, sz = 205;
  bt.add('dirt', mat('#9a7b55'), new THREE.CylinderGeometry(36, 36, 0.1, 40), sx, 0.05, sz);
  rwRampMake(sx - 18, sz, -Math.PI / 2, 8, 6, 2.4, 0, '#d9b36c'); rwRampMake(sx + 18, sz, Math.PI / 2, 8, 6, 2.4, 0, '#d9b36c');
  rwRampMake(sx, sz - 14, 0, 7, 5, 1.8, 0, '#d9b36c'); rwRampMake(sx + 2, sz + 16, Math.PI, 10, 6, 3.4, 0, '#ff8c42');
  for (k = 0; k < 10; k++) { var an = k / 10 * Math.PI * 2; RW.props.push({ x: sx + Math.cos(an) * 30, z: sz + Math.sin(an) * 30, kind: k % 2 ? 'barrel' : 'crate' }); }
  RW.spots.push([sx, sz, 0]); RW.crateSpots.push([sx + 6, sz - 6]);
}
/* фонари, знаки, гидранты */
function rwSignOK(x, z, m) {
  if (rwRoadDist(x, z) < m || rwInWater(x, z) || rwLakeNear(x, z, 1.5) || Math.abs(x) > RW.LIMX - 2 || Math.abs(z) > RW.LIMZ - 2) return false;
  if (RW.spb && (spbRoofH(RW, x, z) || spbRoofH(RW, x + 1.2, z) || spbRoofH(RW, x - 1.2, z) || spbRoofH(RW, x, z + 1.2) || spbRoofH(RW, x, z - 1.2) || rwMinorNear(x, z, 0.8))) return false;
  if (rwQuery(x, z, 1.4).some(function (c) { return c.box ? (x > c.x0 - 1.2 && x < c.x1 + 1.2 && z > c.z0 - 1.2 && z < c.z1 + 1.2) : (c.seg ? !!rwSegHit(c, x, z, 1.2) : hyp(x - c.x, z - c.z) < c.r + 1.2); })) return false;
  if (RW.ramps.some(function (r) { return hyp(r.x - x, r.z - z) < r.len / 2 + 3; })) return false;
  var key = Math.floor(x / 4) + ',' + Math.floor(z / 4); if (RW.pgrid[key]) return false; RW.pgrid[key] = 1;
  return true;
}
export function rwLampsAndSigns() {
  var rr = RW.rr; RW.pgrid = {};
  RW.props.forEach(function (p) { RW.pgrid[Math.floor(p.x / 4) + ',' + Math.floor(p.z / 4)] = 1; });
  RW.parkedSpots.forEach(function (p) { for (var a = -2.4; a <= 2.4; a += 2.4) RW.pgrid[Math.floor((p[0] - Math.sin(p[2]) * a) / 4) + ',' + Math.floor((p[1] - Math.cos(p[2]) * a) / 4)] = 1; });
  RW.roads.forEach(function (r) {
    var P = r.pts, n = P.length, m = r.closed ? n : n - 1, step = RW.spb ? 34 : (r.kind === 'park' ? 36 : 30), acc = 12, sides = r.kind === 'park' || (RW.spb && r.w < 14) ? [1] : [-1, 1];
    for (var i = 0; i < m; i++) {
      var A = P[i], B = P[(i + 1) % n], len = hyp(B[0] - A[0], B[1] - A[1]), dx = (B[0] - A[0]) / len, dz = (B[1] - A[1]) / len;
      for (; acc < len; acc += step) {
        var cx = A[0] + dx * acc, cz = A[1] + dz * acc;
        if (rwJuncNear(cx, cz, 6)) continue;
        sides.forEach(function (sd) {
          var off = r.w / 2 + (r.kind === 'pier' ? 1.6 : 1.3), x = cx - dz * off * sd, z = cz + dx * off * sd;
          if (!rwSignOK(x, z, 0.6)) return;
          RW.props.push({ x: x, z: z, kind: 'lamp', ry: Math.atan2(dz * sd, -dx * sd) });
          if (RW.spb && r.w >= 12 && rr() < 0.14) { var nx2 = x + dx * 4, nz2 = z + dz * 4; if (rwSignOK(nx2, nz2, 0.5)) RW.props.push({ x: nx2, z: nz2, kind: 'sign5', ry: Math.atan2(-dx * sd, -dz * sd) }); }
          if (r.kind === 'st' && x < 10 && rr() < 0.18) { var hx = x + dx * 3, hz = z + dz * 3; if (rwSignOK(hx, hz, 0.6)) RW.props.push({ x: hx, z: hz, kind: 'hydrant' }); }
        });
      }
      acc -= len;
    }
  });
  RW.gv.forEach(function (J) {
    if (!J.j || J.round) return;
    J.n.forEach(function (ni) {
      if (rr() < (RW.spb ? 0.8 : 0.45)) return;
      var N = RW.gv[ni], dx = N.x - J.x, dz = N.z - J.z, l = hyp(dx, dz); dx /= l; dz /= l;
      var along = J.w / 2 + 5, off = N.w / 2 + 1.3, x = J.x + dx * along + dz * off, z = J.z + dz * along - dx * off;
      if (!rwSignOK(x, z, 0.5)) return;
      var h = rwHash(Math.round(x), Math.round(z)), t = h < 0.3 ? 'sign0' : (h < 0.55 ? 'sign1' : (h < 0.8 ? 'sign3' : 'sign2'));
      RW.props.push({ x: x, z: z, kind: t, ry: Math.atan2(dx, dz) });
    });
  });
  // 7.16: у «зебр» - знаки «Пешеходный переход», светофоры (справа по ходу к перекрёстку), чугунные ограждения на широких улицах
  if (RW.spb && RW.xwalks) RW.xwalks.forEach(function (X) {
    var dx = X.dx, dz = X.dz, hw = X.w / 2, ok = function (x, z) { return !rwInWater(x, z) && !spbRoofH(RW, x, z) && !spbOnRoad(RW, x, z) && rwRoadDist(x, z) > 0.4; };
    [-1, 1].forEach(function (sg) {
      var x = X.x - dz * (hw + 1.0) * sg, z = X.z + dx * (hw + 1.0) * sg;
      if (rwSignOK(x, z, 0.5)) RW.props.push({ x: x, z: z, kind: 'sign4', ry: Math.atan2(dx, dz) + (sg > 0 ? 0 : Math.PI) });
    });
    var tx = X.x + dz * (hw + 0.8) + dx * 1.8, tz = X.z - dx * (hw + 0.8) + dz * 1.8;
    if (ok(tx, tz)) { RW.props.push({ x: tx, z: tz, kind: 'tlight', ry: Math.atan2(dx, dz) }); X.tl = true; } // 9.6: у этой «зебры» светофор - машины стоят на красный, люди идут на зелёный
    if (X.w >= 13) [-1, 1].forEach(function (sg) { for (var k = 0; k < 5; k++) {
      var a = 3.2 + k * 2.5, fx = X.x + dx * a - dz * (hw + 0.45) * sg, fz = X.z + dz * a + dx * (hw + 0.45) * sg;
      if (!ok(fx, fz)) break; RW.props.push({ x: fx, z: fz, kind: 'ifence', ry: Math.atan2(-dz, dx) });
    } });
  });
}
/* лужи, ремонт, камеры */
export function rwRoadStuff(bt) {
  var rr = RW.rr, cand = RW.gv.filter(function (v) { return v.n.length === 2 && !v.round && v.k !== 'park' && v.k !== 'pier' && !rwInWater(v.x, v.z) && !rwJuncNear(v.x, v.z, 8); });
  for (var i = cand.length - 1; i > 0; i--) { var j = Math.floor(rr() * (i + 1)), t = cand[i]; cand[i] = cand[j]; cand[j] = t; }
  var puddleTex = cachedTex('puddle', function () { return canvasTex(128, 128, function (c) { var g = c.createRadialGradient(64, 64, 10, 64, 64, 62); g.addColorStop(0, 'rgba(20,24,40,0.95)'); g.addColorStop(0.8, 'rgba(40,60,110,0.7)'); g.addColorStop(1, 'rgba(40,60,110,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); }); });
  var pm = new THREE.MeshPhongMaterial({ map: puddleTex, transparent: true, shininess: 140, specular: '#bfa0ff', depthWrite: false }), used = [];
  function far(v, d) { return !used.some(function (u) { return hyp(u.x - v.x, u.z - v.z) < d; }); }
  cand.forEach(function (v) {
    if (!far(v, 70)) return;
    var nb = RW.gv[v.n[0]], dx = nb.x - v.x, dz = nb.z - v.z, l = hyp(dx, dz); dx /= l; dz /= l;
    var sd = rr() < 0.5 ? 1 : -1, x = v.x - dz * 3.5 * sd, z = v.z + dx * 3.5 * sd;
    if (RW.puddles.length < (RW.spb ? 30 : 10)) { used.push(v); var p = new THREE.Mesh(new THREE.PlaneGeometry(6, 4.4), pm); p.rotation.x = -Math.PI / 2; p.rotation.z = Math.atan2(dz, dx); p.position.set(x, 0.04, z); RW.scene.add(p); RW.puddles.push({ x: x, z: z, r: 2.6 }); }
    else if (RW.pits.length < (RW.spb ? 18 : 7)) {
      used.push(v); bt.add('pit', mat('#6b4f33'), new THREE.CylinderGeometry(3.6, 3.8, 0.1, 20), x, 0.05, z);
      for (var k = 0; k < 8; k++) { var a = k / 8 * Math.PI * 2; RW.props.push({ x: x + Math.cos(a) * 4.4, z: z + Math.sin(a) * 4.4, kind: 'cone' }); }
      var sg = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.6), new THREE.MeshBasicMaterial({ map: textTex(['РЕМОНТ', 'ДОРОГИ'], '#e63946', '#ffffff', 256, 160, 40), side: THREE.DoubleSide })); sg.position.set(x - dz * 5.4 * sd, 1.6, z + dx * 5.4 * sd); sg.rotation.y = Math.atan2(dx, dz); RW.scene.add(sg);
      RW.pits.push({ x: x, z: z, r: 3.7 });
    } else if (RW.cams.length < (RW.spb ? 36 : 9) && v.w >= 18) {
      used.push(v); var off = v.w / 2 + 1.3, px = v.x - dz * off, pz = v.z + dx * off;
      bt.add('campole', mat('#2b2d35'), boxG(0.2, 5, 0.2), px, 2.5, pz); bt.add('cambox', mat('#e0e0e0'), boxG(0.7, 0.5, 0.7), px + dz * 1, 5, pz - dx * 1);
      var fl = glow('#ffffff', 5, RW.scene, 0, null, true); fl.position.set(px + dz * 1, 5, pz - dx * 1);
      RW.cams.push({ x: v.x, z: v.z, fl: fl, cd: 0 });
    }
  });
}
/* точки пакетов, нитро, банок, ящиков */
export function rwSpots() {
  var rr = RW.rr, V = RW.gv.filter(function (v) { return !v.round && !rwInWater(v.x, v.z) && v.n.length === 2 && !rwJuncNear(v.x, v.z, 6); });
  for (var i = V.length - 1; i > 0; i--) { var j = Math.floor(rr() * (i + 1)), t = V[i]; V[i] = V[j]; V[j] = t; }
  function pickSpread(d, max, fn) { var got = []; V.forEach(function (v) { if (got.length >= max || got.some(function (u) { return hyp(u.x - v.x, u.z - v.z) < d; })) return; got.push(v); fn(v, got.length); }); }
  function lane(v, o) { var nb = RW.gv[v.n[0]], dx = nb.x - v.x, dz = nb.z - v.z, l = hyp(dx, dz); return [v.x - dz / l * o, v.z + dx / l * o]; }
  var big = RW.spb ? 9 : 1; // большая карта - больше точек, плотность как раньше
  pickSpread(58, 50 * big, function (v, n) { var p = lane(v, n % 2 ? 3.5 : -3.5); RW.spots.push([p[0], p[1], 0]); });
  pickSpread(80, 40 * big * 0.7, function (v, n) { var p = lane(v, n % 2 ? 2.2 : -2.2); RW.nitroSpots.push(p); });
  pickSpread(26, 150 * (RW.spb ? 5 : 1), function (v) { var p = lane(v, (rr() - 0.5) * (v.w - 5)); if (!rwInBuilding(p[0], p[1], 0.5)) RW.canSpots.push(p); });
  pickSpread(110, 12 * (RW.spb ? 5 : 1), function (v) { var p = lane(v, 0); RW.crateSpots.push(p); });
  RW.spots = RW.spots.filter(function (s) { return !rwInWater(s[0], s[1]) && !(s[2] < 0.5 && rwInBuilding(s[0], s[1], 0.5)); });
  if (RW.spb) RW.spots.concat(RW.crateSpots).forEach(function (s) { s[2] = Math.max(s[2] || 0, rwBaseY(s[0], s[1])); }); // точки на тротуаре - на высоте бордюра
}
/* мини-карта (вся карта; в игре показываем окно вокруг машины) */
/* где асфальт мокрый и отражает огни: дороги, площади, тротуары, бетон; трава и вода - нет. 2 м на пиксель */
export function rwWetMask() {
  if (RW.wetMask) return RW.wetMask;
  if (RW.spb) return (RW.wetMask = spbWetMask(RW));
  var N = 512, X0 = -470, S = 940, k = N / S, c = document.createElement('canvas'); c.width = c.height = N; var x = c.getContext('2d');
  function X(v) { return (v - X0) * k; } function Y(v) { return (v - X0) * k; }
  x.fillStyle = '#000'; x.fillRect(0, 0, N, N);
  x.fillStyle = '#999'; x.beginPath(); x.moveTo(X(rwCoast(-340)), Y(-340)); for (var z = -340; z <= 340; z += 6) x.lineTo(X(rwCoast(z)), Y(z)); x.lineTo(X(24), Y(340)); x.lineTo(X(24), Y(-340)); x.fill();
  x.fillStyle = '#000'; x.fillRect(X(rwCoast(0) - 4), Y(-RW.CW), (RW.canalEnd - rwCoast(0) + 4) * k, RW.CW * 2 * k);
  RW.piers.forEach(function (p) { x.fillStyle = '#999'; x.fillRect(X(p.x0), Y(p.z - p.w / 2), (p.x1 - p.x0) * k, p.w * k); });
  var v = { park: '#000', construction: '#444', square: '#aaa', market: '#aaa', plaza: '#aaa' };
  RW.blocks.forEach(function (b) { x.fillStyle = v[b.type] || '#8c8c8c'; x.fillRect(X(b.x0), Y(b.z0), b.w * k, b.d * k); });
  RW.lakes.forEach(function (L) { x.fillStyle = '#000'; x.beginPath(); x.ellipse(X(L.x), Y(L.z), L.rx * k, L.rz * k, 0, 0, 7); x.fill(); });
  x.strokeStyle = '#fff'; x.lineCap = 'round'; x.lineJoin = 'round';
  RW.roads.forEach(function (r) { x.lineWidth = (r.w + 1) * k; x.beginPath(); r.pts.forEach(function (p, n) { if (n) x.lineTo(X(p[0]), Y(p[1])); else x.moveTo(X(p[0]), Y(p[1])); }); if (r.closed) x.closePath(); x.stroke(); });
  RW.bridges.forEach(function (b) { x.fillStyle = '#fff'; x.fillRect(X(b.x - b.w / 2), Y(-RW.CW), b.w * k, RW.CW * 2 * k); });
  var t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.flipY = false;
  return (RW.wetMask = { tex: t, x0: X0, z0: X0, size: S });
}
export function rwMinimap() {
  if (RW.spb) { RW.mmK = 0.55; RW.mmX0 = RW.mmZ0 = -RW.spb.R; RW.mm = spbMinimap(RW, RW.mmK); return; }
  var X0 = -445, Z0 = -285, k = 1.15, Wd = Math.round(890 * k), Hd = Math.round(570 * k), c = document.createElement('canvas'); c.width = Wd; c.height = Hd; var x = c.getContext('2d');
  RW.mmK = k; RW.mmX0 = X0; RW.mmZ0 = Z0;
  function X(v) { return (v - X0) * k; } function Y(v) { return (v - Z0) * k; }
  x.fillStyle = '#2f6ea0'; x.fillRect(0, 0, Wd, Hd);
  x.fillStyle = '#41444f'; x.beginPath(); x.moveTo(X(rwCoast(-300)), Y(-300)); for (var z = -300; z <= 300; z += 6) x.lineTo(X(rwCoast(z)), Y(z)); x.lineTo(X(24), Y(300)); x.lineTo(X(24), Y(-300)); x.fill();
  x.fillStyle = '#3a6b35'; x.fillRect(X(24), 0, Wd, Hd);
  x.fillStyle = '#2f6ea0'; x.fillRect(X(rwCoast(0) - 4), Y(-RW.CW), (RW.canalEnd - rwCoast(0) + 4) * k, RW.CW * 2 * k);
  RW.piers.forEach(function (p) { x.fillStyle = '#5b5e66'; x.fillRect(X(p.x0), Y(p.z - p.w / 2), (p.x1 - p.x0) * k, p.w * k); });
  var cols = { park: '#3f7a3a', square: '#a08a70', market: '#a08a70', construction: '#7a6040', plaza: '#a08a70' };
  RW.blocks.forEach(function (b) { x.fillStyle = cols[b.type] || '#30333d'; x.fillRect(X(b.x0), Y(b.z0), b.w * k, b.d * k); });
  x.strokeStyle = '#6a6e7c'; x.lineCap = 'round'; x.lineJoin = 'round';
  RW.roads.forEach(function (r) { x.lineWidth = r.w * k; x.beginPath(); r.pts.forEach(function (p, n) { if (n) x.lineTo(X(p[0]), Y(p[1])); else x.moveTo(X(p[0]), Y(p[1])); }); if (r.closed) x.closePath(); x.stroke(); });
  RW.bridges.forEach(function (b) { x.fillStyle = '#c9a227'; x.fillRect(X(b.x - b.w / 2), Y(-RW.CW), b.w * k, RW.CW * 2 * k); });
  RW.lakes.forEach(function (L) { x.fillStyle = '#2f6ea0'; x.beginPath(); x.ellipse(X(L.x), Y(L.z), L.rx * k, L.rz * k, 0, 0, 7); x.fill(); if (L.isl) { x.fillStyle = '#3f7a3a'; x.beginPath(); x.arc(X(L.x), Y(L.z), L.isl * k, 0, 7); x.fill(); } });
  RW.boxes.forEach(function (b) { if (b.tag === 'building' || b.tag === 'archtop' || b.tag === 'cont') { x.fillStyle = b.tag === 'archtop' ? '#6a6070' : (b.tag === 'cont' ? '#7a4a3a' : '#121318'); x.fillRect(X(b.x0), Y(b.z0), (b.x1 - b.x0) * k, (b.z1 - b.z0) * k); } });
  RW.rounds.forEach(function (R) { x.fillStyle = '#3f7a3a'; x.beginPath(); x.arc(X(R.x), Y(R.z), R.r * k, 0, 7); x.fill(); });
  RW.mm = c;
}
