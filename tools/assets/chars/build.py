"""Скелет и анимации людей (этап 4; с этапа 9.2 - без сеток): Quaternius Universal Base Characters (только скелет и поза
покоя) + Universal Animation Library 1 и 2 (клипы). Всё CC0.

  python3 -I tools/assets/chars/build.py <src> game/src/assets/chars
    <src>/ubc/  Superhero_Male/Female_FullBody.gltf + .bin (из них - скелет 65 костей UE и поза покоя)
    <src>/ual/  UAL1.glb, UAL2.glb (Universal Animation Library 1 и 2)
  Нужен node с пакетом meshoptimizer: cd tools/assets/chars && npm ci

Выход: kit.bin (JSON + буферы, сжатые meshopt): скелеты m/f, клипы (повороты int16, неподвижные кости - одним ключом,
таз - смещение от позы покоя UAL), точка дула. Самих людей (сетки, текстуры) здесь нет - это настоящие модели
Microsoft Rocketbox, пересаженные на этот скелет: tools/assets/people/rocketbox.py -> game/public/people/v1/*.glb.
"""
import json, math, struct, subprocess, sys, tempfile
sys.path.insert(0, str(__import__('pathlib').Path(__file__).resolve().parent))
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
    # этап 10.1: танцы (CMU mocap, BVH Bruce Hahne): (CMU, проба, fps, петля, {t0, t1, loop=(мин, макс) с, yaw, drift})
    'dmac': ('CMU', '143_35', 30, 1, dict(loop=(5, 9))),       # Макарена
    'dpris': ('CMU', '90_30', 30, 1, dict(loop=(4, 8))),       # Русская присядка
    'dmoon': ('CMU', '90_32', 30, 1, dict(loop=(3, 6), drift=0.6)),  # Лунная походка
    'dbreak': ('CMU', '90_28', 30, 1, dict(loop=(3, 6))),      # Брейк
    'dduck': ('CMU', '143_34', 30, 1, dict(loop=(4, 6.5))),    # Танец маленьких утят
    'drobot': ('CMU', '120_21', 30, 1, dict(t0=9, t1=22, loop=(5, 10))),  # Робот
    'dcharl': ('CMU', '93_08', 30, 1, dict(loop=(2.5, 4.5))),  # Чарльстон
    'dlamb': ('CMU', '55_02', 30, 1, dict(loop=(5, 10))),      # Ламбада
    'dbear': ('CMU', '55_12', 30, 1, dict(loop=(5, 10))),      # Медведь
    'dhippo': ('CMU', '55_20', 30, 1, dict(loop=(5, 10))),     # Бегемот-балерина
    'dtwist': ('CMU', '141_12', 30, 1, dict(loop=(2.5, 4.5))), # Твист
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
    # пальцы для танцев CMU - из спокойного клипа
    idle = np.zeros((65, 4)); idle[:, 3] = 1
    for node, path, t, v in anims['UAL1']['Idle_Loop']:
        if path == 'rotation' and node in male.idx: idle[male.idx[node]] = v[0]
    for key, spec in CLIPS.items():
        fk, cname, fps, loop = spec[:4]
        if fk == 'CMU':
            import bvh as BV
            o = dict(spec[4]) if len(spec) > 4 else {}
            rot, tra, nf, dur, win = BV.retarget(BV.load_bvh(SRC / 'cmu' / (cname + '.bvh')), male, fps=fps, idle=idle, **o)
            tra = tra.astype(np.float64)
            print('   CMU', cname, 'окно', win)
        else:
            rot = tra = None
        if rot is None:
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




class Packer:
    def __init__(self): self.buffers = []
    def add(self, arr, m='v'):
        arr = np.ascontiguousarray(arr); k = len(self.buffers); fn = f'b{k}.bin'; (TMP / fn).write_bytes(arr.tobytes())
        if arr.ndim == 1: c, s = arr.shape[0], arr.dtype.itemsize
        else: c, s = arr.shape[0], arr.dtype.itemsize * int(np.prod(arr.shape[1:]))
        if m == 'v' and s % 4: raise ValueError('шаг вершин кратен 4')
        self.buffers.append(dict(file=fn, c=int(c), s=int(s), m=m)); return k



# ---------------------------------------------------------------- сборка
def main():
    """kit.bin: скелеты игры (мужской и женский, 65 костей UE) и клипы UAL. Сеток людей здесь больше нет:
    люди - настоящие модели (Microsoft Rocketbox, tools/assets/people/rocketbox.py -> game/public/people/v1/*.glb)."""
    bodies = {'m': Body('m'), 'f': Body('f')}
    pk = Packer(); header = {'skel': {}, 'meshes': {}, 'clips': []}
    for sx, b in bodies.items():
        header['skel'][sx] = dict(names=b.names, parent=b.parent, t=[r[0].tolist() for r in b.rest], r=[r[1].tolist() for r in b.rest],
                                  ibm=pk.add(b.ibm.transpose(0, 2, 1).astype(np.float32).reshape(-1, 16), 'r'))
    # оружие в правой руке. Оси кисти hand_r в связке: x - тыльная сторона, y - к пальцам, z - к большому пальцу.
    # Ствол (z оружия) - вдоль пальцев, верх (y) - к большому пальцу, рукоять - в ладони (то же - GUN_LOCAL в chars/models.js)
    GUN_LOCAL = np.array([[-1, 0, 0, -0.02], [0, 0, 1, 0.02], [0, 1, 0, 0.042], [0, 0, 0, 1]], float)
    header['muzzle'] = (GUN_LOCAL @ np.array([0, 0.012, 0.39, 1]))[:3].round(4).tolist()
    clips, (qbuf, tbuf) = build_clips(bodies['m'])
    header['clips'] = clips
    header['rotBuf'] = pk.add(qbuf); header['pelBuf'] = pk.add(tbuf)
    man = {'header': header, 'buffers': pk.buffers}
    (TMP / 'manifest.json').write_text(json.dumps(man))
    subprocess.run(['node', str(HERE / 'meshopt.mjs'), 'pack', str(TMP / 'manifest.json'), str(OUT / 'kit.bin')], check=True)
    print('готово:', OUT)


if __name__ == '__main__':
    main()
