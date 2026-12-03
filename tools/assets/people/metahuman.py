"""Этап 9.8: MetaHuman (Epic, выгрузка из Unreal Engine) -> .glb игры на её скелете (65 костей UE-манекена).

python3 -I tools/assets/people/metahuman.py <папка mh> <ключ> <выход.glb> [атлас 4096|2048] [рост]

<папка mh>: export/mesh/*.fbx и stage/*.png - так их выкладывают mh/export.py и mh/export2.py в проекте UE
(см. журнал 9.8). Шаги: mh_bpy.py (Blender: склейка головы, тела, одежды, карточек волос; LOD для толпы) ->
rocketbox.rerig (пересадка на скелет игры) -> свой атлас (плитки по материалу, вырезаны по используемой области UV) ->
rocketbox.write_glb (тот же формат, что у людей Rocketbox: альфа цвета - класс материала, вторая карта RG нормаль + B шероховатость).
"""
import sys, subprocess, json
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE)); sys.path.insert(0, str(HERE.parent / 'chars'))
import rocketbox as RB  # noqa

Image.MAX_IMAGE_PIXELS = None
CLS = RB.CLS

# плитки атласа 4096: [x, y, w, h]
LAYOUT = dict(head=(0, 0, 2048, 2048), body=(2048, 0, 2048, 2048), shirt=(0, 2048, 1024, 1024), short=(1024, 2048, 1024, 1024),
              hair=(2048, 2048, 512, 2048), goatee=(2560, 2048, 1024, 1024), mustache=(3584, 2048, 512, 512), brows=(3584, 2560, 512, 512),
              teeth=(0, 3072, 512, 512), shoe=(1536, 3072, 512, 512), eye=(512, 3072, 512, 512), lashes=(1024, 3072, 512, 512))
HAIRC = np.array([0.42, 0.33, 0.22])      # русый «ёжик» (как в MetaHuman Creator)
BEARD = np.array([0.20, 0.135, 0.09])     # борода и брови темнее
SHIRT = np.array([0.80, 0.80, 0.78])      # белая футболка (как в MetaHuman Creator)
SHORT = np.array([0.16, 0.17, 0.19])      # тёмные шорты


def load(st, n, mode=None):
    p = st / (n + '.png')
    if not p.exists(): return None
    im = Image.open(p)
    return im.convert(mode) if mode else im


def crop(im, box, size):
    W, H = im.size; u0, v0, u1, v1 = box
    return im.crop((int(u0 * W), int(v0 * H), int(np.ceil(u1 * W)), int(np.ceil(v1 * H)))).resize(size, Image.LANCZOS)


def nrm_dx(im, size, box):
    """нормаль UE (DirectX, Y вниз) -> glTF (OpenGL): G переворачиваем"""
    a = np.asarray(crop(im.convert('RGB'), box, size)).astype(np.float32)
    a[..., 1] = 255 - a[..., 1]
    return a


def hair_tile(attr, size, box, alpha_k, base=HAIRC):
    """карточки волос: атлас Attribute (R - глубина, G - покрытие, B - от корня к кончику) -> цвет + альфа (класс «волосы» <= 180)"""
    a = np.asarray(crop(attr.convert('RGB'), box, size)).astype(np.float32) / 255
    cov = np.clip(a[..., 1] * alpha_k, 0, 1); dep = a[..., 0]; tip = a[..., 2]
    c = base[None, None, :] * (0.7 + 0.45 * dep[..., None]) * (0.85 + 0.3 * tip[..., None])
    rgb = np.clip(c * 255, 0, 255)
    al = np.clip(cov * 255, 0, CLS['hair'])
    # цвет под прозрачным - тёмный волос (без светлой каймы на мипах)
    return np.dstack([rgb, al]).astype(np.uint8)


