"""Персонажи (этап 4): Quaternius Universal Base Characters + Universal Animation Library 1 и 2 (всё CC0).

  python3 -I tools/assets/chars/build.py <src> game/src/assets/chars
    <src>/ubc/        Superhero_Male/Female_FullBody.gltf + .bin + T_*.png (Universal Base Characters, Standard)
    <src>/ubc/hair/   Hair_*.gltf, Eyebrows_*.gltf (причёски «Rigged to Head Bone»)
    <src>/ual/        UAL1.glb, UAL2.glb (Universal Animation Library 1 и 2)
  Нужен node с пакетом meshoptimizer: cd tools/assets/chars && npm ci

Что делает:
  - скелет (65 костей, одинаковый у всех моделей Quaternius) и тела мужчины и женщины;
  - «нормальные» пропорции: супергеройские мышцы рук, груди и ног поджимаются к осям костей;
  - одежда: под тканью тело сглаживается (без «кубиков пресса») и раздувается по нормалям, цвет и детали
    (пуговицы, карманы, швы джинсов, лампасы, жилет ДПС) рисуются в текстуру по 3D-координатам точки тела,
    поэтому узор не рвётся на швах развёртки;
  - кудри Гегича, воротник и пуговицы, фуражка ДПС, кепка Васи, шапки прохожих, автомат - генерируются кодом;
  - прохожие: упрощённые сетки (meshoptimizer) с вариантами причёсок; цвет одежды, кожи и волос - у экземпляра
    (в альфе текстуры - код области: кожа, верх, низ, обувь, «балаклава»);
  - анимации: нужные клипы из UAL1/UAL2, повороты int16, неподвижные кости - одним ключом.
Выход: kit.bin (JSON + буферы, сжатые кодеком meshopt) и атласы <наряд>_a{1k,512}.webp, body_<пол>_n{1k,512}.webp.
Атлас: тело - левые 3/4 (u * 0.75), справа полоса: пряди волос (муж., жен.), образцы цвета (белый матовый/атлас/глянец).
"""
import json, math, struct, subprocess, sys, tempfile
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy import sparse
from scipy.spatial import cKDTree

HERE = Path(__file__).resolve().parent
SRC = Path(sys.argv[1]).resolve(); OUT = Path(sys.argv[2]).resolve(); OUT.mkdir(parents=True, exist_ok=True)
UBC, UAL = SRC / 'ubc', SRC / 'ual'
TMP = Path(tempfile.mkdtemp(prefix='chars_'))
RNG = np.random.default_rng(2104)
TEX = 1024  # атлас высокого качества; 512 - уменьшением

# ---------------------------------------------------------------- glTF
CT = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}


class GLTF:
    def __init__(self, path):
        path = Path(path); raw = path.read_bytes()
        if raw[:4] == b'glTF':
            n = struct.unpack_from('<I', raw, 12)[0]; self.j = json.loads(raw[20:20 + n]); off = 20 + n
            bl = struct.unpack_from('<I', raw, off)[0]; self.bufs = [raw[off + 8: off + 8 + bl]]
        else:
            self.j = json.loads(raw); self.bufs = [(path.parent / b['uri']).read_bytes() for b in self.j['buffers']]
        self.nodes = self.j['nodes']

    def acc(self, i, norm=True):
        a = self.j['accessors'][i]; bv = self.j['bufferViews'][a['bufferView']]
        dt = CT[a['componentType']]; nc = NC[a['type']]; st = bv.get('byteStride', 0); isz = np.dtype(dt).itemsize
        base = bv.get('byteOffset', 0) + a.get('byteOffset', 0); buf = self.bufs[bv.get('buffer', 0)]
        if st and st != isz * nc: arr = np.ndarray((a['count'], nc), dtype=dt, buffer=buf, offset=base, strides=(st, isz)).copy()
        else: arr = np.frombuffer(buf, dtype=dt, count=a['count'] * nc, offset=base).reshape(a['count'], nc).copy()
        if a.get('normalized') and norm and dt != np.float32: arr = arr.astype(np.float32) / np.iinfo(dt).max
        return arr if nc > 1 else arr[:, 0]

    def parents(self):
        p = [-1] * len(self.nodes)
        for i, n in enumerate(self.nodes):
            for c in n.get('children', []): p[c] = i
        return p

    def trs(self, i):
        n = self.nodes[i]
        return np.array(n.get('translation', [0, 0, 0]), float), np.array(n.get('rotation', [0, 0, 0, 1]), float), np.array(n.get('scale', [1, 1, 1]), float)

    def skin(self, si=0):
        s = self.j['skins'][si]
        return s['joints'], self.acc(s['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1)  # в строчный вид

    def mesh_nodes(self):
        """[(имя узла, примитив dict)] для всех узлов с мешем"""
        res = []
        for n in self.nodes:
            if 'mesh' not in n: continue
            for p in self.j['meshes'][n['mesh']]['primitives']:
                d = {k: self.acc(v) for k, v in p['attributes'].items() if k in ('POSITION', 'NORMAL', 'TEXCOORD_0', 'WEIGHTS_0')}
                d['JOINTS_0'] = self.acc(p['attributes']['JOINTS_0'], norm=False).astype(np.int32)
                d['INDICES'] = self.acc(p['indices']).astype(np.uint32).reshape(-1, 3)
                res.append((n['name'], d))
        return res

    def animations(self):
        res = {}
        for a in self.j.get('animations', []):
            ch = []
            for c in a['channels']:
                smp = a['samplers'][c['sampler']]
                ch.append((self.nodes[c['target']['node']]['name'], c['target']['path'], self.acc(smp['input']), self.acc(smp['output'])))
            res[a['name']] = ch
        return res


# ---------------------------------------------------------------- кватернионы (x, y, z, w)
def qmul(a, b):
    ax, ay, az, aw = np.moveaxis(a, -1, 0); bx, by, bz, bw = np.moveaxis(b, -1, 0)
    return np.stack([aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx, aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz], -1)


def qmat(q):
    x, y, z, w = q
    return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])


def trs_mat(t, q, s):
    m = np.eye(4); m[:3, :3] = qmat(q) * s[None, :]; m[:3, 3] = t; return m


def smoothstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


# ---------------------------------------------------------------- скелет и тела
class Body:
    def __init__(self, sex):
        g = GLTF(UBC / ('Superhero_Male_FullBody.gltf' if sex == 'm' else 'Superhero_Female_FullBody.gltf'))
        J, IBM = g.skin(); par = g.parents(); nid = {i: k for k, i in enumerate(J)}
        self.sex = sex; self.names = [g.nodes[i]['name'] for i in J]; self.idx = {n: k for k, n in enumerate(self.names)}
        self.parent = [nid.get(par[i], -1) for i in J]
        self.rest = [g.trs(i) for i in J]
        self.ibm = IBM; self.world = np.linalg.inv(IBM)
        self.L = {n: self.world[k][:3, 3].copy() for k, n in enumerate(self.names)}
        parts = {}
        for name, d in g.mesh_nodes(): parts[name] = d
        bodyn = [k for k in parts if k.startswith('Super')][0]
        self.body, self.eyes, self.brows = parts[bodyn], parts['Eyes'], parts['Eyebrows']
        self.reproportion(0.03 if sex == 'm' else 0.012, 0.87 if sex == 'm' else 0.94)
        print('тело', sex, len(self.body['POSITION']), 'вершин', len(self.body['INDICES']), 'треугольников')


def _reproportion(self, shift, chest):
    """Плечи уже на shift (м с каждой стороны): ключица и вся рука сдвигаются к центру - и кости в позе связки,
    и вершины (по весам), поэтому анимации крутят руку вокруг нового плеча. Грудь и широчайшие сужаются по x."""
    n = len(self.names); d = np.zeros((n, 3))
    for side, sg in (('l', -1.0), ('r', 1.0)):
        root = self.idx['clavicle_' + side]; stack = [root]
        while stack:
            k = stack.pop(); d[k, 0] = sg * shift
            stack += [j for j in range(n) if self.parent[j] == k]
    for k in range(n):
        if not d[k].any(): continue
        W = self.world[k].copy(); W[:3, 3] += d[k]; self.world[k] = W; self.ibm[k] = np.linalg.inv(W)
    for side in ('l', 'r'):  # локальное смещение ключицы относительно spine_03
        k = self.idx['clavicle_' + side]; pw = self.world[self.parent[k]]
        t, q, s = self.rest[k]; tl = (np.linalg.inv(pw) @ np.r_[self.world[k][:3, 3], 1])[:3]
        self.rest[k] = (tl, q, s)
    self.L = {nm: self.world[k][:3, 3].copy() for k, nm in enumerate(self.names)}
    B = self.body; J = B['JOINTS_0']; W = B['WEIGHTS_0'].astype(np.float64); W /= W.sum(1, keepdims=True)
    off = (d[J] * W[..., None]).sum(1); P = B['POSITION'].astype(np.float64) + off
    gid = np.array([group_of(nm) for nm in self.names]); tor = (np.isin(gid[J], [TORSO]) * W).sum(1)
    y = P[:, 1]; L = self.L
    band = smoothstep(L['pelvis'][1] + 0.1, L['spine_03'][1] - 0.02, y) * (1 - smoothstep(L['spine_03'][1] + 0.08, L['neck_01'][1], y))
    P[:, 0] *= 1 - (1 - chest) * band * np.clip(tor, 0, 1)
    B['POSITION'] = P.astype(np.float32)


Body.reproportion = _reproportion


def load_part(path, body):
    """Причёска/брови из отдельного glTF: суставы - по именам в порядке тела, позиции - под связку тела."""
    g = GLTF(path); J, IBM = g.skin(); names = [g.nodes[i]['name'] for i in J]
    (_, d), = g.mesh_nodes()
    remap = np.array([body.idx[n] for n in names]); d['JOINTS_0'] = remap[d['JOINTS_0']]
    hk = names.index('Head'); fix = body.world[body.idx['Head']] @ IBM[hk]  # связка причёски -> связка тела
    P = np.c_[d['POSITION'], np.ones(len(d['POSITION']))] @ fix.T; d['POSITION'] = P[:, :3].astype(np.float32)
    d['NORMAL'] = (d['NORMAL'] @ fix[:3, :3].T).astype(np.float32)
    return d


GROUPS = ['head', 'torso', 'clav', 'uarm', 'larm', 'hand', 'thigh', 'calf', 'foot']
HEAD, TORSO, CLAV, UARM, LARM, HAND, THIGH, CALF, FOOT = range(9)


def group_of(name):
    if name in ('Head', 'neck_01'): return HEAD
    if name.startswith('clavicle'): return CLAV
    if name.startswith('upperarm'): return UARM
    if name.startswith('lowerarm'): return LARM
    if name.startswith(('hand', 'index', 'middle', 'pinky', 'ring', 'thumb')): return HAND
    if name.startswith('thigh'): return THIGH
    if name.startswith('calf'): return CALF
    if name.startswith(('foot', 'ball')): return FOOT
    return TORSO


def membership(body, J, W):
    gid = np.array([group_of(n) for n in body.names]); G = np.zeros((len(J), 9))
    for k in range(4): np.add.at(G, (np.arange(len(J)), gid[J[:, k]]), W[:, k])
    return G


# ---------------------------------------------------------------- геометрия
def weld_ids(P, eps=2e-5):
    _, inv = np.unique(np.round(P / eps).astype(np.int64), axis=0, return_inverse=True); return inv.ravel()


def adjacency(I, wid):
    a = wid[I]; e = np.concatenate([a[:, [0, 1]], a[:, [1, 2]], a[:, [2, 0]]]); e = np.concatenate([e, e[:, ::-1]])
    n = wid.max() + 1; M = sparse.coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(n, n)).tocsr(); M.data[:] = 1
    return M, np.maximum(1, np.asarray(M.sum(1)).ravel())


def smooth(P, I, wid, w, iters):
    """Сглаживание Таубина (без усадки) с весом w по вершинам; двойники шва двигаются вместе"""
    n = wid.max() + 1; PW = np.zeros((n, 3)); PW[wid] = P; ww = np.zeros(n); np.maximum.at(ww, wid, w)
    M, deg = adjacency(I, wid)
    for _ in range(iters):
        for lam in (0.5, -0.53):
            PW += (lam * ww)[:, None] * ((M @ PW) / deg[:, None] - PW)
    return PW[wid]


def vnormals(P, I, wid):
    fn = np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]); acc = np.zeros((wid.max() + 1, 3))
    for k in range(3): np.add.at(acc, wid[I[:, k]], fn)
    acc /= np.linalg.norm(acc, axis=1, keepdims=True) + 1e-12
    return acc[wid]


