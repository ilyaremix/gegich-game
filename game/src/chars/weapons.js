// Песочница (этап 8): оружие в руке героя и в руках у камеры (вид от первого лица). Модели строятся кодом, как автомат
// 7.17 (rifle.js): кузовной материал машин (цвет, шероховатость, металл в вершинах; у оружейной стали pbr.z = 0,15 -
// потёртые кромки и царапины в шейдере), один вызов на ствол. Координаты: z - ствол, y - верх, x - вбок, рукоять у начала.
// Desert Eagle, помповый дробовик, РПГ-7 с выстрелом, нож. Автомат - rifle.js. Держатель в кисти hand_r - матрица GUN_LOCAL.
import * as THREE from 'three';
import { deagleGeo, shotgunGeo, rpgGeo, knifeGeo } from './guns3d.js';

const GEO = {};

export function weaponGeo(id) {
  if (GEO[id]) return GEO[id];
  GEO[id] = id === 'deagle' ? deagleGeo() : id === 'shotgun' ? shotgunGeo() : id === 'rpg' ? rpgGeo() : id === 'knife' ? knifeGeo() : null; // guns3d.js
  return GEO[id];
}

// 15.9: точки хвата (в осях держателя: z - ствол, y - верх): grip_R - середина пистолетной рукояти (правая кисть),
// stock - затыльник приклада (у автомата - в плечо), support_L - куда ложится ладонь левой (у пистолета - под низ рукояти, у длинных - под цевьё, у РПГ - передняя рукоять). Ставит кисти gunpose.js
export const HOLD = {
  deagle: { grip: [0, -0.08, -0.045], sup: [0.05, -0.035, -0.045], stock: [0, -0.02, -0.075] }, // 15.12: левая обхватывает правый кулак слева
  shotgun: { grip: [0, -0.075, -0.06], sup: [0, -0.035, 0.19], stock: [0, -0.02, -0.405] },
  rpg: { grip: [0, -0.1, -0.09], sup: [0, -0.125, 0.11], stock: [0, 0.03, -0.57] },
  ak: { grip: [0, -0.085, -0.07], sup: [0, -0.026, 0.235], stock: [0, -0.008, -0.36] },
};
export function addHoldPoints(holder, h) {
  const g = new THREE.Object3D(); g.name = 'grip_R'; g.position.fromArray(h.grip); holder.add(g);
  const s = new THREE.Object3D(); s.name = 'support_L'; s.position.fromArray(h.sup); holder.add(s);
  if (h.stock) { const k = new THREE.Object3D(); k.name = 'stock'; k.position.fromArray(h.stock); holder.add(k); } // 15.10: затыльник приклада (у пистолета - задний край)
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
  if (HOLD[id]) addHoldPoints(holder, HOLD[id]);
  return holder;
}

// Вид от первого лица - chars/arms.js (этап 9: руки настоящей скелетной модели, а не фигуры).
