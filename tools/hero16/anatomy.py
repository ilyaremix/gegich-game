"""Этап 16: анатомическая проверка рук по клипам (позы poses.json и клипы UAL) - ищет неправильные сгибы.

  CHARS_SRC=/tmp/chars_src python3 -I tools/hero16/anatomy.py [модель=ubc] [клипы через запятую]

Для каждой руки и каждого кадра (шаг 1/20 с):
  локоть   - сгиб 0..150° (меньше 0 - переразгиб), выход предплечья из плоскости сгиба (у локтя-петли должен быть ~0);
  плечо    - подъём, «вращение плеча вокруг оси» (ψ: внутрь < 0, наружу > 0) от нейтрали «рука вниз, локтевой сгиб вперёд»,
             перенесённой кратчайшим поворотом к текущему направлению плеча (как глобус ISB); у человека примерно -75..+90°;
  кисть    - сгиб к ладони / к тылу и отклонение к большому пальцу / к мизинцу относительно предплечья (кисть 75/65, 20/35°);
  пронация - поворот кисти вокруг оси предплечья от «большой палец вверх» (пронация < 0, супинация > 0), у человека -85..+85°;
  ключица  - подъём и вынос вперёд от покоя;
  тело     - кисть или локоть внутри корпуса (капсула от таза до шеи).
Печатает нарушения и сводку крайних значений по клипу.
"""
import json, sys, os
from pathlib import Path
import numpy as np

HERE = Path(__file__).resolve().parent; ROOT = HERE.parents[1]
sys.path.insert(0, str(HERE))
import poses as PZ  # noqa: E402  (скелет, клипы UAL, оси сгиба)

KEY = sys.argv[1] if len(sys.argv) > 1 else 'ubc'
GLB = {'ubc': ROOT / 'game/models16/ubc.glb', 'mh': ROOT / 'game/models16/mh.glb', 'old': ROOT / 'people/v5u/gegich.glb'}[KEY]
rig = PZ.Rig(GLB)
POSES = json.loads((ROOT / 'game/models16/poses.json').read_text())[KEY]['clips']
UAL2 = PZ.build.GLTF(Path(os.environ.get('CHARS_SRC', '/tmp/chars_src')) / 'ual' / 'UAL2.glb').animations()
UALC = {'idle': ('Idle_Loop', PZ.ANIM), 'walk': ('Walk_Loop', PZ.ANIM), 'jog': ('Jog_Fwd_Loop', PZ.ANIM), 'aim': ('Pistol_Idle_Loop', PZ.ANIM),
        'jab': ('Punch_Jab', PZ.ANIM), 'cross': ('Punch_Cross', PZ.ANIM), 'hook': ('Melee_Hook', UAL2), 'upper': ('Melee_Uppercut', UAL2),
        'guard': ('PunchKick_Enter', PZ.ANIM), 'sprint': ('Sprint_Loop', PZ.ANIM), 'shoot': ('Pistol_Shoot', PZ.ANIM), 'reload': ('Pistol_Reload', PZ.ANIM)}
LIM = dict(elbow=(-5, 150), plane=18, psi=(-92, 100), wflex=(-65, 75), wdev=(-35, 22), pron=(-90, 95), clav_up=(-20, 40), clav_fwd=(-25, 35))
SHOULDER_DY = 0.03   # 16.8: плечевые суставы по высоте (в системе груди) - разница больше 3 см заметна
REST = PZ.rig_rest_world(rig)


def frames_of(name):
    """кадры клипа: список функций, ставящих позу"""
    out = []
    raw = name.startswith('raw_'); name = name[4:] if raw else name
    if name in POSES and not raw:
        c = POSES[name]; n = c['n']
        for f in range(n):
            def put(f=f, c=c):
                rig.Rl = rig.R0.copy(); rig.tl = rig.t0.copy()
                for b, q in c['q'].items():
                    k = rig.idx[b]; qq = np.array(q).reshape(-1, 4); qf = qq[min(f, len(qq) - 1)]
                    rig.Rl[k] = PZ.qmat(qf / np.linalg.norm(qf))
                p = np.array(c['p']).reshape(-1, 3); rig.tl[rig.idx['pelvis']] = p[min(f, len(p) - 1)]
                rig.fk()
            out.append(put)
        return out
    cn, A = UALC[name]; ch = A[cn]; T = max(t[-1] for _, _, t, _ in ch)
    for t in np.arange(0, T + 1e-6, 0.05):
        def put(t=t, ch=ch):
            rig.Rl = rig.R0.copy(); rig.tl = rig.t0.copy()
            for nm, path, ts, v in ch:
                if nm not in rig.idx or path != 'rotation': continue
                i = int(np.searchsorted(ts, t)); i = min(i, len(ts) - 1); q = v[i] / np.linalg.norm(v[i])
                rig.Rl[rig.idx[nm]] = PZ.qmat(q)
            rig.fk()
        out.append(put)
    return out


