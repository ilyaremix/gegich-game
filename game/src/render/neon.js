// Неон и дымка (этап 7.3). Вывески над витринами (места - spb.js, RW.neon): трубки букв нарисованы на холсте один раз (атлас 16 слов),
// все вывески города - одна пачка экземпляров (1 вызов), складываются со светом (bloom на Средне+), гаснут в тумане; некоторые
// «барахлят» - моргают сериями. Дымка у фонарей - мягкие ореолы вокруг ламп (тоже 1 вызов, позиции - те же, что у точек фонарей).
import * as THREE from 'three';

// слова: шрифт ('s' - рукописный Caveat, 'w' - широкий Unbounded, 'm' - Rubik Mono One), цвет трубки
export const NEON_WORDS = [
  ['ШАВЕРМА', 'w', '#3dff6e'], ['ПРОДУКТЫ 24', 'm', '#ff3b5c'], ['АПТЕКА', 'w', '#3dffae'], ['Пышечная', 's', '#ff6ad5'],
  ['РЮМОЧНАЯ', 'm', '#ff4a30'], ['ЛОМБАРД', 'w', '#ffd23f'], ['Цветы 24', 's', '#ff5fa8'], ['ХИНКАЛЬНАЯ', 'm', '#ff9a3c'],
  ['бар Поребрик', 's', '#4fd8ff'], ['ЧЕБУРЕЧНАЯ', 'w', '#ffb13b'], ['КАРАОКЕ', 'w', '#c45bff'], ['Корюшка', 's', '#6ae4ff'],
  ['ПАКЕТЫ 24', 'm', '#ffe14a'], ['Кофе', 's', '#ffb36b'], ['ОПТИКА', 'w', '#57b8ff'], ['ШИНОМОНТАЖ', 'm', '#8cff3a'],
];
const FONTS = { s: '700 {px}px Caveat, cursive', w: '800 {px}px Unbounded, sans-serif', m: '400 {px}px "Rubik Mono One", monospace' };
const CW = 512, CH = 128, AW = 1024, AH = 1024, PAD = 22;

/** Атлас: 2 столбца x 8 строк, у каждого слова - прямоугольник UV и пропорция (ширина/высота). */
export function neonAtlas() {
  const c = document.createElement('canvas'); c.width = AW; c.height = AH; const x = c.getContext('2d');
  x.textBaseline = 'middle'; x.textAlign = 'center'; x.lineJoin = 'round'; x.lineCap = 'round';
  const rects = [];
  NEON_WORDS.forEach(function (w, i) {
    const col = i % 2, row = Math.floor(i / 2), cx = col * CW + CW / 2, cy = row * CH + CH / 2;
    let px = w[1] === 's' ? 92 : 70; x.font = FONTS[w[1]].replace('{px}', px);
    while (px > 24 && x.measureText(w[0]).width > CW - 2 * PAD - 8) { px -= 2; x.font = FONTS[w[1]].replace('{px}', px); }
    const tw = Math.min(CW - 2 * PAD, x.measureText(w[0]).width), base = new THREE.Color(w[2]);
    const core = base.clone().lerp(new THREE.Color('#ffffff'), 0.4).getStyle();
    // трубка: широкое свечение, свечение уже, горячая сердцевина
    x.shadowColor = w[2]; x.strokeStyle = w[2];
    x.shadowBlur = 24; x.lineWidth = w[1] === 's' ? 9 : 7; x.globalAlpha = 0.55; x.strokeText(w[0], cx, cy);
    x.shadowBlur = 10; x.lineWidth = w[1] === 's' ? 5 : 4; x.globalAlpha = 0.9; x.strokeText(w[0], cx, cy);
    x.shadowBlur = 0; x.globalAlpha = 1; x.strokeStyle = core; x.lineWidth = w[1] === 's' ? 2.4 : 1.8; x.strokeText(w[0], cx, cy);
    const u0 = (cx - tw / 2 - PAD) / AW, du = (tw + 2 * PAD) / AW, v0 = 1 - (row + 1) * CH / AH, dv = CH / AH;
    rects.push({ uv: [u0, v0, du, dv], asp: (tw + 2 * PAD) / CH, col: w[2] });
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = THREE.Texture.DEFAULT_ANISOTROPY; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true;
  return { tex: t, rects: rects };
}

/** Все вывески: list - [{ x, y, z, nx, nz, h, wi, s }] (wi - номер слова, s - зерно 0..1, h - высота вывески, м). */
export function makeNeon(list, A, U) {
  const n = Math.max(1, list.length), P = new Float32Array(n * 4), D = new Float32Array(n * 4), UVs = new Float32Array(n * 4);
  list.forEach(function (s, i) {
    const r = A.rects[s.wi % A.rects.length]; let h = s.h, w = h * r.asp;
    if (s.L && w > s.L) { w = s.L; h = w / r.asp; } // длинное слово на узкой стене - мельче
    P.set([s.x, s.y, s.z, s.s], i * 4); D.set([s.nx, s.nz, w, h], i * 4); UVs.set(r.uv, i * 4);
  });
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute('aP', new THREE.InstancedBufferAttribute(P, 4)); g.setAttribute('aD', new THREE.InstancedBufferAttribute(D, 4)); g.setAttribute('aUV', new THREE.InstancedBufferAttribute(UVs, 4));
  g.instanceCount = list.length; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
  const m = new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uMap: { value: null }, uK: { value: 2.2 } }]),
    vertexShader: `attribute vec4 aP; attribute vec4 aD; attribute vec4 aUV; uniform float uT; varying vec2 vUv; varying float vF; varying float vFl;
      float hh( float x ) { return fract( sin( x * 12.9898 ) * 43758.5453 ); }
      void main() {
        vec3 r = vec3( aD.y, 0.0, -aD.x );
        vec3 p = aP.xyz + r * position.x * aD.z + vec3( 0.0, position.y * aD.w, 0.0 ) + vec3( aD.x, 0.0, aD.y ) * 0.14;
        vUv = vec2( aUV.x + ( position.x + 0.5 ) * aUV.z, aUV.y + ( position.y + 0.5 ) * aUV.w );
        vec4 mv = viewMatrix * vec4( p, 1.0 ); vF = -mv.z;
        // барахлит каждая восьмая: иногда серия морганий
        float s = aP.w, burst = step( 0.95, s ) * step( 0.9, hh( floor( uT * 0.4 + s * 37.0 ) + s ) ); /* 7.19: барахлит каждая двадцатая и реже */
        vFl = 1.0 - burst * step( 0.45, hh( floor( uT * 8.0 ) + s * 91.0 ) ) * 0.6;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `uniform sampler2D uMap; uniform float uK; uniform float fogNear; uniform float fogFar; varying vec2 vUv; varying float vF; varying float vFl;
      void main() {
        vec4 t = texture2D( uMap, vUv ); // холст без предумножения: у прозрачного свечения цвет полный - умножаем на альфу
        vec3 c = t.rgb * t.a * uK * vFl * ( 1.0 - smoothstep( fogNear, fogFar, vF ) ) * smoothstep( 1.0, 4.0, vF );
        gl_FragColor = vec4( c, 1.0 );
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: true,
  });
  m.uniforms.uMap.value = A.tex; m.uniforms.uT = U.uTime;
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 2; mesh.userData.dyn = true; mesh.name = 'neon';
  return mesh;
}

