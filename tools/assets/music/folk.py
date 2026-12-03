"""«Коробейники» (народная песня, мелодия - общественное достояние) для присядки (этап 10.1): гармошка, бас «умпа»,
бубен и бочка; темп разгоняется, как на настоящей присядке. Свой синтез, файлов-источников нет.

  python3 -I tools/assets/music/folk.py game/src/assets/dance/korob.mp3
Пишет mp3 (моно 96 кбит/с) и печатает начало петли (с): после разгона играет быстрая часть по кругу.
"""
import math, subprocess, sys, tempfile, wave
from pathlib import Path
import numpy as np

SR = 44100
OUT = Path(sys.argv[1])

N = {'A3': 57, 'B3': 59, 'C4': 60, 'D4': 62, 'E4': 64, 'F4': 65, 'G4': 67, 'G#4': 68, 'A4': 69, 'B4': 71, 'C5': 72,
     'D5': 74, 'E5': 76, 'F5': 77, 'G5': 79, 'A5': 81}
# такты по 4 доли: (нота, доли); None - пауза
MEL = [
    [('E5', 1), ('B4', .5), ('C5', .5), ('D5', 1), ('C5', .5), ('B4', .5)],
    [('A4', 1), ('A4', .5), ('C5', .5), ('E5', 1), ('D5', .5), ('C5', .5)],
    [('B4', 1.5), ('C5', .5), ('D5', 1), ('E5', 1)],
    [('C5', 1), ('A4', 1), ('A4', 2)],
    [(None, .5), ('D5', 1), ('F5', .5), ('A5', 1), ('G5', .5), ('F5', .5)],
    [('E5', 1.5), ('C5', .5), ('E5', 1), ('D5', .5), ('C5', .5)],
    [('B4', 1), ('B4', .5), ('C5', .5), ('D5', 1), ('E5', 1)],
    [('C5', 1), ('A4', 1), ('A4', 1), (None, 1)],
]
CH = [('A3', 'Am'), ('A3', 'Am'), ('E4', 'E'), ('A3', 'Am'), ('D4', 'Dm'), ('C4', 'C'), ('E4', 'E'), ('A3', 'Am')]
CHORD = {'Am': [0, 3, 7], 'E': [0, 4, 7], 'Dm': [0, 3, 7], 'C': [0, 4, 7]}


def hz(m): return 440 * 2 ** ((m - 69) / 12)


def tempo_at(b):
    """доли -> удары в минуту: 2 прохода спокойно (64 доли), 2 - разгон, дальше быстро"""
    if b < 64: return 128
    if b < 128: return 128 + (226 - 128) * ((b - 64) / 64) ** 1.4
    return 226


# время каждой доли
TOTAL = 64 * 4  # 4 прохода по 8 тактов x 4 доли... (64 доли = 2 прохода)
beat_t = [0.0]
for b in range(TOTAL * 4):
    beat_t.append(beat_t[-1] + 60 / tempo_at(b / 4) / 4)  # шаг - четверть доли
def T(b):  # время доли b (доля может быть дробной с шагом 1/4)
    i = int(round(b * 4)); return beat_t[i]


LOOP_B = 128  # петля - быстрые 2 прохода
END_B = 192
dur = T(END_B) + 1.0
x = np.zeros(int(dur * SR) + SR)


def add(sig, t):
    i = int(t * SR); n = min(len(sig), len(x) - i)
    if n > 0: x[i:i + n] += sig[:n]


def env(n, a=0.005, d=0.08, s=0.6, r=0.05, dur=None):
    t = np.arange(n) / SR; L = n / SR
    e = np.minimum(1, t / a) * (s + (1 - s) * np.exp(-t / d))
    rel = np.clip((L - t) / r, 0, 1)
    return e * rel


