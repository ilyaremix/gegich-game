// мир: сборка Петербурга, парковки, разметка, колея, отбойники
// Этап 13: перенесено из game.js без изменений логики (tools/modules/split.mjs). Описание системы - docs/modules/.
import * as THREE from 'three';
import * as QL from '../../core/quality.js';
import { POST } from '../../render/post.js';
import { makeFacadeKit } from '../../world/facadeKit.js';
import { makeCurbKit } from '../../world/curbKit.js';
import { stoneMat, interiorMat, groundMat, waterMat, grimeMat, photoMat } from '../../render/ground.js';
import { GroundMirror } from '../../render/mirror.js';
import { spbLayout, spbBuild, spbSpawns, spbFindPlace, spbInWater, spbRoofH, spbBase, spbOnRoad } from '../../world/spb.js';
import { findSpans } from '../../world/bridges.js';
import { LOOK, MAPID, PBR, SPB, set_MAPID } from '../boot/pre.js';
import { CylG, applyTextures, cachedTex, canvasTex, mat, photoReg, renderer, textTex } from '../state.js';
import { FACADES, FAC_RACE, FAC_SPB, FMAT, ROOF_M, ROOF_SPB, SIGNM, facCol, facadeGeo, makeFacadeMat, set_FAC_RACE, set_FAC_SPB, set_ROOF_M, set_ROOF_SPB } from './facades.js';
import { seededRand } from '../net/transport.js';
import { BATCH_GEO, BATCH_MATS, Batch, RW, boxG, geoMerge, rwAdmiralty, rwBox, rwBuildingsBlock, rwCircle, rwConstruction, rwGK, rwGarage, rwHash, rwInBuilding, rwMarket, rwPark, rwRampMake, rwRoundabouts, rwSeg, rwSquare, rwYard, xgN } from './rw.js';
import { rwBaseY, rwBuildGraph, rwCoast, rwInWater, rwJuncNear, rwLayout, rwMinorNear, rwRoad, rwRoadDist, rwSegDist, rwStaticBatch } from './rwgraph.js';
import { rwCrane, rwFreeRect, rwLampsAndSigns, rwMinimap, rwParkBig, rwPlaza, rwPort, rwRoadStuff, rwSpots, rwSuburbs, rwWetMask } from './rwextras.js';
import { stashList } from '../oldmodes/stash.js';

/* ---------- этап 2.5: центр Петербурга (src/world/spb.js) ---------- */
var MATC = {}, COLC = {};
function normCol(c) { return /^([0-9a-f]{3}){1,2}$/i.test(c) ? '#' + c : c; } // в OSM цвет бывает без #
function matC(c, rough, metal) { c = normCol(c); var k = c + '|' + rough + '|' + metal; return MATC[k] || (MATC[k] = mat(c, { roughness: rough === undefined ? 0.8 : rough, metalness: metal || 0 })); }
/* подсвеченный фасад (вечерняя архитектурная подсветка): общий тёплый оттенок свечения - материалы сливаются в один батч */
function matE(c, rough, metal, k, ec) { c = normCol(c); ec = ec || '#ffcf96'; if (!PBR && k < 0.2) k = 0.07; // на «Низко» (Ламберт) слабое свечение одно - материалы сливаются в один батч
 var key = 'E' + c + '|' + rough + '|' + metal + '|' + k + '|' + ec; return MATC[key] || (MATC[key] = mat(c, { roughness: rough === undefined ? 0.8 : rough, metalness: metal || 0, emissive: ec, emissiveIntensity: k || 0 })); }
