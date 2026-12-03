// Этап 8: арсенал и ИИ врагов без браузера. node tools/test/arsenal.mjs
import { Arsenal, WEAPONS, WIDX, spreadDirs, dmgAt, hitDamage, meleeTargets, rayPerson } from '../../game/src/play/arsenal.js';
import { FOE_TYPES, makeFoe, foeTick, foeDamage, foeHear, foeKnock, foeClip, findCover, steer } from '../../game/src/play/foes.js';

let n = 0, bad = 0;
const ok = (c, m) => { n++; if (!c) { bad++; console.log('НЕ ОК:', m); } };
let seed = 7; const rng = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const run = (A, sec, trig, heavy, dt = 1 / 60) => { const ev = []; for (let t = 0; t < sec; t += dt) ev.push(...A.update(dt, typeof trig === 'function' ? trig(t) : trig, typeof heavy === 'function' ? heavy(t) : !!heavy, false, false)); return ev; };

// 1. оружие: 6 штук, клавиши 1-6
ok(WEAPONS.length === 6, '6 видов оружия');
ok(['fist', 'knife', 'deagle', 'ak', 'shotgun', 'rpg'].every((id, i) => WIDX[id] === i), 'порядок 1-6');
// 2. автомат: очередь, обойма 30, бесконечная перезарядка
{ const A = new Arsenal(rng); A.select(3); run(A, 0.4, false); const ev = run(A, 60, true); const fires = ev.filter((e) => e.e === 'fire').length, rel = ev.filter((e) => e.e === 'reloaded').length;
  ok(fires > 200, 'АК за минуту стреляет сотни раз (бесконечные патроны): ' + fires); ok(rel >= 6, 'перезаряжается сама: ' + rel);
  const r1 = ev.findIndex((e) => e.e === 'reload'), f30 = ev.filter((e, i) => i < r1 && e.e === 'fire').length; ok(f30 === 30, 'обойма 30: ' + f30);
  const rate = fires / 60; ok(rate > 5 && rate < 11, 'темп с перезарядкой ' + rate.toFixed(1)); }
// 3. пистолет одиночными: держишь - один выстрел
{ const A = new Arsenal(rng); run(A, 0.4, false); const ev = run(A, 1, true); ok(ev.filter((e) => e.e === 'fire').length === 1, 'Desert Eagle: зажал - один выстрел');
  const ev2 = run(A, 2, (t) => Math.floor(t / 0.1) % 2 === 0); const f2 = ev2.filter((e) => e.e === 'fire').length; ok(f2 >= 5 && f2 <= 8, 'щёлкаешь - темп 0,3 с: ' + f2); }
// 4. дробовик: 8 лучей, разлёт, помпа
{ const A = new Arsenal(rng); A.select(4); run(A, 0.4, false); const ev = run(A, 0.05, true); const f = ev.find((e) => e.e === 'fire');
  ok(f && f.dirs.length === 8, 'дробь 8 лучей'); ok(ev.some((e) => e.e === 'pump'), 'помпа');
  const sp = Math.max(...f.dirs.map((d) => Math.hypot(d[0], d[1]))); ok(sp > 0.02 && sp <= 0.07 + 1e-9, 'разлёт дроби ' + sp.toFixed(3));
  ok(dmgAt(WEAPONS[4], 5) === 13 && dmgAt(WEAPONS[4], 40) < 5, 'дробь слабеет с расстоянием'); }
// 5. РПГ: один выстрел - перезарядка
{ const A = new Arsenal(rng); A.select(5); run(A, 0.4, false); const ev = run(A, 3, (t) => Math.floor(t / 0.2) % 2 === 0); ok(ev.filter((e) => e.e === 'fire').length === 2, 'РПГ: выстрел, перезарядка 2,25 с, выстрел'); }
// 6. кулаки: комбо 3 удара + сильный удар
{ const A = new Arsenal(rng); A.select(0); run(A, 0.4, false);
  const ev = run(A, 1.6, (t) => [0.0, 0.25, 0.6].some((s) => t >= s && t < s + 0.05));
  const sw = ev.filter((e) => e.e === 'swing').map((e) => e.s.clip), hits = ev.filter((e) => e.e === 'hit').length;
  ok(sw.join() === 'jab,cross,hook', 'комбо jab-cross-hook: ' + sw.join()); ok(hits === 3, 'три удара попадают по таймингу: ' + hits);
  const ev2 = run(A, 1.2, false, (t) => t < 0.05); ok(ev2.some((e) => e.e === 'swing' && e.heavy && e.s.clip === 'kick'), 'сильный удар - пинок');
  ok(WEAPONS[0].heavy.push > 10, 'пинок отбрасывает'); }
