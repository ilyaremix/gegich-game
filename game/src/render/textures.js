// Текстуры поверхностей (этап 2.3): фото-материалы Poly Haven (CC0), WebP. На каждую поверхность две карты:
// a - цвет (sRGB), n - нормаль (RG) + шероховатость (B). Высоко/Ультра - 1024, Средне - 512, Низко - без текстур.
// Грузятся параллельно с постройкой города; пока не пришли, шейдер рисует процедурный узор.
import * as THREE from 'three';
import { assetLog, assetBytes } from '../core/assetlog.js';

// откуда каждый набор (CREDITS.md) - для журнала загрузки в консоли
export const TEX_SRC = { asphalt: 'Poly Haven asphalt_02', tiles: 'Poly Haven concrete_pavement_02', cobble: 'Poly Haven cobblestone_floor_08', grass: 'Poly Haven grass_ground',
  concrete: 'Poly Haven concrete_floor_worn_001', granite: 'Poly Haven granite_tile', plaster: 'Poly Haven beige_wall_001', bark: 'Poly Haven bark_brown_02', leaves: 'ambientCG Leaf001', twig: 'ambientCG Leaf001 (веточки и трава, tools/assets/foliage2.py)',
  facade: 'атлас фасадов (tools/assets/facade_atlas.py)', slab: 'Poly Haven granite_tile_04', sandst: 'Poly Haven large_sandstone_blocks', peel: 'Poly Haven damaged_plaster',
  denim: 'Poly Haven denim_fabric', leather: 'Poly Haven leather_white', grate: 'ambientCG Grate001', manhole: 'ambientCG ManholeCover005' };

const URLS = import.meta.glob('../assets/tex/*.webp', { eager: true, query: '?url', import: 'default' });
export const TEX = {};

/** keys - имена наборов (asphalt, tiles, ...), size - '1k' | '512'; done() - когда всё загружено (или с ошибками). */
export function loadTextures(renderer, size, keys, done) {
  const loader = new THREE.TextureLoader(), aniso = Math.min(16, renderer.capabilities.getMaxAnisotropy()); // 7.18: анизотропия - максимум видеокарты (до 16)
  loader.setCrossOrigin('anonymous');
  let left = keys.length * 2;
  const fin = () => { if (--left === 0 && done) done(TEX); };
  keys.forEach((k) => {
    TEX[k] = TEX[k] || {};
    ['a', 'n'].forEach((t) => {
      const url = URLS['../assets/tex/' + k + '_' + t + size + '.webp'] || URLS['../assets/tex/' + k + '_' + t + '512.webp']; // нет 1024 - берём 512
      if (!url) { fin(); return; }
      const t0 = performance.now(), lab = k + '_' + t + ' (' + (t === 'a' ? 'цвет' : 'нормаль + шероховатость') + ')';
      loader.load(url, (tex) => {
        assetLog('текстура', lab, (TEX_SRC[k] || k) + (/Poly Haven|ambientCG/.test(TEX_SRC[k] || '') ? ', CC0' : ''), true, { ms: performance.now() - t0, bytes: assetBytes(url), url: url, note: tex.image.width + 'x' + tex.image.height + ', анизотропия ' + aniso });
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.anisotropy = aniso;
        tex.colorSpace = t === 'a' ? THREE.SRGBColorSpace : THREE.NoColorSpace;
        renderer.initTexture(tex); // загрузить в видеокарту сразу, пока идёт загрузка/меню, а не посреди гонки
        TEX[k][t] = tex; fin();
      }, undefined, () => { assetLog('текстура', lab, TEX_SRC[k] || k, false, { ms: performance.now() - t0, url: url, note: 'не загрузилась - шейдер рисует процедурный запасной узор' }); fin(); });
    });
  });
}
