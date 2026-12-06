// Персонажи: загрузка kit.bin (tools/assets/chars/build.py) - скелеты игры (65 костей UE) и клипы Universal Animation Library 1-2 (CC0).
// Сеток людей в наборе нет (этап 9.2): люди - настоящие модели .glb (models.js), они добавляются в набор через kitAdd.
// Буферы сжаты кодеком meshopt (декодер из three/examples - wasm, ~10 КБ).
import * as THREE from 'three';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { assetLog } from '../core/assetlog.js';
import kitUrl from '../assets/chars/kit.bin?url';


/** Загрузить набор: { skel: {m, f}, geo: {gegich, cop, vasya, crowd_m0, ...}, clips: {m: {idle, walk, ...}, f: {...}}, info } */
export async function loadKit(url) {
  const t0 = performance.now(), u = url || kitUrl;
  const [buf] = await Promise.all([fetch(u).then((r) => { if (!r.ok) { assetLog('анимации', 'kit.bin', 'Quaternius Universal Animation Library, CC0', false, { url: u, note: 'HTTP ' + r.status }); throw new Error('kit ' + r.status); } return r.arrayBuffer(); }), MeshoptDecoder.ready]);
  assetLog('анимации', 'kit.bin (скелет 65 костей и клипы людей)', 'Universal Animation Library 1-2 + скелет Universal Base Characters, Quaternius, CC0 (сжато meshopt)', true, { ms: performance.now() - t0, bytes: buf.byteLength, url: u });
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
  const geo = {}, meta = {}; // сетки людей - из .glb (kitAdd)
  // ---- клипы (повороты int16, таз - смещение от позы покоя UAL; у каждого скелета - своя поза покоя таза)
  const kit = { skel, geo, meta, clips: {}, rawClips: head.clips, muzzle: head.muzzle, info: { bytes: buf.byteLength },
    Q: new Int16Array(get(head.rotBuf).buffer), T: new Float32Array(get(head.pelBuf).buffer) };
  for (const sx in skel) kit.clips[sx] = clipsFor(kit, skel[sx]);
  return kit;
}

/** этап 9.2: клипы для скелета S (имена костей как у скелета игры; повороты - те же, таз - от позы покоя S) */
export function clipsFor(kit, S) {
  const out = {};
  for (const c of kit.rawClips) {
    const times = new Float32Array(c.n); for (let i = 0; i < c.n; i++) times[i] = i / c.fps;
    const dur = (c.n - 1) / c.fps, tracks = [];
    let off = c.ro;
    c.rc.forEach((cnt, b) => {
      const v = new Float32Array(cnt * 4); for (let i = 0; i < cnt * 4; i++) v[i] = kit.Q[off * 4 + i] / 32767;
      tracks.push(new THREE.QuaternionKeyframeTrack(S.names[b] + '.quaternion', cnt > 1 ? times : [0], v)); off += cnt;
    });
    if (c.pel) {
      const [cnt, o2] = c.pel, r = S.t[S.idx.pelvis], v = new Float32Array(cnt * 3);
      for (let i = 0; i < cnt; i++) for (let k = 0; k < 3; k++) v[i * 3 + k] = kit.T[(o2 + i) * 3 + k] + r[k];
      tracks.push(new THREE.VectorKeyframeTrack('pelvis.position', cnt > 1 ? times : [0], v));
    }
    const clip = new THREE.AnimationClip(c.name, dur, tracks);
    clip.userData = { loop: !!c.loop, fps: c.fps, n: c.n, raw: c };
    out[c.name] = clip;
  }
  return out;
}

/** этап 9.2: добавить в набор настоящую модель (models.js): скелет, клипы, геометрии key (герой), key0/key1 (толпа) */
export function kitAdd(kit, key, d) {
  kit.skel[key] = d.skel; kit.clips[key] = clipsFor(kit, d.skel);
  if (d.clipFix) clipFix(kit.clips[key], d.clipFix);
  const put = (id, g) => { if (!g) return; g.userData.sex = key; kit.geo[id] = g; };
  put(key, d.geo.body); put(key + '0', d.geo.lod0); put(key + '1', d.geo.lod1);
}

/** 16.9: заменить дорожки клипов (руки с локтем-петлёй, без рывков - tools/hero16/clips16.py): кадры те же, что у клипа в kit.bin */
export function clipFix(clips, F) {
  for (const name in F.clips) {
    const clip = clips[name], c = F.clips[name]; if (!clip || clip.userData.n !== c.n) continue;
    const times = new Float32Array(c.n); for (let i = 0; i < c.n; i++) times[i] = i / clip.userData.fps;
    c.b.forEach((b, k) => {
      const tn = F.names[b] + '.quaternion', o = (c.o + k * c.n) * 4, v = new Float32Array(c.n * 4);
      for (let i = 0; i < c.n * 4; i++) v[i] = F.q[o + i] / 32767;
      const tr = new THREE.QuaternionKeyframeTrack(tn, times, v), j = clip.tracks.findIndex((t) => t.name === tn);
      if (j >= 0) clip.tracks[j] = tr; else clip.tracks.push(tr);
    });
    clip.userData.fix16 = true;
  }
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
