// Профиль игрока: деньги, опыт, уровень, задания дня, гараж (этап 5.3). Всё в localStorage, сервера нет.
import { garDefaults } from '../play/garage.js';
import { seasonSync, daysLeft } from '../play/season.js';
const KEY = 'gegich_profile';

export const PROF = { v: 1, money: 0, xp: 0, races: 0, wins: 0, daily: null, gar: null };
try { Object.assign(PROF, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* приватный режим */ }
PROF.gar = garDefaults(PROF.gar);
export function save() { try { localStorage.setItem(KEY, JSON.stringify(PROF)); } catch (e) { /* ничего */ } }
/** этап 7.1: перечитать профиль (пришёл из облака Telegram) */
export function reload() {
  const fresh = { v: 1, money: 0, xp: 0, races: 0, wins: 0, daily: null, gar: null };
  try { Object.assign(fresh, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* ничего */ }
  for (const k of Object.keys(PROF)) delete PROF[k];
  Object.assign(PROF, fresh); PROF.gar = garDefaults(PROF.gar);
}

let tgName = '';
export function setTgName(n) { tgName = String(n || '').slice(0, 14); }
export function name() {
  let n = '';
  try { n = localStorage.getItem('gegich_nick') || ''; } catch (e) { /* ничего */ }
  return n || tgName || 'Гость';
}

/* ---------- уровни ---------- */
function need(l) { return 400 + 120 * (l - 1); }
export function level(xp) {
  let l = 1, rest = Math.max(0, Math.floor(xp || 0));
  while (rest >= need(l) && l < 99) { rest -= need(l); l++; }
  return { lvl: l, cur: rest, need: need(l) };
}

/* ---------- деньги прописью ---------- */
export function rub(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' ₽'; }

/* ---------- награды за гонку ---------- */
export const PK_PAY = 300, TASK_PAY = 200, WIN_PAY = 800, PLANE_PAY = 5000; // самолётик с Дома Зингера - 5000 ₽, как в 2012-м
// res: { role, win, solo, pk, tasks, kmh, st, reason, t }
export function raceReward(res) {
  // этап 5.2: смена «Свободного города» - выручка за смену (заказы, уходы от погони, самолётики) минус штраф, если задержали
  if (res.mode === 'rally') return { money: res.rallyPay || 0, xp: res.rallyXp || 0 }; // этап 5.4: ралли
  if (res.mode === 'city') return { money: res.cityPay || 0, xp: 30 + (res.pk || 0) * 25 + (res.evaded || 0) * 40 + (res.maxStars || 0) * 15 + Math.min(150, Math.round((res.style || 0) / 100)) };
  let money = 100, xp = 50;
  if (res.role === 'gegich') { money += res.orderPay !== undefined ? res.orderPay : res.pk * PK_PAY; xp += res.pk * 25; } // этап 5.1: заказы платят по-разному
  money += res.stylePay || 0; xp += Math.min(150, Math.round((res.style || 0) / 100));
  money += res.tasks * TASK_PAY; xp += res.tasks * 40;
  money += ((res.st && res.st.plane) || 0) * PLANE_PAY;
  if (res.win) { money += res.reason === 'disconnect' ? WIN_PAY / 2 : WIN_PAY; xp += res.reason === 'disconnect' ? 60 : 150; }
  if (!res.solo) { money += 200; xp += 40; }
  return { money: money, xp: xp };
}

/* ---------- задания дня ---------- */
const POOL = [
  { k: 'pk', t: 'Развези {n} пакетов', ns: [10, 14], pay: 600, f: function (r) { return r.role === 'gegich' ? r.pk : 0; } },
  { k: 'pk1', t: 'Развези {n} пакетов за одну гонку', ns: [5], pay: 700, max: true, f: function (r) { return r.role === 'gegich' ? r.pk : 0; } },
  { k: 'winG', t: 'Выиграй за Жигу', ns: [1], pay: 800, f: function (r) { return r.role === 'gegich' && r.win ? 1 : 0; } },
  { k: 'winC', t: 'Выиграй за полицию', ns: [1], pay: 800, f: function (r) { return r.role === 'guard' && r.win ? 1 : 0; } },
  { k: 'tasks', t: 'Выполни {n} заданий в гонках', ns: [6, 8], pay: 500, f: function (r) { return r.tasks; } },
  { k: 'speed', t: 'Разгонись до {n} км/ч', ns: [120], pay: 400, max: true, f: function (r) { return r.kmh; } },
  { k: 'steal', t: 'Угони {n} машины', ns: [2, 3], pay: 500, f: function (r) { return r.st.steal || 0; } },
  { k: 'smash', t: 'Снеси {n} фонарей, знаков и урн', ns: [40, 60], pay: 400, f: function (r) { return r.st.smash || 0; } },
  { k: 'canal', t: 'Перелети канал {n} раза', ns: [2], pay: 500, f: function (r) { return r.st.canal || 0; } },
  { k: 'knock', t: 'Сбей {n} бандитов с пулемётами', ns: [3], pay: 500, f: function (r) { return r.st.knock || 0; } },
  { k: 'vasya', t: 'Возьми буст у Васи {n} раза', ns: [2], pay: 400, f: function (r) { return r.st.vasya || 0; } },
  { k: 'jump', t: 'Прыгни с трамплина {n} раз', ns: [6, 8], pay: 400, f: function (r) { return r.st.jump || 0; } },
  { k: 'online', t: 'Сыграй {n} гонки с друзьями', ns: [2], pay: 700, f: function (r) { return r.solo ? 0 : 1; } },
  { k: 'races', t: 'Сыграй {n} гонки', ns: [3], pay: 300, f: function () { return 1; } },
  { k: 'evade', t: 'Уйди от погони {n} раза в «Свободном городе»', ns: [2, 3], pay: 600, f: function (r) { return r.evaded || 0; } },
  { k: 'stars', t: 'Доживи до {n} звёзд розыска', ns: [3, 4], pay: 700, max: true, f: function (r) { return r.maxStars || 0; } },
  { k: 'srwin', t: 'Обгони {n} уличных гонщиков в «Свободном городе»', ns: [2], pay: 700, f: function (r) { return r.srWon || 0; } }, // этап 7.2
  { k: 'koryushka', t: 'Довези бабушкину корюшку сестре, пока свежая', ns: [1], pay: 500, f: function (r) { return r.bqFresh || 0; } }, // этап 7.5
  { k: 'stash', t: 'Найди {n} заначки Гегича в «Свободном городе»', ns: [2], pay: 600, need: function () { return !Array.isArray(PROF.stash) || PROF.stash.length < 23; }, f: function (r) { return r.stashN || 0; } }, // этап 7.4
  // этап 5.3: гараж. g - прогресс из гаража (dailyBump), need - выпадает, только если выполнимо
  { k: 'buyup', t: 'Поставь {n} улучшения в гараже', ns: [1, 2], pay: 400, g: true, f: function () { return 0; } },
  { k: 'look', t: 'Обнови вид машины: краска, диски, наклейки или багажник', ns: [1], pay: 300, g: true, f: function () { return 0; } },
  { k: 'carshift', t: 'Отработай смену в «Свободном городе» не на Жиге', ns: [1], pay: 700, need: function (g) { return g.own.length >= 2; }, f: function (r) { return r.mode === 'city' && r.car && r.car !== 'zhiga' ? 1 : 0; } },
  { k: 'rally', t: 'Доедь до финиша в «Пакетном ралли»', ns: [1], pay: 400, f: function (r) { return r.mode === 'rally' && r.fin ? 1 : 0; } },
  { k: 'cargo', t: 'Развези {n} заказов на Газели или ПАЗике', ns: [5, 8], pay: 800, need: function (g) { return g.own.indexOf('gazel') >= 0 || g.own.indexOf('paz') >= 0; }, f: function (r) { return r.car === 'gazel' || r.car === 'paz' ? (r.pk || 0) : 0; } },
];

function today() { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
function seeded(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return function () { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 100000) / 100000; }; }

export function daily() {
  const d = today();
  if (!PROF.daily || PROF.daily.date !== d || !Array.isArray(PROF.daily.list)) {
    const rnd = seeded('gegich' + d), pool = POOL.slice(), list = [];
    while (list.length < 3 && pool.length) {
      const p = pool.splice(Math.floor(rnd() * pool.length), 1)[0];
      if (p.need && !p.need(PROF.gar)) continue;
      if (list.some(function (x) { return (x.k === 'winG' || x.k === 'winC') && (p.k === 'winG' || p.k === 'winC'); })) continue;
      const n = p.ns[Math.floor(rnd() * p.ns.length)];
      list.push({ k: p.k, n: n, p: 0, done: false });
    }
    PROF.daily = { date: d, list: list }; save();
  }
  return PROF.daily.list.map(function (x) {
    const p = POOL.filter(function (q) { return q.k === x.k; })[0];
    return { k: x.k, n: x.n, p: Math.min(x.p, x.n), done: x.done, pay: p ? p.pay : 300, text: p ? p.t.replace('{n}', x.n) : x.k };
  });
}

/* ---------- этап 7.6: сезоны ---------- */
// часы сезона: в #debug тест может подменить (__G.PROFILE.setClock(ms)), иначе часы телефона
let clockOff = 0;
export function setClock(ms) { clockOff = ms ? ms - Date.now() : 0; }
export function now() { return Date.now() + clockOff; }
/** сверка: новый сезон - с нуля, пройденные ступени - награды (вещи в гараж, деньги на счёт). Возвращает прогресс и новые награды */
export function season() {
  const was = PROF.season ? PROF.season.n + ':' + PROF.season.xp0 : '';
  const r = seasonSync(PROF.season, PROF.xp, now(), PROF.gar.have);
  PROF.season = r.S;
  if (r.got.length) { PROF.money += r.money; PROF.season.fresh = (PROF.season.fresh || 0) + r.got.length; }
  if (r.got.length || was !== r.S.n + ':' + r.S.xp0) save();
  r.left = daysLeft(r.se, now());
  return r;
}
/** новые награды посмотрели на экране сезона */
export function seasonSeen() { if (PROF.season && PROF.season.fresh) { PROF.season.fresh = 0; save(); } }

// этап 7.4: найденные заначки (номера мест) - в профиле, уезжают в облако вместе с ним
export function stashFound(id) { if (!Array.isArray(PROF.stash)) PROF.stash = []; if (PROF.stash.indexOf(id) < 0) { PROF.stash.push(id); save(); } return PROF.stash.length; }

// этап 5.3: прогресс заданий из гаража (покупка улучшения, смена вида). Возвращает выполненные - для штампа.
export function dailyBump(k, v) {
  daily(); const done = [];
  PROF.daily.list.forEach(function (x) {
    if (x.done || x.k !== k) return;
    const p = POOL.filter(function (q) { return q.k === x.k; })[0]; if (!p) return;
    x.p += v || 1;
    if (x.p >= x.n) { x.p = x.n; x.done = true; PROF.money += p.pay; PROF.xp += 100; done.push({ text: p.t.replace('{n}', x.n), pay: p.pay }); }
  });
  save(); if (done.length) season(); return done;
}

// итог гонки: деньги, опыт, задания дня. Возвращает, что изменилось, для экрана результатов.
export function applyRace(res) {
  const lv0 = level(PROF.xp).lvl, rw = raceReward(res), done = [];
  daily();
  PROF.daily.list.forEach(function (x) {
    if (x.done) return;
    const p = POOL.filter(function (q) { return q.k === x.k; })[0]; if (!p) return;
    const v = p.f(res) || 0;
    x.p = p.max ? Math.max(x.p, v) : x.p + v;
    if (x.p >= x.n) { x.p = x.n; x.done = true; rw.money += p.pay; rw.xp += 100; done.push({ text: p.t.replace('{n}', x.n), pay: p.pay }); }
  });
  PROF.money += rw.money; PROF.xp += rw.xp; PROF.races++; if (res.win) PROF.wins++;
  if (res.mode === 'city') { PROF.evaded = Math.round(((PROF.evaded || 0) * 0.8 + (res.evaded || 0)) * 10) / 10; PROF.busted = Math.round(((PROF.busted || 0) * 0.7 + (res.busted ? 1 : 0)) * 10) / 10; } // для «режиссёра» полиции
  save();
  const lv = level(PROF.xp), se = season(); // этап 7.6: репутация идёт и в сезон
  return { money: rw.money, xp: rw.xp, daily: done, lvl: lv, up: lv.lvl > lv0, season: se };
}
