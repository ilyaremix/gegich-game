// Окружение для отражений (этап 2): процедурное небо, кольцо тёмных домов с окнами, фонари,
// неон и луна. Запекается в PMREM один раз при загрузке (~десятки мс), дальше бесплатно:
// даёт блики на кузовах, мокром асфальте, стёклах и воде. Свет сцены от него - мягкий заполняющий.
// Дома в окружении нужны, чтобы лужи отражали город, а не пустой розовый горизонт.
import * as THREE from 'three';

function rng(seed) { let s = seed >>> 0 || 1; return function () { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; }; }

function windowsTex(r, lit) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d'), warm = ['#ffcf7a', '#ffb45a', '#ffd9a0', '#9fc8ff', '#ff9ac8'];
  x.fillStyle = '#17141f'; x.fillRect(0, 0, 128, 128);
  for (let j = 0; j < 12; j++) for (let i = 0; i < 8; i++) {
    const on = r() < lit;
    x.fillStyle = on ? warm[Math.floor(r() * r() * warm.length)] : '#252a3c';
    x.fillRect(3 + i * 16, 3 + j * 10.6, 9, 6);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/**
 * o: { top, mid, bot, glow - цвета неба (sRGB hex), lights - число огней, lightK - их яркость,
 *      city: { n, lit, k } - кольцо домов (число, доля горящих окон, яркость окон),
 *      moon: [x, y, z] или null, moonK, seed }
 */
export function bakeEnv(renderer, o) {
  const sc = new THREE.Scene(), dispose = [];
  const sm = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: { top: { value: new THREE.Color(o.top) }, mid: { value: new THREE.Color(o.mid) }, bot: { value: new THREE.Color(o.bot) }, glow: { value: new THREE.Color(o.glow) } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 mid; uniform vec3 bot; uniform vec3 glow; varying vec3 vP;'
      + 'void main(){ float h = vP.y; vec3 c = h > 0.0 ? mix(mid, top, smoothstep(0.0, 0.55, h)) : mix(mid, bot, smoothstep(0.0, -0.3, h));'
      + ' c += glow * exp(-abs(h - 0.02) * 12.0); gl_FragColor = vec4(c, 1.0); }',
  });
  const skyGeo = new THREE.SphereGeometry(50, 48, 24);
  sc.add(new THREE.Mesh(skyGeo, sm)); dispose.push(sm, skyGeo);
  const r = rng(o.seed || 2104);
  // кольцо домов: тёмные силуэты с окнами, между ними просветы неба
  if (o.city) {
    const box = new THREE.BoxGeometry(1, 1, 1); dispose.push(box);
    const texs = [0, 1, 2].map(function () { const t = windowsTex(r, o.city.lit || 0.4); dispose.push(t); return t; });
    const mats = texs.map(function (t) { const m = new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(1, 1, 1).multiplyScalar(o.city.k || 2) }); dispose.push(m); return m; });
    const ground = new THREE.Mesh(new THREE.CircleGeometry(48, 32), new THREE.MeshBasicMaterial({ color: new THREE.Color(o.bot).multiplyScalar(0.6) }));
    ground.rotation.x = -Math.PI / 2; ground.position.y = -2.2; sc.add(ground); dispose.push(ground.geometry, ground.material);
    for (let i = 0; i < (o.city.n || 36); i++) {
      if (r() < 0.18) continue; // просвет
      const a = (i + r() * 0.4) / (o.city.n || 36) * Math.PI * 2, d = 26 + r() * 14, w = 5 + r() * 9, h = 5 + Math.pow(r(), 1.5) * 16;
      const m = new THREE.Mesh(box, mats[i % 3]); m.scale.set(w, h, 4 + r() * 6);
      m.position.set(Math.cos(a) * d, -2.2 + h / 2, Math.sin(a) * d); m.lookAt(0, -2.2 + h / 2, 0); sc.add(m);
    }
  }
  // огни: фонари, фары, неон - яркие прямоугольники у горизонта по кругу
  const quad = new THREE.PlaneGeometry(1, 1); dispose.push(quad);
  const pal = o.palette || ['#ffcf7a', '#ffd9a0', '#ff8f5a', '#7fd4ff', '#ff4fd8', '#3bd1ff', '#fff1c4'];
  const lmats = pal.map(function (c) { const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(o.lightK || 3), side: THREE.DoubleSide }); dispose.push(m); return m; });
  for (let i = 0; i < (o.lights || 90); i++) {
    const a = r() * Math.PI * 2, d = o.city ? 20 + r() * 6 : 34 + r() * 10, y = o.city ? -1.6 + Math.pow(r(), 2) * 7 : -3 + Math.pow(r(), 2) * 12;
    const m = new THREE.Mesh(quad, lmats[Math.floor(r() * lmats.length)]);
    m.position.set(Math.cos(a) * d, y, Math.sin(a) * d); m.lookAt(0, y, 0);
    const big = r() < 0.12; m.scale.set(big ? 3 + r() * 5 : 0.3 + r() * 0.8, big ? 0.4 + r() * 0.5 : 0.3 + r() * 0.8, 1);
    sc.add(m);
  }
  if (o.moon) {
    const mg = new THREE.CircleGeometry(2.2, 24), mm = new THREE.MeshBasicMaterial({ color: new THREE.Color(o.moonColor || '#fff3d6').multiplyScalar(o.moonK || 6) });
    const moon = new THREE.Mesh(mg, mm); moon.position.set(o.moon[0], o.moon[1], o.moon[2]).setLength(44); moon.lookAt(0, 0, 0); sc.add(moon); dispose.push(mg, mm);
  }
  const pm = new THREE.PMREMGenerator(renderer);
  const rt = pm.fromScene(sc, 0.02, 0.1, 100);
  pm.dispose(); dispose.forEach(function (x) { x.dispose(); });
  return rt.texture;
}
