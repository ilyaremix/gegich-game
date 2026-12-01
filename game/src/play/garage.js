// Гараж и прокачка (этап 5.3): машины с ролями, прокачка, внешний вид, образы Гегича.
// Логика без зависимостей от игры (проверяется в node: tools/test/garage.mjs). Профиль - объект `g`
// (PROF.gar), его хранит ui/profile.js. Деньги - PROF.money, их передаёт и списывает вызывающий.
//
// Онлайн: прокачка и роли не действуют - у Жиги в «Погоне» с друзьями стоковые характеристики
// (класс «четвёрка»), а внешний вид (краска, диски, наклейки, багажник, образ) видят все (поле `lk`).

/* ---------- машины: цена, роль (что умеет), перк ---------- */
// перк: payK - оплата заказов, slots - заказов сразу, sightK - дальность, с которой замечает спокойный патруль,
// nitC - зарядка нитро, spikes - шипы не пробивают, bandit - бандиты не стреляют, arrestK - скорость задержания
import { seasonCos, itemTheme, itemTier } from './season.js';
export const SHOP = [
  { id: 'zhiga', short: 'своя, с пакетом', price: 0, role: 'Своя. Багажник с пакетом, всё по-честному', perk: {} },
  { id: 'nine', short: 'нитро быстрее', price: 9000, role: 'Лёгкая: нитро заряжается в полтора раза быстрее', perk: { nitC: 1.5 } },
  { id: 'taxi', short: '+20% к оплате', price: 12000, role: 'Шашечки: клиенты платят на 20% больше', perk: { payK: 1.2 } },
  { id: 'priora', short: 'тонировка 100%', price: 15000, role: 'Тонировка 100%: патруль замечает с 40 м, а не с 60', perk: { sightK: 0.67 } },
  { id: 'gazel', short: '2 заказа сразу', price: 18000, role: 'Медленная, но берёт 2 заказа сразу', perk: { slots: 2 } },
  { id: 'uazC', short: 'шипы не страшны', price: 22000, role: 'Проходимый: шипы не пробивают колёса', perk: { spikes: 1 } },
  { id: 'merc', short: 'бандиты свои', price: 32000, role: 'Бандиты за своего - не стреляют. Тяжёлый и крепкий', perk: { bandit: 1 } },
  { id: 'paz', short: '3 заказа сразу', price: 40000, role: 'Маршрутка: 3 заказа сразу, но еле едет', perk: { slots: 3 } },
  { id: 'sport', short: 'быстрый, хрупкий', price: 55000, role: 'Быстрый, но хрупкий', perk: {} },
  { id: 'kamaz', short: 'не задержать', price: 75000, role: 'Танк: задержать вдвое труднее', perk: { arrestK: 0.5 } },
];
export const SHOP_BY = {}; SHOP.forEach(function (c) { SHOP_BY[c.id] = c; });
// служебные - только посмотреть
export const SERVICE = { vesta: 'Служебная: на ней ездит полиция', uaz: 'Служебный УАЗ второго экипажа ДПС', omon: 'ОМОН на «буханке»: приезжает на пять звёзд' };
// на этих багажник на крышу не ставится (крыша высокая или её нет)
export const NO_RACK = { gazel: 1, paz: 1, kamaz: 1 };

/* ---------- прокачка: 5 ступеней по 5 линиям ---------- */
export const UPG = [
  { k: 'eng', n: 'Мотор', d: 'скорость и разгон' },
  { k: 'sus', n: 'Подвеска', d: 'руль, меньше крена' },
  { k: 'tire', n: 'Шины', d: 'держат в повороте' },
  { k: 'arm', n: 'Броня', d: 'меньше урона' },
  { k: 'nit', n: 'Нитро', d: 'дольше и быстрее заряд' },
];
export const UPG_MAX = 5;
const UPG_K = [1, 1.6, 2.4, 3.4, 4.6];
function r50(v) { return Math.round(v / 50) * 50; }
export function upgBase(id) { const c = SHOP_BY[id]; return r50(600 + (c ? c.price : 0) * 0.035); }
/** цена следующей ступени (null - уже максимум) */
export function upgPrice(id, lvl) { return lvl >= UPG_MAX ? null : r50(upgBase(id) * UPG_K[lvl]); }