def seg_closest(P, A, B):
    d = B - A; t = np.clip(((P - A) @ d) / (d @ d), 0, 1); return A + t[:, None] * d, t


class Part:
    """Кусок сетки в связке тела: P, N, UV (в атласе), J, W (4 сустава), C (цвет 0..1), REG, VAR, I"""
    def __init__(self, P, N, UV, J, W, I, C=None, reg=0, var=0):
        n = len(P); self.P = np.asarray(P, np.float64); self.N = np.asarray(N, np.float64); self.UV = np.asarray(UV, np.float64)
        self.J = np.asarray(J, np.int32); self.W = np.asarray(W, np.float64); self.I = np.asarray(I, np.int64).reshape(-1, 3)
        self.C = np.ones((n, 3)) if C is None else np.asarray(C, np.float64) * np.ones((n, 3))
        self.REG = np.full(n, reg, np.int32) if np.isscalar(reg) else np.asarray(reg, np.int32)
        self.VAR = np.full(n, var, np.int32) if np.isscalar(var) else np.asarray(var, np.int32)

    @staticmethod
    def cat(parts):
        off = np.cumsum([0] + [len(p.P) for p in parts])[:-1]
        q = Part(np.concatenate([p.P for p in parts]), np.concatenate([p.N for p in parts]), np.concatenate([p.UV for p in parts]),
                 np.concatenate([p.J for p in parts]), np.concatenate([p.W for p in parts]), np.concatenate([p.I + o for p, o in zip(parts, off)]))
        q.C = np.concatenate([p.C for p in parts]); q.REG = np.concatenate([p.REG for p in parts]); q.VAR = np.concatenate([p.VAR for p in parts])
        return q


# ---------------------------------------------------------------- атлас
BODY_U = 0.75
SW_ROUGH = {'matte': (0, 0.86), 'satin': (1, 0.55), 'gloss': (2, 0.3), 'metal': (3, 0.32)}