def accordion(m, L, vel=1.0):
    n = int(L * SR); t = np.arange(n) / SR; f = hz(m)
    vib = 1 + 0.004 * np.sin(2 * math.pi * 5.5 * t)
    ph = 2 * math.pi * f * np.cumsum(vib) / SR
    ph2 = 2 * math.pi * f * 1.004 * np.cumsum(vib) / SR  # два голоса гармошки - «мюзет»
    s = np.sign(np.sin(ph)) * 0.35 + (2 * ((ph / (2 * math.pi)) % 1) - 1) * 0.3 + np.sin(ph2) * 0.25 + np.sign(np.sin(ph2)) * 0.15
    return s * env(n, 0.012, 0.25, 0.75, 0.03) * 0.34 * vel


def bass(m, L):
    n = int(L * SR); t = np.arange(n) / SR; f = hz(m - 12)
    s = np.sin(2 * math.pi * f * t) + 0.35 * np.sin(4 * math.pi * f * t)
    return s * env(n, 0.004, 0.09, 0.3, 0.03) * 0.42


def chord(root, kind, L):
    n = int(L * SR); out = np.zeros(n)
    for k in CHORD[kind]:
        out += accordion(N[root] + 12 + k, L, 0.45)
    return out * env(n, 0.004, 0.05, 0.2, 0.02)


def kick(L=0.18):
    n = int(L * SR); t = np.arange(n) / SR
    return np.sin(2 * math.pi * (55 + 90 * np.exp(-t * 30)) * t) * np.exp(-t * 18) * 0.38


def tamb(L=0.12, v=1.0):
    n = int(L * SR); t = np.arange(n) / SR
    rng = np.random.default_rng(int(L * 1e6) % 1000)
    nz = rng.standard_normal(n); nz = np.diff(np.r_[0, nz])  # высокие
    jing = sum(np.sin(2 * math.pi * f * t) for f in (5100, 6900, 8300)) * 0.2
    return (nz * 0.12 + jing) * np.exp(-t * 45) * 0.16 * v


def clap(v=1.0):
    n = int(0.15 * SR); t = np.arange(n) / SR
    rng = np.random.default_rng(7); nz = rng.standard_normal(n)
    e = np.exp(-t * 25) + 0.6 * np.exp(-np.maximum(0, t - 0.012) * 40) * (t > 0.012)
    return nz * e * 0.18 * v


for p in range(END_B // 32):
    base = p * 32
    for bar in range(8):
        b0 = base + bar * 4
        # мелодия
        b = b0
        for note, d in MEL[bar]:
            if note:
                L = (T(b + d) - T(b)) * 0.92
                m = N[note] + (12 if p == 1 or p >= 4 else 0) * 0  # октава та же
                add(accordion(m, L, 1.0 if p != 0 else 0.9), T(b))
                if p >= 2: add(accordion(m - 12, L, 0.5), T(b))  # на разгоне - октавой ниже в унисон
            b += d
        # бас «умпа»: 1 и 3 - бас, 2 и 4 - аккорд
        root, kind = CH[bar]
        for k in range(4):
            tb = T(b0 + k); L = (T(b0 + k + 1) - tb) * 0.8
            if k % 2 == 0:
                add(bass(N[root] + (0 if k == 0 else 7 - 12 * (N[root] + 7 > 64)), L), tb); add(kick(), tb)
            else:
                add(chord(root, kind, L * 0.6), tb); add(clap(0.8 if p >= 2 else 0.5), tb)
            # бубен восьмыми
            add(tamb(v=0.9), tb); add(tamb(v=0.5), T(b0 + k + 0.5))

x = x[:int(T(END_B) * SR)]
# мягкий компрессор и нормировка
x = np.tanh(x * 1.6) / np.tanh(1.6)
x = x / np.max(np.abs(x)) * 0.9
tmp = Path(tempfile.mkdtemp()) / 'k.wav'
with wave.open(str(tmp), 'w') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype(np.int16).tobytes())
OUT.parent.mkdir(parents=True, exist_ok=True)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(tmp), '-ac', '1', '-b:a', '96k', str(OUT)], check=True)
print('готово', OUT, 'длина %.2f с, петля с %.3f с' % (len(x) / SR, T(LOOP_B)))
