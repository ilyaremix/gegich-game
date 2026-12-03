// Этап 7.14: процедурные PBR-текстуры для фасада Пассажа (и других знаковых мест) - рисуются кодом на холсте при загрузке,
// файлов нет. Из карты высоты получаются три карты: цвет (камень с микрошумом и грязью в углублениях), нормаль (рельеф),
// шероховатость (выступы глаже, углубления грубее).
//  - ornamentAtlas(): лепнина 1024x512 - верхняя половина: фриз (гирлянды-«сваги» с розетками, бусы, тяги; повторяется вдоль u),
//    нижняя: картуш (щит с волютами), надоконная лепнина (завиток аканта с листьями), филёнка с розеткой.
//  - ashlarTex(): камень стены 1024x1024 = 4 x 4 м: ряды блоков по 0,5 м, швы с фаской, у каждого блока свой тон, мелкая выщербленность.
import * as THREE from 'three';

function rng(seed) { let s = seed >>> 0; return function () { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }
function hash2(x, y, s) { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 2147483647); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
/** Шум значений с переносом (период p клеток) - бесшовный. */
function vnoise(x, y, p, s) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const a = hash2(((xi % p) + p) % p, ((yi % p) + p) % p, s), b = hash2((((xi + 1) % p) + p) % p, ((yi % p) + p) % p, s);
  const c = hash2(((xi % p) + p) % p, (((yi + 1) % p) + p) % p, s), d = hash2((((xi + 1) % p) + p) % p, (((yi + 1) % p) + p) % p, s);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}
function fbm(x, y, p, s, oct) { let v = 0, a = 0.5, f = 1; for (let i = 0; i < oct; i++) { v += a * vnoise(x * f, y * f, p * f, s + i * 17); a *= 0.5; f *= 2; } return v; }
/** Бесшовная сетка шума 256x256 (fbm, 4 октавы) - считается один раз, дальше только выборка (быстро). */
const NG = {};
function grid(seed) {
  if (NG[seed]) return NG[seed];
  const G = new Float32Array(256 * 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) G[y * 256 + x] = fbm(x / 16, y / 16, 16, seed, 4) / 0.9375;
  return (NG[seed] = G);
}
/** Выборка сетки: x, y - в клетках сетки (256 клеток - период), билинейно, с переносом. */
function ns(G, x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, x0 = xi & 255, y0 = yi & 255, x1 = (x0 + 1) & 255, y1 = (y0 + 1) & 255;
  const a = G[y0 * 256 + x0], b = G[y0 * 256 + x1], c = G[y1 * 256 + x0], d = G[y1 * 256 + x1];
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}

/** Размытие квадратом (раздельно по осям), с переносом по краям, если wrap. */
function boxBlur(src, w, h, r, wrap) {
  const tmp = new Float32Array(w * h), out = new Float32Array(w * h), n = 2 * r + 1;
  for (let y = 0; y < h; y++) {
    let acc = 0; const row = y * w;
    for (let k = -r; k <= r; k++) { const x = wrap ? (k + w) % w : Math.min(w - 1, Math.max(0, k)); acc += src[row + x]; }
    for (let x = 0; x < w; x++) {
      tmp[row + x] = acc / n;
      const xo = x - r, xi = x + r + 1;
      acc -= src[row + (wrap ? (xo + w) % w : Math.max(0, xo))]; acc += src[row + (wrap ? xi % w : Math.min(w - 1, xi))];
    }
  }
  for (let x = 0; x < w; x++) {
    let acc = 0;
    for (let k = -r; k <= r; k++) { const y = wrap ? (k + h) % h : Math.min(h - 1, Math.max(0, k)); acc += tmp[y * w + x]; }
    for (let y = 0; y < h; y++) {
      out[y * w + x] = acc / n;
      const yo = y - r, yi = y + r + 1;
      acc -= tmp[(wrap ? (yo + h) % h : Math.max(0, yo)) * w + x]; acc += tmp[(wrap ? yi % h : Math.min(h - 1, yi)) * w + x];
    }
  }
  return out;
}

