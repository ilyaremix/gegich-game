// Витрина кистей от 1-го лица (этап 9.3): /dev/handview.html#grips=relax,fist,pistol&cam=0,0.1,0.45
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { loadHand, FpHand, handMat, GRIPS } from '../src/chars/fphand.js';
import { skinDetail, SKIN } from '../src/chars/skin.js';

const P = Object.fromEntries(location.hash.slice(1).split('&').filter(Boolean).map((s) => s.split('=')));
const R = new THREE.WebGLRenderer({ canvas: document.getElementById('c'), antialias: true });
R.setPixelRatio(1); R.setSize(innerWidth, innerHeight, false);
R.toneMapping = THREE.ACESFilmicToneMapping; R.outputColorSpace = THREE.SRGBColorSpace; R.shadowMap.enabled = true;
const sc = new THREE.Scene(); sc.background = new THREE.Color(0x15171c);
sc.environment = new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(), 0.04).texture;
sc.environmentIntensity = Number(P.env || 0.5);
const key = new THREE.DirectionalLight(0xfff0dd, Number(P.key || 2.2)); key.position.set(0.6, 1, 0.8); sc.add(key);
const back = new THREE.DirectionalLight(0xffa060, Number(P.back || 1.2)); back.position.set(-0.8, 0.5, -1); sc.add(back);
const cam = new THREE.PerspectiveCamera(Number(P.fov || 35), innerWidth / innerHeight, 0.01, 50);
const c = (P.cam || '0,0.05,0.55').split(',').map(Number); cam.position.set(c[0], c[1], c[2]); const tg = (P.t || '0,0,0').split(',').map(Number); cam.lookAt(tg[0], tg[1], tg[2]);
skinDetail(R, 2048);
const tpl = await loadHand();
const grips = (P.grips || 'relax,fist,pistol,knife,support,fore').split(',');
const mat = handMat(P.tone ? Number('0x' + P.tone) : undefined);
if (P.dbg) { const ob = mat.onBeforeCompile; mat.onBeforeCompile = (sh) => { ob(sh); sh.fragmentShader = sh.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(1.,0.,0.), vNail); gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.,0.3,1.), vKn*0.8);'); }; mat.customProgramCacheKey = () => 'dbg'; }
const hands = [];
grips.forEach((g, i) => {
  const h = new FpHand(tpl, P.side || 'r', mat); h.grip(g, 0); h.update(1, 0);
  const n = grips.length, x = (i - (n - 1) / 2) * 0.17;
  h.root.position.set(x, 0, 0); h.root.rotation.set(Number(P.rx || 0), Number(P.ry || 0) + (P.spin ? i * Math.PI / 2 : 0), Number(P.rz || 0));
  sc.add(h.root); hands.push(h);
});
R.render(sc, cam);
window.__info = { tris: R.info.render.triangles, axes: Object.keys(tpl.axes).length };
window.__ready = true;
