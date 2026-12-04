// старая погоня: бот-водитель и способности (методы RACE)
// Этап 13: перенесено из game.js без изменений логики (tools/modules/split.mjs). Описание системы - docs/modules/.
import { cityAI } from '../../play/city.js';
import { Snd } from '../audio/snd.js';
import { clamp } from '../state.js';
import { netSend } from '../net/transport.js';
import { ketchupScreen } from '../net/lobby.js';
import { RW } from '../world/rw.js';
import { rwClear, rwInWater, rwNearV } from '../world/rwgraph.js';
import { RABIL } from '../vehicles/vcmodel.js';
import { race3Ability } from './ults.js';
import { streetAI } from './street.js';
import { hyp } from '../../core/fmath.js'; // 14: быстрый корень вместо Math.hypot



/* методы RACE, вынесенные сюда (в RACE - ссылки на них; this - RACE) */
export var RCHASE = {
  nearNode: function (x, z) { return rwNearV(x, z, function (v) { return !rwInWater(v.x, v.z); }); },
  nodePos: function (n) { var v = RW.gv[n]; return [v.x, v.z]; },
  bfs: function (a, b) {
    var V = RW.gv, prev = {}, q = [a], seen = {}, qi = 0; seen[a] = 1;
    while (qi < q.length) { var c = q[qi++]; if (c === b) break; V[c].n.forEach(function (n) { if (seen[n]) return; seen[n] = 1; prev[n] = c; q.push(n); }); }
    var path = [], cur = b; while (cur !== undefined && cur !== a) { path.unshift(cur); cur = prev[cur]; }
    return path;
  },
  aiInput: function (car, dt) {
    if (car.racer) return streetAI(this, car, dt); // этап 7.2: уличный гонщик
    if (car.unit && this.city) return cityAI(this, car, dt); // этап 5.2: полиция «Свободного города»
    var tgt, ai = car.ai, other = car.role === 'guard' ? this.geg : (this.copNear(car.x, car.z) || car);
    if (car.role === 'guard') {
      var vis = (hyp(other.x - car.x, other.z - car.z) < 75 && other.ghost <= 0) || this.botReveal > 0;
      if (vis) { ai.last = [other.x, other.z]; tgt = [other.x + other.vx * 0.5, other.z + other.vz * 0.5]; }
      else if (ai.last && hyp(ai.last[0] - car.x, ai.last[1] - car.z) > 12) tgt = ai.last;
      else { ai.last = null; var ps = this.pkSpot(); tgt = [ps[0], ps[1]]; }
    } else { var s = this.pkSpot(); tgt = [s[0], s[1]]; }
    var dT = hyp(tgt[0] - car.x, tgt[1] - car.z);
    ai.tPlan -= dt;
    if (ai.tPlan <= 0) { ai.tPlan = 0.8; ai.direct = dT < 150 && rwClear(car.x, car.z, tgt[0], tgt[1]); if (!ai.direct) ai.path = this.bfs(this.nearNode(car.x, car.z), this.nearNode(tgt[0], tgt[1])); }
    var wp = tgt;
    if (dT > 30 && !ai.direct && ai.path.length) {
      var n0 = ai.path[0], p0 = this.nodePos(n0);
      if (hyp(p0[0] - car.x, p0[1] - car.z) < 10 && ai.path.length > 1) { ai.path.shift(); n0 = ai.path[0]; p0 = this.nodePos(n0); }
      if (RW.gv[n0].round) { var vx0 = p0[0] - car.x, vz0 = p0[1] - car.z, l0 = hyp(vx0, vz0) || 1; p0 = [p0[0] - vz0 / l0 * 8, p0[1] + vx0 / l0 * 8]; }
      wp = p0;
    }
    var want = Math.atan2(-(wp[0] - car.x), -(wp[1] - car.z)), diff = want - car.a;
    while (diff > Math.PI) diff -= Math.PI * 2; while (diff < -Math.PI) diff += Math.PI * 2;
    var spd = hyp(car.vx, car.vz), inp = { gas: 1, brake: 0, steer: clamp(-diff * 2.4, -1, 1), hb: false, nitro: false };
    if (Math.abs(diff) > 0.9 && spd > 15) { inp.gas = 0; inp.brake = 1; }
    if (Math.abs(diff) > 1.2 && spd > 9) inp.hb = true;
    if (car.blind > 0) inp.steer = clamp(inp.steer + Math.sin(this.t * 7) * 0.9, -1, 1);
    if (spd < 2.2 && !this.frozen && car.wreck <= 0) ai.stuck += dt; else ai.stuck = Math.max(0, ai.stuck - dt * 2);
    if (ai.stuck > 1.1) { ai.rev = 1.2; ai.stuck = 0; ai.stuckN = (this.t - (ai.stuckT || -99) < 14 ? ai.stuckN || 0 : 0) + 1; ai.stuckT = this.t; if (ai.stuckN >= 4 && RW.spb) { ai.stuckN = 0; this.respawn(car); } } // застрял насмерть - на ближайшую дорогу
    if (ai.rev > 0) { ai.rev -= dt; inp.gas = 0; inp.brake = 1; inp.steer = -inp.steer || 1; }
    var dO = hyp(other.x - car.x, other.z - car.z);
    inp.nitro = Math.abs(diff) < 0.25 && (car.role === 'guard' ? dO > 60 : dO < 35) && spd > 12; // полиция жмёт нитро, только чтобы догнать
    ai.abT -= dt;
    if (ai.abT <= 0 && !this.frozen) {
      ai.abT = 1;
      var toO = Math.atan2(-(other.x - car.x), -(other.z - car.z)) - car.a; while (toO > Math.PI) toO -= Math.PI * 2; while (toO < -Math.PI) toO += Math.PI * 2;
      if (car.role === 'guard') { if (dO < 38 && Math.abs(toO) < 0.3 && Math.random() < 0.5) this.ability(car, 0); else if (dO > 60 && dO < 120 && Math.random() < 0.12) this.ability(car, 1); }
      else { if (dO < 25 && Math.abs(toO) > 2.4 && Math.random() < 0.5) this.ability(car, 0); else if (dO < 35 && Math.random() < 0.08) this.ability(car, 1); }
    }
    return inp;
  },
  ability: function (car, idx) {
    var defs = RABIL[car.role], d = defs[idx]; if (!d || this.frozen || this.ended || car.wreck > 0) return;
    if (car.foot) { if (car.local) this.toast('СПОСОБНОСТИ - ТОЛЬКО ИЗ МАШИНЫ', '#aab0bc'); return; }
    if (d.id === 'smoke' || d.id === 'taser') { race3Ability(this, car, d); return; }
    if (car.emp > 0) { if (car.local) this.toast('ЭМИ! СПОСОБНОСТИ НЕ РАБОТАЮТ', '#aab0bc'); return; }
    var cdk = (car.local ? 'me' : 'bot') + d.id; if ((this.cd[cdk] || 0) > 0) { if (car.local) this.toast(d.name + ': ещё ' + Math.ceil(this.cd[cdk]) + ' с', '#aab0bc'); return; }
    this.cd[cdk] = d.cd;
    var fx = -Math.sin(car.a), fz = -Math.cos(car.a), sp = hyp(car.vx, car.vz), h;
    if (d.id === 'oil') h = { k: 'oil', x: car.x - fx * 3.6, z: car.z - fz * 3.6, a: car.a };
    else if (d.id === 'spikes') { var v = Math.max(sp, 8) + 15; h = { k: 'spikes', x: car.x + fx * 3.4, z: car.z + fz * 3.4, a: car.a, vx: fx * v, vz: fz * v }; }
    else if (d.id === 'block') { h = this.blockSpot(); if (!h) { if (car.local) this.toast('НЕКУДА СТАВИТЬ ПОСТ', '#aab0bc'); this.cd[cdk] = 2; return; } }
    else if (d.id === 'ketchup') {
      var cop = this.copNear(car.x, car.z), dd = cop ? hyp(cop.x - car.x, cop.z - car.z) : 999;
      Snd.whoosh(); this.fx.emit('spark', car.x, car.y + 1.6, car.z, '#d62828', 26, 6, 0.7, 4);
      if (dd > 45) { if (car.local) this.toast('КЕТЧУП МИМО - ПОЛИЦИЯ ДАЛЕКО', '#aab0bc'); return; }
      if (car.local) this.toast('КЕТЧУП НА ЛОБОВОЕ!', '#ff5a5f');
      if (cop.remote) netSend({ t: 'rket', to: cop.id }); else if (cop.bot) cop.blind = 3.4; else { ketchupScreen(); Snd.hit(); this.toast('КЕТЧУП НА ЛОБОВОМ!', '#ff5a5f'); }
      return;
    }
    if (h) { h.o = car.id; this.addHaz(h, car.local); if ((car.local || (car.bot && car.nbot)) && !this.solo) netSend({ t: 'rhz', h: h }); } // этап 6.5: и шипы/блокпост ботов
    if (car.local) this.toast({ oil: 'МАСЛО НА ДОРОГЕ!', spikes: 'ШИПЫ ПОЛЕТЕЛИ!', block: 'БЛОКПОСТ ВПЕРЕДИ ЖИГИ!' }[d.id], '#ffd23f');
    Snd.whoosh();
  }
};
