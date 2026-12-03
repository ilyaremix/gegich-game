"""Этап 9.2: настоящие люди - аватары Microsoft Rocketbox (MIT, github.com/microsoft/Microsoft-Rocketbox).

Что делает (для каждого аватара из PEOPLE):
  1. качает FBX и текстуры (raw.githubusercontent.com, только данные);
  2. Blender (pip install bpy, tools/assets/people/rb_export.py): FBX -> glb, кости Biped -> имена Mixamo,
     упрощённые копии для толпы (lod0, lod1);
  3. пересаживает сетку на скелет игры (65 костей UE, поза покоя игры, суставы - в точках модели; функции - retarget.py),
     рост - 1,80 м у мужчин, 1,68 у женщин;
  4. собирает атлас текстур: тело | голова | волосы и ресницы (альфа) в ряд; вторая карта - RG нормаль + B шероховатость
     (из карты блеска); webp;
  5. пишет glb: скелет (кости с именами UE в порядке скелета игры), меши body / lod0 / lod1, один материал.
Игра грузит эти glb через GLTFLoader (src/chars/models.js): сначала с jsDelivr, при неудаче - с GitHub Pages.

python3 -I tools/assets/people/rocketbox.py /tmp/rbsrc game/public/people/v1 [ключи]
нужно: /tmp/bpyenv (python3 -m venv /tmp/bpyenv && /tmp/bpyenv/bin/pip install bpy), sparse-клон /tmp/rb (список текстур)
"""
import io, json, struct, subprocess, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE)); sys.path.insert(0, str(HERE.parent / 'chars'))  # retarget.py; build.py (скелет игры)
from retarget import glb, acc, rot_between, twist_to, mat_to_quat, MAP, AIM  # noqa: E402

RAW = 'https://raw.githubusercontent.com/microsoft/Microsoft-Rocketbox/master/Assets/Avatars/'
# ключ: (папка в репозитории Rocketbox, пол, роль для подписи, плитка атласа, доли LOD толпы)
import os
PC = os.environ.get('RB_PC') == '1'   # RB_PC=1 - комплект для ПК (game/public/people/v3u)
PEOPLE = {
    'gegich': ('Adults/Male_Adult_04', 'm', 'Гегич', 1024, (0.5, 0.15)),
    'vasya': ('Adults/Male_Adult_10', 'm', 'Вася', 512, (0.5, 0.15)),
    'cop': ('Professions/Police_Male_03', 'm', 'ДПС / ППС', 512, (0.5, 0.15)),
    'swat': ('Professions/Police_Male_02', 'm', 'ОМОН', 512, (0.5, 0.15)),
    'thug': ('Adults/Male_Adult_20', 'm', 'гопник', 512, (0.5, 0.15)),
    'bandit': ('Adults/Male_Adult_18', 'm', 'бандит', 512, (0.5, 0.15)),
    'bandit2': ('Adults/Male_Adult_17', 'm', 'бандит', 512, (0.5, 0.15)),
    'man1': ('Adults/Male_Adult_02', 'm', 'прохожий', 512, (0.5, 0.15)),
    'man2': ('Adults/Male_Adult_08', 'm', 'прохожий', 512, (0.5, 0.15)),
    'man3': ('Adults/Male_Adult_12', 'm', 'прохожий', 512, (0.5, 0.15)),
    'woman1': ('Adults/Female_Adult_04', 'f', 'прохожая', 512, (0.5, 0.15)),
    'woman2': ('Adults/Female_Adult_07', 'f', 'прохожая', 512, (0.5, 0.15)),
    'woman3': ('Adults/Female_Adult_01', 'f', 'прохожая', 512, (0.5, 0.15)),
}
HEIGHT = {'m': 1.80, 'f': 1.68}


