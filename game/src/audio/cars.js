// Этап 3.4: звук машин синтезом (Web Audio, файлов нет): мотор по оборотам со своим характером у каждой модели,
// передачи (провал зажигания, щелчок коробки, «пшик» турбины), хлопки в выхлоп при сбросе газа, турбина, дизельный
// стук, стартер, визг шин, ветер, шипение нитро, сирены (вой, «квакалка», крякалка) с эффектом Доплера и стереопанорамой.
// Время везде явное (t) - модуль работает и в OfflineAudioContext (проверка без колонок: tools/test/sound.py).
import { hyp } from '../core/fmath.js'; // 14: быстрый корень вместо Math.hypot
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const C_SOUND = 300; // скорость звука для Доплера (м/с): чуть меньше настоящей, эффект заметнее

// Голоса моторов. cyl - цилиндры, idle/red - холостые и отсечка (об/мин), body - резонанс выхлопа (Гц), k0 - какая
// гармоника выпирает, bright - яркость, rough - неровность («трактор»), half - полупорядок (бубнёж V8), noise - шум
// впуска и выхлопа, pops - хлопки при сбросе газа (вероятность), turbo - свист и «пшик» турбины, diesel - стук дизеля.
export const ENG = {
  zhiga: { cyl: 4, idle: 850, red: 5800, body: 150, k0: 3, bright: 0.95, rough: 0.5, half: 0.3, noise: 0.55, pops: 0.6 },
  vesta: { cyl: 4, idle: 800, red: 6200, body: 210, k0: 4, bright: 0.85, rough: 0.12, half: 0.1, noise: 0.35, pops: 0 },
  uaz: { cyl: 4, idle: 750, red: 4600, body: 120, k0: 3, bright: 0.75, rough: 0.4, half: 0.25, noise: 0.5, pops: 0.15 },
  taxi: { cyl: 4, idle: 800, red: 6000, body: 200, k0: 4, bright: 0.8, rough: 0.12, half: 0.1, noise: 0.35, pops: 0 },
  priora: { cyl: 4, idle: 900, red: 6600, body: 230, k0: 5, bright: 1.15, rough: 0.2, half: 0.12, noise: 0.5, pops: 0.85 },
  nine: { cyl: 4, idle: 850, red: 6200, body: 190, k0: 4, bright: 1.0, rough: 0.3, half: 0.18, noise: 0.5, pops: 0.5 },
  gazel: { cyl: 4, idle: 750, red: 4500, body: 110, k0: 3, bright: 0.7, rough: 0.4, half: 0.3, noise: 0.55, pops: 0.1 },
  paz: { cyl: 8, idle: 650, red: 3600, body: 90, k0: 2, bright: 0.65, rough: 0.35, half: 0.55, noise: 0.5, pops: 0.1 },
  merc: { cyl: 6, idle: 700, red: 6200, body: 140, k0: 3, bright: 0.9, rough: 0.06, half: 0.05, noise: 0.35, pops: 0.3 },
  sport: { cyl: 6, idle: 950, red: 8200, body: 280, k0: 5, bright: 1.35, rough: 0.08, half: 0.08, noise: 0.5, pops: 1, turbo: 1 },
  omon: { cyl: 4, idle: 700, red: 4200, body: 105, k0: 3, bright: 0.7, rough: 0.55, half: 0.3, noise: 0.55, pops: 0.25 },
  kamaz: { cyl: 8, idle: 600, red: 2600, body: 75, k0: 2, bright: 0.55, rough: 0.45, half: 0.55, noise: 0.6, pops: 0, diesel: 1, turbo: 0.6 },
};

