"""«Свободный город» в игре (этап 5.2): патрули, погоня, звёзды, тактики полиции, блокпосты и шипы, вертолёт,
ОМОН, уход от погони, мойка, арест, сдача смены; вызовы отрисовки при пяти экипажах; скриншоты.

python3 -I tools/test/city.py next/index.html /tmp/city [high|low] [webkit]
"""
import functools, http.server, json, socketserver, sys, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

SRC = Path(sys.argv[1]).resolve(); OUT = Path(sys.argv[2]).resolve(); OUT.mkdir(parents=True, exist_ok=True)
Q = sys.argv[3] if len(sys.argv) > 3 else 'high'; WK = 'webkit' in sys.argv[4:]
class S(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.TCPServer(("127.0.0.1", 0), functools.partial(S, directory=str(SRC.parent))); threading.Thread(target=srv.serve_forever, daemon=True).start()
GL = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]
INIT = """(() => { let s = 4242; Math.random = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })();"""
# тики без отрисовки; me - бот-водитель (заказы), полиция - своя
RUN = """(async (a) => { const G = window.__G, R = G.RACE, me = R.me, dt = 1 / 30, real = G.renderer.render, C = R.city;
  G.Game.hold = true; G.renderer.render = function () {}; G.PREF.cine = false;
  const inp0 = R.input; if (a.bot) R.input = function () { return R.aiInput(me, dt); };
  if (a.still) R.input = function () { return { gas: 0, brake: 1, steer: 0 }; };
  const en = R.end; let ended = ''; if (!a.allowEnd) R.end = function (w, why) { ended = ended || why; };
  const log = { maxStars: 0, tac: {}, types: {}, near: 1e9, heli: false, haz: {}, ar: 0, units: 0, ev: [] }; const n0 = R.haz.length;
  const t0 = performance.now(); let n = 0;
  for (let i = 0; i < a.sec / dt; i++) {
    if (a.noArrest) R.ar = 0; R.tick(dt); n++;
    log.maxStars = Math.max(log.maxStars, C.W.stars); log.units = Math.max(log.units, C.units.length); log.ar = Math.max(log.ar, R.ar || 0);
    C.units.forEach((u) => { log.tac[u.unit.tac] = (log.tac[u.unit.tac] || 0) + 1; log.types[u.unit.type] = 1; log.near = Math.min(log.near, Math.hypot(u.x - me.x, u.z - me.z)); });
    if (C.heli.on) log.heli = true;
    R.haz.forEach((h) => { if (h.o === 'police') log.haz[h.k] = (log.haz[h.k] || 0) + 0; });
    if (R.ended) break;
  }
  log.hazN = R.haz.filter((h) => h.o === 'police').map((h) => h.k);
  log.ms = +((performance.now() - t0) / n).toFixed(2); log.ended = ended || (R.ended ? 'real' : ''); log.state = C.W.state; log.stars = C.W.stars; log.earn = Math.round(R.earn || 0); log.evaded = C.W.evaded;
  R.input = inp0; R.end = en; G.renderer.render = real;
  return log;
})"""
def frames(pg, n=6):
    pg.evaluate("(n) => { const G = window.__G; for (let i = 0; i < n; i++) G.RACE.tick(1 / 30); }", n)
