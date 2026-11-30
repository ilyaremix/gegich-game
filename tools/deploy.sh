#!/bin/sh
# Сборка и выкладка игры на GitHub Pages.
#   sh tools/deploy.sh        - собрать превью в next/  (https://ilyaremix.github.io/gegich-game/next/)
#   sh tools/deploy.sh prod   - собрать и выложить в корень (это открывает бот)
# Старая версия одним файлом навсегда лежит в classic/index.html.
set -e
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT/game"
[ -d node_modules ] || npm ci --no-audit --no-fund
npx vite build
if [ "$1" = "prod" ]; then
  cd "$ROOT"
  rm -rf assets
  cp -r next/assets assets
  cp next/index.html index.html
  echo "Прод обновлён: index.html + assets/"
fi
