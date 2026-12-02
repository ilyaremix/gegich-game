// Этап 3: 11 узнаваемых машин без логотипов. Каждая - кузов по сечениям (hull) + детали: фары и фонари
// (светятся, отдельный меш), бамперы, решётки, зеркала, ручки, салон с водителем, колёса, номера и надписи
// ливреи (атлас-канвас), мигалки полиции. Размеры - настоящие (длина, база, колея, колёса).
import * as THREE from 'three';
import { MB, mt, hull, box, cyl, sph, tor, disc, plate, prism, wheelGeo, T, PART, Q } from './geo.js';
import { THEMES, itemId } from '../play/season.js';

const PI = Math.PI;
const WHITE = mt('#ffffff', 0.45, 0);

/* ---------- атлас надписей: номера, «ПОЛИЦИЯ», «ДПС», шашечки, маршрутка, тент ---------- */
const AW = 1024, AH = 1024; // этап 5.3: пиксели 512-768 - наклейки гаража; этап 7.6: 768-1024 - значки сезонов (8 x 2 по 128)
let ATLAS = null;
export const DEC = {};
function rect(x, y, w, h) { return [x / AW, 1 - (y + h) / AH, (x + w) / AW, 1 - y / AH]; }
export const PLATES = [['Г', '220', 'ЕГ', '78'], ['А', '0217', '', '78', 1], ['В', '777', 'ОР', '98'], ['К', '404', 'НЕ', '178'], ['М', '161', 'АС', '47'], ['О', '555', 'ОО', '78'], ['Т', '321', 'ВХ', '198'], ['Е', '001', 'КХ', '78']];
export function decalAtlas() {
  if (ATLAS) return ATLAS;
  const c = document.createElement('canvas'); c.width = AW; c.height = AH;
  const x = c.getContext('2d');
  const F = function (w, px) { return w + ' ' + px + 'px Inter, "PT Mono", Arial, sans-serif'; };
  function rr(x0, y0, w, h, r) { x.beginPath(); x.moveTo(x0 + r, y0); x.arcTo(x0 + w, y0, x0 + w, y0 + h, r); x.arcTo(x0 + w, y0 + h, x0, y0 + h, r); x.arcTo(x0, y0 + h, x0, y0, r); x.arcTo(x0, y0, x0 + w, y0, r); x.closePath(); }
  PLATES.forEach(function (p, i) {
    const px = (i % 4) * 256, py = Math.floor(i / 4) * 56, blue = p[4] === 1, ink = blue ? '#ffffff' : '#141414';
    x.save(); x.translate(px + 3, py + 3);
    rr(0, 0, 250, 50, 6); x.fillStyle = blue ? '#1f47b0' : '#f3f3ee'; x.fill(); x.lineWidth = 3; x.strokeStyle = blue ? '#e8ecf5' : '#141414'; x.stroke();
    x.beginPath(); x.moveTo(190, 3); x.lineTo(190, 47); x.stroke();
    x.fillStyle = ink; x.textBaseline = 'alphabetic'; x.textAlign = 'left';
    let cx = 12;
    if (p[0]) { x.font = F(700, 30); x.fillText(p[0], cx, 41); cx += x.measureText(p[0]).width + 3; }
    x.font = F(700, 40); x.fillText(p[1], cx, 43); cx += x.measureText(p[1]).width + 3;
    if (p[2]) { x.font = F(700, 30); x.fillText(p[2], cx, 41); }
    x.textAlign = 'center'; x.font = F(700, p[3].length > 2 ? 24 : 28); x.fillText(p[3], 220, 30);
    x.font = F(700, 10); x.fillText('RUS', 214, 45);
    ['#ffffff', '#2457c5', '#d52b1e'].forEach(function (col, k) { x.fillStyle = col; x.fillRect(229, 37 + k * 3, 12, 3); });
    x.restore();
    DEC['plate' + i] = rect(px + 3, py + 3, 250, 50);
  });
  function text(name, s, x0, y0, w, h, col, size, wt, bg) {
    if (bg) { x.fillStyle = bg; x.fillRect(x0, y0, w, h); }
    x.fillStyle = col; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = F(wt || 800, size);
    x.fillText(s, x0 + w / 2, y0 + h / 2 + 2, w - 8);
    DEC[name] = rect(x0, y0, w, h);
  }
  text('polW', 'ПОЛИЦИЯ', 0, 112, 512, 96, '#ffffff', 76);
  text('dpsW', 'ДПС', 512, 112, 256, 96, '#ffffff', 80);
  text('dpsB', 'ДПС', 768, 112, 256, 96, '#1d4fc4', 80);
  for (let r = 0; r < 2; r++) for (let k = 0; k < 16; k++) { x.fillStyle = (r + k) % 2 ? '#141414' : '#f5f5f0'; x.fillRect(k * 32, 208 + r * 32, 32, 32); }
  DEC.checker = rect(0, 208, 512, 64);
  x.fillStyle = '#ffd23f'; x.fillRect(512, 208, 256, 64);
  for (let r = 0; r < 2; r++) for (let k = 0; k < 2; k++) { x.fillStyle = (r + k) % 2 ? '#141414' : '#ffd23f'; x.fillRect(512 + 6 + k * 18, 212 + r * 28, 18, 28); x.fillRect(512 + 214 + k * 18, 212 + r * 28, 18, 28); }
  text('taxi', 'ТАКСИ', 552, 208, 176, 64, '#141414', 40);
  DEC.taxi = rect(512, 208, 256, 64);
  text('polB', 'ПОЛИЦИЯ', 768, 208, 256, 64, '#1d4fc4', 46);
  x.fillStyle = '#0b0b0c'; x.fillRect(0, 272, 512, 96);
  x.fillStyle = '#ff9a1f'; x.textAlign = 'left'; x.textBaseline = 'middle'; x.font = F(800, 54); x.fillText('К-213', 16, 322);
  x.font = F(700, 30); x.fillText('НЕВСКИЙ ПР. - ГОРЬКОВСКАЯ', 190, 322, 310);
  DEC.route = rect(0, 272, 512, 96);
  x.fillStyle = '#ffffff'; x.textAlign = 'center'; x.font = F(800, 44); x.fillText('ГРУЗОПЕРЕВОЗКИ', 768, 300, 490);
  x.font = F(700, 32); x.fillText('ПЕРЕЕЗДЫ · 8 (812) 220-04-04', 768, 345, 490);
  DEC.tent = rect(512, 272, 512, 96);
  text('omonW', 'ОМОН', 0, 368, 384, 96, '#ffffff', 82); // этап 5.2: «буханка» ОМОН
  text('polY', 'ПОЛИЦИЯ', 384, 368, 384, 72, '#ffd23f', 54);
  stickersDraw(x, F, rr);
  badgesDraw(x, F, rr);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  ATLAS = t; return t;
}

/* ---------- этап 5.3: наклейки гаража (рисуются кодом, без логотипов) ---------- */
function stickersDraw(x, F, rr) {
  const Y = 512;
  // «ПАКЕТНЫЙ РЕЖИМ» - штамп красной рамкой, как в протоколе
  x.save(); x.translate(4, Y + 6);
  x.strokeStyle = '#d61f26'; x.lineWidth = 7; rr(0, 0, 500, 84, 8); x.stroke(); x.lineWidth = 3; rr(10, 10, 480, 64, 5); x.stroke();
  x.fillStyle = '#d61f26'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = F(900, 46); x.fillText('ПАКЕТНЫЙ РЕЖИМ', 250, 45, 460);
  x.restore(); DEC.st_paket = rect(4, Y + 6, 500, 84);
  // «ПИТЕР»: белые буквы на тёмно-синей плашке с флажком
  x.save(); x.translate(516, Y + 6); rr(0, 0, 240, 84, 14); x.fillStyle = '#14254a'; x.fill(); x.lineWidth = 4; x.strokeStyle = '#ffffff'; x.stroke();
  x.fillStyle = '#ffffff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = F(900, 48); x.fillText('ПИТЕР', 120, 46, 210);
  x.restore(); DEC.st_spb = rect(516, Y + 6, 240, 84);
  // «ПРОДАЮ» - бумажка на стекле
  x.save(); x.translate(768, Y + 4); x.fillStyle = '#f4f1e6'; x.fillRect(0, 0, 250, 124); x.strokeStyle = '#141414'; x.lineWidth = 3; x.strokeRect(2, 2, 246, 120);
  x.fillStyle = '#141414'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = F(900, 48); x.fillText('ПРОДАЮ', 125, 44, 230);
  x.font = F(700, 26); x.fillText('8-800-ПАКЕТ', 125, 96, 230); x.restore(); DEC.st_sale = rect(768, Y + 4, 250, 124);
  // гоночный номер «04» в круге (Жига-2104)
  x.save(); x.translate(4, Y + 128); x.fillStyle = '#ffffff'; x.beginPath(); x.arc(60, 60, 58, 0, 7); x.fill(); x.lineWidth = 6; x.strokeStyle = '#141414'; x.stroke();
  x.fillStyle = '#141414'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = F(900, 64); x.fillText('04', 60, 64, 100); x.restore(); DEC.st_num = rect(4, Y + 128, 120, 120);
  // «ГЕГИЧ ЗА РУЛЁМ» - жёлтый ромб, как «ребёнок в машине»
  x.save(); x.translate(132 + 62, Y + 128 + 62); x.rotate(Math.PI / 4); x.fillStyle = '#ffd23f'; x.fillRect(-42, -42, 84, 84); x.lineWidth = 5; x.strokeStyle = '#141414'; x.strokeRect(-38, -38, 76, 76); x.restore();
  x.save(); x.fillStyle = '#141414'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = F(900, 19); x.fillText('ГЕГИЧ', 194, Y + 180, 70); x.font = F(800, 13); x.fillText('ЗА РУЛЁМ', 194, Y + 202, 64); x.restore();
  DEC.st_gegich = rect(132, Y + 128, 124, 124);
  // пламя: языки от правого края (перед машины) назад
  x.save(); x.translate(264, Y + 132);
  const W = 500, H = 116, g = x.createLinearGradient(W, 0, 0, 0);
  g.addColorStop(0, '#fff1a8'); g.addColorStop(0.25, '#ffc21f'); g.addColorStop(0.6, '#ff6a12'); g.addColorStop(1, '#c41a10');
  x.fillStyle = g; x.beginPath(); x.moveTo(W, H * 0.2);
  const tongues = [[0.05, 0.12], [0.18, 0.36], [0.0, 0.55], [0.22, 0.72], [0.1, 0.9]];
  tongues.forEach(function (t, k) { const y0 = H * (0.12 + k * 0.17), y1 = H * (0.2 + k * 0.17), tx = W * t[0], ty = H * t[1]; x.bezierCurveTo(W * 0.55, y0 - 8, tx + 70, ty - 18, tx, ty); x.bezierCurveTo(tx + 110, ty + 4, W * 0.62, y1, W * 0.8, y1 + 6); });
  x.lineTo(W, H * 0.92); x.closePath(); x.fill(); x.lineWidth = 3; x.strokeStyle = '#7a0d08'; x.stroke(); x.restore();
  DEC.st_flame = rect(264, Y + 132, 500, 116);
}
/* ---------- этап 7.6: значки сезонов - круг, ромб, щит или скруглённый квадрат, две строки, кольцо ---------- */
export function badgeDraw(x, F, rr, sh, x0, y0, S) {
  const c = S / 2, R = S / 2 - 4;
  x.save(); x.translate(x0, y0);
  const path = function (r) {
    x.beginPath();
    if (sh.f === 'c') x.arc(c, c, r, 0, Math.PI * 2);
    else if (sh.f === 'd') { x.moveTo(c, c - r); x.lineTo(c + r, c); x.lineTo(c, c + r); x.lineTo(c - r, c); x.closePath(); }
    else if (sh.f === 's') { x.moveTo(c - r * 0.86, c - r * 0.8); x.lineTo(c + r * 0.86, c - r * 0.8); x.lineTo(c + r * 0.86, c + r * 0.05); x.quadraticCurveTo(c + r * 0.8, c + r * 0.7, c, c + r); x.quadraticCurveTo(c - r * 0.8, c + r * 0.7, c - r * 0.86, c + r * 0.05); x.closePath(); }
    else { const a = r * 0.86; rr(c - a, c - a, a * 2, a * 2, r * 0.28); }
  };
  path(R); x.fillStyle = sh.rg; x.fill();
  path(R - 7); x.fillStyle = sh.bg; x.fill();
  path(R - 12); x.lineWidth = 2; x.strokeStyle = sh.rg; x.setLineDash([5, 4]); x.stroke(); x.setLineDash([]);
  const wMax = sh.f === 'd' ? S * 0.6 : S * 0.76, dy = sh.f === 's' ? -6 : 0;
  x.fillStyle = sh.fg; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = F(900, sh.t1.length > 6 ? 21 : 27); x.fillText(sh.t1, c, c - 9 + dy, wMax);
  x.font = F(800, sh.t2.length > 9 ? 11 : 14); x.fillText(sh.t2, c, c + 15 + dy, wMax * (sh.f === 'd' ? 0.8 : 1));
  x.restore();
}
function badgesDraw(x, F, rr) {
  const S = 128;
  THEMES.forEach(function (th, t) {
    const x0 = (t % 8) * S, y0 = 768 + Math.floor(t / 8) * S;
    badgeDraw(x, F, rr, th.sh, x0, y0, S);
    DEC['st_' + itemId(t, 's')] = rect(x0 + 2, y0 + 2, S - 4, S - 4);
  });
}
/* наклейка: прямоугольник w x h в плоскости XY, смотрит в +Z (после матрицы) */
function dq(mb, mtx, w, h, r, part) {
  mb.push(mtx);
  const a = mb.vtx(-w / 2, -h / 2, 0, 0, 0, 1, WHITE, part, -1, r[0], r[1]), b = mb.vtx(w / 2, -h / 2, 0, 0, 0, 1, WHITE, part, -1, r[2], r[1]);
  const c = mb.vtx(w / 2, h / 2, 0, 0, 0, 1, WHITE, part, -1, r[2], r[3]), d = mb.vtx(-w / 2, h / 2, 0, 0, 0, 1, WHITE, part, -1, r[0], r[3]);
  mb.quad(a, b, c, d); mb.pop();
}

