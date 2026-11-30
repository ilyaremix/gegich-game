"""Листва и кора для деревьев (этап 2.4).

python3 -I tools/assets/foliage.py <папка с Leaf001_1K-PNG> <bark_brown_02_diff_1k.jpg> game/src/assets/tex
Leaf001 (ambientCG, CC0): из одного настоящего листа собирается «гроздь» - сотни листьев с поворотом, размером
и оттенком (липа/клён), с затенением к низу. leaves_a512.webp - RGBA (альфа - вырез листьев).
bark_brown_02 (Poly Haven, CC0) -> bark_a512.webp.
"""
import random, sys
from pathlib import Path
from PIL import Image, ImageEnhance, ImageFilter

src, bark, out = Path(sys.argv[1]), Path(sys.argv[2]), Path(sys.argv[3])
col = Image.open(src / 'Leaf001_1K-PNG_Color.png').convert('RGB'); op = Image.open(src / 'Leaf001_1K-PNG_Opacity.png').convert('L')
leaf = col.copy(); leaf.putalpha(op); leaf = leaf.crop((0, 0, 512, 1024)); leaf = leaf.crop(leaf.getbbox())
rnd = random.Random(7); S = 512
atlas = Image.new('RGBA', (S, S), (0, 0, 0, 0))
for i in range(260):
    # точка внутри круга, гуще к центру
    while True:
        x, y = rnd.uniform(-1, 1), rnd.uniform(-1, 1)
        if x * x + y * y < 1: break
    sz = int(rnd.uniform(46, 84)); lf = leaf.resize((int(sz * leaf.width / leaf.height), sz), Image.LANCZOS)
    lf = lf.rotate(rnd.uniform(0, 360), resample=Image.BICUBIC, expand=True)
    k = rnd.uniform(0.55, 1.15) * (1.0 - 0.35 * (y + 1) / 2)   # низ грозди темнее
    rgb, a = lf.convert('RGB'), lf.getchannel('A')
    rgb = ImageEnhance.Brightness(rgb).enhance(k)
    if rnd.random() < 0.25: rgb = Image.merge('RGB', [c.point(lambda v, m=m: int(min(255, v * m))) for c, m in zip(rgb.split(), (1.12, 1.04, 0.8))])  # желтоватые
    lf = rgb.copy(); lf.putalpha(a)
    px, py = int(S / 2 + x * (S / 2 - 50) - lf.width / 2), int(S / 2 + y * (S / 2 - 50) - lf.height / 2)
    atlas.alpha_composite(lf, (max(0, px), max(0, py)))
# цвет под прозрачными пикселями - средний цвет листвы (без тёмной каймы при фильтрации)
a = atlas.getchannel('A'); rgb = atlas.convert('RGB')
avg = rgb.resize((1, 1), Image.BOX, reducing_gap=None).getpixel((0, 0))
bg = Image.new('RGB', (S, S), avg); bg.paste(rgb, mask=a.point(lambda v: 255 if v > 8 else 0))
for r in (2, 4, 8): bg = Image.composite(bg, bg.filter(ImageFilter.MaxFilter(3)), a.point(lambda v: 255 if v > 8 else 0))
res = bg.copy(); res.putalpha(a)
out.mkdir(parents=True, exist_ok=True)
res.save(out / 'leaves_a512.webp', 'WEBP', quality=88, method=6)
Image.open(bark).convert('RGB').resize((512, 512), Image.LANCZOS).save(out / 'bark_a512.webp', 'WEBP', quality=82, method=6)
prev = Image.new('RGB', (S, S), (40, 40, 60)); prev.paste(res, mask=a); prev.save('/tmp/leaves_preview.png')
print('ok')