const CACHE = new WeakMap(); // ctx -> { noise, curve, waves }
function cache(ctx) {
  let C = CACHE.get(ctx);
  if (!C) {
    const n = Math.floor(ctx.sampleRate * 2), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const cv = new Float32Array(1024), k = 2.2;
    for (let i = 0; i < 1024; i++) { const x = i / 511.5 - 1; cv[i] = Math.tanh(k * x) / Math.tanh(k); }
    C = { noise: b, curve: cv, waves: {} }; CACHE.set(ctx, C);
  }
  return C;
}
/* «импульсы зажигания»: ряд гармоник с выпирающей k0 (резонанс выхлопа), чётные чуть тише */
function engineWave(ctx, P) {
  const W = cache(ctx).waves, key = P.bright + ':' + P.k0; if (W[key]) return W[key];
  const N = 40, re = new Float32Array(N), im = new Float32Array(N), p = 1.25 - 0.5 * P.bright;
  for (let k = 1; k < N; k++) im[k] = (1 / Math.pow(k, p)) * (1 + 0.9 * Math.exp(-Math.pow((k - P.k0) / 1.6, 2))) * (k % 2 ? 1 : 0.8);
  return (W[key] = ctx.createPeriodicWave(re, im));
}
function mkPan(ctx) {
  if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); return { node: p, set: (v, t) => p.pan.setTargetAtTime(v, t, 0.05) }; }
  const p = ctx.createPanner(); p.panningModel = 'equalpower';
  return { node: p, set: (v) => { if (p.positionX) { p.positionX.value = v; p.positionY.value = 0; p.positionZ.value = 1 - Math.abs(v); } else p.setPosition(v, 0, 1 - Math.abs(v)); } };
}
/* голос, молчащий дольше 0,6 с, отключается от выхода: граф Web Audio тянется от выхода, отключённое не считается.
   В OfflineAudioContext (проверка) отключать нельзя - там всё расписание задаётся заранее (dyn = false). */
function live(v, t, on) {
  if (!v.dyn) return;
  if (on) { v.offAt = 0; if (!v.live) { v.last.connect(v.dest); v.live = true; } return; }
  if (!v.offAt) v.offAt = t + 0.6; else if (v.live && t >= v.offAt) { v.last.disconnect(); v.live = false; }
}
function noiseSrc(ctx) { const s = ctx.createBufferSource(); s.buffer = cache(ctx).noise; s.loop = true; return s; }
function bq(ctx, type, f, q) { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; if (q !== undefined) b.Q.value = q; return b; }
function gn(ctx, v) { const g = ctx.createGain(); g.gain.value = v || 0; return g; }
/* короткий шумовой удар (хлопок, щелчок коробки): полоса f, длительность dur */
function burst(ctx, dest, t, type, f, q, dur, peak) {
  const n = noiseSrc(ctx), b = bq(ctx, type, f, q), g = gn(ctx, 0);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
  n.connect(b); b.connect(g); g.connect(dest); n.start(t, Math.random()); n.stop(t + dur + 0.02);
  return b;
}
function thump(ctx, dest, t, f0, f1, dur, peak) {
  const o = ctx.createOscillator(), g = gn(ctx, 0); o.type = 'sine';
  o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(peak, t); g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
  o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + 0.02);
}

/** Голос мотора. update(t, s, dt) раз в кадр: s = { rpm 0..1 в передаче, thr 0..1 (газ, у трафика - ровный ход), standing,
 *  shifting, vol, pan, dop, hp, nitro }. Возвращает 1, если был хлопок в выхлоп (для вспышки у глушителя). */
