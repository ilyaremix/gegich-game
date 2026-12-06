"""Этап 16: свои клипы для витрины - тяжёлые позы, стойки с оружием и проверочные движения -> game/models16/poses.json

  CHARS_SRC=/tmp/chars_src python3 -I tools/hero16/poses.py

Позы - это КЛИПЫ (повороты костей по кадрам), как ключевые кадры в Blender: тело берётся из кадра Idle_Loop (UAL1), руки ставятся
расчётом цепочки (ключица - плечо - локоть по оси сгиба из клипов UAL - кисть) к точкам на оружии; дальше витрина просто играет клип,
никакого IK поверх анимации. Для каждой модели - свой расчёт (длины рук разные), чтобы кисти легли на оружие у всех.

Цели «наготове» - схема автора (человек 1,80 м, высоты от земли):
  автомат: приклад в плече ~1,40 м, в 4-8 см перед плечевым суставом; дуло 0,95-1,10 м; ствол вниз 30-40°, вбок до 15°;
           правая кисть ~1,22 м, локоть у рёбер; левая на цевье, рука почти прямая;
  пистолет: двумя руками, кисти по центру на 1,12-1,20 м, 30-40 см перед грудью, дуло ~1,10 м, ствол вниз 35-45°, локти 110-130°;
  общее: корпус вперёд 5-10°, колени 10-15°, голова прямо.
"""
import json, sys, os
from pathlib import Path
import numpy as np

HERE = Path(__file__).resolve().parent; ROOT = HERE.parents[1]
sys.path.insert(0, str(HERE))
import rig16  # noqa: E402
from retarget import glb, acc, rot_between, mat_to_quat  # noqa: E402

build, B = rig16.base_skeleton()
HINGE = rig16.hinge_axes(build)
UAL = build.GLTF(Path(os.environ.get('CHARS_SRC', '/tmp/chars_src')) / 'ual' / 'UAL1.glb')
ANIM = UAL.animations()
UAL_REST = {UAL.nodes[i]['name']: UAL.trs(i) for i in range(len(UAL.nodes))}
OUT = ROOT / 'game' / 'models16' / 'poses.json'
D2R = np.pi / 180


def qmat(q):
    x, y, z, w = q
    return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])


def axang(ax, a):
    ax = np.asarray(ax, float); ax = ax / np.linalg.norm(ax); K = np.array([[0, -ax[2], ax[1]], [ax[2], 0, -ax[0]], [-ax[1], ax[0], 0]])
    return np.eye(3) + np.sin(a) * K + (1 - np.cos(a)) * K @ K


def frame(f, n):
    """поворот, переводящий оси (f_loc, n_loc) -> (f, n): строим базисы"""
    f = f / np.linalg.norm(f); n = n - f * np.dot(n, f); n /= np.linalg.norm(n); return np.stack([f, n, np.cross(f, n)], 1)


def aim(f_loc, n_loc, f, n):
    return frame(f, n) @ frame(f_loc, n_loc).T


def norm(v): v = np.asarray(v, float); return v / np.linalg.norm(v)


class Rig:
    """скелет модели из glb: локальные t, r (поза покоя игры), FK, установка мировых поворотов"""
    def __init__(self, path):
        j, bn = glb(path); N = j['nodes']; sk = j['skins'][0]
        self.names = [N[i]['name'] for i in sk['joints']]; self.idx = {n: k for k, n in enumerate(self.names)}
        par = {c: i for i, nd in enumerate(N) for c in nd.get('children', [])}
        self.parent = [self.names.index(N[par[i]]['name']) if par.get(i) in sk['joints'] else -1 for i in sk['joints']]
        self.t0 = np.array([N[i].get('translation', [0, 0, 0]) for i in sk['joints']], float)
        self.r0 = np.array([N[i].get('rotation', [0, 0, 0, 1]) for i in sk['joints']], float)
        self.R0 = np.array([qmat(q) for q in self.r0])
        self.n = len(self.names); self.order = sorted(range(self.n), key=self.depth)
        self.Rl = self.R0.copy(); self.tl = self.t0.copy()

    def depth(self, k):
        d = 0
        while self.parent[k] >= 0: k = self.parent[k]; d += 1
        return d

    def fk(self):
        self.Rw = np.zeros((self.n, 3, 3)); self.Pw = np.zeros((self.n, 3))
        for k in self.order:
            p = self.parent[k]
            if p < 0: self.Rw[k] = self.Rl[k]; self.Pw[k] = self.tl[k]
            else: self.Rw[k] = self.Rw[p] @ self.Rl[k]; self.Pw[k] = self.Pw[p] + self.Rw[p] @ self.tl[k]
        return self

    def setw(self, b, Rw):
        k = self.idx[b]; p = self.parent[k]; self.Rl[k] = self.Rw[p].T @ Rw; self.fk()

    def rotw(self, b, R):
        """повернуть кость в мире (вокруг её сустава) на R"""
        k = self.idx[b]; self.setw(b, R @ self.Rw[k])

    def P(self, b): return self.Pw[self.idx[b]].copy()

    def axis_local(self, b, child):
        return norm(self.t0[self.idx[child]])


