// Песочница (этап 8): оружие в руке героя и в руках у камеры (вид от первого лица). Модели строятся кодом, как автомат
// 7.17 (rifle.js): кузовной материал машин (цвет, шероховатость, металл в вершинах; у оружейной стали pbr.z = 0,15 -
// потёртые кромки и царапины в шейдере), один вызов на ствол. Координаты: z - ствол, y - верх, x - вбок, рукоять у начала.
// Desert Eagle, помповый дробовик, РПГ-7 с выстрелом, нож. Автомат - rifle.js. Держатель в кисти hand_r - матрица GUN_LOCAL.
import * as THREE from 'three';
import { MB, mt, box, cyl, sph, T } from '../vehicles/geo.js';

const GEO = {};
const R = Math.PI / 2;

function deagleGeo() {
  const mb = new MB();
  const steel = mt('#9a9da3', 0.28, 0.9, 0.15), dark = mt('#2a2b2e', 0.36, 0.85, 0.15), grip = mt('#141414', 0.75, 0), gold = mt('#b08a3c', 0.3, 0.9, 0.15);
  // затвор с треугольным стволом, прорези, рамка
  box(mb, steel, 0, 0, 0.044, 0.07, 0.03, 0.034, 0.2, 0.004);
  box(mb, steel, 0, 0, 0.066, 0.075, 0.026, 0.014, 0.19, 0.004); // верхняя грань затвора
  for (let i = 0; i < 9; i++) box(mb, dark, 0, 0.0155, 0.05, -0.012 + i * 0.006, 0.002, 0.018, 0.0025, 0.0005); // насечки
  for (let i = 0; i < 9; i++) box(mb, dark, 0, -0.0155, 0.05, -0.012 + i * 0.006, 0.002, 0.018, 0.0025, 0.0005);
  box(mb, dark, 0, 0, 0.074, 0.13, 0.006, 0.004, 0.1, 0.001); // прицельная планка
  box(mb, dark, 0, 0, 0.08, 0.16, 0.004, 0.008, 0.006, 0.001); // мушка
  box(mb, dark, 0, 0, 0.078, -0.016, 0.016, 0.008, 0.006, 0.001); // целик
  cyl(mb, dark, 0, T(0, 0.048, 0.172, R, 0, 0), 0.007, 0.007, 0.012, 10); // дуло
  box(mb, dark, 0, 0, 0.02, 0.055, 0.03, 0.022, 0.16, 0.004); // рамка
  box(mb, dark, 0, 0, 0.015, 0.13, 0.026, 0.016, 0.05, 0.003); // под стволом
  // спуск, скоба
  box(mb, steel, 0, 0, -0.005, 0.03, 0.006, 0.004, 0.04, 0.001);
  box(mb, steel, 0, 0, -0.018, 0.012, 0.006, 0.026, 0.004, 0.001);
  box(mb, gold, 0, 0, 0.002, 0.022, 0.004, 0.014, 0.004, 0.001, 0.3, 0, 0);
  // рукоять с накладками
  box(mb, grip, 0, 0, -0.045, -0.012, 0.032, 0.085, 0.04, 0.006, 0.22, 0, 0);
  for (let i = 0; i < 5; i++) box(mb, dark, 0, 0, -0.024 - i * 0.014, -0.032 - i * 0.003, 0.034, 0.003, 0.004, 0.0005, 0.22, 0, 0);
  box(mb, steel, 0, 0, -0.088, -0.022, 0.03, 0.008, 0.042, 0.002, 0.22, 0, 0); // пятка магазина
  box(mb, dark, 0, 0, 0.058, -0.035, 0.02, 0.012, 0.016, 0.002); // курок
  return mb.build();
}

