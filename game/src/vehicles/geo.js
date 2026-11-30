// Этап 3: геометрия машин без файлов-моделей. Кузов «выдавливается» по сечениям (кольцам) вдоль машины:
// у каждого сечения своя высота порога, линии капота/окон, крыши, ширина, фаски; арки колёс вырезаются
// подъёмом нижней кромки. Квадраты сетки раскладываются по зонам: краска, полосы ливреи, зазоры дверей,
// стёкла (в отдельный меш), стойки, капот, двери, крышка багажника (номер детали у вершины - чтобы
// деталь могла отлететь, а вмятины - продавить кузов). Цвет, шероховатость, металл и признак лака - в вершинах.
import * as THREE from 'three';

let MID = 1;
export function mt(hex, rough, metal, paint) {
  const c = new THREE.Color(hex);
  // paint: 1 - основная краска (лак + цвет экземпляра батча), 0.5 - прочая краска (только лак)
  return { id: (MID++) % 4000 + 1, c: [c.r, c.g, c.b], p: [rough === undefined ? 0.8 : rough, metal || 0, paint === true ? 1 : (paint || 0)] };
}
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const _V = new THREE.Vector3(), _N = new THREE.Vector3();

/* ---------- накопитель геометрии: позиции, нормали, цвет, PBR, номер детали, «шов» ---------- */
export class MB {
  constructor() {
    this.pos = []; this.nor = []; this.col = []; this.pbr = []; this.uv = []; this.idx = []; this.part = []; this.weld = [];
    this.M = new THREE.Matrix4(); this.NM = new THREE.Matrix3(); this.stack = []; this.neg = false;
  }
  get count() { return this.pos.length / 3; }
  push(m) { this.stack.push(this.M.clone()); if (m) this.M.multiply(m); this._upd(); return this; }
  pop() { this.M = this.stack.pop(); this._upd(); return this; }
  _upd() { this.NM.getNormalMatrix(this.M); this.neg = this.M.determinant() < 0; }
  vtx(x, y, z, nx, ny, nz, m, part, weld, u, v) {
    _V.set(x, y, z).applyMatrix4(this.M); _N.set(nx, ny, nz).applyMatrix3(this.NM); const l = _N.length() || 1;
    this.pos.push(_V.x, _V.y, _V.z); this.nor.push(_N.x / l, _N.y / l, _N.z / l);
    this.col.push(m.c[0], m.c[1], m.c[2]); this.pbr.push(m.p[0], m.p[1], m.p[2]);
    this.uv.push(u || 0, v || 0); this.part.push(part || 0); this.weld.push(weld === undefined ? -1 : weld);
    return this.count - 1;
  }
  tri(a, b, c) { if (this.neg) this.idx.push(a, c, b); else this.idx.push(a, b, c); }
  quad(a, b, c, d) { this.tri(a, b, c); this.tri(a, c, d); }
  /** добавить готовую геометрию three.js одним материалом (inv - вывернуть: видно изнутри) */
  geo(g, m, part, mtx, inv) {
    if (mtx) this.push(mtx);
    const P = g.attributes.position, Nn = g.attributes.normal, U = g.attributes.uv, base = this.count, k = inv ? -1 : 1;
    for (let i = 0; i < P.count; i++) this.vtx(P.getX(i), P.getY(i), P.getZ(i), Nn.getX(i) * k, Nn.getY(i) * k, Nn.getZ(i) * k, m, part, -1, U ? U.getX(i) : 0, U ? U.getY(i) : 0);
    const tri = inv ? (a, b, c) => this.tri(a, c, b) : (a, b, c) => this.tri(a, b, c);
    if (g.index) for (let i = 0; i < g.index.count; i += 3) tri(base + g.index.getX(i), base + g.index.getX(i + 1), base + g.index.getX(i + 2));
    else for (let i = 0; i < P.count; i += 3) tri(base + i, base + i + 1, base + i + 2);
    if (mtx) this.pop();
    return this;
  }
  build(o) {
    o = o || {};
    const g = new THREE.BufferGeometry(), n = this.count;
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    if (o.color !== false) g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    if (o.pbr !== false) g.setAttribute('pbr', new THREE.Float32BufferAttribute(this.pbr, 3));
    if (o.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setIndex(n > 65000 ? new THREE.Uint32BufferAttribute(this.idx, 1) : new THREE.Uint16BufferAttribute(this.idx, 1));
    g.computeBoundingSphere(); g.computeBoundingBox();
    g.userData.part = Uint8Array.from(this.part); g.userData.weld = Int32Array.from(this.weld);
    return g;
  }
}

/* ---------- простые детали ---------- */
// Q.lite - облегчённые модели для трафика (их десятки в кадре): бруски без фасок, меньше сегментов
export const Q = { lite: false };
const GC = new Map();
function cached(key, fn) { let g = GC.get(key); if (!g) { g = fn(); GC.set(key, g); } return g; }
const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s1 = new THREE.Vector3(1, 1, 1), _p = new THREE.Vector3();
export function T(x, y, z, rx, ry, rz, sx, sy, sz) {
  _e.set(rx || 0, ry || 0, rz || 0, 'YXZ'); _q.setFromEuler(_e);
  return new THREE.Matrix4().compose(_p.set(x || 0, y || 0, z || 0), _q, sx === undefined ? _s1 : new THREE.Vector3(sx, sy === undefined ? sx : sy, sz === undefined ? sx : sz));
}
/** скруглённый брусок (как RBox в game.js): w, h, d - размеры, r - радиус фаски */
export function rboxGeo(w, h, d, r) {
  r = Math.max(0, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001));
  const key = 'rb' + [w, h, d, r].map((v) => v.toFixed(3)).join('_');
  return cached(key, function () {
    if (r < 0.004) return new THREE.BoxGeometry(w, h, d);
    const s = r > 0.03 ? 2 : 1, n = 2 * s + 1, geo = new THREE.BoxGeometry(1, 1, 1, n, n, n);
    const pos = geo.attributes.position, nor = geo.attributes.normal, hs = [w / 2, h / 2, d / 2], v = [0, 0, 0], p = [0, 0, 0], dl = [0, 0, 0];
    for (let i = 0; i < pos.count; i++) {
      v[0] = pos.getX(i); v[1] = pos.getY(i); v[2] = pos.getZ(i);
      let len = 0;
      for (let a = 0; a < 3; a++) {
        const j = Math.round((v[a] + 0.5) * n), H = hs[a];
        const c = j <= s ? -H + r * j / s : H - r + r * (j - s - 1) / s;
        const inner = clamp(c, -(H - r), H - r); p[a] = inner; dl[a] = c - inner; len += dl[a] * dl[a];
      }
      len = Math.sqrt(len);
      if (len > 1e-6) { for (let a = 0; a < 3; a++) p[a] += dl[a] / len * r; nor.setXYZ(i, dl[0] / len, dl[1] / len, dl[2] / len); }
      pos.setXYZ(i, p[0], p[1], p[2]);
    }
    return geo;
  });
}
export function box(mb, m, part, x, y, z, w, h, d, r, rx, ry, rz) { mb.geo(rboxGeo(w, h, d, Q.lite && (r || 0) < 0.05 ? 0 : (r || 0)), m, part, T(x, y, z, rx, ry, rz)); }
const sg = (n) => (Q.lite ? Math.max(6, Math.round(n * 0.55)) : n);
export function cyl(mb, m, part, mtx, rt, rb, h, seg, open, t0, tl, inv) {
  seg = sg(seg || 16);
  mb.geo(cached('cy' + [rt, rb, h, seg, open ? 1 : 0, t0, tl].join('_'), () => new THREE.CylinderGeometry(rt, rb, h, seg, 1, !!open, t0 || 0, tl || Math.PI * 2)), m, part, mtx, inv);
}
export function sph(mb, m, part, mtx, r, ws, hs, t0, tl) {
  ws = sg(ws || 14); hs = sg(hs || 10);
  mb.geo(cached('sp' + [r, ws, hs, t0, tl].join('_'), () => new THREE.SphereGeometry(r, ws, hs, 0, Math.PI * 2, t0 || 0, tl || Math.PI)), m, part, mtx);
}
export function tor(mb, m, part, mtx, R, t, arc, rs, ts) {
  rs = sg(rs || 8); ts = sg(ts || 24);
  mb.geo(cached('to' + [R, t, arc, rs, ts].join('_'), () => new THREE.TorusGeometry(R, t, rs, ts, arc || Math.PI * 2)), m, part, mtx);
}
export function disc(mb, m, part, mtx, r, seg) { mb.geo(cached('dc' + r + '_' + seg, () => new THREE.CircleGeometry(r, seg || 18)), m, part, mtx); }
/** плоский многоугольник (точки [x, y] в плоскости XY, смотрит в +Z), с фаской-толщиной d (выдавливание) */
export function plate(mb, m, part, mtx, pts, d, bev) {
  const sh = new THREE.Shape(pts.map((p) => new THREE.Vector2(p[0], p[1])));
  const g = new THREE.ExtrudeGeometry(sh, { depth: d || 0.02, bevelEnabled: !!bev, bevelThickness: bev || 0, bevelSize: bev || 0, bevelSegments: 1, curveSegments: 6 });
  mb.geo(g, m, part, mtx); g.dispose();
}
/** выдавленный профиль: точки [y, z] (сечение в плоскости YZ), выдавливание по X на ширину w (по центру) */
export function prism(mb, m, part, mtx, pts, w, bev) {
  const sh = new THREE.Shape(pts.map((p) => new THREE.Vector2(p[1], p[0])));
  const g = new THREE.ExtrudeGeometry(sh, { depth: w, bevelEnabled: !!bev, bevelThickness: bev || 0, bevelSize: bev || 0, bevelSegments: 1, curveSegments: 4 });
  // shape в XY (x = z профиля, y = y профиля), выдавливание по +Z -> поворачиваем: Z -> X, X -> Z
  const r = new THREE.Matrix4().set(0, 0, 1, -w / 2, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1);
  mb.push(mtx); mb.geo(g, m, part, r); mb.pop(); g.dispose();
}

