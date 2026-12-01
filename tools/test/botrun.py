"""Боты за рулём (этап 3.3): гонка, где Жигой тоже рулит ИИ, - сравнение старой и новой физики.
Без отрисовки (renderer.render выключен), арест отключён, случайность с зерном. Считает пакеты, среднюю скорость,
удары о стены, «застрял - на дорогу», дистанцию погони и время логики кадра.

python3 -I tools/test/botrun.py index.html next/index.html [секунд=90] [зёрна=3]
"""
import functools, http.server, json, os, socketserver, sys, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

A = [a for a in sys.argv[1:] if a.endswith('.html')]; N = [a for a in sys.argv[1:] if not a.endswith('.html')]
SEC = float(N[0]) if N else 90; SEEDS = int(N[1]) if len(N) > 1 else 3
ROOT = Path(os.path.commonpath([str(Path(a).resolve().parent) for a in A]))
class S(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.TCPServer(("127.0.0.1", 0), functools.partial(S, directory=str(ROOT))); threading.Thread(target=srv.serve_forever, daemon=True).start()
GL = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]
INIT = """(() => { let s = %d >>> 0; Math.random = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })();"""
RUN = """(async (SEC) => { const G = window.__G, R = G.RACE, me = R.me, dt = 1 / 30;
  G.Game.hold = true; R.frozen = false; G.renderer.render = function () {}; if (G.PREF) G.PREF.cine = false; // без замедления: время гонки = время прогона
  const st = { crash: { gegich: 0, guard: 0 }, resp: 0, nan: 0 }, cf = R.crashFx, rs = R.respawn;
  R.crashFx = function (car, imp) { if (imp > 8 && st.crash[car.role] !== undefined) st.crash[car.role]++; return cf.apply(this, arguments); };
  R.respawn = function (car) { if (!car.sunk && car.hp > 0) st.resp++; return rs.apply(this, arguments); };
  R.input = function () { return R.aiInput(me, dt); };
  const en = R.end; R.end = function (w, why) { st.end = why + ' ' + R.t.toFixed(0) + 'с'; st.at = [Math.round(me.x), Math.round(me.z)]; return en.apply(this, arguments); };
  const trk = []; let hpLog = [];
  let vG = 0, vC = 0, nC = 0, dC = 0, n = 0, t0 = performance.now(), bMax = 0, slide = 0;
  for (let i = 0; i < SEC / dt; i++) {
    R.ar = 0; R.tick(dt); n++;
    if (R.ended) break;
    if (i % 30 === 0) { trk.push([Math.round(me.x), Math.round(me.z), Math.round(me.hp)]); }
    vG += Math.hypot(me.vx, me.vz);
    if (Math.abs(me.beta || 0) > 0.25) slide++; bMax = Math.max(bMax, Math.abs(me.beta || 0));
    R.list.forEach((c) => { if (!Number.isFinite(c.x + c.z + c.vx + c.vz + c.a)) st.nan++; if (c.bot) { vC += Math.hypot(c.vx, c.vz); dC += Math.hypot(c.x - me.x, c.z - me.z); nC++; } });
  }
  return { sec: +(n * dt).toFixed(0), pk: R.pk, vGeg: Math.round(vG / n * 3.6), vCop: Math.round(vC / Math.max(1, nC) * 3.6), dCop: Math.round(dC / Math.max(1, nC)),
    crashG: st.crash.gegich, crashC: st.crash.guard, stuck: st.resp, nan: st.nan, slide: +(slide / n * 100).toFixed(1), bMax: Math.round(bMax * 57.3), ms: +((performance.now() - t0) / n).toFixed(2), end: st.end || '', at: st.at || null, trk: trk.slice(-8) };
})"""
res = {}
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=GL)
    for html in A:
        rel = Path(html).resolve().relative_to(ROOT).as_posix(); out = []
        for seed in range(2, SEEDS + 2):
            errs = []
            pg = b.new_page(viewport={"width": 480, "height": 216})
            pg.add_init_script(INIT % (seed * 7919))
            pg.on("pageerror", lambda e: errs.append(str(e)))
            pg.goto(f"http://127.0.0.1:{srv.server_address[1]}/{rel}#debug&q=low", wait_until="load", timeout=120000)
            pg.wait_for_function("document.getElementById('loading').classList.contains('hidden')", timeout=120000)
            pg.evaluate(f"window.__G.raceCountdown({seed * 101}, 'gegich', true)"); pg.wait_for_timeout(5000)
            r = pg.evaluate(RUN + f"({SEC})"); r['err'] = errs[:3]; out.append(r)
            print(rel, seed, json.dumps(r, ensure_ascii=False), flush=True)
            pg.close()
        keys = [k for k in out[0] if isinstance(out[0][k], (int, float)) and not isinstance(out[0][k], bool)]
        res[rel] = {k: round(sum(o[k] for o in out) / len(out), 1) for k in keys}
    b.close()
print(json.dumps(res, ensure_ascii=False, indent=1))
