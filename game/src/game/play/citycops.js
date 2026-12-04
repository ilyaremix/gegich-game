// клей с city.js: улицы, машины полиции
// Этап 13: перенесено из game.js без изменений логики (tools/modules/split.mjs). Описание системы - docs/modules/.
import * as THREE from 'three';
import { Snd } from '../audio/snd.js';
import { $, ConeG, clamp, glow, mat, mesh, rbox, rnd, textTex } from '../state.js';
import { netSend } from '../net/transport.js';
import { RW } from '../world/rw.js';
import { rwGroundH, rwInWater, rwNearV, rwSegDist } from '../world/rwgraph.js';
import { mergeModelVC } from '../vehicles/vcmodel.js';
import { RACE } from '../core/race.js';
import { RA } from '../core/racectl.js';
import { VSPEC } from './race3.js';
import { racePerk } from '../garage/glue.js';
import { hyp } from '../../core/fmath.js'; // 14: быстрый корень вместо Math.hypot

export var RACE_PREP;

/* ================= ИНТЕРФЕЙС «ПРОТОКОЛ» (этап 1) ================= */
export var UI = { garage: false, back: '', backBound: false };
/* этап 5.1: адрес заказа - ближайшая улица с названием (сетка отрезков дорог 40 м) */
export function raceStreetAt(x, z) {
  var best = '', bd = 1e9, cx = Math.floor(x / 40), cz = Math.floor(z / 40);
  for (var i = cx - 1; i <= cx + 1; i++) for (var j = cz - 1; j <= cz + 1; j++) { var L = RW.sgrid && RW.sgrid[i + ',' + j]; if (L) for (var q = 0; q < L.length; q++) { var sg = L[q]; if (!sg.r || !sg.r.name) continue; var d = rwSegDist(sg, x, z); if (d < bd) { bd = d; best = sg.r.name; } } }
  return bd < 60 ? best : '';
}
/* этап 5.2: машины полиции «Свободного города» - из пула моделей (4 патрульные + 2 «буханки» ОМОН) */
export function cityUnitAdd(R, type, x, z, a) {
  var all = R.Cs.concat(R.Om || []), M = null, i;
  for (i = 0; i < all.length && !M; i++) if (!all[i].used && all[i].copType === type) M = all[i];
  for (i = 0; i < all.length && !M; i++) if (!all[i].used && type !== 'omon' && all[i].copType !== 'omon') M = all[i]; // нужного типа нет - любой патрульный
  if (!M) return null;
  M.used = true; R.resetModel(M); M.root.visible = true;
  var car = R.mkCar('guard', x, z, a); car.M = M; car.spec0 = VSPEC[M.copType] || VSPEC.vesta; car.bot = true; car.local = false; car.remote = false; car.nick = 'ДПС';
  car.ci = all.indexOf(M); car.heard = performance.now(); car.y = rwGroundH(x, z, 4); car.airX = car.airZ = undefined; car.M0 = M; car.vm = 'own';
  R.list.push(car); R.cops.push(car); R.updOt();
  return car;
}
export function cityUnitDrop(R, car) {
  var i = R.list.indexOf(car); if (i >= 0) R.list.splice(i, 1); i = R.cops.indexOf(car); if (i >= 0) R.cops.splice(i, 1);
  if (car.M) { car.M.root.visible = false; car.M.used = false; } car.gone = true; R.updOt();
}

