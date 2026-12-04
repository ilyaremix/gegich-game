// Песочница (этап 8): противники пешком - гопники (ближний бой), бандиты (стволы, укрытия), патрульные ППС и ОМОН
// (только когда игрок в розыске или напал на них). Логика без зависимостей от игры (tools/test/foes.mjs).
// Мир подаёт интерфейс W: los(x1,y1,z1,x2,y2,z2), free(x,z), move(f, vx, vz, dt) -> упёрся ли, rng(), t (время),
// targets - [{ id, x, y, z, vx, vz, alive, law (законно ли бить его полиции), me (игрок) }].
// Действия ИИ складываются в f.act: {a:'shoot', tgt, hit, head, dmg, burst}, {a:'melee', tgt, dmg, push, clip},
// {a:'say', text}, {a:'alert'} - их исполняет game.js (лучи, урон, звук, анимация).

export const FOE_TYPES = {
  thug: {
    name: 'ГОПНИК', hp: 70, armor: 0, walk: 1.4, run: 5.3, color: '#ff8c42',
    melee: { dmg: [7, 12], rate: 0.85, range: 1.45, clips: ['jab', 'cross', 'kick'] }, gun: null,
    sight: 26, aggro: 16, cover: false, flee: 0.18, law: false,
    names: ['Толян', 'Вован', 'Шнырь', 'Кабан', 'Бык', 'Сиплый', 'Гриня', 'Лёлик'],
    lines: ['Чё, самый умный?', 'Ну всё, тебе хана!', 'Пацаны, наших бьют!', 'Э, стоять!'],
    warn: ['Чё вылупился?', 'Ты с какого района?', 'Проходи, не задерживайся', 'Э, ствол убери!'],
    mug: ['Слышь, есть позвонить?', 'Пакет оставь и иди', 'Сигаретки не будет?', 'Мелочь есть? А если найду?'],
  },
  bandit: {
    name: 'БАНДИТ', hp: 95, armor: 10, walk: 1.5, run: 5.0, color: '#ff5a5f',
    melee: { dmg: [9, 13], rate: 1, range: 1.4, clips: ['cross', 'kick'] },
    gun: { kind: 'pistol', dmg: [6, 10], rate: 0.32, burst: [2, 4], pause: [0.9, 1.6], acc: 0.46, range: 48, aimT: 0.45 },
    sight: 42, aggro: 34, cover: true, flee: 0.15, law: false,
    names: ['Лёха Ствол', 'Жора', 'Барсук', 'Седой', 'Хмурый', 'Валет', 'Рыжий'],
    lines: ['Гасите его!', 'Это наш район!', 'Валим его, пацаны!', 'Обходи слева!', 'Прикрой, захожу справа!'],
    warn: ['Проходи мимо, братан', 'Чё надо?', 'Ствол опусти, по-хорошему', 'Не твоя территория', 'Последний раз говорю - убери пушку'],
  },
  gunner: {
    name: 'БАНДИТ', hp: 110, armor: 25, walk: 1.5, run: 4.8, color: '#ff5a5f',
    melee: { dmg: [9, 13], rate: 1, range: 1.4, clips: ['cross'] },
    gun: { kind: 'rifle', dmg: [5, 8], rate: 0.11, burst: [4, 8], pause: [1.1, 1.9], acc: 0.36, range: 60, aimT: 0.55 },
    sight: 48, aggro: 40, cover: true, flee: 0.1, law: false,
    names: ['Пулемётчик', 'Длинный', 'Калаш', 'Тюлень', 'Гоша Очередь'],
    lines: ['Прикрываю!', 'Получи!', 'Меняю магазин!', 'Не высовывайся!', 'Обходим!'],
    warn: ['Иди куда шёл', 'Не нарывайся', 'Опусти ствол, герой'],
  },
  cop: {
    name: 'ППС', hp: 110, armor: 20, walk: 1.45, run: 5.4, color: '#7bdff2',
    melee: { dmg: [8, 12], rate: 0.95, range: 1.45, clips: ['jab', 'cross'] },
    gun: { kind: 'pistol', dmg: [7, 10], rate: 0.34, burst: [2, 3], pause: [0.8, 1.4], acc: 0.52, range: 50, aimT: 0.4 },
    sight: 48, aggro: 48, cover: true, flee: 0, law: true,
    names: ['сержант Петров', 'мл. сержант Козлов', 'ефрейтор Сидоров', 'лейтенант Орлов', 'сержант Белов'],
    lines: ['Стоять, полиция!', 'Руки за голову!', 'Лицом на землю!', 'Гражданин, пройдёмте!', 'Огонь на поражение!'],
    warn: ['Гражданин, опустите оружие!', 'Оружие на землю!', 'Не дурите, гражданин!'],
    arrest: ['Стоять! Руки за голову!', 'Гражданин, вы задержаны!', 'Не сопротивляться!', 'Лицом к стене!'],
  },
  swat: {
    name: 'ОМОН', hp: 170, armor: 70, walk: 1.5, run: 5.6, color: '#c8b6ff',
    melee: { dmg: [11, 16], rate: 0.9, range: 1.5, clips: ['cross', 'kick'] },
    gun: { kind: 'rifle', dmg: [7, 10], rate: 0.1, burst: [3, 6], pause: [0.8, 1.3], acc: 0.55, range: 70, aimT: 0.4 },
    sight: 60, aggro: 60, cover: true, flee: 0, law: true,
    names: ['боец ОМОН', 'командир группы', 'штурмовик', 'снайпер группы'],
    lines: ['Работаем!', 'Цель на месте!', 'Двое справа, пошли!', 'Бросай оружие!', 'Зачищаем!'],
    warn: ['Оружие на землю!', 'Последнее предупреждение!'],
    arrest: ['Лежать! ОМОН!', 'Руки! Руки покажи!'],
  },
};

