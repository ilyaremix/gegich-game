// 9.8б: хват оружия двумя руками (процедурно, поверх клипов). В наборе клипов UAL нет ходьбы с автоматом - только пистолет
// одной рукой, поэтому руки ставятся сами: оружие - в точку у пояса («наготове») или у плеча (прицел), правая кисть держит
// рукоять, левая - цевьё (у пистолета - обхватывает правую), локти - двухзвенным IK вниз и наружу, пальцы сжаты.
// Ноги и корпус - из клипов (ходьба, бег), поэтому шаг живой, а оружие не болтается в одной руке.
import * as THREE from 'three';

// оружие в кисти hand_r (держатель weapons.js/rifle.js): ствол - локальная +y кисти, верх оружия - +z; точки хвата grip_R / support_L - на модели (weapons.js HOLD)
// по оружию (15.9): rdy / aim - где точка grip_R (рукоять) относительно груди: вправо, вверх, вперёд (м); rdyDn - ствол вниз, rdyIn - внутрь (рад)
// в «наготове»; lean - корпус вперёд, clv - плечи вперёд (левое; правое - доля clvR) - иначе до цевья не дотянуться согнутой рукой;
// tw - корпус вполоборота вправо (левое плечо вперёд); pistol - пальцы левой обхватом. Левая кисть всегда ставится на точку support_L модели (weapons.js HOLD)
export const W = { // 15.10: по схеме автора, подобрано перебором по tools/test/grip.py (цели схемы, ладонь левой на support_L, без пересечений)
  ak: { sh: [0.06, -0.004, 0.04], rdy: [0.18, -0.115, 0.21], rdyDn: 0.54, rdyIn: 0.06, aim: [0.13, 0.075, 0.13], lean: 0.17, clv: 0.34, clvR: 0.43, tw: 0.44, knee: -0.008, head: 0.22, poleR: [0.14, -0.11] },
  shotgun: { sh: [0.1, 0, 0.07], rdy: [0.15, -0.225, 0.14], rdyDn: 0.45, rdyIn: 0.06, aim: [0.13, 0.085, 0.12], lean: 0.17, clv: 0.4, clvR: 0.43, tw: 0.5, knee: -0.008, head: 0.22, poleR: [0.14, -0.11] }, // 15.10: тоже прикладом в плечо (ствол длиннее - ниже не опустить)
  rpg: { rdy: [0.19, -0.115, 0.185], rdyDn: 0.02, rdyIn: 0.7, palmN: 0.018, aim: [0.17, 0.02, -0.04], lean: 0.035, clv: 0.21, clvR: 0.53, tw: 0.3, knee: -0.008, head: 0.22 }, // труба поперёк тела, назад длинная - вниз не опустить
  deagle: { rdy: [-0.02, -0.083, 0.445], rdyDn: 0.66, rdyIn: 0.055, palmN: 0.016, aim: [0.05, 0.04, 0.405], lean: 0.12, clv: 0.26, clvR: 0.86, knee: -0.008, head: 0.22, pistol: true }, // 15.10: перед грудью
};
// 15.9: разведение локтей в стороны
const POLE = 0.45;
const _t2 = new THREE.Vector3(), _kF = [new THREE.Vector3(), new THREE.Vector3()], _kQ = [new THREE.Quaternion(), new THREE.Quaternion()], _kP = new THREE.Vector3(), _tA = new THREE.Vector3(), _tB = new THREE.Vector3(), _tC = new THREE.Vector3(), _tD = new THREE.Vector3(), _tE = new THREE.Vector3(), _tq = new THREE.Quaternion(), _tq2 = new THREE.Quaternion();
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
const _cl = [0, 0, 0, 0], _cr = [0, 0, 0, 0], CURL_R = [0.35, 1.15, 1.25, 1.3], CURL_LP = [0.9, 1.0, 1.0, 1.0], CURL_L = [0.75, 0.85, 0.9, 0.95];

