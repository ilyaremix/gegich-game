"""Грубая цена кадра на GPU: время отрисовки кадра гонки в программном GPU (SwiftShader) с gl.finish().

python3 -I tools/perf/gpucost.py <index.html> <q> [кадров] [WxH]

SwiftShader рисует на процессоре, поэтому время кадра растёт вместе с работой пиксельных шейдеров,
числом треугольников и проходов - годится, чтобы сравнить две сборки между собой на одной машине
(абсолютные числа к телефону отношения не имеют). Камера - обычная, за машиной, на старте гонки (seed 12345).
Конец кадра ждём синхронным чтением пикселя. Главный цикл игры останавливается (requestAnimationFrame подменяется), кадры рисуются вручную.
Работает и со старыми сборками: нужен только #debug-хук window.__G (RACE, renderer, raceCountdown).
"""
import functools, http.server, json, socketserver, statistics, sys, threading, time
from pathlib import Path
from playwright.sync_api import sync_playwright

SRC = Path(sys.argv[1]).resolve(); Q = sys.argv[2]
N = int(sys.argv[3]) if len(sys.argv) > 3 else 6
W, H = (int(x) for x in (sys.argv[4] if len(sys.argv) > 4 else "915x412").split("x"))
class S(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.TCPServer(("127.0.0.1", 0), functools.partial(S, directory=str(SRC.parent))); threading.Thread(target=srv.serve_forever, daemon=True).start()
url = f"http://127.0.0.1:{srv.server_address[1]}/{SRC.name}#debug&q={Q}" + __import__("os").environ.get("XH", "")  # 14: XH="&nomir" - добавка к адресу
GL = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=GL)
    ctx = b.new_context(viewport={"width": W, "height": H}, device_scale_factor=1, is_mobile=True, has_touch=True)
    ctx.route("**/*", lambda r: r.continue_() if r.request.url.startswith("http://127.0.0.1") else r.abort())
    pg = ctx.new_page()
    pg.goto(url, wait_until="load", timeout=180000)
    pg.wait_for_function("document.getElementById('loading') && /hidden/.test(document.getElementById('loading').className)", timeout=180000)
    pg.evaluate("window.__G.raceCountdown(12345, 'gegich', true)"); pg.wait_for_timeout(7000)
    pg.evaluate("window.requestAnimationFrame = function () { return 0; }"); pg.wait_for_timeout(2500)
    # динамическое разрешение могло успеть понизить масштаб - выставляем одинаковый буфер для всех сборок
    pg.evaluate("""([w, h]) => { const G = window.__G; G.renderer.setPixelRatio(1); G.renderer.setSize(w, h, false);
      if (G.POST && G.POST.composer) G.POST.composer.setSize(w, h, false); }""", [W, H])
    # gl.finish() в Chrome не ждёт GPU-процесс; синхронное чтение пикселя - ждёт
    res = pg.evaluate("""(n) => { const G = window.__G, gl = G.renderer.getContext(), px = new Uint8Array(4), out = [];
      const sync = () => { G.renderer.setRenderTarget(null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); };
      G.RACE.tick(0.016); sync();
      for (let i = 0; i < n; i++) { const t = performance.now(); G.RACE.tick(0.016); sync(); out.push(performance.now() - t); }
      const r = G.renderer.info.render, sz = G.renderer.getDrawingBufferSize(new G.THREE.Vector2());
      return { ms: out, calls: r.calls, tris: r.triangles, buf: [sz.x, sz.y] }; }""", N)
    b.close()
ms = sorted(res["ms"])
print(json.dumps({"file": str(SRC.relative_to(Path.cwd())) if SRC.is_relative_to(Path.cwd()) else str(SRC), "q": Q, "median_ms": round(statistics.median(ms), 1), "min_ms": round(ms[0], 1),
                  "calls": res["calls"], "tris": res["tris"], "buffer": res["buf"]}, ensure_ascii=False))
