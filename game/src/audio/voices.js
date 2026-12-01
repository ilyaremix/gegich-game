// Голоса друзей (этап 5.4): если для фразы есть запись src/assets/voice/<id>.(mp3|ogg|m4a|webm|wav), играем её вместо
// синтеза речи (в WebView Telegram синтез часто без русского голоса). id - кто + номер фразы в его списке: vasya_01, dps_03.
// Записей нет - всё как раньше (синтез). Список фраз для записи - voiceList() (docs/voices.md).
// Записи с телефона подходят как есть: тишина по краям обрезается, громкость выравнивается, у фраз с fx 'mega' (ДПС) -
// звук мегафона. Запись не декодируется (формат не поддерживается браузером) - фразу говорит синтез.
const FILES = import.meta.glob('../assets/voice/*.{mp3,ogg,m4a,webm,wav}', { eager: true, query: '?url', import: 'default' });
const URL_BY_ID = {}, ID_BY_URL = {};
for (const k in FILES) { const id = k.split('/').pop().replace(/\.[^.]+$/, ''); URL_BY_ID[id] = FILES[k]; ID_BY_URL[FILES[k]] = id; }
const ID_BY_TEXT = {}, LIST = [], NUM = {}, FX = {};

/** зарегистрировать фразы: who - кто говорит (латиницей), lines - фразы по порядку, fx - обработка записи ('mega' - мегафон) */
export function voiceRegister(who, lines, label, fx) {
  lines.forEach(function (t) {
    if (ID_BY_TEXT[t]) return;
    NUM[who] = (NUM[who] || 0) + 1; const id = who + '_' + String(NUM[who]).padStart(2, '0');
    ID_BY_TEXT[t] = id; if (fx) FX[id] = fx; LIST.push({ id: id, who: label || who, text: t, has: !!URL_BY_ID[id] });
  });
}
export function voiceUrl(text) { const id = ID_BY_TEXT[text]; return id ? URL_BY_ID[id] || null : null; }
export function voiceFx(text) { const id = ID_BY_TEXT[text]; return (id && FX[id]) || null; }
export function voiceList() { return LIST.slice(); }
export function voiceFiles() { return Object.keys(URL_BY_ID).length; }

/** где в записи речь и насколько её усилить: огибающая окнами по 20 мс, речь - окна громче -20 дБ от самого громкого,
 *  запас 80 мс до и 150 мс после; средняя громкость речи -> 0,09 RMS, пики не выше 0,95. Возвращает { t0, dur, k } */
export function voiceTrim(b) {
  const sr = b.sampleRate, n = b.length, C = b.numberOfChannels, W = Math.max(1, Math.round(sr * 0.02)), nw = Math.ceil(n / W);
  const ch = []; for (let c = 0; c < C; c++) ch.push(b.getChannelData(c));
  const e = new Float32Array(nw); let peak = 0, emax = 0;
  for (let w = 0; w < nw; w++) {
    const a = w * W, z = Math.min(n, a + W); let s = 0;
    for (let c = 0; c < C; c++) { const d = ch[c]; for (let i = a; i < z; i++) { const v = d[i]; s += v * v; if (v > peak) peak = v; else if (-v > peak) peak = -v; } }
    e[w] = Math.sqrt(s / ((z - a) * C)); if (e[w] > emax) emax = e[w];
  }
  if (emax < 1e-4) return { t0: 0, dur: b.duration, k: 1 }; // тишина - играем как есть
  const thr = emax * 0.1; let w0 = 0, w1 = nw - 1;
  while (w0 < nw && e[w0] < thr) w0++;
  while (w1 > w0 && e[w1] < thr) w1--;
  let s2 = 0, m = 0; for (let w = w0; w <= w1; w++) if (e[w] >= thr) { s2 += e[w] * e[w]; m++; }
  const rms = Math.sqrt(s2 / Math.max(1, m));
  const t0 = Math.max(0, w0 * W / sr - 0.08), t1 = Math.min(b.duration, (w1 + 1) * W / sr + 0.15);
  return { t0: t0, dur: t1 - t0, k: Math.min(Math.max(0.09 / rms, 0.25), 8, 0.95 / Math.max(peak, 1e-4)) };
}

