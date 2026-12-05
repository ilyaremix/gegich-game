// Этап 10.3-10.4: физика танка, вертолёта, самолёта без браузера
import { milState, tankStep, heliStep, planeStep, MIL } from '../../game/src/vehicles/milphys.js';
let ok = 0, bad = 0; const t = (c, m) => { if (c) ok++; else { bad++; console.log('FAIL', m); } };
const flat = { ground: () => 0, block: () => false, water: () => false };
// танк: разгон, разворот на месте, башня к прицелу, упор в стену
{ const v = milState('tank', 0, 0, 0, 0); for (let i = 0; i < 300; i++) tankStep(v, { mz: 1, yaw: 1.2, pitch: 0.2 }, 1 / 30, flat);
  t(v.sp > 14 && v.sp <= MIL.tank.max + 0.01, 'танк разгон ' + v.sp.toFixed(1)); t(v.z < -80, 'танк едет вперёд (-z) ' + v.z.toFixed(0));
  t(Math.abs(v.tur - 1.2) < 0.02, 'башня к прицелу ' + v.tur.toFixed(2)); t(Math.abs(v.gun - 0.2) < 0.02, 'пушка ' + v.gun.toFixed(2));
  const v2 = milState('tank', 0, 0, 0, 0); for (let i = 0; i < 60; i++) tankStep(v2, { mx: 1 }, 1 / 30, flat);
  t(Math.hypot(v2.x, v2.z) < 0.5 && Math.abs(v2.a) > 1, 'разворот на месте ' + v2.a.toFixed(2));
  const v3 = milState('tank', 0, 0, 0, 0); const wall = { ...flat, block: (x, z) => z < -10 }; for (let i = 0; i < 200; i++) tankStep(v3, { mz: 1 }, 1 / 30, wall);
  t(v3.z > -10, 'танк упёрся ' + v3.z.toFixed(1)); }
// вертолёт: взлёт, висение, полёт вперёд, посадка
{ const v = milState('heli', 0, 0, 0, 0); for (let i = 0; i < 150; i++) heliStep(v, { up: 1 }, 1 / 30, flat);
  t(v.y > 8, 'вертолёт взлетел ' + v.y.toFixed(1)); const y0 = v.y; for (let i = 0; i < 150; i++) heliStep(v, {}, 1 / 30, flat);
  t(Math.abs(v.y - y0) < 4, 'висит ' + (v.y - y0).toFixed(1)); for (let i = 0; i < 300; i++) heliStep(v, { mz: 1 }, 1 / 30, flat);
  t(Math.hypot(v.vx, v.vz) > 30 && v.z < -150, 'летит вперёд ' + Math.hypot(v.vx, v.vz).toFixed(0)); t(!v.crash, 'не разбился');
  for (let i = 0; i < 600 && !v.ground; i++) heliStep(v, { down: 1, mz: v.vz < -1 ? -0.6 : 0 }, 1 / 30, flat);
  t(v.ground && !v.crash, 'сел ' + v.crash); }
// вертолёт в дом на скорости - авария
{ const v = milState('heli', 0, 20, 0, 0); v.rpm = 1; v.ground = false; v.vz = -40; const W = { ...flat, block: (x, z) => z < -50 };
  for (let i = 0; i < 120 && !v.crash; i++) heliStep(v, { mz: 1 }, 1 / 30, W); t(v.crash === 'wall', 'вертолёт в дом ' + v.crash); }
// самолёт: разбег, отрыв, набор, разворот мышью, сваливание без газа
{ const v = milState('plane', 0, 0, 0, 0); let tOff = 0;
  for (let i = 0; i < 900 && v.ground; i++) { planeStep(v, { mz: 1, yaw: 0, pitch: 0.25 }, 1 / 30, flat); tOff = i / 30; }
  t(!v.ground && !v.crash, 'оторвался за ' + tOff.toFixed(1) + ' с, разбег ' + (-v.z).toFixed(0) + ' м');
  t(-v.z < 900, 'разбег короче 900 м');
  for (let i = 0; i < 300; i++) planeStep(v, { mz: 1, yaw: 0, pitch: 0.2 }, 1 / 30, flat);
  t(v.y > 40 && !v.crash, 'набрал высоту ' + v.y.toFixed(0) + ' скорость ' + v.sp.toFixed(0));
  for (let i = 0; i < 240; i++) planeStep(v, { mz: 1, yaw: Math.PI / 2, pitch: 0.05 }, 1 / 30, flat);
  t(Math.abs(v.a - Math.PI / 2) < 0.25, 'повернул мышью ' + v.a.toFixed(2) + ' крен ' + v.roll.toFixed(2));
  t(v.y > 20, 'в развороте не упал ' + v.y.toFixed(0)); }
// самолёт в землю носом - авария
{ const v = milState('plane', 0, 60, 0, 0); v.ground = false; v.sp = 90; v.thr = v.rpm = 1; v.pitch = -0.6;
  for (let i = 0; i < 300 && !v.crash; i++) planeStep(v, { mz: 1, yaw: 0, pitch: -0.8 }, 1 / 30, flat); t(v.crash === 'ground', 'в землю ' + v.crash); }
// вертолёт за мышью: поворачивает к курсу камеры
{ const v = milState('heli', 0, 30, 0, 0); v.rpm = 1; v.ground = false; for (let i = 0; i < 120; i++) heliStep(v, { yaw: 1.5 }, 1 / 30, flat);
  t(Math.abs(v.a - 1.5) < 0.1, 'вертолёт к курсу мыши ' + v.a.toFixed(2));
  for (let i = 0; i < 90; i++) heliStep(v, { yaw: 1.5, mx: 1 }, 1 / 30, flat); const rx = Math.cos(1.5), rz = -Math.sin(1.5);
  t(v.vx * rx + v.vz * rz > 5, 'вбок вправо ' + (v.vx * rx + v.vz * rz).toFixed(1)); }
