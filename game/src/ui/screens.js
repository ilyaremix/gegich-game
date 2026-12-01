// Экраны вне гонки в стиле «Протокол»: загрузка, меню, гараж, задания, настройки (часть
// про подсказки/звук/управление), итог гонки, «поделиться». Сетевую и игровую логику
// не трогает - её дёргает legacy/game.js.
import { P, set as setPref } from '../core/prefs.js';
import { PROF, level, rub, daily, name } from './profile.js';
import { TIPS } from './flavor.js';
import { VEH, GARAGE } from '../vehicles/specs.js';

const $ = function (id) { return document.getElementById(id); };
function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

/* ---------- загрузка ---------- */
const LSTEPS = ['code', 'city', 'world', 'cars', 'people', 'gpu'];
export const Load = {
  set: function (k, st) {
    const el = document.querySelector('.ld-ln[data-s="' + k + '"]'); if (!el) return;
    el.className = 'ld-ln ' + st;
    el.querySelector('em').textContent = st === 'ok' ? 'готово' : (st === 'run' ? 'в работе…' : 'в очереди');
    const ok = document.querySelectorAll('.ld-ln.ok').length, run = document.querySelectorAll('.ld-ln.run').length;
    this.pct(Math.min(100, (ok + run * 0.4) / LSTEPS.length * 100));
  },
  pct: function (p) { const b = $('ldBar'), t = $('ldPct'); if (b) b.style.width = Math.max(5, p) + '%'; if (t) t.textContent = Math.round(Math.max(5, p)) + '%'; },
  tip: function () { const t = $('ldTip'); if (t) t.textContent = TIPS[Math.floor(Math.random() * TIPS.length)]; },
  done: function (cb) {
    LSTEPS.forEach(function (k) { Load.set(k, 'ok'); });
    const st = $('ldStamp'), el = $('loading'); if (st) st.classList.add('on');
    setTimeout(function () { if (el) el.classList.add('done'); setTimeout(function () { if (el) el.classList.add('hidden'); if (cb) cb(); }, 380); }, 420);
  },
};

/* ---------- меню ---------- */
export function menuRefresh() {
  const lv = level(PROF.xp), d = daily(), done = d.filter(function (x) { return x.done; }).length;
  const pass = $('mnPass'); if (pass) pass.textContent = 'ПРОПУСК: ' + name() + ' · ур. ' + lv.lvl;
  const cash = $('mnCash'); if (cash) cash.textContent = rub(PROF.money);
  const tc = $('tasksCnt'); if (tc) tc.textContent = done + '/' + d.length;
  const cur = d.filter(function (x) { return !x.done; })[0], note = $('mnDaily');
  if (note) {
    if (cur) {
      const n = Math.min(cur.n, 10), f = Math.round(cur.p / cur.n * n);
      let bars = ''; for (let i = 0; i < n; i++) bars += '<i' + (i < f ? ' class="x"' : '') + '></i>';
      note.className = 'mn-note';
      note.innerHTML = '<div class="nh">ЗАДАНИЕ ДНЯ · +' + esc(rub(cur.pay)) + '</div><div class="nt">' + esc(cur.text) + '</div><div class="nb">' + bars + '</div>';
    } else {
      note.className = 'mn-note done';
      note.innerHTML = '<div class="nh">ЗАДАНИЯ ДНЯ · ВСЁ</div><div class="nt">Все три сделаны. Новые - завтра</div>';
    }
  }
}

/* ---------- задания ---------- */
export function tasksRender(rec) {
  const d = daily();
  $('tasksList').innerHTML = d.map(function (x) {
    return '<div class="tk' + (x.done ? ' done' : '') + '"><div class="tk-h"><span class="tk-t">' + esc(x.text) + '</span><span class="tk-p">' + (x.done ? 'ГОТОВО' : x.p + '/' + x.n) + ' · +' + esc(rub(x.pay)) + '</span></div>'
      + '<div class="tk-b"><i style="width:' + Math.round(x.p / x.n * 100) + '%"></i></div></div>';
  }).join('');
  const lv = level(PROF.xp);
  $('tasksRec').innerHTML = 'уровень ' + lv.lvl + ' · опыт ' + lv.cur + '/' + lv.need + '<br>гонок ' + PROF.races + ' · побед ' + PROF.wins + '<br>'
    + 'за Жигу: ' + (rec.gW || 0) + ' побед / ' + (rec.gL || 0) + ' пораж.<br>за полицию: ' + (rec.cW || 0) + ' / ' + (rec.cL || 0);
}

