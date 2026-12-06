"""Этап 16: листы сравнения из снимков models16.py shots -> для автора.

  python3 -I tools/hero16/sheets.py /tmp/m16
  compare_A.png / compare_B.png - позы (строки) x модели (столбцы), спереди и сбоку;
  close_<поза>.png - вблизи плечо П, плечо сзади, локоть Л, запястье Л: модели строками.
"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

D = Path(sys.argv[1])
F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 18)
P = [('p_forward', 'Руки вперёд'), ('p_cross', 'Руки через грудь'), ('p_up', 'Руки вверх'), ('p_back', 'Руки за спину'),
     ('ak_ready', 'Автомат наготове'), ('ak_aim', 'Автомат в прицеле'), ('pistol_ready', 'Пистолет двумя руками'), ('pistol_aim', 'Пистолет в прицеле')]
M = [('ubc', 'Вариант 1 (UBC)'), ('mh', 'Вариант 2 (MakeHuman)'), ('old', 'Старая (MetaHuman)')]
cw, ch = 260, 360
for part, items in (('A', P[:4]), ('B', P[4:])):
    S = Image.new('RGB', (150 + cw * 3 * 2, 40 + ch * len(items)), '#1d1e24'); d = ImageDraw.Draw(S)
    for j, (m, ml) in enumerate(M): d.text((150 + j * cw * 2 + 10, 10), ml, fill='#ffd24a', font=F)
    for i, (p, pl) in enumerate(items):
        d.multiline_text((8, 40 + i * ch + ch // 2 - 20), pl.replace(' ', '\n'), fill='#ffffff', font=F)
        for j, (m, ml) in enumerate(M):
            for k, v in enumerate(('front', 'right')):
                f = D / f'{m}_{p}_{v}.png'
                if f.exists(): S.paste(Image.open(f).crop((70, 120, 450, 640)).resize((cw, ch)), (150 + j * cw * 2 + k * cw, 40 + i * ch))
    S.save(D / f'compare_{part}.png')
C = [('shoulder_r', 'плечо П'), ('shoulder_rb', 'плечо П сзади'), ('elbow_l', 'локоть Л'), ('wrist_l', 'запястье Л')]
for p, pl in P + [('idle', 'Стойка'), ('hook', 'Хук')]:
    S = Image.new('RGB', (190 + 300 * len(C), 66 + 300 * 3), '#1d1e24'); d = ImageDraw.Draw(S)
    d.text((8, 6), 'Вблизи: ' + pl, fill='#ffd24a', font=F)
    for k, (c, cl) in enumerate(C): d.text((190 + k * 300 + 8, 38), cl, fill='#ffffff', font=F)
    for i, (m, ml) in enumerate(M):
        d.multiline_text((8, 66 + i * 300 + 120), ml.replace(' (', '\n('), fill='#ffd24a', font=F)
        for k, (c, cl) in enumerate(C):
            f = D / f'{m}_{p}_{c}.png'
            if f.exists(): S.paste(Image.open(f).resize((300, 300)), (190 + k * 300, 66 + i * 300))
    S.save(D / f'close_{p}.png')
print('листы:', D)
