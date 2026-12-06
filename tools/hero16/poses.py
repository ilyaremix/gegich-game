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


# ---------------------------------------------------------------- 16.7: рука по анатомии
# Каждое положение руки считается так: кисть (точка и поворот) задана; плечевой и локтевой суставы - 2 звена, локоть может
# стоять где угодно на окружности вокруг линии «плечо - запястье» (угол phi), ключица чуть поднимается/выносится. Из всех
# вариантов берётся тот, где сгибы ближе всего к человеческим: локоть 0..140°, вращение плеча -65..+80°, пронация
# -75..+85°, кисть к ладони/к тылу 60/50°, к большому пальцу/к мизинцу 15/25°, рука не в корпусе. Чтобы движение было
# плавным, в анимации следующий кадр ищется рядом с предыдущим.
def thumb_loc(rig, s):
    f = norm(rig.t0[rig.idx['middle_01_' + s]]); t = rig.t0[rig.idx['index_01_' + s]] - rig.t0[rig.idx['pinky_01_' + s]]
    return norm(t - f * np.dot(t, f))


def palm_sign(rig, s):
    fl, nl, _ = hand_axes(rig, s); return np.sign(np.dot(nl, np.cross(fl, thumb_loc(rig, s))))


def anat(rig, s):
    """анатомия руки сейчас: elbow (сгиб, град), psi (вращение плеча, > 0 наружу), pron (> 0 пронация), wflex (> 0 к ладони),
    wdev (> 0 к большому пальцу), elev (подъём плеча от «рука вниз»)"""
    P = rig.P; I = rig.idx; R = rig.Rw
    S_, E, W = P('upperarm_' + s), P('lowerarm_' + s), P('hand_' + s)
    u = norm(E - S_); v = norm(W - E); h = norm(R[I['upperarm_' + s]] @ HINGE[s])
    flex = np.degrees(np.arccos(np.clip(np.dot(u, v), -1, 1)))
    if flex > 3 and np.dot(np.cross(u, v), h) < 0: flex = -flex
    Rc = R[I['spine_03']] @ rig_rest_world(rig)[I['spine_03']].T   # нейтраль - в системе груди (наклон и поворот корпуса не в счёт)
    d0 = Rc @ np.array([0, -1.0, 0]); h0 = Rc @ np.array([-1.0, 0, 0])
    href = rot_between(d0, u) @ h0 if np.dot(u, d0) > -0.97 else h0
    psi = sang(href, h, u) * (-1 if s == 'l' else 1)
    fl, _, _ = hand_axes(rig, s); Rh = R[I['hand_' + s]]
    fd = norm(Rh @ fl); thumb = norm(Rh @ thumb_loc(rig, s)); npalm = norm(np.cross(fd, thumb)) * palm_sign(rig, s)
    pron = sang(np.cross(h, v), thumb, v) * (1 if s == 'l' else -1)
    wflex = np.degrees(np.arcsin(np.clip(-np.dot(v, npalm), -1, 1)))
    wdev = np.degrees(np.arcsin(np.clip(-np.dot(v, thumb), -1, 1)))
    return dict(elbow=flex, psi=psi, pron=pron, wflex=wflex, wdev=wdev, elev=np.degrees(np.arccos(np.clip(np.dot(u, d0), -1, 1))))


def clav_angles(rig, s):
    """ключица: подъём и вынос вперёд от покоя (град), в системе груди"""
    I = rig.idx; R = rig.Rw; REST = rig_rest_world(rig); k3 = I['spine_03']; kc = I['clavicle_' + s]; d = norm(rig.t0[I['upperarm_' + s]])
    c0 = REST[kc] @ d; c1 = REST[k3] @ (R[k3].T @ R[kc] @ d)
    up = np.degrees(np.arcsin(np.clip(c1[1], -1, 1)) - np.arcsin(np.clip(c0[1], -1, 1)))
    fw = np.degrees(np.arcsin(np.clip(c1[2], -1, 1)) - np.arcsin(np.clip(c0[2], -1, 1)))
    return up, fw


def sang(a, b, ax):
    a = a - ax * np.dot(a, ax); b = b - ax * np.dot(b, ax)
    if np.linalg.norm(a) < 1e-9 or np.linalg.norm(b) < 1e-9: return 0.0
    a = norm(a); b = norm(b); return float(np.degrees(np.arctan2(np.dot(np.cross(a, b), ax), np.dot(a, b))))


def hand_rel(rig, s, v, h, pron=0.0, flex=0.0, dev=0.0):
    """поворот кисти в мире по предплечью: пронация от «большой палец вверх», сгиб к ладони, отклонение к большому пальцу (град)"""
    side = 1 if s == 'l' else -1
    thumb = axang(v, np.radians(pron) * side) @ norm(np.cross(h, v)); fd = v.copy()
    npalm = norm(np.cross(fd, thumb)) * palm_sign(rig, s)
    if flex:
        ax = norm(np.cross(fd, npalm)); Rf = axang(ax, np.radians(flex)); fd = Rf @ fd; thumb = Rf @ thumb
    if dev:
        ax = norm(np.cross(fd, thumb)); Rd = axang(ax, np.radians(dev)); fd = Rd @ fd; thumb = Rd @ thumb
    return aim(norm(rig.t0[rig.idx['middle_01_' + s]]), thumb_loc(rig, s), fd, thumb)


def torso_pen(rig, pts):
    """насколько точки внутри корпуса (капсула таз - шея, эллипс поперёк), м"""
    a = rig.P('pelvis') + np.array([0, 0.06, 0]); b = rig.P('neck_01') - np.array([0, 0.06, 0]); ax = b - a; L = np.linalg.norm(ax); ax /= L
    pen = 0.0
    for p in pts:
        t = np.clip(np.dot(p - a, ax), 0, L); d = p - (a + ax * t); r = np.hypot(d[0] / TORSO[0], np.hypot(d[1], d[2]) / TORSO[1])
        pen += max(0.0, 1 - r) * 0.1
    return pen


