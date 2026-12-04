// Этап 13: механический перенос game.js (одно замыкание на ~11 000 строк) в модули - без изменений логики.
//
//   node tools/modules/split.mjs report            - что получится по карте modules.json (размеры, импорты, сеттеры, init)
//   node tools/modules/split.mjs write             - записать модули и точку сборки
//   node tools/modules/split.mjs write --src F     - исходник (по умолчанию - монолит из git, коммит SRC_REV)
//
// Как переносится:
// - верхний уровень замыкания игры (IIFE) и код до него становятся верхним уровнем модулей;
// - объявления функций переносятся как есть (с `export`, если их зовут из других модулей): в ESM они готовы ещё до выполнения
//   любого модуля, поэтому взаимные импорты не страшны;
// - `var` с «чистым» значением (числа, строки, массивы и объекты из них, функции, ссылки на внешние импорты) остаётся объявлением;
//   остальное (new ..., вызовы, ссылки на другие переменные игры) и все исполняемые строки уходят в `export function init()`
//   модуля как присваивания, а точка сборки вызывает init-ы строго в исходном порядке строк - порядок выполнения не меняется;
// - переменная, которую переприсваивает другой модуль, получает сеттер `set_<имя>(v)` в своём модуле (импорт ESM только для чтения);
// - внешние импорты (three, src/...) точка сборки подключает первыми в исходном порядке - порядок их выполнения тот же.
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { execSync } from 'node:child_process';
import path from 'node:path';
import { createRequire } from 'node:module';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const req = createRequire(path.join(ROOT, 'game/package.json'));
const espree = req('espree'), escope = req('eslint-scope');
const CFG = JSON.parse(readFileSync(path.join(ROOT, 'tools/modules/modules.json'), 'utf8'));
// --stage N: только модули этапа переноса <= N (остальное остаётся в точке сборки) - для пошаговых коммитов
{ const k = process.argv.indexOf('--stage'); if (k > 0) { const N = +process.argv[k + 1]; CFG.modules = CFG.modules.filter((m) => (m.stage || 0) <= N); const fs = new Set(CFG.modules.map((m) => m.file)); CFG.methods = (CFG.methods || []).filter((g) => fs.has(g.file)); } }
const SRC_REV = CFG.srcRev;                 // коммит, где game.js ещё монолит
const SRC_FILE = 'game/src/legacy/game.js';
const ENTRY = CFG.entry;                    // точка сборки (путь от game/src)
const argv = process.argv.slice(2), MODE = argv[0] || 'report';
const srcArg = argv.indexOf('--src');
const src = srcArg > 0 ? readFileSync(argv[srcArg + 1], 'utf8') : execSync(`git -C ${ROOT} show ${SRC_REV}:${SRC_FILE}`, { maxBuffer: 1 << 26 }).toString();
const ast = espree.parse(src, { ecmaVersion: 'latest', sourceType: 'module', range: true, loc: true });
const sm = escope.analyze(ast, { ecmaVersion: 2022, sourceType: 'module' });
const modScope = sm.globalScope.childScopes.find((s) => s.type === 'module');
let iifeSt = null;
for (const st of ast.body) if (st.type === 'ExpressionStatement' && st.expression.type === 'CallExpression' && st.expression.callee.type === 'FunctionExpression') iifeSt = st;
const iife = iifeSt.expression.callee, fsc = sm.acquire(iife);
const lineOf = (pos) => { let n = 1; for (let i = src.indexOf('\n'); i >= 0 && i < pos; i = src.indexOf('\n', i + 1)) n++; return n; };