def idle_frame(rig, t=0.0):
    """кадр Idle_Loop: локальные повороты 65 костей, таз - смещение от покоя UAL плюс поза покоя модели"""
    for nm, path, ts, v in ANIM['Idle_Loop']:
        if nm not in rig.idx: continue
        i = min(len(ts) - 1, int(np.searchsorted(ts, t)))
        if path == 'rotation': rig.Rl[rig.idx[nm]] = qmat(v[i] / np.linalg.norm(v[i]))
        elif path == 'translation' and nm == 'pelvis': rig.tl[rig.idx['pelvis']] = rig.t0[rig.idx['pelvis']] + (v[i] - UAL_REST['pelvis'][0])
    return rig.fk()


# ---------------------------------------------------------------- кисти: оси в системе кости кисти
def hand_axes(rig, s):
    """f_loc - от запястья к костяшке среднего пальца, n_loc - нормаль ладони (в T-позе покоя смотрит вниз), palm - центр ладони (локально)"""
    k = rig.idx['hand_' + s]
    f = norm(rig.t0[rig.idx['middle_01_' + s]])
    Rrest = rig_rest_world(rig)[k]
    n = Rrest.T @ np.array([0, -1.0, 0]); n -= f * np.dot(n, f); n = norm(n)
    palm = rig.t0[rig.idx['middle_01_' + s]] * 0.5 + n * 0.016
    return f, n, palm


_RR = {}
def rig_rest_world(rig):
    if id(rig) in _RR: return _RR[id(rig)]
    Rw = np.zeros((rig.n, 3, 3))
    for k in rig.order:
        p = rig.parent[k]; Rw[k] = rig.R0[k] if p < 0 else Rw[p] @ rig.R0[k]
    _RR[id(rig)] = Rw; return Rw


def arm_ik(rig, s, palm_target, f, n, pole, clav=(0, 0)):
    """рука к цели: центр ладони - palm_target, пальцы - по f, ладонь - по n; локоть - в сторону pole; ключица: (подъём, вперёд) рад"""
    fl, nl, palm = hand_axes(rig, s); sg = 1 if s == 'l' else -1
    # ключица: подъём вокруг оси вперёд (z), вынос вперёд вокруг вертикали
    rig.rotw('clavicle_' + s, axang([0, 1, 0], -sg * clav[1]) @ axang([0, 0, 1], sg * clav[0]))
    Rh = aim(fl, nl, f, n); W = palm_target - Rh @ palm
    S_ = rig.P('upperarm_' + s); a = np.linalg.norm(rig.t0[rig.idx['lowerarm_' + s]]); b = np.linalg.norm(rig.t0[rig.idx['hand_' + s]])
    d = W - S_; L = np.linalg.norm(d); L2 = np.clip(L, abs(a - b) + 1e-3, a + b - 1e-4); dn = d / L
    ca = (a * a + L2 * L2 - b * b) / (2 * a * L2); al = np.arccos(np.clip(ca, -1, 1))
    pp = pole - dn * np.dot(pole, dn); pp = norm(pp)
    E = S_ + a * (np.cos(al) * dn + np.sin(al) * pp); W2 = S_ + dn * L2
    u = norm(E - S_); v = norm(W2 - E); h = np.cross(u, v)
    h = norm(h) if np.linalg.norm(h) > 1e-4 else norm(np.cross(u, -pp))
    hu = HINGE[s]   # ось сгиба локтя в системе плеча
    rig.setw('upperarm_' + s, aim(rig.axis_local('upperarm_' + s, 'lowerarm_' + s), hu, u, h))
    # предплечье: та же ось сгиба (без скрутки относительно плеча), смотрит на запястье
    kl = rig.idx['lowerarm_' + s]; hl = rig.R0[kl].T @ hu
    rig.setw('lowerarm_' + s, aim(rig.axis_local('lowerarm_' + s, 'hand_' + s), hl, v, h))
    rig.setw('hand_' + s, Rh)
    return np.linalg.norm(W - W2)   # недотянулась (м)


