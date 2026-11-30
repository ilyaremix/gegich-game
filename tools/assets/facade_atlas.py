"""Атлас петербургских фасадов (этап 2.4): 4 стиля x 4 модуля, клетка = один пролёт (3,3 м) x один этаж (3,6 м).

python3 -I tools/assets/facade_atlas.py game/src/assets/tex
Столбцы (стили): 0 классицизм (прямой сандрик), 1 эклектика (фронтон), 2 модерн (арочные окна), 3 кирпич.
Строки (снизу вверх, как v текстуры): 0 первый этаж - витрина, 1 этаж - окно, 2 этаж - балкон, 3 первый этаж - парадная.
facade_a*.webp - цвет (штукатурка нейтральная, её красит цвет дома). facade_n*.webp - R стекло, G высота (рельеф), B маска
покраски (255 - штукатурка в цвет дома, 0 - белый декор, камень, кирпич, металл).
"""
import random, sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

OUT = Path(sys.argv[1]); C = 256; N = 4
A = Image.new('RGB', (C * N, C * N)); D = Image.new('RGB', (C * N, C * N))
da, dd = ImageDraw.Draw(A), ImageDraw.Draw(D)
rnd = random.Random(2104)
PL, TRIM, GL, FR = (226, 224, 218), (238, 234, 226), (26, 32, 46), (232, 230, 224)

def R(x0, y0, x1, y1, col, glass=0, h=128, tint=0):
    da.rectangle([x0, y0, x1 - 1, y1 - 1], fill=col); dd.rectangle([x0, y0, x1 - 1, y1 - 1], fill=(glass, h, tint))

def P(pts, col, glass=0, h=128, tint=0):
    da.polygon(pts, fill=col); dd.polygon(pts, fill=(glass, h, tint))

def E(box, col, glass=0, h=128, tint=0):
    da.ellipse(box, fill=col); dd.ellipse(box, fill=(glass, h, tint))

