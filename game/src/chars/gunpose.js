// 9.8б: хват оружия двумя руками (процедурно, поверх клипов). В наборе клипов UAL нет ходьбы с автоматом - только пистолет
// одной рукой, поэтому руки ставятся сами: оружие - в точку у пояса («наготове») или у плеча (прицел), правая кисть держит
// рукоять, левая - цевьё (у пистолета - обхватывает правую), локти - двухзвенным IK вниз и наружу, пальцы сжаты.
// Ноги и корпус - из клипов (ходьба, бег), поэтому шаг живой, а оружие не болтается в одной руке.
import * as THREE from 'three';

// оружие в кисти hand_r (держатель weapons.js/rifle.js): ствол - локальная +y кисти, верх оружия - +z, рукоять у (-0.02, 0.02, 0.042)
const GRIP = new THREE.Vector3(-0.02, 0.02, 0.042);
// по оружию: «наготове» и прицел - смещения рукояти от груди (вправо, вверх, вперёд, м), наклон ствола вниз (рад) и поворот внутрь;
// fore - где левая рука на стволе (м от рукояти), pistol - левая обхватывает правую
const W = {
  // 15.9: «наготове» как на фото-референсе: автомат поперёк тела у пояса, ствол влево-вперёд и вниз ~30°, приклад под правым
  // предплечьем, левая под цевьём, оба локтя согнуты (раньше левая рука висела прямой, автомат торчал вертикально у бедра)
  // lean - наклон корпуса вперёд, clv - плечи вперёд (левое больше): иначе до цевья не дотянуться согнутой рукой
  ak: { rdy: [0.16, -0.13, 0.21], rdyDn: 0.5, rdyIn: 0.8, aim: [0.13, 0.16, 0.2], fore: 0.23, lean: 0.14, clv: 0.28 },
  shotgun: { rdy: [0.16, -0.13, 0.21], rdyDn: 0.5, rdyIn: 0.8, aim: [0.13, 0.16, 0.18], fore: 0.27, lean: 0.14, clv: 0.28 },
  rpg: { rdy: [0.14, -0.14, 0.24], rdyDn: 0.35, rdyIn: 0.3, aim: [0.17, 0.12, 0.05], fore: 0.3 },
  deagle: { rdy: [0.05, -0.22, 0.29], rdyDn: 0.62, rdyIn: 0.12, lean: 0.05, clv: 0.08, aim: [0.05, 0.12, 0.45], pistol: true }, // 15.9: две руки у живота, ствол вперёд-вниз ~35°
};
const FING = ['index', 'middle', 'ring', 'pinky'];
const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), v4 = new THREE.Vector3();
const q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), m1 = new THREE.Matrix4();
const F = new THREE.Vector3(), U = new THREE.Vector3(), RT = new THREE.Vector3(), UPW = new THREE.Vector3(0, 1, 0);

/** повернуть кость так, чтобы направление на ребёнка в мире стало dir (минимальный поворот) */
function aimBone(b, child, dir) {
  b.getWorldPosition(v1); child.getWorldPosition(v2); v2.sub(v1).normalize();
  q1.setFromUnitVectors(v2, dir);
  b.parent.getWorldQuaternion(q2); b.getWorldQuaternion(v4q);
  v4q.premultiply(q1); // новая мировая
  b.quaternion.copy(q2.invert().multiply(v4q)); b.updateMatrixWorld(true);
}
const v4q = new THREE.Quaternion();
/** повернуть кость вокруг мировой оси */
function rotWorldG(b, ax, ang) { if (!b || !ang) return; b.parent.getWorldQuaternion(q2); q1.setFromAxisAngle(ax, ang); v4q.copy(q2).invert().multiply(q1).multiply(q2); b.quaternion.premultiply(v4q); b.updateMatrixWorld(true); }
/** мировой поворот кости = q (через родителя) */
function setWorldQ(b, q) { b.parent.getWorldQuaternion(q2); b.quaternion.copy(q2.invert().multiply(q)); b.updateMatrixWorld(true); }

