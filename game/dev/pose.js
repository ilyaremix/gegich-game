// 15.11: стенд поз (pose.html) - герой с оружием, камера вокруг, ползунки всех настроек хвата (chars/gunpose.js W + общие),
// живые числа (локти, ладонь на цевье, высоты) и кнопка «Скопировать JSON». Автор ставит позу руками и присылает JSON - его
// переносим в W как есть. Ползунки меняют те же объекты, что и игра (GunPose.W), поэтому видно ровно то, что будет в игре.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { bakeEnv } from '../src/render/env.js';
import { pplLoad, pplHero } from '../src/chars/people.js';
import { Hero } from '../src/chars/hero.js';
import { GunPose, W } from '../src/chars/gunpose.js';

const $ = (id) => document.getElementById(id);
const D2R = Math.PI / 180, R2D = 180 / Math.PI;
Hero.rifleMat = new THREE.MeshStandardMaterial({ color: '#2b2d31', metalness: 0.55, roughness: 0.42 });

// ---------- сцена ----------
const R = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true });
R.setPixelRatio(Math.min(2, devicePixelRatio)); R.setSize(innerWidth, innerHeight, false);
R.outputColorSpace = THREE.SRGBColorSpace; R.toneMapping = THREE.ACESFilmicToneMapping; R.shadowMap.enabled = true;
const sc = new THREE.Scene(); sc.background = new THREE.Color('#3a3f4a');
sc.environment = bakeEnv(R, { top: '#5d86c7', mid: '#cfd8e6', bot: '#565a62', glow: '#ffffff', lights: 0, lightK: 1, city: { n: 30, lit: 0, k: 1 }, seed: 7 });
sc.add(new THREE.HemisphereLight('#dfe8ff', '#4a4038', 1.4));
const sun = new THREE.DirectionalLight('#fff4e0', 2.6); sun.position.set(-3, 8, -5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -3, right: 3, top: 3, bottom: -1, near: 1, far: 30 }); sun.shadow.bias = -0.0005; sc.add(sun);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshStandardMaterial({ color: '#5a5d66', roughness: 0.8 }));
floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; sc.add(floor);
const grid = new THREE.GridHelper(6, 12, '#888', '#6a6d76'); grid.position.y = 0.002; sc.add(grid);
const cam = new THREE.PerspectiveCamera(30, innerWidth / innerHeight, 0.05, 100);
const ctl = new OrbitControls(cam, R.domElement); ctl.target.set(0, 1.0, 0); ctl.enableDamping = true;
const VIEWS = { 'Спереди': [0, 1.0, -4.4], 'Сзади': [0, 1.0, 4.4], 'Справа': [4.4, 1.0, 0], 'Слева': [-4.4, 1.0, 0], '3/4': [3.0, 1.4, -3.2], 'Сверху': [0.01, 4.8, -0.3], 'Руки вблизи': [0.9, 1.35, -1.4] };
function view(n) { const v = VIEWS[n]; cam.position.set(v[0], v[1], v[2]); ctl.target.set(0, n === 'Руки вблизи' ? 1.12 : 0.88, 0); ctl.update(); }
for (const n in VIEWS) { const b = document.createElement('button'); b.textContent = n; b.onclick = () => view(n); $('views').appendChild(b); }
view('3/4');
addEventListener('resize', () => { R.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); });

// ---------- герой ----------
await pplLoad(R, 'high', true);
const h = pplHero('gegich'); sc.add(h.root); h.root.rotation.y = 0;
h.root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } });
$('load').remove();
const GP = h.gp;
for (let i = 0; i < 10; i++) { h.move(0, 0, 0, 0); h.update(1 / 30); }
h.root.updateMatrixWorld(true);
const kS = h.bones.upperarm_r.getWorldPosition(new THREE.Vector3()).y / 1.42; // масштаб схемы (человек 1,80 м, плечевой сустав ~1,42)
// линии высот из схемы автора (кольца вокруг героя)
const RINGS = [['приклад автомата 1,40', 1.40, '#ff9d2e'], ['грудь 1,30', 1.30, '#c9a46a'], ['кисти с пистолетом 1,15', 1.15, '#ff5fa2'], ['дуло автомата 1,00', 1.0, '#ff3b3b']];
const ringG = new THREE.BufferGeometry().setFromPoints(Array.from({ length: 65 }, (_, i) => new THREE.Vector3(Math.cos(i / 64 * Math.PI * 2) * 0.62, 0, Math.sin(i / 64 * Math.PI * 2) * 0.62)));
const rings = RINGS.map(([n, y, c]) => { const l = new THREE.Line(ringG, new THREE.LineBasicMaterial({ color: c })); l.position.y = y * kS; sc.add(l); return l; });

