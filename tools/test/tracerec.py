"""Этап 6.2: записать путь своей машины кадр за кадром (одиночная погоня, змейка с клавиатуры) - для nettrace.mjs.

python3 -I tools/test/tracerec.py next/index.html /tmp/trace.json [заездов] [ширина] [slalom|calm]
slalom - руль влево-вправо каждые полсекунды (тяжёлый случай), calm - газ и изредка подруливание (обычная езда по улице).
Одна страница и маленькое окно - кадров больше, чем у netsmooth.py (там две страницы). Пишет {"new": {"traces": [...]}}:
[время мс, x, z, a, vx, vz, y, руль, время гонки с] на каждый кадр.
"""
import functools, http.server, json, socketserver, sys, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

A = sys.argv[1:]
SRC = Path(A[0]).resolve(); OUT = Path(A[1]).resolve(); N = int(A[2]) if len(A) > 2 else 4; W = int(A[3]) if len(A) > 3 else 320
STYLE = A[4] if len(A) > 4 else 'slalom'
GL = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.TCPServer(("127.0.0.1", 0), functools.partial(Q, directory=str(SRC.parent)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
url = f"http://127.0.0.1:{srv.server_address[1]}/{SRC.name}#debug&q=low"
REC = """() => { const R = window.__G.RACE; window.__rec = []; window.__recOn = true;
  const f = () => { if (!window.__recOn) return; const c = R.me; if (c && R.active) window.__rec.push([performance.timeOrigin + performance.now(), c.x, c.z, c.a, c.vx, c.vz, c.y, c.st, R.t]); requestAnimationFrame(f); };
  requestAnimationFrame(f); }"""
traces = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=GL)
    ctx = b.new_context(viewport={"width": W, "height": W // 2})
    ctx.route("**/*", lambda r: r.continue_() if r.request.url.startswith(("http://127.0.0.1", "blob:", "data:")) else r.abort())
    ctx.add_init_script("try { localStorage.setItem('gegich_onb', '1'); } catch (e) {}")
    pg = ctx.new_page(); pg.goto(url, wait_until="load", timeout=120000)
    pg.wait_for_function("document.getElementById('loading').classList.contains('hidden')", timeout=180000)
    for k in range(N):
        pg.evaluate("window.__G.raceSolo ? window.__G.raceSolo('gegich') : document.querySelector('#chaseBtn, #raceSoloBtn').click()")
        pg.wait_for_function("window.__G.RACE.active && !window.__G.RACE.frozen", timeout=60000)
        pg.evaluate(REC); pg.keyboard.down("ArrowUp")
        for i in range(18 if STYLE == 'slalom' else 5):
            key = "ArrowLeft" if i % 2 == 0 else "ArrowRight"
            if STYLE == 'slalom': pg.keyboard.down(key); pg.wait_for_timeout(250 + (k * 70 + i * 37) % 200); pg.keyboard.up(key); pg.wait_for_timeout(200 + (k * 53 + i * 29) % 250)
            else: pg.wait_for_timeout(1600); pg.keyboard.down(key); pg.wait_for_timeout(120); pg.keyboard.up(key)
        pg.keyboard.up("ArrowUp")
        tr = pg.evaluate("window.__recOn = false, window.__rec")
        traces.append([[round(v, 3) for v in r] for r in tr])
        fps = (len(tr) - 1) / ((tr[-1][0] - tr[0][0]) / 1000)
        print(f"заезд {k + 1}: {len(tr)} кадров, {fps:.1f} кадров/с", flush=True)
        pg.evaluate("window.__G.RACE.stop()")
    b.close()
srv.shutdown()
OUT.write_text(json.dumps({'new': {'traces': traces}}))
print('записано', OUT)
