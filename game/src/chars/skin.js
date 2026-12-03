// Кожа людей (этап 9.3): фотореалистичный материал для героев (модели Rocketbox) и кистей от 1-го лица.
//  - skinDetail(renderer, size): карта микрорельефа кожи, рисуется на видеокарте один раз при загрузке (файла нет):
//    поры двух размеров, сетка мелких складок («ромбики» кожи), неровность; RG - нормаль, B - шероховатость, A - впадины.
//    Бесшовная (ячейки по модулю периода), с мипами - вдали поры гаснут сами. Высоко/Ультра 2048, Средне 1024.
//  - skinPatch(shader, U, o): MeshPhysicalMaterial -> кожа: поры наносятся по трём осям в позе покоя (не плывут при анимации),
//    шероховатость 0,45, лёгкий лак (clearcoat 0,25 / 0,35) - влажный блеск, тёплый подповерхностный sheen (0,4, #ff9977);
//    волосы - анизотропный блик, снаряжение и металл - металл с усиленным отражением окружения (x1,5 к envMapIntensity).
//    Класс материала берётся из альфы цветового атласа (rocketbox.py): 255 ткань, 230 кожа, 205 металл, <= 180 волосы;
//    у кистей (o.all) - всё кожа, ногти и костяшки - из атрибутов aNail/aKn (fphand.js).
//  - Кинематографичный свет на людях без новых источников (новые лампы пересобрали бы все шейдеры): заполняющий (поднимает
//    тени - лицо и суставы не уходят в чёрное), тёплый контровой по контуру (rim) и мягкое «подповерхностное» свечение края кожи.
//    Ключевой свет - фонари и луна сцены. Цвета и силы - uniforms в SKIN (game.js меняет по погоде).
import * as THREE from 'three';

export const SKIN = {
  uSkD: { value: null },                       // карта микрорельефа
  uSkS: { value: 1 / 0.06 },                   // повторов на метр (плитка 6 см)
  uSkN: { value: 0.55 },                       // сила пор
  uRimC: { value: new THREE.Color(1.0, 0.62, 0.36).multiplyScalar(0.55) }, // контровой (тёплый натрий фонарей)
  uFillC: { value: new THREE.Color(0.55, 0.62, 0.78).multiplyScalar(0.10) }, // заполняющий (холодный от неба)
  uSssC: { value: new THREE.Color(0.85, 0.28, 0.16) },    // цвет света, прошедшего под кожей
};

const DETAIL_FRAG = /* glsl */`
precision highp float;
varying vec2 vUv;
uniform float uPx;
vec2 h2(vec2 p) { p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3))); return fract(sin(p) * 43758.5453); }
float h1(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 45758.5453); }
// Ворони с периодом N ячеек (бесшовно): x - до ближайшей точки, y - до второй
vec2 wor(vec2 t, float N, float sd) {
  vec2 p = t * N, i = floor(p), f = fract(p); float d1 = 9.0, d2 = 9.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 c = i + vec2(float(x), float(y)), o = h2(mod(c, N) + sd);
    float d = length(vec2(float(x), float(y)) + o - f);
    if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
  }
  return vec2(d1, d2);
}
float vnoise(vec2 t, float N) {
  vec2 p = t * N, i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  float a = h1(mod(i, N)), b = h1(mod(i + vec2(1, 0), N)), c = h1(mod(i + vec2(0, 1), N)), d = h1(mod(i + vec2(1, 1), N));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}
// высота кожи и впадины (cav: 1 - ровно, 0 - пора/складка)
vec2 skinH(vec2 t) {
  vec2 a = wor(t, 88.0, 3.1), b = wor(t + 0.37, 150.0, 7.7), c = wor(t + 0.11, 26.0, 1.9), d = wor(t + 0.53, 52.0, 5.3);
  float pa = 1.0 - smoothstep(0.0, 0.2, a.x), pb = 1.0 - smoothstep(0.0, 0.16, b.x);
  pa *= step(0.35, h1(floor(mod((t * 88.0), 88.0)) + 0.5));        // не в каждой ячейке пора
  float ca = 1.0 - smoothstep(0.0, 0.085, c.y - c.x), cb = 1.0 - smoothstep(0.0, 0.07, d.y - d.x);
  float n = vnoise(t, 12.0) * 0.6 + vnoise(t, 40.0) * 0.4;
  float h = 0.55 - 0.42 * pa - 0.22 * pb - 0.2 * ca - 0.1 * cb + 0.12 * (n - 0.5) + 0.06 * (vnoise(t, 6.0) - 0.5);
  return vec2(h, 1.0 - 0.55 * pa - 0.25 * pb - 0.45 * ca - 0.2 * cb);
}
void main() {
  vec2 c = skinH(vUv), x = skinH(vUv + vec2(uPx, 0.0)), y = skinH(vUv + vec2(0.0, uPx));
  vec2 g = vec2(x.x - c.x, y.x - c.x) / uPx * 0.013;                  // наклон (масштаб под плитку 6 см)
  vec3 n = normalize(vec3(-g, 1.0));
  float rough = clamp(0.5 + (0.55 - c.x) * 0.6, 0.0, 1.0);            // во впадинах - матовее
  gl_FragColor = vec4(n.xy * 0.5 + 0.5, rough, clamp(c.y, 0.0, 1.0));
}`;

