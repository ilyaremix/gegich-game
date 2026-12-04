#!/bin/sh
# Этап 13: эталон «ничего не сломалось» - один и тот же набор проверок для старой и новой сборки.
#   sh tools/test/etalon.sh <index.html> <папка> [наборы через пробел]
#   sh tools/test/etalon.sh .base12/index.html /tmp/et_base      # эталон (копия прода, папка не в git)
#   sh tools/test/etalon.sh next/index.html /tmp/et_new
#   python3 -I tools/test/etalon_cmp.py /tmp/et_base /tmp/et_new  # сравнение
# Каждый набор пишет свой лог <набор>.log и снимки в подпапку; код выхода - в <набор>.rc.
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
SRC="$1"; OUT="$2"; shift 2
SETS="${*:-views_sun views_cross views_street mil12 sbx share99 crew12 ai102 profile}"
mkdir -p "$OUT"
cd "$ROOT"
for s in $SETS; do
  t0=$(date +%s)
  case "$s" in
    views_*) python3 -I tools/test/views.py "$SRC" "$OUT/$s" high "${s#views_}" > "$OUT/$s.log" 2>&1 ;;
    mil12)   python3 -I tools/test/mil12.py "$SRC" "$OUT/$s" high > "$OUT/$s.log" 2>&1 ;;
    sbx)     python3 -I tools/test/sbx.py "$SRC" "$OUT/$s" high > "$OUT/$s.log" 2>&1 ;;
    share99) python3 -I tools/test/share99.py "$SRC" "$OUT/$s" low > "$OUT/$s.log" 2>&1 ;;
    crew12)  python3 -I tools/test/crew12.py "$SRC" "$OUT/$s" low > "$OUT/$s.log" 2>&1 ;;
    ai102)   python3 -I tools/test/ai102.py "$SRC" "$OUT/$s" high > "$OUT/$s.log" 2>&1 ;;
    profile) python3 -I tools/perf/profile.py "$SRC" "$OUT/$s" high > "$OUT/$s.log" 2>&1 ;;
    *) echo "неизвестный набор $s"; continue ;;
  esac
  echo $? > "$OUT/$s.rc"
  echo "$s: код $(cat "$OUT/$s.rc"), $(( $(date +%s) - t0 )) с"
done
