// Game - экраны, главный цикл, меню; задания раннера
// Этап 13: перенесено из game.js без изменений логики (tools/modules/split.mjs). Описание системы - docs/modules/.
import * as THREE from 'three';
import * as QL from '../../core/quality.js';
import { renderFrame } from '../../render/post.js';
import { bakeEnv } from '../../render/env.js';
import { GU } from '../../render/ground.js';
import { LIGHT_K, LOOK, PBR } from '../boot/pre.js';
import { Snd } from '../audio/snd.js';
import { $, BH, DRONE_Y, GRAV, LANE, MENU_HERO, ROAD, SPAWN_Z, cam, camera, clamp, renderer, resize, rnd, scene } from '../state.js';
import { buildCar, buildGegich, buildGuard, freeMesh, prewarm } from '../oldmodes/runnermodels.js';
import { CITY, buildCity, emit, initFx, updateCity, updateFx } from '../oldmodes/runnercity.js';
import { addOutline } from '../render/toon.js';
import { applyTOD } from '../render/sky.js';
import { DeathFX, PROPS, buildProps } from '../oldmodes/runnerdeaths.js';
import { VS } from '../net/transport.js';
import { RACE } from './race.js';
import { menuHeroTick } from '../chars/peopleglue.js';
import { BENCH, fpsHudTick, qualityLowered, qualityScale, raceUiState, saverOn } from '../ui/quality.js';
import { UI } from '../play/citycops.js';
import { GAR3D, bootRace, menuView, uiTick } from '../boot/boot.js';
import { garTick } from '../garage/glue.js';
import { GRUN } from '../oldmodes/runner.js';
import { GVS } from '../oldmodes/versus.js';

export var hudEl, sndBtn, carBtn, Game;
var menuEl, overEl;
/* ================= ИГРА ================= */
export var DISTRICTS = ['Невский проспект', 'Купчино', 'Васильевский остров', 'Дворы-колодцы', 'Дворцовый мост', 'Девяткино', 'Парнас', 'Рубинштейна', 'Петроградка', 'Крестовский'];
export var LINES = ['ом-ном', 'это моё', 'ещё', '*жуёт*', 'вкусно', 'НОМ'];
export var CATCH = 'Я люблю наркотики';
var OB = { babka: { h: 1.25 }, samokat: { h: 1.3 }, kassa: { h: 1.15 }, courier: { h: 1.4 }, icicle: { h: 1.1 }, barrier: { h: 1.05 }, trap: { h: 0.45 }, post: { h: 1.1 } };
export var ENEMY_NAMES = { courier: 'НОВЫЙ ВРАГ: КУРЬЕР', kassa: 'НОВЫЙ ВРАГ: КАССИРША', icicle: 'НОВЫЙ ВРАГ: СОСУЛЬКИ', belaz: 'БЕЛАЗЫ! ЗАБИРАЙСЯ ПО ЛЕСТНИЦЕ', barrier: 'ОГРАЖДЕНИЕ: ПРЫГАЙ ↑', arch: 'РЕМОНТ: ПОДКАТ ↓' };
export var REASONS = {
  babka: 'Снёс бабушку с тележкой. У бабушки перелом, у Гегича - позор.',
  samokat: 'Сбит самокатчиком. Классика.',
  belaz: 'Размазало по решётке БелАЗа. Водитель даже не заметил.',
  guard: 'Споткнулся дважды - охрана догнала и скрутила.',
  courier: 'Влетел в курьера. Термокороб приземлился прямо на голову.',
  icicle: 'Сосулька с крыши. Гегич теперь экспонат Эрмитажа.',
  kassa: 'Кассирша спросила «Пакет нужен?» и упаковала Гегича целиком.',
  barrier: 'Врезался в ограждение. Надо было прыгать.',
  arch: 'Не сделал подкат под ремонтом.'
};

