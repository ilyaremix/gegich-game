// старый раннер: кварталы, частицы, сетки
// Этап 13: перенесено из game.js без изменений логики (tools/modules/split.mjs). Описание системы - docs/modules/.
import * as THREE from 'three';
import { CylG, GLOW, LANE, NSEG, NVAR, ROAD, SEG, SphG, TorG, WALK, canvasTex, clamp, emis, glow, hash, mat, mesh, rbox, rnd, scene, textTex } from '../state.js';
import { FACADES, FMAT, SIGNM, SIGNS, facadeGeo, makeFacadeMat } from '../world/facades.js';
import { toon } from '../render/toon.js';
import { buildSky } from '../render/sky.js';
import { menuTreeParts } from '../world/props.js';

export var CITY = { slots: [], variants: [] };
function buildVariant(vi) {
  var g = new THREE.Group(); g.visible = false; scene.add(g);
  for (var s = -1; s <= 1; s += 2) {
    var parts = hash(vi, s + 11) > 0.55 ? 2 : 1, plen = SEG / parts;
    for (var p = 0; p < parts; p++) {
      var seed = vi * 7 + p * 3 + (s + 1);
      var h = 6.2 + Math.floor(hash(seed, 1) * 5) * 1.5, fv = Math.floor(hash(seed, 2) * 8), zc = -(p + 0.5) * plen;
      var roof = mat('#4a4458', { roughness: 0.9 });
      var b = new THREE.Mesh(facadeGeo(6, h, plen - 0.2), [FMAT[fv], FMAT[fv], roof, roof, FMAT[fv], FMAT[fv]]);
      b.position.set(s * (WALK + 3), h / 2, zc); b.receiveShadow = true; g.add(b);
      var trim = mat('#f4e8c8', { roughness: 0.7 });
      rbox(0.5, 0.45, plen - 0.1, 0.12, trim, s * (WALK + 0.15), h - 0.3, zc, g).castShadow = false;
      rbox(0.35, 0.25, plen - 0.1, 0.08, trim, s * (WALK + 0.1), 2.3, zc, g).castShadow = false;
      rbox(6.4, 0.4, plen + 0.05, 0.12, mat('#3d3a4c', { roughness: 0.8 }), s * (WALK + 3), h + 0.2, zc, g).castShadow = false;
      if (hash(seed, 3) > 0.5) mesh(CylG(0.25, 0.25, 1.2, 12), mat('#7a5c50'), s * (WALK + 2.5), h + 0.9, zc + 0.6, g);
      if (hash(seed, 4) > 0.45) {
        for (var f = 1; f < Math.floor(h / 1.6) - 1; f += 2) {
          var by = 2.9 + f * 1.6;
          rbox(0.7, 0.12, 1.4, 0.04, trim, s * (WALK - 0.3), by, zc, g);
          for (var r = 0; r < 5; r++) mesh(CylG(0.025, 0.025, 0.55, 6), mat('#2b2d42', { metalness: 0.6 }), s * (WALK - 0.6), by + 0.3, zc - 0.6 + r * 0.3, g);
          rbox(0.06, 0.06, 1.4, 0.03, mat('#2b2d42', { metalness: 0.6 }), s * (WALK - 0.6), by + 0.58, zc, g);
        }
      }
      if (hash(seed, 5) > 0.35) {
        var si = Math.floor(hash(seed, 6) * SIGNS.length);
        var aw = rbox(1.0, 0.1, plen * 0.6, 0.05, mat(['#e63946', '#2a9d8f', '#3d5a80', '#f4a261'][Math.floor(hash(seed, 7) * 4)], { roughness: 0.8 }), s * (WALK - 0.45), 2.7, zc, g);
        aw.rotation.z = s * 0.4;
        rbox(0.08, 1.5, plen * 0.5, 0.03, mat('#2a2420', { emissive: '#ffb35c', emissiveIntensity: 0.55, roughness: 0.15, metalness: 0.4 }), s * (WALK - 0.02), 1.15, zc, g).castShadow = false;
        var sg = new THREE.Mesh(new THREE.PlaneGeometry(plen * 0.55, 0.5), SIGNM[si]); sg.position.set(s * (WALK - 0.06), 3.25, zc); sg.rotation.y = -s * Math.PI / 2; g.add(sg);
        var sgl = glow(SIGNS[si][1], 2.2, g, 0.35); sgl.position.set(s * (WALK - 0.5), 3.25, zc);
      } else {
        rbox(0.1, 2.0, 1.1, 0.05, mat('#5a3b2c', { roughness: 0.6 }), s * (WALK - 0.03), 1.0, zc, g);
        rbox(0.12, 0.3, 1.4, 0.05, trim, s * (WALK - 0.05), 2.15, zc, g);
      }
    }
    // фонарь
    var lx = s * (ROAD + 0.6), lz = -SEG / 2;
    var pm = mat('#1f2228', { metalness: 0.6, roughness: 0.4 });
    mesh(CylG(0.09, 0.13, 0.4, 14), pm, lx, 0.2, lz, g);
    mesh(CylG(0.05, 0.07, 4.2, 12), pm, lx, 2.3, lz, g);
    var arm = mesh(CylG(0.035, 0.035, 0.95, 8), pm, lx - s * 0.45, 4.42, lz, g); arm.rotation.z = Math.PI / 2;
    mesh(SphG(0.06, 10, 8), pm, lx, 4.42, lz, g);
    var lampHead = mesh(SphG(0.2, 16, 10, 0, Math.PI / 2), pm, lx - s * 0.9, 4.42, lz, g); lampHead.rotation.x = Math.PI;
    mesh(SphG(0.12, 12, 8), emis('#fff1c4', 3), lx - s * 0.9, 4.32, lz, g).castShadow = false;
    var gl = glow('#ffd27a', 1.4, g, 0.32); gl.position.set(lx - s * 0.9, 4.25, lz);
    // дерево или скамейка
    var dec = hash(vi, s + 20);
    if (dec > 0.62) {
      var tz = -SEG * 0.15, tx = s * (WALK - 1.0);
      mesh(CylG(0.45, 0.45, 0.35, 16), mat('#6c757d'), tx, 0.3, tz, g);
      // этап 9: молодое дерево в кадке - тот же генератор с ветками, что в городе (world/trees.js), уменьшенное
      menuTreeParts().forEach(function (pt) { var o = mesh(pt[0], pt[1], tx, 0.42, tz, g); o.scale.setScalar(0.52); o.rotation.y = hash(vi, s + 21) * 6.28; });
    } else if (dec > 0.4) {
      var bz = -SEG * 0.8, bx = s * (WALK - 0.8), wood = mat('#8b5a2b', { roughness: 0.8 });
      for (var sl = 0; sl < 3; sl++) rbox(0.12, 0.06, 1.5, 0.02, wood, bx + s * (sl * 0.14 - 0.14), 0.55, bz, g);
      rbox(0.06, 0.4, 1.5, 0.02, wood, bx + s * 0.22, 0.85, bz, g);
      rbox(0.4, 0.5, 0.06, 0.02, pm, bx, 0.28, bz - 0.65, g); rbox(0.4, 0.5, 0.06, 0.02, pm, bx, 0.28, bz + 0.65, g);
    }
  }
  return g;
}
export function buildCity() {
  for (var v = 0; v < 8; v++) FMAT.push(makeFacadeMat(FACADES[v], v + 1));
  for (var si = 0; si < SIGNS.length; si++) {
    var st = textTex([SIGNS[si][0]], 'rgba(10,10,20,0.85)', SIGNS[si][1], 512, 96, 54);
    var sm = new THREE.MeshBasicMaterial({ map: st, toneMapped: false }); sm.userData.cached = true; SIGNM.push(sm);
  }
  buildSky();
  var sky = canvasTex(2048, 512, function (c, W, H) {
    c.fillStyle = '#3a3157';
    for (var i = 0; i < 60; i++) { var bw = 40 + hash(i, 1) * 60, bh = 40 + hash(i, 2) * 120, bx = i * 36; c.fillRect(bx, H - bh, bw, bh); }
    var dx = 700; c.fillRect(dx - 90, H - 200, 180, 200); c.fillRect(dx - 55, H - 270, 110, 80); c.beginPath(); c.arc(dx, H - 270, 60, Math.PI, 0); c.fill(); c.fillRect(dx - 8, H - 380, 16, 60);
    var sx = 1300; c.fillRect(sx - 30, H - 190, 60, 190); c.beginPath(); c.moveTo(sx - 22, H - 190); c.lineTo(sx, H - 500); c.lineTo(sx + 22, H - 190); c.fill();
    c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(sx, H - 500, 6, 0, 7); c.fill();
  });
  var skyl = new THREE.Mesh(new THREE.PlaneGeometry(420, 105), new THREE.MeshBasicMaterial({ map: sky, transparent: true, fog: false, depthWrite: false })); skyl.renderOrder = -5;
  skyl.position.set(0, 26, -230); scene.add(skyl); CITY.skyline = skyl;
  var moonG = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: '#ffd98a', transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); moonG.scale.set(34, 34, 1); moonG.position.set(70, 72, -220); scene.add(moonG); CITY.moonG = moonG;
  var moon = new THREE.Mesh(new THREE.CircleGeometry(7, 40), new THREE.MeshBasicMaterial({ color: '#ffe2a0', fog: false })); moon.renderOrder = -6; moon.position.set(70, 72, -219); scene.add(moon); CITY.moon = moon;
  var cloudT = canvasTex(256, 128, function (c, W, H) { for (var i = 0; i < 14; i++) { var x = 30 + Math.random() * 196, y = 40 + Math.random() * 50, r = 20 + Math.random() * 30; var g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(255,255,255,0.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H); } });
  CITY.clouds = [];
  for (var cl = 0; cl < 7; cl++) { var cs = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudT, color: '#c9a3c4', transparent: true, opacity: 0.45, fog: false, depthWrite: false })); cs.scale.set(rnd(50, 90), rnd(18, 30), 1); cs.position.set(rnd(-150, 150), rnd(50, 90), -210); scene.add(cs); CITY.clouds.push(cs); }
  var roadTex = canvasTex(256, 512, function (c, W, H) {
    c.fillStyle = '#34373e'; c.fillRect(0, 0, W, H);
    for (var i = 0; i < 2200; i++) { c.fillStyle = 'rgba(255,255,255,' + (Math.random() * 0.05) + ')'; c.fillRect(Math.random() * W, Math.random() * H, 2, 2); }
    c.fillStyle = 'rgba(240,240,240,0.85)';
    var l1 = W * (ROAD - LANE / 2) / (2 * ROAD), l2 = W * (ROAD + LANE / 2) / (2 * ROAD);
    c.fillRect(l1 - 3, 0, 6, H * 0.45); c.fillRect(l2 - 3, 0, 6, H * 0.45);
    c.fillStyle = 'rgba(200,205,215,0.9)'; c.fillRect(0, 0, 6, H); c.fillRect(W - 6, 0, 6, H);
  });
  roadTex.wrapT = THREE.RepeatWrapping; roadTex.repeat.set(1, 30);
  var road = new THREE.Mesh(new THREE.PlaneGeometry(ROAD * 2, 240), new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.45, metalness: 0.2 }));
  road.rotation.x = -Math.PI / 2; road.position.z = -110; road.receiveShadow = true; scene.add(road); CITY.road = roadTex;
  var walkTex = canvasTex(256, 256, function (c, W, H) { c.fillStyle = '#8a8f98'; c.fillRect(0, 0, W, H); for (var i = 0; i < 16; i++) { c.fillStyle = 'rgba(0,0,0,' + (Math.random() * 0.06) + ')'; c.fillRect((i % 4) * 64, Math.floor(i / 4) * 64, 64, 64); } c.strokeStyle = 'rgba(0,0,0,0.22)'; c.lineWidth = 3; for (i = 0; i <= 4; i++) { c.beginPath(); c.moveTo(0, i * 64); c.lineTo(W, i * 64); c.stroke(); c.beginPath(); c.moveTo(i * 64, 0); c.lineTo(i * 64, H); c.stroke(); } });
  walkTex.wrapS = walkTex.wrapT = THREE.RepeatWrapping; walkTex.repeat.set(2, 60);
  for (var s = -1; s <= 1; s += 2) {
    var wk = new THREE.Mesh(new THREE.PlaneGeometry(WALK - ROAD + 4, 240), new THREE.MeshStandardMaterial({ map: walkTex, roughness: 0.8 }));
    wk.rotation.x = -Math.PI / 2; wk.position.set(s * (ROAD + (WALK - ROAD + 4) / 2), 0.14, -110); wk.receiveShadow = true; scene.add(wk);
    var curb = rbox(0.28, 0.28, 240, 0.08, mat('#c9ccd2', { roughness: 0.6 }), s * (ROAD + 0.12), 0.06, -110, scene); curb.castShadow = false;
  }
  CITY.walk = walkTex;
  for (var vi = 0; vi < NVAR; vi++) CITY.variants.push(buildVariant(vi));
  for (var i = 0; i < NSEG; i++) CITY.slots.push(-999);
  var N = 800, pos = new Float32Array(N * 6);
  for (var r = 0; r < N; r++) { var x = rnd(-30, 30), y = rnd(0, 30), z = rnd(-80, 8); pos.set([x, y, z, x - 0.05, y - 0.7, z + 0.1], r * 6); }
  var rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  CITY.rain = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: '#c8d7eb', transparent: true, opacity: 0.35 }));
  CITY.rain.frustumCulled = false; scene.add(CITY.rain);
}
var CITY_SHOWN = {};
export function updateCity(dist, dt) {
  var base = Math.floor(dist / SEG) - 2, want = {};
  for (var k = 0; k < NSEG; k++) {
    var i = base + k, v = ((i % NVAR) + NVAR) % NVAR;
    var g = CITY.variants[v]; g.visible = true; g.position.z = -(i * SEG - dist); want[v] = 1;
  }
  for (var vv in CITY_SHOWN) if (!want[vv]) CITY.variants[vv].visible = false;
  CITY_SHOWN = want;
  CITY.road.offset.y = dist / 8; CITY.walk.offset.y = dist / 4;
  for (var c = 0; c < CITY.clouds.length; c++) { var cl = CITY.clouds[c]; cl.position.x += (dt || 0) * 1.5; if (cl.position.x > 180) cl.position.x = -180; }
}

