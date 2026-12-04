// Заказы (этап 5.1): вместо абстрактного «пакета» - клиент с именем и фразой, адрес на настоящей улице,
// таймер, оплата и условие. Модуль без зависимостей от игры (проверяется в node: tools/test/play.mjs).
// Всё, что видят другие игроки комнаты, выводится из номера точки и номера заказа - одинаково у всех.

/* ---------- клиенты ---------- */
// c - условие, которое клиент любит ставить (иногда ставит другое или никакого), it - что везём, если хрупкое
import { hyp } from '../core/fmath.js'; // 14: быстрый корень вместо Math.hypot
export const CLIENTS = [
  { n: 'Бабушка Зина', p: ['Внучок, там соленья, не тряси!', 'Пирожок дам, только довези'], c: 'fragile', it: 'банка огурцов' },
  { n: 'Студент Миша', p: ['Скину на карту... со стипендии', 'Срочно, у меня сессия!'], c: 'hot' },
  { n: 'Хипстер Арсений', p: ['Только в крафтовом пакете, плиз', 'Довези красиво, я на осознанности'], c: 'style' },
  { n: 'Бармен Стас', p: ['Гости с Рубинштейна ждут, жми!', 'Шейкер стынет!'], c: 'hot' },
  { n: 'Дядя Валера', p: ['Кидай на капот, я в гараже', 'Только не через двор, там злой кот'], c: '' },
  { n: 'Кот Борис', p: ['Мяу.', 'Мур (оплата - мышами)'], c: '' },
  { n: 'Блогер Кирилл', p: ['Дрифтани, я снимаю сторис!', 'Сделай красиво - выложу'], c: 'style' },
  { n: 'Таксист Гоша', p: ['Только чтоб мигалок за тобой не было', 'Мусоров не привози, брат'], c: 'notail' },
  { n: 'Тётя Люба из ларька', p: ['Сдачи всё равно нет', 'Шевелись, у меня обед'], c: 'hot' },
  { n: 'Дворник Ильдар', p: ['Не топчи, я подмёл', 'Ставь у бака, разберусь'], c: '' },
  { n: 'Музыкант с Дворцовой', p: ['Заплачу аккордами', 'Привези до конца песни'], c: 'hot' },
  { n: 'Вахтёрша Галина', p: ['После одиннадцати не пущу!', 'Пропуск есть? Ладно, давай'], c: 'hot' },
  { n: 'Сторож Эрмитажа', p: ['Котам привет передай', 'Тихо, экспонаты спят'], c: 'notail' },
  { n: 'Поэт Аркадий', p: ['Рифму к слову «пакет» везёшь?', 'Я в образе, не шуми'], c: 'style' },
  { n: 'Сосед снизу', p: ['Опять топаете?', 'Только не через мой потолок'], c: 'fragile', it: 'люстра' },
  { n: 'Чайка с Невы', p: ['(смотрит на шаверму)', '(кричит по-чаячьи)'], c: 'hot' },
  { n: 'Шаурмист Ашот', p: ['Лаваш тонкий, неси нежно', 'Брат, быстрее, очередь!'], c: 'fragile', it: 'лаваш' },
  { n: 'Пышечная на Конюшенной', p: ['Пышки не помни!', 'Сахарная пудра - святое'], c: 'fragile', it: 'пышки' },
  { n: 'Курьер-конкурент', p: ['Ты быстрее, признаю', 'Только не обгоняй меня тут'], c: 'hot' },
  { n: 'Экскурсовод Ольга', p: ['Справа от вас - доставка', 'Группа ждёт, поторопитесь'], c: 'notail' },
  { n: 'Бабушка на лавочке', p: ['А ты чей будешь?', 'Видела, как ты гоняешь!'], c: 'notail' },
  { n: 'Охранник клуба', p: ['Без хвоста, у нас приличные люди', 'Фейс-контроль прошёл'], c: 'notail' },
  { n: 'Художник-митёк', p: ['Дык! Ёлы-палы!', 'Оттягиваемся, брат'], c: 'style' },
  { n: 'Рыбак на Фонтанке', p: ['Корюшку не распугай', 'Клюёт - неси тихо'], c: 'notail' },
  { n: 'Шахматист из сквера', p: ['Ход конём, жду', 'Цейтнот, давай быстрее'], c: 'hot' },
  { n: 'Сантехник Петрович', p: ['Труба зовёт!', 'Ключ на 32 не забудь'], c: 'hot' },
  { n: 'Байкер Толян', p: ['Покажи класс, малой', 'Газуй, как в девяностые'], c: 'style' },
  { n: 'Диджей Кеша', p: ['Дропни бит... то есть пакет', 'Свет, звук, пакет - на месте'], c: 'style' },
  { n: 'Гид по крышам', p: ['Встречу у парадной, не отсвечивай', 'Тсс, мы на крыше'], c: 'notail' },
  { n: 'Невеста у Спаса', p: ['Букет не помни!', 'Свадьба через пять минут!'], c: 'fragile', it: 'букет' },
  { n: 'Профессор из Публички', p: ['Тише, это библиотека', 'Книга просрочена, гони'], c: 'notail' },
  { n: 'Пенсионер с Марсова поля', p: ['Мы в 82-м быстрее возили', 'Молодёжь, внимание'], c: '' },
  { n: 'Фанат «Зенита»', p: ['Сине-бело-голубой пакет!', 'Успей до свистка!'], c: 'hot' },
  { n: 'Голубь с Казанского', p: ['Курлык.', 'Курлык-курлык (это «спасибо»)'], c: '' },
  { n: 'Кондитерша Вера', p: ['Торт! Это торт, понимаешь?!', 'Крем дышит, не трогай'], c: 'fragile', it: 'торт «Ленинградский»' },
  { n: 'Аквариумист Гена', p: ['Рыбке нельзя укачиваться', 'Немо в пути?'], c: 'fragile', it: 'аквариум' },
];