/** карта микрорельефа кожи (один раз). Без float-буферов не нужна - формат RGBA8. */
export function skinDetail(renderer, size) {
  if (SKIN.uSkD.value) return SKIN.uSkD.value;
  const rt = new THREE.WebGLRenderTarget(size, size, {
    generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter,
    wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, depthBuffer: false,
  });
  rt.texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const mat = new THREE.ShaderMaterial({
    uniforms: { uPx: { value: 1 / size } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: DETAIL_FRAG, depthTest: false, depthWrite: false,
  });
  const sc = new THREE.Scene(), cam = new THREE.Camera(), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
  q.frustumCulled = false; sc.add(q);
  const prev = renderer.getRenderTarget(), ac = renderer.autoClear; renderer.autoClear = true;
  renderer.setRenderTarget(rt); renderer.render(sc, cam); renderer.setRenderTarget(prev); renderer.autoClear = ac;
  mat.dispose(); q.geometry.dispose();
  SKIN.uSkD.value = rt.texture; SKIN.rt = rt;
  return rt.texture;
}

// ---- общие куски шейдера ----
const VERT_PARS = 'varying vec3 vSkP;\nvarying vec3 vSkN;\n';
const VERT_MAIN = 'vSkP = position; vSkN = normal;\n';
const FRAG_PARS = /* glsl */`
varying vec3 vSkP;
varying vec3 vSkN;
uniform sampler2D uSkD;
uniform float uSkS, uSkN;
uniform vec3 uRimC, uFillC, uSssC;
float skK = 0.0, hairK = 0.0, metK = 0.0, skCav = 1.0;
// касательный базис по производным экрана для произвольной 2D-развёртки (как getTangentFrame)
mat3 skTBN(vec3 p, vec3 N, vec2 uv) {
  vec3 q0 = dFdx(p), q1 = dFdy(p); vec2 s0 = dFdx(uv), s1 = dFdy(uv);
  vec3 q1p = cross(q1, N), q0p = cross(N, q0);
  vec3 T = q1p * s0.x + q0p * s1.x, B = q1p * s0.y + q0p * s1.y;
  float det = max(dot(T, T), dot(B, B)); float sc = det == 0.0 ? 0.0 : inversesqrt(det);
  return mat3(T * sc, B * sc, N);
}
`;
// поры по трём осям в позе покоя: сдвиг нормали + впадины
const FRAG_DETAIL = /* glsl */`
if ( skK > 0.01 ) {
  vec3 bn = abs( normalize( vSkN ) ); bn = pow( bn, vec3( 4.0 ) ); bn /= ( bn.x + bn.y + bn.z + 1e-5 );
  vec3 p = vSkP * uSkS;
  vec4 dx = texture2D( uSkD, p.zy ), dy = texture2D( uSkD, p.xz ), dz = texture2D( uSkD, p.xy );
  vec3 nd = vec3( 0.0 );
  nd += bn.x * ( skTBN( - vViewPosition, normal, p.zy ) * vec3( dx.xy * 2.0 - 1.0, 0.0 ) );
  nd += bn.y * ( skTBN( - vViewPosition, normal, p.xz ) * vec3( dy.xy * 2.0 - 1.0, 0.0 ) );
  nd += bn.z * ( skTBN( - vViewPosition, normal, p.xy ) * vec3( dz.xy * 2.0 - 1.0, 0.0 ) );
  normal = normalize( normal + nd * uSkN * skK * SK_EXTRA );
  vec4 dd = dx * bn.x + dy * bn.y + dz * bn.z;
  skCav = mix( 1.0, dd.a, skK );
  roughnessFactor = mix( roughnessFactor, 0.4 + dd.b * 0.14, skK );
  diffuseColor.rgb *= mix( 1.0, 0.82 + 0.18 * dd.a, skK );
}
roughnessFactor = mix( roughnessFactor, 0.58, hairK );
roughnessFactor = mix( roughnessFactor, roughnessFactor * 0.55, metK );
metalnessFactor = max( metalnessFactor, 0.85 * metK );
`;
const FRAG_PHYS = /* glsl */`
#ifdef USE_CLEARCOAT
material.clearcoat = 0.25 * skK;
material.clearcoatRoughness = min( 0.35 + geometryRoughness, 1.0 );
#endif
#ifdef USE_SHEEN
material.sheenColor *= skK;
#endif
#ifdef USE_ANISOTROPY
material.anisotropy *= hairK;
material.alphaT = mix( pow2( material.roughness ), 1.0, pow2( material.anisotropy ) );
#endif
`;
// после окружения: металл и снаряжение отражают сильнее; заполняющий свет поднимает тени (без чёрных провалов на лице)
const FRAG_MAPS = /* glsl */`
#if defined( RE_IndirectSpecular )
radiance *= 1.0 + 1.15 * metK;
#endif
irradiance += uFillC * ( 0.6 + 0.4 * skCav );
`;
// контровой тёплый по контуру + подповерхностное свечение края кожи
const FRAG_RIM = /* glsl */`
{
  vec3 vd = normalize( vViewPosition );
  float nv = saturate( dot( normal, vd ) ), rim = pow( 1.0 - nv, 3.0 );
  float up = 0.45 + 0.55 * saturate( normal.y * 0.7 + 0.3 );
  reflectedLight.directSpecular += uRimC * rim * up * ( 0.35 + 0.65 * skK ) * skCav * ( 1.0 - 0.92 * hairK );
  reflectedLight.directDiffuse += uSssC * diffuseColor.rgb * pow( 1.0 - nv, 2.0 ) * 0.22 * skK * ( uRimC.r + uFillC.r * 3.0 );
}
`;

/**
 * Встроить кожу в шейдер MeshPhysicalMaterial.
 * o.cls - класс из альфы карты цвета (герои Rocketbox); o.all - всё кожа (кисти), o.nail - атрибуты aNail/aKn.
 */
export function skinPatch(sh, o) {
  for (const k of ['uSkD', 'uSkS', 'uSkN', 'uRimC', 'uFillC', 'uSssC']) sh.uniforms[k] = SKIN[k];
  if (o.uSkS) sh.uniforms.uSkS = o.uSkS;
  let vp = VERT_PARS, vm = VERT_MAIN;
  if (o.nail) { vp += 'attribute float aNail;\nattribute float aKn;\nvarying float vNail;\nvarying float vKn;\n'; vm += 'vNail = aNail; vKn = aKn;\n'; }
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + vp)
    .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + vm);
  let cls = '';
  if (o.all) cls = 'skK = 1.0;';
  else if (o.cls) cls = `{ float a = diffuseColor.a; skK = smoothstep( 0.86, 0.88, a ) * ( 1.0 - smoothstep( 0.94, 0.96, a ) );
    metK = smoothstep( 0.77, 0.79, a ) * ( 1.0 - smoothstep( 0.85, 0.87, a ) ); hairK = 1.0 - smoothstep( 0.74, 0.76, a ); }`;
  let nail = '';
  if (o.nail) nail = `{ float nl = smoothstep( 0.15, 0.75, vNail );
    vec3 nc = diffuseColor.rgb * vec3( 1.28, 1.02, 1.0 ) + vec3( 0.035, 0.02, 0.02 );           // ноготь: светлее и розовее кожи
    diffuseColor.rgb = mix( diffuseColor.rgb, nc, nl );
    diffuseColor.rgb *= mix( vec3( 1.0 ), vec3( 1.1, 0.9, 0.86 ), vKn * 0.8 );          // костяшки краснее
    skK = 1.0 - nl * 0.75; }`;
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + FRAG_PARS + (o.nail ? 'varying float vNail;\nvarying float vKn;\n' : ''))
    .replace('#include <alphatest_fragment>', '#include <alphatest_fragment>\n' + cls + '\n' + nail)
    .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n' + FRAG_PHYS + (o.nail ? `
