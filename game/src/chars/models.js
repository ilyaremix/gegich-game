// Этап 9.2: люди - настоящие 3D-модели (Microsoft Rocketbox, MIT), загрузка .glb через THREE.GLTFLoader.
// Файлы - game/public/people/v1/*.glb (tools/assets/people/rocketbox.py: FBX -> пересадка на скелет игры -> glb):
// кости с именами UE в порядке скелета игры, поза покоя игры (поэтому на них играют все клипы UAL и оружие держится
// в кисти hand_r), меши body (герой) и lod0/lod1 (толпа), один материал: атлас цвета (альфа - волосы и ресницы) +
// карта «RG нормаль, B шероховатость». Нормали int8, UV uint16, веса uint8 (KHR_mesh_quantization), текстуры webp.
// Откуда: сначала CDN jsDelivr (тот же репозиторий на GitHub), если за 2,5 с не ответил или ошибка - параллельно с
// GitHub Pages (рядом с игрой); берётся первый, кто отдал файл целиком. Состояние каждого файла - MODELS.status
// (индикатор в углу экрана, ui/modelstatus.js).
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { assetLog } from '../core/assetlog.js';

export const PEOPLE_VER = 'v5';
/** 9.4: комплект для ПК («Ультра»): текстуры Гегича 2048, остальных 1024 (у v2 - 1024 / 512) */
export const PEOPLE_PC = 'v5u';
let DIR = PEOPLE_VER;
export function peopleDir(d) { DIR = d; MODELS.dir = d; }
const REPO = 'ilyaremix/gegich-game';
/** роли моделей: герои (полная сетка, текстуры 1k у Гегича) и толпа (lod0/lod1) */
export const ROSTER = {
  gegich: { label: 'Гегич', prio: 0 }, cop: { label: 'ДПС / ППС', prio: 1 }, thug: { label: 'гопник', prio: 1 }, bandit: { label: 'бандит', prio: 1 },
  swat: { label: 'ОМОН', prio: 2 }, bandit2: { label: 'бандит', prio: 2 }, man1: { label: 'прохожий', prio: 2 }, woman1: { label: 'прохожая', prio: 2 },
  man2: { label: 'прохожий', prio: 3 }, woman2: { label: 'прохожая', prio: 3 }, vasya: { label: 'Вася', prio: 3 }, man3: { label: 'прохожий', prio: 4 }, woman3: { label: 'прохожая', prio: 4 },
};
export const MODELS = { status: {}, loaded: {}, onChange: null, done: false, t0: 0, dir: PEOPLE_VER };

/** 16.9: новая модель Гегича (Quaternius UBC, этап 16: кости-скрутки и помощник плеча, руки по анатомии) - people/v6 (v6u - ПК).
 *  Прежняя (MetaHuman, v5/v5u) - по настройке «новая модель Гегича» (выкл) или #hero=old. Остальные люди - как были. */
export const HERO16 = { on: true, dir: 'v6', dirPC: 'v6u' };
try { const p = JSON.parse(localStorage.getItem('gegich_prefs') || '{}'); if (p.hero16 === false) HERO16.on = false; } catch (e) { /* приватный режим */ }
if (/hero=old/.test(location.hash)) HERO16.on = false; else if (/hero=new/.test(location.hash)) HERO16.on = true;
function dirFor(key) { return key === 'gegich' && HERO16.on ? (DIR === PEOPLE_PC ? HERO16.dirPC : HERO16.dir) : DIR; }

