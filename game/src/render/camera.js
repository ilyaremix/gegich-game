// Кино-камера (этап 4.2). Модуль без зависимостей от игры - мир передаётся интерфейсом W, поэтому всё
// проверяется в node (tools/test/cam.mjs):
//   W.blocked(x, y, z) - точка внутри дома (или за краем карты),
//   W.ground(x, z, y)  - высота земли (тротуар, мост, трамплин) под точкой,
//   W.water(x, z)      - вода под точкой,
//   W.los(x0, y0, z0, x1, y1, z1) - между точками нет домов.
// Состав:
//   damp1 / dampAng / Spring3 - пружины без перелёта (как SmoothDamp): не зависят от частоты кадров;
//   ChaseRig - камера за машиной: пружинная стрела, обход стен (стрела укорачивается сразу, вытягивается плавно,
//              при упоре в стену уходит вверх или вбок), FOV от скорости, лёгкий крен в повороте;
//   FootRig  - камера из-за плеча пешком (прицел ближе), та же стрела;
//   Shaker   - тряска по кривым: толчки (удар, приземление, отдача, ударная волна) и шум с огибающей (взрыв, ядерка);
//   SlowMo   - замедление времени с плавным входом и выходом;
//   Cine     - режиссёр: ракурсы на прыжках, тараном снесённой патрульной, взрыве ядерки, своей разбитой машине,
//              облёт в конце гонки; замедление в эпичные моменты (только в соло - в онлайне время общее).
import * as THREE from 'three';
import { hyp, hyp3 } from '../core/fmath.js'; // 14: быстрый корень вместо Math.hypot

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const TAU = Math.PI * 2;

/** Пружина без перелёта (критическое затухание): догоняет цель примерно за smooth секунд */
export function damp1(s, target, smooth, dt) {
  const w = 2 / Math.max(1e-4, smooth), x = w * dt, e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
  const ch = s.x - target, tmp = (s.v + w * ch) * dt;
  s.v = (s.v - w * tmp) * e; s.x = target + (ch + tmp) * e;
  return s.x;
}
/** То же для угла (через короткую сторону круга) */
export function dampAng(s, target, smooth, dt) {
  let d = target - s.x; d -= Math.round(d / TAU) * TAU;
  return damp1(s, s.x + d, smooth, dt);
}
export class Spring3 {
  constructor() { this.p = new THREE.Vector3(); this.v = new THREE.Vector3(); this.ok = false; this._a = { x: 0, v: 0 }; }
  reset(p) { this.p.copy(p); this.v.set(0, 0, 0); this.ok = true; return this.p; }
  /** sh - время по горизонтали, sv - по вертикали (по высоте камера мягче: не дёргается на бордюрах) */
  update(t, sh, sv, dt) {
    if (!this.ok || this.p.distanceToSquared(t) > 3600) return this.reset(t); // телепорт (возрождение) - сразу на место
    const a = this._a;
    a.x = this.p.x; a.v = this.v.x; damp1(a, t.x, sh, dt); this.p.x = a.x; this.v.x = a.v;
    a.x = this.p.y; a.v = this.v.y; damp1(a, t.y, sv, dt); this.p.y = a.x; this.v.y = a.v;
    a.x = this.p.z; a.v = this.v.z; damp1(a, t.z, sh, dt); this.p.z = a.x; this.v.z = a.v;
    return this.p;
  }
}

/** Сглаженный шаг */
export function smooth01(x) { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }

/** Свободная доля отрезка от (x0..) до (x1..): 1 - дома нет, 0.4 - дом с 40% длины. Шаг ~0,5 м. */
export function probe(W, x0, y0, z0, x1, y1, z1, step) {
  const d = hyp3(x1 - x0, y1 - y0, z1 - z0), n = Math.max(2, Math.ceil(d / (step || 0.5)));
  for (let i = 1; i <= n; i++) {
    const f = i / n;
    if (W.blocked(x0 + (x1 - x0) * f, y0 + (y1 - y0) * f, z0 + (z1 - z0) * f)) return (i - 1) / n;
  }
  return 1;
}

