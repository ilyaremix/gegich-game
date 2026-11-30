"""Машины (этап 3): проверка в игре - угон машины трафика (в том числе автобуса), отрыв деталей и вмятины,
обгорание и восстановление, разные пресеты. Без скриншотов - только состояние и ошибки.

python3 -I tools/test/carfunc.py next/index.html [high|medium|low]
"""
import functools, http.server, json, socketserver, sys, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

SRC = Path(sys.argv[1]).resolve(); Q = sys.argv[2] if len(sys.argv) > 2 else 'high'
class S(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.TCPServer(("127.0.0.1", 0), functools.partial(S, directory=str(SRC.parent))); threading.Thread(target=srv.serve_forever, daemon=True).start()
url = f"http://127.0.0.1:{srv.server_address[1]}/{SRC.name}#debug&q={Q}"
GL = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]
errs = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=GL)
    pg = b.new_page(viewport={"width": 915, "height": 412})
    pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
    pg.on("pageerror", lambda e: errs.append("PAGEERROR " + str(e)))
    pg.on("response", lambda r: errs.append("404 " + r.url) if r.status == 404 else None)
    pg.goto(url, wait_until="load", timeout=120000)
    pg.wait_for_function("document.getElementById('loading').classList.contains('hidden')", timeout=120000)
    pg.evaluate("window.__G.raceCountdown(777, 'gegich', true)"); pg.wait_for_timeout(5500)
    run = """(async () => { const G = window.__G, R = G.RACE, me = R.me, out = {}, step = (n) => { for (let i = 0; i < n; i++) R.tick(1 / 30); };
      G.Game.hold = true; out.state = { frozen: R.frozen, armor: me.armor, ended: R.ended, local: me.local };
      R.frozen = false; me.armor = 0;
      // 1. урон своей машине: отрыв деталей, обломки
      out.parts0 = Object.keys(me.M.parts);
      for (let k = 0; k < 6; k++) { R.damage(me, 15, 'wall'); step(2); }
      out.hpAfter = Math.round(me.hp); out.off = Object.keys(me.M.off).filter((k) => me.M.off[k]); out.debris = R.fx.debris.length;
      // 2. ремонт (восстановление модели)
      me.hp = 100; R.resetModel(me.M); step(2); out.offAfterReset = Object.keys(me.M.off).filter((k) => me.M.off[k]).length;
      // 3. угон: выйти и сесть в ближайшую машину трафика (ставим её рядом)
      const results = [];
      for (const want of ['paz', 'kamaz', 'sport']) {
        if (!me.foot) { me.vx = me.vz = 0; G.raceDoor(R); step(2); }
        const T = R.traffic.find((t) => !t.stolen && t.m.userData.type === want);
        if (!T) { results.push(want + ': нет в трафике'); continue; }
        T.x = me.x + 2; T.z = me.z; T.s0 = -1e9; step(1); T.x = me.x + 2; T.z = me.z;
        G.raceDoor(R); step(10);
        const ok = !me.foot && me.M && me.M.civ !== undefined;
        // поехали: газ 2 секунды
        R.keys.gas = true; step(60); R.keys.gas = false;
        results.push(want + ': ' + (ok ? 'угнал ' + me.spec.n + ', ' + Math.round(Math.hypot(me.vx, me.vz) * 3.6) + ' км/ч, L=' + me.M.L : 'не вышло'));
        me.vx = me.vz = 0; me.vF = 0; step(2);
      }
      out.steal = results;
      // 4. трафик: разбить машину (обгорание в батче)
      const t0 = R.traffic.find((t) => !t.stolen); R.trafficHit(t0, 999); step(3); out.trafWreck = t0.wreck > 0;
      out.calls = G.renderer.info.render.calls; out.tris = G.renderer.info.render.triangles;
      return out; })()"""
    res = pg.evaluate(run)
    b.close()
print(json.dumps({"q": Q, "res": res, "errors": [e for e in errs if "ERR_FAILED" not in e and "Failed to load resource" not in e][:10]}, ensure_ascii=False, indent=1))
