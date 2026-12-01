"""Петербургские фишки (этап 5.4): погода (ночь, белые ночи, дождь), шаверма-ларьки, парадные, разводные мосты, ралли, онбординг.

python3 -I tools/test/spb54.py next/index.html /tmp/s54 high [webkit] [сцены через запятую: weather,shawa,door,bridge,rally,onb]
"""
import functools, http.server, json, socketserver, sys, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

SRC = Path(sys.argv[1]).resolve(); OUT = Path(sys.argv[2]).resolve(); OUT.mkdir(parents=True, exist_ok=True)
Q = sys.argv[3] if len(sys.argv) > 3 else 'high'
WK = 'webkit' in sys.argv[4:]
SC = ([a for a in sys.argv[4:] if a != 'webkit'] or ['weather,shawa,door,bridge,rally,onb'])[0].split(',')
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.TCPServer(("127.0.0.1", 0), functools.partial(H, directory=str(SRC.parent)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
url = f"http://127.0.0.1:{srv.server_address[1]}/{SRC.name}#debug&q={Q}"
GL = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]
errors, fails = [], []
def ok(c, m):
    print(('  ok   ' if c else '  FAIL ') + m)
    if not c: fails.append(m)

with sync_playwright() as p:
    b = p.webkit.launch() if WK else p.chromium.launch(executable_path='/usr/bin/google-chrome', args=GL)
    ctx = b.new_context(viewport={"width": 915, "height": 412}, device_scale_factor=2, is_mobile=not WK, has_touch=True)
    ctx.route("**/*", lambda r: r.continue_() if r.request.url.startswith("http://127.0.0.1") else r.abort())
    ctx.add_init_script("try { localStorage.setItem('gegich_onb', '1'); } catch (e) {}")  # онбординг проверяется отдельно
    pg = ctx.new_page()
    pg.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    pg.on("pageerror", lambda e: errors.append("PAGEERROR " + str(e)))
    pg.goto(url, wait_until="load", timeout=120000)
    pg.wait_for_function("document.getElementById('loading').classList.contains('hidden')", timeout=120000)
    pg.wait_for_timeout(800)
    J = lambda js: pg.evaluate(js)
    def city(force=None):
        J(f"__G.RACE.weatherForce = {json.dumps(force)}")
        J("__G.RACE.active && __G.RACE.stop(); __G.raceCity()")
        pg.wait_for_function("__G.RACE.active && !__G.RACE.frozen && !__G.RACE.ended && document.getElementById('vsOver').classList.contains('hidden')", timeout=60000); pg.wait_for_timeout(600)
    def shot(name): pg.screenshot(path=str(OUT / f"{name}_{Q}.jpg"), type="jpeg", quality=82)
    if 'weather' in SC:
        for w in ['night', 'white', 'rain']:
            city(w)
            r = J("({ w: __G.RACE.weather, rain: __G.RACE.rain.visible, wet: __G.RACE.wetK, fog: __G.RACE.scene.fog.far })")
            ok(r['w'] == w and r['rain'] == (w == 'rain'), f'погода {w}: {r}')
            J("__G.RACE.dbgCam = null"); pg.wait_for_timeout(400); shot('weather_' + w)
        J("__G.RACE.weatherForce = null")
    if 'shawa' in SC:
        city('night')
        n = J("(__G.RACE.shawa || []).length"); ok(n >= 6, f'шаверма-ларьков: {n}')
        r = J("""(() => { const R = __G.RACE, me = R.me, K = R.shawa[0]; me.hp = 30; me.x = K.x + Math.sin(K.a) * 4; me.z = K.z + Math.cos(K.a) * 4; me.vx = me.vz = 0; me.y = K.y; K.cd = 0;
          for (let i = 0; i < 4; i++) R.tick(0.02); R.dbgCam = [K.x + Math.sin(K.a) * 9 + Math.cos(K.a) * 4, K.y + 3, K.z + Math.cos(K.a) * 9 - Math.sin(K.a) * 4, K.x, K.y + 1.4, K.z, 55]; return { hp: me.hp, cd: K.cd }; })()""")
        ok(r['hp'] >= 70 and r['cd'] > 0, f'шаверма починила: {r}')
        pg.wait_for_timeout(500); shot('shawa'); J("__G.RACE.dbgCam = null")
    if 'door' in SC:
        city('night')
        r = J("""(() => { const R = __G.RACE, me = R.me, RW = __G.RW; window.__G.raceDoor(R); for (let i = 0; i < 40; i++) R.tick(0.03);
          // ищем точку у стены дома рядом
          let best = null; for (let a = 0; a < 60 && !best; a++) for (let r = 4; r < 60 && !best; r += 2) { const x = me.x + Math.cos(a) * r, z = me.z + Math.sin(a) * r; if (__G.spbRoofH(RW, x + 1.2, z) > 3 && __G.spbRoofH(RW, x, z) === 0) best = [x, z]; }
          if (!best) return { err: 'нет стены' }; me.x = best[0]; me.z = best[1]; me.vx = me.vz = 0; R.city.sightT = 0; R.tick(0.02); R.city.sightT = 0; R.tick(0.02); return { hide: R.city.hide, k: R.city.hideK, foot: me.foot }; })()""")
        ok(r.get('k') == 'в парадной' and r.get('hide', 0) >= 3, f'парадная: {r}')
    if 'bridge' in SC:
        city('night')
        sp = J("(__G.RW.spans || []).map(s => ({ n: s.name, L: s.L, hw: Math.round(s.hw * 10) / 10, x: Math.round(s.x), z: Math.round(s.z) }))")
        print('  пролёты:', sp)
        ok(len(sp) == 3, f'нашлись 3 разводных пролёта')
        JUMP = """(a) => { const G = __G, R = G.RACE, me = R.me, S = G.RW.spans.find(s => s.name.indexOf(a.name) >= 0), Sc = { cycle: 180, warn: 15, rise: 14 };
          R.t = S.off + Sc.warn + Sc.rise * a.k; R.bridgeN = 0; me.bj = null; R.frozen = false;
          const back = S.L + a.run; me.x = S.x - S.ux * back; me.z = S.z - S.uz * back; me.y = 0; me.air = false; me.vy = 0;
          me.a = Math.atan2(-S.ux, -S.uz); me.vx = S.ux * a.v; me.vz = S.uz * a.v; me.w = 0; me.hp = 100; me.wreck = 0; me.sunk = 0;
          R.input = function () { return { gas: 1, brake: 0, steer: 0 }; }; let maxY = 0, ang = 0, cam = null;
          const real = G.renderer.render; G.renderer.render = function () {}; // без отрисовки - программный GPU медленный
          try { for (let i = 0; i < a.steps; i++) { R.tick(1 / 60); maxY = Math.max(maxY, me.y); ang = S.a; if (i === a.shot) { cam = [me.x - S.nx * 26, me.y + 6, me.z - S.nz * 26, me.x, me.y, me.z, 50]; break; } } } finally { G.renderer.render = real; }
          const q = { s: (me.x - S.x) * S.ux + (me.z - S.z) * S.uz };
          R.dbgCam = cam; return { n: R.bridgeN || 0, maxY: Math.round(maxY * 10) / 10, s: Math.round(q.s), ang: Math.round(ang * 100) / 100, sunk: !!me.sunk, y: Math.round(me.y * 10) / 10, slow: R.slowK }; }"""
        r = J("(" + JUMP + ")({ name: 'Троицкий', k: 0.33, run: 70, v: 33, steps: 800, shot: 999 })")
        ok(r['n'] == 1 and r['s'] > 10, f'перепрыгнул разводящийся Троицкий: {r}')
        city('night')
        r2 = J("(" + JUMP + ")({ name: 'Троицкий', k: 0.33, run: 70, v: 33, steps: 150, shot: 120 })")
        pg.wait_for_timeout(300); shot('bridge_jump'); J("__G.RACE.dbgCam = null")
        city('night')
        r3 = J("(" + JUMP + ")({ name: 'Литейный', k: 1.5, run: 45, v: 30, steps: 240, shot: 999 })")
        ok(r3['n'] == 0 and r3['s'] < 0, f'разведённый Литейный - не проехать: {r3}')
        cut = J("(() => { const R = __G.RACE; return R.spanCut; })()")
        ok(cut and any(cut), f'полиция не строит маршрут через разведённый мост: {cut}')
        J("(() => { const R = __G.RACE, S = __G.RW.spans.find(s => s.name.indexOf('Дворцовый') >= 0); R.t = S.off + 15 + 14 + 10; R.tick(0.016); const me = R.me; R.dbgCam = [S.x - S.nx * 55 - S.ux * 30, 18, S.z - S.nz * 55 - S.uz * 30, S.x, 4, S.z, 50]; })()")
        pg.wait_for_timeout(400); shot('bridge_open'); J("__G.RACE.dbgCam = null")
    print('ошибки консоли:', [e for e in errors if 'ERR_FAILED' not in e][:6] or 'нет')
    b.close()
if fails: print('ПРОВАЛЕНО:', len(fails)); sys.exit(1)