def fetch(path, src):
    name = path.split('/')[-1]; d = src / name
    if (d / 'Export' / (name + '.fbx')).exists(): return d
    (d / 'Export').mkdir(parents=True, exist_ok=True); (d / 'Textures').mkdir(exist_ok=True)
    subprocess.run(['curl', '-fsS', '-o', str(d / 'Export' / (name + '.fbx')), RAW + path + '/Export/' + name + '.fbx'], check=True)
    ls = subprocess.run(['git', '-c', 'gc.auto=0', 'ls-tree', '--name-only', 'HEAD', 'Assets/Avatars/' + path + '/Textures/'], cwd='/tmp/rb', capture_output=True, text=True, check=True).stdout.splitlines()
    for f in ls:
        b = f.split('/')[-1]
        if b.lower().endswith(('.tga', '.png', '.jpg')): subprocess.run(['curl', '-fsS', '-o', str(d / 'Textures' / b), RAW + path + '/Textures/' + b.replace(' ', '%20')], check=False)
    return d


class Base:
    """скелет игры (тела Quaternius - только как скелет и поза покоя) из tools/assets/chars/build.py"""
    def __init__(self, sex):
        import os, tempfile
        av = sys.argv; sys.argv = ['build', os.environ.get('CHARS_SRC', '/tmp/chars_src'), tempfile.mkdtemp()]
        try:
            import build  # noqa: скелет игры (UBC) - тот же, что у клипов UAL в kit.bin
        finally: sys.argv = av
        b = build.Body(sex)
        self.names, self.parent, self.idx, self.L, self.world = b.names, b.parent, b.idx, b.L, b.world


