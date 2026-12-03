// Этап 7.18: настоящее HDRI-окружение (Poly Haven, CC0) вместо процедурного кольца домов: панорама ночной улицы
// старого европейского города (vignaioli_night - мокрая брусчатка, фонари, жёлтые фасады) и рассвет белых ночей
// (venice_dawn_2). HDRLoader -> PMREMGenerator -> scene.environment: металл, стёкла машин и витрин, лак и лужи
// отражают настоящие огни и небо. Файлы лежат рядом с игрой (GitHub Pages): CDN Poly Haven за Cloudflare в России
// бывает замедлен - тогда игра грузилась бы минутами. Не пришло - остаётся процедурное окружение (bakeEnv).
import * as THREE from 'three';
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js';
import { assetLog, assetBytes } from '../core/assetlog.js';

const URLS = import.meta.glob('../assets/hdr/*.hdr', { eager: true, query: '?url', import: 'default' });
export const HDRI_SRC = { night: 'Poly Haven vignaioli_night (1k), CC0', dawn: 'Poly Haven venice_dawn_2 (1k), CC0', overcast_city: 'Poly Haven potsdamer_platz (1k), CC0 - пасмурный город', gold_city: 'Poly Haven hamburg_canal (1k), CC0 - солнечный город у канала' };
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

/** 9.5: видимое небо - панорама 4096x2048 WebP для scene.background: 'overcast' - облака пасмурного дня (Poly Haven overcast_soil_puresky),
 *  9.7: 'gold' - ясное небо золотого часа, солнце на 18° (Poly Haven syferfontein_18d_clear_puresky, CC0; солнце в панораме - по направлению SKY_SUN) */
const SKY_URLS = import.meta.glob('../assets/hdr/*_sky.webp', { eager: true, query: '?url', import: 'default' });
const SKY_SRC = { overcast: 'Poly Haven overcast_soil_puresky, CC0', gold: 'Poly Haven syferfontein_18d_clear_puresky, CC0' };
/** направление на солнце в исходной панораме (до поворота сцены): найдено по самой яркой точке HDR (tools: журнал 9.7) */
export const SKY_SUN = { gold: [0.769, 0.317, 0.556], gold_city: [0.168, 0.35, 0.922] };
const SKY = {};
export function loadSky(key = 'overcast', maxW = 0) {
  if (SKY[key]) return SKY[key];
  const t0 = performance.now(), url = SKY_URLS['../assets/hdr/' + key + '_sky.webp'];
  SKY[key] = new Promise((res) => {
    if (!url) { res(null); return; }
    new THREE.TextureLoader().load(url, (t) => {
      // 11: телефон - панорама уменьшается до maxW (фон three переводит в куб со стороной в высоту картинки: 2048 -> ~130 МБ видеопамяти)
      const im = t.image;
      if (maxW && im && im.width > maxW) {
        try { const c = document.createElement('canvas'); c.width = maxW; c.height = Math.round(maxW * im.height / im.width); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, c.width, c.height); t.dispose(); t = new THREE.CanvasTexture(c); } catch (e) { /* как есть */ }
      }
      t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = THREE.Texture.DEFAULT_ANISOTROPY;
      assetLog('небо', key + '_sky', SKY_SRC[key], true, { ms: performance.now() - t0, url, note: t.image.width + 'x' + t.image.height + ' - scene.background' });
      res(t);
    }, undefined, () => { assetLog('небо', key + '_sky', SKY_SRC[key], false, { url }); res(null); });
  });
  return SKY[key];
}
