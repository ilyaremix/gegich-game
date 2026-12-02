"""Этап 9: настоящие скелетные модели людей Mixamo (из примеров three.js: Soldier.glb, Xbot.glb, Michelle.glb)
пересаживаются на скелет игры (65 костей, имена как у UE-манекена, анимации Universal Animation Library).

Зачем: у моделей Mixamo в файлах только Idle/Walk/Run, а игре нужны десятки клипов (удары, прыжок, прицел, перезарядка,
смерти, посадка в машину). Поэтому не клипы переносятся на модель, а модель - на наш скелет:
  1. сетка и суставы переводятся в систему игры (метры, y вверх, лицом к +z, левая рука в +x);
  2. модель «переставляется» в позу покоя нашего скелета: каждая кость поворачивается так, чтобы направление на дочернюю
     совпало с нашим (руки, ноги, пальцы, кисти с поворотом ладони, таз и грудь - по оси плеч/бёдер);
  3. строится скелет с нашими именами и поворотами покоя, но с суставами в точках этой модели (её рост и пропорции);
  4. веса Mixamo-костей переносятся на наши кости (лишние кости - на ближайшего родителя).
Так любые клипы UAL играют на этой модели без пересчёта, а оружие держится в кости hand_r.

python3 -I tools/assets/chars/build.py <исходники> <выход> - вызывается из build.py (main), файлы моделей - <исходники>/mixamo/*.glb
"""
import json, struct
import numpy as np

CT = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}

# Mixamo -> наш скелет (UE)
MAP = {'Hips': 'pelvis', 'Spine': 'spine_01', 'Spine1': 'spine_02', 'Spine2': 'spine_03', 'Neck': 'neck_01', 'Head': 'Head'}
for S, s in (('Left', 'l'), ('Right', 'r')):
    MAP.update({S + 'Shoulder': 'clavicle_' + s, S + 'Arm': 'upperarm_' + s, S + 'ForeArm': 'lowerarm_' + s, S + 'Hand': 'hand_' + s,
                S + 'UpLeg': 'thigh_' + s, S + 'Leg': 'calf_' + s, S + 'Foot': 'foot_' + s, S + 'ToeBase': 'ball_' + s, S + 'Toe_End': 'ball_leaf_' + s})
    for F, f in (('Thumb', 'thumb'), ('Index', 'index'), ('Middle', 'middle'), ('Ring', 'ring'), ('Pinky', 'pinky')):
        for k in (1, 2, 3): MAP[f'{S}Hand{F}{k}'] = f'{f}_0{k}_{s}'
        MAP[f'{S}Hand{F}4'] = f'{f}_04_leaf_{s}'
# куда смотрит кость в покое: на какую дочернюю (имена Mixamo)
AIM = {'Hips': 'Spine', 'Spine': 'Spine1', 'Spine1': 'Spine2', 'Spine2': 'Neck', 'Neck': 'Head'}
for S in ('Left', 'Right'):
    AIM.update({S + 'Shoulder': S + 'Arm', S + 'Arm': S + 'ForeArm', S + 'ForeArm': S + 'Hand', S + 'Hand': S + 'HandMiddle1',
                S + 'UpLeg': S + 'Leg', S + 'Leg': S + 'Foot', S + 'Foot': S + 'ToeBase'})
    for F in ('Thumb', 'Index', 'Middle', 'Ring', 'Pinky'):
        for k in (1, 2, 3): AIM[f'{S}Hand{F}{k}'] = f'{S}Hand{F}{k + 1}'


def glb(path):
    b = open(path, 'rb').read(); l = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + l])
    bl = struct.unpack('<I', b[20 + l:24 + l])[0]; return j, b[28 + l:28 + l + bl]


def acc(j, bn, i):
    a = j['accessors'][i]; bv = j['bufferViews'][a['bufferView']]; dt = CT[a['componentType']]; n = NC[a['type']]
    off = bv.get('byteOffset', 0) + a.get('byteOffset', 0); st = bv.get('byteStride', 0); isz = np.dtype(dt).itemsize * n
    if st and st != isz:
        raw = np.frombuffer(bn[off:off + st * a['count']], np.uint8).reshape(a['count'], st)[:, :isz].copy(); out = raw.view(dt).reshape(a['count'], n)
    else: out = np.frombuffer(bn, dt, a['count'] * n, off).reshape(a['count'], n)
    if a.get('normalized'): out = out.astype(np.float64) / np.iinfo(dt).max
    return out


