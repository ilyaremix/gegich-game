// Этап 16: витрина новых моделей героя (models.html). В игру не входит: игра (index.html) её не грузит.
// Вариант 1 - Quaternius Universal Base Characters (CC0), вариант 2 - MakeHuman (CC0), для сравнения - старая модель (MetaHuman, как в игре).
// Новые модели: скелет игры + кости-скрутки и помощник плеча (twist16.js), скиннинг двойными кватернионами (dqskin.js),
// анимации - клипы Universal Animation Library (kit.bin) и свои позы (models16/poses.json, tools/assets/hero16/poses.py).
// Адрес: #m=ubc|mh|old|all &anim=idle &t=0.5 &speed=1 &pause=1 &view=front|back|left|right|34|top &close=shoulder_r|elbow_l|...
//        &dq=0 (обычный скиннинг) &tw=0 (без скруток) &clean=1 (без панелей - для снимков)
// Для проверок: window.__M - {ready, set(opts), step(dt), metrics(), jitter(clip), models}
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { bakeEnv } from '../src/render/env.js';
import { loadKit, clipsFor, kitAdd, makeBones, makeSkeleton } from '../src/chars/kit.js';
import { loadModels, peopleDir, PEOPLE_PC } from '../src/chars/models.js';
import { realMat } from '../src/chars/mats.js';
import { skinDetail } from '../src/chars/skin.js';
import { weaponGeo } from '../src/chars/weapons.js';
import { rifleGeo } from '../src/chars/rifle.js';
import { dqPatch, DQ, skinCPU, attrF, dqWeights } from '../src/chars/dqskin.js';
import { Twist } from '../src/chars/twist16.js';

const $ = (id) => document.getElementById(id);
const P = Object.fromEntries(location.hash.slice(1).split('&').filter(Boolean).map((s) => s.split('=')));
const R2D = 180 / Math.PI;
if (P.clean) document.body.classList.add('clean');

// ---------- сцена (дневной свет, как стенд поз) ----------
const R = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true, preserveDrawingBuffer: !!P.clean });
R.setPixelRatio(P.clean ? 1 : Math.min(2, devicePixelRatio)); R.setSize(innerWidth, innerHeight, false);
R.outputColorSpace = THREE.SRGBColorSpace; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.0; R.shadowMap.enabled = true;
R.shadowMap.type = THREE.PCFSoftShadowMap;
const sc = new THREE.Scene(); sc.background = new THREE.Color('#3a3f4a');
sc.environment = bakeEnv(R, { top: '#5d86c7', mid: '#cfd8e6', bot: '#565a62', glow: '#ffffff', lights: 0, lightK: 1, city: { n: 30, lit: 0, k: 1 }, seed: 7 });
sc.environmentIntensity = 0.9;
sc.add(new THREE.HemisphereLight('#dfe8ff', '#4a4038', 1.1));
const sun = new THREE.DirectionalLight('#fff4e0', 2.4); sun.position.set(-3, 8, 5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -3, right: 3, top: 3, bottom: -1, near: 1, far: 30 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02; sc.add(sun);
const fill = new THREE.DirectionalLight('#c8d4ff', 0.8); fill.position.set(4, 3, -3); sc.add(fill);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshStandardMaterial({ color: '#5a5d66', roughness: 0.85 }));
floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; sc.add(floor);
const grid = new THREE.GridHelper(6, 12, '#888', '#6a6d76'); grid.position.y = 0.002; sc.add(grid);
const cam = new THREE.PerspectiveCamera(30, innerWidth / innerHeight, 0.03, 100);
const ctl = new OrbitControls(cam, R.domElement); ctl.target.set(0, 1.0, 0); ctl.enableDamping = !P.clean;
addEventListener('resize', () => { R.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); });

// ---------- загрузка ----------
const MODELS = {}; const ORDER = ['ubc', 'mh', 'old'];
const LABEL = { ubc: 'Вариант 1 - Quaternius UBC', mh: 'Вариант 2 - MakeHuman', old: 'Старая модель (MetaHuman, как в игре)' };
const kit = await loadKit();
const loader = new GLTFLoader();
let POSES = {};
try { POSES = await fetch('./models16/poses.json').then((r) => (r.ok ? r.json() : {})); } catch (e) { POSES = {}; }
const gunMat = new THREE.MeshStandardMaterial({ color: '#2b2d31', metalness: 0.55, roughness: 0.42 });
const gunMatW = new THREE.MeshStandardMaterial({ color: '#5a3a22', metalness: 0.05, roughness: 0.6 });