/* мегафон: полоса 450-3600 Гц с горбом на 1,7 кГц и мягкий перегруз */
let CURVE = null;
function megaCurve() { const N = 1024, c = new Float32Array(N), d = Math.tanh(3); for (let i = 0; i < N; i++) c[i] = Math.tanh(3 * (i / (N - 1) * 2 - 1)) / d; return c; }
function megaChain(ctx, input, out) {
  const hp = ctx.createBiquadFilter(), pk = ctx.createBiquadFilter(), pre = ctx.createGain(), ws = ctx.createWaveShaper(), lp = ctx.createBiquadFilter(), post = ctx.createGain();
  hp.type = 'highpass'; hp.frequency.value = 450; hp.Q.value = 0.8;
  pk.type = 'peaking'; pk.frequency.value = 1700; pk.Q.value = 1.1; pk.gain.value = 6;
  pre.gain.value = 2.4; ws.curve = CURVE || (CURVE = megaCurve()); ws.oversample = '2x';
  lp.type = 'lowpass'; lp.frequency.value = 3600; lp.Q.value = 0.8; post.gain.value = 0.32;
  input.connect(hp); hp.connect(pk); pk.connect(pre); pre.connect(ws); ws.connect(lp); lp.connect(post); post.connect(out);
}

/** цепочка проигрывания записи b (m - результат voiceTrim): источник -> громкость -> обработка -> dest; источник не запущен */
export function voiceChain(ctx, dest, b, m, vol, rate, fx) {
  const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.playbackRate.value = rate || 1; g.gain.value = vol * m.k;
  s.connect(g); if (fx === 'mega') megaChain(ctx, g, dest); else g.connect(dest);
  return s;
}

/* проигрывание через Web Audio: буферы кешируются, новая фраза обрывает прошлую (как speechSynthesis.cancel).
   false - записи не будет (не декодировалась), пусть говорит синтез */
const BUF = {}; let cur = null, last = null;
export function voicePlay(ctx, dest, url, vol, rate, fx) {
  const go = function (E) {
    try { if (cur) cur.stop(); } catch (e) { /* уже закончилась */ }
    const s = voiceChain(ctx, dest, E.b, E.m, vol, rate, fx); s.start(0, E.m.t0, E.m.dur); cur = s;
    last = { id: ID_BY_URL[url] || null, len: E.b.duration, t0: E.m.t0, dur: E.m.dur, k: E.m.k, fx: fx || null, n: (last ? last.n : 0) + 1 };
  };
  const E = BUF[url];
  if (E === null) return false;
  if (E) { if (E !== 'wait') go(E); return true; }
  BUF[url] = 'wait';
  fetch(url).then(function (r) { return r.arrayBuffer(); }).then(function (a) { return ctx.decodeAudioData(a); })
    .then(function (b) { BUF[url] = { b: b, m: voiceTrim(b) }; go(BUF[url]); }).catch(function () { BUF[url] = null; });
  return true;
}
/** последняя сыгранная запись (для тестов): { id, len, t0, dur, k, fx, n } */
export function voiceLast() { return last; }
/** состояние записи по id (для тестов): 'wait' | 'ok' | 'fail' | null (ещё не играла) */
export function voiceState(id) { const u = URL_BY_ID[id], E = u && BUF[u]; return E === undefined || !u ? null : E === null ? 'fail' : E === 'wait' ? 'wait' : 'ok'; }
/** декодированная запись по id (для тестов): { b, m } или null */
export function voiceBuf(id) { const u = URL_BY_ID[id], E = u && BUF[u]; return E && E !== 'wait' ? E : null; }