export var GEG, CAR, LIGHT, HEMI, GUARD;
var SHARED = [];
var MPOOL = [
  { k: 'packets', txt: 'Собери {n} пакетиков', ns: [60, 150, 300] },
  { k: 'flips', txt: 'Сделай {n} сальто', ns: [10, 25, 40] },
  { k: 'slides', txt: 'Сделай {n} подкатов', ns: [5, 12, 20] },
  { k: 'dist', txt: 'Пробеги {n} метров', ns: [400, 900, 1600] },
  { k: 'roof', txt: 'Пробеги {n} м по крышам БелАЗов', ns: [30, 80, 150] },
  { k: 'powers', txt: 'Подбери {n} способности', ns: [2, 4, 6] },
  { k: 'car', txt: 'Прокатись на Гегич-мобиле', ns: [1] },
  { k: 'vsWin', txt: 'Победи в онлайн-матче', ns: [1] },
  { k: 'netHits', txt: 'Попади сеткой в Гегича {n} раза (онлайн)', ns: [2, 3] },
  { k: 'trapHits', txt: 'Подставь охраннику ловушку {n} раза (онлайн)', ns: [2, 3] },
  { k: 'chWins', txt: 'Выиграй {n} состязания онлайн', ns: [1, 2] }
];
export var MS = { cur: [] };
export function newMission() {
  var used = MS.cur.map(function (m) { return m && m.k; }), opts = MPOOL.filter(function (p) { return used.indexOf(p.k) < 0; });
  var p = opts[Math.floor(Math.random() * opts.length)], n = p.ns[Math.floor(Math.random() * p.ns.length)];
  return { k: p.k, n: n, txt: p.txt.replace('{n}', n) };
}
export function missionVal(m, g) { if (m.k === 'packets') return g.packets; if (m.k === 'dist') return g.dist; return g.stat[m.k] || 0; }
export function saveMissions() { try { localStorage.setItem('gegich_missions', JSON.stringify(MS.cur.map(function (m) { return { k: m.k, n: m.n, txt: m.txt }; }))); } catch (e) {} }
export function loadMissions() {
  try { var s = JSON.parse(localStorage.getItem('gegich_missions') || 'null'); if (s && s.length === 3) MS.cur = s; } catch (e) {}
  while (MS.cur.length < 3) MS.cur.push(newMission());
  saveMissions();
}
export function renderMissions() {
  var g = Game.g;
  var html = '<div class="mt">ЗАДАНИЯ · награда: ключи от 2104</div>' + MS.cur.map(function (m) { m.done = false; var v = g && Game.screen === 'over' ? Math.min(m.n, Math.floor(missionVal(m, g))) : 0; return '<div class="mi"><span>' + m.txt + '</span><b><u style="width:' + (v / m.n * 100) + '%"></u></b></div>'; }).join('');
  $('missions').innerHTML = html; $('missions2').innerHTML = html;
}
export function flyCoin(it) {
  var v = new THREE.Vector3(it.x, it.y + 0.6, -it.z).project(camera);
  var x = (v.x + 1) / 2 * window.innerWidth, y = (1 - v.y) / 2 * window.innerHeight;
  var d = document.createElement('div'); d.className = 'fly'; d.style.left = x + 'px'; d.style.top = y + 'px';
  document.body.appendChild(d);
  var tgt = $('coinIcon').getBoundingClientRect();
  requestAnimationFrame(function () { d.style.transform = 'translate(' + (tgt.left + 6 - x) + 'px,' + (tgt.top + 6 - y) + 'px) scale(.6)'; d.style.opacity = 0.4; });
  setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 470);
}
export function updCar() { carBtn.innerHTML = '<b>ГЕГИЧ-МОБИЛЬ</b> ×' + Game.cars + '<span>двойной тап / E</span>'; carBtn.classList.toggle('empty', Game.cars <= 0); }

