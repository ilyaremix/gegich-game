// Витрина персонажей для разработки (не входит в сборку): герои в ряд, ночной свет как в гонке.
// Адрес: #ids=gegich,cop,vasya&anim=walk&speed=1.4&aim=1&pitch=0&gun=1&t=0.4&cam=x,y,z,tx,ty,tz&fov=30&day=1&q=low
// window.__step(dt) - продвинуть анимацию, __ready - всё загружено.
import * as THREE from 'three';
import { bakeEnv } from '../src/render/env.js';
import { loadKit, texUrl } from '../src/chars/kit.js';
import { mixMat, prepTex } from '../src/chars/mats.js';
import { Hero } from '../src/chars/hero.js';
import { Crowd, FLAG } from '../src/chars/crowd.js';

const P = Object.fromEntries(location.hash.slice(1).split('&').filter(Boolean).map((s) => s.split('=')));
const R = new THREE.WebGLRenderer({ canvas: document.getElementById('c'), antialias: true });
R.setPixelRatio(1); R.setSize(innerWidth, innerHeight, false);
R.outputColorSpace = THREE.SRGBColorSpace; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = P.day ? 1.0 : 1.15;
R.shadowMap.enabled = true;
const sc = new THREE.Scene();
const env = { top: '#0b0f2c', mid: '#352a5c', bot: '#15121c', glow: '#a04878', lights: 80, lightK: 4, city: { n: 40, lit: 0.42, k: 2.2 }, moon: [-160, 120, -340], moonK: 5, seed: 2104 };
const day = { top: '#5d86c7', mid: '#cfd8e6', bot: '#565a62', glow: '#ffffff', lights: 0, lightK: 1, city: { n: 30, lit: 0.0, k: 1 }, seed: 7 };
const pbr = P.q !== 'low';
if (pbr) { sc.environment = bakeEnv(R, P.day ? day : env); sc.environmentIntensity = P.day ? 1.0 : 0.85; }
sc.background = new THREE.Color(P.day ? '#8aa3c2' : '#14121f');
sc.add(new THREE.HemisphereLight('#8a96ff', '#3a2a3a', P.day ? 1.6 : 1.15));
const moon = new THREE.DirectionalLight(P.day ? '#fff4e0' : '#b8c6ff', P.day ? 3 : 1.7); moon.position.set(-6, 10, 8); moon.castShadow = true;
moon.shadow.mapSize.set(2048, 2048); Object.assign(moon.shadow.camera, { left: -8, right: 8, top: 6, bottom: -2, near: 1, far: 40 }); moon.shadow.bias = -0.0005; sc.add(moon);
const key = new THREE.SpotLight('#ffd9a8', P.day ? 0 : 60, 30, 0.6, 0.5); key.position.set(3, 6, 6); sc.add(key);
const g = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ color: '#2a2b30', roughness: 0.6, metalness: 0.05 }));
g.rotation.x = -Math.PI / 2; g.receiveShadow = true; sc.add(g);
const cam = new THREE.PerspectiveCamera(Number(P.fov || 30), innerWidth / innerHeight, 0.05, 200);
window.__ready = false;
const ids = (P.ids || 'gegich,cop,vasya').split(',');
const sz = P.q === 'low' || P.q === 'medium' ? '512' : '1k';
const loader = new THREE.TextureLoader();
function tex(name, srgb) { return new Promise((res) => { const t = loader.load(texUrl(name), () => res(t), undefined, () => res(null)); prepTex(t, R, srgb); }); }
const kit = await loadKit();
// этап 9: модели Mixamo на скелете игры - sol (Soldier), mi (Michelle), xb (Xbot, в толпе); старые id героев -> sol
const MAPS = { sol: { a: await tex('sol_a' + sz, true), n: pbr ? await tex('sol_n' + sz, false) : null }, mi: { a: await tex('mi_a' + sz, true), n: pbr ? await tex('mi_n' + sz, false) : null }, xb: { a: await tex('xb_a', true), n: pbr ? await tex('xb_n', false) : null } };
const MATS = { sol: mixMat(pbr, MAPS.sol.a, MAPS.sol.n), mi: mixMat(pbr, MAPS.mi.a, MAPS.mi.n) };
const heroes = [];
let x = -(ids.length - 1) * 0.6;
for (const id of ids) {
  const k = id === 'mi' || id === 'michelle' ? 'mi' : 'sol';
  const h = new Hero(kit, k, MATS[k]);
  h.root.position.set(x, 0, 0); h.root.rotation.y = Number(P.ry === undefined ? Math.PI : P.ry); sc.add(h.root); x += 1.2;
  h.gun = !!P.gun;
  heroes.push(h);
}
// толпа: #crowd=24&clip=walk
let crowd = null; const people = [];
if (P.crowd) {
  const tb = performance.now(); crowd = new Crowd(kit, sc, { n: 64, pbr, maps: MAPS, shadows: true, near: Number(P.near || 26) }); window.__bake = performance.now() - tb;
  const N = Number(P.crowd), tops = [0x2b3a55, 0x7a1f2b, 0x3c4a3a, 0xb9a27a, 0x1d1d22, 0x8a8f99, 0xc0392b, 0x355c7d], bots = [0x2d3e5c, 0x1d1f26, 0x55565c, 0x6b5a45], hairs = [0x1a120c, 0x3a2414, 0x6b4a2a, 0xc9a86a, 0x888888];
  const clips = (P.clip || 'walk,idle,phone,jog,sprint,dance,talk,aim').split(',');
  for (let i = 0; i < N; i++) {
    const sx = i % 2 ? 'f' : 'm', mdl = sx === 'f' ? 'mi' : i % 4 ? 'xb' : 'sol', fl = (i % 7 === 3 ? FLAG.hat : 0) | (sx === 'm' && i % 9 === 4 ? FLAG.gun | FLAG.mask : 0);
    people.push({ x: (i % 8 - 3.5) * 1.1, y: 0, z: Math.floor(i / 8) * 1.6, yaw: Number(P.ry || 0), clip: clips[i % clips.length], t: i * 0.37, w2: 0,
      look: { sx, mdl, top: tops[i % tops.length], bot: bots[i % bots.length], shoe: i % 3 ? 0xeeeeee : 0x222222, hair: hairs[i % hairs.length], skin: (i * 0.137) % 0.5, style: 1 + (i % 3), flags: fl } });
  }
}
function drawCrowd() { if (!crowd) return; cam.updateMatrixWorld(); crowd.begin(cam); for (const q of people) crowd.add(q); crowd.end(); }

