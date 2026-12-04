// Пост-обработка (этап 2): bloom по яркости (фары, неон, окна, фонари, мигалки - без отдельного
// прохода выделения), сглаживание по пресету, виньетка, тонмаппинг ACES, «удар» на ульте.
// Низко: без композера, тонмаппинг делает сам рендер - самый дешёвый путь.
import { Effect, EffectAttribute, BlendFunction, EffectComposer, RenderPass, EffectPass, DepthOfFieldEffect, HueSaturationEffect, BrightnessContrastEffect, BloomEffect, SMAAEffect, SMAAPreset, FXAAEffect, VignetteEffect, ToneMappingEffect, ToneMappingMode, ChromaticAberrationEffect } from 'postprocessing';
import { HalfFloatType, UnsignedByteType, NoToneMapping, ACESFilmicToneMapping, Vector2, Vector3, Color, Scene, PerspectiveCamera, Uniform } from 'three';

/*
 * Этап 9: резкость и зерно - картинка без «мыльной игрушечности».
 * Резкость - нерезкая маска в линейном HDR до bloom и тонмаппинга: яркость относительно среднего 4 соседей, цвет
 * умножается (без цветной каймы), не больше ±30% (тени не «искрят», у фонарей нет ореолов). Соседей берём из входного буфера прохода - эффект не
 * объявлен «свёрткой», поэтому живёт в одном проходе с SMAA. Зерно - после ACES: мелкий шум по пикселям экрана,
 * сильнее в тенях, меняется каждый кадр (как плёнка/сенсор ночью). Цена - один и тот же проход, 4 выборки.
 */
const SHARP_FRAG = `
uniform float uSharp;
void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec2 t = 1.0 / resolution;
  vec3 n = texture2D(inputBuffer, uv + vec2(t.x, 0.0)).rgb + texture2D(inputBuffer, uv - vec2(t.x, 0.0)).rgb
         + texture2D(inputBuffer, uv + vec2(0.0, t.y)).rgb + texture2D(inputBuffer, uv - vec2(0.0, t.y)).rgb;
  vec3 c = inputColor.rgb;
  float lc = dot(c, vec3(0.2126, 0.7152, 0.0722)), ln = dot(n * 0.25, vec3(0.2126, 0.7152, 0.0722));
  // относительная поправка яркости, не больше ±30% (тёмные места не «искрят», у ярких огней нет ореола)
  float r = clamp((lc - ln) / max(ln + lc, 2e-3) * 2.0 * uSharp, -0.3, 0.3);
  outputColor = vec4(c * (1.0 + r), inputColor.a);
}`;
const GRAIN_FRAG = `
uniform float uGrain;
uniform float uSeed;
float gH(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec2 px = floor(uv * resolution);
  float g = gH(px + uSeed * 37.0) + gH(px * 1.7 + uSeed * 91.0) - 1.0;
  float l = dot(inputColor.rgb, vec3(0.299, 0.587, 0.114));
  // зерно относительное (в линейном цвете): в тенях заметнее, в светах почти нет
  float k = g * uGrain * (1.0 - 0.6 * smoothstep(0.1, 0.8, l));
  outputColor = vec4(max(vec3(0.0), inputColor.rgb * (1.0 + k) + k * 0.002), inputColor.a);
}`;
export class SharpenEffect extends Effect {
  constructor(k) { super('SharpenEffect', SHARP_FRAG, { blendFunction: BlendFunction.NORMAL, uniforms: new Map([['uSharp', new Uniform(k)]]) }); }
}
export class GrainEffect extends Effect {
  constructor(k) { super('GrainEffect', GRAIN_FRAG, { blendFunction: BlendFunction.NORMAL, uniforms: new Map([['uGrain', new Uniform(k)], ['uSeed', new Uniform(0)]]) }); }
  update() { this.uniforms.get('uSeed').value = (this.uniforms.get('uSeed').value + 1.618) % 97; }
}

/*
 * 9.7: солнце как в GTA 6 - «золотой час». Один эффект с глубиной в основном проходе (до bloom и ACES, в линейном HDR):
 * 1) тёплая дымка вперёд к солнцу: чем дальше точка и чем ближе направление к солнцу, тем больше света рассеяно в воздухе
 *    (Ми-рассеяние: широкий ореол + узкое ядро); небо не трогаем - у панорамы своё сияние;
 * 2) лучи сквозь дома (crepuscular rays): от пикселя к солнцу на экране uSteps выборок глубины, «небо рядом с солнцем» -
 *    яркое, дома и деревья его закрывают; сумма с затуханием - полосы света в воздухе. Солнце за кадром - лучи гаснут.
 */
