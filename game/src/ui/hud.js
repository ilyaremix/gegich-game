// HUD гонки в стиле «Протокол»: накладная/ориентировка, рулетка-радар, табло,
// карта, деньги за гонку, спидометр «четвёрки», наклейки способностей.
// Модуль только читает состояние гонки (объект RACE из legacy) и пишет в DOM.
import * as Notify from './notify.js';
import { TASK_PAY, rub } from './profile.js';
import { timeLeft, condLine, fmtMult } from '../play/orders.js';
import { cosItem } from '../play/garage.js';
import { fmtT, fmtD } from '../play/rally.js';

let C = null;            // контекст из legacy: константы и колбэки
const E = {};            // кэш элементов
const $ = function (id) { return document.getElementById(id); };
let arrWas = 0, arrStampT = 0, tasksOpenT = 0, lastRole = '', lastFoot = null;

const SHORT = { 'ДЫМОВУХА': 'ДЫМ', 'РЕМКОМПЛЕКТ': 'РЕМКА', 'ДРОН-ШИПЫ': 'ДРОН', 'ЛЕТАЮЩАЯ ЖИГА': 'ПОЛЁТ', 'ЛЕТАЮЩАЯ ПАТРУЛЬКА': 'ПОЛЁТ' };
function shortName(n) { return SHORT[n] || n; }
function fit(el, txt, w, max) { const n = Math.max(1, txt.length); el.style.fontSize = Math.min(max, w / (n * 0.86)).toFixed(1) + 'px'; }
function setT(el, t) { if (el && el.textContent !== t) el.textContent = t; }

export function init(ctx) {
  C = ctx;
  ['hCard', 'hcTitle', 'hcTag', 'hcL1', 'hcL2a', 'hcL2b', 'hcBarF', 'hcBarT', 'hcHp', 'hPlate', 'hCash', 'hTasks', 'rTasks', 'hStates', 'hSeg', 'rSpeed', 'rSpdN', 'rGear', 'hNit', 'hBody',
    'hGunN', 'hGunF', 'rAb', 'pDoor', 'rRadarIn', 'hFeed', 'hStamp', 'hcWho', 'hcTm', 'hcPh', 'hcDist', 'hcTb', 'hcTbF', 'hStyle', 'hsMul', 'hsCh', 'hcX', 'pFire'].forEach(function (id) { E[id] = $(id); });
  let h = ''; for (let i = 0; i < 18; i++) h += '<i class="' + (i >= 16 ? 'rd' : (i >= 12 ? 'hi0' : '')) + '"></i>';
  E.hSeg.innerHTML = h; E.segs = Array.prototype.slice.call(E.hSeg.children);
  E.hp = Array.prototype.slice.call(E.hcHp.children);
  E.hsU = Array.prototype.slice.call(document.querySelectorAll('#hsBar u'));
  Notify.bind(E.hFeed, E.hStamp);
  E.hTasks.addEventListener('pointerdown', function (e) { e.stopPropagation(); e.preventDefault(); const o = !E.rTasks.classList.contains('open'); E.rTasks.classList.toggle('open', o); tasksOpenT = o ? 6 : 0; });
}

/* ---------- старт гонки: роль, табло, кнопки ---------- */
export function start(R) {
  const cop = R.role === 'guard';
  lastRole = R.role; lastFoot = null; arrWas = 0; arrStampT = 0;
  Notify.clear();
  E.hCard.className = 'pp h-card' + (cop ? ' cop' : '');
  E.hPlate.className = 'h-plate' + (cop ? ' cop' : '') + (R.city ? ' city' : '');
  E.hPlate.innerHTML = R.mode === 'rally' ? '<span class="hz haz"></span><span class="pc y" id="hpA">РАЛЛИ</span><span class="pc d" id="hpT">0:00.0</span>' : R.city // этап 5.4: в ралли - секундомер; 5.2: в «Свободном городе» - звёзды розыска и шкала ухода
    ? '<span class="hz haz"></span><span class="pc y" id="hpA">ЧИСТО</span><span class="pc d hst" id="hpT"><i></i><i></i><i></i><i></i><i></i></span><span class="h-ev" id="hpEv"><i></i></span>'
    : (cop
      ? '<span class="pc b" id="hpA">ПОЛИЦИЯ 1</span><span class="pc d" id="hpT">03:00</span><span class="pc y" id="hpB">ЖИГА</span>'
      : '<span class="hz haz"></span><span class="pc y" id="hpA">ПОЛИЦИЯ</span><span class="pc d" id="hpT">03:00</span>');
  E.hpA = $('hpA'); E.hpT = $('hpT'); E.hpB = $('hpB'); E.hpEv = $('hpEv'); E.hst = E.hpT ? Array.prototype.slice.call(E.hpT.children) : [];
  E.hCard.classList.toggle('city', !!R.city); E.hCard.classList.toggle('rally', R.mode === 'rally');
  renderAbil(R);
  E.rTasks.classList.toggle('open', !C.isTouch && window.innerWidth >= 1100);
  tasksOpenT = 0;
  slow(R);
  if (C.isTouch) {
    Notify.feed('газ два раза или жми спидометр - нитро', '#d6d9e0', 7000);
    Notify.feed('тормоз в повороте на скорости - занос', '#d6d9e0', 7000);
  } else {
    Notify.feed('WASD - езда, пробел - ручник, Shift - нитро', '#d6d9e0', 7000);
    Notify.feed('E Q X - способности, R - предмет, F - ульта', '#d6d9e0', 7000);
    Notify.feed('G - выйти, ЛКМ - огонь, C - камера, Esc - пауза', '#d6d9e0', 7000);
  }
}

