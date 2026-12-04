// Песочница (этап 8): арсенал игрока - 6 видов оружия, бесконечные патроны, перезарядка обоймы, комбо ближнего боя.
// Только логика, без зависимостей от игры (проверяется в node: tools/test/arsenal.mjs). Мир (лучи, попадания, звук,
// анимации) делает game.js по событиям, которые возвращает Arsenal.update.
//
// Оружие: kind 'melee' - удары по клипам героя (jab/cross/hook, kick; slashA/slashB, slashH), hitAt - момент удара
// от начала клипа, range/arc - досягаемость и сектор, push - импульс отбрасывания (м/с); 'gun' - лучи с разбросом
// (spread - радианы, bloom - добавка за выстрел подряд, moveK - множитель на бегу), pellets - лучей за выстрел;
// 'rocket' - снаряд (speed м/с, radius - ударная волна). Патроны бесконечны: mag - обойма, reload - перезарядка, сек.

import { hyp } from '../core/fmath.js'; // 14: быстрый корень вместо Math.hypot
export const WEAPONS = [
  {
    id: 'fist', name: 'КУЛАКИ', short: 'КУЛАК', kind: 'melee', icon: 'fist', hand: 'none',
    combo: [
      { clip: 'jab', dmg: 12, dur: 0.34, hitAt: 0.13, range: 1.75, arc: 0.95, push: 2.2, speed: 1.45, sfx: 'punch' },
      { clip: 'cross', dmg: 17, dur: 0.4, hitAt: 0.16, range: 1.8, arc: 0.95, push: 3, speed: 1.4, sfx: 'punch' },
      { clip: 'hook', dmg: 26, dur: 0.5, hitAt: 0.2, range: 1.85, arc: 1.1, push: 5.5, speed: 1.25, sfx: 'punchH' },
    ],
    heavy: { clip: 'kick', dmg: 42, dur: 0.78, hitAt: 0.34, range: 2.1, arc: 1.05, push: 13, speed: 1.15, knock: true, sfx: 'kick' },
    comboWin: 0.5,
  },
  {
    id: 'knife', name: 'НОЖ', short: 'НОЖ', kind: 'melee', icon: 'knife', hand: 'knife',
    combo: [
      { clip: 'slashA', dmg: 28, dur: 0.36, hitAt: 0.14, range: 1.9, arc: 1.15, push: 1.5, speed: 1.3, sfx: 'slash', bleed: 1 },
      { clip: 'slashB', dmg: 33, dur: 0.4, hitAt: 0.16, range: 1.95, arc: 1.15, push: 2, speed: 1.3, sfx: 'slash', bleed: 1 },
      { clip: 'slashA', dmg: 38, dur: 0.42, hitAt: 0.15, range: 1.95, arc: 1.2, push: 3, speed: 1.15, sfx: 'slash', bleed: 1 },
    ],
    heavy: { clip: 'slashH', dmg: 75, dur: 0.9, hitAt: 0.42, range: 2.2, arc: 1.25, push: 9, speed: 1.35, knock: true, sfx: 'slashH', bleed: 1 },
    comboWin: 0.45,
  },
  {
    id: 'deagle', name: 'DESERT EAGLE', short: 'ПИСТОЛЕТ', kind: 'gun', icon: 'pistol', hand: 'pistol',
    auto: false, dmg: 55, head: 2.2, rate: 0.3, mag: 7, reload: 1.35, spread: 0.0035, bloom: 0.012, bloomMax: 0.03, moveK: 2.4,
    range: 190, pellets: 1, push: 3.5, recoil: { p: 0.055, y: 0.016, kick: 1 }, shake: 0.55, flash: 1.3, tracer: 0.5, casing: true, sfx: 'deagle',
  },
  {
    id: 'ak', name: 'АК-74У', short: 'АВТОМАТ', kind: 'gun', icon: 'rifle', hand: 'rifle',
    auto: true, dmg: 24, head: 2, rate: 0.092, mag: 30, reload: 1.9, spread: 0.006, bloom: 0.0055, bloomMax: 0.045, moveK: 2,
    range: 170, pellets: 1, push: 1.4, recoil: { p: 0.017, y: 0.009, kick: 0.45 }, shake: 0.2, flash: 1, tracer: 1, casing: true, sfx: 'ak',
  },
  {
    id: 'shotgun', name: 'ДРОБОВИК', short: 'ДРОБОВИК', kind: 'gun', icon: 'shotgun', hand: 'shotgun',
    auto: false, pump: 0.5, dmg: 13, head: 1.6, rate: 0.82, mag: 6, reload: 2.1, spread: 0.07, bloom: 0, bloomMax: 0, moveK: 1.25,
    range: 48, falloff: [12, 40], pellets: 8, push: 2.1, recoil: { p: 0.085, y: 0.02, kick: 1.3 }, shake: 0.85, flash: 1.6, tracer: 1, casing: true, sfx: 'shotgun',
  },
  {
    id: 'rpg', name: 'РПГ-7', short: 'РПГ', kind: 'rocket', icon: 'rpg', hand: 'rpg',
    auto: false, rate: 1.05, mag: 1, reload: 2.25, spread: 0.004, bloom: 0, bloomMax: 0, moveK: 2,
    speed: 54, life: 4, dmg: 190, radius: 7.5, push: 24, recoil: { p: 0.07, y: 0.01, kick: 1.5 }, shake: 0.8, flash: 2, sfx: 'rpg',
  },
];
export const WIDX = Object.fromEntries(WEAPONS.map((w, i) => [w.id, i]));