/** Если между опорой (px, py, pz) и точкой P дом - подтянуть P к опоре (с запасом margin метров). Возвращает долю. */
export function pullIn(W, px, py, pz, P, margin) {
  const f = probe(W, px, py, pz, P.x, P.y, P.z, 0.4);
  if (f >= 1) return 1;
  const L = hyp3(P.x - px, P.y - py, P.z - pz), k = Math.max(0.04, f - (margin || 0.4) / Math.max(0.5, L));
  P.set(px + (P.x - px) * k, py + (P.y - py) * k, pz + (P.z - pz) * k);
  return k;
}

/** Гладкий шум -1..1 из трёх синусов с несоизмеримыми частотами (без скачков даже при 20 FPS) */
function sn(t, k) { return Math.sin(t + k * 1.7) * 0.5 + Math.sin(t * 2.31 + k * 4.1) * 0.32 + Math.sin(t * 5.17 + k * 2.9) * 0.18; }

/* ================= камера за машиной ================= */
// кандидаты стрелы при упоре в стену: [поворот вбок, подъём], рад. Первая - обычная, последняя - почти сверху (тупик).
// Штраф за отклонение растёт быстро: при небольшом упоре стрела просто короче, при сильном - уходит вверх или вбок.
const ARM = [[0, 0], [0, 0.38], [0, 0.75], [0.42, 0.22], [-0.42, 0.22], [0.8, 0.5], [-0.8, 0.5], [0, 1.15]];
const armPen = (a) => Math.abs(a[0]) * 0.12 + a[1] * a[1] * 0.25;

