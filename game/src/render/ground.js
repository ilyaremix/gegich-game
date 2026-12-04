// Земля, вода, окна и отражения огней (этап 2). Всё процедурное: одна текстура шума 256×256,
// считается при загрузке, узоры (асфальт, лужи, плитка, брусчатка, плиты, гранит) - в шейдере
// по мировым координатам, без UV и без файлов. Только для пресетов с PBR (Средне и выше):
// на Низко остаются старые плоские цвета.
import * as THREE from 'three';
import { mirrorFrag, mirrorUniforms, MIRROR_DECL } from './mirror.js';
import { hyp3 } from '../core/fmath.js'; // 14: быстрый корень вместо Math.hypot

// общие uniform: шум, время (вода, мерцание телевизоров), доля горящих окон
export const GU = { uGN: { value: null }, uTime: { value: 0 }, uLit: { value: 0.46 }, uDry: { value: 0 } }; // uDry (9.5): 1 - сухой дневной асфальт, луж почти нет

function rng(seed) { let s = seed >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }
// бесшовный value noise: N×N, cells ячеек на сторону
function vnoise(N, cells, seed) {
  const r = rng(seed), g = new Float32Array(cells * cells), out = new Float32Array(N * N), k = cells / N;
  for (let i = 0; i < g.length; i++) g[i] = r();
  for (let y = 0; y < N; y++) {
    const fy = y * k, iy = Math.floor(fy), ty = fy - iy, sy = ty * ty * (3 - 2 * ty), y0 = (iy % cells) * cells, y1 = ((iy + 1) % cells) * cells;
    for (let x = 0; x < N; x++) {
      const fx = x * k, ix = Math.floor(fx), tx = fx - ix, sx = tx * tx * (3 - 2 * tx), x0 = ix % cells, x1 = (ix + 1) % cells;
      const a = g[y0 + x0], b = g[y0 + x1], c = g[y1 + x0], d = g[y1 + x1], top = a + (b - a) * sx;
      out[y * N + x] = top + (c + (d - c) * sx - top) * sy;
    }
  }
  return out;
}
function fbm(N, cells, oct, seed) {
  const out = new Float32Array(N * N); let amp = 1, tot = 0;
  for (let o = 0; o < oct; o++) { const n = vnoise(N, cells << o, seed + o * 101); for (let i = 0; i < out.length; i++) out[i] += n[i] * amp; tot += amp; amp *= 0.5; }
  let lo = 1e9, hi = -1e9; for (let i = 0; i < out.length; i++) { lo = Math.min(lo, out[i]); hi = Math.max(hi, out[i]); }
  for (let i = 0; i < out.length; i++) out[i] = (out[i] - lo) / (hi - lo || 1);
  return out;
}

let NOISE = null;
/** RGBA: R - мелкое зерно, G - пятна, B - поле луж, A - «трещины» (гребни шума). */
export function noiseTex(aniso) {
  if (NOISE) return NOISE;
  const N = 256, R = fbm(N, 32, 3, 11), Gc = fbm(N, 8, 3, 23), B = fbm(N, 4, 3, 37), A = fbm(N, 16, 2, 51), w = rng(77);
  const data = new Uint8Array(N * N * 4);
  for (let i = 0; i < N * N; i++) {
    data[i * 4] = Math.round(255 * Math.min(1, R[i] * 0.75 + w() * 0.25));
    data[i * 4 + 1] = Math.round(255 * Gc[i]);
    data[i * 4 + 2] = Math.round(255 * B[i]);
    data[i * 4 + 3] = Math.round(255 * Math.max(0, 1 - Math.abs(A[i] * 2 - 1) * 4));
  }
  const t = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.anisotropy = aniso || 1; t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true;
  GU.uGN.value = NOISE = t;
  return t;
}

let WATERN = null;
/** Нормали воды: бесшовная рябь из шума. */
export function waterNormals() {
  if (WATERN) return WATERN;
  const N = 256, H = fbm(N, 8, 4, 91), data = new Uint8Array(N * N * 4), s = 3.2;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const l = H[y * N + (x + N - 1) % N], r = H[y * N + (x + 1) % N], u = H[((y + N - 1) % N) * N + x], d = H[((y + 1) % N) * N + x];
    let nx = (l - r) * s, ny = (u - d) * s, nz = 1; const il = 1 / hyp3(nx, ny, nz); nx *= il; ny *= il; nz *= il;
    const i = (y * N + x) * 4; data[i] = Math.round((nx * 0.5 + 0.5) * 255); data[i + 1] = Math.round((ny * 0.5 + 0.5) * 255); data[i + 2] = Math.round((nz * 0.5 + 0.5) * 255); data[i + 3] = 255;
  }
  const t = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true;
  return (WATERN = t);
}

const HASH = 'float gH12(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }\n'
  // касательный базис по производным (как getTangentFrame в three): для нормалей по мировым UV на любой грани
  + 'mat3 gTBN(vec3 eye_pos, vec3 surf_norm, vec2 uv) { vec3 q0 = dFdx(eye_pos), q1 = dFdy(eye_pos); vec2 st0 = dFdx(uv), st1 = dFdy(uv);'
  + ' vec3 N = surf_norm, q1perp = cross(q1, N), q0perp = cross(N, q0); vec3 T = q1perp * st0.x + q0perp * st1.x, B = q1perp * st0.y + q0perp * st1.y;'
  + ' float det = max(dot(T, T), dot(B, B)); float sc = det == 0.0 ? 0.0 : inversesqrt(det); return mat3(T * sc, B * sc, N); }\n';
function px1(r, g, b) { const t = new THREE.DataTexture(new Uint8Array([r, g, b, 255]), 1, 1); t.needsUpdate = true; return t; }
const T_WHITE = px1(255, 255, 255), T_FLAT = px1(128, 128, 200);
// uniform каждого материала земли/фасада (своя текстура и масштаб); копии для батчей делят тот же объект
const MU = new WeakMap();
export function matUniforms(m) { return MU.get(m); }
const V_WORLD = `
  vec4 gW = vec4( transformed, 1.0 );
  #ifdef USE_BATCHING
    gW = batchingMatrix * gW;
  #endif
  #ifdef USE_INSTANCING
    gW = instanceMatrix * gW;
  #endif
  gW = modelMatrix * gW; vGW = gW.xyz;`;

