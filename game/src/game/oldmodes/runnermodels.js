// старый раннер: модели (Жига, БелАЗ, препятствия, арка, монеты), пул
// Этап 13: перенесено из game.js без изменений логики (tools/modules/split.mjs). Описание системы - docs/modules/.
import * as THREE from 'three';
import { BH, BL, CapG, ConeG, CylG, RAMP, RBox, ROAD, SphG, TorG, WALK, cachedTex, canvasTex, emis, glow, grp, mat, mesh, rbox, scene, shadowsOn, textTex } from '../state.js';
import { addOutline, paintMat, toon } from '../render/toon.js';
import { buildPerson, personSlot } from '../chars/peopleglue.js';

var BUILDERS;

/* ================= ВАЗ-2104 ================= */
var PLATE = null;
export function buildCar(driver) {
  var g = new THREE.Group();
  var body = paintMat('#8e1616'), dark = mat('#4a0b0b', { metalness: 0.3, roughness: 0.5 });
  var glass = new THREE.MeshStandardMaterial({ color: '#1f2f3f', metalness: 0.7, roughness: 0.08, transparent: true, opacity: 0.6 }); glass.userData.cached = true; glass.userData.glass = true;
  var chrome = mat('#d6dae0', { metalness: 0.95, roughness: 0.15 }), tire = mat('#151515', { roughness: 0.9 }), black = mat('#1c1c1c', { roughness: 0.6 });
  rbox(1.74, 0.62, 4.16, 0.16, body, 0, 0.66, 0, g);
  rbox(1.76, 0.06, 4.18, 0.03, dark, 0, 0.95, 0, g);
  rbox(1.6, 0.66, 2.95, 0.14, body, 0, 1.28, 0.55, g);
  rbox(1.44, 0.5, 0.06, 0.03, glass, 0, 1.3, 2.03, g);
  var ws = rbox(1.44, 0.55, 0.06, 0.03, glass, 0, 1.28, -0.94, g); ws.rotation.x = -0.4;
  rbox(0.04, 0.44, 2.6, 0.02, glass, -0.8, 1.32, 0.55, g); rbox(0.04, 0.44, 2.6, 0.02, glass, 0.8, 1.32, 0.55, g);
  rbox(0.04, 0.48, 0.07, 0.02, body, -0.8, 1.32, 0.3, g); rbox(0.04, 0.48, 0.07, 0.02, body, 0.8, 1.32, 0.3, g);
  for (var b = -1; b <= 1; b += 2) rbox(0.06, 0.05, 2.4, 0.02, black, b * 0.6, 1.66, 0.6, g, 'rack');
  for (b = 0; b < 3; b++) rbox(1.3, 0.04, 0.06, 0.02, black, 0, 1.7, -0.2 + b * 0.8, g, 'rack');
  var pk = rbox(0.75, 0.45, 0.5, 0.12, mat('#ffc83d', { roughness: 0.5 }), 0, 1.95, 0.7, g, 'packet'); pk.rotation.y = 0.2;
  var red = emis('#ff2020', 1.8), amber = emis('#ff9a1a', 1.5), head = emis('#fff6d0', 1.8);
  rbox(0.44, 0.18, 0.06, 0.04, red, -0.56, 0.8, 2.07, g); rbox(0.44, 0.18, 0.06, 0.04, red, 0.56, 0.8, 2.07, g);
  rbox(0.13, 0.18, 0.06, 0.04, amber, -0.84, 0.8, 2.07, g); rbox(0.13, 0.18, 0.06, 0.04, amber, 0.84, 0.8, 2.07, g);
  var gl1 = glow('#ff3030', 1.2, g, 0.5); gl1.position.set(-0.6, 0.8, 2.2); var gl2 = glow('#ff3030', 1.2, g, 0.5); gl2.position.set(0.6, 0.8, 2.2);
  if (!PLATE) { PLATE = new THREE.MeshStandardMaterial({ map: textTex(['Г220ЕГ 78'], '#ffffff', '#111111', 256, 64, 38), roughness: 0.4 }); PLATE.userData.cached = true; }
  var pl = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.15), PLATE); pl.position.set(0, 0.55, 2.1); g.add(pl);
  rbox(1.86, 0.16, 0.2, 0.07, chrome, 0, 0.38, 2.12, g, 'bumpR'); rbox(1.86, 0.16, 0.2, 0.07, chrome, 0, 0.38, -2.12, g, 'bumpF');
  rbox(0.5, 0.16, 0.06, 0.05, head, -0.52, 0.72, -2.1, g); rbox(0.5, 0.16, 0.06, 0.05, head, 0.52, 0.72, -2.1, g);
  rbox(0.9, 0.18, 0.04, 0.03, black, 0, 0.72, -2.1, g);
  for (b = -1; b <= 1; b += 2) { var mir = rbox(0.18, 0.12, 0.08, 0.04, body, b * 0.95, 1.12, -0.6, g, 'mirror'); }
  var ex = mesh(CylG(0.055, 0.055, 0.25, 12), chrome, 0.5, 0.3, 2.12, g); ex.rotation.x = Math.PI / 2;
  for (var sx = -1; sx <= 1; sx += 2) for (var sz = -1; sz <= 1; sz += 2) {
    var w = grp(g, sx * 0.8, 0.36, sz * 1.3, 'wheel');
    var t = mesh(TorG(0.25, 0.11), tire, 0, 0, 0, w); t.rotation.y = Math.PI / 2;
    var hc = mesh(CylG(0.17, 0.17, 0.2, 18), chrome, 0, 0, 0, w); hc.rotation.z = Math.PI / 2;
    rbox(0.22, 0.05, 0.26, 0.02, black, 0, 0, 0, w);
    rbox(0.34, 0.1, 0.8, 0.05, dark, sx * 0.02, 0.36, 0, w).position.y = 0.32;
  }
  if (driver) {
    // 9.2: водитель - не голова-шар, а место под настоящую модель (сидит, видно только голову и плечи)
    var drv = personSlot('gegich', 'drive'); drv.position.set(-0.36, 0.22, 0.3); drv.rotation.y = Math.PI; g.add(drv);
    var wheelS = mesh(TorG(0.17, 0.025), black, -0.36, 1.2, -0.25, g); wheelS.rotation.x = 1.1;
  }
  return shadowsOn(g);
}