/* ---------- гараж: все машины игры на круге (этап 3); своя - Жига, остальные угоняются в гонке ---------- */
let garSel = 'zhiga', garTab = 'up';
const GAR_WHERE = { vesta: 'Патрульная машина: на ней ездит полиция', uaz: 'Патрульный УАЗ: второй экипаж ДПС', omon: 'ОМОН на «буханке»: приезжает за Жигой на пять звёзд в «Свободном городе»', paz: 'Ходит по маршруту - угони на остановке', kamaz: 'Едет по делам - угони, если догонишь', gazel: 'Грузоперевозки: в потоке и на парковках' };
export function garageRender(spec) {
  $('garCash').textContent = rub(PROF.money);
  $('garList').innerHTML = GARAGE.map(function (id) {
    const c = VEH[id], mine = id === 'zhiga';
    return '<button type="button" class="gtag' + (id === garSel ? ' on' : '') + (mine ? '' : ' lock') + '" data-car="' + id + '"><span>' + esc(c.name)
      + '<small>' + esc(c.note || '') + '</small></span><span' + (mine ? ' class="hw"' : '') + '>' + (mine ? 'моя' : '') + '</span></button>';
  }).join('');
  Array.prototype.forEach.call($('garList').children, function (b) { b.addEventListener('click', function () { garSel = b.getAttribute('data-car'); garageRender(spec); if (garageRender.onSel) garageRender.onSel(garSel); }); });
  document.querySelectorAll('#garage .tabs button').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-tab') === garTab); });
  const car = VEH[garSel] || VEH.zhiga, mine = garSel === 'zhiga', sp = garageRender.specOf ? garageRender.specOf(garSel) : spec;
  function bars(v) { let h = '<span class="bk">'; for (let i = 0; i < 5; i++) h += '<i' + (i < v ? ' class="x"' : '') + '></i>'; return h + '</span>'; }
  let body = '<div class="tp-h"><span class="hd">ТЕХПАСПОРТ</span><span class="mono">' + esc(car.cls) + '</span></div>';
  body += '<div class="slr"><span>Скорость</span>' + bars(sp.sp) + '<span>' + sp.kmh + ' км/ч</span></div>'
    + '<div class="slr"><span>Разгон</span>' + bars(sp.acc) + '<span>' + (sp.hp ? sp.hp + ' л.с.' : '') + '</span></div>'
    + '<div class="slr"><span>Управление</span>' + bars(sp.turn) + '<span></span></div>'
    + '<div class="slr"><span>Прочность</span>' + bars(sp.arm) + '<span>' + (sp.kg ? sp.kg + ' кг' : '') + '</span></div>';
  body += '<div class="gar-sep"></div>';
  if (mine) {
    if (garTab === 'up') body += ['Мотор', 'Шины', 'Броня', 'Нитро'].map(function (n) { return '<div class="slr"><span>' + n + '</span><span class="mono">0/5</span><span></span></div>'; }).join('');
    else body += '<div class="slr"><span>' + (garTab === 'paint' ? 'Цвет' : 'Наклейки') + '</span><span class="mono">' + (garTab === 'paint' ? 'вишнёвый' : 'нет') + '</span><span></span></div>';
    body += '<div class="gar-soon">Прокачка и покраска - <b>в следующем обновлении</b>. Деньги за гонки уже копятся</div>';
  } else body += '<div class="gar-soon">' + esc(GAR_WHERE[garSel] || 'Угоняется в гонке: выйди из Жиги рядом и садись') + '. Своей станет - <b>в следующем обновлении</b></div>';
  $('garBody').innerHTML = body;
}
export function garageSel() { return garSel; }
document.querySelectorAll('#garage .tabs button').forEach(function (b) { b.addEventListener('click', function () { garTab = b.getAttribute('data-tab'); garageRender(garageRender._spec); }); });

