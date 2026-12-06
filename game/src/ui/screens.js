// Экраны вне гонки в стиле «Протокол»: загрузка, меню, гараж, задания, настройки (часть
// про подсказки/звук/управление), итог гонки, «поделиться». Сетевую и игровую логику
// не трогает - её дёргает игра (game/src/game/).
import { P, set as setPref } from '../core/prefs.js';
import { PROF, level, rub, daily, name, save as profSave, season, seasonSeen, now as profNow } from './profile.js';
import { THEMES, TIERS, rewards, tierCost, seasonAt } from '../play/season.js';
import { badgeDraw } from '../vehicles/models.js';
import { TIPS } from './flavor.js';
import { VEH } from '../vehicles/specs.js';
import { SHOP, SHOP_BY, SERVICE, UPG, UPG_MAX, NO_RACK, COS, cosOf, upOf, upgPrice, buyCar, selectCar, buyUpg, equip, owns } from '../play/garage.js';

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
  const pass = $('mnPass'); if (pass) pass.textContent = 'ПРОПУСК: ' + name() + ' · репутация ' + lv.lvl;
  seasonCard(); // этап 7.6 (до денег: награды сезона кладут деньги на счёт)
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

/* ---------- этап 7.6: сезон - карточка в меню и экран наград ---------- */
function seasonPlace() {
  const el = $('mnSeason'); if (!el) return;
  const host = document.body.classList.contains('port') ? document.querySelector('#menu .mn-col') : ($('mnDaily') && $('mnDaily').parentNode);
  if (host && el.parentNode !== host) host.appendChild(el);
}
window.addEventListener('resize', function () { setTimeout(seasonPlace, 60); });
try { new MutationObserver(seasonPlace).observe(document.body, { attributes: true, attributeFilter: ['class'] }); } catch (e) { /* старый браузер - хватит resize */ }
function seasonCard() {
  const el = $('mnSeason'); if (!el) return;
  const r = season(), tr = r.tr, fr = PROF.season.fresh || 0;
  const f = tr.max ? 100 : Math.round(tr.cur / tr.need * 100);
  el.innerHTML = '<div class="ms-h"><span>СЕЗОН ' + r.se.n + '</span><span>ЕЩЁ ' + r.left + ' ДН.</span></div><div class="ms-n">' + esc(r.se.th.n) + '</div>'
    + '<div class="ms-b"><i style="width:' + f + '%"></i></div><div class="ms-t"><span>ступень ' + tr.tier + '/' + TIERS + '</span><span>' + (tr.max ? 'всё собрано' : tr.cur + '/' + tr.need) + '</span></div>'
    + (fr ? '<span class="ms-f">+' + fr + ' НАГРАД' + (fr === 1 ? 'А' : (fr < 5 ? 'Ы' : '')) + '</span>' : '');
  seasonPlace();
}
function rwDesc(w, t) {
  if (w.kind === 'm') return { h: '<span>+' + rub(w.v) + '</span>', cls: ' m' + (w.k === TIERS ? ' big' : '') };
  const th = THEMES[t];
  if (w.kind === 'p') return { h: '<i class="sw" style="background:' + th.p.c + '"></i><span>краска «' + esc(th.p.n) + '»</span>', cls: ' it' };
  if (w.kind === 'r') return { h: '<i class="sw" style="background:radial-gradient(circle,#222 0 25%,' + th.r.c + ' 28% 62%,#111 66%)"></i><span>диски «' + esc(th.r.n) + '»</span>', cls: ' it' };
  if (w.kind === 's') return { h: '<canvas width="64" height="64" data-badge="' + t + '"></canvas><span>значок</span>', cls: ' it' };
  return { h: '<i class="sw" style="background:linear-gradient(' + (th.o.top || '#f2f0ea') + ' 0 55%,' + (th.o.bot || '#3a5a8f') + ' 55% 100%)"></i><span>образ «' + esc(th.o.n) + '»</span>', cls: ' it' };
}
export function badgePaint(cv, t) {
  const x = cv.getContext('2d'), S = cv.width, k = S / 128;
  const F = function (w, px) { return w + ' ' + px + 'px Inter, "PT Mono", Arial, sans-serif'; };
  const rr = function (x0, y0, w, h, r) { x.beginPath(); x.moveTo(x0 + r, y0); x.arcTo(x0 + w, y0, x0 + w, y0 + h, r); x.arcTo(x0 + w, y0 + h, x0, y0 + h, r); x.arcTo(x0, y0 + h, x0, y0, r); x.arcTo(x0, y0, x0 + w, y0, r); x.closePath(); };
  x.save(); x.scale(k, k); badgeDraw(x, F, rr, THEMES[t].sh, 0, 0, 128); x.restore();
}
export function seasonRender() {
  const r = season(), t = r.se.t, tr = r.tr, list = rewards(t);
  $('seH').textContent = 'СЕЗОН ' + r.se.n;
  $('seName').textContent = '«' + r.se.th.n + '» - ' + r.se.th.w;
  $('seLeft').textContent = 'до конца ' + r.left + ' дн.';
  let left = 0; for (let k = tr.tier + 2; k <= TIERS; k++) left += tierCost(k);
  $('seRec').innerHTML = 'ступень ' + tr.tier + ' из ' + TIERS + '<br>' + (tr.max ? 'сезон закрыт - красава' : 'до следующей: ' + (tr.need - tr.cur) + ' репутации') + '<br>репутации в сезоне: ' + r.sxp
    + (tr.max ? '' : '<br>до конца линейки: ' + (tr.need - tr.cur + left));
  $('seGrid').innerHTML = list.map(function (w) {
    const d = rwDesc(w, t), got = PROF.season.got.indexOf(w.k) >= 0;
    return '<div class="se-t' + d.cls + (got ? ' got' : '') + (w.k === tr.tier + 1 ? ' next' : '') + '"><b>' + w.k + '</b>' + d.h + '</div>';
  }).join('');
  $('seGrid').querySelectorAll('canvas[data-badge]').forEach(function (cv) { badgePaint(cv, +cv.getAttribute('data-badge')); });
  seasonSeen(); seasonCard();
}
/** строки сезона для итога гонки */
export function seasonLines(se) {
  if (!se) return [];
  const out = [], tr = se.tr;
  out.push('сезон ' + se.se.n + ': ступень ' + tr.tier + '/' + TIERS + (tr.max ? ' · всё собрано' : ' · до следующей ' + (tr.need - tr.cur)));
  se.got.forEach(function (w) {
    const th = se.se.th, n = { p: 'краска «' + th.p.n + '»', r: 'диски «' + th.r.n + '»', s: 'значок «' + th.n + '»', o: 'образ «' + th.o.n + '»' }[w.kind];
    out.push('сезон, ступень ' + w.k + ': ' + (w.kind === 'm' ? '+' + rub(w.v) : n + (w.sub ? ' уже есть · +' + rub(w.v) : ' - в гараже')));
  });
  return out;
}