// 7. нож
{ const A = new Arsenal(rng); A.select(1); run(A, 0.4, false); const ev = run(A, 0.5, (t) => t < 0.05); ok(ev.some((e) => e.e === 'hit' && e.s.dmg >= 28), 'нож режет'); }
// 8. перезарядка вручную, смена оружия прерывает её
{ const A = new Arsenal(rng); A.select(3); run(A, 0.4, false); run(A, 0.3, true); ok(A.reload(), 'R - перезарядка'); ok(!A.reload(), 'повторно не начинается'); A.select(2); ok(A.rel === 0, 'смена ствола отменяет перезарядку'); }
// 9. урон: голова x2, броня берёт часть
{ const w = WEAPONS[2]; const h = hitDamage(w, 50, true, 50), b = hitDamage(w, 50, false, 50); ok(h.crit && Math.abs(h.dmg - 110) < 1e-6, 'крит в голову ' + h.dmg); ok(b.armorDmg > 0 && b.dmg < 50, 'броня поглощает'); }
// 10. лучи: голова и тело
{ const h = rayPerson(0, 1.62, 10, 0, 0, -1, 0, 0, 0, false); ok(h && h.head, 'луч в голову'); const b = rayPerson(0, 1.0, 10, 0, 0, -1, 0, 0, 0, false); ok(b && !b.head, 'луч в тело'); const m = rayPerson(1, 1.0, 10, 0, 0, -1, 0, 0, 0, false); ok(!m, 'мимо'); const c = rayPerson(0, 1.62, 10, 0, 0, -1, 0, 0, 0, true); ok(!c, 'присел - над головой мимо'); }
// 11. ближний бой: сектор и досягаемость
{ const t = meleeTargets({ x: 0, z: 0, a: 0 }, WEAPONS[0].combo[0], [{ x: 0, z: -1.5 }, { x: 0, z: 1.5 }, { x: 0, z: -4 }, { x: 1.2, z: -1 }]); ok(t.map((q) => q.i).join() === '0,3', 'по тем, кто впереди и рядом: ' + t.map((q) => q.i).join()); }

// ---------- ИИ ----------
// мир: улица вдоль z, дома при |x| > 10 (кроме ниши-укрытия)
const FREE = (x, z) => Math.abs(x) < 10 || (x > 10 && x < 14 && z > -3 && z < 3) || (x > 11.4 && x < 16 && z >= 3 && z < 8); // улица, ниша и карман за стеной
const W = { rng, t: 0, targets: [], free: FREE, los: (x1, y1, z1, x2, y2, z2) => { for (let k = 1; k < 40; k++) { const f = k / 40; if (!FREE(x1 + (x2 - x1) * f, z1 + (z2 - z1) * f)) return false; } return true; },
  move: (f, vx, vz, dt) => { const nx = f.x + vx * dt, nz = f.z + vz * dt; if (W.free(nx, nz)) { f.x = nx; f.z = nz; return false; } return true; }, ground: () => 0 };
