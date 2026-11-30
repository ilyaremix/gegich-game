// Геймплей без браузера (этап 5): заказы, шкала стиля. node tools/test/play.mjs
import { makeOrder, orderPay, orderHit, address, shortStreet, timeLimit, basePay, CLIENTS, CONDS, condLine } from '../../game/src/play/orders.js';
import { Style, STY, HOLD, LV_PTS } from '../../game/src/play/style.js';

let fails = 0, n = 0;
function ok(c, msg) { n++; if (!c) { fails++; console.log('FAIL', msg); } }
function near(a, b, e, msg) { ok(Math.abs(a - b) <= e, msg + ' (' + a + ' vs ' + b + ')'); }

/* ---------- адреса ---------- */
ok(shortStreet('Невский проспект') === 'Невский пр.', 'проспект');
ok(shortStreet('набережная реки Фонтанки') === 'наб. Фонтанки', 'набережная реки');
ok(shortStreet('набережная канала Грибоедова') === 'наб. Грибоедова', 'набережная канала');
ok(shortStreet('улица Рубинштейна') === 'ул. Рубинштейна', 'улица');
ok(shortStreet('Садовая улица') === 'Садовая ул.', 'улица в конце');
ok(/^Троицкий мост, у \d+-го фонаря$/.test(address('Троицкий мост', 5)), 'мост: ' + address('Троицкий мост', 5));
ok(/^двор-колодец, \d+$/.test(address('', 5)), 'без улицы');
ok(address('Невский проспект', 77) === address('Невский проспект', 77), 'адрес детерминирован');

/* ---------- заказ ---------- */
const o1 = makeOrder({ spot: 17, seq: 2, x: 200, z: 0, fx: 0, fz: 0, t: 10, street: 'Невский проспект' });
const o2 = makeOrder({ spot: 17, seq: 2, x: 200, z: 0, fx: 0, fz: 0, t: 10, street: 'Невский проспект' });
ok(JSON.stringify(o1) === JSON.stringify(o2), 'заказ детерминирован');
ok(CLIENTS[o1.ci].n === o1.who && CLIENTS[o1.ci].p.indexOf(o1.phrase) >= 0, 'клиент и фраза');
let conds = {}, who = {};
for (let s = 0; s < 400; s++) { const o = makeOrder({ spot: s, seq: s % 8, x: 150, z: 0, fx: 0, fz: 0, street: 'Садовая улица' }); conds[o.cond || '-'] = (conds[o.cond || '-'] || 0) + 1; who[o.who] = 1; if (o.cond === 'fragile') ok(!!o.item, 'хрупкое с предметом'); ok(o.phrase.length <= 36, 'фраза влезает: ' + o.phrase); }
console.log('условия на 400 заказов:', JSON.stringify(conds), 'клиентов:', Object.keys(who).length, 'из', CLIENTS.length);
ok(conds['-'] > 80 && conds.fragile > 30 && conds.notail > 30 && conds.hot > 30 && conds.style > 30, 'условия выпадают все и не слишком часто');
ok(Object.keys(who).length >= CLIENTS.length - 2, 'клиенты все');
ok(timeLimit(100, '') === 30 && timeLimit(270, '') === 55 && timeLimit(270, 'hot') === 40, 'лимиты ' + [timeLimit(100, ''), timeLimit(270, ''), timeLimit(270, 'hot')]);
ok(basePay(100) === 210 && basePay(270) === 310, 'база ' + [basePay(100), basePay(270)]);