TORSO = (0.19, 0.17)   # полуширина и полуглубина корпуса + 4 см (толщина руки) - ось руки не должна заходить внутрь (UBC по сетке)
SOL = {}               # найденный угол локтя по ключу позы - следующий кадр ищется рядом (плавно)


def arm(rig, key, s, hand, pole, clav=(0, 0), **kw):
    k = (key, s); prev = SOL.get(k)
    r = arm_solve(rig, s, hand, pole, clav, phi0=None if prev is None else prev[0], span=np.pi if prev is None else np.radians(25),
                  step=np.radians(10 if prev is None else 5), rot0=None if prev is None else prev[1], **kw)
    SOL[k] = (r[1], r[4]); return r
def psi_fade(m, k):
    """вращение плеча вокруг оси у руки почти вертикально вверх не определено (глобус ISB: полюс) - от 140° его вес плавно до 0 к 172°"""
    return 1.0 if k != 'psi' else float(np.clip((172 - m['elev']) / 32, 0, 1))


COMFORT = dict(elbow=(-2, 140), psi=(-65, 80), pron=(-75, 85), wflex=(-50, 60), wdev=(-22, 8))
WEIGHT = dict(elbow=3.0, psi=1.0, pron=1.5, wflex=1.0, wdev=1.5)


def arm_solve(rig, s, hand, pole, clav=(0, 0), phi0=None, span=np.pi, step=np.radians(10), clav_free=0.06, extra=None, free=0.0, rot0=None, clav_hi=8):
    """hand: ('world', палец-центр ладони P, Rh) или ('rel', запястье W, pron, flex, dev). Возвращает (цена, phi, промах м, анатомия)"""
    I = rig.idx; ks = [I[b + '_' + s] for b in ('clavicle', 'upperarm', 'lowerarm', 'hand')]
    base = {k: rig.Rl[k].copy() for k in ks}; sg = 1 if s == 'l' else -1
    a = np.linalg.norm(rig.t0[I['lowerarm_' + s]]); b = np.linalg.norm(rig.t0[I['hand_' + s]])
    fl, nl, palm = hand_axes(rig, s); hu = HINGE[s]; kl = I['lowerarm_' + s]; hl = rig.R0[kl].T @ hu
    def place(phi, ce, cp, rv=(0, 0, 0)):
        for k in ks: rig.Rl[k] = base[k].copy()
        rig.fk(); rig.rotw('clavicle_' + s, axang([0, 1, 0], -sg * cp) @ axang([0, 0, 1], sg * ce))
        S_ = rig.P('upperarm_' + s)
        if hand[0] == 'world':
            Rh = hand[2]
            if any(rv): Rh = axang([1.0, 0, 0], rv[0]) @ axang([0, 1.0, 0], rv[1]) @ axang([0, 0, 1.0], rv[2]) @ Rh   # кисть поворачивается вокруг точки касания
            W = hand[1] - Rh @ palm
        elif hand[0] == 'dir': W = S_ + hand[1] * hand[2]; Rh = None   # направление и расстояние от плечевого сустава (после ключицы)
        else: W = hand[1]; Rh = None
        d = W - S_; L = np.linalg.norm(d); L2 = np.clip(L, abs(a - b) + 1e-3, a + b - 1e-4); dn = d / L
        al = np.arccos(np.clip((a * a + L2 * L2 - b * b) / (2 * a * L2), -1, 1))
        ref = pole - dn * np.dot(pole, dn)
        if np.linalg.norm(ref) < 1e-6: ref = np.cross(dn, [0, 0, 1.0])
        pp = axang(dn, phi) @ norm(ref)
        E = S_ + a * (np.cos(al) * dn + np.sin(al) * pp); W2 = S_ + dn * L2
        u = norm(E - S_); v = norm(W2 - E); h = np.cross(u, v)
        h = norm(h) if np.linalg.norm(h) > 1e-3 else norm(np.cross(u, -pp))
        rig.setw('upperarm_' + s, aim(rig.axis_local('upperarm_' + s, 'lowerarm_' + s), hu, u, h))
        rig.setw('lowerarm_' + s, aim(rig.axis_local('lowerarm_' + s, 'hand_' + s), hl, v, h))
        if Rh is None: Rh = hand_rel(rig, s, v, h, *hand[3 if hand[0] == 'dir' else 2:])
        rig.setw('hand_' + s, Rh)
        return np.linalg.norm(W - W2), S_, E, W2
    def cost(phi, ce, cp, rv=(0, 0, 0)):
        miss, S_, E, W = place(phi, ce, cp, rv); m = anat(rig, s); c = 0.0
        for k, (lo, hi) in COMFORT.items():
            x = m[k]; c += WEIGHT[k] * psi_fade(m, k) * ((max(0, lo - x) + max(0, x - hi)) / 10) ** 2
        cu, cf = clav_angles(rig, s)
        # 16.8: ключица почти не гуляет - иначе плечи на разной высоте (автор: «плечи на разной высоте, плечо уезжает»)
        c += 8.0 * (((max(0, -14 - cu) + max(0, cu - clav_hi)) / 10) ** 2 + ((max(0, -14 - cf) + max(0, cf - 20)) / 10) ** 2)
        pts = [E] + [E + (W - E) * t for t in (0.33, 0.66, 1.0)] + [S_ + (E - S_) * 0.8]
        c += 400 * torso_pen(rig, pts) + 2000 * miss ** 2
        c += 0.05 * (phi / np.pi) ** 2 + 25 * ((ce - clav[0]) ** 2 + (cp - clav[1]) ** 2)
        if phi0 is not None: c += 60 * (phi - phi0) ** 2   # 16.7: в движении локоть не перескакивает (у руки вверх локоть «крутился» 60°/кадр)
        if free: c += 0.4 * sum((x / free) ** 2 for x in rv)
        if extra: c += extra(rig, s, m)
        return c, m, miss
    c0 = phi0 if phi0 is not None else 0.0
    phis = np.arange(c0 - span, c0 + span + 1e-6, step)
    cls = [(clav[0] + dce, clav[1] + dcp) for dce in (-clav_free, 0, clav_free) for dcp in (-clav_free, 0, clav_free)] if clav_free else [tuple(clav)]
    best = None
    for ph in phis:
        for ce, cp in cls:
            c, m, miss = cost(ph, ce, cp)
            if best is None or c < best[0]: best = (c, ph, ce, cp, m, miss)
    # уточнение (покоординатный спуск; у свободной кисти - ещё 3 поворота вокруг точки касания)
    x = np.array([best[1], best[2], best[3], 0.0, 0.0, 0.0]) if rot0 is None else np.r_[best[1:4], rot0]
    if rot0 is not None: best = (cost(x[0], x[1], x[2], x[3:])[0],) + best[1:]
    c = best[0]; st = np.array([step / 2, clav_free / 2, clav_free / 2, free / 2, free / 2, free / 2])
    for _ in range(14):
        imp = False
        for j in range(6):
            if st[j] <= 1e-4: continue
            for dd in (st[j], -st[j]):
                y = x.copy(); y[j] += dd; c2 = cost(y[0], y[1], y[2], y[3:])[0]
                if c2 < c: c, x, imp = c2, y, True; break
        if not imp: st /= 2
    c, m, miss = cost(x[0], x[1], x[2], x[3:])
    return c, x[0], miss, m, x[3:]


