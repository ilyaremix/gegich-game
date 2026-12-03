"""Оптимизация (этап 11): профиль кадра по сценам - фризы, сборка мусора, JS по функциям, выделения памяти, видеопамять.

python3 -I tools/perf/profile.py <index.html> <out_dir> <low|medium|high|ultra> [сцены через запятую] [cpu=4] [prof] [vp=960x440]

Сцены: foot (пешком), fight (бой с бандитами, АК), car (в машине на скорости), chase (погоня 5 звёзд, в машине),
tank, heli, plane (военная техника), firsts (первые события: взрыв, ракета, техника, танец - фризы компиляции), load (загрузка).
Кадры шагаются вручную (`R.tick(1/30)`, игровой цикл остановлен) - время кадра = процессор главного потока (логика + подготовка
отрисовки). Видеокарта в эмуляции программная (SwiftShader), её цену меряет gpucost.py; здесь буфер маленький, чтобы она не мешала.
cpu=4 - замедление процессора в 4 раза (грубая модель телефона среднего уровня). prof - ещё профиль JS по функциям и места выделения
памяти (для имён функций нужна сборка без сжатия: `npx vite build --minify false --outDir /tmp/x`).
Low/medium/high открываются как Android-телефон, ultra - как компьютер.
Пишет out_dir/<q>.json и печатает строку на сцену.
"""
import functools, http.server, json, socketserver, statistics, sys, threading, time
from pathlib import Path
from playwright.sync_api import sync_playwright

SRC = Path(sys.argv[1]).resolve(); OUT = Path(sys.argv[2]).resolve(); OUT.mkdir(parents=True, exist_ok=True)
Q = sys.argv[3]
ARGS = sys.argv[4:]
CPU = next((float(a[4:]) for a in ARGS if a.startswith('cpu=')), 1.0)
PROF = 'prof' in ARGS
VP = next((a[3:] for a in ARGS if a.startswith('vp=')), '640x300').split('x')
ALL = ['load', 'foot', 'fight', 'car', 'chase', 'tank', 'heli', 'plane', 'firsts']
SC = next((a.split(',') for a in ARGS if a not in ('prof', 'shots') and not a.startswith(('cpu=', 'vp='))), ALL)
NF = 150  # кадров на сцену (5 с игры)

class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.ThreadingTCPServer(("127.0.0.1", 0), functools.partial(H, directory=str(SRC.parent))); srv.daemon_threads = True
threading.Thread(target=srv.serve_forever, daemon=True).start()
url = f"http://127.0.0.1:{srv.server_address[1]}/{SRC.name}#debug&q={Q}"
PHONE = dict(is_mobile=True, has_touch=True, user_agent="Mozilla/5.0 (Linux; Android 13; SM-A346B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36")