/** Из высоты H (0..1) и цвета-альбедо (функция) - три текстуры. */
export function bake(H, w, h, o) {
  const wrap = !!o.wrap, Hs = boxBlur(H, w, h, 1, wrap), Hb = boxBlur(Hs, w, h, Math.round(w / 64), wrap);
  const cN = document.createElement('canvas'), cA = document.createElement('canvas'), cR = document.createElement('canvas');
  [cN, cA, cR].forEach(function (c) { c.width = w; c.height = h; });
  const gN = cN.getContext('2d'), gA = cA.getContext('2d'), gR = cR.getContext('2d');
  const iN = gN.createImageData(w, h), iA = gA.createImageData(w, h), iR = gR.createImageData(w, h), s = o.strength * w / 1024;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, xl = wrap ? (x - 1 + w) % w : Math.max(0, x - 1), xr = wrap ? (x + 1) % w : Math.min(w - 1, x + 1);
    const yu = wrap ? (y - 1 + h) % h : Math.max(0, y - 1), yd = wrap ? (y + 1) % h : Math.min(h - 1, y + 1);
    const dx = (Hs[y * w + xr] - Hs[y * w + xl]) * s, dy = (Hs[yd * w + x] - Hs[yu * w + x]) * s;
    const il = 1 / Math.sqrt(dx * dx + dy * dy + 1), j = i * 4;
    iN.data[j] = (-dx * il * 0.5 + 0.5) * 255; iN.data[j + 1] = (dy * il * 0.5 + 0.5) * 255; iN.data[j + 2] = (il * 0.5 + 0.5) * 255; iN.data[j + 3] = 255;
    const ao = Math.max(0.5, Math.min(1, 1 - Math.max(0, Hb[i] - Hs[i]) * o.ao)), c = o.albedo(x, y, Hs[i], ao);
    iA.data[j] = c[0] * 255; iA.data[j + 1] = c[1] * 255; iA.data[j + 2] = c[2] * 255; iA.data[j + 3] = 255;
    const r = o.rough(x, y, Hs[i], ao) * 255; iR.data[j] = r; iR.data[j + 1] = r; iR.data[j + 2] = r; iR.data[j + 3] = 255;
  }
  gN.putImageData(iN, 0, 0); gA.putImageData(iA, 0, 0); gR.putImageData(iR, 0, 0);
  const T = function (c, srgb) { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = THREE.Texture.DEFAULT_ANISOTROPY; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  return { map: T(cA, true), normalMap: T(cN, false), roughnessMap: T(cR, false) };
}

/* ---------- рисование высоты: светлее = выше; всё складывается «по максимуму» ---------- */
function hv(v) { v = Math.max(0, Math.min(255, Math.round(v * 255))); return 'rgb(' + v + ',' + v + ',' + v + ')'; }
/** Выпуклая капля (лист, бусина): эллипс с куполом высоты hg. */
function blob(g, x, y, rx, ry, ang, hg) {
  g.save(); g.translate(x, y); g.rotate(ang); g.scale(rx, ry);
  const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1);
  for (let k = 0; k <= 6; k++) { const t = k / 6; gr.addColorStop(t, hv(hg * Math.sqrt(Math.max(0, 1 - t * t)))); }
  g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 1, 0, Math.PI * 2); g.fill(); g.restore();
}
/** Круглый валик вдоль пути (тяга, завиток): несколько проходов от широкого низкого к узкому высокому. */
function tube(g, path, w, hg, base) {
  const N = 7; g.lineCap = 'round'; g.lineJoin = 'round';
  for (let i = 0; i < N; i++) { const rel = 1 - i / N; g.lineWidth = Math.max(1, w * rel); g.strokeStyle = hv((base || 0) + hg * Math.sqrt(Math.max(0, 1 - rel * rel))); g.beginPath(); path(g); g.stroke(); }
}
/** Плоская площадка (поле щита, филёнка) с мягким краем. */
function plate(g, path, hg, soft) {
  for (let i = 0; i < 5; i++) { g.save(); g.fillStyle = hv(hg * (0.55 + 0.45 * i / 4)); g.beginPath(); path(g, soft * (1 - i / 4)); g.fill(); g.restore(); }
}
/** Лист аканта: несколько лопастей вдоль направления ang, длина len. */
function leaf(g, x, y, len, ang, hg) {
  const ca = Math.cos(ang), sa = Math.sin(ang);
  for (let k = 0; k < 4; k++) { const t = k / 3, px = x + ca * len * t * 0.8, py = y + sa * len * t * 0.8, r = len * (0.32 - 0.16 * t);
    blob(g, px, py, r * 1.4, r * 0.75, ang, hg * (0.75 + 0.25 * (1 - t)));
    blob(g, px - sa * r * 0.6, py + ca * r * 0.6, r * 0.8, r * 0.45, ang + 0.6, hg * 0.7); blob(g, px + sa * r * 0.6, py - ca * r * 0.6, r * 0.8, r * 0.45, ang - 0.6, hg * 0.7); }
}
function rosette(g, x, y, r, hg) {
  for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; blob(g, x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.5, r * 0.5, r * 0.26, a, hg * 0.8); }
  blob(g, x, y, r * 0.3, r * 0.3, 0, hg);
}
function spiral(cx, cy, r0, turns, dir, a0) { return function (g) { for (let k = 0; k <= 60; k++) { const t = k / 60, a = a0 + dir * t * turns * Math.PI * 2, r = r0 * (1 - 0.82 * t); const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r; if (k) g.lineTo(x, y); else g.moveTo(x, y); } }; }