// узоры по видам поверхности (uGK): 1 асфальт, 2 разметка, 3 плитка, 4 брусчатка, 5 трава, 6 плиты, 7 грунт, 8 гранит.
// Вид - uniform, а не define: одна шейдерная программа на всю землю (меньше компиляций при загрузке).
const G_COLOR = `
{
  vec4 nF = texture2D( uGN, vGW.xz * 0.09 );
  vec4 nL = texture2D( uGN, vGW.xz * 0.011 + vec2( 0.31, 0.67 ) );
  gGr = nF.r;
  gUVg = ( uGK == 8 ) ? vec2( vGW.x + vGW.z, vGW.y ) * uTS : ( uGK == 9 ? vec2( vCU.x, vCU.y * 0.15 ) * uTS * 2.0 : vGW.xz * uTS );
  bool tx = uTex > 0.5;
  vec3 tA = vec3( 1.0 );
  if ( tx ) {
    // против повторов: цвет - смесь двух масштабов фактуры по крупному шуму, нормаль и шероховатость - основной
    tA = uGK == 3 ? texture2D( uA, gUVg ).rgb : mix( texture2D( uA, gUVg ).rgb, texture2D( uA, gUVg * 0.43 + vec2( 0.37, 0.71 ) ).rgb, smoothstep( 0.3, 0.7, nL.g ) * 0.7 ); // плиты (7.18) - фото со своими швами, второй масштаб дал бы вторую сетку
    gNR = texture2D( uN, gUVg );
  }
  float tR = tx ? ( gNR.b - 0.5 ) * 0.14 : 0.0; // лужи стоят в низинах фактуры - края неровные, по трещинам
  float pf = 1.0, cm = 1.0;
  if ( uGK == 1 ) {
    gWet = tx ? smoothstep( 0.6, 0.635, ( nL.b - uDry * 0.22 ) + ( nF.g - 0.5 ) * 0.1 + tR ) : smoothstep( 0.55, 0.66, ( nL.b - uDry * 0.22 ) + ( nF.g - 0.5 ) * 0.14 );
    float crack = smoothstep( 0.82, 0.96, nF.a ) * ( 1.0 - gWet ) * smoothstep( 0.35, 0.6, nL.g );
    pf = ( 0.72 + 0.52 * nF.r ) * ( 1.0 - 0.45 * crack );
    cm = ( 0.88 + 0.24 * nL.g ) * mix( 1.0, 0.55, gWet ) * mix( 1.0, 0.58, uDry ); // 9.5: днём асфальт тёмно-серый, матовый
    { // 9.5: заплатки - прямоугольники свежего (темнее и ровнее) асфальта, примерно в каждой пятой клетке 9 x 9 м
      vec2 pc = floor( vGW.xz / 9.0 ), f = fract( vGW.xz / 9.0 ); float hp = fract( sin( dot( pc, vec2( 41.7, 289.3 ) ) ) * 43758.5453 );
      if ( hp > 0.8 ) {
        vec2 c = vec2( 0.3 + 0.4 * fract( hp * 13.1 ), 0.3 + 0.4 * fract( hp * 7.3 ) ), hs = vec2( 0.1 + 0.18 * fract( hp * 3.7 ), 0.08 + 0.22 * fract( hp * 5.9 ) );
        vec2 d = abs( f - c ) - hs; float e = max( d.x, d.y ), inP = 1.0 - smoothstep( 0.0, 0.004, e ), seam = smoothstep( 0.006, 0.0, abs( e ) );
        cm *= mix( 1.0, 0.72 + 0.12 * fract( hp * 31.0 ), inP ) * ( 1.0 - 0.35 * seam ); pf *= mix( 1.0, 0.8, inP );
      }
    }
  } else if ( uGK == 2 ) {
    // 7.16: краска потёрта шинами и временем: проплешины до асфальта, трещины, грязь; не стерильно белая
    gWet = smoothstep( 0.55, 0.66, ( nL.b - uDry * 0.22 ) + ( nF.g - 0.5 ) * 0.14 );
    vec4 nW = texture2D( uGN, vGW.xz * 1.4 + 0.5 );
    float wear = smoothstep( 0.6, 0.78, nW.r * 0.75 + nL.g * 0.4 ), crk = smoothstep( 0.88, 0.96, nF.a );
    pf = ( 0.72 + 0.28 * nF.r ) * mix( 1.0, 0.5, smoothstep( 0.4, 0.22, nF.g ) );
    cm = mix( 1.0, 0.3, max( wear * 0.8, crk ) ) * mix( 0.84, 1.0, nW.g ) * mix( 1.0, 0.62, gWet );
  } else if ( uGK == 3 ) {
  if ( tx ) {
    // 7.18: фото плит Poly Haven (granite_tile_04): швы, фаски и рельеф - из самой фотографии и её нормали; у каждой плиты
    // свой тон и пятна, лужи - на части плит, грязь в швах темнее
    vec2 id = floor( gUVg * 5.0 - 0.47 );
    float r3 = gH12( id * 1.7 + 4.1 ), stain = smoothstep( 0.6, 0.85, gH12( id * 0.37 + floor( nL.g * 3.0 ) ) ) * 0.22 + smoothstep( 0.62, 0.86, nF.b ) * 0.18;
    float pud = step( 0.72, r3 ) * smoothstep( 0.45, 0.62, nL.b ) * smoothstep( 0.52, 0.47, gNR.b ) * ( 1.0 - uDry );
    gWet = max( smoothstep( 0.66, 0.7, ( nL.b - uDry * 0.22 ) + tR ) * 0.8, pud );
    pf = ( 0.86 + 0.26 * r3 ) * ( 1.0 - stain );
    cm = ( 0.92 + 0.16 * nL.g ) * mix( 1.0, 0.6, gWet );
    tA *= pf;
  } else {
    // 7.17: петербургские плиты тротуара 1,0 x 0,75 м вперевязку: рельеф швов и фасок, у каждой плиты свой тон и наклон
    // (вода собирается в низком углу), грязь и мох в швах, выбоины; фото-фактура - только мелкое зерно
    vec2 p = vGW.xz / vec2( 1.0, 0.75 ); p.x += 0.5 * mod( floor( p.y ), 2.0 );
    vec2 id = floor( p ), f = fract( p ), w = fwidth( p );
    float far = smoothstep( 0.08, 0.22, max( w.x, w.y ) );
    float ex = min( f.x, 1.0 - f.x ), ez = min( f.y, 1.0 - f.y ) * 0.75, e = min( ex, ez ), fw = max( w.x, w.y * 0.75 );
    float jt = ( 1.0 - smoothstep( 0.0, max( 0.012, fw * 1.5 ), e ) ) * min( 1.0, 0.014 / max( fw, 1e-4 ) ) * ( 1.0 - far );
    float r1 = gH12( id ), r2 = gH12( id + 17.3 ), r3 = gH12( id * 1.7 + 4.1 );
    vec2 tl = ( vec2( r1, r2 ) - 0.5 ) * 0.03; float low = dot( f - 0.5, normalize( tl + 1e-4 ) );
    gS = ( smoothstep( 0.0, 0.025 + fw, e ) - 1.0 ) * 0.01 + ( nF.g - 0.5 ) * 0.0015;
    float pud = smoothstep( 0.2, 0.42, -low ) * step( 0.62, r3 ) * smoothstep( 0.45, 0.62, nL.b ) * ( 1.0 - far ) * ( 1.0 - uDry );
    gWet = max( tx ? smoothstep( 0.66, 0.7, ( nL.b - uDry * 0.22 ) + tR ) * 0.8 : smoothstep( 0.64, 0.74, ( nL.b - uDry * 0.22 ) ) * 0.8, pud );
    float stain = smoothstep( 0.58, 0.82, gH12( id * 0.37 + floor( nL.g * 3.0 ) ) ) * 0.25 + smoothstep( 0.6, 0.85, nF.b ) * 0.2;
    pf = mix( 0.8 + 0.3 * r3, 1.0, far * 0.7 ) * ( 0.86 + 0.28 * nF.r ) * ( 1.0 - 0.72 * jt ) * ( 1.0 - stain );
    cm = ( 0.92 + 0.16 * nL.g ) * mix( 1.0, 0.6, gWet );
  } // без фото (Средне без текстур не бывает, но шейдер общий) - плиты рисуем сами
  } else if ( uGK == 4 ) {
    vec2 p = vGW.xz * vec2( 3.0, 4.2 ); p.x += 0.5 * mod( floor( p.y ), 2.0 );
    vec2 id = floor( p ), f = abs( fract( p ) - 0.5 ), w = fwidth( p );
    float far = smoothstep( 0.18, 0.4, max( w.x, w.y ) );
    float rd = length( max( f - 0.34, 0.0 ) ) / 0.16;
    float e = smoothstep( 0.45 - max( w.x, w.y ) * 3.0, 1.0, rd ) * ( 1.0 - far );
    gWet = tx ? smoothstep( 0.62, 0.66, ( nL.b - uDry * 0.22 ) + tR ) * 0.9 : smoothstep( 0.6, 0.7, ( nL.b - uDry * 0.22 ) ) * 0.9;
    pf = mix( 0.76 + 0.42 * gH12( id ), 1.0, far ) * ( 0.88 + 0.24 * nF.r ) * ( 1.0 - 0.55 * e );
    cm = ( 0.92 + 0.16 * nL.g ) * mix( 1.0, 0.55, gWet );
  } else if ( uGK == 5 ) {
    pf = ( 0.6 + 0.62 * nF.g );
    cm = ( 0.8 + 0.4 * nL.g );
  } else if ( uGK == 6 ) {
    vec2 p = vGW.xz * 0.25, id = floor( p ), f = abs( fract( p ) - 0.5 ), w = fwidth( p );
    float far = smoothstep( 0.03, 0.08, max( w.x, w.y ) );
    float e = max( smoothstep( 0.494 - w.x * 1.5, 0.5, f.x ), smoothstep( 0.494 - w.y * 1.5, 0.5, f.y ) ) * ( 1.0 - far );
    gWet = tx ? smoothstep( 0.62, 0.66, ( nL.b - uDry * 0.22 ) + ( nF.g - 0.5 ) * 0.08 + tR ) : smoothstep( 0.58, 0.68, ( nL.b - uDry * 0.22 ) + ( nF.g - 0.5 ) * 0.1 );
    float stain = smoothstep( 0.62, 0.8, nL.g );
    pf = ( 0.88 + 0.2 * gH12( id ) ) * ( 0.8 + 0.36 * nF.r ) * ( 1.0 - 0.45 * e );
    cm = ( 1.0 - 0.3 * stain ) * mix( 1.0, 0.5, gWet );
  } else if ( uGK == 7 ) {
    gWet = smoothstep( 0.58, 0.7, ( nL.b - uDry * 0.22 ) );
    pf = ( 0.7 + 0.5 * nF.g ) * ( 0.85 + 0.3 * nF.r );
    cm = mix( 1.0, 0.5, gWet );
  } else if ( uGK == 9 ) {
    // 7.16: поребрик - гранитные блоки ~1 м: стыки, фаска сверху (светлее), сколы по кромке, тёмная полоса грязи у асфальта
    float bx = vCU.x / 1.05, bi = floor( bx ), bf = fract( bx ), wv = fwidth( bx );
    float jt = ( 1.0 - smoothstep( 0.0, 0.025 + wv, bf ) ) + smoothstep( 0.975 - wv, 1.0, bf );
    float chip = step( 0.8, gH12( vec2( bi * 3.1 + floor( bf * 7.0 ), 7.7 ) ) ) * smoothstep( 0.72, 0.92, vCU.y ) * step( 0.2, fract( bf * 7.0 ) );
    float dirt = smoothstep( 0.55, 0.0, vCU.y ) * ( 0.7 + 0.3 * nF.g );
    gWet = smoothstep( 0.3, 0.0, vCU.y ) * smoothstep( 0.45, 0.6, ( nL.b - uDry * 0.22 ) );
    pf = 1.0;
    cm = ( 0.82 + 0.3 * gH12( vec2( bi, 3.1 ) ) ) * ( 1.0 - 0.65 * jt ) * ( 1.0 - 0.4 * chip ) * mix( 1.0, 0.45, dirt ) * mix( 1.0, 1.18, smoothstep( 0.78, 0.95, vCU.y ) );
  } else {
    vec2 p = vec2( vGW.x + vGW.z, vGW.y ) * vec2( 0.6, 1.25 ), id = floor( p ), f = abs( fract( p ) - 0.5 ), w = fwidth( p );
    float e = max( smoothstep( 0.485 - w.x * 1.5, 0.5, f.x ), smoothstep( 0.485 - w.y * 1.5, 0.5, f.y ) );
    vec4 nS = texture2D( uGN, p * 0.55 );
    pf = ( 0.86 + 0.2 * gH12( id ) ) * ( 0.74 + 0.5 * nS.r ) * ( 1.0 - 0.4 * e );
  }
  diffuseColor.rgb *= ( tx ? tA : vec3( pf ) ) * cm;
  gWet *= 1.0 - smoothstep( 0.5, 1.0, uDry ) * 0.95; // 9.7: солнечный день (uDry 1) - луж и мокрых пятен нет
  if ( uGK == 5 ) diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * vec3( 1.2, 1.05, 0.6 ), nL.r * 0.5 );
}`;
const G_ROUGH = `
  roughnessFactor = uTex > 0.5 ? clamp( gNR.b * uRK, 0.04, 1.0 ) : roughnessFactor * ( 0.85 + 0.3 * gGr );
  roughnessFactor = mix( roughnessFactor, 0.04, gWet );
  roughnessFactor = mix( roughnessFactor, min( roughnessFactor, 0.3 ), smoothstep( 0.42, 0.56, texture2D( uGN, vGW.xz * 0.006 + 0.17 ).b ) * 0.75 * ( 1.0 - uDry ) ); // 7.15: сырые участки (9.7: не в сухой день)`;
