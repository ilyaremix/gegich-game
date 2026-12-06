"""Этап 16: общий код оснастки новых моделей героя (витрина models.html).

Скелет: 65 костей игры (Quaternius UBC, имена UE, поза покоя - как у клипов Universal Animation Library) в том же порядке, плюс
кости-скрутки и помощники (EXTRA). Сетка привязывается в СВОЕЙ позе (A-поза MakeHuman / T-поза UBC), а узлы скелета хранят
позу покоя игры - поэтому на модели играют все клипы UAL без пересчёта, а кожа не мнётся двойной деформацией.

Кости-скрутки (как у Manny/Quinn в Unreal Engine 5): плечо - upperarm_twist_01/02 (у плечевого сустава и в середине),
предплечье - lowerarm_twist_03/02/01 (у локтя, в середине, у запястья). В клипах их нет - их крутит витрина (models.js twist):
поворот кисти вокруг оси предплечья раскладывается по длине предплечья, поворот плеча вокруг своей оси гасится у сустава.
Помощник плеча upperarm_helper (дочерний ключицы, в плечевом суставе) берёт половину поворота плеча - кожа дельты и подмышки
идёт за ним, а не рвётся между ключицей и плечом.
"""
import json, struct, sys, os, tempfile
from pathlib import Path
import numpy as np

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / 'assets' / 'people')); sys.path.insert(0, str(HERE.parent / 'assets' / 'chars'))
from retarget import rot_between, twist_to, mat_to_quat  # noqa: E402

# кость-скрутка/помощник: (имя, родитель, доля длины родителя до его дочерней кости)
EXTRA = []
for s in ('l', 'r'):
    EXTRA += [(f'upperarm_twist_01_{s}', f'upperarm_{s}', 0.12), (f'upperarm_twist_02_{s}', f'upperarm_{s}', 0.5),
              (f'lowerarm_twist_03_{s}', f'lowerarm_{s}', 0.15), (f'lowerarm_twist_02_{s}', f'lowerarm_{s}', 0.5),
              (f'lowerarm_twist_01_{s}', f'lowerarm_{s}', 0.85), (f'upperarm_helper_{s}', f'clavicle_{s}', 1.0)]
CHILD = {'upperarm': 'lowerarm', 'lowerarm': 'hand', 'clavicle': 'upperarm'}
# куда смотрит кость (имена UE): на какую дочернюю; вторичная ось - (кость a, кость b) - направление a-b у модели и у игры
AIM = {'pelvis': 'spine_01', 'spine_01': 'spine_02', 'spine_02': 'spine_03', 'spine_03': 'neck_01', 'neck_01': 'Head'}
SEC = {'pelvis': ('thigh_l', 'thigh_r'), 'spine_03': ('clavicle_l', 'clavicle_r'), 'spine_01': ('thigh_l', 'thigh_r'),
       'spine_02': ('thigh_l', 'thigh_r')}
for s in ('l', 'r'):
    AIM.update({f'clavicle_{s}': f'upperarm_{s}', f'upperarm_{s}': f'lowerarm_{s}', f'lowerarm_{s}': f'hand_{s}', f'hand_{s}': f'middle_01_{s}',
                f'thigh_{s}': f'calf_{s}', f'calf_{s}': f'foot_{s}', f'foot_{s}': f'ball_{s}', f'ball_{s}': f'ball_leaf_{s}'})
    SEC[f'hand_{s}'] = (f'index_01_{s}', f'pinky_01_{s}'); SEC[f'lowerarm_{s}'] = SEC[f'hand_{s}']
    for b in ('thigh', 'calf', 'foot', 'ball'): SEC[f'{b}_{s}'] = 'X'   # ось сгиба колена и стопы - поперёк тела (мировая x у модели и у игры)
    for f in ('thumb', 'index', 'middle', 'ring', 'pinky'):
        for k in (1, 2, 3): AIM[f'{f}_0{k}_{s}'] = f'{f}_0{k + 1}_{s}' if k < 3 else f'{f}_04_leaf_{s}'


def base_skeleton():
    """скелет игры: build.Body('m') из tools/assets/chars/build.py (UBC, плечи сужены как в игре)"""
    av = sys.argv; sys.argv = ['build', os.environ.get('CHARS_SRC', '/tmp/chars_src'), tempfile.mkdtemp()]
    try:
        import build  # noqa
    finally: sys.argv = av
    return build, build.Body('m')


