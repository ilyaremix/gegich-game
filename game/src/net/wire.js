// Этап 6.3: двоичное состояние машины 'rs' между новыми версиями. Без зависимостей - проверяется в node (tools/test/netsign.mjs).
//
// JSON-конверт состояния - ~170-230 байт ({"f":"<id>","s":..,"m":{"t":"rs","x":..}}). Двоичное - ~30-34 байта + 8 байт подписи:
// числа - варинтами с той же точностью, что в JSON (место 1 см, скорость 0,1 м/с, курс 0,01 рад...), признаки - битами маски,
// id отправителя не пишется - он в подтеме (комната/id). Декодер возвращает ровно те же значения, что дал бы JSON.parse.
// Идёт только в подтему и только если все в гонке - новой версии (иначе JSON, как раньше: старые его не поймут).
// Новые поля будущих версий - в хвосте ext (JSON), чтобы эта версия их не теряла и не ломалась.
//
// Формат: байт 0xA0 | есть подпись; seq; маска; x z y a vx vz st tm ts hp; поля по маске; [8 байт подписи].

export const RS_BIN = 0xA0;
const CORE = [['x', 100], ['z', 100], ['y', 100], ['a', 100], ['vx', 10], ['vz', 10], ['st', 1], ['tm', 100], ['ts', 1], ['hp', 1]];
// по маске: [поле, вид, масштаб]. Частые поля - в младших битах (маска - варинт, обычно 1 байт)
const OPT = [['ar', 'n', 100], ['pk', 'n', 1], ['pp', 'n', 1], ['gd', 'n', 10], ['b', 'f'], ['n', 'f'], ['tk', 'n', 1], ['ft', 'f'], ['pv', 'p'], ['sht', 'f'],
  ['sp', 'f'], ['fl', 'f'], ['sk', 'f'], ['wr', 'f'], ['fy', 'f'], ['gh', 'f'], ['bo', 'f'], ['ar2', 'f'], ['vm', 's'], ['lk', 's'], ['ext', 'j']];
const KNOWN = new Set(['t'].concat(CORE.map((c) => c[0]), OPT.map((o) => o[0])));
const te = new TextEncoder(), td = new TextDecoder();

/** целое v*k, если v ровно такое (как его округляет отправитель), иначе null */
function qz(v, k) { if (typeof v !== 'number' || !isFinite(v)) return null; const s = Math.round(v * k); return Number.isSafeInteger(s) && s / k === v ? s : null; }

class Out {
  constructor() { this.b = new Uint8Array(64); this.n = 0; }
  need(k) { if (this.n + k > this.b.length) { const nb = new Uint8Array(Math.max(this.b.length * 2, this.n + k)); nb.set(this.b); this.b = nb; } }
  u8(v) { this.need(1); this.b[this.n++] = v; }
  vu(v) { while (v >= 128) { this.u8((v % 128) | 128); v = Math.floor(v / 128); } this.u8(v); }
  vi(v) { this.vu(v < 0 ? -2 * v - 1 : 2 * v); }
  str(s) { const u = te.encode(s); this.vu(u.length); this.need(u.length); this.b.set(u, this.n); this.n += u.length; }
}
class In {
  constructor(b, end) { this.b = b; this.n = 0; this.end = end; this.bad = false; }
  u8() { if (this.n >= this.end) { this.bad = true; return 0; } return this.b[this.n++]; }
  vu() { let v = 0, mul = 1; for (let i = 0; i < 8; i++) { const x = this.u8(); v += (x & 127) * mul; if (!(x & 128)) return v; mul *= 128; } this.bad = true; return 0; }
  vi() { const z = this.vu(); return z % 2 ? -(z + 1) / 2 : z / 2; }
  str() { const L = this.vu(); if (this.bad || this.n + L > this.end) { this.bad = true; return ''; } const s = td.decode(this.b.subarray(this.n, this.n + L)); this.n += L; return s; }
}