// нормали из текстуры (в лужах вода выглаживает фактуру)
const G_NORM = `
  if ( uTex > 0.5 ) {
    vec2 nxy = ( gNR.xy * 2.0 - 1.0 ) * uNS * ( 1.0 - 0.9 * gWet );
    normal = normalize( gTBN( - vViewPosition, normal, gUVg ) * vec3( nxy, sqrt( max( 0.0, 1.0 - dot( nxy, nxy ) ) ) ) );
  }
  if ( uGK == 3 && uTex < 0.5 ) { vec3 sp = - vViewPosition, sx = dFdx( sp ), sy = dFdy( sp ), r1 = cross( sy, normal ), r2 = cross( normal, sx ); float det = dot( sx, r1 );
    vec2 dH = vec2( dFdx( gS ), dFdy( gS ) ) * ( 1.0 - gWet * 0.8 ); vec3 g = sign( det ) * ( dH.x * r1 + dH.y * r2 ); normal = normalize( abs( det ) * normal - g ); }`;

function shaderVertWorld(sh, extraPars) {
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGW;' + (extraPars || ''))
    .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>' + V_WORLD);
}

/** Материал земли с процедурным узором. kind: см. uGK. Только MeshStandardMaterial. */
export function groundMat(color, kind, rough, extra) {
  const m = new THREE.MeshStandardMaterial(Object.assign({ color, roughness: rough, metalness: 0, envMapIntensity: 0.2 }, extra || {}));
  m.onBeforeCompile = groundCompile;
  m.customProgramCacheKey = groundKey;
  m.userData.gk = kind;
  MU.set(m, { uGK: { value: kind }, uA: { value: T_WHITE }, uN: { value: T_FLAT }, uTex: { value: 0 }, uTS: { value: 0.25 }, uNS: { value: 1 }, uRK: { value: 1 } });
  return m;
}
/** Подключить фото-текстуру к материалу земли: set = { a, n }, o = { ts - повторов на метр, ns - сила нормали, rk - множитель шероховатости, tint }. */
export function groundTexture(m, set, o) {
  const u = MU.get(m); if (!u || !set || !set.a || !set.n) return false;
  u.uA.value = set.a; u.uN.value = set.n; u.uTS.value = o.ts; u.uNS.value = o.ns; u.uRK.value = o.rk; u.uTex.value = 1;
  if (o.tint) m.color.set(o.tint);
  return true;
}
function groundKey() { return 'g5' + 'gnd'; }
function groundCompile(sh) {
  sh.uniforms.uGN = GU.uGN; sh.uniforms.uDry = GU.uDry; Object.assign(sh.uniforms, MU.get(this) || { uGK: { value: this.userData.gk || 1 }, uA: { value: T_WHITE }, uN: { value: T_FLAT }, uTex: { value: 0 }, uTS: { value: 0.25 }, uNS: { value: 1 }, uRK: { value: 1 } }); // this - материал (копия у батча делит uniform)
  shaderVertWorld(sh, ' varying vec2 vCU;');
  sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vCU = uv;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vCU; uniform float uDry; uniform sampler2D uGN; uniform int uGK; uniform sampler2D uA; uniform sampler2D uN; uniform float uTex; uniform float uTS; uniform float uNS; uniform float uRK;'
      + ' varying vec3 vGW; float gWet = 0.0; float gGr = 0.5; vec4 gNR = vec4( 0.5, 0.5, 0.5, 1.0 ); vec2 gUVg = vec2( 0.0 ); float gS = 0.0;\n' + HASH)
    .replace('#include <color_fragment>', '#include <color_fragment>' + G_COLOR)
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>' + G_ROUGH)
    .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>' + G_NORM)
    .replace('#include <opaque_fragment>', mirrorFrag('gWet') + '\n#include <opaque_fragment>'); // 7.18: планарные отражения
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + MIRROR_DECL);
  mirrorUniforms(sh);
}

/** 7.18: земля, вода, грязь - это сама плоскость отражения, в зеркальный проход их не рисуем. */
export function isGroundLike(m) { const k = m && m.customProgramCacheKey; return k === groundKey || k === waterKey || (m && m.userData && m.userData.grime) === true; }

/** Копия для BatchedMesh: clone() теряет onBeforeCompile и свои defines. */
export function copyPatch(src, dst) {
  if (src.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile) dst.onBeforeCompile = src.onBeforeCompile;
  if (src.customProgramCacheKey !== THREE.Material.prototype.customProgramCacheKey) dst.customProgramCacheKey = src.customProgramCacheKey;
  if (src.defines) dst.defines = Object.assign({}, src.defines);
  if (MU.has(src)) MU.set(dst, MU.get(src));
}

// Фасады (этап 2.4): атлас петербургских модулей (tools/assets/facade_atlas.py) - стиль дома x (первый этаж: витрина
// или парадная; этаж: окно или балкон). UV фасада - в пролётах (3,3 м) и этажах (3,6 м), см. facadeGeo в game.js.
// Цвет атласа нейтральный: штукатурку (маска B) красит цвет дома (цвет материала x цвет экземпляра батча),
// декор, камень, кирпич, рамы - как есть. Рельеф - из карты высоты (G) по производным. Окна: стекло (R),
// горит/нет и цвет - по пролёту, этажу и зерну дома, витрины горят чаще и белее.
export const FAC_U = { uFD: { value: px1(0, 128, 255) }, uPL: { value: T_WHITE } }; // до загрузки атласа: без стекла, ровная штукатурка
const F_MAP = `
  fSd = floor( vSeed * 8.0 + 0.5 ) * 0.125; // 7.19: зерно дома ровное по всему дому - интерполяция давала дрожь в младших разрядах, хеш её раздувал (окна и товар рябили)
  vec2 fCell = vMapUv, fL = fract( fCell );
  float fBay = floor( fCell.x ), fFl = floor( fCell.y );
  float fH0 = gH12( vec2( fSd * 0.731, 3.7 ) );
  float fStyle = fH0 < 0.3 ? 0.0 : ( fH0 < 0.58 ? 1.0 : ( fH0 < 0.86 ? 2.0 : 3.0 ) );
  float fHb = gH12( vec2( fBay * 1.13 + fSd * 0.37, fFl * 1.7 + 5.1 ) );
  fRow = fFl < 0.5 ? ( fHb < 0.3 ? 3.0 : 0.0 ) : ( ( fFl < 1.5 && fHb < 0.45 ) || fHb < 0.1 ? 2.0 : 1.0 );
  vec2 fGx = dFdx( fCell ) * 0.25, fGy = dFdy( fCell ) * 0.25;
  fFar = smoothstep( 0.035, 0.11, max( length( fGx ), length( fGy ) ) * 4.0 ); // 7.19: ячейка мельче ~25 px - детали комнат и откосов гасим (иначе рябь при движении)
  // 7.15: проём утоплен в стену на 0,26 м - что видно сквозь проём, ищем по лучу (параллакс); луч упёрся в откос - рисуем откос
  float fSx; { vec3 iN0 = normalize( vGN ); vec3 iT0 = normalize( vec3( - iN0.z, 0.0, iN0.x ) ); fSx = dot( iT0, dFdx( vGW ) ) * dFdx( fCell.x ) + dot( iT0, dFdy( vGW ) ) * dFdy( fCell.x ) < 0.0 ? -1.0 : 1.0; }
  vec4 fOb = fRow < 0.5 ? vec4( 0.164, 0.148, 0.836, 0.695 ) : ( fRow < 1.5 ? vec4( 0.32, 0.203, 0.68, 0.781 ) : ( fRow < 2.5 ? vec4( 0.32, 0.164, 0.68, 0.766 ) : vec4( 0.344, 0.117, 0.656, 0.727 ) ) );
  bool fArc = fStyle > 1.5 && fStyle < 2.5 && fRow > 0.5;
  float fRevK = 1.0; vec2 fLs = fL;
  if ( fOpen( fL, fOb, fArc ) ) {
    vec3 iN = normalize( vGN ), rd = normalize( vGW - cameraPosition ); if ( dot( iN, rd ) > 0.0 ) iN = - iN;
    vec3 iT = normalize( vec3( - iN.z, 0.0, iN.x ) );
    float t = ( fRow < 0.5 ? 0.2 : 0.26 ) / max( - dot( rd, iN ), 0.08 ) * ( 1.0 - fFar );
    vec2 q = fL + vec2( fSx * dot( rd, iT ), rd.y ) * t / vec2( 3.3, 3.6 );
    if ( fOpen( q, fOb, fArc ) ) fLs = q;
    else fRevK = q.y < fOb.y ? 0.95 : ( q.y > fOb.w + ( fArc ? ( fOb.z - fOb.x ) * 0.5 : 0.0 ) || ( fArc && q.y > fOb.w ) ? 0.42 : 0.6 );
  }
  vec2 fAuv = ( vec2( fStyle, fRow ) + clamp( fLs, 0.006, 0.994 ) ) * 0.25;
  vec3 fA = textureGrad( map, fAuv, fGx, fGy ).rgb;
  fDd = textureGrad( uFD, fAuv, fGx, fGy );
  if ( fRevK < 0.99 ) { fA = vec3( 0.8, 0.79, 0.76 ); fDd = vec4( 0.0, 0.5, 1.0, 1.0 ); }
  fRevK = mix( fRevK, 1.0, fFar );
  fCell += fLs - fL; fL = fLs;
  fWin = fDd.r; fTint = diffuseColor.rgb; diffuseColor.rgb = vec3( 1.0 ); fBase = vGW.y - fCell.y * 3.6;
  fAlb = fA;`;
