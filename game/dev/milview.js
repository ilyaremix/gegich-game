// Витрина военной техники (этап 12, не входит в сборку): #only=tank,heli,plane&cam=x,y,z,tx,ty,tz&fov=40&ry=0.6&tr=0&m=0.3,0.2
// m - поворот/наклон турелей стрелков, trk - сдвиг гусениц (м)
import * as THREE from 'three';
import { bakeEnv } from '../src/render/env.js';
import { carMats } from '../src/vehicles/mats.js';
import { milMats } from '../src/vehicles/milmat.js';
import { milModel, milWheels } from '../src/vehicles/mil.js';

const P = Object.fromEntries(location.hash.slice(1).split('&').filter(Boolean).map((s) => s.split('=')));
const R = new THREE.WebGLRenderer({ canvas: document.getElementById('c'), antialias: true });
R.setPixelRatio(1); R.setSize(innerWidth, innerHeight, false);
R.outputColorSpace = THREE.SRGBColorSpace; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.0;
R.shadowMap.enabled = true;
const sc = new THREE.Scene();
sc.environment = bakeEnv(R, { top: '#5d86c7', mid: '#cfd8e6', bot: '#565a62', glow: '#ffffff', lights: 0, lightK: 1, city: { n: 30, lit: 0.0, k: 1 }, seed: 7 });
sc.background = new THREE.Color('#8aa3c2');
sc.add(new THREE.HemisphereLight('#c8d4ff', '#4a3a2a', 0.9));
const sun = new THREE.DirectionalLight('#ffe2c0', 3.4); sun.position.set(-14, 16, 10); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.05; Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 30, bottom: -30, near: 1, far: 100 }); sc.add(sun);
const g = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), new THREE.MeshStandardMaterial({ color: '#5a5550', roughness: 0.9 }));
g.rotation.x = -Math.PI / 2; g.receiveShadow = true; sc.add(g);
const MM = milMats(true, carMats(true, false, 1));
const types = (P.only || 'tank,heli,plane').split(',');
let x = 0; const W = { tank: 4, heli: 9, plane: 15 };
const mv = (P.m || '0,0').split(',').map(Number);
types.forEach((t, i) => {
  const o = milModel(t, MM, i * 3.7); o.root.position.set(x, 0, 0); o.root.rotation.y = Number(P.ry || 0.6); sc.add(o.root);
  if (o.tur) o.tur.rotation.y = Number(P.tr || 0);
  if (o.gun) o.gun.rotation.x = Number(P.gp || 0);
  if (o.rot) o.rot.rotation.y = 0.3;
  for (const k of ['m1', 'm2', 'm3']) { if (o.N[k + 'y']) o.N[k + 'y'].rotation.y += mv[0]; if (o.N[k + 'p']) o.N[k + 'p'].rotation.x = mv[1]; }
  if (P.trk) milWheels(o, Number(P.trk), Number(P.trk));
  x += W[t] + 6;
});
const cam = new THREE.PerspectiveCamera(Number(P.fov || 40), innerWidth / innerHeight, 0.1, 500);
const cp = (P.cam || '').split(',').map(Number);
if (cp.length === 6) { cam.position.set(cp[0], cp[1], cp[2]); cam.lookAt(cp[3], cp[4], cp[5]); } else { cam.position.set(x / 2 - 4, 12, 34); cam.lookAt(x / 2 - 4, 1.5, 0); }
R.render(sc, cam);
let calls = R.info.render.calls; R.render(sc, cam);
window.__info = { calls: calls }; window.__ready = true;