res = {}
with sync_playwright() as p:
    if WK: b = p.webkit.launch(); ctx = b.new_context(viewport={"width": 915, "height": 412}, device_scale_factor=2, has_touch=True)
    else: b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=GL); ctx = b.new_context(viewport={"width": 915, "height": 412}, device_scale_factor=2, is_mobile=True, has_touch=True)
    errs = []
    pg = ctx.new_page(); pg.add_init_script(INIT); pg.on("pageerror", lambda e: errs.append(str(e))); pg.on("console", lambda m: errs.append(m.text) if m.type == "error" and "404" not in m.text else None)
    pg.goto(f"http://127.0.0.1:{srv.server_address[1]}/{SRC.name}#debug&q={Q}", wait_until="load", timeout=180000)
    pg.wait_for_function("document.getElementById('loading').classList.contains('hidden')", timeout=240000)
    pg.screenshot(path=str(OUT / "00_menu.png"))
    LIVE = "(() => { const R = window.__G.RACE; return R.active && !R.frozen && R.t > 0.3; })()"
    pg.evaluate("document.getElementById('startBtn').click()"); pg.wait_for_function(LIVE, timeout=60000)
    res['start'] = pg.evaluate("(() => { const R = window.__G.RACE; return { mode: R.mode, cops: R.cops.length, list: R.list.length, pkMax: R.pkMax, city: !!R.city }; })()")
    # 1. патрули катаются (спокойно)
    res['calm'] = pg.evaluate(RUN + "({ sec: 12, bot: true, noArrest: true })"); print('calm', json.dumps(res['calm'], ensure_ascii=False), flush=True)
    frames(pg); pg.screenshot(path=str(OUT / "01_calm.png"))
    # 2. погоня: засекли
    pg.evaluate("(() => { const R = window.__G.RACE; R.city.W.offense('spotted', true, R.me.x, R.me.z); })()")
    res['pursuit1'] = pg.evaluate(RUN + "({ sec: 25, bot: true, noArrest: true })"); print('p1', json.dumps(res['pursuit1'], ensure_ascii=False), flush=True)
    frames(pg); pg.screenshot(path=str(OUT / "02_pursuit.png"))
    # 3. три звезды: УАЗы, блокпост, шипы
    pg.evaluate("(() => { const W = window.__G.RACE.city.W; W.heat = 3.2; W.stars = 3; W.state = 'pursuit'; W.pT = 0; })()")
    res['pursuit3'] = pg.evaluate(RUN + "({ sec: 40, bot: true, noArrest: true })"); print('p3', json.dumps(res['pursuit3'], ensure_ascii=False), flush=True)
    frames(pg); pg.screenshot(path=str(OUT / "03_three_stars.png"))
    # 4. пять звёзд: ОМОН и вертолёт; вызовы отрисовки
    pg.evaluate("(() => { const W = window.__G.RACE.city.W; W.heat = 5.2; W.stars = 5; W.state = 'pursuit'; })()")
    res['pursuit5'] = pg.evaluate(RUN + "({ sec: 30, bot: true, noArrest: true })"); print('p5', json.dumps(res['pursuit5'], ensure_ascii=False), flush=True)
    frames(pg, 8)
    res['calls5'] = pg.evaluate("(() => { const G = window.__G, R = G.RACE; const c = []; for (let i = 0; i < 4; i++) { R.tick(1 / 30); c.push(G.renderer.info.render.calls); } return { calls: Math.max(...c), units: R.city.units.length, heli: R.city.heli.on }; })()")
    pg.screenshot(path=str(OUT / "04_five_stars.png"))
    # вид сверху на погоню
    pg.evaluate("(() => { const R = window.__G.RACE, me = R.me; R.dbgCam = [me.x + 30, me.y + 45, me.z + 30, me.x, me.y, me.z, 55]; })()"); frames(pg, 3); pg.screenshot(path=str(OUT / "05_five_stars_top.png")); pg.evaluate("window.__G.RACE.dbgCam = null")
    # 4б. ПИТ: патрульная бьёт в заднее левое крыло едущей Жиги - Жигу разворачивает; таран полиции - не нарушение Жиги
    res['pit'] = pg.evaluate("""(() => { const G = window.__G, R = G.RACE, me = R.me, C = R.city, u = C.units.find((c) => c.wreck <= 0); if (!u) return null;
      const fx = -Math.sin(me.a), fz = -Math.cos(me.a), rx = Math.cos(me.a), rz = -Math.sin(me.a); u.calm = false;
      me.vx = fx * 18; me.vz = fz * 18; me.spin = 0; me.pitT = -9; me.air = false; me.fly = 0;
      u.x = me.x - fx * 1.9 - rx * 1.6; u.z = me.z - fz * 1.9 - rz * 1.6; u.y = me.y; u.a = me.a; u.vx = fx * 18 + rx * 15; u.vz = fz * 18 + rz * 15; u.wreck = 0;
      C.W.heat = 1.2; C.W.stars = 1; C.W.state = 'pursuit'; C.offT = {}; R.ramCd = 0; const e0 = (R.feedLog || []).length; R.carContact();
      return { spin: +me.spin.toFixed(2), dir: me.spinDir, heat: +C.W.heat.toFixed(2), ramIsOffense: C.W.heat > 1.25 }; })()""")
    print('pit', res['pit'], flush=True)
    # 5. ушёл: переносим Жигу далеко и прячем (стоит во дворе) - поиск, уход, премия
    res['evade'] = pg.evaluate("""(async () => { const G = window.__G, R = G.RACE, me = R.me, C = R.city, dt = 1 / 30; G.renderer.render = function () {};
      C.W.heat = 2.3; C.W.stars = 2; C.W.state = 'pursuit';
      // точка в 700 м от полиции, где никого нет
      const s = G.RW.spots[(R.pkPtr + 200) % G.RW.spots.length]; me.x = s[0]; me.z = s[1]; me.y = s[2] || 0; me.vx = me.vz = 0; me.air = false; R.camPos = null;
      C.units.forEach((u) => { if (Math.hypot(u.x - me.x, u.z - me.z) < 300) { u.x += 600; u.z += 600; } });
      const inp0 = R.input; R.input = () => ({ gas: 0, brake: 1, steer: 0 }); let t = 0, st = []; const e0 = R.earn || 0;
      for (let i = 0; i < 70 / dt && C.W.state !== 'calm'; i++) { R.ar = 0; R.tick(dt); t += dt; if (i % 30 === 0) st.push(C.W.state[0] + Math.round(C.W.ev * 100)); }
      R.input = inp0; return { t: +t.toFixed(1), state: C.W.state, evaded: C.W.evaded, money: Math.round((R.earn || 0) - e0), trace: st.slice(0, 30).join(' ') }; })()""")
    print('evade', json.dumps(res['evade'], ensure_ascii=False), flush=True)
    frames(pg); pg.screenshot(path=str(OUT / "06_after_evade.png"))
    # 6. мойка: две звезды - минус звезда и перекраска
    res['wash'] = pg.evaluate("""(() => { const G = window.__G, R = G.RACE, me = R.me, C = R.city, W0 = R.wash[0]; C.W.heat = 2.3; C.W.stars = 2; C.W.state = 'pursuit';
      const p0 = me.M.paint; me.x = W0.x; me.z = W0.z; me.vx = me.vz = 0; W0.cd = 0; for (let i = 0; i < 6; i++) R.tick(1 / 30);
      return { stars: C.W.stars, state: C.W.state, paint0: p0 || 'вишнёвая', paint: me.M.paint }; })()""")
    frames(pg); pg.screenshot(path=str(OUT / "07_wash.png"))
    # 7. задержание: стоим, полиция рядом
    res['bust'] = pg.evaluate("""(async () => { const G = window.__G, R = G.RACE, me = R.me, C = R.city, dt = 1 / 30; C.W.heat = 2.5; C.W.stars = 2; C.W.state = 'pursuit';
      C.units.forEach((u, i) => { u.x = me.x + 4 + i * 2; u.z = me.z + 3; u.vx = u.vz = 0; u.calm = false; });
      const inp0 = R.input; R.input = () => ({ gas: 0, brake: 1, steer: 0 }); let t = 0;
      for (let i = 0; i < 40 / dt && !R.ended; i++) { R.tick(dt); t += dt; C.units.forEach((u) => { if (Math.hypot(u.x - me.x, u.z - me.z) > 6) { u.x = me.x + 4; u.z = me.z + 3; } }); }
      R.input = inp0; return { t: +t.toFixed(1), ended: R.ended, ar: R.ar }; })()""")
    pg.evaluate("window.__G.Game.hold = false"); pg.wait_for_timeout(2800)
    pg.screenshot(path=str(OUT / "08_busted.png"))
    res['bustRes'] = pg.evaluate("(() => { const r = window.__G.RACE.lastRes; return r && { busted: r.busted, earn: r.cityEarn, fine: r.fine, pay: r.cityPay, title: document.getElementById('vsTitle').textContent, rap: Array.from(document.querySelectorAll('#vsRec .ln')).map(e => e.innerText.replace(/\\s+/g, ' ')), again: document.getElementById('vsAgain').innerText.replace(/\\s+/g, ' ') }; })()")
    # 8. ещё смена -> сдать смену в паузе
    pg.evaluate("document.getElementById('vsAgain').click()"); pg.wait_for_function(LIVE, timeout=60000)
    pg.evaluate("window.__G.RACE.earn = 1234"); pg.evaluate("window.__G.pauseOpen()"); pg.wait_for_timeout(400)
    pg.screenshot(path=str(OUT / "09_pause.png"))
    res['pauseBtn'] = pg.evaluate("document.getElementById('pQuit').textContent")
    pg.evaluate("document.getElementById('pQuit').click()"); pg.wait_for_timeout(2800)
    pg.screenshot(path=str(OUT / "10_shift.png"))
    res['shiftRes'] = pg.evaluate("(() => { const r = window.__G.RACE.lastRes; return r && { busted: r.busted, pay: r.cityPay, title: document.getElementById('vsTitle').textContent, money: document.getElementById('resMoney').textContent }; })()")
    # 9. погоня с ботом из меню работает как раньше
    pg.evaluate("document.getElementById('vsMenu').click()"); pg.wait_for_timeout(600)
    pg.evaluate("document.getElementById('chaseBtn').click()"); pg.wait_for_function(LIVE, timeout=60000)
    res['chase'] = pg.evaluate("(() => { const R = window.__G.RACE; return { mode: R.mode, city: !!R.city, cops: R.cops.length, plate: document.getElementById('hPlate').innerText.replace(/\\s+/g, ' ') }; })()")
    res['errors'] = errs[:12]
    b.close()
(OUT / "res.json").write_text(json.dumps(res, ensure_ascii=False, indent=1))
print(json.dumps(res, ensure_ascii=False, indent=1))