function skelOf(bones) {
  const names = bones.map((b) => b.name), idx = Object.fromEntries(names.map((n, i) => [n, i]));
  return { names, idx, parent: bones.map((b) => (b.parent && b.parent.isBone ? idx[b.parent.name] : -1)), t: bones.map((b) => b.position.toArray()), r: bones.map((b) => b.quaternion.toArray()) };
}
/** свои позы (poses.py): {имя: {fps, n, loop, q: {кость: [x,y,z,w,...]}, p: [x,y,z,...]}} -> клипы three */
function poseClips(key) {
  const out = {}, src = POSES[key] || {};
  for (const name in src.clips || {}) {
    const c = src.clips[name], times = Array.from({ length: c.n }, (_, i) => i / c.fps), tracks = [];
    for (const b in c.q) tracks.push(new THREE.QuaternionKeyframeTrack(b + '.quaternion', c.q[b].length > 4 ? times : [0], c.q[b]));
    if (c.p) tracks.push(new THREE.VectorKeyframeTrack('pelvis.position', c.p.length > 3 ? times : [0], c.p));
    const clip = new THREE.AnimationClip(name, (c.n - 1) / c.fps, tracks); clip.userData = { loop: !!c.loop, gun: c.gun, own: true };
    out[name] = clip;
  }
  return out;
}

/** волосы, брови, ресницы: срез по шуму экрана (как пряди в игре, mats.js HAIR_DITHER) - мягкий край без сортировки прозрачного */
function hairPatch(mt) {
  mt.side = THREE.DoubleSide; mt.alphaTest = 0; mt.transparent = false;
  mt.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <alphatest_fragment>',
      '{ float hn = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) ); if ( diffuseColor.a < hn * 0.85 + 0.08 ) discard; }');
  };
  mt.customProgramCacheKey = () => 'hair16';
}
/** 16: у исходных клипов UAL есть рывки: у удара на 1 кадр кость поворачивается на 60-95° (Melee_Hook, Punch_Jab), у бега
 *  первый кадр не совпадает с петлёй (Jog_Fwd_Loop: голень 61° за кадр). Чистка: шаг больше 26° за кадр (30 к/с), или больше 18°
 *  и втрое больше обычного шага клипа, или резкая смена скорости (> 18°) - кадры вокруг сглаживаются [1 2 1] по соседям (до 6 проходов);
 *  у петли первый кадр-выброс заменяется последним. Удар остаётся быстрым, но без рывка в один кадр. */
const CLEAN = {};
function cleanClips(clips) {
  for (const k in clips) {
    const c = clips[k]; if (c.userData.own || c.userData.clean) continue; c.userData.clean = true; let fixed = 0;
    for (const tr of c.tracks) {
      if (!(tr instanceof THREE.QuaternionKeyframeTrack) || tr.times.length < 5) continue;
      const v = tr.values, n = tr.times.length, q = (i) => new THREE.Quaternion().fromArray(v, i * 4), ang = (i, j) => q(i).angleTo(q(j)) * R2D;
      const steps = []; for (let i = 1; i < n; i++) steps.push(ang(i - 1, i)); const med = steps.slice().sort((a, b) => a - b)[n >> 1] || 1;
      if (c.userData.loop && steps[0] > 20 && steps[0] > 3 * med && ang(n - 1, 1) < steps[0] * 0.6) { q(n - 1).toArray(v, 0); fixed++; }
      for (let pass = 0; pass < 6; pass++) {
        const bad = []; let pa = 0;
        for (let i = 1; i < n; i++) { const a = ang(i - 1, i), fps = (n - 1) / c.duration, a30 = a * fps / 30; if ((a30 > 26) || (a30 > 18 && a > 3 * med) || (i > 1 && Math.abs(a - pa) * fps / 30 > 18)) bad.push(i); pa = a; }
        if (!bad.length) break;
        const old = Float32Array.from(v);
        const sm = new Set(); for (const i of bad) for (const j of [i - 2, i - 1, i, i + 1]) if (j > 0 && j < n - 1) sm.add(j);
        for (const j of sm) { const a = new THREE.Quaternion().fromArray(old, (j - 1) * 4), b = new THREE.Quaternion().fromArray(old, j * 4), d = new THREE.Quaternion().fromArray(old, (j + 1) * 4);
          const m = a.clone().slerp(d, 0.5); b.slerp(m, 0.5).normalize().toArray(v, j * 4); fixed++; }
      }
    }
    CLEAN[k] = (CLEAN[k] || 0) + fixed;
  }
  return clips;
}
async function loadNew(key) {
  const g = await loader.loadAsync('./models16/' + key + '.glb');
  const meshes = []; g.scene.traverse((o) => { if (o.isSkinnedMesh) meshes.push(o); });
  const bones = meshes[0].skeleton.bones, S = skelOf(bones);
  for (const m of meshes) {
    m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true; dqWeights(m.geometry, bones);
    const mt = m.material; dqPatch(mt);
    const hair = mt.alphaTest > 0; if (hair) hairPatch(mt);
    m.customDepthMaterial = dqPatch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: hair ? mt.map : null, alphaTest: hair ? 0.45 : 0 }));
  }
  const ex = g.parser.json.extras || {};
  const clips = Object.assign(cleanClips(clipsFor(kit, S)), poseClips(key));
  return { key, root: g.scene, meshes, body: meshes[0], skel: meshes[0].skeleton, bones: Object.fromEntries(bones.map((b) => [b.name, b])), S, clips, twist: new Twist(meshes[0]), ex,
    tris: meshes.reduce((s, m) => s + m.geometry.index.count / 3, 0), mats: meshes.length, gun: POSES[key] && POSES[key].gun };
}
async function loadOld() {
  peopleDir(PEOPLE_PC); skinDetail(R, 2048);
  let d = null; await loadModels(['gegich'], (k, dd) => { kitAdd(kit, 'gegich', dd); d = dd; });
  if (!d) throw new Error('старая модель не загрузилась');
  const S = kit.skel.gegich, bones = makeBones(S), skel = makeSkeleton(S, bones);
  const root = new THREE.Group(); root.add(bones[0]);
  const mesh = new THREE.SkinnedMesh(kit.geo.gegich, realMat(true, d.map, d.nmap)); mesh.bind(skel, new THREE.Matrix4());
  mesh.frustumCulled = false; mesh.castShadow = true; root.add(mesh);
  const clips = Object.assign(cleanClips(clipsFor(kit, S)), poseClips('old'));
  return { key: 'old', root, meshes: [mesh], body: mesh, skel, bones: Object.fromEntries(bones.map((b) => [b.name, b])), S: Object.assign({}, S), clips, twist: { update() {}, ok: false, k: {} }, ex: {},
    tris: mesh.geometry.index.count / 3, mats: 1, gun: POSES.old && POSES.old.gun };
}
for (const k of ORDER) {
  try { MODELS[k] = k === 'old' ? await loadOld() : await loadNew(k); }
  catch (e) { console.error('модель', k, e); }
}
$('load').remove();

