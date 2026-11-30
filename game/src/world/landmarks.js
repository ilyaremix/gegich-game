// Знаковые места центра Петербурга (этап 2.5). В OpenStreetMap у них только контуры и простые 3D-части,
// а узнают их по деталям: колоннада Казанского собора, стеклянный глобус Дома Зингера, шпили Адмиралтейства
// и Петропавловки, Александровская колонна, обелиск на площади Восстания, кони Аничкова моста, луковицы
// Спаса на Крови. Здесь эти детали строятся поверх данных карты (в тех же координатах, масштаб 1:1).
import * as THREE from 'three';

const LAT0 = 59.94396, LON0 = 30.34082, KX = 111320 * Math.cos(LAT0 * Math.PI / 180), KZ = 110574;
/** Широта/долгота -> координаты карты (x - восток, z - юг). */
export function ll(lat, lon) { return [(lon - LON0) * KX, -(lat - LAT0) * KZ]; }

// названия мест для надписи «где я» в гонке: из OSM (здание, мост, 3D-часть) или по координатам
const PLACES = [
  { n: 'КАЗАНСКИЙ СОБОР', b: 'Казанский собор', r: 95 }, { n: 'ДОМ ЗИНГЕРА', b: 'Дом Зингера', r: 60 },
  { n: 'СПАС НА КРОВИ', b: 'Собор Воскресения Христова на Крови', r: 70 }, { n: 'АДМИРАЛТЕЙСТВО', p: 'Главная арка адмиралтейства', r: 120 },
  { n: 'ДВОРЦОВАЯ ПЛОЩАДЬ', ll: [59.93906, 30.31583], r: 110 }, { n: 'ЗИМНИЙ ДВОРЕЦ', b: 'Зимний дворец', r: 60 },
  { n: 'ПЕТРОПАВЛОВСКАЯ КРЕПОСТЬ', b: 'Петропавловский собор', r: 160 }, { n: 'ПЛОЩАДЬ ВОССТАНИЯ', ll: [59.93154, 30.3602], r: 90 },
  { n: 'АНИЧКОВ МОСТ', br: 'Аничков мост', r: 50 }, { n: 'ГОСТИНЫЙ ДВОР', b: 'Большой Гостиный Двор', r: 50 },
  { n: 'МИХАЙЛОВСКИЙ ЗАМОК', b: 'Михайловский замок', r: 70 }, { n: 'МАРСОВО ПОЛЕ', ll: [59.94355, 30.33183], r: 120 },
  { n: 'ЛЕТНИЙ САД', ll: [59.94508, 30.33553], r: 110 }, { n: 'ТРОИЦКИЙ МОСТ', br: 'Троицкий мост', r: 70 },
  { n: 'ЛИТЕЙНЫЙ МОСТ', br: 'Литейный мост', r: 70 }, { n: 'ФИНЛЯНДСКИЙ ВОКЗАЛ', b: 'Финляндский вокзал', r: 90 },
  { n: 'ГОРЬКОВСКАЯ', ll: [59.95608, 30.31893], r: 80 }, { n: 'БАШНЯ ГОРОДСКОЙ ДУМЫ', p: 'Башня Городской Думы', r: 40 },
  { n: 'ЕЛИСЕЕВСКИЙ', b: 'Дом торгового товарищества «Братья Елисеевы»', r: 40 }, { n: 'ДВОРЦОВЫЙ МОСТ', br: 'Дворцовый мост', r: 60 },
];

function cen(P) { let x = 0, z = 0; P.forEach(function (p) { x += p[0]; z += p[1]; }); return [x / P.length, z / P.length]; }
function bb(P) { let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; P.forEach(function (p) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); }); return [x0, z0, x1, z1]; }

/** Многоугольник по одну сторону прямой (точка o, нормаль n): остаётся (p - o)·n >= 0 (Сазерленд - Ходжман). */
function clipHalf(P, ox, oz, nx, nz) {
  const out = [], sd = function (p) { return (p[0] - ox) * nx + (p[1] - oz) * nz; };
  for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length], da = sd(a), db = sd(b);
    if (da >= 0) out.push(a);
    if ((da >= 0) !== (db >= 0)) { const t = da / (da - db); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
  }
  return out;
}

/* ---------- материалы и детали ---------- */
function geoAt(g, x, y, z, ry) { const m = new THREE.Matrix4().makeRotationY(ry || 0); m.setPosition(x, y, z); return m; }

