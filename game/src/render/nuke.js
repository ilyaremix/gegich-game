// Ядерка (этап 4.3): огненный шар, гриб (ножка, шапка с закручивающимся краем, «юбка» конденсата), ударная волна
// по земле, оболочка конденсата (облако Вильсона), выжженный круг. Всё - шейдеры поверх общих геометрий, материалы
// создаются один раз при загрузке (прогрев шейдеров - на экране загрузки). Пыльная стена, пожары и обломки -
// GPU-частицы (particles.js), их запускает game.js. Время - время гонки (в замедлении всё медленнее).
import * as THREE from 'three';
import { hyp } from '../core/fmath.js'; // 14: быстрый корень вместо Math.hypot

const NOISE = /* glsl */`
vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 permute(vec4 x) { return mod289(((x * 34.0) + 1.0) * x); }
vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }
float snoise(vec3 v) {
  const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0); const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i = floor(v + dot(v, C.yyy)); vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz); vec3 l = 1.0 - g; vec3 i1 = min(g.xyz, l.zxy); vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx; vec3 x2 = x0 - i2 + C.yyy; vec3 x3 = x0 - D.yyy;
  i = mod289(i);
  vec4 p = permute(permute(permute(i.z + vec4(0.0, i1.z, i2.z, 1.0)) + i.y + vec4(0.0, i1.y, i2.y, 1.0)) + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  float n_ = 0.142857142857; vec3 ns = n_ * D.wyz - D.xzx;
  vec4 j = p - 49.0 * floor(p * ns.z * ns.z); vec4 x_ = floor(j * ns.z); vec4 y_ = floor(j - 7.0 * x_);
  vec4 x = x_ * ns.x + ns.yyyy; vec4 y = y_ * ns.x + ns.yyyy; vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy); vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0) * 2.0 + 1.0; vec4 s1 = floor(b1) * 2.0 + 1.0; vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy; vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x); vec3 p1 = vec3(a0.zw, h.y); vec3 p2 = vec3(a1.xy, h.z); vec3 p3 = vec3(a1.zw, h.w);
  vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0); m = m * m;
  return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
}
float fbm3(vec3 p) { return snoise(p) * 0.58 + snoise(p * 2.07 + 7.1) * 0.29 + snoise(p * 4.13 + 3.3) * 0.13; }
// жар 0..1 -> цвет (линейный, с запасом яркости для bloom): белый, жёлтый, оранжевый, красный, тёмный
vec3 heatCol(float h) {
  vec3 c = mix(vec3(0.25, 0.04, 0.02), vec3(1.0, 0.28, 0.05), smoothstep(0.15, 0.45, h));
  c = mix(c, vec3(1.0, 0.62, 0.18), smoothstep(0.45, 0.7, h));
  c = mix(c, vec3(1.0, 0.95, 0.8), smoothstep(0.72, 0.95, h));
  return c * (0.5 + h * h * 7.0);
}`;

