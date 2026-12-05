// Этап 12: материал военной техники. Один MeshStandardMaterial на все корпуса: цвет, шероховатость, металл и вид поверхности -
// в вершинах (атрибут pbr = [шероховатость, металл, вид]). Вид (pbr.z):
//   >= 0,9 - краска с камуфляжем: пятна по координатам модели (резкие края, не зависят от плотности сетки), масштаб пятен
//            от 0,9 (1,2 м) до 1,0 (3,6 м); палитра - от цвета вершины (светлее/песок, темнее/бурый, почти чёрный);
//   0,6-0,7 - сталь (потёртая, блестит на кромках); 0,45-0,55 - резина; 0,3-0,4 - гусеница (траки по uv.x, едут - uTrk);
//   0       - как есть (цвет вершины).
// На всём: сколы краски на острых кромках (по fwidth нормали), пыль на горизонтальном, грязь снизу, мелкий рельеф литой брони,
// заклёпки и швы листов (по координатам модели), разброс шероховатости. Рельеф - по производным высоты (как bump map).
import * as THREE from 'three';

const NOISE = `
float mlH( vec3 p ) { return fract( sin( dot( p, vec3( 127.1, 311.7, 74.7 ) ) ) * 43758.5453 ); }
float mlN( vec3 p ) { vec3 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f );
  return mix( mix( mix( mlH( i ), mlH( i + vec3( 1, 0, 0 ) ), f.x ), mix( mlH( i + vec3( 0, 1, 0 ) ), mlH( i + vec3( 1, 1, 0 ) ), f.x ), f.y ),
    mix( mix( mlH( i + vec3( 0, 0, 1 ) ), mlH( i + vec3( 1, 0, 1 ) ), f.x ), mix( mlH( i + vec3( 0, 1, 1 ) ), mlH( i + vec3( 1, 1, 1 ) ), f.x ), f.y ), f.z ); }
float mlF( vec3 p ) { return mlN( p ) * 0.55 + mlN( p * 2.13 + 7.1 ) * 0.3 + mlN( p * 4.7 + 3.3 ) * 0.15; }
`;