def curl(rig, s, k1, k2, k3, thumb=(0.3, 0.2, 0.2), index=None, spread=0.0):
    """сгиб пальцев к ладони (рад на сустав), большой палец - отдельно"""
    fl, nl, _ = hand_axes(rig, s)
    for fi, F in enumerate(('index', 'middle', 'ring', 'pinky')):
        ks = index if (F == 'index' and index is not None) else (k1, k2, k3)
        for j, kk in enumerate(ks):
            b = f'{F}_0{j + 1}_{s}'; k = rig.idx[b]; rig.fk()
            Rw = rig.Rw[k]; d = norm(Rw @ norm(rig.t0[rig.idx[f'{F}_0{j + 2}_{s}' if j < 2 else f'{F}_04_leaf_{s}']]))
            nW = rig.Rw[rig.idx['hand_' + s]] @ nl; ax = norm(np.cross(d, nW))   # ось сгиба: от пальца к ладони
            rig.rotw(b, axang(ax, kk) @ axang(nW, spread * (fi - 1.5) * (1 if s == 'l' else -1) if j == 0 else 0))
    for j, kk in enumerate(thumb):
        b = f'thumb_0{j + 1}_{s}'; k = rig.idx[b]; rig.fk()
        d = norm(rig.Rw[k] @ norm(rig.t0[rig.idx[f'thumb_0{j + 2}_{s}' if j < 2 else f'thumb_04_leaf_{s}']]))
        nW = rig.Rw[rig.idx['hand_' + s]] @ nl; ax = norm(np.cross(d, nW)); rig.rotw(b, axang(ax, kk))
    rig.fk()


def body(rig, lean=7.0, knees=0.0, twist=0.0, head_down=0.0):
    """корпус вперёд (град, по трём позвонкам), колени (град, таз ниже, стопы на месте), поворот корпуса вправо; голова прямо"""
    rig.fk(); feet = {s: (rig.P('foot_' + s), rig.Rw[rig.idx['foot_' + s]].copy()) for s in 'lr'}
    head0 = rig.Rw[rig.idx['Head']].copy()
    if knees:
        # таз ниже: колено сгибается на knees градусов (плюс к позе), ноги - 2 звена к прежним стопам
        for s in 'lr':
            pass
        th = np.linalg.norm(rig.t0[rig.idx['calf_l']]); sh = np.linalg.norm(rig.t0[rig.idx['foot_l']])
        cur = np.linalg.norm(feet['l'][0] - rig.P('thigh_l')); k0 = np.arccos(np.clip((th ** 2 + sh ** 2 - cur ** 2) / (2 * th * sh), -1, 1))
        want = np.pi - knees * D2R                      # колено согнуто на knees градусов (180 - прямое)
        L = np.sqrt(th ** 2 + sh ** 2 - 2 * th * sh * np.cos(want))
        drop = cur - L; pk = rig.idx['pelvis']; rig.tl[pk] = rig.tl[pk] + np.array([0, -drop * 0.98, -drop * 0.25]); rig.fk()
        for s in 'lr':
            H = rig.P('thigh_' + s); Ft = feet[s][0]; d = Ft - H; Ld = np.linalg.norm(d); dn = d / Ld
            ca = (th * th + Ld * Ld - sh * sh) / (2 * th * Ld); al = np.arccos(np.clip(ca, -1, 1))
            fwd = np.array([0, 0, 1.0]); pp = norm(fwd - dn * np.dot(fwd, dn)); K = H + th * (np.cos(al) * dn + np.sin(al) * pp)
            for b, a_, c_ in (('thigh_' + s, H, K), ('calf_' + s, K, Ft)):
                k = rig.idx[b]; cur_d = rig.Rw[k] @ norm(rig.t0[rig.idx[('calf_' if b.startswith('thigh') else 'foot_') + s]])
                rig.rotw(b, rot_between(cur_d, c_ - a_))
            rig.setw('foot_' + s, feet[s][1])
    for b, k in (('spine_01', 0.3), ('spine_02', 0.35), ('spine_03', 0.35)):
        rig.rotw(b, axang([0, 1, 0], -twist * k * D2R) @ axang([1, 0, 0], lean * k * D2R))
    # голова прямо: шея гасит наклон, взгляд вперёд
    rig.fk(); Rn = rig.Rw[rig.idx['neck_01']]
    rig.setw('Head', axang([1, 0, 0], head_down * D2R) @ axang([0, 1, 0], -twist * 0.0 * D2R) @ head0)
    rig.fk()


