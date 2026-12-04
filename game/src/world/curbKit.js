// Этап 7.17: поребрик отдельными гранитными блоками у камеры. Вдали - плоская грань с узором (ground.js, uGK 9),
// ближе r - настоящие камни: блок ~1,1 м с фаской по верху и по торцам, зазор 12 мм, лицо на 12 мм перед старой гранью,
// у каждого камня свой тон. Один InstancedMesh, раскладка при сдвиге камеры на 12 м.
// E - RW.curbE: по 6 чисел на ребро [ax, az, bx, bz, nx, nz], нормаль - наружу из тротуара (к проезжей части), a -> b слева направо.
import * as THREE from 'three';
import { hyp } from '../core/fmath.js'; // 14: быстрый корень вместо Math.hypot

const CELL = 48;

/** Профиль камня: поперёк (o - наружу, к дороге) и вверх; выдавливается вдоль поребрика с фаской на торцах. */
function blockGeo(sw) {
  const s = new THREE.Shape(), b = 0.014;
  // контур (o, y) против часовой: низ лица -> лицо -> фаска -> верх -> задняя грань (под тротуаром)
  s.moveTo(0.012 - b, -0.02);
  s.lineTo(0.012 - b, sw - 0.03);
  s.lineTo(-0.012, sw + 0.006 - b);
  s.lineTo(-0.3 + b, sw + 0.006 - b);
  s.lineTo(-0.3 + b, -0.02);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 1 - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 1, curveSegments: 1 });
  // выдавливание по z (0...1) -> вдоль поребрика по x (-0,5...0,5); контур (o, y) -> (z = -o, y) - поворот, не отражение
  const P = g.attributes.position;
  for (let i = 0; i < P.count; i++) { const o = P.getX(i), y = P.getY(i), t = P.getZ(i); P.setXYZ(i, t - 0.5 + b, y, -o); }
  g.deleteAttribute('uv'); g.computeVertexNormals();
  return g;
}

export function makeCurbKit(E, mat, opt) {
  opt = opt || {};
  const r = opt.r || 70, max = opt.max || 4000, sw = opt.sw || 0.12, n = E.length / 6;
  const mesh = new THREE.InstancedMesh(blockGeo(sw), mat, max);
  mesh.count = 0; mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.userData.dyn = true; mesh.name = 'curbkit';
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  // сетка рёбер: ребро - во всех ячейках, которых касается его рамка
  const grid = new Map();
  for (let e = 0; e < n; e++) {
    const o = e * 6, x0 = Math.min(E[o], E[o + 2]), x1 = Math.max(E[o], E[o + 2]), z0 = Math.min(E[o + 1], E[o + 3]), z1 = Math.max(E[o + 1], E[o + 3]);
    for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) for (let j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j++) {
      const k = i * 100003 + j; let a = grid.get(k); if (!a) grid.set(k, a = []); a.push(e);
    }
  }
  const M = new THREE.Matrix4(), C = new THREE.Color(), seen = new Uint32Array(n);
  let lx = 1e9, lz = 1e9, stamp = 0;
  function update(cx, cz, force) {
    if (!force && hyp(cx - lx, cz - lz) < 12) return;
    lx = cx; lz = cz; stamp++;
    let c = 0; const r2 = r * r;
    for (let i = Math.floor((cx - r) / CELL); i <= Math.floor((cx + r) / CELL); i++) for (let j = Math.floor((cz - r) / CELL); j <= Math.floor((cz + r) / CELL); j++) {
      const a = grid.get(i * 100003 + j); if (!a) continue;
      for (let q = 0; q < a.length; q++) {
        const e = a[q]; if (seen[e] === stamp) continue; seen[e] = stamp;
        const o = e * 6, ax = E[o], az = E[o + 1], bx = E[o + 2], bz = E[o + 3], nx = E[o + 4], nz = E[o + 5];
        const L = hyp(bx - ax, bz - az); if (L < 0.3) continue;
        const ux = (bx - ax) / L, uz = (bz - az) / L, nb = Math.max(1, Math.round(L / 1.1)), bl = L / nb;
        for (let k = 0; k < nb && c < max; k++) {
          const t = (k + 0.5) * bl, px = ax + ux * t, pz = az + uz * t;
          if ((px - cx) * (px - cx) + (pz - cz) * (pz - cz) > r2) continue;
          const sx = bl - 0.012;
          // в модели наружу - -z; базис: x = -u, y - вверх, z = -n (u x up = n при раскладке a -> b слева направо)
          M.set(-ux * sx, 0, -nx, px, 0, 1, 0, 0, -uz * sx, 0, -nz, pz, 0, 0, 0, 1);
          mesh.setMatrixAt(c, M);
          const h = Math.sin(px * 12.9898 + pz * 78.233) * 43758.5453, v = h - Math.floor(h);
          C.setRGB(0.8 + 0.3 * v, 0.8 + 0.28 * v, 0.8 + 0.26 * v); mesh.setColorAt(c, C);
          c++;
        }
      }
    }
    mesh.count = c; mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }
  return { mesh: mesh, update: update };
}
