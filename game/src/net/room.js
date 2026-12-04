// Этап 6.2: правила комнаты без зависимостей от игры - проверяются в node (tools/test/netroom.mjs).
//
// Трафик. Состояние машины 'rs' - почти весь трафик онлайна. Раньше оно шло во все брокеры (4 копии наверх) и каждый
// брокер возвращал его эхом (MQTT 3.1.1 не умеет «не присылать своё»): вниз 4 эха + по 4 копии от каждого друга.
// Теперь каждый игрок сообщает в join/hb/room версию сетевых правил nv и коды своих открытых брокеров bk. Если все
// в гонке на новой версии, 'rs' идёт в свою подтему (комната/id - её слушают только остальные, эха нет) и только в два
// самых быстрых брокера, открытых у всех (stateRoute). И шлём не 15 раз в секунду, а когда досчёт у друга разошёлся
// бы с машиной (drPredict повторяет досчёт NetTrack), но не реже 4 раз в секунду.
//
// Передача хоста. Хост молчит, и остальные его тоже не слышат - хостом становится первый по составу живой игрок новой
// версии (electPick). Его 'room' несёт, скольких из состава он сейчас слышит (lv), эпоху ep и место в прошлом составе rk;
// спор двух хостов решает hostBeats: кого слышит больше игроков, потом больше эпоха... Так игрок, у которого пропадала
// сеть и который успел сам себе стать хостом, вернувшись, не уводит работающую комнату (у него lv = 1).

import { hyp } from '../core/fmath.js'; // 14: быстрый корень вместо Math.hypot
export const NV = 9; // 9 - техника по всему городу, места стрелков (этап 12: поле ms и hp в mv у 'rs', 'rmh'); 8 - общий поток машин и прохожих, пассажир (9.9: 'rtf', 'rtq', 'rnp', 'rnh', 'rtw', поле ps в 'rs'); 7 - песочница (этап 8: 'rsx', 'rfo', 'rfh', поле sw в 'rs');  6 - «Город вместе» (этап 7.20: свободный город онлайн, 'rcg'/'rcev', поля cp/ci в 'rs'). Версия сетевых правил: 2 - подтемы для 'rs', два брокера, передача хоста; 3 - двоичное 'rs' (net/wire.js), подпись (net/sign.js); 4 - боты хоста в онлайн-погоне; 5 - экономные служебные room/hb (svcSlim)

/** короткий код брокера по адресу (2 знака) - у всех версий с одним списком брокеров совпадает */
export function bkCode(url) {
  let h = 7; for (let i = 0; i < url.length; i++) h = (h * 31 + url.charCodeAt(i)) >>> 0;
  return ('0' + (h % 1296).toString(36)).slice(-2);
}
/** есть ли код брокера в строке кодов (по 2 знака) */
export function bkHas(list, code) {
  if (typeof list !== 'string') return false;
  for (let i = 0; i + 1 < list.length; i += 2) if (list.substr(i, 2) === code) return true;
  return false;
}

/** хост 1 главнее хоста 2. h = { lv, ep, rk, id }: больше живых в составе (lv), потом больше эпоха, потом меньше место
 *  в прошлом составе, потом меньше id */
export function hostBeats(h1, h2) {
  const l1 = h1.lv | 0, l2 = h2.lv | 0, e1 = h1.ep | 0, e2 = h2.ep | 0, r1 = h1.rk | 0, r2 = h2.rk | 0;
  return l1 !== l2 ? l1 > l2 : e1 !== e2 ? e1 > e2 : r1 !== r2 ? r1 < r2 : String(h1.id) < String(h2.id);
}
/** сколько из состава хост сейчас слышит (с собой) */
export function liveCount(roster, me, seen, now, aliveT) {
  let n = 0; for (const x of roster) if (x.id === me || now - (seen[x.id] || -1e12) < (aliveT || 4000)) n++;
  return n;
}

/** Выборы нового хоста глазами игрока me, когда хост hostId давно молчит.
 *  roster - состав [{ id }] по порядку (хост первым); caps[id] = { nv, hh, at } - что сообщил игрок (hh - слышит ли хоста);
 *  seen[id] - когда его последний раз слышали. Ответ: 'host' - хост теперь я; 'wait' - ждать (хоста ещё кто-то слышит -
 *  отрезан я, или хостом станет другой); 'alone' - я никого не слышу (скорее пропала сеть у меня - хостом стану, только
 *  если тишина затянется); null - меня нет в составе. */
export function electPick(roster, me, hostId, caps, seen, now, o) {
  const hhT = (o && o.hhT) || 3000, aliveT = (o && o.aliveT) || 4000;
  const inR = (id) => roster.some((x) => x.id === id);
  for (const k in caps) { const C = caps[k]; if (k !== hostId && k !== me && C && C.hh && now - C.at < hhT && inR(k)) return 'wait'; }
  let others = 0, heardSome = false;
  for (const x of roster) { if (x.id === me || x.id === hostId) continue; others++; if (now - (seen[x.id] || -1e12) < aliveT) heardSome = true; }
  if (others && !heardSome) return 'alone';
  const cand = roster.filter((x) => {
    if (x.id === hostId) return false; if (x.id === me) return true;
    const C = caps[x.id]; return !!C && C.nv >= 2 && now - (seen[x.id] || -1e12) < aliveT;
  });
  if (!cand.length) return null;
  return cand[0].id === me ? 'host' : 'wait';
}

/** Новый состав у нового хоста: я первым, остальные по порядку (старый хост остаётся, пока не выпадет по тишине) */
export function rosterAfterElect(roster, me) {
  const m = roster.find((x) => x.id === me); if (!m) return roster.slice();
  return [m].concat(roster.filter((x) => x !== m));
}

