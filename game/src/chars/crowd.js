// Толпа (этап 4): прохожие и бандиты - InstancedMesh, анимация запечена в текстуру костей.
// Каждый кадр - один вызов отрисовки на сетку (мужчины/женщины x ближние/дальние), тень - только у ближних.
// Пальцы и «листовые» кости слиты с кистью/стопой: 23 кости, матрица кости - 3 текселя RGBA16F в строке кадра.
// У экземпляра: матрица, кадр текущего клипа и прошлого (плавный переход), цвета верха, низа, обуви и волос,
// тон кожи, вариант причёски, флаги (1 - автомат, 2 - шапка, 4 - балаклава и перчатки).
import * as THREE from 'three';

const BONES = ['root', 'pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'Head', 'clavicle_l', 'upperarm_l', 'lowerarm_l', 'hand_l',
  'clavicle_r', 'upperarm_r', 'lowerarm_r', 'hand_r', 'thigh_l', 'calf_l', 'foot_l', 'ball_l', 'thigh_r', 'calf_r', 'foot_r', 'ball_r'];
export const CROWD_CLIPS = ['walk', 'jog', 'sprint', 'idle', 'phone', 'talk', 'look', 'airfall', 'impact', 'death', 'getup', 'scared', 'dance', 'aim', 'shoot', 'knock', 'no', 'cheer',
  'jab', 'cross', 'kick', 'crouch', 'hithead', 'death2']; // этап 8: ближний бой, укрытие, попадание в голову, вторая смерть
export const FLAG = { gun: 1, hat: 2, mask: 4 };