def image(j, bn, idx):
    from PIL import Image
    import io
    im = j['images'][idx]; bv = j['bufferViews'][im['bufferView']]; o = bv.get('byteOffset', 0)
    return Image.open(io.BytesIO(bn[o:o + bv['byteLength']])).convert('RGB')


def rot_between(a, b):
    a = a / (np.linalg.norm(a) + 1e-12); b = b / (np.linalg.norm(b) + 1e-12); v = np.cross(a, b); c = float(np.dot(a, b))
    if c < -0.999999:
        ax = np.cross(a, [1, 0, 0]); ax = ax if np.linalg.norm(ax) > 1e-6 else np.cross(a, [0, 1, 0]); ax /= np.linalg.norm(ax)
        return 2 * np.outer(ax, ax) - np.eye(3)
    K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]])
    return np.eye(3) + K + K @ K / (1 + c)


def twist_to(R, axis, cur, tgt):
    """после совмещения оси: доворот вокруг оси, чтобы проекции cur и tgt совпали"""
    axis = axis / np.linalg.norm(axis)
    pc = cur - axis * np.dot(cur, axis); pt = tgt - axis * np.dot(tgt, axis)
    if np.linalg.norm(pc) < 1e-6 or np.linalg.norm(pt) < 1e-6: return R
    pc /= np.linalg.norm(pc); pt /= np.linalg.norm(pt)
    ang = np.arctan2(np.dot(np.cross(pc, pt), axis), np.dot(pc, pt))
    K = np.array([[0, -axis[2], axis[1]], [axis[2], 0, -axis[0]], [-axis[1], axis[0], 0]])
    Rt = np.eye(3) + np.sin(ang) * K + (1 - np.cos(ang)) * K @ K
    return Rt @ R


def mat_to_quat(m):
    t = m[0, 0] + m[1, 1] + m[2, 2]
    if t > 0:
        s = np.sqrt(t + 1) * 2; return np.array([(m[2, 1] - m[1, 2]) / s, (m[0, 2] - m[2, 0]) / s, (m[1, 0] - m[0, 1]) / s, 0.25 * s])
    i = int(np.argmax([m[0, 0], m[1, 1], m[2, 2]]))
    if i == 0: s = np.sqrt(1 + m[0, 0] - m[1, 1] - m[2, 2]) * 2; return np.array([0.25 * s, (m[0, 1] + m[1, 0]) / s, (m[0, 2] + m[2, 0]) / s, (m[2, 1] - m[1, 2]) / s])
    if i == 1: s = np.sqrt(1 + m[1, 1] - m[0, 0] - m[2, 2]) * 2; return np.array([(m[0, 1] + m[1, 0]) / s, 0.25 * s, (m[1, 2] + m[2, 1]) / s, (m[0, 2] - m[2, 0]) / s])
    s = np.sqrt(1 + m[2, 2] - m[0, 0] - m[1, 1]) * 2; return np.array([(m[0, 2] + m[2, 0]) / s, (m[1, 2] + m[2, 1]) / s, 0.25 * s, (m[1, 0] - m[0, 1]) / s])


