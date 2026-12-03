// Толпа (этап 4, модели - этап 9.2): прохожие, бандиты, пешие ДПС и ОМОН - InstancedMesh, анимация запечена в текстуру костей.
// Модели - настоящие люди Microsoft Rocketbox (.glb, models.js): у каждой своя пара сеток (ближняя lod0 и дальняя lod1) и свой
// атлас; рисуются только сетки, у которых в кадре есть люди (count 0 - без вызова). Тень - у ближних.
// Пальцы слиты с кистью: 23 кости, матрица кости - 3 текселя RGBA16F. У каждой модели свой скелет (рост, длина рук) -
// своя полоса столбцов в текстуре костей (uCol), строки - кадры клипов (одинаковые у всех моделей).
// У экземпляра: матрица, кадр текущего клипа и прошлого (плавный переход), флаги (1 - автомат в руках).
import * as THREE from 'three';
import { akGeo } from './guns3d.js';
import { GUN_LOCAL } from './models.js';
import { NRM_PACKED, ROUGH_PACKED } from './mats.js';
import { skinPatchLite } from './skin.js';

const BONES = ['root', 'pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'Head', 'clavicle_l', 'upperarm_l', 'lowerarm_l', 'hand_l',
  'clavicle_r', 'upperarm_r', 'lowerarm_r', 'hand_r', 'thigh_l', 'calf_l', 'foot_l', 'ball_l', 'thigh_r', 'calf_r', 'foot_r', 'ball_r'];
export const CROWD_CLIPS = ['walk', 'jog', 'sprint', 'idle', 'phone', 'talk', 'look', 'airfall', 'impact', 'death', 'getup', 'scared', 'dance', 'aim', 'shoot', 'knock', 'no', 'cheer',
  'jab', 'cross', 'kick', 'crouch', 'hithead', 'death2', 'dmac', 'dduck']; // этап 8; 10.1 - танцы толпы: ближний бой, укрытие, попадание в голову, вторая смерть
export const FLAG = { gun: 1, hat: 2, mask: 4 };
/** у кого в толпе бывает автомат (у остальных его сетки нет - меньше вершин) */
const ARMED = new Set(['cop', 'swat', 'bandit', 'bandit2', 'thug', 'gegich']);

function compactIndex(S) {
  const map = new Uint8Array(S.names.length);
  S.names.forEach((n, i) => {
    let k = BONES.indexOf(n);
    if (k < 0) {
      if (/_l$/.test(n) && /^(index|middle|pinky|ring|thumb)/.test(n)) k = BONES.indexOf('hand_l');
      else if (/_r$/.test(n) && /^(index|middle|pinky|ring|thumb)/.test(n)) k = BONES.indexOf('hand_r');
      else if (n === 'ball_leaf_l') k = BONES.indexOf('ball_l');
      else if (n === 'ball_leaf_r') k = BONES.indexOf('ball_r');
      else k = 0;
    }
    map[i] = k;
  });
  return map;
}

let GUN = null;
/** автомат толпы: сетка guns3d.js в кисти hand_r (поза покоя модели), вариант 15 (виден по флагу), цвет - в вершинах */
function gunPart(S) {
  if (!GUN) GUN = akGeo();
  const hi = S.idx.hand_r, hand = new THREE.Matrix4().fromArray(S.ibm, hi * 16).invert().multiply(GUN_LOCAL);
  const g = GUN, n = g.attributes.position.count, P = new Float32Array(n * 3), N = new Float32Array(n * 3), v = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(hand);
  for (let i = 0; i < n; i++) {
    v.fromBufferAttribute(g.attributes.position, i).applyMatrix4(hand); P.set([v.x, v.y, v.z], i * 3);
    v.fromBufferAttribute(g.attributes.normal, i).applyMatrix3(nm).normalize(); N.set([v.x, v.y, v.z], i * 3);
  }
  const C = new Uint8Array(n * 3), c = g.attributes.color; for (let i = 0; i < n * 3; i++) C[i] = Math.round(Math.min(1, c.array[i]) * 255);
  return { n, P, N, C, I: g.index.array, bone: BONES.indexOf('hand_r') };
}

