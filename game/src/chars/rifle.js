// Этап 7.17: настоящий автомат в руке героя (вместо бруска из атласа персонажей). Укороченный «калаш» со сложенным
// прикладом и планкой сверху: ствольная коробка со штампованной крышкой, планка с поперечными пазами, газовая трубка,
// цевьё, пламегаситель, мушка, переводчик, рукоять, изогнутый магазин. Материал - кузовной (цвет, шероховатость, металл
// в вершинах, один вызов на весь автомат); у оружейной стали pbr.z = 0,15 - в шейдере машин потёртые кромки и царапины.
// Система координат - как у старого автомата (tools/assets/chars/build.py, GUN_LOCAL): z - ствол, y - верх, x - вбок;
// рукоять - около начала координат (в ладони). Модель целиком лежит в держателе rifleHolder с матрицей GUN_LOCAL.
import * as THREE from 'three';
import { akGeo } from './guns3d.js';
import { HOLD, addHoldPoints } from './weapons.js';

const GEO = {};
/** open - приклад разложен (от третьего лица), иначе сложен (от первого лица) */
export function rifleGeo(open = true) { const k = open ? 'o' : 'f'; return GEO[k] || (GEO[k] = akGeo(open)); } // этап 9: профили - guns3d.js

/** Держатель автомата в кисти (кость hand_r): матрица GUN_LOCAL из build.py. */
export function makeRifle(mat) {
  const holder = new THREE.Group(); holder.name = 'rifle';
  holder.matrixAutoUpdate = false;
  holder.matrix.set(-1, 0, 0, -0.02, 0, 0, 1, 0.02, 0, 1, 0, 0.042, 0, 0, 0, 1);
  const m = new THREE.Mesh(rifleGeo(), mat); m.castShadow = true; m.name = 'rifleMesh';
  holder.add(m);
  addHoldPoints(holder, HOLD.ak); // 15.9: точки хвата правой и левой
  return holder;
}