const F_COLOR = `
  {
    vec3 tint = fTint * diffuseColor.rgb;
    diffuseColor.rgb = mix( fAlb, fAlb * tint * 1.3, fDd.b );
    vec4 nS = texture2D( uGN, vec2( vGW.x + vGW.z, vGW.y * 1.6 ) * 0.035 );
    diffuseColor.rgb *= ( 0.9 + 0.16 * nS.g ) * mix( 0.62, 1.0, smoothstep( 0.0, 2.0, vGW.y ) ) * mix( 1.0, 0.82, smoothstep( 0.55, 0.85, nS.b ) * ( 1.0 - fWin ) );
    if ( uPT > 0.5 ) { fUV = fCell * vec2( 1.65, 1.8 ); fPN = texture2D( uPN, fUV ); diffuseColor.rgb *= mix( 1.0, texture2D( uPA, fUV ).r * 2.0, 0.7 * fDd.b ); }
    // 7.13: старение - подтёки сверху вниз (полосы по горизонтали стены), грязь у цоколя, пятна; дом к дому - разный износ
    float fWear = 0.5 + 0.5 * fract( fSd * 3.71 );
    float fSt = texture2D( uGN, vec2( ( vGW.x + vGW.z ) * 0.035 + fSd, vGW.y * 0.004 ) ).r, fSt2 = texture2D( uGN, vec2( ( vGW.x - vGW.z ) * 0.31 + fSd * 0.7, vGW.y * 0.02 ) ).g;
    float fPatch = smoothstep( 0.35, 0.75, texture2D( uGN, vec2( ( vGW.x + vGW.z ) * 0.008 + fSd * 0.1, vGW.y * 0.025 ) ).b );
    float fDirt = smoothstep( 0.45, 0.85, fSt ) * 0.22 * fPatch + smoothstep( 0.5, 0.9, fSt2 ) * 0.14 * smoothstep( 0.62, 0.25, fL.y );
    fDirt += smoothstep( 1.6, 0.1, vGW.y - fBase ) * 0.28;
    diffuseColor.rgb *= 1.0 - fDirt * fWear * ( 0.35 + 0.65 * fDd.b ) * ( 1.0 - fWin );
    // пятна краски (выгорела неровно) и отвалившаяся штукатурка с кирпичом под ней - чаще внизу
    vec4 fMn = texture2D( uGN, vec2( vGW.x + vGW.z, vGW.y ) * 0.014 + fSd * 0.13 );
    diffuseColor.rgb *= mix( 1.0, 0.8 + 0.4 * fMn.g, fDd.b );
    // 7.18: отвалившаяся штукатурка - фото Poly Haven damaged_plaster: кирпич и сколы из фотографии, в зоне износа внизу дома
    float fPeel = smoothstep( 0.8, 0.87, fMn.r + ( fSt2 - 0.5 ) * 0.12 ) * smoothstep( 7.0, 2.0, vGW.y - fBase ) * fDd.b * ( 1.0 - fWin ) * fWear;
    vec3 fPl = texture2D( uPL, vec2( vGW.x + vGW.z, vGW.y ) * 0.54 ).rgb;
    float fBr = smoothstep( 0.04, 0.14, fPl.r - fPl.b ) * fPeel;
    diffuseColor.rgb *= mix( 1.0, clamp( dot( fPl, vec3( 0.42 ) ) * 1.25, 0.4, 1.2 ), fPeel * 0.7 );
    diffuseColor.rgb = mix( diffuseColor.rgb, fPl * 0.85, fBr );
    // 7.15: подтёки под подоконником (окна этажей) - тёмные полосы вниз от отлива
    if ( fRow > 0.5 && fRow < 1.5 ) { float sx = abs( fL.x - 0.5 ); float col = step( sx, 0.2 ) * ( 0.5 + 0.5 * texture2D( uGN, vec2( fL.x * 3.0 + fSd + fBay * 0.37, 0.5 ) ).r );
      diffuseColor.rgb *= 1.0 - 0.32 * fWear * col * smoothstep( 0.2, 0.18, fL.y ) * smoothstep( -0.1, 0.18, fL.y ) * ( 1.0 - fWin ); }
    diffuseColor.rgb *= fRevK;
    diffuseColor.rgb = mix( diffuseColor.rgb, fRow < 0.5 ? vec3( 0.13, 0.14, 0.15 ) : vec3( 0.25, 0.27, 0.3 ), fWin * 0.95 ); /* 7.17: витрины прозрачнее */ // стекло: дальше отражает как металл (свет - от комнаты) тёмное - свет даёт комната за ним
  }`;
