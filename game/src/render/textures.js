// Текстуры поверхностей (этап 2.3): фото-материалы Poly Haven (CC0), WebP. На каждую поверхность две карты:
// a - цвет (sRGB), n - нормаль (RG) + шероховатость (B). Высоко/Ультра - 1024, Средне - 512, Низко - без текстур.
// Грузятся параллельно с постройкой города; пока не пришли, шейдер рисует процедурный узор.
import * as THREE from 'three';

const URLS = import.meta.glob('../assets/tex/*.webp', { eager: true, query: '?url', import: 'default' });
export const TEX = {};

/** keys - имена наборов (asphalt, tiles, ...), size - '1k' | '512'; done() - когда всё загружено (или с ошибками). */
export function loadTextures(renderer, size, keys, done) {
  const loader = new THREE.TextureLoader(), aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  let left = keys.length * 2;
  const fin = () => { if (--left === 0 && done) done(TEX); };
  keys.forEach((k) => {
    TEX[k] = TEX[k] || {};
    ['a', 'n'].forEach((t) => {
      const url = URLS['../assets/tex/' + k + '_' + t + size + '.webp'] || URLS['../assets/tex/' + k + '_' + t + '512.webp']; // нет 1024 - берём 512
      if (!url) { fin(); return; }
      loader.load(url, (tex) => {
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.anisotropy = aniso;
        tex.colorSpace = t === 'a' ? THREE.SRGBColorSpace : THREE.NoColorSpace;
        renderer.initTexture(tex); // загрузить в видеокарту сразу, пока идёт загрузка/меню, а не посреди гонки
        TEX[k][t] = tex; fin();
      }, undefined, fin);
    });
  });
}
