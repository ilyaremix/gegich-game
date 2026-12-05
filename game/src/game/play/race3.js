// смена в городе: модели, подготовка, ввод, двери, пешком, стрельба (старая)
// Этап 13: перенесено из game.js без изменений логики (tools/modules/split.mjs). Описание системы - docs/modules/.
import * as THREE from 'three';
import * as QL from '../../core/quality.js';
import { SW as SPB_SW } from '../../world/spb.js';
import { VEH, vehType, vehCol } from '../../vehicles/specs.js';
import { npcLook } from '../../chars/people.js';
import { playEvent } from '../../play/race.js';
import { cityOffense, cityWash } from '../../play/city.js';
import { WEAPONS } from '../../play/arsenal.js';
import { Snd } from '../audio/snd.js';
import { $, CylG, GLOW, RBox, SphG, clamp, glow, hap, mat, mesh, pick, rbox, rnd, textTex } from '../state.js';
import { netSend } from '../net/transport.js';
import { IS_TOUCH } from '../net/lobby.js';
import { RW, boxG, geoMerge, rwBox, rwInBuilding, rwQuery, rwSeg, rwSegHit } from '../world/rw.js';
import { rwBaseY, rwGroundH, rwInWater, rwNearV } from '../world/rwgraph.js';
import { carM, makeCarModel } from '../vehicles/carmodel.js';
import { carRepair } from '../vehicles/cardamage.js';
import { RACE } from '../core/race.js';
import { RA } from '../core/racectl.js';
import { RITEMS } from '../oldmodes/extras.js';
import { raceNpcHit, raceNpcSpawn } from '../world/peds.js';
import { raceCloud, raceNuke, raceZap } from '../oldmodes/ults.js';
import { bridgePrep } from '../world/rwbridges.js';
import { SHAWA, rwRoadNearPt, shawaGeo } from '../garage/glue.js';
import { sbxAudio, sbxKey } from '../sbx/core.js';
import { sbxHurt } from '../sbx/shoot.js';
import { sbxJump, sbxLand } from '../sbx/net.js';
import { sbxBoard, sbxPalCar, sbxUnboard } from '../net/share.js';
import { danceStop } from '../sbx/dance.js';
import { MILC, milEnter, milExit, milNearest } from '../sbx/mil.js';
import { hyp, hyp3 } from '../../core/fmath.js'; // 14: быстрый корень вместо Math.hypot

/* =====================================================================
   v4: пешком и вид от первого лица, оружие, угон машин, прохожие с фразами,
   ядерка, автомойки, грузовые дропы, дискотека, радар, джойстик, коробка передач
   ===================================================================== */
export var VSPEC = VEH; // этап 3: машины трафика и угона - src/vehicles/specs.js (тип по номеру: vehType, цвет: vehCol)
// коробка передач - gearAcc в src/vehicles/drive.js (этап 3.3)
export var NPC_LINES = ['Гегич, верни долг!', 'Опять эти гонки...', 'Это что, Жига летит?!', 'Пышки сегодня свежие!', 'Ты куда без поворотника?!', 'Шаверма лучше пышек!', 'Полиция, он туда поехал!', 'Вася опять что-то раздаёт', 'Я блогер, сними меня!', 'Тише едешь - дальше будешь', 'А ну стой, я свидетель!', 'Мне на работу, а тут погоня', 'Кто разбил фонарь?!', 'Это ваш Гегич? Он должен мне 300 рублей', 'Слышал, на заправке моют бесплатно', 'Говорят, в парке дискотека', 'Не дави газон!', 'Купите семечки!', 'У меня кот в машине остался', 'Сегодня точно что-то бахнет', 'Красивая жига, продашь?', 'Опять менты всех гоняют', 'Я в кино снимаюсь, не мешай'];
export var NPC_SCREAM = ['АААА!', 'МАМОЧКИ!', 'УБИВАЮТ!', 'Я ВСЁ СНЯЛ НА ТЕЛЕФОН!', 'ПОЛИЦИЯ!!!', 'ОСТОРОЖНО!', 'МОЯ НОГА!', 'ТЫ ЧЁ, СЛЕПОЙ?!'];
var NPC_DRIVER = ['ЭЙ! МОЯ ЛАДА!', 'ВЕРНИ ТАЧКУ!', 'Я ЕЁ В КРЕДИТ БРАЛ!', 'ЛАДНО, ЗАБИРАЙ...', 'ГДЕ МОЯ ШАВЕРМА?!'];
var NPC_N = 34;

/* ---------- модели ---------- */
function buildCivCar(n) { var M = makeCarModel(vehType(n), { paint: vehCol(n), police: false, packet: false }); M.civ = n; return M; }
function raceCivModel(R, n) {
  var L = R.civPool[n] = R.civPool[n] || []; for (var i = 0; i < L.length; i++) if (!L[i].used) { L[i].used = true; R.resetModel(L[i]); L[i].root.visible = true; return L[i]; }
  var M = buildCivCar(n); M.used = true; R.scene.add(M.root); L.push(M); return M;
}
export function raceFreeModel(M) { if (M && M.civ !== undefined) { M.used = false; M.root.visible = false; } }
export function buildRacer(role) {
  // 9.2: игрок пешком без загруженных моделей - не рисуется (людей из фигур больше нет); с моделями - racePersonTick
  var g = new THREE.Group(), legs = [new THREE.Group(), new THREE.Group()], arms = [new THREE.Group(), new THREE.Group()];
  legs.concat(arms).forEach(function (o) { g.add(o); });
  return { root: g, legs: legs, arms: arms, ph: 0 };
}