#ifdef USE_CLEARCOAT
material.clearcoat = max( material.clearcoat, 0.9 * smoothstep( 0.15, 0.75, vNail ) ); material.clearcoatRoughness = mix( material.clearcoatRoughness, 0.08, smoothstep( 0.15, 0.75, vNail ) );
#endif` : ''))
    .replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\n' + FRAG_MAPS)
    .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + FRAG_RIM);
  // поры - после карт нормалей (у героев - упакованная карта, у кистей - своих карт нет)
  const det = FRAG_DETAIL.replace('SK_EXTRA', o.nail ? '( 1.0 + 1.2 * vKn ) * ( 1.0 - 0.9 * smoothstep( 0.15, 0.75, vNail ) )' : '1.0');
  if (sh.fragmentShader.includes('// SKN')) sh.fragmentShader = sh.fragmentShader.replace('// SKN', det);
  else sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + det);
}

/** параметры физического материала кожи (sheen, clearcoat, анизотропия волос) */
export function skinPhys(m, hair) {
  m.sheen = 0.4; m.sheenColor = new THREE.Color(0xff9977).multiplyScalar(0.4); m.sheenRoughness = 0.5;
  m.clearcoat = 0.25; m.clearcoatRoughness = 0.35;
  if (hair && SKIN.aniso) { m.anisotropy = 0.35; m.anisotropyRotation = Math.PI / 2; }
  return m;
}