export class GunPose {
  constructor(hero) {
    const B = this.B = hero.bones; this.h = hero; this.w = 0; this.k = 0; this.kick = 0;
    this.ok = ['upperarm_r', 'lowerarm_r', 'hand_r', 'upperarm_l', 'lowerarm_l', 'hand_l'].every((n) => B[n]);
    if (!this.ok) return;
    // кисти в позе покоя: направление пальцев a, сторона большого пальца s (указательный - мизинец), ладонь n (в осях кисти)
    hero.root.updateMatrixWorld(true);
    if (B.Head) this.headF = new THREE.Vector3(-Math.sin(hero.root.rotation.y), 0, -Math.cos(hero.root.rotation.y)).applyQuaternion(B.Head.getWorldQuaternion(new THREE.Quaternion()).invert()); // 15.10: взгляд в осях головы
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
      this.hf[sd].palm = new THREE.Vector3(); // 15.9: середина ладони на коже (у левой - точка касания support_L), считается в palmPt
      { const lo = B['lowerarm_' + sd]; if (lo) this.hf[sd].rel = lo.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(hb.getWorldQuaternion(new THREE.Quaternion())); } // кисть относительно предплечья в покое (для раскрутки)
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
  /** 15.9: держатель оружия в кисти; при первом взятии оружие сдвигается в ладони так, чтобы grip_R (рукоять) пришлась в середину кулака */
  /** (тесты) заново подогнать оружие в ладони */
  refit() { const h = this.h; for (const hold of [h.rifle, ...Object.values(h.hw || {})]) { const d = hold && hold.userData.gp; if (!d) continue; hold.matrix.elements[12] -= d.dl.x; hold.matrix.elements[13] -= d.dl.y; hold.matrix.elements[14] -= d.dl.z; delete hold.userData.gp; } this.lastD = null; }
  holder(wid) {
    const h = this.h, hold = wid === 'ak' ? h.rifle : h.hw && h.hw[wid];
    if (!hold) return null;
    let d = hold.userData.gp;
    if (!d) {
      const g = hold.getObjectByName('grip_R'), s = hold.getObjectByName('support_L'); if (!g || !s) return null;
      const R = this.hf.r, FS = GunPose.FIST, fist = new THREE.Vector3().copy(R.a).multiplyScalar(R.len * FS[0]).addScaledVector(R.n, FS[1]).addScaledVector(R.s, FS[2]); // кулак в осях кисти
      const gH = g.position.clone().applyMatrix4(hold.matrix), dl = fist.clone().sub(gH);
      hold.matrix.elements[12] += dl.x; hold.matrix.elements[13] += dl.y; hold.matrix.elements[14] += dl.z; hold.matrixWorldNeedsUpdate = true;
      const k = hold.getObjectByName('stock'), m3 = new THREE.Matrix3().setFromMatrix4(hold.matrix);
      const gs = k ? g.position.clone().sub(k.position).applyMatrix3(m3) : null; // 15.10: от затыльника до рукояти в осях кисти
      d = hold.userData.gp = { g, s, k, gH: fist, dl, gs };
    }
    return d;
  }
  /** вызывать после микшера и поворота торса. o: { wid, aim (0..1), yaw (мир), pitch (рад), on (0..1), left (0..1 - левая на оружии) } */
  update(dt, o) {
    if (!this.ok) return 0;
    const cfg = W[o.wid], hd = cfg ? this.holder(o.wid) : null, want = hd ? o.on : 0;
    this.w += (want - this.w) * Math.min(1, dt * 10);
    if (this.w < 0.01) return 0;
    const h = this.h, B = this.B, w = this.w, aim = Math.max(0, Math.min(1, o.aim));
    this.kick = Math.max(0, this.kick - dt * 8);
    const c = cfg || this.lastC, d = hd || this.lastD; this.lastC = c; this.lastD = d; if (!c || !d) return 0;
    // рамка груди: вперёд - по взгляду (рыскание), вверх - мир, вправо
    const yaw = o.yaw, pit = (o.pitch || 0) * aim;
    F.set(-Math.sin(yaw), 0, -Math.cos(yaw)); RT.crossVectors(F, UPW).normalize();
    const ch = B.spine_03.getWorldPosition(_ch);
    // 15.9: «наготове» - корпус чуть вперёд, плечи вперёд (до IK: руки считаются от новых плеч); голова остаётся прямо
    const rk = w * (1 - aim), sk = rk * (o.still === undefined ? 1 : o.still);
    if (sk > 0.01 && c.knee) this.knees(c.knee * sk);
    if (rk > 0.01 && c.head) { rotWorldG(B.neck_01, RT, c.head * 0.5 * rk); rotWorldG(B.Head, RT, c.head * 0.5 * rk); } // 15.10: голова прямо (в клипе покоя опущена)
    if (rk > 0.01 && (c.lean || c.clv || c.tw)) {
      if (c.lean) { rotWorldG(B.spine_02, RT, -c.lean * 0.5 * rk); rotWorldG(B.spine_03, RT, -c.lean * 0.5 * rk); rotWorldG(B.neck_01, RT, c.lean * 0.9 * rk); }
      if (c.tw) { rotWorldG(B.spine_02, UPW, -c.tw * 0.5 * rk); rotWorldG(B.spine_03, UPW, -c.tw * 0.5 * rk); rotWorldG(B.neck_01, UPW, c.tw * 0.8 * rk); } // корпус вполоборота: левое плечо к цевью, голова прямо
      if (c.clv && B.clavicle_l) { rotWorldG(B.clavicle_l, UPW, -c.clv * rk); rotWorldG(B.clavicle_r, UPW, c.clv * (c.clvR === undefined ? 0.4 : c.clvR) * rk); }
    }
    // 15.11 (стенд поз): добавки к костям корпуса «наготове», градусы: наклон вперёд-назад, поворот, завал вбок
    if (rk > 0.01 && c.bones) for (const bn in c.bones) { const b = B[bn], v = c.bones[bn]; if (!b || !v) continue;
      const k = rk * Math.PI / 180; if (v[0]) rotWorldG(b, RT, -v[0] * k); if (v[1]) rotWorldG(b, UPW, -v[1] * k); if (v[2]) rotWorldG(b, F, v[2] * k); }
    // направление ствола: «наготове» - вниз на rdyDn и внутрь на rdyIn, в прицеле - по взгляду
    const dn = c.rdyDn * (1 - aim), inw = c.rdyIn * (1 - aim);
    _dir.copy(F).applyAxisAngle(UPW, inw); // 15.9: вниз - вокруг оси поперёк уже повёрнутого ствола (наклон ровно rdyDn)
    const dir = _dir.applyAxisAngle(_t1.crossVectors(UPW, _dir).normalize(), dn).applyAxisAngle(RT, pit);
    dir.normalize();
    // положение оружия: в прицеле - рукоять от груди (aim); наготове - от груди (rdy) или, у автомата, затыльник приклада в плечо (sh:
    // от плечевого сустава вправо, вверх, вперёд) - тогда рукоять там, куда её ставит сам автомат; руки подстраиваются под оружие
    const r = c.rdy, a = c.aim;
    const grip = _grip.copy(ch).addScaledVector(RT, a[0]).addScaledVector(UPW, a[1]).addScaledVector(F, a[2]);
    if (aim < 0.999) {
      const gup0 = _gup.copy(UPW).addScaledVector(dir, -dir.y).normalize();
      if (c.sh && d.gs) {
        B.upperarm_r.getWorldPosition(_t2).addScaledVector(RT, c.sh[0]).addScaledVector(UPW, c.sh[1]).addScaledVector(F, c.sh[2]); // затыльник
        this.stockAt = _t2;
        _qR.setFromRotationMatrix(_Rh.makeBasis(_bx.crossVectors(dir, gup0), dir, gup0));
        _t2.add(_t1.copy(d.gs).applyQuaternion(_qR));
      } else _t2.copy(ch).addScaledVector(RT, r[0]).addScaledVector(UPW, r[1]).addScaledVector(F, r[2]);
      grip.lerp(_t2, 1 - aim);
    }
    // отдача: рукоять назад и вверх, ствол вверх
    if (this.kick > 0) { grip.addScaledVector(dir, -0.05 * this.kick).addScaledVector(UPW, 0.015 * this.kick); dir.applyAxisAngle(RT, 0.12 * this.kick).normalize(); }
    const gup = _gup.copy(UPW).addScaledVector(dir, -dir.y).normalize();
    if (c.roll) gup.applyAxisAngle(dir, c.roll * (1 - aim)); // 15.11 (стенд поз): завал оружия вокруг ствола
    const grt = _grt.crossVectors(dir, gup).normalize();
    // правая кисть: оси кисти (x, y, z) -> (dir x up, dir, up) в мире; запястье = рукоять минус grip_R в осях кисти
    const Rh = _Rh.makeBasis(_bx.crossVectors(dir, gup), dir, gup);
    const qR = _qR.setFromRotationMatrix(Rh);
    const wristR = _wr.copy(grip).sub(_t1.copy(d.gH).applyQuaternion(qR));
    // 15.9: локти вниз и немного в стороны (не назад и не внутрь к телу)
    const pr = c.poleR || [POLE, 0.05]; // 15.10: у автомата локоть к рёбрам (вниз, чуть назад)
    const poleR = _poleR.set(0, 0, 0).addScaledVector(UPW, -1).addScaledVector(RT, pr[0] + (POLE + 0.3 - pr[0]) * aim).addScaledVector(F, pr[1] * (1 - aim) + 0.05 * aim).normalize();
    const pl = c.poleL || [POLE, 0.05]; // 15.11: левый локоть - в сторону, вперёд (стенд поз)
    const poleL = _poleL.set(0, 0, 0).addScaledVector(UPW, -1).addScaledVector(RT, -pl[0] - (POLE + 0.3 - pl[0]) * aim).addScaledVector(F, pl[1] * (1 - aim) + 0.05 * aim).normalize();
    const hqR0 = B.hand_r.getWorldQuaternion(_hq);
    ik(B.upperarm_r, B.lowerarm_r, B.hand_r, wristR, poleR, w);
    setWorldQ(B.hand_r, hqR0.slerp(qR, w));
    this.untwist('r', GunPose.TWK * w);
    // левая: ладонь на support_L (точка на модели оружия - берётся после того, как правая кисть встала); ладонью вверх, пальцы обхватывают вправо
    const lw = w * (o.left === undefined ? 1 : o.left);
    if (lw > 0.01) {
      const L = this.hf.l;
      const pt = d.s.getWorldPosition(_pt);
      const LA = c.lax || GunPose.LAX, ax = _ax.copy(grt).multiplyScalar(LA[0]).addScaledVector(dir, LA[1]).addScaledVector(gup, LA[2]).normalize(), sx = _sx.copy(dir);
      // кисть: a -> ax, s -> sx (ортогонально)
      sx.addScaledVector(ax, -sx.dot(ax)).normalize();
      const Mw = _Mw.makeBasis(ax, sx, _t1.crossVectors(ax, sx));
      const qL = _qL.setFromRotationMatrix(Mw.multiply(L.MlT));
      const wristL = _wl.copy(pt).sub(_ln.copy(this.palmPt('l', c.palmN)).applyQuaternion(qL));
      const hqL0 = B.hand_l.getWorldQuaternion(_hq);
      ik(B.upperarm_l, B.lowerarm_l, B.hand_l, wristL, poleL, lw);
      setWorldQ(B.hand_l, hqL0.slerp(qL, lw));
      this.untwist('l', GunPose.TWK * lw);
    }
    // пальцы: правая - кулак вокруг рукояти (указательный на спуске - меньше), левая - обхват
    _cr[0] = 0.06 + 0.3 * aim; for (let i = 1; i < 4; i++) _cr[i] = CURL_R[i] * GunPose.CURLK; // 15.9: наготове указательный вдоль ствольной коробки, не на спуске
    this.curl('r', _cr, w);
    if (lw > 0.01) { const cl = c.pistol ? CURL_LP : CURL_L, ck = c.curlL === undefined ? 1 : c.curlL; for (let i = 0; i < 4; i++) _cl[i] = cl[i] * ck; this.curl('l', _cl, lw); }
    return w;
  }
  /** 15.10: колени чуть согнуты - таз ниже на d (м), стопы остаются на месте (IK ног) */
  knees(d) {
    const B = this.B; if (!B.pelvis || !B.thigh_l || !B.foot_l) return;
    const S = ['l', 'r'];
    for (let i = 0; i < 2; i++) { B['foot_' + S[i]].getWorldPosition(_kF[i]); B['foot_' + S[i]].getWorldQuaternion(_kQ[i]); }
    const pv = B.pelvis; pv.getWorldPosition(_kP); _kP.y -= d; pv.parent.worldToLocal(_kP); pv.position.copy(_kP); pv.updateMatrixWorld(true);
    for (let i = 0; i < 2; i++) {
      const th = B['thigh_' + S[i]], ca = B['calf_' + S[i]], ft = B['foot_' + S[i]];
      ca.getWorldPosition(_kP).sub(th.getWorldPosition(_tA)); // колено - куда смотрело (вперёд)
      _tB.copy(F).multiplyScalar(0.6).addScaledVector(RT, i ? 0.25 : -0.25).addScaledVector(_kP.normalize(), 0.2).normalize();
      ik(th, ca, ft, _kF[i], _tB, 1); setWorldQ(ft, _kQ[i]);
    }
  }
  /** 15.9: перекрут запястья - угол (рад) поворота кисти вокруг оси предплечья относительно позы покоя */
  wristTwist(sd) {
    const B = this.B, lo = B['lowerarm_' + sd], hb = B['hand_' + sd], f = this.hf[sd]; if (!lo || !f.rel) return 0;
    lo.getWorldPosition(_tA); hb.getWorldPosition(_tB); _tB.sub(_tA).normalize();
    lo.getWorldQuaternion(_tq).multiply(f.rel); _tC.copy(f.s).applyQuaternion(_tq); _tC.addScaledVector(_tB, -_tC.dot(_tB)).normalize(); // кисть без перекрута
    hb.getWorldQuaternion(_tq); _tD.copy(f.s).applyQuaternion(_tq); _tD.addScaledVector(_tB, -_tD.dot(_tB)).normalize(); // кисть сейчас
    let an = Math.acos(Math.max(-1, Math.min(1, _tC.dot(_tD)))); if (_tE.crossVectors(_tC, _tD).dot(_tB) < 0) an = -an; return an;
  }
  /** 15.9: перекрут кисти забирает предплечье (у скелета нет костей-скруток: иначе запястье выкручено «фантиком») */
  untwist(sd, k) {
    const an = this.wristTwist(sd); if (Math.abs(an) < 0.01) return;
    const B = this.B, lo = B['lowerarm_' + sd], hb = B['hand_' + sd]; hb.getWorldQuaternion(_tq2);
    lo.getWorldPosition(_tA); hb.getWorldPosition(_tB); _tB.sub(_tA).normalize();
    rotWorldG(lo, _tB, an * k); setWorldQ(hb, _tq2);
  }
  /** 15.10 (тесты): наклон взгляда головы, рад (+ вверх) */
  headPitch() { const q = this.B.Head.getWorldQuaternion(new THREE.Quaternion()); return Math.asin(Math.max(-1, Math.min(1, this.headF.clone().applyQuaternion(q).y))); }
  /** 15.9: точка ладони на коже в осях кисти */
  palmPt(sd, pn) { const f = this.hf[sd]; return f.palm.copy(f.a).multiplyScalar(f.len * GunPose.PALMA).addScaledVector(f.n, pn === undefined ? GunPose.PALMN : pn); }
  /** 15.9 (тесты): ладонь левой до support_L и середина кулака правой до grip_R, м; углы в локтях, градусы */
  check() {
    const d = this.lastD, B = this.B; if (!d) return null;
    const pr = (sd) => { const hb = B['hand_' + sd], f = this.hf[sd], q = hb.getWorldQuaternion(new THREE.Quaternion());
      return hb.getWorldPosition(new THREE.Vector3()).add((sd === 'l' ? this.palmPt('l', this.lastC && this.lastC.palmN) : d.gH).clone().applyQuaternion(q)); };
    const ang = (u, l, hh) => { const s = u.getWorldPosition(new THREE.Vector3()), e = l.getWorldPosition(new THREE.Vector3()), k = hh.getWorldPosition(new THREE.Vector3());
      return Math.acos(Math.max(-1, Math.min(1, s.sub(e).normalize().dot(k.sub(e).normalize())))) * 180 / Math.PI; };
    return { left: pr('l').distanceTo(d.s.getWorldPosition(new THREE.Vector3())), right: pr('r').distanceTo(d.g.getWorldPosition(new THREE.Vector3())),
      elbowR: ang(B.upperarm_r, B.lowerarm_r, B.hand_r), elbowL: ang(B.upperarm_l, B.lowerarm_l, B.hand_l), twistR: this.wristTwist('r') * 57.3, twistL: this.wristTwist('l') * 57.3,
      kneeL: 180 - ang(B.thigh_l, B.calf_l, B.foot_l), kneeR: 180 - ang(B.thigh_r, B.calf_r, B.foot_r), headPitch: this.headPitch() * 57.3 };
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
GunPose.W = W; // 15.9: для подбора поз в тестах и стенде поз (pose.html)
GunPose.FIST = [0.6, 0.065, 0.022]; // 15.9: середина кулака правой в осях кисти: доля длины кисти к пальцам, к ладони, к большому пальцу (м)
GunPose.LAX = [0.85, 0, 0.35]; // 15.9: куда смотрят пальцы левой (вправо, вперёд по стволу, вверх)
GunPose.TWK = 0.75; // 15.9: доля перекрута кисти, которую забирает предплечье
GunPose.CURLK = 0.95; // 15.9: сжатие кулака правой (доля CURL_R)
GunPose.PALMN = 0.03; GunPose.PALMA = 0.55; // 15.9: точка касания левой - доля длины кисти к пальцам и от оси кисти до кожи ладони, м
