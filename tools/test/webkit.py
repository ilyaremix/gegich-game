"""Проверка в WebKit (движок Safari и Telegram на iPhone): грузится, гонка стартует, нет ошибок шейдеров.

python3 -I tools/test/webkit.py next/index.html /tmp/wk [high|medium|low|ultra]
Один раз поставить браузер: python3 -m playwright install webkit
Пишет возможности WebGL (WebGL 2, multi_draw, float-буферы), число вызовов отрисовки и скриншоты меню и гонки.
"""
import functools, http.server, socketserver, threading, sys, json
from pathlib import Path
from playwright.sync_api import sync_playwright
SRC = Path(sys.argv[1]).resolve(); OUT = Path(sys.argv[2]); OUT.mkdir(parents=True, exist_ok=True); Q = sys.argv[3] if len(sys.argv) > 3 else 'high'
class S(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.TCPServer(("127.0.0.1", 0), functools.partial(S, directory=str(SRC.parent))); threading.Thread(target=srv.serve_forever, daemon=True).start()
url = f"http://127.0.0.1:{srv.server_address[1]}/index.html#debug&q={Q}"
logs = []
with sync_playwright() as p:
    b = p.webkit.launch()
    ctx = b.new_context(viewport={"width": 932, "height": 430}, device_scale_factor=1)
    pg = ctx.new_page()
    pg.on("console", lambda m: logs.append(m.type + ': ' + m.text[:300]))
    pg.on("pageerror", lambda e: logs.append("PAGEERROR " + str(e)[:300]))
    pg.goto(url, wait_until="load", timeout=180000)
    try:
        pg.wait_for_function("document.getElementById('loading') && /hidden/.test(document.getElementById('loading').className)", timeout=180000)
    except Exception as e:
        logs.append('LOAD TIMEOUT ' + str(e)[:100])
    info = pg.evaluate("(() => { const G = window.__G; if (!G) return 'no __G'; const gl = G.renderer.getContext(); return { webgl2: !!(gl && gl.texStorage2D), multiDraw: G.renderer.extensions.has('WEBGL_multi_draw'), floatRT: G.renderer.extensions.has('EXT_color_buffer_float'), post: G.POST.level, hdr: G.POST.hdr, ver: gl.getParameter(gl.VERSION), rend: gl.getParameter(gl.RENDERER) }; })()")
    pg.screenshot(path=str(OUT / 'wk_menu.png'))
    pg.evaluate("window.__G.raceCountdown(12345, 'gegich', true)"); pg.wait_for_timeout(8000)
    pg.evaluate("window.__G.Game.hold = true; document.getElementById('rHud').style.visibility = 'hidden'"); pg.wait_for_timeout(1500)
    calls = pg.evaluate("(() => { const G = window.__G; G.RACE.tick(0.016); return G.renderer.info.render.calls; })()")
    pg.wait_for_timeout(500); pg.screenshot(path=str(OUT / 'wk_race.png'))
    b.close()
print(json.dumps({"info": info, "calls": calls, "logs": [l for l in logs if 'ERR_' not in l][:20]}, ensure_ascii=False, indent=1))
