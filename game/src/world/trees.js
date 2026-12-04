// Этап 9: деревья с настоящими ветками, кусты и трава вместо зелёных шаров.
// Дерево растёт по правилам (без зависимостей, детерминированно от зерна): ствол с изгибом -> 4-5 скелетных
// ветвей под 35-60° -> побеги второго порядка -> веточки. Каждая ветка - труба по изогнутой оси с сужением
// (кора по UV: вокруг и вдоль, повтор по длине), не цилиндр. Листва - карточки с атласом «веточек» (twig_a: прут с
// листьями, рваный силуэт), прикреплены к концам побегов и смотрят наружу; нормали смешаны с направлением от центра
// кроны (кроны светятся объёмно), цвет вершин - темнее внутри и снизу. Кусты - те же веточки пучком от земли.
// Трава - пучки (ячейка 3 атласа), крест из двух карточек, наклонены по зерну.
// Атлас twig_a (tools/assets/foliage2.py): ячейки 512 в 1024, i: u = (i % 2) / 2, v = (i >> 1) / 2; 0-2 - веточки, 3 - трава.
import * as THREE from 'three';
import { hyp } from '../core/fmath.js'; // 14: быстрый корень вместо Math.hypot

function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const V = THREE.Vector3;

class Acc {
  constructor(col) { this.p = []; this.n = []; this.u = []; this.c = col ? [] : null; this.i = []; }
  get nv() { return this.p.length / 3; }
  v(p, n, u, v, c) { this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.u.push(u, v); if (this.c) this.c.push(c[0], c[1], c[2]); return this.nv - 1; }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); if (this.c) g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setIndex(this.i); g.computeBoundingSphere(); return g;
  }
}

/** труба по точкам оси pts (V3) с радиусами rs; seg - стенок по кругу; кора: u вокруг, v - метры/1,4 */
function tubeAlong(A, pts, rs, seg, v0) {
  const n = pts.length, ring = [], T = new V(), N = new V(), B = new V(), up = new V(0, 1, 0), q = new V();
  let vlen = v0 || 0, prevN = null;
  for (let i = 0; i < n; i++) {
    T.subVectors(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)]).normalize();
    if (!prevN) { N.crossVectors(Math.abs(T.y) > 0.95 ? new V(1, 0, 0) : up, T).normalize(); } else { N.copy(prevN).addScaledVector(T, -prevN.dot(T)).normalize(); }
    prevN = N.clone(); B.crossVectors(T, N);
    if (i > 0) vlen += pts[i].distanceTo(pts[i - 1]) / 1.4;
    const base = A.nv, circ = Math.max(1, Math.round(rs[i] * 2 * Math.PI / 0.35));
    for (let s = 0; s <= seg; s++) {
      const a = s / seg * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
      q.copy(N).multiplyScalar(ca).addScaledVector(B, sa);
      A.v(new V().copy(pts[i]).addScaledVector(q, rs[i]), q, s / seg * circ, vlen);
    }
    ring.push(base);
  }
  for (let i = 0; i + 1 < n; i++) for (let s = 0; s < seg; s++) {
    const a = ring[i] + s, b = ring[i] + s + 1, c = ring[i + 1] + s + 1, d = ring[i + 1] + s;
    A.i.push(a, d, c, a, c, b);
  }
  return vlen;
}

/** карточка атласа: основание в p, «вверх» по up, ширина w, высота h; нормаль - смесь грани и от центра кроны */
function card(L, p, up, side, w, h, cell, ctr, shade, mirror) {
  const u0 = (cell % 2) * 0.5, v0 = (cell >> 1) * 0.5, e = 0.004;
  const fn = new V().crossVectors(side, up).normalize();
  const corners = [[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]], ids = [];
  for (const [sx, sy] of corners) {
    const q = new V().copy(p).addScaledVector(side, sx * w).addScaledVector(up, sy * h);
    const rn = ctr ? new V().subVectors(q, ctr).normalize() : new V(0, 1, 0);
    const n = rn.multiplyScalar(0.75).addScaledVector(fn, 0.25 * Math.sign(fn.dot(rn) || 1)).normalize();
    const uu = mirror ? 0.5 - sx : sx + 0.5;
    const k = shade * (0.85 + 0.15 * sy);
    ids.push(L.v(q, n, u0 + e + uu * (0.5 - 2 * e), v0 + e + sy * (0.5 - 2 * e), [k, k * (1.0 + (shade - 0.8) * 0.1), k * 0.95]));
  }
  L.i.push(ids[0], ids[1], ids[2], ids[0], ids[2], ids[3]);
}

