// Люди в игре (этап 4, модели - этап 9): Soldier (игрок, ППС, ОМОН), Xbot (мужчины, гопники, бандиты), Michelle (женщины).
// Если набор не загрузился (нет сети, старый телефон) - игра остаётся со старыми фигурками (PPL.ready = false).
import * as THREE from 'three';
import { loadKit, texUrl } from './kit.js';
import { mixMat, prepTex } from './mats.js';
import { Hero } from './hero.js';
import { Crowd, FLAG } from './crowd.js';

export { FLAG };
export const PPL = { kit: null, ready: false, err: null, mats: {}, crowdMaps: null, nmaps: null, pbr: true };

/** Загрузка набора и текстур под пресет (этап 9: модели Mixamo - Soldier, Xbot, Michelle; Высоко и Ультра - текстуры 1k, иначе 512) */
export function pplLoad(renderer, preset, pbr) {
  const hi = preset === 'ultra' || preset === 'high';
  PPL.pbr = pbr;
  const tex = (name, srgb) => new Promise((res) => {
    const url = texUrl(name); if (!url) { res(null); return; }
    const t = new THREE.TextureLoader().load(url, () => { renderer.initTexture(t); res(t); }, undefined, () => res(null));
    prepTex(t, renderer, srgb);
  });
  const s1 = hi ? '1k' : '512';
  return loadKit().then((kit) => Promise.all([
    tex('sol_a' + s1, true), pbr ? tex('sol_n' + s1, false) : null, tex('mi_a' + s1, true), pbr ? tex('mi_n' + s1, false) : null,
    tex('xb_a', true), pbr ? tex('xb_n', false) : null,
  ]).then(([sa, sn, ma, mn, xa, xn]) => {
    PPL.kit = kit;
    PPL.mats = { sol: mixMat(pbr, sa, sn), mi: mixMat(pbr, ma, mn) };
    PPL.crowdMaps = { sol: { a: sa, n: sn }, mi: { a: ma, n: mn }, xb: { a: xa, n: xn } };
    PPL.ready = true;
    return PPL;
  })).catch((e) => { PPL.err = e; if (window.console) console.error('персонажи:', e); });
}

/** этап 9: прежние наряды (Гегич, ДПС, Вася) - теперь все на модели Soldier; Michelle - для женщин */
const HERO_MODEL = { gegich: 'sol', cop: 'sol', vasya: 'sol', sol: 'sol', soldier: 'sol', mi: 'mi', michelle: 'mi' };
/** 7.17: материал настоящего автомата в руке героев (кузовной материал машин) */
export function pplRifle(mat) { Hero.rifleMat = mat; }
export function pplHero(id) { const k = HERO_MODEL[id] || 'sol'; const h = new Hero(PPL.kit, k, PPL.mats[k]); h.mix = true; h.role = id; return h; }

export function pplCrowd(scene, n, shadows, near) {
  return new Crowd(PPL.kit, scene, { n, pbr: PPL.pbr, maps: PPL.crowdMaps, shadows, near: near || 26, far: 170 });
}

/* ---------- внешность прохожих: зимний Петербург, куртки и пальто тёмные, иногда яркие ---------- */
const TOPS = [0x23262e, 0x2b3a55, 0x3c4a3a, 0x5a2a2e, 0x1d1d22, 0x6b6f78, 0xb9a27a, 0x8a5a3a, 0x355c7d, 0xc0392b, 0x2a6f6f, 0x5d4a6e, 0xd9d4c7, 0x7a1f2b, 0x3f3f46, 0xe0a030];
const BOTS = [0x2d3e5c, 0x1d1f26, 0x28282e, 0x3d4250, 0x55565c, 0x4a3f33, 0x2b3448, 0x6b5a45];
const SHOES = [0x1b1b1e, 0x2a2420, 0xe8e8e8, 0x3a2a20, 0x202226, 0xd8d8d8];
const HAIRS = [0x16100c, 0x2a1a10, 0x3d2817, 0x5a3c22, 0x8a6a40, 0xc9a86a, 0x9a9a9a, 0x6b2a18];
export function npcLook(i, rnd) {
  const r = rnd || Math.random, pick = (a) => a[Math.floor(r() * a.length)];
  const sx = r() < 0.48 ? 'f' : 'm', hat = r() < 0.28;
  // у мужчин: 1 пробор, 2 коротко, 3 борода; у женщин: 1 длинные, 2 пучки, 3 коротко; под шапкой - коротко
  const style = hat ? (sx === 'm' ? 2 : 3) : 1 + Math.floor(r() * 3);
  return { sx, mdl: sx === 'f' ? 'mi' : 'xb', top: pick(TOPS), bot: pick(BOTS), shoe: pick(SHOES), hair: pick(HAIRS), skin: r() < 0.82 ? r() * 0.12 : 0.25 + r() * 0.5, style, flags: hat ? FLAG.hat : 0 };
}
/** бандит: чёрный спортивный костюм, балаклава, перчатки, автомат */
export function banditLook(i) {
  return { sx: 'm', mdl: 'xb', top: 0x16171c, bot: 0x16171c, shoe: 0xe8e8e8, hair: 0x111111, skin: 0, style: 2, flags: FLAG.gun | FLAG.mask };
}

