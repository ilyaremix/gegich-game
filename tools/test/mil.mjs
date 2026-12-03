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
console.log(`мил: ${ok} ок, ${bad} ошибок`); process.exit(bad ? 1 : 0);