def uv_body(uv): return np.c_[uv[:, 0] * BODY_U, uv[:, 1]]
def uv_hair(uv, k): return np.c_[BODY_U + np.clip(uv[:, 0], 0, 1) * 0.25, k * 0.25 + np.clip(uv[:, 1], 0, 1) * 0.25]
def uv_swatch(name, n):
    k = SW_ROUGH[name][0]; return np.tile([BODY_U + (k % 4 + 0.5) * 0.0625, 0.5 + (k // 4 + 0.5) * 0.0625], (n, 1))


def rigid(P, N, bone, C, sw='matte', reg=2, var=0, I=None):
    n = len(P); J = np.zeros((n, 4), np.int32); J[:, 0] = bone; W = np.zeros((n, 4)); W[:, 0] = 1
    return Part(P, N, uv_swatch(sw, n), J, W, I, C, reg, var)


def transfer_skin(P, body_part, k=3):
    """Вес суставов ближайших вершин тела (для пуговиц, воротника, шапок)"""
    tree = cKDTree(body_part.P); d, ii = tree.query(P, k=k); w = 1 / (d + 1e-4); w /= w.sum(1, keepdims=True)
    acc = {}
    J = np.zeros((len(P), 4), np.int32); W = np.zeros((len(P), 4))
    for v in range(len(P)):
        acc = {}
        for kk in range(k):
            for c in range(4):
                j = body_part.J[ii[v, kk], c]; acc[j] = acc.get(j, 0) + w[v, kk] * body_part.W[ii[v, kk], c]
        top = sorted(acc.items(), key=lambda x: -x[1])[:4]; s = sum(x[1] for x in top)
        for c, (j, ww) in enumerate(top): J[v, c] = j; W[v, c] = ww / s
    return J, W


# ---------------------------------------------------------------- простые примитивы (для навесок)
def prim_cyl(r0, r1, h, seg=12, cap=True):
    """цилиндр вдоль y от 0 до h"""
    a = np.linspace(0, 2 * np.pi, seg, endpoint=False); P = []; N = []; I = []
    for y, r in ((0, r0), (h, r1)):
        for t in a: P.append([np.cos(t) * r, y, np.sin(t) * r]); N.append([np.cos(t), (r0 - r1) / max(h, 1e-6), np.sin(t)])
    for i in range(seg):
        j = (i + 1) % seg; I += [[i, j + seg, j], [i, i + seg, j + seg]]
    if cap:
        for y, s in ((0, -1), (h, 1)):
            c = len(P); P.append([0, y, 0]); N.append([0, s, 0]); r = r0 if y == 0 else r1
            for t in a: P.append([np.cos(t) * r, y, np.sin(t) * r]); N.append([0, s, 0])
            for i in range(seg):
                j = (i + 1) % seg
                I.append([c, c + 1 + i, c + 1 + j] if s < 0 else [c, c + 1 + j, c + 1 + i])
    N = np.array(N, float); N /= np.linalg.norm(N, axis=1, keepdims=True)
    return np.array(P, float), N, np.array(I)


def prim_box(sx, sy, sz):
    P = []; N = []; I = []
    for ax in range(3):
        for s in (-1, 1):
            n = np.zeros(3); n[ax] = s; u = np.zeros(3); u[(ax + 1) % 3] = 1; v = np.zeros(3); v[(ax + 2) % 3] = 1
            c = len(P); half = np.array([sx, sy, sz]) / 2
            for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1)): P.append((n * half[ax] + u * a * half[(ax + 1) % 3] + v * b * half[(ax + 2) % 3])); N.append(n)
            I += [[c, c + 1, c + 2], [c, c + 2, c + 3]] if s > 0 else [[c, c + 2, c + 1], [c, c + 3, c + 2]]
    return np.array(P, float), np.array(N, float), np.array(I)


def prim_sphere(r, seg=8, rings=6, top=np.pi):
    P = []; N = []; I = []
    for i in range(rings + 1):
        th = top * i / rings
        for j in range(seg + 1):
            ph = 2 * np.pi * j / seg; n = [np.sin(th) * np.cos(ph), np.cos(th), np.sin(th) * np.sin(ph)]
            P.append(np.array(n) * r); N.append(n)
    for i in range(rings):
        for j in range(seg):
            a = i * (seg + 1) + j; b = a + seg + 1; I += [[a, a + 1, b], [a + 1, b + 1, b]]
    return np.array(P, float), np.array(N, float), np.array(I)


def xform(P, N, M):
    P2 = P @ M[:3, :3].T + M[:3, 3]; N2 = N @ np.linalg.inv(M[:3, :3]).T; N2 /= np.linalg.norm(N2, axis=1, keepdims=True) + 1e-12
    return P2, N2


def rot_y(a): m = np.eye(4); c, s = np.cos(a), np.sin(a); m[0, 0] = c; m[0, 2] = s; m[2, 0] = -s; m[2, 2] = c; return m
def rot_x(a): m = np.eye(4); c, s = np.cos(a), np.sin(a); m[1, 1] = c; m[1, 2] = -s; m[2, 1] = s; m[2, 2] = c; return m
def rot_z(a): m = np.eye(4); c, s = np.cos(a), np.sin(a); m[0, 0] = c; m[0, 1] = -s; m[1, 0] = s; m[1, 1] = c; return m
def tr(x, y, z): m = np.eye(4); m[:3, 3] = [x, y, z]; return m
def sc(x, y, z): m = np.eye(4); m[0, 0], m[1, 1], m[2, 2] = x, y, z; return m


# ---------------------------------------------------------------- области одежды
SKIN, TOP, BOT, SHOE, HEADC = 0, 1, 2, 3, 4


class Ctx:
    """Поля для правил одежды по точкам тела (вершинам или текселям): позиция в связке, нормаль, группы костей."""
    def __init__(self, body, P, N, G):
        self.b = body; self.P = P; self.N = N; self.G = G; L = body.L; y = P[:, 1]
        self.arm = G[:, UARM] + G[:, LARM] + G[:, HAND]
        side = np.where(P[:, 0] >= 0, 'l', 'r')
        S = np.where((side == 'l')[:, None], L['upperarm_l'], L['upperarm_r']); H = np.where((side == 'l')[:, None], L['hand_l'], L['hand_r'])
        d = H - S; self.s = np.einsum('ij,ij->i', P - S, d) / np.einsum('ij,ij->i', d, d)  # 0 плечо .. 1 запястье
        self.armlen = np.linalg.norm(L['hand_l'] - L['upperarm_l'])
        ax = S + np.clip(self.s, 0, 1)[:, None] * d; rel = P - ax
        self.arm_phi = np.arctan2(rel[:, 2], rel[:, 1])  # угол вокруг руки: 0 - верх в Т-позе (снаружи, когда рука опущена)
        self.leg = G[:, THIGH] + G[:, CALF] + G[:, FOOT]
        sgn = np.where(P[:, 0] >= 0, 1.0, -1.0); sfx = np.where(P[:, 0] >= 0, '_l', '_r')
        th = np.array([L['thigh' + s] for s in sfx]); ca = np.array([L['calf' + s] for s in sfx]); fo = np.array([L['foot' + s] for s in sfx])
        up = y >= ca[:, 1]; f = np.where(up, (y - ca[:, 1]) / (th[:, 1] - ca[:, 1]), (y - fo[:, 1]) / (ca[:, 1] - fo[:, 1]))
        cen = np.where(up[:, None], ca + (th - ca) * f[:, None], fo + (ca - fo) * f[:, None])
        self.leg_c = cen; self.leg_th = np.arctan2(P[:, 2] - cen[:, 2], (P[:, 0] - cen[:, 0]) * sgn)  # 0 - снаружи, pi - внутри, +pi/2 - спереди
        self.sgn = sgn; self.foot = fo; self.ball = np.array([L['ball' + s] for s in sfx])
        self.neck_y = L['neck_01'][1]; self.pel_y = L['pelvis'][1]; self.head_y = L['Head'][1]


def regions(c, o):
    """Область каждой точки по правилам наряда o: hem - низ верха (от таза), neck - вырез, cuff - манжета (м до запястья)"""
    P = c.P; y = P[:, 1]; z = P[:, 2]
    reg = np.full(len(P), BOT, np.int32)
    neckline = c.neck_y + o.get('neck', -0.03) - o.get('vdip', 0.018) * smoothstep(-0.03, 0.07, z) + 0.01 * smoothstep(0.0, -0.08, z)
    zc = c.b.L['neck_01'][2] + 0.012; rn = np.hypot(P[:, 0], (z - zc) * 0.95)
    top = (y > c.pel_y + o.get('hem', -0.07)) & ((c.leg < 0.5) | (y > c.pel_y - 0.035) | (np.abs(P[:, 0]) > 0.13))
    reg[top] = TOP
    shoe_y = c.foot[:, 1] + o.get('shoe_h', 0.045)
    reg[(c.leg > 0.5) & (y < shoe_y)] = SHOE
    reg[(c.leg > 0.5) & (y < shoe_y - 0.06)] = SHOE
    armpart = (c.arm > 0.45) | (np.abs(P[:, 0]) > 0.24)
    cuff = 1 - o.get('cuff', 0.025) / c.armlen
    reg[armpart & (y > 1.1)] = TOP
    reg[armpart & (c.s > cuff) & (y > 1.1)] = SKIN
    reg[(c.G[:, HAND] > 0.6)] = SKIN
    headp = (y > neckline) & ((rn < o.get('neckr', 0.088)) | (c.G[:, HEAD] > 0.6)) & ~(armpart & (y > 1.1) & (np.abs(P[:, 0]) > 0.16))
    reg[headp] = HEADC  # голова и шея; для всех, кроме балаклавы, это кожа
    return reg


# ---------------------------------------------------------------- наряды
OUTFITS = {
    # Гегич: белая куртка на пуговицах, синие джинсы, белые кроссовки с красным, тёмные кудри
    'gegich': dict(sex='m', shoe_h=0.055, hem=-0.085, neck=-0.04, vdip=0.03, neckr=0.085, cuff=0.024, box=1.0, cuffk=0.86, legk=0.9, top=(0.95, 0.94, 0.91), bot=(0.23, 0.36, 0.58), shoe=(0.96, 0.96, 0.95),
                   hair=(0.13, 0.085, 0.06), slim=0.82, kind='jacket', hairstyle='curls', brows=(0.12, 0.08, 0.055)),
    # ДПС: тёмно-синяя форма, жилет-«светлячок» с серебристыми полосами и надписью ДПС, фуражка
    'cop': dict(sex='m', hem=-0.12, neck=0.0, vdip=0.012, neckr=0.075, cuff=0.022, box=0.99, cuffk=0.82, legk=0.88, top=(0.15, 0.2, 0.3), bot=(0.11, 0.14, 0.21), shoe=(0.05, 0.05, 0.055),
                hair=(0.16, 0.11, 0.07), slim=0.84, kind='cop', hairstyle='Hair_Buzzed', brows=(0.15, 0.1, 0.07), shoe_h=0.1),
    # Вася: синий спортивный костюм с тремя белыми полосами, белые кроссовки, чёрная кепка
    'vasya': dict(sex='m', shoe_h=0.05, hem=-0.06, neck=-0.012, vdip=0.008, neckr=0.08, cuff=0.02, top=(0.17, 0.3, 0.75), bot=(0.11, 0.18, 0.5), shoe=(0.95, 0.95, 0.95),
                  hair=(0.3, 0.2, 0.1), slim=0.82, kind='track', hairstyle='Hair_Buzzed', brows=(0.3, 0.2, 0.12)),
    # прохожие: светлая одежда, цвет - у экземпляра
    'crowd_m': dict(sex='m', hem=-0.08, neck=-0.03, cuff=0.024, top=(0.86, 0.86, 0.86), bot=(0.86, 0.86, 0.86), shoe=(0.9, 0.9, 0.9),
                    slim=0.84, kind='crowd', box=0.98, cuffk=0.82, legk=0.88),
    'crowd_f': dict(sex='f', hem=-0.07, neck=-0.035, cuff=0.024, top=(0.86, 0.86, 0.86), bot=(0.86, 0.86, 0.86), shoe=(0.9, 0.9, 0.9),
                    slim=0.9, kind='crowd', box=0.97, cuffk=0.85, legk=0.86),
}


def slim_body(body, P, G, k):
    """Поджать «супергеройские» руки, грудь и ноги к осям костей (нормальные пропорции)"""
    L = body.L; P = P.copy(); y = P[:, 1]
    arm = G[:, UARM] + G[:, LARM] + 0.4 * G[:, CLAV]
    for sd in ('l', 'r'):
        m = (np.sign(P[:, 0]) == (1 if sd == 'l' else -1)) & (arm > 0.05)
        S, H = L['upperarm_' + sd], L['hand_' + sd]; ax, t = seg_closest(P[m], S, H)
        f = 1 - (1 - k) * arm[m] * smoothstep(0.0, 0.15, t) * (1 - smoothstep(0.9, 1.0, t))
        P[m] = ax + (P[m] - ax) * f[:, None]
    # грудь и плечи: к оси позвоночника в x и z
    tor = G[:, TORSO] + G[:, CLAV]
    band = smoothstep(L['pelvis'][1] + 0.08, L['spine_02'][1], y) * (1 - smoothstep(L['neck_01'][1] - 0.06, L['neck_01'][1] + 0.02, y))
    f = 1 - (1 - (k + 0.06)) * np.clip(tor, 0, 1) * band
    cz = L['spine_02'][2]; P[:, 0] *= f; P[:, 2] = cz + (P[:, 2] - cz) * f
    # ноги
    leg = G[:, THIGH] + G[:, CALF]
    for sd in ('l', 'r'):
        m = (np.sign(P[:, 0]) == (1 if sd == 'l' else -1)) & (leg > 0.05)
        a1, t1 = seg_closest(P[m], L['thigh_' + sd], L['calf_' + sd]); a2, t2 = seg_closest(P[m], L['calf_' + sd], L['foot_' + sd])
        d1 = np.linalg.norm(P[m] - a1, axis=1); d2 = np.linalg.norm(P[m] - a2, axis=1); ax = np.where((d1 < d2)[:, None], a1, a2)
        f = 1 - (1 - (k + 0.05)) * leg[m] * (1 - smoothstep(0.08, 0.0, P[m][:, 1] - L['foot_' + sd][1]))
        P[m] = ax + (P[m] - ax) * f[:, None]
    return P


def ring_ref(phi, r, band, nb=48):
    """Максимальный радиус по секторам угла (в полосе band), сглаженный по кругу"""
    k = ((phi + np.pi) / (2 * np.pi) * nb).astype(int) % nb; ref = np.zeros(nb)
    np.maximum.at(ref, k[band], r[band])
    for i in range(nb):
        if ref[i] <= 0: ref[i] = ref[(i - 1) % nb]
    for _ in range(3): ref = 0.5 * ref + 0.25 * (np.roll(ref, 1) + np.roll(ref, -1))
    return ref


def ring_at(ref, phi):
    nb = len(ref); f = (phi + np.pi) / (2 * np.pi) * nb - 0.5; i = np.floor(f).astype(int); t = f - i
    return ref[i % nb] * (1 - t) + ref[(i + 1) % nb] * t


def drape(body, P, reg, c, o):
    L = body.L; P = P.copy(); y = P[:, 1]; armp = (c.arm > 0.45) | (np.abs(P[:, 0]) > 0.24)
    # корпус
    tor = (reg == TOP) & ~armp
    if tor.any():
        zc = L['spine_02'][2] + 0.01; ych = L['spine_03'][1] - 0.02
        phi = np.arctan2(P[:, 0], P[:, 2] - zc); r = np.hypot(P[:, 0], P[:, 2] - zc)
        ref = ring_ref(phi, r, tor & (np.abs(y - ych) < 0.05))
        below = tor & (y < ych)
        rr = ring_at(ref, phi) * o.get('box', 0.97)
        k = smoothstep(ych, ych - 0.12, y)  # плавно ниже груди
        rn = np.where(below, np.maximum(r, r + (rr - r) * k), r)
        P[below, 0] = np.sin(phi[below]) * rn[below]; P[below, 2] = zc + np.cos(phi[below]) * rn[below]
    # рукава
    for sd in ('l', 'r'):
        m = (reg == TOP) & armp & (np.sign(P[:, 0]) == (1 if sd == 'l' else -1))
        if not m.any(): continue
        S, H = L['upperarm_' + sd], L['hand_' + sd]; d = H - S; ln = np.linalg.norm(d); dn = d / ln
        t = (P - S) @ dn / ln; ax = S + np.clip(t, 0, 1)[:, None] * d; rel = P - ax; r = np.linalg.norm(rel, axis=1)
        phi = np.arctan2(rel[:, 2], rel[:, 1])
        ref = ring_ref(phi, r, m & (t > 0.18) & (t < 0.36))
        want = ring_at(ref, phi) * np.interp(t, [0.3, 1.0], [0.97, o.get('cuffk', 0.8)])
        sel = m & (t > 0.3); k = smoothstep(0.3, 0.42, t)
        rn = np.maximum(r, r + (want - r) * k)
        u = rel / (r[:, None] + 1e-9); P[sel] = ax[sel] + u[sel] * rn[sel][:, None]
    # штанины: прямые от колена вниз
    for sd in ('l', 'r'):
        m = (reg == BOT) & (c.leg > 0.4) & (np.sign(P[:, 0]) == (1 if sd == 'l' else -1))
        if not m.any(): continue
        K, F = L['calf_' + sd], L['foot_' + sd]
        t = (K[1] - y) / (K[1] - F[1]); ax = K + np.clip(t, 0, 1)[:, None] * (F - K); rel = P - ax; rel[:, 1] = 0; r = np.linalg.norm(rel, axis=1)
        phi = np.arctan2(rel[:, 2], rel[:, 0] * (1 if sd == 'l' else -1))
        ref = ring_ref(phi, r, m & (np.abs(y - (K[1] + 0.02)) < 0.04))
        want = ring_at(ref, phi) * np.interp(t, [0.0, 1.0], [0.97, o.get('legk', 0.88)])
        sel = m & (t > 0.0); k = smoothstep(0.0, 0.15, t)
        rn = np.maximum(r, r + (want - r) * k)
        u = rel / (r[:, None] + 1e-9); Pn = ax + u * rn[:, None]; Pn[:, 1] = y
        P[sel] = Pn[sel]
    return P


def dress(body, o):
    """Тело в одежде: (Part тела, области вершин)"""
    B = body.body; P0 = B['POSITION'].astype(np.float64); I = B['INDICES'].astype(np.int64)
    J = B['JOINTS_0']; W = B['WEIGHTS_0'].astype(np.float64); W /= W.sum(1, keepdims=True)
    G = membership(body, J, W); N0 = B['NORMAL'].astype(np.float64)
    wid = weld_ids(P0); c = Ctx(body, P0, N0, G); reg = regions(c, o)
    P = slim_body(body, P0, G, o.get('slim', 0.9))
    # сглаживание под тканью: сильнее на корпусе, слабее на руках и ногах; переходы - плавно по расстоянию
    y = P0[:, 1]; cloth = (reg == TOP) | (reg == BOT) | (reg == SHOE)
    w = np.where(reg == TOP, 1.0, np.where(reg == BOT, 0.55, np.where(reg == SHOE, 0.9, 0.0)))
    w = smooth_field(w, I, wid, 3)
    P = smooth(P, I, wid, w, 10)
    if o['kind'] != 'track': P = drape(body, P, reg, c, o)
    P = smooth(P, I, wid, w * 0.6, 2)
    N = vnormals(P, I, wid)
    # раздувание: куртка поверх джинсов, расклёш у края, кроссовки объёмнее
    off = np.zeros(len(P))
    off[reg == TOP] = 0.018 if o['kind'] != 'track' else 0.012
    off[(reg == TOP) & (c.arm > 0.5)] = 0.013 if o['kind'] != 'track' else 0.01
    off[reg == BOT] = 0.01 if o['kind'] != 'track' else 0.009
    off[reg == SHOE] = 0.022 if o['kind'] != 'cop' else 0.014
    hemy = c.pel_y + o.get('hem', -0.07)
    flare = (reg == TOP) & (y < hemy + 0.05) & (c.arm < 0.5)
    off[flare] += 0.012 * smoothstep(hemy + 0.05, hemy, y[flare])
    if o['kind'] == 'cop':  # жилет толще куртки
        vest = (reg == TOP) & (c.arm < 0.35) & (y > c.pel_y + 0.0)
        off[vest] += 0.007
    off = smooth_field(off, I, wid, 2)
    sole = (reg == SHOE) & (N[:, 1] < -0.5)
    P = P + N * off[:, None]
    P[sole, 1] -= 0.01
    lowsh = (reg == SHOE) & (P0[:, 1] < 0.03)
    cxz = np.where((P0[:, 0] >= 0)[:, None], body.L['ball_l'][[0, 2]], body.L['ball_r'][[0, 2]])
    dxz = P[:, [0, 2]] - cxz; P[lowsh, 0] += np.sign(dxz[lowsh, 0]) * 0.005
    toe = (reg == SHOE) & (P0[:, 2] > np.where(P0[:, 0] >= 0, body.L['ball_l'][2], body.L['ball_r'][2]) - 0.02)
    P[toe, 2] += 0.012 * smoothstep(0.0, 0.06, P0[toe, 2] - np.where(P0[toe, 0] >= 0, body.L['ball_l'][2], body.L['ball_r'][2]) + 0.02)
    N = vnormals(P, I, wid)
    UV = uv_body(B['TEXCOORD_0'])
    part = Part(P, N, UV, J, W, I, reg=0)
    return part, reg, c, wid


def smooth_field(f, I, wid, iters):
    n = wid.max() + 1; fw = np.zeros(n); cnt = np.zeros(n); np.add.at(fw, wid, f); np.add.at(cnt, wid, 1); fw /= np.maximum(cnt, 1)
    M, deg = adjacency(I, wid)
    for _ in range(iters): fw = 0.5 * fw + 0.5 * (M @ fw) / deg
    return fw[wid]


# ---------------------------------------------------------------- глаза и брови
def eyes_part(body, iris=(0.33, 0.2, 0.11)):
    E = body.eyes; P = E['POSITION'].astype(np.float64); C = np.zeros((len(P), 3))
    for sd in (1, -1):
        m = np.sign(P[:, 0]) == sd; cen = P[m].mean(0); cen[2] = P[m][:, 2].min() + (P[m][:, 2].max() - P[m][:, 2].min()) * 0.38
        v = P[m] - cen; v /= np.linalg.norm(v, axis=1, keepdims=True); ang = np.arccos(np.clip(v[:, 2], -1, 1))
        col = np.where((ang < 0.36)[:, None], np.array(iris), np.array([0.9, 0.88, 0.84]))
        col = np.where((ang < 0.2)[:, None], np.array([0.02, 0.02, 0.02]), col)
        col = np.where(((ang > 0.36) & (ang < 0.42))[:, None], np.array(iris) * 0.5, col)
        C[m] = col
    return Part(P, E['NORMAL'], uv_swatch('gloss', len(P)), E['JOINTS_0'], E['WEIGHTS_0'], E['INDICES'], C, reg=2)


def brows_part(body, d, col):
    return Part(d['POSITION'], d['NORMAL'], uv_hair(d['TEXCOORD_0'], 0), d['JOINTS_0'], d['WEIGHTS_0'], d['INDICES'], col, reg=1)


def hair_part(body, name, col, var=0):
    d = load_part(UBC / 'hair' / (name + '.gltf'), body); k = 1 if name in ('Hair_Long', 'Hair_Buns') else 0
    return Part(d['POSITION'], d['NORMAL'], uv_hair(d['TEXCOORD_0'], k), d['JOINTS_0'], d['WEIGHTS_0'], d['INDICES'], col, reg=1, var=var)


# ---------------------------------------------------------------- навески
def head_frame(body):
    """Голова: центр черепа, радиусы (по вершинам тела с весом головы)"""
    B = body.body; P = B['POSITION'].astype(np.float64); W = B['WEIGHTS_0']; J = B['JOINTS_0']; hk = body.idx['Head']
    w = np.where(J == hk, W, 0).sum(1); m = (w > 0.95) & (P[:, 1] > body.L['Head'][1] + 0.04)
    Q = P[m]; top = Q[:, 1].max(); cx = 0.0; cz = (Q[:, 2].max() + Q[:, 2].min()) / 2
    lvl = Q[np.abs(Q[:, 1] - (top - 0.06)) < 0.01]
    rx = np.abs(lvl[:, 0]).max(); rz = (lvl[:, 2].max() - lvl[:, 2].min()) / 2
    return dict(top=top, cx=cx, cz=cz, rx=rx, rz=rz, zf=Q[:, 2].max(), zb=Q[:, 2].min()), Q


def curls(body, bodypart, col, seed=7):
    """Кудри Гегича: шапка-оболочка над скальпом + пара сотен «завитков» (сплюснутые сферы), всё на кости Head."""
    rng = np.random.default_rng(seed); hf, _ = head_frame(body); hk = body.idx['Head']
    B = bodypart; P = B.P; Wh = np.where(B.J == hk, B.W, 0).sum(1)
    yb = body.L['Head'][1]; top = hf['top']
    # скальп: выше линии лба спереди, ниже - сзади и за ушами
    z = P[:, 2]; y = P[:, 1]; front = smoothstep(hf['cz'] - 0.01, hf['zf'], z)
    hairline = top - 0.045 - (1 - front) * 0.075 + 0.0 * front
    scalp = (Wh > 0.9) & (y > hairline) & ~((np.abs(P[:, 0]) > hf['rx'] * 0.86) & (y < top - 0.06) & (z > hf['cz'] - 0.02))
    S = P[scalp]; SN = B.N[scalp]
    parts = []
    # оболочка: точки скальпа, вынесенные наружу, - сферы-«комья» среднего размера
    pts = []; nrm = []
    # пуассон по скальпу: точки не ближе 1,65 см
    cand = rng.permutation(len(S)); chosen = []
    for i in cand:
        if not chosen or np.min(np.linalg.norm(S[chosen] - S[i], axis=1)) > 0.0148: chosen.append(i)
    for i in chosen:
        n = SN[i] / np.linalg.norm(SN[i]); up = smoothstep(top - 0.09, top, S[i][1])
        r = rng.uniform(0.014, 0.021) * (1.0 + 0.25 * up)
        c = S[i] + n * (0.017 + 0.012 * up + rng.uniform(-0.002, 0.004))
        sp, sn, si = prim_sphere(r, 7, 4)
        # сплюснуть вдоль нормали и повернуть случайно
        a = np.cross([0, 1, 0], n); s = np.linalg.norm(a)
        R = np.eye(3)
        if s > 1e-6:
            a /= s; ang = np.arccos(np.clip(n[1], -1, 1)); K = np.array([[0, -a[2], a[1]], [a[2], 0, -a[0]], [-a[1], a[0], 0]]); R = np.eye(3) + np.sin(ang) * K + (1 - np.cos(ang)) * K @ K
        Mloc = np.diag([1.0, 0.72, 1.0]) @ rot_y(rng.uniform(0, 6.28))[:3, :3]
        q = sp @ Mloc.T @ R.T + c; qn = sn @ np.linalg.inv(Mloc).T @ R.T; qn /= np.linalg.norm(qn, axis=1, keepdims=True)
        shade = rng.uniform(0.75, 1.2); cc = np.array(col) * shade
        tint = 0.75 + 0.25 * smoothstep(-0.4, 0.8, sn[:, 1])  # снизу темнее (самозатенение)
        parts.append(rigid(q, qn, hk, cc[None, :] * tint[:, None], 'matte', reg=1, I=si))
    # подложка: скальп, вынесенный на 1,4 см, тёмная
    m = scalp; Psub = B.P[m] + B.N[m] * 0.014
    old = np.where(m)[0]; remap = -np.ones(len(P), np.int64); remap[old] = np.arange(len(old))
    tri = B.I[np.all(m[B.I], axis=1)]; tri = remap[tri]
    parts.append(rigid(Psub, B.N[m], hk, np.array(col) * 0.7, 'satin', reg=1, I=tri))
    print('кудри:', len(chosen), 'завитков')
    return Part.cat(parts)


def collar(body, bodypart, reg, wid, col, gap=0.55):
    """Воротник куртки: по границе выреза (вершины верха, соседние с шеей) поднимается на 4,5 см и отгибается; спереди разрез"""
    P = bodypart.P; L = body.L; n = wid.max() + 1
    regw = np.full(n, -1); regw[wid] = reg; PW = np.zeros((n, 3)); PW[wid] = P
    a = wid[bodypart.I]; e = np.concatenate([a[:, [0, 1]], a[:, [1, 2]], a[:, [2, 0]]])
    bnd = np.unique(np.concatenate([e[(regw[e[:, 0]] == TOP) & (regw[e[:, 1]] == HEADC), 0], e[(regw[e[:, 1]] == TOP) & (regw[e[:, 0]] == HEADC), 1]]))
    Q = PW[bnd]; zc = L['neck_01'][2] + 0.012
    ang = np.arctan2(Q[:, 0], Q[:, 2] - zc); o = np.argsort(ang); ang = ang[o]; Q = Q[o]
    seg = 30; ring = []
    for i in range(seg + 1):
        t = -np.pi + gap / 2 + (2 * np.pi - gap) * i / seg  # a=0 - спереди (разрез)
        t2 = np.arctan2(np.sin(t), np.cos(t))
        ring.append([np.interp(t2, ang, Q[:, k], period=2 * np.pi) for k in range(3)])
    ring = np.array(ring); ang2 = -np.pi + gap / 2 + (2 * np.pi - gap) * np.arange(seg + 1) / seg
    rows = [(-0.004, 0.0), (0.028, 0.004), (0.045, 0.016), (0.046, 0.034), (0.03, 0.046)]  # (подъём, вынос) - стойка и отворот
    Pc = []; Nc = []
    for up, outk in rows:
        for p, t in zip(ring, ang2):
            d = np.array([np.sin(t), 0, np.cos(t)]); Pc.append(p + np.array([0, up, 0]) + d * (0.003 + outk)); Nc.append(d)
    Pc = np.array(Pc); Nc = np.array(Nc); m = seg + 1; I = []
    for r in range(len(rows) - 1):
        for i in range(seg): q = r * m + i; I += [[q, q + m, q + 1], [q + 1, q + m, q + m + 1]]
    I = np.array(I); P2 = Pc - Nc * 0.004
    PP = np.concatenate([Pc, P2]); NN = np.concatenate([Nc, -Nc]); II = np.concatenate([I, I[:, ::-1] + len(Pc)])
    J, W = transfer_skin(PP, bodypart)
    return Part(PP, NN, uv_swatch('matte', len(PP)), J, W, II, np.array(col) * 0.97, reg=2)


def buttons(body, bodypart, reg, hemy, col=(0.72, 0.74, 0.78), n=5):
    P = bodypart.P; L = body.L; out = []
    front = (reg == TOP) & (np.abs(P[:, 0]) < 0.02) & (P[:, 2] > 0)
    ys = np.linspace(hemy + 0.07, L['neck_01'][1] - 0.08, n)
    for y in ys:
        cand = front & (np.abs(P[:, 1] - y) < 0.02)
        if not cand.any(): continue
        k = np.where(cand)[0][np.argmax(P[cand][:, 2])]; p = P[k].copy(); nn = bodypart.N[k] / np.linalg.norm(bodypart.N[k])
        cp, cn, ci = prim_cyl(0.0085, 0.0075, 0.004, 10)
        # ось цилиндра (y) -> нормаль
        a = np.cross([0, 1, 0], nn); s = np.linalg.norm(a); R = np.eye(3)
        if s > 1e-6:
            a /= s; ang = np.arccos(np.clip(nn[1], -1, 1)); K = np.array([[0, -a[2], a[1]], [a[2], 0, -a[0]], [-a[1], a[0], 0]]); R = np.eye(3) + np.sin(ang) * K + (1 - np.cos(ang)) * K @ K
        q = cp @ R.T + p + nn * 0.001; qn = cn @ R.T
        J, W = transfer_skin(q, bodypart)
        out.append(Part(q, qn, uv_swatch('gloss', len(q)), J, W, ci, np.array(col), reg=2))
    return Part.cat(out)


def cop_cap(body):
    """Фуражка: околыш с красным кантом, тулья шире околыша (спереди приподнята), чёрный козырёк, кокарда"""
    hf, _ = head_frame(body); hk = body.idx['Head']; parts = []
    base_y = hf['top'] - 0.075; rx, rz = hf['rx'] * 1.1, (hf['zf'] - hf['zb']) / 2 * 1.07; cz = hf['cz'] + 0.006
    navy = np.array([0.1, 0.13, 0.22]); red = np.array([0.62, 0.06, 0.06])
    def ell(P, N, kx, kz): return P * np.array([kx, 1, kz]), N / np.array([kx, 1, kz])
    def lift(P, base): P[:, 1] += np.clip(P[:, 2] - cz, 0, None) * 0.3 * np.clip((P[:, 1] - base) / 0.03, 0, 1); return P
    p, n, i = prim_cyl(1, 1.02, 0.038, 28, cap=False); p, n = ell(p, n, rx, rz); p += [0, base_y, cz]; parts.append(rigid(p, n, hk, navy, 'satin', I=i))
    p, n, i = prim_cyl(1.03, 1.03, 0.013, 28, cap=False); p, n = ell(p, n, rx, rz); p += [0, base_y + 0.013, cz]; parts.append(rigid(p, n, hk, red, 'satin', I=i))
    p, n, i = prim_cyl(1.02, 1.3, 0.028, 28, cap=False); p, n = ell(p, n, rx, rz); p += [0, base_y + 0.037, cz]; p = lift(p, base_y + 0.037)
    parts.append(rigid(p, n, hk, navy, 'satin', I=i))
    p, n, i = prim_cyl(1.3, 0.0, 0.01, 28, cap=False); p, n = ell(p, n, rx, rz); p += [0, base_y + 0.065, cz]; p[:, 1] += np.clip(p[:, 2] - cz, 0, None) * 0.3
    parts.append(rigid(p, n, hk, navy * 1.15, 'satin', I=i))
    # козырёк
    a = np.linspace(-1.15, 1.15, 14); P = []; I = []
    for t in a:
        for r in (0.99, 1.5): P.append([np.sin(t) * rx * r, base_y + 0.002 - (r - 1) * 0.05, cz + np.cos(t) * rz * r])
    P = np.array(P); N = np.tile([0, 1, 0.4], (len(P), 1))
    for k2 in range(len(a) - 1): q = k2 * 2; I += [[q, q + 2, q + 1], [q + 1, q + 2, q + 3]]
    I = np.array(I); P2 = P - [0, 0.004, 0]
    parts.append(rigid(np.concatenate([P, P2]), np.concatenate([N, -N]), hk, np.array([0.02, 0.02, 0.025]), 'gloss', I=np.concatenate([I, I[:, ::-1] + len(P)])))
    # кокарда
    p, n, i = prim_cyl(0.011, 0.011, 0.004, 10); p, n = xform(p, n, rot_x(np.pi / 2)); p += [0, base_y + 0.024, cz + rz * 1.03 + 0.003]
    parts.append(rigid(p, n, hk, np.array([0.95, 0.72, 0.2]), 'metal', I=i))
    return Part.cat(parts)


def kepka(body, col=(0.04, 0.04, 0.05)):
    """Кепка Васи: низкий купол + короткий козырёк"""
    hf, _ = head_frame(body); hk = body.idx['Head']; parts = []
    base_y = hf['top'] - 0.075; rx, rz = hf['rx'] * 1.09, (hf['zf'] - hf['zb']) / 2 * 1.08; cz = hf['cz'] + 0.004
    p, n, i = prim_sphere(1, 18, 7, top=np.pi / 2); p[:, 1] = p[:, 1] * 0.075 + 0.0; p[:, 0] *= rx; p[:, 2] *= rz; p += [0, base_y, cz]
    n = n / np.array([rx, 0.075, rz]); n /= np.linalg.norm(n, axis=1, keepdims=True)
    parts.append(rigid(p, n, hk, np.array(col), 'matte', I=i))
    a = np.linspace(-1.0, 1.0, 12); P = []; I = []
    for t in a:
        for r in (0.98, 1.6): P.append([np.sin(t) * rx * r, base_y - 0.004 - (r - 1) * 0.02, cz + np.cos(t) * rz * r])
    P = np.array(P); N = np.tile([0, 1, 0.2], (len(P), 1))
    for k2 in range(len(a) - 1): q = k2 * 2; I += [[q, q + 2, q + 1], [q + 1, q + 2, q + 3]]
    I = np.array(I); P2 = P - [0, 0.005, 0]
    parts.append(rigid(np.concatenate([P, P2]), np.concatenate([N, -N]), hk, np.array(col) * 1.4, 'matte', I=np.concatenate([I, I[:, ::-1] + len(P)])))
    p, n, i = prim_sphere(0.008, 6, 3); p += [0, base_y + 0.075, cz]; parts.append(rigid(p, n, hk, np.array(col), 'matte', I=i))
    return Part.cat(parts)


def beanie(body, var, scale=1.0):
    """Шапка прохожего (цвет - у экземпляра, область 3)"""
    hf, _ = head_frame(body); hk = body.idx['Head']
    base_y = hf['top'] - 0.07 * scale; rx, rz = hf['rx'] * 1.1, (hf['zf'] - hf['zb']) / 2 * 1.1; cz = hf['cz']
    p, n, i = prim_sphere(1, 14, 6, top=np.pi * 0.55); p[:, 1] = (p[:, 1] - np.cos(np.pi * 0.55)) * 0.085 / (1 - np.cos(np.pi * 0.55))
    p[:, 0] *= rx; p[:, 2] *= rz; p += [0, base_y, cz]; n = n / np.array([rx, 0.085, rz]); n /= np.linalg.norm(n, axis=1, keepdims=True)
    a = rigid(p, n, hk, np.ones(3), 'matte', reg=3, var=var, I=i)
    p, n, i = prim_cyl(1.02, 1.02, 0.026, 14, cap=False); p[:, 0] *= rx; p[:, 2] *= rz; p += [0, base_y - 0.004, cz]
    b = rigid(p, n, hk, np.ones(3) * 0.85, 'matte', reg=3, var=var, I=i)
    return Part.cat([a, b])


def gun_part(body, var=0):
    """Автомат (короткий, со сложенным прикладом) в правой руке: координаты в связке, кость hand_r.
    Ось ствола - вперёд по +z тела в позе прицеливания задаётся в игре через держатель; здесь - вдоль ладони."""
    hk = body.idx['hand_r']; Hm = body.world[hk]
    metal = np.array([0.08, 0.085, 0.09]); wood = np.array([0.33, 0.17, 0.08]); parts = []
    def put(P, N, I, col, sw='metal'):
        q, qn = xform(P, N, Hm @ GUN_LOCAL); parts.append(rigid(q, qn, hk, col, sw, reg=2, var=var, I=I))
    p, n, i = prim_box(0.045, 0.07, 0.28); put(p + [0, 0.0, 0.05], n, i, metal)              # ствольная коробка
    p, n, i = prim_cyl(0.011, 0.011, 0.2, 8); p, n = xform(p, n, rot_x(np.pi / 2)); put(p + [0, 0.012, 0.19], n, i, metal * 0.7)  # ствол
    p, n, i = prim_box(0.05, 0.035, 0.12); put(p + [0, 0.012, 0.25], n, i, wood, 'satin')    # цевьё
    p, n, i = prim_box(0.035, 0.1, 0.045); p, n = xform(p, n, rot_x(0.35)); put(p + [0, -0.075, 0.12], n, i, metal * 0.8)  # магазин
    p, n, i = prim_box(0.03, 0.08, 0.04); p, n = xform(p, n, rot_x(-0.25)); put(p + [0, -0.06, -0.02], n, i, wood, 'satin')  # рукоять
    p, n, i = prim_box(0.02, 0.02, 0.2); put(p + [0, 0.02, -0.17], n, i, metal * 0.7)          # сложенный приклад
    return Part.cat(parts)


GUN_LOCAL = np.eye(4)  # уточняется после осмотра позы Pistol_Aim (см. ниже)


# ---------------------------------------------------------------- текстуры: растеризация в UV
def rasterize(part_uv, I, attrs, size):
    """Для каждого текселя: номер треугольника и барицентрики -> интерполяция attrs (список массивов на вершинах)"""
    W = H = size; tri = -np.ones((H, W), np.int64); bary = np.zeros((H, W, 3), np.float32)
    uv = part_uv * [W, H]
    for t in range(len(I)):
        a, b, c = uv[I[t]]
        x0 = int(max(0, np.floor(min(a[0], b[0], c[0])))); x1 = int(min(W - 1, np.ceil(max(a[0], b[0], c[0]))))
        y0 = int(max(0, np.floor(min(a[1], b[1], c[1])))); y1 = int(min(H - 1, np.ceil(max(a[1], b[1], c[1]))))
        if x1 < x0 or y1 < y0: continue
        xs, ys = np.meshgrid(np.arange(x0, x1 + 1) + 0.5, np.arange(y0, y1 + 1) + 0.5)
        den = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
        if abs(den) < 1e-12: continue
        l0 = ((b[1] - c[1]) * (xs - c[0]) + (c[0] - b[0]) * (ys - c[1])) / den
        l1 = ((c[1] - a[1]) * (xs - c[0]) + (a[0] - c[0]) * (ys - c[1])) / den
        l2 = 1 - l0 - l1; ins = (l0 >= -1e-4) & (l1 >= -1e-4) & (l2 >= -1e-4)
        yy, xx = np.where(ins); yy += y0; xx += x0
        tri[yy, xx] = t; bary[yy, xx] = np.stack([l0[ins], l1[ins], l2[ins]], -1)
    m = tri >= 0; T = I[tri[m]]; B = bary[m]
    out = [(A[T] * B[..., None]).sum(1) for A in attrs]
    return m, out


def dilate(img, mask, iters=10):
    img = img.copy(); m = mask.copy()
    for _ in range(iters):
        acc = np.zeros_like(img, dtype=np.float64); cnt = np.zeros(m.shape)
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (-1, -1), (1, -1), (-1, 1)):
            sm = np.roll(np.roll(m, dy, 0), dx, 1); si = np.roll(np.roll(img, dy, 0), dx, 1)
            acc += si * sm[..., None]; cnt += sm
        new = (~m) & (cnt > 0); img[new] = (acc[new] / cnt[new][:, None]).astype(img.dtype); m = m | new
    return img


