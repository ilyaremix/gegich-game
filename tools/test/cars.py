"""Машины (этап 3): скриншоты моделей в гонке и в гараже.

python3 -I tools/test/cars.py next/index.html out_dir [high|medium|low|ultra] [WxH]
Ракурсы: Жига сбоку/спереди/сзади, патрульные Веста и УАЗ, ближайшие машины трафика и парковки,
гараж - несколько машин на круге. Пишет число вызовов отрисовки и треугольников в кадре.
"""
import functools, http.server, json, socketserver, sys, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

SRC = Path(sys.argv[1]).resolve(); OUT = Path(sys.argv[2]).resolve(); OUT.mkdir(parents=True, exist_ok=True)
Q = sys.argv[3] if len(sys.argv) > 3 else 'high'
W, H = (int(x) for x in (sys.argv[4] if len(sys.argv) > 4 else "915x412").split("x"))
class S(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.TCPServer(("127.0.0.1", 0), functools.partial(S, directory=str(SRC.parent))); threading.Thread(target=srv.serve_forever, daemon=True).start()
url = f"http://127.0.0.1:{srv.server_address[1]}/{SRC.name}#debug&q={Q}"
GL = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]
errs = []
# камера вокруг точки: (x, z, угол машины, дистанция, высота, сдвиг угла)
AROUND = """((c, d, h, da) => { const a = c.a + da, x = c.x - Math.sin(a) * d, z = c.z - Math.cos(a) * d; return [x, (c.y || 0) + h, z, c.x, (c.y || 0) + 0.8, c.z, 46]; })"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=GL)
    ctx = b.new_context(viewport={"width": W, "height": H}, device_scale_factor=1.5, is_mobile=True, has_touch=True)
    ctx.route("**/*", lambda r: r.continue_() if r.request.url.startswith(("http://127.0.0.1", "blob:", "data:")) else r.abort())
    pg = ctx.new_page()
    pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
    pg.on("pageerror", lambda e: errs.append("PAGEERROR " + str(e)))
    pg.goto(url, wait_until="load", timeout=120000)
    pg.wait_for_function("document.getElementById('loading').classList.contains('hidden')", timeout=120000)
    pg.wait_for_timeout(1500)
    # гараж: несколько машин на круге
    pg.evaluate("document.getElementById('garageBtn').click()"); pg.wait_for_timeout(2500)
    pg.screenshot(path=str(OUT / f"{Q}_g0_zhiga.jpg"), type="jpeg", quality=85)
    for k, cid in enumerate(['vesta', 'kamaz', 'merc', 'paz']):
        pg.evaluate(f"document.querySelector('#garList [data-car={cid}]').click()"); pg.wait_for_timeout(2500)
        pg.screenshot(path=str(OUT / f"{Q}_g{k + 1}_{cid}.jpg"), type="jpeg", quality=85)
    pg.evaluate("document.getElementById('garBack').click()"); pg.wait_for_timeout(500)
    pg.evaluate("window.__G.raceCountdown(12345, 'gegich', true)"); pg.wait_for_timeout(6000)
    pg.evaluate("window.__G.Game.hold = true; document.getElementById('rHud').style.visibility = 'hidden'")
    pg.wait_for_timeout(2500)
    shot = """(v) => { const G = window.__G; G.RACE.dbgCam = v; G.RACE.tick(0.016); G.RACE.tick(0.016);
      G.renderer.getContext().finish(); const r = G.renderer.info.render; return { calls: r.calls, tris: r.triangles }; }"""
    views = pg.evaluate("""(() => { const R = window.__G.RACE, me = R.me, A = """ + AROUND + """;
      const v = { side: A(me, 6.5, 1.6, Math.PI / 2), front: A(me, -7, 1.8, 0.5), rear: A(me, 7, 2.4, -0.4) };
      // патрульные: ставим рядом с игроком (кадр - без логики)
      R.cops.forEach((c, i) => {});
      const Cs = R.Cs; Cs.forEach((M, i) => { M.root.visible = true; M.root.position.set(me.x + Math.cos(me.a) * (5 + i * 2.6), me.y, me.z - Math.sin(me.a) * (5 + i * 2.6)); M.root.rotation.y = me.a; });
      const c0 = { x: me.x + Math.cos(me.a) * 7.6, z: me.z - Math.sin(me.a) * 7.6, y: me.y, a: me.a };
      v.cops = A(c0, -9, 2.6, 0.9); v.copsRear = A(c0, 9, 3, -0.7);
      // трафик и парковка: ближайшие к игроку
      const T = R.traffic.slice().sort((a, b) => Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(b.x - me.x, b.z - me.z));
      T.slice(0, 3).forEach((t, i) => { v['traf' + i] = A({ x: t.x, z: t.z, y: 0, a: t.m.rotation.y }, 8, 2.2, 0.8); });
      const P = R.parkedCars.slice().sort((a, b) => Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(b.x - me.x, b.z - me.z));
      if (P[0]) v.parked = A({ x: P[0].x, z: P[0].z, y: P[0].m.position.y, a: P[0].a }, 7, 2.2, 0.9);
      return v; })()""")
    stats = {}
    for i, (name, v) in enumerate(views.items()):
        stats[name] = pg.evaluate(shot, v); pg.wait_for_timeout(300)
        pg.screenshot(path=str(OUT / f"{Q}_{i + 1}_{name}.jpg"), type="jpeg", quality=85, timeout=180000)
    # повреждения: удары в перёд слева, в левый борт и в зад - вмятины, детали, трещины, дым
    dmg = pg.evaluate("""(() => { const G = window.__G, R = G.RACE, me = R.me, A = """ + AROUND + """;
      R.frozen = false; me.armor = 0;
      const W = (lx, lz) => [me.x + lx * Math.cos(me.a) + lz * Math.sin(me.a), me.z - lx * Math.sin(me.a) + lz * Math.cos(me.a)];
      [[-0.5, -2.6, 16], [-0.4, -2.6, 20], [0.3, -2.6, 13], [-1.2, 0.2, 17], [-1.2, -0.6, 14], [0.4, 2.6, 15]].forEach((q) => { const w = W(q[0], q[1]); G.carImpact(R, me, w[0], w[1], q[2]); R.damage(me, (q[2] - 6) * 1.5, 'wall'); });
      for (let k = 0; k < 40; k++) R.tick(1 / 30);
      return { hp: Math.round(me.hp), off: Object.keys(me.M.off).filter((k) => me.M.off[k]), crack: me.M.crack, zd: me.zd,
        v: { dmgFront: A(me, -6.5, 1.8, 0.6), dmgSide: A(me, 6, 1.5, -Math.PI / 2 - 0.3), dmgRear: A(me, 6.5, 2.2, 0.5), dmgClose: A(me, -3.6, 1.6, 0.9) } }; })()""")
    for i, (name, v) in enumerate(dmg['v'].items()):
        pg.evaluate(shot, v); pg.wait_for_timeout(300)
        pg.screenshot(path=str(OUT / f"{Q}_d{i + 1}_{name}.jpg"), type="jpeg", quality=85, timeout=180000)
    stats['damage'] = {k: dmg[k] for k in ('hp', 'off', 'crack', 'zd')}
    dent = pg.evaluate("""(() => { const G = window.__G, R = G.RACE, me = R.me, c = R.cops[0], M = c.M, A = """ + AROUND + """;
      M.root.visible = true; c.x = me.x + Math.cos(me.a) * 9; c.z = me.z - Math.sin(me.a) * 9; c.a = me.a; c.y = me.y; c.bot = true; R.frozen = false;
      const W = (lx, lz) => [c.x + lx * Math.cos(c.a) + lz * Math.sin(c.a), c.z - lx * Math.sin(c.a) + lz * Math.cos(c.a)];
      [[-0.95, -0.4, 12], [-0.95, 0.6, 11], [0.5, -2.3, 11]].forEach((q) => { const w = W(q[0], q[1]); G.carImpact(R, c, w[0], w[1], q[2]); });
      for (let k = 0; k < 10; k++) R.tick(1 / 30);
      c.x = me.x + Math.cos(me.a) * 9; c.z = me.z - Math.sin(me.a) * 9; M.root.position.set(c.x, c.y, c.z); M.root.rotation.y = c.a;
      return { off: Object.keys(M.off).filter((k) => M.off[k]), v: A(c, 4.2, 1.3, -Math.PI / 2 + 0.35) }; })()""")
    pg.evaluate(shot, dent['v']); pg.wait_for_timeout(300)
    pg.screenshot(path=str(OUT / f"{Q}_d9_dent.jpg"), type="jpeg", quality=85, timeout=180000)
    stats['dent'] = dent['off']
    b.close()
print(json.dumps({"q": Q, "stats": stats, "errors": errs[:10]}, ensure_ascii=False))
