// Кино-камера без браузера (этап 4.2): стрела не заходит в дома, тряска затухает, замедление входит и выходит,
// режиссёр ставит ракурс на прыжке (в соло - с замедлением, в онлайне - без), облёт в конце гонки.
// node tools/test/cam.mjs
import { ChaseRig, FootRig, Shaker, SlowMo, Cine, probe, damp1 } from '../../game/src/render/camera.js';

// город-решётка: улицы шириной 14 м через каждые 54 м, между ними дома 40x40 высотой 20 м
const CELL = 54, HALF = 7, H = 20;
const cellIn = (x) => { const u = ((x % CELL) + CELL) % CELL; return u > HALF && u < CELL - HALF; };
const W = {
  blocked: (x, y, z) => cellIn(x) && cellIn(z) && y < H && y > -0.5,
  ground: () => 0, water: (x, z) => z < -200 && z > -230,
  los: (x0, y0, z0, x1, y1, z1) => probe(W, x0, y0, z0, x1, y1, z1, 1) >= 1,
};
let fails = 0; const res = {};
const ok = (name, cond, info) => { res[name] = (cond ? 'ok' : 'FAIL') + (info !== undefined ? ' ' + JSON.stringify(info) : ''); if (!cond) fails++; };
const car0 = (o) => Object.assign({ x: 0, y: 0, z: 0, a: 0, vx: 0, vz: 0, vF: 0, beta: 0, w: 0, air: false, nOn: false, boost: 0, fly: 0, halu: 0 }, o);
const O = (o) => Object.assign({ mode: 0, zoom: 1, yaw: 0, pitch: 0, bigL: 0, bigH: 0, t: 0 }, o);
const sightOk = (p, c) => W.los(p.x, p.y, p.z, c.x, c.y + 1.3, c.z);

