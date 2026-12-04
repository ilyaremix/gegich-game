// бабушка с корюшкой
// Этап 13: перенесено из game.js без изменений логики (tools/modules/split.mjs). Описание системы - docs/modules/.
import * as THREE from 'three';
import * as QL from '../../core/quality.js';
import { spbOnRoad, spbInWater, spbRoofH } from '../../world/spb.js';
import * as PROFILE from '../../ui/profile.js';
import { MB, mt as vmt, box as vbox, cyl as vcyl, T as vT, tor as vtor, sph as vsph } from '../../vehicles/geo.js';
import { FLAG as PFLAG } from '../../chars/people.js';
import { playEvent } from '../../play/race.js';
import { cityNet, cityOffense } from '../../play/city.js';
import { grannySpots, BQ, bqNextIn, pickGranny, GRANNY, line as bqLine, sisterOrder, bqTime, bqPay } from '../../play/babushka.js';
import { shortStreet } from '../../play/orders.js';
import { pathTo as srPath } from '../../play/street.js';
import { Snd } from '../audio/snd.js';
import { canvasTex, hap } from '../state.js';
import { RW, rwInBuilding } from '../world/rw.js';
import { rwBaseY, rwInWater } from '../world/rwgraph.js';
import { carM } from '../vehicles/carmodel.js';
import { carRepair } from '../vehicles/cardamage.js';
import { RA } from '../core/racectl.js';
import { pplNpcAnim, pplNpcClip } from '../chars/peopleglue.js';
import { raceStreetAt } from '../play/citycops.js';
import { coopEv } from '../net/coop.js';
import { hyp } from '../../core/fmath.js'; // 14: быстрый корень вместо Math.hypot