/* ---------- сборка ---------- */
class Ctx {
  constructor(type, R, o) {
    this.type = type; this.R = R; this.o = o; this.L = R.L; this.W = R.W; this.z0 = -R.L / 2;
    this.mb = new MB(); this.gb = o.glass ? new MB() : null; this.em = new MB(); this.dec = new MB(); this.red = null; this.blue = null;
    this.wheels = []; this.hl = []; this.tl = []; this.ex = []; this.bar = null; this.sign = null;
    const paint = o.paint === undefined ? R.paint : o.paint;
    this.batch = paint === null;
    const m = this.m = {
      paint: mt(paint || '#ffffff', R.pr === undefined ? 0.3 : R.pr, R.pm === undefined ? 0.4 : R.pm, 1),
      black: mt('#121316', 0.72, 0), gloss: mt('#08090b', 0.22, 0.35, 0.5), chrome: mt('#e2e6ea', 0.1, 1), alu: mt('#aab0b7', 0.3, 0.9),
      rubber: mt('#121214', 0.9, 0), under: mt('#0a0a0b', 0.95, 0), gap: mt('#040405', 0.9, 0), dark: mt('#06070a', 0.6, 0),
      glassVC: mt(R.tint || '#0e161f', 0.05, 0.55), inner: mt('#161619', 0.92, 0), seat: mt('#25262b', 0.85, 0), skin: mt('#eec3a0', 0.6, 0),
      plast: mt('#1b1c1f', 0.6, 0), grille: mt('#0b0c0e', 0.5, 0.25), lens: mt('#30343a', 0.12, 0.7), red: mt('#b0181a', 0.35, 0), amber: mt('#c26a10', 0.35, 0),
    };
    m.pillar = R.pillar === 'paint' ? m.paint : (R.pillar === 'chrome' ? m.chrome : m.gloss);
    this.e = { hl: mt('#fff3d8'), drl: mt('#eaf2ff'), tl: mt('#ff1c14', 0.3, 0, 1), pos: mt('#6a0806'), turn: mt('#ff8a1a'), rev: mt('#4a4e56'), sign: mt('#ffd23f'), fog: mt('#fff6e0') };
  }
  z(s) { return this.z0 + s; }
  /** точка поверхности кузова для (x, y) с переднего (или заднего) торца: s и разворот по плану */
  surf(x, y, rear) {
    const H = this.H, L = H.L, ax = Math.abs(x);
    let s = rear ? L : 0;
    for (let k = 0; k <= 220; k++) { const t = rear ? L - k * 0.006 : k * 0.006; const I = H.at(t); if (I.hw >= ax && I.yt >= y && I.yb <= y) { s = t; break; } }
    const a = H.at(Math.max(0, s - 0.03)), b = H.at(Math.min(L, s + 0.03)), d = (b.hw - a.hw) / 0.06 * (rear ? -1 : 1);
    return { s: s + (H.z0 - this.z0), yaw: Math.atan(Math.max(0, d)) };
  }
  /** фара/фонарь: прямоугольный (w x h) или круглый (r), смотрит вперёд (dir -1) или назад (+1) */
  lamp(kind, x, y, s, w, h, o) {
    o = o || {};
    const dir = o.dir || (kind === 'hl' || kind === 'drl' || kind === 'fog' ? -1 : 1), d = o.d || 0.04, rx = o.rx || 0;
    let ry = o.ry || 0;
    if (s === 'F' || s === 'R') { const rr = s === 'R', q = this.surf(x, y, rr); s = q.s + (rr ? -d * 0.3 : d * 0.3); if (o.ry === undefined) ry = (rr ? 1 : -1) * Math.sign(x) * q.yaw * 0.85; }
    const z = this.z(s);
    const part = o.part !== undefined ? o.part : (kind === 'hl' ? (x < 0 ? PART.hlL : PART.hlR) : (kind === 'tl' || kind === 'pos' ? (x < 0 ? PART.tlL : PART.tlR) : 0));
    if (o.bezel !== false) {
      const bz = o.bezel || this.m.chrome;
      if (o.round) cyl(this.mb, bz, part === PART.hlL || part === PART.hlR ? 0 : part, T(x, y, z + dir * d * 0.2, PI / 2, 0, 0).multiply(T(0, 0, 0, 0, ry, 0)), o.round + 0.022, o.round + 0.022, d, 18);
      else box(this.mb, bz, 0, x, y, z + dir * d * 0.2, w + 0.035, h + 0.035, d, 0.012, rx, ry, 0);
    }
    const lm = this.e[kind];
    if (o.round) cyl(this.em, lm, part, T(x, y, z + dir * d * 0.55, PI / 2, 0, 0), o.round, o.round * 0.96, d * 0.5, 18);
    else box(this.em, lm, part, x, y, z + dir * d * 0.55, w, h, d * 0.5, Math.min(0.02, h * 0.3), rx, ry, 0);
    if (o.glow !== false) { if (kind === 'hl') this.hl.push([x, y, z - 0.12]); else if (kind === 'tl') this.tl.push([x, y, z + 0.12]); }
  }
  mirror(s, y, xo, m, h) {
    for (let sd = -1; sd <= 1; sd += 2) {
      const pm = sd < 0 ? PART.mirror : PART.mirrorR;
      box(this.mb, this.m.black, pm, sd * (xo - 0.04), y - 0.02, this.z(s), 0.1, 0.04, 0.06, 0.012);
      box(this.mb, m || this.m.black, pm, sd * (xo + 0.03), y + 0.03, this.z(s) + 0.01, 0.12, (h || 0.1) * 0.8, 0.06, 0.02, 0, sd * 0.12, 0);
      if (!Q.lite) box(this.mb, this.m.lens, pm, sd * (xo + 0.03), y + 0.03, this.z(s) + 0.042, 0.1, (h || 0.1) * 0.8 - 0.02, 0.006, 0.003, 0, sd * 0.12, 0);
    }
  }
  handles(list, y, m) { const dr = this.H.spec.doors || [0, 0]; list.forEach((s) => { const I = this.H.at(s); for (let sd = -1; sd <= 1; sd += 2) box(this.mb, m || this.m.chrome, s < dr[1] && s > dr[0] ? (sd < 0 ? PART.doorL : PART.doorR) : 0, sd * (I.hw + 0.012), y, this.z(s), 0.025, 0.03, 0.13, 0.01); }); }
  wipers(s, y, w) { if (Q.lite) return; for (let sd = -1; sd <= 1; sd += 2) box(this.mb, this.m.black, 0, sd * w * 0.25 - 0.08, y, this.z(s), w * 0.42, 0.012, 0.02, 0.004, 0, 0, sd * 0.06); }
  plate(x, y, z, ry, slot, part, k) { dq(this.dec, T(x, y, z, 0, ry, 0), 0.52 * (k || 1), 0.112 * (k || 1), DEC['plate' + slot], part || 0); }
  decal(name, mtx, w, h, part) { dq(this.dec, mtx, w, h, DEC[name], part || 0); }
  sideDecal(name, s, y, w, h, part) {
    const I = this.H.at(s);
    const bul = this.H.spec.bulge === undefined ? 0.02 : this.H.spec.bulge;
    for (let sd = -1; sd <= 1; sd += 2) this.decal(name, T(sd * (I.hw + bul * 0.9 + 0.006), y, this.z(s), 0, sd * PI / 2, 0), w, h, part === 'door' ? (sd < 0 ? PART.doorL : PART.doorR) : (part || 0));
  }