ARMB = ('clavicle', 'upperarm', 'lowerarm', 'hand') + tuple(f'{F}_0{j}' for F in ('thumb', 'index', 'middle', 'ring', 'pinky') for j in (1, 2, 3))


def mirror_arm(rig, src='l'):
    """16.8: другая рука - зеркалом этой (в системе груди): у симметричных поз плечи на одной высоте, руки одинаковые"""
    dst = 'r' if src == 'l' else 'l'; REST = rig_rest_world(rig); k3 = rig.idx['spine_03']; Mx = np.diag([-1.0, 1, 1])
    rig.fk(); C = rig.Rw[k3] @ REST[k3].T
    D = {b: (C.T @ rig.Rw[rig.idx[f'{b}_{src}']]) @ REST[rig.idx[f'{b}_{src}']].T for b in ARMB if f'{b}_{src}' in rig.idx}
    for b in ARMB:   # по порядку от ключицы к пальцам (родитель раньше)
        if b not in D or f'{b}_{dst}' not in rig.idx: continue
        k = rig.idx[f'{b}_{dst}']; rig.setw(f'{b}_{dst}', C @ (Mx @ D[b] @ Mx) @ REST[k])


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
    # 16.8: наклон вперёд - вокруг поперечной оси самой груди (у стойки UAL корпус повёрнут на 13°: наклон вокруг мировой оси x
    # заваливал корпус вбок - плечи на разной высоте)
    k3 = rig.idx['spine_03']; lat = (rig.Rw[k3] @ rig_rest_world(rig)[k3].T) @ np.array([1.0, 0, 0]); lat[1] = 0; lat = norm(lat)
    for b, k in (('spine_01', 0.3), ('spine_02', 0.35), ('spine_03', 0.35)):
        rig.rotw(b, axang([0, 1, 0], -twist * k * D2R) @ axang(lat, lean * k * D2R))
    # голова прямо: шея гасит наклон, взгляд вперёд
    rig.fk(); Rn = rig.Rw[rig.idx['neck_01']]
    rig.setw('Head', axang([1, 0, 0], head_down * D2R) @ axang([0, 1, 0], -twist * 0.0 * D2R) @ head0)
    rig.fk()


# ---------------------------------------------------------------- оружие: оси держателя z - ствол, y - верх, x - влево (у стрелка)
GUN = {'ak': dict(grip=[0, -0.085, -0.07], sup=[0, -0.03, 0.235], stock=[0, -0.01, -0.362], muzzle=[0, 0.012, 0.43], sight=[0, 0.067, 0.05], grip_ang=4),
       'deagle': dict(grip=[0, -0.08, -0.045], sup=[0.048, -0.05, -0.04], stock=[0, -0.02, -0.075], muzzle=[0, 0.058, 0.205], sight=[0, 0.09, -0.06], grip_ang=4)}


def wframe(origin, fwd, up_hint):
    z = norm(fwd); x = norm(np.cross(up_hint, z)); y = np.cross(z, x)
    M = np.eye(4); M[:3, 0] = x; M[:3, 1] = y; M[:3, 2] = z; M[:3, 3] = origin; return M


def pt(M, p): return M[:3, :3] @ np.asarray(p, float) + M[:3, 3]


def grip_hand(rig, gid):
    """правая кисть на рукояти: пальцы вдоль ствола с наклоном рукояти вниз, ладонь смотрит влево (на рукоять), центр ладони - справа
    от рукояти. Возвращает H - кисть в осях оружия (4x4); матрица держателя в кисти = H^-1"""
    g = GUN[gid]; fl, nl, palm = hand_axes(rig, 'r'); be = g['grip_ang'] * D2R
    f = norm(np.array([0.04, -np.sin(be), np.cos(be)]))      # 16.7: ось кисти почти вдоль ствола (рукоять наклонена назад - кулак так и держит)
    n = np.array([1.0, 0.0, 0]); Rh = aim(fl, nl, f, n)
    pc = np.asarray(g['grip']) + np.array([-0.022, 0.018, -0.005])
    H = np.eye(4); H[:3, :3] = Rh; H[:3, 3] = pc - Rh @ palm; return H


def ribs(rig):
    """правый локоть у рёбер: насколько дальше от корпуса (0 - у рёбер)"""
    E = rig.P('lowerarm_r'); a_ = rig.P('pelvis') + np.array([0, 0.06, 0]); b_ = rig.P('neck_01'); ax = norm(b_ - a_)
    dd = E - (a_ + ax * np.dot(E - a_, ax)); rr = np.hypot(dd[0] / (TORSO[0] - 0.04), np.hypot(dd[1], dd[2]) / (TORSO[1] - 0.04))
    return max(0.0, rr - 1.5)


