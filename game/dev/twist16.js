// Этап 16: кости-скрутки и помощник плеча (как AnimBP-узлы Twist Corrective у Manny/Quinn в Unreal Engine 5) - витрина models.html.
// В клипах UAL этих костей нет: каждый кадр ПОСЛЕ микшера их ставим заново (абсолютно, без накопления):
//   upperarm_twist_01/02 - поворот плеча вокруг своей оси гасится у сустава (остаётся 0,12 и 0,5 от полного) - кожа дельты не «скручивается»;
//   lowerarm_twist_03/02/01 - скрутка предплечья и кисти вокруг оси предплечья (пронация) раскладывается по длине: у локтя 0,15,
//     середина 0,5, у запястья 0,85 - вместо «фантика» у запястья кожа закручивается плавно по всему предплечью;
//   upperarm_helper - половина качания плеча от ключицы (без скрутки) - кожа дельты и подмышки идёт за ним.
// Скрутка предплечья и кисти - из ЛОКАЛЬНЫХ поворотов относительно позы покоя игры (сгиб локтя поперёк оси - разложение устойчиво),
// скрутка плеча - от позы привязки сетки (у MakeHuman - своя A-поза, середина размаха руки), с мягким пределом ±95°.
// Углы непрерывны (без скачка через ±180°). Ноль скрутки - поза привязки сетки.
import * as THREE from 'three';

const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qc = new THREE.Quaternion();
const m4 = new THREE.Matrix4(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3(), va = new THREE.Vector3();

/** скрутка q вокруг оси a (единичной): угол (рад, -π..π) */
function twistAngle(q, a) {
  const d = q.x * a.x + q.y * a.y + q.z * a.z; let ang = 2 * Math.atan2(d, q.w);
  if (ang > Math.PI) ang -= 2 * Math.PI; if (ang < -Math.PI) ang += 2 * Math.PI;
  return ang;
}
const wrap = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));