/* ---------- монотонный кубический сплайн (без перехлёстов) ---------- */
function mono(xs, ys) {
  const n = xs.length, d = [], m = new Array(n);
  for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / ((xs[i + 1] - xs[i]) || 1e-6));
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) { m[i] = m[i + 1] = 0; continue; }
    const a = m[i] / d[i], b = m[i + 1] / d[i], h = a * a + b * b;
    if (h > 9) { const t = 3 / Math.sqrt(h); m[i] = t * a * d[i]; m[i + 1] = t * b * d[i]; }
  }
  return function (x) {
    let i = 0; while (i < n - 2 && xs[i + 1] < x) i++;
    const h = (xs[i + 1] - xs[i]) || 1e-6, t = clamp((x - xs[i]) / h, 0, 1), t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h * m[i + 1];
  };
}
function lin(xs, ys) {
  return function (x) { let i = 0; while (i < xs.length - 2 && xs[i + 1] < x) i++; const t = clamp((x - xs[i]) / ((xs[i + 1] - xs[i]) || 1e-6), 0, 1); return ys[i] + (ys[i + 1] - ys[i]) * t; };
}

/* ---------- кузов ---------- */
// Номера деталей (общие для всех машин): по ним отрываются детали и бьются стёкла.
export const PART = { body: 0, hood: 1, trunk: 2, doorL: 3, doorR: 4, bumpF: 5, bumpR: 6, mirror: 7, glass: 8, rack: 9, packet: 10, hlL: 11, hlR: 12, tlL: 13, tlR: 14, wing: 15, bar: 16, mirrorR: 17 };
export const PART_NAME = Object.keys(PART).reduce(function (a, k) { a[PART[k]] = k; return a; }, []);