/** Атлас лепнины 1024x512 (H - высота). Регионы (в пикселях холста, y вниз): фриз 0..1024 x 0..256 (период 256),
 *  картуш 0..256 x 256..512, акант 256..768 x 256..512, филёнка 768..1024 x 256..512. */
export const ORN = { frieze: [0, 0, 1024, 256], cart: [0, 256, 256, 512], acanth: [256, 256, 768, 512], panel: [768, 256, 1024, 512] };
export function ornamentAtlas(size) {
  const W = size || 1024, Hh = W / 2, k = W / 1024;
  const c = document.createElement('canvas'); c.width = W; c.height = Hh; const g = c.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, W, Hh); g.globalCompositeOperation = 'lighten'; g.scale(k, k);
  // фриз: тяги сверху и снизу, бусы, гирлянды-свагы между розетками, ленты
  for (const yy of [10, 246]) tube(g, function (q) { q.moveTo(-20, yy); q.lineTo(1044, yy); }, 18, 0.55, 0.1);
  for (let x = 4; x < 1024; x += 14) blob(g, x, 30, 5.5, 4.5, 0, 0.42);
  for (let x = 11; x < 1024; x += 14) blob(g, x, 30, 2.5, 2.2, 0, 0.3);
  for (let p = 0; p <= 4; p++) {
    const x0 = p * 256;
    rosette(g, x0, 78, 26, 0.85);
    for (let s = -1; s <= 1; s += 2) tube(g, function (q) { q.moveTo(x0 + s * 6, 100); q.bezierCurveTo(x0 + s * 18, 140, x0 - s * 10, 170, x0 + s * 4, 210); }, 9, 0.5); // ленты
    if (p < 4) for (let t = 0; t <= 1.0001; t += 1 / 22) { // свага из листьев по провисшей кривой
      const x = x0 + 30 + t * 196, y = 86 + Math.sin(t * Math.PI) * 92, dydx = Math.cos(t * Math.PI) * Math.PI * 92 / 196, a = Math.atan(dydx), r = 9 + 9 * Math.sin(t * Math.PI);
      blob(g, x, y, r * 1.35, r * 0.8, a + 0.5, 0.72); blob(g, x, y + r * 0.35, r, r * 0.6, a - 0.5, 0.65);
      if (Math.abs(t - 0.5) < 0.05) blob(g, x, y + 6, 12, 14, 0, 0.8); // плод в середине
    }
  }
  // картуш: овальное поле, рамка-валик, волюты по бокам, листья сверху и снизу
  g.save(); g.translate(128, 384);
  plate(g, function (q, sf) { q.ellipse(0, 0, 58 + sf * 6, 72 + sf * 6, 0, 0, Math.PI * 2); }, 0.55, 1);
  tube(g, function (q) { q.ellipse(0, 0, 66, 80, 0, 0, Math.PI * 2); }, 14, 0.75, 0.3);
  tube(g, spiral(-86, -30, 30, 1.2, 1, 0), 12, 0.8); tube(g, spiral(86, -30, 30, 1.2, -1, Math.PI), 12, 0.8);
  tube(g, spiral(-74, 52, 22, 1.1, -1, 0), 10, 0.75); tube(g, spiral(74, 52, 22, 1.1, 1, Math.PI), 10, 0.75);
  leaf(g, 0, -88, 40, -Math.PI / 2, 0.85); leaf(g, -18, -84, 32, -Math.PI * 0.75, 0.75); leaf(g, 18, -84, 32, -Math.PI * 0.25, 0.75);
  leaf(g, 0, 86, 34, Math.PI / 2, 0.8); rosette(g, 0, 0, 22, 0.75);
  g.restore();
  // акант: два завитка навстречу, листья по стеблю, розетка в центре
  g.save(); g.translate(512, 384);
  for (const s of [-1, 1]) {
    tube(g, function (q) { q.moveTo(0, 40); q.bezierCurveTo(s * 80, 70, s * 150, 30, s * 190, -10); }, 14, 0.7);
    tube(g, spiral(s * 196, -30, 34, 1.3, s, s > 0 ? Math.PI / 2 : Math.PI / 2), 12, 0.8);
    for (let t = 0.15; t < 0.95; t += 0.13) { const x = s * (t * 190), y = 40 + 30 * Math.sin(t * Math.PI) - t * 60; leaf(g, x, y, 34 - t * 14, s > 0 ? -0.9 - t : Math.PI + 0.9 + t, 0.7); leaf(g, x, y + 4, 26 - t * 10, s > 0 ? 0.7 : Math.PI - 0.7, 0.6); }
  }
  rosette(g, 0, 36, 26, 0.85); leaf(g, 0, 10, 36, -Math.PI / 2, 0.8);
  g.restore();
  // филёнка: двойная рамка-тяга, поле, розетка и листья к углам
  g.save(); g.translate(896, 384);
  tube(g, function (q) { q.rect(-112, -112, 224, 224); }, 14, 0.7, 0.2); tube(g, function (q) { q.rect(-92, -92, 184, 184); }, 8, 0.5, 0.15);
  plate(g, function (q) { q.rect(-84, -84, 168, 168); }, 0.18, 0);
  rosette(g, 0, 0, 40, 0.9); for (let k2 = 0; k2 < 4; k2++) { const a = Math.PI / 4 + k2 * Math.PI / 2; leaf(g, Math.cos(a) * 34, Math.sin(a) * 34, 40, a, 0.6); }
  g.restore();
  const D = g.getImageData(0, 0, W, Hh).data, H = new Float32Array(W * Hh);
  for (let i = 0; i < H.length; i++) H[i] = D[i * 4] / 255;
  const G5 = grid(5), N = function (x, y) { return ns(G5, x / 2, y / 2); };
  return bake(H, W, Hh, { strength: 11, ao: 4.5, wrap: false,
    albedo: function (x, y, h, ao) { const n = 0.92 + 0.12 * N(x, y); const v = n * ao * (0.9 + 0.12 * h); return [0.94 * v, 0.92 * v, 0.85 * v]; },
    rough: function (x, y, h, ao) { return Math.min(1, 0.78 + 0.1 * N(x * 3, y * 3) - 0.12 * h + (1 - ao) * 0.3); } });
}