# видеопамять: перехват загрузок текстур, буферов и рендербуферов WebGL (оценка по размерам, без сжатия)
VRAM = r"""
(() => {
  const BPP = { 0x8058: 4, 0x8C43: 4, 0x881A: 8, 0x8814: 16, 0x8051: 3, 0x8C41: 3, 0x8229: 1, 0x822B: 2, 0x822F: 4, 0x822D: 2, 0x822E: 4,
    0x8230: 8, 0x8C3A: 4, 0x88F0: 4, 0x81A6: 4, 0x8CAC: 4, 0x81A5: 2, 0x1908: 4, 0x1907: 3, 0x1909: 1, 0x190A: 2, 0x1906: 1, 0x8D62: 2, 0x881B: 6, 0x8815: 12 };
  const V = window.__vram = { tex: 0, buf: 0, rb: 0, texN: 0, bufN: 0, list: [] };
  for (const C of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) {
    if (!C) continue; const P = C.prototype;
    const S = new WeakMap(); let unit = 0; const bound = {}; const bbuf = {}; let brb = null;
    const add = (o, k, b) => { if (!o) return; const s = S.get(o) || { k, b: 0, lv: {} }; S.set(o, s); return s; };
    const w = (name, f) => { const o = P[name]; if (!o) return; P[name] = function () { return f.call(this, o, arguments); }; };
    w('activeTexture', function (o, a) { unit = a[0]; return o.apply(this, a); });
    w('bindTexture', function (o, a) { bound[unit + ':' + (a[0] === 0x8513 || (a[0] >= 0x8515 && a[0] <= 0x851A) ? 0x8513 : a[0])] = a[1]; return o.apply(this, a); });
    const tgt = t => (t >= 0x8515 && t <= 0x851A) ? 0x8513 : t;
    const setLv = (t, lvKey, bytes, wd, ht, f) => { const tex = bound[unit + ':' + tgt(t)]; if (!tex) return; const s = add(tex, 'tex'); if (!s.inL) { s.inL = 1; V.list.push(s); } if (wd && (lvKey === 'st' || /:0$/.test(lvKey))) { s.w = wd; s.h = ht; s.f = f; s.t = t; } const old = s.lv[lvKey] || 0; s.lv[lvKey] = bytes; V.tex += bytes - old; s.b += bytes - old; };
    w('texStorage2D', function (o, a) { const [t, lv, f, wd, ht] = a; const b = (BPP[f] || 4) * wd * ht * (lv > 1 ? 1.333 : 1) * (t === 0x8513 ? 6 : 1); setLv(t, 'st', b, wd, ht, f); V.texN++; return o.apply(this, a); });
    w('texStorage3D', function (o, a) { const [t, lv, f, wd, ht, d] = a; setLv(t, 'st', (BPP[f] || 4) * wd * ht * d * (lv > 1 ? 1.333 : 1), wd, ht * d, f); V.texN++; return o.apply(this, a); });
    w('texImage2D', function (o, a) { const t = a[0], lv = a[1], f = a[2]; let wd, ht; if (a.length >= 8) { wd = a[3]; ht = a[4]; } else { const s = a[5]; wd = s && (s.videoWidth || s.naturalWidth || s.width) || 0; ht = s && (s.videoHeight || s.naturalHeight || s.height) || 0; }
      setLv(t, t + ':' + lv, (BPP[f] || 4) * wd * ht, wd, ht, f); return o.apply(this, a); });
    w('texImage3D', function (o, a) { const [t, lv, f, wd, ht, d] = a; setLv(t, t + ':' + lv, (BPP[f] || 4) * wd * ht * d); return o.apply(this, a); });
    w('generateMipmap', function (o, a) { const tex = bound[unit + ':' + tgt(a[0])]; const s = tex && S.get(tex); if (s && !s.mip && !s.lv.st) { s.mip = 1; const add2 = s.b * 0.333; s.b += add2; V.tex += add2; } return o.apply(this, a); });
    w('deleteTexture', function (o, a) { const s = a[0] && S.get(a[0]); if (s) { V.tex -= s.b; s.dead = 1; S.delete(a[0]); } return o.apply(this, a); });
    w('bindBuffer', function (o, a) { bbuf[a[0]] = a[1]; return o.apply(this, a); });
    w('bufferData', function (o, a) { const buf = bbuf[a[0]]; if (buf) { const s = add(buf, 'buf'); const n = typeof a[1] === 'number' ? a[1] : (a[1] ? a[1].byteLength : 0); V.buf += n - s.b; s.b = n; } return o.apply(this, a); });
    w('deleteBuffer', function (o, a) { const s = a[0] && S.get(a[0]); if (s) { V.buf -= s.b; S.delete(a[0]); } return o.apply(this, a); });
    w('bindRenderbuffer', function (o, a) { brb = a[1]; return o.apply(this, a); });
    const rbs = (o, a, ms) => { if (brb) { const s = add(brb, 'rb'); const aa = Array.prototype.slice.call(a); const [f, wd, ht] = ms ? aa.slice(2) : aa.slice(1); const n = (BPP[f] || 4) * wd * ht * (ms ? Math.max(1, a[1]) : 1); V.rb += n - s.b; s.b = n; } };
    w('renderbufferStorage', function (o, a) { rbs(o, a, false); return o.apply(this, a); });
    w('renderbufferStorageMultisample', function (o, a) { rbs(o, a, true); return o.apply(this, a); });
    w('deleteRenderbuffer', function (o, a) { const s = a[0] && S.get(a[0]); if (s) { V.rb -= s.b; S.delete(a[0]); } return o.apply(this, a); });
  }
  // компиляция шейдеров: какая программа и сколько ждали (проверка LINK_STATUS блокирует до конца сборки)
  window.__cmp = [];
  for (const C of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) {
    if (!C) continue; const P = C.prototype, src = new WeakMap(), pn = new WeakMap();
    const ss = P.shaderSource; P.shaderSource = function (sh, s) { src.set(sh, s); return ss.call(this, sh, s); };
    const at = P.attachShader; P.attachShader = function (pr, sh) { const s = src.get(sh) || ''; const m = s.match(/#define SHADER_NAME ([^\n]+)/) || s.match(/#define SHADER_TYPE ([^\n]+)/); if (m || /#define (USE_SKINNING|USE_INSTANCING|USE_BATCHING|DEPTH_PACKING|USE_SHADOWMAP)/.test(s)) { const f = ['USE_SKINNING', 'USE_INSTANCING', 'USE_BATCHING', 'DEPTH_PACKING', 'USE_MAP', 'USE_ALPHATEST'].filter(x => s.indexOf('#define ' + x) >= 0).map(x => x.replace('USE_', '').toLowerCase()); pn.set(pr, (pn.get(pr) || (m ? m[1] : '?')) + (f.length ? ' [' + f.join(',') + ']' : '') + ' ' + s.length); } return at.call(this, pr, sh); };
    const lk = P.linkProgram; P.linkProgram = function (pr) { pr.__t0 = performance.now(); return lk.call(this, pr); };
    const gp = P.getProgramParameter; P.getProgramParameter = function (pr, k) { const t = performance.now(); const r = gp.call(this, pr, k); if (k === 0x8B82 && pr.__t0 && !pr.__done) { pr.__done = 1; window.__cmp.push([Math.round(t), Math.round(performance.now() - t), pn.get(pr) || '?', window.__phase || '']); } return r; };
  }
  // длинные задачи (> 50 мс) с начала загрузки
  window.__lt = [];
  try { new PerformanceObserver(l => { for (const e of l.getEntries()) window.__lt.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ type: 'longtask', buffered: true }); } catch (e) {}
  try { localStorage.setItem('gegich_onb', '1'); } catch (e) {}
})();
"""

