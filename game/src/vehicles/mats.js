// Этап 3: материалы машин. Кузов - один материал на все машины: цвет, шероховатость, металл и признак краски
// (лак, цвет экземпляра батча) - в вершинах. Огни - отдельный светящийся материал: стоп-сигналы ярче при
// торможении (uBrake у каждой машины своё). Стёкла - прозрачные с отражениями. Надписи - атлас с вырезом по альфе.
import * as THREE from 'three';

function pbrVert(sh, tint) {
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 pbr;\nvarying vec3 vPbr;\nvarying vec3 vObj;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPbr = pbr; vObj = position;');
  if (tint) {
    // цвет экземпляра батча красит только краску (pbr.z = 1), альфа - общее затемнение (обгоревшая машина).
    // В onBeforeCompile #include ещё не раскрыты - подменяем весь кусок.
    sh.vertexShader = sh.vertexShader.replace('#include <color_vertex>', THREE.ShaderChunk.color_vertex.replace('vColor *= getBatchingColor( getIndirectIndex( gl_DrawID ) );',
      'vec4 bcT = getBatchingColor( getIndirectIndex( gl_DrawID ) ); vColor.rgb *= mix( vec3( 1.0 ), bcT.rgb, step( 0.75, pbr.z ) ) * bcT.a;'));
  }
}
// 7.17: краски приглушённее (насыщенность x0,65), матовый брезент тентов (pbr.x 0,86-0,905, не металл) - складки между дугами,
// волны ткани, грязь снизу, люверсы и верёвка по низу; резина шин (pbr.x > 0,905) - протектор: шашки по окружности, продольные канавки. Рельеф - по производным.
const CAR_MAT = `
  { float lum = dot( diffuseColor.rgb, vec3( 0.299, 0.587, 0.114 ) ); diffuseColor.rgb = mix( vec3( lum ), diffuseColor.rgb, 0.65 );
    float fab = step( 0.86, vPbr.x ) * step( vPbr.x, 0.905 ) * step( vPbr.y, 0.05 ), rub = step( 0.905, vPbr.x ) * step( vPbr.y, 0.05 );
    float rib = abs( sin( vObj.z * 4.8 ) ), wr = sin( vObj.z * 17.0 + sin( vObj.y * 9.0 ) * 1.5 ) * 0.3 + sin( vObj.y * 23.0 + vObj.z * 3.0 ) * 0.15;
    float ang = atan( vObj.y, vObj.z ), blk = step( 0.35, fract( ang * 7.64 + step( 0.0, vObj.x ) * 0.5 ) ), grv = smoothstep( 0.012, 0.004, abs( abs( vObj.x ) - 0.05 ) );
    cH = fab * ( sqrt( rib ) * 0.6 + wr * 0.25 ) + rub * ( blk * ( 1.0 - grv ) ) * 0.25;
    float dirt = smoothstep( 1.45, 0.95, vObj.y ) * fab;
    float gy = vObj.y - 1.355, gz = ( fract( vObj.z * 2.6 ) - 0.5 ) / 2.6, grm = fab * smoothstep( 0.02, 0.012, length( vec2( gy, gz ) ) ), rope = fab * smoothstep( 0.012, 0.004, abs( vObj.y - 1.315 ) );
    cH += ( grm + rope ) * 0.4;
    diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.55, 0.52, 0.45 ), rope * 0.8 );
    diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.5, 0.5, 0.52 ), grm * smoothstep( 0.004, 0.01, length( vec2( gy, gz ) ) ) );
    diffuseColor.rgb *= mix( 1.0, ( 0.82 + 0.18 * sqrt( rib ) ) * mix( 1.0, 0.55, dirt ), fab * ( 1.0 - grm ) * ( 1.0 - rope ) ) * mix( 1.0, 0.7 + 0.3 * blk * ( 1.0 - grv ), rub );
    if ( vPbr.z > 0.1 && vPbr.z < 0.2 ) { // оружейная сталь (7.17): потёртые до блеска кромки и продольные царапины
      #ifdef FLAT_SHADED
      float ew = 0.0; // 11: вариант без нормалей (пустая заготовка детали) - vNormal нет; такой меш ничего не рисует
      #else
      float ew = smoothstep( 0.3, 1.0, length( fwidth( vNormal ) ) );
      #endif
      float sc = step( 0.965, fract( sin( dot( floor( vObj * vec3( 700.0, 700.0, 30.0 ) ), vec3( 12.9898, 78.233, 37.719 ) ) ) * 43758.5453 ) );
      cW = max( ew, sc * 0.7 ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.6, 0.61, 0.63 ), cW ); } }`;
