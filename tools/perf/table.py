"""Таблица «было/стало» по результатам profile.py: python3 -I tools/perf/table.py <папка было> <папка стало> [пресеты]
Печатает markdown: по каждому пресету и сцене - кадр (ср/p95/p99), фризы > 50/100 мс, вызовы, треугольники, мусор, сборки мусора,
память JS, видеопамять; и строку загрузки (длинные задачи при старте). Без второй папки - только одна таблица."""
import json, sys
from pathlib import Path
A = Path(sys.argv[1]); B = Path(sys.argv[2]) if len(sys.argv) > 2 and sys.argv[2] != '-' else None
QS = sys.argv[3].split(',') if len(sys.argv) > 3 else ['low', 'medium', 'high', 'ultra']
NAMES = {'foot': 'пешком', 'fight': 'бой (АК, 5 бандитов)', 'car': 'машина ~110 км/ч', 'chase': 'погоня 5 звёзд', 'tank': 'танк', 'heli': 'вертолёт', 'plane': 'самолёт'}
QN = {'low': 'Низко', 'medium': 'Средне', 'high': 'Высоко', 'ultra': 'Ультра'}
def load(d, q):
    f = d / (q + '.json')
    return json.loads(f.read_text(encoding='utf-8'))['scenes'] if f.exists() else {}
def cell(a, b, k, fmt='{:g}'):
    va = a.get(k) if a else None; vb = b.get(k) if b else None
    if va is None and vb is None: return '-'
    if vb is None: return fmt.format(va)
    if va is None: return fmt.format(vb)
    return fmt.format(va) + ' → ' + fmt.format(vb)
out = []
for q in QS:
    a = load(A, q); b = load(B, q) if B else {}
    if not a and not b: continue
    out.append(f'\n### {QN.get(q, q)}' + (' (компьютер)' if q == 'ultra' else ' (телефон)') + '\n')
    la, lb = a.get('load', {}), b.get('load', {})
    out.append(f"Загрузка {cell(la, lb, 'load_s')} с, от ИГРАТЬ до игры {cell(la, lb, 'start_s')} с, самая долгая задача при старте {cell(la, lb, 'longest_start')} мс, программ шейдеров {cell(la, lb, 'programs')}.\n")
    out.append('| Сцена | кадр ср, мс | p95 | p99 | > 50 мс | > 100 мс | вызовы | треуг., тыс | мусор, КБ/кадр | сборок мусора | JS, МБ | видео, МБ |')
    out.append('|---|---|---|---|---|---|---|---|---|---|---|---|')
    for s in ['foot', 'fight', 'car', 'chase', 'tank', 'heli', 'plane']:
        sa, sb = a.get(s), b.get(s)
        if not sa and not sb: continue
        if (sa and 'error' in sa) or (sb and 'error' in sb): out.append(f'| {NAMES[s]} | ошибка замера | | | | | | | | | | |'); continue
        out.append('| ' + ' | '.join([NAMES[s], cell(sa, sb, 'avg'), cell(sa, sb, 'p95'), cell(sa, sb, 'p99'), cell(sa, sb, 'f50'), cell(sa, sb, 'f100'), cell(sa, sb, 'calls'),
                                      cell(sa, sb, 'tris_k'), cell(sa, sb, 'alloc_kb_f'), cell(sa, sb, 'gc_n'), cell(sa, sb, 'heap_mb'), cell(sa, sb, 'vram_mb')]) + ' |')
print('\n'.join(out))
