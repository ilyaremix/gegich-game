// Пост-обработка (этап 2): bloom по яркости (фары, неон, окна, фонари, мигалки - без отдельного
// прохода выделения), сглаживание по пресету, виньетка, тонмаппинг ACES, «удар» на ульте.
// Низко: без композера, тонмаппинг делает сам рендер - самый дешёвый путь.
import { EffectComposer, RenderPass, EffectPass, BloomEffect, SMAAEffect, SMAAPreset, FXAAEffect, VignetteEffect, ToneMappingEffect, ToneMappingMode, ChromaticAberrationEffect } from 'postprocessing';
import { HalfFloatType, UnsignedByteType, NoToneMapping, ACESFilmicToneMapping, Vector2, Scene, PerspectiveCamera } from 'three';

export const POST = { composer: null, rp: null, ep: null, cp: null, ao: null, bloom: null, vig: null, ca: null, level: 0, punch: 0, slow: 0, vigS: -1, hdr: true, scene: null, camera: null, caOn: false };

function dispose() {
  if (POST.composer) { try { POST.composer.dispose(); } catch (e) { /* ничего */ } }
  POST.composer = POST.rp = POST.ep = POST.cp = POST.ao = POST.bloom = POST.vig = POST.ca = POST.scene = POST.camera = null; POST.level = 0; POST.caOn = false; POST.vigS = -1;
}

/** Собрать конвейер под пресет p: { post: 0..3, bloomRes, bloomK, aaMode: 'none'|'fxaa'|'smaa', msaa } */
export function setupPost(renderer, p) {
  dispose();
  // с композером рендер вызывается несколько раз за кадр - счётчик draw calls сбрасываем сами, раз в кадр
  renderer.info.autoReset = !p.post;
  if (!p.post) { renderer.toneMapping = ACESFilmicToneMapping; return; }
  const ext = renderer.extensions;
  // без float-буферов (старые Android) - обычные 8-битные: bloom по порогу пониже, без HDR
  POST.hdr = !/nohdr/.test(location.hash) && (ext.has('EXT_color_buffer_float') || ext.has('EXT_color_buffer_half_float'));
  const caps = renderer.capabilities;
  const composer = new EffectComposer(renderer, { frameBufferType: POST.hdr ? HalfFloatType : UnsignedByteType, multisampling: caps.isWebGL2 ? (p.msaa || 0) : 0 });
  renderer.toneMapping = NoToneMapping;
  const rp = new RenderPass(null, null);
  composer.addPass(rp);

  const bloom = new BloomEffect({
    mipmapBlur: true, intensity: p.bloomK || 1.1, radius: 0.72, levels: p.post >= 3 ? 8 : (p.post >= 2 ? 7 : 6),
    luminanceThreshold: POST.hdr ? 1.0 : 0.72, luminanceSmoothing: 0.25, resolutionScale: p.bloomRes || 0.5,
  });
  const vig = new VignetteEffect({ offset: 0.32, darkness: 0.42 });
  const tm = new ToneMappingEffect({ mode: ToneMappingMode.ACES_FILMIC });
  const fx = [bloom, vig, tm];
  if (p.aaMode === 'smaa') fx.push(new SMAAEffect({ preset: p.post >= 3 ? SMAAPreset.HIGH : SMAAPreset.MEDIUM }));
  else if (p.aaMode === 'fxaa') fx.push(new FXAAEffect());
  const ep = new EffectPass(null, ...fx);
  composer.addPass(ep);
  // хроматическая аберрация - отдельным проходом и только на Высоко/Ультра, включается на ульте и взрывах
  if (p.post >= 2) {
    const ca = new ChromaticAberrationEffect({ offset: new Vector2(0, 0), radialModulation: true, modulationOffset: 0.2 });
    const cp = new EffectPass(null, ca);
    composer.addPass(cp); POST.ca = ca; POST.cp = cp;
    cp.enabled = false; cp.renderToScreen = false; ep.renderToScreen = true;
  }
  Object.assign(POST, { composer, rp, ep, bloom, vig, level: p.post });
  composer.autoRenderToScreen = false; // дальше флаг «на экран» ведём сами (см. renderFrame)
  // этап 2.3: затенение углов и контактов (N8AO, ISC) - тени под машинами, у стен и бордюров.
  // Только Высоко/Ультра, отдельным файлом (подгружается, когда нужен). Высоко - в половинном разрешении.
  if (p.post >= 2 && !/noao/.test(location.hash)) {
    import('n8ao').then(function (mod) {
      if (POST.composer !== composer) return;
      const sz = renderer.getDrawingBufferSize(new Vector2()), ao = new mod.N8AOPostPass(new Scene(), new PerspectiveCamera(), sz.x, sz.y);
      ao.setQualityMode(p.post >= 3 ? 'Medium' : 'Performance');
      Object.assign(ao.configuration, { halfRes: p.post < 3, aoRadius: 1.5, distanceFalloff: 0.9, intensity: 3.0 }); /* 7.15: сильнее у карнизов и наличников */
      ao.renderToScreen = false; composer.addPass(ao, 1); POST.ao = ao; POST.scene = POST.camera = null;
    }).catch(function () { /* без затенения */ });
  }
}