// ---------- оружие в правой кисти (матрица держателя - своя у каждой модели, poses.py) ----------
const GUN_LOCAL0 = [-1, 0, 0, -0.02, 0, 0, 1, 0.02, 0, 1, 0, 0.042, 0, 0, 0, 1];
function addGuns(M) {
  M.guns = {};
  for (const id of ['ak', 'deagle']) {
    const h = new THREE.Group(); h.matrixAutoUpdate = false; h.matrix.set(...((M.gun && M.gun[id]) || GUN_LOCAL0)); h.visible = false;
    const m = new THREE.Mesh(id === 'ak' ? rifleGeo(true) : weaponGeo('deagle'), gunMat); m.castShadow = true; h.add(m);
    M.bones.hand_r.add(h); M.guns[id] = h;
  }
}
for (const k in MODELS) { addGuns(MODELS[k]); MODELS[k].mixer = new THREE.AnimationMixer(MODELS[k].root); sc.add(MODELS[k].root); }

// ---------- анимации ----------
const ANIMS = [
  ['idle', 'Стойка'], ['walk', 'Ходьба'], ['jog', 'Бег'], ['sprint', 'Спринт'], ['aim', 'Прицел (UAL)'], ['shoot', 'Выстрел'], ['reload', 'Перезарядка'],
  ['guard', 'Стойка боксёра'], ['jab', 'Удар: джеб'], ['cross', 'Удар: кросс'], ['hook', 'Удар: хук'], ['upper', 'Удар: апперкот'],
  ['arm180', 'Поворот плеча 180°'], ['twist90', 'Скрутка предплечья ±90°'], ['seq_ak', 'Стойка -> прицел -> стойка (автомат)'], ['seq_pistol', 'Стойка -> пистолет -> стойка'],
];
const POSEL = [['p_forward', 'Руки вперёд'], ['p_cross', 'Руки через грудь'], ['p_up', 'Руки вверх'], ['p_back', 'Руки за спину'],
  ['ak_ready', 'Автомат наготове'], ['ak_aim', 'Автомат в прицеле'], ['pistol_ready', 'Пистолет двумя руками'], ['pistol_aim', 'Пистолет в прицеле'], ['bind', 'Поза привязки (без анимации)']];