def place_gun(rig, gid, M, sup='rifle', extra_r=None, free_r=0.12):
    """оружие в мире M: правая кисть по хвату, левая - на цевье (sup='rifle') или обхват правого кулака (sup='pistol')"""
    H = grip_hand(rig, gid); Hw = M @ H; g = GUN[gid]   # H: кисть в осях оружия; M меняется на месте (по кисти)
    fl, nl, palm = hand_axes(rig, 'r')
    Rh = Hw[:3, :3]; palm_w = Hw[:3, :3] @ palm + Hw[:3, 3]
    x, y, z = M[:3, 0], M[:3, 1], M[:3, 2]
    if sup == 'pistol' and extra_r is None: extra_r = lambda r_, s_, m_: 300 * max(0.0, r_.P('lowerarm_r')[1] - (r_.P('hand_r')[1] - 0.04)) ** 2
    miss_r = arm(rig, 'gun' + gid + sup, 'r', ('world', palm_w, Rh), ELB_R, CLAV_R, free=free_r, extra=extra_r)[2]
    # оружие висит на правой кисти (витрина и игра): после доворота кисти - оружие по фактической кисти
    kh = rig.idx['hand_r']; Hn = np.eye(4); Hn[:3, :3] = rig.Rw[kh]; Hn[:3, 3] = rig.Pw[kh]
    M[:] = Hn @ np.linalg.inv(H)
    if sup == 'rifle':   # 16.7: левая обхватывает цевьё слева, как палку: ладонь вправо (на цевьё), большой палец сверху, пальцы вперёд-вниз под цевьё
        sp = pt(M, g['sup']) + x * 0.03 - y * 0.012
        n = norm(-x + y * 0.25); f = norm(z * 0.75 - y * 0.55 - x * 0.1); f = norm(f - n * np.dot(f, n))
    else:                # 16.7: левая обхватывает правый кулак слева: пальцы вперёд-вправо-вниз под спусковой скобой, ладонь вправо
        sp = pt(M, g['sup']) + x * 0.01
        f = norm(z * 0.7 - x * 0.35 - y * 0.6); n = -x - f * np.dot(-x, f); n = norm(n)
    fl_, nl_, _ = hand_axes(rig, 'l'); RhL = aim(fl_, nl_, f, n)
    # 16.7: запястье опоры - ровнее; 16.8: локоть опорной руки ниже запястья (у пистолета левая задиралась локтем к плечу)
    elb_low = lambda r_, s_: 300 * max(0.0, r_.P('lowerarm_' + s_)[1] - (r_.P('hand_' + s_)[1] - 0.04)) ** 2
    wrist = lambda r_, s_, m_: 1.5 * (max(0.0, -m_['wflex'] - 20) / 10) ** 2 + 1.0 * (max(0.0, -m_['wdev'] - 12) / 10) ** 2 + (elb_low(r_, s_) if sup == 'pistol' else 0.0)
    miss_l = arm(rig, 'gun' + gid + sup, 'l', ('world', sp, RhL), ELB_L, CLAV_L, free=0.8, extra=wrist)[2]   # левая кисть подстраивается на опоре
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
    frames = []; SOL.clear(); sol0 = None
    for i in range(int(sec * fps) + 1):
        ph = np.sin(2 * np.pi * i / (sec * fps))
        if sol0 is not None: SOL.clear(); SOL.update(sol0)   # 16.7: каждый кадр - от решения первого (без дрейфа по кадрам)
        build_pose(rig, ph)
        if sol0 is None: sol0 = dict(SOL)
        frames.append(snapshot(rig))
    SOL.clear(); SOL.update(sol0)
    return frames


CUR = None


