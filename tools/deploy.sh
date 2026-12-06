#!/bin/sh
# Сборка и выкладка игры на GitHub Pages.
#   sh tools/deploy.sh        - собрать превью в next/  (https://ilyaremix.github.io/gegich-game/next/)
#   sh tools/deploy.sh prod   - собрать и выложить в корень (это открывает бот)
#   sh tools/deploy.sh models - 16: только витрина моделей героя (models.html, assets/ витрины, models16/) - игру не трогает
# Старая версия одним файлом навсегда лежит в classic/index.html.
# В assets/ остаются файлы текущей и прошлой сборки: Telegram может держать в кэше старый
# index.html несколько минут, и его скрипты должны найтись.
set -e
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
if [ "$1" = "models" ]; then
  sh "$ROOT/tools/hero16/page.sh"
  cd "$ROOT"; mkdir -p assets models16
  cp next-models/assets/* assets/; cp next-models/models.html models.html; cp next-models/models16/* models16/
  echo "Витрина в проде: models.html + models16/ (игра не тронута)"
  exit 0
fi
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
    # куски, которые скрипт грузит сам (import() затенения N8AO и т.п.), - тоже прошлой сборки
    for n in list(names):
        f = index.parent / 'assets' / n
        if n.endswith('.js') and f.exists():
            for m in re.findall(r'([A-Za-z0-9_.-]+-[A-Za-z0-9_-]{8}\.(?:js|css|webp|json|mp3|woff2?|png|jpg|bin))', f.read_text(encoding='utf-8')):
                if (index.parent / 'assets' / m).exists(): names.add(m)
    return names
keep = refs(root / 'index.html')            # прошлая сборка (сейчас в проде)
keep |= refs(root / 'models.html')          # 16: витрина моделей героя - своя сборка (deploy.sh models), её файлы не трогаем
for f in (root / 'next' / 'assets').iterdir():
    shutil.copy2(f, root / 'assets' / f.name)
    keep.add(f.name)
shutil.copy2(root / 'next' / 'index.html', root / 'index.html')
if (root / 'next' / 'pose.html').exists(): shutil.copy2(root / 'next' / 'pose.html', root / 'pose.html')  # 15.11: стенд поз
# 3D-модели людей (9.2): папки с версией (people/v1, v2...) - добавляем, старые не трогаем (их может ждать кэш)
src = root / 'next' / 'people'
if src.exists():
    for d in src.iterdir():
        if d.is_dir(): shutil.copytree(d, root / 'people' / d.name, dirs_exist_ok=True)
for f in (root / 'assets').iterdir():
    if f.name not in keep: f.unlink()
print('Прод обновлён: index.html + assets/ (файлы прошлой сборки оставлены)')
PY
fi