// ---------- состояние стенда ----------
const WIDS = { deagle: 'Пистолет', ak: 'Автомат', shotgun: 'Дробовик', rpg: 'РПГ', fist: 'Без оружия' };
const G0 = { FIST: [...GunPose.FIST], TWK: GunPose.TWK, CURLK: GunPose.CURLK, PALMN: GunPose.PALMN, PALMA: GunPose.PALMA, LAX: [...GunPose.LAX] };
const W0 = JSON.parse(JSON.stringify(W));
const S = { wid: 'ak', aim: 0, speed: 0, pause: false, rings: true };
try { const sv = JSON.parse(localStorage.getItem('gegich-pose-2') || 'null'); if (sv) applyJSON(sv, true); } catch (e) { /* нет сохранения */ }
function save() { try { localStorage.setItem('gegich-pose-2', JSON.stringify(exportJSON())); } catch (e) { /* приватный режим */ } }
function exportJSON() {
  return { pose_stand: 1, W: JSON.parse(JSON.stringify(W)), G: { FIST: GunPose.FIST, TWK: GunPose.TWK, CURLK: GunPose.CURLK, PALMN: GunPose.PALMN, PALMA: GunPose.PALMA, LAX: GunPose.LAX } };
}
function applyJSON(j, quiet) {
  if (!j || typeof j !== 'object') throw new Error('не JSON стенда');
  const w = j.W || j; for (const k in w) if (W[k]) { for (const p in W[k]) delete W[k][p]; Object.assign(W[k], JSON.parse(JSON.stringify(w[k]))); }
  if (j.G) for (const k in j.G) if (k in G0) GunPose[k] = JSON.parse(JSON.stringify(j.G[k]));
  GP.refit(); if (!quiet) build();
}
function setWeapon(id) { S.wid = id; h.setWeapon(id); h.gun = id === 'ak'; build(); }

// ---------- панель ----------
const P = $('panel');
function row(parent, label, get, set, min, max, step) {
  const r = document.createElement('div'); r.className = 'row';
  const l = document.createElement('label'); l.textContent = label;
  const s = document.createElement('input'); s.type = 'range'; s.min = min; s.max = max; s.step = step;
  const n = document.createElement('input'); n.type = 'number'; n.step = step;
  const dec = step >= 1 ? 0 : step >= 0.1 ? 1 : 2, sync = () => { const v = get(); s.value = v; n.value = +v.toFixed(dec); };
  s.oninput = () => { set(+s.value); n.value = (+s.value).toFixed(dec); save(); };
  n.onchange = () => { set(+n.value); s.value = n.value; save(); };
  sync(); r.append(l, s, n); parent.appendChild(r); return r;
}
function sec(title, open) { const d = document.createElement('details'); d.open = !!open; const s = document.createElement('summary'); s.textContent = title; d.appendChild(s); P.appendChild(d); return d; }
const ens = (c, k, def) => { if (c[k] === undefined) c[k] = JSON.parse(JSON.stringify(def)); return c[k]; };
// число в объекте с переводом единиц: k - во сколько раз ползунок больше значения (градусы, сантиметры)
const num = (o, key, k = 1, def = 0) => [() => (o[key] === undefined ? def : o[key]) * k, (v) => { o[key] = v / k; }];
const arr = (o, key, i, k = 1, def) => [() => ens(o, key, def)[i] * k, (v) => { ens(o, key, def)[i] = v / k; }];

