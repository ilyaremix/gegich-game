// разводные мосты в игре
// Этап 13: перенесено из game.js без изменений логики (tools/modules/split.mjs). Описание системы - docs/modules/.
import * as THREE from 'three';
import * as QL from '../../core/quality.js';
import * as PROFILE from '../../ui/profile.js';
import { playEvent } from '../../play/race.js';
import { cityRoadCut, cityBridgeJump } from '../../play/city.js';
import { spansTick, spanEdges, spanGround, spanAt, JUMPA, spanLocal } from '../../world/bridges.js';
import { MAPID } from '../boot/pre.js';
import { hap, mat } from '../state.js';
import { RW } from './rw.js';
import { RA } from '../core/racectl.js';
import { hyp } from '../../core/fmath.js'; // 14: быстрый корень вместо Math.hypot

var BR_M, BR_Q, BR_P, BR_S, BR_X, BR_Y, BR_Z, BR_F, BR_L;
export function bridgePrep(R) {
  var S = RW.spans || []; if (!S.length) return;
  var unit = new THREE.BoxGeometry(1, 1, 1), lamp = new THREE.SphereGeometry(0.16, 10, 8), dm = mat('#55585f'), rm = mat('#2b2d35'), lm = new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 0.25, 0.2), toneMapped: false });
  // у каждого моста свои меши: дальние мосты отсекаются по камере и дальности (вызовов отрисовки - только у видимого)
  R.leaf = S.map(function (sp) {
    var D = new THREE.InstancedMesh(unit, dm, 2), Rr = new THREE.InstancedMesh(unit, rm, 4), Lm = new THREE.InstancedMesh(lamp, lm, 4), bs = new THREE.Sphere(new THREE.Vector3(sp.x, 8, sp.z), sp.L + sp.hw + 6);
    [D, Rr, Lm].forEach(function (m) { m.boundingSphere = bs; m.castShadow = m !== Lm && !!QL.Q.p.shadows; m.receiveShadow = m !== Lm; R.scene.add(m); });
    return { D: D, R: Rr, L: Lm, a: -1, on: -1 };
  });
  R.spanE = null; R.spanCut = S.map(function () { return false; });
  bridgeDraw(R, 0);
}
/* матрицы крыльев: шарнир у конца пролёта, крыло тянется к середине и поднимается на угол sp.a */
function bridgeDraw(R, t) {
  var S = RW.spans || []; if (!R.leaf) return;
  var cam = R.cam ? R.cam.position : null;
  S.forEach(function (sp, i) {
    var M = R.leaf[i], vis = !cam || hyp(cam.x - sp.x, cam.z - sp.z) < 520, on = sp.st !== 'closed' && Math.floor(t * 3) % 2 === 0 ? 1 : 0; // огни на концах крыльев мигают, пока мост разводят
    M.D.visible = M.R.visible = vis; M.L.visible = vis && sp.st !== 'closed';
    if (!vis || (M.a === sp.a && M.on === on)) return;
    M.a = sp.a; M.on = on;
    for (var k = 0; k < 2; k++) {
      var sd = k ? 1 : -1, a = sp.a, ux = -sd * sp.ux, uz = -sd * sp.uz; // направление от шарнира к середине
      BR_P.set(sp.x + sd * sp.ux * sp.L, 0, sp.z + sd * sp.uz * sp.L);
      BR_X.set(ux * Math.cos(a), Math.sin(a), uz * Math.cos(a)); BR_Y.set(-ux * Math.sin(a), Math.cos(a), -uz * Math.sin(a)); BR_Z.crossVectors(BR_X, BR_Y);
      BR_F.makeBasis(BR_X, BR_Y, BR_Z).setPosition(BR_P);
      BR_L.compose(BR_S.set(sp.L / 2, -0.55, 0), BR_Q.identity(), BR_P.set(sp.L + 0.02, 1.1, sp.hw * 2)); BR_M.multiplyMatrices(BR_F, BR_L); M.D.setMatrixAt(k, BR_M);
      for (var q = 0; q < 2; q++) {
        BR_L.compose(BR_S.set(sp.L / 2, 0.5, (q ? 1 : -1) * (sp.hw - 0.12)), BR_Q, BR_P.set(sp.L, 1.0, 0.22)); BR_M.multiplyMatrices(BR_F, BR_L); M.R.setMatrixAt(k * 2 + q, BR_M);
        BR_L.compose(BR_S.set(sp.L - 0.3, 1.15, (q ? 1 : -1) * (sp.hw - 0.12)), BR_Q, BR_P.setScalar(on ? 1 : 0.001)); BR_M.multiplyMatrices(BR_F, BR_L); M.L.setMatrixAt(k * 2 + q, BR_M);
      }
    }
    M.D.instanceMatrix.needsUpdate = M.R.instanceMatrix.needsUpdate = M.L.instanceMatrix.needsUpdate = true;
  });
}
export function bridgeTick(R, dt) {
  var S = RW.spans || []; if (!S.length || !R.leaf) return;
  RW.spanOn = !!(R.solo || R.coop) && MAPID === 'spb' && R.mode !== 'rally'; // 7.20: в «Городе вместе» время у всех общее - мосты разводятся одинаково
  spansTick(S, R.t, RW.spanOn);
  var me = R.me;
  S.forEach(function (sp, i) {
    if (sp.prev !== sp.st && sp.prev && !R.frozen) {
      var d = hyp(sp.x - me.x, sp.z - me.z);
      if (sp.st === 'warn' && d < 900) R.toast('РАЗВОДЯТ ' + sp.short + ' · ' + Math.ceil(sp.left) + ' С', '#FF8A1F', 'b');
      else if (sp.st === 'rise' && d < 700) R.toast(sp.short.toLowerCase() + ' разводится - разгонись и перепрыгни', '#ffd23f');
      else if (sp.st === 'closed' && d < 700) R.toast(sp.short.toLowerCase() + ' мост свели', '#d6d9e0');
    }
    // полиция не строит маршрут через разведённый мост (Дейкстра в city.js)
    var cut = sp.st !== 'closed' && sp.st !== 'warn';
    if (R.city && cut !== R.spanCut[i]) { if (!R.spanE) R.spanE = spanEdges(S, RW.gv); cityRoadCut(R.spanE[i], cut); R.spanCut[i] = cut; }
  });
  bridgeDraw(R, R.t);
}
/* машина на крутом крыле сползает вниз; прыжок с крыла и приземление на другой стороне - бонус */
export function bridgeCar(R, car, dt) {
  if (!RW.spanOn || car.foot) return;
  if (!car.air) {
    var g = spanGround(RW.spans, car.x, car.z);
    if (g && !g.gap && g.sp.a > 0.32 && g.h > 0.2) { var k = 9.8 * Math.sin(g.sp.a) * dt * 0.8; car.vx += g.side * g.sp.ux * k; car.vz += g.side * g.sp.uz * k; }
  }
}
export function bridgeTakeoff(R, car) {
  if (!RW.spanOn || !car.local) return;
  var sp = spanAt(RW.spans, car.x, car.z, 3); if (!sp || sp.a < JUMPA) { car.bj = null; return; }
  car.bj = { sp: sp, side: spanLocal(sp, car.x, car.z).s < 0 ? -1 : 1, x: car.x, z: car.z, a: sp.a };
}
export function bridgeLand(R, car, h) {
  var B = car.bj; car.bj = null; if (!B || h < -0.5) return;
  var q = spanLocal(B.sp, car.x, car.z); if ((q.s < 0 ? -1 : 1) === B.side || Math.abs(q.l) > B.sp.hw + 6) return;
  R.bridgeN = (R.bridgeN || 0) + 1; var pay = 1500; R.earn = (R.earn || 0) + pay; R.bridgePay = (R.bridgePay || 0) + pay;
  playEvent(R, 'bridge'); R.toast('+' + PROFILE.rub(pay) + ' · ' + B.sp.short.toLowerCase() + ' позади', '#12A150');
  if (R.city && cityBridgeJump(R, B.x, B.z)) R.toast('ПОГОНЯ ОСТАЛАСЬ НА ТОМ БЕРЕГУ', '#9be564', 'b');
  RA.melody(0.6); hap('heavy');
}

/* исполняемый код (по порядку исходного game.js; зовёт точка сборки) */
export function init() {
/* ---------- этап 5.4: разводные мосты - крылья пролёта, расписание, события, перекрытие маршрутов полиции ----------
   Пролёты находит src/world/bridges.js (findSpans), земля и вода на них - spanGround в rwGroundH/rwInWater.
   Разводятся только в одиночной игре (RW.spanOn): в онлайне у старой версии мосты сведены - не разъедемся. */
BR_M = new THREE.Matrix4(); BR_Q = new THREE.Quaternion(); BR_P = new THREE.Vector3(); BR_S = new THREE.Vector3(); BR_X = new THREE.Vector3(); BR_Y = new THREE.Vector3(); BR_Z = new THREE.Vector3(); BR_F = new THREE.Matrix4(); BR_L = new THREE.Matrix4();
}
