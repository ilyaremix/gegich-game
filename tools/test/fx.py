"""Эффекты на GPU-частицах (этап 4.3): взрыв машины по кадрам, удар (искры и крошка), дым шин в заносе, пыль при
приземлении, всплеск в канале, стрельба (гильзы, вспышка у дула, попадания в стену), горящая машина, пар из радиатора,
ядерка (огненный шар, ударная волна, гриб, пыльная стена) по секундам. Камера - с заданных точек (R.dbgCam), кино-камера
выключена (без замедления - время эффектов предсказуемо). Скриншоты + вызовы отрисовки и число частиц.

python3 -I tools/test/fx.py next/index.html /tmp/fx [high|medium|low] [webkit] [сцены через запятую]
"""
import functools, http.server, json, socketserver, sys, threading, time
from pathlib import Path
from playwright.sync_api import sync_playwright

SRC = Path(sys.argv[1]).resolve(); OUT = Path(sys.argv[2]); OUT.mkdir(parents=True, exist_ok=True)
Q = sys.argv[3] if len(sys.argv) > 3 else 'high'
WEBKIT = 'webkit' in sys.argv[4:]
ONLY = None
for a in sys.argv[4:]:
    if a != 'webkit': ONLY = a.split(',')
class S(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.TCPServer(("127.0.0.1", 0), functools.partial(S, directory=str(SRC.parent))); threading.Thread(target=srv.serve_forever, daemon=True).start()
url = f"http://127.0.0.1:{srv.server_address[1]}/{SRC.name}#debug&q={Q}"
GL = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]
errs = []
PRE = """const G = window.__G, R = G.RACE, me = R.me, s = G.RW.spawnG, dt = 1 / 30, F = R.fx.gpu;
  const keys = (o) => { R.keys = Object.assign({}, o); };
  const run = (sec, o, d) => { d = d || dt; keys(o || {}); for (let i = 0; i < sec / d; i++) R.tick(d); keys({}); };
  const place = (kmh, a, x, z) => { me.x = x === undefined ? s[0] : x; me.z = z === undefined ? s[1] : z; me.a = a === undefined ? s[2] : a; me.y = G.rwGroundH(me.x, me.z, 0); me.air = false; me.vy = 0; me.w = 0; me.st = 0; me.wreck = 0; me.hp = 100; me.sunk = 0; me.fly = 0;
    me.vx = -Math.sin(me.a) * kmh / 3.6; me.vz = -Math.cos(me.a) * kmh / 3.6; me.gear = 3; R.camPos = null; R.camA = me.a; R.dbgCam = null; R.tick(dt); };
  const fw = (d) => [me.x - Math.sin(me.a) * d, me.z - Math.cos(me.a) * d];
  const side = (x, y, z, d, h, a, fov) => { R.dbgCam = [x + Math.cos(a) * d, y + h, z - Math.sin(a) * d, x, y + 0.8, z, fov || 50]; R.tick(0.0001); };
  const copsAway = () => R.cops.forEach((c, i) => { if (c !== me) { c.x = me.x + 500 + i * 30; c.z = me.z + 500; c.vx = c.vz = 0; } });
  const st = () => ({ calls: G.renderer.info.render.calls, n: F.n, t: +F.t.toFixed(2) });"""