/* ---------- подготовка ---------- */
export function race3Prepare(R) {
  var sc = R.scene; R.civPool = {}; R.person = {};
  /* прохожие: 3 инстанс-меша на всех */
  var torsoG = geoMerge([{ geo: RBox(0.5, 0.68, 0.3, 0.06), y: 1.15 }, { geo: boxG(0.13, 0.58, 0.13), x: -0.33, y: 1.12 }, { geo: boxG(0.13, 0.58, 0.13), x: 0.33, y: 1.12 }]);
  var headG = geoMerge([{ geo: SphG(0.19, 10, 8), y: 1.68 }, { geo: boxG(0.36, 0.1, 0.36), y: 1.84 }]), legG = geoMerge([{ geo: boxG(0.17, 0.82, 0.19), y: -0.41 }]);
  R.npcT = new THREE.InstancedMesh(torsoG, mat('#ffffff'), NPC_N); R.npcH = new THREE.InstancedMesh(headG, mat('#ffffff'), NPC_N); R.npcL = new THREE.InstancedMesh(legG, mat('#ffffff'), NPC_N * 2);
  var shirts = ['#e63946', '#2a9d8f', '#e9c46a', '#577590', '#f4a261', '#9b5de5', '#f15bb5', '#00bbf9', '#ffffff', '#3d405b'], pants = ['#1d3557', '#2b2d35', '#6b4f33', '#3d405b', '#1d1f26'], heads = ['#f1c27d', '#e0ac69', '#c68642', '#8d5524'], C = new THREE.Color();
  for (var i = 0; i < NPC_N; i++) {
    R.npcT.setColorAt(i, C.set(shirts[i % shirts.length])); R.npcH.setColorAt(i, C.set(heads[i % heads.length]));
    R.npcL.setColorAt(i * 2, C.set(pants[i % pants.length])); R.npcL.setColorAt(i * 2 + 1, C.set(pants[i % pants.length]));
  }
  [R.npcT, R.npcH, R.npcL].forEach(function (m) { m.castShadow = true; m.frustumCulled = false; sc.add(m); });
  R.say = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthTest: false })); R.say.scale.set(5.2, 1.3, 1); R.say.visible = false; R.say.renderOrder = 10; sc.add(R.say);
  /* трассеры */
  R.trc = []; for (i = 0; i < 24; i++) { var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3)); var l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: '#ffe08a', transparent: true, opacity: 0 })); l.frustumCulled = false; l.visible = false; sc.add(l); R.trc.push({ l: l, t: 0 }); }
  R.muz = glow('#ffd27a', 2.2, sc, 0, null, true);
  /* ствол в руках для вида от первого лица */
  R.fpGun = new THREE.Group(); rbox(0.09, 0.12, 0.55, 0.03, mat('#2b2d35'), 0, 0, -0.25, R.fpGun); rbox(0.08, 0.2, 0.12, 0.02, mat('#3a3d48'), 0, -0.13, -0.02, R.fpGun); rbox(0.12, 0.12, 0.2, 0.03, mat('#f1c27d'), 0.02, -0.17, 0.08, R.fpGun);
  R.fpGun.position.set(0.28, -0.26, -0.55); R.cam.add(R.fpGun); sc.add(R.cam); R.fpGun.visible = false;
  /* автомойки */
  R.wash = (RW.washSpots || [[95, -205], [100, 205]]).map(function (p) {
    var g = new THREE.Group(); g.position.set(p[0], 0, p[1]); sc.add(g);
    for (var s = -1; s <= 1; s += 2) { rbox(0.5, 4.2, 9, 0.1, mat('#d8dde4'), s * 3.8, 2.1, 0, g); rwBox(p[0] + s * 3.8 - 0.3, p[1] - 4.5, p[0] + s * 3.8 + 0.3, p[1] + 4.5, 'wall', 4.2); }
    rbox(8.2, 0.4, 9.2, 0.1, mat('#1f8fd1'), 0, 4.4, 0, g);
    var sg = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.1), new THREE.MeshBasicMaterial({ map: textTex(['АВТОМОЙКА · РЕМОНТ'], '#1f8fd1', '#ffffff', 512, 96, 40), side: THREE.DoubleSide })); sg.position.set(0, 5.2, -4.6); g.add(sg);
    var br = []; for (s = -1; s <= 1; s += 2) { var b = mesh(CylG(0.7, 0.7, 3.4, 12), mat('#5cc8ff', { emissive: '#1a4a8a', emissiveIntensity: 0.6 }), s * 2.6, 1.8, 0, g); br.push(b); }
    return { x: p[0], z: p[1], g: g, br: br, cd: 0 };
  });
  bridgePrep(R); // этап 5.4: крылья разводных мостов
  // этап 5.4: шаверма-ларьки - одна склеенная модель на все (экземпляры), ремонт и еда для пешего Гегича
  R.shawa = []; var SP = RW.shawaSpots || [];
  if (SP.length) {
    var KG = shawaGeo(), KM = carM().body, KI = new THREE.InstancedMesh(KG, KM, SP.length), KS = new THREE.InstancedMesh(new THREE.PlaneGeometry(2.6, 0.62), new THREE.MeshBasicMaterial({ map: textTex(['ШАВЕРМА 24/7'], '#c4161c', '#ffe9b0', 512, 120, 50), toneMapped: false }), SP.length * 2);
    var KQ = new THREE.Object3D();
    SP.forEach(function (p, i) {
      var rp = rwRoadNearPt(p[0], p[1]) || [p[0], p[1] + 1], a = Math.atan2(rp[0] - p[0], rp[1] - p[1]), y = rwBaseY(p[0], p[1]); // окошком к дороге
      KQ.position.set(p[0], y, p[1]); KQ.rotation.set(0, a, 0); KQ.updateMatrix(); KI.setMatrixAt(i, KQ.matrix);
      for (var k = 0; k < 2; k++) { var sg = new THREE.Object3D(); sg.position.set(0, 2.72, k ? -1.03 : 1.03); sg.rotation.y = k ? Math.PI : 0; KQ.add(sg); KQ.updateMatrixWorld(true); KS.setMatrixAt(i * 2 + k, sg.matrixWorld); KQ.remove(sg); }
      var c = Math.cos(a), sn = Math.sin(a); rwSeg(p[0] - c * 1.3, p[1] + sn * 1.3, p[0] + c * 1.3, p[1] - sn * 1.3, 1.05, 'wall', 2.6);
      R.shawa.push({ x: p[0], z: p[1], y: y, a: a, cd: 0 });
    });
    KI.castShadow = !!QL.Q.p.shadows; KI.receiveShadow = true; sc.add(KI); sc.add(KS); R.shawaM = KI;
  }
  /* дискотека на площади */
  var dx = RW.discoSpot ? RW.discoSpot[0] : -95, dz = RW.discoSpot ? RW.discoSpot[1] : 0; R.disco = { x: dx, z: dz, w: 30, d: 18 };
  R.discoTiles = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.9, 1.9), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.75 }), 15 * 9);
  var M4 = new THREE.Matrix4(); for (i = 0; i < 15 * 9; i++) { M4.makeRotationX(-Math.PI / 2); M4.setPosition(dx - 14 + (i % 15) * 2, 0.16 + (RW.spb ? SPB_SW : 0), dz - 8 + Math.floor(i / 15) * 2); R.discoTiles.setMatrixAt(i, M4); R.discoTiles.setColorAt(i, C.setHSL(i * 0.13 % 1, 1, 0.55)); }
  sc.add(R.discoTiles);
  R.discoBall = mesh(SphG(1.4, 16, 12), new THREE.MeshPhongMaterial({ color: '#dfe6f0', emissive: '#4a4a6a', shininess: 200, flatShading: true }), dx, 10, dz, sc);
  R.discoBeams = []; for (i = 0; i < 4; i++) { var cb = new THREE.Mesh(new THREE.ConeGeometry(3.5, 10, 16, 1, true), new THREE.MeshBasicMaterial({ color: '#ff4fd8', transparent: true, opacity: 0.18, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); cb.position.set(dx, 5, dz); sc.add(cb); R.discoBeams.push(cb); }
  var ds = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.6), new THREE.MeshBasicMaterial({ map: textTex(['ДИСКОТЕКА «У ГЕГИЧА»'], '#9b5de5', '#ffffff', 512, 96, 40), side: THREE.DoubleSide })); ds.position.set(dx, 7.4, dz - 9.5); sc.add(ds);
  /* грузовой дроп */
  var dg = R.dropM = new THREE.Group(); rbox(1.6, 1.6, 1.6, 0.1, mat('#6b8e23'), 0, 0.8, 0, dg); rbox(1.7, 0.2, 1.7, 0.05, mat('#ffd23f'), 0, 1.2, 0, dg);
  var can = new THREE.Mesh(new THREE.SphereGeometry(4, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat('#ff5a5f', { side: THREE.DoubleSide })); can.position.y = 7; can.scale.y = 0.6; dg.add(can); dg.userData.can = can;
  for (i = 0; i < 4; i++) { var a = i / 4 * Math.PI * 2, st = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 6.2, 4), mat('#eeeeee')); st.position.set(Math.cos(a) * 1.9, 4.2, Math.sin(a) * 1.9); st.rotation.set(Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3); dg.add(st); }
  dg.visible = false; sc.add(dg);
  R.nukes = []; R.clouds = []; R.fakes = []; R.parked = [];
  R.parkedCars.forEach(function (P) { P.m0 = P.m; });
}

