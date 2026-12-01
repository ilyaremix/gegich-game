// Этап 6.3: подпись сообщений комнаты. Без зависимостей от игры - проверяется в node (tools/test/netsign.mjs).
//
// Кто знает код комнаты, видит весь её трафик на публичном брокере и может слать что угодно от любого id: старт,
// конец гонки, состояние полицейского у самой Жиги (задержание), состав без игрока. Поэтому подпись не может держаться
// на коде комнаты - нужен ключ, которого в эфире нет.
//
// Ключ комнаты K (32 случайных байта) создаёт хост при создании комнаты. Каждый игрок новой версии при входе делает пару
// ключей ECDH P-256 и сообщает открытую половину (ek) в join/hb, пока у него нет K. Хост выводит из своей закрытой и его
// открытой общий секрет, шифрует K (AES-GCM, привязка к id игрока) и кладёт в 'room' (kw[id], ek хоста). Подслушивающий
// видит обе открытые половины, но общего секрета не получит. Получив K, игрок подписывает каждое сообщение: 8 байт
// HMAC-SHA256 - на JSON дописывается поле g, в двоичном состоянии - последние 8 байт. Хост, проверив подпись игрока,
// ставит ему в составе kk = 1; у кого в составе kk, от того принимаются только сообщения с верной подписью.
// Старые версии поле g не читают, их сообщения без подписи принимаются как раньше (у них kk нет).
// Первое знакомство не защищено (кто ответил на вход первым, тому и верим) - атака на сам момент входа, а не на гонку.
//
// HMAC здесь свой, синхронный (WebCrypto умеет только асинхронно, а проверять надо каждое сообщение по ходу кадра):
// ~2-5 мкс на сообщение на ПК.

const KK = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2]);
const H0 = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
const W = new Int32Array(64);

function blk(H, m, o) {
  for (let i = 0; i < 16; i++) { const j = o + 4 * i; W[i] = (m[j] << 24) | (m[j + 1] << 16) | (m[j + 2] << 8) | m[j + 3]; }
  for (let i = 16; i < 64; i++) {
    const x = W[i - 15], y = W[i - 2];
    const s0 = ((x >>> 7) | (x << 25)) ^ ((x >>> 18) | (x << 14)) ^ (x >>> 3);
    const s1 = ((y >>> 17) | (y << 15)) ^ ((y >>> 19) | (y << 13)) ^ (y >>> 10);
    W[i] = (W[i - 16] + s0 + W[i - 7] + s1) | 0;
  }
  let a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
  for (let i = 0; i < 64; i++) {
    const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
    const t1 = (h + S1 + ((e & f) ^ (~e & g)) + KK[i] + W[i]) | 0;
    const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
    const t2 = (S0 + ((a & b) ^ (a & c) ^ (b & c))) | 0;
    h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
  }
  H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0;
  H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
}
/* досчитать хеш: состояние H после pre байт, дальше сообщение m, дополнение и длина */
function fin(H, m, pre) {
  const n = m.length; let o = 0;
  for (; o + 64 <= n; o += 64) blk(H, m, o);
  const r = n - o, t = new Uint8Array(r < 56 ? 64 : 128), L = t.length, bits = (pre + n) * 8;
  t.set(m.subarray(o)); t[r] = 0x80;
  const hi = Math.floor(bits / 4294967296), lo = bits >>> 0;
  t[L - 8] = hi >>> 24; t[L - 7] = (hi >>> 16) & 255; t[L - 6] = (hi >>> 8) & 255; t[L - 5] = hi & 255;
  t[L - 4] = lo >>> 24; t[L - 3] = (lo >>> 16) & 255; t[L - 2] = (lo >>> 8) & 255; t[L - 1] = lo & 255;
  for (let k = 0; k < L; k += 64) blk(H, t, k);
  const out = new Uint8Array(32);
  for (let i = 0; i < 8; i++) { out[4 * i] = H[i] >>> 24; out[4 * i + 1] = (H[i] >>> 16) & 255; out[4 * i + 2] = (H[i] >>> 8) & 255; out[4 * i + 3] = H[i] & 255; }
  return out;
}
export function sha256(m) { return fin(new Int32Array(H0), m, 0); }
/** ключ HMAC: состояния после блоков ipad/opad (считаются один раз) */
export function hmacKey(key) {
  if (key.length > 64) key = sha256(key);
  const ip = new Uint8Array(64).fill(0x36), op = new Uint8Array(64).fill(0x5c);
  for (let i = 0; i < key.length; i++) { ip[i] ^= key[i]; op[i] ^= key[i]; }
  const ih = new Int32Array(H0), oh = new Int32Array(H0); blk(ih, ip, 0); blk(oh, op, 0);
  return { ih, oh };
}
export function hmac(k, m) { return fin(new Int32Array(k.oh), fin(new Int32Array(k.ih), m, 64), 64); }

