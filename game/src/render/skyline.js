// Дальние кварталы (этап 7.3): за туманом раньше был «обрыв» - пустое небо в конце Невского и над Невой. Теперь вокруг камеры
// кольцо силуэтов петербургских домов с окнами (один вызов отрисовки, окна - в шейдере), иногда купол или шпиль, а по настоящим
// направлениям - Исаакий, телебашня и Лахта (одна пачка экземпляров с атласом). Кольцо ходит за камерой (как небо) и стоит чуть
// дальше тумана: ближе - настоящий город, дальше - эти силуэты. Своя дымка: сквозь туман видно, но приглушённо.
import * as THREE from 'three';
import { hyp } from '../core/fmath.js'; // 14: быстрый корень вместо Math.hypot

const R0 = 455; // номинальный радиус (м): в нём заданы окна; на деле кольцо масштабируется под дальность тумана

function rng(seed) { let s = seed >>> 0; return function () { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** Кольцо силуэтов: ряд ближе (ниже, ярче окна) и ряд дальше (выше, в дымке). U: общие uniform-ы (uLit - доля горящих окон). */
export function makeSkyline(U, seed) {
  const r = rng(seed || 2104), P = [], UV = [], A = [], I = [];
  function quad(a0, a1, rad, y0, y1, seedB, row, kind, h) {
    const n = P.length / 3, w = (a1 - a0) * R0;
    [[a0, y0, 0, 0], [a1, y0, w, 0], [a1, y1, w, y1 - y0], [a0, y1, 0, y1 - y0]].forEach(function (q) {
      P.push(Math.cos(q[0]) * rad, q[1] / R0, Math.sin(q[0]) * rad); UV.push(q[2], q[3]); A.push(seedB, row, kind, h);
    });
    I.push(n, n + 2, n + 1, n, n + 3, n + 2); // лицом к центру
  }
  function tri(a0, a1, rad, y0, ax, y1, seedB, row, kind) { // купол/шпиль: треугольник (купол - веером из нескольких)
    const n = P.length / 3;
    P.push(Math.cos(a0) * rad, y0 / R0, Math.sin(a0) * rad, Math.cos(a1) * rad, y0 / R0, Math.sin(a1) * rad, Math.cos(ax) * rad, y1 / R0, Math.sin(ax) * rad);
    UV.push(0, 0, 1, 0, 0.5, 1); A.push(seedB, row, kind, 0, seedB, row, kind, 0, seedB, row, kind, 0); I.push(n, n + 2, n + 1);
  }
  [[1.0, 1, 150], [0.955, 0, 190]].forEach(function (row) {
    const rad = row[0], back = row[1], N = row[2];
    let a = r() * 0.05;
    for (let i = 0; i < N && a < Math.PI * 2 - 0.004; i++) {
      const w = (back ? 16 : 12) + r() * (back ? 30 : 22), da = w / R0 / rad, a1 = Math.min(Math.PI * 2, a + da);
      if (r() < (back ? 0.05 : 0.12)) { a = a1; continue; } // просвет
      // дальние кварталы - это город в 0,5-2 км: высота на кольце - по угловому размеру (дом 22 м в 1 км = 10 м на кольце)
      const h = back ? 11 + Math.pow(r(), 1.7) * 15 + (r() < 0.04 ? 12 : 0) : 7 + Math.pow(r(), 1.8) * 9, sb = r();
      quad(a, a1, rad, -6, h, sb, back, 0, h);
      if (back && r() < 0.07) { // купол с барабаном: золото или зелень
        const am = (a + a1) / 2, dw = Math.min(da * 0.32, 6 / R0), hd = 4 + r() * 4, gold = r() < 0.55 ? 1 : 2;
        quad(am - dw * 0.8, am + dw * 0.8, rad * 0.999, h - 1, h + hd * 0.6, sb, back, gold, 0);
        const fan = 6; for (let k = 0; k < fan; k++) { const t0 = k / fan, t1 = (k + 1) / fan, x0 = Math.cos(t0 * Math.PI), x1 = Math.cos(t1 * Math.PI);
          const y0 = h + hd * 0.6, n = P.length / 3, ax0 = am + x0 * dw, ax1 = am + x1 * dw;
          P.push(Math.cos(am) * rad * 0.998, (y0) / R0, Math.sin(am) * rad * 0.998, Math.cos(ax0) * rad * 0.998, (y0 + Math.sin(t0 * Math.PI) * hd * 0.7) / R0, Math.sin(ax0) * rad * 0.998,
            Math.cos(ax1) * rad * 0.998, (y0 + Math.sin(t1 * Math.PI) * hd * 0.7) / R0, Math.sin(ax1) * rad * 0.998);
          UV.push(0, 0, 0, 0, 0, 0); A.push(sb, back, gold, 0, sb, back, gold, 0, sb, back, gold, 0); I.push(n, n + 1, n + 2); }
        tri(am - dw * 0.08, am + dw * 0.08, rad * 0.997, h + hd * 1.25, am, h + hd * 2.2, sb, back, 1);
      } else if (back && r() < 0.03) { // шпиль
        const am = a + da * (0.3 + r() * 0.4), sw = 1.4 / R0;
        quad(am - sw, am + sw, rad * 0.999, h - 1, h + 5, sb, back, 0, 0);
        tri(am - sw, am + sw, rad * 0.998, h + 5, am, h + 18 + r() * 14, sb, back, 1);
      }
      a = a1;
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2));
  g.setAttribute('aB', new THREE.Float32BufferAttribute(A, 4)); g.setIndex(I);
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
  const m = new THREE.ShaderMaterial({
    uniforms: { uFog: { value: new THREE.Color('#2b2342') }, uWin: { value: new THREE.Color('#ffc97a') }, uLit: U.uLit, uK: { value: 0.75 }, uHaze: { value: 0.42 }, uR: { value: R0 } },
    vertexShader: `attribute vec4 aB; uniform float uR; varying vec2 vUV; varying vec4 vB; varying float vY;
      void main() { vUV = uv; vB = aB; vY = position.y * uR; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }`,
    fragmentShader: `uniform vec3 uFog; uniform vec3 uWin; uniform float uLit; uniform float uK; uniform float uHaze;
      varying vec2 vUV; varying vec4 vB; varying float vY;
      float h21( vec2 p ) { vec3 p3 = fract( vec3( p.xyx ) * 0.1031 ); p3 += dot( p3, p3.yzx + 33.33 ); return fract( ( p3.x + p3.y ) * p3.z ); }
      void main() {
        float back = vB.y, kind = vB.z, sB = floor( vB.x * 64.0 + 0.5 ) / 64.0; // 7.19: зерно ровное - иначе дрожь интерполяции в хеше, окна дали мерцают
        vec3 sil = uFog * ( back > 0.5 ? 0.62 : 0.5 );
        vec3 c = sil;
        if ( kind > 0.5 ) {
          vec3 gold = vec3( 0.95, 0.68, 0.25 ), green = vec3( 0.35, 0.62, 0.5 );
          c = mix( sil, ( kind > 1.5 ? green : gold ) * 0.55, 0.65 ); // купола подсвечены, как ночью в городе
        } else {
          vec2 q = vUV / ( back > 0.5 ? vec2( 1.5, 1.65 ) : vec2( 2.0, 2.2 ) ), cell = floor( q ), f = fract( q ); // окна мельче - дома дальше
          // 7.19: края окон сглажены по размеру пикселя, а окна мельче ~3 px сливаются в средний свет этажа - иначе даль «рябит» при движении
          vec2 fw = fwidth( q ); float fade = smoothstep( 0.22, 0.5, max( fw.x, fw.y ) );
          vec2 a0 = smoothstep( vec2( 0.28, 0.25 ) - fw, vec2( 0.28, 0.25 ) + fw, f ), a1 = 1.0 - smoothstep( vec2( 0.74, 0.8 ) - fw, vec2( 0.74, 0.8 ) + fw, f );
          float inW = mix( a0.x * a0.y * a1.x * a1.y, 0.253, fade );
          float hs = h21( cell + sB * 91.7 ), roof = vB.w - vUV.y, lf = uLit * ( back > 0.5 ? 0.7 : 1.0 );
          float lit = mix( step( 1.0 - lf, hs ), lf, fade ) * inW * step( 0.5, vUV.y ) * step( 1.4, roof );
          vec3 wc = h21( cell * 1.7 + sB ) > 0.82 ? vec3( 0.62, 0.78, 1.0 ) * uWin.g : uWin;
          c += wc * lit * uK * ( 0.55 + 0.45 * h21( cell + 3.1 ) );
          c += uWin * 0.05 * smoothstep( 8.0, -6.0, vY ); // засветка улиц внизу
        }
        c = mix( c, uFog, uHaze + back * 0.18 );
        gl_FragColor = vec4( c, 1.0 );
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    fog: false, side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = -5; mesh.matrixAutoUpdate = true;
  mesh.userData.dyn = true; mesh.name = 'skyline';
  return mesh;
}

/* ---------- Исаакий, телебашня, Лахта: силуэты по настоящим направлениям ---------- */
// координаты игры: x - восток, z - юг, центр карты (59.94396, 30.34082); h - высота, м; w/h - пропорция картинки
export const FAR_MARKS = [
  { id: 'isaac', x: -1930, z: 1097, h: 101.5, k: 1.0 },
  { id: 'tv', x: -820, z: -3671, h: 326, k: 0.16 },
  { id: 'lakhta', x: -9109, z: -4811, h: 462, k: 0.13 },
];
function farAtlas() {
  const W = 512, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  // Исаакий: 0..300 x 0..300 (низ картинки - основание)
  x.save(); x.translate(0, 0);
  const dark = 'rgba(38,34,56,1)';
  x.fillStyle = dark; x.fillRect(20, 228, 260, 72); // корпус
  x.fillStyle = 'rgba(255,214,150,0.9)'; for (let i = 0; i < 16; i++) x.fillRect(28 + i * 16, 236, 5, 40); // колонны портиков в подсветке
  x.fillStyle = dark; x.beginPath(); x.moveTo(60, 228); x.lineTo(150, 196); x.lineTo(240, 228); x.fill(); // фронтон
  x.fillStyle = 'rgba(60,52,74,1)'; x.fillRect(96, 140, 108, 60); // барабан
  x.fillStyle = 'rgba(255,220,160,0.85)'; for (let i = 0; i < 12; i++) x.fillRect(100 + i * 8.6, 146, 3.2, 48); // колонны барабана
  const gd = x.createLinearGradient(0, 60, 0, 142); gd.addColorStop(0, '#ffe39a'); gd.addColorStop(1, '#c98a2a');
  x.fillStyle = gd; x.beginPath(); x.ellipse(150, 142, 56, 66, 0, Math.PI, 2 * Math.PI); x.fill(); // золотой купол
  x.fillStyle = '#e8b85a'; x.fillRect(141, 54, 18, 26); x.beginPath(); x.ellipse(150, 54, 9, 10, 0, Math.PI, 2 * Math.PI); x.fill(); // фонарь
  x.fillRect(148, 22, 4, 24); x.fillRect(142, 30, 16, 3); // крест
  [[40, 210], [260, 210]].forEach(function (p) { x.fillStyle = '#d9a440'; x.beginPath(); x.ellipse(p[0], p[1], 12, 14, 0, Math.PI, 2 * Math.PI); x.fill(); x.fillStyle = dark; x.fillRect(p[0] - 10, p[1], 20, 18); }); // звонницы
  x.restore();
  // телебашня: x 320..384, y 0..512
  x.save(); x.translate(320, 0);
  x.strokeStyle = 'rgba(48,44,64,1)'; x.lineWidth = 3;
  x.beginPath(); x.moveTo(4, 512); x.lineTo(28, 120); x.lineTo(36, 120); x.lineTo(60, 512); x.stroke();
  for (let y = 500; y > 130; y -= 26) { const t = (512 - y) / 392, xl = 4 + 24 * t, xr = 60 - 24 * t; x.beginPath(); x.moveTo(xl, y); x.lineTo(xr, y - 26); x.moveTo(xr, y); x.lineTo(xl, y - 26); x.stroke(); }
  x.fillStyle = 'rgba(48,44,64,1)'; x.fillRect(29, 20, 6, 104); x.fillRect(22, 150, 20, 10); x.fillRect(24, 250, 16, 8);
  x.fillStyle = '#ff2a20'; [[32, 18], [32, 120], [32, 152], [12, 380], [52, 380], [32, 250], [20, 300], [44, 300]].forEach(function (p) { x.beginPath(); x.arc(p[0], p[1], 4.5, 0, 7); x.fill(); });
  x.restore();
  // Лахта: x 400..464, y 0..512 - стеклянная игла в синих огнях
  x.save(); x.translate(400, 0);
  const lg = x.createLinearGradient(0, 512, 0, 0); lg.addColorStop(0, 'rgba(90,140,255,0.95)'); lg.addColorStop(0.7, 'rgba(150,210,255,0.95)'); lg.addColorStop(1, 'rgba(230,245,255,1)');
  x.fillStyle = lg; x.beginPath(); x.moveTo(6, 512); x.quadraticCurveTo(14, 200, 32, 4); x.quadraticCurveTo(50, 200, 58, 512); x.closePath(); x.fill();
  x.strokeStyle = 'rgba(20,30,70,0.55)'; x.lineWidth = 1.5; for (let y = 470; y > 40; y -= 18) { const t = (512 - y) / 508, hw = 26 * (1 - t * t * 0.95); x.beginPath(); x.moveTo(32 - hw, y); x.lineTo(32 + hw, y - 9); x.stroke(); }
  x.restore();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = THREE.Texture.DEFAULT_ANISOTROPY; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}
const FAR_UV = { isaac: [0, 0, 300 / 512, 300 / 512], tv: [320 / 512, 0, 64 / 512, 1], lakhta: [400 / 512, 0, 64 / 512, 1] };

/** Силуэты знаковых мест: одна пачка экземпляров (квадрат с атласом), место и размер - каждый кадр по камере (farUpdate). */
export function makeFarMarks() {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const uvr = new Float32Array(FAR_MARKS.length * 4), pos = new Float32Array(FAR_MARKS.length * 4);
  FAR_MARKS.forEach(function (f, i) { uvr.set(FAR_UV[f.id], i * 4); });
  const aUV = new THREE.InstancedBufferAttribute(uvr, 4), aP = new THREE.InstancedBufferAttribute(pos, 4); aP.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('aUV', aUV); g.setAttribute('aP', aP); g.instanceCount = FAR_MARKS.length; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
  const m = new THREE.ShaderMaterial({
    uniforms: { uMap: { value: farAtlas() }, uFog: { value: new THREE.Color('#2b2342') }, uHaze: { value: 0.3 } },
    // aP: x, z (на кольце), высота, ширина; квадрат повёрнут к камере вокруг вертикали
    vertexShader: `attribute vec4 aUV; attribute vec4 aP; varying vec2 vUv;
      void main() { vec3 c = cameraPosition; vec2 to = normalize( c.xz - aP.xy ); vec2 side = vec2( to.y, -to.x ); // правая рука того, кто смотрит (иначе картинка зеркальная и задом)
        vec3 p = vec3( aP.x + side.x * position.x * aP.w, -4.0 + position.y * aP.z, aP.y + side.y * position.x * aP.w );
        vUv = vec2( aUV.x + ( position.x + 0.5 ) * aUV.z, aUV.y + ( 1.0 - position.y ) * aUV.w ); vUv.y = 1.0 - vUv.y;
        gl_Position = projectionMatrix * viewMatrix * vec4( p, 1.0 ); }`,
    fragmentShader: `uniform sampler2D uMap; uniform vec3 uFog; uniform float uHaze; varying vec2 vUv;
      void main() { vec4 t = texture2D( uMap, vUv ); if ( t.a < 0.5 ) discard; // непрозрачный с вырезом - один проход, а не два
        float lum = max( t.r, max( t.g, t.b ) ) * t.a; vec3 c = mix( t.rgb * ( 0.6 + 0.9 * lum ), uFog, uHaze * ( 1.0 - lum * 0.6 ) );
        gl_FragColor = vec4( c, 1.0 );
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    fog: false,
  });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = -4; mesh.userData.dyn = true; mesh.name = 'farMarks';
  return mesh;
}

/** Каждый кадр: кольцо - за камерой, радиус - чуть дальше тумана; знаковые места - на кольце в настоящем направлении,
 *  размер - по угловой высоте (ближе к ним - крупнее). L: { lit, fog: THREE.Color, winK, haze } */
export function skylineUpdate(sky, marks, cam, fog, L) {
  const rad = Math.max(250, Math.min(R0, (fog ? fog.far : 430) + 25));
  sky.position.set(cam.position.x, 0, cam.position.z); sky.scale.set(rad, rad, rad);
  const U = sky.material.uniforms; if (fog) U.uFog.value.copy(fog.color); U.uK.value = L.winK; U.uHaze.value = L.haze;
  if (!marks) return;
  const P = marks.geometry.attributes.aP, a = P.array, MU = marks.material.uniforms; if (fog) MU.uFog.value.copy(fog.color); MU.uHaze.value = L.haze * 0.7;
  const rr = rad * 0.985;
  FAR_MARKS.forEach(function (f, i) {
    const dx = f.x - cam.position.x, dz = f.z - cam.position.z, d = Math.max(60, hyp(dx, dz)), s = rr / d;
    const hh = Math.max(f.h * s, f.id === 'isaac' ? 0 : 0), on = d > rr; // ближе кольца - его видно и так (Исаакий у края карты)
    a[i * 4] = cam.position.x + dx / d * rr; a[i * 4 + 1] = cam.position.z + dz / d * rr; a[i * 4 + 2] = on ? hh : 0; a[i * 4 + 3] = on ? hh * f.k : 0;
  });
  P.needsUpdate = true;
}