const F_EMIS = `
{
  float h1 = gH12( vec2( fBay, fFl ) + vec2( fSd, fSd * 1.37 ) ), h2 = gH12( vec2( fFl, fBay ) * 1.7 + vec2( fSd * 0.61 + 7.3, 3.1 ) );
  bool shop = fRow < 0.5;
  float on = shop ? step( 0.3, h1 ) : step( 1.0 - uLit, h1 );
  vec3 wc = shop ? vec3( 1.0, 0.7, 0.42 ) : ( h2 < 0.56 ? vec3( 1.0, 0.5, 0.15 ) : ( h2 < 0.76 ? vec3( 1.0, 0.36, 0.08 ) : ( h2 < 0.9 ? vec3( 0.36, 0.55, 1.0 ) : vec3( 1.0, 0.22, 0.42 ) ) ) );
  float k = on * ( shop ? 0.55 + 0.25 * fract( h2 * 7.7 ) : 0.45 + 0.7 * fract( h1 * 17.31 ) );
  k *= ( !shop && h2 > 0.3 && h2 < 0.5 ) ? mix( 1.0, 0.3, smoothstep( 0.1, 0.18, abs( fL.x - 0.5 ) ) ) : 1.0;
  // 7.19: «телевизор» в окне больше не мигает (sin по времени давал мерцание сотен окон) - просто холодный свет
  // 7.13: за стеклом комната (interior mapping по ячейкам фасада); горит - тёплым светом лампы, нет - почти тёмная
  { // 7.19: ячеек задней стены комнаты на пиксель (с учётом косого взгляда сквозь стекло) - вне ветвлений, для LOD узоров комнаты
    vec3 jN = normalize( vGN ), jd = normalize( vGW - cameraPosition ); if ( dot( jN, jd ) > 0.0 ) jN = - jN;
    vec3 jT = normalize( vec3( - jN.z, 0.0, jN.x ) ); float dz = max( - dot( jd, jN ), 0.03 ) / ( fRow < 0.5 ? 6.0 : 4.5 );
    vec2 bw = fCell + vec2( fSx * dot( jd, jT ) / 3.3, jd.y / 3.6 ) / dz;
    rLod = max( max( length( dFdx( bw ) ), length( dFdy( bw ) ) ), max( length( fGx ), length( fGy ) ) * 4.0 ); }
  if ( fWin > 0.01 ) {
    vec3 iN = normalize( vGN ), rd = normalize( vGW - cameraPosition ); if ( dot( iN, rd ) > 0.0 ) iN = - iN;
    vec3 iT = normalize( vec3( - iN.z, 0.0, iN.x ) );
    vec3 d = vec3( fSx * dot( rd, iT ) / 3.3, rd.y / 3.6, max( - dot( rd, iN ), 0.03 ) / ( shop ? 6.0 : 4.5 ) );
    vec3 rAvg = shop ? vec3( 0.3, 0.23, 0.16 ) : vec3( 0.24, 0.19, 0.14 ); // средний цвет комнаты - вдали вместо самой комнаты
    vec3 rc = fFar > 0.99 ? rAvg : mix( roomAt( fCell, d, fSd, shop ? 1.0 : 0.0 ), rAvg, fFar );
    vec3 lamp = mix( vec3( 1.0 ), wc * vec3( 1.0, 1.25, 1.9 ), shop ? 0.3 : 0.6 );
    totalEmissiveRadiance *= fWin * rc * ( on > 0.5 ? lamp * ( 0.55 + 0.9 * k ) : vec3( 0.06 ) );
  } else totalEmissiveRadiance = vec3( 0.0 );
}`;
export function facadePatch(m) {
  m.defines = Object.assign({}, m.defines, { FAC: 1 });
  m.onBeforeCompile = facadeCompile;
  m.customProgramCacheKey = facadeKey;
  MU.set(m, { uPA: { value: T_WHITE }, uPN: { value: T_FLAT }, uPT: { value: 0 } });
  return m;
}
/** Штукатурка на фасад: set = { a (серая деталь, среднее 0.5), n }. */
export function facadeTexture(m, set) {
  const u = MU.get(m); if (!u || !set || !set.a || !set.n) return false;
  u.uPA.value = set.a; u.uPN.value = set.n; u.uPT.value = 1; return true;
}
function facadeKey() { return 'fac13'; }
function facadeCompile(sh) {
  sh.uniforms.uGN = GU.uGN; sh.uniforms.uLit = GU.uLit; sh.uniforms.uTime = GU.uTime; sh.uniforms.uFD = FAC_U.uFD; sh.uniforms.uPL = FAC_U.uPL;
  Object.assign(sh.uniforms, MU.get(this) || { uPA: { value: T_WHITE }, uPN: { value: T_FLAT }, uPT: { value: 0 } });
  shaderVertWorld(sh, ' varying float vSeed; varying vec3 vGN;');
  sh.vertexShader = sh.vertexShader.replace('#include <defaultnormal_vertex>', '#include <defaultnormal_vertex>\n  vGN = ( vec4( transformedNormal, 0.0 ) * viewMatrix ).xyz;');
  // FAC_BID: дома, склеенные кусками карты (Петербург), - номер дома x 1000 лежит в UV.x, из него - зерно фасада
  sh.vertexShader = sh.vertexShader.replace('vGW = gW.xyz;', `vGW = gW.xyz;
    vec3 gO = modelMatrix[3].xyz;
    #ifdef USE_BATCHING
      gO += batchingMatrix[3].xyz;
    #endif
    #ifdef USE_INSTANCING
      gO += instanceMatrix[3].xyz;
    #endif
    vSeed = fract( gO.x * 0.1371 + gO.z * 0.7313 + gO.y * 0.0193 ) * 97.0;
    #ifdef FAC_BID
      { float fBid = floor( vMapUv.x / 1000.0 ); vMapUv.x -= fBid * 1000.0; vSeed = fract( fBid * 0.6180339 + 0.37 ) * 97.0; }
    #endif`);
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uGN; uniform float uLit; uniform float uTime; uniform sampler2D uPA; uniform sampler2D uPN; uniform float uPT; uniform sampler2D uFD; uniform sampler2D uPL;'
      + ' varying vec3 vGW; varying float vSeed; float fSd = 0.0; float fWin = 0.0, fRow = 1.0, fBay = 0.0, fFl = 0.0; vec4 fDd = vec4( 0.0, 0.5, 1.0, 1.0 ), fPN = vec4( 0.5, 0.5, 0.6, 1.0 );'
      + ' vec3 fTint = vec3( 1.0 ), fAlb = vec3( 1.0 ); vec2 fUV = vec2( 0.0 ), fCell = vec2( 0.0 ), fL = vec2( 0.0 ); float fBase = 0.0; float fFar = 0.0; varying vec3 vGN;\n' + HASH + ROOM_GLSL
      + '\nbool fOpen( vec2 l, vec4 ob, bool arc ) { if ( l.x > ob.x && l.x < ob.z && l.y > ob.y && l.y < ob.w ) return true; if ( !arc || l.y <= ob.w ) return false; float r = ( ob.z - ob.x ) * 0.5; vec2 c = vec2( ob.x + r, ob.w ); return dot( l - c, l - c ) < r * r; }\n'
      + 'vec3 fBump( vec3 sp, vec3 sn, vec2 dH ) { vec3 sx = normalize( dFdx( sp ) ), sy = normalize( dFdy( sp ) ), r1 = cross( sy, sn ), r2 = cross( sn, sx ); float det = dot( sx, r1 );'
      + ' vec3 g = sign( det ) * ( dH.x * r1 + dH.y * r2 ); return normalize( abs( det ) * sn - g ); }\n')
    .replace('#include <map_fragment>', '#ifdef USE_MAP\n' + F_MAP + '\n#endif')
    .replace('#include <color_fragment>', '#include <color_fragment>\n#ifdef USE_MAP\n' + F_COLOR + '\n#endif')
    .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      roughnessFactor = mix( mix( 0.72, 0.92, fDd.b ), 0.04, fWin );
      { float fDamp = smoothstep( 0.55, 0.8, texture2D( uGN, vec2( vGW.x + vGW.z, vGW.y ) * 0.02 + 0.3 ).g ) * smoothstep( 6.0, 0.5, vGW.y - fBase ); roughnessFactor = mix( roughnessFactor, 0.32, fDamp * 0.7 * ( 1.0 - fWin ) ); }
      if ( uPT > 0.5 ) roughnessFactor = mix( roughnessFactor, fPN.b, 0.4 * fDd.b );`)
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      #ifdef USE_MAP
        normal = fBump( - vViewPosition, normal, vec2( dFdx( fDd.g ), dFdy( fDd.g ) ) * 2.2 );
        if ( uPT > 0.5 ) { vec2 nxy = ( fPN.xy * 2.0 - 1.0 ) * 0.7 * fDd.b; normal = normalize( gTBN( - vViewPosition, normal, fUV ) * vec3( nxy, sqrt( max( 0.0, 1.0 - dot( nxy, nxy ) ) ) ) ); }
      #endif`)
    .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n  metalnessFactor = mix( metalnessFactor, 1.0, fWin );')
    .replace('#include <emissivemap_fragment>', '#ifdef USE_MAP\n' + F_EMIS + '\n#else\ntotalEmissiveRadiance *= 0.0;\n#endif');
}

/** Вода: тёмная, почти зеркальная, рябь двумя слоями нормалей в разные стороны. */
export function waterMat(repeat) {
  const n = waterNormals().clone(); n.needsUpdate = true; n.repeat.set(repeat, repeat);
  const m = new THREE.MeshStandardMaterial({ color: '#0b1724', roughness: 0.07, metalness: 0, normalMap: n, normalScale: new THREE.Vector2(0.42, 0.42), envMapIntensity: 1.5 });
  m.onBeforeCompile = waterCompile;
  m.customProgramCacheKey = waterKey;
  return m;
}
function waterKey() { return 'water2'; }
function waterCompile(sh) {
  sh.uniforms.uTime = GU.uTime; mirrorUniforms(sh);
  shaderVertWorld(sh, '');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uTime; varying vec3 vGW; ' + MIRROR_DECL)
    .replace('#include <opaque_fragment>', mirrorFrag('1.0') + '\n#include <opaque_fragment>')
    .replace('vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;', `
      vec3 mapN1 = texture2D( normalMap, vNormalMapUv + uTime * vec2( 0.011, 0.006 ) ).xyz * 2.0 - 1.0;
      vec3 mapN2 = texture2D( normalMap, vNormalMapUv * 0.57 + vec2( 0.37, 0.11 ) - uTime * vec2( 0.004, 0.009 ) ).xyz * 2.0 - 1.0;
      vec3 mapN = normalize( vec3( mapN1.xy + mapN2.xy, mapN1.z * mapN2.z ) );`);
}

/**
 * Отражения фонарей в мокром асфальте - вытянутые к камере полосы (приём ночных гонок).
 * Один вызов отрисовки на все фонари; ярче в лужах. Экземпляр с нулевым масштабом не виден.
 */
