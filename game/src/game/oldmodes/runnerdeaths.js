// старый раннер: надписи, смерти
// Этап 13: перенесено из game.js без изменений логики (tools/modules/split.mjs). Описание системы - docs/modules/.
import * as THREE from 'three';
import { CAR, GEG, GUARD } from '../../legacy/game.js';
import { Snd } from '../audio/snd.js';
import { $, RBox, SphG, TorG, cam, canvasTex, clamp, emis, mesh, rbox, rnd, scene, textTex } from '../state.js';
import { emit } from './runnercity.js';
import { addOutline, litMat, toon } from '../render/toon.js';

/* ================= СМЕРТИ: у каждого препятствия своя анимация ================= */
export var PROPS = {};
function textSprite(text, color, w) {
  var m = new THREE.SpriteMaterial({ map: canvasTex(512, 160, function (c, W, H) {
    c.font = '800 92px Unbounded, Inter, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.lineWidth = 18; c.strokeStyle = '#17131f'; c.lineJoin = 'round'; c.strokeText(text, W / 2, H / 2); c.fillStyle = color; c.fillText(text, W / 2, H / 2);
  }), transparent: true, depthTest: false });
  var s = new THREE.Sprite(m); s.scale.set(w || 3.2, (w || 3.2) * 160 / 512, 1); s.renderOrder = 20; s.visible = false; scene.add(s); return s;
}
export function buildProps() {
  // гигантский пакет кассирши
  var bag = new THREE.Group();
  var bm = litMat({ color: '#f3f6fa', transparent: true, opacity: 0.6, roughness: 0.4, side: THREE.DoubleSide, depthWrite: false });
  mesh(RBox(2.0, 2.9, 1.5, 0.6), bm, 0, 1.45, 0, bag).castShadow = false;
  for (var s = -1; s <= 1; s += 2) { var h = mesh(TorG(0.32, 0.07, Math.PI), toon('#f3f6fa'), s * 0.45, 2.85, 0, bag); }
  PROPS.knot = mesh(SphG(0.22), toon('#f3f6fa'), 0, 2.95, 0, bag);
  var lbl = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.38), new THREE.MeshBasicMaterial({ map: textTex(['ПАКЕТ'], null, '#ffb000', 256, 72, 52), transparent: true, depthWrite: false }));
  lbl.position.set(0, 1.7, 0.77); bag.add(lbl);
  bag.visible = false; scene.add(bag); PROPS.bag = bag;
  // ледяная глыба
  var ice = new THREE.Group();
  var im = litMat({ color: '#bfe9ff', transparent: true, opacity: 0.55, roughness: 0.1, emissive: '#5fb8ff', emissiveIntensity: 0.25, depthWrite: false });
  mesh(RBox(1.7, 2.9, 1.4, 0.22), im, 0, 1.45, 0, ice).castShadow = false;
  for (var k = 0; k < 3; k++) { var sh = rbox(0.06, 1.2 - k * 0.3, 0.02, 0.02, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.6 }), -0.5 + k * 0.18, 1.8, 0.72, ice); sh.rotation.z = 0.3; sh.castShadow = false; }
  ice.visible = false; scene.add(ice); PROPS.ice = ice;
  // звёздочки над головой
  function stars() { var g = new THREE.Group(); for (var i = 0; i < 5; i++) { var st = mesh(new THREE.OctahedronGeometry(0.11, 0), emis('#ffd23f', 1.6), 0, 0, 0, g); st.castShadow = false; } g.visible = false; scene.add(g); return g; }
  PROPS.stars = stars(); PROPS.stars2 = stars();
  // коробка курьера
  var box = new THREE.Group(); rbox(0.66, 0.6, 0.5, 0.1, toon('#2a9d8f'), 0, 0, 0, box); rbox(0.68, 0.08, 0.52, 0.03, toon('#ffd23f'), 0, 0, 0, box);
  addOutline(box, 0.02); box.visible = false; scene.add(box); PROPS.box = box;
  PROPS.txt = {
    belaz: textSprite('ХРЯСЬ!', '#ffd23f', 4), babka: textSprite('ХРУСЬ!', '#ff5a5f'), samokat: textSprite('БДЫЩ!', '#7CFF4F'),
    courier: textSprite('ДЗЫНЬ!', '#7bdff2'), kassa: textSprite('ШУРШ!', '#ffffff'), icicle: textSprite('ДЗЗЗ!', '#bfe9ff'),
    barrier: textSprite('БАМС!', '#ff8c42'), arch: textSprite('БУМ!', '#ffd23f'), guard: textSprite('ПОПАЛСЯ!', '#ff5a5f', 4)
  };
}
export var DEATH_TITLE = {
  belaz: 'В ЛЕПЁШКУ ОБ БЕЛАЗ', babka: 'БАБУШКА В ГИПСЕ, ГЕГИЧ НА АСФАЛЬТЕ', samokat: 'ДТП НА ТРОТУАРЕ', courier: 'ЗАКАЗ ДОСТАВЛЕН. НА ГОЛОВУ',
  kassa: 'ГЕГИЧ УПАКОВАН', icicle: 'ЗАМОРОЖЕН', barrier: 'ЛИЦОМ В АСФАЛЬТ', arch: 'ГОЛОВОЙ ОБ РЕМОНТ', guard: 'ПОЙМАН ОХРАНОЙ'
};
function easeOut(x) { x = clamp(x, 0, 1); return 1 - (1 - x) * (1 - x); }
function easeIO(x) { x = clamp(x, 0, 1); return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; }

