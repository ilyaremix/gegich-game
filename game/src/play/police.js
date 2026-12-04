// Вождение полиции (этап 5.2): тактика экипажа -> руль, газ, тормоз, ручник, нитро.
// Погоня (с упреждением), ПИТ (удар в заднее крыло - Жигу разворачивает), таран ОМОНа, перехват по прогнозу
// пути игрока, перекрытие перекрёстка, прочёсывание зоны поиска, патруль по улицам. Маршрут - по полю
// расстояний RoadNet (одна Дейкстра на всех). Без зависимостей от игры: мир - через C.clear(x0, z0, x1, z1).

import { hyp } from '../core/fmath.js'; // 14: быстрый корень вместо Math.hypot
function ang(d) { while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; }
function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }

export function unitState() { return { v: -1, prev: -1, nx: -1, nxFor: -1, stuck: 0, stuckN: 0, stuckT: -99, rev: 0, hold: 0 }; }

/* следующая точка по полю F (или патрульная): держим текущую вершину, проехали её - к следующей.
   Возвращает [x, z, поворот в вершине (рад), метры до неё] - перед крутым поворотом машина тормозит. */
function follow(car, u, net, F) {
  if (u.v < 0 || (net.x[u.v] - car.x) ** 2 + (net.z[u.v] - car.z) ** 2 > 45 * 45) { u.v = net.nearest(car.x, car.z, net.okMain, 300); u.prev = -1; u.nxFor = -1; }
  if (u.v < 0) return null;
  let n = -1;
  for (let k = 0; k < 4; k++) {
    n = nextV(net, u, car, F);
    const vx = net.x[u.v], vz = net.z[u.v], dx = vx - car.x, dz = vz - car.z, d = hyp(dx, dz);
    const fwd = -Math.sin(car.a) * dx - Math.cos(car.a) * dz;
    // проехали: вплотную, позади рядом, или уже дальше вершины по ходу (от прошлой вершины к этой)
    const past = u.prev >= 0 && d < 40 && (car.x - vx) * (vx - net.x[u.prev]) + (car.z - vz) * (vz - net.z[u.prev]) > 0;
    if (n >= 0 && (d < 9 || (d < 20 && fwd < 0) || past)) { u.prev = u.v; u.v = n; u.nxFor = -1; } else break;
  }
  let tx = net.x[u.v], tz = net.z[u.v], turn = 0;
  const d = hyp(tx - car.x, tz - car.z), n2 = nextV(net, u, car, F);
  if (n2 >= 0) {
    if (u.prev >= 0) { const ax = tx - net.x[u.prev], az = tz - net.z[u.prev], bx = net.x[n2] - tx, bz = net.z[n2] - tz; turn = Math.abs(ang(Math.atan2(bx, bz) - Math.atan2(ax, az))); }
    // сглаживание поворота: близко к вершине - тянемся к следующей
    if (d < 16) { const f = 1 - d / 16; tx += (net.x[n2] - tx) * f * 0.5; tz += (net.z[n2] - tz) * f * 0.5; }
  }
  return [tx, tz, turn, d];
}
/* следующая вершина: по полю - под гору (нет пути вперёд - разворот), без поля - патрульная (запоминается) */
function nextV(net, u, car, F) {
  if (F) { let n = net.next(F, u.v, u.prev); if (n < 0) n = net.next(F, u.v, -1); return n; }
  if (u.nxFor !== u.v) { u.nx = wander(net, u, car); u.nxFor = u.v; }
  return u.nx;
}
/* патруль: на развилке - чаще прямо, назад - только из тупика */
function wander(net, u, car) {
  const v = u.v, hx = -Math.sin(car.a), hz = -Math.cos(car.a); let best = -1, bs = -9;
  for (let e = net.off[v]; e < net.off[v + 1]; e++) {
    const n = net.adj[e]; if (n === u.prev && net.deg[v] > 1) continue; if (net.bad[n]) continue;
    const dx = net.x[n] - net.x[v], dz = net.z[n] - net.z[v], l = hyp(dx, dz) || 1, s = (dx * hx + dz * hz) / l + Math.random() * 0.9;
    if (s > bs) { bs = s; best = n; }
  }
  return best;
}