def norm(v): return v / (np.linalg.norm(v) + 1e-12)


def sang(a, b, ax):
    """угол от a к b вокруг оси ax (град)"""
    a = norm(a - ax * np.dot(a, ax)); b = norm(b - ax * np.dot(b, ax))
    return np.degrees(np.arctan2(np.dot(np.cross(a, b), ax), np.dot(a, b)))


def measure(s):
    m = dict(PZ.anat(rig, s)); P = rig.P; I = rig.idx; R = rig.Rw
    S_, E, W = P('upperarm_' + s), P('lowerarm_' + s), P('hand_' + s); v = norm(W - E); h = norm(R[I['upperarm_' + s]] @ PZ.HINGE[s])
    m['plane'] = np.degrees(np.arcsin(np.clip(abs(np.dot(v, h)), 0, 1)))
    m['clav_up'], m['clav_fwd'] = PZ.clav_angles(rig, s)
    pen = PZ.torso_pen(rig, [E] + [E + (W - E) * t for t in (0.5, 1.0)])
    m['body'] = f'на {pen * 100:.1f}' if pen > 0.002 else ''
    return m


def check(name):
    fs = frames_of(name); viol = []; ext = {}
    for fi, put in enumerate(fs):
        put()
        for s in ('l', 'r'):
            m = measure(s)
            for k, val in m.items():
                if k == 'body':
                    if val: viol.append((fi, s, 'внутри тела: ' + val))
                    continue
                lo_hi = ext.setdefault(s + ':' + k, [1e9, -1e9]); lo_hi[0] = min(lo_hi[0], val); lo_hi[1] = max(lo_hi[1], val)
                lim = LIM.get(k)
                if lim is None or (k == 'psi' and m['elev'] > 155): continue   # у руки вверх вращение плеча не определено (полюс)
                if k == 'plane':
                    if val > lim: viol.append((fi, s, f'локоть гнётся вбок {val:.0f}°'))
                elif not (lim[0] <= val <= lim[1]): viol.append((fi, s, f'{k} {val:.0f}° (норма {lim[0]}..{lim[1]})'))
    return viol, ext, len(fs)


def shoulders(name):
    """наибольшая разница высоты плечевых суставов (в системе груди, м) по кадрам"""
    k3 = rig.idx['spine_03']; worst = 0.0
    for put in frames_of(name):
        put(); Rt = rig.Rw[k3] @ REST[k3].T; c = rig.P('spine_03')
        yl = (Rt.T @ (rig.P('upperarm_l') - c))[1]; yr = (Rt.T @ (rig.P('upperarm_r') - c))[1]; worst = max(worst, abs(yl - yr))
    return worst


if __name__ == '__main__':
    names = sys.argv[2].split(',') if len(sys.argv) > 2 else list(POSES) + ['idle', 'walk', 'jog', 'aim', 'jab', 'cross', 'hook', 'upper']
    total = 0
    for nm in names:
        v, ext, n = check(nm)
        e = '  '.join(f"{k}[{lo:.0f},{hi:.0f}]" for k, (lo, hi) in sorted(ext.items()) if k.split(':')[1] in ('elbow', 'psi', 'wflex', 'wdev', 'pron'))
        dy = shoulders(nm)
        if dy > SHOULDER_DY and nm in POSES and nm not in UALC: v.append((0, '-', f'плечи на разной высоте: {dy * 100:.1f} см'))   # у клипов UAL (удары, стойка боксёра) плечи разные по движению
        total += len(v)
        print(f'{nm}: кадров {n}, нарушений {len(v)}, плечи по высоте {dy * 100:.1f} см   {e}')
        seen = set()
        for fi, s, msg in v:
            key = (s, msg.split(' ')[0])
            if key in seen: continue
            seen.add(key); print(f'   кадр {fi} {s}: {msg}')
    print('всего нарушений', total)