export class ChaseRig {
  constructor(W) {
    this.W = W; this.pos = new Spring3(); this.lk = new Spring3(); this.ok = false;
    this.yaw = { x: 0, v: 0 }; this.len = { x: 1, v: 0 }; this.dy = { x: 0, v: 0 }; this.dp = { x: 0, v: 0 };
    this.roll = { x: 0, v: 0 }; this.fovS = { x: 64, v: 0 };
    this.out = { pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 64, roll: 0, blocked: 0 };
    this._t = new THREE.Vector3(); this._l = new THREE.Vector3();
  }
  reset() { this.ok = false; }
  /**
   * car: x, y, z, a, vx, vz, vF, beta, w, air, nOn, boost, fly, halu;
   * o: mode (0 - обычная, 1 - дальняя), zoom, yaw, pitch (смещения от пальца/мыши), bigL, bigH (длинные и высокие машины), t
   */
  update(car, o, dt) {
    const W = this.W, sp = hyp(car.vx, car.vz), bigL = o.bigL || 0, bigH = o.bigH || 0, first = !this.ok;
    // направление: вдоль кузова, в заносе - наполовину вдоль скорости (видно, как машину несёт боком)
    const dr = sp > 6 && (car.vF || 0) > 3 && !car.air ? clamp(car.beta || 0, -0.8, 0.8) * 0.55 : 0;
    if (first) { this.yaw.x = car.a - dr; this.yaw.v = 0; this.len.x = 1; this.len.v = 0; this.dy.x = this.dp.x = this.dy.v = this.dp.v = 0; this.roll.x = this.roll.v = 0; }
    dampAng(this.yaw, car.a - dr, car.air ? 0.7 : 0.3, dt);
    const far = (o.mode ? 14 : 8.8) * o.zoom + bigL * 1.1;
    const dist = far + Math.min(sp, 60) * 0.07 + (car.nOn ? 1.8 : 0) + (car.fly > 0 ? 5 : 0);
    const hgt = (o.mode ? 6.5 : 3.7) * Math.sqrt(o.zoom) + bigH * 0.9 + Math.min(sp, 60) * 0.025 + (o.pitch || 0) * dist * 0.9;
    const pv = 1.3 + bigH * 0.6, px = car.x, py = car.y + pv, pz = car.z;
    // стрела в виде «длина + угол места»: так её можно поднять или повернуть, не меняя длины
    const hor = dist, ver = hgt - pv, L = hyp(hor, ver), el0 = Math.atan2(ver, hor), base = this.yaw.x + (o.yaw || 0);
    const armAt = (dyaw, dpit, f, out) => {
      const a = base + dyaw, el = Math.min(1.35, el0 + dpit), h = Math.cos(el) * L * f;
      return out.set(px + Math.sin(a) * h, py + Math.sin(el) * L * f, pz + Math.cos(a) * h);
    };
    // обход стен: обычная стрела, если свободна; иначе - самый свободный из кандидатов (выше, вбок)
    const t = this._t; let best = 0, bf = 0, bs = -1;
    for (let i = 0; i < ARM.length; i++) {
      armAt(ARM[i][0], ARM[i][1], 1, t);
      const f = probe(W, px, py, pz, t.x, t.y, t.z), s = f - armPen(ARM[i]);
      if (s > bs) { bs = s; best = i; bf = f; }
      if (i === 0 && f >= 1) break;
    }
    damp1(this.dy, ARM[best][0], 0.35, dt); damp1(this.dp, ARM[best][1], 0.3, dt);
    // длина: в стену - сразу (не заглядываем в дом), обратно - плавно
    const want = bf >= 1 ? 1 : clamp((bf * L - 0.45) / L, 0.12, 1);
    if (first || want < this.len.x) { this.len.x = first ? want : Math.max(want, this.len.x - dt * 40 / L); this.len.v = 0; } else damp1(this.len, want, 0.5, dt);
    armAt(this.dy.x, this.dp.x, this.len.x, t);
    // земля и вода: не ниже 0,5 м над поверхностью
    t.y = Math.max(t.y, W.ground(t.x, t.z, t.y) + 0.5);
    const P = first ? this.pos.reset(t) : this.pos.update(t, 0.11, car.air ? 0.3 : 0.16, dt);
    // запаздывание пружины может завести камеру за угол дома - тогда подтягиваем по прямой к машине
    const fz = probe(W, px, py, pz, P.x, P.y, P.z, 0.6);
    if (fz < 1) { const k = Math.max(0.1, fz - 0.45 / Math.max(1, hyp3(P.x - px, P.y - py, P.z - pz))); P.set(px + (P.x - px) * k, py + (P.y - py) * k, pz + (P.z - pz) * k); this.pos.v.set(0, 0, 0); }
    // куда смотрим: вперёд по ходу (в полёте - на саму машину, чтобы прыжок был в кадре)
    // (стрела задрана вверх в тупике - смотрим ближе к машине, чтобы она была в кадре)
    const fx = -Math.sin(this.yaw.x), fzz = -Math.cos(this.yaw.x), ahead = (car.air ? 2.5 : 5 + Math.min(sp, 40) * 0.05) * (1 - clamp(this.dp.x / 1.15, 0, 1) * 0.8);
    const lt = this._l.set(car.x + fx * ahead, car.y + 1.3, car.z + fzz * ahead);
    const LK = first ? this.lk.reset(lt) : this.lk.update(lt, 0.05, car.air ? 0.15 : 0.09, dt);
    // FOV от скорости, нитро, буста; крен в повороте (до ~3,5°)
    const fov = 64 + clamp(sp / 45, 0, 1) * 12 + (car.nOn ? 6 : 0) + (car.boost > 0 ? 5 : 0) + (car.halu > 0 ? Math.sin((o.t || 0) * 2.3) * 7 : 0);
    if (first) { this.fovS.x = fov; this.fovS.v = 0; } else damp1(this.fovS, fov, 0.25, dt);
    damp1(this.roll, car.air ? 0 : clamp(-(car.w || 0) * clamp(sp / 30, 0, 1) * 0.045, -0.06, 0.06), 0.3, dt);
    this.ok = true;
    const out = this.out; out.pos.copy(P); out.look.copy(LK); out.fov = this.fovS.x; out.roll = this.roll.x; out.blocked = best > 0 || bf < 1 ? 1 : 0;
    return out;
  }
}