var BQ_ZINA, BQV;
var BQ_VALYA = { sx: 'f', top: 0x8a5a3a, bot: 0x3d4250, shoe: 0x1b1b1e, hair: 0xd0d0d0, skin: 0.08, style: 2, flags: 0 };
export function bqBusy(R) { var S = R.bq; return !!(S && (S.ph === 'offer' || S.ph === 'carry')); }
export function bqCands() { // места на набережных - один раз на карту (растр воды без разведённых мостов)
  if (RW.bqC) return RW.bqC;
  if (!RW.spb) return (RW.bqC = []);
  RW.bqC = grannySpots(cityNet(), { onRoad: function (x, z) { return spbOnRoad(RW, x, z); }, inWater: function (x, z) { return spbInWater(RW, x, z); }, inBld: function (x, z) { return spbRoofH(RW, x, z) > 3; } }, RW.spb.R - 90, BQ.spacing);
  return RW.bqC;
}
function bqSidewalk(x, z) { // тротуар у точки заказа (она на краю полосы): Валя - на 0,8 м за бордюром, лицом к дороге
  for (var s = 0.5; s <= 9; s += 0.5) for (var k = 0; k < 12; k++) {
    var a = k / 12 * Math.PI * 2, dx = Math.cos(a), dz = Math.sin(a), qx = x + dx * s, qz = z + dz * s;
    if (spbOnRoad(RW, qx, qz) || rwInWater(qx, qz) || rwInBuilding(qx, qz, 1)) continue;
    var px = qx + dx * 0.8, pz = qz + dz * 0.8; if (spbOnRoad(RW, px, pz) || rwInWater(px, pz) || rwInBuilding(px, pz, 1)) { px = qx; pz = qz; }
    return [px, pz, Math.atan2(dx, dz)];
  }
  return [x, z, 0];
}
export function questBeam(R, col) { // столб света над точкой (как маяк заказа): материал - как у маяка, шейдер уже собран
  var bm = null; R.beacon.traverse(function (o) { if (!bm && o.isMesh && o.material && o.material.map && o.material.blending === THREE.AdditiveBlending) bm = o.material; });
  var b = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 34, 16, 1, true), new THREE.MeshBasicMaterial({ map: bm && bm.map, color: col, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
  b.visible = false; b.userData.dyn = true; R.scene.add(b); return b;
}
function bqStallMesh(R) { // столик: клеёнка, эмалированный таз с горкой корюшки, рыбки на газете, ведро; картонка «КОРЮШКА» - на краю столика
  if (R.bqStall) return R.bqStall;
  var mb = new MB(), Tb = vmt('#d9dccf', 0.6, 0.05), Lg = vmt('#3a3d44', 0.45, 0.6), Bs = vmt('#2f67b5', 0.3, 0.1), Bi = vmt('#e9ecef', 0.3, 0.05), Fs = vmt('#c3ccd0', 0.28, 0.7), Fb = vmt('#7d958e', 0.35, 0.5), Np = vmt('#e6dfcb', 0.9, 0), Bk = vmt('#9aa1a6', 0.35, 0.75), f;
  vbox(mb, Tb, 0, 0, 0.76, -0.7, 1.0, 0.035, 0.6, 0.008);
  for (var i = -1; i <= 1; i += 2) for (var j = -1; j <= 1; j += 2) vcyl(mb, Lg, 0, vT(i * 0.44, 0.38, -0.7 + j * 0.25), 0.014, 0.014, 0.76, 6);
  vcyl(mb, Bs, 0, vT(-0.2, 0.855, -0.7), 0.29, 0.2, 0.15, 20, true);
  vcyl(mb, Bi, 0, vT(-0.2, 0.855, -0.7), 0.285, 0.195, 0.148, 20, true, 0, 0, true);
  vcyl(mb, Bi, 0, vT(-0.2, 0.785, -0.7), 0.195, 0.195, 0.006, 20);
  vtor(mb, Bi, 0, vT(-0.2, 0.93, -0.7, Math.PI / 2, 0, 0), 0.29, 0.012, 0, 6, 24);
  vsph(mb, Fs, 0, vT(-0.2, 0.86, -0.7, 0, 0, 0, 1, 0.38, 1), 0.25, 16, 8, 0, Math.PI / 2);
  for (f = 0; f < 7; f++) { var an = f * 2.4, rr = 0.05 + (f % 3) * 0.06; vsph(mb, f % 2 ? Fb : Fs, 0, vT(-0.2 + Math.cos(an) * rr, 0.95 - rr * 0.3, -0.7 + Math.sin(an) * rr, 0, an, 0.1, 0.085, 0.02, 0.028), 1, 8, 5); }
  vbox(mb, Np, 0, 0.24, 0.781, -0.72, 0.4, 0.005, 0.3, 0);
  for (f = 0; f < 5; f++) vsph(mb, f === 2 ? Fb : Fs, 0, vT(0.24, 0.797, -0.82 + f * 0.05, 0, 0.12 * (f - 2), 0, 0.09, 0.016, 0.024), 1, 8, 5);
  vcyl(mb, Bk, 0, vT(0.74, 0.17, -0.38), 0.15, 0.12, 0.34, 14, true); vcyl(mb, Bk, 0, vT(0.74, 0.17, -0.38), 0.146, 0.116, 0.338, 14, true, 0, 0, true);
  vcyl(mb, Bk, 0, vT(0.74, 0.005, -0.38), 0.12, 0.12, 0.01, 14); vtor(mb, Lg, 0, vT(0.74, 0.34, -0.38, 0, 0, 0), 0.15, 0.006, Math.PI, 4, 12);
  var body = new THREE.Mesh(mb.build(), carM().body); body.castShadow = !!QL.Q.p.detailShadows; body.receiveShadow = true;
  var tex = canvasTex(512, 224, function (c, W, H) {
    c.fillStyle = '#a8814f'; c.fillRect(0, 0, W, H); c.fillStyle = 'rgba(70,45,20,0.18)'; for (var q = 0; q < W; q += 14) c.fillRect(q, 0, 5, H); // картон
    c.strokeStyle = 'rgba(230,225,200,0.55)'; c.lineWidth = 16; c.beginPath(); c.moveTo(-10, 30); c.lineTo(80, -10); c.moveTo(W - 80, -10); c.lineTo(W + 10, 30); c.stroke(); // скотч по углам
    c.fillStyle = '#1d140b'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.save(); c.translate(W / 2, 94); c.rotate(-0.035); c.font = '700 104px Caveat, cursive'; c.fillText('КОРЮШКА', 0, 0); c.restore();
    c.font = '700 44px Caveat, cursive'; c.fillText('свежая! пахнет огурцом', W / 2, 182);
  });
  var sg = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.37), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }));
  sg.position.set(0, 0.515, -1.025); sg.rotation.set(0, Math.PI, 0); // чуть ниже края столешницы - видна щель, тень от угла не съедает надпись
  var g = new THREE.Group(); g.add(body); g.add(sg); g.visible = false; g.name = 'babushka'; [g, body, sg].forEach(function (o) { o.userData.dyn = true; });
  R.scene.add(g); return (R.bqStall = g);
}
function bqStallAt(R, G) { var M = bqStallMesh(R); M.position.set(G.x, G.y, G.z); M.rotation.set(0, G.a, 0); M.visible = true; }
function bqBeamAt(R, p) { if (!R.bqBeam) R.bqBeam = questBeam(R, '#3aa8ff'); R.bqBeam.position.set(p.x, p.y + 17, p.z); R.bqBeam.visible = true; }
function bqHide(R) { if (R.bqStall) R.bqStall.visible = false; if (R.bqBeam) R.bqBeam.visible = false; }
function bqInView(R, p) { // видно ли место (чтобы бабушка не пропадала на глазах)
  if (!p || hyp(p.x - R.cam.position.x, p.z - R.cam.position.z) > 90) return false;
  BQV.set(p.x, p.y + 1, p.z).project(R.cam); return BQV.z < 1 && Math.abs(BQV.x) < 1.15 && Math.abs(BQV.y) < 1.15;
}
export function bqStart(R) { R.bq = { ph: 'idle', next: BQ.first, n: 0, got: 0, fresh: 0, money: 0, t: 0, g: null, s: null }; R.bqRes = null; }
export function bqStop(R) { bqHide(R); R.bq = null; }
function bqGone(R, S, txt, clip) { R.toast(txt, '#aab0bc'); if (S.g) pplNpcClip(S.g, clip || 'no'); S.ph = 'gone'; S.t = 0; if (R.bqBeam) R.bqBeam.visible = false; }
function bqIdle(R, S) { S.g = S.s = null; bqHide(R); S.ph = 'idle'; S.t = 0; S.next = bqNextIn(Math.random); }
export function bqTick(R, dt) {
  var S = R.bq, me = R.me; if (!S || R.ended || !R.city) return;
  var rdt = R.rdt || dt, calm = R.city.W.state === 'calm';
  if (S.g) pplNpcAnim(S.g, rdt, 0); if (S.s) pplNpcAnim(S.s, rdt, 0);
  if (S.ph === 'idle') {
    if (R.frozen || me.foot || !calm || (R.sr && R.sr.ph !== 'idle') || R.onb || R.mode !== 'city') return;
    if ((S.next -= dt) > 0 && !R.bqForce) return;
    var C = bqCands(), hx = me.vx || -Math.sin(me.a), hz = me.vz || -Math.cos(me.a), i = pickGranny(C, me.x, me.z, hx, hz, Math.random);
    if (i < 0) { S.next = 10; return; }
    var c = C[i]; R.bqForce = false;
    S.g = { x: c.x, z: c.z, y: rwBaseY(c.x, c.z), a: Math.atan2(c.dx, c.dz), dx: c.dx, dz: c.dz, v: c.v }; pplNpcClip(S.g, 'talk');
    S.s = null; S.ph = 'offer'; S.t = 0; S.gst = raceStreetAt(c.x, c.z);
    bqStallAt(R, S.g); bqBeamAt(R, S.g);
    R.toast('БАБУШКА С КОРЮШКОЙ', '#4fd2ff', 'b'); R.toast(GRANNY.n + ': «' + bqLine('call') + '»', '#bfefff');
    R.toast('подъедь к ней и притормози' + (S.gst ? ' · ' + shortStreet(S.gst) : ''), '#bfefff'); RA.ping && RA.ping();
    return;
  }
  S.t += rdt;
  if (S.ph === 'offer') {
    var G = S.g, d = hyp(me.x - G.x, me.z - G.z), sp = hyp(me.vx || 0, me.vz || 0);
    pplNpcClip(G, d < 45 ? 'talk' : 'idle'); if (R.bqBeam) R.bqBeam.visible = d > 25; // вблизи столб не нужен (и красит бабушку)
    if (!calm) { bqGone(R, S, GRANNY.n + ': «' + bqLine('cops') + '»', 'scared'); return; }
    if (S.t > BQ.offerT) { bqGone(R, S, bqLine('gone'), 'no'); return; }
    if (d < BQ.rudeR && sp > BQ.rudeV && !me.foot) { bqGone(R, S, GRANNY.n + ': «' + bqLine('rude') + '»', 'scared'); cityOffense(R, 'ped'); hap('heavy'); R.fx.emit('spark', G.x - G.dx * 0.7, G.y + 0.9, G.z - G.dz * 0.7, '#c3ccd0', 18, 4, 0.7, 2); return; } // корюшка - по всей набережной
    if (d < BQ.acceptR && sp < BQ.acceptV && !me.air && Math.abs(me.y - G.y) < 2.5) bqAccept(R, S);
    return;
  }
  if (S.ph === 'gone') { if (S.t > 2.5 && (!bqInView(R, S.g) || S.t > 14)) bqIdle(R, S); return; }
  if (S.ph === 'carry') {
    var Sv = S.s, left = S.T - (R.t - S.t0), N = cityNet();
    if (S.g && S.t > 3 && hyp(me.x - S.g.x, me.z - S.g.z) > BQ.hideD && !bqInView(R, S.g)) { S.g = null; if (R.bqStall) R.bqStall.visible = false; }
    if (left < BQ.warn && left > 0 && !S.warned) { S.warned = 1; R.toast(bqLine('warn'), '#ffd27a'); }
    if (left < 0 && !S.stale) { S.stale = 1; R.toast(bqLine('stale'), '#ff8a6a'); }
    if (S.smellT > 0 && (S.smellT -= rdt) <= 0 && left > 10) R.toast(bqLine('smell'), '#c77dff');
    if ((S.fieldT -= rdt) <= 0) { S.fieldT = 4; N.field(Sv.v, S.Ff, 4000); } // мосты разводят - путь на миникарте пересчитать
    if ((S.pathT -= rdt) <= 0) { S.pathT = 0.5; S.path = srPath(N, S.Ff, me.x, me.z, S.path); }
    var dS = hyp(me.x - Sv.x, me.z - Sv.z); if (R.bqBeam) R.bqBeam.visible = dS > 25;
    if (dS < BQ.finR && Math.abs(me.y - Sv.y) < 2.5 && !me.air) bqDeliver(R, S, left);
    return;
  }
  if (S.ph === 'done') { if (S.t > BQ.doneT && (!bqInView(R, S.s) || S.t > 12)) bqIdle(R, S); }
}
function bqAccept(R, S) {
  var N = cityNet(), G = S.g, cur = R.pkSpot(), vg = N.nearest(G.x, G.z, N.okMain, 120);
  var F = S.Ff || (S.Ff = new Float32Array(N.N)), L = vg < 0 ? [] : sisterOrder(RW.spots, G.x, G.z, Math.random, rwInWater, function (i) { var q = RW.spots[i]; return hyp(q[0] - cur[0], q[1] - cur[1]) < 80; });
  for (var k = 0; k < L.length && k < 8; k++) {
    var q = RW.spots[L[k]], v = N.nearest(q[0], q[1], N.okMain, 60); if (v < 0) continue;
    N.field(v, F, 4000); if (!isFinite(F[vg])) continue;
    var P = bqSidewalk(q[0], q[1]), st = raceStreetAt(P[0], P[1]);
    S.s = { x: P[0], z: P[1], y: rwBaseY(P[0], P[1]), a: P[2], v: v }; pplNpcClip(S.s, 'look');
    S.road = F[vg] + hyp(G.x - N.x[vg], G.z - N.z[vg]) + hyp(q[0] - N.x[v], q[1] - N.z[v]);
    S.T = bqTime(S.road); S.t0 = R.t; S.dents = 0; S.dentT = -9; S.warned = S.stale = 0; S.smellT = 14 + Math.random() * 18;
    S.ph = 'carry'; S.t = 0; S.n++; S.fieldT = 4; S.pathT = 0; S.addr = st ? shortStreet(st) : 'к Вале';
    pplNpcClip(G, 'cheer'); bqBeamAt(R, S.s);
    R.toast('КОРЮШКА В БАГАЖНИКЕ', '#4fd2ff', 'b'); R.toast(GRANNY.n + ': «' + bqLine('ask') + '»', '#bfefff');
    R.toast('сестра ' + GRANNY.s + (st ? ', ' + S.addr : '') + ' · срок ' + (S.T / 60 | 0) + ':' + ('0' + S.T % 60).slice(-2), '#bfefff'); Snd.whoosh(); hap('light');
    return;
  }
  bqGone(R, S, GRANNY.n + ': «Ой, Валька на даче... в другой раз»', 'no');
}
function bqDeliver(R, S, left) {
  var me = R.me, pay = bqPay(S.road, left, S.dents), fresh = left >= 0;
  R.earn = (R.earn || 0) + pay; S.got++; S.money += pay; if (fresh) S.fresh++; coopEv(R, 'bq', pay);
  R.bqRes = { n: S.got, fresh: S.fresh, money: S.money };
  if (fresh) { me.hp = Math.min(100, me.hp + BQ.pies); if (!me.foot && me.hp > 70) carRepair(me); playEvent(R, 'koryushka'); }
  R.toast((fresh ? 'ВАЛЯ ДОВОЛЬНА' : 'КОРЮШКА ПОДВЯЛА') + ' · +' + PROFILE.rub(pay), fresh ? '#12A150' : '#ffd27a', 'b');
  R.toast(GRANNY.s + ': «' + bqLine(fresh ? 'fresh' : 'late') + '»', '#bfefff');
  if (fresh) R.toast('пирожки с капустой · ремонт +' + BQ.pies, '#bfefff');
  Snd.coin(); hap('medium'); R.fx.emit('spark', S.s.x, S.s.y + 1.2, S.s.z, '#4fd2ff', 30, 5, 0.9, 4);
  pplNpcClip(S.s, 'cheer'); S.ph = 'done'; S.t = 0; if (R.bqBeam) R.bqBeam.visible = false;
}
export function bqPeople(R, C) { // бабушка и Валя - в общей толпе (первыми, чтобы им хватило места)
  var S = R.bq; if (!S) return;
  if (S.g) C.add({ x: S.g.x, y: S.g.y, z: S.g.z, yaw: S.g.a, look: BQ_ZINA, clip: S.g.clip, t: S.g.at, clip2: S.g.clip2, t2: S.g.t2, w2: S.g.w2 });
  if (S.s) C.add({ x: S.s.x, y: S.s.y, z: S.s.z, yaw: S.s.a, look: BQ_VALYA, clip: S.s.clip, t: S.s.at, clip2: S.s.clip2, t2: S.s.t2, w2: S.s.w2 });
}

/* исполняемый код (по порядку исходного game.js; зовёт точка сборки) */
export function init() {
/* ---------- этап 7.5: бабушка с корюшкой (src/play/babushka.js) - побочный квест «Свободного города» ----------
   R.bq: ph idle -> offer (бабушка Зина зовёт у столика) -> carry (корюшка в багажнике, сестра Валя ждёт) -> done (Валя радуется) -> idle;
   gone - бабушка ушла (погоня, не дождалась, обидели): пропадает, только когда её не видно. Люди - в толпе (racePeopleDraw),
   столик - свой меш (материал кузова машин и вывески мойки - шейдеры уже собраны), столб света - как у уличного гонщика. */
BQ_ZINA = { sx: 'f', top: 0x5d4a6e, bot: 0x2b3448, shoe: 0x2a2420, hair: 0x9a9a9a, skin: 0.05, style: 3, flags: PFLAG.hat };
BQV = new THREE.Vector3();
}