def window(ox, oy, x0, y0, x1, y1, style, door=False):
    """Окно с наличником: проём x0..x1, y0..y1 (верх y0). Возвращает верх наличника."""
    arch = style == 2
    # наличник (белый, выступает)
    R(ox + x0 - 12, oy + y0 - 2, ox + x1 + 12, oy + y1 + 2, TRIM, h=180)
    if arch: E((ox + x0 - 12, oy + y0 - (x1 - x0) // 2 - 12, ox + x1 + 12, oy + y0 + (x1 - x0) // 2 + 12), TRIM, h=180)
    # откос (тень проёма)
    R(ox + x0 - 2, oy + y0, ox + x1 + 2, oy + y1, (150, 148, 144), h=60)
    if arch: E((ox + x0 - 2, oy + y0 - (x1 - x0) // 2 - 2, ox + x1 + 2, oy + y0 + (x1 - x0) // 2 + 2), (150, 148, 144), h=60)
    # рама и стекло
    R(ox + x0 + 4, oy + y0 + 4, ox + x1 - 4, oy + y1 - 4, FR, h=90)
    R(ox + x0 + 9, oy + y0 + 9, ox + x1 - 9, oy + y1 - 9, GL, glass=255, h=40)
    if arch:
        E((ox + x0 + 4, oy + y0 - (x1 - x0) // 2 + 4, ox + x1 - 4, oy + y0 + (x1 - x0) // 2 - 4), FR, h=90)
        E((ox + x0 + 9, oy + y0 - (x1 - x0) // 2 + 9, ox + x1 - 9, oy + y0 + (x1 - x0) // 2 - 9), GL, glass=255, h=40)
        R(ox + x0 + 9, oy + y0, ox + x1 - 9, oy + y0 + 12, GL, glass=255, h=40)
    # переплёт: средник и фрамуга
    cx = (x0 + x1) // 2
    R(ox + cx - 3, oy + y0 + 4, ox + cx + 3, oy + y1 - 4, FR, h=95)
    ty = y0 + (y1 - y0) // 3 if not door else y0 + 26
    R(ox + x0 + 4, oy + ty - 3, ox + x1 - 4, oy + ty + 3, FR, h=95)
    if arch: R(ox + cx - 5, oy + y0 - (x1 - x0) // 2 - 14, ox + cx + 5, oy + y0 - (x1 - x0) // 2 + 4, TRIM, h=210)  # замковый камень
    return y0 - 2

def plaster(ox, oy, style, rust=False):
    if style == 3:  # кирпичная кладка (не красится)
        R(ox, oy, ox + C, oy + C, (150, 76, 58), h=118)
        for row in range(0, C, 9):
            off = 0 if (row // 9) % 2 else 11
            R(ox, oy + row, ox + C, oy + row + 2, (196, 186, 172), h=90)
            for x in range(-off, C, 22): R(ox + x, oy + row, ox + x + 2, oy + row + 9, (196, 186, 172), h=90)
        for _ in range(500):
            x, y = rnd.randrange(C), rnd.randrange(C); k = rnd.choice([0.85, 0.92, 1.08, 1.12])
            col = tuple(int(min(255, c * k)) for c in (150, 76, 58)); R(ox + x, oy + y, ox + x + 6, oy + y + 3, col, h=122)
        return
    R(ox, oy, ox + C, oy + C, PL, h=128, tint=255)
    for _ in range(700):  # неровность штукатурки
        x, y = rnd.randrange(C), rnd.randrange(C); v = rnd.randint(-9, 9)
        R(ox + x, oy + y, ox + x + rnd.randint(1, 5), oy + y + rnd.randint(1, 3), tuple(c + v for c in PL), h=128 + v, tint=255)
    if rust:  # рустовка первого этажа
        for y in range(18, C - 30, 28): R(ox, oy + y, ox + C, oy + y + 4, (176, 174, 168), h=70, tint=255)

def cell(col, row):
    ox, oy = col * C, (N - 1 - row) * C
    style, ground = col, row in (0, 3)
    plaster(ox, oy, style, rust=ground)
    # лопатки (пилястры) по краям пролёта
    if style != 3:
        R(ox, oy, ox + 14, oy + C, (234, 232, 226), h=160, tint=255); R(ox + C - 14, oy, ox + C, oy + C, (234, 232, 226), h=160, tint=255)
    else:
        R(ox, oy, ox + 14, oy + C, (232, 226, 214), h=150); R(ox + C - 14, oy, ox + C, oy + C, (232, 226, 214), h=150)
    if row == 0:  # витрина магазина + вывеска + цоколь
        R(ox + 34, oy + 40, ox + 222, oy + 66, (36, 38, 46), h=150)                      # короб вывески
        R(ox + 34, oy + 70, ox + 222, oy + 226, (54, 56, 62), h=110)                     # рама витрины
        R(ox + 42, oy + 78, ox + 214, oy + 218, GL, glass=255, h=40)
        R(ox + 125, oy + 78, ox + 131, oy + 218, (54, 56, 62), h=110)
        R(ox, oy + 226, ox + C, oy + C, (112, 110, 108), h=150)                          # гранитный цоколь
    elif row == 3:  # парадная: дверь с фрамугой
        window(ox, oy, 88, 70, 168, 226, 2 if style == 2 else 0, door=True)
        R(ox + 98, oy + 104, ox + 158, oy + 222, (86, 58, 38), h=70)                     # деревянная дверь
        R(ox + 126, oy + 104, ox + 130, oy + 222, (60, 40, 26), h=60)
        R(ox + 72, oy + 52, ox + 184, oy + 62, TRIM, h=210)                              # козырёк-карниз
        R(ox, oy + 226, ox + C, oy + C, (112, 110, 108), h=150)
    else:  # этаж: окно (2 - балконная дверь с балконом)
        balcony = row == 2
        y0, y1 = (60, 214) if balcony else (56, 204)
        top = window(ox, oy, 82, y0, 174, y1, style)
        if style == 0: R(ox + 66, oy + top - 16, ox + 190, oy + top - 2, TRIM, h=215)  # прямой сандрик
        if style == 1: P([(ox + 64, oy + top - 2), (ox + 192, oy + top - 2), (ox + 128, oy + top - 30)], TRIM, h=215)  # фронтон
        if not balcony:
            R(ox + 70, oy + y1 + 2, ox + 186, oy + y1 + 12, TRIM, h=220)                 # подоконник
            for k in range(26): R(ox + 80, oy + y1 + 12 + k, ox + 176, oy + y1 + 13 + k, tuple(int(c * (0.86 + 0.14 * k / 26)) for c in PL), h=128, tint=255 if style != 3 else 0)
        else:
            R(ox + 52, oy + 214, ox + 204, oy + 228, (204, 200, 192), h=230)              # плита балкона
            for x in range(56, 202, 9): R(ox + x, oy + 168, ox + x + 3, oy + 214, (36, 36, 40), h=200)  # решётка
            R(ox + 52, oy + 164, ox + 204, oy + 170, (36, 36, 40), h=205)
    # междуэтажный карниз (низ клетки) и тяга (верх)
    R(ox, oy + C - 10, ox + C, oy + C, (240, 236, 228), h=200)
    R(ox, oy, ox + C, oy + 6, (236, 232, 224), h=170)

for c in range(N):
    for r in range(N): cell(c, r)
A = A.filter(ImageFilter.GaussianBlur(0.6)); D = D.filter(ImageFilter.GaussianBlur(0.8))
OUT.mkdir(parents=True, exist_ok=True)
for size, tag in ((1024, '1k'), (512, '512')):
    A.resize((size, size), Image.LANCZOS).save(OUT / f'facade_a{tag}.webp', 'WEBP', quality=86, method=6)
    D.resize((size, size), Image.LANCZOS).save(OUT / f'facade_n{tag}.webp', 'WEBP', quality=92, method=6)
A.resize((512, 512)).save('/tmp/facade_preview.png')
print('ok')
