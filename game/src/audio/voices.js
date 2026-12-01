// Голоса друзей (этап 5.4): если для фразы есть запись src/assets/voice/<id>.(mp3|ogg|m4a|webm|wav), играем её вместо
// синтеза речи (в WebView Telegram синтез часто без русского голоса). id - кто + номер фразы в его списке: vasya_01, dps_03.
// Записей нет - всё как раньше (синтез). Список фраз для записи - voiceList() (docs/voices.md).
const FILES = import.meta.glob('../assets/voice/*.{mp3,ogg,m4a,webm,wav}', { eager: true, query: '?url', import: 'default' });
const URL_BY_ID = {};
for (const k in FILES) URL_BY_ID[k.split('/').pop().replace(/\.[^.]+$/, '')] = FILES[k];
const ID_BY_TEXT = {}, LIST = [], NUM = {};

/** зарегистрировать фразы: who - кто говорит (латиницей), lines - фразы по порядку */
export function voiceRegister(who, lines, label) {
  lines.forEach(function (t) {
    if (ID_BY_TEXT[t]) return;
    NUM[who] = (NUM[who] || 0) + 1; const id = who + '_' + String(NUM[who]).padStart(2, '0');
    ID_BY_TEXT[t] = id; LIST.push({ id: id, who: label || who, text: t, has: !!URL_BY_ID[id] });
  });
}
export function voiceUrl(text) { const id = ID_BY_TEXT[text]; return id ? URL_BY_ID[id] || null : null; }
export function voiceList() { return LIST.slice(); }
export function voiceFiles() { return Object.keys(URL_BY_ID).length; }

/* проигрывание через Web Audio: буферы кешируются, новая фраза обрывает прошлую (как speechSynthesis.cancel) */
const BUF = {}; let cur = null;
export function voicePlay(ctx, dest, url, vol, rate) {
  const go = function (b) {
    try { if (cur) cur.stop(); } catch (e) { /* уже закончилась */ }
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.playbackRate.value = rate || 1; g.gain.value = vol;
    s.connect(g); g.connect(dest); s.start(); cur = s;
  };
  if (BUF[url]) { if (BUF[url] !== 'wait') go(BUF[url]); return true; }
  BUF[url] = 'wait';
  fetch(url).then(function (r) { return r.arrayBuffer(); }).then(function (a) { return ctx.decodeAudioData(a); }).then(function (b) { BUF[url] = b; go(b); }).catch(function () { BUF[url] = null; });
  return true;
}
