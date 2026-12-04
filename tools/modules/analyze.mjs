// Этап 13: опись game.js - верхний уровень замыкания игры (IIFE): объявления, их строки, кто читает и кто переприсваивает.
//   node tools/modules/analyze.mjs [game.js] > /tmp/an.json
// Нужны espree и eslint-scope (game/node_modules, ставятся вместе с eslint).
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const req = createRequire(new URL('../../game/package.json', import.meta.url));
const espree = req('espree'), scope = req('eslint-scope');

export function parse(src) {
  const ast = espree.parse(src, { ecmaVersion: 'latest', sourceType: 'module', range: true, loc: true, comment: true });
  const sm = scope.analyze(ast, { ecmaVersion: 2022, sourceType: 'module' });
  // IIFE: последний ExpressionStatement вида (function () { ... })();
  let iife = null;
  for (const st of ast.body) if (st.type === 'ExpressionStatement' && st.expression.type === 'CallExpression' && st.expression.callee.type === 'FunctionExpression') iife = st.expression.callee;
  const fsc = sm.acquire(iife);
  return { ast, sm, iife, fsc };
}

// номер верхнего оператора IIFE, внутри которого лежит позиция pos
export function stmtIndex(body, pos) {
  let lo = 0, hi = body.length - 1;
  while (lo <= hi) { const m = (lo + hi) >> 1, r = body[m].range; if (pos < r[0]) hi = m - 1; else if (pos >= r[1]) lo = m + 1; else return m; }
  return -1;
}

export function analyze(src) {
  const P = parse(src), body = P.iife.body.body;
  const vars = [];
  for (const v of P.fsc.variables) {
    if (v.name === 'arguments') continue;
    const d = v.defs[0]; if (!d) continue;
    const declStmt = stmtIndex(body, d.name.range[0]);
    const reads = new Set(), writes = [];
    for (const r of v.references) {
      const si = stmtIndex(body, r.identifier.range[0]);
      reads.add(si);
      if (r.isWrite() && !(r.init && d.type === 'Variable' && si === declStmt && r.identifier === d.name)) writes.push({ si, line: r.identifier.loc.start.line });
    }
    vars.push({ name: v.name, type: d.type, kind: d.parent && d.parent.kind, line: d.name.loc.start.line, stmt: declStmt,
      nested: d.type === 'Variable' && body[declStmt] && body[declStmt].type !== 'VariableDeclaration', stmts: [...reads].sort((a, b) => a - b), writes });
  }
  // внешние (до IIFE) имена модуля, которые видит IIFE
  const outer = P.sm.globalScope.childScopes[0];
  const outerVars = outer.variables.map((v) => ({ name: v.name, type: v.defs[0] && v.defs[0].type, line: v.defs[0] && v.defs[0].name.loc.start.line }));
  const stmts = body.map((s, i) => ({ i, type: s.type, l0: s.loc.start.line, l1: s.loc.end.line,
    names: s.type === 'FunctionDeclaration' ? [s.id.name] : s.type === 'VariableDeclaration' ? s.declarations.map((d) => d.id.name || '?') : s.type === 'ClassDeclaration' ? [s.id.name] : [] }));
  return { stmts, vars, outerVars, globals: P.sm.globalScope.through.map((r) => r.identifier.name).filter((n, i, a) => a.indexOf(n) === i) };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const f = process.argv[2] || new URL('../../game/src/legacy/game.js', import.meta.url).pathname;
  process.stdout.write(JSON.stringify(analyze(readFileSync(f, 'utf8'))));
}