const SEQ = { seq_ak: [['idle', 1.2], ['ak_ready', 1.6], ['ak_aim', 1.6], ['ak_ready', 1.0], ['idle', 1.2]], seq_pistol: [['idle', 1.2], ['pistol_ready', 1.6], ['pistol_aim', 1.6], ['idle', 1.2]] };
const ST = { m: P.m || 'mh', anim: P.anim || 'idle', speed: Number(P.speed || 1), pause: !!P.pause, t: 0, seq: null, close: P.close || null };
function shown() { return ST.m === 'all' ? ORDER.filter((k) => MODELS[k]) : [ST.m].filter((k) => MODELS[k]); }
function layout() {
  const L = shown();
  for (const k in MODELS) MODELS[k].root.visible = L.includes(k);
  L.forEach((k, i) => { MODELS[k].root.position.set((i - (L.length - 1) / 2) * 1.9, 0, 0); });
  $('label').textContent = L.length > 1 ? 'Слева направо: вариант 1 (UBC), вариант 2 (MakeHuman), старая модель' : LABEL[L[0]];
}
function clipOf(M, name) { return M.clips[name] || null; }
function gunFor(name) { return /^ak/.test(name) ? 'ak' : /^pistol/.test(name) ? 'deagle' : null; }
function playOn(M, name, fade) {
  const clip = clipOf(M, name);
  for (const id in M.guns) M.guns[id].visible = gunFor(name) === id;
  if (name === 'bind' || !clip) { M.mixer.stopAllAction(); M.cur = null; restBind(M); return; }
  const a = M.mixer.clipAction(clip); a.reset(); a.setLoop(clip.userData.loop || clip.userData.own ? THREE.LoopRepeat : THREE.LoopOnce, Infinity); a.clampWhenFinished = true;
  if (M.cur && M.cur !== a && fade) { a.play(); M.cur.crossFadeTo(a, fade, false); } else { M.mixer.stopAllAction(); a.play(); if (M.twist.reset) M.twist.reset(); }
  M.cur = a;
}
/** поза привязки: кости так, чтобы деформация была нулевой (для новых - своя A/T-поза модели) */
function restBind(M) {
  const sk = M.skel; M.root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4();
  for (const b of sk.bones) {
    const i = sk.bones.indexOf(b); const W = inv.copy(sk.boneInverses[i]).invert().premultiply(M.root.matrixWorld);
    const pw = b.parent.matrixWorld.clone().invert(); const L = pw.multiply(W); L.decompose(b.position, b.quaternion, b.scale); b.updateMatrixWorld(true);
  }
}
function play(name) {
  ST.anim = name; ST.t = 0; ST.seq = SEQ[name] ? { list: SEQ[name], i: 0, t: 0 } : null;
  for (const k in MODELS) playOn(MODELS[k], ST.seq ? ST.seq.list[0][0] : name, 0);
  ui();
}
function seqTick(dt) {
  const s = ST.seq; if (!s) return; s.t += dt;
  if (s.t > s.list[s.i][1]) { s.t = 0; s.i = (s.i + 1) % s.list.length; for (const k in MODELS) playOn(MODELS[k], s.list[s.i][0], 0.35); }
}
function step(dt) {
  if (dt > 0) seqTick(dt);
  for (const k in MODELS) {
    const M = MODELS[k]; if (!M.root.visible && ST.m !== 'all') continue;
    if (ST.anim !== 'bind') M.mixer.update(dt);
    M.root.updateMatrixWorld(true); if (ST.anim !== 'bind') M.twist.update(); M.root.updateMatrixWorld(true);
  }
  ST.t += dt;
}

// ---------- камера: ракурсы и «вблизи» ----------
const VIEWS = { front: ['Спереди', [0, 1.05, 4.6]], back: ['Сзади', [0, 1.05, -4.6]], left: ['Слева', [4.6, 1.05, 0]], right: ['Справа', [-4.6, 1.05, 0]], 34: ['3/4', [3.0, 1.5, 3.4]], top: ['Сверху', [0.01, 5.0, 0.4]] };
function view(n) {
  ST.close = null; const v = VIEWS[n][1], w = ST.m === 'all' ? 2.0 : 1;
  cam.position.set(v[0] * w, v[1], v[2] * w); ctl.target.set(0, 0.95, 0); cam.fov = 30; cam.updateProjectionMatrix(); ctl.update();
}
// вблизи: [кость, смещение камеры в осях героя (x влево, y вверх, z вперёд)]
const CLOSE = { shoulder_r: ['upperarm_r', [-0.62, 0.16, 0.5]], shoulder_l: ['upperarm_l', [0.62, 0.16, 0.5]], elbow_r: ['lowerarm_r', [-0.6, 0.12, 0.45]],
  elbow_l: ['lowerarm_l', [0.6, 0.12, 0.45]], wrist_r: ['hand_r', [-0.5, 0.15, 0.42]], wrist_l: ['hand_l', [0.5, 0.15, 0.42]],
  shoulder_rb: ['upperarm_r', [-0.55, 0.25, -0.55]], shoulder_lb: ['upperarm_l', [0.55, 0.25, -0.55]], torso: ['spine_03', [0.0, 0.15, 1.6]], chest: ['spine_03', [0.0, 0.12, 1.0]], hip: ['pelvis', [0.3, 0.05, 0.85]], hip_r: ['pelvis', [-0.85, 0.05, 0.1]], hip_rb: ['pelvis', [-0.55, 0.1, -0.65]], hip_lb: ['pelvis', [0.55, 0.1, -0.65]], foot_r: ['foot_r', [-0.45, 0.3, 0.75]], head: ['Head', [0.0, 0.05, 0.75]] };