/* ---------- условия ---------- */
export const CONDS = {
  fragile: { t: 'ХРУПКОЕ', d: 'не разбей', hits: 3 },
  notail: { t: 'БЕЗ ХВОСТА', d: 'без полиции на хвосте', r: 80 },
  hot: { t: 'ГОРЯЧЕЕ', d: 'быстрее обычного', k: 0.75 },
  style: { t: 'С ПОНТАМИ', d: 'доставь красиво', need: 600 },
};
const FRAGILE = ['банка огурцов', 'бабушкин сервиз', 'торт «Ленинградский»', 'пышки', 'десяток яиц', 'люстра'];

/* ---------- детерминированная случайность ---------- */
export function h01(a, b) {
  let h = (Math.imul((a | 0) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul((b | 0) + 0x632be5ab, 0xc2b2ae35)) >>> 0;
  h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d) >>> 0; h ^= h >>> 12; h = Math.imul(h, 0x297a2d39) >>> 0; h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}

/* ---------- адрес: настоящая улица из OSM + номер дома ---------- */
export function shortStreet(name) {
  let s = String(name || '').trim(); if (!s) return '';
  s = s.replace(/\s+/g, ' ').replace(/набережная (реки|канала) /i, 'набережная ');
  const AB = [[/набережная/i, 'наб.'], [/проспект/i, 'пр.'], [/улица/i, 'ул.'], [/переулок/i, 'пер.'], [/площадь/i, 'пл.'], [/бульвар/i, 'б-р'], [/шоссе/i, 'ш.'], [/проезд/i, 'пр-д']];
  for (let i = 0; i < AB.length; i++) if (AB[i][0].test(s)) { s = s.replace(AB[i][0], AB[i][1]); break; }
  return s;
}
export function address(street, spot) {
  const s = shortStreet(street);
  if (!s) return 'двор-колодец, ' + (1 + Math.floor(h01(spot, 7) * 40));
  if (/мост/i.test(s)) return s + ', у ' + (2 + Math.floor(h01(spot, 3) * 9)) + '-го фонаря';
  let num = String(1 + Math.floor(h01(spot, 11) * 64));
  const r = h01(spot, 13);
  if (r < 0.14) num += 'А'; else if (r < 0.2) num += 'Б'; else if (r < 0.26) num += '/' + (2 + Math.floor(h01(spot, 17) * 18));
  return s + ', ' + num;
}

