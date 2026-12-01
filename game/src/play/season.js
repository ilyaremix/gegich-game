// Этап 7.6: сезоны. Без зависимостей от игры (проверяется в node: tools/test/season.mjs).
// Сезон - 4 недели, первый начался 1 декабря 2026 (00:00 по Москве). 20 ступеней за репутацию,
// набранную в сезоне; награды - деньги и вещи сезона (краска, диски, значок-наклейка, образ Гегича),
// которых нет в продаже. 13 тем - год, потом темы идут по кругу (уже полученная вещь - деньгами).
// Время - часы телефона: сервера нет (решение автора), подкрутить часы можно, но это игра для своих.

export const DAY = 86400000;
export const EPOCH = Date.UTC(2026, 10, 30, 21, 0, 0); // 01.12.2026 00:00 МСК
export const LEN = 28 * DAY;
export const TIERS = 20;

/** репутация на ступень k (1..20): 220, 240 ... 600; всего 8 200 - примерно 25 смен «Свободного города» с заданиями дня */
export function tierCost(k) { return 200 + 20 * k; }
export const TOTAL = (function () { let s = 0; for (let k = 1; k <= TIERS; k++) s += tierCost(k); return s; })();

// темы: sh - значок-наклейка (t1 крупно, t2 мелко, bg - фон, fg - буквы, rg - кольцо, f - фигура: c круг, d ромб, s щит, r скруглённый квадрат)
// p - краска, r - диски (цвет и спицы), o - образ Гегича (верх, низ, обувь; null - как есть)
export const THEMES = [
  { n: 'Пакетный Новый год', w: 'ёлки, мандарины и пакет под ёлкой',
    sh: { t1: 'С НОВЫМ', t2: 'ПАКЕТОМ!', bg: '#c8161e', fg: '#ffffff', rg: '#f2c21b', f: 'c' },
    p: { n: 'ёлочная', c: '#1f5a38' }, r: { n: 'мишура', c: '#dfe4ea', sp: 10, twin: true, m: 1, ro: 0.1 },
    o: { n: 'Дед Пакет', d: 'красная шуба, валенки', top: '#c8161e', bot: '#c8161e', shoe: '#e9e4d8' } },
  { n: 'Крещенский мороз', w: '-25 на Неве, Жига заводится с толкача',
    sh: { t1: '-25°', t2: 'НА НЕВЕ', bg: '#cfe8f5', fg: '#173a5e', rg: '#173a5e', f: 'r' },
    p: { n: 'иней', c: '#cfe3ee' }, r: { n: 'лёд', c: '#9fd6f0', sp: 6, m: 0.9, ro: 0.12 },
    o: { n: 'пуховик', d: 'синий пуховик до колен', top: '#2a5d8f', bot: '#1b1d22', shoe: '#1b1d22' } },
  { n: 'Масленица', w: 'блины, чучело и горячий чай',
    sh: { t1: 'БЛИНЫ', t2: 'С ПЫЛУ С ЖАРУ', bg: '#f2c21b', fg: '#7a2e0e', rg: '#7a2e0e', f: 'c' },
    p: { n: 'блин', c: '#e0aa4a' }, r: { n: 'медные', c: '#b86b3a', sp: 5, m: 1, ro: 0.2 },
    o: { n: 'скоморох', d: 'красная рубаха, жёлтые штаны', top: '#d62f2f', bot: '#f2c21b', shoe: '#5a3a1e' } },
  { n: 'Корюшка', w: 'весна пахнет огурцом',
    sh: { t1: 'КОРЮШКА', t2: 'ПАХНЕТ ОГУРЦОМ', bg: '#dfeee6', fg: '#1d4f3a', rg: '#3c8a5e', f: 'd' },
    p: { n: 'корюшка', c: '#9fb5a6' }, r: { n: 'чешуя', c: '#c9d4cf', sp: 7, m: 1, ro: 0.15 },
    o: { n: 'рыбак', d: 'жилет с карманами, сапоги', top: '#5e6b3a', bot: '#3a3f2c', shoe: '#2b2b2b' } },
  { n: 'Ледоход', w: 'по Неве плывут льдины и чей-то пакет',
    sh: { t1: 'ЛЕДОХОД', t2: 'ЛЬДИНЫ И ПАКЕТ', bg: '#2e5f86', fg: '#ffffff', rg: '#bfe1f2', f: 's' },
    p: { n: 'Нева в апреле', c: '#5b7f95' }, r: { n: 'штамповка-голубь', c: '#8fb3c9', sp: 8, m: 0.6, ro: 0.35 },
    o: { n: 'ветровка', d: 'зелёная ветровка, капюшон', top: '#3f8a4f', bot: '#26303d', shoe: null } },
  { n: 'Сирень', w: 'Марсово поле в цвету',
    sh: { t1: 'СИРЕНЬ', t2: 'НА МАРСОВОМ', bg: '#b9a0e0', fg: '#2e1a4f', rg: '#ffffff', f: 'c' },
    p: { n: 'сирень', c: '#a98bd6' }, r: { n: 'белые', c: '#f2f0ea', sp: 5, m: 0.2, ro: 0.4 },
    o: { n: 'весенний', d: 'сиреневая кофта, светлые брюки', top: '#8d6cc4', bot: '#d9d2c2', shoe: '#f0ece2' } },
  { n: 'Алые паруса', w: 'выпускники, фейерверк и бриг на Неве',
    sh: { t1: 'АЛЫЕ', t2: 'ПАРУСА', bg: '#d0142c', fg: '#ffffff', rg: '#141414', f: 's' },
    p: { n: 'алый парус', c: '#d0142c' }, r: { n: 'бронза', c: '#9b6a2e', sp: 6, twin: true, m: 1, ro: 0.25 },
    o: { n: 'выпускник', d: 'белая рубашка, чёрные брюки', top: '#f4f2ec', bot: '#16161a', shoe: '#16161a' } },
  { n: 'Белые ночи', w: 'светло всю ночь, спать некогда',
    sh: { t1: 'БЕЛЫЕ', t2: 'НОЧИ', bg: '#f1ecf7', fg: '#3a2e5a', rg: '#e9a07a', f: 'r' },
    p: { n: 'перламутр', c: '#e6e0ee' }, r: { n: 'персик', c: '#e9a07a', sp: 7, m: 0.8, ro: 0.2 },
    o: { n: 'полуночник', d: 'персиковая рубашка, светлые джинсы', top: '#e9a07a', bot: '#b9c6d8', shoe: null } },
  { n: 'Фонтаны', w: 'жара, Петергоф и мокрый Гегич',
    sh: { t1: 'ФОНТАНЫ', t2: 'ОСВЕЖАЕТ', bg: '#39a9c7', fg: '#ffffff', rg: '#f2c21b', f: 'c' },
    p: { n: 'бирюза', c: '#2a9fb8' }, r: { n: 'золото Самсона', c: '#d6a630', sp: 8, m: 1, ro: 0.15 },
    o: { n: 'дачник', d: 'гавайка и шорты', top: '#2fb39a', bot: '#c9b48a', shoe: '#7a5a3a' } },
  { n: 'По крышам', w: 'экскурсия по крышам, не для слабонервных',
    sh: { t1: 'ПО КРЫШАМ', t2: 'ЭКСКУРСИЯ', bg: '#8a4a2b', fg: '#ffe9c8', rg: '#3a2218', f: 'd' },
    p: { n: 'ржавая крыша', c: '#8a4a2b' }, r: { n: 'жесть', c: '#7d8389', sp: 5, m: 0.7, ro: 0.45 },
    o: { n: 'гид по крышам', d: 'оранжевая куртка, каска в рюкзаке', top: '#e5720e', bot: '#2c2f36', shoe: '#2c2f36' } },
  { n: 'Опять дождь', w: 'сентябрь, зонт, лужи по колено',
    sh: { t1: 'ОПЯТЬ', t2: 'ДОЖДЬ', bg: '#7c858c', fg: '#ffffff', rg: '#ffd23f', f: 'r' },
    p: { n: 'питерская серость', c: '#7c858c' }, r: { n: 'графит', c: '#3a3d42', sp: 6, m: 0.8, ro: 0.3 },
    o: { n: 'дождевик', d: 'жёлтый дождевик, резиновые сапоги', top: '#ffd23f', bot: '#3a4a5a', shoe: '#ffd23f' } },
  { n: 'Разводные мосты', w: 'успей до развода или ночуй на том берегу',
    sh: { t1: 'РАЗВОДЯТ', t2: 'УСПЕЙ ДО 1:10', bg: '#15324d', fg: '#ffd23f', rg: '#ffd23f', f: 's' },
    p: { n: 'ночная Нева', c: '#15324d' }, r: { n: 'чугун', c: '#26282c', sp: 8, twin: true, m: 0.5, ro: 0.4 },
    o: { n: 'разводящий', d: 'тёмная куртка со светоотражайкой', top: '#26303d', bot: '#16161a', shoe: '#c8d23a' } },
  { n: 'Шаверма', w: 'в Москве это шаурма. мы не в Москве',
    sh: { t1: 'ШАВЕРМА', t2: 'НЕ ШАУРМА', bg: '#c98a3c', fg: '#2b1608', rg: '#ffffff', f: 'c' },
    p: { n: 'лаваш', c: '#d9a964' }, r: { n: 'вертел', c: '#b9bec4', sp: 12, m: 1, ro: 0.12 },
    o: { n: 'шавермист', d: 'фартук поверх белой куртки', top: '#f2f0ea', bot: '#7a3a1e', shoe: null } },
];