# прогон кадров вручную: время каждого R.tick, вызовы, треугольники, куча, число программ
DRIVER = r"""
(() => {
  window.__PF = {
    run(n, each) {
      const G = __G, R = G.RACE, ri = G.renderer.info, out = { ms: [], calls: [], tris: [], heap: [], prog: [], gcs: 0 };
      G.Game.hold = true;
      const gl = G.renderer.getContext(), px = new Uint8Array(4);
      const sync = () => { const rt = G.renderer.getRenderTarget(); G.renderer.setRenderTarget(null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); G.renderer.setRenderTarget(rt); };
      const mem = () => performance.memory ? performance.memory.usedJSHeapSize : 0;
      let h0 = mem();
      for (let i = 0; i < n; i++) {
        if (each) each(i, R);
        const t = performance.now(); R.tick(1 / 30); const d = performance.now() - t;
        sync(); // видеокарта (программная) дорисовывает кадр вне замера - иначе очередь команд копится и потом встаёт разом
        const h = mem();
        out.ms.push(d); out.calls.push(ri.render.calls); out.tris.push(ri.render.triangles); out.prog.push(ri.programs ? ri.programs.length : 0);
        out.heap.push(h - h0); if (h < h0) out.gcs++; h0 = h;
      }
      return out;
    },
  };
})();
"""

def stats(o, skip=8):
    ms = o['ms'][skip:]; s = sorted(ms)
    if not s: return {}
    pk = lambda q: round(s[min(len(s) - 1, int(len(s) * q))], 1)
    alloc = [x for x in o['heap'][skip:] if x > 0]
    return dict(n=len(s), avg=round(sum(s) / len(s), 1), p50=pk(0.5), p95=pk(0.95), p99=pk(0.99), max=round(s[-1], 1),
                f33=sum(1 for x in s if x > 33.3), f50=sum(1 for x in s if x > 50), f100=sum(1 for x in s if x > 100),
                calls=int(statistics.median(o['calls'][skip:])), calls_max=max(o['calls'][skip:]), tris_k=int(statistics.median(o['tris'][skip:]) / 1000),
                alloc_kb_f=round(sum(alloc) / max(1, len(ms)) / 1024, 1), gc_drops=o['gcs'], prog_new=o['prog'][-1] - o['prog'][0])

