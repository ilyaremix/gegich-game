// Этап 6.1: плавные чужие машины без браузера. node tools/test/netinterp.mjs
// Модель: машина друга едет змейкой с переменной скоростью (точная траектория с шагом 1 мс), его телефон шлёт
// состояние 'rs' как игра (кадры 60 FPS с дрожью, отправка, когда накопилось 1/15 с), сеть доставляет сообщения
// по порядку (как TCP у брокера) с задержкой, разбросом и зависаниями (тогда приходит пачка). Наш телефон рисует
// 60 FPS. Сравниваем старый способ (последнее состояние, досчитанное по времени прихода, + сглаживание) и NetTrack.
// Рывки - 99-й процентиль ускорения видимой машины (настоящая едет с ускорением до ~25 м/с²), отставание - сдвиг
// по времени, при котором видимая машина лучше всего совпадает с настоящей, и ошибка формы пути при этом сдвиге;
// «сейчас» - расстояние до того места, где друг на самом деле; «мимо пути» - насколько машина уходит с настоящего пути.
import { NetTrack, NI, netTs } from '../../game/src/net/interp.js';

let fails = 0, n = 0;
const ok = (c, msg) => { n++; if (!c) { fails++; console.log('FAIL', msg); } else console.log('  ok', msg); };
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const r2 = (v) => Math.round(v * 100) / 100;

// настоящая траектория: шаг 1 мс, угол как в игре (вперёд = (-sin a, -cos a))
function trajectory(sec, seed, rough) {
  if (rough) return roughTraj(sec, seed);
  const R = rng(seed), N = Math.round(sec * 1000), P = new Float64Array(N * 4);
  let x = 0, z = 0, a = 0.3; const ph = R() * 6;
  for (let i = 0; i < N; i++) {
    const t = i / 1000, v = 22 + 6 * Math.sin(0.5 * t + ph), w = 0.55 * Math.sin(0.9 * t) + 0.35 * Math.sin(2.3 * t + 1 + ph);
    const vx = -Math.sin(a) * v, vz = -Math.cos(a) * v;
    P[i * 4] = x; P[i * 4 + 1] = z; P[i * 4 + 2] = a; P[i * 4 + 3] = v;
    x += vx / 1000; z += vz / 1000; a += w / 1000;
  }
  return { N, at(tms) { const i = Math.max(0, Math.min(N - 1, Math.round(tms))); const v = P[i * 4 + 3], a = P[i * 4 + 2]; return { x: P[i * 4], z: P[i * 4 + 1], a, vx: -Math.sin(a) * v, vz: -Math.cos(a) * v }; } };
}