function shotgunGeo() {
  const mb = new MB();
  const steel = mt('#2c2e32', 0.32, 0.88, 0.15), wood = mt('#5a3620', 0.55, 0), rub = mt('#151515', 0.7, 0), lt = mt('#6b6e74', 0.3, 0.9, 0.15);
  box(mb, steel, 0, 0, 0.012, 0.03, 0.036, 0.05, 0.17, 0.005); // ствольная коробка
  cyl(mb, steel, 0, T(0, 0.026, 0.33, R, 0, 0), 0.011, 0.011, 0.5, 14); // ствол
  cyl(mb, steel, 0, T(0, -0.004, 0.3, R, 0, 0), 0.01, 0.01, 0.42, 12); // подствольный магазин
  cyl(mb, lt, 0, T(0, 0.026, 0.58, R, 0, 0), 0.0125, 0.0125, 0.012, 14);
  box(mb, steel, 0, 0, 0.04, 0.57, 0.004, 0.01, 0.006, 0.001); // мушка
  // цевьё-помпа с рёбрами
  cyl(mb, wood, 0, T(0, -0.002, 0.24, R, 0, 0), 0.02, 0.02, 0.14, 14);
  for (let i = 0; i < 7; i++) cyl(mb, rub, 0, T(0, -0.002, 0.185 + i * 0.019, R, 0, 0), 0.0205, 0.0205, 0.006, 14);
  // спуск и скоба
  box(mb, steel, 0, 0, -0.025, 0.0, 0.008, 0.004, 0.06, 0.001);
  box(mb, steel, 0, 0, -0.016, 0.02, 0.006, 0.018, 0.004, 0.001);
  // пистолетная рукоять и приклад
  box(mb, wood, 0, 0, -0.05, -0.04, 0.034, 0.08, 0.04, 0.008, 0.3, 0, 0);
  box(mb, wood, 0, 0, -0.02, -0.2, 0.036, 0.06, 0.24, 0.01, -0.12, 0, 0);
  box(mb, rub, 0, 0, -0.035, -0.32, 0.038, 0.08, 0.02, 0.006, -0.12, 0, 0);
  box(mb, lt, 0, 0.026, 0.016, 0.03, 0.002, 0.02, 0.06, 0.0005); // окно выброса
  return mb.build();
}

function rpgGeo() {
  const mb = new MB();
  const tube = mt('#3d4a2e', 0.6, 0.15), wood = mt('#6a4428', 0.55, 0), steel = mt('#2a2c30', 0.36, 0.85, 0.15), war = mt('#4a5a32', 0.55, 0.2), tip = mt('#7a7f86', 0.35, 0.8, 0.15);
  cyl(mb, tube, 0, T(0, 0.06, 0.1, R, 0, 0), 0.034, 0.034, 0.95, 16, false); // труба
  cyl(mb, steel, 0, T(0, 0.06, -0.38, R, 0, 0), 0.034, 0.05, 0.1, 16); // раструб сзади
  cyl(mb, wood, 0, T(0, 0.06, 0.06, R, 0, 0), 0.042, 0.042, 0.22, 16); // деревянная накладка
  box(mb, steel, 0, 0, 0.012, 0.03, 0.03, 0.06, 0.05, 0.004); // ударно-спусковой
  box(mb, wood, 0, 0, -0.035, 0.0, 0.03, 0.08, 0.035, 0.006, 0.25, 0, 0); // рукоять
  box(mb, wood, 0, 0, -0.03, 0.2, 0.028, 0.07, 0.032, 0.006, 0.25, 0, 0); // передняя рукоять
  box(mb, steel, 0, 0.042, 0.1, 0.08, 0.012, 0.05, 0.04, 0.003); // прицел ПГО
  cyl(mb, steel, 0, T(0.042, 0.13, 0.08, R, 0, 0), 0.012, 0.012, 0.08, 10);
  // выстрел ПГ-7: стабилизатор и боеголовка
  cyl(mb, war, 0, T(0, 0.06, 0.62, R, 0, 0), 0.026, 0.026, 0.1, 12);
  cyl(mb, war, 0, T(0, 0.06, 0.72, R, 0, 0), 0.026, 0.05, 0.08, 14);
  cyl(mb, war, 0, T(0, 0.06, 0.8, R, 0, 0), 0.05, 0.05, 0.08, 14);
  cyl(mb, war, 0, T(0, 0.06, 0.9, R, 0, 0), 0.05, 0.012, 0.13, 14);
  cyl(mb, tip, 0, T(0, 0.06, 0.975, R, 0, 0), 0.012, 0.005, 0.03, 10);
  return mb.build();
}