def build_atlas(st, mats, boxes, S):
    k = S / 4096
    col = np.zeros((S, S, 4), np.uint8); col[..., :3] = 128; col[..., 3] = 255
    nrm = np.zeros((S, S, 3), np.uint8); nrm[..., 0] = nrm[..., 1] = 128; nrm[..., 2] = 204
    for m in mats:
        x, y, w, h = [int(v * k) for v in LAYOUT[m]]; sz = (w, h); box = boxes[m]
        C = None; N = None; R = np.full((h, w), 0.8, np.float32)
        if m in ('head', 'body'):
            pre = 'T_Head_LOD1' if m == 'head' else 'T_Body'
            C = np.asarray(crop(load(st, pre + '_BC_VT', 'RGB'), box, sz)).astype(np.float32)
            N = nrm_dx(load(st, pre + '_N_VT'), sz, box)
            srmf = np.asarray(crop(load(st, pre + '_SRMF_VT', 'RGBA'), box, sz)).astype(np.float32) / 255
            R = np.clip(srmf[..., 1], 0.3, 0.9)
            al = np.full((h, w), CLS['skin'], np.float32)
            if m == 'head':
                # волосистая часть в запечённой карте серая (без волос) - красим тёмным «ёжиком»: между карточками не светит кожа
                mx = C.max(2); sat = (mx - C.min(2)) / (mx + 1e-3)
                yy = np.linspace(0, 1, h)[:, None] * np.ones((1, w))
                sc = np.clip((0.16 - sat) / 0.07, 0, 1) * np.clip((0.62 - yy) / 0.1, 0, 1)
                sc = np.asarray(Image.fromarray((sc * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(w / 512)), np.float32) / 255
                C = C * (1 - sc[..., None] * 0.85) + (HAIRC * 255 * 0.55)[None, None, :] * sc[..., None] * 0.85
                Y = C @ np.array([0.299, 0.587, 0.114]); al[(Y < 45) | (sc > 0.3)] = CLS['cloth']   # не кожа (без пор и блеска)
            C = np.dstack([C, al])
        elif m in ('shirt', 'short'):
            pre = 'DG_bodyShapeA_' + m.capitalize()
            ao = np.asarray(crop(load(st, pre + '_AO', 'RGB'), box, sz)).astype(np.float32)[..., 0] / 255
            base = SHIRT if m == 'shirt' else SHORT
            msk = np.asarray(crop(load(st, pre + '_Mask', 'RGB'), box, sz)).astype(np.float32) / 255
            tint = 1.0 - 0.12 * msk[..., 1:2]   # второй регион (горловина, пояс) - чуть темнее
            C = np.clip(base[None, None, :] * tint * (0.35 + 0.65 * ao[..., None]) * 255, 0, 255)
            C = np.dstack([C, np.full((h, w), CLS['cloth'])])
            N = nrm_dx(load(st, pre + '_Normal'), sz, box); R[:] = 0.88
        elif m == 'shoe':
            # чёрные кроссовки: верх - кожа с зерном, белая подошва с полоской (v - высота: внизу картинки - подошва)
            yy = np.linspace(1, 0, h)[:, None] * np.ones((1, w)); rng = np.random.default_rng(5)
            nz = np.asarray(Image.fromarray((rng.random((h, w)) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2)), np.float32) / 255
            up = np.array([0.055, 0.055, 0.06]) * (0.85 + 0.3 * nz[..., None]); sole = np.array([0.86, 0.85, 0.82]) * (0.95 + 0.05 * nz[..., None])
            t = np.clip((0.2 - yy) / 0.012, 0, 1)[..., None]
            C = up * (1 - t) + sole * t
            C[(yy > 0.2) & (yy < 0.225)] = [0.2, 0.2, 0.21]
            C = np.dstack([C * 255, np.full((h, w), CLS['cloth'])]); R = np.where(yy < 0.2, 0.7, 0.5).astype(np.float32)
        elif m == 'teeth':
            C = np.asarray(crop(load(st, 'T_Teeth_BC', 'RGB'), box, sz)).astype(np.float32)
            C = np.dstack([C, np.full((h, w), CLS['cloth'])]); R[:] = 0.35
        elif m == 'eye':
            sc = load(st, 'T_EyeScleraL_BC', 'RGB').resize(sz, Image.LANCZOS)
            ir = load(st, 'T_EyeIrisL_BC', 'RGB'); d = int(w * 0.34); ir = ir.resize((d, d), Image.LANCZOS)
            yy, xx = np.mgrid[0:d, 0:d]; r = np.hypot(xx - d / 2 + 0.5, yy - d / 2 + 0.5) / (d / 2)
            mk = Image.fromarray((np.clip((1.0 - r) / 0.08, 0, 1) * 255).astype(np.uint8))
            sc.paste(ir, (w // 2 - d // 2, h // 2 - d // 2), mk)
            C = np.dstack([np.asarray(sc).astype(np.float32), np.full((h, w), CLS['cloth'])]); R[:] = 0.12
        elif m == 'lashes':
            cv = np.asarray(crop(load(st, 'T_Eyelashes_S_Sparse_Coverage', 'RGB'), box, sz)).astype(np.float32)[..., 0] / 255
            C = np.dstack([np.full((h, w, 3), 10.0), np.clip(cv * 1.6 * 255, 0, CLS['hair'])]); R[:] = 0.6
        else:
            src = dict(hair='Hair_S_BrushCut', goatee='Goatee_M_Soulpatch', mustache='Mustache_M_Curly', brows='Eyebrows_M_Dense')[m]
            C = hair_tile(load(st, src + '_CardsAtlas_Attribute'), sz, box, dict(hair=1.6, brows=1.3, goatee=1.4, mustache=1.4)[m], HAIRC if m == 'hair' else BEARD).astype(np.float32); R[:] = 0.6
        col[y:y + h, x:x + w] = np.clip(C, 0, 255).astype(np.uint8)
        if N is None: N = np.zeros((h, w, 3), np.float32); N[..., 0] = N[..., 1] = 128
        nrm[y:y + h, x:x + w] = np.dstack([N[..., 0], N[..., 1], R * 255]).astype(np.uint8)
    return Image.fromarray(col, 'RGBA'), Image.fromarray(nrm, 'RGB')


def main():
    src = Path(sys.argv[1]); key = sys.argv[2]; dst = Path(sys.argv[3])
    S = int(sys.argv[4]) if len(sys.argv) > 4 else 4096; height = float(sys.argv[5]) if len(sys.argv) > 5 else 1.80
    name = key.capitalize() if key == 'gegich' else key
    raw = Path('/tmp') / f'mh_{key}_raw.glb'
    r = subprocess.run(['/tmp/bpyenv/bin/python', str(HERE / 'mh_bpy.py'), '--', str(src / 'export' / 'mesh'), name, str(raw)], capture_output=True, text=True)
    print('\n'.join(l for l in r.stdout.splitlines() if any(t in l for t in ('full', 'lod ', '??', 'тело'))))
    if r.returncode: print(r.stderr[-3000:]); sys.exit(1)
    skel, meshes = RB.rerig(raw, RB.Base('m'), height, upright=('Head',), src_bind=True)
    mats = skel['mats']
    # используемая область UV каждого материала (по полной сетке); сдвиг UDIM (у тела u в 1..2)
    boxes, off = {}, {}
    d = meshes['body']
    for i, m in enumerate(mats):
        tv = np.unique(d['I'][d['MI'] == i]); uv = d['UV'][tv]
        o = np.floor(uv.min(0) + 1e-4); u = uv - o; off[i] = o
        lo = np.clip(u.min(0) - 0.004, 0, 1); hi = np.clip(u.max(0) + 0.004, 0, 1)
        if m in ('head', 'body', 'shirt', 'short', 'teeth', 'eye', 'lashes', 'shoe'): lo, hi = np.zeros(2), np.ones(2)
        boxes[m] = (lo[0], lo[1], hi[0], hi[1])
        print(f'  {m}: uv {lo.round(3)}..{hi.round(3)} сдвиг {o}')
    col, nrm = build_atlas(src / 'stage', mats, boxes, S)

    def uvmap(UV, mv):
        out = np.zeros_like(UV)
        for i, m in enumerate(mats):
            s_ = mv == i
            if not s_.any(): continue
            x, y, w, h = LAYOUT[m]; u0, v0, u1, v1 = boxes[m]; u = UV[s_] - off[i]
            out[s_, 0] = (x + np.clip((u[:, 0] - u0) / (u1 - u0), 0, 1) * w) / 4096
            out[s_, 1] = (y + np.clip((u[:, 1] - v0) / (v1 - v0), 0, 1) * h) / 4096
        return out
    h = float(meshes['body']['P'][:, 1].max())
    RB.write_glb(dst, key, 'm', skel, meshes, col, nrm, dict(source='Epic MetaHuman ' + name, license='Unreal Engine EULA (MetaHuman)', role='hero', height=round(h, 3)),
                 uvmap=uvmap, gen='gegich metahuman.py', cpr='MetaHuman (Epic Games), только для игр/проектов по лицензии Unreal Engine; пересажено на скелет игры')
    col.convert('RGB').resize((1024, 1024)).save('/tmp/mh/atlas_col.png'); nrm.resize((1024, 1024)).save('/tmp/mh/atlas_nrm.png')
    mp = dst.parent / 'manifest.json'
    old = json.loads(mp.read_text()) if mp.exists() else {}
    old[key] = dict(file=key + '.glb', src='MetaHuman ' + name, sex='m', role='hero', height=round(h, 3), bytes=dst.stat().st_size)
    mp.write_text(json.dumps(old, ensure_ascii=False, indent=1))


if __name__ == '__main__':
    main()