/** сезон на момент ms: номер (с 1), тема, начало и конец */
export function seasonAt(ms) {
  const n = Math.max(0, Math.floor((ms - EPOCH) / LEN)) + 1, t = (n - 1) % THEMES.length, start = EPOCH + (n - 1) * LEN;
  return { n: n, t: t, th: THEMES[t], start: start, end: start + LEN };
}
/** дней до конца (целых, не меньше 1, пока сезон идёт) */
export function daysLeft(se, ms) { return Math.max(1, Math.ceil((se.end - ms) / DAY)); }

/** id вещей сезона: z1p, z1r, z1s, z1o (номер темы с 1) */
export function itemId(t, kind) { return 'z' + (t + 1) + kind; }
export function itemTheme(id) { const m = /^z(\d+)[prso]$/.exec(String(id)); return m ? +m[1] - 1 : -1; }

/** вещи всех сезонов - для списков внешнего вида (garage.js COS) */
export function seasonCos(kind) {
  return THEMES.map(function (th, t) {
    const id = itemId(t, kind), base = { id: id, price: 0, sz: t + 1 };
    if (kind === 'p') return Object.assign(base, { n: th.p.n, c: th.p.c });
    if (kind === 'r') return Object.assign(base, { n: th.r.n, o: { rim: 'alloy', spokes: th.r.sp, twin: !!th.r.twin, rimC: th.r.c, rimR: th.r.ro, rimM: th.r.m, rimK: 0.64, spokeW: th.r.sp >= 8 ? 0.04 : undefined } });
    if (kind === 's') return Object.assign(base, { n: 'значок «' + th.n + '»' });
    return Object.assign(base, { n: th.o.n, d: th.o.d, top: th.o.top, bot: th.o.bot, shoe: th.o.shoe });
  });
}

