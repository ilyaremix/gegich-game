"""Баланс «Свободного города» (этап 5.2): бот-водитель Жиги развозит заказы, полиция и «режиссёр» без вмешательства теста.
Смены до задержания или до лимита игрового времени; по каждой: сколько продержался, заказы, выручка, погони, уходы, звёзды.

python3 -I tools/test/citybal.py next/index.html [смен] [секунд] [low|medium|high]
"""
import functools, http.server, json, socketserver, sys, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

SRC = Path(sys.argv[1]).resolve(); RUNS = int(sys.argv[2]) if len(sys.argv) > 2 else 3; SEC = int(sys.argv[3]) if len(sys.argv) > 3 else 240
Q = sys.argv[4] if len(sys.argv) > 4 else 'low'
class S(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.TCPServer(("127.0.0.1", 0), functools.partial(S, directory=str(SRC.parent))); threading.Thread(target=srv.serve_forever, daemon=True).start()
GL = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]
SHIFT = """(async (a) => { const G = window.__G, R = G.RACE, dt = 1 / 30, real = G.renderer.render; G.Game.hold = true; G.renderer.render = function () {};
  const me = R.me, C = R.city; R.input = function () { return R.aiInput(me, dt); };
  let pursuitT = 0, firstP = -1, starT = [0, 0, 0, 0, 0, 0], end = '', evT = []; let pState = 'calm', pStart = 0; const ev0 = C.W.evaded;
  const en = R.end.bind(R); R.end = function (w, why) { end = end || why; en(w, why); };
  for (let i = 0; i < a.sec / dt && !R.ended; i++) {
    R.tick(dt); const W = C.W;
    if (W.state !== 'calm') { pursuitT += dt; if (firstP < 0) firstP = R.t; }
    if (pState === 'calm' && W.state !== 'calm') pStart = R.t;
    if (pState !== 'calm' && W.state === 'calm' && W.evaded > (evT.length + ev0)) evT.push(+(R.t - pStart).toFixed(1));
    pState = W.state; starT[W.stars] += dt;
  }
  const out = { t: +R.t.toFixed(1), end: end || 'лимит', pk: R.pk, earn: Math.round(R.earn || 0), pursuits: C.pursuits, evaded: C.W.evaded - ev0, evadeT: evT, maxStars: C.maxStars,
    firstPursuit: +firstP.toFixed(1), pursuitShare: +(pursuitT / R.t).toFixed(2), starSec: starT.map((x) => Math.round(x)), style: R.sty ? Math.round(R.sty.total || 0) : 0, hp: Math.round(me.hp), heatFrom: C.offN || {} };
  G.renderer.render = real; return out; })"""
res = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=GL)
    for k in range(RUNS):
        ctx = b.new_context(viewport={"width": 915, "height": 412}); errs = []
        ctx.add_init_script("(() => { let s = %d; Math.random = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })();" % (4242 + k * 131))
        pg = ctx.new_page()
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.goto(f"http://127.0.0.1:{srv.server_address[1]}/{SRC.name}#debug&q={Q}", wait_until="load", timeout=180000)
        pg.wait_for_function("document.getElementById('loading').classList.contains('hidden')", timeout=240000)
        pg.evaluate(f"(() => {{ const G = window.__G; G.RACE.nextMode = 'city'; G.raceCountdown({1000 + k * 77}, 'gegich', true); }})()")
        pg.wait_for_function("(() => { const R = window.__G.RACE; return R.active && !R.frozen && R.t > 0.2; })()", timeout=120000)
        r = pg.evaluate(SHIFT + "({ sec: %d })" % SEC); r['errors'] = errs[:3]; res.append(r)
        print(json.dumps(r, ensure_ascii=False), flush=True)
        ctx.close()
    b.close()
n = len(res); busted = sum(1 for r in res if r['end'] != 'лимит')
print(json.dumps({ 'смен': n, 'задержан': busted, 'в среднем держался, с': round(sum(r['t'] for r in res) / n, 1), 'заказов в минуту': round(sum(r['pk'] for r in res) / sum(r['t'] for r in res) * 60, 2),
  'выручка в минуту': round(sum(r['earn'] for r in res) / sum(r['t'] for r in res) * 60), 'погонь': sum(r['pursuits'] for r in res), 'ушёл': sum(r['evaded'] for r in res),
  'доля времени в розыске': round(sum(r['pursuitShare'] * r['t'] for r in res) / sum(r['t'] for r in res), 2), 'макс. звёзд': [r['maxStars'] for r in res] }, ensure_ascii=False))
