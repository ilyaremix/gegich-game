// Этап 7.1 без браузера: прогресс в облаке Telegram. node tools/test/cloud.mjs
// Облако-заглушка с правилами Telegram CloudStorage (ключ [A-Za-z0-9_-] до 128, значение до 4096 знаков, нет ключа - '').
import { CLOUD_KEYS, bundle, hashOf, chunks, decide, cloudMeta, cloudPull, cloudPush, applyBundle, CHUNK } from '../../game/src/core/cloud.js';

let fails = 0, n = 0;
const ok = (c, msg) => { n++; if (!c) { fails++; console.log('FAIL', msg); } else console.log('  ok', msg); };
function store(failAfter) {
  const m = {}; let w = 0;
  return { m,
    setItem(k, v, cb) { if (failAfter !== undefined && w++ >= failAfter) return cb('NETWORK'); if (!/^[A-Za-z0-9_-]{1,128}$/.test(k) || typeof v !== 'string' || v.length > 4096) return cb('BAD_REQUEST'); m[k] = v; cb(null, true); },
    getItem(k, cb) { cb(null, m[k] === undefined ? '' : m[k]); },
    getItems(ks, cb) { const o = {}; ks.forEach((k) => { o[k] = m[k] === undefined ? '' : m[k]; }); cb(null, o); },
    removeItems(ks, cb) { ks.forEach((k) => delete m[k]); cb(null, true); } };
}
function ls(init) { const m = Object.assign({}, init); return { m, getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, removeItem: (k) => { delete m[k]; } }; }
let seed = 3; const rnd = () => { seed = (seed * 1103515245 + 12345) >>> 0; return seed / 4294967296; };
const b64 = (k) => Array.from({ length: k }, () => 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'[Math.floor(rnd() * 64)]).join('');
const prof = (money, xp) => JSON.stringify({ v: 1, money, xp, races: 12, wins: 5, daily: { d: '2026-12-01', t: [{ k: 'pk', n: 3, c: 1 }] }, gar: { cur: 'gazel', own: ['zhiga', 'gazel'], up: { zhiga: { eng: 5, arm: 3 } }, look: 'courier' } });

// нарезка
{
  const s = 'а'.repeat(3999) + '😀' + 'б'.repeat(5000), parts = chunks(s);
  ok(parts.join('') === s && parts.every((p) => p.length <= CHUNK) && parts[0].length === 3999, 'эмодзи на стыке кусков не рвётся, куски до 4000 знаков');
}
// туда и обратно: большой набор (призраки ралли ~40 КБ), кириллица, эмодзи
const A = ls({ gegich_profile: prof(48250, 9100), gegich_nick: 'Гегич 😎', gegich_race: '{"gW":3,"gL":1}', gegich_vs: '{"gW":2}', gegich_onb: '1', gegich_rally: JSON.stringify({ nevsky: { t: 83.2, g: b64(14000) }, neva: { t: 91.5, g: b64(13000) }, castle: { t: 77.0, g: b64(12500) } }), gegich_cloud_at: '5' });
{
  const S = store(), b = bundle(A);
  ok(Object.keys(b.d).length === 6 && b.xp === 9100 && b.d.gegich_cloud_at === undefined, 'в облако - только ключи игры (не служебные), опыт виден в заголовке');
  const meta = await cloudPush(S, b, 1000, null);
  ok(meta.n >= 10 && Object.keys(S.m).every((k) => /^gc_/.test(k)) && Object.values(S.m).every((v) => v.length <= 4096), `пакет ${JSON.stringify(b.d).length} знаков - ${meta.n} кусков по правилам Telegram`);
  const m2 = await cloudMeta(S), r = await cloudPull(S, m2);
  ok(r && hashOf(r.d) === b.h && r.d.gegich_nick === 'Гегич 😎' && JSON.parse(r.d.gegich_profile).money === 48250, 'скачали ровно то же (кириллица, эмодзи, деньги)');
  // запись оборвалась на середине - в облаке целый прежний слот
  const b2 = bundle(ls(Object.assign({}, A.m, { gegich_profile: prof(99999, 9200) })));
  const S2 = store(3); Object.assign(S2.m, S.m);
  let threw = false; try { await cloudPush(S2, b2, 2000, m2); } catch (e) { threw = true; }
  const m3 = await cloudMeta(S2), r3 = await cloudPull(S2, m3);
  ok(threw && m3.at === 1000 && r3 && JSON.parse(r3.d.gegich_profile).money === 48250, 'отправка оборвалась на середине - в облаке прежний целый пакет');
  // вторая отправка - в другой слот, заголовок на него
  const m4 = await cloudPush(S, b2, 3000, m2), r4 = await cloudPull(S, await cloudMeta(S));
  ok(m4.g !== m2.g && r4 && JSON.parse(r4.d.gegich_profile).money === 99999, 'следующая отправка - в другой слот');
  // подменили кусок - хеш не сходится, не берём
  const S5 = store(); Object.assign(S5.m, S.m); S5.m['gc_' + m4.g + '_1'] = S5.m['gc_' + m4.g + '_1'].replace(/[A-Z]/, 'x');
  ok((await cloudPull(S5, await cloudMeta(S5))) === null, 'кусок испорчен - пакет не берётся');
  ok((await cloudMeta(store())) === null, 'облако пустое - заголовка нет');
}
// кто главнее
const L = (o) => Object.assign({ at: 0, first: false, h: 'x', xp: 0, empty: false }, o), M = (o) => Object.assign({ v: 1, n: 3, g: 'a', h: 'y', at: 0, xp: 0 }, o);
ok(decide(L({ empty: true, first: true }), M({ xp: 500 })) === 'pull', 'новое устройство без прогресса - берёт облако');
ok(decide(L({ first: true, xp: 9000 }), M({ xp: 500 })) === 'push', 'первое знакомство: у устройства опыта больше - отправляет своё');
ok(decide(L({ first: true, xp: 300 }), M({ xp: 500 })) === 'pull', 'первое знакомство: в облаке опыта больше - берёт облако');
ok(decide(L({ at: 100 }), M({ at: 200 })) === 'pull' && decide(L({ at: 300 }), M({ at: 200 })) === 'push', 'дальше - кто новее');
ok(decide(L({ at: 100, h: 'z' }), M({ at: 200, h: 'z' })) === 'none', 'одинаково - ничего');
ok(decide(L({}), null) === 'push' && decide(L({ empty: true }), null) === 'none', 'облако пустое - отправить своё (если есть)');
// два устройства
{
  const S = store(), dev = (init) => ls(init);
  const pc = dev({ gegich_profile: prof(1000, 800), gegich_nick: 'Илья' }), phone = dev({});
  const sync = async (d) => { // как cloudInit в игре
    const b = bundle(d), at = +(d.getItem('gegich_cloud_at') || 0), meta = await cloudMeta(S);
    const dec = decide({ at, first: !at, h: b.h, xp: b.xp, empty: !b.d.gegich_profile }, meta);
    if (dec === 'pull') { const r = await cloudPull(S, meta); applyBundle(d, r.d); d.setItem('gegich_cloud_at', meta.at); }
    else if (dec === 'push') { const nat = at || Date.now(); await cloudPush(S, b, nat, meta); d.setItem('gegich_cloud_at', nat); }
    return dec;
  };
  const d1 = await sync(pc), d2 = await sync(phone);
  ok(d1 === 'push' && d2 === 'pull' && JSON.parse(phone.getItem('gegich_profile')).money === 1000 && phone.getItem('gegich_nick') === 'Илья', 'ПК отправил, новый телефон получил деньги, гараж, ник');
  phone.setItem('gegich_profile', prof(5000, 1500)); phone.setItem('gegich_cloud_at', String(Date.now() + 5000)); // поиграл на телефоне
  const d3 = await sync(phone), d4 = await sync(pc);
  ok(d3 === 'push' && d4 === 'pull' && JSON.parse(pc.getItem('gegich_profile')).money === 5000, 'поиграл на телефоне - на ПК прогресс с телефона');
}
console.log(fails ? `ПРОВАЛ ${fails} из ${n}` : `все ${n} проверок пройдены`);
process.exit(fails ? 1 : 0);