const HALF_TAGS = ['', 'U', 'U', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'D', 'G', 'G', 'G', 'C', 'C', 'C', 'R', 'R', 'R'];
const NH = HALF_TAGS.length, NR = NH * 2 - 2; // точек в половине кольца и в кольце

/**
 * spec: L, W, z0 (z переда, по умолчанию -L/2), bot (порог), under (подъём днища), rb/rs/rr (фаски низа, плеча, крыши),
 *   bulge (выпуклость боковины), deck (полка от плеча до стекла), tum (завал стёкол), hoodCrown, roofCrown, smooth,
 *   keys: [[s, линия окон/капота, крыша|null, ширинаK (доля W/2)], ...] - s от переднего торца,
 *   botKeys: [[s, порог]] - подъём низа у бамперов, arches: [{s, r, y}], bands: [{y0, y1, m, s0?, s1?}],
 *   ws/rw: участки ветрового и заднего стекла по s, sw: боковые окна по s, pillars: [[s0, s1]] - стойки,
 *   hood/trunk/doors: [s0, s1], gaps: [s...] - зазоры панелей, rearGlass: вертикальное заднее стекло (универсал),
 *   m: { paint, pillar, under, gap, low (двухцветный низ: y < lowY) }
 * Возвращает высоты по s (для деталей) и пишет в mb (кузов) и gb (стёкла).
 */