function roughTraj(sec, seed) {
  const R = rng(seed * 13 + 5), N = Math.round(sec * 1000), P = new Float64Array(N * 4);
  let x = 0, z = 0, a = 0.3, v = 20, ev = null, next = 1500;
  for (let i = 0; i < N; i++) {
    if (i >= next && !ev) { const k = R(); ev = { k: k < 0.35 ? 'crash' : k < 0.65 ? 'brake' : 'hb', t0: i, s: R() < 0.5 ? -1 : 1 }; next = i + 1800 + R() * 1500; }
    let w = 0.4 * Math.sin(i / 1000 * 0.9), acc = (24 - v) * 0.8;
    if (ev) { const e = i - ev.t0;
      if (ev.k === 'crash') { if (e === 0) { v *= 0.15; a += ev.s * 0.5; } acc = 2; if (e > 700) ev = null; }
      else if (ev.k === 'brake') { acc = -16; if (v < 4 || e > 1100) ev = null; }
      else { w = ev.s * 2.6; acc = -6; if (e > 600) ev = null; } }
    v = Math.max(0, v + acc / 1000);
    const vx = -Math.sin(a) * v, vz = -Math.cos(a) * v;
    P[i * 4] = x; P[i * 4 + 1] = z; P[i * 4 + 2] = a; P[i * 4 + 3] = v;
    x += vx / 1000; z += vz / 1000; a += w / 1000;
  }
  return { N, P, at(tms) { const i = Math.max(0, Math.min(N - 1, Math.round(tms))); const v = P[i * 4 + 3], a = P[i * 4 + 2]; return { x: P[i * 4], z: P[i * 4 + 1], a, vx: -Math.sin(a) * v, vz: -Math.cos(a) * v }; } };
}
// net: { lat, jit (среднее экспоненциального разброса), stallP, stallMs, oldClient }
function run(net, seed, algo) {
  const R = rng(seed * 7 + 1), sec = 30, tr0 = trajectory(sec, seed, net.rough), CLK = 123456.789; // часы друга сдвинуты
  const TG = [[0, 0]]; // настоящее время -> время игры друга
  const tr = { at(tms) { let k = TG.length - 1; while (k > 0 && TG[k][0] > tms) k--; const A = TG[k], B = TG[Math.min(TG.length - 1, k + 1)]; const gg = B[0] > A[0] ? A[1] + (B[1] - A[1]) * Math.min(1, (tms - A[0]) / (B[0] - A[0])) : A[1] + (tms - A[0]); return tr0.at(gg); } };
  // отправка
  // у друга телефон может тормозить (net.slowFps): кадр 1000/fps мс, а игра двигает мир не больше чем на 50 мс за кадр -
  // время игры (tm) и сама машина идут медленнее настоящего времени (ts)
  const msgs = []; let t = 500, g = 500, acc = 0, last = 0;
  while (t < sec * 1000 - 600) {
    const raw = net.slowFps ? 1000 / net.slowFps + (R() - 0.5) * 8 : 1000 / 60 + (R() - 0.5) * 6, dt = Math.min(raw, 50); t += raw; g += dt; acc += dt / 1000;
    if (acc > 1 / 15) {
      acc = 0; const s = tr0.at(g);
      const m = { t: 'rs', x: r2(s.x), z: r2(s.z), y: 0, a: r2(s.a), vx: r2(s.vx), vz: r2(s.vz), tm: r2(g / 1000 - 0.5) };
      if (!net.oldClient) m.ts = Math.round(t + CLK);
      let d = net.lat + -Math.log(1 - R()) * net.jit; if (R() < net.stallP) d += net.stallMs;
      const at = Math.max(last, t + d); last = at; msgs.push([at, m]); TG.push([t, g]);
    }
  }
  // приём и показ, 60 FPS
  const disp = []; let k = 0, o = null, trk = new NetTrack(), ft = 1500, prev = ft;
  while (ft < sec * 1000 - 800) {
    while (k < msgs.length && msgs[k][0] <= ft) {
      const [at, m] = msgs[k++];
      if (algo === 'old') { o = o || {}; o.net = m; o.netAt = at; } else trk.push(netTs(m), at, m);
    }
    const dt = (ft - prev) / 1000; prev = ft;
    let p = null;
    if (algo === 'old' && o && o.net) { // как было в game.js (netFollow до этапа 6.1)
      const m = o.net, age = Math.min(0.35, (ft - o.netAt) / 1000), px = m.x + m.vx * age, pz = m.z + m.vz * age;
      if (!o.x || Math.hypot(px - o.x, pz - o.z) > 14) { o.x = px; o.z = pz; }
      const kk = Math.min(1, dt * 10); o.x += (px - o.x) * kk; o.z += (pz - o.z) * kk; p = [o.x, o.z];
    } else if (algo === 'new') { const S = trk.sample(ft, dt); if (S) p = [S.x, S.z, S.D]; }
    if (p) disp.push([ft, p[0], p[1], p[2]]);
    ft += 1000 / 60 + (R() - 0.5) * 4;
  }
  return metrics(disp, tr);
}