// ступени: вещи на 4, 8, 12, 16; на 20 - большой куш. Остальное - деньги (растут к концу).
const ITEM_AT = { 4: 'r', 8: 's', 12: 'p', 16: 'o' };
/** на какой ступени вещь этого вида */
export function itemTier(kind) { for (const k in ITEM_AT) if (ITEM_AT[k] === kind) return +k; return 0; }
export const ITEM_SUB = 1500; // вещь уже есть (тема пошла по второму кругу) - деньгами
export function reward(t, k) {
  if (ITEM_AT[k]) return { k: k, kind: ITEM_AT[k], id: itemId(t, ITEM_AT[k]) };
  if (k === TIERS) return { k: k, kind: 'm', v: 5000 };
  return { k: k, kind: 'm', v: 400 + 50 * k + (k % 5 === 0 ? 500 : 0) };
}
export function rewards(t) { const a = []; for (let k = 1; k <= TIERS; k++) a.push(reward(t, k)); return a; }

/** прогресс в сезоне по репутации сезона: ступень (сколько пройдено), сколько набрано в текущей и сколько нужно */
export function tierOf(sxp) {
  let k = 0, rest = Math.max(0, Math.floor(sxp || 0));
  while (k < TIERS && rest >= tierCost(k + 1)) { rest -= tierCost(k + 1); k++; }
  return { tier: k, cur: k >= TIERS ? 0 : rest, need: k >= TIERS ? 0 : tierCost(k + 1), max: k >= TIERS };
}

/**
 * Сверка сезона: новый сезон - начать с нуля (репутация на начало - xp0), пройденные ступени - выдать награды.
 * S - состояние в профиле ({ n, xp0, got: [k], seen }), xp - вся репутация игрока, have - g.have гаража (вещи кладутся туда).
 * Возвращает { S, se, sxp, tier, got: [{ k, kind, id?, v, sub? }], money } - деньги прибавляет вызывающий.
 */
export function seasonSync(S, xp, ms, have) {
  const se = seasonAt(ms);
  if (!S || typeof S !== 'object' || S.n !== se.n || !Array.isArray(S.got) || typeof S.xp0 !== 'number' || !isFinite(S.xp0)) S = { n: se.n, xp0: Math.max(0, Math.floor(xp || 0)), got: [], seen: 0 };
  if (S.xp0 > xp) S.xp0 = Math.max(0, Math.floor(xp || 0)); // прогресс откатился (облако с другого устройства) - не уходить в минус
  const sxp = Math.max(0, Math.floor(xp || 0) - S.xp0), tr = tierOf(sxp), got = [];
  let money = 0;
  for (let k = 1; k <= tr.tier; k++) {
    if (S.got.indexOf(k) >= 0) continue;
    const r = Object.assign({}, reward(se.t, k));
    if (r.kind !== 'm') {
      const L = have && have[r.kind];
      if (Array.isArray(L) && L.indexOf(r.id) < 0) L.push(r.id);
      else if (Array.isArray(L)) { r.sub = true; r.v = ITEM_SUB; money += ITEM_SUB; }
    } else money += r.v;
    S.got.push(k); got.push(r);
  }
  return { S: S, se: se, sxp: sxp, tier: tr.tier, tr: tr, got: got, money: money };
}
