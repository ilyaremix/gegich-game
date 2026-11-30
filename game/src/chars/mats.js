// Материалы персонажей (этап 4). Атлас наряда (цвет, sRGB) + атлас нормалей пола (RG - нормаль, B - шероховатость).
// Цвет вершин умножает текстуру: у тела белый, у навесок (кудри, фуражка, автомат) - их цвет на белом образце атласа.
// В атрибуте aRV: младшие 4 бита - область (0 тело, 1 волосы, 2 без тона, 3 шапка), старшие - вариант (15 - оружие).
import * as THREE from 'three';

const NRM = `
#ifdef USE_NORMALMAP_TANGENTSPACE
	vec4 nrT = texture2D( normalMap, vNormalMapUv );
	vec3 mapN = vec3( nrT.xy * 2.0 - 1.0, 0.0 );
	mapN.z = sqrt( saturate( 1.0 - dot( mapN.xy, mapN.xy ) ) );
	mapN.xy *= normalScale;
	normal = normalize( tbn * mapN );
#endif
`;

/** Общая часть: нормаль и шероховатость из одной карты (как у текстур земли), оружие прячется по варианту 15 */
function patch(sh, u) {
  sh.uniforms.uGun = u.uGun;
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aRV;\nuniform float uGun;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nif ( floor( aRV / 16.0 + 0.01 ) > 14.5 && uGun < 0.5 ) transformed = vec3( 0.0 );');
  sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_maps>', NRM)
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n#ifdef USE_NORMALMAP_TANGENTSPACE\nroughnessFactor = texture2D( normalMap, vNormalMapUv ).b;\n#endif');
}

/** Материал героя (Гегич, ДПС, Вася): у каждого персонажа своя копия (своё uGun), программа общая */
export function heroMat(pbr, albedo, nmap) {
  const p = { map: albedo, vertexColors: true };
  const m = pbr ? new THREE.MeshStandardMaterial(Object.assign(p, { normalMap: nmap || null, roughness: 1, metalness: 0, envMapIntensity: 0.55 })) : new THREE.MeshLambertMaterial(p);
  m.userData.uGun = { value: 0 };
  m.onBeforeCompile = function (sh) { patch(sh, this.userData); };
  m.customProgramCacheKey = function () { return 'hero' + (pbr ? 'p' : 'l') + (nmap ? 'n' : ''); };
  return m;
}
export function cloneHeroMat(m) {
  const c = m.clone(); c.userData = { uGun: { value: 0 } };
  c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey;
  return c;
}

/** Текстура атласа: без переворота (развёртка glTF), мипмапы, анизотропия */
export function charTex(renderer, url, srgb, done) {
  return new THREE.TextureLoader().load(url, (t) => { renderer.initTexture(t); if (done) done(t); }, undefined, () => { if (done) done(null); });
}
export function prepTex(t, renderer, srgb) {
  t.flipY = false; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy()); t.needsUpdate = true;
  return t;
}