export class EngineVoice {
  constructor(ctx, dest, dyn) {
    const c = this.ctx = ctx, C = cache(c);
    this.dyn = dyn !== false; this.dest = dest; this.live = true;
    this.o1 = c.createOscillator(); this.o2 = c.createOscillator(); this.o3 = c.createOscillator();
    this.o2.type = 'triangle'; this.o3.type = 'sawtooth';
    this.g1 = gn(c, 1); this.g2 = gn(c); this.g3 = gn(c); this.drive = gn(c, 1);
    this.sh = c.createWaveShaper(); this.sh.curve = C.curve;
    this.body = bq(c, 'peaking', 150, 0.9); this.body.gain.value = 7; this.lp = bq(c, 'lowpass', 800, 0.7); this.post = gn(c, 0.5);
    this.ns = noiseSrc(c); this.nbp = bq(c, 'bandpass', 1200, 0.8); this.nam = gn(c, 0.6); this.amd = gn(c, 0.5); this.ng = gn(c);
    this.dhp = bq(c, 'highpass', 3200); this.dam = gn(c, 0.1); this.damd = gn(c, 0.9); this.dg = gn(c);
    this.to = c.createOscillator(); this.tg = gn(c);
    this.out = gn(c); this.pan = mkPan(c);
    this.o1.connect(this.g1); this.o2.connect(this.g2); this.o3.connect(this.g3);
    this.g1.connect(this.drive); this.g2.connect(this.drive); this.g3.connect(this.drive);
    this.drive.connect(this.sh); this.sh.connect(this.body); this.body.connect(this.lp); this.lp.connect(this.post); this.post.connect(this.out);
    this.ns.connect(this.nbp); this.nbp.connect(this.nam); this.nam.connect(this.ng); this.ng.connect(this.out); this.o1.connect(this.amd); this.amd.connect(this.nam.gain);
    this.ns.connect(this.dhp); this.dhp.connect(this.dam); this.dam.connect(this.dg); this.o1.connect(this.damd); this.damd.connect(this.dam.gain);
    this.to.connect(this.tg);
    this.out.connect(this.pan.node); this.pan.node.connect(dest); this.last = this.pan.node;
    const t = c.currentTime; [this.o1, this.o2, this.o3, this.ns, this.to].forEach((o) => o.start(t));
    this.P = null; this.rpm = 0; this.load = 0; this.boost = 0; this.popN = 0; this.popAt = 0; this.mute = false; this.dOn = this.tOn = false;
  }
  profile(P) {
    if (this.P === P) return; this.P = P;
    this.o1.setPeriodicWave(engineWave(this.ctx, P));
    this.body.frequency.value = P.body; this.g2.gain.value = P.half * 0.9; this.g3.gain.value = P.rough * 0.35;
    // дизельный стук и турбина подключаются только тем, у кого они есть (неподключённое Web Audio не считает)
    if (!!P.diesel !== this.dOn) { this.dOn = !!P.diesel; if (this.dOn) this.dg.connect(this.out); else this.dg.disconnect(); }
    if (!!P.turbo !== this.tOn) { this.tOn = !!P.turbo; if (this.tOn) this.tg.connect(this.out); else this.tg.disconnect(); }
  }
  /** перегазовка (заводка, педаль на месте): обороты вверх без скорости */
  flare(k) { this.rpm = Math.max(this.rpm, k); }
  update(t, s, dt) {
    const P = this.P; if (!P) return 0;
    dt = clamp(dt, 0, 0.1);
    let tg = s.standing ? (s.thr > 0 ? 0.55 : 0) : clamp(0.12 + 0.88 * s.rpm * (s.g >= 4 ? 0.9 : 1), 0, 1); // на пятой у максималки - не в отсечку
    if (s.shifting) tg = Math.min(tg, this.rpm); // в переключение обороты не растут
    this.rpm += (tg - this.rpm) * Math.min(1, dt * (tg > this.rpm ? 10 : 12));
    const loadT = s.shifting ? 0.05 : 0.12 + 0.88 * clamp(s.thr || 0, 0, 1), was = this.load;
    this.load += (loadT - this.load) * Math.min(1, dt * (loadT > this.load ? 14 : 9));
    this.boost += ((s.thr > 0 && !s.shifting ? this.rpm * Math.min(1, s.thr) : 0) - this.boost) * Math.min(1, dt * (s.thr > 0 ? 2.5 : 6));
    const r = this.rpm, L = this.load, rpmA = P.idle + (P.red - P.idle) * r, fF = rpmA / 60 * P.cyl / 2 * (s.dop || 1), k = 0.03;
    const jit = 1 + (Math.random() - 0.5) * 0.012 * P.rough; // живой холостой: обороты чуть гуляют
    this.o1.frequency.setTargetAtTime(fF * jit, t, k); this.o2.frequency.setTargetAtTime(fF * 0.5, t, k); this.o3.frequency.setTargetAtTime(fF * (1.004 + 0.01 * P.rough), t, k);
    this.drive.gain.setTargetAtTime(0.5 + 1.6 * L + (s.nitro ? 0.4 : 0), t, k);
    this.lp.frequency.setTargetAtTime(300 + (1800 + 3200 * P.bright) * (0.2 + 0.8 * r) * (0.5 + 0.5 * L), t, k);
    this.nbp.frequency.setTargetAtTime(700 + 2200 * r, t, k);
    this.ng.gain.setTargetAtTime(P.noise * 0.22 * (0.3 + 0.7 * L) * (0.4 + 0.6 * r), t, k);
    if (P.diesel) this.dg.gain.setTargetAtTime(P.noise * 0.12 * (0.6 + 0.4 * (1 - r)), t, k);
    if (P.turbo) { this.to.frequency.setTargetAtTime((1800 + 4200 * this.boost) * (s.dop || 1), t, k); this.tg.gain.setTargetAtTime(P.turbo * 0.02 * this.boost * this.boost, t, 0.08); }
    let v = this.mute ? 0 : s.vol * (0.55 + 0.3 * L + 0.25 * r);
    if (s.hp < 35 && Math.random() < (35 - s.hp) / 35 * 0.12) v *= 0.2; // разбитый мотор троит
    this.out.gain.setTargetAtTime(v, t, v < 0.001 ? 0.08 : 0.02);
    this.pan.set(s.pan || 0, t); live(this, t, v > 0.0005 || this.popN > 0);
    // хлопки в выхлоп при сбросе газа на высоких оборотах
    let ev = 0;
    if (P.pops && !this.mute && was > 0.6 && loadT < 0.2 && !s.shifting && r > 0.55 && this.popN <= 0 && Math.random() < P.pops) { this.popN = 1 + Math.floor(Math.random() * 3); this.popAt = t + 0.04; }
    if (this.popN > 0 && t >= this.popAt) { this.pop(this.popAt, s.vol); this.popN--; this.popAt = t + 0.06 + Math.random() * 0.14; ev = 1; }
    return ev;
  }
  pop(t, vol) {
    burst(this.ctx, this.pan.node, t, 'bandpass', 700 + Math.random() * 600, 1.1, 0.09, vol * 2.4);
    thump(this.ctx, this.pan.node, t, 120, 45, 0.1, vol * 1.6);
  }
  /** переключение вверх: щелчок коробки, у турбо - «пшик» перепускного клапана */
  shift(t, vol) {
    burst(this.ctx, this.pan.node, t, 'lowpass', 380, 0.8, 0.06, vol * 1.3);
    if (this.P && this.P.turbo && this.boost > 0.35) this.bov(t + 0.02, vol * this.P.turbo);
  }
  bov(t, vol) {
    const n = noiseSrc(this.ctx), b = bq(this.ctx, 'bandpass', 2600, 1.4), g = gn(this.ctx, 0);
    b.frequency.setValueAtTime(2600, t); b.frequency.exponentialRampToValueAtTime(900, t + 0.32);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * 1.1, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0005, t + 0.34);
    n.connect(b); b.connect(g); g.connect(this.pan.node); n.start(t, Math.random()); n.stop(t + 0.36);
  }
  stop(t) {
    this.out.gain.setTargetAtTime(0, t, 0.05);
    [this.o1, this.o2, this.o3, this.ns, this.to].forEach((o) => { try { o.stop(t + 0.4); } catch (e) { /* уже остановлен */ } });
  }
}