/**
 * Дерево. o: { seed, q: 0 низко ... 3 ультра, h: высота (м) }.
 * Возвращает { wood, leaves } - геометрии в метрах, основание в (0,0,0).
 */
export function makeTree(o) {
  o = o || {}; const r = rng(o.seed || 7), q = o.q === undefined ? 2 : o.q, H = o.h || 7.6;
  const W = new Acc(false), L = new Acc(true);
  const segs = [q >= 3 ? 9 : q >= 2 ? 7 : 6, q >= 3 ? 6 : q >= 2 ? 5 : 4, q >= 2 ? 4 : 3, 3];
  const cardsPer = q >= 3 ? 5 : q >= 2 ? 4 : q >= 1 ? 3 : 2;
  const crownC = new V(0, H * 0.66, 0);
  const tips = [];
  // ось ветки: изгиб к свету (вверх) и случайный «шум»; возвращает точки и радиусы
  const grow = (p0, dir, len, r0, r1, n, trop, wob) => {
    const pts = [p0.clone()], rs = [r0], d = dir.clone().normalize(), p = p0.clone();
    for (let i = 1; i <= n; i++) {
      d.x += (r() - 0.5) * wob; d.z += (r() - 0.5) * wob; d.y += trop; d.normalize();
      p.addScaledVector(d, len / n); pts.push(p.clone()); rs.push(r0 + (r1 - r0) * Math.pow(i / n, 0.9));
    }
    return { pts, rs };
  };
  const at = (b, t) => { const f = t * (b.pts.length - 1), i = Math.min(b.pts.length - 2, Math.floor(f)), k = f - i; return { p: b.pts[i].clone().lerp(b.pts[i + 1], k), r: b.rs[i] + (b.rs[i + 1] - b.rs[i]) * k, d: new V().subVectors(b.pts[i + 1], b.pts[i]).normalize() }; };
  const out = (d, ang, az) => {
    // направление под углом ang к d, повёрнутое на az вокруг d
    const a = Math.abs(d.y) > 0.9 ? new V(1, 0, 0) : new V(0, 1, 0), s = new V().crossVectors(d, a).normalize(), t = new V().crossVectors(d, s);
    return new V().copy(d).multiplyScalar(Math.cos(ang)).addScaledVector(s, Math.sin(ang) * Math.cos(az)).addScaledVector(t, Math.sin(ang) * Math.sin(az)).normalize();
  };
  // ствол: корневой наплыв + изгиб; лидер продолжается до кроны
  const trunk = grow(new V(0, -0.15, 0), new V((r() - 0.5) * 0.12, 1, (r() - 0.5) * 0.12), H * 0.78, 0.26, 0.07, 8, 0.0, 0.07);
  trunk.rs[0] = 0.36; trunk.rs[1] = Math.max(trunk.rs[1], 0.28);
  tubeAlong(W, trunk.pts, trunk.rs, segs[0]);
  const nMain = 4 + Math.floor(r() * 2), az0 = r() * 6.28;
  for (let m = 0; m < nMain; m++) {
    const t = 0.42 + m / nMain * 0.42 + r() * 0.05, s = at(trunk, t), az = az0 + m * 2.4 + (r() - 0.5) * 0.6;
    const dir = new V(Math.cos(az), 0, Math.sin(az)).multiplyScalar(Math.sin(0.7 + r() * 0.35)).add(new V(0, Math.cos(0.7 + r() * 0.35), 0)).normalize();
    const len = H * (0.32 + r() * 0.12) * (1.15 - t * 0.5);
    const b1 = grow(s.p, dir, len, s.r * 0.62, 0.03, 6, 0.06, 0.22);
    tubeAlong(W, b1.pts, b1.rs, segs[1]);
    const n2 = 3 + Math.floor(r() * 2);
    for (let k = 0; k < n2; k++) {
      const t2 = 0.3 + k / n2 * 0.65 + r() * 0.05, s2 = at(b1, t2), d2 = out(s2.d, 0.55 + r() * 0.5, r() * 6.28);
      d2.y = Math.max(d2.y, -0.15); d2.normalize();
      const b2 = grow(s2.p, d2, len * (0.42 + r() * 0.2), Math.max(0.018, s2.r * 0.7), 0.012, 4, 0.05, 0.35);
      tubeAlong(W, b2.pts, b2.rs, segs[2]);
      tips.push(b2);
    }
    tips.push({ pts: b1.pts.slice(-3), rs: b1.rs.slice(-3) });
  }
  tips.push({ pts: trunk.pts.slice(-3), rs: trunk.rs.slice(-3) });
  // листва: на каждом побеге - несколько карточек вдоль его конца, «вверх» карточки - по побегу, наружу от кроны
  for (const b of tips) {
    for (let c = 0; c < cardsPer; c++) {
      const s = at(b, 0.35 + 0.65 * (c + r()) / cardsPer), radial = new V().subVectors(s.p, crownC); radial.y *= 0.6; radial.normalize();
      const up = s.d.clone().multiplyScalar(0.5).add(radial.clone().multiplyScalar(0.5)).add(new V(0, 0.25, 0)).normalize();
      const side = out(up, Math.PI / 2, r() * 6.28);
      const w = 1.25 + r() * 0.55, h = w * (1.0 + r() * 0.25);
      const depth = Math.min(1, s.p.distanceTo(crownC) / (H * 0.4)), shade = (0.55 + 0.45 * depth) * (0.8 + 0.2 * Math.min(1, s.p.y / H)) * (0.88 + r() * 0.24);
      card(L, s.p.clone().addScaledVector(up, -0.15), up, side, w, h, Math.floor(r() * 3), crownC, shade, r() < 0.5);
    }
  }
  // внутренний слой - тёмные карточки ближе к центру, чтобы крона не просвечивала
  const inner = q >= 2 ? 16 : q >= 1 ? 10 : 6;
  for (let c = 0; c < inner; c++) {
    const th = r() * 6.28, ph = Math.acos(r() * 1.6 - 0.6), rad = 0.35 + r() * 0.35;
    const p = new V(Math.sin(ph) * Math.cos(th) * H * 0.28 * rad, Math.cos(ph) * H * 0.2 * rad, Math.sin(ph) * Math.sin(th) * H * 0.28 * rad).add(crownC);
    const up = new V().subVectors(p, crownC).normalize().add(new V(0, 0.6, 0)).normalize();
    card(L, p, up, out(up, Math.PI / 2, r() * 6.28), 1.6, 1.8, Math.floor(r() * 3), crownC, 0.45 + r() * 0.12, r() < 0.5);
  }
  return { wood: W.geo(), leaves: L.geo() };
}

