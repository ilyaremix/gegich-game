"""Оптимизация (11): память после перезапусков смены. Старт песочницы -> 8 с игры (бой, машина, танк, танец) -> сдать смену ->
меню -> снова. После каждого круга - сборка мусора и счётчики: куча JS, геометрии, текстуры, программы шейдеров, видеопамять
(перехват WebGL, как в profile.py), объекты сцены, аудио-узлы.

python3 -I tools/perf/restart.py <index.html> <low|medium|high|ultra> [кругов=5] [out.json]
"""
import functools, http.server, json, socketserver, sys, threading, time
from pathlib import Path
from playwright.sync_api import sync_playwright
SRC = Path(sys.argv[1]).resolve(); Q = sys.argv[2] if len(sys.argv) > 2 else 'high'; N = int(sys.argv[3]) if len(sys.argv) > 3 else 5
OUTF = Path(sys.argv[4]) if len(sys.argv) > 4 else None
HERE = Path(__file__).resolve().parent
VRAM = (HERE / 'profile.py').read_text(encoding='utf-8').split('VRAM = r"""')[1].split('"""')[0]
AUD = r"""
(() => { // считаем живые аудио-узлы: создаём - +1, отключили всё - не считаем (Web Audio не говорит, когда узел собран)
  window.__au = { made: 0 };
  for (const C of [window.AudioContext, window.webkitAudioContext]) { if (!C) continue; const P = C.prototype;
    for (const k of Object.getOwnPropertyNames(P)) if (/^create/.test(k) && typeof P[k] === 'function') { const o = P[k]; P[k] = function () { window.__au.made++; return o.apply(this, arguments); }; } }
  let lst = 0; const ae = EventTarget.prototype.addEventListener, re = EventTarget.prototype.removeEventListener;
  EventTarget.prototype.addEventListener = function () { lst++; return ae.apply(this, arguments); };
  EventTarget.prototype.removeEventListener = function () { lst--; return re.apply(this, arguments); };
  window.__lst = () => lst;
})();
"""
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.ThreadingTCPServer(("127.0.0.1", 0), functools.partial(H, directory=str(SRC.parent))); srv.daemon_threads = True
threading.Thread(target=srv.serve_forever, daemon=True).start()
url = f"http://127.0.0.1:{srv.server_address[1]}/{SRC.name}#debug&q={Q}"
STATE = """() => { const G = __G, r = G.renderer, V = window.__vram; let objs = 0; if (G.RACE.scene) G.RACE.scene.traverse(() => objs++);
  return { heap: +(performance.memory.usedJSHeapSize / 1048576).toFixed(1), geo: r.info.memory.geometries, tex: r.info.memory.textures, prog: r.info.programs.length,
    vram: Math.round((V.tex + V.buf + V.rb) / 1048576), objs, audio: window.__au.made, listeners: window.__lst() }; }"""
