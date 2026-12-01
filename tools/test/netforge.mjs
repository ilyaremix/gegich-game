// Этап 6.3: «чужой с кодом комнаты» для онлайн-тестов - голый MQTT-клиент к локальным брокерам (без игры).
// node tools/test/netforge.mjs <порт брокера,...>
// Команды в stdin (строки JSON):
//   {"sub": "тема"}                                  - подписаться на всех брокерах (можно с # на конце);
//   {"pub": "тема", "msg": "текст", "n": 1, "every": 100, "seq": 1e9, "ts": 1e9, "b": [0,1,2,3]}
//       - опубликовать n раз через every мс; в тексте %SEQ% и %TS% заменяются на seq + i и ts + i * every
//         (подделка состояния, которое «идёт» по времени); b - на каких брокерах (по умолчанию на всех);
//   {"bin": "тема", "hex": "a0...", ...}             - то же двоичным;
//   {"rs": "тема", "m": {...}, "n": .., "every": .., "seq": ..} - двоичное состояние (net/wire.js, без подписи), seq и m.ts растут;
//   {"dump": N}                                      - последние N принятых сообщений (тема, текст или hex) одной строкой JSON;
//   {"replay": "подстрока", "topic": "тема"}         - переслать последнее принятое сообщение с этой подстрокой как есть (повтор записанного).
import { WebSocket } from 'ws';
import { rsEncode } from '../../game/src/net/wire.js';

const ports = process.argv[2].split(',').map(Number), te = new TextEncoder(), td = new TextDecoder();
const conns = [], LOG = [];
function str(s) { const b = te.encode(s), o = new Uint8Array(2 + b.length); o[0] = b.length >> 8; o[1] = b.length & 255; o.set(b, 2); return o; }
function vlen(n) { const a = []; do { let d = n % 128; n = Math.floor(n / 128); if (n > 0) d |= 128; a.push(d); } while (n > 0); return a; }
function pkt(type, parts) { const len = parts.reduce((s, p) => s + p.length, 0), h = [type, ...vlen(len)], o = new Uint8Array(h.length + len); o.set(h, 0); let off = h.length; for (const p of parts) { o.set(p, off); off += p.length; } return o; }
let pid = 1;
for (const port of ports) {
  const C = { ws: new WebSocket('ws://127.0.0.1:' + port, ['mqtt']), open: false, buf: Buffer.alloc(0), q: [] };
  C.ws.on('open', () => C.ws.send(pkt(0x10, [str('MQTT'), new Uint8Array([4, 2, 0, 60]), str('evil' + Math.random().toString(36).slice(2, 10))])));
  C.ws.on('message', (d) => {
    C.buf = Buffer.concat([C.buf, d]);
    for (;;) {
      if (C.buf.length < 2) break;
      let len = 0, mul = 1, i = 1, ok = false;
      for (let k = 0; k < 4 && i < C.buf.length; k++) { const x = C.buf[i++]; len += (x & 127) * mul; mul *= 128; if (!(x & 128)) { ok = true; break; } }
      if (!ok || C.buf.length < i + len) break;
      const h0 = C.buf[0], type = h0 >> 4, body = C.buf.subarray(i, i + len); C.buf = C.buf.subarray(i + len);
      if (type === 2) { C.open = true; for (const f of C.q.splice(0)) f(); }
      if (type === 3) {
        const tl = (body[0] << 8) | body[1], topic = td.decode(body.subarray(2, 2 + tl)), pl = body.subarray(2 + tl + (((h0 >> 1) & 3) ? 2 : 0));
        const isText = pl.length && pl[0] === 123;
        LOG.push({ port, topic, t: isText ? td.decode(pl) : null, hex: isText ? null : Buffer.from(pl).toString('hex') });
        if (LOG.length > 3000) LOG.splice(0, 1000);
      }
    }
  });
  C.ws.on('error', () => {});
  conns.push(C);
}
const when = (C, f) => (C.open ? f() : C.q.push(f));
function pubAll(topic, payload, b) { conns.forEach((C, i) => { if (!b || b.includes(i)) when(C, () => C.ws.send(pkt(0x30, [str(topic), payload]))); }); }
let rl = '';
process.stdin.on('data', (chunk) => {
  rl += chunk; let k;
  while ((k = rl.indexOf('\n')) >= 0) {
    const line = rl.slice(0, k).trim(); rl = rl.slice(k + 1); if (!line) continue;
    let c; try { c = JSON.parse(line); } catch (e) { console.log('bad ' + line.slice(0, 60)); continue; }
    if (c.sub) { conns.forEach((C) => when(C, () => C.ws.send(pkt(0x82, [new Uint8Array([pid >> 8, pid & 255]), str(c.sub), new Uint8Array([0])])))); pid++; console.log('sub ' + c.sub); }
    else if (c.pub || c.bin) {
      const n = c.n || 1, every = c.every || 100;
      for (let i = 0; i < n; i++) setTimeout(() => {
        const payload = c.pub ? te.encode(c.msg.replace(/%SEQ%/g, String((c.seq || 0) + i)).replace(/%TS%/g, String((c.ts || 0) + i * every))) : Buffer.from(c.hex, 'hex');
        pubAll(c.pub || c.bin, payload, c.b);
      }, i * every);
      setTimeout(() => console.log('pubbed ' + n), n * every + 30);
    } else if (c.rs) {
      const n = c.n || 1, every = c.every || 100;
      for (let i = 0; i < n; i++) setTimeout(() => pubAll(c.rs, rsEncode((c.seq || 0) + i, Object.assign({}, c.m, { ts: (c.m.ts || 0) + i * every }), null), c.b), i * every);
      setTimeout(() => console.log('pubbed ' + n), n * every + 30);
    } else if (c.dump) console.log('dump ' + JSON.stringify(LOG.slice(-c.dump)));
    else if (c.replay) {
      const hit = [...LOG].reverse().find((x) => (x.t || '').includes(c.replay));
      if (hit) pubAll(c.topic || hit.topic, te.encode(hit.t)); console.log('replayed ' + (hit ? hit.t.slice(0, 80) : 'none'));
    }
  }
});
console.log('forge ' + ports.join(','));