/** Стартер: n прокруток (ж-ж-ж с «компрессией»), между ними пауза; возвращает время, когда мотор схватит. */
export function starter(ctx, dest, t, n, vol) {
  for (let i = 0; i < n; i++) {
    const t0 = t + i * 0.72, len = i === n - 1 ? 0.42 : 0.5;
    const o = ctx.createOscillator(), lp = bq(ctx, 'lowpass', 900, 1), am = gn(ctx, 0.55), lfo = ctx.createOscillator(), ld = gn(ctx, 0.45), g = gn(ctx, 0);
    o.type = 'sawtooth'; o.frequency.setValueAtTime(70, t0); o.frequency.linearRampToValueAtTime(105, t0 + 0.15);
    lfo.type = 'square'; lfo.frequency.setValueAtTime(4.5, t0); lfo.frequency.linearRampToValueAtTime(6.5, t0 + len);
    lfo.connect(ld); ld.connect(am.gain);
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + 0.03); g.gain.setValueAtTime(vol, t0 + len - 0.05); g.gain.linearRampToValueAtTime(0, t0 + len);
    o.connect(lp); lp.connect(am); am.connect(g); g.connect(dest);
    o.start(t0); lfo.start(t0); o.stop(t0 + len + 0.05); lfo.stop(t0 + len + 0.05);
    burst(ctx, dest, t0, 'highpass', 2500, 0.7, 0.03, vol * 0.8); // щелчок втягивающего реле
  }
  return t + (n - 1) * 0.72 + 0.4;
}