# ---------------------------------------------------------------- оружие: оси держателя z - ствол, y - верх, x - влево (у стрелка)
GUN = {'ak': dict(grip=[0, -0.085, -0.07], sup=[0, -0.03, 0.235], stock=[0, -0.01, -0.362], muzzle=[0, 0.012, 0.43], sight=[0, 0.067, 0.05], grip_ang=18),
       'deagle': dict(grip=[0, -0.08, -0.045], sup=[0.048, -0.05, -0.04], stock=[0, -0.02, -0.075], muzzle=[0, 0.058, 0.205], sight=[0, 0.09, -0.06], grip_ang=20)}


def wframe(origin, fwd, up_hint):
    z = norm(fwd); x = norm(np.cross(up_hint, z)); y = np.cross(z, x)
    M = np.eye(4); M[:3, 0] = x; M[:3, 1] = y; M[:3, 2] = z; M[:3, 3] = origin; return M


def pt(M, p): return M[:3, :3] @ np.asarray(p, float) + M[:3, 3]


def grip_hand(rig, gid):
    """правая кисть на рукояти: пальцы вдоль ствола с наклоном рукояти вниз, ладонь смотрит влево (на рукоять), центр ладони - справа
    от рукояти. Возвращает H - кисть в осях оружия (4x4); матрица держателя в кисти = H^-1"""
    g = GUN[gid]; fl, nl, palm = hand_axes(rig, 'r'); be = g['grip_ang'] * D2R
    f = np.array([0, -np.sin(be) * 0.9, np.cos(be)]); f = norm(f - np.array([0.25, 0, 0]))
    n = np.array([1.0, 0.15, 0]); Rh = aim(fl, nl, f, n)
    pc = np.asarray(g['grip']) + np.array([-0.022, 0.018, -0.005])
    H = np.eye(4); H[:3, :3] = Rh; H[:3, 3] = pc - Rh @ palm; return H


def place_gun(rig, gid, M, sup='rifle'):
    """оружие в мире M: правая кисть по хвату, левая - на цевье (sup='rifle') или обхват правого кулака (sup='pistol')"""
    H = grip_hand(rig, gid); Hw = M @ H; g = GUN[gid]
    fl, nl, palm = hand_axes(rig, 'r')
    Rh = Hw[:3, :3]; palm_w = Hw[:3, :3] @ palm + Hw[:3, 3]
    x, y, z = M[:3, 0], M[:3, 1], M[:3, 2]
    miss_r = arm_ik(rig, 'r', palm_w, Rh @ fl, Rh @ nl, pole=ELB_R, clav=CLAV_R)
    if sup == 'rifle':
        sp = pt(M, g['sup']) + y * -0.03 + x * 0.012
        n = norm(y * 0.82 - x * 0.55); f = norm(z * 0.6 - x * 0.75 - y * 0.1)
    else:
        sp = pt(M, g['sup']) + x * 0.01
        n = norm(-x * 0.9 + y * 0.1 - z * 0.1); f = norm(z * 0.35 - y * 0.9)
    miss_l = arm_ik(rig, 'l', sp, f, n, pole=ELB_L, clav=CLAV_L)
    return H, miss_r, miss_l