// огненный шар / шапка гриба / ножка: смещение вершин шумом, жар и дым во фрагменте
const PLASMA_V = /* glsl */`
#include <common>
#include <fog_pars_vertex>
uniform float uT; uniform float uAmp; uniform float uScroll; uniform float uSeed; uniform float uRoll;
varying vec3 vN; varying vec3 vV; varying float vNz; varying float vH;
${NOISE}
void main() {
  vec3 n = normalize(position + vec3(0.0, 1e-4, 0.0));
  float nz = fbm3(position * 1.6 + vec3(uSeed, uSeed * 0.7 - uT * uScroll, 0.0));
  vec3 p = position * (1.0 + nz * uAmp);
  // край шапки закручивается вниз и внутрь (вихрь), нижняя сторона поджимается
  float rim = smoothstep(0.55, 0.0, abs(n.y)), und = smoothstep(0.1, -0.7, n.y);
  p.y -= uRoll * (rim * 0.35 - und * 0.45);
  p.xz *= 1.0 - uRoll * und * 0.35;
  vNz = nz; vH = n.y;
  vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
  vN = normalize(normalMatrix * normalize(n + vec3(0.0, 0.0, 0.0) + n * nz * uAmp * 2.0));
  vV = -mvPosition.xyz;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;
const PLASMA_F = /* glsl */`
#include <common>
#include <fog_pars_fragment>
uniform float uHeat; uniform float uAlpha; uniform float uUnder; uniform float uSmoke; uniform vec3 uTint;
varying vec3 vN; varying vec3 vV; varying float vNz; varying float vH;
${NOISE}
void main() {
  vec3 N = normalize(vN), V = normalize(vV); float fr = clamp(dot(N, V), 0.0, 1.0);
  // жар: в середине и в «ямах» шума горячее, к краям и со временем остывает
  float h = clamp(uHeat * (0.55 + 0.75 * fr * fr) + (vNz * 0.5) * uHeat - (1.0 - fr) * 0.25, 0.0, 1.0);
  vec3 fire = heatCol(h);
  // дым: сверху подсвечен небом и фонарями, снизу - заревом
  vec3 smoke = uTint * (0.45 + 0.35 * (vH * 0.5 + 0.5) + vNz * 0.25);
  smoke += vec3(1.0, 0.35, 0.08) * uUnder * smoothstep(0.2, -0.8, vH) * (0.8 + vNz);
  vec3 col = mix(fire, smoke, clamp(uSmoke, 0.0, 1.0) * (1.0 - h * 0.6)) + fire * (1.0 - uSmoke) * 0.2;
  float a = uAlpha * smoothstep(0.0, 0.35, fr + vNz * 0.2);
  gl_FragColor = vec4(col, a);
  #include <fog_fragment>
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

// кольцо ударной волны по земле и оболочка конденсата: складываются со светом
const GLOW_V = /* glsl */`
#include <common>
varying vec3 vN; varying vec3 vV; varying vec2 vUv;
void main() { vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`;
const RING_F = /* glsl */`
uniform float uA; uniform vec3 uCol; uniform sampler2D uNoise; uniform float uT;
varying vec3 vN; varying vec3 vV; varying vec2 vUv;
void main() {
  // кольцо: uv.x 0..1 - изнутри наружу (RingGeometry с uv по радиусу), край рваный
  float r = vUv.x, n = texture2D(uNoise, vec2(vUv.y * 3.0, uT * 0.2)).g;
  float a = smoothstep(0.0, 0.55, r) * smoothstep(1.0, 0.75, r) * (0.65 + n * 0.7) * uA;
  gl_FragColor = vec4(uCol * a, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const SHELL_F = /* glsl */`
uniform float uA; uniform vec3 uCol;
varying vec3 vN; varying vec3 vV; varying vec2 vUv;
void main() {
  float fr = 1.0 - abs(dot(normalize(vN), normalize(vV)));
  float a = pow(fr, 3.0) * uA;
  gl_FragColor = vec4(uCol * a, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const SCORCH_F = /* glsl */`
#include <common>
#include <fog_pars_fragment>
uniform float uA; uniform sampler2D uNoise; uniform float uGlow;
varying vec2 vUv;
void main() {
  vec2 q = vUv - 0.5; float r = length(q) * 2.0, n = texture2D(uNoise, vUv * 1.7).g;
  float a = smoothstep(1.0, 0.45, r + (n - 0.5) * 0.5) * uA;
  vec3 col = vec3(0.025, 0.02, 0.018) + vec3(1.0, 0.3, 0.05) * uGlow * smoothstep(0.75, 0.0, r + n * 0.4) * (0.5 + n);
  gl_FragColor = vec4(col, a);
  #include <fog_fragment>
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const SCORCH_V = /* glsl */`
#include <common>
#include <fog_pars_vertex>
varying vec2 vUv;
void main() { vUv = uv; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;

function plasma(seed, tint, side) {
  const m = new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
      uT: { value: 0 }, uAmp: { value: 0.25 }, uScroll: { value: 0.3 }, uSeed: { value: seed }, uRoll: { value: 0 },
      uHeat: { value: 1 }, uAlpha: { value: 1 }, uUnder: { value: 0 }, uSmoke: { value: 0 }, uTint: { value: new THREE.Color(tint) },
    }]), vertexShader: PLASMA_V, fragmentShader: PLASMA_F, transparent: true, depthWrite: false, fog: true, side: side || THREE.FrontSide,
  });
  return m;
}
function glowMat(frag, noise, col) {
  return new THREE.ShaderMaterial({
    uniforms: { uA: { value: 0 }, uCol: { value: new THREE.Color(col) }, uNoise: { value: noise }, uT: { value: 0 } },
    vertexShader: GLOW_V, fragmentShader: frag, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  });
}
const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Одна ядерка (набор мешей). Шесть материалов, геометрии общие. */
class Blast {
  constructor(G, noise) {
    this.g = new THREE.Group(); this.g.visible = false; this.g.userData.dyn = true; this.on = false; this.t = 0;
    this.ball = new THREE.Mesh(G.ball, plasma(1.7, '#3a302b'));
    this.stem = new THREE.Mesh(G.stem, plasma(5.3, '#3b322d', THREE.DoubleSide)); this.stem.material.uniforms.uAmp.value = 0.35; this.stem.material.uniforms.uScroll.value = 0.9;
    this.skirt = new THREE.Mesh(G.skirt, plasma(9.1, '#9a9390')); this.skirt.material.uniforms.uAmp.value = 0.4;
    this.ring = new THREE.Mesh(G.ring, glowMat(RING_F, noise, '#ffd9a0')); this.ring.rotation.x = -Math.PI / 2;
    this.shell = new THREE.Mesh(G.shell, glowMat(SHELL_F, noise, '#fff6e8'));
    this.scorch = new THREE.Mesh(G.disc, new THREE.ShaderMaterial({ uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uA: { value: 0 }, uNoise: { value: noise }, uGlow: { value: 0 } }]), vertexShader: SCORCH_V, fragmentShader: SCORCH_F, transparent: true, depthWrite: false, fog: true, polygonOffset: true, polygonOffsetFactor: -2 }));
    this.scorch.rotation.x = -Math.PI / 2; this.scorch.material.uniforms.uNoise.value = noise;
    [this.ball, this.stem, this.skirt, this.ring, this.shell, this.scorch].forEach((m) => { m.frustumCulled = false; this.g.add(m); });
    this.ball.renderOrder = 5; this.stem.renderOrder = 4; this.skirt.renderOrder = 6; this.ring.renderOrder = 7; this.shell.renderOrder = 8; this.scorch.renderOrder = 1;
  }
  start(x, y, z) { this.on = true; this.t = 0; this.x = x; this.y = y; this.z = z; this.g.visible = true; this.update(0); }
  stop() { this.on = false; this.g.visible = false; }
  /** t - секунды после взрыва */
  update(dt) {
    if (!this.on) return;
    const t = (this.t += dt), x = this.x, y = this.y, z = this.z;
    // огненный шар: за 0,3 с до 20 м, потом поднимается и становится шапкой гриба (~95 м за 7 с), сплющивается
    const grow = 1 - Math.exp(-t * 6), rise = sm(0.35, 7.5, t), cool = sm(0.1, 6, t), smoke = sm(1.2, 9, t);
    const R = 6 + 16 * grow + 12 * rise, cy = y + 6 + 18 * grow + 72 * rise;
    const fl = 1 - 0.42 * sm(0.6, 5, t), wide = 1 + 0.35 * sm(0.6, 5, t);
    const fade = 1 - sm(26, 40, t);
    this.ball.position.set(x, cy, z); this.ball.scale.set(R * wide, R * fl, R * wide);
    let u = this.ball.material.uniforms; u.uT.value = t; u.uHeat.value = 1 - cool * 0.82; u.uSmoke.value = smoke; u.uUnder.value = 0.9 * (1 - sm(5, 22, t)) * sm(0.5, 2, t);
    u.uRoll.value = 0.75 * sm(0.8, 6, t); u.uAlpha.value = fade * (0.92 + 0.08 * (1 - cool)); u.uAmp.value = 0.18 + 0.12 * rise;
    // ножка: от земли до шапки, снизу шире, шум ползёт вверх
    const sh = Math.max(0.01, cy - y - R * fl * 0.55), sr = 4 + 6 * sm(0.4, 4, t);
    this.stem.visible = t > 0.4; this.stem.position.set(x, y, z); this.stem.scale.set(sr, sh, sr);
    u = this.stem.material.uniforms; u.uT.value = t; u.uHeat.value = 0.75 * (1 - sm(0.5, 7, t)); u.uSmoke.value = sm(0.6, 6, t); u.uUnder.value = 0.4 * (1 - sm(4, 16, t));
    u.uAlpha.value = fade * sm(0.4, 1.4, t) * 0.95;
    // «юбка» конденсата вокруг ножки на середине высоты: 2-9 с
    const sk = sm(1.6, 3.2, t) * (1 - sm(7, 11, t));
    this.skirt.visible = sk > 0.01; this.skirt.position.set(x, y + sh * 0.55, z); this.skirt.scale.set(sr * 2.6 + 6, 3 + sr * 0.3, sr * 2.6 + 6);
    u = this.skirt.material.uniforms; u.uT.value = t; u.uHeat.value = 0; u.uSmoke.value = 1; u.uAlpha.value = sk * 0.55;
    // ударная волна по земле: 120 м/с, гаснет за 1,6 с
    const rr = 6 + 125 * t, ra = Math.max(0, 1 - t / 1.6);
    this.ring.visible = ra > 0; this.ring.position.set(x, y + 0.6, z); this.ring.scale.setScalar(rr);
    u = this.ring.material.uniforms; u.uA.value = ra * ra * 1.6; u.uT.value = t;
    // оболочка конденсата: быстрая полупрозрачная сфера в первые 0,7 с
    const sa = Math.max(0, 1 - t / 0.7);
    this.shell.visible = sa > 0; this.shell.position.set(x, y + 4, z); this.shell.scale.setScalar(10 + 170 * t);
    this.shell.material.uniforms.uA.value = sa * sa * 0.9;
    // выжженный круг: тлеет оранжевым первые 8 с, гаснет к 40 с
    this.scorch.position.set(x, y + 0.08, z); this.scorch.scale.setScalar(52);
    u = this.scorch.material.uniforms; u.uA.value = 0.85 * (1 - sm(32, 42, t)); u.uGlow.value = 1.2 * (1 - sm(2, 9, t));
    if (t > 42) this.stop();
  }
}

