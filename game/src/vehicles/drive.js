// Этап 3.3: аркадная физика машины. Раньше скорость поворачивалась вместе с кузовом жёстко (заноса не было вовсе).
// Теперь: кузов вращается с инерцией (рысканье), а скорость остаётся в мире - боковое скольжение гасят шины, но
// не сильнее предела сцепления (latG). На скорости и с ручником машина уходит в занос; помощник дрифта не даёт
// развернуться (тянет нос к направлению движения, если игрок не контрит сам). Ручник срывает зад, нитро разгоняет.
// Крен, клевок и подвеска - пружины с затуханием от ускорений и от земли под колёсами (только вид).
import { hyp } from '../core/fmath.js'; // 14: быстрый корень вместо Math.hypot
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const GEARS = [0.27, 0.45, 0.63, 0.81, 1.0], GACC = [1.05, 0.74, 0.52, 0.36, 0.26];

/** Коробка: передача по скорости, обороты 0..1, тяга на этой передаче. onShift - щелчок при переключении. */
export function gearAcc(car, S, vF, max, dt, idle, onShift) {
  let g = car.gear || 0, top = GEARS[g] * max;
  if (car.shift > 0) { car.shift -= dt; return 0; }
  if (!idle && vF > top * 0.98 && g < 4) { car.gear = g + 1; car.shift = S.shiftT || 0.26; if (onShift) onShift(car); return 0; }
  if (g > 0 && vF < GEARS[g - 1] * max * 0.8) car.gear = g - 1;
  g = car.gear || 0; top = GEARS[g] * max;
  const lo = g ? GEARS[g - 1] * max * 0.8 : 0; car.rpm = clamp((vF - lo) / Math.max(1, top - lo), 0, 1);
  return idle ? 0 : S.acc * GACC[g] * (g === 4 ? 1 - clamp(vF / max, 0, 1) * 0.6 : 1);
}

/**
 * Шаг по земле. car: vx, vz, a (курс), w (рысканье), st (руль -1..1), hb, nOn, spin, spinDir, flat, slick, mud.
 * inp: gas, brake. Возвращает продольное ускорение (для клевка).
 */
export function driveGround(car, S, inp, dt, max, opt) {
  opt = opt || {};
  let a = car.a, fx = -Math.sin(a), fz = -Math.cos(a), rx = Math.cos(a), rz = -Math.sin(a);
  let vF = car.vx * fx + car.vz * fz;
  const vR = car.vx * rx + car.vz * rz, vF0 = vF;
  // продольно: мотор по передачам, тормоз, сопротивление, ручник, нитро
  if (inp.gas > 0 && !(car.stall > 0)) { let acc = gearAcc(car, S, vF, max, dt, false, opt.onShift); if (vF < -0.5) acc = 30; vF += acc * inp.gas * dt; } else gearAcc(car, S, vF, max, dt, true);
  if (car.nOn && vF > -1 && vF < max) vF += S.acc * 0.7 * dt;
  if (inp.brake > 0) { if (vF > 0.5) vF -= 34 * dt * inp.brake; else vF = Math.max(-11, vF - 13 * dt * inp.brake); }
  if (!inp.gas && !inp.brake && !car.nOn) vF -= vF * 0.55 * dt;
  if (car.hb) vF -= vF * 0.45 * dt;
  if (vF > max) vF += (max - vF) * Math.min(1, 2.5 * dt);
  // рысканье: цель от руля (как раньше: на скорости руль мягче), с инерцией - тяжёлые машины поворачивают «вальяжнее»
  const spd = Math.abs(vF), sf = clamp(spd / 6, 0, 1) * (1 - 0.42 * clamp(spd / 40, 0, 1)), dir = vF >= -0.3 ? 1 : -1;
  let wT = -car.st * S.turn * sf * dir * (car.hb ? 1.4 : 1) * (car.flat > 0 ? 0.75 : 1);
  // передний и полный привод на пределе сцепления «плывут» носом (снос), задний - уводит зад (занос)
  const cap0 = (S.latG || 36) * (car.mud > 0 ? 0.6 : 1) * (car.slick > 0 ? 0.25 : 1), beta = vF > 3 ? Math.atan2(vR, vF) : 0;
  if ((S.drive !== 'rwd' || S.big) && !car.hb && !(car.spin > 0) && vF > 3) { // грузовики и автобус - тоже сносом
    const k = S.drive === 'awd' ? 1.4 : 1.12, wM = cap0 / vF * (1 + (k - 1) * clamp(1 - Math.abs(beta) / 0.14, 0, 1));
    wT = clamp(wT, -wM, wM);
  }
  car.w = car.w || 0;
  car.w += (wT - car.w) * Math.min(1, dt * (S.yawK || 13));
  // помощник дрифта: угол заноса больше ~18° - нос тянется к направлению движения, если кузов крутит «в занос»
  const b0 = 0.32, kA = (S.assist || 7) * (opt.bot ? 1.6 : 1); // beta - только вперёд: задом помощник путает стороны
  if (Math.abs(beta) > b0 && car.w * beta > 0 && !(car.spin > 0)) car.w = Math.sign(car.w) * Math.max(0, Math.abs(car.w) - (Math.abs(beta) - b0) * kA * 12 * dt);
  a += car.w * dt;
  if (car.spin > 0) a += car.spinDir * 5.5 * dt;
  car.a = a;
  // скорость остаётся в мире, кузов повернулся: в новых осях появляется боковое скольжение
  const wx = fx * vF + rx * vR, wz = fz * vF + rz * vR;
  fx = -Math.sin(a); fz = -Math.cos(a); rx = Math.cos(a); rz = -Math.sin(a);
  let nF = wx * fx + wz * fz, nR = wx * rx + wz * rz;
  // шины гасят скольжение: быстро на малом угле, но не сильнее предела сцепления (на малой скорости - почти жёстко)
  let rate = (S.grip || 7.5) * 3 * (1 + 2 * (1 - clamp(spd / 8, 0, 1))), cap = cap0;
  if (car.hb) { rate *= 0.12; cap *= 0.35; }
  if (car.spin > 0) { rate *= 0.15; cap *= 0.2; }
  if (car.slick > 0) rate *= 0.2;
  if (S.drive === 'rwd' && !S.big && inp.gas > 0 && spd < 22 && Math.abs(car.st) > 0.5) cap *= 0.78; // заднеприводные - заносит под газом
  let dv = nR * (1 - Math.exp(-rate * dt)); dv = clamp(dv, -cap * dt, cap * dt);
  // часть погашенного бокового скольжения уходит в скорость вперёд: в заносе машина не встаёт колом
  const v0 = hyp(nF, nR); nR -= dv; if (nF > 1) nF += (v0 - hyp(nF, nR)) * (car.hb ? 0.75 : 0.5);
  car.vF = nF; car.vR = nR; car.slip = Math.abs(nR); car.beta = spd > 3 ? Math.atan2(nR, spd) : 0;
  car.vx = fx * nF + rx * nR; car.vz = fz * nF + rz * nR;
  return dt > 0 ? (nF - vF0) / dt : 0;
}