/** Разброс лучей: rng - функция 0..1; spread - радианы; возвращает [[dyaw, dpitch], ...] */
export function spreadDirs(n, spread, rng) {
  const out = [];
  for (let i = 0; i < n; i++) {
    // равномерно по диску (sqrt), у дроби первый луч - в центр
    const r = (n > 1 && i === 0) ? 0 : Math.sqrt(rng()) * spread, a = rng() * Math.PI * 2;
    out.push([Math.cos(a) * r, Math.sin(a) * r]);
  }
  return out;
}

/** Урон дроби/пули по расстоянию: до falloff[0] полный, к falloff[1] - треть */
export function dmgAt(w, d) {
  if (!w.falloff) return w.dmg;
  const [a, b] = w.falloff, k = d <= a ? 1 : d >= b ? 0.33 : 1 - (d - a) / (b - a) * 0.67;
  return w.dmg * k;
}

/** Попадание в голову: множитель урона и признак «КРИТ» */
export function hitDamage(w, base, head, armor) {
  let d = base * (head ? (w.head || 1.5) : 1);
  let ab = 0;
  if (armor > 0 && !head) { ab = Math.min(armor, d * 0.6); d -= ab; }
  return { dmg: d, armorDmg: ab, crit: !!head };
}

export class Arsenal {
  constructor(rng) {
    this.rng = rng || Math.random;
    this.mag = WEAPONS.map((w) => w.mag || 0);
    this.cur = 2; this.prev = 0; // старт - с пистолетом
    this.cd = 0; this.rel = 0; this.relW = -1; this.sw = 0; this.bloom = 0;
    this.combo = -1; this.comboT = 9; this.mel = null; this.queued = false; this.trig0 = false; this.heavy0 = false; this.shots = 0; this.pump = 0;
  }
  get w() { return WEAPONS[this.cur]; }
  get busy() { return !!this.mel || this.rel > 0 || this.sw > 0; }
  /** выбрать оружие (номер 0..5); false - уже в руках */
  select(i) {
    i = ((i % WEAPONS.length) + WEAPONS.length) % WEAPONS.length;
    if (i === this.cur) return false;
    this.prev = this.cur; this.cur = i; this.sw = 0.3; this.rel = 0; this.relW = -1; this.mel = null; this.combo = -1; this.bloom = 0; this.pump = 0; this.queued = false;
    return true;
  }
  next(d) { return this.select(this.cur + (d > 0 ? 1 : -1)); }
  /** перезарядка вручную (R); false - нечего */
  reload() {
    const w = this.w; if (w.kind === 'melee' || this.rel > 0 || this.mag[this.cur] >= w.mag) return false;
    this.rel = w.reload; this.relW = this.cur; return true;
  }
  /** доля перезарядки 0..1 (для HUD и анимации) */
  get relK() { const w = this.w; return this.rel > 0 ? 1 - this.rel / w.reload : 0; }
  /** текущий разброс (радианы) */
  spreadNow(moving, aiming) {
    const w = this.w; if (w.kind === 'melee') return 0;
    return (w.spread + this.bloom) * (moving ? w.moveK : 1) * (aiming ? 0.6 : 1);
  }
  /**
   * Кадр. trig - кнопка атаки нажата, heavy - сильный удар (для ближнего боя), moving - бежит, aiming - целится.
   * Возвращает события: {e:'fire', w, dirs:[[dyaw,dpitch]...]}, {e:'swing', w, s, heavy}, {e:'hit', w, s, heavy},
   * {e:'reload', w, t}, {e:'reloaded', w}, {e:'pump'}, {e:'draw', w}
   */
  update(dt, trig, heavy, moving, aiming) {
    const ev = [], w = this.w, press = trig && !this.trig0, hpress = heavy && !this.heavy0;
    this.trig0 = trig; this.heavy0 = heavy;
    if (this.sw > 0) { this.sw -= dt; if (this.sw <= 0) ev.push({ e: 'draw', w }); if (press) this.queued = true; return ev; }
    if (this.cd > 0) this.cd -= dt;
    this.bloom = Math.max(0, this.bloom - dt * (w.kind === 'gun' && w.auto ? 0.09 : 0.06));
    if (this.pump > 0) { this.pump -= dt; if (this.pump <= 0) ev.push({ e: 'pumped', w }); }
    // перезарядка
    if (this.rel > 0) {
      this.rel -= dt;
      if (this.rel <= 0) { this.mag[this.relW] = WEAPONS[this.relW].mag; this.rel = 0; this.relW = -1; ev.push({ e: 'reloaded', w }); }
      return ev;
    }
    if (w.kind === 'melee') return this._melee(dt, press, hpress, ev);
    // стрельба: авто - пока держишь, одиночные - по нажатию (нажатие во время отката копится)
    if (press) this.queued = true;
    const want = w.auto ? trig : this.queued;
    if (!want || this.cd > 0) return ev;
    if (this.mag[this.cur] <= 0) { this.rel = w.reload; this.relW = this.cur; ev.push({ e: 'reload', w, t: w.reload }); this.queued = false; return ev; }
    this.queued = false; this.cd = w.rate; this.mag[this.cur]--; this.shots++;
    const sp = this.spreadNow(moving, aiming);
    ev.push({ e: 'fire', w, dirs: spreadDirs(w.pellets || 1, sp, this.rng) });
    this.bloom = Math.min(w.bloomMax || 0, this.bloom + (w.bloom || 0));
    if (w.pump) { this.pump = w.pump; ev.push({ e: 'pump', w }); }
    if (this.mag[this.cur] <= 0) { this.rel = w.reload; this.relW = this.cur; ev.push({ e: 'reload', w, t: w.reload }); }
    return ev;
  }
  _melee(dt, press, hpress, ev) {
    const w = this.w;
    this.comboT += dt;
    if (this.mel) {
      const m = this.mel, t0 = m.t; m.t += dt;
      if (t0 < m.s.hitAt && m.t >= m.s.hitAt) ev.push({ e: 'hit', w, s: m.s, heavy: m.heavy, step: m.step });
      if (press && !m.heavy && m.t > m.s.hitAt * 0.6) this.queued = true;
      if (hpress && !m.heavy) this.queuedH = true;
      if (m.t >= m.s.dur) {
        this.mel = null; this.comboT = 0;
        if (this.queuedH) { this.queuedH = false; this.queued = false; this._start(w.heavy, true, -1, ev); }
        else if (this.queued) { this.queued = false; this._start(w.combo[(this.combo + 1) % w.combo.length], false, (this.combo + 1) % w.combo.length, ev); }
      }
      return ev;
    }
    if (hpress) { this._start(w.heavy, true, -1, ev); return ev; }
    if (press) {
      const nx = this.comboT < w.comboWin ? (this.combo + 1) % w.combo.length : 0;
      this._start(w.combo[nx], false, nx, ev);
    }
    return ev;
  }
  _start(s, heavy, step, ev) {
    this.mel = { s, t: 0, heavy, step }; if (!heavy) this.combo = step; else this.combo = -1;
    ev.push({ e: 'swing', w: this.w, s, heavy, step });
  }
}