/** Геометрия толпы из сетки .glb: суставы в нумерации толпы (веса одинаковых костей складываются), + автомат у вооружённых */
function crowdGeometry(geo, S, armed) {
  const map = compactIndex(S), A = geo.attributes, n0 = A.position.count, gun = armed ? gunPart(S) : null, n = n0 + (gun ? gun.n : 0);
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), UV = new Float32Array(n * 2), C = new Uint8Array(n * 3).fill(255), RV = new Uint8Array(n);
  const J2 = new Uint8Array(n * 4), W2 = new Uint8Array(n * 4);
  for (let v = 0; v < n0; v++) {
    P[v * 3] = A.position.getX(v); P[v * 3 + 1] = A.position.getY(v); P[v * 3 + 2] = A.position.getZ(v);
    N[v * 3] = A.normal.getX(v); N[v * 3 + 1] = A.normal.getY(v); N[v * 3 + 2] = A.normal.getZ(v);
    UV[v * 2] = A.uv.getX(v); UV[v * 2 + 1] = A.uv.getY(v);
    const acc = new Map();
    for (let k = 0; k < 4; k++) { const w = A.skinWeight.getComponent(v, k); if (!w) continue; const b = map[A.skinIndex.getComponent(v, k)]; acc.set(b, (acc.get(b) || 0) + w); }
    const list = [...acc.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4);
    let s = 0; list.forEach(([, w]) => (s += w));
    list.forEach(([b, w], k) => { J2[v * 4 + k] = b; W2[v * 4 + k] = Math.round(w / (s || 1) * 255); });
    let t = 0; for (let k = 0; k < 4; k++) t += W2[v * 4 + k]; W2[v * 4] += 255 - t;
  }
  const I0 = geo.index.array, ni = I0.length + (gun ? gun.I.length : 0), I = n > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
  I.set(I0);
  if (gun) {
    P.set(gun.P, n0 * 3); N.set(gun.N, n0 * 3); C.set(gun.C, n0 * 3);
    for (let v = n0; v < n; v++) { RV[v] = 15 * 16 + 2; J2[v * 4] = gun.bone; W2[v * 4] = 255; }
    for (let i = 0; i < gun.I.length; i++) I[I0.length + i] = gun.I[i] + n0;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(UV, 2)); g.setAttribute('color', new THREE.BufferAttribute(C, 3, true));
  g.setAttribute('aRV', new THREE.BufferAttribute(RV, 1));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(J2, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(W2, 4, true));
  g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeBoundingSphere();
  return g;
}

/** Текстура костей: столбцы - модели (по 23 x 3 текселя), строки - кадры клипов CROWD_CLIPS (у всех моделей одни и те же) */
function bakeBones(kit, models) {
  const index = {}; let total = 0;
  const S0 = kit.clips[models[0]];
  for (const c of CROWD_CLIPS) { const cl = S0[c]; if (!cl) continue; index[c] = { row: total, n: cl.userData.n, fps: cl.userData.fps, loop: cl.userData.loop, dur: cl.duration }; total += cl.userData.n; }
  const BW = BONES.length * 3, W = BW * models.length, data = new Uint16Array(W * total * 4), toHalf = THREE.DataUtils.toHalfFloat;
  const q = new THREE.Quaternion(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), tmp = new THREE.Matrix4();
  models.forEach((md, mi) => {
    const S = kit.skel[md], bi = BONES.map((n) => S.idx[n]), par = BONES.map((n) => BONES.indexOf(S.names[S.parent[S.idx[n]]]));
    const inv = bi.map((i) => new THREE.Matrix4().fromArray(S.ibm, i * 16)), world = BONES.map(() => new THREE.Matrix4()), local = new THREE.Matrix4();
    for (const c of CROWD_CLIPS) {
      const ix = index[c]; if (!ix) continue;
      const tr = {}; kit.clips[md][c].tracks.forEach((t) => { tr[t.name] = t; });
      for (let f = 0; f < ix.n; f++) {
        const row = ix.row + f;
        for (let k = 0; k < BONES.length; k++) {
          const b = bi[k], nm = S.names[b], rt = tr[nm + '.quaternion'], pt = tr[nm + '.position'];
          if (rt) { const o = (rt.times.length > 1 ? Math.min(f, rt.times.length - 1) : 0) * 4; q.set(rt.values[o], rt.values[o + 1], rt.values[o + 2], rt.values[o + 3]).normalize(); } else q.fromArray(S.r[b]);
          if (pt) { const o = (pt.times.length > 1 ? Math.min(f, pt.times.length - 1) : 0) * 3; v.set(pt.values[o], pt.values[o + 1], pt.values[o + 2]); } else v.fromArray(S.t[b]);
          local.compose(v, q, one);
          if (par[k] >= 0) world[k].multiplyMatrices(world[par[k]], local); else world[k].copy(local);
          tmp.multiplyMatrices(world[k], inv[k]); const e = tmp.elements, o = (row * W + mi * BW + k * 3) * 4;
          for (let r = 0; r < 3; r++) { data[o + r * 4] = toHalf(e[r]); data[o + r * 4 + 1] = toHalf(e[4 + r]); data[o + r * 4 + 2] = toHalf(e[8 + r]); data[o + r * 4 + 3] = toHalf(e[12 + r]); }
        }
      }
    }
  });
  const tex = new THREE.DataTexture(data, W, total, THREE.RGBAFormat, THREE.HalfFloatType);
  tex.minFilter = tex.magFilter = THREE.NearestFilter; tex.generateMipmaps = false; tex.needsUpdate = true;
  return { tex, index, rows: total, cols: W };
}

