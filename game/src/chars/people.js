// Люди в игре (этап 9.2): настоящие 3D-модели людей Microsoft Rocketbox (MIT) из .glb - Гегич, ДПС, ОМОН, Вася, гопники,
// бандиты, прохожие и прохожие-женщины (models.js); скелет и анимации - kit.bin (UAL). Своих «человечков из фигур»
// больше нет: пока модели не пришли, людей просто не видно (PPL.ready = false), сбой загрузки - в индикаторе в углу экрана.
import { loadKit, kitAdd } from './kit.js';
import { realMat } from './mats.js';
import { skinDetail } from './skin.js';
import { loadHand } from './fphand.js';
import { Hero } from './hero.js';
import { Crowd, FLAG } from './crowd.js';
import { loadModels, MODELS, ROSTER, peopleDir, PEOPLE_PC } from './models.js';
import { hyp } from '../core/fmath.js'; // 14: быстрый корень вместо Math.hypot

export { FLAG, MODELS };
export const PPL = { kit: null, ready: false, err: null, mats: {}, maps: {}, pbr: true, full: false, men: [], women: [], loaded: [] };
const MEN = ['man1', 'man2', 'man3'], WOMEN = ['woman1', 'woman2', 'woman3'];

/** Загрузка: kit.bin (скелет, клипы), потом модели .glb по важности. Готово, когда пришли все (или не пришли) - но Гегич обязателен */
export function pplLoad(renderer, preset, pbr, skinSize) {
  PPL.pbr = pbr;
  // 9.4: на «Ультра» (ПК) - чёткие текстуры и полные сетки толпы вблизи; атлас полицейских 6 плиток x 1024 - нужна текстура до 6144
  PPL.full = preset === 'ultra' && renderer.capabilities.maxTextureSize >= 8192;
  if (PPL.full) peopleDir(PEOPLE_PC);
  if (pbr) skinDetail(renderer, skinSize || (preset === 'high' || preset === 'ultra' ? 2048 : 1024)); // 9.3: микрорельеф кожи (поры, складки); 11: на телефоне 1024
  const low = preset === 'low', keys = Object.keys(ROSTER).sort((a, b) => ROSTER[a].prio - ROSTER[b].prio)
    .filter((k) => !(low && /^(man3|woman3|bandit2)$/.test(k))); // на Низко - меньше разных прохожих (память, загрузка)
  loadHand().catch(() => { /* без кистей 1-го лица - останутся рукава (ошибка видна в индикаторе) */ });
  return loadKit().then((kit) => {
    PPL.kit = kit;
    return loadModels(keys, (key, d) => {
      kitAdd(kit, key, d);
      if (d.map) renderer.initTexture(d.map);
      if (d.nmap && pbr) renderer.initTexture(d.nmap);
      PPL.maps[key] = { a: d.map, n: pbr ? d.nmap : null };
      PPL.mats[key] = realMat(pbr, d.map, pbr ? d.nmap : null);
      PPL.loaded.push(key);
    });
  }).then(() => {
    PPL.men = MEN.filter((k) => PPL.mats[k]); PPL.women = WOMEN.filter((k) => PPL.mats[k]);
    if (!PPL.mats.gegich) throw new Error('не загрузилась модель Гегича');
    PPL.ready = true;
    return PPL;
  }).catch((e) => { PPL.err = e; if (window.console) console.error('персонажи:', e); });
}

/** роли героев -> модели (если какой-то нет - Гегич) */
const HERO_MODEL = { gegich: 'gegich', cop: 'cop', vasya: 'vasya', swat: 'swat', thug: 'thug', bandit: 'bandit', bandit2: 'bandit2' };
/** друзья и боты-игроки - разные люди (по номеру игрока), сам игрок - всегда Гегич */
export const PAL_MODELS = ['vasya', 'man3', 'bandit2', 'man2', 'thug'];
export function pplModel(id) { const k = HERO_MODEL[id] || id; return PPL.mats[k] ? k : 'gegich'; }
/** 7.17: материал настоящего автомата в руке героев (кузовной материал машин) */
export function pplRifle(mat) { Hero.rifleMat = mat; }
export function pplHero(id) { const k = pplModel(id), h = new Hero(PPL.kit, k, PPL.mats[k]); h.role = id; h.model = k; return h; }

export function pplCrowd(scene, n, shadows, near) {
  return new Crowd(PPL.kit, scene, { n, full: PPL.full, pbr: PPL.pbr, models: PPL.loaded.filter((k) => PPL.kit.geo[k + '0']), maps: PPL.maps, shadows, near: near || 26, far: 170 });
}

/* ---------- внешность прохожих: модель (мужчина или женщина), остальное - у модели своё ---------- */
export function npcLook(i, rnd) {
  const r = rnd || Math.random, f = PPL.women.length && r() < 0.46, L = f ? PPL.women : PPL.men;
  return { sx: f ? 'f' : 'm', mdl: L.length ? L[Math.floor(r() * L.length)] : (PPL.men[0] || 'gegich'), top: 0, bot: 0, shoe: 0, hair: 0, skin: 0, style: 1, flags: 0 };
}
/** бандит: модели бандитов, автомат */
export function banditLook(i) {
  const L = ['bandit', 'bandit2', 'thug'].filter((k) => PPL.mats[k]);
  return { sx: 'm', mdl: L.length ? L[(i || 0) % L.length] : 'gegich', top: 0, bot: 0, shoe: 0, hair: 0, skin: 0, style: 1, flags: FLAG.gun };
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
    // 15.7: плавание - в движении тело ложится на воду (кроль - беговой цикл горизонтально), на месте - вертикально, «болтает ногами»
    const sw = st.swim || 0, spd0 = hyp(st.vx, st.vz), lie = (this.lie = (this.lie || 0) + ((sw > 0.5 && spd0 > 0.6 ? 1 : 0) - (this.lie || 0)) * Math.min(1, dt * 4));
    R.rotation.order = 'YXZ'; R.position.set(st.x, st.y + 1.42 * lie * sw, st.z); R.rotation.set(-1.32 * lie * sw, st.a, 0);
    if (st.wid) h.setWeapon(st.wid); else h.gun = st.gun !== false; // этап 8: оружие песочницы
    if (sw > 0.5) { h.gun = false; h.aimTwist(0, 0, 0); h.move(lie > 0.5 ? Math.max(5.5, spd0 * 2.4) : 1.3, 0, 0, 0); h.update(dt); return false; }
    h.aimTwist(st.twY || 0, st.twP || 0, st.tw || 0);
    // падение: сбили - удар о землю и подъём; убит - лежит
    if (st.dead) { if (this.st !== 'dead') { this.st = 'dead'; h.play('death', { fade: 0.08, hold: true }); } }
    else if (st.down > 0) { if (this.st !== 'down') { this.st = 'down'; h.play('knock', { fade: 0.06, speed: 1.3, hold: true }); } else if (st.down < 0.95 && h.fullName !== 'getup') h.play('getup', { fade: 0.15, speed: 1.7 }); }
    else if (this.st === 'dead' || this.st === 'down') { this.st = 'ok'; if (h.fullName !== 'getup') h.release(0.25); }
    const sp = hyp(st.vx, st.vz), mv = sp > 0.3 ? normA(Math.atan2(-st.vx, -st.vz) - st.a) : 0;
    h.move(sp, mv, st.aim || 0, st.pitch || 0);
    h.update(dt);
    return false;
  }
}
function normA(a) { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; }
function lerpA(a, b, k) { return a + normA(b - a) * k; }