def make_all(key, path):
    global CUR, ELB_R, ELB_L, CLAV_R, CLAV_L
    rig = Rig(path); CUR = rig; out = {'clips': {}, 'gun': {}, 'pts': {}, 'report': {}}; SOL.clear()
    def base(r, ph=0.0, lean=0.0, knees=0.0, twist=0.0, sym=False):
        # 16.8: sym - ровная симметричная стойка (поза покоя: корпус прямо, стопы рядом) для симметричных поз; иначе - кадр стойки UAL
        r.Rl = r.R0.copy(); r.tl = r.t0.copy()
        if not sym: idle_frame(r, 0.0)
        body(r, lean=lean, knees=knees, twist=twist)
        if ph: r.rotw('spine_03', axang([1, 0, 0], -0.008 * ph)); r.rotw('clavicle_l', axang([0, 0, 1], 0.006 * ph)); r.rotw('clavicle_r', axang([0, 0, 1], -0.006 * ph))
    # ---- тяжёлые позы рук
    def p_forward(r, ph):   # руки вперёд на высоте плеч, ладони вниз-внутрь
        base(r, ph, sym=True)
        for s_, sg in (('l', 1),):   # 16.8: левая расчётом, правая - зеркалом (плечи на одной высоте)
            L_ = np.linalg.norm(r.t0[r.idx['lowerarm_' + s_]]) + np.linalg.norm(r.t0[r.idx['hand_' + s_]])
            arm(r, 'fwd', s_, ('dir', norm(np.array([-sg * 0.03, -0.04, 1.0])), L_ * 0.996, 60, 0, 0), np.array([0, -1.0, -0.2]), (0.04, 0.15)); curl(r, s_, 0.25, 0.3, 0.25)
        mirror_arm(r, 'l')
    def p_cross(r, ph):     # руки скрещены на груди: правое предплечье поверх левого, кулаки у чужого локтя
        base(r, ph, sym=True); ch = r.P('spine_03')
        for k_ in [k_ for k_ in SOL if k_[0] == 'cross']: del SOL[k_]   # каждый кадр - одинаково с нуля (без дрейфа между кадрами)
        def apart(o):   # 16.7: предплечье и кулак не входят в другое предплечье (оси дальше 8,5 см, костяшки - дальше 5 см)
            def f(r_, s_, m_):
                A, B = r_.P('lowerarm_' + s_), r_.P('hand_' + s_); C, D = r_.P('lowerarm_' + o), r_.P('hand_' + o)
                K = r_.P('middle_01_' + s_)
                seg = lambda X, Y, Z: np.linalg.norm(X - (Y + (Z - Y) * np.clip(np.dot(X - Y, Z - Y) / np.dot(Z - Y, Z - Y), 0, 1)))
                dmin = min(seg(A + (B - A) * t, C, D) for t in np.linspace(0, 1, 7))
                return 3000 * max(0.0, 0.085 - dmin) ** 2 + 3000 * max(0.0, 0.05 - seg(K, C, D)) ** 2
            return f
        for it in range(2):
            for s_, sg, dz, dy, o in (('l', 1, 0.19, -0.06, 'r'), ('r', -1, 0.24, 0.0, 'l')):
                W = ch + np.array([-sg * (0.08 if s_ == 'l' else 0.07), -0.03 + dy, dz])
                arm(r, 'cross', s_, ('rel', W, 75, 10, 0), np.array([sg * 0.5, -1.0, 0.1]), (0.0, 0.2), clav_free=0.0, extra=apart(o) if it else None)
        for s_ in 'lr': curl(r, s_, 0.5, 0.5, 0.35)
    def p_up(r, ph):        # руки вверх, ладони друг к другу
        base(r, ph, sym=True)
        for s_, sg in (('l', 1),):   # 16.8: левая расчётом, правая - зеркалом
            L_ = np.linalg.norm(r.t0[r.idx['lowerarm_' + s_]]) + np.linalg.norm(r.t0[r.idx['hand_' + s_]])
            arm(r, 'up', s_, ('dir', norm(np.array([sg * 0.04, 1.0, 0.04])), L_ * 0.99, 0, 0, 0), np.array([sg * 1.0, 0, -0.3]), (0.38, 0.0), clav_hi=40); curl(r, s_, 0.2, 0.25, 0.2)
        mirror_arm(r, 'l')
    def p_back(r, ph):      # кисти сцеплены за спиной на пояснице
        base(r, ph, sym=True); pel = r.P('pelvis')
        for s_, sg in (('l', 1),):
            W = pel + np.array([sg * 0.06, 0.06, -0.2])
            arm(r, 'back', s_, ('rel', W, 20, 0, 0), np.array([sg * 0.8, -0.3, -0.6]), (0.06, -0.12)); curl(r, s_, 0.6, 0.6, 0.4)
        mirror_arm(r, 'l')
    for name, fn in (('p_forward', p_forward), ('p_cross', p_cross), ('p_up', p_up), ('p_back', p_back)):
        out['clips'][name] = pack(breathe(rig, fn), 2)
    # ---- оружие
    for gid in ('ak', 'deagle'):
        H = grip_hand(rig, gid); Gl = np.linalg.inv(H)
        out['gun'][gid] = [round(float(x), 6) for x in Gl.reshape(-1)]   # Matrix4.set(...) - по строкам
        out['pts'][gid] = {k: GUN[gid][k] for k in ('muzzle', 'stock', 'sup', 'grip')}
    # 16.7: параметры поз с оружием (в пределах схемы автора) подбираются так, чтобы суставы были человеческими
    PW = {'ak_ready': dict(yaw=-8.0, cant=0.0, twist=14.0, sx=0.045, fwd=0.06, pitch=34.0),
          'ak_aim': dict(cant=0.0, twist=30.0, sx=0.045, fwd=0.06, roll=8.0, nod=6.0, shrug=0.08, yaw=0.0, pitch=0.0),
          'pistol_ready': dict(cant=0.0, twist=0.0, hy=1.16, fwd=0.40, pitch=40.0, hx=0.0),
          'pistol_aim': dict(cant=0.0, twist=0.0, hy=0.0, fwd=0.5, pitch=0.0, hx=0.0)}
    RANGE = {'ak_ready': dict(yaw=(-15, 0), cant=(-5, 5), twist=(0, 35), sx=(0.03, 0.06), fwd=(0.04, 0.08), pitch=(30, 40)),
             'ak_aim': dict(cant=(-5, 5), twist=(25, 45), sx=(0.03, 0.06), fwd=(0.04, 0.08), roll=(0, 15), nod=(0, 12), shrug=(0, 0.2), yaw=(-2, 2), pitch=(-1.5, 1.5)),
             'pistol_ready': dict(cant=(-5, 5), twist=(-10, 20), hy=(1.12, 1.20), fwd=(0.30, 0.40), pitch=(35, 45), hx=(-0.04, 0.04)),
             'pistol_aim': dict(cant=(-5, 5), twist=(-10, 25), fwd=(0.40, 0.62), hx=(-0.05, 0.05))}
    def ak_pose(r, ph, aim=False):
        """16.7: приклад - в плечевом кармане (у плечевого сустава: 4,5 см внутрь, 6 см вперёд, в системе груди); в прицеле
        прицел - перед правым глазом: корпус развёрнут вправо (стойка «боком»), голова - щекой к прикладу; правый локоть
        в стойке - у рёбер. Наклон оружия вбок - не больше 5°."""
        global ELB_R, ELB_L, CLAV_R, CLAV_L
        q = PW['ak_aim' if aim else 'ak_ready']
        base(r, ph, lean=8 if not aim else 4, knees=13, twist=q['twist'])
        k3 = r.idx['spine_03']; Rc = r.Rw[k3] @ rig_rest_world(r)[k3].T
        if aim:
            r.rotw('Head', axang([0, 0, 1], -q['roll'] * D2R) @ axang([1, 0, 0], q['nod'] * D2R))
            ELB_R = np.array([-0.7, -1, -0.2]); ELB_L = np.array([0.5, -1, 0.1]); CLAV_R = (q['shrug'], 0.05); CLAV_L = (0.0, 0.12)
        else:
            ELB_R = np.array([-0.2, -1, -0.4]); ELB_L = np.array([0.6, -1, 0.0]); CLAV_R = (-0.03, 0.05); CLAV_L = (0.0, 0.1)
        # ключица правой (плечевой карман поднимается/выходит вперёд вместе с ней) - ставится до расчёта кармана
        r.rotw('clavicle_r', axang([0, 1, 0], CLAV_R[1]) @ axang([0, 0, 1], -CLAV_R[0]))
        pocket = r.P('upperarm_r') + Rc @ np.array([q['sx'], -0.02, q['fwd']])
        if not aim:
            pitch = q['pitch'] * D2R; yaw = q['yaw'] * D2R
            d = np.array([np.sin(yaw) * np.cos(pitch), -np.sin(pitch), np.cos(yaw) * np.cos(pitch)])
            M = wframe(np.zeros(3), d, axang(d, q['cant'] * D2R) @ np.array([0, 1.0, 0]))
            st = pocket.copy(); st[1] = 1.40
            M[:3, 3] = st - M[:3, :3] @ np.asarray(GUN['ak']['stock'])
        else:
            kh = r.idx['Head']; off = rig_rest_world(r)[kh].T @ np.array([-0.032, 0.09, 0.09])   # правый глаз (покой: от кости головы)
            eye = r.P('Head') + r.Rw[kh] @ off
            d = axang([0, 1.0, 0], q.get('yaw', 0.0) * D2R) @ axang([1.0, 0, 0], q.get('pitch', 0.0) * D2R) @ np.array([0.0, 0, 1.0])
            M = wframe(np.zeros(3), d, axang(d, q['cant'] * D2R) @ np.array([0, 1.0, 0]))
            R_ = M[:3, :3]; sg_ = R_ @ np.asarray(GUN['ak']['sight']); st_ = R_ @ np.asarray(GUN['ak']['stock'])
            st_ = st_ + R_ @ np.array([0, -0.05, 0])   # плечо упирается в середину затыльника (на 5 см ниже оси ствола)
            o = np.array([eye[0] - sg_[0], eye[1] - 0.012 - sg_[1], pocket[2] - st_[2]])
            M[:3, 3] = o
        r.rotw('clavicle_r', np.linalg.inv(axang([0, 1, 0], CLAV_R[1]) @ axang([0, 0, 1], -CLAV_R[0])))   # arm() ставит ключицу сам
        r.gap = float(np.linalg.norm((pt(M, np.asarray(GUN['ak']['stock']) + [0, -0.05, 0]) - pocket)[:2])) if aim else 0.0   # затыльник от кармана (x, y)
        _, mr, ml = place_gun(r, 'ak', M, 'rifle', extra_r=None if aim else (lambda r_, s_, m_: 6.0 * ribs(r_)), free_r=0.05 if aim else 0.12)   # в прицеле кисть почти не доворачивается - ствол по прицельной линии
        curl(r, 'r', 1.15, 1.3, 0.9, thumb=(0.5, 0.45, 0.4), index=(0.25, 0.15, 0.1))
        curl(r, 'l', 0.85, 0.95, 0.7, thumb=(0.2, 0.3, 0.2))
        r.gunM = M; r.miss = (mr, ml)
    def pistol_pose(r, ph, aim=False):
        global ELB_R, ELB_L, CLAV_R, CLAV_L
        q = PW['pistol_aim' if aim else 'pistol_ready']
        base(r, ph, lean=8 if not aim else 5, knees=13, twist=q['twist'])
        ch = (r.P('upperarm_r') + r.P('upperarm_l')) / 2
        if not aim:
            pitch = q['pitch'] * D2R; d = np.array([0, -np.sin(pitch), np.cos(pitch)])
            hands = np.array([q['hx'], q['hy'], ch[2] + q['fwd']])
            ELB_R = np.array([-0.55, -1, -0.15]); ELB_L = np.array([0.55, -1, -0.15]); CLAV_R = (-0.02, 0.1); CLAV_L = (-0.02, 0.1)
        else:
            eye = r.P('Head') + np.array([0, 0.09, 0.09]); d = np.array([0, 0, 1.0])
            hands = np.array([q['hx'], eye[1] - 0.1, ch[2] + q['fwd']])
            ELB_R = np.array([-0.4, -1, 0]); ELB_L = np.array([0.4, -1, 0]); CLAV_R = (0.0, 0.18); CLAV_L = (0.0, 0.18)
        M = wframe(np.zeros(3), d, axang(d, q['cant'] * D2R) @ np.array([0, 1.0, 0]))
        mid = (np.asarray(GUN['deagle']['grip']) + np.asarray(GUN['deagle']['sup'])) / 2   # середина между кистями - по центру тела
        M[:3, 3] = hands - M[:3, :3] @ mid
        _, mr, ml = place_gun(r, 'deagle', M, 'pistol')
        curl(r, 'r', 1.25, 1.35, 0.9, thumb=(0.4, 0.35, 0.3), index=(0.45, 0.35, 0.2))
        curl(r, 'l', 1.1, 1.2, 0.8, thumb=(0.15, 0.2, 0.15))
        r.gunM = M; r.miss = (mr, ml)
    def band(x, lo, hi, k=1.0): return k * ((max(0, lo - x) + max(0, x - hi)) / 10) ** 2
    # 16.7: + ствол по схеме автора (кисть на рукояти может довернуться - оружие идёт за ней, поэтому угол ствола - в цене)
    SPEC = {'ak_ready': lambda q, r: band(q['elbowL'], 148, 176) + 20 * ribs(r) + band(q['down'], 31, 39, 4) + band(q['yaw'], -15, 0, 1),
            'ak_aim': lambda q, r: band(q['elbowL'], 110, 165) + 3000 * max(0.0, r.gap - 0.02) ** 2 + band(q['down'], -2, 2, 20) + band(q['yaw'], -2, 2, 20),
            'pistol_ready': lambda q, r: band(q['elbowL'], 108, 132) + band(q['elbowR'], 108, 132) + band(q['down'], 36, 44, 4) + band(q['yaw'], -4, 4, 2),
            'pistol_aim': lambda q, r: band(q['elbowL'], 148, 178) + band(q['elbowR'], 150, 178) + band(q['down'], -2, 2, 4) + band(q['yaw'], -2, 2, 4)}
    FN = {'ak_ready': lambda r, ph: ak_pose(r, ph), 'ak_aim': lambda r, ph: ak_pose(r, ph, True),
          'pistol_ready': lambda r, ph: pistol_pose(r, ph), 'pistol_aim': lambda r, ph: pistol_pose(r, ph, True)}
    def tune(name):
        q = PW[name]; rg = RANGE[name]
        def score():
            SOL.clear(); FN[name](rig, 0.0); rep = report(rig, name)
            return 30 * rep['anat_cost'] + SPEC[name](rep, rig) + 4000 * sum(x / 100 for x in rep['miss_cm']) ** 2
        best = score()
        for it in range(2):
            for k, (lo, hi) in rg.items():
                stp = (hi - lo) / 4
                while stp > (hi - lo) / 40:
                    moved = False
                    for dd in (stp, -stp):
                        old = q[k]; q[k] = float(np.clip(old + dd, lo, hi))
                        if q[k] == old: continue
                        sc_ = score()
                        if sc_ < best: best = sc_; moved = True; break
                        q[k] = old
                    if not moved: stp /= 2
        SOL.clear(); return best
    tuned = {n: round(tune(n), 3) for n in PW}
    out['tune'] = {n: {k: round(float(v), 3) for k, v in PW[n].items()} for n in PW}; out['tune']['score'] = tuned
    for name, fn in (('ak_ready', lambda r, ph: ak_pose(r, ph)), ('ak_aim', lambda r, ph: ak_pose(r, ph, True)),
                     ('pistol_ready', lambda r, ph: pistol_pose(r, ph)), ('pistol_aim', lambda r, ph: pistol_pose(r, ph, True))):
        out['clips'][name] = pack(breathe(rig, fn), 2); out['clips'][name]['gun'] = 'ak' if name.startswith('ak') else 'deagle'
        fn(rig, 0.0); out['report'][name] = report(rig, name)
    # ---- проверочные движения: подъём рук на 180° (вперёд, потом в сторону) и пронация-супинация предплечья
    frames = []; fps = 20; T = 8.0
    for i in range(int(T * fps) + 1):
        t = i / fps; base(rig, sym=True)
        for s, sg in (('r', -1), ('l', 1)):
            ph = t / T * 2; k = (1 - np.cos(np.pi * (ph % 1) * 2)) / 2; el = k * np.pi * 0.97
            S_ = rig.P('upperarm_' + s); a_ = np.linalg.norm(rig.t0[rig.idx['lowerarm_' + s]]) + np.linalg.norm(rig.t0[rig.idx['hand_' + s]])
            d0_ = norm(np.array([sg * 0.12, -1.0, 0.04]))   # рука вниз - чуть в сторону от бедра
            if ph < 1:   # вперёд и вверх, большой палец вверх, локоть (олекранон) поворачивается с рукой
                dirv = axang([1, 0, 0], -el) @ d0_; pole = axang([1, 0, 0], -el) @ np.array([0, 0, -1.0]); pr = 0
            else:        # в сторону: до 90° ладонь вниз, выше - ладони к голове
                dirv = axang([0, 0, 1], sg * el) @ d0_; pole = np.array([0, 0, -1.0])
                pr = 85 * min(1, el / (np.pi / 2)) * (1 - max(0, (el - np.pi / 2) / (np.pi / 2)))
            clav = (max(0.0, el - 0.5) * 0.28, 0.0)
            arm(rig, 'arm180', s, ('dir', dirv, a_ * 0.985, pr, 0, 0), pole, clav, clav_free=0.05, clav_hi=40)
            curl(rig, s, 0.2, 0.25, 0.2)
        frames.append(snapshot(rig))
    out['clips']['arm180'] = pack(frames, fps)
    frames = []; T = 6.0
    for i in range(int(T * fps) + 1):
        t = i / fps; base(rig, sym=True); pr = 78 * np.sin(2 * np.pi * t / T)
        for s, sg in (('r', -1), ('l', 1)):
            S_ = rig.P('upperarm_' + s); W = S_ + np.array([-sg * 0.06, -0.27, 0.28])
            arm(rig, 'twist90', s, ('rel', W, pr, 0, 0), np.array([-sg * 0.3, -1.0, -0.4]), (0.0, 0.05), clav_free=0.0)
            curl(rig, s, 0.3, 0.35, 0.25)
        frames.append(snapshot(rig))
    out['clips']['twist90'] = pack(frames, fps)
    return out


