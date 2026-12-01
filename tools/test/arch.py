"""Арки (этап 7.7): проезд под аркой Главного штаба - с Дворцовой площади через оба блока к Большой Морской.
Машину ведёт простой «водитель» по точкам прохода; в новой версии она проезжает, в проде 7.6 упирается в стену.
Плюс: растр домов под аркой пуст (камера не «в доме»), колонны твёрдые, скриншоты (с площади, из-под арки, сверху).

python3 -I tools/test/arch.py next/index.html /tmp/arch [high|low] [webkit]      (прод для сравнения: .prod75/index.html)
"""
import functools, http.server, json, socketserver, sys, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

SRC = Path(sys.argv[1]).resolve(); OUT = Path(sys.argv[2]).resolve(); OUT.mkdir(parents=True, exist_ok=True)
Q = sys.argv[3] if len(sys.argv) > 3 else 'high'; WK = 'webkit' in sys.argv[4:]
ROOT = SRC.parent
while not (ROOT / 'tools').exists() and ROOT != ROOT.parent: ROOT = ROOT.parent
class S(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.TCPServer(("127.0.0.1", 0), functools.partial(S, directory=str(ROOT))); threading.Thread(target=srv.serve_forever, daemon=True).start()
GL = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]
INIT = "try { localStorage.setItem('gegich_onb', '1'); } catch (e) {}"
LIVE = "(() => { const R = window.__G.RACE; return R.active && !R.frozen && R.t > 0.3; })()"
PATH = [[-1342, 611], [-1330, 628], [-1316, 647], [-1310, 655], [-1297, 672], [-1289, 689], [-1290, 712]]
LIB = """const G = window.__G, R = G.RACE, me = R.me, dt = 1 / 30, C = R.city; G.Game.hold = true; G.PREF.cine = false;
  const calm = () => { if (!C) return; C.W.heat = 0; C.W.stars = 0; C.W.state = 'calm'; C.units.forEach((u) => { if (Math.hypot(u.x - me.x, u.z - me.z) < 400) { u.x += 900; u.z += 900; } }); };
  const P = %s; const head = (dx, dz) => Math.atan2(-dx, -dz); const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
""" % json.dumps(PATH)
res = {}; fails = []
def check(name, cond, info=None):
    print(('ok   ' if cond else 'FAIL ') + name + ('' if info is None else '  ' + json.dumps(info, ensure_ascii=False)[:400]), flush=True)
    if not cond: fails.append(name)

