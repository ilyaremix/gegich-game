// Этап 10.3-10.4: физика военной техники без зависимостей от игры (node tools/test/mil.mjs).
// Вперёд при курсе a: (-sin a, -cos a), как у машин и пешехода. Мир W: ground(x, z, y) - высота земли, block(x, z, y, r) - упёрлись ли
// (дом, вода для танка), water(x, z). Ввод inp: mx/mz (-1..1: вбок/вперёд), up/down (0/1), yaw/pitch - куда смотрит камера (мышь).
import { hyp, hyp3 } from '../core/fmath.js'; // 14: быстрый корень вместо Math.hypot
export const MIL = {
  tank: { n: 'ТАНК Т-90', hp: 1400, max: 17, back: 6, acc: 4.2, brake: 11, turn: 0.95, turT: 1.15, gunT: 0.7, gunMin: -0.12, gunMax: 0.32, r: 3.2, len: 6.6, wid: 3.2, step: 1.35,
    // 15: подвеска корпуса (пружина susK, затухание susC; клевок от ускорения pitchA, крен от поворота rollA), уклон (climb - доля потери скорости
    // на подъёме на 1 рад, slopeG - тяжесть вдоль склона), башня с инерцией (turA - разгон поворота, рад/с²), откат корпуса от выстрела (kick)
    susK: 70, susC: 8, pitchA: 0.011, rollA: 0.009, susMax: 0.07, climb: 1.6, slopeG: 0.55, turA: 3.2, kick: 0.9 },
  heli: { n: 'ВЕРТОЛЁТ МИ-24', hp: 520, max: 72, lift: 21, sink: 17, tilt: 0.42, bank: 0.5, yawR: 1.5, drag: 0.085, spin: 3.2, r: 6,
    gE: 0.4, gEh: 9 }, // 15: эффект земли - у земли (ниже gEh м) подъём сильнее на gE, спуск мягче
  plane: { n: 'ШТУРМОВИК СУ-25', hp: 420, vMax: 150, vRot: 36, vStall: 30, thrA: 12, drag: 0.00055, pitchR: 1.9, rollR: 4.2, yawR: 1.15, r: 7, gear: 1.65 },
};
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export function normA(a) { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; }
const G = 9.8;

export function milState(kind, x, y, z, a) {
  return { kind, x, y, z, a, vx: 0, vy: 0, vz: 0, vF: 0, w: 0, pitch: 0, roll: 0, tur: 0, gun: 0, rpm: 0, thr: 0, hp: MIL[kind].hp, ground: true, crash: null, sp: 0 };
}