ELB_R = np.array([-0.3, -1, -0.4]); ELB_L = np.array([0.3, -1, -0.2]); CLAV_R = (0, 0); CLAV_L = (0, 0)


# ---------------------------------------------------------------- клипы
def snapshot(rig):
    return [mat_to_quat(R) / np.linalg.norm(mat_to_quat(R)) for R in rig.Rl], rig.tl[rig.idx['pelvis']].copy()


def pack(frames, fps=20, loop=True, bones_anim=None):
    """кадры [(повороты, таз)] -> клип JSON: кость с неизменным поворотом - одним ключом"""
    q = {}; nb = len(frames[0][0]); names = CUR.names
    for k in range(min(nb, 65)):
        arr = np.array([f[0][k] for f in frames])
        for i in range(1, len(arr)):
            if np.dot(arr[i], arr[i - 1]) < 0: arr[i] = -arr[i]
        if np.abs(arr - arr[0]).max() < 1e-5: arr = arr[:1]
        q[names[k]] = [round(float(x), 4) for x in arr.reshape(-1)]
    p = np.array([f[1] for f in frames]); p = p[:1] if np.abs(p - p[0]).max() < 1e-6 else p
    return {'fps': fps, 'n': len(frames), 'loop': loop, 'q': q, 'p': [round(float(x), 5) for x in p.reshape(-1)]}


def breathe(rig, build_pose, sec=4.0, fps=2):
    """поза с дыханием: грудь и ключицы чуть поднимаются (период sec), остальное - как построено"""
    frames = []
    for i in range(int(sec * fps) + 1):
        ph = np.sin(2 * np.pi * i / (sec * fps))
        build_pose(rig, ph)
        frames.append(snapshot(rig))
    return frames


CUR = None