/** Закодировать состояние m (объект 'rs', как его шлёт RACE.send). sign(bytes) -> 8 байт подписи или null.
 *  null - не кодируется (не то сообщение или нестандартное значение): слать JSON. */
export function rsEncode(seq, m, sign) {
  if (!m || m.t !== 'rs' || !Number.isSafeInteger(seq) || seq < 0) return null;
  const core = [];
  for (const [k, sc] of CORE) { const s = qz(m[k], sc); if (s === null) return null; core.push(s); }
  if (core[8] < 0) return null; // ts - время, не бывает меньше нуля
  let mask = 0, ext = null; const vals = [];
  for (const k in m) if (!KNOWN.has(k) && m[k] !== undefined) { (ext || (ext = {}))[k] = m[k]; }
  for (let i = 0; i < OPT.length; i++) {
    const [k, kind, sc] = OPT[i], v = k === 'ext' ? (ext ? JSON.stringify(ext) : undefined) : m[k];
    if (v === undefined || v === null || (kind === 'f' && !v)) continue;
    if (kind === 'f') { if (v !== 1 && v !== true) return null; }
    else if (kind === 'n') { const s = qz(v, sc); if (s === null) return null; vals.push([i, s]); }
    else if (kind === 'p') { if (!Array.isArray(v) || v.length !== 3) return null; const p = [qz(v[0], 10), qz(v[1], 10), qz(v[2], 100)]; if (p.some((x) => x === null)) return null; vals.push([i, p]); }
    else { if (typeof v !== 'string' || v.length > 400) return null; vals.push([i, v]); }
    mask += 2 ** i;
  }
  const o = new Out();
  o.u8(RS_BIN | (sign ? 1 : 0)); o.vu(seq); o.vu(mask);
  for (let i = 0; i < core.length; i++) { if (i === 8) o.vu(core[i]); else o.vi(core[i]); }
  for (const [i, v] of vals) {
    const kind = OPT[i][1];
    if (kind === 'n') o.vi(v); else if (kind === 'p') { o.vi(v[0]); o.vi(v[1]); o.vi(v[2]); } else o.str(v);
  }
  if (sign) { const t = sign(o.b.subarray(0, o.n)); o.need(t.length); o.b.set(t, o.n); o.n += t.length; }
  return o.b.slice(0, o.n);
}

/** Раскодировать: { s, m, signed } или null (не наше / битое). Подпись проверяет вызывающий (checkBin). */
export function rsDecode(buf) {
  if (!(buf instanceof Uint8Array) || buf.length < 3 || (buf[0] & 0xFE) !== RS_BIN) return null;
  const signed = !!(buf[0] & 1), end = buf.length - (signed ? 8 : 0); if (end < 2) return null;
  const r = new In(buf, end); r.n = 1;
  const s = r.vu(), mask = r.vu(), m = { t: 'rs' };
  if (mask >= 2 ** OPT.length) return null; // поля будущей версии без ext - не понимаем
  for (let i = 0; i < CORE.length; i++) { const [k, sc] = CORE[i]; const v = i === 8 ? r.vu() : r.vi(); m[k] = sc === 1 ? v : v / sc; }
  for (let i = 0; i < OPT.length; i++) {
    if (!(Math.floor(mask / 2 ** i) % 2)) continue;
    const [k, kind, sc] = OPT[i];
    if (kind === 'f') m[k] = 1;
    else if (kind === 'n') { const v = r.vi(); m[k] = sc === 1 ? v : v / sc; }
    else if (kind === 'p') m[k] = [r.vi() / 10, r.vi() / 10, r.vi() / 100];
    else if (kind === 's') m[k] = r.str();
    else { const j = r.str(); try { const e = JSON.parse(j); if (e && typeof e === 'object') for (const q in e) if (!(q in m) && q !== 't') m[q] = e[q]; } catch (e) { return null; } }
  }
  if (r.bad || r.n !== end) return null;
  return { s, m, signed };
}