/* ================= камера из-за плеча пешком ================= */
/** настройки стрелы пешком: по умолчанию - как раньше; песочница (этап 8) - камера за правым плечом, ближе при прицеле */
export const FOOT0 = { back: 4.3, backAim: 3.5, side: 0.7, sideAim: 0.85, up: 2.0, upAim: 2.0, fov: 72, fovAim: 62, pitK: 1.5 };
export const FOOT_SBX = { back: 3.3, backAim: 1.6, side: 0.62, sideAim: 0.7, up: 1.78, upAim: 1.5, look: 0.035, lookAim: 0.012, fov: 70, fovAim: 54, pitK: 1.25, pivot: 0.35, aimT: 0.09, fovT: 0.09, yT: 0.05 };
export class FootRig {
  constructor(W) { this.W = W; this.ok = false; this.len = { x: 1, v: 0 }; this.y = { x: 0, v: 0 }; this.fovS = { x: 72, v: 0 }; this.out = { pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 72, roll: 0 }; }
  reset() { this.ok = false; }
  /** p - персонаж (x, y, z), yaw/pit - взгляд, aim - целится (камера ближе и уже) */
  update(p, yaw, pit, aim, dt, cfg) {
    const W = this.W, first = !this.ok, C = cfg || FOOT0;
    if (!this.aimK) this.aimK = { x: aim ? 1 : 0, v: 0 };
    if (first) { this.y.x = p.y; this.y.v = 0; this.len.x = 1; this.len.v = 0; this.fovS.x = aim ? C.fovAim : C.fov; this.fovS.v = 0; this.aimK.x = aim ? 1 : 0; }
    damp1(this.y, p.y, C.yT || 0.07, dt); damp1(this.aimK, aim ? 1 : 0, C.aimT || 0.001, dt);
    const ak = Math.max(0, Math.min(1, this.aimK.x));
    // этап 8: плечо при прицеливании приближается плавно (пружина), а не скачком
    const bx = -Math.sin(yaw), bz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw), back = C.back + (C.backAim - C.back) * ak, side = C.side + (C.sideAim - C.side) * ak, up = C.up + (C.upAim - C.up) * ak;
    const pv = C.pivot || 0, px = p.x + rx * side * pv, py = this.y.x + 1.6, pz = p.z + rz * side * pv, tx = p.x - bx * back + rx * side, ty = this.y.x + up - pit * (C.pitK || 1.5), tz = p.z - bz * back + rz * side;
    const L = hyp3(tx - px, ty - py, tz - pz), f = probe(W, px, py, pz, tx, ty, tz, 0.35), want = f >= 1 ? 1 : clamp((f * L - 0.3) / L, 0.12, 1);
    if (first || want < this.len.x) { this.len.x = want; this.len.v = 0; } else damp1(this.len, want, 0.35, dt);
    const k = this.len.x, o = this.out;
    o.pos.set(px + (tx - px) * k, py + (ty - py) * k, pz + (tz - pz) * k);
    const pl = pit - ((C.look || 0) + ((C.lookAim || 0) - (C.look || 0)) * ak), cp = Math.cos(pl); o.look.set(o.pos.x + bx * cp * 20, o.pos.y + Math.sin(pl) * 20, o.pos.z + bz * cp * 20); // этап 8: прицел чуть ниже горизонта - по груди на 12-15 м
    damp1(this.fovS, aim ? C.fovAim : C.fov, C.fovT || 0.18, dt); o.fov = this.fovS.x; o.roll = 0;
    this.ok = true;
    return o;
  }
}

