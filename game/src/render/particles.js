// GPU-частицы (этап 4.3). Процессор только записывает начальные данные частицы (место, скорость, время рождения,
// срок, цвет, размер) в кольцевой буфер; полёт, сопротивление воздуха, тяжесть или подъём горячего дыма, отскок от земли,
// рост, вращение и затухание считает вершинный шейдер по формулам - по кадру на процессоре ничего не перебирается.
// Пулы: «свет» (искры, огонь, угли, вспышки - складываются, светятся в bloom) и «дым» (дым, пыль, брызги, пар, мгла от колёс -
// с прозрачностью) - по вызову отрисовки на пул. Обломки и гильзы - отдельные экземпляры (Chunks): кувыркаются, отскакивают,
// ложатся на землю и тают - тоже по формулам в шейдере.
import * as THREE from 'three';

/*  вид: [пул (0 - свет, 1 - дым), тяжесть (+ вверх, м/с²), сопротивление (1/с), рост к концу (x размера),
          растяжение по скорости (с), отскок от земли (0/1), облик в шейдере, размер по умолчанию (м), непрозрачность]
    облик: 0 - горячая точка (искра), 1 - пламя, 2 - вспышка, 3 - клуб дыма/пыли, 4 - капли */
const K = {
  spark: [0, -14, 1.1, -0.55, 0.045, 1, 0, 0.16, 1],
  ember: [0, 1.4, 1.4, -0.6, 0.02, 0, 0, 0.1, 1],
  fire: [0, 3.2, 2.2, 1.4, 0, 0, 1, 1.3, 1],
  flash: [0, 0, 0, 1.2, 0, 0, 2, 2.5, 1],
  smoke: [1, 1.5, 1.3, 1.8, 0, 0, 3, 1.8, 0.5],
  dark: [1, 1.9, 1.1, 1.7, 0, 0, 3, 2.0, 0.55],
  steam: [1, 2.3, 1.7, 1.6, 0, 0, 3, 0.55, 0.38],
  dust: [1, 0.25, 2.4, 2.0, 0, 0, 3, 1.5, 0.48],
  splash: [1, -12, 0.45, 1.1, 0.03, 0, 4, 0.32, 0.9],
  spray: [1, -4.5, 2.6, 1.6, 0, 0, 3, 0.8, 0.3],
};
export const KIND_NAMES = Object.keys(K);
const KI = {}; KIND_NAMES.forEach(function (k, i) { KI[k] = i; });
const NK = KIND_NAMES.length;

const VERT = /* glsl */`
#include <common>
#include <fog_pars_vertex>
attribute vec4 aA; // место рождения xyz, время рождения
attribute vec4 aB; // скорость xyz, срок жизни
attribute vec4 aC; // цвет rgb (линейный), размер
attribute vec4 aD; // вид, зерно, высота земли, непрозрачность
uniform float uT; uniform float uPx;
uniform vec4 uK[${NK}]; uniform vec4 uK2[${NK}];
varying vec2 vUv; varying vec4 vC; varying vec3 vF; varying float vY; // vF: доля жизни, зерно, облик; vY - высота точки в кадре частицы
void main() {
  float age = uT - aA.w, life = aB.w;
  int k = int(aD.x + 0.5);
  if (age < 0.0 || age > life) { gl_Position = vec4(0.0, 0.0, 2.0, 0.0); vC = vec4(0.0); return; }
  vec4 P = uK[k], Q = uK2[k]; // P: тяжесть, сопротивление, рост, растяжение; Q: отскок, облик, непрозрачность
  float f = age / life, dr = P.y;
  float e = exp(-dr * age), m = dr > 0.001 ? (1.0 - e) / dr : age;
  float gm = dr > 0.001 ? (age - m) / dr : 0.5 * age * age;
  vec3 p = aA.xyz + aB.xyz * m; p.y += P.x * gm;
  if (Q.x > 0.5 && p.y < aD.z) p.y = aD.z + (aD.z - p.y) * 0.22; // отскок: зеркало ниже земли, гаснет
  vec3 vel = aB.xyz * e + vec3(0.0, P.x * m, 0.0);
  float size = aC.w * max(0.05, 1.0 + P.z * f);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  // клубы придвигаются к камере на половину размера: не режутся о землю и стены прямыми краями (размер на экране тот же)
  if (P.w <= 0.0) { float z0 = -mv.z, z1 = max(0.35, z0 - size * 0.5); mv.xyz *= z1 / max(z0, 1e-3); size *= z1 / max(z0, 1e-3); }
  vec2 c = position.xy; vY = c.y + 0.5;
  if (P.w > 0.0) {
    // искры и капли тянутся вдоль скорости (на экране)
    vec3 vv = mat3(modelViewMatrix) * vel; vec2 d = vv.xy; float l = length(d);
    vec2 dir = l > 1e-3 ? d / l : vec2(0.0, 1.0);
    vec2 side = vec2(-dir.y, dir.x);
    float len = size + l * P.w;
    mv.xy += dir * c.y * len + side * c.x * size;
  } else {
    float a = aD.y * 6.2832 + age * (aD.y - 0.5) * 0.9; float ca = cos(a), sa = sin(a);
    vec2 rc = vec2(ca * c.x - sa * c.y, sa * c.x + ca * c.y); vY = rc.y + 0.5;
    mv.xy += rc * size;
  }
  gl_Position = projectionMatrix * mv;
  // ближе 1,5 м к камере - растворяется (не заслоняет весь экран)
  float near = smoothstep(0.6, 2.2, -mv.z);
  vUv = c + 0.5; vC = vec4(aC.rgb, aD.w * near * Q.z); vF = vec3(f, aD.y, Q.y);
  vec4 mvPosition = mv;
  #include <fog_vertex>
}`;

