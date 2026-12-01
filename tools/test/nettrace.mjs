// Этап 6.2: «слать 15 раз в секунду» против «слать по ошибке досчёта» на настоящих заездах из игры.
// node tools/test/nettrace.mjs /tmp/ns/netsmooth.json [задержка разброс доля_зависаний зависание_мс]
// netsmooth.py пишет путь хоста кадр за кадром (traces: [время мс, x, z, a, vx, vz, y, руль, время гонки с]) - с ударами
// о стены и машины, низкой частотой кадров эмуляции. Здесь каждый заезд прогоняется через одну и ту же модель сети
// (по порядку, задержка, разброс, зависания) дважды: отправка как у прода (раз в 1/15 с времени гонки) и как в 6.2
// (drDue), приём - NetTrack 60 кадров в секунду. Один и тот же путь - честное сравнение (в браузере заезды разные).
import { readFileSync } from 'node:fs';
import { NetTrack, netTs } from '../../game/src/net/interp.js';
import { drRates, drDue } from '../../game/src/net/room.js';

const [file, lat = 80, jit = 40, stallP = 0.02, stallMs = 300] = process.argv.slice(2);
const J = JSON.parse(readFileSync(file, 'utf8'));
const traces = [].concat(J.new && J.new.traces || [], J.old && J.old.traces || []).filter((t) => t && t.length > 50 && t[0].length >= 9);
if (!traces.length) { console.log('нет путей с полным состоянием (нужен netsmooth.py этапа 6.2)'); process.exit(1); }
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const r2 = (v) => Math.round(v * 100) / 100, r1 = (v) => Math.round(v * 10) / 10;
function at(T, t) {
  let lo = 0, hi = T.length - 1; if (t <= T[0][0]) return T[0]; if (t >= T[hi][0]) return T[hi];
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (T[m][0] <= t) lo = m; else hi = m; }
  const a = T[lo], b = T[hi], u = (t - a[0]) / Math.max(1e-9, b[0] - a[0]); return [t, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
}
function run(T, policy, seed) {
  const R = rng(seed * 13 + 7), msgs = []; let acc = 0, last = 0, L = null, n = 0;
  for (let i = 1; i < T.length; i++) {
    const f = T[i], gdt = Math.max(0, f[8] - T[i - 1][8]); acc += gdt;
    const cur = { x: f[1], z: f[2], a: f[3], vx: f[4], vz: f[5], y: f[6], st: f[7] };
    let due = acc > 1 / 15;
    if (due && policy === 'dr' && L) due = drDue(L, cur, f[8] - L.gt);
    if (!due) continue;
    acc = 0; n++;
    const m = { t: 'rs', x: r2(f[1]), z: r2(f[2]), y: r2(f[6]), a: r2(f[3]), vx: policy === 'dr' ? r1(f[4]) : r2(f[4]), vz: policy === 'dr' ? r1(f[5]) : r2(f[5]), tm: r2(f[8]), ts: Math.round(f[0]) };
    if (policy === 'dr') { const Rt = drRates(L, m, L ? f[8] - L.gt : 0); L = { gt: f[8], x: m.x, z: m.z, a: m.a, vx: m.vx, vz: m.vz, y: f[6], st: f[7], q: Rt.q, w: Rt.w }; }
    let d = +lat + -Math.log(1 - R()) * jit; if (R() < stallP) d += +stallMs;
    const tA = Math.max(last, f[0] + d); last = tA; msgs.push([tA, m]);
  }
  const trk = new NetTrack(), D = []; let k = 0;
  for (let t = T[0][0] + 600; t < T[T.length - 1][0] - 300; t += 1000 / 60) {
    while (k < msgs.length && msgs[k][0] <= t) { const [tA, m] = msgs[k++]; trk.push(netTs(m), tA, m); }
    const S = trk.sample(t, 1 / 60); if (S) D.push([t, S.x, S.z]);
  }
  const E = D.filter((d) => d[0] > T[0][0] + 1500);
  let now = 0; for (const d of E) { const p = at(T, d[0]); now += Math.hypot(d[1] - p[1], d[2] - p[2]); } now /= E.length;
  const ac = []; for (let i = 1; i < E.length - 1; i++) { const h = 1 / 60; ac.push(Math.hypot((E[i + 1][1] - 2 * E[i][1] + E[i - 1][1]) / (h * h), (E[i + 1][2] - 2 * E[i][2] + E[i - 1][2]) / (h * h))); }
  ac.sort((u, v) => u - v);
  const sec = (T[T.length - 1][0] - T[0][0]) / 1000;
  return { now, p99: ac[Math.floor(ac.length * 0.99)], hz: n / sec };
}
const f2 = (v) => Math.round(v * 100) / 100;
const S = { fix: [], dr: [] };
traces.forEach((T, ti) => {
  const fps = (T.length - 1) / ((T[T.length - 1][0] - T[0][0]) / 1000), dist = T.reduce((s, f, i) => (i ? s + Math.hypot(f[1] - T[i - 1][1], f[2] - T[i - 1][2]) : 0), 0);
  const row = {};
  for (const pol of ['fix', 'dr']) { const rs = [1, 2, 3, 4, 5, 6].map((sd) => run(T, pol, sd)); const av = (q) => rs.reduce((s, r) => s + r[q], 0) / rs.length; row[pol] = { now: av('now'), p99: av('p99'), hz: av('hz') }; S[pol].push(row[pol]); }
  console.log(`заезд ${ti + 1}: ${f2(fps)} кадров/с, ${Math.round(dist)} м | 15 в секунду: ${f2(row.fix.hz)} снимков/с, «сейчас» ${f2(row.fix.now)} м, рывки ${Math.round(row.fix.p99)} | по досчёту: ${f2(row.dr.hz)} снимков/с, «сейчас» ${f2(row.dr.now)} м, рывки ${Math.round(row.dr.p99)}`);
});
const avg = (a, q) => a.reduce((s, r) => s + r[q], 0) / a.length;
const res = { fix: { hz: avg(S.fix, 'hz'), now: avg(S.fix, 'now'), p99: avg(S.fix, 'p99') }, dr: { hz: avg(S.dr, 'hz'), now: avg(S.dr, 'now'), p99: avg(S.dr, 'p99') } };
console.log(`всего (${traces.length} заездов): 15 в секунду - ${f2(res.fix.hz)} снимков/с, «сейчас» ${f2(res.fix.now)} м, рывки p99 ${Math.round(res.fix.p99)}; по досчёту - ${f2(res.dr.hz)} снимков/с, «сейчас» ${f2(res.dr.now)} м, рывки p99 ${Math.round(res.dr.p99)}`);
const ok = res.dr.now <= res.fix.now * 1.12 + 0.05 && res.dr.hz < res.fix.hz;
console.log(ok ? 'OK: снимков меньше, машина там же' : 'ПРОВАЛ');
process.exit(ok ? 0 : 1);