const FRAG = `
  { float kind = vMl.z; mlH0 = 0.0; mlW = 0.0;
    vec3 p = vMo;
    #ifdef FLAT_SHADED
    float edge = 0.0;
    #else
    float edge = smoothstep( 0.25, 0.9, length( fwidth( vNormal ) ) );
    #endif
    vec3 base = diffuseColor.rgb;
    if ( kind > 0.85 ) {
      // камуфляж: 4 цвета, резкие пятна (fwidth - без лесенки)
      float sc = mix( 1.2, 3.6, clamp( ( kind - 0.9 ) * 10.0, 0.0, 1.0 ) );
      vec3 q = p / sc + vec3( uSeed, 0.0, uSeed * 0.37 );
      float n1 = mlF( q ), n2 = mlF( q * 1.3 + 11.0 ), w1 = fwidth( n1 ) + 0.002, w2 = fwidth( n2 ) + 0.002;
      vec3 c1 = base, c2 = base * vec3( 0.62, 0.52, 0.4 ) + vec3( 0.025, 0.012, 0.0 ), c3 = mix( base, vec3( 0.55, 0.5, 0.36 ), 0.42 ), c4 = base * 0.38;
      vec3 c = mix( c1, c2, smoothstep( 0.55 - w1, 0.55 + w1, n1 ) );
      c = mix( c, c3, smoothstep( 0.66 - w2, 0.66 + w2, n2 ) * ( 1.0 - smoothstep( 0.53, 0.57, n1 ) ) );
      c = mix( c, c4, smoothstep( 0.74 - w1, 0.74 + w1, n1 ) );
      base = c;
      // 15.6: авиация (вид > 0,955) - низ светло-серо-голубой, как у настоящих Су-25 и Ми-24 (граница по нормали, мягко)
      if ( kind > 0.955 ) base = mix( base, vec3( 0.47, 0.53, 0.57 ), smoothstep( -0.15, -0.55, vMn.y ) );
      // выцветание и подтёки сверху вниз
      float st = mlN( vec3( p.x * 6.0, p.y * 0.6, p.z * 6.0 ) );
      base *= 0.9 + 0.16 * st;
    }
    if ( kind > 0.85 || ( kind > 0.55 && kind < 0.75 ) ) {
      // швы листов (у самолёта и вертолёта - мельче и с заклёпками): сетка по координатам модели
      vec3 g = p * mix( vec3( 0.5, 0.72, 0.42 ), vec3( 1.15, 1.5, 0.9 ), uPanel ), fg = 0.5 - abs( fract( g ) - 0.5 );
      float dS = min( min( fg.x, fg.z ), fg.y ), fw = fwidth( g.x + g.y + g.z ) * 0.7 + 0.004;
      float seam = 1.0 - smoothstep( 0.006, 0.006 + fw, dS );
      vec3 rf = fract( p * 17.0 ) - 0.5;
      float riv = uPanel * smoothstep( 0.22, 0.1, length( rf ) ) * step( 0.02, dS ) * step( dS, 0.05 );
      mlH0 += -seam * 0.35 + riv * 0.4 + ( mlN( p * 22.0 ) - 0.5 ) * mix( 0.18, 0.04, uPanel ); // литая броня - мелкая неровность
      base *= 1.0 - seam * 0.13 + riv * 0.04;
    }
    if ( kind > 0.55 && kind < 0.75 ) { // сталь: царапины вдоль, светлые кромки
      float scr = step( 0.97, mlH( floor( p * vec3( 300.0, 40.0, 300.0 ) ) ) );
      mlW = max( edge, scr * 0.6 ); base = mix( base, vec3( 0.55, 0.56, 0.57 ), mlW * 0.7 );
    } else if ( kind > 0.85 ) { // сколы краски на кромках - видно грунт и металл
      float chip = edge * smoothstep( 0.45, 0.65, mlN( p * 14.0 ) );
      base = mix( base, mix( vec3( 0.3, 0.29, 0.26 ), vec3( 0.5, 0.5, 0.5 ), step( 0.7, mlN( p * 31.0 ) ) ), chip );
      mlW = chip * 0.5;
    }
    if ( kind > 0.28 && kind < 0.42 ) { // гусеница: траки по длине ленты (uv.x - метры), грунтозацепы, пальцы
      float u = vMuv.x * 6.4 + ( vMo.x > 0.0 ? uTrk.y : uTrk.x ) * 6.4, f = fract( u );
      float lug = smoothstep( 0.08, 0.16, f ) * smoothstep( 0.62, 0.54, f ), pin = smoothstep( 0.86, 0.9, f ) * smoothstep( 0.98, 0.94, f );
      float mid = smoothstep( 0.05, 0.09, abs( vMuv.y - 0.5 ) );
      mlH0 = lug * mid * 0.9 + pin * 0.5;
      base *= mix( 0.45, 1.0, lug * mid ) * ( 0.85 + 0.3 * mlN( p * 8.0 ) );
      mlW = lug * mid * 0.6; base = mix( base, vec3( 0.42, 0.41, 0.38 ), mlW * edge );
    }
    if ( kind > 0.45 && kind < 0.55 ) { mlH0 = ( mlN( p * 40.0 ) - 0.5 ) * 0.15; }
    // пыль и грязь: на горизонтальном (нормаль в модели вверх) - пыль, снизу - бурая грязь
    float dust = smoothstep( 0.55, 0.95, vMn.y ) * smoothstep( 0.35, 0.75, mlF( p * 1.7 + 4.0 ) ) * uDust;
    float mud = smoothstep( uMudH, uMudH - 0.7, p.y ) * smoothstep( 0.3, 0.7, mlF( p * vec3( 2.5, 5.0, 2.5 ) ) ) * uDust;
    base = mix( base, vec3( 0.48, 0.43, 0.36 ), dust * 0.3 );
    base = mix( base, vec3( 0.22, 0.18, 0.14 ), mud * 0.7 );
    // 15: копоть у выхлопа и дульного среза (uSoot: центр в координатах модели и радиус; x > 0 - зеркально на оба борта), вытянута вдоль z
    float soot = 0.0;
    if ( uSoot.w > 0.0 ) { vec3 sp = p; if ( uSoot.x > 0.0 ) sp.x = abs( sp.x ); vec3 dq = ( sp - uSoot.xyz ) / uSoot.w; dq.z *= 0.55;
      soot = smoothstep( 1.0, 0.1, length( dq ) ) * ( 0.5 + 0.5 * mlF( p * 7.0 ) ); base = mix( base, vec3( 0.045, 0.04, 0.035 ), soot * 0.88 ); }
    // 15: обгорание (uBurn: 0 - целая, до 0,45 - подбита пятнами копоти, 1 - сгоревший остов: краска выгорела до ржаво-чёрного)
    float burn = 0.0;
    if ( uBurn > 0.0 ) { float bn = mlF( p * 1.4 + 2.0 ), th = 1.0 - uBurn * 0.95; burn = smoothstep( th - 0.07, th + 0.07, bn );
      vec3 ch = mix( vec3( 0.035, 0.033, 0.031 ), vec3( 0.085, 0.08, 0.075 ), smoothstep( 0.4, 0.8, mlN( p * 2.3 + 5.0 ) ) );
      ch = mix( ch, vec3( 0.11, 0.055, 0.03 ), smoothstep( 0.62, 0.8, mlN( p * 3.1 ) ) * smoothstep( 0.8, 1.0, uBurn ) );
      base = mix( base, ch, burn ); soot = max( soot, burn ); mlBn = burn; }
    mlR = clamp( vMl.x + dust * 0.15 + mud * 0.1 + soot * 0.25 - mlW * 0.35 + ( mlN( p * 5.0 ) - 0.5 ) * 0.12, 0.08, 1.0 );
    mlR = mix( mlR, 0.95, burn );
    diffuseColor.rgb = base;
  }`;