const FRAG = /* glsl */`
#include <common>
#include <fog_pars_fragment>
uniform sampler2D uN;
varying vec2 vUv; varying vec4 vC; varying vec3 vF; varying float vY;
void main() {
  if (vC.a <= 0.0) discard;
  float f = vF.x, sd = vF.y; int look = int(vF.z + 0.5);
  vec2 q = vUv - 0.5; float r = length(q) * 2.0;
  if (r > 1.0) discard;
  vec4 col;
  if (look == 0) { // искра: горячая сердцевина
    float a = pow(1.0 - r, 1.6);
    col = vec4(vC.rgb * (3.0 * (1.0 - f * 0.7)), a * (1.0 - f * f));
  } else if (look == 1 || look == 3) { // пламя / клуб: край съеден шумом, шум плывёт
    vec2 nuv = vUv * 0.33 + vec2(sd * 7.1, sd * 3.7 + f * 0.25);
    float n = texture2D(uN, nuv).g, n2 = texture2D(uN, nuv * 2.7 + 0.31).r;
    float shape = smoothstep(1.0, 0.25, r + (n - 0.5) * 0.9 + (n2 - 0.5) * 0.35);
    if (look == 1) {
      // огонь: жёлто-белый жар -> оранжевый -> тёмно-красный -> гаснет (складывается, поэтому неярко)
      vec3 hot = mix(vec3(1.0, 0.8, 0.45) * 1.5, vec3(1.0, 0.42, 0.09), smoothstep(0.0, 0.3, f));
      hot = mix(hot, vec3(0.45, 0.07, 0.02) * 0.7, smoothstep(0.3, 0.8, f));
      float k = (1.0 - smoothstep(0.55, 1.0, f)) * (0.75 + n * 0.5);
      col = vec4(hot * vC.rgb * 1.15 * k, shape * k);
    } else {
      // дым: сверху светлее (свет фонарей и неба), появляется быстро, тает медленно
      float lit = 0.8 + 0.35 * (vUv.y - 0.5) + (n - 0.5) * 0.3;
      float a = shape * smoothstep(0.0, 0.08, f) * (1.0 - smoothstep(0.45, 1.0, f)) * smoothstep(0.0, 0.3, vY); // низ клуба мягкий
      col = vec4(vC.rgb * lit, a);
    }
  } else if (look == 2) { // вспышка: мягкий шар света, быстро гаснет
    float a = (1.0 - r) * (1.0 - r) * (1.0 - f) * (1.0 - f);
    col = vec4(vC.rgb * 2.2 * a, a);
  } else { // капли: светлый центр, блик
    float a = smoothstep(1.0, 0.3, r) * (1.0 - f);
    col = vec4(vC.rgb * (0.8 + 0.6 * (1.0 - r)), a * 0.85);
  }
  col.a *= vC.a;
  gl_FragColor = col;
  #ifdef ADD
    #ifdef USE_FOG
      gl_FragColor *= 1.0 - smoothstep(fogNear, fogFar, vFogDepth); // свет в тумане гаснет, а не сереет
    #endif
  #else
  #include <fog_fragment>
  #endif
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

function quad() {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0]), 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  return g;
}

class Pool {
  constructor(cap, add, noise) {
    const g = quad(); this.cap = cap; this.head = 0; this.lo = cap; this.hi = -1; this.wrap = false;
    this.attr = ['aA', 'aB', 'aC', 'aD'].map(function (n) { const a = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; });
    this.attr[0].array.fill(-1e6); // время рождения в прошлом - все мертвы
    for (let i = 0; i < cap; i++) this.attr[1].array[i * 4 + 3] = 0;
    g.instanceCount = 0; this.g = g; // до первого оборота кольца рисуем только записанное
    const uK = [], uK2 = [];
    KIND_NAMES.forEach(function (n) { const d = K[n]; uK.push(new THREE.Vector4(d[1], d[2], d[3], d[4])); uK2.push(new THREE.Vector4(d[5], d[6], d[8], 0)); });
    this.u = { uT: { value: 0 }, uPx: { value: 1 }, uK: { value: uK }, uK2: { value: uK2 }, uN: { value: noise } };
    const mat = new THREE.ShaderMaterial({
      uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {}]), vertexShader: VERT, fragmentShader: FRAG,
      transparent: true, depthWrite: false, fog: true, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, defines: add ? { ADD: 1 } : {},
    });
    Object.assign(mat.uniforms, this.u);
    this.mesh = new THREE.Mesh(g, mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = add ? 3 : 2;
    this.mesh.userData.dyn = true;
  }
  /** записать одну частицу; возвращает её номер */
  put(t, x, y, z, vx, vy, vz, life, r, gg, b, size, kind, seed, ground, alpha) {
    const i = this.head, o = i * 4, A = this.attr;
    let a = A[0].array; a[o] = x; a[o + 1] = y; a[o + 2] = z; a[o + 3] = t;
    a = A[1].array; a[o] = vx; a[o + 1] = vy; a[o + 2] = vz; a[o + 3] = life;
    a = A[2].array; a[o] = r; a[o + 1] = gg; a[o + 2] = b; a[o + 3] = size;
    a = A[3].array; a[o] = kind; a[o + 1] = seed; a[o + 2] = ground; a[o + 3] = alpha;
    if (i < this.lo) this.lo = i; if (i > this.hi) this.hi = i;
    this.head = (i + 1) % this.cap; if (this.head === 0) this.wrap = true;
    this.g.instanceCount = this.wrap ? this.cap : this.head;
    return i;
  }
  /** выгрузить в видеокарту только записанное за кадр */
  flush() {
    if (this.hi < 0) return;
    const lo = this.lo, n = this.hi - lo + 1;
    this.attr.forEach(function (a) { a.clearUpdateRanges(); a.addUpdateRange(lo * 4, n * 4); a.needsUpdate = true; });
    this.lo = this.cap; this.hi = -1;
  }
}

/* ---------- обломки и гильзы: экземпляры с полётом в шейдере ---------- */
const CHUNK_VERT_PARS = /* glsl */`
attribute vec4 dA; attribute vec4 dB; attribute vec4 dC; attribute vec4 dD;
uniform float uT;
varying vec3 vDC;
mat3 rotAx(vec3 ax, float a) { float s = sin(a), c = cos(a), t = 1.0 - c; return mat3(t*ax.x*ax.x + c, t*ax.x*ax.y + s*ax.z, t*ax.x*ax.z - s*ax.y, t*ax.x*ax.y - s*ax.z, t*ax.y*ax.y + c, t*ax.y*ax.z + s*ax.x, t*ax.x*ax.z + s*ax.y, t*ax.y*ax.z - s*ax.x, t*ax.z*ax.z + c); }
vec3 gP; mat3 gR; float gS;
void chunkPrep() {
  float age = uT - dA.w, life = dB.w, g = 19.0;
  gS = (age < 0.0 || age > life) ? 0.0 : dC.w * smoothstep(life, life - 0.7, age);
  float y0 = dA.y, gy = dD.w + dC.w * 0.55 + 0.012, vy = dB.y; // лежит на земле, а не наполовину в ней
  float t1 = (vy + sqrt(max(0.0, vy * vy + 2.0 * g * max(0.0, y0 - gy)))) / g; // первый удар о землю
  vec3 v = dB.xyz;
  if (age < t1) gP = dA.xyz + v * age + vec3(0.0, -0.5 * g * age * age, 0.0);
  else {
    vec3 p1 = dA.xyz + v * t1; p1.y = gy;
    float vb = max(0.0, -(vy - g * t1)) * 0.32, t2 = 2.0 * vb / g, a = min(age - t1, t2);
    gP = p1 + vec3(v.x * 0.4 * a, vb * a - 0.5 * g * a * a, v.z * 0.4 * a);
    float sl = max(0.0, age - t1 - t2); gP.xz += v.xz * 0.1 * min(sl, 0.4); gP.y = max(gP.y, gy);
  }
  float w = length(dD.xyz); vec3 ax = w > 1e-4 ? dD.xyz / w : vec3(0.0, 1.0, 0.0);
  float spin = w * min(age, t1 + 0.6) + dC.x * 10.0;
  gR = rotAx(ax, spin);
  vDC = dC.rgb;
}`;

class Chunks {
  constructor(geo, cap, pbr, mopt) {
    const g = new THREE.InstancedBufferGeometry(); g.index = geo.index;
    for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]);
    this.cap = cap; this.head = 0; this.lo = cap; this.hi = -1;
    this.attr = ['dA', 'dB', 'dC', 'dD'].map(function (n) { const a = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; });
    this.attr[0].array.fill(-1e6); g.instanceCount = 0; this.g = g; this.wrap = false;
    const mat = pbr ? new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.6, metalness: 0.1 }, mopt)) : new THREE.MeshLambertMaterial({ color: mopt.color, emissive: mopt.emissive || '#000000' });
    const uT = this.uT = { value: 0 };
    mat.onBeforeCompile = function (sh) {
      sh.uniforms.uT = uT;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + CHUNK_VERT_PARS)
        .replace('#include <beginnormal_vertex>', 'chunkPrep();\nvec3 objectNormal = gR * vec3( normal );')
        .replace('#include <begin_vertex>', 'vec3 transformed = gR * (vec3( position ) * gS) + gP;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vDC;')
        .replace('vec4 diffuseColor = vec4( diffuse, opacity );', 'vec4 diffuseColor = vec4( diffuse * vDC, opacity );');
    };
    mat.customProgramCacheKey = function () { return 'chunks'; };
    this.mesh = new THREE.Mesh(g, mat); this.mesh.frustumCulled = false; this.mesh.userData.dyn = true;
  }
  put(t, x, y, z, vx, vy, vz, life, r, gg, b, size, wx, wy, wz, ground) {
    const i = this.head, o = i * 4, A = this.attr;
    let a = A[0].array; a[o] = x; a[o + 1] = y; a[o + 2] = z; a[o + 3] = t;
    a = A[1].array; a[o] = vx; a[o + 1] = vy; a[o + 2] = vz; a[o + 3] = life;
    a = A[2].array; a[o] = r; a[o + 1] = gg; a[o + 2] = b; a[o + 3] = size;
    a = A[3].array; a[o] = wx; a[o + 1] = wy; a[o + 2] = wz; a[o + 3] = ground;
    if (i < this.lo) this.lo = i; if (i > this.hi) this.hi = i;
    this.head = (i + 1) % this.cap; if (this.head === 0) this.wrap = true;
    this.g.instanceCount = this.wrap ? this.cap : this.head;
  }
  flush() {
    if (this.hi < 0) return;
    const lo = this.lo, n = this.hi - lo + 1;
    this.attr.forEach(function (a) { a.clearUpdateRanges(); a.addUpdateRange(lo * 4, n * 4); a.needsUpdate = true; });
    this.lo = this.cap; this.hi = -1;
  }
}

const _c = new THREE.Color(), CC = new Map();
/** цвет в линейные rgb (строка '#ff8800', число или THREE.Color); строки разбираются один раз */
function lin(col) {
  if (col && col.isColor) return _c.copy(col);
  if (col === undefined) col = '#ffffff';
  let c = CC.get(col); if (!c) { c = new THREE.Color(col); if (CC.size < 256) CC.set(col, c); }
  return c;
}

/**
 * Система частиц гонки. opts: scene, noise (текстура шума), cap (частиц в пуле), q (множитель количества по пресету), pbr.
 * Время - своё (update(dt) получает время гонки: в замедлении частицы тоже медленнее).
 */
export class GpuFx {
  constructor(o) {
    this.t = 0; this.q = o.q || 1; this.ground = o.ground || function () { return 0; };
    const cap = o.cap || 1536;
    this.P = [new Pool(cap, true, o.noise), new Pool(cap, false, o.noise)];
    const box = new THREE.BoxGeometry(1, 0.55, 0.8), cas = new THREE.CylinderGeometry(0.5, 0.5, 2.6, 7, 1);
    this.deb = new Chunks(box, o.debris || 256, o.pbr, { color: '#ffffff', roughness: 0.55, metalness: 0.2 });
    this.cas = new Chunks(cas, o.casings || 96, o.pbr, { color: '#ffffff', roughness: 0.32, metalness: 0.6, emissive: '#2a1c06' }); // латунь чуть светится - видно ночью на асфальте
    this.group = new THREE.Group(); this.group.userData.dyn = true;
    this.group.add(this.P[1].mesh, this.P[0].mesh, this.deb.mesh, this.cas.mesh);
    if (o.scene) o.scene.add(this.group);
    this.n = 0; // всего выпущено (для проверок)
  }
  /** одна частица вида kind */
  one(kind, x, y, z, vx, vy, vz, life, col, size, alpha, ground) {
    const d = K[kind] || K.spark, c = lin(col);
    this.P[d[0]].put(this.t, x, y, z, vx, vy, vz, life, c.r, c.g, c.b, size || d[7], KI[kind] !== undefined ? KI[kind] : 0, Math.random(), ground === undefined ? y - 50 : ground, alpha === undefined ? 1 : alpha);
    this.n++;
  }
  /**
   * Облако частиц как раньше (RFx.emit): во все стороны по горизонтали со скоростью spd*(0.3..1), вверх up + до 0.7*spd,
   * плюс скорость носителя (vx, vz). o: size, alpha, spread (разброс места), ground (высота земли для отскока).
   */
  burst(kind, x, y, z, col, n, spd, life, up, vx, vz, o) {
    o = o || {}; const d = K[kind] || K.spark, sz = o.size || d[7], al = o.alpha === undefined ? 1 : o.alpha, sp = o.spread || 0;
    const gy = o.ground !== undefined ? o.ground : (d[5] ? this.ground(x, z, y) : y - 50);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.2832, s = spd * (0.3 + Math.random() * 0.7);
      this.one(kind, x + (Math.random() - 0.5) * sp, y + (Math.random() - 0.5) * sp * 0.5, z + (Math.random() - 0.5) * sp,
        Math.cos(a) * s + (vx || 0), (up || 0) + Math.random() * spd * 0.7, Math.sin(a) * s + (vz || 0),
        life * (0.6 + Math.random() * 0.4), col, sz * (0.7 + Math.random() * 0.6), al, gy);
    }
  }
  /** обломки: n кусков цвета col от (x, y, z), разлёт spd, вверх up; size - размер куска */
  debris(x, y, z, col, n, spd, up, size, vx, vz, life) {
    const c = lin(col), gy = this.ground(x, z, y + 0.5);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.2832, s = spd * (0.3 + Math.random() * 0.7), k = 0.75 + Math.random() * 0.5;
      this.deb.put(this.t, x, y, z, Math.cos(a) * s + (vx || 0), (up || 3) + Math.random() * spd * 0.6, Math.sin(a) * s + (vz || 0), (life || 5) * (0.7 + Math.random() * 0.5),
        c.r * k, c.g * k, c.b * k, (size || 0.12) * (0.5 + Math.random()), (Math.random() - 0.5) * 30, (Math.random() - 0.5) * 30, (Math.random() - 0.5) * 30, gy);
      this.n++;
    }
  }
  /** гильза: вылетает вправо-вверх от затвора (rx, rz - вправо от ствола), крутится, звякает о землю и лежит */
  casing(x, y, z, rx, rz, vx, vz) {
    const s = 2.6 + Math.random() * 1.4, gy = this.ground(x, z, y);
    this.cas.put(this.t, x, y, z, rx * s + (vx || 0) * 0.9 + (Math.random() - 0.5), 2.2 + Math.random() * 1.6, rz * s + (vz || 0) * 0.9 + (Math.random() - 0.5), 4.5,
      0.95, 0.66, 0.24, 0.013, (Math.random() - 0.5) * 40, 25 + Math.random() * 25, (Math.random() - 0.5) * 40, gy);
    this.n++;
  }
  update(dt) {
    this.t += dt;
    const t = this.t;
    this.P.forEach(function (p) { p.u.uT.value = t; p.flush(); });
    this.deb.uT.value = t; this.cas.uT.value = t; this.deb.flush(); this.cas.flush();
  }
}
