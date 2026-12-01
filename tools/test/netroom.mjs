// Этап 6.2: правила комнаты без браузера. node tools/test/netroom.mjs
// Коды брокеров, выбор двух брокеров для состояния, выборы нового хоста и спор хостов, досчёт отправителя = досчёт друга.
import { NV, bkCode, bkHas, hostBeats, liveCount, electPick, rosterAfterElect, stateRoute, drRates, drPredict, drDue, DR, svcSlim, svcProbe, SVC } from '../../game/src/net/room.js';
import { NetTrack } from '../../game/src/net/interp.js';

let fails = 0, n = 0;
const ok = (c, msg) => { n++; if (!c) { fails++; console.log('FAIL', msg); } else console.log('  ok', msg); };

// коды брокеров
const BR = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt', 'wss://mqtt.eclipseprojects.io:443/mqtt'];
const codes = BR.map(bkCode);
ok(codes.every((c) => /^[0-9a-z]{2}$/.test(c)) && new Set(codes).size === 4, `коды брокеров - по 2 знака и разные (${codes.join(' ')})`);
ok(bkCode(BR[0]) === codes[0], 'код брокера не меняется');
ok(bkHas(codes.join(''), codes[2]) && !bkHas(codes.slice(0, 2).join(''), codes[2]) && !bkHas(undefined, codes[0]), 'есть ли брокер в списке');
ok(!bkHas('a' + codes[1], codes[1].slice(1) + 'x'), 'коды сравниваются по парам, без сдвига');

// спор хостов
const H = (lv, ep, rk, id) => ({ lv, ep, rk, id });
ok(hostBeats(H(2, 0, 0, 'a'), H(1, 3, 0, 'b')) && !hostBeats(H(1, 3, 0, 'b'), H(2, 0, 0, 'a')), 'кого слышит больше игроков - главнее (вернувшийся «сам себе хост» не уводит комнату)');
ok(hostBeats(H(3, 1, 5, 'z'), H(3, 0, 0, 'a')) && !hostBeats(H(3, 0, 0, 'a'), H(3, 1, 5, 'z')), 'поровну - больше эпоха');
ok(hostBeats(H(3, 1, 1, 'z'), H(3, 1, 2, 'a')) && !hostBeats(H(3, 1, 2, 'a'), H(3, 1, 1, 'z')), 'та же эпоха - кто был раньше в составе');
ok(hostBeats(H(3, 1, 1, 'a'), H(3, 1, 1, 'b')) && !hostBeats(H(3, 1, 1, 'b'), H(3, 1, 1, 'a')), 'всё равно - меньший id');
ok(hostBeats(H(2, 1, 1, 'b'), { id: 'a' }) && !hostBeats({ id: 'a' }, H(2, 1, 1, 'b')), 'хост старой версии (без lv и ep) уступает новому, но сам не уводит');