def vnoise(P, freq, seed=0):
    """Значимый 3D-шум 0..1 по позициям (трилинейно по решётке)"""
    q = P * freq + seed * 17.13; i = np.floor(q).astype(np.int64); f = q - i; f = f * f * (3 - 2 * f)
    def h(ii):
        v = (ii[:, 0] * 73856093) ^ (ii[:, 1] * 19349663) ^ (ii[:, 2] * 83492791) ^ (seed * 2654435761)
        v = (v ^ (v >> 13)) * 1274126177; return ((v ^ (v >> 16)) & 0xffff) / 65535.0
    r = 0
    for dx in (0, 1):
        for dy in (0, 1):
            for dz in (0, 1):
                w = (f[:, 0] if dx else 1 - f[:, 0]) * (f[:, 1] if dy else 1 - f[:, 1]) * (f[:, 2] if dz else 1 - f[:, 2])
                r = r + w * h(i + [dx, dy, dz])
    return r


def fbm(P, freq, seed=0, oct=3):
    s = 0; a = 0.5; t = 0
    for k in range(oct): s += a * vnoise(P, freq * 2 ** k, seed + k); t += a; a *= 0.5
    return s / t


def letters_dps(w=240, h=90):
    """«ДПС» блочными буквами (без шрифтов): маска h x w"""
    im = Image.new('L', (w, h), 0); d = ImageDraw.Draw(im); s = w / 13.0; t = s * 0.9
    def R(x0, y0, x1, y1): d.rectangle([x0 * s, y0 * h / 10, x1 * s, y1 * h / 10], fill=255)
    # Д
    d.polygon([(1.0 * s, 8.2 * h / 10), (1.9 * s, 1 * h / 10), (3.9 * s, 1 * h / 10), (3.9 * s, 8.2 * h / 10), (3.1 * s, 8.2 * h / 10), (3.1 * s, 2.3 * h / 10), (2.5 * s, 2.3 * h / 10), (1.9 * s, 8.2 * h / 10)], fill=255)
    R(0.4, 7.2, 4.5, 8.4); R(0.4, 7.2, 1.0, 9.6); R(3.9, 7.2, 4.5, 9.6)
    # П
    R(5.0, 1, 8.2, 2.2); R(5.0, 1, 5.9, 8.4); R(7.3, 1, 8.2, 8.4)
    # С
    R(9.0, 1, 12.4, 2.2); R(9.0, 1, 9.9, 8.4); R(9.0, 7.2, 12.4, 8.4)
    return np.asarray(im) > 127