/* ---------- задания ---------- */
export function tasksRender(rec) {
  const d = daily();
  $('tasksList').innerHTML = d.map(function (x) {
    return '<div class="tk' + (x.done ? ' done' : '') + '"><div class="tk-h"><span class="tk-t">' + esc(x.text) + '</span><span class="tk-p">' + (x.done ? 'ГОТОВО' : x.p + '/' + x.n) + ' · +' + esc(rub(x.pay)) + '</span></div>'
      + '<div class="tk-b"><i style="width:' + Math.round(x.p / x.n * 100) + '%"></i></div></div>';
  }).join('');
  const lv = level(PROF.xp);
  $('tasksRec').innerHTML = 'репутация: уровень ' + lv.lvl + ' · ' + lv.cur + '/' + lv.need + '<br>гонок ' + PROF.races + ' · побед ' + PROF.wins + '<br>'
    + 'за Жигу: ' + (rec.gW || 0) + ' побед / ' + (rec.gL || 0) + ' пораж.<br>за полицию: ' + (rec.cW || 0) + ' / ' + (rec.cL || 0);
}

/* ---------- гараж (этап 5.3): покупка машин, прокачка, внешний вид, образы Гегича ---------- */
// вкладки: car - машина (техпаспорт, роль, купить/взять), up - прокачка, look - краска/диски/наклейки/багажник, geg - образ
const GAR_LIST = SHOP.map(function (c) { return c.id; }).concat(Object.keys(SERVICE));
let garSel = PROF.gar.cur, garTab = 'car', garAsk = null, garMsg = '';
function hooks() { return garageRender.hooks || {}; }
function bars5(v, cls) { let h = '<span class="bk' + (cls ? ' ' + cls : '') + '">'; for (let i = 0; i < 5; i++) h += '<i' + (i < v ? ' class="x"' : '') + '></i>'; return h + '</span>'; }
function garAfter(changedModel) { profSave(); $('garCash').textContent = rub(PROF.money); garageRender(garageRender._spec); if (changedModel && garageRender.onSel) garageRender.onSel(garSel); }
function szNow(it) { return it.sz - 1 === seasonAt(profNow()).t; }
function garFail(r) { garMsg = r.need ? 'не хватает ' + rub(r.need) : (r.err || 'нельзя'); if (hooks().fail) hooks().fail(); garageRender(garageRender._spec); }
export function garageRender(spec) {
  const g = PROF.gar, shop = SHOP_BY[garSel], mine = shop && owns(g, garSel);
  $('garCash').textContent = rub(PROF.money);
  $('garList').innerHTML = GAR_LIST.map(function (id) {
    const c = VEH[id], sh = SHOP_BY[id], own = sh && owns(g, id), cur = id === g.cur;
    const right = cur ? '<span class="hw gt-cur">в работе</span>' : (own ? '<span class="hw">моя</span>' : (sh ? '<span class="gt-pr">' + rub(sh.price) + '</span>' : '<span class="gt-pr">-</span>'));
    return '<button type="button" class="gtag' + (id === garSel ? ' on' : '') + (own ? '' : ' lock') + '" data-car="' + id + '"><span>' + esc(c.name)
      + '<small>' + esc(sh ? sh.short : 'служебная') + '</small></span>' + right + '</button>';
  }).join('');
  Array.prototype.forEach.call($('garList').children, function (b) {
    b.addEventListener('click', function () { garSel = b.getAttribute('data-car'); garAsk = null; garMsg = ''; if (!SHOP_BY[garSel] && garTab !== 'car') garTab = 'car'; garageRender(spec); if (garageRender.onSel) garageRender.onSel(garSel); });
  });
  document.querySelectorAll('#garage .tabs button').forEach(function (b) { const t = b.getAttribute('data-tab'); b.classList.toggle('on', t === garTab); b.classList.toggle('off', !shop && t !== 'car' && t !== 'geg'); });
  const car = VEH[garSel] || VEH.zhiga, sp = garageRender.specOf ? garageRender.specOf(garSel) : spec;
  let body = '';
  if (garTab === 'car') {
    body += '<div class="tp-h"><span class="hd">ТЕХПАСПОРТ</span><span class="mono">' + esc(car.cls) + '</span></div>';
    body += '<div class="slr"><span>Скорость</span>' + bars5(sp.sp) + '<span>' + sp.kmh + ' км/ч</span></div>'
      + '<div class="slr"><span>Разгон</span>' + bars5(sp.acc) + '<span>' + (sp.hp ? sp.hp + ' л.с.' : '') + '</span></div>'
      + '<div class="slr"><span>Управление</span>' + bars5(sp.turn) + '<span></span></div>'
      + '<div class="slr"><span>Прочность</span>' + bars5(sp.arm) + '<span>' + (sp.kg ? sp.kg + ' кг' : '') + '</span></div>';
    body += '<div class="gar-sep"></div><div class="gar-role">' + esc(shop ? shop.role : SERVICE[garSel] || '') + '</div>';
    if (shop) {
      let act;
      if (g.cur === garSel) act = '<span class="hd gar-stamp">В РАБОТЕ</span>';
      else if (mine) act = '<button type="button" class="hd gar-btn" data-act="sel">ВЗЯТЬ В РАБОТУ</button>';
      else if (garAsk === garSel) act = '<button type="button" class="hd gar-btn ask" data-act="buy">ТОЧНО? · ' + esc(rub(shop.price)) + '</button>';
      else act = '<button type="button" class="hd gar-btn' + (PROF.money < shop.price ? ' poor' : '') + '" data-act="ask">КУПИТЬ · ' + esc(rub(shop.price)) + '</button>';
      body += '<div class="gar-act">' + act + '</div>';
    }
    body += '<div class="gar-msg">' + esc(garMsg) + '</div><div class="gar-note">в онлайне все едут на стоковой Жиге: прокачка не решает, внешний вид видят все</div>';
  } else if (garTab === 'up') {
    const u = upOf(g, garSel);
    body += '<div class="tp-h"><span class="hd">ПРОКАЧКА</span><span class="mono">' + esc(car.name) + '</span></div>';
    body += UPG.map(function (x) {
      const lv = u[x.k], pr = upgPrice(garSel, lv), max = pr === null;
      return '<div class="up-r"><span class="up-n">' + esc(x.n) + '<small>' + esc(x.d) + '</small></span>' + bars5(lv, 'up5')
        + '<button type="button" class="up-b' + (max ? ' max' : (PROF.money < pr ? ' poor' : '')) + '" data-up="' + x.k + '"' + (max || !mine ? ' disabled' : '') + '>' + (max ? 'МАКС' : '+' + esc(rub(pr))) + '</button></div>';
    }).join('');
    body += '<div class="gar-msg">' + esc(mine ? garMsg : 'сначала купи эту машину') + '</div>';
  } else if (garTab === 'look') {
    const c = cosOf(g, garSel);
    body += '<div class="tp-h"><span class="hd">ВНЕШНИЙ ВИД</span><span class="mono">' + esc(car.name) + '</span></div>';
    const sec = function (kind, title) {
      let h = '<div class="lk-h hd">' + title + '</div><div class="' + (kind === 'p' ? 'sw' : 'chips') + '">';
      COS[kind].forEach(function (it) {
        const have = g.have[kind].indexOf(it.id) >= 0, on = c[kind] === it.id, dis = !mine || (kind === 'k' && NO_RACK[garSel] && it.id !== 'none');
        if (it.sz && !have && !szNow(it)) return; // этап 7.6: вещи прошлых сезонов, которых нет, не показываем
        const pr = have ? '' : '<em>' + esc(it.sz ? 'сезон' : (kind === 'p' ? kRub(it.price) : rub(it.price))) + '</em>';
        if (kind === 'p') h += '<button type="button" class="swb' + (on ? ' on' : '') + '" data-k="p" data-i="' + it.id + '"' + (dis ? ' disabled' : '') + ' title="' + esc(it.n) + '"><i style="background:' + (it.c || VEH[garSel] && garStock(garSel)) + '"></i>' + pr + '</button>';
        else h += '<button type="button" class="chip' + (on ? ' on' : '') + '" data-k="' + kind + '" data-i="' + it.id + '"' + (dis ? ' disabled' : '') + '>' + esc(it.n) + pr + '</button>';
      });
      return h + '</div>';
    };
    const pn = COS.p.filter(function (x) { return x.id === c.p; })[0];
    body += sec('p', 'КРАСКА · ' + esc(pn ? pn.n : '')) + sec('r', 'ДИСКИ') + sec('s', 'НАКЛЕЙКИ') + (NO_RACK[garSel] ? '<div class="lk-h hd">БАГАЖНИК</div><div class="gar-msg">на крышу не встанет</div>' : sec('k', 'НА КРЫШЕ'));
    body += '<div class="gar-msg">' + esc(mine ? garMsg : 'сначала купи эту машину') + '</div>';
  } else {
    body += '<div class="tp-h"><span class="hd">ОБРАЗ ГЕГИЧА</span><span class="mono">виден всем</span></div><div class="looks">';
    COS.o.forEach(function (it) {
      const have = g.have.o.indexOf(it.id) >= 0, on = g.look === it.id;
      if (it.sz && !have && !szNow(it)) return; // этап 7.6
      body += '<button type="button" class="lkb' + (on ? ' on' : '') + '" data-k="o" data-i="' + it.id + '"><i style="background:linear-gradient(' + (it.top || '#f2f0ea') + ' 0 55%,' + (it.bot || '#3a5a8f') + ' 55% 100%)"></i><span>' + esc(it.n) + '<small>' + esc(it.d) + '</small></span>' + (have ? (on ? '<b>✓</b>' : '') : '<em>' + esc(it.sz ? 'сезон' : rub(it.price)) + '</em>') + '</button>';
    });
    body += '</div><div class="gar-msg">' + esc(garMsg) + '</div>';
  }
  const gb = $('garBody'); gb.innerHTML = body;
  gb.querySelectorAll('[data-act]').forEach(function (b) {
    b.addEventListener('click', function () {
      const a = b.getAttribute('data-act');
      if (a === 'sel') { selectCar(g, garSel); garMsg = ''; garAfter(true); return; }
      if (a === 'ask') { if (PROF.money < shop.price) { garFail({ need: shop.price - PROF.money }); return; } garAsk = garSel; garMsg = ''; garageRender(spec); setTimeout(function () { if (garAsk === garSel) { garAsk = null; garageRender(garageRender._spec); } }, 3500); return; }
      if (a === 'buy') { const r = buyCar(g, garSel, PROF.money); garAsk = null; if (!r.ok) { garFail(r); return; } PROF.money -= r.price; garMsg = 'куплено! теперь она в работе'; if (hooks().buy) hooks().buy('car'); garAfter(true); }
    });
  });
  gb.querySelectorAll('[data-up]').forEach(function (b) {
    b.addEventListener('click', function () { const r = buyUpg(g, garSel, b.getAttribute('data-up'), PROF.money); if (!r.ok) { garFail(r); return; } PROF.money -= r.price; garMsg = ''; if (hooks().buy) hooks().buy('upg'); garAfter(false); });
  });
  gb.querySelectorAll('[data-k]').forEach(function (b) {
    b.addEventListener('click', function () {
      const k = b.getAttribute('data-k'), it = b.getAttribute('data-i'), was = k === 'o' ? g.look : cosOf(g, garSel)[k];
      const r = equip(g, garSel, k, it, PROF.money); if (!r.ok) { garFail(r); return; }
      PROF.money -= r.price; garMsg = '';
      if (r.price && hooks().buy) hooks().buy(k); else if (was !== it && hooks().change) hooks().change(k);
      if (k === 'o' && hooks().look) hooks().look(it);
      garAfter(true);
    });
  });
}
function kRub(n) { return n >= 1000 ? (Math.round(n / 100) / 10).toString().replace('.', ',') + 'к' : String(n); }
function garStock(id) { const st = { zhiga: '#7d0f12', nine: '#545b63', priora: '#0e0f11', taxi: '#f2c12e', gazel: '#eceeea', uazC: '#3d5a3c', merc: '#0a0a0c', paz: '#e89a24', sport: '#ff5a12', kamaz: '#e5720e' }; return st[id] || '#888'; }
export function garageSel() { return garSel; }
export function garageTab() { return garTab; }
export function garageOpen() { garSel = PROF.gar.cur; garAsk = null; garMsg = ''; }
document.querySelectorAll('#garage .tabs button').forEach(function (b) { b.addEventListener('click', function () { if (b.classList.contains('off')) return; garTab = b.getAttribute('data-tab'); garAsk = null; garMsg = ''; garageRender(garageRender._spec); }); });

