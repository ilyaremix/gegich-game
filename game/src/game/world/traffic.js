// поток машин: маршруты, возрождение у игрока, скорость (методы RACE)
// Этап 13: перенесено из game.js без изменений логики (tools/modules/split.mjs). Описание системы - docs/modules/.
import { playEvent } from '../../play/race.js';
import { cityOffense } from '../../play/city.js';
import { spanAt } from '../../world/bridges.js';
import { clamp, pick } from '../state.js';
import { netSend, seededRand } from '../net/transport.js';
import { RW, rwGK, xgN } from './rw.js';
import { rwEdgeOk, rwEdgeOw, rwEdgeW, rwVertsNear, tlNow, tlPhase } from './rwgraph.js';
import { setBurnt } from '../vehicles/carmodel.js';
import { TR_OPTS } from './peds.js';
import { shareGuest, shareGuestTraffic, shareHost, shareOn, sharePlayers, trafSeedRoute } from '../net/share.js';
import { MILC } from '../sbx/mil.js';
import { hyp } from '../../core/fmath.js'; // 14: быстрый корень вместо Math.hypot



/* методы RACE, вынесенные сюда (в RACE - ссылки на них; this - RACE) */
export var RTRAF = {
  buildTraffic: function (seed) {
    var rr = seededRand(seed ^ 0x51ED), V = RW.gv, self = this;
    var ok = this.tOk = function (i) { var v = V[i]; return !v.round && v.k !== 'park' && v.k !== 'pier'; };
    var starts = []; V.forEach(function (v, i) { if (ok(i) && v.n.length === 2) starts.push(i); });
    // этап 2.5: на большой карте трафик стартует вокруг места старта, дальше его подтягивает к игроку updTraffic
    if (RW.vgrid && RW.spawnG) { var near = rwVertsNear(RW.spawnG[0], RW.spawnG[1], 420).filter(function (i) { return ok(i) && V[i].n.length === 2; }); if (near.length > 20) starts = near; }
    this.traffic.forEach(function (T) {
      self.trafRoute(T, starts[Math.floor(rr() * starts.length)], rr);
      T.stolen = false; T.m.visible = true; T.sp = T.sp0 && T.sp0.big ? 7 + rr() * 3 : 9 + rr() * 5; T.s0 = rr() * 30; T.v = T.sp; T.hx = undefined; T.ci = 0; T.x = T.pts[0][0]; T.z = T.pts[0][1]; T.vx = 0; T.vz = 0; T.honk = 0; T.hp = 60; T.wreck = 0; T.rc = Math.random() * 1.5;
      setBurnt(T.m, false); T.m.scale.set(1, 1, 1);
    });
  },
  trafRoute: function (T, cur, rr) {
    var V = RW.gv, ok = this.tOk, prev = -1, route = [cur], s;
    if (T.ln === undefined) T.ln = rr() < 0.6 ? 0 : 1; // 9.6: полоса (0 - крайняя правая)
    for (s = 0; s < 160; s++) {
      var opts = TR_OPTS, nb = V[cur].n; opts.length = 0; // 11: без filter и нового массива на каждом из 160 шагов
      for (var oi = 0; oi < nb.length; oi++) { var ob = nb[oi]; if (ok(ob) && ob !== prev && rwEdgeOk(cur, ob)) opts.push(ob); } // 9.6: по односторонним - только по ходу
      if (!opts.length) opts.push(prev >= 0 ? prev : cur);
      var nx = opts[Math.floor(rr() * opts.length)]; prev = cur; cur = nx; route.push(cur);
    }
    var pts = [], L = [0];
    for (s = 0; s < route.length - 1; s++) {
      var A = V[route[s]], B = V[route[s + 1]], len = hyp(B.x - A.x, B.z - A.z) || 1, dx = (B.x - A.x) / len, dz = (B.z - A.z) / len, o;
      /* 9.6: своя полоса по ширине ребра: двусторонняя - справа от оси (полос в сторону - как в разметке), односторонняя - на всю ширину */
      var w = RW.spb ? rwEdgeW(route[s], route[s + 1]) : Math.min(A.w, B.w), k;
      if (!RW.spb) o = Math.min(A.w, B.w) / 4 + 0.6;
      else if (rwEdgeOw(route[s], route[s + 1])) { var nl = Math.max(1, Math.floor((w - 0.6) / 3.4)); k = Math.min(T.ln, nl - 1); o = -w / 2 + (nl - k - 0.5) * w / nl; }
      else { var ns = Math.max(1, Math.floor((w / 2 - 0.3) / 3.4)); k = Math.min(T.ln, ns - 1); o = (ns - k - 0.5) * (w / 2) / ns; }
      var ox = -dz * o, oz = dx * o, e = Math.min(A.j || B.j ? 5 : 3, len / 3);
      pts.push([A.x + ox + dx * e, A.z + oz + dz * e], [B.x + ox - dx * e, B.z + oz - dz * e]);
    }
    for (s = 1; s < pts.length; s++) L.push(L[s - 1] + hyp(pts[s][0] - pts[s - 1][0], pts[s][1] - pts[s - 1][1]));
    T.pts = pts; T.L = L; T.ci = 0;
  },
  /* этап 2.5: машина трафика уехала далеко - появляется заново в 150-300 м от игрока, не перед камерой */
  trafRespawn: function (T, me) {
    var V = RW.gv, ok = this.tOk, fx = -Math.sin(me.a), fz = -Math.cos(me.a);
    var cand = rwVertsNear(me.x, me.z, 300).filter(function (i) { var v = V[i], dx = v.x - me.x, dz = v.z - me.z, d = hyp(dx, dz); return ok(i) && v.n.length === 2 && d > 150 && dx * fx + dz * fz < d * 0.2; });
    if (!cand.length) return;
    var cur0 = cand[Math.floor(Math.random() * cand.length)];
    if (shareHost(this)) trafSeedRoute(this, T, cur0, (Math.random() * 1e9) | 0); else this.trafRoute(T, cur0, Math.random); // 9.9: маршрут по зерну - гостям
    T.s0 = -T.sp * this.t; T.v = T.sp; T.hx = undefined; T.x = T.pts[0][0]; T.z = T.pts[0][1]; T.vx = T.vz = 0;
  },
  tSample: function (T, s, out) {
    var L = T.L, P = T.pts; s = clamp(s, 0, L[L.length - 1] - 0.01);
    while (T.ci > 0 && L[T.ci] > s) T.ci--;
    while (T.ci < L.length - 2 && L[T.ci + 1] < s) T.ci++;
    var i = T.ci, f = (s - L[i]) / Math.max(0.001, L[i + 1] - L[i]);
    out = out || [0, 0]; out[0] = P[i][0] + (P[i + 1][0] - P[i][0]) * f; out[1] = P[i][1] + (P[i + 1][1] - P[i][1]) * f; return out; // 11: можно в готовый массив
  },
  updTraffic: function (dt) {
    for (var n = 0; n < this.traffic.length; n++) {
      var T = this.traffic[n]; if (T.stolen) continue;
      if (T.wreck > 0) {
        T.wreck -= dt; T.vx = T.vz = 0;
        if (T.wreck > 6) { if (Math.random() < 0.7) this.fx.emit('fire', T.x, 1.1, T.z, '#ffffff', 1, 0.8, 0.9, 1.8, 0, 0, { size: 0.85, spread: 2.2 }); if (Math.random() < 0.12) this.fx.emit('ember', T.x, 1.6, T.z, '#ff9a3a', 1, 1, 2, 2.5, 0, 0, { spread: 1.5 }); }
        if (Math.random() < (T.wreck > 6 ? 0.22 : 0.4)) this.fx.emit('dark', T.x, 2.2, T.z, '#3a3431', 1, 0.6, 3, 1.8, 0, 0, { size: 1.6, spread: 1.2 });
        if (T.wreck <= 0) { setBurnt(T.m, false); T.hp = 60; T.m.scale.set(1, 1, 1); } else continue;
      }
      var shG = shareGuest(this), shH = !shG && shareHost(this); // 9.9: онлайн поток ведёт хост около всех игроков, гости его рисуют
      if (!shG && RW.vgrid && this.me && (T.rc -= dt) <= 0) { T.rc = 1.2 + Math.random(); var shP = shH ? sharePlayers(this) : null, own = shP ? shP[n % shP.length] : this.me; if (hyp(T.x - own.x, T.z - own.z) > (shP ? 300 : Math.max(260, Math.min(this.cam.far, 560) - 60))) this.trafRespawn(T, own); } // 9.9: онлайн у каждой машины свой игрок - поток поровну около всех
      var want = T.sp;
      if (shG) want = shareGuestTraffic(this, T, dt);
      else if (RW.spanOn) { var ah = this.tSample(T, T.s0 + T.sp * this.t + 8), spH = spanAt(RW.spans, ah[0], ah[1], 4); if (spH && spH.st !== 'closed' && !spanAt(RW.spans, T.x, T.z, 0)) want = 0; } // этап 5.4: ждёт, пока мост сведут
      if (!shG && RW.spb && dt > 0) { T.milW = 0; want = Math.min(want, this.trafWant(T, n)); if (T.milW && want < 0.5) { T.milT = (T.milT || 0) + dt; if (T.milT > 7 && hyp(T.x - this.me.x, T.z - this.me.z) > 40) { T.milT = 0; this.trafRespawn(T, this.me); } } else T.milT = 0; } // 9.6: держит дистанцию, стоит на красный и перед людьми на «зебре»; 12: долго стоит перед техникой - переезжает
      if (T.v === undefined) T.v = T.sp;
      T.v += clamp(want - T.v, -9 * dt, 3.5 * dt); T.s0 -= (T.sp - T.v) * dt;
      var s = T.s0 + T.sp * this.t, p = this.tSample(T, s, this._tsP), q = this.tSample(T, s + 2.5, this._tsQ), r = this.tSample(T, s - 2.5, this._tsR);
      var x = (p[0] * 2 + q[0] + r[0]) / 4, z = (p[1] * 2 + q[1] + r[1]) / 4;
      T.vx = dt > 0 ? (x - T.x) / dt : 0; T.vz = dt > 0 ? (z - T.z) / dt : 0; T.x = x; T.z = z;
      if (hyp(T.vx, T.vz) > 40) T.vx = T.vz = 0;
      T.m.position.set(x, 0, z); T.m.rotation.y = Math.atan2(-(q[0] - r[0]), -(q[1] - r[1])); var hl = hyp(q[0] - r[0], q[1] - r[1]); if (hl > 0.1) { T.hx = (q[0] - r[0]) / hl; T.hz = (q[1] - r[1]) / hl; }
      if (T.honk > 0) T.honk -= dt;
    }
  },
  /* 9.6: желаемая скорость машины потока: машина впереди в своей полосе (та же сторона), игрок/полиция на пути, красный свет, люди на «зебре» */
  trafWant: function (T, idx) {
    var hx = T.hx, hz = T.hz, want = 99; if (hx === undefined) return want;
    for (var i = 0; i < this.traffic.length; i++) { if (i === idx) continue; var U = this.traffic[i]; if (U.stolen) continue;
      var ox = U.x - T.x, oz = U.z - T.z; if (Math.abs(ox) > 16 || Math.abs(oz) > 16) continue;
      var al = ox * hx + oz * hz, lat = Math.abs(-ox * hz + oz * hx); if (al <= 0.5 || al > 16 || lat > 1.9) continue;
      if (U.wreck <= 0 && U.hx !== undefined && U.hx * hx + U.hz * hz < 0.5) continue; // поперёк - не ждём (иначе встречные на перекрёстке ждут друг друга)
      want = Math.min(want, Math.max(0, (al - 5.2) * 1.1)); }
    for (var j = 0; j < this.list.length; j++) { var c = this.list[j]; if (c.foot || c.wreck > 0) continue;
      var px = c.x - T.x, pz = c.z - T.z, pa = px * hx + pz * hz, pl = Math.abs(-px * hz + pz * hx); if (pa > 0.5 && pa < 14 && pl < 2.2) want = Math.min(want, Math.max(0, (pa - 5.5) * 1.1)); }
    for (var mq = 0; mq < MILC.length; mq++) { var MQ = MILC[mq]; if (MQ.y0 > 1.5 || MQ.h < 0.3) continue; var mqx = MQ.x - T.x, mqz = MQ.z - T.z, mqa = mqx * hx + mqz * hz, mql = Math.abs(-mqx * hz + mqz * hx); if (mqa > 0 && mqa < 18 && mql < MQ.r + 1.3) { want = Math.min(want, Math.max(0, (mqa - MQ.r - 3) * 1.1)); T.milW = 1; } } // 12: танк/вертолёт/самолёт на пути - ждёт
    var G = xgN(); if (!G) return want;
    var ax = T.x + hx * 14, az = T.z + hz * 14, gx = Math.floor(ax / 32), gz = Math.floor(az / 32), ph = tlPhase(), now = tlNow();
    for (var a = gx - 1; a <= gx + 1; a++) for (var b = gz - 1; b <= gz + 1; b++) { var L = G.get(rwGK(a, b)); if (L) for (var q = 0; q < L.length; q++) { var X = L[q];
      if (hx * X.dx + hz * X.dz > -0.7) continue; // едет не к перекрёстку через эту «зебру»
      var dx = T.x - X.x, dz = T.z - X.z, al2 = dx * X.dx + dz * X.dz, lt = Math.abs(-dx * X.dz + dz * X.dx);
      if (al2 < 4.4 || al2 > 34 || lt > X.w / 2 + 0.5) continue;
      if ((X.tl && (ph >= 18 || (ph >= 15 && al2 > 11))) || (X.busy || 0) > now) want = Math.min(want, Math.max(0, (al2 - 5.4) * 1.1));
    } }
    return want;
  },
  trafficHit: function (T, dmg, by) {
    if (T.wreck > 0) return; T.hp -= dmg;
    if (T.hp <= 0) { if (by && by.local) { playEvent(this, 'wreck'); if (this.city) cityOffense(this, 'wreck'); if (shareOn(this)) netSend({ t: 'rtw', i: this.traffic.indexOf(T) }); } T.wreck = 14; setBurnt(T.m, true); T.m.scale.set(1.04, 0.82, 0.96); this.boom(T.x, 1, T.z, 0.6); this.stat('wreckT', 1); this.toast(pick(['ТАЧКА ВСМЯТКУ!', 'МИНУС ЛАДА!', 'СТРАХОВАЯ ПЛАЧЕТ!']), '#ff8c42'); }
  }
};
