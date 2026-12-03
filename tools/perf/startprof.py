"""Оптимизация (11): что делает главный поток при нажатии ИГРАТЬ - профиль JS от нажатия до первого кадра песочницы.

python3 -I tools/perf/startprof.py <index.html> <high|low|...> [top]
Печатает самые долгие функции (включая вложенные вызовы) и длинные задачи. Имена - только у сборки без сжатия
(`npx vite build --minify false --outDir /tmp/x`).
"""
import functools, http.server, json, socketserver, sys, threading, time
from pathlib import Path
from playwright.sync_api import sync_playwright
SRC = Path(sys.argv[1]).resolve(); Q = sys.argv[2] if len(sys.argv) > 2 else 'high'; TOP = int(sys.argv[3]) if len(sys.argv) > 3 else 45
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.ThreadingTCPServer(("127.0.0.1", 0), functools.partial(H, directory=str(SRC.parent))); srv.daemon_threads = True
threading.Thread(target=srv.serve_forever, daemon=True).start()
url = f"http://127.0.0.1:{srv.server_address[1]}/{SRC.name}#debug&q={Q}"
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
    ctx = b.new_context(viewport={"width": 640, "height": 300})
    ctx.route("**/*", lambda r: r.continue_() if r.request.url.startswith(("http://127.0.0.1", "blob:", "data:")) else r.abort())
    ctx.add_init_script("try { localStorage.setItem('gegich_onb', '1'); } catch (e) {} window.__lt = []; try { new PerformanceObserver(l => { for (const e of l.getEntries()) window.__lt.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ type: 'longtask', buffered: true }); } catch (e) {}")
    pg = ctx.new_page(); cdp = ctx.new_cdp_session(pg)
    pg.goto(url, wait_until="load", timeout=300000)
    pg.wait_for_function("document.getElementById('loading').classList.contains('hidden')", timeout=600000, polling=500)
    pg.wait_for_timeout(3000)
    n0 = pg.evaluate("() => window.__lt.length")
    cdp.send("Profiler.enable"); cdp.send("Profiler.setSamplingInterval", {"interval": 500}); cdp.send("Profiler.start")
    t0 = time.time(); pg.click('#startBtn')
    pg.wait_for_function("() => !!(__G.RACE.active && !__G.RACE.frozen && __G.RACE.sbx)", timeout=600000, polling=200)
    pg.wait_for_timeout(2000)
    prof = cdp.send("Profiler.stop")['profile']; dt = time.time() - t0
    lt = pg.evaluate("() => window.__lt")[n0:]
    b.close()
nodes = {n['id']: n for n in prof['nodes']}
par = {}
for n in prof['nodes']:
    for c in n.get('children', []): par[c] = n['id']
def name(n):
    cf = n['callFrame']; return (cf['functionName'] or '(анон)') + ':' + str(cf.get('lineNumber', 0) + 1)
inc, slf = {}, {}
for sid, d in zip(prof['samples'], prof['timeDeltas']):
    d /= 1000; n = nodes[sid]; k = name(n); slf[k] = slf.get(k, 0) + d
    seen = set(); x = sid
    while x is not None:
        k2 = name(nodes[x])
        if k2 not in seen: seen.add(k2); inc[k2] = inc.get(k2, 0) + d
        x = par.get(x)
print('секунд от нажатия до готовности:', round(dt, 1), '| длинные задачи (мс):', sorted([d for _, d in lt], reverse=True)[:12])
print('ВКЛЮЧАЯ ВЛОЖЕННЫЕ:')
for k, v in sorted(inc.items(), key=lambda x: -x[1])[:TOP]: print(f'  {v:8.0f} мс  {k}')
print('СОБСТВЕННОЕ ВРЕМЯ:')
for k, v in sorted(slf.items(), key=lambda x: -x[1])[:25]: print(f'  {v:8.0f} мс  {k}')