/** Ближний бой: кто попал в сектор удара. from {x,z,a(курс, вперёд = -z)}, targets [{x,z,r}] -> список индексов */
export function meleeTargets(from, s, targets) {
  const fx = -Math.sin(from.a), fz = -Math.cos(from.a), out = [];
  for (let i = 0; i < targets.length; i++) {
    const t = targets[i], dx = t.x - from.x, dz = t.z - from.z, d = hyp(dx, dz);
    if (d > s.range + (t.r || 0.35) || d < 1e-3) continue;
    const c = (dx * fx + dz * fz) / d;
    if (c < Math.cos(s.arc) && d > 0.7) continue;
    out.push({ i, d });
  }
  out.sort((a, b) => a.d - b.d);
  return out;
}

/**
 * Луч против человека: вертикальная капсула тела (y+0.15 .. y+1.42, r 0.3) и сфера головы (y+1.62, r 0.17).
 * o - начало, d - направление (нормировано). Возвращает {t, head} или null.
 */
export function rayPerson(ox, oy, oz, dx, dy, dz, px, py, pz, crouch) {
  const hy = py + (crouch ? 1.12 : 1.62), top = py + (crouch ? 0.98 : 1.42);
  // голова
  let best = null;
  {
    const lx = px - ox, ly = hy - oy, lz = pz - oz, tc = lx * dx + ly * dy + lz * dz;
    if (tc > 0) { const d2 = lx * lx + ly * ly + lz * lz - tc * tc, r = 0.18; if (d2 < r * r) best = { t: tc - Math.sqrt(r * r - d2), head: true }; }
  }
  // тело: ближайшие точки луча и вертикального отрезка
  {
    const r = 0.3, ax = px, ay = py + 0.15, az = pz, ex = 0, ey = top - ay, ez = 0;
    const wx = ox - ax, wy = oy - ay, wz = oz - az;
    const a = dx * dx + dy * dy + dz * dz, b = dx * ex + dy * ey + dz * ez, c = ex * ex + ey * ey + ez * ez, d = dx * wx + dy * wy + dz * wz, e = ex * wx + ey * wy + ez * wz;
    const den = a * c - b * b; let s = den > 1e-9 ? (b * e - c * d) / den : 0, u = den > 1e-9 ? (a * e - b * d) / den : 0;
    u = Math.max(0, Math.min(1, u)); s = Math.max(0, (b * u - d) / a);
    const qx = ox + dx * s - (ax + ex * u), qy = oy + dy * s - (ay + ey * u), qz = oz + dz * s - (az + ez * u);
    if (qx * qx + qy * qy + qz * qz < r * r && s > 0) { const t = Math.max(0, s - r * 0.5); if (!best || t < best.t) best = { t, head: false }; }
  }
  return best;
}
