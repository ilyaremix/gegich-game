// Этап 14: Math.hypot(a, b[, c]) -> hyp(a, b) / hyp3(a, b, c) из game/src/core/fmath.js во всех исходниках игры.
//   node tools/perf/codemod_hypot.mjs          - заменить (повторный запуск ничего не меняет)
// Замена по синтаксическому дереву: только вызовы с 2-3 аргументами без «...»; импорт добавляется после последнего импорта.
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const req = createRequire(path.join(ROOT, 'game/package.json'));
const espree = req('espree');
const SRC = path.join(ROOT, 'game/src'), FM = path.join(SRC, 'core/fmath.js');
const files = [];
(function walk(d) { for (const f of readdirSync(d)) { const p = path.join(d, f); if (statSync(p).isDirectory()) walk(p); else if (p.endsWith('.js') && p !== FM) files.push(p); } })(SRC);
let total = 0;
for (const f of files) {
  const src = readFileSync(f, 'utf8');
  if (!src.includes('Math.hypot')) continue;
  const ast = espree.parse(src, { ecmaVersion: 'latest', sourceType: 'module', range: true });
  const reps = []; const used = new Set();
  (function walk(n) {
    if (!n || typeof n.type !== 'string') return;
    if (n.type === 'CallExpression' && n.callee.type === 'MemberExpression' && !n.callee.computed && n.callee.object.type === 'Identifier' && n.callee.object.name === 'Math' && n.callee.property.name === 'hypot'
      && (n.arguments.length === 2 || n.arguments.length === 3) && n.arguments.every((a) => a.type !== 'SpreadElement')) {
      const nm = n.arguments.length === 2 ? 'hyp' : 'hyp3'; used.add(nm);
      reps.push([n.callee.range[0], n.callee.range[1], nm]);
    }
    for (const k of Object.keys(n)) { if (k === 'range') continue; const c = n[k]; if (Array.isArray(c)) c.forEach(walk); else if (c && typeof c.type === 'string') walk(c); }
  })(ast);
  if (!reps.length) continue;
  let out = src; reps.sort((a, b) => b[0] - a[0]);
  for (const [a, b, t] of reps) out = out.slice(0, a) + t + out.slice(b);
  // импорт
  const imps = ast.body.filter((s) => s.type === 'ImportDeclaration');
  let rel = path.relative(path.dirname(f), FM); if (!rel.startsWith('.')) rel = './' + rel;
  const line = `import { ${[...used].sort().join(', ')} } from '${rel}'; // 14: быстрый корень вместо Math.hypot\n`;
  if (imps.length) { const end = imps[imps.length - 1].range[1], nl = out.indexOf('\n', end) + 1; out = out.slice(0, nl) + line + out.slice(nl); }
  else { // после ведущих комментариев
    const first = ast.body[0] ? ast.body[0].range[0] : 0; const nl = out.lastIndexOf('\n', first) + 1; out = out.slice(0, nl) + line + out.slice(nl);
  }
  writeFileSync(f, out); total += reps.length;
  console.log(path.relative(ROOT, f), reps.length);
}
console.log('замен:', total);