// 12: танк на платформе - на низкую (0,8 м) заезжает и стоит на ней, в высокую (2 м) упирается, а не проваливается
{ const plat = (h) => ({ ground: (x, z, y) => (z < -20 && z > -60 && y >= h - 0.8 ? h : 0), block: () => false, water: () => false });
  const v = milState("tank", 0, 0, 0, 0); for (let i = 0; i < 150; i++) tankStep(v, { mz: 1 }, 1 / 30, plat(0.8));
  t(v.z < -25 && Math.abs(v.y - 0.8) < 0.15, 'заехал на платформу 0,8 м: y ' + v.y.toFixed(2) + ' z ' + v.z.toFixed(0));
  const v2 = milState('tank', 0, 0, 0, 0); for (let i = 0; i < 240; i++) tankStep(v2, { mz: 1 }, 1 / 30, plat(2));
  t(v2.z > -20 && v2.y < 0.1, 'упёрся в платформу 2 м: z ' + v2.z.toFixed(1) + ' y ' + v2.y.toFixed(2));
  const v3 = milState('tank', 0, 0.8, -30, Math.PI); for (let i = 0; i < 240; i++) tankStep(v3, { mz: 1 }, 1 / 30, plat(0.8));
  t(v3.z > -15 && v3.y < 0.1, 'съехал с платформы: y ' + v3.y.toFixed(2)); }
// 12: вертолёт вверх-вниз быстрее (>= 15 м/с), самолёт разворачивается на 90° быстрее чем за 2,5 с
{ const v = milState('heli', 0, 0, 0, 0); v.rpm = 1; for (let i = 0; i < 60; i++) heliStep(v, { up: 1 }, 1 / 30, flat);
  t(v.vy > 15, 'вертолёт вверх ' + v.vy.toFixed(1) + ' м/с'); for (let i = 0; i < 60; i++) heliStep(v, { down: 1 }, 1 / 30, flat);
  t(v.vy < -12 || v.ground, 'вертолёт вниз ' + v.vy.toFixed(1) + ' м/с');
  const p = milState('plane', 0, 120, 0, 0); p.ground = false; p.sp = 90; p.thr = p.rpm = 1; let n = 0;
  for (; n < 300 && Math.abs(p.a - Math.PI / 2) > 0.1; n++) planeStep(p, { mz: 1, yaw: Math.PI / 2, pitch: 0 }, 1 / 30, flat);
  t(n / 30 < 2.5 && !p.crash, 'самолёт 90° за ' + (n / 30).toFixed(1) + ' с'); }
// 15: подвеска - при разгоне корма приседает (нос вверх), при торможении клюёт и качается обратно; на подъёме медленнее; башня с инерцией
{ const v = milState('tank', 0, 0, 0, 0); let pmax = 0, pmin = 0; for (let i = 0; i < 20; i++) { tankStep(v, { mz: 1 }, 1 / 30, flat); pmax = Math.max(pmax, v.dP); }
  t(pmax > 0.02, 'разгон - нос вверх ' + pmax.toFixed(3)); for (let i = 0; i < 150; i++) tankStep(v, { mz: 1 }, 1 / 30, flat);
  t(Math.abs(v.dP) < 0.01, 'на ходу корпус ровно ' + v.dP.toFixed(3)); let back = 0;
  for (let i = 0; i < 60; i++) { tankStep(v, { mz: 0 }, 1 / 30, flat); pmin = Math.min(pmin, v.dP); if (pmin < -0.02 && v.dP > 0.003) back = 1; }
  t(pmin < -0.04, 'тормоз - клевок ' + pmin.toFixed(3)); t(back === 1, 'качнулся обратно');
  const hill = { ground: (x, z) => Math.max(0, -z - 10) * 0.25, block: () => false, water: () => false }, h = milState('tank', 0, 0, -40, 0);
  for (let i = 0; i < 120; i++) tankStep(h, { mz: 1 }, 1 / 30, hill); const fl = milState('tank', 0, 0, 0, 0); for (let i = 0; i < 120; i++) tankStep(fl, { mz: 1 }, 1 / 30, flat);
  t(h.sp < fl.sp * 0.8 && h.sp > 3, 'на подъёме 14° медленнее: ' + h.sp.toFixed(1) + ' против ' + fl.sp.toFixed(1));
  const q = milState('tank', 0, 0, 0, 0); tankStep(q, { yaw: 1.5 }, 1 / 30, flat); const w1 = Math.abs(q.turW); for (let i = 0; i < 90; i++) tankStep(q, { yaw: 1.5 }, 1 / 30, flat);
  t(w1 < 0.2 && Math.abs(q.tur - 1.5) < 0.02, 'башня разгоняется плавно (' + w1.toFixed(2) + ') и встаёт на цель ' + q.tur.toFixed(3)); }
// 15: эффект земли - у земли вертолёт отрывается быстрее, чем набирает на высоте
{ const a = milState('heli', 0, 0, 0, 0); a.rpm = 1; a.alt = 0; for (let i = 0; i < 6; i++) heliStep(a, { up: 1 }, 1 / 30, flat);
  const b = milState('heli', 0, 60, 0, 0); b.rpm = 1; b.ground = false; b.alt = 60; for (let i = 0; i < 6; i++) heliStep(b, { up: 1 }, 1 / 30, flat);
  t(a.vy > b.vy * 1.1, 'эффект земли: у земли ' + a.vy.toFixed(1) + ' м/с, на высоте ' + b.vy.toFixed(1)); }
console.log(`мил: ${ok} ок, ${bad} ошибок`); process.exit(bad ? 1 : 0);
