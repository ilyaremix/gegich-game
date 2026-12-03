"""Физика (этап 3.3) в игре: управление (Shift и пробел, на телефоне - газ два раза, спидометр, тормоз в повороте)
и скриншоты: занос с ручником, крен в повороте, клевок при торможении, машина на бордюре, нитро, грузовик в повороте.
Камера - обычная (из-за машины), стены на время сцен выключены, чтобы занос не упёрся в дом.

python3 -I tools/test/drift.py next/index.html /tmp/drift [high|medium|low]
"""
import functools, http.server, json, socketserver, sys, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

SRC = Path(sys.argv[1]).resolve(); OUT = Path(sys.argv[2]); OUT.mkdir(parents=True, exist_ok=True)
Q = sys.argv[3] if len(sys.argv) > 3 else 'high'
class S(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.TCPServer(("127.0.0.1", 0), functools.partial(S, directory=str(SRC.parent))); threading.Thread(target=srv.serve_forever, daemon=True).start()
url = f"http://127.0.0.1:{srv.server_address[1]}/{SRC.name}#debug&q={Q}"
GL = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]
errs = []
# общая часть: поставить машину на старт (вдоль Невского), разогнать, прогнать кадры с клавишами
PRE = """const G = window.__G, R = G.RACE, me = R.me, s = G.RW.spawnG, dt = 1 / 30;
  const keys = (o) => { R.keys = Object.assign({}, o); };
  const run = (sec, o) => { keys(o || {}); for (let i = 0; i < sec / dt; i++) R.tick(dt); R._last = o || {}; keys({}); };
  const place = (kmh, a) => { me.x = s[0]; me.z = s[1]; me.a = a === undefined ? s[2] : a; me.y = G.rwGroundH(me.x, me.z, 0); me.air = false; me.w = 0; me.st = 0;
    me.vx = -Math.sin(me.a) * kmh / 3.6; me.vz = -Math.cos(me.a) * kmh / 3.6; me.gear = 3; me.hp = 100; me.nitro = 1; R.camPos = null; R.camA = me.a; R.dbgCam = null; R.tick(dt); };
  const A = (d, h, da) => { const a = me.a + da, x = me.x - Math.sin(a) * d, z = me.z - Math.cos(a) * d; return [x, me.y + h, z, me.x, me.y + 0.7, me.z, 44]; };
  const deg = (v) => Math.round(v * 57.3 * 10) / 10;"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=GL)
    ctx = b.new_context(viewport={"width": 915, "height": 412}, device_scale_factor=1.5, is_mobile=True, has_touch=True)
    ctx.route("**/*", lambda r: r.continue_() if r.request.url.startswith(("http://127.0.0.1", "blob:", "data:")) else r.abort())
    pg = ctx.new_page()
    pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
    pg.on("pageerror", lambda e: errs.append("PAGEERROR " + str(e)))
    pg.goto(url, wait_until="load", timeout=120000)
    pg.wait_for_function("document.getElementById('loading').classList.contains('hidden')", timeout=120000)
    pg.evaluate("window.__G.raceCountdown(4242, 'gegich', true)"); pg.wait_for_timeout(6000)
    pg.evaluate("window.__G.Game.hold = true; window.__G.RACE.frozen = false; window.__G.RACE.collide = function () {}")
    res = {}
    # 1. управление на телефоне: двойное нажатие на газ, спидометр (и что в него можно попасть пальцем), тормоз в повороте
    res['touch'] = pg.evaluate("""(() => { const R = window.__G.RACE, g = document.getElementById('pGas'), sp = document.getElementById('rSpeed'), o = {};
      const ev = (el, t) => el.dispatchEvent(new PointerEvent(t, { bubbles: true, pointerId: 7, pointerType: 'touch' }));
      ev(g, 'pointerdown'); ev(g, 'pointerup'); ev(g, 'pointerdown'); o.dblGas = !!R.tc.nitro && !!R.input().nitro; ev(g, 'pointerup'); o.afterUp = !!R.tc.nitro;
      const r = sp.getBoundingClientRect(), hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); o.speedoHit = !!hit && sp.contains(hit);
      ev(sp, 'pointerdown'); o.speedo = !!R.input().nitro && R.input().gas === 1; ev(sp, 'pointerup'); o.speedoOff = !R.tc.nitro && !R.tc.gas;
      const me = R.me; me.vx = -Math.sin(me.a) * 20; me.vz = -Math.cos(me.a) * 20; me.vF = 20; R.tc.brake = true; R.tc.left = true;
      const i = R.input(); o.touchHb = i.hb === true && i.brake < 1; R.tc = {}; me.vx = me.vz = 0; me.vF = 0;
      return o; })()""")
    pg.keyboard.down('Shift'); res['shiftNitro'] = pg.evaluate("window.__G.RACE.input().nitro"); pg.keyboard.up('Shift')
    pg.keyboard.down(' '); res['spaceHb'] = pg.evaluate("window.__G.RACE.input().hb"); pg.keyboard.up(' ')
    shots = [
        # name, сценарий (JS), камера: null - обычная из-за машины, иначе [d, h, da] вокруг машины
        ('drift', "place(85); run(0.3, { gas: 1 }); run(0.55, { gas: 1, hb: 1, left: 1 }); run(0.35, { gas: 1, left: 1 });", None),
        ('drift_side', "", [9, 3.2, 0.9]),
        ('roll', "place(70); run(0.7, { gas: 1, right: 1 });", [-8, 1.4, -0.35]),
        ('brake', "place(100); run(0.22, { brake: 1 });", [7.5, 1.1, 1.5708]),
        ('nitro', "place(90); run(1.0, { gas: 1, nitro: 1 });", None),
    ]
    out = {}
    for name, js, cam in shots:
        camjs = 'null' if cam is None else f"A({cam[0]}, {cam[1]}, {cam[2]})"
        r = pg.evaluate("(() => { " + PRE + js + f""" const c = {camjs}; R.dbgCam = c; keys(R._last || {{}}); R.tick(0.001); R.tick(0.001); keys({{}});
          return {{ kmh: Math.round(Math.hypot(me.vx, me.vz) * 3.6), beta: deg(me.beta || 0), roll: deg(me.roll), pitch: deg(me.pitch), nOn: !!me.nOn, nitro: +(me.nitro || 0).toFixed(2) }}; }})()""")
        pg.screenshot(path=str(OUT / f"{Q}_{name}.jpg"), type="jpeg", quality=85, timeout=180000); out[name] = r
    # бордюр: от старта вправо до края тротуара, ставим машину так, чтобы правые колёса стояли на бордюре
    curb = pg.evaluate("""(() => { """ + PRE + """
      const ang = s[2], rx = Math.cos(ang), rz = -Math.sin(ang); let sd = 0;
      for (; sd < 30; sd += 0.25) if (G.rwGroundH(s[0] + rx * sd, s[1] + rz * sd, 0) > 0.05) break;
      if (sd >= 30) return { found: false };
      G.PREF.autogas = false; me.x = s[0] + rx * (sd - 0.1); me.z = s[1] + rz * (sd - 0.1); me.a = ang; me.vx = me.vz = 0; me.w = 0; me.st = 0;
      me.y = G.rwGroundH(me.x, me.z, 0); me.roll = me.pitch = me.rollV = me.pitchV = 0;
      for (let i = 0; i < 45; i++) R.tick(dt);
      const g = G.carGround(me, me.M); R.dbgCam = A(-7.5, 1.0, -0.2); R.tick(0.001); R.tick(0.001);
      return { found: true, roll: deg(me.roll), h: Array.from(g.h).map((v) => +v.toFixed(2)), wheelsY: me.M.wheels.map((w) => +w.position.y.toFixed(2)) }; })()""")
    if curb.get('found'): pg.screenshot(path=str(OUT / f"{Q}_curb.jpg"), type="jpeg", quality=85, timeout=180000)
    out['curb'] = curb
    # трамплин: разгон на ближайший к старту трамплин, кадр в полёте (нос по траектории)
    jump = pg.evaluate("""(() => { """ + PRE + """
      const rp = G.RW.ramps.slice().sort((a, b) => Math.hypot(a.x - s[0], a.z - s[1]) - Math.hypot(b.x - s[0], b.z - s[1]))[0];
      if (!rp) return { found: false };
      me.a = Math.atan2(-rp.fx, -rp.fz); me.x = rp.x - rp.fx * (rp.len / 2 + 10); me.z = rp.z - rp.fz * (rp.len / 2 + 10); me.y = G.rwGroundH(me.x, me.z, 0);
      me.vx = rp.fx * 25; me.vz = rp.fz * 25; me.w = 0; me.air = false; R.camPos = null; R.camA = me.a;
      let tAir = -1; for (let i = 0; i < 90; i++) { keys({ gas: 1 }); R.tick(dt); if (me.air && me.vy < 2 && tAir < 0) { tAir = i * dt; break; } } keys({});
      R.dbgCam = A(9, 1.5, 1.4); R.tick(0.001); R.tick(0.001);
      return { found: true, air: !!me.air, y: +me.y.toFixed(1), vy: +(me.vy || 0).toFixed(1), pitch: deg(me.pitch), t: tAir }; })()""")
    if jump.get('found'): pg.screenshot(path=str(OUT / f"{Q}_jump.jpg"), type="jpeg", quality=85, timeout=180000)
    out['jump'] = jump
    # грузовик: угнать КамАЗ (поставить рядом) и войти в поворот на скорости - нос плывёт, без разворота
    truck = pg.evaluate("""(() => { """ + PRE + """
      place(0); me.vx = me.vz = 0; G.raceDoor(R); R.tick(dt);
      const T = R.traffic.find((t) => !t.stolen && t.m.userData.type === 'kamaz'); if (!T) { if (me.foot) G.raceDoor(R); return { found: false }; }
      T.s0 = -1e9; T.x = me.x + 2; T.z = me.z; R.tick(dt); T.x = me.x + 2; T.z = me.z; G.raceDoor(R); R.tick(dt);
      me.x = s[0]; me.z = s[1]; me.a = s[2]; me.vx = -Math.sin(me.a) * 22; me.vz = -Math.cos(me.a) * 22; me.w = 0; R.camPos = null; R.camA = me.a;
      run(0.9, { gas: 1, left: 1 }); R.dbgCam = null; R.tick(0.001);
      return { found: true, type: me.spec.n, kmh: Math.round(Math.hypot(me.vx, me.vz) * 3.6), beta: deg(me.beta || 0), roll: deg(me.roll) }; })()""")
    if truck.get('found'): pg.screenshot(path=str(OUT / f"{Q}_truck.jpg"), type="jpeg", quality=85, timeout=180000)
    out['truck'] = truck
    b.close()
res['shots'] = out
print(json.dumps({"q": Q, "res": res, "errors": [e for e in errs if 'Failed to load resource' not in e][:10]}, ensure_ascii=False, indent=1))
