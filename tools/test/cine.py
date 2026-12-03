"""Кино-камера в игре (этап 4.2): камера за машиной на ходу и в повороте, у стены и задом к стене (не заглядывает в дом),
ракурсы на прыжке с трамплина (в соло - с замедлением, полосы кадра), снесённая патрульная, ядерка, своя разбитая машина,
облёт в конце гонки, тряска от удара, камера пешком (прицел ближе), онлайн без замедления, выключатель в настройках.
Скриншоты - в папку, итог - JSON.

python3 -I tools/test/cine.py next/index.html /tmp/cine [high|medium|low] [webkit]
"""
import functools, http.server, json, socketserver, sys, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

SRC = Path(sys.argv[1]).resolve(); OUT = Path(sys.argv[2]); OUT.mkdir(parents=True, exist_ok=True)
Q = sys.argv[3] if len(sys.argv) > 3 else 'high'
WEBKIT = 'webkit' in sys.argv[4:]
class S(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.TCPServer(("127.0.0.1", 0), functools.partial(S, directory=str(SRC.parent))); threading.Thread(target=srv.serve_forever, daemon=True).start()
url = f"http://127.0.0.1:{srv.server_address[1]}/{SRC.name}#debug&q={Q}"
GL = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]
errs = []
PRE = """const G = window.__G, R = G.RACE, me = R.me, s = G.RW.spawnG, dt = 1 / 30, W = G.CAMW;
  const keys = (o) => { R.keys = Object.assign({}, o); };
  const run = (sec, o) => { keys(o || {}); for (let i = 0; i < sec / dt; i++) R.tick(dt); keys({}); };
  const place = (kmh, a, x, z) => { me.x = x === undefined ? s[0] : x; me.z = z === undefined ? s[1] : z; me.a = a === undefined ? s[2] : a; me.y = G.rwGroundH(me.x, me.z, 0); me.air = false; me.vy = 0; me.w = 0; me.st = 0; me.wreck = 0; me.hp = 100; me.sunk = 0; me.fly = 0;
    me.vx = -Math.sin(me.a) * kmh / 3.6; me.vz = -Math.cos(me.a) * kmh / 3.6; me.gear = 3; me.nitro = 1; R.camPos = null; R.camA = me.a; R.dbgCam = null; R.camYaw = R.camPitch = 0; R.cine.reset(); R.shk.reset(); R.tick(dt); };
  const cp = () => R.cam.position;
  const info = () => ({ cam: [+cp().x.toFixed(1), +cp().y.toFixed(1), +cp().z.toFixed(1)], inB: W.blocked(cp().x, cp().y, cp().z), see: G.rwLOS(cp().x, cp().y, cp().z, me.x, me.y + 1, me.z),
    shot: R.cine.shot ? R.cine.shot.kind + (R.cine.shot.var ? ':' + R.cine.shot.var : '') : null, w: +R.cine.w.toFixed(2), k: +(R.slowK || 1).toFixed(2), bars: document.body.classList.contains('cine'), fov: +R.cam.fov.toFixed(1),
    kmh: Math.round(Math.hypot(me.vx, me.vz) * 3.6), air: !!me.air, ended: !!R.ended, foot: !!me.foot });
  const copsAway = () => R.cops.forEach((c, i) => { if (c !== me) { c.x = me.x + 400 + i * 30; c.z = me.z + 400; c.vx = c.vz = 0; } });"""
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
    pg.evaluate("window.__G.Game.hold = true; window.__G.RACE.frozen = false; window.__G.PREF.cine = true; window.__G.PREF.shake = true")
    out = {}
    def shot(name):
        pg.screenshot(path=str(OUT / f"{Q}_{name}.jpg"), type="jpeg", quality=82, timeout=180000)
    def ev(js):
        r = pg.evaluate("(() => { " + PRE + js + " })()")
        print(json.dumps(r, ensure_ascii=False), file=sys.stderr, flush=True)
        return r
    # 1. обычная камера: прямо и в повороте
    out['chase'] = ev("copsAway(); place(90); run(1.5, { gas: 1 }); return info();"); shot('chase')
    out['turn'] = ev("place(75); run(1.0, { gas: 1, left: 1 }); return info();"); shot('turn')
    # 2. у стены: стена справа в 1,3 м, камеру «повернули пальцем» в стену; потом задом к стене
    out['wall'] = ev("""const a = s[2], rx = Math.cos(a), rz = -Math.sin(a); let d = 0;
      for (; d < 60; d += 0.25) if (W.blocked(s[0] + rx * d, 2, s[1] + rz * d)) break;
      if (d >= 60) return { found: false };
      place(0, a, s[0] + rx * (d - 1.6), s[1] + rz * (d - 1.6)); let bad = 0, blind = 0;
      for (let i = 0; i < 30; i++) { R.camYaw = -1.35; R.camIdle = 0; R.tick(dt); if (W.blocked(cp().x, cp().y, cp().z)) bad++; if (!G.rwLOS(cp().x, cp().y, cp().z, me.x, me.y + 1, me.z)) blind++; }
      const r = info(); r.found = true; r.bad = bad; r.blind = blind; r.arm = [+R.rig.dy.x.toFixed(2), +R.rig.dp.x.toFixed(2), +R.rig.len.x.toFixed(2)]; R.camYaw = 0; return r;""")
    if out['wall'].get('found'): shot('wall')
    out['back_wall'] = ev("""const a = s[2], rx = Math.cos(a), rz = -Math.sin(a); let d = 0;
      for (; d < 60; d += 0.25) if (W.blocked(s[0] + rx * d, 2, s[1] + rz * d)) break;
      if (d >= 60) return { found: false };
      const b = Math.atan2(rx, rz); // нос от стены: стена за спиной
      place(0, b, s[0] + rx * (d - 2.2), s[1] + rz * (d - 2.2)); let bad = 0, blind = 0;
      for (let i = 0; i < 30; i++) { R.tick(dt); if (W.blocked(cp().x, cp().y, cp().z)) bad++; if (!G.rwLOS(cp().x, cp().y, cp().z, me.x, me.y + 1, me.z)) blind++; }
      const r = info(); r.found = true; r.bad = bad; r.blind = blind; r.arm = [+R.rig.dy.x.toFixed(2), +R.rig.dp.x.toFixed(2), +R.rig.len.x.toFixed(2)]; return r;""")
    if out['back_wall'].get('found'): shot('back_wall')
    # 3. прыжки с ближайшего трамплина: три раза (ракурсы выбираются случайно), кадр в полёте и после приземления
    JUMP = """const rp = G.RW.ramps.slice().sort((a, b) => Math.hypot(a.x - s[0], a.z - s[1]) - Math.hypot(b.x - s[0], b.z - s[1]))[0];
      if (!rp) return { found: false };
      copsAway(); place(0);
      me.a = Math.atan2(-rp.fx, -rp.fz); me.x = rp.x - rp.fx * (rp.len / 2 + 14); me.z = rp.z - rp.fz * (rp.len / 2 + 14); me.y = G.rwGroundH(me.x, me.z, 0);
      me.vx = rp.fx * 30; me.vz = rp.fz * 30; me.w = 0; me.air = false; R.camPos = null; R.camA = me.a; R.cine.cool.jump = 0; R.cine.cool.slow = 0;
      let air = -1, minK = 1, seen = null, blocked = 0, frames = 0;
      for (let i = 0; i < 200; i++) { keys({ gas: 1 }); R.tick(dt); frames++; minK = Math.min(minK, R.slowK || 1); if (R.cine.shot && !seen) seen = { kind: R.cine.shot.kind, v: R.cine.shot.var, epic: R.cine.shot.epic, T: +R.cine.shot.T.toFixed(2), water: R.cine.shot.water };
        if (R.cine.shot && W.blocked(cp().x, cp().y, cp().z)) blocked++;
        if (me.air && air < 0) air = i; if (air >= 0 && i - air >= STOP) break; }
      keys({}); const r = info(); r.found = true; r.seen = seen; r.minK = +minK.toFixed(2); r.blocked = blocked; r.frames = frames; return r;"""
    for n in range(3):
        out[f'jump{n}_air'] = ev(JUMP.replace('STOP', '9'))
        if out[f'jump{n}_air'].get('found'): shot(f'jump{n}_air')
        out[f'jump{n}_end'] = ev("""for (let i = 0; i < 120; i++) { keys({ gas: 1 }); R.tick(dt); if (!R.cine.shot && !me.air) break; } keys({});
          const r = info(); r.slowNow = +(R.slowK || 1).toFixed(2); return r;""")
    # 4. патрульную разнесло рядом: ракурс на обломки с замедлением
    out['takedown'] = ev("""place(60); const c = R.cops[0]; c.x = me.x - Math.sin(me.a) * 14; c.z = me.z - Math.cos(me.a) * 14; c.y = me.y; c.vx = c.vz = 0; c.hp = 1; c.wreck = 0; c.armor = 0;
      R.damage(c, 999, 'test'); let minK = 1; for (let i = 0; i < 9; i++) { R.tick(dt); minK = Math.min(minK, R.slowK || 1); } const r = info(); r.minK = +minK.toFixed(2); return r;""")
    shot('takedown')
    out['takedown_after'] = ev("for (let i = 0; i < 60; i++) R.tick(dt); return info();")
    # 5. ядерка в 90 м: общий план, гриб растёт, замедление
    out['nuke_fall'] = ev("""copsAway(); place(40); G.raceNuke(R, me.x - Math.sin(me.a) * 70 + 50, me.z - Math.cos(me.a) * 70, true); for (let i = 0; i < 4.05 / dt; i++) R.tick(dt); return info();""")
    out['nuke1'] = ev("let minK = 1; for (let i = 0; i < 12; i++) { R.tick(dt); minK = Math.min(minK, R.slowK || 1); } const r = info(); r.minK = +minK.toFixed(2); r.shake = +R.shk.level().toFixed(3); return r;"); shot('nuke1')
    out['nuke2'] = ev("for (let i = 0; i < 30; i++) R.tick(dt); return info();"); shot('nuke2')
    out['nuke_end'] = ev("for (let i = 0; i < 90; i++) R.tick(dt); return info();")
    # 6. своя машина в хлам (полиция далеко): облёт вокруг обломков, после возрождения - обычная камера
    out['wreck'] = ev("""for (let i = 0; i < 400; i++) { if (!R.nukes.length) break; R.tick(dt); }
      copsAway(); place(30); me.armor = 0; R.damage(me, 999, 'test'); for (let i = 0; i < 24; i++) { copsAway(); R.tick(dt); } return info();"""); shot('wreck')
    out['wreck_after'] = ev("for (let i = 0; i < 130; i++) { copsAway(); R.tick(dt); } const r = info(); r.wreckLeft = +(me.wreck || 0).toFixed(2); return r;")
    # 7. тряска: удар в бок - толчок и затухание
    out['shake'] = ev("""place(50); R.crashFx(me, 22, me.x + 1.2, me.z); R.tick(dt); R.tick(dt); const a = +R.shk.level().toFixed(3);
      for (let i = 0; i < 60; i++) R.tick(dt); return { peak: a, after2s: +R.shk.level().toFixed(4), events: R.shk.ev.length };""")
    # 8. онлайн (время общее): ракурс есть, замедления нет; выключатель в настройках - ни ракурса, ни замедления
    out['online_jump'] = ev("R.solo = false; R.list.forEach((c) => { c.heard = performance.now() + 1e7; }); " + JUMP.replace('STOP', '9').replace("return r;", "R.solo = true; return r;"))
    ev("for (let i = 0; i < 90; i++) { R.tick(dt); if (!R.cine.shot && !me.air) break; } return 0;")
    out['off_jump'] = ev("G.PREF.cine = false; " + JUMP.replace('STOP', '9').replace("return r;", "G.PREF.cine = true; return r;"))
    ev("for (let i = 0; i < 90; i++) { R.tick(dt); if (!me.air) break; } return 0;")
    # 9. пешком: из-за плеча; с прицелом - ближе и уже
    out['foot'] = ev("""copsAway(); place(0); G.raceDoor(R); for (let i = 0; i < 40; i++) R.tick(dt); run(0.8, { gas: 1 }); return info();"""); shot('foot')
    out['foot_aim'] = ev("""keys({ fire: 1 }); for (let i = 0; i < 20; i++) R.tick(dt); const r = info(); r.firing = R.firing; keys({}); return r;"""); shot('foot_aim')
    ev("G.raceDoor(R); for (let i = 0; i < 30; i++) R.tick(dt); return 0;")
    # 10. конец гонки: облёт (результаты не показываем, чтобы не закрыли кадр)
    out['finale'] = ev("""R.ended = false; copsAway(); place(50); R.showResult = function () {}; R.end('gegich', 'time', true); let minK = 1; for (let i = 0; i < 30; i++) { R.tick(dt); minK = Math.min(minK, R.slowK || 1); } const r = info(); r.minK = +minK.toFixed(2); return r;"""); shot('finale')
    out['finale2'] = ev("for (let i = 0; i < 60; i++) R.tick(dt); const r = info(); r.ang = R.cine.shot ? +R.cine.shot.ang.toFixed(2) : null; return r;"); shot('finale2')
    # цена кадра камеры (без отрисовки)
    out['camMs'] = ev("""R.ended = false; R.cine.reset(); place(80); const t0 = performance.now(); for (let i = 0; i < 300; i++) R.camera(dt, dt); return +((performance.now() - t0) / 300).toFixed(4);""")
    b.close()
print(json.dumps({"q": Q, "webkit": WEBKIT, "res": out, "errors": [e for e in errs if 'Failed to load resource' not in e][:10]}, ensure_ascii=False, indent=1))
