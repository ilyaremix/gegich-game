// сеть в смене: состояние 'rs', досчёт, боты, приём сообщений (методы RACE)
// Этап 13: перенесено из game.js без изменений логики (tools/modules/split.mjs). Описание системы - docs/modules/.
import { playEvent } from '../../play/race.js';
import { NetTrack, netTs } from '../../net/interp.js';
import { drDue, drRates } from '../../net/room.js';
import { Snd } from '../audio/snd.js';
import { clamp, rnd } from '../state.js';
import { NET, netSendState } from './transport.js';
import { ketchupScreen } from './lobby.js';
import { rwGroundH } from '../world/rwgraph.js';
import { CAR_R, RACE_PK, carKg } from '../vehicles/vcmodel.js';
import { RACE } from '../core/race.js';
import { RA } from '../core/racectl.js';
import { raceExtrasNet } from '../oldmodes/extras.js';
import { race3Net, race3RemoteModel, raceBotHit } from '../play/race3.js';
import { coopCp, coopCpIn, coopLook, coopNet } from './coop.js';
import { raceRemoteLook } from '../garage/glue.js';
import { sbxNet, sbxNetFields, sbxNetIn, sbxNetKey } from '../sbx/net.js';
import { shareNet } from './share.js';
import { hyp } from '../../core/fmath.js'; // 14: быстрый корень вместо Math.hypot