/* ---------- анимация героя по состоянию игрока ----------
   st: {x, y, z, a (курс), vx, vz, aim 0..1, pitch, down (сбит машиной), dead, gun}
   Возвращает true, пока идёт посадка/выход (держатель root виден). */
export class Rider {
  constructor(hero) { this.h = hero; this.mode = 'foot'; this.t = 0; this.prev = null; }
  /** вышел из машины: сидячая поза -> встаёт у двери. car: {x, z, a} */
  exitCar(car) {
    const h = this.h, a = car.a, lx = -Math.cos(a), lz = Math.sin(a);
    this.mode = 'exit'; this.t = 0; this.door = { x: car.x + lx * 1.15, z: car.z + lz * 1.15, yaw: a + Math.PI / 2, a };
    h.play('sitout', { fade: 0, speed: 1.35, then: () => { this.mode = 'foot'; } });
  }
  /** сел в машину: подходит к двери, садится спиной в салон, исчезает */
  enterCar(from, car) {
    const h = this.h, a = car.a, lx = -Math.cos(a), lz = Math.sin(a);
    this.mode = 'enter'; this.t = 0; this.from = { x: from.x, z: from.z, y: from.y, yaw: from.a };
    this.door = { x: car.x + lx * 1.1, z: car.z + lz * 1.1, yaw: a + Math.PI / 2, a, cx: car.x + lx * 0.45, cz: car.z + lz * 0.45 };
    h.play('sitin', { fade: 0.12, speed: 1.6, hold: true });
  }
  update(dt, st, ground) {
    const h = this.h, R = h.root;
    if (this.mode === 'enter') {
      this.t += dt; const D = this.door, F = this.from, k = Math.min(1, this.t / 0.22), k2 = Math.min(1, Math.max(0, (this.t - 0.25) / 0.4));
      const x = F.x + (D.x - F.x) * k + (D.cx - D.x) * k2, z = F.z + (D.z - F.z) * k + (D.cz - D.z) * k2;
      R.position.set(x, ground(x, z), z); R.rotation.set(0, lerpA(F.yaw, D.yaw, k) + (D.a - D.yaw) * k2 * 0, 0);
      h.move(0, 0, 0, 0); h.update(dt);
      if (this.t > 0.75) { this.mode = 'car'; R.visible = false; }
      return this.mode === 'enter';
    }
    if (this.mode === 'car') { R.visible = false; return false; }
    R.visible = true;
    if (this.mode === 'exit') {
      this.t += dt; const D = this.door;
      R.position.set(st.x, st.y, st.z); R.rotation.set(0, lerpA(D.yaw, st.a, Math.min(1, Math.max(0, (this.t - 0.35) / 0.3))), 0);
      h.move(0, 0, 0, 0); h.update(dt);
      if (this.t > 0.9) { this.mode = 'foot'; h.release(0.2); }
      return true;
    }
    R.position.set(st.x, st.y, st.z); R.rotation.set(0, st.a, 0);
    if (st.wid) h.setWeapon(st.wid); else h.gun = st.gun !== false; // этап 8: оружие песочницы
    h.aimTwist(st.twY || 0, st.twP || 0, st.tw || 0);
    // падение: сбили - удар о землю и подъём; убит - лежит
    if (st.dead) { if (this.st !== 'dead') { this.st = 'dead'; h.play('death', { fade: 0.08, hold: true }); } }
    else if (st.down > 0) { if (this.st !== 'down') { this.st = 'down'; h.play('knock', { fade: 0.06, speed: 1.3, hold: true }); } else if (st.down < 0.95 && h.fullName !== 'getup') h.play('getup', { fade: 0.15, speed: 1.7 }); }
    else if (this.st === 'dead' || this.st === 'down') { this.st = 'ok'; if (h.fullName !== 'getup') h.release(0.25); }
    const sp = Math.hypot(st.vx, st.vz), mv = sp > 0.3 ? normA(Math.atan2(-st.vx, -st.vz) - st.a) : 0;
    h.move(sp, mv, st.aim || 0, st.pitch || 0);
    h.update(dt);
    return false;
  }
}
function normA(a) { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; }
function lerpA(a, b, k) { return a + normA(b - a) * k; }