/* ---------- наклейки способностей ---------- */
function stBtn(cls, name, key, w) {
  const b = document.createElement('button'); b.type = 'button'; b.className = 'st ' + cls;
  const nm = document.createElement('span'); nm.className = 'nm'; nm.textContent = name; fit(nm, name, w, cls.indexOf('ult') >= 0 ? 9 : 8); b.appendChild(nm);
  const k = document.createElement('span'); k.className = 'k'; k.textContent = C.isTouch ? '' : key; b.appendChild(k);
  b._nm = nm; b._k = k; b._key = key; b._w = w;
  return b;
}
export function renderAbil(R) {
  const defs = C.RABIL[R.role], box = E.rAb, cop = R.role === 'guard';
  box.innerHTML = '';
  const btns = [];
  defs.forEach(function (d, i) { btns.push(stBtn('ab' + i, d.name, d.key, 42)); });
  btns.push(stBtn('item empty', 'ПУСТО', 'R', 34));
  btns.push(stBtn('ult' + (cop ? ' cop' : ''), 'УЛЬТА', 'F', 50));
  btns.push(stBtn('horn', cop ? 'СИРЕНА' : 'ГУДОК', 'H', 32));
  btns.forEach(function (b, i) {
    box.appendChild(b);
    b.addEventListener('pointerdown', function (e) {
      e.stopPropagation(); e.preventDefault(); b.classList.add('press');
      const n = defs.length;
      if (i < n) C.onAbility(i); else if (i === n) C.onItem(); else if (i === n + 1) C.onUlt(); else C.onHorn();
      C.hap('light');
    });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) { b.addEventListener(ev, function () { b.classList.remove('press'); }); });
    b.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  });
  E.ab = btns; E.nAb = defs.length;
  // этап 5.5: на телефоне - газ/тормоз, 2 способности, ульта и предмет; третья способность и гудок - только клавишами на ПК
  if (C.isTouch) { if (btns[2] && defs.length > 2) btns[2].classList.add('tx'); btns[btns.length - 1].classList.add('tx'); }
}
function updAbil(R) {
  const me = R.me, defs = C.RABIL[R.role], b = E.ab; if (!b) return;
  const emp = me.emp > 0;
  for (let i = 0; i < E.nAb; i++) {
    const c = R.cd['me' + defs[i].id] || 0, el = b[i];
    el.classList.toggle('cd', c > 0 || emp);
    setT(el._k, emp ? 'ЭМИ' : (c > 0 ? Math.ceil(c) + ' с' : (C.isTouch ? '' : el._key)));
  }
  const ib = b[E.nAb], it = R.item, iname = it ? shortName(it.n) : 'ПУСТО';
  if (ib._nm.textContent !== iname) { ib._nm.textContent = iname; fit(ib._nm, iname, ib._w, 8); }
  ib.classList.toggle('empty', !it); setT(ib._k, it && !C.isTouch ? 'R' : '');
  const ub = b[E.nAb + 1], ready = R.pts >= C.ULT_COST;
  ub.classList.toggle('ready', ready); ub.classList.toggle('cd', !ready && R.pts < C.ULT_COST * 0.5);
  setT(ub._k, ready ? (C.isTouch ? 'ГОТОВО' : 'F') : R.pts + '/' + C.ULT_COST);
  const hb = b[E.nAb + 2]; hb.classList.toggle('cd', (R.cd.mehorn || 0) > 0);
}

