// Этап 7.6: сезоны без браузера - календарь, ступени, награды, новый сезон, второй круг тем, вещи в гараже.
// node tools/test/season.mjs
import { EPOCH, LEN, DAY, TIERS, TOTAL, THEMES, tierCost, seasonAt, daysLeft, tierOf, seasonSync, rewards, reward, itemId, itemTheme, itemTier, seasonCos, ITEM_SUB } from '../../game/src/play/season.js';
import { COS, garDefaults, equip, lookUnpack, lookPack, modelOpts, cosOf } from '../../game/src/play/garage.js';

let ok = 0, bad = 0;
function check(name, cond, info) { if (cond) ok++; else { bad++; console.log('FAIL', name, info === undefined ? '' : JSON.stringify(info)); } }

// календарь
const s1 = seasonAt(EPOCH + 3600e3);
check('1 декабря 2026 - сезон 1, тема «Пакетный Новый год»', s1.n === 1 && s1.t === 0 && /Новый год/.test(s1.th.n), s1);
check('начало - 01.12 00:00 МСК', new Date(EPOCH).toISOString() === '2026-11-30T21:00:00.000Z');
check('до начала (часы отстают) - тоже сезон 1', seasonAt(EPOCH - 5 * DAY).n === 1);
check('через 28 дней - сезон 2', seasonAt(EPOCH + LEN).n === 2 && seasonAt(EPOCH + LEN - 1).n === 1);
check('конец сезона 1 - 29.12 00:00 МСК', new Date(s1.end).toISOString() === '2026-12-28T21:00:00.000Z');
check('13 тем - год, потом по кругу', THEMES.length === 13 && seasonAt(EPOCH + 13 * LEN).t === 0 && seasonAt(EPOCH + 13 * LEN).n === 14);
check('дней до конца: в первый день 28, в последний 1', daysLeft(s1, EPOCH + 1000) === 28 && daysLeft(s1, s1.end - 1000) === 1);
const months = THEMES.map(function (th, t) { return new Date(EPOCH + t * LEN + 14 * DAY).getUTCMonth() + 1; });
check('темы к месяцам: Масленица в феврале, корюшка в марте, белые ночи в июне-июле, мосты в октябре', months[2] === 2 && months[3] === 3 && (months[7] === 6 || months[7] === 7) && months[11] === 10, months);

