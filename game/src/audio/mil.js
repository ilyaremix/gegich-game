// Этап 15: звук военной техники синтезом (без файлов) - слои поверх мотора EngineVoice:
//   танк - лязг гусениц (щелчки траков по скорости, дребезг), вой привода башни, скрип при развороте на месте;
//   вертолёт - хлопки лопастей («вап-вап», частота прохода лопасти 5 x 4 об/с), свист турбин ТВ3-117;
//   самолёт - рёв реактивной струи (низ по газу) и свист компрессора.
// Доплер (dop) двигает частоты, panning - по камере (spatial из cars.js), muffle 0..1 - «в кабине тише и глуше» (фильтр низких).
// Время везде явное (ctx.currentTime), молчащий голос отключается от выхода.
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

export class MilVoice {
  constructor(ctx, dest, noise) {
    const c = this.ctx = ctx; this.dest = dest; this.noise = noise; this.kind = null; this.on = false;
    this.out = c.createGain(); this.out.gain.value = 0;
    this.lp = c.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 18000; this.lp.Q.value = 0.5;
    this.pan = c.createStereoPanner ? c.createStereoPanner() : null;
    this.out.connect(this.lp); if (this.pan) { this.lp.connect(this.pan); this.last = this.pan; } else this.last = this.lp;
    // шум (общий источник) -> два фильтра: «тело» и «верх»
    this.ns = c.createBufferSource(); this.ns.buffer = noise; this.ns.loop = true;
    this.f1 = c.createBiquadFilter(); this.f1.type = 'bandpass'; this.g1 = c.createGain(); this.g1.gain.value = 0;
    this.f2 = c.createBiquadFilter(); this.f2.type = 'bandpass'; this.g2 = c.createGain(); this.g2.gain.value = 0;
    this.ns.connect(this.f1); this.f1.connect(this.g1); this.g1.connect(this.out);
    this.ns.connect(this.f2); this.f2.connect(this.g2); this.g2.connect(this.out);
    // модуляция «тела» (хлопки лопастей): LFO -> глубина -> усиление g1
    this.lfo = c.createOscillator(); this.lfo.type = 'sawtooth'; this.lfo.frequency.value = 20; this.lfoG = c.createGain(); this.lfoG.gain.value = 0;
    this.lfo.connect(this.lfoG); this.lfoG.connect(this.g1.gain);
    // тон (свист турбины / вой привода башни)
    this.o = c.createOscillator(); this.o.type = 'sine'; this.og = c.createGain(); this.og.gain.value = 0; this.o.connect(this.og); this.og.connect(this.out);
    this.o2 = c.createOscillator(); this.o2.type = 'triangle'; this.og2 = c.createGain(); this.og2.gain.value = 0; this.o2.connect(this.og2); this.og2.connect(this.out);
    const t = c.currentTime; this.ns.start(t, Math.random()); this.lfo.start(t); this.o.start(t); this.o2.start(t);
    this.nextClank = 0; this.live = false;
  }
  setKind(k) {
    if (this.kind === k) return; this.kind = k; const t = this.ctx.currentTime;
    if (k === 'tank') { this.f1.frequency.setValueAtTime(1500, t); this.f1.Q.value = 0.9; this.f2.frequency.setValueAtTime(3400, t); this.f2.Q.value = 2.5; this.o.type = 'sawtooth'; this.lfoG.gain.setValueAtTime(0, t); }
    else if (k === 'heli') { this.f1.frequency.setValueAtTime(260, t); this.f1.Q.value = 0.7; this.f2.frequency.setValueAtTime(5200, t); this.f2.Q.value = 3; this.o.type = 'sine'; }
    else { this.f1.frequency.setValueAtTime(420, t); this.f1.Q.value = 0.45; this.f2.frequency.setValueAtTime(4200, t); this.f2.Q.value = 1.6; this.o.type = 'sine'; }
  }
  /** s: { kind, sp (м/с), rpm 0..1, thr 0..1, turW (рад/с башни), w (рад/с разворота), vol, pan, dop, muffle 0..1 } */
  update(t, s) {
    this.setKind(s.kind); const k = 0.05, dop = s.dop || 1, v = s.vol || 0;
    if (v < 0.0005) { if (this.live) { this.out.gain.setTargetAtTime(0, t, 0.08); if (t > (this.offAt || 0)) { this.out.disconnect(); this.live = false; } } else return; }
    else { if (!this.live) { this.last.connect(this.dest); this.live = true; } this.offAt = t + 0.6; this.out.gain.setTargetAtTime(v, t, k); }
    if (this.pan) this.pan.pan.setTargetAtTime(clamp(s.pan || 0, -1, 1), t, k);
    this.lp.frequency.setTargetAtTime(18000 - 17000 * clamp(s.muffle || 0, 0, 1), t, 0.1);
    if (s.kind === 'tank') {
      const sp = Math.abs(s.sp || 0), mv = clamp(sp / 14, 0, 1), piv = clamp(Math.abs(s.w || 0) / 0.9, 0, 1) * (1 - mv);
      this.g1.gain.setTargetAtTime(0.32 * mv + 0.18 * piv, t, k); this.f1.frequency.setTargetAtTime((900 + 900 * mv) * dop, t, k);   // дребезг ленты
      this.g2.gain.setTargetAtTime(0.1 * piv, t, k);                                                                                       // скрип на развороте
      const tw = clamp(Math.abs(s.turW || 0) / 1.1, 0, 1); this.o.frequency.setTargetAtTime((150 + 140 * tw) * dop, t, k); this.og.gain.setTargetAtTime(0.05 * tw, t, 0.04); // привод башни
      this.og2.gain.setTargetAtTime(0, t, k);
      // щелчки траков: чем быстрее - тем чаще, со случайностью (лента «звенит», а не тикает ровно)
      if ((sp > 0.4 || piv > 0.2) && t >= this.nextClank) {
        const rate = 3 + sp * 2.1 + piv * 6; this.nextClank = t + (0.6 + Math.random() * 0.8) / rate;
        this.click(t, (0.22 + 0.25 * mv) * (1 - 0.5 * (s.muffle || 0)), (2200 + Math.random() * 1600) * dop);
      }
    } else if (s.kind === 'heli') {
      const r = clamp(s.rpm || 0, 0, 1), bf = 20 * r * dop; this.lfo.frequency.setTargetAtTime(Math.max(0.5, bf), t, 0.1);
      this.g1.gain.setTargetAtTime(0.55 * r * r, t, k); this.lfoG.gain.setTargetAtTime(0.5 * r * r, t, k); this.f1.frequency.setTargetAtTime((180 + 160 * r) * dop, t, k);
      this.g2.gain.setTargetAtTime(0.05 * r, t, k); this.f2.frequency.setTargetAtTime(4800 * dop, t, k);
      this.o.frequency.setTargetAtTime((2400 + 900 * r) * dop, t, k); this.og.gain.setTargetAtTime(0.018 * r, t, k);
      this.o2.frequency.setTargetAtTime((1100 + 400 * r) * dop, t, k); this.og2.gain.setTargetAtTime(0.01 * r, t, k);
    } else {
      const r = clamp(s.rpm || 0, 0, 1), th = clamp(s.thr || 0, 0, 1);
      this.g1.gain.setTargetAtTime(0.25 + 0.6 * th, t, k); this.f1.frequency.setTargetAtTime((260 + 900 * th) * dop, t, k);     // рёв струи
      this.g2.gain.setTargetAtTime(0.06 + 0.1 * r, t, k); this.f2.frequency.setTargetAtTime((3000 + 2600 * r) * dop, t, k);      // свист
      this.o.frequency.setTargetAtTime((900 + 1500 * r) * dop, t, k); this.og.gain.setTargetAtTime(0.02 * r, t, k);
      this.og2.gain.setTargetAtTime(0, t, k); this.lfoG.gain.setTargetAtTime(0, t, k);
    }
  }
  /** один щелчок трака: короткий металлический удар */
  click(t, vol, f) {
    const c = this.ctx, s = c.createBufferSource(); s.buffer = this.noise; const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = 6;
    const g = c.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0005, t + 0.05);
    s.connect(bp); bp.connect(g); g.connect(this.out); s.start(t, Math.random() * 0.5); s.stop(t + 0.07);
  }
  stop(t) { this.out.gain.setTargetAtTime(0, t, 0.05); try { this.ns.stop(t + 0.3); this.lfo.stop(t + 0.3); this.o.stop(t + 0.3); this.o2.stop(t + 0.3); } catch (e) { /* уже */ } }
}
