// Snd - музыка меню и звуки (синтез)
// Этап 13: перенесено из game.js без изменений логики (tools/modules/split.mjs). Описание системы - docs/modules/.
import { P as PREF } from '../../core/prefs.js';
import { raceTrack } from '../oldmodes/extras.js';

/* ================= МУЗЫКА И ЗВУКИ (всё генерируется) ================= */
var STEP = 60 / 132 / 4;
function mf(m) { return 440 * Math.pow(2, (m - 69) / 12); }
var PROG = [[45, 'm'], [41, 'M'], [48, 'M'], [43, 'M'], [45, 'm'], [41, 'M'], [43, 'M'], [40, 'M']];
var MELODY = {
  4: [[0, 76, 6], [6, 74, 2], [8, 72, 4], [12, 71, 4]],
  5: [[0, 72, 6], [6, 74, 2], [8, 76, 8]],
  6: [[0, 79, 6], [6, 77, 2], [8, 76, 4], [12, 74, 4]],
  7: [[0, 71, 4], [4, 76, 4], [8, 80, 8]]
};
var KICK = { 0: 1, 3: 0.55, 6: 0.75, 8: 1, 11: 0.55, 14: 0.7 };
var ARP = [0, 1, 2, 1, 0, 1, 2, 3, 0, 1, 2, 1, 0, 2, 1, 3];
export var Snd = {
  ctx: null, on: true, master: null, music: null, sfx: null, rev: null, noise: null,
  timer: null, next: 0, step: 0, bars: 0, intense: false, lastCoin: 0,
  init: function () {
    if (this.ctx) return;
    var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    var c = this.ctx = new AC();
    var comp = c.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4; comp.connect(c.destination);
    this.master = c.createGain(); this.master.gain.value = this.on ? 0.85 : 0; this.master.connect(comp);
    // этап 4.2: в замедлении музыка и машины глохнут (фильтр между громкостями и мастером), «вжух» идёт мимо фильтра
    this.lp = c.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 20000; this.lp.Q.value = 0.5; this.lp.connect(this.master);
    this.dry = c.createGain(); this.dry.gain.value = PREF.sfx * 0.7; this.dry.connect(this.master);
    this.uMusic = c.createGain(); this.uMusic.connect(this.lp); this.uSfx = c.createGain(); this.uSfx.connect(this.lp);
    this.music = c.createGain(); this.music.gain.value = 0.55; this.music.connect(this.uMusic);
    this.sfx = c.createGain(); this.sfx.gain.value = 0.7; this.sfx.connect(this.uSfx);
    this.uMusic.gain.value = PREF.music; this.uSfx.gain.value = PREF.sfx;
    var len = Math.floor(c.sampleRate * 2.4), ir = c.createBuffer(2, len, c.sampleRate);
    for (var ch = 0; ch < 2; ch++) { var d = ir.getChannelData(ch); for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
    this.rev = c.createConvolver(); this.rev.buffer = ir;
    var rg = c.createGain(); rg.gain.value = 0.4; this.rev.connect(rg); rg.connect(this.music);
    var nb = c.createBuffer(1, c.sampleRate, c.sampleRate), nd = nb.getChannelData(0);
    for (var j = 0; j < nd.length; j++) nd[j] = Math.random() * 2 - 1;
    this.noise = nb;
  },
  start: function () {
    this.init(); if (!this.ctx) return;
    if (this.ctx.state === 'suspended') this.ctx.resume();
    if (!this.timer) {
      var self = this; this.next = this.ctx.currentTime + 0.1; this.step = 0; this.bars = 0;
      this.timer = setInterval(function () { self.schedule(); }, 25);
    }
  },
  applyVol: function () {
    if (this.ctx) { this.uMusic.gain.setTargetAtTime(PREF.music, this.ctx.currentTime, 0.05); this.uSfx.gain.setTargetAtTime(PREF.sfx, this.ctx.currentTime, 0.05); this.dry.gain.setTargetAtTime(PREF.sfx * 0.7, this.ctx.currentTime, 0.05); }
    if (raceTrack.el && raceTrack.playing) raceTrack.el.volume = 0.9 * PREF.music;
  },
  duck: function (on) { if (this.ctx) this.sfx.gain.setTargetAtTime(on ? 0 : 0.7, this.ctx.currentTime, 0.05); },
  toggle: function () {
    this.on = !this.on;
    if (this.ctx) this.master.gain.setTargetAtTime(this.on ? 0.85 : 0, this.ctx.currentTime, 0.05);
    return this.on;
  },
  schedule: function () {
    var c = this.ctx; if (!c || c.state !== 'running') return;
    if (this.next < c.currentTime - 0.1) this.next = c.currentTime + 0.05;
    while (this.next < c.currentTime + 0.15) { this.play(this.step, this.next); this.next += STEP; this.step = (this.step + 1) % 128; }
  },
  tone: function (type, freq, t, dur, gain, cut, dest, att, detune, send) {
    var c = this.ctx, o = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter();
    o.type = type; o.frequency.value = freq; if (detune) o.detune.value = detune;
    f.type = 'lowpass'; f.frequency.value = cut || 18000; att = att || 0.005;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + att);
    g.gain.setValueAtTime(gain, t + Math.max(att, dur * 0.6)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(f); f.connect(g); g.connect(dest || this.music); if (send) g.connect(this.rev);
    o.start(t); o.stop(t + dur + 0.05);
  },
  nz: function (t, dur, gain, ftype, ff, dest, send) {
    var c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noise; f.type = ftype; f.frequency.value = ff;
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f); f.connect(g); g.connect(dest || this.music); if (send) g.connect(this.rev);
    s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
  },
  taiko: function (t, v, dest) {
    var c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.25);
    g.gain.setValueAtTime(0.95 * v, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
    o.connect(g); g.connect(dest || this.music); o.start(t); o.stop(t + 0.55);
    this.nz(t, 0.07, 0.25 * v, 'lowpass', 900, dest);
  },
  tom: function (t, f0) {
    var c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f0 * 0.55, t + 0.2);
    g.gain.setValueAtTime(0.6, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
    o.connect(g); g.connect(this.music); g.connect(this.rev); o.start(t); o.stop(t + 0.32);
  },
  play: function (step, t) {
    var bar = Math.floor(step / 16), s = step % 16, ch = PROG[bar];
    var root = ch[0], n = [root, root + (ch[1] === 'm' ? 3 : 4), root + 7];
    if (s === 0) this.bars++;
    var big = this.bars > 4, hot = this.intense;
    if (s === 0) {
      for (var i = 0; i < 3; i++) {
        this.tone('sawtooth', mf(n[i] + 12), t, STEP * 16, 0.035, hot ? 2600 : 1500, null, 0.35, -8, true);
        this.tone('sawtooth', mf(n[i] + 12), t, STEP * 16, 0.035, hot ? 2600 : 1500, null, 0.35, 8, true);
      }
      this.tone('sawtooth', mf(root + 24), t, STEP * 16, 0.02, 2000, null, 0.5, 0, true);
    }
    if (s % 2 === 0) this.tone('sawtooth', mf(s % 4 === 2 ? root + 12 : root), t, STEP * 1.7, 0.16, hot ? 900 : 600, null, 0.004);
    if (KICK[s]) this.taiko(t, KICK[s]);
    if (s === 4 || s === 12) { this.nz(t, 0.2, 0.32, 'highpass', 1800, null, true); this.tone('triangle', 190, t, 0.1, 0.14); }
    if (s % 2 === 1 || hot) this.nz(t, 0.04, hot ? 0.09 : 0.06, 'highpass', 8000);
    if (bar === 7 && s >= 12) this.tom(t, [220, 180, 150, 120][s - 12]);
    if (s === 0 && bar === 0) this.nz(t, 1.4, 0.18, 'highpass', 5000, null, true);
    if (this.bars > 2) {
      var an = [n[0] + 12, n[1] + 12, n[2] + 12, n[0] + 24][ARP[s]];
      this.tone('square', mf(an + 12), t, STEP * 0.8, 0.028, hot ? 4000 : 2400, null, 0.003, 0, true);
    }
    if (big && MELODY[bar]) {
      var mel = MELODY[bar];
      for (var k = 0; k < mel.length; k++) if (mel[k][0] === s) {
        var d = mel[k][2] * STEP;
        this.tone('sawtooth', mf(mel[k][1]), t, d, 0.06, 2200, null, 0.03, -6, true);
        this.tone('square', mf(mel[k][1]), t, d, 0.03, 1800, null, 0.03, 6, true);
        this.tone('sawtooth', mf(mel[k][1] - 12), t, d, 0.04, 1500, null, 0.03, 0, true);
      }
    }
  },
  ok: function () { return this.ctx && this.ctx.state === 'running'; },
  coin: function () {
    if (!this.ok()) return; var t = this.ctx.currentTime; if (t - this.lastCoin < 0.04) return; this.lastCoin = t;
    this.tone('triangle', 1318, t, 0.07, 0.09, 8000, this.sfx); this.tone('triangle', 1976, t + 0.05, 0.12, 0.07, 8000, this.sfx);
  },
  jump: function () { if (!this.ok()) return; var c = this.ctx, t = c.currentTime, o = c.createOscillator(), g = c.createGain(); o.type = 'square'; o.frequency.setValueAtTime(300, t); o.frequency.exponentialRampToValueAtTime(700, t + 0.12); g.gain.setValueAtTime(0.06, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.15); o.connect(g); g.connect(this.sfx); o.start(t); o.stop(t + 0.16); },
  whoosh: function () { if (!this.ok()) return; this.nz(this.ctx.currentTime, 0.12, 0.12, 'bandpass', 1500, this.sfx); },
  /* замедление (этап 4.2): k - скорость времени; фильтр глушит всё, кроме «вжуха» на входе и выходе */
  slowFx: function (k) { if (!this.lp) return; var f = k >= 0.999 ? 20000 : Math.max(420, 20000 * Math.pow(k, 2.6)); this.lp.frequency.setTargetAtTime(f, this.ctx.currentTime, 0.05); },
  slowSwoosh: function (inn) {
    if (!this.ok()) return; var c = this.ctx, t = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), d = inn ? 0.55 : 0.4;
    s.buffer = this.noise; f.type = 'bandpass'; f.Q.value = 1.3; f.frequency.setValueAtTime(inn ? 3200 : 350, t); f.frequency.exponentialRampToValueAtTime(inn ? 280 : 2600, t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(inn ? 0.34 : 0.2, t + d * 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    s.connect(f); f.connect(g); g.connect(this.dry); s.start(t, Math.random() * 0.4); s.stop(t + d + 0.05);
    if (inn) this.tone('sine', 52, t, 0.55, 0.3, 400, this.dry, 0.01);
  },
  power: function () { if (!this.ok()) return; var t = this.ctx.currentTime, ns = [72, 76, 79, 84, 88, 91]; for (var i = 0; i < ns.length; i++) this.tone('square', mf(ns[i]), t + i * 0.05, 0.14, 0.07, 6000, this.sfx, 0.003, 0, true); },
  hit: function () { if (!this.ok()) return; var t = this.ctx.currentTime; this.taiko(t, 1, this.sfx); this.tone('sawtooth', 110, t, 0.35, 0.18, 800, this.sfx); this.nz(t, 0.25, 0.4, 'lowpass', 2000, this.sfx); },
  smash: function () { if (!this.ok()) return; var t = this.ctx.currentTime; this.taiko(t, 0.8, this.sfx); this.nz(t, 0.15, 0.3, 'bandpass', 1200, this.sfx); },
  steal: function () { if (!this.ok()) return; var t = this.ctx.currentTime, ns = [76, 72, 67]; for (var i = 0; i < 3; i++) this.tone('square', mf(ns[i]), t + i * 0.07, 0.08, 0.06, 4000, this.sfx); },
  horn: function () { if (!this.ok()) return; var t = this.ctx.currentTime; this.tone('square', 415, t, 0.16, 0.12, 2500, this.sfx); this.tone('square', 523, t, 0.16, 0.08, 2500, this.sfx); this.tone('square', 415, t + 0.22, 0.28, 0.12, 2500, this.sfx); this.tone('square', 523, t + 0.22, 0.28, 0.08, 2500, this.sfx); },
  crash: function () { if (!this.ok()) return; var t = this.ctx.currentTime; this.taiko(t, 1, this.sfx); this.nz(t, 0.6, 0.5, 'lowpass', 3000, this.sfx); this.nz(t + 0.05, 0.4, 0.3, 'highpass', 4000, this.sfx); },
  land: function () { if (!this.ok()) return; this.taiko(this.ctx.currentTime, 0.35, this.sfx); },
  honk: function () { if (!this.ok()) return; var t = this.ctx.currentTime; this.tone('sawtooth', 147, t, 0.7, 0.16, 900, this.sfx); this.tone('sawtooth', 175, t, 0.7, 0.12, 900, this.sfx); },
  rustle: function () { if (!this.ok()) return; var t = this.ctx.currentTime; for (var i = 0; i < 6; i++) this.nz(t + i * 0.07, 0.12, 0.25, 'highpass', 3000 + i * 500, this.sfx); },
  freeze: function () { if (!this.ok()) return; var t = this.ctx.currentTime, ns = [96, 91, 88, 84, 79]; for (var i = 0; i < ns.length; i++) this.tone('triangle', mf(ns[i]), t + i * 0.05, 0.3, 0.07, 9000, this.sfx, 0.002, 0, true); this.nz(t, 0.5, 0.2, 'highpass', 6000, this.sfx); },
  die: function () {
    if (!this.ok()) return; var c = this.ctx, t = c.currentTime, o = c.createOscillator(), g = c.createGain();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(320, t); o.frequency.exponentialRampToValueAtTime(50, t + 0.9);
    g.gain.setValueAtTime(0.2, t); g.gain.exponentialRampToValueAtTime(0.001, t + 1);
    o.connect(g); g.connect(this.sfx); o.start(t); o.stop(t + 1.05);
  }
};

/* исполняемый код (по порядку исходного game.js; зовёт точка сборки) */
export function init() {
document.addEventListener('visibilitychange', function () {
  if (!Snd.ctx) return;
  if (document.hidden) Snd.ctx.suspend(); else Snd.ctx.resume();
});
}