/* ---------- рядом машина? (для кнопки «угнать») ---------- */
function nearCar(R) {
  const me = R.me; let bd = 5.2, own = false, hit = false;
  if (me.pass || me.mv) return 'out'; // 9.9: пассажир; 10.3: в технике
  if (R.milNear) return R.milNear.by || R.milNear.remoteBy ? 'pal' : 'steal'; // 10.3: танк, вертолёт, самолёт рядом; 12: занят другом - к нему стрелком
  if (R.sbx && R.coop && (R.list || []).some(function (c) { return c.remote && !c.bot && !c.foot && !c.pass && !(c.wreck > 0) && Math.hypot(c.x - me.x, c.z - me.z) < 5.5; })) return 'pal'; // 9.9: к другу в машину
  (R.parked || []).forEach(function (P) { const d = Math.hypot(P.x - me.x, P.z - me.z); if (d < bd) { bd = d; hit = true; own = !!P.own; } });
  (R.traffic || []).forEach(function (T) { if (T.stolen || T.wreck > 0) return; const d = Math.hypot(T.x - me.x, T.z - me.z); if (d < bd) { bd = d; hit = true; own = false; } });
  (R.parkedCars || []).forEach(function (P) { if (P.taken) return; const d = Math.hypot(P.x - me.x, P.z - me.z); if (d < bd) { bd = d; hit = true; own = false; } });
  return hit ? (own ? 'own' : 'steal') : '';
}

