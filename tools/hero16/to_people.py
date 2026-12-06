"""Этап 16.9: новая модель Гегича (вариант 1, UBC, game/models16/ubc.glb) -> формат людей игры (game/public/people/v6u, v6).

  python3 -I tools/hero16/to_people.py [game/models16/ubc.glb] [game/models16/gegich.clips.bin]

Формат людей (models.js parseModel, mats.js realMat): одна сетка 'body', один материал: атлас цвета (альфа - класс материала:
255 ткань, 230 кожа, <= 180 волосы - доля покрытия * 0,7) и атлас «RG нормаль, B шероховатость». У UBC два атласа (непрозрачный
4096x2048 и волосы/бородка 4096x2048) - кладутся друг над другом (4096x4096), UV волос сдвигаются вниз. Класс кожа/ткань - по
насыщенности цвета (кожа тёплая и насыщенная, футболка белая, шорты и кроссовки тёмные). Скелет - 77 костей (65 игры +
скрутки и помощники плеча), веса и позы - как в витрине. v6u - атласы 4096 (Ультра, ПК), v6 - 2048.
Рядом кладётся gegich.clips.bin (clips16.py) - руки в клипах с локтем-петлёй для этой модели.
"""
import io, shutil, sys
from pathlib import Path
import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent; ROOT = HERE.parents[1]
sys.path.insert(0, str(HERE)); sys.path.insert(0, str(ROOT / 'tools/assets/people'))
from retarget import glb, acc  # noqa: E402
import json, struct  # noqa: E402,E401

SRC = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / 'game/models16/ubc.glb'
CLIPS = Path(sys.argv[2]) if len(sys.argv) > 2 else ROOT / 'game/models16/gegich.clips.bin'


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


def img(j, bn, k):
    im = j['images'][k]; bv = j['bufferViews'][im['bufferView']]; o = bv.get('byteOffset', 0)
    return Image.open(io.BytesIO(bn[o:o + bv['byteLength']]))


class Skel:
    pass


def main():
    j, bn = glb(SRC); N_ = j['nodes']; sk = j['skins'][0]; jt = sk['joints']
    S = Skel(); S.names = [N_[i]['name'] for i in jt]; pos = {n: k for k, n in enumerate(jt)}
    par = {c: i for i, nd in enumerate(N_) for c in nd.get('children', [])}
    S.parent = [pos.get(par.get(i), -1) for i in jt]
    S.t = [N_[i].get('translation', [0, 0, 0]) for i in jt]; S.r = [N_[i].get('rotation', [0, 0, 0, 1]) for i in jt]
    ibm = acc(j, bn, sk['inverseBindMatrices']).astype(np.float64).reshape(-1, 4, 4).transpose(0, 2, 1)
    S.bind = np.linalg.inv(ibm)
    prims = j['meshes'][0]['primitives']; a = prims[0]['attributes']
    P = acc(j, bn, a['POSITION']).astype(np.float64); Nn = acc(j, bn, a['NORMAL']).astype(np.float64); UV = acc(j, bn, a['TEXCOORD_0']).astype(np.float64)
    J = acc(j, bn, a['JOINTS_0']).astype(np.int64); W = acc(j, bn, a['WEIGHTS_0']).astype(np.float64); PART = acc(j, bn, a['_PART'])[:, 0]
    Io = acc(j, bn, prims[0]['indices']).astype(np.int64).reshape(-1); Ia = acc(j, bn, prims[1]['indices']).astype(np.int64).reshape(-1)
    hair = np.zeros(len(P), bool); hair[Ia] = True
    assert not hair[Io].any(), 'вершина и в непрозрачной части, и в волосах'
    UV2 = UV.copy(); UV2[:, 1] = np.where(hair, 0.5 + UV[:, 1] * 0.5, UV[:, 1] * 0.5)
    col, nrm, rgh, alp = (img(j, bn, k) for k in range(4))
    W_, H_ = col.size
    c = np.asarray(col.convert('RGB')).astype(np.float32); mx = c.max(2); mn = c.min(2); sat = (mx - mn) / np.maximum(mx, 1)
    skin = np.clip((sat - 0.16) / 0.1, 0, 1) * np.clip((mx - 45) / 30, 0, 1)        # кожа: тёплая, насыщенная; ткань - белая или тёмная
    cls = 255 - 25 * skin
    top = np.dstack([c, cls]).astype(np.uint8)
    h = np.asarray(alp.convert('RGBA')).astype(np.float32); bot = np.dstack([h[..., :3], h[..., 3] * 0.7]).astype(np.uint8)
    atlas = Image.fromarray(np.vstack([top, bot]), 'RGBA')
    n = np.asarray(nrm.convert('RGB')); r = np.asarray(rgh.convert('RGB'))[..., 1]
    ntop = np.dstack([n[..., 0], n[..., 1], r]); nbot = np.zeros((H_, W_, 3), np.uint8); nbot[..., 0] = 128; nbot[..., 1] = 128; nbot[..., 2] = int(0.65 * 255)
    natlas = Image.fromarray(np.vstack([ntop, nbot]).astype(np.uint8), 'RGB')
    I = np.concatenate([Io, Ia]).reshape(-1, 3)
    mats = [{'name': 'gegich', 'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': 0, 'roughnessFactor': 1}, 'normalTexture': {'index': 1}}]
    extras = {'source': 'Quaternius Universal Base Characters (Superhero_Male, CC0) + свои веса, скрутки, одежда (этап 16)', 'license': 'CC0',
              'sex': 'm', 'height': 1.8, 'hero16': 1, 'bones': len(S.names), 'tris': int(len(I))}
    for d, size in (('v6u', W_), ('v6', W_ // 2)):
        out = ROOT / 'game/public/people' / d; out.mkdir(parents=True, exist_ok=True)
        at, nt = (atlas, natlas) if size == W_ else (atlas.resize((size, size), Image.LANCZOS), natlas.resize((size, size), Image.LANCZOS))
        b1 = io.BytesIO(); at.save(b1, 'WEBP', quality=90, alpha_quality=100, method=6)
        b2 = io.BytesIO(); nt.save(b2, 'WEBP', quality=92, method=6)
        nb = write_glb(out / 'gegich.glb', S, dict(P=P, N=Nn, UV=UV2, J=J, W=W, PART=PART), [(I.reshape(-1), 0)], mats, [b1.getvalue(), b2.getvalue()], extras)
        if CLIPS.exists(): shutil.copy(CLIPS, out / 'gegich.clips.bin')
        print(d, 'атлас', size, 'файл', nb // 1024, 'КБ')


if __name__ == '__main__':
    main()