/** облегчённо для толпы (этап 9.3): классы материала, заполняющий и контровой свет, металл; без пор и лака (люди мелкие на экране) */
export function skinPatchLite(sh) {
  for (const k of ['uRimC', 'uFillC', 'uSssC']) sh.uniforms[k] = SKIN[k];
  sh.fragmentShader = sh.fragmentShader
    .replace('#include <common>', '#include <common>\nuniform vec3 uRimC, uFillC, uSssC;\nfloat skK = 0.0, hairK = 0.0, metK = 0.0, skCav = 1.0;')
    .replace('#include <alphatest_fragment>', `#include <alphatest_fragment>
{ float a = diffuseColor.a; skK = smoothstep( 0.86, 0.88, a ) * ( 1.0 - smoothstep( 0.94, 0.96, a ) );
  metK = smoothstep( 0.77, 0.79, a ) * ( 1.0 - smoothstep( 0.85, 0.87, a ) ); hairK = 1.0 - smoothstep( 0.74, 0.76, a ); }`)
    .replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\n' + FRAG_MAPS)
    .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + FRAG_RIM)
    .replace('// SKN', `roughnessFactor = mix( roughnessFactor, 0.45, skK ); roughnessFactor = mix( roughnessFactor, 0.58, hairK );
roughnessFactor = mix( roughnessFactor, roughnessFactor * 0.55, metK ); metalnessFactor = max( metalnessFactor, 0.85 * metK );`);
}
