"""Люди в игре (этап 4): Гегич выходит из машины, идёт, стреляет, садится обратно; прохожие и бандиты (толпа),
сбитый прохожий летит и встаёт, Вася танцует, Гегич в меню. Скриншоты + числа (вызовы отрисовки, сколько людей в кадре).

python3 -I tools/test/people.py next/index.html /tmp/people [high|medium|low]
"""
import functools, http.server, json, socketserver, sys, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

SRC = Path(sys.argv[1]).resolve(); OUT = Path(sys.argv[2]); OUT.mkdir(parents=True, exist_ok=True)
Q = sys.argv[3] if len(sys.argv) > 3 else 'high'
ENGINE = sys.argv[4] if len(sys.argv) > 4 else 'chromium'  # webkit - движок Safari/iPhone
ONLY = sys.argv[5].split(',') if len(sys.argv) > 5 else None
class S(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.TCPServer(("127.0.0.1", 0), functools.partial(S, directory=str(SRC.parent))); threading.Thread(target=srv.serve_forever, daemon=True).start()
url = f"http://127.0.0.1:{srv.server_address[1]}/{SRC.name}#debug&q={Q}"
GL = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]
errs = []
PRE = """const G = window.__G, R = G.RACE, me = R.me, dt = 1 / 15;
  const run = (sec, o) => { R.keys = Object.assign({}, o || {}); for (let i = 0; i < sec / dt; i++) R.tick(dt); R.keys = {}; };
  const look = (x, y, z, tx, ty, tz, fov) => { R.dbgCam = [x, y, z, tx, ty, tz, fov || 50]; R.tick(0.0001); };
  const side = (o, d, h, da, fov) => { const a = (o.a || 0) + da; look(o.x - Math.sin(a) * d, o.y + h, o.z - Math.cos(a) * d, o.x, o.y + 0.95, o.z, fov || 45); };
  const crowd = () => R.crowd ? R.crowd.list.map((m) => m.name + ':' + m.count).join(' ') : 'нет';"""