/* ---------- 10 раз в секунду ---------- */
export function slow(R) {
  if (!C || !R.me) return;
  const me = R.me, cop = R.role === 'guard', foot = !!me.foot, t = R.t;
  const left = Math.max(0, C.RACE_LIMIT - t);
  // карточка слева
  const card = E.hCard;
  if (lastFoot !== foot) { lastFoot = foot; card.classList.toggle('foot', foot); }
  const g = R.geg, ot = R.ot || me;
  const o = C.order ? C.order(R) : null;
  if (R.rally) {
    // этап 5.4: карточка ралли - маршрут, пункт, метры, рекорд, отсечка
    const L = R.rally, nx = L.run.next, dn = nx ? Math.round(Math.hypot(nx.x - me.x, nx.z - me.z)) : 0, N = L.RT.cps.length;
    setT(E.hcTitle, 'РАЛЛИ'); setT(E.hcTag, 'КП ' + Math.min(N, L.run.i + 1) + '/' + N);
    setT(E.hcWho, L.RT.route.n); setT(E.hcTm, fmtT(L.run.t)); E.hcTm.className = 'hd hc-tm';
    setT(E.hcPh, L.best ? 'рекорд ' + fmtT(L.best.t) + ' · призрак рядом' : 'первый заезд - призрака нет');
    setT(E.hcL1, nx && nx.fin ? 'ФИНИШ' : 'до пункта'); setT(E.hcDist, dn + ' м');
    const dl = L.run.delta, dh = dl === null ? '<span></span>' : '<span class="hc-dl ' + (dl < 0 ? 'g' : 'r') + '">отсечка ' + fmtD(dl) + ' с</span>';
    if (E.hcL2a._h !== dh) { E.hcL2a._h = dh; E.hcL2a.innerHTML = dh; } E.hcL2a.className = '';
    setT(E.hcL2b, ''); E.hcTbF.style.width = (Math.min(1, L.run.i / N) * 100).toFixed(1) + '%'; E.hcTb.className = 'hc-tb';
    if (E.hcX && E.hcX._h) { E.hcX._h = ''; E.hcX.innerHTML = ''; E.hcX.classList.remove('on'); }
  } else if (!cop && R.sr && (R.sr.ph === 'count' || R.sr.ph === 'race') && R.sr.rc) {
    // этап 7.2: уличная гонка - соперник, кто впереди, до финиша (заказ ждёт)
    const S = R.sr, s = R.pkSpot(), dn = Math.round(Math.hypot(s[0] - me.x, s[1] - me.z)), ld = Math.round(S.lead || 0);
    setT(E.hcTitle, 'УЛИЧНАЯ ГОНКА'); setT(E.hcTag, rub(S.rc.stake));
    setT(E.hcWho, S.rc.n); setT(E.hcPh, '«' + S.rc.line + '»');
    setT(E.hcTm, S.ph === 'count' ? String(Math.max(1, S.cnt)) : mm(S.t)); E.hcTm.className = 'hd hc-tm' + (S.ph === 'count' ? ' lo' : '');
    setT(E.hcL1, 'до финиша'); setT(E.hcDist, dn + ' м');
    const lh = S.ph === 'count' ? '<span class="hc-dl g">газ - на «ПОЕХАЛИ!»</span>' : '<span class="hc-dl ' + (ld >= 0 ? 'g' : 'r') + '">' + (ld >= 0 ? 'впереди на ' : 'отстаёшь на ') + Math.abs(ld) + ' м</span>';
    if (E.hcL2a._h !== lh) { E.hcL2a._h = lh; E.hcL2a.innerHTML = lh; } E.hcL2a.className = '';
    setT(E.hcL2b, ''); const f = S.len && isFinite(S.myRem) ? Math.max(0, Math.min(1, 1 - S.myRem / S.len)) : 0;
    E.hcTbF.style.width = (f * 100).toFixed(1) + '%'; E.hcTb.className = 'hc-tb';
    if (E.hcX && E.hcX._h) { E.hcX._h = ''; E.hcX.innerHTML = ''; E.hcX.classList.remove('on'); }
  } else if (!cop) {
    // этап 5.1: карточка заказа - клиент, фраза, адрес, таймер, условие, оплата
    const s = R.pkSpot ? R.pkSpot() : null, dpk = s ? Math.round(Math.hypot(s[0] - me.x, s[1] - me.z)) : 0;
    setT(E.hcTitle, foot ? 'ГЕГИЧ ПЕШКОМ' : 'ЗАКАЗ № ' + (R.city ? R.pk + 1 : Math.min(C.RACE_PK, R.pk + 1)));
    setT(E.hcTag, R.city ? 'сделано ' + R.pk : R.pk + '/' + C.RACE_PK);
    if (o) {
      setT(E.hcWho, o.who); setT(E.hcPh, '«' + o.phrase + '»'); setT(E.hcL1, o.addr); setT(E.hcDist, dpk + ' м');
      const left = timeLeft(o, R.t), mine = R.geg === me;
      setT(E.hcTm, mine ? (left < 0 ? 'ОПОЗДАЛ' : mm(left)) : '');
      E.hcTm.className = 'hd hc-tm' + (left < 0 ? ' late' : (left < 10 ? ' lo' : ''));
      const f = Math.max(0, Math.min(1, left / o.T)); E.hcTbF.style.width = (f * 100).toFixed(1) + '%'; E.hcTb.className = 'hc-tb' + (f < 0.25 ? ' lo' : (f < 0.5 ? ' mid' : ''));
      const cl = condLine(o, R.sty ? R.sty.chain : 0), ch = cl ? '<span class="hc-cnd ' + o.cond + '">' + esc(cl) + '</span>' : '<span></span>';
      if (E.hcL2a._h !== ch) { E.hcL2a._h = ch; E.hcL2a.innerHTML = ch; } E.hcL2a.className = '';
      setT(E.hcL2b, '+' + rub(Math.round(o.base * (R.sty ? R.sty.mult : 1))));
    }
    // этап 5.3: ещё заказы в кузове (Газель, ПАЗик)
    const xs = (R.extra && R.extra.length ? R.extra.map(function (e) { const sp = R.spotOf(e.ptr); return '<span>+ ' + esc(e.ord.addr) + '</span><b>' + Math.round(Math.hypot(sp[0] - me.x, sp[1] - me.z)) + ' м</b>'; }).join('') : '') + bqLine(R, me);
    if (E.hcX && E.hcX._h !== xs) { E.hcX._h = xs; E.hcX.innerHTML = xs; E.hcX.classList.toggle('on', !!xs); }
  } else {
    const dg = g ? Math.round(Math.hypot(g.x - me.x, g.z - me.z)) : 0;
    setT(E.hcTitle, foot ? 'ПАТРУЛЬНЫЙ' : 'ОРИЕНТИРОВКА');
    setT(E.hcTag, dg + ' м');
    setT(E.hcWho, !g ? '' : (g.foot ? 'Гегич пешком' : (g.spec ? 'угнал: ' + String(g.spec.n).toLowerCase() : 'ВАЗ-2104, ' + (g.lk && g.lk.p && g.lk.p !== 'stock' ? cosItem('p', g.lk.p).n : 'вишнёвая')))); setT(E.hcTm, '');
    setT(E.hcL1, o ? 'везёт: ' + o.addr : ''); setT(E.hcDist, '');
    let st = '● видно', bad = false;
    if (g && g.ghost > 0) { st = '● невидимка'; bad = true; } else if (R.decoyT > 0) { st = '● двоится на радаре'; bad = true; } else if (dg < 40) st = '● сидишь на хвосте';
    if (E.hcL2a._h) { E.hcL2a._h = ''; E.hcL2a.innerHTML = ''; }
    setT(E.hcL2a, st); E.hcL2a.className = bad ? 'bad' : 'ok';
    setT(E.hcL2b, 'заказы ' + R.pk + '/' + C.RACE_PK);
  }
  // задержание
  const ar = R.ar || 0, arr = ar > 0.02;
  card.classList.toggle('arr', arr && !cop);
  if (cop || arr) {
    E.hcBarF.style.width = Math.round(ar * 100) + '%';
    setT(E.hcBarT, (cop ? 'ЗАДЕРЖ. ' : 'ТЕБЯ ЗАДЕРЖИВАЮТ ') + Math.round(ar * 100) + '%');
  }
  if (ar > 0.06 && arrWas <= 0.06 && t - arrStampT > 4 && !R.ended) { arrStampT = t; Notify.stamp(cop ? 'ЗАДЕРЖАНИЕ!' : 'ТЕБЯ ЗАДЕРЖИВАЮТ!', cop ? '#2453FF' : '#D9261C'); C.hap('heavy'); }
  arrWas = ar;
  // здоровье пешком
  if (foot) { const n = Math.ceil(Math.max(0, me.hp) / 20); E.hp.forEach(function (el, i) { el.classList.toggle('x', i < n); }); E.hcHp.classList.toggle('low', n <= 1); }
  // табло
  if (R.city) cityPlate(R);
  else if (R.rally) setT(E.hpT, fmtT(R.rally.run.t));
  else setT(E.hpT, C.fmt(left));
  if (R.city || R.rally) { /* табло «Свободного города» - в cityPlate, у ралли - секундомер */ }
  else if (!cop) {
    const d = Math.round(Math.hypot(me.x - ot.x, me.z - ot.z)), n = R.cops.length;
    setT(E.hpA, 'ПОЛИЦИЯ ' + d + ' м' + (n > 1 ? ' ×' + n : ''));
    E.hpA.className = 'pc ' + (d < 25 ? 'r' : 'y');
  } else {
    setT(E.hpA, 'ПОЛИЦИЯ ' + R.cops.length);
    const dg = g ? Math.round(Math.hypot(g.x - me.x, g.z - me.z)) : 0;
    setT(E.hpB, 'ЖИГА ' + dg + ' м');
    E.hpB.className = 'pc ' + (dg < 25 ? 'r' : 'y');
  }
  // деньги и задания
  setT(E.hCash, '+' + rub(R.earn || 0));
  let otk = 0; R.list.forEach(function (c) { if (c.role !== me.role) otk = Math.max(otk, c.tk || 0); });
  setT(E.hTasks, R.city ? 'задания ' + R.tasksDone : 'задания ' + R.tasksDone + '/' + C.TASKS_WIN);
  if (tasksOpenT > 0) { tasksOpenT -= 0.1; if (tasksOpenT <= 0) E.rTasks.classList.remove('open'); }
  let th = '<div class="th">ЗАДАНИЯ ' + (R.city ? R.tasksDone : R.tasksDone + '/' + C.TASKS_WIN) + (R.solo ? '' : ' · соперник ' + otk + '/' + C.TASKS_WIN) + ' · +' + rub(TASK_PAY) + '</div>';
  (R.tasks || []).forEach(function (tk) { const df = C.TASKDEF[tk.k], p = C.taskProg(R, tk); th += '<div class="tk2"><span>' + df.t + '</span><b>' + Math.min(Math.floor(p), df.g) + '/' + df.g + (df.u || '') + '</b></div>'; });
  if (E.rTasks._h !== th) { E.rTasks._h = th; E.rTasks.innerHTML = th; }
  // спидометр
  if (!foot) {
    const kmh = Math.round(Math.abs(me.vF || 0) * 3.6), max = (me.spec ? me.spec.max : 34) * 3.6;
    setT(E.rSpdN, String(kmh));
    let fr = me.rpm !== undefined ? me.rpm : Math.min(1, kmh / max);
    fr = Math.max(0, Math.min(1, fr)); const lit = Math.round(fr * 18);
    E.segs.forEach(function (el, i) { const on = i < lit; if (el._on !== on) { el._on = on; el.classList.toggle('on', on); el.classList.toggle('hi', on && i >= 12 && i < 16); } });
    setT(E.rGear, (me.vF || 0) < -0.8 ? 'R' : String((me.gear || 0) + 1));
    const nb = Math.round(Math.max(0, Math.min(1, me.nitro || 0)) * 5);
    setT(E.hNit, me.emp > 0 || me.nonitro > 0 ? 'НИТРО --' : 'НИТРО ' + '▮▮▮▮▮'.slice(0, nb) + '▯▯▯▯▯'.slice(0, 5 - nb));
    const nit = !!me.nOn; if (E.rSpeed._nit !== nit) { E.rSpeed._nit = nit; E.rSpeed.classList.toggle('nit', nit); }
    setT(E.hBody, me.wreck > 0 ? 'КУЗОВ В ХЛАМ' : 'КУЗОВ ' + Math.max(0, Math.round(me.hp)) + '%');
    E.hBody.className = me.hp < 30 || me.wreck > 0 ? 'lo' : '';
  } else {
    const G = R.gun;
    if (G) {
      if (G.rel > 0) { setT(E.hGunN, 'ПЕРЕЗАР.'); E.hGunF.style.width = Math.round((1 - G.rel / 1.7) * 100) + '%'; }
      else { const key = G.mag + '/' + (G.res || 0); if (E.hGunN._m !== key) { E.hGunN._m = key; E.hGunN.innerHTML = G.mag + '<small>/' + (G.res || 0) + '</small>'; } E.hGunF.style.width = '0'; } // этап 5.5: патроны из ящиков
    }
  }
  // кнопка двери
  if (E.pDoor) {
    const nc = foot ? nearCar(R) : '';
    setT(E.pDoor, foot ? (nc === 'steal' ? 'УГНАТЬ' + (C.isTouch ? '' : ' · G') : nc === 'pal' ? 'К ДРУГУ' + (C.isTouch ? '' : ' · G') : nc === 'out' ? 'ВЫЙТИ' + (C.isTouch ? '' : ' · G') : 'СЕСТЬ') : 'ВЫЙТИ');
    // этап 5.5: кнопка только когда нужна - пешком рядом с машиной, в машине - когда почти стоишь
    const dv = foot ? !!nc : Math.hypot(me.vx || 0, me.vz || 0) < 2.5 && !(me.air) && !R.frozen; if (E.pDoor._v !== dv) { E.pDoor._v = dv; E.pDoor.classList.toggle('off', !dv); }
    const G2 = R.gun, fv = !!G2 && (G2.mag > 0 || (G2.res || 0) > 0 || G2.rel > 0); if (E.pFire && E.pFire._v !== fv) { E.pFire._v = fv; E.pFire.classList.toggle('off', !fv); }
  }
  styleMeter(R);
  states(R);
  updAbil(R);
}

