// Этап 3.3: проверка физики машин без браузера (src/vehicles/drive.js на ровном месте).
// Разгон 0-100, максималка (и с нитро), круг на полном руле, ручник в повороте, выход из заноса, змейка.
//   node tools/test/drive.mjs            - таблица по всем машинам
// Ошибка (код 1), если машина разворачивается сама, физика выдаёт NaN или занос не гаснет.
import { driveGround, bodyMotion } from '../../game/src/vehicles/drive.js';
import { VEH } from '../../game/src/vehicles/specs.js';

const DT = 1 / 30, wrap = (x) => { while (x > Math.PI) x -= 2 * Math.PI; while (x < -Math.PI) x += 2 * Math.PI; return x; };
const car0 = () => ({ x: 0, z: 0, a: 0, vx: 0, vz: 0, vF: 0, vR: 0, w: 0, st: 0, gear: 0, nitro: 1, nOn: false, hb: false, roll: 0, pitch: 0 });
function tick(c, S, inp, mult = 1) {
  c.st += ((inp.steer || 0) - c.st) * Math.min(1, DT * 9); c.hb = !!inp.hb; c.nOn = !!inp.nitro;
  const max = S.max * mult * (c.nOn ? 1.25 : 1), ax = driveGround(c, S, inp, DT, max, {});
  c.axS = (c.axS || 0) + (ax - (c.axS || 0)) * Math.min(1, DT * 8); bodyMotion(c, S, DT, null);
  c.x += c.vx * DT; c.z += c.vz * DT;
  for (const k of ['vx', 'vz', 'a', 'w', 'roll', 'pitch']) if (!Number.isFinite(c[k])) throw new Error('NaN в ' + k);
}
const spd = (c) => Math.hypot(c.vx, c.vz);
function upTo(S, v, nitro) { const c = car0(); let t = 0; while (spd(c) < v && t < 30) { tick(c, S, { gas: 1, nitro }); t += DT; } return { c, t }; }

const rows = [], bad = [];
for (const [id, S] of Object.entries(VEH)) {
  if (id.endsWith('C')) continue;
  const r = { id };
  { const u = upTo(S, 100 / 3.6); r.t100 = u.t >= 30 ? '-' : +u.t.toFixed(1); }
  { const c = car0(); for (let i = 0; i < 40 / DT; i++) tick(c, S, { gas: 1 }); r.vmax = Math.round(spd(c) * 3.6); }
  { const c = car0(); for (let i = 0; i < 40 / DT; i++) tick(c, S, { gas: 1, nitro: 1 }); r.vNit = Math.round(spd(c) * 3.6); }
  // круг на полном руле с газом: радиус траектории и угол заноса (установившийся)
  for (const kmh of [60, 100]) {
    const { c } = upTo(S, kmh / 3.6); let bMax = 0, aSum = 0, n = 0, a0 = c.a, vs = 0;
    for (let i = 0; i < 4 / DT; i++) {
      tick(c, S, { gas: spd(c) < kmh / 3.6 ? 1 : 0, steer: 1 });
      if (i > 1.5 / DT) { const vd = Math.atan2(-c.vx, -c.vz); aSum += Math.abs(wrap(vd - (c.vd ?? vd))); c.vd = vd; vs += spd(c); n++; bMax = Math.max(bMax, Math.abs(c.beta)); }
    }
    const turnRate = aSum / (n * DT), v = vs / n; r['R' + kmh] = Math.round(v / Math.max(1e-3, turnRate)); r['b' + kmh] = Math.round(bMax * 57.3);
    if (Math.abs(wrap(c.a - a0)) > 0 && bMax > 1.2) bad.push(id + ': разворот на полном руле ' + kmh);
  }
  // ручник в повороте на 80 км/ч (газ не отпускаем): 1 с, потом отпустить и рулить прямо - занос должен погаснуть, без разворота
  {
    const { c } = upTo(S, 80 / 3.6); let bMax = 0, rec = -1;
    for (let i = 0; i < 1 / DT; i++) { tick(c, S, { gas: 1, steer: 1, hb: 1 }); bMax = Math.max(bMax, Math.abs(c.beta)); }
    r.vHb = Math.round(spd(c) * 3.6);
    for (let i = 0; i < 4 / DT; i++) { tick(c, S, { gas: 1, steer: 0 }); if (rec < 0 && Math.abs(c.beta) < 0.08) rec = i * DT; }
    r.bHb = Math.round(bMax * 57.3); r.rec = +rec.toFixed(2);
    if (bMax > 1.4) bad.push(id + ': ручник разворачивает (' + r.bHb + '°)');
    if (rec < 0) bad.push(id + ': занос не гаснет');
  }
  // змейка на 100 км/ч: руль туда-сюда 0,8 Гц - угол заноса не должен расти
  {
    const { c } = upTo(S, 100 / 3.6); let bMax = 0;
    for (let i = 0; i < 6 / DT; i++) { tick(c, S, { gas: 1, steer: Math.sin(i * DT * 2 * Math.PI * 0.8) > 0 ? 1 : -1 }); bMax = Math.max(bMax, Math.abs(c.beta)); }
    r.bSl = Math.round(bMax * 57.3); if (bMax > 1.2) bad.push(id + ': змейка срывает в разворот');
  }
  // крен и клевок: максимум на круге и при торможении с 100
  {
    const { c } = upTo(S, 100 / 3.6); let p = 0, ro = 0;
    for (let i = 0; i < 1.5 / DT; i++) { tick(c, S, { brake: 1 }); p = Math.min(p, c.pitch); }
    const d = upTo(S, 60 / 3.6).c; for (let i = 0; i < 2 / DT; i++) { tick(d, S, { gas: 1, steer: 1 }); ro = Math.max(ro, Math.abs(d.roll)); }
    r.pitch = +(p * 57.3).toFixed(1); r.roll = +(ro * 57.3).toFixed(1);
  }
  // задний ход с рулём: без NaN и без раскрутки
  { const c = car0(); for (let i = 0; i < 4 / DT; i++) tick(c, S, { brake: 1, steer: i % 60 < 30 ? 1 : -1 }); r.vRev = Math.round(spd(c) * 3.6); }
  rows.push(r);
}
const cols = Object.keys(rows[0]);
console.log(cols.map((k) => k.padStart(6)).join(' '));
for (const r of rows) console.log(cols.map((k) => String(r[k]).padStart(6)).join(' '));
console.log('t100 - разгон 0-100 (с), vmax/vNit - максималка и с нитро (км/ч), R60/R100 - радиус на полном руле (м), b - угол заноса (°),');
console.log('vHb/bHb - скорость и занос после 1 с ручника с 80 (км/ч, °), rec - выход из заноса (с), bSl - змейка, pitch/roll - клевок и крен (°)');
if (bad.length) { console.log('ПРОБЛЕМЫ:\n' + bad.join('\n')); process.exit(1); }
console.log('OK');
