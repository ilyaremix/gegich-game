// Материал людей (этап 9.2, кожа - 9.3, skin.js): настоящие модели Microsoft Rocketbox из .glb (models.js) - атлас цвета (альфа - волосы и ресницы,
// отсекается alphaTest) и атлас «RG - нормаль, B - шероховатость» (из карт нормалей и блеска Rocketbox). Освещение - PBR
// (MeshStandardMaterial: свет фонарей и луны, отражения HDRI-окружения, тени). Кожа чуть глаже и с бликом, ткань - матовая
// (шероховатость из карты). В атрибуте aRV старшие 4 бита - вариант (15 - автомат толпы, прячется у героев).
// Образ Гегича из гаража (uTop/uBot) - лёгкий оттенок одежды выше/ниже пояса, только если образ выбран.
import * as THREE from 'three';
import { skinPatch, skinPhys } from './skin.js';

function lookUniforms(u) {
  u.uTop = { value: new THREE.Vector4(1, 1, 1, 0) }; u.uBot = { value: new THREE.Vector4(1, 1, 1, 0) }; u.uShoe = { value: new THREE.Vector4(1, 1, 1, 0) };
  u.uReg = { value: new THREE.Vector3(0.5, 1.5, 0.2) }; // колени, шея, середина голени (м, в позе покоя)
  return u;
}
/** совместимость: фото-нормали ткани прежних нарядов больше не нужны (у моделей свои карты), объект оставлен для game.js */
const FLATN = new THREE.DataTexture(new Uint8Array([128, 128, 255, 255]), 1, 1); FLATN.needsUpdate = true;
export const CLOTH = { uDen: { value: FLATN }, uLth: { value: FLATN }, uCK: { value: 0 } };

export const NRM_PACKED = `
#ifdef USE_NORMALMAP_TANGENTSPACE
	vec4 nrT = texture2D( normalMap, vNormalMapUv );
	vec3 mapN = vec3( nrT.xy * 2.0 - 1.0, 0.0 );
	mapN.z = sqrt( saturate( 1.0 - dot( mapN.xy, mapN.xy ) ) );
	mapN.xy *= normalScale;
	normal = normalize( tbn * mapN );
#endif
`;
export const ROUGH_PACKED = `#include <roughnessmap_fragment>
#ifdef USE_NORMALMAP_TANGENTSPACE
roughnessFactor = texture2D( normalMap, vNormalMapUv ).b;
#endif`;

// 9.8: пряди (класс «волосы», альфа <= 0,7) - не жёсткий срез по 0,5, а сито по покрытию (шум по пикселю экрана):
// край причёски, брови и борода мягкие, как у MetaHuman, без сортировки прозрачного. Остальные классы (альфа >= 0,74) - как раньше.
const HAIR_DITHER = `{ float ha = diffuseColor.a;
  if ( ha < 0.74 ) { float hn = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) );
    if ( clamp( ha / 0.7, 0.0, 1.0 ) < hn * 0.85 + 0.08 ) discard; } }`;

function patch(sh, u) {
  sh.uniforms.uGun = u.uGun; sh.uniforms.uTop = u.uTop; sh.uniforms.uBot = u.uBot; sh.uniforms.uReg = u.uReg;
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aRV;\nuniform float uGun;\nvarying float vH;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvH = position.y;\nif ( floor( aRV / 16.0 + 0.01 ) > 14.5 && uGun < 0.5 ) transformed = vec3( 0.0 );');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vH;\nuniform vec4 uTop, uBot;\nuniform vec3 uReg;')
    .replace('#include <color_fragment>', `#include <color_fragment>
{ float up = step( uReg.x + 0.4, vH ); vec4 tc = mix( uBot, uTop, up ); float l = dot( diffuseColor.rgb, vec3( 0.3, 0.59, 0.11 ) );
  diffuseColor.rgb = mix( diffuseColor.rgb, l * tc.rgb * 1.9, tc.a * 0.35 ); }`)
    .replace('#include <alphatest_fragment>', HAIR_DITHER + '\n#include <alphatest_fragment>')
    .replace('#include <normal_fragment_maps>', NRM_PACKED + '\n// SKN')
    .replace('#include <roughnessmap_fragment>', ROUGH_PACKED);
}

/** Материал героя из .glb: albedo - атлас цвета (альфа - класс материала), nmap - атлас «нормаль + шероховатость».
 *  С 9.3 на Средне+ - MeshPhysicalMaterial с кожей (skin.js): поры, влажный блеск, sheen, анизотропия волос, металл, свет по контуру. */
export function realMat(pbr, albedo, nmap) {
  const p = { map: albedo, vertexColors: true, alphaTest: 0.04, side: THREE.DoubleSide };   // срез прядей - HAIR_DITHER
  const m = pbr ? skinPhys(new THREE.MeshPhysicalMaterial(Object.assign(p, { normalMap: nmap || null, roughness: 1, metalness: 0, envMapIntensity: 0.7 })), true)
    : new THREE.MeshLambertMaterial(p);
  if (m.normalScale) m.normalScale.set(1, -1); // как у GLTFLoader без касательных (нормали в стиле glTF/OpenGL)
  m.userData.uGun = { value: 0 }; lookUniforms(m.userData);
  m.onBeforeCompile = function (sh) { patch(sh, this.userData); if (pbr) skinPatch(sh, { cls: true }); };
  m.customProgramCacheKey = function () { return 'real4' + (pbr ? 'p' : 'l') + (nmap ? 'n' : ''); };
  return m;
}
export function cloneHeroMat(m) {
  const c = m.clone(); c.userData = lookUniforms({ uGun: { value: 0 } });
  c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey;
  return c;
}