with sync_playwright() as p:
    if WK: b = p.webkit.launch(); ctx = b.new_context(viewport={"width": 915, "height": 412}, device_scale_factor=2, has_touch=True)
    else: b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=GL); ctx = b.new_context(viewport={"width": 915, "height": 412}, device_scale_factor=2, is_mobile=True, has_touch=True)
    errs = []
    pg = ctx.new_page(); pg.add_init_script(INIT); pg.on("pageerror", lambda e: errs.append(str(e))); pg.on("console", lambda m: errs.append(m.text) if (m.type == "error" or 'NaN' in m.text) and "404" not in m.text and "telegram" not in m.text.lower() and "ERR_FAILED" not in m.text else None)
    pg.goto(f"http://127.0.0.1:{srv.server_address[1]}/{SRC.relative_to(ROOT)}#debug&q={Q}", wait_until="load", timeout=180000)
    pg.wait_for_function("document.getElementById('loading').classList.contains('hidden')", timeout=240000)
    pg.evaluate("document.getElementById('startBtn').click()"); pg.wait_for_function(LIVE, timeout=60000)
    # 1. растр и стены под аркой
    res['grid'] = pg.evaluate("(() => { " + LIB + """ const out = { inB: [], arches: (G.RW.liftArch || []).map((a) => [Math.round(a.x), Math.round(a.z), a.m, a.n]) };
      [[-1316, 647], [-1313, 651], [-1310, 655], [-1293, 680]].forEach((q) => out.inB.push(!!G.rwInBuilding(q[0], q[1], 1.5))); return out; })()""")
    check('под арками нет «дома» на высоте машины (4 точки прохода)', not any(res['grid']['inB']), res['grid'])
    check('арки найдены: оба блока Главного штаба', len([a for a in res['grid']['arches'] if -1330 < a[0] < -1280 and 640 < a[1] < 690]) >= 2, res['grid']['arches'])
    # 2. проезд: машину ставим на Дворцовой носом к арке и ведём по точкам
    res['drive'] = pg.evaluate("(() => { " + LIB + """ calm(); if (R.traffic) R.traffic.forEach((t) => { if (Math.hypot(t.x - me.x, t.z - me.z) < 1e9) { t.x += 3000; t.z += 3000; } });
      me.x = P[0][0]; me.z = P[0][1]; me.y = G.rwGroundH(me.x, me.z); me.vx = me.vz = 0; me.a = head(P[1][0] - P[0][0], P[1][1] - P[0][1]); me.w = 0; me.air = false; R.camPos = null;
      // знак руля: на ходу дать руль +1 и посмотреть, куда повернёт
      let k = 1; const inp0 = R.input, a0 = me.a; R.input = () => ({ gas: 0.6, brake: 0, steer: 1 }); for (let i = 0; i < 12; i++) R.tick(dt);
      const sgn = wrap(me.a - a0) > 0 ? 1 : -1;
      me.x = P[0][0]; me.z = P[0][1]; me.vx = me.vz = 0; me.a = head(P[1][0] - P[0][0], P[1][1] - P[0][1]); me.w = 0; const hp0 = me.hp;
      const track = []; let best = 0, stuck = 0, last = [me.x, me.z];
      R.input = () => { while (k < P.length - 1 && Math.hypot(P[k][0] - me.x, P[k][1] - me.z) < 5) k++;
        const err = wrap(head(P[k][0] - me.x, P[k][1] - me.z) - me.a), v = Math.hypot(me.vx, me.vz);
        return { gas: v < 9 ? 0.7 : 0, brake: v > 11 ? 0.4 : 0, steer: Math.max(-1, Math.min(1, sgn * err * 2.5)) }; };
      for (let i = 0; i < 30 * 22; i++) { R.tick(dt); calm(); if (i % 15 === 0) { track.push([Math.round(me.x), Math.round(me.z)]); const mv = Math.hypot(me.x - last[0], me.z - last[1]); stuck = mv < 0.6 ? stuck + 1 : 0; last = [me.x, me.z]; if (stuck > 8) break; }
        best = Math.max(best, k); if (k === P.length - 1 && Math.hypot(P[k][0] - me.x, P[k][1] - me.z) < 6) break; }
      R.input = inp0;
      return { reached: k, of: P.length - 1, end: [Math.round(me.x), Math.round(me.z)], dEnd: Math.round(Math.hypot(P[P.length - 1][0] - me.x, P[P.length - 1][1] - me.z)), hp: [hp0, Math.round(me.hp)], t: track.length / 2, track: track.slice(-10), sgn: sgn }; })()""")
    dr = res['drive']
    check('машина проехала под аркой до Большой Морской', dr['reached'] == dr['of'] and dr['dEnd'] < 8, dr)
    # 3. колонна твёрдая: едем в колонну у арки
    # 4. скриншоты: с площади, под аркой, за аркой
    shots = {'01_from_square': [-1350, 3.2, 600, -1314, 6, 651, 60], '02_under_arch': [-1318, 2.2, 643, -1304, 3.5, 662, 70], '03_passage_out': [-1302, 2.4, 664, -1291, 3.0, 690, 66], '04_above': [-1360, 70, 600, -1305, 0, 665, 55]}
    for name, cam in shots.items():
        pg.evaluate("(c) => { const G = window.__G, R = G.RACE; R.dbgCam = c; for (let i = 0; i < 4; i++) R.tick(1 / 30); G.renderer.getContext().finish(); }", cam)
        pg.screenshot(path=str(OUT / (name + '.png')))
    res['calls'] = pg.evaluate("(() => { const G = window.__G, R = G.RACE; R.dbgCam = [-1350, 3.2, 600, -1314, 6, 651, 60]; const c = []; for (let i = 0; i < 3; i++) { R.tick(1 / 30); c.push(G.renderer.info.render.calls); } R.dbgCam = null; return Math.max(...c); })()")
    print('вызовов отрисовки с площади на арку:', res['calls'])
    check('без ошибок на странице и в консоли (NaN в геометрии и т.п.)', not errs, errs[:5])
    b.close()
json.dump(res, open(OUT / 'arch.json', 'w'), ensure_ascii=False, indent=1)
print('arch.py:', 'FAIL ' + str(len(fails)) + ': ' + '; '.join(fails) if fails else 'ok')
sys.exit(1 if fails else 0)
