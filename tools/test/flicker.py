#!/usr/bin/env python3
"""Этап 7.19: мерцание картинки - прод против новой.
1) Камера стоит, время идёт (8 кадров по 1/30 с): разница соседних кадров - мигание окон, вывесок (машины и люди тоже шевелятся,
   поэтому считаем верхнюю половину кадра - фасады и небо).
2) Камера медленно едет вперёд (8 шагов по 0,12 м): «рябь» - высокочастотная часть разницы кадров (разница минус её размытие) -
   так плавное смещение картинки почти не считается, а искрение окон, бликов и швов - считается.
python3 -I tools/test/flicker.py index.html next/index.html /tmp/fl [high]
"""
import os, functools, http.server, json, socketserver, sys, threading
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter
from playwright.sync_api import sync_playwright
A, B, OUT = sys.argv[1], sys.argv[2], Path(sys.argv[3]); OUT.mkdir(parents=True, exist_ok=True)
Q = sys.argv[4] if len(sys.argv) > 4 else 'high'
ROOT = Path('.').resolve()
VIEWS = {'nevsky': [-390, 1.8, 1050, -300, 7, 1038, 60], 'far': [-420, 3.0, 1062, -300, 12, 1040, 64], 'cross': [-352, 1.4, 1072, -300, 3, 1110, 60]}
class S(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.TCPServer(("127.0.0.1", 0), functools.partial(S, directory=str(ROOT))); threading.Thread(target=srv.serve_forever, daemon=True).start()
GL = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]
def img(pg):
    import io; b = pg.locator("canvas").first.screenshot()  # только холст - без интерфейса
    a = np.asarray(Image.open(io.BytesIO(b)).convert('L'), dtype=np.float32); return a[40:290]
def hp(d):
    im = Image.fromarray(np.clip(d, 0, 255).astype(np.uint8)); bl = np.asarray(im.filter(ImageFilter.GaussianBlur(3)), dtype=np.float32)
    return np.abs(d - bl)
res = {}
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=GL)
    for src in (A, B):
        ctx = b.new_context(viewport={"width": 915, "height": 412}, device_scale_factor=1); pg = ctx.new_page()
        pg.add_init_script("try { localStorage.setItem('gegich_onb', '1'); } catch (e) {}")
        pg.goto(f"http://127.0.0.1:{srv.server_address[1]}/{src}#debug&q={Q}{os.environ.get("FHASH", "") if src == B else ""}", wait_until="load", timeout=180000)
        pg.wait_for_function("document.getElementById('loading').classList.contains('hidden')", timeout=240000)
        pg.evaluate("window.__G.RACE.weatherForce = 'night'"); pg.evaluate("document.getElementById('startBtn').click()")
        pg.wait_for_function("(() => { const R = window.__G.RACE; return R.active && !R.frozen && R.t > 0.3; })()", timeout=60000)
        pg.evaluate("(() => { const G = window.__G; G.Game.hold = true; G.PREF.cine = false; G.RACE.traffic = []; })()")
        r = {}
        for name, c in VIEWS.items():
            pg.evaluate("(c) => { const R = window.__G.RACE; R.dbgCam = c; for (let i = 0; i < 6; i++) R.tick(1 / 30); }", c)
            fr = []
            for i in range(8):
                pg.evaluate("() => window.__G.RACE.tick(1 / 30)"); fr.append(img(pg))
            still = float(np.mean([np.mean(np.abs(fr[i][:125] - fr[i - 1][:125])) for i in range(1, 8)]))
            fr = []
            for i in range(8):
                cc = list(c); dz = 0.12 * i; dx, dzz = c[3] - c[0], c[5] - c[2]; L = (dx * dx + dzz * dzz) ** 0.5
                cc[0] += dx / L * dz; cc[2] += dzz / L * dz; cc[3] += dx / L * dz; cc[5] += dzz / L * dz
                pg.evaluate("(c) => { const R = window.__G.RACE; R.dbgCam = c; R.tick(1 / 30); }", cc); fr.append(img(pg))
            hps = [hp(np.abs(fr[i] - fr[i - 1])) for i in range(1, 8)]
            move = float(np.mean([np.mean(h) for h in hps])); top = float(np.mean([np.mean(h[:125]) for h in hps]))
            sp = float(np.mean([np.mean(h > 40) for h in hps]) * 100)  # доля «искр» - резких скачков яркости, %
            Image.fromarray(np.clip(np.mean(hps, axis=0) * 3, 0, 255).astype(np.uint8)).save(OUT / f"{'prod' if src == A else 'new'}_{name}_hp.png")
            Image.fromarray(fr[-1].astype(np.uint8)).save(OUT / f"{'prod' if src == A else 'new'}_{name}.png")
            r[name] = {'still': round(still, 3), 'move': round(move, 3), 'top': round(top, 3), 'spark%': round(sp, 3)}
            print(src, name, r[name], flush=True)
        res[src] = r; ctx.close()
    b.close()
json.dump(res, open(OUT / 'flicker.json', 'w'), indent=1); print(json.dumps(res))