function knifeGeo() {
  const mb = new MB();
  const blade = mt('#c9ccd1', 0.18, 0.95, 0.15), grip = mt('#1d1d1f', 0.7, 0), guard = mt('#55585e', 0.3, 0.9, 0.15);
  box(mb, grip, 0, 0, 0, -0.01, 0.024, 0.026, 0.11, 0.008);
  for (let i = 0; i < 5; i++) box(mb, guard, 0, 0, 0, -0.055 + i * 0.022, 0.025, 0.027, 0.003, 0.001);
  box(mb, guard, 0, 0, 0.004, 0.05, 0.014, 0.05, 0.01, 0.002);
  box(mb, blade, 0, 0, 0.004, 0.13, 0.003, 0.03, 0.15, 0.0008);
  box(mb, blade, 0, 0, 0.012, 0.215, 0.003, 0.014, 0.03, 0.0008, -0.5, 0, 0); // остриё
  box(mb, guard, 0, 0, -0.008, 0.13, 0.0035, 0.004, 0.14, 0.0005); // дол
  return mb.build();
}

export function weaponGeo(id) {
  if (GEO[id]) return GEO[id];
  GEO[id] = id === 'deagle' ? deagleGeo() : id === 'shotgun' ? shotgunGeo() : id === 'rpg' ? rpgGeo() : id === 'knife' ? knifeGeo() : null;
  return GEO[id];
}

/** держатель оружия в кисти hand_r (матрица GUN_LOCAL из build.py, как у автомата) */
export function makeHandWeapon(id, mat) {
  const holder = new THREE.Group(); holder.name = 'weapon:' + id;
  holder.matrixAutoUpdate = false;
  holder.matrix.set(-1, 0, 0, -0.02, 0, 0, 1, 0.02, 0, 1, 0, 0.042, 0, 0, 0, 1);
  const g = weaponGeo(id); if (!g) return holder;
  const m = new THREE.Mesh(g, mat); m.castShadow = true; holder.add(m);
  if (id === 'pistol' || id === 'deagle') m.position.set(0, -0.01, 0.0);
  if (id === 'knife') { m.rotation.x = 0; m.position.set(0, -0.01, 0.0); }
  if (id === 'rpg') m.position.set(0, -0.03, -0.05);
  return holder;
}

/* ---------- вид от первого лица: руки в перчатках и рукавах + оружие у камеры ---------- */
function armGeo(sleeve) {
  const mb = new MB();
  const cloth = mt(sleeve || '#2b2f38', 0.85, 0), glove = mt('#161616', 0.6, 0), skin = mt('#c79a7c', 0.6, 0);
  cyl(mb, cloth, 0, T(0, 0, 0.2, R, 0, 0), 0.042, 0.05, 0.36, 12); // рукав
  cyl(mb, cloth, 0, T(0, 0, 0.02, R, 0, 0), 0.046, 0.046, 0.03, 12); // манжета
  cyl(mb, skin, 0, T(0, 0, -0.03, R, 0, 0), 0.034, 0.038, 0.04, 10); // запястье
  box(mb, glove, 0, 0, 0, -0.085, 0.07, 0.035, 0.09, 0.014); // ладонь
  for (let i = 0; i < 4; i++) box(mb, glove, 0, -0.026 + i * 0.0175, -0.004, -0.15, 0.015, 0.02, 0.05, 0.006, 0.4, 0, 0); // пальцы
  box(mb, glove, 0, 0.038, 0.0, -0.09, 0.016, 0.018, 0.045, 0.006, 0, 0.6, 0); // большой
  return mb.build();
}
function fistGeo() {
  // кулак в перчатке костяшками вперёд (-z), предплечье уходит вниз-назад за край кадра
  const mb = new MB(); const glove = mt('#1a1a1c', 0.55, 0), cloth = mt('#2b2f38', 0.85, 0), skin = mt('#c79a7c', 0.6, 0);
  box(mb, glove, 0, 0, 0, -0.045, 0.085, 0.078, 0.095, 0.024); // кисть
  for (let i = 0; i < 4; i++) box(mb, glove, 0, -0.03 + i * 0.02, 0.012, -0.093, 0.019, 0.03, 0.022, 0.008); // костяшки
  for (let i = 0; i < 4; i++) box(mb, glove, 0, -0.03 + i * 0.02, -0.022, -0.082, 0.019, 0.026, 0.03, 0.008); // согнутые пальцы
  box(mb, glove, 0, 0.046, -0.01, -0.06, 0.02, 0.026, 0.05, 0.008, 0, 0.3, 0.4); // большой палец
  cyl(mb, skin, 0, T(0, -0.018, 0.018, R + 0.65, 0, 0), 0.032, 0.034, 0.04, 10); // запястье
  cyl(mb, cloth, 0, T(0, -0.11, 0.135, R + 0.65, 0, 0), 0.044, 0.05, 0.3, 12); // рукав
  return mb.build();
}