// ---------- элементы верхнего уровня: код до IIFE (кроме импортов) + тело IIFE ----------
const imports = ast.body.filter((s) => s.type === 'ImportDeclaration');
const items = [];
for (const st of ast.body) if (st.type !== 'ImportDeclaration' && st !== iifeSt) items.push({ node: st, outer: true });
for (const st of iife.body.body) items.push({ node: st, outer: false });
// границы кусков текста: ведущие комментарии принадлежат следующему оператору, хвост строки - текущему.
// Считаются по всем операторам подряд (с импортами), импорты потом выбрасываются.
{
  const seq = [];
  for (const st of ast.body) if (st !== iifeSt) seq.push({ node: st, outer: true, imp: st.type === 'ImportDeclaration' });
  const k0 = seq.length;
  for (const st of iife.body.body) seq.push({ node: st, outer: false });
  for (let i = 0; i < seq.length; i++) {
    const n = seq[i].node, prev = i ? seq[i - 1].node : null;
    let a;
    if (i === k0) a = src.indexOf('\n', iife.body.range[0]) + 1;              // первый оператор IIFE: после «(function () {»
    else if (!prev) a = n.range[0];
    else { const nl = src.indexOf('\n', prev.range[1]); a = nl >= 0 && nl < n.range[0] ? nl + 1 : prev.range[1]; }
    seq[i].a = a;
  }
  for (let i = 0; i < seq.length; i++) {
    const n = seq[i].node;
    if (i + 1 < seq.length && i + 1 !== k0) seq[i].b = seq[i + 1].a;
    else if (i + 1 === k0) seq[i].b = Math.min(iifeSt.range[0], (() => { const nl = src.indexOf('\n', n.range[1]); return nl + 1; })());
    else { const nl = src.indexOf('\n', n.range[1]); seq[i].b = nl >= 0 && nl < iife.body.range[1] ? nl + 1 : n.range[1]; }
  }
  const ii = items.slice(); let j = 0;
  for (const q of seq) if (!q.imp) { ii[j].a = q.a; ii[j].b = q.b; ii[j].l0 = q.node.loc.start.line; j++; }
}
const itemAt = (pos) => { let lo = 0, hi = items.length - 1; while (lo <= hi) { const m = (lo + hi) >> 1; if (pos < items[m].node.range[0]) hi = m - 1; else if (pos >= items[m].node.range[1]) lo = m + 1; else return m; } return -1; };

// ---------- имена верхнего уровня ----------
const TOP = new Map();   // имя -> { item, kind }
const isTopVar = (v) => v && (v.scope === fsc || (v.scope === modScope && v.defs[0] && v.defs[0].type !== 'ImportBinding'));
const isImp = (v) => v && v.scope === modScope && v.defs[0] && v.defs[0].type === 'ImportBinding';
for (const v of [...modScope.variables, ...fsc.variables]) {
  if (!v.defs[0] || v.defs[0].type === 'ImportBinding' || v.name === 'arguments') continue;
  const it = itemAt(v.defs[0].name.range[0]);
  if (it < 0) throw new Error('объявление вне элементов: ' + v.name);
  if (items[it].node.type !== 'VariableDeclaration' && items[it].node.type !== 'FunctionDeclaration') throw new Error('вложенное объявление ' + v.name + ' строка ' + items[it].l0);
  TOP.set(v.name, { item: it, v });
}
// внешние импорты: имя -> { decl, spec }
const IMPN = new Map();
for (const d of imports) for (const s of d.specifiers) IMPN.set(s.local.name, { decl: d, s });

// ---------- вынос методов из больших объектов (RACE, Game): метод переезжает в объект-держатель другого модуля,
// в исходном объекте остаётся ссылка `имя: ДЕРЖАТЕЛЬ.имя` на том же месте (порядок свойств не меняется) ----------
const PSEUDO = [];   // { node, a, b, holder, obj, name }
for (const g of CFG.methods || []) {
  const t = TOP.get(g.obj), it = items[t.item], d = it.node.declarations.find((x) => x.id.name === g.obj);
  if (!d || d.init.type !== 'ObjectExpression') throw new Error('не объект: ' + g.obj);
  const props = d.init.properties;
  for (const name of g.props) {
    const k = props.findIndex((p) => p.key && (p.key.name || p.key.value) === name);
    if (k < 0) throw new Error(`нет свойства ${g.obj}.${name}`);
    const p = props[k];
    if (p.value.type !== 'FunctionExpression') throw new Error(`${g.obj}.${name} - не функция`);
    let a0 = k ? src.indexOf(',', props[k - 1].range[1]) + 1 : d.init.range[0] + 1;
    PSEUDO.push({ node: p, a: a0, b: p.range[1], holder: g.holder, file: g.file, obj: g.obj, name, parent: t.item, l0: p.loc.start.line });
  }
}
for (const q of PSEUDO) { q.refs = new Set(); q.imps = new Set(); q.writes = []; q.names = []; q.exec = false; q.pseudo = true; }
const pseudoAt = (pos) => PSEUDO.find((q) => pos >= q.a && pos < q.b);

