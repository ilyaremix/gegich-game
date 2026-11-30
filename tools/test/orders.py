"""Заказы и шкала стиля в игре (этап 5.1): бот за рулём Жиги развозит заказы - оплата, чаевые, условия, трюки,
множитель, нитро от стиля; скриншоты карточки заказа (все условия), шкалы стиля и итога.

python3 -I tools/test/orders.py next/index.html /tmp/orders [high|low] [webkit]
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

INIT = """(() => { let s = 77777; Math.random = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })();"""
DRIVE = """(async (SEC) => { const G = window.__G, R = G.RACE, me = R.me, dt = 1 / 30, real = G.renderer.render;
  G.Game.hold = true; R.frozen = false; G.renderer.render = function () {}; G.PREF.cine = false;
  const inp0 = R.input; R.input = function () { return R.aiInput(me, dt); }; R.tasks = []; R.taskQ = []; // задания не закончат гонку раньше
  const en = R.end; R.end = function (w, why) { R._endTry = why; }; // и разбитая Жига тоже - прогон про заказы
  const evs = {}, add0 = R.sty.add.bind(R.sty), hold0 = R.sty.hold.bind(R.sty);
  R.sty.add = function (k, p) { evs[k] = (evs[k] || 0) + 1; return add0(k, p); };
  const pays = []; const N0 = R.pk;
  let nit = 0, n = 0;
  for (let i = 0; i < SEC / dt; i++) { R.ar = 0; const pk = R.pk, e0 = R.earn || 0; R.tick(dt); n++; if (R.pk > pk) pays.push(Math.round((R.earn || 0) - e0)); if (R.ended || R.pk >= 6) break; nit = Math.max(nit, me.nitro); }
  G.renderer.render = real; R.end = en; R.input = inp0; me.vx = me.vz = 0;
  return { endTry: R._endTry || '', sec: +(n * dt).toFixed(0), pk: R.pk - N0, pays: pays, ordPay: R.ordPay, tips: R.ordTips, late: R.ordLate, broke: R.ordBroke, style: R.sty.total, best: R.sty.best, mult: R.sty.mult, evs: evs, n: R.sty.n, lostSum: R.sty.lostSum };
})"""

def frame(pg, n=5):
    pg.evaluate("(n) => { const G = window.__G; for (let i = 0; i < n; i++) G.RACE.tick(1 / 30); }", n)

res = {}
with sync_playwright() as p:
    if WK:
        b = p.webkit.launch(); ctx = b.new_context(viewport={"width": 915, "height": 412}, device_scale_factor=2, has_touch=True)
    else:
        b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=GL); ctx = b.new_context(viewport={"width": 915, "height": 412}, device_scale_factor=2, is_mobile=True, has_touch=True)
    errs = []
    pg = ctx.new_page(); pg.add_init_script(INIT); pg.on("pageerror", lambda e: errs.append(str(e))); pg.on("console", lambda m: errs.append(m.text) if m.type == "error" and "404" not in m.text else None)
    pg.goto(f"http://127.0.0.1:{srv.server_address[1]}/{SRC.name}#debug&q={Q}", wait_until="load", timeout=180000)
    pg.wait_for_function("document.getElementById('loading').classList.contains('hidden')", timeout=240000)
    pg.evaluate("window.__G.raceCountdown(4242, 'gegich', true)"); pg.wait_for_timeout(4800)
    pg.evaluate("window.__G.Game.hold = true"); frame(pg, 3)
    pg.screenshot(path=str(OUT / "01_order_start.png"))
    o = pg.evaluate("(() => { const o = window.__G.RACE.ord; return o && { who: o.who, phrase: o.phrase, addr: o.addr, cond: o.cond, item: o.item, T: o.T, base: o.base, d0: Math.round(o.d0) }; })()")
    res['first'] = o
    # все условия на карточке: подменяем условие текущего заказа
    for cond in ['fragile', 'notail', 'hot', 'style', '']:
        pg.evaluate("(c) => { const R = window.__G.RACE, o = R.ord; o.cond = c; o.item = c === 'fragile' ? 'торт «Ленинградский»' : ''; if (c === 'fragile') o.hits = 1; }", cond)
        frame(pg); pg.locator('#hCard').screenshot(path=str(OUT / f"02_card_{cond or 'none'}.png"))
    pg.evaluate("(() => { const o = window.__G.RACE.ord; o.cond = ''; o.hits = 0; })()")
    # езда ботом: заказы, оплата, трюки
    res['drive'] = pg.evaluate(DRIVE + "(75)"); print(json.dumps(res['drive'], ensure_ascii=False), flush=True)
    st = pg.evaluate("(() => { const R = window.__G.RACE; return { ended: R.ended, foot: !!R.me.foot, hud: document.getElementById('rHud').className, body: document.body.className }; })()"); print(st, flush=True)
    frame(pg)
    pg.screenshot(path=str(OUT / "03_after_drive.png"))
    # шкала стиля: ручные трюки, цепочка, банк, деления
    res['meter'] = pg.evaluate("""(() => { const G = window.__G, R = G.RACE, S = R.sty, me = R.me; const n0 = me.nitro = 0.1;
      ['near', 'near', 'between', 'jump', 'smash', 'smash'].forEach((k) => G.playEvent ? G.playEvent(R, k) : S.add(k));
      return { chain: S.chain, combo: S.combo, nitroUp: +(me.nitro - n0).toFixed(3) }; })()""")
    frame(pg); pg.locator('#hStyle').screenshot(path=str(OUT / "04_style_chain.png")); pg.screenshot(path=str(OUT / "05_style_hud.png"))
    pg.evaluate("(() => { const R = window.__G.RACE; for (let i = 0; i < 100; i++) R.tick(1 / 30); })()")
    res['banked'] = pg.evaluate("(() => { const S = window.__G.RACE.sty; return { total: S.total, lv: +S.lv.toFixed(2), mult: S.mult, chain: S.chain }; })()")
    frame(pg); pg.locator('#hStyle').screenshot(path=str(OUT / "06_style_banked.png"))
    # впритирку: патрульная проходит встречным курсом в 2,3 м от борта; между двумя патрульными
    res['near'] = pg.evaluate("""(() => { const R = window.__G.RACE, me = R.me, c = R.cops[0], dt = 1 / 30; c.bot = false; R.sty.reset();
      me.a = 0; me.x = me.x; const x0 = me.x, z0 = me.z; let got = '';
      const fx = -Math.sin(me.a), fz = -Math.cos(me.a), rx = Math.cos(me.a), rz = -Math.sin(me.a);
      for (let i = 0; i < 45; i++) { const t = i * dt; me.vx = fx * 20; me.vz = fz * 20; me.vF = 20; me.x = x0 + fx * 20 * t; me.z = z0 + fz * 20 * t; me.air = false;
        c.x = x0 + fx * (24 - 15 * t) + rx * 2.3; c.z = z0 + fz * (24 - 15 * t) + rz * 2.3; c.vx = -fx * 15; c.vz = -fz * 15; c.y = me.y; c.wreck = 0;
        R.input = () => ({ gas: 0, brake: 0, steer: 0 }); const n0 = R.sty.n.nearcop || 0; R.step = R.step; R.sty.update(0); window.__G.RACE.tick && 0;
        // только проверка стиля, без физики: playTick смотрит на положения машин
        window.__G.playTick ? window.__G.playTick(R, dt) : 0; }
      const near = R.sty.n.nearcop || 0; R.sty.reset(); c.bot = true;
      // между патрульными: две машины поперёк дороги в 9 м друг от друга, Жига проезжает между
      const c2 = { role: 'guard', x: 0, z: 0, wreck: 0, vx: 0, vz: 0, y: me.y }; R.cops.push(c2); R.styPrev = null; R.btCd = 0;
      for (let i = 0; i < 30; i++) { const t = i * dt; me.x = x0 + fx * 20 * t; me.z = z0 + fz * 20 * t; c.x = x0 + fx * 10 + rx * 4.5; c.z = z0 + fz * 10 + rz * 4.5; c2.x = x0 + fx * 10 - rx * 4.5; c2.z = z0 + fz * 10 - rz * 4.5; window.__G.playTick(R, dt); }
      R.cops.pop(); const btw = R.sty.n.between || 0; me.vx = me.vz = 0; me.x = x0; me.z = z0;
      return { nearcop: near, between: btw }; })()""")
    # таймер: опоздание
    pg.evaluate("(() => { const R = window.__G.RACE, o = R.ord; o.t0 = R.t - o.T + 6; })()"); frame(pg); pg.locator('#hCard').screenshot(path=str(OUT / "07_card_lowtime.png"))
    pg.evaluate("(() => { const R = window.__G.RACE, o = R.ord; o.t0 = R.t - o.T - 3; })()"); frame(pg, 4); pg.locator('#hCard').screenshot(path=str(OUT / "08_card_late.png"))
    # хрупкое: удары
    res['fragile'] = pg.evaluate("""(() => { const R = window.__G.RACE, o = R.ord; o.cond = 'fragile'; o.item = 'аквариум'; o.hits = 0; o.hitT = -9;
      const me = R.me; R.crashFx(me, 14, me.x, me.z, 'wall'); R.t += 1; R.crashFx(me, 14, me.x, me.z, 'traffic'); R.t += 1; R.crashFx(me, 16, me.x, me.z, 'wall');
      return { hits: o.hits, chainAfterWall: R.sty.chain }; })()""")
    frame(pg); pg.locator('#hCard').screenshot(path=str(OUT / "09_card_broken.png"))
    # итог
    pg.evaluate("(() => { const R = window.__G.RACE; R.end('gegich', 'packages', true); })()")
    pg.evaluate("window.__G.Game.hold = false"); pg.wait_for_timeout(2600)
    pg.screenshot(path=str(OUT / "10_results.png"))
    res['result'] = pg.evaluate("(() => { const r = window.__G.RACE.lastRes; return r && { orderPay: r.orderPay, style: r.style, styleBest: r.styleBest, tips: r.tips, near: r.near, drifts: r.drifts }; })()")
    res['rap'] = pg.evaluate("Array.from(document.querySelectorAll('#vsRec .ln')).map(e => e.innerText.replace(/\\s+/g, ' '))")
    res['money'] = pg.evaluate("document.getElementById('resMoney').textContent")
    res['errors'] = errs[:10]
    b.close()
print(json.dumps(res, ensure_ascii=False, indent=1))
