// онлайн: брокеры MQTT, отправка/приём, подпись, возврат после перезапуска
// Этап 13: перенесено из game.js без изменений логики (tools/modules/split.mjs). Описание системы - docs/modules/.
import { svcSlim, svcProbe, stateRoute, SVC, stateBin, rosterKeyed, NV } from '../../net/room.js';
import { signJson, tagBin, checkBin, checkJson, ekNew, hmacKey, kWrap, kUnwrap, b64, b64d } from '../../net/sign.js';
import { RS_BIN, rsEncode, rsDecode } from '../../net/wire.js';
import { MAPID } from '../boot/pre.js';
import { $ } from '../state.js';
import { afterRoster, chanStatus, hostJoin, netReset, onNet, roomBroadcast, roomUpdate, startChannels, startTimers } from './lobby.js';
import { setLobbyMode, showLobby } from '../ui/input.js';
import { rwGroundH } from '../world/rwgraph.js';
import { RACE } from '../core/race.js';
import { UI } from '../play/citycops.js';

export var NET;
/* ================= ОНЛАЙН: ГЕГИЧ ПРОТИВ ОХРАНЫ ================= */
export var RAND = Math.random;
export function rndS(a, b) { return a + RAND() * (b - a); }
export function seededRand(seed) { var s = seed >>> 0; return function () { s += 0x6D2B79F5; var t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export var VS = null;            // активный матч
export var VS_LIMIT = 150, VS_START_GAP = 15;
export var ICE = { iceServers: [
  { urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun1.l.google.com:19302' }, { urls: 'stun:stun.cloudflare.com:3478' },
  { urls: 'turn:openrelay.metered.ca:80', username: 'openrelayproject', credential: 'openrelayproject' },
  { urls: 'turn:openrelay.metered.ca:443?transport=tcp', username: 'openrelayproject', credential: 'openrelayproject' }
] };
// резервные каналы связи: публичные MQTT-брокеры по WSS (работают через любой NAT и мобильный интернет)
// этап 6.1: без китайского broker-cn.emqx.io - сообщения идут по всем брокерам сразу, лишний только добавлял трафика (старые версии шлют и туда, но остальные четыре у нас общие)
export var BROKERS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt', 'wss://mqtt.eclipseprojects.io:443/mqtt'];
/* этап 6.2: версия сетевых правил - игрок сообщает её в join/hb/room. 2: состояние 'rs' идёт в свою подтему (комната/id)
   и только в два самых быстрых брокера, общих со всеми в гонке; передача хоста. Старые версии слушают только общую тему -
   пока в гонке есть кто-то без nv >= 2, 'rs' идёт по-старому: в общую тему во все брокеры. */
export function bkMine() { var s = ''; NET.mq.forEach(function (c) { if (c && c.open) s += c.code; }); return s; } // NV, bkCode, bkHas - net/room.js
var CODE_ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export function genCode() { var s = ''; for (var i = 0; i < 5; i++) s += CODE_ABC[Math.floor(Math.random() * CODE_ABC.length)]; return s; }
var LOBBY_COL = { '#9be564': '#7ee08a', '#ff5a5f': '#ff6b5e', '#ff8c42': '#ffb067', '#ffd23f': '#FFD400' };
export function lobbyStatus(t, col) { var e = $('lobbyStatus'); e.textContent = t; e.style.color = LOBBY_COL[col] || '#c9c3b4'; }
export function roleName(r) { return NET.mode === 'race' ? (r === 'gegich' ? 'ЖИГА' : 'ПОЛИЦИЯ') : (r === 'gegich' ? 'ГЕГИЧ' : 'ОХРАНА'); }
export function otherRole(r) { return r === 'gegich' ? 'guard' : 'gegich'; }
export function topicName() { return (MAPID === 'spb' ? 'gegichpr/spb1/' : 'gegichpr/v2/') + NET.code; }
export function netPeerId() { return (MAPID === 'spb' ? 'gegich-ps-' : 'gegich-pr-') + NET.code; } // другая карта - другие комнаты: старая версия не зайдёт в новую

/* --- мини-клиент MQTT 3.1.1 поверх WebSocket --- */
export function MqttWS(url, onMsg, onOpen, onClose) {
  var self = this, ws, buf = new Uint8Array(0), pid = 1, ping = null, te = new TextEncoder(), td = new TextDecoder();
  self.open = false; self.dead = false; self.url = url; self.lastRx = 0; self.lastTx = 0; // этап 6.1: для поиска «тихо умершего» соединения
  function str(s) { var b = te.encode(s), o = new Uint8Array(2 + b.length); o[0] = b.length >> 8; o[1] = b.length & 255; o.set(b, 2); return o; }
  function vlen(n) { var a = []; do { var d = n % 128; n = Math.floor(n / 128); if (n > 0) d |= 128; a.push(d); } while (n > 0); return a; }
  function pkt(type, parts) { var len = 0; parts.forEach(function (p) { len += p.length; }); var h = [type].concat(vlen(len)), o = new Uint8Array(h.length + len), off = h.length; o.set(h, 0); parts.forEach(function (p) { o.set(p, off); off += p.length; }); return o; }
  self.sub = function (topic) { try { ws.send(pkt(0x82, [new Uint8Array([pid >> 8, pid & 255]), str(topic), new Uint8Array([0])])); pid++; } catch (e) {} };
  self.subs = {}; self.subOnce = function (topic) { if (self.subs[topic]) return; self.subs[topic] = 1; self.sub(topic); }; // этап 6.2: подтемы игроков
  self.pub = function (topic, s) { if (!self.open) return; self.lastTx = performance.now(); try { ws.send(pkt(0x30, [str(topic), typeof s === 'string' ? te.encode(s) : s])); } catch (e) {} }; // этап 6.3: s - строка или байты
  self.kill = function () { try { ws.close(); } catch (e) {} fail(); }; // оборвать и переподключиться (onClose)
  self.close = function () { self.dead = true; self.open = false; clearInterval(ping); try { ws.send(new Uint8Array([0xE0, 0])); ws.close(); } catch (e) {} };
  function handle(type, flags, body) {
    if (type === 2) { if (body[1] !== 0) { fail(); return; } self.open = true; self.lastRx = performance.now(); ping = setInterval(function () { try { ws.send(new Uint8Array([0xC0, 0])); } catch (e) {} }, 20000); if (onOpen) onOpen(self); }
    else if (type === 3) { var tl = (body[0] << 8) | body[1], off = 2 + tl; if (((flags >> 1) & 3) > 0) off += 2; var pl = body.subarray(off); onMsg(td.decode(body.subarray(2, 2 + tl)), pl.length && (pl[0] & 0xFE) === RS_BIN ? pl.slice() : td.decode(pl)); } // этап 6.3: двоичное состояние - байтами
  }
  function parse() {
    while (buf.length >= 2) {
      var mult = 1, len = 0, i = 1, b;
      do { if (i >= buf.length) return; b = buf[i++]; len += (b & 127) * mult; mult *= 128; } while (b & 128);
      if (buf.length < i + len) return;
      handle(buf[0] >> 4, buf[0] & 15, buf.subarray(i, i + len));
      buf = buf.slice(i + len);
    }
  }
  function fail() { if (self.dead) return; self.dead = true; self.open = false; clearInterval(ping); if (onClose) onClose(self); }
  try { ws = new WebSocket(url, ['mqtt']); } catch (e) { setTimeout(fail, 0); return; }
  ws.binaryType = 'arraybuffer';
  ws.onopen = function () { ws.send(pkt(0x10, [str('MQTT'), new Uint8Array([4, 2, 0, 30]), str('gp' + Math.random().toString(36).slice(2, 12))])); };
  ws.onmessage = function (ev) { self.lastRx = performance.now(); var d = new Uint8Array(ev.data), nb = new Uint8Array(buf.length + d.length); nb.set(buf); nb.set(d, buf.length); buf = nb; parse(); };
  ws.onclose = fail; ws.onerror = fail;
  setTimeout(function () { if (!self.open) { try { ws.close(); } catch (e) {} fail(); } }, 9000);
}

/* --- общая отправка/приём: комната до 5 игроков, все каналы сразу, отсев дублей --- */
export function netMax() { return NET.mode === 'race' ? 5 : 2; }
export function netNick() { var n = ''; try { n = localStorage.getItem('gegich_nick') || ''; } catch (e) {} return n || ('Игрок ' + (10 + Math.floor(Math.random() * 89))); }
export function escH(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
/* этап 6.3: есть ключ комнаты - каждое сообщение уходит с подписью (поле g, net/sign.js; старые версии его не читают) */
function netWire(env) { var s = JSON.stringify(env); return NET.mac ? signJson(NET.mac, s) : s; }
export function netSend(m, T) { // T - в какие брокеры (этап 7.8: экономные room/hb); без него - во все открытые
  var s = netWire({ f: NET.id, s: ++NET.seq, m: m });
  if (m.t !== 'rs') NET.sentAt[NET.seq] = performance.now(); // этап 6.2: по своему эху - задержка каждого брокера
  T = T || NET.mq;
  for (var i = 0; i < T.length; i++) if (T[i] && T[i].open) T[i].pub(topicName(), s);
  netSendP2P(s);
}
/* этап 7.8: служебные room/hb - основная часть трафика после 6.3 (уходили во все 4 брокера и возвращались эхом каждому).
   Если все остальные в комнате - версии 5+ (svcSlim), room/hb идут в два общих брокера, как состояние машины, а каждое 4-е -
   во все (по эху меряется задержка всех брокеров, «тихую смерть» соединения по-прежнему видно); hb - раз в 2 с, room в
   гонке - раз в 4 с (хоста и так слышно по его машине). Со старой версией в комнате - как раньше. */
export function netPeerIds() { return NET.roster.filter(function (x) { return x.id !== NET.id; }).map(function (x) { return x.id; }); }
export function netSlim(now) { return NET.mq.length >= 2 && svcSlim(netPeerIds(), NET.caps, now || performance.now()); }
export function netSendSvc(m) {
  var now = performance.now(), T = null;
  if (netSlim(now)) { NET.svcN = (NET.svcN || 0) + 1; if (!svcProbe(NET.svcN)) T = stateRoute(NET.mq, netPeerIds(), NET.caps, now, SVC.staleT); NET.svcR = T ? 2 : 4; }
  else NET.svcR = 0;
  netSend(m, T);
}
function netSendP2P(s) {
  if (NET.conn && NET.conn.open) { try { NET.conn.send(s); } catch (e) {} }
  NET.conns.forEach(function (c) { if (c.open) { try { c.send(s); } catch (e) {} } });
  if (NET.bc) { try { NET.bc.postMessage(s); } catch (e) {} }
}
/* этап 6.2: состояние машины 'rs' (до 15 раз в секунду) - самая большая часть трафика. Раньше уходило во все брокеры
   и возвращалось эхом от каждого: 4 копии наверх и 4 эха + 4 копии от каждого друга вниз. Теперь, если все в гонке
   на новой версии, - в свою подтему (её слушают только остальные, эха нет) и только в два самых быстрых брокера из тех,
   что открыты у всех; иначе - как раньше. */
export function netStatePeers() { return RACE.list.filter(function (c) { return c.remote && !c.gone && !c.nbot; }).map(function (c) { return c.id; }); } // боты - не получатели
export function netStateRoute(ids) {
  if (NET.mq.length < 2 || !RACE.active || RACE.solo) return null;
  var now = performance.now(); return stateRoute(NET.mq, ids, NET.caps, now, netSlim(now) ? SVC.staleT : 5000); // этап 7.8: hb реже - свежесть дольше
}
/* этап 6.3: если все в гонке - новой версии, состояние в подтеме идёт двоичным (net/wire.js): ~35-40 байт с подписью вместо
   ~150-230 JSON. С версией 6.2 в гонке - JSON в подтеме, со старыми - JSON в общей теме (как раньше). Запасные каналы
   (PeerJS, BroadcastChannel) - всегда JSON. NET.stR: 3 - двоичное в подтеме, 2 - JSON в подтеме, 0 - общая тема. */
export function netSendState(m, as) { // as - id бота хоста (этап 6.5): отдельный отправитель со своими номерами и своей подтемой
  var f = as || NET.id, seq = as ? (NET.bseq[as] = (NET.bseq[as] || 0) + 1) : ++NET.seq, ids = netStatePeers(), T = netStateRoute(ids), i, s = null, b = null, tp = topicName() + '/' + f;
  if (T && stateBin(ids, NET.caps, performance.now())) b = rsEncode(seq, m, NET.mac ? function (u) { return tagBin(NET.mac, f, u); } : null);
  if (b) { for (i = 0; i < T.length; i++) T[i].pub(tp, b); NET.stR = 3; NET.stB = b.length; }
  else {
    s = netWire({ f: f, s: seq, m: m });
    if (T) { for (i = 0; i < T.length; i++) T[i].pub(tp, s); NET.stR = 2; }
    else { for (i = 0; i < NET.mq.length; i++) if (NET.mq[i] && NET.mq[i].open) NET.mq[i].pub(topicName(), s); NET.stR = 0; }
    NET.stB = s.length;
  }
  if ((NET.conn && NET.conn.open) || NET.bc || NET.conns.some(function (c) { return c.open; })) netSendP2P(s || netWire({ f: f, s: seq, m: m }));
}
/* подписаться на подтемы всех из состава (на одном брокере или на всех) */
export function netSubPeers(c) {
  var ids = NET.roster.map(function (x) { return x.id; }).concat((NET.raceBots || []).map(function (x) { return x.id; })).filter(function (id) { return id && id !== NET.id; }); // этап 6.5: и подтемы ботов
  (c ? [c] : NET.mq).forEach(function (q) { if (q && q.open) ids.forEach(function (id) { q.subOnce(topicName() + '/' + id); }); });
}
export function netRecv(s, fromConn, mq, topic) {
  var p, raw = null, bin = null;
  if (typeof s === 'string') { raw = s; try { p = JSON.parse(s); } catch (e) { return; } }
  else if (s instanceof Uint8Array) { // этап 6.3: двоичное состояние из подтемы игрока - id отправителя в подтеме
    var pre = topicName() + '/', f0 = typeof topic === 'string' && topic.indexOf(pre) === 0 ? topic.slice(pre.length) : '';
    if (!/^[a-z0-9]{1,16}$/.test(f0)) return;
    var dc = rsDecode(s); if (!dc) return; p = { f: f0, s: dc.s, m: dc.m }; bin = s;
  } else p = s;
  if (!p || !p.m || typeof p.m !== 'object' || typeof p.f !== 'string') return;
  if (p.f === NET.id) { var t0 = mq && NET.sentAt[p.s]; if (t0) { var rt = performance.now() - t0; mq.rtt = mq.rtt == null ? rt : mq.rtt * 0.8 + rt * 0.2; } return; } // этап 6.2: своё эхо - задержка брокера
  var L = NET.last[p.f] || (NET.last[p.f] = { seen: {}, max: 0, st: 0 });
  if (L.seen[p.s]) return;
  /* этап 6.3: подпись. true - верна; null - у меня нет ключа комнаты или отправитель не подписывает (старая версия) - как раньше;
     false - отправитель подписывает (kk в составе), а подписи нет или она неверна: подделка. В seen попадает только принятое -
     поддельное сообщение не «съест» номер настоящего. */
  var au = netAuth(p.f, raw, bin);
  if (au === false) { NET.bad++; return; }
  if (au && L.max - p.s > 600) return; // подписанное, но давно устаревшее - повтор записанного
  L.seen[p.s] = 1;
  if (p.s > L.max) { L.max = p.s; if (p.s % 200 === 0) for (var k in L.seen) if (k < p.s - 600) delete L.seen[k]; }
  if (au) { NET.authN++; netKeyedNow(p.f); }
  if (fromConn && NET.host && raw) NET.conns.forEach(function (c) { if (c !== fromConn && c.open) { try { c.send(raw); } catch (e) {} } });
  var m = p.m;
  if ((m.t === 's' || m.t === 'rs') && p.s < (L.st[m.t] || 0)) return; if (typeof L.st !== 'object') L.st = {}; L.st[m.t] = p.s;
  if (m.to && m.to !== NET.id && !netMyBot(m.to)) return; // этап 6.5: кетчуп, ЭМИ, выстрел - моему боту
  m._f = p.f;
  var now = performance.now();
  NET.seen[p.f] = now;
  if (m.nv) NET.caps[p.f] = { nv: m.nv, bk: typeof m.bk === 'string' ? m.bk : '', hh: m.hh, at: now };
  if (typeof m.ek === 'string' && m.ek.length < 100 && m.t !== 'room' && NET.ekOf[p.f] !== m.ek) { NET.ekOf[p.f] = m.ek; delete NET.kwBusy[p.f]; } // этап 6.3: открытая половина ECDH игрока без ключа комнаты
  if (NET.peers[p.f] && m.t !== 'join') NET.peers[p.f].heard = now; // этап 6.2: «стучится» снова и снова, но не принимает состав (старая версия после смены хоста) - не держим
  if (p.f === NET.hostId) NET.hostHeard = now;
  if (m.t === 'join') { if (NET.host) { hostJoin(p.f, m); netWrapFor(p.f); } return; }
  if (m.t === 'room') { roomUpdate(p.f, m); return; }
  if (m.t === 'full') { if (!NET.inRoom) lobbyStatus('Комната заполнена: максимум ' + m.max + ' игроков', '#ff5a5f'); return; }
  if (m.t === 'hb') { if (NET.host) netWrapFor(p.f); return; }
  onNet(m);
}
/* этап 6.3: подпись сообщений комнаты (net/sign.js). Ключ комнаты K делает хост; игрок без ключа шлёт в join/hb открытую
   половину ECDH (ek), хост отвечает в 'room' ключом, зашифрованным для него (kw[id]); проверив его подпись, хост ставит ему
   в составе kk = 1 - дальше от него принимается только подписанное. У кого нет WebCrypto (небезопасная страница) - всё как раньше. */
function netSubtle() { try { return window.crypto && window.crypto.subtle && window.isSecureContext !== false ? window.crypto.subtle : null; } catch (e) { return null; } }
function netAuth(f, raw, bin) {
  if (!NET.mac) return null; // у меня ключа нет - принимаю всё, как раньше
  var good = bin ? ((bin[0] & 1) ? checkBin(NET.mac, f, bin) : false) : (raw ? checkJson(NET.mac, raw) : null);
  if (good) return true;
  return rosterKeyed(NET.roster, NET.botBy[f] || f) ? false : null; // этап 6.5: бот подписывает ключом своего хоста
}
export function netHi(m) { if (!NET.mac && NET.ekp && (m.t === 'join' || NET.hkh)) m.ek = NET.ekp.pub; return m; } // join/hb: пока нет ключа комнаты - своя открытая половина (в hb - если у хоста ключ есть: kh в 'room')
export function netKeysInit(host) {
  var S = netSubtle(); if (!S) return;
  if (host && !NET.K) { NET.K = window.crypto.getRandomValues(new Uint8Array(32)); NET.mac = hmacKey(NET.K); }
  var gen = NET.gen;
  ekNew(S).then(function (e) { if (NET.gen !== gen) return; NET.ekp = e; if (NET.host) NET.roster.forEach(function (x) { netWrapFor(x.id); }); }, function () {});
}
export function netWrapFor(f) { // хост: ключ комнаты для игрока f
  if (!NET.host || !NET.K || !NET.ekp || f === NET.id || NET.kw[f] || NET.kwBusy[f] || !NET.ekOf[f] || rosterKeyed(NET.roster, f) || !NET.roster.some(function (x) { return x.id === f; })) return;
  var S = netSubtle(); if (!S) return;
  var gen = NET.gen, ek = NET.ekOf[f]; NET.kwBusy[f] = 1;
  kWrap(S, function (u) { return window.crypto.getRandomValues(u); }, NET.ekp.priv, ek, NET.code, f, NET.K).then(function (w) {
    if (NET.gen !== gen) return; delete NET.kwBusy[f]; if (NET.ekOf[f] !== ek) return; NET.kw[f] = w; roomBroadcast();
  }, function () { if (NET.gen === gen && NET.ekOf[f] === ek) NET.kwBusy[f] = 2; }); // мусор вместо ключа - не повторяем, пока не пришлёт другой
}
export function netKw() { // хост: ключ для тех, у кого его ещё нет
  if (!NET.K || !NET.ekp) return null; var o = null;
  NET.roster.forEach(function (x) { if (!x.kk && NET.kw[x.id]) (o || (o = {}))[x.id] = NET.kw[x.id]; });
  return o;
}
export function netUnwrap(hostPub, w) { // игрок: достать ключ комнаты из 'room'
  var S = netSubtle(), now = performance.now(); if (!S || !NET.ekp || NET.mac || now - NET.unwr < 3000) return;
  NET.unwr = now; var gen = NET.gen;
  kUnwrap(S, NET.ekp.priv, hostPub, NET.code, NET.id, w).then(function (K) {
    if (NET.gen !== gen || NET.mac || K.length !== 32) return;
    NET.K = K; NET.mac = hmacKey(K); NET.unwr = 0;
    if (NET.inRoom && !NET.host) netSend({ t: 'hb', nv: NV, bk: bkMine(), hh: performance.now() - NET.hostHeard < 3000 ? 1 : 0 }); // сразу подписанное - хост отметит в составе
  }, function () {});
}
function netKeyedNow(f) { // хост: подпись игрока верна - в составе kk
  if (!NET.host) return; var e = NET.roster.filter(function (x) { return x.id === f; })[0];
  if (!e || e.kk) return; e.kk = 1; delete NET.kw[f]; setTimeout(roomBroadcast, 0);
}
/* этап 6.4: возврат в гонку после перезапуска. Telegram на iPhone выгружает тяжёлую страницу в фоне и открывает её заново -
   раньше игрок выпадал из гонки (Жига - гонка кончалась у всех). Теперь раз в секунду (и при уходе в фон) комната, свой id, ключ
   комнаты, номер сообщений и своя машина сохраняются; игра открылась в течение 30 с - тот же игрок возвращается в ту же гонку
   (остальные ждут его 16 с, как при обрыве сети) или в лобби комнаты. Сетевые сообщения те же - работает и со старыми версиями. */
var RJ_KEY = 'gegich_rj';
export function netSessSave() {
  if (!NET.code || !(NET.inRoom || NET.host) || !NET.id || !NET.timers.length) return; // комната работает (её таймеры идут; вышли - netReset их снял)
  var o = { v: 1, at: Date.now(), code: NET.code, id: NET.id, nick: NET.nick, host: !!NET.host, hostId: NET.hostId, ep: NET.ep, rk: NET.rk, hrk: NET.hrk, hlv: NET.hlv,
    mode: NET.mode, roster: NET.roster, seq: NET.seq, K: NET.K ? b64(NET.K) : null, race: null, coop: NET.coop ? 1 : 0 };
  var R = RACE;
  if (R.active && !R.solo && !R.ended && R.netRoster && R.me) {
    var m = R.me;
    o.race = { seed: R.seed, roster: R.netRoster, t: R.t, pk: R.pk, pkPtr: R.pkPtr, ar: R.ar, tk: R.tasksDone || 0,
      me: { x: m.x, z: m.z, y: m.y, a: m.a, hp: m.hp, foot: !!m.foot, pv: m.pv || null },
      bots: R.list.filter(function (c) { return c.nbot; }).map(function (c) { return { id: c.id, by: c.by, x: c.x, z: c.z, a: c.a, hp: c.hp }; }), bseq: NET.bseq }; // этап 6.5
    if (R.coop) { o.race.coop = 1; o.race.earn = Math.round(R.earn || 0); } // этап 7.20: «Город вместе» - выручка смены
  }
  try { localStorage.setItem(RJ_KEY, JSON.stringify(o)); } catch (e) {}
}
export function netSessLoad() {
  try { var o = JSON.parse(localStorage.getItem(RJ_KEY) || 'null'), dt = o ? Date.now() - o.at : 1e9; return o && o.v === 1 && dt < 30000 && dt > -5000 && /^[A-Z0-9]{5}$/.test(o.code) && typeof o.id === 'string' ? o : null; } catch (e) { return null; }
}
export function netSessClear() { try { localStorage.removeItem(RJ_KEY); } catch (e) {} }
export function raceRejoin(rj) {
  netReset();
  NET.id = rj.id; NET.code = rj.code; NET.nick = rj.nick || netNick(); NET.host = !!rj.host; NET.hostId = rj.host ? null : rj.hostId;
  NET.seq = (rj.seq | 0) + 2000; // всё, что ушло после последнего сохранения, - позади: у друзей номера идут дальше
  NET.ep = rj.ep | 0; NET.rk = rj.rk | 0; NET.hrk = rj.hrk | 0; NET.hlv = rj.hlv | 0;
  NET.roster = Array.isArray(rj.roster) ? rj.roster : []; NET.inRoom = !NET.host; NET.hostHeard = performance.now();
  var now = performance.now(); NET.peers = {}; if (NET.host) NET.roster.forEach(function (x) { if (x.id !== NET.id) NET.peers[x.id] = { heard: now }; });
  var K = rj.K ? b64d(rj.K) : null; if (K && K.length === 32) { NET.K = K; NET.mac = hmacKey(K); }
  netKeysInit(false); // своя пара ECDH - новая (хосту - раздавать ключ вошедшим)
  NET.coop = !!rj.coop; setLobbyMode(rj.mode || 'race'); showLobby(); $('lobbyMain').classList.add('hidden'); $('lobbyRoom').classList.remove('hidden'); $('roomCode').textContent = NET.code;
  afterRoster(); startChannels(); startTimers(); chanStatus();
  NET.rejoins = (NET.rejoins || 0) + 1; NET.rjT = performance.now();
  var g = rj.race;
  if (!g || !Array.isArray(g.roster) || !g.roster.some(function (x) { return x.id === NET.id; })) { lobbyStatus('Вернулся в комнату ' + NET.code, '#9be564'); return; }
  ['lobby', 'vsOver', 'menu', 'over', 'garage', 'tasks', 'rally', 'settings', 'benchRes'].forEach(function (id) { $(id).classList.add('hidden'); }); UI.garage = false;
  var gb = {}; (g.bots || []).forEach(function (b) { gb[b.id] = b; }); // этап 6.5: боты - у кого какой (хозяин мог смениться)
  var roster = g.roster.map(function (x) { return x.bot && gb[x.id] ? Object.assign({}, x, { by: gb[x.id].by }) : x; });
  NET.raceBots = roster.filter(function (x) { return x.bot; }); NET.botBy = {}; NET.raceBots.forEach(function (x) { NET.botBy[x.id] = x.by; });
  for (var bq in (g.bseq || {})) NET.bseq[bq] = (g.bseq[bq] | 0) + 2000;
  netSubPeers();
  if (g.coop) { RACE.nextMode = 'city'; RACE.nextCoop = true; } // этап 7.20
  RACE.start(g.seed, roster, false);
  var R = RACE, m = R.me, s0 = g.me || {}, lag = Math.min(30, Math.max(0, (Date.now() - rj.at) / 1000));
  R.t = Math.max(0, +g.t || 0) + lag;
  if (R.role === 'gegich') { R.pk = g.pk | 0; R.pkPtr = g.pkPtr | 0; R.ar = Math.min(1, Math.max(0, +g.ar || 0)); R.tasksDone = g.tk | 0; } // Жига сама считает заказы и задержание
  if (R.coop) R.earn = Math.max(0, +g.earn || 0); // этап 7.20
  var px = s0.foot && s0.pv ? s0.pv[0] : s0.x, pz = s0.foot && s0.pv ? s0.pv[1] : s0.z;
  if (isFinite(px) && isFinite(pz)) { m.x = px; m.z = pz; m.a = isFinite(s0.a) ? s0.a : m.a; m.y = rwGroundH(m.x, m.z, (s0.y || 0) + 1); m.vx = m.vz = 0; m.vF = 0; if (isFinite(s0.hp)) m.hp = Math.max(5, s0.hp); }
  R.list.forEach(function (c) { var b = gb[c.id]; if (c.bot && c.nbot && b && isFinite(b.x)) { c.x = b.x; c.z = b.z; c.a = b.a; c.y = rwGroundH(c.x, c.z, 2); if (isFinite(b.hp)) c.hp = Math.max(5, b.hp); } }); // свои боты - на места
  R.camA = m.a; R.camPos = null; R.frozen = false;
  R.toast('ВЕРНУЛСЯ В ГОНКУ', '#12A150', 'b');
  try { R.send(); } catch (e) {}
}
export function netChannels() { var n = 0; NET.mq.forEach(function (c) { if (c.open) n++; }); if ((NET.conn && NET.conn.open) || NET.conns.some(function (c) { return c.open; })) n++; if (NET.bc) n++; return n; }
function netMyBot(id) { var c = RACE.active && RACE.byId[id]; return !!(c && c.bot && c.nbot); }

/* исполняемый код (по порядку исходного game.js; зовёт точка сборки) */
export function init() {
NET = { mode: 'run', conns: [], roster: [], peers: {}, inRoom: false, hostId: null, hostHeard: 0, nick: '', peer: null, conn: null, host: false, role: 'gegich', connected: false, bc: null, mq: [], id: '', seq: 0, last: {}, peerFrom: null, heard: 0, timers: [],
  seen: {}, caps: {}, sentAt: {}, ep: 0, rk: 0, hrk: 0, hlv: 0, // этап 6.2: кого когда слышали, что умеют (nv, брокеры), когда что отправили (задержка брокеров по эху), эпоха хоста
  K: null, mac: null, ekp: null, ekOf: {}, kw: {}, kwBusy: {}, unwr: 0, bad: 0, authN: 0, // этап 6.3
  bots: (function () { try { return Math.min(2, Math.max(0, +localStorage.getItem('gegich_bots') || 0)); } catch (e) { return 0; } })(), roomBots: 0, raceBots: [], botBy: {}, bseq: {} }; // этап 6.5: боты-полицейские хоста в онлайн-погоне: ключ комнаты и его HMAC, своя пара ECDH, открытые половины игроков, ключ для них (у хоста); отброшено/проверено
(function () { var m = location.hash.match(/broker=([^&]+)/); if (m) BROKERS = decodeURIComponent(m[1]).split('|'); })(); // для тестов: свой брокер или несколько через |
document.addEventListener('visibilitychange', function () { if (document.hidden) netSessSave(); });
window.addEventListener('pagehide', function () { netSessSave(); });
}
export function set_VS(v) { return VS = v; }
export function set_RAND(v) { return RAND = v; }
