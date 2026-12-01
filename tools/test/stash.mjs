// Заначки без браузера (этап 7.4): выбор мест (разброс, фильтр, повторяемость), найденные из профиля, подсказка. node tools/test/stash.mjs
import { STASH_N, STASH_ITEMS, STASH_ALL, pickStashes, foundSet, hintCircle, nearestHidden } from '../../game/src/play/stash.js';

let fails = 0, n = 0;
function ok(c, msg) { n++; if (!c) { fails++; console.log('FAIL', msg); } else if (process.env.V) console.log('ok  ', msg); }
let sd = 5; const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };

ok(STASH_ITEMS.length >= STASH_N && STASH_ITEMS.every((i) => i.t && i.pay > 0 && !/—/.test(i.t)), 'на каждое место - находка с деньгами, без длинного тире');
ok(STASH_ALL >= 10000, 'за все заначки - большая награда');
// кандидаты: дворы и сады по городу 3x3 км, часть «плохих» (в воде)
const C = []; for (let i = 0; i < 900; i++) C.push({ x: rnd() * 3000 - 1500, z: rnd() * 3000 - 1500, k: rnd() < 0.55 ? 'yard' : 'park', bad: rnd() < 0.2 });
const okF = (x, z) => !C.find((c) => c.x === x && c.z === z).bad;
const A = pickStashes(C.map((c) => Object.assign({}, c)), STASH_N, 7744, okF, 230);
ok(A.length === STASH_N, 'мест ровно ' + STASH_N + ': ' + A.length);
let minD = Infinity; for (let i = 0; i < A.length; i++) for (let j = i + 1; j < A.length; j++) minD = Math.min(minD, Math.hypot(A[i].x - A[j].x, A[i].z - A[j].z));
ok(minD >= 230, 'заначки не кучей: ближайшие в ' + Math.round(minD) + ' м');
ok(A.every((a) => okF(a.x, a.z)), 'только хорошие места');
const yards = A.filter((a) => a.k === 'yard').length; ok(yards >= 10 && yards <= 18, 'дворов ' + yards + ', садов ' + (A.length - yards));
ok(A.every((a, i) => a.id === i && a.it === STASH_ITEMS[i]), 'у места постоянный номер и своя находка');
const B = pickStashes(C.slice().reverse().map((c) => Object.assign({}, c)), STASH_N, 7744, okF, 230);
ok(B.every((b, i) => b.x === A[i].x && b.z === A[i].z), 'те же места при другом порядке кандидатов (номера в профиле не съедут)');
const few = pickStashes(C.slice(0, 40).map((c) => Object.assign({}, c)), STASH_N, 7744, okF, 230);
ok(few.length <= STASH_N && few.length > 0, 'мало кандидатов - сколько найдётся, без ошибки: ' + few.length);
// найденные
const F = foundSet([0, 3, 3, 'x', -1, 99, 2.5, 7]); ok(F.size === 3 && F.has(0) && F.has(3) && F.has(7), 'найденные из профиля: мусор отброшен');
ok(foundSet(null).size === 0 && foundSet({}).size === 0, 'пустой или испорченный профиль - ничего не найдено');
// подсказка
let inside = 0; for (let i = 0; i < 300; i++) { const h = hintCircle(A[0], rnd, 70); if (Math.hypot(h.x - A[0].x, h.z - A[0].z) <= h.r * 0.6 + 1e-6) inside++; }
ok(inside === 300, 'заначка всегда внутри круга подсказки, но не в центре');
const nh = nearestHidden(A, new Set([A[1].id]), A[1].x, A[1].z, 120);
ok(nh && nh.id !== A[1].id && Math.hypot(nh.x - A[1].x, nh.z - A[1].z) >= 120, 'подсказка - ближайшая ненайденная, не та, что рядом');
ok(nearestHidden(A, new Set(A.map((a) => a.id)), 0, 0) === null, 'всё найдено - подсказок нет');
console.log(fails ? 'ОШИБОК: ' + fails + ' из ' + n : 'всё хорошо: ' + n + ' проверок');
process.exit(fails ? 1 : 0);