const WHITE = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); WHITE.needsUpdate = true;
export function makeStreaks(count, color, lampH) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, -0.5, 0, 1, 0.5, 0, 1], 3));
  g.setIndex([0, 1, 2, 1, 3, 2]); // лицом вверх
  const m = new THREE.ShaderMaterial({
    uniforms: { uGN: GU.uGN, uCol: { value: new THREE.Color(color) }, uK: { value: 1 }, uLen: { value: 30 }, uW: { value: 1.0 }, uH: { value: lampH || 5 },
      uMask: { value: WHITE }, uMaskT: { value: new THREE.Vector4(0, 0, 0, 0) }, uDry: { value: 0.08 } }, // маска мокрых мест: (x0, z0, 1/размер) - трава и вода не отражают
    vertexShader: `uniform float uLen; uniform float uW; uniform float uH;
      varying vec2 vS; varying vec3 vW; varying float vF; varying float vPk; varying vec3 vC;
      void main() {
        #ifdef USE_INSTANCING_COLOR
          vC = instanceColor;
        #else
          vC = vec3( 1.0 );
        #endif
        vec3 base = ( modelMatrix * instanceMatrix * vec4( 0.0, 0.0, 0.0, 1.0 ) ).xyz;
        float sc = length( instanceMatrix[ 0 ].xyz );
        vec2 to = cameraPosition.xz - base.xz; float d = max( length( to ), 0.001 ); vec2 dir = to / d, side = vec2( -dir.y, dir.x );
        float hc = max( cameraPosition.y - base.y, 0.3 ), sm = d * uH / ( hc + uH );
        float L = min( uLen, d * 0.9 ) * clamp( 6.0 / hc, 0.15, 1.0 ), s0 = clamp( sm - L * 0.45, 0.0, d * 0.95 ), s1 = clamp( sm + L * 0.55, s0 + 0.5, d * 0.95 );
        float s = mix( s0, s1, position.z );
        vec2 p = base.xz + dir * s + side * position.x * uW * ( 0.7 + 0.6 * position.z );
        vW = vec3( p.x, base.y, p.y ); vS = vec2( position.x * 2.0, position.z ); vPk = ( sm - s0 ) / max( s1 - s0, 0.001 );
        vF = sc * ( 1.0 - smoothstep( 90.0, 230.0, d ) ) * smoothstep( 1.5, 6.0, d );
        gl_Position = projectionMatrix * viewMatrix * vec4( vW, 1.0 );
      }`,
    fragmentShader: `uniform sampler2D uGN; uniform sampler2D uMask; uniform vec4 uMaskT; uniform vec3 uCol; uniform float uK; uniform float uDry;
      varying vec2 vS; varying vec3 vW; varying float vF; varying float vPk; varying vec3 vC;
      void main() {
        float ac = 1.0 - abs( vS.x ); ac *= ac;
        float al = exp( -pow( ( vS.y - vPk ) * 2.6, 2.0 ) );
        vec4 nF = texture2D( uGN, vW.xz * 0.09 ), nL = texture2D( uGN, vW.xz * 0.011 + vec2( 0.31, 0.67 ) );
        float wet = smoothstep( 0.56, 0.64, nL.b + ( nF.g - 0.5 ) * 0.12 );
        float msk = texture2D( uMask, ( vW.xz - uMaskT.xy ) * uMaskT.z ).r;
        float k = ac * al * ( uDry + ( 1.0 - uDry ) * wet ) * ( 0.5 + 1.0 * nF.r ) * vF * uK * msk;
        gl_FragColor = vec4( uCol * vC * k, 1.0 );
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const im = new THREE.InstancedMesh(g, m, Math.max(1, count)); im.frustumCulled = false; im.renderOrder = 2;
  return im;
}

/** Звёзды для шейдера неба: вставить после расчёта цвета c по направлению vP (h = высота). */
export const SKY_STARS = `
  { vec3 q = normalize( vP ) * 300.0, id = floor( q ); vec3 p3 = fract( id * 0.1031 ); p3 += dot( p3, p3.zyx + 31.32 ); float hs = fract( ( p3.x + p3.y ) * p3.z );
    float st = step( 0.9965, hs ) * smoothstep( 0.42, 0.08, length( fract( q ) - 0.5 ) ) * smoothstep( 0.06, 0.3, h );
    c += vec3( 0.85, 0.9, 1.0 ) * st * ( 0.5 + 2.2 * fract( hs * 91.7 ) ); }`;

/* ---------- этап 7.12: камень знаковых зданий - фото-текстура (Poly Haven, CC0) проекцией по трём осям ----------
   Фасады, карнизы, колонны и крыши знаковых мест - это склейки коробок и фигур без своих UV: текстура берётся по мировым
   координатам (на стену - по горизонтали и высоте, на карниз сверху - по плану), рельеф - по производным яркости текстуры.
   Цвет материала (и экземпляра батча) красит камень; текстура задаёт пятна, швы и шероховатость. До загрузки - ровный цвет. */
export const STONE_FL = { value: 0.5 }; // 7.12: архитектурная подсветка знаковых зданий снизу (ночью сильнее)
export const STONE_U = { p: { uSA: { value: T_WHITE }, uSK: { value: 0 }, uSS: { value: 0.33 } }, g: { uSA: { value: T_WHITE }, uSK: { value: 0 }, uSS: { value: 0.5 } }, q: { uSA: { value: T_WHITE }, uSK: { value: 0 }, uSS: { value: 0.4 } }, k: { uSA: { value: T_WHITE }, uSK: { value: 0 }, uSS: { value: 0.4 } } }; // k - гранит поребрика (7.17), без подсветки и без фото (крупное зерно рябит)
const FL_OFF = { value: 0 }; // 7.15: 'q' - лепнина обычных домов: та же текстура, без подсветки снизу
const S_FRAG = `
  vec3 sN = normalize( cross( dFdx( vGW ), dFdy( vGW ) ) ), sW = pow( abs( sN ), vec3( 4.0 ) ); sW /= ( sW.x + sW.y + sW.z + 1e-5 );
  vec3 sT = texture2D( uSA, vGW.zy * uSS ).rgb * sW.x + texture2D( uSA, vGW.xz * uSS ).rgb * sW.y + texture2D( uSA, vGW.xy * uSS ).rgb * sW.z;
  float sL = dot( sT, vec3( 0.3, 0.59, 0.11 ) );
`;
function stoneCompile(sh) {
  const U = STONE_U[this.userData.sk] || STONE_U.p; Object.assign(sh.uniforms, U); sh.uniforms.uFL = this.userData.sk === 'q' || this.userData.sk === 'k' ? FL_OFF : STONE_FL;
  shaderVertWorld(sh, '');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vGW; uniform sampler2D uSA; uniform float uSK; uniform float uSS; uniform float uFL; vec3 sT = vec3( 0.5 ); float sL = 0.5;\n')
    .replace('#include <color_fragment>', '#include <color_fragment>\n' + S_FRAG.replace('vec3 sN', 'vec3 sN').replace('vec3 sT =', 'sT =').replace('float sL =', 'sL =') +
      '  diffuseColor.rgb *= mix( vec3( 1.0 ), clamp( sT * 1.75, 0.0, 1.6 ), uSK * 0.8 );\n')
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n  roughnessFactor = mix( roughnessFactor, clamp( roughnessFactor + ( 0.55 - sL ) * 0.5, 0.05, 1.0 ), uSK );')
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  if ( uSK > 0.5 ) { vec3 sp = - vViewPosition, sx = dFdx( sp ), sy = dFdy( sp ), r1 = cross( sy, normal ), r2 = cross( normal, sx ); float det = dot( sx, r1 );
    vec2 dH = vec2( dFdx( sL ), dFdy( sL ) ) * 1.6; vec3 g = sign( det ) * ( dH.x * r1 + dH.y * r2 ); normal = normalize( abs( det ) * normal - g ); }`)
    .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  { vec3 nW = normalize( ( vec4( normal, 0.0 ) * viewMatrix ).xyz ); vec2 hv = normalize( cameraPosition.xz - vGW.xz + 1e-4 );
    float fl = ( 0.25 + 0.75 * max( dot( nW.xz, hv ), 0.0 ) + 0.6 * max( - nW.y, 0.0 ) ) * mix( 0.28, 1.0, smoothstep( 30.0, 4.0, vGW.y ) );
    totalEmissiveRadiance += diffuseColor.rgb * uFL * fl * vec3( 1.0, 0.86, 0.66 ); }`);
}
function stoneKey() { return 'stone2-' + (this.userData.sk || 'p'); }
/** Камень знаковых зданий: kind 'p' - светлый камень и штукатурка, 'g' - гранит. Только MeshStandardMaterial (PBR). */
export function stoneMat(color, rough, metal, kind, emissive, ek) {
  const m = new THREE.MeshStandardMaterial({ color: color, roughness: rough, metalness: metal || 0, emissive: emissive || '#000000', emissiveIntensity: ek || 0 });
  m.userData.sk = kind || 'p'; m.userData.keepPatch = true; m.onBeforeCompile = stoneCompile; m.customProgramCacheKey = stoneKey; return m;
}
/** Текстуры загрузились: камень получает фото-текстуры (штукатурка и гранит). */
export function stoneTexture(plaster, granite) {
  if (plaster && plaster.a) { STONE_U.p.uSA.value = plaster.a; STONE_U.p.uSK.value = 1; }
  if (granite && granite.a) { STONE_U.g.uSA.value = granite.a; STONE_U.g.uSK.value = 1; }
  if (plaster && plaster.a) { STONE_U.q.uSA.value = plaster.a; STONE_U.q.uSK.value = 1; }
}

/* ---------- 7.17: грязь у цоколя и края тротуара, мокрый лоток вдоль поребрика ----------
   Полосы на земле (spb.js Strips): цвет вершины r - вид (0 - грязь, 1 - лоток), альфа - от ребра к краю полосы.
   Грязь - тёмная, пятнами; лоток - тёмная вода (шероховатость 0,04 - отражает фонари и фары) лужами, листья. */
const GRIME_FRAG = `
  { float gk = vColor.r, ga = vColor.a; vec4 nF = texture2D( uGN, vGW.xz * 0.21 ), nL = texture2D( uGN, vGW.xz * 0.023 + vec2( 0.53, 0.19 ) );
    float pd = smoothstep( 0.32, 0.62, nL.b + ( nF.r - 0.5 ) * 0.35 + ga * 0.45 ) * ga;
    float lf = step( 0.86, nF.a ) * step( 0.5, nL.g ) * gk;
    float a = mix( ga * ga * ( 0.45 + 0.7 * nF.g ) * ( 0.6 + 0.6 * nL.g ), max( pd, lf ), gk );
    grW = gk * pd * ( 1.0 - lf );
    diffuseColor = vec4( mix( mix( vec3( 0.075, 0.062, 0.048 ), vec3( 0.02, 0.022, 0.026 ), gk ), vec3( 0.2, 0.11, 0.04 ), lf ), clamp( a, 0.0, 0.92 ) ); }`;
function grimeCompile(sh) {
  sh.uniforms.uGN = GU.uGN;
  shaderVertWorld(sh, '');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vGW; uniform sampler2D uGN; float grW = 0.0;')
    .replace('#include <color_fragment>', GRIME_FRAG)
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n  roughnessFactor = mix( 0.95, 0.04, grW );');
}
export function grimeMat() {
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.95, metalness: 0, vertexColors: true, transparent: true, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  m.onBeforeCompile = grimeCompile; m.customProgramCacheKey = function () { return 'grime1'; }; m.userData.grime = true; return m;
}

/* ---------- этап 7.12: стекло с комнатами за ним (interior mapping) ----------
   Окно - плоское стекло, но за ним в шейдере «комната»: луч от камеры идёт в сетку комнат (ширина, высота, глубина - uIR),
   первое пересечение со стеной, полом или потолком даёт цвет: задняя стена с мебелью и картиной, пол, потолок с люстрой,
   шторы у части окон. Свет в комнате или нет - по зерну комнаты (доля uILit). Сверху - обычное отражение PBR-стекла.
   Рисуется как свечение (не зависит от освещения улицы). kind: 'shop' - высокие залы витрин, 'flat' - комнаты этажей. */
export const INT_U = { shop: { uIR: { value: new THREE.Vector4(4.4, 6.2, 8, 0.4) }, uILit: { value: 0.92 } }, flat: { uIR: { value: new THREE.Vector4(3.3, 3.6, 5, 0) }, uILit: { value: 0.55 } } };
// Комната за окном: q - координаты в комнатах (ширина, высота), d - луч в тех же единицах (z - доля глубины комнаты на метр луча),
// sd - зерно фасада, shop - витрина (стеллажи с товаром). Возвращает цвет освещённой комнаты; горит ли она - решает вызывающий.
export const ROOM_GLSL = `
float rLod = 0.0; // 7.19: ячеек на пиксель (считается вне ветвлений) - мелкие узоры комнат (товар, жалюзи, неон, лампы) гаснут до среднего, иначе рябь
float iH( vec3 p ) { p = fract( p * 0.1031 ); p += dot( p, p.yzx + 33.33 ); return fract( ( p.x + p.y ) * p.z ); }
vec3 roomAt( vec2 q, vec3 d, float sd, float shop ) {
  vec2 cell = floor( q ), f = q - cell;
  float tx = ( d.x > 0.0 ? 1.0 - f.x : f.x ) / max( abs( d.x ), 1e-4 ), ty = ( d.y > 0.0 ? 1.0 - f.y : f.y ) / max( abs( d.y ), 1e-4 ), tz = 1.0 / max( d.z, 1e-4 );
  float t = min( min( tx, ty ), tz );
  vec3 h = vec3( f + d.xy * t, d.z * t );
  float rL = max( rLod, max( length( fwidth( h.xy ) ), length( fwidth( vec2( h.z ) ) ) ) ); // LOD: шаг точки попадания в комнате на пиксель
  float s = iH( vec3( cell, sd ) ), s2 = fract( s * 57.3 ), s3 = fract( s * 113.7 );
  vec3 wall = shop > 0.5 ? mix( vec3( 0.17, 0.12, 0.085 ), vec3( 0.09, 0.1, 0.11 ), s2 ) : mix( vec3( 0.5, 0.42, 0.33 ), vec3( 0.36, 0.38, 0.36 ), s2 ), alb;
  if ( t == tz ) { alb = wall * mix( 1.0, 0.2, step( h.y, 0.26 + 0.14 * s2 ) * step( abs( h.x - 0.35 - 0.3 * s3 ), 0.24 ) ); } // задняя стена, силуэт мебели
  else if ( t == ty ) alb = d.y < 0.0 ? vec3( 0.22, 0.15, 0.1 ) : vec3( 0.62, 0.58, 0.52 );
  else alb = wall * 0.85;
  // свет: тёплые лампы под потолком (в зале витрины - ряд), спад по квадрату расстояния
  float li = 0.0;
  if ( shop > 0.5 ) { for ( int k = 0; k < 3; k++ ) { vec3 Lp = vec3( 0.18 + 0.32 * float( k ), 0.93, 0.3 + 0.4 * fract( s * float( k + 3 ) ) ); vec3 dv = ( h - Lp ) * vec3( 1.0, 1.0, 1.5 ); li += 0.09 / ( 0.03 + dot( dv, dv ) ); } }
  else { vec3 Lp = vec3( 0.5 + 0.3 * ( s3 - 0.5 ), 0.88, 0.5 ); vec3 dv = ( h - Lp ) * vec3( 1.0, 1.0, 1.5 ); li = 0.16 / ( 0.04 + dot( dv, dv ) ); }
  vec3 c = alb * ( 0.04 + li * vec3( 1.0, 0.7, 0.4 ) );
  if ( t == ty && d.y > 0.0 ) { float l = shop > 0.5 ? min( min( length( vec2( h.x - 0.18, h.z - 0.5 ) ), length( vec2( h.x - 0.5, h.z - 0.5 ) ) ), length( vec2( h.x - 0.82, h.z - 0.5 ) ) ) : length( vec2( h.x - 0.5 - 0.3 * ( s3 - 0.5 ), h.z - 0.5 ) );
    float lw = max( 0.07, rL * 2.0 ); c += vec3( 1.0, 0.78, 0.5 ) * smoothstep( lw, 0.0, l ) * 2.5 * ( 0.07 / lw ) * ( 0.07 / lw ); } // сами лампы (вдали - шире и тусклее, та же сумма света)
  if ( shop > 0.5 ) { // 7.17: зал магазина/кафе - тёмные стеллажи у стены, прилавок, подвесные лампы, неоновая вывеска в глубине
    if ( t == tz ) { float rk = step( 0.5, fract( h.x * 6.0 + s3 ) ) * step( 0.12, h.y ) * step( h.y, 0.52 ), sh = step( 0.82, fract( h.y * 9.0 ) );
      vec2 gc = floor( vec2( h.x * 22.0, h.y * 9.0 ) ); float g1 = iH( vec3( gc, s * 7.0 ) ), gap = step( 0.12, fract( h.x * 22.0 ) ) * step( 0.25, g1 );
      vec3 goods = mix( vec3( 0.32, 0.25, 0.2 ), mix( mix( vec3( 0.55, 0.18, 0.12 ), vec3( 0.75, 0.62, 0.35 ), g1 ), mix( vec3( 0.2, 0.35, 0.5 ), vec3( 0.85, 0.85, 0.8 ), fract( g1 * 9.1 ) ), step( 0.5, fract( g1 * 3.3 ) ) ), 0.6 );
      float gF = smoothstep( 0.012, 0.03, rL ), sF = smoothstep( 0.03, 0.06, rL );
      vec3 shelf = mix( sh > 0.5 ? vec3( 0.05, 0.04, 0.035 ) : mix( goods * gap, vec3( 0.32, 0.25, 0.2 ), gF ), vec3( 0.28, 0.22, 0.18 ), sF );
      c = mix( c, shelf * ( 0.06 + li * vec3( 1.0, 0.75, 0.45 ) ), rk );
      float nb = step( 0.57, h.y ) * step( h.y, 0.67 ) * step( 0.22, h.x ) * step( h.x, 0.78 ), lt = step( 0.45, iH( vec3( floor( h.x * 26.0 ), floor( h.y * 30.0 ), s ) ) );
      c += nb * mix( lt, 0.55, smoothstep( 0.012, 0.03, rL ) ) * mix( vec3( 1.0, 0.25, 0.55 ), vec3( 0.2, 0.85, 1.0 ), step( 0.5, s2 ) ) * 1.6 * step( 0.35, s3 ); }
    float tc = 0.42 / max( d.z, 1e-4 ); vec2 pc = f + d.xy * tc;
    if ( tc < t && pc.y < 0.3 && pc.x > 0.12 && pc.x < 0.88 ) c = vec3( 0.02, 0.014, 0.01 ) * ( 1.0 + 2.5 * smoothstep( 0.26, 0.3, pc.y ) ) + vec3( 0.006, 0.004, 0.002 );
    if ( t == ty && d.y < 0.0 ) { vec2 fp = vec2( h.x, h.z ); float rf = 0.0; for ( int k = 0; k < 3; k++ ) { vec2 L2 = vec2( 0.2 + 0.3 * float( k ), 0.3 + 0.25 * fract( s * float( k + 2 ) ) ); rf += 0.002 / ( dot( fp - L2, fp - L2 ) * vec2( 1.0, 2.5 ).x + 0.002 ); }
      c = c * mix( 0.7 + 0.3 * step( 0.5, fract( ( floor( h.x * 8.0 ) + floor( h.z * 6.0 ) ) * 0.5 ) ), 0.85, smoothstep( 0.04, 0.08, rL ) ) + vec3( 1.0, 0.72, 0.4 ) * rf * 0.06; } // пол: плитка, блики ламп
    vec3 O = vec3( f, 0.0 ), D = vec3( d.xy, d.z );
    for ( int k = 0; k < 3; k++ ) { vec3 Lp = vec3( 0.2 + 0.3 * float( k ), 0.76, 0.3 + 0.25 * fract( s * float( k + 2 ) ) ); float tt = clamp( dot( Lp - O, D ) / dot( D, D ), 0.0, t ); vec3 dd = ( O + D * tt - Lp ) * vec3( 1.0, 1.0, 0.6 );
      c += vec3( 1.0, 0.72, 0.4 ) * 0.0005 / ( dot( dd, dd ) + 0.0003 ); }
  } else { // окна квартир: тюль, шторы по бокам, жалюзи или ничего - у каждой комнаты своё
    float v = floor( s3 * 4.0 ), wx = clamp( ( f.x - 0.32 ) / 0.36, 0.0, 1.0 );
    if ( v < 1.0 ) c = mix( c, vec3( 0.95, 0.88, 0.75 ) * ( 0.1 + 0.6 * dot( c, vec3( 0.33 ) ) ), 0.55 );
    else if ( v < 2.0 ) c = mix( c, vec3( 0.5, 0.22, 0.14 ) * ( 0.25 + 1.2 * dot( c, vec3( 0.33 ) ) ), clamp( smoothstep( 0.24, 0.16, wx ) + smoothstep( 0.76, 0.84, wx ), 0.0, 1.0 ) );
    else if ( v < 3.0 ) c *= mix( mix( 1.0, 0.3, step( 0.55, fract( f.y * 28.0 ) ) ), 0.69, smoothstep( 0.008, 0.02, rL ) );
  }
  return c * mix( 0.8, 1.15, s2 );
}`;
const I_PARS = `
varying vec3 vGW; varying vec3 vGN; uniform vec4 uIR; uniform float uILit;
` + ROOM_GLSL + `
vec3 interiorCol() {
  vec3 iN = normalize( vGN ), rd = normalize( vGW - cameraPosition );
  if ( dot( iN, rd ) > 0.0 ) iN = - iN;
  if ( abs( iN.y ) > 0.5 ) return vec3( 0.0 );
  vec3 iT = normalize( vec3( - iN.z, 0.0, iN.x ) );
  vec3 d = vec3( dot( rd, iT ) / uIR.x, rd.y / uIR.y, max( - dot( rd, iN ), 0.02 ) / uIR.z );
  vec2 q = vec2( dot( vGW, iT ) / uIR.x, ( vGW.y - uIR.w ) / uIR.y ), bw = q + d.xy / d.z; // bw - точка на задней стене (для LOD)
  float sd = floor( dot( vGW, iN ) * 0.25 + 0.5 );
  float far = smoothstep( 0.035, 0.11, max( length( dFdx( q ) ), length( dFdy( q ) ) ) ); rLod = max( max( length( dFdx( bw ) ), length( dFdy( bw ) ) ), max( length( dFdx( q ) ), length( dFdy( q ) ) ) ); // 7.19: комната мельче ~25 px - средний цвет
  vec3 avg = uIR.z > 6.0 ? vec3( 0.3, 0.23, 0.16 ) : vec3( 0.24, 0.19, 0.14 );
  return ( far > 0.99 ? avg : mix( roomAt( q, d, sd, uIR.z > 6.0 ? 1.0 : 0.0 ), avg, far ) ) * mix( 0.08, 1.0, step( iH( vec3( floor( q ), sd ) ), uILit ) );
}
`;
function interiorCompile(sh) {
  Object.assign(sh.uniforms, INT_U[this.userData.sk.slice(1)] || INT_U.flat);
  shaderVertWorld(sh, ' varying vec3 vGN;');
  sh.vertexShader = sh.vertexShader.replace('#include <defaultnormal_vertex>', '#include <defaultnormal_vertex>\n  vGN = ( vec4( transformedNormal, 0.0 ) * viewMatrix ).xyz;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + I_PARS)
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance = interiorCol() * emissive;');
}
function interiorKey() { return 'int9-' + this.userData.sk; }
/** Стекло с комнатами: kind 'shop' | 'flat', k - яркость комнат. Только PBR. */
export function interiorMat(kind, k) {
  const m = new THREE.MeshStandardMaterial({ color: '#8c949e', roughness: 0.04, metalness: 1.0, emissive: '#ffffff', emissiveIntensity: k || 1 });
  m.userData.sk = 'i' + kind; m.userData.keepPatch = true; m.onBeforeCompile = interiorCompile; m.customProgramCacheKey = interiorKey; return m;
}

/* ---------- этап 7.14: подсветка снизу для материалов со своими картами (Пассаж: камень-текстура, лепнина) ----------
   Тот же свет, что у stoneMat (STONE_FL), но поверх обычного MeshStandardMaterial с map/normalMap/roughnessMap. */
function floodCompile(sh) {
  sh.uniforms.uFL = STONE_FL;
  if (this.userData.packedN) packedChunks(sh);
  shaderVertWorld(sh, '');
  const S = this.userData.str;
  if (S) { // 7.15: подтёки от дождя под карнизами и подоконниками (высоты - S.sill [y, длина], S.corn [y, длина]; пролёт B, доля окна в пролёте)
    sh.uniforms.uS0 = { value: new THREE.Vector4(S.ox, S.oz, S.ux, S.uz) }; sh.uniforms.uS1 = { value: new THREE.Vector4(S.B, S.by, S.win, 0) };
    sh.uniforms.uSs = { value: S.sill.map(function (q) { return new THREE.Vector2(q[0], q[1]); }) }; sh.uniforms.uSc = { value: S.corn.map(function (q) { return new THREE.Vector2(q[0], q[1]); }) };
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec4 uS0; uniform vec4 uS1; uniform vec2 uSs[' + S.sill.length + ']; uniform vec2 uSc[' + S.corn.length + '];\n'
      + 'float sH1( float x ) { return fract( sin( x * 12.9898 ) * 43758.5453 ); }\n'
      + 'float sCol( float s ) { float a = floor( s * 7.0 ), f = fract( s * 7.0 ); return mix( sH1( a ), sH1( a + 1.0 ), f * f * ( 3.0 - 2.0 * f ) ); }\n')
      .replace('#include <color_fragment>', `#include <color_fragment>
  { float sl = dot( vGW.xz - uS0.xy, uS0.zw ), yl = vGW.y - uS1.y, bf = fract( sl / uS1.x ) - 0.5, col = 0.35 + 0.65 * sCol( sl ) * sCol( sl * 0.37 + 5.0 ), st = 0.0;
    float win = smoothstep( uS1.z * 0.5 + 0.03, uS1.z * 0.5 - 0.03, abs( bf ) );
    for ( int i = 0; i < ` + S.sill.length + `; i++ ) { float d = uSs[ i ].x - yl; st += win * step( 0.0, d ) * pow( max( 0.0, 1.0 - d / ( uSs[ i ].y * ( 0.5 + col ) ) ), 1.5 ); }
    for ( int i = 0; i < ` + S.corn.length + `; i++ ) { float d = uSc[ i ].x - yl; st += step( 0.0, d ) * pow( max( 0.0, 1.0 - d / ( uSc[ i ].y * ( 0.4 + col ) ) ), 2.0 ) * col; }
    diffuseColor.rgb *= 1.0 - 0.5 * clamp( st, 0.0, 1.0 ) * col; sRain = st; }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n  roughnessFactor = mix( roughnessFactor, roughnessFactor * 0.55, clamp( sRain, 0.0, 1.0 ) * 0.6 );');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nfloat sRain = 0.0;');
  }
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vGW; uniform float uFL;')
    .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  { vec3 nW = normalize( ( vec4( normal, 0.0 ) * viewMatrix ).xyz ); vec2 hv = normalize( cameraPosition.xz - vGW.xz + 1e-4 );
    float fl = ( 0.25 + 0.75 * max( dot( nW.xz, hv ), 0.0 ) + 0.6 * max( - nW.y, 0.0 ) ) * mix( 0.28, 1.0, smoothstep( 30.0, 4.0, vGW.y ) );
    totalEmissiveRadiance += diffuseColor.rgb * uFL * fl * vec3( 1.0, 0.86, 0.66 ); }`);
}
function floodKey() { return 'flood2' + (this.userData.packedN ? 'p' : '') + (this.userData.str ? 's' + this.userData.str.sill.length + '-' + this.userData.str.corn.length : ''); }
/* 7.18: фото-материалы с картой n игры (RG - нормаль, B - шероховатость): normalMap и roughnessMap - одна и та же текстура,
   z нормали восстанавливается, шероховатость берётся из B (у three - из G). Ставится патчем PACKED_N, работает и вместе с floodPatch. */
function packedChunks(sh) {
  sh.fragmentShader = sh.fragmentShader
    .replace('vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;', 'vec3 mapN; mapN.xy = texture2D( normalMap, vNormalMapUv ).xy * 2.0 - 1.0; mapN.z = sqrt( max( 0.0, 1.0 - dot( mapN.xy, mapN.xy ) ) );')
    .replace('roughnessFactor *= texelRoughness.g;', 'roughnessFactor *= texelRoughness.b;');
}
function packedCompile(sh) { packedChunks(sh); }
function packedKey() { return 'pkn1'; }
/** Фото-материал: map/normalMap/roughnessMap придут из TEX[key] (applyPhoto в game.js). */
export function photoMat(key, o) {
  const m = new THREE.MeshStandardMaterial(Object.assign({ color: '#ffffff', roughness: 1, metalness: 0 }, o || {}));
  m.userData.photo = key; m.userData.packedN = true; m.onBeforeCompile = packedCompile; m.customProgramCacheKey = packedKey;
  return m;
}
/** Поставить фото-текстуры набора set ({ a, n }) на материал; rep - повторов на единицу UV. */
export function applyPhoto(m, set, rep) {
  if (!set || !set.a || !set.n) return false;
  const a = set.a.clone(), n = set.n.clone(); [a, n].forEach(function (t) { t.repeat.set(rep || 1, rep || 1); t.needsUpdate = true; });
  m.map = a; m.normalMap = n; m.roughnessMap = n; m.userData.packedN = true; m.needsUpdate = true; return true;
}
/** Подключить подсветку снизу к MeshStandardMaterial (карты остаются). */
export function floodPatch(m, str) { if (str) m.userData.str = str; m.onBeforeCompile = floodCompile; m.customProgramCacheKey = floodKey; return m; }
