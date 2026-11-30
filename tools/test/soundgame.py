"""Звук в самой игре (этап 3.4): гонка идёт в реальном времени, анализатор на общем выходе меряет громкость.
Проверяет: контекст звука работает, голоса созданы, заводка, газ и ручник слышны, сирена у патрульной рядом,
музыка тише в напряжённый момент, ошибок нет. Нужен флаг автозапуска звука (жеста пользователя в тесте нет).

python3 -I tools/test/soundgame.py next/index.html [high|low]
"""
import functools, http.server, json, socketserver, sys, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

SRC = Path(sys.argv[1]).resolve(); Q = sys.argv[2] if len(sys.argv) > 2 else 'high'
class S(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.TCPServer(("127.0.0.1", 0), functools.partial(S, directory=str(SRC.parent))); threading.Thread(target=srv.serve_forever, daemon=True).start()
url = f"http://127.0.0.1:{srv.server_address[1]}/{SRC.name}#debug&q={Q}"
GL = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--autoplay-policy=no-user-gesture-required"]
errs = []
METER = """(() => { const G = window.__G, c = G.Snd.ctx; if (!G.__an) { const a = c.createAnalyser(); a.fftSize = 2048; G.Snd.master.connect(a); G.__an = a; G.__buf = new Float32Array(2048); }
  G.__an.getFloatTimeDomainData(G.__buf); let s = 0; for (const v of G.__buf) s += v * v; return Math.round(10 * 20 * Math.log10(Math.sqrt(s / 2048) + 1e-9)) / 10; })()"""
def meter(pg, sec):
    out = []
    for _ in range(int(sec * 10)): out.append(pg.evaluate(METER)); pg.wait_for_timeout(100)
    return out
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=GL)
    pg = b.new_page(viewport={"width": 640, "height": 300})
    pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
    pg.on("pageerror", lambda e: errs.append("PAGEERROR " + str(e)))
    pg.goto(url, wait_until="load", timeout=120000)
    pg.wait_for_function("document.getElementById('loading').classList.contains('hidden')", timeout=120000)
    res = {'voices': pg.evaluate("(() => { window.__G.raceSolo('gegich'); const A = window.__G.RA; return A && A.on ? { eng: A.eng.length, sir: A.sir.length, starter: A.ign > 0, muted: A.eng[0].mute } : null; })()")}
    res['state'] = pg.evaluate("window.__G.Snd.ctx && window.__G.Snd.ctx.state")
    res['start_db'] = meter(pg, 1.8)              # отсчёт: стартер и заводка
    pg.wait_for_timeout(2500)
    pg.evaluate("window.__G.RACE.frozen = false")
    pg.keyboard.down('w'); res['gas_db'] = meter(pg, 2.0)
    pg.keyboard.down(' '); pg.keyboard.down('a'); res['hb_db'] = meter(pg, 1.0)
    res['squeal_live'] = pg.evaluate("window.__G.RA.sq.live")
    pg.keyboard.up(' '); pg.keyboard.up('a'); pg.keyboard.up('w')
    # патрульная вплотную: сирена, крякалка, музыка тише
    res['cop'] = pg.evaluate("""(() => { const G = window.__G, R = G.RACE, me = R.me, c = R.list.find((o) => o.role === 'guard');
      if (!c) return null; c.x = me.x + 12; c.z = me.z; c.vx = me.vx; c.vz = me.vz; c.ai.rev = 0; return { music0: +G.RA.music.toFixed(3) }; })()""")
    pg.wait_for_timeout(1200)
    if res['cop']:
        res['cop']['music_near'] = pg.evaluate("+window.__G.RA.music.toFixed(3)"); res['cop']['siren_live'] = pg.evaluate("window.__G.RA.sir[0].live")
    res['live_voices'] = pg.evaluate("window.__G.RA.eng.map((v) => v.live).concat(window.__G.RA.sir.map((v) => v.live))")
    pg.evaluate("window.__G.RACE.stop()"); pg.wait_for_timeout(1500)
    res['after_stop_db'] = meter(pg, 0.5); res['ra_on_after'] = pg.evaluate("window.__G.RA.on")
    b.close()
def avg(a): return round(sum(a) / max(1, len(a)), 1)
for k in ('start_db', 'gas_db', 'hb_db', 'after_stop_db'): res[k] = {'avg': avg(res[k]), 'min': min(res[k]), 'max': max(res[k])}
print(json.dumps({"q": Q, "res": res, "errors": [e for e in errs if 'Failed to load resource' not in e][:10]}, ensure_ascii=False, indent=1))
