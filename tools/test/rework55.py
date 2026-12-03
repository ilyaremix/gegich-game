"""Переделки (этап 5.5): меньше кнопок на телефоне, ВЫЙТИ/СЕСТЬ и ОГОНЬ - только когда нужны, патроны из ящиков,
репутация вместо опыта, выключатель глюков пакетика.

python3 -I tools/test/rework55.py next/index.html /tmp/r55 [webkit]
"""
import functools, http.server, json, socketserver, sys, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

SRC = Path(sys.argv[1]).resolve(); OUT = Path(sys.argv[2]).resolve(); OUT.mkdir(parents=True, exist_ok=True)
WK = 'webkit' in sys.argv[3:]
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.TCPServer(("127.0.0.1", 0), functools.partial(H, directory=str(SRC.parent)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
url = f"http://127.0.0.1:{srv.server_address[1]}/{SRC.name}#debug&q=medium"
GL = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]
errors, fails = [], []
def ok(c, m):
    print(('  ok   ' if c else '  FAIL ') + m)
    if not c: fails.append(m)
with sync_playwright() as p:
    b = p.webkit.launch() if WK else p.chromium.launch(executable_path='/usr/bin/google-chrome', args=GL)
    ctx = b.new_context(viewport={"width": 915, "height": 412}, device_scale_factor=2, is_mobile=not WK, has_touch=True)
    ctx.route("**/*", lambda r: r.continue_() if r.request.url.startswith(("http://127.0.0.1", "blob:", "data:")) else r.abort())
    ctx.add_init_script("try { localStorage.setItem('gegich_onb', '1'); } catch (e) {}")
    pg = ctx.new_page()
    pg.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    pg.on("pageerror", lambda e: errors.append("PAGEERROR " + str(e)))
    pg.goto(url, wait_until="load", timeout=120000)
    pg.wait_for_function("document.getElementById('loading').classList.contains('hidden')", timeout=120000)
    J = lambda js: pg.evaluate(js)
    ok('РЕПУТАЦИЯ' in J("document.getElementById('mnPass').textContent").upper(), 'в пропуске - репутация: ' + J("document.getElementById('mnPass').textContent"))
    J("document.body.classList.add('touch')")
    J("__G.raceCity()"); pg.wait_for_function("__G.RACE.active && !__G.RACE.frozen", timeout=60000); pg.wait_for_timeout(600)
    vis = J("Array.from(document.querySelectorAll('#rAb .st')).filter(e => getComputedStyle(e).display !== 'none').map(e => e.textContent.trim().slice(0, 12))")
    ok(len(vis) == 4, f'на телефоне 4 наклейки (2 способности, предмет, ульта): {vis}')
    door0 = J("!document.getElementById('pDoor').classList.contains('off')")
    J("(() => { const R = __G.RACE, me = R.me; me.vx = 20; R.tick(1 / 30); me.vx = 20; __G.HUD.slow(R); })()")
    door1 = J("document.getElementById('pDoor').classList.contains('off')")
    ok(door0 and door1, f'ВЫЙТИ - когда стоишь ({door0}), на ходу спрятана ({door1})')
    SH = "(n) => { const G = __G, R = G.RACE, real = G.renderer.render; G.renderer.render = function () {}; R.tc.fire = true; try { for (let i = 0; i < n; i++) R.tick(1 / 30); } finally { R.tc.fire = false; G.renderer.render = real; } G.HUD.slow(R); return { mag: R.gun.mag, res: R.gun.res, rel: R.gun.rel, fire: !document.getElementById('pFire').classList.contains('off') }; }"
    a = J("(" + SH + ")(120)")
    ok(a['mag'] < 24 and a['res'] == 0 or a['rel'] > 0, f'стреляет из магазина и запаса: {a}')
    c = J("(" + SH + ")(160)")
    ok(c['mag'] == 0 and c['res'] == 0 and not c['fire'], f'патроны кончились - ОГОНЬ спрятан: {c}')
    d = J("(() => { const R = __G.RACE, me = R.me, cr = R.crates.find(x => x.alive); R.item = null; me.x = cr.x; me.z = cr.z; me.y = cr.y; me.vx = me.vz = 0; for (let i = 0; i < 30; i++) R.tick(1 / 30); __G.HUD.slow(R); return { mag: R.gun.mag, res: R.gun.res, fire: !document.getElementById('pFire').classList.contains('off'), item: !!R.item }; })()")
    ok(d['mag'] + d['res'] >= 48 and d['fire'] and d['item'], f'ящик: предмет и +48 патронов: {d}')
    pg.screenshot(path=str(OUT / 'hud_touch.jpg'), type='jpeg', quality=82)
    J("__G.PREF.glitch = false"); ok(J("document.getElementById('cGlitch') !== null"), 'в настройках есть «глюки пакетика»')
    print('ошибки консоли:', [e for e in errors if 'ERR_FAILED' not in e][:6] or 'нет')
    b.close()
if fails: print('ПРОВАЛЕНО:', len(fails)); sys.exit(1)