// выборы
const now = 100000, R3 = [{ id: 'A' }, { id: 'B' }, { id: 'C' }];
const caps3 = { B: { nv: 2, hh: 0, at: now - 500 }, C: { nv: 2, hh: 0, at: now - 700 } }, seen3 = { A: now - 9000, B: now - 500, C: now - 700 };
ok(electPick(R3, 'B', 'A', caps3, seen3, now) === 'host' && electPick(R3, 'C', 'A', caps3, seen3, now) === 'wait', 'хост пропал: хостом становится следующий по составу (B), C ждёт');
const capsHH = { B: { nv: 2, hh: 0, at: now - 500 }, C: { nv: 2, hh: 1, at: now - 700 } };
ok(electPick(R3, 'B', 'A', capsHH, seen3, now) === 'wait', 'хоста ещё слышит C - B не перехватывает (отрезан сам B)');
ok(electPick(R3, 'B', 'A', { B: caps3.B, C: { nv: 2, hh: 1, at: now - 5000 } }, seen3, now) === 'host', 'старое «слышу хоста» (5 с назад) не мешает');
ok(electPick(R3, 'B', 'A', caps3, { A: now - 9000, B: now, C: now - 9000 }, now) === 'alone', 'B никого не слышит - пропала сеть скорее у B (хостом станет, только если тишина затянется)');
ok(electPick([{ id: 'A' }, { id: 'B' }], 'B', 'A', { B: { nv: 2, at: now } }, { A: now - 9000 }, now) === 'host', 'вдвоём: хост пропал - хост теперь второй');
ok(electPick(R3, 'C', 'A', { C: caps3.C }, { A: now - 9000, B: now - 300, C: now }, now) === 'host', 'B на старой версии (не сообщает nv) - хостом становится C');
ok(electPick(R3, 'C', 'A', caps3, { A: now - 9000, B: now - 6000, C: now - 10 }, now) === 'alone', 'ушли и хост, и B - C никого не слышит («один»)');
const R4 = [{ id: 'A' }, { id: 'B' }, { id: 'C' }, { id: 'D' }], seen4 = { A: now - 9000, B: now - 6000, C: now - 300, D: now - 200 }, caps4 = { B: { nv: 2, at: now - 6000 }, C: { nv: 2, at: now - 300 }, D: { nv: 2, at: now - 200 } };
ok(electPick(R4, 'C', 'A', caps4, seen4, now) === 'host' && electPick(R4, 'D', 'A', caps4, seen4, now) === 'wait', 'хост и следующий (B) пропали - хостом становится C, D ждёт');
ok(electPick(R3, 'B', 'A', {}, { A: now - 9000, C: now - 100 }, now) === 'host', 'остальные - старые версии, но я их слышу - хост я');
ok(electPick([{ id: 'A' }, { id: 'B' }], 'B', 'A', {}, {}, now) === 'host', 'вдвоём без сведений - хост я');
// один хост на всех: каждый смотрит своими глазами, слышат друг друга с разной давностью
{
  let one = 0;
  for (let k = 0; k < 200; k++) {
    const N = 2 + (k % 4), roster = Array.from({ length: N + 1 }, (_, i) => ({ id: 'p' + i })), host = 'p0', caps = {}, seen = {};
    roster.slice(1).forEach((x, i) => { caps[x.id] = { nv: 2, hh: 0, at: now - 300 - ((k * 7 + i * 13) % 900) }; });
    const views = roster.slice(1).map((x) => { const sv = { p0: now - 9000 }; roster.slice(1).forEach((y) => { sv[y.id] = y.id === x.id ? now : now - 200 - ((k * 31 + y.id.charCodeAt(1) * 17) % 1500); }); return electPick(roster, x.id, host, caps, sv, now); });
    if (views.filter((v) => v === 'host').length === 1 && views.every((v) => v === 'host' || v === 'wait')) one++;
  }
  ok(one === 200, `хост пропал в комнате на 3-5 игроков: ровно один новый хост, остальные ждут (${one} из 200)`);
}
ok(JSON.stringify(rosterAfterElect(R3, 'C').map((x) => x.id)) === '["C","A","B"]', 'новый хост первым в составе, старый остаётся до выпадения по тишине');
ok(liveCount(R3, 'B', { A: now - 9000, C: now - 100 }, now) === 2 && liveCount(R3, 'B', {}, now) === 1, 'живых в составе: я + кого слышу');

// куда слать состояние
const C4 = codes.map((code, i) => ({ open: true, code, rtt: [120, 45, 300, 80][i] }));
const all = codes.join('');
ok(JSON.stringify((stateRoute(C4, ['B', 'C'], { B: { nv: 2, bk: all, at: now }, C: { nv: 2, bk: all, at: now } }, now) || []).map((c) => c.code)) === JSON.stringify([codes[1], codes[3]]), 'все на новой версии - два самых быстрых брокера (по эху)');
ok(stateRoute(C4, ['B', 'C'], { B: { nv: 2, bk: all, at: now } }, now) === null, 'C на старой версии - как раньше (общая тема, все брокеры)');
ok(stateRoute(C4, ['B'], { B: { nv: 2, bk: all, at: now - 8000 } }, now) === null, 'B давно не сообщал о себе - как раньше');
ok(stateRoute(C4, ['B'], { B: { nv: 2, bk: codes[0] + codes[2], at: now } }, now).map((c) => c.code).join() === [codes[0], codes[2]].join(), 'только общие брокеры (у B открыты 1-й и 3-й)');
ok(stateRoute(C4, ['B'], { B: { nv: 2, bk: codes[2], at: now } }, now) === null, 'общий брокер один - как раньше (одного мало)');
ok(stateRoute(C4.map((c, i) => Object.assign({}, c, { open: i !== 1 })), ['B'], { B: { nv: 2, bk: all, at: now } }, now).map((c) => c.code).join() === [codes[3], codes[0]].join(), 'свой брокер закрыт - не он');
ok(stateRoute(C4.map((c) => Object.assign({}, c, { rtt: c.code === codes[2] ? 10 : null })), ['B'], { B: { nv: 2, bk: all, at: now } }, now)[0].code === codes[2], 'брокер без замера задержки - в конец');
ok(stateRoute(C4, [], {}, now) === null, 'некому слать - как раньше');