/* ================= БЕЛАЗ ================= */
var BELAZ_LBL = null;
function buildBelaz(ramp, colVar) {
  var g = new THREE.Group();
  var yel = colVar ? mat('#eef0f2', { roughness: 0.45, metalness: 0.1 }) : mat('#f4bd00', { roughness: 0.42, metalness: 0.15 });
  var yel2 = colVar ? mat('#b8bec6', { roughness: 0.5 }) : mat('#c99600', { roughness: 0.55 });
  var dark = mat('#23262d', { roughness: 0.6 }), tire = mat('#141414', { roughness: 0.95 }), hub = mat('#6c7380', { metalness: 0.7, roughness: 0.35 });
  var L = BL, top = BH, r = ramp ? RAMP : 0;
  var body = grp(g, 0, 0, -r);
  rbox(1.5, 0.6, L - 0.4, 0.15, dark, 0, 1.0, -L / 2, body);
  var bedLen = ramp ? L : L - 1.85, bedZ = ramp ? -L / 2 : -(1.85 + bedLen / 2);
  rbox(2.12, 1.72, bedLen, 0.18, yel, 0, top - 0.86, bedZ, body);
  for (var k = 0; k < 6; k++) { var rz = bedZ - bedLen / 2 + (k + 0.5) * bedLen / 6; rbox(2.22, 1.45, 0.16, 0.06, yel2, 0, top - 0.92, rz, body); }
  rbox(2.24, 0.16, bedLen + 0.12, 0.07, yel2, 0, top - 0.05, bedZ, body);
  if (!ramp) {
    rbox(2.12, 1.55, 1.8, 0.25, yel, 0, top - 0.78, -0.9, body);
    if (!BELAZ_LBL) { BELAZ_LBL = new THREE.MeshStandardMaterial({ map: textTex(['БЕЛАЗ'], '#1d2026', '#f4bd00', 256, 64, 40), roughness: 0.4 }); BELAZ_LBL.userData.cached = true; }
    var lbl = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.3), BELAZ_LBL); lbl.position.set(0, top - 0.2, 0.012); body.add(lbl);
    rbox(1.7, 0.6, 0.08, 0.06, new THREE.MeshStandardMaterial({ color: '#1c2a38', metalness: 0.8, roughness: 0.08 }), 0, top - 0.75, 0.02, body);
    for (var gi = 0; gi < 4; gi++) rbox(1.3, 0.07, 0.06, 0.03, dark, 0, top - 1.25 - gi * 0.11, 0.03, body);
    var hl = emis('#fff4c8', 2.4);
    rbox(0.3, 0.22, 0.07, 0.06, hl, -0.78, top - 1.28, 0.03, body); rbox(0.3, 0.22, 0.07, 0.06, hl, 0.78, top - 1.28, 0.03, body);
    var l0 = glow('#fff1c0', 2.4, body, 0.7, 'light'); l0.position.set(-0.78, top - 1.28, 0.25);
    var l1 = glow('#fff1c0', 2.4, body, 0.7, 'light'); l1.position.set(0.78, top - 1.28, 0.25);
    rbox(2.3, 0.2, 0.25, 0.08, dark, 0, 0.75, 0.05, body);
  } else {
    rbox(2.14, 1.72, 0.12, 0.05, yel2, 0, top - 0.86, 0.02, body);
    for (var st = 0; st < 5; st++) { var sp = rbox(0.2, 1.1, 0.04, 0.02, st % 2 ? dark : yel, -0.8 + st * 0.4, top - 0.86, 0.09, body); sp.rotation.z = 0.5; }
  }
  var wz = [-1.3, -(L - 1.45)];
  for (var w = 0; w < 2; w++) for (var sx = -1; sx <= 1; sx += 2) {
    var wg = grp(body, sx * 1.08, 0.95, wz[w], 'wheel');
    var t = mesh(TorG(0.62, 0.33), tire, 0, 0, 0, wg); t.rotation.y = Math.PI / 2;
    var h = mesh(CylG(0.45, 0.45, 0.5, 20), hub, 0, 0, 0, wg); h.rotation.z = Math.PI / 2;
    for (var lug = 0; lug < 6; lug++) { var la = lug / 6 * Math.PI * 2; mesh(SphG(0.06, 8, 6), dark, sx * 0.25, Math.cos(la) * 0.28, Math.sin(la) * 0.28, wg); }
  }
  mesh(CylG(0.11, 0.11, 1.1, 14), dark, 0.78, top + 0.45, -1.25, body);
  mesh(CylG(0.15, 0.11, 0.15, 14), dark, 0.78, top + 1.0, -1.25, body);
  if (ramp) {
    var rg = grp(g, 0, 0, 0);
    var ang = Math.atan2(top, r), hyp = Math.hypot(top, r);
    var plank = rbox(1.9, 0.14, hyp, 0.05, mat('#8a919c', { metalness: 0.65, roughness: 0.35 }), 0, top / 2, -r / 2, rg); plank.rotation.x = ang;
    var rung = mat('#ffd23f', { roughness: 0.35 });
    for (k = 1; k < 10; k++) { var f = k / 10, rb = mesh(CylG(0.045, 0.045, 1.8, 10), rung, 0, top * f + 0.1, -r * f, rg); rb.rotation.z = Math.PI / 2; }
    for (var sd = -1; sd <= 1; sd += 2) {
      var rail = mesh(CylG(0.04, 0.04, hyp, 10), mat('#2b2d42', { metalness: 0.5, roughness: 0.4 }), sd * 0.95, top / 2 + 0.6, -r / 2, rg); rail.rotation.x = Math.PI / 2 - ang;
      for (var pk = 0; pk < 3; pk++) { var pf = (pk + 0.5) / 3; mesh(CylG(0.035, 0.035, 0.6, 8), mat('#2b2d42', { metalness: 0.5 }), sd * 0.95, top * pf + 0.3, -r * pf, rg); }
      mesh(CylG(0.07, 0.07, top * 0.5, 10), dark, sd * 0.85, top * 0.25, -r * 0.55, rg);
    }
  }
  return shadowsOn(g);
}

