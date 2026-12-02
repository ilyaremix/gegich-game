// Герои (этап 4): Гегич, ДПС, Вася - SkinnedMesh на скелете Quaternius + AnimationMixer.
// Слои: ходьба/бег (низ и верх тела - отдельные клипы, чтобы руки могли целиться при беге), прицел (позы вверх/прямо/вниз),
// разовые клипы на всё тело (посадка в машину, падение, вставание, танец...). Отдача при стрельбе - процедурно.
// Модель смотрит в +z, а в игре «вперёд» - это -z: внутренний узел повёрнут на 180°.
import * as THREE from 'three';
import { makeRifle } from './rifle.js';
import { makeBones, makeSkeleton } from './kit.js';
import { cloneHeroMat } from './mats.js';

const LOWER = new Set(['root', 'pelvis', 'thigh_l', 'calf_l', 'foot_l', 'ball_l', 'ball_leaf_l', 'thigh_r', 'calf_r', 'foot_r', 'ball_r', 'ball_leaf_r']);
// скорость (м/с), при которой клип идёт с обычной скоростью; ходьба переходит в бег и рывок
export const LOCO = { idle: 0, walk: 1.45, jog: 3.7, sprint: 6.2 };
const SPLIT = ['idle', 'walk', 'jog', 'sprint', 'jogb', 'jogl', 'jogr'];
const AIM = ['aimn', 'aimu', 'aimd'];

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
  splitCache.set(clips, c);
  return c;
}

export class Hero {
  /** kit - loadKit(), id - наряд (gegich|cop|vasya), mat - материал наряда (у героя будет своя копия) */
  constructor(kit, id, mat) {
    const geo = kit.geo[id], sx = geo.userData.sex, S = kit.skel[sx];
    this.id = id; this.clips = kit.clips[sx]; this.sub = splitClips(this.clips);
    this.root = new THREE.Group(); this.root.name = 'hero:' + id;
    this.inner = new THREE.Group(); this.inner.rotation.y = Math.PI; this.root.add(this.inner);
    const bones = makeBones(S); this.bones = Object.fromEntries(bones.map((b) => [b.name, b]));
    this.inner.add(bones[0]);
    this.mat = cloneHeroMat(mat);
    const mesh = this.mesh = new THREE.SkinnedMesh(geo, this.mat);
    mesh.bind(makeSkeleton(S, bones), new THREE.Matrix4());
    mesh.castShadow = true; mesh.receiveShadow = true;
    mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 1.6);
    this.inner.add(mesh);
    this.mixer = new THREE.AnimationMixer(this.inner);
    this.act = {};
    const A = (name, clip) => { const a = this.mixer.clipAction(clip); a.enabled = true; a.setEffectiveWeight(0); a.play(); this.act[name] = a; return a; };
    for (const k in this.sub) { const a = A(k, this.sub[k]); a.timeScale = 0; }
    this.phase = 0; this.locoW = { idle: 1 }; this.aimW = 0; this.aimP = 0; this.speed = 0; this.dir = 0;
    this.full = null; this.fullW = 0; this.fullFade = 0.2; this.fullOut = false; this.fullHold = false; this.fullThen = null; this.fullT = 0;
    this.recoil = 0; this.hitK = 0; this.lean = 0;
    this.muzzle = new THREE.Object3D(); this.bones.hand_r.add(this.muzzle);
    const mz = kit.muzzle || [0, 0.1, 0.25]; this.muzzle.position.fromArray(mz);
    if (Hero.rifleMat) { this.rifle = makeRifle(Hero.rifleMat); this.rifle.visible = false; this._gun = false; this.bones.hand_r.add(this.rifle); }
    this.idleKind = 'idle';
    // этап 5.3: высоты колен, шеи и голени в позе покоя - границы перекраски образа (см. mats.js)
    this.root.updateMatrixWorld(true);
    const by = (n, d) => { const b = this.bones[n]; return b ? b.getWorldPosition(new THREE.Vector3()).y : d; };
    const knee = by('calf_l', 0.5), foot = by('foot_l', 0.09);
    this.mat.userData.uReg.value.set(knee + 0.04, by('neck_01', 1.5), foot + (knee - foot) * 0.42);
  }
  /** образ: цвета верха, низа и обуви (hex или null - как в атласе) */
  setLook(top, bot, shoe) {
    const U = this.mat.userData, set = (u, hex) => { if (hex) { const c = new THREE.Color(hex); u.value.set(c.r, c.g, c.b, 1); } else u.value.w = 0; };
    set(U.uTop, top); set(U.uBot, bot); set(U.uShoe, shoe);
  }
  // 7.17: если задан материал (Hero.rifleMat - кузовной материал машин), в руке настоящий автомат (rifle.js), брусок из атласа скрыт
  set gun(v) { if (this.rifle) { this._gun = !!v; this.rifle.visible = this._gun; } else this.mat.userData.uGun.value = v ? 1 : 0; }
  get gun() { return this.rifle ? !!this._gun : this.mat.userData.uGun.value > 0.5; }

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
  shot() { this.recoil = Math.min(1, this.recoil + 0.65); }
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
      const k = Math.min(1, s / 1.2); W.idle = 1 - k;
      const c = Math.cos(this.dir), sn = Math.sin(this.dir), f = Math.max(0, c), b = Math.max(0, -c), l = Math.max(0, sn), r = Math.max(0, -sn), t = f + b + l + r || 1;
      W.jog = k * f / t; W.jogb = k * b / t; W.jogl = k * l / t; W.jogr = k * r / t;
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
    this.mixer.update(dt);
    // ---- процедурная отдача и вздрагивание от попадания
    if (this.recoil > 0.001 || this.hitK > 0.001) {
      const r = this.recoil, h = this.hitK;
      this.bones.spine_03.rotateX(-0.07 * r - 0.25 * h);
      this.bones.upperarm_r.rotateZ(0.12 * r); this.bones.lowerarm_r.rotateZ(0.1 * r);
      this.bones.Head.rotateX(-0.15 * h);
      this.recoil = Math.max(0, this.recoil - dt * 9); this.hitK = Math.max(0, this.hitK - dt * 4);
    }
  }
}