# ---------------------------------------------------------------- 16.7: клипы UAL с локтем-петлёй
# В исходных клипах UAL (мокап) предплечье выходит из плоскости сгиба локтя на 15-50° (стойка 20-30°, удары до 50°) - локоть
# гнётся вбок, плечо крутится вокруг оси до 140°. Для каждого кадра: запястье, ладонь и пальцы - как в клипе, ключица - как в
# клипе; плечо и предплечье ставятся заново 2 звеньями с локтем-петлёй, локоть - как можно ближе к исходному, при этом сгибы
# в пределах человеческих (та же цена, что у поз), кисть может довернуться до 20° (выпрямить запястье). Рывки клипа (удар на
# 1 кадр 60-95°) сглаживаются до этого - как cleanClips в витрине.
UALFIX = {'idle': ('UAL1', 'Idle_Loop', 20, 1), 'walk': ('UAL1', 'Walk_Loop', 30, 1), 'jog': ('UAL1', 'Jog_Fwd_Loop', 30, 1),
          'sprint': ('UAL1', 'Sprint_Loop', 30, 1), 'aim': ('UAL1', 'Pistol_Idle_Loop', 20, 1), 'shoot': ('UAL1', 'Pistol_Shoot', 30, 0),
          'reload': ('UAL1', 'Pistol_Reload', 30, 0), 'guard': ('UAL1', 'PunchKick_Enter', 30, 0), 'jab': ('UAL1', 'Punch_Jab', 30, 0),
          'cross': ('UAL1', 'Punch_Cross', 30, 0), 'hook': ('UAL2', 'Melee_Hook', 30, 0), 'upper': ('UAL2', 'Melee_Uppercut', 30, 0)}