/* исполняемый код (по порядку исходного game.js; зовёт точка сборки) */
export function init() {
menuEl = $('menu'); overEl = $('over'); hudEl = $('hud'); sndBtn = $('snd'); carBtn = $('carBtn');
Game = {
  screen: 'menu', best: 0, cars: 1, g: null, last: 0, demo: { dist: 0, t: 0, run: 0 }, menuCam: 1,

  init: function () {
    var self = this;
    try { this.best = parseInt(localStorage.getItem('gegich_best') || '0', 10) || 0; } catch (e) {}
    try { this.pyshki = parseInt(localStorage.getItem('gegich_pysh') || '0', 10) || 0; } catch (e) { this.pyshki = 0; }
    try { var c = localStorage.getItem('gegich_cars'); this.cars = c === null ? 1 : (parseInt(c, 10) || 0); } catch (e) {}
    resize();
    HEMI = new THREE.HemisphereLight('#a9b4ff', '#5a4048', 0.62 * LIGHT_K); scene.add(HEMI);
    LIGHT = new THREE.DirectionalLight('#ffd0a0', 1.5 * LIGHT_K); LIGHT.castShadow = true;
    LIGHT.shadow.mapSize.set(Math.min(2048, QL.Q.p.shadowMap), Math.min(2048, QL.Q.p.shadowMap)); var sc = LIGHT.shadow.camera; sc.left = -18; sc.right = 18; sc.top = 22; sc.bottom = -14; sc.near = 1; sc.far = 80;
    LIGHT.shadow.bias = -0.0005; LIGHT.shadow.normalBias = 0.02; scene.add(LIGHT); scene.add(LIGHT.target);
    var rim = new THREE.DirectionalLight('#6fa8ff', 0.45 * LOOK.menuK); rim.position.set(6, 6, -20); scene.add(rim);
    if (PBR) { scene.environment = bakeEnv(renderer, LOOK.menuEnv); scene.environmentIntensity = 0.7; }
    buildCity(); initFx();
    GEG = buildGegich(); scene.add(GEG.root);
    CAR = addOutline(buildCar(true), 0.025); CAR.visible = false; scene.add(CAR);
    GUARD = buildGuard(); GUARD.visible = false; scene.add(GUARD);
    applyTOD(0.3);
    updCar();
    buildProps();
    var warm = prewarm(); camera.position.set(0, 4, 8); camera.lookAt(0, 1, -20);
    CAR.visible = GUARD.visible = true; CAR.position.set(-3, 0, -10); GUARD.position.set(3, 0, -10);
    PROPS.bag.visible = PROPS.ice.visible = PROPS.box.visible = PROPS.stars.visible = true; PROPS.bag.position.set(0, 0, -14); PROPS.ice.position.set(2, 0, -14); PROPS.box.position.set(-2, 1, -12); PROPS.stars.position.set(0, 2, -10);
    for (var tk in PROPS.txt) { PROPS.txt[tk].visible = true; PROPS.txt[tk].position.set(0, 3, -12); }
    updateCity(0, 0); renderFrame(renderer, scene, camera, 0.016);
    CAR.visible = GUARD.visible = false; DeathFX.resetGegich();
    for (var wi = 0; wi < warm.length; wi++) freeMesh(warm[wi]);
    GEG.root.rotation.y = 0;
    bootRace();
    function loop(ts) {
      GU.uTime.value = (ts / 1000) % 3600;
      if (self.hold) { self.last = 0; requestAnimationFrame(loop); return; } // #debug: кадры рисует тест вручную
      var cap = QL.fpsCap(saverOn()); // 11.3: потолок кадров 120 (экономия батареи 30); кадр экрана пропускаем, если рано
      if (cap) { var iv = 1000 / cap; if (self.nextT && ts < self.nextT - Math.min(2, iv * 0.1)) { requestAnimationFrame(loop); return; } self.nextT = self.nextT && ts - self.nextT < iv ? self.nextT + iv : ts + iv; } else self.nextT = 0; // 144 Гц и потолок 120 - иногда кадр пропускаем, в среднем 120
      var raw = self.last ? (ts - self.last) / 1000 : 0.016, dt = Math.min(0.05, raw);
      self.last = ts;
      try { if (BENCH.active) BENCH.tick(raw); else if (RACE.active) { if (!RACE.paused) RACE.tick(dt); } else self.tick(dt); } catch (e) { if (window.console) console.error(e); }
      QL.watch(raw, RACE.active && !RACE.paused && !BENCH.active, qualityScale, qualityLowered, cap); fpsHudTick(raw); raceUiState(); uiTick(raw);
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
  },
  saveCars: function () { try { localStorage.setItem('gegich_cars', String(this.cars)); } catch (e) {} updCar(); },

  setScreen: function (screen, stats) {
    this.screen = screen;
    menuEl.classList.toggle('hidden', screen !== 'menu');
    overEl.classList.toggle('hidden', screen !== 'over');
    carBtn.classList.toggle('hidden', screen !== 'play');
    $('vsBar').classList.toggle('hidden', !(VS && screen === 'play'));
    $('abil').classList.toggle('hidden', !(VS && screen === 'play')); $('radar').classList.toggle('hidden', !(VS && screen === 'play'));
    if (VS) carBtn.classList.add('hidden');
    $('pyshCount').classList.toggle('hidden', !!VS);
    hudEl.classList.toggle('on', screen === 'play' || screen === 'over');
    if (screen !== 'play') renderMissions();
    if (stats) {
      $('reason').textContent = stats.reason; $('sPackets').textContent = stats.packets; $('sMeters').textContent = stats.meters;
      $('sTime').textContent = stats.time; $('sBelaz').textContent = stats.belaz; $('sBest').textContent = stats.best;
      $('newrec').classList.toggle('hidden', !stats.rec);
    }
  },
  clearItems: GRUN.clearItems,
  startGame: GRUN.startGame,
  showHint: GRUN.showHint,
  banner: function (text, lbl) { var b = $('banner'); $('bannerTxt').textContent = text; $('bannerLbl').textContent = lbl || 'РАЙОН'; b.classList.remove('show'); void b.offsetWidth; b.classList.add('show'); },
  toast: function (text, color) {
    var box = $('toasts'), d = document.createElement('div'); d.className = 'toast'; d.textContent = text; d.style.color = color || '#ffd23f';
    box.appendChild(d); while (box.children.length > 3) box.removeChild(box.firstChild);
    setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 1700);
  },
  say: function (text) { if (this.g) this.g.bubble = { text: text, t: 1.8 }; },
  flash: function (col, k) { var f = $('flash'); f.style.transition = 'none'; f.style.background = col; f.style.opacity = k || 0.45; void f.offsetWidth; f.style.transition = 'opacity .45s'; f.style.opacity = 0; },
  live: function () { var g = this.g; return g && !g.over && this.screen === 'play'; },
  move: GRUN.move,
  doJump: GRUN.doJump,
  jump: GRUN.jump,
  down: GRUN.down,
  useCar: GRUN.useCar,
  enemyKind: GRUN.enemyKind,
  announce: GRUN.announce,
  add: GRUN.add,
  dropMesh: GRUN.dropMesh,
  makeEnemy: GRUN.makeEnemy,
  makeBelaz: GRUN.makeBelaz,
  pickPower: GRUN.pickPower,
  placePickups: GRUN.placePickups,
  coinTrail: GRUN.coinTrail,
  spawnSegment: GRUN.spawnSegment,
  spawnTrains: GRUN.spawnTrains,
  spawnRow: GRUN.spawnRow,
  grant: GRUN.grant,
  collect: GRUN.collect,
  smashing: GRUN.smashing,
  knock: GRUN.knock,
  hit: GRUN.hit,
  toRoof: GRUN.toRoof,
  stumble: GRUN.stumble,
  die: GRUN.die,
  finishDeath: GRUN.finishDeath,
  revive: GRUN.revive,
  savePysh: GRUN.savePysh,
  surf: GRUN.surf,
  place: GRUN.place,

  tick: function (dt) {
    var g = this.g, playing = this.live(), i, it, t;
    if (playing) {
      var fx = g.fx;
      g.t += dt; t = g.t;
      for (var k in fx) if (fx[k] > 0) fx[k] = Math.max(0, fx[k] - dt);
      if (g.inv > 0) g.inv -= dt;
      if (g.hitT > 0) g.hitT -= dt;
      if (g.car > 0) { g.car -= dt; if (g.car <= 0) { this.toast('ЖИГА УЕХАЛА', '#aab0bc'); g.inv = Math.max(g.inv, 1); emit('smoke', g.px, 1, 0, '#777', 10, 1, 1.2, 1, true); } }
      var sp = Math.min(30, 13 + g.t * 0.1);
      if (fx.energy > 0) sp *= 1.25;
      if (fx.drone > 0) sp *= 1.15;
      if (g.car > 0) sp *= 1.08;
      if (g.slowT > 0) { g.slowT -= dt; sp *= 0.55; }
      if (g.stunT > 0) { g.stunT -= dt; sp *= 0.05; }
      if (g.sprintT > 0) { g.sprintT -= dt; sp *= 1.3; }
      g.sp = sp; g.dist += sp * dt;
      Snd.intense = fx.energy > 0 || fx.drone > 0 || g.car > 0;
      var nd = Math.floor(g.dist / 350) % DISTRICTS.length;
      if (nd !== g.district) { g.district = nd; this.banner(DISTRICTS[nd]); }
      if (g.bubble.t > 0) g.bubble.t -= dt;
      ['chew', 'land', 'slide', 'kick', 'coyote', 'jumpBuf', 'carDrop'].forEach(function (key) { if (g[key] > 0) g[key] = Math.max(0, g[key] - dt * (key === 'kick' ? 2 : (key === 'carDrop' ? 2.5 : 1))); });
      if (g.fatMsg && g.fat > 0) g.fat = Math.max(0, g.fat - dt * 0.02);
      // движение объектов
      for (i = 0; i < g.items.length; i++) {
        it = g.items[i];
        it.pz = it.z;
        if (it.vanish !== undefined) { it.vanish -= dt; continue; }
        if (it.fly) { it.x += it.fvx * dt; it.y += it.fvy * dt; it.fvy -= 24 * dt; it.rot += 8 * dt; it.z -= sp * dt * 0.3; continue; }
        it.z -= (sp + (it.vz || 0)) * dt;
        if (it.kind === 'courier') { if (!it.switched && it.z < 24) { it.switched = true; it.lane = it.to; } it.x += ((it.lane - 1) * LANE - it.x) * Math.min(1, 4 * dt); }
        if (it.kind === 'icicle') it.y = clamp((it.z - 6) * 0.45, 0, 9);
        if (it.kind === 'belaz' && it.z > 6 && it.z < 50 && Math.random() < 0.08) emit('smoke', it.x + 0.75, BH + 1, -(it.z + it.ramp + 1.2), '#777', 1, 0.3, 1.6, 1.5, true);
        if (it.kind === 'coin' && !it.dead && fx.magnet > 0 && it.z < 20 && it.z > -1) {
          var m = Math.min(1, 9 * dt);
          it.x += (g.px - it.x) * m; it.y += (g.py + 0.3 - it.y) * m; it.z += (0 - it.z) * Math.min(1, 6 * dt);
        }
      }
      // игрок, опора и прыжки
      var tx = (g.lane - 1) * LANE;
      g.px += (tx - g.px) * Math.min(1, 13 * dt);
      var ground = 0, gIt = null, wallIt = null;
      for (i = 0; i < g.items.length; i++) {
        it = g.items[i];
        if (it.kind !== 'belaz' || it.dead || Math.abs(it.x - g.px) > 0.95) continue;
        var sh = this.surf(it); if (sh > ground) { ground = sh; gIt = it; }
      }
      g.groundY = ground;
      if (fx.drone > 0) { g.py += (Math.max(DRONE_Y, ground + 1.2) - g.py) * Math.min(1, 4 * dt); g.vy = 0; g.air = true; g.slide = 0; g.flipT = -1; }
      else {
        if (g.wasDrone) { g.inv = Math.max(g.inv, 1.3); g.vy = 0; g.flipT = -1; }
        if (!g.air) {
          if (ground > g.py + 0.02) { if (ground - g.py < 1.0) g.py = ground; else wallIt = gIt; }
          else if (ground < g.py - 0.05) { g.air = true; g.vy = 0; g.coyote = 0.14; g.flipT = -1; }
        }
        if (g.air) {
          g.vy -= GRAV * dt; g.py += g.vy * dt;
          if (g.vy > 0 && g.py < ground && ground - g.py < 0.95) g.py = ground;
          if (g.flipT >= 0) g.flipT += dt;
          if (g.py <= ground && g.vy <= 0) {
            if (ground - g.py < 1.0) {
              g.py = ground; g.vy = 0; g.air = false; g.land = 0.15; g.flipT = -1;
              emit('dust', g.px, g.py + 0.05, 0, ground > 1 ? '#ffd27a' : '#c8d4e6', 14, 3, 0.45, 1); Snd.land();
              if (g.slideQ) { g.slide = 0.75; g.slideQ = false; }
              if (g.jumpBuf > 0) this.doJump();
            } else wallIt = gIt;
          }
        }
      }
      if (wallIt && fx.drone <= 0) {
        var frontal = -wallIt.z < 1.3 && Math.abs(g.px - tx) < 0.4;
        if (g.inv <= 0) this.hit(wallIt, !frontal);
        else if (!g.over && frontal) this.toRoof();
      }
      g.wasDrone = fx.drone > 0;
      g.run += dt * (7 + sp * 0.42);
      g.splashT -= dt;
      if (g.splashT <= 0 && !g.air && g.car <= 0) { g.splashT = 0.1; emit('dust', g.px + rnd(-0.2, 0.2), g.py + 0.05, 0.1, g.slide > 0 ? '#ffe2a8' : '#b9c9e0', g.slide > 0 ? 6 : 2, 2, 0.35, 1.2); }
      if (g.car > 0 && Math.random() < 0.5) emit('smoke', g.px + 0.5, g.py + 0.3, 2.2, '#777', 1, 0.4, 0.9, 0.5, true);
      if (fx.energy > 0 && Math.random() < 0.6) emit('spark', g.px + rnd(-0.5, 0.5), g.py + rnd(0.2, 1.8), rnd(-0.3, 0.3), '#7CFF4F', 1, 1, 0.4, 1);
      // спавн
      var guardN = 0;
      while (g.dist + SPAWN_Z >= g.cursor && guardN++ < 6) { g.wpos = g.cursor; g.cursor += this.spawnSegment(g.cursor - g.dist); }
      // столкновения
      var pr = g.car > 0 ? 1.0 : 0.85;
      for (i = 0; i < g.items.length; i++) {
        it = g.items[i];
        if (it.fly || it.dead || it.kind === 'belaz' || it.kind === 'bigarch' || it.vanish !== undefined) continue;
        var len = it.len || 0.5, pz = it.pz === undefined ? it.z : it.pz;
        if (!(Math.min(pz, it.z) < 0.5 && Math.max(pz, it.z) + len > -0.5)) continue;
        var dx = Math.abs(it.x - g.px);
        if (it.kind === 'coin') {
          if (dx < pr + 0.1 && Math.abs(it.y - (g.py + 0.3)) < 1.3) { it.dead = true; this.collect(it); }
        } else if (it.kind === 'power') {
          if (dx < pr + 0.2 && Math.abs(g.py - it.y) < 2.6) { it.dead = true; this.grant(it.type, it); }
        } else if (it.kind === 'keys') {
          if (dx < pr + 0.2 && Math.abs(g.py - it.y) < 2.6) {
            it.dead = true; this.cars++; this.saveCars();
            emit('spark', it.x, 1.2, 0, '#7bdff2', 40, 6, 0.8, 3); Snd.power(); this.flash('#7bdff2', 0.35);
            this.toast('КЛЮЧИ ОТ 2104! +1', '#7bdff2');
          }
        } else if (g.py > 2.4 || dx >= pr || fx.drone > 0) {
          continue;
        } else {
          if (it.kind === 'arch') { if (g.slide > 0 || g.py > 2.6) continue; }
          else if (it.kind === 'icicle') { if (it.y > 0.4 || g.py > 1.0) continue; }
          else { var ob = OB[it.kind]; if (ob && g.py > ob.h - 0.35) continue; }
          this.hit(it, pz < 0.45 && Math.abs(g.px - tx) > 0.25);
          if (g.over) break;
        }
      }
      var self = this;
      g.items = g.items.filter(function (it) {
        var keep = it.vanish !== undefined ? it.vanish > 0 : (it.fly ? (it.y > -4 && it.z > -8) : (!it.dead && it.z + (it.len || 0.5) > -9));
        if (!keep) self.dropMesh(it);
        return keep;
      });
      for (i = 0; i < g.items.length; i++) this.place(g.items[i], t);
      updateCity(g.dist, dt);
      if (g.py > 3 && !g.air) g.stat.roof += sp * dt;
      g.tod = g.t / 160;
      var td = applyTOD(g.tod);
      if (td.name !== g.todName) { g.todName = td.name; this.banner(td.name, 'ВРЕМЯ СУТОК'); }
      if (VS) this.vsTick(g, dt, t);
      else {
        if (g.chase > 0) g.chase -= dt;
        this.animGuard(g, dt, t);
        this.checkMissions(g);
        this.animPlayer(g, dt, t);
      }
      updateFx(dt, sp);
      this.updateCam(g, dt, false);
      this.updHud(g);
    } else {
      var dm = this.demo; dm.t += dt; t = dm.t;
      if (!g || this.screen === 'menu') {
        Snd.intense = false;
        // этап 5.3: гараж - своя сцена (бокс ГСК), улица раннера не обновляется и не рисуется
        if (UI.garage) { garTick(dt); this.updateCam(null, dt, true); renderFrame(renderer, GAR3D.room.scene, camera, dt); return; }
        updateCity(dm.dist, dt);
        applyTOD(0.3 + Math.sin(t * 0.05) * 0.02);
        GUARD.visible = false;
        this.menuIdle(dt, t);
        updateFx(dt, 0);
        this.updateCam(null, dt, true);
      } else {
        // кинематографичная смерть
        if (g.vsFreeze) { updateFx(dt, 0); if (VS && VS.role === 'guard') this.animLocalGuard(g, dt, g.t + dm.t, true); this.updateCam(g, dt, false); }
        else {
        g.deathT += dt;
        if (g.deathT > 2.6 && this.screen === 'play') this.finishDeath();
        var slow = Math.max(0, 1 - g.deathT * 1.5);
        g.sp = (g.sp || 13) * Math.pow(0.0005, dt);
        g.dist += g.sp * dt;
        for (i = 0; i < g.items.length; i++) { var di = g.items[i]; if (di.deathAnim) continue; if (!di.fly && di.vanish === undefined) di.z -= g.sp * dt; else if (di.fly) { di.x += di.fvx * dt * slow; di.y += di.fvy * dt * slow; di.fvy -= 24 * dt; } this.place(di, g.t + dm.t); }
        updateCity(g.dist, dt);
        DeathFX.tick(g, dt);
        if (g.deathKind !== 'guard' && g.chaseAtDeath) { g.chase = 1; this.animGuard(g, dt, g.t + dm.t, true); } else if (g.deathKind !== 'guard') GUARD.visible = false;
        if (g.bubbleAnchor && g.bubble.t > 0) { g.bubble.t -= dt * 0.3; this.bubbleAt(g, g.bubbleAnchor[0], g.bubbleAnchor[1], g.bubbleAnchor[2]); }
        updateFx(dt, g.sp);
        this.updateCam(g, dt, false, true);
        if (!g.bubbleAnchor || g.bubble.t <= 0) $('bubble').classList.remove('show');
        }
      }
    }
    var rp = CITY.rain.geometry.attributes.position.array;
    for (var r = 0; r < rp.length; r += 6) { rp[r + 1] -= 26 * dt; rp[r + 4] -= 26 * dt; if (rp[r + 1] < 0) { var y0 = rnd(22, 30); rp[r + 4] = y0 - 0.7; rp[r + 1] = y0; } }
    CITY.rain.geometry.attributes.position.needsUpdate = true;
    CITY.rain.position.x = camera.position.x;
    renderFrame(renderer, scene, camera, dt);
  },

  updateCam: function (g, dt, menu, death) {
    var k = Math.min(1, 5 * dt);
    if (death) {
      var dc = DeathFX.cam(g); dc[0].x = clamp(dc[0].x, -ROAD + 0.2, ROAD - 0.2);
      camera.position.lerp(dc[0], Math.min(1, 2.5 * dt));
      if (!this._lookAt) this._lookAt = dc[1].clone();
      this._lookAt.lerp(dc[1], Math.min(1, 4 * dt));
      if (cam.shake > 0) { camera.position.x += rnd(-1, 1) * cam.shake * 0.3; camera.position.y += rnd(-1, 1) * cam.shake * 0.3; cam.shake = Math.max(0, cam.shake - dt * 1.5); }
      camera.fov += (camera.userData.baseFov - 6 - camera.fov) * k; camera.updateProjectionMatrix();
      camera.lookAt(this._lookAt);
      return;
    }
    if (menu) {
      this.menuCam = Math.min(1, this.menuCam + dt);
      menuView();
      if (UI.garage) {
        var gm = GAR3D.cur, gk = gm ? Math.max(1, gm.L / 4.3) : 1, gh = gm ? Math.max(0, gm.H - 1.45) : 0;
        camera.position.lerp(new THREE.Vector3(1.1 * gk, 1.0 + 1.1 * gk + gh * 0.7, -6 + 7.6 * gk), Math.min(1, dt * 4));
        camera.fov = camera.userData.baseFov; camera.updateProjectionMatrix();
        camera.lookAt(0, 0.45 + 0.1 * gk + gh * 0.45, -6);
        LIGHT.position.set(-10, 20, 4); LIGHT.target.position.set(0, 0, -6);
        return;
      }
      var a = this.demo.t * 0.15;
      var px = Math.sin(a) * 3.4, pz = -5.2 + Math.cos(a) * 0.6;
      camera.position.lerp(new THREE.Vector3(px, 2.3, pz), k * 0.6);
      camera.fov = camera.userData.baseFov; camera.updateProjectionMatrix();
      camera.lookAt(0, 1.6, 0);
      LIGHT.position.set(-10, 20, 10); LIGHT.target.position.set(0, 0, -6);
      return;
    }
    if (camera.view && camera.view.enabled) camera.clearViewOffset();
    cam.x += (g.px * 0.55 - cam.x) * Math.min(1, 6 * dt);
    var far = VS && VS.role === 'gegich' && !VS.ended;
    cam.y += ((far ? 5.0 : 3.95) + g.py * 0.72 - cam.y) * k;
    var sx = cam.shake > 0 ? rnd(-1, 1) * cam.shake * 0.5 : 0, sy = cam.shake > 0 ? rnd(-1, 1) * cam.shake * 0.4 : 0;
    if (cam.shake > 0) cam.shake = Math.max(0, cam.shake - dt * 1.5);
    var target = new THREE.Vector3(cam.x + sx, cam.y + sy, far ? 9.8 : 7.0);
    camera.position.lerp(target, this.screen === 'play' && g.t < 1.0 ? Math.min(1, 5 * dt) : 1);
    var fovT = (far ? 5 : 0) + camera.userData.baseFov + (g.kick || 0) * 7 + clamp((g.sp - 13) / 17, 0, 1) * 6;
    camera.fov += (fovT - camera.fov) * k; camera.updateProjectionMatrix();
    camera.lookAt(cam.x * 0.7, 1.45 + g.py * 0.75, -14);
    this._lookAt = new THREE.Vector3(g.px, g.py + 1, 0);
    camera.rotateZ(clamp(((g.lane - 1) * LANE - g.px) * 0.02, -0.05, 0.05));
    LIGHT.position.set(g.px - 10, 22, 8); LIGHT.target.position.set(g.px, 0, -8);
  },
  startVersus: GVS.startVersus,
  vsGap: GVS.vsGap,
  vsAbilityDefs: GVS.vsAbilityDefs,
  vsAbility: GVS.vsAbility,
  vsHitConfirm: GVS.vsHitConfirm,
  vsNets: GVS.vsNets,
  vsChallenges: GVS.vsChallenges,
  vsChScore: GVS.vsChScore,
  vsResolveChallenge: GVS.vsResolveChallenge,
  vsTick: GVS.vsTick,
  vsEnd: GVS.vsEnd,
  vsShowResult: GVS.vsShowResult,
  animRemoteGuard: GVS.animRemoteGuard,
  animLocalGuard: GVS.animLocalGuard,
  poseGuard: GVS.poseGuard,
  animRemoteGegich: GVS.animRemoteGegich,
  animGuard: GVS.animGuard,
  checkMissions: GRUN.checkMissions,
  menuIdle: function (dt, t) {
    if (MENU_HERO) { menuHeroTick(dt); GEG.root.visible = false; CAR.visible = false; return; }
    var R = GEG; R.root.visible = true; CAR.visible = false;
    R.root.position.set(0, 0, 0); R.root.rotation.set(0, 0, 0); R.root.scale.set(1, 1, 1);
    var cyc = t % 6, L = Math.min(1, dt * 10);
    var st = { pel: 1.0 + Math.sin(t * 2) * 0.015, up: 0.02 + Math.sin(t * 2) * 0.02, legs: [[0, 0], [0, 0]], arms: [[0, 0.12, 0], [0, -0.12, 0]], head: [Math.sin(t * 0.7) * 0.35, Math.sin(t * 1.3) * 0.05] };
    var flipA = 0, jumpY = 0;
    if (cyc > 1.0 && cyc < 2.6) { var wv = (cyc - 1.0) / 1.6; st.arms[1] = [-2.7, -0.35 + Math.sin(t * 14) * 0.35, 0.4]; st.head = [0.15, -0.1]; }
    if (cyc > 3.6 && cyc < 4.4) {
      var p = (cyc - 3.6) / 0.8; jumpY = Math.sin(p * Math.PI) * 1.6;
      flipA = -(p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2) * Math.PI * 2;
      st.legs = [[1.1, -1.8], [0.9, -1.8]]; st.arms = [[-2.5, 0.5, 0], [-2.5, -0.5, 0]];
    }
    R.root.position.y = jumpY; R.flip.rotation.x = flipA;
    R.pelvis.position.y += (st.pel - R.pelvis.position.y) * L; R.upper.rotation.x += (st.up - R.upper.rotation.x) * L; R.upper.rotation.y = 0;
    for (var i = 0; i < 2; i++) {
      R.legs[i].hip.rotation.x += (st.legs[i][0] - R.legs[i].hip.rotation.x) * L; R.legs[i].knee.rotation.x += (st.legs[i][1] - R.legs[i].knee.rotation.x) * L;
      R.arms[i].sh.rotation.x += (st.arms[i][0] - R.arms[i].sh.rotation.x) * L; R.arms[i].sh.rotation.z += (st.arms[i][1] - R.arms[i].sh.rotation.z) * L; R.arms[i].el.rotation.x += (st.arms[i][2] - R.arms[i].el.rotation.x) * L;
    }
    R.head.rotation.y += (st.head[0] - R.head.rotation.y) * L; R.head.rotation.x += (st.head[1] - R.head.rotation.x) * L;
    R.helmet.visible = false; R.drone.visible = false; R.aura.material.opacity = 0;
    R.mouth.scale.y = 1;
  },
  animDeath: GRUN.animDeath,
  animPlayer: GRUN.animPlayer,
  bubbleAt: GRUN.bubbleAt,
  updHud: GRUN.updHud
};
}