def hinge_axes(build):
    """ось сгиба локтя в системе плечевой кости - для каждой стороны. По всем клипам UAL1: поворот предплечья ОТ ПОКОЯ, из него
    убрана скрутка вокруг оси предплечья (пронация в клипах UAL лежит на той же кости), главная ось оставшихся поворотов,
    без составляющей вдоль предплечья. (До 16.7 бралась ось полного поворота - в неё попадала пронация, ось сгиба была
    наклонена к руке на 25° и локоть гнулся вбок.)"""
    g = build.GLTF(Path(os.environ.get('CHARS_SRC', '/tmp/chars_src')) / 'ual' / 'UAL1.glb')
    J, _ = g.skin(); names = [g.nodes[i]['name'] for i in J]
    out = {}
    for s in ('l', 'r'):
        kl = g.nodes[J[names.index('lowerarm_' + s)]]; kh = g.nodes[J[names.index('hand_' + s)]]
        q0 = np.array(kl.get('rotation', [0, 0, 0, 1]), float); R0 = build.qmat(q0)
        ax = np.array(kh.get('translation'), float); ax /= np.linalg.norm(ax)      # ось предплечья в его системе
        rv = []
        for ch in g.animations().values():
            for nm, path, t, v in ch:
                if nm != 'lowerarm_' + s or path != 'rotation': continue
                for q in v:
                    q = q / np.linalg.norm(q); Rr = R0.T @ build.qmat(q)
                    w = np.sqrt(max(0.0, 1 + np.trace(Rr))) / 2
                    if w < 1e-6: continue
                    xyz = np.array([Rr[2, 1] - Rr[1, 2], Rr[0, 2] - Rr[2, 0], Rr[1, 0] - Rr[0, 1]]) / (4 * w)
                    qq = np.r_[xyz, w]; tw = np.r_[ax * np.dot(xyz, ax), w]; tw /= np.linalg.norm(tw)
                    # качание = q * twist^-1
                    sx, sy, sz, sw = (lambda a, b: np.r_[a[3] * b[:3] + b[3] * a[:3] + np.cross(a[:3], b[:3]), a[3] * b[3] - np.dot(a[:3], b[:3])])(qq, np.r_[-tw[:3], tw[3]])
                    ang = 2 * np.arccos(np.clip(abs(sw), -1, 1)); vec = np.array([sx, sy, sz]) * np.sign(sw)
                    if ang > 0.3: rv.append(vec / (np.linalg.norm(vec) + 1e-12) * ang)
        rv = np.array(rv); _, _, vt = np.linalg.svd(rv, full_matrices=False); a = vt[0]
        if np.dot(rv.mean(0), a) < 0: a = -a
        a = a - ax * np.dot(a, ax); a /= np.linalg.norm(a)
        out[s] = R0 @ a   # в системе родителя (плеча)
    return out


class Skel:
    """скелет модели: names, parent, t/r (поза покоя игры, локально), bind (4x4 мира в позе привязки), rest (4x4 мира в позе игры)"""
    pass