/* ---------- шкала стиля (этап 5.1): множитель, 4 деления, текущая цепочка ---------- */
function styleMeter(R) {
  const S = R.sty; if (!S || !E.hStyle) return;
  const m = S.mult, full = Math.floor(S.lv + 1e-6), fr = S.frac;
  setT(E.hsMul, '×' + fmtMult(m));
  E.hsU.forEach(function (u, i) { const w = i < full ? 100 : (i === full ? Math.round(fr * 100) : 0); if (u._w !== w) { u._w = w; u.style.width = w + '%'; } });
  setT(E.hsCh, S.chain > 0 ? '+' + S.chain : '');
  const cls = 'h-style' + (S.chain > 0 ? ' on' : '') + (m > 1 ? ' m' : '');
  if (E.hStyle.className !== cls) E.hStyle.className = cls;
}
function mm(s) { s = Math.max(0, Math.ceil(s)); const m = Math.floor(s / 60), c = s % 60; return m + ':' + (c < 10 ? '0' : '') + c; }
function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

/* ---------- табло «Свободного города»: полиция, звёзды розыска, шкала ухода ---------- */
function cityPlate(R) {
  const ch = C.cityHud ? C.cityHud(R) : null; if (!ch || !E.hpA) return;
  const me = R.me; let near = 1e9, n = 0;
  R.cops.forEach(function (c) { if (c.wreck > 0) return; n++; near = Math.min(near, Math.hypot(c.x - me.x, c.z - me.z)); });
  let txt, cls = 'y';
  if (ch.state === 'calm') { txt = near < 160 ? 'ПАТРУЛЬ ' + Math.round(near) + ' м' : 'ЧИСТО'; }
  else if (ch.state === 'pursuit') { txt = 'ПОГОНЯ ' + (near < 1e8 ? Math.round(near) + ' м' : '') + (n > 1 ? ' ×' + n : ''); cls = near < 25 ? 'r' : 'y'; }
  else { txt = 'ПОИСК'; cls = 'b'; }
  setT(E.hpA, txt); E.hpA.className = 'pc ' + cls;
  E.hst.forEach(function (el, i) { const on = i < ch.stars; if (el._on !== on) { el._on = on; el.classList.toggle('on', on); } });
  const pc = 'pc d hst ' + ch.state + ((performance.now() / 300 | 0) % 2 ? ' ph' : ''); if (E.hpT.className !== pc) E.hpT.className = pc;
  E.hPlate.classList.toggle('search', ch.state === 'search');
  if (E.hpEv) E.hpEv.firstChild.style.width = Math.round(Math.min(1, ch.ev) * 100) + '%';
}

