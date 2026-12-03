"""Этап 10.1: танцы. Колесо (B), каждый танец - клип героя, песня (грузится и играет), прохожие снимают и подтанцовывают,
боты подхватывают, шаг/огонь отменяет танец. Снимки танцев спереди - в out_dir.

python3 -I tools/test/dance.py next/index.html out_dir [low|medium|high|ultra] [webkit]
"""
import functools, http.server, json, os, socketserver, sys, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

SRC = Path(sys.argv[1]).resolve(); OUT = Path(sys.argv[2]).resolve(); OUT.mkdir(parents=True, exist_ok=True)
Q = sys.argv[3] if len(sys.argv) > 3 else 'high'
WK = 'webkit' in sys.argv[4:]
class Q0(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
h = functools.partial(Q0, directory=str(SRC.parent))
srv = socketserver.ThreadingTCPServer(("127.0.0.1", 0), h); srv.daemon_threads = True; threading.Thread(target=srv.serve_forever, daemon=True).start()
url = f"http://127.0.0.1:{srv.server_address[1]}/{SRC.name}#debug&q={Q}"
errors, res = [], {}

with sync_playwright() as p:
    if WK: b = p.webkit.launch()
    else: b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--autoplay-policy=no-user-gesture-required"])
    VW = os.environ.get("SBX_VP", "1100x520").split("x")
    ctx = b.new_context(viewport={"width": int(VW[0]), "height": int(VW[1])}, device_scale_factor=1)
    ctx.route("**/*", lambda r: r.continue_() if r.request.url.startswith(("http://127.0.0.1", "blob:", "data:")) else r.abort())
    pg = ctx.new_page()
    pg.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    pg.on("pageerror", lambda e: errors.append("PAGEERROR " + str(e)))
    pg.goto(url, wait_until="load", timeout=180000); pg.wait_for_timeout(2500)
    def ev(js, *a): return pg.evaluate(js, *a)
    def step(n):
        ev("(n) => { const G = __G, real = G._rr || (G._rr = G.renderer.render); G.Game.hold = true; G.renderer.render = function () {}; for (let i = 0; i < n - 1; i++) G.RACE.tick(1 / 30); G.renderer.render = real; G.RACE.tick(1 / 30); }", max(1, int(n)))
    def shot(n): step(1); pg.screenshot(path=str(OUT / (n + ".png")))
    pg.wait_for_function("document.getElementById('loading').classList.contains('hidden')", timeout=240000)
    pg.click('#startBtn')
    pg.wait_for_function("window.__G && __G.RACE.active && !__G.RACE.frozen && __G.RACE.sbx", timeout=120000); pg.wait_for_timeout(1200)
    # звук: контекст должен работать (иначе песня не играет) - щелчок по странице его будит
    pg.mouse.click(5, 5); pg.wait_for_timeout(300)
    ev("() => { const R = __G.RACE; R.foes.length = 0; }")
    # колесо
    pg.keyboard.press('KeyB'); step(2); res['wheel_open'] = ev("() => !!(__G.DNC.wheel && __G.DNC.wheel.open)")
    pg.screenshot(path=str(OUT / '00_wheel.png'))
    pg.keyboard.press('Digit1'); step(3)
    st = ev("() => { const R = __G.RACE, m = R.me, P = R.person[m.id]; return { dance: m.dance, wheel: __G.DNC.wheel.open, clip: P && P.hero.fullName, dancing: document.body.classList.contains('dancing') }; }")
    res['pick1'] = st
    # песня грузится и играет
    for _ in range(40):
        step(3); pg.wait_for_timeout(150)
        mus = ev("() => { const M = __G.DNC.mus; return M ? { key: M.key, ready: M.ready('techno'), vol: M.vol, ctx: M.ctx.state } : null; }")
        if mus and mus['key'] == 'techno': break
    res['music'] = mus; res['duck'] = ev("() => +(__G.RACE.dnK || 0).toFixed(2)")
    # каждый танец: клип, снимок спереди
    n = ev("() => __G.DANCES.length")
    clips = []
    for i in range(n):
        ev("(i) => __G.danceStart(__G.RACE, i)", i); step(40)
        info = ev("() => { const R = __G.RACE, m = R.me, P = R.person[m.id], h = P.hero, pl = h.bones.pelvis.getWorldPosition(new (h.root.position.constructor)()); return { id: m.dance, clip: h.fullName, out: h.fullOut, py: +(pl.y - m.y).toFixed(2), wid: h.wid }; }")
        clips.append(info)
        ev("() => { const R = __G.RACE, m = R.me, f = m.a; R.dbgCam = [m.x - Math.sin(f) * 4.2, m.y + 1.5, m.z - Math.cos(f) * 4.2, m.x, m.y + 1.0, m.z, 50]; }")
        shot('%02d_%s' % (i + 1, info['id']))
        ev("() => { __G.RACE.dbgCam = null; }")
    res['clips'] = clips
    # зрители: прохожие рядом останавливаются, снимают, подтанцовывают
    ev("() => { const R = __G.RACE, m = R.me; let k = 0; R.npcs.forEach(n => { if (n.st === 'off' || k > 8) return; n.st = 'walk'; n.x = m.x + 4 + (k % 3) * 2.5; n.z = m.z + 2 + Math.floor(k / 3) * 2.5; n.y = m.y; n.cw = 0; k++; }); }")
    ev("() => __G.danceStart(__G.RACE, 1)"); step(150)
    res['watch'] = ev("() => { const R = __G.RACE, m = R.me; const near = R.npcs.filter(n => n.st !== 'off' && Math.hypot(n.x - m.x, n.z - m.z) < 16); return { near: near.length, stand: near.filter(n => n.st === 'stand').length, clips: near.filter(n => n.st === 'stand').map(n => n.clip) }; }")
    ev("() => { const R = __G.RACE, m = R.me, f = m.a; R.dbgCam = [m.x - Math.sin(f) * 9, m.y + 3.2, m.z - Math.cos(f) * 9, m.x + 3, m.y + 1.0, m.z + 2, 55]; }")
    shot('20_watchers'); ev("() => { __G.RACE.dbgCam = null; }")
    # боты подхватывают
    bots = ev("() => (__G.RACE.sbBots || []).length")
    if bots:
        ev("() => { const R = __G.RACE, m = R.me; R.sbBots.forEach((b, i) => { b.x = m.x - 5 - i * 2; b.z = m.z + 3; b.y = m.y; b.tgt = null; b.losT = 99; }); }")
        step(240)
        res['bots'] = ev("() => __G.RACE.sbBots.map(b => ({ nick: b.nick, dance: b.dance || null, clip: b.h.fullName }))")
    # отмена: шаг вперёд
    pg.keyboard.down('KeyW'); step(10); pg.keyboard.up('KeyW'); step(15)
    res['cancel_walk'] = ev("() => { const R = __G.RACE, m = R.me, P = R.person[m.id]; return { dance: m.dance, clip: P.hero.fullName, out: P.hero.fullOut, cls: document.body.classList.contains('dancing') }; }")
    step(60)
    res['music_after'] = ev("() => { const M = __G.DNC.mus; return M ? { key: M.key } : null; }")
    # отмена огнём
    ev("() => __G.danceStart(__G.RACE, 3)"); step(10)
    ev("() => { __G.RACE.mouseFire = true; }"); step(3); ev("() => { __G.RACE.mouseFire = false; }"); step(3)
    res['cancel_fire'] = ev("() => __G.RACE.me.dance")
    # в машине - нельзя
    ev("() => __G.danceStart(__G.RACE, 0)"); step(2)
    res['calls'] = ev("() => __G.renderer.info.render.calls")
    b.close()
res['errors'] = [e for e in errors if 'GL Driver' not in e][:20]
print(json.dumps(res, ensure_ascii=False, indent=1))
