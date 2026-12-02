"""Этап 9: атлас листвы для деревьев с ветками, кустов и травы.

python3 -I tools/assets/foliage2.py <папка с Leaf001_1K-PNG> game/src/assets/tex
Leaf001 (ambientCG, CC0) - один настоящий лист. Атлас 1024x1024 (и 512), четыре ячейки 512:
  0, 1, 2 - «веточки»: изогнутый прут с боковыми побегами, листья парами вдоль него (повёрнуты по побегу,
            размер растёт к концу, у основания темнее) - рваный живой силуэт вместо круглой «грозди»;
  3       - пучок травы: сотня изогнутых сужающихся травинок, у корня темнее, кончики выгоревшие.
Ячейка: u = (i % 2) / 2, v = (i // 2) / 2 (низ картинки - v = 0). Основание веточки и травы - внизу ячейки по центру.
twig_a1k.webp / twig_a512.webp - RGBA (альфа - вырез).
"""
import math, random, sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter

src, out = Path(sys.argv[1]), Path(sys.argv[2])
col = Image.open(src / 'Leaf001_1K-PNG_Color.png').convert('RGB'); op = Image.open(src / 'Leaf001_1K-PNG_Opacity.png').convert('L')
leaf = col.copy(); leaf.putalpha(op); leaf = leaf.crop((0, 0, 512, 1024)); leaf = leaf.crop(leaf.getbbox())
S = 1024; C = 512
atlas = Image.new('RGBA', (S, S), (0, 0, 0, 0))


def tint(lf, k, warm):
    rgb, a = lf.convert('RGB'), lf.getchannel('A')
    rgb = ImageEnhance.Brightness(rgb).enhance(k)
    if warm: rgb = Image.merge('RGB', [c.point(lambda v, m=m: int(min(255, v * m))) for c, m in zip(rgb.split(), warm)])
    r = rgb.copy(); r.putalpha(a); return r


def put_leaf(img, x, y, ang, sz, k, warm):
    """лист основанием в (x, y), кончик - по направлению ang (рад, 0 - вверх)"""
    lf = leaf.resize((max(4, int(sz * leaf.width / leaf.height)), int(sz)), Image.LANCZOS)
    lf = tint(lf, k, warm)
    # исходный лист: кончик вверху; основание - низ картинки. Сдвигаем так, чтобы низ был в (x, y)
    pad = Image.new('RGBA', (lf.width, lf.height * 2), (0, 0, 0, 0)); pad.paste(lf, (0, 0))
    r = pad.rotate(-math.degrees(ang), resample=Image.BICUBIC, expand=True)
    img.alpha_composite(r, (int(x - r.width / 2), int(y - r.height / 2)))


def twig(img, ox, oy, seed):
    rnd = random.Random(seed); d = ImageDraw.Draw(img)
    # главный прут: изогнутая кривая снизу вверх
    bend = rnd.uniform(-0.5, 0.5); N = 14; pts = []
    for i in range(N + 1):
        t = i / N; pts.append((ox + C / 2 + math.sin(t * 2.2 + seed) * 26 + bend * 90 * t * t, oy + C - 18 - t * (C - 150)))
    def stem(P, w0, w1):
        for i in range(len(P) - 1):
            w = w0 + (w1 - w0) * i / (len(P) - 1)
            d.line([P[i], P[i + 1]], fill=(74, 56, 40, 255), width=max(1, int(w)))
    stem(pts, 9, 2)
    branches = [pts]
    # боковые побеги
    for b in range(rnd.randint(4, 6)):
        i0 = rnd.randint(3, N - 3); sx, sy = pts[i0]; side = -1 if b % 2 else 1
        ang = side * rnd.uniform(0.5, 1.0); L = rnd.uniform(90, 160) * (1.1 - i0 / N * 0.5); P = [(sx, sy)]
        for j in range(1, 7):
            a = ang * (1 - j * 0.06); P.append((P[-1][0] + math.sin(a) * L / 6, P[-1][1] - math.cos(a) * L / 6))
        stem(P, 5 - i0 / N * 2, 1.5); branches.append(P)
    # листья вдоль прутьев: парами, к концу крупнее; верхушка - пучок
    for P in branches:
        n = len(P)
        for i in range(1, n):
            t = i / (n - 1); x, y = P[i]; px, py = P[i - 1]; da = math.atan2(x - px, -(y - py))
            for s in (-1, 1):
                if rnd.random() < 0.18: continue
                a = da + s * rnd.uniform(0.6, 1.25); sz = rnd.uniform(62, 92) * (0.75 + 0.45 * t)
                k = rnd.uniform(0.62, 1.12) * (0.72 + 0.28 * t)
                warm = (1.12, 1.04, 0.78) if rnd.random() < 0.2 else ((0.9, 1.0, 0.92) if rnd.random() < 0.3 else None)
                put_leaf(img, x, y, a, sz, k, warm)
        x, y = P[-1]; px, py = P[-2]; da = math.atan2(x - px, -(y - py))
        put_leaf(img, x, y, da + rnd.uniform(-0.2, 0.2), rnd.uniform(80, 100), rnd.uniform(0.9, 1.15), None)