  /* ---------- этап 5.3: груз на крыше и наклейки ---------- */
  /** груз на багажнике: kind (bag, boxes, checked, mattress, tree), низ груза на высоте y0, центр (x, z) */
  cargo(kind, x, y0, z) {
    const mb = this.mb, P = PART.packet;
    if (kind === 'bag') box(mb, mt('#f2bd2e', 0.55, 0), P, x, y0 + 0.22, z, 0.74, 0.44, 0.5, 0.12, 0, 0.2, 0);
    else if (kind === 'boxes') {
      const kr = mt('#a8784a', 0.85, 0), tape = mt('#d9c49a', 0.6, 0);
      [[-0.22, 0, 0.5, 0.34, 0.6, 0.15], [0.26, 0.05, 0.42, 0.3, 0.5, -0.2], [-0.05, 0.34, 0.4, 0.26, 0.44, 0.35]].forEach(function (b) {
        box(mb, kr, P, x + b[0], y0 + b[1] + b[3] / 2, z, b[2], b[3], b[4], 0.01, 0, b[5], 0);
        box(mb, tape, P, x + b[0], y0 + b[1] + b[3] + 0.002, z, b[2] * 0.2, 0.006, b[4] * 1.01, 0, 0, b[5], 0);
      });
    } else if (kind === 'checked') {
      const w = 0.9, h = 0.5, d = 0.62, base = mt('#e9e4da', 0.8, 0), red = mt('#c2262e', 0.8, 0), blu = mt('#24479c', 0.8, 0);
      box(mb, base, P, x, y0 + h / 2, z, w, h, d, 0.08);
      for (let k = -1; k <= 1; k += 2) {
        box(mb, red, P, x + k * w * 0.22, y0 + h / 2, z, 0.09, h + 0.012, d + 0.012, 0.04); box(mb, blu, P, x + k * w * 0.36, y0 + h / 2, z, 0.05, h + 0.01, d + 0.01, 0.02);
        box(mb, red, P, x, y0 + h / 2, z + k * d * 0.2, w + 0.012, h + 0.014, 0.08, 0.04); box(mb, blu, P, x, y0 + h * 0.5, z + k * d * 0.34, w + 0.01, h + 0.012, 0.045, 0.02);
      }
      box(mb, mt('#1b1b1e', 0.6, 0), P, x, y0 + h + 0.03, z, 0.5, 0.04, 0.05, 0.015); // ручки
    } else if (kind === 'mattress') {
      const w = 1.0, h = 0.17, d = 1.85, m = mt('#dfe4ee', 0.9, 0), st = mt('#3d5ea8', 0.85, 0), rope = mt('#3a2f22', 0.9, 0);
      box(mb, m, P, x, y0 + h / 2, z, w, h, d, 0.07);
      for (let k = -3; k <= 3; k++) box(mb, st, P, x + k * 0.13, y0 + h + 0.001, z, 0.035, 0.004, d * 0.97, 0);
      for (let k = -1; k <= 1; k += 2) box(mb, rope, P, x, y0 + h / 2, z + k * 0.5, w + 0.04, h + 0.03, 0.03, 0.012);
    } else if (kind === 'tree') {
      const nd = mt('#1f4a2a', 0.9, 0), nd2 = mt('#2b5e35', 0.9, 0), tr = mt('#5a3d26', 0.9, 0), rope = mt('#c9b48a', 0.9, 0);
      // ёлка лежит вдоль машины макушкой вперёд, привязана верёвками
      cyl(mb, tr, P, T(x, y0 + 0.2, z + 0.95, PI / 2, 0, 0), 0.05, 0.06, 0.5, 8);
      [[0.42, 0.37, 1.0], [0.02, 0.31, 0.92], [-0.36, 0.25, 0.8], [-0.7, 0.17, 0.62], [-0.98, 0.09, 0.4]].forEach(function (c, k) { cyl(mb, k % 2 ? nd2 : nd, P, T(x, y0 + 0.25 - k * 0.012, z + c[0], -PI / 2, 0, 0), 0.01, c[1], c[2], 11); });
      for (let k = -1; k <= 1; k += 2) box(mb, rope, P, x, y0 + 0.22, z + k * 0.35, 0.62, 0.42, 0.025, 0.012);
    }
  }
  /** багажник на крышу (у машин, где его нет в рецепте) + груз */
  roofRack(kind) {
    if (!this.H || !kind || kind === 'none') return;
    const H = this.H, L = H.L; let s0 = -1, s1 = -1;
    for (let k = 0; k <= 100; k++) { const s = L * k / 100, I = H.at(s); if (I.yr > I.yt + 0.25) { if (s0 < 0) s0 = s; s1 = s; } }
    if (s0 < 0 || s1 - s0 < 0.8) return;
    const a = s0 + 0.12, b = s1 - 0.12, I = H.at((a + b) / 2), y = I.yr, hw = Math.min(I.hw * 0.78, 0.66), m = this.m, sc = H.z0 - this.z0;
    for (let sd = -1; sd <= 1; sd += 2) {
      box(this.mb, m.black, PART.rack, sd * hw, y + 0.085, this.z(sc + (a + b) / 2), 0.05, 0.05, b - a, 0.015);
      for (let k = 0; k < 3; k++) { const s = a + (b - a) * (0.15 + k * 0.35), J = H.at(s); box(this.mb, m.black, PART.rack, sd * hw, (J.yr + y + 0.085) / 2, this.z(sc + s), 0.06, Math.max(0.06, y + 0.085 - J.yr), 0.08, 0.01); }
    }
    for (let k = 0; k < 3; k++) box(this.mb, m.black, PART.rack, 0, y + 0.105, this.z(sc + a + (b - a) * (0.2 + k * 0.3)), hw * 2 + 0.06, 0.035, 0.05, 0.01);
    this.cargo(kind, 0.03, y + 0.125, this.z(sc + (a + b) / 2));
  }
  /** наклейки гаража: по бокам между арками колёс (и на стекле - «ПРОДАЮ») */
  stickers(name) {
    if (!this.H || !name || name === 'none') return;
    const H = this.H, sp = H.spec, ar = sp.arches || [], sc = H.z0 - this.z0;
    const a0 = ar[0] || { s: H.L * 0.2, r: 0.35, y: 0.3 }, a1 = ar[ar.length - 1] || { s: H.L * 0.8, r: 0.35, y: 0.3 };
    const s0 = a0.s + a0.r + 0.06, s1 = Math.max(s0 + 0.6, Math.min(a1.s - a1.r - 0.06, s0 + 2.2)), sm = (s0 + s1) / 2, I = H.at(sm);
    const ymid = (Math.max(I.yb, a0.y + a0.r * 0.6) + I.yt) / 2, bul = sp.bulge === undefined ? 0.02 : sp.bulge;
    const side = (key, s, y, w, h, mirror) => {
      const J = H.at(s), r = DEC[key]; if (!r) return;
      for (let sd = -1; sd <= 1; sd += 2) {
        const rr = mirror && sd < 0 ? [r[2], r[1], r[0], r[3]] : r;
        dq(this.dec, T(sd * (J.hw + bul * 0.9 + 0.008), y, this.z(sc + s), 0, sd * PI / 2, 0), w, h, rr, 0);
      }
    };
    const room = s1 - s0, bandH = Math.max(0.16, I.yt - Math.max(I.yb, a0.y + a0.r * 0.6));
    if (name === 'paket') { const w = Math.min(1.5, room * 0.9); side('st_paket', sm, ymid, w, Math.min(w * 0.168, bandH * 0.8)); }
    else if (name === 'spb') { const w = Math.min(0.62, room * 0.5); side('st_spb', sm, ymid, w, Math.min(w * 0.35, bandH * 0.8)); }
    else if (name === 'num') { const d = Math.min(0.5, bandH * 0.92, room * 0.5); side('st_num', sm, ymid, d, d); }
    else if (name === 'gegich') { const d = Math.min(0.42, bandH * 0.95); side('st_gegich', s0 + d * 0.6, ymid, d, d); }
    else if (name === 'flame') { const w = Math.min(2.0, room), h = Math.min(w * 0.232, bandH * 0.9); side('st_flame', s0 + w / 2, ymid, w, h, true); }
    else if (/^z\d+s$/.test(name)) { const d = Math.min(0.46, bandH * 0.92, room * 0.45); side('st_' + name, sm, ymid, d, d); } // этап 7.6: значок сезона
    else if (name === 'sale') {
      const sw = sp.sw; if (!sw) { side('st_sale', sm, ymid, 0.5, 0.25); return; }
      const s = Math.max(sw[0] + 0.3, sw[1] - 0.38), J = H.at(s), y = J.yt + (J.yr - J.yt) * 0.42, r = DEC.st_sale, x = ((J.gwb || J.hw) + (J.gwt || J.hw)) / 2 + 0.02;
      for (let sd = -1; sd <= 1; sd += 2) dq(this.dec, T(sd * x, y, this.z(sc + s), 0, sd * PI / 2, 0), 0.42, 0.21, r, 0);
    }
  }
  /** салон: «ванна» до линии окон, торпедо, сиденья, руль, водитель */
  interior(s0, s1, yF, yT, xh, o) {
    o = o || {};
    const m = this.m, zc = this.z((s0 + s1) / 2);
    box(this.mb, m.inner, 0, 0, (yF + yT) / 2, zc, xh * 2, yT - yF, s1 - s0, 0.02);
    const sd = o.dash === undefined ? s0 + 0.08 : o.dash;
    box(this.mb, m.plast, 0, 0, yT + 0.05, this.z(sd + 0.12), xh * 2 - 0.04, 0.12, 0.3, 0.04);
    const rows = o.rows || [s0 + (s1 - s0) * 0.42, s0 + (s1 - s0) * 0.78];
    if (Q.lite) rows.length = Math.min(rows.length, 1);
    rows.forEach((rs, k) => {
      const pairs = k === 0 && !o.bench ? [-1, 1] : [0];
      pairs.forEach((p) => {
        const sx = p ? p * xh * 0.48 : 0, sw = p ? xh * 0.78 : xh * 1.8;
        box(this.mb, m.seat, 0, sx, yT + 0.16, this.z(rs + 0.12), sw, 0.52, 0.12, 0.05, -0.12, 0, 0);
        if (p) box(this.mb, m.seat, 0, sx, yT + 0.47, this.z(rs + 0.15), sw * 0.55, 0.16, 0.1, 0.04);
      });
    });
    const wx = -xh * 0.48, ws = o.wheelS === undefined ? sd + 0.42 : o.wheelS;
    if (!Q.lite) tor(this.mb, m.black, 0, T(wx, yT + 0.2, this.z(ws), 1.05, 0, 0), 0.17, 0.022, 0, 6, 18);
    { const hz0 = this.z(rows[0] - 0.02), hy0 = yT + 0.43 + (o.dy || 0); this.seat = [wx, hy0 + 0.04, hz0 - 0.06]; }
    if (o.driver) {
      const hz = this.z(rows[0] - 0.02), hy = yT + 0.43 + (o.dy || 0);
      sph(this.mb, m.skin, 0, T(wx, hy, hz), 0.115, 12, 9);
      if (o.driver === 'gegich') sph(this.mb, mt('#2b1d14', 0.95), 0, T(wx, hy + 0.025, hz + 0.01, 0.35, 0, 0), 0.125, 12, 8, 0, PI * 0.55);
      else if (o.driver === 'cop') { cyl(this.mb, mt('#1d2a4a', 0.7), 0, T(wx, hy + 0.1, hz), 0.13, 0.12, 0.07, 14); box(this.mb, mt('#1d2a4a', 0.7), 0, wx, hy + 0.075, hz - 0.12, 0.2, 0.02, 0.1, 0.01); }
      else sph(this.mb, mt(o.hair || '#3a2a1e', 0.95), 0, T(wx, hy + 0.03, hz + 0.01, 0.3, 0, 0), 0.12, 10, 6, 0, PI * 0.5);
      box(this.mb, mt((o.driver === 'gegich' && this.o.shirt) || o.shirt || '#d8d8d8', 0.9), 0, wx, yT + 0.22, hz + 0.05, 0.36, 0.3, 0.2, 0.06);
    }
  }
  /** колёса: оси [{s, x - полуколея, r, w, dual, steer}], ниши колёс изнутри */
  axles(list, rimO) {
    list.forEach((a, k) => {
      for (let sd = -1; sd <= 1; sd += 2) {
        const xs = a.dual ? [a.x - a.w * 0.55, a.x + a.w * 0.55] : [a.x];
        xs.forEach((x) => this.wheels.push({ x: sd * x, y: a.r, z: this.z(a.s), r: a.r, side: sd, steer: !!a.steer, rear: !a.steer, g: k }));
        // ниша: полуцилиндр изнутри + перегородка
        const ar = a.ar || a.r + 0.06, x0 = a.x - (a.dual ? a.w * 1.1 : a.w * 0.5) - 0.04, x1 = (a.hw || this.W / 2) - 0.03;
        if (x1 > x0) cyl(this.mb, this.m.under, 0, T(sd * (x0 + x1) / 2, a.ay || a.r, this.z(a.s), 0, 0, PI / 2), ar, ar, x1 - x0, 14, true, 0, PI, true);
        box(this.mb, this.m.under, 0, sd * (x0 - 0.02), (a.ay || a.r) + ar * 0.45, this.z(a.s), 0.04, ar * 0.9, ar * 2, 0);
      }
      box(this.mb, this.m.under, 0, 0, (a.ay || a.r) + 0.05, this.z(a.s), Math.max(0.3, (a.x - a.w) * 2 - 0.15), 0.2, 0.45, 0);
    });
    const ov = this.o.rims; // этап 5.3: диски из гаража
    if (ov && rimO) rimO = rimO.rim === 'truck' ? Object.assign({}, rimO, { rimC: ov.rimC, rimR: ov.rimR, rimM: ov.rimM }) : Object.assign({}, ov);
    this.wheel = Object.assign({ r: list[0].r, w: list[0].w }, rimO || {});
    this.wheelR = list.map((a) => Object.assign({ r: a.r, w: a.w }, rimO || {}));
  }
  /** мигалка «люстра»: красная слева, синяя справа */
  lightbar(s, y, w, d) {
    const z = this.z(s), m = this.m; w = w || 1.2; d = d || 0.26;
    box(this.mb, m.black, PART.bar, 0, y + 0.025, z, w, 0.05, d, 0.02);
    for (let sd = -1; sd <= 1; sd += 2) box(this.mb, m.black, PART.bar, sd * w * 0.38, y - 0.02, z, 0.05, 0.05, d * 0.6, 0.01);
    box(this.mb, mt('#c9ced6', 0.3, 0.6), PART.bar, 0, y + 0.085, z, w * 0.16, 0.07, d * 0.8, 0.015);
    this.red = new MB(); this.blue = new MB();
    box(this.red, mt('#ff1a26'), PART.bar, -w * 0.29, y + 0.1, z, w * 0.36, 0.1, d * 0.92, 0.035);
    box(this.blue, mt('#1e52ff'), PART.bar, w * 0.29, y + 0.1, z, w * 0.36, 0.1, d * 0.92, 0.035);
    this.bar = { red: [-w * 0.29, y + 0.12, z], blue: [w * 0.29, y + 0.12, z] };
  }
  /** под капотом и в багажнике - мотор и дно (видны, когда деталь оторвало) */
  bays() {
    const sp = this.H.spec, m = this.m, eng = mt('#2a2c31', 0.55, 0.6), dark = mt('#121316', 0.8, 0.1);
    if (sp.hood) {
      const s0 = sp.hood[0] + 0.12, s1 = sp.hood[1] - 0.06, I = this.H.at((s0 + s1) / 2), yb = I.yb + 0.08, yt = I.yt - 0.07;
      if (s1 > s0 + 0.2 && yt > yb + 0.1) {
        box(this.mb, dark, 0, 0, yb + 0.02, this.z((s0 + s1) / 2), I.hw * 2 - 0.12, 0.04, s1 - s0, 0);
        box(this.mb, eng, 0, 0, (yb + yt) / 2, this.z((s0 + s1) / 2 + 0.05), I.hw * 0.9, (yt - yb) * 0.8, (s1 - s0) * 0.6, 0.04);
        box(this.mb, mt('#8a8f96', 0.4, 0.8), 0, -I.hw * 0.35, yt - 0.05, this.z(s0 + (s1 - s0) * 0.35), 0.18, 0.08, 0.3, 0.03);
        box(this.mb, dark, 0, 0, (yb + yt) / 2, this.z(s0 - 0.04), I.hw * 1.6, yt - yb, 0.06, 0);
      }
    }
    if (sp.trunk) {
      const s0 = sp.trunk[0] + 0.05, s1 = sp.trunk[1] - 0.08, I = this.H.at((s0 + s1) / 2);
      if (s1 > s0 + 0.2) box(this.mb, dark, 0, 0, I.yb + 0.25, this.z((s0 + s1) / 2), I.hw * 2 - 0.14, 0.04, s1 - s0, 0);
    }
  }
  result() {
    if (this.H) this.bays();
    const o = this.o, glass = this.gb && this.gb.count ? this.gb.build({ pbr: false, color: false }) : null;
    const wheelGeos = this.wheelR.map((w) => wheelGeo(w));
    return {
      type: this.type, L: this.L, W: this.W, H: this.R.H, spec: this.R,
      body: this.mb.build(), glass, em: this.em.count ? this.em.build() : null, dec: this.dec.count ? this.dec.build({ uv: true, color: false, pbr: false }) : null,
      red: this.red ? this.red.build() : null, blue: this.blue ? this.blue.build() : null,
      wheels: this.wheels, wheelGeo: wheelGeos[0], wheelGeos, hl: this.hl, tl: this.tl, ex: this.ex, bar: this.bar, sign: this.sign,
      seat: this.seat || [-0.36, 1.2, 0], batch: this.batch, tint: this.R.tint, glassOp: this.R.glassOp || 0.55, o,
    };
  }
}

