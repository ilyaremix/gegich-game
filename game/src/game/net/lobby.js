// онлайн: комната, состав, хост, лобби
// Этап 13: перенесено из game.js без изменений логики (tools/modules/split.mjs). Описание системы - docs/modules/.
import { Peer } from 'peerjs';
import * as PROFILE from '../../ui/profile.js';
import { NV, liveCount, hostMoveOk, hostBeats, electPick, SVC, rosterAfterElect, bkCode } from '../../net/room.js';
import { MAPID } from '../boot/pre.js';
import { Snd } from '../audio/snd.js';
import { $, LANE, clamp, resize } from '../state.js';
import { BROKERS, ICE, MqttWS, NET, VS, bkMine, escH, genCode, lobbyStatus, netChannels, netHi, netKeysInit, netKw, netMax, netNick, netPeerId, netRecv, netSend, netSendSvc, netSessClear, netSessSave, netSlim, netSubPeers, netUnwrap, netWrapFor, otherRole, roleName, topicName } from './transport.js';
import { Game } from '../core/game.js';
import { setLobbyMode } from '../ui/input.js';
import { RACE } from '../core/race.js';
import { raceCountdown } from '../core/racectl.js';
import { coopAllOff } from './coop.js';

export var IS_TOUCH, BOOT_ROOM;
/* этап 6.5: ботов можно, только если все в комнате - версии с ботами (NV >= 4): старые не поймут чужих отправителей-ботов */
function netBotsOk() { var now = performance.now(); return NET.roster.every(function (x) { if (x.id === NET.id) return true; var C = NET.caps[x.id]; return !!C && C.nv >= 4 && now - C.at < 8000; }); }
/* этап 7.20: «Город вместе» - только если все в комнате версии 6+ (старые не знают режима и не поймут 'rcg'/'rcev') */
function netCoopOk() { var now = performance.now(); return NET.roster.every(function (x) { if (x.id === NET.id) return true; var C = NET.caps[x.id]; return !!C && C.nv >= NV && now - C.at < 8000; }); } // 9.9: общий мир и пассажир - NV 8; 12: техника и места стрелков - NV 9 (все на той же версии)
function netCoopOn() { return !!NET.coop && NET.mode === 'race' && netCoopOk(); }
export function netBotsFree() { var r = NET.roster, cops = r.filter(function (x) { return x.role !== 'gegich'; }).length; return Math.max(0, Math.min(4 - cops, netMax() - r.length)); }
export function netReset() {
  netSessClear(); // этап 6.4: из комнаты вышли - возвращаться некуда
  NET.timers.forEach(function (t) { clearInterval(t); clearTimeout(t); }); NET.timers = [];
  NET.gen = (NET.gen || 0) + 1; // этап 6.1: отложенные переподключения прошлой комнаты не сработают
  NET.mq.forEach(function (c) { clearTimeout(c.retry); c.close(); }); NET.mq = [];
  try { if (NET.conn) NET.conn.close(); } catch (e) {}
  NET.conns.forEach(function (c) { try { c.close(); } catch (e) {} });
  try { if (NET.peer) NET.peer.destroy(); } catch (e) {}
  try { if (NET.bc) NET.bc.close(); } catch (e) {}
  NET.peer = null; NET.conn = null; NET.conns = []; NET.bc = null; NET.connected = false; NET.inRoom = false; NET.last = {}; NET.seq = 0;
  NET.roster = []; NET.peers = {}; NET.hostId = null; NET.hostHeard = 0;
  NET.seen = {}; NET.caps = {}; NET.sentAt = {}; NET.ep = 0; NET.rk = 0; NET.hrk = 0; NET.hlv = 0; NET.stR = 0; NET.online = false; NET.onlineSince = 0;
  NET.K = null; NET.mac = null; NET.ekp = null; NET.ekOf = {}; NET.kw = {}; NET.kwBusy = {}; NET.unwr = 0; NET.bad = 0; NET.authN = 0; NET.stB = 0; NET.hkh = false; // этап 6.3
  NET.rjT = 0; // этап 6.4
  NET.roomBots = 0; NET.raceBots = []; NET.botBy = {}; NET.bseq = {}; // этап 6.5
  NET.coop = true; // этап 8: в комнате только открытый город (песочница; раньше - погоня или «Город вместе»)
  NET.id = Math.random().toString(36).slice(2, 12);
}
/* хост: кто-то стучится в комнату */
export function hostJoin(f, m) {
  var r = NET.roster, ex = r.filter(function (x) { return x.id === f; })[0];
  if (!ex) {
    if (r.length >= netMax()) { netSend({ t: 'full', to: f, max: netMax() }); return; }
    var hasG = r.some(function (x) { return x.role === 'gegich'; });
    r.push({ id: f, role: NET.mode === 'run' ? otherRole(r[0].role) : (hasG ? 'guard' : 'gegich'), nick: String(m.nick || 'Игрок').slice(0, 14) });
    NET.peers[f] = { heard: performance.now() }; Snd.power();
  } else if (m.nick) ex.nick = String(m.nick).slice(0, 14);
  roomBroadcast();
}
export function roomBroadcast() {
  if (!NET.host) return;
  var m = { t: 'room', mode: NET.mode, roster: NET.roster, max: netMax(), nv: NV, bk: bkMine(), ep: NET.ep, rk: NET.rk, lv: netLive() }, kw = netKw();
  if (NET.K) m.kh = 1; if (kw) { m.ek = NET.ekp.pub; m.kw = kw; } // этап 6.3: у хоста есть ключ комнаты; ключ тем, у кого его нет
  var nb = NET.mode === 'race' && !netCoopOn() && netBotsOk() ? Math.min(NET.bots, netBotsFree()) : 0; if (nb) m.bots = nb; NET.roomBots = nb; // этап 6.5
  if (netCoopOn()) m.cm = 1; // этап 7.20: «Город вместе» (старые версии поле не читают - но с ними режим и не включается)
  netSendSvc(m); afterRoster();
}
function netLive() { if (NET.rjT && performance.now() - NET.rjT < 10000) return 1; return liveCount(NET.roster, NET.id, NET.seen, performance.now()); } // этап 6.4: вернулся после перезапуска - первые 10 с «слышу только себя»: если без меня выбрали хоста, спор выигрывает он
export function afterRoster() {
  var me = NET.roster.filter(function (x) { return x.id === NET.id; })[0];
  if (me) NET.role = me.role;
  NET.connected = NET.roster.length >= 2 && !!me;
  netSubPeers();
  renderPlayers(); chanStatus(); vsOverRefresh();
}
export function vsOverRefresh() { // этап 6.2: хост сменился, пока открыт итог онлайн-игры - реванш теперь у нового хоста
  var el = $('vsOver'); if (!el || el.classList.contains('hidden') || (RACE.active && RACE.solo)) return;
  var co = RACE.active && RACE.coop, canAgain = NET.connected && NET.host && (!co || coopAllOff()); // этап 7.20: новую смену - когда сдали все
  $('vsAgain').classList.toggle('hidden', !canAgain); $('vsSwap').classList.toggle('hidden', !canAgain || co);
  $('vsWait').classList.toggle('hidden', canAgain || !NET.connected);
  $('vsWait').textContent = co ? (NET.host ? 'ждём, пока все сдадут смену...' : 'ждём, пока хост позовёт на новую смену...') : 'ждём, пока хост запустит реванш...';
}
/* игрок: пришёл состав комнаты от хоста */
export function roomUpdate(f, m) {
  var nw = typeof m.ep === 'number', H = { lv: m.lv, ep: m.ep, rk: m.rk, id: f }; // этап 6.2: у старых версий эпохи нет
  if (NET.host) { if (f !== NET.id && nw && hostMoveOk(NET.roster, f) && hostBeats(H, { lv: netLive(), ep: NET.ep, rk: NET.rk, id: NET.id })) hostStepDown(f, m); else return; } // есть хост главнее - уступаем и дальше как гость
  if (NET.hostId && f !== NET.hostId) {
    if (!nw || !hostMoveOk(NET.roster, f) || !hostBeats(H, { lv: performance.now() - NET.hostHeard < 4000 ? NET.hlv : 0, ep: NET.ep, rk: NET.hrk, id: NET.hostId })) return; // чужая комната, проигравший спор (замолчавший хост - уже без живых) или не из состава (этап 6.3: чужой с кодом комнаты)
    var was = NET.hostId; NET.hostId = f; netHostMoved(was, f); // хост сменился
  }
  if (nw) { NET.ep = m.ep | 0; NET.hrk = m.rk | 0; NET.hlv = m.lv | 0; }
  NET.roomBots = Math.min(4, Math.max(0, m.bots | 0)); // этап 6.5
  NET.coop = !!m.cm; // этап 7.20
  var inR = (m.roster || []).some(function (x) { return x.id === NET.id; });
  if (!inR) { if (NET.inRoom) { NET.inRoom = false; NET.roster = []; afterRoster(); lobbyStatus('Хост убрал тебя из комнаты', '#ff5a5f'); if (RACE.active && !RACE.solo && !RACE.ended) RACE.end(RACE.role, 'disconnect', false); } return; }
  NET.hostId = f; NET.hostHeard = performance.now();
  NET.hkh = !!m.kh; if (!NET.mac && m.kw && typeof m.kw[NET.id] === 'string' && typeof m.ek === 'string') netUnwrap(m.ek, m.kw[NET.id]); // этап 6.3
  if (!NET.inRoom) { NET.inRoom = true; Snd.power(); }
  var old = NET.roster; NET.roster = m.roster;
  if ((m.mode || 'run') !== NET.mode) setLobbyMode(m.mode || 'run');
  old.forEach(function (o) { if (!m.roster.some(function (x) { return x.id === o.id; })) playerLeft(o.id, o.nick); });
  afterRoster();
}
function playerLeft(id, nick) {
  if (VS && !VS.ended) { Game.toast('ДРУГ ОТКЛЮЧИЛСЯ', '#ff5a5f'); Game.vsEnd(NET.role, 'disconnect', true); }
  if (RACE.active && !RACE.solo) RACE.dropPlayer(id);
  if ($('lobby') && !$('lobby').classList.contains('hidden')) lobbyStatus((nick || 'Игрок') + ' вышел', '#ff8c42');
}
/* этап 6.2: передача хоста. Хост молчит дольше 8 с в гонке (6 с в лобби), у меня самого связь есть уже 3+ с (своё эхо
   приходит), остальные хоста тоже не слышат (в hb каждый сообщает hh - слышит ли хоста) - хостом становится первый по составу
   живой игрок новой версии. Его 'room' несёт, скольких он слышит (lv), эпоху ep (у первого хоста 0) и место в прошлом составе rk;
   спор решает hostBeats (net/room.js). Старый хост, услышав комнату главнее, уступает: если он ещё в составе - играет
   дальше гостем, иначе заходит заново. Сам ушедший выпадает из состава как раньше - через 16 с в гонке (9 с в лобби):
   кто вернулся раньше, продолжает гонку. Никого не слышу - жду до обычного предела и держу комнату сам (гонка при этом
   кончается, как раньше). */