/** Куда слать состояние 'rs'. conns - соединения с брокерами [{ open, code, rtt }], peers - id всех, кому оно нужно,
 *  caps[id] = { nv, bk, at }. Ответ - два самых быстрых брокера, открытых у меня и у всех (по задержке своего эха),
 *  или null - слать по-старому (в общую тему во все брокеры): кто-то на старой версии, давно не сообщал о себе,
 *  или общих брокеров меньше двух. */
export function stateRoute(conns, peers, caps, now, staleT) {
  if (!peers.length) return null;
  let cand = conns.filter((c) => c && c.open);
  for (const id of peers) {
    const C = caps[id]; if (!C || !(C.nv >= 2) || now - C.at > (staleT || 5000)) return null;
    cand = cand.filter((q) => bkHas(C.bk, q.code));
  }
  if (cand.length < 2) return null;
  cand.sort((a, b) => (a.rtt == null ? 9e3 : a.rtt) - (b.rtt == null ? 9e3 : b.rtt));
  return cand.slice(0, 2);
}

/** Этап 6.3: можно ли слать состояние двоичным (net/wire.js) - все, кому оно нужно, новой версии (nv >= 3) и недавно о себе
 *  сообщали. Иначе - JSON (версия 6.2 слушает подтемы, но двоичное не поймёт). */
export function stateBin(peers, caps, now, staleT) {
  if (!peers.length) return false;
  for (const id of peers) { const C = caps[id]; if (!C || !(C.nv >= 3) || now - C.at > (staleT || 5000)) return false; }
  return true;
}
/** Этап 6.3: в составе этот игрок подписывает сообщения (хост проверил его подпись) */
export function rosterKeyed(roster, id) { for (let i = 0; i < roster.length; i++) if (roster[i].id === id) return !!roster[i].kk; return false; }
/** Этап 6.3: принимать ли от f состав как от нового хоста (смена хоста). Только от игрока из моего состава: чужой, узнавший
 *  код комнаты, иначе уводил бы комнату одним сообщением с большим lv. Подпись проверяется раньше (если f подписывает).
 *  Состава у меня нет (вхожу заново после потери хоста) - как при первом входе. */
export function hostMoveOk(roster, f) { return !roster.length || roster.some((x) => x.id === f); }

const wrap = (d) => { while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };
/** Как вектор скорости и курс поворачиваются между двумя отправленными снимками L -> P за h с (как turnRate/yawRate в NetTrack) */
export function drRates(L, P, h) {
  if (!L || !(h > 0.02)) return { q: 0, w: 0 };
  const w = Math.max(-3, Math.min(3, wrap(P.a - L.a) / h));
  let q = 0;
  if (hyp(L.vx, L.vz) > 2 && hyp(P.vx, P.vz) > 2) q = Math.max(-3, Math.min(3, wrap(Math.atan2(P.vx, P.vz) - Math.atan2(L.vx, L.vz)) / h));
  return { q, w };
}
/** Досчёт, как его сделает друг: от снимка L { x, z, vx, vz, a, q, w } через h с - по дуге (точный интеграл, как в NetTrack) */
export function drPredict(L, h) {
  let x, z, vx = L.vx, vz = L.vz; const q = L.q || 0;
  if (Math.abs(q) > 1e-3) {
    const c = Math.cos(q * h), sn = Math.sin(q * h);
    vx = L.vx * c + L.vz * sn; vz = -L.vx * sn + L.vz * c;
    x = L.x + (L.vx * sn + L.vz * (1 - c)) / q; z = L.z + (L.vz * sn - L.vx * (1 - c)) / q;
  } else { x = L.x + L.vx * h; z = L.z + L.vz * h; }
  return { x, z, vx, vz, a: wrap(L.a + (L.w || 0) * h) };
}
/** Пороги отправки: место, скорость, курс, высота, руль, не реже чем раз в max с */
export const DR = { pos: 0.2, vel: 1.5, ang: 0.05, y: 0.25, st: 0.4, max: 0.25 }; // подобраны на путях из игры (tracerec.py + nettrace.mjs): ошибка та же, снимков на 35-50% меньше
/** Пора ли слать: досчёт друга от L разошёлся с машиной C { x, z, vx, vz, a, y, st } через h с */
export function drDue(L, C, h) {
  if (!L || h >= DR.max || h < 0) return true;
  if (Math.abs(C.st - L.st) > DR.st || Math.abs(C.y - L.y) > DR.y) return true;
  const P = drPredict(L, h);
  return hyp(P.x - C.x, P.z - C.z) > DR.pos || hyp(P.vx - C.vx, P.vz - C.vz) > DR.vel || Math.abs(wrap(P.a - C.a)) > DR.ang;
}

/** Этап 7.8: экономные служебные сообщения (room, hb). Можно, если все остальные в комнате - версии 5+ и недавно о себе
 *  сообщали: тогда room/hb идут в два общих брокера (stateRoute), каждое 4-е - во все (замер задержки и «живости» остальных),
 *  hb - раз в 2 с, room в гонке - раз в 4 с. Со старой версией в комнате - как раньше (все брокеры, hb раз в секунду). */
export const SVC = { nv: 5, staleT: 8000, probe: 4, hbEvery: 2, roomRace: 4, hhT: 5000 };
export function svcSlim(peers, caps, now) {
  if (!peers.length) return false;
  for (const id of peers) { const C = caps[id]; if (!C || !(C.nv >= SVC.nv) || now - C.at > SVC.staleT) return false; }
  return true;
}
/** Номер служебного сообщения n (с 1) идёт во все брокеры? Первое и каждое SVC.probe-е - да. */
export function svcProbe(n) { return n % SVC.probe === 1; }