/* методы RACE, вынесенные сюда (в RACE - ссылки на них; this - RACE) */
export var RNET = {
  /* этап 6.2: признаки состояния одной строкой - поменялся хоть один, шлём сразу */
  netKey: function () {
    var m = this.me;
    return (m.nOn ? 'n' : '') + (m.brake ? 'b' : '') + (m.spin > 0 ? 's' : '') + (m.flat > 0 ? 'f' : '') + (m.sunk ? 'k' : '') + (m.wreck > 0 ? 'w' : '') + (m.fly > 0 ? 'y' : '') + (m.ghost > 0 ? 'g' : '') + (m.boost > 0 ? 'o' : '') + (m.armor > 0 ? 'a' : '') + (m.foot ? 'F' : '') + (this.firing ? 'S' : '') +
      '|' + Math.round(m.hp) + '|' + (this.tasksDone || 0) + '|' + (m.vm || 'own') + '|' + this.pk + '|' + this.pkPtr + '|' + (m.pv ? m.pv.join(',') : '') + (this.sbx ? '|' + sbxNetKey(this) : '') + (m.pass ? '|P' + m.pass : '');
  },
  /* этап 6.2: слать ли состояние сейчас. Друг досчитывает машину от последнего снимка по дуге (NetTrack); пока досчёт
     сходится с настоящей машиной (пороги DR в net/room.js: место 0,2 м, скорость 1,5 м/с, курс 3°, высота, руль) и
     признаки те же - не шлём, но не реже 4 раз в секунду. На путях из игры: 6-8 снимков в секунду вместо 12-13, ошибка та же
     (её почти целиком даёт задержка сети, а не частота снимков). */
  sendDue: function () {
    var m = this.me, L = this.ls; if (!L) return true;
    if (this.netKey() !== L.k) return true;
    if (this.role === 'gegich' ? Math.abs(this.ar - L.ar) > 0.04 : Math.abs(this.netGd() - L.gd) > 0.4) return true;
    return drDue(L, m, this.t - L.t); // досчёт - net/room.js
  },
  netGd: function () { var g = this.geg, m = this.me; if (!g || g.local) return 99; var d = hyp(g.x - m.x, g.z - m.z); return d < 30 ? Math.round(d * 10) / 10 : 99; },
  send: function () {
    var m = this.me, r2 = function (v) { return Math.round(v * 100) / 100; }, r1 = function (v) { return Math.round(v * 10) / 10; };
    var p = { t: 'rs', x: r2(m.x), z: r2(m.z), y: r2(m.y), a: r2(m.a), vx: r1(m.vx), vz: r1(m.vz), st: Math.round(m.st * 100), tm: r2(this.t), ts: Math.round(performance.now()), hp: Math.round(m.hp) };
    /* этап 6.2: признаки шлём, только когда они есть (старые версии отсутствующее читают как «нет») */
    if (m.nOn) p.n = 1; if (m.brake) p.b = 1; if (m.spin > 0) p.sp = 1; if (m.flat > 0) p.fl = 1; if (m.sunk) p.sk = 1; if (m.wreck > 0) p.wr = 1; if (m.fly > 0) p.fy = 1;
    if (m.ghost > 0) p.gh = 1; if (m.boost > 0) p.bo = 1; if (m.armor > 0) p.ar2 = 1; if (this.tasksDone) p.tk = this.tasksDone; if (m.foot) p.ft = 1; if (m.vm && m.vm !== 'own') p.vm = m.vm; if (this.firing) p.sht = 1;
    if (m.foot && m.pv) p.pv = m.pv;
    if (m.pass) p.ps = m.pass; // 9.9: сидит пассажиром у друга
    if (m.lkS && this.t - (this.lkT == null ? -9 : this.lkT) > 2) { p.lk = m.lkS; this.lkT = this.t; if (this.coop) p.ci = m.carId || 'zhiga'; } // этап 5.3 (7.20: и какая машина)
    if (this.sbx) sbxNetFields(this, p); // этап 8: оружие, прицел, броня
    if (this.coop) coopCp(this, p); // этап 7.20: звёзды, погоня, выручка, заказы: внешний вид раз в 2 с (старые версии поле не читают)
    if (this.role === 'gegich') { p.ar = r2(this.ar); p.pk = this.pk; p.pp = this.pkPtr; }
    var gd = this.role === 'gegich' ? 99 : this.netGd(); if (gd < 30) p.gd = gd; /* этап 6.2: как полиция видит расстояние до Жиги - задержание по двум взглядам */
    var L = this.ls, Rt = drRates(L, p, L ? this.t - L.t : 0);
    this.ls = { t: this.t, x: p.x, z: p.z, y: m.y, a: p.a, vx: p.vx, vz: p.vz, st: m.st, q: Rt.q, w: Rt.w, k: this.netKey(), ar: this.ar, gd: gd }; /* досчёт друга - от того, что ушло в сеть (округлено) */
    this.sends = (this.sends || 0) + 1;
    netSendState(p);
  },
  /* этап 6.5: состояние бота-полицейского хоста - так же, по досчёту (от его имени, в его подтему) */
  sendBots: function (dt) {
    var self = this;
    this.list.forEach(function (c) {
      if (!(c.bot && c.nbot)) return;
      c.lastSend = (c.lastSend || 0) + dt; if (c.lastSend <= 1 / 15) return;
      var L = c.nls, gd = self.netGdOf(c), key = (c.nOn ? 'n' : '') + (c.brake ? 'b' : '') + (c.spin > 0 ? 's' : '') + (c.flat > 0 ? 'f' : '') + (c.sunk ? 'k' : '') + (c.wreck > 0 ? 'w' : '') + (c.fly > 0 ? 'y' : '') + '|' + Math.round(c.hp);
      if (L && L.k === key && Math.abs(gd - L.gd) <= 0.4 && !drDue(L, c, self.t - L.t)) return;
      c.lastSend = 0;
      var r2 = function (v) { return Math.round(v * 100) / 100; }, r1 = function (v) { return Math.round(v * 10) / 10; };
      var p = { t: 'rs', x: r2(c.x), z: r2(c.z), y: r2(c.y), a: r2(c.a), vx: r1(c.vx), vz: r1(c.vz), st: Math.round(c.st * 100), tm: r2(self.t), ts: Math.round(performance.now()), hp: Math.round(c.hp) };
      if (c.nOn) p.n = 1; if (c.brake) p.b = 1; if (c.spin > 0) p.sp = 1; if (c.flat > 0) p.fl = 1; if (c.sunk) p.sk = 1; if (c.wreck > 0) p.wr = 1; if (c.fly > 0) p.fy = 1;
      if (gd < 30) p.gd = gd;
      var Rt = drRates(L, p, L ? self.t - L.t : 0);
      c.nls = { t: self.t, x: p.x, z: p.z, y: c.y, a: p.a, vx: p.vx, vz: p.vz, st: c.st, q: Rt.q, w: Rt.w, k: key, gd: gd };
      self.botSends = (self.botSends || 0) + 1;
      netSendState(p, c.id);
    });
  },
  netGdOf: function (c) { var g = this.geg; if (!g || g === c) return 99; var d = hyp(g.x - c.x, g.z - c.z); return d < 30 ? Math.round(d * 10) / 10 : 99; },
  /* этап 6.5: боты хоста толкаются с машинами друзей (свою машину друг толкает сам, как от любого игрока) и между собой */
  botContact: function () {
    var self = this, L = this.list;
    L.forEach(function (a, ia) {
      if (!(a.bot && a.nbot) || a.wreck > 0) return;
      L.forEach(function (b, ib) {
        if (b === a || b.local || b.foot || b.wreck > 0 || (b.bot && ib < ia)) return;
        var dx = a.x - b.x, dz = a.z - b.z, d = hyp(dx, dz), rr = CAR_R * 2;
        if (d >= rr || d < 1e-4 || Math.abs(a.y - b.y) > 1.4) return;
        var nx = dx / d, nz = dz / d, pen = rr - d, rv = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz, both = !!b.bot;
        var ma = Math.sqrt(carKg(a)), mb = Math.sqrt(carKg(b)), qa = 2 * mb / (ma + mb), qb = 2 * ma / (ma + mb);
        if (both) { a.x += nx * pen / 2 * qa; a.z += nz * pen / 2 * qa; b.x -= nx * pen / 2 * qb; b.z -= nz * pen / 2 * qb; } else { a.x += nx * pen; a.z += nz * pen; }
        if (rv < 0) {
          var j = -rv * 0.65; a.vx += nx * j * qa; a.vz += nz * j * qa; if (both) { b.vx -= nx * j * qb; b.vz -= nz * j * qb; }
          if (-rv > 6) { self.damage(a, (-rv - 6) * 1.1, 'ram'); if (both) self.damage(b, (-rv - 6) * 1.1, 'ram'); }
        }
      });
    });
  },
  onNet: function (m) {
    if (!this.active) return;
    if (this.coop) { // этап 7.20: в «Городе вместе» у каждого свой город - из погони принимаем только машины, гудок, трассеры, нитро
      if (m.t === 'rcg' || m.t === 'rcev') { coopNet(this, m, this.byId[m._f]); return; }
      if (this.sbx && sbxNet(this, m)) return; // этап 8: действия, враги друзей, попадания
      if (this.sbx && shareNet(this, m)) return; // 9.9: общий поток машин и прохожих
      if (m.t !== 'rs' && m.t !== 'rhorn' && m.t !== 'rtr' && m.t !== 'rnit' && !(this.sbx && (m.t === 'rshot' || m.t === 'rsteal'))) return;
    }
    if (m.to && m.to !== NET.id) { var tb = this.byId[m.to]; if (tb && tb.bot && tb.nbot) raceBotHit(this, tb, m); return; } // этап 6.5: друг попал в моего бота
    if (m.t === 'rdec') this.list.forEach(function (c) { if (c.bot && c.nbot && RACE.geg) c.ai.last = [RACE.geg.x + rnd(-120, 120), RACE.geg.z + rnd(-120, 120)]; }); // двойник Жиги сбивает и ботов
    var o = this.byId[m._f];
    if (m.t === 'rs') {
      if (!o || o.local) return;
      var nowR = performance.now(); o.heard = nowR; o.net = m; o.netAt = nowR; if (this.sbx) sbxNetIn(this, o, m);
      (o.trk || (o.trk = new NetTrack())).push(netTs(m), nowR, m); /* этап 6.1: буфер состояний по часам отправителя */
      if (o.role === 'guard' && this.role === 'gegich') { o.gd = typeof m.gd === 'number' ? Math.max(0, m.gd) : undefined; o.gdAt = nowR; }
      if (o.role === 'gegich' && this.role === 'guard' && m.ar !== undefined) { this.ar = m.ar; this.pk = m.pk; this.pkPtr = m.pp; if (Math.abs(m.tm - this.t) > 1.5) this.t += (m.tm - this.t) * 0.2; }
      if (m.wr && !(o.wreck > 0)) { this.boom(o.x, o.y + 0.8, o.z, 1); o.wreck = 1; if (o.role === 'guard' && this.me.role === 'gegich' && o.lastRamBy === this.me.id && this.t - (o.lastRamT || -9) < 2.5) playEvent(this, 'takedown'); } else if (!m.wr) o.wreck = 0;
      if (this.coop) { var lk1 = typeof m.lk === 'string' && m.lk.length < 64 ? m.lk : null; if (lk1 !== null || typeof m.ci === 'string') coopLook(this, o, lk1 !== null ? lk1 : (o.lkS || ''), typeof m.ci === 'string' ? m.ci : (o.carId || 'zhiga')); if (m.cp) coopCpIn(this, o, m.cp); } // этап 7.20: машина друга из его гаража
      else if (m.lk && o.role === 'gegich' && typeof m.lk === 'string' && m.lk.length < 64 && m.lk !== o.lkS) raceRemoteLook(this, o, m.lk);
      o.foot = !!m.ft; o.shooting = !!m.sht; o.pv = m.pv || null; o.pass = typeof m.ps === 'string' ? m.ps : null; if ((m.vm || 'own') !== o.vm) race3RemoteModel(this, o, m.vm || 'own');
      o.hp = m.hp; o.fly = m.fy ? 1 : 0; o.ghost = m.gh ? 1 : 0; o.boost = m.bo ? 1 : 0; o.armor = m.ar2 ? 1 : 0; o.tk = m.tk || 0;
      return;
    }
    if (m.t === 'rpk') { if (!o || o.role !== 'gegich') return; this.pk = m.n; this.pkPtr = m.p; /* этап 6.3: заказы засчитывает только Жига */ Snd.steal(); this.toast('ЖИГА ДОСТАВИЛА ЗАКАЗ ' + m.n + '/' + RACE_PK, '#FF8A1F', 'b'); return; }
    if (m.t === 'rnit') { this.nitro[m.i] = 12; return; }
    if (m.t === 'rhz') { this.addHaz(m.h, false); var msg = { block: 'ВПЕРЕДИ БЛОКПОСТ ДПС!', spikes: 'ПОЛИЦИЯ КИНУЛА ШИПЫ!', oil: 'ЖИГА РАЗЛИЛА МАСЛО!', nails: 'ЖИГА РАСКИДАЛА ГВОЗДИ!', smoke: 'ДЫМОВУХА!' }[m.h.k]; if (msg) this.toast(msg, '#7bdff2'); if (m.h.k === 'block') RA.radio(1); return; }
    if (m.t === 'rket') { ketchupScreen(); Snd.hit(); this.toast('КЕТЧУП НА ЛОБОВОМ!', '#ff5a5f'); return; }
    if (m.t === 'rhit') {
      if (m.o === this.me.id) { this.toast({ oil: 'ПОЛИЦИЮ ЗАНЕСЛО НА ТВОЁМ МАСЛЕ!', spikes: 'ЖИГА НАЕХАЛА НА ТВОИ ШИПЫ!', nails: 'ПОЛИЦИЯ СЛОВИЛА ТВОИ ГВОЗДИ!' }[m.w] || 'ПОПАЛ!', '#9be564'); if (m.w === 'spikes') this.stat('spike', 1); Snd.power(); }
      else if (m.w === 'spikes' && this.role === 'guard') this.toast('ЖИГА ПРОБИЛА КОЛЁСА!', '#9be564');
      return;
    }
    if (m.t === 'rhorn') { if (o) this.horn(o); return; }
    if (m.t === 'rend') { if (!o || (typeof m.sd === 'number' && m.sd !== this.seed)) return; this.end(m.w, m.r, false); return; } // этап 6.3: конец гонки - только от её участника и этой гонки
    if (race3Net(this, m)) return;
    raceExtrasNet(this, m);
  },
  netFollow: function (o, dt) { // этап 6.1: по часам друга с досчётом по дуге и пружиной (net/interp.js)
    var m = o.net; if (!m) return;
    var S = o.trk ? o.trk.sample(performance.now(), dt) : null; if (!S) return;
    var dts = Math.max(dt, 1e-3), vF0 = o.vF || 0, q = S.m || m;
    o.x = S.x; o.z = S.z; o.y = S.y; o.a = S.a;
    o.w = (o.w || 0) + (S.w - (o.w || 0)) * Math.min(1, dt * 6);
    o.vx = S.vx; o.vz = S.vz; var st1 = (q.st || 0) / 100; o.st = isFinite(o.st) ? o.st + (st1 - o.st) * Math.min(1, dt * 14) : st1; /* этап 6.2: снимки реже - руль плавно */ o.nOn = !!q.n; o.brake = q.b; o.flat = q.fl ? 1 : 0; o.spin = q.sp ? 1 : 0; o.sunk = q.sk ? 1 : 0;
    if (o.foot && S.pv) o.pv = S.pv;
    var fx = -Math.sin(o.a), fz = -Math.cos(o.a); o.vF = o.vx * fx + o.vz * fz; o.vR = o.vx * Math.cos(o.a) - o.vz * Math.sin(o.a); o.slip = Math.abs(o.vR);
    o.axS = (o.axS || 0) + (clamp((o.vF - vF0) / dts, -40, 40) - (o.axS || 0)) * Math.min(1, dt * 4); o.thr = q.n ? 1 : 0.6; o.air = o.y > 0.3 && !o.fly && rwGroundH(o.x, o.z, o.y) < o.y - 0.3;
  }
};