res = {'q': Q, 'rounds': []}; errs = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--enable-precise-memory-info", "--js-flags=--expose-gc", "--autoplay-policy=no-user-gesture-required"])
    ctx = b.new_context(viewport={"width": 640, "height": 300})
    ctx.route("**/*", lambda r: r.continue_() if r.request.url.startswith(("http://127.0.0.1", "blob:", "data:")) else r.abort())
    ctx.add_init_script(VRAM); ctx.add_init_script(AUD)
    pg = ctx.new_page()
    pg.on("pageerror", lambda e: errs.append(str(e))); pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
    pg.goto(url, wait_until="load", timeout=300000)
    pg.wait_for_function("document.getElementById('loading').classList.contains('hidden')", timeout=900000, polling=500)
    pg.wait_for_timeout(1500)
    pg.evaluate("() => { gc(); gc(); }"); res['menu0'] = pg.evaluate(STATE); print('меню', res['menu0'], flush=True)
    step = "(n) => { const G = __G, rr = G.renderer, real = rr.render; G.Game.hold = true; for (let i = 0; i < n; i++) { G.RACE.tick(1 / 30); } }"
    for k in range(N):
        pg.evaluate("() => { __G.Game.hold = false; }")
        pr0 = pg.evaluate("() => __G.renderer.info.programs.length")
        pg.click('#startBtn')
        pg.wait_for_function("() => !!(__G.RACE.active && !__G.RACE.frozen && __G.RACE.sbx)", timeout=900000, polling=300)
        print('  программ: в меню', pr0, 'после старта', pg.evaluate("() => __G.renderer.info.programs.length"), flush=True)
        # немного игры: стрельба, взрыв, машина, танк, танец
        pg.evaluate(step, 30)
        pg.evaluate("""() => { const G = __G, R = G.RACE, m = R.me; G.sbxSelect(R, 3); R.rmb = true; R.mouseFire = true; for (let i = 0; i < 2; i++) { const f = G.sbxFoeSpawn(R, 'bandit', m.x - Math.sin(R.footYaw) * 12, m.z - Math.cos(R.footYaw) * 12); if (f) f.hostile = true; } }""")
        pg.evaluate(step, 40)
        pg.evaluate("() => { const R = __G.RACE, m = R.me; R.rmb = false; R.mouseFire = false; __G.sbxExplode(R, m.x - Math.sin(R.footYaw) * 15, m.y, m.z - Math.cos(R.footYaw) * 15, null, 1); m.hp = 100; }")
        pg.evaluate(step, 30)
        pg.evaluate("() => { const R = __G.RACE, m = R.me, V = R.milById.tank; m.x = V.st.x + 6; m.z = V.st.z; m.y = __G.rwGroundH(m.x, m.z, V.st.y + 1); __G.milEnter(R, V); }")
        pg.evaluate(step, 30)
        pg.evaluate("() => { const R = __G.RACE; __G.milExit(R, true); __G.sbxSelect(R, 0); __G.danceStart(R, 1); }")
        pg.evaluate(step, 30)
        pg.evaluate("() => { __G.Game.hold = false; }")
        pg.keyboard.press('Escape'); pg.wait_for_timeout(600)
        pq = pg.evaluate("() => __G.renderer.info.programs.length")
        pg.evaluate("() => { const b = document.getElementById('pQuit'); if (b) b.click(); }")
        pg.wait_for_timeout(2500)
        print('  программ: в игре', pq, 'на итоге', pg.evaluate("() => __G.renderer.info.programs.length"), flush=True)
        pg.evaluate("() => { const b = document.getElementById('vsMenu'); if (b) b.click(); }")
        pg.wait_for_timeout(2500)
        pg.evaluate("() => { gc(); gc(); }"); pg.wait_for_timeout(500); pg.evaluate("() => { gc(); }")
        st = pg.evaluate(STATE); st['active'] = pg.evaluate("() => !!__G.RACE.active"); res['rounds'].append(st)
        keys = pg.evaluate("() => __G.renderer.info.programs.map(p => p.cacheKey)")
        if k == 0: K0 = list(keys)
        else:
            nw = [x for x in keys if x not in set(K0)]; diffs = []
            for x in nw[:10]:
                a = x.split(','); best = None; bd = 99
                for o in K0:
                    b_ = o.split(',')
                    if len(b_) != len(a): continue
                    d = sum(1 for u, v in zip(a, b_) if u != v)
                    if d < bd: bd, best = d, b_
                diffs.append([a[0][:20], bd, [(i, best[i][:30], a[i][:30]) for i in range(len(a)) if best and a[i] != best[i]][:6] if best else 'нет пары'])
            st['new_progs'] = diffs; st['dup_keys'] = len(keys) - len(set(keys)); K0 = K0 + nw
        print('круг', k + 1, st, flush=True)
    b.close()
res['errors'] = errs[:12]
r0, rn = res['rounds'][0], res['rounds'][-1]
res['growth_per_round'] = {k: round((rn[k] - r0[k]) / max(1, N - 1), 2) for k in ('heap', 'geo', 'tex', 'prog', 'vram', 'objs', 'audio', 'listeners')}
print('рост за круг (после первого):', res['growth_per_round'], '\nошибки:', errs[:6])
if OUTF: OUTF.write_text(json.dumps(res, ensure_ascii=False, indent=1), encoding='utf-8')
