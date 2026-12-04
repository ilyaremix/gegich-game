"""12: места стрелков в технике онлайн - два браузера через локальный MQTT-брокер.

python3 -I tools/test/crew12.py next/index.html /tmp/crew [low|high]

Хост садится за руль танка, гость подходит и жмёт G - садится пулемётчиком (место 2), стреляет (у хоста видны трассеры и турель
повёрнута), хост едет - гость едет вместе; гостя бьют бандиты - урон уходит танку хоста; хост вылезает - гость остаётся, пересаживается
за руль (1); потом вертолёт: хост - пилот, гость - бортстрелок, взлёт. В конце: взрыв техники убивает стрелка.

Проверяем: машины потока у гостя там же, где у хоста (по номеру машины, расхождение в метрах); прохожие у гостя - там же;
гость ушёл далеко - хост держит поток и прохожих и около него; хост сел в машину, гость нажал G рядом - пассажир, едет вместе
(позиция гостя = машина хоста), хост видит гостя сидящим в своей машине; G - вышел; гость угнал машину из потока - у хоста она пропала.
"""
import functools, http.server, json, socketserver, subprocess, sys, threading, time, statistics
from pathlib import Path
from playwright.sync_api import sync_playwright

SRC = Path(sys.argv[1]).resolve(); OUT = Path(sys.argv[2]).resolve(); OUT.mkdir(parents=True, exist_ok=True)
Q = sys.argv[3] if len(sys.argv) > 3 else 'low'
HERE = Path(__file__).resolve().parent; ROOT = HERE.parent.parent
PORT = 18899
broker = subprocess.Popen(["node", str(HERE / "broker.mjs"), str(PORT)], stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
time.sleep(1.5)
class Hq(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.ThreadingTCPServer(("127.0.0.1", 0), functools.partial(Hq, directory=str(ROOT))); srv.daemon_threads = True
threading.Thread(target=srv.serve_forever, daemon=True).start()
def url(src): return f"http://127.0.0.1:{srv.server_address[1]}/{Path(src).resolve().relative_to(ROOT)}#debug&q={Q}&broker=" + f"ws%3A%2F%2F127.0.0.1%3A{PORT}"
TR = "() => __G.RACE.traffic.map(T => [+T.x.toFixed(2), +T.z.toFixed(2), T.stolen ? 1 : 0])"
PD = "() => __G.RACE.npcs.map(n => [+n.x.toFixed(2), +n.z.toFixed(2), n.st === 'off' ? 1 : 0])"
REC = "() => { window.__rec = []; clearInterval(window.__ri); window.__ri = setInterval(() => { const R = __G.RACE; window.__rec.push([Date.now(), R.traffic.map(T => [T.x, T.z, T.stolen ? 1 : 0]), R.npcs.map(n => [n.x, n.z, n.st === 'off' ? 1 : 0]), [R.me.x, R.me.z]]); if (window.__rec.length > 400) window.__rec.shift(); }, 50); }"
def tcmp(hr, gr, k, R=180):
    # одинаковые моменты по общим часам (одна машина): позиции хоста - линейно между его записями на момент записи гостя
    d = []
    for g in gr:
        for h1, h2 in zip(hr, hr[1:]):
            if h1[0] <= g[0] <= h2[0] and h2[0] - h1[0] < 1500: break
        else: continue
        f = (g[0] - h1[0]) / max(1, h2[0] - h1[0]); near = g[3]
        for a1, a2, b in zip(h1[k], h2[k], g[k]):
            if a1[2] or a2[2] or b[2] or ((b[0] - near[0]) ** 2 + (b[1] - near[1]) ** 2) ** 0.5 > R: continue
            if ((a1[0] - a2[0]) ** 2 + (a1[1] - a2[1]) ** 2) ** 0.5 > 30: continue  # перескок (новый маршрут)
            x = a1[0] + (a2[0] - a1[0]) * f; z = a1[1] + (a2[1] - a1[1]) * f
            d.append(((x - b[0]) ** 2 + (z - b[1]) ** 2) ** 0.5)
    d.sort()
    return {'n': len(d), 'med': round(statistics.median(d), 2) if d else None, 'p90': round(d[int(len(d) * 0.9)], 2) if d else None, 'max': round(d[-1], 2) if d else None}
ME = "() => { const m = __G.RACE.me; return [m.x, m.z, __G.NET.id]; }"
res = {}; errs = []
def cmp(h, g, near, R=180):
    d = [((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2) ** 0.5 for a, b in zip(h, g) if not a[2] and not b[2] and ((b[0] - near[0]) ** 2 + (b[1] - near[1]) ** 2) ** 0.5 < R and a[2] != 'off' and b[2] != 'off']
    return {'n': len(d), 'med': round(statistics.median(d), 2) if d else None, 'p90': round(sorted(d)[int(len(d) * 0.9)], 2) if d else None, 'max': round(max(d), 2) if d else None}
try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
        pages = []
        for name in ("host", "guest"):
            ctx = b.new_context(viewport={"width": 915, "height": 412})
            ctx.route("**/*", lambda r: r.continue_() if r.request.url.startswith(("http://127.0.0.1", "blob:", "data:")) else r.abort())
            ctx.add_init_script("try { localStorage.setItem('gegich_onb', '1'); } catch (e) {}")
            pg = ctx.new_page(); pg.on("pageerror", lambda e, n=name: errs.append(n + ": " + str(e)))
            pg.on("console", lambda m, n=name: errs.append(n + " console: " + m.text) if m.type == "error" and "404" not in m.text and "ERR_" not in m.text else None)
            pg.goto(url(SRC), wait_until="load", timeout=180000); pages.append(pg)
        host, guest = pages
        for pg in pages: pg.wait_for_function("document.getElementById('loading').classList.contains('hidden')", timeout=240000)
        js = lambda pg, sel: pg.evaluate(f"document.querySelector('{sel}').click()")
        js(host, '#onlineBtn'); host.fill('#nickIn', 'Хост'); js(host, '#createBtn')
        host.wait_for_function("/^[A-Z0-9]{5}$/.test(document.getElementById('roomCode').textContent.trim())", timeout=30000)
        code = host.inner_text('#roomCode').strip()
        js(guest, '#onlineBtn'); guest.fill('#nickIn', 'Гость'); guest.fill('#codeIn', code); js(guest, '#joinBtn')
        host.wait_for_function("window.__G.NET.connected && window.__G.NET.roster.length >= 2", timeout=40000)
        guest.wait_for_function("window.__G.NET.inRoom && window.__G.NET.connected", timeout=40000)
        host.wait_for_timeout(3000); js(host, '#vsStart')
        for pg in pages: pg.wait_for_function("window.__G.RACE.active && !window.__G.RACE.frozen && window.__G.RACE.t > 0.5", timeout=90000)
        host.wait_for_timeout(8000)
        hid = host.evaluate("() => __G.NET.id"); gid = guest.evaluate("() => __G.NET.id")
        guest.mouse.click(5, 5)
        # хост - за руль танка
        host.evaluate("() => { const R = __G.RACE, m = R.me, V = R.milById.tank; if (!m.foot) __G.raceDoor(R); m.x = V.st.x + 5; m.z = V.st.z; m.y = V.st.y; R.foes.length = 0; __G.milEnter(R, V); }")
        host.wait_for_timeout(1500)
        guest.evaluate("() => { const R = __G.RACE, m = R.me, V = R.milById.tank; if (!m.foot) __G.raceDoor(R); m.x = V.st.x - 4.5; m.z = V.st.z + 1; m.y = V.st.y; R.foes.length = 0; }")
        guest.wait_for_timeout(2500)
        res['guest_sees_driver'] = guest.evaluate("(hid) => { const V = __G.RACE.milById.tank; return { remoteBy: V.remoteBy === hid, near: !!__G.RACE.milNear, door: document.getElementById('pDoor') ? document.getElementById('pDoor').textContent : null }; }", hid)
        guest.evaluate("() => __G.raceDoor(__G.RACE)"); guest.wait_for_timeout(2500)
        res['guest_seat'] = guest.evaluate("() => ({ mv: __G.RACE.me.mv, seat: __G.RACE.me.mseat })")
        res['host_occ'] = host.evaluate("(gid) => { const R = __G.RACE, V = R.milById.tank, o = __G.milOcc(R, V); return { occ: o, guestSeat: o.indexOf(gid) }; }", gid)
        # гость стреляет из «Корда» в сторону - у хоста турель гостя повёрнута и летят трассеры
        guest.evaluate("() => { const R = __G.RACE; R.footYaw = R.me.a + 1.6; R.footPitch = 0.05; }"); guest.wait_for_timeout(1500)
        tr0 = host.evaluate("() => __G.RACE.trc ? __G.RACE.trc.length : 0")
        guest.evaluate("() => { __G.RACE.mouseFire = true; }"); guest.wait_for_timeout(1500); guest.evaluate("() => { __G.RACE.mouseFire = false; }")
        host.wait_for_timeout(800)
        res['gunner_fire'] = {'guest_shots': guest.evaluate("() => __G.RACE.sbShots"), 'host_mount': host.evaluate("() => { const V = __G.RACE.milById.tank; return V.mt[1] ? V.mt[1].map(v => +v.toFixed(2)) : null; }"), 'guest_mount': guest.evaluate("() => { const V = __G.RACE.milById.tank; return V.mt[1] ? V.mt[1].map(v => +v.toFixed(2)) : null; }")}
        host.evaluate("() => { const R = __G.RACE, V = R.milById.tank; R.dbgCam = [V.st.x + 9, V.st.y + 5, V.st.z + 9, V.st.x, V.st.y + 2, V.st.z, 50]; }"); host.wait_for_timeout(1000)
        host.screenshot(path=str(OUT / '01_host_sees_gunner.png')); host.evaluate("() => { __G.RACE.dbgCam = null; }")
        # хост едет - гость едет вместе
        p0 = guest.evaluate("() => [__G.RACE.me.x, __G.RACE.me.z]")
        host.evaluate("() => { const R = __G.RACE, s = R.milById.tank.st; let best = s.a, bd = 0; for (let k = 0; k < 24; k++) { const q = k / 24 * 6.283; let d = 0; for (; d < 80; d += 4) if (__G.rwInBuilding(s.x - Math.sin(q) * d, s.z - Math.cos(q) * d, 3)) break; if (d > bd) { bd = d; best = q; } } s.a = best; }")
        host.keyboard.down('KeyW'); host.wait_for_timeout(3500); host.keyboard.up('KeyW'); host.wait_for_timeout(1500)
        p1 = guest.evaluate("() => [__G.RACE.me.x, __G.RACE.me.z]"); t1 = host.evaluate("() => [__G.RACE.milById.tank.st.x, __G.RACE.milById.tank.st.z]")
        res['ride'] = {'moved': round(((p1[0] - p0[0]) ** 2 + (p1[1] - p0[1]) ** 2) ** 0.5, 1), 'gap': round(((p1[0] - t1[0]) ** 2 + (p1[1] - t1[1]) ** 2) ** 0.5, 2)}
        # гостя бьют - урон уходит танку хоста
        hp0 = host.evaluate("() => __G.RACE.milById.tank.st.hp")
        guest.evaluate("() => { const R = __G.RACE; for (let i = 0; i < 5; i++) __G.sbxHurt(R, R.me, 100, 'shot'); }"); host.wait_for_timeout(1500)
        res['dmg_fwd'] = {'host_hp_before': hp0, 'host_hp_after': host.evaluate("() => __G.RACE.milById.tank.st.hp"), 'guest_hp': guest.evaluate("() => __G.RACE.me.hp")}
        # хост вылезает - гость остаётся; гость пересаживается за руль (1)
        host.evaluate("() => __G.milExit(__G.RACE, true)"); host.wait_for_timeout(2500)
        res['host_out'] = guest.evaluate("() => ({ mv: __G.RACE.me.mv, seat: __G.RACE.me.mseat, remoteBy: __G.RACE.milById.tank.remoteBy })")
        guest.keyboard.press('Digit1'); guest.wait_for_timeout(1500)
        res['guest_drives'] = {'guest': guest.evaluate("() => ({ seat: __G.RACE.me.mseat, by: __G.RACE.milById.tank.by === __G.NET.id })"), 'host_sees': host.evaluate("(gid) => __G.RACE.milById.tank.remoteBy === gid", gid)}
        guest.evaluate("() => __G.milExit(__G.RACE, true)"); guest.wait_for_timeout(1500)
        # вертолёт: хост - пилот, гость - бортстрелок (место по G - первое свободное: оператор)
        host.evaluate("() => { const R = __G.RACE, m = R.me, V = R.milById.heli; m.x = V.st.x + 6; m.z = V.st.z; m.y = V.st.y; __G.milEnter(R, V); }"); host.wait_for_timeout(1500)
        guest.evaluate("() => { const R = __G.RACE, m = R.me, V = R.milById.heli; m.x = V.st.x - 6; m.z = V.st.z; m.y = V.st.y; }"); guest.wait_for_timeout(2500)
        guest.evaluate("() => __G.raceDoor(__G.RACE)"); guest.wait_for_timeout(1500); guest.keyboard.press('Digit3'); guest.wait_for_timeout(1500)
        res['heli_seat'] = guest.evaluate("() => ({ mv: __G.RACE.me.mv, seat: __G.RACE.me.mseat })")
        host.keyboard.down('Space')
        for _ in range(30):
            host.wait_for_timeout(1000)
            if host.evaluate("() => __G.RACE.milById.heli.st.y > 15"): break
        host.keyboard.up('Space'); host.wait_for_timeout(1500)
        res['heli_up'] = {'host_y': host.evaluate("() => +__G.RACE.milById.heli.st.y.toFixed(1)"), 'guest_y': guest.evaluate("() => +__G.RACE.me.y.toFixed(1)"), 'guest_vy': guest.evaluate("() => +__G.RACE.milById.heli.st.y.toFixed(1)")}
        guest.evaluate("() => { const R = __G.RACE; R.footYaw = R.me.a + 1.5; R.footPitch = -0.4; R.mouseFire = true; }"); guest.wait_for_timeout(1200); guest.evaluate("() => { __G.RACE.mouseFire = false; }")
        guest.screenshot(path=str(OUT / '02_guest_door_gunner.png'))
        # взрыв вертолёта убивает стрелка
        host.evaluate("() => { const R = __G.RACE; __G.sbxHurt(R, R.me, 5000, 'boom'); }"); host.wait_for_timeout(2500)
        res['boom'] = {'guest_wasted': guest.evaluate("() => !!__G.RACE.me.wasted"), 'guest_mv': guest.evaluate("() => __G.RACE.me.mv"), 'host_wasted': host.evaluate("() => !!__G.RACE.me.wasted")}
        res['nv'] = host.evaluate("() => __G.NET.caps ? Object.values(__G.NET.caps).map(c => c.nv) : null")
except SystemExit: pass
finally:
    res['errors'] = errs[:20]
    print(json.dumps(res, ensure_ascii=False, indent=1))
    broker.kill()