const R2 = (r, a, b) => a + r() * (b - a);
function normA(a) { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; }

export function makeFoe(type, x, y, z, rng, id, gang) {
  const T = FOE_TYPES[type], r = rng || Math.random;
  return {
    id: id || 0, type, T, x, y, z, yaw: r() * 6.28, vx: 0, vz: 0, hp: T.hp, hp0: T.hp, armor: T.armor, armor0: T.armor,
    name: T.names[Math.floor(r() * T.names.length)], st: 'idle', stT: 0, tgt: null, hostile: false, alertT: 0,
    home: { x, z }, wp: null, cover: null, peek: null, coverT: 0, gunCd: R2(r, 0.5, 1.5), burst: 0, aimT: 0, meleeCd: 0,
    mel: null, hurtT: 0, knock: null, deadT: 0, losT: 0, los: false, said: -99, lastSeen: null, stuck: 0, crouch: false,
    shooting: 0, showBar: 0, act: [], seen: -99, strafe: r() < 0.5 ? 1 : -1, flinch: 0,
    // 10.2: банда, раздражение (0..1 - до драки), сколько уже во вражде, гоп-стоп, задержание, обход с фланга
    idleClip: ['look', 'talk', 'phone', 'idle', 'talk'][Math.floor(r() * 5)],
    gang: gang || 0, mood: 0, hostT: 0, warned: -99, mugT: 0, mugCd: 10 + r() * 20, arrestT: 0, flank: 0, fired: -99,
  };
}

/** выбрать цель. Полиция: разыскиваемые, кто на неё напал, и стреляющие бандиты. Банды: только кто их довёл (tgtId)
 *  или ближайший игрок/бот, когда банда уже враждебна. Чужие враги (t.foe) банде не цель, пока не напали. */
function pickTarget(f, W) {
  let best = null, bd = 1e9;
  for (const t of W.targets) {
    if (!t.alive || t.foe === f) continue;
    if (f.T.law) {
      if (t.cop) continue;
      if (!t.law && !(f.angry && f.angry === t.id)) continue;
    } else {
      if (t.foe && !(f.tgtId && f.tgtId === t.id)) continue;
      if (t.cop && !(f.tgtId && f.tgtId === t.id)) continue;
    }
    const d = Math.hypot(t.x - f.x, t.z - f.z);
    const lim = f.hostile ? f.T.sight * 1.6 : f.T.aggro;
    if (d < lim && d < bd) { bd = d; best = t; }
  }
  return best;
}

