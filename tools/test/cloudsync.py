"""Этап 7.1: прогресс в облаке Telegram в браузерах - два «устройства» (отдельные профили браузера) и одно облако-заглушка.

python3 -I tools/test/cloudsync.py next/index.html /tmp/cloud
ПК: заработал деньги, купил Газель, ник - ушло в облако. Новый телефон (пустой): при старте взял всё из облака, в меню те же деньги.
Телефон: заработал ещё - ПК при следующем запуске берёт прогресс с телефона. Вне Telegram (нет облака) - всё как раньше.
"""
import functools, http.server, json, socketserver, sys, threading, time
from pathlib import Path
from playwright.sync_api import sync_playwright

SRC = Path(sys.argv[1]).resolve(); OUT = Path(sys.argv[2]).resolve(); OUT.mkdir(parents=True, exist_ok=True)
ROOT = Path(__file__).resolve().parents[2]
GL = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.TCPServer(("127.0.0.1", 0), functools.partial(Q, directory=str(ROOT)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f"http://127.0.0.1:{srv.server_address[1]}/{SRC.relative_to(ROOT)}#debug&q=low"
MOCK = """(() => { window.__cloudData = window.__cloudData || {}; const D = () => window.__cloudData, later = (f) => setTimeout(f, 30);
  window.__cloudMock = {
    setItem(k, v, cb) { later(() => { if (!/^[A-Za-z0-9_-]{1,128}$/.test(k) || typeof v !== 'string' || v.length > 4096) return cb && cb('BAD_REQUEST'); D()[k] = v; cb && cb(null, true); }); },
    getItem(k, cb) { later(() => cb(null, D()[k] === undefined ? '' : D()[k])); },
    getItems(ks, cb) { later(() => { const o = {}; ks.forEach((k) => { o[k] = D()[k] === undefined ? '' : D()[k]; }); cb(null, o); }); },
    removeItems(ks, cb) { later(() => { ks.forEach((k) => delete D()[k]); cb && cb(null, true); }); } };
  try { localStorage.setItem('gegich_onb', '1'); } catch (e) {} })();"""
ERRS = []; RES = {}


def device(b, name, cloud=None, mock=True):
    ctx = b.new_context(viewport={"width": 915, "height": 412})
    ctx.route("**/*", lambda r: r.continue_() if r.request.url.startswith(("http://127.0.0.1", "blob:", "data:")) else r.abort())
    if mock: ctx.add_init_script(MOCK)
    if cloud is not None: ctx.add_init_script("window.__cloudData = %s;" % json.dumps(cloud))
    pg = ctx.new_page(); pg.on("pageerror", lambda e: ERRS.append(name + ': ' + str(e)))
    pg.goto(URL, wait_until="load"); pg.wait_for_function("document.getElementById('loading').classList.contains('hidden')", timeout=180000)
    return pg


def state(pg): return pg.evaluate("""(() => { const G = window.__G, P = G.PROFILE.PROF; return { money: P.money, xp: P.xp, own: (P.gar && P.gar.own || []).join(','), nick: localStorage.getItem('gegich_nick'),
  cloud: G.CLOUD.state, pulls: G.CLOUD.pulls, pushes: G.CLOUD.pushes, menuMoney: (document.querySelector('#menu .cash, #mMoney, .money') || {}).textContent || '', set: document.getElementById('setCloud').textContent }; })()""")


def wait(pg, cond, s=15):
    t = time.time()
    while time.time() - t < s:
        if pg.evaluate(cond): return round(time.time() - t, 1)
        pg.wait_for_timeout(250)
    return None


try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=GL)
        # ПК: прогресс есть, облако пустое
        pc = device(b, 'ПК')
        wait(pc, "window.__G.CLOUD.state === 'ok'")
        pc.evaluate("""(() => { const G = window.__G, P = G.PROFILE.PROF; P.money = 48250; P.xp = 3100; P.gar.own = ['zhiga', 'gazel']; P.gar.cur = 'gazel'; G.PROFILE.save(); localStorage.setItem('gegich_nick', 'Илья 😎'); localStorage.setItem('gegich_race', '{"gW":3}'); })()""")
        pc.evaluate("window.__G.cloudTick(true)"); t1 = wait(pc, "window.__G.CLOUD.pushes >= 1 && !window.__G.CLOUD.busy")
        RES['pc'] = state(pc); cloud1 = pc.evaluate("window.__cloudData")
        # новый телефон: пустой, облако с ПК
        ph = device(b, 'телефон', cloud1)
        t2 = wait(ph, "window.__G.CLOUD.pulls >= 1"); ph.wait_for_timeout(500)
        RES['phone_after_pull'] = state(ph); ph.screenshot(path=str(OUT / 'phone_menu.png'))
        ph.evaluate("document.getElementById('setBtn').click()"); ph.wait_for_timeout(600); ph.screenshot(path=str(OUT / 'phone_settings.png'))
        ph.set_viewport_size({'width': 412, 'height': 915}); ph.wait_for_timeout(600); ph.screenshot(path=str(OUT / 'phone_settings_port.png')); ph.set_viewport_size({'width': 915, 'height': 412})
        ph.evaluate("document.getElementById('setBack').click()"); ph.wait_for_timeout(300)
        # телефон: заработал ещё
        ph.evaluate("""(() => { const G = window.__G; G.PROFILE.PROF.money += 1000; G.PROFILE.PROF.xp += 200; G.PROFILE.save(); })()""")
        ph.wait_for_timeout(300); ph.evaluate("window.__G.cloudTick(true)"); wait(ph, "window.__G.CLOUD.pushes >= 1 && !window.__G.CLOUD.busy")
        cloud2 = ph.evaluate("window.__cloudData")
        # ПК: следующий запуск - облако с телефона
        pc.context.add_init_script("window.__cloudData = %s;" % json.dumps(cloud2))
        pc.reload(wait_until="load"); pc.wait_for_function("document.getElementById('loading').classList.contains('hidden')", timeout=180000)
        t3 = wait(pc, "window.__G.CLOUD.pulls >= 1"); pc.wait_for_timeout(500)
        RES['pc_after_phone'] = state(pc)
        # вне Telegram: облака нет
        web = device(b, 'браузер', mock=False); web.wait_for_timeout(1500)
        RES['no_telegram'] = state(web)
        b.close()
finally:
    srv.shutdown()
RES['times'] = {'push_s': t1, 'phone_pull_s': t2, 'pc_pull_s': t3}
P, F, C, W = RES['pc'], RES['phone_after_pull'], RES['pc_after_phone'], RES['no_telegram']
chk = {
    'ПК отправил прогресс в облако': P['pushes'] >= 1 and P['cloud'] == 'ok',
    'новый телефон взял из облака деньги, опыт, гараж, ник': t2 is not None and F['money'] == 48250 and F['xp'] == 3100 and F['own'] == 'zhiga,gazel' and F['nick'] == 'Илья 😎',
    'в настройках - «сохраняется в облаке Telegram»': 'облаке Telegram' in F['set'],
    'поиграл на телефоне - ПК при запуске взял прогресс с телефона': t3 is not None and C['money'] == 49250 and C['xp'] == 3300,
    'вне Telegram облака нет, всё как раньше': W['cloud'] == 'off' and 'этом устройстве' in W['set'],
    'без ошибок на страницах': not ERRS,
}
RES['errors'] = ERRS[:5]; RES['checks'] = chk; RES['ok'] = all(chk.values())
(OUT / 'cloud.json').write_text(json.dumps(RES, ensure_ascii=False, indent=1))
print(json.dumps(RES, ensure_ascii=False)[:1500])
for k, v in chk.items(): print(('  ok ' if v else 'FAIL ') + k)
print('OK' if RES['ok'] else 'ПРОВАЛ'); sys.exit(0 if RES['ok'] else 1)
