// Этап 9: руки от первого лица - настоящая скелетная модель (Soldier на скелете игры), а не набор фигур.
// Тот же герой, что от третьего лица, висит на камере: голова сжата в точку (камера - в глазах), ноги спрятаны;
// видны его кисти, предплечья, рукава и оружие в кости hand_r. Позы - клипы игры: с оружием - прицел (Pistol_Aim),
// кулаки и нож - стойка (первый кадр удара), удары - клипы jab/cross/hook/upper и slashA/B/H, перезарядка - верх тела,
// отдача - процедурная (Hero.shot). Покачивание при ходьбе и запаздывание за мышью - смещением всей группы.
// 9.3: кисти Rocketbox у камеры не показываем (мало треугольников, ломаные суставы) - от модели остаются только предплечья
// с рукавами, на кости кистей висят отдельные гладкие кисти (fphand.js) с хватом под оружие и кожей skin.js.
import * as THREE from 'three';
import { rifleGeo } from './rifle.js';
import { loadHand, FpHand, handMat, HAND_GRIP } from './fphand.js';
import { PPL } from './people.js';

const SWING = { fist: [['jab', 1.5], ['cross', 1.45], ['hook', 1.3]], knife: [['slashA', 1.35], ['slashB', 1.35], ['slashA', 1.2]] };
const HEAVY = { fist: ['upper', 1.2], knife: ['slashH', 1.35] };
// где глаза относительно корня героя (м) и небольшой сдвиг под оружие, чтобы ствол был виден справа снизу
const EYE = { y: 1.62, z: 0.07 };
const POSE = { fist: [0.0, -0.01, -0.15], knife: [0.02, -0.01, -0.15], deagle: [-0.04, 0.08, -0.1], ak: [-0.03, 0.065, -0.07], shotgun: [-0.03, 0.065, -0.07], rpg: [-0.02, 0.05, -0.04] };

const _M = new THREE.Matrix4(), _A = new THREE.Vector3(), _B = new THREE.Vector3(), _C = new THREE.Vector3();