/** папка с моделями: рядом с игрой (GitHub Pages / локальный сервер) и на CDN */
function bases(key) {
  const D = dirFor(key);
  const local = new URL((/\/dev\//.test(location.pathname) ? '../' : '') + 'people/' + D + '/', document.baseURI).href; // dev/ - витрины без игры
  const m = location.hostname.endsWith('github.io') ? location.pathname.match(/^\/[^/]+\/(.*?)[^/]*$/) : null;
  const cdn = m || /cdn/.test(location.hash) ? 'https://cdn.jsdelivr.net/gh/' + REPO + '@main/' + (m ? m[1] : '') + 'people/' + D + '/' : null;
  return { local, cdn };
}

export function set(key, o) { MODELS.status[key] = Object.assign(MODELS.status[key] || { key }, o); if (MODELS.onChange) MODELS.onChange(MODELS.status); }

/** скачать файл: CDN, через 2,5 с (или сразу после его ошибки) - ещё и с GitHub Pages; первый целый ответ выигрывает */
function fetchModel(key, file) {
  const B = bases(key), errs = [];
  return new Promise((resolve, reject) => {
    let done = false, left = 0, localStarted = false; const ctrls = [];
    const go = (url, src) => {
      left++; const ac = new AbortController(); ctrls.push(ac); const t0 = performance.now();
      fetch(url, { signal: ac.signal, mode: 'cors' }).then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.arrayBuffer(); })
        .then((buf) => { if (done) return; done = true; ctrls.forEach((c) => c !== ac && c.abort()); resolve({ buf, src, url, ms: performance.now() - t0 }); })
        .catch((e) => {
          if (done) return; errs.push(src + ': ' + (e.name === 'TypeError' ? 'нет ответа (сеть, CORS или блокировка)' : e.message)); left--;
          if (src === 'jsDelivr' && !localStarted) startLocal();
          if (left === 0 && localStarted) reject(new Error(errs.join('; ')));
        });
    };
    const startLocal = () => { if (localStarted) return; localStarted = true; go(B.local + file, 'GitHub Pages'); };
    if (B.cdn) { go(B.cdn + file, 'jsDelivr'); setTimeout(() => { if (!done) startLocal(); }, 2500); } else startLocal();
  });
}

const loader = new GLTFLoader();
/** загрузить модели (ключи в порядке важности), вызывать после loadKit. ready(key, data) - по мере загрузки */
export async function loadModels(keys, ready) {
  MODELS.t0 = performance.now();
  let manifest = {};
  keys.forEach((k) => set(k, { label: (ROSTER[k] || {}).label || k, state: 'wait' }));
  const one = async (key) => {
    const file = key + '.glb';
    set(key, { state: 'load', file });
    try {
      const r = await fetchModel(key, file);
      const sp = splitGlb(r.buf), [g, tex] = await Promise.all([loader.parseAsync(sp.glb, ''), Promise.all(sp.images.map(decodeImage))]);
      const d = parseModel(key, g, tex);
      if (d.hero16) { // 16.9: руки в клипах с локтем-петлёй для новой модели (tools/hero16/clips16.py); нет файла - клипы как у всех
        try { const c = await fetchModel(key, key + '.clips.bin'); d.clipFix = parseClipFix(c.buf); }
        catch (e) { assetLog('клипы', key + '.clips.bin', 'этап 16', false, { note: String(e && e.message || e) }); }
      }
      set(key, { state: 'ok', src: r.src, kb: Math.round(r.buf.byteLength / 1024), ms: Math.round(r.ms), tris: d.tris, name: (g.parser.json.extras || {}).source });
      assetLog('модель', file + ' (' + (ROSTER[key] || {}).label + ')', ((g.parser.json.extras || {}).source || 'Microsoft Rocketbox') + ', ' + ((g.parser.json.extras || {}).license || 'MIT') + '; ' + r.src, true, { ms: r.ms, bytes: r.buf.byteLength, url: r.url });
      MODELS.loaded[key] = d; if (ready) ready(key, d);
    } catch (e) {
      set(key, { state: 'err', err: String(e && e.message || e) });
      assetLog('модель', file, 'Microsoft Rocketbox', false, { note: String(e && e.message || e) });
    }
  };
  // по 4 сразу, по порядку важности
  const q = keys.slice(); const run = async () => { while (q.length) await one(q.shift()); };
  await Promise.all([run(), run(), run(), run()]);
  MODELS.done = true; if (MODELS.onChange) MODELS.onChange(MODELS.status);
  return MODELS.loaded;
}

/* Текстуры glb декодируем сами (Blob -> <img>): у WebKit (iPhone, Telegram) createImageBitmap в GLTFLoader иногда не
   отдаёт webp из blob, а <img> - всегда. GLTFLoader получает тот же glb без картинок (только геометрия, скелет, материал). */