/** В воздухе: скорость в мире не меняется, руль немного разворачивает машину (управление в полёте). */
export function driveAir(car, inp, dt) {
  car.w = (car.w || 0) + ((-car.st * 1.2) - (car.w || 0)) * Math.min(1, dt * 3);
  car.a += car.w * dt;
  const fx = -Math.sin(car.a), fz = -Math.cos(car.a), rx = Math.cos(car.a), rz = -Math.sin(car.a);
  car.vF = car.vx * fx + car.vz * fz; car.vR = car.vx * rx + car.vz * rz; car.slip = 0;
}

/**
 * Кузов (только вид): крен от бокового ускорения, клевок от продольного, наклон по земле под колёсами, пружины
 * с затуханием (качнётся и успокоится). grd - земля под колёсами (carGround в game.js: pitch, roll, dy, h[]) или null.
 */
export function bodyMotion(car, S, dt, grd) {
  dt = Math.min(dt, 0.05);
  const ay = (car.vF || 0) * (car.w || 0), ax = car.axS || 0;
  let rollT = clamp(-ay * (S.rollK || 0.002), -0.1, 0.1), pitchT = clamp(ax * (S.pitchK || 0.002), -0.06, 0.06);
  if (car.air) pitchT = clamp(Math.atan2(car.vy || 0, Math.max(4, Math.abs(car.vF || 0))) * 0.6, -0.5, 0.5); // в полёте нос по траектории
  if (grd && !car.air) { pitchT += clamp(grd.pitch, -0.25, 0.25); rollT += clamp(grd.roll, -0.25, 0.25); }
  const K = S.springK || 120, C = S.springC || 11;
  car.rollV = (car.rollV || 0) + ((rollT - (car.roll || 0)) * K - (car.rollV || 0) * C) * dt; car.roll = (car.roll || 0) + car.rollV * dt;
  car.pitchV = (car.pitchV || 0) + ((pitchT - (car.pitch || 0)) * K - (car.pitchV || 0) * C) * dt; car.pitch = (car.pitch || 0) + car.pitchV * dt;
  car.roll = clamp(car.roll, -0.3, 0.3); car.pitch = clamp(car.pitch, -0.55, 0.55);
}
