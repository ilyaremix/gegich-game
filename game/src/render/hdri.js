// Этап 7.18: настоящее HDRI-окружение (Poly Haven, CC0) вместо процедурного кольца домов: панорама ночной улицы
// старого европейского города (vignaioli_night - мокрая брусчатка, фонари, жёлтые фасады) и рассвет белых ночей
// (venice_dawn_2). HDRLoader -> PMREMGenerator -> scene.environment: металл, стёкла машин и витрин, лак и лужи
// отражают настоящие огни и небо. Файлы лежат рядом с игрой (GitHub Pages): CDN Poly Haven за Cloudflare в России
// бывает замедлен - тогда игра грузилась бы минутами. Не пришло - остаётся процедурное окружение (bakeEnv).
import * as THREE from 'three';
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js';
import { assetLog, assetBytes } from '../core/assetlog.js';

const URLS = import.meta.glob('../assets/hdr/*.hdr', { eager: true, query: '?url', import: 'default' });
export const HDRI_SRC = { night: 'Poly Haven vignaioli_night (1k), CC0', dawn: 'Poly Haven venice_dawn_2 (1k), CC0', overcast_city: 'Poly Haven potsdamer_platz (1k), CC0 - пасмурный город' };
const CACHE = {}, CLAMP = 16;

/** Промис PMREM-текстуры окружения по ключу ('night' | 'dawn'); null - не загрузилось. */
export function loadHdri(renderer, key) {
  if (CACHE[key]) return CACHE[key];
  const url = URLS['../assets/hdr/' + key + '.hdr'], t0 = performance.now();
  CACHE[key] = new Promise(function (res) {
    if (!url) { assetLog('HDRI', key, HDRI_SRC[key] || key, false, { note: 'нет файла' }); res(null); return; }
    new HDRLoader().setDataType(THREE.FloatType).load(url, function (src) {
      try {
        // яркие точки (лампы фонарей в панораме - до 20 000) срезаем до 16: иначе рассеянный свет от чужих фонарей
        // заливает весь наш город; блики остаются яркими. Дальше - в half float (float-текстуры фильтруют не все телефоны)
        const im = src.image, d = im.data, h = new Uint16Array(d.length); let cut = 0;
        for (let i = 0; i < d.length; i += 4) {
          const l = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2], s = l > CLAMP ? CLAMP / l : 1; if (s < 1) cut++;
          h[i] = THREE.DataUtils.toHalfFloat(d[i] * s); h[i + 1] = THREE.DataUtils.toHalfFloat(d[i + 1] * s); h[i + 2] = THREE.DataUtils.toHalfFloat(d[i + 2] * s); h[i + 3] = THREE.DataUtils.toHalfFloat(1);
        }
        src.dispose();
        const eq = new THREE.DataTexture(h, im.width, im.height, THREE.RGBAFormat, THREE.HalfFloatType);
        eq.colorSpace = THREE.LinearSRGBColorSpace; eq.minFilter = eq.magFilter = THREE.LinearFilter; eq.generateMipmaps = false; eq.flipY = true; eq.needsUpdate = true;
        eq.mapping = THREE.EquirectangularReflectionMapping;
        const pm = new THREE.PMREMGenerator(renderer), rt = pm.fromEquirectangular(eq);
        pm.dispose(); eq.dispose();
        assetLog('HDRI', key, HDRI_SRC[key], true, { ms: performance.now() - t0, bytes: assetBytes(url), url: url, note: im.width + 'x' + im.height + ', срезано ярких точек ' + cut + ', PMREM ' + rt.width + 'x' + rt.height + ' - scene.environment' });
        res(rt.texture);
      } catch (e) { assetLog('HDRI', key, HDRI_SRC[key], false, { note: String(e) }); res(null); }
    }, undefined, function (e) { assetLog('HDRI', key, HDRI_SRC[key], false, { ms: performance.now() - t0, url: url, note: 'не загрузилось - процедурное окружение' }); res(null); });
  });
  return CACHE[key];
}

/** 9.5: видимое небо пасмурного дня - панорама облаков (Poly Haven overcast_soil_puresky, CC0, 4096x2048 WebP) для scene.background */
import SKY_URL from '../assets/hdr/overcast_sky.webp?url';
let SKY = null;
export function loadSky() {
  if (SKY) return SKY;
  const t0 = performance.now();
  SKY = new Promise((res) => {
    new THREE.TextureLoader().load(SKY_URL, (t) => {
      t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = THREE.Texture.DEFAULT_ANISOTROPY;
      assetLog('небо', 'overcast_sky', 'Poly Haven overcast_soil_puresky, CC0', true, { ms: performance.now() - t0, url: SKY_URL, note: '4096x2048 - scene.background' });
      res(t);
    }, undefined, () => { assetLog('небо', 'overcast_sky', 'Poly Haven overcast_soil_puresky, CC0', false, { url: SKY_URL }); res(null); });
  });
  return SKY;
}