/** 10.2: ближайший игрок/бот рядом - для гоп-стопа и предупреждений (не цель боя) */
function nearPlayer(f, W, r) {
  let best = null, bd = r;
  for (const t of W.targets) { if (!t.alive || t.foe || t.cop || t.car) continue; const d = Math.hypot(t.x - f.x, t.z - f.z); if (d < bd) { bd = d; best = t; } }
  return best;
}
const pickL = (r, a) => a[Math.floor(r() * a.length)];
function sayL(f, W, arr, gap) { if (arr && W.t - f.said > (gap || 4)) { f.said = W.t; f.act.push({ a: 'say', text: pickL(W.rng, arr) }); } }
/** стать враждебным к t: банда узнает (act 'hostile' - game.js поднимает всю банду рядом) */
export function foeProvoke(f, t, W, why) {
  if (f.hostile && f.tgtId === (t && t.id)) return;
  f.hostile = true; f.alertT = 25; f.mood = 1; if (t) { f.tgtId = t.id; if (f.T.law && why !== 'wanted' && why !== 'gang') f.angry = t.id; }
  if (f.st === 'mug' || f.st === 'idle' || f.st === 'patrol') { f.st = 'alert'; f.stT = 0; }
  f.act.push({ a: 'alert' }); f.act.push({ a: 'hostile', gang: f.gang, tgt: t, why: why || '' });
  sayL(f, W, f.T.lines, 2);
}
/** 10.2: что враг замечает, пока не враждебен. Возвращает true, если стал враждебным */
function sense(f, t, d, W, dt) {
  const T = f.T, r = W.rng, aimed = t.armed && t.aimAt === f.id, fired = W.t - (t.fired || -99) < 3;
  if (T.law) {
    if (t.law && d < T.aggro) { foeProvoke(f, t, W, 'wanted'); return true; }
    if (aimed && d < 35) { f.mood += dt * 0.45; sayL(f, W, T.warn, 3); if (f.mood >= 1 && !W.noArrest) { /* 12: в песочнице за прицел не стреляют */ foeProvoke(f, t, W, 'aim'); return true; } }
    else f.mood = Math.max(0, f.mood - dt * 0.15);
    return false;
  }
  if (aimed && d < 35) { f.mood += dt * (f.type === 'thug' ? 0.25 : 0.55); sayL(f, W, T.warn, 3); }
  else if (d < 6) { f.mood += dt * (f.type === 'thug' ? 0.05 : 0.03); if (W.t - f.warned > 12) { f.warned = W.t; sayL(f, W, T.warn, 2); } }
  else f.mood = Math.max(0, f.mood - dt * 0.12);
  if (fired && d < 22) f.mood += dt * 1.6; // стреляют рядом с ними
  if (f.mood >= 1) { foeProvoke(f, t, W, 'mood'); return true; }
  return false;
}

/** поиск укрытия: точка, где цели не видно (за углом дома), и рядом - точка, откуда видно (выглянуть) */
export function findCover(f, tgt, W) {
  const rng = W.rng, ang0 = Math.atan2(f.x - tgt.x, f.z - tgt.z);
  let best = null, bs = 1e9;
  for (const r of [3, 5.5, 8.5]) {
    for (let k = 0; k < 10; k++) {
      const a = ang0 + (k - 4.5) * 0.55 + R2(rng, -0.1, 0.1), cx = f.x + Math.sin(a) * r, cz = f.z + Math.cos(a) * r;
      if (!W.free(cx, cz)) continue;
      if (W.los(tgt.x, tgt.y + 1.5, tgt.z, cx, f.y + 1.1, cz)) continue; // видно - не укрытие
      // рядом точка, откуда цель видна (шаг вбок от стены)
      let pk = null;
      for (const s of [1.4, -1.4, 2.4, -2.4]) {
        const nx = cx + Math.cos(a) * s, nz = cz - Math.sin(a) * s;
        if (W.free(nx, nz) && W.los(tgt.x, tgt.y + 1.5, tgt.z, nx, f.y + 1.5, nz)) { pk = { x: nx, z: nz }; break; }
      }
      if (!pk) continue;
      const dt = Math.hypot(cx - tgt.x, cz - tgt.z), sc = r * 1.2 + Math.abs(dt - 20) * 0.25;
      if (sc < bs) { bs = sc; best = { x: cx, z: cz, peek: pk }; }
    }
    if (best) break;
  }
  return best;
}