/** материалы техники: paint - корпус (свой шейдер), остальное (огни, стёкла) - машинные */
export function milMats(pbr, carM) {
  const U = { uSeed: { value: 0 }, uTrk: { value: new THREE.Vector2() }, uDust: { value: 1 }, uMudH: { value: 1.0 }, uPanel: { value: 0 }, uSoot: { value: new THREE.Vector4() }, uBurn: { value: 0 } };
  const m = pbr ? new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 1, metalness: 1, envMapIntensity: 1 })
    : new THREE.MeshLambertMaterial({ color: '#ffffff', vertexColors: true });
  m.userData.U = U; m.side = THREE.DoubleSide; m.shadowSide = THREE.FrontSide; // 15.7: тонкие детали (корни крыльев, торцы) не просвечивают
  m.onBeforeCompile = function (sh) {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 pbr;\nvarying vec3 vMl;\nvarying vec3 vMo;\nvarying vec3 vMn;\nvarying vec2 vMuv;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvMl = pbr; vMo = position; vMn = normal; vMuv = uv;');
    if (!pbr) {
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vMl;\nvarying vec3 vMo;\nvarying vec3 vMn;\nvarying vec2 vMuv;\nuniform float uSeed; uniform vec2 uTrk; uniform float uDust; uniform float uMudH; uniform float uPanel; uniform vec4 uSoot; uniform float uBurn;\nfloat mlH0 = 0.0; float mlW = 0.0; float mlR = 0.8; float mlBn = 0.0;\n#define FLAT_SHADED\n' + NOISE)
        .replace('#include <color_fragment>', '#include <color_fragment>' + FRAG);
      return;
    }
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vMl;\nvarying vec3 vMo;\nvarying vec3 vMn;\nvarying vec2 vMuv;\nuniform float uSeed; uniform vec2 uTrk; uniform float uDust; uniform float uMudH; uniform float uPanel; uniform vec4 uSoot; uniform float uBurn;\nfloat mlH0 = 0.0; float mlW = 0.0; float mlR = 0.8; float mlBn = 0.0;\n' + NOISE)
      .replace('#include <color_fragment>', '#include <color_fragment>' + FRAG)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  { vec3 sp = - vViewPosition, sx = dFdx( sp ), sy = dFdy( sp ), r1 = cross( sy, normal ), r2 = cross( normal, sx ); float det = dot( sx, r1 );
    vec2 dH = vec2( dFdx( mlH0 ), dFdy( mlH0 ) ) * 0.02; vec3 g = sign( det ) * ( dH.x * r1 + dH.y * r2 ); vec3 nn = abs( det ) * normal - g;
    normal = dot( nn, nn ) > 1e-12 ? normalize( nn ) : normal; }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mlR;')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = clamp( vMl.y + mlW * 0.5, 0.0, 1.0 ) * ( 1.0 - 0.8 * mlBn );');
  };
  m.customProgramCacheKey = function () { return 'milpaint4' + (pbr ? 'p' : 'l'); };
  // стёкла кабин светлее машинных (видно переплёты и кресла), с отражениями неба
  const glass = pbr ? new THREE.MeshPhysicalMaterial({ color: '#41525c', metalness: 0.1, roughness: 0.04, reflectivity: 0.6, transparent: true, opacity: 0.62, envMapIntensity: 1.2, depthWrite: false }) : carM.glass;
  return { paint: m, em: carM.em, glass: glass, U: U };
}

/** у каждого меша техники свои зерно камуфляжа, ход гусениц, грязь: перед отрисовкой кладём в общий материал */
export function milMeshU(mesh, o) {
  const own = mesh.userData.mlU = Object.assign({ seed: 0, panel: 0, dust: 1, mud: 1, trk: [0, 0], soot: null, burn: 0 }, o || {});
  if (own.crew) { own.dust = 0.35; own.seed = 0; own.mud = -5; } // 15: экипаж - почти без пыли и без грязи
  mesh.onBeforeRender = function (r, s, c, g, mat) {
    const U = mat.userData && mat.userData.U; if (!U) return;
    U.uSeed.value = own.seed; U.uPanel.value = own.panel; U.uDust.value = own.dust; U.uMudH.value = own.mud; U.uTrk.value.set(own.trk[0], own.trk[1]);
    if (own.soot) U.uSoot.value.fromArray(own.soot); else U.uSoot.value.set(0, 0, 0, 0);
    U.uBurn.value = own.burn;
    mat.uniformsNeedUpdate = true;
  };
  return own;
}