/* ---------- оплата ---------- */
function ord(cond, d) { return makeOrder({ spot: 3, seq: 1, x: d || 200, z: 0, fx: 0, fz: 0, t: 0, street: 'Невский проспект', cond: cond }); }
let o = ord(''), p = orderPay(o, { t: 5, mult: 1, copD: 30 });
ok(p.total === o.base + Math.round(o.base * 0.4) && !p.late, 'быстро - чаевые 40%: ' + JSON.stringify(p));
p = orderPay(o, { t: o.T * 0.75, mult: 1 }); near(p.total, o.base + o.base * 0.2, 1, 'на 25% времени - 20%');
p = orderPay(o, { t: o.T + 3, mult: 1 }); ok(p.late && p.total === Math.round(o.base * 0.6), 'опоздал -40%');
p = orderPay(o, { t: 5, mult: 1.5 }); ok(p.total === Math.round((o.base * 1.4) * 1.5), 'множитель стиля ×1,5: ' + p.total);
o = ord('hot'); p = orderPay(o, { t: 1, mult: 1 }); ok(p.total === o.base + Math.round(o.base * 0.8), 'горячее - двойные чаевые');
o = ord('fragile'); p = orderPay(o, { t: 1, mult: 1 }); ok(p.total === Math.round(o.base * 1.4) + Math.round(o.base * 0.3), 'хрупкое целое +30%');
ok(orderHit(o, 1, 15) && !orderHit(o, 1.2, 15) && orderHit(o, 2, 15), 'удары с паузой 0,6 с');
p = orderPay(o, { t: 3, mult: 1 }); ok(p.total < o.base * 1.4 && !p.broke, 'помял дважды: ' + p.total);
ok(orderHit(o, 3, 20) && !orderHit(o, 4, 20), 'третий удар - разбил, дальше не считается');
p = orderPay(o, { t: 3, mult: 2 }); ok(p.broke && p.total === 0, 'разбил - не платят');
ok(!orderHit(ord(''), 1, 30), 'нехрупкое - удары не считаются');
o = ord('notail'); ok(orderPay(o, { t: 1, mult: 1, copD: 200 }).total > orderPay(o, { t: 1, mult: 1, copD: 20 }).total, 'без хвоста дороже, чем с хвостом');
o = ord('style'); const ps0 = orderPay(o, { t: 1, mult: 1 }).total; o.sty = CONDS.style.need; ok(orderPay(o, { t: 1, mult: 1 }).total > ps0, 'с понтами - бонус');
ok(/^С ПОНТАМИ \d+\/600$/.test(condLine(o, 0)), 'строка условия: ' + condLine(o, 0));
ok(condLine(ord('fragile'), 0) === 'ХРУПКОЕ ●●●', 'хрупкое: ' + condLine(ord('fragile'), 0));

/* ---------- стиль ---------- */
const S = new Style();
ok(S.mult === 1 && !S.active, 'старт ×1');
S.add('near'); ok(S.chain === 120 && S.active, 'впритирку 120');
S.add('near'); ok(S.chain === Math.round(240 * 1.2), 'комбо ×1,2: ' + S.chain);
for (let i = 0; i < 30; i++) S.add('smash'); ok(S.combo === 3, 'комбо не больше ×3');
let ev = S.update(HOLD - 0.1); ok(ev.length === 0 && S.active, 'цепочка держится 2,5 с');
const ch = S.chain; ev = S.update(0.2); ok(ev.some((e) => e.e === 'bank' && e.pts === ch) && !S.active, 'в банк: ' + JSON.stringify(ev));
ok(S.total === ch && S.best === ch, 'итог и лучшая');
near(S.lv, ch / LV_PTS, 1e-6, 'шкала растёт');
const S2 = new Style(); S2.add('takedown'); S2.add('between'); S2.add('escape'); ev = S2.update(HOLD + 0.1);
ok(ev.some((e) => e.e === 'lv') && S2.mult >= 1.25, 'новое деление - событие lv, множитель ' + S2.mult);
let lv0 = S2.lv; S2.update(10); ok(S2.lv < lv0, 'шкала убывает без трюков');
const S3 = new Style(); S3.add('near'); const lost = S3.crash(); ok(lost === 120 && !S3.active && S3.chain === 0, 'удар срывает цепочку');
const S4 = new Style(); for (let i = 0; i < 60; i++) S4.hold('drift', 60, 1 / 30); ok(S4.cnt === 1 && Math.abs(S4.chain - 120) <= 1, 'дрифт 2 с = 120 очков, один шаг комбо: ' + S4.chain + ' ' + S4.cnt);
ev = S4.update(0.35); ok(ev.some((e) => e.e === 'holdEnd' && e.kind === 'drift'), 'конец дрифта - событие');
S4.hold('drift', 60, 1 / 30); ok(S4.cnt === 2, 'новый дрифт - новый шаг комбо');
const S5 = new Style(); for (let k = 0; k < 20; k++) { S5.add('takedown'); S5.update(HOLD + 0.1); } ok(S5.mult === 2 && S5.frac === 1, 'максимум ×2');
ok(Object.keys(STY).every((k) => STY[k].t), 'у всех трюков есть название');

console.log(fails ? 'ОШИБОК: ' + fails + ' из ' + n : 'всё хорошо: ' + n + ' проверок');
process.exit(fails ? 1 : 0);