/* ---------- этап 2.5: Петербург - надписи «где я» и самолётики с Дома Зингера ---------- */
var PLANE_GEO = null;
function planeMesh() {
  if (!PLANE_GEO) {
    PLANE_GEO = new THREE.BufferGeometry(); // сложенная купюра: два крыла и киль, нос - вперёд (-z)
    PLANE_GEO.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.75, -0.55, 0.05, 0.45, 0, 0, 0.45, 0, 0, -0.75, 0, 0, 0.45, 0.55, 0.05, 0.45, 0, 0, -0.75, 0, -0.18, 0.45, 0, 0, 0.45], 3));
    PLANE_GEO.computeVertexNormals();
  }
  var g = new THREE.Group(), m = new THREE.Mesh(PLANE_GEO, new THREE.MeshBasicMaterial({ color: '#ffb47a', side: THREE.DoubleSide }));
  m.scale.setScalar(1.5); g.add(m);
  var gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: '#ffcf7a', transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending })); gl.scale.set(3.2, 3.2, 1); g.add(gl);
  return g;
}
function raceSpbStart(R) {
  R.place = { t: 0, seen: {} };
  if (R.planes) R.planes.forEach(function (P) { R.scene.remove(P.g); });
  R.planes = []; R.planeT = 10 + Math.random() * 10; R.planeN = 0;
}
export function raceSpbTick(R, dt) {
  var me = R.me, S = RW.spb; if (!me || !S || R.frozen) return;
  var P = R.place; P.t -= dt;
  if (P.t <= 0 && S.places) { P.t = 0.6; S.places.forEach(function (p) { if (!P.seen[p.n] && hyp(me.x - p.x, me.z - p.z) < p.r) { P.seen[p.n] = 1; R.toast('📍 ' + p.n, '#7bdff2'); } }); }
  var sg = S.singer; if (!sg) return;
  // из окна Дома Зингера время от времени вылетает бумажный самолётик-пятитысячная и садится на Невский
  if (hyp(me.x - sg.x, me.z - sg.z) < 260 && R.planeN < 3 && R.planes.length < 2 && (R.planeT -= dt) <= 0) {
    R.planeT = 24 + Math.random() * 16; R.planeN++;
    var vi = rwNearV(sg.x + rnd(-45, 45), sg.z + rnd(-45, 45), function (v) { return !rwInWater(v.x, v.z) && !v.round; }), v = RW.gv[vi];
    var g = planeMesh(); g.position.set(sg.x, sg.y, sg.z); R.scene.add(g);
    R.planes.push({ g: g, x0: sg.x, z0: sg.z, x1: v.x + rnd(-3, 3), z1: v.z + rnd(-3, 3), t: 0, T: 7 + Math.random() * 2, life: 30, ph: Math.random() * 6 });
    if (!P.seen.plane) { P.seen.plane = 1; R.toast('🛩 ИЗ ОКНА ДОМА ЗИНГЕРА ЛЕТЯТ ПЯТИТЫСЯЧНЫЕ - ЛОВИ!', '#ffd23f'); }
  }
  for (var i = R.planes.length - 1; i >= 0; i--) {
    var Q = R.planes[i], u = Math.min(1, Q.t / Q.T), e = u * u * (3 - 2 * u), rr = 7 * (1 - u), an = Q.ph + u * Math.PI * 5;
    Q.t += dt;
    var x = Q.x0 + (Q.x1 - Q.x0) * e + Math.cos(an) * rr, z = Q.z0 + (Q.z1 - Q.z0) * e + Math.sin(an) * rr, y = u < 1 ? 0.35 + (sg.y - 0.35) * Math.pow(1 - u, 1.25) : 0.35 + Math.sin(R.t * 3 + Q.ph) * 0.06;
    var dx = x - Q.g.position.x, dz = z - Q.g.position.z;
    if (u < 1 && (dx || dz)) { Q.g.rotation.set(0, Math.atan2(-dx, -dz), 0); Q.g.children[0].rotation.z = -0.6 * Math.sin(an); } else if (u >= 1) { Q.g.children[0].rotation.z = 0; Q.life -= dt; }
    Q.g.position.set(x, y, z);
    var reach = me.foot ? 1.6 : 3.2;
    if (y < 3.5 && hyp(me.x - x, me.z - z) < reach) {
      R.stat('plane', 1); Snd.coin(); hap('medium'); playEvent(R, 'plane');
      R.toast('💸 +5000 ₽ - САМОЛЁТИК ПОЙМАН!', '#ffd23f');
      R.fx.emit('spark', x, y + 0.5, z, '#ffd27a', 16, 4, 0.6, 2);
      R.scene.remove(Q.g); R.planes.splice(i, 1); continue;
    }
    if (Q.life <= 0) { R.scene.remove(Q.g); R.planes.splice(i, 1); }
  }
}

/* ---------- старт заезда ---------- */
export function race3Start(R) {
  if (RW.spb) raceSpbStart(R);
  R.list.forEach(function (c) { c.airX = c.airZ = undefined; c.M0 = c.M; c.vm = 'own'; c.foot = false; c.gear = 0; c.rpm = 0; c.spec = null; });
  (R.parked || []).forEach(function (P) { if (P.M.civ !== undefined) raceFreeModel(P.M); else P.M.root.visible = false; }); R.parked = [];
  for (var k in R.civPool) R.civPool[k].forEach(function (M) { raceFreeModel(M); });
  for (k in R.person) R.person[k].root.visible = false;
  R.parkedCars.forEach(function (P) { P.m.visible = true; P.box.h = 1.6; P.taken = false; });
  R.nukes.forEach(function (N) { R.scene.remove(N.g); }); R.nukes = []; if (R.nukeFx) R.nukeFx.reset(); R.clouds.forEach(function (c) { R.scene.remove(c.g); }); R.clouds = []; R.fakes = [];
  R.gun = { mag: 24, max: 24, rel: 0, cd: 0, res: 24 }; /* этап 5.5: магазин и запас; запас пополняют ящики «?» */ R.firing = false; R.mouseFire = false; R.footYaw = 0; R.footPitch = 0; R.trBuf = []; R.trT = 0; R.discoT = 0; R.discoPts = 0;
  R.drop = { k: -1, on: false, taken: {} }; R.dropM.visible = false; R.sayT = 0; R.wastedT = 0;
  R.npcs = []; for (var i = 0; i < (R.crowd ? R.npcCap : NPC_N); i++) R.npcs.push({ st: 'off', x: 0, y: 0, z: 0, yaw: 0, ph: Math.random() * 6, fall: 0, sayCd: 0, look: R.crowd ? npcLook(i) : null, clip: 'walk', at: Math.random() * 3, w2: 0 });
  for (var k2 in R.person) { var Pp = R.person[k2]; if (Pp.rider) { Pp.rider.mode = 'car'; Pp.foot = false; Pp.root.visible = false; } }
  document.body.classList.remove('onfoot', 'disco'); document.body.classList.add('racing'); $('rWasted').classList.remove('on'); R.flashN = 0; $('rNuke').style.opacity = 0;
  if (!$('rGear')) { var gb = document.createElement('b'); gb.id = 'rGear'; $('rSpeed').appendChild(gb); }
}

