// Пресеты качества, автоопределение по устройству и динамическое разрешение.
// Выбор хранится в localStorage ('gegich_quality'): { id, auto }.

export const ORDER = ['low', 'medium', 'high', 'ultra'];

export const PRESETS = {
  // pbr: физические материалы (иначе Ламберт); post: 0 - без пост-обработки, 1..3 - уровни; bloomRes - разрешение bloom;
  // aaMode: сглаживание в пост-обработке; msaa: сэмплы MSAA в буфере сцены (только Ультра)
  low: { peds: 12, name: 'Низко', dpr: 1, aa: false, shadows: false, shadowMap: 512, outline: false, fogFar: 240, traffic: 10, particles: 0.4, minScale: 0.6, pbr: false, post: 0, bloomRes: 0, bloomK: 0, aaMode: 'none', msaa: 0, clearcoat: false, envK: 0 },
  medium: { peds: 22, name: 'Средне', dpr: 1.25, aa: false, shadows: true, shadowMap: 1024, outline: false, fogFar: 320, traffic: 20, particles: 0.7, minScale: 0.7, pbr: true, post: 1, bloomRes: 0.4, bloomK: 1.0, aaMode: 'fxaa', msaa: 0, clearcoat: false, envK: 1 },
  high: { peds: 36, name: 'Высоко', dpr: 1.5, aa: false, shadows: true, shadowMap: 2048, outline: false, fogFar: 430, traffic: 32, particles: 1, minScale: 0.75, pbr: true, post: 2, bloomRes: 0.5, bloomK: 1.15, aaMode: 'smaa', msaa: 0, clearcoat: true, envK: 1 },
  ultra: { peds: 72, name: 'Ультра', dpr: 2, aa: false, shadows: true, shadowMap: 4096, outline: false, fogFar: 900, traffic: 46, particles: 1, minScale: 1, pbr: true, post: 3, bloomRes: 0.75, bloomK: 1.2, aaMode: 'smaa', msaa: 4, clearcoat: true, envK: 1, detailShadows: true },
};

// 11 (оптимизация): поправки телефонных пресетов - телефон греется и подтормаживает, а на маленьком экране разница почти не видна.
// Компьютер (и «Ультра», и «Высоко» на слабой Intel) их не получает. mirror - планарные отражения (вторая отрисовка сцены),
// ao - затенение углов N8AO, rays - выборки лучей солнца, skin - карта пор кожи, aaMode - сглаживание (FXAA дешевле SMAA).
const MOBILE = {
  high: { mirror: false, ao: false, rays: 12, aaMode: 'fxaa', skin: 1024 },
  medium: { rays: 10, skin: 1024 },
  low: {},
};

const KEY = 'gegich_quality';

/** Текущее состояние: выбранный пресет, авто ли он, масштаб разрешения, модель GPU. */
export const Q = { id: 'high', auto: true, p: PRESETS.high, scale: 1, gpu: '', reason: '', showFps: false, desktop: false };

function read() {
  try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; }
}
export function save() {
  try { localStorage.setItem(KEY, JSON.stringify({ id: Q.id, auto: Q.auto, showFps: Q.showFps })); } catch (e) { /* приватный режим */ }
}

/** Строка GPU через временный WebGL-контекст (до создания основного рендера). */
function gpuString() {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    if (!gl) return '';
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const s = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
    const lose = gl.getExtension('WEBGL_lose_context');
    if (lose) lose.loseContext();
    return String(s || '');
  } catch (e) {
    return '';
  }
}

function cap(id, max) { return ORDER.indexOf(id) > ORDER.indexOf(max) ? max : id; }

/** Угадываем пресет по устройству. Потом его поправит замер FPS (см. watch). */
export function detect() {
  const ua = navigator.userAgent;
  const g = (Q.gpu = gpuString()).toLowerCase();
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const android = /Android/.test(ua);
  const mobile = ios || android || /Mobi/.test(ua);
  const mem = navigator.deviceMemory || 0;
  let id = 'medium', why = 'по умолчанию';
  Q.desktop = !mobile;
  if (!mobile) {
    // 9.4: игра делается под компьютер - на нём сразу максимум; слабая встроенная Intel HD/UHD - «Высоко» (разрешение подстроится само)
    if (/swiftshader|llvmpipe|software|basic render/.test(g)) { id = /debug/.test(location.hash) ? 'high' : 'low'; why = 'видеокарта не включилась (программная отрисовка)'; }
    else if (/intel/.test(g) && !/iris|arc/.test(g)) { id = 'high'; why = 'компьютер, Intel HD/UHD'; }
    else { id = 'ultra'; why = 'компьютер'; }
  } else if (ios) {
    id = Math.min(screen.width, screen.height) <= 375 ? 'medium' : 'high';
    why = 'iPhone/iPad';
  } else {
    const adreno = g.match(/adreno[^\d]*(\d{3})/);
    const mali = g.match(/mali-?g(\d+)/);
    if (adreno) { const n = +adreno[1]; id = n >= 730 ? 'high' : n >= 610 ? 'medium' : 'low'; why = 'Adreno ' + n; }
    else if (/immortalis|xclipse/.test(g)) { id = 'high'; why = 'флагманский GPU'; }
    else if (mali) { const n = +mali[1]; id = n >= 710 || (n >= 76 && n < 100) ? 'medium' : 'low'; why = 'Mali-G' + n; }
    else if (/powervr/.test(g)) { id = 'low'; why = 'PowerVR'; }
    else { id = 'medium'; why = 'Android'; }
  }
  if (mobile && mem && mem <= 3) { id = cap(id, 'low'); why += ', мало памяти'; }
  else if (mobile && mem && mem <= 4) { id = cap(id, 'medium'); why += ', 4 ГБ памяти'; }
  Q.reason = why;
  return id;
}