/* ================= тряска по кривым ================= */
export class Shaker {
  constructor() { this.ev = []; this.t = 0; this.off = new THREE.Vector3(); this.rot = new THREE.Vector3(); this.k = 1; this.humA = 0; this.humF = 30; }
  reset() { this.ev.length = 0; this.off.set(0, 0, 0); this.rot.set(0, 0, 0); this.humA = 0; }
  _push(e) { if (this.ev.length >= 24) this.ev.shift(); this.ev.push(e); }
  /**
   * Толчок: камеру сдвигает на amp метров по (dx, dy, dz) и возвращает затухающим колебанием (удар, приземление,
   * ударная волна). o: f - частота, Гц; d - затухание, 1/с; rp, ry, rr - тот же толчок поворотом (наклон, рыскание, крен, рад);
   * delay - через сколько секунд (волна дойдёт позже).
   */
  kick(dx, dy, dz, amp, o) {
    o = o || {}; const l = hyp3(dx, dy, dz) || 1;
    this._push({ k: 0, x: dx / l * amp, y: dy / l * amp, z: dz / l * amp, rp: o.rp || 0, ry: o.ry || 0, rr: o.rr || 0, f: o.f || 4, d: o.d || 6, t: -(o.delay || 0), dur: o.dur || 1.2 });
  }
  /** Тряска: шум с огибающей - быстрый рост за att, спад к нулю за dur. amp - метры, o.rot - радианы, o.f - «частота» шума */
  rumble(amp, dur, o) {
    o = o || {};
    this._push({ k: 1, a: amp, r: o.rot !== undefined ? o.rot : amp * 0.12, f: o.f || 16, att: o.att || 0.02, dur: Math.max(0.05, dur), t: -(o.delay || 0), s: Math.random() * 100 });
  }
  /** Сколько сейчас трясёт (для проверок): метры */
  level() { return this.off.length(); }
  update(dt) {
    this.t += dt; const off = this.off.set(0, 0, 0), rot = this.rot.set(0, 0, 0);
    for (let i = this.ev.length - 1; i >= 0; i--) {
      const e = this.ev[i]; e.t += dt;
      if (e.t < 0) continue;
      if (e.t > e.dur) { this.ev.splice(i, 1); continue; }
      if (e.k === 0) {
        const w = Math.exp(-e.d * e.t) * Math.sin(TAU * e.f * e.t);
        off.x += e.x * w; off.y += e.y * w; off.z += e.z * w; rot.x += e.rp * w; rot.y += e.ry * w; rot.z += e.rr * w;
      } else {
        const env = e.t < e.att ? e.t / e.att : Math.pow(1 - (e.t - e.att) / Math.max(0.01, e.dur - e.att), 2), tt = e.t * e.f + e.s;
        off.x += sn(tt, 1) * e.a * env; off.y += sn(tt, 2) * e.a * env * 0.8; off.z += sn(tt, 3) * e.a * env;
        rot.x += sn(tt * 0.9, 4) * e.r * env * 0.6; rot.y += sn(tt * 0.8, 5) * e.r * env * 0.5; rot.z += sn(tt * 0.7, 6) * e.r * env;
      }
    }
    if (this.humA > 0) { const tt = this.t * this.humF; off.y += sn(tt, 7) * this.humA; off.x += sn(tt, 8) * this.humA * 0.5; rot.z += sn(tt * 0.6, 9) * this.humA * 0.2; }
    // пределы: даже несколько взрывов разом не уносят камеру и не переворачивают картинку
    const ol = off.length(); if (ol > 0.65) off.multiplyScalar(0.65 / ol);
    rot.set(clamp(rot.x, -0.09, 0.09), clamp(rot.y, -0.07, 0.07), clamp(rot.z, -0.1, 0.1));
    off.multiplyScalar(this.k); rot.multiplyScalar(this.k);
  }
}

/* ================= замедление времени ================= */
export class SlowMo {
  constructor() { this.k = 1; this.want = 1; }
  reset() { this.k = 1; this.want = 1; }
  /** real - настоящее время кадра; возвращает множитель для времени гонки. Вход быстрый, выход плавный. */
  update(real) {
    const to = this.want;
    this.k += (to - this.k) * Math.min(1, real * (to < this.k ? 9 : 3.2));
    if (Math.abs(this.k - to) < 0.004) this.k = to;
    return this.k;
  }
}

/* ================= режиссёр ================= */
const PRI = { jump: 1, td: 2, wreck: 3, nuke: 4, fin: 5 };

export class Cine {
  constructor(W) {
    this.W = W; this.slow = new SlowMo(); this.on = true; this.solo = true;
    this.pos = new THREE.Vector3(); this.look = new THREE.Vector3(); this.fov = 60; this.roll = 0;
    this._v = new THREE.Vector3(); this._l = new THREE.Vector3(); this.lk = new Spring3(); this.ps = new Spring3();
    this.reset();
  }
  reset() { this.shot = null; this.w = 0; this.air = false; this.cool = { jump: 0, slow: 0, td: 0 }; this.slow.reset(); this.last = null; this.bars = false; this.n = 0; }
  /** точка годится для камеры: не в доме и не под землёй */
  free(x, y, z) { return !this.W.blocked(x, y, z) && y > this.W.ground(x, z, y) + 0.35; }
  see(ax, ay, az, bx, by, bz) { return this.W.los(ax, ay, az, bx, by, bz); }
  /** начать ракурс (если не перебивает более важный) */
  start(kind, o) {
    const pri = PRI[kind], s = this.shot;
    if (s && !s.end && s.pri > pri) return null;
    const sh = Object.assign({ kind: kind, pri: pri, t: 0, end: false, cut: true, bin: 0.4, bout: 0.45, fov: 55, roll: 0, slowK: 1, slowT: 0 }, o);
    sh.pos = sh.pos || new THREE.Vector3(); this.shot = sh; this.n++;
    if (sh.cut) this.w = 1; else if (!s) this.w = 0;
    this.ps.ok = false; this.lk.ok = false; this.last = kind;
    return sh;
  }
  stop(cut) { if (!this.shot) return; if (cut) { this.shot = null; this.w = 0; } else this.shot.end = true; }

