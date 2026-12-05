// песочница: сеть
// Этап 13: перенесено из game.js без изменений логики (tools/modules/split.mjs). Описание системы - docs/modules/.
import { danceIdx, DANCES } from '../../play/dances.js';
import { FLAG as PFLAG, banditLook } from '../../chars/people.js';
import { WEAPONS } from '../../play/arsenal.js';
import { foeDamage, foeKnock, FOE_TYPES } from '../../play/foes.js';
import { clamp } from '../state.js';
import { NET, netSend } from '../net/transport.js';
import { pplNpcAnim, pplNpcClip } from '../chars/peopleglue.js';
import { sbxAudio, sbxNorm } from './core.js';
import { sbxExplode, sbxHurt, sbxRocketFire } from './shoot.js';
import { milNet } from './milbots.js';
import { hyp } from '../../core/fmath.js'; // 14: быстрый корень вместо Math.hypot


/* ---------- сеть: оружие и прицел в 'rs', действия 'rsx', враги друзей 'rfo' (4 раза в секунду), попадания 'rfh' ---------- */
export function sbxNetKey(R) { var me = R.me, mvV = me.mv && R.milById ? R.milById[me.mv] : null; if (mvV && me.mseat > 0) { var mt = mvV.mt[me.mseat] || [0, 0]; return 'S' + me.mv + me.mseat + '|' + Math.round(mt[0] * 8) + '|' + Math.round(mt[1] * 8); } if (mvV) return 'M' + me.mv + Math.round(mvV.st.hp / 50) + Math.round(mvV.st.tur * 5) + '|' + Math.round(mvV.st.gun * 10) + '|' + Math.round(mvV.st.roll * 6) + '|' + Math.round(mvV.st.pitch * 6); return me.foot && R.ars ? R.ars.cur + (me.sbAim ? 'A' : '') + Math.round((R.footPitch || 0) * 8) + '|' + Math.round(sbxNorm(R.footYaw - me.a) * 6) + (me.wasted ? 'W' : '') + (me.dance ? 'D' + me.dance : '') : ''; }
export function sbxNetFields(R, p) { var me = R.me; if (me.mv && R.milById && R.milById[me.mv]) { var mV = R.milById[me.mv], ms = mV.st; if (me.mseat > 0) { var mt = mV.mt[me.mseat] || [0, 0]; p.ms = [me.mv, me.mseat, Math.round(mt[0] * 100), Math.round(mt[1] * 100)]; } else p.mv = [me.mv, Math.round(ms.a * 100), Math.round(ms.pitch * 100), Math.round(ms.roll * 100), Math.round(ms.tur * 100), Math.round(ms.gun * 100), Math.round(ms.rpm * 100), Math.round(ms.hp), (mV.shotN || 0) % 1000, Math.round((ms.dP || 0) * 1000), Math.round((ms.dR || 0) * 1000)]; } /* 15: хвост mv - выстрелы пушки (откат у друзей), подвеска */ /* 12: стрелок - ms, у водителя ещё hp техники */ if (!me.foot || !R.ars) return; p.sw = [R.ars.cur, me.sbAim ? 1 : 0, Math.round((R.footPitch || 0) * 100), Math.round((R.footYaw || 0) * 100)]; if (me.wasted) p.dd = 1; if (me.armorF) p.af = Math.round(me.armorF); if (me.dance) p.dn = danceIdx(me.dance) + 1; } // 10.1: dn - танец
export function sbxNetIn(R, o, m) { // из 'rs' друга
  o.mv = Array.isArray(m.mv) && typeof m.mv[0] === 'string' ? m.mv : null; // 10.3: друг в технике
  o.ms = Array.isArray(m.ms) && typeof m.ms[0] === 'string' ? m.ms : null; // 12: друг - стрелок в технике
  if (!m.sw || !Array.isArray(m.sw)) { o.sbW = 'ak'; return; }
  var w = WEAPONS[m.sw[0] | 0]; o.sbW = w ? w.id : 'ak'; o.sbAim = !!m.sw[1]; o.sbPit = (m.sw[2] || 0) / 100; o.sbYaw = (m.sw[3] || 0) / 100; o.wasted = !!m.dd; o.dance = m.dn && DANCES[m.dn - 1] ? DANCES[m.dn - 1].id : null;
}
export function sbxNet(R, m) {
  var o = R.byId[m._f];
  if (m.t === 'rmv' || m.t === 'rmh') { milNet(R, m); return true; } // 10.3: друг вылез из техники / взорвал её; 12: урон технике от стрелка или чужого выстрела
  if (m.t === 'rsx') {
    if (!o) return true; o.sbEv = o.sbEv || [];
    var ga = sbxAudio(), dc = hyp(o.x - R.cam.position.x, o.z - R.cam.position.z), vol = clamp(1 - dc / 140, 0, 1);
    if (m.k === 'w') { var w = WEAPONS[m.w | 0]; if (w) o.sbW = w.id; o.sbEv.push({ k: 'draw' }); }
    else if (m.k === 'm') { o.sbEv.push({ k: 'sw', clip: String(m.c || 'jab'), sp: 1.35, up: !!m.u }); if (ga && dc < 30) ga.swing('punch', false, vol); }
    else if (m.k === 'r') o.sbEv.push({ k: 'rel', t: (m.d || 15) / 10 });
    else if (m.k === 'j') o.sbEv.push({ k: 'jump' });
    else if (m.k === 'l') o.sbEv.push({ k: 'land' });
    else if (m.k === 'k' && Array.isArray(m.p)) sbxRocketFire(R, { dirs: [[0, 0]] }, { x: m.p[0], y: m.p[1], z: m.p[2], dx: m.p[3], dy: m.p[4], dz: m.p[5] });
    else if (m.k === 'x' && Array.isArray(m.p)) sbxExplode(R, m.p[0], m.p[1], m.p[2], false);
    return true;
  }
  if (m.t === 'rfo') { sbxPhantomIn(R, m); return true; }
  if (m.t === 'rfh') { // друг попал в моего врага
    if (m.o !== NET.id) return true;
    var f = (R.foes || []).filter(function (q) { return q.id === m.f; })[0]; if (!f || f.st === 'dead') return true;
    var dmg = clamp(+m.d || 0, 0, 400), r = foeDamage(f, dmg, 0, { id: m._f }); f.vx += (+m.x || 0) * (+m.p || 0) * 0.5; f.vz += (+m.z || 0) * (+m.p || 0) * 0.5;
    if (r.dead) { f.deathClip = 'death2'; if ((+m.p || 0) > 6) foeKnock(f, (+m.x || 0) * 6, 3, (+m.z || 0) * 6); }
    return true;
  }
  return false;
}
/* мои враги - друзьям: [id, x, z, y, yaw, клип, hp, тип, флаги, ник] раз в 0,25 с, ближние к игроку, до 12 */
var SBX_CLIPS = ['look', 'idle', 'walk', 'jog', 'sprint', 'aim', 'shoot', 'crouch', 'jab', 'cross', 'kick', 'knock', 'hithead', 'airfall', 'impact', 'getup', 'death', 'death2'];
var SBX_TYPES = ['thug', 'bandit', 'gunner', 'cop', 'swat'];
export function sbxSendFoes(R, dt) {
  var D = R.sbD; D.sendT -= dt; if (D.sendT > 0) return; D.sendT = 0.25;
  var me = R.me, L = (R.foes || []).filter(function (f) { return hyp(f.x - me.x, f.z - me.z) < 140 && !(f.st === 'dead' && f.deadT > 15); }).slice(0, 12);
  netSend({ t: 'rfo', f: L.map(function (f) { var ci = SBX_CLIPS.indexOf(f.clip); return [f.id, Math.round(f.x * 10) / 10, Math.round(f.z * 10) / 10, Math.round(f.y * 10) / 10, Math.round(f.yaw * 100) / 100, ci < 0 ? 0 : ci, Math.round(f.hp / f.hp0 * 100), SBX_TYPES.indexOf(f.type), (f.hostile ? 1 : 0) | (f.crouch ? 2 : 0) | (f.st === 'dead' ? 4 : 0), f.name]; }) });
}
function sbxPhantomIn(R, m) {
  var own = m._f; if (!own || own === NET.id || !Array.isArray(m.f)) return;
  var seen = {};
  m.f.slice(0, 16).forEach(function (a) {
    if (!Array.isArray(a) || a.length < 9) return; var key = own + ':' + a[0]; seen[key] = 1;
    var q = R.pfoes[key], ty = SBX_TYPES[a[7] | 0] || 'bandit', T = FOE_TYPES[ty];
    if (!q) q = R.pfoes[key] = { own: own, fid: a[0], x: +a[1], z: +a[2], y: +a[3], yaw: +a[4], look: null, clip: 'look', at: 0 };
    q.tx = +a[1]; q.tz = +a[2]; q.ty = +a[3]; q.tyaw = +a[4]; q.hp = clamp((+a[6] || 0) / 100, 0, 1); q.dead = !!((a[8] | 0) & 4); q.cr = !!((a[8] | 0) & 2); q.hb = !!((a[8] | 0) & 1) || q.hp < 1;
    q.nm = String(a[9] || '').slice(0, 24); q.tn = T.name; q.col = T.color; q.at0 = R.t;
    if (!q.look) q.look = sbxLookFor(ty);
    var cl = SBX_CLIPS[a[5] | 0] || 'look'; if (q.clip !== cl) pplNpcClip(q, cl);
  });
  for (var k in R.pfoes) if (R.pfoes[k].own === own && !seen[k]) delete R.pfoes[k];
}
function sbxLookFor(ty) {
  return ty === 'thug' ? { sx: 'm', mdl: 'thug', top: 0x1d3a6e, bot: 0x1d1f26, shoe: 0xe8e8e8, hair: 0x16100c, skin: 0.05, style: 2, flags: 0 } : ty === 'cop' ? { sx: 'm', mdl: 'cop', top: 0x2b3448, bot: 0x22283a, shoe: 0x111111, hair: 0x2a1a10, skin: 0.05, style: 2, flags: PFLAG.gun | PFLAG.hat }
    : ty === 'swat' ? { sx: 'm', mdl: 'swat', top: 0x0e1012, bot: 0x1e2226, shoe: 0x111111, hair: 0x111111, skin: 0, style: 2, flags: PFLAG.gun | PFLAG.mask | PFLAG.hat } : banditLook(0);
}
export function sbxPhantoms(R, dt) {
  for (var k in R.pfoes) {
    var q = R.pfoes[k];
    if (R.t - q.at0 > 2.5) { delete R.pfoes[k]; continue; }
    var kk = Math.min(1, dt * 8); q.x += (q.tx - q.x) * kk; q.z += (q.tz - q.z) * kk; q.y += (q.ty - q.y) * kk; q.yaw += sbxNorm(q.tyaw - q.yaw) * kk;
    pplNpcAnim(q, dt, 2);
  }
}
/* оружие, прицел и разовые клипы героя (свой, друзья): вызывается из racePersonTick до rider.update */
export function sbxPersonEv(R, c, h) {
  if (c.sbW) h.setWeapon(c.sbW);
  var E = c.sbEv; if (!E || !E.length) return;
  for (var i = 0; i < E.length; i++) {
    var e = E[i];
    if (e.k === 'sw') { if (e.up) h.playUpper(e.clip, { speed: e.sp || 1.3 }); else h.play(e.clip, { fade: 0.06, speed: e.sp || 1.3 }); }
    else if (e.k === 'rel') { var cl = h.clips.reload; h.playUpper('reload', { speed: cl ? cl.duration / Math.max(0.5, e.t) : 1.2 }); }
    else if (e.k === 'jump') h.play('jumpS', { fade: 0.08, speed: 2.2, then: function (hh) { hh.play('jumpL', { fade: 0.12 }); } });
    else if (e.k === 'land') h.play('land', { fade: 0.06, speed: 1.7 });
  }
  E.length = 0;
}
export function sbxJump(R, p) {
  if (p.jmp || p.down > 0 || p.wasted || R.jail > 0) return;
  p.jmp = true; p.vy = 6.3; p.y += 0.02; p.sbEv.push({ k: 'jump' }); if (!R.solo) netSend({ t: 'rsx', k: 'j' });
}
export function sbxLand(R, p, vy) {
  p.jmp = false; p.sbEv.push({ k: 'land' }); if (!R.solo) netSend({ t: 'rsx', k: 'l' });
  if (vy < -14) sbxHurt(R, p, (-vy - 14) * 4, 'fall');
  R.shk.kick(0, -1, 0, clamp(-vy / 200, 0.01, 0.06), { f: 6, d: 10, dur: 0.35 });
}