/** Вызвать один раз до создания рендера. */
export function init() {
  const s = read();
  const auto = detect();
  if (!Q.desktop) for (const k in MOBILE) Object.assign(PRESETS[k], MOBILE[k]); // 11: телефонные поправки
  if (s && s.auto === false && ORDER.includes(s.id)) { Q.id = s.id; Q.auto = false; }
  else {
    Q.auto = true; Q.id = auto;
    // если авто-режим раньше понизил пресет из-за FPS - помним это
    if (!Q.desktop && s && ORDER.includes(s.id) && ORDER.indexOf(s.id) < ORDER.indexOf(auto) && !(s.t && Date.now() - s.t > 3 * 864e5)) Q.id = s.id; // на ПК каждый запуск - с максимума; 11: на телефоне понижение помним 3 дня (перегрев бывает разовым)
    if (Q.desktop && ORDER.indexOf(Q.id) < ORDER.indexOf('high')) Q.id = 'high'; // 9.4: на ПК старое понижение до «Средне»/«Низко» не держим
  }
  const m = location.hash.match(/[#&]q=(low|medium|high|ultra)/);
  if (m) { Q.id = m[1]; Q.auto = false; }
  Q.showFps = !!(s && s.showFps) || /debug/.test(location.hash);
  Q.p = PRESETS[Q.id];
  return Q;
}

export function setPreset(id, auto) {
  Q.auto = !!auto;
  Q.id = auto ? detect() : id;
  Q.p = PRESETS[Q.id];
  Q.scale = 1;
  save();
}

/** Базовый devicePixelRatio для пресета (без динамического масштаба). */
export function baseDpr() { return Math.min(window.devicePixelRatio || 1, Q.p.dpr); }

/** 11: потолок кадров в секунду. Телефон - не выше 60 (экраны 90-120 Гц иначе рисуют вдвое больше и греются), с экономией
 * батареи - 30 (ровно каждый второй кадр экрана). Компьютер - без потолка (экономия - только если включить вручную). */
export function fpsCap(saver) { return saver ? 30 : (Q.desktop ? 0 : 60); }
/** 11: нижний предел динамического разрешения: на телефоне ниже (мелкие пиксели - на маленьком экране почти незаметно) */
function minScale() { return Q.desktop ? Q.p.minScale : Math.min(Q.p.minScale, 0.6); }

/* ---------- динамическое разрешение и сторож FPS ---------- */
const W = { acc: 0, n: 0, t: 0, slowT: 0, lowWin: 0, fpsAcc: 0, fpsN: 0, fpsT: 0, fps: 0 };

/**
 * Каждый кадр. dt - секунды, active - идёт ли гонка (менять разрешение только в ней).
 * onScale(newScale) - когда надо поменять разрешение, onLower(newId) - когда авто-режим понизил пресет.
 */
export function watch(dt, active, onScale, onLower, cap) {
  const tf = cap || 60; // 11: пороги - от целевой частоты (с потолком 30 кадр в 33 мс - норма, а не тормоза)
  if (!(dt > 0) || dt > 2) return;
  W.fpsAcc += dt; W.fpsN++;
  if (W.fpsAcc >= 0.5) { W.fps = W.fpsN / W.fpsAcc; W.fpsAcc = 0; W.fpsN = 0; }
  if (!active || dt > 0.25) { if (!active) { W.acc = 0; W.n = 0; W.t = 0; } return; }
  W.acc += dt; W.n++; W.t += dt;
  if (W.t < 1) return;
  const avg = W.acc / W.n; W.acc = 0; W.n = 0; W.t = 0;
  W.since = (W.since || 0) + 1;
  let s = Q.scale;
  // смена разрешения пересоздаёт буфер кадра - не чаще раза в 3 секунды
  const ms = minScale();
  if (avg > 1 / (tf * 0.833)) { if (W.since >= 3) s = Math.max(ms, s - 0.1); W.slowT = 0; }
  else if (avg < 1 / (tf * 0.967)) { W.slowT += 1; if (W.slowT >= 4) { s = Math.min(1, s + 0.05); W.slowT = 0; } }
  if (s !== Q.scale) { Q.scale = s; W.since = 0; onScale(s); }
  // упёрлись в минимум разрешения и всё равно < 2/3 целевой частоты (40 из 60) 6 секунд подряд - понижаем пресет
  if (Q.auto && Q.scale <= ms + 1e-6 && avg > 1 / (tf * 0.667)) {
    W.lowWin++;
    if (W.lowWin >= 6) {
      W.lowWin = 0;
      const i = ORDER.indexOf(Q.id);
      if (i > (Q.desktop ? ORDER.indexOf('high') : 0)) { // 9.4: на ПК ниже «Высоко» не опускаем
        Q.id = ORDER[i - 1]; Q.p = PRESETS[Q.id]; Q.scale = 1;
        try { localStorage.setItem(KEY, JSON.stringify({ id: Q.id, auto: true, showFps: Q.showFps, t: Date.now() })); } catch (e) { /* */ }
        onLower(Q.id);
      }
    }
  } else W.lowWin = 0;
}
export function fps() { return W.fps; }