/** Камень стены (4 x 4 м на 1024 пикселя): ряды блоков 0,5 м, разбежка швов, фаска, тон блока, выщербленность. */
export function ashlarTex(size) {
  const W = size || 1024, k = W / 1024, H = new Float32Array(W * W), T = new Float32Array(W * W), R = rng(4848);
  const rowH = 128 * k, rows = Math.round(W / rowH), joint = 3.5 * k, ch = 7 * k;
  for (let r = 0; r < rows; r++) {
    const xs = []; let x = R() * 200 * k; const x0 = x; xs.push(x);
    while (x < x0 + W - 360 * k) { x += (230 + R() * 170) * k; xs.push(x); }
    xs.push(x0 + W); // последний блок замыкает ряд с переносом
    for (let b = 0; b < xs.length - 1; b++) {
      const bx0 = xs[b], bx1 = xs[b + 1], tone = 0.9 + R() * 0.16, tilt = (R() - 0.5) * 0.06;
      for (let yy = Math.floor(r * rowH); yy < Math.floor((r + 1) * rowH); yy++) {
        for (let xx = Math.floor(bx0); xx < Math.ceil(bx1); xx++) {
          const px = ((xx % W) + W) % W, i = yy * W + px, dx = Math.min(xx - bx0, bx1 - xx), dy = Math.min(yy - r * rowH, (r + 1) * rowH - yy), d = Math.min(dx, dy);
          const f = d < joint ? 0 : Math.min(1, (d - joint) / ch);
          H[i] = 0.25 + 0.55 * f + tilt * ((xx - bx0) / (bx1 - bx0) - 0.5); T[i] = d < joint ? -1 : tone;
        }
      }
    }
  }
  const G1 = grid(11), G2 = grid(13), q = 256 / W; // сетка 256 клеток на всю текстуру: x * q - период ровно 1 текстура
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (T[i] > 0) H[i] -= 0.09 * Math.pow(ns(G1, x * q * 8, y * q * 8), 2) + 0.05 * ns(G2, x * q, y * q); }
  return bake(H, W, W, { strength: 5, ao: 1.4, wrap: true,
    albedo: function (x, y, h, ao) { const i = y * W + x, t = T[i] < 0 ? 0.8 : T[i], st = 0.92 + 0.12 * ns(G2, x * q * 2, y * q), n = 0.92 + 0.12 * ns(G1, x * q * 32, y * q * 32); const v = t * st * n * ao; return [0.96 * v, 0.93 * v, 0.85 * v]; },
    rough: function (x, y, h, ao) { return Math.min(1, 0.72 + 0.16 * ns(G1, x * q * 16 + 31, y * q * 16) + (1 - ao) * 0.4); } });
}