/* ---------- ввод ---------- */
export function race3Key(c) {
  var R = RACE;
  if (R.sbx && sbxKey(R, c)) return true; // этап 8
  if (c === 'KeyG') { raceDoor(R); return true; }
  if (c === 'KeyV' || c === 'KeyC') { R.camMode = (R.camMode + 1) % 3; R.camPos = null; return true; }
  if (c === 'KeyX') { R.ability(R.me, 2); return true; }
  return false;
}
function raceLook(dx, dy) {
  var R = RACE;
  if (R.me && R.me.foot) { var sk = R.me.mv ? R.milSens || 1 : 1; R.footYaw -= dx * 0.0032 * sk; R.footPitch = clamp(R.footPitch - dy * 0.0026 * sk, -0.9, 0.8); } // 15: в прицеле техники - медленнее (по углу обзора)
  else if (R.camMode === 2) { R.camYaw -= dx * 0.003; R.fpPitch = clamp((R.fpPitch || 0) - dy * 0.0024, -0.6, 0.5); R.camIdle = 0; }
  else { R.camYaw -= dx * 0.005; R.camIdle = 0; }
}

/* ---------- выйти / сесть / угнать ---------- */
export function raceDoor(R) {
  if (R.me && R.me.dance) danceStop(R); // 10.1
  var me = R.me; if (!R.active || R.frozen || R.ended || me.wreck > 0 || me.sunk) return;
  if (me.pass) { sbxUnboard(R); return; } // 9.9: пассажир выходит
  if (me.mv) { milExit(R); return; } // 10.3
  if (me.foot && R.sbx) { var mlv = milNearest(R); if (mlv) { milEnter(R, mlv); return; } } // 10.3: танк, вертолёт, самолёт
  if (me.foot && R.sbx && R.coop) { var pal = sbxPalCar(R, 5.5); if (pal) { sbxBoard(R, pal); return; } } // 9.9: к другу в машину - пассажиром
  if (!me.foot) {
    if (hyp(me.vx, me.vz) > 6) { R.toast('СНАЧАЛА ОСТАНОВИСЬ', '#aab0bc'); return; }
    if (me.fly > 0 || me.air) return;
    R.parked.push({ M: me.M, spec: me.spec, key: me.vm, hp: me.hp, x: me.x, z: me.z, a: me.a, own: me.vm === 'own' });
    me.pv = [Math.round(me.x * 10) / 10, Math.round(me.z * 10) / 10, Math.round(me.a * 100) / 100];
    var rx = Math.cos(me.a), rz = -Math.sin(me.a), ex = me.x - rx * 2.1, ez = me.z - rz * 2.1;
    if (rwInWater(ex, ez) || rwInBuilding(ex, ez, 0.5)) { ex = me.x + rx * 2.1; ez = me.z + rz * 2.1; }
    me.foot = true; me.M = null; me.x = ex; me.z = ez; me.vx = me.vz = 0; me.vF = 0; me.hpCar = me.hp; me.hp = me.hpFoot || 100; me.down = 0;
    R.footYaw = me.a; R.footPitch = 0; R.camPos = null; document.body.classList.add('onfoot'); RA.click(); if (R.crowd) me.door = 0.75;
    R.toast(IS_TOUCH ? 'вышел: садись или угоняй тачку рядом' : 'вышел: G - сесть или угнать тачку', '#d6d9e0'); return;
  }
  var best = null, bd = 5.2;
  R.parked.forEach(function (P) { var d = hyp(P.x - me.x, P.z - me.z); if (d < bd) { bd = d; best = { k: 'park', P: P }; } });
  R.traffic.forEach(function (T, i) { if (T.stolen || T.wreck > 0) return; var d = hyp(T.x - me.x, T.z - me.z); if (d < bd) { bd = d; best = { k: 'traf', T: T, i: i }; } });
  R.parkedCars.forEach(function (P, i) { if (P.taken) return; var d = hyp(P.x - me.x, P.z - me.z); if (d < bd) { bd = d; best = { k: 'pc', P: P, i: i }; } });
  if (!best) { R.toast('РЯДОМ НЕТ МАШИНЫ', '#aab0bc'); return; }
  me.hpFoot = me.hp;
  if (best.k === 'park') { var P = best.P; R.parked.splice(R.parked.indexOf(P), 1); me.M = P.M; me.spec = P.spec; me.vm = P.key; me.hp = P.hp; me.x = P.x; me.z = P.z; me.a = P.a; }
  else if (best.k === 'traf') {
    var T = best.T; T.stolen = true; T.mine = true; T.m.visible = false; me.M = raceCivModel(R, T.n); me.spec = VSPEC[vehType(T.n)]; me.vm = 'c' + T.n; me.hp = 100; me.x = T.x; me.z = T.z; me.a = T.m.rotation.y;
    if (!R.solo) netSend({ t: 'rsteal', ti: best.i }); R.stat('steal', 1); if (R.city) cityOffense(R, 'steal');
    raceNpcSpawn(R, T.x + Math.cos(me.a) * 2.4, T.z - Math.sin(me.a) * 2.4, 'flee', pick(NPC_DRIVER));
    R.toast('УГНАЛ: ' + me.spec.n + '!', '#ffd23f');
  } else {
    var Q = best.P; Q.taken = true; Q.m.visible = false; Q.box.h = 0.01; me.M = raceCivModel(R, Q.n); me.spec = VSPEC[vehType(Q.n)]; me.vm = 'c' + Q.n; me.hp = 100; me.x = Q.x; me.z = Q.z; me.a = Q.a;
    if (!R.solo) netSend({ t: 'rsteal', pi: best.i }); R.stat('steal', 1); R.toast('УГНАЛ С ПАРКОВКИ: ' + me.spec.n + '!', '#ffd23f');
  }
  me.foot = false; me.pv = null; me.vx = me.vz = 0; me.vF = 0; me.y = rwGroundH(me.x, me.z, 0); me.gear = 0; me.air = false; me.w = 0; me.roll = me.pitch = me.rollV = me.pitchV = 0;
  R.camA = me.a; R.camPos = null; document.body.classList.remove('onfoot'); if (document.pointerLockElement && R.camMode !== 2) try { document.exitPointerLock(); } catch (e) {}
  if (R.crowd) me.door = 0.55;
  RA.click(); Snd.honk();
}
export function race3RemoteModel(R, o, vm) {
  if (o.M && o.M !== o.M0) raceFreeModel(o.M);
  o.vm = vm;
  if (vm === 'own') o.M = o.M0; else { var n = +vm.slice(1); o.M = raceCivModel(R, n); o.spec = VSPEC[vehType(n)]; }
}

