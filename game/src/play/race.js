// Заказы и шкала стиля в гонке (этап 5.1): клей между логикой (orders.js, style.js) и объектом гонки RACE.
// Мир и звук подаёт игра (game/src/game/) через playInit(K): K.streetAt(x, z) - ближайшая улица с названием,
// K.snd - звуки, K.hap - вибро. Надписи - только через R.toast (лента слева, штампы под табло).
import { makeOrder, orderPay, orderHit, timeLeft, CONDS, fmtMult, condHint } from './orders.js';
import { Style, STY, NITRO_PER_PT } from './style.js';
import { hyp } from '../core/fmath.js'; // 14: быстрый корень вместо Math.hypot

let K = { streetAt: function () { return ''; }, snd: {}, hap: function () {} };
export function playInit(k) { K = Object.assign(K, k); }
function snd(name, a) { const f = K.snd && K.snd[name]; if (f) try { f(a); } catch (e) { /* звук не обязателен */ } }
function rub(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' ₽'; }
function mmss(s) { const a = Math.abs(s), m = Math.floor(a / 60), c = Math.floor(a % 60); return (s < 0 ? '-' : '') + m + ':' + (c < 10 ? '0' : '') + c; }
export { rub, mmss };

/* ---------- старт гонки ---------- */
export function playStart(R) {
  R.sty = new Style(); R.ordKey = ''; R.ord = null; R.ordPay = 0; R.ordTips = 0; R.ordLate = 0; R.ordBroke = 0; R.ordClean = 0;
  R.nmCd = 0; R.btCd = 0; R.arPk = 0; R.styPrev = null; R.tenSaid = false;
  R.extra = []; R.xSeq = 0; R.payAdd = 0; // этап 5.3: доп. заказы (Газель, ПАЗик) и надбавка такси
}

/* ---------- этап 5.3: несколько заказов сразу (Газель - 2, ПАЗик - 3), только в одиночной игре ----------
   Основной заказ - как раньше (pkPtr, у всех в комнате одинаковый), дополнительные - R.extra: { ptr, ord }.
   Точки не повторяются: R.spotBusy(k) - занята ли точка основным или другим доп. заказом. */
export function playSlots(R) {
  const want = Math.max(1, R.slots || 1) - 1, g = R.geg || R.me; if (!R.pkSeq || !g || !K.RW) return;
  while (R.extra.length > want) R.extra.pop();
  let guard = 0;
  while (R.extra.length < want && guard++ < 8) {
    let from = R.pkPtr; R.extra.forEach(function (e) { from = Math.max(from, e.ptr); });
    const ptr = R.nextPk(from + 1, g), si = R.pkSeq[ptr % R.pkSeq.length], s = K.RW.spots[si];
    if (R.spotBusy(ptr)) break;
    const ord = makeOrder({ spot: si, seq: R.pk + 700 + (R.xSeq++), x: s[0], z: s[1], fx: g.x, fz: g.z, t: R.t, street: K.streetAt(s[0], s[1]) });
    R.extra.push({ ptr: ptr, ord: ord });
    if (R.me === g && ord.cond) R.toast('ещё заказ: ' + condHint(ord), '#ff8c42');
  }
}

/* ---------- текущий заказ: выводится из точки (pkPtr) и номера (pk) - одинаково у всех в комнате ---------- */
export function playOrder(R) {
  if (!R.pkSeq || !K.RW) return null;
  const key = R.pkPtr + ':' + R.pk;
  if (R.ordKey !== key) {
    const si = R.pkSeq[R.pkPtr % R.pkSeq.length], s = K.RW.spots[si], g = R.geg || R.me;
    R.ord = makeOrder({ spot: si, seq: R.pk, x: s[0], z: s[1], fx: g ? g.x : s[0], fz: g ? g.z : s[1], t: R.t, street: K.streetAt(s[0], s[1]) });
    R.ordKey = key; R.tenSaid = false;
    if (R.me && R.geg === R.me && R.ord.cond) R.toast(condHint(R.ord), { fragile: '#ff5a5f', notail: '#7bdff2', hot: '#ff8c42', style: '#c77dff' }[R.ord.cond]); // только тому, кто везёт
  }
  return R.ord;
}

