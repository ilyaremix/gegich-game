// Гараж (этап 5.3): фон экрана гаража - бокс в гаражном кооперативе «Пакет». Раньше гараж рисовал улицу
// раннера (~1 750 вызовов отрисовки), теперь - своя сцена из нескольких склеенных мешей:
// пол (бетон), стены и потолок (побелка и масляная краска), мелочь (верстак, полки с соленьями, шины,
// канистры, холодильник «ЗиЛ», поворотный круг), таблички (канвас), лампочка. Свет «запечён» в цвета вершин
// (углы темнее, у лампочки светлее), плюс три настоящих источника: полусфера, лампочка и верхний свет с тенью.
import * as THREE from 'three';
import { MB, mt, box, cyl, sph, tor, T } from '../vehicles/geo.js';
import { carMats } from '../vehicles/mats.js';
import { hyp, hyp3 } from '../core/fmath.js'; // 14: быстрый корень вместо Math.hypot

const X0 = -4.4, X1 = 4.4, Z0 = -12.6, Z1 = 9, HT = 3.7, CZ = -6; // стены и потолок; машина стоит в (0, 0, CZ)
const BULB = new THREE.Vector3(0.3, 3.05, -6.6);

// запечённый свет: лампочка над машиной + затенение у пола, стен и потолка
function shade(x, y, z) {
  const d = hyp3(x - BULB.x, (y - BULB.y) * 0.8, z - BULB.z), lamp = 0.6 + 0.9 / (1 + d * d * 0.04);
  const e = Math.min(x - X0, X1 - x, z - Z0), ao = 0.62 + 0.38 * Math.min(1, e / 1.6) * Math.min(1, (y + 0.2) / 0.9) * Math.min(1, (HT - y + 0.1) / 0.8);
  return Math.min(1.25, lamp * ao);
}
function tone(m, k) { return { id: m.id, c: [m.c[0] * k, m.c[1] * k, m.c[2] * k], p: m.p }; }
// плоскость сеткой: o - угол, a и b - стороны, n - нормаль, cells - шаг сетки (м), uv - мировые метры / us
function plane(mb, m, o, a, b, n, cells, us, colFn) {
  const la = hyp3(a[0], a[1], a[2]), lb = hyp3(b[0], b[1], b[2]), na = Math.max(1, Math.round(la / cells)), nb = Math.max(1, Math.round(lb / cells)), ids = [];
  for (let j = 0; j <= nb; j++) for (let i = 0; i <= na; i++) {
    const u = i / na, v = j / nb, x = o[0] + a[0] * u + b[0] * v, y = o[1] + a[1] * u + b[1] * v, z = o[2] + a[2] * u + b[2] * v;
    const mm = colFn ? colFn(x, y, z, m) : m;
    ids.push(mb.vtx(x, y, z, n[0], n[1], n[2], tone(mm, shade(x, y, z)), 0, -1, u * la / us, v * lb / us));
  }
  for (let j = 0; j < nb; j++) for (let i = 0; i < na; i++) { const k = j * (na + 1) + i; mb.quad(ids[k], ids[k + 1], ids[k + na + 2], ids[k + na + 1]); }
}
// брусок с запечённым светом по центру
function sbox(mb, m, x, y, z, w, h, d, r, rx, ry, rz) { box(mb, tone(m, shade(x, y, z)), 0, x, y, z, w, h, d, r || 0, rx, ry, rz); }