  /* ---------- события от игры ---------- */
  /** отрыв от земли: прыжок с трамплина, через канал, с моста; падение после полёта */
  takeoff(car) {
    const W = this.W, g = 25, vy = car.vy || 0, h0 = W.ground(car.x, car.z, car.y + 0.3), v = hyp(car.vx, car.vz);
    const dh = clamp(car.y - h0, 0, 30), T = (Math.max(0, vy) + Math.sqrt(Math.max(0, vy * vy + 2 * g * dh))) / g;
    const mx = car.x + car.vx * T / 2, mz = car.z + car.vz * T / 2, water = W.water(mx, mz);
    const big = (T >= 0.62 && v >= 10) || (water && T >= 0.45 && v > 8) || T >= 1.1;
    if (!big || !this.on || this.cool.jump > 0) return null;
    const epic = this.solo && this.cool.slow <= 0 && ((T >= 0.85 && v >= 14) || (water && T >= 0.55) || T >= 1.25);
    const ux = v > 0.5 ? car.vx / v : -Math.sin(car.a), uz = v > 0.5 ? car.vz / v : -Math.cos(car.a), rx = -uz, rz = ux;
    const apex = car.y + Math.max(0, vy) * Math.max(0, vy) / (2 * g), up = car.y + 0.6, lx = car.x + car.vx * T, lz = car.z + car.vz * T;
    const ly = W.ground(lx, lz, car.y) + 0.6, side = Math.random() < 0.5 ? 1 : -1, P = this._v;
    const tryPos = (x, y, z) => this.free(x, y, z) && this.see(x, y, z, car.x, up, car.z) && this.see(x, y, z, lx, ly, lz) && this.see(x, y, z, mx, (apex + up) / 2, mz);
    // три ракурса по очереди (первый - случайный): сбоку на середине полёта, низко впереди у места приземления, сверху-сзади
    const order = [['side', 'front', 'high'], ['front', 'side', 'high'], ['high', 'side', 'front']][Math.random() < 0.5 ? 0 : (Math.random() < 0.6 ? 1 : 2)];
    let found = null;
    for (const kind of order) {
      if (kind === 'side') {
        const d = 7.5 + v * 0.12, hy = Math.max(apex * 0.55 + up * 0.45, up + 1);
        sides: for (const s of [side, -side]) for (const back of [0, 5]) {
          P.set(mx + rx * s * d - ux * back, hy, mz + rz * s * d - uz * back);
          P.y = Math.max(P.y, W.ground(P.x, P.z, P.y) + 1.2);
          if (tryPos(P.x, P.y, P.z)) { found = { v: 'side', fov: 56, roll: 0 }; break sides; }
        }
      } else if (kind === 'front') {
        if (T < 0.75) continue;
        const ahead = 4 + v * 0.1;
        for (const s of [side, -side]) {
          P.set(lx + ux * ahead + rx * s * 4.6, 0, lz + uz * ahead + rz * s * 4.6); P.y = W.ground(P.x, P.z, car.y + 1) + 1.1;
          if (tryPos(P.x, P.y, P.z)) { found = { v: 'front', fov: 40, roll: -0.05 * s }; break; }
        }
      } else { found = { v: 'high', fov: 66, roll: 0 }; P.set(car.x, car.y + 5, car.z); }
      if (found) break;
    }
    if (!found) return null;
    const sh = this.start('jump', { car: car, T: T, epic: epic, water: water, var: found.v, fov: found.fov, roll: found.roll, side: side, hold: found.v === 'front' ? 0.12 : 0.38, ang: 0, bout: 0.5 });
    if (!sh) return null;
    sh.pos.copy(P); this.cool.jump = 5; if (epic) this.cool.slow = 9;
    return sh;
  }
  /** патрульную разнесло рядом (таран, взрыв): короткий ракурс на обломки с замедлением (только в соло) */
  takedown(car, me) {
    if (!this.on || !this.solo || this.cool.td > 0 || (this.shot && this.shot.pri > PRI.td)) return null;
    const W = this.W, dx = car.x - me.x, dz = car.z - me.z, d = hyp(dx, dz) || 1, ux = dx / d, uz = dz / d, P = this._v, up = car.y + 0.8;
    const cands = [[-uz * 6.5 + ux * 2, 2.4, ux * 6.5 + uz * 2], [uz * 6.5 + ux * 2, 2.4, -ux * 6.5 + uz * 2], [ux * 8, 3.6, uz * 8], [-ux * 5 - uz * 3, 3, -uz * 5 + ux * 3]];
    for (const c of cands) {
      P.set(car.x + c[0], 0, car.z + c[2]); P.y = Math.max(car.y + c[1], W.ground(P.x, P.z, car.y + c[1]) + 1);
      if (this.free(P.x, P.y, P.z) && this.see(P.x, P.y, P.z, car.x, up, car.z)) {
        const sh = this.start('td', { car: car, dur: 1.25, fov: 52, roll: 0.07 * (c === cands[1] ? -1 : 1), slowK: 0.28, slowT: 0.9 });
        if (sh) { sh.pos.copy(P); this.cool.td = 6; this.cool.slow = Math.max(this.cool.slow, 4); }
        return sh;
      }
    }
    return null;
  }
  /** своя машина в хлам: облёт вокруг обломков, пока не вернёт на дорогу */
  wreck(car, ang, r) {
    if (!this.on) return null;
    return this.start('wreck', { car: car, ang: ang, r: r || 8, h: 3, spd: 0.45, cut: false, bin: 0.5, fov: 56, slowK: this.solo ? 0.35 : 1, slowT: 0.9 });
  }
  /** ядерка: общий план - огненный шар, ударная волна по земле и машина; камера дальше от взрыва, над крышами, если дома мешают */
  nuke(bx, bz, me) {
    if (!this.on) return null;
    const W = this.W, d = hyp(me.x - bx, me.z - bz);
    if (d > 260 || (!this.solo && d > 60)) return null;
    const ux = d > 1 ? (me.x - bx) / d : Math.sin(me.a || 0), uz = d > 1 ? (me.z - bz) / d : Math.cos(me.a || 0), P = this._v, by = W.ground(bx, bz, 0);
    let ok = false;
    spots: for (const D of [Math.max(d + 18, 95), Math.max(d + 32, 130)]) for (const hy of [12, 26, 45, 70]) {
      P.set(bx + ux * D, by + hy, bz + uz * D);
      if (this.free(P.x, P.y, P.z) && this.see(P.x, P.y, P.z, bx, by + 16, bz)) { ok = true; break spots; }
    }
    if (!ok) { P.set(bx + ux * 120, by + 95, bz + uz * 120); if (!this.free(P.x, P.y, P.z)) return null; }
    const sh = this.start('nuke', { car: me, bx: bx, bz: bz, by: by, dur: this.solo ? 2.8 : 1.8, fov: 62, slowK: this.solo ? 0.3 : 1, slowT: 1.6 });
    if (sh) sh.pos.copy(P);
    return sh;
  }
  /** конец гонки: медленный облёт вокруг Жиги (и тех, кто её ловил) */
  finale(car, ang, r) {
    return this.start('fin', { car: car, ang: ang, r: r || 9, h: 3.4, spd: 0.3, cut: false, bin: 0.7, fov: 50, slowK: this.solo ? 0.4 : 1, slowT: 1.5 });
  }