function netElect(now, late) { // правила - electPick в net/room.js; late - тишина дольше обычного предела
  var el = electPick(NET.roster, NET.id, NET.hostId, NET.caps, NET.seen, now, netSlim(now) ? { hhT: SVC.hhT } : null); // этап 7.8: hb раз в 2 с - «слышит хоста» свежее 5 с
  if (el === 'host' || (el === 'alone' && late)) { becomeHost(now); return 'host'; } // никого не слышу давно - комнату держу я (сам ушёл - мою комнату перебьют по lv)
  return el;
}
function becomeHost(now) {
  var old = NET.hostId, oh = NET.hostHeard, r = NET.roster, me = r.filter(function (x) { return x.id === NET.id; })[0]; if (!me) return;
  NET.rk = r.indexOf(me); NET.ep = (NET.ep || 0) + 1; NET.host = true; NET.hostId = NET.id; NET.hostHeard = now; NET.inRoom = true;
  NET.roster = rosterAfterElect(r, NET.id);
  if (NET.mac) NET.roster[0].kk = 1; // этап 6.3: ключ комнаты остаётся прежним; без ключа новый хост его не придумывает (у остальных он может быть)
  NET.kw = {}; NET.kwBusy = {};
  NET.peers = {}; NET.roster.forEach(function (x) { if (x.id !== NET.id) NET.peers[x.id] = { heard: x.id === old ? oh : (NET.seen[x.id] || now - 4000) }; });
  netHostMoved(old, NET.id);
  NET.roster.forEach(function (x) { netWrapFor(x.id); });
  roomBroadcast();
}
function hostStepDown(f, m) {
  var inR = (m.roster || []).some(function (x) { return x.id === NET.id; });
  NET.host = false; NET.hostId = f; NET.hostHeard = performance.now(); NET.peers = {}; NET.rk = 0; NET.ep = m.ep | 0; NET.hrk = m.rk | 0; NET.hlv = m.lv | 0; NET.inRoom = false;
  if (!inR && RACE.active && !RACE.solo && !RACE.ended) RACE.end(RACE.role, 'disconnect', false); // меня уже убрали из гонки
  netHostMoved(NET.id, f);
}
function netHostMoved(was, now) {
  for (var bk in NET.botBy) if (NET.botBy[bk] === was) NET.botBy[bk] = now; // этап 6.5: боты ушедшего хоста теперь ведёт новый
  (NET.raceBots || []).forEach(function (x) { if (x.by === was) x.by = now; });
  if (RACE.active && !RACE.solo) RACE.list.forEach(function (c) {
    if (!c.nbot || c.by !== was) return; c.by = now;
    if (now === NET.id && !c.bot) { c.bot = true; c.remote = false; c.ai = { path: [], tPlan: 0, stuck: 0, rev: 0, abT: 3 }; c.nls = null; c.lastSend = 0; var L = NET.last[c.id]; NET.bseq[c.id] = (L ? L.max : 0) + 300; }
    else if (now !== NET.id && c.bot) { c.bot = false; c.remote = true; c.trk = null; c.net = null; c.heard = performance.now(); } // уступил хост - бота ведёт другой
  });
  var nick = (NET.roster.filter(function (x) { return x.id === now; })[0] || {}).nick, msg = now === NET.id ? 'ТЕПЕРЬ ХОСТ ТЫ' : 'ХОСТ ТЕПЕРЬ ' + String(nick || 'ДРУГ').toUpperCase();
  if (RACE.active && !RACE.solo && !RACE.ended) RACE.toast(msg, '#ffd23f');
  else if ($('lobby') && !$('lobby').classList.contains('hidden')) lobbyStatus(now === NET.id ? 'Хост вышел - теперь хост ты' : 'Хост сменился: ' + (nick || 'друг'), '#ffd23f');
  NET.hostMoves = (NET.hostMoves || 0) + 1;
}
function hostLost() {
  NET.inRoom = false; NET.connected = false;
  if (VS && !VS.ended) { Game.toast('ДРУГ ОТКЛЮЧИЛСЯ', '#ff5a5f'); Game.vsEnd(NET.role, 'disconnect', true); }
  if (RACE.active && !RACE.solo && !RACE.ended) RACE.end(RACE.role, 'disconnect', false);
  NET.roster = []; renderPlayers();
  lobbyStatus('Связь с хостом потеряна. Переподключаюсь...', '#ff8c42');
}
function setGegich(id) {
  if (!NET.host) return;
  NET.roster.forEach(function (x) { x.role = x.id === id ? 'gegich' : 'guard'; });
  roomBroadcast();
}
export function rotateRoles() {
  var r = NET.roster; if (r.length < 2) return;
  if (NET.mode === 'run') { r.forEach(function (x) { x.role = otherRole(x.role); }); }
  else { var gi = 0; r.forEach(function (x, i) { if (x.role === 'gegich') gi = i; }); setGegich(r[(gi + 1) % r.length].id); return; }
  roomBroadcast();
}
function roleLabel(role) { return NET.mode === 'race' ? (role === 'gegich' ? '🚗 ЖИГА' : '🚓 ПОЛИЦИЯ') : (role === 'gegich' ? '🏃 ГЕГИЧ' : '💂 ОХРАНА'); }
export function renderPlayers() {
  var coop = NET.mode === 'race'; // этап 8: в комнате только открытый город - все игроки, ролей нет
  var r = NET.roster, max = netMax(), html = '', pick = NET.host && NET.mode === 'race' && r.length > 1 && !coop;
  $('rosterCap').textContent = 'СОСТАВ · ' + r.length + ' ИЗ ' + max;
  $('rosterHint').textContent = pick ? 'нажми на игрока - он будет Жигой' : '';
  if (!r.length && !NET.host) html = '<div class="prow free"><span>-</span><span class="nm">ищу комнату...</span><span class="wt">ждём…</span></div>';
  var nbots = NET.mode === 'race' && !coop ? NET.roomBots : 0; // этап 6.5: боты-полицейские хоста
  for (var i = 0; i < max && (r.length || NET.host); i++) {
    var p = r[i];
    if (p) html += '<div class="prow' + (pick ? ' pick' : '') + '" data-id="' + escH(p.id) + '"><span class="role ' + (coop || p.role === 'gegich' ? 'g' : 'c') + '">' + (coop ? 'ИГРОК' : roleName(p.role)) + '</span><span class="nm">' + (p.id === NET.id ? 'Ты' : escH(p.nick)) + (i === 0 ? ' (хост)' : '') + '</span><span class="ok">в комнате ✓</span></div>';
    else if (nbots > 0) { nbots--; html += '<div class="prow bot"><span class="role c">' + roleName('guard') + '</span><span class="nm">Бот ДПС</span><span class="wt">бот</span></div>'; }
    else html += '<div class="prow free"><span>-</span><span class="nm">свободно</span><span class="wt">ждём…</span></div>';
  }
  $('players').innerHTML = html;
  if (pick) Array.prototype.forEach.call($('players').querySelectorAll('.prow.pick'), function (el) { el.addEventListener('click', function () { setGegich(el.getAttribute('data-id')); }); });
  $('vsStart').classList.toggle('hidden', !(NET.host && NET.connected));
  $('vsSwapLobby').classList.toggle('hidden', !(NET.host && NET.connected) || coop);
  $('vsSwapLobby').textContent = NET.mode === 'race' ? 'передать Жигу следующему' : 'поменяться ролями';
  var bb = $('vsBots'); if (bb) { var bok = netBotsOk(), bfree = netBotsFree(); bb.classList.toggle('hidden', !(NET.host && NET.connected && NET.mode === 'race') || coop);
    bb.disabled = !bok || !bfree; bb.textContent = !bok ? 'боты: у кого-то старая версия' : !bfree ? 'ботам нет места' : (Math.min(NET.bots, bfree) ? '+ бот ДПС ×' + Math.min(NET.bots, bfree) : '+ бот ДПС: нет'); } // этап 6.5
  roomModeShow(coop);
  if (NET.connected && !NET.host) lobbyStatus('Ты в комнате (' + r.length + '/' + max + ')' + (coop ? ', открытый город' : '') + '. Ждём, пока хост нажмёт СТАРТ', '#9be564');
  if (NET.connected && NET.host && coop && !netCoopOk()) lobbyStatus('Игроков: ' + r.length + '/' + max + '. У кого-то старая версия игры - пусть закроет и откроет игру заново', '#ff5a5f');
  else if (NET.connected && NET.host && coop) lobbyStatus('Открытый город: игроков ' + r.length + '/' + max + '. Пешком, со стволами и на тачках - у каждого свой розыск. Жми СТАРТ!', '#9be564');
  else if (NET.connected && NET.host) lobbyStatus(NET.mode === 'race' ? 'Игроков: ' + r.length + '/' + max + '. Нажми на игрока, чтобы сделать его Жигой. Жми СТАРТ!' : 'Друг в комнате! Жми СТАРТ', '#9be564');
}
/* этап 7.20: выбор режима комнаты - ПОГОНЯ или ГОРОД ВМЕСТЕ (меняет только хост, остальные видят) */
function roomModeShow(coop) {
  var ok = netCoopOk();
  Array.prototype.forEach.call(document.querySelectorAll('#roomMode .ck[data-cm]'), function (el) {
    var c = el.getAttribute('data-cm') === '1'; el.classList.toggle('on', c === coop); el.classList.toggle('pick', !!NET.host && NET.mode === 'race');
    if (c) el.classList.toggle('soon', !ok);
  });
  var n = $('roomModeNote'); if (n) n.textContent = !ok ? 'у кого-то старая версия - пусть обновит игру' : 'ночной город: пешком, со стволами и на угнанных тачках' || (coop ? 'свободный город: заказы, звёзды, гонщики, бабушка, заначки - каждый на своей машине из гаража' : 'одна Жига, остальные - полиция');
}
export function chanStatus() {
  var n = netChannels(), el = $('chanInfo'); if (!el) return;
  el.textContent = 'связь: каналов ' + n + (n === 0 ? ' - проверь интернет' : '');
  el.style.color = n ? '#12A150' : '#D9261C';
  if (!NET.connected && !$('lobbyRoom').classList.contains('hidden')) {
    if (NET.host) lobbyStatus(n ? 'Комната готова. Отправь код друзьям и жди' : 'Подключаюсь к серверам связи...', n ? '#ffd23f' : '#d6d9e0');
    else if (!NET.inRoom) lobbyStatus(n ? 'Ищу комнату ' + NET.code + '...' : 'Подключаюсь к серверам связи...');
  }
}
/* этап 6.1: брокер отвалился (сеть моргнула, телефон уснул) - переподключаемся через 1; 1,5; 2; 2; 3; 5; 8 с (гонка ждёт игрока 16 с); комнату закрыли - нет */
var MQ_RETRY = [1000, 1500, 2000, 2000, 3000, 5000, 8000];
function mqOpen(url, i, gen, tries) {
  var c = new MqttWS(url, function (topic, payload) { netRecv(payload, null, c, topic); }, function (cc) { cc.tries = 0; cc.subOnce(topicName()); netSubPeers(cc); chanStatus(); }, function (cc) {
    chanStatus();
    if (NET.gen !== gen || NET.mq[i] !== cc) return;
    cc.retry = setTimeout(function () { if (NET.gen === gen && NET.mq[i] === cc) mqOpen(url, i, gen, (cc.tries || 0) + 1); }, MQ_RETRY[Math.min(MQ_RETRY.length - 1, cc.tries || 0)]);
  });
  c.tries = tries || 0; c.code = bkCode(url); NET.mq[i] = c;
}
/* вернулись из фона или в сеть: умершие брокеры - сразу заново, у живых проверяем, что они правда отвечают */
function netWake() {
  if (!NET.mq.length) return;
  var now = performance.now();
  NET.mq.forEach(function (c, i) { if (!c) return; if (c.dead) { clearTimeout(c.retry); mqOpen(c.url, i, NET.gen, 0); } else if (c.open) c.lastRx = Math.min(c.lastRx, now - 3000); });
  if (RACE.active && !RACE.solo) { try { RACE.send(); } catch (e) {} }
  chanStatus();
}
export function startChannels() {
  var gen = NET.gen;
  BROKERS.forEach(function (url, i) { mqOpen(url, i, gen, 0); });
  if (typeof Peer !== 'undefined') {
    try {
      if (NET.host) {
        NET.peer = new Peer(netPeerId(), { config: ICE, debug: 0 });
        NET.peer.on('connection', function (c) {
          if (NET.conns.length >= 4) { c.close(); return; }
          NET.conns.push(c); c.on('data', function (d) { netRecv(d, c); }); c.on('open', chanStatus);
          c.on('close', function () { var k = NET.conns.indexOf(c); if (k >= 0) NET.conns.splice(k, 1); chanStatus(); });
        });
      } else {
        NET.peer = new Peer(undefined, { config: ICE, debug: 0 });
        NET.peer.on('open', function () { var c = NET.peer.connect(netPeerId(), { reliable: true }); NET.conn = c; c.on('data', function (d) { netRecv(d); }); c.on('open', function () { chanStatus(); if (!NET.inRoom) netSend(netHi({ t: 'join', nick: NET.nick, nv: NV, bk: bkMine() })); }); c.on('close', chanStatus); });
      }
      NET.peer.on('error', function () { chanStatus(); });
    } catch (e) {}
  }
}
export function startTimers() {
  var tick = 0;
  NET.timers.push(setInterval(function () {
    tick++; var now = performance.now(), gap = now - (NET.lastTick || now); NET.lastTick = now;
    NET.mq.forEach(function (c) { if (c && c.open && c.lastTx && now - c.lastTx < 2500 && now - c.lastRx > 6000) c.kill(); }); // этап 6.1: брокер молчит, хотя мы шлём - обрываем и переподключаемся
    var on = !!NET.bc || NET.mq.some(function (c) { return c && c.open && now - c.lastRx < 3000; }); // этап 6.2: у меня связь есть (своё эхо приходит)
    if (on && !NET.online) NET.onlineSince = now; NET.online = on;
    if (gap > 2500) { for (var pk in NET.peers) NET.peers[pk].heard = Math.max(NET.peers[pk].heard, now - 1000); NET.hostHeard = Math.max(NET.hostHeard, now - 1000); }
    var lim = (RACE.active || (VS && !VS.ended)) ? 16000 : 9000;
    if (NET.host) {
      var gone = [];
      NET.roster = NET.roster.filter(function (x) { if (x.id === NET.id) return true; var P = NET.peers[x.id]; if (!P || now - P.heard > lim) { gone.push(x); return false; } return true; });
      gone.forEach(function (x) { delete NET.peers[x.id]; playerLeft(x.id, x.nick); });
      if (NET.mode === 'race' && NET.roster.length && !NET.roster.some(function (x) { return x.role === 'gegich'; })) NET.roster[0].role = 'gegich';
      if (NET.mode === 'run' && NET.roster.length === 2 && NET.roster[0].role === NET.roster[1].role) NET.roster[1].role = otherRole(NET.roster[0].role);
      var rEv = netSlim(now) && RACE.active && !RACE.solo ? SVC.roomRace : 2; // этап 7.8: в гонке хоста слышно по его машине
      if (gone.length || tick % rEv === 0) roomBroadcast(); else chanStatus();
    } else {
      if (!NET.inRoom) netSend(netHi({ t: 'join', nick: NET.nick, nv: NV, bk: bkMine() }));
      else {
        if (!netSlim(now) || tick % SVC.hbEvery === 0 || !NET.mac) netSendSvc(netHi({ t: 'hb', nv: NV, bk: bkMine(), hh: now - NET.hostHeard < 3000 ? 1 : 0 })); // этап 7.8: без ключа комнаты - каждую секунду (ключ быстрее)
        var sil = now - NET.hostHeard, onT = NET.online ? now - (NET.onlineSince || 0) : 0; // хоста не слышно, а у меня связь есть уже 3 с - выборы (этап 6.2)
        var el = sil > ((RACE.active || (VS && !VS.ended)) ? 8000 : 6000) && onT > 3000 ? netElect(now, sil > lim) : null;
        if (el !== 'host' && sil > lim) hostLost();
      }
      chanStatus();
    }
    if (tick % 5 === 0) for (var sq in NET.sentAt) if (now - NET.sentAt[sq] > 6000) delete NET.sentAt[sq];
    netSessSave(); // этап 6.4: на случай, если Telegram перезапустит страницу
  }, NET.bc ? 500 : 1000));
  NET.timers.push(setTimeout(function () { if (!NET.inRoom && !NET.host) lobbyStatus('Комната не отвечает. Проверь код и что хост не закрыл комнату', '#ff8c42'); }, 15000));
}
function localTransport() {
  NET.bc = new BroadcastChannel((MAPID === 'spb' ? 'gegich-spb-' : 'gegich-') + NET.code);
  NET.bc.onmessage = function (ev) { netRecv(ev.data); };
}
export function lobbyCreate() {
  netReset(); NET.host = true; NET.nick = netNick();
  NET.code = genCode();
  NET.roster = [{ id: NET.id, role: NET.role || 'gegich', nick: NET.nick }];
  netKeysInit(true); if (NET.mac) NET.roster[0].kk = 1; // этап 6.3: ключ комнаты
  $('lobbyMain').classList.add('hidden'); $('lobbyRoom').classList.remove('hidden');
  $('roomCode').textContent = NET.code; renderPlayers();
  if (location.hash.indexOf('local') >= 0) localTransport(); else startChannels();
  startTimers(); chanStatus();
}
export function lobbyJoin() {
  var code = ($('codeIn').value || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (code.length !== 5) { lobbyStatus('Код из 5 символов', '#ff5a5f'); return; }
  netReset(); NET.host = false; NET.code = code; NET.nick = netNick(); netKeysInit(false); // этап 6.3: своя пара ECDH
  $('lobbyMain').classList.add('hidden'); $('lobbyRoom').classList.remove('hidden');
  $('roomCode').textContent = code; renderPlayers();
  if (location.hash.indexOf('local') >= 0) localTransport(); else startChannels();
  startTimers(); chanStatus();
}
export function onNet(m) {
  if (!m || !m.t) return;
  if (RACE.active && /^r(?!oom$)[a-z0-9]{1,6}$/.test(m.t)) { RACE.onNet(m); return; }
  if (m.t === 'start') { if (!m.roster || !m.roster.some(function (x) { return x.id === NET.id; })) return; if (NET.host || (NET.hostId && m._f !== NET.hostId)) return; /* этап 6.2: старт - только от хоста (после смены хоста старый не уведёт всех в свою гонку) */ NET.roster = m.roster; NET.coop = !!m.cm; NET.raceBots = NET.coop ? [] : netBotList(m.bots, m._f); afterRoster(); setLobbyMode(m.mode || 'run'); vsCountdown(m.seed); return; }
  if (!VS) return;
  if (m.t === 's') { VS.r = m; VS.rRecv = performance.now(); if (VS.rd === null) VS.rd = m.d; VS.lastHeard = performance.now(); return; }
  if (m.t === 'trap' && VS.role === 'guard' && Game.g) { var z = m.w - Game.g.dist; if (z > 3) Game.add({ kind: 'trap', x: (m.l - 1) * LANE, y: 0, z: z, len: 0.8, ph: 0 }); return; }
  if (m.t === 'end') { Game.vsEnd(m.w, m.r, false); return; }
  if (m.t === 'net' && VS.role === 'gegich') { VS.nets.push({ w: m.w, l: m.l, mine: false }); Game.toast('ОХРАНА КИНУЛА СЕТКУ!', '#7bdff2'); return; }
  if (m.t === 'post' && VS.role === 'gegich' && Game.g) { var pz = m.w - Game.g.dist; if (pz > 12) { Game.add({ kind: 'post', x: (m.l - 1) * LANE, y: 0, z: pz, len: 0.5, ph: 0 }); Game.toast('ОХРАНА ВЫЗВАЛА ПОСТ ВПЕРЕДИ!', '#7bdff2'); } return; }
  if (m.t === 'ketchup' && VS.role === 'guard') { ketchupScreen(); Game.toast('КЕТЧУП В ЛИЦО!', '#ff5a5f'); Snd.hit(); return; }
  if (m.t === 'hitby') { Game.vsHitConfirm(m.what); return; }
  if (m.t === 'chr') { VS.chRemote[m.i] = m.s; Game.vsResolveChallenge(m.i); return; }
  if (m.t === 'again') { NET.remoteReady = true; return; }
}
export function ketchupScreen() {
  var k = $('ketchup'); k.innerHTML = '';
  for (var i = 0; i < 9; i++) { var s = document.createElement('i'); var sz = 120 + Math.random() * 220; s.style.cssText = 'left:' + (Math.random() * 90) + '%;top:' + (Math.random() * 80) + '%;width:' + sz + 'px;height:' + sz * (0.7 + Math.random() * 0.5) + 'px;transform:rotate(' + (Math.random() * 360) + 'deg)'; k.appendChild(s); }
  k.classList.remove('on'); void k.offsetWidth; k.classList.add('on');
}
export function vsStats() { try { return JSON.parse(localStorage.getItem('gegich_vs') || '{}'); } catch (e) { return {}; } }
export function vsStatsSave(s) { try { localStorage.setItem('gegich_vs', JSON.stringify(s)); } catch (e) {} }
export function vsStatsText() { var s = vsStats(); return 'Твой онлайн-счёт · Гегичем: ' + (s.gW || 0) + ' побед / ' + (s.gL || 0) + ' пораж. · Охраной: ' + (s.oW || 0) + ' / ' + (s.oL || 0); }
export function vsHostStart(swap) {
  if (!NET.host || !NET.connected) return;
  if (swap) rotateRoles();
  var seed = Math.floor(Math.random() * 1e9);
  if (!netCoopOk()) { lobbyStatus('У кого-то в комнате старая версия игры - пусть обновит (закроет и откроет игру)', '#ff5a5f'); return; } // этап 8: погони больше нет, только открытый город
  NET.coop = true; var coop = netCoopOn(); // этап 7.20: «Город вместе» - без ботов
  var nb = NET.mode === 'race' && !coop && netBotsOk() ? Math.min(NET.bots, netBotsFree()) : 0; // этап 6.5: боты-полицейские хоста
  NET.raceBots = []; for (var bi = 0; bi < nb; bi++) NET.raceBots.push({ id: 'q' + bi + Math.random().toString(36).slice(2, 9), role: 'guard', nick: 'Бот ДПС', bot: 1, by: NET.id });
  var sm = { t: 'start', seed: seed, mode: NET.mode, roster: NET.roster }; if (nb) sm.bots = NET.raceBots; if (coop) sm.cm = 1;
  netSend(sm);
  vsCountdown(seed);
}
/* этап 6.5: боты из 'start' - только от хоста, не больше 4, id как у игрока (буквы и цифры) */
function netBotList(a, by) {
  var out = []; if (!Array.isArray(a)) return out;
  a.slice(0, 4).forEach(function (x) { if (x && typeof x.id === 'string' && /^[a-z0-9]{2,16}$/.test(x.id)) out.push({ id: x.id, role: 'guard', nick: 'Бот ДПС', bot: 1, by: by }); });
  return out;
}
function vsCountdown(seed) {
  NET.botBy = {}; (NET.raceBots || []).forEach(function (x) { NET.botBy[x.id] = x.by; }); netSubPeers(); // этап 6.5
  if (NET.mode === 'race') { if (RACE.active) { if (RACE.coop && !RACE.ended) RACE.cityResults('gegich', 'shift', true); RACE.stop(); } if (NET.coop) { RACE.nextMode = 'city'; RACE.nextCoop = true; } raceCountdown(seed, NET.roster.slice().concat(NET.coop ? [] : (NET.raceBots || [])), false); return; } // этап 7.20: недосданная смена - в карман
  if (RACE.active) RACE.stop();
  ['lobby', 'vsOver', 'menu', 'over'].forEach(function (id) { $(id).classList.add('hidden'); });
  var cd = $('countdown'); cd.classList.remove('hidden');
  var n = 3, role = NET.role;
  $('cdRole').textContent = role === 'gegich' ? 'ТЫ - ГЕГИЧ. УБЕГАЙ!' : 'ТЫ - ОХРАНА. ДОГОНИ ГЕГИЧА!';
  $('cdRole').style.color = role === 'gegich' ? '#ffd23f' : '#7bdff2';
  function step() {
    $('cdNum').textContent = n > 0 ? n : 'ВПЕРЁД!';
    $('cdNum').classList.remove('pop'); void $('cdNum').offsetWidth; $('cdNum').classList.add('pop');
    Snd.start(); if (Snd.ok()) Snd.tone('square', n > 0 ? 660 : 990, Snd.ctx.currentTime, 0.18, 0.1, 5000, Snd.sfx);
    if (n <= 0) { setTimeout(function () { cd.classList.add('hidden'); Game.startVersus(seed, role); }, 350); return; }
    n--; setTimeout(step, 800);
  }
  step();
}
export var CMP = false;
/* интерфейс «Протокола» рисуется в пикселях макета 956×440 и масштабируется через --k */
function uiLayout() {
  var W = window.innerWidth, H = window.innerHeight, port = H > W * 1.05, st = document.documentElement.style;
  document.body.classList.toggle('port', port);
  var k = port ? clamp(W / 400, 0.8, 1.3) : clamp(Math.min(W / 956, H / 440), 0.72, 1.45);
  var probe = document.getElementById('safeProbe'), pr = probe ? getComputedStyle(probe) : null, e = pr ? { t: parseFloat(pr.paddingTop) || 0, r: parseFloat(pr.paddingRight) || 0, b: parseFloat(pr.paddingBottom) || 0, l: parseFloat(pr.paddingLeft) || 0 } : { t: 0, r: 0, b: 0, l: 0 };
  var a = (TGA && TGA.safeAreaInset) || {}, c = (TGA && TGA.contentSafeAreaInset) || {};
  var T = Math.max(e.t, (a.top || 0) + (c.top || 0)), Rr = Math.max(e.r, (a.right || 0) + (c.right || 0)), B = Math.max(e.b, (a.bottom || 0) + (c.bottom || 0)), L = Math.max(e.l, (a.left || 0) + (c.left || 0));
  st.setProperty('--k', k.toFixed(4));
  st.setProperty('--sl', (L / k + 14).toFixed(1) + 'px'); st.setProperty('--sr', (Rr / k + 14).toFixed(1) + 'px');
  st.setProperty('--st', (T / k + 12).toFixed(1) + 'px'); st.setProperty('--sb', (B / k + 12).toFixed(1) + 'px');
  st.setProperty('--slx', L + 'px'); st.setProperty('--sbx', B + 'px');
}
function layoutMode() {
  uiLayout();
  var c = IS_TOUCH || window.innerHeight < 520 || window.innerWidth < 760;
  if (c !== CMP) { CMP = c; document.body.classList.toggle('cmp', c); var ab = document.getElementById('abil'); if (ab) Array.prototype.forEach.call(ab.children, function (b) { b.innerHTML = ''; }); }
  document.body.classList.toggle('fs', !!(document.fullscreenElement || document.webkitFullscreenElement || (TGA && TGA.isFullscreen)));
}
export var TGA = null;
function tgSafe() {
  if (!TGA) return;
  var a = TGA.safeAreaInset || {}, c = TGA.contentSafeAreaInset || {}, st = document.documentElement.style;
  st.setProperty('--tgtop', ((a.top || 0) + (c.top || 0)) + 'px'); st.setProperty('--tgb', ((a.bottom || 0) + (c.bottom || 0)) + 'px');
  st.setProperty('--tgl', ((a.left || 0) + (c.left || 0)) + 'px'); st.setProperty('--tgr', ((a.right || 0) + (c.right || 0)) + 'px');
  uiLayout();
}
function tgInit() {
  var tg = window.Telegram && window.Telegram.WebApp;
  if (!tg || TGA || !tg.platform || tg.platform === 'unknown') return;
  TGA = tg; document.body.classList.add('tg');
  try { var tu = tg.initDataUnsafe && tg.initDataUnsafe.user; if (tu && tu.first_name) PROFILE.setTgName(tu.first_name); var sp = tg.initDataUnsafe && tg.initDataUnsafe.start_param; if (sp && /^[A-Za-z0-9]{5}$/.test(sp)) BOOT_ROOM = sp.toUpperCase(); } catch (e) {}
  try {
    tg.ready(); tg.expand();
    if (tg.disableVerticalSwipes) tg.disableVerticalSwipes();
    if (tg.setHeaderColor) tg.setHeaderColor('#0e0f16'); if (tg.setBackgroundColor) tg.setBackgroundColor('#0e0f16'); if (tg.setBottomBarColor) tg.setBottomBarColor('#0e0f16');
    if (tg.enableClosingConfirmation) tg.enableClosingConfirmation();
    ['safeAreaChanged', 'contentSafeAreaChanged', 'fullscreenChanged', 'viewportChanged'].forEach(function (ev) { try { tg.onEvent(ev, function () { tgSafe(); setTimeout(resize, 80); }); } catch (e) {} });
    tgSafe();
  } catch (e) {}
}
export function goFullscreen() {
  if (TGA) { try { if (TGA.isVersionAtLeast && TGA.isVersionAtLeast('8.0') && !TGA.isFullscreen) TGA.requestFullscreen(); } catch (e) {} return; }
  if (!IS_TOUCH) return;
  var d = document.documentElement, f = d.requestFullscreen || d.webkitRequestFullscreen;
  if (!f || document.fullscreenElement || document.webkitFullscreenElement) return;
  try { var p = f.call(d, { navigationUI: 'hide' }); var lock = function () { try { screen.orientation.lock('landscape').catch(function () {}); } catch (e) {} }; if (p && p.then) p.then(lock).catch(function () {}); else lock(); } catch (e) {}
}

/* исполняемый код (по порядку исходного game.js; зовёт точка сборки) */
export function init() {
Array.prototype.forEach.call(document.querySelectorAll('#roomMode .ck[data-cm]'), function (el) {
  el.addEventListener('click', function () {
    if (!NET.host || NET.mode !== 'race') return;
    var c = el.getAttribute('data-cm') === '1';
    if (c && !netCoopOk()) { lobbyStatus('Город вместе: у кого-то в комнате старая версия игры', '#ff5a5f'); return; }
    NET.coop = c; Snd.click && Snd.click(); roomBroadcast(); renderPlayers();
  });
});
document.addEventListener('visibilitychange', function () { if (!document.hidden) netWake(); });
window.addEventListener('online', netWake);
IS_TOUCH = (window.matchMedia && matchMedia('(pointer: coarse)').matches) || ('ontouchstart' in window);
if (IS_TOUCH) document.body.classList.add('touch');
BOOT_ROOM = (function () { var m = location.hash.match(/room=([A-Za-z0-9]{5})/); return m ? m[1].toUpperCase() : ''; })();
window.__tgLoaded = tgInit; setTimeout(tgInit, 0);
layoutMode();
window.addEventListener('resize', function () { layoutMode(); setTimeout(resize, 60); });
document.addEventListener('fullscreenchange', function () { layoutMode(); setTimeout(resize, 120); });
}
export function set_BOOT_ROOM(v) { return BOOT_ROOM = v; }