function metrics(disp, tr) {
  const D = disp.filter((d) => d[0] > 3000);
  const acc = [];
  for (let i = 1; i < D.length - 1; i++) {
    const h1 = (D[i][0] - D[i - 1][0]) / 1000, h2 = (D[i + 1][0] - D[i][0]) / 1000;
    const ax = 2 * ((D[i + 1][1] - D[i][1]) / h2 - (D[i][1] - D[i - 1][1]) / h1) / (h1 + h2), az = 2 * ((D[i + 1][2] - D[i][2]) / h2 - (D[i][2] - D[i - 1][2]) / h1) / (h1 + h2);
    acc.push(Math.hypot(ax, az));
  }
  acc.sort((u, v) => u - v);
  let best = { L: 0, e: Infinity };
  for (let L = 0; L <= 600; L += 5) {
    let e = 0; for (const d of D) { const s = tr.at(d[0] - L); e += Math.hypot(d[1] - s.x, d[2] - s.z); } e /= D.length;
    if (e < best.e) best = { L, e };
  }
  let e0 = 0; for (const d of D) { const s = tr.at(d[0]); e0 += Math.hypot(d[1] - s.x, d[2] - s.z); } e0 /= D.length;
  const off = []; for (let j = 0; j < D.length; j += 3) { const d = D[j]; let mn = Infinity; for (let tt = d[0] - 1200; tt <= d[0] + 300; tt += 4) { const q = tr.at(tt); const e = Math.hypot(d[1] - q.x, d[2] - q.z); if (e < mn) mn = e; } off.push(mn); }
  off.sort((u, v) => u - v);
  const Ds = D.map((d) => d[3]).filter((v) => v != null);
  return { off99: off[Math.floor(off.length * 0.99)], p99: acc[Math.floor(acc.length * 0.99)], p50: acc[acc.length >> 1], lag: best.L, shape: best.e, now: e0, D: Ds.length ? Ds.reduce((s, v) => s + v, 0) / Ds.length : null };
}

const f1 = (v) => (v == null ? '-' : Math.round(v * 10) / 10);
const NETS = [
  ['хорошая сеть (40 мс ± 10)', { lat: 40, jit: 10, stallP: 0, stallMs: 0 }],
  ['мобильная (80 мс ± 40, иногда зависает на 0,3 с)', { lat: 80, jit: 40, stallP: 0.02, stallMs: 300 }],
  ['плохая (150 мс ± 80, зависания по 0,5 с)', { lat: 150, jit: 80, stallP: 0.04, stallMs: 500 }],
  ['мобильная, друг на старой версии (без ts)', { lat: 80, jit: 40, stallP: 0.02, stallMs: 300, oldClient: true }],
  ['мобильная, удары о стены, торможения, ручник', { lat: 80, jit: 40, stallP: 0.02, stallMs: 300, rough: true }],
  ['мобильная, у друга тормозит телефон (14 FPS)', { lat: 80, jit: 40, stallP: 0.02, stallMs: 300, slowFps: 14 }],
];
console.log('сеть | способ | рывки p99 м/с² (p50) | отставание мс | ошибка формы м | ошибка «сейчас» м | мимо пути p99 м');
const SUM = {};
for (const [name, net] of NETS) {
  const res = {};
  for (const algo of ['old', 'new']) {
    const runs = [1, 2, 3].map((sd) => run(net, sd, algo));
    const avg = (k) => runs.reduce((s, r) => s + r[k], 0) / runs.length;
    res[algo] = { p99: avg('p99'), p50: avg('p50'), lag: avg('lag'), shape: avg('shape'), now: avg('now'), off99: avg('off99') };
    const r = res[algo];
    console.log(`${name} | ${algo === 'old' ? 'было' : 'стало'} | ${f1(r.p99)} (${f1(r.p50)}) | ${Math.round(r.lag)} | ${f1(r.shape)} | ${f1(r.now)} | ${f1(r.off99)}`);
  }
  SUM[name] = res;
}
const [good, mob, bad, old, rough, slow] = NETS.map((x) => SUM[x[0]]);
ok(slow.new.p99 < slow.old.p99 * 0.3 && slow.new.shape < 0.6, `у друга тормозит телефон: рывков в 3+ раза меньше, путь точный (${f1(slow.old.p99)} -> ${f1(slow.new.p99)} м/с², форма ${f1(slow.new.shape)} м)`);
ok(good.new.p99 < good.old.p99 * 0.2, `хорошая сеть: рывков в 5+ раз меньше (${f1(good.old.p99)} -> ${f1(good.new.p99)} м/с²)`);
ok(mob.new.p99 < mob.old.p99 * 0.1, `мобильная сеть: рывков в 10+ раз меньше (${f1(mob.old.p99)} -> ${f1(mob.new.p99)} м/с²)`);
ok(bad.new.p99 < bad.old.p99 * 0.25, `плохая сеть: рывков в 4+ раза меньше (${f1(bad.old.p99)} -> ${f1(bad.new.p99)} м/с²)`);
ok(old.new.p99 < old.old.p99 * 0.2, `друг на старой версии (время гонки вместо ts): рывков в 5+ раз меньше (${f1(old.old.p99)} -> ${f1(old.new.p99)} м/с²)`);
for (const [nm, r] of [['хорошая', good], ['мобильная', mob], ['плохая', bad], ['старая версия', old], ['удары', rough], ['тормозит телефон', slow]]) {
  ok(r.new.lag <= r.old.lag, `${nm}: отставание не больше прежнего (${Math.round(r.old.lag)} -> ${Math.round(r.new.lag)} мс)`);
  ok(r.new.now < r.old.now, `${nm}: машина ближе к тому месту, где друг на самом деле (${f1(r.old.now)} -> ${f1(r.new.now)} м)`);
}
ok(rough.new.off99 < 2.5, `удары о стены: машина почти не уходит с пути (p99 ${f1(rough.new.off99)} м; было ${f1(rough.old.off99)} м - старый способ отставал и дёргался, но не проскакивал)`);
ok(good.new.shape < 0.3 && mob.new.shape < 0.6, `ошибка формы пути маленькая (${f1(good.new.shape)} / ${f1(mob.new.shape)} м)`);