def gc_from_trace(events):
    gc = [e for e in events if e.get('ph') == 'X' and e.get('name') in ('MinorGC', 'MajorGC', 'V8.GC_MC_COMPLETE_SWEEPING', 'V8.GCScavenger', 'V8.GCFinalizeMC', 'V8.GCIncrementalMarking', 'V8.GCCompactor')
          and e.get('tid') is not None]
    main = [e for e in gc if e['name'] in ('MinorGC', 'MajorGC')]
    if not main: main = gc
    durs = [e.get('dur', 0) / 1000 for e in main]
    return dict(gc_n=len(durs), gc_minor=sum(1 for e in main if e['name'] == 'MinorGC'), gc_major=sum(1 for e in main if e['name'] == 'MajorGC'),
                gc_ms=round(sum(durs), 1), gc_max=round(max(durs), 1) if durs else 0)

def top_self(profile, k=25):
    nodes = {n['id']: n for n in profile['nodes']}
    tot = {}
    dt = profile.get('timeDeltas', []); smp = profile.get('samples', [])
    for sid, d in zip(smp, dt):
        n = nodes.get(sid); cf = n['callFrame']
        key = (cf['functionName'] or '(анонимная)') + ' :' + str(cf.get('lineNumber', 0) + 1)
        if cf['functionName'] in ('(idle)', '(program)'): key = cf['functionName']
        tot[key] = tot.get(key, 0) + d / 1000
    s = sum(tot.values()) or 1
    return [[k_, round(v, 1), round(v / s * 100, 1)] for k_, v in sorted(tot.items(), key=lambda x: -x[1])[:k]]

def top_alloc(prof, k=25):
    tot = {}
    def walk(n):
        cf = n['callFrame']; key = (cf['functionName'] or '(анонимная)') + ' :' + str(cf.get('lineNumber', 0) + 1)
        tot[key] = tot.get(key, 0) + n.get('selfSize', 0)
        for c in n.get('children', []): walk(c)
    walk(prof['head'])
    return [[k_, round(v / 1024)] for k_, v in sorted(tot.items(), key=lambda x: -x[1])[:k]]