/** характеристики машины с прокачкой и перком. base - VEH[id] (src/vehicles/specs.js), up - {eng, sus, tire, arm, nit} */
export function carSpec(base, up, perk) {
  const L = function (k) { return Math.max(0, Math.min(UPG_MAX, (up && up[k]) || 0)); }, s = Object.assign({}, base);
  const e = L('eng'), su = L('sus'), t = L('tire'), a = L('arm'), n = L('nit');
  s.max = base.max * (1 + 0.025 * e); s.acc = base.acc * (1 + 0.06 * e); s.kmh = Math.round((base.kmh || base.max * 3.6) * (1 + 0.025 * e));
  s.turn = base.turn * (1 + 0.035 * su); if (base.yawK) s.yawK = base.yawK * (1 + 0.05 * su);
  if (base.rollK) s.rollK = base.rollK * (1 - 0.1 * su); if (base.pitchK) s.pitchK = base.pitchK * (1 - 0.1 * su);
  if (base.latG) s.latG = base.latG * (1 + 0.04 * t); s.grip = base.grip * (1 + 0.04 * t);
  s.arm = base.arm * (1 - 0.09 * a);
  s.nitD = 1 / (1 + 0.16 * n); // расход нитро: дольше горит
  s.nitC = (1 + 0.12 * n) * ((perk && perk.nitC) || 1); // зарядка
  s.up = { eng: e, sus: su, tire: t, arm: a, nit: n };
  return s;
}

