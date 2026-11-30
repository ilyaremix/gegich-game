"""Звук машин (этап 3.4) без колонок: рендер сцен в OfflineAudioContext тем же кодом, что в игре
(game/dev/soundtest.js -> src/audio/cars.js + физика drive.js), и разбор: громкость и пики (без перегруза),
основной тон мотора по времени (растёт с оборотами, падает на переключениях), хлопки, визг шин, панорама
и эффект Доплера при проезде патрульной, частоты сирен по режимам. Пишет WAV и спектрограммы PNG.

python3 -I tools/test/sound.py /tmp/sound [сцена ...] [webkit]  (сцены: drive fleet passby drift starter mix sirens)
"""
import base64, functools, http.server, json, socketserver, sys, threading, wave
from pathlib import Path
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2] / 'game'
OUT = Path(sys.argv[1] if len(sys.argv) > 1 else '/tmp/sound'); OUT.mkdir(parents=True, exist_ok=True)
ONLY = [a for a in sys.argv[2:] if a != 'webkit']; WK = 'webkit' in sys.argv[2:]  # webkit - движок Safari/iPhone
class S(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def guess_type(self, path): return 'text/javascript' if str(path).endswith('.js') else super().guess_type(path)
srv = socketserver.TCPServer(("127.0.0.1", 0), functools.partial(S, directory=str(ROOT))); threading.Thread(target=srv.serve_forever, daemon=True).start()

def dec(s): return np.frombuffer(base64.b64decode(s), dtype=np.float32)
def save_wav(path, L, R, sr):
    x = np.clip(np.stack([L, R], 1), -1, 1); w = wave.open(str(path), 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(sr)
    w.writeframes((x * 32767).astype('<i2').tobytes()); w.close()
def stft(x, sr, n=4096, hop=240):
    win = np.hanning(n); fr = [np.abs(np.fft.rfft(x[i:i + n] * win)) for i in range(0, len(x) - n, hop)]
    return np.array(fr), np.fft.rfftfreq(n, 1 / sr), hop / sr
def spec_png(path, x, sr, fmax=4000, marks=()):
    S, f, dt = stft(x, sr, 2048, 120); S = 20 * np.log10(S[:, f <= fmax] + 1e-7); S = np.clip((S - S.max() + 70) / 70, 0, 1)
    img = (S.T[::-1] * 255).astype(np.uint8); im = Image.fromarray(img).resize((min(1400, img.shape[1]), 360))
    rgb = Image.merge('RGB', (im.point(lambda v: min(255, v * 1.6)), im.point(lambda v: max(0, v * 1.2 - 60)), im.point(lambda v: 255 - v if v < 90 else v // 3)))
    px = rgb.load(); W = rgb.size[0]; dur = len(x) / sr
    for name, t0 in marks:  # отметки сцен - белые штрихи сверху
        X = int(t0 / dur * W)
        for y in range(0, 14): px[min(W - 1, X), y] = (255, 255, 255)
    rgb.save(path)
def f0_track(x, sr, lo=20, hi=320):
    """основной тон по произведению спектров (3 гармоники)"""
    S, f, dt = stft(x, sr, 8192, 480); out = []
    for fr in S:
        h = fr.copy()
        for k in (2, 3): d = fr[::k]; h[:len(d)] *= d
        m = (f >= lo) & (f <= hi); i = np.argmax(np.where(m, h, 0)); out.append(f[i])
    return np.array(out), dt
def rms_db(x, sr, win=0.1):
    n = int(sr * win); k = len(x) // n; r = np.sqrt((x[:k * n].reshape(k, n) ** 2).mean(1) + 1e-12); return 20 * np.log10(r)
def band_energy(x, sr, f0, f1, win=0.1):
    S, f, dt = stft(x, sr, 1024, int(sr * win)); m = (f >= f0) & (f <= f1); return 10 * np.log10((S[:, m] ** 2).sum(1) + 1e-12)
def peak_freq_track(x, sr, lo, hi):
    S, f, dt = stft(x, sr, 2048, 240); m = (f >= lo) & (f <= hi); return np.array([f[m][np.argmax(fr[m])] for fr in S]), dt

res, errs = {}, []
with sync_playwright() as p:
    b = p.webkit.launch() if WK else p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--autoplay-policy=no-user-gesture-required"])
    pg = b.new_page(); pg.on("pageerror", lambda e: errs.append(str(e))); pg.on("console", lambda m: errs.append(m.text) if m.type == 'error' else None)
    pg.goto(f"http://127.0.0.1:{srv.server_address[1]}/dev/soundtest.html"); pg.wait_for_function("window.ready === true", timeout=30000)
    scenes = ONLY or pg.evaluate("window.SCENES")
    for name in scenes:
        r = pg.evaluate(f"window.renderScene('{name}')"); sr = r['sr']; L, R = dec(r['L']), dec(r['R']); M = (L + R) / 2
        save_wav(OUT / f"{name}.wav", L, R, sr); marks = r['log'].get('marks', [])
        spec_png(OUT / f"{name}.png", M, sr, 6000 if name in ('sirens', 'passby', 'drift') else 3000, marks)
        o = {'peak': round(float(np.abs(np.stack([L, R])).max()), 3), 'rms_db': round(float(20 * np.log10(np.sqrt((M ** 2).mean()) + 1e-12)), 1),
             'render_x_realtime': round(r['dur'] * 1000 / max(1, r['ms']), 1), 'nan': bool(np.isnan(M).any())}
        lg = r['log']
        if name == 'drive':
            f0, dt = f0_track(M, sr); t = np.arange(len(f0)) * dt
            o['f0_idle'] = round(float(np.median(f0[(t > 0.2) & (t < 0.8)])), 1); o['f0_max'] = round(float(np.percentile(f0[(t > 1) & (t < 7)], 95)), 1)
            o['shifts'] = lg.get('shifts'); o['pops'] = lg.get('pops')
            o['rpm_at_shift_and_after'] = lg.get('rpm'); o['redline'] = lg.get('maxRpm')
            lv = rms_db(M, sr); o['rms_idle_vs_full'] = [round(float(lv[3:8].mean()), 1), round(float(lv[40:65].mean()), 1)]
        if name == 'fleet':
            f0, dt = f0_track(M, sr, 15, 330); t = np.arange(len(f0)) * dt
            o['idle_f0'] = {m: round(float(np.median(f0[(t > t0 + 0.08) & (t < t0 + 0.3)])), 1) for m, t0 in marks}
            lv = rms_db(M, sr); o['loud_db'] = {m: round(float(lv[int((t0 + 1.2) * 10):int((t0 + 2.1) * 10)].mean()), 1) for m, t0 in marks}
        if name == 'passby':
            n = int(sr * 0.25); k = len(L) // n; l = np.sqrt((L[:k * n].reshape(k, n) ** 2).mean(1)); rr = np.sqrt((R[:k * n].reshape(k, n) ** 2).mean(1))
            pan = (rr - l) / (rr + l + 1e-9); o['pan'] = [round(float(v), 2) for v in pan[::4]]
            f0, dt = f0_track(M, sr, 90, 260); t = np.arange(len(f0)) * dt
            a, c = float(np.median(f0[(t > 2.2) & (t < 3.2)])), float(np.median(f0[(t > 4.8) & (t < 5.8)]))
            o['engine_f0_approach_recede'] = [round(a, 1), round(c, 1)]; o['doppler_ratio'] = round(a / max(1, c), 3); o['doppler_expected'] = round(lg['dopNear'] / lg['dopFar'], 3)
            lv = rms_db(M, sr); o['loudest_at_s'] = round(float(np.argmax(lv)) * 0.1, 1)
        if name == 'drift':
            e = band_energy(M, sr, 900, 1700); o['squeal_db'] = {'drive': round(float(e[3:9].mean()), 1), 'handbrake': round(float(e[13:21].mean()), 1), 'after': round(float(e[50:58].mean()), 1)}
            o['pops'] = lg.get('pops')
        if name == 'starter':
            lv = rms_db(M, sr); o['catch_at'] = round(lg['catchAt'], 2); o['rms_cranks_gap_idle'] = [round(float(lv[4:6].mean()), 1), round(float(lv[7:8].mean()), 1), round(float(lv[30:38].mean()), 1)]
        if name == 'sirens':
            pf, dt = peak_freq_track(M, sr, 350, 2200); t = np.arange(len(pf)) * dt; ends = [t0 for _, t0 in marks[1:]] + [9.5]
            o['freq_range'] = {m: [round(float(np.percentile(pf[(t > t0 + 0.05) & (t < t1 - 0.05)], 5))), round(float(np.percentile(pf[(t > t0 + 0.05) & (t < t1 - 0.05)], 95)))] for (m, t0), t1 in zip(marks, ends)}
        res[name] = o; print(name, json.dumps(o, ensure_ascii=False), flush=True)
    b.close()
errs = [e for e in errs if 'Failed to load resource' not in e]
(OUT / 'sound.json').write_text(json.dumps({'res': res, 'errors': errs}, ensure_ascii=False, indent=1))
errs = [e for e in errs if 'Failed to load resource' not in e]  # favicon страницы проверки
print('errors', errs[:5])