// 1. прямо по улице: стрела целая, камера сзади и не в доме
{
  const rig = new ChaseRig(W), c = car0({ vz: -20, vF: 20 }); let bad = 0, len = 1;
  for (let i = 0; i < 240; i++) { c.z += c.vz / 60; const o = rig.update(c, O(), 1 / 60); if (W.blocked(o.pos.x, o.pos.y, o.pos.z)) bad++; len = rig.len.x; }
  const o = rig.out; ok('street', bad === 0 && len > 0.99 && o.pos.z > c.z + 8, { bad, len: +len.toFixed(2), behind: +(o.pos.z - c.z).toFixed(1) });
}
// 2. машина у стены, камеру повернули пальцем в дом: стрела обходит (вверх/вбок/короче), в дом не заходит
{
  const rig = new ChaseRig(W), c = car0({ x: -5, z: 27 }); let bad = 0, blind = 0;
  for (let i = 0; i < 120; i++) { const o = rig.update(c, O({ yaw: -1.45 }), 1 / 60); if (W.blocked(o.pos.x, o.pos.y, o.pos.z)) bad++; if (!sightOk(o.pos, c)) blind++; }
  const o = rig.out; ok('wall_yaw', bad === 0 && blind === 0, { bad, blind, pos: [+o.pos.x.toFixed(1), +o.pos.y.toFixed(1), +o.pos.z.toFixed(1)], len: +rig.len.x.toFixed(2), arm: [+rig.dy.x.toFixed(2), +rig.dp.x.toFixed(2)] });
}
// 3. поворот на 90° на перекрёстке на скорости: запаздывающая камера не срезает угол дома, машина всегда в кадре
{
  const rig = new ChaseRig(W), c = car0({ z: 30, vz: -18, vF: 18 }); let bad = 0, blind = 0, minLen = 1;
  for (let i = 0; i < 300; i++) {
    const dt = 1 / 60;
    if (c.z <= 0 && c.a < Math.PI / 2) { c.a = Math.min(Math.PI / 2, c.a + dt * 2.6); c.w = 2.6; } else c.w = 0;
    const v = 18; c.vx = -Math.sin(c.a) * v; c.vz = -Math.cos(c.a) * v; c.x += c.vx * dt; c.z += c.vz * dt;
    const o = rig.update(c, O(), dt); if (W.blocked(o.pos.x, o.pos.y, o.pos.z)) bad++; if (!sightOk(o.pos, c)) blind++; minLen = Math.min(minLen, rig.len.x);
  }
  ok('corner', bad === 0 && blind === 0, { bad, blind, minLen: +minLen.toFixed(2), x: +c.x.toFixed(1), z: +c.z.toFixed(1) });
}
// 4. задом в тупик (дом прямо за машиной): камера не в доме, машину видно
{
  const rig = new ChaseRig(W), c = car0({ x: 59, z: 27, a: Math.PI / 2 }); // носом на запад, за спиной (на востоке, x > 61) - дом
  let bad = 0, blind = 0;
  for (let i = 0; i < 120; i++) { const o = rig.update(c, O(), 1 / 60); if (W.blocked(o.pos.x, o.pos.y, o.pos.z)) bad++; if (!sightOk(o.pos, c)) blind++; }
  const o = rig.out; ok('deadend', bad === 0 && blind === 0, { bad, blind, len: +rig.len.x.toFixed(2), pos: [+o.pos.x.toFixed(1), +o.pos.y.toFixed(1), +o.pos.z.toFixed(1)] });
}
// 5. независимость от частоты кадров: 30 и 120 кадров в секунду - камера в одном и том же месте
{
  const run = (fps) => { const rig = new ChaseRig(W), c = car0({ vz: -25, vF: 25 }); for (let i = 0; i < fps * 3; i++) { const dt = 1 / fps; c.a = Math.sin(i / fps * 1.5) * 0.4; c.w = Math.cos(i / fps * 1.5) * 0.6; c.vx = -Math.sin(c.a) * 25; c.vz = -Math.cos(c.a) * 25; c.x += c.vx * dt; c.z += c.vz * dt; rig.update(c, O(), dt); } return rig.out.pos.clone(); };
  const a = run(30), b = run(120), d = a.distanceTo(b);
  ok('fps_independent', d < 0.35, { d: +d.toFixed(3) });
}
// 6. пешком: стена за спиной - камера ближе, но не в стене
{
  const rig = new FootRig(W), p = { x: 6, y: 0, z: 27 }; let bad = 0;
  for (let i = 0; i < 60; i++) { const o = rig.update(p, Math.PI / 2, 0, false, 1 / 60); if (W.blocked(o.pos.x, o.pos.y, o.pos.z)) bad++; }
  ok('foot_wall', bad === 0 && rig.len.x < 0.9, { bad, len: +rig.len.x.toFixed(2) });
  const r2 = new FootRig(W); for (let i = 0; i < 60; i++) r2.update({ x: 0, y: 0, z: 0 }, 0, 0, true, 1 / 60);
  ok('foot_aim_zoom', Math.abs(r2.out.fov - 62) < 0.5, { fov: +r2.out.fov.toFixed(1) });
}
// 7. тряска: толчок и шум затухают до нуля, предел соблюдается
{
  const s = new Shaker(); s.kick(1, 0, 0, 0.4, { f: 5, d: 7, dur: 1 }); s.rumble(0.5, 0.8); s.rumble(0.5, 0.8); s.rumble(0.5, 0.8);
  let mx = 0, rmx = 0; for (let i = 0; i < 30; i++) { s.update(1 / 60); mx = Math.max(mx, s.level()); rmx = Math.max(rmx, Math.abs(s.rot.z)); }
  for (let i = 0; i < 90; i++) s.update(1 / 60);
  ok('shake', mx > 0.1 && mx <= 0.651 && rmx <= 0.1 && s.level() < 1e-6 && s.ev.length === 0, { max: +mx.toFixed(3), rot: +rmx.toFixed(3), left: s.level() });
  const d = new Shaker(); d.kick(0, -1, 0, 0.5, { delay: 0.5 }); d.update(0.3); const before = d.level(); d.update(0.25); ok('shake_delay', before === 0 && d.level() > 0.01, { before, after: +d.level().toFixed(3) });
  const z = new Shaker(); z.k = 0; z.rumble(0.5, 1); z.update(0.1); ok('shake_off', z.level() === 0);
}
// 8. замедление: вход быстрый, выход плавный
{
  const m = new SlowMo(); m.want = 0.33; let t = 0; while (m.k > 0.36 && t < 2) { m.update(1 / 60); t += 1 / 60; }
  m.want = 1; let t2 = 0; while (m.k < 0.97 && t2 < 3) { m.update(1 / 60); t2 += 1 / 60; }
  ok('slowmo', t < 0.45 && t2 > 0.6 && t2 < 1.6, { in: +t.toFixed(2), out: +t2.toFixed(2) });
}
// 9. режиссёр: прыжок через канал на скорости в соло - ракурс и замедление на середине полёта; в онлайне - ракурс без замедления
const jump = (solo, on) => {
  const C = new Cine(W); C.solo = solo; C.on = on;
  const base = { pos: { x: 0, y: 4, z: 10 }, look: { x: 0, y: 1, z: -5 }, fov: 64 };
  base.pos = new (C.pos.constructor)(0, 4, 10); base.look = new (C.pos.constructor)(0, 1, -5);
  const c = car0({ z: -170, vz: -26, vF: 26 }); C.update(1 / 60, c, base); // на земле
  c.air = true; c.airT = 0; c.vy = 11; c.y = 0.6; // отрыв
  let shot = null, minK = 1, kAt = [], w0 = -1, maxBars = false;
  for (let i = 0; i < 400; i++) {
    const k = C.slow.update(1 / 60), dt = k / 60;
    if (c.air) { c.vy -= 25 * dt; c.y += c.vy * dt; c.airT += dt; if (c.y <= 0) { c.y = 0; c.air = false; c.vy = 0; } }
    c.z += c.vz * dt; const w = C.update(1 / 60, c, base); if (C.shot && !shot) shot = { kind: C.shot.kind, v: C.shot.var, epic: C.shot.epic, T: +C.shot.T.toFixed(2), water: C.shot.water };
    if (w0 < 0 && w > 0) w0 = i; minK = Math.min(minK, k); maxBars = maxBars || C.bars; if (i % 40 === 0) kAt.push(+k.toFixed(2));
    if (C.shot && W.blocked(C.pos.x, C.pos.y, C.pos.z)) return { bad: true };
  }
  return { shot, minK: +minK.toFixed(2), end: C.shot === null && C.w === 0 && C.slow.k > 0.99, bars: maxBars, kAt };
};
{
  const a = jump(true, true); ok('jump_solo', a.shot && a.shot.kind === 'jump' && a.shot.epic && a.minK < 0.4 && a.end && a.bars, a);
  const b = jump(false, true); ok('jump_online', b.shot && b.shot.kind === 'jump' && !b.shot.epic && b.minK === 1 && b.end, b);
  const c = jump(true, false); ok('jump_off', !c.shot && c.minK === 1, c);
}
// 10. облёт в конце гонки у стены: камера не в доме, машину видно, вращается
{
  const C = new Cine(W), c = car0({ x: -4, z: 20 }), V = C.pos.constructor, base = { pos: new V(-4, 4, 30), look: new V(-4, 1, 10), fov: 64 };
  C.finale(c, 0, 9); let bad = 0, blind = 0, a0 = C.shot.ang;
  for (let i = 0; i < 600; i++) { C.slow.update(1 / 60); C.update(1 / 60, c, base); if (W.blocked(C.pos.x, C.pos.y, C.pos.z)) bad++; if (C.w > 0.99 && !sightOk(C.pos, c)) blind++; }
  ok('finale', bad === 0 && blind === 0 && C.shot && C.shot.ang - a0 > 2.5 && C.w === 1, { bad, blind, turn: +(C.shot.ang - a0).toFixed(2) });
}
// 11. ракурс на снесённую патрульную и ядерку: в соло с замедлением, точка камеры свободна
{
  const C = new Cine(W), me = car0({ z: -20, vz: -20 }), cop = car0({ z: -32 }), V = C.pos.constructor, base = { pos: new V(0, 4, -10), look: new V(0, 1, -25), fov: 64 };
  const s = C.takedown(cop, me); let minK = 1; for (let i = 0; i < 120; i++) { minK = Math.min(minK, C.slow.update(1 / 60)); C.update(1 / 60, me, base); }
  ok('takedown', !!s && !W.blocked(s.pos.x, s.pos.y, s.pos.z) && minK < 0.35 && C.shot === null, { minK: +minK.toFixed(2) });
  const N = new Cine(W); const n = N.nuke(0, -80, me); let nk = 1; for (let i = 0; i < 240; i++) { nk = Math.min(nk, N.slow.update(1 / 60)); N.update(1 / 60, me, base); }
  ok('nuke', !!n && minK < 0.35 && nk < 0.35 && N.shot === null, { nk: +nk.toFixed(2) });
  const F = new Cine(W); F.solo = false; ok('nuke_online_far', F.nuke(0, -150, me) === null);
}
console.log(JSON.stringify(res, null, 1));
if (fails) { console.log('FAILS:', fails); process.exit(1); }