// досчёт отправителя повторяет досчёт друга (NetTrack)
{
  const T = new NetTrack(), snaps = [];
  let x = 0, z = 0, a = 0.4, v = 18; const w = 0.7; // ровная дуга
  for (let i = 0; i < 6; i++) { const t = i * 0.2; snaps.push({ t, x, z, a, vx: -Math.sin(a) * v, vz: -Math.cos(a) * v }); for (let k = 0; k < 200; k++) { x += -Math.sin(a) * v / 1000; z += -Math.cos(a) * v / 1000; a += w / 1000; } }
  snaps.forEach((s) => T.push(1000 + s.t * 1000, 5000 + s.t * 1000, { x: s.x, z: s.z, y: 0, a: s.a, vx: s.vx, vz: s.vz }));
  const L = snaps[5], P = snaps[4], Rt = drRates(P, L, 0.2), h = 0.18;
  const pred = drPredict(Object.assign({}, L, Rt), h), tg = T.target(5000 + 1000 + h * 1000);
  ok(Math.hypot(pred.x - tg.x, pred.z - tg.z) < 0.01 && Math.abs(pred.a - tg.a) < 0.002, `досчёт отправителя = досчёт друга (${Math.round(Math.hypot(pred.x - tg.x, pred.z - tg.z) * 1000)} мм)`);
  // на ровной дуге досчёт почти точен - слать незачем до 0,25 с
  let x2 = L.x, z2 = L.z, a2 = L.a; for (let k = 0; k < 180; k++) { x2 += -Math.sin(a2) * v / 1000; z2 += -Math.cos(a2) * v / 1000; a2 += w / 1000; }
  const Lf = Object.assign({ st: 0, y: 0 }, L, Rt), Cur = { x: x2, z: z2, a: a2, vx: -Math.sin(a2) * v, vz: -Math.cos(a2) * v, y: 0, st: 0 };
  ok(!drDue(Lf, Cur, 0.18), 'ровная дуга - не шлём');
  ok(drDue(Lf, Cur, DR.max), `не реже раза в ${DR.max} с`);
  ok(drDue(Lf, Object.assign({}, Cur, { vx: Cur.vx * 0.9, vz: Cur.vz * 0.9 }), 0.1), 'резко тормознул - шлём сразу');
  ok(drDue(Lf, Object.assign({}, Cur, { st: 0.5 }), 0.1), 'крутанул руль - шлём сразу');
  ok(drDue(Lf, Object.assign({}, Cur, { y: 0.4 }), 0.1), 'подпрыгнул - шлём сразу');
  ok(drDue(Lf, Object.assign({}, Cur, { a: Cur.a + 0.08 }), 0.1), 'кузов повернулся (занос) - шлём сразу');
  ok(drDue(null, Cur, 0), 'первый снимок - шлём');
}
ok(NV >= 3, 'версия сетевых правил 3+ (6.3)');
{ // этап 7.8: экономные room/hb
  const t = 100000, C5 = { a: { nv: 5, bk: 'h1h2', at: t - 1000 }, b: { nv: 5, bk: 'h1h2', at: t - 7000 } };
  ok(NV >= 5, 'версия сетевых правил 5+ (7.8)');
  ok(svcSlim(['a', 'b'], C5, t), 'все 5+ и сообщали за 8 с - экономно');
  ok(!svcSlim(['a', 'b', 'c'], C5, t), 'про игрока ничего не известно - как раньше');
  ok(!svcSlim(['a'], { a: { nv: 4, bk: 'h1', at: t } }, t), 'версия 6.5 (nv 4) в комнате - как раньше');
  ok(!svcSlim(['a'], { a: { nv: 5, bk: 'h1', at: t - 9000 } }, t), 'давно молчит - как раньше');
  ok(!svcSlim([], C5, t), 'один в комнате - как раньше (все брокеры)');
  const probes = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter(svcProbe);
  ok(probes.join() === '1,5,9', 'каждое 4-е служебное (и первое) - во все брокеры: ' + probes.join());
  ok(SVC.hhT > 2 * 1000 * SVC.hbEvery * 0.99 && SVC.staleT >= 2 * SVC.roomRace * 1000, 'пределы свежести переживают одно потерянное hb/room');
  // выборы при hb раз в 2 с: друг слышит хоста, его hb 4 с назад - с SVC.hhT ещё «ждём», с прежними 3 с начались бы выборы
  const caps = { h: { nv: 5, at: t - 9000 }, me: { nv: 5, at: t }, b: { nv: 5, hh: 1, at: t - 4000 } }, seen = { b: t - 200 };
  const R3 = [{ id: 'h' }, { id: 'me' }, { id: 'b' }];
  ok(electPick(R3, 'me', 'h', caps, seen, t, { hhT: SVC.hhT }) === 'wait', 'hb друга (слышит хоста) 4 с назад - выборов нет');
}
console.log(fails ? `ПРОВАЛ ${fails} из ${n}` : `все ${n} проверок пройдены`);
process.exit(fails ? 1 : 0);
