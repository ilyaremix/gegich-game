// Песочница (этап 8): звуки оружия синтезом Web Audio (файлов нет). Выстрел = резкий щелчок (высокий шум) + тело
// (полосовой шум) + удар низом (синус со спадом частоты) + хвост в отражении от домов (задержка с фильтром).
// У каждого ствола своя смесь: Desert Eagle - тяжёлый «бах» с длинным хвостом, АК - сухой короткий треск,
// дробовик - глухой мощный удар и «клац-клац» помпы, РПГ - хлопок и шипение двигателя, взрыв - гул и треск обломков.
// Удары: кулак - глухой шлепок, нож - свист и вжик. Время везде явное (ctx.currentTime).

const MIX = {
  deagle: { crack: 0.55, crackF: 4200, body: 0.85, bodyF: 900, bodyQ: 0.8, low: 0.8, lowF: 95, dur: 0.22, tail: 0.5, tailT: 0.9 },
  ak: { crack: 0.5, crackF: 5200, body: 0.6, bodyF: 1400, bodyQ: 1.1, low: 0.45, lowF: 120, dur: 0.11, tail: 0.32, tailT: 0.5 },
  shotgun: { crack: 0.45, crackF: 3200, body: 0.95, bodyF: 600, bodyQ: 0.6, low: 1, lowF: 70, dur: 0.3, tail: 0.6, tailT: 1.1 },
  pistol: { crack: 0.45, crackF: 4600, body: 0.5, bodyF: 1300, bodyQ: 1, low: 0.35, lowF: 130, dur: 0.12, tail: 0.3, tailT: 0.5 },
  rifle: { crack: 0.45, crackF: 5000, body: 0.55, bodyF: 1500, bodyQ: 1.1, low: 0.4, lowF: 125, dur: 0.1, tail: 0.28, tailT: 0.45 },
};

