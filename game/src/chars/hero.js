// Герои (этап 4): Гегич, ДПС, Вася - SkinnedMesh на скелете Quaternius + AnimationMixer.
// Слои: ходьба/бег (низ и верх тела - отдельные клипы, чтобы руки могли целиться при беге), прицел (позы вверх/прямо/вниз),
// разовые клипы на всё тело (посадка в машину, падение, вставание, танец...). Отдача при стрельбе - процедурно.
// Модель смотрит в +z, а в игре «вперёд» - это -z: внутренний узел повёрнут на 180°.
import * as THREE from 'three';
import { makeRifle } from './rifle.js';
import { makeHandWeapon } from './weapons.js';
import { makeBones, makeSkeleton } from './kit.js';
import { cloneHeroMat } from './mats.js';
import { GunPose } from './gunpose.js';
import { Twist } from './twist16.js';
import { dqPatch, dqWeights } from './dqskin.js';

const LOWER = new Set(['root', 'pelvis', 'thigh_l', 'calf_l', 'foot_l', 'ball_l', 'ball_leaf_l', 'thigh_r', 'calf_r', 'foot_r', 'ball_r', 'ball_leaf_r']);
// скорость (м/с), при которой клип идёт с обычной скоростью; ходьба переходит в бег и рывок
export const LOCO = { idle: 0, walk: 1.45, jog: 3.7, sprint: 6.2 };
const SPLIT = ['idle', 'walk', 'jog', 'sprint', 'jogb', 'jogl', 'jogr'];
const AIM = ['aimn', 'aimu', 'aimd'];
const UPPER1 = ['jab', 'cross', 'hook', 'upper', 'slashA', 'slashB', 'reload', 'throw', 'shoot'];
// дуло оружия в кисти hand_r (точка ствола через GUN_LOCAL build.py: (x, y, z) -> (-x - 0.02, z + 0.02, y + 0.042))
const MUZ = { deagle: [-0.02, 0.2, 0.09], shotgun: [-0.02, 0.61, 0.068], rpg: [-0.02, 0.97, 0.072] };
const RELAX = [0.3, 0.38, 0.45, 0.5]; // 15.9
const _fw = new THREE.Vector3(), _rt = new THREE.Vector3(), _va = new THREE.Vector3(), _vb = new THREE.Vector3(), _vc = new THREE.Vector3(), _vd = new THREE.Vector3(), _ve = new THREE.Vector3(), _pq = new THREE.Quaternion(), _q = new THREE.Quaternion(), _t = new THREE.Quaternion(), _ax = new THREE.Vector3(), UPY = new THREE.Vector3(0, 1, 0);
/** повернуть кость вокруг оси в мире (ось и угол - в мировых координатах) */
function rotWorld(b, ax, ang) { if (!b || !ang) return; b.parent.getWorldQuaternion(_pq); _q.setFromAxisAngle(ax, ang); _t.copy(_pq).invert().multiply(_q).multiply(_pq); b.quaternion.premultiply(_t); b.updateMatrixWorld(true); }

const splitCache = new WeakMap();
function splitClips(clips) {
  let c = splitCache.get(clips);
  if (c) return c;
  c = {};
  for (const k of SPLIT) {
    const cl = clips[k]; if (!cl) continue;
    const lo = [], up = [];
    cl.tracks.forEach((t) => (LOWER.has(t.name.split('.')[0]) ? lo : up).push(t));
    c[k + '_lo'] = new THREE.AnimationClip(k + '_lo', cl.duration, lo);
    c[k + '_up'] = new THREE.AnimationClip(k + '_up', cl.duration, up);
  }
  for (const k of AIM) {
    const cl = clips[k]; if (!cl) continue;
    c[k] = new THREE.AnimationClip(k, cl.duration, cl.tracks.filter((t) => !LOWER.has(t.name.split('.')[0])));
  }
  // этап 8: разовые клипы только на верх тела (удары и перезарядка на бегу)
  for (const k of UPPER1) {
    const cl = clips[k]; if (!cl) continue;
    c[k + '_u1'] = new THREE.AnimationClip(k + '_u1', cl.duration, cl.tracks.filter((t) => !LOWER.has(t.name.split('.')[0]) && t.name.split('.')[0] !== 'pelvis'));
  }
  splitCache.set(clips, c);
  return c;
}