/* ---------- пешком ---------- */
var FOOT_Q = []; // 14: список для rwQuery в шаге пешком (результат читается сразу)
var WATER_Y = -1.3, SWIM_Y = -2.75; // 15.7: вода (поверхность) и высота пловца (ноги; голова над водой)
export function raceFootStep(R, p, inp, dt) {
  var s0 = hyp(p.vx || 0, p.vz || 0);
  var yaw = p.local ? R.footYaw : p.a, fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
  var mx = inp.mx || 0, mz = inp.mz || 0, l = hyp(mx, mz); if (l > 1) { mx /= l; mz /= l; }
  if (p.local && p.dance && (l > 0.2 || inp.jump)) danceStop(R); // 10.1: пошёл - танец кончился
  if (p.down > 0) { p.down -= dt; mx = mz = 0; }
  if (p.door > 0) mx = mz = 0;
  var sp = 7;
  if (R.sbx && p.local) { var aimS = R.aimHeld || (R.firing && R.ars && R.ars.w.kind !== 'melee'), spr = !!inp.nitro || (IS_TOUCH && l > 0.97 && !aimS); sp = aimS ? 3.1 : spr ? 7.3 : 4.6; if (R.ars && R.ars.mel) sp *= R.ars.mel.heavy ? 0.15 : 0.45; p.sprint = spr && !aimS; if (inp.jump && !(p.swim > 0.3)) sbxJump(R, p); } // этап 8: шаг, бег, рывок, прыжок
  if (p.swim > 0.3) sp *= p.sprint ? 0.55 : 0.5; // 15.7: в воде медленнее (кроль ~2,3 м/с, рывком ~4 м/с)
  var tvx = (fx * mz + rx * mx) * sp, tvz = (fz * mz + rz * mx) * sp, k = Math.min(1, dt * (p.swim > 0.3 ? 3 : 10));
  p.vx += (tvx - p.vx) * k; p.vz += (tvz - p.vz) * k;
  var nx = p.x + p.vx * dt, nz = p.z + p.vz * dt, r = 0.45;
  var wet = rwInWater(nx, nz); /* 15.7: в воду можно - плывём (раньше вода не пускала) */
  var L = rwQuery(nx, nz, r + 1, FOOT_Q); /* 14: общий список, без мусора */
  for (var i = 0; i < L.length; i++) {
    var c = L[i]; if (p.y > (c.h || 99) - 0.4 || p.y + 1.7 < (c.y0 || 0) || c.plat && p.y >= c.h - 0.8) continue;
    if (c.box) { var qx = clamp(nx, c.x0, c.x1), qz = clamp(nz, c.z0, c.z1), dx = nx - qx, dz = nz - qz, d = hyp(dx, dz); if (d < r) { if (d < 1e-4) { nx = p.x; nz = p.z; } else { nx = qx + dx / d * r; nz = qz + dz / d * r; } } }
    else if (c.seg) { var sh = rwSegHit(c, nx, nz, r); if (sh) { nx += sh.nx * sh.pen; nz += sh.nz * sh.pen; } }
    else { var ex = nx - c.x, ez = nz - c.z, e = hyp(ex, ez); if (e < c.r + r) { if (e < 1e-4) { ex = 1; e = 1; } nx = c.x + ex / e * (c.r + r); nz = c.z + ez / e * (c.r + r); } }
  }
  for (var mq = 0; mq < MILC.length; mq++) { var MQ = MILC[mq]; if (p.y > MQ.h - 0.3 || p.y + 1.7 < MQ.y0) continue; var mqx = nx - MQ.x, mqz = nz - MQ.z, mqd = hyp(mqx, mqz); if (mqd < MQ.r + r) { if (mqd < 1e-4) { mqx = 1; mqd = 1; } nx = MQ.x + mqx / mqd * (MQ.r + r); nz = MQ.z + mqz / mqd * (MQ.r + r); } } // 12: сквозь технику не пройти
  var h = wet ? SWIM_Y : rwGroundH(nx, nz, p.y);
  if (h - p.y > 0.7) { if (p.swim > 0.3 && !wet && h - p.y < 3.4) { p.y = h; p.vy = 0; p.climbT = 0.45; p.swim = 0; } else { nx = p.x; nz = p.z; wet = rwInWater(nx, nz); h = wet ? SWIM_Y : rwGroundH(nx, nz, p.y); } } // 15.7: из воды - на набережную
  p.x = nx; p.z = nz;
  if (h < p.y - 0.05 || (p.jmp && p.vy > 0)) { p.vy = (p.vy || 0) - 22 * dt; var ny = p.y + p.vy * dt; if (ny <= h) { var lv = p.vy; p.y = h; p.vy = 0; if (p.jmp && R.sbx) sbxLand(R, p, lv); } else p.y = ny; } else { if (p.jmp && R.sbx) sbxLand(R, p, p.vy || 0); p.y = h; p.vy = 0; }
  // 15.7: плавание - флаг p.swim (0..1, у друзей - по высоте), всплеск при входе в воду, брызги от гребков
  if (wet && p.y < WATER_Y + 0.4) {
    if (!(p.swim > 0) && R.fx) { R.fx.emit('splash', p.x, WATER_Y + 0.1, p.z, '#cfe8ff', 26, 6, 1.1, 2.5); if (RA.splash) RA.splash(); if (p.local) hap('medium'); }
    p.swim = Math.min(1, (p.swim || 0) + dt * 4); p.jmp = false;
    if (R.fx && s0 > 0.6) { p.strokeT = (p.strokeT || 0) - dt; if (p.strokeT <= 0) { p.strokeT = 0.22; var sd0 = (p.strokeS = -(p.strokeS || 1)); R.fx.gpu.one('spray', p.x - Math.sin(p.a) * 0.9 + Math.cos(p.a) * sd0 * 0.35, WATER_Y + 0.05, p.z - Math.cos(p.a) * 0.9 - Math.sin(p.a) * sd0 * 0.35, p.vx * 0.3, 2.2, p.vz * 0.3, 0.5, '#e6f0f5', 0.7, 0.75); } }
  } else if (!wet) p.swim = 0;
  var s = hyp(p.vx, p.vz); p.vF = s; p.walk = (p.walk || 0) + s * dt * 1.7; if (p.climbT > 0) p.climbT -= dt;
  if (p.local && R.sbx) { var comb = R.aimHeld || R.sbCombatT > 0; if (R.camMode === 2) p.a = yaw; else if (comb) { var lo = 0; if (s > 0.6) { var rel = Math.atan2(-p.vx, -p.vz) - yaw; while (rel > Math.PI) rel -= Math.PI * 2; while (rel < -Math.PI) rel += Math.PI * 2; lo = Math.abs(rel) > 1.75 ? rel - Math.PI * Math.sign(rel) : rel; lo = clamp(lo, -1.0, 1.0); } /* 15.8: ноги к ходу, корпус к прицелу (поворот торса) */ var dA = yaw + lo - p.a; while (dA > Math.PI) dA -= Math.PI * 2; while (dA < -Math.PI) dA += Math.PI * 2; p.a += dA * Math.min(1, dt * 11); } else if (s > 0.5) { var wa2 = Math.atan2(-p.vx, -p.vz), da2 = wa2 - p.a; while (da2 > Math.PI) da2 -= Math.PI * 2; while (da2 < -Math.PI) da2 += Math.PI * 2; p.a += da2 * Math.min(1, dt * 10); } }
  else if (p.local) { if (R.firing || R.camMode === 2) p.a = yaw; else if (s > 0.5) { var wa = Math.atan2(-p.vx, -p.vz), da = wa - p.a; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2; p.a += da * Math.min(1, dt * 12); } }
}
export function raceFootHurt(R, p, amt, why) {
  if (R.sbx) { sbxHurt(R, p, amt, why); return; } // этап 8: броня, больница
  if (!p.local || p.wasted) return;
  p.hp -= amt; p.lastDmg = R.t; $('rDmg').classList.add('on'); setTimeout(function () { $('rDmg').classList.remove('on'); }, 180);
  if (p.hp <= 0) {
    p.wasted = true; p.hp = 0; $('rWasted').classList.add('on'); Snd.die(); R.toast(why === 'car' ? 'ТЕБЯ СБИЛИ!' : 'ТЕБЯ ПОДСТРЕЛИЛИ!', '#D9261C', 'b');
    setTimeout(function () {
      $('rWasted').classList.remove('on'); p.wasted = false; if (!R.active || !p.foot) return;
      var own = R.parked.filter(function (P) { return P.own; })[0];
      if (own) { R.parked.splice(R.parked.indexOf(own), 1); p.M = own.M; p.spec = own.spec; p.vm = 'own'; p.x = own.x; p.z = own.z; p.a = own.a; }
      else { p.M = p.M0; p.spec = null; p.vm = 'own'; p.M.root.visible = true; R.respawn(p); }
      p.foot = false; p.hp = 70; p.hpFoot = 100; p.pv = null; p.vx = p.vz = 0; p.y = rwGroundH(p.x, p.z, 0); p.gear = 0; R.camPos = null; document.body.classList.remove('onfoot');
    }, 2200);
  }
}