/* ================= ЧАСТИЦЫ ================= */
function makePoints(n, size, op, additive) {
  var geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  var pm = new THREE.PointsMaterial({ size: size, map: GLOW, vertexColors: true, transparent: true, opacity: op, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending });
  var p = new THREE.Points(geo, pm); p.frustumCulled = false; scene.add(p);
  return { pts: p, n: n, list: [] };
}
var FX = {};
export function initFx() { FX.spark = makePoints(800, 0.32, 1, true); FX.smoke = makePoints(300, 1.4, 0.35, false); FX.dust = makePoints(500, 0.22, 0.8, false); }
export function emit(sys, x, y, z, col, n, spd, life, up, grow) {
  var S = FX[sys], c = new THREE.Color(col);
  for (var i = 0; i < n; i++) {
    if (S.list.length >= S.n) S.list.shift();
    var a = rnd(0, 6.283), b = rnd(-1, 1);
    S.list.push({ x: x, y: y, z: z, vx: Math.cos(a) * spd * rnd(0.3, 1), vy: (up || 0) + Math.abs(b) * spd * 0.8, vz: Math.sin(a) * spd * rnd(0.3, 1), t: life * rnd(0.6, 1), max: life, c: c, g: grow ? 0 : 1 });
  }
}
export function updateFx(dt, sp) {
  for (var k in FX) {
    var S = FX[k], pos = S.pts.geometry.attributes.position.array, col = S.pts.geometry.attributes.color.array;
    S.list = S.list.filter(function (p) { return p.t > 0; });
    for (var i = 0; i < S.n; i++) {
      var p = S.list[i];
      if (p) {
        p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += (p.vz + sp) * dt; p.vy -= 12 * dt * p.g;
        if (k === 'smoke') { p.vy += 13 * dt; p.vx *= 0.98; }
        if (p.y < 0.02 && p.g) { p.y = 0.02; p.vy *= -0.3; }
        var f = clamp(p.t / p.max, 0, 1);
        pos[i * 3] = p.x; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = p.z;
        if (k === 'smoke') { col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = 0.55 * f; }
        else { col[i * 3] = p.c.r * f; col[i * 3 + 1] = p.c.g * f; col[i * 3 + 2] = p.c.b * f; }
      } else pos[i * 3 + 1] = -100;
    }
    S.pts.geometry.attributes.position.needsUpdate = true; S.pts.geometry.attributes.color.needsUpdate = true;
  }
}

export var NETPOOL = [];
export function buildNetMesh() {
  var g = new THREE.Group();
  var rim = mesh(TorG(0.75, 0.05), toon('#c9ced6'), 0, 0, 0, g);
  var nm = new THREE.MeshBasicMaterial({ color: '#e8e4ff', wireframe: true, transparent: true, opacity: 0.8 });
  var web = new THREE.Mesh(new THREE.CircleGeometry(0.72, 10, 0, Math.PI * 2), nm); g.add(web);
  for (var i = 0; i < 6; i++) { var a = i / 6 * Math.PI * 2; mesh(SphG(0.07, 8, 6), toon('#555'), Math.cos(a) * 0.75, Math.sin(a) * 0.75, 0, g); }
  glow('#c8b6ff', 2.2, g, 0.5);
  scene.add(g); return g;
}