export class GunAudio {
  /** ctx - AudioContext, out - узел громкости эффектов, noise - буфер белого шума (1 с) */
  constructor(ctx, out, noise) {
    this.ctx = ctx; this.out = out; this.noise = noise;
    // общий «город»: задержка с фильтром и затуханием - эхо от домов
    const d = this.echo = ctx.createDelay(1); d.delayTime.value = 0.13;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1800;
    const fb = ctx.createGain(); fb.gain.value = 0.38; const wet = this.wet = ctx.createGain(); wet.gain.value = 0.55;
    d.connect(f); f.connect(fb); fb.connect(d); f.connect(wet); wet.connect(out);
  }
  _pan(p) { const c = this.ctx; if (c.createStereoPanner) { const s = c.createStereoPanner(); s.pan.value = Math.max(-1, Math.min(1, p || 0)); s.connect(this.out); return s; } return this.out; }
  _nz(t, dur, vol, type, f, q, dst, rate) {
    const c = this.ctx, s = c.createBufferSource(); s.buffer = this.noise; s.playbackRate.value = rate || 1;
    const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q || 0.7;
    const g = c.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    s.connect(fl); fl.connect(g); g.connect(dst); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
    return g;
  }
  _tone(t, f0, f1, dur, vol, type, dst) {
    const c = this.ctx, o = c.createOscillator(); o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    const g = c.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(g); g.connect(dst); o.start(t); o.stop(t + dur + 0.02);
  }
  /** выстрел: kind - deagle|ak|shotgun|pistol|rifle, vol 0..1 (по расстоянию), pan -1..1 */
  shot(kind, vol, pan) {
    const M = MIX[kind] || MIX.pistol, c = this.ctx, t = c.currentTime, v = vol === undefined ? 1 : vol; if (v < 0.02) return;
    const dst = this._pan(pan), far = 1 - Math.min(1, v * 1.4); // вдали меньше щелчка, больше хвоста
    this._nz(t, 0.025, M.crack * v * (1 - far * 0.8), 'highpass', M.crackF, 0.7, dst, 1.4);
    this._nz(t, M.dur, M.body * v, 'bandpass', M.bodyF * (1 - far * 0.4), M.bodyQ, dst);
    this._tone(t, M.lowF * 2.2, M.lowF * 0.6, M.dur * 1.6, M.low * v, 'sine', dst);
    const tg = this._nz(t + 0.01, M.tailT, M.tail * v * (0.6 + far), 'lowpass', 1400, 0.5, this.echo);
    void tg;
  }
  pump(vol) { const t = this.ctx.currentTime + 0.18, v = vol || 1, d = this._pan(0); this._nz(t, 0.05, 0.35 * v, 'bandpass', 2600, 3, d); this._nz(t + 0.16, 0.06, 0.4 * v, 'bandpass', 1900, 3, d); this._tone(t + 0.16, 700, 300, 0.05, 0.08 * v, 'square', d); }
  reload(kind, dur) {
    const c = this.ctx, t = c.currentTime, d = this._pan(0.2);
    const clk = (at, f, v) => { this._nz(t + at, 0.04, v, 'bandpass', f, 4, d); this._tone(t + at, f * 0.5, f * 0.3, 0.03, v * 0.25, 'square', d); };
    if (kind === 'shotgun') { const n = 4; for (let i = 0; i < n; i++) clk(0.25 + i * (dur - 0.6) / n, 2200, 0.25); clk(dur - 0.25, 1600, 0.35); clk(dur - 0.1, 2100, 0.35); return; }
    if (kind === 'rpg') { clk(0.4, 900, 0.3); this._nz(t + 0.5, 0.5, 0.12, 'bandpass', 600, 1, d); clk(dur - 0.3, 1400, 0.4); return; }
    clk(0.15, 1800, 0.3); this._nz(t + 0.18, 0.08, 0.1, 'highpass', 3000, 1, d); // магазин вышел
    clk(dur * 0.62, 1400, 0.38); // магазин вошёл
    clk(dur - 0.12, 2600, 0.4); // затвор
  }
  empty() { const t = this.ctx.currentTime; this._nz(t, 0.03, 0.25, 'bandpass', 3500, 5, this._pan(0)); }
  draw(kind) { const t = this.ctx.currentTime, d = this._pan(0.1); this._nz(t, 0.12, 0.12, 'bandpass', kind === 'knife' ? 5000 : 1500, 2, d); if (kind !== 'fist') this._nz(t + 0.1, 0.04, 0.2, 'bandpass', 2200, 5, d); }
  /** удар: punch|punchH|kick|slash|slashH, hit - попал */
  swing(kind, hit, vol) {
    const c = this.ctx, t = c.currentTime, v = vol || 1, d = this._pan(0);
    const blade = kind.indexOf('slash') === 0;
    this._nz(t, blade ? 0.18 : 0.14, (blade ? 0.22 : 0.14) * v, 'bandpass', blade ? 3800 : 900, blade ? 2 : 1.2, d, blade ? 1.6 : 0.8); // свист
    if (!hit) return;
    const h = t + 0.02, heavy = kind === 'punchH' || kind === 'kick' || kind === 'slashH';
    if (blade) { this._nz(h, 0.09, 0.35 * v, 'highpass', 2500, 1, d); this._nz(h, 0.12, 0.28 * v, 'bandpass', 700, 1, d); }
    else { this._nz(h, 0.06, (heavy ? 0.7 : 0.5) * v, 'lowpass', heavy ? 700 : 1100, 1, d); this._tone(h, heavy ? 160 : 210, 60, heavy ? 0.16 : 0.1, (heavy ? 0.55 : 0.4) * v, 'sine', d); }
  }
  /** ракета: хлопок пуска и шипение двигателя */
  rocket(vol) {
    const t = this.ctx.currentTime, v = vol || 1, d = this._pan(0);
    this._nz(t, 0.18, 0.7 * v, 'lowpass', 1200, 0.8, d); this._tone(t, 180, 60, 0.25, 0.6 * v, 'sine', d);
    this._nz(t + 0.05, 1.1, 0.25 * v, 'bandpass', 2400, 0.6, d, 1.3);
    this._nz(t + 0.02, 0.9, 0.3 * v, 'lowpass', 800, 0.5, this.echo);
  }
  /** взрыв: гул, треск, обломки, эхо */
  boom(vol, pan) {
    const t = this.ctx.currentTime, v = vol || 1, d = this._pan(pan);
    this._nz(t, 0.06, 0.8 * v, 'highpass', 2500, 0.7, d);
    this._nz(t, 1.6, 1.0 * v, 'lowpass', 420, 0.7, d, 0.7);
    this._tone(t, 90, 28, 1.2, 0.9 * v, 'sine', d);
    this._nz(t + 0.03, 0.6, 0.35 * v, 'bandpass', 1800, 0.8, d);
    for (let i = 0; i < 6; i++) this._nz(t + 0.25 + Math.random() * 0.9, 0.05, 0.12 * v * Math.random(), 'bandpass', 2500 + Math.random() * 3000, 3, d); // обломки
    this._nz(t + 0.05, 2.2, 0.6 * v, 'lowpass', 500, 0.5, this.echo);
  }
  /** пуля прошла рядом / рикошет / попадание в тело */
  whiz(vol) { const t = this.ctx.currentTime; this._tone(t, 3200, 900, 0.12, 0.06 * (vol || 1), 'sine', this._pan((Math.random() - 0.5) * 1.5)); this._nz(t, 0.1, 0.08 * (vol || 1), 'bandpass', 5000, 2, this._pan(0)); }
  ric(vol) { const t = this.ctx.currentTime; this._tone(t, 2600 + Math.random() * 1500, 1200, 0.22, 0.05 * (vol || 1), 'triangle', this._pan((Math.random() - 0.5))); this._nz(t, 0.03, 0.15 * (vol || 1), 'highpass', 3500, 1, this._pan(0)); }
  flesh(vol) { const t = this.ctx.currentTime, d = this._pan(0); this._nz(t, 0.07, 0.35 * (vol || 1), 'lowpass', 900, 1, d); this._tone(t, 140, 70, 0.08, 0.25 * (vol || 1), 'sine', d); }
  casing() { const t = this.ctx.currentTime + 0.35 + Math.random() * 0.15; for (let i = 0; i < 3; i++) this._tone(t + i * 0.07, 5200 + Math.random() * 900, 4800, 0.05, 0.025 / (i + 1), 'triangle', this._pan(0.3)); }
}