/* ---------- стрельба ---------- */
export function raceFire(R, dt) {
  var G = R.gun, me = R.me;
  if (G.cd > 0) G.cd -= dt;
  if (G.rel > 0) { G.rel -= dt; if (G.rel <= 0) { var take = Math.min(G.max, G.res || 0); G.mag = take; G.res -= take; RA.click(); } }
  R.firing = !!(R.keys.fire || R.tc.fire || R.mouseFire);
  if (!R.firing || G.cd > 0 || G.rel > 0 || R.frozen || R.ended || me.wreck > 0 || me.sunk || me.wasted || (me.foot && me.down > 0)) return;
  if (G.mag <= 0) { if (!(R.cd.noAmmo > 0)) { R.cd.noAmmo = 3; R.toast('ПАТРОНЫ КОНЧИЛИСЬ - ищи ящики «?»', '#aab0bc'); RA.click(); } return; }
  G.cd = 0.11; G.mag--; if (G.mag <= 0) { if ((G.res || 0) > 0) { G.rel = 1.7; R.toast('ПЕРЕЗАРЯДКА...', '#aab0bc'); } else R.toast('ПОСЛЕДНИЙ МАГАЗИН КОНЧИЛСЯ', '#aab0bc'); }
  if (R.city) cityOffense(R, 'shoot');
  var cam = R.cam, dir = new THREE.Vector3(); cam.getWorldDirection(dir);
  var ox = me.x, oy = me.y + (me.foot ? 1.45 : 1.35), oz = me.z, Pm = R.person[me.id];
  var gunHero = me.foot && R.camMode !== 2 && Pm && Pm.hero;
  if (gunHero) { var mw = Pm.hero.muzzle.getWorldPosition(new THREE.Vector3()); ox = mw.x; oy = mw.y; oz = mw.z; Pm.hero.shot(); } R.gunT = 0.9;
  if (!me.foot && R.camMode !== 2) dir.set(-Math.sin(me.a), 0.02, -Math.cos(me.a));
  if (!me.foot) { ox += -Math.sin(me.a) * 1.2; oz += -Math.cos(me.a) * 1.2; }
  var T = [];
  R.list.forEach(function (c) { if (c === me || c.role === me.role || c.wreck > 0 || c.sunk) return; T.push({ x: c.x, y: c.y + (c.foot ? 1.1 : 0.9), z: c.z, r: c.foot ? 0.6 : 1.8, k: 'car', o: c }); });
  R.traffic.forEach(function (Tc) { if (!Tc.stolen && Tc.wreck <= 0) T.push({ x: Tc.x, y: 0.9, z: Tc.z, r: 1.8, k: 'traf', o: Tc }); });
  R.npcs.forEach(function (n) { if (n.st === 'walk' || n.st === 'flee' || n.st === 'stand') T.push({ x: n.x, y: n.y + 1.1, z: n.z, r: 0.6, k: 'npc', o: n }); });
  R.sh.forEach(function (s) { if (s.st !== 'down') T.push({ x: s.M.root.position.x, y: s.y + 1.2, z: s.M.root.position.z, r: 0.7, k: 'band', o: s }); });
  var cone = IS_TOUCH ? 0.955 : 0.988, best = null, bdot = cone;
  T.forEach(function (t) { var vx = t.x - ox, vy = t.y - oy, vz = t.z - oz, d = hyp3(vx, vy, vz); if (d > 140 || d < 0.5) return; var dt2 = (vx * dir.x + vy * dir.y + vz * dir.z) / d; if (dt2 > bdot && (t.k === 'car' || t.k === 'band' || d < 70)) { bdot = dt2; best = t; } });
  if (best) { dir.set(best.x - ox, best.y - oy, best.z - oz).normalize(); }
  var range = 150, wall = range; for (var s = 2; s < range; s += 2.5) { var px = ox + dir.x * s, py = oy + dir.y * s, pz = oz + dir.z * s; if (py < rwGroundH(px, pz, py) - 0.1 || rwInBuilding(px, pz, py)) { wall = s; break; } }
  var hit = null, ht = wall;
  T.forEach(function (t) { var vx = t.x - ox, vy = t.y - oy, vz = t.z - oz, tp = vx * dir.x + vy * dir.y + vz * dir.z; if (tp < 0 || tp > ht) return; var px2 = vx - dir.x * tp, py2 = vy - dir.y * tp, pz2 = vz - dir.z * tp; if (px2 * px2 + py2 * py2 + pz2 * pz2 < t.r * t.r) { ht = tp; hit = t; } });
  var ex = ox + dir.x * ht, ey = oy + dir.y * ht, ez = oz + dir.z * ht;
  for (var i = 0; i < R.props.length && !hit; i++) { var P = R.props[i]; if (P.st) continue; var D = R.propK[P.k].D, vx = P.x - ox, vz = P.z - oz, tp = vx * dir.x + vz * dir.z; if (tp < 0 || tp > ht || tp > 80) continue; var qx = vx - dir.x * tp, qz = vz - dir.z * tp, qy = oy + dir.y * tp; if (qx * qx + qz * qz < (D.r + 0.2) * (D.r + 0.2) && qy < (D.top ? 4.5 : 1.3)) { R.knock(P, D, { x: P.x - dir.x * 2, z: P.z - dir.z * 2, vx: dir.x * 18, vz: dir.z * 18 }, 18, false); ex = P.x; ez = P.z; ey = qy; if (me.local) R.stat('smash', 1); break; } }
  if (hit) {
    var o = hit.o;
    if (hit.k === 'car') { var dmg = o.foot ? 14 : 2.4; if (o.remote) netSend({ t: 'rshot', to: o.id, d: dmg, f: o.foot ? 1 : 0 }); else if (o.bot) R.damage(o, dmg, 'bullet'); R.fx.emit('spark', ex, ey, ez, '#ffd27a', 6, 4, 0.3, 2); RA.ping(); }
    else if (hit.k === 'traf') { R.trafficHit(o, 7); R.fx.emit('spark', ex, ey, ez, '#ffd27a', 5, 4, 0.3, 2); }
    else if (hit.k === 'npc') raceNpcHit(R, o, dir.x * 7, dir.z * 7, true);
    else if (hit.k === 'band') { o.st = 'down'; o.fall = 9; o.fly = 0.5; o.vy = 5; o.vx = dir.x * 6; o.vz = dir.z * 6; R.stat('knock', 1); R.addPts(1); R.toast(pick(['БАНДИТ ОТДЫХАЕТ!', 'В ЯБЛОЧКО!', 'МИНУС ПУЛЕМЁТЧИК!']), '#9be564'); }
  } else if (ht < range) R.fx.impact(ex - dir.x * 0.2, ey - dir.y * 0.2, ez - dir.z * 0.2);
  // гильза вылетает вправо от затвора, у дула - вспышка
  var hl = hyp(dir.x, dir.z) || 1, grx = -dir.z / hl, grz = dir.x / hl;
  if (gunHero) R.fx.gpu.casing(ox - dir.x * 0.35, oy, oz - dir.z * 0.35, grx, grz, me.vx, me.vz);
  R.fx.gpu.one('flash', ox + dir.x * 0.25, oy + dir.y * 0.25, oz + dir.z * 0.25, 0, 0, 0, 0.06, '#ffcf80', 0.8);
  raceTracer(R, ox, oy, oz, ex, ey, ez); R.trBuf.push([ox, oy, oz, ex, ey, ez].map(function (v) { return Math.round(v * 10) / 10; }));
  R.muz.position.set(ox + dir.x * 0.8, oy + dir.y * 0.8, oz + dir.z * 0.8); R.muz.material.opacity = 1;
  RA.shot(0.55); R.shk.kick(0, 0, 0, 0, { rp: 0.011, ry: (Math.random() - 0.5) * 0.006, f: 7, d: 16, dur: 0.3 }); // отдача
  if (R.fpGun.visible) R.fpGun.position.z = -0.48;
}
export function raceTracer(R, ax, ay, az, bx, by, bz) {
  var T = R.trc.shift(); R.trc.push(T); var p = T.l.geometry.attributes.position.array; p[0] = ax; p[1] = ay; p[2] = az; p[3] = bx; p[4] = by; p[5] = bz; T.l.geometry.attributes.position.needsUpdate = true; T.l.material.opacity = 0.95; T.l.visible = true; T.t = 0.09;
}

