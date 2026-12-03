"""9.9: общий мир онлайн и пассажир - два браузера через локальный MQTT-брокер.

python3 -I tools/test/share99.py next/index.html /tmp/share [low|high]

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
        gme = guest.evaluate(ME)
        res['share'] = {'dbg': [host.evaluate("() => [__G.RACE.shSent || 0, __G.RACE.shInit, __G.RACE.list.map(c => [c.id, !!c.remote, !!c.bot]), !!__G.RACE.coop, !!__G.RACE.sbx, !!__G.RACE.solo]"), guest.evaluate("() => [__G.RACE.shGot || 0, !!__G.NET.host]")], 'host': host.evaluate("() => !!__G.NET.host"), 'guest_routes': guest.evaluate("() => __G.RACE.traffic.filter(T => T.sAt).length"), 'guest_peds': guest.evaluate("() => __G.RACE.npcs.filter(n => n.st !== 'off').length")}
        for pg in pages: pg.evaluate(REC)
        host.wait_for_timeout(12000); hr, gr = host.evaluate("() => window.__rec"), guest.evaluate("() => window.__rec")
        res['traffic_same'] = tcmp(hr, gr, 1); res['peds_same'] = tcmp(hr, gr, 2, 120)
        print('same', json.dumps(res, ensure_ascii=False), flush=True)
        guest.evaluate("() => { const R = __G.RACE; R.dbgCam = [R.me.x + 14, 9, R.me.z + 14, R.me.x, 0, R.me.z, 60]; }"); host.evaluate("([x, z]) => { const R = __G.RACE; R.dbgCam = [x + 14, 9, z + 14, x, 0, z, 60]; }", gme[:2])
        host.wait_for_timeout(1500); host.screenshot(path=str(OUT / '01_host_view.png')); guest.screenshot(path=str(OUT / '01_guest_view.png'))
        for pg in pages: pg.evaluate("() => { __G.RACE.dbgCam = null; }")
        # гость уходит на 450 м - хост держит поток и людей и там
        guest.evaluate("() => { const R = __G.RACE, m = R.me, V = __G.RW.gv; let best = null; for (const v of V) { const d = Math.hypot(v.x - m.x, v.z - m.z); if (d > 420 && d < 520 && v.n.length === 2 && !best) best = v; } if (best) { m.x = best.x + 9; m.z = best.z; m.y = __G.rwGroundH(m.x, m.z, 3); } }")
        host.wait_for_timeout(9000)
        gme2 = guest.evaluate(ME)
        res['far'] = {'host_traffic_near_guest': host.evaluate("([x, z]) => __G.RACE.traffic.filter(T => !T.stolen && Math.hypot(T.x - x, T.z - z) < 260).length", gme2[:2]),
                      'host_peds_near_guest': host.evaluate("([x, z]) => __G.RACE.npcs.filter(n => n.st !== 'off' && Math.hypot(n.x - x, n.z - z) < 200).length", gme2[:2]),
                      }
        for pg in pages: pg.evaluate(REC)
        host.wait_for_timeout(12000); hr, gr = host.evaluate("() => window.__rec"), guest.evaluate("() => window.__rec")
        res['far']['traffic_same'] = tcmp(hr, gr, 1); res['far']['peds_same'] = tcmp(hr, gr, 2, 120)
        print('far', json.dumps(res['far'], ensure_ascii=False), flush=True)
        # хост садится в свою машину, гость подходит и жмёт G - пассажир
        host.evaluate("() => { const R = __G.RACE; R.footYaw = R.me.a; }")
        hid = host.evaluate("() => __G.NET.id")
        host.keyboard.press('KeyG'); host.wait_for_timeout(1500)
        res['host_in_car'] = host.evaluate("() => !__G.RACE.me.foot")
        hc = host.evaluate("() => { const m = __G.RACE.me; return [m.x, m.z, m.a]; }")
        guest.evaluate("([x, z, a]) => { const R = __G.RACE, m = R.me; m.x = x + Math.cos(a) * 1.8; m.z = z - Math.sin(a) * 1.8; m.y = __G.rwGroundH(m.x, m.z, 2); }", hc)
        guest.wait_for_timeout(2500)
        res['pal_near'] = guest.evaluate("() => { const R = __G.RACE, c = __G.sbxPalCar(R, 5.5), o = R.list.find(q => q.remote); return { pal: !!c, d: o ? +Math.hypot(o.x - R.me.x, o.z - R.me.z).toFixed(2) : null, ofoot: o && o.foot, M: !!(o && o.M), pass: o && o.pass, wreck: o && o.wreck }; }")
        guest.evaluate("() => __G.raceDoor(__G.RACE)"); guest.wait_for_timeout(2000)
        res['board'] = guest.evaluate("(hid) => ({ pass: __G.RACE.me.pass, ok: __G.RACE.me.pass === hid })", hid)
        host.keyboard.down('KeyW'); host.wait_for_timeout(9000); host.keyboard.up('KeyW'); host.wait_for_timeout(1500)
        gid = guest.evaluate("() => __G.NET.id")
        res['ride'] = {
            'guest_to_hostcar': guest.evaluate("() => { const R = __G.RACE, c = R.byId[R.me.pass]; return c ? +Math.hypot(c.x - R.me.x, c.z - R.me.z).toFixed(2) : null; }"),
            'host_moved': round(((host.evaluate("() => __G.RACE.me.x") - hc[0]) ** 2 + (host.evaluate("() => __G.RACE.me.z") - hc[1]) ** 2) ** 0.5, 1),
            'host_sees_seated': host.evaluate("(gid) => { const R = __G.RACE, P = R.person[gid], m = R.me; if (!P) return 'нет'; const p = P.root.position; return { seat: P.seat || 0, vis: P.root.visible, d: +Math.hypot(p.x - m.x, p.z - m.z).toFixed(2), y: +(p.y - (m.y || 0)).toFixed(2) }; }", gid),
            'guest_cam': guest.evaluate("() => { const R = __G.RACE, c = R.byId[R.me.pass], p = R.cam.position; return c ? { d: +Math.hypot(p.x - c.x, p.z - c.z).toFixed(1), h: +(p.y - (c.y || 0)).toFixed(1), fov: +R.cam.fov.toFixed(0), M: c.M ? +Math.hypot(c.M.root.position.x - c.x, c.M.root.position.z - c.z).toFixed(1) : null, zoom: R.camZoom, mode: R.camMode, cine: +(R.cine.w || 0).toFixed(2) } : null; }"),
            'guest_sees_self_seated': guest.evaluate("() => { const R = __G.RACE, P = R.person[R.me.id]; return P ? { seat: P.seat || 0, vis: P.root.visible } : 'нет'; }")}
        print('ride', json.dumps(res['ride'], ensure_ascii=False), flush=True)
        host.evaluate("() => { const m = __G.RACE.me; m.vx = m.vz = 0; }"); host.wait_for_timeout(1500)
        host.evaluate("() => { const R = __G.RACE, m = R.me, a = m.a; R.dbgCam = [m.x + Math.cos(a) * 3.2, (m.y || 0) + 2.0, m.z - Math.sin(a) * 3.2, m.x, (m.y || 0) + 0.9, m.z, 50]; }")
        host.wait_for_timeout(1200); host.screenshot(path=str(OUT / '02_host_sees_passenger.png')); host.evaluate("() => { __G.RACE.dbgCam = null; }")
        guest.screenshot(path=str(OUT / '02_guest_rides.png'))
        guest.evaluate("() => __G.raceDoor(__G.RACE)"); guest.wait_for_timeout(1500)
        res['unboard'] = guest.evaluate("() => { const R = __G.RACE, m = R.me; return { pass: m.pass || null, foot: m.foot }; }")
        # 10.1: хост выходит и танцует - гость видит танец (клип) и слышит песню
        host.evaluate("() => { const m = __G.RACE.me; if (!m.foot) __G.raceDoor(__G.RACE); }"); host.wait_for_timeout(2500)
        hp = host.evaluate("() => [__G.RACE.me.x, __G.RACE.me.z, __G.RACE.me.id]")
        guest.evaluate("([x, z]) => { const R = __G.RACE, m = R.me; m.x = x + 5; m.z = z + 2; m.y = __G.rwGroundH(m.x, m.z, 2); }", hp[:2])
        guest.mouse.click(5, 5); host.evaluate("() => __G.danceStart(__G.RACE, 1)"); host.wait_for_timeout(5000)
        res['dance'] = {'host': host.evaluate("() => __G.RACE.me.dance"), 'guest_sees': guest.evaluate("(id) => { const R = __G.RACE, o = R.byId[id], P = R.person[id]; return { dance: o && o.dance, clip: P && P.hero.fullName, mus: __G.DNC.mus ? __G.DNC.mus.key : null, ctx: __G.DNC.mus ? __G.DNC.mus.ctx.state : null }; }", hp[2])}
        guest.evaluate("(id) => { const R = __G.RACE, o = R.byId[id]; if (o) R.dbgCam = [o.x + 4 * Math.sin(o.a + 3.14), o.y + 1.6, o.z + 4 * Math.cos(o.a + 3.14), o.x, o.y + 1, o.z, 50]; }", hp[2]); guest.wait_for_timeout(1200)
        guest.screenshot(path=str(OUT / '03_guest_sees_dance.png')); guest.evaluate("() => { __G.RACE.dbgCam = null; }")
        host.evaluate("() => __G.danceStop(__G.RACE)"); host.wait_for_timeout(2500)
        res['dance']['after'] = guest.evaluate("(id) => { const o = __G.RACE.byId[id]; return o && o.dance; }", hp[2])
        # 10.3: хост взлетает на вертолёте - гость видит его вертолёт (а не человечка в воздухе); вылез - вертолёт стоит там же
        host.evaluate("() => { const R = __G.RACE, m = R.me, V = R.milById.heli; if (!m.foot) __G.raceDoor(R); m.x = V.st.x + 5; m.z = V.st.z; m.y = V.st.y; __G.milEnter(R, V); }")
        host.keyboard.down('Space')
        for _ in range(40):
            host.wait_for_timeout(1000)
            if host.evaluate("() => __G.RACE.milById.heli.st.y > 12"): break
        host.keyboard.up('Space'); host.keyboard.down('KeyW'); host.wait_for_timeout(2500); host.keyboard.up('KeyW'); host.wait_for_timeout(1500)
        hv = host.evaluate("() => { const V = __G.RACE.milById.heli; return [V.st.x, V.st.y, V.st.z, V.st.a]; }")
        res['mil_dbg'] = host.evaluate("() => { const R = __G.RACE, m = R.me; return { mv: m.mv, wasted: !!m.wasted, jail: R.jail || 0, frozen: !!R.frozen, ended: !!R.ended, keys: JSON.stringify(R.keys), by: R.milById.heli.by }; }")
        print('mildbg', res['mil_dbg'], flush=True)
        res['mil'] = {'host': [round(v, 1) for v in hv], 'guest': guest.evaluate("(hid) => { const R = __G.RACE, V = R.milById.heli, P = R.person[hid]; return { by: V.remoteBy === hid, x: +V.st.x.toFixed(1), y: +V.st.y.toFixed(1), z: +V.st.z.toFixed(1), rpm: +V.st.rpm.toFixed(2), personVis: P ? P.root.visible : null }; }", hid)}
        guest.evaluate("() => { const R = __G.RACE, V = R.milById.heli, s = V.st; R.dbgCam = [s.x + 18, s.y + 6, s.z + 18, s.x, s.y + 1, s.z, 50]; }"); guest.wait_for_timeout(1200)
        guest.screenshot(path=str(OUT / '04_guest_sees_heli.png')); guest.evaluate("() => { __G.RACE.dbgCam = null; }")
        host.evaluate("() => __G.milExit(__G.RACE, true)"); host.wait_for_timeout(2500)
        res['mil']['after'] = guest.evaluate("() => { const V = __G.RACE.milById.heli; return { by: V.remoteBy || null, x: +V.st.x.toFixed(1), z: +V.st.z.toFixed(1) }; }")
        print('mil', json.dumps(res['mil'], ensure_ascii=False), flush=True)
        # гость угоняет машину из потока - у хоста она пропадает
        ti = guest.evaluate("() => { const R = __G.RACE, m = R.me; let bi = -1, bd = 1e9; R.traffic.forEach((T, i) => { if (T.stolen || !T.sAt) return; const d = Math.hypot(T.x - m.x, T.z - m.z); if (d < bd) { bd = d; bi = i; } }); if (bi >= 0) { const T = R.traffic[bi]; m.x = T.x + 1; m.z = T.z; } return bi; }")
        guest.evaluate("() => __G.raceDoor(__G.RACE)"); guest.wait_for_timeout(2500)
        res['steal'] = {'i': ti, 'guest_in_car': guest.evaluate("() => !__G.RACE.me.foot"), 'host_stolen': host.evaluate("(i) => i >= 0 && __G.RACE.traffic[i].stolen", ti)}
        res['calls'] = [host.evaluate("() => __G.renderer.info.render.calls"), guest.evaluate("() => __G.renderer.info.render.calls")]
except SystemExit: pass
finally:
    res['errors'] = errs[:20]
    print(json.dumps(res, ensure_ascii=False, indent=1))
    broker.kill()