/* ================= ПРЕПЯТСТВИЯ ================= */
function buildEnemy(kind) {
  var g = new THREE.Group();
  if (kind === 'babka') {
    var p = buildPerson({ model: 'woman3' });
    p.position.x = -0.25; p.name = 'bob'; g.add(p);
    var cart = grp(g, 0.4, 0, 0.3, 'cart');
    rbox(0.46, 0.52, 0.38, 0.08, mat('#3d348b', { roughness: 0.8 }), 0, 0.6, 0, cart);
    rbox(0.48, 0.05, 0.4, 0.02, mat('#c1121f'), 0, 0.85, 0, cart);
    mesh(CylG(0.02, 0.02, 0.6, 8), mat('#999', { metalness: 0.7 }), 0, 1.05, -0.2, cart);
    for (var s = -1; s <= 1; s += 2) { var wh = mesh(TorG(0.09, 0.03), mat('#111'), s * 0.22, 0.12, 0, cart, 'spinw'); wh.rotation.y = Math.PI / 2; }
  } else if (kind === 'samokat') {
    var sc2 = grp(g, 0, 0, 0, 'bob');
    rbox(0.24, 0.07, 0.95, 0.03, mat('#151515'), 0, 0.15, 0, sc2);
    mesh(CylG(0.03, 0.03, 1.05, 10), mat('#444', { metalness: 0.7 }), 0, 0.66, 0.44, sc2).rotation.x = -0.1;
    var hb = mesh(CylG(0.025, 0.025, 0.6, 8), mat('#333'), 0, 1.16, 0.48, sc2); hb.rotation.z = Math.PI / 2;
    for (var s2 = -1; s2 <= 1; s2 += 2) { var ww = mesh(TorG(0.09, 0.035), mat('#111'), 0, 0.12, s2 * 0.42, sc2, 'spinw'); ww.rotation.y = Math.PI / 2; }
    var rider = buildPerson({ model: 'man3' });
    rider.position.y = 0.18; rider.name = 'rider'; sc2.add(rider);
    rbox(0.14, 0.1, 0.06, 0.03, emis('#fff6b0', 2.2), 0, 0.92, 0.5, sc2);
    var lg = glow('#fff6b0', 1.8, sc2, 0.8, 'light'); lg.position.set(0, 0.92, 0.7);
  } else if (kind === 'courier') {
    var bike = grp(g, 0, 0, 0, 'bob');
    for (var s3 = -1; s3 <= 1; s3 += 2) { var w3 = mesh(TorG(0.33, 0.04), mat('#111'), 0, 0.37, s3 * 0.55, bike, 'spinw'); w3.rotation.y = Math.PI / 2; mesh(CylG(0.03, 0.03, 0.08, 8), mat('#aaa'), 0, 0.37, s3 * 0.55, bike).rotation.z = Math.PI / 2; }
    var fr = mesh(CylG(0.035, 0.035, 1.1, 8), mat('#2a9d8f', { metalness: 0.5 }), 0, 0.6, 0, bike); fr.rotation.x = Math.PI / 2;
    mesh(CylG(0.03, 0.03, 0.6, 8), mat('#2a9d8f', { metalness: 0.5 }), 0, 0.75, 0.45, bike);
    var c = buildPerson({ model: 'thug' });
    c.position.y = 0.2; c.name = 'rider'; bike.add(c);
    rbox(0.62, 0.62, 0.48, 0.1, mat('#2a9d8f', { roughness: 0.6 }), 0, 1.45, -0.35, bike);
    rbox(0.64, 0.08, 0.5, 0.03, mat('#ffd23f'), 0, 1.45, -0.35, bike);
    var arr = grp(g, 0, 2.6, 0, 'arrow');
    var cone = mesh(ConeG(0.25, 0.4), emis('#ffd23f', 1.8), 0.32, 0, 0, arr); cone.rotation.z = -Math.PI / 2;
    rbox(0.42, 0.15, 0.15, 0.06, emis('#ffd23f', 1.8), 0, 0, 0, arr);
  } else if (kind === 'kassa') {
    rbox(1.8, 1.0, 0.75, 0.12, mat('#adb5bd', { metalness: 0.35, roughness: 0.4 }), 0, 0.5, 0.25, g);
    rbox(1.7, 0.05, 0.5, 0.02, mat('#1d2026'), 0, 1.02, 0.3, g);
    rbox(0.42, 0.32, 0.32, 0.06, mat('#495057'), 0.5, 1.18, 0.25, g); rbox(0.26, 0.1, 0.02, 0.01, emis('#9be564', 1.8), 0.5, 1.26, 0.42, g);
    var cs = buildPerson({ model: 'woman2' });
    cs.position.z = -0.4; cs.name = 'bob'; g.add(cs);
    var sign = new THREE.Sprite(new THREE.SpriteMaterial({ map: textTex(['ПАКЕТ НУЖЕН?'], '#ffffff', '#1d2026', 512, 96, 46) })); sign.material.userData.cached = true;
    sign.scale.set(2.2, 0.42, 1); sign.position.y = 2.3; sign.name = 'sign'; g.add(sign);
  } else if (kind === 'icicle') {
    var im = new THREE.MeshStandardMaterial({ color: '#d4f1ff', roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.88, emissive: '#7fc8ff', emissiveIntensity: 0.3 }); im.userData.cached = true;
    var ice = grp(g, 0, 0, 0, 'ice');
    var c1 = mesh(ConeG(0.26, 1.3), im, 0, 0.65, 0, ice); c1.rotation.x = Math.PI;
    var c2 = mesh(ConeG(0.14, 0.8), im, 0.2, 0.85, 0.05, ice); c2.rotation.x = Math.PI;
    var c3 = mesh(ConeG(0.12, 0.6), im, -0.18, 0.95, -0.05, ice); c3.rotation.x = Math.PI;
    mesh(SphG(0.3, 16, 8, 0, Math.PI / 2), mat('#ffffff', { roughness: 0.9 }), 0, 1.28, 0, ice).scale.y = 0.4;
    var rm = new THREE.MeshBasicMaterial({ color: '#ff3040', transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false }); rm.userData.cached = true;
    var ring = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.72, 32), rm); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.04; ring.name = 'ring'; g.add(ring);
  } else if (kind === 'barrier') {
    var stripes = cachedTex('stripes', function () { return canvasTex(256, 64, function (c, W, H) { c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); c.fillStyle = '#e63946'; for (var i = -2; i < 10; i++) { c.beginPath(); c.moveTo(i * 32, H); c.lineTo(i * 32 + 16, H); c.lineTo(i * 32 + 48, 0); c.lineTo(i * 32 + 32, 0); c.fill(); } }); });
    var bm = mat('#ffffff', { map: stripes, roughness: 0.45 });
    rbox(1.9, 0.5, 0.12, 0.06, bm, 0, 0.82, 0, g);
    for (var s4 = -1; s4 <= 1; s4 += 2) {
      mesh(CylG(0.05, 0.05, 1.05, 10), mat('#2b2d42', { metalness: 0.5 }), s4 * 0.82, 0.52, 0, g);
      rbox(0.5, 0.12, 0.5, 0.05, mat('#e63946'), s4 * 0.82, 0.06, 0, g);
      mesh(SphG(0.09, 12, 8), emis('#ffb703', 2.4), s4 * 0.82, 1.15, 0, g, 'blink');
      var gl4 = glow('#ffb703', 1.2, g, 0.8, 'blinkg'); gl4.position.set(s4 * 0.82, 1.15, 0.05);
    }
  } else if (kind === 'trap') {
    rbox(1.3, 0.1, 1.0, 0.05, toon('#ffc83d'), 0, 0.06, 0, g);
    for (var tq = 0; tq < 5; tq++) { var bb = mesh(SphG(0.18 + tq * 0.02, 10, 8), toon('#ffd75e'), -0.4 + tq * 0.2, 0.12, (tq % 2 ? 0.2 : -0.2), g); bb.scale.y = 0.45; }
    var tl = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.26), new THREE.MeshBasicMaterial({ map: textTex(['ПАКЕТ'], null, '#1d2026', 256, 72, 52), transparent: true }));
    tl.rotation.x = -Math.PI / 2; tl.position.y = 0.12; g.add(tl);
    var tg = glow('#ffd23f', 2.0, g, 0.5); tg.position.y = 0.3;
  } else if (kind === 'post') {
    var pm2 = toon('#1f2d44');
    for (var ps = -1; ps <= 1; ps += 2) { mesh(CylG(0.12, 0.14, 1.3, 14), toon('#c9ced6'), ps * 0.85, 0.65, 0, g); mesh(SphG(0.1, 10, 8), emis('#3b8bff', 2.4), ps * 0.85, 1.38, 0, g, 'blink'); var pg2 = glow('#3b8bff', 1.3, g, 0.8, 'blinkg'); pg2.position.set(ps * 0.85, 1.38, 0.05); }
    rbox(1.8, 0.5, 0.12, 0.06, mat('#ffffff', { map: textTex(['ОХРАНА'], '#1f2d44', '#ffd23f', 256, 72, 46) }), 0, 0.95, 0, g);
    rbox(1.6, 0.08, 0.1, 0.03, toon('#e63946'), 0, 0.55, 0, g);
  } else if (kind === 'arch') {
    var sm = mat('#ffffff', { map: textTex(['РЕМОНТ', 'ПОДКАТ ↓'], '#ff8c1a', '#1d2026', 512, 200, 70), roughness: 0.45 });
    rbox(2.0, 0.75, 0.12, 0.06, sm, 0, 2.48, 0, g);
    for (var s5 = -1; s5 <= 1; s5 += 2) {
      mesh(CylG(0.06, 0.06, 3.2, 10), mat('#3a3e45', { metalness: 0.5 }), s5 * 0.98, 1.6, 0, g);
      rbox(0.45, 0.1, 0.45, 0.04, mat('#3a3e45'), s5 * 0.98, 0.05, 0, g);
      mesh(SphG(0.1, 12, 8), emis('#ff2a2a', 2.4), s5 * 0.98, 3.26, 0, g, 'blink');
      var gl5 = glow('#ff3030', 1.3, g, 0.8, 'blinkg'); gl5.position.set(s5 * 0.98, 3.26, 0.05);
      var cn = grp(g, s5 * 1.3, 0, 0.5);
      mesh(ConeG(0.2, 0.6), mat('#ff6a00', { roughness: 0.5 }), 0, 0.32, 0, cn); mesh(CylG(0.13, 0.15, 0.08, 16), mat('#ffffff'), 0, 0.36, 0, cn); rbox(0.42, 0.04, 0.42, 0.02, mat('#ff6a00'), 0, 0.02, 0, cn);
    }
  }
  return shadowsOn(g);
}

