"""Этап 8: открытый город онлайн - два браузера через локальный MQTT-брокер.

python3 -I tools/test/sbxnet.py next/index.html /tmp/sbxnet [low|high] [old=index.html] [webkit]

Хост создаёт комнату, гость входит, СТАРТ. Проверяем: у обоих песочница пешком; друга видно пешком с его оружием и
в позе прицела; выстрел хоста - трассер и звук у гостя; враги хоста приходят гостю «призраками» с полосками жизни;
гость стреляет в призрака - у хоста враг теряет здоровье ('rfh'); хост попадает в гостя - у гостя минус здоровье
('rshot'); взрыв РПГ хоста виден у гостя ('rsx'). old=... - гость на старой версии: старт не идёт, подпись про версию.
"""
import functools, http.server, json, socketserver, subprocess, sys, threading, time
from pathlib import Path
from playwright.sync_api import sync_playwright

SRC = Path(sys.argv[1]).resolve(); OUT = Path(sys.argv[2]).resolve(); OUT.mkdir(parents=True, exist_ok=True)
Q = sys.argv[3] if len(sys.argv) > 3 and not sys.argv[3].startswith('old=') and sys.argv[3] != 'webkit' else 'low'
OLD = next((a[4:] for a in sys.argv[3:] if a.startswith('old=')), None)
WK = 'webkit' in sys.argv[3:]
HERE = Path(__file__).resolve().parent; ROOT = HERE.parent.parent
PORT = 18897
broker = subprocess.Popen(["node", str(HERE / "broker.mjs"), str(PORT)], stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
time.sleep(1.5)
class Hq(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.ThreadingTCPServer(("127.0.0.1", 0), functools.partial(Hq, directory=str(ROOT))); srv.daemon_threads = True
threading.Thread(target=srv.serve_forever, daemon=True).start()
def url(src): return f"http://127.0.0.1:{srv.server_address[1]}/{Path(src).resolve().relative_to(ROOT)}#debug&q={Q}&broker=" + f"ws%3A%2F%2F127.0.0.1%3A{PORT}"
ST = """(() => { const R = window.__G.RACE; if (!R.active) return null; const me = R.me, o = R.list.find(c => c.remote);
  return { sbx: !!R.sbx, coop: !!R.coop, foot: me.foot, hp: Math.round(me.hp), w: R.ars && R.ars.w.id, me: [+me.x.toFixed(1), +me.z.toFixed(1)], bots: (R.sbBots || []).length,
    other: o ? { x: +o.x.toFixed(1), z: +o.z.toFixed(1), foot: !!o.foot, w: o.sbW, aim: !!o.sbAim, nick: o.nick, hero: !!(R.person[o.id] && R.person[o.id].hero && R.person[o.id].root.visible), hw: R.person[o.id] && R.person[o.id].hero ? R.person[o.id].hero.wid : null } : null,
    foes: (R.foes || []).length, pfoes: Object.keys(R.pfoes || {}).length, calls: window.__G.renderer.info.render.calls }; })()"""
res = {}; errs = []
try:
    with sync_playwright() as p:
        if WK: b = p.webkit.launch()
        else: b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
        pages = []
        for name, src in (("host", SRC), ("guest", OLD or SRC)):
            ctx = b.new_context(viewport={"width": 915, "height": 412})
            ctx.route("**/*", lambda r: r.continue_() if r.request.url.startswith(("http://127.0.0.1", "blob:", "data:")) else r.abort())
            ctx.add_init_script("try { localStorage.setItem('gegich_onb', '1'); } catch (e) {}")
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
        host.wait_for_timeout(3000)
        res['lobby'] = {'note': host.inner_text('#roomModeNote'), 'status': host.inner_text('#lobbyStatus'), 'roster': host.inner_text('#players')[:200]}
        host.screenshot(path=str(OUT / '00_lobby_host.png'))
        js(host, '#vsStart'); host.wait_for_timeout(2500)
        if OLD:
            res['old_blocked'] = not host.evaluate("window.__G.RACE.active") and 'старая' in host.inner_text('#lobbyStatus')
            res['old_status'] = host.inner_text('#lobbyStatus')
            raise SystemExit
        for pg in pages: pg.wait_for_function("window.__G.RACE.active && !window.__G.RACE.frozen && window.__G.RACE.t > 0.5", timeout=90000)
        host.wait_for_timeout(2500)
        res['start'] = [host.evaluate(ST), guest.evaluate(ST)]; print('start', json.dumps(res['start'], ensure_ascii=False), flush=True)
        # гостя ставим рядом с хостом, лицом к нему; хост берёт АК и целится
        host.evaluate("() => { const R = __G.RACE; __G.sbxSelect(R, 3); R.rmb = true; }")
        hx, hz = host.evaluate("() => [__G.RACE.me.x, __G.RACE.me.z, __G.RACE.footYaw]")[:2]
        guest.evaluate("([x, z]) => { const R = __G.RACE, m = R.me; m.x = x + 6; m.z = z; m.y = __G.rwGroundH(m.x, m.z, 2); R.footYaw = Math.atan2(6, 0); }", [hx, hz])
        host.wait_for_timeout(3000)
        res['see'] = [host.evaluate(ST), guest.evaluate(ST)]; print('see', json.dumps(res['see'], ensure_ascii=False), flush=True)
        guest.evaluate("() => { const R = __G.RACE, o = R.list.find(c => c.remote); if (o) R.dbgCam = [R.me.x - 1, R.me.y + 2.2, R.me.z + 3, o.x, o.y + 1.2, o.z, 55]; }")
        guest.wait_for_timeout(1200); guest.screenshot(path=str(OUT / '01_guest_sees_host.png'))
        guest.evaluate("() => { __G.RACE.dbgCam = null; }")
        # хост стреляет в сторону гостя: трассеры и попадания ('rshot')
        guest.evaluate("() => { const R = __G.RACE; R._tr = 0; const t0 = R.trc[0]; window.__trc = 0; R.me.hp = 100; R.me.armorF = 0; }")
        host.evaluate("() => { __G.RACE.camMode = 2; }"); host.wait_for_timeout(600)
        for _ in range(3):
            host.evaluate("([x, y, z]) => { const R = __G.RACE, c = R.cam.position; R.footYaw = Math.atan2(-(x - c.x), -(z - c.z)); R.footPitch = Math.atan2(y + 1.2 - c.y, Math.hypot(x - c.x, z - c.z)); }", guest.evaluate("() => [__G.RACE.me.x, __G.RACE.me.y, __G.RACE.me.z]"))
            host.wait_for_timeout(300)
        host.evaluate("() => { __G.RACE.mouseFire = true; }"); host.wait_for_timeout(1800); host.evaluate("() => { __G.RACE.mouseFire = false; __G.RACE.camMode = 0; }")
        guest.wait_for_timeout(1500)
        res['shoot'] = {'host_shots': host.evaluate("() => __G.RACE.sbShots"), 'guest_hp': guest.evaluate("() => Math.round(__G.RACE.me.hp)"), 'guest_tracers': guest.evaluate("() => __G.RACE.trc.filter(T => T.l.visible || T.t > -5).length")}
        print('shoot', res['shoot'], flush=True)
        guest.evaluate("() => { const R = __G.RACE; if (R.me.wasted) R.sbWastedT = 0.01; }"); guest.wait_for_timeout(1500)
        # враги хоста - призраки у гостя; гость стреляет в призрака - у хоста урон
        host.evaluate("() => { const R = __G.RACE; R.rmb = false; const m = R.me; for (let i = 0; i < 3; i++) { const f = __G.sbxFoeSpawn(R, 'bandit', m.x + 3 + i, m.z + 10); f.T = Object.assign({}, f.T, { aggro: 0, sight: 0 }); } }")
        guest.wait_for_function("Object.keys(__G.RACE.pfoes || {}).length >= 3", timeout=20000)
        res['phantoms'] = guest.evaluate("() => Object.values(__G.RACE.pfoes).map(q => [q.nm, q.tn, +q.hp.toFixed(2)])")
        hp0 = host.evaluate("() => __G.RACE.foes.map(f => Math.round(f.hp))")
        guest.evaluate("() => { const R = __G.RACE, q = Object.values(R.pfoes)[0]; __G.sbxSelect(R, 2); window.__q = q.fid; }")
        guest.wait_for_timeout(600)
        guest.evaluate("() => { const R = __G.RACE, q = Object.values(R.pfoes).find(p => p.fid === window.__q); const m = R.me; if (Math.hypot(q.x - m.x, q.z - m.z) > 20) { m.x = q.x + 8; m.z = q.z; m.y = __G.rwGroundH(m.x, m.z, 2); } R.footYaw = Math.atan2(-(q.x - m.x), -(q.z - m.z)); R.footPitch = 0; R.camMode = 2; }")
        guest.wait_for_timeout(1500)
        guest.evaluate("() => { const R = __G.RACE, q = Object.values(R.pfoes).find(p => p.fid === window.__q), m = R.me, c = R.cam.position; R.footYaw = Math.atan2(-(q.x - c.x), -(q.z - c.z)); R.footPitch = Math.atan2(q.y + 1.2 - c.y, Math.hypot(q.x - c.x, q.z - c.z)); }")
        guest.wait_for_timeout(500)
        res['rfh_aim'] = guest.evaluate("() => { const R = __G.RACE, q = Object.values(R.pfoes).find(p => p.fid === window.__q), c = R.cam.position, d = new R.cam.position.constructor(); R.cam.getWorldDirection(d); const t = new R.cam.position.constructor(q.x - c.x, q.y + 1.2 - c.y, q.z - c.z); return { ang: +(d.angleTo(t) * 57.3).toFixed(1), dist: +t.length().toFixed(1), mode: R.camMode, pass: R.me.pass || 0, foot: !!R.me.foot }; }")
        guest.evaluate("() => { __G.RACE.mouseFire = true; }"); guest.wait_for_timeout(250); guest.evaluate("() => { __G.RACE.mouseFire = false; }")
        host.wait_for_timeout(2500)
        res['rfh'] = {'before': hp0, 'after': host.evaluate("() => __G.RACE.foes.map(f => Math.round(f.hp))"), 'guest_hits': guest.evaluate("() => __G.RACE.sbHits")}
        guest.screenshot(path=str(OUT / '02_guest_phantoms.png'))
        print('rfh', res['rfh'], flush=True)
        # РПГ хоста: гость видит взрыв
        guest.evaluate("() => { const R = __G.RACE; window.__bl = 0; const b0 = R.boom.bind(R); R.boom = function (...a) { window.__bl++; return b0(...a); }; R.camMode = 0; }")
        host.evaluate("() => { const R = __G.RACE, m = R.me; __G.sbxSelect(R, 5); }"); host.wait_for_timeout(700)
        host.evaluate("() => { const R = __G.RACE; R.footPitch = -0.3; R.mouseFire = true; }"); host.wait_for_timeout(300); host.evaluate("() => { __G.RACE.mouseFire = false; }")
        host.wait_for_timeout(3000)
        res['rpg'] = {'guest_booms': guest.evaluate("() => window.__bl"), 'host_rel': host.evaluate("() => __G.RACE.ars.rel > 0 || __G.RACE.ars.mag[5] === 1")}
        print('rpg', res['rpg'], flush=True)
        host.screenshot(path=str(OUT / '03_host.png')); guest.screenshot(path=str(OUT / '03_guest.png'))
        b.close()
except SystemExit:
    pass
finally:
    broker.kill()
res['errors'] = errs[:20]
print(json.dumps(res, ensure_ascii=False, indent=1))