/** Фонари: яркое пятно лампы (вместо прежних точек-спрайтов: те пропадали у края экрана) и мягкая дымка вокруг - один квадрат,
 *  повёрнутый к камере; позиции - общий массив с точками фонарей (lampLight). core: [размер пятна, м; яркость]. */
export function makeHaze(posArray, tex, color, core) {
  const n = Math.max(1, posArray.length / 3);
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const aL = new THREE.InstancedBufferAttribute(posArray, 3); g.setAttribute('aL', aL); g.instanceCount = n; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
  const m = new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uMap: { value: tex }, uCol: { value: new THREE.Color(color) }, uK: { value: 0.12 }, uS: { value: 11.0 },
      uCoreK: { value: 11.0 / ((core && core[0]) || 4.2) }, uCoreA: { value: (core && core[1]) || 0.55 } }]),
    vertexShader: `attribute vec3 aL; uniform float uS; varying vec2 vUv; varying float vF;
      void main() { vec4 mv = viewMatrix * vec4( aL, 1.0 ); mv.xy += position.xy * uS; vUv = position.xy + 0.5; vF = -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform sampler2D uMap; uniform vec3 uCol; uniform float uK; uniform float uCoreK; uniform float uCoreA; uniform float fogNear; uniform float fogFar; varying vec2 vUv; varying float vF;
      void main() { float a = texture2D( uMap, vUv ).a; a *= a;
        vec2 cu = ( vUv - 0.5 ) * uCoreK + 0.5; float core = cu.x >= 0.0 && cu.y >= 0.0 && cu.x <= 1.0 && cu.y <= 1.0 ? texture2D( uMap, cu ).a : 0.0;
        vec3 c = uCol * ( core * uCoreA * ( 1.0 - smoothstep( fogNear, fogFar, vF ) ) + a * uK * ( 1.0 - smoothstep( fogNear * 0.6, fogFar * 0.75, vF ) ) * smoothstep( 2.0, 9.0, vF ) );
        gl_FragColor = vec4( c, 1.0 );
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: true,
  });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 3; mesh.userData.dyn = true; mesh.name = 'lampHaze';
  mesh.userData.attr = aL;
  return mesh;
}