/* ---------- плашки состояний у спидометра ---------- */
function states(R) {
  const me = R.me, s = [];
  function add(cls, txt, v) { s.push('<span class="dy ' + cls + '">' + txt + (v !== undefined ? ' · ' + Math.ceil(v) + ' с' : '') + '</span>'); }
  if (me.boost > 0) add('g', 'буст васи', me.boost);
  if (me.halu > 0) add('v', 'глюки', me.halu);
  if (me.fly > 0) add('b', 'полёт', me.fly);
  if (me.ghost > 0) add('v', 'невидимка', me.ghost);
  if (me.armor > 0) add('g', 'броня', me.armor);
  if (me.emp > 0) add('r', 'ЭМИ', me.emp);
  if (me.heliSlow > 0) add('r', 'вертолёт', me.heliSlow);
  if (me.stall > 0) add('r', 'мотор заглох');
  if (R.heliT > 0 && R.role === 'guard') add('b', 'вертолёт', R.heliT);
  if (R.reveal > 0 && R.role === 'guard') add('b', 'жига на карте', R.reveal);
  const ch = R.city && C.cityHud ? C.cityHud(R) : null;
  if (ch && ch.state === 'search' && ch.hide > 1.4) add('g', 'укрытие: ' + (ch.hideK || 'затаился'));
  const h = s.slice(0, 4).join('');
  if (E.hStates._h !== h) { E.hStates._h = h; E.hStates.innerHTML = h; }
}