/* методы RACE, вынесенные сюда (в RACE - ссылки на них; this - RACE) */
export var RHAZ = {
  blockSpot: function () {
    var g = this.geg, fx = -Math.sin(g.a), fz = -Math.cos(g.a), sp = hyp(g.vx, g.vz), dist = clamp(sp * 1.6, 28, 55);
    if (sp > 3) { fx = g.vx / sp; fz = g.vz / sp; }
    var px = g.x + fx * dist, pz = g.z + fz * dist, vi = rwNearV(px, pz), v = RW.gv[vi];
    if (!v || v.round || hyp(v.x - px, v.z - pz) > 30 || rwInWater(v.x, v.z)) return null;
    var best = null, bd = -2; v.n.forEach(function (ni) { var n = RW.gv[ni], dx = n.x - v.x, dz = n.z - v.z, l = hyp(dx, dz), d = Math.abs((dx * fx + dz * fz) / l); if (d > bd) { bd = d; best = [dx / l, dz / l]; } });
    if (!best) return null;
    var w = v.w, x = v.x, z = v.z;
    if (v.j) { x += best[0] * (w / 2 + 6) * Math.sign(best[0] * fx + best[1] * fz || 1); z += best[1] * (w / 2 + 6) * Math.sign(best[0] * fx + best[1] * fz || 1); }
    return { k: 'block', x: x, z: z, ang: Math.atan2(-best[0], -best[1]), len: w - 4.4, gap: this.rng() < 0.5 ? -1 : 1 };
  },
  addHaz: function (h, mine) {
    var H = { o: h.o, k: h.k, x: h.x, z: h.z, a: h.a || 0, vx: h.vx || 0, vz: h.vz || 0, life: h.k === 'block' ? 14 : (h.k === 'smoke' ? 12 : 20), mine: mine, hit: {}, mesh: new THREE.Group() };
    var g = H.mesh, s;
    if (h.k === 'oil') { var o = new THREE.Mesh(new THREE.CircleGeometry(2.6, 24), new THREE.MeshPhongMaterial({ color: '#0d0d12', shininess: 120, specular: '#8a6cff', transparent: true, opacity: 0.9 })); o.rotation.x = -Math.PI / 2; o.position.y = 0.05; o.scale.set(1, 0.75, 1); g.add(o); }
    else if (h.k === 'spikes' || h.k === 'nails') { var wd = h.k === 'nails' ? 6 : 4.2; rbox(wd, 0.12, 0.5, 0.04, mat('#2b2d35'), 0, 0.1, 0, g); for (s = -Math.floor(wd / 0.64); s <= Math.floor(wd / 0.64); s++) mesh(ConeG(0.09, 0.32), mat(h.k === 'nails' ? '#b0b4ba' : '#d6dae0'), s * 0.32, 0.3, 0, g); g.rotation.y = h.a; }
    else if (h.k === 'smoke') { H.cloud = true; for (s = 0; s < 6; s++) { var c = glow('#9a9aa6', 9 + Math.random() * 4, g, 0.55, null, true); c.material.blending = THREE.NormalBlending; c.position.set(rnd(-3, 3), 1.5 + Math.random() * 2, rnd(-3, 3)); } }
    else if (h.k === 'block') {
      var len = h.len || 13.6, off = h.gap * 2.2, strip = mat('#e63946'), wh = mat('#f4f1de');
      for (var b = 0; b < 4; b++) { var bx = -len / 2 + (b + 0.5) * len / 4; rbox(len / 4 - 0.2, 0.9, 0.5, 0.1, b % 2 ? strip : wh, bx, 0.75, 0, g); rbox(0.12, 0.6, 0.6, 0.04, mat('#2b2d35'), bx, 0.3, 0, g); }
      var sg = new THREE.Mesh(new THREE.PlaneGeometry(3, 0.7), new THREE.MeshBasicMaterial({ map: textTex(['СТОЙ! ПОСТ ДПС'], '#1f4fd1', '#ffffff', 512, 96, 46), side: THREE.DoubleSide })); sg.position.set(0, 1.8, 0); g.add(sg);
      for (var cc = 0; cc < 4; cc++) mesh(ConeG(0.3, 0.8), mat('#ff7a1a'), -len / 2 + cc * len / 3, 0.4, 1.2, g);
      var gl1 = glow('#2a5bff', 2.4, g, 0.8, null, true); gl1.position.set(-len / 2, 1.4, 0); var gl2 = glow('#ff2030', 2.4, g, 0.8, null, true); gl2.position.set(len / 2, 1.4, 0); H.gl = [gl1, gl2];
      g.children.forEach(function (ch) { ch.position.x += off; });
      var ang = h.ang !== undefined ? h.ang : (h.ax ? 0 : Math.PI / 2), ux = Math.cos(ang), uz = -Math.sin(ang); g.rotation.y = ang;
      H.cols = [];
      for (var q = -len / 2 + 0.3; q <= len / 2 - 0.3; q += 0.8) { var cq = { box: false, x: h.x + ux * (q + off), z: h.z + uz * (q + off), r: 0.45, h: 1.3 }; cq.x0 = cq.x - 0.45; cq.x1 = cq.x + 0.45; cq.z0 = cq.z - 0.45; cq.z1 = cq.z + 0.45; H.cols.push(cq); this.dyn.push(cq); }
      H.col = H.cols[0];
      this.fx.emit('smoke', h.x, 1, h.z, '#ccc', 14, 2, 1.2, 1);
    }
    // этап 2.2: блокпост и шипы - десяток мешей склеиваются в 1-2 (цвета в вершинах); склеенные геометрии потом удаляем
    if (h.k === 'block' || h.k === 'spikes' || h.k === 'nails') {
      var had = new Set(); g.traverse(function (o) { if (o.geometry) had.add(o.geometry); });
      var mg = mergeModelVC(g, null); mg.rotation.copy(g.rotation); H.own = [];
      mg.traverse(function (o) { if (o.geometry && !had.has(o.geometry)) H.own.push(o.geometry); });
      H.mesh = g = mg;
    }
    g.position.set(H.x, rwGroundH(H.x, H.z, 0), H.z); this.scene.add(g); this.haz.push(H);
  },
  updHaz: function (dt) {
    var self = this;
    for (var i = this.haz.length - 1; i >= 0; i--) {
      var H = this.haz[i]; H.life -= dt;
      if (H.k === 'spikes' && (H.vx || H.vz)) { H.x += H.vx * dt; H.z += H.vz * dt; var dmp = Math.exp(-2.6 * dt); H.vx *= dmp; H.vz *= dmp; if (hyp(H.vx, H.vz) < 1) H.vx = H.vz = 0; H.mesh.position.set(H.x, 0, H.z); }
      if (H.gl) { var on = Math.floor(this.t * 6) % 2; H.gl[0].material.opacity = on ? 0.9 : 0.1; H.gl[1].material.opacity = on ? 0.1 : 0.9; }
      if (H.cloud) H.mesh.children.forEach(function (c) { c.material.opacity = Math.min(0.55, H.life / 3); });
      if (H.life < 1 && !H.cloud) H.mesh.scale.setScalar(Math.max(0.01, H.life));
      if (H.life <= 0) { var self2 = this; this.scene.remove(H.mesh); if (H.own) H.own.forEach(function (gg) { gg.dispose(); }); (H.cols || (H.col ? [H.col] : [])).forEach(function (c) { var k = self2.dyn.indexOf(c); if (k >= 0) self2.dyn.splice(k, 1); }); this.haz.splice(i, 1); continue; }
      self.locals().forEach(function (car) {
        if (!car || car.air || car.fly > 0 || (H.hit[car.id] || 0) > self.t) return;
        var d = hyp(car.x - H.x, car.z - H.z);
        if (H.k === 'oil' && car.role === 'guard' && d < 2.8) { H.hit[car.id] = self.t + 2; car.spin = 1.4; car.spinDir = Math.random() < 0.5 ? -1 : 1; Snd.whoosh(); self.hazHit(car, 'oil', H.o); }
        if (H.k === 'spikes' && car.role === 'gegich' && d < 2.4 && racePerk(car).spikes) { H.hit[car.id] = self.t + 3; if (car.local && !(self.cd.spkMsg > 0)) { self.cd.spkMsg = 4; self.toast('УАЗУ ШИПЫ НЕ СТРАШНЫ', '#9be564'); } return; } // этап 5.3
        if ((H.k === 'spikes' && car.role === 'gegich' && d < 2.4) || (H.k === 'nails' && car.role === 'guard' && d < 3.2)) { H.hit[car.id] = self.t + 3; car.flat = 3.5; RA.pop(); self.damage(car, 8, 'spikes'); self.fx.emit('smoke', car.x, 0.5, car.z, '#888', 14, 3, 1, 1); self.hazHit(car, H.k, H.o); H.life = Math.min(H.life, 1.5); }
        if (H.k === 'smoke' && car.role === 'guard' && d < 6.5) { car.smoke = 0.4; if (car.local && !(self.cd.smokeMsg > 0)) { self.cd.smokeMsg = 3; $('rSmoke').classList.add('on'); setTimeout(function () { $('rSmoke').classList.remove('on'); }, 2400); self.toast('НИЧЕГО НЕ ВИДНО!', '#aab0bc'); } if (car.bot) car.blind = 2; }
      });
    }
  },
  hazHit: function (car, what, owner) {
    var txt = { oil: car.local ? 'ЗАНЕСЛО НА МАСЛЕ!' : 'ПОЛИЦИЮ ЗАНЕСЛО НА МАСЛЕ!', spikes: car.local ? 'ПРОБИЛ КОЛЁСА! ЕДЕШЬ МЕДЛЕННО' : 'ЖИГА ПРОБИЛА КОЛЁСА!', nails: car.local ? 'ГВОЗДИ! КОЛЁСА В РЕШЕТО' : 'ПОЛИЦИЯ СЛОВИЛА ГВОЗДИ!' }[what];
    this.toast(txt, car.local ? '#ff5a5f' : '#9be564');
    if (!car.local && what === 'spikes' && owner === this.me.id) this.stat('spike', 1);
    if (car.local && !this.solo) netSend({ t: 'rhit', w: what, o: owner, n: car.nick });
  }
};

/* исполняемый код (по порядку исходного game.js; зовёт точка сборки) */
export function init() {
RACE_PREP = [{ k: 'world', f: RACE.prepWorld }, { k: 'cars', f: RACE.prepCars }, { k: 'people', f: RACE.prepPeople }, { k: 'gpu', f: RACE.prepGpu }];
}