// 15.12: кости-скрутки предплечья. У скелета UAL их нет, и поворот кисти вокруг предплечья (держать цевьё снизу, обхватить пистолет)
// ложился на одну кость - кожа у запястья или локтя сминалась «фантиком», рука становилась тонкой. Своя копия геометрии героя (атрибуты
// положения, нормалей и т.д. общие с набором, свои только веса): вес предплечья делится между самим предплечьем и тремя скрутками по длине
// (1/3, 2/3, 1), каждая поворачивается на свою долю скрутки вокруг оси предплечья - кожа закручивается плавно, как у человека.
export const TWN = 3;
const TW_CACHE = new WeakMap();
function twistGeo(geo, S) {
  const c = TW_CACHE.get(geo); if (c) return c;
  const N = S.names.length, idx = (n) => S.names.indexOf(n), bindPos = (i) => new THREE.Vector3().setFromMatrixPosition(new THREE.Matrix4().fromArray(S.ibm, i * 16).invert());
  const g = new THREE.BufferGeometry();
  for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]);
  g.setIndex(geo.index); for (const gr of geo.groups) g.addGroup(gr.start, gr.count, gr.materialIndex);
  g.morphAttributes = geo.morphAttributes; g.userData = geo.userData; g.boundingSphere = geo.boundingSphere; g.boundingBox = geo.boundingBox; g.name = geo.name;
  const si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight, pa = geo.attributes.position, nv = si.count;
  const J = new Uint16Array(nv * 4), Wt = new Float32Array(nv * 4), v = new THREE.Vector3();
  const arms = ['l', 'r'].map((sd, s) => { const lo = idx('lowerarm_' + sd), hd = idx('hand_' + sd); if (lo < 0 || hd < 0) return null;
    const a = bindPos(lo), b = bindPos(hd), ax = b.clone().sub(a), L = ax.length(); return { lo, a, ax: ax.divideScalar(L), L, tw: [lo, ...Array.from({ length: TWN }, (_, k) => N + s * TWN + k)] }; });
  const inf = [];
  for (let i = 0; i < nv; i++) {
    inf.length = 0;
    for (let k = 0; k < 4; k++) { const w = sw.getComponent(i, k); if (w > 0) inf.push([si.getComponent(i, k), w]); }
    for (const A of arms) {
      if (!A) continue; const j = inf.findIndex((e) => e[0] === A.lo); if (j < 0) continue;
      const w = inf[j][1]; v.fromBufferAttribute(pa, i); const tt = Math.max(0, Math.min(1, v.sub(A.a).dot(A.ax) / A.L)) * TWN, k0 = Math.min(TWN - 1, Math.floor(tt)), f = tt - k0;
      inf.splice(j, 1, [A.tw[k0], w * (1 - f)], [A.tw[k0 + 1], w * f]);
    }
    inf.sort((x, y) => y[1] - x[1]); let s = 0; for (let k = 0; k < 4 && k < inf.length; k++) s += inf[k][1];
    for (let k = 0; k < 4; k++) { const e = inf[k]; J[i * 4 + k] = e ? e[0] : 0; Wt[i * 4 + k] = e ? e[1] / s : 0; }
  }
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(J, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(Wt, 4));
  TW_CACHE.set(geo, g); return g;
}

