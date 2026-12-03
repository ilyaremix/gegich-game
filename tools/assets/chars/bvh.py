"""Танцы из CMU Graphics Lab Motion Capture Database (этап 10.1) - BVH (конвертация Bruce Hahne / cgspeed,
копия https://github.com/una-dinosauria/cmu-mocap) пересаживаются на скелет игры (65 костей UE).
CMU и автор конвертации разрешают любое использование, в том числе коммерческое.

  from bvh import load_bvh, retarget
  clip = retarget(load_bvh('/tmp/cmu/143_35.bvh'), body, fps=30, loop=(5, 9))

Пересадка по направлениям костей: опорная поза цели - поза покоя игры, в которой каждая кость повёрнута кратчайшим
поворотом вдоль соответствующей кости CMU в её позе покоя (тогда позы совпадают), дальше глобальный поворот кости игры
в кадре = глобальный поворот кости CMU x опорная поза (поза покоя CMU - нулевые углы). Таз - по двум осям (вверх и
влево), грудь - тоже. Пальцы - из позы покоя (кулак разжат). Таз двигается: высота - по росту, сдвиг по земле -
без общего ухода (петля возвращается на место). Направление - среднее «лицом вперёд» за окно.
"""
import math
import numpy as np


# ---------------------------------------------------------------- кватернионы (x, y, z, w)
def qmul(a, b):
    ax, ay, az, aw = np.moveaxis(np.asarray(a), -1, 0); bx, by, bz, bw = np.moveaxis(np.asarray(b), -1, 0)
    return np.stack([aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx,
                     aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz], -1)


def qinv(q):
    q = np.array(q, float); q[..., :3] *= -1; return q


def qrot(q, v):
    """повернуть вектор(ы) v кватернионом(ами) q"""
    q = np.asarray(q, float); v = np.asarray(v, float)
    u = q[..., :3]; w = q[..., 3:4]
    t = 2 * np.cross(u, v)
    return v + w * t + np.cross(u, t)


def qaxis(axis, ang):
    axis = np.asarray(axis, float); axis = axis / (np.linalg.norm(axis) + 1e-12)
    return np.r_[axis * math.sin(ang / 2), math.cos(ang / 2)]


def qbetween(a, b):
    """кратчайший поворот a -> b"""
    a = np.asarray(a, float); b = np.asarray(b, float)
    a = a / np.linalg.norm(a); b = b / np.linalg.norm(b)
    c = np.cross(a, b); d = float(np.dot(a, b))
    if d < -0.999999:
        ax = np.cross(a, [1, 0, 0])
        if np.linalg.norm(ax) < 1e-6: ax = np.cross(a, [0, 1, 0])
        return qaxis(ax, math.pi)
    q = np.r_[c, 1 + d]; return q / np.linalg.norm(q)


def qfrom_mat(m):
    m = np.asarray(m, float); tr = m[0, 0] + m[1, 1] + m[2, 2]
    if tr > 0:
        s = math.sqrt(tr + 1) * 2; return np.array([(m[2, 1] - m[1, 2]) / s, (m[0, 2] - m[2, 0]) / s, (m[1, 0] - m[0, 1]) / s, 0.25 * s])
    if m[0, 0] > m[1, 1] and m[0, 0] > m[2, 2]:
        s = math.sqrt(1 + m[0, 0] - m[1, 1] - m[2, 2]) * 2; return np.array([0.25 * s, (m[0, 1] + m[1, 0]) / s, (m[0, 2] + m[2, 0]) / s, (m[2, 1] - m[1, 2]) / s])
    if m[1, 1] > m[2, 2]:
        s = math.sqrt(1 + m[1, 1] - m[0, 0] - m[2, 2]) * 2; return np.array([(m[0, 1] + m[1, 0]) / s, 0.25 * s, (m[1, 2] + m[2, 1]) / s, (m[0, 2] - m[2, 0]) / s])
    s = math.sqrt(1 + m[2, 2] - m[0, 0] - m[1, 1]) * 2; return np.array([(m[0, 2] + m[2, 0]) / s, (m[1, 2] + m[2, 1]) / s, 0.25 * s, (m[1, 0] - m[0, 1]) / s])


def qframe(up_from, left_from, up_to, left_to):
    """поворот, переводящий пару осей (вверх, влево) одной позы в пару другой (ортонормируем)"""
    def basis(u, l):
        u = np.asarray(u, float); u = u / np.linalg.norm(u)
        l = np.asarray(l, float) - u * np.dot(l, u); l = l / np.linalg.norm(l)
        return np.stack([l, u, np.cross(l, u)], 1)
    A = basis(up_from, left_from); B = basis(up_to, left_to)
    return qfrom_mat(B @ A.T)


