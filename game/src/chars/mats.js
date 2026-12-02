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
// 7.18: фактура ткани - фото-нормали Poly Haven: джинсы (denim_fabric) ниже пояса, кожа куртки (leather_white) выше; на коже тела нет
{ float lo = step( vH, 0.98 ) * clothK, hi = ( 1.0 - step( vH, 0.98 ) ) * step( vH, uReg.y ) * clothK;
  vec2 dn = texture2D( uDen, vNormalMapUv * 26.0 ).xy * 2.0 - 1.0, lt = texture2D( uLth, vNormalMapUv * 9.0 ).xy * 2.0 - 1.0;
  mapN.xy += ( dn * lo * 0.7 + lt * hi * 0.55 ) * uCK; mapN.z = sqrt( saturate( 1.0 - dot( mapN.xy, mapN.xy ) ) ); }
	normal = normalize( tbn * mapN );
// 7.17: складки ткани - поперечные морщины (гуще у локтей и колен, по высоте в позе покоя), неровные по развёртке; кожа - почти без них
{ float kn = uReg.x - 0.04, fz = step( uReg.z * 0.4, vH ) * step( vH, uReg.y - 0.02 );
  float zone = 0.35 + exp( - ( vH - kn ) * ( vH - kn ) / 0.006 ) + exp( - ( vH - 1.13 ) * ( vH - 1.13 ) / 0.004 ) + 0.6 * step( vH, kn - 0.12 );
  vec2 cu = vNormalMapUv; float hC = fz * zone * ( 0.5 + 0.5 * sin( vH * 62.0 + ( cu.x + cu.y ) * 110.0 + sin( cu.x * 14.0 + cu.y * 9.0 ) * 2.0 ) ) * 0.0035 * clothK;
  vec3 sp = - vViewPosition, sx = dFdx( sp ), sy = dFdy( sp ), r1 = cross( sy, normal ), r2 = cross( normal, sx ); float det = dot( sx, r1 );
  vec2 dH = vec2( dFdx( hC ), dFdy( hC ) ); vec3 g = sign( det ) * ( dH.x * r1 + dH.y * r2 ); normal = normalize( abs( det ) * normal - g ); }
