"""Этап 13: сравнение двух прогонов etalon.sh (эталон и новая сборка).

python3 -I tools/test/etalon_cmp.py /tmp/et_base /tmp/et_new [порог_пикселей=0.02]

По каждому набору: код выхода, ошибки страницы, поля ok/все проверки (true/false), числа (вызовы отрисовки и т.п. -
разница), снимки: доля заметно отличающихся пикселей (|разница| > 24 из 255 по любому каналу) и средняя разница.
Случайное (боты, листва, надписи HUD, прохожие) даёт небольшие расхождения - смотреть на крупные.
"""
import json, sys
from pathlib import Path

A, B = Path(sys.argv[1]), Path(sys.argv[2])
TH = float(sys.argv[3]) if len(sys.argv) > 3 else 0.02


def tail_json(p):
    if not p.exists(): return None
    t = p.read_text(encoding='utf-8', errors='replace')
    # последний объект JSON верхнего уровня в логе
    for i in [k for k in range(len(t)) if t[k] == '{' and (k == 0 or t[k - 1] == '\n')][::-1]:
        try:
            return json.JSONDecoder().raw_decode(t[i:])[0]
        except Exception:
            continue
    return None


def flat(d, pre=''):
    out = {}
    if isinstance(d, dict):
        for k, v in d.items(): out.update(flat(v, f'{pre}.{k}' if pre else k))
    elif isinstance(d, list) and len(d) <= 12 and all(isinstance(x, (int, float, bool, str)) or x is None for x in d):
        out[pre] = d
    elif isinstance(d, list):
        for i, v in enumerate(d[:40]): out.update(flat(v, f'{pre}[{i}]'))
    else:
        out[pre] = d
    return out


def img_diff(a, b):
    try:
        from PIL import Image, ImageChops
    except ImportError:
        return None
    ia, ib = Image.open(a).convert('RGB'), Image.open(b).convert('RGB')
    if ia.size != ib.size: return (1.0, 255.0)
    d = ImageChops.difference(ia, ib)
    px = list(d.get_flattened_data() if hasattr(d, 'get_flattened_data') else d.getdata()); n = len(px)
    big = sum(1 for p in px if max(p) > 24)
    mean = sum(sum(p) for p in px) / (3 * n)
    return big / n, mean


bad = 0
for rc in sorted(A.glob('*.rc')):
    s = rc.stem
    ra, rb = rc.read_text().strip(), (B / (s + '.rc')).read_text().strip() if (B / (s + '.rc')).exists() else 'нет'
    print(f'== {s}: код {ra} -> {rb}')
    if ra != rb: bad += 1
    ja, jb = tail_json(A / (s + '.log')), tail_json(B / (s + '.log'))
    if ja is not None and jb is not None:
        fa, fb = flat(ja), flat(jb)
        for k in sorted(set(fa) | set(fb)):
            va, vb = fa.get(k), fb.get(k)
            if va == vb: continue
            if isinstance(va, bool) or isinstance(vb, bool) or k.startswith('ok') or '.ok' in k or k.endswith('errors'):
                print(f'   !! {k}: {va} -> {vb}'); bad += 1
            elif isinstance(va, (int, float)) and isinstance(vb, (int, float)):
                print(f'   {k}: {va} -> {vb} ({vb - va:+.4g})')
            else:
                print(f'   {k}: {str(va)[:60]} -> {str(vb)[:60]}')
    for pa in sorted((A / s).rglob('*.png')) if (A / s).exists() else []:
        pb = B / s / pa.relative_to(A / s)
        if not pb.exists(): print(f'   нет снимка {pa.name}'); continue
        r = img_diff(pa, pb)
        if r is None: break
        mark = '  <-- заметно' if r[0] > TH else ''
        print(f'   снимок {pa.name}: {r[0] * 100:.2f}% пикселей, средняя разница {r[1]:.2f}{mark}')
print('итог:', 'есть расхождения в проверках' if bad else 'проверки совпадают (числа и снимки - см. выше)')