const VERT_PARS = `
uniform highp sampler2D uBones;
uniform float uCol;
attribute vec4 skinIndex;
attribute vec4 skinWeight;
attribute float aRV;
attribute vec4 iAnim;
attribute vec4 iC2;
varying float vReg;
mat4 crowdM = mat4( 1.0 );
bool cShow = true, cDone = false;
mat4 crowdBone( float row, float b ) {
  int x = int( b + 0.5 ) * 3 + int( uCol + 0.5 ); int y = int( row + 0.5 );
  vec4 r0 = texelFetch( uBones, ivec2( x, y ), 0 ), r1 = texelFetch( uBones, ivec2( x + 1, y ), 0 ), r2 = texelFetch( uBones, ivec2( x + 2, y ), 0 );
  return mat4( r0.x, r1.x, r2.x, 0.0, r0.y, r1.y, r2.y, 0.0, r0.z, r1.z, r2.z, 0.0, r0.w, r1.w, r2.w, 1.0 );
}
mat4 crowdSkin( float row ) {
  return skinWeight.x * crowdBone( row, skinIndex.x ) + skinWeight.y * crowdBone( row, skinIndex.y ) + skinWeight.z * crowdBone( row, skinIndex.z ) + skinWeight.w * crowdBone( row, skinIndex.w );
}
void crowdPrep() {
  if ( cDone ) return;
  cDone = true;
  crowdM = crowdSkin( iAnim.x );
  if ( iAnim.z > 0.002 ) crowdM = crowdM * ( 1.0 - iAnim.z ) + crowdSkin( iAnim.y ) * iAnim.z;
  float cVar = floor( aRV / 16.0 + 0.01 ), cFl = floor( iC2.a * 255.0 + 0.5 );
  cShow = cVar < 14.5 || mod( cFl, 2.0 ) > 0.5;
}
`;
function patchVertex(sh, u) {
  sh.uniforms.uBones = u.uBones; sh.uniforms.uCol = u.uCol;
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + VERT_PARS)
    .replace('#include <begin_vertex>', '#include <begin_vertex>\ncrowdPrep();\ntransformed = cShow ? ( crowdM * vec4( transformed, 1.0 ) ).xyz : vec3( 0.0 );\nvReg = mod( aRV, 16.0 );');
}

function crowdMaterial(pbr, map, nmap, u) {
  const p = { map, vertexColors: true, alphaTest: 0.5, side: THREE.DoubleSide };
  const m = pbr ? new THREE.MeshStandardMaterial(Object.assign(p, { normalMap: nmap || null, roughness: 1, metalness: 0, envMapIntensity: 0.6 })) : new THREE.MeshLambertMaterial(p);
  if (m.normalScale) m.normalScale.set(1, -1);
  m.onBeforeCompile = (sh) => {
    patchVertex(sh, u);
    sh.vertexShader = sh.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\ncrowdPrep();\nobjectNormal = normalize( mat3( crowdM ) * objectNormal );');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vReg;')
      .replace('#include <map_fragment>', '#include <map_fragment>\nif ( vReg > 1.5 ) diffuseColor = vec4( vColor.rgb, 1.0 );') // автомат - цвет вершин без текстуры
      .replace('#include <color_fragment>', 'if ( vReg < 1.5 ) {\n#include <color_fragment>\n}')
      .replace('#include <normal_fragment_maps>', NRM_PACKED + '\n// SKN')
      .replace('#include <roughnessmap_fragment>', ROUGH_PACKED + '\nif ( vReg > 1.5 ) roughnessFactor = 0.42;');
    if (pbr) skinPatchLite(sh); // 9.3: кожа, волосы, металл по классу из альфы атласа; заполняющий и контровой свет
  };
  m.customProgramCacheKey = () => 'crowdReal3' + (pbr ? 'p' : 'l') + (nmap ? 'n' : '');
  return m;
}
function crowdDepth(u) {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  m.onBeforeCompile = (sh) => { patchVertex(sh, u); };
  m.customProgramCacheKey = () => 'crowdDepthR';
  return m;
}

