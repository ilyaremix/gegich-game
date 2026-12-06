"""Этап 16: новые модели героя для витрины models.html -> game/public/models16/{ubc,mh}.glb

  CHARS_SRC=/tmp/chars_src python3 -I tools/assets/hero16/build.py <mh_raw.glb> <выход> [ubc,mh]
    <mh_raw.glb> - Гегич из MakeHuman (tools/assets/hero16/mpfb_gegich.py, Blender + MPFB2)
    CHARS_SRC - исходники Quaternius (tools/assets/chars/fetch.sh): UBC, UAL1/2

Вариант 1 (ubc): Quaternius Universal Base Characters, Superhero_Male (CC0) - родная модель скелета клипов UAL. Плечи сужены
  как в игре (build.Body.reproportion), одежда нарисована на коже (футболка, шорты, кроссовки) с отступом ткани 3-5 мм,
  причёска Hair_Buzzed и борода Hair_Beard Quaternius.
Вариант 2 (mh): MakeHuman (CC0) - худощавый, бородка, белая футболка, чёрные шорты, кроссовки; суставы - из оснастки game_engine
  MPFB, сетка привязана в своей A-позе (без двойной деформации).
Обе: скелет игры (65 костей) + кости-скрутки и помощник плеча (rig16.py), веса плеча и предплечья разложены по скруткам,
  2 материала (непрозрачный: кожа, одежда, глаза; с альфой: волосы, брови, ресницы, борода), атлас webp.
"""
import io, json, struct, sys
from pathlib import Path
import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import rig16  # noqa: E402
from retarget import glb, acc  # noqa: E402

A = sys.argv[1:]
MH_RAW, OUT = Path(A[0]), Path(A[1]); OUT.mkdir(parents=True, exist_ok=True)
WHICH = (A[2] if len(A) > 2 else 'ubc,mh').split(',')
build, B = rig16.base_skeleton()
HINGE = rig16.hinge_axes(build)
HEIGHT = 1.80


# ------------------------------------------------------------------ атлас
class Atlas:
    """атлас из плиток: put(img, (x, y, w, h)) -> функция пересчёта UV"""
    def __init__(self, w, h, fill):
        self.im = Image.new('RGBA', (w, h), fill); self.w, self.h = w, h
        self.layers = {}

    def put(self, img, box, layer=None, g=8):
        """плитка с полями g пикселей (край картинки повторяется) - без чужих цветов по краю UV на мипмапах"""
        x, y, w, h = box
        tgt = self.im if layer is None else self.layers.setdefault(layer[0], Image.new('RGBA', (self.w, self.h), layer[1]))
        if img is not None:
            a = np.asarray(img.convert('RGBA').resize((w - 2 * g, h - 2 * g), Image.LANCZOS))
            tgt.paste(Image.fromarray(np.pad(a, ((g, g), (g, g), (0, 0)), mode='edge')), (x, y))
        return lambda uv: np.stack([(x + g + uv[:, 0] * (w - 2 * g)) / self.w, (y + g + uv[:, 1] * (h - 2 * g)) / self.h], 1)


def webp(im, q=90, alpha=False):
    b = io.BytesIO(); (im if alpha else im.convert('RGB')).save(b, 'WEBP', quality=q, method=6); return b.getvalue()


def recolor_dark(im, k=0.22, keep=0.62):
    """ткань -> почти чёрная: яркость * k, светлые детали (подошва, носки) выше keep остаются"""
    a = np.asarray(im.convert('RGBA')).astype(np.float32) / 255; l = a[..., :3] @ [0.3, 0.59, 0.11]
    light = np.clip((l - keep) / 0.15, 0, 1)[..., None]
    rgb = (l[..., None] * k + 0.02) * (1 - light) + a[..., :3] * light
    a[..., :3] = rgb; return Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8))


def tint(im, rgb, gamma=1.0):
    a = np.asarray(im.convert('RGBA')).astype(np.float32) / 255; a[..., :3] = (a[..., :3] ** gamma) * np.array(rgb)
    return Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8))