function signsTex() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const x = c.getContext('2d');
  const F = function (w, px, f) { return w + ' ' + px + 'px ' + (f || 'Inter, "PT Mono", Arial, sans-serif'); };
  // 0: трафарет на стене «ГСК «ПАКЕТ» · БОКС 104»
  x.fillStyle = 'rgba(0,0,0,0)'; x.clearRect(0, 0, 1024, 512);
  x.fillStyle = '#2a2a2a'; x.font = F(900, 70, '"Rubik Mono One", Inter, Arial'); x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText('ГСК «ПАКЕТ»', 512, 60, 980); x.font = F(900, 46, '"Rubik Mono One", Inter, Arial'); x.fillText('БОКС № 104', 512, 140, 700);
  // 1: «НЕ КУРИТЬ!» - красная табличка
  x.fillStyle = '#f2efe6'; x.fillRect(0, 200, 320, 120); x.strokeStyle = '#c4161c'; x.lineWidth = 10; x.strokeRect(5, 205, 310, 110);
  x.fillStyle = '#c4161c'; x.font = F(900, 52); x.fillText('НЕ КУРИТЬ!', 160, 262, 290);
  // 2: календарь «ДЕКАБРЬ 2026» с машиной
  x.fillStyle = '#f7f4ea'; x.fillRect(340, 190, 260, 322); x.fillStyle = '#8a1c1e'; x.fillRect(340, 190, 260, 120);
  x.fillStyle = '#ffd23f'; x.font = F(900, 40); x.fillText('2026', 470, 230); x.fillStyle = '#ffffff'; x.font = F(800, 26); x.fillText('ЖИГУЛИ ФОРЕВА', 470, 280, 240);
  x.fillStyle = '#141414'; x.font = F(800, 26); x.fillText('ДЕКАБРЬ', 470, 338);
  x.font = F(600, 19); for (let d = 1; d <= 31; d++) { const k = d + 1, cx = 362 + (k % 7) * 36, cy = 375 + Math.floor(k / 7) * 30; x.fillStyle = k % 7 >= 5 ? '#c4161c' : '#141414'; x.fillText(String(d), cx, cy); }
  x.strokeStyle = '#c4161c'; x.lineWidth = 3; x.beginPath(); x.arc(362 + 2 * 36, 375, 15, 0, 7); x.stroke(); // 1 декабря обведено
  // 3: «ПЛАН ПРОКАЧКИ» - листок от руки
  x.fillStyle = '#f4efdc'; x.fillRect(620, 190, 400, 310); x.fillStyle = '#1d2a55'; x.font = F(700, 40, 'Caveat, "PT Mono", Arial');
  x.textAlign = 'left'; ['ПЛАН ПРОКАЧКИ:', '1. мотор', '2. шины', '3. броню!!', '4. ёлку на крышу'].forEach(function (t, i) { x.fillText(t, 640, 232 + i * 58, 370); });
  x.strokeStyle = '#c4161c'; x.lineWidth = 4; x.beginPath(); x.moveTo(640, 346); x.lineTo(760, 340); x.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = THREE.Texture.DEFAULT_ANISOTROPY; return t;
}

/**
 * Сцена гаража. o: { pbr, shadows, env (текстура окружения или null), tex: { floor, wall } (карты цвета или null) }
 * Возвращает { scene, update(t, angle), dispose() }. Машину кладёт вызывающий (scene.add) в (0, 0, CZ).
 */