DPS = letters_dps()


def paint(body, o, c, reg, base_rgb, base_n):
    """Цвет и нормаль/шероховатость текселей тела по правилам наряда. c - Ctx текселей, reg - области текселей.
    base_rgb - кожа из текстуры Quaternius, base_n - её нормаль. Возвращает rgb (0..1), alpha-код, n (rgb 0..1)"""
    P = c.P; y = P[:, 1]; x = P[:, 0]; z = P[:, 2]; n = len(P); kind = o['kind']
    lin = np.where(base_rgb <= 0.04045, base_rgb / 12.92, ((base_rgb + 0.055) / 1.055) ** 2.4) * np.array(o.get('skin', (2.0, 2.35, 2.75)))
    lin = np.clip(lin, 0, 1); rgb = np.where(lin <= 0.0031308, lin * 12.92, 1.055 * lin ** (1 / 2.4) - 0.055)
    nrm = base_n.copy(); rough = np.full(n, 0.6)
    cloth = (reg == TOP) | (reg == BOT) | (reg == SHOE)
    fab = fbm(P, 90, 3, 2)
    crowd = kind == 'crowd'
    top = np.array(o['top']); bot = np.array(o['bot']); shoe = np.array(o['shoe'])
    m = reg == TOP; rgb[m] = top * (0.9 + 0.12 * fab[m])[:, None]; rough[m] = 0.85 if kind != 'track' else 0.5
    m = reg == BOT; rgb[m] = bot * (0.88 + 0.16 * fab[m])[:, None]; rough[m] = 0.9
    m = reg == SHOE; rgb[m] = shoe * (0.95 + 0.05 * fab[m])[:, None]; rough[m] = 0.55
    hemy = c.pel_y + o.get('hem', -0.07); armp = (c.arm > 0.45) | (np.abs(x) > 0.24)
    def line(mask, col, k=1.0):
        rgb[mask] = rgb[mask] * (1 - k) + np.array(col) * k
    def darken(mask, f): rgb[mask] *= f
    tor = (reg == TOP) & ~armp
    # общие швы верха: боковые, плечевые, кокетка; низ верха и манжеты - полосой
    darken((reg == TOP) & ~armp & (y < hemy + 0.04), 0.93)
    darken((reg == TOP) & ~armp & (np.abs(y - (hemy + 0.04)) < 0.003), 0.82)
    cuffz = (reg == TOP) & armp & (c.s > 1 - (o.get('cuff', 0.025) + 0.045) / c.armlen)
    darken(cuffz, 0.92); darken((reg == TOP) & armp & (np.abs(c.s - (1 - (o.get('cuff', 0.025) + 0.045) / c.armlen)) < 0.006), 0.8)
    # низ: швы по бокам и внутри, у джинсов - строчка
    legb = reg == BOT
    outer = legb & (np.abs(c.leg_th) < 0.07) & (c.leg > 0.4); inner = legb & (np.abs(np.abs(c.leg_th) - np.pi) < 0.06) & (c.leg > 0.4)
    darken(outer, 0.8); darken(inner, 0.84)
    hemb = legb & (y < c.foot[:, 1] + o.get('shoe_h', 0.045) + 0.03); darken(hemb, 0.9)
    # пояс
    waist = legb & (y > c.pel_y + 0.02) & (y < c.pel_y + 0.06); darken(waist, 0.9)
    # обувь: подошва, мысок, шнурки
    sh = reg == SHOE; soleh = 0.03 if kind != 'cop' else 0.02
    fx = c.foot[:, 0]; fz = c.foot[:, 2]; bz = c.ball[:, 2]
    sole = sh & (y < soleh)
    lace = sh & (np.abs(x - fx) < 0.02) & (z > fz + 0.03) & (z < bz - 0.01) & (y > 0.06) & (c.N[:, 1] > 0.3)
    if kind == 'gegich':
        # джинсы: «варёнка» спереди на бёдрах и коленях, строчка рыжей ниткой, карманы
        wash = legb & (c.leg_th > 0.4) & (c.leg_th < 2.7)
        k = smoothstep(0.35, 0.7, fbm(P, 9, 11, 2)) * 0.25
        rgb[wash] = rgb[wash] * (1 + k[wash])[:, None] + np.array([0.04, 0.05, 0.07]) * k[wash][:, None]
        knee = legb & (np.abs(y - c.b.L['calf_l'][1]) < 0.06) & (c.leg_th > 0.8) & (c.leg_th < 2.4); rgb[knee] *= 1.08
        st = legb & (np.abs(np.abs(c.leg_th) - 0.11) < 0.018) & (c.leg > 0.4) & ((y * 220).astype(int) % 2 == 0); line(st, (0.78, 0.52, 0.2), 0.7)
        # передние карманы (дугой) и задние (пятиугольник)
        fp = legb & (z > 0) & (np.abs(np.hypot((np.abs(x) - 0.17) / 0.07, (y - (c.pel_y + 0.05)) / 0.08) - 1) < 0.08) & (np.abs(x) < 0.17)
        line(fp, (0.13, 0.2, 0.33), 0.8)
        bp = legb & (z < c.b.L['pelvis'][2] - 0.04) & (np.abs(np.abs(x) - 0.085) < 0.055) & (y > c.pel_y - 0.17) & (y < c.pel_y - 0.03)
        bpe = bp & ((np.abs(np.abs(np.abs(x) - 0.085) - 0.055) < 0.005) | (np.abs(y - (c.pel_y - 0.03)) < 0.004))
        line(bpe, (0.75, 0.5, 0.2), 0.6)
        # куртка: планка с пуговицами, нагрудные карманы с клапанами, шов кокетки сзади
        pl = tor & (z > 0) & (np.abs(x) < 0.013); darken(pl, 0.93)
        darken(tor & (z > 0) & (np.abs(np.abs(x) - 0.014) < 0.002), 0.8)
        for sx in (-1, 1):
            px = sx * 0.095; py = c.neck_y - 0.2
            pk = tor & (z > 0) & (np.abs(x - px) < 0.055) & (y > py - 0.065) & (y < py + 0.06)
            edge = pk & ((np.abs(np.abs(x - px) - 0.055) < 0.004) | (np.abs(y - (py - 0.065)) < 0.004))
            flap = tor & (z > 0) & (np.abs(x - px) < 0.058) & (y > py + 0.035) & (y < py + 0.065)
            darken(flap, 0.9); darken(edge, 0.8); darken(flap & (np.abs(y - (py + 0.035)) < 0.004), 0.78)
        darken(tor & (z < 0) & (np.abs(y - (c.neck_y - 0.11)) < 0.004), 0.82)
        # кроссовки: красная подошва и задник, тёмная шнуровка
        line(sole, (0.82, 0.1, 0.09), 1.0); rough[sole] = 0.5
        heel = sh & (z < fz - 0.035) & (y > 0.04) & (y < 0.1); line(heel, (0.82, 0.1, 0.09), 1.0)
        line(lace, (0.16, 0.16, 0.18), 1.0); line(lace & (((z - fz) * 80).astype(int) % 2 == 0) & (np.abs(x - fx) < 0.02), (0.92, 0.92, 0.92), 1.0)
        stripe = sh & (np.abs(y - 0.05) < 0.006) & (np.abs(x - fx) > 0.03); line(stripe, (0.82, 0.1, 0.09), 1.0)
    elif kind == 'cop':
        # красный кант на брюках
        line(legb & (np.abs(c.leg_th) < 0.03) & (c.leg > 0.4), (0.62, 0.07, 0.07), 1.0)
        # жилет: лайм с двумя серебристыми полосами, сзади ДПС
        vest = (reg == TOP) & (c.arm < 0.35) & (np.abs(x) < 0.2) & (y > c.pel_y + 0.0) & (y < c.neck_y - 0.03)
        vest &= ~((np.abs(x) > 0.13) & (y > c.neck_y - 0.17))  # проймы
        line(vest, (0.72, 0.95, 0.12), 1.0); rgb[vest] *= (0.93 + 0.08 * fab[vest])[:, None]; rough[vest] = 0.7
        for yy in (c.pel_y + 0.1, c.pel_y + 0.24):
            st = vest & (np.abs(y - yy) < 0.025); line(st, (0.82, 0.84, 0.86), 1.0); rough[st] = 0.3
        # надпись ДПС на спине
        back = vest & (z < 0) & (np.abs(x) < 0.11) & (y > c.pel_y + 0.29) & (y < c.pel_y + 0.36)
        u = ((x[back] + 0.11) / 0.22 * (DPS.shape[1] - 1)).astype(int); v = ((c.pel_y + 0.36 - y[back]) / 0.07 * (DPS.shape[0] - 1)).astype(int)
        hit = np.zeros(n, bool); hit[np.where(back)[0][DPS[np.clip(v, 0, DPS.shape[0] - 1), (DPS.shape[1] - 1) - np.clip(u, 0, DPS.shape[1] - 1)]]] = True
        line(hit, (0.08, 0.12, 0.35), 1.0)
        # молния жилета и пуговицы кителя
        darken(vest & (z > 0) & (np.abs(x) < 0.006), 0.75)
        # погоны
        ep = (reg == TOP) & armp & (c.s < 0.18) & (c.s > 0.02) & (np.abs(c.arm_phi) < 0.5); line(ep, (0.12, 0.15, 0.24), 1.0)
        # ботинки: чёрная кожа, подошва
        rough[sh] = 0.35; line(sole, (0.02, 0.02, 0.02), 1.0); rough[sole] = 0.8
    elif kind == 'track':
        # три белые полосы по рукавам (сверху) и штанинам (снаружи); молния; резинки
        sl = (reg == TOP) & armp & (c.s > 0.05)
        for ctr in (-0.3, 0.0, 0.3): line(sl & (np.abs(c.arm_phi - ctr) < 0.085), (0.95, 0.95, 0.95), 1.0)
        for ctr in (-0.24, 0.0, 0.24): line(legb & (c.leg > 0.4) & (np.abs(c.leg_th - ctr) < 0.065) & (y > c.foot[:, 1] + 0.09), (0.95, 0.95, 0.95), 1.0)
        line(tor & (z > 0) & (np.abs(x) < 0.005), (0.85, 0.85, 0.85), 1.0)
        darken(tor & (y < hemy + 0.035), 0.82); darken(cuffz, 0.85)
        line(sole, (0.75, 0.75, 0.75), 1.0); line(lace, (0.2, 0.2, 0.22), 1.0)
    else:
        # прохожие: светлые ткани; детали - тени (их не перекрасит цвет экземпляра)
        darken(tor & (z > 0) & (np.abs(x) < 0.005), 0.75)       # молния
        for sx in (-1, 1):
            pk = tor & (z > 0) & (np.abs(np.abs(x - sx * 0.1) - 0.045) < 0.003) & (y > hemy + 0.06) & (y < hemy + 0.18)
            darken(pk, 0.78)
        darken(sole, 1.0); line(sole, (0.97, 0.97, 0.97), 0.85); line(lace, (0.55, 0.55, 0.55), 0.8)
    # ткань: нормаль почти плоская с мелким рельефом
    fn = np.stack([fbm(P, 260, 5, 2) - 0.5, fbm(P, 260, 9, 2) - 0.5], -1) * 0.25
    nrm[cloth, 0] = 0.5 + fn[cloth, 0] * 0.5; nrm[cloth, 1] = 0.5 + fn[cloth, 1] * 0.5
    rough[~cloth] = 0.55
    code = np.zeros(n); code[reg == TOP] = 0.25; code[reg == BOT] = 0.5; code[reg == SHOE] = 0.75; code[reg == HEADC] = 1.0
    if kind == 'crowd':
        # «балаклава» - вся голова и шея, кроме полосы глаз
        eye_y = c.b.L['Head'][1] + (0.105 if c.b.sex == 'm' else 0.1)
        eyes = (reg == HEADC) & (z > c.b.L['Head'][2] + 0.03) & (np.abs(y - eye_y) < 0.022) & (np.abs(x) < 0.075)
        code[eyes] = 0.0
    return np.clip(rgb, 0, 1), code, nrm, rough