def _sample(times, vals, ts, quat):
    i = np.clip(np.searchsorted(times, ts, side='right') - 1, 0, len(times) - 1); j = np.minimum(i + 1, len(times) - 1)
    den = np.where(times[j] > times[i], times[j] - times[i], 1); f = np.clip((ts - times[i]) / den, 0, 1)[:, None]
    a = vals[i]; b = vals[j]
    if quat:
        d = np.sum(a * b, 1); b = np.where((d < 0)[:, None], -b, b); r = a * (1 - f) + b * f; return r / np.linalg.norm(r, axis=1, keepdims=True)
    return a * (1 - f) + b * f


def despike(q, fps, loop):
    """как cleanClips (витрина): шаг > 26° за кадр (30 к/с), или > 18° и втрое больше обычного, или резкая смена скорости - [1 2 1]"""
    q = q.copy(); n = len(q)
    for k in range(1, n):
        if np.dot(q[k], q[k - 1]) < 0: q[k] = -q[k]
    if n < 5: return q
    ang = lambda i, j: np.degrees(2 * np.arccos(np.clip(abs(np.dot(q[i], q[j])), -1, 1)))
    steps = [ang(i - 1, i) for i in range(1, n)]; med = sorted(steps)[n >> 1] if n > 2 else 1
    if loop and steps[0] > 20 and steps[0] > 3 * med and ang(n - 1, 1) < steps[0] * 0.6: q[0] = q[n - 1]
    for _ in range(6):
        bad = []; pa = 0
        for i in range(1, n):
            a = ang(i - 1, i); a30 = a * fps / 30
            if a30 > 26 or (a30 > 18 and a > 3 * med) or (i > 1 and abs(a - pa) * fps / 30 > 18): bad.append(i)
            pa = a
        if not bad: break
        old = q.copy(); sm = {j for i in bad for j in (i - 2, i - 1, i, i + 1) if 0 < j < n - 1}
        for j in sm:
            m = old[j - 1] + old[j + 1]; m /= np.linalg.norm(m); b = old[j] * (1 if np.dot(old[j], m) >= 0 else -1)
            r = b + m; q[j] = r / np.linalg.norm(r)
    return q