/* ================= БОЛЬШАЯ АРКА ================= */
function buildBigArch() {
  var g = new THREE.Group(), XW = WALK + 7, TOP = 12, R = ROAD + 0.4, OH = 4.6;
  var shape = new THREE.Shape(); shape.moveTo(-XW, 0); shape.lineTo(XW, 0); shape.lineTo(XW, TOP); shape.lineTo(-XW, TOP); shape.lineTo(-XW, 0);
  var hole = new THREE.Path(); hole.moveTo(-R, 0); hole.lineTo(-R, OH); hole.absarc(0, OH, R, Math.PI, 0, true); hole.lineTo(R, 0); hole.lineTo(-R, 0);
  shape.holes.push(hole);
  var geo = new THREE.ExtrudeGeometry(shape, { depth: 3.2, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.12, bevelSegments: 3, curveSegments: 36 }); geo.translate(0, 0, -3.2);
  var am = mat('#e3b964', { roughness: 0.8 }), wm = mat('#f4e8c8', { roughness: 0.7 });
  mesh(geo, am, 0, 0, 0, g);
  var cols = [R + 0.8, R + 2.3, R + 3.9];
  for (var c = 0; c < cols.length; c++) for (var s = -1; s <= 1; s += 2) { mesh(CylG(0.28, 0.32, OH + R + 0.6, 20), wm, s * cols[c], (OH + R + 0.6) / 2, 0.3, g); rbox(0.8, 0.3, 0.8, 0.08, wm, s * cols[c], OH + R + 0.75, 0.3, g); }
  rbox(XW * 2 + 0.6, 0.55, 3.9, 0.15, wm, 0, TOP + 0.08, -1.6, g);
  rbox(XW * 2, 0.32, 0.5, 0.12, wm, 0, OH + R + 1.05, 0.25, g);
  var arcLine = mesh(TorG(R + 0.15, 0.18, Math.PI), wm, 0, OH, 0.14, g);
  var gr = mat('#2f6f60', { metalness: 0.6, roughness: 0.35 });
  rbox(3.6, 0.5, 1.8, 0.12, gr, 0, TOP + 0.6, -1.6, g);
  for (var h = 0; h < 4; h++) {
    var hx = -1.2 + h * 0.8, horse = grp(g, hx, TOP + 0.85, -1.4);
    mesh(CapG(0.2, 0.55), gr, 0, 0.55, 0, horse).rotation.x = Math.PI / 2 - 0.3;
    mesh(CapG(0.1, 0.3), gr, 0, 0.95, -0.45, horse).rotation.x = -0.5;
    for (var l = 0; l < 2; l++) mesh(CapG(0.05, 0.35), gr, (l - 0.5) * 0.18, 0.2, -0.25, horse);
  }
  var nike = grp(g, 0, TOP + 1.2, -2.0);
  mesh(CapG(0.2, 0.8), gr, 0, 0.6, 0, nike); mesh(SphG(0.17), gr, 0, 1.2, 0, nike);
  var wing = mesh(RBox(1.4, 0.5, 0.06, 0.2), gr, 0, 0.9, 0.15, nike); wing.rotation.x = 0.2;
  return shadowsOn(g);
}

