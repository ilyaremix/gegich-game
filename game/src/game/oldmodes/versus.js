// старый раннер онлайн «Гегич против охраны»: методы Game
// Этап 13: перенесено из game.js без изменений логики (tools/modules/split.mjs). Описание системы - docs/modules/.
import { GEG, GUARD, Game, carBtn } from '../../legacy/game.js';
import { Snd } from '../audio/snd.js';
import { $, LANE, cam, clamp, fmt } from '../state.js';
import { NETPOOL, buildNetMesh, emit } from './runnercity.js';
import { DEATH_TITLE } from './runnerdeaths.js';
import { NET, RAND, VS, VS_LIMIT, VS_START_GAP, netSend, roleName, seededRand, set_RAND, set_VS } from '../net/transport.js';
import { CMP, IS_TOUCH, vsStats, vsStatsSave, vsStatsText } from '../net/lobby.js';



/* методы Game, вынесенные сюда (в Game - ссылки на них; this - Game) */
export var GVS = {

  startVersus: function (seed, role) {
    var crng = seededRand(seed + 77), types = [{ id: 'coins', txt: 'КТО БОЛЬШЕ ПАКЕТИКОВ', dur: 15 }, { id: 'flips', txt: 'КТО БОЛЬШЕ САЛЬТО', dur: 15 }, { id: 'slides', txt: 'КТО БОЛЬШЕ ПОДКАТОВ', dur: 15 }, { id: 'roof', txt: 'КТО ДОЛЬШЕ ПО КРЫШАМ БЕЛАЗОВ', dur: 20 }];
    var chList = [22, 58, 95, 125].map(function (at) { var c = types[Math.floor(crng() * types.length)]; return { id: c.id, txt: c.txt, dur: c.dur, at: at }; });
    set_VS({ role: role, seed: seed, cd: {}, nets: [], chList: chList, chMine: {}, chRemote: {}, chDone: {}, chIdx: -1, chScore: 0, r: null, rd: null, rx: 0, ry: 0, rrun: 0, rRecv: 0, lastHeard: performance.now(), sendT: 0, ended: false, result: null, gapS: VS_START_GAP });
    set_RAND(seededRand(seed));
    this._vsStarting = true; this.startGame(); this._vsStarting = false;
    var g = this.g;
    g.dist = role === 'gegich' ? VS_START_GAP : 0; g.chase = 0; g.guardZ = 99; g.bubble = { text: '', t: 0 };
    GUARD.visible = true; GUARD.rotation.set(0, Math.PI, 0);
    VS.rd = role === 'gegich' ? 0 : VS_START_GAP;
    $('ketchup').classList.remove('on'); $('chal').classList.add('hidden');
    this.toast(role === 'gegich' ? 'УБЕГАЙ ОТ ОХРАНЫ!' : 'ДОГОНИ ГЕГИЧА!', role === 'gegich' ? '#ffd23f' : '#7bdff2');
    $('hint').textContent = IS_TOUCH ? 'Свайпы - бег · круглые кнопки по краям - способности' : (role === 'gegich' ? '← → ↑ ↓ бег · E ловушка · Q кетчуп · R рывок' : '← → ↑ ↓ бег · E рывок · Q сетка · R рация');
  },
  vsGap: function () { var g = this.g; if (!VS || VS.rd === null) return VS_START_GAP; return VS.role === 'gegich' ? g.dist - VS.rd : VS.rd - g.dist; },
  vsAbilityDefs: function () {
    return VS.role === 'gegich'
      ? [{ id: 'trap', key: 'E', name: 'ПАКЕТ-ЛОВУШКА', sh: 'ЛОВУШКА', ico: '🛍️', cd: 7, col: '#ffd23f' }, { id: 'ketchup', key: 'Q', name: 'КЕТЧУП В ЛИЦО', sh: 'КЕТЧУП', ico: '🍅', cd: 14, col: '#ff5a5f' }, { id: 'dash', key: 'R', name: 'РЫВОК', sh: 'РЫВОК', ico: '⚡', cd: 12, col: '#9be564' }]
      : [{ id: 'sprint', key: 'E', name: 'РЫВОК', sh: 'РЫВОК', ico: '⚡', cd: 7, col: '#7bdff2' }, { id: 'net', key: 'Q', name: 'СЕТКА', sh: 'СЕТКА', ico: '🕸️', cd: 10, col: '#c8b6ff' }, { id: 'post', key: 'R', name: 'РАЦИЯ: ПОСТ', sh: 'ПОСТ', ico: '📻', cd: 16, col: '#ff8c42' }];
  },
  vsAbility: function (idx) {
    var g = this.g, defs = this.vsAbilityDefs(), d = defs[idx || 0]; if (!d) return;
    if (VS.cd[d.id] > 0) { this.toast(d.name + ': ещё ' + Math.ceil(VS.cd[d.id]) + ' с', '#aab0bc'); return; }
    VS.cd[d.id] = d.cd;
    if (d.id === 'trap') { netSend({ t: 'trap', w: g.dist - 1.0, l: g.lane }); emit('spark', g.px, g.py + 0.4, 0.6, '#ffd23f', 18, 3, 0.5, 1); Snd.whoosh(); this.toast('ПАКЕТ-ЛОВУШКА!', '#ffd23f'); }
    else if (d.id === 'ketchup') { netSend({ t: 'ketchup' }); emit('spark', g.px, g.py + 1.4, 1, '#d62828', 30, 5, 0.6, 3); Snd.whoosh(); this.toast('КЕТЧУП-БОМБА ПОЛЕТЕЛА!', '#ff5a5f'); }
    else if (d.id === 'dash' || d.id === 'sprint') { g.sprintT = d.id === 'dash' ? 1.1 : 1.4; g.kick = 1; Snd.power(); this.flash(d.col, 0.25); this.toast('РЫВОК!', d.col); }
    else if (d.id === 'net') { netSend({ t: 'net', w: g.dist + 0.5, l: g.lane }); VS.nets.push({ w: g.dist + 0.5, l: g.lane, mine: true }); Snd.whoosh(); this.toast('СЕТКА ПОЛЕТЕЛА!', d.col); }
    else if (d.id === 'post') { var rl = VS.r ? VS.r.l : 1; netSend({ t: 'post', w: VS.rd + 45, l: rl }); Snd.honk(); this.toast('ПОСТ ОХРАНЫ ВЫЗВАН!', d.col); }
  },
  vsHitConfirm: function (what) {
    var g = this.g; if (!g) return;
    if (what === 'net') { g.stat.netHits = (g.stat.netHits || 0) + 1; this.toast('СЕТКА ПОПАЛА!', '#9be564'); }
    else if (what === 'trap') { g.stat.trapHits = (g.stat.trapHits || 0) + 1; this.toast('ОХРАННИК ПОСКОЛЬЗНУЛСЯ!', '#9be564'); }
    else if (what === 'post') { this.toast('ГЕГИЧ ВЛЕТЕЛ В ПОСТ!', '#9be564'); }
    Snd.coin();
  },
  vsNets: function (g, dt) {
    var keep = [];
    for (var i = 0; i < VS.nets.length; i++) {
      var nt = VS.nets[i];
      nt.w += ((g.sp || 13) + 20) * dt; nt.age = (nt.age || 0) + dt;
      var gegDist = VS.role === 'gegich' ? g.dist : VS.rd;
      var hit = false;
      if (nt.w >= gegDist - 0.3) {
        if (VS.role === 'gegich') {
          if (g.lane === nt.l && g.slide <= 0 && g.fx.drone <= 0 && g.inv <= 0) {
            g.slowT = 1.8; g.hitT = 0.6; cam.shake = 0.4; Snd.hit(); this.toast('НА ТЕБЕ СЕТКА! ЗАМЕДЛЕНИЕ', '#c8b6ff'); netSend({ t: 'hitby', what: 'net' });
            emit('spark', g.px, g.py + 1.2, 0, '#c8b6ff', 25, 4, 0.6, 2); hit = true;
          } else if (!nt.toasted) { nt.toasted = true; this.toast('УВЕРНУЛСЯ ОТ СЕТКИ', '#9be564'); }
        }
        if (hit || nt.w > gegDist + 6) { if (nt.mesh) nt.mesh.visible = false; NETPOOL.push(nt.mesh); continue; }
      }
      if (!nt.mesh) { nt.mesh = NETPOOL.pop() || buildNetMesh(); }
      nt.mesh.visible = true;
      nt.mesh.position.set((nt.l - 1) * LANE, 1.2 + Math.sin(nt.age * 10) * 0.1, -(nt.w - g.dist));
      nt.mesh.rotation.z = nt.age * 8; nt.mesh.rotation.x = Math.PI / 2 - 0.2;
      keep.push(nt);
    }
    VS.nets = keep;
    // предупреждение для Гегича
    if (VS.role === 'gegich') {
      var warn = VS.nets.some(function (n) { return n.l === g.lane && g.dist - n.w < 22; });
      $('netWarn').classList.toggle('on', warn);
    }
  },
  vsChallenges: function (g) {
    var CH = VS.chList, t = g.t;
    for (var i = 0; i < CH.length; i++) {
      var c = CH[i];
      if (!c.started && t >= c.at) { c.started = true; c.base = this.vsChScore(c, g); this.banner(c.txt, 'СОСТЯЗАНИЕ · ' + c.dur + ' сек'); Snd.horn(); }
      if (c.started && !c.done) {
        var my = this.vsChScore(c, g) - c.base; VS.chScore = my; VS.chIdx = i;
        var rem = c.at + c.dur - t, rs = VS.r && VS.r.ci === i ? VS.r.cs : 0;
        $('chal').classList.remove('hidden');
        $('chalT').textContent = c.txt; $('chalS').innerHTML = 'ТЫ <b>' + Math.floor(my) + '</b> : <b>' + Math.floor(rs) + '</b> СОПЕРНИК · ' + Math.max(0, Math.ceil(rem)) + ' с';
        if (rem <= 0) { c.done = true; VS.chMine[i] = my; netSend({ t: 'chr', i: i, s: my }); this.vsResolveChallenge(i); $('chal').classList.add('hidden'); }
      }
    }
  },
  vsChScore: function (c, g) { if (c.id === 'coins') return g.packets; if (c.id === 'flips') return g.stat.flips; if (c.id === 'slides') return g.stat.slides; if (c.id === 'roof') return g.stat.roof; return 0; },
  vsResolveChallenge: function (i) {
    if (!VS || VS.chMine[i] === undefined || VS.chRemote[i] === undefined || VS.chDone[i]) return;
    VS.chDone[i] = true;
    var me = VS.chMine[i], them = VS.chRemote[i], g = this.g;
    if (me > them) {
      g.stat.chWins = (g.stat.chWins || 0) + 1;
      for (var k in VS.cd) VS.cd[k] = 0; g.sprintT = 2.2; g.kick = 1;
      this.toast('СОСТЯЗАНИЕ ВЫИГРАНО! ' + Math.floor(me) + ':' + Math.floor(them), '#9be564'); setTimeout(function () { Game.toast('НАГРАДА: РЫВОК + ВСЕ СПОСОБНОСТИ', '#9be564'); }, 700);
      Snd.power(); this.flash('#9be564', 0.3);
    } else if (me < them) { this.toast('СОСТЯЗАНИЕ ПРОИГРАНО ' + Math.floor(me) + ':' + Math.floor(them), '#ff5a5f'); }
    else this.toast('НИЧЬЯ В СОСТЯЗАНИИ', '#aab0bc');
  },
  vsTick: function (g, dt, t) {
    var now = performance.now();
    for (var ck in VS.cd) if (VS.cd[ck] > 0) VS.cd[ck] -= dt;
    this.vsNets(g, dt);
    this.vsChallenges(g);
    this.checkMissions(g);
    // отправка своего состояния
    VS.sendT -= dt;
    if (VS.sendT <= 0) { VS.sendT = 1 / 15; netSend({ t: 's', d: g.dist, x: g.px, y: g.py, l: g.lane, sl: g.slide > 0 ? 1 : 0, a: g.air ? 1 : 0, ft: g.flipT, fy: g.flipType, sp: g.sp, st: g.stunT > 0 ? 1 : 0, sw: g.slowT > 0 ? 1 : 0, sr: g.sprintT > 0 ? 1 : 0, ci: VS.chIdx, cs: VS.chScore }); }
    // соперник
    var r = VS.r;
    if (r) {
      var ex = Math.min(0.3, (now - VS.rRecv) / 1000), est = r.d + r.sp * ex;
      VS.rd += (est - VS.rd) * Math.min(1, dt * 10);
      VS.rx += (r.x - VS.rx) * Math.min(1, dt * 12); VS.ry += (r.y - VS.ry) * Math.min(1, dt * 12);
      VS.rrun += dt * (7 + (r.sp || 13) * 0.42);
    } else if (VS.rd !== null) VS.rd += g.sp * dt;
    var gap = this.vsGap(); VS.gapS += (gap - VS.gapS) * Math.min(1, dt * 8);
    // свой персонаж и соперник
    if (VS.role === 'gegich') {
      this.animPlayer(g, dt, t);
      this.animRemoteGuard(g, dt, t, gap);
      if (!VS.ended && r && gap <= 1.0) { VS.ended = true; VS.result = { w: 'guard', r: 'caught' }; netSend({ t: 'end', w: 'guard', r: 'caught' }); this.die('guard', null); }
      else if (!VS.ended && (g.t >= VS_LIMIT || gap >= 80)) this.vsEnd('gegich', gap >= 80 ? 'far' : 'time', true);
    } else {
      this.animLocalGuard(g, dt, t, false);
      this.animRemoteGegich(g, dt, t, gap);
    }
    if (r && now - VS.lastHeard > 6000 && !VS.ended) { this.toast('СВЯЗЬ ПОТЕРЯНА', '#ff5a5f'); this.vsEnd(VS.role, 'disconnect', true); }
    // HUD
    var gp = clamp(gap / 40, 0, 1), bar = $('vsGapFill');
    bar.style.width = (gp * 100) + '%'; bar.style.background = gap < 6 ? '#ff5a5f' : (gap < 14 ? '#ffb703' : '#9be564');
    $('vsGapTxt').textContent = (VS.role === 'gegich' ? 'ОХРАНА СЗАДИ: ' : 'ГЕГИЧ ВПЕРЕДИ: ') + Math.max(0, gap).toFixed(1) + ' м';
    $('time').textContent = fmt(Math.max(0, VS_LIMIT - g.t));
    var defs = this.vsAbilityDefs(), btns = $('abil').children;
    for (var bi = 0; bi < 3; bi++) {
      var d = defs[bi], cdv = VS.cd[d.id] || 0, el = btns[bi];
      var txt = (CMP ? '<i>' + d.ico + '</i><b>' + d.sh + '</b>' + (cdv > 0 ? '<em>' + Math.ceil(cdv) + '</em>' : '') : '<b>' + d.name + '</b><span>' + (cdv > 0 ? Math.ceil(cdv) + ' с' : (IS_TOUCH ? 'ЖМИ!' : 'ГОТОВО · ' + d.key)) + '</span>') + '<u style="height:' + (cdv > 0 ? cdv / d.cd * 100 : 0) + '%"></u>';
      if (el.innerHTML !== txt) el.innerHTML = txt;
      el.style.borderColor = d.col; el.classList.toggle('cd', cdv > 0);
    }
    // радар
    var rg2 = clamp(gap / 45, 0, 1), me = $('radMe'), th = $('radThem');
    var myL = g.lane, thL = r ? r.l : 1;
    if (VS.role === 'gegich') { me.style.top = '6%'; th.style.top = (6 + rg2 * 86) + '%'; } else { th.style.top = '6%'; me.style.top = (6 + rg2 * 86) + '%'; }
    me.style.left = (16 + myL * 34) + '%'; th.style.left = (16 + thL * 34) + '%';
    $('radTxt').textContent = Math.max(0, gap).toFixed(0) + ' м';
  },
  vsEnd: function (winner, reason, local) {
    if (!VS) return;
    var g = this.g;
    if (local && !VS.ended) netSend({ t: 'end', w: winner, r: reason });
    if (VS.ended && !local && VS.result) return;
    VS.ended = true; VS.result = { w: winner, r: reason };
    if (VS.role === 'gegich' && reason !== 'caught' && winner === 'guard') return; // своя смерть уже идёт
    if (g && !g.over) { g.over = true; g.vsFreeze = true; }
    var self = this; setTimeout(function () { self.vsShowResult(); }, winner === 'gegich' && VS.role === 'gegich' ? 300 : 900);
    if (winner === NET.role) { Snd.power(); this.flash('#9be564', 0.4); } else Snd.die();
  },
  vsShowResult: function () {
    if (!VS || !VS.result) return;
    var res = VS.result, win = res.w === VS.role, g = this.g;
    if (!VS.counted) {
      VS.counted = true; var st = vsStats(), key = (VS.role === 'gegich' ? 'g' : 'o') + (win ? 'W' : 'L'); st[key] = (st[key] || 0) + 1; vsStatsSave(st);
      if (g && win) { g.stat.vsWin = 1; this.checkMissions(g); }
    }
    $('abil').classList.add('hidden'); $('radar').classList.add('hidden'); $('chal').classList.add('hidden'); $('netWarn').classList.remove('on');
    $('vsRec').textContent = vsStatsText();
    var titles = {
      caught: res.w === 'guard' ? 'ОХРАНА ПОЙМАЛА ГЕГИЧА' : '',
      time: 'ГЕГИЧ ПРОДЕРЖАЛСЯ ' + fmt(VS_LIMIT) + ' И СБЕЖАЛ',
      far: 'ГЕГИЧ ОТОРВАЛСЯ НА 80 МЕТРОВ',
      disconnect: 'СОПЕРНИК ОТКЛЮЧИЛСЯ'
    };
    var sub = titles[res.r] || ('ГЕГИЧ РАЗБИЛСЯ: ' + (DEATH_TITLE[res.r] || res.r));
    $('vsTitle').textContent = win ? 'ПОБЕДА!' : 'ПОРАЖЕНИЕ';
    $('vsTitle').style.color = win ? '#9be564' : '#ff5a5f';
    $('vsSub').textContent = sub;
    $('vsRole').textContent = 'Ты играл за: ' + roleName(VS.role);
    if ($('vsT')) { $('vsT').textContent = fmt(g ? Math.min(g.t, VS_LIMIT) : 0); $('vsP').textContent = g ? g.packets : 0; $('vsG').textContent = Math.max(0, VS.gapS).toFixed(1) + ' м'; }
    var canAgain = NET.connected && NET.host;
    $('vsAgain').classList.toggle('hidden', !canAgain); $('vsSwap').classList.toggle('hidden', !canAgain);
    $('vsWait').classList.toggle('hidden', canAgain || !NET.connected);
    this.screen = 'vsover';
    ['menu', 'over'].forEach(function (id) { $(id).classList.add('hidden'); });
    $('vsOver').classList.remove('hidden'); carBtn.classList.add('hidden'); $('vsBar').classList.add('hidden');
  },
  animRemoteGuard: function (g, dt, t, gap) {
    var r = VS.r || {};
    GUARD.visible = gap < 45;
    GUARD.rotation.set(0, Math.PI, 0);
    var z = Math.max(0.6, gap);
    GUARD.position.set(VS.rx, VS.ry, z);
    this.poseGuard(GUARD, VS.rrun, !!r.a, !!r.sl, !!r.st, t, !!r.sr);
  },
  animLocalGuard: function (g, dt, t, frozen) {
    GUARD.visible = true; GUARD.rotation.set(0, Math.PI, 0);
    GUARD.position.set(g.px, g.py, 0);
    var blink = g.inv > 0 && Math.floor(g.inv * 12) % 3 === 0;
    GUARD.visible = !blink;
    if (frozen) { this.poseGuard(GUARD, 0, false, false, false, t, false, true); return; }
    this.poseGuard(GUARD, g.run, g.air, g.slide > 0, g.stunT > 0, t, g.sprintT > 0);
    var lean = clamp(((g.lane - 1) * LANE - g.px) * 0.15, -0.3, 0.3); GUARD.rotation.z = -lean;
    GEG.root.visible = false;
  },
  poseGuard: function (G, run, air, slide, stun, t, sprint, cheer) {
    var Rf = G.refs, inner = G.children[0], s = Math.sin(run * (sprint ? 1.25 : 1));
    inner.rotation.set(0, 0, 0); inner.position.set(0, 0, 0);
    if (cheer) { Rf.armL[0].rotation.x = -2.9 + Math.sin(t * 10) * 0.3; Rf.armR[0].rotation.x = -2.9 - Math.sin(t * 10) * 0.3; Rf.legL[0].rotation.x = 0; Rf.legR[0].rotation.x = 0; inner.position.y = Math.abs(Math.sin(t * 6)) * 0.3; return; }
    if (stun) { inner.rotation.x = 1.4; inner.position.y = 0.25; Rf.armL[0].rotation.x = -2.6; Rf.armR[0].rotation.x = -2.6; return; }
    if (slide) { inner.rotation.x = -1.1; inner.position.y = 0.3; Rf.legL[0].rotation.x = -1.2; Rf.legR[0].rotation.x = -0.9; Rf.armL[0].rotation.x = -0.5; Rf.armR[0].rotation.x = -0.5; return; }
    if (air) { Rf.legL[0].rotation.x = 1.2; Rf.legR[0].rotation.x = 0.7; Rf.armL[0].rotation.x = -2.6; Rf.armR[0].rotation.x = -2.6; return; }
    Rf.legL[0].rotation.x = s * 0.95; Rf.legR[0].rotation.x = -s * 0.95;
    Rf.armL[0].rotation.x = -s * 0.9; Rf.armR[0].rotation.x = s * 0.9 - 0.2;
    Rf.upper[0].rotation.x = sprint ? -0.45 : -0.25;
    inner.position.y = Math.abs(Math.cos(run)) * 0.08;
  },
  animRemoteGegich: function (g, dt, t, gap) {
    var r = VS.r || {};
    var ft = (r.ft !== undefined && r.ft >= 0) ? r.ft + (performance.now() - VS.rRecv) / 1000 : -1;
    var ps = { px: VS.rx, py: VS.ry, lane: r.l === undefined ? 1 : r.l, run: VS.rrun, air: !!r.a, slide: r.sl ? 1 : 0, flipT: r.a ? ft : -1, flipType: r.fy || 0, flipN: 1, fx: { magnet: 0, card: 0, drone: 0, energy: 0, sneakers: 0 }, fat: 0, car: 0, helmet: false, land: 0, chew: 0, bubble: null, inv: 0, hitT: r.sw ? 0.3 : 0, sp: r.sp || 13, zpos: -Math.max(0.6, gap) };
    this.animPlayer(ps, dt, t);
    GEG.root.visible = gap < 60;
  },
  animGuard: function (g, dt, t, death) {
    GUARD.rotation.x = 0;
    var target = g.chase > 0 ? (death ? 1.6 : 2.4) : 16;
    g.guardZ += (target - g.guardZ) * Math.min(1, dt * (g.chase > 0 ? 2.5 : 0.8));
    GUARD.visible = g.guardZ < 15;
    if (!GUARD.visible) return;
    var side = g.lane === 2 ? -1.35 : 1.35;
    var gx = GUARD.position.x + (g.px + (death ? 0.9 : side) - GUARD.position.x) * Math.min(1, dt * 3);
    GUARD.position.set(gx, Math.max(0, death ? g.groundY : g.py * 0.6), g.guardZ);
    var R = GUARD.refs, ph = t * 13;
    if (death) ph = t * 3;
    R.legL[0].rotation.x = Math.sin(ph) * 0.9; R.legR[0].rotation.x = -Math.sin(ph) * 0.9;
    R.armL[0].rotation.x = death ? -2.5 : -Math.sin(ph) * 0.9; R.armR[0].rotation.x = death ? -0.3 : Math.sin(ph) * 0.9 - 0.4;
    R.upper[0].rotation.x = death ? 0 : -0.25; GUARD.children[0].position.y = Math.abs(Math.cos(ph)) * 0.08;
  }
};