export class Twist {
  /** mesh - SkinnedMesh модели с костями *_twist_* и upperarm_helper_* (tools/hero16/rig16.py) */
  constructor(mesh) {
    const sk = mesh.skeleton; this.sk = sk; this.ok = false;
    const idx = {}; sk.bones.forEach((b, i) => { idx[b.name] = i; });
    if (idx.upperarm_twist_01_l === undefined) return;
    this.idx = idx; this.ok = true; const B = sk.bones;
    this.rest = B.map((b) => b.quaternion.clone());               // поза покоя игры (локально)
    this.bindQ = sk.boneInverses.map((m) => { m4.copy(m).invert(); m4.decompose(v3, qa, s3); return qa.clone(); });
    this.sides = ['l', 'r'].map((s) => {
      const I = (n) => idx[n + '_' + s];
      const S = { c: I('clavicle'), u: I('upperarm'), lo: I('lowerarm'), h: I('hand'),
        au: B[I('lowerarm')].position.clone().normalize(), af: B[I('hand')].position.clone().normalize(),
        ut: [[I('upperarm_twist_01'), 0.12], [I('upperarm_twist_02'), 0.5]],
        ft: [[I('lowerarm_twist_03'), 0.15], [I('lowerarm_twist_02'), 0.5], [I('lowerarm_twist_01'), 0.85]], hp: I('upperarm_helper'), prev: [0, 0, 0] };
      S.afh = S.af.clone().applyQuaternion(qa.copy(this.rest[S.h]).invert());   // ось предплечья в системе кисти (покой)
      return S;
    });
    // скрутки в позе привязки (ноль деформации): локальные повороты костей в этой позе
    const loc = (i) => { const p = sk.boneInverses[sk.bones.indexOf(B[i].parent)]; if (!p) return this.bindQ[i].clone(); m4.copy(p).invert(); m4.decompose(v3, qb, s3); return qb.invert().multiply(this.bindQ[i]); };
    for (const S of this.sides) {
      S.b0 = this.angles(S, loc(S.u), loc(S.lo), loc(S.h)); S.b0[0] = 0;
      S.prev = S.b0.slice();
    }
    this.k = { helper: 0.5, on: true };
  }
  /** 16.7: поза сменилась скачком (другой клип без перехода) - непрерывность углов начинается заново */
  reset() { if (this.ok) for (const S of this.sides) S.prev = S.b0.slice(); }
  /** скрутки плеча, предплечья (локоть) и кисти по локальным поворотам */
  angles(S, qu, ql, qh) {
    const tu = twistAngle(qa.copy(this.rest[S.u]).invert().multiply(qu), S.au);
    const te = twistAngle(qa.copy(this.rest[S.lo]).invert().multiply(ql), S.af);
    const tw = twistAngle(qa.copy(this.rest[S.h]).invert().multiply(qh), S.afh);
    return [tu, te, tw];
  }
  /** после микшера и updateMatrixWorld корня */
  update() {
    if (!this.ok) return;
    const B = this.sk.bones;
    for (const S of this.sides) {
      const tw = [S.ut, S.ft].flat();
      if (!this.k.on) { for (const [i] of tw) B[i].quaternion.identity(); B[S.hp].quaternion.identity(); for (const [i] of tw) B[i].updateMatrixWorld(true); B[S.hp].updateMatrixWorld(true); continue; }
      const a = this.angles(S, B[S.u].quaternion, B[S.lo].quaternion, B[S.h].quaternion);
      // плечо: скрутка от позы привязки (деформация плеча относительно ключицы, вокруг оси плеча в позе привязки) - у человека
      // плечо не поворачивается вокруг своей оси больше ~90° от естественного положения, поэтому мягкий предел ±95°
      const Wc = qa, Wu = qb; B[S.c].matrixWorld.decompose(v3, Wc, s3); B[S.u].matrixWorld.decompose(v3, Wu, s3);
      const Dc = Wc.clone().multiply(qc.copy(this.bindQ[S.c]).invert()), Du = Wu.clone().multiply(qc.copy(this.bindQ[S.u]).invert());
      const Ru = Dc.clone().invert().multiply(Du);                                   // плечо относительно ключицы, в позе привязки
      const ab = va.copy(S.au).applyQuaternion(this.bindQ[S.u]);                     // ось плеча в позе привязки (мир)
      a[0] = twistAngle(Ru, ab);
      // без скачка через ±180°; 16.7: но только рядом с ±180° - после резкой смены позы (другой клип, телепорт) развёрнутый угол
      // уходил за ±200° от настоящего, мягкий предел плеча давал скрутку не в ту сторону и плечо рвалось (поза «руки за спину»
      // после «рук вверх» в снимках). Дальше 1,2π от нуля - берётся главное значение.
      for (let k = 0; k < 3; k++) { let x = S.prev[k] + wrap(a[k] - S.prev[k]); if (Math.abs(x) > 1.2 * Math.PI) x = wrap(x); a[k] = x; S.prev[k] = x; }
      const lim = (x, L) => L * Math.tanh(x / L);
      const du = lim(a[0], 1.65), de = a[1] - S.b0[1], dw = a[2] - S.b0[2];
      // скрутки плеча: дочерние upperarm, гасят (1 - c) скрутки плеча
      for (const [i, c] of S.ut) { B[i].quaternion.setFromAxisAngle(S.au, -(1 - c) * du); B[i].updateMatrixWorld(true); }
      // скрутки предплечья: дочерние lowerarm, от «без скрутки у локтя» до почти всей скрутки кисти у запястья
      for (const [i, c] of S.ft) { B[i].quaternion.setFromAxisAngle(S.af, c * (de + dw) - de); B[i].updateMatrixWorld(true); }
      // помощник (дочерний ключицы): половина качания плеча от позы привязки - кратчайший поворот оси плеча, без скрутки
      const sw = new THREE.Quaternion().setFromUnitVectors(ab, ab.clone().applyQuaternion(Ru));
      const Dh = Dc.clone().multiply(new THREE.Quaternion().slerp(sw, this.k.helper));
      const Wh = Dh.multiply(this.bindQ[S.hp]); B[S.c].matrixWorld.decompose(v3, qc, s3);
      B[S.hp].quaternion.copy(qc.invert().multiply(Wh)); B[S.hp].updateMatrixWorld(true);
    }
  }
}
