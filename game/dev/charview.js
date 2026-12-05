// Витрина персонажей для разработки (не входит в сборку): герои в ряд, ночной свет как в гонке.
// Адрес: #ids=gegich,cop,vasya&anim=walk&speed=1.4&aim=1&pitch=0&gun=1&t=0.4&cam=x,y,z,tx,ty,tz&fov=30&day=1&q=low
// window.__step(dt) - продвинуть анимацию, __ready - всё загружено.
import * as THREE from 'three';
import { bakeEnv } from '../src/render/env.js';
import { PPL, pplLoad, pplHero, pplCrowd, npcLook, banditLook } from '../src/chars/people.js'; // 9.2: настоящие модели .glb
import { Hero } from '../src/chars/hero.js';
Hero.rifleMat = new THREE.MeshStandardMaterial({ color: '#2b2d31', metalness: 0.55, roughness: 0.42 }); // 9.8б: оружие в руках (wpn=ak|deagle|shotgun|rpg)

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
await pglbase();
async function pglbase() { await pplLoad(R, P.q || 'high', pbr); }
const heroes = [];
let x = -(ids.length - 1) * 0.6;
for (const id of ids) {
  const h = pplHero(id);
  h.root.position.set(x, 0, 0); h.root.rotation.y = Number(P.ry === undefined ? Math.PI : P.ry); sc.add(h.root); x += 1.2;
  h.gun = !!P.gun; if (P.wpn) h.setWeapon(P.wpn); if (P.shd !== undefined) h.shDrop = Number(P.shd); // 15.8: опустить плечи (рад)
  heroes.push(h);
}
const kit = PPL.kit;
// толпа: #crowd=24&clip=walk
let crowd = null; const people = [];
if (P.crowd) {
  const tb = performance.now(); crowd = pplCrowd(sc, 64, true, Number(P.near || 26)); window.__bake = performance.now() - tb;
  const N = Number(P.crowd);
  const clips = (P.clip || 'walk,idle,phone,jog,sprint,dance,talk,aim').split(',');
  for (let i = 0; i < N; i++) {
    const look = i % 5 === 4 ? banditLook(i) : npcLook(i);
    people.push({ x: (i % 8 - 3.5) * 1.1, y: 0, z: Math.floor(i / 8) * 1.6, yaw: Number(P.ry || 0), clip: clips[i % clips.length], t: i * 0.37, w2: 0, look });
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
window.__heroes = heroes; window.__ready = true;