/* ---------- настройки: подсказки, звук, управление ---------- */
let setHooks = {};
export function settingsBind(hooks) {
  setHooks = hooks || {};
  function slider(id, key) {
    const el = $(id), n = $(id + 'N');
    el.addEventListener('input', function () { const v = (+el.value) / 100; n.textContent = el.value + '%'; setPref(key, v); if (setHooks.volume) setHooks.volume(); });
  }
  slider('vMusic', 'music'); slider('vSfx', 'sfx'); slider('vVoice', 'voice');
  $('cAutogas').addEventListener('change', function () { setPref('autogas', $('cAutogas').checked); });
  $('cVibro').addEventListener('change', function () { setPref('vibro', $('cVibro').checked); });
  $('cCine').addEventListener('change', function () { setPref('cine', $('cCine').checked); });
  $('cShake').addEventListener('change', function () { setPref('shake', $('cShake').checked); });
  $('cTilt').addEventListener('change', function () {
    const on = $('cTilt').checked;
    if (!on) { setPref('tilt', false); return; }
    if (setHooks.tilt) setHooks.tilt(function (ok) { setPref('tilt', ok); $('cTilt').checked = ok; settingsRender(); });
    else setPref('tilt', true);
  });
  Array.prototype.forEach.call($('hintBtns').querySelectorAll('[data-h]'), function (b) {
    b.addEventListener('click', function () { setPref('hints', b.getAttribute('data-h')); settingsRender(); });
  });
}
export function settingsRender() {
  [['vMusic', 'music'], ['vSfx', 'sfx'], ['vVoice', 'voice']].forEach(function (a) { const v = Math.round(P[a[1]] * 100); $(a[0]).value = v; $(a[0] + 'N').textContent = v + '%'; });
  $('cAutogas').checked = !!P.autogas; $('cVibro').checked = !!P.vibro; $('cTilt').checked = !!P.tilt; $('cCine').checked = P.cine !== false; $('cShake').checked = P.shake !== false;
  const touch = document.body.classList.contains('touch');
  $('cAutogas').parentNode.classList.toggle('off', !touch); $('cTilt').parentNode.classList.toggle('off', !touch);
  Array.prototype.forEach.call($('hintBtns').querySelectorAll('[data-h]'), function (b) { b.classList.toggle('on', b.getAttribute('data-h') === P.hints); });
  $('hintNote').textContent = { all: 'мелочь - в ленту слева', imp: 'только штампы под табло', off: 'никаких надписей' }[P.hints];
  document.body.classList.toggle('hints-off', P.hints === 'off');
}

/* ---------- итог гонки ---------- */
export function resultsFill(o) {
  const t = $('vsTitle');
  t.textContent = o.verdict; t.className = 'hd res-stamp' + (o.win ? '' : ' lose');
  t.style.animation = 'none'; void t.offsetWidth; t.style.animation = '';
  $('vsRole').textContent = o.who;
  $('vsSub').textContent = o.sub;
  $('resMoney').textContent = '+' + rub(o.money);
  $('resXp').textContent = '+' + o.xp + ' ОПЫТА';
  $('resLvl').textContent = 'уровень ' + o.lvl.lvl + (o.up ? ' - новый!' : '');
  $('resNext').textContent = 'до ' + (o.lvl.lvl + 1) + '-го: ' + (o.lvl.need - o.lvl.cur) + ' опыта';
  const f = $('resLvlF'); f.style.transition = 'none'; f.style.width = '0'; void f.offsetWidth; f.style.transition = ''; f.style.width = Math.round(o.lvl.cur / o.lvl.need * 100) + '%';
  $('resDaily').innerHTML = (o.daily || []).map(function (d) { return '<span>задание дня: ' + esc(d.text) + ' · +' + esc(rub(d.pay)) + '</span>'; }).join('');
  $('vsRec').innerHTML = o.lines.map(function (l) { return '<div class="ln"><span>' + esc(l[0]) + '</span><i></i><span>' + esc(l[1]) + '</span></div>'; }).join('');
  $('resPlayers').innerHTML = o.players.map(function (p) {
    return '<div class="ln"><span class="' + (p.g ? 'g' : 'c') + '">' + (p.g ? 'ЖИГА' : 'КОП') + '</span><span class="nm">' + esc(p.nick) + '</span><i></i><span>' + esc(p.note) + '</span></div>';
  }).join('');
  $('resCase').textContent = o.caseLine;
}

/* ---------- поделиться ---------- */
export const BOT_URL = 'https://t.me/ilyaremix_menu_bot';
export function share(text, url) {
  url = url || BOT_URL;
  const tg = window.Telegram && window.Telegram.WebApp;
  const link = 'https://t.me/share/url?url=' + encodeURIComponent(url) + '&text=' + encodeURIComponent(text);
  if (tg && tg.platform && tg.platform !== 'unknown' && tg.openTelegramLink) { try { tg.openTelegramLink(link); return 'tg'; } catch (e) { /* дальше */ } }
  if (navigator.share) { try { navigator.share({ text: text, url: url }).catch(function () {}); return 'share'; } catch (e) { /* дальше */ } }
  try { navigator.clipboard.writeText(text + ' ' + url); return 'copy'; } catch (e) { /* дальше */ }
  try { window.open(link, '_blank'); } catch (e) { /* ничего */ }
  return 'open';
}