/* ---------- внешний вид ---------- */
// p - краска, r - диски, s - наклейки, k - багажник, o - образ Гегича. Купленное доступно на всех машинах.
export const PAINTS = [
  { id: 'stock', n: 'родная', c: null, price: 0 },
  { id: 'white', n: 'белая ночь', c: '#e6e2d6', price: 600 },
  { id: 'asph', n: 'мокрый асфальт', c: '#4f565e', price: 600 },
  { id: 'cherry', n: 'вишня', c: '#7d0f12', price: 700 },
  { id: 'egg', n: 'баклажан', c: '#3a1d3f', price: 800 },
  { id: 'coffee', n: 'кофе с молоком', c: '#b08a64', price: 800 },
  { id: 'navy', n: 'Балтика', c: '#1f4f8a', price: 900 },
  { id: 'khaki', n: 'хаки', c: '#55603a', price: 900 },
  { id: 'orange', n: 'оранж', c: '#e5720e', price: 1000 },
  { id: 'lime', n: 'кислота', c: '#86d43a', price: 1200 },
  { id: 'pink', n: 'фламинго', c: '#f2709f', price: 1200 },
  { id: 'black', n: 'чёрный бумер', c: '#0b0b0d', price: 1500 },
  { id: 'gold', n: 'золото', c: '#c9a227', price: 4000 },
];
export const RIMS = [
  { id: 'stock', n: 'родные', price: 0 },
  { id: 'steel', n: 'штамповка', price: 500, o: { rim: 'steel', rimC: '#9ca2aa', rimK: 0.55 } },
  { id: 'star', n: 'литьё «звезда»', price: 1500, o: { rim: 'alloy', spokes: 5, rimC: '#c4c9cf', rimK: 0.62 } },
  { id: 'black', n: 'чёрные', price: 1800, o: { rim: 'alloy', spokes: 7, rimC: '#1c1d21', rimR: 0.4, rimM: 0.6, rimK: 0.64 } },
  { id: 'chrome', n: 'хром', price: 3000, o: { rim: 'alloy', spokes: 8, rimC: '#eef2f6', rimR: 0.08, rimM: 1, rimK: 0.66, spokeW: 0.045 } },
  { id: 'gold', n: 'золотые', price: 6000, o: { rim: 'alloy', spokes: 6, twin: true, rimC: '#d4a93a', rimR: 0.18, rimM: 1, rimK: 0.66 } },
];
export const STICKERS = [
  { id: 'none', n: 'без наклеек', price: 0 },
  { id: 'paket', n: '«ПАКЕТНЫЙ РЕЖИМ»', price: 700 },
  { id: 'spb', n: '«ПИТЕР»', price: 600 },
  { id: 'sale', n: '«ПРОДАЮ»', price: 500 },
  { id: 'num', n: 'гоночный номер', price: 900 },
  { id: 'gegich', n: '«ГЕГИЧ ЗА РУЛЁМ»', price: 1000 },
  { id: 'flame', n: 'пламя', price: 1500 },
];
export const RACKS = [
  { id: 'none', n: 'без багажника', price: 0 },
  { id: 'bag', n: 'пакет', price: 0 },
  { id: 'boxes', n: 'коробки', price: 600 },
  { id: 'checked', n: 'клетчатый баул', price: 800 },
  { id: 'mattress', n: 'матрас', price: 900 },
  { id: 'tree', n: 'ёлка', price: 1200 },
];
// образ: цвета верха, низа и обуви (перекрашивает белую куртку, джинсы и кроссовки Гегича; null - как есть)
export const LOOKS = [
  { id: 'classic', n: 'классика', d: 'белая куртка, джинсы', price: 0, top: null, bot: null, shoe: null },
  { id: 'courier', n: 'курьер', d: 'жёлтая куртка, тёмные джинсы', price: 1500, top: '#f2c21b', bot: '#232a38', shoe: null },
  { id: 'sport', n: 'спортивка', d: 'красный костюм, белые кроссовки', price: 2000, top: '#c4161c', bot: '#b3141a', shoe: null },
  { id: 'leather', n: 'кожанка', d: 'девяностые: кожа и чёрные джинсы', price: 2500, top: '#1e1a18', bot: '#1c1d22', shoe: '#141416' },
  { id: 'night', n: 'ночной', d: 'всё тёмно-синее', price: 3000, top: '#1b2540', bot: '#141b2e', shoe: '#20283c' },
  { id: 'gold', n: 'мажор', d: 'золотой пиджак', price: 10000, top: '#c9a227', bot: '#16161a', shoe: '#ece6d6' },
];
// этап 7.6: вещи сезонов (sz - номер темы с 1): не продаются, только награда сезона (play/season.js)
['p', 'r', 's', 'o'].forEach(function (k) { const L = { p: PAINTS, r: RIMS, s: STICKERS, o: LOOKS }[k]; seasonCos(k).forEach(function (it) { L.push(it); }); });
export const COS = { p: PAINTS, r: RIMS, s: STICKERS, k: RACKS, o: LOOKS };
export const COS_N = { p: 'Краска', r: 'Диски', s: 'Наклейки', k: 'Багажник', o: 'Образ' };
export function cosItem(kind, id) { const L = COS[kind] || []; for (let i = 0; i < L.length; i++) if (L[i].id === id) return L[i]; return L[0]; }

