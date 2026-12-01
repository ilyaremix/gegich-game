// Сеть похуже для онлайн-тестов (этап 6.1): прокси WebSocket между игрой и локальным брокером.
// node tools/test/netsim.mjs <порт> <порт брокера> [задержка мс] [разброс мс] [доля зависаний] [зависание мс] [seed]
// node tools/test/netsim.mjs <порт:порт брокера,порт:порт брокера,...> [задержка ...] - много прокси в одном процессе (этап 6.2)
// Сообщения брокер -> игра идут по порядку (как TCP) с задержкой, экспоненциальным разбросом и редкими зависаниями
// (после зависания приходит пачка). Команды в stdin:
//   drop N [порт ...] - оборвать соединения и N мс не пускать новые (пропала сеть); с портами - только на этих прокси;
//   hole N [порт ...] - старые соединения молча перестают что-либо пропускать (как после смены сети у телефона), новые - через N мс;
//   stat - байты и сообщения по каждому прокси с последнего reset: { порт: { up, down, upN, downN, upP, downP } } (up - игра -> брокер;
//          N - кадры WebSocket, P - пакеты MQTT: локальный брокер режет пакет на несколько кадров, публичные - нет);
//   reset - обнулить счёт.
import { WebSocketServer, WebSocket } from 'ws';

const argv = process.argv.slice(2);
const pairs = argv[0].includes(':') ? argv.shift().split(',').map((p) => p.split(':').map(Number)) : [[Number(argv.shift()), Number(argv.shift())]];
const [lat = 80, jit = 40, stallP = 0.02, stallMs = 300, seed = 1] = argv.map(Number);
let s = seed >>> 0;
const rnd = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const DBG = process.env.NETSIM_DEBUG;
const blockUntil = {}, conns = new Set(), ST = {};
// счёт пакетов MQTT в потоке: заголовок, длина (до 4 байт по 7 бит), тело
function mqttCount(S, d) {
  let b = S.b ? Buffer.concat([S.b, d]) : d, n = 0, o = 0;
  for (;;) {
    if (b.length - o < 2) break;
    let len = 0, mul = 1, i = o + 1, ok = false;
    for (let k = 0; k < 4 && i < b.length; k++) { const x = b[i++]; len += (x & 127) * mul; mul *= 128; if (!(x & 128)) { ok = true; break; } }
    if (!ok || b.length < i + len) break;
    o = i + len; n++;
  }
  S.b = o < b.length ? b.subarray(o) : null;
  return n;
}
function pump(C) {
  C.timer = null;
  while (C.q.length && C.q[0][0] <= Date.now()) { const d = C.q.shift()[1]; if (!C.hole && C.cli.readyState === 1) C.cli.send(d); }
  if (C.q.length) C.timer = setTimeout(() => pump(C), Math.max(1, C.q[0][0] - Date.now()));
}
for (const [port, bport] of pairs) {
  ST[port] = { up: 0, down: 0, upN: 0, downN: 0, upP: 0, downP: 0 };
  const wss = new WebSocketServer({ port, handleProtocols: (p) => (p.has('mqtt') ? 'mqtt' : false) });
  wss.on('connection', (cli) => {
    if (Date.now() < (blockUntil[port] || 0)) { cli.terminate(); return; }
    const up = new WebSocket('ws://127.0.0.1:' + bport, ['mqtt']);
    const C = { port, cli, up, hole: false, pend: [], last: 0, q: [], timer: null, pu: {}, pd: {} };
    conns.add(C);
    const T0 = Date.now();
    cli.on('message', (d, bin) => { if (DBG) console.log(Date.now() - T0, 'c->b', d.length, d[0], bin); if (C.hole) return; ST[port].up += d.length; ST[port].upN++; ST[port].upP += mqttCount(C.pu, d); if (up.readyState === 1) up.send(d); else C.pend.push(d); });
    up.on('open', () => { while (C.pend.length) up.send(C.pend.shift()); });
    up.on('message', (d, bin) => {
      if (DBG) console.log(Date.now() - T0, 'b->c', d.length, d[0], bin);
      if (C.hole) return;
      ST[port].down += d.length; ST[port].downN++; ST[port].downP += mqttCount(C.pd, d);
      let delay = lat + -Math.log(1 - rnd()) * jit;
      if (rnd() < stallP) delay += stallMs;
      const at = Math.max(C.last, Date.now() + delay); C.last = at;
      C.q.push([at, d]); if (!C.timer) pump(C);
    });
    const close = (why) => () => { if (DBG) console.log('close', why); if (C.hole) return; conns.delete(C); try { cli.terminate(); } catch (e) {} try { up.terminate(); } catch (e) {} };
    cli.on('close', (c, r) => { if (DBG) console.log('cli close', c, String(r)); close('cli')(); }); up.on('close', (c, r) => { if (DBG) console.log('up close', c, String(r)); close('up')(); });
    cli.on('error', (e) => { if (DBG) console.log('cli error', e.message); close('cli-err')(); }); up.on('error', (e) => { if (DBG) console.log('up error', e.message); close('up-err')(); });
  });
}
process.stdin.on('data', (b) => {
  for (const line of String(b).split('\n')) {
    const [cmd, ms, ...ps] = line.trim().split(/\s+/);
    const only = ps.length ? new Set(ps.map(Number)) : null, hit = (C) => !only || only.has(C.port);
    const ports = only ? [...only] : pairs.map((p) => p[0]);
    if (cmd === 'drop') { ports.forEach((p) => { blockUntil[p] = Date.now() + Number(ms || 4000); }); let n = 0; for (const C of [...conns]) if (hit(C)) { n++; conns.delete(C); try { C.cli.terminate(); } catch (e) {} try { C.up.terminate(); } catch (e) {} } console.log('drop', n); }
    if (cmd === 'hole') { ports.forEach((p) => { blockUntil[p] = Date.now() + Number(ms || 3000); }); let n = 0; for (const C of [...conns]) if (hit(C)) { n++; C.hole = true; conns.delete(C); } console.log('hole', n); }
    if (cmd === 'stat') console.log('stat ' + JSON.stringify(ST));
    if (cmd === 'reset') { for (const k in ST) ST[k] = { up: 0, down: 0, upN: 0, downN: 0, upP: 0, downP: 0 }; console.log('reset'); }
  }
});
console.log('netsim ' + pairs.map((p) => 'ws://127.0.0.1:' + p[0] + ' -> ' + p[1]).join(', '));