/* ---------- зоны: мойка, дискотека, дроп ---------- */
export function raceZones(R, dt) {
  var me = R.me, t = R.t, sp = hyp(me.vx, me.vz);
  R.wash.forEach(function (W) {
    W.br.forEach(function (b, i) { b.rotation.y += dt * 8 * (i ? 1 : -1); });
    if (W.cd > 0) W.cd -= dt;
    var inW = !me.foot && Math.abs(me.x - W.x) < 3.4 && Math.abs(me.z - W.z) < 4.4;
    if (inW && Math.random() < 0.8) R.fx.emit('splash', me.x + rnd(-1.5, 1.5), 2.5, me.z + rnd(-2, 2), '#bfe8ff', 2, 2, 0.8, 1);
    if (inW && W.cd <= 0 && sp < 9) { W.cd = 15; me.hp = 100; me.flat = 0; carRepair(me); R.toast('🧽 АВТОМОЙКА: ТАЧКА КАК НОВАЯ!', '#5cc8ff'); Snd.power(); R.addPts(1); if (R.city) cityWash(R); }
  });
  (R.shawa || []).forEach(function (K) {
    if (K.cd > 0) { K.cd -= dt; return; }
    var d = hyp(me.x - K.x, me.z - K.z);
    if (d < (me.foot ? 3.2 : 6.5) && sp < 2.5 && Math.abs(me.y - K.y) < 2) {
      K.cd = 30; me.flat = 0;
      if (me.foot) { me.hp = Math.min(100, me.hp + 60); R.toast('ШАВЕРМА! ГЕГИЧ ОЖИЛ', '#ffd23f', 'b'); }
      else { me.hp = Math.min(100, me.hp + 45); if (me.hp > 70) carRepair(me); R.toast('ШАВЕРМА: +45 К КУЗОВУ', '#ffd23f', 'b'); }
      R.toast(pick(SHAWA), '#ffe9b0'); Snd.coin(); hap('light'); R.fx.emit('steam', K.x, K.y + 2.4, K.z, '#ffffff', 10, 1, 1.6, 1.2);
    }
  });
  var D = R.disco, inD = Math.abs(me.x - D.x) < D.w / 2 && Math.abs(me.z - D.z) < D.d / 2;
  R.discoBall.rotation.y += dt * 1.5;
  R.discoBeams.forEach(function (b, i) { var a = t * 1.3 + i * Math.PI / 2; b.rotation.set(Math.sin(a) * 0.6, 0, Math.cos(a) * 0.6); b.material.color.setHSL((t * 0.3 + i * 0.25) % 1, 1, 0.6); });
  if (Math.floor(t * 4) !== R.discoF) { R.discoF = Math.floor(t * 4); var C = new THREE.Color(); for (var i = 0; i < 15 * 9; i++) R.discoTiles.setColorAt(i, C.setHSL(((i * 7 + R.discoF * 3) % 15) / 15, 1, Math.random() < 0.3 ? 0.25 : 0.55)); R.discoTiles.instanceColor.needsUpdate = true; }
  document.body.classList.toggle('disco', inD);
  if (inD) {
    if (!R.inDisco) R.toast('🪩 ДИСКОТЕКА! КРУТИСЬ И ДРИФТУЙ - ПОЛУЧАЙ ⚡', '#ff4fd8');
    if (sp > 3 && R.discoPts < 6) { R.discoT += dt * (me.slip > 4 ? 2 : 1); if (R.discoT > 2.5) { R.discoT = 0; R.discoPts++; R.addPts(1); Snd.coin(); } }
    if (Math.random() < 0.15) R.fx.emit('spark', me.x + rnd(-6, 6), 3, me.z + rnd(-6, 6), '#' + new THREE.Color().setHSL(Math.random(), 1, 0.6).getHexString(), 3, 3, 0.8, 2);
  } else if (R.inDisco) R.discoPts = Math.max(0, R.discoPts - 6) && 0;
  R.inDisco = inD;
  /* дроп: одинаковое расписание у всех по seed */
  var k = Math.floor((t - 25) / 35);
  if (k >= 0 && k !== R.drop.k && !R.ended) {
    R.drop.k = k; var n = RW.spots.length, s = RW.spots[Math.abs((R.seed * 7 + k * 13 + 5) | 0) % n];
    R.drop.x = s[0]; R.drop.z = s[1]; R.drop.y0 = s[2] || 0; R.drop.t0 = 25 + k * 35; R.drop.on = !R.drop.taken[k];
    if (R.drop.on) { R.toast('🪂 ГРУЗОВОЙ ДРОП! КТО ПЕРВЫЙ - ТОТ +5 ⚡', '#9be564'); RA.radio(1); }
  }
  var dg = R.dropM; dg.visible = R.drop.on;
  if (R.drop.on) {
    var e = t - R.drop.t0, y = Math.max(R.drop.y0, 70 - e * 9); dg.position.set(R.drop.x, y, R.drop.z); dg.rotation.y = e * 0.5; dg.userData.can.visible = y > R.drop.y0 + 0.3;
    if (Math.random() < 0.6) R.fx.emit('smoke', R.drop.x, R.drop.y0 + 0.5, R.drop.z, '#ff4040', 1, 2, 1.8, 3);
    if (y <= R.drop.y0 + 0.3 && hyp(me.x - R.drop.x, me.z - R.drop.z) < 3.6 && Math.abs(me.y - R.drop.y0) < 2) {
      R.drop.on = false; R.drop.taken[R.drop.k] = 1; R.addPts(5); R.item = pick(RITEMS[R.role]); Snd.power(); R.toast('ДРОП ТВОЙ! +5 ⚡ И ' + R.item.n, '#9be564'); R.stat('crate', 1);
      if (!R.solo) netSend({ t: 'rdrop', k: R.drop.k });
    }
  }
  R.clouds.slice().forEach(function (c) {
    c.t -= dt; c.g.rotation.y += dt * 0.3; c.g.children.forEach(function (s) { s.material.opacity = Math.min(0.45, c.t * 0.15); });
    if (me.role === 'guard' && hyp(me.x - c.x, me.z - c.z) < 22) { if (!(me.halu > 0)) R.toast('🍄 ТЫ ВЪЕХАЛ В ОБЛАКО ВАСИ...', '#c77dff'); me.halu = Math.max(me.halu || 0, 5); }
    R.cops.forEach(function (b) { if (b.bot && hyp(b.x - c.x, b.z - c.z) < 22) b.blind = 1; });
    if (c.t <= 0) { R.scene.remove(c.g); R.clouds.splice(R.clouds.indexOf(c), 1); }
  });
  R.fakes = R.fakes.filter(function (f) { f.t -= dt; f.x += f.vx * dt; f.z += f.vz * dt; return f.t > 0; });
}

