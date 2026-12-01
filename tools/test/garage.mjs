// Гараж без браузера (этап 5.3): цены, покупка, прокачка и её влияние на характеристики, внешний вид, упаковка для сети.
//   node tools/test/garage.mjs
import { SHOP, SHOP_BY, UPG, UPG_MAX, upgPrice, carSpec, garDefaults, buyCar, buyUpg, equip, cosOf, upOf, lookPack, lookUnpack, modelOpts, modelKey, PAINTS, RIMS, STICKERS, RACKS, LOOKS, NO_RACK } from '../../game/src/play/garage.js';
import { VEH } from '../../game/src/vehicles/specs.js';

let n = 0, bad = 0;
function ok(c, m) { n++; if (!c) { bad++; console.log('FAIL', m); } }

// каталог: все машины есть в VEH, цены растут, у каждой роль
let prev = -1;
SHOP.forEach(function (c) { ok(!!VEH[c.id], 'VEH ' + c.id); ok(c.price >= prev, 'цены по возрастанию ' + c.id); prev = c.price; ok(c.role.length > 8, 'роль ' + c.id); });
ok(SHOP_BY.gazel.perk.slots === 2 && SHOP_BY.paz.perk.slots === 3, 'Газель - 2 заказа, ПАЗик - 3');

// прокачка: цены растут по ступеням, у дорогих машин дороже, после 5 - null
UPG.forEach(function (u) { ok(!!u.n, 'имя ' + u.k); });
for (let l = 0; l < UPG_MAX; l++) ok(upgPrice('zhiga', l + 1) === null || upgPrice('zhiga', l + 1) > upgPrice('zhiga', l), 'цена ступени растёт ' + l);
ok(upgPrice('zhiga', 5) === null, 'после 5-й - максимум');
ok(upgPrice('sport', 0) > upgPrice('zhiga', 0), 'спорткар дороже Жиги');
let full = 0; for (let l = 0; l < UPG_MAX; l++) full += upgPrice('zhiga', l);
console.log('прокачка Жиги: линия', full, '₽, все пять', full * 5, '₽; первая ступень', upgPrice('zhiga', 0), '₽, спорткар', upgPrice('sport', 0), '₽');

// характеристики: прокачка улучшает, ноль - как было
const z0 = carSpec(VEH.zhiga, {}), z5 = carSpec(VEH.zhiga, { eng: 5, sus: 5, tire: 5, arm: 5, nit: 5 });
ok(z0.max === VEH.zhiga.max && z0.acc === VEH.zhiga.acc && z0.arm === VEH.zhiga.arm && z0.latG === VEH.zhiga.latG, 'без прокачки - сток');
ok(z5.max > z0.max * 1.1 && z5.max < z0.max * 1.15, 'мотор 5: +10..15% скорости (' + (z5.max / z0.max).toFixed(3) + ')');
ok(z5.acc > z0.acc * 1.25, 'мотор 5: разгон +30%');
ok(z5.arm < z0.arm * 0.6, 'броня 5: урона меньше на 45%');
ok(z5.latG > z0.latG * 1.15, 'шины 5: сцепление +20%');
ok(z5.rollK < z0.rollK, 'подвеска: меньше крена');
ok(z5.nitD < 1 && z5.nitC > 1, 'нитро: дольше и быстрее');
ok(carSpec(VEH.nine, {}, SHOP_BY.nine.perk).nitC === 1.5, 'Девятка: нитро ×1,5');
ok(z5.kmh > VEH.zhiga.kmh, 'паспорт: км/ч растут');
ok(carSpec(VEH.zhiga, { eng: 99 }).max === carSpec(VEH.zhiga, { eng: 5 }).max, 'больше 5 не бывает');