/** 12: высота земли под 4 опорами корпуса [перед-лево, перед-право, зад-лево, зад-право]; на что выше S.step не заезжает */
const _tf = [0, 0, 0, 0];
function tankFeet(v, W, S) {
  const fx = -Math.sin(v.a), fz = -Math.cos(v.a), rx = Math.cos(v.a), rz = -Math.sin(v.a), hl = S.len / 2, hw = S.wid / 2;
  for (let k = 0; k < 4; k++) { const f = k < 2 ? hl : -hl, r = k % 2 ? hw : -hw, x = v.x + fx * f + rx * r, z = v.z + fz * f + rz * r;
    _tf[k] = W.ground(x, z, v.y + S.step); }
  return _tf;
}
/** упор: перед корпуса (по направлению хода) упирается в уступ выше S.step (стена платформы, парапет), а не в мост над головой */
function tankWall(nx, nz, v, W, S) {
  if (!W.ground) return false;
  const dir = v.vF >= 0 ? 1 : -1, fx = -Math.sin(v.a) * dir, fz = -Math.cos(v.a) * dir, rx = Math.cos(v.a), rz = -Math.sin(v.a), hl = S.len / 2 + 0.2;
  for (const r of [-S.wid / 2, 0, S.wid / 2]) {
    const x = nx + fx * hl + rx * r, z = nz + fz * hl + rz * r, top = W.ground(x, z, v.y + 3.2);
    if (top > v.y + S.step) return true;
  }
  return false;
}
/* ---------- танк: гусеницы (разворот на месте), башня и пушка за прицелом ---------- */
export function tankStep(v, inp, dt, W) {
  const S = MIL.tank, fwd = clamp(inp.mz || 0, -1, 1), turn = clamp(inp.mx || 0, -1, 1);
  // 15: на подъёме тише (мотор тянет, но тяжесть), под горку - разгоняется
  const up = clamp(v.gP || 0, -0.45, 0.45), want = (fwd > 0 ? fwd * S.max : fwd * S.back) * (fwd !== 0 ? clamp(1 - Math.max(0, up * Math.sign(fwd)) * S.climb, 0.35, 1) : 1);
  const k = (Math.sign(want) !== Math.sign(v.vF) && Math.abs(v.vF) > 0.3) || Math.abs(want) < 0.1 ? S.brake : S.acc;
  const vF0 = v.vF; v.vF += clamp(want - v.vF, -k * dt, k * dt); v.vF -= 9.8 * Math.sin(up) * S.slopeG * dt * (Math.abs(fwd) > 0.1 || Math.abs(v.vF) > 0.5 ? 1 : 0);
  // поворот: на месте быстрее, на ходу - медленнее; назад - руль наоборот (как у машины)
  const wT = -turn * S.turn * (1 - 0.35 * Math.min(1, Math.abs(v.vF) / S.max)) * (v.vF < -0.5 ? -1 : 1);
  v.w += (wT - v.w) * Math.min(1, dt * 5);
  v.a = normA(v.a + v.w * dt);
  const fx = -Math.sin(v.a), fz = -Math.cos(v.a), nx = v.x + fx * v.vF * dt, nz = v.z + fz * v.vF * dt;
  // 12: опоры по углам корпуса - на платформу/бордюр до S.step заезжает, выше - упор (раньше земля бралась только под центром
  // с запасом 1 м: на высокой платформе танк проваливался в неё)
  if (W && W.block && (W.block(nx, nz, v.y, S.r) || tankWall(nx, nz, v, W, S))) { v.vF *= -0.2; v.hit = Math.max(v.hit || 0, 1); } else { v.x = nx; v.z = nz; }
  v.vx = fx * v.vF; v.vz = fz * v.vF;
  if (W && W.ground) {
    const g = tankFeet(v, W, S), tgt = (g[0] + g[1] + g[2] + g[3]) / 4;
    const tp = Math.atan2(((g[2] + g[3]) - (g[0] + g[1])) / 2, S.len) * -1, tr = Math.atan2(((g[0] + g[2]) - (g[1] + g[3])) / 2, S.wid);
    if (tgt < v.y - 0.25) { v.vy = (v.vy || 0) - G * dt; v.y = Math.max(tgt, v.y + v.vy * dt); if (v.y <= tgt) { if (v.vy < -6) v.hit = 1; v.vy = 0; } }
    else { v.vy = 0; v.y += (tgt - v.y) * Math.min(1, dt * 10); }
    v.gP = (v.gP || 0) + (clamp(tp, -0.45, 0.45) - (v.gP || 0)) * Math.min(1, dt * 6); v.gR = (v.gR || 0) + (clamp(tr, -0.45, 0.45) - (v.gR || 0)) * Math.min(1, dt * 6);
  }
  // башня к прицелу (курс камеры), пушка - к наклону
  // 15: башня с инерцией - разгоняется и тормозит перед целью (без рывка на полной скорости)
  if (inp.yaw !== undefined) { const d = normA(inp.yaw - v.a - v.tur), wT = clamp(d * 4, -S.turT, S.turT); v.turW = (v.turW || 0) + clamp(wT - (v.turW || 0), -S.turA * dt, S.turA * dt);
    if (Math.abs(d) < 0.004 && Math.abs(v.turW) < 0.05) v.turW = 0; v.tur = normA(v.tur + v.turW * dt); }
  if (inp.pitch !== undefined) { const p = clamp(inp.pitch, S.gunMin, S.gunMax); v.gun += clamp(p - v.gun, -S.gunT * dt, S.gunT * dt); }
  v.sp = Math.abs(v.vF); v.rpm += ((Math.abs(fwd) * 0.7 + Math.abs(turn) * 0.3 + 0.25) - v.rpm) * Math.min(1, dt * 2);
  // 15: корпус на подвеске - пружина: приседает кормой при разгоне, клюёт носом при торможении, кренится в повороте, качается после
  const acc = dt > 0 ? (v.vF - vF0) / dt : 0, tP = clamp(acc * S.pitchA, -S.susMax, S.susMax), tR = clamp(v.w * v.vF * S.rollA, -S.susMax, S.susMax);
  v.dPv = (v.dPv || 0) + ((tP - (v.dP || 0)) * S.susK - (v.dPv || 0) * S.susC) * dt; v.dP = (v.dP || 0) + v.dPv * dt;
  v.dRv = (v.dRv || 0) + ((tR - (v.dR || 0)) * S.susK - (v.dRv || 0) * S.susC) * dt; v.dR = (v.dR || 0) + v.dRv * dt;
  v.pitch = v.dP + (v.gP || 0); v.roll = v.dR + (v.gR || 0);
  return v;
}

