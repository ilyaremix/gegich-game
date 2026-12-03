"""Гараж (этап 5.3): вызовы отрисовки фона, покупка машин, прокачка, внешний вид, образы Гегича, смена на купленной машине.

python3 -I tools/test/garage.py next/index.html /tmp/gar [high|medium|low] [webkit] [calls]
  calls - только замер вызовов отрисовки в меню и гараже (годится и для старой сборки)
"""
import functools, http.server, json, socketserver, sys, threading, time
from pathlib import Path
from playwright.sync_api import sync_playwright

SRC = Path(sys.argv[1]).resolve(); OUT = Path(sys.argv[2]).resolve(); OUT.mkdir(parents=True, exist_ok=True)
Q = sys.argv[3] if len(sys.argv) > 3 else 'high'
WK = 'webkit' in sys.argv[4:]
ONLY_CALLS = 'calls' in sys.argv[4:]
PORT = 'port' in sys.argv[4:]  # телефон вертикально
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.TCPServer(("127.0.0.1", 0), functools.partial(H, directory=str(SRC.parent)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
url = f"http://127.0.0.1:{srv.server_address[1]}/{SRC.name}#debug&q={Q}"
GL = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]
errors, fails = [], []

def ok(cond, msg):
    print(('  ok   ' if cond else '  FAIL ') + msg)
    if not cond: fails.append(msg)

def calls(pg, n=6):
    # кадры рисует тест: цикл остановлен (hold), рисуем n кадров и берём последний счётчик
    return pg.evaluate("""(n) => { const G = __G; let c = 0; for (let i = 0; i < n; i++) { G.Game.hold = true; if (G.RACE.active) G.RACE.tick(1/60); else G.Game.tick(1/60); c = G.renderer.info.render.calls; } G.Game.hold = false; return c; }""", n)

with sync_playwright() as p:
    b = (p.webkit.launch() if WK else p.chromium.launch(executable_path='/usr/bin/google-chrome', args=GL))
    ctx = b.new_context(viewport={"width": 412, "height": 915} if PORT else {"width": 915, "height": 412}, device_scale_factor=2, is_mobile=not WK, has_touch=True)
    ctx.route("**/*", lambda r: r.continue_() if r.request.url.startswith(("http://127.0.0.1", "blob:", "data:")) else r.abort())
    pg = ctx.new_page()
    pg.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    pg.on("pageerror", lambda e: errors.append("PAGEERROR " + str(e)))
    pg.goto(url, wait_until="load", timeout=120000)
    pg.wait_for_function("document.getElementById('loading').classList.contains('hidden')", timeout=120000)
    pg.wait_for_timeout(1200)
    cm = calls(pg)
    pg.evaluate("document.getElementById('garageBtn').click()"); pg.wait_for_timeout(1500)
    cg = calls(pg)
    print(f"вызовов отрисовки ({Q}): меню {cm}, гараж {cg}")
    pg.screenshot(path=str(OUT / f"garage_{Q}{'_port' if PORT else ''}.jpg"), type="jpeg", quality=82)
    res = {"menu": cm, "garage": cg}
    if not ONLY_CALLS:
        J = lambda js: pg.evaluate(js)
        click = lambda sel: pg.evaluate(f"document.querySelector('{sel}').click()")
        # деньги на тест; покупка Газели в два нажатия
        J("__G.PROFILE.PROF.money = 200000; __G.PROFILE.save()")
        click('.gtag[data-car="gazel"]'); pg.wait_for_timeout(300)
        ok(J("!!document.querySelector('[data-act=ask]')"), 'у Газели кнопка КУПИТЬ')
        click('[data-act=ask]'); pg.wait_for_timeout(200)
        ok(J("!!document.querySelector('[data-act=buy]')"), 'второе нажатие - ТОЧНО?')
        click('[data-act=buy]'); pg.wait_for_timeout(500)
        g = J("({ cur: __G.PROFILE.PROF.gar.cur, own: __G.PROFILE.PROF.gar.own, money: __G.PROFILE.PROF.money })")
        ok(g['cur'] == 'gazel' and 'gazel' in g['own'] and g['money'] == 200000 - 18000, f"купил Газель: {g}")
        ok(J("__G.GAR3D.cur && __G.GAR3D.cur.type === 'gazel'"), 'на круге - Газель')
        # прокачка мотора у Газели
        click('#garage .tabs button[data-tab="up"]'); pg.wait_for_timeout(200)
        m0 = J("__G.PROFILE.PROF.money"); click('[data-up="eng"]'); pg.wait_for_timeout(200)
        ok(J("__G.PROFILE.PROF.gar.up.gazel && __G.PROFILE.PROF.gar.up.gazel.eng === 1"), 'мотор 1 на Газели')
        ok(J("__G.PROFILE.PROF.money") < m0, 'деньги списаны за мотор')
        pg.screenshot(path=str(OUT / f"upgrade_{Q}.jpg"), type="jpeg", quality=80)
        # Жига: золото, хром, пламя, ёлка
        click('.gtag[data-car="zhiga"]'); pg.wait_for_timeout(300)
        click('#garage .tabs button[data-tab="car"]'); pg.wait_for_timeout(100)
        click('[data-act=sel]'); pg.wait_for_timeout(200)
        click('#garage .tabs button[data-tab="look"]'); pg.wait_for_timeout(200)
        for k, i in [('p', 'gold'), ('r', 'chrome'), ('s', 'flame'), ('k', 'tree')]:
            click(f'[data-k="{k}"][data-i="{i}"]'); pg.wait_for_timeout(250)
        c = J("__G.PROFILE.PROF.gar.cos.zhiga")
        ok(c == {'p': 'gold', 'r': 'chrome', 's': 'flame', 'k': 'tree'}, f'вид Жиги: {c}')
        ok(J("__G.GAR3D.key.indexOf('gold') > 0 && __G.GAR3D.key.indexOf('tree') > 0"), 'модель на круге перестроена: ' + J("__G.GAR3D.key"))
        pg.wait_for_timeout(700)
        cz = calls(pg); print('  вызовов в гараже с тюнингованной Жигой:', cz)
        pg.screenshot(path=str(OUT / f"look_{Q}.jpg"), type="jpeg", quality=82)
        # образ Гегича
        click('#garage .tabs button[data-tab="geg"]'); pg.wait_for_timeout(200)
        click('[data-k="o"][data-i="courier"]'); pg.wait_for_timeout(300)
        ok(J("__G.PROFILE.PROF.gar.look") == 'courier', 'образ курьера')
        ok(J("!__G.GAR3D.hero || __G.GAR3D.hero.mat.userData.uTop.value.w === 1"), 'куртка перекрашена')
        pg.wait_for_timeout(500)
        pg.screenshot(path=str(OUT / f"outfit_{Q}.jpg"), type="jpeg", quality=82)
        # нехватка денег: спорткар при 0 ₽
        J("__G.PROFILE.PROF.money = 0"); click('#garage .tabs button[data-tab="car"]'); click('.gtag[data-car="sport"]'); pg.wait_for_timeout(200)
        click('[data-act=ask]'); pg.wait_for_timeout(200)
        ok('не хватает' in J("document.querySelector('.gar-msg').textContent"), 'спорткар: не хватает денег')
        ok(J("__G.PROFILE.PROF.gar.own.indexOf('sport')") < 0, 'спорткар не куплен')
        click('#garage .tabs button[data-tab="car"]'); click('.gtag[data-car="nine"]'); J("__G.PROFILE.PROF.money = 9500"); pg.wait_for_timeout(200); click('[data-act=ask]')
        pg.screenshot(path=str(OUT / f"buy_ask_{Q}.jpg"), type="jpeg", quality=80)
        # Газель в «Свободный город»: два заказа сразу
        J("__G.PROFILE.PROF.gar.cur = 'gazel'; __G.PROFILE.PROF.money = 50000")
        click('#garBack'); pg.wait_for_timeout(300)
        J("__G.raceCity()"); pg.wait_for_function("__G.RACE.active && !__G.RACE.frozen", timeout=60000)
        r = J("(() => { const R = __G.RACE; return { car: R.geg.carId, type: R.geg.M.type, slots: R.slots, extra: R.extra.length, max: R.geg.spec0.max, base: __G.VSPEC.gazel.max, bx: R.beaconX[0].visible } })()")
        ok(r['car'] == 'gazel' and r['type'] == 'gazel', f'в городе на Газели: {r}')
        ok(r['slots'] == 2 and r['extra'] == 1 and r['bx'], 'у Газели второй заказ и оранжевый маяк')
        ok(r['max'] > r['base'], 'мотор 1 прибавил скорости')
        pg.wait_for_timeout(600)
        pg.screenshot(path=str(OUT / f"city_gazel_{Q}.jpg"), type="jpeg", quality=82)
        # доставка доп. заказа: ставим Газель к его точке
        d = J("""(() => { const R = __G.RACE, g = R.geg, e = R.extra[0], s = R.spotOf(e.ptr), pk0 = R.pk, pay0 = R.ordPay, ptr0 = e.ptr;
          g.x = s[0]; g.z = s[1]; g.y = s[2] || g.y; g.vx = g.vz = 0; for (let i = 0; i < 4; i++) R.rules(0.016);
          return { pk: R.pk - pk0, paid: R.ordPay - pay0, extra: R.extra.length, newPtr: R.extra[0] && R.extra[0].ptr !== ptr0, main: R.pkSpot()[0] !== s[0] }; })()""")
        ok(d['pk'] == 1 and d['paid'] > 0 and d['extra'] == 1 and d['newPtr'], f'доп. заказ доставлен и выдан новый: {d}')
        cc = calls(pg); print('  вызовов в городе на Газели:', cc)
        J("__G.RACE.end('gegich', 'shift', true)") if J("typeof __G.RACE.end") == 'function' else None
        pg.wait_for_timeout(800)
        pg.screenshot(path=str(OUT / f"city_result_{Q}.jpg"), type="jpeg", quality=80)
        res = J("__G.RACE.lastRes && { car: __G.RACE.lastRes.car, pk: __G.RACE.lastRes.pk }")
        ok(res and res['car'] == 'gazel', f'в итоге смены - Газель: {res}')
        res_d = {"menu": cm, "garage": cg, "garage_tuned": cz, "city_gazel": cc}
        (OUT / f"calls_{Q}.json").write_text(json.dumps(res_d))
    if ONLY_CALLS: (OUT / f"calls_{Q}.json").write_text(json.dumps(res))
    b.close()
print('ошибки консоли:', errors[:8] if errors else 'нет')
if fails: print('ПРОВАЛЕНО:', len(fails)); sys.exit(1)