def rerig(path, base, height, upright=(), src_bind=False):
    """сетки body/lod0/lod1 из glb (кости Mixamo) -> на скелет игры. Возвращает (skel, {узел: данные})
    src_bind (9.8б): сетка остаётся в своей позе (A-поза MetaHuman), кости привязаны в ней же (обратные матрицы привязки - поза модели);
    без него сетка сначала перегибается в позу покоя игры (двойная деформация - мнёт плечи и талию, если позы сильно разные)"""
    j, bn = glb(path); N = j['nodes']; sk = j['skins'][0]; Jn = sk['joints']
    IBM = acc(j, bn, sk['inverseBindMatrices']).astype(np.float64).reshape(-1, 4, 4).transpose(0, 2, 1)
    names = [N[i]['name'] for i in Jn]; idx = {n: k for k, n in enumerate(names)}
    par = {c: i for i, n in enumerate(N) for c in n.get('children', [])}
    jpar = [names.index(N[par[i]]['name']) if par.get(i) in Jn else -1 for i in Jn]
    P0 = np.linalg.inv(IBM)[:, :3, 3].copy()
    mats = [m['name'] for m in j['materials']]
    meshes = {}
    for nd in N:
        if 'mesh' not in nd or 'skin' not in nd: continue
        Ps, Ns, UVs, Js, Ws, Is, MI = [], [], [], [], [], [], []; base_ = 0
        for p in j['meshes'][nd['mesh']]['primitives']:
            A = p['attributes']; P = acc(j, bn, A['POSITION']).astype(np.float64); n = len(P)
            Ps.append(P); Ns.append(acc(j, bn, A['NORMAL']).astype(np.float64)); UVs.append(acc(j, bn, A['TEXCOORD_0']).astype(np.float64))
            Js.append(acc(j, bn, A['JOINTS_0']).astype(np.int64)); Ws.append(acc(j, bn, A['WEIGHTS_0']).astype(np.float64))
            I = acc(j, bn, p['indices']).astype(np.int64).reshape(-1, 3); Is.append(I + base_); MI.append(np.full(len(I), p['material']))
            base_ += n
        meshes[nd['name']] = [np.concatenate(x) for x in (Ps, Ns, UVs, Js, Ws, Is, MI)]
    # ---- система игры: y вверх, лицом к +z, левая рука в +x; масштаб и пол - по полной сетке
    up = P0[idx['Head']] - P0[idx['Hips']]; left = P0[idx['LeftArm']] - P0[idx['RightArm']]
    y = up / np.linalg.norm(up); x = left - y * np.dot(left, y); x /= np.linalg.norm(x); z = np.cross(x, y); Rb = np.stack([x, y, z])
    Pb = meshes['body'][0]; q = (Pb - P0[idx['Hips']]) @ Rb.T; s = height / (q[:, 1].max() - q[:, 1].min())
    def T(p): return ((p - P0[idx['Hips']]) @ Rb.T) * s
    y0 = T(Pb)[:, 1].min(); P0 = T(P0); P0[:, 1] -= y0
    assert (P0[idx['LeftToeBase']] - P0[idx['LeftFoot']])[2] > 0, 'модель смотрит не туда'
    # ---- поза покоя игры: FK по иерархии модели
    L = base.L; n = len(names); Rc = [np.eye(3)] * n; Pc = P0.copy()
    def depth(k):
        d = 0
        while jpar[k] >= 0: k = jpar[k]; d += 1
        return d
    def ue(nm): return L[MAP[nm]] if nm in MAP and MAP[nm] in L else None
    for k in sorted(range(n), key=depth):
        nm = names[k]; pk = jpar[k]; R = Rc[pk] if pk >= 0 else np.eye(3)
        Pc[k] = (Pc[pk] + R @ (P0[k] - P0[pk])) if pk >= 0 else P0[k]
        c = AIM.get(nm)
        if c in idx and ue(nm) is not None and ue(c) is not None:
            cur = R @ (P0[idx[c]] - P0[k]); tgt = ue(c) - ue(nm); R2 = rot_between(cur, tgt) @ R; sec = None
            if nm == 'Hips': sec = ('LeftUpLeg', 'RightUpLeg', 'thigh_l', 'thigh_r')
            elif nm == 'Spine2': sec = ('LeftShoulder', 'RightShoulder', 'clavicle_l', 'clavicle_r')
            elif nm.endswith('Hand'): s_ = nm[:-4]; sl = 'l' if s_ == 'Left' else 'r'; sec = (s_ + 'HandIndex1', s_ + 'HandPinky1', 'index_01_' + sl, 'pinky_01_' + sl)
            if sec and sec[0] in idx and sec[1] in idx:
                R2 = twist_to(R2, tgt, R2 @ (P0[idx[sec[0]]] - P0[idx[sec[1]]]), L[sec[2]] - L[sec[3]])
            R = R2
        if nm in upright: R = np.eye(3)   # 9.8: голова как в исходной позе (прямо), а не по направлению шеи
        Rc[k] = R
    Rc = np.array(Rc)
    out = {}
    m2u = None
    UEn = base.names; ui = base.idx; nb = len(UEn)
    for key, (P, Nn, UV, J, W, I, MI) in meshes.items():
        P = T(P); P[:, 1] -= y0; Nn = Nn @ Rb.T
        Wn = W / (W.sum(1, keepdims=True) + 1e-12); newP = np.zeros_like(P); newN = np.zeros_like(Nn)
        if src_bind: newP = P.copy(); newN = Nn.copy()
        else:
            for c4 in range(4):
                jj = J[:, c4]; w = Wn[:, c4:c4 + 1]
                newP += w * (np.einsum('nij,nj->ni', Rc[jj], P - P0[jj]) + Pc[jj]); newN += w * np.einsum('nij,nj->ni', Rc[jj], Nn)
        if m2u is None:
            m2u = np.zeros(n, np.int64)
            for k, nm in enumerate(names):
                q_ = k
                while q_ >= 0 and not (names[q_] in MAP and MAP[names[q_]] in ui): q_ = jpar[q_]
                m2u[k] = ui[MAP[names[q_]]] if q_ >= 0 else ui['pelvis']
        J2 = m2u[J]; nv = len(P); Jo = np.zeros((nv, 4), np.int64); Wo = np.zeros((nv, 4))
        for v in range(nv):
            a = {}
            for c4 in range(4):
                if Wn[v, c4] > 0: a[J2[v, c4]] = a.get(J2[v, c4], 0) + Wn[v, c4]
            L4 = sorted(a.items(), key=lambda t: -t[1])[:4]; sw = sum(w for _, w in L4) or 1
            for c4, (b, w) in enumerate(L4): Jo[v, c4] = b; Wo[v, c4] = w / sw
            if not L4: Jo[v, 0] = ui['pelvis']; Wo[v, 0] = 1
        out[key] = dict(P=newP, N=newN / (np.linalg.norm(newN, axis=1, keepdims=True) + 1e-12), UV=UV, J=Jo, W=Wo, I=I, MI=MI)
    yb = out['body']['P'][:, 1].min()
    for d in out.values(): d['P'][:, 1] -= yb
    Pc[:, 1] -= yb; P0[:, 1] -= yb
    # ---- скелет: имена и повороты покоя игры, суставы - в точках модели
    inv = {MAP[nm]: k for k, nm in enumerate(names) if nm in MAP and MAP[nm] in ui}
    hs = height / (L['Head'][1] + 0.18)
    Wr = np.array([base.world[k][:3, :3] / np.linalg.norm(base.world[k][:3, :3], axis=0) for k in range(nb)])
    pos = np.zeros((nb, 3))
    for b in range(nb):
        nmb = UEn[b]
        if nmb in inv: pos[b] = Pc[inv[nmb]]
        elif base.parent[b] < 0: pos[b] = 0
        else: a = base.parent[b]; pos[b] = pos[a] + (L[nmb] - L[UEn[a]]) * hs
    Wt = np.zeros((nb, 4, 4))
    for b in range(nb): Wt[b] = np.eye(4); Wt[b][:3, :3] = Wr[b]; Wt[b][:3, 3] = pos[b]
    tl, rl = [], []
    for b in range(nb):
        pb = base.parent[b]; Lm = np.linalg.inv(Wt[pb]) @ Wt[b] if pb >= 0 else Wt[b]
        tl.append(Lm[:3, 3]); q4 = mat_to_quat(Lm[:3, :3]); rl.append(q4 / np.linalg.norm(q4))
    ibm = np.linalg.inv(Wt)
    if src_bind:
        # привязка в позе модели: у кости из модели - её сустав и поворот игры, повёрнутый обратно в позу модели (Rc^T);
        # у прочих - то же смещение от родителя, что в позе покоя игры
        Wb = np.zeros((nb, 4, 4))
        for b in range(nb):
            nmb = UEn[b]; pb = base.parent[b]
            if nmb in inv:
                k = inv[nmb]; Wb[b] = np.eye(4); Wb[b][:3, :3] = Rc[k].T @ Wr[b]; Wb[b][:3, 3] = P0[k]
            elif pb < 0: Wb[b] = Wt[b]
            else: Wb[b] = Wb[pb] @ (np.linalg.inv(Wt[pb]) @ Wt[b])
        ibm = np.linalg.inv(Wb)
    skel = dict(names=UEn, parent=base.parent, t=tl, r=rl, ibm=ibm, mats=mats)
    return skel, out