/* ---------- вертолёт: W/S - наклон вперёд/назад, A/D - разворот, Q/E - вбок, пробел - вверх, Shift - вниз ---------- */
export function heliStep(v, inp, dt, W) {
  const S = MIL.heli;
  v.rpm = Math.min(1, v.rpm + dt / S.spin * (inp.on === false ? -1 : 1)); if (v.rpm < 0) v.rpm = 0;
  // мышь (inp.yaw) - курс, тогда A/D - вбок; без мыши A/D - разворот
  const fwd = clamp(inp.mz || 0, -1, 1), mouse = inp.yaw !== undefined, yawIn = mouse ? 0 : clamp(inp.mx || 0, -1, 1), sideIn = mouse ? clamp(inp.mx || 0, -1, 1) : clamp(inp.side || 0, -1, 1), col = (inp.up ? 1 : 0) - (inp.down ? 1 : 0);
  // целевой наклон: вперёд-назад от W/S, крен от Q/E и от разворота на скорости
  const hs = hyp(v.vx, v.vz);
  const tp = -fwd * S.tilt, tr = sideIn * S.bank - v.w * 0.18 * Math.min(1, hs / 20);
  v.pitch += (tp - v.pitch) * Math.min(1, dt * 2.6); v.roll += (tr - v.roll) * Math.min(1, dt * 2.6);
  const wT = mouse ? clamp(normA(inp.yaw - v.a) * 1.8, -S.yawR, S.yawR) : -yawIn * S.yawR;
  v.w += (wT - v.w) * Math.min(1, dt * 3); if (v.ground && v.rpm < 0.85) v.w = 0; v.a = normA(v.a + v.w * dt);
  // тяга несущего винта: вертикаль держит вес, наклон диска тянет вперёд/вбок
  const lift = v.rpm * v.rpm * (G + col * S.lift), fx = -Math.sin(v.a), fz = -Math.cos(v.a), rx = Math.cos(v.a), rz = -Math.sin(v.a);
  const ax = (fx * -Math.sin(v.pitch) + rx * Math.sin(v.roll)) * lift * 1.7, az = (fz * -Math.sin(v.pitch) + rz * Math.sin(v.roll)) * lift * 1.7;
  v.vx += ax * dt; v.vz += az * dt;
  // по вертикали - аркадно: шаг-газ задаёт скорость подъёма, без оборотов винта - падаем
  const sinkT = Math.max(col * S.sink, -(2 + Math.max(0, v.alt === undefined ? 99 : v.alt) * 1.1)); // у земли спуск сам замедляется (мягкая посадка)
  const gEk = v.alt !== undefined && v.alt < S.gEh ? 1 - Math.max(0, v.alt) / S.gEh : 0; // 15: эффект земли
  if (v.rpm > 0.85) v.vy += ((col > 0 ? col * S.lift * (1 + S.gE * gEk) : sinkT * (1 - 0.35 * gEk)) - v.vy) * Math.min(1, dt * (col ? 3.2 : 6)); else v.vy += (v.rpm * v.rpm * G * (1 + S.gE * gEk) - G) * dt; // 12: вверх-вниз вдвое быстрее
  const dr = Math.exp(-S.drag * dt); v.vx *= dr; v.vz *= dr;
  const hsp = hyp(v.vx, v.vz); if (hsp > S.max) { v.vx *= S.max / hsp; v.vz *= S.max / hsp; } v.sp = Math.min(hsp, S.max);
  return airMove(v, dt, W, S);
}

