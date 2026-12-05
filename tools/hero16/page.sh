#!/bin/sh
# Этап 16: сборка витрины новых моделей героя -> next-models/ (models.html, assets/, models16/). Игру не собирает и не трогает.
set -e
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$ROOT/game"
[ -d node_modules ] || npm ci --no-audit --no-fund
npx vite build -c vite.models.config.js
cp -r "$ROOT/game/models16" "$ROOT/next-models/models16"
echo "витрина: next-models/models.html"
