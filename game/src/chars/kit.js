// Персонажи (этап 4): загрузка kit.bin (tools/assets/chars/build.py) - скелеты, сетки нарядов, прохожие, клипы.
// Этап 9: люди - модели Mixamo (Soldier, Xbot, Michelle из примеров three.js), пересаженные на скелет игры (tools/assets/chars/mixamo.py);
// анимации Universal Animation Library 1 и 2 (CC0).
// Буферы сжаты кодеком meshopt (декодер из three/examples - wasm, ~10 КБ).
import * as THREE from 'three';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { assetLog } from '../core/assetlog.js';
import kitUrl from '../assets/chars/kit.bin?url';

const TEXURLS = import.meta.glob('../assets/chars/*.webp', { eager: true, query: '?url', import: 'default' });
export function texUrl(name) { return TEXURLS['../assets/chars/' + name + '.webp']; }

/** Загрузить набор: { skel: {m, f}, geo: {gegich, cop, vasya, crowd_m0, ...}, clips: {m: {idle, walk, ...}, f: {...}}, info } */
export async function loadKit(url) {
  const t0 = performance.now(), u = url || kitUrl;
  const [buf] = await Promise.all([fetch(u).then((r) => { if (!r.ok) { assetLog('модель', 'kit.bin (люди)', 'Quaternius Universal Base Characters + Animation Library, CC0', false, { url: u, note: 'HTTP ' + r.status }); throw new Error('kit ' + r.status); } return r.arrayBuffer(); }), MeshoptDecoder.ready]);
  assetLog('модель', 'kit.bin (люди: Soldier, Xbot, Michelle на скелете 65 костей, клипы)', 'Mixamo (Adobe) из примеров three.js + Universal Animation Library 1-2 (CC0), сжато meshopt', true, { ms: performance.now() - t0, bytes: buf.byteLength, url: u });
  const dv = new DataView(buf);
  if (dv.getUint32(0, true) !== 0x54494b47) throw new Error('kit: не тот файл'); // 'GKIT'
  const jl = dv.getUint32(8, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 12, jl))), base = 12 + jl, B = head.buffers;
  const cache = {};
  function get(k) {
    if (cache[k]) return cache[k];
    const b = B[k], src = new Uint8Array(buf, base + b.o, b.n), out = new Uint8Array(b.c * b.s);
    if (b.m === 'v') MeshoptDecoder.decodeVertexBuffer(out, b.c, b.s, src);
    else if (b.m === 'i') MeshoptDecoder.decodeIndexBuffer(out, b.c, 4, src);
    else out.set(src);
    return (cache[k] = out);
  }
  const skel = {};
  for (const sx in head.skel) {
    const s = head.skel[sx];
    skel[sx] = { names: s.names, parent: s.parent, t: s.t, r: s.r, ibm: new Float32Array(get(s.ibm).buffer), idx: Object.fromEntries(s.names.map((n, i) => [n, i])) };
  }
  // ---- сетки
  function pn(m, n) {
    const q = new Int16Array(get(m.pos).buffer), nr = new Int8Array(get(m.nrm).buffer), P = new Float32Array(n * 3), N = new Int8Array(n * 3);
    for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { P[i * 3 + k] = (q[i * 4 + k] + 32768) / 65535 * m.sc[k] + m.lo[k]; N[i * 3 + k] = nr[i * 4 + k]; }
    return [P, N];
  }
  function full(m) {
    const [P, N] = pn(m, m.n), sk = get(m.skin), cl = get(m.col), n = m.n;
    const J = new Uint8Array(n * 4), W = new Uint8Array(n * 4), C = new Uint8Array(n * 3), RV = new Uint8Array(n);
    for (let i = 0; i < n; i++) { for (let k = 0; k < 4; k++) { J[i * 4 + k] = sk[i * 8 + k]; W[i * 4 + k] = sk[i * 8 + 4 + k]; } C[i * 3] = cl[i * 4]; C[i * 3 + 1] = cl[i * 4 + 1]; C[i * 3 + 2] = cl[i * 4 + 2]; RV[i] = cl[i * 4 + 3]; }
    return { n, P, N, UV: new Uint16Array(get(m.uv).buffer), J, W, C, RV, I: new Uint32Array(get(m.idx).buffer) };
  }
  function body(sx, pnm) {
    const b = head.bodies[sx], n = b.n, [P, N] = pn(pnm, n), sk = get(b.skin), J = new Uint8Array(n * 4), W = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { J[i * 4 + k] = sk[i * 8 + k]; W[i * 4 + k] = sk[i * 8 + 4 + k]; }
    return { n, P, N, UV: new Uint16Array(get(b.uv).buffer), J, W, C: new Uint8Array(n * 3).fill(255), RV: new Uint8Array(n), I: new Uint32Array(get(b.idx).buffer) };
  }
  function cat(list) {
    const n = list.reduce((s, a) => s + a.n, 0), ni = list.reduce((s, a) => s + a.I.length, 0);
    const o = { n, P: new Float32Array(n * 3), N: new Int8Array(n * 3), UV: new Uint16Array(n * 2), J: new Uint8Array(n * 4), W: new Uint8Array(n * 4), C: new Uint8Array(n * 3), RV: new Uint8Array(n), I: new Uint32Array(ni) };
    let v = 0, t = 0;
    for (const a of list) {
      o.P.set(a.P, v * 3); o.N.set(a.N, v * 3); o.UV.set(a.UV, v * 2); o.J.set(a.J, v * 4); o.W.set(a.W, v * 4); o.C.set(a.C, v * 3); o.RV.set(a.RV, v);
      for (let i = 0; i < a.I.length; i++) o.I[t + i] = a.I[i] + v;
      v += a.n; t += a.I.length;
    }
    return o;
  }
  function geometry(d) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(d.P, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(d.N, 3, true));
    g.setAttribute('uv', new THREE.BufferAttribute(d.UV, 2, true));
    g.setAttribute('skinIndex', new THREE.BufferAttribute(d.J, 4));
    g.setAttribute('skinWeight', new THREE.BufferAttribute(d.W, 4, true));
    g.setAttribute('color', new THREE.BufferAttribute(d.C, 3, true));
    g.setAttribute('aRV', new THREE.BufferAttribute(d.RV, 1)); // область (младшие 4 бита) и вариант (старшие)
    g.setIndex(new THREE.BufferAttribute(d.I, 1));
    g.computeBoundingSphere(); g.computeBoundingBox();
    return g;
  }
  const geo = {}, meta = {};
  for (const id in head.meshes) {
    const m = head.meshes[id];
    geo[id] = geometry(m.body ? cat([body(m.sex, m.body), full(m.extra)]) : full(m));
    geo[id].userData.sex = m.sex; meta[id] = m;
  }
  // ---- клипы (повороты int16, таз - смещение от позы покоя UAL; у каждого пола - своя поза покоя таза)
  const Q = new Int16Array(get(head.rotBuf).buffer), T = new Float32Array(get(head.pelBuf).buffer), clips = {};
  for (const sx in skel) clips[sx] = {}; // этап 9: у моделей Mixamo свои скелеты (sol, xb, mi) - клипы те же, поза покоя таза своя
  for (const c of head.clips) {
    const times = new Float32Array(c.n); for (let i = 0; i < c.n; i++) times[i] = i / c.fps;
    const dur = (c.n - 1) / c.fps;
    for (const sx in skel) {
      const S = skel[sx], tracks = [];
      let off = c.ro;
      c.rc.forEach((cnt, b) => {
        const v = new Float32Array(cnt * 4); for (let i = 0; i < cnt * 4; i++) v[i] = Q[off * 4 + i] / 32767;
        tracks.push(new THREE.QuaternionKeyframeTrack(S.names[b] + '.quaternion', cnt > 1 ? times : [0], v)); off += cnt;
      });
      if (c.pel) {
        const [cnt, off] = c.pel, r = S.t[S.idx.pelvis], v = new Float32Array(cnt * 3);
        for (let i = 0; i < cnt; i++) for (let k = 0; k < 3; k++) v[i * 3 + k] = T[(off + i) * 3 + k] + r[k];
        tracks.push(new THREE.VectorKeyframeTrack('pelvis.position', cnt > 1 ? times : [0], v));
      }
      const clip = new THREE.AnimationClip(c.name, dur, tracks);
      clip.userData = { loop: !!c.loop, fps: c.fps, n: c.n, raw: c };
      clips[sx][c.name] = clip;
    }
  }
  return { skel, geo, meta, clips, rawClips: head.clips, muzzle: head.muzzle, mix: head.mix || {}, info: { bytes: buf.byteLength } };
}

/** Кости по скелету набора: [корень, кости[]] - корень добавляется в объект персонажа */
export function makeBones(S) {
  const bones = S.names.map((n, i) => { const b = new THREE.Bone(); b.name = n; b.position.fromArray(S.t[i]); b.quaternion.fromArray(S.r[i]); return b; });
  S.parent.forEach((p, i) => { if (p >= 0) bones[p].add(bones[i]); });
  return bones;
}
export function makeSkeleton(S, bones) {
  const inv = S.names.map((n, i) => new THREE.Matrix4().fromArray(S.ibm, i * 16));
  return new THREE.Skeleton(bones, inv);
}