/* ---------- сеть ---------- */
/* этап 6.5: друг кинул кетчуп, ЭМИ или выстрелил в бота, которого веду я */
export function raceBotHit(R, b, m) {
  if (m.t === 'rket') b.blind = 3.4;
  else if (m.t === 'remp') b.emp = 6;
  else if (m.t === 'rshot' && isFinite(m.d)) R.damage(b, Math.min(40, Math.max(0, m.d)), 'bullet');
}
export function race3Net(R, m) {
  var me = R.me;
  if (m.t === 'rshot') { if (me.mv && (me.mseat || 0) > 0) return true; /* 12: стрелку - нет: урон технике получает водитель */ if (me.foot) raceFootHurt(R, me, m.d, 'shot'); else if (!m.f) R.damage(me, m.d, 'bullet'); RA.ping(); $('rDmg').classList.add('on'); setTimeout(function () { $('rDmg').classList.remove('on'); }, 120); return true; }
  if (m.t === 'rtr') { (m.s || []).forEach(function (s) { raceTracer(R, s[0], s[1], s[2], s[3], s[4], s[5]); }); var s0 = m.s && m.s[0]; if (s0) { var rv = clamp(1 - hyp(s0[0] - me.x, s0[2] - me.z) / 140, 0, 1), rw = R.sbx && WEAPONS[m.w | 0], ga = rw && sbxAudio(); if (ga) { ga.shot(rw.sfx, rv * 0.9, 0); R.fx.gpu.one('flash', s0[0], s0[1], s0[2], 0, 0, 0, 0.05, '#ffcf80', 0.6); var fo = R.byId[m._f]; if (fo && R.person[fo.id] && R.person[fo.id].hero) R.person[fo.id].hero.shot(); if (fo) { fo.sbAim = true; fo.sbAimT = 1; } } else RA.shot(0.5 * rv); } return true; }
  if (m.t === 'rnuke') { raceNuke(R, m.x, m.z, false); return true; }
  if (m.t === 'rsteal') { if (m.ti !== undefined && R.traffic[m.ti]) { R.traffic[m.ti].stolen = true; R.traffic[m.ti].m.visible = false; } if (m.pi !== undefined && R.parkedCars[m.pi]) { var P = R.parkedCars[m.pi]; P.taken = true; P.m.visible = false; P.box.h = 0.01; } return true; }
  if (m.t === 'rdrop') { R.drop.taken[m.k] = 1; if (R.drop.k === m.k) { R.drop.on = false; R.toast('ДРОП ЗАБРАЛ СОПЕРНИК', '#aab0bc'); } return true; }
  if (m.t === 'rtaz') { me.stall = 2.5; me.emp = Math.max(me.emp || 0, 4); $('rEmp').classList.add('on'); setTimeout(function () { $('rEmp').classList.remove('on'); }, 1500); R.toast('ТАЗЕР! МОТОР ЗАГЛОХ', '#D9261C', 'b'); return true; }
  if (m.t === 'rzap') { var a = R.byId[m.a]; if (a && R.geg) raceZap(R, a, R.geg); return true; }
  if (m.t === 'rjam') { me.stall = 3.5; me.emp = 9; $('rEmp').classList.add('on'); setTimeout(function () { $('rEmp').classList.remove('on'); }, 2500); R.toast('ГЛУШИЛКА! ВСЁ ЗАГЛОХЛО', '#D9261C', 'b'); return true; }
  if (m.t === 'rcloud') { raceCloud(R, m.x, m.z); return true; }
  if (m.t === 'rfake') { if (me.role === 'guard') { for (var i = 0; i < 3; i++) { var a2 = Math.random() * 6.28; R.fakes.push({ x: m.x, z: m.z, vx: Math.cos(a2) * 22, vz: Math.sin(a2) * 22, t: 12 }); } R.toast('👥 НА РАДАРЕ ЧЕТЫРЕ ЖИГИ! КАКАЯ НАСТОЯЩАЯ?', '#c8b6ff'); } return true; }
  return false;
}

/* исполняемый код (по порядку исходного game.js; зовёт точка сборки) */
export function init() {
(function () {
  var gl = $('gl'), joy = $('pJoy'), knob = $('pKnob'), jid = null, look = null;
  if (joy) {
    var setJ = function (e) { var r = joy.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, dx = e.clientX - cx, dy = e.clientY - cy, m = r.width * 0.38, l = hyp(dx, dy); if (l > m) { dx = dx / l * m; dy = dy / l * m; } RACE.tc.jx = dx / m; RACE.tc.jy = dy / m; knob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)'; };
    joy.addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); jid = e.pointerId; try { joy.setPointerCapture(e.pointerId); } catch (er) {} setJ(e); joy.classList.add('press'); });
    joy.addEventListener('pointermove', function (e) { if (e.pointerId === jid) setJ(e); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (ev) { joy.addEventListener(ev, function (e) { if (e.pointerId !== jid) return; jid = null; RACE.tc.jx = RACE.tc.jy = 0; knob.style.transform = ''; joy.classList.remove('press'); }); });
  }
  var door = $('pDoor'); if (door) door.addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); raceDoor(RACE); hap('light'); });
  gl.addEventListener('pointerdown', function (e) {
    if (!RACE.active) return;
    if (e.pointerType === 'mouse' && e.button === 0) { RACE.mouseFire = true; if ((RACE.me.foot || RACE.camMode === 2) && !document.pointerLockElement && gl.requestPointerLock) try { gl.requestPointerLock(); } catch (er) {} }
    else if (e.pointerType !== 'mouse' && look === null) { look = { id: e.pointerId, x: e.clientX, y: e.clientY }; }
  });
  window.addEventListener('pointerup', function (e) { if (e.pointerType === 'mouse' && e.button === 0) RACE.mouseFire = false; if (look && e.pointerId === look.id) look = null; });
  window.addEventListener('pointercancel', function (e) { if (look && e.pointerId === look.id) look = null; });
  gl.addEventListener('pointermove', function (e) {
    if (!RACE.active || !look || e.pointerId !== look.id) return;
    var dx = e.clientX - look.x, dy = e.clientY - look.y; look.x = e.clientX; look.y = e.clientY; raceLook(dx * 1.6, dy * 1.2);
  });
  document.addEventListener('mousemove', function (e) { if (RACE.active && document.pointerLockElement === gl) raceLook(e.movementX, e.movementY); });
})();
}