def bake_body_textures(body, o, part_uv0, I):
    """Атлас тела (кожа+одежда) в размере TEX: rgb, код области, нормаль, шероховатость; полоса справа - волосы и образцы"""
    S = TEX; B = body.body
    P0 = B['POSITION'].astype(np.float64); W = B['WEIGHTS_0'].astype(np.float64); W /= W.sum(1, keepdims=True)
    G = membership(body, B['JOINTS_0'], W)
    mask, (P, N, Gt) = rasterize(part_uv0, I, [P0, B['NORMAL'].astype(np.float64), G], S)
    c = Ctx(body, P, N, Gt); reg = regions(c, o)
    skin_png = 'T_Superhero_Male_Ligh.png' if body.sex == 'm' else 'T_Superhero_Female_Light_BaseColor.png'
    nrm_png = 'T_Superhero_Male_Normal.png' if body.sex == 'm' else 'T_Superhero_Female_Normal.png'
    sk = np.asarray(Image.open(UBC / skin_png).convert('RGB').resize((S, S), Image.LANCZOS)).astype(np.float64) / 255
    nm = np.asarray(Image.open(UBC / nrm_png).convert('RGB').resize((S, S), Image.LANCZOS)).astype(np.float64) / 255
    base = sk[mask]; nbase = nm[mask]
    rgb, code, nrm, rough = paint(body, o, c, reg, base, nbase)
    A = np.zeros((S, S, 3)); A[mask] = rgb; A = dilate(A, mask, 12)
    Cd = np.zeros((S, S, 1)); Cd[mask, 0] = code; Cd = dilate(Cd, mask, 12)
    Nm = np.zeros((S, S, 3)); Nm[mask] = np.c_[nrm[:, :2], rough]; Nm = dilate(Nm, mask, 12)
    Nm[~mask] = Nm[~mask]  # поля за пределами развёртки
    return A, Cd[..., 0], Nm


def atlas(body_rgb, body_code, body_nrm, crowd):
    """Собрать атлас S x S: тело (сжатое по u до 3/4), полоса: пряди 1 и 2, образцы. Код области - отдельно (L)."""
    S = TEX; bw = int(S * BODY_U); sw = S - bw
    def to_img(a): return Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8))
    A = Image.new('RGB', (S, S), (255, 255, 255)); Nn = Image.new('RGB', (S, S), (128, 128, 220)); C = Image.new('L', (S, S), 0)
    A.paste(to_img(body_rgb).resize((bw, S), Image.LANCZOS), (0, 0))
    C.paste(Image.fromarray((np.clip(body_code, 0, 1) * 255).astype(np.uint8)).resize((bw, S), Image.NEAREST), (0, 0))
    Nn.paste(to_img(body_nrm).resize((bw, S), Image.LANCZOS), (0, 0))
    A.code = C
    for k, nm in enumerate(('T_Hair_1', 'T_Hair_2')):
        h = Image.open(UBC / (nm + '_BaseColor.png')).convert('L').resize((sw, sw), Image.LANCZOS)
        hv = np.asarray(h).astype(np.float64); hv = np.clip((hv - hv.mean()) * 1.3 + 200, 0, 255)  # серые пряди к светлому, цвет даёт тон
        A.paste(Image.fromarray(np.dstack([hv, hv, hv]).astype(np.uint8), 'RGB'), (bw, k * sw))
        hn = np.asarray(Image.open(UBC / 'ngl' / (nm + '_Normal.png')).convert('RGB').resize((sw, sw), Image.LANCZOS)).astype(np.float64)
        hn[..., 2] = 0.5 * 255; Nn.paste(Image.fromarray(hn.astype(np.uint8)), (bw, k * sw))
    # образцы: белые, шероховатость в B нормали
    cell = sw // 4
    for name, (k, r) in SW_ROUGH.items():
        x0 = bw + (k % 4) * cell; y0 = S // 2 + (k // 4) * cell
        A.paste((255, 255, 255), (x0, y0, x0 + cell, y0 + cell)); Nn.paste((128, 128, int(r * 255)), (x0, y0, x0 + cell, y0 + cell))
    return A, Nn


