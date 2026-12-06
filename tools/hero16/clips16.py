"""Этап 16.9: клипы игры (kit.bin - UAL 1-2 и танцы CMU) для новой модели Гегича (вариант 1, UBC) - с локтем-петлёй.

  node tools/hero16/kitdump.mjs game/src/assets/chars/kit.bin /tmp/kitraw
  CHARS_SRC=/tmp/chars_src python3 -I tools/hero16/clips16.py /tmp/kitraw game/models16/gegich.clips.bin [клипы через запятую]

Каждый кадр каждого клипа: рывки сглаживаются (как cleanClips витрины), руки ставятся заново (poses.fix_frames): кисть, пальцы,
ключица - как в клипе, плечо и предплечье - 2 звена с локтем-петлёй, сгибы в пределах человеческих. В файл идут только
изменённые дорожки (ключицы, плечи, предплечья, кисти и кости, где были рывки) - остальное игра берёт из kit.bin как раньше.
Формат: 'GC16' | u32 версия 1 | u32 длина JSON | JSON {names, clips: {имя: {n, b: [кости], o: смещение в кватернионах}}} |
выравнивание до 4 | int16 x,y,z,w * 32767 (по кадрам, дорожка за дорожкой).
"""
import json, struct, sys, time
from pathlib import Path
import numpy as np

HERE = Path(__file__).resolve().parent; ROOT = HERE.parents[1]
sys.path.insert(0, str(HERE))
import poses as PZ  # noqa: E402

SRC, OUT = Path(sys.argv[1]), Path(sys.argv[2])
ONLY = set(sys.argv[3].split(',')) if len(sys.argv) > 3 else None
ARMS = [f'{b}_{s}' for s in 'lr' for b in ('clavicle', 'upperarm', 'lowerarm', 'hand')]


def main():
    head = json.loads((SRC / 'head.json').read_text())
    Q = np.frombuffer((SRC / 'Q.i16').read_bytes(), np.int16).reshape(-1, 4).astype(np.float64) / 32767
    T = np.frombuffer((SRC / 'T.f32').read_bytes(), np.float32).reshape(-1, 3).astype(np.float64)
    rig = PZ.Rig(ROOT / 'game/models16/ubc.glb'); PZ.CUR = rig
    names = rig.names[:65]
    assert names == head['skel']['m']['names'], 'скелет модели и kit.bin различаются'
    arms = [rig.idx[b] for b in ARMS]
    out = {}; data = []; off = 0; t0 = time.time()
    for c in head['clips']:
        name, n, fps, loop = c['name'], c['n'], c['fps'], bool(c['loop'])
        if ONLY and name not in ONLY: continue
        rot = np.zeros((65, n, 4)); o = c['ro']
        for b, cnt in enumerate(c['rc']):
            v = Q[o:o + cnt]; o += cnt
            rot[b] = v if cnt > 1 else np.repeat(v, n, 0)
        rot /= np.linalg.norm(rot, axis=2, keepdims=True)
        tra = np.zeros((n, 3))
        if c.get('pel'):
            cnt, o2 = c['pel']; v = T[o2:o2 + cnt]; tra = v if cnt > 1 else np.repeat(v, n, 0)
        raw = rot.copy(); changed = set()
        for b in range(65):   # рывки (как cleanClips витрины): удар на 1 кадр 60-95°, первый кадр петли бега
            rot[b] = PZ.despike(rot[b], fps, loop)
            a = raw[b].copy(); d = np.einsum('ij,ij->i', a, rot[b]); a[d < 0] *= -1
            if np.abs(a - rot[b]).max() > 2e-4: changed.add(b)
        frames = PZ.fix_frames(rig, 'k_' + name, rot, tra)
        R = np.array([[f[0][b] for b in range(65)] for f in frames])   # n x 65 x 4
        keep = sorted(set(arms) | changed)
        for b in keep:
            q = R[:, b].copy()
            for i in range(1, n):
                if np.dot(q[i], q[i - 1]) < 0: q[i] = -q[i]
            data.append(np.round(q * 32767).astype(np.int16))
        out[name] = {'n': n, 'b': keep, 'o': off}; off += n * len(keep)
        print(f'  {name}: {n} кадров, дорожек {len(keep)} (рывков {len(changed)}), {time.time() - t0:.0f} с', flush=True)
    js = json.dumps({'names': names, 'clips': out}, ensure_ascii=False, separators=(',', ':')).encode()
    js += b' ' * ((4 - (12 + len(js)) % 4) % 4)
    body = np.concatenate([d.reshape(-1) for d in data]).astype('<i2').tobytes()
    OUT.write_bytes(b'GC16' + struct.pack('<II', 1, len(js)) + js + body)
    print('файл', OUT, len(js) + len(body) + 12, 'байт, клипов', len(out))


if __name__ == '__main__':
    main()