export var DeathFX = {
  resetGegich: function () {
    var R = GEG;
    R.root.scale.set(1, 1, 1); R.root.rotation.set(0, 0, 0); R.flip.rotation.set(0, 0, 0); R.flip.position.set(0, 1.0, 0);
    R.model.rotation.set(0, 0, 0); R.upper.rotation.set(0, 0, 0); R.head.rotation.set(0, 0, 0);
    for (var i = 0; i < 2; i++) { R.legs[i].hip.rotation.set(0, 0, 0); R.legs[i].knee.rotation.set(0, 0, 0); R.legs[i].foot.rotation.set(0, 0, 0); R.arms[i].sh.rotation.set(0, 0, 0); R.arms[i].el.rotation.set(0, 0, 0); }
    R.lids.forEach(function (l) { l.rotation.x = -0.35; });
    R.mouth.scale.y = 1;
    for (var k in PROPS.txt) PROPS.txt[k].visible = false;
    PROPS.bag.visible = PROPS.ice.visible = PROPS.stars.visible = PROPS.stars2.visible = PROPS.box.visible = false;
  },
  pose: function (p, L) {
    var R = GEG;
    function lp(o, prop, v) { if (v !== undefined) o[prop] += (v - o[prop]) * L; }
    lp(R.pelvis.position, 'y', p.pel); lp(R.upper.rotation, 'x', p.up); lp(R.head.rotation, 'x', p.head);
    for (var i = 0; i < 2; i++) {
      if (p.legs) { lp(R.legs[i].hip.rotation, 'x', p.legs[i][0]); lp(R.legs[i].knee.rotation, 'x', p.legs[i][1]); lp(R.legs[i].hip.rotation, 'z', p.legs[i][2] || 0); }
      if (p.arms) { lp(R.arms[i].sh.rotation, 'x', p.arms[i][0]); lp(R.arms[i].sh.rotation, 'z', p.arms[i][1]); lp(R.arms[i].el.rotation, 'x', p.arms[i][2]); }
    }
  },
  starsAt: function (S, x, y, z, t) {
    S.visible = true; S.position.set(x, y, z);
    for (var i = 0; i < S.children.length; i++) { var a = t * 4 + i / S.children.length * Math.PI * 2; S.children[i].position.set(Math.cos(a) * 0.5, Math.sin(a * 2) * 0.06, Math.sin(a) * 0.5); S.children[i].rotation.y = t * 6; }
  },
  showText: function (kind, x, y, z, T) {
    var s = PROPS.txt[kind]; if (!s) return;
    s.visible = T < 1.6; s.position.set(x, y + T * 0.6, z);
    var k = T < 0.15 ? T / 0.15 * 1.3 : (T < 0.3 ? 1.3 - (T - 0.15) * 2 : 1);
    var base = kind === 'belaz' || kind === 'guard' ? 4 : 3.2; s.scale.set(base * k, base * k * 160 / 512, 1);
    s.material.opacity = clamp((1.6 - T) * 2, 0, 1);
  },
  start: function (g, kind, it) {
    this.resetGegich();
    g.deathKind = kind; g.deathIt = it; g.deathT = 0;
    g.d0 = { x: g.px, y: g.py, z: 0 };
    if (it) { it.deathAnim = true; g.di0 = { x: it.x, z: it.z, y: it.y }; }
    var t = $('deathTitle'); t.textContent = DEATH_TITLE[kind] || 'ГЕГИЧ ВСЁ'; t.classList.remove('show'); void t.offsetWidth; t.classList.add('show');
    cam.shake = kind === 'belaz' ? 1.2 : 0.7;
    if (kind === 'belaz') { Snd.crash(); Snd.honk(); } else if (kind === 'kassa') Snd.rustle(); else if (kind === 'icicle') Snd.freeze(); else Snd.crash();
    emit('spark', g.px, g.py + 1.2, 0, '#ffffff', 30, 6, 0.6, 2);
  },
  tick: function (g, dt) {
    var R = GEG, T = g.deathT, k = g.deathKind, it = g.deathIt, m = it && it.mesh, L = Math.min(1, dt * 10), t = T;
    R.root.visible = true; CAR.visible = false;
    var x0 = g.d0.x, y0 = g.d0.y;
    var head = new THREE.Vector3();
    if (k === 'belaz') {
      var fz = -it.z + 0.16;
      var sq = easeOut(T / 0.12);
      R.root.position.set(x0, Math.max(0, y0 - Math.max(0, T - 0.2) * 0.35), fz);
      if (T < 1.5) {
        R.root.scale.set(1 + 0.5 * sq, 1 + 0.15 * sq, 1 - 0.85 * sq);
        this.pose({ pel: 1.0, up: 0, head: 0, legs: [[0, 0, 0.45], [0, 0, -0.45]], arms: [[-0.2, 1.5, 0], [-0.2, -1.5, 0]] }, 1);
        R.flip.rotation.x = 0;
      } else {
        var p = easeIO((T - 1.5) / 0.5);
        R.flip.rotation.x = 1.5 * p; R.flip.position.y = 1.0 - 0.9 * p;
        R.root.position.z = fz + p * 0.4;
        R.root.scale.set(1.5, 1.15, 0.15 + 0.1 * p);
      }
      R.mouth.scale.y = 4; R.lids.forEach(function (l) { l.rotation.x = 0.4; });
      if (m) m.position.set(it.x, Math.sin(T * 60) * 0.03 * Math.max(0, 1 - T * 2), -it.z);
      this.showText('belaz', x0, y0 + 3.6, fz + 0.5, T);
    } else if (k === 'babka' || k === 'barrier' || k === 'guard') {
      var tp = clamp(T / 0.9, 0, 1), arc = Math.sin(Math.PI * tp) * (k === 'guard' ? 0.4 : 1.3);
      var dz = -easeOut(tp) * 3.2 - (T > 0.9 ? (T - 0.9) * 0.6 * Math.max(0, 1.6 - T) : 0);
      R.root.position.set(x0, y0 + arc, dz);
      var ang = k === 'guard' ? -1.45 * easeIO(tp) : -(Math.PI * 2 + 1.45) * easeIO(tp);
      R.flip.rotation.x = ang; R.flip.position.y = 1.0 - 0.72 * easeIO(clamp((T - 0.55) / 0.4, 0, 1));
      this.pose(T < 0.9 ? { pel: 1, up: 0.5, legs: [[1.2, -1.8], [1.0, -1.8]], arms: [[-2.6, 0.6, 0.6], [-2.6, -0.6, 0.6]], head: 0.3 } : { pel: 1, up: 0, legs: [[0.1, -0.2], [-0.1, -0.6]], arms: [[-2.9, 0.7, 0.1], [-2.9, -0.7, 0.1]], head: -0.3 }, L);
      if (T > 0.9 && T < 1.4 && Math.random() < 0.4) emit('dust', x0, 0.1, dz, '#c8d4e6', 3, 2, 0.5, 1);
      if (k === 'babka' && m) {
        var Rb = m.refs, f = easeOut(T / 0.6);
        m.position.set(it.x, 0, -it.z);
        Rb.bob[0].rotation.x = -1.4 * f; Rb.bob[0].position.y = 0.22 * f; Rb.bob[0].position.z = -0.1 * f;
        if (Rb.legL) { Rb.legL[0].rotation.x = 1.6 * f; Rb.legL[0].rotation.z = 0.9 * f; Rb.legR[0].rotation.x = 0.4 * f; }
        if (Rb.armL) { Rb.armL[0].rotation.x = -2.6 * f; Rb.armR[0].rotation.x = -2.2 * f; }
        Rb.cart[0].position.set(0.4 + T * 0.6, Math.max(0, Math.sin(Math.min(T, 1) * Math.PI) * 0.8), 0.3 + T * 1.6); Rb.cart[0].rotation.x = T * 5;
        if (T > 0.5) { Rb.bob[0].getWorldPosition(head); this.starsAt(PROPS.stars2, head.x - 0.2, 0.75, head.z - 0.9, T); }
        this.showText('babka', it.x, 2.6, -it.z, T);
        if (T > 0.35 && T < 2.2) { g.bubble = { text: 'Ой, нога-а-а!', t: 1 }; g.bubbleAnchor = [it.x - 0.3, 1.4, -it.z - 0.8]; }
      }
      if (k === 'barrier' && m) { m.position.set(it.x + T * 0.5, Math.max(0, Math.sin(Math.min(T * 1.5, 1) * Math.PI) * 1.2), -it.z - T * 2.5); m.rotation.x = -T * 6 * Math.max(0, 1 - T * 0.5); m.rotation.z = T * 1.5; this.showText('barrier', x0, 2.4, dz + 1, T); }
      if (k === 'guard') {
        var gp = clamp(T / 0.7, 0, 1);
        GUARD.visible = true; GUARD.position.set(x0 + 0.15, Math.sin(Math.PI * gp) * 1.4 + 0.5 * easeIO(gp), 2.4 - gp * 2.6 + dz * 0.95);
        GUARD.rotation.x = -1.3 * easeIO(gp); GUARD.children[0].position.y = 0;
        var Rg = GUARD.refs; Rg.armL[0].rotation.x = -2.8; Rg.armR[0].rotation.x = -2.8; Rg.legL[0].rotation.x = 0.4; Rg.legR[0].rotation.x = -0.3;
        this.showText('guard', x0, 2.8, dz, T);
      }
      if (T > 1.0) { R.head.getWorldPosition(head); this.starsAt(PROPS.stars, head.x, head.y + 0.35, head.z, T); }
    } else if (k === 'samokat') {
      var sp2 = clamp(T / 1.15, 0, 1);
      R.root.position.set(x0 + sp2 * 0.8, y0 + Math.sin(Math.PI * sp2) * 3.2, easeOut(sp2) * 4.5);
      R.flip.rotation.y = sp2 * Math.PI * 4; R.flip.rotation.x = sp2 * (Math.PI * 2 + 1.45); R.flip.position.y = 1.0 - 0.72 * easeIO(clamp((T - 0.9) / 0.3, 0, 1));
      this.pose(T < 1.15 ? { pel: 1, up: 0, legs: [[0.6, -0.4, 0.4], [-0.3, -0.2, -0.4]], arms: [[-2.8, 1.2, 0.2], [-2.8, -1.2, 0.2]], head: -0.4 } : { pel: 1, up: 0, legs: [[0.2, 0], [0.4, -0.3]], arms: [[-0.4, 1.3, 0.3], [-0.3, -1.3, 0.3]], head: 0.2 }, L);
      if (m) { var mf2 = easeOut(T / 0.9); m.position.set(it.x - mf2 * 1.8, Math.sin(Math.min(T, 0.9) / 0.9 * Math.PI) * 1.5, -it.z + mf2 * 1.5); m.rotation.z = mf2 * 1.6; m.rotation.y = mf2 * 2.5; if (m.refs.rider) m.refs.rider[0].rotation.z = mf2 * 1.3; }
      this.showText('samokat', x0, 3.4, 1.5, T);
      if (T > 1.2) { R.head.getWorldPosition(head); this.starsAt(PROPS.stars, head.x, head.y + 0.4, head.z, T); }
    } else if (k === 'courier') {
      R.root.position.set(x0, Math.max(0, y0 - T * 4), 0.4 * easeOut(T / 0.4));
      R.flip.rotation.x = 0.25 * easeOut(T / 0.3); R.flip.position.y = 1.0 - 0.42 * easeOut(T / 0.3);
      this.pose({ pel: 0.55, up: 0.2, legs: [[1.45, -0.2], [1.35, -0.4]], arms: [[0.6, 1.0, 0.4], [0.6, -1.0, 0.4]], head: 0.15 }, L);
      if (m) { var cf = easeOut(T / 0.7); m.position.set(it.x + cf * 1.2, Math.sin(Math.min(T, 0.7) / 0.7 * Math.PI) * 1.0, -it.z - cf * 1.5); m.rotation.z = -cf * 1.55; if (m.refs.rider) m.refs.rider[0].rotation.x = -cf * 0.6; }
      var bp = clamp((T - 0.05) / 0.6, 0, 1);
      R.head.getWorldPosition(head);
      PROPS.box.visible = true;
      var sx = it.x, sz = -it.z;
      PROPS.box.position.set(sx + (head.x - sx) * bp, 1.5 + Math.sin(Math.PI * bp) * 2.5 + (head.y + 0.72 - 1.5) * bp, sz + (head.z - sz) * bp); PROPS.box.scale.setScalar(1.15);
      PROPS.box.rotation.set(bp * 6, bp * 3, 0);
      if (bp >= 1) { PROPS.box.rotation.set(0.08 * Math.sin(T * 5), 0.2, 0.05); }
      if (T < 0.1) emit('spark', sx, 1.4, sz, '#ffd23f', 20, 5, 0.9, 3);
      this.showText('courier', x0, 3.2, 0, T);
    } else if (k === 'kassa') {
      R.root.position.set(x0, y0, 0);
      this.pose({ pel: 1, up: -0.1, legs: [[0, 0], [0, 0]], arms: T < 0.6 ? [[-2.8, 0.5, 0.4], [-2.8, -0.5, 0.4]] : [[-2.4 + Math.sin(T * 18) * 0.5, 0.6, 0.6], [-2.4 - Math.sin(T * 18) * 0.5, -0.6, 0.6]], head: -0.5 }, L);
      var fp = clamp((T - 0.15) / 0.45, 0, 1), bounce = fp >= 1 ? Math.sin((T - 0.6) * 14) * Math.exp(-(T - 0.6) * 4) * 0.12 : 0;
      PROPS.bag.visible = true; PROPS.bag.position.set(x0, y0 + (1 - easeIO(fp)) * 6, 0);
      PROPS.bag.scale.set(1 + bounce, 1 - bounce, 1 + bounce);
      PROPS.bag.rotation.z = fp >= 1 ? Math.sin(T * 9) * 0.06 : 0;
      PROPS.knot.scale.setScalar(T > 1.0 ? easeOut((T - 1.0) / 0.3) * 1.2 : 0.01);
      if (m && m.refs.armR) { m.refs.armR[0].rotation.x = -2.9; m.refs.armR[0].rotation.z = 0.2 + Math.sin(T * 6) * 0.2; }
      this.showText('kassa', x0, 3.8, 0, T);
      if (T > 0.1 && T < 2.4) { g.bubble = { text: 'Пакет нужен? Пакет нужен!', t: 1 }; g.bubbleAnchor = [it.x, 2.0, -it.z]; }
    } else if (k === 'icicle') {
      var ip = clamp(T / 0.25, 0, 1), slide = Math.max(0, T - 0.4);
      R.root.position.set(x0, y0, -easeOut(slide / 1.2) * 1.6);
      PROPS.ice.visible = true; PROPS.ice.position.copy(R.root.position); PROPS.ice.scale.setScalar(easeOut(ip) * 1.0 + 0.0001);
      var tip = clamp((T - 1.3) / 0.4, 0, 1);
      R.root.rotation.x = -1.45 * easeIO(tip) * 0; PROPS.ice.rotation.x = 0;
      R.flip.rotation.x = -1.5 * easeIO(tip); R.flip.position.y = 1.0 - 0.3 * easeIO(tip);
      PROPS.ice.rotation.x = -1.5 * easeIO(tip); PROPS.ice.position.y = y0 + 0.4 * easeIO(tip); PROPS.ice.position.z = R.root.position.z - 0.5 * easeIO(tip);
      if (m) m.visible = T < 0.08;
      if (T < 0.25 && Math.random() < 0.7) emit('spark', x0 + rnd(-0.6, 0.6), rnd(0.2, 2.6), 0, '#bfe9ff', 2, 2, 0.6, 0.5);
      R.lids.forEach(function (l) { l.rotation.x = 0.1; }); R.mouth.scale.y = 3;
      this.showText('icicle', x0, 3.6, 0, T);
    } else if (k === 'arch') {
      R.root.position.set(x0, y0, 0.4 * easeOut(T / 0.5));
      var ap = clamp((T - 0.15) / 0.5, 0, 1);
      R.flip.rotation.x = 1.45 * easeIO(ap); R.flip.position.y = 1.0 - 0.72 * easeIO(ap);
      this.pose({ pel: 1, up: T < 0.2 ? 0.9 : 0.1, legs: [[-0.4, -0.2], [0.5, -0.6]], arms: [[-0.6, 1.3, 0.3], [-0.4, -1.3, 0.3]], head: T < 0.3 ? -0.6 : 0.2 }, L);
      if (m) { m.position.set(it.x, 0, -it.z); m.rotation.x = Math.sin(T * 12) * 0.35 * Math.exp(-T * 1.5); }
      if (T > 0.6) { R.head.getWorldPosition(head); this.starsAt(PROPS.stars, head.x, head.y + 0.35, head.z, T); }
      R.lids.forEach(function (l) { l.rotation.x = 0.3; });
      this.showText('arch', x0, 3.6, -it.z, T);
    } else {
      R.root.position.set(x0, y0, 0);
      R.flip.rotation.x = 1.45 * easeIO(T / 0.6); R.flip.position.y = 1.0 - 0.72 * easeIO(T / 0.6);
    }
  },
  cam: function (g) {
    var k = g.deathKind, r = GEG.root.position, a = Math.min(1, g.deathT / 1.4);
    var sd = r.x > 0.5 ? -1 : 1;
    if (k === 'belaz') return [new THREE.Vector3(r.x + sd * 4.4, 1.8 + g.d0.y, r.z + 1.0), new THREE.Vector3(r.x, 1.2 + g.d0.y, r.z - 0.3)];
    if (k === 'kassa') return [new THREE.Vector3(r.x + sd * 4.2, 2.6 + g.d0.y, r.z + 1.2 - a), new THREE.Vector3(r.x, 1.5 + g.d0.y, r.z - 0.3)];
    if (k === 'icicle') return [new THREE.Vector3(r.x + sd * (3.0 - a), 2.4 + g.d0.y, r.z - 4.2), new THREE.Vector3(r.x, 1.3 + g.d0.y, r.z)];
    var ang = 0.5 + a * 1.0, rad = 6.5 - a * 2.0;
    return [new THREE.Vector3(r.x + sd * Math.sin(ang) * rad, 1.4 + r.y + (1 - a) * 2.2, r.z + Math.cos(ang) * rad), new THREE.Vector3(r.x, r.y + 0.6, r.z)];
  }
};