/** 7.16: ливнёвка (решётка 0,45 x 0,85 м) и люк (круг 0,72 м): чугун с рельефом, щели тёмные, края блестят от шин. */
export function streetIronTex(size) {
  const W = size || 256, mk = function (draw) { const c = document.createElement('canvas'); c.width = W; c.height = W; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, W, W); g.scale(W / 256, W / 256); draw(g); const D = g.getImageData(0, 0, W, W).data, H = new Float32Array(W * W); for (let i = 0; i < H.length; i++) H[i] = D[i * 4] / 255; return H; };
  const G1 = grid(41);
  const Hg = mk(function (g) { g.fillStyle = hv(0.75); g.fillRect(6, 6, 244, 244); g.fillStyle = hv(0.0); for (let x = 22; x < 236; x += 20) g.fillRect(x, 18, 10, 220); g.fillStyle = hv(0.85); g.fillRect(6, 120, 244, 14); });
  const Hm = mk(function (g) { g.fillStyle = hv(0.6); g.beginPath(); g.arc(128, 128, 124, 0, 7); g.fill(); g.strokeStyle = hv(0.9); g.lineWidth = 8; for (const r of [116, 84, 52]) { g.beginPath(); g.arc(128, 128, r, 0, 7); g.stroke(); }
    for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; g.beginPath(); g.moveTo(128 + Math.cos(a) * 52, 128 + Math.sin(a) * 52); g.lineTo(128 + Math.cos(a) * 116, 128 + Math.sin(a) * 116); g.stroke(); }
    g.fillStyle = hv(0.95); g.beginPath(); g.arc(128, 128, 22, 0, 7); g.fill(); });
  const al = function (H) { return function (x, y, h, ao) { const n = 0.85 + 0.25 * ns(G1, x / W * 64, y / W * 64), v = (0.1 + 0.3 * h) * n * ao; return [v * 1.05, v, v * 0.95]; }; };
  const ro = function (H) { return function (x, y, h, ao) { return Math.max(0.2, 0.8 - h * 0.45 - 0.15 * ns(G1, x / W * 32 + 9, y / W * 32)); }; };
  return { grate: bake(Hg, W, W, { strength: 6, ao: 3, wrap: false, albedo: al(Hg), rough: ro(Hg) }), hole: bake(Hm, W, W, { strength: 5, ao: 2, wrap: false, albedo: al(Hm), rough: ro(Hm) }) };
}