with sync_playwright() as p:
    b = p.webkit.launch() if ENGINE == "webkit" else p.chromium.launch(executable_path="/usr/bin/google-chrome", args=GL)
    ctx = b.new_context(viewport={"width": 915, "height": 412}, device_scale_factor=1, has_touch=True, **({} if ENGINE == "webkit" else {"is_mobile": True}))
    ctx.route("**/*", lambda r: r.continue_() if r.request.url.startswith(("http://127.0.0.1", "blob:", "data:")) else r.abort())
    pg = ctx.new_page(); pg.set_default_timeout(180000)
    pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
    pg.on("pageerror", lambda e: errs.append("PAGEERROR " + str(e)))
    pg.goto(url, wait_until="load", timeout=120000)
    pg.wait_for_function("document.getElementById('loading').classList.contains('hidden')", timeout=120000)
    pg.wait_for_timeout(1500); pg.screenshot(path=str(OUT / "menu.png"))
    pg.wait_for_timeout(9000); pg.screenshot(path=str(OUT / "menu2.png"))
    pg.evaluate("window.__G.raceCountdown(4242, 'gegich', true)"); pg.wait_for_timeout(6000)
    pg.evaluate("window.__G.Game.hold = true; window.__G.RACE.frozen = false")
    res = {}
    def shot(name, js):
        if ONLY and name not in ONLY: return
        r = pg.evaluate("(() => { " + PRE + "\n" + js + "\n return { calls: G.renderer.info.render.calls, tris: G.renderer.info.render.triangles, crowd: crowd(), foot: me.foot }; })()")
        pg.wait_for_timeout(150); pg.screenshot(path=str(OUT / f"{name}.png"), timeout=120000); res[name] = r
    shot('drive', "run(1.5, { gas: 1 }); run(0.8, { brake: 1 }); R.dbgCam = null; R.tick(dt);")
    shot('exit', "me.vx = me.vz = 0; me.vF = 0; run(0.3, {}); G.raceDoor(R); run(0.33, {}); side(me, 4.2, 1.3, 2.2, 40);")
    shot('exit_done', "R.dbgCam = null; run(0.9, {});")
    shot('walk', "run(0.9, { gas: 1 }); side(me, 3.6, 1.2, 2.6, 42);")
    shot('run_back', "R.dbgCam = null; run(0.4, { gas: 1 });")
    shot('shoot', "run(0.35, { fire: 1 }); side(me, 3.4, 1.4, -2.3, 42);")
    shot('gun', "const H = R.person[me.id] ? R.person[me.id].hero : null; if (H) { run(0.1, { fire: 1 }); const hw = H.bones.hand_r.getWorldPosition(new G.THREE.Vector3()); const a = (me.a || 0) - 0.9; look(hw.x - Math.sin(a) * 0.75, hw.y + 0.18, hw.z - Math.cos(a) * 0.75, hw.x, hw.y, hw.z, 40); }")  # 7.17: автомат крупно
    shot('down', "me.down = 1.6; me.vx = 3; run(0.45, {}); side(me, 4, 1.4, 1.9, 42);")
    shot('getup', "run(0.75, {}); side(me, 4, 1.4, 1.9, 42);")
    shot('enter', "const P = R.parked[0]; me.x = P.x - Math.cos(P.a) * 1.8; me.z = P.z + Math.sin(P.a) * 1.8; me.y = G.rwGroundH(me.x, me.z, 0); me.down = 0; R.tick(dt); G.raceDoor(R); run(0.3, {}); side(me, 5, 1.6, 2.0, 40);")
    # прохожие: ближайшие идущие, камера сбоку
    shot('crowd', """R.dbgCam = null; run(0.5, {}); let best = null, bd = 1e9; R.npcs.forEach((n) => { if (n.st === 'off') return; const d = Math.hypot(n.x - me.x, n.z - me.z); if (d < bd) { bd = d; best = n; } });
      if (best) { look(best.x + 4, best.y + 1.7, best.z + 4, best.x, best.y + 0.9, best.z, 50); }""")
    shot('crowd_far', "const n = R.npcs.filter((q) => q.st !== 'off'); const c = n.reduce((a, q) => [a[0] + q.x / n.length, a[1] + q.z / n.length], [0, 0]); look(c[0] + 30, 14, c[1] + 30, c[0], 0, c[1], 55);")
    shot('npc_fly', """let n = R.npcs.find((q) => q.st === 'walk' || q.st === 'stand'); if (n) { n.st = 'fly'; n.vx = 6; n.vz = 2; n.vy = 6.5; n.spin = 0; n.t = 6; run(0.35, {}); look(n.x + 5, n.y + 1.2, n.z + 5, n.x, n.y + 0.5, n.z, 45); window.__npc = n; }""")
    shot('npc_down', "const n = window.__npc; if (n) { run(1.2, {}); look(n.x + 4, n.y + 1.6, n.z + 4, n.x, n.y + 0.2, n.z, 45); }")
    shot('npc_up', "const n = window.__npc; if (n) { n.t = 0.01; run(0.75, {}); look(n.x + 4, n.y + 1.6, n.z + 4, n.x, n.y + 0.8, n.z, 45); }")
    # бандит: подойти на 25 м, камера на бандита
    shot('bandit', """const s = R.sh.slice().sort((a, b) => Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(b.x - me.x, b.z - me.z))[0];
      s.st = 'idle'; s.fall = 0; s.fly = 0; s.M.root.position.set(s.x, s.y + 0.14, s.z); s.M.root.rotation.x = 0; s.cd = 0.3;
      me.x = s.x + 14; me.z = s.z + 14; me.y = G.rwGroundH(me.x, me.z, 0); me.vx = me.vz = 0; run(1.4, {}); const r = s.M.root.position; const a = s.yaw;
      look(r.x + Math.sin(a + 0.9) * 3.4, r.y + 1.5, r.z + Math.cos(a + 0.9) * 3.4, r.x, r.y + 1.1, r.z, 45); window.__band = s;""")
    # Вася
    shot('vasya', """const V = R.vasya; V.next = 0; V.st = 'off'; for (let i = 0; i < 40 && V.st !== 'on'; i++) R.tick(dt); run(0.6, {});
      const m = V.m.position; look(m.x + 3.6, m.y + 1.5, m.z + 3.6, m.x, m.y + 1.0, m.z, 45);""")
    shot('vasya2', "run(0.5, {}); const m = R.vasya.m.position; look(m.x - 3.6, m.y + 1.6, m.z + 3.0, m.x, m.y + 1.0, m.z, 45);")
    shot('race_view', "R.dbgCam = null; run(0.5, {});")
    b.close()
print(json.dumps({"res": res, "errors": errs[:10]}, ensure_ascii=False, indent=1))
