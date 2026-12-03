"""Этап 9.6: улица - разметка у перекрёстков, машины по своим полосам, прохожие по тротуарам и через «зебру».

python3 -I tools/test/street96.py next/index.html /tmp/s96 [low|high] [shots]
Считает: «зебры» (налезающие друг на друга, со светофором), машины потока на встречной полосе / против одностороннего,
прохожих на проезжей части вне «зебр», переходы по «зебре» и на какой свет. shots - ещё снимки перекрёстков сверху и с земли.
"""
import functools, os, http.server, json, socketserver, sys, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

SRC = Path(sys.argv[1]).resolve(); OUT = Path(sys.argv[2]).resolve(); OUT.mkdir(parents=True, exist_ok=True)
Q = sys.argv[3] if len(sys.argv) > 3 else 'low'; SHOTS = 'shots' in sys.argv[4:]
ROOT = SRC.parent
while not (ROOT / 'tools').exists() and ROOT != ROOT.parent: ROOT = ROOT.parent
class S(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.TCPServer(("127.0.0.1", 0), functools.partial(S, directory=str(ROOT))); threading.Thread(target=srv.serve_forever, daemon=True).start()
GL = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]
errs = []; res = {}
JS_STAT = """(() => { const G = window.__G, R = G.RACE, RW = G.RW;
  function segNear(x, z, hx, hz) { const L = RW.sgrid[Math.floor(x / 40) + ',' + Math.floor(z / 40)] || []; let b = null, bd = 1e9;
    for (const g of L) { const ex = g.bx - g.ax, ez = g.bz - g.az, el = Math.hypot(ex, ez) || 1; if (Math.abs((ex * hx + ez * hz) / el) < 0.9) continue;
      const t = Math.max(0, Math.min(1, ((x - g.ax) * ex + (z - g.az) * ez) / (el * el))), d = Math.hypot(x - g.ax - ex * t, z - g.az - ez * t); if (d < bd) { bd = d; b = g; } }
    return b; }
  let cars = 0, wrong = 0, ow = 0, owWrong = 0; const bad = [];
  for (const T of R.traffic) { if (T.stolen || T.wreck > 0 || T.hx === undefined) continue; if (G.rwCrossAt(T.x, T.z, T.hx, T.hz, 1, null)) continue; // на перекрёстке не считаем
    const g = segNear(T.x, T.z, T.hx, T.hz); if (!g || g.r.minor) continue; cars++;
    const ex = g.bx - g.ax, ez = g.bz - g.az, el = Math.hypot(ex, ez), dot = (ex * T.hx + ez * T.hz) / el;
    if (g.r.oneway) { ow++; if (dot < -0.5) { owWrong++; bad.push(['ow', Math.round(T.x), Math.round(T.z)]); } continue; }
    const t = ((T.x - g.ax) * ex + (T.z - g.az) * ez) / (el * el), cx = g.ax + ex * t, cz = g.az + ez * t, off = (T.x - cx) * -T.hz + (T.z - cz) * T.hx;
    if (off < -0.4) { wrong++; bad.push(['left', Math.round(T.x), Math.round(T.z), +off.toFixed(1)]); } }
  let peds = 0, onRoad = 0, waiting = 0, crossing = 0;
  for (const n of R.npcs) { if (n.st !== 'walk' && n.st !== 'stand') continue; peds++; if (n.cw === 1) waiting++; if (n.cw === 2) crossing++;
    if (n.cw !== 2 && n.cw !== 3 && G.spbOnRoad(RW, n.x, n.z)) onRoad++; }
  return { cars, wrong, ow, owWrong, bad: bad.slice(0, 6), peds, onRoad, waiting, crossing, ph: +G.tlPhase().toFixed(1) }; })()"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=GL); ctx = b.new_context(viewport={"width": 915, "height": 412}, device_scale_factor=2)
    pg = ctx.new_page(); pg.add_init_script("try { localStorage.setItem('gegich_onb', '1'); } catch (e) {}")
    pg.on("pageerror", lambda e: errs.append(str(e))); pg.on("console", lambda m: errs.append(m.text) if m.type == "error" and "404" not in m.text and "telegram" not in m.text.lower() and "ERR_" not in m.text else None)
    pg.goto(f"http://127.0.0.1:{srv.server_address[1]}/{SRC.relative_to(ROOT)}#debug&q={Q}", wait_until="load", timeout=180000)
    pg.wait_for_function("document.getElementById('loading').classList.contains('hidden')", timeout=240000)
    pg.evaluate("document.getElementById('startBtn').click()")
    pg.wait_for_function("(() => { const R = window.__G.RACE; return R.active && !R.frozen && R.t > 0.3; })()", timeout=60000)
    pg.evaluate("(() => { const G = window.__G; G.Game.hold = true; G.PREF.cine = false; })()")
    res['xwalks'] = pg.evaluate("""(() => { const X = window.__G.RW.xwalks; let over = 0;
      for (let i = 0; i < X.length; i++) for (let j = i + 1; j < X.length; j++) { const a = X[i], c = X[j], ox = c.x - a.x, oz = c.z - a.z;
        if (Math.hypot(ox, oz) > 30) continue; const al = Math.abs(ox * a.dx + oz * a.dz), lt = Math.abs(-ox * a.dz + oz * a.dx);
        if (al < 3 && lt < (a.w + c.w) / 2) over++; }
      return { n: X.length, lit: X.filter((x) => x.tl).length, overlap: over }; })()""")
    print('зебры', res['xwalks'], flush=True)
    # поведение: только логика (машины, прохожие) по 1/20 с; кадры не рисуем - быстро
    samples = []; crossed = {'green': 0, 'red': 0, 'nolight': 0}
    pg.evaluate("""(() => { const G = window.__G, R = G.RACE; window.__X = { g: 0, r: 0, n: 0 };
      R.npcs.forEach((n) => { n._cw = n.cw; }); })()""")
    for k in range(60):
        st = pg.evaluate("""(() => { const G = window.__G, R = G.RACE, X = window.__X;
          for (let i = 0; i < 20; i++) { R.t += 0.05; G.TL.off += 0.05; R.updTraffic(0.05); G.raceNpcs(R, 0.05);
            R.npcs.forEach((n) => { if (n.cw === 2 && n._cw !== 2) { const ph = G.tlPhase(); if (!n.X.tl) X.n++; else if (ph >= 18 && ph < 32) X.g++; else X.r++; } n._cw = n.cw; }); }
          return 1; })()""")
        if k % 6 == 5: s = pg.evaluate(JS_STAT); samples.append(s); print(k, s, flush=True)
    res['cross'] = pg.evaluate("window.__X")
    res['samples'] = samples
    tot = lambda key: sum(s[key] for s in samples)
    res['sum'] = {'cars': tot('cars'), 'wrong_side': tot('wrong'), 'oneway': tot('ow'), 'oneway_wrong': tot('owWrong'), 'peds': tot('peds'), 'peds_on_road': tot('onRoad')}
    if SHOTS:
        cams = pg.evaluate("""(() => { const G = window.__G, R = G.RACE, X = G.RW.xwalks, me = R.me;
          const s = X.filter((x) => x.tl).sort((a, b) => Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(b.x - me.x, b.z - me.z)).slice(0, 3);
          const o = {}; s.forEach((x, i) => { const jx = x.x - x.dx * 14, jz = x.z - x.dz * 14;
            o['0' + (i + 1) + '_top'] = [jx + 0.1, 55, jz + 0.1 + 6, jx, 0, jz, 60];
            o['0' + (i + 1) + '_ground'] = [x.x + x.dx * 24 - x.dz * 2, 1.7, x.z + x.dz * 24 + x.dx * 2, jx, 0.6, jz, 62]; });
          return o; })()""")
        for name, cam in cams.items():
            pg.evaluate("(c) => { const G = window.__G, R = G.RACE; R.dbgCam = c; for (let i = 0; i < 3; i++) R.tick(1 / 30); G.renderer.getContext().finish(); }", cam)
            pg.screenshot(path=str(OUT / (name + '.png'))); print('снимок', name, flush=True)
    b.close()
res['errors'] = errs[:6]
json.dump(res, open(OUT / 'street96.json', 'w'), ensure_ascii=False, indent=1); print(json.dumps({k: res[k] for k in ('xwalks', 'cross', 'sum', 'errors')}, ensure_ascii=False))
