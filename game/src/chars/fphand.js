// Кисти от 1-го лица (этап 9.3): отдельная гладкая модель, а не руки Rocketbox (у тех мало треугольников и ломаные суставы).
// Модель - WebXR generic-hand (MIT, Amazon), 25 суставов (запястье, по 4-5 на палец), сглажена подразделением
// Катмулла-Кларка (tools/assets/people/hands_bpy.py) до ~55 тыс. треугольников, сжата gltfpack (meshopt), 0,3 МБ.
// Одна правая кисть; левая - зеркальная копия (scale.x = -1, three сам разворачивает грани).
// Кисть висит на кости кисти героя (hand_r / hand_l): совмещение по запястью и костяшкам указательного, среднего и мизинца
// (рамка «вдоль пальцев - нормаль ладони»), масштаб - по длине от запястья до костяшки среднего пальца.
// Пальцы сгибаются вокруг анатомической оси каждого сустава (поперёк пальца, в сторону ладони), хват - GRIPS по оружию.
// Кожа - MeshPhysicalMaterial + skin.js (поры, складки на костяшках, ногти с лаковым бликом, sheen, влажный блеск).
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { clone as skClone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import HAND_URL from '../assets/chars/hand_r.glb?url';
import { skinPatch, skinPhys } from './skin.js';
import { set as modelSet } from './models.js';

const FING = ['thumb', 'index-finger', 'middle-finger', 'ring-finger', 'pinky-finger'];
// суставы, которые сгибаются: у большого - основание, средний, концевой; у остальных - костяшка, средний, концевой
const BEND = { thumb: ['thumb-metacarpal', 'thumb-phalanx-proximal', 'thumb-phalanx-distal'] };
for (const f of FING.slice(1)) BEND[f] = [f + '-phalanx-proximal', f + '-phalanx-intermediate', f + '-phalanx-distal'];
const CHILD = { 'thumb-metacarpal': 'thumb-phalanx-proximal', 'thumb-phalanx-proximal': 'thumb-phalanx-distal', 'thumb-phalanx-distal': 'thumb-tip' };
for (const f of FING.slice(1)) Object.assign(CHILD, { [f + '-phalanx-proximal']: f + '-phalanx-intermediate', [f + '-phalanx-intermediate']: f + '-phalanx-distal', [f + '-phalanx-distal']: f + '-tip' });

const D = Math.PI / 180;
/** хваты: большой [основание, средний, концевой], пальцы [указат., средний, безым., мизинец] x [костяшка, средний, концевой]; градусы.
 *  tw - поворот большого пальца поперёк ладони (противопоставление) */
export const GRIPS = {
  relax: { t: [8, 12, 12], tw: 10, f: [[10, 16, 8], [13, 19, 10], [15, 22, 12], [18, 24, 12]] },
  fist: { t: [34, 44, 34], tw: 46, f: [[96, 112, 70], [98, 114, 72], [100, 114, 72], [102, 114, 72]] },
  knife: { t: [24, 30, 22], tw: 38, f: [[78, 96, 48], [84, 98, 50], [86, 98, 50], [88, 98, 50]] },
  pistol: { t: [18, 22, 14], tw: 34, f: [[22, 42, 26], [78, 96, 50], [82, 98, 52], [86, 98, 52]] },
  support: { t: [20, 18, 10], tw: 24, f: [[62, 72, 40], [66, 76, 42], [70, 78, 44], [74, 80, 44]] },
  fore: { t: [26, 20, 12], tw: 30, f: [[48, 58, 32], [54, 62, 34], [58, 66, 36], [62, 68, 36]] },
};
// что держит каждая рука при каком оружии
export const HAND_GRIP = {
  fist: ['fist', 'fist'], knife: ['knife', 'fist'], deagle: ['pistol', 'support'], ak: ['pistol', 'fore'], shotgun: ['pistol', 'fore'], rpg: ['pistol', 'support'],
};

let TPL = null;
/** загрузка модели кисти (один раз) */
export function loadHand() {
  if (TPL) return TPL;
  const ld = new GLTFLoader(), t0 = performance.now(); ld.setMeshoptDecoder(MeshoptDecoder);
  modelSet('hand', { label: 'кисти 1-го лица', state: 'load', file: 'hand_r.glb' });
  TPL = ld.loadAsync(HAND_URL).then((g) => {
    const tpl = prepTemplate(g.scene); let tris = 0; g.scene.traverse((o) => { if (o.isMesh) tris += o.geometry.index.count / 3; });
    modelSet('hand', { state: 'ok', src: 'GitHub Pages', kb: 298, ms: Math.round(performance.now() - t0), tris, name: 'WebXR generic-hand (MIT), сглажена' });
    return tpl;
  }).catch((e) => { modelSet('hand', { state: 'err', err: String(e && e.message || e) }); throw e; });
  return TPL;
}

const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _q = new THREE.Quaternion(), _M1 = new THREE.Matrix4(), _M2 = new THREE.Matrix4();

/** точки кисти в её системе: запястье, костяшки; оси сгиба суставов в их локальных координатах; ногти и костяшки по вершинам */
function prepTemplate(scene) {
  scene.updateMatrixWorld(true);
  const J = {}; scene.traverse((o) => { if (o.isBone || /wrist|finger|thumb/.test(o.name)) J[o.name] = o; });
  let mesh = null; scene.traverse((o) => { if (o.isSkinnedMesh) mesh = o; });
  const P = (n) => J[n].getWorldPosition(new THREE.Vector3());
  const W = P('wrist'), I = P('index-finger-phalanx-proximal'), M = P('middle-finger-phalanx-proximal'), K = P('pinky-finger-phalanx-proximal');
  // нормаль в сторону ладони: для правой кисти (палец вдоль x) cross(палец, указательный - мизинец) смотрит в тыльную сторону
  const fx = M.clone().sub(W).normalize(), palm = new THREE.Vector3().crossVectors(fx, I.clone().sub(K)).normalize().multiplyScalar(PALM_SIGN);
  const axes = {}, dorsW = {};
  for (const f of FING) for (const n of BEND[f]) {
    const d = P(CHILD[n]).sub(P(n)).normalize();
    // у большого пальца сгиб - к ладони и немного к пальцам
    const tgt = f === 'thumb' ? palm.clone().multiplyScalar(0.8).add(fx.clone().multiplyScalar(0.25)).normalize() : palm;
    const a = new THREE.Vector3().crossVectors(d, tgt).normalize();
    dorsW[n] = new THREE.Vector3().crossVectors(a, d).normalize();   // тыльная сторона сустава (против сгиба: a x d - к ладони)
    J[n].getWorldQuaternion(_q).invert(); axes[n] = a.clone().applyQuaternion(_q);
  }
  // противопоставление большого пальца: вокруг оси пальца-основания
  { const d = P('thumb-phalanx-proximal').sub(P('thumb-metacarpal')).normalize(); J['thumb-metacarpal'].getWorldQuaternion(_q).invert(); axes.twist = d.applyQuaternion(_q); }
  const rest = {}; for (const n in J) rest[n] = J[n].quaternion.clone();
  // суставы в модели плоские (все - дети одного узла, так удобнее трекингу); цепочки считаем сами: поза покоя каждого
  // звена относительно предыдущего (rel), дальше P_i = P_(i-1) * rel_i * сгиб_i
  const chains = FING.map((f) => {
    const names = f === 'thumb' ? ['thumb-metacarpal', 'thumb-phalanx-proximal', 'thumb-phalanx-distal', 'thumb-tip']
      : [f + '-metacarpal', f + '-phalanx-proximal', f + '-phalanx-intermediate', f + '-phalanx-distal', f + '-tip'];
    const L = names.map((n) => J[n].matrix.clone());
    const rel = names.map((n, i) => i ? L[i - 1].clone().invert().multiply(L[i]) : L[0].clone());
    return { names, rel };
  });
  // ногти и костяшки (атрибуты для шейдера кожи), в координатах сетки (узел сетки без сдвига)
  const g = mesh.geometry, pos = g.attributes.position, nv = pos.count, nail = new Float32Array(nv), kn = new Float32Array(nv), _t = new THREE.Vector3();
  for (const f of FING) {
    const dn = BEND[f][2], dist = P(dn), tip = P(f + '-tip');
    const u = tip.clone().sub(dist), L2 = u.lengthSq(), un = u.clone().normalize();
    const dd = dorsW[dn].clone().sub(un.clone().multiplyScalar(dorsW[dn].dot(un))).normalize();
    for (let v = 0; v < nv; v++) {
      _v.fromBufferAttribute(pos, v).sub(dist); const t = _v.dot(u) / L2;
      if (t < -0.1 || t > 1.7) continue;
      _w.copy(_v).sub(_t.copy(u).multiplyScalar(t)); if (_w.length() > 0.013) continue;
      const c = _w.normalize().dot(dd);
      const k = THREE.MathUtils.smoothstep(t, 0.02, 0.32) * (1 - THREE.MathUtils.smoothstep(t, 1.25, 1.6)) * THREE.MathUtils.smoothstep(c, 0.3, 0.7) * Math.min(1, 0.55 + 0.45 * t);
      if (k > nail[v]) nail[v] = k;
    }
    for (const n of BEND[f]) {
      const j = P(n);
      for (let v = 0; v < nv; v++) {
        _v.fromBufferAttribute(pos, v).sub(j); const dl = _v.length(); if (dl > 0.016) continue;
        const k = (1 - dl / 0.016) * THREE.MathUtils.smoothstep(_v.normalize().dot(dorsW[n]), 0.2, 0.7);
        if (k > kn[v]) kn[v] = k;
      }
    }
  }
  g.setAttribute('aNail', new THREE.BufferAttribute(nail, 1)); g.setAttribute('aKn', new THREE.BufferAttribute(kn, 1));
  // точки для совмещения (в системе кисти): запястье и костяшки
  return { scene, axes, rest, chains, pts: { W, I, M, K } };
}
const PALM_SIGN = 1;

/** рамка «вдоль пальцев (x) - к ладони (y)» по запястью и трём костяшкам */
function frame(W, I, M, K) {
  const x = M.clone().sub(W).normalize(), y = new THREE.Vector3().crossVectors(x, I.clone().sub(K)).normalize(), z = new THREE.Vector3().crossVectors(x, y);
  return new THREE.Matrix4().makeBasis(x, y, z);
}

/** материал кожи кистей; tone - цвет кожи героя (sRGB); без PBR (Низко) - простой матовый */
export function handMat(tone, pbr) {
  if (pbr === false) return new THREE.MeshLambertMaterial({ color: new THREE.Color(tone || 0x946246) });
  const m = skinPhys(new THREE.MeshPhysicalMaterial({ color: new THREE.Color(tone || 0x946246), roughness: 0.45, metalness: 0, envMapIntensity: 0.7 }), false);
  m.onBeforeCompile = (sh) => skinPatch(sh, { all: true, nail: true });
  m.customProgramCacheKey = () => 'fphand1';
  return m;
}

export class FpHand {
  /** tpl - loadHand(); side 'r' | 'l'; mat - handMat() */
  constructor(tpl, side, mat) {
    this.tpl = tpl; this.side = side;
    this.root = new THREE.Group(); this.root.name = 'fphand-' + side;
    this.mir = new THREE.Group(); if (side === 'l') this.mir.scale.x = -1; this.root.add(this.mir);
    this.scene = skClone(tpl.scene); this.mir.add(this.scene);
    this.J = {}; this.scene.traverse((o) => {
      if (/wrist|finger|thumb/.test(o.name) && !o.isMesh) this.J[o.name] = o;
      if (o.isSkinnedMesh) { this.mesh = o; o.material = mat; o.frustumCulled = false; o.castShadow = false; o.receiveShadow = false; o.renderOrder = 2; }
    });
    this.cur = null; this.ang = {}; for (const n in tpl.axes) this.ang[n] = 0;
    this.grip('relax', 1);
  }
  /** совместить с костью кисти героя; bindOf(name) -> мировая матрица кости в позе покоя (обратная к boneInverse) */
  fit(bone, bindOf, s) {
    const n = (k) => k + '_' + s;
    const H = bindOf(n('hand')), inv = H.clone().invert();
    const loc = (k) => new THREE.Vector3().setFromMatrixPosition(bindOf(n(k))).applyMatrix4(inv);
    const W = new THREE.Vector3(), I = loc('index_01'), M = loc('middle_01'), K = loc('pinky_01');
    const T = this.tpl.pts, mx = this.side === 'l' ? -1 : 1;
    const m = (p) => new THREE.Vector3(p.x * mx, p.y, p.z);
    const Wm = m(T.W), Im = m(T.I), Mm = m(T.M), Km = m(T.K);
    const Fg = frame(W, I, M, K), Fx = frame(Wm, Im, Mm, Km);
    const sc = M.length() / Mm.clone().sub(Wm).length();
    // A = Fg * S * Fx^-1 * T(-Wm)
    const A = new THREE.Matrix4().makeTranslation(-Wm.x, -Wm.y, -Wm.z);
    A.premultiply(Fx.clone().transpose()).premultiply(new THREE.Matrix4().makeScale(sc, sc, sc)).premultiply(Fg);
    A.decompose(this.root.position, this.root.quaternion, this.root.scale);
    // зеркало - внутри (mir), рамка Fx уже посчитана по зеркальным точкам
    if (this.root.parent !== bone) bone.add(this.root);
    this.scale = sc;
  }
  /** выбрать хват (плавно за t секунд) */
  grip(name, t) { this.target = GRIPS[name] || GRIPS.relax; this.gt = t === undefined ? 0.12 : t; this.cur = name; }
  /** k - сжать сильнее (удар: кулак плотнее), trig - палец на спуске (0..1) */
  update(dt, trig) {
    const G = this.target, k = this.gt <= 0 ? 1 : 1 - Math.exp(-dt / Math.max(0.02, this.gt) * 3);
    const set = (n, deg) => { this.ang[n] += (deg * D - this.ang[n]) * k; };
    set('thumb-metacarpal', G.t[0]); set('thumb-phalanx-proximal', G.t[1]); set('thumb-phalanx-distal', G.t[2]); set('twist', G.tw);
    FING.slice(1).forEach((f, i) => { const a = G.f[i], b = BEND[f]; set(b[0], a[0]); set(b[1], a[1]); set(b[2], a[2]); });
    const tb = BEND['index-finger'], tk = { [tb[0]]: (trig || 0) * 10 * D, [tb[1]]: (trig || 0) * 24 * D };
    const A = this.tpl.axes;
    for (const c of this.tpl.chains) {
      let P = null;
      c.names.forEach((n, i) => {
        P = i ? P.multiply(c.rel[i]) : _M1.copy(c.rel[0]);
        if (A[n] !== undefined) P.multiply(_M2.makeRotationAxis(A[n], this.ang[n] + (tk[n] || 0)));
        if (n === 'thumb-metacarpal') P.multiply(_M2.makeRotationAxis(A.twist, this.ang.twist));
        P.decompose(this.J[n].position, this.J[n].quaternion, _v);
      });
    }
  }
}
