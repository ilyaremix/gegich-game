// старая погоня: Вася, бандиты, капсулы, задания, глюки
// Этап 13: перенесено из game.js без изменений логики (tools/modules/split.mjs). Описание системы - docs/modules/.
import * as THREE from 'three';
import trackUrl from '../../assets/track.mp3?url';
import { punch as postPunch } from '../../render/post.js';
import { P as PREF } from '../../core/prefs.js';
import * as PROFILE from '../../ui/profile.js';
import { playEvent } from '../../play/race.js';
import { cityOffense, cityHud } from '../../play/city.js';
import { voiceRegister } from '../../audio/voices.js';
import { LOOK } from '../boot/pre.js';
import { Snd } from '../audio/snd.js';
import { $, CylG, GLOW, cachedTex, canvasTex, clamp, glow, mat, pick, rbox, rnd, textTex } from '../state.js';
import { TOON_GRAD } from '../render/toon.js';
import { netSend } from '../net/transport.js';
import { IS_TOUCH } from '../net/lobby.js';
import { RW, rwInBuilding, rwLOS } from '../world/rw.js';
import { rwBaseY, rwGroundH, rwInWater, rwJuncNear, rwNearRound, rwVertsNear } from '../world/rwgraph.js';
import { TASKS_WIN, ULT_COST, VC_TOON, vcCollapse, vcMats } from '../vehicles/vcmodel.js';
import { RACE } from '../core/race.js';
import { RA, rSay } from '../core/racectl.js';
import { pplNpcAnim, pplNpcClip, raceVasyaHero } from '../chars/peopleglue.js';
import { raceUlt4 } from './ults.js';
import { srOn } from './street.js';
import { racePerk } from '../garage/glue.js';
import { milMinimap } from '../sbx/milbots.js';


/* =====================================================================
   ГОНКА v2: бандиты с пулемётами, Вася с бустом и треком, капсулы,
   ящики-сюрпризы, ульты, задания, камеры, шлагбаумы, глюки
   ===================================================================== */
var TRACK_URL = trackUrl;
/* ---------- фразочки ---------- */
var VASYA_LINES = [
  'Я видел, как голубь обогнал ласточку на самокате!', 'Гегич, верни мой кетчуп! Это был подарок от Луны!', 'Нева - это просто очень длинная лужа, мне дед сказал!',
  'Я вчера разговаривал с батоном. Он всё понял!', 'Полиция, я вам не Вася, я Василий Третий!', 'Кто спрятал мои тапки в Эрмитаже?!',
  'Пышки правят миром! Запомните это!', 'Я жду маршрутку с две тысячи седьмого года!', 'Жигули - это ламборгини для души!',
  'Эй, водила! У тебя колесо круглое!', 'Я продал голубя за три крышки от кефира!', 'Велосипед придумали гуси, я точно знаю!',
  'Где тут выход из Питера? Я с понедельника ищу!', 'Я тоже когда-то был машиной!', 'Кетчуп - это соус, а я - личность!',
  'Сегодня вторник? Тогда я ещё не проснулся!', 'Гегич, ты пакет забыл! А, нет, это моя душа!', 'Мост развели, а меня нет! Обидно!',
  'Купите слона! Ну хоть семечку купите!', 'Я король шавермы! На колени, голуби!', 'У меня есть план. Но он в другой куртке!',
  'Я разговариваю с фонарями. Они хотя бы светятся, когда я прихожу!', 'Если долго смотреть на Неву, Нева начнёт смотреть на тебя!',
  'Вчера меня укусил комар. Сегодня я комар!', 'Мне сосед сказал, что я странный. А у самого четыре колеса!',
  'Я видел НЛО. Оно припарковалось на газоне, представляешь?!', 'Кто здесь главный? Я? Отлично, тогда всем пышки!',
  'Тсс! Асфальт подслушивает!', 'Я на диете. Ем только то, что падает с неба!', 'Не трогай мои капсулы, они мне маршрут показывают!'
];
var VASYA_CALL = ['Тормози, братан! Встань на кружок!', 'Эй, Жига! Сюда! На кружочек вставай!', 'Стой-стой-стой! У меня для тебя кое-что есть!', 'Притормози, я тебе ускорение дам!'];
var VASYA_GIVE = ['Держи, братан! Только никому!', 'Вот, это заряжает лучше трёх энергетиков!', 'Это мой фирменный буст! Газуй!', 'Бери, пока я добрый! И пока я тут!'];
var VASYA_BAD = ['Ой... кажется, это был не тот пакетик...', 'Упс. Этот я на солнце забыл...', 'Странно, раньше он был белый...'];
var VASYA_COP = ['Менты! А, нет, это мороженщик!', 'Товарищ полицейский, у вас мигалка мигает!', 'Не стреляйте, я просто дерево!', 'Полиция! Я ничего не видел! Я вообще моргаю!'];
var VASYA_GEG = ['Гегич! Подкинь до Луны, плачу семечками!', 'Гегич, газуй! Они близко! Или далеко! Я не вижу!', 'О, Жигули! Моя первая любовь!', 'Гегич, ты легенда! Распишись мне на кепке!'];
var VASYA_DODGE = ['Аааа! Мои семечки!', 'Эй! Я пешеход высшей категории!', 'Чуть не задавили легенду!', 'Вжух! Я как ниндзя!'];
export var MEGAPHONE = ['Водитель Жигулей, прижмитесь к обочине!', 'Гегич, отдай пакеты по-хорошему!', 'Гражданин, вы превысили скорость поедания пышек!',
  'ВАЗ две тысячи сто четыре, заглушите двигатель!', 'Не заставляйте меня включать крякалку!', 'Гегич, у тебя фара не горит! Шучу, стоять!',
  'Внимание! Разыскивается Жига с пакетами!', 'Гегич, мама звонила, сказала - сдавайся!', 'Это последнее предупреждение! Ну, предпоследнее!', 'Всем постам! Жига уходит дворами!'];
export var GEG_HORN = ['ПИ-ПИ! ДОРОГУ ЛЕГЕНДЕ!', 'ПИЛИК-ПИЛИК!', 'ЖИГА ИДЁТ НА РЕКОРД!', 'ТУ-ТУ, Я ПОЕЗД!'];
var GEG_PACK = ['ПАКЕТ МОЙ!', 'ДОСТАВКА ПО-ГЕГИЧЕВСКИ!', 'КЛИЕНТ ДОВОЛЕН!', 'ЕЩЁ ТЁПЛЫЙ!'];
export var TRAFFIC_LINES = ['ЭЙ, КУДА ПРЁШЬ?!', 'У МЕНЯ КРЕДИТ ЗА МАШИНУ!', 'ПРАВА КУПИЛ?!', 'Я ЖЕ С ДАЧИ ЕДУ!', 'МОЯ ЛАСТОЧКА!', 'ВИДЕОРЕГИСТРАТОР ВСЁ ПИШЕТ!'];
var BANDIT_LINES = ['Стоять, Жига!', 'Пакеты гони!', 'Это наш район!', 'Тра-та-та, я художник!', 'Полиция? Не слышали!', 'Кто тут без пропуска?!', 'Гегич, должок!', 'Гони пышки!'];
export var ONB_LINES = ['Гегич, пакет на Казанской, у тебя минута!', 'Красава. Дальше сам.']; // этап 5.4: онбординг
var STUNT_LINES = ['ВОТ ЭТО ПОЛЁТ!', 'ЖИГА УМЕЕТ ЛЕТАТЬ!', 'ГРАВИТАЦИЯ? НЕ СЛЫШАЛИ!', 'КАСКАДЁР ГОДА!', 'ПРИЗЕМЛЕНИЕ НА ПЯТЁРКУ!'];
var HALU_TEXT = ['ПОЧЕМУ АСФАЛЬТ ФИОЛЕТОВЫЙ?', 'ГЕГИЧ, ТЫ КТО?', 'ФОНАРИ ПОЮТ...', 'Я СЛЫШУ ЦВЕТА', 'ПЫШКА СМОТРИТ НА МЕНЯ', 'КТО ВКЛЮЧИЛ РАДУГУ?', 'ДОРОГА ДЫШИТ...', 'ВАСЯ, ЧТО ЭТО БЫЛО?!'];
var HALU_EMOJI = ['🐘', '🦄', '🍩', '🌈', '👁️', '🐙', '🥒', '🦩', '🍄', '🐸', '⭐', '🌀', '🐌', '🦖'];

/* ---------- трек в машине ---------- */
export var raceTrack = {
  el: null, primed: false, playing: false, fadeI: null,
  init: function () { if (this.el) return; this.el = new Audio(TRACK_URL); this.el.preload = 'auto'; },
  prime: function () {
    this.init(); if (!this.el || this.primed) return; var e = this.el, self = this; e.muted = true;
    try { var p = e.play(); if (p && p.then) p.then(function () { if (!self.playing) e.pause(); e.muted = false; self.primed = true; }).catch(function () { e.muted = false; }); else { e.pause(); e.muted = false; } } catch (er) { e.muted = false; }
  },
  play: function (rate) {
    this.init(); var e = this.el; if (!e) return;
    clearInterval(this.fadeI);
    try {
      if (e.paused && (e.currentTime < 23 || e.currentTime > 186)) e.currentTime = 23;
      e.playbackRate = rate || 1; e.preservesPitch = e.mozPreservesPitch = e.webkitPreservesPitch = !(rate && rate !== 1);
      e.volume = 0.9 * PREF.music; e.muted = !Snd.on; var p = e.play(); if (p && p.catch) p.catch(function () {});
      this.playing = true; if (Snd.ctx) Snd.music.gain.setTargetAtTime(0.03, Snd.ctx.currentTime, 0.3);
    } catch (er) {}
  },
  rate: function (r) { if (this.el) { this.el.playbackRate = r; this.el.preservesPitch = this.el.webkitPreservesPitch = r === 1; } },
  stop: function () {
    if (!this.el || !this.playing) return; this.playing = false; var e = this.el, self = this;
    var n = 0; clearInterval(this.fadeI); this.fadeI = setInterval(function () { e.volume = Math.max(0, e.volume - 0.08); if (e.volume <= 0.01 || ++n > 14) { clearInterval(self.fadeI); e.pause(); } }, 60); // на iPhone volume не меняется - пауза по счётчику
    if (Snd.ctx) Snd.music.gain.setTargetAtTime(RACE.active ? 0.28 : 0.55, Snd.ctx.currentTime, 0.6);
  },
  sync: function () { if (this.el) this.el.muted = !Snd.on; },
  tick: function () { if (this.playing && this.el && this.el.currentTime > 188) this.el.currentTime = 23; }
};