// частные случаи
{
  const T = new NetTrack(), m = (ts, x, extra) => Object.assign({ x, z: 0, y: 0, a: 0, vx: 20, vz: 0 }, extra || {});
  for (let i = 0; i < 10; i++) T.push(1000 + i * 66, 5000 + i * 66 + 40, m(1000 + i * 66, i * 66 * 0.02));
  ok(T.push(1000 + 3 * 66, 5700, m(0, 0)) === false && T.buf.length === 10, 'повтор старого снимка не ломает буфер');
  const r0 = T.resets; T.push(20, 5800, m(20, 0)); ok(T.resets === r0 + 1 && T.buf.length === 1, 'часы друга сбросились (перезагрузил игру) - буфер заново');
  const U = new NetTrack(); for (let i = 0; i < 10; i++) U.push(i * 66, 1000 + i * 66, m(0, i * 1.32));
  U.sample(1000 + 9 * 66 + 60, 1 / 60); for (let k = 1; k <= 120; k++) U.sample(1000 + 9 * 66 + 60 + k * 16.7, 1 / 60);
  const S1 = U.sample(1000 + 9 * 66 + NI.extra + 1500, 1 / 60);
  ok(S1.hold && Math.abs(S1.vx) < 0.5, `нет новых снимков дольше ${NI.extra} мс - машина останавливается, а не уезжает (${f1(S1.vx)} м/с)`);
  const far = U.target(1000 + 9 * 66 + NI.extra + 1500); ok(Math.abs(far.x - (9 * 1.32 + 20 * NI.extra / 1000)) < 0.05, `досчёт вперёд не дальше ${NI.extra} мс (${f1(far.x)} м)`);
  const V = new NetTrack(); for (let i = 0; i < 6; i++) V.push(i * 66, 1000 + i * 66, m(0, i * 1.32)); V.sample(1000 + 5 * 66, 1 / 60);
  V.push(6 * 66, 1000 + 6 * 66, m(0, 300)); V.push(7 * 66, 1000 + 7 * 66, m(0, 301.32)); const J = V.sample(1000 + 7 * 66 + 40, 1 / 60);
  ok(Math.abs(J.x - 301.32) < 3, `возрождение в 300 м - прыжок, без пролёта через город (${f1(J.x)} м)`);
  const W = new NetTrack(); for (let i = 0; i < 8; i++) W.push(i * 66, 1000 + i * 66, m(0, 0, { vx: 0, pv: [i * 0.1, 0, 0] }));
  const P = W.target(1000 + 7 * 66 - 20); ok(P.pv && P.pv[0] > 0.3 && P.pv[0] < 0.7, `пешком: место человека тоже плавно (${f1(P.pv && P.pv[0])} м)`);
}
console.log(fails ? `ПРОВАЛ ${fails} из ${n}` : `все ${n} проверок пройдены`);
process.exit(fails ? 1 : 0);