  /* ---------- кадр ---------- */
  /**
   * rdt - настоящее время кадра; me - своя машина/персонаж; base - поза обычной камеры ({pos, look, fov, roll}).
   * Возвращает вес ракурса 0..1: итог = смесь обычной камеры и ракурса (this.pos, this.look, this.fov, this.roll).
   */
  update(rdt, me, base) {
    for (const k in this.cool) if (this.cool[k] > 0) this.cool[k] -= rdt;
    // отрыв от земли своей машины
    if (me && !me.foot) { if (me.air && !this.air && !(me.fly > 0) && !(me.wreck > 0) && !me.sunk) this.takeoff(me); this.air = !!me.air; } else this.air = false;
    const s = this.shot; let want = 1;
    if (s) {
      s.t += rdt;
      const c = s.car;
      // машину перенесло (возрождение, выход в меню) - ракурс прерываем сразу
      if (!c || c.foot && s.kind !== 'nuke' && s.kind !== 'fin' || (s.cx !== undefined && hyp(c.x - s.cx, c.z - s.cz) > 25)) { this.stop(true); return this.finish(base); }
      s.cx = c.x; s.cz = c.z;
      const L = this._l;
      switch (s.kind) {
        case 'jump': {
          if (!c.air) { s.land = (s.land || 0) + rdt; if (s.land > s.hold) s.end = true; }
          if (s.t > 6) s.end = true;
          if (s.var === 'high') { // сверху-сзади, медленно заходит сбоку
            s.ang += rdt * 0.35 * s.side;
            const a = Math.atan2(-c.vx, -c.vz) + s.ang, P = this._v.set(c.x + Math.sin(a) * 11, c.y + 5.5, c.z + Math.cos(a) * 11);
            pullIn(this.W, c.x, c.y + 1.2, c.z, P, 0.5);
            s.pos.copy(this.ps.ok ? this.ps.update(P, 0.12, 0.2, rdt) : this.ps.reset(P));
            pullIn(this.W, c.x, c.y + 1.2, c.z, s.pos, 0.4);
          }
          L.set(c.x, c.y + 0.6, c.z);
          if (s.epic && this.solo && c.air && (c.airT || 0) > s.T * 0.12 && (c.airT || 0) < s.T * 0.8) want = 0.33;
          break;
        }
        case 'td': L.set(c.x, c.y + 0.7, c.z); if (s.t > s.dur) s.end = true; break;
        case 'nuke': {
          const k = smooth01(s.t / 2.4); L.set(s.bx + (c.x - s.bx) * 0.12, (s.by || 0) + 14 + 16 * k, s.bz + (c.z - s.bz) * 0.12);
          if (s.t > s.dur) s.end = true; break;
        }
        case 'wreck': case 'fin': {
          if (s.kind === 'wreck' && !(c.wreck > 0)) { this.stop(true); return this.finish(base); }
          s.ang += rdt * s.spd;
          const W = this.W, cy = c.y + 1.1, P = this._v.set(c.x + Math.sin(s.ang) * s.r, c.y + s.h, c.z + Math.cos(s.ang) * s.r);
          const k = pullIn(W, c.x, cy, c.z, P, 0.5); P.y += (1 - k) * 2.2; // у стены - ближе и чуть выше
          P.y = Math.max(P.y, W.ground(P.x, P.z, P.y) + 0.6);
          s.pos.copy(this.ps.ok ? this.ps.update(P, 0.25, 0.3, rdt) : this.ps.reset(P));
          pullIn(W, c.x, cy, c.z, s.pos, 0.4);
          L.set(c.x, c.y + 0.9, c.z); break;
        }
      }
      if (s.slowT > 0 && s.t < s.slowT) want = Math.min(want, s.slowK);
      // взгляд - мягкой пружиной (физика машины мелко дрожит)
      const LK = this.lk.ok ? this.lk.update(L, 0.06, 0.08, rdt) : this.lk.reset(L);
      // вес ракурса: врезка - сразу, выход - плавно
      if (!s.end) this.w = s.cut ? 1 : Math.min(1, this.w + rdt / s.bin);
      else { this.w = Math.max(0, this.w - rdt / s.bout); if (this.w <= 0) { this.shot = null; return this.finish(base, want); } }
      this.pos.copy(s.pos); this.look.copy(LK); this.fov = s.fov; this.roll = s.roll;
      // переход между ракурсом и обычной камерой не должен проходить сквозь дом - тогда сразу «склейка»
      if (this.w < 1 && base) {
        const k = smooth01(this.w), P = this._v.copy(base.pos).lerp(s.pos, k);
        if (this.W.blocked(P.x, P.y, P.z)) { if (s.end) { this.shot = null; this.w = 0; } else this.w = 1; }
      }
    }
    if (!this.solo || !this.on) want = 1;
    this.slow.want = want;
    this.bars = !!this.shot && this.w > 0.02;
    return this.w;
  }
  finish(base, want) { this.slow.want = this.solo && this.on && want ? want : 1; this.bars = false; return 0; }
}