def fit(B, M, hinge=None):
    """B - скелет игры (Body), M - {имя UE: сустав модели в позе привязки (мир, м)}. Возвращает Skel (65 + EXTRA костей).
    Повороты Rc (поза модели -> поза игры) - наведением кости на дочернюю и доворотом по вторичной оси (как rocketbox.rerig)."""
    names, par, L = list(B.names), list(B.parent), B.L
    n = len(names); idx = {k: i for i, k in enumerate(names)}
    Wr = np.array([B.world[k][:3, :3] / np.linalg.norm(B.world[k][:3, :3], axis=0) for k in range(n)])   # поворот кости игры в мире
    Rc = [np.eye(3)] * n; Pc = np.zeros((n, 3)); P0 = np.zeros((n, 3)); have = np.zeros(n, bool)
    def depth(k):
        d = 0
        while par[k] >= 0: k = par[k]; d += 1
        return d
    order = sorted(range(n), key=depth)
    # суставы модели; чего нет у модели (листья пальцев, ball_leaf) - продолжение по пропорции игры
    for k in order:
        nm = names[k]
        if nm in M: P0[k] = M[nm]; have[k] = True
    for k in order:
        if have[k]: continue
        nm = names[k]; p = par[k]
        if p < 0: P0[k] = 0; continue
        pp = par[p]; sc = 1.0
        if pp >= 0 and have[p] and have[pp]: sc = np.linalg.norm(P0[p] - P0[pp]) / (np.linalg.norm(L[names[p]] - L[names[pp]]) + 1e-9)
        # направление - как у родителя в модели (палец продолжает фалангу), длина - по игре
        d = L[nm] - L[names[p]]
        if pp >= 0: d = rot_between(L[names[p]] - L[names[pp]], P0[p] - P0[pp]) @ d
        P0[k] = P0[p] + d * sc
    for k in order:
        nm = names[k]; p = par[k]; R = Rc[p] if p >= 0 else np.eye(3)
        Pc[k] = (Pc[p] + R @ (P0[k] - P0[p])) if p >= 0 else P0[k]
        c = AIM.get(nm)
        if c in idx:
            cur = R @ (P0[idx[c]] - P0[k]); tgt = L[c] - L[nm]; R2 = rot_between(cur, tgt) @ R
            sec = SEC.get(nm)
            if nm.startswith('upperarm') and hinge is not None:   # плечо: ось сгиба локтя модели -> ось сгиба игры
                s = nm[-1]; u = P0[idx['lowerarm_' + s]] - P0[k]; f = P0[idx['hand_' + s]] - P0[idx['lowerarm_' + s]]
                hm = np.cross(u, f)
                if np.linalg.norm(hm) > 0.1 * np.linalg.norm(u) * np.linalg.norm(f):   # локоть согнут > ~6° - ось сгиба видна
                    hg = Wr[k] @ hinge[s]
                    R2 = twist_to(R2, tgt, R2 @ hm, hg)
            elif sec == 'X':
                R2 = twist_to(R2, tgt, R2 @ np.array([1.0, 0, 0]), np.array([1.0, 0, 0]))
            elif sec and sec[0] in idx and sec[1] in idx:
                R2 = twist_to(R2, tgt, R2 @ (P0[idx[sec[0]]] - P0[idx[sec[1]]]), L[sec[0]] - L[sec[1]])
            R = R2
        Rc[k] = R
    Rc = np.array(Rc)
    # мир в позе игры (поворот игры, сустав - модели после Rc) и в позе привязки (Rc^T * поворот игры, сустав модели)
    rest = np.zeros((n, 4, 4)); bind = np.zeros((n, 4, 4))
    for k in range(n):
        rest[k] = np.eye(4); rest[k][:3, :3] = Wr[k]; rest[k][:3, 3] = Pc[k]
        bind[k] = np.eye(4); bind[k][:3, :3] = Rc[k].T @ Wr[k]; bind[k][:3, 3] = P0[k]
    # кости-скрутки и помощники
    for nm, pn, frac in EXTRA:
        p = idx[pn]; ch = idx[CHILD[pn.rsplit('_', 1)[0]] + '_' + pn[-1]]
        R = np.eye(4); R[:3, :3] = Wr[p]; R[:3, 3] = Pc[p] + frac * (Pc[ch] - Pc[p])
        Bm = np.eye(4); Bm[:3, :3] = Rc[p].T @ Wr[p]; Bm[:3, 3] = P0[p] + frac * (P0[ch] - P0[p])
        names.append(nm); par.append(p); idx[nm] = len(names) - 1
        rest = np.concatenate([rest, R[None]]); bind = np.concatenate([bind, Bm[None]])
        Rc = np.concatenate([Rc, Rc[p][None]]); P0 = np.concatenate([P0, Bm[None, :3, 3]])
    S = Skel(); S.names = names; S.parent = par; S.idx = idx; S.rest = rest; S.bind = bind; S.Rc = Rc; S.P0 = P0
    S.t, S.r = [], []
    for k in range(len(names)):
        p = par[k]; Lm = np.linalg.inv(rest[p]) @ rest[k] if p >= 0 else rest[k]
        q = mat_to_quat(Lm[:3, :3]); S.t.append(Lm[:3, 3].tolist()); S.r.append((q / np.linalg.norm(q)).tolist())
    return S


def seg_param(P, a, b):
    """доля проекции точек P на отрезок a->b (0 у a, 1 у b)"""
    d = b - a; return ((P - a) @ d) / (d @ d)


def hat3(t, c):
    """разбиение единицы по трём узлам c0 < c1 < c2 (кусочно-линейное): веса (3, N)"""
    t = np.asarray(t); w0 = np.clip((c[1] - t) / (c[1] - c[0]), 0, 1); w2 = np.clip((t - c[1]) / (c[2] - c[1]), 0, 1)
    return np.stack([w0, 1 - w0 - w2, w2])


def smoothstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


