"""Этап 15: техника в игре - снимки рядом с домами и цена каждой машины (вызовы отрисовки и треугольники вблизи/вдали).

python3 -I tools/test/milshots.py next/index.html out_dir [low|medium|high|ultra] [tank,heli,plane] [ride]

Для каждой машины: камера с бока 3/4 (направление без домов между камерой и машиной, но дома в кадре), снимок;
вызовы и треугольники кадра с машиной и без неё (разница - цена машины) вблизи (камера 14-25 м) и вдали (200 м, за порогом milLod);
ride - ещё сесть в каждую и снять вид из-за спины на ходу/в полёте.
"""
import functools, http.server, json, os, socketserver, sys, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

SRC = Path(sys.argv[1]).resolve(); OUT = Path(sys.argv[2]).resolve(); OUT.mkdir(parents=True, exist_ok=True)
Q = sys.argv[3] if len(sys.argv) > 3 else 'high'
ONLY = next((a.split(',') for a in sys.argv[4:] if a not in ('ride', 'wreck')), ['tank', 'heli', 'plane'])
RIDE = 'ride' in sys.argv[4:]
WRECK = 'wreck' in sys.argv[4:]  # 15: взорвать каждую и снять остов (башня, огонь)
class Q0(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.ThreadingTCPServer(("127.0.0.1", 0), functools.partial(Q0, directory=str(SRC.parent))); srv.daemon_threads = True
threading.Thread(target=srv.serve_forever, daemon=True).start()
url = f"http://127.0.0.1:{srv.server_address[1]}/{SRC.name}#debug&q={Q}"
errors, res = [], {}
DIST = {'tank': (13, 3.2, 1.3), 'heli': (24, 5, 2.2), 'plane': (24, 5, 2.4)}
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--autoplay-policy=no-user-gesture-required"])
    VW = os.environ.get("SBX_VP", "1100x520").split("x")
    ctx = b.new_context(viewport={"width": int(VW[0]), "height": int(VW[1])}, device_scale_factor=1)
    ctx.route("**/*", lambda r: r.continue_() if r.request.url.startswith(("http://127.0.0.1", "blob:", "data:")) else r.abort())
    pg = ctx.new_page(); pg.add_init_script("try { localStorage.setItem('gegich_onb', '1'); } catch (e) {}")
    pg.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    pg.on("pageerror", lambda e: errors.append("PAGEERROR " + str(e)))
    pg.goto(url, wait_until="load", timeout=180000); pg.wait_for_timeout(2500)
    def ev(js, *a): return pg.evaluate(js, *a)
    def step(n):
        ev("(n) => { const G = __G, real = G._rr || (G._rr = G.renderer.render); G.Game.hold = true; G.renderer.render = function () {}; for (let i = 0; i < n - 1; i++) G.RACE.tick(1 / 30); G.renderer.render = real; G.RACE.tick(1 / 30); }", max(1, int(n)))
    def info(): return ev("() => { const i = __G.renderer.info.render; return [i.calls, i.triangles]; }")
    pg.wait_for_function("document.getElementById('loading').classList.contains('hidden')", timeout=240000)
    pg.click('#startBtn')
    pg.wait_for_function("window.__G && __G.RACE.active && !__G.RACE.frozen && __G.RACE.sbx", timeout=120000); pg.wait_for_timeout(1200)
    pg.mouse.click(5, 5); pg.wait_for_timeout(200)
    for vid in ONLY:
        d, h, c = DIST[vid]
        # направление: между камерой и машиной нет домов, а за машиной (по лучу дальше) дом есть - город в кадре
        ev("""([id, d, h, c]) => { const R = __G.RACE, V = R.milById[id], s = V.st; let best = null, bs = -1;
          for (let k = 0; k < 24; k++) { const q = s.a + 0.7 + k * 0.2618; let ok = true; for (let f = 2; f <= d; f += 1) if (__G.rwInBuilding(s.x - Math.sin(q) * f, s.z - Math.cos(q) * f, s.y + h)) ok = false;
            if (!ok) continue; let back = 0; for (let f = 6; f < 160; f += 4) if (__G.rwInBuilding(s.x + Math.sin(q) * f, s.z + Math.cos(q) * f, s.y + 4)) { back = 200 - f; break; } if (back > bs) { bs = back; best = q; } }
          const a = best === null ? s.a + 0.9 : best; window._ma = a; R.me.x = s.x - Math.sin(a) * (d + 30); R.me.z = s.z - Math.cos(a) * (d + 30);
          R.dbgCam = [s.x - Math.sin(a) * d, s.y + h, s.z - Math.cos(a) * d, s.x, s.y + c, s.z, 50]; }""", [vid, d, h, c])
        step(8); pg.screenshot(path=str(OUT / f"{vid}_{Q}_near.png")); n1 = info()
        # без машины: убрать из сцены на один кадр (milTick сам включает видимость)
        ev("(id) => { const R = __G.RACE, V = R.milById[id]; R.scene.remove(V.m.root); }", vid); step(1); n0 = info()
        ev("(id) => { const R = __G.RACE, V = R.milById[id]; R.scene.add(V.m.root); }", vid)
        ev("""([id]) => { const R = __G.RACE, V = R.milById[id], s = V.st, a = window._ma; R.dbgCam = [s.x - Math.sin(a) * 200, s.y + 25, s.z - Math.cos(a) * 200, s.x, s.y + 1, s.z, 50]; }""", [vid])
        step(3); f1 = info(); pg.screenshot(path=str(OUT / f"{vid}_{Q}_far.png"))
        ev("(id) => { const R = __G.RACE, V = R.milById[id]; R.scene.remove(V.m.root); }", vid); step(1); f0 = info()
        ev("(id) => { const R = __G.RACE, V = R.milById[id]; R.scene.add(V.m.root); R.dbgCam = null; }", vid)
        res[vid] = {'near': {'calls': n1[0] - n0[0], 'tri': n1[1] - n0[1], 'frame_calls': n1[0]}, 'far': {'calls': f1[0] - f0[0], 'tri': f1[1] - f0[1], 'frame_calls': f1[0]}}
    if WRECK:
        for vid in ONLY:
            d, h, c = DIST[vid]
            ev("([id, d, h, c]) => { const R = __G.RACE, V = R.milById[id], s = V.st, a = s.a + 0.9; R.me.x = s.x - Math.sin(a) * (d + 40); R.me.z = s.z - Math.cos(a) * (d + 40); R.me.hp = 100; __G.milDestroy(R, V, false, 'boom'); R.dbgCam = [s.x - Math.sin(a) * d, s.y + h, s.z - Math.cos(a) * d, s.x, s.y + c, s.z, 50]; }", [vid, d, h, c])
            step(20); pg.screenshot(path=str(OUT / f"{vid}_{Q}_wreck1.png")); step(60); pg.screenshot(path=str(OUT / f"{vid}_{Q}_wreck2.png"))
            res.setdefault(vid, {})['wreck'] = ev("(id) => { const V = __G.RACE.milById[id]; return { dead: +V.dead.toFixed(1), vis: V.m.root.visible, burn: V.m.burn, tur: V.m.tur ? +V.m.tur.position.y.toFixed(2) : null }; }", vid)
            ev("() => { __G.RACE.dbgCam = null; }")
    if RIDE:
        for vid in ONLY:
            ev("""(id) => { const R = __G.RACE, m = R.me, V = R.milById[id], s = V.st; m.x = s.x + Math.cos(s.a) * 4.5; m.z = s.z - Math.sin(s.a) * 4.5; m.y = __G.rwGroundH(m.x, m.z, s.y + 1); m.vx = m.vz = 0; R.foes.length = 0; }""", vid)
            step(3); pg.keyboard.press('KeyG'); step(3)
            if vid == 'heli': pg.keyboard.down('Space'); step(60); pg.keyboard.up('Space')
            if vid == 'plane': ev("() => { const R = __G.RACE, V = R.milById[R.me.mv], s = V.st; s.ground = false; s.y += 60; s.sp = 70; s.thr = s.rpm = 1; s.pitch = 0; }")
            pg.keyboard.down('KeyW'); step(45); pg.screenshot(path=str(OUT / f"{vid}_{Q}_ride.png")); pg.keyboard.up('KeyW')
            res[vid]['ride_calls'] = info()[0]
            ev("() => { const R = __G.RACE, V = R.milById[R.me.mv]; if (V) { V.st.ground = true; V.st.vx = V.st.vz = V.st.vy = 0; V.st.sp = 0; V.st.vF = 0; } }"); step(2)
            pg.keyboard.press('KeyG'); step(3)
    res['errors'] = [e for e in errors if 'GL Driver' not in e][:8]
    b.close()
(OUT / 'res.json').write_text(json.dumps(res, ensure_ascii=False, indent=1)); print(json.dumps(res, ensure_ascii=False, indent=1))
