"""Снимки с заданных точек камеры + вызовы отрисовки в каждом кадре (для знаковых мест: до/после, прод/новая).

python3 -I tools/test/views.py next/index.html /tmp/v high gostiny     (наборы - VIEWS ниже; [webkit] последним - движок Safari)
"""
import functools, os, http.server, json, socketserver, sys, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

SRC = Path(sys.argv[1]).resolve(); OUT = Path(sys.argv[2]).resolve(); OUT.mkdir(parents=True, exist_ok=True)
Q = sys.argv[3] if len(sys.argv) > 3 else 'high'; SET = sys.argv[4] if len(sys.argv) > 4 else 'gostiny'; WK = 'webkit' in sys.argv[5:]
WEA = next((a[4:] for a in sys.argv[5:] if a.startswith('wea=')), 'gold')  # погода снимков: gold (9.7, основная) | day (пасмурно) | night | white | rain
ROOT = SRC.parent
while not (ROOT / 'tools').exists() and ROOT != ROOT.parent: ROOT = ROOT.parent
VIEWS = {
    # Большой Гостиный двор (этап 7.9): с Невского, угол Невского и Садовой, вдоль Садовой, из галереи вверх, сверху
    'gostiny': {'01_nevsky': [-430, 2.6, 1052, -456, 6.5, 1083, 62], '02_corner': [-332, 3.4, 1078, -380, 7, 1112, 60],
                '03_side_lomonosova': [-466, 3.0, 1268, -540, 7, 1214, 62], '03b_side_west': [-690, 3.0, 1176, -632, 7, 1110, 62], '04_arcade_close': [-500, 1.7, 1058, -506, 5.5, 1070, 70],
                '05_above': [-470, 95, 940, -540, 0, 1180, 55]},
    # Елисеевский магазин (этап 7.10): с Невского напротив, угол с Малой Садовой, вдоль Невского издали
    # Пассаж (этап 7.11): напротив через Невский, наискось
    'close1': {'04_close': [-346, 1.7, 1046, -332, 6, 1037, 58]}, 'one': {'02_along': [-390, 1.8, 1050, -300, 7, 1038, 60]}, 'street': {'04_close': [-346, 1.7, 1046, -332, 6, 1037, 58], '01_wall': [-352, 2.0, 1056, -340, 7, 1036, 60], '02_along': [-390, 1.8, 1050, -300, 7, 1038, 60], '03_far': [-420, 3.0, 1062, -300, 12, 1040, 64]},
    'sun': {'01_west': [-349, 1.7, 1081, -449, 9, 1060, 62], '02_east': [-349, 1.7, 1081, -249, 5, 1100, 62], '03_high': [-280, 45, 1130, -620, 10, 1020, 60], '04_tosun': [-349, 1.7, 1081, -440, 33.5, 1108, 70], '05_side': [-349, 1.7, 1081, -340, 3, 1000, 62]},
    'cross': {'04_curbc': [-352.5, 1.1, 1075.0, -349.5, 0.0, 1079.2, 55], '01_cross': [-349, 1.7, 1081, -358, 0.4, 1068, 62], '02_curb': [-343, 0.9, 1079.5, -333, 0.1, 1078, 60], '03_tl': [-366, 1.7, 1050, -352, 2.6, 1060, 60], '05_curbz': [-352.0, 0.55, 1076.6, -349.6, 0.05, 1079.6, 50]},
    'kazan': {'01_col': [-860, 2.2, 1020, -900, 9, 1050, 60], '02_mid': [-884, 2.8, 990, -906, 14, 1065, 62]},
    'passage': {'01_front': [-366, 2.8, 1066, -373, 8, 1034, 62], '02_oblique': [-320, 3.2, 1062, -372, 8, 1034, 60],
                '03_close_ground': [-368, 1.8, 1048, -374, 3.5, 1036, 60], '04_close_upper': [-366, 4.0, 1050, -372, 13, 1036, 58]},
    'eliseev': {'01_nevsky': [-150, 2.8, 1118, -160, 9, 1088, 64], '02_corner': [-205, 3.2, 1112, -170, 9, 1075, 62], '03_far': [-60, 3.5, 1130, -165, 9, 1086, 55]},
}
class S(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.TCPServer(("127.0.0.1", 0), functools.partial(S, directory=str(ROOT))); threading.Thread(target=srv.serve_forever, daemon=True).start()
GL = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]
res = {}; errs = []
with sync_playwright() as p:
    VP = os.environ.get('VIEWS_VP', '915x412x2').split('x')  # 11: VIEWS_VP=640x300x1 - мелко (Ультра в программной эмуляции иначе рисует кадр минутами)
    vp = {"width": int(VP[0]), "height": int(VP[1])}; dsf = float(VP[2]) if len(VP) > 2 else 1
    if WK: b = p.webkit.launch(); ctx = b.new_context(viewport=vp, device_scale_factor=dsf)
    else: b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=GL); ctx = b.new_context(viewport=vp, device_scale_factor=dsf)
    pg = ctx.new_page(); pg.add_init_script("try { localStorage.setItem('gegich_onb', '1'); } catch (e) {}")
    pg.on("pageerror", lambda e: errs.append(str(e))); pg.on("console", lambda m: errs.append(m.text) if (m.type == "error" or 'NaN' in m.text) and "404" not in m.text and "telegram" not in m.text.lower() and "ERR_FAILED" not in m.text else None)
    pg.goto(f"http://127.0.0.1:{srv.server_address[1]}/{SRC.relative_to(ROOT)}#debug&q={Q}{os.environ.get('VHASH', '')}", wait_until="load", timeout=180000)
    pg.wait_for_function("document.getElementById('loading').classList.contains('hidden')", timeout=240000)
    pg.evaluate("window.__G.RACE.weatherForce = '" + WEA + "'"); pg.evaluate("document.getElementById('startBtn').click()")
    pg.wait_for_function("(() => { const R = window.__G.RACE; return R.active && !R.frozen && R.t > 0.3; })()", timeout=int(os.environ.get('VTIMEOUT', '60')) * 1000)
    pg.evaluate("(() => { const G = window.__G; G.Game.hold = true; G.PREF.cine = false; })()")
    if SET == 'trees':  # этап 9: деревья, кусты, трава - точки ищем по карте (дерево рядом с кустами у спавна)
        VIEWS['trees'] = pg.evaluate("""(() => { const RW = window.__G.RW, P = RW.props, sp = RW.spawnG || [0, 0];
          const bs = P.filter((p) => p.kind === 'bush'), ts = P.filter((p) => p.kind === 'tree');
          const d2 = (p) => (p.x - sp[0]) ** 2 + (p.z - sp[1]) ** 2; bs.sort((a, b) => d2(a) - d2(b));
          let best = null; for (const b of bs.slice(0, 400)) { const t = ts.find((t) => Math.hypot(t.x - b.x, t.z - b.z) < 9); if (t) { best = [b, t]; break; } }
          if (!best) best = [bs[0], ts[0]];
          const [b, t] = best, dx = t.x - b.x, dz = t.z - b.z, l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l;
          return { '01_tree': [t.x - ux * 13 + uz * 4, 1.8, t.z - uz * 13 - ux * 4, t.x, 3.6, t.z, 60],
                   '02_tree_up': [t.x - ux * 4, 1.6, t.z - uz * 4, t.x, 5.5, t.z, 70],
                   '03_bush': [b.x - ux * 3.5 + uz * 1.5, 1.4, b.z - uz * 3.5 - ux * 1.5, b.x, 0.5, b.z, 60],
                   '04_grass': [b.x + uz * 3, 1.0, b.z - ux * 3, b.x + uz * 9, 0.1, b.z - ux * 9, 62] }; })()""")
    for name, cam in VIEWS[SET].items():
        c = pg.evaluate("(c) => { const G = window.__G, R = G.RACE; R.dbgCam = c; const n = []; for (let i = 0; i < 4; i++) { R.tick(1 / 30); n.push(G.renderer.info.render.calls); } G.renderer.getContext().finish(); return Math.max(...n.slice(1)); }", cam)
        pg.screenshot(path=str(OUT / (name + '.png'))); res[name] = c; print(name, 'вызовов', c, flush=True)
    res['extra'] = pg.evaluate("(() => { const RW = window.__G.RW; return { gostiny: RW.gostiny || null, eliseev: RW.eliseev || null, passage: RW.passage || null }; })()")
    b.close()
res['errors'] = errs[:5]
json.dump(res, open(OUT / 'views.json', 'w'), ensure_ascii=False, indent=1); print(json.dumps(res, ensure_ascii=False))
sys.exit(1 if errs else 0)