/** Сирена: режимы 'wail' (вой), 'yelp' (быстрый), 'quack' (как раньше - «кря» мегафона), 'kryak' (крякалка), 'off'. */
export class SirenVoice {
  constructor(ctx, dest, dyn) {
    const c = this.ctx = ctx; this.dyn = dyn !== false; this.dest = dest; this.live = true;
    this.o1 = c.createOscillator(); this.o2 = c.createOscillator(); this.o1.type = 'square'; this.o2.type = 'sawtooth'; this.o2.detune.value = 8;
    this.bp = bq(c, 'bandpass', 1250, 1.1); this.sh = c.createWaveShaper(); this.sh.curve = cache(c).curve;
    this.lp = bq(c, 'lowpass', 7000, 0.7); this.out = gn(c); this.pan = mkPan(c);
    this.o1.connect(this.bp); this.o2.connect(this.bp); this.bp.connect(this.sh); this.sh.connect(this.lp); this.lp.connect(this.out); this.out.connect(this.pan.node); this.pan.node.connect(dest); this.last = this.pan.node;
    const t = c.currentTime; this.o1.start(t); this.o2.start(t);
  }
  static freq(mode, ph) {
    if (mode === 'yelp') { const x = (ph / 0.34) % 1; return [650 + 750 * (x < 0.5 ? x * 2 : 2 - x * 2), 1]; }
    if (mode === 'quack') { const x = (ph * 7) % 1; return [700 + 1100 * x, x < 0.55 ? 1.6 : 0.1]; }
    if (mode === 'kryak') { const x = ph % 0.5; return x < 0.2 ? [950 - 480 * (x / 0.2), 1.5] : [500, 0]; }
    const x = 0.5 - 0.5 * Math.cos(ph * Math.PI * 2 / 3); return [620 + 700 * x, 1];
  }
  /** s = { mode, ph (время цикла), vol, pan, dop, dist } */
  update(t, s) {
    const fg = SirenVoice.freq(s.mode, s.ph), f = fg[0] * (s.dop || 1);
    this.o1.frequency.setTargetAtTime(f, t, 0.012); this.o2.frequency.setTargetAtTime(f, t, 0.012);
    this.lp.frequency.setTargetAtTime(7000 / (1 + (s.dist || 0) / 60), t, 0.05);
    this.out.gain.setTargetAtTime(s.mode === 'off' ? 0 : s.vol * fg[1], t, s.mode === 'kryak' ? 0.008 : 0.03);
    this.pan.set(s.pan || 0, t); live(this, t, s.mode !== 'off' && s.vol > 0.0005);
  }
  stop(t) { this.out.gain.setTargetAtTime(0, t, 0.05); try { this.o1.stop(t + 0.3); this.o2.stop(t + 0.3); } catch (e) { /* уже */ } }
}