res = {'q': Q, 'cpu': CPU, 'src': str(SRC), 'scenes': {}}
def save():
    (OUT / (Q + ('-cpu%g' % CPU if CPU > 1 else '') + '.json')).write_text(json.dumps(res, ensure_ascii=False, indent=1), encoding='utf-8')
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist",
                          "--enable-precise-memory-info", "--js-flags=--expose-gc", "--autoplay-policy=no-user-gesture-required"])
    kw = dict(viewport={"width": int(VP[0]), "height": int(VP[1])}, device_scale_factor=1)
    if Q != 'ultra': kw.update(PHONE)
    ctx = b.new_context(**kw)
    ctx.route("**/*", lambda r: r.continue_() if r.request.url.startswith(("http://127.0.0.1", "blob:", "data:")) else r.abort())
    ctx.add_init_script(VRAM)
    pg = ctx.new_page(); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
    cdp = ctx.new_cdp_session(pg)
    if CPU > 1: cdp.send("Emulation.setCPUThrottlingRate", {"rate": CPU})
    ev = pg.evaluate
    trace_buf = []
    cdp.on("Tracing.dataCollected", lambda e: trace_buf.extend(e['value']))
    done = {'v': False}
    cdp.on("Tracing.tracingComplete", lambda e: done.__setitem__('v', True))
    def trace_start():
        trace_buf.clear(); done['v'] = False
        cdp.send("Tracing.start", {"categories": "disabled-by-default-v8.gc,v8,devtools.timeline", "transferMode": "ReportEvents"})
    def trace_stop():
        cdp.send("Tracing.end")
        for _ in range(400):
            if done['v']: break
            pg.wait_for_timeout(50)
        return gc_from_trace(trace_buf)

    t0 = time.time()
    pg.goto(url, wait_until="load", timeout=600000)
    pg.wait_for_function("document.getElementById('loading').classList.contains('hidden')", timeout=900000, polling=500)
    load_s = round(time.time() - t0, 1)
    lt_load = ev("() => window.__lt.slice()")
    pg.wait_for_timeout(1500)
    ev(DRIVER)
    t1 = time.time()
    ev("() => { window.__phase = 'start'; }")
    pg.click('#startBtn')
    pg.wait_for_function("() => !!(__G.RACE.active && !__G.RACE.frozen && __G.RACE.sbx)", timeout=900000, polling=500)
    start_s = round(time.time() - t1, 1)
    pg.wait_for_timeout(1000)
    lt_all = ev("() => window.__lt.slice()")
    res['scenes']['load'] = dict(load_s=load_s, start_s=start_s, longtasks_load=len(lt_load), longest_load=max([d for _, d in lt_load] or [0]),
                                 longtasks_start=len(lt_all) - len(lt_load), longest_start=max([d for _, d in lt_all[len(lt_load):]] or [0]),
                                 lt_over100=sum(1 for _, d in lt_all if d > 100), programs=ev("() => __G.renderer.info.programs.length"),
                                 compiles_load=ev("() => window.__cmp.filter(c => !c[3]).length"), compile_ms_load=ev("() => window.__cmp.filter(c => !c[3]).reduce((a, c) => a + c[1], 0)"),
                                 compiles_start=ev("() => window.__cmp.filter(c => c[3] === 'start').map(c => [c[1], c[2]])"))
    res['scenes']['load']['vram_top'] = ev("() => window.__vram.list.filter(s => !s.dead && s.b > 0).sort((a, b) => b.b - a.b).slice(0, 40).map(s => [Math.round(s.b / 1048576 * 10) / 10, s.w + 'x' + s.h, (s.f || 0).toString(16), s.t === 0x8513 ? 'cube' : ''])")
    res['scenes']['load']['vram_mb'] = ev("() => { const V = window.__vram; return [Math.round(V.tex / 1048576), Math.round(V.buf / 1048576), Math.round(V.rb / 1048576)]; }")
    print('load', json.dumps(res['scenes']['load'], ensure_ascii=False), flush=True)
    ev("() => { __G.Game.hold = true; }")
    # разогрев: 60 кадров стоя (первые кадры после старта - догрузки)
    ev("() => __PF.run(60)")

    def scene(name, setup, keys=(), each=None, n=NF, teardown=None):
        if name not in SC: return
        try:
            ev("(n) => { window.__phase = n + ':setup'; }", name)
            if setup: ev(setup)
            ev("() => { if (window.gc) gc(); }")
            for k in keys: pg.keyboard.down(k)
            ev("() => __PF.run(20" + (", " + each if each else "") + ")")  # вход в сцену (не в счёт)
            ev("(n) => { window.__phase = n; }", name)
            trace_start()
            if PROF:
                cdp.send("Profiler.enable"); cdp.send("Profiler.setSamplingInterval", {"interval": 250}); cdp.send("Profiler.start")
                cdp.send("HeapProfiler.enable"); cdp.send("HeapProfiler.startSampling", {"samplingInterval": 4096, "includeObjectsCollectedByMajorGC": True, "includeObjectsCollectedByMinorGC": True})
            o = ev("() => __PF.run(" + str(n) + (", " + each if each else "") + ")")
            extra = {}
            if PROF:
                prof = cdp.send("Profiler.stop")['profile']; heap = cdp.send("HeapProfiler.stopSampling")['profile']
                extra['js_top'] = top_self(prof); extra['alloc_top'] = top_alloc(heap)
            gc = trace_stop()
            for k in keys: pg.keyboard.up(k)
            st = stats(o, 0); st.update(gc)
            st['heap_mb'] = ev("() => +(performance.memory.usedJSHeapSize / 1048576).toFixed(1)")
            st['vram_mb'] = ev("() => { const V = window.__vram; return +((V.tex + V.buf + V.rb) / 1048576).toFixed(0); }")
            st['vram_tex'] = ev("() => +(window.__vram.tex / 1048576).toFixed(0)")
            st['geo'] = ev("() => __G.renderer.info.memory.geometries"); st['tex'] = ev("() => __G.renderer.info.memory.textures")
            st['programs'] = ev("() => __G.renderer.info.programs.length")
            st['compiles'] = ev("(n) => window.__cmp.filter(c => c[3].startsWith(n)).map(c => [c[1], c[2], c[3]])", name)
            st['state'] = ev("() => { const R = __G.RACE, m = R.me; return { foot: m.foot, mv: m.mv || '', stars: R.city && R.city.W ? R.city.W.stars : 0, cops: (R.list || []).filter(c => c.role === 'guard' && !c.off).length, kmh: Math.round(Math.hypot(m.vx, m.vz) * 3.6), foes: R.foes.length, peds: R.npcs.filter(q => q.st !== 'off').length, traffic: R.traffic.length }; }")
            res['scenes'][name] = dict(st, **extra)
            short = {k: v for k, v in st.items() if k not in ('state',)}
            print(name, json.dumps(short, ensure_ascii=False), json.dumps(st['state'], ensure_ascii=False), flush=True)
            if 'shots' in ARGS: pg.screenshot(path=str(OUT / (Q + '_' + name + '.png')))
            if teardown: ev(teardown)
            save()
        except Exception as e:
            print(name, 'ОШИБКА', str(e)[:400], flush=True); res['scenes'][name] = {'error': str(e)[:400]}
            for k in keys:
                try: pg.keyboard.up(k)
                except Exception: pass

    # пешком: бег по улице, камера медленно поворачивается
    scene('foot', "() => { const R = __G.RACE; R.foes.length = 0; R.footPitch = -0.02; }", ('KeyW',), "(i, R) => { R.footYaw += 0.006; }")
    # бой: 5 бандитов в 14-26 м, герой с АК в прицеле стреляет очередями
    scene('fight', """() => { const R = __G.RACE, G = __G; R.foes.length = 0; const m = R.me, y = R.footYaw; window.__fw = [];
        for (let k = 0; k < 5; k++) { const d = 14 + k * 3, s = (k - 2) * 4; const x = m.x - Math.sin(y) * d + Math.cos(y) * s, z = m.z - Math.cos(y) * d - Math.sin(y) * s; const f = G.sbxFoeSpawn(R, k < 3 ? 'bandit' : 'gunner', x, z); if (f) { G.foeProvoke ? 0 : 0; f.hostile = true; f.mood = 1; } }
        G.sbxSelect(R, 3); R.rmb = true; }""",
          (), "(i, R) => { R.mouseFire = (i % 40) < 25; if (R.me.wasted) R.me.hp = 100; if (R.me.hp < 40) R.me.hp = 100; }", teardown="() => { const R = __G.RACE; R.rmb = false; R.mouseFire = false; R.foes.length = 0; }")
    # машина: своя тачка, газ по прямой
    car_in = """() => { const R = __G.RACE; R.foes.length = 0; const own = R.parked.find(P => P.own) || R.parked[0]; if (own) { R.me.x = own.x + Math.cos(own.a) * 2.2; R.me.z = own.z - Math.sin(own.a) * 2.2; R.me.y = __G.rwGroundH(R.me.x, R.me.z, 2); } }"""
    if 'car' in SC or 'chase' in SC:
        ev(car_in); ev("() => __PF.run(9)"); pg.keyboard.press('KeyG'); ev("() => __PF.run(45)")
    scene('car', None, ('KeyW',), "(i, R) => { const m = R.me; if (m.wreck > 0) m.wreck = 0; }")
    # погоня 5 звёзд: держим розыск, полиция съезжается (16 с без отрисовки), дальше замер в движении
    scene('chase', """() => { const R = __G.RACE, rr = __G.renderer, real = rr.render; window.__keep = () => { const C = R.city; if (!C) return; C.W.heat = 5.2; C.W.stars = 5; C.W.state = 'pursuit'; C.W.lostT = 0; R.ar = 0; if (R.me) { R.me.hp = 100; R.me.wreck = 0; } if (R.jail) R.jail = 0; };
        rr.render = function () {}; try { for (let i = 0; i < 16 * 30; i++) { window.__keep(); R.tick(1 / 30); } } finally { rr.render = real; } }""",
          ('KeyW',), "(i, R) => { window.__keep(); }", teardown="() => { const C = __G.RACE.city; if (C) { C.W.heat = 0; C.W.stars = 0; C.W.state = 'calm'; } }")
    if 'car' in SC or 'chase' in SC:
        ev("() => { const m = __G.RACE.me; m.vx = m.vz = 0; m.vF = 0; }"); ev("() => __PF.run(3)"); pg.keyboard.press('KeyF'); ev("() => __PF.run(45)")
        ev("() => { const C = __G.RACE.city; if (C) { C.W.heat = 0; C.W.stars = 0; C.W.state = 'calm'; } }")
    # техника: посадка через milEnter, движение
    def mil(name, vid, keys, each):
        scene(name, f"""() => {{ const R = __G.RACE, m = R.me; if (m.mv) __G.milExit(R, true); R.foes.length = 0; const V = R.milById['{vid}']; m.x = V.st.x + 6; m.z = V.st.z; m.y = __G.rwGroundH(m.x, m.z, V.st.y + 1); __G.milEnter(R, V);
            if ('{vid}' === 'plane') {{ const s = V.st; s.ground = false; s.y = 90; s.sp = 70; s.thr = s.rpm = 1; s.pitch = 0; }}
            if ('{vid}' === 'heli') {{ const s = V.st; s.ground = false; s.y = 40; s.alt = 40; }}
            R.footPitch = 0.02; }}""", keys, each, teardown="() => { const R = __G.RACE; R.mouseFire = false; R.rmb = false; if (R.me.mv) __G.milExit(R, true); }")
    mil('tank', 'tank', ('KeyW',), "(i, R) => { R.footYaw += 0.01; R.mouseFire = i % 60 === 30; R.rmb = (i % 60) > 40; if (R.me.wasted) R.me.hp = 100; }")
    mil('heli', 'heli', ('KeyW',), "(i, R) => { R.footYaw += 0.008; R.mouseFire = i % 90 === 45; const V = R.milById.heli; if (V && V.st.y < 30) V.st.y = 30; if (R.me.wasted) R.me.hp = 100; }")
    mil('plane', 'plane', ('KeyW',), "(i, R) => { R.footYaw += 0.004; R.footPitch = 0.04; const V = R.milById.plane; if (V && V.st.y < 70) { V.st.y = 90; } R.rmb = i % 70 === 35; if (R.me.wasted) R.me.hp = 100; }")

    # первые события: самый долгий кадр при первом взрыве, ракете, технике, танце, против второго раза
    if 'firsts' in SC:
        out = {}
        def one(js, n=12):
            print('  firsts step', js[:60], flush=True)
            ev("() => { window.__phase = 'firsts'; }")
            o = ev("() => { " + js + " ; return __PF.run(" + str(n) + "); }")
            return dict(max=round(max(o['ms']), 1), prog=o['prog'][-1] - o['prog'][0])
        try:
            boom = "const R = __G.RACE, m = R.me; __G.sbxExplode(R, m.x - Math.sin(R.footYaw) * 14, m.y + 0.5, m.z - Math.cos(R.footYaw) * 14, null, 1); m.hp = 100"
            out['boom1'] = one(boom); ev("() => __PF.run(60)"); out['boom2'] = one(boom)
        except Exception as e: out['boom'] = str(e)[:200]
        try:
            rpg = "const R = __G.RACE; __G.sbxSelect(R, 5); R.me.hp = 100"
            ev("() => { " + rpg + "; __PF.run(20); }")
            out['rpg1'] = one("__G.RACE.mouseFire = true", 4); ev("() => { __G.RACE.mouseFire = false; __PF.run(90); }"); out['rpg2'] = one("__G.RACE.mouseFire = true", 4); ev("() => { __G.RACE.mouseFire = false; __PF.run(60); }")
        except Exception as e: out['rpg'] = str(e)[:200]
        for vid in ('tank', 'heli', 'plane'):
            try:
                ent = f"const R = __G.RACE, m = R.me; if (m.mv) __G.milExit(R, true); const V = R.milById['{vid}']; m.x = V.st.x + 6; m.z = V.st.z; m.y = __G.rwGroundH(m.x, m.z, V.st.y + 1); __G.milEnter(R, V)"
                out[vid + '1'] = one(ent, 20)
                ev("() => { const R = __G.RACE; R.mouseFire = true; __PF.run(3); R.mouseFire = false; R.rmb = true; __PF.run(3); R.rmb = false; __PF.run(30); __G.milExit(R, true); __PF.run(20); }")
            except Exception as e: out[vid] = str(e)[:200]
        try:
            out['dance1'] = one("__G.sbxSelect(__G.RACE, 0); __G.danceStart(__G.RACE, 1)", 30)
            out['dance_on'] = ev("() => !!__G.RACE.me.dance")
        except Exception as e: out['dance'] = str(e)[:200]
        out['compiles'] = ev("() => window.__cmp.filter(c => c[3] === 'firsts').map(c => [c[1], c[2]])")
        res['scenes']['firsts'] = out; save()
        print('firsts', json.dumps(out, ensure_ascii=False), flush=True)
    res['errors'] = errs[:20]
    b.close()
(OUT / (Q + ('-cpu%g' % CPU if CPU > 1 else '') + '.json')).write_text(json.dumps(res, ensure_ascii=False, indent=1), encoding='utf-8')
print('errors', errs[:8])
