"""Этап 10.3-10.4: военная техника в песочнице. Танк (Дворцовая), вертолёт (Марсово поле), штурмовик (Невский):
места не в домах, сесть (G), езда/полёт, башня за мышью, пушка/пулемёт/ракеты (взрыв), давит прохожих, урон технике (а не герою),
вылезти, авария самолёта в дом - «ПОТРАЧЕНО», возврат техники. Снимки - в out_dir.

python3 -I tools/test/mil.py next/index.html out_dir [low|medium|high|ultra] [webkit] [tank,heli,plane,crash]
"""
import functools, http.server, json, os, socketserver, sys, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

SRC = Path(sys.argv[1]).resolve(); OUT = Path(sys.argv[2]).resolve(); OUT.mkdir(parents=True, exist_ok=True)
Q = sys.argv[3] if len(sys.argv) > 3 else 'high'
WK = 'webkit' in sys.argv[4:]
ONLY = next((a.split(',') for a in sys.argv[4:] if a != 'webkit'), ['tank', 'heli', 'plane', 'crash'])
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
    def shot(n):
        step(1); pg.screenshot(path=str(OUT / (n + ".png")))
        return ev("() => __G.renderer.info.render.calls")
    def st(): return ev("() => { const R = __G.RACE, m = R.me, V = m.mv && R.milById[m.mv]; return { mv: m.mv, x: +m.x.toFixed(1), y: +m.y.toFixed(1), z: +m.z.toFixed(1), hp: Math.round(m.hp), wasted: !!m.wasted, v: V ? { hp: Math.round(V.st.hp), sp: +V.st.sp.toFixed(1), alt: +(V.st.alt || 0).toFixed(1), ground: V.st.ground, tur: +V.st.tur.toFixed(2), gun: +V.st.gun.toFixed(2), a: +V.st.a.toFixed(2), rpm: +V.st.rpm.toFixed(2), thr: +(V.st.thr || 0).toFixed(2) } : null }; }")
    def go(vid, side=4.5):
        ev("([id, sd]) => { const R = __G.RACE, m = R.me, V = R.milById[id], s = V.st; m.x = s.x + Math.cos(s.a) * sd; m.z = s.z - Math.sin(s.a) * sd; m.y = __G.rwGroundH(m.x, m.z, s.y + 1); m.vx = m.vz = 0; R.foes.length = 0; }", [vid, side])
        step(3); pg.keyboard.press('KeyG'); step(3)
    def hold(key, n):
        pg.keyboard.down(key); step(n); pg.keyboard.up(key); step(1)
    def fire(btn, n):
        ev("(b) => { const R = __G.RACE; if (b) R.rmb = true; else R.mouseFire = true; }", btn); step(n); ev("() => { const R = __G.RACE; R.rmb = false; R.mouseFire = false; }"); step(1)
    def rockets(): return ev("() => __G.RACE.sbRk.filter(k => k.on).length")
    def chase(n):
        ev("() => { __G.RACE.dbgCam = null; }"); return shot(n)
    def side(n, d=14, h=4):
        ev("([d, h]) => { const R = __G.RACE, m = R.me, V = R.milById[m.mv] || R.mil.find(v => v.id === 'tank'), s = V.st; let a = s.a + 0.9; for (let k = 0; k < 16; k++) { const q = s.a + 0.9 + k * 0.39; let ok = true; for (let f = 2; f <= d; f += 1) if (__G.rwInBuilding(s.x - Math.sin(q) * f, s.z - Math.cos(q) * f, s.y + h)) ok = false; if (ok) { a = q; break; } } R.dbgCam = [s.x - Math.sin(a) * d, s.y + h, s.z - Math.cos(a) * d, s.x, s.y + 1.4, s.z, 50]; }", [d, h])
        c = shot(n); ev("() => { __G.RACE.dbgCam = null; }"); return c

    pg.wait_for_function("document.getElementById('loading').classList.contains('hidden')", timeout=240000)
    pg.click('#startBtn')
    pg.wait_for_function("window.__G && __G.RACE.active && !__G.RACE.frozen && __G.RACE.sbx", timeout=120000); pg.wait_for_timeout(1200)
    pg.mouse.click(5, 5); pg.wait_for_timeout(200)
    # места: не в доме, не в воде; у самолёта - полоса по Невскому
    res['spots'] = ev("""() => { const R = __G.RACE; return R.mil.map(V => { const s = V.st; let clear = 0; if (V.kind === 'plane') { for (let d = 0; d < 1000; d += 10) { const x = s.x - Math.sin(s.a) * d, z = s.z - Math.cos(s.a) * d; let ok = !__G.rwInWater(x, z); for (const o of [-5, 0, 5]) if (__G.rwInBuilding(x + Math.cos(s.a) * o, z - Math.sin(s.a) * o, s.y + 3)) ok = false; if (!ok) break; clear = d; } }
      return { id: V.id, x: Math.round(s.x), z: Math.round(s.z), y: +s.y.toFixed(1), inB: !!__G.rwInBuilding(s.x, s.z, s.y + 1), water: __G.rwInWater(s.x, s.z), runway: V.kind === 'plane' ? clear : undefined }; }); }""")

    if 'tank' in ONLY:
        go('tank'); res['tank_in'] = st()
        res['tank_calls_side'] = side('01_tank_side', 13, 3.5)
        ev("() => { const R = __G.RACE; R.footYaw = R.me.a + 1.0; R.footPitch = -0.05; }"); step(60)
        res['tank_turret'] = st()
        res['tank_calls_chase'] = chase('02_tank_chase')
        hold('KeyW', 120); res['tank_drive'] = st()
        hold('KeyA', 45); res['tank_turn'] = st()
        ev("() => { const R = __G.RACE, s = R.milById.tank.st; let best = s.a, bd = 0; for (let k = 0; k < 24; k++) { const q = k / 24 * 6.283; let d = 0; for (; d < 200; d += 4) if (__G.rwInBuilding(s.x - Math.sin(q) * d, s.z - Math.cos(q) * d, 3)) break; if (d > bd) { bd = d; best = q; } } R.footYaw = best; R.footPitch = 0.02; }"); step(90)
        b0 = ev("() => __G.RACE.boomL || 0")
        fire(0, 2); res['tank_shell_flying'] = rockets(); step(40); res['tank_shell_after'] = rockets(); res['tank_turret_aim'] = st()['v']['tur']
        res['tank_calls_fire'] = chase('03_tank_fire')
        fire(1, 30); res['tank_mg'] = ev("() => __G.RACE.sbShots")
        # давит прохожего
        ev("() => { const R = __G.RACE, m = R.me, n = R.npcs.find(q => q.st !== 'off'); if (!n) return; n.st = 'walk'; n.x = m.x - Math.sin(m.a) * 9; n.z = m.z - Math.cos(m.a) * 9; n.y = m.y; n.vx = n.vz = 0; window._nn = n; }")
        hold('KeyW', 60); res['tank_crush'] = ev("() => window._nn ? window._nn.st : null")
        # урон - технике, не герою
        ev("() => { const R = __G.RACE; __G.sbxHurt(R, R.me, 100, 'shot'); }"); res['tank_hurt'] = st()
        step(30); pg.keyboard.press('KeyG'); step(5); res['tank_out'] = st()
        res['tank_out_dist'] = ev("() => { const R = __G.RACE, V = R.milById.tank; return +Math.hypot(V.st.x - R.me.x, V.st.z - R.me.z).toFixed(1); }")

    if 'heli' in ONLY:
        go('heli', 5.5); res['heli_in'] = st()
        res['heli_calls_side'] = side('04_heli_side', 22, 5)
        hold('Space', 150); res['heli_up'] = st()
        ev("() => { const R = __G.RACE; R.footYaw = R.me.a; R.footPitch = -0.25; }")
        hold('KeyW', 120); res['heli_fwd'] = st()
        res['heli_calls_chase'] = chase('05_heli_chase')
        fire(0, 12); res['heli_rockets'] = rockets(); res['heli_calls_rk'] = chase('06_heli_rockets'); step(60)
        fire(1, 20)
        for _ in range(30):
            if ev("() => __G.RACE.milById.heli.st.ground"): break
            pg.keyboard.down('ShiftLeft'); step(30); pg.keyboard.up('ShiftLeft')
        step(30); res['heli_land'] = st()
        pg.keyboard.press('KeyG'); step(5); res['heli_out'] = st()

    if 'plane' in ONLY:
        go('plane', 6); res['plane_in'] = st()
        res['plane_calls_side'] = side('07_plane_side', 24, 6)
        ev("() => { const R = __G.RACE; R.footYaw = R.me.a; R.footPitch = 0.22; }")
        t_off = None
        pg.keyboard.down('KeyW')
        for i in range(60):
            step(15)
            s = st()
            if s['v'] and not s['v']['ground'] and t_off is None: t_off = (i + 1) * 0.5
            if s['mv'] is None or (t_off and i * 0.5 > t_off + 6): break
        pg.keyboard.up('KeyW')
        res['plane_takeoff_s'] = t_off; res['plane_air'] = st()
        res['plane_calls_chase'] = chase('08_plane_air')
        ev("() => { const R = __G.RACE; R.footYaw = R.me.a + 1.2; R.footPitch = 0.05; }"); step(120); res['plane_turn'] = st()
        res['plane_calls_turn'] = chase('09_plane_turn')
        fire(0, 20); fire(1, 10); res['plane_rk'] = rockets(); step(30)

    if 'crash' in ONLY:
        # самолёт носом в дом на малой высоте - взрыв, «ПОТРАЧЕНО», техника вернётся
        ev("""() => { const R = __G.RACE, m = R.me; if (m.mv) __G.milExit(R, true); const V = R.milById.plane; m.x = V.st.x + 6; m.z = V.st.z; __G.milEnter(R, V); const s = V.st; s.ground = false; s.y = 12; s.sp = 90; s.thr = s.rpm = 1; s.pitch = 0;
          let best = null; for (let k = 0; k < 64 && !best; k++) { const a = k / 64 * 6.283; for (let d = 30; d < 200; d += 5) { if (__G.rwInBuilding(s.x - Math.sin(a) * d, s.z - Math.cos(a) * d, 12)) { best = a; break; } } } s.a = best === null ? s.a : best; R.footYaw = s.a; R.footPitch = 0; }""")
        for _ in range(20):
            step(15)
            if ev("() => !__G.RACE.me.mv"): break
        res['crash'] = st(); res['crash_dead'] = ev("() => __G.RACE.milById.plane.dead > 0")
        shot('10_crash')
        step(150); ev("() => { const V = __G.RACE.milById.plane; V.dead = 0.01; }"); step(3)
        res['plane_back'] = ev("() => { const V = __G.RACE.milById.plane; return { dead: V.dead, vis: V.m.root.visible, hp: V.st.hp }; }")
    res['errors'] = errors[:12]
    b.close()

print(json.dumps(res, ensure_ascii=False, indent=1))