/* C: { net, fChase, fIcpt, iD (метры до точки перехвата), fZone, P: игрок {x, z, vx, vz, a}, zone: {x, z, r}, t, dt, clear, vK (скорость в поворотах, 1) } */
export function policeDrive(car, u, tac, C) {
  const P = C.P, spd = hyp(car.vx, car.vz), dx = P.x - car.x, dz = P.z - car.z, d = hyp(dx, dz);
  let T = null, limit = 1e9, hold = false, nitro = false, ram = false;
  const direct = d < 55 && C.clear(car.x, car.z, P.x, P.z);
  if (tac === 'patrol') { T = follow(car, u, C.net, null); limit = 12; }
  else if (tac === 'search') {
    const dz0 = hyp(C.zone.x - car.x, C.zone.z - car.z);
    if (dz0 > C.zone.r * 0.6 && C.fZone) T = follow(car, u, C.net, C.fZone); else { T = follow(car, u, C.net, null); }
    limit = 17;
  } else if (tac === 'block' || tac === 'intercept') {
    const fi = C.fIcpt, fv = u.v >= 0 && fi ? fi[u.v] : Infinity;
    if (fv < 25) u.metT = C.t; // доехал до точки перехвата
    const late = fv > (C.iD || 120) * 1.4 + 40, chase = !fi || late || C.t - (u.metT || -99) < 3; // не успевает раньше Жиги или уже на месте - навстречу ей
    const rr = u.hold > 0 ? 30 : 14, atV = tac === 'block' && fv < 14 && (C.net.x[u.v] - car.x) ** 2 + (C.net.z[u.v] - car.z) ** 2 < rr * rr; // встал - держит, пока не снесли дальше 30 м
    if (direct && d < (tac === 'block' ? 22 : 38)) { T = lead(P, d); ram = true; }
    else if (atV) { hold = true; }
    else T = follow(car, u, C.net, chase ? C.fChase : fi);
  } else { // chase, pit, ram
    if (direct) {
      T = lead(P, d); ram = true;
      if (hyp(P.vx, P.vz) < 5 && d < 18) limit = Math.max(2.5, (d - 4) * 0.8); // Жига стоит - подъехать вплотную и встать рядом, а не нарезать круги
      if (tac === 'pit' && d < 16) {
        // ПИТ: целимся в заднее крыло со своей стороны, вплотную - внутрь
        const fx = -Math.sin(P.a), fz = -Math.cos(P.a), rx = Math.cos(P.a), rz = -Math.sin(P.a), side = Math.sign((car.x - P.x) * rx + (car.z - P.z) * rz) || 1;
        const k = d < 6 ? 0.2 : 1.0;
        T = [P.x - fx * 1.4 + rx * side * k + P.vx * 0.25, P.z - fz * 1.4 + rz * side * k + P.vz * 0.25];
      }
    } else T = follow(car, u, C.net, C.fChase);
    nitro = !direct && d > 60;
  }
  const inp = { gas: 1, brake: 0, steer: 0, hb: false, nitro: false };
  if (hold) {
    // перекрыть дорогу: стоп на перекрёстке впереди игрока, руль поперёк (на тормозе - доворачивает, пока катится)
    const want = Math.atan2(-dx, -dz) + Math.PI / 2, diff = ang(want - car.a);
    inp.gas = 0; inp.brake = 1; inp.steer = clamp(-diff * 2, -1, 1);
    u.hold += C.dt; return inp;
  }
  u.hold = 0;
  if (!T) { inp.gas = 0; inp.brake = 1; return inp; }
  const want = Math.atan2(-(T[0] - car.x), -(T[1] - car.z)), diff = ang(want - car.a);
  inp.steer = clamp(-diff * 2.4, -1, 1);
  if (Math.abs(diff) > 0.9 && spd > 15) { inp.gas = 0; inp.brake = 1; }
  // впереди крутой поворот по маршруту: сбросить до ~13-20 м/с заранее (иначе - в стену на углу)
  if (T.length > 2 && T[2] > 0.7) { const vT = (T[2] > 1.3 ? 12 : (T[2] > 1 ? 15 : 20)) * (C.vK || 1); if (spd > vT && T[3] < 8 + (spd - vT) * 1.6) { inp.gas = 0; if (spd > vT + 3) inp.brake = 1; } }
  if (Math.abs(diff) > 1.2 && spd > 9) inp.hb = true;
  if (spd > limit) { inp.gas = 0; if (spd > limit + 3) inp.brake = 1; }
  inp.nitro = nitro && Math.abs(diff) < 0.25 && spd > 12;
  // застрял: задний ход, потом - просьба переставить
  if (spd < 2.2 && inp.gas > 0) u.stuck += C.dt; else u.stuck = Math.max(0, u.stuck - C.dt * 2);
  if (u.stuck > 1.1) { u.rev = 1.2; u.stuck = 0; u.stuckN = (C.t - u.stuckT < 14 ? u.stuckN : 0) + 1; u.stuckT = C.t; }
  if (u.rev > 0) { u.rev -= C.dt; inp.gas = 0; inp.brake = 1; inp.steer = -inp.steer || 1; inp.hb = false; }
  inp.ram = ram;
  return inp;
}
function lead(P, d) { const k = Math.min(0.9, d / 30); return [P.x + P.vx * k, P.z + P.vz * k]; }