/* ---------- рецепты ---------- */
// s - от переднего торца; keys: [s, линия капота/окон, крыша|null, ширинаK]
export const RECIPES = {
  /* ВАЗ-2104: универсал, вишнёвый, алюминиевые бамперы, прямоугольные фары, вертикальные фонари, багажник на крыше с пакетом */
  zhiga: {
    L: 4.115, W: 1.62, H: 1.44, paint: '#7d0f12', pr: 0.28, pm: 0.25,
    build(c, o) {
      const m = c.m;
      c.H = hull(c.mb, c.gb, {
        L: c.L, W: c.W, bot: 0.3, under: 0.03, rb: 0.05, rs: 0.045, rr: 0.06, bulge: 0.012, deck: 0.075, tum: 0.07, hoodCrown: 0.02, roofCrown: 0.02,
        keys: [[0, 0.79, null, 0.955], [0.04, 0.8, null, 0.99], [0.2, 0.81, null, 1], [1.44, 0.875, null, 1], [1.5, 0.885, 0.895, 1], [2.04, 0.905, 1.385, 1], [2.2, 0.91, 1.405, 1], [3.95, 0.93, 1.405, 1], [4.06, 0.93, 1.39, 1], [4.115, 0.93, 1.34, 0.985]],
        botKeys: [[0, 0.37], [0.25, 0.3], [3.85, 0.3], [4.115, 0.37]], arches: [{ s: 0.78, r: 0.35, y: 0.3 }, { s: 3.2, r: 0.35, y: 0.3 }],
        ws: [1.5, 2.04], sw: [2.07, 3.97], pillars: [[2.94, 3.02], [3.58, 3.66]], rearGlass: true, capRPart: PART.trunk, capRw: 0.57,
        hood: [0, 1.44], doors: [1.52, 2.94], gaps: [1.47, 2.94, 3.62], m: Object.assign({}, m, { pillar: m.paint }),
      });
      const z0 = c.z0, zr = c.z(c.L);
      // перед: решётка между фарами, фары, поворотники
      box(c.mb, m.grille, 0, 0, 0.665, z0 - 0.012, 0.62, 0.15, 0.03, 0.01);
      for (let k = 0; k < 3; k++) box(c.mb, m.chrome, 0, 0, 0.615 + k * 0.05, z0 - 0.03, 0.6, 0.012, 0.01, 0.003);
      for (let sd = -1; sd <= 1; sd += 2) {
        c.lamp('hl', sd * 0.545, 0.672, 0, 0.26, 0.145, { d: 0.05 });
        c.lamp('turn', sd * 0.745, 0.672, 0.02, 0.07, 0.13, { d: 0.04, ry: sd * 0.5, glow: false });
      }
      // бамперы: алюминий с чёрной резиной, уходят на бока
      for (let e = -1; e <= 1; e += 2) {
        const zb = e < 0 ? z0 - 0.07 : zr + 0.07, pb = e < 0 ? PART.bumpF : PART.bumpR;
        box(c.mb, m.alu, pb, 0, 0.405, zb, 1.5, 0.13, 0.08, 0.03);
        box(c.mb, m.rubber, pb, 0, 0.405, zb + e * 0.044, 1.52, 0.045, 0.02, 0.008);
        for (let sd = -1; sd <= 1; sd += 2) { box(c.mb, m.alu, pb, sd * 0.79, 0.405, zb - e * 0.1, 0.12, 0.13, 0.25, 0.03, 0, sd * e * 0.55, 0); box(c.mb, m.black, pb, sd * 0.4, 0.33, zb - e * 0.05, 0.06, 0.1, 0.08, 0.01); }
      }
      c.plate(0, 0.405, z0 - 0.125, PI, 0, PART.bumpF);
      // зад: вертикальные фонари по углам, номер на двери
      for (let sd = -1; sd <= 1; sd += 2) {
        box(c.mb, m.black, 0, sd * 0.7, 0.68, zr + 0.008, 0.2, 0.46, 0.02, 0.01);
        c.lamp('tl', sd * 0.7, 0.8, c.L + 0.01, 0.16, 0.16, { bezel: false, d: 0.03 });
        c.lamp('turn', sd * 0.7, 0.665, c.L + 0.01, 0.16, 0.08, { bezel: false, d: 0.03, glow: false });
        c.lamp('pos', sd * 0.7, 0.55, c.L + 0.01, 0.16, 0.08, { bezel: false, d: 0.03, glow: false });
      }
      c.plate(0, 0.62, zr + 0.022, 0, 0, PART.trunk);
      box(c.mb, m.chrome, PART.trunk, 0, 0.74, zr + 0.015, 0.5, 0.02, 0.012, 0.004);
      if (c.gb) box(c.gb, m.glassVC, PART.trunk, 0, 1.15, zr + 0.006, 1.2, 0.32, 0.01, 0.03); else box(c.mb, m.glassVC, PART.trunk, 0, 1.15, zr + 0.006, 1.2, 0.32, 0.01, 0.03);
      cyl(c.mb, m.chrome, 0, T(0.45, 0.27, zr - 0.02, PI / 2, 0, 0), 0.03, 0.03, 0.3, 10); c.ex.push([0.45, 0.27, zr + 0.18]);
      c.mirror(1.62, 0.99, 0.82, m.chrome, 0.08);
      c.handles([2.72, 3.4], 0.86); c.wipers(1.52, 0.9, 1.2);
      // багажник на крыше и пакет
      for (let sd = -1; sd <= 1; sd += 2) { box(c.mb, m.black, PART.rack, sd * 0.6, 1.49, c.z(3.05), 0.05, 0.05, 2.2, 0.015); for (let k = 0; k < 3; k++) box(c.mb, m.black, PART.rack, sd * 0.6, 1.44, c.z(2.2 + k * 0.85), 0.06, 0.07, 0.08, 0.01); }
      for (let k = 0; k < 3; k++) box(c.mb, m.black, PART.rack, 0, 1.51, c.z(2.3 + k * 0.78), 1.26, 0.035, 0.05, 0.01);
      c.cargo(o.rack || (o.packet !== false ? 'bag' : 'none'), 0.05, 1.52, c.z(2.75)); // этап 5.3: груз - из гаража (по умолчанию пакет)
      c.interior(1.55, 3.95, 0.42, 0.88, 0.7, { driver: o.driver, dash: 1.55, rows: [2.45, 3.3], bench: false });
      c.axles([{ s: 0.78, x: 0.69, r: 0.29, w: 0.18, steer: true }, { s: 3.2, x: 0.67, r: 0.29, w: 0.18 }], { rim: 'steel', rimC: '#9ca2aa', rimK: 0.55 });
    },
  },
  /* Lada Vesta ДПС: X-образный перед, белая с синей полосой, «люстра» */
  vesta: {
    L: 4.41, W: 1.764, H: 1.5, paint: '#f1f3f5', pr: 0.3, pm: 0.15, pillar: 'black',
    build(c, o) {
      const m = c.m, pol = o.police !== false, blue = mt('#1c4cc0', 0.3, 0.2, 0.5);
      c.H = hull(c.mb, c.gb, {
        L: c.L, W: c.W, bot: 0.33, under: 0.04, rb: 0.08, rs: 0.1, rr: 0.1, bulge: 0.03, deck: 0.06, tum: 0.11, hoodCrown: 0.05, roofCrown: 0.04, smooth: true,
        keys: [[0, 0.66, null, 0.86], [0.05, 0.75, null, 0.935], [0.14, 0.82, null, 0.975], [0.35, 0.875, null, 0.997], [1.1, 0.93, null, 1], [1.42, 0.965, null, 1], [1.47, 0.975, 0.985, 1], [2.2, 1, 1.455, 1], [2.55, 1.01, 1.495, 1], [3.15, 1.03, 1.475, 1], [3.4, 1.04, 1.4, 1], [3.88, 1.07, 1.085, 1], [4.2, 1.075, null, 0.985], [4.33, 1.04, null, 0.95], [4.41, 0.92, null, 0.88]],
        botKeys: [[0, 0.4], [0.35, 0.34], [4.0, 0.34], [4.41, 0.44]], arches: [{ s: 0.86, r: 0.375, y: 0.31 }, { s: 3.495, r: 0.375, y: 0.31 }],
        ws: [1.47, 2.2], sw: [2.22, 3.58], rw: [3.15, 3.88], pillars: [[2.97, 3.05]], hood: [0, 1.42], trunk: [3.88, 4.41], doors: [1.5, 2.97], gaps: [1.43, 1.5, 2.97, 3.68, 3.88],
        bands: pol ? [{ y0: 0.56, y1: 0.71, m: blue, s0: 0.3, s1: 4.15 }] : [], m: Object.assign({}, m),
      });
      const z0 = c.z0, zr = c.z(c.L), zf = (y) => c.z(c.surf(0, y).s);
      // перед: верхняя решётка между фарами, нижний воздухозаборник, хромированный «X» между ними
      box(c.mb, m.grille, 0, 0, 0.7, zf(0.7) - 0.008, 0.62, 0.075, 0.04, 0.015);
      box(c.mb, m.grille, PART.bumpF, 0, 0.45, zf(0.45) - 0.01, 0.9, 0.09, 0.05, 0.03);
      for (let sd = -1; sd <= 1; sd += 2) {
        box(c.mb, m.chrome, PART.bumpF, sd * 0.36, 0.6, zf(0.6) - 0.02, 0.3, 0.028, 0.025, 0.008, 0, 0, sd * 0.78);
        c.lamp('hl', sd * 0.56, 0.735, 'F', 0.27, 0.09, { d: 0.05, bezel: m.gloss });
        c.lamp('drl', sd * 0.68, 0.42, 'F', 0.18, 0.025, { d: 0.03, bezel: false, glow: false, part: PART.bumpF });
        c.lamp('fog', sd * 0.56, 0.42, 'F', 0.07, 0.07, { round: 0.035, d: 0.03, bezel: m.black, glow: false, part: PART.bumpF });
        c.lamp('tl', sd * 0.64, 0.99, 'R', 0.3, 0.075, { d: 0.05, bezel: m.gloss });
        c.lamp('pos', sd * 0.35, 0.99, 'R', 0.18, 0.045, { d: 0.03, bezel: false, glow: false });
      }
      box(c.mb, m.black, PART.bumpF, 0, 0.37, zf(0.4) + 0.02, 1.4, 0.06, 0.1, 0.02);
      box(c.mb, m.black, PART.bumpR, 0, 0.42, zr - 0.06, 1.55, 0.08, 0.12, 0.02);
      c.plate(0, 0.575, zf(0.575) - 0.014, PI, pol ? 1 : 2, PART.bumpF);
      c.plate(0, 0.68, c.z(c.surf(0, 0.68, true).s) + 0.01, 0, pol ? 1 : 2, PART.trunk);
      c.ex.push([0.5, 0.33, zr + 0.15]);
      c.mirror(1.58, 1.04, 0.88, m.paint, 0.11);
      c.handles([2.75, 3.62], 0.92, m.paint); c.wipers(1.5, 0.99, 1.3);
      if (pol) {
        c.sideDecal('dpsB', 2.15, 0.82, 0.42, 0.16, 'door');
        c.sideDecal('polW', 3.3, 0.635, 0.66, 0.12);
        const hy = c.H.at(0.75).yt + 0.045;
        c.decal('dpsB', T(0, hy, c.z(0.75), -PI / 2 + 0.07, PI, 0), 0.6, 0.22, PART.hood);
        c.lightbar(2.62, 1.52, 1.12);
        cyl(c.mb, m.black, 0, T(-0.3, 1.25, c.z(4.15), 0.15, 0, 0), 0.004, 0.006, 0.6, 5);
      }
      c.interior(1.55, 3.8, 0.45, 0.94, 0.74, { driver: o.driver, dash: 1.5, rows: [2.5, 3.35] });
      c.axles([{ s: 0.86, x: 0.755, r: 0.31, w: 0.2, steer: true }, { s: 3.495, x: 0.75, r: 0.31, w: 0.2 }], { rim: 'alloy', spokes: 5, twin: true, rimC: '#b7bcc4', rimK: 0.62 });
    },
  },
  /* УАЗ «Патриот» ДПС: высокий, рубленый, чёрные расширители арок, запаска на двери */
  uaz: {
    L: 4.785, W: 1.9, H: 1.91, paint: '#eef0f2', pr: 0.32, pm: 0.12, pillar: 'black',
    build(c, o) {
      const m = c.m, pol = o.police !== false, blue = mt('#1c4cc0', 0.3, 0.2, 0.5);
      c.H = hull(c.mb, c.gb, {
        L: c.L, W: c.W, bot: 0.53, under: 0.03, rb: 0.06, rs: 0.07, rr: 0.08, bulge: 0.015, deck: 0.06, tum: 0.07, hoodCrown: 0.03, roofCrown: 0.025,
        keys: [[0, 0.96, null, 0.93], [0.06, 1.03, null, 0.985], [0.25, 1.07, null, 1], [1.45, 1.15, null, 1], [1.52, 1.17, 1.18, 1], [2.05, 1.2, 1.79, 1], [2.2, 1.2, 1.84, 1], [4.62, 1.23, 1.84, 1], [4.72, 1.23, 1.82, 1], [4.785, 1.23, 1.76, 0.99]],
        botKeys: [[0, 0.64], [0.4, 0.53], [4.4, 0.53], [4.785, 0.62]], arches: [{ s: 0.98, r: 0.46, y: 0.39 }, { s: 3.74, r: 0.46, y: 0.39 }],
        ws: [1.52, 2.05], sw: [2.07, 4.66], pillars: [[3.0, 3.09], [3.86, 3.95]], rearGlass: true, capRPart: PART.trunk, capRw: 0.74,
        hood: [0, 1.45], doors: [1.55, 3.0], gaps: [1.48, 1.55, 3.0, 3.86], bands: pol ? [{ y0: 0.8, y1: 0.97, m: blue, s0: 0.2, s1: 4.6 }] : [], m: Object.assign({}, m),
      });
      const z0 = c.z0, zr = c.z(c.L);
      // большая решётка с хромом, фары, чёрный бампер с туманками
      box(c.mb, m.grille, 0, 0, 0.88, z0 - 0.02, 0.86, 0.26, 0.04, 0.02);
      for (let k = 0; k < 3; k++) box(c.mb, m.chrome, 0, 0, 0.8 + k * 0.08, z0 - 0.045, 0.84, 0.025, 0.012, 0.006);
      for (let sd = -1; sd <= 1; sd += 2) {
        c.lamp('hl', sd * 0.64, 0.9, 0.0, 0.3, 0.2, { d: 0.05, bezel: m.gloss });
        c.lamp('turn', sd * 0.86, 0.9, 0.05, 0.05, 0.16, { d: 0.04, ry: sd * 0.6, bezel: false, glow: false });
        c.lamp('fog', sd * 0.68, 0.58, -0.1, 0.07, 0.07, { round: 0.05, d: 0.03, bezel: m.black, glow: false, part: PART.bumpF });
        c.lamp('tl', sd * 0.86, 1.05, c.L + 0.005, 0.12, 0.28, { d: 0.04, bezel: m.gloss });
        // расширители арок
        [0.98, 3.74].forEach((s) => tor(c.mb, m.plast, 0, T(sd * 0.92, 0.39, c.z(s), 0, PI / 2, 0, 1, 1, 1.6), 0.5, 0.04, PI, 4, 14));
        box(c.mb, m.plast, 0, sd * 0.97, 0.47, c.z(2.36), 0.12, 0.05, 1.9, 0.02); // подножка
        box(c.mb, m.black, 0, sd * 0.62, 1.88, c.z(3.3), 0.05, 0.05, 2.6, 0.015); // рейлинги
      }
      box(c.mb, m.plast, PART.bumpF, 0, 0.6, z0 - 0.11, 1.84, 0.2, 0.18, 0.04);
      box(c.mb, m.plast, PART.bumpR, 0, 0.62, zr + 0.08, 1.84, 0.16, 0.14, 0.04);
      c.plate(0, 0.62, z0 - 0.205, PI, pol ? 1 : 3, PART.bumpF);
      c.plate(0, 0.86, zr + 0.01, 0, pol ? 1 : 3, PART.trunk);
      if (c.gb) box(c.gb, m.glassVC, PART.trunk, 0, 1.5, zr + 0.006, 1.3, 0.42, 0.01, 0.03); else box(c.mb, m.glassVC, PART.trunk, 0, 1.5, zr + 0.006, 1.3, 0.42, 0.01, 0.03);
      // запаска на задней двери
      c.spare = { x: 0.35, y: 1.0, z: zr + 0.15, r: 0.36, w: 0.22 };
      cyl(c.mb, mt('#1a1b1d', 0.8), PART.trunk, T(0.35, 1.0, zr + 0.16, PI / 2, 0, 0), 0.37, 0.37, 0.24, 18);
      cyl(c.mb, m.paint, PART.trunk, T(0.35, 1.0, zr + 0.285, PI / 2, 0, 0), 0.3, 0.3, 0.02, 18);
      c.ex.push([-0.6, 0.48, zr + 0.1]);
      c.mirror(1.62, 1.32, 1.0, m.black, 0.14);
      c.handles([2.85, 3.75], 1.12, m.black); c.wipers(1.53, 1.2, 1.45);
      if (pol) { c.sideDecal('dpsB', 2.2, 1.06, 0.42, 0.16, 'door'); c.sideDecal('polW', 3.4, 0.885, 0.8, 0.14); c.lightbar(2.55, 1.88, 1.2); }
      c.interior(1.6, 4.65, 0.62, 1.18, 0.82, { driver: o.driver, dash: 1.55, rows: [2.6, 3.45] });
      c.axles([{ s: 0.98, x: 0.8, r: 0.375, w: 0.245, steer: true, ar: 0.43, ay: 0.39 }, { s: 3.74, x: 0.8, r: 0.375, w: 0.245, ar: 0.43, ay: 0.39 }], { rim: 'alloy', spokes: 6, rimC: '#9da3ab', rimK: 0.56 });
    },
  },
  /* такси: обычный седан (без марки), жёлтый, шашечки по борту, фонарь «ТАКСИ» на крыше */
  taxi: {
    L: 4.37, W: 1.7, H: 1.47, paint: '#f2c12e', pr: 0.3, pm: 0.12, pillar: 'black',
    build(c, o) {
      const m = c.m;
      c.H = hull(c.mb, c.gb, {
        L: c.L, W: c.W, bot: 0.32, rb: 0.08, rs: 0.09, rr: 0.1, bulge: 0.025, deck: 0.06, tum: 0.1, hoodCrown: 0.045, roofCrown: 0.04, smooth: true,
        keys: [[0, 0.62, null, 0.86], [0.05, 0.71, null, 0.93], [0.16, 0.78, null, 0.97], [0.45, 0.84, null, 0.995], [1.4, 0.93, null, 1], [1.45, 0.94, 0.95, 1], [2.18, 0.97, 1.44, 1], [2.5, 0.98, 1.47, 1], [3.1, 1, 1.45, 1], [3.35, 1.01, 1.38, 1], [3.85, 1.04, 1.055, 1], [4.2, 1.045, null, 0.98], [4.31, 1.0, null, 0.94], [4.37, 0.88, null, 0.85]],
        botKeys: [[0, 0.42], [0.35, 0.32], [4.0, 0.32], [4.37, 0.45]], arches: [{ s: 0.84, r: 0.37, y: 0.3 }, { s: 3.41, r: 0.37, y: 0.3 }],
        ws: [1.45, 2.18], sw: [2.2, 3.5], rw: [3.1, 3.85], pillars: [[2.93, 3.0]], hood: [0, 1.4], trunk: [3.85, 4.37], doors: [1.48, 2.93], gaps: [1.42, 1.48, 2.93, 3.62, 3.85], m: Object.assign({}, m),
      });
      const z0 = c.z0, zr = c.z(c.L), zf = (y) => c.z(c.surf(0, y).s);
      box(c.mb, m.grille, 0, 0, 0.66, zf(0.66) - 0.008, 0.62, 0.08, 0.04, 0.015);
      box(c.mb, m.chrome, 0, 0, 0.705, zf(0.705) - 0.02, 0.6, 0.02, 0.02, 0.006);
      box(c.mb, m.grille, PART.bumpF, 0, 0.46, zf(0.46) - 0.01, 0.8, 0.1, 0.04, 0.02);
      for (let sd = -1; sd <= 1; sd += 2) {
        c.lamp('hl', sd * 0.57, 0.7, 'F', 0.27, 0.1, { d: 0.05, bezel: m.gloss });
        c.lamp('tl', sd * 0.64, 0.96, 'R', 0.26, 0.1, { d: 0.05, bezel: m.gloss });
      }
      box(c.mb, m.black, PART.bumpF, 0, 0.37, zf(0.4) + 0.02, 1.4, 0.06, 0.1, 0.02);
      box(c.mb, m.black, PART.bumpR, 0, 0.41, zr - 0.06, 1.5, 0.07, 0.12, 0.02);
      c.plate(0, 0.55, zf(0.55) - 0.012, PI, 4, PART.bumpF); c.plate(0, 0.66, c.z(c.surf(0, 0.66, true).s) + 0.01, 0, 4, PART.trunk);
      c.ex.push([0.48, 0.32, zr + 0.15]);
      c.mirror(1.56, 1.0, 0.85, m.black, 0.1);
      c.handles([2.72, 3.58], 0.9, m.paint); c.wipers(1.48, 0.95, 1.25);
      c.sideDecal('checker', 2.6, 0.7, 1.6, 0.1);
      // фонарь «ТАКСИ»
      box(c.mb, m.black, 0, 0, 1.49, c.z(2.55), 0.5, 0.03, 0.18, 0.01);
      box(c.em, c.e.sign, 0, 0, 1.58, c.z(2.55), 0.46, 0.15, 0.13, 0.03);
      c.decal('taxi', T(0, 1.58, c.z(2.55) - 0.068, 0, PI, 0), 0.44, 0.11);
      c.decal('taxi', T(0, 1.58, c.z(2.55) + 0.068, 0, 0, 0), 0.44, 0.11);
      c.sign = [0, 1.62, c.z(2.55)];
      c.interior(1.5, 3.75, 0.44, 0.92, 0.72, { driver: o.driver, dash: 1.46, rows: [2.45, 3.3], shirt: '#2a2a2a' });
      c.axles([{ s: 0.84, x: 0.74, r: 0.3, w: 0.195, steer: true }, { s: 3.41, x: 0.74, r: 0.3, w: 0.195 }], { rim: 'alloy', spokes: 7, rimC: '#b9bec5', rimK: 0.6 });
    },
  },
  /* «Приора»: чёрная, тонированная, заниженная («бпан»), чёрные диски */
  priora: {
    L: 4.35, W: 1.68, H: 1.39, paint: '#0e0f11', pr: 0.24, pm: 0.6, pillar: 'black', tint: '#05070a', glassOp: 0.86,
    build(c, o) {
      const m = c.m;
      c.H = hull(c.mb, c.gb, {
        L: c.L, W: c.W, bot: 0.25, under: 0.03, rb: 0.07, rs: 0.08, rr: 0.09, bulge: 0.022, deck: 0.06, tum: 0.1, hoodCrown: 0.04, roofCrown: 0.035, smooth: true,
        keys: [[0, 0.58, null, 0.87], [0.05, 0.66, null, 0.935], [0.16, 0.73, null, 0.972], [0.45, 0.8, null, 0.995], [1.35, 0.87, null, 1], [1.4, 0.88, 0.89, 1], [2.08, 0.91, 1.33, 1], [2.4, 0.92, 1.36, 1], [3.05, 0.935, 1.345, 1], [3.3, 0.945, 1.27, 1], [3.78, 0.97, 0.985, 1], [4.17, 0.975, null, 0.985], [4.29, 0.94, null, 0.95], [4.35, 0.82, null, 0.86]],
        botKeys: [[0, 0.33], [0.35, 0.25], [4.0, 0.25], [4.35, 0.36]], arches: [{ s: 0.82, r: 0.34, y: 0.25 }, { s: 3.31, r: 0.34, y: 0.25 }],
        ws: [1.4, 2.08], sw: [2.1, 3.45], rw: [3.05, 3.78], pillars: [[2.86, 2.93]], hood: [0, 1.35], trunk: [3.78, 4.35], doors: [1.43, 2.86], gaps: [1.38, 1.43, 2.86, 3.55, 3.78], m: Object.assign({}, m),
      });
      const z0 = c.z0, zr = c.z(c.L), zf = (y) => c.z(c.surf(0, y).s);
      box(c.mb, m.grille, 0, 0, 0.635, zf(0.635) - 0.008, 0.56, 0.07, 0.04, 0.015);
      box(c.mb, m.chrome, 0, 0, 0.6, zf(0.6) - 0.02, 0.5, 0.02, 0.02, 0.006);
      box(c.mb, m.grille, PART.bumpF, 0, 0.42, zf(0.42) - 0.01, 0.9, 0.1, 0.04, 0.02);
      for (let sd = -1; sd <= 1; sd += 2) {
        c.lamp('hl', sd * 0.55, 0.665, 'F', 0.28, 0.1, { d: 0.05, bezel: m.gloss });
        c.lamp('tl', sd * 0.6, 0.88, 'R', 0.32, 0.09, { d: 0.05, bezel: m.gloss });
      }
      box(c.mb, m.black, PART.bumpF, 0, 0.3, zf(0.33) + 0.02, 1.4, 0.06, 0.1, 0.02);
      c.plate(0, 0.5, zf(0.5) - 0.012, PI, 2, PART.bumpF); c.plate(0, 0.6, c.z(c.surf(0, 0.6, true).s) + 0.01, 0, 2, PART.trunk);
      c.ex.push([0.45, 0.25, zr + 0.15]); cyl(c.mb, m.chrome, PART.bumpR, T(0.45, 0.26, zr + 0.02, PI / 2, 0, 0), 0.04, 0.04, 0.12, 10);
      c.mirror(1.5, 0.94, 0.83, m.paint, 0.1);
      c.handles([2.66, 3.5], 0.84, m.paint); c.wipers(1.42, 0.9, 1.25);
      c.interior(1.48, 3.7, 0.38, 0.86, 0.7, { driver: o.driver, dash: 1.42, rows: [2.4, 3.2] });
      c.axles([{ s: 0.82, x: 0.71, r: 0.285, w: 0.2, steer: true, ay: 0.25 }, { s: 3.31, x: 0.71, r: 0.285, w: 0.2, ay: 0.25 }], { rim: 'alloy', spokes: 5, rimC: '#1c1d21', rimR: 0.4, rimM: 0.6, rimK: 0.64 });
    },
  },
  /* ВАЗ-2109: клиновидный хэтчбек «мокрый асфальт», чёрные пластиковые бамперы, широкие фонари */
  nine: {
    L: 4.006, W: 1.65, H: 1.4, paint: '#545b63', pr: 0.3, pm: 0.55, pillar: 'black',
    build(c, o) {
      const m = c.m;
      c.H = hull(c.mb, c.gb, {
        L: c.L, W: c.W, bot: 0.3, under: 0.03, rb: 0.05, rs: 0.05, rr: 0.07, bulge: 0.012, deck: 0.065, tum: 0.09, hoodCrown: 0.02, roofCrown: 0.03,
        keys: [[0, 0.61, null, 0.955], [0.04, 0.63, null, 0.99], [0.2, 0.66, null, 1], [1.3, 0.835, null, 1], [1.35, 0.845, 0.855, 1], [2.0, 0.875, 1.33, 1], [2.25, 0.885, 1.375, 1], [3.1, 0.9, 1.37, 1], [3.22, 0.905, 1.345, 1], [3.88, 0.95, 0.965, 1], [3.97, 0.955, null, 0.99], [4.006, 0.94, null, 0.97]],
        botKeys: [[0, 0.33], [0.25, 0.3], [3.75, 0.3], [4.006, 0.34]], arches: [{ s: 0.74, r: 0.345, y: 0.29 }, { s: 3.2, r: 0.345, y: 0.29 }],
        ws: [1.35, 2.0], sw: [2.03, 3.15], rw: [3.22, 3.88], hatch: true, pillars: [[2.96, 3.03]], hood: [0, 1.3], trunk: [3.22, 4.006], capRPart: PART.trunk, capRw: 0.72, doors: [1.38, 2.96], gaps: [1.33, 1.38, 2.96, 3.22], m: Object.assign({}, m),
      });
      const z0 = c.z0, zr = c.z(c.L);
      box(c.mb, m.grille, 0, 0, 0.565, z0 - 0.01, 0.56, 0.07, 0.03, 0.01);
      for (let sd = -1; sd <= 1; sd += 2) {
        c.lamp('hl', sd * 0.5, 0.57, 0.0, 0.34, 0.11, { d: 0.05, bezel: m.gloss });
        c.lamp('turn', sd * 0.745, 0.57, 0.04, 0.08, 0.1, { d: 0.04, ry: sd * 0.55, bezel: false, glow: false });
        c.lamp('tl', sd * 0.52, 0.76, c.L + 0.005, 0.38, 0.1, { d: 0.04, bezel: m.gloss });
        c.lamp('turn', sd * 0.52, 0.69, c.L + 0.005, 0.38, 0.04, { d: 0.03, bezel: false, glow: false });
      }
      box(c.mb, m.plast, PART.bumpF, 0, 0.39, z0 - 0.06, 1.66, 0.17, 0.14, 0.04);
      box(c.mb, m.plast, PART.bumpR, 0, 0.4, zr + 0.06, 1.66, 0.17, 0.14, 0.04);
      for (let e = -1; e <= 1; e += 2) for (let sd = -1; sd <= 1; sd += 2) box(c.mb, m.plast, e < 0 ? PART.bumpF : PART.bumpR, sd * 0.8, 0.39, (e < 0 ? z0 : zr) - e * 0.12, 0.08, 0.17, 0.3, 0.03, 0, sd * e * 0.35, 0);
      c.plate(0, 0.39, z0 - 0.135, PI, 5, PART.bumpF); c.plate(0, 0.6, zr + 0.012, 0, 5, PART.trunk);
      c.ex.push([0.45, 0.27, zr + 0.18]); cyl(c.mb, m.chrome, 0, T(0.45, 0.27, zr + 0.02, PI / 2, 0, 0), 0.028, 0.028, 0.16, 10);
      c.mirror(1.45, 0.94, 0.83, m.black, 0.09);
      c.handles([2.72], 0.82, m.black); c.wipers(1.37, 0.86, 1.2);
      c.interior(1.42, 3.5, 0.42, 0.85, 0.7, { driver: o.driver, dash: 1.38, rows: [2.35, 3.1], hair: '#111111', shirt: '#3b3f6a' });
      c.axles([{ s: 0.74, x: 0.7, r: 0.285, w: 0.175, steer: true }, { s: 3.2, x: 0.69, r: 0.285, w: 0.175 }], { rim: 'steel', rimC: '#2d3036', rimK: 0.55, capC: '#9aa0a8' });
    },
  },
  /* «Газель»-тент: белая кабина, синий тент с надписью, сдвоенные задние колёса */
  gazel: {
    L: 5.5, W: 2.07, H: 2.57, paint: '#eceeea', pr: 0.34, pm: 0.1, pillar: 'paint',
    build(c, o) {
      const m = c.m, cabW = 1.98;
      c.H = hull(c.mb, c.gb, {
        L: 2.0, W: cabW, z0: c.z0, bot: 0.62, rb: 0.06, rs: 0.07, rr: 0.1, bulge: 0.012, deck: 0.04, tum: 0.07, hoodCrown: 0.03, roofCrown: 0.03,
        keys: [[0, 0.82, null, 0.9], [0.05, 0.92, null, 0.96], [0.15, 1.0, null, 0.985], [0.7, 1.13, null, 1], [0.78, 1.16, 1.17, 1], [1.25, 1.22, 2.02, 1], [1.4, 1.23, 2.06, 1], [1.95, 1.24, 2.06, 1], [2.0, 1.24, 2.03, 0.99]],
        botKeys: [[0, 0.7], [0.3, 0.62], [2.0, 0.62]], arches: [{ s: 1.05, r: 0.43, y: 0.37 }],
        ws: [0.78, 1.25], sw: [1.28, 1.92], rearGlass: true, hood: [0, 0.7], doors: [1.0, 1.95], gaps: [0.74, 1.0, 1.95], m: Object.assign({}, m),
      });
      const z0 = c.z0, zr = c.z(c.L);
      box(c.mb, m.grille, 0, 0, 0.86, z0 - 0.01, 0.8, 0.14, 0.03, 0.01);
      for (let k = 0; k < 2; k++) box(c.mb, m.chrome, 0, 0, 0.83 + k * 0.06, z0 - 0.03, 0.78, 0.015, 0.01, 0.004);
      for (let sd = -1; sd <= 1; sd += 2) c.lamp('hl', sd * 0.66, 0.86, 0.02, 0.3, 0.16, { d: 0.05, bezel: m.gloss });
      box(c.mb, m.plast, PART.bumpF, 0, 0.56, z0 - 0.07, 1.96, 0.2, 0.14, 0.04);
      c.plate(0, 0.56, z0 - 0.145, PI, 6, PART.bumpF);
      c.mirror(0.95, 1.55, 1.04, m.black, 0.22);
      c.handles([1.7], 1.12, m.black); c.wipers(0.8, 1.2, 1.5);
      c.interior(0.8, 1.98, 0.72, 1.2, 0.92, { driver: o.driver, dash: 0.78, rows: [1.45], bench: true });
      // рама, борт, тент
      for (let sd = -1; sd <= 1; sd += 2) box(c.mb, m.under, 0, sd * 0.45, 0.82, c.z(3.7), 0.1, 0.18, 3.6, 0);
      box(c.mb, mt('#8f9297', 0.7, 0.2), 0, 0, 1.02, c.z(3.78), 2.07, 0.12, 3.42, 0.02);
      for (let sd = -1; sd <= 1; sd += 2) box(c.mb, mt('#a0a3a8', 0.6, 0.3), 0, sd * 1.03, 1.17, c.z(3.78), 0.03, 0.22, 3.42, 0.01);
      const tent = mt('#37475c', 0.88, 0); // 7.17: брезент ПВХ - тёмно-синий, приглушённый
      box(c.mb, tent, 0, 0, 1.89, c.z(3.78), 2.05, 1.22, 3.4, 0.08);
      for (let k = 0; k < 4; k++) box(c.mb, mt('#244b8c', 0.9), 0, 0, 1.89, c.z(2.3 + k * 0.98), 2.07, 1.2, 0.03, 0.01);
      c.sideDecal('tent', 3.8, 1.95, 2.6, 0.5);
      // крылья над задними колёсами, фонари на раме
      for (let sd = -1; sd <= 1; sd += 2) {
        box(c.mb, m.black, 0, sd * 0.86, 0.82, c.z(3.95), 0.48, 0.04, 0.9, 0.01);
        c.lamp('tl', sd * 0.82, 0.86, c.L + 0.0, 0.14, 0.1, { d: 0.05, bezel: m.black });
      }
      c.plate(0, 0.78, zr + 0.03, 0, 6, 0);
      c.ex.push([-0.7, 0.45, c.z(4.2)]);
      c.axles([{ s: 1.05, x: 0.86, r: 0.355, w: 0.195, steer: true, hw: cabW / 2 }, { s: 3.95, x: 0.79, r: 0.355, w: 0.19, dual: true, ar: 0.42, hw: 1.0 }], { rim: 'truck', rimC: '#c9ccd0', rimK: 0.52 });
    },
  },
  /* ПАЗ-3205: оранжево-кремовый автобус, круглые фары, маршрутный указатель */
  paz: {
    L: 6.925, W: 2.5, H: 2.96, paint: '#e89a24', pr: 0.34, pm: 0.12, pillar: 'paint',
    build(c, o) {
      const m = c.m, cream = mt('#efe7d0', 0.38, 0.1, 0.5), red = mt('#b81f1f', 0.35, 0.1, 0.5);
      c.H = hull(c.mb, c.gb, {
        L: c.L, W: c.W, bot: 0.45, rb: 0.08, rs: 0.06, rr: 0.28, bulge: 0.012, deck: 0.03, tum: 0.06, hoodCrown: 0.01, roofCrown: 0.05, step: 0.3,
        keys: [[0, 1.2, null, 0.95], [0.08, 1.24, null, 0.985], [0.12, 1.25, 1.26, 1], [0.4, 1.28, 2.62, 1], [0.72, 1.3, 2.84, 1], [6.55, 1.3, 2.86, 1], [6.82, 1.3, 2.74, 1], [6.925, 1.3, 2.55, 0.98]],
        botKeys: [[0, 0.5], [0.3, 0.45], [6.6, 0.45], [6.925, 0.55]], arches: [{ s: 1.62, r: 0.54, y: 0.46 }, { s: 5.22, r: 0.54, y: 0.46 }],
        ws: [0.12, 0.4], sw: [0.75, 6.45], pillars: [[1.55, 1.62], [2.6, 2.67], [3.65, 3.72], [4.7, 4.77], [5.75, 5.82]], rearGlass: true,
        bands: [{ y0: 1.03, y1: 1.13, m: red }], m: Object.assign({}, m, { top: cream, pillar: cream }),
      });
      const z0 = c.z0, zr = c.z(c.L);
      box(c.mb, m.grille, 0, 0, 0.98, z0 - 0.01, 1.0, 0.18, 0.03, 0.01);
      for (let sd = -1; sd <= 1; sd += 2) {
        c.lamp('hl', sd * 0.86, 0.86, -0.01, 0.1, 0.1, { round: 0.1, d: 0.06 });
        c.lamp('turn', sd * 1.07, 0.86, 0.0, 0.06, 0.06, { round: 0.05, d: 0.04, glow: false });
        c.lamp('tl', sd * 0.95, 0.95, c.L + 0.01, 0.1, 0.1, { round: 0.08, d: 0.05 });
        c.lamp('turn', sd * 1.1, 0.95, c.L + 0.01, 0.06, 0.06, { round: 0.05, d: 0.04, glow: false });
      }
      box(c.mb, m.black, PART.bumpF, 0, 0.56, z0 - 0.08, 2.4, 0.2, 0.14, 0.05);
      box(c.mb, m.black, PART.bumpR, 0, 0.58, zr + 0.08, 2.4, 0.2, 0.14, 0.05);
      c.plate(0, 0.56, z0 - 0.155, PI, 7, PART.bumpF); c.plate(0, 0.82, zr + 0.01, 0, 7, 0);
      // маршрутный указатель над лобовым
      box(c.mb, m.black, 0, 0, 2.72, c.z(0.5), 1.4, 0.24, 0.05, 0.01, 0.12, 0, 0);
      c.decal('route', T(0, 2.72, c.z(0.5) - 0.03, 0.12, PI, 0), 1.34, 0.22);
      if (c.gb) box(c.gb, m.glassVC, 0, 0, 2.0, zr + 0.006, 2.1, 0.9, 0.01, 0.05); else box(c.mb, m.glassVC, 0, 0, 2.0, zr + 0.006, 2.1, 0.9, 0.01, 0.05);
      box(c.mb, m.grille, 0, 0, 1.0, zr + 0.01, 1.2, 0.3, 0.02, 0.01);
      c.mirror(0.25, 2.05, 1.3, m.black, 0.25);
      // салон: ряды сидений
      box(c.mb, m.inner, 0, 0, 0.88, c.z(3.6), 2.3, 0.84, 6.3, 0.02);
      for (let k = 0; k < 6; k++) for (let sd = -1; sd <= 1; sd += 2) box(c.mb, mt(k % 2 ? '#7a2b25' : '#8a3329', 0.8), 0, sd * 0.68, 1.5, c.z(1.6 + k * 0.85), 0.8, 0.5, 0.12, 0.04);
      c.ex.push([0.9, 0.42, zr + 0.1]);
      c.axles([{ s: 1.62, x: 1.03, r: 0.45, w: 0.245, steer: true, ar: 0.52, ay: 0.46 }, { s: 5.22, x: 0.9, r: 0.45, w: 0.24, dual: true, ar: 0.52, ay: 0.46 }], { rim: 'truck', rimC: '#5f646b', rimK: 0.5 });
      c.seat = [-0.8, 2.0, c.z(0.9)];
    },
  },
  /* «Мерс» 90-х (без звезды): длинный чёрный седан, хромированная решётка, широкие фары, серые накладки низа */
  merc: {
    L: 5.11, W: 1.886, H: 1.49, paint: '#0a0a0c', pr: 0.2, pm: 0.55, pillar: 'black', tint: '#06080b', glassOp: 0.8,
    build(c, o) {
      const m = c.m, low = mt('#3d4045', 0.45, 0.4, 0.5);
      c.H = hull(c.mb, c.gb, {
        L: c.L, W: c.W, bot: 0.33, under: 0.04, rb: 0.06, rs: 0.06, rr: 0.09, bulge: 0.02, deck: 0.07, tum: 0.1, hoodCrown: 0.03, roofCrown: 0.035, smooth: true,
        keys: [[0, 0.68, null, 0.93], [0.05, 0.76, null, 0.975], [0.2, 0.8, null, 0.995], [1.55, 0.92, null, 1], [1.62, 0.935, 0.945, 1], [2.4, 0.97, 1.45, 1], [2.7, 0.98, 1.485, 1], [3.7, 0.99, 1.47, 1], [3.95, 0.995, 1.4, 1], [4.42, 1.01, 1.025, 1], [4.95, 1, null, 0.99], [5.06, 0.96, null, 0.97], [5.11, 0.86, null, 0.93]],
        botKeys: [[0, 0.4], [0.3, 0.33], [4.8, 0.33], [5.11, 0.42]], arches: [{ s: 0.98, r: 0.4, y: 0.33 }, { s: 4.02, r: 0.4, y: 0.33 }],
        ws: [1.62, 2.4], sw: [2.42, 4.05], rw: [3.95, 4.42], pillars: [[3.2, 3.29]], hood: [0, 1.55], trunk: [4.42, 5.11], doors: [1.65, 3.2], gaps: [1.58, 1.65, 3.2, 4.1, 4.42],
        lowY: 0.54, m: Object.assign({}, m, { low }),
      });
      const z0 = c.z0, zr = c.z(c.L);
      // решётка: хромовая рамка, вертикальные планки
      box(c.mb, m.chrome, 0, 0, 0.73, z0 - 0.03, 0.46, 0.3, 0.06, 0.03);
      box(c.mb, m.grille, 0, 0, 0.73, z0 - 0.06, 0.38, 0.23, 0.02, 0.005);
      for (let k = -4; k <= 4; k++) box(c.mb, m.chrome, 0, k * 0.04, 0.73, z0 - 0.07, 0.008, 0.22, 0.01, 0.002);
      for (let sd = -1; sd <= 1; sd += 2) {
        c.lamp('hl', sd * 0.58, 0.7, 0.01, 0.4, 0.15, { d: 0.05, bezel: m.chrome });
        c.lamp('turn', sd * 0.86, 0.7, 0.06, 0.08, 0.14, { d: 0.04, ry: sd * 0.6, bezel: false, glow: false });
        c.lamp('tl', sd * 0.6, 0.85, c.L - 0.01, 0.46, 0.14, { d: 0.04, bezel: m.chrome });
        c.lamp('turn', sd * 0.6, 0.76, c.L - 0.01, 0.46, 0.04, { d: 0.03, bezel: false, glow: false });
        box(c.mb, m.chrome, 0, sd * (c.W / 2 - 0.005), 0.985, c.z(3.0), 0.012, 0.018, 2.5, 0.004);
      }
      box(c.mb, low, PART.bumpF, 0, 0.44, z0 - 0.07, 1.86, 0.2, 0.16, 0.05);
      box(c.mb, low, PART.bumpR, 0, 0.46, zr + 0.07, 1.86, 0.2, 0.16, 0.05);
      box(c.mb, m.chrome, PART.bumpF, 0, 0.5, z0 - 0.15, 1.82, 0.02, 0.01, 0.004);
      c.plate(0, 0.42, z0 - 0.155, PI, 3, PART.bumpF); c.plate(0, 0.68, zr + 0.004, 0, 3, PART.trunk);
      for (let sd = -1; sd <= 1; sd += 2) { c.ex.push([sd * 0.6, 0.3, zr + 0.15]); cyl(c.mb, m.chrome, PART.bumpR, T(sd * 0.6, 0.3, zr + 0.05, PI / 2, 0, 0), 0.035, 0.035, 0.12, 10); }
      c.mirror(1.7, 1.06, 0.97, m.paint, 0.11);
      c.handles([3.0, 3.9], 0.92, m.chrome); c.wipers(1.66, 0.97, 1.4);
      c.interior(1.7, 4.3, 0.45, 0.95, 0.8, { driver: o.driver, dash: 1.66, rows: [2.7, 3.7], hair: '#111111', shirt: '#7a1f2b' });
      c.axles([{ s: 0.98, x: 0.8, r: 0.335, w: 0.225, steer: true }, { s: 4.02, x: 0.8, r: 0.335, w: 0.225 }], { rim: 'alloy', spokes: 8, rimC: '#c4c9cf', rimK: 0.62, spokeW: 0.05 });
    },
  },
  /* спорткар (без марки): низкий клин, широкие задние крылья, антикрыло, оранжевый с чёрной крышей */
  sport: {
    L: 4.55, W: 1.95, H: 1.2, paint: '#ff5a12', pr: 0.22, pm: 0.35, pillar: 'black',
    build(c, o) {
      const m = c.m;
      c.H = hull(c.mb, c.gb, {
        L: c.L, W: c.W, bot: 0.15, under: 0.03, rb: 0.05, rs: 0.13, rr: 0.14, bulge: 0.04, deck: 0.11, tum: 0.17, hoodCrown: 0.06, roofCrown: 0.03, smooth: true,
        keys: [[0, 0.4, null, 0.8], [0.08, 0.5, null, 0.9], [0.3, 0.58, null, 0.96], [0.9, 0.66, null, 0.985], [1.55, 0.74, null, 0.955], [1.62, 0.75, 0.76, 0.95], [2.3, 0.78, 1.17, 0.945], [2.6, 0.8, 1.2, 0.945], [3.0, 0.82, 1.17, 0.97], [3.75, 0.87, 0.95, 1], [3.85, 0.88, null, 1], [4.4, 0.89, null, 0.98], [4.5, 0.86, null, 0.93], [4.55, 0.72, null, 0.86]],
        botKeys: [[0, 0.22], [0.5, 0.15], [4.2, 0.15], [4.55, 0.26]], arches: [{ s: 1.0, r: 0.4, y: 0.34 }, { s: 3.65, r: 0.41, y: 0.35 }],
        ws: [1.62, 2.3], sw: [2.32, 3.1], rw: [3.0, 3.75], hood: [0, 1.55], trunk: [3.75, 4.55], doors: [1.65, 2.95], gaps: [1.58, 1.65, 2.95, 3.78],
        m: Object.assign({}, m),
      });
      const z0 = c.z0, zr = c.z(c.L), zf = (y) => c.z(c.surf(0, y).s);
      box(c.mb, m.grille, PART.bumpF, 0, 0.3, zf(0.3) - 0.01, 1.1, 0.12, 0.05, 0.03);
      box(c.mb, m.gloss, PART.bumpF, 0, 0.18, zf(0.24) - 0.02, 1.6, 0.03, 0.2, 0.01);
      for (let sd = -1; sd <= 1; sd += 2) {
        c.lamp('hl', sd * 0.64, 0.53, 'F', 0.32, 0.06, { d: 0.05, bezel: m.gloss });
        box(c.mb, m.black, 0, sd * 0.95, 0.55, c.z(3.05), 0.05, 0.2, 0.42, 0.02); // воздухозаборник
        box(c.mb, m.gloss, PART.wing, sd * 0.55, 1.02, c.z(4.32), 0.05, 0.2, 0.12, 0.01);
        cyl(c.mb, m.chrome, PART.bumpR, T(sd * 0.22, 0.27, zr + 0.02, PI / 2, 0, 0), 0.045, 0.045, 0.12, 12); c.ex.push([sd * 0.22, 0.27, zr + 0.15]);
      }
      box(c.mb, m.gloss, PART.wing, 0, 1.13, c.z(4.36), 1.7, 0.035, 0.3, 0.01, -0.12, 0, 0);
      c.lamp('tl', 0, 0.8, c.L - 0.03, 1.45, 0.045, { d: 0.04, bezel: m.gloss, glow: false });
      c.tl.push([-0.6, 0.82, zr + 0.1], [0.6, 0.82, zr + 0.1]);
      box(c.mb, m.gloss, PART.bumpR, 0, 0.3, zr - 0.04, 1.6, 0.12, 0.1, 0.02);
      c.plate(0, 0.3, zf(0.3) - 0.04, PI, 6, PART.bumpF, 0.9); c.plate(0, 0.55, c.z(c.surf(0, 0.55, true).s) + 0.01, 0, 6, PART.trunk, 0.9);
      c.mirror(1.75, 0.9, 0.93, m.paint, 0.08);
      c.wipers(1.64, 0.78, 1.2);
      c.interior(1.7, 3.2, 0.25, 0.76, 0.75, { driver: o.driver, dash: 1.64, rows: [2.55], dy: -0.05, hair: '#3a2410', shirt: '#ffffff' });
      c.axles([{ s: 1.0, x: 0.84, r: 0.34, w: 0.25, steer: true, ar: 0.39, ay: 0.34 }, { s: 3.65, x: 0.85, r: 0.35, w: 0.3, ar: 0.4, ay: 0.35 }], { rim: 'alloy', spokes: 5, twin: true, rimC: '#2b2d31', rimR: 0.3, rimM: 0.8, rimK: 0.7 });
    },
  },
  /* КамАЗ-самосвал: оранжевая кабина над мотором, кузов-ковш, три оси */
  kamaz: {
    L: 7.14, W: 2.5, H: 2.85, paint: '#e5720e', pr: 0.38, pm: 0.12, pillar: 'paint',
    build(c, o) {
      const m = c.m, cabW = 2.45;
      c.H = hull(c.mb, c.gb, {
        L: 2.2, W: cabW, z0: c.z0, bot: 0.98, rb: 0.06, rs: 0.07, rr: 0.12, bulge: 0.01, deck: 0.03, tum: 0.06, hoodCrown: 0.01, roofCrown: 0.03,
        keys: [[0, 1.82, null, 0.97], [0.03, 1.84, null, 0.995], [0.06, 1.85, 1.86, 1], [0.2, 1.86, 2.7, 1], [0.35, 1.87, 2.82, 1], [2.1, 1.88, 2.84, 1], [2.2, 1.88, 2.8, 0.99]],
        botKeys: [[0, 0.98], [2.2, 0.98]], arches: [{ s: 1.3, r: 0.62, y: 0.53 }],
        ws: [0.06, 0.2], sw: [0.4, 1.3], rearGlass: true, doors: [0.35, 1.45], gaps: [0.35, 1.45], m: Object.assign({}, m),
      });
      const z0 = c.z0, zr = c.z(c.L);
      // перед кабины: решётка, бампер с круглыми фарами, козырёк
      box(c.mb, m.grille, 0, 0, 1.45, z0 - 0.015, 1.7, 0.5, 0.03, 0.02);
      for (let k = 0; k < 6; k++) box(c.mb, m.paint, 0, 0, 1.26 + k * 0.075, z0 - 0.035, 1.66, 0.03, 0.02, 0.005);
      box(c.mb, m.paint, 0, 0, 2.86, c.z(0.18), 2.3, 0.05, 0.36, 0.02, 0.12, 0, 0);
      box(c.mb, mt('#3a3d42', 0.6, 0.3), PART.bumpF, 0, 0.72, z0 + 0.05, 2.46, 0.34, 0.22, 0.04);
      for (let sd = -1; sd <= 1; sd += 2) {
        c.lamp('hl', sd * 0.9, 0.74, -0.06, 0.12, 0.12, { round: 0.11, d: 0.06, part: sd < 0 ? PART.hlL : PART.hlR });
        c.lamp('turn', sd * 1.12, 0.74, -0.06, 0.05, 0.05, { round: 0.05, d: 0.04, glow: false });
        c.lamp('tl', sd * 1.0, 0.95, c.L - 0.02, 0.1, 0.1, { round: 0.07, d: 0.05, bezel: m.black });
      }
      c.plate(0, 0.62, z0 - 0.065, PI, 7, PART.bumpF);
      c.mirror(0.3, 2.05, 1.3, m.black, 0.3);
      c.wipers(0.1, 1.9, 1.8);
      c.interior(0.35, 2.15, 1.0, 1.85, 1.15, { driver: o.driver, dash: 0.3, rows: [1.25], bench: true });
      // рама, бак, выхлоп, ковш
      for (let sd = -1; sd <= 1; sd += 2) box(c.mb, m.under, 0, sd * 0.45, 1.0, c.z(4.4), 0.14, 0.24, 5.4, 0);
      cyl(c.mb, mt('#2e3136', 0.5, 0.5), 0, T(-1.0, 0.95, c.z(2.85), PI / 2, 0, 0), 0.26, 0.26, 0.9, 14);
      cyl(c.mb, m.black, 0, T(1.05, 2.1, c.z(2.3)), 0.07, 0.07, 1.7, 10); c.ex.push([1.05, 3.0, c.z(2.3)]);
      const bodyM = mt('#e88512', 0.42, 0.15, 0.5);
      box(c.mb, bodyM, 0, 0, 1.95, c.z(4.75), 2.46, 1.1, 4.6, 0.04);
      box(c.mb, bodyM, 0, 0, 2.6, c.z(2.55), 2.46, 0.3, 0.3, 0.03, 0, 0, 0);
      for (let k = 0; k < 6; k++) for (let sd = -1; sd <= 1; sd += 2) box(c.mb, mt('#c86d0c', 0.5, 0.1), 0, sd * 1.25, 1.95, c.z(2.7 + k * 0.8), 0.05, 1.12, 0.08, 0.01);
      box(c.mb, mt('#5e3a10', 0.85), 0, 0, 2.46, c.z(4.75), 2.3, 0.04, 4.4, 0.01); // груз (щебень)
      for (let sd = -1; sd <= 1; sd += 2) box(c.mb, m.black, 0, sd * 1.0, 1.2, c.z(5.15), 0.55, 0.04, 2.3, 0.01);
      c.axles([{ s: 1.3, x: 1.03, r: 0.53, w: 0.32, steer: true, ar: 0.6, ay: 0.53, hw: cabW / 2 }, { s: 4.49, x: 0.92, r: 0.53, w: 0.3, dual: true, ar: 0.58, hw: 1.24 }, { s: 5.81, x: 0.92, r: 0.53, w: 0.3, dual: true, ar: 0.58, hw: 1.24 }], { rim: 'truck', rimC: '#3e4a36', rimK: 0.5 });
    },
  },
};
// гражданские варианты (тот же кузов)
RECIPES.vestaC = Object.assign({}, RECIPES.vesta, { paint: '#8d939b', pm: 0.55, police: false });
RECIPES.uazC = Object.assign({}, RECIPES.uaz, { paint: '#3d5a3c', police: false });