const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', IDX = {};
for (let i = 0; i < 64; i++) IDX[ABC[i]] = i;
/** base64url без «=» */
export function b64(u) {
  let s = '', i = 0;
  for (; i + 2 < u.length; i += 3) { const v = (u[i] << 16) | (u[i + 1] << 8) | u[i + 2]; s += ABC[v >> 18] + ABC[(v >> 12) & 63] + ABC[(v >> 6) & 63] + ABC[v & 63]; }
  if (i < u.length) { const v = (u[i] << 16) | ((i + 1 < u.length ? u[i + 1] : 0) << 8); s += ABC[v >> 18] + ABC[(v >> 12) & 63]; if (i + 1 < u.length) s += ABC[(v >> 6) & 63]; }
  return s;
}
export function b64d(s) {
  if (typeof s !== 'string' || s.length > 4096) return null;
  const n = s.length, out = new Uint8Array(Math.floor(n * 3 / 4)); let o = 0, acc = 0, bits = 0;
  for (let i = 0; i < n; i++) { const v = IDX[s[i]]; if (v === undefined) return null; acc = ((acc << 6) | v) & 0xffff; bits += 6; if (bits >= 8) { bits -= 8; out[o++] = (acc >> bits) & 255; } }
  return out.subarray(0, o);
}
const te = new TextEncoder();
export function utf8(s) { return te.encode(s); }
function cat(a, b) { const o = new Uint8Array(a.length + b.length); o.set(a); o.set(b, a.length); return o; }
/** равенство без раннего выхода */
export function same(a, b) { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a[i] ^ b[i]; return d === 0; }

export const TAG = 8; // байт подписи
/* JSON: подпись - последнее поле g (11 знаков base64url), подписан текст без него. Старые версии поле не читают. */
const SUF = ',"g":"', SL = 6 + 11 + 2; // ,"g":"<11>"}
function tagJ(k, body) { return b64(hmac(k, utf8('j:' + body)).subarray(0, TAG)); }
/** подписать JSON-конверт (текст JSON.stringify объекта) */
export function signJson(k, body) { return body.slice(0, -1) + SUF + tagJ(k, body) + '"}'; }
/** подпись на месте и верна? (true / false; null - подписи нет) */
export function checkJson(k, raw) {
  const n = raw.length;
  if (n < SL + 2 || raw.charCodeAt(n - 1) !== 125 || raw.charCodeAt(n - 2) !== 34 || raw.substr(n - SL, 6) !== SUF) return null;
  const body = raw.slice(0, n - SL) + '}';
  return raw.substr(n - 13, 11) === tagJ(k, body);
}
/* двоичное: подпись - последние 8 байт, подписаны id отправителя (из подтемы) и остальные байты */
export function tagBin(k, f, bytes) { return hmac(k, cat(utf8('b:' + f + ':'), bytes)).subarray(0, TAG); }
export function checkBin(k, f, buf) { if (buf.length <= TAG) return false; return same(tagBin(k, f, buf.subarray(0, buf.length - TAG)), buf.subarray(buf.length - TAG)); }
/** короткий отпечаток ключа - для тестов и отладки */
export function keyId(K) { return b64(sha256(K).subarray(0, 6)); }

/* --- раздача ключа комнаты (WebCrypto, асинхронно - только при входе) --- */
export async function ekNew(subtle) {
  const kp = await subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, false, ['deriveBits']);
  const raw = new Uint8Array(await subtle.exportKey('raw', kp.publicKey));
  return { priv: kp.privateKey, pub: b64(raw) };
}
async function aesFor(subtle, priv, pub, code) {
  const P = b64d(pub); if (!P || P.length !== 65) throw new Error('ek');
  const pk = await subtle.importKey('raw', P, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const bits = new Uint8Array(await subtle.deriveBits({ name: 'ECDH', public: pk }, priv, 256));
  return subtle.importKey('raw', sha256(cat(utf8('gegich-k1|' + code + '|'), bits)), { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
}
/** хост: ключ комнаты K для игрока id (его открытая половина pub) -> строка для 'room'.kw[id] */
export async function kWrap(subtle, rnd, priv, pub, code, id, K) {
  const k = await aesFor(subtle, priv, pub, code), iv = rnd(new Uint8Array(12));
  const ct = new Uint8Array(await subtle.encrypt({ name: 'AES-GCM', iv, additionalData: utf8(id) }, k, K));
  return b64(cat(iv, ct));
}
/** игрок: достать K (открытая половина хоста hostPub из 'room'.ek) */
export async function kUnwrap(subtle, priv, hostPub, code, id, w) {
  const u = b64d(w); if (!u || u.length !== 12 + 32 + 16) throw new Error('kw');
  const k = await aesFor(subtle, priv, hostPub, code);
  return new Uint8Array(await subtle.decrypt({ name: 'AES-GCM', iv: u.subarray(0, 12), additionalData: utf8(id) }, k, u.subarray(12)));
}