def slerp(a, b, t):
    a = np.asarray(a, float); b = np.asarray(b, float)
    d = np.sum(a * b, -1, keepdims=True); b = np.where(d < 0, -b, b); d = np.abs(d)
    t = np.asarray(t, float)[..., None] if np.ndim(t) else t
    r = a * (1 - t) + b * t
    return r / np.linalg.norm(r, axis=-1, keepdims=True)


# ---------------------------------------------------------------- BVH
class BVH:
    pass


def load_bvh(path):
    toks = open(path).read().split()
    i = 0; names, parent, offset, chans = [], [], [], []; stack = []
    while toks[i] != 'MOTION':
        t = toks[i]
        if t in ('ROOT', 'JOINT'):
            names.append(toks[i + 1]); parent.append(stack[-1] if stack else -1); offset.append(None); chans.append([]); i += 2; continue
        if t == 'End':
            names.append(names[stack[-1]] + '_end'); parent.append(stack[-1]); offset.append(None); chans.append([]); i += 2; continue
        if t == '{': stack.append(len(names) - 1); i += 1; continue
        if t == '}': stack.pop(); i += 1; continue
        if t == 'OFFSET': offset[-1] if False else None; offset[stack[-1]] = [float(x) for x in toks[i + 1:i + 4]]; i += 4; continue
        if t == 'CHANNELS':
            n = int(toks[i + 1]); chans[stack[-1]] = toks[i + 2:i + 2 + n]; i += 2 + n; continue
        i += 1
    i += 1; assert toks[i] == 'Frames:'; nf = int(toks[i + 1]); assert toks[i + 2] == 'Frame' and toks[i + 3] == 'Time:'
    dt = float(toks[i + 4]); i += 5
    nc = sum(len(c) for c in chans)
    data = np.array(toks[i:i + nf * nc], float).reshape(nf, nc)
    b = BVH(); b.names = names; b.parent = parent; b.offset = np.array(offset, float); b.chans = chans; b.dt = dt; b.nf = nf
    b.idx = {n: k for k, n in enumerate(names)}
    # локальные повороты и смещение корня
    nj = len(names); rot = np.zeros((nf, nj, 4)); rot[..., 3] = 1; pos = np.zeros((nf, 3)); c = 0
    AX = {'X': [1, 0, 0], 'Y': [0, 1, 0], 'Z': [0, 0, 1]}
    for j in range(nj):
        q = np.zeros((nf, 4)); q[:, 3] = 1
        for ch in chans[j]:
            v = data[:, c]; c += 1
            if ch.endswith('position'): pos[:, 'XYZ'.index(ch[0])] = v; continue
            a = np.radians(v) / 2; ax = AX[ch[0]]
            r = np.zeros((nf, 4)); r[:, :3] = np.outer(np.sin(a), ax); r[:, 3] = np.cos(a)
            q = qmul(q, r)  # порядок каналов: R = R1 * R2 * R3
        rot[:, j] = q
    b.lrot = rot; b.root = pos
    # глобальные повороты и точки
    G = np.zeros_like(rot); P = np.zeros((nf, nj, 3))
    for j in range(nj):
        p = parent[j]
        if p < 0: G[:, j] = rot[:, j]; P[:, j] = pos + b.offset[j]
        else: G[:, j] = qmul(G[:, p], rot[:, j]); P[:, j] = P[:, p] + qrot(G[:, p], np.broadcast_to(b.offset[j], (nf, 3)))
    b.G = G; b.P = P
    # точки в позе покоя
    R0 = np.zeros((nj, 3))
    for j in range(nj):
        p = parent[j]; R0[j] = b.offset[j] + (R0[p] if p >= 0 else 0)
    b.rest = R0
    return b


# ---------------------------------------------------------------- соответствие костей
# кость игры: (кость CMU, точка-цель в игре, точка-цель в CMU) - направление кости; None - без выравнивания
MAP = {
    'pelvis': ('Hips', None, None), 'spine_01': ('LowerBack', 'spine_02', 'Spine'), 'spine_02': ('Spine', 'spine_03', 'Spine1'),
    'spine_03': ('Spine1', None, None), 'neck_01': ('Neck1', 'Head', 'Head'), 'Head': ('Head', None, None),
}
for s, S in (('l', 'Left'), ('r', 'Right')):
    MAP.update({
        'clavicle_' + s: (S + 'Shoulder', 'upperarm_' + s, S + 'Arm'), 'upperarm_' + s: (S + 'Arm', 'lowerarm_' + s, S + 'ForeArm'),
        'lowerarm_' + s: (S + 'ForeArm', 'hand_' + s, S + 'Hand'), 'hand_' + s: (S + 'Hand', 'middle_01_' + s, S + 'HandIndex1'),
        'thigh_' + s: (S + 'UpLeg', 'calf_' + s, S + 'Leg'), 'calf_' + s: (S + 'Leg', 'foot_' + s, S + 'Foot'),
        'foot_' + s: (S + 'Foot', 'ball_' + s, S + 'ToeBase'), 'ball_' + s: (S + 'ToeBase', 'ball_leaf_' + s, S + 'ToeBase_end'),
    })