CLS = dict(cloth=255, skin=230, metal=205, hair=180)   # класс материала в альфе цвета (9.3): шейдер кожи, волос, металла


def material_class(rgba, key, spec):
    """альфа цвета = класс: ткань 255, кожа 230, металл/снаряжение 205, волосы 180 и ниже (прозрачность прядей сохраняется).
    Кожа - по цвету (YCbCr) в плитках тела и головы, волосы - плитка opacity и тёмное не-кожа на голове, металл - блестящее в снаряжении."""
    f = rgba[..., :3].astype(np.float32)
    Y = 0.299 * f[..., 0] + 0.587 * f[..., 1] + 0.114 * f[..., 2]
    Cb = 128 - 0.168736 * f[..., 0] - 0.331264 * f[..., 1] + 0.5 * f[..., 2]
    Cr = 128 + 0.5 * f[..., 0] - 0.418688 * f[..., 1] - 0.081312 * f[..., 2]
    out = np.full(Y.shape, CLS['cloth'], np.float32)
    if 'opacity' in key:
        return np.minimum(rgba[..., 3].astype(np.float32), CLS['hair']).astype(np.uint8)
    if 'body' in key or 'head' in key:
        sk = (Cr > 136) & (Cr < 178) & (Cb > 82) & (Cb < 130) & (Y > 38) & (f[..., 0] > f[..., 2] + 6)
        sk = np.asarray(Image.fromarray((sk * 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(5))) > 127
        out[sk] = CLS['skin']
        if 'head' in key: out[(~sk) & (Y < 70)] = CLS['hair']
    if 'pistol' in key: out[:] = CLS['metal']
    elif any(k in key for k in ('equipment', 'helmet')): out[spec > 0.3] = CLS['metal']
    return out.astype(np.uint8)


def atlas(tex_dir, mats, tile):
    """атлас: [тело | голова | прозрачное (волосы, ресницы)]; цвет (RGBA) и RG нормаль + B шероховатость"""
    n = len(mats); W = tile * n
    col = Image.new('RGBA', (W, tile), (128, 128, 128, 255)); nrm = Image.new('RGB', (W, tile), (128, 128, 200))
    files = {p.name.lower(): p for p in tex_dir.iterdir()}
    for i, m in enumerate(mats):
        key = m.lower()
        def get(suf):
            for k, p in files.items():
                if k.startswith(key) and k.endswith(suf + '.tga'): return Image.open(p)
            return None
        c = get('_color'); nm = get('_normal'); sp = get('_specular')
        if c is None: c = Image.new('RGBA', (tile, tile), (128, 128, 128, 255))
        c = c.convert('RGBA').resize((tile, tile), Image.LANCZOS)
        if sp is not None: spc = np.asarray(sp.convert('L').resize((tile, tile), Image.LANCZOS)).astype(np.float32) / 255
        else: spc = np.zeros((tile, tile), np.float32)
        c = Image.fromarray(np.dstack([np.asarray(c)[..., :3], material_class(np.asarray(c), key, spc)]), 'RGBA')
        col.paste(c, (i * tile, 0))
        if nm is not None:
            a = np.asarray(nm.convert('RGB').resize((tile, tile), Image.LANCZOS)).astype(np.float32)
        else:
            a = np.zeros((tile, tile, 3), np.float32); a[..., 0] = a[..., 1] = 128
        if sp is not None:
            s = np.asarray(sp.convert('L').resize((tile, tile), Image.LANCZOS)).astype(np.float32) / 255
            rough = np.clip(0.92 - 0.75 * s, 0.32, 0.95)
        else: rough = np.full((tile, tile), 0.8, np.float32)
        out = np.dstack([a[..., 0], a[..., 1], rough * 255]).astype(np.uint8)
        nrm.paste(Image.fromarray(out, 'RGB'), (i * tile, 0))
    # цвет под прозрачным - из соседей (без тёмной каймы на мипах)
    return col, nrm


def webp(im, q):
    b = io.BytesIO(); im.save(b, 'WEBP', quality=q, method=6); return b.getvalue()


def write_glb(path, key, sex, skel, meshes, col, nrm, extras, uvmap=None, gen='gegich rocketbox.py', cpr='Microsoft Rocketbox (MIT), пересажено на скелет игры'):
    """glb: кости (иерархия игры), меши со скином; нормали int8, UV uint16, веса uint8 (KHR_mesh_quantization); webp (EXT_texture_webp)"""
    bufs = bytearray(); views = []; accs = []
    def add(arr, target=None):
        nonlocal bufs
        while len(bufs) % 4: bufs += b'\0'
        b = arr.tobytes(); views.append(dict(buffer=0, byteOffset=len(bufs), byteLength=len(b), **({'target': target} if target else {}))); bufs += b
        return len(views) - 1
    def accessor(arr, ctype, typ, norm=False, minmax=False, target=34962):
        v = add(np.ascontiguousarray(arr), target); a = dict(bufferView=v, componentType=ctype, count=len(arr), type=typ)
        if norm: a['normalized'] = True
        if minmax: a['min'] = arr.min(0).tolist(); a['max'] = arr.max(0).tolist()
        accs.append(a); return len(accs) - 1
    nb = len(skel['names']); nodes = []
    for b in range(nb):
        nd = dict(name=skel['names'][b], translation=[float(x) for x in skel['t'][b]], rotation=[float(x) for x in skel['r'][b]])
        ch = [k for k in range(nb) if skel['parent'][k] == b]
        if ch: nd['children'] = ch
        nodes.append(nd)
    ibm = accessor(skel['ibm'].transpose(0, 2, 1).reshape(nb, 16).astype(np.float32), 5126, 'MAT4', target=None)
    roots = [b for b in range(nb) if skel['parent'][b] < 0]
    images = [dict(bufferView=add(np.frombuffer(webp(col, 86), np.uint8)), mimeType='image/webp'),
              dict(bufferView=add(np.frombuffer(webp(nrm, 90), np.uint8)), mimeType='image/webp')]
    textures = [dict(sampler=0, extensions={'EXT_texture_webp': {'source': 0}}), dict(sampler=0, extensions={'EXT_texture_webp': {'source': 1}})]
    material = dict(name=key, doubleSided=True, alphaMode='MASK', alphaCutoff=0.5,
                    pbrMetallicRoughness=dict(baseColorTexture={'index': 0}, metallicFactor=0.0, roughnessFactor=0.8),
                    normalTexture={'index': 1}, extras={'packedNormal': 'RG - нормаль, B - шероховатость'})
    gmeshes = []; mnodes = []
    for name, d in meshes.items():
        P = d['P'].astype(np.float32); Nq = np.round(np.clip(d['N'], -1, 1) * 127).astype(np.int8)
        N4 = np.zeros((len(P), 4), np.int8); N4[:, :3] = Nq
        # UV в атлас: плитка по материалу треугольника; у вершин на стыке материалов - разные плитки, поэтому вершины дублируются по материалу
        vm = np.full(len(P), -1); dup = {}
        I = d['I'].copy(); newv = []
        for t in range(len(I)):
            m = int(d['MI'][t])
            for c in range(3):
                v = int(I[t, c])
                if vm[v] < 0 or vm[v] == m: vm[v] = m
                else:
                    k = (v, m)
                    if k not in dup: dup[k] = len(P) + len(newv); newv.append((v, m))
                    I[t, c] = dup[k]
        src = np.array([v for v, _ in newv], np.int64) if newv else np.zeros(0, np.int64)
        allv = np.concatenate([np.arange(len(P)), src]); mats_v = np.concatenate([np.maximum(vm, 0), np.array([m for _, m in newv], np.int64)]) if newv else np.maximum(vm, 0)
        nm = len(skel['mats'])
        UV = d['UV'][allv].copy()
        if uvmap is not None: UV = uvmap(UV, mats_v)   # свой атлас (metahuman.py): плитки по материалу
        else: UV[:, 0] = (np.clip(UV[:, 0], 0, 1) + mats_v) / nm; UV[:, 1] = np.clip(UV[:, 1], 0, 1)
        UVq = np.round(UV * 65535).astype(np.uint16)
        J = d['J'][allv].astype(np.uint8); Wq = np.round(d['W'][allv] * 255).astype(np.int32)
        Wq[:, 0] += 255 - Wq.sum(1); Wq = np.clip(Wq, 0, 255).astype(np.uint8)
        attrs = dict(POSITION=accessor(P[allv], 5126, 'VEC3', minmax=True), NORMAL=accessor(N4[allv], 5120, 'VEC3', norm=True),
                     TEXCOORD_0=accessor(UVq, 5123, 'VEC2', norm=True), JOINTS_0=accessor(J, 5121, 'VEC4'), WEIGHTS_0=accessor(Wq, 5121, 'VEC4', norm=True))
        # NORMAL - VEC3 по 4 байта на вершину (выравнивание): шаг 4
        views[accs[attrs['NORMAL']]['bufferView']]['byteStride'] = 4
        idx = I.reshape(-1).astype(np.uint16 if len(allv) < 65536 else np.uint32)
        ia = accessor(idx, 5123 if idx.dtype == np.uint16 else 5125, 'SCALAR', target=34963)
        gmeshes.append(dict(name=name, primitives=[dict(attributes=attrs, indices=ia, material=0)]))
        nodes.append(dict(name=name, mesh=len(gmeshes) - 1, skin=0)); mnodes.append(len(nodes) - 1)
        print(f'  {name}: {len(allv)} вершин, {len(I)} треугольников')
    nodes.append(dict(name=key, children=roots + mnodes)); scene_root = len(nodes) - 1
    j = dict(asset=dict(version='2.0', generator=gen, copyright=cpr),
             extensionsUsed=['KHR_mesh_quantization', 'EXT_texture_webp'], extensionsRequired=['KHR_mesh_quantization', 'EXT_texture_webp'],
             scene=0, scenes=[dict(nodes=[scene_root])], nodes=nodes, meshes=gmeshes, materials=[material], textures=textures, images=images,
             samplers=[dict(magFilter=9729, minFilter=9987, wrapS=33071, wrapT=33071)],
             skins=[dict(joints=list(range(nb)), inverseBindMatrices=ibm, skeleton=roots[0])], accessors=accs, bufferViews=views,
             buffers=[dict(byteLength=0)], extras=dict(extras, sex=sex))
    while len(bufs) % 4: bufs += b'\0'
    j['buffers'][0]['byteLength'] = len(bufs)
    js = json.dumps(j, ensure_ascii=False, separators=(',', ':')).encode('utf-8')
    while len(js) % 4: js += b' '
    out = struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(bufs)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(bufs), 0x004E4942) + bytes(bufs)
    Path(path).write_bytes(out)
    print(f'  {path}: {len(out) / 1024:.0f} КБ')