/* ---------- рулетка-радар сверху ---------- */
/* этап 7.5: корюшка - строка в карточке заказа: бабушка зовёт / везёшь Вале (метры и срок свежести) */
function bqLine(R, me) {
  const S = R.bq; if (!S) return '';
  if (S.ph === 'offer' && S.g) return '<span class="bq">корюшка: бабушка зовёт</span><b class="bq">' + Math.round(Math.hypot(S.g.x - me.x, S.g.z - me.z)) + ' м</b>';
  if (S.ph === 'carry' && S.s) {
    const left = S.T - (R.t - S.t0), lo = left < 0 ? ' late' : (left < 20 ? ' lo' : '');
    return '<span class="bq">корюшка: ' + esc(S.addr || '') + '</span><b class="bq' + lo + '">' + Math.round(Math.hypot(S.s.x - me.x, S.s.z - me.z)) + ' м · ' + (left < 0 ? 'подвяла' : mm(left)) + '</b>';
  }
  return '';
}
export function radar(R) {
  const box = E.rRadarIn; if (!box || !R.cam) return;
  const me = R.me, m = R.cam.matrixWorld.elements, cy = Math.atan2(m[8], m[10]), W = box.clientWidth || 326;
  let html = '';
  function bearing(x, z) { let b = Math.atan2(-(x - me.x), -(z - me.z)) - cy; while (b > Math.PI) b -= Math.PI * 2; while (b < -Math.PI) b += Math.PI * 2; return b; }
  function add(x, z, cls, lbl, big) {
    const b = bearing(x, z), edge = Math.abs(b) > Math.PI / 2, px = Math.max(0.03, Math.min(0.97, 0.5 - b / Math.PI)) * W;
    html += '<span class="rm ' + cls + (big ? ' big' : '') + (edge ? ' edge' : '') + '" style="left:' + px.toFixed(0) + 'px">' + (edge ? (b > 0 ? '◀' : '▶') : '') + lbl + '</span>';
  }
  const dirs = ['С', 'В', 'Ю', 'З'], ang = [0, -Math.PI / 2, Math.PI, Math.PI / 2];
  for (let i = 0; i < 4; i++) { let b = ang[i] - cy; while (b > Math.PI) b -= Math.PI * 2; while (b < -Math.PI) b += Math.PI * 2; if (Math.abs(b) < Math.PI / 2) html += '<i style="left:' + ((0.5 - b / Math.PI) * W).toFixed(0) + 'px">' + dirs[i] + '</i>'; }
  if (R.sbx) { // этап 8: песочница - враги в бою, своя тачка, игроки-боты
    let nf = 0; (R.foes || []).forEach(function (f) { if (f.st === 'dead' || !f.hostile || nf > 5) return; const d = Math.hypot(f.x - me.x, f.z - me.z); if (d > 90) return; nf++; add(f.x, f.z, f.T.law ? 'cp' : 'nk', f.T.name + ' ' + Math.round(d) + 'м'); });
    const own = (R.parked || []).filter(function (P) { return P.own; })[0]; if (own && me.foot) add(own.x, own.z, 'pk2', 'ТАЧКА ' + Math.round(Math.hypot(own.x - me.x, own.z - me.z)) + 'м');
    (R.sbBots || []).forEach(function (b) { if (!b.dead) add(b.x, b.z, 'fr', esc(b.nick.slice(0, 10)) + ' ' + Math.round(Math.hypot(b.x - me.x, b.z - me.z)) + 'м'); });
  } else { const s0 = R.pkSpot(); add(s0[0], s0[1], 'pk', Math.round(Math.hypot(s0[0] - me.x, s0[1] - me.z)) + 'м', R.role !== 'guard'); }
  if (R.role !== 'guard' && !R.sbx) (R.extra || []).forEach(function (e) { const sp = R.spotOf(e.ptr); add(sp[0], sp[1], 'pk2', Math.round(Math.hypot(sp[0] - me.x, sp[1] - me.z)) + 'м'); });
  if (R.drop && R.drop.on) add(R.drop.x, R.drop.z, 'dr', 'ДРОП');
  (R.nukes || []).forEach(function (N) { if (!N.boom) add(N.x, N.z, 'nk', 'БОМБА', true); });
  if (R.vasya && R.vasya.on && Math.hypot(R.vasya.x - me.x, R.vasya.z - me.z) < 160) add(R.vasya.x, R.vasya.z, 'vs', 'ВАСЯ');
  const SR = R.sr, SRc = SR && SR.car && !SR.car.gone && SR.ph !== 'done' ? SR.car : null; // этап 7.2: уличный гонщик
  if (SRc) add(SRc.x, SRc.z, 'sr', SR.ph === 'offer' ? 'ГОНКА ' + Math.round(Math.hypot(SRc.x - me.x, SRc.z - me.z)) + 'м' : SR.rc.n.toUpperCase(), SR.ph === 'offer');
  const STh = R.stz && R.stz.hint; if (STh) add(STh.x, STh.z, 'stz', 'ЗАНАЧКА? ' + Math.round(Math.hypot(STh.x - me.x, STh.z - me.z)) + 'м'); // этап 7.4: подсказка Васи
  const BQs = R.bq; // этап 7.5: бабушка с корюшкой, потом - Валя
  if (BQs && BQs.ph === 'offer' && BQs.g) add(BQs.g.x, BQs.g.z, 'bq', 'КОРЮШКА ' + Math.round(Math.hypot(BQs.g.x - me.x, BQs.g.z - me.z)) + 'м', true);
  if (BQs && BQs.ph === 'carry' && BQs.s) add(BQs.s.x, BQs.s.z, 'bq', 'ВАЛЯ ' + Math.round(Math.hypot(BQs.s.x - me.x, BQs.s.z - me.z)) + 'м');
  if (R.coop) R.list.forEach(function (c) { if (c.remote && !c.off) add(c.x, c.z, 'fr', esc(String(c.nick || 'друг').slice(0, 10)) + ' ' + Math.round(Math.hypot(c.x - me.x, c.z - me.z)) + 'м' + (c.stars ? ' ' + '★'.repeat(Math.min(5, c.stars)) : '')); }); // этап 7.20: друзья
  if (me.role === 'guard') {
    const g = R.geg; if (g) add(g.x, g.z, 'gg', 'ЖИГА ' + Math.round(Math.hypot(g.x - me.x, g.z - me.z)), true);
    (R.fakes || []).forEach(function (f) { add(f.x, f.z, 'gg', 'ЖИГА?', true); });
    R.cops.forEach(function (c) { if (c !== me) add(c.x, c.z, 'cp', 'ДПС'); });
  } else {
    const near = R.copNear(me.x, me.z), ch = R.city && C.cityHud ? C.cityHud(R) : null;
    R.cops.forEach(function (c) { if (c.wreck > 0) return; add(c.x, c.z, 'cp', c === near ? 'ДПС ' + Math.round(Math.hypot(c.x - me.x, c.z - me.z)) : 'ДПС', c === near); });
    if (ch && ch.zone) add(ch.zone.x, ch.zone.z, 'nk', 'ПОИСК');
    if (ch && ch.heli) add(ch.heli.x, ch.heli.z, 'cp', 'ВЕРТ');
  }
  if (box._h !== html) { box._h = html; box.innerHTML = html; }
}