function splitGlb(buf) {
  const dv = new DataView(buf), jl = dv.getUint32(12, true), j = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, jl)));
  const binOff = 20 + jl + 8, bin = new Uint8Array(buf, binOff, dv.getUint32(20 + jl, true));
  const images = (j.images || []).map((im) => { const bv = j.bufferViews[im.bufferView]; return new Blob([bin.subarray(bv.byteOffset || 0, (bv.byteOffset || 0) + bv.byteLength)], { type: im.mimeType }); });
  delete j.images; delete j.textures; delete j.samplers;
  (j.materials || []).forEach((m) => { delete m.normalTexture; if (m.pbrMetallicRoughness) delete m.pbrMetallicRoughness.baseColorTexture; });
  j.extensionsUsed = (j.extensionsUsed || []).filter((e) => e !== 'EXT_texture_webp'); j.extensionsRequired = (j.extensionsRequired || []).filter((e) => e !== 'EXT_texture_webp');
  let js = new TextEncoder().encode(JSON.stringify(j)); const pad = (4 - (js.length % 4)) % 4;
  if (pad) { const t = new Uint8Array(js.length + pad); t.set(js); t.fill(32, js.length); js = t; }
  const out = new Uint8Array(12 + 8 + js.length + 8 + bin.length), o = new DataView(out.buffer);
  o.setUint32(0, 0x46546C67, true); o.setUint32(4, 2, true); o.setUint32(8, out.length, true);
  o.setUint32(12, js.length, true); o.setUint32(16, 0x4E4F534A, true); out.set(js, 20);
  o.setUint32(20 + js.length, bin.length, true); o.setUint32(24 + js.length, 0x004E4942, true); out.set(bin, 28 + js.length);
  return { glb: out.buffer, images };
}
function decodeImage(blob, i) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(blob), im = new Image();
    im.onload = () => { URL.revokeObjectURL(url); const t = new THREE.Texture(im); t.flipY = false; t.colorSpace = i === 0 ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.anisotropy = THREE.Texture.DEFAULT_ANISOTROPY; t.needsUpdate = true; res(t); };
    im.onerror = () => { URL.revokeObjectURL(url); rej(new Error('текстура ' + i + ' не декодировалась (' + blob.type + ')')); };
    im.src = url;
  });
}

/** glb -> скелет (как в kit.js), геометрии body/lod0/lod1 с атрибутами для героя и толпы, текстуры */
function parseModel(key, g, tex) {
  const out = { key, geo: {}, tris: 0, sex: (g.parser.json.extras || {}).sex || 'm', height: (g.parser.json.extras || {}).height || 1.8 };
  let skel = null, mat = null;
  g.scene.traverse((o) => {
    if (!o.isSkinnedMesh) return;
    const geo = o.geometry, n = geo.attributes.position.count;
    if (!geo.attributes.color) geo.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(n * 3).fill(255), 3, true));
    if (!geo.attributes.aRV) geo.setAttribute('aRV', new THREE.BufferAttribute(new Uint8Array(n), 1));
    geo.computeBoundingSphere();
    out.geo[o.name] = geo; if (o.name === 'body') out.tris = geo.index.count / 3;
    if (!skel) skel = o.skeleton;
    if (!mat) mat = o.material;
  });
  const bones = skel.bones, names = bones.map((b) => b.name), idx = Object.fromEntries(names.map((n, i) => [n, i]));
  const ibm = new Float32Array(bones.length * 16); skel.boneInverses.forEach((m, i) => ibm.set(m.elements, i * 16));
  out.skel = { names, parent: bones.map((b) => (b.parent && b.parent.isBone ? idx[b.parent.name] : -1)), t: bones.map((b) => b.position.toArray()),
    r: bones.map((b) => b.quaternion.toArray()), ibm, idx };
  out.map = tex[0]; out.nmap = tex[1]; // 0 - цвет (sRGB), 1 - «RG нормаль, B шероховатость» (линейная)
  out.hero16 = !!(g.parser.json.extras || {}).hero16; // 16.9: модель этапа 16 (свои кости-скрутки, двойные кватернионы)
  return out;
}

/** 16.9: gegich.clips.bin - 'GC16' | версия | длина JSON | JSON {names, clips: {имя: {n, b, o}}} | int16 кватернионы по кадрам */
function parseClipFix(buf) {
  const dv = new DataView(buf); if (dv.getUint32(0, true) !== 0x36314347) throw new Error('не GC16');
  const jl = dv.getUint32(8, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 12, jl)));
  return { names: head.names, clips: head.clips, q: new Int16Array(buf, 12 + jl) };
}

/** оружие в кисти hand_r для толпы: та же матрица держателя, что у героя (rifle.js) */
export const GUN_LOCAL = new THREE.Matrix4().set(-1, 0, 0, -0.02, 0, 0, 1, 0.02, 0, 1, 0, 0.042, 0, 0, 0, 1);
