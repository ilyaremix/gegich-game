#!/bin/sh
# Этап 13: быстрый набор проверок после любой правки (~2-3 минуты).
#   sh tools/test/quick.sh              - сборка в next/, ESLint (no-undef), все node-проверки, smoke
#   sh tools/test/quick.sh nobuild      - без сборки (next/ уже собран)
# Какие ещё проверки нужны для изменённых файлов - python3 -I tools/test/which.py (по git diff).
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$ROOT"
FAIL=0
step() { printf '%-12s' "$1"; }
if [ "$1" != "nobuild" ]; then
  step build; if (cd game && npx vite build > /tmp/quick_build.log 2>&1); then echo ok; else echo "ОШИБКА (/tmp/quick_build.log)"; tail -20 /tmp/quick_build.log; exit 1; fi
fi
step eslint
if (cd game && npx eslint src --quiet > /tmp/quick_eslint.log 2>&1); then echo ok; else echo "ОШИБКА (/tmp/quick_eslint.log)"; head -30 /tmp/quick_eslint.log; FAIL=1; fi
for t in arsenal babushka bridges cam cloud drive garage mil netinterp netroom netsign play police rally season stash street; do
  step "$t"
  if node tools/test/$t.mjs > /tmp/quick_$t.log 2>&1; then echo "ok  $(tail -1 /tmp/quick_$t.log | cut -c1-70)"; else echo "ОШИБКА (/tmp/quick_$t.log)"; FAIL=1; fi
done
step smoke
python3 -I tools/test/smoke.py next/index.html /tmp/quick_smoke > /tmp/quick_smoke.log 2>&1
if python3 - <<'PY'
import json, sys
t = open('/tmp/quick_smoke.log', encoding='utf-8').read(); i = t.find('{')
d = json.loads(t[i:]) if i >= 0 else None
ok = d is not None and not d.get('errors') and d.get('info', {}).get('calls', 0) > 0
print('ok  вызовов', d['info']['calls'] if ok else '', '' if ok else 'ОШИБКА (/tmp/quick_smoke.log)')
sys.exit(0 if ok else 1)
PY
then :; else FAIL=1; fi
[ $FAIL = 0 ] && echo "quick: всё ok" || echo "quick: есть ошибки"
exit $FAIL