/* этап 7.12: камень знаковых зданий с фото-текстурой (PBR); на «Низко» - прежний matE */
function stoneM(c, rough, metal, kind, ec, k) { c = normCol(c); if (!PBR) return matE(c, rough, metal, k || 0, ec); var key = 'S' + c + '|' + rough + '|' + metal + '|' + kind + '|' + (ec || '') + '|' + (k || 0); return MATC[key] || (MATC[key] = stoneMat(c, rough, metal, kind, ec, k)); }
function intM(kind, k) { if (!PBR) return kind === 'shop' ? matE('#3a2a1a', 0.22, 0.25, 0.62, '#ffad5c') : matE('#2a2420', 0.2, 0.3, 0.3, '#ffb36b'); var key = 'I' + kind + '|' + (k || 1); return MATC[key] || (MATC[key] = interiorMat(kind, k)); }
function colOf(c) { c = normCol(c); return COLC[c] || (COLC[c] = new THREE.Color(c)); }
function rwBuildSpb(sc, bt, whiteM) {
  var D = SPB.data, gm = RW.gm, t0 = performance.now();
  gm.road = PBR ? groundMat('#3e414b', 1, 0.62) : mat('#3b3e48'); // асфальт: и вся проезжая часть, и мосты, и проезды во дворах
  gm.path = PBR ? groundMat('#9a6f5a', 7, 0.95) : mat('#9a6f5a'); // дорожки садов - гранитная крошка
  var K = { RW: RW, bt: bt, textTex: textTex, stoneM: stoneM, intM: intM, photo: photoReg, rr: RW.rr, rwRoad: rwRoad, rwSeg: rwSeg, rwCircle: rwCircle, rwRoadDist: rwRoadDist, rwFreeRect: rwFreeRect, facCol: facCol, colOf: colOf, matC: matC, matE: matE, mat: mat, lod: Math.min(2, QL.Q.p.post || 0),
    geoMerge: geoMerge, facadeGeo: facadeGeo, boxG: boxG, unitBox: boxG(1, 1, 1),
    mats: { water: PBR ? waterMat((2 * D.R + 1200) / 16) : new THREE.MeshPhongMaterial({ color: '#2b5f86', emissive: '#0d2236', shininess: 90, specular: '#9fd0ff', transparent: true, opacity: 0.92 }),
      land: gm.walk, grass: gm.grass, cobble: gm.cobble, granite: gm.granite, road: gm.road, path: gm.path, curb: gm.curb || gm.granite, grime: PBR ? grimeMat() : null, bridge: mat('#55585f'), rail: mat('#2b2d35'), facade: FAC_RACE, fmat: FMAT, roofs: ROOF_M,
      facadeV: FAC_SPB, roofV: ROOF_SPB, roofCols: ROOF_M.map(function (m) { return m.color; }) } };
  spbLayout(D, K); rwBuildGraph();
  RW.spans = findSpans(RW.spb.bridges, function (x, z) { return spbInWater(RW, x, z); }); // этап 5.4: разводные пролёты
  RW.spb.stat = spbBuild(sc, K);
  // этап 7.16: ливнёвки у поребриков и люки - чугун с рельефом (2 вызова на весь город)
  if (PBR && RW.grates && RW.grates.length) {
    // 7.18: фото-сканы ambientCG (CC0): ливнёвка Grate001 (решётка в бетонной обойме), люк ManholeCover005; края - по альфе
    var gr = RW.grates, ng = 0, nh = 0, q, Mt = new THREE.Matrix4(), Qr = new THREE.Quaternion(), Vp = new THREE.Vector3(), Vs = new THREE.Vector3(1, 1, 1), Eu = new THREE.Euler();
    for (q = 0; q < gr.length; q += 4) { if (gr[q + 3]) nh++; else ng++; }
    var mkI = function (geo, key, n) { var m = photoMat(key, { metalness: 0.5, alphaTest: 0.5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); photoReg(m, key, 1); var im = new THREE.InstancedMesh(geo, m, Math.max(1, n)); im.count = 0; im.receiveShadow = true; sc.add(im); return im; };
    var gG = new THREE.PlaneGeometry(0.95, 0.95); gG.rotateX(-Math.PI / 2); var hG = new THREE.PlaneGeometry(0.95, 0.95); hG.rotateX(-Math.PI / 2);
    var Ig = mkI(gG, 'grate', ng), Ih = mkI(hG, 'manhole', nh);
    for (q = 0; q < gr.length; q += 4) { var I = gr[q + 3] ? Ih : Ig; Qr.setFromEuler(Eu.set(0, gr[q + 2], 0)); Vp.set(gr[q], 0.024, gr[q + 1]); Mt.compose(Vp, Qr, Vs); I.setMatrixAt(I.count++, Mt); }
    RW.grateM = [Ig, Ih];
  }
  // этап 7.15: объёмные детали фасадов у камеры (наличники, балконы, карнизы, цоколь, трубы) - Средне и выше
  if (PBR && RW.facE && RW.facE.length && (QL.Q.p.post || 0) >= 1) {
    var fq = QL.Q.p.post || 1, fkM = stoneMat('#ffffff', 0.8, 0, 'q', '#000000', 0); fkM.vertexColors = true;
    RW.fkit = makeFacadeKit(RW.facE, fkM, { r: fq >= 3 ? 125 : (fq >= 2 ? 95 : 60), max: fq >= 3 ? 14000 : (fq >= 2 ? 9000 : 3000), bal: fq >= 2 });
    sc.add(RW.fkit.mesh);
    if (fq >= 2 && POST.composer && QL.Q.p.mirror !== false && !/[#&]nomir\b/.test(location.hash)) { /* 11: на телефоне без планарных отражений */ RW.mirror = new GroundMirror(renderer, { scale: fq >= 3 ? 0.6 : 0.45, half: !!POST.hdr, h: 0.03, far: fq >= 3 ? 260 : 170 }); RW.mirT = -1e9; } // 7.18: отражения в мокром асфальте и воде
    if (RW.curbE && RW.curbE.length) { RW.ckit = makeCurbKit(RW.curbE, stoneMat('#a7a29d', 0.72, 0, 'k'), { r: fq >= 3 ? 90 : (fq >= 2 ? 70 : 40), max: fq >= 3 ? 6000 : (fq >= 2 ? 4500 : 2000), sw: 0.12 }); sc.add(RW.ckit.mesh); } // 7.17
  }
  RW.spbBt = bt; rwRoadMeshes(sc, whiteM, RW.spb.minor); RW.spbBt = null;
  spbSpawns(K);
  // автомойки - у площади Восстания и у Финляндского вокзала, дискотека - на Дворцовой площади
  RW.washSpots = [[980, 1180], [760, -1180]].map(function (p) { return spbFindPlace(K, p[0], p[1], 10, 11, 6); }).filter(Boolean);
  if (!RW.washSpots.length) RW.washSpots = null;
  RW.discoSpot = spbFindPlace(K, -1395, 610, 32, 20, 0);
  // этап 5.4: шаверма-ларьки (ремонт) - на тротуарах у больших улиц
  RW.shawaSpots = [[640, 1080], [210, 960], [-280, 830], [-820, 690], [-1180, 540], [420, 260], [180, -420], [-640, -640], [560, -930], [-260, 300]].map(function (p) { return spbFindPlace(K, p[0], p[1], 4, 4, 3); }).filter(Boolean);
  rwSpbParked();
  rwSpbExtras(K);
  RW.spb.stat.ms = Math.round(performance.now() - t0);
}
/* трамплины через каналы (с набережной на другой берег), трамплины на площадях, бандиты на тротуарах */
function rwSpbExtras(K) {
  var S = RW.spb, rr = RW.rr, cand = [], RL = 10, RH = 3.4;
  RW.roads.concat(S.minor).forEach(function (r) {
    if (!r.name || r.name.indexOf('набережная') < 0 || r.bridge) return;
    for (var i = 0; i < r.pts.length - 1; i++) {
      var a = r.pts[i], b = r.pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 20) continue;
      var ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L;
      for (var s0 = 10; s0 < L - 10; s0 += 25) for (var sd = -1; sd <= 1; sd += 2) {
        var nx = -uz * sd, nz = ux * sd, px = a[0] + ux * s0, pz = a[1] + uz * s0, e = r.w / 2 + 1, d0 = -1, d1 = -1, k;
        for (k = 0; k < 12; k++) if (rwInWater(px + nx * (e + k), pz + nz * (e + k))) { d0 = k; break; }
        if (d0 < 2) continue;
        for (k = d0; k < d0 + 40; k++) if (!rwInWater(px + nx * (e + k), pz + nz * (e + k))) { d1 = k; break; }
        if (d1 < 0 || d1 - d0 < 14 || d1 - d0 > 26) continue;
        var lx = px + nx * (e + d1 + 9), lz = pz + nz * (e + d1 + 9);
        if (rwInWater(lx, lz) || spbRoofH(RW, lx, lz) || spbRoofH(RW, lx + nx * 8, lz + nz * 8)) continue; // за каналом - есть куда приземлиться
        var hx = px + nx * (e + d0 - 1.2 - RL / 2), hz = pz + nz * (e + d0 - 1.2 - RL / 2);
        if (spbRoofH(RW, hx, hz)) continue;
        cand.push({ x: hx, z: hz, ang: Math.atan2(-nx, -nz), w: d1 - d0 });
      }
    }
  });
  for (var i = cand.length - 1; i > 0; i--) { var j = Math.floor(rr() * (i + 1)), t = cand[i]; cand[i] = cand[j]; cand[j] = t; }
  var got = [];
  cand.forEach(function (c) { if (got.length >= 7 || got.some(function (g) { return Math.hypot(g.x - c.x, g.z - c.z) < 380; })) return; got.push(c); rwRampMake(c.x, c.z, c.ang, RL, 5.5, RH, spbBase(RW, c.x, c.z), '#ff8c42'); });
  S.canalRamps = got.length;
  // трамплины на площадях: Дворцовая, Марсово поле, площадь Ленина
  [[59.9386, 30.3149, 0.4], [59.9433, 30.3312, 2.2], [59.9553, 30.3551, -1.1]].forEach(function (q) {
    var x = (q[1] - 30.34082) * 111320 * Math.cos(59.94396 * Math.PI / 180), z = -(q[0] - 59.94396) * 110574, p = spbFindPlace(K, x, z, 14, 14, 0);
    if (p) { rwRampMake(p[0], p[1], q[2], 9, 5.5, 2.8, spbBase(RW, p[0], p[1]), '#f4bd00'); RW.spots.push([p[0] + Math.sin(q[2]) * 14, p[1] + Math.cos(q[2]) * 14, 0]); }
  });
  // бандиты с пулемётами - на тротуарах, по одному на район
  var V = RW.gv.filter(function (v) { return v.n.length === 2 && v.w >= 8 && !rwInWater(v.x, v.z); });
  for (i = V.length - 1; i > 0; i--) { j = Math.floor(rr() * (i + 1)); t = V[i]; V[i] = V[j]; V[j] = t; }
  V.forEach(function (v) {
    if (RW.shooters.length >= 14) return;
    var nb = RW.gv[v.n[0]], dx = nb.x - v.x, dz = nb.z - v.z, l = Math.hypot(dx, dz) || 1, sd = rr() < 0.5 ? 1 : -1, o = v.w / 2 + 2.2, x = v.x - dz / l * o * sd, z = v.z + dx / l * o * sd;
    if (RW.shooters.some(function (s) { return Math.hypot(s.x - x, s.z - z) < 260; })) return;
    if (rwInWater(x, z) || spbRoofH(RW, x, z) || spbRoofH(RW, x + 1.5, z) || spbRoofH(RW, x - 1.5, z) || spbRoofH(RW, x, z + 1.5) || spbRoofH(RW, x, z - 1.5) || rwMinorNear(x, z, 0.6)) return;
    RW.shooters.push({ x: x, z: z, y: spbBase(RW, x, z) });
  });
}
/* машины, припаркованные по-питерски - на краю тротуара, вдоль улиц */
function rwSpbParked() {
  var rr = RW.rr, V = RW.gv, used = [];
  var cand = V.filter(function (v) { return v.n.length === 2 && v.k === 'st' && v.w >= 8 && !rwInWater(v.x, v.z) && !rwJuncNear(v.x, v.z, 14); });
  for (var i = cand.length - 1; i > 0; i--) { var j = Math.floor(rr() * (i + 1)), t = cand[i]; cand[i] = cand[j]; cand[j] = t; }
  cand.forEach(function (v) {
    if (RW.parkedSpots.length >= 16 || used.some(function (u) { return Math.hypot(u.x - v.x, u.z - v.z) < 110; })) return;
    var nb = V[v.n[0]], dx = nb.x - v.x, dz = nb.z - v.z, l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    var sd = rr() < 0.5 ? 1 : -1, o = v.w / 2 + 0.9, x = v.x - dz * o * sd, z = v.z + dx * o * sd;
    for (var a = -2.4; a <= 2.4; a += 1.2) for (var b = -1.2; b <= 1.2; b += 1.2) { var px = x + dx * a - dz * b, pz = z + dz * a + dx * b; if (rwInWater(px, pz) || spbRoofH(RW, px, pz) || rwMinorNear(px, pz, 0.5)) return; }
    used.push(v); RW.parkedSpots.push([x, z, Math.atan2(-dx, -dz)]);
  });
}
export function rwBuild(sc) {
  if (RW.built) return; RW.built = true; RW.scene = sc;
  var before = new Set(sc.children);
  if (!FMAT.length) { for (var v = 0; v < 8; v++) FMAT.push(makeFacadeMat(FACADES[v], v + 1)); }
  if (PBR && !FAC_RACE) set_FAC_RACE(makeFacadeMat('#ffffff', 0)); // гонка: один материал на все дома, цвет - у экземпляра
  if (MAPID === 'spb' && !FAC_SPB) { set_FAC_SPB(makeFacadeMat('#ffffff', 3)); FAC_SPB.vertexColors = true; if (PBR) FAC_SPB.defines.FAC_BID = 1; set_ROOF_SPB(mat('#ffffff', { roughness: 0.55, metalness: 0.35 })); ROOF_SPB.vertexColors = true; }
  if (!ROOF_M.length) set_ROOF_M(['#5e3a33', '#3f4c45', '#55585f', '#4a3f3a', '#6a4a3a'].map(function (c) { return mat(c, { roughness: 0.55, metalness: 0.35 }); })); // крашеное кровельное железо
  var bt = new Batch(), i, j, k, rr = seededRand(0xC0FFEE);
  RW.rr = rr;
  // PBR: узоры и лужи в шейдере (render/ground.js); Низко - плоские цвета, как раньше
  var G = PBR ? groundMat : function (c) { return mat(c); };
  var walkM = G('#8a8582', 3, 0.82), grass = G(PBR ? '#3f6b34' : '#4f8a3c', 5, 0.95), cobble = G('#ad9a82', 4, 0.72), dirt = G('#8f714e', 7, 0.95), conc = G('#8a8c90', 6, 0.86), paved = G('#77757a', 6, 0.84);
  var granite = G('#7d6f6a', 8, 0.72), curbM = G('#8e8a88', 9, 0.68); RW.gm = { walk: walkM, grass: grass, cobble: cobble, conc: conc, paved: paved, granite: granite, curb: curbM };
  var water = PBR ? waterMat(3000 / 16) : new THREE.MeshPhongMaterial({ color: '#2b5f86', emissive: '#0d2236', shininess: 90, specular: '#9fd0ff', transparent: true, opacity: 0.92 });
  var whiteM = mat('#eeeeee', { emissive: '#777777', emissiveIntensity: 0.25 });
  RW.mats = { roof: mat('#4a4458'), trim: mat('#f4e8c8'), white: whiteM };
  if (MAPID === 'spb' && !SPB.data) set_MAPID('old'); // карта не загрузилась - играем на старой (и в старых комнатах)
  if (MAPID === 'spb') rwBuildSpb(sc, bt, whiteM);
  else {
  rwLayout(); rwBuildGraph();
  /* вода */
  var wtr = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), water); wtr.rotation.x = -Math.PI / 2; wtr.position.y = -1.3; wtr.renderOrder = 1; sc.add(wtr); // после земли: скрытые пиксели воды не считаются
  /* земля */
  function shapeMesh(pts, holes, m, y) {
    var s = new THREE.Shape(); pts.forEach(function (p, n) { if (n) s.lineTo(p[0], -p[1]); else s.moveTo(p[0], -p[1]); });
    (holes || []).forEach(function (h) { var hp = new THREE.Path(); h.forEach(function (p, n) { if (n) hp.lineTo(p[0], -p[1]); else hp.moveTo(p[0], -p[1]); }); s.holes.push(hp); });
    var ms = new THREE.Mesh(new THREE.ShapeGeometry(s), m); ms.rotation.x = -Math.PI / 2; ms.position.y = y || 0; ms.receiveShadow = true; sc.add(ms); return ms;
  }
  function coastPoly(z0, z1, xE) { var p = [], z; for (z = z0; z <= z1 + 0.01; z += 6) p.push([rwCoast(Math.min(z, z1)), Math.min(z, z1)]); p.push([xE, z1], [xE, z0]); return p; }
  shapeMesh(coastPoly(-340, -RW.CW, 24), null, paved, 0); shapeMesh(coastPoly(RW.CW, 340, 24), null, paved, 0);
  shapeMesh([[RW.canalEnd, -RW.CW - 0.5], [24, -RW.CW - 0.5], [24, RW.CW + 0.5], [RW.canalEnd, RW.CW + 0.5]], null, paved, 0);
  shapeMesh(coastPoly(-340, -RW.CW, -277), null, conc, 0.004); shapeMesh(coastPoly(RW.CW, 340, -277), null, conc, 0.004);
  var holes = RW.lakes.map(function (L) { var h = []; for (var a = 0; a < 48; a++) { var t = -a / 48 * Math.PI * 2; h.push([L.x + Math.cos(t) * L.rx, L.z + Math.sin(t) * L.rz]); } return h; });
  shapeMesh([[23.9, -340], [560, -340], [560, 340], [23.9, 340]], holes, grass, 0);
  /* набережные */
  var cw = []; for (var z = -340; z < 340; z += 6) { if (z + 6 > -RW.CW && z < RW.CW) continue; cw.push([z, z + 6]); }
  cw.forEach(function (s) { var x0 = rwCoast(s[0]), x1 = rwCoast(s[1]), len = Math.hypot(x1 - x0, 6); bt.add('quay', granite, boxG(1.2, 3.2, len + 0.3), (x0 + x1) / 2 - 0.5, -1.5, (s[0] + s[1]) / 2, Math.atan2(x1 - x0, 6)); });
  var cx0 = rwCoast(0) - 4, clen = RW.canalEnd - cx0;
  for (var sd = -1; sd <= 1; sd += 2) {
    bt.add('canal', granite, boxG(clen, 3.2, 1.2), cx0 + clen / 2, -1.5, sd * (RW.CW + 0.6));
    var gaps = RW.bridges.map(function (b) { return [b.x - b.w / 2, b.x + b.w / 2]; }), prev = cx0;
    gaps.concat([[RW.canalEnd, RW.canalEnd]]).forEach(function (g) { var len = g[0] - prev; if (len > 1) { bt.add('parapet', granite, boxG(len, 0.9, 0.6), prev + len / 2, 0.45, sd * (RW.CW + 0.3)); rwBox(prev, sd * RW.CW, g[0], sd * (RW.CW + 0.6), 'parapet'); } prev = g[1]; });
  }
  bt.add('canal', granite, boxG(1.2, 3.2, RW.CW * 2 + 2), RW.canalEnd + 0.6, -1.5, 0); rwBox(RW.canalEnd - 0.3, -RW.CW, RW.canalEnd + 0.6, RW.CW, 'parapet');
  RW.bridges.forEach(function (b) {
    bt.add('bridge', mat('#55585f'), boxG(b.w, 1.0, RW.CW * 2 + 1.4), b.x, -0.506, 0);
    for (var s2 = -1; s2 <= 1; s2 += 2) { bt.add('rail', mat('#2b2d35'), boxG(0.35, 1.0, RW.CW * 2), b.x + s2 * (b.w / 2 - 0.2), 0.5, 0); rwBox(b.x + s2 * (b.w / 2) - 0.3, -RW.CW, b.x + s2 * (b.w / 2) + 0.3, RW.CW, 'rail'); }
  });
  rwRampMake(-235, -16.5, Math.PI, 9, 5.5, 2.6); rwRampMake(-165, 16.5, 0, 9, 5.5, 2.6);
  /* причалы */
  RW.piers.forEach(function (p, n) {
    var len = p.x1 - p.x0; bt.add('pier', mat('#5b5e66'), boxG(len, 1.6, p.w), p.x0 + len / 2, -0.8, p.z);
    for (var q = p.x0 + 6; q < p.x1 - 4; q += 12) for (var e = -1; e <= 1; e += 2) bt.add('pile', mat('#3b3d44'), boxG(1, 4, 1), q, -2.8, p.z + e * (p.w / 2 - 1));
    for (q = p.x0 + 3; q < p.x1 - 8; q += 9) for (e = -1; e <= 1; e += 2) bt.add('bollard', mat('#f4bd00'), CylG(0.3, 0.35, 0.6, 10), q, 0.3, p.z + e * (p.w / 2 - 0.6));
    RW.spots.push([p.x0 + 26, p.z + (n % 2 ? 4 : -4), 0]);
    for (q = -1; q <= 1; q++) RW.props.push({ x: p.x0 + 12, z: p.z + q * 2.6, kind: 'barrier', ry: Math.PI / 2 });
  });
  [60, -125].forEach(function (pz) { rwCrane(bt, -385, pz); });
  rwPort(bt);
  /* дороги, разметка */
  rwRoadMeshes(sc, whiteM);
  rwRoundabouts(bt);
  /* центр: кварталы */
  var TYPES = { '0,0': 'yard', '0,1': 'build', '0,2': 'market', '0,4': 'garage', '0,5': 'build', '0,6': 'yard', '1,0': 'build', '1,1': 'park', '1,2': 'build', '1,4': 'yard', '1,5': 'construction', '1,6': 'build',
    '2,0': 'square', '2,1': 'build', '2,2': 'yard', '2,3': 'plaza', '2,4': 'build', '2,5': 'park', '2,6': 'build', '3,0': 'build', '3,1': 'admiralty', '3,2': 'park', '3,3': 'plaza', '3,4': 'market', '3,5': 'build', '3,6': 'construction' };
  for (i = 0; i < RW.GX.length - 1; i++) for (j = 0; j < RW.GZ.length - 1; j++) {
    var ty = TYPES[i + ',' + j]; if (!ty) continue;
    var wx0 = i === 0 ? 8 : 9, wx1 = i === 3 ? 11 : 9;
    var x0 = RW.GX[i] + wx0 + 0.5, x1 = RW.GX[i + 1] - wx1 - 0.5, z0 = RW.GZ[j] + 9.5, z1 = RW.GZ[j + 1] - 9.5;
    var b = { i: i, j: j, x0: x0, x1: x1, z0: z0, z1: z1, cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0, type: ty };
    RW.blocks.push(b);
    bt.add('slab' + ty, ty === 'park' ? grass : (ty === 'square' || ty === 'market' || ty === 'plaza' ? cobble : (ty === 'construction' ? dirt : walkM)), boxG(b.w, 0.14, b.d), b.cx, 0.07, b.cz);
    if (ty === 'plaza') { rwPlaza(bt, b); continue; }
    ({ build: rwBuildingsBlock, park: rwPark, square: rwSquare, admiralty: rwAdmiralty, yard: rwYard, garage: rwGarage, construction: rwConstruction, market: rwMarket })[ty](bt, b);
  }
  /* парк и окрестности */
  rwParkBig(bt);
  rwSuburbs(bt);
  /* край карты */
  var LX = RW.LIMX, LZ = RW.LIMZ, ring = [];
  for (k = -300; k < 480; k += 24) { ring.push([k, -LZ - 26]); ring.push([k, LZ + 26]); }
  for (k = -LZ - 26; k <= LZ + 26; k += 24) ring.push([LX + 26, k]);
  ring.forEach(function (p, n) { var h = 14 + rwHash(n, 3) * 22, fv = Math.floor(rwHash(n, 4) * 8); if (FAC_RACE) bt.addC('fac', FAC_RACE, facadeGeo(23, h, 23), p[0], h / 2, p[1], facCol(n, 77)); else bt.add('fac' + fv, FMAT[fv], facadeGeo(23, h, 23), p[0], h / 2, p[1]); bt.add('roof', RW.mats.roof, boxG(23.6, 0.6, 23.6), p[0], h + 0.3, p[1]); });
  for (k = -LZ; k <= LZ; k += 4) bt.add('edgewall', conc, boxG(0.5, 1.6, 4.05), LX + 2, 0.8, k);
  for (k = -278; k <= LX + 2; k += 4) for (var e2 = -1; e2 <= 1; e2 += 2) bt.add('edgewall', conc, boxG(4.05, 1.6, 0.5), k, 0.8, e2 * (LZ + 2));
  rwBox(-470, -LZ - 60, LX + 60, -LZ - 1.5, 'edge'); rwBox(-470, LZ + 1.5, LX + 60, LZ + 60, 'edge');
  rwBox(-500, -LZ - 60, -446, LZ + 60, 'edge'); rwBox(LX + 1.5, -LZ - 60, LX + 60, LZ + 60, 'edge');
  for (k = 0; k < 5; k++) { var shx = -560 - rwHash(k, 9) * 120, shz = -240 + k * 120; bt.add('ship', mat('#2a2e38'), boxG(60, 8, 14), shx, 2, shz); bt.add('ship', mat('#c8553d'), boxG(14, 10, 12), shx + 18, 9, shz); }
  }
  rwLampsAndSigns();
  rwRoadStuff(bt);
  RW.staticBatched = rwStaticBatch(sc, bt, before);
  bt.flush(sc);
  applyTextures();
  FMAT.concat(FAC_RACE ? [FAC_RACE] : [], FAC_SPB ? [FAC_SPB] : []).forEach(function (m) { var c = BATCH_MATS.get(m); if (c) c.emissiveIntensity = LOOK.winK; });
  SIGNM.forEach(function (m) { var c = BATCH_MATS.get(m); if (c) c.color.setScalar(LOOK.signK); });
  rwSpots();
  rwMinimap();
  BATCH_GEO.clear(); // исходные геометрии уже скопированы в батчи
  if (RW.spb) { rwWetMask(); stashList(); /* этап 7.4: места заначек - пока дорожки садов ещё в памяти */ var S = RW.spb; S.D = S.b = S.parts = S.land = S.walk = S.grass = S.paths = S.cob = S.trees = null; SPB.data = null; } // данные карты больше не нужны - память телефона
}
/* разметка и асфальт по графу */
/* 9.6: перекрёсток по геометрии - точка лежит на поперечной улице (не параллельной dx,dz, не проезд) в пределах её ширины + pad.
   Узлы графа у широких перекрёстков стоят не по центру и по несколько - по ним разметка «пролезала» через перекрёсток. */