#endif
`;

/* этап 5.3: образ Гегича - перекраска белой куртки, синих джинсов и белых кроссовок. Область - по высоте точки
   в позе покоя (до скиннинга) и по цвету атласа: белое выше колен - куртка, белое ниже середины голени - кроссовки,
   синее - джинсы. Тени и складки атласа сохраняются (новый цвет x яркость / яркость исходной ткани). */
const LOOK_FRAG = `
if ( uTop.a + uBot.a + uShoe.a > 0.0 ) {
  vec3 cc = diffuseColor.rgb; float lum = dot( cc, vec3( 0.2126, 0.7152, 0.0722 ) );
  float sat = max( cc.r, max( cc.g, cc.b ) ) - min( cc.r, min( cc.g, cc.b ) );
  float wht = ( 1.0 - smoothstep( 0.1, 0.22, sat ) ) * smoothstep( 0.06, 0.2, lum );
  float blu = smoothstep( 0.05, 0.12, cc.b - max( cc.r, cc.g ) ) * step( vH, uReg.y );
  float top = wht * step( uReg.x, vH ) * step( vH, uReg.y + 0.06 ) * uTop.a, sho = wht * step( vH, uReg.z ) * uShoe.a, bot = blu * uBot.a;
  cc = mix( cc, uTop.rgb * clamp( lum / 0.8, 0.0, 1.3 ), top );
  cc = mix( cc, uShoe.rgb * clamp( lum / 0.8, 0.0, 1.3 ), sho );
  cc = mix( cc, uBot.rgb * clamp( lum / 0.11, 0.0, 1.6 ), bot );
  diffuseColor.rgb = cc;
}
{ vec3 ck = diffuseColor.rgb; float sk = smoothstep( 0.04, 0.1, ck.r - ck.b ) * step( ck.b, ck.g ) * smoothstep( 0.1, 0.2, ck.r ); clothK = 1.0 - sk; }`;
function lookUniforms(u) {
  u.uTop = { value: new THREE.Vector4(1, 1, 1, 0) }; u.uBot = { value: new THREE.Vector4(1, 1, 1, 0) }; u.uShoe = { value: new THREE.Vector4(1, 1, 1, 0) };
  u.uReg = { value: new THREE.Vector3(0.5, 1.5, 0.2) }; // колени, шея, середина голени (м, в позе покоя)
  return u;
}

/** 7.18: фото-нормали ткани (ставит game.js, когда загрузились текстуры denim/leather) */
const FLATN = new THREE.DataTexture(new Uint8Array([128, 128, 255, 255]), 1, 1); FLATN.needsUpdate = true;
export const CLOTH = { uDen: { value: FLATN }, uLth: { value: FLATN }, uCK: { value: 0 } };

/** Общая часть: нормаль и шероховатость из одной карты (как у текстур земли), оружие прячется по варианту 15 */
function patch(sh, u) {
  sh.uniforms.uDen = CLOTH.uDen; sh.uniforms.uLth = CLOTH.uLth; sh.uniforms.uCK = CLOTH.uCK;
  sh.uniforms.uGun = u.uGun; sh.uniforms.uTop = u.uTop; sh.uniforms.uBot = u.uBot; sh.uniforms.uShoe = u.uShoe; sh.uniforms.uReg = u.uReg;
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aRV;\nuniform float uGun;\nvarying float vH;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvH = position.y;\nif ( floor( aRV / 16.0 + 0.01 ) > 14.5 && uGun < 0.5 ) transformed = vec3( 0.0 );');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vH;\nuniform vec4 uTop, uBot, uShoe;\nuniform vec3 uReg;\nfloat clothK = 1.0;\nuniform sampler2D uDen, uLth; uniform float uCK;')
    .replace('#include <color_fragment>', '#include <color_fragment>\n' + LOOK_FRAG)
    .replace('#include <normal_fragment_maps>', NRM)
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n#ifdef USE_NORMALMAP_TANGENTSPACE\nroughnessFactor = texture2D( normalMap, vNormalMapUv ).b;\n#endif');
}

/** Материал героя (Гегич, ДПС, Вася): у каждого персонажа своя копия (своё uGun), программа общая */
export function heroMat(pbr, albedo, nmap) {
  const p = { map: albedo, vertexColors: true };
  const m = pbr ? new THREE.MeshStandardMaterial(Object.assign(p, { normalMap: nmap || null, roughness: 1, metalness: 0, envMapIntensity: 0.55 })) : new THREE.MeshLambertMaterial(p);
  m.userData.uGun = { value: 0 }; lookUniforms(m.userData);
  m.onBeforeCompile = function (sh) { patch(sh, this.userData); };
  m.customProgramCacheKey = function () { return 'hero3' + (pbr ? 'p' : 'l') + (nmap ? 'n' : ''); };
  return m;
}
export function cloneHeroMat(m) {
  const c = m.clone(); c.userData = lookUniforms({ uGun: { value: 0 } }); c.userData.mix = !!m.userData.mix;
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

/* ---------- этап 9: материал моделей Mixamo (Soldier, Michelle): их альбедо + карта «RG нормаль, B шероховатость» ----------
   Без перекраски образов Гегича и складок ткани (у моделей свои нормали). uTop/uBot (образ) - лёгкий оттенок выше/ниже пояса. */
function mixPatch(sh, u) {
  sh.uniforms.uGun = u.uGun; sh.uniforms.uTop = u.uTop; sh.uniforms.uBot = u.uBot; sh.uniforms.uReg = u.uReg;
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aRV;\nuniform float uGun;\nvarying float vH;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvH = position.y;\nif ( floor( aRV / 16.0 + 0.01 ) > 14.5 && uGun < 0.5 ) transformed = vec3( 0.0 );');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vH;\nuniform vec4 uTop, uBot;\nuniform vec3 uReg;')
    .replace('#include <color_fragment>', `#include <color_fragment>
{ float up = step( uReg.x + 0.35, vH ); vec4 tc = mix( uBot, uTop, up ); diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * tc.rgb * 1.7, tc.a * 0.55 ); }`)
    .replace('#include <normal_fragment_maps>', `#ifdef USE_NORMALMAP_TANGENTSPACE
	vec4 nrT = texture2D( normalMap, vNormalMapUv ); vec3 mapN = vec3( nrT.xy * 2.0 - 1.0, 0.0 ); mapN.z = sqrt( saturate( 1.0 - dot( mapN.xy, mapN.xy ) ) ); mapN.xy *= normalScale; normal = normalize( tbn * mapN );
#endif`)
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n#ifdef USE_NORMALMAP_TANGENTSPACE\nroughnessFactor = texture2D( normalMap, vNormalMapUv ).b;\n#endif');
}
export function mixMat(pbr, albedo, nmap) {
  const p = { map: albedo, vertexColors: true };
  const m = pbr ? new THREE.MeshStandardMaterial(Object.assign(p, { normalMap: nmap || null, roughness: 1, metalness: 0, envMapIntensity: 0.6 })) : new THREE.MeshLambertMaterial(p);
  m.userData.uGun = { value: 0 }; lookUniforms(m.userData); m.userData.mix = true;
  m.onBeforeCompile = function (sh) { mixPatch(sh, this.userData); };
  m.customProgramCacheKey = function () { return 'mix1' + (pbr ? 'p' : 'l') + (nmap ? 'n' : ''); };
  return m;
}