/** куст ~1-1,4 м: пучок веточек от земли наружу и вверх, без древесины */
export function makeBush(o) {
  o = o || {}; const r = rng(o.seed || 31), q = o.q === undefined ? 2 : o.q, L = new Acc(true), C = new V(0, 0.45, 0);
  const n = q >= 2 ? 16 : q >= 1 ? 11 : 7;
  for (let i = 0; i < n; i++) {
    const az = i / n * 6.28 + r() * 0.4, tilt = 0.25 + r() * 0.75;
    const up = new V(Math.cos(az) * Math.sin(tilt), Math.cos(tilt), Math.sin(az) * Math.sin(tilt)).normalize();
    const p = new V(Math.cos(az) * 0.12, -0.05, Math.sin(az) * 0.12);
    const side = new V(-Math.sin(az), 0, Math.cos(az));
    const h = 0.95 + r() * 0.45;
    card(L, p, up, side, h * 0.95, h, Math.floor(r() * 3), C, (0.6 + 0.4 * (1 - Math.abs(Math.cos(tilt)) * 0.3)) * (0.85 + r() * 0.25), r() < 0.5);
  }
  return L.geo();
}

/** пучок травы: две-три скрещённые карточки 0,5-0,7 м, ячейка 3 атласа */
export function makeTuft(o) {
  o = o || {}; const r = rng(o.seed || 53), L = new Acc(true), n = o.n || 3;
  for (let i = 0; i < n; i++) {
    const az = i / n * Math.PI + r() * 0.3, side = new V(Math.cos(az), 0, Math.sin(az)), up = new V((r() - 0.5) * 0.25, 1, (r() - 0.5) * 0.25).normalize();
    const h = 0.5 + r() * 0.2;
    card(L, new V(0, -0.02, 0), up, side, h * 1.2, h, 3, null, 0.85 + r() * 0.2, r() < 0.5);
  }
  return L.geo();
}