def make_all(key, path):
    global CUR, ELB_R, ELB_L, CLAV_R, CLAV_L
    rig = Rig(path); CUR = rig; out = {'clips': {}, 'gun': {}, 'pts': {}, 'report': {}}
    def base(r, ph=0.0, lean=0.0, knees=0.0, twist=0.0):
        r.Rl = r.R0.copy(); r.tl = r.t0.copy(); idle_frame(r, 0.0)
        body(r, lean=lean, knees=knees, twist=twist)
        if ph: r.rotw('spine_03', axang([1, 0, 0], -0.008 * ph)); r.rotw('clavicle_l', axang([0, 0, 1], 0.006 * ph)); r.rotw('clavicle_r', axang([0, 0, 1], -0.006 * ph))
    # ---- тяжёлые позы рук
    def p_forward(r, ph):
        base(r, ph); sh = r.P('upperarm_r')
        for s, sg in (('r', -1), ('l', 1)):
            S_ = r.P('upperarm_' + s); tgt = S_ + np.array([sg * 0.06, -0.02, 0.6])
            arm_ik(r, s, tgt, np.array([sg * 0.05, 0, 1.0]), np.array([-sg * 0.7, -0.7, 0]), pole=np.array([sg * 0.3, -1, 0]), clav=(0.04, 0.12))
            curl(r, s, 0.2, 0.25, 0.2)
    def p_cross(r, ph):
        base(r, ph)
        for s, sg, dz, dy in (('r', -1, 0.115, 0.0), ('l', 1, 0.07, -0.035)):
            o = 'l' if s == 'r' else 'r'; So = r.P('upperarm_' + o); Ss = r.P('upperarm_' + s)
            tgt = So + np.array([sg * 0.06, -0.12 + dy, dz])          # ладонь на чужом плече/бицепсе
            arm_ik(r, s, tgt, np.array([-sg * 0.9, 0.15, 0.2]), np.array([0, -0.2, -1.0]) if s == 'r' else np.array([0, 0.1, -1.0]), pole=np.array([sg * 0.6, -0.6, 0.6]), clav=(0.0, 0.18))
            curl(r, s, 0.5, 0.5, 0.35)
    def p_up(r, ph):
        base(r, ph)
        for s, sg in (('r', -1), ('l', 1)):
            S_ = r.P('upperarm_' + s); tgt = S_ + np.array([-sg * 0.02, 0.6, 0.03])
            arm_ik(r, s, tgt, np.array([-sg * 0.08, 1.0, 0.05]), np.array([-sg * 0.9, 0, 0.35]), pole=np.array([sg * 0.6, 0, -0.5]), clav=(0.38, 0.0))
            curl(r, s, 0.15, 0.2, 0.15)
    def p_back(r, ph):
        base(r, ph); pel = r.P('pelvis')
        for s, sg in (('r', -1), ('l', 1)):
            tgt = pel + np.array([sg * 0.035, 0.06, -0.2])
            arm_ik(r, s, tgt, np.array([-sg * 0.8, -0.55, 0.0]), np.array([0, -0.3, -1.0]), pole=np.array([sg * 0.8, -0.1, -0.6]), clav=(0.02, -0.1))
            curl(r, s, 0.6, 0.6, 0.4)
    for name, fn in (('p_forward', p_forward), ('p_cross', p_cross), ('p_up', p_up), ('p_back', p_back)):
        out['clips'][name] = pack(breathe(rig, fn), 2)
    # ---- оружие
    for gid in ('ak', 'deagle'):
        H = grip_hand(rig, gid); Gl = np.linalg.inv(H)
        out['gun'][gid] = [round(float(x), 6) for x in Gl.reshape(-1)]   # Matrix4.set(...) - по строкам
        out['pts'][gid] = {k: GUN[gid][k] for k in ('muzzle', 'stock', 'sup', 'grip')}
    def ak_pose(r, ph, aim=False):
        global ELB_R, ELB_L, CLAV_R, CLAV_L
        base(r, ph, lean=8 if not aim else 4, knees=13, twist=P_AK['twist'] if not aim else 15)
        shR = r.P('upperarm_r'); fwd = np.array([0, 0, 1.0])
        if not aim:
            stock = np.array([shR[0] + 0.045, P_AK['stock_y'], shR[2] + P_AK['stock_fwd']])
            pitch = P_AK['pitch'] * D2R; yaw = P_AK['yaw'] * D2R
            d = np.array([np.sin(yaw) * np.cos(pitch), -np.sin(pitch), np.cos(yaw) * np.cos(pitch)])
            ELB_R = np.array([-0.25, -1, -0.5]); ELB_L = np.array([0.6, -1, 0.0]); CLAV_R = (-0.03, 0.08); CLAV_L = (0.0, 0.2)
        else:
            eye = r.P('Head') + np.array([0, 0.09, 0.09])
            d = np.array([0.0, 0, 1.0]); stock = np.array([shR[0] + 0.05, eye[1] - 0.115, shR[2] + 0.06])
            ELB_R = np.array([-0.7, -1, -0.2]); ELB_L = np.array([0.5, -1, 0.1]); CLAV_R = (0.0, 0.1); CLAV_L = (0.0, 0.25)
        up = np.array([0, 1.0, 0]) + np.array([-0.05, 0, 0])
        M = wframe(np.zeros(3), d, up); M[:3, 3] = stock - M[:3, :3] @ np.asarray(GUN['ak']['stock'])
        _, mr, ml = place_gun(r, 'ak', M, 'rifle')
        curl(r, 'r', 1.15, 1.3, 0.9, thumb=(0.5, 0.45, 0.4), index=(0.25, 0.15, 0.1))
        curl(r, 'l', 0.85, 0.95, 0.7, thumb=(0.2, 0.3, 0.2))
        if aim:   # голова к прикладу: щека на прикладе, взгляд вдоль прицела
            r.rotw('Head', axang([0, 0, 1], -6 * D2R) @ axang([1, 0, 0], 6 * D2R))
        r.gunM = M; r.miss = (mr, ml)
    def pistol_pose(r, ph, aim=False):
        global ELB_R, ELB_L, CLAV_R, CLAV_L
        base(r, ph, lean=8 if not aim else 5, knees=13)
        ch = (r.P('upperarm_r') + r.P('upperarm_l')) / 2
        if not aim:
            pitch = P_PI['pitch'] * D2R; d = np.array([0, -np.sin(pitch), np.cos(pitch)])
            hands = np.array([0.0, P_PI['hand_y'], ch[2] + P_PI['hand_fwd']])
            ELB_R = np.array([-0.55, -1, -0.15]); ELB_L = np.array([0.55, -1, -0.15]); CLAV_R = (-0.02, 0.1); CLAV_L = (-0.02, 0.1)
        else:
            eye = r.P('Head') + np.array([0, 0.09, 0.09]); d = np.array([0, 0, 1.0])
            hands = np.array([0.0, eye[1] - 0.1, ch[2] + P_PI['aim_fwd']])
            ELB_R = np.array([-0.4, -1, 0]); ELB_L = np.array([0.4, -1, 0]); CLAV_R = (0.0, 0.18); CLAV_L = (0.0, 0.18)
        M = wframe(np.zeros(3), d, np.array([0, 1.0, 0]))
        mid = (np.asarray(GUN['deagle']['grip']) + np.asarray(GUN['deagle']['sup'])) / 2   # середина между кистями - по центру тела
        M[:3, 3] = hands - M[:3, :3] @ mid
        _, mr, ml = place_gun(r, 'deagle', M, 'pistol')
        curl(r, 'r', 1.25, 1.35, 0.9, thumb=(0.4, 0.35, 0.3), index=(0.45, 0.35, 0.2))
        curl(r, 'l', 1.1, 1.2, 0.8, thumb=(0.15, 0.2, 0.15))
        r.gunM = M; r.miss = (mr, ml)
    # подбор под длину рук модели: автомат - поворот корпуса (левая рука почти прямая ~160°, кисть на цевье),
    # пистолет - вынос кистей (локти ~120°), в прицеле - руки почти прямые (~165°)
    def pick(key_, vals, fn, score):
        best = None
        for v in vals:
            P_[key_[0]][key_[1]] = v; fn(rig, 0.0); sc_ = score(report(rig, ''))
            if best is None or sc_ < best[0]: best = (sc_, v)
        P_[key_[0]][key_[1]] = best[1]; return best[1]
    P_AK['twist'] = 14; P_PI['hand_fwd'] = 0.4; P_PI['aim_fwd'] = 0.5
    pick(('ak', 'twist'), range(4, 30, 2), lambda r, ph: ak_pose(r, ph), lambda q: abs(q['elbowL'] - 160) + 400 * sum(q.get('miss_cm', [0, 0])))
    pick(('pi', 'hand_fwd'), np.arange(0.24, 0.52, 0.02), lambda r, ph: pistol_pose(r, ph), lambda q: abs((q['elbowL'] + q['elbowR']) / 2 - 120) + abs(q['elbowL'] - q['elbowR']) * 0.3 + 400 * sum(q.get('miss_cm', [0, 0])))
    pick(('pi', 'aim_fwd'), np.arange(0.3, 0.6, 0.02), lambda r, ph: pistol_pose(r, ph, True), lambda q: abs((q['elbowL'] + q['elbowR']) / 2 - 162) + 400 * sum(q.get('miss_cm', [0, 0])))
    out['tune'] = {'ak_twist': P_AK['twist'], 'pistol_fwd': round(float(P_PI['hand_fwd']), 2), 'pistol_aim_fwd': round(float(P_PI['aim_fwd']), 2)}
    for name, fn in (('ak_ready', lambda r, ph: ak_pose(r, ph)), ('ak_aim', lambda r, ph: ak_pose(r, ph, True)),
                     ('pistol_ready', lambda r, ph: pistol_pose(r, ph)), ('pistol_aim', lambda r, ph: pistol_pose(r, ph, True))):
        out['clips'][name] = pack(breathe(rig, fn), 2); out['clips'][name]['gun'] = 'ak' if name.startswith('ak') else 'deagle'
        fn(rig, 0.0); out['report'][name] = report(rig, name)
    # ---- проверочные движения: подъём руки на 180° (вперёд и в сторону) и скрутка предплечья
    frames = []; fps = 20; T = 8.0
    for i in range(int(T * fps) + 1):
        t = i / fps; base(rig)
        for s, sg in (('r', -1), ('l', 1)):
            ph = t / T * 2  # 0..2: первая половина - вперёд, вторая - в сторону
            k = (1 - np.cos(np.pi * (ph % 1) * 2)) / 2   # 0 -> 1 -> 0
            el = k * np.pi * 0.98; S_ = rig.P('upperarm_' + s)
            n0 = np.array([-sg * 1.0, 0, 0])   # ладонь к бедру
            if ph < 1:   # вперёд и вверх, большой палец вверх; локоть (олекранон) поворачивается вместе с рукой
                dirv = axang([1, 0, 0], -el) @ np.array([0, -1.0, 0]); n = n0; pole = axang([1, 0, 0], -el) @ np.array([0, 0, -1.0])
            else:        # в сторону и вверх: до 90° ладонь вниз, дальше плечо поворачивается наружу - ладони к голове
                dirv = axang([0, 0, 1], sg * el) @ np.array([0, -1.0, 0]); n = axang([0, 0, 1], sg * el) @ n0; pole = np.array([0, 0, -1.0])
                tau = max(0.0, el - np.pi / 2) * sg; n = axang(dirv, tau) @ n; pole = axang(dirv, tau) @ pole   # плечо наружу до 90°
            clav = (max(0.0, el - 0.5) * 0.28, 0.0)
            arm_ik(rig, s, S_ + dirv * 0.6, dirv, n, pole=pole, clav=clav)
            curl(rig, s, 0.2, 0.25, 0.2)
        frames.append(snapshot(rig))
    out['clips']['arm180'] = pack(frames, fps)
    frames = []; T = 6.0
    for i in range(int(T * fps) + 1):
        t = i / fps; base(rig); a = np.sin(2 * np.pi * t / T) * np.pi / 2; b = np.sin(2 * np.pi * t / T * 2) * 0.9
        for s, sg in (('r', -1), ('l', 1)):
            S_ = rig.P('upperarm_' + s); E = S_ + np.array([-sg * 0.08, -0.27, 0.05])
            fdir = norm(np.array([-sg * 0.1, 0.05, 1.0])); nrm = axang(fdir, -sg * a) @ np.array([0, -1.0, 0])
            arm_ik(rig, s, E + fdir * 0.3, fdir, nrm, pole=axang([0, 1.0, 0], 0) @ np.array([-sg * np.sin(b * 0.5), -np.cos(b * 0.5), -0.3]), clav=(0.0, 0.05))
            curl(rig, s, 0.3, 0.35, 0.25)
        frames.append(snapshot(rig))
    out['clips']['twist90'] = pack(frames, fps)
    return out