export class ArmsView {
  constructor(hero) {
    this.h = hero; hero.ikOff = true; this.root = new THREE.Group(); this.root.name = 'arms-fp';
    { const rm = hero.rifle && hero.rifle.getObjectByName('rifleMesh'); if (rm) rm.geometry = rifleGeo(false); } // 15.10: от первого лица приклад сложен (иначе лезет в камеру)
    this.root.add(hero.root);
    hero.root.rotation.set(0, 0, 0);
    hero.root.traverse((o) => { if (o.isMesh) { o.frustumCulled = false; o.castShadow = false; o.receiveShadow = false; o.renderOrder = 2; } });
    // от тела остаются только руки: треугольники, у которых все вершины держатся в основном за кости рук
    // (предплечье, кисть, пальцы - плечо у самой камеры дало бы «простыню»); туловище, голова и ноги в кадр не попадают и не режутся о камеру
    const m = hero.mesh, g = m.geometry, bn = m.skeleton.bones.map((b) => b.name);
    const arm = bn.map((n) => /^lowerarm/.test(n)); // 9.3: только предплечья (кисти - отдельная модель)
    const si = g.attributes.skinIndex, sw = g.attributes.skinWeight, nv = si.count, ok = new Uint8Array(nv);
    for (let v = 0; v < nv; v++) {
      let a = 0; for (let k = 0; k < 4; k++) if (arm[si.getComponent(v, k)]) a += sw.getComponent(v, k);
      ok[v] = a > 0.5 ? 1 : 0;
    }
    const src = g.index ? g.index.array : null, tn = src ? src.length : nv, out = [];
    for (let t = 0; t < tn; t += 3) {
      const a = src ? src[t] : t, b = src ? src[t + 1] : t + 1, c = src ? src[t + 2] : t + 2;
      if (ok[a] && ok[b] && ok[c]) out.push(a, b, c);
    }
    const ag = new THREE.BufferGeometry();
    for (const k in g.attributes) ag.setAttribute(k, g.attributes[k]);
    ag.setIndex(out); ag.userData = g.userData;
    m.geometry = ag; this.tris = out.length / 3;
    this.id = 'deagle'; this.melee = false; this.bob = 0; this.rec = 0; this.lag = new THREE.Vector2(); this.rel0 = 0; this.guardT = 0;
    this.trig = 0; this.hands = null;
    this.setWeapon('deagle');
    loadHand().then((tpl) => {
      const mat = handMat(0x946246, PPL.pbr), S = m.skeleton, idx = Object.fromEntries(S.bones.map((b, i) => [b.name, i]));
      const bindOf = (n) => S.boneInverses[idx[n]].clone().invert();
      this.hands = ['r', 'l'].map((s) => { const fh = new FpHand(tpl, s, mat); fh.fit(hero.bones['hand_' + s], bindOf, s); return fh; });
      this.setGrip(0);
    }).catch((e) => { if (window.console) console.error('кисти 1-го лица:', e); });
  }
  setGrip(t) {
    if (!this.hands) return;
    const g = HAND_GRIP[this.id] || HAND_GRIP.deagle;
    this.hands[0].grip(g[0], t); this.hands[1].grip(g[1], t);
  }
  setWeapon(id) {
    this.id = id; this.melee = id === 'fist' || id === 'knife'; this.h.setWeapon(id); this.hd = null; this.ay = 0; this.setGrip(0.15);
    if (this.melee) this.guard(0.15); else this.h.release(0.15);
  }
  // стойка: конец PunchKick_Enter (кулаки у подбородка; с ножом - так же, нож в правой); клипа нет (старый набор) - первый кадр удара
  guard(fade) {
    const h = this.h, f = fade === undefined ? 0.12 : fade;
    if (h.clips.guard) h.play('guard', { fade: f, from: h.clips.guard.duration - 0.02, hold: true });
    else h.play(this.id === 'knife' ? 'slashA' : 'jab', { fade: f, speed: 1e-4, hold: true });
  }
  kick(k) { this.rec = Math.min(1.5, this.rec + k); this.h.shot(); this.trig = 1; }
  swing(heavy, step) {
    const h = this.h, L = heavy ? HEAVY[this.id] : (SWING[this.id] || SWING.fist)[Math.max(0, step) % 3];
    if (!L) return;
    h.play(L[0], { fade: 0.05, speed: L[1], then: () => { if (this.melee) this.guard(0.12); } });
  }
  look(dx, dy) { this.lag.x = Math.max(-1, Math.min(1, this.lag.x + dx * 0.002)); this.lag.y = Math.max(-1, Math.min(1, this.lag.y + dy * 0.002)); }
  /** o: { speed, aim, reload (0..1), sprint, air } */
  update(dt, o) {
    const h = this.h, sp = Math.min(1, (o.speed || 0) / 6);
    // перезарядка: началась - верх тела играет клип (его длина - под время перезарядки)
    const rl = o.reload || 0;
    if (rl > 0 && this.rel0 === 0 && !this.melee) { const cl = h.clips.reload; h.playUpper('reload', { speed: cl ? cl.duration / Math.max(0.6, o.relT || 1.6) : 1.2 }); }
    this.rel0 = rl;
    this.bob += dt * (o.sprint ? 13 : 9.5) * (0.25 + sp);
    this.lag.multiplyScalar(Math.exp(-dt * 9)); this.rec = Math.max(0, this.rec - dt * 6);
    const P = POSE[this.id] || POSE.deagle, ad = o.aim ? 0.6 : 1;
    const bx = Math.sin(this.bob) * 0.012 * sp * ad, by = Math.abs(Math.cos(this.bob)) * 0.012 * sp * ad;
    const hr = h.root;
    if (this.melee) {
      // в стойке тело развёрнуто боком и голова наклонена: ставим камеру в глаза модели (над костью Head) и
      // доворачиваем тело так, чтобы середина между кулаками была прямо по взгляду - кулаки видны оба
      const k = 1 - Math.exp(-dt * 10), ay = this.ay || 0;
      if (this.hd) {
        const c = Math.cos(ay), sn = Math.sin(ay), e = this.hd;
        hr.position.set(-(e.x * c + e.z * sn) + P[0] + bx - this.lag.x * 0.02, -(e.y + 0.09) + P[1] - by + this.lag.y * 0.015, -(-e.x * sn + e.z * c) + P[2]);
      } else hr.position.set(P[0], -EYE.y + P[1], EYE.z + P[2]);
      hr.rotation.set(0, ay, 0);
      this._k = k;
    } else {
      hr.position.set(P[0] * ad + bx - this.lag.x * 0.02, -EYE.y + P[1] - by + this.lag.y * 0.015 - (o.sprint ? 0.04 : 0) - this.rec * 0.01, EYE.z + P[2] + this.rec * 0.03);
      hr.rotation.set(o.sprint ? -0.25 : 0, 0, 0);
    }
    // с оружием - поза прицела (наклон не нужен: группа висит на камере и наклоняется вместе с ней)
    h.move(0, 0, this.melee ? 0 : 1, 0);
    h.update(dt);
    if (this.hands) { this.trig = Math.max(0, this.trig - dt * 7); for (let i = 0; i < 2; i++) this.hands[i].update(dt, i ? 0 : this.trig); }
    if (this.melee) this.anchor(this._k || 1);
  }
  /** где голова и кулаки в координатах героя (без его сдвига и поворота) - для следующего кадра */
  anchor(k) {
    const h = this.h, B = h.bones; if (!B.Head || !B.hand_l || !B.hand_r) return;
    h.root.updateMatrixWorld(true);
    const inv = _M.copy(h.root.matrixWorld).invert();
    const hd = B.Head.getWorldPosition(_A).applyMatrix4(inv), l = B.hand_l.getWorldPosition(_B).applyMatrix4(inv), r = B.hand_r.getWorldPosition(_C).applyMatrix4(inv);
    const mx = (l.x + r.x) / 2 - hd.x, mz = (l.z + r.z) / 2 - hd.z;
    if (!this.hd) { this.hd = hd.clone(); k = 1; } else this.hd.lerp(hd, k);
    // поворот вокруг y, после которого середина кулаков - прямо впереди (-z); кулаки за головой - не крутим
    const ty = mz < -0.05 ? Math.atan(-mx / mz) : 0;
    this.ay = (this.ay || 0) + (Math.max(-1, Math.min(1, ty)) - (this.ay || 0)) * k;
  }
}
