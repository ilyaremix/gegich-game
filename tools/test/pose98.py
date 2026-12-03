"""9.8б: позы Гегича (MetaHuman) крупно и водители в машинах.

python3 -I tools/test/pose98.py next/index.html out_dir [high|ultra] [сцены: drivers,poses]
Снимки героя с четырёх сторон в позах: стоит без оружия, стоит/идёт/бежит с АК и пистолетом, прицел; водители -
где голова водителя относительно места (V.seat) у всех машин с водителем.
"""
import functools, http.server, json, os, socketserver, sys, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

SRC = Path(sys.argv[1]).resolve(); OUT = Path(sys.argv[2]).resolve(); OUT.mkdir(parents=True, exist_ok=True)
Q = sys.argv[3] if len(sys.argv) > 3 else 'high'
ONLY = sys.argv[4].split(',') if len(sys.argv) > 4 else None
class Q0(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.ThreadingTCPServer(("127.0.0.1", 0), functools.partial(Q0, directory=str(SRC.parent))); srv.daemon_threads = True
threading.Thread(target=srv.serve_forever, daemon=True).start()
url = f"http://127.0.0.1:{srv.server_address[1]}/{SRC.name}#debug&q={Q}"
errors, res = [], {}
def want(n): return ONLY is None or n in ONLY

with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
    ctx = b.new_context(viewport={"width": 900, "height": 900}, device_scale_factor=1)
    ctx.route("**/*", lambda r: r.continue_() if r.request.url.startswith(("http://127.0.0.1", "blob:", "data:")) else r.abort())
    pg = ctx.new_page()
    pg.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    pg.on("pageerror", lambda e: errors.append("PAGEERROR " + str(e)))
    pg.goto(url, wait_until="load", timeout=180000)
    def ev(js, *a): return pg.evaluate(js, *a)
    def step(n):
        ev("(n) => { const G = __G, real = G._rr || (G._rr = G.renderer.render); G.Game.hold = true; G.renderer.render = function () {}; for (let i = 0; i < n - 1; i++) G.RACE.tick(1 / 30); G.renderer.render = real; G.RACE.tick(1 / 30); }", max(1, int(n)))
    ev('() => { window.__noBots = 1; }')
    pg.wait_for_function("document.getElementById('loading').classList.contains('hidden')", timeout=240000)
    pg.click('#startBtn')
    pg.wait_for_function("() => !!(__G.RACE.active && !__G.RACE.frozen && __G.RACE.sbx)", timeout=120000); pg.wait_for_timeout(1500)
    ev("() => { const R = __G.RACE; R.sbBots.forEach(b => b.h.root.visible = false); R.sbBots = []; R.foes.length = 0; }")
    step(10)
    if want('drivers'):
        # голова водителя относительно места: должна быть почти в нём (|d| < 0,15 м)
        res['drivers'] = ev("""() => { const R = __G.RACE, T = __G.THREE, out = [];
          const cars = R.list.concat(R.parked || []).concat((R.city && R.city.units || []).map(u => u.car).filter(Boolean));
          for (const c of cars) { const M = c.M; if (!M || !M.driver) continue; const g = M.driver, h = g.children[0];
            if (!h) { out.push({ id: c.id || c.role, empty: true }); continue; }
            g.updateMatrixWorld(true); let hb = null; h.traverse(o => { if (o.isBone && o.name === 'Head') hb = o; });
            const hp = hb.getWorldPosition(new T.Vector3()), sp = g.getWorldPosition(new T.Vector3());
            out.push({ id: c.id || c.role, vis: g.visible, dy: +(hp.y - sp.y).toFixed(2), d: +hp.distanceTo(sp).toFixed(2), rootY: +h.position.y.toFixed(2) }); }
          // машина, созданная уже после загрузки людей (так появляются полицейские в погоне) - водитель на месте, а не на крыше
          const M = __G.makeCarModel('vesta', { driver: 'cop' }), g = M.driver, h = g && g.children[0];
          if (h) { M.root.updateMatrixWorld(true); let hb = null; h.traverse(o => { if (o.isBone && o.name === 'Head') hb = o; });
            const hp = hb.getWorldPosition(new T.Vector3()), sp = g.getWorldPosition(new T.Vector3()); out.push({ id: 'new', dy: +(hp.y - sp.y).toFixed(2), rootY: +h.position.y.toFixed(2) }); }
          else out.push({ id: 'new', empty: true });
          return out; }""")
    if want('poses'):
        # камера с четырёх сторон вокруг героя; кадр - игровой (тот же свет, тот же герой)
        def cam(ang, dist=3.0, hgt=1.25, look=1.0, fov=40):
            ev("([a, d, hh, lk, fov]) => { const R = __G.RACE, m = R.me, y = R.footYaw; const ax = Math.sin(y + a), az = Math.cos(y + a); R.dbgCam = [m.x - ax * d, (m.y || 0) + hh, m.z - az * d, m.x, (m.y || 0) + lk, m.z, fov]; }", [ang, dist, hgt, look, fov])
        def pose(name, keys=(), wpn=None, aim=False, n=24):
            if wpn: pg.keyboard.press('Digit' + str(wpn)); step(14)
            if aim: pg.mouse.move(450, 450); pg.mouse.down(button='right')
            for k in keys: pg.keyboard.down(k)
            step(n)
            for i, a in enumerate((3.14159, 0.0, 1.5708, -1.5708)):
                cam(a); step(1); pg.screenshot(path=str(OUT / f'{name}_{i}.png'))
            # поворот торса относительно таза и наклон головы
            res.setdefault('twist', {})[name] = ev("""() => { const P = __G.RACE.person[__G.RACE.me.id], h = P && P.hero; if (!h) return null; const B = h.bones, Q = B.pelvis.quaternion.constructor, q = new Q(), a = new Q(), hd = new Q();
              B.pelvis.getWorldQuaternion(q); B.spine_03.getWorldQuaternion(a); B.Head.getWorldQuaternion(hd); return [+(q.angleTo(a)).toFixed(2), +(a.angleTo(hd)).toFixed(2)]; }""")
            for k in keys: pg.keyboard.up(k)
            if aim: pg.mouse.up(button='right')
            step(10)
        pose('idle', wpn=1)
        pose('ak_idle', wpn=4)
        pose('ak_walk', keys=('KeyW',), n=30)
        pose('ak_aim', aim=True, n=20)
        pose('deagle_idle', wpn=3)
        pose('run', keys=('KeyW', 'ShiftLeft'), wpn=1, n=30)
    ev("() => { __G.RACE.dbgCam = null; }")
    res['errors'] = errors[:20]
    print(json.dumps(res, ensure_ascii=False, indent=1))
    b.close()
