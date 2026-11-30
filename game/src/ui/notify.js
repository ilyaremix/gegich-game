// Надписи во время гонки. Центр экрана - для дороги, всё мелкое - по краям:
//  - лента событий слева сверху: до 3 строк, 2,5 с, повторы склеиваются в «×2»;
//  - штамп под табло: только важное, один за раз;
//  - состояния (буст, тазер, глюки...) рисует HUD у спидометра;
//  - фразы персонажей - облачком над тем, кто говорит.
// Настройка «подсказки»: all - всё, imp - только штампы, off - ничего.
import { P } from '../core/prefs.js';

// старые цвета тостов -> палитра «Протокола»
const MAP = {
  '#9be564': '#12A150', '#7bdff2': '#2453FF', '#5cc8ff': '#2453FF', '#ff5a5f': '#D9261C', '#ff2030': '#D9261C',
  '#ffd23f': '#FFD400', '#ffb020': '#FFD400', '#ff8c42': '#FF8A1F', '#ff6a3d': '#FF8A1F', '#ff4fd8': '#E040A0',
  '#c77dff': '#9B5CFF', '#c8b6ff': '#9B5CFF', '#aab0bc': '#8a8578', '#d6d9e0': '#8a8578', '#c8a070': '#B08850', '#9fc6ff': '#2453FF',
};
export function tone(c) { return MAP[(c || '').toLowerCase()] || c || '#FFD400'; }

let EMO = null;
try { EMO = new RegExp('[\\p{Extended_Pictographic}\\u{FE0F}\\u{200D}]', 'gu'); } catch (e) { EMO = null; }
export function clean(s) {
  s = String(s == null ? '' : s);
  if (EMO) s = s.replace(EMO, '');
  return s.replace(/\s+/g, ' ').replace(/\s+([!?.,)])/g, '$1').trim();
}

let feedEl = null, stampEl = null;
const items = [];
const queue = [];
let stampBusy = false, stampT = 0;

export function bind(feed, stamp) { feedEl = feed; stampEl = stamp; }

export function clear() {
  items.splice(0).forEach(function (it) { clearTimeout(it.tm); if (it.el.parentNode) it.el.parentNode.removeChild(it.el); });
  queue.length = 0; stampBusy = false; clearTimeout(stampT);
  if (stampEl) { stampEl.className = 'h-stamp'; stampEl.textContent = ''; }
}

function drop(it) {
  const i = items.indexOf(it); if (i >= 0) items.splice(i, 1);
  clearTimeout(it.tm);
  it.el.classList.add('out');
  setTimeout(function () { if (it.el.parentNode) it.el.parentNode.removeChild(it.el); }, 260);
}

// мелкое событие в ленту
export function feed(text, color, ttl) {
  if (!feedEl || P.hints !== 'all') return;
  text = clean(text); if (!text) return;
  ttl = ttl || 2500;
  const ex = items.filter(function (it) { return it.text === text; })[0];
  if (ex) {
    ex.n++; ex.cnt.textContent = '×' + ex.n; ex.el.classList.remove('bump'); void ex.el.offsetWidth; ex.el.classList.add('bump');
    clearTimeout(ex.tm); ex.tm = setTimeout(function () { drop(ex); }, ttl);
    return;
  }
  const el = document.createElement('span'); el.className = 'dy fd'; el.style.borderLeftColor = tone(color);
  if ((color || '').toLowerCase() === '#aab0bc') el.classList.add('dim');
  const tx = document.createElement('span'); tx.textContent = text; el.appendChild(tx);
  const cnt = document.createElement('em'); el.appendChild(cnt);
  feedEl.appendChild(el);
  const it = { text: text, el: el, cnt: cnt, n: 1, tm: 0 };
  it.tm = setTimeout(function () { drop(it); }, ttl);
  items.push(it);
  while (items.length > 3) drop(items[0]);
}

function nextStamp() {
  if (!stampEl || !queue.length) { stampBusy = false; return; }
  stampBusy = true;
  const s = queue.shift();
  stampEl.textContent = s.text; stampEl.style.color = stampEl.style.borderColor = s.color;
  stampEl.className = 'h-stamp'; void stampEl.offsetWidth; stampEl.className = 'h-stamp on' + (s.big ? ' big' : '');
  stampT = setTimeout(function () { stampEl.className = 'h-stamp'; setTimeout(nextStamp, 160); }, s.ms);
}

// важное событие - штамп под табло (big - итог гонки, показывается всегда)
export function stamp(text, color, opt) {
  opt = opt || {};
  if (!stampEl || (P.hints === 'off' && !opt.big)) return;
  text = clean(text); if (!text) return;
  if (queue.some(function (q) { return q.text === text; })) return;
  if (opt.big) { queue.length = 0; clearTimeout(stampT); stampBusy = false; }
  queue.push({ text: text, color: tone(color || '#D9261C'), ms: opt.ms || 1600, big: !!opt.big });
  while (queue.length > 2) queue.shift();
  if (!stampBusy) nextStamp();
}
