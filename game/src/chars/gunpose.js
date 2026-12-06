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
  ak: { sh: [0.06, -0.004, 0.04], rdy: [0.18, -0.115, 0.21], rdyDn: 0.54, rdyIn: 0.06, aim: [0.13, 0.075, 0.13], lean: 0.17, clv: 0.34, clvR: 0.43, tw: 0.44, knee: -0.008, head: 0.22, poleR: [0.14, -0.11] , lc: [0, 0, 0.235], lr: 0.034, palmUp: 0.3, palmMin: 0.6, wstr: 1, curlL: 0.5 },
  shotgun: { sh: [0.1, 0, 0.07], rdy: [0.15, -0.225, 0.14], rdyDn: 0.45, rdyIn: 0.06, aim: [0.13, 0.085, 0.12], lean: 0.17, clv: 0.4, clvR: 0.43, tw: 0.5, knee: -0.008, head: 0.22, poleR: [0.14, -0.11] , lc: [0, 0.005, 0.19], lr: 0.036, palmUp: 0.3, palmMin: 0.6, wstr: 1, curlL: 0.5 }, // 15.10: тоже прикладом в плечо (ствол длиннее - ниже не опустить)
  rpg: { rdy: [0.19, -0.115, 0.185], rdyDn: 0.02, rdyIn: 0.7, palmN: 0.018, aim: [0.17, 0.02, -0.04], lean: 0.035, clv: 0.21, clvR: 0.53, tw: 0.3, knee: -0.008, head: 0.22 }, // труба поперёк тела, назад длинная - вниз не опустить
  deagle: { rdy: [-0.02, -0.115, 0.445], rdyDn: 0.66, rdyIn: 0.055, palmN: 0.016, aim: [0.05, 0.04, 0.405], lean: 0.12, clv: 0.26, clvR: 0.86, knee: -0.008, head: 0.22, pistol: true , lc: [0, -0.08, -0.045], lr: 0.1, palmUp: 0.3, wstr: 1, curlL: 0.4 }, // 15.10: перед грудью
};
// 16.9: новая модель Гегича (tools/hero16): другие длины рук и кистей - свои числа, подобраны перебором по tools/test/grip.py (tools/hero16/gripfit.py);
// thR / thL - большой палец (GunPose.thumb). Оружие без записи здесь - по W. Поправить хват: стенд поз (pose.html) или gripfit.py
export const W16 = {
  ak: { sh: [0.0175, -0.024, 0.02], rdy: [0.18, -0.115, 0.21], rdyDn: 0.5, rdyIn: 0.06, aim: [0.13, 0.075, 0.13], lean: 0.09, clv: 0.34, clvR: 0.43, tw: 0.38, knee: -0.008, head: 0.22, poleR: [0.08, -0.07], lc: [0, 0, 0.235], lr: 0.034, palmUp: 0.3, palmMin: 0.6, wstr: 1, curlL: 0.5, thR: [0.375, -0.9, -0.8625, -0.9], thL: [-0.3, 0.6, 0, -0.3], poleL: [0.45, 0.05], palmN: 0.03 },
  shotgun: { sh: [0.1, 0, 0.07], rdy: [0.15, -0.225, 0.14], rdyDn: 0.45, rdyIn: 0.06, aim: [0.13, 0.085, 0.12], lean: 0.17, clv: 0.4, clvR: 0.43, tw: 0.5, knee: -0.008, head: 0.22, poleR: [0.14, -0.11], lc: [0, 0.005, 0.19], lr: 0.028, palmUp: 0.3, palmMin: 0.6, wstr: 1, curlL: 0.5, thR: [-0.825, -0.6, 0.0375, -0.3], thL: [0, 0.6, 0, -0.3], poleL: [0.45, 0.05], palmN: 0.024 },
  rpg: { rdy: [0.19, -0.115, 0.185], rdyDn: 0.02, rdyIn: 0.7, palmN: 0.018, aim: [0.17, 0.02, -0.04], lean: 0.035, clv: 0.21, clvR: 0.53, tw: 0.3, knee: -0.008, head: 0.22, thR: [-0.825, -0.6, 0.0375, -0.3] },
  deagle: { rdy: [0.02, -0.095, 0.465], rdyDn: 0.66, rdyIn: 0.055, palmN: 0.016, aim: [0.05, 0.04, 0.405], lean: 0.1, clv: 0.26, clvR: 0.76, knee: -0.008, head: 0.22, pistol: true, lc: [0, -0.08, -0.045], lr: 0.094, palmUp: 0.3, wstr: 1, curlL: 0.4, thR: [0.3, -0.6, -0.6, -1.05], thL: [0.3, -0.3, -0.3, 0], poleL: [0.35, 0.05], poleR: [0.45, -0.3], bones: {"clavicle_r": [0, 0, 6]} },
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
/** 15.12: поворот, переводящий оси (a, n) из осей кости в мировые (A, N) - мировой поворот кости */
function frameQ(a, n, A, N, out) {
  _fa.copy(a); _fn.copy(n).addScaledVector(_fa, -n.dot(_fa)).normalize(); _fc.crossVectors(_fa, _fn);
  _fA.copy(A); _fN.copy(N).addScaledVector(_fA, -N.dot(_fA)).normalize(); _fC.crossVectors(_fA, _fN);
  _fm1.makeBasis(_fa, _fn, _fc).transpose(); _fm2.makeBasis(_fA, _fN, _fC).multiply(_fm1); return out.setFromRotationMatrix(_fm2);
}
/** 15.12: угол поворота от q0 к q1 вокруг оси ax (мир), рад */
function twistAbout(q0, q1, ax) {
  _tq3.copy(q0).invert().premultiply(q1); // q1 = d * q0
  const s = _tq3.x * ax.x + _tq3.y * ax.y + _tq3.z * ax.z; let an = 2 * Math.atan2(s, _tq3.w);
  if (an > Math.PI) an -= Math.PI * 2; else if (an < -Math.PI) an += Math.PI * 2; return an;
}
const _fa = new THREE.Vector3(), _fn = new THREE.Vector3(), _fc = new THREE.Vector3(), _fA = new THREE.Vector3(), _fN = new THREE.Vector3(), _fC = new THREE.Vector3(), _fm1 = new THREE.Matrix4(), _fm2 = new THREE.Matrix4(), _tq3 = new THREE.Quaternion();
const _lq2 = new THREE.Quaternion(), _lc = new THREE.Vector3(), _ln3 = new THREE.Vector3(), _ln4 = new THREE.Vector3(), _lq1 = new THREE.Quaternion(), _ln1 = new THREE.Vector3(), _ln2 = new THREE.Vector3(), _aT = new THREE.Vector3(), _aD = new THREE.Vector3(), _aP = new THREE.Vector3(), _aU = new THREE.Vector3(), _aN = new THREE.Vector3(), _aV = new THREE.Vector3(), _aQ1 = new THREE.Quaternion(), _aQ2 = new THREE.Quaternion(), _aQ3 = new THREE.Quaternion(), _aQ4 = new THREE.Quaternion();
// 15.12: пределы скрутки: предплечье (пронация-супинация) и запястье, рад
let PRON = 1.6, WRT = 1.2; const TWMAX = 2.7; // TWMAX - скрутка предплечья костями-скрутками (рад) // меняются через GunPose.limits() (стенд, тесты)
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
      // 16.9: большой палец - поворот целиком в осях кисти (a, s, n) и сгиб фаланг 02-03 к ладони (у новой модели он иначе торчит в рукоять)
      const t1 = B['thumb_01_' + sd], t2 = B['thumb_02_' + sd], t3 = B['thumb_03_' + sd];
      if (t1 && t2 && t3) {
        const hw = hb.getWorldQuaternion(new THREE.Quaternion()), nW = n.clone().applyQuaternion(hw), td = t3.getWorldPosition(new THREE.Vector3()).sub(t2.getWorldPosition(new THREE.Vector3())).normalize();
        const fx = new THREE.Vector3().crossVectors(td, nW).normalize(), sign = td.clone().applyAxisAngle(fx, 0.3).dot(nW) > 0 ? 1 : -1;
        this.hf[sd].th = { b: t1, r0: t1.quaternion.clone(), ph: [t2, t3].map((b) => ({ b, r0: b.quaternion.clone(), ax: fx.clone().applyQuaternion(b.getWorldQuaternion(new THREE.Quaternion()).invert()).normalize(), sign })) };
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
      const R = this.hf.r, FS = (this.h.own16 && GunPose.FIST16) || GunPose.FIST, fist = new THREE.Vector3().copy(R.a).multiplyScalar(R.len * FS[0]).addScaledVector(R.n, FS[1]).addScaledVector(R.s, FS[2]); // кулак в осях кисти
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
    if (!this.nat) this.capture();
    const cfg = (this.h.own16 && W16[o.wid]) || W[o.wid], hd = cfg ? this.holder(o.wid) : null, want = hd ? o.on : 0; // 16.9: у новой модели - свои числа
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
    this.arm('r', wristR, poleR, qR, w, null);
    // левая: ладонь на support_L (точка на модели оружия - берётся после того, как правая кисть встала); ладонью вверх, пальцы обхватывают вправо
    const lw = w * (o.left === undefined ? 1 : o.left);
    if (lw > 0.01) {
      const L = this.hf.l;
      const pt = d.s.getWorldPosition(_pt), NL = this.nat && this.nat.l;
      if (NL && !c.lax) {
        // 15.12: левая кисть - от «живого» положения из клипа: только довернуть ладонь к оружию (вверх на palmUp), без скрутки кисти вокруг
        // предплечья - раньше кисть ставилась ладонью вверх и пальцами вправо жёстко, и запястье выкручивало на 150°
        const pp = this.palmPt('l', c.palmN), up = c.palmUp === undefined ? 0.6 : c.palmUp;
        // lc / lr: середина того, что обхватывает левая (цевьё; у пистолета - правый кулак) в осях оружия и радиус обхвата:
        // ладонь ложится на поверхность с той стороны, куда её естественно повернуло, а не всегда снизу
        const hold = d.s.parent, cen = c.lc ? hold.localToWorld(_lc.fromArray(c.lc)) : null;
        for (let it = 0; it < 2; it++) {
          B.lowerarm_l.getWorldQuaternion(_lq1).multiply(NL.hrel);
          _ln1.copy(L.n).applyQuaternion(_lq1); _ln2.copy(_ln1).addScaledVector(dir, -_ln1.dot(dir));
          if (_ln2.lengthSq() < 1e-4) _ln2.copy(gup); _ln2.normalize().multiplyScalar(1 - up).addScaledVector(gup, up).normalize();
          if (c.palmMin !== undefined && _ln2.dot(gup) < c.palmMin) { // ладонь не может смотреть вниз (кисть сверху на цевье) - снизу, под цевьём
            _ln2.addScaledVector(gup, -_ln2.dot(gup)); if (_ln2.lengthSq() < 1e-6) _ln2.copy(grt).negate(); _ln2.normalize().multiplyScalar(Math.sqrt(1 - c.palmMin * c.palmMin)).addScaledVector(gup, c.palmMin);
          }
          // кисть продолжает предплечье (запястье почти прямое), ладонь - к оружию: иначе запястье загибало на 90° и кожа сминалась
          // wstr: 0 - кисть от «живой» позы из клипа (только ладонь к оружию), 1 - кисть прямо по предплечью
          const ws = c.wstr === undefined ? 0.5 : c.wstr;
          _lq2.setFromUnitVectors(_ln1, _ln2).multiply(_lq1);
          B.hand_l.getWorldPosition(_ln3).sub(B.lowerarm_l.getWorldPosition(_ln4)).normalize(); _ln3.addScaledVector(_ln2, -_ln3.dot(_ln2)).normalize();
          frameQ(L.a, L.n, _ln3, _ln2, _qL); _qL.copy(_lq2.slerp(_qL, ws));
          if (cen) pt.copy(cen).addScaledVector(_ln2, -c.lr);
          this.arm('l', _wl.copy(pt).sub(_ln.copy(pp).applyQuaternion(_qL)), poleL, _qL, lw);
        }
      } else {
      const LA = c.lax || GunPose.LAX, ax = _ax.copy(grt).multiplyScalar(LA[0]).addScaledVector(dir, LA[1]).addScaledVector(gup, LA[2]).normalize(), sx = _sx.copy(dir);
      // кисть: a -> ax, s -> sx (ортогонально)
      sx.addScaledVector(ax, -sx.dot(ax)).normalize();
      const Mw = _Mw.makeBasis(ax, sx, _t1.crossVectors(ax, sx));
      const qL = _qL.setFromRotationMatrix(Mw.multiply(L.MlT));
      // кисть, которую нельзя повернуть так без вывиха (скрутка сверх предела), доворачивается назад - ладонь чуть мимо, зато рука живая
      const pp = this.palmPt('l', c.palmN);
      for (let it = 0; it < 2; it++) { _wl.copy(pt).sub(_ln.copy(pp).applyQuaternion(qL)); if (!this.armTwistClamp('l', _wl, poleL, qL)) break; }
      this.arm('l', _wl.copy(pt).sub(_ln.copy(pp).applyQuaternion(qL)), poleL, qL, lw, null);
      }
    }
    // пальцы: правая - кулак вокруг рукояти (указательный на спуске - меньше), левая - обхват
    _cr[0] = 0.06 + 0.3 * aim; for (let i = 1; i < 4; i++) _cr[i] = CURL_R[i] * GunPose.CURLK; // 15.9: наготове указательный вдоль ствольной коробки, не на спуске
    this.curl('r', _cr, w);
    if (lw > 0.01) { const cl = c.pistol ? CURL_LP : CURL_L, ck = c.curlL === undefined ? 1 : c.curlL; for (let i = 0; i < 4; i++) _cl[i] = cl[i] * ck; this.curl('l', _cl, lw); }
    if (c.thR) this.thumb('r', c.thR, w); if (c.thL && lw > 0.01) this.thumb('l', c.thL, lw);
    return w;
  }
  /** 15.12: «живая» поза руки из клипа: оси костей, ось локтевого сгиба (шарнир), кисть относительно предплечья - снимается один раз,
   * когда локоть в клипе согнут (ось сгиба из почти прямой руки неустойчива) */
  capture() {
    const B = this.B, nat = {};
    for (const sd of ['r', 'l']) {
      const up = B['upperarm_' + sd], lo = B['lowerarm_' + sd], hd = B['hand_' + sd];
      up.getWorldPosition(_tA); lo.getWorldPosition(_tB); hd.getWorldPosition(_tC);
      const u = _tB.clone().sub(_tA).normalize(), v = _tC.clone().sub(_tB).normalize(), n = new THREE.Vector3().crossVectors(u, v), s = n.length();
      if (s < 0.25 || s > 0.97) return; // локоть почти прямой или сложен - ждём другой кадр
      n.divideScalar(s);
      const qU = up.getWorldQuaternion(new THREE.Quaternion()).invert(), qL = lo.getWorldQuaternion(new THREE.Quaternion());
      nat[sd] = { aU: lo.position.clone().normalize(), nU: n.clone().applyQuaternion(qU), aL: hd.position.clone().normalize(), nL: n.clone().applyQuaternion(qL.clone().invert()),
        hrel: qL.clone().invert().multiply(hd.getWorldQuaternion(new THREE.Quaternion())) };
    }
    this.nat = nat;
  }
  /** 15.12: рука как у человека - плечо и локоть ставятся с шарниром локтя (локоть гнётся только в своей плоскости, без скрутки плеча),
   * поворот кисти вокруг оси предплечья (пронация) делят пополам предплечье и запястье (TWK) и ограничен PRON: у скелета нет костей-скруток,
   * и полный поворот одной костью сминает кожу «фантиком» (рука становится тонкой). T - запястье, pole - куда локоть, qH - кисть в мире */
  arm(sd, T, pole, qH, w) {
    const B = this.B, up = B['upperarm_' + sd], lo = B['lowerarm_' + sd], hd = B['hand_' + sd], N = this.nat && this.nat[sd];
    if (!N) { const q0 = hd.getWorldQuaternion(_hq); ik(up, lo, hd, T, pole, w); setWorldQ(hd, q0.slerp(qH, w)); return; }
    up.getWorldPosition(v1); lo.getWorldPosition(v2); hd.getWorldPosition(v3);
    const a = v1.distanceTo(v2), b = v2.distanceTo(v3);
    if (w < 1) T = _aT.copy(v3).lerp(T, w);
    const d = Math.min(a + b - 1e-3, Math.max(Math.abs(a - b) + 1e-3, v1.distanceTo(T)));
    const D = _aD.copy(T).sub(v1).normalize();
    const ca = (a * a + d * d - b * b) / (2 * a * d), sa = Math.sqrt(Math.max(0, 1 - ca * ca));
    const P = _aP.copy(pole).addScaledVector(D, -pole.dot(D)).normalize();
    const u = _aU.copy(D).multiplyScalar(ca).addScaledVector(P, sa).normalize(); // плечо -> локоть
    const n = _aN.crossVectors(P, D).normalize(); // ось сгиба локтя
    setWorldQ(up, up.getWorldQuaternion(_hq).slerp(frameQ(N.aU, N.nU, u, n, _aQ1), w));
    lo.getWorldPosition(v2); const v = _aV.copy(T).sub(v2).normalize(); // локоть -> запястье
    const qLo = frameQ(N.aL, N.nL, v, n, _aQ2);
    // пронация: сколько кисти нужно повернуться вокруг предплечья относительно «живого» хвата из клипа
    const tw = twistAbout(_aQ3.copy(qLo).multiply(N.hrel), qH, v), TW = this.h.tw && this.h.tw[sd];
    if (TW && TW.length) { // 15.12: есть кости-скрутки - предплечье без скрутки, скрутка плавно по длине (TWMAX - предел человека)
      const tt = Math.max(-TWMAX, Math.min(TWMAX, tw)) * w;
      setWorldQ(lo, lo.getWorldQuaternion(_hq).slerp(qLo, w));
      for (let k = 0; k < TW.length; k++) TW[k].quaternion.setFromAxisAngle(TW.axis, tt * (k + 1) / TW.length);
      setWorldQ(hd, hd.getWorldQuaternion(_hq).slerp(qH, w));
      this.lastTw = this.lastTw || {}; this.lastTw[sd] = [tw, tt]; return;
    }
    let tau = Math.max(-PRON, Math.min(PRON, tw * GunPose.TWK));
    if (Math.abs(tw - tau) > WRT) tau = Math.max(-PRON, Math.min(PRON, tw - Math.sign(tw) * WRT)); // на запястье - не больше WRT, остальное - предплечью
    setWorldQ(lo, lo.getWorldQuaternion(_hq).slerp(_aQ4.setFromAxisAngle(v, tau).multiply(qLo), w));
    setWorldQ(hd, hd.getWorldQuaternion(_hq).slerp(qH, w));
    this.lastTw = this.lastTw || {}; this.lastTw[sd] = [tw, tau];
  }
  /** 15.12: кисть qH сверх предела скрутки (PRON на предплечье + WRT на запястье) доворачивается назад; true - если доворачивали */
  armTwistClamp(sd, T, pole, qH) {
    const B = this.B, N = this.nat && this.nat[sd]; if (!N) return false;
    const up = B['upperarm_' + sd], lo = B['lowerarm_' + sd], hd = B['hand_' + sd]; up.getWorldPosition(v1); lo.getWorldPosition(v2); hd.getWorldPosition(v3);
    const Dd = _aD.copy(T).sub(v1); // где был бы локоть - как в arm()
    const la = v1.distanceTo(v2), lb = v2.distanceTo(v3), d = Math.min(la + lb - 1e-3, Math.max(Math.abs(la - lb) + 1e-3, Dd.length()));
    const D = Dd.normalize(), ca = (la * la + d * d - lb * lb) / (2 * la * d), sa = Math.sqrt(Math.max(0, 1 - ca * ca));
    const P = _aP.copy(pole).addScaledVector(D, -pole.dot(D)).normalize();
    const E = _aT.copy(v1).addScaledVector(D, la * ca).addScaledVector(P, la * sa), v = _aV.copy(T).sub(E).normalize(), n = _aN.crossVectors(P, D).normalize();
    const qLo = frameQ(N.aL, N.nL, v, n, _aQ2), tw = twistAbout(_aQ3.copy(qLo).multiply(N.hrel), qH, v), lim = (this.h.tw && this.h.tw[sd] && this.h.tw[sd].length) ? TWMAX : PRON + WRT;
    if (Math.abs(tw) <= lim) return false;
    qH.premultiply(_aQ4.setFromAxisAngle(v, -(tw - Math.sign(tw) * lim))); return true;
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
    const B = this.B, lo = B['lowerarm_' + sd], hb = B['hand_' + sd], f = this.hf[sd], N = this.nat && this.nat[sd];
    if (N) { lo.getWorldPosition(_tA); hb.getWorldPosition(_tB); _tB.sub(_tA).normalize(); return twistAbout(lo.getWorldQuaternion(_tq).multiply(N.hrel), hb.getWorldQuaternion(_tq2), _tB); } // 15.12: от «живого» хвата из клипа
    if (!lo || !f.rel) return 0;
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
  palmPt(sd, pn) { const f = this.hf[sd], o16 = this.h.own16 && GunPose.PALM16; return f.palm.copy(f.a).multiplyScalar(f.len * (o16 ? o16[0] : GunPose.PALMA)).addScaledVector(f.n, pn === undefined ? (o16 ? o16[1] : GunPose.PALMN) : pn); }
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
  /** 16.9: большой палец: t = [поворот вокруг a, s, n кисти, сгиб фаланг] (рад), w - вес */
  thumb(sd, t, w) {
    const T = this.hf[sd].th; if (!T || !t) return; const f = this.hf[sd];
    q1.setFromAxisAngle(f.a, t[0]); q2.setFromAxisAngle(f.s, t[1]); q1.multiply(q2); q2.setFromAxisAngle(f.n, t[2]); q1.multiply(q2).multiply(T.r0);
    T.b.quaternion.slerp(q1, w);
    for (const p of T.ph) { q1.copy(p.r0).multiply(q2.setFromAxisAngle(p.ax, p.sign * t[3])); p.b.quaternion.slerp(q1, w); }
    this.B['hand_' + sd].updateMatrixWorld(true);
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
GunPose.limits = (p, w) => { if (p !== undefined) PRON = p; if (w !== undefined) WRT = w; return [PRON, WRT]; };
GunPose.W16 = W16; GunPose.FIST16 = null; GunPose.PALM16 = null; // 16.9: у новой модели (null - как у старой)
GunPose.W = W; // 15.9: для подбора поз в тестах и стенде поз (pose.html)
GunPose.FIST = [0.6, 0.065, 0.022]; // 15.9: середина кулака правой в осях кисти: доля длины кисти к пальцам, к ладони, к большому пальцу (м)
GunPose.LAX = [0.85, 0, 0.35]; // 15.9: куда смотрят пальцы левой (вправо, вперёд по стволу, вверх)
GunPose.TWK = 0.5; // 15.9: доля перекрута кисти, которую забирает предплечье
GunPose.CURLK = 0.95; // 15.9: сжатие кулака правой (доля CURL_R)
GunPose.PALMN = 0.03; GunPose.PALMA = 0.55; // 15.9: точка касания левой - доля длины кисти к пальцам и от оси кисти до кожи ладони, м