/** Все ядерки гонки: две заготовки (две ядерки разом - уже редкость), создаются при загрузке. */
export class NukeFx {
  constructor(scene, noise) {
    const G = {
      ball: new THREE.IcosahedronGeometry(1, 4), stem: new THREE.CylinderGeometry(0.75, 1.15, 1, 28, 18, true).translate(0, 0.5, 0),
      skirt: new THREE.TorusGeometry(1, 0.34, 12, 40).rotateX(Math.PI / 2), ring: new THREE.RingGeometry(0.86, 1, 96, 1),
      shell: new THREE.SphereGeometry(1, 40, 20), disc: new THREE.CircleGeometry(1, 48),
    };
    // uv кольца: x - доля радиуса изнутри наружу, y - угол (для рваного края)
    const rp = G.ring.attributes.position, ru = G.ring.attributes.uv;
    for (let i = 0; i < rp.count; i++) { const px = rp.getX(i), py = rp.getY(i), r = hyp(px, py); ru.setXY(i, (r - 0.86) / 0.14, (Math.atan2(py, px) / 6.2832 + 0.5)); }
    this.list = [new Blast(G, noise), new Blast(G, noise)];
    this.group = new THREE.Group(); this.group.userData.dyn = true; this.list.forEach((b) => this.group.add(b.g));
    scene.add(this.group);
  }
  /** взрыв в (x, y, z): берёт свободную заготовку (или самую старую) */
  boom(x, y, z) {
    let b = this.list.find((q) => !q.on); if (!b) b = this.list.reduce((a, q) => (q.t > a.t ? q : a));
    b.start(x, y, z); return b;
  }
  update(dt) { this.list.forEach((b) => b.update(dt)); }
  /** все заготовки видимы на время прогрева шейдеров (precompile), потом снова скрыты */
  warm(on) {
    this.list.forEach((b) => {
      if (b.on) return;
      b.g.visible = on;
      if (on) b.g.children.forEach((m) => { m.visible = true; m.position.set(0, -300, 0); m.scale.setScalar(1); });
    });
  }
  reset() { this.list.forEach((b) => b.stop()); }
}