export function hull(mb, gb, spec) {
  const L = spec.L, W2 = spec.W / 2, z0 = spec.z0 === undefined ? -L / 2 : spec.z0, M = spec.m;
  const K = spec.keys, xs = K.map((k) => k[0]);
  const F = spec.smooth ? mono : lin;
  const fBelt = F(xs, K.map((k) => k[1])), fRoof = F(xs, K.map((k) => (k[2] == null ? k[1] : k[2])));
  const fHw = F(xs, K.map((k) => (k[3] === undefined ? 1 : k[3]) * W2));
  const fGw = F(xs, K.map((k) => (k[4] === undefined ? -1 : k[4])));
  const bk = spec.botKeys || [[0, spec.bot], [L, spec.bot]], fBot = lin(bk.map((k) => k[0]), bk.map((k) => k[1]));
  const deck = spec.deck === undefined ? 0.07 : spec.deck, tum = spec.tum === undefined ? 0.09 : spec.tum;
  // сечения
  const S = [];
  const add = (s) => { if (s >= -1e-6 && s <= L + 1e-6) S.push(clamp(s, 0, L)); };
  const step = (spec.step || 0.15) * (Q.lite ? 2 : 1), an = Q.lite ? 5 : 8;
  for (let s = 0; s < L; s += step) add(s);
  add(L); xs.forEach(add);
  (spec.arches || []).forEach((a) => { for (let i = 0; i <= an; i++) add(a.s - a.r + 2 * a.r * i / an); add(a.s - a.r - 0.03); add(a.s + a.r + 0.03); });
  (spec.gaps || []).forEach((g) => { add(g - 0.007); add(g + 0.007); });
  [spec.ws, spec.rw, spec.sw, spec.hood, spec.trunk].concat(spec.pillars || []).forEach((r) => { if (r) { add(r[0]); add(r[1]); } });
  S.sort((a, b) => a - b);
  const st = [S[0]]; for (let i = 1; i < S.length; i++) if (S[i] - st[st.length - 1] > 0.0045) st.push(S[i]); else if (i === S.length - 1) st[st.length - 1] = S[i];
  const ns = st.length;
  // кольца
  const ring = new Float32Array(ns * NR * 3), info = [];
  let ghMax = 0;
  for (let i = 0; i < ns; i++) {
    const s = st[i];
    let yb = fBot(s);
    (spec.arches || []).forEach((a) => { const d = s - a.s; if (Math.abs(d) < a.r) yb = Math.max(yb, a.y + Math.sqrt(a.r * a.r - d * d)); });
    const yt = Math.max(fBelt(s), yb + 0.08), yr0 = fRoof(s), gh = Math.max(0, yr0 - yt);
    const yr = yt + Math.max(gh, 0.002);
    const hw = Math.max(0.2, fHw(s));
    const rb = Math.min(spec.rb === undefined ? 0.07 : spec.rb, (yt - yb) * 0.3, hw * 0.3);
    const rs = Math.min(spec.rs === undefined ? 0.06 : spec.rs, (yt - yb) * 0.4, hw * 0.4);
    const gk = fGw(s);
    const gwb = Math.min(gk > 0 ? gk * W2 : hw - deck, hw - rs - 0.002), gwt = Math.max(0.15, gwb - (gh > 0.05 ? tum * clamp(gh / 0.4, 0, 1.2) : 0));
    const rr = Math.min(spec.rr === undefined ? 0.07 : spec.rr, gh * 0.45, gwt * 0.35);
    ghMax = Math.max(ghMax, gh);
    const hp = [];
    const under = spec.under === undefined ? 0.04 : spec.under;
    hp.push([0, yb + under], [(hw - rb) * 0.55, yb + under * 0.4], [hw - rb, yb]);
    for (let k = 1; k <= 3; k++) { const a = -Math.PI / 2 + k / 3 * Math.PI / 2; hp.push([hw - rb + Math.cos(a) * rb, yb + rb + Math.sin(a) * rb]); }
    // боковина: точки разбиения - по краям полос ливреи, если попадают
    const y0 = yb + rb, y1 = yt - rs, split = [];
    (spec.bands || []).forEach((b) => { [b.y0, b.y1].forEach((y) => { if (y > y0 + 0.01 && y < y1 - 0.01) split.push(y); }); });
    split.sort((a, b) => a - b);
    const ys = [];
    for (let k = 1; k <= 3; k++) ys.push(split[k - 1] !== undefined ? split[k - 1] : y0 + (y1 - y0) * k / 4);
    ys.sort((a, b) => a - b); ys.push(y1);
    const bul = spec.bulge === undefined ? 0.02 : spec.bulge;
    ys.forEach((y) => { const f = clamp((y - y0) / ((y1 - y0) || 1), 0, 1); hp.push([hw + bul * Math.sin(Math.PI * f) * (y < y1 ? 1 : 0), y]); });
    for (let k = 1; k <= 4; k++) { const a = k / 4 * Math.PI / 2; hp.push([hw - rs + Math.cos(a) * rs, yt - rs + Math.sin(a) * rs]); }
    hp.push([gwb, yt]);
    for (let k = 1; k <= 3; k++) { const f = k / 3; hp.push([gwb + (gwt - gwb) * f, yt + (yr - rr - yt) * f]); }
    for (let k = 1; k <= 3; k++) { const a = k / 3 * Math.PI / 2; hp.push([gwt - rr + Math.cos(a) * rr, yr - rr + Math.sin(a) * rr]); }
    const xr = gwt - rr, x1 = Math.max(0.02, xr - 0.07);
    hp.push([x1, yr], [x1 * 0.5, yr], [0, yr]);
    // выпуклость капота/крыши
    const hc = spec.hoodCrown === undefined ? 0.035 : spec.hoodCrown, rc = spec.roofCrown === undefined ? 0.03 : spec.roofCrown, w = clamp(gh / 0.15, 0, 1);
    for (let k = 14; k < NH; k++) { const x = hp[k][0]; hp[k][1] += (1 - w) * hc * (1 - (x / hw) * (x / hw)); if (k >= 18) hp[k][1] += w * rc * (1 - Math.min(1, (x / gwt) * (x / gwt))); }
    hp[0][0] = 0; hp[NH - 1][0] = 0;
    const z = z0 + s;
    for (let j = 0; j < NR; j++) {
      const h = j < NH ? j : NR - j, sx = j < NH ? 1 : -1, o = (i * NR + j) * 3;
      ring[o] = hp[h][0] * sx; ring[o + 1] = hp[h][1]; ring[o + 2] = z;
    }
    info.push({ s, yb, yt, yr, gh, hw, gwb, gwt });
  }
  // нормали сетки (накоплением по граням)
  const nrm = new Float32Array(ns * NR * 3), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), d = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), fn = new THREE.Vector3();
  const P = (i, j, v) => v.fromArray(ring, (i * NR + ((j + NR) % NR)) * 3);
  for (let i = 0; i < ns - 1; i++) for (let j = 0; j < NR; j++) {
    P(i, j, a); P(i, j + 1, b); P(i + 1, j + 1, c); P(i + 1, j, d);
    e1.subVectors(c, a); e2.subVectors(b, d); fn.crossVectors(e2, e1); // площадь со знаком: наружу
    [[i, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]].forEach((q) => { const o = (q[0] * NR + ((q[1] + NR) % NR)) * 3; nrm[o] += fn.x; nrm[o + 1] += fn.y; nrm[o + 2] += fn.z; });
  }
  for (let k = 0; k < ns * NR; k++) { fn.fromArray(nrm, k * 3); if (fn.lengthSq() < 1e-12) fn.set(0, 1, 0); fn.normalize().toArray(nrm, k * 3); }
  // классификация квадратов
  const inR = (r, s) => !!r && s >= r[0] - 1e-4 && s <= r[1] + 1e-4;
  const inPil = (s) => (spec.pillars || []).some((p) => s > p[0] - 1e-4 && s < p[1] + 1e-4);
  const nearGap = (s) => (spec.gaps || []).some((g) => Math.abs(s - g) < 0.0075);
  const doorPart = (s, x) => (inR(spec.doors, s) ? (x > 0 ? PART.doorR : PART.doorL) : 0);
  const topPart = (s) => (inR(spec.hood, s) ? PART.hood : inR(spec.trunk, s) ? PART.trunk : 0);
  function cls(i, j) {
    const h = j < NH - 1 ? j + 1 : NR - j, tag = HALF_TAGS[h], s = (st[i] + st[i + 1]) / 2;
    const I0 = info[i], I1 = info[i + 1], x = ring[(i * NR + j) * 3] + ring[(i * NR + (j + 1) % NR) * 3];
    const ym = (ring[(i * NR + j) * 3 + 1] + ring[(i * NR + (j + 1) % NR) * 3 + 1] + ring[((i + 1) * NR + j) * 3 + 1]) / 3;
    const collapsed = Math.max(I0.gh, I1.gh) < 0.02, minGh = Math.min(I0.gh, I1.gh);
    if (tag === 'U') return { m: M.under, p: 0 };
    if (tag === 'S') {
      let m = M.paint;
      if (M.low && ym < spec.lowY) m = M.low;
      (spec.bands || []).forEach((bd) => { if (ym > bd.y0 && ym < bd.y1 && (bd.s0 === undefined || (s > bd.s0 && s < bd.s1))) m = bd.m; });
      if (nearGap(s) && ym > Math.min(I0.yb, I1.yb) + 0.03 && ym < Math.min(I0.yt, I1.yt) - 0.01) m = M.gap;
      return { m, p: ym > Math.max(I0.yb, I1.yb) + 0.05 ? doorPart(s, x) : 0 };
    }
    if (tag === 'D') return { m: nearGap(s) && collapsed ? M.gap : M.paint, p: collapsed ? topPart(s) : doorPart(s, x) };
    if (tag === 'G') {
      if (inR(spec.sw, s) && minGh > 0.12 && !inPil(s)) return { g: true, p: doorPart(s, x) || PART.glass };
      if (collapsed) return { m: nearGap(s) ? M.gap : M.paint, p: topPart(s) };
      return { m: M.pillar || M.paint, p: 0 };
    }
    if (tag === 'C') return { m: collapsed ? (nearGap(s) ? M.gap : M.paint) : (M.top || M.paint), p: collapsed ? topPart(s) : 0 };
    // крыша
    if (collapsed) return { m: nearGap(s) ? M.gap : M.paint, p: topPart(s) };
    if (inR(spec.ws, s) || inR(spec.rw, s)) {
      if (h === NH - 3) return { m: M.pillar || M.paint, p: 0 };
      return { g: true, p: inR(spec.rw, s) && spec.hatch ? PART.trunk : PART.glass };
    }
    return { m: (M.top && minGh > 0.1) ? M.top : M.paint, p: 0 };
  }
  // выдача вершин: общая точка сетки + деталь + материал -> одна вершина (цвета не растекаются, детали отделимы)
  const vmB = new Map(), vmG = new Map();
  function V(dst, map, i, j, m, p) {
    j = (j + NR) % NR;
    const key = ((i * NR + j) * 32 + p) * 4096 + (m.id || 0);
    let v = map.get(key);
    if (v === undefined) { const o = (i * NR + j) * 3; v = dst.vtx(ring[o], ring[o + 1], ring[o + 2], nrm[o], nrm[o + 1], nrm[o + 2], m, p, i * NR + j); map.set(key, v); }
    return v;
  }
  const GM = M.glass || M.glassVC || M.paint;
  for (let i = 0; i < ns - 1; i++) for (let j = 0; j < NR; j++) {
    const c0 = cls(i, j);
    if (c0.g) { if (gb) gb.quad(V(gb, vmG, i, j, GM, c0.p), V(gb, vmG, i, j + 1, GM, c0.p), V(gb, vmG, i + 1, j + 1, GM, c0.p), V(gb, vmG, i + 1, j, GM, c0.p)); else if (M.glassVC) { const m = M.glassVC; mb.quad(V(mb, vmB, i, j, m, c0.p), V(mb, vmB, i, j + 1, m, c0.p), V(mb, vmB, i + 1, j + 1, m, c0.p), V(mb, vmB, i + 1, j, m, c0.p)); } continue; }
    mb.quad(V(mb, vmB, i, j, c0.m, c0.p), V(mb, vmB, i, j + 1, c0.m, c0.p), V(mb, vmB, i + 1, j + 1, c0.m, c0.p), V(mb, vmB, i + 1, j, c0.m, c0.p));
  }
  // торцы
  function cap(i, dir) {
    const pts = []; for (let j = 0; j < NR; j++) pts.push(new THREE.Vector2(ring[(i * NR + j) * 3], ring[(i * NR + j) * 3 + 1]));
    // убираем почти совпадающие точки (схлопнутая крыша)
    const clean = [], map = [];
    pts.forEach((p, k) => { if (!clean.length || p.distanceTo(clean[clean.length - 1]) > 1e-4) { clean.push(p); map.push(k); } });
    if (clean.length > 3 && clean[0].distanceTo(clean[clean.length - 1]) < 1e-4) { clean.pop(); map.pop(); }
    const tris = THREE.ShapeUtils.triangulateShape(clean, []), z = ring[(i * NR) * 3 + 2], I = info[i];
    tris.forEach((t) => {
      const cy = (clean[t[0]].y + clean[t[1]].y + clean[t[2]].y) / 3;
      const cx = (clean[t[0]].x + clean[t[1]].x + clean[t[2]].x) / 3;
      let m = M.paint, p = dir < 0 ? (spec.capFPart || 0) : (spec.capRPart || 0);
      if (dir > 0 && spec.capRw && Math.abs(cx) > spec.capRw) p = 0; // фонари по углам остаются на кузове, дверь - середина
      if (dir > 0 && spec.rearGlass && cy > I.yt + 0.02) m = M.dark || M.under;
      if (M.low && cy < spec.lowY) m = M.low;
      const vs = t.map((k) => mb.vtx(clean[k].x, clean[k].y, z, 0, 0, dir, m, p));
      // ориентация: нормаль треугольника должна смотреть по dir
      const ax = clean[t[1]].x - clean[t[0]].x, ay = clean[t[1]].y - clean[t[0]].y, bx = clean[t[2]].x - clean[t[0]].x, by = clean[t[2]].y - clean[t[0]].y;
      if ((ax * by - ay * bx) * dir > 0) mb.tri(vs[0], vs[1], vs[2]); else mb.tri(vs[0], vs[2], vs[1]);
    });
  }
  cap(0, -1); cap(ns - 1, 1);
  // функции для расстановки деталей
  const at = (s) => {
    s = clamp(s, 0, L); let i = 0; while (i < ns - 2 && st[i + 1] < s) i++;
    const A = info[i], B = info[i + 1], t = clamp((s - A.s) / ((B.s - A.s) || 1e-6), 0, 1), r = {};
    for (const k in A) r[k] = A[k] + (B[k] - A[k]) * t;
    return r;
  };
  return { at, z0, L, ns, ghMax, spec };
}