def grass(img, ox, oy, seed):
    rnd = random.Random(seed); lay = Image.new('RGBA', (C, C), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    for b in range(150):
        x0 = C / 2 + rnd.gauss(0, 50); h = rnd.uniform(0.45, 0.95) * (C - 30); lean = rnd.uniform(-0.6, 0.6) + (x0 - C / 2) / 220
        w = rnd.uniform(5, 11); g = rnd.uniform(0.7, 1.15); dry = rnd.random() < 0.25
        N = 10; L, Rr = [], []
        for i in range(N + 1):
            t = i / N; x = x0 + lean * h * t * t * 0.55; y = C - 4 - h * t; ww = w * (1 - t) ** 0.8
            L.append((x - ww / 2, y)); Rr.append((x + ww / 2, y))
        base = (46, 62, 28) if not dry else (88, 84, 46)
        tipc = (118, 148, 62) if not dry else (176, 160, 96)
        # травинка сегментами - цвет от корня к кончику
        for i in range(N):
            t = (i + 0.5) / N; c = tuple(int((base[j] + (tipc[j] - base[j]) * t) * g) for j in range(3))
            d.polygon([L[i], Rr[i], Rr[i + 1], L[i + 1]], fill=c + (255,))
    img.alpha_composite(lay, (ox, oy))


for i, s in enumerate((11, 23, 37)):
    cell = Image.new('RGBA', (C, C), (0, 0, 0, 0)); twig(cell, 0, 0, s)
    atlas.alpha_composite(cell, ((i % 2) * C, S - C - (i // 2) * C))
cell = Image.new('RGBA', (C, C), (0, 0, 0, 0)); grass(cell, 0, 0, 5); atlas.alpha_composite(cell, (C, 0))
# цвет под прозрачным - средний (без тёмной каймы при мипах)
a = atlas.getchannel('A'); rgb = atlas.convert('RGB'); m = a.point(lambda v: 255 if v > 8 else 0)
avg = rgb.resize((1, 1), Image.BOX).getpixel((0, 0))
bg = Image.new('RGB', (S, S), avg); bg.paste(rgb, mask=m)
for r in range(4): bg = Image.composite(bg, bg.filter(ImageFilter.MaxFilter(3)), m)
res = bg.copy(); res.putalpha(a)
out.mkdir(parents=True, exist_ok=True)
res.save(out / 'twig_a1k.webp', 'WEBP', quality=88, method=6)
res.resize((512, 512), Image.LANCZOS).save(out / 'twig_a512.webp', 'WEBP', quality=88, method=6)
prev = Image.new('RGB', (S, S), (255, 0, 255)); prev.paste(res, mask=a); prev.save('/tmp/twig_preview.png')
print('ok')