/** Нарисовать кадр сцены через конвейер (или напрямую на Низко). */
export function renderFrame(renderer, scene, camera, dt) {
  const C = POST.composer;
  if (!C) { renderer.render(scene, camera); return; }
  renderer.info.reset();
  if (POST.pre) POST.pre(scene, camera); // 7.18: планарные отражения - до основного прохода, в счётчик вызовов кадра
  if (POST.scene !== scene) { POST.scene = scene; POST.rp.mainScene = scene; }
  if (POST.camera !== camera) { POST.camera = camera; POST.rp.mainCamera = camera; POST.ep.mainCamera = camera; if (POST.cp) POST.cp.mainCamera = camera; }
  if (POST.ao && (POST.ao.scene !== scene || POST.ao.camera !== camera)) { POST.ao.scene = scene; POST.ao.camera = camera; }
  // замедление (этап 4.2): виньетка темнее и ближе к центру - меняются только uniform-ы, шейдер тот же
  if (POST.vig && POST.vigS !== POST.slow) { POST.vigS = POST.slow; POST.vig.darkness = 0.5 + 0.3 * POST.slow; POST.vig.offset = 0.3 - 0.1 * POST.slow; }
  if (POST.cp) {
    POST.punch = Math.max(0, POST.punch - (dt || 0.016) * 1.8);
    const pk = Math.max(POST.punch, POST.slow * 0.3), on = pk > 0.01;
    // на экран рисует последний включённый проход: без «удара» - основной, с ним - проход аберрации
    if (on !== POST.caOn) { POST.caOn = on; POST.cp.enabled = on; POST.ep.renderToScreen = !on; POST.cp.renderToScreen = on; }
    if (on) POST.ca.offset.set(0.004 * pk, 0.0025 * pk);
  }
  C.render(dt);
}

/**
 * Компиляция шейдеров заранее (на экране загрузки) - в тот же вариант, что потом рисует конвейер:
 * с композером сцена рисуется в линейный HDR-буфер, а не на экран, это другая программа.
 */
export function precompile(renderer, scene, camera) {
  const rt = POST.composer ? POST.composer.inputBuffer : null, prev = renderer.getRenderTarget();
  renderer.setRenderTarget(rt); renderer.compile(scene, camera); renderer.setRenderTarget(prev);
}

/** Размер буферов: после смены размера окна или масштаба разрешения. */
export function resizePost(w, h) { if (POST.composer) POST.composer.setSize(w, h, false); }

/** Вид замедления 0..1 (этап 4.2): виньетка, на Высоко/Ультра - лёгкая аберрация по краям. */
export function slowLook(s) { POST.slow = Math.max(0, Math.min(1, s)); }

/** «Удар» по картинке: ульта, ядерка, сильный таран (0..1). */
export function punch(k) { POST.punch = Math.max(POST.punch, Math.min(1, k)); }

/** Подстройка bloom под сцену: меню вечером, гонка ночью. */
export function bloomTune(intensity, threshold) {
  if (!POST.bloom) return;
  POST.bloom.intensity = intensity;
  if (threshold !== undefined) POST.bloom.luminanceMaterial.threshold = POST.hdr ? threshold : Math.min(0.8, threshold * 0.78);
}
