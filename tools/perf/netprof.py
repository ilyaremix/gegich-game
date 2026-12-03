"""Оптимизация (11): онлайн вдвоём - время кадра и разбор сообщений у хоста и гостя (два браузера, локальный MQTT-брокер).

python3 -I tools/perf/netprof.py <index.html> <out.json> [low|high]

Игровой цикл идёт сам (requestAnimationFrame), замеряется каждый RACE.tick, каждое сетевое сообщение (RACE.onNet - сколько
и сколько мс), сборка мусора (падение кучи), за 15 с: хост ходит и стреляет, гость ходит. Числа - для сравнения сборок.
"""
import functools, http.server, json, socketserver, subprocess, sys, threading, time
from pathlib import Path
from playwright.sync_api import sync_playwright
SRC = Path(sys.argv[1]).resolve(); OUTF = Path(sys.argv[2]); Q = sys.argv[3] if len(sys.argv) > 3 else 'low'
HERE = Path(__file__).resolve().parent; TT = HERE.parent / 'test'
PORT = 18897
broker = subprocess.Popen(["node", str(TT / "broker.mjs"), str(PORT)], stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
time.sleep(1.5)
class Hq(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.ThreadingTCPServer(("127.0.0.1", 0), functools.partial(Hq, directory=str(SRC.parent))); srv.daemon_threads = True
threading.Thread(target=srv.serve_forever, daemon=True).start()
url = f"http://127.0.0.1:{srv.server_address[1]}/{SRC.name}#debug&q={Q}&broker=" + f"ws%3A%2F%2F127.0.0.1%3A{PORT}"
PROBE = r"""() => { const R = __G.RACE, S = window.__np = { tick: [], msg: 0, msgMs: 0, msgMax: 0, gc: 0, h0: performance.memory.usedJSHeapSize, kinds: {} };
  const t0 = R.tick, n0 = R.onNet;
  R.tick = function (dt) { const t = performance.now(); t0.call(this, dt); S.tick.push(performance.now() - t); const h = performance.memory.usedJSHeapSize; if (h < S.h0) S.gc++; S.h0 = h; };
  R.onNet = function (m) { const t = performance.now(); n0.call(this, m); const d = performance.now() - t; S.msg++; S.msgMs += d; if (d > S.msgMax) S.msgMax = d; const k = m && m.t || '?'; S.kinds[k] = (S.kinds[k] || 0) + 1; }; }"""
def summ(S, sec):
    a = sorted(S['tick']); n = len(a)
    if not n: return {}
    return dict(frames=n, fps=round(n / sec, 1), avg=round(sum(a) / n, 1), p95=round(a[int(n * 0.95)], 1), p99=round(a[min(n - 1, int(n * 0.99))], 1), max=round(a[-1], 1),
                f50=sum(1 for x in a if x > 50), msg_s=round(S['msg'] / sec, 1), msg_ms_s=round(S['msgMs'] / sec, 2), msg_max=round(S['msgMax'], 2), gc=S['gc'],
                kinds={k: round(v / sec, 1) for k, v in sorted(S['kinds'].items(), key=lambda x: -x[1])[:8]})
res = {'q': Q}; errs = []
try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--enable-precise-memory-info"])
        pages = []
        for name in ("host", "guest"):
            ctx = b.new_context(viewport={"width": 640, "height": 300})
            ctx.route("**/*", lambda r: r.continue_() if r.request.url.startswith(("http://127.0.0.1", "blob:", "data:")) else r.abort())
            ctx.add_init_script("try { localStorage.setItem('gegich_onb', '1'); } catch (e) {}")
            pg = ctx.new_page(); pg.on("pageerror", lambda e, n=name: errs.append(n + ": " + str(e)))
            pg.goto(url, wait_until="load", timeout=300000); pages.append(pg)
        host, guest = pages
        for pg in pages: pg.wait_for_function("document.getElementById('loading').classList.contains('hidden')", timeout=600000, polling=500)
        js = lambda pg, sel: pg.evaluate(f"document.querySelector('{sel}').click()")
        js(host, '#onlineBtn'); host.fill('#nickIn', 'Хост'); js(host, '#createBtn')
        host.wait_for_function("/^[A-Z0-9]{5}$/.test(document.getElementById('roomCode').textContent.trim())", timeout=30000)
        code = host.inner_text('#roomCode').strip()
        js(guest, '#onlineBtn'); guest.fill('#nickIn', 'Гость'); guest.fill('#codeIn', code); js(guest, '#joinBtn')
        host.wait_for_function("window.__G.NET.connected && window.__G.NET.roster.length >= 2", timeout=60000)
        host.wait_for_timeout(3000); js(host, '#vsStart')
        for pg in pages: pg.wait_for_function("window.__G.RACE.active && !window.__G.RACE.frozen && window.__G.RACE.t > 0.5", timeout=180000)
        host.wait_for_timeout(6000)
        for pg in pages: pg.evaluate(PROBE)
        host.keyboard.down('KeyW'); guest.keyboard.down('KeyW')
        host.evaluate("() => { const R = __G.RACE; __G.sbxSelect(R, 3); R.mouseFire = true; }")
        t0 = time.time(); host.wait_for_timeout(15000); sec = time.time() - t0
        host.keyboard.up('KeyW'); guest.keyboard.up('KeyW'); host.evaluate("() => { __G.RACE.mouseFire = false; }")
        res['host'] = summ(host.evaluate("() => window.__np"), sec); res['guest'] = summ(guest.evaluate("() => window.__np"), sec)
        b.close()
finally:
    broker.kill()
res['errors'] = errs[:10]
print(json.dumps(res, ensure_ascii=False))
OUTF.write_text(json.dumps(res, ensure_ascii=False, indent=1), encoding='utf-8')