def knit_normal(size=1024, period=3.0, amp=0.5, wr=0.9, seed=3):
    """карта нормалей трикотажа: мелкие петли + крупные мягкие складки (процедурно, своё)"""
    from scipy.ndimage import gaussian_filter
    rng = np.random.default_rng(seed); y, x = np.mgrid[0:size, 0:size].astype(np.float32)
    h = 0.5 * np.abs(np.sin(np.pi * x / period)) * (0.8 + 0.2 * np.sin(np.pi * y / (period * 1.3)))
    h += wr * 6 * gaussian_filter(rng.standard_normal((size, size)), size / 40, mode='wrap')
    h += wr * 2 * gaussian_filter(rng.standard_normal((size, size)), size / 120, mode='wrap')
    gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * amp; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * amp
    n = np.stack([-gx, -gy, np.ones_like(gx)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True)
    return Image.fromarray(((n * 0.5 + 0.5) * 255).astype(np.uint8)).convert('RGBA')


def blend_normal(base, detail, k=1.0):
    """сложить нормали (детальная поверх основной, «whiteout»)"""
    a = np.asarray(base.convert('RGB').resize(detail.size)).astype(np.float32) / 127.5 - 1; b = np.asarray(detail.convert('RGB')).astype(np.float32) / 127.5 - 1
    b[..., :2] *= k; n = np.stack([a[..., 0] + b[..., 0], a[..., 1] + b[..., 1], a[..., 2] * b[..., 2]], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True)
    return Image.fromarray(((n * 0.5 + 0.5) * 255).astype(np.uint8)).convert('RGBA')


def raster_fields(UV, I, F, T):
    """поля F (N вершин, K) интерполировать по треугольникам UV в текстуру T x T -> (T, T, K), вне треугольников -inf"""
    K = F.shape[1]; out = np.full((T, T, K), -1e9, np.float32); uv = UV * T - 0.5
    for tri in I:
        p = uv[tri]; x0, y0 = np.floor(p.min(0)).astype(int); x1, y1 = np.ceil(p.max(0)).astype(int) + 1
        x0, y0 = max(x0 - 1, 0), max(y0 - 1, 0); x1, y1 = min(x1 + 1, T), min(y1 + 1, T)
        if x1 <= x0 or y1 <= y0: continue
        yy, xx = np.mgrid[y0:y1, x0:x1]; a, b, c = p
        d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
        if abs(d) < 1e-12: continue
        l1 = ((b[1] - c[1]) * (xx - c[0]) + (c[0] - b[0]) * (yy - c[1])) / d; l2 = ((c[1] - a[1]) * (xx - c[0]) + (a[0] - c[0]) * (yy - c[1])) / d; l3 = 1 - l1 - l2
        m = (l1 > -0.08) & (l2 > -0.08) & (l3 > -0.08)   # с краем в ~1 тексель - без щелей по швам UV
        if not m.any(): continue
        val = l1[..., None] * F[tri[0]] + l2[..., None] * F[tri[1]] + l3[..., None] * F[tri[2]]
        sub = out[y0:y1, x0:x1]; sub[m] = np.maximum(sub[m], val[m])
    return out


# ------------------------------------------------------------------ glb
def write_glb(path, S, V, groups, mats, images, extras):
    """V: P, N, UV, J, W (вершины); groups: [(индексы, номер материала)]; mats: [dict материала glTF]; images: [bytes webp]"""
    bin_ = bytearray(); views, accs = [], []
    def add(arr, comp, typ, target=None, mm=False):
        arr = np.ascontiguousarray(arr); off = len(bin_); bin_.extend(arr.tobytes())
        while len(bin_) % 4: bin_.append(0)
        v = {'buffer': 0, 'byteOffset': off, 'byteLength': arr.nbytes}
        if target: v['target'] = target
        views.append(v); a = {'bufferView': len(views) - 1, 'componentType': comp, 'count': len(arr), 'type': typ}
        if mm: a['min'] = arr.min(0).tolist(); a['max'] = arr.max(0).tolist()
        accs.append(a); return len(accs) - 1
    nb = len(S.names)
    aP = add(V['P'].astype(np.float32), 5126, 'VEC3', 34962, True); aN = add(V['N'].astype(np.float32), 5126, 'VEC3', 34962)
    aUV = add(V['UV'].astype(np.float32), 5126, 'VEC2', 34962)
    aJ = add(V['J'].astype(np.uint16), 5123, 'VEC4', 34962); aW = add(V['W'].astype(np.float32), 5126, 'VEC4', 34962)
    aPt = add(V['PART'].astype(np.uint8).reshape(-1, 1).repeat(4, 1), 5121, 'VEC4', 34962)   # часть сетки: 0 кожа, 1 ткань, 2 прочее (для замеров)
    prims = []
    for I, m in groups:
        ai = add(np.asarray(I, np.uint32).reshape(-1), 5125, 'SCALAR', 34963)
        prims.append({'attributes': {'POSITION': aP, 'NORMAL': aN, 'TEXCOORD_0': aUV, 'JOINTS_0': aJ, 'WEIGHTS_0': aW, '_PART': aPt}, 'indices': ai, 'material': m})
    ibm = np.linalg.inv(S.bind).transpose(0, 2, 1).reshape(-1, 16).astype(np.float32)
    aI = add(ibm, 5126, 'MAT4')
    nodes = [{'name': 'model', 'children': []}]
    for k in range(nb):
        nodes.append({'name': S.names[k], 'translation': S.t[k], 'rotation': S.r[k]})
    for k in range(nb):
        p = S.parent[k]
        if p < 0: nodes[0]['children'].append(k + 1)
        else: nodes[p + 1].setdefault('children', []).append(k + 1)
    nodes.append({'name': 'body', 'mesh': 0, 'skin': 0}); nodes[0]['children'].append(len(nodes) - 1)
    imgs, texs = [], []
    for b in images:
        off = len(bin_); bin_.extend(b)
        while len(bin_) % 4: bin_.append(0)
        views.append({'buffer': 0, 'byteOffset': off, 'byteLength': len(b)}); imgs.append({'bufferView': len(views) - 1, 'mimeType': 'image/webp'})
        texs.append({'source': 0, 'extensions': {'EXT_texture_webp': {'source': len(imgs) - 1}}, 'sampler': 0})
    j = {'asset': {'version': '2.0', 'generator': 'gegich hero16/build.py'}, 'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': nodes,
         'meshes': [{'name': 'body', 'primitives': prims}], 'skins': [{'joints': list(range(1, nb + 1)), 'inverseBindMatrices': aI, 'skeleton': 1}],
         'accessors': accs, 'bufferViews': views, 'buffers': [{'byteLength': len(bin_)}], 'materials': mats,
         'images': imgs, 'textures': texs, 'samplers': [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 33071, 'wrapT': 33071}],
         'extensionsUsed': ['EXT_texture_webp'], 'extensionsRequired': ['EXT_texture_webp'], 'extras': extras}
    for t in texs: t['source'] = t['extensions']['EXT_texture_webp']['source']   # запас для просмотрщиков без webp-расширения
    js = json.dumps(j, ensure_ascii=False).encode()
    js += b' ' * ((4 - len(js) % 4) % 4)
    out = struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(bin_)) + struct.pack('<II', len(js), 0x4E4F534A) + js
    out += struct.pack('<II', len(bin_), 0x004E4942) + bytes(bin_)
    Path(path).write_bytes(out)
    return len(out)