/* ---------- профиль гаража ---------- */
export function garDefaults(g) {
  g = g && typeof g === 'object' ? g : {};
  if (!SHOP_BY[g.cur]) g.cur = 'zhiga';
  if (!Array.isArray(g.own)) g.own = ['zhiga']; if (g.own.indexOf('zhiga') < 0) g.own.unshift('zhiga');
  g.own = g.own.filter(function (id) { return !!SHOP_BY[id]; });
  if (g.own.indexOf(g.cur) < 0) g.cur = 'zhiga';
  if (!g.up || typeof g.up !== 'object') g.up = {};
  if (!g.cos || typeof g.cos !== 'object') g.cos = {};
  if (!g.have || typeof g.have !== 'object') g.have = {};
  ['p', 'r', 's', 'k', 'o'].forEach(function (k) { if (!Array.isArray(g.have[k])) g.have[k] = []; const free = COS[k].filter(function (x) { return !x.price && !x.sz; }).map(function (x) { return x.id; }); free.forEach(function (id) { if (g.have[k].indexOf(id) < 0) g.have[k].push(id); }); });
  if (!g.look || !g.have.o.indexOf || g.have.o.indexOf(g.look) < 0) g.look = 'classic';
  return g;
}
export function owns(g, id) { return g.own.indexOf(id) >= 0; }
export function upOf(g, id) { const u = g.up[id] || {}; return { eng: u.eng || 0, sus: u.sus || 0, tire: u.tire || 0, arm: u.arm || 0, nit: u.nit || 0 }; }
/** внешний вид машины: { p, r, s, k } (у Жиги по умолчанию багажник с пакетом) */
export function cosOf(g, id) {
  const c = g.cos[id] || {};
  return { p: c.p || 'stock', r: c.r || 'stock', s: c.s || 'none', k: NO_RACK[id] ? 'none' : (c.k || (id === 'zhiga' ? 'bag' : 'none')) };
}
/** покупка машины: { ok, err, price } (деньги списывает вызывающий по price) */
export function buyCar(g, id, money) {
  const c = SHOP_BY[id]; if (!c) return { ok: false, err: 'не продаётся' };
  if (owns(g, id)) return { ok: false, err: 'уже твоя' };
  if (money < c.price) return { ok: false, err: 'не хватает', need: c.price - money };
  g.own.push(id); g.cur = id; return { ok: true, price: c.price };
}
export function selectCar(g, id) { if (!owns(g, id)) return false; g.cur = id; return true; }
export function buyUpg(g, id, k, money) {
  if (!owns(g, id)) return { ok: false, err: 'сначала купи машину' };
  const u = upOf(g, id), lvl = u[k]; if (lvl === undefined) return { ok: false, err: '?' };
  const price = upgPrice(id, lvl); if (price === null) return { ok: false, err: 'максимум' };
  if (money < price) return { ok: false, err: 'не хватает', need: price - money };
  u[k] = lvl + 1; g.up[id] = u; return { ok: true, price: price, lvl: lvl + 1 };
}
/** надеть/купить вещь внешнего вида. kind: p r s k (на машину id) или o (образ Гегича) */
export function equip(g, id, kind, item, money) {
  const it = (COS[kind] || []).filter(function (x) { return x.id === item; })[0]; if (!it) return { ok: false, err: '?' };
  if (kind !== 'o' && !owns(g, id)) return { ok: false, err: 'сначала купи машину' };
  if (kind === 'k' && NO_RACK[id] && item !== 'none') return { ok: false, err: 'на крышу не встанет' };
  let price = 0;
  if (g.have[kind].indexOf(item) < 0) {
    if (it.sz) return { ok: false, err: 'награда сезона: ступень ' + itemTier(kind), season: itemTheme(it.id) };
    if (money < it.price) return { ok: false, err: 'не хватает', need: it.price - money };
    price = it.price; g.have[kind].push(item);
  }
  if (kind === 'o') g.look = item; else { const c = cosOf(g, id); c[kind] = item; g.cos[id] = c; }
  return { ok: true, price: price };
}

/* ---------- вид в сеть: короткая строка «краска.диски.наклейки.багажник.образ» ---------- */
export function lookPack(g, id) { const c = cosOf(g, id); return [c.p, c.r, c.s, c.k, g.look].join('.'); }
export function lookUnpack(s) {
  const a = String(s || '').split('.'), ok = function (kind, v, def) { return (COS[kind] || []).some(function (x) { return x.id === v; }) ? v : def; };
  return { p: ok('p', a[0], 'stock'), r: ok('r', a[1], 'stock'), s: ok('s', a[2], 'none'), k: ok('k', a[3], 'bag'), o: ok('o', a[4], 'classic') };
}
/** параметры модели машины (buildVehicle): краска, диски, наклейки, багажник, рубашка водителя */
export function modelOpts(id, cos, look) {
  const p = cosItem('p', cos.p), r = cosItem('r', cos.r), lk = cosItem('o', look);
  const o = {};
  if (p.c) o.paint = p.c;
  if (r.o) o.rims = r.o;
  if (cos.s && cos.s !== 'none') o.sticker = cos.s;
  o.rack = NO_RACK[id] ? 'none' : (cos.k || 'none');
  if (lk.top) o.shirt = lk.top;
  return o;
}
export function modelKey(id, cos, look) { return [id, cos.p, cos.r, cos.s, NO_RACK[id] ? 'none' : cos.k, look].join('|'); }