const SUN_FRAG = `
uniform vec3 uSunV;
uniform vec2 uSunUV;
uniform vec2 uTan;
uniform vec3 uHazeC;
uniform vec3 uRayC;
uniform float uHaze;
uniform float uRays;
float sH(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
void mainImage(const in vec4 inputColor, const in vec2 uv, const in float depth, out vec4 outputColor) {
  vec3 c = inputColor.rgb;
  vec3 rd = normalize(vec3((uv * 2.0 - 1.0) * uTan, -1.0));
  float cs = max(dot(rd, uSunV), 0.0), sky = step(0.99995, depth);
  if (uHaze > 0.0 && sky < 0.5) {
    float dist = -getViewZ(depth) / max(-rd.z, 0.05);
    float h = 1.0 - exp(-dist * uHaze);
    c += uHazeC * h * (0.05 + pow(cs, 6.0) * 0.55 + pow(cs, 48.0) * 1.2);
  }
  if (uRays > 0.001) {
    vec2 dl = uSunUV - uv;
    vec2 st = dl / float(SUN_STEPS);
    vec2 p = uv + st * sH(uv * resolution);
    float sum = 0.0, w = 1.0, wt = 0.0;
    for (int i = 0; i < SUN_STEPS; i++) {
      p += st;
      float inS = step(0.0, p.x) * step(p.x, 1.0) * step(0.0, p.y) * step(p.y, 1.0);
      vec3 rq = normalize(vec3((p * 2.0 - 1.0) * uTan, -1.0));
      float m = step(0.99995, readDepth(clamp(p, 0.0, 1.0))) * pow(max(dot(rq, uSunV), 0.0), 18.0) * inS;
      sum += m * w; wt += w; w *= 0.965;
    }
    c += uRayC * uRays * sum / wt * (0.35 + 0.65 * pow(cs, 3.0));
  }
  outputColor = vec4(c, inputColor.a);
}`;
/* 9.7: цветокоррекция как в трейлерах GTA 6 - тени чуть в бирюзу, света в тёплое (split toning по яркости), мягкая S-кривая.
   После ACES, в цвете дисплея; uK - сила (0 - без изменений: пасмурно и ночью почти выключено). */
