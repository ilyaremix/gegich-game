"""Быстрая проверка сборки: грузится ли, нет ли ошибок, стартует ли соло-гонка.

python3 -I tools/test/smoke.py next/index.html out_dir [seed]
"""
import functools, http.server, json, socketserver, sys, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

SRC = Path(sys.argv[1]).resolve(); OUT = Path(sys.argv[2]).resolve(); OUT.mkdir(parents=True, exist_ok=True)
SEED = int(sys.argv[3]) if len(sys.argv) > 3 else 12345
h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(SRC.parent)); h.log_message = lambda *a, **k: None
srv = socketserver.TCPServer(("127.0.0.1", 0), h); threading.Thread(target=srv.serve_forever, daemon=True).start()
url = f"http://127.0.0.1:{srv.server_address[1]}/{SRC.name}#debug"
errors, warns = [], []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
    ctx = b.new_context(viewport={"width": 915, "height": 412}, device_scale_factor=2, is_mobile=True, has_touch=True)
    ctx.route("**/*", lambda r: r.continue_() if r.request.url.startswith(("http://127.0.0.1", "blob:", "data:")) else r.abort())
    pg = ctx.new_page()
    pg.on("console", lambda m: (errors if m.type == "error" else warns if m.type == "warning" else []).append(m.text))
    pg.on("pageerror", lambda e: errors.append("PAGEERROR " + str(e)))
    pg.goto(url, wait_until="load", timeout=120000); pg.wait_for_timeout(2000)
    pg.screenshot(path=str(OUT / "menu_landscape.png"))
    has = pg.evaluate("!!window.__G")
    if has:
        pg.evaluate(f"window.__G.raceCountdown({SEED}, 'gegich', true)")
        pg.wait_for_timeout(4600)
        pg.screenshot(path=str(OUT / "race_start.png"))
        pg.keyboard.down("ArrowUp"); pg.wait_for_timeout(5000); pg.keyboard.up("ArrowUp")
        pg.screenshot(path=str(OUT / "race_drive.png"))
        info = pg.evaluate("(() => { const R = window.__G.renderer; return { calls: R.info.render.calls, tris: R.info.render.triangles, rev: window.__G.THREE.REVISION }; })()")
    else:
        info = None
    b.close()
res = {"hook": has, "info": info, "errors": [e for e in errors if "ERR_FAILED" not in e and "net::" not in e][:20], "warnings": warns[:10]}
print(json.dumps(res, ensure_ascii=False, indent=1))
