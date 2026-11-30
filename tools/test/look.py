"""Картинка (этап 2): скриншоты меню и гонки с фиксированных ракурсов на заданном пресете.

python3 -I tools/test/look.py next/index.html out_dir [high|medium|low|ultra] [WxH]
Ракурсы: меню, вид из-за машины, канал с мостом, улица в центре, вид сверху, канал с моста, деревья вблизи.
"""
import functools, http.server, json, socketserver, sys, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

SRC = Path(sys.argv[1]).resolve(); OUT = Path(sys.argv[2]).resolve(); OUT.mkdir(parents=True, exist_ok=True)
Q = sys.argv[3] if len(sys.argv) > 3 else 'high'
W, H = (int(x) for x in (sys.argv[4] if len(sys.argv) > 4 else "915x412").split("x"))
class S(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.TCPServer(("127.0.0.1", 0), functools.partial(S, directory=str(SRC.parent))); threading.Thread(target=srv.serve_forever, daemon=True).start()
url = f"http://127.0.0.1:{srv.server_address[1]}/{SRC.name}#debug&q={Q}"
GL = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]
errs = []
VIEWS = """(() => { const RW = window.__G.RW, b = RW.bridges[0] || { x: -200 }, gx = RW.GX, gz = RW.GZ;
  return {
    canal: [b.x + 34, 7, 16, b.x - 6, 0, -2, 62],
    street: [gx[2] + 2.5, 2.6, gz[4] + 34, gx[2] + 1.5, 2.4, gz[3], 66],
    aerial: [-60, 75, 150, -110, 0, -10, 58],
    bridge: [b.x, 3.2, 1.5, b.x - 90, -1.2, -2, 62],
    trees: (() => { const ts = RW.props.filter(p => p.kind === 'tree'); const t = ts[Math.floor(ts.length / 3)] || { x: 0, z: 0 }; return [t.x + 9, 2.2, t.z + 7, t.x, 3.6, t.z, 60]; })(),
  }; })()"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=GL)
    ctx = b.new_context(viewport={"width": W, "height": H}, device_scale_factor=1.5, is_mobile=True, has_touch=True)
    ctx.route("**/*", lambda r: r.continue_() if r.request.url.startswith("http://127.0.0.1") else r.abort())
    pg = ctx.new_page()
    pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
    pg.on("pageerror", lambda e: errs.append("PAGEERROR " + str(e)))
    pg.goto(url, wait_until="load", timeout=120000)
    pg.wait_for_function("document.getElementById('loading').classList.contains('hidden')", timeout=120000)
    pg.wait_for_timeout(1500)
    pg.screenshot(path=str(OUT / f"{Q}_0_menu.jpg"), type="jpeg", quality=85)
    pg.evaluate("window.__G.raceCountdown(12345, 'gegich', true)"); pg.wait_for_timeout(6000)
    # SwiftShader рисует кадр гонки секунды, и скриншот не дожидается кадра. Останавливаем цикл
    # и рисуем каждый ракурс вручную, дожидаясь конца работы GPU (gl.finish).
    pg.evaluate("window.__G.Game.hold = true; document.getElementById('rHud').style.visibility = 'hidden'")
    pg.wait_for_timeout(3000)
    shot = """(v) => { const G = window.__G; G.RACE.dbgCam = v; G.RACE.tick(0.016); G.RACE.tick(0.016);
      G.renderer.getContext().finish(); return true; }"""
    views = {"drive": None}; views.update(pg.evaluate(VIEWS))
    for i, (name, v) in enumerate(views.items()):
        pg.evaluate(shot, v); pg.wait_for_timeout(400)
        pg.screenshot(path=str(OUT / f"{Q}_{i + 1}_{name}.jpg"), type="jpeg", quality=85, timeout=180000)
    info = pg.evaluate("(() => { const r = window.__G.renderer.info.render; return { calls: r.calls, tris: r.triangles, post: window.__G.POST.level, hdr: window.__G.POST.hdr }; })()")
    b.close()
print(json.dumps({"q": Q, "info": info, "errors": errs[:10]}, ensure_ascii=False))