function compactIndex(S) {
  // имя кости -> номер в BONES (пальцы -> кисть, «листья» -> родитель)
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

/** Копия геометрии с суставами в нумерации толпы (веса одинаковых костей складываются) */
function crowdGeometry(geo, S) {
  const map = compactIndex(S), g = new THREE.BufferGeometry(), J = geo.attributes.skinIndex.array, W = geo.attributes.skinWeight.array, n = J.length / 4;
  for (const k of ['position', 'normal', 'uv', 'color', 'aRV']) g.setAttribute(k, geo.attributes[k]); // общие с набором, без копий
  g.setIndex(geo.index); g.boundingSphere = geo.boundingSphere;
  const J2 = new Uint8Array(n * 4), W2 = new Uint8Array(n * 4);
  for (let v = 0; v < n; v++) {
    const acc = new Map();
    for (let k = 0; k < 4; k++) { const w = W[v * 4 + k]; if (!w) continue; const b = map[J[v * 4 + k]]; acc.set(b, (acc.get(b) || 0) + w); }
    const list = [...acc.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4);
    let s = 0; list.forEach(([, w]) => (s += w));
    list.forEach(([b, w], k) => { J2[v * 4 + k] = b; W2[v * 4 + k] = Math.round(w / s * 255); });
    let t = 0; for (let k = 0; k < 4; k++) t += W2[v * 4 + k]; W2[v * 4] += 255 - t;
  }
  g.setAttribute('skinIndex', new THREE.BufferAttribute(J2, 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(W2, 4, true));
  return g;
}

/** Текстура костей: строки - кадры клипов CROWD_CLIPS для мужчины и женщины подряд */
export const MODELS = ['sol', 'xb', 'mi']; // этап 9: Soldier, Xbot, Michelle (у каждой свой скелет - своя часть текстуры костей)
function bakeBones(kit) {
  const rows = [], index = {};
  let total = 0;
  for (const sx of MODELS) index[sx] = {};
  for (const sx of MODELS) for (const c of CROWD_CLIPS) { const cl = kit.clips[sx][c]; if (!cl) continue; index[sx][c] = { row: total, n: cl.userData.n, fps: cl.userData.fps, loop: cl.userData.loop, dur: cl.duration }; total += cl.userData.n; }
  const W = BONES.length * 3, data = new Uint16Array(W * total * 4), toHalf = THREE.DataUtils.toHalfFloat;
  // без AnimationMixer: ключи клипов стоят ровно на кадрах (или один ключ на весь клип) - берём значения напрямую
  const q = new THREE.Quaternion(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), tmp = new THREE.Matrix4();
  for (const sx of MODELS) {
    const S = kit.skel[sx], bi = BONES.map((n) => S.idx[n]), par = BONES.map((n) => BONES.indexOf(S.names[S.parent[S.idx[n]]]));
    const inv = bi.map((i) => new THREE.Matrix4().fromArray(S.ibm, i * 16)), world = BONES.map(() => new THREE.Matrix4()), local = new THREE.Matrix4();
    for (const c of CROWD_CLIPS) {
      const ix = index[sx][c]; if (!ix) continue;
      const tr = {}; kit.clips[sx][c].tracks.forEach((t) => { tr[t.name] = t; });
      for (let f = 0; f < ix.n; f++) {
        const row = ix.row + f;
        for (let k = 0; k < BONES.length; k++) {
          const b = bi[k], nm = S.names[b], rt = tr[nm + '.quaternion'], pt = tr[nm + '.position'];
          if (rt) { const o = (rt.times.length > 1 ? Math.min(f, rt.times.length - 1) : 0) * 4; q.set(rt.values[o], rt.values[o + 1], rt.values[o + 2], rt.values[o + 3]).normalize(); } else q.fromArray(S.r[b]);
          if (pt) { const o = (pt.times.length > 1 ? Math.min(f, pt.times.length - 1) : 0) * 3; v.set(pt.values[o], pt.values[o + 1], pt.values[o + 2]); } else v.fromArray(S.t[b]);
          local.compose(v, q, one);
          if (par[k] >= 0) world[k].multiplyMatrices(world[par[k]], local); else world[k].copy(local);
          tmp.multiplyMatrices(world[k], inv[k]); const e = tmp.elements, o = (row * W + k * 3) * 4;
          for (let r = 0; r < 3; r++) { data[o + r * 4] = toHalf(e[r]); data[o + r * 4 + 1] = toHalf(e[4 + r]); data[o + r * 4 + 2] = toHalf(e[8 + r]); data[o + r * 4 + 3] = toHalf(e[12 + r]); }
        }
      }
    }
  }
  const tex = new THREE.DataTexture(data, W, total, THREE.RGBAFormat, THREE.HalfFloatType);
  tex.minFilter = tex.magFilter = THREE.NearestFilter; tex.generateMipmaps = false; tex.needsUpdate = true;
  return { tex, index, rows: total };
}

const VERT_PARS = `
uniform highp sampler2D uBones;
attribute vec4 skinIndex;
attribute vec4 skinWeight;
attribute float aRV;
attribute vec4 iAnim;
attribute vec4 iC0;
attribute vec4 iC1;
attribute vec4 iC2;
attribute vec4 iC3;
varying float vReg;
varying vec4 vC0;
varying vec4 vC1;
varying vec4 vC2;
varying vec4 vC3;
mat4 crowdM = mat4( 1.0 );
bool cShow = true, cDone = false;
mat4 crowdBone( float row, float b ) {
  int x = int( b + 0.5 ) * 3; int y = int( row + 0.5 );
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
  float cVar = floor( aRV / 16.0 + 0.01 ), cIVar = floor( iC1.a * 255.0 + 0.5 ), cFl = floor( iC2.a * 255.0 + 0.5 );
  cShow = cVar < 0.5 || abs( cVar - cIVar ) < 0.5 || ( cVar > 14.5 && mod( cFl, 2.0 ) > 0.5 ) || ( abs( cVar - HATVAR ) < 0.5 && mod( floor( cFl / 2.0 ), 2.0 ) > 0.5 );
}
`;

function patchVertex(sh, hatVar) {
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n#define HATVAR ' + hatVar.toFixed(1) + '\n' + VERT_PARS)
    .replace('#include <begin_vertex>', '#include <begin_vertex>\ncrowdPrep();\ntransformed = cShow ? ( crowdM * vec4( transformed, 1.0 ) ).xyz : vec3( 0.0 );\nvReg = mod( aRV, 16.0 ); vC0 = iC0; vC1 = iC1; vC2 = iC2; vC3 = iC3;');
}

const FRAG = `
uniform sampler2D uRegion;
varying float vReg;
varying vec4 vC0;
varying vec4 vC1;
varying vec4 vC2;
varying vec4 vC3;
`;
// этап 9: Xbot - поверхность в цвет одежды (верх выше пояса, низ ниже), суставы тёмные; Soldier - камуфляж с оттенком
// (ППС - синий, ОМОН - чёрный, бандит - тёмный); Michelle - своя текстура; область 2 (автомат) - цвет вершин без текстуры
const FRAG_MIX = `
{
  vec3 cTop = pow( vC0.rgb, vec3( 2.2 ) ), cBot = pow( vC1.rgb, vec3( 2.2 ) );
  float isUp = step( 0.98, vMY );
  if ( vReg > 1.5 ) diffuseColor.rgb = vColor.rgb;
  else if ( MIXK == 1 ) { // Xbot
    vec3 cl = mix( cBot, cTop, isUp ) * 1.25 + 0.015;
    diffuseColor.rgb = vReg < 0.5 ? cl * ( 0.85 + 0.15 * diffuseColor.r ) : vec3( 0.03, 0.03, 0.032 );
  } else if ( MIXK == 0 ) { // Soldier
    vec3 tc = mix( cBot, cTop, isUp ); float l = dot( diffuseColor.rgb, vec3( 0.3, 0.59, 0.11 ) );
    diffuseColor.rgb = mix( diffuseColor.rgb, l * tc * 3.2 + tc * 0.25, 0.62 );
  }
}
`;
const FRAG_TINT = `
{
  float cFl = floor( vC2.a * 255.0 + 0.5 ); bool mask = mod( floor( cFl / 4.0 ), 2.0 ) > 0.5;
  vec3 cTop = pow( vC0.rgb, vec3( 2.2 ) ), cBot = pow( vC1.rgb, vec3( 2.2 ) ), cShoe = pow( vC2.rgb, vec3( 2.2 ) ), cHair = pow( vC3.rgb, vec3( 2.2 ) );
  vec3 skin = mask ? vec3( 0.0025 ) : mix( vec3( 1.0 ), vec3( 0.36, 0.22, 0.13 ), vC0.a );
  vec3 tint = vec3( 1.0 );
  if ( vReg < 0.5 ) {
    float code = texture2D( uRegion, vMapUv ).r;
    tint = code < 0.125 ? skin : code < 0.375 ? cTop : code < 0.625 ? cBot : code < 0.875 ? cShoe : skin;
  } else if ( vReg < 1.5 ) tint = cHair;
  else if ( vReg > 2.5 ) tint = cBot * 1.3;
  diffuseColor.rgb *= tint;
}
`;
const NRM = `
#ifdef USE_NORMALMAP_TANGENTSPACE
	vec4 nrT = texture2D( normalMap, vNormalMapUv );
	vec3 mapN = vec3( nrT.xy * 2.0 - 1.0, 0.0 );
	mapN.z = sqrt( saturate( 1.0 - dot( mapN.xy, mapN.xy ) ) );
	mapN.xy *= normalScale;
	normal = normalize( tbn * mapN );
#endif
`;

function mixCrowdMaterial(pbr, map, nmap, bones, kind) {
  const p = { map, vertexColors: true };
  const m = pbr ? new THREE.MeshStandardMaterial(Object.assign(p, { normalMap: nmap || null, roughness: 1, metalness: 0, envMapIntensity: 0.5 })) : new THREE.MeshLambertMaterial(p);
  const K = kind === 'xb' ? 1 : kind === 'sol' ? 0 : 2;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uBones = { value: bones };
    patchVertex(sh, 99);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vMY;').replace('vReg = mod( aRV, 16.0 );', 'vReg = mod( aRV, 16.0 ); vMY = position.y;')
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\ncrowdPrep();\nobjectNormal = normalize( mat3( crowdM ) * objectNormal );');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n#define MIXK ' + K + '\nvarying float vMY;\n' + FRAG)
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + FRAG_MIX)
      .replace('#include <normal_fragment_maps>', NRM)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n#ifdef USE_NORMALMAP_TANGENTSPACE\nroughnessFactor = texture2D( normalMap, vNormalMapUv ).b;\n#endif\nif ( MIXK == 1 ) roughnessFactor = vReg < 0.5 ? 0.62 : 0.4;');
  };
  m.customProgramCacheKey = () => 'crowdMix' + K + (pbr ? 'p' : 'l') + (nmap ? 'n' : '');
  return m;
}
function crowdMaterial(pbr, map, region, nmap, bones, hatVar) {
  const p = { map, vertexColors: true };
  const m = pbr ? new THREE.MeshStandardMaterial(Object.assign(p, { normalMap: nmap || null, roughness: 1, metalness: 0, envMapIntensity: 0.5 })) : new THREE.MeshLambertMaterial(p);
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uBones = { value: bones }; sh.uniforms.uRegion = { value: region };
    patchVertex(sh, hatVar);
    sh.vertexShader = sh.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\ncrowdPrep();\nobjectNormal = normalize( mat3( crowdM ) * objectNormal );');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + FRAG)
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + FRAG_TINT)
      .replace('#include <normal_fragment_maps>', NRM)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n#ifdef USE_NORMALMAP_TANGENTSPACE\nroughnessFactor = texture2D( normalMap, vNormalMapUv ).b;\n#endif');
  };
  m.customProgramCacheKey = () => 'crowd' + (pbr ? 'p' : 'l') + (nmap ? 'n' : '') + hatVar;
  return m;
}
function crowdDepth(bones, hatVar) {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  m.onBeforeCompile = (sh) => { sh.uniforms.uBones = { value: bones }; patchVertex(sh, hatVar); };
  m.customProgramCacheKey = () => 'crowdDepth' + hatVar;
  return m;
}