function build() {
  P.innerHTML = '';
  const hd = document.createElement('div');
  hd.innerHTML = '<h1>Стенд поз</h1><p class="hint">Крути камеру мышью (колесо - ближе), кнопки ракурсов - справа внизу. Двигай ползунки, пока поза не станет как надо, потом «Скопировать JSON» и пришли его. Всё сохраняется в браузере само.</p>';
  P.appendChild(hd);
  const top = document.createElement('div'); top.className = 'btns';
  const sel = document.createElement('select'); for (const k in WIDS) { const o = document.createElement('option'); o.value = k; o.textContent = WIDS[k]; sel.appendChild(o); }
  sel.value = S.wid; sel.onchange = () => setWeapon(sel.value);
  const bc = document.createElement('button'); bc.className = 'main'; bc.id = 'copy'; bc.textContent = 'Скопировать JSON'; bc.onclick = copyJSON;
  const bp = document.createElement('button'); bp.textContent = 'Вставить JSON'; bp.onclick = pasteJSON;
  const br = document.createElement('button'); br.textContent = 'Сбросить к игре'; br.onclick = () => { applyJSON({ W: W0, G: G0 }, true); try { localStorage.removeItem('gegich-pose-2'); } catch (e) { /* - */ } build(); };
  top.append(sel, bc, bp, br); P.appendChild(top);
  const m = sec('Режим', true);
  row(m, 'Прицел (0 - наготове)', () => S.aim, (v) => { S.aim = v; }, 0, 1, 0.05);
  row(m, 'Скорость шага, м/с', () => S.speed, (v) => { S.speed = v; }, 0, 6, 0.1);
  const pr = document.createElement('div'); pr.className = 'btns';
  const bpz = document.createElement('button'); bpz.textContent = S.pause ? 'Продолжить дыхание' : 'Заморозить позу'; bpz.onclick = () => { S.pause = !S.pause; bpz.textContent = S.pause ? 'Продолжить дыхание' : 'Заморозить позу'; };
  const brg = document.createElement('button'); brg.textContent = 'Линии высот вкл/выкл'; brg.onclick = () => { S.rings = !S.rings; for (const r of rings) r.visible = S.rings; };
  pr.append(bpz, brg); m.appendChild(pr);
  const c = W[S.wid];
  if (!c) { const d = document.createElement('p'); d.className = 'hint'; d.textContent = 'Без оружия - ползунков хвата нет (выбери оружие).'; P.appendChild(d); return; }
  const g = sec('Где оружие (наготове)', true);
  if (c.sh) {
    row(g, 'Приклад вправо, см', ...arr(c, 'sh', 0, 100), -25, 25, 0.5);
    row(g, 'Приклад вверх, см', ...arr(c, 'sh', 1, 100), -25, 25, 0.5);
    row(g, 'Приклад вперёд, см', ...arr(c, 'sh', 2, 100), -10, 40, 0.5);
    const p = document.createElement('p'); p.className = 'hint'; p.textContent = 'Приклад считается от правого плечевого сустава.'; g.appendChild(p);
  } else {
    row(g, 'Рукоять вправо, см', ...arr(c, 'rdy', 0, 100), -30, 40, 0.5);
    row(g, 'Рукоять вверх, см', ...arr(c, 'rdy', 1, 100), -50, 30, 0.5);
    row(g, 'Рукоять вперёд, см', ...arr(c, 'rdy', 2, 100), 0, 70, 0.5);
    const p = document.createElement('p'); p.className = 'hint'; p.textContent = 'Рукоять считается от середины груди.'; g.appendChild(p);
  }
  row(g, 'Ствол вниз, °', ...num(c, 'rdyDn', R2D), -10, 85, 1);
  row(g, 'Ствол влево, °', ...num(c, 'rdyIn', R2D), -45, 60, 1);
  row(g, 'Завал оружия, °', ...num(c, 'roll', R2D), -60, 60, 1);
  const a = sec('Прицел (правая кнопка)');
  row(a, 'Рукоять вправо, см', ...arr(c, 'aim', 0, 100), -20, 40, 0.5);
  row(a, 'Рукоять вверх, см', ...arr(c, 'aim', 1, 100), -30, 40, 0.5);
  row(a, 'Рукоять вперёд, см', ...arr(c, 'aim', 2, 100), -20, 70, 0.5);
  const b = sec('Корпус, ноги, голова', true);
  row(b, 'Корпус вперёд, °', ...num(c, 'lean', R2D), -10, 30, 0.5);
  row(b, 'Вполоборота, °', ...num(c, 'tw', R2D), -20, 45, 0.5);
  row(b, 'Присед, см', ...num(c, 'knee', 100), -4, 10, 0.1);
  row(b, 'Голова вверх, °', ...num(c, 'head', R2D), -30, 40, 0.5);
  row(b, 'Левое плечо вперёд, °', ...num(c, 'clv', R2D), -10, 40, 0.5);
  row(b, 'Правое плечо (доля)', ...num(c, 'clvR', 1, 0.4), -1, 1.5, 0.01);
  const e = sec('Локти', true);
  row(e, 'Правый: в сторону', ...arr(c, 'poleR', 0, 1, [0.45, 0.05]), -0.5, 1.5, 0.01);
  row(e, 'Правый: вперёд', ...arr(c, 'poleR', 1, 1, [0.45, 0.05]), -1, 1, 0.01);
  row(e, 'Левый: в сторону', ...arr(c, 'poleL', 0, 1, [0.45, 0.05]), -0.5, 1.5, 0.01);
  row(e, 'Левый: вперёд', ...arr(c, 'poleL', 1, 1, [0.45, 0.05]), -1, 1, 0.01);
  const k = sec('Кисти и пальцы');
  if (c.lc) {
    row(k, 'Левая ладонь: вверх (доля)', ...num(c, 'palmUp', 1, 0.6), 0, 1, 0.01);
    row(k, 'Обхват: радиус, см', ...num(c, 'lr', 100, 0.03), 1, 10, 0.1);
    row(k, 'Цевьё вперёд, см', ...arr(c, 'lc', 2, 100), -20, 40, 0.5);
  }
  row(k, 'Левая ладонь глубже, см', ...num(c, 'palmN', 100, GunPose.PALMN), -1, 5, 0.1);
  if (!c.lc) {
    row(k, 'Пальцы левой: вправо', ...arr(c, 'lax', 0, 1, GunPose.LAX), -1, 1, 0.01);
    row(k, 'Пальцы левой: вперёд', ...arr(c, 'lax', 1, 1, GunPose.LAX), -1, 1, 0.01);
    row(k, 'Пальцы левой: вверх', ...arr(c, 'lax', 2, 1, GunPose.LAX), -1, 1, 0.01);
  }
  row(k, 'Сжатие левой', ...num(c, 'curlL', 1, 1), 0, 1.6, 0.01);
  row(k, 'Сжатие правой (все)', () => GunPose.CURLK, (v) => { GunPose.CURLK = v; }, 0, 1.6, 0.01);
  row(k, 'Скрутка: доля предплечья', () => GunPose.TWK, (v) => { GunPose.TWK = v; }, 0, 1, 0.01);
  row(k, 'Оружие в кулаке: к пальцам', () => GunPose.FIST[0], (v) => { GunPose.FIST[0] = v; GP.refit(); }, 0, 1.5, 0.01);
  row(k, '... к ладони, см', () => GunPose.FIST[1] * 100, (v) => { GunPose.FIST[1] = v / 100; GP.refit(); }, -3, 10, 0.1);
  row(k, '... к большому, см', () => GunPose.FIST[2] * 100, (v) => { GunPose.FIST[2] = v / 100; GP.refit(); }, -5, 5, 0.1);
  const bo = sec('Кости корпуса - добавка, °');
  const BN = { spine_02: 'Поясница', spine_03: 'Грудь', neck_01: 'Шея', Head: 'Голова', clavicle_l: 'Ключица лев.', clavicle_r: 'Ключица прав.' };
  for (const bn in BN) for (const [i, ax] of [[0, 'вперёд'], [1, 'поворот'], [2, 'вбок']]) {
    row(bo, BN[bn] + ': ' + ax, () => ((c.bones && c.bones[bn]) ? c.bones[bn][i] : 0), (v) => { const B = ens(c, 'bones', {}); const t = B[bn] || (B[bn] = [0, 0, 0]); t[i] = v; }, -40, 40, 0.5);
  }
}
function modal(title, text, onOk) {
  $('mtitle').textContent = title; $('mtext').value = text; $('modal').style.display = 'flex';
  $('mok').onclick = () => { try { if (onOk) onOk($('mtext').value); $('modal').style.display = 'none'; } catch (e) { $('mtitle').textContent = 'Ошибка: ' + e.message; } };
  $('mcancel').onclick = () => { $('modal').style.display = 'none'; };
}
function copyJSON() {
  const t = JSON.stringify(exportJSON(), null, 1);
  try { navigator.clipboard.writeText(t); } catch (e) { /* без доступа к буферу - текст в окне */ }
  modal('JSON скопирован (если нет - выдели текст ниже и скопируй). Пришли его в чат:', t, null);
  $('mtext').select();
}
function pasteJSON() { modal('Вставь JSON стенда:', '', (t) => applyJSON(JSON.parse(t))); }
build(); setWeapon(S.wid);