export class Hero {
  /** kit - loadKit(), id - наряд (gegich|cop|vasya), mat - материал наряда (у героя будет своя копия) */
  constructor(kit, id, mat) {
    // 16.9: модель этапа 16 (новый Гегич) - свои кости-скрутки плеча и предплечья и помощник плеча (Twist), скиннинг двойными
    // кватернионами; у остальных - прежние скрутки предплечья копией геометрии (15.12)
    const geo0 = kit.geo[id], sx = geo0.userData.sex, S = kit.skel[sx], own = this.own16 = S.names.indexOf('upperarm_twist_01_l') >= 0, geo = own ? geo0 : twistGeo(geo0, S);
    this.id = id; this.clips = kit.clips[sx]; this.sub = splitClips(this.clips);
    this.root = new THREE.Group(); this.root.name = 'hero:' + id;
    this.inner = new THREE.Group(); this.inner.rotation.y = Math.PI; this.root.add(this.inner);
    const bones = makeBones(S); this.bones = Object.fromEntries(bones.map((b) => [b.name, b]));
    // 15.12: скрутки предплечий - дети предплечья в той же точке (поворот - только вокруг оси предплечья), обратная матрица - как у предплечья
    const skel = makeSkeleton(S, bones), tw = this.tw = own ? null : {};
    if (!own) for (const sd of ['l', 'r']) {
      const lo = this.bones['lowerarm_' + sd], li = S.names.indexOf('lowerarm_' + sd); tw[sd] = [];
      for (let k = 0; k < TWN; k++) { const b = new THREE.Bone(); b.name = 'lowerarm_tw' + (k + 1) + '_' + sd; if (lo) lo.add(b); tw[sd].push(b); skel.bones.push(b); skel.boneInverses.push(skel.boneInverses[li].clone()); }
      tw[sd].axis = this.bones['hand_' + sd] ? this.bones['hand_' + sd].position.clone().normalize() : new THREE.Vector3(1, 0, 0);
    }
    skel.boneMatrices = null; skel.init();
    this.inner.add(bones[0]);
    this.mat = cloneHeroMat(mat);
    if (own) { dqWeights(geo, bones); dqPatch(this.mat); }
    const mesh = this.mesh = new THREE.SkinnedMesh(geo, this.mat);
    mesh.bind(skel, new THREE.Matrix4());
    if (own) this.twist = new Twist(mesh); // кости в позе покоя - отсюда отсчёт скруток
    mesh.castShadow = true; mesh.receiveShadow = true;
    mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 1.6);
    this.inner.add(mesh);
    this.mixer = new THREE.AnimationMixer(this.inner);
    this.act = {};
    const A = (name, clip) => { const a = this.mixer.clipAction(clip); a.enabled = true; a.setEffectiveWeight(0); a.play(); this.act[name] = a; return a; };
    for (const k in this.sub) { const a = A(k, this.sub[k]); a.timeScale = 0; }
    this.shDrop = 0.22; /* 15.8: плечи ниже (рад) */ this.phase = 0; this.locoW = { idle: 1 }; this.aimW = 0; this.aimP = 0; this.speed = 0; this.dir = 0;
    this.full = null; this.fullW = 0; this.fullFade = 0.2; this.fullOut = false; this.fullHold = false; this.fullThen = null; this.fullT = 0;
    this.recoil = 0; this.hitK = 0; this.lean = 0;
    this.muzzle = new THREE.Object3D(); this.bones.hand_r.add(this.muzzle);
    const mz = kit.muzzle || [0, 0.1, 0.25]; this.muzzle.position.fromArray(mz);
    if (Hero.rifleMat) { this.rifle = makeRifle(Hero.rifleMat); this.rifle.visible = false; this._gun = false; this.bones.hand_r.add(this.rifle); }
    this.muz0 = this.muzzle.position.clone(); this.hw = {}; this.wid = 'ak'; this.twY = 0; this.twP = 0; this.twW = 0; this.up1 = null; this.up1W = 0;
    this.idleKind = 'idle';
    // этап 5.3: высоты колен, шеи и голени в позе покоя - границы перекраски образа (см. mats.js)
    this.root.updateMatrixWorld(true);
    const by = (n, d) => { const b = this.bones[n]; return b ? b.getWorldPosition(new THREE.Vector3()).y : d; };
    const knee = by('calf_l', 0.5), foot = by('foot_l', 0.09);
    this.mat.userData.uReg.value.set(knee + 0.04, by('neck_01', 1.5), foot + (knee - foot) * 0.42);
    this.gp = new GunPose(this); // 9.8б: хват оружия двумя руками
  }
  /** образ: цвета верха, низа и обуви (hex или null - как в атласе) */
  setLook(top, bot, shoe) {
    const U = this.mat.userData, set = (u, hex) => { if (hex) { const c = new THREE.Color(hex); u.value.set(c.r, c.g, c.b, 1); } else u.value.w = 0; };
    set(U.uTop, top); set(U.uBot, bot); set(U.uShoe, shoe);
  }
  // 7.17: если задан материал (Hero.rifleMat - кузовной материал машин), в руке настоящий автомат (rifle.js), брусок из атласа скрыт
  set gun(v) { if (this.rifle) { this._gun = !!v; this.rifle.visible = this._gun; } else this.mat.userData.uGun.value = v ? 1 : 0; }
  get gun() { return this.rifle ? !!this._gun : this.mat.userData.uGun.value > 0.5; }
  /** этап 8: оружие в руке - fist|knife|deagle|ak|shotgun|rpg (автомат - rifle.js, остальное - weapons.js) */
  setWeapon(id) {
    if (this.wid === id && this._wset) return; this.wid = id; this._wset = true;
    if (id !== 'ak' && id !== 'fist' && !this.hw[id] && Hero.rifleMat) { this.hw[id] = makeHandWeapon(id, Hero.rifleMat); this.bones.hand_r.add(this.hw[id]); }
    for (const k in this.hw) this.hw[k].visible = k === id;
    this.gun = id === 'ak';
    if (MUZ[id]) this.muzzle.position.fromArray(MUZ[id]); else this.muzzle.position.copy(this.muz0);
    // 15.9: оружие сдвинуто в ладони (рукоять - в кулак, gunpose.holder) - дульный срез вместе с ним
    if (this.gp && this.gp.ok && !this.ikOff) { const d = this.gp.holder(id); if (d) this.muzzle.position.add(d.dl); }
  }
  /** этап 8: разовый клип только на верх тела (ноги продолжают идти). o: {speed, fade} */
  playUpper(name, o) {
    o = o || {}; const clip = this.sub[name + '_u1']; if (!clip) return null;
    const a = this.mixer.clipAction(clip);
    if (this.up1 && this.up1 !== a) { this.up1.setEffectiveWeight(0); this.up1.stop(); }
    a.reset(); a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; a.timeScale = o.speed || 1; a.enabled = true; a.setEffectiveWeight(this.up1W); a.play();
    this.up1 = a; this.up1Fade = o.fade === undefined ? 0.08 : o.fade; this.up1Out = false;
    return a;
  }
  /** этап 8: поворот торса и головы вслед за прицелом. yaw - взгляд минус курс тела (рад, + влево), pitch - вверх, w 0..1 */
  aimTwist(yaw, pitch, w) { this.twY = yaw; this.twP = pitch; this.twT = w; }

  /** Движение: speed - м/с, dir - направление движения относительно взгляда (0 - вперёд, +pi/2 - влево), aim 0..1, pitch -1..1 */
  move(speed, dir, aim, pitch) { this.speed = speed; this.dir = dir || 0; this.aimT = aim || 0; this.aimP = pitch || 0; }

  /** Разовый клип на всё тело. o: {fade, speed, hold (застыть на последнем кадре), then (по окончании), from (с какой секунды)} */
  play(name, o) {
    o = o || {};
    const clip = this.clips[name]; if (!clip) return null;
    const a = this.mixer.clipAction(clip);
    if (this.full && this.full !== a) { this.prevFull = this.full; this.prevW = this.fullW; }
    a.reset(); a.setLoop(clip.userData.loop && !o.once ? THREE.LoopRepeat : THREE.LoopOnce, Infinity); a.clampWhenFinished = true;
    a.timeScale = o.speed || 1; a.time = o.from || 0; a.enabled = true; a.setEffectiveWeight(this.fullW); a.play();
    this.full = a; this.fullName = name; this.fullFade = o.fade === undefined ? 0.2 : o.fade; this.fullOut = false;
    this.fullHold = !!o.hold; this.fullThen = o.then || null; this.fullLoop = clip.userData.loop && !o.once; this.fullT = 0;
    if (this.fullFade <= 0) this.fullW = 1;
    return a;
  }
  /** Вернуться к ходьбе (плавно) */
  release(fade) { if (this.full) { this.fullOut = true; this.fullFade = fade === undefined ? 0.25 : fade; } }
  busy() { return !!this.full && !this.fullOut; }
  shot() { this.recoil = Math.min(1, this.recoil + 0.65); if (this.gp) this.gp.shot(); }
  hit() { this.hitK = 1; }

  update(dt) {
    // ---- разовый клип: вес наплывом, по окончании - удержание или возврат
    if (this.full) {
      const a = this.full, d = a.getClip().duration;
      this.fullT += dt;
      if (!this.fullOut) {
        this.fullW = this.fullFade > 0 ? Math.min(1, this.fullW + dt / this.fullFade) : 1;
        const end = !this.fullLoop && a.time >= d - 1e-3;
        if (end && !this.fullHold) {
          const then = this.fullThen; this.fullThen = null; this.fullOut = true; this.fullFade = 0.25;
          if (then) then(this);
        }
      } else {
        this.fullW = this.fullFade > 0 ? Math.max(0, this.fullW - dt / this.fullFade) : 0;
        if (this.fullW <= 0 && this.fullOut) { a.setEffectiveWeight(0); a.stop(); this.full = null; }
      }
      if (this.full === a) a.setEffectiveWeight(this.fullW);
    }
    if (this.prevFull) { this.prevW = Math.max(0, this.prevW - dt / 0.15); this.prevFull.setEffectiveWeight(this.prevW * (1 - this.fullW)); if (this.prevW <= 0) { this.prevFull.stop(); this.prevFull = null; } }
    const rest = 1 - this.fullW;
    // ---- ходьба/бег: веса по скорости, при прицеливании - боковые клипы по направлению
    const s = this.speed, W = {};
    const strafe = this.aimT > 0.5 && s > 0.6;
    if (s < 0.08) W[this.idleKind === 'idle' ? 'idle' : 'idle'] = 1;
    else if (strafe) {
      // 15.8: как в GTA - ноги бегут вперёд или назад (тело само развёрнуто к ходу на угол до 0,8 рад - raceFootStep, корпус к прицелу -
      // поворот торса aimTwist). Раньше смешивались клипы «вперёд» и «вбок» - ноги заплетались крестом и колени сводились
      const k = Math.min(1, s / 1.2), ad = Math.abs(this.dir); W.idle = 1 - k;
      if (this.sMode !== 'b' && ad > 1.92) this.sMode = 'b'; else if (this.sMode === 'b' && ad < 1.66) this.sMode = 'f';
      if (this.sMode === 'b') W.jogb = k; else W.jog = k;
    } else if (s < LOCO.walk) { const k = s / LOCO.walk; W.idle = 1 - k; W.walk = k; }
    else if (s < LOCO.jog) { const k = (s - LOCO.walk) / (LOCO.jog - LOCO.walk); W.walk = 1 - k; W.jog = k; }
    else { const k = Math.min(1, (s - LOCO.jog) / (LOCO.sprint - LOCO.jog)); W.jog = 1 - k; W.sprint = k; }
    // общая фаза шага: темп - средний по весам (клипы синхронизированы по фазе)
    let rate = 0, tw = 0;
    for (const k in W) {
      if (k === 'idle') continue;
      const d = this.sub[k + '_lo'].duration, nom = k === 'walk' ? LOCO.walk : k === 'sprint' ? LOCO.sprint : LOCO.jog * (k === 'jog' ? 1 : 0.85);
      rate += W[k] * (s / nom) / d; tw += W[k];
    }
    if (tw > 0) this.phase = (this.phase + dt * rate / tw) % 1;
    this.idleT = ((this.idleT || 0) + dt) % this.sub.idle_lo.duration;
    this.aimW += ((this.aimT || 0) - this.aimW) * Math.min(1, dt * 12);
    for (const k of SPLIT) {
      const lo = this.act[k + '_lo'], up = this.act[k + '_up']; if (!lo) continue;
      const w = (W[k] || 0) * rest;
      lo.setEffectiveWeight(w); up.setEffectiveWeight(w * (1 - this.aimW));
      const t = k === 'idle' ? this.idleT : this.phase * lo.getClip().duration; lo.time = t; up.time = t;
    }
    // прицел: позы вверх/прямо/вниз по наклону
    const p = Math.max(-1, Math.min(1, this.aimP)), aw = this.aimW * rest;
    this.act.aimn.setEffectiveWeight(aw * (1 - Math.abs(p)));
    this.act.aimu.setEffectiveWeight(aw * Math.max(0, p)); this.act.aimd.setEffectiveWeight(aw * Math.max(0, -p));
    // верх тела разовым клипом (удар, перезарядка): поверх ходьбы и прицела
    let u1 = 0;
    if (this.up1) {
      const a = this.up1, d = a.getClip().duration;
      if (!this.up1Out) { this.up1W = Math.min(1, this.up1W + dt / Math.max(0.01, this.up1Fade)); if (a.time >= d - 1e-3) this.up1Out = true; }
      else { this.up1W = Math.max(0, this.up1W - dt / 0.15); if (this.up1W <= 0) { a.setEffectiveWeight(0); a.stop(); this.up1 = null; } }
      if (this.up1) { u1 = this.up1W * rest; a.setEffectiveWeight(u1); }
    }
    if (u1 > 0) {
      for (const k of SPLIT) { const up = this.act[k + '_up']; if (up) up.setEffectiveWeight(up.getEffectiveWeight() * (1 - u1)); }
      for (const k of AIM) this.act[k].setEffectiveWeight(this.act[k].getEffectiveWeight() * (1 - u1));
    }
    // 15.12: микшер three пишет кость, только если её значение из клипов изменилось с прошлого кадра (PropertyMixer.apply). Стоит
    // поза на месте (прицел - одна поза, пауза, удержание последнего кадра) - кость не перезаписывается, и наши поправки поверх клипов
    // (плечи, дыхание, поворот к прицелу, хват оружия) накапливались каждый кадр: руки скручивало, плечи выворачивало, рукава рвало.
    // Поэтому перед микшером кости возвращаются к позе из клипов прошлого кадра, а после микшера поза запоминается.
    const BL = this._bl || (this._bl = Object.values(this.bones).filter((b, i, a) => b && a.indexOf(b) === i));
    if (this._bq) for (let i = 0; i < BL.length; i++) { BL[i].quaternion.copy(this._bq[i]); BL[i].position.copy(this._bp[i]); }
    this.mixer.update(dt);
    if (!this._bq) { this._bq = BL.map((b) => b.quaternion.clone()); this._bp = BL.map((b) => b.position.clone()); }
    else for (let i = 0; i < BL.length; i++) { this._bq[i].copy(BL[i].quaternion); this._bp[i].copy(BL[i].position); }
    // ---- 15.8: плечи опущены (ключицы из клипов UAL на этих скелетах подняты - герой будто пожимает плечами); до хвата оружия (IK от плеч)
    if (this.shDrop && this.bones.clavicle_r) { const ay = this.root.rotation.y; this.root.updateMatrixWorld(true); _fw.set(-Math.sin(ay), 0, -Math.cos(ay));
      rotWorld(this.bones.clavicle_r, _fw, this.shDrop); rotWorld(this.bones.clavicle_l, _fw, -this.shDrop); }
    // ---- 15.9: спокойная стойка без оружия: руки чуть отведены от тела (зазор), ладони к бёдрам (большой палец вперёд); дыхание
    { const B = this.bones, ay = this.root.rotation.y, iw = (W.idle || 0) * rest * (1 - (this.gp ? this.gp.w : 0)) * (this.armRelax === undefined ? 1 : this.armRelax);
      this.brT = ((this.brT || 0) + dt) % 4.2; const br = Math.sin(this.brT / 4.2 * Math.PI * 2) * rest;
      _fw.set(-Math.sin(ay), 0, -Math.cos(ay)); _rt.set(Math.cos(ay), 0, -Math.sin(ay));
      if (B.spine_03) { this.root.updateMatrixWorld(true); rotWorld(B.spine_03, _rt, -0.012 * br); if (B.clavicle_r) { rotWorld(B.clavicle_r, _fw, -0.012 * br); rotWorld(B.clavicle_l, _fw, 0.012 * br); } }
      if (iw > 0.01 && B.upperarm_r && this.gp && this.gp.hf) {
        rotWorld(B.upperarm_r, _fw, -0.13 * iw); rotWorld(B.upperarm_l, _fw, 0.13 * iw);
        for (const sd of ['r', 'l']) { // предплечье вокруг своей оси: сторона большого пальца - вперёд
          const lo = B['lowerarm_' + sd], hb = B['hand_' + sd], hf = this.gp.hf[sd]; if (!lo || !hb || !hf) continue;
          lo.getWorldPosition(_va); hb.getWorldPosition(_vb); _vb.sub(_va).normalize();
          hb.getWorldQuaternion(_q); _vc.copy(hf.s).applyQuaternion(_q); _vc.addScaledVector(_vb, -_vc.dot(_vb)).normalize();
          _vd.copy(_fw).addScaledVector(_vb, -_fw.dot(_vb)).normalize();
          let an = Math.acos(Math.max(-1, Math.min(1, _vc.dot(_vd)))); if (_ve.crossVectors(_vc, _vd).dot(_vb) < 0) an = -an;
          rotWorld(lo, _vb, Math.max(-0.6, Math.min(0.6, an * 0.5)) * iw); // 15.12: не больше 35° - без костей-скруток сильнее мнёт кожу
        }
        this.gp.curl('r', RELAX, iw * 0.8); this.gp.curl('l', RELAX, iw * 0.8); // пальцы расслаблены, чуть согнуты
      } }
    // ---- поворот торса и головы к прицелу (мировые оси: вверх и вправо от тела)
    this.twW += ((this.twT || 0) - this.twW) * Math.min(1, dt * 10);
    const twk = this.twW * rest;
    // 9.1: сам угол тоже плавно (без рывков, когда тело доворачивается за камерой)
    const tq = Math.min(1, dt * 12); this.twYs = (this.twYs || 0) + (this.twY - (this.twYs || 0)) * tq; this.twPs = (this.twPs || 0) + (this.twP - (this.twPs || 0)) * tq;
    if (twk > 0.01 && (Math.abs(this.twYs) > 0.005 || Math.abs(this.twPs) > 0.005)) {
      this.root.updateMatrixWorld(true);
      const p0 = Math.max(-0.9, Math.min(0.9, this.twPs)), yw = Math.max(-1.05, Math.min(1.05, this.twYs)) * twk, ay = this.root.rotation.y;
      // 15.10: вне прицела голова и корпус почти не следят за наклоном камеры (камера сверху - герой смотрел в землю и сутулился)
      const pt = (p0 * this.aimW + Math.max(-0.08, Math.min(0.3, p0)) * (1 - this.aimW)) * twk;
      _ax.set(Math.cos(ay), 0, -Math.sin(ay)); // вправо от тела - ось наклона
      const B = this.bones, aimK = this.aimW;
      // рыскание: по позвоночнику, остаток - шея и голова; наклон: при прицеле позы уже наклоняют руки, торс - добавка, голова - всегда
      // 9.8б: вне боя (w < 1) крутятся только шея и голова - корпус идёт за ногами, иначе талию «перекручивает»
      const spK = (this.twT || 0) >= 0.99 ? 1 : 0, hdK = spK ? 1 : 2.2;
      rotWorld(B.spine_01, UPY, yw * 0.22 * spK); rotWorld(B.spine_02, UPY, yw * 0.26 * spK); rotWorld(B.spine_03, UPY, yw * 0.26 * spK);
      rotWorld(B.neck_01, UPY, yw * 0.12 * hdK); rotWorld(B.Head, UPY, yw * 0.14 * hdK);
      const sp = pt * (0.12 + 0.18 * (1 - aimK)) * spK;
      rotWorld(B.spine_02, _ax, sp); rotWorld(B.spine_03, _ax, sp);
      rotWorld(B.neck_01, _ax, pt * 0.18); rotWorld(B.Head, _ax, pt * 0.26 * (1 - 0.4 * aimK));
    }
    if (this.tw) for (const sd in this.tw) for (const b of this.tw[sd]) b.quaternion.identity(); // 15.12: скрутки - только у хвата оружия
    // ---- 9.8б: оружие двумя руками (руки, кисти, пальцы - поверх клипов)
    let gpw = 0;
    if (this.gp && !this.ikOff) {
      const w = this.wid, held = w === 'ak' ? !!this._gun : !!(this.hw[w] && this.hw[w].visible);
      gpw = this.gp.update(dt, { wid: w, aim: this.aimW, yaw: this.root.rotation.y + Math.max(-1.05, Math.min(1.05, this.twYs || 0)) * twk, pitch: (this.aimP || 0) * 0.8,
        on: held ? rest : 0, left: 1 - u1, still: Math.max(0, 1 - this.speed / 0.4) });
    }
    // ---- процедурная отдача и вздрагивание от попадания
    if (this.recoil > 0.001 || this.hitK > 0.001) {
      const r = this.recoil * (1 - gpw), h = this.hitK;
      this.bones.spine_03.rotateX(-0.07 * this.recoil - 0.25 * h);
      this.bones.upperarm_r.rotateZ(0.12 * r); this.bones.lowerarm_r.rotateZ(0.1 * r);
      this.bones.Head.rotateX(-0.15 * h);
      this.recoil = Math.max(0, this.recoil - dt * 9); this.hitK = Math.max(0, this.hitK - dt * 4);
    }
    // ---- 16.9: кости-скрутки и помощник плеча - по итоговой позе (клипы, хват оружия, отдача)
    if (this.twist && this.twist.ok) { this.root.updateMatrixWorld(true); this.twist.update(); }
  }
}
