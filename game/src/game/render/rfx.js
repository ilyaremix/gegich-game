// частицы, следы, обломки (обёртка GpuFx)
// Этап 13: перенесено из game.js без изменений логики (tools/modules/split.mjs). Описание системы - docs/modules/.
import * as THREE from 'three';
import * as QL from '../../core/quality.js';
import { GpuFx } from '../../render/particles.js';
import { noiseTex } from '../../render/ground.js';
import { PBR } from '../boot/pre.js';
import { rnd } from '../state.js';
import { rwBaseY, rwGroundH } from '../world/rwgraph.js';


/* ---------- частицы, следы, обломки ---------- */
export function RFx(sc) {
  // этап 4.3: частицы на видеокарте (render/particles.js) - процессор только записывает рождение частицы
  var q = QL.Q.p.particles, cap = q >= 1.5 ? 2560 : (q >= 1 ? 1536 : (q >= 0.5 ? 1024 : 512));
  this.gpu = new GpuFx({ scene: sc, noise: noiseTex(), cap: cap, q: q, pbr: PBR, debris: q >= 1 ? 320 : 160, casings: q >= 1 ? 96 : 48, ground: function (x, z, y) { var b = rwBaseY(x, z); return y - b > 2.5 ? rwGroundH(x, z, y) : b; } }); // земля для отскока: растр (быстро), высоко над ним (мост) - точно
  this.q = q;
  var sk = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.28, 0.9), new THREE.MeshBasicMaterial({ color: '#111111', transparent: true, opacity: 0.45, depthWrite: false }), 360);
  var M = new THREE.Matrix4(); M.makeScale(0, 0, 0); for (var i = 0; i < 360; i++) sk.setMatrixAt(i, M); sc.add(sk); this.sk = sk; this.skI = 0; sk.frustumCulled = false;
  this.debris = []; this.sc = sc;
}
/* как раньше: облако частиц вида sys (spark, smoke, splash, fire, dark, ember, dust, steam, spray, flash) - теперь на GPU */
var RFX_COL = { dark: '#3a3431', steam: '#e8e8e8', dust: '#8c8276', fire: '#ffffff' }; // огонь красит шкала жара, цвет вызова не нужен

/* мелочь (фары, зеркала, ручки) тень не отбрасывает: на карте теней 1024 px её всё равно не видно */
export function pruneShadowCasters(root) {
  var v = new THREE.Vector3(), n = 0;
  root.updateMatrixWorld(true);
  root.traverse(function (o) {
    if (!o.isMesh || !o.castShadow || o.isBatchedMesh || o.isInstancedMesh) return;
    var g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere();
    o.getWorldScale(v);
    if (g.boundingSphere.radius * Math.max(v.x, v.y, v.z) < 0.3) { o.castShadow = false; n++; }
  });
  return n;
}

/* исполняемый код (по порядку исходного game.js; зовёт точка сборки) */
export function init() {
RFx.prototype.emit = function (sys, x, y, z, col, n, spd, life, up, vx, vz, o) {
  if (n > 2) n = Math.max(2, Math.round(n * this.q));
  else if (this.q < 1 && Math.random() > this.q * 1.6) return; // поштучные (каждый кадр) - реже на слабых пресетах
  this.gpu.burst(sys, x, y, z, RFX_COL[sys] && (sys !== 'dust' || !col) ? RFX_COL[sys] : col, n, spd, life, up, vx, vz, o);
};
/* сколько частиц на пресете (для составных эффектов) */
RFx.prototype.n = function (v) { return Math.max(1, Math.round(v * this.q)); };
/* попадание пули или осколка в стену/землю: искры, пыль, крошка */
RFx.prototype.impact = function (x, y, z, col) {
  var G = this.gpu; G.burst('spark', x, y, z, '#ffd9a0', this.n(3), 3, 0.3, 1);
  G.burst('dust', x, y, z, col || '#9a9086', 1 + (Math.random() < this.q ? 1 : 0), 0.6, 0.9, 0.5, 0, 0, { size: 0.5 });
  if (Math.random() < this.q) G.debris(x, y, z, col || '#8a8580', 2, 2.2, 2, 0.035, 0, 0, 2.5);
};
RFx.prototype.skid = function (x, z, a, y) {
  var M = new THREE.Matrix4(), R = new THREE.Matrix4(); M.makeRotationY(a); R.makeRotationX(-Math.PI / 2); M.multiply(R); M.setPosition(x, (y || 0) + 0.035, z);
  this.sk.setMatrixAt(this.skI, M); this.skI = (this.skI + 1) % 360; this.sk.instanceMatrix.needsUpdate = true;
};
RFx.prototype.update = function (dt) {
  this.gpu.update(dt);
  for (var d = this.debris.length - 1; d >= 0; d--) {
    var D = this.debris[d]; D.t -= dt;
    if (!D.rest) { D.vy -= 20 * dt; D.o.position.x += D.vx * dt; D.o.position.y += D.vy * dt; D.o.position.z += D.vz * dt; D.o.rotation.x += D.wx * dt; D.o.rotation.z += D.wz * dt; if (D.o.position.y < 0.1) { D.o.position.y = 0.1; D.vy *= -0.3; D.vx *= 0.6; D.vz *= 0.6; D.wx *= 0.5; D.wz *= 0.5; if (Math.abs(D.vy) < 1) D.rest = true; } }
    if (D.t < 1) D.o.scale.setScalar(Math.max(0.01, D.t));
    if (D.t <= 0) { this.sc.remove(D.o); if (D.own) D.own.forEach(function (gg) { gg.dispose(); }); this.debris.splice(d, 1); }
  }
};
RFx.prototype.flingPieces = function (pieces, body, car) {
  body.updateMatrixWorld(true);
  var g = new THREE.Group(), bb = new THREE.Box3(), c = new THREE.Vector3();
  pieces.forEach(function (m) { m.geometry.computeBoundingBox(); bb.union(m.geometry.boundingBox); });
  bb.getCenter(c); pieces.forEach(function (m) { m.geometry.translate(-c.x, -c.y, -c.z); m.castShadow = true; g.add(m); });
  body.matrixWorld.decompose(g.position, g.quaternion, g.scale); g.position.copy(c.applyMatrix4(body.matrixWorld));
  this.sc.add(g);
  this.debris.push({ o: g, vx: (car.vx || 0) * 0.6 + rnd(-4, 4), vy: rnd(4, 8), vz: (car.vz || 0) * 0.6 + rnd(-4, 4), wx: rnd(-9, 9), wz: rnd(-9, 9), t: 9, own: pieces.map(function (m) { return m.geometry; }) });
};
RFx.prototype.fling = function (src, car) {
  src.updateMatrixWorld(true);
  var o = src.clone(); src.matrixWorld.decompose(o.position, o.quaternion, o.scale); this.sc.add(o);
  this.debris.push({ o: o, vx: (car.vx || 0) * 0.6 + rnd(-4, 4), vy: rnd(4, 8), vz: (car.vz || 0) * 0.6 + rnd(-4, 4), wx: rnd(-9, 9), wz: rnd(-9, 9), t: 9 });
  src.visible = false;
};
}