// ---------- ссылки ----------
for (const it of items) { it.refs = new Set(); it.imps = new Set(); it.writes = []; }
for (const s of sm.scopes) for (const r of s.references) {
  const v = r.resolved, pos = r.identifier.range[0], ii = itemAt(pos);
  if (ii < 0) continue;
  const tgt = pseudoAt(pos) || items[ii];
  if (isImp(v)) { tgt.imps.add(v.name); continue; }
  if (!isTopVar(v)) continue;
  tgt.refs.add(v.name);
  if (r.isWrite() && !(r.init && TOP.get(v.name).item === ii)) tgt.writes.push(r);
}

// ---------- «чистые» значения var: можно оставить объявлением ----------
function pure(e) {
  if (!e) return true;
  switch (e.type) {
    case 'Literal': return true;
    case 'TemplateLiteral': return e.expressions.every(pure);
    case 'UnaryExpression': return e.operator !== 'delete' && pure(e.argument);
    case 'BinaryExpression': case 'LogicalExpression': return pure(e.left) && pure(e.right);
    case 'ArrayExpression': return e.elements.every((x) => x && x.type !== 'SpreadElement' && pure(x));
    case 'ObjectExpression': return e.properties.every((p) => p.type === 'Property' && !p.computed && pure(p.value));
    case 'FunctionExpression': case 'ArrowFunctionExpression': return true;
    case 'Identifier': return e.name === 'undefined' || e.name === 'Infinity' || e.name === 'NaN' || (IMPN.has(e.name) && !TOP.has(e.name));
    case 'MemberExpression': return !e.computed && e.object.type === 'Identifier' && e.object.name === 'Math';
    default: return false;
  }
}
for (const it of items) {
  const n = it.node;
  it.names = n.type === 'FunctionDeclaration' ? [n.id.name] : n.type === 'VariableDeclaration' ? n.declarations.map((d) => d.id.name) : [];
  it.exec = n.type === 'FunctionDeclaration' ? false : n.type === 'VariableDeclaration' ? !n.declarations.every((d) => pure(d.init)) : true;
  if (n.type === 'VariableDeclaration' && n.kind !== 'var' && it.exec) throw new Error('let/const на верхнем уровне: строка ' + it.l0);
}

// ---------- раскладка по модулям ----------
const MODS = CFG.modules.map((m, i) => ({ ...m, i, items: [] }));
const entryMod = { file: ENTRY, i: -1, items: [], about: 'точка сборки' };
const byName = new Map(); for (const m of MODS) for (const n of m.names || []) byName.set(n, m);
for (let k = 0; k < items.length; k++) {
  const it = items[k];
  let mod = it.names.map((n) => byName.get(n)).find(Boolean);
  if (!mod) {
    let best = null;
    for (const m of MODS) for (const [a, b] of m.ranges || []) if (it.l0 >= a && it.l0 <= b && (!best || b - a < best[1])) best = [m, b - a];
    mod = best ? best[0] : entryMod;
  }
  it.mod = mod; mod.items.push(k);
}
const modByFile = new Map(MODS.map((m) => [m.file, m]));
const HOLD = new Map();  // держатель -> { mod, props: [...] }
for (const q of PSEUDO) {
  q.mod = modByFile.get(q.file); if (!q.mod) throw new Error('нет модуля ' + q.file);
  if (!HOLD.has(q.holder)) HOLD.set(q.holder, { mod: q.mod, props: [] });
  HOLD.get(q.holder).props.push(q);
  const par = items[q.parent]; (par.stubs = par.stubs || []).push(q);
  par.exec = true;   // ссылки на держатели читаются при создании объекта - только в init, по порядку
  par.refs.add(q.holder);
}
const ALL = [...MODS, entryMod];
const owner = (name) => HOLD.has(name) ? HOLD.get(name).mod : items[TOP.get(name).item].mod;