class Mix:
    """Модель Mixamo, пересаженная на скелет body (Body из build.py): .P .N .UV .J .W .I .REG .C, .skel (names, parent, t, r, ibm), .tex"""

    def __init__(self, path, body, height, regions=None, colors=None):
        j, bn = glb(path); N = j['nodes']; sk = j['skins'][0]; Jn = sk['joints']
        IBM = acc(j, bn, sk['inverseBindMatrices']).astype(np.float64).reshape(-1, 4, 4).transpose(0, 2, 1)
        names = [N[i]['name'].replace('mixamorig:', '') for i in Jn]; idx = {n: k for k, n in enumerate(names)}
        par = {c: i for i, n in enumerate(N) for c in n.get('children', [])}
        jpar = [names.index(N[par[i]]['name'].replace('mixamorig:', '')) if par.get(i) in Jn else -1 for i in Jn]
        bindW = np.linalg.inv(IBM)  # суставы в пространстве сетки
        P0 = bindW[:, :3, 3].copy()
        # ---- сетка: все примитивы со скином
        Ps, Ns, UVs, Js, Ws, Is, Rg, Cs = [], [], [], [], [], [], [], []; base = 0
        mats = j.get('materials', [])
        for ni, nd in enumerate(N):
            if 'mesh' not in nd or 'skin' not in nd: continue
            for p in j['meshes'][nd['mesh']]['primitives']:
                A = p['attributes']; P = acc(j, bn, A['POSITION']).astype(np.float64); n = len(P)
                Ps.append(P); Ns.append(acc(j, bn, A['NORMAL']).astype(np.float64))
                UVs.append(acc(j, bn, A['TEXCOORD_0']).astype(np.float64) if 'TEXCOORD_0' in A else np.zeros((n, 2)))
                Js.append(acc(j, bn, A['JOINTS_0']).astype(np.int64)); Ws.append(acc(j, bn, A['WEIGHTS_0']).astype(np.float64))
                Is.append(acc(j, bn, p['indices']).astype(np.int64).reshape(-1, 3) + base)
                mname = mats[p['material']]['name'] if 'material' in p else ''
                Rg.append(np.full(n, (regions or {}).get(mname, 0), np.int64))
                bc = (colors or {}).get(mname, (1.0, 1.0, 1.0)); Cs.append(np.tile(np.array(bc, float), (n, 1)))
                base += n
        P = np.concatenate(Ps); Nn = np.concatenate(Ns); UV = np.concatenate(UVs); J = np.concatenate(Js); W = np.concatenate(Ws)
        I = np.concatenate(Is); REG = np.concatenate(Rg); C = np.concatenate(Cs)
        # ---- в систему игры: y вверх, лицом к +z, левая рука в +x, метры, ступни на 0
        up = P0[idx['Head']] - P0[idx['Hips']]; left = P0[idx['LeftArm']] - P0[idx['RightArm']]
        y = up / np.linalg.norm(up); x = left - y * np.dot(left, y); x /= np.linalg.norm(x); z = np.cross(x, y)
        Rb = np.stack([x, y, z])
        q = (P - P0[idx['Hips']]) @ Rb.T; h = q[:, 1].max() - q[:, 1].min(); s = height / h
        def T(p): return ((p - P0[idx['Hips']]) @ Rb.T) * s
        P = T(P); P0 = T(P0); y0 = P[:, 1].min(); P[:, 1] -= y0; P0[:, 1] -= y0
        Nn = Nn @ Rb.T; Nn /= np.linalg.norm(Nn, axis=1, keepdims=True) + 1e-12
        toe = P0[idx['LeftToeBase']] - P0[idx['LeftFoot']]
        assert toe[2] > 0, 'модель смотрит не туда'
        # ---- перестановка в позу покоя нашего скелета (FK по иерархии Mixamo)
        L = body.L; n = len(names); Rc = [np.eye(3)] * n; Pc = P0.copy()
        order = sorted(range(n), key=lambda k: self._depth(k, jpar))
        def ue(nm): return L[MAP[nm]] if nm in MAP and MAP[nm] in L else None
        for k in order:
            nm = names[k]; pk = jpar[k]
            R = Rc[pk] if pk >= 0 else np.eye(3)
            Pc[k] = (Pc[pk] + R @ (P0[k] - P0[pk])) if pk >= 0 else P0[k]
            c = AIM.get(nm)
            if c in idx and ue(nm) is not None and ue(c) is not None:
                cur = R @ (P0[idx[c]] - P0[k]); tgt = ue(c) - ue(nm)
                A = rot_between(cur, tgt); R2 = A @ R
                sec = None
                if nm == 'Hips': sec = ('LeftUpLeg', 'RightUpLeg', 'thigh_l', 'thigh_r')
                elif nm == 'Spine2': sec = ('LeftShoulder', 'RightShoulder', 'clavicle_l', 'clavicle_r')
                elif nm.endswith('Hand') and 'Thumb' not in nm: s_ = nm[:-4]; sec = (s_ + 'HandIndex1', s_ + 'HandPinky1', 'index_01_' + ('l' if s_ == 'Left' else 'r'), 'pinky_01_' + ('l' if s_ == 'Left' else 'r'))
                if sec and sec[0] in idx and sec[1] in idx:
                    cs = R2 @ (P0[idx[sec[0]]] - P0[idx[sec[1]]]); ts = L[sec[2]] - L[sec[3]]
                    R2 = twist_to(R2, tgt, cs, ts)
                R = R2
            Rc[k] = R
        Rc = np.array(Rc)
        # вершины: линейное смешение поворотов костей вокруг их суставов
        Wn = W / (W.sum(1, keepdims=True) + 1e-12)
        newP = np.zeros_like(P); newN = np.zeros_like(Nn)
        for c4 in range(4):
            jj = J[:, c4]; w = Wn[:, c4:c4 + 1]
            loc = P - P0[jj]
            newP += w * (np.einsum('nij,nj->ni', Rc[jj], loc) + Pc[jj])
            newN += w * np.einsum('nij,nj->ni', Rc[jj], Nn)
        P = newP; Nn = newN / (np.linalg.norm(newN, axis=1, keepdims=True) + 1e-12)
        y0 = P[:, 1].min(); P[:, 1] -= y0; Pc[:, 1] -= y0
        # ---- скелет: наши имена и повороты покоя, суставы - в точках модели
        UEn = body.names; ui = body.idx; nb = len(UEn); hs = height / (L['Head'][1] + 0.18)
        Wr = np.array([body.world[k][:3, :3] / np.linalg.norm(body.world[k][:3, :3], axis=0) for k in range(nb)])
        inv = {MAP[nm]: k for k, nm in enumerate(names) if nm in MAP and MAP[nm] in ui}
        pos = np.zeros((nb, 3))
        for b in range(nb):  # родители в списке раньше детей
            nmb = UEn[b]
            if nmb in inv: pos[b] = Pc[inv[nmb]]
            elif body.parent[b] < 0: pos[b] = [0, 0, 0]
            else:
                a = body.parent[b]; pos[b] = pos[a] + (L[nmb] - L[UEn[a]]) * hs
        Wt = np.zeros((nb, 4, 4))
        for b in range(nb): Wt[b] = np.eye(4); Wt[b][:3, :3] = Wr[b]; Wt[b][:3, 3] = pos[b]
        tl, rl = [], []
        for b in range(nb):
            pb = body.parent[b]; Lm = np.linalg.inv(Wt[pb]) @ Wt[b] if pb >= 0 else Wt[b]
            tl.append(Lm[:3, 3]); q4 = mat_to_quat(Lm[:3, :3]); rl.append(q4 / np.linalg.norm(q4))
        self.skel = dict(names=UEn, parent=body.parent, t=[t.tolist() for t in tl], r=[r.tolist() for r in rl])
        self.ibm = np.linalg.inv(Wt); self.world = Wt; self.idx = ui; self.names = UEn
        # ---- веса: кость Mixamo -> наша (без пары - ближайший родитель с парой)
        m2u = np.zeros(n, np.int64)
        for k, nm in enumerate(names):
            q_ = k
            while q_ >= 0 and not (names[q_] in MAP and MAP[names[q_]] in ui): q_ = jpar[q_]
            m2u[k] = ui[MAP[names[q_]]] if q_ >= 0 else ui['pelvis']
        J2 = m2u[J]; nv = len(P); Jo = np.zeros((nv, 4), np.int64); Wo = np.zeros((nv, 4))
        for v in range(nv):
            acc_ = {}
            for c4 in range(4):
                w = Wn[v, c4]
                if w > 0: acc_[J2[v, c4]] = acc_.get(J2[v, c4], 0) + w
            L4 = sorted(acc_.items(), key=lambda t: -t[1])[:4]; sw = sum(w for _, w in L4) or 1
            for c4, (b, w) in enumerate(L4): Jo[v, c4] = b; Wo[v, c4] = w / sw
            if not L4: Jo[v, 0] = ui['pelvis']; Wo[v, 0] = 1
        self.P, self.N, self.UV, self.J, self.W, self.I, self.REG, self.C = P.astype(np.float32), Nn.astype(np.float32), UV, Jo, Wo, I, REG, C
        self.j, self.bn, self.height = j, bn, P[:, 1].max()
        print('mixamo', path.name, nv, 'вершин', len(I), 'треугольников, рост %.2f м' % self.height)

    @staticmethod
    def _depth(k, jpar):
        d = 0
        while jpar[k] >= 0: k = jpar[k]; d += 1
        return d