# ---------------------------------------------------------------- анимации
CLIPS = {
    # имя в игре: (файл, клип в UAL, кадров в секунду, петля)
    'idle': ('UAL1', 'Idle_Loop', 20, 1), 'look': ('UAL1', 'Idle_LookAround_Loop', 20, 1), 'talk': ('UAL1', 'Idle_Talking_Loop', 20, 1),
    'phone': ('UAL2', 'Idle_TalkingPhone_Loop', 20, 1), 'arms': ('UAL2', 'Idle_FoldArms_Loop', 15, 1),
    'walk': ('UAL1', 'Walk_Loop', 30, 1), 'jog': ('UAL1', 'Jog_Fwd_Loop', 30, 1),
    'jogb': ('UAL1', 'Jog_Bwd_Loop', 30, 1), 'jogl': ('UAL1', 'Jog_Left_Loop', 30, 1), 'jogr': ('UAL1', 'Jog_Right_Loop', 30, 1),
    'sprint': ('UAL1', 'Sprint_Loop', 30, 1),
    'aim': ('UAL1', 'Pistol_Idle_Loop', 20, 1), 'aimu': ('UAL1', 'Pistol_Aim_Up', 30, 0), 'aimn': ('UAL1', 'Pistol_Aim_Neutral', 30, 0),
    'aimd': ('UAL1', 'Pistol_Aim_Down', 30, 0), 'shoot': ('UAL1', 'Pistol_Shoot', 30, 0), 'reload': ('UAL1', 'Pistol_Reload', 30, 0),
    'sitin': ('UAL1', 'Sitting_Enter', 30, 0), 'sitout': ('UAL1', 'Sitting_Exit', 30, 0), 'drive': ('UAL1', 'Driving_Loop', 15, 1),
    'knock': ('UAL2', 'Hit_Knockback', 30, 0), 'airfall': ('UAL2', 'LiftAir_Fall_Air_Loop', 20, 1), 'impact': ('UAL2', 'LiftAir_Fall_Impact', 30, 0),
    'death': ('UAL1', 'Death01', 30, 0), 'getup': ('UAL2', 'LayToIdle', 30, 0), 'kipup': ('UAL2', 'KipUp', 30, 0),
    'hit': ('UAL1', 'Hit_Chest', 30, 0), 'cheer': ('UAL1', 'Celebration', 20, 0), 'flip': ('UAL1', 'BackFlip', 30, 0),
    'no': ('UAL2', 'Idle_No_Loop', 20, 1), 'scared': ('UAL2', 'Surprise', 20, 0),
    'dance': ('UAL1', 'Dance_Loop', 30, 1), 'throw': ('UAL2', 'OverhandThrow', 30, 0),
    # песочница (этап 8): ближний бой, прыжок, укрытие, перезарядка винтовки
    'jab': ('UAL1', 'Punch_Jab', 30, 0), 'cross': ('UAL1', 'Punch_Cross', 30, 0), 'hook': ('UAL2', 'Melee_Hook', 30, 0),
    'kick': ('UAL1', 'Kick', 30, 0), 'upper': ('UAL2', 'Melee_Uppercut', 30, 0),
    'guard': ('UAL1', 'PunchKick_Enter', 30, 0),  # этап 9: стойка от первого лица
    'slashA': ('UAL2', 'Sword_Regular_A', 30, 0), 'slashB': ('UAL2', 'Sword_Regular_B', 30, 0), 'slashH': ('UAL1', 'Sword_Attack', 30, 0),
    'jumpS': ('UAL1', 'Jump_Start', 30, 0), 'jumpL': ('UAL1', 'Jump_Loop', 20, 1), 'land': ('UAL1', 'Jump_Land', 30, 0),
    'roll': ('UAL1', 'Roll', 30, 0), 'crouch': ('UAL1', 'Crouch_Idle_Loop', 15, 1), 'hithead': ('UAL1', 'Hit_Head', 30, 0),
    'death2': ('UAL1', 'Death02', 30, 0),
}


def sample_track(times, vals, ts, quat):
    i = np.clip(np.searchsorted(times, ts, side='right') - 1, 0, len(times) - 1); j = np.minimum(i + 1, len(times) - 1)
    den = np.where(times[j] > times[i], times[j] - times[i], 1); f = np.clip((ts - times[i]) / den, 0, 1)[:, None]
    a = vals[i]; b = vals[j]
    if quat:
        d = np.sum(a * b, 1); b = np.where((d < 0)[:, None], -b, b); r = a * (1 - f) + b * f; return r / np.linalg.norm(r, axis=1, keepdims=True)
    return a * (1 - f) + b * f


def build_clips(male):
    files = {k: GLTF(UAL / (k + '.glb')) for k in ('UAL1', 'UAL2')}
    anims = {k: g.animations() for k, g in files.items()}
    ualrest = {}
    g = files['UAL1']; J, _ = g.skin(); names = [g.nodes[i]['name'] for i in J]
    assert names == male.names, 'скелет UAL отличается от тела'
    for i in J: ualrest[g.nodes[i]['name']] = g.trs(i)
    out = []; qb = []; tb = []; qo = 0; to = 0
    for key, (fk, cname, fps, loop) in CLIPS.items():
        ch = anims[fk][cname]; dur = max(c[2][-1] for c in ch)
        nf = max(2, int(round(dur * fps)) + 1); ts = np.linspace(0, dur, nf)
        rot = np.zeros((65, nf, 4)); rot[..., 3] = 1; tra = None
        for node, path, t, v in ch:
            if node not in male.idx: continue
            b = male.idx[node]
            if path == 'rotation': rot[b] = sample_track(t, v, ts, True)
            elif path == 'translation' and node == 'pelvis': tra = sample_track(t, v, ts, False) - ualrest['pelvis'][0]
        tracks = []
        for b in range(65):
            q = rot[b].copy()
            for k in range(1, nf):
                if np.dot(q[k], q[k - 1]) < 0: q[k] = -q[k]
            fing = male.names[b].startswith(('index', 'middle', 'pinky', 'ring', 'thumb'))
            const = np.max(np.abs(q - q[0])) < (0.012 if fing else 0.0015)
            qq = q[:1] if const else q
            tracks.append([b, len(qq), qo]); qb.append(np.round(qq * 32767).astype(np.int16)); qo += len(qq)
        trk = None
        if tra is not None:
            const = np.max(np.abs(tra - tra[0])) < 1e-4
            tt = tra[:1] if const else tra
            trk = [len(tt), to]; tb.append(tt.astype(np.float32)); to += len(tt)
        out.append(dict(name=key, src=cname, fps=fps, n=nf, loop=loop, ro=tracks[0][2], rc=[t[1] for t in tracks], pel=trk))
        print('клип', key, cname, '%.2f с' % dur, nf, 'кадров, подвижных костей', sum(1 for t in tracks if t[1] > 1))
    bufs = (np.concatenate(qb), np.concatenate(tb))
    return out, bufs


# ---------------------------------------------------------------- упрощение (LOD прохожих)
def simplify(part, ratio, err=0.05):
    pos = part.P.astype(np.float32); idx = part.I.astype(np.uint32).ravel()
    k = len(list(TMP.glob('s*_pos.bin')))
    (TMP / f's{k}_pos.bin').write_bytes(pos.tobytes()); (TMP / f's{k}_idx.bin').write_bytes(idx.tobytes())
    job = {'items': [{'pos': f's{k}_pos.bin', 'idx': f's{k}_idx.bin', 'target': int(len(idx) * ratio), 'err': err, 'out': f's{k}_out.bin'}]}
    (TMP / f's{k}.json').write_text(json.dumps(job))
    subprocess.run(['node', str(HERE / 'meshopt.mjs'), 'simplify', str(TMP / f's{k}.json')], check=True)
    I = np.frombuffer((TMP / f's{k}_out.bin').read_bytes(), np.uint32).reshape(-1, 3).astype(np.int64)
    used = np.unique(I); remap = -np.ones(len(part.P), np.int64); remap[used] = np.arange(len(used))
    q = Part(part.P[used], part.N[used], part.UV[used], part.J[used], part.W[used], remap[I], part.C[used])
    q.REG = part.REG[used]; q.VAR = part.VAR[used]
    return q


# ---------------------------------------------------------------- порядок для кэша и сжатия
def reorder(I, n):
    """-> (order: новые вершины по старым номерам, новые индексы)"""
    k = len(list(TMP.glob('r*.json')))
    (TMP / f'r{k}_in.bin').write_bytes(I.astype(np.uint32).ravel().tobytes())
    (TMP / f'r{k}.json').write_text(json.dumps({'items': [{'idx': f'r{k}_in.bin', 'n': int(n), 'out': f'r{k}'}]}))
    subprocess.run(['node', str(HERE / 'meshopt.mjs'), 'reorder', str(TMP / f'r{k}.json')], check=True, stdout=subprocess.DEVNULL)
    remap = np.frombuffer((TMP / f'r{k}_remap.bin').read_bytes(), np.uint32).astype(np.int64)
    I2 = np.frombuffer((TMP / f'r{k}_idx.bin').read_bytes(), np.uint32).astype(np.int64).reshape(-1, 3)
    used = remap != 0xFFFFFFFF; order = np.zeros(used.sum(), np.int64); order[remap[used]] = np.where(used)[0]
    return order, I2


# ---------------------------------------------------------------- упаковка
class Packer:
    def __init__(self): self.buffers = []
    def add(self, arr, m='v'):
        arr = np.ascontiguousarray(arr); k = len(self.buffers); fn = f'b{k}.bin'; (TMP / fn).write_bytes(arr.tobytes())
        if arr.ndim == 1: c, s = arr.shape[0], arr.dtype.itemsize
        else: c, s = arr.shape[0], arr.dtype.itemsize * int(np.prod(arr.shape[1:]))
        if m == 'v' and s % 4: raise ValueError('шаг вершин кратен 4')
        self.buffers.append(dict(file=fn, c=int(c), s=int(s), m=m)); return k


def pack_body(pk, b):
    B = b.body; o, I2 = reorder(B['INDICES'], len(B['POSITION'])); b.order = o
    n = len(o); W = B['WEIGHTS_0'][o].astype(np.float64); W /= W.sum(1, keepdims=True)
    wq = np.round(W * 255).astype(np.int32); wq[:, 0] += 255 - wq.sum(1)
    skin = np.zeros((n, 8), np.uint8); skin[:, :4] = B['JOINTS_0'][o]; skin[:, 4:] = wq.clip(0, 255)
    uv = np.round(np.clip(uv_body(B['TEXCOORD_0'][o]), 0, 1) * 65535).astype(np.uint16)
    return dict(n=n, ni=I2.size, uv=pk.add(uv), skin=pk.add(skin), idx=pk.add(I2.astype(np.uint32).ravel(), 'i'))


def pack_pn(pk, P, N):
    n = len(P); lo = P.min(0); hi = P.max(0); scl = np.maximum(hi - lo, 1e-6)
    pos = np.zeros((n, 4), np.int16); pos[:, :3] = np.round((P - lo) / scl * 65535 - 32768).astype(np.int32).clip(-32768, 32767)
    Nn = N / (np.linalg.norm(N, axis=1, keepdims=True) + 1e-12); nrm = np.zeros((n, 4), np.int8); nrm[:, :3] = np.round(Nn * 127).astype(np.int8)
    return dict(lo=lo.tolist(), sc=scl.tolist(), pos=pk.add(pos), nrm=pk.add(nrm))


