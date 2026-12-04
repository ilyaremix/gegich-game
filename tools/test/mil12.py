"""Этап 12: техника по всему городу, столкновения, места стрелков, полиция без задержаний.

python3 -I tools/test/mil12.py next/index.html out_dir [low|medium|high|ultra]

Проверяем: мест техники 5 танков / 4 вертолёта / 3 штурмовика, все не в домах и не в воде, у штурмовиков полоса >= 420 м;
машина игрока упирается в танк (не проезжает насквозь), пешком сквозь танк не пройти; машина потока ждёт перед танком на полосе;
пересесть на место пулемётчика (2) - турель поворачивается за мышью, стреляет; бот-игрок подсаживается стрелком;
полиция при розыске не задерживает (отсидки нет), розыск - только за убийство и взорванную машину (выстрелы, угон, камера - нет).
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

    R0 = "() => { const R = __G.RACE; return R; }"
    # 1. места техники
    res['spots'] = ev("""() => { const R = __G.RACE, L = __G.RW.milSpots; const n = {}; L.forEach(s => n[s.kind] = (n[s.kind] || 0) + 1);
      return { n, ms: __G.RW.milSpotsMs, ids: R.mil.map(V => V.id), bad: R.mil.filter(V => __G.rwInBuilding(V.st.x, V.st.z, V.st.y + 1) || __G.rwInWater(V.st.x, V.st.z)).map(V => V.id),
        runways: L.filter(s => s.kind === 'plane').map(s => s.run || 990), pos: L.map(s => [s.id, Math.round(s.x), Math.round(s.z)]) }; }""")
    # 2. машина игрока в стоящий танк: не проезжает
    ev("""() => { const R = __G.RACE, m = R.me, V = R.milById.tank, s = V.st; R.foes.length = 0;
      if (m.foot) { const P = R.parked.find(q => q.own) || R.parked[0]; if (P) { m.x = P.x + 1.5; m.z = P.z; } __G.raceDoor(R); }
      const fx = -Math.sin(s.a), fz = -Math.cos(s.a); m.x = s.x + fx * 22; m.z = s.z + fz * 22; m.a = s.a + Math.PI; m.vx = m.vz = 0; m.y = __G.rwGroundH(m.x, m.z, 1); window._tk = [s.x, s.z]; }""")
    step(3); res['in_car'] = ev("() => !__G.RACE.me.foot")
    pg.keyboard.down('KeyW'); dmin = 99
    for _ in range(12):
        step(10); d = ev("() => { const m = __G.RACE.me, t = window._tk; return Math.hypot(m.x - t[0], m.z - t[1]); }"); dmin = min(dmin, d)
    pg.keyboard.up('KeyW'); step(2)
    res['car_vs_tank'] = {'min_dist': round(dmin, 2), 'tank_moved': ev("() => { const s = __G.RACE.milById.tank.st, t = window._tk; return +Math.hypot(s.x - t[0], s.z - t[1]).toFixed(2); }"), 'car_hp': ev("() => Math.round(__G.RACE.me.hp)")}
    res['car_vs_tank']['ok'] = res['car_vs_tank']['min_dist'] > 2.4
    pg.keyboard.press('KeyG'); step(5)
    # 3. пешком сквозь танк не пройти
    ev("() => { const R = __G.RACE, m = R.me, s = R.milById.tank.st; const fx = -Math.sin(s.a), fz = -Math.cos(s.a); m.x = s.x + fx * 7; m.z = s.z + fz * 7; m.y = __G.rwGroundH(m.x, m.z, 1); R.footYaw = s.a + Math.PI; R.footPitch = 0; }")
    step(2); pg.keyboard.down('KeyW'); dmin = 99
    for _ in range(9):
        step(10); d = ev("() => { const m = __G.RACE.me, s = __G.RACE.milById.tank.st; return Math.hypot(m.x - s.x, m.z - s.z); }"); dmin = min(dmin, d)
    pg.keyboard.up('KeyW'); step(1)
    res['foot_vs_tank'] = {'min_dist': round(dmin, 2), 'ok': dmin > 2.0}
    # 4. машина потока перед танком на своей полосе ждёт
    res['traffic_wait'] = ev("""() => { const R = __G.RACE, V = R.milById.tank, s = V.st; const i = R.traffic.findIndex(T => !T.stolen && T.hx !== undefined && T.wreck <= 0); if (i < 0) return null; const T = R.traffic[i];
      const w0 = R.trafWant(T, i); const sv = [s.x, s.z, s.a]; s.x = T.x + T.hx * 10; s.z = T.z + T.hz * 10; s.a = Math.atan2(-T.hx, -T.hz);
      __G.RACE.tick(0); const w1 = R.trafWant(T, i); s.x = sv[0]; s.z = sv[1]; s.a = sv[2]; return { before: +Math.min(99, w0).toFixed(1), tank_ahead: +w1.toFixed(1), ok: w1 < 4 }; }""")
    step(2)
    # 5. места стрелков (одиночная игра): 2 - пулемётчик, турель за мышью, стрельба; 1 - снова за рычагами
    ev("() => { const R = __G.RACE, m = R.me, V = R.milById.tank; m.x = V.st.x + 4.5; m.z = V.st.z; m.y = V.st.y; R.foes.length = 0; (R.sbBots || []).forEach(b => { b.x += 300; }); }")
    step(3); pg.keyboard.press('KeyG'); step(3)
    res['seat0'] = ev("() => ({ mv: __G.RACE.me.mv, seat: __G.RACE.me.mseat })")
    pg.keyboard.press('Digit2'); step(3)
    ev("() => { const R = __G.RACE; R.footYaw = R.me.a + 1.2; R.footPitch = 0.1; }"); step(40)
    sh0 = ev("() => __G.RACE.sbShots"); ev("() => { __G.RACE.mouseFire = true; }"); step(30); ev("() => { __G.RACE.mouseFire = false; }"); step(2)
    res['gunner'] = ev("(sh0) => { const R = __G.RACE, V = R.milById.tank; return { seat: R.me.mseat, mount: V.mt[1] ? V.mt[1].map(v => +v.toFixed(2)) : null, shots: R.sbShots - sh0, by: V.by }; }", sh0)
    ev("() => { __G.RACE.dbgCam = null; }"); res['calls_gunner'] = shot('01_gunner')
    pg.keyboard.press('Digit3'); step(3); res['seat3'] = ev("() => __G.RACE.me.mseat")
    ev("() => { __G.RACE.mouseFire = true; }"); step(20); ev("() => { __G.RACE.mouseFire = false; }"); step(40)
    res['agl_rockets'] = ev("() => __G.RACE.sbRk.filter(k => k.on).length")
    pg.keyboard.press('Digit1'); step(3); res['seat_back'] = ev("() => ({ seat: __G.RACE.me.mseat, by: __G.RACE.milById.tank.by === __G.RACE.me.id })")
    # 6. бот подсаживается стрелком и стреляет по бандитам
    ev("() => { const R = __G.RACE, s = R.milById.tank.st; (R.sbBots || []).forEach((b, i) => { b.x = s.x + 10 + i * 3; b.z = s.z + 6; b.y = __G.rwGroundH(b.x, b.z, s.y + 1); b.dead = false; b.mv = null; }); }")
    step(200)
    res['bots_in'] = ev("() => (__G.RACE.sbBots || []).filter(b => b.mv).map(b => [b.nick, b.mv.s])")
    ev("() => { const R = __G.RACE, s = R.milById.tank.st; for (let i = 0; i < 3; i++) { const f = __G.sbxFoeSpawn(R, 'bandit', s.x + 30 + i * 2, s.z + 10); f.hostile = true; f.tgtId = R.me.id; } }")
    sh1 = ev("() => __G.RACE.foes.filter(f => f.st !== 'dead').length"); step(240)
    res['bots_fight'] = {'foes_before': sh1, 'foes_after': ev("() => __G.RACE.foes.filter(f => f.st !== 'dead').length")}
    ev("() => { __G.RACE.dbgCam = null; }"); shot('02_bots_crew')
    ev("() => __G.milExit(__G.RACE, true)"); step(3)
    res['bots_out'] = ev("() => (__G.RACE.sbBots || []).filter(b => b.mv).length")
    # 7. розыск: выстрелы, угон, камера, выстрел в полицейского - без звёзд; убийство прохожего - звезда
    W = "() => { const C = __G.RACE.city; return C ? C.W.stars : null; }"
    ev("() => { const C = __G.RACE.city; C.W.reset(); C.offT = {}; }")
    for k in ['shoot', 'steal', 'camera', 'ped', 'copshot', 'smash', 'crash', 'ram']: ev("(k) => __G.cityOffense(__G.RACE, k)", k)
    step(5); res['wanted_minor'] = ev(W)
    ev("() => __G.cityOffense(__G.RACE, 'kill')"); step(5); res['wanted_kill'] = ev(W)
    ev("() => { const C = __G.RACE.city; C.W.reset(); C.offT = {}; }"); ev("() => __G.cityOffense(__G.RACE, 'wreck')"); step(5); res['wanted_wreck'] = ev(W)
    # 8. полиция при розыске не задерживает: ППС вплотную 10 с - отсидки нет
    ev("() => { const R = __G.RACE, m = R.me; R.foes.length = 0; for (let i = 0; i < 2; i++) __G.sbxFoeSpawn(R, 'cop', m.x + 2 + i, m.z + 1); __G.sbxSelect(R, 0); }")
    jail = 0
    for _ in range(10):
        step(30); jail = max(jail, ev("() => __G.RACE.jail || 0"))
    res['no_arrest'] = {'jail': jail, 'stars': ev(W), 'cop_states': ev("() => __G.RACE.foes.map(f => f.st)"), 'hp': ev("() => Math.round(__G.RACE.me.hp)")}
    res['ok'] = {
        'spots': res['spots']['n'].get('tank') == 5 and res['spots']['n'].get('heli') == 4 and res['spots']['n'].get('plane') == 3 and not res['spots']['bad'],
        'car': res['car_vs_tank']['ok'], 'foot': res['foot_vs_tank']['ok'], 'traffic': bool(res['traffic_wait'] and res['traffic_wait']['ok']),
        'gunner': res['gunner']['seat'] == 1 and res['gunner']['shots'] > 3 and res['gunner']['mount'] and abs(res['gunner']['mount'][0]) > 0.5,
        'bots': len(res['bots_in']) > 0, 'wanted': res['wanted_minor'] == 0 and res['wanted_kill'] >= 1 and res['wanted_wreck'] >= 1, 'no_arrest': jail == 0,
    }
    print(json.dumps(res, ensure_ascii=False, indent=1))
    print('ERRORS', json.dumps(errors[:10], ensure_ascii=False))
    b.close()