/** Визг шин: шум в полосе + тон с дрожанием (асфальт «поёт»). update(t, k 0..1, pitch 0..1, vol, pan). */
export class SquealVoice {
  constructor(ctx, dest, dyn) {
    const c = this.ctx = ctx; this.dyn = dyn !== false; this.dest = dest; this.live = true;
    this.ns = noiseSrc(c); this.bp = bq(c, 'bandpass', 1400, 2.5); this.ng = gn(c);
    this.o = c.createOscillator(); this.o.type = 'sine'; this.lfo = c.createOscillator(); this.lfo.frequency.value = 9.5; this.ld = gn(c, 45); this.og = gn(c);
    this.out = gn(c); this.pan = mkPan(c);
    this.ns.connect(this.bp); this.bp.connect(this.ng); this.ng.connect(this.out);
    this.lfo.connect(this.ld); this.ld.connect(this.o.frequency); this.o.connect(this.og); this.og.connect(this.out);
    this.out.connect(this.pan.node); this.pan.node.connect(dest); this.last = this.pan.node;
    const t = c.currentTime; this.ns.start(t); this.o.start(t); this.lfo.start(t);
  }
  update(t, k, pitch, vol, pan) {
    this.o.frequency.setTargetAtTime(950 + 450 * pitch, t, 0.05); this.bp.frequency.setTargetAtTime(1200 + 800 * pitch, t, 0.05);
    this.ng.gain.setTargetAtTime(0.7, t, 0.1); this.og.gain.setTargetAtTime(0.12 + 0.18 * pitch, t, 0.1);
    this.out.gain.setTargetAtTime(k * vol, t, k > 0 ? 0.04 : 0.08); this.pan.set(pan || 0, t); live(this, t, k * vol > 0.0005);
  }
  stop(t) { this.out.gain.setTargetAtTime(0, t, 0.05); try { this.ns.stop(t + 0.3); this.o.stop(t + 0.3); this.lfo.stop(t + 0.3); } catch (e) { /* уже */ } }
}

/** Шум с фильтром (ветер на скорости, шипение нитро). */
export class NoiseVoice {
  constructor(ctx, dest, type, f, q, type2, f2, dyn) {
    const c = this.ctx = ctx; this.ns = noiseSrc(c); this.f = bq(c, type, f, q); this.out = gn(c); this.dyn = dyn !== false; this.dest = dest; this.live = true;
    let last = this.f; this.ns.connect(this.f);
    if (type2) { this.f2 = bq(c, type2, f2); this.f.connect(this.f2); last = this.f2; }
    last.connect(this.out); this.out.connect(dest); this.last = this.out; this.ns.start(c.currentTime);
  }
  update(t, v, tc) { this.out.gain.setTargetAtTime(v, t, tc || 0.08); live(this, t, v > 0.0005); }
  stop(t) { this.out.gain.setTargetAtTime(0, t, 0.05); try { this.ns.stop(t + 0.3); } catch (e) { /* уже */ } }
}

/** Вход голоса мотора из машины игры: передача и обороты в ней - как в коробке (gearAcc), у машин по сети и трафика
 *  передача считается по скорости. gears - GEARS из drive.js. */
export function engineInput(car, S, gears) {
  const max = (S.max || 33) * (car.bot ? 0.93 : 1), vF = Math.abs(car.vF || 0); let g = car.gear || 0;
  if (car.remote || car.traf || car.rpm === undefined) { g = 0; while (g < 4 && vF > gears[g] * max * 0.98) g++; }
  const top = gears[g] * max, lo = g ? gears[g - 1] * max * 0.8 : 0;
  return { g, rpm: clamp((vF - lo) / Math.max(1, top - lo), 0, 1), standing: vF < 1.2, shifting: car.shift > 0,
    thr: car.wreck > 0 ? 0 : (car.thr || 0), hp: car.hp === undefined ? 100 : car.hp, nitro: !!car.nOn };
}
export function engineProfile(S) { const id = (S && S.id) || 'zhiga'; return ENG[id] || ENG[id.replace(/C$/, '')] || ENG.zhiga; }

/** Где источник для слушателя: громкость по расстоянию, панорама по камере, Доплер по скоростям. */
export function spatial(L, S, rx, rz) {
  const dx = S.x - L.x, dz = S.z - L.z, d = hyp(dx, dz) || 0.001;
  const gain = d > 180 ? 0 : (d < 3 ? 1 : 1 / Math.pow(1 + (d - 3) / 12, 1.25));
  const pan = clamp((dx * rx + dz * rz) / Math.max(d, 4), -1, 1) * 0.85;
  const nx = -dx / d, nz = -dz / d, vs = (S.vx || 0) * nx + (S.vz || 0) * nz, vl = (L.vx || 0) * nx + (L.vz || 0) * nz;
  return { d, gain, pan, dop: clamp((C_SOUND - vl) / (C_SOUND - vs), 0.75, 1.35) };
}