/** двухзвенный IK: плечо S, локоть, кисть -> в точку T, локоть по направлению pole */
const _ikP = new THREE.Vector3(), _ikE = new THREE.Vector3(), _ikD = new THREE.Vector3(), _ikT = new THREE.Vector3(); // 11: без new в каждом кадре
function ik(up, lo, hand, T, pole, w) {
  up.getWorldPosition(v1); lo.getWorldPosition(v2); hand.getWorldPosition(v3);
  const a = v1.distanceTo(v2), b = v2.distanceTo(v3);
  const d = Math.min(a + b - 1e-3, Math.max(Math.abs(a - b) + 1e-3, v1.distanceTo(T)));
  const D = v4.copy(T).sub(v1).normalize();
  // локоть: в плоскости (D, pole), угол у плеча по теореме косинусов
  const ca = (a * a + d * d - b * b) / (2 * a * d), sa = Math.sqrt(Math.max(0, 1 - ca * ca));
  const P = _ikP.copy(pole).addScaledVector(D, -pole.dot(D)).normalize();
  const E = _ikE.copy(v1).addScaledVector(D, a * ca).addScaledVector(P, a * sa);
  if (w < 1) { E.lerp(v2, 1 - w); }
  aimBone(up, lo, _ikD.copy(E).sub(v1).normalize());
  lo.getWorldPosition(v2);
  const T2 = w < 1 ? _ikT.copy(T).lerp(v3, 1 - w) : T;
  aimBone(lo, hand, _ikD.copy(T2).sub(v2).normalize());
}
// 11: рабочие векторы кадра (update вызывается для каждого вооружённого героя каждый кадр - раньше ~40 new на вызов)
const _ch = new THREE.Vector3(), _grip = new THREE.Vector3(), _dir = new THREE.Vector3(), _t1 = new THREE.Vector3(), _gup = new THREE.Vector3(), _grt = new THREE.Vector3();
const _bx = new THREE.Vector3(), _wr = new THREE.Vector3(), _poleR = new THREE.Vector3(), _poleL = new THREE.Vector3(), _ax = new THREE.Vector3(), _sx = new THREE.Vector3(), _pt = new THREE.Vector3(), _wl = new THREE.Vector3(), _ln = new THREE.Vector3();
const _Rh = new THREE.Matrix4(), _Mw = new THREE.Matrix4(), _qR = new THREE.Quaternion(), _qL = new THREE.Quaternion(), _hq = new THREE.Quaternion();
const _cr = [0, 0, 0, 0], CURL_R = [0.35, 1.15, 1.25, 1.3], CURL_LP = [0.9, 1.0, 1.0, 1.0], CURL_L = [0.75, 0.85, 0.9, 0.95];

