"""Этап 8: песочница - открытый город пешком. Старт, 6 видов оружия по врагам, ближний бой, прицел, 1-е лицо,
прыжок, РПГ, посадка в машину и выход, ИИ врагов (стреляют и бьют), смерть и больница, полоски жизни и цифры урона,
вызовы отрисовки. Снимки - в out_dir.

python3 -I tools/test/sbx.py next/index.html out_dir [low|medium|high|ultra] [webkit] [сцены через запятую]
"""
import functools, http.server, json, os, socketserver, sys, threading, time
from pathlib import Path
from playwright.sync_api import sync_playwright

SRC = Path(sys.argv[1]).resolve(); OUT = Path(sys.argv[2]).resolve(); OUT.mkdir(parents=True, exist_ok=True)
Q = sys.argv[3] if len(sys.argv) > 3 else 'high'
WK = 'webkit' in sys.argv[4:]
NOBOTS = 'nobots' in sys.argv[4:]
ONLY = [a for a in sys.argv[4:] if a not in ('webkit', 'nobots')]
ONLY = ONLY[0].split(',') if ONLY else None
class Q0(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
h = functools.partial(Q0, directory=str(SRC.parent))
srv = socketserver.ThreadingTCPServer(("127.0.0.1", 0), h); srv.daemon_threads = True; threading.Thread(target=srv.serve_forever, daemon=True).start()
url = f"http://127.0.0.1:{srv.server_address[1]}/{SRC.name}#debug&q={Q}"
errors, res = [], {}
def want(n): return ONLY is None or n in ONLY

JS_FWD = """(d) => { const R = __G.RACE, m = R.me, y = R.footYaw; return [m.x - Math.sin(y) * d, m.z - Math.cos(y) * d]; }"""
JS_AHEAD = """(d) => { const R = __G.RACE, c = R.cam.position, v = R.cam.getWorldDirection(new __G.THREE.Vector3()), l = Math.hypot(v.x, v.z) || 1; return [c.x + v.x / l * d, c.z + v.z / l * d]; }"""

with sync_playwright() as p:
    if WK: b = p.webkit.launch()
    else: b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--autoplay-policy=no-user-gesture-required"])
    VW = os.environ.get("SBX_VP", "1100x520").split("x")  # SBX_VP=1600x900 - крупные снимки
    ctx = b.new_context(viewport={"width": int(VW[0]), "height": int(VW[1])}, device_scale_factor=1)
    ctx.route("**/*", lambda r: r.continue_() if r.request.url.startswith(("http://127.0.0.1", "blob:", "data:")) else r.abort())
    pg = ctx.new_page()
    pg.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    pg.on("pageerror", lambda e: errors.append("PAGEERROR " + str(e)))
    pg.goto(url, wait_until="load", timeout=180000); pg.wait_for_timeout(2500)
    pg.screenshot(path=str(OUT / "00_menu.png"))
    def ev(js, *a): return pg.evaluate(js, *a)
    def shot(n): step(1); pg.screenshot(path=str(OUT / (n + ".png")))
    def step(n):
        # кадры по 1/30 с без отрисовки, последний - с отрисовкой (в программной эмуляции FPS низкий - время по кадрам)
        ev("(n) => { const G = __G, real = G._rr || (G._rr = G.renderer.render); G.Game.hold = true; G.renderer.render = function () {}; for (let i = 0; i < n - 1; i++) G.RACE.tick(1 / 30); G.renderer.render = real; G.RACE.tick(1 / 30); }", max(1, int(n)))
    def wait_ready():
        for _ in range(240):
            if ev("() => !!(__G.RACE.active && !__G.RACE.frozen && __G.RACE.sbx)"): return True
            pg.wait_for_timeout(250)
        return False
    if NOBOTS: ev('() => { window.__noBots = 1; }')
    pg.wait_for_function("document.getElementById('loading').classList.contains('hidden')", timeout=240000)  # 9.2: модели людей .glb грузятся до 60 с
    pg.click('#startBtn'); ok = wait_ready(); pg.wait_for_timeout(1500)
    if not ok: print(json.dumps({'start': False, 'errors': errors[:20], 'state': ev("() => ({ active: __G.RACE.active, frozen: __G.RACE.frozen, sbx: __G.RACE.sbx, screen: __G.Game && __G.Game.screen })")}, ensure_ascii=False)); sys.exit(1)
    ev("() => { const R = __G.RACE; if (window.__noBots) { R.sbBots.forEach(b => b.h.root.visible = false); R.sbBots = []; } }")
    st = ev("() => { const R = __G.RACE, m = R.me; return { sbx: R.sbx, foot: m.foot, hp: m.hp, armor: m.armorF, w: R.ars && R.ars.w.id, bots: (R.sbBots || []).map(b => b.nick), parked: R.parked.length, cam: R.camMode, crowd: !!R.crowd }; }")
    res['start'] = dict(ok=ok, **st)
    shot('01_spawn')
    # свободная прогулка: бег, рывок, прыжок
    if want('move'):
        x0 = ev("() => [__G.RACE.me.x, __G.RACE.me.z]")
        pg.keyboard.down('KeyW'); step(36); v1 = ev("() => Math.hypot(__G.RACE.me.vx, __G.RACE.me.vz)")
        pg.keyboard.down('ShiftLeft'); step(27); v2 = ev("() => Math.hypot(__G.RACE.me.vx, __G.RACE.me.vz)")
        pg.keyboard.down('Space'); step(2); pg.keyboard.up('Space'); step(3); jy = ev("() => ({ jmp: __G.RACE.me.jmp, vy: __G.RACE.me.vy, y: __G.RACE.me.y })")
        shot('02_jump'); step(21); landed = ev("() => !__G.RACE.me.jmp")
        pg.keyboard.up('ShiftLeft'); pg.keyboard.up('KeyW'); step(12)
        x1 = ev("() => [__G.RACE.me.x, __G.RACE.me.z]")
        res['move'] = dict(run=round(v1, 2), sprint=round(v2, 2), jump=jy, landed=landed, moved=round(((x1[0] - x0[0]) ** 2 + (x1[1] - x0[1]) ** 2) ** 0.5, 1))
        # 9.1: бег на камеру и вбок без боя - торс не выкручивается (поворот spine_03 относительно таза < 0,5 рад)
        tw = "() => { const P = __G.RACE.person[__G.RACE.me.id], h = P && P.hero; if (!h) return 'нет героя: crowd=' + !!__G.RACE.crowd + ' keys=' + Object.keys(__G.RACE.person).join(); const B = h.bones, q = new (B.pelvis.quaternion.constructor)(), a = new (B.pelvis.quaternion.constructor)(); B.pelvis.getWorldQuaternion(q); B.spine_03.getWorldQuaternion(a); return +(q.angleTo(a)).toFixed(2); }"
        pg.keyboard.down('KeyW'); step(30); t0 = ev(tw); pg.keyboard.up('KeyW')
        if isinstance(t0, str): print('ГЕРОЙ:', t0, errors[:8], ev("() => ({ ready: __G.PPL && __G.PPL.ready, err: __G.PPL && String(__G.PPL.err), st: __G.PPL && Object.values(__G.PMODELS ? __G.PMODELS.status : {}).map(s => s.key + ':' + s.state + ':' + (s.err || '')) })")); t0 = 0  # тот же бег вперёд - отсчёт (у костей свои оси покоя)
        pg.keyboard.down('KeyS'); step(40); shot('02b_run_back'); t1 = abs(ev(tw) - t0); pg.keyboard.up('KeyS')
        pg.keyboard.down('KeyA'); step(30); shot('02c_run_side'); t2 = abs(ev(tw) - t0); pg.keyboard.up('KeyA'); step(10)
        res['twist'] = dict(back=t1, side=t2, ok=t1 < 0.4 and t2 < 0.4)
    # оружие: по очереди 1-6, враг впереди, огонь
    if want('weapons'):
        out = {}
        ev("() => { __G.RACE.foes.length = 0; __G.RACE.footPitch = -0.02; }")
        for i, wid in enumerate(['deagle', 'ak', 'shotgun']):
            pg.keyboard.press('Digit' + str(i + 3)); step(14)
            fx, fz = ev(JS_AHEAD, 9)
            fid = ev("([x, z]) => { const f = __G.sbxFoeSpawn(__G.RACE, 'bandit', x, z); f.hostile = false; f.T = Object.assign({}, f.T, { aggro: 0, sight: 0 }); return f.id; }", [fx, fz])
            step(6)
            ev("() => { __G.RACE.rmb = true; }"); step(12)
            hp0 = ev("(id) => __G.RACE.foes.find(f => f.id === id).hp", fid)
            ev("() => { __G.RACE.mouseFire = true; }"); step(11 if wid == 'ak' else 2)
            if wid != 'ak': ev("() => { __G.RACE.mouseFire = false; }"); step(4); shot('03_fire_' + wid)
            else: shot('03_fire_' + wid)
            ev("() => { __G.RACE.mouseFire = false; }"); step(15)
            hp1 = ev("(id) => { const f = __G.RACE.foes.find(f => f.id === id); return f ? f.hp : -1; }", fid)
            mag = ev("() => __G.RACE.ars.mag[__G.RACE.ars.cur]")
            out[wid] = dict(hp0=hp0, hp1=round(hp1, 1), mag=mag, dbg=ev("() => { const R = __G.RACE, A = R.ars; return [A.w.id, A.sw, A.cd, A.rel, A.mel, R.me.foot, R.me.wasted, R.me.down, R.jail, R.me.door, R.sbShots, R.paused, R.frozen]; }"))
            ev("() => { __G.RACE.rmb = false; __G.RACE.foes.length = 0; }")
        # перезарядка вручную и бесконечные патроны
        pg.keyboard.press('Digit4'); step(12)
        ev("() => { __G.RACE.mouseFire = true; }"); step(108); ev("() => { __G.RACE.mouseFire = false; }")
        out['ak_after_long_burst'] = ev("() => ({ mag: __G.RACE.ars.mag[3], rel: __G.RACE.ars.rel > 0, shots: __G.RACE.sbShots })")
        pg.keyboard.press('KeyR'); step(4); out['reload_key'] = ev("() => __G.RACE.ars.rel > 0"); shot('04_reload')
        step(66)
        res['weapons'] = out
    # ближний бой: кулаки (комбо) и нож, сильный удар
    if want('melee'):
        out = {}
        for key, wid in (('Digit1', 'fist'), ('Digit2', 'knife')):
            pg.keyboard.press(key); step(12)
            fx, fz = ev(JS_FWD, 1.3)
            fid = ev("([x, z]) => { const f = __G.sbxFoeSpawn(__G.RACE, 'thug', x, z); f.T = Object.assign({}, f.T, { aggro: 0, sight: 0, melee: Object.assign({}, f.T.melee, { dmg: [0, 0] }) }); return f.id; }", [fx, fz])
            hp0 = ev("(id) => __G.RACE.foes.find(f => f.id === id).hp", fid)
            for _ in range(3):
                ev("() => { __G.RACE.mouseFire = true; }"); step(2); ev("() => { __G.RACE.mouseFire = false; }"); step(9)
            shot('05_melee_' + wid)
            ev("() => { __G.RACE.rmb = true; }"); step(2); ev("() => { __G.RACE.rmb = false; }"); step(27)
            hp1 = ev("(id) => { const f = __G.RACE.foes.find(f => f.id === id); return f ? { hp: f.hp, st: f.st, knock: !!f.knock } : null; }", fid)
            out[wid] = dict(hp0=hp0, after=hp1)
            ev("() => { __G.RACE.foes.length = 0; }")
        res['melee'] = out
    # 1-е лицо
    if want('fps'):
        pg.keyboard.press('Digit4'); pg.keyboard.press('KeyC'); step(21)
        shot('06_fps_ak'); ev("() => { __G.RACE.rmb = true; }"); step(15); shot('06_fps_ak_aim')
        pg.keyboard.press('Digit3'); step(18); shot('06_fps_deagle')
        pg.keyboard.press('Digit5'); step(18); shot('06_fps_shotgun')
        pg.keyboard.press('Digit6'); step(18); shot('06_fps_rpg')
        pg.keyboard.press('Digit1'); step(15); ev("() => { __G.RACE.rmb = false; }"); step(10); shot('06_fps_guard'); pg.keyboard.press('Digit2'); step(15); shot('06_fps_knife'); pg.keyboard.press('Digit1'); step(15); ev("() => { __G.RACE.rmb = false; __G.RACE.mouseFire = true; }"); step(5); ev("() => { __G.RACE.mouseFire = false; }"); step(2); shot('06_fps_fist')
        res['fps'] = ev("() => ({ cam: __G.RACE.camMode, vm: !!(__G.SBX.vm && __G.SBX.vm.root.visible) })")
        pg.keyboard.press('KeyC'); step(15)
    # прицел из-за плеча и полоски врагов, цифры урона
    if want('aim'):
        pg.keyboard.press('Digit3'); step(9)
        ev("() => { const R = __G.RACE; R.foes.length = 0; }")
        for k, d in enumerate([12, 16, 20]):
            fx, fz = ev(JS_AHEAD, d)
            ev("([x, z, k]) => { const f = __G.sbxFoeSpawn(__G.RACE, ['thug','bandit','cop'][k], x + (k - 1) * 3, z); f.hostile = true; f.T = Object.assign({}, f.T, { gun: null, melee: Object.assign({}, f.T.melee, { dmg: [0, 0] }) }); }", [fx, fz, k])
        ev("() => { __G.RACE.rmb = true; }"); step(21)
        ev("() => { __G.RACE.mouseFire = true; }"); step(2); ev("() => { __G.RACE.mouseFire = false; }"); step(8)
        shot('07_aim_bars')
        res['dof'] = ev("() => { const P = __G.POST; return P.dof ? { on: P.dp.enabled, focus: +P.dof.cocMaterial.focusDistance.toFixed(2), range: +P.dof.cocMaterial.focusRange.toFixed(1), bokeh: +P.dof.bokehScale.toFixed(2) } : 'нет (пресет)'; }")  # 9.3
        res['aim'] = ev("() => ({ bars: [...document.querySelectorAll('.sb-hb')].filter(e => e.style.display !== 'none').length, nums: [...document.querySelectorAll('.sb-num')].filter(e => e.style.display !== 'none').map(e => e.textContent), fov: Math.round(__G.RACE.cam.fov) })")
        ev("() => { __G.RACE.rmb = false; __G.RACE.foes.length = 0; }")
    # РПГ: взрыв, отброс врагов
    if want('rpg'):
        pg.keyboard.press('Digit6'); step(12)
        fx, fz = ev(JS_AHEAD, 18)
        ev("([x, z]) => { for (let i = 0; i < 3; i++) { const f = __G.sbxFoeSpawn(__G.RACE, 'bandit', x + (i - 1) * 1.6, z); f.T = Object.assign({}, f.T, { aggro: 0, sight: 0 }); } }", [fx, fz])
        ev("() => { __G.RACE.footPitch = -0.12; __G.RACE.rmb = true; }"); step(15)
        ev("() => { __G.RACE.mouseFire = true; }"); step(2); ev("() => { __G.RACE.mouseFire = false; }")
        step(10); shot('08_rpg_hit'); step(15); shot('08_rpg_after')
        res['rpg'] = ev("() => ({ dead: __G.RACE.foes.filter(f => f.st === 'dead').length, knocked: __G.RACE.foes.filter(f => f.knock).length, all: __G.RACE.foes.length, rel: __G.RACE.ars.rel > 0 })")
        ev("() => { __G.RACE.rmb = false; }"); step(75)
    # ИИ: бандиты и гопники нападают сами
    if want('ai'):
        ev("() => { const R = __G.RACE; R.foes.length = 0; R.me.hp = 100; R.me.armorF = 50; }")
        fx, fz = ev(JS_AHEAD, 14)
        ev("([x, z]) => { __G.sbxFoeSpawn(__G.RACE, 'thug', x, z); __G.sbxFoeSpawn(__G.RACE, 'bandit', x + 2, z + 1); __G.sbxFoeSpawn(__G.RACE, 'gunner', x - 2, z + 2); }", [fx, fz])
        step(150); shot('09_ai')
        res['ai'] = ev("() => { const R = __G.RACE; return { hp: Math.round(R.me.hp), armor: Math.round(R.me.armorF), states: R.foes.map(f => f.type + ':' + f.st + (f.crouch ? '/crouch' : '')), hostile: R.foes.filter(f => f.hostile).length }; }")
    # смерть и больница
    if want('death'):
        ev("() => { const R = __G.RACE; R.me.armorF = 0; __G.RACE.me.lastDmg = 0; }")
        ev("() => { const R = __G.RACE; for (let i = 0; i < 12; i++) R.me.hp > 0 && (R.me.wasted || (window.__hurt = 1)); }")
        ev("() => { const R = __G.RACE; R.me.hp = 1; }")
        ev("() => { const R = __G.RACE; __G.sbxHurt(R, R.me, 500, 'shot'); }")
        step(18); shot('10_wasted'); w1 = ev("() => __G.RACE.me.wasted")
        step(108); w2 = ev("() => ({ wasted: __G.RACE.me.wasted, hp: __G.RACE.me.hp, foot: __G.RACE.me.foot, deaths: __G.RACE.sbDeaths })")
        res['death'] = dict(wasted=w1, after=w2)
    # машина: подойти, G - сесть, проехать, F - выйти
    if want('car'):
        ev("() => { const R = __G.RACE; R.foes.length = 0; const own = R.parked.find(P => P.own); res = !!own; if (own) { R.me.x = own.x + Math.cos(own.a) * 2.2; R.me.z = own.z - Math.sin(own.a) * 2.2; R.me.y = __G.rwGroundH(R.me.x, R.me.z, 2); } }")
        res['car_pre'] = ev("() => { const R = __G.RACE, own = R.parked.find(P => P.own); return { own: !!own, d: own ? Math.hypot(own.x - R.me.x, own.z - R.me.z) : -1, wasted: !!R.me.wasted, foot: R.me.foot }; }")
        step(9)
        pg.keyboard.press('KeyG'); step(45); inCar = ev("() => !__G.RACE.me.foot")
        pg.keyboard.down('KeyW'); step(75); spd = ev("() => Math.round(Math.hypot(__G.RACE.me.vx, __G.RACE.me.vz) * 3.6)"); shot('11_drive'); pg.keyboard.up('KeyW')
        ev("() => { const m = __G.RACE.me; m.vx = m.vz = 0; m.vF = 0; }"); step(3)
        pg.keyboard.press('KeyF'); step(45); onFoot = ev("() => __G.RACE.me.foot"); shot('12_exit')
        res['car'] = dict(inCar=inCar, kmh=spd, exitF=onFoot, weapon=ev("() => __G.RACE.ars.w.id"))
    # боты-игроки и вызовы отрисовки
    res['bots'] = ev("() => (__G.RACE.sbBots || []).map(b => ({ nick: b.nick, hp: Math.round(b.hp), w: b.wid, dead: b.dead }))")
    step(45)
    res['calls'] = ev("() => { const r = __G.renderer.info.render; return { calls: r.calls, tris: r.triangles }; }")
    shot('13_end')
    b.close()
res['errors'] = [e for e in errors if 'ERR_FAILED' not in e and 'net::' not in e and 'telegram' not in e.lower()][:20]
print(json.dumps(res, ensure_ascii=False, indent=1))