def finish(key, S, parts, atl_o, atl_a, extras, smooth_mask=None):
    """parts: [(P, N, UV в атласе, D веса (N, кости), I, прозрачная?[, часть 0 кожа / 1 ткань / 2 прочее])] -> glb"""
    P = np.concatenate([p[0] for p in parts]); N = np.concatenate([p[1] for p in parts]); UV = np.concatenate([p[2] for p in parts])
    D = np.concatenate([p[3] for p in parts])
    base = np.cumsum([0] + [len(p[0]) for p in parts])
    Io = np.concatenate([p[4] + base[k] for k, p in enumerate(parts) if not p[5]]); Ia = np.concatenate([p[4] + base[k] for k, p in enumerate(parts) if p[5]])
    if smooth_mask is not None:
        D = rig16.smooth_weights(D, np.concatenate([Io, Ia]), smooth_mask(P, D), it=2, k=0.5)
    J, W = rig16.top4(D)
    PART = np.concatenate([np.full(len(p[0]), p[6] if len(p) > 6 else (2 if p[5] else 0), np.uint8) for p in parts])
    N = N / (np.linalg.norm(N, axis=1, keepdims=True) + 1e-9)
    imgs = [webp(atl_o.im, 90), webp(atl_o.layers['n'], 92), webp(atl_o.layers['r'], 90), webp(atl_a.im, 92, alpha=True)]
    mats = [{'name': 'opaque', 'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicRoughnessTexture': {'index': 2}, 'metallicFactor': 0, 'roughnessFactor': 1},
             'normalTexture': {'index': 1}},
            {'name': 'alpha', 'alphaMode': 'MASK', 'alphaCutoff': 0.35, 'doubleSided': True,
             'pbrMetallicRoughness': {'baseColorTexture': {'index': 3}, 'metallicFactor': 0, 'roughnessFactor': 0.65}}]
    extras = dict(extras, tris=int(len(Io) + len(Ia)), bones=len(S.names))
    n = write_glb(OUT / (key + '.glb'), S, dict(P=P, N=N, UV=UV, J=J, W=W, PART=PART), [(Io, 0), (Ia, 1)], mats, imgs, extras)
    print(key, 'вершин', len(P), 'треугольников', extras['tris'], 'костей', len(S.names), 'файл', n // 1024, 'КБ')


def rough_tile(v):
    return Image.new('RGBA', (8, 8), (0, int(v * 255), 0, 255))


FLATN = (128, 128, 255, 255)


# ------------------------------------------------------------------ вариант 2: MakeHuman
def mh():
    j, bn = glb(MH_RAW); N_ = j['nodes']; sk = j['skins'][0]
    jn = [N_[i]['name'] for i in sk['joints']]
    W0 = np.linalg.inv(acc(j, bn, sk['inverseBindMatrices']).astype(np.float64).reshape(-1, 4, 4).transpose(0, 2, 1))
    def image(ti):
        if ti is None: return None
        im = j['images'][j['textures'][ti]['source']]; v = j['bufferViews'][im['bufferView']]
        return Image.open(io.BytesIO(bn[v.get('byteOffset', 0): v.get('byteOffset', 0) + v['byteLength']]))
    raw = {}
    for nd in N_:
        if 'mesh' not in nd: continue
        for p in j['meshes'][nd['mesh']]['primitives']:
            a = p['attributes']; m = j['materials'][p['material']]
            raw[nd['name'].split('.')[-1].replace('_x', '')] = dict(
                P=acc(j, bn, a['POSITION']).astype(np.float64), N=acc(j, bn, a['NORMAL']).astype(np.float64), UV=acc(j, bn, a['TEXCOORD_0']).astype(np.float64),
                J=acc(j, bn, a['JOINTS_0']).astype(np.int64), W=acc(j, bn, a['WEIGHTS_0']).astype(np.float64), I=acc(j, bn, p['indices']).astype(np.int64).reshape(-1, 3),
                img=image(m['pbrMetallicRoughness'].get('baseColorTexture', {}).get('index')), nrm=image(m.get('normalTexture', {}).get('index')))
    body = raw['Human']
    # масштаб: макушка тела (без волос) - HEIGHT, подошва - 0
    y0 = min(d['P'][:, 1].min() for d in raw.values()); s = HEIGHT / (body['P'][:, 1].max() - y0)
    for d in raw.values(): d['P'][:, 1] -= y0; d['P'] *= s
    M = {}
    for k, nm in enumerate(jn):
        p = W0[k][:3, 3].copy(); p[1] -= y0; p *= s
        M['Head' if nm == 'head' else nm] = p
    M.pop('Root', None)
    S = rig16.fit(B, M, HINGE)
    # ---- причёска «полубокс» и бородка с усами - оболочки над кожей (как у игровых персонажей): часть сетки тела
    # (голова выше линии роста волос, подбородок и над губой) поднята по нормали на 3-10 мм, текстура прядей своя (процедурно)
    body = raw['Human']; Pb, Nb, UVb, Ib = body['P'], body['N'] / np.linalg.norm(body['N'], axis=1, keepdims=True), body['UV'], body['I']
    eye = raw['low-poly']['P'].mean(0); hc = np.array([0, eye[1] + 0.01, eye[2] - 0.085]); rel = Pb - hc
    th = np.degrees(np.abs(np.arctan2(rel[:, 0], rel[:, 2])))
    near_head = (Pb[:, 1] > eye[1] - 0.15) & (np.linalg.norm(rel * [1, 0.75, 1], axis=1) < 0.15)
    hl = eye[1] + np.interp(th, [0, 30, 55, 75, 95, 115, 140, 165, 180], P_HAIRLINE)
    sd_hair = np.where(near_head, Pb[:, 1] - hl, -1.0)
    ax = np.abs(Pb[:, 0]); y = Pb[:, 1]; my = eye[1] + P_MOUTH; front = (Nb[:, 2] > 0.15) & near_head & (rel[:, 2] > 0.04)
    sd_must = np.minimum.reduce([0.027 - ax, (eye[1] - 0.05) - y, y - (my + 0.0055)])
    sd_goat = np.minimum.reduce([0.017 - ax + 0.2 * np.clip(y - (my - 0.03), -0.02, 0), (my - 0.009) - y, y - (eye[1] - 0.126)])
    sd_link = np.minimum.reduce([0.0035 - np.abs(ax - 0.0225), (my + 0.007) - y, y - (my - 0.02)])
    sd_must = np.minimum(sd_must, 0.0045 - np.abs(y - (my + 0.0105)))
    sd_beard = np.where(front, np.maximum.reduce([sd_must, sd_goat, sd_link]), -1.0)
    sd_stub = np.where(front, np.minimum(0.07 - ax, (my + 0.012) - y) * 0.5, -1.0)   # щетина на щеках и подбородке - только цветом кожи
    T = 2048
    G = raster_fields(UVb, Ib, np.stack([sd_hair, sd_beard, sd_stub], 1).astype(np.float32), T)
    rng = np.random.default_rng(7)
    from scipy.ndimage import gaussian_filter
    fine = gaussian_filter(rng.standard_normal((T, T)), 0.7); fine = (fine - fine.min()) / (fine.max() - fine.min())
    clump = gaussian_filter(rng.standard_normal((T, T)), 6); clump = (clump - clump.min()) / (clump.max() - clump.min())
    def strands(sd, soft, dens):
        sd = sd + (clump - 0.5) * soft * 0.8           # неровный край
        base = np.clip((sd + soft * 0.5) / soft, 0, 1)
        return np.clip(base * dens * 1.6 - (fine * 0.75 + clump * 0.35) + 0.15, 0, 1)
    ah = strands(G[..., 0], 0.012, 0.95); ab = strands(G[..., 1], 0.007, 0.72)
    hcol = np.stack([38 + 30 * fine, 29 + 22 * fine, 23 + 16 * fine], -1) * (0.8 + 0.4 * clump[..., None])
    hair_img = Image.fromarray(np.dstack([np.clip(hcol, 0, 255), np.clip(np.maximum(ah, ab) * 255, 0, 255)]).astype(np.uint8))
    # кожа: под волосами темнее (просвечивает кожа головы с короткими волосами), щетина
    skin = np.asarray(tint(body['img'], P_SKIN, 1.05).resize((T, T), Image.LANCZOS)).astype(np.float32)
    dk = np.clip((G[..., 0] + 0.004) / 0.012, 0, 1) * 0.55 + np.clip((G[..., 1] + 0.003) / 0.008, 0, 1) * 0.35 + np.clip(G[..., 2] / 0.01, 0, 1) * 0.16
    dk *= (0.85 + 0.3 * fine)
    skin[..., :3] = skin[..., :3] * (1 - dk[..., None]) + np.array([40, 33, 30.]) * dk[..., None]
    skin = Image.fromarray(np.clip(skin, 0, 255).astype(np.uint8))
    def shell(sd, margin, thick):
        keep = sd > -margin; tri = Ib[keep[Ib].all(1)]; used = np.unique(tri); rm = -np.ones(len(Pb), np.int64); rm[used] = np.arange(len(used))
        return used, rm[tri], Pb[used] + Nb[used] * thick(used)[:, None]
    hair_shell = shell(sd_hair, 0.008, lambda u: 0.0035 + P_HAIRTOP * np.clip((Pb[u, 1] - (eye[1] + 0.04)) / 0.06, 0, 1))
    beard_shell = shell(sd_beard, 0.004, lambda u: np.full(len(u), 0.0022))
    # атласы
    ao = Atlas(4096, 2048, (128, 128, 128, 255)); aa = Atlas(4096, 2048, (30, 24, 20, 0))
    TILES = {'Human': (skin, (0, 0, 2048, 2048), 0.52), 'elvs_crude_t-shirt_male': (Image.new('RGBA', (64, 64), (236, 236, 232, 255)), (2048, 0, 1024, 1024), 0.92),
             'cortu_cargo_pants': (recolor_dark(raw['cortu_cargo_pants']['img'], 0.32, 2), (3072, 0, 1024, 1024), 0.88),
             'shoes06': (recolor_dark(raw['shoes06']['img'], 0.22, 0.42), (2048, 1024, 1024, 1024), 0.55),
             'low-poly': (raw['low-poly']['img'], (3072, 1024, 1024, 1024), 0.12)}
    ATILES = {'eyebrow001': (tint(raw['eyebrow001']['img'], (0.7, 0.6, 0.55), 1.0), (2048, 0, 1024, 1024)), 'eyelashes01': (raw['eyelashes01']['img'], (3072, 0, 1024, 1024))}
    fhair = aa.put(hair_img, (0, 0, 2048, 2048))
    # пояс шорт под футболкой: верх шорт (выше низа футболки - 2 см) на 8 мм внутрь - не выглядывает из-под края футболки
    sh = raw['elvs_crude_t-shirt_male']['P']; hem = np.percentile(sh[np.abs(sh[:, 0]) < 0.15, 1], 1.5)
    pa = raw['cortu_cargo_pants']; up = np.clip((pa['P'][:, 1] - (hem - 0.03)) / 0.03, 0, 1)
    pa['P'] = pa['P'] - pa['N'] / np.linalg.norm(pa['N'], axis=1, keepdims=True) * (0.008 * up)[:, None]
    KNIT = {'elvs_crude_t-shirt_male': (knit_normal(1024, 2.6, 0.55, 0.9), 1.0), 'cortu_cargo_pants': (knit_normal(1024, 2.2, 0.35, 0.6, 5), 0.6)}
    parts = []; Dbody = None
    for k, d in raw.items():
        if k in TILES:
            img, box, r = TILES[k]
            nrm = d['nrm'] if d['nrm'] is not None else Image.new('RGBA', (1024, 1024), FLATN)
            if k in KNIT: nrm = blend_normal(nrm, KNIT[k][0], KNIT[k][1])
            f = ao.put(img, box); ao.put(nrm, box, ('n', FLATN)); ao.put(rough_tile(r), box, ('r', (0, 200, 0, 255)))
            alpha = False
        elif k in ATILES:
            img, box = ATILES[k]; f = aa.put(img, box); alpha = True
        else: continue   # short02, борода MakeHuman - заменены оболочками
        bones = np.array([S.idx.get('Head' if nm == 'head' else nm, S.idx['pelvis']) for nm in jn])
        Dk = rig16.arm_weights(S, d['P'], bones[d['J']], d['W'], cloth=k in ('elvs_crude_t-shirt_male',), I=d['I'] if k in ('Human', 'elvs_crude_t-shirt_male') else None)
        parts.append((d['P'], d['N'], f(d['UV']), Dk, d['I'], alpha, 0 if k == 'Human' else 1 if k in ('elvs_crude_t-shirt_male', 'cortu_cargo_pants') else 2))
        if k == 'Human': Dbody = Dk
    # кожа у края ткани (оставлена полосой под футболкой) движется как ткань над ней: веса ближайшей вершины футболки
    from scipy.spatial import cKDTree
    ib = [i for i, p_ in enumerate(parts) if p_[6] == 0][0]; isht = [i for i, p_ in enumerate(parts) if p_[6] == 1 and len(p_[0]) == len(raw['elvs_crude_t-shirt_male']['P'])][0]
    dist, nn = cKDTree(parts[isht][0]).query(parts[ib][0])
    k = np.clip((0.035 - dist) / 0.015, 0, 1)[:, None]
    Db = parts[ib][3] * (1 - k) + parts[isht][3][nn] * k; Dbody = Db
    parts[ib] = (parts[ib][0], parts[ib][1], parts[ib][2], Db, parts[ib][4], parts[ib][5], parts[ib][6])
    for used, tri, Ps in (hair_shell, beard_shell):
        parts.append((Ps, Nb[used], fhair(UVb[used]), Dbody[used], tri, True))
    finish('mh', S, parts, ao, aa, dict(source='MakeHuman (MPFB2) - Гегич', license='CC0', height=HEIGHT, variant=2))


P_SKIN = (0.97, 0.88, 0.80)
# линия роста волос над уровнем глаз (м) по углу вокруг головы 0..180° (0 - лоб), рот ниже глаз, высота макушки «полубокса»
P_HAIRLINE = [0.055, 0.05, 0.04, 0.032, 0.03, 0.0, -0.035, -0.06, -0.068]
P_MOUTH = -0.074
P_GOAT_UBC = 0.027
P_UBC_WIDE = 1.6   # у UBC (привязка в T-позе, крупная дельта) переход плечо-рука шире
P_HAIRTOP = 0.007
P_HELPER = 0.5


# ------------------------------------------------------------------ вариант 1: Quaternius UBC
def ubc():
    S = rig16.fit(B, {n: B.L[n] for n in B.names}, None)   # своя поза: Rc = 1, привязка = покой
    UBC = Path(build.UBC)
    def png(n): return Image.open(UBC / n)
    body = B.body; P = body['POSITION'].astype(np.float64); Nn = body['NORMAL'].astype(np.float64); UV = body['TEXCOORD_0'].astype(np.float64)
    J = body['JOINTS_0']; W = body['WEIGHTS_0'].astype(np.float64); I = body['INDICES'].astype(np.int64)
    D = rig16.arm_weights(S, P, J, W, wide=P_UBC_WIDE, I=I)
    # одежда: поля «расстояние до края» (м, > 0 - внутри) у каждой вершины, край - ровная линия по сетке (растр с интерполяцией)
    L = B.L; y = P[:, 1]; names = S.names
    def grp(*bn): return D[:, [names.index(n) for n in bn]].sum(1)
    # ворот: круг вокруг шеи (спереди глубже), ниже плеч - всё футболка
    nk = L['neck_01']; rxz = np.hypot(P[:, 0] - nk[0], (P[:, 2] - nk[2]) * 1.15)
    sd_collar = np.maximum(rxz - (0.072 + 0.02 * np.clip(P[:, 2] - nk[2], 0, 0.1) / 0.1), (nk[1] - 0.075 - 0.03 * np.clip((P[:, 2] - nk[2]) / 0.1, 0, 1)) - y)
    sd_shirt = np.minimum.reduce([sd_collar, (nk[1] + 0.03) - y, y - (L['pelvis'][1] - 0.035)])
    for s_ in ('l', 'r'):
        warm = grp('upperarm_' + s_, 'upperarm_twist_01_' + s_, 'upperarm_twist_02_' + s_, 'lowerarm_twist_03_' + s_, 'lowerarm_twist_02_' + s_, 'lowerarm_twist_01_' + s_, 'hand_' + s_,
                   *[n for n in names if n.endswith('_' + s_) and n.split('_')[0] in ('index', 'middle', 'ring', 'pinky', 'thumb')])
        ua = L['lowerarm_' + s_] - L['upperarm_' + s_]; t = rig16.seg_param(P, L['upperarm_' + s_], L['lowerarm_' + s_]) * np.linalg.norm(ua)
        sd_shirt = np.where(warm > 0.5, np.minimum(sd_shirt, 0.42 * np.linalg.norm(ua) - t), sd_shirt)   # рукав до 42% плеча
    knee = (L['calf_l'][1] + L['calf_r'][1]) / 2
    sd_short = np.minimum((L['pelvis'][1] + 0.03) - y, y - (knee + 0.12))
    sd_short = np.where(np.abs(P[:, 0]) > 0.32, -1, sd_short)
    sd_shoe = 0.105 - y + 0.03 * np.clip((P[:, 2] - L['foot_l'][2]) / 0.12, 0, 1)
    F = np.stack([sd_shirt, sd_short, sd_shoe], 1).astype(np.float32)
    # отступ ткани по нормали (футболка 4 мм, шорты 5 мм, кроссовки 7 мм), плавно у края
    off = np.max(np.stack([np.clip(sd_shirt / 0.01, 0, 1) * 0.004, np.clip(sd_short / 0.01, 0, 1) * 0.005, np.clip(sd_shoe / 0.01, 0, 1) * 0.007]), 0)
    P = P + Nn / (np.linalg.norm(Nn, axis=1, keepdims=True) + 1e-9) * off[:, None]
    T = 2048
    col = tint(png('T_Superhero_Male_Dark.png').resize((T, T)), (1.06, 0.98, 0.93), 0.95)
    nrm = png('ngl/T_Superhero_Male_Normal.png').resize((T, T)).convert('RGBA')
    rgh = np.asarray(png('T_Superhero_Male_Roughness.png').resize((T, T)).convert('L')).astype(np.float32)
    G = raster_fields(UV, I, F, T)
    knit = np.asarray(knit_normal(T, 2.6, 0.5, 0.8)).astype(np.float32)
    a = np.asarray(col).astype(np.float32); nn = np.asarray(nrm).astype(np.float32)
    flatn = np.array([128, 128, 255, 255.])
    fab = [(0, np.array([232, 232, 228.]), 235, knit), (1, np.array([24, 24, 27.]), 215, knit), (2, np.array([30, 30, 33.]), 120, None)]
    lum = np.asarray(Image.fromarray(knit.astype(np.uint8)).convert('L')).astype(np.float32) / 255
    for c, rgb, rr, kn in fab:
        al = np.clip(G[..., c] / 0.0025 + 0.5, 0, 1)[..., None]          # мягкий край ~ 2-3 мм
        hem = np.clip(1 - np.abs(G[..., c] - 0.006) / 0.003, 0, 1)[..., None] * 0.18   # подгиб у края - чуть темнее
        cc = rgb * (0.94 + 0.12 * (lum[..., None] - 0.5)) * (1 - hem)
        a[..., :3] = a[..., :3] * (1 - al) + cc * al
        nb = kn if kn is not None else np.broadcast_to(flatn, nn.shape)
        nn = nn * (1 - al) + nb * al; rgh = rgh * (1 - al[..., 0]) + rr * al[..., 0]
    col = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)); nrm = Image.fromarray(np.clip(nn, 0, 255).astype(np.uint8)); rg = rgh
    ao = Atlas(4096, 2048, (128, 128, 128, 255))
    f = ao.put(col, (0, 0, 2048, 2048)); ao.put(nrm, (0, 0, 2048, 2048), ('n', FLATN))
    ao.put(Image.merge('RGBA', [Image.new('L', (T, T), 0), Image.fromarray(np.clip(rg, 0, 255).astype(np.uint8)), Image.new('L', (T, T), 0), Image.new('L', (T, T), 255)]), (0, 0, 2048, 2048), ('r', (0, 200, 0, 255)))
    parts = [(P, Nn, f(UV), D, I, False)]
    # глаза
    e = B.eyes; fe = ao.put(png('T_Eye_Brown.png'), (2048, 0, 1024, 1024)); ao.put(rough_tile(0.1), (2048, 0, 1024, 1024), ('r', (0, 200, 0, 255)))
    ao.put(Image.new('RGBA', (8, 8), FLATN), (2048, 0, 1024, 1024), ('n', FLATN))
    parts.append((e['POSITION'].astype(np.float64), e['NORMAL'].astype(np.float64), fe(e['TEXCOORD_0']), rig16.split_arm_weights(S, e['POSITION'], e['JOINTS_0'], e['WEIGHTS_0'], 0), e['INDICES'].astype(np.int64), False))
    # волосы, борода, брови (Hair_1, альфа)
    aa = Atlas(2048, 2048, (30, 24, 20, 0))
    hair = tint(png('T_Hair_1_BaseColor.png'), (0.35, 0.3, 0.28), 1.0)
    fh = aa.put(hair, (0, 0, 2048, 2048))
    def hpart(name):
        g = build.GLTF(UBC / 'hair' / (name + '.gltf')); (_, d), = g.mesh_nodes()
        jn = [g.nodes[i]['name'] for i in g.skin()[0]]; bones = np.array([S.idx[n] for n in jn])
        return d['POSITION'].astype(np.float64), d['NORMAL'].astype(np.float64), d['TEXCOORD_0'], bones[d['JOINTS_0']], d['WEIGHTS_0'], d['INDICES'].astype(np.int64)
    for name in ('Hair_Buzzed', 'Hair_Beard'):
        Ph, Nh, UVh, Jh, Wh, Ih = hpart(name)
        if name == 'Hair_Beard':   # борода -> бородка с усами (как у Гегича): только средняя полоса лица
            c = Ph[Ih].mean(1); Ih = Ih[np.abs(c[:, 0]) < P_GOAT_UBC]
        Ph = Ph.copy(); Ph[:, 0] -= 0.0   # сетки волос сделаны на голове UBC - она та же
        parts.append((Ph, Nh, fh(UVh), rig16.split_arm_weights(S, Ph, Jh, Wh, 0), Ih, True))
    bw = B.brows
    parts.append((bw['POSITION'].astype(np.float64), bw['NORMAL'].astype(np.float64), fh(bw['TEXCOORD_0']), rig16.split_arm_weights(S, bw['POSITION'], bw['JOINTS_0'], bw['WEIGHTS_0'], 0), bw['INDICES'].astype(np.int64), True))
    finish('ubc', S, parts, ao, aa, dict(source='Quaternius Universal Base Characters (Superhero_Male) - Гегич', license='CC0', height=float(P[:, 1].max()), variant=1))


if 'ubc' in WHICH: ubc()
if 'mh' in WHICH: mh()