export function rwCrossAt(x, z, dx, dz, pad, self) {
  var L = RW.sgrid[Math.floor(x / 40) + ',' + Math.floor(z / 40)];
  if (L) for (var i = 0; i < L.length; i++) { var g = L[i]; if (g.r === self || g.r.minor) continue;
    var ex = g.bx - g.ax, ez = g.bz - g.az, el = Math.hypot(ex, ez) || 1; if (Math.abs((ex * dx + ez * dz) / el) > 0.82) continue;
    if (rwSegDist(g, x, z) < g.w / 2 + pad) return true; }
  return false;
}
/* сегмент своей улицы (почти параллельный направлению), ближайший к точке */
function rwSegAlong(x, z, dx, dz) {
  var L = RW.sgrid[Math.floor(x / 40) + ',' + Math.floor(z / 40)], b = null, bd = 1e9;
  if (L) for (var i = 0; i < L.length; i++) { var g = L[i], ex = g.bx - g.ax, ez = g.bz - g.az, el = Math.hypot(ex, ez) || 1;
    if (Math.abs((ex * dx + ez * dz) / el) < 0.9) continue; var d = rwSegDist(g, x, z); if (d < bd) { bd = d; b = g; } }
  return bd < 3 ? b : null;
}
/* у «зебры»: точка на её полосе (вдоль дороги ±along, поперёк - ширина + 1 м) */
function rwXwalkNear(x, z, along) {
  var G = xgN(); if (!G) return false; var cx = Math.floor(x / 32), cz = Math.floor(z / 32);
  for (var i = cx - 1; i <= cx + 1; i++) for (var j = cz - 1; j <= cz + 1; j++) { var L = G.get(rwGK(i, j)); if (L) for (var q = 0; q < L.length; q++) { var X = L[q], ox = x - X.x, oz = z - X.z;
    if (Math.abs(ox * X.dx + oz * X.dz) < along && Math.abs(-ox * X.dz + oz * X.dx) < X.w / 2 + 1) return true; } }
  return false;
}
function rwRoadMeshes(sc, whiteM, extra) {
  var pos = [], idx = [], mk = [], mi = [];
  function addQuad(P, I, a, b, c, d, y) { var o = P.length / 3; P.push(a[0], y, a[1], b[0], y, b[1], c[0], y, c[1], d[0], y, d[1]); I.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); }
  // порядок углов как у полосы дороги (левый, правый, ...): лицом вверх - иначе разметку отсекает (была невидима с этапа 2.1)
  function rect(P, I, cx, cz, dx, dz, len, wid, y) { var px = -dz, pz = dx, l = len / 2, w = wid / 2; addQuad(P, I, [cx - dx * l + px * w, cz - dz * l + pz * w], [cx - dx * l - px * w, cz - dz * l - pz * w], [cx + dx * l + px * w, cz + dz * l + pz * w], [cx + dx * l - px * w, cz + dz * l - pz * w], y); }
  var DS = RW.spb ? 10 : 20;
  function disc(P, I, cx, cz, r, y) { var o = P.length / 3; P.push(cx, y, cz); for (var a = 0; a <= DS; a++) { var t = a / DS * Math.PI * 2; P.push(cx + Math.cos(t) * r, y, cz + Math.sin(t) * r); if (a) I.push(o, o + a + 1, o + a); } }
  /* 9.6: «зебры» и стоп-линии - до продольной разметки (она их обходит). От узла идём по улице, пока точка лежит на поперечной
     улице, - «зебра» сразу за перекрёстком, по ширине своей улицы; рядом с уже поставленной (другой узел того же перекрёстка) - не ставим. */
  RW.xwalks = []; RW.xgrid = {};
  if (!RW.spb) RW.gv.forEach(function (J) { // старая карта - как было
    if (!J.j || J.round || J.x > 14 || J.x < -270) return;
    J.n.forEach(function (ni) {
      var N = RW.gv[ni], dx = N.x - J.x, dz = N.z - J.z, l = Math.hypot(dx, dz); dx /= l; dz /= l;
      var cx = J.x + dx * (J.w / 2 + 2.4), cz = J.z + dz * (J.w / 2 + 2.4), w = Math.min(J.w, N.w);
      if (rwInWater(cx, cz)) return;
      for (var s = -w / 2 + 1; s <= w / 2 - 1; s += 1.1) rect(mk, mi, cx - dz * s, cz + dx * s, dx, dz, 2.8, 0.55, 0.036);
    });
  });
  if (RW.spb) RW.gv.forEach(function (J) {
    if (!J.j || J.round || J.w < 9 || rwHash(Math.round(J.x), Math.round(J.z)) < 0.12) return; // 9.6: «зебры» почти на всех перекрёстках (было - треть пропускали, и только от 11 м)
    J.n.forEach(function (ni) {
      var N = RW.gv[ni], dx = N.x - J.x, dz = N.z - J.z, l = Math.hypot(dx, dz); if (l < 1) return; dx /= l; dz /= l;
      var sg0 = rwSegAlong(J.x + dx * 3, J.z + dz * 3, dx, dz); if (!sg0 || sg0.r.minor || sg0.w < 7) return;
      var self = sg0.r, s0 = 0;
      while (s0 < 40 && rwCrossAt(J.x + dx * s0, J.z + dz * s0, dx, dz, 0.6, self)) s0 += 0.5;
      if (s0 >= 40) return;
      var cx = J.x + dx * (s0 + 1.8), cz = J.z + dz * (s0 + 1.8), sx = J.x + dx * (s0 + 4.6), sz = J.z + dz * (s0 + 4.6);
      var sg = rwSegAlong(cx, cz, dx, dz) || sg0, w = sg.w;
      if (rwInWater(cx, cz) || !spbOnRoad(RW, cx, cz) || !spbOnRoad(RW, sx, sz) || rwCrossAt(sx, sz, dx, dz, 0.3, self) || rwJuncNear(sx, sz, -2)) return;
      // за «зеброй» улица идёт дальше (не перемычка между двумя проезжими частями внутри перекрёстка)
      for (var e2 = 9; e2 <= 15; e2 += 3) { var fx = J.x + dx * (s0 + e2), fz = J.z + dz * (s0 + e2); if (!spbOnRoad(RW, fx, fz) || rwCrossAt(fx, fz, dx, dz, 0.3, self) || !rwSegAlong(fx, fz, dx, dz)) return; }
      if (RW.xwalks.some(function (X) { return Math.hypot(X.x - cx, X.z - cz) < 9 || (Math.abs(X.dx * dx + X.dz * dz) > 0.7 && Math.abs((cx - X.x) * X.dx + (cz - X.z) * X.dz) < 9 && Math.abs(-(cx - X.x) * X.dz + (cz - X.z) * X.dx) < (X.w + w) / 2 + 1); })) return;
      // «зебра» ложится по оси сегмента своей улицы (узел может стоять сбоку от оси)
      var ex = sg.bx - sg.ax, ez = sg.bz - sg.az, el = Math.hypot(ex, ez) || 1, t = ((cx - sg.ax) * ex + (cz - sg.az) * ez) / (el * el);
      if (t > 0 && t < 1) { var ox = sg.ax + ex * t, oz = sg.az + ez * t; sx += ox - cx; sz += oz - cz; cx = ox; cz = oz; }
      for (var s = -w / 2 + 0.9; s <= w / 2 - 0.9; s += 1.1) rect(mk, mi, cx - dz * s, cz + dx * s, dx, dz, 2.8, 0.55, 0.036);
      // стоп-линия - на полосах, которые едут к перекрёстку (правостороннее движение: справа от направления к J)
      for (var q = 0.3; q < w / 2 - 0.5; q += 0.5) rect(mk, mi, sx + dz * (q + 0.25), sz - dx * (q + 0.25), dx, dz, 0.4, 0.52, 0.036);
      var X = { x: cx, z: cz, dx: dx, dz: dz, w: w }; RW.xwalks.push(X);
      var k = Math.floor(cx / 32) + ',' + Math.floor(cz / 32); (RW.xgrid[k] = RW.xgrid[k] || []).push(X); RW.xgridN = null; // 11: числовую сетку - заново
    });
  });
  RW.roads.concat(extra || []).forEach(function (r) {
    var P = r.pts, n = P.length, hw = r.w / 2, L = [], R = [], i;
    for (i = 0; i < n; i++) {
      var cur = P[i], hasP = i > 0 || r.closed, hasN = i < n - 1 || r.closed, d1 = null, d2 = null;
      if (hasP) { var pv = P[(i - 1 + n) % n], l1 = Math.hypot(cur[0] - pv[0], cur[1] - pv[1]); d1 = [(cur[0] - pv[0]) / l1, (cur[1] - pv[1]) / l1]; }
      if (hasN) { var nx = P[(i + 1) % n], l2 = Math.hypot(nx[0] - cur[0], nx[1] - cur[1]); d2 = [(nx[0] - cur[0]) / l2, (nx[1] - cur[1]) / l2]; }
      var t = d1 && d2 ? [d1[0] + d2[0], d1[1] + d2[1]] : (d1 || d2), tl = Math.hypot(t[0], t[1]) || 1; t = [t[0] / tl, t[1] / tl];
      var px = -t[1], pz = t[0], mit = d1 && d2 ? 1 / Math.max(0.5, px * -d1[1] + pz * d1[0]) : 1;
      L.push([cur[0] + px * hw * mit, cur[1] + pz * hw * mit]); R.push([cur[0] - px * hw * mit, cur[1] - pz * hw * mit]);
    }
    var m = r.closed ? n : n - 1;
    if (!RW.spb || r.bridge) for (i = 0; i < m; i++) { var b2 = (i + 1) % n; addQuad(pos, idx, L[i], R[i], L[b2], R[b2], 0.02); }
    if (r.minor) return; // проезды - без кругов на концах и без разметки
    if (!r.closed && !RW.spb) { disc(pos, idx, P[0][0], P[0][1], hw, 0.021); disc(pos, idx, P[n - 1][0], P[n - 1][1], hw, 0.021); } // проезды - без разметки
    /* 7.16: разметка по ГОСТу - широкие улицы (2+ полосы в сторону): двойная сплошная 1.3 по оси и прерывистые 1.5 между полосами
       (штрих 3 м, разрыв 9 м); узкие - одна прерывистая по оси. У перекрёстков разметки нет (там стоп-линии и «зебры» ниже). */
    var lanes = RW.spb ? Math.max(1, Math.floor((hw - 0.3) / 3.4)) : 1, wide = RW.spb && r.w >= 13 && lanes >= 2;
    for (i = 0; i < m; i++) {
      var A = P[i], B = P[(i + 1) % n], len = Math.hypot(B[0] - A[0], B[1] - A[1]), dx = (B[0] - A[0]) / len, dz = (B[1] - A[1]) / len;
      if (wide) {
        var run0 = -1, flush = function (a, b) { if (b - a < 0.5) return; var mx0 = A[0] + dx * (a + b) / 2, mz0 = A[1] + dz * (a + b) / 2;
          rect(mk, mi, mx0 + dz * 0.13, mz0 - dx * 0.13, dx, dz, b - a, 0.12, 0.035); rect(mk, mi, mx0 - dz * 0.13, mz0 + dx * 0.13, dx, dz, b - a, 0.12, 0.035); };
        for (var s0 = 0; s0 <= len; s0 += 1.5) { // двойная сплошная - отрезками (обрывается у перекрёстков, вне проезжей части, над водой)
          var qx = A[0] + dx * Math.min(s0, len), qz = A[1] + dz * Math.min(s0, len), good = !(rwJuncNear(qx, qz, 2) || rwCrossAt(qx, qz, dx, dz, 4, r) || rwXwalkNear(qx, qz, 6) || (RW.spb && !spbOnRoad(RW, qx, qz)) || rwInWater(qx, qz));
          if (good && run0 < 0) run0 = s0; if ((!good || s0 + 1.5 > len) && run0 >= 0) { flush(run0, good ? len : s0); run0 = -1; }
        }
        for (var ln = 1; ln < lanes; ln++) for (var sg = -1; sg <= 1; sg += 2) {
          var off = ln * (hw / lanes) * sg;
          for (var s = 2; s < len - 1.5; s += 12) { var cx = A[0] + dx * s + dz * off, cz = A[1] + dz * s - dx * off; if (rwJuncNear(cx, cz, 2) || rwCrossAt(cx, cz, dx, dz, 4, r) || rwXwalkNear(cx, cz, 6) || !spbOnRoad(RW, cx, cz) || !spbOnRoad(RW, cx - dx * 1.6, cz - dz * 1.6) || !spbOnRoad(RW, cx + dx * 1.6, cz + dz * 1.6) || rwInWater(cx, cz)) continue; rect(mk, mi, cx, cz, dx, dz, 3, 0.12, 0.035); }
        }
        continue;
      }
      for (var s = 3; s < len - 1.5; s += 6.5) {
        var cx = A[0] + dx * s, cz = A[1] + dz * s;
        if (rwJuncNear(cx, cz, RW.spb ? 1 : 4) || (RW.spb && (rwCrossAt(cx, cz, dx, dz, 5, r) || rwXwalkNear(cx, cz, 6)))) continue;
        if ((rwInWater(cx, cz) && r.kind !== 'pier') || (RW.spb && (!spbOnRoad(RW, cx, cz) || !spbOnRoad(RW, cx - dx * 1.6, cz - dz * 1.6) || !spbOnRoad(RW, cx + dx * 1.6, cz + dz * 1.6)))) continue;
        rect(mk, mi, cx, cz, dx, dz, 3, 0.2, 0.035);
        if (r.w >= 20) { rect(mk, mi, cx + dz * (hw - 1.2), cz - dx * (hw - 1.2), dx, dz, 6.5, 0.16, 0.035); rect(mk, mi, cx - dz * (hw - 1.2), cz + dx * (hw - 1.2), dx, dz, 6.5, 0.16, 0.035); }
      }
    }
  });
  function geo(P, I) { var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g; }
  var roadM = (RW.gm && RW.gm.road) || (PBR ? groundMat('#3e414b', 1, 0.62) : mat('#3b3e48'));
  if (RW.spb && RW.spbBt) RW.spbBt.add('slabroad', roadM, geo(pos, idx), 0, 0, 0); // Петербург: асфальт мостов - в одном батче со всей проезжей частью
  else { var road = new THREE.Mesh(geo(pos, idx), roadM); road.receiveShadow = true; sc.add(road); }
  if (RW.gm) RW.gm.road = roadM;
  var marks = new THREE.Mesh(geo(mk, mi), PBR ? groundMat('#d9d7cf', 2, 0.6, { emissive: '#777777', emissiveIntensity: 0.07 }) : whiteM); marks.receiveShadow = true; sc.add(marks);
  if (RW.spb && PBR) { rwRuts(sc); rwGuardrails(sc); } // 9.5: колея и отбойники - Средне и выше
}
/* 9.5: колея - тёмные накатанные следы шин по два на каждую полосу движения (мягкие края, пятнами вдоль), одной сеткой на город */
function rwRuts(sc) {
  var P = [], U = [], I = [], pieces = 0;
  RW.roads.forEach(function (r) {
    if (r.minor || r.bridge) return;
    var pts = r.pts, n = pts.length, hw = r.w / 2, lanes = Math.max(1, Math.floor((hw - 0.3) / 3.4)), m = r.closed ? n : n - 1;
    for (var i = 0; i < m; i++) {
      var A = pts[i], B = pts[(i + 1) % n], len = Math.hypot(B[0] - A[0], B[1] - A[1]); if (len < 2) continue;
      var dx = (B[0] - A[0]) / len, dz = (B[1] - A[1]) / len;
      for (var sg = -1; sg <= 1; sg += 2) for (var ln = 0; ln < lanes; ln++) for (var tk = -1; tk <= 1; tk += 2) {
        var off = ((ln + 0.5) * (hw / lanes) + tk * 0.78) * sg;
        for (var s0 = 0; s0 < len; s0 += 8) {
          var s1 = Math.min(len, s0 + 8), mx = A[0] + dx * (s0 + s1) / 2 + dz * off, mz = A[1] + dz * (s0 + s1) / 2 - dx * off;
          if (rwJuncNear(mx, mz, 5) || !spbOnRoad(RW, mx, mz) || rwInWater(mx, mz)) continue;
          var o = P.length / 3, w = 0.3, y = rwBaseY(mx, mz) + 0.032;
          var ax = A[0] + dx * s0 + dz * off, az = A[1] + dz * s0 - dx * off, bx = A[0] + dx * s1 + dz * off, bz = A[1] + dz * s1 - dx * off;
          P.push(ax + dz * w, y, az - dx * w, ax - dz * w, y, az + dx * w, bx + dz * w, y, bz - dx * w, bx - dz * w, y, bz + dx * w);
          var v0 = (s0 + i * 13.7 + off * 3.1) / 6, v1 = v0 + (s1 - s0) / 6;
          U.push(0, v0, 1, v0, 0, v1, 1, v1); I.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); pieces++;
        }
      }
    }
  });
  if (!pieces) return;
  var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
  var tex = cachedTex('ruts', function () { return canvasTex(64, 512, function (c) {
    var im = c.createImageData(64, 512), d = im.data;
    for (var y = 0; y < 512; y++) { var along = 0.55 + 0.45 * Math.sin(y * 0.031) * Math.sin(y * 0.0117 + 1.3) + 0.2 * Math.sin(y * 0.29);
      for (var x = 0; x < 64; x++) { var u = x / 63, e = Math.pow(Math.sin(u * Math.PI), 1.4), n = 0.75 + 0.25 * Math.random(), a = Math.max(0, Math.min(1, e * along * n));
        var k = (y * 64 + x) * 4; d[k] = d[k + 1] = d[k + 2] = Math.round(a * 255); d[k + 3] = 255; } }
    c.putImageData(im, 0, 0); }); });
  tex.wrapS = THREE.ClampToEdgeWrapping; tex.wrapT = THREE.RepeatWrapping;
  var m = new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.42, alphaMap: tex, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  var M = new THREE.Mesh(g, m); M.receiveShadow = true; M.renderOrder = 1; M.userData.dyn = true; M.frustumCulled = false; sc.add(M); RW.ruts = pieces; RW.rutM = M;
}
/* 9.5: металлические дорожные отбойники (оцинкованная «волна» на стойках) вдоль самых широких проспектов и набережных - по краю
   тротуара, с разрывами у перекрёстков, «зебр», въездов и над водой. Только для вида (машины и люди сквозь них проходят, как сквозь кусты) */