export class Crowd {
  /** kit, opts: { n - сколько людей, pbr, maps: {m: {a, r}, f: {a, r}}, nmaps: {m, f}, shadows, near (м до дальней сетки), far } */
  constructor(kit, scene, opts) {
    this.kit = kit; this.n = opts.n; this.near = opts.near || 26; this.far = opts.far || 160;
    this.bake = bakeBones(kit);
    this.meshes = {}; this.list = [];
    const shadows = !!opts.shadows;
    for (const sx of MODELS) {
      const hatVar = 99;
      for (const lod of [0, 1]) {
        const id = sx + lod, S = kit.skel[sx], geo = crowdGeometry(kit.geo[id], S), n = this.n;
        const mat = mixCrowdMaterial(opts.pbr, opts.maps[sx].a, lod === 0 && opts.pbr ? opts.maps[sx].n : null, this.bake.tex, sx);
        const im = new THREE.InstancedMesh(geo, mat, n);
        im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        const at = (name, arr, size, norm) => { const a = new THREE.InstancedBufferAttribute(arr, size, norm); a.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(name, a); return a; };
        im.userData = { anim: at('iAnim', new Float32Array(n * 4), 4), c0: at('iC0', new Uint8Array(n * 4), 4, true), c1: at('iC1', new Uint8Array(n * 4), 4, true), c2: at('iC2', new Uint8Array(n * 4), 4, true), c3: at('iC3', new Uint8Array(n * 4), 4, true), k: 0, sx, lod };
        im.frustumCulled = false; im.count = 0;
        im.castShadow = shadows && lod === 0; im.receiveShadow = !!opts.pbr;
        if (im.castShadow) im.customDepthMaterial = crowdDepth(this.bake.tex, hatVar);
        im.name = id; scene.add(im); this.meshes[id] = im; this.list.push(im);
      }
    }
    this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._e = new THREE.Euler(0, 0, 0, 'YXZ'); this._v = new THREE.Vector3(); this._s = new THREE.Vector3(1, 1, 1);
    this._fr = new THREE.Frustum(); this._pm = new THREE.Matrix4(); this._sp = new THREE.Sphere(new THREE.Vector3(), 1.3);
  }
  /** Строка кадра клипа во времени t (с) */
  row(sx, clip, t) {
    const B = this.bake.index[sx] || this.bake.index[sx === 'f' ? 'mi' : 'xb'], ix = B[clip] || B.idle;
    let f = t * ix.fps;
    if (ix.loop) { const L = ix.n - 1; f = ((f % L) + L) % L; } else f = Math.min(Math.max(0, f), ix.n - 1);
    return ix.row + Math.floor(f);
  }
  dur(sx, clip) { const B = this.bake.index[sx] || this.bake.index[sx === 'f' ? 'mi' : 'xb'], ix = B[clip]; return ix ? ix.dur : 1; }
  begin(cam) {
    for (const im of this.list) im.userData.k = 0;
    this._pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); this._fr.setFromProjectionMatrix(this._pm); this.cam = cam.position;
  }
  /** p: {x, y, z, yaw, pitch(наклон тела вперёд), look: {sx, top, bot, shoe, hair (0xRRGGBB), skin 0..1, style, flags}, clip, t, clip2, t2, w2} */
  add(p) {
    const L = p.look, dx = p.x - this.cam.x, dz = p.z - this.cam.z, d2 = dx * dx + dz * dz;
    if (d2 > this.far * this.far) return false;
    this._sp.center.set(p.x, p.y + 0.9, p.z);
    if (!this._fr.intersectsSphere(this._sp)) return false;
    const md = L.mdl || (L.sx === 'f' ? 'mi' : 'xb'), im = this.meshes[md + (d2 < this.near * this.near ? 0 : 1)], u = im.userData, k = u.k;
    if (k >= this.n) return false;
    u.k++;
    this._e.set(p.pitch || 0, (p.yaw || 0) + Math.PI, p.roll || 0); this._q.setFromEuler(this._e); this._v.set(p.x, p.y, p.z);
    this._m.compose(this._v, this._q, this._s); im.setMatrixAt(k, this._m);
    const a = u.anim.array, o = k * 4;
    a[o] = this.row(md, p.clip, p.t); a[o + 1] = p.w2 > 0 ? this.row(md, p.clip2, p.t2) : a[o]; a[o + 2] = p.w2 > 0 ? p.w2 : 0; a[o + 3] = 0;
    const put = (arr, hex, al) => { arr[o] = (hex >> 16) & 255; arr[o + 1] = (hex >> 8) & 255; arr[o + 2] = hex & 255; arr[o + 3] = al; };
    put(u.c0.array, L.top, Math.round((L.skin || 0) * 255)); put(u.c1.array, L.bot, L.style || 1);
    put(u.c2.array, L.shoe, L.flags || 0); put(u.c3.array, L.hair, 0);
    return true;
  }
  end() {
    for (const im of this.list) {
      const u = im.userData; im.count = u.k;
      if (u.k) { im.instanceMatrix.needsUpdate = true; u.anim.needsUpdate = u.c0.needsUpdate = u.c1.needsUpdate = u.c2.needsUpdate = u.c3.needsUpdate = true; }
      im.visible = u.k > 0;
    }
  }
}