def pack_mesh(pk, part, sex):
    o, I2 = reorder(part.I, len(part.P)); q = Part(part.P[o], part.N[o], part.UV[o], part.J[o], part.W[o], I2, part.C[o])
    q.REG = part.REG[o]; q.VAR = part.VAR[o]; part = q
    n = len(part.P); P = part.P
    lo = P.min(0); hi = P.max(0); scl = np.maximum(hi - lo, 1e-6)
    pos = np.zeros((n, 4), np.int16); pos[:, :3] = np.round((P - lo) / scl * 65535 - 32768).astype(np.int32).clip(-32768, 32767)
    Nn = part.N / (np.linalg.norm(part.N, axis=1, keepdims=True) + 1e-12); nrm = np.zeros((n, 4), np.int8); nrm[:, :3] = np.round(Nn * 127).astype(np.int8)
    uv = np.round(np.clip(part.UV, 0, 1) * 65535).astype(np.uint16)
    W = part.W / part.W.sum(1, keepdims=True); wq = np.round(W * 255).astype(np.int32)
    wq[:, 0] += 255 - wq.sum(1)  # сумма ровно 255
    skin = np.zeros((n, 8), np.uint8); skin[:, :4] = part.J; skin[:, 4:] = wq.clip(0, 255)
    C = np.clip(part.C, 0, 1); C = np.where(C <= 0.04045, C / 12.92, ((C + 0.055) / 1.055) ** 2.4)  # цвет вершин - линейный
    col = np.zeros((n, 4), np.uint8); col[:, :3] = np.round(C * 255)
    var = part.VAR.astype(np.uint8)
    col4 = col.copy(); col4[:, 3] = (part.REG.astype(np.int32) & 15) | (np.minimum(part.VAR, 15).astype(np.int32) << 4)
    I = part.I.astype(np.uint32).ravel()
    return dict(sex=sex, n=n, ni=len(I), lo=lo.tolist(), sc=scl.tolist(), pos=pk.add(pos), nrm=pk.add(nrm), uv=pk.add(uv), skin=pk.add(skin), col=pk.add(col4), idx=pk.add(I, 'i'))


def save_webp(img, name, sizes=((1024, '1k'), (512, '512')), q=86):
    for s, tag in sizes:
        im = img if img.size[0] == s else img.resize((s, s), Image.LANCZOS)
        im.save(OUT / f'{name}{tag}.webp', 'WEBP', quality=q, method=6, exact=True)


# ---------------------------------------------------------------- этап 9: модели Mixamo на нашем скелете (mixamo.py)
# Soldier - игрок, боты-игроки, ППС и ОМОН; Xbot - гопники, бандиты, мужчины-прохожие; Michelle - женщины-прохожие.
# Файлы - из примеров three.js (examples/models/gltf), персонажи Mixamo (Adobe): без лицензионных отчислений в проектах.
MIXES = {
    'sol': dict(file='Soldier.glb', body='m', h=1.80, regions={'Vanguard_VisorMat': 1}, hero=True, crowd=(0.4, 0.14), gun=True),
    'xb': dict(file='Xbot.glb', body='m', h=1.78, regions={'Beta_Joints_MAT': 1}, colors={'Beta_Joints_MAT': (0.16, 0.16, 0.17)}, hero=False, crowd=(0.1, 0.04), gun=True),
    'mi': dict(file='Michelle.glb', body='f', h=1.66, hero=True, crowd=(0.22, 0.07), gun=False),
}


def mix_textures(m, key):
    """альбедо (sRGB) и карта «RG нормаль + B шероховатость» в формате игры; у Xbot текстур нет - белая и ровная"""
    from mixamo import image
    j, bn = m.j, m.bn; mats = j.get('materials', [])
    mat = next((q for q in mats if 'baseColorTexture' in q.get('pbrMetallicRoughness', {})), None)
    if mat is None:
        A = Image.new('RGB', (64, 64), (255, 255, 255)); Nn = Image.new('RGB', (64, 64), (128, 128, 140))
        A.save(OUT / f'{key}_a.webp', 'WEBP', quality=90); Nn.save(OUT / f'{key}_n.webp', 'WEBP', lossless=True); return
    tex = j['textures']; src = lambda ti: tex[ti]['source']
    A = image(j, bn, src(mat['pbrMetallicRoughness']['baseColorTexture']['index']))
    sz = A.size[0]
    nrm = np.asarray(image(j, bn, src(mat['normalTexture']['index'])).resize((sz, sz), Image.LANCZOS), np.float64)
    if 'metallicRoughnessTexture' in mat['pbrMetallicRoughness']:
        rough = np.asarray(image(j, bn, src(mat['pbrMetallicRoughness']['metallicRoughnessTexture']['index'])).resize((sz, sz), Image.LANCZOS), np.float64)[..., 1] / 255
        print('  шероховатость', key, 'средняя %.2f' % rough.mean())
    else:  # у Soldier карты нет: ткань и пластик - по яркости альбедо (тёмное - матовее), без бликов «пластика»
        lum = np.asarray(A.convert('L'), np.float64) / 255; rough = np.clip(0.82 - lum * 0.28, 0.45, 0.9)
    out = np.zeros((sz, sz, 3), np.uint8)
    out[..., 0] = nrm[..., 0].astype(np.uint8); out[..., 1] = (255 - nrm[..., 1]).astype(np.uint8)  # derivative TBN в three: y наоборот (как GLTFLoader)
    out[..., 2] = np.round(np.clip(rough, 0.05, 1) * 255).astype(np.uint8)
    Nn = Image.fromarray(out)
    for img, nm, q in ((A, 'a', 88), (Nn, 'n', 92)):
        for s_, tag in ((1024, '1k'), (512, '512')):
            im = img if img.size[0] == s_ else img.resize((s_, s_), Image.LANCZOS)
            im.save(OUT / f'{key}_{nm}{tag}.webp', 'WEBP', quality=q, method=6, exact=True)


def build_mixamo(pk, header, bodies):
    import sys as _s; _s.path.insert(0, str(HERE)); from mixamo import Mix
    for key, o in MIXES.items():
        m = Mix(SRC / 'mixamo' / o['file'], bodies[o['body']], o['h'], o.get('regions'), o.get('colors'))
        header['skel'][key] = dict(names=m.skel['names'], parent=m.skel['parent'], t=m.skel['t'], r=m.skel['r'],
                                   ibm=pk.add(m.ibm.transpose(0, 2, 1).astype(np.float32).reshape(-1, 16), 'r'))
        part = Part(m.P, m.N, np.clip(m.UV, 0, 1), m.J, m.W, m.I, m.C, m.REG, 0)
        parts = [part]
        gun = gun_part(m, var=15) if o['gun'] else None  # автомат в руке у вооружённых (в толпе)
        if o['hero']: header['meshes'][key] = pack_mesh(pk, part, key); print('  герой', key, len(part.P), 'вершин', len(part.I), 'треугольников')
        for lod, ratio in enumerate(o['crowd']):
            L = [simplify(part, ratio, 0.01 if lod == 0 else 0.03)]
            if gun is not None: L.append(gun if lod == 0 else simplify(gun, 0.5))
            q = Part.cat(L); header['meshes'][f'{key}{lod}'] = pack_mesh(pk, q, key)
            print('  толпа', key, 'LOD', lod, len(q.P), 'вершин', len(q.I), 'треугольников')
        mix_textures(m, key)
        header.setdefault('mix', {})[key] = dict(h=float(m.height))


# ---------------------------------------------------------------- сборка
def main():
    bodies = {'m': Body('m'), 'f': Body('f')}
    pk = Packer(); header = {'skel': {}, 'bodies': {}, 'meshes': {}, 'clips': [], 'atlas': {'bodyU': BODY_U}}
    for sx, b in bodies.items():
        header['bodies'][sx] = pack_body(pk, b)
        header['skel'][sx] = dict(names=b.names, parent=b.parent, t=[r[0].tolist() for r in b.rest], r=[r[1].tolist() for r in b.rest],
                                  ibm=pk.add(b.ibm.transpose(0, 2, 1).astype(np.float32).reshape(-1, 16), 'r'))
    global GUN_LOCAL
    # автомат в правой руке: ось кисти hand_r в Т-позе - вдоль -x; ствол - вдоль ладони вперёд (+z тела)
    # автомат в правой руке. Оси кисти hand_r в связке: x - тыльная сторона, y - к пальцам, z - к большому пальцу.
    # Ствол (z автомата) - вдоль пальцев, верх (y) - к большому пальцу, рукоять - в ладони.
    GUN_LOCAL = np.array([[-1, 0, 0, -0.02], [0, 0, 1, 0.02], [0, 1, 0, 0.042], [0, 0, 0, 1]], float)
    header['muzzle'] = (GUN_LOCAL @ np.array([0, 0.012, 0.39, 1]))[:3].round(4).tolist()
    build_mixamo(pk, header, bodies)  # этап 9: люди - модели Mixamo; наряды Quaternius ниже больше не собираются
    for oid, o in (OUTFITS.items() if '--quaternius' in sys.argv else []):
        b = bodies[o['sex']]; part, reg, c, wid = dress(b, o)
        parts = [part]
        if o['kind'] != 'crowd':
            parts.append(eyes_part(b))
            brow = load_part(UBC / 'hair' / ('Eyebrows_Regular.gltf' if b.sex == 'm' else 'Eyebrows_Female.gltf'), b)
            parts.append(brows_part(b, brow, np.array(o['brows'])))
            if o['hairstyle'] == 'curls': parts.append(curls(b, part, o['hair']))
            elif o['hairstyle']: parts.append(hair_part(b, o['hairstyle'], np.array(o['hair'])))
            if o['kind'] == 'jacket':
                parts.append(collar(b, part, reg, wid, o['top'])); parts.append(buttons(b, part, reg, c.pel_y + o['hem']))
            if o['kind'] == 'cop': parts.append(cop_cap(b))
            if o['kind'] == 'track': parts.append(kepka(b))
            parts.append(gun_part(b, var=15))
            extra = Part.cat(parts[1:])
            header['meshes'][oid] = dict(sex=b.sex, body=pack_pn(pk, part.P[b.order], part.N[b.order]), extra=pack_mesh(pk, extra, b.sex))
            print('наряд', oid, len(part.P) + len(extra.P), 'вершин', len(part.I) + len(extra.I), 'треугольников')
        else:
            # прохожие: варианты причёсок (var 1..), шапка, автомат (var 15 - только у бандитов)
            parts.append(eyes_part(b, iris=(0.25, 0.17, 0.1)))
            brow = load_part(UBC / 'hair' / ('Eyebrows_Regular.gltf' if b.sex == 'm' else 'Eyebrows_Female.gltf'), b)
            parts.append(brows_part(b, brow, np.ones(3)))
            styles = ['Hair_SimpleParted', 'Hair_Buzzed', 'Hair_Beard'] if b.sex == 'm' else ['Hair_Long', 'Hair_Buns', 'Hair_BuzzedFemale']
            hp = [hair_part(b, s, np.ones(3), var=k + 1) for k, s in enumerate(styles)]
            if b.sex == 'm':  # борода - вместе с короткой стрижкой
                bz = hair_part(b, 'Hair_Buzzed', np.ones(3), var=3); hp[2] = Part.cat([hp[2], bz])
            hats = [beanie(b, len(styles) + 1)]
            gun = gun_part(b, var=15) if b.sex == 'm' else None
            lods = []
            for lod, (rb, rh, re) in enumerate(((0.24, 0.45 if b.sex == 'm' else 0.28, 0.4), (0.065, 0.16 if b.sex == 'm' else 0.1, 0.0))):
                L = [simplify(part, rb, 0.02 if lod == 0 else 0.05)]
                if re: L.append(simplify(parts[1], re)); L.append(simplify(parts[2], 0.5))
                L += [simplify(h, rh) for h in hp] + [simplify(h, 0.6 if lod == 0 else 0.3) for h in hats]
                if gun is not None: L.append(gun if lod == 0 else simplify(gun, 0.5))
                q = Part.cat(L); header['meshes'][f'{oid}{lod}'] = pack_mesh(pk, q, b.sex)
                print('прохожие', oid, 'LOD', lod, len(q.P), 'вершин', len(q.I), 'треугольников')
            header['meshes'][f'{oid}0']['vars'] = len(styles) + 1
        # текстуры наряда
        rgb, code, nrm = bake_body_textures(b, o, b.body['TEXCOORD_0'].astype(np.float64), b.body['INDICES'].astype(np.int64))
        A, Nn = atlas(rgb, code, nrm, o['kind'] == 'crowd')
        save_webp(A, f'{oid}_a', q=88 if o['kind'] == 'crowd' else 86)
        if o['kind'] == 'crowd':  # код области - отдельной серой картой без потерь (альфа теряет цвет при загрузке)
            R = A.code.resize((512, 512), Image.NEAREST)
            R.save(OUT / f'{oid}_r.webp', 'WEBP', lossless=True, quality=100, method=6)
        if oid in ('gegich', 'crowd_f'): save_webp(Nn, f'body_{b.sex}_n', q=90)
    clips, (qbuf, tbuf) = build_clips(bodies['m'])
    header['clips'] = clips
    header['rotBuf'] = pk.add(qbuf); header['pelBuf'] = pk.add(tbuf)
    man = {'header': header, 'buffers': pk.buffers}
    (TMP / 'manifest.json').write_text(json.dumps(man))
    subprocess.run(['node', str(HERE / 'meshopt.mjs'), 'pack', str(TMP / 'manifest.json'), str(OUT / 'kit.bin')], check=True)
    print('готово:', OUT)


if __name__ == '__main__':
    main()