/* ---------- этап 5.4: «Пакетное ралли» - маршруты и лучшие времена ---------- */
export function rallyRender(routes, recs, fmt, onGo) {
  $('rallyList').innerHTML = routes.map(function (r) {
    const b = recs[r.id];
    return '<div class="rly"><span class="rly-n">' + esc(r.n) + '<small>' + esc(r.d) + '</small></span><button type="button" class="hd rly-go" data-r="' + r.id + '">ПОЕХАЛИ</button>'
      + '<span class="rly-b">' + (b ? 'рекорд <b>' + esc(fmt(b.t)) + '</b>' + (b.car && b.car !== 'zhiga' ? ' · ' + esc((VEH[b.car] || VEH.zhiga).name) : '') : 'ещё не ездил') + '</span></div>';
  }).join('');
  $('rallyList').querySelectorAll('[data-r]').forEach(function (b) { b.addEventListener('click', function () { onGo(b.getAttribute('data-r')); }); });
}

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
  $('cGlitch').addEventListener('change', function () { setPref('glitch', $('cGlitch').checked); }); // этап 5.5
  $('cSaver').addEventListener('change', function () { setPref('saver', $('cSaver').checked); }); // 11: экономия батареи - 30 кадров/с
  $('cHero16').addEventListener('change', function () { setPref('hero16', $('cHero16').checked); }); // 16.9: модель Гегича (models.js HERO16) - после перезапуска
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
  $('cAutogas').checked = !!P.autogas; $('cVibro').checked = !!P.vibro; $('cTilt').checked = !!P.tilt; $('cCine').checked = P.cine !== false; $('cShake').checked = P.shake !== false; $('cGlitch').checked = P.glitch !== false;
  $('cHero16').checked = P.hero16 !== false;
  $('cSaver').checked = P.saver === null || P.saver === undefined ? !!setHooks.saverDef : !!P.saver; // 11: по умолчанию - на телефоне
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
  $('resXp').textContent = '+' + o.xp + ' РЕПУТАЦИИ'; // этап 5.5: валюты - деньги, репутация и шкала ульты
  $('resLvl').textContent = 'уровень ' + o.lvl.lvl + (o.up ? ' - новый!' : '');
  $('resNext').textContent = 'до ' + (o.lvl.lvl + 1) + '-го: ' + (o.lvl.need - o.lvl.cur) + ' репутации';
  const f = $('resLvlF'); f.style.transition = 'none'; f.style.width = '0'; void f.offsetWidth; f.style.transition = ''; f.style.width = Math.round(o.lvl.cur / o.lvl.need * 100) + '%';
  $('resDaily').innerHTML = (o.daily || []).map(function (d) { return '<span>задание дня: ' + esc(d.text) + ' · +' + esc(rub(d.pay)) + '</span>'; }).join('')
    + seasonLines(o.season).map(function (l) { return '<span class="se">' + esc(l) + '</span>'; }).join(''); // этап 7.6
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