/* ---------- модели ---------- */
function buildShooter() {
  // 9.2: бандит на крыше - тело рисует толпа (настоящая модель бандита), здесь держатель, дуло и вспышка
  var root = new THREE.Group(), mz = new THREE.Vector3(0.02, 1.43, 0.62);
  var fl = glow('#ffd27a', 1.6, root, 0, null, true); fl.position.copy(mz);
  return { root: root, body: null, muz: mz, flash: fl };
}
function buildHeli() {
  var g = new THREE.Group(), dk = mat('#20304a');
  rbox(2.4, 1.6, 4.2, 0.6, dk, 0, 0, 0, g); rbox(0.4, 0.4, 4, 0.1, dk, 0, 0.2, 3.6, g); rbox(0.2, 1.2, 0.8, 0.05, dk, 0, 0.8, 5.4, g);
  var lb = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.5), new THREE.MeshBasicMaterial({ map: textTex(['ДПС'], null, '#ffffff', 256, 64, 52), transparent: true, side: THREE.DoubleSide })); lb.rotation.y = Math.PI / 2; lb.position.set(1.22, 0, 0); g.add(lb);
  var rot = new THREE.Group(); rot.position.y = 1.1; g.add(rot); rbox(9, 0.06, 0.4, 0.02, mat('#111111'), 0, 0, 0, rot); rbox(0.4, 0.06, 9, 0.02, mat('#111111'), 0, 0, 0, rot);
  var cone = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 7, 30, 24, 1, true), new THREE.MeshBasicMaterial({ color: '#fff4c8', transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
  cone.position.y = -15; g.add(cone);
  var spot = new THREE.Mesh(new THREE.CircleGeometry(7, 32), new THREE.MeshBasicMaterial({ color: '#fff4c8', transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending })); spot.rotation.x = -Math.PI / 2;
  g.userData = { rot: rot, spot: spot };
  return g;
}

/* ---------- подготовка ---------- */
export function raceExtrasPrepare(R) {
  var sc = R.scene;
  R.sh = RW.shooters.map(function (s) { var M = buildShooter(); M.root.position.set(s.x, s.y + 0.14, s.z); sc.add(M.root); return { x: s.x, z: s.z, y: s.y, M: M }; });
  // пули (трассеры)
  R.bul = []; var bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(160 * 6), 3));
  R.bulL = new THREE.LineSegments(bg, new THREE.LineBasicMaterial({ color: '#ffd27a', transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false })); R.bulL.frustumCulled = false; sc.add(R.bulL);
  // капсулы и энергетики
  var N = 220;
  var capW = new THREE.CapsuleGeometry(0.16, 0.34, 4, 10), capR = new THREE.CapsuleGeometry(0.168, 0.16, 4, 10); capR.translate(0, 0.13, 0);
  R.cW = new THREE.InstancedMesh(capW, mat('#ffffff', { emissive: '#ffffff', emissiveIntensity: 0.35 }), N);
  R.cR = new THREE.InstancedMesh(capR, mat('#e63946', { emissive: '#e63946', emissiveIntensity: 0.5 }), N);
  R.cC = new THREE.InstancedMesh(CylG(0.17, 0.17, 0.52, 14), mat('#2a6bff', { emissive: '#1d3d9a', emissiveIntensity: 0.7 }), N);
  R.cT = new THREE.InstancedMesh(CylG(0.15, 0.15, 0.06, 12), mat('#d6dae0'), N);
  [R.cW, R.cR, R.cC, R.cT].forEach(function (m) { m.frustumCulled = false; m.count = 0; sc.add(m); });
  var gp = new THREE.BufferGeometry(); gp.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); gp.setAttribute('color', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
  R.cG = new THREE.Points(gp, new THREE.PointsMaterial({ size: 1.6, map: GLOW, vertexColors: true, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending })); R.cG.frustumCulled = false; sc.add(R.cG);
  // ящики-сюрпризы
  var qtex = cachedTex('crateq', function () { return canvasTex(128, 128, function (c) { c.fillStyle = '#b5823c'; c.fillRect(0, 0, 128, 128); c.strokeStyle = '#7a5420'; c.lineWidth = 10; c.strokeRect(5, 5, 118, 118); c.beginPath(); c.moveTo(5, 5); c.lineTo(123, 123); c.stroke(); c.fillStyle = '#ffd23f'; c.font = '900 84px Unbounded, Inter, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.strokeStyle = '#1d2026'; c.lineWidth = 8; c.strokeText('?', 64, 70); c.fillText('?', 64, 70); }); });
  R.crM = new THREE.InstancedMesh(new THREE.BoxGeometry(1.3, 1.3, 1.3), new THREE.MeshToonMaterial({ map: qtex, gradientMap: TOON_GRAD, emissive: '#3a2a00', emissiveIntensity: 0.4 }), RW.crateSpots.length); R.crM.frustumCulled = false; sc.add(R.crM);
  // зона у Васи, летящий пакетик, трос гарпуна, вертолёт
  R.vZone = new THREE.Mesh(new THREE.RingGeometry(2.4, 3.2, 40), new THREE.MeshBasicMaterial({ color: '#c77dff', transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false })); R.vZone.rotation.x = -Math.PI / 2; R.vZone.visible = false; sc.add(R.vZone);
  R.vZoneTxt = new THREE.Sprite(new THREE.SpriteMaterial({ map: textTex(['ВСТАНЬ СЮДА'], 'rgba(120,40,200,0.85)', '#ffffff', 512, 96, 46), depthTest: false })); R.vZoneTxt.scale.set(3.6, 0.68, 1); R.vZoneTxt.visible = false; sc.add(R.vZoneTxt);
  R.flyBag = rbox(0.4, 0.3, 0.12, 0.04, mat('#ffffff', { emissive: '#ffffff', emissiveIntensity: 0.6 }), 0, -50, 0, sc); R.flyBag.visible = false;
  var cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
  R.cable = new THREE.Line(cg, new THREE.LineBasicMaterial({ color: '#d6dae0' })); R.cable.frustumCulled = false; R.cable.visible = false; sc.add(R.cable);
  R.heli = buildHeli(); R.heli.visible = false; sc.add(R.heli); sc.add(R.heli.userData.spot); R.heli.userData.spot.visible = false;
  // шлагбаумы в арках
  R.gates = RW.arches.map(function (a) {
    var g = new THREE.Group(); g.position.set(a.gx, 0, a.gz); sc.add(g);
    var w = a.alongZ ? a.w : a.d; rbox(0.3, 1.1, 0.3, 0.05, mat('#2b2d35'), -w / 2 + 0.3, 0.55, 0, g);
    var arm = new THREE.Group(); arm.position.set(-w / 2 + 0.3, 1.05, 0); g.add(arm);
    for (var k = 0; k < 6; k++) rbox(w / 6 - 0.02, 0.14, 0.14, 0.04, mat(k % 2 ? '#e63946' : '#f4f1de'), (k + 0.5) * (w - 0.6) / 6, 0, 0, arm);
    vcMats(); vcCollapse(arm, VC_TOON); // этап 2.2: 6 полосок стрелы - один меш (стрела поднимается целиком)
    if (!a.alongZ) g.rotation.y = Math.PI / 2;
    var col = a.alongZ ? { box: true, x0: a.gx - w / 2, x1: a.gx + w / 2, z0: a.gz - 0.3, z1: a.gz + 0.3, h: 1.2 } : { box: true, x0: a.gx - 0.3, x1: a.gx + 0.3, z0: a.gz - w / 2, z1: a.gz + w / 2, h: 1.2 };
    return { a: a, g: g, arm: arm, col: col, st: 0, t: 0, cd: 0, ang: 1.45, inG: false };
  });
}

/* ---------- старт/стоп ---------- */
export var TASKDEF = {
  plane: { t: 'Поймай самолётик с Дома Зингера', g: 1 }, // только счётчик (в TASKPOOL нет): самолётики летают лишь на карте Петербурга
  jump: { t: 'Прыгни с трамплина', g: 3 }, canal: { t: 'Перелети канал или озеро', g: 1 }, arch: { t: 'Проедь через арки дворов', g: 3 }, smash: { t: 'Снеси знаки, фонари, урны', g: 15 },
  caps: { t: 'Собери капсулы и энергетики', g: 10 }, steal: { t: 'Угони машину', g: 1 }, npc: { t: 'Сбей прохожих (бедняги)', g: 3 }, nuke: { t: 'Скинь ядерку', g: 1 }, vasya: { t: 'Возьми буст у Васи', g: 1 }, far: { t: 'Оторвись от полиции на 160 м', g: 160, max: true, u: ' м' },
  drift: { t: 'Дрифтуй без остановки', g: 3, max: true, u: ' с' }, knock: { t: 'Сбей бандитов с пулемётами', g: 2 }, speed: { t: 'Разгонись до 110 км/ч', g: 110, max: true, u: '' },
  roof: { t: 'Заедь на крышу паркинга или стройки', g: 1 }, crate: { t: 'Используй предметы из ящиков', g: 2 }, wreckT: { t: 'Разбей машины в потоке', g: 2 },
  ram: { t: 'Протарань Жигу', g: 3 }, spike: { t: 'Попади шипами по Жиге', g: 1 }, close: { t: 'Держись рядом с Жигой', g: 10, u: ' с' }, cams: { t: 'Камеры засекли Жигу', g: 2 }
};
var TASKPOOL = { gegich: ['steal', 'npc', 'jump', 'canal', 'arch', 'smash', 'caps', 'vasya', 'far', 'drift', 'knock', 'speed', 'roof', 'crate', 'wreckT'], guard: ['ram', 'steal', 'spike', 'close', 'cams', 'jump', 'arch', 'smash', 'caps', 'vasya', 'drift', 'knock', 'speed', 'roof', 'crate', 'wreckT'] };
export var RITEMS = {
  gegich: [{ id: 'smoke', n: 'ДЫМОВУХА', i: '💨' }, { id: 'nails', n: 'ГВОЗДИ', i: '🔩' }, { id: 'emp', n: 'ЭМИ', i: '⚡' }, { id: 'decoy', n: 'ДВОЙНИК', i: '👥' }, { id: 'fix', n: 'РЕМКОМПЛЕКТ', i: '🔧' }],
  guard: [{ id: 'harpoon', n: 'ГАРПУН', i: '🪝' }, { id: 'drone', n: 'ДРОН-ШИПЫ', i: '🛸' }, { id: 'emp', n: 'ЭМИ', i: '⚡' }, { id: 'tip', n: 'НАВОДКА', i: '📡' }, { id: 'fix', n: 'РЕМКОМПЛЕКТ', i: '🔧' }]
};
var RULTS = {
  gegich: [{ id: 'fly', n: 'ЛЕТАЮЩАЯ ЖИГА', i: '🛸', d: '9 секунд летишь над крышами' }, { id: 'nuke', n: 'ЯДЕРКА', i: '☢️', d: 'бомба на ближайшего мента через 4 с' }, { id: 'fakes', n: 'ТРИ ДВОЙНИКА', i: '👥', d: '12 с у ментов на радаре 4 Жиги' }, { id: 'cloud', n: 'ОБЛАКО ВАСИ', i: '🍄', d: 'менты в облаке ловят глюки' }],
  guard: [{ id: 'fly', n: 'ЛЕТАЮЩАЯ ПАТРУЛЬКА', i: '🚀', d: '9 секунд летишь над крышами' }, { id: 'nuke', n: 'ЯДЕРКА', i: '☢️', d: 'бомба по Жиге через 4 с' }, { id: 'heli', n: 'ВЕРТОЛЁТ ДПС', i: '🚁', d: '12 с Жига медленнее на 22%' }, { id: 'jam', n: 'ГЛУШИЛКА', i: '📡', d: 'до 130 м: Жига глохнет, способности off' }]
};
export function raceExtrasStart(R) {
  R.pts = 0; R.item = null; R.reveal = 0; R.botReveal = 0; R.heliT = 0; R.decoyT = 0; R.lastSeen = null; R.tasksDone = 0; R.otTasks = 0; R.cableT = 0; R.haluT = 0; R.haluFx = 0;
  R.bul = []; R.st = {}; R.base = {}; R.driftT = 0; R.roofDone = false; R.met = false;
  // в Петербурге нет заданий про арки дворов и крыши паркингов
  var pool = TASKPOOL[R.role].filter(function (k) { return !RW.spb || (k !== 'arch' && k !== 'roof'); }); for (var i = pool.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = pool[i]; pool[i] = pool[j]; pool[j] = t; }
  R.taskQ = pool; R.tasks = [];
  for (i = 0; i < 3; i++) raceNextTask(R);
  R.sh.forEach(function (s) { s.st = 'idle'; s.cd = 1 + Math.random() * 2; s.burst = 0; s.bt = 0; s.losT = 0; s.los = false; s.said = 0; s.fall = 0; s.M.root.position.set(s.x, s.y + 0.14, s.z); s.M.root.rotation.set(0, Math.random() * 6, 0); s.yaw = s.M.root.rotation.y; });
  R.coll = RW.canSpots.map(function (p) { return { x: p[0], z: p[1], y: 0, type: 'can', alive: true, resp: 0, perm: true }; });
  R.crates = RW.crateSpots.map(function (p) { return { x: p[0], z: p[1], y: p[2] || 0, alive: true, resp: 0 }; });
  RW.cams.forEach(function (c) { c.cd = 0; c.fl.material.opacity = 0; c.fl.visible = false; });
  R.gates.forEach(function (G) { G.st = 0; G.t = 0; G.cd = 0; G.ang = 1.45; G.arm.rotation.z = 1.45; var k = R.dyn.indexOf(G.col); if (k >= 0) R.dyn.splice(k, 1); });
  var V = R.vasya; V.on = false; V.st = 'off'; V.m.visible = false; V.next = 10 + Math.random() * 8; R.vZone.visible = R.vZoneTxt.visible = false; R.flyBag.visible = false;
  R.heli.visible = false; R.heli.userData.spot.visible = false; R.cable.visible = false;
  document.body.classList.remove('halu'); $('rHalu').innerHTML = ''; $('rUlt').classList.remove('show'); $('rEmp').classList.remove('on');
}
export function raceExtrasStop(R) { raceTrack.stop(); document.body.classList.remove('halu'); $('rHalu').innerHTML = ''; $('rUlt').classList.remove('show'); $('rEmp').classList.remove('on'); if (R.scene) R.scene.fog.color.set(LOOK.raceFog); }

/* ---------- задания и очки ---------- */
function raceNextTask(R) {
  while (R.taskQ.length) { var k = R.taskQ.shift(); if (R.tasks.some(function (t) { return t.k === k; })) continue; R.tasks.push({ k: k, base: TASKDEF[k].max ? 0 : (R.st[k] || 0) }); return; }
}
export function raceTaskProg(R, t) { var d = TASKDEF[t.k], v = R.st[t.k] || 0; return d.max ? v : v - t.base; }
export function raceStat(R, k, v) {
  if (!R.st || R.ended || R.frozen) return;
  var d = TASKDEF[k]; if (!d) return;
  if (d.max) R.st[k] = Math.max(R.st[k] || 0, v); else R.st[k] = (R.st[k] || 0) + v;
  for (var i = 0; i < R.tasks.length; i++) {
    var t = R.tasks[i];
    if (t.k === k && raceTaskProg(R, t) >= d.g) {
      R.tasks.splice(i, 1); R.tasksDone++; R.addPts(3); Snd.power(); R.earn = (R.earn || 0) + PROFILE.TASK_PAY;
      R.toast('ЗАДАНИЕ ' + R.tasksDone + (R.city ? '' : '/' + TASKS_WIN) + ' ✓', '#12A150', 'b'); R.toast(d.t + ' · +' + PROFILE.rub(PROFILE.TASK_PAY), '#9be564');
      if (R.tasksDone >= TASKS_WIN && R.mode !== 'city') { R.end(R.role, 'tasks', true); return; }
      raceNextTask(R); break;
    }
  }
}
export function raceAddPts(R, n) {
  var was = R.pts; R.pts += n;
  if (was < ULT_COST && R.pts >= ULT_COST) { R.toast('УЛЬТА ГОТОВА', '#FFD400', 'b'); R.toast(IS_TOUCH ? 'жми жёлтую наклейку «ульта»' : 'жми F', '#ffd23f'); RA.ping(); }
}
export function raceUltMenu(R) {
  if (R.frozen || R.ended) return;
  var box = $('rUlt');
  if (box.classList.contains('show')) { box.classList.remove('show'); return; }
  if (R.pts < ULT_COST) { R.toast('для ульты нужно ' + ULT_COST + ' молний, есть ' + R.pts, '#aab0bc'); return; }
  var html = '<div class="pp uc"><div class="uh"><span>ВЫБЕРИ УЛЬТУ</span><span>' + ULT_COST + ' МОЛНИЙ</span></div>';
  RULTS[R.role].forEach(function (u, i) { html += '<button type="button" data-i="' + i + '"><b>' + u.n + '</b><span>' + u.d + '</span><s>' + (IS_TOUCH ? '' : i + 1) + '</s></button>'; });
  box.innerHTML = html + '</div>'; box.classList.add('show');
  Array.prototype.forEach.call(box.querySelectorAll('button'), function (b) { b.addEventListener('pointerdown', function (e) { e.stopPropagation(); e.preventDefault(); raceBuyUlt(R, +b.getAttribute('data-i')); }); });
}
export function raceBuyUlt(R, i) {
  var u = RULTS[R.role][i]; if (!u || R.pts < ULT_COST) return;
  $('rUlt').classList.remove('show');
  if (raceUlt4(R, u) === false) return;
  R.pts -= ULT_COST; Snd.power(); R.flash = 1; R.stat('ult', 1); postPunch(1);
}
export function raceUseItem(R) {
  var me = R.me, it = R.item;
  if (R.frozen || R.ended || me.wreck > 0) return;
  if (me.foot && it && it.id !== 'fix' && it.id !== 'emp' && it.id !== 'tip') { R.toast('ЭТОТ ПРЕДМЕТ - ИЗ МАШИНЫ', '#aab0bc'); return; }
  if (!it) { R.toast('ПРЕДМЕТА НЕТ - ИЩИ ЯЩИКИ "?"', '#aab0bc'); return; }
  if (me.emp > 0) { R.toast('ЭМИ! ПРЕДМЕТЫ НЕ РАБОТАЮТ', '#aab0bc'); return; }
  var fx = -Math.sin(me.a), fz = -Math.cos(me.a), h = null, g = R.geg || me, ot = R.ot;
  R.item = null; R.stat('crate', 1); Snd.whoosh();
  if (it.id === 'smoke') { h = { k: 'smoke', x: me.x - fx * 5, z: me.z - fz * 5 }; R.toast('ДЫМОВАЯ ЗАВЕСА! 💨', '#d6d9e0'); }
  else if (it.id === 'nails') { h = { k: 'nails', x: me.x - fx * 4, z: me.z - fz * 4, a: me.a }; R.toast('ГВОЗДИ НА ДОРОГЕ! 🔩', '#d6d9e0'); }
  else if (it.id === 'emp') {
    R.fx.emit('spark', me.x, me.y + 1, me.z, '#5cc8ff', 60, 14, 0.6, 1); var hitN = 0;
    R.list.forEach(function (c) { if (c.role === me.role || Math.hypot(c.x - me.x, c.z - me.z) > 90) return; hitN++; if (c.remote) netSend({ t: 'remp', to: c.id }); else if (c.bot) c.emp = 6; });
    R.toast(hitN ? 'ЭМИ-ИМПУЛЬС! У СОПЕРНИКОВ ВСЁ ЗАГЛОХЛО ⚡ (' + hitN + ')' : 'ЭМИ ВПУСТУЮ - НИКОГО РЯДОМ', '#5cc8ff');
  }
  else if (it.id === 'decoy') { if (!R.solo) netSend({ t: 'rdec' }); else if (ot.bot) { ot.ai.last = [me.x + rnd(-120, 120), me.z + rnd(-120, 120)]; R.botReveal = 0; } R.toast('ДВОЙНИК ЗАПУЩЕН! ПОЛИЦИЯ ГОНИТСЯ ЗА ФАНТОМОМ 👥', '#c8b6ff'); }
  else if (it.id === 'fix') { me.hp = Math.min(100, me.hp + 45); R.toast('РЕМКОМПЛЕКТ! +45 🔧', '#9be564'); }
  else if (it.id === 'harpoon') {
    var d = Math.hypot(g.x - me.x, g.z - me.z); R.cableT = 0.8;
    if (d < 42) { R.toast('ГАРПУН В ЖИГУ! 🪝', '#7bdff2'); if (g.remote) netSend({ t: 'rharp', to: g.id }); else if (g.bot) { g.flat = 2.5; g.vx *= 0.45; g.vz *= 0.45; R.damage(g, 6, 'harpoon'); } }
    else R.toast('ГАРПУН НЕ ДОСТАЛ - ЖИГА ДАЛЕКО', '#aab0bc');
  }
  else if (it.id === 'drone') { var gf = Math.hypot(g.vx, g.vz) > 3 ? [g.vx / Math.hypot(g.vx, g.vz), g.vz / Math.hypot(g.vx, g.vz)] : [-Math.sin(g.a), -Math.cos(g.a)]; h = { k: 'spikes', x: g.x + gf[0] * 16, z: g.z + gf[1] * 16, a: Math.atan2(-gf[0], -gf[1]) }; R.toast('ДРОН СБРОСИЛ ШИПЫ ПЕРЕД ЖИГОЙ! 🛸', '#7bdff2'); }
  else if (it.id === 'tip') { R.reveal = 10; R.botReveal = 10; R.toast('НАВОДКА: ЖИГА НА КАРТЕ 10 СЕКУНД 📡', '#7bdff2'); }
  if (h) { R.addHaz(h, true); if (!R.solo) netSend({ t: 'rhz', h: h }); }
}

/* ---------- поверхность: лужи, грязь ---------- */
export function raceSurface(R, car) {
  car.mud = 0; if (car.y > 0.6 || car.fly > 0) return;
  for (var i = 0; i < RW.pits.length; i++) { var p = RW.pits[i]; if (Math.hypot(car.x - p.x, car.z - p.z) < p.r) { car.mud = 1; if (Math.random() < 0.4) R.fx.emit('spark', car.x, 0.3, car.z, '#6b4f33', 2, 3, 0.5, 2); if (car.local && !(R.cd.mudMsg > 0)) { R.cd.mudMsg = 4; R.toast('ГРЯЗЬ! РЕМОНТ ДОРОГИ', '#c8a070'); } } }
  for (i = 0; i < RW.puddles.length; i++) { var q = RW.puddles[i]; if (Math.hypot(car.x - q.x, car.z - q.z) < q.r) { car.slick = 0.8; if (Math.random() < 0.5) R.fx.emit('splash', car.x, 0.2, car.z, '#9fc6ff', 2, 3, 0.5, 2); if (Math.hypot(car.vx, car.vz) > 8 && Math.random() < 0.6) R.fx.emit('spray', car.x + Math.sin(car.a) * 1.5, car.y + 0.3, car.z + Math.cos(car.a) * 1.5, '#d8e8f2', 1, 1.2, 0.9, 0.8, car.vx * 0.35, car.vz * 0.35); if (car.local && !(R.cd.slickMsg > 0)) { R.cd.slickMsg = 4; R.toast('СКОЛЬЗКО!', '#9fc6ff'); } } }
}
export function raceOnLand(R, car) {
  if (car.airT > 0.6) { R.stat('jump', 1); playEvent(R, 'jump', Math.round(40 + 100 * Math.min(4, car.airT))); }
  if (car.airT > 1.2) { R.toast(pick(STUNT_LINES), '#7bdff2'); R.addPts(1); }
  if (car.airX !== undefined && Math.hypot(car.x - car.airX, car.z - car.airZ) > 12 && rwInWater((car.x + car.airX) / 2, (car.z + car.airZ) / 2) && !rwInWater(car.x, car.z)) { R.stat('canal', 1); R.addPts(2); R.toast('ПЕРЕЛЁТ ЧЕРЕЗ ВОДУ! +2 ⚡', '#ffd23f'); playEvent(R, 'water'); }
  car.airX = car.airZ = undefined; // точка отрыва - только для этого прыжка
}

/* ---------- видимость Гегича для полиции ---------- */
function raceGegVisible(R) { return true; }
/* ---------- кадр систем ---------- */
export function raceExtrasTick(R, dt) {
  var me = R.me, ot = R.ot, t = R.t;
  ['reveal', 'botReveal', 'heliT', 'decoyT', 'cableT'].forEach(function (k) { if (R[k] > 0) R[k] -= dt; });
  ['boost', 'halu', 'nonitro'].forEach(function (k) { R.list.forEach(function (c) { if (c[k] > 0) c[k] -= dt; }); });
  if (me.boost <= 0 && raceTrack.playing) raceTrack.stop();
  raceTrack.tick();
  if (!R.sbx) raceShooters(R, dt); else (R.sh || []).forEach(function (s) { s.M.root.visible = false; });
  raceBullets(R, dt);
  if (R.sbx) { raceCams(R, dt); raceGates(R, dt); R.dropM.visible = false; R.drop.on = false; if (R.crM) R.crM.visible = false; R.crates.forEach(function (c) { c.alive = false; c.resp = 1e9; }); if (R.vasya && R.vasya.h) R.vasya.h.root.visible = false; return; } // этап 8: в песочнице нет ящиков, дропов, Васи с бустом и дискотек
  raceCollect(R, dt);
  raceVasya(R, dt);
  raceCams(R, dt);
  raceGates(R, dt);
  raceHalu(R, dt);
  // видимость и последняя засечка
  if (R.role === 'guard') { if (raceGegVisible(R)) R.lastSeen = { x: ot.x, z: ot.z, t: t }; }
  if (R.decoyT > 0) { var D = R.decoy; D.x += D.vx * dt; D.z += D.vz * dt; if (Math.abs(D.x) > RW.LIMX - 10) D.vx *= -1; if (Math.abs(D.z) > RW.LIMZ - 10) D.vz *= -1; }
  // статистика для заданий
  if (!R.frozen && !R.ended) {
    var sp = Math.abs(me.vF || 0) * 3.6; R.stat('speed', Math.round(sp));
    var dO = Math.hypot(me.x - ot.x, me.z - ot.z);
    if (R.role === 'gegich') { if (dO < 40) R.met = true; if (R.met) R.stat('far', Math.round(dO)); } else if (dO < 20 && ot.wreck <= 0) R.stat('close', dt);
    if (me.slip > 5 && sp > 25 && !me.air) { R.driftT += dt; R.stat('drift', Math.floor(R.driftT * 10) / 10); } else R.driftT = 0;
    if (!me.air && me.y > 2.8 && !R.roofDone) { R.roofDone = true; R.stat('roof', 1); R.toast('НА КРЫШЕ! ВИД ОТСЮДА ШИКАРНЫЙ', '#ffd23f'); }
    RW.arches.forEach(function (a) { var inA = Math.abs(me.x - a.x) < a.w / 2 && Math.abs(me.z - a.z) < a.d / 2 && me.y < 4; if (inA && !a.inMe) R.stat('arch', 1); a.inMe = inA; });
  }
  // ящики
  for (var i = 0; i < R.crates.length; i++) {
    var c = R.crates[i];
    if (!c.alive) { c.resp -= dt; if (c.resp <= 0) c.alive = true; continue; }
    if (R.item && R.gun && (R.gun.res || 0) < 96 && Math.hypot(me.x - c.x, me.z - c.z) < 2.6 && Math.abs(me.y - c.y) < 2 && !R.frozen) { c.alive = false; c.resp = 20; R.gun.res = Math.min(144, R.gun.res + 48); if (R.gun.mag <= 0 && R.gun.rel <= 0) R.gun.rel = 0.6; Snd.coin(); R.toast('ЯЩИК: +48 ПАТРОНОВ', '#9be564'); continue; } // этап 5.5
    if (!R.item && Math.hypot(me.x - c.x, me.z - c.z) < 2.6 && Math.abs(me.y - c.y) < 2 && !R.frozen) {
      c.alive = false; c.resp = 20; R.item = pick(RITEMS[R.role]); Snd.power(); R.fx.emit('spark', c.x, c.y + 1, c.z, '#ffd23f', 24, 5, 0.6, 3);
      R.toast('ЯЩИК: ' + R.item.n + ' ' + R.item.i + (IS_TOUCH ? '' : ' (R)'), '#9be564');
      if (R.gun) { R.gun.res = Math.min(144, (R.gun.res || 0) + 48); if (R.gun.mag <= 0 && R.gun.rel <= 0) R.gun.rel = 0.6; R.toast('+48 патронов', '#9be564'); } // этап 5.5
    }
  }
  var M = new THREE.Matrix4(), Rm = new THREE.Matrix4(), Z = new THREE.Matrix4().makeScale(0, 0, 0);
  R.crates.forEach(function (c, i) { if (c.alive) { Rm.makeRotationY(t * 1.2 + i); M.makeTranslation(c.x, c.y + 0.9 + Math.sin(t * 2 + i) * 0.15, c.z).multiply(Rm); R.crM.setMatrixAt(i, M); } else R.crM.setMatrixAt(i, Z); });
  R.crM.instanceMatrix.needsUpdate = true;
  // вертолёт и трос
  var g = R.geg;
  var CH = R.city && R.city.heli.on ? R.city.heli : null; // этап 5.2: вертолёт розыска - летит сам, прожектор на Жиге, когда видит
  R.heli.visible = R.heliT > 0 || !!CH; R.heli.userData.spot.visible = R.heli.visible;
  if (CH) {
    R.heli.position.set(CH.x, CH.y, CH.z); R.heli.rotation.y = CH.a + Math.sin(t * 0.5) * 0.15; R.heli.userData.rot.rotation.y = t * 30;
    var sx = CH.seen ? me.x : CH.x + Math.sin(t * 0.9) * 12, sz = CH.seen ? me.z : CH.z + Math.cos(t * 0.8) * 12; R.heli.userData.spot.position.set(sx, rwGroundH(sx, sz, 0) + 0.12, sz);
    if (Snd.ok() && Math.floor(t * 11) !== Math.floor((t - dt) * 11)) Snd.tone('sine', 62, Snd.ctx.currentTime, 0.06, 0.08 * clamp(1 - Math.hypot(CH.x - me.x, CH.z - me.z) / 260, 0.1, 1), 400, Snd.sfx);
  } else if (R.heliT > 0) {
    R.heli.position.set(g.x + Math.sin(t * 0.7) * 6, g.y + 30, g.z + 10 + Math.cos(t * 0.6) * 4); R.heli.rotation.y = t * 0.3; R.heli.userData.rot.rotation.y = t * 30;
    R.heli.userData.spot.position.set(g.x, g.y + 0.1, g.z);
    if (Snd.ok() && Math.floor(t * 11) !== Math.floor((t - dt) * 11)) Snd.tone('sine', 62, Snd.ctx.currentTime, 0.06, 0.08, 400, Snd.sfx);
  }
  R.cable.visible = R.cableT > 0;
  if (R.cableT > 0) { var cp = R.cable.geometry.attributes.position.array, cop = R.copNear(g.x, g.z) || g; cp[0] = cop.x; cp[1] = cop.y + 1; cp[2] = cop.z; cp[3] = g.x; cp[4] = g.y + 1; cp[5] = g.z; R.cable.geometry.attributes.position.needsUpdate = true; }
  if (me.emp > 0) $('rEmp').classList.add('on'); else $('rEmp').classList.remove('on');
}

/* ---------- бандиты с пулемётами ---------- */
function raceShooters(R, dt) {
  var me = R.me, cars = R.list;
  R.sh.forEach(function (s) {
    var root = s.M.root, dMe = Math.hypot(me.x - s.x, me.z - s.z);
    root.visible = dMe < 130;
    s.M.flash.material.opacity = Math.max(0, s.M.flash.material.opacity - dt * 20);
    if (dMe > 130 || R.frozen) return;
    if (s.st === 'down') {
      s.fall -= dt;
      if (s.fly > 0) { s.fly -= dt; s.vy -= 20 * dt; root.position.x += s.vx * dt; root.position.z += s.vz * dt; root.position.y = Math.max(s.y + 0.3, root.position.y + s.vy * dt); if (R.crowd) pplNpcClip(s, 'airfall'); else root.rotation.x -= dt * 9; }
      else if (R.crowd) { root.position.y = s.y + 0.14; pplNpcClip(s, s.fall < 1.3 ? 'getup' : 'impact'); } else root.rotation.x = -Math.PI / 2;
      if (R.crowd) pplNpcAnim(s, dt, 0);
      if (s.fall <= 0) { s.st = 'idle'; root.rotation.x = 0; root.position.set(s.x, s.y + 0.14, s.z); s.cd = 2; }
      return;
    }
    // наезд
    for (var c = 0; c < cars.length; c++) {
      var car = cars[c], dd = Math.hypot(car.x - root.position.x, car.z - root.position.z), sp = Math.hypot(car.vx, car.vz);
      if (dd < 2 && Math.abs(car.y - s.y) < 1.6 && sp > 4) {
        s.st = 'down'; s.fall = 9; s.fly = 0.8; s.vy = 7; s.vx = car.vx * 0.5; s.vz = car.vz * 0.5; Snd.smash();
        R.fx.emit('spark', root.position.x, s.y + 1, root.position.z, '#ffd27a', 14, 5, 0.5, 3);
        if (car === me) { R.stat('knock', 1); R.addPts(1); R.toast(pick(['БАНДИТ ОТДЫХАЕТ!', 'СТРАЙК!', 'МИНУС ПУЛЕМЁТЧИК!']), '#9be564'); }
        return;
      }
    }
    // цель
    var best = null, bd = 64;
    cars.forEach(function (car) { if (car.wreck > 0 || car.sunk || (car.ghost > 0 && car !== me) || racePerk(car).bandit) return; var d = Math.hypot(car.x - s.x, car.z - s.z); if (d < bd && Math.abs(car.y - s.y) < 14) { bd = d; best = car; } });
    if (R.crowd) { pplNpcClip(s, s.burst > 0 ? 'shoot' : best && s.los ? 'aim' : 'look'); pplNpcAnim(s, dt, 0); }
    if (!best) { s.burst = 0; return; }
    s.losT -= dt; if (s.losT <= 0) { s.losT = 0.4; s.los = rwLOS(s.x, s.y + 1.5, s.z, best.x, best.y + 0.9, best.z); }
    if (!s.los) { s.burst = 0; return; }
    var want = Math.atan2(best.x - s.x, best.z - s.z), da = want - s.yaw; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2;
    s.yaw += da * Math.min(1, dt * 6); root.rotation.y = s.yaw;
    if (best === me && t0(s, R)) { s.said = R.t + 12; R.toast('🔫 БАНДИТ: ' + pick(BANDIT_LINES).toUpperCase(), '#ff5a5f'); }
    if (s.burst > 0) { s.bt -= dt; if (s.bt <= 0) { s.bt = 0.1; s.burst--; raceShoot(R, s, best); } }
    else { s.cd -= dt; if (s.cd <= 0 && Math.abs(da) < 0.4) { s.burst = 5 + Math.floor(Math.random() * 4); s.cd = 1.5 + Math.random() * 1.2; if (R.crowd) { s.clip = 'aim'; pplNpcClip(s, 'shoot'); } } }
  });
}
function t0(s, R) { return R.t > (s.said || 0); }
function raceShoot(R, s, tgt) {
  var root = s.M.root; root.updateMatrixWorld(true);
  var mp = s.M.muz.clone().applyMatrix4(root.matrixWorld), d = Math.hypot(tgt.x - mp.x, tgt.z - mp.z), lead = d / 58 * 0.8;
  var ax = tgt.x + tgt.vx * lead + rnd(-1.3, 1.3), ay = tgt.y + 0.6 + Math.random() * 0.7, az = tgt.z + tgt.vz * lead + rnd(-1.3, 1.3);
  var vx = ax - mp.x, vy = ay - mp.y, vz = az - mp.z, l = Math.hypot(vx, vy, vz) || 1;
  if (R.bul.length > 150) R.bul.shift();
  R.bul.push({ x: mp.x, y: mp.y, z: mp.z, vx: vx / l * 58, vy: vy / l * 58, vz: vz / l * 58, life: 1.5 });
  s.M.flash.material.opacity = 1; s.M.flash.scale.setScalar(1.2 + Math.random());
  if (Math.hypot(R.me.x - s.x, R.me.z - s.z) < 90) { var bry = s.yaw || 0; R.fx.gpu.casing(mp.x - Math.sin(bry) * 0.3, mp.y, mp.z - Math.cos(bry) * 0.3, -Math.cos(bry), Math.sin(bry)); }
  RA.shot(clamp(1 - Math.hypot(R.me.x - s.x, R.me.z - s.z) / 95, 0, 1));
}
function raceBullets(R, dt) {
  var pos = R.bulL.geometry.attributes.position.array, me = R.me, cars = R.list, n = 0;
  for (var i = R.bul.length - 1; i >= 0; i--) {
    var b = R.bul[i], ox = b.x, oy = b.y, oz = b.z, dead = false;
    b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.life -= dt;
    for (var c = 0; c < cars.length && !dead; c++) {
      var car = cars[c]; if (car.wreck > 0 || car.sunk) continue;
      var cx = car.x, cy = car.y + 0.8, cz = car.z, sx = b.x - ox, sy = b.y - oy, sz = b.z - oz, L2 = sx * sx + sy * sy + sz * sz || 1;
      var f = clamp(((cx - ox) * sx + (cy - oy) * sy + (cz - oz) * sz) / L2, 0, 1), qx = ox + sx * f - cx, qy = oy + sy * f - cy, qz = oz + sz * f - cz;
      if (qx * qx + qy * qy * 2 + qz * qz < 1.7 * 1.7) {
        dead = true; R.fx.emit('spark', cx + qx, cy + qy, cz + qz, '#ffe08a', 6, 4, 0.3, 1);
        if (car.local || car.bot) R.damage(car, 2.2, 'bullet');
        if (car === me) { RA.ping(); R.shake = Math.max(R.shake, 0.12); }
      }
    }
    if (!dead && (b.y < 0.05 || b.life <= 0 || rwInBuilding(b.x, b.z, b.y))) { dead = true; if (b.life > 0 && Math.hypot(b.x - me.x, b.z - me.z) < 120) R.fx.impact(ox, Math.max(0.15, oy), oz, '#a89f92'); }
    if (dead) { R.bul.splice(i, 1); continue; }
    if (n < 160) { var l = Math.hypot(b.vx, b.vy, b.vz) || 1; pos[n * 6] = b.x; pos[n * 6 + 1] = b.y; pos[n * 6 + 2] = b.z; pos[n * 6 + 3] = b.x - b.vx / l * 2.4; pos[n * 6 + 4] = b.y - b.vy / l * 2.4; pos[n * 6 + 5] = b.z - b.vz / l * 2.4; n++; }
  }
  for (var k = n; k < 160; k++) { pos[k * 6 + 1] = -50; pos[k * 6 + 4] = -50; }
  R.bulL.geometry.attributes.position.needsUpdate = true;
}

/* ---------- капсулы и энергетики ---------- */
function raceCollect(R, dt) {
  var me = R.me, t = R.t, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(1, 1, 1), P = new THREE.Vector3();
  var nc = 0, nk = 0, gp = R.cG.geometry.attributes.position.array, gc = R.cG.geometry.attributes.color.array, ng = 0;
  for (var i = R.coll.length - 1; i >= 0; i--) {
    var c = R.coll[i];
    if (!c.alive) { if (c.perm) { c.resp -= dt; if (c.resp <= 0) c.alive = true; } else { R.coll.splice(i, 1); } continue; }
    var dx = me.x - c.x, dz = me.z - c.z, d2 = dx * dx + dz * dz;
    if (d2 < 2.4 * 2.4 && Math.abs(me.y - c.y) < 2 && !R.frozen && me.wreck <= 0) {
      c.alive = false; c.resp = 25; R.addPts(1); R.stat('caps', 1); Snd.coin(); R.fx.emit('spark', c.x, c.y + 0.8, c.z, c.type === 'can' ? '#5c9dff' : '#ff6a8a', 8, 3, 0.4, 2);
      if (!c.perm) R.coll.splice(i, 1);
      continue;
    }
    if (d2 > 140 * 140) continue;
    var y = c.y + 0.7 + Math.sin(t * 3 + i) * 0.12;
    if (c.type === 'cap') {
      if (nc >= 220) continue; E.set(0.5, t * 2 + i, 1.2); Q.setFromEuler(E); P.set(c.x, y, c.z); M.compose(P, Q, S); R.cW.setMatrixAt(nc, M); R.cR.setMatrixAt(nc, M); nc++;
    } else {
      if (nk >= 220) continue; E.set(0, t * 2 + i, 0.25); Q.setFromEuler(E); P.set(c.x, y, c.z); M.compose(P, Q, S); R.cC.setMatrixAt(nk, M); P.set(c.x, y + 0.27, c.z); M.compose(P, Q, S); R.cT.setMatrixAt(nk, M); nk++;
    }
    if (ng < 220) { gp[ng * 3] = c.x; gp[ng * 3 + 1] = y; gp[ng * 3 + 2] = c.z; var col = c.type === 'can' ? [0.3, 0.5, 1] : [1, 0.35, 0.5]; gc[ng * 3] = col[0]; gc[ng * 3 + 1] = col[1]; gc[ng * 3 + 2] = col[2]; ng++; }
  }
  R.cW.count = R.cR.count = nc; R.cC.count = R.cT.count = nk;
  [R.cW, R.cR, R.cC, R.cT].forEach(function (m) { m.instanceMatrix.needsUpdate = true; });
  for (var k = ng; k < 220; k++) gp[k * 3 + 1] = -50;
  R.cG.geometry.attributes.position.needsUpdate = true; R.cG.geometry.attributes.color.needsUpdate = true;
}

/* ---------- Вася: след из капсул, кружок, пакетик, буст, трек, глюки ---------- */
function raceVasyaSpot(R) {
  var me = R.me, V = RW.gv, near = RW.vgrid ? rwVertsNear(me.x, me.z, 165) : null;
  for (var tries = 0; tries < 60; tries++) {
    var v = near ? V[near[Math.floor(Math.random() * near.length)]] : V[Math.floor(Math.random() * V.length)]; if (!v) return null;
    if (v.round || v.n.length !== 2 || v.k === 'pier') continue;
    var nb = V[v.n[0]], dx = nb.x - v.x, dz = nb.z - v.z, l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    var side = Math.random() < 0.5 ? -1 : 1, px = -dz * side, pz = dx * side, x = v.x + px * (v.w / 2 + 1.3), z = v.z + pz * (v.w / 2 + 1.3);
    var d = Math.hypot(x - me.x, z - me.z);
    if (d < 60 || d > 160 || rwInWater(x, z) || rwInBuilding(x, z, 0.5) || rwNearRound(x, z, 18) || rwJuncNear(v.x, v.z, 6)) continue;
    return { x: x, z: z, zx: v.x + px * 3.5, zz: v.z + pz * 3.5, face: Math.atan2(-px, -pz) };
  }
  return null;
}
function raceVasyaTrail(R, sp) {
  var me = R.me, fx = -Math.sin(me.a), fz = -Math.cos(me.a), t0 = [me.x + fx * 16, me.z + fz * 16];
  var path = R.bfs(R.nearNode(t0[0], t0[1]), R.nearNode(sp.zx, sp.zz)).map(R.nodePos);
  var pts = [t0].concat(path).concat([[sp.zx, sp.zz]]), acc = 6, items = 0;
  for (var i = 0; i < pts.length - 1 && items < 40; i++) {
    var a = pts[i], b = pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    while (acc < L && items < 40) { var f = acc / L, x = a[0] + (b[0] - a[0]) * f + rnd(-0.8, 0.8), z = a[1] + (b[1] - a[1]) * f + rnd(-0.8, 0.8); if (!rwInWater(x, z) && !rwInBuilding(x, z, 0.5)) { R.coll.push({ x: x, z: z, y: 0, type: items % 3 === 2 ? 'can' : 'cap', alive: true, trail: true }); items++; } acc += 7; }
    acc -= L;
  }
  for (var k = 0; k < 10; k++) { var an = Math.random() * 6.28, r = 1.2 + Math.random() * 2.2; R.coll.push({ x: sp.x + Math.cos(an) * r, z: sp.z + Math.sin(an) * r, y: 0.1, type: k % 2 ? 'can' : 'cap', alive: true, trail: true }); }
}
function raceVasya(R, dt) {
  var V = R.vasya, m = V.m, me = R.me, t;
  if (V.st === 'off' || !V.st) {
    V.next -= dt; if (V.next > 0 || R.frozen || R.ended) return;
    var sp = raceVasyaSpot(R); if (!sp) { V.next = 3; return; }
    V.st = 'on'; V.on = true; V.t = 0; V.gave = 0; V.x = sp.x; V.z = sp.z; V.zx = sp.zx; V.zz = sp.zz; V.face = sp.face; V.said = 0; V.called = 0; V.react = 0; V.dodge = 0; V.hold = 0;
    m.visible = true; m.position.set(sp.x, Math.max(0.14, rwBaseY(sp.x, sp.z) + 0.02), sp.z); m.rotation.set(0, sp.face, 0); m.refs.wbag.visible = false;
    if (V.h) { m.position.y = rwBaseY(sp.x, sp.z) + 0.01; m.rotation.set(0, sp.face + Math.PI, 0); V.h.play('dance', { fade: 0 }); V.flip = false; }
    R.vZone.position.set(sp.zx, rwBaseY(sp.zx, sp.zz) + 0.06, sp.zz); R.vZone.visible = true; R.vZoneTxt.position.set(sp.zx, 2.4, sp.zz); R.vZoneTxt.visible = true;
    raceVasyaTrail(R, sp);
    R.toast('💊 ВАСЯ ГДЕ-ТО РЯДОМ - ИДИ ПО СЛЕДУ ИЗ КАПСУЛ!', '#c77dff');
    return;
  }
  V.t += dt; t = V.t;
  var Rf = m.refs, dme = Math.hypot(me.x - V.x, me.z - V.z), dz = Math.hypot(me.x - V.zx, me.z - V.zz), ot = R.ot, dot = Math.hypot(ot.x - V.x, ot.z - V.z);
  R.vZone.material.opacity = 0.5 + Math.sin(R.t * 6) * 0.35; R.vZone.scale.setScalar(1 + Math.sin(R.t * 4) * 0.06);
  if (V.st === 'on') {
    if (!V.said && dme < 45) { V.said = 1; raceVasSay(R, pick(VASYA_LINES)); }
    else if (V.said && !V.called && dme < 24) { V.called = 1; setTimeout(function () { if (V.st === 'on') raceVasSay(R, pick(VASYA_CALL)); }, 2600); }
    if (V.said && !V.react && dot < 14 && t > 3) { V.react = 1; raceVasSay(R, ot.role === 'guard' ? pick(VASYA_COP) : pick(VASYA_GEG)); }
    if (V.dodge <= 0 && ((dme < 4 && Math.hypot(me.vx, me.vz) > 6) || (dot < 4 && Math.hypot(ot.vx, ot.vz) > 6))) { V.dodge = 0.001; raceVasSay(R, pick(VASYA_DODGE)); }
    if (V.h) raceVasyaHero(R, V, dt, 'on');
    var wob = Math.sin(t * 9);
    Rf.armL.rotation.set(Math.sin(t * 11) * 0.5, 0, -2.4 - Math.sin(t * 13) * 0.6); Rf.armR.rotation.set(Math.cos(t * 10) * 0.5, 0, 2.4 + Math.cos(t * 12) * 0.6);
    Rf.legL.rotation.x = Math.sin(t * 9) * 0.5; Rf.legR.rotation.x = -Math.sin(t * 9) * 0.5; Rf.head.rotation.z = Math.sin(t * 5) * 0.35; Rf.head.rotation.y = Math.sin(t * 3.3) * 0.5; Rf.upper.rotation.z = wob * 0.12;
    var y = 0.14 + Math.abs(Math.sin(t * 6)) * 0.25;
    if (V.h) { y = m.position.y; if (V.dodge > 0) { V.dodge += dt; if (V.dodge > 1.8) V.dodge = 0; } }
    else if (V.dodge > 0) { V.dodge += dt; var k = clamp((V.dodge - 0.001) / 0.8, 0, 1); y += Math.sin(k * Math.PI) * 2.5; m.rotation.x = -k * Math.PI * 2; if (k >= 1) { V.dodge = 0; m.rotation.x = 0; } }
    m.position.y = y;
    if (Math.random() < 0.02 && !R.frozen) R.coll.push({ x: V.x + rnd(-1.5, 1.5), z: V.z + rnd(-1.5, 1.5), y: 0.1, type: 'cap', alive: true, trail: true });
    // встал на кружок и почти стоит
    if (dz < 3.4 && Math.hypot(me.vx, me.vz) < 3.5 && me.y < 1 && me.wreck <= 0) { V.hold += dt; if (V.hold > 0.5) { V.st = 'give'; V.gt = 0; Snd.steal(); } } else V.hold = 0;
    if (t > 80 && dme > 40) raceVasyaLeave(R);
  } else if (V.st === 'give') {
    V.gt += dt; var gt = V.gt;
    var want = Math.atan2(me.x - V.x, me.z - V.z); m.rotation.set(0, want, 0); m.position.y = 0.14;
    if (V.h) { raceVasyaHero(R, V, dt, 'give', want); }
    else Rf.armL.rotation.set(0, 0, -0.2); Rf.legL.rotation.x = Rf.legR.rotation.x = 0; Rf.head.rotation.set(0, 0, 0);
    if (!V.h) Rf.armR.rotation.set(-clamp(gt / 0.5, 0, 1) * 1.5, 0, 0); Rf.wbag.visible = V.h ? gt < 1.15 : gt < 0.9;
    if (gt < 0.9) { var step = clamp(gt / 0.9, 0, 1) * 1.2; m.position.x = V.x + Math.sin(want) * step; m.position.z = V.z + Math.cos(want) * step; }
    if (gt >= 0.9 && gt < 1.4) {
      var f = (gt - 0.9) / 0.5, hp = new THREE.Vector3(); if (V.h) { V.h.root.updateMatrixWorld(true); V.h.bones.hand_r.getWorldPosition(hp); } else { Rf.armR.updateMatrixWorld(true); hp.set(0, -0.55, 0.08).applyMatrix4(Rf.armR.matrixWorld); }
      R.flyBag.visible = true; R.flyBag.position.set(hp.x + (me.x - hp.x) * f, hp.y + (me.y + 1.2 - hp.y) * f + Math.sin(f * Math.PI) * 1.4, hp.z + (me.z - hp.z) * f); R.flyBag.rotation.set(f * 8, f * 5, 0);
    }
    if (gt >= 1.4 && !V.gave) {
      V.gave = 1; R.flyBag.visible = false;
      var bad = Math.random() < 0.25;
      me.boost = 18; me.nitro = 1; R.stat('vasya', 1); R.addPts(2);
      R.fx.emit('spark', me.x, me.y + 1.5, me.z, '#ffffff', 40, 8, 0.8, 3);
      if (bad) { raceVasSay(R, pick(VASYA_BAD)); if (PREF.glitch !== false) { me.halu = 7; R.toast('БРАКОВАННЫЙ ПАКЕТИК! ГЛЮКИ', '#c77dff'); raceTrack.play(0.9); } else R.toast('бракованный пакетик - Вася извиняется', '#c77dff'); } // этап 5.5: короче, мягче, выключается
      else { raceVasSay(R, pick(VASYA_GIVE)); R.toast('🚀 БУСТ ОТ ВАСИ! 18 СЕКУНД', '#ffd23f'); raceTrack.play(1); }
      if (!R.solo) R.send();
    }
    if (gt > 2.2) raceVasyaLeave(R);
  } else if (V.st === 'leave') {
    V.lt += dt; var lt = V.lt;
    if (V.h) raceVasyaHero(R, V, dt, 'leave');
    else { Rf.armL.rotation.set(0, 0, -2.6 - Math.sin(lt * 14) * 0.4); Rf.armR.rotation.set(0, 0, 2.6 + Math.sin(lt * 14) * 0.4); }
    if (lt > 1.5) { var away = V.face + Math.PI; m.rotation.y = V.h ? away + Math.PI : away; m.position.x += Math.sin(away) * 2.5 * dt; m.position.z += Math.cos(away) * 2.5 * dt; if (!V.h) { Rf.legL.rotation.x = Math.sin(lt * 10) * 0.6; Rf.legR.rotation.x = -Math.sin(lt * 10) * 0.6; } }
    if (lt > 3.5) { m.visible = false; V.st = 'off'; V.on = false; V.next = 30 + Math.random() * 20; for (var i = R.coll.length - 1; i >= 0; i--) if (R.coll[i].trail && Math.hypot(R.coll[i].x - V.x, R.coll[i].z - V.z) < 6) R.coll.splice(i, 1); }
  }
}
function raceVasyaLeave(R) { var V = R.vasya; V.st = 'leave'; V.lt = 0; V.gave = 0; if (V.h) V.h.play('cheer', { fade: 0.2, speed: 1.2 }); R.vZone.visible = R.vZoneTxt.visible = false; V.m.refs.wbag.visible = false; R.flyBag.visible = false; }
function raceVasSay(R, line) {
  var b = $('vasBubble'); $('vasTxt').textContent = line; b.classList.remove('show'); void b.offsetWidth; b.classList.add('show');
  clearTimeout(R._vb); R._vb = setTimeout(function () { b.classList.remove('show'); }, 3800);
  rSay(line, 1.85, 1.2);
}

/* ---------- камеры скорости ---------- */
function raceCams(R, dt) {
  var g = R.geg, sim = g.local || g.bot;
  RW.cams.forEach(function (c, i) {
    if (c.cd > 0) c.cd -= dt; c.fl.material.opacity = Math.max(0, c.fl.material.opacity - dt * 3); c.fl.visible = c.fl.material.opacity > 0.01;
    if (!sim || c.cd > 0 || R.frozen || R.ended) return;
    if (Math.hypot(g.x - c.x, g.z - c.z) < 7.5 && Math.hypot(g.vx, g.vz) > 16.7 && g.y < 2) {
      c.cd = 10; c.fl.material.opacity = 1; if (Math.hypot(R.me.x - c.x, R.me.z - c.z) < 60) RA.click();
      if (g.local) { R.toast('КАМЕРА ЗАСЕКЛА', '#FF8A1F', 'b'); R.toast('полиция знает, где ты', '#ff8c42'); if (!R.solo) netSend({ t: 'rcam', i: i }); else R.botReveal = 6; if (R.city) cityOffense(R, 'camera'); }
      else { R.reveal = 6; R.stat('cams', 1); R.toast('📸 КАМЕРА ЗАСЕКЛА ЖИГУ!', '#9be564'); }
    }
  });
}
/* ---------- шлагбаумы в арках: падают за Гегичем ---------- */
function raceGates(R, dt) {
  var g = R.geg;
  R.gates.forEach(function (G) {
    var a = G.a, inA = Math.abs(g.x - a.x) < a.w / 2 + 0.5 && Math.abs(g.z - a.z) < a.d / 2 + 0.5 && g.y < 4;
    if (G.cd > 0) G.cd -= dt;
    if (inA && !G.inG && G.st === 0 && G.cd <= 0) { G.st = 1; G.t = 1.0; }
    G.inG = inA;
    if (G.st === 1) { G.t -= dt; if (G.t <= 0) { G.st = 2; G.t = 6; R.dyn.push(G.col); if (Math.hypot(R.me.x - a.gx, R.me.z - a.gz) < 60) { RA.click(); if (R.role === 'gegich') R.toast('ШЛАГБАУМ ЗАКРЫЛСЯ ЗА ТОБОЙ!', '#9be564'); else R.toast('ШЛАГБАУМ! ЖИГА УШЛА ДВОРАМИ', '#ff8c42'); } } }
    else if (G.st === 2) { G.t -= dt; if (G.t <= 0) { G.st = 0; G.cd = 10; var k = R.dyn.indexOf(G.col); if (k >= 0) R.dyn.splice(k, 1); } }
    var tgt = G.st === 2 ? 0 : 1.45; G.ang += (tgt - G.ang) * Math.min(1, dt * 6); G.arm.rotation.z = G.ang;
  });
}
/* ---------- глюки ---------- */
function raceHalu(R, dt) {
  var me = R.me, on = me.halu > 0;
  document.body.classList.toggle('halu', on);
  if (!on) { if (R.haluWas) { R.haluWas = false; $('rHalu').innerHTML = ''; R.scene.fog.color.set(LOOK.raceFog); if (raceTrack.playing) raceTrack.rate(1); } return; }
  R.haluWas = true;
  R.scene.fog.color.setHSL((R.t * 0.08) % 1, 0.35, 0.4); // этап 5.5: туман переливается медленнее и бледнее
  R.haluFx -= dt;
  if (R.haluFx <= 0) {
    R.haluFx = 0.9; var box = $('rHalu'), e = document.createElement('span');
    if (Math.random() < 0.22) { e.className = 'ht'; e.textContent = pick(HALU_TEXT); } else { e.textContent = pick(HALU_EMOJI); e.style.fontSize = (30 + Math.random() * 70) + 'px'; }
    e.style.left = (5 + Math.random() * 85) + '%'; e.style.top = (10 + Math.random() * 70) + '%'; e.style.animationDuration = (2.5 + Math.random() * 2) + 's';
    box.appendChild(e); setTimeout(function () { if (e.parentNode) e.parentNode.removeChild(e); }, 4500);
    while (box.children.length > 6) box.removeChild(box.firstChild);
  }
}

/* ---------- сеть ---------- */
export function raceExtrasNet(R, m) {
  var me = R.me;
  if (m.t === 'rcam') { if (R.role !== 'guard') return; R.reveal = 6; R.stat('cams', 1); var c = RW.cams[m.i]; if (c) c.fl.material.opacity = 1; R.toast('📸 КАМЕРА ЗАСЕКЛА ЖИГУ!', '#9be564'); RA.radio(1); return; }
  if (m.t === 'remp') { me.emp = 6; R.toast('ЭМИ!', '#2453FF', 'b'); R.toast('нитро, способности и предметы отключены', '#5cc8ff'); RA.radio(1); return; }
  if (m.t === 'rdec') { if (R.role !== 'guard') return; R.decoyT = 10; var a = Math.random() * 6.28; R.decoy = { x: (R.geg || me).x + Math.cos(a) * 70, z: (R.geg || me).z + Math.sin(a) * 70, vx: Math.cos(a + 1) * 22, vz: Math.sin(a + 1) * 22 }; return; }
  if (m.t === 'rharp') { me.flat = 2.5; me.vx *= 0.45; me.vz *= 0.45; R.damage(me, 6, 'harpoon'); R.cableT = 0.8; R.toast('ГАРПУН! ЗАЦЕПИЛИ', '#D9261C', 'b'); Snd.hit(); return; }
  if (m.t === 'rheli') { R.heliT = 12; if (R.role === 'gegich') { me.heliSlow = 12; R.toast('ВЫЗВАЛИ ВЕРТОЛЁТ', '#D9261C', 'b'); R.toast('машина едет медленнее', '#ff5a5f'); } else { R.reveal = 12; R.toast('🚁 НАПАРНИК ВЫЗВАЛ ВЕРТОЛЁТ!', '#7bdff2'); } return; }
}

/* ---------- интерфейс ---------- */
export function raceHudSlow(R) {
  var vb = $('vasBubble'), V = R.vasya;
  if (V.on && vb.classList.contains('show')) {
    var v = new THREE.Vector3(V.m.position.x, V.m.position.y + 3.4, V.m.position.z).project(R.cam);
    if (v.z < 1 && Math.abs(v.x) < 0.85 && v.y < 0.75 && v.y > -0.6) { vb.style.left = ((v.x + 1) / 2 * window.innerWidth) + 'px'; vb.style.top = ((1 - v.y) / 2 * window.innerHeight) + 'px'; vb.classList.remove('free'); } else vb.classList.add('free');
  } else if (!V.on) vb.classList.add('free');
}
export function raceMinimap(R) {
  var cv = $('rMap'), x = cv.getContext('2d'), S = cv.width, me = R.me, t = R.t, VW = 240, s = S / VW, k = RW.mmK, cx = me.x, cz = me.z;
  function X(v) { return (v - cx) * s + S / 2; } function Y(v) { return (v - cz) * s + S / 2; }
  x.fillStyle = '#2f6ea0'; x.fillRect(0, 0, S, S);
  x.drawImage(RW.mm, (cx - VW / 2 - RW.mmX0) * k, (cz - VW / 2 - RW.mmZ0) * k, VW * k, VW * k, 0, 0, S, S);
  function edge(px, pz, col, r) {
    var ex = X(px), ey = Y(pz), m = 10;
    if (ex >= m && ex <= S - m && ey >= m && ey <= S - m) { x.fillStyle = col; x.beginPath(); x.arc(ex, ey, r, 0, 7); x.fill(); return; }
    var ang = Math.atan2(ey - S / 2, ex - S / 2), q = Math.min((S / 2 - m) / Math.abs(Math.cos(ang) || 1e-6), (S / 2 - m) / Math.abs(Math.sin(ang) || 1e-6));
    x.save(); x.translate(S / 2 + Math.cos(ang) * q, S / 2 + Math.sin(ang) * q); x.rotate(ang); x.fillStyle = col; x.strokeStyle = '#111'; x.lineWidth = 2; x.beginPath(); x.moveTo(9, 0); x.lineTo(-6, -7); x.lineTo(-6, 7); x.closePath(); x.fill(); x.stroke(); x.restore();
  }
  x.fillStyle = '#ff6a3d'; for (var n = 0; n < RW.nitroSpots.length; n++) if (R.nitro[n] <= 0) x.fillRect(X(RW.nitroSpots[n][0]) - 2, Y(RW.nitroSpots[n][1]) - 2, 4, 4);
  x.fillStyle = '#9be564'; x.font = 'bold 11px Inter, sans-serif'; R.crates.forEach(function (c) { if (c.alive) x.fillText('?', X(c.x) - 3, Y(c.z) + 4); });
  x.fillStyle = '#ffffff'; RW.cams.forEach(function (c) { x.fillRect(X(c.x) - 1.5, Y(c.z) - 1.5, 3, 3); });
  R.haz.forEach(function (h) { if (h.k === 'block') { x.fillStyle = '#ff2030'; x.fillRect(X(h.x) - 4, Y(h.z) - 4, 8, 8); } });
  x.fillStyle = '#ff6a8a'; R.coll.forEach(function (c) { if (c.trail && c.alive && Math.hypot(c.x - me.x, c.z - me.z) < 90) x.fillRect(X(c.x) - 1.5, Y(c.z) - 1.5, 3, 3); });
  var V = R.vasya; if (V.on && Math.hypot(V.x - me.x, V.z - me.z) < 90) { x.fillStyle = '#c77dff'; x.beginPath(); x.arc(X(V.x), Y(V.z), 5, 0, 7); x.fill(); }
  x.fillStyle = '#ff4060'; R.sh.forEach(function (sh) { if (sh.st !== 'down' && Math.hypot(sh.x - me.x, sh.z - me.z) < 90) x.fillRect(X(sh.x) - 2, Y(sh.z) - 2, 4, 4); });
  var CHd = R.city ? cityHud(R) : null; // этап 5.2: зона поиска и вертолёт
  if (CHd && CHd.zone) { x.save(); x.strokeStyle = 'rgba(255,70,60,0.9)'; x.fillStyle = 'rgba(255,70,60,0.13)'; x.lineWidth = 2; x.setLineDash([6, 4]); x.beginPath(); x.arc(X(CHd.zone.x), Y(CHd.zone.z), Math.max(8, CHd.zone.r * s), 0, 7); x.fill(); x.stroke(); x.restore(); }
  if (CHd && CHd.heli) { var hx = X(CHd.heli.x), hy = Y(CHd.heli.z); if (hx > 4 && hx < S - 4 && hy > 4 && hy < S - 4) { x.strokeStyle = '#7bdff2'; x.lineWidth = 2; x.beginPath(); x.moveTo(hx - 6, hy - 6); x.lineTo(hx + 6, hy + 6); x.moveTo(hx + 6, hy - 6); x.lineTo(hx - 6, hy + 6); x.stroke(); } }
  if (RW.spanOn) (RW.spans || []).forEach(function (sp) { if (sp.st === 'closed') return; x.save(); x.strokeStyle = sp.st === 'warn' ? '#ffd23f' : '#ff2030'; x.lineWidth = 5; x.beginPath(); x.moveTo(X(sp.x - sp.nx * 14), Y(sp.z - sp.nz * 14)); x.lineTo(X(sp.x + sp.nx * 14), Y(sp.z + sp.nz * 14)); x.stroke(); x.restore(); }); // этап 5.4: разводят
  (R.extra || []).forEach(function (e) { var sx = R.spotOf(e.ptr); edge(sx[0], sx[1], '#ff8c42', 5 + Math.sin(t * 6 + 1) * 1.5); }); // этап 5.3: доп. заказы
  var STh = R.stz && R.stz.hint; // этап 7.4: подсказка, где заначка
  if (STh) { x.save(); x.strokeStyle = 'rgba(255,225,74,0.95)'; x.fillStyle = 'rgba(255,225,74,0.12)'; x.lineWidth = 2; x.setLineDash([5, 4]); x.beginPath(); x.arc(X(STh.x), Y(STh.z), Math.max(7, STh.r * s), 0, 7); x.fill(); x.stroke(); x.restore(); if (Math.hypot(STh.x - cx, STh.z - cz) > VW / 2 - 12) edge(STh.x, STh.z, '#ffe14a', 5); } // круг за краем - стрелка
  var BQs = R.bq; // этап 7.5: бабушка с корюшкой (зовёт) и Валя (ждёт корюшку) - пунктир маршрута
  if (BQs && BQs.ph === 'offer' && BQs.g) edge(BQs.g.x, BQs.g.z, '#4fd2ff', 6 + Math.sin(t * 7) * 2);
  if (BQs && BQs.ph === 'carry' && BQs.s) {
    var BP = BQs.path; if (BP && BP.length > 3) { x.save(); x.strokeStyle = 'rgba(79,210,255,0.9)'; x.lineWidth = 3; x.setLineDash([7, 5]); x.lineJoin = 'round'; x.beginPath(); x.moveTo(X(BP[0]), Y(BP[1])); for (var bi = 2; bi < BP.length; bi += 2) x.lineTo(X(BP[bi]), Y(BP[bi + 1])); x.stroke(); x.restore(); }
    edge(BQs.s.x, BQs.s.z, '#4fd2ff', 6 + Math.sin(t * 7) * 2);
  }
  var SRp = srOn(R) ? R.sr.path : null; // этап 7.2: маршрут уличной гонки
  if (SRp && SRp.length > 3) { x.save(); x.strokeStyle = 'rgba(216,255,58,0.9)'; x.lineWidth = 3; x.lineJoin = 'round'; x.beginPath(); x.moveTo(X(SRp[0]), Y(SRp[1])); for (var pi = 2; pi < SRp.length; pi += 2) x.lineTo(X(SRp[pi]), Y(SRp[pi + 1])); x.stroke(); x.restore(); }
  if (!R.sbx) { var s0 = R.pkSpot(); edge(s0[0], s0[1], SRp ? '#d8ff3a' : '#ffd23f', 6 + Math.sin(t * 6) * 2); }
  else { // этап 8: песочница - враги точками (полиция синяя, бандиты красные; в бою мигают), боты-игроки, своя тачка
    (R.foes || []).forEach(function (f) { if (f.st === 'dead' || Math.hypot(f.x - me.x, f.z - me.z) > 110) return; x.fillStyle = f.T.law ? (f.hostile && Math.floor(t * 5) % 2 ? '#ffffff' : '#3b6bff') : (f.hostile ? '#ff3b3b' : '#b8616a'); x.beginPath(); x.arc(X(f.x), Y(f.z), f.hostile ? 3.5 : 2.5, 0, 7); x.fill(); });
    (R.sbBots || []).forEach(function (b) { if (b.dead) return; x.fillStyle = '#7bdff2'; x.beginPath(); x.arc(X(b.x), Y(b.z), 3.5, 0, 7); x.fill(); });
    (R.parked || []).forEach(function (P) { if (P.own) edge(P.x, P.z, '#ffd23f', 5); });
    milMinimap(R, x, X, Y); // 10.3
  }
  function car(c, col, isMe, a) {
    var ex = X(c.x), ey = Y(c.z);
    if (ex < 6 || ex > S - 6 || ey < 6 || ey > S - 6) { edge(c.x, c.z, col, 5); return; }
    x.save(); x.translate(ex, ey); x.rotate(-(a === undefined ? c.a : a)); x.fillStyle = col; x.strokeStyle = isMe ? '#ffffff' : '#111'; x.lineWidth = 2; x.beginPath(); x.moveTo(0, -9); x.lineTo(6, 7); x.lineTo(-6, 7); x.closePath(); x.fill(); x.stroke(); x.restore();
  }
  var g = R.geg, flash = Math.floor(t * 5) % 2 ? '#3b6bff' : '#ffffff';
  R.cops.forEach(function (c) { if (c !== me && R.role === 'gegich' && Math.hypot(c.x - me.x, c.z - me.z) > 150) return; car(c, c === me ? '#7bdff2' : (c.calm ? '#9aa0aa' : flash), c === me); });
  var SRc = R.sr && R.sr.car && !R.sr.car.gone && R.sr.ph !== 'done' ? R.sr.car : null; if (SRc) car(SRc, '#d8ff3a', false); // этап 7.2: уличный гонщик
  if (R.coop) { // этап 7.20: полиция друзей и сами друзья (в погоне - мигают)
    (R.phan || []).forEach(function (ph) { car(ph, ph.fl & 1 ? '#9aa0aa' : flash, false); });
    R.list.forEach(function (c) { if (c.remote && !c.off) car(c, c.cst === 1 && Math.floor(t * 4) % 2 ? '#ff5a4a' : '#ffd23f', false, c.foot ? 0 : undefined); });
  }
  if (!g) return;
  if (R.role === 'gegich') car(g, '#ff4d4d', true);
  else {
    if (raceGegVisible(R)) car(g, '#ff4d4d', false);
    else if (R.decoyT > 0) car(R.decoy, '#ff4d4d', false, 0);
    else if (R.lastSeen) { x.fillStyle = 'rgba(255,77,77,0.6)'; x.font = 'bold 14px Inter, sans-serif'; x.fillText('?', X(R.lastSeen.x) - 4, Y(R.lastSeen.z) + 5); }
    if (R.reveal > 0 || R.heliT > 0) { x.strokeStyle = '#ff4d4d'; x.lineWidth = 2; x.beginPath(); x.arc(X(g.x), Y(g.z), 10 + Math.sin(t * 8) * 3, 0, 7); x.stroke(); }
  }
}

/* исполняемый код (по порядку исходного game.js; зовёт точка сборки) */
export function init() {
voiceRegister('vasya', ONB_LINES.concat(VASYA_CALL, VASYA_GIVE, VASYA_BAD, VASYA_COP, VASYA_GEG, VASYA_DODGE, VASYA_LINES), 'Вася'); voiceRegister('dps', MEGAPHONE, 'ДПС (мегафон)', 'mega'); // этап 5.4: голоса друзей
['pointerdown', 'keydown', 'touchend'].forEach(function (ev) { document.addEventListener(ev, function f() { raceTrack.prime(); document.removeEventListener(ev, f); }); });
}