export class Crowd {
  /** kit, opts: { n - сколько людей, pbr, models: [ключи моделей толпы], maps: {ключ: {a, n}}, shadows, near (м до дальней сетки), far } */
  constructor(kit, scene, opts) {
    this.kit = kit; this.n = opts.n; this.near = opts.near || 26; this.far = opts.far || 160;
    this.models = opts.models.slice();
    this.bake = bakeBones(kit, this.models);
    this.meshes = {}; this.list = [];
    const shadows = !!opts.shadows;
    this.models.forEach((md, mi) => {
      const u = { uBones: { value: this.bake.tex }, uCol: { value: mi * BONES.length * 3 } }, S = kit.skel[md];
      const depth = shadows ? crowdDepth(u) : null;
      for (const lod of [0, 1]) {
        const id = md + lod, src = lod === 0 && opts.full && kit.geo[md] ? kit.geo[md] : kit.geo[id]; if (!src) continue; // 9.4: на ПК вблизи - полная сетка
        const geo = crowdGeometry(src, S, ARMED.has(md)), n = this.n;
        const mat = crowdMaterial(opts.pbr, opts.maps[md].a, lod === 0 && opts.pbr ? opts.maps[md].n : null, u);
        const im = new THREE.InstancedMesh(geo, mat, n);
        im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        const at = (name, arr, size, norm) => { const a = new THREE.InstancedBufferAttribute(arr, size, norm); a.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(name, a); return a; };
        im.userData = { anim: at('iAnim', new Float32Array(n * 4), 4), c2: at('iC2', new Uint8Array(n * 4), 4, true), k: 0, md, lod };
        im.frustumCulled = false; im.count = 0; im.visible = false;
        im.castShadow = shadows && lod === 0; im.receiveShadow = !!opts.pbr;
        if (im.castShadow) im.customDepthMaterial = depth;
        im.name = id; scene.add(im); this.meshes[id] = im; this.list.push(im);
      }
    });
    this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._e = new THREE.Euler(0, 0, 0, 'YXZ'); this._v = new THREE.Vector3(); this._s = new THREE.Vector3(1, 1, 1);
    this._fr = new THREE.Frustum(); this._pm = new THREE.Matrix4(); this._sp = new THREE.Sphere(new THREE.Vector3(), 1.3);
  }
  /** Строка кадра клипа во времени t (с) - одинакова у всех моделей */
  row(md, clip, t) {
    const ix = this.bake.index[clip] || this.bake.index.idle;
    let f = t * ix.fps;
    if (ix.loop) { const L = ix.n - 1; f = ((f % L) + L) % L; } else f = Math.min(Math.max(0, f), ix.n - 1);
    return ix.row + Math.floor(f);
  }
  dur(md, clip) { const ix = this.bake.index[clip]; return ix ? ix.dur : 1; }
  begin(cam) {
    for (const im of this.list) im.userData.k = 0;
    this._pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); this._fr.setFromProjectionMatrix(this._pm); this.cam = cam.position;
  }
  /** модель экземпляра: look.mdl, если загружена; иначе первая подходящего пола */
  model(L) {
    if (L.mdl && this.meshes[L.mdl + '0']) return L.mdl;
    const want = L.sx === 'f' ? /^woman/ : /^man/; return this.models.find((k) => want.test(k)) || this.models[0];
  }
  /** p: {x, y, z, yaw, pitch(наклон тела вперёд), look: {sx, mdl, flags}, clip, t, clip2, t2, w2} */
  add(p) {
    const L = p.look, dx = p.x - this.cam.x, dz = p.z - this.cam.z, d2 = dx * dx + dz * dz;
    if (d2 > this.far * this.far) return false;
    this._sp.center.set(p.x, p.y + 0.9, p.z);
    if (!this._fr.intersectsSphere(this._sp)) return false;
    const md = this.model(L), im = this.meshes[md + (d2 < this.near * this.near ? 0 : 1)] || this.meshes[md + '0'], u = im.userData, k = u.k;
    if (k >= this.n) return false;
    u.k++;
    this._e.set(p.pitch || 0, (p.yaw || 0) + Math.PI, p.roll || 0); this._q.setFromEuler(this._e); this._v.set(p.x, p.y, p.z);
    this._m.compose(this._v, this._q, this._s); im.setMatrixAt(k, this._m);
    const a = u.anim.array, o = k * 4;
    a[o] = this.row(md, p.clip, p.t); a[o + 1] = p.w2 > 0 ? this.row(md, p.clip2, p.t2) : a[o]; a[o + 2] = p.w2 > 0 ? p.w2 : 0; a[o + 3] = 0;
    const c2 = u.c2.array; c2[o + 3] = L.flags || 0;
    return true;
  }
  end() {
    for (const im of this.list) {
      const u = im.userData; im.count = u.k;
      if (u.k) { im.instanceMatrix.needsUpdate = true; u.anim.needsUpdate = u.c2.needsUpdate = true; }
      im.visible = u.k > 0;
    }
  }
}