/* ================= ПАКЕТИКИ И СПОСОБНОСТИ ================= */
var COIN_MATS = {};
function coinMat(type) {
  if (COIN_MATS[type]) return COIN_MATS[type];
  var col = type === 'gold' ? '#7ed957' : (type === 'neest' ? '#ffffff' : '#ffc83d'), label = type === 'gold' ? 'x10' : (type === 'neest' ? 'НЕ ЕСТЬ' : 'ПАКЕТ');
  var tex = canvasTex(128, 160, function (c, W, H) {
    c.fillStyle = col; c.fillRect(0, 0, W, H);
    c.fillStyle = 'rgba(0,0,0,0.2)'; for (var z = 0; z < 8; z++) { c.beginPath(); c.moveTo(z * 16, 0); c.lineTo(z * 16 + 8, 14); c.lineTo(z * 16 + 16, 0); c.fill(); }
    c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(12, 26, 14, 120);
    c.fillStyle = type === 'neest' ? '#d62828' : '#1d2026'; c.font = '800 ' + (type === 'neest' ? 22 : 26) + 'px Unbounded, sans-serif'; c.textAlign = 'center'; c.fillText(label, W / 2, 96);
    if (type === 'neest') { c.strokeStyle = '#d62828'; c.lineWidth = 5; c.strokeRect(10, 62, W - 20, 48); }
  });
  var side = mat(col, { roughness: 0.4, metalness: 0.1, emissive: col, emissiveIntensity: 0.12 });
  var face = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4, metalness: 0.1, emissive: col, emissiveIntensity: 0.15 }); face.userData.cached = true;
  return COIN_MATS[type] = [side, side, side, side, face, face];
}
function buildCoin(type) {
  var g = new THREE.Group(), sp = grp(g, 0, 0, 0, 'spin');
  var m = mesh(RBox(0.48, 0.58, 0.15, 0.06, 2), coinMat(type), 0, 0, 0, sp); m.castShadow = false;
  var crimp = mesh(RBox(0.5, 0.06, 0.12, 0.02, 2), coinMat(type)[0], 0, 0.3, 0, sp); crimp.castShadow = false;
  if (type === 'gold') { sp.scale.setScalar(1.35); glow('#9be564', 1.8, g, 0.6); }
  return g;
}
export var PWDEF = {
  magnet:  { name: 'МАГНИТ', col: '#ff4d5a', dur: 10, w: 3 },
  card:    { name: 'БОНУСНАЯ КАРТА x2', col: '#ff4fd8', dur: 10, w: 2.5 },
  helmet:  { name: 'КАСКА', col: '#ff8c1a', dur: 0, w: 2.5 },
  drone:   { name: 'ДРОН ДОСТАВКИ', col: '#7bdff2', dur: 7, w: 2 },
  energy:  { name: 'ЭНЕРГЕТИК', col: '#7CFF4F', dur: 6, w: 1.6 },
  sneakers:{ name: 'КРОССОВКИ', col: '#3bd1ff', dur: 10, w: 2 },
  pyshka:  { name: 'ПЫШКА', col: '#ff8fa3', dur: 0, w: 2 }
};
function buildPickup(t) {
  var g = new THREE.Group(), inner = grp(g, 0, 0, 0, 'inner');
  var col = t === 'keys' ? '#7bdff2' : PWDEF[t].col;
  glow(col, 2.8, g, 0.7, 'halo');
  var ring = mesh(TorG(0.64, 0.035), emis(col, 2.2), 0, 0, 0, g, 'ring'); ring.castShadow = false;
  var ring2 = mesh(TorG(0.5, 0.02), emis(col, 2.2), 0, 0, 0, g, 'ring2'); ring2.castShadow = false;
  if (t === 'magnet') {
    var tor = mesh(TorG(0.24, 0.09, Math.PI), mat('#e63946', { roughness: 0.35, metalness: 0.2 }), 0, 0.05, 0, inner); tor.rotation.z = Math.PI;
    var chrome = mat('#e6e9ef', { metalness: 0.9, roughness: 0.15 });
    rbox(0.19, 0.2, 0.19, 0.05, chrome, -0.24, 0.12, 0, inner); rbox(0.19, 0.2, 0.19, 0.05, chrome, 0.24, 0.12, 0, inner);
  } else if (t === 'card') {
    var ct = cachedTex('card', function () { return canvasTex(256, 160, function (c, W, H) { var gr = c.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#ff4fd8'); gr.addColorStop(1, '#7b2ff7'); c.fillStyle = gr; c.fillRect(0, 0, W, H); c.fillStyle = '#ffd23f'; c.fillRect(20, 30, 50, 36); c.fillStyle = '#fff'; c.font = '800 54px Unbounded, sans-serif'; c.fillText('x2', 140, 110); c.font = '700 20px Inter, sans-serif'; c.fillText('БОНУСЫ', 20, 140); }); });
    var cm = mat('#ffffff', { map: ct, roughness: 0.25, metalness: 0.25 }), ce = mat('#7b2ff7', { roughness: 0.3 });
    mesh(RBox(0.8, 0.52, 0.035, 0.015, 2), [ce, ce, ce, ce, cm, cm], 0, 0, 0, inner);
  } else if (t === 'helmet') {
    var hm = mat('#ff8c1a', { roughness: 0.3 });
    mesh(SphG(0.36, 24, 12, 0, Math.PI / 2), hm, 0, -0.1, 0, inner); mesh(CylG(0.44, 0.44, 0.04, 28), hm, 0, -0.1, -0.04, inner); rbox(0.07, 0.05, 0.7, 0.02, hm, 0, 0.26, 0, inner);
  } else if (t === 'drone') {
    rbox(0.44, 0.15, 0.44, 0.06, mat('#ffd23f', { roughness: 0.35 }), 0, 0, 0, inner);
    for (var a = 0; a < 4; a++) { var an = a * Math.PI / 2 + Math.PI / 4; mesh(CylG(0.2, 0.2, 0.015, 20), mat('#cfd4dc'), Math.cos(an) * 0.4, 0.09, Math.sin(an) * 0.4, inner); }
    rbox(0.26, 0.26, 0.26, 0.04, mat('#c9a06b', { roughness: 0.9 }), 0, -0.32, 0, inner);
  } else if (t === 'energy') {
    var et = cachedTex('energy', function () { return canvasTex(256, 128, function (c, W, H) { c.fillStyle = '#111'; c.fillRect(0, 0, W, H); c.strokeStyle = '#7CFF4F'; c.lineWidth = 10; c.beginPath(); c.moveTo(20, 100); c.lineTo(80, 30); c.lineTo(120, 90); c.lineTo(180, 20); c.lineTo(240, 100); c.stroke(); c.fillStyle = '#7CFF4F'; c.font = '800 26px Unbounded, sans-serif'; c.textAlign = 'center'; c.fillText('ЭНЕРГИЯ', W / 2, 70); }); });
    var chm = mat('#c9ced6', { metalness: 0.9, roughness: 0.2 });
    mesh(CylG(0.18, 0.18, 0.52, 24), [mat('#ffffff', { map: et, metalness: 0.5, roughness: 0.3 }), chm, chm], 0, 0, 0, inner);
    mesh(TorG(0.15, 0.03), chm, 0, 0.27, 0, inner).rotation.x = Math.PI / 2;
  } else if (t === 'sneakers') {
    for (var s = -1; s <= 1; s += 2) { var sg = grp(inner, s * 0.17, 0, 0); rbox(0.24, 0.17, 0.5, 0.08, mat('#3bd1ff', { roughness: 0.4 }), 0, 0, 0, sg); rbox(0.26, 0.07, 0.52, 0.03, mat('#ffffff'), 0, -0.1, 0, sg); rbox(0.22, 0.18, 0.2, 0.08, mat('#3bd1ff'), 0, 0.14, 0.13, sg); }
  } else if (t === 'pyshka') {
    mesh(TorG(0.24, 0.12), mat('#d9a066', { roughness: 0.8 }), 0, 0, 0, inner);
    for (var p = 0; p < 16; p++) { var an2 = p / 16 * Math.PI * 2; mesh(SphG(0.028, 6, 4), mat('#ffffff'), Math.cos(an2) * 0.24, Math.sin(an2) * 0.24, -0.11, inner); }
  } else if (t === 'keys') {
    var mc = buildCar(false); mc.scale.setScalar(0.2); mc.rotation.y = Math.PI * 0.8; mc.position.y = -0.22; inner.add(mc);
    var key = grp(inner, 0.3, 0.25, 0);
    var gm = mat('#ffd23f', { metalness: 0.9, roughness: 0.2 });
    mesh(TorG(0.09, 0.03), gm, 0, 0, 0, key); rbox(0.05, 0.3, 0.03, 0.01, gm, 0, -0.22, 0, key); rbox(0.08, 0.03, 0.03, 0.01, gm, 0.04, -0.33, 0, key);
  }
  return shadowsOn(g);
}

/* ================= ПУЛ ОБЪЕКТОВ (без подгрузок во время игры) ================= */
var POOL = {};
export function indexRefs(m) { m.refs = {}; m.traverse(function (o) { if (o.name) (m.refs[o.name] = m.refs[o.name] || []).push(o); }); }
export function getMesh(key) {
  var p = POOL[key] || (POOL[key] = { tpl: null, free: [] });
  var m;
  if (p.free.length) { m = p.free.pop(); m.visible = true; }
  else { if (!p.tpl) p.tpl = BUILDERS[key](); m = p.tpl.clone(true); m.userData.key = key; indexRefs(m); scene.add(m); }
  m.rotation.set(0, 0, 0); m.scale.set(1, 1, 1);
  return m;
}
export function freeMesh(m) { if (!m) return; m.visible = false; POOL[m.userData.key].free.push(m); }
export function prewarm() {
  var made = [];
  for (var k in BUILDERS) { var n = k.indexOf('coin') === 0 ? 30 : (k.indexOf('belaz') === 0 ? 6 : (k === 'bigarch' ? 1 : 4)); for (var i = 0; i < n; i++) { var m = getMesh(k); m.position.set((i % 5 - 2) * 3, 0, -20 - i); made.push(m); } }
  return made;
}

/* ================= ГЕГИЧ (стиль Subway Surfers, только лучше) ================= */
/* 9.2: «пустые кости» для старого кода раннера, который крутил части самодельного Гегича (руки, веки, рот...):
   любое поле - невидимый Object3D (или список из двух), поэтому старая анимация раннера ничего не ломает и ничего не рисует */
function rigDummy() {
  var o = new THREE.Object3D();
  return new Proxy(o, { get: function (t, k) {
    if (k in t) return t[k];
    if (typeof k === 'symbol') return undefined;
    if (k === 'length') return 2;
    if (k === 'forEach') return function (f) { f(t._0 || (t._0 = rigDummy()), 0); f(t._1 || (t._1 = rigDummy()), 1); };
    var key = '_' + k; return t[key] || (t[key] = rigDummy());
  } });
}
export function buildGegich() {
  // 9.2: Гегич меню-раннера - настоящая модель (место под неё; в меню его подменяет MENU_HERO)
  var R = { root: new THREE.Group() };
  R.flip = grp(R.root, 0, 1.0, 0); R.model = grp(R.flip, 0, -1.0, 0);
  R.model.add(personSlot('gegich'));
  return new Proxy(R, { get: function (t, k) { if (k in t || typeof k === 'symbol') return t[k]; return t[k] = rigDummy(); } });
}
export function buildGuard() {
  var w = new THREE.Group(); w.add(personSlot('cop')); indexRefs(w); // 9.2: охранник - модель ДПС/ППС
  return w;
}

/* исполняемый код (по порядку исходного game.js; зовёт точка сборки) */
export function init() {
BUILDERS = {
  coin_coin: function () { return buildCoin('coin'); }, coin_gold: function () { return buildCoin('gold'); }, coin_neest: function () { return buildCoin('neest'); },
  belaz_00: function () { return buildBelaz(false, 0); }, belaz_01: function () { return buildBelaz(false, 1); }, belaz_10: function () { return buildBelaz(true, 0); }, belaz_11: function () { return buildBelaz(true, 1); },
  bigarch: buildBigArch
};
['babka', 'samokat', 'courier', 'kassa', 'icicle', 'barrier', 'arch', 'trap', 'post'].forEach(function (k) { BUILDERS[k] = function () { return addOutline(buildEnemy(k), 0.02); }; });
['magnet', 'card', 'helmet', 'drone', 'energy', 'sneakers', 'pyshka', 'keys'].forEach(function (k) { BUILDERS['pw_' + k] = function () { return addOutline(buildPickup(k), 0.018); }; });
['belaz_00', 'belaz_01', 'belaz_10', 'belaz_11', 'coin_coin', 'coin_gold', 'coin_neest'].forEach(function (k) { var b = BUILDERS[k]; BUILDERS[k] = function () { return addOutline(b(), k.indexOf('coin') === 0 ? 0.016 : 0.03); }; });
}
