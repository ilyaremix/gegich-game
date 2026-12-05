// Этап 16: кости-скрутки и помощник плеча (как AnimBP-узлы Twist Corrective у Manny/Quinn в Unreal Engine 5) - витрина models.html.
// В клипах UAL этих костей нет: каждый кадр ПОСЛЕ микшера их ставим заново (абсолютно, без накопления):
//   upperarm_twist_01/02 - поворот плеча вокруг своей оси гасится у сустава (доля 0,12 и 0,5 от полного), кожа дельты не «скручивается»;
//   lowerarm_twist_03/02/01 - поворот кисти вокруг оси предплечья (пронация) раскладывается по длине: у локтя 0,15, середина 0,5,
//     у запястья 0,85 - вместо «фантика» у запястья кожа закручивается плавно по всему предплечью;
//   upperarm_helper - половина поворота плеча (без скрутки) - кожа дельты и подмышки идёт за ним, а не за ключицей или плечом.
// Всё считается в позе привязки сетки (D = мир кости * обратная матрица привязки) - поэтому одинаково работает и у модели,
// привязанной в своей A-позе (MakeHuman), и у привязанной в T-позе (UBC).
import * as THREE from 'three';

const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qc = new THREE.Quaternion(), qt = new THREE.Quaternion(), qs = new THREE.Quaternion();
const m4 = new THREE.Matrix4(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3();
const ID = new THREE.Quaternion();

/** скрутка q вокруг оси a (единичной): угол (рад, -π..π) */
function twistAngle(q, a) {
  const d = q.x * a.x + q.y * a.y + q.z * a.z; let ang = 2 * Math.atan2(d, q.w);
  if (ang > Math.PI) ang -= 2 * Math.PI; if (ang < -Math.PI) ang += 2 * Math.PI;
  return ang;
}

export class Twist {
  /** mesh - SkinnedMesh модели с костями *_twist_* и upperarm_helper_* (tools/assets/hero16/rig16.py) */
  constructor(mesh) {
    const sk = mesh.skeleton; this.sk = sk; this.ok = false;
    const idx = {}; sk.bones.forEach((b, i) => { idx[b.name] = i; });
    if (idx.upperarm_twist_01_l === undefined) return;
    this.idx = idx; this.ok = true;
    // привязка: мировой поворот кости в позе привязки (обратная к boneInverse) и суставы
    this.bindQ = sk.boneInverses.map((m) => { m4.copy(m).invert(); m4.decompose(v3, qa, s3); return qa.clone(); });
    this.bindP = sk.boneInverses.map((m) => { m4.copy(m).invert(); return new THREE.Vector3().setFromMatrixPosition(m4); });
    this.sides = ['l', 'r'].map((s) => {
      const I = (n) => idx[n + '_' + s];
      const au = this.bindP[I('lowerarm')].clone().sub(this.bindP[I('upperarm')]).normalize();
      const af = this.bindP[I('hand')].clone().sub(this.bindP[I('lowerarm')]).normalize();
      return { c: I('clavicle'), u: I('upperarm'), lo: I('lowerarm'), h: I('hand'), au, af,
        ut: [[I('upperarm_twist_01'), 0.12], [I('upperarm_twist_02'), 0.5]],
        ft: [[I('lowerarm_twist_03'), 0.15], [I('lowerarm_twist_02'), 0.5], [I('lowerarm_twist_01'), 0.85]], hp: I('upperarm_helper') };
    });
    this.D = sk.bones.map(() => new THREE.Quaternion()); this.W = sk.bones.map(() => new THREE.Quaternion());
    this.k = { helper: 0.5, on: true };
  }
  /** D кости: поворот деформации (мир сейчас * поворот привязки^-1) */
  def(i) { const b = this.sk.bones[i]; b.matrixWorld.decompose(v3, this.W[i], s3); return this.D[i].copy(this.W[i]).multiply(qa.copy(this.bindQ[i]).invert()); }
  /** поставить кость i так, чтобы её деформация была Dt */
  set(i, Dt) {
    const b = this.sk.bones[i]; const Wt = qb.copy(Dt).multiply(this.bindQ[i]);
    b.parent.matrixWorld.decompose(v3, qc, s3); b.quaternion.copy(qc.invert().multiply(Wt)); b.updateMatrixWorld(true);
  }
  /** после микшера и updateMatrixWorld корня */
  update() {
    if (!this.ok) return;
    for (const S of this.sides) {
      if (!this.k.on) { for (const [i] of [...S.ut, ...S.ft, [S.hp]]) { this.sk.bones[i].quaternion.identity(); this.sk.bones[i].updateMatrixWorld(true); } continue; }
      const Dc = this.def(S.c).clone(), Du = this.def(S.u).clone(), Dl = this.def(S.lo).clone(), Dh = this.def(S.h).clone();
      // плечо относительно ключицы: качание и скрутка вокруг оси плеча (в позе привязки)
      const Ru = Dc.clone().invert().multiply(Du); const th = twistAngle(Ru, S.au);
      const Tu = new THREE.Quaternion().setFromAxisAngle(S.au, th); const Su = Ru.clone().multiply(Tu.clone().invert());
      for (const [i, c] of S.ut) this.set(i, Dc.clone().multiply(Su).multiply(qt.setFromAxisAngle(S.au, th * c)));
      // помощник: половина качания плеча
      this.set(S.hp, Dc.clone().multiply(qs.copy(ID).slerp(Su, this.k.helper)));
      // предплечье: скрутка локтя (предплечье к плечу) + скрутка кисти (к предплечью) вокруг оси предплечья
      const Re = Du.clone().invert().multiply(Dl); const te = twistAngle(Re, S.af);
      const Se = Re.clone().multiply(qt.setFromAxisAngle(S.af, -te));
      const Rw = Dl.clone().invert().multiply(Dh); const tw = twistAngle(Rw, S.af);
      for (const [i, c] of S.ft) this.set(i, Du.clone().multiply(Se).multiply(qt.setFromAxisAngle(S.af, (te + tw) * c)));
    }
  }
}
