"""Этап 14: процессор кадра без видеокарты - сумма времени JS (CDP Profiler) и мусор на кадр, кадры R.tick(1/30) вручную.

python3 -I tools/perf/jsprof.py <index.html> <low|medium|high|ultra> [foot|fight] [кадров=120]     (XH="&nomir" - добавка к адресу)

В песочнице видеокарта программная (SwiftShader) и время кадра упирается в неё; js_ms_f - только код JS (игра + three),
gc_ms_f - сборка мусора, alloc_kb_f - выделено памяти на кадр (с учётом уже собранного), js - самые тяжёлые функции,
alloc - кто выделяет (функция <- вызвавшая). Для имён функций - сборка без сжатия: cd game && npx vite build --minify false --outDir /tmp/x
"""
import functools, http.server, json, socketserver, sys, threading, time, collections
from pathlib import Path
from playwright.sync_api import sync_playwright
SRC = Path(sys.argv[1]).resolve(); Q = sys.argv[2]; SCN = sys.argv[3] if len(sys.argv) > 3 else "foot"; N = int(sys.argv[4]) if len(sys.argv) > 4 else 120
class S(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.ThreadingTCPServer(("127.0.0.1", 0), functools.partial(S, directory=str(SRC.parent))); srv.daemon_threads = True; threading.Thread(target=srv.serve_forever, daemon=True).start()
GL = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]
SETUP = {
 'foot': "",
 'car': "(() => { const R = __G.RACE, me = R.me; })()",
 'fight': "(() => { const R = __G.RACE; if (__G.sbxFoeSpawn) for (let i = 0; i < 5; i++) try { __G.sbxFoeSpawn(R, 'bandit'); } catch (e) {} })()",
}
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=GL); ctx = b.new_context(viewport={"width": 640, "height": 300})
    pg = ctx.new_page(); pg.add_init_script("try { localStorage.setItem('gegich_onb', '1'); } catch (e) {}")
    errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(f"http://127.0.0.1:{srv.server_address[1]}/{SRC.name}#debug&q={Q}{__import__("os").environ.get("XH", "")}", wait_until="load", timeout=180000)
    pg.wait_for_function("document.getElementById('loading').classList.contains('hidden')", timeout=300000)
    pg.evaluate("document.getElementById('startBtn').click()")
    pg.wait_for_function("(() => { const R = window.__G.RACE; return R.active && !R.frozen && R.t > 0.3; })()", timeout=180000)
    pg.evaluate("(() => { const G = window.__G; G.Game.hold = true; G.PREF.cine = false; })()")
    if SETUP.get(SCN): pg.evaluate(SETUP[SCN])
    pg.evaluate("(() => { const R = __G.RACE; for (let i = 0; i < 40; i++) R.tick(1/30); __G.renderer.getContext().finish(); })()")
    info = pg.evaluate("""() => { const G = window.__G, R = G.RACE, sc = R.scene; let n = 0, auto = 0, vis = 0, bm = [], wu = 0;
      sc.traverse((o) => { n++; if (o.matrixAutoUpdate) auto++; if (o.visible) vis++; if (o.isBatchedMesh) bm.push([o.name || '', o.instanceCount || o._instanceInfo && o._instanceInfo.length, o.perObjectFrustumCulled, o.sortObjects, o.visible]); });
      const f = sc.updateMatrixWorld; let cnt = 0; sc.updateMatrixWorld = function (x) { cnt++; return f.call(this, x); };
      R.tick(1/30); sc.updateMatrixWorld = f;
      return { objects: n, auto, visible: vis, batched: bm.length, bm: bm.slice(0, 40), umwPerFrame: cnt, calls: G.renderer.info.render.calls }; }""")
    cdp = ctx.new_cdp_session(pg)
    cdp.send("Profiler.enable"); cdp.send("Profiler.setSamplingInterval", {"interval": 200}); cdp.send("HeapProfiler.enable")
    cdp.send("HeapProfiler.startSampling", {"samplingInterval": 4096, "includeObjectsCollectedByMajorGC": True, "includeObjectsCollectedByMinorGC": True}); cdp.send("Profiler.start")
    t0 = time.time()
    ms = pg.evaluate("(n) => { const R = __G.RACE, a = []; for (let i = 0; i < n; i++) { const t = performance.now(); R.tick(1/30); a.push(performance.now() - t); } __G.renderer.getContext().finish(); a.sort((x, y) => x - y); return { avg: a.reduce((s, x) => s + x, 0) / n, p50: a[n >> 1], p95: a[Math.floor(n * 0.95)] }; }", N)
    prof = cdp.send("Profiler.stop")['profile']; heap = cdp.send("HeapProfiler.stopSampling")['profile']
    # self time
    nodes = {x['id']: x for x in prof['nodes']}; dt = collections.Counter()
    td = prof.get('timeDeltas', []); smp = prof.get('samples', [])
    jsms = 0.0
    for s, d in zip(smp, td):
        fr = nodes[s]['callFrame']; dt[(fr['functionName'] or '(anon)') + ':' + str(fr['lineNumber'] + 1)] += d / 1000
        if fr.get('url', '').endswith('.js'): jsms += d / 1000
    # alloc self with parent
    al = collections.Counter()
    def walk(n, par):
        fr = n['callFrame']; nm = (fr['functionName'] or '(anon)') + ':' + str(fr['lineNumber'] + 1)
        sz = sum(s['size'] for s in n.get('selfSize', []) ) if isinstance(n.get('selfSize'), list) else n.get('selfSize', 0)
        if sz: al[nm + ' <- ' + par] += sz
        for c in n.get('children', []): walk(c, nm)
    walk(heap['head'], '')
    tot = sum(v for k, v in dt.items() if not k.startswith(('(idle)', '(program)', '(garbage collector)')))
    gcs = sum(v for k, v in dt.items() if k.startswith('(garbage collector)'))
    out = {'js_ms_f': round(jsms / N, 2), 'cpu_ms_f': round(tot / N, 2), 'gc_ms_f': round(gcs / N, 2), 'q': Q, 'scene': SCN, 'frame_ms': ms, 'info': info, 'js': [[k, round(v / N, 3)] for k, v in dt.most_common(40)], 'alloc_kb_f': round(sum(al.values()) / 1024 / N, 1), 'alloc': [[k, round(v / 1024 / N, 2)] for k, v in al.most_common(30)], 'errors': errs}
    print(json.dumps(out, ensure_ascii=False, indent=0))
    b.close()