/**
 * Собрать машину. o: { paint (hex; null - белая краска под цвет экземпляра батча), glass (стёкла отдельным мешем),
 *   police (ливрея и мигалка), driver ('gegich' | 'cop' | 'civ'), packet }
 */
/* этап 5.2: УАЗ-452 «буханка» ОМОН - кабина над мотором, круглые фары, округлая крыша; тёмно-синяя с белой полосой, «люстра» */
RECIPES.omon = {
  L: 4.36, W: 1.94, H: 2.06, paint: '#1d2a47', pr: 0.38, pm: 0.12, pillar: 'paint', police: true,
  build(c, o) {
    const m = c.m, white = mt('#eef0f2', 0.35, 0.1, 0.5);
    c.H = hull(c.mb, c.gb, {
      L: c.L, W: c.W, bot: 0.47, under: 0.03, rb: 0.1, rs: 0.1, rr: 0.26, bulge: 0.02, deck: 0.03, tum: 0.06, hoodCrown: 0.02, roofCrown: 0.06, step: 0.12,
      keys: [[0, 0.98, null, 0.9], [0.05, 1.12, null, 0.96], [0.1, 1.18, 1.22, 0.99], [0.42, 1.24, 1.98, 1], [0.7, 1.25, 2.04, 1], [4.02, 1.25, 2.04, 1], [4.26, 1.25, 1.98, 1], [4.36, 1.22, 1.86, 0.97]],
      botKeys: [[0, 0.56], [0.35, 0.47], [4.0, 0.47], [4.36, 0.56]], arches: [{ s: 0.98, r: 0.45, y: 0.38 }, { s: 3.28, r: 0.45, y: 0.38 }],
      ws: [0.1, 0.42], sw: [0.5, 4.22], pillars: [[1.2, 1.3], [2.25, 2.33], [3.2, 3.28]], rearGlass: true, capRPart: PART.trunk, capRw: 0.8,
      doors: [0.45, 1.22], gaps: [0.45, 1.22, 2.3, 3.2], bands: [{ y0: 0.9, y1: 1.04, m: white, s0: 0.12, s1: 4.3 }], m: Object.assign({}, m),
    });
    const z0 = c.z0, zr = c.z(c.L);
    // решётка-«жабры» и круглые фары
    for (let k = 0; k < 5; k++) box(c.mb, m.grille, 0, 0, 0.74 + k * 0.055, z0 - 0.01, 0.52, 0.026, 0.03, 0.006);
    for (let sd = -1; sd <= 1; sd += 2) {
      c.lamp('hl', sd * 0.62, 0.9, 0.0, 0, 0, { round: 0.095, d: 0.05 });
      c.lamp('turn', sd * 0.82, 0.74, 0.02, 0.05, 0.05, { round: 0.04, d: 0.03, glow: false });
      c.lamp('tl', sd * 0.86, 1.02, c.L + 0.005, 0.08, 0.2, { d: 0.04, bezel: m.gloss });
      box(c.mb, m.black, 0, sd * 0.98, 0.52, c.z(2.2), 0.08, 0.05, 1.7, 0.02); // подножка
    }
    box(c.mb, m.black, PART.bumpF, 0, 0.55, z0 - 0.09, 1.9, 0.16, 0.14, 0.04);
    box(c.mb, m.black, PART.bumpR, 0, 0.56, zr + 0.07, 1.9, 0.14, 0.12, 0.04);
    c.plate(0, 0.55, z0 - 0.17, PI, 1, PART.bumpF);
    c.plate(0, 0.8, zr + 0.01, 0, 1, PART.trunk);
    if (c.gb) box(c.gb, m.glassVC, PART.trunk, 0, 1.55, zr + 0.006, 1.2, 0.36, 0.01, 0.03); else box(c.mb, m.glassVC, PART.trunk, 0, 1.55, zr + 0.006, 1.2, 0.36, 0.01, 0.03);
    c.ex.push([-0.55, 0.45, zr + 0.08]);
    c.mirror(0.5, 1.5, 1.02, m.black, 0.16);
    c.handles([1.1, 2.25], 1.12, m.black); c.wipers(0.14, 1.2, 1.4);
    c.sideDecal('omonW', 2.75, 0.74, 0.86, 0.22); c.sideDecal('polY', 1.75, 1.13, 0.62, 0.12);
    c.lightbar(1.0, 2.04, 1.3);
    c.interior(0.3, 4.2, 0.6, 1.2, 0.82, { driver: o.driver, dash: 0.24, rows: [0.95, 2.6, 3.4], dy: 0.04 });
    c.axles([{ s: 0.98, x: 0.8, r: 0.38, w: 0.24, steer: true, ar: 0.44, ay: 0.38 }, { s: 3.28, x: 0.8, r: 0.38, w: 0.24, ar: 0.44, ay: 0.38 }], { rim: 'truck', rimC: '#5a5f66', rimK: 0.5 });
  },
};

export function buildVehicle(type, o) {
  const R = RECIPES[type] || RECIPES.zhiga;
  o = Object.assign({ police: R.police !== undefined ? R.police : (type === 'vesta' || type === 'uaz') }, o || {});
  if (R.police === false) o.police = false;
  decalAtlas();
  Q.lite = !!o.lite;
  try {
    const c = new Ctx(type, R, o);
    if (o.lite) o.driver = null;
    R.build(c, o);
    if (o.rack && type !== 'zhiga') c.roofRack(o.rack); // этап 5.3
    if (o.sticker) c.stickers(o.sticker);
    return c.result();
  } finally { Q.lite = false; }
}