def main():
    src = Path(sys.argv[1]); dst = Path(sys.argv[2]); dst.mkdir(parents=True, exist_ok=True)
    only = sys.argv[3].split(',') if len(sys.argv) > 3 else list(PEOPLE)
    bases = {}
    manifest = {}
    for key in only:
        path, sex, role, tile, lods = PEOPLE[key]
        if PC: tile = 2048 if key == 'gegich' else 1024   # 9.4: комплект для ПК («Ультра») - текстуры в 2-4 раза чётче
        print('==', key, path)
        d = fetch(path, src); name = path.split('/')[-1]
        raw = src / (name + '.glb')
        subprocess.run(['/tmp/bpyenv/bin/python', str(HERE / 'rb_export.py'), '--', str(d / 'Export' / (name + '.fbx')), str(raw)] + [str(x) for x in lods], check=True, capture_output=True)
        if sex not in bases: bases[sex] = Base(sex)
        skel, meshes = rerig(raw, bases[sex], HEIGHT[sex])
        col, nrm = atlas(d / 'Textures', skel['mats'], tile)
        h = float(meshes['body']['P'][:, 1].max())
        write_glb(dst / (key + '.glb'), key, sex, skel, meshes, col, nrm, dict(source='Microsoft Rocketbox ' + name, license='MIT', role=role, height=round(h, 3)))
        manifest[key] = dict(file=key + '.glb', src=name, sex=sex, role=role, height=round(h, 3), bytes=(dst / (key + '.glb')).stat().st_size)
    mp = dst / 'manifest.json'
    old = json.loads(mp.read_text()) if mp.exists() else {}
    old.update(manifest); mp.write_text(json.dumps(old, ensure_ascii=False, indent=1))


if __name__ == '__main__':
    main()
