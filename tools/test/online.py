"""Онлайн-тест: два отдельных браузера (без общего BroadcastChannel) через локальный MQTT-брокер.

python3 -I tools/test/online.py next/index.html out_dir
Хост создаёт комнату гонки, второй игрок входит по коду, хост жмёт СТАРТ.
Проверяем: оба в гонке, у обоих один и тот же seed, позиции чужой машины приходят и
совпадают с реальными (расхождение в метрах), роли розданы.
"""
import functools, http.server, json, socketserver, subprocess, sys, threading, time
from pathlib import Path
from playwright.sync_api import sync_playwright

SRC = Path(sys.argv[1]).resolve(); OUT = Path(sys.argv[2]).resolve(); OUT.mkdir(parents=True, exist_ok=True)
HERE = Path(__file__).resolve().parent
PORT = 18883
broker = subprocess.Popen(["node", str(HERE / "broker.mjs"), str(PORT)], stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
time.sleep(1.5)
h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(SRC.parent)); h.log_message = lambda *a, **k: None
srv = socketserver.TCPServer(("127.0.0.1", 0), h); threading.Thread(target=srv.serve_forever, daemon=True).start()
url = f"http://127.0.0.1:{srv.server_address[1]}/{SRC.name}#debug&broker=" + f"ws%3A%2F%2F127.0.0.1%3A{PORT}"
STATE = "(() => { const R = window.__G.RACE; if (!R.active) return null; const me = R.me, o = R.list.find(c => c !== me); return { seed: R.seed, role: R.role, n: R.list.length, me: [me.x, me.z], other: o ? [o.x, o.z] : null, otherNet: o && o.net ? 1 : 0 }; })()"
res = {}
errs = []
try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--autoplay-policy=no-user-gesture-required"])  # со звуком: голоса машин по сети
        pages = []
        for name in ("host", "guest"):
            ctx = b.new_context(viewport={"width": 915, "height": 412})
            ctx.route("**/*", lambda r: r.continue_() if r.request.url.startswith(("http://127.0.0.1", "blob:", "data:")) else r.abort())
            # этап 5.3: в гараже у обоих Газель с прокачкой и тюнингованная Жига (в онлайне должна ехать стоковая Жига, но в своём виде)
            ctx.add_init_script("try { if (!localStorage.getItem('gegich_t53')) { localStorage.setItem('gegich_t53', '1'); localStorage.setItem('gegich_profile', JSON.stringify({ money: 5000, gar: { cur: 'gazel', own: ['zhiga', 'gazel'], up: { zhiga: { eng: 5, arm: 5 }, gazel: { eng: 3 } }, cos: { zhiga: { p: 'gold', r: 'chrome', s: 'flame', k: 'tree' } }, have: { p: ['stock', 'gold'], r: ['stock', 'chrome'], s: ['none', 'flame'], k: ['none', 'bag', 'tree'], o: ['classic', 'courier'] }, look: 'courier' } })); } } catch (e) {}")
            pg = ctx.new_page(); pg.on("pageerror", lambda e, n=name: errs.append(n + ": " + str(e)))
            pg.goto(url, wait_until="load"); pages.append(pg)
        host, guest = pages
        for pg in pages: pg.wait_for_timeout(2500)
        jsclick = lambda pg, sel: pg.evaluate(f"document.querySelector('{sel}').click()")
        jsclick(host, '#onlineBtn'); host.fill('#nickIn', 'Хост'); jsclick(host, '#createBtn')
        host.wait_for_function("document.getElementById('roomCode').textContent.trim().length === 5 && !/-/.test(document.getElementById('roomCode').textContent)", timeout=20000)
        code = host.inner_text('#roomCode').strip(); res['code'] = code
        jsclick(guest, '#onlineBtn'); guest.fill('#nickIn', 'Гость'); guest.fill('#codeIn', code); jsclick(guest, '#joinBtn')
        host.wait_for_function("window.__G.NET.connected && window.__G.NET.roster.length >= 2", timeout=30000)
        guest.wait_for_function("window.__G.NET.inRoom && window.__G.NET.connected", timeout=30000)
        res['host_status'] = host.inner_text('#lobbyStatus'); res['chan'] = host.inner_text('#chanInfo')
        host.screenshot(path=str(OUT / 'lobby_host.png')); guest.screenshot(path=str(OUT / 'lobby_guest.png'))
        logs = []
        host.on("console", lambda m: logs.append('H ' + m.type + ' ' + m.text))
        guest.on("console", lambda m: logs.append('G ' + m.type + ' ' + m.text))
        host.evaluate("(() => { const R = window.__G.RACE, o = R.start.bind(R), st = R.stop.bind(R); R.start = function () { console.log('RACE.start called'); try { return o.apply(null, arguments); } catch (e) { console.log('RACE.start threw ' + e + ' ' + e.stack); throw e; } }; R.stop = function () { console.log('RACE.stop called ' + new Error().stack.split('\\n').slice(1,4).join(' | ')); return st(); }; })()")
        jsclick(host, '#vsStart')
        host.wait_for_timeout(300)
        print('IMMEDIATE host active:', host.evaluate("window.__G.RACE.active"))
        try:
            for pg in pages: pg.wait_for_function("window.__G.RACE.active", timeout=30000)
        except Exception:
            dbg = "(() => { const N = window.__G.NET; return { active: window.__G.RACE.active, screen: window.__G.Game.screen, status: document.getElementById('lobbyStatus').textContent, chan: document.getElementById('chanInfo').textContent, host: N.host, inRoom: N.inRoom, roster: N.roster.map(r => r.role + ':' + r.nick + ':' + r.id), id: N.id, connected: N.connected, mode: N.mode, mq: N.mq.map(m => m.open), vsStartVisible: !!document.getElementById('vsStart').offsetParent }; })()"
            print('HOST', host.evaluate(dbg)); print('GUEST', guest.evaluate(dbg)); print('ERRS', errs); print('LOGS', [l for l in logs if 'GL Driver' not in l][:20])
            raise
        for pg in pages: pg.wait_for_timeout(5000)
        # оба едут вперёд 6 секунд
        for pg in pages: pg.keyboard.down("ArrowUp")
        host.wait_for_timeout(6000)
        for pg in pages: pg.keyboard.up("ArrowUp")
        host.wait_for_timeout(1500)
        sh, sg = host.evaluate(STATE), guest.evaluate(STATE)
        res['host'] = sh; res['guest'] = sg
        if sh and sg and sh['other'] and sg['other']:
            dx = ((sh['me'][0] - sg['other'][0]) ** 2 + (sh['me'][1] - sg['other'][1]) ** 2) ** 0.5
            dy = ((sg['me'][0] - sh['other'][0]) ** 2 + (sg['me'][1] - sh['other'][1]) ** 2) ** 0.5
            res['sync_error_m'] = [round(dx, 2), round(dy, 2)]
        host.screenshot(path=str(OUT / 'online_host.png')); guest.screenshot(path=str(OUT / 'online_guest.png'))
        # этап 5.3: у Жиги в онлайне стоковые характеристики, а вид (золото, хром, пламя, ёлка, образ курьера) видят оба
        LK = "(() => { const R = window.__G.RACE, g = R.geg; return g && { local: !!g.local, car: g.carId || 'zhiga', max: (g.spec || g.spec0).max, arm: (g.spec || g.spec0).arm, key: g.M && g.M.key, slots: R.slots || 1 }; })()"
        res['look'] = [host.evaluate(LK), guest.evaluate(LK)]
        res['look_ok'] = all(x and x['car'] == 'zhiga' and abs(x['max'] - 33) < 1e-6 and x['arm'] == 1 and x['slots'] == 1 and 'gold' in (x['key'] or '') and 'tree' in (x['key'] or '') and 'courier' in (x['key'] or '') for x in res['look'])
        # этап 5.1: заказ у обоих один и тот же (клиент, адрес, условие выводятся из точки), доставка у Жиги - новый заказ у полиции
        ORD = "(() => { const R = window.__G.RACE, o = window.__G.playOrder(R); return o && [R.pk, o.who, o.addr, o.cond, o.phrase].join(' | '); })()"
        res['order_before'] = [host.evaluate(ORD), guest.evaluate(ORD)]
        gpg = host if sh and sh['role'] == 'gegich' else guest
        gpg.evaluate("(() => { const R = window.__G.RACE, s = R.pkSpot(), me = R.me; me.x = s[0]; me.z = s[1]; me.y = s[2] || 0; me.vx = me.vz = 0; me.air = false; })()")
        gpg.wait_for_timeout(2500)
        res['order_after'] = [host.evaluate(ORD), guest.evaluate(ORD)]
        res['order_same'] = res['order_before'][0] == res['order_before'][1] and res['order_after'][0] == res['order_after'][1] and res['order_after'][0] != res['order_before'][0]
        host.screenshot(path=str(OUT / 'online_host_order.png')); guest.screenshot(path=str(OUT / 'online_guest_order.png'))
        # этап 4: хост выходит из машины - у гостя появляется его персонаж (Гегич или ДПС) и стоит там же
        host.evaluate("(() => { const R = window.__G.RACE, me = R.me; me.vx = me.vz = 0; me.vF = 0; window.__G.raceDoor(R); })()")
        host.wait_for_timeout(3500)
        res['foot'] = guest.evaluate("""(() => { const R = window.__G.RACE, h = R.list.find((c) => c.remote); if (!h) return null; const P = R.person[h.id];
          if (P) R.dbgCam = [h.x + 3.5, h.y + 1.6, h.z + 3.5, h.x, h.y + 1, h.z, 45];
          return { foot: h.foot, hero: !!(P && P.hero), visible: !!(P && P.root.visible), id: P && P.hero ? P.hero.id : null, at: P ? [Math.round(P.root.position.x), Math.round(P.root.position.z)] : null, pos: [Math.round(h.x), Math.round(h.z)] }; })()""")
        guest.wait_for_timeout(1500); guest.screenshot(path=str(OUT / 'online_guest_foot.png'))
        guest.evaluate("window.__G.RACE.dbgCam = null")
        # конец гонки у хоста: итог должен прийти и гостю
        host.evaluate("window.__G.RACE.end('gegich', 'time', true)")
        for pg in pages: pg.wait_for_function("!document.getElementById('vsOver').classList.contains('hidden')", timeout=30000)
        res['results'] = [pg.evaluate("document.getElementById('vsTitle').textContent + ' | ' + document.getElementById('resPlayers').innerText.replace(/\\s+/g, ' ')") for pg in pages]
        host.screenshot(path=str(OUT / 'results_host.png')); guest.screenshot(path=str(OUT / 'results_guest.png'))
        b.close()
finally:
    broker.terminate()
    out = broker.communicate(timeout=5)[0]
res['broker_log'] = out.strip().splitlines()[-3:]
res['errors'] = errs
ok = bool(res.get('host') and res.get('guest') and res['host']['seed'] == res['guest']['seed'] and res.get('sync_error_m') and max(res['sync_error_m']) < 6 and len(res.get('results') or []) == 2 and res.get('order_same') and res.get('look_ok'))
res['ok'] = ok
print(json.dumps(res, ensure_ascii=False, indent=1))
sys.exit(0 if ok else 1)