function apply() {
  for (const h of heroes) {
    if (P.anim && !['walk', 'jog', 'sprint', 'idle', 'loco'].includes(P.anim)) h.play(P.anim, { fade: 0, hold: !!P.hold });
    h.move(Number(P.speed || 0), Number(P.dir || 0), Number(P.aim || 0), Number(P.pitch || 0));
  }
}
apply();
if (P.cam) { const c = P.cam.split(',').map(Number); cam.position.set(c[0], c[1], c[2]); cam.lookAt(c[3], c[4], c[5]); }
else { cam.position.set(0, 1.4, -6.5); cam.lookAt(0, 0.95, 0); }
cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix();
window.__step = (dt) => { for (const h of heroes) h.update(dt); for (const q of people) q.t += dt; drawCrowd(); R.render(sc, cam); return R.info.render; };
const t0 = Number(P.t || 0.0); let tt = 0; while (tt < t0) { for (const h of heroes) h.update(1 / 30); tt += 1 / 30; }
for (const h of heroes) h.update(0.0001);
for (const q of people) q.t += t0;
drawCrowd();
R.render(sc, cam);
window.__info = { bake: window.__bake, calls: R.info.render.calls, tris: R.info.render.triangles, kit: kit.info.bytes, geo: Object.fromEntries(Object.entries(kit.geo).map(([k, v]) => [k, { v: v.attributes.position.count, t: v.index.count / 3 }])) };
window.__ready = true;
