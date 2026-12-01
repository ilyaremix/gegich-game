// Этап 6.3 без браузера: подпись сообщений комнаты и двоичное состояние. node tools/test/netsign.mjs
// SHA-256 и HMAC - против node:crypto; подпись JSON и двоичного; раздача ключа комнаты (ECDH + AES-GCM, WebCrypto node);
// двоичное 'rs' раскодируется ровно в то же, что JSON (на настоящих и случайных состояниях), размеры; битые байты не роняют.
import { createHash, createHmac, webcrypto } from 'node:crypto';
import { sha256, hmac, hmacKey, b64, b64d, signJson, checkJson, tagBin, checkBin, ekNew, kWrap, kUnwrap, keyId, TAG } from '../../game/src/net/sign.js';
import { rsEncode, rsDecode } from '../../game/src/net/wire.js';
import { stateBin, rosterKeyed, hostMoveOk, NV } from '../../game/src/net/room.js';

let fails = 0, n = 0;
const ok = (c, msg) => { n++; if (!c) { fails++; console.log('FAIL', msg); } else console.log('  ok', msg); };
let seed = 7; const rnd = () => { seed = (seed * 1103515245 + 12345) >>> 0; return seed / 4294967296; };
const bytes = (k) => Uint8Array.from({ length: k }, () => Math.floor(rnd() * 256));
const hex = (u) => Buffer.from(u).toString('hex');