/**
 * Листва в шейдере: обе стороны карточки освещены одинаково (нормаль не переворачивается - она смешана с
 * направлением от центра кроны), лёгкое покачивание, у каждого экземпляра своя фаза. sway - амплитуда (м).
 */
export function foliagePatch(m, uTime, sway, key) {
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = uTime;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;').replace('#include <begin_vertex>', `#include <begin_vertex>
      float ph = 0.0;
      #ifdef USE_INSTANCING
        ph = instanceMatrix[3].x * 0.37 + instanceMatrix[3].z * 0.23;
      #endif
      float sw = ${sway.toFixed(3)} * smoothstep( 0.0, 1.0, position.y * ${key === 'tree' ? '0.25 - 0.5' : '1.6'} );
      transformed.x += sin( uTime * 1.3 + ph + position.y * 0.8 + position.z * 0.6 ) * sw;
      transformed.z += cos( uTime * 1.1 + ph * 1.3 + position.x * 0.7 ) * sw * 0.7;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n  #ifdef DOUBLE_SIDED\n    normal *= faceDirection;\n  #endif');
  };
  m.customProgramCacheKey = () => 'fol9' + key;
  return m;
}

/**
 * Трава у камеры: точки газонов (x, z) раскладываются по ячейкам 16 м; при сдвиге камеры на 5 м в буфер экземпляров
 * кладутся пучки в радиусе rad (ближние - все, к краю - реже, плавно уменьшаются), один вызов отрисовки.
 */
export class GrassField {
  constructor(pts, geo, mat, rad, ground) {
    this.rad = rad; this.ground = ground; this.cell = 16; this.map = new Map(); this.last = new V(1e9, 0, 0);
    const n = pts.length / 2;
    for (let i = 0; i < n; i++) {
      const k = Math.floor(pts[2 * i] / this.cell) * 4096 + Math.floor(pts[2 * i + 1] / this.cell);
      let a = this.map.get(k); if (!a) this.map.set(k, (a = [])); a.push(i);
    }
    this.pts = pts;
    const cap = Math.min(n, Math.ceil(Math.PI * rad * rad / 2.56 * 1.3) + 64);
    this.mesh = new THREE.InstancedMesh(geo, mat, Math.max(1, cap)); this.mesh.count = 0; this.mesh.frustumCulled = false;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.mesh.name = 'grassField'; this.mesh.userData.dyn = true;
    this.mesh.receiveShadow = true; this.cap = cap; this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._s = new V(); this._p = new V(); this._y = new V(0, 1, 0);
  }
  setMap(t) { this.mesh.material.map = t; this.mesh.material.needsUpdate = true; }
  update(cam) {
    const c = cam.position; if (c.distanceToSquared(this.last) < 25) return; this.last.copy(c);
    const R = this.rad, cs = this.cell, x0 = Math.floor((c.x - R) / cs), x1 = Math.floor((c.x + R) / cs), z0 = Math.floor((c.z - R) / cs), z1 = Math.floor((c.z + R) / cs);
    let n = 0; const P = this.pts, M = this.mesh;
    for (let gx = x0; gx <= x1 && n < this.cap; gx++) for (let gz = z0; gz <= z1 && n < this.cap; gz++) {
      const a = this.map.get(gx * 4096 + gz); if (!a) continue;
      for (let j = 0; j < a.length && n < this.cap; j++) {
        const i = a[j], x = P[2 * i], z = P[2 * i + 1], d = hyp(x - c.x, z - c.z); if (d > R) continue;
        const h = (i * 2654435761 >>> 0) / 4294967296, f = d / R; if (f > 0.6 && h < (f - 0.6) * 1.6) continue; // к краю реже
        const sc = (0.75 + h * 0.6) * (1 - Math.max(0, f - 0.8) * 4);
        this._q.setFromAxisAngle(this._y, h * 40); this._s.set(sc, sc * (0.85 + ((i * 97) % 13) / 30), sc);
        this._m.compose(this._p.set(x, this.ground(x, z), z), this._q, this._s); M.setMatrixAt(n++, this._m);
      }
    }
    M.count = n; M.instanceMatrix.needsUpdate = true;
  }
}