// ступени
check('ступень 1 - 220 репутации, 20 - 600, всего 8 200', tierCost(1) === 220 && tierCost(20) === 600 && TOTAL === 8200, TOTAL);
check('tierOf: 0 / 219 / 220 / всё', tierOf(0).tier === 0 && tierOf(219).tier === 0 && tierOf(220).tier === 1 && tierOf(220).cur === 0 && tierOf(TOTAL).max && tierOf(TOTAL + 9999).tier === TIERS);
check('tierOf: мусор - ноль', tierOf(NaN).tier === 0 && tierOf(-50).tier === 0);
THEMES.forEach(function (th, t) {
  const R = rewards(t), kinds = R.filter(function (w) { return w.kind !== 'm'; }).map(function (w) { return w.k + w.kind; }).join(',');
  check('тема ' + (t + 1) + ': вещи на 4, 8, 12, 16', kinds === '4r,8s,12p,16o', kinds);
  check('тема ' + (t + 1) + ': на 20 - 5 000 ₽', R[19].kind === 'm' && R[19].v === 5000);
  check('тема ' + (t + 1) + ': надписи значка влезают', th.sh.t1.length <= 9 && th.sh.t2.length <= 14 && /^#[0-9a-f]{6}$/.test(th.p.c), th.sh);
});
const money = rewards(0).reduce(function (a, w) { return a + (w.kind === 'm' ? w.v : 0); }, 0);
check('денег за всю линейку 20 тыс.', money >= 20000 && money < 26000, money);

// сверка
const g = garDefaults({});
check('вещи сезона бесплатно не выдаются', g.have.p.indexOf('z1p') < 0 && g.have.o.indexOf('z1o') < 0);
let r = seasonSync(undefined, 5000, EPOCH + DAY, g.have);
check('первое знакомство: отсчёт с текущей репутации', r.S.n === 1 && r.S.xp0 === 5000 && r.tier === 0 && r.got.length === 0, r.S);
r = seasonSync(r.S, 5000 + 219, EPOCH + DAY, g.have);
check('219 - ещё ничего', r.got.length === 0);
r = seasonSync(r.S, 5000 + 220, EPOCH + DAY, g.have);
check('220 - ступень 1, +450 ₽', r.got.length === 1 && r.got[0].k === 1 && r.money === 450, r.got);
r = seasonSync(r.S, 5000 + 220, EPOCH + DAY, g.have);
check('повторная сверка - без повторных наград', r.got.length === 0 && r.money === 0);
r = seasonSync(r.S, 5000 + TOTAL, EPOCH + 20 * DAY, g.have);
check('вся линейка: 19 наград, вещи в гараже', r.got.length === 19 && g.have.r.indexOf('z1r') >= 0 && g.have.s.indexOf('z1s') >= 0 && g.have.p.indexOf('z1p') >= 0 && g.have.o.indexOf('z1o') >= 0, r.got.map(function (w) { return w.k; }));
check('деньги - всё, кроме ступени 1 и вещей', r.money === money - 450, r.money);
const S1 = r.S;
r = seasonSync(S1, 5000 + TOTAL + 300, EPOCH + LEN + DAY, g.have);
check('новый сезон: с нуля, отсчёт с текущей репутации', r.S.n === 2 && r.S.xp0 === 5000 + TOTAL + 300 && r.S.got.length === 0 && r.se.t === 1);
// второй круг: тема 1 снова через 13 сезонов, вещи уже есть - деньгами
const g2 = garDefaults({}); seasonSync({ n: 1, xp0: 0, got: [] }, TOTAL, EPOCH + DAY, g2.have);
r = seasonSync({ n: 14, xp0: 0, got: [] }, TOTAL, EPOCH + 13 * LEN + DAY, g2.have);
const subs = r.got.filter(function (w) { return w.sub; });
check('второй круг темы: вещи уже есть - по 1 500 ₽', subs.length === 4 && subs.every(function (w) { return w.v === ITEM_SUB; }) && r.money === money + 4 * ITEM_SUB, r.money);
// облако откатило репутацию - не в минус
r = seasonSync({ n: 1, xp0: 9000, got: [] }, 4000, EPOCH + DAY, garDefaults({}).have);
check('репутация меньше, чем на начало сезона (облако) - отсчёт с неё', r.S.xp0 === 4000 && r.got.length === 0);
r = seasonSync({ n: 1, xp0: 'x', got: 5 }, 300, EPOCH + DAY, garDefaults({}).have);
check('мусор в состоянии - новое состояние', r.S.xp0 === 300 && Array.isArray(r.S.got));
r = seasonSync(null, 1e9, EPOCH + DAY, null);
check('без гаража не падает', r.S.n === 1);

// вещи в гараже и в сети
const ids = {}; let dup = 0; ['p', 'r', 's', 'o'].forEach(function (k) { COS[k].forEach(function (it) { if (ids[k + it.id]) dup++; ids[k + it.id] = 1; }); });
check('id вещей не повторяются', dup === 0);
check('в списках по 13 вещей сезона', ['p', 'r', 's', 'o'].every(function (k) { return COS[k].filter(function (it) { return it.sz; }).length === 13; }));
check('itemTheme / itemTier', itemTheme('z12o') === 11 && itemTheme('gold') === -1 && itemTier('s') === 8 && itemTier('o') === 16);
const g3 = garDefaults({});
let e = equip(g3, 'zhiga', 'p', 'z1p', 1e6);
check('вещь сезона не купить', !e.ok && /сезон/.test(e.err) && /12/.test(e.err) && g3.have.p.indexOf('z1p') < 0, e);
e = equip(g3, 'zhiga', 'o', 'z3o', 1e6);
check('образ сезона не купить', !e.ok && /16/.test(e.err));
seasonSync({ n: 1, xp0: 0, got: [] }, TOTAL, EPOCH + DAY, g3.have);
e = equip(g3, 'zhiga', 'p', 'z1p', 0);
check('полученная краска надевается бесплатно', e.ok && e.price === 0 && cosOf(g3, 'zhiga').p === 'z1p');
equip(g3, 'zhiga', 'r', 'z1r', 0); equip(g3, 'zhiga', 's', 'z1s', 0); equip(g3, 'zhiga', 'o', 'z1o', 0);
const pk = lookPack(g3, 'zhiga'), up = lookUnpack(pk);
check('вид с вещами сезона уходит в сеть и читается', pk === 'z1p.z1r.z1s.bag.z1o' && up.p === 'z1p' && up.r === 'z1r' && up.s === 'z1s' && up.o === 'z1o', pk);
const mo = modelOpts('zhiga', cosOf(g3, 'zhiga'), g3.look);
check('модель: краска, диски, значок, рубашка сезона', mo.paint === THEMES[0].p.c && mo.rims && mo.rims.spokes === 10 && mo.sticker === 'z1s' && mo.shirt === THEMES[0].o.top, mo);
// старая версия (без вещей сезона) видит стоковое: её lookUnpack - та же логика без z-вещей
const oldUnpack = function (s) { const a = String(s).split('.'), known = { p: ['stock', 'gold'], r: ['stock'], s: ['none'], k: ['bag'], o: ['classic'] }; return { p: known.p.indexOf(a[0]) >= 0 ? a[0] : 'stock', s: known.s.indexOf(a[2]) >= 0 ? a[2] : 'none', o: known.o.indexOf(a[4]) >= 0 ? a[4] : 'classic' }; };
check('старая версия: незнакомые вещи - стоковые', JSON.stringify(oldUnpack(pk)) === JSON.stringify({ p: 'stock', s: 'none', o: 'classic' }));
check('seasonCos: у дисков с 8+ спицами узкие спицы', seasonCos('r').every(function (it) { return it.o.spokes < 8 || it.o.spokeW === 0.04; }));
check('reward(): деньги растут', reward(0, 2).v < reward(0, 19).v && itemId(0, 'p') === 'z1p');

console.log(bad ? 'season: FAIL ' + bad + ' / ' + (ok + bad) : 'season: ok ' + ok);
process.exit(bad ? 1 : 0);