/* ---------- доставка (только у того, кто ведёт Жигу) ---------- */
export function playDeliver(R, g, oX) {
  const o = oX || playOrder(R); if (!o) return null;
  let copD = 1e9; (R.cops || []).forEach(function (c) { if (!(c.wreck > 0)) copD = Math.min(copD, hyp(c.x - g.x, c.z - g.z)); });
  if (o.cond === 'style' && R.sty) o.sty += R.sty.chain; // цепочка, которая ещё не ушла в банк, тоже считается
  const pr = orderPay(o, { t: R.t, mult: R.sty ? R.sty.mult : 1, copD: copD });
  if (!g.local) return pr;
  if (R.payK > 1 && !pr.broke) { const add = Math.round(pr.total * (R.payK - 1)); pr.total += add; pr.lines.push(['шашечки', add]); R.payAdd += add; } // этап 5.3: такси
  R.earn = (R.earn || 0) + pr.total; R.ordPay += pr.total; R.ordTips += Math.max(0, pr.tip);
  if (pr.late) R.ordLate++; if (pr.broke) R.ordBroke++; if (o.cond === 'fragile' && !pr.broke && !o.hits) R.ordClean++;
  R.toast((pr.broke ? 'РАЗБИЛ - НЕ ЗАПЛАТИЛИ' : 'ЗАКАЗ ' + (R.pk + 1) + (isFinite(R.pkMax) ? '/' + R.pkMax : '') + ' · +' + rub(pr.total)), pr.broke ? '#D9261C' : '#12A150', 'b');
  const good = pr.lines.filter(function (l) { return l[1] > 0; }).map(function (l) { return l[0] + ' +' + l[1]; }), bad = pr.lines.filter(function (l) { return l[1] < 0; }).map(function (l) { return l[0] + ' ' + l[1]; });
  if (good.length) R.toast(good.slice(0, 2).join(' · '), '#9be564');
  if (bad.length) R.toast(bad.slice(0, 2).join(' · '), '#ff5a5f');
  else if (!pr.broke && !good.length) R.toast(o.who + ': спасибо, братан', '#d6d9e0');
  return pr;
}

/* ---------- удар по машине игрока: хрупкий груз и цепочка стиля ---------- */
export function playHit(R, imp, wall) {
  if (!R.sty || R.frozen || R.ended) return;
  const list = R.role === 'gegich' ? [R.ord].concat((R.extra || []).map(function (e) { return e.ord; })) : [];
  list.forEach(function (o) {
    if (!o || !orderHit(o, R.t, imp)) return;
    if (o.hits >= CONDS.fragile.hits) { R.toast('РАЗБИЛ: ' + o.item.toUpperCase(), '#D9261C', 'b'); K.hap('heavy'); }
    else R.toast('ХРУПКОЕ! ' + o.item + ' - ещё ' + (CONDS.fragile.hits - o.hits) + ' удар' + (CONDS.fragile.hits - o.hits > 1 ? 'а' : ''), '#ff5a5f');
  });
  if (wall && imp > 12) { const lost = R.sty.crash(); if (lost >= 150) R.toast('ЦЕПОЧКА СОРВАНА -' + lost, '#ff5a5f'); }
}

/* ---------- трюк ---------- */
export function playEvent(R, kind, pts, car) {
  const S = R.sty, me = R.me; if (!S || R.frozen || R.ended || !me || (car && car !== me)) return 0;
  const D = STY[kind]; if (!D) return 0;
  const got = S.add(kind, pts); if (!got) return 0;
  if (!me.foot) me.nitro = Math.min(1, (me.nitro || 0) + got * NITRO_PER_PT);
  if (D.big) { R.toast(D.t, '#FFD400', 'b'); snd('power'); K.hap('medium'); }
  else R.toast(D.t, '#FFD400');
  if (kind === 'near' || kind === 'nearcop') { snd('whoosh'); K.hap('light'); }
  return got;
}

/* ---------- кадр: таймер заказа, дрифт, скорость, впритирку, между патрульными, «вырвался» ---------- */
export function playTick(R, dt) {
  const S = R.sty, me = R.me; if (!S || !me) return;
  const live = !R.frozen && !R.ended;
  // таймер заказа
  if (live && R.role === 'gegich' && R.geg === me) {
    const o = playOrder(R), left = o ? timeLeft(o, R.t) : 1;
    if (o && left < 10 && left > 0 && !R.tenSaid && o.T > 25) { R.tenSaid = true; R.toast(o.who + ' ждёт: 10 секунд', '#ff8c42'); }
    if (o && left < 0 && !o.lateSaid) { o.lateSaid = true; R.toast('ОПОЗДАЛ', '#FF8A1F', 'b'); R.toast('клиент ждёт, но заплатит меньше', '#ff8c42'); }
  }
  if (live && !me.foot && !(me.wreck > 0) && !me.sunk) {
    const sp = hyp(me.vx, me.vz), ang = Math.abs(me.beta || 0);
    // дрифт: угол скольжения больше 10°, от 25 км/ч
    if (!me.air && sp > 7 && ang > 0.17) S.hold('drift', 40 + 160 * Math.min(1, (ang - 0.17) / 0.35), dt);
    if (!me.air && sp > 30.5) S.hold('speed', 25, dt); // больше 110 км/ч
    nearMiss(R, me, sp, dt);
    betweenCops(R, me, sp);
  }
  if (R.nmCd > 0) R.nmCd -= dt; if (R.btCd > 0) R.btCd -= dt;
  // «вырвался»: шкала задержания была больше трети и упала до нуля
  if (live && R.role === 'gegich' && R.geg === me) {
    const ar = R.ar || 0; if (ar > 0) R.arPk = Math.max(R.arPk, ar);
    else if (R.arPk > 0.35) { R.arPk = 0; playEvent(R, 'escape'); } else R.arPk = 0;
  }
  // банк, деления шкалы, концы дрифта
  const ev = S.update(dt);
  for (let i = 0; i < ev.length; i++) {
    const e = ev[i];
    if (e.e === 'bank') {
      if (R.role === 'gegich') [R.ord].concat((R.extra || []).map(function (x) { return x.ord; })).forEach(function (o) { if (o && o.cond === 'style') o.sty += e.pts; });
      if (e.pts >= 100) { R.toast('СТИЛЬ +' + e.pts, '#12A150'); snd('coin'); }
    } else if (e.e === 'lv') { R.toast('СТИЛЬ ×' + fmtMult(e.mult), '#FFD400', 'b'); snd('ping'); }
    else if (e.e === 'holdEnd' && e.pts >= 50) R.toast(STY[e.kind].t + ' +' + e.pts, '#FFD400');
  }
}