P_AK = dict(stock_y=1.40, stock_fwd=0.06, pitch=34, yaw=-8, twist=14)
P_PI = dict(hand_y=1.16, hand_fwd=0.40, pitch=40, aim_fwd=0.5)
P_ = {'ak': P_AK, 'pi': P_PI}


def report(rig, name):
    rig.fk(); M = getattr(rig, 'gunM', None); r = {}
    if M is not None:
        gid = 'ak' if name.startswith('ak') else 'deagle'; g = GUN[gid]
        mz, st = pt(M, g['muzzle']), pt(M, g['stock']); d = norm(M[:3, 2])   # ось ствола
        r.update(stock=round(float(st[1]), 3), muzzle=round(float(mz[1]), 3), down=round(float(np.degrees(np.arcsin(-d[1]))), 1),
                 yaw=round(float(np.degrees(np.arctan2(d[0], d[2]))), 1), handR=round(float(rig.P('hand_r')[1]), 3),
                 miss_cm=[round(float(x) * 100, 1) for x in rig.miss])
    def ang(a, b, c):
        u = rig.P(a) - rig.P(b); v = rig.P(c) - rig.P(b); return round(float(np.degrees(np.arccos(np.dot(u, v) / np.linalg.norm(u) / np.linalg.norm(v)))), 1)
    r.update(elbowL=ang('upperarm_l', 'lowerarm_l', 'hand_l'), elbowR=ang('upperarm_r', 'lowerarm_r', 'hand_r'), kneeL=ang('thigh_l', 'calf_l', 'foot_l'))
    return r


if __name__ == '__main__':
    res = {}
    for key, path in (('ubc', ROOT / 'game/models16/ubc.glb'), ('mh', ROOT / 'game/models16/mh.glb'), ('old', ROOT / 'people/v5u/gegich.glb')):
        res[key] = make_all(key, path)
        print(key, json.dumps(res[key]['tune']), json.dumps(res[key]['report'], ensure_ascii=False))
    OUT.write_text(json.dumps(res, separators=(',', ':')))
    print('poses.json', OUT.stat().st_size // 1024, 'КБ')