// экспорт, импорт, сеттеры
for (const m of ALL) { m.imports = new Map(); m.exports = new Set(); m.setters = new Set(); m.ext = new Map(); }
const foreignWrites = [];
for (const it of [...items, ...PSEUDO]) {
  for (const n of it.refs) { const o = owner(n); if (o !== it.mod) { o.exports.add(n); if (!it.mod.imports.has(o)) it.mod.imports.set(o, new Set()); it.mod.imports.get(o).add(n); } }
  for (const r of it.writes) { const n = r.identifier.name, o = owner(n); if (o !== it.mod) { o.setters.add(n); o.exports.add('set_' + n); it.mod.imports.get(o).add('set_' + n); foreignWrites.push({ r, it }); } }
  for (const n of it.imps) { const e = IMPN.get(n); if (!it.mod.ext.has(e.decl)) it.mod.ext.set(e.decl, new Set()); it.mod.ext.get(e.decl).add(e.s); }
}
// init: подряд идущие исполняемые элементы одного модуля - один прогон
const runs = []; let cur = null;
for (let k = 0; k < items.length; k++) {
  const it = items[k]; if (!it.exec) continue;
  if (!cur || cur.mod !== it.mod) { cur = { mod: it.mod, items: [] }; runs.push(cur); cur.mod.nRuns = (cur.mod.nRuns || 0) + 1; cur.n = cur.mod.nRuns; }
  cur.items.push(k); it.run = cur;
}
const initName = (run) => run.n === 1 ? 'init' : 'init' + run.n;