def reweight_shoulder(S, P, D, cloth=False, wide=1.0):
    """плечо заново (как правят веса руками): у плечевого сустава вершина делится между рукой и корпусом по положению вдоль оси
    плеча t (м от сустава, в позе привязки) - рукав и дельта идут за рукой, а не остаются «мешком» на ключице и груди; со стороны
    подмышки (к корпусу) корпус держит дольше. Доля руки у самого сустава - на помощник плеча (половина качания плеча).
    Дальше 13-19 см от сустава - прежние веса (плавно)."""
    i = S.idx; D = D.copy()
    for s in ('l', 'r'):
        Sj, Ej = S.P0[i['upperarm_' + s]], S.P0[i['lowerarm_' + s]]; a = (Ej - Sj) / np.linalg.norm(Ej - Sj)
        c = S.P0[i['spine_03']] - Sj; c -= a * np.dot(c, a); c /= np.linalg.norm(c)        # к корпусу, поперёк плеча
        d = P - Sj; t = d @ a; rv = d - np.outer(t, a); r = np.linalg.norm(rv, axis=1); cph = (rv @ c) / (r + 1e-9)
        t0, t1 = (-0.035, 0.045) if cloth else (-0.04 * wide, 0.06 * wide)
        A = smoothstep(t0, t1, t)
        A *= 1 - 0.65 * np.clip(cph, 0, 1) * (1 - smoothstep(0.03, 0.13, t))                 # подмышка: корпус держит дольше
        A *= 1 - smoothstep(0.09, 0.14, r - np.clip(t, 0, None) * 0.15)                      # далеко от оси руки (грудь, лопатка) - корпус
        if cloth:   # рукав ткани целиком за рукой: вершины, которые MakeHuman уже отдал плечу больше чем наполовину
            wa = D[:, [i[n + '_' + s] for n in ('upperarm', 'lowerarm')]].sum(1)
            A = np.maximum(A, smoothstep(0.3, 0.6, wa) * smoothstep(t0, t0 + 0.03, t))
        h = A * (1 - smoothstep(-0.02, 0.06, t)) * (0.6 if cloth else 0.75)                 # у самого сустава - помощник
        arm = A - h
        ka = [i[n + '_' + s] for n in ('upperarm', 'upperarm_twist_01', 'upperarm_twist_02', 'upperarm_helper')]
        kt = [i['clavicle_' + s], i['spine_03'], i['spine_02']]
        tor = D[:, kt]; ts = tor.sum(1, keepdims=True); tor = np.where(ts > 1e-6, tor / np.maximum(ts, 1e-9), np.array([0.6, 0.4, 0.0]))
        new = np.zeros_like(D); new[:, i['upperarm_' + s]] = arm; new[:, i['upperarm_helper_' + s]] = h; new[:, kt] = tor * (1 - A)[:, None]
        # только вершины, которые и раньше были за плечо, ключицу или корпус рядом с плечом
        own = D[:, ka + kt].sum(1); f = (1 - smoothstep(0.13, 0.19, np.linalg.norm(d, axis=1))) * (own > 0.5)
        if cloth: f = np.maximum(f, smoothstep(0.3, 0.6, wa) * smoothstep(-0.01, 0.05, t))   # рукав - до самого края, без «хвоста» веса корпуса
        rest = D.copy(); rest[:, ka + kt] = 0
        D = D * (1 - f[:, None]) + (new * own[:, None] + rest) * f[:, None]
    return D


def arm_weights(S, P, J, W, cloth=False, wide=1.0, I=None):
    """веса из сетки (J, W) -> плотные по костям S: плечо заново, сглаживание по соседям у плеч (без ступенек и складок),
    затем раскладка по скруткам"""
    nb = len(S.names); N = len(P); D = np.zeros((N, nb))
    for c in range(J.shape[1]): np.add.at(D, (np.arange(N), J[:, c]), W[:, c])
    D /= D.sum(1, keepdims=True) + 1e-12
    D = reweight_shoulder(S, P, D, cloth, wide)
    # вершины в одной точке (швы UV, сшитые края деталей ткани) - один вес на всех, иначе шов расходится щелью
    key = np.round(np.asarray(P) / 2e-4).astype(np.int64); _, wid = np.unique(key, axis=0, return_inverse=True); wid = wid.reshape(-1)
    G = wid.max() + 1; Dg = np.zeros((G, D.shape[1])); cnt = np.zeros(G); np.add.at(Dg, wid, D); np.add.at(cnt, wid, 1); D = Dg[wid] / cnt[wid, None]
    if I is not None:
        near = np.zeros(N, bool)
        for s in ('l', 'r'): near |= np.linalg.norm(P - S.P0[S.idx['upperarm_' + s]], axis=1) < 0.2
        D = smooth_weights(D, I, near, it=4, k=0.5, P=P)
    return split_arm_weights(S, P, D, None, helper=0)