/**
 * Вид от первого лица: группа у камеры. setWeapon(id), kick(k) - отдача, swing(kind, heavy) - удар,
 * update(dt, {speed, aim, reload (0..1), sprint, air}) - покачивание при ходьбе, отдача, перезарядка (опускает ствол).
 */
export class ViewModel {
  constructor(mat, rifleGeo) {
    this.root = new THREE.Group(); this.root.name = 'viewmodel'; this.mat = mat;
    this.gun = new THREE.Group(); this.root.add(this.gun);
    this.meshes = {};
    const add = (id, g) => { if (!g) return; const m = new THREE.Mesh(g, mat); m.visible = false; m.renderOrder = 2; this.gun.add(m); this.meshes[id] = m; return m; };
    add('deagle', weaponGeo('deagle')); add('shotgun', weaponGeo('shotgun')); add('rpg', weaponGeo('rpg')); add('knife', weaponGeo('knife')); if (rifleGeo) add('ak', rifleGeo);
    this.armR = new THREE.Mesh(armGeo(), mat); this.armL = new THREE.Mesh(armGeo(), mat); this.root.add(this.armR, this.armL);
    this.fistR = new THREE.Mesh(fistGeo(), mat); this.fistL = new THREE.Mesh(fistGeo(), mat); this.root.add(this.fistR, this.fistL);
    this.root.traverse((o) => { if (o.isMesh) { o.frustumCulled = false; o.castShadow = false; o.renderOrder = 2; } });
    this.id = 'deagle'; this.rec = 0; this.recY = 0; this.bob = 0; this.sw = null; this.drawK = 0; this.lag = new THREE.Vector2();
    this.setWeapon('deagle');
  }
  setWeapon(id) {
    this.id = id; this.drawK = 0;
    for (const k in this.meshes) this.meshes[k].visible = k === id;
    const melee = id === 'fist';
    this.fistR.visible = this.fistL.visible = melee; this.armR.visible = !melee; this.armL.visible = !melee && id !== 'knife' && id !== 'deagle' ? true : id === 'deagle';
  }
  kick(k) { this.rec = Math.min(1.6, this.rec + k); this.recY = (Math.random() - 0.5) * k; }
  swing(heavy, step) { this.sw = { t: 0, dur: heavy ? 0.7 : 0.32, heavy, side: step % 2 ? -1 : 1 }; }
  look(dx, dy) { this.lag.x = Math.max(-1, Math.min(1, this.lag.x + dx * 0.002)); this.lag.y = Math.max(-1, Math.min(1, this.lag.y + dy * 0.002)); }
  update(dt, o) {
    const id = this.id, g = this.gun;
    this.drawK = Math.min(1, this.drawK + dt * 4);
    const sp = Math.min(1, (o.speed || 0) / 6), fr = o.sprint ? 13 : 9.5;
    this.bob += dt * fr * (0.3 + sp);
    const bx = Math.sin(this.bob) * 0.012 * sp, by = Math.abs(Math.cos(this.bob)) * 0.014 * sp;
    this.lag.multiplyScalar(Math.exp(-dt * 9));
    const aim = o.aim ? 1 : 0, rl = o.reload || 0, relDip = rl > 0 ? Math.sin(Math.min(1, rl) * Math.PI) : 0;
    this.rec = Math.max(0, this.rec - dt * 7);
    // поза оружия: в покое - справа внизу, в прицеле - по центру (у пистолета и автомата)
    const P = POSE[id] || POSE.deagle, A = aim && P.aim ? P.aim : P.hip;
    const dk = (1 - this.drawK) * 0.25;
    g.position.set(A[0] + bx - this.lag.x * 0.02, A[1] - by - this.rec * 0.012 - relDip * 0.12 - dk + this.lag.y * 0.015 - (o.sprint ? 0.05 : 0), A[2] + this.rec * 0.06);
    g.rotation.set(this.rec * 0.22 + relDip * 0.7 + (o.sprint ? -0.35 : 0) - dk, P.ry + this.recY * 0.05 + (o.sprint ? 0.5 : 0), relDip * 0.4);
    const m = this.meshes[id]; if (m) { m.rotation.set(0, Math.PI, 0); m.position.set(0, 0, 0); }
    // руки держат ствол: запястье у рукояти, предплечье уходит вниз-назад за край кадра (не к камере)
    const gp = g.position, rx = g.rotation.x;
    if (id !== 'fist') {
      this.armR.position.set(gp.x + 0.015, gp.y - 0.1, gp.z + 0.07); this.armR.rotation.set(0.8 + rx * 0.6, 0.28, -0.1);
      const fz = P.fore || 0.2; this.armL.position.set(gp.x - (id === 'deagle' ? 0.03 : 0.02), gp.y - 0.085, gp.z - fz + 0.07); this.armL.rotation.set(0.7 + rx * 0.6, -0.55, 0.25);
      if (id === 'knife') this.armL.visible = false;
    }
    // удар (кулаки/нож)
    if (this.sw) {
      const s = this.sw; s.t += dt; const k = Math.min(1, s.t / s.dur), e = Math.sin(k * Math.PI);
      if (id === 'fist') {
        const R = s.side > 0;
        this.fistR.position.set(0.16 - (R ? e * 0.08 : 0), -0.2 + (R ? e * 0.1 : 0), -0.4 - (R ? e * (s.heavy ? 0.32 : 0.24) : 0));
        this.fistL.position.set(-0.16 + (!R ? e * 0.08 : 0), -0.2 + (!R ? e * 0.1 : 0), -0.4 - (!R ? e * 0.24 : 0));
        if (s.heavy) { this.fistR.position.y -= e * 0.25; this.fistL.position.y -= e * 0.25; }
      } else if (id === 'knife') { g.rotation.z += (s.side * e * 1.2); g.position.x -= s.side * e * 0.18; g.position.z -= e * 0.12; if (s.heavy) g.rotation.x -= e * 1.2; }
      if (k >= 1) this.sw = null;
    } else if (id === 'fist') {
      this.fistR.position.set(0.16 + bx, -0.21 - by, -0.4); this.fistL.position.set(-0.16 + bx, -0.21 - by, -0.4);
    }
    if (id === 'fist') { this.fistR.rotation.set(0.1, 0.18, -0.15); this.fistL.rotation.set(0.1, -0.18, 0.15); }
  }
}
// позы у камеры: [x, y, z] у бедра и в прицеле, поворот ствола, где левая рука
const POSE = {
  deagle: { hip: [0.17, -0.18, -0.44], aim: [0.0, -0.1, -0.38], ry: -0.04, fore: 0.02 },
  ak: { hip: [0.19, -0.2, -0.5], aim: [0.0, -0.118, -0.4], ry: -0.05, fore: 0.3 },
  shotgun: { hip: [0.2, -0.21, -0.5], aim: [0.0, -0.125, -0.38], ry: -0.05, fore: 0.32 },
  rpg: { hip: [0.22, -0.17, -0.36], aim: [0.15, -0.135, -0.32], ry: 0, fore: 0.25 },
  knife: { hip: [0.2, -0.2, -0.4], aim: null, ry: 0.25, fore: 0 },
  fist: { hip: [0, -0.2, -0.4], aim: null, ry: 0 },
};