/* ---------- заказ ---------- */
// o: { spot, seq, x, z (куда), fx, fz (откуда), t (время выдачи), street, cond (подменить условие) }
export function makeOrder(o) {
  const spot = o.spot | 0, seq = o.seq | 0, ci = Math.floor(h01(spot, seq * 31 + 5) * CLIENTS.length), C = CLIENTS[ci];
  const ph = C.p[Math.floor(h01(spot, seq + 101) * C.p.length)];
  let cond = o.cond !== undefined ? o.cond : '';
  if (o.cond === undefined) { const r = h01(spot, seq * 7 + 3); cond = r < 0.45 ? C.c : (r < 0.62 ? ['fragile', 'notail', 'hot', 'style'][Math.floor(h01(spot, seq + 9) * 4)] : ''); }
  const d = hyp(o.x - o.fx, o.z - o.fz);
  const it = cond === 'fragile' ? (C.c === 'fragile' && C.it ? C.it : FRAGILE[Math.floor(h01(spot, seq + 23) * FRAGILE.length)]) : '';
  return {
    spot: spot, seq: seq, ci: ci, who: C.n, phrase: ph, addr: address(o.street, spot), cond: cond, item: it,
    x: o.x, z: o.z, d0: d, t0: o.t || 0, T: timeLimit(d, cond), base: basePay(d),
    hits: 0, hitT: -9, sty: 0, late: false, lateSaid: false,
  };
}
// лимит времени: 15 с + путь по улицам (~1,4 прямой) со средней 10 м/с, «горячее» - на четверть быстрее; кратно 5 с
export function timeLimit(d, cond) { let T = 15 + d * 1.4 / 10; if (cond === 'hot') T *= CONDS.hot.k; return Math.max(20, Math.round(T / 5) * 5); }
export function basePay(d) { return Math.round((150 + d * 0.6) / 10) * 10; }
export function timeLeft(o, t) { return o.T - (t - o.t0); }

/* удар по машине с хрупким грузом: true - если засчитан (не чаще раза в 0,6 с) */
export function orderHit(o, t, imp) {
  if (!o || o.cond !== 'fragile' || imp < 10 || t - o.hitT < 0.6 || o.hits >= CONDS.fragile.hits) return false;
  o.hits++; o.hitT = t; return true;
}

/* ---------- оплата при доставке ---------- */
// ctx: { t, mult (стиль), copD (до ближайшей полиции, м) }
export function orderPay(o, ctx) {
  const left = timeLeft(o, ctx.t), frac = left / o.T, base = o.base, lines = [];
  let pay = base, tip = 0;
  if (left < 0) { pay = Math.round(base * 0.6); lines.push(['опоздал', -Math.round(base * 0.4)]); }
  else { tip = Math.round(base * 0.4 * Math.min(1, frac / 0.5) * (o.cond === 'hot' ? 2 : 1)); if (tip > 0) lines.push(['за скорость', tip]); }
  let cb = 0;
  if (o.cond === 'fragile' && o.hits >= CONDS.fragile.hits) return { base: base, total: 0, tip: 0, lines: [['разбил: ' + o.item, 0]], late: left < 0, broke: true };
  if (o.cond === 'fragile') {
    if (o.hits > 0) { const k = Math.round(pay * 0.25 * o.hits); pay -= k; lines.push(['помял ×' + o.hits, -k]); }
    else { cb = Math.round(base * 0.3); lines.push(['ни царапины', cb]); }
  } else if (o.cond === 'notail') {
    if ((ctx.copD || 1e9) > CONDS.notail.r) { cb = Math.round(base * 0.5); lines.push(['без хвоста', cb]); }
    else { const k = Math.round(pay * 0.3); pay -= k; lines.push(['привёз хвост', -k]); }
  } else if (o.cond === 'style') {
    if (o.sty >= CONDS.style.need) { cb = Math.round(base * 0.6); lines.push(['с понтами', cb]); }
  }
  let total = pay + tip + cb;
  const m = Math.max(1, ctx.mult || 1);
  if (total > 0 && m > 1.001) { const st = Math.round(total * (m - 1)); lines.push(['стиль ×' + fmtMult(m), st]); total += st; }
  return { base: base, total: Math.max(0, Math.round(total)), tip: tip + cb, lines: lines, late: left < 0, broke: o.cond === 'fragile' && o.hits >= CONDS.fragile.hits };
}
export function fmtMult(m) { return String(Math.round(m * 100) / 100).replace('.', ','); }

/* ---------- текст для карточки и подсказка к условию ---------- */
export function condHint(o) {
  if (!o || !o.cond) return '';
  return ({ fragile: 'хрупкое: ' + o.item + ' - не разбей', notail: 'без хвоста: оторвись от полиции до адреса', hot: 'горячее: времени меньше, чаевые двойные', style: 'с понтами: набери по пути ' + CONDS.style.need + ' стиля' })[o.cond];
}
export function condLine(o, styleNow) {
  if (!o || !o.cond) return '';
  const C = CONDS[o.cond];
  if (o.cond === 'fragile') return C.t + ' ' + '●●●'.slice(0, CONDS.fragile.hits - o.hits) + '○○○'.slice(0, o.hits);
  if (o.cond === 'style') return C.t + ' ' + Math.min(C.need, Math.round(o.sty + (styleNow || 0))) + '/' + C.need;
  return C.t;
}
