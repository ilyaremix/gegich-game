// танцы
// Этап 13: перенесено из game.js без изменений логики (tools/modules/split.mjs). Описание системы - docs/modules/.
import * as THREE from 'three';
import { DANCES, SONG_LOOP, DANCE_TOASTS, watchChance, WATCH_CLIPS, WATCH_LINES, danceIdx } from '../../play/dances.js';
import { DanceMusic } from '../../audio/dance.js';
import { DanceWheel } from '../../ui/dancewheel.js';
import { DANCE_SONGS } from '../boot/pre.js';
import { Snd } from '../audio/snd.js';
import { clamp, hap, pick } from '../state.js';
import { RACE } from '../core/race.js';
import { raceNpcSay } from '../world/peds.js';
import { pplNpcClip } from '../chars/peopleglue.js';
import { sbxNorm } from './core.js';
import { hyp } from '../../core/fmath.js'; // 14: быстрый корень вместо Math.hypot

var _dnV;


/* ---------- этап 10.1: танцы (эмоции как в Fortnite) - колесо B / «ТАНЕЦ», песня, зрители, боты подхватывают ---------- */
export var DNC = { wheel: null, mus: null, urls: {} }, DANCE_SET = {};
export function danceWheel(R) {
  if (!R.active || !R.sbx) return;
  if (!DNC.wheel) DNC.wheel = new DanceWheel(function (i) { if (RACE.active && RACE.sbx) danceStart(RACE, i); });
  if (!DNC.wheel.open && (!R.me.foot || R.me.pass || R.me.mv)) { R.toast('ТАНЦЕВАТЬ - ТОЛЬКО ПЕШКОМ', '#ff7a1a'); return; }
  DNC.wheel.toggle();
  if (DNC.wheel.open && Snd.ok()) danceMusic(); // заранее: пока выбираешь, песни начинают грузиться
}
function danceMusic() {
  if (!DNC.mus && Snd.ctx && Snd.uMusic) DNC.mus = new DanceMusic(Snd.ctx, Snd.uMusic, DNC.urls, SONG_LOOP);
  return DNC.mus;
}
export function danceStart(R, i) {
  var me = R.me, d = DANCES[i]; if (!d) return;
  if (!me.foot || me.pass || me.mv || me.wasted || me.down > 0 || me.jmp || R.jail > 0 || me.door > 0) { R.toast('ТАНЦЕВАТЬ - ТОЛЬКО ПЕШКОМ', '#ff7a1a'); return; }
  if (R.camMode === 2) { R.camMode = 0; R.camPos = null; if (R.frig) R.frig.reset(); }
  var first = !me.dance;
  me.dance = d.id; me.danceT = 0; me.vx = me.vz = 0; R.rmb = false; R.mouseFire = false;
  if (first) me.a = R.footYaw + Math.PI; // лицом к камере
  document.body.classList.add('dancing');
  var m = danceMusic(); if (m) m.load(d.song);
  R.toast(d.icon + ' ' + d.name + ' · ' + pick(DANCE_TOASTS), '#ff5fd2');
  R.sbDances = (R.sbDances || 0) + 1; hap('light');
}
export function danceStop(R) {
  var me = R.me; if (!me || !me.dance) return;
  me.dance = null; document.body.classList.remove('dancing');
}
/** герой (я, друг): танцевальный клип по c.dance; true - танцует (руки без оружия, без прицела) */
export function danceHero(R, c, P) {
  var h = P.hero, want = c.foot && c.dance && !c.wasted && !(c.down > 0) && !c.pass && P.rider.mode === 'foot' ? c.dance : null;
  if (want) { if (h.fullName !== want || h.fullOut) h.play(want, { fade: 0.35 }); P.danced = 1; return true; }
  if (P.danced) { P.danced = 0; if (DANCE_SET[h.fullName] && !h.fullOut) h.release(0.3); }
  return false;
}
/** прохожий рядом с танцором: снимает на телефон, хлопает, подтанцовывает или в ужасе */
export function danceWatch(R, n, D, dt) {
  for (var k = 0; k < D.length; k++) {
    var c = D[k], dx = c.x - n.x, dz = c.z - n.z, d = hyp(dx, dz);
    if (Math.random() < watchChance(d, dt)) {
      n.st = 'stand'; n.t = 6 + Math.random() * 9; n.yaw = Math.atan2(-dx, -dz);
      pplNpcClip(n, d < 5 && Math.random() < 0.3 ? 'scared' : pick(WATCH_CLIPS));
      if (n.sayCd <= 0 && Math.random() < 0.35) { n.sayCd = 12; raceNpcSay(R, n, pick(WATCH_LINES)); }
      return true;
    }
  }
  return false;
}
/** боты-игроки: подхватывают мой танец, иногда танцуют сами; бой важнее */
export function danceBot(R, b, dt, fight) {
  var me = R.me, h = b.h;
  if (b.dance) {
    b.danceT -= dt;
    if (fight || b.danceT <= 0 || (b.jy !== undefined && b.jy !== false)) { b.dance = null; if (DANCE_SET[h.fullName] && !h.fullOut) h.release(0.3); return false; }
    if (h.fullName !== b.dance || h.fullOut) h.play(b.dance, { fade: 0.35 });
    b.vx = b.vz = 0;
    if (hyp(me.x - b.x, me.z - b.z) < 40) b.a += sbxNorm(Math.atan2(-(me.x - b.x), -(me.z - b.z)) - b.a) * Math.min(1, dt * 3);
    return true;
  }
  if (fight) return false;
  var dm = hyp(me.x - b.x, me.z - b.z);
  if ((me.dance && dm < 35 && Math.random() < dt * 0.5) || Math.random() < dt * 0.002) {
    b.dance = me.dance && Math.random() < 0.5 ? me.dance : pick(DANCES).id; b.danceT = 7 + Math.random() * 9;
    if (dm < 70) R.toast(b.nick + ' ' + pick(['ПОДХВАТЫВАЕТ', 'ТОЖЕ УМЕЕТ', 'ВРЫВАЕТСЯ В ТАНЕЦ', 'НЕ ВЫДЕРЖАЛ']), '#ff5fd2');
    return true;
  }
  return false;
}
/** кадр: свой танец, песня (своя - громко, друг или бот рядом - тише и в панораме), приглушение фона */
export function danceTick(R, dt) {
  var me = R.me, key = null, vol = 0, pan = 0;
  if (me.dance) { me.danceT = (me.danceT || 0) + dt; var dd = DANCES[danceIdx(me.dance)]; if (dd) { key = dd.song; vol = 1; } }
  else {
    var best = 32, who = null, cp = R.cam.position;
    R.list.forEach(function (c) { if (c === me || !c.foot || !c.dance) return; var d = hyp(c.x - cp.x, c.z - cp.z); if (d < best) { best = d; who = c; } });
    (R.sbBots || []).forEach(function (b) { if (!b.dance || b.dead) return; var d = hyp(b.x - cp.x, b.z - cp.z); if (d < best) { best = d; who = b; } });
    if (who) {
      var w = DANCES[danceIdx(who.dance)]; key = w ? w.song : null; vol = clamp(1 - best / 32, 0, 1) * 0.75;
      _dnV.set(1, 0, 0).applyQuaternion(R.cam.quaternion); var dx = who.x - cp.x, dz = who.z - cp.z, l = hyp(dx, dz) || 1; pan = clamp((dx * _dnV.x + dz * _dnV.z) / l, -1, 1) * 0.7;
    }
  }
  R.dnK = (R.dnK || 0) + ((key ? vol : 0) - (R.dnK || 0)) * Math.min(1, dt * 2.5);
  if (Snd.ok() && (key || DNC.mus)) { var m = danceMusic(); if (m) m.update(key, vol * 0.9, pan); }
}

/* исполняемый код (по порядку исходного game.js; зовёт точка сборки) */
export function init() {
DANCES.forEach(function (d) { DANCE_SET[d.id] = 1; });
Object.keys(DANCE_SONGS).forEach(function (k) { var m = /([a-z0-9_]+)\.mp3$/.exec(k); if (m) DNC.urls[m[1]] = DANCE_SONGS[k]; });
_dnV = new THREE.Vector3();
(function () {
  var b = document.getElementById('pDance'); if (!b) return;
  b.addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); danceWheel(RACE); });
})();
}
