// старый раннер: методы Game (бег, прыжки, препятствия, смерть, HUD)
// Этап 13: перенесено из game.js без изменений логики (tools/modules/split.mjs). Описание системы - docs/modules/.
import * as THREE from 'three';
import { CAR, CATCH, DISTRICTS, ENEMY_NAMES, GEG, GUARD, LINES, MS, REASONS, carBtn, flyCoin, missionVal, newMission, saveMissions, updCar } from '../../legacy/game.js';
import { Snd } from '../audio/snd.js';
import { $, BH, BL, DRONE_Y, JUMP_V, LANE, RAMP, SUPER_V, cam, camera, clamp, emis, fmt, mat, rnd } from '../state.js';
import { PWDEF, freeMesh, getMesh, indexRefs } from './runnermodels.js';
import { emit } from './runnercity.js';
import { DeathFX } from './runnerdeaths.js';
import { RAND, VS, VS_LIMIT, netSend, rndS, set_RAND, set_VS } from '../net/transport.js';
import { IS_TOUCH } from '../net/lobby.js';



/* методы Game, вынесенные сюда (в Game - ссылки на них; this - Game) */
export var GRUN = {

  clearItems: function () {
    if (!this.g) return;
    for (var i = 0; i < this.g.items.length; i++) this.dropMesh(this.g.items[i]);
    this.g.items = [];
  },
  startGame: function () {
    if (VS && !this._vsStarting) { set_VS(null); set_RAND(Math.random); }
    if (!VS) updCar();
    Snd.start();
    this.clearItems();
    this.g = {
      t: 0, dist: 0, sp: 13, lane: 1, px: 0, py: 0, vy: 0, air: false, land: 0, run: 0, slide: 0, slideQ: false,
      coyote: 0, jumpBuf: 0, flipT: -1, hitT: 0, deathT: -1, chase: 3.5, guardZ: 3.5, tod: 0, todName: 'ДЕНЬ', stat: { flips: 0, slides: 0, roof: 0, powers: 0, car: 0 }, flipType: 0, flipN: 1, jumps: 0,
      fat: 0, fatMsg: false, packets: 0, eaten: 0, items: [], cursor: 18, wpos: 0, nextPower: 200, nextKeys: 330, archAt: 140, slowT: 0, stunT: 0, sprintT: 0, energy: 1, trapCd: 0,
      revives: 0, prevLane: 1, inv: 0, helmet: false, seen: {}, wasDrone: false, car: 0, kick: 0, groundY: 0,
      fx: { magnet: 0, card: 0, drone: 0, energy: 0, sneakers: 0 }, fxMax: {}, flash: 0, hurt: 0, splashT: 0, chew: 0,
      bubble: { text: CATCH, t: 2.5 }, bubbleAnchor: null, district: 0, over: false
    };
    $('toasts').innerHTML = ''; $('powers').innerHTML = ''; DeathFX.resetGegich(); $('deathTitle').classList.remove('show'); GUARD.rotation.x = 0; this._lookAt = null;
    this.banner(DISTRICTS[0]);
    this.showHint();
    camera.position.set(0, 7, 12); cam.x = 0; cam.y = 4.2;
    this.setScreen('play');
  },
  showHint: function () {
    var h = $('hint'); h.style.opacity = 1;
    h.textContent = (IS_TOUCH || window.innerWidth < 760) ? 'Свайпы ← → ↑ ↓ · двойной тап - Гегич-мобиль' : '← → полосы · ↑ прыжок-сальто · ↓ подкат · E / двойной клик - Гегич-мобиль';
    clearTimeout(this._hint); this._hint = setTimeout(function () { h.style.opacity = 0; }, 6000);
  },

  move: function (d) {
    var g = this.g; if (!this.live()) return;
    var nl = Math.max(0, Math.min(2, g.lane + d));
    if (nl !== g.lane) { g.prevLane = g.lane; g.lane = nl; Snd.whoosh(); }
  },
  doJump: function () {
    var g = this.g, sup = g.fx.sneakers > 0;
    g.vy = sup ? SUPER_V : JUMP_V; g.air = true; g.coyote = 0; g.jumpBuf = 0; g.slide = 0;
    g.flipT = 0; g.jumps++; g.stat.flips++; g.flipType = sup ? 0 : [0, 1, 0, 2][g.jumps % 4]; g.flipN = sup ? 2 : 1;
    Snd.jump();
    emit('dust', g.px, g.py + 0.05, 0, '#c8d4e6', 12, 2.5, 0.45, 1);
  },
  jump: function () {
    var g = this.g; if (!this.live() || g.fx.drone > 0) return;
    if (!g.air || g.coyote > 0) this.doJump(); else g.jumpBuf = 0.2;
  },
  down: function () {
    var g = this.g; if (!this.live() || g.fx.drone > 0) return;
    if (g.air) { g.vy = Math.min(g.vy, -24); g.slideQ = true; g.jumpBuf = 0; }
    else if (g.slide <= 0) { g.slide = 0.75; g.stat.slides++; Snd.whoosh(); emit('dust', g.px, g.py + 0.05, -0.5, '#c8d4e6', 16, 3, 0.5, 0.5); }
  },
  useCar: function () {
    var g = this.g; if (!this.live()) return;
    if (VS) { this.vsAbility(0); return; }
    if (g.car > 0) return;
    if (this.cars <= 0) { this.toast('НЕТ КЛЮЧЕЙ ОТ 2104', '#aab0bc'); return; }
    this.cars--; this.saveCars();
    g.car = 30; g.fxMax.car = 30; g.kick = 1; g.carDrop = 1; g.stat.car++;
    this.flash('#ff6b6b', 0.4); this.toast('ГЕГИЧ-МОБИЛЬ!', '#ff6b6b'); this.say('би-би');
    Snd.horn();
    emit('spark', g.px, g.py + 1, 0, '#ff6b6b', 40, 6, 0.8, 3);
  },

  enemyKind: function () {
    var m = this.g.wpos, pool = [['babka', 4], ['samokat', 3]];
    if (m > 100) { pool.push(['barrier', 3]); pool.push(['arch', 3]); }
    if (m > 200) pool.push(['courier', 3]);
    if (m > 420) pool.push(['kassa', 2.5]);
    if (m > 560) pool.push(['icicle', 2]);
    var tot = 0, i; for (i = 0; i < pool.length; i++) tot += pool[i][1];
    var r = RAND() * tot;
    for (i = 0; i < pool.length; i++) { r -= pool[i][1]; if (r <= 0) return pool[i][0]; }
    return 'babka';
  },
  announce: function (kind) { var g = this.g; if (ENEMY_NAMES[kind] && !g.seen[kind]) { g.seen[kind] = true; this.toast(ENEMY_NAMES[kind], '#ff8c42'); } },
  add: function (it) {
    var k = it.kind, key;
    if (k === 'belaz') key = 'belaz_' + (it.ramp ? 1 : 0) + it.col;
    else if (k === 'coin') key = 'coin_' + it.type;
    else if (k === 'power') key = 'pw_' + it.type;
    else if (k === 'keys') key = 'pw_keys';
    else key = k;
    it.mesh = getMesh(key); this.place(it, 0);
    this.g.items.push(it); return it;
  },
  dropMesh: function (it) {
    if (!it.mesh) return;
    freeMesh(it.mesh); it.mesh = null;
  },
  makeEnemy: function (kind, l, Z, obs) {
    var it = { kind: kind, lane: l, x: (l - 1) * LANE, y: 0, z: Z, len: 0.6, ph: rndS(0, 6), vz: 0 };
    if (kind === 'samokat') it.vz = 5;
    if (kind === 'babka') it.vz = 1.1;
    if (kind === 'courier') {
      var opts = []; if (l > 0) opts.push(l - 1); if (l < 2) opts.push(l + 1);
      var freeOpts = opts.filter(function (o) { return !obs[o]; });
      var pickFrom = freeOpts.length ? freeOpts : opts;
      it.to = pickFrom[Math.floor(RAND() * pickFrom.length)]; it.vz = 1.5; it.from = l;
    }
    if (kind === 'icicle') it.y = 9;
    if (kind === 'arch' || kind === 'barrier') it.len = 0.4;
    this.announce(kind);
    return this.add(it);
  },
  makeBelaz: function (l, z, ramp) {
    var r = ramp ? RAMP : 0;
    return this.add({ kind: 'belaz', lane: l, x: (l - 1) * LANE, y: 0, z: z, ramp: r, len: r + BL, ph: rndS(0, 6), col: RAND() < 0.75 ? 0 : 1 });
  },
  pickPower: function () {
    var g = this.g, pool = [], tot = 0;
    for (var k in PWDEF) {
      if (VS) { if (k === 'drone' || k === 'pyshka') continue; pool.push(k); tot += PWDEF[k].w; continue; }
      if (k === 'helmet' && g.helmet) continue;
      if (g.fx[k] > 0) continue;
      pool.push(k); tot += PWDEF[k].w;
    }
    if (!pool.length) return null;
    var r = RAND() * tot;
    for (var i = 0; i < pool.length; i++) { r -= PWDEF[pool[i]].w; if (r <= 0) return pool[i]; }
    return pool[0];
  },
  placePickups: function (freeLanes, Z) {
    var g = this.g; if (!freeLanes.length) return;
    var fl = freeLanes[Math.floor(RAND() * freeLanes.length)];
    if (g.wpos >= g.nextPower) {
      var pt = this.pickPower();
      if (pt) { this.add({ kind: 'power', type: pt, x: (fl - 1) * LANE, y: 0, z: Z + 9, ph: 0 }); g.nextPower = g.wpos + rndS(280, 420); return; }
    }
    if (!VS && g.wpos >= g.nextKeys) { this.add({ kind: 'keys', x: (fl - 1) * LANE, y: 0, z: Z + 9, ph: 0 }); g.nextKeys = g.wpos + rndS(600, 900); }
  },
  coinTrail: function (lane, start, cnt, yfn) {
    for (var k = 0; k < cnt; k++) {
      var cz = start + k * 1.6, r = RAND(), type = r < 0.025 ? 'gold' : (r < 0.04 ? 'neest' : 'coin');
      this.add({ kind: 'coin', type: type, x: (lane - 1) * LANE, y: yfn ? yfn(cz) : 0, z: cz, ph: k * 0.5 });
    }
  },

  spawnSegment: function (Z) {
    var g = this.g, d = Math.min(1, g.wpos / 2600), k;
    if (g.wpos > g.archAt) { this.add({ kind: 'bigarch', x: 0, y: 0, z: Z + 10, len: 3.2 }); g.archAt += rndS(320, 480); }
    if (!VS && g.fx.drone > 0.8) {
      var hl = Math.floor(RAND() * 3);
      for (k = 0; k < 10; k++) {
        if (k === 5 && RAND() < 0.6) hl = clamp(hl + (RAND() < 0.5 ? -1 : 1), 0, 2);
        this.add({ kind: 'coin', type: 'coin', x: (hl - 1) * LANE, y: DRONE_Y - 0.4, z: Z + k * 1.7, ph: k * 0.5 });
      }
      return 17;
    }
    var lanes = [0, 1, 2];
    for (var s = 2; s > 0; s--) { var j = Math.floor(RAND() * (s + 1)), tmp = lanes[s]; lanes[s] = lanes[j]; lanes[j] = tmp; }
    if (g.wpos < 70) { this.coinTrail(1, Z, 8); return 16; }
    if (g.wpos > 220 && RAND() < 0.3 + 0.15 * d) return this.spawnTrains(lanes, Z, d);
    return this.spawnRow(lanes, Z, d);
  },
  spawnTrains: function (lanes, Z, d) {
    var g = this.g, nT = RAND() < 0.45 + 0.3 * d ? 2 : 1, maxLen = 0;
    for (var i = 0; i < nT; i++) {
      var l = lanes[i], cnt = 1 + Math.floor(RAND() * (d > 0.4 ? 3 : 2)), ramp = RAND() < 0.6;
      var z = Z + rndS(0, 5), z0 = z, first = true, train = [];
      for (var c = 0; c < cnt; c++) { var it = this.makeBelaz(l, z, first && ramp); train.push(it); z += it.len + 0.5; first = false; }
      this.announce('belaz');
      if (ramp) {
        this.coinTrail(l, z0 + 1.0, Math.floor((z - z0 - 1.5) / 1.6), function (cz) {
          for (var q = 0; q < train.length; q++) { var t = train[q], dd = cz - t.z; if (dd >= -0.1 && dd <= t.len + 0.6) return t.ramp && dd < t.ramp ? BH * Math.max(0, dd) / t.ramp : BH; }
          return BH;
        });
      }
      maxLen = Math.max(maxLen, z - Z);
    }
    var free = lanes.slice(nT);
    if (free.length) {
      if (RAND() < 0.5) this.makeEnemy(this.enemyKind(), free[0], Z + rndS(2, 8), {});
      else this.coinTrail(free[0], Z, 8);
    }
    this.placePickups(free, Z);
    return maxLen + rndS(6, 12) - 3 * d;
  },
  spawnRow: function (lanes, Z, d) {
    var g = this.g, k, r = RAND();
    var n = r < 0.18 + 0.32 * d ? 2 : (r < 0.85 ? 1 : 0);
    var obs = {};
    for (k = 0; k < n; k++) obs[lanes[k]] = this.enemyKind();
    if (g.wpos > 320 && n < 2 && RAND() < 0.2) { var bl = lanes[n]; this.makeBelaz(bl, Z, false); obs[bl] = 'belaz'; n++; this.announce('belaz'); }
    for (k = 0; k < 3; k++) if (obs[lanes[k]] && obs[lanes[k]] !== 'belaz') this.makeEnemy(obs[lanes[k]], lanes[k], Z, obs);
    var tl = lanes[Math.min(n, 2)], o0 = obs[lanes[0]];
    if (o0 && o0 !== 'belaz' && o0 !== 'courier' && RAND() < 0.4) tl = lanes[0];
    var ok = obs[tl];
    this.coinTrail(tl, Z - 5, 6 + Math.floor(RAND() * 6), function (cz) {
      if (!ok) return 0;
      var rel = (cz - Z) / 2.8;
      if (ok === 'arch') return 0;
      if (Math.abs(rel) < 1) return 2.2 * (1 - rel * rel);
      return 0;
    });
    var free = []; for (k = 0; k < 3; k++) if (!obs[lanes[k]] && lanes[k] !== tl) free.push(lanes[k]);
    if (!free.length) for (k = 0; k < 3; k++) if (!obs[lanes[k]]) free.push(lanes[k]);
    this.placePickups(free, Z);
    return rndS(17, 25) - 5 * d;
  },

  grant: function (type, it) {
    var g = this.g, fx = g.fx, pw = PWDEF[type];
    Snd.power(); this.flash(pw.col, 0.35); g.kick = 1; g.stat.powers++;
    emit('spark', it.x, 1.2 + g.py, 0, pw.col, 45, 7, 0.8, 3);
    if (pw.dur) { fx[type] = pw.dur; g.fxMax[type] = pw.dur; }
    if (type === 'energy') { this.toast('ЭНЕРГЕТИК! СНОСИ ВСЁ', pw.col); this.say('ЭЭЭЭ'); }
    else if (type === 'magnet') this.toast('МАГНИТ', pw.col);
    else if (type === 'card') this.toast('БОНУСНАЯ КАРТА: ПАКЕТИКИ x2', pw.col);
    else if (type === 'drone') { g.vy = 0; g.slide = 0; this.toast('ДРОН ДОСТАВКИ', pw.col); this.say('я лечу'); }
    else if (type === 'sneakers') this.toast('КРОССОВКИ: СУПЕРПРЫЖОК', pw.col);
    else if (type === 'helmet') { g.helmet = true; this.toast('КАСКА: ЗАЩИТА', pw.col); }
    else if (type === 'pyshka') { this.pyshki++; this.savePysh(); this.toast('ПЫШКА +1 (ВОСКРЕШЕНИЕ)', pw.col); }
  },
  collect: function (it) {
    var g = this.g, mult = g.fx.card > 0 ? 2 : 1;
    it.vanish = 0.16;
    var add = it.type === 'gold' ? 10 : (it.type === 'neest' ? 5 : 1);
    g.packets += add * mult; g.eaten++; g.chew = 0.35;
    Snd.coin();
    emit('spark', it.x, it.y + 0.55, -it.z, it.type === 'gold' ? '#9be564' : '#ffd23f', it.type === 'coin' ? 6 : 20, 3.5, 0.45, 1);
    flyCoin(it);
    if (it.type === 'gold') this.toast('ПАКЕТ С ПАКЕТАМИ! +' + (10 * mult), '#9be564');
    if (it.type === 'neest') { this.toast('АЧИВКА: ЧИТАТЬ НЕ ОБУЧЕН', '#7bdff2'); this.say(CATCH); }
    g.fat = Math.min(10, g.fat + 0.05 * add);
    if (g.fat >= 10 && !g.fatMsg) { g.fatMsg = true; this.toast('ГЕГИЧ РАЗЪЕЛСЯ', '#ff8c42'); this.say('я не толстый, я пухлый'); }
    if (g.eaten % 40 === 0) this.say(CATCH);
    else if (Math.random() < 0.04) this.say(LINES[Math.floor(Math.random() * LINES.length)]);
  },
  smashing: function () { return this.g.fx.energy > 0; },
  knock: function (it) {
    it.dead = true; it.fly = true; it.fvx = (it.x >= this.g.px ? 1 : -1) * rnd(5, 9); it.fvy = rnd(8, 12); it.rot = 0; it.fz = it.z;
    this.g.kick = 0.6; cam.shake = 0.3; Snd.smash();
    emit('spark', it.x, 1, -it.z, '#ffffff', 20, 6, 0.5, 2);
  },
  hit: function (it, side) {
    var g = this.g;
    if (it.kind === 'trap' || it.kind === 'post') { if (g.inv > 0) return; netSend({ t: 'hitby', what: it.kind }); it.dead = true; this.knock(it); g.slowT = it.kind === 'post' ? 1.6 : 1.3; g.hitT = 0.6; cam.shake = 0.4; Snd.hit(); this.toast(it.kind === 'post' ? 'ВЛЕТЕЛ В ПОСТ ОХРАНЫ!' : 'ПОСКОЛЬЗНУЛСЯ НА ПАКЕТЕ!', '#ffd23f'); return; }
    if (this.smashing()) { if (it.kind !== 'belaz' || !side) { this.knock(it); this.toast('БАМ', '#7CFF4F'); } return; }
    if (g.fx.drone > 0 || g.inv > 0) return;
    if (side) { this.stumble(it); return; }
    var big = it.kind === 'belaz';
    if (VS && VS.role === 'guard') {
      if (g.helmet) { g.helmet = false; g.inv = 1.3; if (!big) this.knock(it); else this.toRoof(); this.toast('КАСКА СПАСЛА', '#ff8c1a'); Snd.smash(); return; }
      if (!big) this.knock(it); else this.toRoof();
      g.stunT = 1.2; g.inv = 2.2; cam.shake = 0.6; Snd.hit(); this.toast('ОХРАННИК УПАЛ! -1.2 сек', '#ff5a5f');
      return;
    }
    if (g.car > 0) {
      g.car = 0; g.inv = 1.6; cam.shake = 0.7; this.flash('#ffb703', 0.5);
      if (!big) this.knock(it); else this.toRoof();
      emit('spark', g.px, g.py + 0.8, 0, '#ff6b6b', 40, 8, 0.8, 3); emit('spark', g.px, g.py + 0.8, 0, '#d0d4da', 30, 7, 0.8, 3); emit('smoke', g.px, g.py + 1, 0, '#777', 14, 1.5, 1.4, 1, true);
      Snd.crash(); this.toast('ЖИГА ВСЁ! ГЕГИЧ ЖИВ', '#ffb703');
      return;
    }
    if (g.helmet) { g.helmet = false; g.inv = 1.3; if (!big) this.knock(it); else this.toRoof(); this.toast('КАСКА СПАСЛА', '#ff8c1a'); Snd.smash(); return; }
    this.die(it.kind, it);
  },
  toRoof: function () { var g = this.g; g.py = BH; g.vy = 5; g.air = true; g.flipT = -1; emit('dust', g.px, g.py, 0, '#ffd27a', 16, 3, 0.5, 1); },
  stumble: function (it) {
    var g = this.g;
    g.lane = g.prevLane; g.inv = 0.7; g.hitT = 0.5; cam.shake = 0.35; Snd.hit();
    if (VS) { g.slowT = 1.0; this.toast('СПОТКНУЛСЯ!', '#ff8c42'); return; }
    var hu = $('hurt'); hu.style.transition = 'none'; hu.style.opacity = 0.6; void hu.offsetWidth; hu.style.transition = 'opacity .6s'; hu.style.opacity = 0;
    if (g.chase > 0.3) { this.die('guard', null); return; }
    g.chase = 6; this.toast('СПОТКНУЛСЯ! ОХРАНА ДОГОНЯЕТ', '#ff8c42'); this.say('ой');
  },
  die: function (kind, it) {
    var g = this.g; g.over = true; g.car = 0; g.slide = 0; Snd.die(); carBtn.classList.add('hidden');
    g.deathReason = kind; g.chaseAtDeath = g.chase > 0;
    if (VS && !VS.ended) { VS.ended = true; VS.result = { w: 'guard', r: kind }; netSend({ t: 'end', w: 'guard', r: kind }); }
    DeathFX.start(g, kind, it);
    $('hint').style.opacity = 0; $('banner').classList.remove('show');
  },
  finishDeath: function () {
    if (VS) { this.vsShowResult(); return; }
    var g = this.g, rec = g.packets > this.best;
    if (rec) { this.best = g.packets; try { localStorage.setItem('gegich_best', String(this.best)); } catch (e) {} }
    var cost = 1 << g.revives;
    $('reviveBtn').classList.toggle('hidden', this.pyshki < cost);
    $('reviveBtn').innerHTML = 'ВОСКРЕСНУТЬ <span>' + cost + ' ' + (cost === 1 ? 'пышка' : 'пышки') + ' · есть ' + this.pyshki + '</span>';
    this.setScreen('over', { reason: REASONS[g.deathReason] || 'Гегич всё.', packets: g.packets, meters: Math.floor(g.dist), time: fmt(g.t), belaz: (g.packets / 300).toFixed(3).replace('.', ','), best: this.best, rec: rec });
  },
  revive: function () {
    var g = this.g; if (!g || !g.over) return;
    var cost = 1 << g.revives; if (this.pyshki < cost) return;
    this.pyshki -= cost; this.savePysh(); g.revives++;
    var self = this;
    g.items = g.items.filter(function (it) { var kill = it.deathAnim || (it.kind !== 'coin' && it.kind !== 'power' && it.kind !== 'keys' && it.kind !== 'bigarch' && it.z < 40); if (kill) self.dropMesh(it); return !kill; });
    DeathFX.resetGegich(); $('deathTitle').classList.remove('show');
    g.over = false; g.deathT = -1; g.inv = 2.5; g.chase = 0; g.py = 0; g.vy = 0; g.air = false; g.flipT = -1; g.bubbleAnchor = null;
    GUARD.rotation.x = 0;
    g.sp = Math.min(30, 13 + g.t * 0.1);
    this.setScreen('play'); this.flash('#ff8fa3', 0.5); this.toast('ВОСКРЕС НА ПЫШКЕ!', '#ff8fa3'); this.say('я вернулся'); Snd.power();
  },
  savePysh: function () { try { localStorage.setItem('gegich_pysh', String(this.pyshki)); } catch (e) {} },
  surf: function (it) {
    var dd = -it.z;
    if (it.ramp) { if (dd < -0.05 || dd > it.len + 0.7) return -1; return dd < it.ramp ? BH * Math.max(0, dd) / it.ramp : BH; }
    if (dd < -0.15 || dd > it.len + 0.7) return -1;
    return BH;
  },

  place: function (it, t) {
    var m = it.mesh; if (!m || it.deathAnim) return;
    var R = m.refs || {};
    if (it.vanish !== undefined) {
      var gg = this.g, k = clamp(it.vanish / 0.16, 0, 1);
      m.position.set(it.x + (gg.px - it.x) * (1 - k), it.y + 0.6 + (gg.py + 1.4 - it.y - 0.6) * (1 - k), -it.z * k);
      m.scale.setScalar(0.3 + 0.9 * k); if (R.spin) R.spin[0].rotation.y += 0.6; return;
    }
    if (it.fly) { m.position.set(it.x, it.y, -it.z); m.rotation.x = it.rot; m.rotation.z = it.rot * 0.6; return; }
    if (it.kind === 'belaz') {
      m.position.set(it.x, 0, -it.z);
      if (R.light) { var b = 0.55 + 0.25 * Math.sin(t * 5 + it.ph); R.light[0].material.opacity = b; }
      return;
    }
    if (it.kind === 'coin') { m.position.set(it.x, it.y + 0.62 + Math.sin(t * 5 + it.ph) * 0.08, -it.z); R.spin[0].rotation.y = t * 3.5 + it.ph; return; }
    if (it.kind === 'power' || it.kind === 'keys') {
      m.position.set(it.x, it.y + 1.05 + Math.sin(t * 3 + it.ph) * 0.15, -it.z); R.inner[0].rotation.y = t * 2; R.inner[0].rotation.z = Math.sin(t * 2.5) * 0.2;
      R.ring[0].rotation.x = Math.PI / 2 + Math.sin(t * 2) * 0.4; R.ring[0].rotation.y = t * 1.5;
      R.ring2[0].rotation.x = Math.cos(t * 1.7) * 0.8; R.ring2[0].rotation.y = -t * 2.1;
      R.halo[0].material.opacity = 0.55 + 0.25 * Math.sin(t * 6); return;
    }
    if (it.kind === 'bigarch') { m.position.set(0, 0, -it.z); return; }
    m.position.set(it.x, 0, -it.z);
    var ph = t * 7 + it.ph;
    if (it.kind === 'babka') {
      var bob = R.bob[0]; bob.position.y = Math.abs(Math.sin(ph)) * 0.04; bob.rotation.z = Math.sin(ph) * 0.05;
      if (R.legL) { R.legL[0].rotation.x = Math.sin(ph) * 0.5; R.legR[0].rotation.x = -Math.sin(ph) * 0.5; }
      if (R.armR) { R.armR[0].rotation.x = -0.9; R.armL[0].rotation.x = -0.6 + Math.sin(ph) * 0.2; }
      if (R.cart) R.cart[0].position.y = Math.abs(Math.sin(ph * 2)) * 0.02;
      if (R.spinw) for (var w = 0; w < R.spinw.length; w++) R.spinw[w].rotation.x = t * 6;
    } else if (it.kind === 'samokat') {
      R.bob[0].rotation.z = Math.sin(t * 3 + it.ph) * 0.1; R.bob[0].position.y = 0.02;
      if (R.armL) { R.armL[0].rotation.x = -1.3; R.armR[0].rotation.x = -1.3; R.legL[0].rotation.x = 0.25; R.legR[0].rotation.x = -0.2; }
      if (R.spinw) for (var w2 = 0; w2 < R.spinw.length; w2++) R.spinw[w2].rotation.x = t * 20;
      if (R.light) R.light[0].material.opacity = 0.6 + 0.3 * Math.sin(t * 9);
    } else if (it.kind === 'courier') {
      R.bob[0].rotation.z = Math.sin(t * 2 + it.ph) * 0.06;
      if (R.legL) { R.legL[0].rotation.x = -0.9 + Math.sin(t * 9) * 0.6; R.legR[0].rotation.x = -0.9 - Math.sin(t * 9) * 0.6; R.armL[0].rotation.x = -1.1; R.armR[0].rotation.x = -1.1; }
      if (R.spinw) for (var w3 = 0; w3 < R.spinw.length; w3++) R.spinw[w3].rotation.x = t * 10;
      if (R.arrow) { R.arrow[0].visible = !it.switched && Math.floor(t * 6) % 2 === 0; R.arrow[0].rotation.y = it.to > it.from ? 0 : Math.PI; R.arrow[0].position.y = 2.6 + Math.sin(t * 8) * 0.1; }
    } else if (it.kind === 'kassa') {
      if (R.armR) { R.armR[0].rotation.x = -2.6; R.armR[0].rotation.z = 0.3 + Math.sin(t * 8) * 0.4; }
      if (R.bob) R.bob[0].rotation.y = Math.sin(t * 1.5) * 0.2;
      if (R.sign) R.sign[0].position.y = 2.3 + Math.sin(t * 3) * 0.06;
    } else if (it.kind === 'icicle') {
      R.ice[0].position.y = it.y; R.ice[0].rotation.z = it.y > 8.5 ? Math.sin(t * 30) * 0.06 : 0;
      R.ring[0].visible = it.y > 0.3; R.ring[0].material.opacity = 0.5 + 0.4 * Math.sin(t * 14); R.ring[0].scale.setScalar(1 + Math.sin(t * 14) * 0.08);
    }
    if (R.blink) { var on = Math.floor(t * 4 + it.ph) % 2 === 0; for (var q = 0; q < R.blink.length; q++) { R.blink[q].visible = on; R.blinkg[q].visible = on; } }
  },
  checkMissions: function (g) {
    var self = this;
    MS.cur.forEach(function (m, i) {
      if (m.done) return;
      var v = missionVal(m, g);
      if (v >= m.n) {
        m.done = true; self.cars++; self.saveCars(); Snd.power(); self.flash('#9be564', 0.3);
        self.toast('ЗАДАНИЕ: ' + m.txt + ' ✓', '#9be564'); setTimeout(function () { self.toast('+1 КЛЮЧИ ОТ 2104', '#7bdff2'); }, 600);
        MS.cur[i] = newMission(); saveMissions();
      }
    });
  },
  animDeath: function (g, dt) {
    var R = GEG, a = Math.min(1, g.deathT / 0.7);
    R.root.visible = true; CAR.visible = false;
    if (g.py > g.groundY) { g.py = Math.max(g.groundY, g.py - dt * 6); }
    R.root.position.set(g.px, g.py, -Math.min(1, g.deathT) * 1.2);
    R.flip.rotation.x += ((1.45) - R.flip.rotation.x) * Math.min(1, dt * 7);
    R.flip.position.y = 1.0 - a * 0.65;
    R.flip.rotation.z = Math.sin(g.deathT * 20) * 0.08 * (1 - a);
    var L = Math.min(1, dt * 8);
    for (var i = 0; i < 2; i++) {
      R.arms[i].sh.rotation.x += (-2.8 - R.arms[i].sh.rotation.x) * L; R.arms[i].sh.rotation.z += ((i ? -1 : 1) * 0.9 - R.arms[i].sh.rotation.z) * L;
      R.legs[i].hip.rotation.x += ((i ? 0.5 : 0.2) - R.legs[i].hip.rotation.x) * L; R.legs[i].knee.rotation.x += (-0.4 - R.legs[i].knee.rotation.x) * L;
    }
    R.head.rotation.y += (0 - R.head.rotation.y) * L;
    R.mouth.scale.y = 3;
  },
  animPlayer: function (g, dt, t) {
    var R = GEG, car = g.car > 0;
    R.root.visible = !car; CAR.visible = car;
    R.flip.position.y = 1.0;
    var blink = g.inv > 0 && Math.floor(g.inv * 12) % 2 === 0;
    if (car) {
      CAR.position.set(g.px, g.py + (g.carDrop || 0) * 6, 0);
      var lean = clamp(((g.lane - 1) * LANE - g.px) * 0.12, -0.25, 0.25);
      CAR.rotation.z = -lean * 0.6; CAR.rotation.y = lean * 0.6;
      CAR.rotation.x = g.air ? -0.12 : Math.sin(g.run * 1.4) * 0.012;
      CAR.position.y += g.air ? 0 : Math.abs(Math.sin(g.run * 1.4)) * 0.03;
      if (!CAR.refs) indexRefs(CAR);
      for (var w = 0; w < CAR.refs.wheel.length; w++) CAR.refs.wheel[w].rotation.x -= (g.sp || 13) * dt / 0.36;
      CAR.refs.packet[0].rotation.z = Math.sin(t * 9) * 0.05;
      CAR.visible = !(blink && g.inv > 0);
      this.bubbleAt(g, CAR.position.x, CAR.position.y + 2.4, 0);
      return;
    }
    R.root.position.set(g.px, g.py, g.zpos || 0);
    R.root.visible = !blink;
    var drone = g.fx.drone > 0, sl = g.slide > 0, air = g.air && !drone;
    var s = Math.sin(g.run), c = Math.cos(g.run);
    var pelY = 1.0, upX = 0.16, upY = 0, legA = [0, 0], kneeA = [0, 0], armX = [0, 0], armZ = [0.15, -0.15], elb = [0.3, 0.3], headX = 0;
    if (drone) {
      legA = [Math.sin(t * 3) * 0.25, -Math.sin(t * 3) * 0.25]; kneeA = [-0.4, -0.5]; armX = [-3.0, -3.0]; armZ = [-0.15, 0.15]; elb = [0.1, 0.1]; upX = 0;
    } else if (sl) {
      pelY = 0.8; upX = 1.1; legA = [1.25, 0.95]; kneeA = [-0.05, -0.75]; armX = [-0.3, -2.7]; armZ = [1.1, -0.3]; elb = [0.2, 0.6]; headX = -0.6;
    } else if (air) {
      var tuck = g.flipT >= 0 ? 1 : 0.4;
      legA = [1.0 * tuck + 0.2, 0.85 * tuck + 0.1]; kneeA = [-1.8 * tuck - 0.2, -1.8 * tuck - 0.2]; armX = [-2.4, -2.6]; armZ = [0.5, -0.5]; elb = [0.8 * tuck, 0.8 * tuck]; upX = 0.1 + 0.45 * tuck; headX = 0.2 * tuck;
    } else {
      legA = [s * 0.9, -s * 0.9];
      kneeA = [-(Math.max(0, -c) * 1.4 + 0.15), -(Math.max(0, c) * 1.4 + 0.15)];
      armX = [-s * 1.0, s * 1.0]; elb = [1.2 + s * 0.25, 1.2 - s * 0.25];
      pelY = 1.0 + Math.abs(c) * 0.08; upX = 0.22; upY = s * 0.18; headX = Math.abs(c) * 0.05;
    }
    var L = Math.min(1, dt * (air || sl ? 14 : 30));
    R.pelvis.position.y += (pelY - R.pelvis.position.y) * L;
    R.upper.rotation.x += (upX - R.upper.rotation.x) * L;
    R.upper.rotation.y += (upY - R.upper.rotation.y) * L;
    R.pelvis.rotation.y = -upY * 0.5;
    for (var i = 0; i < 2; i++) {
      R.legs[i].hip.rotation.x += (legA[i] - R.legs[i].hip.rotation.x) * L;
      R.legs[i].knee.rotation.x += (kneeA[i] - R.legs[i].knee.rotation.x) * L;
      R.legs[i].foot.rotation.x = air ? 0.4 : -R.legs[i].knee.rotation.x * 0.25;
      R.arms[i].sh.rotation.x += (armX[i] - R.arms[i].sh.rotation.x) * L;
      R.arms[i].sh.rotation.z += (armZ[i] - R.arms[i].sh.rotation.z) * L;
      R.arms[i].el.rotation.x += (elb[i] - R.arms[i].el.rotation.x) * L;
    }
    var fr = 0, fy = 0;
    if (air && g.flipT >= 0) {
      var dur = g.flipN > 1 ? 0.9 : 0.55, p = Math.min(1, g.flipT / dur), e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      var ang = e * Math.PI * 2 * g.flipN;
      if (g.flipType === 0) fr = -ang; else if (g.flipType === 2) fr = ang; else fy = ang;
    }
    R.flip.rotation.x = fr; R.flip.rotation.y = fy;
    R.model.rotation.y += ((sl ? -1.15 : 0) - R.model.rotation.y) * Math.min(1, dt * 16);
    R.flip.rotation.z = g.hitT > 0 ? Math.sin(g.hitT * 30) * 0.25 * g.hitT : 0;
    var lean = clamp(((g.lane - 1) * LANE - g.px) * 0.15, -0.3, 0.3);
    R.root.rotation.z = -lean; R.root.rotation.y = lean * 0.4;
    var land = g.land || 0;
    R.root.scale.set(1 + land * 1.2, 1 - land * 1.6, 1 + land * 1.2);
    var f = g.fat || 0;
    R.torso.scale.set(1 + f * 0.075, 1 + f * 0.02, 0.86 * (1 + f * 0.075));
    R.mouth.scale.y = g.chew > 0 ? 1 + Math.abs(Math.sin(g.chew * 30)) * 4 : 1;
    var look = (g.bubble && g.bubble.t > 0 && !air && !sl && !drone) ? Math.PI * 0.8 : 0;
    R.head.rotation.y += (look - R.head.rotation.y) * Math.min(1, dt * 8);
    R.head.rotation.x += (headX - R.head.rotation.x) * L;
    R.brows[0].rotation.z = g.hitT > 0 ? 0.4 : 0; R.brows[1].rotation.z = g.hitT > 0 ? -0.4 : 0;
    R.helmet.visible = !!g.helmet;
    R.drone.visible = drone;
    if (drone) { for (var r = 0; r < 4; r++) R.rotors[r].rotation.y += dt * 40; R.drone.position.y = 3.0 + Math.sin(t * 4) * 0.06; R.drone.rotation.z = Math.sin(t * 2) * 0.05; }
    var en = g.fx.energy > 0;
    R.aura.material.opacity += ((en ? 0.55 + 0.2 * Math.sin(t * 12) : 0) - R.aura.material.opacity) * Math.min(1, dt * 6);
    var sn = g.fx.sneakers > 0;
    for (var q = 0; q < 2; q++) R.shoes[q].material = sn ? emis('#3bd1ff', 1.2) : mat('#f8f9fa', { roughness: 0.45 });
    this.bubbleAt(g, g.px, g.py + 2.75 + (drone ? 0.6 : 0), 0);
  },
  bubbleAt: function (g, x, y, z) {
    var b = $('bubble');
    if (!g.bubble || g.bubble.t <= 0) { b.classList.remove('show'); return; }
    var v = new THREE.Vector3(x, y, z).project(camera);
    b.style.left = ((v.x + 1) / 2 * window.innerWidth) + 'px'; b.style.top = ((1 - v.y) / 2 * window.innerHeight) + 'px';
    if (b.textContent !== g.bubble.text) b.textContent = g.bubble.text;
    b.classList.add('show');
  },

  updHud: function (g) {
    var c = $('coins'), txt = String(g.packets);
    if (c.textContent !== txt) { c.textContent = txt; c.classList.add('pop'); clearTimeout(this._pop); this._pop = setTimeout(function () { c.classList.remove('pop'); }, 90); }
    c.classList.toggle('x2', g.fx.card > 0); $('coinLbl').textContent = g.fx.card > 0 ? 'ПАКЕТИКИ x2' : 'ПАКЕТИКИ';
    $('time').textContent = VS ? fmt(Math.max(0, VS_LIMIT - g.t)) : fmt(g.t); $('fatBar').classList.toggle('hidden', !!VS); $('dist').textContent = Math.floor(g.dist); $('distLbl').textContent = 'МЕТРОВ · рекорд ' + this.best;
    var hs = $('pyshCount'); var i;
    var pt = 'ПЫШКИ ×' + this.pyshki; if (hs.textContent !== pt) hs.textContent = pt;
    $('fatFill').style.width = (g.fat * 10) + '%';
    var list = [];
    if (g.car > 0) list.push(['ГЕГИЧ-МОБИЛЬ', g.car / 30, '#ff6b6b']);
    for (var k in PWDEF) if (g.fx[k] > 0) list.push([PWDEF[k].name, g.fx[k] / (g.fxMax[k] || 1), PWDEF[k].col]);
    if (g.helmet) list.push(['КАСКА', 1, PWDEF.helmet.col]);
    var box = $('powers');
    while (box.children.length < list.length) { var d = document.createElement('div'); d.className = 'pw'; d.innerHTML = '<i></i><span></span><b><u></u></b>'; box.appendChild(d); }
    while (box.children.length > list.length) box.removeChild(box.lastChild);
    for (i = 0; i < list.length; i++) {
      var el = box.children[i];
      el.children[0].style.background = list[i][2]; el.children[1].textContent = list[i][0];
      el.children[2].children[0].style.width = (clamp(list[i][1], 0, 1) * 100) + '%'; el.children[2].children[0].style.background = list[i][2];
      el.classList.toggle('low', list[i][1] < 0.2);
    }
  }
};