// ---------- текст ----------
function repsOf(it) {
  // переприсваивания чужих переменных -> сеттер; вынесенные методы -> ссылка на держатель
  const reps = [];
  for (const r of it.writes) {
    const n = r.identifier.name; if (owner(n) === it.mod) continue;
    if (pseudoAt(r.identifier.range[0]) && !it.pseudo) continue;   // запись внутри вынесенного метода - у псевдо-элемента
    const p = findParent(it.node, r.identifier);
    if (p.type === 'AssignmentExpression' && p.left === r.identifier) {
      const rhs = slice(it, p.right.range[0], p.right.range[1]);
      let t;
      if (p.operator === '=') t = `set_${n}(${rhs})`;
      else if (p.operator === '||=' || p.operator === '&&=' || p.operator === '??=') t = `(${n} ${p.operator.slice(0, 2)} set_${n}(${rhs}))`;
      else t = `set_${n}(${n} ${p.operator.slice(0, -1)} (${rhs}))`;
      reps.push([p.range[0], p.range[1], t]);
    } else if (p.type === 'UpdateExpression') {
      const gp = findParent(it.node, p);
      if (!p.prefix && !(gp.type === 'ExpressionStatement' || (gp.type === 'ForStatement' && gp.update === p))) throw new Error(`постфикс ${n}++ со значением: строка ${p.loc.start.line}`);
      reps.push([p.range[0], p.range[1], `set_${n}(${n} ${p.operator[0]} 1)`]);
    } else throw new Error(`сложное присваивание ${n}: строка ${r.identifier.loc.start.line}`);
  }
  for (const q of it.stubs || []) reps.push([q.a, q.b, `\n  ${q.name}: ${q.holder}.${q.name}`]);
  return reps;
}
const REPS = new Map();
function slice(it, a, b) {
  // текст [a, b) с подстановками, которые целиком внутри
  if (!REPS.has(it)) { REPS.set(it, null); const r = repsOf(it).sort((x, y) => y[0] - x[0]); REPS.set(it, r); }
  const reps = REPS.get(it) || [];
  let text = src.slice(a, b);
  for (const [x, y, t] of reps) {
    if (x >= a && y <= b) text = text.slice(0, x - a) + t + text.slice(y - a);
    else if (x < b && y > a && !(x <= a && y >= b)) throw new Error('подстановка пересекает границу: строка ' + lineOf(x));
  }
  return text;
}
function findParent(root, target) {
  let found = null;
  (function walk(n, parent) {
    if (found || !n || typeof n.type !== 'string') return;
    if (n === target) { found = parent; return; }
    if (n.range && (target.range[0] < n.range[0] || target.range[1] > n.range[1])) return;
    for (const k of Object.keys(n)) { if (k === 'parent' || k === 'loc' || k === 'range') continue; const c = n[k]; if (Array.isArray(c)) c.forEach((x) => walk(x, n)); else if (c && typeof c.type === 'string') walk(c, n); }
  })(root, null);
  return found;
}
function relImport(fromFile, spec) {
  if (!spec.startsWith('.')) return spec;
  const q = spec.indexOf('?'), p = q >= 0 ? spec.slice(0, q) : spec, tail = q >= 0 ? spec.slice(q) : '';
  const abs = path.resolve(path.join(ROOT, 'game/src/legacy'), p);
  let r = path.relative(path.dirname(path.join(ROOT, 'game/src', fromFile)), abs);
  if (!r.startsWith('.')) r = './' + r;
  return r + tail;
}
function specText(s) {
  if (s.type === 'ImportDefaultSpecifier') return { def: s.local.name };
  if (s.type === 'ImportNamespaceSpecifier') return { ns: s.local.name };
  return { named: s.imported.name === s.local.name ? s.local.name : `${s.imported.name} as ${s.local.name}` };
}
function extImportLines(m) {
  const out = [];
  for (const d of imports) {
    const ss = m.ext.get(d); if (!ss) continue;
    const parts = [...ss].map(specText), def = parts.find((p) => p.def), ns = parts.find((p) => p.ns), named = parts.filter((p) => p.named).map((p) => p.named);
    const head = [def && def.def, ns && `* as ${ns.ns}`, named.length && `{ ${named.join(', ')} }`].filter(Boolean).join(', ');
    out.push(`import ${head} from '${relImport(m.file, d.source.value)}';`);
  }
  return out;
}
function modPath(from, to) { let r = path.relative(path.dirname(from), to); if (!r.startsWith('.')) r = './' + r; return r; }
function genModule(m) {
  const L = [];
  L.push(`// ${m.about || ''}`.trimEnd());
  L.push('// Этап 13: перенесено из game.js без изменений логики (tools/modules/split.mjs). Описание системы - docs/modules/.');
  if (m === entryMod) {
    L.push('// Внешние модули - первыми и в прежнем порядке (порядок их выполнения не меняется).');
    for (const d of imports) L.push(`import '${relImport(m.file, d.source.value)}';`);
  }
  L.push(...extImportLines(m));
  const imps = [...m.imports.entries()].sort((a, b) => a[0].i - b[0].i);
  for (const [o, names] of imps) L.push(`import { ${[...names].sort().join(', ')} } from '${modPath(m.file, o.file)}';`);
  if (m === entryMod) for (const o of MODS) if (o.nRuns) {
    const ns = []; for (let k = 1; k <= o.nRuns; k++) ns.push(`${k === 1 ? 'init' : 'init' + k} as ${o.alias}_${k === 1 ? 'init' : 'init' + k}`);
    L.push(`import { ${ns.join(', ')} } from '${modPath(m.file, o.file)}';`);
  }
  L.push('');
  // объявления
  let body = '';
  const decl = [];
  for (const k of m.items) {
    const it = items[k]; let text = slice(it, it.a, it.b);
    const exp = it.names.some((n) => m.exports.has(n));
    if (!it.exec) {
      if (exp) text = text.slice(0, it.node.range[0] - it.a) + 'export ' + text.slice(it.node.range[0] - it.a);
      body += text;
    } else if (it.node.type === 'VariableDeclaration') decl.push(...it.names);
  }
  // переменные, которые получают значение в init: объявление без значения
  const exD = decl.filter((n) => m.exports.has(n)), inD = decl.filter((n) => !m.exports.has(n));
  if (exD.length) L.push(`export var ${exD.join(', ')};`);
  if (inD.length) L.push(`var ${inD.join(', ')};`);
  L.push(body.replace(/\s+$/, ''));
  for (const [h, H] of HOLD) if (H.mod === m) {
    L.push('');
    L.push(`/* методы ${H.props[0].obj}, вынесенные сюда (в ${H.props[0].obj} - ссылки на них; this - ${H.props[0].obj}) */`);
    L.push(`${m.exports.has(h) ? 'export ' : ''}var ${h} = {` + H.props.map((q) => slice(q, q.a, q.b)).join(',') + '\n};');
  }
  // init-прогоны
  const myRuns = runs.filter((r) => r.mod === m);
  for (const run of myRuns) {
    let t = '';
    for (const k of run.items) {
      const it = items[k]; let text = slice(it, it.a, it.b);
      if (it.node.type === 'VariableDeclaration') {
        const n = it.node, pre = text.slice(0, n.range[0] - it.a), post = text.slice(n.range[1] - it.a);
        const as = n.declarations.filter((d) => d.init).map((d) => `${d.id.name} = ${slice(it, d.init.range[0], d.init.range[1])};`);
        text = pre + (as.length ? as.join(' ') : '/* ' + n.declarations.map((d) => d.id.name).join(', ') + ' */') + post;
      }
      t += text;
    }
    if (m === entryMod) { run.text = t; continue; }
    L.push('');
    L.push(`/* исполняемый код (по порядку исходного game.js; зовёт точка сборки) */`);
    L.push(`export function ${initName(run)}() {`);
    L.push(t.replace(/\s+$/, ''));
    L.push('}');
  }
  for (const n of m.setters) L.push(`export function set_${n}(v) { return ${n} = v; }`);
  if (m === entryMod) {
    L.push('');
    L.push('/* запуск: исполняемый код всех модулей строго в исходном порядке */');
    for (const run of runs) {
      if (run.mod === entryMod) L.push(run.text.replace(/\s+$/, ''));
      else L.push(`${run.mod.alias}_${initName(run)}();`);
    }
  }
  return L.join('\n') + '\n';
}
// декларации внутри init: присваивание переменной внутри init из другой var того же элемента - уже учтено
for (const m of MODS) m.alias = m.alias || m.file.replace(/^game\//, '').replace(/\.js$/, '').replace(/[^A-Za-z0-9_]/g, '_');

if (MODE === 'report') {
  const lc = (m) => m.items.reduce((s, k) => s + (slice(items[k], items[k].a, items[k].b).split('\n').length - 1), 0) + PSEUDO.filter((q) => q.mod === m).reduce((s, q) => s + src.slice(q.a, q.b).split('\n').length - 1, 0);
  for (const m of ALL) {
    const ex = m.items.filter((k) => items[k].exec).length;
    console.log(`${m.file.padEnd(28)} строк ${String(lc(m)).padStart(5)}  элементов ${String(m.items.length).padStart(4)}  init ${m.nRuns || 0}  исп. ${ex}  экспорт ${m.exports.size}  импорт из ${m.imports.size}  сеттеры ${[...m.setters].join(',')}`);
  }
  const multi = ALL.filter((m) => (m.nRuns || 0) > 1);
  if (multi.length) console.log('несколько init:', multi.map((m) => m.file + ' x' + m.nRuns).join(', '));
  console.log('чужие присваивания:', foreignWrites.map((w) => w.r.identifier.name + '@' + w.r.identifier.loc.start.line + '->' + owner(w.r.identifier.name).file).join(' '));
} else if (MODE === 'plan') {
  // docs/modules/PLAN.md: опись блоков game.js и целевые модули
  const SH = ['RACE', 'Game', 'RW', 'NET', 'COOP', 'SHARE', 'SBX', 'DNC', 'QL', 'CM', 'PPL', 'Snd', 'RA', 'RFx', 'PREF', 'HUD', 'PROFILE', 'renderer', 'scene', 'camera', 'LOOK'];
  const rng = (m) => { const ls = m.items.map((k) => items[k].l0).concat(PSEUDO.filter((q) => q.mod === m).map((q) => q.l0)).sort((a, b) => a - b); const out = []; for (const l of ls) { const last = out[out.length - 1]; if (last && l - last[1] < 60) last[1] = l; else out.push([l, l]); } return out.map(([a, b]) => a === b ? '' + a : a + '-' + b).join(', '); };
  const callers = (m) => ALL.filter((o) => o !== m && o.imports.has(m)).map((o) => o.alias);
  const lc = (m) => m.items.reduce((s, k) => s + (slice(items[k], items[k].a, items[k].b).split('\n').length - 1), 0) + PSEUDO.filter((q) => q.mod === m).reduce((s, q) => s + src.slice(q.a, q.b).split('\n').length - 1, 0);
  const L = ['# Этап 13: опись game.js и модули', '',
    'Сгенерировано `node tools/modules/split.mjs plan` по монолиту (коммит ' + SRC_REV + ', ' + src.split('\n').length + ' строк, ' + items.length + ' объявлений верхнего уровня) и карте `tools/modules/modules.json`.', '',
    '## Как устроен перенос', '',
    '- Функции переносятся как есть; в ESM объявления функций готовы до выполнения любого модуля, поэтому взаимные импорты безопасны.',
    '- `var` с «чистым» значением (числа, строки, массивы и объекты из них, функции) остаются объявлением; остальное (new, вызовы, ссылки на другие переменные) - присваиванием в `init()` модуля. Точка сборки зовёт `init()` всех модулей строго в порядке строк исходного game.js - порядок выполнения прежний.',
    '- Переменную, которую переприсваивает другой модуль, меняют через сеттер `set_<имя>(v)` (импорт ESM только для чтения): ' + [...new Set(foreignWrites.map((w) => w.r.identifier.name))].join(', ') + '.',
    '- Большие объекты `RACE` и `Game`: группы методов переехали в объекты-держатели других модулей (' + [...HOLD.keys()].join(', ') + '), в `RACE`/`Game` на том же месте - ссылка `имя: ДЕРЖАТЕЛЬ.имя` (this внутри - прежний объект).',
    '- Внешние модули (three, src/...) точка сборки подключает первыми в прежнем порядке.', '',
    '## Модули', '', '| модуль | что | строки game.js | строк | общие объекты | кто импортирует |', '|---|---|---|---|---|---|'];
  for (const m of ALL) {
    if (!m.items.length && !PSEUDO.some((q) => q.mod === m)) continue;
    const used = new Set(); for (const k of m.items) { for (const n of items[k].refs) used.add(n); for (const n of items[k].imps) used.add(n); }
    for (const q of PSEUDO.filter((q) => q.mod === m)) { for (const n of q.refs) used.add(n); for (const n of q.imps) used.add(n); }
    const sh = SH.filter((n) => used.has(n));
    L.push(`| \`${m.file}\` | ${m.about || ''} | ${rng(m)} | ${lc(m)} | ${sh.join(', ')} | ${callers(m).join(', ')} |`);
  }
  L.push('', '## Методы, вынесенные из объектов', '');
  for (const g of CFG.methods || []) L.push(`- \`${g.obj}\` -> \`${g.holder}\` в \`${g.file}\`: ${g.props.join(', ')}`);
  L.push('', '## Что не разделено и почему', '',
    '- `RACE` (core/race.js) и `Game` (core/game.js) - объектные литералы: остаток методов связан общим `this` и порядком свойств, дальнейшее деление - уже переписывание, а не перенос.',
    '- Поток машин (`world/traffic.js`) - методы RACE (вызываются как `this.trafRoute(...)`), вынесены держателем `RTRAF`.',
    '- Старые режимы (`oldmodes/`): раннер, «Гегич против охраны», погоня с Васей и ульты, ралли, уличные гонщики, заначки, бабушка - из меню недоступны (включаются флагом `RACE.noSbx` для старых тестов), код сохранён.');
  mkdirSync(path.join(ROOT, 'docs/modules'), { recursive: true });
  writeFileSync(path.join(ROOT, 'docs/modules/PLAN.md'), L.join('\n') + '\n');
  console.log('docs/modules/PLAN.md');
} else if (MODE === 'write') {
  // после этапа 13 модули - основной код: write стёр бы правки и пересобрал их из старого монолита
  if (!process.argv.includes('--force')) { console.error('write пересоздаёт game/src/game из монолита ' + SRC_REV + ' и сотрёт правки после этапа 13. Только с --force.'); process.exit(1); }
  rmSync(path.join(ROOT, 'game/src/game'), { recursive: true, force: true });   // папка целиком генерируется
  for (const m of ALL) {
    const f = path.join(ROOT, 'game/src', m.file); mkdirSync(path.dirname(f), { recursive: true });
    writeFileSync(f, genModule(m));
  }
  console.log('записано модулей:', ALL.length);
}
