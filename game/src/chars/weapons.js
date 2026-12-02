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

// Вид от первого лица - chars/arms.js (этап 9: руки настоящей скелетной модели, а не фигуры).