// ---------- живые числа ----------
const _v = new THREE.Vector3(), _q = new THREE.Quaternion(), muzZ = {};
function info() {
  const ck = GP.check(), d = GP.lastD, c = W[S.wid];
  const lines = [`<b>${WIDS[S.wid]}</b> - цели схемы: <span class="ok">в цели</span> / <span class="bad">мимо</span>`];
  if (!ck || !d || !c) { $('info').innerHTML = lines.join('<br>') + '<br>оружие не в руках'; return; }
  const hold = d.g.parent, mesh = hold.children.find((o) => o.isMesh);
  if (mesh && muzZ[S.wid] === undefined) { mesh.geometry.computeBoundingBox(); muzZ[S.wid] = mesh.geometry.boundingBox.max.z; }
  const mz = mesh ? new THREE.Vector3(0, 0.01, muzZ[S.wid]).applyMatrix4(mesh.matrixWorld) : null;
  hold.getWorldQuaternion(_q); _v.set(0, 0, 1).applyQuaternion(_q);
  const dn = Math.asin(-_v.y) * R2D, y = (o) => o.getWorldPosition(new THREE.Vector3()).y;
  const hy = (y(h.bones.hand_r) + y(h.bones.hand_l)) / 2;
  const tag = (v, lo, hi) => `<span class="${v >= lo && v <= hi ? 'ok' : 'bad'}">${typeof v === 'number' ? (Math.abs(v) < 10 ? v.toFixed(2) : Math.round(v)) : v}</span>`;
  // цели схемы автора (зелёный - в цели, красный - нет)
  const T = S.wid === 'deagle' ? { eR: [108, 132], eL: [108, 132], dn: [35, 45], mz: [1.04, 1.16], hands: [1.12, 1.20] } : { eR: [60, 100], eL: [140, 175], dn: [30, 40], mz: [0.95, 1.10], hands: [0, 9] };
  lines.push(`Локоть правый ${tag(ck.elbowR, T.eR[0], T.eR[1])}°, левый ${tag(ck.elbowL, T.eL[0], T.eL[1])}°`);
  lines.push(`Левая ладонь до цевья ${tag(ck.left * 100, 0, 3)} см`);
  lines.push(`Ствол вниз ${tag(dn, T.dn[0], T.dn[1])}°`);
  if (mz) lines.push(`Дуло на высоте ${tag(mz.y, T.mz[0] * kS, T.mz[1] * kS)} м`);
  if (d.k && c.sh) lines.push(`Приклад на высоте ${tag(y(d.k), 1.33 * kS, 1.45 * kS)} м`);
  lines.push(`Кисти на высоте ${tag(hy, T.hands[0] * kS, T.hands[1] * kS)} м`);
  lines.push(`Запястья скручены: ${Math.round(ck.twistR)}° / ${Math.round(ck.twistL)}°`);
  lines.push(`Колени ${Math.round(ck.kneeL)}° / ${Math.round(ck.kneeR)}°, голова ${Math.round(ck.headPitch)}°`);
  lines.push('<span style="color:#9a9ca6">Кольца: <span style="color:#ff9d2e">приклад 1,40</span>, <span style="color:#c9a46a">грудь 1,30</span>, <span style="color:#ff5fa2">кисти пистолета 1,15</span>, <span style="color:#ff3b3b">дуло 1,00</span> (×масштаб)</span>');
  $('info').innerHTML = lines.join('<br>');
}

// ---------- цикл ----------
let last = performance.now(), it = 0, frozen = null;
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (S.pause) { if (!frozen) frozen = [h.idleT || 0, h.brT || 0]; h.idleT = frozen[0] - dt; h.brT = frozen[1] - dt; } else frozen = null;
  h.move(S.speed, 0, S.aim, 0); h.update(dt);
  ctl.update(); R.render(sc, cam);
  if ((it++ & 7) === 0) info();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
window.__pose = { h, W, W0, GunPose, S, exportJSON, applyJSON, setWeapon };