const GRADE_FRAG = `
uniform float uK;
uniform vec3 uShadow;
uniform vec3 uHigh;
void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec3 c = inputColor.rgb;
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  vec3 g = c * mix(uShadow, uHigh, smoothstep(0.08, 0.7, l));
  g = mix(g, g * g * (3.0 - 2.0 * g), 0.22);
  outputColor = vec4(mix(c, max(g, 0.0), uK), inputColor.a);
}`;
export class GradeEffect extends Effect {
  constructor() { super('GradeEffect', GRADE_FRAG, { blendFunction: BlendFunction.NORMAL, uniforms: new Map([['uK', new Uniform(0)], ['uShadow', new Uniform(new Vector3(0.94, 1.0, 1.05))], ['uHigh', new Uniform(new Vector3(1.06, 1.0, 0.9))]]) }); }
}
/** 9.7: сила цветокоррекции и насыщенность (по погоде) */
export function gradeLook(k, saturation, contrast) {
  if (POST.grade) POST.grade.uniforms.get('uK').value = k;
  if (POST.sat && saturation !== undefined) POST.sat.saturation = saturation;
  if (POST.bc && contrast !== undefined) POST.bc.contrast = contrast;
}
export class SunEffect extends Effect {
  constructor(steps) {
    super('SunEffect', SUN_FRAG, {
      blendFunction: BlendFunction.NORMAL, attributes: EffectAttribute.DEPTH, defines: new Map([['SUN_STEPS', String(steps)]]),
      uniforms: new Map([['uSunV', new Uniform(new Vector3(0, 1, 0))], ['uSunUV', new Uniform(new Vector2(0.5, 2))], ['uTan', new Uniform(new Vector2(1, 1))],
        ['uHazeC', new Uniform(new Color(0, 0, 0))], ['uRayC', new Uniform(new Color(0, 0, 0))], ['uHaze', new Uniform(0)], ['uRays', new Uniform(0)]]),
    });
    this.dirW = new Vector3(0, 1, 0); this.on = 0; this.hazeK = 0; this.raysK = 0; this._v = new Vector3();
  }
  update() {
    const cam = POST.camera, U = this.uniforms; if (!cam) return;
    const sv = U.get('uSunV').value.copy(this.dirW).transformDirection(cam.matrixWorldInverse);
    const t = Math.tan(cam.fov * Math.PI / 360); U.get('uTan').value.set(t * cam.aspect, t);
    // солнце на экране (за камерой - далеко за краем: лучи гаснут)
    const v = this._v.copy(cam.position).addScaledVector(this.dirW, 1000).project(cam), front = sv.z < 0;
    U.get('uSunUV').value.set(front ? v.x * 0.5 + 0.5 : 0.5, front ? v.y * 0.5 + 0.5 : 9);
    const vis = this.on * Math.min(1, Math.max(0, -sv.z * 3));
    U.get('uHaze').value = this.on * this.hazeK; U.get('uRays').value = vis * this.raysK;
  }
}
/** 9.7: солнце для эффекта - направление (мир), цвет дымки и лучей, плотность дымки (1/м), сила лучей; on 0 - выключено (ночь, пасмурно) */
export function sunLook(dir, hazeC, rayC, haze, rays, on) {
  const S = POST.sunFx; if (!S) return;
  S.dirW.copy(dir).normalize(); S.uniforms.get('uHazeC').value.copy(hazeC); S.uniforms.get('uRayC').value.copy(rayC);
  S.hazeK = haze; S.raysK = rays; S.on = on ? 1 : 0;
}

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

  // 9.3: глубина резкости (Высоко/Ультра) - отдельным проходом до основного (в HDR, до bloom и ACES), выключается целиком,
  // когда не нужна (меню, прицел); фокус и сила - POST.focus() из игры каждый кадр
  if (p.post >= 2 && /[#&]dof\b/.test(location.hash)) { // 9.6: автор - «мылит»: выключена, включить можно только #dof
    const dof = new DepthOfFieldEffect(null, { focusDistance: 4, focusRange: 8, bokehScale: 0, resolutionScale: p.post >= 3 ? 0.5 : 0.4 });
    const dp = new EffectPass(null, dof); dp.enabled = false; composer.addPass(dp);
    POST.dof = dof; POST.dp = dp; POST.dofMax = p.post >= 3 ? 2.2 : 1.7;
  } else { POST.dof = POST.dp = null; }
  const bloom = new BloomEffect({
    mipmapBlur: true, intensity: p.bloomK ? 0.22 : 1.1, radius: 0.25, /* 9.6: светятся только яркие огни (было 1,1-1,2 и 0,72) */ levels: p.post >= 3 ? 8 : (p.post >= 2 ? 7 : 6),
    luminanceThreshold: POST.hdr ? 1.15 : 0.92, luminanceSmoothing: 0.08, resolutionScale: p.bloomRes || 0.5,
  });
  const vig = new VignetteEffect({ offset: 0.32, darkness: 0.42 });
  const tm = new ToneMappingEffect({ mode: ToneMappingMode.ACES_FILMIC });
  // этап 9: резкость (до bloom, в HDR) и зерно (после ACES); на Средне - мягче
  const sharp = new SharpenEffect(p.post >= 2 ? 0.62 : 0.4), grain = new GrainEffect(0.015); // 9.6: зерно почти незаметно - картинка чище
  POST.sharp = sharp; POST.grain = grain;
  // 9.5: цветокоррекция как в GTA 5 + Network Graphics - насыщенность -25% (натуральный бетон, штукатурка, листва), лёгкий контраст
  const sat = new HueSaturationEffect({ saturation: -0.25 }), bc = new BrightnessContrastEffect({ brightness: 0.0, contrast: 0.08 });
  POST.sat = sat; POST.bc = bc;
  // 9.7: солнце (дымка к солнцу, лучи сквозь дома) - первым, в линейном HDR; цветокоррекция золотого часа - после ACES
  const sun = new SunEffect(p.rays || (p.post >= 3 ? 40 : (p.post >= 2 ? 28 : 16))); POST.sunFx = sun; // 11: на телефоне выборок меньше (p.rays)
  const grade = new GradeEffect(); POST.grade = grade;
  const fx = [sun, sharp, bloom, vig, tm, sat, bc, grade, grain];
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
  if (p.post >= 2 && p.ao !== false && !/noao/.test(location.hash)) { // 11: на телефоне без N8AO (p.ao)
    import('n8ao').then(function (mod) {
      if (POST.composer !== composer) return;
      const sz = renderer.getDrawingBufferSize(new Vector2()), ao = new mod.N8AOPostPass(new Scene(), new PerspectiveCamera(), sz.x, sz.y);
      ao.setQualityMode(p.post >= 3 ? 'Medium' : 'Performance');
      Object.assign(ao.configuration, { halfRes: p.post < 3, aoRadius: 1.5, distanceFalloff: 0.9, intensity: 3.0 }); /* 7.15: сильнее у карнизов и наличников */
      fastN8AO(ao); // 14: проход прозрачности без лишних обходов сцены и мусора
      ao.renderToScreen = false; composer.addPass(ao, 1); POST.ao = ao; POST.scene = POST.camera = null;
    }).catch(function () { /* без затенения */ });
  }
}