def _yaw_of(q):
    f = qrot(q, [0, 0, 1]); return np.arctan2(f[..., 0], f[..., 2])


def retarget(src, body, fps=30, t0=None, t1=None, loop=None, fade=0.35, idle=None, stretch=1.0, yaw=0.0, drift=1.0):
    """src - BVH, body - скелет игры (names, parent, rest[(t, q, s)], L - мировые точки в позе связки).
    t0/t1 - отрезок (с), loop=(мин, макс) - искать петлю такой длины внутри отрезка, fade - сшивка петли (с),
    idle - локальные повороты пальцев (65 x 4) из спокойного клипа. Возвращает (rot[65, n, 4], tra[n, 3], n, длительность)."""
    names = body.names; par = body.parent; nb = len(names); idx = {n: k for k, n in enumerate(names)}
    rest_t = np.array([r[0] for r in body.rest], float); rest_q = np.array([r[1] for r in body.rest], float)
    # глобальные повороты цели в позе покоя
    Gr = np.zeros((nb, 4))
    for b in range(nb):
        Gr[b] = rest_q[b] if par[b] < 0 else qmul(Gr[par[b]], rest_q[b])
    # опорная поза: кости цели повёрнуты вдоль костей CMU (поза покоя CMU)
    S = src; sr = S.rest; si = S.idx
    def sdir(a, b): return sr[si[b]] - sr[si[a]]
    Gref = np.zeros((nb, 4))
    for b in range(nb):
        g = rest_q[b] if par[b] < 0 else qmul(Gref[par[b]], rest_q[b])
        n = names[b]
        if n == 'pelvis':
            up_t = body.L['spine_01'] - body.L['pelvis']; up_t = qrot(qmul(g, qinv(Gr[b])), up_t)  # (g = Gr для таза)
            lt = body.L['thigh_l'] - body.L['thigh_r']
            g = qmul(qframe(up_t, lt, sdir('Hips', 'Spine'), sdir('RightUpLeg', 'LeftUpLeg')), g)
        elif n == 'spine_03':
            cur = qmul(g, qinv(Gr[b]))  # как повернулась кость относительно позы покоя
            up_t = qrot(cur, body.L['neck_01'] - body.L['spine_03']); lt = qrot(cur, body.L['upperarm_l'] - body.L['upperarm_r'])
            g = qmul(qframe(up_t, lt, sdir('Spine1', 'Neck1'), sdir('RightArm', 'LeftArm')), g)
        elif n in MAP and MAP[n][1]:
            ch = MAP[n][1]; d_t = qrot(g, rest_t[idx[ch]]) if par[idx[ch]] == b else None
            if d_t is None:  # точка-цель - не прямой ребёнок: по мировым точкам позы связки
                cur = qmul(g, qinv(Gr[b])); d_t = qrot(cur, body.L[ch] - body.L[n])
            g = qmul(qbetween(d_t, sdir(MAP[n][0], MAP[n][2])), g)
        Gref[b] = g
    Lref = np.zeros((nb, 4))
    for b in range(nb): Lref[b] = Gref[b] if par[b] < 0 else qmul(qinv(Gref[par[b]]), Gref[b])

    # кадры источника -> fps
    T = (S.nf - 1) * S.dt
    a = t0 or 0.0; z = T if t1 is None else min(t1, T)
    ts = np.arange(a, z + 1e-9, 1.0 / fps)
    fi = ts / S.dt; i0 = np.clip(np.floor(fi).astype(int), 0, S.nf - 1); i1 = np.minimum(i0 + 1, S.nf - 1); fr = fi - i0
    G = slerp(S.G[i0], S.G[i1], fr[:, None]); H = S.P[i0, si['Hips']] * (1 - fr[:, None]) + S.P[i1, si['Hips']] * fr[:, None]
    n = len(ts)
    # среднее направление лица -> вперёд (+z); yaw - добавочный поворот (градусы)
    yw = _yaw_of(G[:, si['Hips']])
    my = math.atan2(np.mean(np.sin(yw)), np.mean(np.cos(yw))) - math.radians(yaw)
    qy = qaxis([0, 1, 0], -my)
    G = qmul(np.broadcast_to(qy, G.shape), G); H = qrot(np.broadcast_to(qy, (len(H), 4)), H)
    # масштаб: высота таза стоя (по ногам)
    leg_s = np.linalg.norm(sdir('LeftUpLeg', 'LeftLeg')) + np.linalg.norm(sdir('LeftLeg', 'LeftFoot'))
    leg_t = np.linalg.norm(body.L['calf_l'] - body.L['thigh_l']) + np.linalg.norm(body.L['foot_l'] - body.L['calf_l'])
    k = leg_t / leg_s
    # опора: самая низкая точка стоп в кадре ~ пол; таз по высоте - от неё
    toe = [si[x] for x in ('LeftToeBase', 'RightToeBase', 'LeftFoot', 'RightFoot')]
    Pz = S.P[i0][:, toe, 1] * (1 - fr[:, None]) + S.P[i1][:, toe, 1] * fr[:, None]
    floor = np.percentile(Pz.min(1), 5)
    foot_h_t = min(body.L['ball_l'][1], body.L['foot_l'][1])  # точка стопы над полом в позе связки
    hy = (H[:, 1] - floor) * k + foot_h_t * 0.6

    # глобальные повороты цели
    Gt = np.zeros((n, nb, 4))
    for b in range(nb):
        nm = names[b]
        if nm in MAP:
            Gt[:, b] = qmul(G[:, si[MAP[nm][0]]], np.broadcast_to(Gref[b], (n, 4)))
        else:
            loc = idle[b] if (idle is not None and nm.startswith(('index', 'middle', 'pinky', 'ring', 'thumb'))) else Lref[b]
            Gt[:, b] = np.broadcast_to(loc, (n, 4)) if par[b] < 0 else qmul(Gt[:, par[b]], np.broadcast_to(loc, (n, 4)))
    L = np.zeros_like(Gt)
    for b in range(nb):
        L[:, b] = Gt[:, b] if par[b] < 0 else qmul(qinv(Gt[:, par[b]]), Gt[:, b])
    # таз: мировая точка
    W = np.zeros((n, 3)); W[:, 0] = H[:, 0] * k; W[:, 2] = H[:, 2] * k; W[:, 1] = hy

    # петля: окно с похожими началом и концом
    s0, s1 = 0, n - 1
    if loop:
        lo, hi = int(loop[0] * fps), int(loop[1] * fps)
        feat = []
        for j in ('LeftHand', 'RightHand', 'LeftFoot', 'RightFoot', 'Head', 'LeftForeArm', 'RightForeArm', 'LeftLeg', 'RightLeg'):
            p = S.P[i0][:, si[j]] - S.P[i0][:, si['Hips']]
            feat.append(qrot(np.broadcast_to(qy, (len(p), 4)), p))
        F = np.concatenate(feat + [H[:, 1:2] * np.ones((1, 3))], 1) * k
        V = np.gradient(F, axis=0) * fps * 0.15
        F = np.concatenate([F, V], 1)
        nfad = int(fade * fps); best = None
        sp = np.linalg.norm(V, axis=1); cs = np.r_[0, np.cumsum(sp)]  # движение: средняя скорость точек в окне
        for s in range(nfad, max(nfad + 1, n - lo)):
            for e in range(s + lo, min(n - 1, s + hi) + 1):
                mot = (cs[e] - cs[s]) / (e - s)
                d = np.linalg.norm(F[s] - F[e]) / (mot + 0.05) ** 0.7
                if best is None or d < best[0]: best = (d, s, e)
        _, s0, s1 = best
        # сшивка: последние кадры перед s1 тянутся к кадрам перед s0
        for f in range(nfad):
            e = s1 - nfad + f; s = s0 - nfad + f; w = (f + 1) / nfad; w = w * w * (3 - 2 * w)
            L[e] = slerp(L[e], L[s], w)
            # точку таза сшиваем по высоте; сдвиг по земле - тренд ниже
            W[e, 1] = W[e, 1] * (1 - w) + W[s, 1] * w
        L = L[s0:s1]; W = W[s0:s1]; n = len(L)
    # по земле: убрать уход (линейный тренд), центр - на месте
    tt = np.linspace(0, 1, n)
    for c in (0, 2):
        tr = W[0, c] + (W[-1, c] - W[0, c]) * tt if loop else W[0, c] * np.ones(n)
        W[:, c] = (W[:, c] - tr) * drift
        W[:, c] -= W[:, c].mean() * (1 if loop else 0)
    # в кадр родителя таза (корень с поворотом)
    pp = par[idx['pelvis']]; Gp = Gr[pp] if pp >= 0 else np.array([0, 0, 0, 1.0])
    W[:, 1] -= body.L['pelvis'][1]  # от позы связки
    loc = qrot(np.broadcast_to(qinv(Gp), (n, 4)), W)
    tra = loc  # смещение от точки таза в позе связки (как у клипов UAL - от позы покоя)
    rot = np.ascontiguousarray(np.transpose(L, (1, 0, 2)))
    for b in range(nb):  # непрерывность знака
        for f in range(1, n):
            if np.dot(rot[b, f], rot[b, f - 1]) < 0: rot[b, f] = -rot[b, f]
    return rot, tra, n, (n - 1) / fps, (s0, s1)