/** обход препятствий: направление к цели, если упирается в стену - веер ±45/±90° */
export function steer(f, tx, tz, W) {
  let dx = tx - f.x, dz = tz - f.z; const d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d;
  const look = 1.6;
  if (W.free(f.x + dx * look, f.z + dz * look)) return [dx, dz];
  for (const a of [0.7, -0.7, 1.4, -1.4, 2.1, -2.1]) {
    const s = a * f.strafe, c = Math.cos(s), n = Math.sin(s), x = dx * c - dz * n, z = dx * n + dz * c;
    if (W.free(f.x + x * look, f.z + z * look)) return [x, z];
  }
  return [-dx, -dz];
}

/** урон врагу. Возвращает {dmg, armor, dead} */
export function foeDamage(f, dmg, armorDmg, src) {
  if (f.st === 'dead') return { dmg: 0, dead: false };
  if (armorDmg > 0) f.armor = Math.max(0, f.armor - armorDmg);
  f.hp -= dmg; f.showBar = 4; f.hostile = true; f.alertT = 30; f.mood = 1;
  if (src && src.id !== undefined && src.id !== 'ff') { if (f.T.law) f.angry = src.id; if (f.tgtId !== src.id) { f.tgtId = src.id; f.act.push({ a: 'hostile', gang: f.gang, tgt: { id: src.id }, why: 'hit' }); } }
  if (f.hp <= 0) { f.hp = 0; f.st = 'dead'; f.stT = 0; f.deadT = 0; f.act.push({ a: 'die' }); return { dmg, dead: true }; }
  f.flinch = 0.32;
  return { dmg, dead: false };
}

/** Звук выстрела рядом: все настораживаются и смотрят туда; банда звереет, только если стреляли совсем рядом (< 18 м),
 *  полиция - если стрелок в розыске (src.law). src.id - кто стрелял (цель для мести) */
export function foeHear(foes, x, z, r, src) {
  for (const f of foes) {
    if (f.st === 'dead') continue;
    const d = Math.hypot(f.x - x, f.z - z); if (d > r) continue;
    if (!f.T.law) { if (d < 18 && src && src.id !== undefined) { f.mood = Math.min(1, f.mood + 0.55); if (f.mood >= 1) { f.hostile = true; f.alertT = 25; f.tgtId = src.id; f.act.push({ a: 'hostile', gang: f.gang, tgt: { id: src.id }, why: 'shot' }); } } else f.alertT = Math.max(f.alertT, 12); }
    else if (src && src.law) { f.hostile = true; f.alertT = 25; }
    else f.alertT = Math.max(f.alertT, 15);
    f.lastSeen = { x, z };
    if (f.st === 'idle' || f.st === 'patrol' || f.st === 'mug') { f.st = 'alert'; f.stT = 0; f.act.push({ a: 'alert' }); }
  }
}