/* впритирку: чужая машина прошла мимо борта ближе ~1,3 м на скорости и не задела */
function nearMiss(R, me, sp, dt) {
  if (sp < 13 || me.air || R.nmCd > 0.6) { (R.traffic || []).forEach(function (T) { T._nm = null; }); return; }
  const fx = me.vx / sp, fz = me.vz / sp, list = R.traffic || [];
  for (let i = 0; i < list.length + R.list.length; i++) {
    const T = i < list.length ? list[i] : R.list[i - list.length], cop = i >= list.length;
    if (T === me || T.stolen || T.wreck > 0 || T.foot || (cop && T.role === me.role)) { if (T) T._nm = null; continue; }
    const dx = T.x - me.x, dz = T.z - me.z;
    if (Math.abs(dx) > 14 || Math.abs(dz) > 14 || Math.abs((T.y || 0) - me.y) > 2) { T._nm = null; continue; }
    const along = dx * fx + dz * fz, lat = Math.abs(-dx * fz + dz * fx), rv = hyp(me.vx - (T.vx || 0), me.vz - (T.vz || 0));
    let s = T._nm; if (!s) { s = T._nm = { a: along, lat: 99 }; continue; }
    if (Math.abs(along) < 3.5) s.lat = Math.min(s.lat, lat);
    if (s.a > 0.5 && along <= 0.5 && s.lat < 3.0 && s.lat > 1.55 && rv > 8 && R.t - (T._hitT || -9) > 1.2 && R.t - (me._hitT || -9) > 0.8) {
      playEvent(R, cop ? 'nearcop' : 'near'); R.nmCd = 0.35; s.lat = 99;
    }
    if (along < -6) s.lat = 99;
    s.a = along;
  }
}
/* между патрульными: Жига проскочила в щель между двумя полицейскими (до 14 м друг от друга) */
function betweenCops(R, me, sp) {
  const p0 = R.styPrev; R.styPrev = [me.x, me.z];
  if (!p0 || me.role !== 'gegich' || sp < 11 || R.btCd > 0) return;
  const C = (R.cops || []).filter(function (c) { return !(c.wreck > 0) && !c.foot && hyp(c.x - me.x, c.z - me.z) < 20; });
  for (let i = 0; i < C.length; i++) for (let j = i + 1; j < C.length; j++) {
    const a = C[i], b = C[j]; if (hyp(a.x - b.x, a.z - b.z) > 14) continue;
    if (segCross(p0[0], p0[1], me.x, me.z, a.x, a.z, b.x, b.z)) { playEvent(R, 'between'); R.btCd = 3; return; }
  }
}
function segCross(ax, az, bx, bz, cx, cz, dx, dz) {
  const d1 = (bx - ax) * (cz - az) - (bz - az) * (cx - ax), d2 = (bx - ax) * (dz - az) - (bz - az) * (dx - ax);
  const d3 = (dx - cx) * (az - cz) - (dz - cz) * (ax - cx), d4 = (dx - cx) * (bz - cz) - (dz - cz) * (bx - cx);
  return d1 * d2 < 0 && d3 * d4 <= 0; // конец отрезка на линии - тоже пересёк (иначе проскакивает на границе кадра)
}

/* ---------- итог ---------- */
export function playResult(R, res) {
  const S = R.sty || { total: 0, best: 0, n: {} };
  res.orderPay = R.role === 'gegich' ? Math.round(R.ordPay || 0) : undefined;
  res.style = Math.round(S.total); res.styleBest = Math.round(S.best); res.tips = Math.round(R.ordTips || 0);
  res.stylePay = R.role === 'guard' ? Math.round(S.total / 8 / 10) * 10 : 0; // полиции - премия за стиль
  res.near = (S.n.near || 0) + (S.n.nearcop || 0); res.drifts = S.n.drift || 0;
  return res;
}
