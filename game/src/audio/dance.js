/** Этап 10.1: песня танца. Файлы грузятся только когда нужны (fetch + decodeAudioData, кэш), играет одна песня - самого
 *  громкого танцора: свой танец - в полную силу, друг рядом - тише и в панораме по камере. Смена песни - наплывом. */
export class DanceMusic {
  constructor(ctx, out, urls, loops) {
    this.ctx = ctx; this.urls = urls; this.loops = loops || {}; this.buf = {}; this.wait = {};
    this.g = ctx.createGain(); this.g.gain.value = 0;
    this.pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    if (this.pan) { this.g.connect(this.pan); this.pan.connect(out); } else this.g.connect(out);
    this.key = null; this.cur = null; this.vol = -1;
  }
  load(key) {
    if (this.buf[key] || this.wait[key] || !this.urls[key]) return;
    this.wait[key] = true;
    fetch(this.urls[key]).then((r) => r.arrayBuffer()).then((a) => new Promise((ok, no) => this.ctx.decodeAudioData(a, ok, no)))
      .then((b) => { this.buf[key] = b; }).catch(() => {}).finally(() => { this.wait[key] = false; });
  }
  ready(key) { return !!this.buf[key]; }
  /** каждый кадр: key - какая песня (null - тишина), vol 0..1, pan -1..1 */
  update(key, vol, pan) {
    const c = this.ctx, t = c.currentTime;
    if (key && !this.buf[key]) { this.load(key); if (key !== this.key) key = this.key; } // ещё грузится - играет прежняя
    if (key !== this.key) {
      if (this.cur) { const o = this.cur; o.g.gain.setTargetAtTime(0, t, 0.12); try { o.s.stop(t + 0.8); } catch (e) {} this.cur = null; }
      this.key = key;
      if (key) {
        const s = c.createBufferSource(); s.buffer = this.buf[key]; s.loop = true;
        if (this.loops[key] && this.loops[key] < s.buffer.duration - 1) { s.loopStart = this.loops[key]; s.loopEnd = s.buffer.duration; }
        const g = c.createGain(); g.gain.value = 0; g.gain.setTargetAtTime(1, t, 0.15); s.connect(g); g.connect(this.g);
        s.start(t); this.cur = { s, g };
      }
    }
    vol = this.cur ? vol : 0;
    if (Math.abs(vol - this.vol) > 0.01) { this.vol = vol; this.g.gain.setTargetAtTime(vol, t, 0.2); }
    if (this.pan) this.pan.pan.setTargetAtTime(Math.max(-1, Math.min(1, pan || 0)), t, 0.1);
  }
  stop() { this.update(null, 0, 0); }
}