const P = { id: 'me', x: 0, y: 0, z: 0, vx: 0, vz: 0, alive: true, law: false, me: true, armed: false, aimAt: null, stars: 0 };
const sim = (foes, sec, fn) => { const acts = []; for (let t = 0; t < sec; t += 1 / 30) { W.t = t; W.targets = [P]; W.coverCalls = 2; for (const f of foes) { foeTick(f, 1 / 30, W); acts.push(...f.act.map((a) => ({ ...a, f: f.type }))); } if (fn) fn(t); } return acts; };
// 12. гопник бежит и бьёт
{ const f = makeFoe('thug', 0, 0, 12, rng, 1); f.mugCd = 0; const a = sim([f], 6); ok(!a.some((q) => q.a === 'melee'), '10.2: гопник не бьёт с порога'); ok(f.st === 'mug' && Math.hypot(f.x, f.z) < 3, 'гоп-стоп: подошёл - ' + f.st + ' ' + Math.hypot(f.x, f.z).toFixed(1)); ok(a.some((q) => q.a === 'say'), 'просит «позвонить»'); const b = sim([f], 6); ok(b.some((q) => q.a === 'melee'), 'не ушёл - бьёт'); }
{ const f = makeFoe('thug', 0, 0, 12, rng, 11); f.mugCd = 0; sim([f], 3); P.armed = true; P.aimAt = 11; sim([f], 1.5); ok(f.st === 'flee', 'на ствол - «всё-всё, шучу» и бежит: ' + f.st); P.armed = false; P.aimAt = null; }
// 13. бандит не стреляет без повода; навёл ствол - предупреждает и стреляет; первые выстрелы мимо чаще
{ const f = makeFoe('bandit', 0, 0, 25, rng, 2); let a = sim([f], 6); ok(!a.some((q) => q.a === 'shoot'), '10.2: бандит без повода не стреляет'); P.armed = true; P.aimAt = 2; a = sim([f], 20); P.armed = false; P.aimAt = null; const sh = a.filter((q) => q.a === 'shoot'); ok(a.some((q) => q.a === 'say'), 'сначала предупреждает'); ok(sh.length >= 4, 'держишь на прицеле - стреляет: ' + sh.length); P.armed = true; P.aimAt = 2; const a2 = sim([f], 20); P.armed = false; P.aimAt = null; const sh2 = sh.concat(a2.filter((q) => q.a === 'shoot')); ok(sh2.some((q) => q.hit) && sh2.some((q) => !q.hit), 'есть попадания и промахи: ' + sh2.filter((q) => q.hit).length + '/' + sh2.length); ok(Math.hypot(f.x, f.z) > 6, 'держит дистанцию'); }
{ const f = makeFoe('bandit', 0, 0, 25, rng, 12); foeDamage(f, 10, 0, { id: 'me' }); ok(f.act.some((q) => q.a === 'hostile' && q.gang === f.gang), 'ранили - зовёт банду (act hostile)'); }
// 14. полиция: без розыска не трогает; одна звезда - задерживает без стрельбы; две - стреляет; целишься в неё - предупреждает, потом стреляет
{ const f = makeFoe('cop', 0, 0, 20, rng, 3); let a = sim([f], 4); ok(!a.some((q) => q.a === 'shoot'), 'ППС не стреляет без розыска'); P.law = true; P.stars = 1; a = sim([f], 10); ok(!a.some((q) => q.a === 'shoot') && a.some((q) => q.a === 'arrest'), '1 звезда: задерживает, не стреляет'); P.stars = 2; f.st = 'alert'; f.x = 0; f.z = 20; a = sim([f], 6); ok(a.some((q) => q.a === 'shoot'), '2 звезды: стреляет'); P.law = false; P.stars = 0; }
{ const f = makeFoe('cop', 0, 0, 20, rng, 13); P.armed = true; P.aimAt = 13; const a = sim([f], 7); P.armed = false; P.aimAt = null; const si = a.findIndex((q) => q.a === 'say'), sh = a.findIndex((q) => q.a === 'shoot'); ok(si >= 0 && sh > si, 'на прицеле: «опустите оружие», потом огонь'); }
// 15. полиция стреляет в бандита, который стреляет (цель foe), бандит отвечает
{ const c = makeFoe('cop', 0, 0, 20, rng, 14), bf = { id: 'f99', x: 0, y: 0, z: 30, vx: 0, vz: 0, alive: true, law: true, foe: { id: 99 } }; const acts = []; for (let t = 0; t < 6; t += 1 / 30) { W.t = t; W.targets = [P, bf]; foeTick(c, 1 / 30, W); acts.push(...c.act); } ok(acts.some((q) => q.a === 'shoot' && q.tgt === bf), 'ППС стреляет в стреляющего бандита'); ok(!acts.some((q) => q.a === 'shoot' && q.tgt === P), 'а в игрока - нет'); }
{ const b = makeFoe('bandit', 0, 0, 60, rng, 4), c = makeFoe('cop', 0, 0, 60, rng, 5); foeHear([b, c], 0, 0, 70, { law: false, id: 'me' }); ok(!b.hostile && !c.hostile && b.st === 'alert', '10.2: выстрел вдали - насторожились, но не в бой'); const b2 = makeFoe('bandit', 0, 0, 10, rng, 15); foeHear([b2], 0, 0, 70, { law: false, id: 'me' }); foeHear([b2], 0, 0, 70, { law: false, id: 'me' }); ok(b2.hostile && b2.tgtId === 'me', 'стреляешь рядом с бандой - в бой'); }
// 16. укрытие: в нише цель не видна, рядом точка, откуда видна
{ const f = makeFoe('bandit', 12.5, 0, 1, rng, 6); P.x = -6; P.z = -4; const c = findCover(f, P, W); ok(!!c, 'нашёл укрытие'); if (c) { ok(!W.los(P.x, 1.5, P.z, c.x, 1.1, c.z), 'в укрытии не видно'); ok(W.los(P.x, 1.5, P.z, c.peek.x, 1.5, c.peek.z), 'из точки выглянуть - видно'); } P.x = 0; P.z = 0; }
// 17. урон, смерть, отброс
{ const f = makeFoe('thug', 0, 0, 5, rng, 7); const r = foeDamage(f, 30, 0, { id: 'me' }); ok(!r.dead && f.hp === 40 && f.hostile, 'ранен и зол'); foeKnock(f, 5, 4, 0); sim([f], 0.4); ok(foeClip(f) === 'airfall' || foeClip(f) === 'impact', 'летит от удара'); const r2 = foeDamage(f, 50, 0); ok(r2.dead && f.st === 'dead', 'убит'); sim([f], 3); ok(foeClip(f) === 'death', 'лежит'); }
// 18. клипы по состоянию
{ const f = makeFoe('bandit', 0, 0, 10, rng, 8); f.crouch = true; ok(foeClip(f) === 'crouch', 'в укрытии сидит'); f.crouch = false; f.vx = 5; ok(foeClip(f) === 'sprint', 'бежит'); }
// 19. обход стены
{ const f = makeFoe('thug', 9, 0, 12, rng, 9); const d = steer(f, 30, 12, W); ok(!(d[0] > 0.9), 'не лезет в стену'); }
// 20. ОМОН крепче и в броне
ok(FOE_TYPES.swat.hp > FOE_TYPES.cop.hp && FOE_TYPES.swat.armor > 50, 'ОМОН крепче');

console.log(bad ? `ошибок: ${bad} из ${n}` : `всё хорошо: ${n} проверок`);
process.exit(bad ? 1 : 0);