// профиль: покупка, выбор, прокачка, деньги
const g = garDefaults(null);
ok(g.cur === 'zhiga' && g.own.length === 1, 'новый профиль: только Жига');
ok(cosOf(g, 'zhiga').k === 'bag' && cosOf(g, 'nine').k === 'none', 'у Жиги пакет на крыше, у остальных - нет');
let r = buyCar(g, 'nine', 5000); ok(!r.ok && r.need === 4000, 'не хватает 4000');
r = buyCar(g, 'nine', 9000); ok(r.ok && r.price === 9000 && g.cur === 'nine', 'купил Девятку и сел в неё');
ok(!buyCar(g, 'nine', 1e6).ok, 'второй раз не купить');
ok(!buyCar(g, 'vesta', 1e6).ok, 'служебную не купить');
r = buyUpg(g, 'zhiga', 'eng', 10000); ok(r.ok && r.lvl === 1 && upOf(g, 'zhiga').eng === 1, 'мотор 1 на Жигу');
ok(upOf(g, 'nine').eng === 0, 'прокачка у каждой машины своя');
ok(!buyUpg(g, 'sport', 'eng', 1e6).ok, 'на чужую машину нельзя');
for (let i = 0; i < 6; i++) buyUpg(g, 'zhiga', 'arm', 1e6); ok(upOf(g, 'zhiga').arm === 5, 'броня упирается в 5');

// внешний вид: покупка один раз, потом бесплатно на любой машине
r = equip(g, 'zhiga', 'p', 'gold', 100); ok(!r.ok, 'золото за 100 не купить');
r = equip(g, 'zhiga', 'p', 'gold', 5000); ok(r.ok && r.price === 4000 && cosOf(g, 'zhiga').p === 'gold', 'золото на Жигу за 4000');
r = equip(g, 'nine', 'p', 'gold', 0); ok(r.ok && r.price === 0 && cosOf(g, 'nine').p === 'gold', 'купленное - бесплатно на другой машине');
r = equip(g, 'zhiga', 'o', 'courier', 2000); ok(r.ok && g.look === 'courier', 'образ курьера');
r = equip(g, 'nine', 'k', 'bag', 0); ok(r.ok && cosOf(g, 'nine').k === 'bag', 'пакет на крыше бесплатно');
g.own.push('gazel'); r = equip(g, 'gazel', 'k', 'tree', 1e6); ok(!r.ok, 'на Газель ёлку на крышу не поставить');
ok(cosOf(g, 'gazel').k === 'none', 'у Газели без багажника');

// сеть: упаковка и распаковка, мусор - в сток
const lk = lookPack(g, 'zhiga'), u = lookUnpack(lk);
ok(lk.length < 48, 'строка вида короткая (' + lk + ')');
ok(u.p === 'gold' && u.o === 'courier' && u.k === 'bag', 'распаковка');
const junk = lookUnpack('xx.<script>.1.2'); ok(junk.p === 'stock' && junk.r === 'stock' && junk.s === 'none' && junk.o === 'classic', 'мусор - сток');
ok(lookUnpack(undefined).p === 'stock', 'старая версия без поля - сток');
const mo = modelOpts('zhiga', u, 'courier'); ok(mo.paint === '#c9a227' && mo.shirt && mo.rack === 'bag', 'параметры модели');
ok(modelOpts('gazel', { p: 'stock', r: 'stock', s: 'none', k: 'tree' }, 'classic').rack === 'none', 'Газель - без багажника в модели');
ok(modelKey('zhiga', u, 'courier') !== modelKey('zhiga', u, 'classic'), 'ключ модели меняется с образом');
[PAINTS, RIMS, STICKERS, RACKS, LOOKS].forEach(function (L) { ok(L[0].price === 0, 'первый вариант бесплатный'); const ids = L.map(function (x) { return x.id; }); ok(new Set(ids).size === ids.length, 'id без повторов'); ids.forEach(function (id) { ok(id.indexOf('.') < 0 && id.length <= 8, 'короткий id ' + id); }); });
ok(Object.keys(NO_RACK).every(function (id) { return !!VEH[id]; }), 'NO_RACK - настоящие машины');

console.log(bad ? bad + ' из ' + n + ' проверок провалено' : 'гараж: ' + n + ' проверок - ок');
process.exit(bad ? 1 : 0);
