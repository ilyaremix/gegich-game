// Этап 7.1: прогресс в облаке Telegram (CloudStorage). Без зависимостей от игры - проверяется в node (tools/test/cloud.mjs).
//
// Деньги, опыт, гараж, задания, рекорды раньше жили только в памяти браузера на одном устройстве: сменил телефон или открыл
// игру на ПК - всё с нуля. Telegram даёт каждому пользователю бота своё облако: до 1024 ключей по 4096 знаков. Набор ключей игры
// (CLOUD_KEYS) складывается в один «пакет», режется на куски по 4000 знаков и пишется в один из двух слотов (a/b); запись
// заголовка gc_meta { at, h, n, g, xp } - последней: если запись оборвалась, заголовок указывает на старый целый слот.
// Кто новее - по времени последнего изменения (at). Первое знакомство устройства с облаком (своего at ещё нет) - побеждает
// тот, у кого больше опыта (не теряем прогресс, накопленный на двух устройствах до облака).

export const CLOUD_KEYS = ['gegich_profile', 'gegich_race', 'gegich_vs', 'gegich_nick', 'gegich_onb', 'gegich_missions', 'gegich_rally', 'gegich_best', 'gegich_pysh', 'gegich_cars'];
export const META = 'gc_meta', CHUNK = 4000, MAXN = 120;

/** пакет: { d: { ключ: строка }, h, xp } из хранилища ls (getItem) */
export function bundle(ls) {
  const d = {}; let xp = 0;
  for (const k of CLOUD_KEYS) { let v = null; try { v = ls.getItem(k); } catch (e) { /* приватный режим */ } if (typeof v === 'string') d[k] = v; }
  try { xp = Math.max(0, Math.floor(JSON.parse(d.gegich_profile || '{}').xp || 0)); } catch (e) { xp = 0; }
  return { d, h: hashOf(d), xp };
}
/** короткий хеш набора (FNV-1a по ключам и значениям) */
export function hashOf(d) {
  let h = 0x811c9dc5; const s = JSON.stringify(Object.keys(d).sort().map((k) => [k, d[k]]));
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return (h >>> 0).toString(36) + '.' + s.length.toString(36);
}
/** нарезать строку на куски, не разрывая суррогатные пары (эмодзи) */
export function chunks(s, size) {
  const out = []; let i = 0; size = size || CHUNK;
  while (i < s.length) { let j = Math.min(s.length, i + size); const c = s.charCodeAt(j - 1); if (j < s.length && c >= 0xD800 && c <= 0xDBFF) j--; out.push(s.slice(i, j)); i = j; }
  return out;
}
/** что делать: 'pull' - взять облако, 'push' - отправить своё, 'none' - одинаково. local = { at, first, h, xp, empty } */
export function decide(local, meta) {
  if (!meta || !meta.n) return local.empty ? 'none' : 'push';
  if (meta.h === local.h) return 'none';
  if (local.first) return local.empty || (meta.xp | 0) >= local.xp ? 'pull' : 'push';
  return (meta.at || 0) > (local.at || 0) ? 'pull' : 'push';
}

/* обёртки CloudStorage (колбэки (err, val)) в промисы */
function cs(store, fn, ...a) { return new Promise((res, rej) => { try { store[fn](...a, (err, v) => (err ? rej(new Error(String(err))) : res(v))); } catch (e) { rej(e); } }); }
/** прочитать заголовок облака */
export async function cloudMeta(store) {
  const s = await cs(store, 'getItem', META); if (!s) return null;
  try { const m = JSON.parse(s); return m && m.v === 1 && m.n > 0 && m.n <= MAXN && /^[ab]$/.test(m.g) ? m : null; } catch (e) { return null; }
}
/** скачать пакет по заголовку: { d } или null (куски не сошлись - облако на середине записи) */
export async function cloudPull(store, meta) {
  const keys = []; for (let i = 0; i < meta.n; i++) keys.push('gc_' + meta.g + '_' + i);
  const got = {};
  for (let i = 0; i < keys.length; i += 20) Object.assign(got, await cs(store, 'getItems', keys.slice(i, i + 20)));
  let s = ''; for (const k of keys) { if (typeof got[k] !== 'string') return null; s += got[k]; }
  let d; try { d = JSON.parse(s); } catch (e) { return null; }
  if (!d || typeof d !== 'object' || hashOf(d) !== meta.h) return null;
  return { d };
}
/** отправить пакет b (bundle) со временем at; prev - прежний заголовок (пишем в другой слот) */
export async function cloudPush(store, b, at, prev) {
  const g = prev && prev.g === 'a' ? 'b' : 'a', parts = chunks(JSON.stringify(b.d));
  if (!parts.length || parts.length > MAXN) throw new Error('size');
  for (let i = 0; i < parts.length; i++) await cs(store, 'setItem', 'gc_' + g + '_' + i, parts[i]);
  const meta = { v: 1, at: at, h: b.h, n: parts.length, g: g, xp: b.xp };
  await cs(store, 'setItem', META, JSON.stringify(meta)); // заголовок - последним: оборвалось раньше - в облаке целый прежний слот
  return meta;
}
/** записать пакет из облака в хранилище */
export function applyBundle(ls, d) { for (const k of CLOUD_KEYS) if (typeof d[k] === 'string') { try { ls.setItem(k, d[k]); } catch (e) { /* ничего */ } } }
