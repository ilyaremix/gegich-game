// Этап 7.4: заначки Гегича в «Свободном городе». Без зависимостей от игры - проверяется в node (tools/test/stash.mjs).
//
// По городу спрятаны 24 заначки: в тупиках дворовых проездов и в садах, подальше от больших улиц. Места выбираются из данных карты
// одним и тем же способом (зерно), поэтому у заначки постоянный номер - найденные хранятся в профиле (PROF.stash) и уезжают в облако.
// Нашёл (подъехал или подошёл ближе 4 м) - деньги в выручку смены и бонус (ремонт, нитро, патроны). Подсказки: раз в пару минут Вася
// звонит «заначка где-то у ...» - на миникарте круг 70 м, где она лежит. Нашёл все - «ПАКЕТ ПАКЕТОВ».

import { hyp } from '../core/fmath.js'; // 14: быстрый корень вместо Math.hypot
export const STASH_N = 24;
// t - что нашёл, pay - деньги, fx - бонус ('fix' ремонт, 'nitro', 'ammo', 'hp' здоровье пешком)
export const STASH_ITEMS = [
  { t: 'пакет пышек', pay: 800, fx: 'hp' }, { t: 'банка сгущёнки', pay: 600, fx: 'fix' }, { t: 'ключи от 2104', pay: 1000 },
  { t: 'блины от бабушки', pay: 900, fx: 'hp' }, { t: 'кассета 90-х', pay: 700 }, { t: 'шаверма в фольге, ещё тёплая', pay: 650, fx: 'hp' },
  { t: 'газета с корюшкой', pay: 750 }, { t: 'канистра «на чёрный день»', pay: 500, fx: 'nitro' }, { t: 'коробка патронов', pay: 500, fx: 'ammo' },
  { t: 'шапка-ушанка', pay: 700 }, { t: 'пятитысячная-самолётик', pay: 5000 }, { t: 'тельняшка', pay: 600 },
  { t: 'зонтик (в Питере не лишний)', pay: 650 }, { t: 'магнитик с разводным мостом', pay: 550 }, { t: 'подшипник от Жиги', pay: 600, fx: 'fix' },
  { t: 'гитара без одной струны', pay: 800 }, { t: 'термос с чаем', pay: 700, fx: 'hp' }, { t: 'запаска', pay: 900, fx: 'fix' },
  { t: 'пачка пакетов «на всякий»', pay: 1200 }, { t: 'бабушкины пирожки', pay: 1000, fx: 'hp' }, { t: 'ящик кваса', pay: 900, fx: 'nitro' },
  { t: 'фото Гегича в каске', pay: 1500 }, { t: 'блин размером с люк', pay: 1300, fx: 'hp' }, { t: 'конверт «на шаверму»', pay: 2000 },
];
export const STASH_ALL = 25000; // нашёл все - ПАКЕТ ПАКЕТОВ

function rng(seed) { let s = seed >>> 0; return function () { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** Места: cands - [{ x, z, k }] (k: 'yard' тупик проезда, 'park' дорожка сада), ok(x, z) - можно ли там лежать; n штук, не ближе minD друг к другу,
 *  дворов и садов поровну (как получится). Порядок кандидатов не важен: перемешиваются по зерну. */
export function pickStashes(cands, n, seed, ok, minD) {
  const r = rng(seed || 2104), L = cands.slice().sort(function (a, b) { return a.x - b.x || a.z - b.z; });
  for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)), t = L[i]; L[i] = L[j]; L[j] = t; }
  const out = [], md = minD || 220, want = { yard: Math.ceil(n * 0.6), park: n };
  const take = function (kind, lim) {
    for (let i = 0; i < L.length && out.length < lim; i++) {
      const c = L[i]; if (c.used || (kind && c.k !== kind) || (ok && !ok(c.x, c.z))) continue;
      if (out.some(function (o) { return hyp(o.x - c.x, o.z - c.z) < md; })) continue;
      c.used = true; out.push({ x: c.x, z: c.z, k: c.k });
    }
  };
  take('yard', want.yard); take('park', n); take(null, n);
  if (out.length < n) { const md2 = md; for (let f = 0.8; f > 0.3 && out.length < n; f -= 0.15) { const mdF = md2 * f; for (let i = 0; i < L.length && out.length < n; i++) { const c = L[i]; if (c.used || (ok && !ok(c.x, c.z)) || out.some(function (o) { return hyp(o.x - c.x, o.z - c.z) < mdF; })) continue; c.used = true; out.push({ x: c.x, z: c.z, k: c.k }); } } }
  return out.map(function (o, i) { o.id = i; o.it = STASH_ITEMS[i % STASH_ITEMS.length]; return o; });
}
/** найденные: множество номеров из профиля (массив чисел, мусор отбрасывается) */
export function foundSet(arr) { const s = new Set(); (Array.isArray(arr) ? arr : []).forEach(function (v) { if (Number.isInteger(v) && v >= 0 && v < STASH_N) s.add(v); }); return s; }
/** подсказка: центр круга со сдвигом (заначка внутри, но не в центре), радиус */
export function hintCircle(st, rnd, R) { R = R || 70; const a = rnd() * Math.PI * 2, d = rnd() * R * 0.6; return { x: st.x + Math.cos(a) * d, z: st.z + Math.sin(a) * d, r: R, id: st.id }; }
/** ближайшая ненайденная (для подсказки), не ближе minD (иначе - сама найдёшь) */
export function nearestHidden(list, found, x, z, minD) {
  let best = null, bd = Infinity; list.forEach(function (s) { if (found.has(s.id)) return; const d = hyp(s.x - x, s.z - z); if (d >= (minD || 120) && d < bd) { bd = d; best = s; } });
  return best;
}