export class GunPose {
  constructor(hero) {
    const B = this.B = hero.bones; this.h = hero; this.w = 0; this.k = 0; this.kick = 0;
    this.ok = ['upperarm_r', 'lowerarm_r', 'hand_r', 'upperarm_l', 'lowerarm_l', 'hand_l'].every((n) => B[n]);
    if (!this.ok) return;
    // кисти в позе покоя: направление пальцев a, сторона большого пальца s (указательный - мизинец), ладонь n (в осях кисти)
    hero.root.updateMatrixWorld(true);
    this.hf = {};
    for (const sd of ['r', 'l']) {
      const hb = B['hand_' + sd], mid = B['middle_01_' + sd], ix = B['index_01_' + sd], pk = B['pinky_01_' + sd];
      if (!mid || !ix || !pk) { this.ok = false; return; }
      const hq = hb.getWorldQuaternion(new THREE.Quaternion()).invert(), hp = hb.getWorldPosition(new THREE.Vector3());
      const a = mid.getWorldPosition(new THREE.Vector3()).sub(hp).applyQuaternion(hq).normalize();
      const s = ix.getWorldPosition(new THREE.Vector3()).sub(pk.getWorldPosition(new THREE.Vector3())).applyQuaternion(hq);
      s.sub(a.clone().multiplyScalar(s.dot(a))).normalize();
      const n = sd === 'r' ? new THREE.Vector3().crossVectors(s, a) : new THREE.Vector3().crossVectors(a, s); // ладонь
      this.hf[sd] = { a, s, n, len: mid.getWorldPosition(new THREE.Vector3()).distanceTo(hp) };
      this.hf[sd].MlT = new THREE.Matrix4().makeBasis(a, s, new THREE.Vector3().crossVectors(a, s)).transpose(); // поза кисти в покое - постоянная
      // сгиб пальцев: ось - поперёк ладони, знак - чтобы палец шёл к ладони; в осях каждой фаланги
      this.hf[sd].f = [];
      for (const f of FING) for (let i = 1; i <= 3; i++) {
        const fb = B[f + '_0' + i + '_' + sd]; if (!fb) continue;
        const fq = fb.getWorldQuaternion(new THREE.Quaternion()), hw = hb.getWorldQuaternion(new THREE.Quaternion());
        const sW = s.clone().applyQuaternion(hw), aW = a.clone().applyQuaternion(hw), nW = n.clone().applyQuaternion(hw);
        // поворот вокруг sW на +угол уводит aW к ладони?
        const t = aW.clone().applyAxisAngle(sW, 0.3), sign = t.dot(nW) > 0 ? 1 : -1;
        const ax = sW.applyQuaternion(fq.clone().invert()).normalize();
        this.hf[sd].f.push({ b: fb, ax, sign, i, r0: fb.quaternion.clone(), fi: FING.indexOf(fb.name.split('_')[0]) });
      }
    }
  }
  shot() { this.kick = Math.min(1, this.kick + 0.7); }
  /** вызывать после микшера и поворота торса. o: { wid, aim (0..1), yaw (мир), pitch (рад), on (0..1), left (0..1 - левая на оружии) } */
  update(dt, o) {
    if (!this.ok) return 0;
    const cfg = W[o.wid], want = cfg ? o.on : 0;
    this.w += (want - this.w) * Math.min(1, dt * 10);
    if (this.w < 0.01) return 0;
    const h = this.h, B = this.B, w = this.w, aim = Math.max(0, Math.min(1, o.aim));
    this.kick = Math.max(0, this.kick - dt * 8);
    const c = cfg || this.lastC; this.lastC = c; if (!c) return 0;
    // рамка груди: вперёд - по взгляду (рыскание), вверх - мир, вправо
    const yaw = o.yaw, pit = (o.pitch || 0) * aim;
    F.set(-Math.sin(yaw), 0, -Math.cos(yaw)); RT.crossVectors(F, UPW).normalize();
    const ch = B.spine_03.getWorldPosition(_ch);
    // 15.9: «наготове» - корпус чуть вперёд, плечи вперёд (до IK: руки считаются от новых плеч)
    const rk = w * (1 - aim);
    if (rk > 0.01 && (c.lean || c.clv)) {
      if (c.lean) { rotWorldG(B.spine_02, RT, -c.lean * 0.5 * rk); rotWorldG(B.spine_03, RT, -c.lean * 0.5 * rk); }
      if (c.clv && B.clavicle_l) { rotWorldG(B.clavicle_l, UPW, -c.clv * rk); rotWorldG(B.clavicle_r, UPW, c.clv * 0.4 * rk); }
    }
    // точка рукояти и направление ствола: смесь «наготове» и прицела
    const r = c.rdy, a = c.aim;
    const grip = _grip.copy(ch).addScaledVector(RT, r[0] + (a[0] - r[0]) * aim).addScaledVector(UPW, r[1] + (a[1] - r[1]) * aim).addScaledVector(F, r[2] + (a[2] - r[2]) * aim);
    const dn = c.rdyDn * (1 - aim), inw = c.rdyIn * (1 - aim);
    const dir = _dir.copy(F).applyAxisAngle(UPW, inw).applyAxisAngle(_t1.crossVectors(UPW, F).normalize(), dn)
      .applyAxisAngle(RT, pit);
    dir.normalize();
    // отдача: рукоять назад и вверх, ствол вверх
    if (this.kick > 0) { grip.addScaledVector(dir, -0.05 * this.kick).addScaledVector(UPW, 0.015 * this.kick); dir.applyAxisAngle(RT, 0.12 * this.kick).normalize(); }
    const gup = _gup.copy(UPW).addScaledVector(dir, -dir.y).normalize(), grt = _grt.crossVectors(dir, gup).normalize();
    // правая кисть: оси кисти (x, y, z) -> (dir x up, dir, up) в мире
    const Rh = _Rh.makeBasis(_bx.crossVectors(dir, gup), dir, gup);
    const qR = _qR.setFromRotationMatrix(Rh);
    const wristR = _wr.copy(grip).sub(_t1.copy(GRIP).applyQuaternion(qR));
    // локти: вниз и наружу (у прицела - больше наружу)
    const poleR = _poleR.set(0, 0, 0).addScaledVector(UPW, -1).addScaledVector(RT, 0.6 + 0.4 * aim).addScaledVector(F, -0.3).normalize();
    const poleL = _poleL.set(0, 0, 0).addScaledVector(UPW, -1).addScaledVector(RT, -0.5 - 0.3 * aim).addScaledVector(F, -0.2).normalize();
    const hqR0 = B.hand_r.getWorldQuaternion(_hq);
    ik(B.upperarm_r, B.lowerarm_r, B.hand_r, wristR, poleR, w);
    setWorldQ(B.hand_r, hqR0.slerp(qR, w));
    // левая: у длинных - ладонью вверх под цевьём, пальцы обхватывают вправо; у пистолета - под правой кистью
    const lw = w * (o.left === undefined ? 1 : o.left);
    if (lw > 0.01) {
      const L = this.hf.l;
      let ax, sx, pt;
      if (c.pistol) { ax = _ax.copy(grt).multiplyScalar(0.75).addScaledVector(dir, 0.35).addScaledVector(gup, 0.2).normalize(); sx = _sx.copy(dir); pt = _pt.copy(grip).addScaledVector(grt, -0.035).addScaledVector(gup, -0.045); }
      else { ax = _ax.copy(grt).multiplyScalar(0.85).addScaledVector(gup, 0.35).normalize(); sx = _sx.copy(dir); pt = _pt.copy(grip).addScaledVector(dir, c.fore).addScaledVector(gup, -0.035); }
      // кисть: a -> ax, s -> sx (ортогонально)
      sx.addScaledVector(ax, -sx.dot(ax)).normalize();
      const Mw = _Mw.makeBasis(ax, sx, _t1.crossVectors(ax, sx));
      const qL = _qL.setFromRotationMatrix(Mw.multiply(L.MlT));
      const wristL = _wl.copy(pt).addScaledVector(ax, -L.len * 0.55).addScaledVector(_ln.copy(L.n).applyQuaternion(qL), -0.03);
      const hqL0 = B.hand_l.getWorldQuaternion(_hq);
      ik(B.upperarm_l, B.lowerarm_l, B.hand_l, wristL, poleL, lw);
      setWorldQ(B.hand_l, hqL0.slerp(qL, lw));
    }
    // пальцы: правая - кулак вокруг рукояти (указательный на спуске - меньше), левая - обхват
    _cr[0] = 0.06 + 0.3 * aim; for (let i = 1; i < 4; i++) _cr[i] = CURL_R[i]; // 15.9: наготове указательный вдоль ствольной коробки, не на спуске
    this.curl('r', _cr, w);
    if (lw > 0.01) this.curl('l', c.pistol ? CURL_LP : CURL_L, lw);
    return w;
  }
  curl(sd, amt, w) {
    for (const f of this.hf[sd].f) {
      const k = amt[f.fi] * (f.i === 1 ? 0.75 : f.i === 2 ? 1 : 0.7);
      q1.copy(f.r0).multiply(q2.setFromAxisAngle(f.ax, f.sign * k));
      f.b.quaternion.slerp(q1, w);
    }
    this.B['hand_' + sd].updateMatrixWorld(true);
  }
}
