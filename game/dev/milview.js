// Витрина военной техники (этап 10.3-10.4, не входит в сборку): #only=tank,heli,plane&cam=x,y,z,tx,ty,tz&fov=40&day=1&ry=0.6
import * as THREE from 'three';
import { bakeEnv } from '../src/render/env.js';
import { carMats } from '../src/vehicles/mats.js';
import { tankGeo, heliGeo, planeGeo } from '../src/vehicles/mil.js';

const P = Object.fromEntries(location.hash.slice(1).split('&').filter(Boolean).map((s) => s.split('=')));
const R = new THREE.WebGLRenderer({ canvas: document.getElementById('c'), antialias: true });
R.setPixelRatio(1); R.setSize(innerWidth, innerHeight, false);
R.outputColorSpace = THREE.SRGBColorSpace; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.0;
R.shadowMap.enabled = true;
const sc = new THREE.Scene();
sc.environment = bakeEnv(R, { top: '#5d86c7', mid: '#cfd8e6', bot: '#565a62', glow: '#ffffff', lights: 0, lightK: 1, city: { n: 30, lit: 0.0, k: 1 }, seed: 7 });
sc.background = new THREE.Color('#8aa3c2');
sc.add(new THREE.HemisphereLight('#c8d4ff', '#4a3a2a', 1.4));
const sun = new THREE.DirectionalLight('#fff1dc', 3); sun.position.set(-14, 22, 10); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.05; Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 30, bottom: -30, near: 1, far: 100 }); sc.add(sun);
const g = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), new THREE.MeshStandardMaterial({ color: '#4a4c4f', roughness: 0.85 }));
g.rotation.x = -Math.PI / 2; g.receiveShadow = true; sc.add(g);
const M = carMats(true, false, 1);
const B = { tank: tankGeo, heli: heliGeo, plane: planeGeo };
const types = (P.only || 'tank,heli,plane').split(',');
let x = 0;
types.forEach((t) => {
  const v = B[t](); const root = new THREE.Group(); root.position.set(x, 0, 0); root.rotation.y = Number(P.ry || 0.6); sc.add(root);
  const add = (geo, mat, at, par) => { if (!geo) return null; const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; if (at) m.position.fromArray(at); (par || root).add(m); return m; };
  add(v.body, M.body); add(v.em, M.em);
  if (v.glass) { const gm = M.glass.clone(); gm.opacity = 0.7; add(v.glass, gm); }
  if (v.turret) { const tu = add(v.turret, M.body, v.turretAt); tu.rotation.y = Number(P.tr || 0); add(v.gun, M.body, v.gunAt, tu); }
  if (v.rotor) { const r = add(v.rotor, M.body, v.rotorAt); r.rotation.y = 0.3; add(v.tail, M.body, v.tailAt); }
  x += (v.W || 6) + 8;
});
const cam = new THREE.PerspectiveCamera(Number(P.fov || 40), innerWidth / innerHeight, 0.1, 500);
const cp = (P.cam || '').split(',').map(Number);
if (cp.length === 6) { cam.position.set(cp[0], cp[1], cp[2]); cam.lookAt(cp[3], cp[4], cp[5]); } else { cam.position.set(x / 2 - 4, 12, 34); cam.lookAt(x / 2 - 4, 1.5, 0); }
R.render(sc, cam); window.__ready = true;