// SHA-256 и HMAC
{
  let good = 0, tot = 0;
  for (const L of [0, 1, 3, 55, 56, 57, 63, 64, 65, 119, 120, 128, 200, 1000, 5000]) { const m = bytes(L); tot++; if (hex(sha256(m)) === createHash('sha256').update(m).digest('hex')) good++; }
  ok(good === tot, `SHA-256 = node:crypto на длинах 0...5000 (${good}/${tot})`);
  good = 0; tot = 0;
  for (const KL of [1, 16, 32, 64, 65, 100]) for (const L of [0, 10, 64, 200, 700]) { const K = bytes(KL), m = bytes(L); tot++; if (hex(hmac(hmacKey(K), m)) === createHmac('sha256', K).update(m).digest('hex')) good++; }
  ok(good === tot, `HMAC-SHA256 = node:crypto (ключи 1-100 байт, сообщения 0-700) (${good}/${tot})`);
}
// base64url
{
  let good = 0;
  for (let L = 0; L < 70; L++) { const u = bytes(L); if (b64(u) === Buffer.from(u).toString('base64url') && hex(b64d(b64(u))) === hex(u)) good++; }
  ok(good === 70, 'base64url туда и обратно = Buffer (длины 0-69)');
  ok(b64(new Uint8Array(TAG)).length === 11 && b64d('a$b') === null, 'подпись - 11 знаков; мусор не раскодируется');
}
const K = webcrypto.getRandomValues(new Uint8Array(32)), KM = hmacKey(K), K2 = hmacKey(webcrypto.getRandomValues(new Uint8Array(32)));
// подпись JSON
{
  const body = JSON.stringify({ f: 'abc123def4', s: 41, m: { t: 'rend', w: 'guard', r: 'arrest', sd: 123456 } });
  const w = signJson(KM, body), p = JSON.parse(w);
  ok(p.f === 'abc123def4' && p.s === 41 && p.m.r === 'arrest' && typeof p.g === 'string' && w.length === body.length + 18, 'подписанный JSON читается как раньше (старые версии не видят разницы, +18 знаков)');
  ok(checkJson(KM, w) === true, 'своя подпись верна');
  ok(checkJson(K2, w) === false, 'чужой ключ - неверна');
  ok(checkJson(KM, w.replace('"arrest"', '"packages"')) === false, 'поменяли причину конца гонки - неверна');
  ok(checkJson(KM, w.replace('abc123def4', 'zzz123def4')) === false, 'поменяли отправителя - неверна');
  ok(checkJson(KM, body) === null, 'без подписи - null (старая версия)');
  const t = p.g, bad = w.replace(t, (t[0] === 'A' ? 'B' : 'A') + t.slice(1));
  ok(checkJson(KM, bad) === false, 'испорчена подпись - неверна');
  ok(checkJson(KM, '{"f":"x","s":1,"m":{"t":"hb","nick":",\\"g\\":\\"AAAAAAAAAAA\\"}"}}') === null, 'строка с «,"g":» внутри сообщения - не принимается за подпись');
}
// двоичное состояние
const r2 = (v) => Math.round(v * 100) / 100, r1 = (v) => Math.round(v * 10) / 10;
function rsMsg(o) { // как RACE.send
  const m = { t: 'rs', x: r2(o.x), z: r2(o.z), y: r2(o.y), a: r2(o.a), vx: r1(o.vx), vz: r1(o.vz), st: Math.round(o.st * 100), tm: r2(o.tm), ts: Math.round(o.ts), hp: Math.round(o.hp) };
  for (const k of ['n', 'b', 'sp', 'fl', 'sk', 'wr', 'fy', 'gh', 'bo', 'ar2', 'ft', 'sht']) if (o[k]) m[k] = 1;
  if (o.tk) m.tk = o.tk; if (o.vm) m.vm = o.vm; if (o.pv) m.pv = [r1(o.pv[0]), r1(o.pv[1]), r2(o.pv[2])]; if (o.lk) m.lk = o.lk;
  if (o.ar !== undefined) { m.ar = r2(o.ar); m.pk = o.pk; m.pp = o.pp; }
  if (o.gd !== undefined) m.gd = Math.round(o.gd * 10) / 10;
  return m;
}
const same = (a, b) => JSON.stringify(a, Object.keys(a).sort()) === JSON.stringify(b, Object.keys(b).sort());
const sig = (f) => (u) => tagBin(KM, f, u);
{
  const jiga = rsMsg({ x: -812.347, z: 1204.551, y: 0.118, a: -2.7182, vx: 23.456, vz: -11.04, st: -0.37, tm: 83.417, ts: 1234567.8, hp: 87.4, ar: 0.234, pk: 3, pp: 217, b: 1 });
  const cop = rsMsg({ x: 15.2, z: -3.1, y: 0, a: 0.5, vx: 0, vz: 0, st: 0, tm: 10, ts: 98765, hp: 100, gd: 6.04 });
  const foot = rsMsg({ x: 1, z: 2, y: 0.12, a: 3.14, vx: 1.2, vz: -0.5, st: 0, tm: 300.5, ts: 4e6, hp: 61, ft: 1, sht: 1, pv: [3.21, -4.56, 1.234], tk: 2, gd: 12.3 });
  const stolen = rsMsg({ x: 1900, z: -1900, y: 31.5, a: 12.6, vx: -60, vz: 55.5, st: 1, tm: 2.5, ts: 7e7, hp: 0, vm: 'c17', lk: 'gold.chrome.flame.tree.courier', n: 1, sp: 1, fl: 1, sk: 1, wr: 1, fy: 1, gh: 1, bo: 1, ar2: 1 });
  const all = [jiga, cop, foot, stolen];
  const enc = all.map((m, i) => rsEncode(1000 + i, m, sig('pl' + i)));
  const dec = enc.map((u) => rsDecode(u));
  ok(dec.every((d, i) => d && d.signed && d.s === 1000 + i && same(d.m, JSON.parse(JSON.stringify(all[i])))), 'Жига, полиция, пешком, угнанная со всеми признаками: двоичное = JSON до последнего знака');
  const json = all.map((m, i) => JSON.stringify({ f: 'pl' + i + 'abcdefg', s: 1000 + i, m: m }).length + 19);
  console.log('    байт: двоичное', enc.map((u) => u.length).join(' / '), '- JSON с подписью', json.join(' / '));
  ok(enc[0].length <= 42 && enc[1].length <= 40, `Жига в движении ${enc[0].length} байт, полиция ${enc[1].length} (с подписью; JSON ${json[0]} и ${json[1]})`);
  ok(enc.every((u, i) => checkBin(KM, 'pl' + i, u)), 'подпись двоичного верна');
  ok(!checkBin(KM, 'pl1', enc[0]) && !checkBin(K2, 'pl0', enc[0]), 'чужой id из подтемы или чужой ключ - неверна');
  const t = enc[0].slice(); t[5] ^= 4; ok(!checkBin(KM, 'pl0', t), 'испорчен байт - неверна');
  const u0 = rsEncode(1000, jiga, null); ok(u0.length === enc[0].length - 8 && !rsDecode(u0).signed && same(rsDecode(u0).m, jiga), 'без подписи - на 8 байт короче');
  const fut = Object.assign({}, cop, { zz: 'новое поле', q2: [1, 2] }), df = rsDecode(rsEncode(9, fut, null));
  ok(df && df.m.zz === 'новое поле' && df.m.q2[1] === 2 && same(df.m, fut), 'поля будущих версий доходят (хвост ext)');
  ok(rsEncode(1, Object.assign({}, cop, { x: 1.234 }), null) === null, 'неровное значение (не так округлено) - не кодируется, шлём JSON');
  ok(rsEncode(1, Object.assign({}, cop, { t: 'rpk' }), null) === null && rsEncode(1, Object.assign({}, cop, { ts: -5 }), null) === null, 'не состояние или время меньше нуля - JSON');
  ok(rsEncode(1, Object.assign({}, cop, { b: 2 }), null) === null, 'признак не 1 - JSON');
}
// случайные состояния
{
  let good = 0, tot = 0, maxLen = 0, sum = 0;
  for (let i = 0; i < 3000; i++) {
    const o = { x: (rnd() - 0.5) * 4000, z: (rnd() - 0.5) * 4000, y: rnd() * 40 - 3, a: (rnd() - 0.5) * 30, vx: (rnd() - 0.5) * 140, vz: (rnd() - 0.5) * 140, st: rnd() * 2 - 1, tm: rnd() * 2000, ts: rnd() * 2e8, hp: rnd() * 110 - 5 };
    for (const k of ['n', 'b', 'sp', 'fl', 'sk', 'wr', 'fy', 'gh', 'bo', 'ar2', 'ft', 'sht']) if (rnd() < 0.15) o[k] = 1;
    if (rnd() < 0.5) { o.ar = rnd(); o.pk = Math.floor(rnd() * 12); o.pp = Math.floor(rnd() * 450); } else if (rnd() < 0.5) o.gd = rnd() * 30;
    if (rnd() < 0.1) o.pv = [(rnd() - 0.5) * 4000, (rnd() - 0.5) * 4000, (rnd() - 0.5) * 7]; if (rnd() < 0.05) o.vm = 'c' + Math.floor(rnd() * 140); if (rnd() < 0.05) o.lk = 'p' + Math.floor(rnd() * 1e6); if (rnd() < 0.1) o.tk = 1 + Math.floor(rnd() * 5);
    const m = rsMsg(o), u = rsEncode(i * 37, m, rnd() < 0.5 ? sig('id' + i) : null), d = u && rsDecode(u); tot++;
    if (d && d.s === i * 37 && same(d.m, JSON.parse(JSON.stringify(m)))) good++;
    if (u) { maxLen = Math.max(maxLen, u.length); sum += u.length; }
  }
  ok(good === tot, `3000 случайных состояний: двоичное = JSON (${good}/${tot}), средне ${Math.round(sum / tot)} байт, макс. ${maxLen}`);
  let thrown = 0, accepted = 0;
  for (let i = 0; i < 20000; i++) { const u = bytes(1 + Math.floor(rnd() * 60)); if (rnd() < 0.7) u[0] = 0xA0 | (u[0] & 1); try { if (rsDecode(u)) accepted++; } catch (e) { thrown++; } }
  ok(thrown === 0, `20000 случайных пакетов: декодер не падает (принято как состояние ${accepted} - их отсеет подпись)`);
  ok(rsDecode(new TextEncoder().encode('{"f":"x","s":1,"m":{}}')) === null && rsDecode('строка') === null, 'JSON и строки - не двоичное состояние');
}
// раздача ключа комнаты
{
  const S = webcrypto.subtle, R = (u) => webcrypto.getRandomValues(u);
  const host = await ekNew(S), memb = await ekNew(S), evil = await ekNew(S);
  ok(b64d(host.pub).length === 65, 'открытая половина ECDH - 65 байт (88 знаков в сообщении)');
  const w = await kWrap(S, R, host.priv, memb.pub, 'ABCDE', 'memberId01', K);
  const got = await kUnwrap(S, memb.priv, host.pub, 'ABCDE', 'memberId01', w);
  ok(hex(got) === hex(K) && keyId(got) === keyId(K), `игрок достал ключ комнаты (${w.length} знаков в 'room')`);
  const fail = async (p) => { try { await p; return false; } catch (e) { return true; } };
  ok(await fail(kUnwrap(S, evil.priv, host.pub, 'ABCDE', 'memberId01', w)), 'подслушивающий (своя пара ключей) не достанет');
  ok(await fail(kUnwrap(S, memb.priv, host.pub, 'ABCDE', 'otherId002', w)), 'чужой id (подменили адресата) - не расшифруется');
  ok(await fail(kUnwrap(S, memb.priv, host.pub, 'ZZZZZ', 'memberId01', w)), 'другая комната - не расшифруется');
  ok(await fail(kUnwrap(S, memb.priv, evil.pub, 'ABCDE', 'memberId01', w)), 'подменили открытую половину хоста - не расшифруется');
  ok(await fail(kWrap(S, R, host.priv, 'мусор', 'ABCDE', 'x', K)), 'мусор вместо ключа игрока - ошибка, а не падение');
}
// правила
ok(NV >= 4, 'версия сетевых правил 4+ (6.5: боты)');
ok(stateBin(['a', 'b'], { a: { nv: 3, at: 1000 }, b: { nv: 3, at: 900 } }, 1500) && !stateBin(['a', 'b'], { a: { nv: 3, at: 1000 }, b: { nv: 2, at: 900 } }, 1500), 'двоичное - только если все новой версии');
ok(!stateBin(['a'], { a: { nv: 3, at: 0 } }, 9000) && !stateBin([], {}, 0), 'давно не сообщал о себе или некому - JSON');
ok(rosterKeyed([{ id: 'a', kk: 1 }, { id: 'b' }], 'a') && !rosterKeyed([{ id: 'a', kk: 1 }, { id: 'b' }], 'b') && !rosterKeyed([], 'a'), 'кто подписывает - по составу');
ok(hostMoveOk([{ id: 'a' }, { id: 'b' }], 'b') && !hostMoveOk([{ id: 'a' }, { id: 'b' }], 'evil'), 'хостом становится только игрок из состава');
ok(hostMoveOk([], 'x'), 'состава нет (вхожу заново) - как при первом входе');
// скорость
{
  const m = new TextEncoder().encode(JSON.stringify({ f: 'abcdefghij', s: 12345, m: { t: 'hb', nv: 3, bk: 'a1b2c3d4', hh: 1 } })), t0 = performance.now();
  for (let i = 0; i < 20000; i++) hmac(KM, m);
  const us = (performance.now() - t0) / 20000 * 1000;
  ok(us < 50, `подпись сообщения - ${us.toFixed(1)} мкс (ПК)`);
}
console.log(fails ? `ПРОВАЛ ${fails} из ${n}` : `все ${n} проверок пройдены`);
process.exit(fails ? 1 : 0);