/* ---------- самолёт: летит туда, куда смотрит камера (мышь), W/S - газ, A/D - крен вручную; на земле - разбег и руление ---------- */
export function planeStep(v, inp, dt, W) {
  const S = MIL.plane;
  v.thr = clamp(v.thr + ((inp.mz || 0) > 0.2 ? dt * 0.6 : (inp.mz || 0) < -0.2 ? -dt * 0.8 : 0), 0, 1);
  v.rpm += (v.thr - v.rpm) * Math.min(1, dt * 1.5);
  const sp0 = v.sp || 0, fx0 = -Math.sin(v.a) * Math.cos(v.pitch), fz0 = -Math.cos(v.a) * Math.cos(v.pitch), fy0 = Math.sin(v.pitch);
  // скорость вдоль носа: тяга - сопротивление - тяжесть по наклону; на земле - трение колёс, тормоз на S
  let sp = sp0 + (v.rpm * S.thrA - S.drag * sp0 * sp0 - G * fy0 - (v.ground ? (sp0 > 0.5 ? 0.6 : 0) + ((inp.mz || 0) < -0.2 ? 7 : 0) : 0)) * dt;
  sp = clamp(sp, 0, S.vMax); v.sp = sp;
  const lift = clamp((sp - S.vStall * 0.6) / (S.vRot - S.vStall * 0.6), 0, 1);
  if (v.ground) {
    // руление: A/D или мышь поворачивают носовое колесо; нос поднимается, когда хватает скорости и тянешь мышь вверх
    const yawErr = inp.yaw !== undefined ? normA(inp.yaw - v.a) : 0, steer = clamp((inp.mx ? -inp.mx : 0) + clamp(yawErr * 1.2, -1, 1) * (inp.yaw !== undefined && !inp.mx ? 1 : 0), -1, 1);
    v.w = steer * 0.7 * Math.min(1, sp / 8 + 0.15); v.a = normA(v.a + v.w * dt);
    const pT = sp > S.vRot ? clamp(inp.pitch !== undefined ? inp.pitch : 0, 0, 0.3) : 0; v.pitch += (pT - v.pitch) * Math.min(1, dt * 2);
    v.roll *= Math.exp(-dt * 5);
  } else {
    // мышь: нужный курс и наклон; крен ведёт разворот (координированный), A/D добавляют крен
    const tYaw = inp.yaw !== undefined ? inp.yaw : v.a, tPit = inp.pitch !== undefined ? clamp(inp.pitch, -1.2, 1.2) : v.pitch;
    const yErr = normA(tYaw - v.a), pErr = tPit - v.pitch;
    const rollT = clamp(-yErr * 2.6, -1.3, 1.3) + clamp(-(inp.mx || 0), -1, 1) * 1.1;
    v.roll += clamp(rollT - v.roll, -S.rollR * dt, S.rollR * dt);
    v.pitch += clamp(pErr * 2.0 * Math.cos(v.roll), -S.pitchR * dt, S.pitchR * dt) * (0.35 + 0.65 * lift);
    // 12: аркадный разворот - за курсом мыши до S.yawR рад/с (полный круг ~6 с), крен - для вида и для A/D
    v.w = sp > 1 ? (clamp(yErr * 2.2, -S.yawR, S.yawR) - Math.tan(clamp(v.roll, -1.3, 1.3)) * 0.12 * (inp.mx ? 1 : 0)) * (0.3 + 0.7 * lift) : 0;
    v.a = normA(v.a + v.w * dt);
    if (lift < 1) v.pitch -= (1 - lift) * 0.5 * dt; // сваливание: нос вниз
  }
  const fx = -Math.sin(v.a) * Math.cos(v.pitch), fz = -Math.cos(v.a) * Math.cos(v.pitch), fy = Math.sin(v.pitch);
  v.vx = fx * sp; v.vz = fz * sp;
  v.vy = v.ground ? Math.max(0, fy * sp) : fy * sp - (1 - lift) * 9;
  return airMove(v, dt, W, S);
}

/** движение летающих: дома и вода - авария, земля - посадка или авария (по скорости снижения, крену, наклону) */
function airMove(v, dt, W, S) {
  const nx = v.x + v.vx * dt, nz = v.z + v.vz * dt, ny = v.y + v.vy * dt;
  const sp = hyp3(v.vx, v.vy, v.vz);
  if (W && W.block && W.block(nx, nz, ny + 0.5, S.r * 0.45)) {
    if (sp > 12 || v.kind === 'plane') { v.crash = 'wall'; return v; }
    v.vx *= -0.3; v.vz *= -0.3; v.hit = 1; return v;
  }
  v.x = nx; v.z = nz; v.y = ny;
  const g = W && W.ground ? W.ground(v.x, v.z, v.y + 2) + (S.gear || 0) * (v.kind === 'plane' ? 0 : 0) : 0;
  if (W && W.water && W.water(v.x, v.z) && v.y < g + 0.3) { v.crash = 'water'; return v; }
  if (v.y <= g) {
    const hard = v.vy < -9 || Math.abs(v.roll) > 0.55 || (v.kind === 'plane' && (v.pitch < -0.18 || hyp(v.vx, v.vz) > MIL.plane.vRot * 1.6));
    if (hard && !v.ground && sp > 8) { v.crash = 'ground'; return v; }
    v.y = g; if (v.vy < 0) v.vy = 0; v.ground = true;
    if (v.kind === 'heli') { v.vx *= Math.exp(-4 * dt); v.vz *= Math.exp(-4 * dt); v.roll *= 0.8; v.pitch *= 0.8; }
  } else if (v.y > g + 0.25) v.ground = false;
  v.alt = v.y - g;
  return v;
}