const CLOSEL = { shoulder_r: 'Плечо П', shoulder_l: 'Плечо Л', shoulder_rb: 'Плечо П сзади', shoulder_lb: 'Плечо Л сзади', elbow_r: 'Локоть П', elbow_l: 'Локоть Л', wrist_r: 'Запястье П', wrist_l: 'Запястье Л', foot_r: 'Стопа', head: 'Голова', torso: 'Корпус', chest: 'Плечи спереди', hip: 'Пояс' };
const _v = new THREE.Vector3();
function closeCam() {
  if (!ST.close) return; const M = MODELS[shown()[0]]; if (!M) return;
  const [b, off] = CLOSE[ST.close]; M.bones[b].getWorldPosition(_v);
  cam.position.set(_v.x + off[0], _v.y + off[1], _v.z + off[2]); ctl.target.copy(_v); cam.fov = 30; cam.updateProjectionMatrix(); cam.lookAt(_v);
}

// ---------- замеры ----------
const SEGS = { upper: ['upperarm', 'upperarm_twist_01', 'upperarm_twist_02', 'upperarm_helper'], fore: ['lowerarm', 'lowerarm_twist_01', 'lowerarm_twist_02', 'lowerarm_twist_03'] };
function prepMetrics(M) {
  const g = M.body.geometry, n = g.attributes.position.count, J = g.attributes.skinIndex.array, W = attrF(g.attributes.skinWeight), Pb = attrF(g.attributes.position);
  const PT = g.attributes._part ? g.attributes._part.array : null, isz = g.attributes._part ? g.attributes._part.itemSize : 1; // 0 кожа, 1 ткань, 2 прочее
  const names = M.skel.bones.map((b) => b.name), bindP = M.skel.boneInverses.map((m) => new THREE.Vector3().setFromMatrixPosition(m.clone().invert()));
  const dom = new Int16Array(n); for (let v = 0; v < n; v++) { let bi = 0, bw = -1; for (let i = 0; i < 4; i++) if (W[v * 4 + i] > bw) { bw = W[v * 4 + i]; bi = J[v * 4 + i]; } dom[v] = bi; }
  const sections = [];
  for (const s of ['l', 'r']) {
    // дельта (верх плеча): вершины шапки плеча снаружи от корпуса - среднее расстояние до плечевого сустава (провал плеча = меньше)
    { const iu = names.indexOf('upperarm_' + s), il = names.indexOf('lowerarm_' + s), ic = names.indexOf('spine_03');
      const S0 = bindP[iu], ax = bindP[il].clone().sub(S0).normalize(), c = bindP[ic].clone().sub(S0); c.sub(ax.clone().multiplyScalar(c.dot(ax))).normalize();
      const vs = [];
      for (let v = 0; v < n; v++) { _v.set(Pb[v * 3], Pb[v * 3 + 1], Pb[v * 3 + 2]).sub(S0); const t = _v.dot(ax); if (t < -0.025 || t > 0.06) continue;
        const rv = _v.clone().sub(ax.clone().multiplyScalar(t)), r = rv.length(); if (r < 0.03 || r > 0.11) continue; if (rv.dot(c) / r > -0.2) continue; vs.push(v); }
      if (vs.length > 6) { let m = 0; for (const v of vs) m += _v.set(Pb[v * 3], Pb[v * 3 + 1], Pb[v * 3 + 2]).distanceTo(S0); sections.push({ name: 'дельта ' + s.toUpperCase(), delt: true, ia: iu, vs, ref: m / vs.length }); } }
    for (const [seg, a, b, fr] of [['upper', 'upperarm', 'lowerarm', [0.2, 0.35, 0.5, 0.65, 0.8]], ['fore', 'lowerarm', 'hand', [0.15, 0.3, 0.45, 0.6, 0.75, 0.88]]]) {
      const grp = new Set(SEGS[seg].map((x) => names.indexOf(x + '_' + s)).filter((i) => i >= 0));
      const ia = names.indexOf(a + '_' + s), ib = names.indexOf(b + '_' + s), A = bindP[ia], B = bindP[ib], ax = B.clone().sub(A), L = ax.length(); ax.normalize();
      for (const f of fr) {
        const vs = [];
        for (let v = 0; v < n; v++) {
          if (!grp.has(dom[v]) || (PT && PT[v * isz] !== 0)) continue; _v.set(Pb[v * 3], Pb[v * 3 + 1], Pb[v * 3 + 2]).sub(A); const t = _v.dot(ax) / L;
          if (Math.abs(t - f) > 0.03) continue; const r = _v.clone().sub(ax.clone().multiplyScalar(t * L)).length(); if (r > 0.085) continue; vs.push(v);
        }
        if (vs.length < 6) continue;
        const pts = vs.map((v) => new THREE.Vector3(Pb[v * 3], Pb[v * 3 + 1], Pb[v * 3 + 2]));
        { // 16.7: только полное сечение вокруг руки (иначе это клочок кожи подмышки под рукавом, а не толщина руки)
          const u = new THREE.Vector3(1, 0, 0); if (Math.abs(u.dot(ax)) > 0.8) u.set(0, 1, 0); u.sub(ax.clone().multiplyScalar(u.dot(ax))).normalize(); const w = ax.clone().cross(u);
          const an = pts.map((p) => { const d = p.clone().sub(A); return Math.atan2(d.dot(w), d.dot(u)); }).sort((a, b) => a - b);
          let gap = an[0] + 2 * Math.PI - an[an.length - 1]; for (let i = 1; i < an.length; i++) gap = Math.max(gap, an[i] - an[i - 1]);
          if (gap > Math.PI / 2) continue; }
        sections.push({ name: (seg === 'upper' ? 'плечо ' : 'предпл. ') + s.toUpperCase() + ' ' + Math.round(f * 100) + '%', ia, ib, vs, ref: shape2d(pts, ax) });
      }
    }
  }
  M.metric = { sections, buf: new Float32Array(n * 3) };
}
function hull(pts) { // 2D выпуклая оболочка [x, y]
  pts = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]); const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = []; for (const p of pts) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  for (let i = pts.length - 1; i >= 0; i--) { const p = pts[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
  up.pop(); lo.pop(); return lo.concat(up);
}
function shape2d(pts, ax) { // площадь и наименьшая ширина сечения в плоскости поперёк оси ax
  const u = new THREE.Vector3(1, 0, 0); if (Math.abs(u.dot(ax)) > 0.8) u.set(0, 1, 0); u.sub(ax.clone().multiplyScalar(u.dot(ax))).normalize(); const w = ax.clone().cross(u);
  const h = hull(pts.map((p) => [p.dot(u), p.dot(w)])); let area = 0, minw = 1e9;
  for (let i = 0; i < h.length; i++) { const a = h[i], b = h[(i + 1) % h.length]; area += a[0] * b[1] - b[0] * a[1];
    const ex = b[0] - a[0], ey = b[1] - a[1], el = Math.hypot(ex, ey) || 1; let mx = 0; for (const p of h) mx = Math.max(mx, Math.abs((p[0] - a[0]) * ey - (p[1] - a[1]) * ex) / el); minw = Math.min(minw, mx); }
  return { area: Math.abs(area) / 2, minw };
}
const _inv = new THREE.Matrix4();
function metrics(key) {
  const M = MODELS[key || shown()[0]]; if (!M) return null; if (!M.metric) prepMetrics(M);
  M.root.updateMatrixWorld(true); const buf = skinCPU(M.body, M.metric.buf, M.key !== 'old' && DQ.value > 0.5);
  _inv.copy(M.body.matrixWorld).invert(); const bp = (i) => M.skel.bones[i].getWorldPosition(new THREE.Vector3()).applyMatrix4(_inv);
  const res = [];
  for (const s of M.metric.sections) {
    if (s.delt) { const S0 = bp(s.ia); let m = 0; for (const v of s.vs) m += _v.set(buf[v * 3], buf[v * 3 + 1], buf[v * 3 + 2]).distanceTo(S0); const k = m / s.vs.length / s.ref; res.push({ name: s.name, w: k, a: k }); continue; }
    const A = bp(s.ia), ax = bp(s.ib).sub(A).normalize();
    const cur = shape2d(s.vs.map((v) => new THREE.Vector3(buf[v * 3], buf[v * 3 + 1], buf[v * 3 + 2])), ax);
    res.push({ name: s.name, w: cur.minw / s.ref.minw, a: Math.sqrt(cur.area / s.ref.area) });
  }
  res.sort((a, b) => Math.min(a.w, a.a) - Math.min(b.w, b.a));
  const B = M.bones, wp = (n) => B[n].getWorldPosition(new THREE.Vector3());
  const ang = (a, b, c) => { const u = wp(a).sub(wp(b)), v = wp(c).sub(wp(b)); return u.angleTo(v) * R2D; };
  const out = { model: M.key, worst: res.slice(0, 4), min: res.length ? Math.min(res[0].w, res[0].a) : 1, sections: res,
    elbowL: ang('upperarm_l', 'lowerarm_l', 'hand_l'), elbowR: ang('upperarm_r', 'lowerarm_r', 'hand_r'), kneeL: ang('thigh_l', 'calf_l', 'foot_l'), kneeR: ang('thigh_r', 'calf_r', 'foot_r'),
    handR: wp('hand_r').toArray(), handL: wp('hand_l').toArray() };
  // оружие
  const gid = gunFor(ST.seq ? ST.seq.list[ST.seq.i][0] : ST.anim);
  if (gid && M.guns[gid]) {
    const g = M.guns[gid]; g.updateMatrixWorld(true); const pose = (POSES[M.key] || {}).pts || {}; const pt = (pose[gid] || {});
    const toW = (p) => new THREE.Vector3().fromArray(p).applyMatrix4(g.matrixWorld);
    if (pt.muzzle) { const mz = toW(pt.muzzle), st = toW(pt.stock), sp = toW(pt.sup), dir = new THREE.Vector3(0, 0, 1).transformDirection(g.matrixWorld);
      const palmL = wp('hand_l').add(wp('middle_01_l')).multiplyScalar(0.5);
      const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(M.root.quaternion);
      out.gun = { muzzle: mz.y - M.root.position.y, stock: st.y - M.root.position.y, pitch: Math.asin(-dir.y) * R2D, yaw: Math.atan2(dir.x * fwd.z - dir.z * fwd.x, dir.x * fwd.x + dir.z * fwd.z) * R2D,
        supL: sp.distanceTo(palmL), handsY: (wp('hand_l').y + wp('hand_r').y) / 2 - M.root.position.y }; }
  }
  return out;
}
/** скачки: угловая скорость костей кадр к кадру (60 к/с) по клипу целиком; max и наибольший скачок ускорения */
function jitter(key, name, fps = 60) {
  const M = MODELS[key]; const clip = clipOf(M, name); if (!clip) return null;
  M.mixer.stopAllAction(); const a = M.mixer.clipAction(clip); a.reset().play(); const sk = M.skel.bones;
  const prev = sk.map(() => new THREE.Quaternion()), q = new THREE.Quaternion(), w = sk.map(() => 0), sp = new THREE.Vector3(), ss = new THREE.Vector3();
  let maxV = 0, maxJ = 0, at = '', atJ = ''; const n = Math.max(2, Math.round(clip.duration * fps));
  for (let f = 0; f <= n; f++) {
    a.time = Math.min(clip.duration, f / fps); M.mixer.update(0); M.root.updateMatrixWorld(true); M.twist.update(); M.root.updateMatrixWorld(true);
    sk.forEach((b, i) => {
      b.matrixWorld.decompose(sp, q, ss);
      if (f > 0) { const v = prev[i].angleTo(q) * R2D; if (v > maxV) { maxV = v; at = b.name + ' @' + (f / fps).toFixed(2); }
        if (f > 1) { const j = Math.abs(v - w[i]); if (j > maxJ) { maxJ = j; atJ = b.name + ' @' + (f / fps).toFixed(2); } } w[i] = v; }
      prev[i].copy(q);
    });
  }
  playOn(M, ST.anim, 0);
  return { clip: name, maxDegPerFrame: maxV, at, maxJumpDeg: maxJ, atJ };
}

// ---------- интерфейс ----------
function btn(par, text, on, fn) { const b = document.createElement('button'); b.textContent = text; if (on) b.className = 'on'; b.onclick = fn; par.appendChild(b); return b; }
function ui() {
  const p = $('panel'); p.innerHTML = '';
  p.insertAdjacentHTML('beforeend', '<h1>Новые модели героя</h1><p class="hint">Этап 16: модели отдельно от игры. Мышь - вращать камеру, колесо - ближе/дальше.</p><h2>Модель</h2>');
  let d = document.createElement('div'); d.className = 'btns'; p.appendChild(d);
  for (const k of ORDER) if (MODELS[k]) btn(d, { ubc: 'Вариант 1 (UBC)', mh: 'Вариант 2 (MakeHuman)', old: 'Старая' }[k], ST.m === k, () => { ST.m = k; layout(); ui(); });
  btn(d, 'Все три рядом', ST.m === 'all', () => { ST.m = 'all'; layout(); ui(); view('front'); });
  p.insertAdjacentHTML('beforeend', '<h2>Скиннинг</h2>'); d = document.createElement('div'); d.className = 'btns'; p.appendChild(d);
  btn(d, 'Двойные кватернионы', DQ.value > 0.5, () => { DQ.value = 1; ui(); }); btn(d, 'Обычный (LBS)', DQ.value < 0.5, () => { DQ.value = 0; ui(); });
  const tw = MODELS.mh ? MODELS.mh.twist.k.on : true;
  btn(d, tw ? 'Скрутки: вкл' : 'Скрутки: выкл', tw, () => { for (const k in MODELS) if (MODELS[k].twist.k) MODELS[k].twist.k.on = !tw; ui(); });
  p.insertAdjacentHTML('beforeend', '<h2>Анимации</h2>'); d = document.createElement('div'); d.className = 'btns'; p.appendChild(d);
  for (const [k, l] of ANIMS) btn(d, l, ST.anim === k, () => play(k));
  p.insertAdjacentHTML('beforeend', '<h2>Тяжёлые позы</h2>'); d = document.createElement('div'); d.className = 'btns'; p.appendChild(d);
  for (const [k, l] of POSEL) btn(d, l, ST.anim === k, () => play(k));
  p.insertAdjacentHTML('beforeend', '<h2>Скорость</h2>');
  const r = document.createElement('div'); r.className = 'row'; r.innerHTML = `<label>замедление</label><input type="range" min="0.05" max="1.5" step="0.05" value="${ST.speed}"><span>${ST.speed.toFixed(2)}</span>`;
  r.querySelector('input').oninput = (e) => { ST.speed = Number(e.target.value); r.querySelector('span').textContent = ST.speed.toFixed(2); }; p.appendChild(r);
  d = document.createElement('div'); d.className = 'btns'; p.appendChild(d);
  btn(d, ST.pause ? '▶ Пуск' : '⏸ Пауза', ST.pause, () => { ST.pause = !ST.pause; ui(); });
  btn(d, '◀ кадр', false, () => { ST.pause = true; step(-1 / 30); ui(); }); btn(d, 'кадр ▶', false, () => { ST.pause = true; step(1 / 30); ui(); });
  const vw = $('views'); vw.innerHTML = '';
  for (const k in VIEWS) btn(vw, VIEWS[k][0], false, () => view(k));
  for (const k in CLOSE) btn(vw, CLOSEL[k], ST.close === k, () => { ST.close = k; ui(); });
}
let infoT = 0;
function info() {
  const L = shown(); const M = MODELS[L[0]]; if (!M) return;
  const m = metrics(L[0]); const f = (x) => (x * 100).toFixed(0) + '%';
  let h = `<b>${LABEL[M.key]}</b><br>треугольников: ${M.tris.toLocaleString('ru')}, материалов: ${M.key === 'old' ? 1 : M.mats}, костей: ${M.skel.bones.length}<br>вызовов кадра: ${R.info.render.calls}<br>`;
  h += `<b>Толщина рук</b> (от позы модели, цель не меньше 90%): <span class="${m.min >= 0.9 ? 'ok' : 'bad'}">худшее ${f(m.min)}</span><br>`;
  for (const s of m.worst) h += `&nbsp;${s.name}: ширина ${f(s.w)}, площадь ${f(s.a)}<br>`;
  h += `<b>Суставы</b>: локти Л ${m.elbowL.toFixed(0)}° П ${m.elbowR.toFixed(0)}°, колени Л ${m.kneeL.toFixed(0)}° П ${m.kneeR.toFixed(0)}°<br>`;
  if (m.gun) h += `<b>Оружие</b>: приклад ${m.gun.stock.toFixed(2)} м, дуло ${m.gun.muzzle.toFixed(2)} м, ствол вниз ${m.gun.pitch.toFixed(0)}°, вбок ${m.gun.yaw.toFixed(0)}°, левая до цевья ${(m.gun.supL * 100).toFixed(1)} см<br>`;
  h += `<span class="hint">клип: ${ST.anim}, t = ${ST.t.toFixed(2)} с</span>`;
  $('info').innerHTML = h;
}

// ---------- запуск ----------
layout(); ui();
if (ST.anim) play(ST.anim);
if (P.t) { const t0 = Number(P.t); let tt = 0; while (tt < t0 - 1e-6) { const d = Math.min(1 / 30, t0 - tt); step(d); tt += d; } } else step(0.0001);
if (P.dq === '0') DQ.value = 0;
if (P.tw === '0') for (const k in MODELS) if (MODELS[k].twist.k) MODELS[k].twist.k.on = false;
view(P.view || '34'); if (ST.close) closeCam();
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!ST.pause && !P.clean) step(dt * ST.speed);
  closeCam(); if (!ST.close) ctl.update();
  R.render(sc, cam);
  if (!P.clean && now - infoT > 250) { infoT = now; info(); }
  requestAnimationFrame(frame);
}
window.__M = {
  ready: true, models: MODELS, metrics, jitter, clean: CLEAN, step: (dt) => { step(dt); return true; },
  set(o) {
    if (o.m) { ST.m = o.m; layout(); }
    if (o.dq !== undefined) DQ.value = o.dq; if (o.tw !== undefined) for (const k in MODELS) if (MODELS[k].twist.k) MODELS[k].twist.k.on = !!o.tw;
    if (o.anim) play(o.anim);
    if (o.t !== undefined) { let tt = 0; while (tt < o.t - 1e-6) { const d = Math.min(1 / 30, o.t - tt); step(d); tt += d; } step(0.00001); }
    if (o.view) view(o.view); if (o.close !== undefined) { ST.close = o.close || null; }
    closeCam(); if (!ST.close) ctl.update(); R.render(sc, cam); return true;
  },
  render() { closeCam(); R.render(sc, cam); return R.info.render; },
};
requestAnimationFrame(frame);