function pbrFrag(sh) {
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vPbr;\nvarying vec3 vObj;\nfloat cH = 0.0; float cW = 0.0;')
    .replace('#include <color_fragment>', '#include <color_fragment>' + CAR_MAT)
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  { vec3 sp = - vViewPosition, sx = dFdx( sp ), sy = dFdy( sp ), r1 = cross( sy, normal ), r2 = cross( normal, sx ); float det = dot( sx, r1 );
    vec2 dH = vec2( dFdx( cH ), dFdy( cH ) ) * 0.5; vec3 g = sign( det ) * ( dH.x * r1 + dH.y * r2 ); normal = normalize( abs( det ) * normal - g ); }`)
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix( vPbr.x, 0.2, cW );\nif ( vPbr.z > 0.9 ) roughnessFactor = min( roughnessFactor, 0.2 );') // 9.5: основная краска - глубокий металлик под лаком
    .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = vPbr.y;\nif ( vPbr.z > 0.9 ) metalnessFactor = max( metalnessFactor, 0.7 );')
    .replace('#include <lights_physical_fragment>', THREE.ShaderChunk.lights_physical_fragment.replace('material.clearcoat = clearcoat;', 'material.clearcoat = clearcoat * step( 0.25, vPbr.z );'));
}

export function carMats(pbr, clearcoat, envK) {
  const out = {};
  if (pbr) {
    const p = { color: '#ffffff', vertexColors: true, roughness: 1, metalness: 1, envMapIntensity: envK || 1 };
    out.body = clearcoat ? new THREE.MeshPhysicalMaterial(Object.assign({ clearcoat: 1, clearcoatRoughness: 0.03 }, p, { envMapIntensity: (envK || 1) * 1.3 })) : new THREE.MeshStandardMaterial(p);
    out.body.onBeforeCompile = function (sh) { pbrVert(sh, true); pbrFrag(sh); };
    out.body.customProgramCacheKey = function () { return 'carvc2' + (clearcoat ? 'cc' : ''); };
    out.em = new THREE.MeshStandardMaterial({ color: '#000000', vertexColors: true, roughness: 0.25, metalness: 0, emissive: '#ffffff', emissiveIntensity: 2.6 });
  } else {
    out.body = new THREE.MeshLambertMaterial({ color: '#ffffff', vertexColors: true });
    out.body.onBeforeCompile = function (sh) { pbrVert(sh, true); };
    out.body.customProgramCacheKey = function () { return 'carvcl'; };
    out.em = new THREE.MeshLambertMaterial({ color: '#000000', vertexColors: true, emissive: '#ffffff', emissiveIntensity: 2.2 });
  }
  // огни: свечение = цвет вершины; у стоп-сигналов (pbr.z = 1) - тусклые габариты, при торможении ярко
  out.em.userData.uBrake = { value: 0 };
  out.em.onBeforeCompile = function (sh) {
    sh.uniforms.uBrake = this.userData.uBrake;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 pbr;\nvarying float vBr;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBr = pbr.z;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uBrake;\nvarying float vBr;')
      .replace('vec3 totalEmissiveRadiance = emissive;', 'vec3 totalEmissiveRadiance = emissive * vColor.rgb * mix( 1.0, 0.3 + 0.75 * uBrake, vBr );');
  };
  out.em.customProgramCacheKey = function () { return 'carem' + (pbr ? 'p' : 'l'); };
  out.glass = pbr ? new THREE.MeshPhysicalMaterial({ color: '#0a0e13', metalness: 0.15, roughness: 0.03, reflectivity: 0.95, transparent: true, opacity: 0.86, envMapIntensity: 1.8, depthWrite: false }) // 9.5: глубокая тонировка, стекло как зеркало
    : new THREE.MeshLambertMaterial({ color: '#1a2430', transparent: true, opacity: 0.6, depthWrite: false });
  out.dec = pbr ? new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.45, metalness: 0, alphaTest: 0.5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })
    : new THREE.MeshLambertMaterial({ color: '#ffffff', alphaTest: 0.5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  // мигалки: свой материал у каждой машины (яркость меняется по фазе)
  out.lamp = function (hex) { return new THREE.MeshStandardMaterial({ color: '#000000', emissive: hex, emissiveIntensity: 2, roughness: 0.3 }); };
  [out.body, out.em, out.glass, out.dec].forEach(function (m) { m.userData.cached = true; });
  return out;
}
/* трещины на стёклах (этап 3.2): лучи и кольца от места удара в координатах машины, радиус растёт с uCrack */
const CRACK = `
if ( uCrack > 0.001 ) {
  vec3 cd = vLP - uCrackP; float cr = length( cd ) + 0.001;
  float ang = atan( cd.y, cd.x + cd.z * 0.7 ), jit = sin( cr * 9.0 + ang * 3.0 ) * 0.12;
  float ray = abs( fract( ang * 1.9 + jit ) - 0.5 ) * 2.0;
  float rayL = 1.0 - smoothstep( 0.0, 0.05 / max( cr, 0.12 ), ray );
  float ring = ( 1.0 - smoothstep( 0.0, 0.05, abs( fract( cr * 3.2 + jit ) - 0.5 ) ) ) * step( cr, uCrack * 1.4 );
  float ck = clamp( rayL + ring * 0.5, 0.0, 1.0 ) * smoothstep( uCrack * 2.8, uCrack * 1.5, cr );
  ck = max( ck, step( 1.0, uCrack ) * 0.35 );
  diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.8, 0.84, 0.88 ), ck * 0.85 );
  diffuseColor.a = mix( diffuseColor.a, 0.93, ck );
}`;
export function crackPatch(m) {
  m.userData.uCrack = { value: 0 }; m.userData.uCrackP = { value: new THREE.Vector3(0, 1.2, -1) };
  m.onBeforeCompile = function (sh) {
    sh.uniforms.uCrack = this.userData.uCrack; sh.uniforms.uCrackP = this.userData.uCrackP;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLP = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLP;\nuniform float uCrack;\nuniform vec3 uCrackP;')
      .replace('#include <alphamap_fragment>', '#include <alphamap_fragment>\n' + CRACK);
  };
  m.customProgramCacheKey = function () { return 'carglass' + (m.isMeshStandardMaterial ? 's' : 'l'); };
  return m;
}
/** копия материала со своими uniform-ами (clone() в three.js не переносит onBeforeCompile) */
export function cloneMat(m) {
  const c = m.clone();
  c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey;
  c.userData = {}; for (const k in m.userData) { const v = m.userData[k]; c.userData[k] = v && typeof v === 'object' && 'value' in v ? { value: v.value } : v; }
  c.userData.cached = false;
  return c;
}