/** Кадр ИИ одного врага */
export function foeTick(f, dt, W) {
  f.act.length = 0; f.stT += dt; f.showBar = Math.max(0, f.showBar - dt);
  if (f.st === 'dead') { f.deadT += dt; if (f.knock) knockTick(f, dt, W); return; }
  if (f.knock) { knockTick(f, dt, W); return; }
  if (f.flinch > 0) { f.flinch -= dt; f.vx *= 0.8; f.vz *= 0.8; W.move(f, f.vx, f.vz, dt); return; }
  if (f.meleeCd > 0) f.meleeCd -= dt;
  if (f.alertT > 0) { f.alertT -= dt; if (f.alertT <= 0 && f.st !== 'patrol') { f.hostile = false; f.mood = 0; f.tgtId = undefined; f.st = 'patrol'; f.stT = 0; } }
  const T = f.T, r = W.rng;
  f.hostT = f.hostile ? f.hostT + dt : 0; if (f.mugCd > 0) f.mugCd -= dt;
  // цель
  f.losT -= dt;
  if (f.losT <= 0) {
    f.losT = 0.3 + r() * 0.15;
    const t = (f.tgtId !== undefined && W.targets.find((q) => q.id === f.tgtId && q.alive)) || pickTarget(f, W);
    f.tgt = t || null;
    f.los = !!t && W.los(f.x, f.y + (f.crouch ? 1.1 : 1.55), f.z, t.x, t.y + 1.3, t.z);
    if (t && f.los) {
      f.lastSeen = { x: t.x, z: t.z }; f.seen = W.t;
      if (f.hostile) f.alertT = Math.max(f.alertT, 12);
      if (!f.hostile && T.law && t.foe && t.law) foeProvoke(f, t, W, 'gang'); // 10.2: полиция видит стреляющего бандита
    }
    // 10.2: не враждебен - присматривается: подошёл вплотную, целится, стреляет рядом - раздражение растёт, сначала предупреждают
    if (!f.hostile) {
      const q = nearPlayer(f, W, 40);
      if (q && W.los(f.x, f.y + 1.55, f.z, q.x, q.y + 1.3, q.z)) { if (sense(f, q, Math.hypot(q.x - f.x, q.z - f.z), W, f.losT + 0.0001 > 0 ? 0.35 : 0.35)) { f.tgt = q; f.los = true; f.lastSeen = { x: q.x, z: q.z }; f.seen = W.t; } }
      else f.mood = Math.max(0, f.mood - 0.04);
      // гопник: гоп-стоп - подходит и просит «позвонить»
      if (!f.hostile && f.type === 'thug' && f.st !== 'mug' && f.mugCd <= 0 && q && Math.hypot(q.x - f.x, q.z - f.z) < 13 && !q.armed && r() < 0.35) { f.st = 'mug'; f.stT = 0; f.mugT = 0; f.mugTgt = q.id; }
    }
  }
  const t = f.tgt, hostile = f.hostile && t;
  // ближний бой идёт до конца
  if (f.mel) {
    f.mel.t += dt;
    const k = f.mel;
    if (!k.done && k.t >= k.hit) {
      k.done = true;
      if (t && Math.hypot(t.x - f.x, t.z - f.z) < T.melee.range + 0.5) f.act.push({ a: 'melee', tgt: t, dmg: R2(r, T.melee.dmg[0], T.melee.dmg[1]) * (k.clip === 'kick' ? 1.5 : 1), push: k.clip === 'kick' ? 7 : 2.5, clip: k.clip });
    }
    if (k.t >= k.dur) f.mel = null;
    f.vx *= 0.85; f.vz *= 0.85; W.move(f, f.vx, f.vz, dt);
    if (t) f.yaw = turnTo(f.yaw, Math.atan2(t.x - f.x, t.z - f.z), dt * 8);
    return;
  }
  // бегство раненого
  if (hostile && T.flee > 0 && (f.hp < f.hp0 * T.flee || (f.hp < f.hp0 * 0.55 && (W.gangLoss && W.gangLoss[f.gang] || 0) >= 2)) && f.st !== 'flee') { f.st = 'flee'; f.stT = 0; f.act.push({ a: 'say', text: 'Всё, всё, ухожу!' }); }
  let mx = 0, mz = 0, sp = 0; f.crouch = false; f.shooting = Math.max(0, f.shooting - dt);
  if (f.st === 'flee') {
    if (t) { const s = steer(f, f.x * 2 - t.x, f.z * 2 - t.z, W); mx = s[0]; mz = s[1]; } sp = T.run;
    if (f.stT > 9) { f.st = 'patrol'; f.hostile = false; }
  } else if (!hostile) {
    // спокойно: стоит, гуляет вокруг «дома»
    const mq = f.st === 'mug' ? W.targets.find((q) => q.id === f.mugTgt && q.alive) : null;
    if (f.st === 'mug' && mq) {
      const d = Math.hypot(mq.x - f.x, mq.z - f.z); f.mugT += dt;
      if (d > 2) { const s = steer(f, mq.x, mq.z, W); mx = s[0]; mz = s[1]; sp = d > 6 ? T.walk * 2.2 : T.walk; }
      else if (f.mugT < 99) { f.mugT = Math.max(f.mugT, 0.01); sayL(f, W, T.mug, 5); }
      if (mq.armed && mq.aimAt === f.id) { f.st = 'flee'; f.stT = 0; f.mugCd = 60; f.act.push({ a: 'say', text: pickL(r, ['Всё-всё, братан, шучу!', 'Тихо-тихо, я пошёл', 'Ты чё, я просто спросить!']) }); }
      else if (d > 15 || f.mugT > 14) { f.st = 'patrol'; f.stT = 0; f.mugCd = 45; f.mood = 0; f.act.push({ a: 'say', text: pickL(r, ['Ну и вали!', 'Жадина!', 'Ещё встретимся...']) }); }
      else if (f.mugT > 7 && d < 3.2) foeProvoke(f, mq, W, 'mug');
      if (mq) f.yaw = turnTo(f.yaw, Math.atan2(mq.x - f.x, mq.z - f.z), dt * 6);
    } else if (f.st === 'alert' && f.lastSeen) {
      const d = Math.hypot(f.lastSeen.x - f.x, f.lastSeen.z - f.z);
      if (d > 2.5 && f.stT < 10) { const s = steer(f, f.lastSeen.x, f.lastSeen.z, W); mx = s[0]; mz = s[1]; sp = T.run * 0.55; } else { f.st = 'patrol'; f.stT = 0; }
    } else {
      if (!f.wp || f.stT > 12 || Math.hypot(f.wp.x - f.x, f.wp.z - f.z) < 1.2) {
        f.stT = 0; f.st = r() < 0.4 ? 'idle' : 'patrol';
        for (let k = 0; k < 6; k++) { const a = r() * 6.28, d = 4 + r() * 14, x = f.home.x + Math.sin(a) * d, z = f.home.z + Math.cos(a) * d; if (W.free(x, z)) { f.wp = { x, z }; break; } }
      }
      if (f.st === 'patrol' && f.wp) { const s = steer(f, f.wp.x, f.wp.z, W); mx = s[0]; mz = s[1]; sp = T.walk; }
    }
  } else {
    const d = Math.hypot(t.x - f.x, t.z - f.z);
    let G = T.gun;
    // 10.2: при одной звезде полиция задерживает, а не стреляет - если человек не целится в неё, не стреляет и пешком
    const soft = !W.noArrest && T.law && t.me !== undefined && !t.foe && (t.stars || 0) <= 1 && !t.car && !(t.armed && t.aimAt === f.id) && W.t - (t.fired || -99) > 4 && f.angry !== t.id;
    if (soft) {
      G = null; f.burst = 0;
      if (d > 1.6) { const s = steer(f, t.x + t.vx * 0.4, t.z + t.vz * 0.4, W); mx = s[0]; mz = s[1]; sp = d > 5 ? T.run : T.walk * 1.6; f.st = 'chase'; f.arrestT = 0; }
      else {
        const tv = Math.hypot(t.vx || 0, t.vz || 0);
        if (tv < 1.4) { f.arrestT += dt; f.st = 'arrest'; if (f.arrestT > 1.6) { f.act.push({ a: 'arrest', tgt: t }); f.arrestT = -4; } }
        else if (f.meleeCd <= 0) { const cl = 'jab'; f.mel = { clip: cl, t: 0, hit: 0.16, dur: 0.42, done: false }; f.meleeCd = 1.1 + r() * 0.5; f.act.push({ a: 'swing', clip: cl }); }
      }
      if (W.t - f.said > 5) sayL(f, W, T.arrest, 5);
    } else
    if (!G || d < T.melee.range + 0.9) {
      // гопник: бежит и бьёт
      if (d > T.melee.range) { const s = steer(f, t.x + t.vx * 0.3, t.z + t.vz * 0.3, W); mx = s[0]; mz = s[1]; sp = d > 6 ? T.run : T.run * 0.7; f.st = 'chase'; }
      else if (f.meleeCd <= 0) {
        const cl = T.melee.clips[Math.floor(r() * T.melee.clips.length)];
        f.mel = { clip: cl, t: 0, hit: cl === 'kick' ? 0.36 : 0.16, dur: cl === 'kick' ? 0.8 : 0.42, done: false };
        f.meleeCd = T.melee.rate + r() * 0.4; f.st = 'melee'; f.act.push({ a: 'swing', clip: cl });
      }
      if (G && d >= T.melee.range + 0.9) { /* ствол есть, но цель вплотную - бьём */ }
    } else {
      // стрелок: укрытие -> выглянуть -> очередь; без укрытия - стрейф на дистанции
      f.coverT -= dt;
      if (T.cover && f.coverT <= 0 && f.los) {
        f.coverT = 3.5 + r() * 2.5;
        const c = W.coverCalls === undefined || W.coverCalls > 0 ? findCover(f, t, W) : null; if (W.coverCalls !== undefined) W.coverCalls--;
        f.cover = c; if (c) { f.st = 'tocover'; f.stT = 0; }
      }
      if (f.st === 'tocover' && f.stuck > 0.8) { f.cover = null; f.st = 'fight'; f.stT = 0; f.coverT = 4; f.stuck = 0; } // 10.2: к укрытию не пройти - воюет так
      if (f.st === 'tocover' && f.cover) {
        const dc = Math.hypot(f.cover.x - f.x, f.cover.z - f.z);
        if (dc > 0.6 && f.stT < 4) { const s = steer(f, f.cover.x, f.cover.z, W); mx = s[0]; mz = s[1]; sp = T.run; }
        else { f.st = 'cover'; f.stT = 0; }
      } else if (f.st === 'cover' && f.cover) {
        f.crouch = true; const hold = 1.1 + r() * 0.04;
        if (f.stT > hold + (f.hp < f.hp0 * 0.5 ? 0.8 : 0)) { f.st = 'peek'; f.stT = 0; f.aimT = 0; }
        const dc = Math.hypot(f.cover.x - f.x, f.cover.z - f.z); if (dc > 0.3) { const s = steer(f, f.cover.x, f.cover.z, W); mx = s[0]; mz = s[1]; sp = T.walk * 1.5; }
      } else if (f.st === 'peek' && f.cover) {
        const pk = f.cover.peek, dp = Math.hypot(pk.x - f.x, pk.z - f.z);
        if (dp > 0.35) { const s = steer(f, pk.x, pk.z, W); mx = s[0]; mz = s[1]; sp = T.walk * 1.7; }
        if (f.stT > 2.6 + r() * 0.05 && f.burst <= 0) { f.st = 'cover'; f.stT = 0; }
      } else {
        // нет укрытия: держит дистанцию 12-30 м, бочком
        f.st = 'fight';
        const want = G.kind === 'rifle' ? 22 : 15;
        const ux = (t.x - f.x) / (d || 1), uz = (t.z - f.z) / (d || 1);
        let fx = d > want + 6 ? 1 : d < want - 7 ? -0.8 : 0;
        if (!f.los) fx = 1;
        mx = ux * fx + uz * f.strafe * 0.7; mz = uz * fx - ux * f.strafe * 0.7;
        if (f.flank) { // 10.2: обход - точка на дуге вокруг цели, сбоку от остальных
          const a0 = Math.atan2(f.x - t.x, f.z - t.z) + f.flank * 0.9, px = t.x + Math.sin(a0) * want, pz = t.z + Math.cos(a0) * want, dd = Math.hypot(px - f.x, pz - f.z) || 1;
          if (dd > 3) { mx = (px - f.x) / dd; mz = (pz - f.z) / dd; fx = 1; } }
        if (f.stuck > 0.6) { f.strafe = -f.strafe; f.stuck = 0; }
        const s = steer(f, f.x + mx * 3, f.z + mz * 3, W); mx = s[0]; mz = s[1]; sp = fx > 0 ? T.run * 0.8 : T.walk * 1.6;
        if (f.stT > 4 && !f.los) { f.cover = null; f.coverT = 0; }
      }
      // огонь
      const canShoot = f.los && d < G.range && f.st !== 'tocover' && !(f.st === 'cover');
      if (canShoot) {
        f.aimT += dt;
        if (f.burst > 0) {
          f.gunCd -= dt;
          if (f.gunCd <= 0) {
            f.gunCd = G.rate; f.burst--; f.shooting = 0.25; f.fired = W.t;
            const mv = Math.hypot(t.vx || 0, t.vz || 0), acc = G.acc * Math.max(0.25, 1 - d / (G.range * 1.4)) * (mv > 3 ? 0.7 : 1) * (t.cover ? 0.5 : 1) * Math.min(1, 0.3 + f.hostT * 0.18); // 10.2: пристрелка
            const hit = r() < acc, head = hit && r() < 0.08;
            f.act.push({ a: 'shoot', tgt: t, hit, head, dmg: R2(r, G.dmg[0], G.dmg[1]) * (head ? 1.8 : 1), kind: G.kind });
            if (f.burst <= 0) { f.gunCd = R2(r, G.pause[0], G.pause[1]); if (f.st === 'peek' && r() < 0.6) { f.st = 'cover'; f.stT = 0; } }
          }
        } else if (f.aimT > G.aimT) {
          f.gunCd -= dt; if (f.gunCd <= 0) { f.burst = Math.floor(R2(r, G.burst[0], G.burst[1] + 1)); f.gunCd = 0; }
        }
      } else { f.aimT = 0; f.burst = 0; }
      if (!f.los && f.lastSeen && f.st !== 'cover' && f.st !== 'tocover' && W.t - f.seen > 2.5) {
        const s = steer(f, f.lastSeen.x, f.lastSeen.z, W); mx = s[0]; mz = s[1]; sp = T.run * 0.75; f.st = 'hunt';
        if (W.t - f.seen > 9) { f.lastSeen = null; }
      }
    }
    if (W.t - f.said > 9 && r() < dt * 0.15) { f.said = W.t; f.act.push({ a: 'say', text: T.lines[Math.floor(r() * T.lines.length)] }); }
  }
  // движение и поворот
  const acc = Math.min(1, dt * 8);
  f.vx += (mx * sp - f.vx) * acc; f.vz += (mz * sp - f.vz) * acc;
  const blocked = W.move(f, f.vx, f.vz, dt);
  f.stuck = blocked && sp > 0 ? f.stuck + dt : Math.max(0, f.stuck - dt);
  const facing = hostile && (f.los || f.shooting > 0) && f.st !== 'flee' ? Math.atan2(t.x - f.x, t.z - f.z) : (Math.hypot(f.vx, f.vz) > 0.3 ? Math.atan2(f.vx, f.vz) : f.yaw);
  f.yaw = turnTo(f.yaw, facing, dt * 7);
}

