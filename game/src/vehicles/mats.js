// Этап 3: материалы машин. Кузов - один материал на все машины: цвет, шероховатость, металл и признак краски
// (лак, цвет экземпляра батча) - в вершинах. Огни - отдельный светящийся материал: стоп-сигналы ярче при
// торможении (uBrake у каждой машины своё). Стёкла - прозрачные с отражениями. Надписи - атлас с вырезом по альфе.
import * as THREE from 'three';

function pbrVert(sh, tint) {
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 pbr;\nvarying vec3 vPbr;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPbr = pbr;');
  if (tint) {
    // цвет экземпляра батча красит только краску (pbr.z = 1), альфа - общее затемнение (обгоревшая машина).
    // В onBeforeCompile #include ещё не раскрыты - подменяем весь кусок.
    sh.vertexShader = sh.vertexShader.replace('#include <color_vertex>', THREE.ShaderChunk.color_vertex.replace('vColor *= getBatchingColor( getIndirectIndex( gl_DrawID ) );',
      'vec4 bcT = getBatchingColor( getIndirectIndex( gl_DrawID ) ); vColor.rgb *= mix( vec3( 1.0 ), bcT.rgb, step( 0.75, pbr.z ) ) * bcT.a;'));
  }
}
function pbrFrag(sh) {
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vPbr;')
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = vPbr.x;')
    .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = vPbr.y;')
    .replace('#include <lights_physical_fragment>', THREE.ShaderChunk.lights_physical_fragment.replace('material.clearcoat = clearcoat;', 'material.clearcoat = clearcoat * step( 0.25, vPbr.z );'));
}

export function carMats(pbr, clearcoat, envK) {
  const out = {};
  if (pbr) {
    const p = { color: '#ffffff', vertexColors: true, roughness: 1, metalness: 1, envMapIntensity: envK || 1 };
    out.body = clearcoat ? new THREE.MeshPhysicalMaterial(Object.assign({ clearcoat: 1, clearcoatRoughness: 0.08 }, p)) : new THREE.MeshStandardMaterial(p);
    out.body.onBeforeCompile = function (sh) { pbrVert(sh, true); pbrFrag(sh); };
    out.body.customProgramCacheKey = function () { return 'carvc' + (clearcoat ? 'cc' : ''); };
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
  out.glass = pbr ? new THREE.MeshStandardMaterial({ color: '#16202b', metalness: 0.25, roughness: 0.04, transparent: true, opacity: 0.55, envMapIntensity: 1.4, depthWrite: false })
    : new THREE.MeshLambertMaterial({ color: '#1a2430', transparent: true, opacity: 0.6, depthWrite: false });
  out.dec = pbr ? new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.45, metalness: 0, alphaTest: 0.5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })
    : new THREE.MeshLambertMaterial({ color: '#ffffff', alphaTest: 0.5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  // мигалки: свой материал у каждой машины (яркость меняется по фазе)
  out.lamp = function (hex) { return new THREE.MeshStandardMaterial({ color: '#000000', emissive: hex, emissiveIntensity: 2, roughness: 0.3 }); };
  [out.body, out.em, out.glass, out.dec].forEach(function (m) { m.userData.cached = true; });
  return out;
}
/** копия материала со своими uniform-ами (clone() в three.js не переносит onBeforeCompile) */
export function cloneMat(m) {
  const c = m.clone();
  c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey;
  c.userData = {}; for (const k in m.userData) { const v = m.userData[k]; c.userData[k] = v && typeof v === 'object' && 'value' in v ? { value: v.value } : v; }
  c.userData.cached = false;
  return c;
}
