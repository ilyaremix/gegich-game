// звук машин в смене, отсчёт, запуск режимов, клавиши
// Этап 13: перенесено из game.js без изменений логики (tools/modules/split.mjs). Описание системы - docs/modules/.
import * as QL from '../../core/quality.js';
import { P as PREF } from '../../core/prefs.js';
import { GEARS } from '../../vehicles/drive.js';
import { EngineVoice, SirenVoice, SquealVoice, NoiseVoice, starter, engineInput, engineProfile, spatial } from '../../audio/cars.js';
import { voiceUrl, voicePlay, voiceFx } from '../../audio/voices.js';
import { Snd } from '../audio/snd.js';
import { $, clamp, pick } from '../state.js';
import { NET } from '../net/transport.js';
import { goFullscreen, netReset } from '../net/lobby.js';
import { Game } from './game.js';
import { updSnd } from '../ui/input.js';
import { RACE_PK, TASKS_WIN } from '../vehicles/vcmodel.js';
import { RACE } from './race.js';
import { raceBuyUlt, raceTrack, raceUltMenu, raceUseItem } from '../oldmodes/extras.js';
import { VSPEC, race3Key } from '../play/race3.js';
import { UI } from '../play/citycops.js';
import { PAUSE, pauseClose, pauseToggle } from '../boot/boot.js';
import { milSound } from '../sbx/milbots.js';
import { hyp } from '../../core/fmath.js'; // 14: быстрый корень вместо Math.hypot