function turnTo(a, b, k) { return a + normA(b - a) * Math.min(1, k); }

/** отброс (тяжёлый удар, дробь, взрыв): полёт, удар о землю, подъём (или смерть) */
export function foeKnock(f, vx, vy, vz) {
  f.knock = { t: 0, vy, air: true, land: 0 }; f.vx = vx; f.vz = vz; f.mel = null; f.burst = 0;
}
function knockTick(f, dt, W) {
  const k = f.knock; k.t += dt;
  if (k.air) {
    k.vy -= 20 * dt; f.y += k.vy * dt; W.move(f, f.vx, f.vz, dt);
    const g = W.ground ? W.ground(f.x, f.z, f.y) : 0;
    if (f.y <= g && k.vy < 0) { f.y = g; k.air = false; k.land = 0; f.vx *= 0.3; f.vz *= 0.3; f.act.push({ a: 'land' }); }
  } else {
    k.land += dt; f.vx *= 0.9; f.vz *= 0.9; W.move(f, f.vx, f.vz, dt);
    if (f.st !== 'dead' && k.land > 1.6) { f.knock = null; f.st = 'alert'; f.stT = 0; f.hostile = true; f.alertT = 20; }
    if (f.st === 'dead' && k.land > 0.2) f.knock = null;
  }
}

/** клип толпы по состоянию врага */
export function foeClip(f) {
  if (f.st === 'dead') return f.knock && f.knock.air ? 'airfall' : (f.deathClip || 'death');
  if (f.knock) return f.knock.air ? 'airfall' : f.knock.land < 0.7 ? 'impact' : 'getup';
  if (f.flinch > 0) return f.hitHead ? 'hithead' : 'knock';
  if (f.mel) return f.mel.clip;
  const sp = Math.hypot(f.vx, f.vz);
  if (f.crouch && sp < 0.6) return 'crouch';
  if (f.shooting > 0) return 'shoot';
  if (f.st === 'mug' && sp < 0.6) return 'talk';
  if (f.st === 'arrest') return 'aim';
  if (f.hostile && f.T.gun && f.los && sp < 2.2) return 'aim';
  if (sp > 4.2) return 'sprint';
  if (sp > 2.2) return 'jog';
  if (sp > 0.25) return 'walk';
  return f.hostile ? 'aim' : (f.idleClip || 'look');
}
