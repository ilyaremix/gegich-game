// Витрина машин для разработки (не входит в сборку игры): все модели в ряд, ночной свет как в гонке.
// Параметры в адресе: #only=zhiga,vesta&cam=x,y,z,tx,ty,tz&fov=40&day=1
import * as THREE from 'three';
import { bakeEnv } from '../src/render/env.js';
import { buildVehicle, decalAtlas } from '../src/vehicles/models.js';
import { carMats, cloneMat } from '../src/vehicles/mats.js';

const P = Object.fromEntries(location.hash.slice(1).split('&').filter(Boolean).map((s) => s.split('=')));
const R = new THREE.WebGLRenderer({ canvas: document.getElementById('c'), antialias: true });
R.setPixelRatio(1); R.setSize(innerWidth, innerHeight, false);
R.outputColorSpace = THREE.SRGBColorSpace; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = P.day ? 1.0 : 1.15;
R.shadowMap.enabled = true;
const sc = new THREE.Scene();
const env = { top: '#0b0f2c', mid: '#352a5c', bot: '#15121c', glow: '#a04878', lights: 80, lightK: 4, city: { n: 40, lit: 0.42, k: 2.2 }, moon: [-160, 120, -340], moonK: 5, seed: 2104 };
const day = { top: '#5d86c7', mid: '#cfd8e6', bot: '#565a62', glow: '#ffffff', lights: 0, lightK: 1, city: { n: 30, lit: 0.0, k: 1 }, seed: 7 };
sc.environment = bakeEnv(R, P.day ? day : env); sc.environmentIntensity = P.day ? 1.0 : 0.85;
sc.background = new THREE.Color(P.day ? '#8aa3c2' : '#0d0c18');
sc.add(new THREE.HemisphereLight('#8a96ff', '#3a2a3a', P.day ? 1.6 : 1.15));
const moon = new THREE.DirectionalLight(P.day ? '#fff4e0' : '#b8c6ff', P.day ? 3 : 1.7); moon.position.set(-12, 20, 8); moon.castShadow = true;
moon.shadow.mapSize.set(2048, 2048); Object.assign(moon.shadow.camera, { left: -30, right: 30, top: 20, bottom: -20, near: 1, far: 80 }); sc.add(moon);
const g = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ color: '#2a2b30', roughness: 0.55, metalness: 0.1 }));
g.rotation.x = -Math.PI / 2; g.receiveShadow = true; sc.add(g);
const M = carMats(true, true, 1);
const atlas = decalAtlas(); M.dec.map = atlas;
const types = (P.only || 'zhiga,vesta,uaz,taxi,priora,nine,gazel,paz,merc,sport,kamaz').split(',');
let x = 0; const spacing = Number(P.sp || 3.2);
const list = [];
types.forEach((t, i) => {
  const v = buildVehicle(t, { glass: true, driver: t === 'zhiga' ? 'gegich' : (t === 'vesta' || t === 'uaz' ? 'cop' : 'civ') });
  const root = new THREE.Group(); root.position.set(x, 0, 0); root.rotation.y = Number(P.ry || 0); sc.add(root);
  const body = new THREE.Mesh(v.body, M.body); body.castShadow = body.receiveShadow = true; root.add(body);
  if (v.em) { const em = new THREE.Mesh(v.em, cloneMat(M.em)); root.add(em); if (P.brake) em.material.userData.uBrake.value = 1; }
  if (v.glass) { const gm = M.glass.clone(); gm.opacity = v.glassOp; if (v.tint) gm.color.set(v.tint); root.add(new THREE.Mesh(v.glass, gm)); }
  if (v.dec) root.add(new THREE.Mesh(v.dec, M.dec));
  if (v.red) root.add(new THREE.Mesh(v.red, M.lamp('#ff1a26')));
  if (v.blue) root.add(new THREE.Mesh(v.blue, M.lamp('#1e52ff')));
  const byG = new Map();
  v.wheels.forEach((w) => { const geo = v.wheelGeos[w.g]; if (!byG.has(geo)) byG.set(geo, []); byG.get(geo).push(w); });
  byG.forEach((ws, geo) => {
    const im = new THREE.InstancedMesh(geo, M.body, ws.length); im.castShadow = true;
    ws.forEach((w, k) => { const o = new THREE.Object3D(); o.position.set(w.x, w.y, w.z); o.rotation.order = 'YXZ'; o.rotation.y = w.side < 0 ? Math.PI : 0; if (P.steer && w.steer) o.rotation.y += Number(P.steer); o.updateMatrix(); im.setMatrixAt(k, o.matrix); });
    root.add(im);
  });
  list.push({ t, root, v });
  x += v.W + spacing;
});
const cam = new THREE.PerspectiveCamera(Number(P.fov || 35), innerWidth / innerHeight, 0.1, 400);
const mid = (x - spacing) / 2;
if (P.cam) { const c = P.cam.split(',').map(Number); cam.position.set(c[0], c[1], c[2]); cam.lookAt(c[3], c[4], c[5]); }
else { cam.position.set(mid - 6, 6, -14); cam.lookAt(mid, 0.8, 0); }
R.render(sc, cam);
window.__info = { tris: R.info.render.triangles, calls: R.info.render.calls, cars: list.map((l) => ({ t: l.t, verts: l.v.body.attributes.position.count, tris: l.v.body.index.count / 3, glass: l.v.glass ? l.v.glass.index.count / 3 : 0, em: l.v.em ? l.v.em.index.count / 3 : 0, wheelTris: l.v.wheelGeo.index.count / 3 * l.v.wheels.length })) };
window.__ready = true;