/* ---------- звук гонки ---------- */
/* ---------- звук гонки (этап 3.4): моторы, коробка, шины, ветер, нитро, сирены - синтез в src/audio/cars.js ---------- */
export var RA = {
  on: false, pk: 1, // pk - высота моторов и сирен (в замедлении ниже)
  start: function () {
    Snd.start(); if (!Snd.ctx || this.on) return; var c = Snd.ctx, i; this.on = true;
    var bus = this.bus = c.createGain(); bus.gain.value = 1; bus.connect(Snd.sfx);
    var low = QL.Q.id === 'low'; // на слабых телефонах голосов меньше
    this.eng = []; for (i = 0; i < (low ? 2 : 4); i++) this.eng.push(new EngineVoice(c, bus));
    this.sir = []; for (i = 0; i < (low ? 1 : 2); i++) this.sir.push(new SirenVoice(c, bus));
    this.sq = new SquealVoice(c, bus);
    this.wind = new NoiseVoice(c, bus, 'lowpass', 520, 0.6, 'highpass', 70);
    this.hiss = new NoiseVoice(c, bus, 'highpass', 2800, 0.7);
    this.lastU = c.currentTime; this.ign = 0; this.music = 0.28; this.nWas = false; this.thT = 0;
    Snd.music.gain.setTargetAtTime(0.28, c.currentTime, 0.4);
  },
  /* заводка на старте: Жига схватывает со второго раза, патрульные - с первого */
  ignite: function (car) {
    if (!this.on || !Snd.ctx || !car) return; var c = Snd.ctx; // контекст может ещё просыпаться (resume) - расписание сыграет после
    this.ign = starter(c, this.bus, c.currentTime + 0.2, car.role === 'gegich' ? 2 : 1, 0.05); this.eng[0].mute = true;
  },
  stop: function () {
    if (!this.on) return; this.on = false; var c = Snd.ctx, t = c.currentTime, bus = this.bus;
    this.eng.concat(this.sir, [this.sq, this.wind, this.hiss]).forEach(function (v) { v.stop(t); });
    setTimeout(function () { try { bus.disconnect(); } catch (e) { /* уже */ } }, 900);
    Snd.music.gain.setTargetAtTime(0.55, t, 0.4);
    try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) { /* нет синтеза речи */ }
  },
  /* мотор одной машины: обороты в передаче - как в коробке (gearAcc), у машин по сети и трафика - по скорости */
  drive: function (V, car, t, dt, vol, pan, dop) {
    var S = car.spec || car.spec0 || VSPEC.zhiga, I = engineInput(car, S, GEARS); V.profile(engineProfile(S));
    if (car._sg !== undefined && I.g > car._sg && vol > 0.004 && V.car === car) V.shift(t, vol);
    car._sg = I.g; V.car = car; I.vol = vol; I.pan = pan; I.dop = dop;
    if (V.update(t, I, dt)) car.popT = 0.08; // хлопок в выхлоп - вспышка у глушителя (placeModels)
  },
  update: function (R) {
    if (!this.on || !Snd.ok()) return;
    var c = Snd.ctx, t = c.currentTime, dt = t - this.lastU; if (dt < 1 / 40) return; this.lastU = t;
    var self = this, me = R.me, e = R.cam.matrixWorld.elements, rl = hyp(e[0], e[2]) || 1, rx = e[0] / rl, rz = e[2] / rl;
    var L = { x: me.x, z: me.z, vx: me.foot ? 0 : me.vx, vz: me.foot ? 0 : me.vz }, end = R.ended, i;
    // свой мотор (после заводки)
    if (this.ign && t >= this.ign) { this.ign = 0; this.eng[0].mute = false; this.eng[0].flare(0.5); }
    if (me.mv && !end) milSound(this, R, t, dt); else this.drive(this.eng[0], me, t, dt, end || me.foot || me.sunk ? 0 : 0.065, 0, this.pk); // 10.3: свой мотор техники
    // чужие моторы: ближайшие машины гонки и одна из потока - громкость по расстоянию, панорама, Доплер
    var cand = [];
    R.list.forEach(function (o) { if (o === me || o.foot || !o.M || o.sunk) return; var sp = spatial(L, o, rx, rz); if (sp.gain > 0.02) cand.push({ c: o, sp: sp, v: 0.07 * sp.gain }); });
    var tb = null, td = 70; R.traffic.forEach(function (T) { if (T.stolen || T.wreck > 0) return; var d = Math.abs(T.x - me.x) + Math.abs(T.z - me.z); if (d < td) { td = d; tb = T; } });
    if (tb) {
      var tc = tb._snd || (tb._snd = { traf: true, thr: 0.35, hp: 100, spec: VSPEC[tb.m.userData.type] || VSPEC.zhiga });
      tc.x = tb.x; tc.z = tb.z; tc.vx = tb.vx; tc.vz = tb.vz; tc.vF = hyp(tb.vx, tb.vz); tc.thr = tc.vF > 1 ? 0.35 : 0;
      var ts = spatial(L, tc, rx, rz); cand.push({ c: tc, sp: ts, v: 0.045 * ts.gain });
    }
    cand.sort(function (a, b) { return b.v - a.v; });
    for (i = 1; i < this.eng.length; i++) { var q = cand[i - 1]; if (q) this.drive(this.eng[i], q.c, t, dt, end ? 0 : q.v, q.sp.pan, q.sp.dop * this.pk); else this.eng[i].update(t, { rpm: 0, thr: 0, standing: true, vol: 0, hp: 100 }, dt); }
    // сирены: ближайшие патрульные; вой или быстрый «йелп» по экипажу, рядом - крякалка; после мегафона - «кря» как раньше
    var cops = [];
    R.list.forEach(function (o) { if (o.role === 'guard' && !o.foot && !(o.wreck > 0) && !o.sunk && !o.calm) { var d = hyp(o.x - me.x, o.z - me.z); cops.push({ c: o, d: d }); if (o !== me && R.role !== 'guard' && d < 30 && !(o._kry > 0) && Math.random() < dt * 0.12) o._kry = 1; if (o._kry > 0) o._kry -= dt; } });
    cops.sort(function (a, b) { return a.d - b.d; });
    for (i = 0; i < this.sir.length; i++) {
      var k = cops[i], S2 = this.sir[i];
      if (!k || end) { S2.update(t, { mode: 'off', ph: 0, vol: 0 }); continue; }
      var own = k.c === me, sp2 = own ? { pan: 0, dop: 1, d: 0 } : spatial(L, k.c, rx, rz), ci = k.c.ci || 0;
      var mode = R.quack > 0 ? 'quack' : (k.c._kry > 0 ? 'kryak' : (ci % 2 || k.d < 40 ? 'yelp' : 'wail'));
      S2.update(t, { mode: mode, ph: R.t + ci * 1.37, vol: own ? 0.03 : 0.11 / Math.pow(1 + k.d / 40, 1.2), pan: sp2.pan, dop: sp2.dop * this.pk, dist: sp2.d });
    }
    // шины: занос, ручник, торможение в пол; ветер на скорости; шипение нитро
    var drv = !me.foot && !me.air && !(me.fly > 0) && !me.sunk && !end, vF = Math.abs(me.vF || 0), spd = hyp(me.vx, me.vz);
    var sk = drv ? Math.max(clamp((me.slip - 3) / 7, 0, 1), me.hb && vF > 6 ? 0.5 : 0, me.brake > 0.5 && me.vF > 14 ? 0.45 : 0) * clamp(vF / 8, 0, 1) : 0;
    this.sq.update(t, sk, clamp((me.slip || 0) / 12, 0, 1), 0.08, 0);
    this.wind.update(t, me.foot || end ? 0 : Math.min(1, Math.pow(spd / 45, 2)) * 0.05 + (me.fly > 0 ? 0.03 : 0));
    var nit = !!me.nOn && !end; this.hiss.update(t, nit ? 0.035 : 0, nit ? 0.03 : 0.12); if (nit && !this.nWas) Snd.whoosh(); this.nWas = nit;
    // музыка тише в напряжённые моменты: полиция вплотную, идёт задержание, кузов при смерти
    var dc = 999; if (R.role === 'guard') { if (R.geg) dc = hyp(R.geg.x - me.x, R.geg.z - me.z); } else if (cops[0]) dc = cops[0].d;
    var tense = clamp(Math.max((R.ar || 0) * 1.4, clamp(1 - dc / 45, 0, 1) * 0.7, me.hp < 30 ? 0.35 : 0), 0, 1), mg = (raceTrack.playing ? 0.03 : 0.28) * (1 - 0.55 * tense) * (1 - 0.94 * (R.dnK || 0)); // 10.1: песня танца глушит фон
    if (Math.abs(mg - this.music) > 0.004) { this.music = mg; Snd.music.gain.setTargetAtTime(mg, t, 0.5); }
  },
  /* бордюр, яма: глухой удар подвески */
  thump: function (k) { if (!Snd.ok()) return; var t = Snd.ctx.currentTime; if (t - this.thT < 0.15) return; this.thT = t; Snd.tone('sine', 70, t, 0.12, 0.2 * k, 400, Snd.sfx); Snd.nz(t, 0.05, 0.1 * k, 'lowpass', 600, Snd.sfx); },
  melody: function (k) {
    if (!Snd.ok()) return; var t = Snd.ctx.currentTime, M = pick([[76, 79, 83, 88, 83, 88], [72, 72, 79, 79, 84, 0, 79], [88, 86, 84, 83, 81, 79, 91], [79, 79, 79, 75, 82, 79, 75, 82, 79]]);
    for (var i = 0; i < M.length; i++) if (M[i]) { Snd.tone('square', 440 * Math.pow(2, (M[i] - 69) / 12), t + i * 0.1, 0.09, 0.09 * k, 5000, Snd.sfx); Snd.tone('square', 440 * Math.pow(2, (M[i] - 57) / 12), t + i * 0.1, 0.09, 0.05 * k, 3000, Snd.sfx); }
  },
  radio: function (k) { if (!Snd.ok()) return; var t = Snd.ctx.currentTime; Snd.tone('sine', 1900, t, 0.08, 0.06 * k, 8000, Snd.sfx); Snd.nz(t + 0.05, 0.25, 0.08 * k, 'bandpass', 1800, Snd.sfx); },
  bell: function () { if (!Snd.ok()) return; var t = Snd.ctx.currentTime; for (var i = 0; i < 6; i++) Snd.tone('triangle', 1568, t + i * 0.22, 0.2, 0.06, 9000, Snd.sfx); },
  pop: function () { if (!Snd.ok()) return; var t = Snd.ctx.currentTime; Snd.nz(t, 0.3, 0.4, 'highpass', 1200, Snd.sfx); Snd.tone('sawtooth', 90, t, 0.4, 0.15, 600, Snd.sfx); },
  splash: function () { if (!Snd.ok()) return; var t = Snd.ctx.currentTime; Snd.nz(t, 0.8, 0.45, 'lowpass', 1400, Snd.sfx); Snd.nz(t + 0.1, 0.5, 0.2, 'bandpass', 600, Snd.sfx); },
  boom: function (k) { if (!Snd.ok()) return; var t = Snd.ctx.currentTime; Snd.nz(t, 1.2, 0.7 * k, 'lowpass', 900, Snd.sfx); Snd.tone('sine', 55, t, 0.8, 0.4 * k, 300, Snd.sfx); Snd.nz(t, 0.3, 0.3 * k, 'highpass', 3000, Snd.sfx); },
  glass: function () { if (!Snd.ok()) return; var t = Snd.ctx.currentTime; for (var i = 0; i < 7; i++) Snd.tone('triangle', 2500 + Math.random() * 3000, t + i * 0.025, 0.08, 0.04, 12000, Snd.sfx); },
  shot: function (k) { if (!Snd.ok() || k < 0.03) return; var t = Snd.ctx.currentTime; Snd.nz(t, 0.06, 0.35 * k, 'bandpass', 1600, Snd.sfx); Snd.tone('square', 120, t, 0.05, 0.12 * k, 800, Snd.sfx); },
  ping: function () { if (!Snd.ok()) return; var t = Snd.ctx.currentTime; Snd.tone('triangle', 2200 + Math.random() * 800, t, 0.1, 0.06, 9000, Snd.sfx); },
  click: function () { if (!Snd.ok()) return; var t = Snd.ctx.currentTime; Snd.nz(t, 0.05, 0.3, 'highpass', 4000, Snd.sfx); Snd.tone('sine', 3000, t + 0.05, 0.15, 0.05, 9000, Snd.sfx); }
};
var RVOICE = null;
export function rSay(text, pitch, rate) {
  if (!Snd.on || PREF.voice < 0.02) return;
  // этап 5.4: запись голоса друга, если есть (src/assets/voice), иначе синтез
  var vu = voiceUrl(text); if (vu && Snd.ok() && voicePlay(Snd.ctx, Snd.sfx, vu, PREF.voice * 1.4, 1, voiceFx(text))) { try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) {} return; }
  try {
    if (window.speechSynthesis && window.SpeechSynthesisUtterance) {
      if (!RVOICE) { var vs = speechSynthesis.getVoices() || []; RVOICE = vs.filter(function (v) { return /ru/i.test(v.lang); })[0] || null; }
      var u = new SpeechSynthesisUtterance(text); u.lang = 'ru-RU'; if (RVOICE) u.voice = RVOICE; u.pitch = pitch; u.rate = rate; u.volume = PREF.voice;
      speechSynthesis.cancel(); speechSynthesis.speak(u); return;
    }
  } catch (e) {}
  if (Snd.ok()) { var t = Snd.ctx.currentTime; for (var i = 0; i < 8; i++) Snd.tone('square', 200 + Math.random() * 500 * pitch, t + i * 0.09, 0.08, 0.05, 2500, Snd.sfx); }
}