POLE = {}


def fix_frames(rig, name, rot, tra):
    """кадры клипа (rot: 65 x кадры x xyzw - локальные повороты, tra: смещение таза) -> кадры с локтем-петлёй (snapshot)"""
    frames = []; nf = rot.shape[1]
    for key in [k for k in SOL if k[0] == ('ual', name)]: del SOL[key]
    for fi in range(nf):
        rig.Rl = rig.R0.copy(); rig.tl = rig.t0.copy()
        for b in range(65): rig.Rl[b] = qmat(rot[b, fi])
        rig.tl[rig.idx['pelvis']] = rig.t0[rig.idx['pelvis']] + tra[fi]; rig.fk()
        for s in ('r', 'l'):
            fl, nl, palm = hand_axes(rig, s); Rh = rig.Rw[rig.idx['hand_' + s]].copy()
            E0 = rig.P('lowerarm_' + s); S0 = rig.P('upperarm_' + s); Pp = rig.P('hand_' + s) + Rh @ palm
            near = lambda r_, s_, m_, E0=E0: 100 * float(np.sum((r_.P('lowerarm_' + s_) - E0) ** 2))
            # сторона локтя: от исходного локтя; у почти прямой руки (удар) - из оси сгиба исходного плеча, без переворота
            W0 = rig.P('hand_' + s); dd = norm(W0 - S0); pp = (E0 - S0) - dd * np.dot(E0 - S0, dd)
            hw = rig.Rw[rig.idx['upperarm_' + s]] @ HINGE[s]; pk = -np.cross(hw, dd)
            pole = pp + 0.04 * norm(pk)   # плавно: у согнутой руки решает исходный локоть, у прямой - ось сгиба
            arm(rig, ('ual', name), s, ('world', Pp, Rh), pole, (0, 0), clav_free=0.08, free=0.5, extra=near, clav_hi=45)
        frames.append(snapshot(rig))
    return frames


def ual_fixed(rig):
    files = {'UAL1': ANIM, 'UAL2': build.GLTF(Path(os.environ.get('CHARS_SRC', '/tmp/chars_src')) / 'ual' / 'UAL2.glb').animations()}
    out = {}
    for name, (fk, cname, fps, loop) in UALFIX.items():
        ch = files[fk][cname]; dur = max(c[2][-1] for c in ch); nf = max(2, int(round(dur * fps)) + 1); ts = np.linspace(0, dur, nf)
        rot = np.tile(rig.r0[:65][:, None, :], (1, nf, 1)); tra = np.zeros((nf, 3))
        for node, path, t, v in ch:
            if node not in rig.idx or rig.idx[node] >= 65: continue
            b = rig.idx[node]
            if path == 'rotation': rot[b] = despike(_sample(t, v, ts, True), fps, loop)
            elif path == 'translation' and node == 'pelvis': tra = _sample(t, v, ts, False) - UAL_REST['pelvis'][0]
        frames = fix_frames(rig, name, rot, tra)
        out[name] = pack(frames, fps, bool(loop))
        print('  клип', name, cname, nf, 'кадров', flush=True)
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
    ac = 0.0
    for s_ in 'lr':
        m = anat(rig, s_)
        for k, (lo, hi) in COMFORT.items(): ac += WEIGHT[k] * psi_fade(m, k) * ((max(0, lo - m[k]) + max(0, m[k] - hi)) / 10) ** 2
        r['anat_' + s_] = {k: round(float(v), 1) for k, v in m.items()}
    r['anat_cost'] = round(ac, 3)
    return r


if __name__ == '__main__':
    only = sys.argv[1].split(',') if len(sys.argv) > 1 else ['ubc', 'mh', 'old']
    res = json.loads(OUT.read_text()) if OUT.exists() else {}
    for key, path in (('ubc', ROOT / 'game/models16/ubc.glb'), ('mh', ROOT / 'game/models16/mh.glb'), ('old', ROOT / 'people/v5u/gegich.glb')):
        if key not in only: continue
        if '--ual' in sys.argv:   # только клипы UAL с локтем-петлёй (позы не пересчитываются)
            rig = Rig(path); CUR = rig; res[key]['clips'].update(ual_fixed(rig)); continue
        res[key] = make_all(key, path)
        if key != 'old': res[key]['clips'].update(ual_fixed(CUR))
        print(key, json.dumps(res[key]['tune']), json.dumps(res[key]['report'], ensure_ascii=False))
    OUT.write_text(json.dumps(res, separators=(',', ':')))
    print('poses.json', OUT.stat().st_size // 1024, 'КБ')
