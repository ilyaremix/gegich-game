// Проверка звука машин без колонок (этап 3.4): те же модули, что в игре (src/audio/cars.js, физика drive.js),
// рендер в OfflineAudioContext по сценам. Запускает tools/test/sound.py: спектрограммы, громкость, Доплер, панорама.
import { EngineVoice, SirenVoice, SquealVoice, NoiseVoice, spatial, starter, engineInput, engineProfile } from '../src/audio/cars.js';
import { driveGround, GEARS } from '../src/vehicles/drive.js';
import { VEH } from '../src/vehicles/specs.js';

const SR = 24000, DT = 1 / 60;
function b64(f32) { const u8 = new Uint8Array(f32.buffer); let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); }
async function render(dur, build) {
  const ctx = new OfflineAudioContext(2, Math.ceil(SR * dur), SR);
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4; comp.connect(ctx.destination); // как Snd в игре
  const bus = ctx.createGain(); bus.gain.value = 0.85 * 0.7; bus.connect(comp); // master x sfx
  const log = build(ctx, bus) || {};
  const t0 = performance.now(), buf = await ctx.startRendering(), ms = performance.now() - t0;
  return { sr: SR, dur, ms, L: b64(buf.getChannelData(0)), R: b64(buf.getChannelData(1)), log };
}
/* машина по физике игры: script(t) -> ввод; кадры с входом голоса мотора */
function sim(id, script, dur, init) {
  const S = VEH[id], car = Object.assign({ x: 0, z: 0, a: 0, vx: 0, vz: 0, vF: 0, vR: 0, w: 0, st: 0, gear: 0, nitro: 1, hp: 100 }, init || {}), out = [];
  for (let t = 0; t < dur; t += DT) {
    const inp = script(t); car.st += ((inp.steer || 0) - car.st) * Math.min(1, DT * 9); car.hb = !!inp.hb; car.thr = inp.gas || 0; car.brake = inp.brake || 0; car.nOn = !!inp.nitro;
    driveGround(car, S, inp, DT, S.max * (car.nOn ? 1.25 : 1), {}); car.x += car.vx * DT; car.z += car.vz * DT;
    out.push({ t, I: engineInput(car, S, GEARS), slip: car.slip || 0, vF: car.vF, hb: car.hb, brake: car.brake });
  }
  return { S, frames: out };
}
/* прогон голоса мотора по кадрам (как RA.drive в игре): переключения, хлопки */
function runEngine(V, S, frames, vol, extra) {
  V.profile(engineProfile(S)); let gPrev, prevT = 0; const ev = { shifts: [], pops: [], rpm: [] }, P = engineProfile(S), rpmA = () => Math.round(P.idle + (P.red - P.idle) * V.rpm);
  for (const f of frames) {
    if (extra) extra(f);
    if (gPrev !== undefined && f.I.g > gPrev) { V.shift(f.t, vol); ev.shifts.push(+f.t.toFixed(2)); ev.rpm.push([+f.t.toFixed(2), rpmA()]); }
    gPrev = f.I.g; const I = Object.assign({ vol, pan: f.pan || 0, dop: f.dop || 1 }, f.I);
    if (V.update(f.t, I, f.t - prevT)) ev.pops.push(+f.t.toFixed(2)); prevT = f.t;
    if (ev.rpm.length && ev.rpm[ev.rpm.length - 1].length === 2 && f.t >= ev.rpm[ev.rpm.length - 1][0] + 0.25) ev.rpm[ev.rpm.length - 1].push(rpmA());
  }
  ev.maxRpm = Math.round(P.red); return ev;
}
const SC = {
  // Жига: холостые, газ в пол через передачи, сброс газа на высоких (хлопки), торможение
  drive: () => render(10, (ctx, bus) => {
    const { S, frames } = sim('zhiga', (t) => (t < 1 ? {} : t < 7 ? { gas: 1 } : t < 9 ? {} : { brake: 1 }), 10);
    return runEngine(new EngineVoice(ctx, bus, false), S, frames, 0.065);
  }),
  // все 11 машин подряд: по 2,2 с - холостые и разгон
  fleet: () => render(24.2, (ctx, bus) => {
    const ids = ['zhiga', 'vesta', 'uaz', 'taxi', 'priora', 'nine', 'gazel', 'paz', 'merc', 'sport', 'kamaz'], V = new EngineVoice(ctx, bus, false), marks = [];
    ids.forEach((id, k) => {
      const t0 = k * 2.2, { S, frames } = sim(id, (t) => (t < 0.35 ? {} : { gas: 1 }), 2.2);
      frames.forEach((f) => { f.t += t0; }); marks.push([id, t0]);
      if (k) V.update(t0, { rpm: 0, thr: 0, standing: true, vol: 0, hp: 100 }, 0.02);
      runEngine(V, S, frames, 0.065);
    });
    return { marks };
  }),
  // патрульная Веста проезжает мимо со скоростью 30 м/с в 8 м перед слушателем: сирена (вой) + мотор, панорама и Доплер
  passby: () => render(8, (ctx, bus) => {
    const E = new EngineVoice(ctx, bus, false), Si = new SirenVoice(ctx, bus, false), L = { x: 0, z: 0, vx: 0, vz: 0 }, S = VEH.vesta, car = { traf: true, vF: 30, thr: 0.6, hp: 100 }, frames = [];
    for (let t = 0; t < 8; t += DT) {
      const src = { x: -120 + 30 * t, z: -8, vx: 30, vz: 0 }, sp = spatial(L, src, 1, 0); // камера смотрит на -z, вправо - +x
      frames.push({ t, I: engineInput(car, S, GEARS), pan: sp.pan, dop: sp.dop, g: sp.gain, d: sp.d });
      Si.update(t, { mode: 'wail', ph: t, vol: 0.11 / Math.pow(1 + sp.d / 40, 1.2), pan: sp.pan, dop: sp.dop, dist: sp.d });
    }
    E.profile(engineProfile(S)); let pt = 0;
    for (const f of frames) { E.update(f.t, Object.assign({}, f.I, { vol: 0.07 * f.g, pan: f.pan, dop: f.dop }), f.t - pt); pt = f.t; }
    return { passAt: 4, dopNear: frames.filter((f) => Math.abs(f.t - 3) < 0.01)[0].dop, dopFar: frames.filter((f) => Math.abs(f.t - 5) < 0.01)[0].dop };
  }),
  // занос: Жига на 80 км/ч, ручник с рулём 1 с, отпустить; визг шин и ветер как в игре
  drift: () => render(6, (ctx, bus) => {
    const E = new EngineVoice(ctx, bus, false), Q = new SquealVoice(ctx, bus, false), W = new NoiseVoice(ctx, bus, 'lowpass', 520, 0.6, 'highpass', 70, false);
    const { S, frames } = sim('zhiga', (t) => (t < 1 ? { gas: 1 } : t < 2.2 ? { gas: 1, hb: 1, steer: 1 } : t < 3.5 ? { gas: 1, steer: 0.4 } : t < 4.5 ? { brake: 1 } : {}), 6, { vx: 0, vz: -22, vF: 22, gear: 3 });
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    return runEngine(E, S, frames, 0.065, (f) => {
      const vF = Math.abs(f.vF), sk = Math.max(clamp((f.slip - 3) / 7, 0, 1), f.hb && vF > 6 ? 0.5 : 0, f.brake > 0.5 && f.vF > 14 ? 0.45 : 0) * clamp(vF / 8, 0, 1);
      Q.update(f.t, sk, clamp(f.slip / 12, 0, 1), 0.08, 0); W.update(f.t, Math.min(1, Math.pow(vF / 45, 2)) * 0.05);
    });
  }),
  // заводка: две прокрутки стартера, схватил, перегазовка и холостые
  starter: () => render(4, (ctx, bus) => {
    const V = new EngineVoice(ctx, bus, false), at = starter(ctx, bus, 0.2, 2, 0.05); V.profile(engineProfile(VEH.zhiga)); V.mute = true; let lit = false, pt = 0;
    for (let t = 0; t < 4; t += DT) { if (!lit && t >= at) { lit = true; V.mute = false; V.flare(0.5); } V.update(t, { rpm: 0, thr: 0, standing: true, vol: 0.065, hp: 100 }, t - pt); pt = t; }
    return { catchAt: at };
  }),
  // худший случай для процессора: все голоса гонки играют сразу (4 мотора, 2 сирены, шины, ветер, нитро)
  mix: () => render(6, (ctx, bus) => {
    const E = [0, 1, 2, 3].map(() => new EngineVoice(ctx, bus, false)), Si = [0, 1].map(() => new SirenVoice(ctx, bus, false));
    const Q = new SquealVoice(ctx, bus, false), W = new NoiseVoice(ctx, bus, 'lowpass', 520, 0.6, 'highpass', 70, false), H = new NoiseVoice(ctx, bus, 'highpass', 2800, 0.7, undefined, undefined, false);
    const ids = ['zhiga', 'vesta', 'kamaz', 'sport']; E.forEach((V, i) => V.profile(engineProfile(VEH[ids[i]])));
    let pt = 0;
    for (let t = 0; t < 6; t += DT) {
      E.forEach((V, i) => V.update(t, { rpm: (t * 0.3 + i * 0.2) % 1, thr: 1, standing: false, vol: 0.05, pan: i / 2 - 0.75, dop: 1, hp: 100 }, t - pt));
      Si.forEach((S2, i) => S2.update(t, { mode: i ? 'yelp' : 'wail', ph: t, vol: 0.05, pan: 0, dop: 1, dist: 20 }));
      Q.update(t, 0.6, 0.5, 0.08, 0); W.update(t, 0.04); H.update(t, 0.03); pt = t;
    }
  }),
  // сирены по режимам на 20 м: вой, йелп, крякалка, «кря» мегафона
  sirens: () => render(9.5, (ctx, bus) => {
    const Si = new SirenVoice(ctx, bus, false), seq = [['wail', 4], ['yelp', 2], ['kryak', 2], ['quack', 1.5]], marks = []; let t0 = 0;
    for (const [m, d] of seq) { marks.push([m, t0]); for (let t = t0; t < t0 + d; t += DT) Si.update(t, { mode: m, ph: t - t0, vol: 0.11 / Math.pow(1 + 20 / 40, 1.2), pan: 0, dop: 1, dist: 20 }); t0 += d; }
    return { marks };
  }),
};
window.renderScene = (name) => SC[name]();
window.SCENES = Object.keys(SC);
window.ready = true;