function rwGuardrails(sc) {
  var segs = [];
  RW.roads.forEach(function (r) {
    if (r.minor || r.bridge || r.w < 15.5) return;
    var pts = r.pts, n = pts.length, hw = r.w / 2, m = r.closed ? n : n - 1;
    for (var i = 0; i < m; i++) {
      var A = pts[i], B = pts[(i + 1) % n], len = Math.hypot(B[0] - A[0], B[1] - A[1]); if (len < 4) continue;
      var dx = (B[0] - A[0]) / len, dz = (B[1] - A[1]) / len;
      for (var sg = -1; sg <= 1; sg += 2) for (var s0 = 2; s0 + 4 <= len - 2; s0 += 4) {
        var off = (hw + 0.55) * sg, mx = A[0] + dx * (s0 + 2) + dz * off, mz = A[1] + dz * (s0 + 2) - dx * off, rx = A[0] + dx * (s0 + 2) + dz * (hw - 0.8) * sg, rz = A[1] + dz * (s0 + 2) - dx * (hw - 0.8) * sg;
        if (rwJuncNear(mx, mz, 9) || spbOnRoad(RW, mx, mz) || !spbOnRoad(RW, rx, rz) || rwInWater(mx, mz) || rwInBuilding(mx, mz, 1)) continue;
        var nearX = (RW.xwalks || []).some(function (X) { return Math.hypot(X.x - mx, X.z - mz) < 9; }); if (nearX) continue;
        segs.push(mx, rwBaseY(mx, mz), mz, Math.atan2(dx, dz));
      }
    }
  });
  var N = segs.length / 4; if (!N) return;
  // профиль «волны» (сечение 0,31 м), вытянут на 4 м; стойка - швеллер 1 м
  var sh = new THREE.Shape(); sh.moveTo(0, -0.155); [[0.03, -0.12], [0.0, -0.06], [0.03, 0], [0.0, 0.06], [0.03, 0.12], [0, 0.155], [-0.005, 0.155], [0.025, 0.12], [-0.005, 0.06], [0.025, 0], [-0.005, -0.06], [0.025, -0.12], [-0.005, -0.155]].forEach(function (q) { sh.lineTo(q[0], q[1]); });
  var beam = new THREE.ExtrudeGeometry(sh, { depth: 4.02, bevelEnabled: false, curveSegments: 1 }); beam.translate(0, 0.62, -2.01);
  var post = new THREE.BoxGeometry(0.08, 0.78, 0.12); post.translate(-0.07, 0.39, 0);
  var metal = new THREE.MeshStandardMaterial({ color: '#a2a7ad', metalness: 0.75, roughness: 0.42, envMapIntensity: 1.1 }), dark = new THREE.MeshStandardMaterial({ color: '#56595e', metalness: 0.5, roughness: 0.6 });
  var IB = new THREE.InstancedMesh(beam, metal, N), IP = new THREE.InstancedMesh(post, dark, N), Mx = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), S1 = new THREE.Vector3(1, 1, 1), Pp = new THREE.Vector3();
  for (var k = 0; k < N; k++) { Q.setFromAxisAngle(Y, segs[k * 4 + 3]); Pp.set(segs[k * 4], segs[k * 4 + 1], segs[k * 4 + 2]); Mx.compose(Pp, Q, S1); IB.setMatrixAt(k, Mx); IP.setMatrixAt(k, Mx); }
  [IB, IP].forEach(function (M) { M.castShadow = !!QL.Q.p.detailShadows; M.receiveShadow = true; M.userData.dyn = true; M.computeBoundingSphere(); sc.add(M); });
  RW.rails = N;
}
