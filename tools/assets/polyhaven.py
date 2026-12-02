#!/usr/bin/env python3
"""Этап 7.18: фото-ассеты Poly Haven (CC0) в формат игры.

Текстуры: цвет (Diffuse) -> <key>_a{1k,512}.webp (sRGB); нормаль OpenGL (nor_gl) + шероховатость (Rough) ->
<key>_n{1k,512}.webp: R, G - нормаль, B - шероховатость (как у остальных наборов game/src/assets/tex).
HDRI: 1k .hdr как есть -> game/src/assets/hdr/<key>.hdr. ambientCG (ливнёвка, люк): цвет + прозрачность (альфа) -> _a, нормаль + шероховатость -> _n.

python3 -I tools/assets/polyhaven.py /tmp/ph_src game/src/assets
"""
import json, os, sys, urllib.request
from PIL import Image

TEX = {  # ключ в игре: id на Poly Haven
    'slab': 'granite_tile_04',          # плиты тротуара
    'sandst': 'large_sandstone_blocks',  # руст стены Пассажа
    'peel': 'damaged_plaster',           # отвалившаяся штукатурка с кирпичом
    'denim': 'denim_fabric',             # джинсы героев (рельеф ткани)
    'leather': 'leather_white',          # куртка героев (рельеф кожи)
}
NORMAL_ONLY = {'denim', 'leather'}  # у ткани героев нужен только рельеф - цвет берётся из атласа персонажа
HDR = {'night': 'vignaioli_night', 'dawn': 'venice_dawn_2'}
ACG = {'grate': 'Grate001', 'manhole': 'ManholeCover005'}  # ambientCG (CC0): ливнёвка и люк - фото-сканы с прозрачностью


def get(url, path):
    if os.path.exists(path) and os.path.getsize(path) > 1000:
        return path
    req = urllib.request.Request(url, headers={'User-Agent': 'gegich-game-assets'})
    with urllib.request.urlopen(req, timeout=120) as r, open(path, 'wb') as f:
        f.write(r.read())
    return path


def files(aid):
    req = urllib.request.Request('https://api.polyhaven.com/files/' + aid, headers={'User-Agent': 'gegich-game-assets'})
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.load(r)


def main(src, dst):
    os.makedirs(src, exist_ok=True)
    tex_dir, hdr_dir = os.path.join(dst, 'tex'), os.path.join(dst, 'hdr')
    os.makedirs(tex_dir, exist_ok=True); os.makedirs(hdr_dir, exist_ok=True)
    for key, aid in TEX.items():
        f = files(aid)
        def pick(names):
            for n in names:
                if n in f:
                    return f[n]['1k']['jpg']['url']
            raise SystemExit('нет карты %s у %s (%s)' % (names, aid, list(f)))
        dif = get(pick(['Diffuse', 'diff']), os.path.join(src, aid + '_diff.jpg'))
        nor = get(pick(['nor_gl']), os.path.join(src, aid + '_nor.jpg'))
        rou = get(pick(['Rough', 'rough']), os.path.join(src, aid + '_rough.jpg'))
        a = Image.open(dif).convert('RGB')
        n = Image.open(nor).convert('RGB').resize(a.size)
        r = Image.open(rou).convert('L').resize(a.size)
        nr, ng, _ = n.split()
        packed = Image.merge('RGB', (nr, ng, r))
        for tag, s in (('1k', 1024), ('512', 512)):
            if key not in NORMAL_ONLY:
                a.resize((s, s), Image.LANCZOS).save(os.path.join(tex_dir, '%s_a%s.webp' % (key, tag)), quality=88, method=6)
            packed.resize((s, s), Image.LANCZOS).save(os.path.join(tex_dir, '%s_n%s.webp' % (key, tag)), quality=92, method=6)
        print('tex', key, aid, a.size)
    import zipfile
    for key, aid in ACG.items():
        z = get('https://ambientcg.com/get?file=%s_1K-JPG.zip' % aid, os.path.join(src, aid + '.zip'))
        zf = zipfile.ZipFile(z)
        rd = lambda suf: Image.open(zf.open('%s_1K-JPG_%s.jpg' % (aid, suf)))
        a = rd('Color').convert('RGB'); op = rd('Opacity').convert('L').resize(a.size)
        n = rd('NormalGL').convert('RGB').resize(a.size); r = rd('Roughness').convert('L').resize(a.size)
        ar, ag, ab = a.split(); nr, ng, _ = n.split()
        ca, packed = Image.merge('RGBA', (ar, ag, ab, op)), Image.merge('RGB', (nr, ng, r))
        for tag, sz in (('1k', 1024), ('512', 512)):
            ca.resize((sz, sz), Image.LANCZOS).save(os.path.join(tex_dir, '%s_a%s.webp' % (key, tag)), quality=88, method=6)
            packed.resize((sz, sz), Image.LANCZOS).save(os.path.join(tex_dir, '%s_n%s.webp' % (key, tag)), quality=92, method=6)
        print('acg', key, aid)
    for key, aid in HDR.items():
        f = files(aid)
        get(f['hdri']['1k']['hdr']['url'], os.path.join(hdr_dir, key + '.hdr'))
        print('hdr', key, aid, os.path.getsize(os.path.join(hdr_dir, key + '.hdr')))


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
