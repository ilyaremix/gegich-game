// Этап 7.18: планарные отражения - мокрый асфальт, лужи и вода отражают настоящую сцену (машины, фары, фонари,
// вывески, дома), как в GTA с графическими модами. Приём THREE.Reflector, но одна текстура на всю землю: каждый кадр
// сцена рисуется ещё раз из камеры, отражённой в плоскости y = h, в текстуру меньшего размера (с косой плоскостью
// отсечения - то, что ниже земли, не рисуется). Земля, бордюры, разметка, лужи, дождь - в слое NOMIR (их не отражаем:
// это сама плоскость). Шейдеры земли и воды берут текстуру по матрице uMM (мировая точка -> координаты текстуры), рябь
// нормали сдвигает выборку, шероховатость размывает (мип-уровень), сила - по Френелю и мокроте. Только Высоко/Ультра.
import * as THREE from 'three';

export const NOMIR = 4; // слой «не отражать»: основная камера его видит, зеркальная - нет
export const MIR = { tex: { value: null }, mat: { value: new THREE.Matrix4() }, on: { value: 0 }, k: { value: 1 }, wa: { value: 0.3 } }; // wa - мокрота всей земли (дождь - 1)

const _n = new THREE.Vector3(0, 1, 0), _p = new THREE.Vector3(), _cw = new THREE.Vector3(), _rot = new THREE.Matrix4(), _look = new THREE.Vector3();
const _view = new THREE.Vector3(), _tgt = new THREE.Vector3(), _plane = new THREE.Plane(), _clip = new THREE.Vector4(), _q = new THREE.Vector4();

export class GroundMirror {
  constructor(renderer, opt) {
    opt = opt || {};
    this.r = renderer; this.h = opt.h || 0.03; this.scale = opt.scale || 0.5; this.far = opt.far || 260;
    this.cam = new THREE.PerspectiveCamera(); this.cam.layers.enableAll(); this.cam.layers.disable(NOMIR); this.cam.layers.disable(1); // слой 1 - одиночные ореолы, их рисует общая пачка GlowBatch
    this.rt = new THREE.WebGLRenderTarget(16, 16, { type: opt.half ? THREE.HalfFloatType : THREE.UnsignedByteType, depthBuffer: true, samples: 0 });
    const t = this.rt.texture; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
    MIR.tex.value = t; MIR.on.value = 1;
    this.size = new THREE.Vector2(); this.calls = 0;
  }
  update(scene, camera) {
    const r = this.r; r.getDrawingBufferSize(this.size);
    const w = Math.max(64, Math.round(this.size.x * this.scale)), hh = Math.max(64, Math.round(this.size.y * this.scale));
    if (this.rt.width !== w || this.rt.height !== hh) this.rt.setSize(w, hh);
    _p.set(0, this.h, 0); _cw.setFromMatrixPosition(camera.matrixWorld);
    _view.subVectors(_p, _cw); if (_view.dot(_n) > 0) { MIR.on.value = 0; return; } // камера под землёй
    MIR.on.value = 1;
    _view.reflect(_n).negate().add(_p);
    _rot.extractRotation(camera.matrixWorld);
    _look.set(0, 0, -1).applyMatrix4(_rot).add(_cw);
    _tgt.subVectors(_p, _look).reflect(_n).negate().add(_p);
    const vc = this.cam;
    vc.position.copy(_view); vc.up.set(0, 1, 0).applyMatrix4(_rot).reflect(_n); vc.lookAt(_tgt);
    vc.far = Math.min(camera.far, this.far); vc.near = camera.near;
    vc.updateMatrixWorld(); vc.projectionMatrix.copy(camera.projectionMatrix);
    if (camera.far > vc.far) { // дальняя плоскость короче основной - пересобрать проекцию
      const e = vc.projectionMatrix.elements, n = camera.near, f = vc.far; e[10] = -(f + n) / (f - n); e[14] = -2 * f * n / (f - n);
    }
    MIR.mat.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(vc.projectionMatrix).multiply(vc.matrixWorldInverse);
    // косая плоскость отсечения (Lengyel): ниже земли ничего не рисуем
    _plane.setFromNormalAndCoplanarPoint(_n, _p).applyMatrix4(vc.matrixWorldInverse);
    _clip.set(_plane.normal.x, _plane.normal.y, _plane.normal.z, _plane.constant);
    const pm = vc.projectionMatrix, e = pm.elements;
    _q.x = (Math.sign(_clip.x) + e[8]) / e[0]; _q.y = (Math.sign(_clip.y) + e[9]) / e[5]; _q.z = -1; _q.w = (1 + e[10]) / e[14];
    _clip.multiplyScalar(2 / _clip.dot(_q));
    e[2] = _clip.x; e[6] = _clip.y; e[10] = _clip.z + 1 - 0.003; e[14] = _clip.w;
    // рисуем: без пересчёта теней (карта теней с прошлого кадра), со своей целью
    const prevT = r.getRenderTarget(), prevS = r.shadowMap.autoUpdate, prevX = r.xr.enabled, c0 = r.info.render.calls;
    r.shadowMap.autoUpdate = false; r.xr.enabled = false;
    MIR.on.value = 0; // земля в отражении не рисуется, но вода/лужи в нём не должны читать сами себя
    r.setRenderTarget(this.rt); r.clear(); r.render(scene, vc);
    r.setRenderTarget(prevT); r.shadowMap.autoUpdate = prevS; r.xr.enabled = prevX;
    MIR.on.value = 1; this.calls = r.info.render.calls - c0;
  }
  dispose() { this.rt.dispose(); MIR.on.value = 0; MIR.tex.value = null; }
}

/** Кусок шейдера: прибавить отражение к outgoingLight (до opaque_fragment). wet - выражение мокроты 0...1. */
export function mirrorFrag(wet) {
  return `
  if ( uMOn > 0.5 ) {
    vec4 mc = uMM * vec4( vGW, 1.0 );
    vec3 mN = normalize( vNormal ), mV = normalize( vViewPosition );
    vec2 muv = mc.xy / mc.w + ( normal.xy - mN.xy ) * 0.09;
    float mR = clamp( material.roughness, 0.0, 1.0 ), mW = clamp( max( ${wet}, uMWa ), 0.0, 1.0 );
    float NoV = clamp( dot( normal, mV ), 0.0, 1.0 ), mF = 0.02 + 0.98 * pow( 1.0 - NoV, 5.0 );
    float edge = smoothstep( 0.0, 0.04, muv.x ) * smoothstep( 1.0, 0.96, muv.x ) * smoothstep( 0.0, 0.04, muv.y ) * smoothstep( 1.0, 0.96, muv.y );
    vec3 mr = textureLod( uMR, muv, 0.8 + mR * 5.0 * ( 1.0 - 0.65 * mW ) ).rgb; // 7.19: не резче 0,8 мипа - мелкие яркие окна в отражении не искрят
    outgoingLight += mr * ( 0.2 + 0.8 * mF ) * edge * uMK * mix( 0.1, 0.9, mW ) * ( 1.0 - 0.7 * mR );
  }`;
}
export const MIRROR_DECL = 'uniform sampler2D uMR; uniform mat4 uMM; uniform float uMOn; uniform float uMK; uniform float uMWa;';
export function mirrorUniforms(sh) { sh.uniforms.uMR = MIR.tex; sh.uniforms.uMM = MIR.mat; sh.uniforms.uMOn = MIR.on; sh.uniforms.uMK = MIR.k; sh.uniforms.uMWa = MIR.wa; }