export function buildGarage(o) {
  o = o || {};
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#0d0f14');
  if (o.env) { scene.environment = o.env; scene.environmentIntensity = 0.32; }
  const mats = carMats(!!o.pbr, false, 0.5), all = [];
  function mesh(g, m, cast, recv) { const ms = new THREE.Mesh(g, m); ms.castShadow = !!cast; ms.receiveShadow = !!recv; scene.add(ms); all.push(ms); return ms; }
  function texMat(map, rep) {
    const m = carMats(!!o.pbr, false, 0.5).body;
    if (map) { m.map = map; m.userData.cached = true; }
    return m;
  }

  /* ---------- пол, стены, потолок ---------- */
  const floor = new MB(), walls = new MB();
  const conc = mt('#8e8a84', 0.88, 0), oil = mt('#3c3a37', 0.45, 0);
  const oilAt = function (x, y, z, m) { const d1 = hyp(x - 0.6, z - (CZ + 0.4)), d2 = hyp(x + 2.2, z + 10.6); return d1 < 1.1 || d2 < 0.7 ? oil : m; };
  plane(floor, conc, [X0, 0, Z1], [X1 - X0, 0, 0], [0, 0, Z0 - Z1], [0, 1, 0], 0.55, 2.4, oilAt);
  const green = mt('#3a6b58', 0.48, 0), white = mt('#e6e0d0', 0.95, 0), red = mt('#6e2420', 0.6, 0), ceil = mt('#b9b3a4', 0.95, 0);
  const paint = function (x, y, z, m) { return y < 1.42 ? green : (y < 1.5 ? red : white); };
  plane(walls, white, [X0, 0, Z0], [X1 - X0, 0, 0], [0, HT, 0], [0, 0, 1], 0.5, 2.2, paint); // задняя
  plane(walls, white, [X0, 0, Z1], [0, 0, Z0 - Z1], [0, HT, 0], [1, 0, 0], 0.5, 2.2, paint); // левая
  plane(walls, white, [X1, 0, Z0], [0, 0, Z1 - Z0], [0, HT, 0], [-1, 0, 0], 0.5, 2.2, paint); // правая
  plane(walls, ceil, [X0, HT, Z0], [X1 - X0, 0, 0], [0, 0, Z1 - Z0], [0, -1, 0], 0.7, 2.4); // потолок
  plane(walls, white, [X1, 0, Z1], [X0 - X1, 0, 0], [0, HT, 0], [0, 0, -1], 0.7, 2.2, paint); // ворота (за камерой)
  const fm = texMat(o.tex && o.tex.floor), wm = texMat(o.tex && o.tex.wall);
  mesh(floor.build({ uv: true }), fm, false, true); mesh(walls.build({ uv: true }), wm, false, true);

  /* ---------- мелочь ---------- */
  const P = new MB();
  const steel = mt('#3a3f46', 0.55, 0.6), wood = mt('#7a5a3a', 0.8, 0), dark = mt('#1c1d20', 0.8, 0.1), rubber = mt('#141415', 0.92, 0);
  // кирпич там, где отвалилась штукатурка (задняя стена справа вверху)
  const brick = mt('#8d4a36', 0.9, 0), brick2 = mt('#7a3e2d', 0.9, 0);
  for (let r = 0; r < 9; r++) for (let k = 0; k < 7 - Math.abs(r - 4) * 0.8; k++) { const bx = 1.2 + k * 0.27 + (r % 2) * 0.135, by = 2.0 + r * 0.075; sbox(P, (r + k) % 3 ? brick : brick2, bx, by, Z0 + 0.012, 0.25, 0.062, 0.03, 0.004); }
  // верстак у задней стены слева: столешница, рама, ящики, тиски, щит с инструментом
  sbox(P, wood, -2.6, 0.92, Z0 + 0.45, 2.6, 0.07, 0.8, 0.01);
  for (const lx of [-3.8, -1.4]) for (const lz of [Z0 + 0.12, Z0 + 0.78]) sbox(P, steel, lx, 0.45, lz, 0.06, 0.9, 0.06);
  sbox(P, steel, -2.6, 0.18, Z0 + 0.45, 2.5, 0.04, 0.7);
  for (let k = 0; k < 3; k++) { sbox(P, mt('#4d5a63', 0.6, 0.4), -1.9, 0.75 - k * 0.2, Z0 + 0.82, 0.9, 0.17, 0.06, 0.01); sbox(P, mt('#c9ced4', 0.3, 0.9), -1.9, 0.75 - k * 0.2, Z0 + 0.86, 0.18, 0.025, 0.02); }
  sbox(P, mt('#3d5a8a', 0.5, 0.5), -3.4, 1.06, Z0 + 0.78, 0.22, 0.2, 0.18, 0.02); sbox(P, steel, -3.4, 1.08, Z0 + 0.92, 0.04, 0.04, 0.28);
  sbox(P, mt('#6b5236', 0.85, 0), -2.6, 1.75, Z0 + 0.03, 2.2, 1.0, 0.03);
  [[-3.4, 1.9, 0.35, 0.05], [-3.15, 1.85, 0.42, 0.05], [-2.9, 1.8, 0.5, 0.055], [-2.4, 1.95, 0.08, 0.3], [-1.9, 1.75, 0.5, 0.04], [-1.7, 1.8, 0.06, 0.45]].forEach(function (t) { sbox(P, mt('#a9aeb4', 0.35, 0.9), t[0], t[1], Z0 + 0.06, t[3], t[2], 0.02, 0.005); });
  sbox(P, mt('#c4161c', 0.5, 0), -2.15, 1.55, Z0 + 0.06, 0.32, 0.06, 0.03, 0.01); // ручка молотка
  // полки справа с банками (соленья бабушки Зины), краской и коробкой
  const jarCols = ['#6f8a34', '#c13a1e', '#e0a52c', '#8a2a3a', '#6f8a34', '#d8c06a'];
  for (let lv = 0; lv < 3; lv++) {
    const y = 0.75 + lv * 0.62;
    sbox(P, wood, X1 - 0.3, y, -9.6, 0.55, 0.04, 3.6);
    for (let k = 0; k < 9; k++) {
      const z = -11.2 + k * 0.38 + (lv % 2) * 0.12, col = jarCols[(k + lv * 2) % jarCols.length], jx = X1 - 0.32;
      if ((k + lv) % 4 === 3) { cyl(P, tone(mt('#a8a39a', 0.5, 0.7), shade(jx, y, z)), 0, T(jx, y + 0.13, z), 0.1, 0.1, 0.24, 12); continue; }
      cyl(P, tone(mt(col, 0.35, 0), shade(jx, y, z)), 0, T(jx, y + 0.12, z), 0.075, 0.075, 0.2, 10);
      cyl(P, tone(mt('#c9c2b0', 0.4, 0.8), shade(jx, y, z)), 0, T(jx, y + 0.235, z), 0.065, 0.065, 0.03, 10);
    }
  }
  for (const zz of [-11.4, -7.8]) sbox(P, steel, X1 - 0.08, 1.4, zz, 0.04, 2.8, 0.05);
  sbox(P, mt('#a8784a', 0.85, 0), X1 - 0.35, 2.12 + 0.2, -8.4, 0.45, 0.34, 0.5, 0.01);
  // шины в углу
  for (let k = 0; k < 4; k++) tor(P, tone(rubber, shade(3.3, 0.14 + k * 0.23, Z0 + 0.8)), 0, T(3.3, 0.12 + k * 0.23, Z0 + 0.85, Math.PI / 2, 0, 0), 0.31, 0.11, 0, 8, 20);
  tor(P, tone(rubber, shade(2.4, 0.4, Z0 + 0.35)), 0, T(2.45, 0.38, Z0 + 0.32, 0, 0.2, 0), 0.3, 0.1, 0, 8, 20);
  // канистры
  sbox(P, mt('#a3221b', 0.5, 0.2), 1.7, 0.24, Z0 + 0.35, 0.18, 0.47, 0.34, 0.03); sbox(P, mt('#38542a', 0.55, 0.2), 1.42, 0.24, Z0 + 0.4, 0.18, 0.47, 0.34, 0.03, 0, 0.3, 0);
  // холодильник «ЗиЛ» у левой стены (скруглённый, хромовая ручка) и радио на нём
  sbox(P, mt('#ece8de', 0.35, 0.05), X0 + 0.42, 0.82, -9.2, 0.75, 1.64, 0.7, 0.12);
  sbox(P, mt('#d0d4d8', 0.15, 1), X0 + 0.8, 1.05, -9.45, 0.04, 0.32, 0.06, 0.015);
  sbox(P, mt('#2b2d33', 0.5, 0.2), X0 + 0.42, 1.76, -9.1, 0.5, 0.24, 0.22, 0.03); sbox(P, mt('#b8bcc2', 0.3, 0.8), X0 + 0.42, 1.95, -9.1, 0.02, 0.3, 0.02);
  // старое кресло у холодильника
  const arm = mt('#5a3a2a', 0.85, 0);
  sbox(P, arm, X0 + 0.55, 0.3, -6.9, 0.8, 0.42, 0.8, 0.08); sbox(P, arm, X0 + 0.22, 0.7, -6.9, 0.18, 0.75, 0.8, 0.06); for (const s of [-1, 1]) sbox(P, arm, X0 + 0.55, 0.56, -6.9 + s * 0.38, 0.8, 0.2, 0.12, 0.05);
  // поворотный круг: стальной лист кольцами (симметричный - поворот машины не выдаёт)
  cyl(P, tone(mt('#5d6268', 0.4, 0.75), 1.05), 0, T(0, 0.012, CZ), 2.75, 2.75, 0.024, 48);
  for (let k = 1; k <= 4; k++) tor(P, tone(mt('#3a3d42', 0.5, 0.6), 1.0), 0, T(0, 0.025, CZ, Math.PI / 2, 0, 0), k * 0.62, 0.012, 0, 4, 48);
  tor(P, tone(mt('#c9a227', 0.45, 0.3), 1.05), 0, T(0, 0.026, CZ, Math.PI / 2, 0, 0), 2.72, 0.035, 0, 4, 64);
  // лампа: провод, эмалированный абажур
  sbox(P, dark, BULB.x, (HT + BULB.y + 0.22) / 2, BULB.z, 0.015, HT - BULB.y - 0.22, 0.015);
  cyl(P, mt('#2f5a45', 0.4, 0.2), 0, T(BULB.x, BULB.y + 0.12, BULB.z), 0.07, 0.34, 0.2, 18, true);
  // лампа дневного света над верстаком
  sbox(P, mt('#d0d0cc', 0.5, 0.3), -2.6, HT - 0.06, Z0 + 0.9, 1.3, 0.06, 0.2, 0.01);
  mesh(P.build(), mats.body, true, true);

  /* ---------- светящееся: лампочка, трубка ---------- */
  const E = new MB(), glowM = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  sph(E, mt('#fff2c8'), 0, T(BULB.x, BULB.y, BULB.z), 0.06, 12, 8);
  box(E, mt('#eaf4ff'), 0, -2.6, HT - 0.1, Z0 + 0.9, 1.2, 0.035, 0.05, 0.015);
  const eg = E.build({ pbr: false }), ec = eg.attributes.color; for (let i = 0; i < ec.count; i++) ec.setXYZ(i, ec.getX(i) * 4, ec.getY(i) * 4, ec.getZ(i) * 4);
  mesh(eg, glowM);

  /* ---------- таблички ---------- */
  const st = signsTex(), sm = carMats(!!o.pbr, false, 0.3).body; sm.map = st; sm.alphaTest = 0.4;
  const S = new MB(), sg = mt('#ffffff', 0.85, 0);
  function sign(x, y, z, ry, w, h, u0, v0, u1, v1, k) {
    const c = shade(x, y, z) * (k || 1), m = tone(sg, c), ca = Math.cos(ry), sa = Math.sin(ry), nx = sa, nz = ca;
    const p = function (dx, dy) { return [x + dx * ca, y + dy, z - dx * sa]; };
    const a = p(-w / 2, -h / 2), b = p(w / 2, -h / 2), cc = p(w / 2, h / 2), d = p(-w / 2, h / 2);
    const i0 = S.vtx(a[0], a[1], a[2], nx, 0, nz, m, 0, -1, u0, v0), i1 = S.vtx(b[0], b[1], b[2], nx, 0, nz, m, 0, -1, u1, v0), i2 = S.vtx(cc[0], cc[1], cc[2], nx, 0, nz, m, 0, -1, u1, v1), i3 = S.vtx(d[0], d[1], d[2], nx, 0, nz, m, 0, -1, u0, v1);
    S.quad(i0, i1, i2, i3);
  }
  sign(-0.2, 2.75, Z0 + 0.02, 0, 3.6, 0.62, 0, 1 - 170 / 512, 1, 1, 0.9); // трафарет ГСК на задней стене
  sign(0.35, 1.85, Z0 + 0.02, 0, 0.62, 0.24, 0, 1 - 322 / 512, 320 / 1024, 1 - 198 / 512, 1.1); // НЕ КУРИТЬ
  sign(X0 + 0.02, 1.95, -7.9, Math.PI / 2, 0.5, 0.62, 340 / 1024, 0, 600 / 1024, 1 - 190 / 512, 1.15); // календарь у холодильника
  sign(-2.9, 2.45, Z0 + 0.05, 0, 0.62, 0.48, 620 / 1024, 1 - 500 / 512, 1, 1 - 190 / 512, 1.1); // план прокачки над верстаком
  mesh(S.build({ uv: true }), sm, false, true);

  /* ---------- свет ---------- */
  const hemi = new THREE.HemisphereLight('#ffe9c8', '#3a332c', 1.25); scene.add(hemi);
  const bulb = new THREE.PointLight('#ffd9a0', o.pbr ? 45 : 4.5, 18, 1.5); bulb.position.copy(BULB); scene.add(bulb);
  const key = new THREE.DirectionalLight('#fff0dc', o.pbr ? 1.8 : 1.1); key.position.set(1.5, 9, CZ + 2.5); key.target.position.set(0, 0, CZ); scene.add(key); scene.add(key.target);
  if (o.shadows) {
    key.castShadow = true; key.shadow.mapSize.set(1024, 1024); const c = key.shadow.camera; c.left = -5; c.right = 5; c.top = 6; c.bottom = -6; c.near = 2; c.far = 14; key.shadow.bias = -0.0006; key.shadow.normalBias = 0.02;
  }
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: o.glow || null, color: '#ffcf80', transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
  glow.scale.set(1.6, 1.6, 1); glow.position.copy(BULB); if (o.glow) scene.add(glow);

  let flick = 0;
  return {
    scene, carZ: CZ,
    /** t - время, вызывать раз в кадр: лампочка иногда моргает */
    update(t, dt) {
      flick -= dt || 0.016;
      if (flick < -6 - Math.random() * 10) flick = 0.35;
      const k = flick > 0 ? (Math.sin(t * 60) > 0.2 ? 0.55 : 1) : 1;
      bulb.intensity = (o.pbr ? 45 : 4.5) * k; glow.material.opacity = 0.55 * k;
    },
    dispose() { all.forEach(function (m) { m.geometry.dispose(); }); st.dispose(); },
  };
}