/* ---------- колесо: шина (вращение профиля) + диск, ось - X, наружная сторона - +X ---------- */
const TIRE = mt('#141414', 0.92, 0), TIRE_SIDE = mt('#1b1b1b', 0.85, 0);
export function wheelGeo(o) {
  const key = 'wh' + JSON.stringify(o) + (Q.lite ? 'L' : '');
  return cached(key, function () {
    const mb = new MB(), R = o.r, Wd = o.w, rim = R * (o.rimK || 0.6), toX = new THREE.Matrix4().makeRotationZ(-Math.PI / 2);
    o = Object.assign({}, o, { seg: Q.lite ? 14 : (o.seg || 26) });
    const prof = [[rim * 0.97, -Wd * 0.5], [R * 0.8, -Wd * 0.52], [R * 0.95, -Wd * 0.47], [R, -Wd * 0.36], [R, Wd * 0.36], [R * 0.95, Wd * 0.47], [R * 0.8, Wd * 0.52], [rim * 0.97, Wd * 0.5]];
    const tg = new THREE.LatheGeometry(prof.map((p) => new THREE.Vector2(p[0], p[1])), o.seg || 26);
    mb.geo(tg, TIRE, 0, toX); tg.dispose();
    const RIM = mt(o.rimC || '#b9bec6', o.rimR === undefined ? 0.35 : o.rimR, o.rimM === undefined ? 0.85 : o.rimM), DARK = mt('#0c0c0e', 0.8, 0.2), CAP = mt(o.capC || '#d9dde3', 0.2, 0.95);
    const xo = Wd * 0.5 - 0.012; // плоскость лицевой стороны диска
    // обод (бортик) и тёмная глубина диска
    tor(mb, RIM, 0, T(xo - 0.005, 0, 0, 0, Math.PI / 2, 0), rim * 0.97, 0.016, 0, 6, o.seg || 26);
    disc(mb, DARK, 0, T(xo - 0.075, 0, 0, 0, Math.PI / 2, 0), rim * 0.96, o.seg || 22); // тёмная глубина за спицами
    const face = T(xo - 0.03, 0, 0, 0, Math.PI / 2, 0); // диск в плоскости YZ, смотрит в +X
    const kind = o.rim || 'steel';
    if (kind === 'steel' || kind === 'truck') {
      const pr = [[rim * 0.95, 0.0], [rim * 0.75, 0.02], [rim * 0.55, 0.012], [rim * 0.3, 0.028], [0.001, 0.03]];
      const lg = new THREE.LatheGeometry(pr.map((p) => new THREE.Vector2(p[0], p[1])), o.seg || 22);
      mb.geo(lg, RIM, 0, T(xo - 0.035, 0, 0, 0, 0, -Math.PI / 2)); lg.dispose();
      const nh = Q.lite ? 0 : (kind === 'truck' ? 10 : 4);
      for (let k = 0; k < nh; k++) { const a = k / nh * Math.PI * 2 + 0.3, rr = rim * (kind === 'truck' ? 0.48 : 0.62); if (kind === 'truck') cyl(mb, CAP, 0, T(xo - 0.005, Math.cos(a) * rr, Math.sin(a) * rr, 0, 0, Math.PI / 2), 0.018, 0.022, 0.03, 6); else disc(mb, DARK, 0, T(xo - 0.008, Math.cos(a) * rr, Math.sin(a) * rr, 0, Math.PI / 2, 0), rim * 0.1, 10); }
      if (kind === 'steel') sph(mb, CAP, 0, T(xo - 0.02, 0, 0, 0, 0, -Math.PI / 2, 1, 0.45, 1), rim * 0.42, 16, 6, 0, Math.PI / 2);
      else cyl(mb, RIM, 0, T(xo, 0, 0, 0, 0, Math.PI / 2), rim * 0.24, rim * 0.28, 0.05, 12);
    } else {
      // литьё: n спиц от ступицы к ободу
      const n = o.spokes || 5;
      for (let k = 0; k < n; k++) {
        const a = k / n * Math.PI * 2;
        const m = new THREE.Matrix4().makeRotationX(a).multiply(T(xo - 0.02, rim * 0.52, 0, 0, 0, 0));
        mb.geo(rboxGeo(0.03, rim * 0.86, o.spokeW || rim * 0.24, 0.008), RIM, 0, m);
        if (o.twin) { const m2 = new THREE.Matrix4().makeRotationX(a + 0.22).multiply(T(xo - 0.02, rim * 0.55, 0, 0, 0, 0)); mb.geo(rboxGeo(0.026, rim * 0.8, rim * 0.12, 0.006), RIM, 0, m2); }
      }
      cyl(mb, RIM, 0, T(xo - 0.02, 0, 0, 0, 0, Math.PI / 2), rim * 0.22, rim * 0.26, 0.05, 14);
      disc(mb, CAP, 0, face.clone().multiply(T(0, 0, 0.032)), rim * 0.13, 12);
      tor(mb, RIM, 0, T(xo - 0.01, 0, 0, 0, Math.PI / 2, 0), rim * 0.9, 0.025, 0, 5, o.seg || 26);
    }
    return mb.build();
  });
}
