// Сеть похуже для онлайн-тестов (этап 6.1): прокси WebSocket между игрой и локальным брокером.
// node tools/test/netsim.mjs <порт> <порт брокера> [задержка мс] [разброс мс] [доля зависаний] [зависание мс] [seed]
// Сообщения брокер -> игра идут по порядку (как TCP) с задержкой, экспоненциальным разбросом и редкими зависаниями
// (после зависания приходит пачка). Команды в stdin:
//   drop N - оборвать все соединения и N мс не пускать новые (пропала сеть);
//   hole N - старые соединения молча перестают что-либо пропускать (как после смены сети у телефона), новые - через N мс.
import { WebSocketServer, WebSocket } from 'ws';

const [port, bport, lat = 80, jit = 40, stallP = 0.02, stallMs = 300, seed = 1] = process.argv.slice(2).map(Number);
let s = seed >>> 0;
const rnd = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
let blockUntil = 0;
const conns = new Set();
function pump(C) {
  C.timer = null;
  while (C.q.length && C.q[0][0] <= Date.now()) { const d = C.q.shift()[1]; if (!C.hole && C.cli.readyState === 1) C.cli.send(d); }
  if (C.q.length) C.timer = setTimeout(() => pump(C), Math.max(1, C.q[0][0] - Date.now()));
}
const wss = new WebSocketServer({ port, handleProtocols: (p) => (p.has('mqtt') ? 'mqtt' : false) });
wss.on('connection', (cli) => {
  if (Date.now() < blockUntil) { cli.terminate(); return; }
  const up = new WebSocket('ws://127.0.0.1:' + bport, ['mqtt']);
  const C = { cli, up, hole: false, pend: [], last: 0, q: [], timer: null };
  conns.add(C);
  const T0 = Date.now();
  cli.on('message', (d, bin) => { if (process.env.NETSIM_DEBUG) console.log(Date.now() - T0, 'c->b', d.length, d[0], bin); if (C.hole) return; if (up.readyState === 1) up.send(d); else C.pend.push(d); });
  up.on('open', () => { while (C.pend.length) up.send(C.pend.shift()); });
  up.on('message', (d, bin) => {
    if (process.env.NETSIM_DEBUG) console.log(Date.now() - T0, 'b->c', d.length, d[0], bin);
    if (C.hole) return;
    let delay = lat + -Math.log(1 - rnd()) * jit;
    if (rnd() < stallP) delay += stallMs;
    const at = Math.max(C.last, Date.now() + delay); C.last = at;
    C.q.push([at, d]); if (!C.timer) pump(C);
  });
  const DBG = process.env.NETSIM_DEBUG;
  const close = (why) => () => { if (DBG) console.log('close', why); if (C.hole) return; conns.delete(C); try { cli.terminate(); } catch (e) {} try { up.terminate(); } catch (e) {} };
  cli.on('close', (c, r) => { if (DBG) console.log('cli close', c, String(r)); close('cli')(); }); up.on('close', (c, r) => { if (DBG) console.log('up close', c, String(r)); close('up')(); });
  cli.on('error', (e) => { if (DBG) console.log('cli error', e.message); close('cli-err')(); }); up.on('error', (e) => { if (DBG) console.log('up error', e.message); close('up-err')(); });
});
process.stdin.on('data', (b) => {
  for (const line of String(b).split('\n')) {
    const [cmd, ms] = line.trim().split(/\s+/);
    if (cmd === 'drop') { blockUntil = Date.now() + Number(ms || 4000); const n = conns.size; for (const C of [...conns]) { conns.delete(C); try { C.cli.terminate(); } catch (e) {} try { C.up.terminate(); } catch (e) {} } console.log('drop', n); }
    if (cmd === 'hole') { blockUntil = Date.now() + Number(ms || 3000); const n = conns.size; for (const C of [...conns]) { C.hole = true; conns.delete(C); } console.log('hole', n); }
  }
});
console.log('netsim ws://127.0.0.1:' + port + ' -> ' + bport);