/**
 * X: { K, RW, S, bt, CH, MT, boxM, capGeo, shapeGeo, outEdges, wallsGeo }.
 * byName - контуры зданий по имени (из OSM), parts - 3D-части. Возвращает набор имён зданий, которые нарисованы здесь.
 */
export function buildLandmarks(X) {
  const K = X.K, RW = X.RW, S = X.S, bt = X.bt, CH = X.CH, done = new Set();
  const byName = {}; S.b.forEach(function (o) { if (o.n && !byName[o.n]) byName[o.n] = o; });
  const partBy = {}; S.parts.forEach(function (o) { if (o.n && !partBy[o.n]) partBy[o.n] = o; });
  const bridge = function (n) { return S.bridges.filter(function (r) { return r.name === n; }); };
  const GOLD = K.matC('#d9ad45', 0.28, 0.9), BRONZE = K.matC('#3b3a33', 0.45, 0.6), GRANITE = K.matC('#8a5f58', 0.55, 0.05);
  const add = function (key, m, g, x, y, z, ry) { bt.add(key, m, g, x, y, z, ry); };
  const glassM = new THREE.MeshStandardMaterial({ color: '#8fcfc4', roughness: 0.12, metalness: 0.7, emissive: '#1f5a58', emissiveIntensity: 0.6 });

  /* --- Казанский собор: корпус-крест + колоннада полукругом к Невскому --- */
  const kz = byName['Казанский собор'];
  if (kz) {
    const ring = kz.rings[0], c0 = cen(ring);
    let dc = c0, bd = 1e9; S.parts.forEach(function (p) { if (p.r !== 1) return; const c = cen(p.rings[0]), d = Math.hypot(c[0] - c0[0], c[1] - c0[1]); if (d < 110 && d < bd) { bd = d; dc = c; } });
    // ось - вдоль Невского; корпус - по ту сторону прямой в 18 м от купола к Невскому
    let ux = 0.968, uz = 0.25, best = 1e9;
    RW.roads.forEach(function (r) { if (r.name !== 'Невский проспект') return; for (let i = 0; i < r.pts.length - 1; i++) { const a = r.pts[i], b = r.pts[i + 1], mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, d = Math.hypot(mx - dc[0], mz - dc[1]), L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d < best && L > 5) { best = d; ux = (b[0] - a[0]) / L; uz = (b[1] - a[1]) / L; } } });
    if (ux < 0) { ux = -ux; uz = -uz; }
    let nx = -uz, nz = ux; const nv = RW.roads.filter(function (r) { return r.name === 'Невский проспект'; });
    if (nv.length) { const p = nv[0].pts[0]; if ((p[0] - dc[0]) * nx + (p[1] - dc[1]) * nz > 0) { nx = -nx; nz = -nz; } } // нормаль - от Невского к корпусу
    const ox = dc[0] - nx * 18, oz = dc[1] - nz * 18;
    const stone = K.matC('#bdb293', 0.82), body = clipHalf(ring, ox, oz, nx, nz), band = clipHalf(ring, ox, oz, -nx, -nz);
    if (body.length >= 3) {
      const E = X.outEdges([body]);
      add('pw#bdb293', stone, X.wallsGeo(E, c0[0], c0[1], 0, kz.h || 22, 1, 0), c0[0], 0, c0[1]);
      add('pr#5f6a64', K.matC('#5f6a64', 0.5, 0.4), X.shapeGeo([body], kz.h || 22, c0[0], c0[1]), c0[0], 0, c0[1]);
    }
    if (band.length >= 3) { // крыша колоннады: сверху и снизу (видно из-под колонн)
      add('pw#bdb293', stone, X.shapeGeo([band], 14.2, c0[0], c0[1]), c0[0], 0, c0[1]);
      const under = X.shapeGeo([band], 12.2, c0[0], c0[1]), ix = under.index.array, N = under.attributes.normal;
      for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; }
      for (let i = 0; i < N.count; i++) N.setXYZ(i, 0, -1, 0);
      add('pw#bdb293', stone, under, c0[0], 0, c0[1]);
    }
    const shaft = new THREE.CylinderGeometry(0.6, 0.7, 10.6, 10, 1, true), cap = new THREE.BoxGeometry(1.7, 0.7, 1.7), base = new THREE.BoxGeometry(1.8, 0.9, 1.8);
    X.outEdges([ring]).forEach(function (e) {
      const sa = (e.ax - ox) * nx + (e.az - oz) * nz, sb = (e.bx - ox) * nx + (e.bz - oz) * nz;
      if (sa >= 0 && sb >= 0) return; // ребро корпуса
      let t0 = 0, t1 = 1; if (sa >= 0) t0 = sa / (sa - sb); else if (sb >= 0) t1 = sa / (sa - sb);
      const ax = e.ax + (e.bx - e.ax) * t0, az = e.az + (e.bz - e.az) * t0, bx = e.ax + (e.bx - e.ax) * t1, bz = e.az + (e.bz - e.az) * t1, L = Math.hypot(bx - ax, bz - az);
      if (L < 1.5) return;
      const ix = -e.nx * 0.9, iz = -e.nz * 0.9, ang = -Math.atan2(bz - az, bx - ax), n = Math.max(1, Math.round(L / 3.3)), mx = (ax + bx) / 2 + ix, mz = (az + bz) / 2 + iz;
      for (let k = 0; k <= n; k++) {
        const x = ax + (bx - ax) * k / n + ix, z = az + (bz - az) * k / n + iz;
        CH.add('kzcol', stone, shaft, x, z, geoAt(shaft, x, 6.15, z)); CH.add('kzcol', stone, base, x, z, geoAt(base, x, 0.45, z)); CH.add('kzcol', stone, cap, x, z, geoAt(cap, x, 11.8, z));
      }
      CH.add('kzcol', stone, K.unitBox, mx, mz, X.boxM(mx, 13.2, mz, ang, L + 1.2, 2.0, 1.9)); // антаблемент
      CH.add('kzcol', stone, K.unitBox, mx, mz, X.boxM(mx, 14.65, mz, ang, L + 1.0, 0.9, 1.3)); // аттик
    });
    done.add(kz);
  }

  /* --- Дом Зингера: угловая башня, стеклянный купол и глобус; из окна кидают самолётики --- */
  const sg = byName['Дом Зингера'];
  if (sg) {
    const ring = sg.rings[0], c = cen(ring), kb = bridge('Казанский мост');
    let tx = c[0] + 20, tz = c[1] + 20;
    if (kb.length) { let x = 0, z = 0, n = 0; kb.forEach(function (r) { r.pts.forEach(function (p) { x += p[0]; z += p[1]; n++; }); }); tx = x / n; tz = z / n; }
    let corner = ring[0], cd = 1e9; ring.forEach(function (p) { const d = Math.hypot(p[0] - tx, p[1] - tz); if (d < cd) { cd = d; corner = p; } });
    const dx = c[0] - corner[0], dz = c[1] - corner[1], dl = Math.hypot(dx, dz) || 1, x = corner[0] + dx / dl * 5.5, z = corner[1] + dz / dl * 5.5;
    const plaster = K.matC('#c8b79b', 0.8);
    add('pw#c8b79b', plaster, new THREE.CylinderGeometry(4.6, 4.6, 32, 16, 1, true), x, 16, z);
    add('pw#c8b79b', plaster, new THREE.CylinderGeometry(5.2, 5.2, 1.2, 16), x, 32.4, z);
    add('lmglass', glassM, X.capGeo(1, 4.4, 4.4, 33, 8.5), x, 0, z);
    add('lmglass', glassM, new THREE.CylinderGeometry(0.5, 0.9, 2.6, 8), x, 42.6, z);
    const globe = new THREE.Mesh(new THREE.SphereGeometry(2.1, 18, 12), new THREE.MeshStandardMaterial({ color: '#cfefff', roughness: 0.15, metalness: 0.4, emissive: '#7fd8ff', emissiveIntensity: 1.1 }));
    globe.position.set(x, 45.6, z); X.sc.add(globe);
    // голубые окна верхнего этажа - бывший офис соцсети (без логотипов)
    const win = new THREE.Mesh(new THREE.CylinderGeometry(4.65, 4.65, 2.2, 16, 1, true), new THREE.MeshBasicMaterial({ color: '#5a8fd8', side: THREE.DoubleSide }));
    win.position.set(x, 26.5, z); X.sc.add(win);
    S.singer = { x: x, z: z, y: 26.5 };
  }

  /* --- Спас на Крови: шатёр и четыре цветные луковицы --- */
  const sp = byName['Собор Воскресения Христова на Крови'];
  if (sp) {
    const ring = sp.rings[0], c = cen(ring), b = bb(ring), w = Math.min(b[2] - b[0], b[3] - b[1]), H = 26, top = sp.h || 81;
    const wall = K.matC('#c9a77c', 0.8), E = X.outEdges([ring]);
    add('pw#c9a77c', wall, X.wallsGeo(E, c[0], c[1], 0, H, 1, 0), c[0], 0, c[1]);
    add('pr#4f7a6a', K.matC('#4f7a6a', 0.5, 0.4), X.shapeGeo([ring], H, c[0], c[1]), c[0], 0, c[1]);
    const rD = Math.max(4, w * 0.16);
    add('pw#c9a77c', wall, new THREE.CylinderGeometry(rD, rD, 22, 8, 1, true), c[0], H + 11, c[1]);
    add('dome#7aa36a', K.matC('#7aa36a', 0.45, 0.4), X.capGeo(3, rD * 1.05, rD * 1.05, H + 22, top - H - 30), c[0], 0, c[1]);
    add('dome#d9ad45', GOLD, X.capGeo(2, 1.6, 1.6, top - 8, 8), c[0], 0, c[1]);
    const cols = ['#3d6fb0', '#3d8a5a', '#d9ad45', '#c8553d'], o = w * 0.3;
    [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d, i) {
      const x = c[0] + d[0] * o, z = c[1] + d[1] * o, col = cols[i];
      add('pw#c9a77c', wall, new THREE.CylinderGeometry(2.6, 2.6, 9, 8, 1, true), x, H + 4.5, z);
      add('dome' + col, K.matC(col, 0.35, col === '#d9ad45' ? 0.9 : 0.35), X.capGeo(2, 3.2, 3.2, H + 9, 8), x, 0, z);
    });
    done.add(sp);
  }

  /* --- Адмиралтейство: башня над аркой и золотой шпиль с корабликом --- */
  const ap = partBy['Главная арка адмиралтейства'];
  if (ap) {
    const c = cen(ap.rings[0]), y0 = 25;
    add('pw#e8c26a', K.matC('#e8c26a', 0.8), new THREE.BoxGeometry(10, 8, 10), c[0], y0 + 4, c[1]);
    add('pw#f4ead2', K.matC('#f4ead2', 0.8), new THREE.CylinderGeometry(4.2, 4.6, 6, 12), c[0], y0 + 11, c[1]);
    add('dome#d9ad45', GOLD, X.capGeo(1, 3.6, 3.6, y0 + 14, 4), c[0], 0, c[1]);
    add('dome#d9ad45', GOLD, new THREE.CylinderGeometry(0.04, 0.85, 32, 8), c[0], y0 + 34, c[1]);
    add('dome#d9ad45', GOLD, new THREE.BoxGeometry(2.2, 1.4, 0.25), c[0], y0 + 50.5, c[1]);
  }

  /* --- Петропавловский собор: колокольня и шпиль 122 м с ангелом --- */
  const pp = byName['Петропавловский собор'];
  if (pp) {
    const c0 = cen(pp.rings[0]); let tw = null, th = 0;
    S.parts.forEach(function (p) { const c = cen(p.rings[0]); if (Math.hypot(c[0] - c0[0], c[1] - c0[1]) < 60 && (p.h || 0) > th) { th = p.h; tw = c; } });
    const c = tw || c0, y0 = th || 24, wl = K.matC('#efe2b0', 0.8);
    add('pw#efe2b0', wl, new THREE.BoxGeometry(9, 12, 9), c[0], y0 + 6, c[1]);
    add('pw#efe2b0', wl, new THREE.BoxGeometry(6.5, 9, 6.5), c[0], y0 + 16.5, c[1]);
    add('dome#d9ad45', GOLD, X.capGeo(1, 3.6, 3.6, y0 + 21, 5), c[0], 0, c[1]);
    add('dome#d9ad45', GOLD, new THREE.CylinderGeometry(0.06, 1.05, 122 - y0 - 28, 8), c[0], (122 + y0 + 26) / 2, c[1]);
    add('dome#d9ad45', GOLD, new THREE.BoxGeometry(2.4, 0.5, 0.3), c[0], 121, c[1]);
  }

  /* --- Александровская колонна на Дворцовой --- */
  {
    const p = ll(59.93906, 30.31583), x = p[0], z = p[1];
    add('lmgr', GRANITE, new THREE.BoxGeometry(6.6, 2.6, 6.6), x, 1.3, z);
    add('lmgr', GRANITE, new THREE.BoxGeometry(5.4, 3.4, 5.4), x, 4.3, z);
    add('lmcol', K.matC('#b07a6e', 0.45, 0.05), new THREE.CylinderGeometry(1.55, 1.85, 25.6, 16, 1, true), x, 6 + 12.8, z);
    add('lmbr', BRONZE, new THREE.BoxGeometry(3.6, 2.2, 3.6), x, 32.7, z);
    add('lmbr', BRONZE, new THREE.CylinderGeometry(1.3, 1.5, 4.2, 10), x, 35.9, z);
    add('lmbr', BRONZE, new THREE.CylinderGeometry(0.35, 0.6, 4.4, 8), x, 40.2, z); // ангел
    add('lmbr', BRONZE, new THREE.BoxGeometry(0.18, 4.2, 0.18), x + 0.5, 44.5, z);
    add('lmbr', BRONZE, new THREE.BoxGeometry(2.4, 0.18, 0.18), x + 0.5, 45.6, z);
    K.rwCircle(x, z, 3.6, 'statue', 50);
    S.column = [x, z];
  }

  /* --- обелиск «Городу-герою Ленинграду» на площади Восстания --- */
  {
    const p = ll(59.93154, 30.3602), x = p[0], z = p[1], gm = K.matC('#7a6a64', 0.5, 0.05);
    add('lmgr', GRANITE, new THREE.BoxGeometry(8, 2.2, 8), x, 1.1, z);
    add('lmob', gm, new THREE.CylinderGeometry(1.2, 2.7, 33, 4, 1).rotateY(Math.PI / 4), x, 2.2 + 16.5, z);
    add('dome#d9ad45', GOLD, new THREE.OctahedronGeometry(1.6, 0), x, 36.4, z);
    K.rwCircle(x, z, 4.6, 'statue', 40);
  }

  /* --- кони Клодта на Аничковом мосту --- */
  const an = bridge('Аничков мост');
  if (an.length) {
    const P = []; an.forEach(function (r) { P.push(r.pts[0], r.pts[r.pts.length - 1]); });
    const c = cen(P); let a = P[0], b = P[1], md = 0;
    P.forEach(function (p) { P.forEach(function (q) { const d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (d > md) { md = d; a = p; b = q; } }); });
    const ux = (b[0] - a[0]) / md, uz = (b[1] - a[1]) / md, w = Math.max.apply(null, an.map(function (r) { return r.w; }));
    let span = 0; an.forEach(function (r) { r.pts.forEach(function (p) { span = Math.max(span, Math.abs((p[0] - c[0]) * -uz + (p[1] - c[1]) * ux)); }); });
    const half = md / 2 + 2, side = span + w / 2 + 1.8;
    [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(function (s, i) {
      const x = c[0] + ux * half * s[0] - uz * side * s[1], z = c[1] + uz * half * s[0] + ux * side * s[1], ry = Math.atan2(ux * s[0], uz * s[0]);
      add('lmgr', GRANITE, new THREE.BoxGeometry(2.2, 2.2, 4.4), x, 1.1, z, ry);
      const hg = new THREE.Group(), body = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.0, 2.4), BRONZE);
      body.position.set(0, 3.5, 0); body.rotation.x = i % 2 ? -0.35 : -0.55; hg.add(body);
      const neck = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.4, 0.5), BRONZE); neck.position.set(0, 4.5, -1.2); neck.rotation.x = 0.5; hg.add(neck);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.45, 0.9), BRONZE); head.position.set(0, 5.2, -1.6); hg.add(head);
      [[-0.3, -0.9], [0.3, -0.9]].forEach(function (l) { const lg = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.3, 0.2), BRONZE); lg.position.set(l[0], 4.0, l[1] - 0.3); lg.rotation.x = -0.9; hg.add(lg); });
      [[-0.3, 0.9], [0.3, 0.9]].forEach(function (l) { const lg = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.5, 0.22), BRONZE); lg.position.set(l[0], 2.9, l[1]); hg.add(lg); });
      const man = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 1.8, 8), BRONZE); man.position.set(0.7, 3.1, 0.6); man.rotation.z = 0.3; hg.add(man);
      hg.position.set(x, 0, z); hg.rotation.y = ry; X.sc.add(hg);
      K.rwCircle(x, z, 1.6, 'statue', 6);
    });
  }

  // места для надписей «где я»
  S.places = [];
  PLACES.forEach(function (P) {
    let c = null;
    if (P.b && byName[P.b]) c = cen(byName[P.b].rings[0]);
    else if (P.p && partBy[P.p]) c = cen(partBy[P.p].rings[0]);
    else if (P.br) { const L = bridge(P.br); if (L.length) { const pts = []; L.forEach(function (r) { r.pts.forEach(function (p) { pts.push(p); }); }); c = cen(pts); } }
    else if (P.ll) c = ll(P.ll[0], P.ll[1]);
    if (c) S.places.push({ n: P.n, x: c[0], z: c[1], r: P.r });
  });
  return done;
}