def split_arm_weights(S, P, J, W, helper=0.5):
    """веса (N, k) по именам костей S -> + кости-скрутки. Вершины плеча: upperarm -> twist_01 (у сустава) / twist_02 / upperarm
    (у локтя); предплечья: lowerarm -> twist_03 / twist_02 / twist_01 (к запястью), сама lowerarm без весов.
    Помощник плеча: доля helper от веса плеча у сустава (t < 0.35) и доля helper*0.5 от веса ключицы у плечевого сустава
    переходит на upperarm_helper. Возвращает плотную матрицу весов (N, кости)."""
    nb = len(S.names); N = len(P)
    if W is None: D = J.copy()
    else:
        D = np.zeros((N, nb))
        for c in range(J.shape[1]): np.add.at(D, (np.arange(N), J[:, c]), W[:, c])
        D /= D.sum(1, keepdims=True) + 1e-12
    i = S.idx
    for s in ('l', 'r'):
        u, lo, h = i['upperarm_' + s], i['lowerarm_' + s], i['hand_' + s]
        a, b, c = S.P0[u], S.P0[lo], S.P0[h]
        # плечо
        t = seg_param(P, a, b); w = D[:, u].copy(); hw = hat3(t, (0.12, 0.5, 0.88))
        D[:, i['upperarm_twist_01_' + s]] += w * hw[0]; D[:, i['upperarm_twist_02_' + s]] += w * hw[1]; D[:, u] = w * hw[2]
        # предплечье
        t = seg_param(P, b, c); w = D[:, lo].copy(); hw = hat3(t, (0.15, 0.5, 0.85))
        D[:, i['lowerarm_twist_03_' + s]] += w * hw[0]; D[:, i['lowerarm_twist_02_' + s]] += w * hw[1]
        D[:, i['lowerarm_twist_01_' + s]] += w * hw[2]; D[:, lo] = 0
        # помощник плеча: у сустава часть веса скрутки_01 и ключицы
        if helper > 0:
            t = seg_param(P, a, b); near = np.clip(1 - t / 0.35, 0, 1) * (np.linalg.norm(P - a, axis=1) < 0.16)
            k1 = i['upperarm_twist_01_' + s]; m1 = D[:, k1] * helper * near; D[:, k1] -= m1
            kc = i['clavicle_' + s]; m2 = D[:, kc] * helper * 0.5 * near * (t > -0.4); D[:, kc] -= m2
            D[:, i['upperarm_helper_' + s]] += m1 + m2
    return D


def smooth_weights(D, I, mask, it=2, k=0.5, P=None):
    """сгладить веса по соседям сетки (I - треугольники) для вершин mask: снимает «ступеньки» весов на плече.
    Вершины в одной точке (швы UV - копии вершины) сглаживаются как одна - иначе сетка рвётся по шву."""
    N = len(D)
    if P is not None:
        key = np.round(P / 1e-5).astype(np.int64); _, wid = np.unique(key, axis=0, return_inverse=True); wid = wid.reshape(-1)
    else: wid = np.arange(N)
    G = wid.max() + 1; Dg = np.zeros((G, D.shape[1])); cnt = np.zeros(G); np.add.at(Dg, wid, D); np.add.at(cnt, wid, 1); Dg /= cnt[:, None]
    mg = np.zeros(G, bool); mg[wid[mask]] = True
    nb = [set() for _ in range(G)]
    for a, b, c in wid[I]:
        nb[a].update((b, c)); nb[b].update((a, c)); nb[c].update((a, b))
    rows = np.where(mg)[0]
    for _ in range(it):
        E = Dg.copy()
        for v in rows:
            n_ = list(nb[v] - {v})
            if n_: E[v] = (1 - k) * Dg[v] + k * Dg[n_].mean(0)
        Dg = E
    out = D.copy(); out[mask] = Dg[wid[mask]]
    return out


def top4(D):
    J = np.argsort(-D, axis=1)[:, :4]; W = np.take_along_axis(D, J, 1); W /= W.sum(1, keepdims=True) + 1e-12
    return J.astype(np.uint16), W.astype(np.float32)
