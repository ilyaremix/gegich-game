"""«Город вместе» (этап 7.20): свободный город онлайн - два браузера через локальный MQTT-брокер.

python3 -I tools/test/coop.py next/index.html /tmp/coop [low|high] [old=.prod/index.html] [webkit]

Хост создаёт комнату, гость входит, хост выбирает ГОРОД ВМЕСТЕ и жмёт СТАРТ. Проверяем: у обоих «Свободный город»
онлайн, каждый на своей машине из гаража (у хоста такси, у гостя Газель с двумя заказами), машину друга видно в его
виде, расхождение мест, звёзды и погоня друга (над машиной, на рулетке), его полиция у меня («призраки»), события
лентой, задержание - отсидка и штраф, смена дальше; гость сдаёт смену - у хоста «сдал смену»; хост сдаёт - кнопка
новой смены, по ней оба снова в городе. old=... - гость на старой версии: режим недоступен.
"""
import functools, http.server, json, socketserver, subprocess, sys, threading, time
from pathlib import Path
from playwright.sync_api import sync_playwright

SRC = Path(sys.argv[1]).resolve(); OUT = Path(sys.argv[2]).resolve(); OUT.mkdir(parents=True, exist_ok=True)
Q = sys.argv[3] if len(sys.argv) > 3 and not sys.argv[3].startswith('old=') else 'low'
OLD = next((a[4:] for a in sys.argv[3:] if a.startswith('old=')), None)
WK = 'webkit' in sys.argv[3:]
HERE = Path(__file__).resolve().parent; ROOT = HERE.parent.parent
PORT = 18893
broker = subprocess.Popen(["node", str(HERE / "broker.mjs"), str(PORT)], stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
time.sleep(1.5)
class Hq(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
h = functools.partial(Hq, directory=str(ROOT))
srv = socketserver.TCPServer(("127.0.0.1", 0), h); threading.Thread(target=srv.serve_forever, daemon=True).start()
def url(src): return f"http://127.0.0.1:{srv.server_address[1]}/{Path(src).resolve().relative_to(ROOT)}#debug&q={Q}&broker=" + f"ws%3A%2F%2F127.0.0.1%3A{PORT}"
PROF = {
  'host': {"money": 5000, "xp": 3000, "gar": {"cur": "taxi", "own": ["zhiga", "taxi"], "up": {"taxi": {"eng": 2}}, "cos": {"taxi": {"p": "gold", "r": "chrome", "s": "flame", "k": "none"}}, "have": {"p": ["stock", "gold"], "r": ["stock", "chrome"], "s": ["none", "flame"], "k": ["none", "bag"], "o": ["classic", "courier"]}, "look": "courier"}},
  'guest': {"money": 5000, "xp": 3000, "gar": {"cur": "gazel", "own": ["zhiga", "gazel"], "up": {"gazel": {"eng": 3}}, "cos": {}, "have": {"p": ["stock"], "r": ["stock"], "s": ["none"], "k": ["none", "bag"], "o": ["classic"]}, "look": "classic"}},
}
ST = """(() => { const R = window.__G.RACE; if (!R.active) return null; const me = R.me, o = R.list.find(c => c.remote);
  return { coop: !!R.coop, mode: R.mode, n: R.list.filter(c => !c.unit).length, frozen: R.frozen, t: +R.t.toFixed(1), me: [me.x, me.z], car: me.carId, slots: R.slots || 1, geg: R.geg === me,
    key: me.M && me.M.key, other: o ? { x: o.x, z: o.z, car: o.carId, key: o.M && o.M.key, stars: o.stars || 0, cst: o.cst || 0, earn: o.earn || 0, nick: o.nick } : null,
    stars: R.city ? R.city.W.stars : -1, state: R.city ? R.city.W.state : '', units: R.city ? R.city.units.length : -1, phan: (R.phan || []).length, jail: +(R.jail || 0).toFixed(1), earn: Math.round(R.earn || 0),
    spanOn: !!window.__G.RW.spanOn, calls: window.__G.renderer.info.render.calls }; })()"""
TOASTS = "(() => { const R = window.__G.RACE; if (R._tw) return; R._tw = 1; window.__toasts = []; const t0 = R.toast.bind(R); R.toast = function (a, b, c) { window.__toasts.push(String(a)); return t0(a, b, c); }; })()"
res = {}; errs = []
try:
    with sync_playwright() as p:
        if WK: b = p.webkit.launch()
        else: b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
        pages = []
        for name, src in (("host", SRC), ("guest", OLD or SRC)):
            ctx = b.new_context(viewport={"width": 915, "height": 412})
            ctx.route("**/*", lambda r: r.continue_() if r.request.url.startswith(("http://127.0.0.1", "blob:", "data:")) else r.abort())
            ctx.add_init_script("try { if (!localStorage.getItem('gegich_t720')) { localStorage.setItem('gegich_t720', '1'); localStorage.setItem('gegich_onb', '1'); localStorage.setItem('gegich_profile', '%s'); } } catch (e) {}" % json.dumps(PROF[name]))
            pg = ctx.new_page(); pg.on("pageerror", lambda e, n=name: errs.append(n + ": " + str(e)))
            pg.on("console", lambda m, n=name: errs.append(n + " console: " + m.text) if m.type == "error" and "404" not in m.text and "ERR_" not in m.text else None)
            pg.goto(url(src), wait_until="load", timeout=180000); pages.append(pg)
        host, guest = pages
        for pg in pages: pg.wait_for_function("document.getElementById('loading').classList.contains('hidden')", timeout=240000)
        js = lambda pg, sel: pg.evaluate(f"document.querySelector('{sel}').click()")
        js(host, '#onlineBtn'); host.fill('#nickIn', 'Хост'); js(host, '#createBtn')
        host.wait_for_function("/^[A-Z0-9]{5}$/.test(document.getElementById('roomCode').textContent.trim())", timeout=30000)
        code = host.inner_text('#roomCode').strip()
        js(guest, '#onlineBtn'); guest.fill('#nickIn', 'Гость'); guest.fill('#codeIn', code); js(guest, '#joinBtn')
        host.wait_for_function("window.__G.NET.connected && window.__G.NET.roster.length >= 2", timeout=40000)
        guest.wait_for_function("window.__G.NET.inRoom && window.__G.NET.connected", timeout=40000)
        host.wait_for_timeout(2500)
        js(host, '#roomMode .ck[data-cm="1"]'); host.wait_for_timeout(2500)
        res['lobby'] = { 'host_coop': host.evaluate("window.__G.NET.coop"), 'ok': host.evaluate("(() => { const N = window.__G.NET; return N.roster.every(x => x.id === N.id || (N.caps[x.id] && N.caps[x.id].nv)); })()"),
            'note': host.inner_text('#roomModeNote'), 'status': host.inner_text('#lobbyStatus'), 'guest_coop': guest.evaluate("!!window.__G.NET.coop"), 'guest_status': guest.inner_text('#lobbyStatus') }
        print('lobby', json.dumps(res['lobby'], ensure_ascii=False), flush=True)
        host.screenshot(path=str(OUT / '00_lobby_host.png')); guest.screenshot(path=str(OUT / '00_lobby_guest.png'))
        if OLD:
            res['old_ok'] = not res['lobby']['host_coop'] and 'старая' in res['lobby']['note']
            raise SystemExit
        js(host, '#vsStart')
        for pg in pages: pg.wait_for_function("window.__G.RACE.active && !window.__G.RACE.frozen && window.__G.RACE.t > 0.5", timeout=90000)
        for pg in pages: pg.evaluate(TOASTS)
        host.wait_for_timeout(2500)
        res['start'] = [host.evaluate(ST), guest.evaluate(ST)]; print('start', json.dumps(res['start'], ensure_ascii=False), flush=True)
        host.screenshot(path=str(OUT / '01_start_host.png')); guest.screenshot(path=str(OUT / '01_start_guest.png'))
        for pg in pages: pg.keyboard.down("ArrowUp")
        host.wait_for_timeout(5000)
        for pg in pages: pg.keyboard.up("ArrowUp")
        host.wait_for_timeout(1500)
        sh, sg = host.evaluate(ST), guest.evaluate(ST)
        if sh['other'] and sg['other']:
            res['sync_m'] = [round(((sh['me'][0] - sg['other']['x']) ** 2 + (sh['me'][1] - sg['other']['z']) ** 2) ** 0.5, 2), round(((sg['me'][0] - sh['other']['x']) ** 2 + (sg['me'][1] - sh['other']['z']) ** 2) ** 0.5, 2)]
        res['drive'] = [sh, sg]; print('drive', res.get('sync_m'), flush=True)
        # погоня у хоста: 3 звезды - гость видит звёзды, событие и полицию хоста
        host.evaluate("(() => { const R = window.__G.RACE, W = R.city.W; W.offense('spotted', true, R.me.x, R.me.z); R.earn = 1000; window.__hold = setInterval(() => { if (!R.active || R.jail > 0) return; W.heat = 3.2; W.stars = 3; W.state = 'pursuit'; W.lostT = 0; W.ev = 0; W.lx = R.me.x; W.lz = R.me.z; }, 300); })()")
        try: guest.wait_for_function("(window.__G.RACE.phan || []).length > 0", timeout=30000)
        except Exception: pass
        host.wait_for_timeout(1500)
        res['chase'] = [host.evaluate(ST), guest.evaluate(ST)]; res['guest_toasts1'] = guest.evaluate("window.__toasts.slice()")
        print('chase', json.dumps(res['chase'], ensure_ascii=False), res['guest_toasts1'], flush=True)
        guest.evaluate("(() => { const R = window.__G.RACE, ph = R.phan[0]; if (ph) R.dbgCam = [R.me.x + 6, R.me.y + 5, R.me.z + 6, ph.x, ph.y + 1, ph.z, 60]; })()")
        guest.wait_for_timeout(600); guest.screenshot(path=str(OUT / '02_guest_sees_host_police.png'))
        guest.evaluate("(() => { const R = window.__G.RACE, o = R.list.find(c => c.remote); if (o) R.dbgCam = [o.x + 7, o.y + 4, o.z + 7, o.x, o.y + 1.2, o.z, 55]; })()")
        guest.wait_for_timeout(600); guest.screenshot(path=str(OUT / '03_guest_sees_host_car.png'))
        guest.evaluate("window.__G.RACE.dbgCam = null")
        # цена кадра: машины друга и его полиция видны / скрыты (тот же кадр, цикл стоит)
        res['cost'] = guest.evaluate("(() => { const G = window.__G, R = G.RACE; G.Game.hold = true; const o = R.list.find(c => c.remote); if (o) { R.me.x = o.x + 9; R.me.z = o.z + 9; }"
            " const m = (off) => { R.dbgNoPal = off; const n = []; for (let i = 0; i < 5; i++) { R.tick(1 / 30); n.push(G.renderer.info.render.calls); } return Math.max(...n.slice(2)); };"
            " const r = { on: m(false), off: m(true), phan: R.phan.length }; R.dbgNoPal = false; G.Game.hold = false; return r; })()")
        print('cost', res['cost'], flush=True)
        host.screenshot(path=str(OUT / '04_host_chase.png'))
        # задержание хоста: отсидка, штраф, розыск снят, смена дальше
        host.evaluate("clearInterval(window.__hold); window.__G.RACE.ar = 2")
        host.wait_for_function("window.__G.RACE.jail > 0", timeout=60000); res['jail'] = host.evaluate(ST)
        host.wait_for_function("!(window.__G.RACE.jail > 0)", timeout=150000); host.wait_for_timeout(500); res['free'] = host.evaluate(ST); res['host_toasts'] = host.evaluate("window.__toasts.slice(-8)")
        res['guest_toasts2'] = guest.evaluate("window.__toasts.slice(-6)")
        print('jail', res['jail'], 'free', res['free'], res['host_toasts'], res['guest_toasts2'], flush=True)
        # гость сдаёт смену
        guest.evaluate("window.__G.RACE.end('gegich', 'shift', true)")
        guest.wait_for_timeout(4000)
        res['guest_res'] = guest.evaluate("({ screen: window.__G.Game.screen, verdict: document.getElementById('vsOver').innerText.slice(0, 400), wait: document.getElementById('vsWait').textContent, waitShown: !document.getElementById('vsWait').classList.contains('hidden'), again: !document.getElementById('vsAgain').classList.contains('hidden') })")
        res['host_after_guest'] = host.evaluate("(() => { const R = window.__G.RACE; return { n: R.list.length, off: Object.keys(R.offRes || {}).length, active: R.active, ended: R.ended }; })()")
        guest.screenshot(path=str(OUT / '05_guest_results.png'))
        print('guest_res', json.dumps(res['guest_res'], ensure_ascii=False), res['host_after_guest'], flush=True)
        host.evaluate("window.__G.RACE.end('gegich', 'shift', true)")
        host.wait_for_timeout(4000)
        res['host_res'] = host.evaluate("({ screen: window.__G.Game.screen, again: !document.getElementById('vsAgain').classList.contains('hidden'), againTxt: document.getElementById('vsAgain').innerText, players: document.getElementById('resPlayers').innerText })")
        host.screenshot(path=str(OUT / '06_host_results.png'))
        print('host_res', json.dumps(res['host_res'], ensure_ascii=False), flush=True)
        js(host, '#vsAgain')
        for pg in pages: pg.wait_for_function("window.__G.RACE.active && window.__G.RACE.coop && !window.__G.RACE.ended && window.__G.RACE.t > 0.3 && !window.__G.RACE.frozen", timeout=90000)
        res['again'] = [host.evaluate(ST), guest.evaluate(ST)]
        print('again', json.dumps(res['again'], ensure_ascii=False), flush=True)
except SystemExit:
    pass
except Exception as e:
    errs.append('test: ' + str(e)[:300])
finally:
    broker.kill()
res['errs'] = errs[:12]
s0 = res.get('start') or [None, None]
res['ok'] = bool(OLD and res.get('old_ok')) or bool(not OLD and s0[0] and s0[1] and all(x['coop'] and x['mode'] == 'city' and x['n'] == 2 and x['geg'] for x in s0)
    and s0[0]['car'] == 'taxi' and s0[1]['car'] == 'gazel' and s0[1]['slots'] == 2 and (s0[1]['other'] or {}).get('car') == 'taxi' and 'gold' in ((s0[1]['other'] or {}).get('key') or '')
    and max(res.get('sync_m', [99])) < 3 and 'chase' in res and res['chase'][1]['other']['stars'] == 3 and res['chase'][1]['phan'] > 0
    and res.get('free', {}).get('jail') == 0 and res['free']['stars'] == 0 and res['free']['earn'] < res['jail']['earn']
    and res['host_after_guest']['off'] == 1 and res['host_res']['again'] and all(x['coop'] for x in res['again']) and not errs)
(OUT / 'coop.json').write_text(json.dumps(res, ensure_ascii=False, indent=1))
print('OK' if res['ok'] else 'FAIL', json.dumps(res.get('errs'), ensure_ascii=False))
