// Разводные мосты без браузера (этап 5.4): поиск пролёта над водой, расписание, земля на крыльях, вода между ними, рёбра графа.
//   node tools/test/bridges.mjs
import { findSpans, spanState, spansTick, spanGround, spanAt, spanEdges, SCHED, MAXA, STEEP } from '../../game/src/world/bridges.js';

let n = 0, bad = 0;
function ok(c, m) { n++; if (!c) { bad++; console.log('FAIL', m); } }

// река шириной 400 м поперёк оси z (x любое): вода при 100 < z < 500; мост - две проезжие части вдоль z
const inWater = (x, z) => z > 100 && z < 500 && Math.abs(x) < 2000;
const bridges = [
  { name: 'Троицкий мост', w: 18, pts: [[-8, 0], [-8, 600]] },
  { name: 'Троицкий мост', w: 18, pts: [[8, 600], [8, 0]] },
  { name: 'Аничков мост', w: 14, pts: [[300, 0], [300, 40]] },
];
const S = findSpans(bridges, inWater);
ok(S.length === 1 && S[0].name === 'Троицкий мост', 'нашёлся только Троицкий (разводной): ' + S.map((s) => s.name));
const sp = S[0];
ok(sp.z > 100 + sp.L && sp.z < 500 - sp.L, 'пролёт над водой (z = ' + sp.z.toFixed(1) + ')');
ok(Math.abs(sp.x) < 1 && sp.hw > 16 && sp.hw < 20, 'пролёт накрывает обе проезжие части (hw = ' + sp.hw.toFixed(1) + ')');

// расписание: предупреждение, подъём, разведён, опускание, сведён; цикл повторяется
const t0 = sp.off;
ok(spanState(sp, t0 + 1).st === 'warn' && spanState(sp, t0 + 1).a === 0, 'сначала предупреждение, мост ещё сведён');
const r1 = spanState(sp, t0 + SCHED.warn + SCHED.rise * 0.3), r2 = spanState(sp, t0 + SCHED.warn + SCHED.rise * 0.7);
ok(r1.st === 'rise' && r2.st === 'rise' && r2.a > r1.a && r1.a > 0, 'крылья поднимаются плавно');
ok(spanState(sp, t0 + SCHED.warn + SCHED.rise + 1).a === MAXA, 'разведён полностью');
ok(spanState(sp, t0 + SCHED.warn + SCHED.rise + SCHED.open + SCHED.fall + 1).st === 'closed', 'потом сведён');
ok(spanState(sp, t0 + SCHED.cycle + 1).st === 'warn', 'цикл повторяется');

// земля: сведён - null (обычная дорога), поднимается - крыло, между крыльями - вода, круто - стена
spansTick(S, t0 + 100, false); ok(spanGround(S, sp.x, sp.z) === null, 'выключено (онлайн) - мост всегда сведён');
spansTick(S, t0 + SCHED.warn + SCHED.rise * 0.3, true);
const ga = spanGround(S, sp.x - sp.ux * (sp.L - 4), sp.z - sp.uz * (sp.L - 4));
ok(ga && !ga.gap && Math.abs(ga.h - 4 * Math.tan(sp.a)) < 1e-6, 'в 4 м от шарнира - высота крыла');
ok(spanGround(S, sp.x, sp.z).gap === true, 'в середине - щель (Нева)');
ok(spanGround(S, sp.x + sp.nx * (sp.hw + 1), sp.z + sp.nz * (sp.hw + 1)) === null, 'сбоку от пролёта - не пролёт');
spansTick(S, t0 + SCHED.warn + SCHED.rise + 2, true);
const gs = spanGround(S, sp.x - sp.ux * (sp.L - 2), sp.z - sp.uz * (sp.L - 2)); ok(gs && gs.steep && sp.a > STEEP, 'разведён - крыло крутое (стена)');
ok(spanAt(S, sp.x, sp.z) === sp && spanAt(S, sp.x + 500, sp.z) === null, 'spanAt');

// рёбра графа через пролёт: дорога вдоль моста вершинами через 20 м
const V = []; for (let z = 0; z <= 600; z += 20) V.push({ x: 0, z: z, n: [] });
for (let i = 0; i < V.length - 1; i++) { V[i].n.push(i + 1); V[i + 1].n.push(i); }
V.push({ x: 600, z: 0, n: [] }); // в стороне
const E = spanEdges(S, V);
ok(E[0].length >= 2 && E[0].every(function (e) { const a = V[e[0]], b = V[V[e[0]].n[e[1]]]; return Math.abs((a.z + b.z) / 2 - sp.z) < sp.L + 20; }), 'перекрываются только рёбра через пролёт (' + E[0].length + ')');

console.log(bad ? bad + ' из ' + n + ' проверок провалено' : 'разводные мосты: ' + n + ' проверок - ок');
process.exit(bad ? 1 : 0);