with sync_playwright() as p:
    if WEBKIT: b = p.webkit.launch()
    else: b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=GL)
    ctx = b.new_context(viewport={"width": 915, "height": 412}, device_scale_factor=1 if WEBKIT else 1.25, is_mobile=not WEBKIT, has_touch=not WEBKIT)
    ctx.route("**/*", lambda r: r.continue_() if r.request.url.startswith(("http://127.0.0.1", "blob:", "data:")) else r.abort())
    pg = ctx.new_page()
    pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
    pg.on("pageerror", lambda e: errs.append("PAGEERROR " + str(e)))
    pg.goto(url, wait_until="load", timeout=180000)
    pg.wait_for_function("document.getElementById('loading').classList.contains('hidden')", timeout=180000)
    pg.evaluate("window.__G.raceCountdown(4242, 'gegich', true)"); pg.wait_for_timeout(6000)
    pg.evaluate("window.__G.Game.hold = true; window.__G.RACE.frozen = false; window.__G.PREF.cine = false")
    out = {}
    def ev(js):
        r = pg.evaluate("(() => { " + PRE + js + " })()")
        print(json.dumps(r, ensure_ascii=False), file=sys.stderr, flush=True)
        return r
    def shot(name):
        pg.screenshot(path=str(OUT / f"{Q}_{name}.jpg"), type="jpeg", quality=84, timeout=180000)
    def want(n): return ONLY is None or n in ONLY
    # 1. взрыв машины в 14 м впереди: вспышка, шар огня, искры, угли, дым, обломки, пыль кольцом, отсвет
    if want('boom'):
        ev("copsAway(); place(0); const p = fw(14); window.__b = [p[0], G.rwGroundH(p[0], p[1], 0), p[1]]; const t0 = performance.now(); R.boom(p[0], window.__b[1] + 0.8, p[1], 1); window.__bt = performance.now() - t0; return 0;")
        for name, sec in (('boom_01', 0.1), ('boom_05', 0.35), ('boom_12', 0.75), ('boom_25', 1.3)):
            out[name] = ev(f"run({sec}); const b = window.__b; R.dbgCam = [b[0] + 13, b[1] + 4.5, b[2] + 9, b[0], b[1] + 1.8, b[2], 55]; R.tick(0.0001); const r = st(); r.emitMs = +window.__bt.toFixed(2); r.light = +(R.siren.intensity / (4 * Math.PI)).toFixed(1); return r;")
            shot(name)
    # 2. удар о стену на скорости: искры, крошка стекла, пыль
    if want('crash'):
        out['crash'] = ev("place(0); const x = me.x - Math.sin(me.a) * 2.3, z = me.z - Math.cos(me.a) * 2.3; R.crashFx(me, 19, x, z); run(0.12); side(x, me.y, z, 4.2, 1.2, me.a + 1.2, 50); return st();"); shot('crash')
    # 3. дым шин в заносе (обычная камера за машиной)
    if want('drift'):
        out['drift'] = ev("place(85); run(0.3, { gas: 1 }); run(0.7, { gas: 1, hb: 1, left: 1 }); run(0.3, { gas: 1, left: 1 }); R.dbgCam = null; R.tick(0.0001); return st();"); shot('drift')
    # 4. пыль при приземлении
    if want('land'):
        out['land'] = ev("place(30); me.air = true; me.airT = 0.5; me.y += 3; me.vy = -13; for (let i = 0; i < 40 && me.air; i++) R.tick(dt); run(0.25); side(me.x, me.y, me.z, 8, 2.5, me.a + 1.4, 50); return st();"); shot('land')
    # 5. в канал: всплеск и водяная пыль
    if want('splash'):
        out['splash'] = ev("place(0); R.sink(me); run(0.35); side(me.x, 0, me.z, 9, 3, me.a + 1.3, 50); return st();"); shot('splash')
        ev("run(2.2); return 0;")
    # 6. стрельба пешком в стену: гильзы на асфальте, вспышка, пыль и крошка на стене
    if want('gun'):
        out['gun'] = ev("""copsAway(); place(0); G.raceDoor(R); run(1.0); const a = s[2], rx = Math.cos(a), rz = -Math.sin(a);
          me.x += -Math.sin(a) * 5; me.z += -Math.cos(a) * 5; me.y = G.rwGroundH(me.x, me.z, me.y + 1); let d = 0;
          for (; d < 60; d += 0.5) if (G.CAMW.blocked(me.x + rx * d, 2, me.z + rz * d)) break;
          R.footYaw = Math.atan2(-rx, -rz); R.footPitch = 0.05; keys({ fire: 1 }); for (let i = 0; i < 18; i++) R.tick(dt); keys({}); R.tick(dt);
          const y = R.footYaw, bx = -Math.sin(y), bz = -Math.cos(y), cx = me.x + Math.cos(y) * 2.6 - bx * 1.2, cz = me.z - Math.sin(y) * 2.6 - bz * 1.2;
          R.dbgCam = [cx, me.y + 1.4, cz, me.x + Math.cos(y) * 0.8, me.y + 0.5, me.z - Math.sin(y) * 0.8, 50]; R.tick(0.0001); const r = st(); r.wall = d; r.cas = F.cas.head; return r;"""); shot('gun')
        out['gun_wall'] = ev("""const y = R.footYaw, bx = -Math.sin(y), bz = -Math.cos(y); keys({ fire: 1 }); for (let i = 0; i < 6; i++) R.tick(dt); keys({});
          R.dbgCam = [me.x - bx * 2.5 + Math.cos(y) * 1.2, me.y + 1.9, me.z - bz * 2.5 - Math.sin(y) * 1.2, me.x + bx * 30, me.y + 1.5, me.z + bz * 30, 38]; R.tick(0.0001); return st();"""); shot('gun_wall')
        out['casings_rest'] = ev("""run(1.5); const y = R.footYaw, gx = me.x + Math.cos(y) * 1.4, gz = me.z - Math.sin(y) * 1.4;
          R.dbgCam = [gx + Math.cos(y) * 1.6, me.y + 0.9, gz - Math.sin(y) * 1.6, gx, me.y + 0.05, gz, 45]; R.tick(0.0001); return st();"""); shot('casings_rest')
        ev("G.raceDoor(R); run(0.8); return 0;")
    # 7. горящая машина трафика (огонь и чёрный дым) и пар из радиатора своей машины
    if want('fire'):
        out['fire'] = ev("""copsAway(); place(0); const T = R.traffic.filter((t) => !t.stolen && t.wreck <= 0).sort((a, b) => Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(b.x - me.x, b.z - me.z))[0];
          if (!T) return { found: false }; T.s0 = -1e9; R.trafficHit(T, 999); run(1.6); window.__T = T; side(T.x, 0, T.z, 9, 3, 0.7, 50); const r = st(); r.found = true; return r;"""); shot('fire')
    if want('steam'):
        out['steam'] = ev("place(0); me.hp = 62; run(1.2); side(me.x, me.y, me.z, 5.5, 1.6, me.a + 0.9, 50); return st();"); shot('steam')
        ev("me.hp = 100; return 0;")
    # 8. ядерка в 150 м: падение 4 с, потом по секундам с общего плана
    if want('nuke'):
        ev("""copsAway(); place(0); const p = fw(150); window.__n = [p[0], G.rwGroundH(p[0], p[1], 0), p[1]]; G.raceNuke(R, p[0], p[1], true);
          for (let i = 0; i < 4.0 / (1 / 15); i++) { copsAway(); R.tick(1 / 15); } return 0;""")
        prev = 0
        for name, sec in (('nuke_00', 0.12), ('nuke_05', 0.5), ('nuke_15', 1.5), ('nuke_04', 4), ('nuke_08', 8), ('nuke_16', 16), ('nuke_30', 30)):
            d = sec - prev; prev = sec
            out[name] = ev(f"""const t0 = performance.now(); let n = 0; for (let i = 0; i < {d} / (1 / 15); i++) {{ copsAway(); R.tick(1 / 15); n++; }}
              const b = window.__n, dx = me.x - b[0], dz = me.z - b[2], l = Math.hypot(dx, dz) || 1, D = 230;
              R.dbgCam = [b[0] + dx / l * D, b[1] + 26, b[2] + dz / l * D, b[0], b[1] + 48, b[2], 58]; R.tick(0.0001); const r = st(); r.msTick = +((performance.now() - t0) / Math.max(1, n)).toFixed(1);
              const B = R.nukeFx.list.find((q) => q.on); r.on = !!B; if (B) {{ r.ball = [+B.ball.position.y.toFixed(0), +B.ball.scale.x.toFixed(0)]; r.stem = +B.stem.scale.y.toFixed(0); }} r.flash = +(R.flashN || 0).toFixed(2); return r;""")
            shot(name)
        out['nuke_near'] = ev("""const b = window.__n; R.dbgCam = [b[0] + 60, b[1] + 3, b[2] + 50, b[0], b[1] + 30, b[2], 70]; R.tick(0.0001); return st();"""); shot('nuke_near')
    # ядерка с кино-камерой: общий план в замедлении (камера - обычная, ракурс ставит режиссёр)
    if want('nukecine'):
        ev("""G.PREF.cine = true; copsAway(); place(0); R.cine.reset(); const p = fw(95); G.raceNuke(R, p[0], p[1], true); for (let i = 0; i < 4.05 / dt; i++) { copsAway(); R.tick(dt); } return 0;""")
        for name, n in (('nukecine_1', 8), ('nukecine_2', 22), ('nukecine_3', 30)):
            out[name] = ev(f"""for (let i = 0; i < {n}; i++) {{ copsAway(); R.tick(dt); }} const r = st(); r.shot = R.cine.shot ? R.cine.shot.kind : null; r.k = +(R.slowK || 1).toFixed(2);
              r.cam = [R.cam.position.x, R.cam.position.y, R.cam.position.z].map((v) => +v.toFixed(0)); return r;""")
            shot(name)
        ev("G.PREF.cine = false; return 0;")
    # цена: выпуск частиц и кадр системы
    out['cost'] = ev("""const t0 = performance.now(); for (let i = 0; i < 200; i++) F.burst('spark', me.x, 2, me.z, '#ffd27a', 10, 6, 0.5, 2); const t1 = performance.now();
      for (let i = 0; i < 200; i++) R.fx.update(0.016); const t2 = performance.now(); return { emit10: +((t1 - t0) / 200).toFixed(4), update: +((t2 - t1) / 200).toFixed(4), cap: F.P[0].cap };""")
    b.close()
print(json.dumps({"q": Q, "webkit": WEBKIT, "res": out, "errors": [e for e in errs if 'Failed to load resource' not in e][:10]}, ensure_ascii=False, indent=1))