/* ---------- обратный отсчёт и управление ---------- */
export function raceCountdown(seed, roster, solo) {
  ['lobby', 'vsOver', 'menu', 'over', 'garage', 'tasks', 'rally', 'settings', 'benchRes'].forEach(function (id) { $(id).classList.add('hidden'); }); UI.garage = false;
  RACE.start(seed, roster, solo); var role = RACE.role, nc = RACE.cops.length;
  var cd = $('countdown'); cd.classList.remove('hidden');
  var n = 3;
  $('cdRole').textContent = RACE.coop ? 'ГОРОД ВМЕСТЕ: ИГРОКОВ ' + RACE.list.length + '. У КАЖДОГО СВОИ ЗАКАЗЫ И СВОЯ ПОЛИЦИЯ. СМЕНУ СДАЁШЬ В ПАУЗЕ' : RACE.mode === 'city' ? 'СВОБОДНЫЙ ГОРОД. РАЗВОЗИ ЗАКАЗЫ И НЕ ПОПАДАЙСЯ ПОЛИЦИИ. СМЕНУ СДАЁШЬ В ПАУЗЕ' : role === 'gegich' ? 'ТЫ - ЖИГА' + (nc > 1 ? ', ЗА ТОБОЙ ' + nc + ' ПАТРУЛЬКИ' : '') + '. ДОСТАВЬ ' + RACE_PK + ' ЗАКАЗОВ, ПРОДЕРЖИСЬ 3:00 ИЛИ СДЕЛАЙ ' + TASKS_WIN + ' ЗАДАНИЙ' : (nc > 1 ? 'ВАС ' + nc + ' ПОЛИЦЕЙСКИХ. ' : 'ТЫ - ПОЛИЦИЯ. ') + 'ПРИЖМИ ЖИГУ ИЛИ СДЕЛАЙ ' + TASKS_WIN + ' ЗАДАНИЙ';
  $('cdRole').style.color = role === 'gegich' ? '#D9261C' : '#2453FF';
  function step() {
    if (!RACE.active) { cd.classList.add('hidden'); return; }
    $('cdNum').textContent = n > 0 ? n : 'ПОЕХАЛИ!';
    $('cdNum').className = 'hd' + (n > 0 ? '' : ' go'); void $('cdNum').offsetWidth; $('cdNum').classList.add('pop');
    if (Snd.ok()) Snd.tone('square', n > 0 ? 660 : 990, Snd.ctx.currentTime, 0.18, 0.1, 5000, Snd.sfx);
    if (n <= 0) { setTimeout(function () { cd.classList.add('hidden'); RACE.go(); }, 350); return; }
    n--; setTimeout(step, 800);
  }
  step();
}
export function raceSolo(role) { goFullscreen(); Snd.start(); raceTrack.prime(); netReset(); NET.mode = 'race'; raceCountdown(Math.floor(Math.random() * 1e9), role || 'gegich', true); }
export function raceCity() { RACE.nextMode = 'city'; raceSolo('gegich'); } // этап 5.2: «Свободный город»
export function raceRally(id) { RACE.nextMode = 'rally'; RACE.rallyId = id || 'nevsky'; raceSolo('gegich'); } // этап 5.4: «Пакетное ралли»
var RKEYS = { KeyW: 'gas', ArrowUp: 'gas', KeyS: 'brake', ArrowDown: 'brake', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', Space: 'hb', ControlLeft: 'fire', ControlRight: 'fire', ShiftLeft: 'nitro', ShiftRight: 'nitro' };

/* исполняемый код (по порядку исходного game.js; зовёт точка сборки) */
export function init() {
window.addEventListener('keydown', function (e) {
  if (!RACE.active || (e.target && e.target.tagName === 'INPUT')) return;
  var a = RKEYS[e.code];
  if (a) { RACE.keys[a] = true; e.preventDefault(); }
  else if (!e.repeat && Game.screen === 'race') {
    var c = e.code;
    if ($('rUlt').classList.contains('show') && /^Digit[1234]$/.test(c)) raceBuyUlt(RACE, +c.slice(5) - 1);
    else if (race3Key(c)) {}
    else if (c === 'KeyE') RACE.ability(RACE.me, 0); else if (c === 'KeyQ') RACE.ability(RACE.me, 1); else if (c === 'KeyH') RACE.horn(RACE.me);
    else if (c === 'KeyR') raceUseItem(RACE); else if (c === 'KeyF' || c === 'KeyU') raceUltMenu(RACE);
    else if (c === 'KeyM') { Snd.toggle(); updSnd(); raceTrack.sync(); }
    else if (c === 'Escape' || c === 'KeyP') { if ($('rUlt').classList.contains('show')) $('rUlt').classList.remove('show'); else pauseToggle(); }
  }
  else if (!e.repeat && (Game.screen === 'vsover' || PAUSE.on) && (e.code === 'Escape' || e.code === 'KeyP')) { if (PAUSE.on) pauseClose(); }
  e.stopImmediatePropagation();
}, true);
window.addEventListener('keyup', function (e) { var a = RKEYS[e.code]; if (a) RACE.keys[a] = false; }, true);
window.addEventListener('blur', function () { RACE.keys = {}; RACE.tc = {}; });
// нитро на телефоне: двойное нажатие на газ (держать) или нажать на спидометр
(function () {
  var g = $('pGas'), sp = $('rSpeed'), upT = 0;
  if (g) { g.addEventListener('pointerdown', function () { if (performance.now() - upT < 320) RACE.tc.nitro = true; }); ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (ev) { g.addEventListener(ev, function () { RACE.tc.nitro = false; upT = performance.now(); }); }); }
  if (sp) { sp.addEventListener('pointerdown', function (e) { e.preventDefault(); RACE.tc.nitro = true; RACE.tc.gas = true; try { sp.setPointerCapture(e.pointerId); } catch (er) {} }); ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (ev) { sp.addEventListener(ev, function () { RACE.tc.nitro = false; RACE.tc.gas = false; }); }); }
})();
Array.prototype.forEach.call(document.querySelectorAll('#rPads [data-k]'), function (b) {
  var k = b.getAttribute('data-k');
  b.addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); RACE.tc[k] = true; b.classList.add('press'); try { b.setPointerCapture(e.pointerId); } catch (er) {} });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (ev) { b.addEventListener(ev, function () { RACE.tc[k] = false; b.classList.remove('press'); }); });
  b.addEventListener('contextmenu', function (e) { e.preventDefault(); });
});
$('rCam').addEventListener('click', function (e) { e.stopPropagation(); RACE.camMode = (RACE.camMode + 1) % 3; RACE.camPos = null; });
(function () {
  var gl = $('gl'), last = null;
  gl.addEventListener('pointerdown', function (e) { if (!RACE.active || e.pointerType !== 'mouse' || e.button === 0 || document.pointerLockElement) return; RACE.camDrag = true; last = [e.clientX, e.clientY]; try { gl.setPointerCapture(e.pointerId); } catch (er) {} });
  gl.addEventListener('pointermove', function (e) {
    if (!RACE.active || !RACE.camDrag || !last || e.pointerType !== 'mouse') return;
    RACE.camYaw -= (e.clientX - last[0]) * 0.007; RACE.camPitch = clamp(RACE.camPitch + (e.clientY - last[1]) * 0.004, -0.25, 1.1); RACE.camIdle = 0; last = [e.clientX, e.clientY];
  });
  ['pointerup', 'pointercancel'].forEach(function (ev) { gl.addEventListener(ev, function () { RACE.camDrag = false; last = null; RACE.camIdle = 0; }); });
  gl.addEventListener('wheel', function (e) { if (!RACE.active) return; RACE.camZoom = clamp(RACE.camZoom * (e.deltaY > 0 ? 1.1 : 0.9), 0.6, 2); e.preventDefault(); }, { passive: false });
  gl.addEventListener('contextmenu', function (e) { if (RACE.active) e.preventDefault(); });
})();
}
