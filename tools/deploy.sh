#!/bin/sh
# Сборка и выкладка игры на GitHub Pages.
#   sh tools/deploy.sh        - собрать превью в next/  (https://ilyaremix.github.io/gegich-game/next/)
#   sh tools/deploy.sh prod   - собрать и выложить в корень (это открывает бот)
# Старая версия одним файлом навсегда лежит в classic/index.html.
# В assets/ остаются файлы текущей и прошлой сборки: Telegram может держать в кэше старый
# index.html несколько минут, и его скрипты должны найтись.
set -e
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT/game"
[ -d node_modules ] || npm ci --no-audit --no-fund
npx vite build
if [ "$1" = "prod" ]; then
  cd "$ROOT"
  mkdir -p assets
  python3 - <<'PY'
import re, shutil
from pathlib import Path
root = Path('.')
def refs(index):
    names = set()
    if not index.exists(): return names
    html = index.read_text(encoding='utf-8')
    for n in re.findall(r'assets/([A-Za-z0-9._-]+)', html):
        names.add(n)
        f = index.parent / 'assets' / n
        if n.endswith('.css') and f.exists():
            names.update(re.findall(r'url\(\.?/?([A-Za-z0-9._-]+\.(?:woff2?|ttf|png|jpg|svg|mp3))\)', f.read_text(encoding='utf-8')))
    return names
keep = refs(root / 'index.html')            # прошлая сборка (сейчас в проде)
for f in (root / 'next' / 'assets').iterdir():
    shutil.copy2(f, root / 'assets' / f.name)
    keep.add(f.name)
shutil.copy2(root / 'next' / 'index.html', root / 'index.html')
for f in (root / 'assets').iterdir():
    if f.name not in keep: f.unlink()
print('Прод обновлён: index.html + assets/ (файлы прошлой сборки оставлены)')
PY
fi
