"""Картинка (этап 2): скриншоты меню и гонки с фиксированных ракурсов на заданном пресете.

python3 -I tools/test/look.py next/index.html out_dir [high|medium|low|ultra] [WxH]
Ракурсы: меню, вид из-за машины; Петербург - Невский, Казанский, Зингер, Спас, Дворцовая, арка Главного штаба,
мечеть, Марсово поле, Нева, вид сверху, деревья, неон (ближняя к старту вывеска), даль на север (телебашня, Лахта), Исаакий (старая карта - канал, улица, сверху, мост, деревья).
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
EXTRA = sys.argv[5] if len(sys.argv) > 5 else ""
url = f"http://127.0.0.1:{srv.server_address[1]}/{SRC.name}#debug&q={Q}{EXTRA}"
GL = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]
errs = []
VIEWS = """(() => { const G = window.__G, RW = G.RW;
  const tree = () => { const ts = RW.props.filter(p => p.kind === 'tree'); const t = ts[Math.floor(ts.length / 3)] || { x: 0, z: 0 }; return [t.x + 9, 2.2, t.z + 7, t.x, 3.6, t.z, 60]; };
  if (G.MAP() === 'spb') {
    const s = RW.spawnG, fx = -Math.sin(s[2]), fz = -Math.cos(s[2]);
    const isaac = () => { const d = (RW.spb.bridges.find(r => /Дворцов/.test(r.name || '')) || {}).pts; const q = d ? d[Math.floor(d.length / 2)] : [-1600, 300];
      return [q[0], 7, q[1], q[0] + (-1930 - q[0]) * 0.3, 28, q[1] + (1097 - q[1]) * 0.3, 56]; };
    const neon = () => { const L = (RW.neon || []).slice().sort((a, b) => Math.hypot(a.x - s[0], a.z - s[1]) - Math.hypot(b.x - s[0], b.z - s[1])); const n = L[0]; if (!n) return [s[0], 3, s[1], s[0] + fx, 3, s[1] + fz, 60];
      const rx = n.nz, rz = -n.nx; return [n.x + n.nx * 13 + rx * 5, 2.2, n.z + n.nz * 13 + rz * 5, n.x, n.y, n.z, 58]; };
    const br = (RW.spb.bridges.find(r => /Троицкий/.test(r.name || '')) || RW.spb.bridges[0]).pts, bm = br[Math.floor(br.length / 2)];
    return {
      nevsky: [s[0] - fx * 6, 2.6, s[1] - fz * 6, s[0] + fx * 60, 3, s[1] + fz * 60, 64],
      kazan: [-884, 2.8, 968, -906, 16, 1065, 66],
      singer: [-858, 2.8, 1000, -837, 14, 893, 66],
      spas: [-590, 6, 445, -666, 28, 432, 64],
      palace: [-1330, 5, 610, -1400, 20, 520, 60],
      arch: [-1340, 6, 610, -1314, 22, 651, 60],
      mosque: [-951, 6, -1330, -951, 22, -1248, 64],
      mars: [-478, 9, 62, -500, 0.5, 43, 60],
      neva: [bm[0] + 120, 6, bm[1] + 40, bm[0], 2, bm[1], 62],
      aerial: [-600, 170, 1250, -880, 0, 920, 58],
      trees: tree(),
      neon: neon(),
      skyN: [bm[0], 7, bm[1], bm[0] - 260, 24, bm[1] - 420, 60],
      skyIsaac: isaac(),
    };
  }
  const b = RW.bridges[0] || { x: -200 }, gx = RW.GX, gz = RW.GZ;
  return {
    canal: [b.x + 34, 7, 16, b.x - 6, 0, -2, 62],
    street: [gx[2] + 2.5, 2.6, gz[4] + 34, gx[2] + 1.5, 2.4, gz[3], 66],
    aerial: [-60, 75, 150, -110, 0, -10, 58],
    bridge: [b.x, 3.2, 1.5, b.x - 90, -1.2, -2, 62],
    trees: tree(),
  }; })()"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=GL)
    ctx = b.new_context(viewport={"width": W, "height": H}, device_scale_factor=1.5, is_mobile=True, has_touch=True)
    ctx.route("**/*", lambda r: r.continue_() if r.request.url.startswith(("http://127.0.0.1", "blob:", "data:")) else r.abort())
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
    info = pg.evaluate("(() => { const r = window.__G.renderer.info.render; return { calls: r.calls, tris: r.triangles, post: window.__G.POST.level, hdr: window.__G.POST.hdr, map: window.__G.MAP(), spb: window.__G.RW.spb ? window.__G.RW.spb.stat : null, props: window.__G.RW.props.length, roads: window.__G.RW.roads.length, gv: window.__G.RW.gv.length, spots: window.__G.RW.spots.length }; })()")
    b.close()
print(json.dumps({"q": Q, "info": info, "errors": errs[:10]}, ensure_ascii=False))