/**
 * 14: N8AO (n8ao 2.1.0, N8AOPostPass) каждый кадр 5 раз обходит всю сцену (~2 000 объектов) и создаёт Map на все объекты
 * (detectTransparency + renderTransparency) - это главный источник мусора и заметная доля кадра процессора. Здесь то же
 * самое: те же два прохода прозрачных объектов с теми же условиями видимости, но один обход в переиспользуемые массивы,
 * без выделений; есть ли в сцене прозрачные - раз в 60 кадров (их в городе всегда есть: стёкла, частицы, ореолы).
 */
const AO_COL = new Color(), AO_BLACK = new Color(0, 0, 0);
function fastN8AO(ao) {
  if (typeof ao.renderTransparency !== 'function' || typeof ao.detectTransparency !== 'function') return;
  const objs = [], vis = [], det = ao.detectTransparency; let detN = 0;
  ao.detectTransparency = function () { if (detN > 0) { detN--; return; } detN = 59; det.call(this); };
  ao.renderTransparency = function (renderer) {
    const sc = this.scene, oldBackground = sc.background, oldClearAlpha = renderer.getClearAlpha(), oldAutoClearDepth = renderer.autoClearDepth;
    renderer.getClearColor(AO_COL);
    let n = 0;
    sc.traverse(function (o) { if (o.material) { objs[n] = o; vis[n] = o.visible; n++; } });
    sc.background = null;
    renderer.autoClearDepth = false;
    renderer.setClearColor(AO_BLACK, 0);
    const U = this.depthCopyPass.material.uniforms;
    U.depthTexture.value = this.depthTexture;
    U.reverseDepthBuffer.value = this.configuration.depthBufferType === 3; // n8ao DepthType.Reverse = 3
    // прозрачные БЕЗ записи глубины (и «не принимающие затенение»)
    renderer.setRenderTarget(this.transparencyRenderTargetDWFalse);
    for (let i = 0; i < n; i++) { const o = objs[i], m = o.material; o.visible = vis[i] && (m.transparent && !m.depthWrite && !o.userData.treatAsOpaque || !!o.userData.cannotReceiveAO); }
    renderer.clear(true, true, true); this.depthCopyPass.render(renderer); renderer.render(sc, this.camera);
    // прозрачные С записью глубины
    renderer.setRenderTarget(this.transparencyRenderTargetDWTrue);
    for (let i = 0; i < n; i++) { const o = objs[i], m = o.material; o.visible = vis[i] && m.transparent && m.depthWrite && !o.userData.treatAsOpaque; }
    renderer.clear(true, true, true); this.depthCopyPass.render(renderer); renderer.render(sc, this.camera);
    for (let i = 0; i < n; i++) objs[i].visible = vis[i];
    objs.length = n; vis.length = n;
    renderer.setClearColor(AO_COL, oldClearAlpha);
    sc.background = oldBackground;
    renderer.autoClearDepth = oldAutoClearDepth;
  };
}

/** Нарисовать кадр сцены через конвейер (или напрямую на Низко). */
export function renderFrame(renderer, scene, camera, dt) {
  const C = POST.composer;
  if (!C) { renderer.render(scene, camera); return; }
  renderer.info.reset();
  if (POST.pre) POST.pre(scene, camera); // 7.18: планарные отражения - до основного прохода, в счётчик вызовов кадра
  if (POST.scene !== scene) { POST.scene = scene; POST.rp.mainScene = scene; }
  if (POST.camera !== camera) { POST.camera = camera; POST.rp.mainCamera = camera; POST.ep.mainCamera = camera; if (POST.cp) POST.cp.mainCamera = camera; if (POST.dp) POST.dp.mainCamera = camera; }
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
  if (POST.dp && !POST.fSet && POST.dp.enabled) POST.dp.enabled = false; // фокус в этом кадре не задавали (меню) - без размытия
  POST.fSet = false;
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

/** 9.3: глубина резкости - фокус (м до камеры), зона резкости (м), сила размытия 0..1 (доля от максимума пресета); 0 - выключено */
export function focus(dist, range, k) {
  if (!POST.dof) return;
  POST.fSet = true;
  const on = k > 0.02;
  if (POST.dp.enabled !== on) POST.dp.enabled = on;
  if (!on) return;
  const c = POST.dof.cocMaterial; c.focusDistance = dist; c.focusRange = range;
  POST.dof.bokehScale = k * POST.dofMax;
}
