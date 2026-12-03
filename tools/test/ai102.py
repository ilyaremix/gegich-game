"""Этап 10.2: ИИ умнее. Банда не нападает с порога (гоп-стоп, предупреждения), навёл ствол - сначала предупреждают, потом вся банда в бой
и обходит с флангов; полиция при одной звезде задерживает, а не стреляет; полиция стреляет в стреляющих бандитов; прохожие под прицелом
поднимают руки, от выстрелов пригибаются и бегут, потом звонят в полицию. Снимки - в out_dir.

python3 -I tools/test/ai102.py next/index.html out_dir [low|medium|high|ultra]
"""
import functools, http.server, json, os, socketserver, sys, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

SRC = Path(sys.argv[1]).resolve(); OUT = Path(sys.argv[2]).resolve(); OUT.mkdir(parents=True, exist_ok=True)
Q = sys.argv[3] if len(sys.argv) > 3 else 'high'
class Q0(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
h = functools.partial(Q0, directory=str(SRC.parent))
srv = socketserver.ThreadingTCPServer(("127.0.0.1", 0), h); srv.daemon_threads = True; threading.Thread(target=srv.serve_forever, daemon=True).start()
url = f"http://127.0.0.1:{srv.server_address[1]}/{SRC.name}#debug&q={Q}"
errors, res = [], {}

with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
    ctx = b.new_context(viewport={"width": 1100, "height": 520}, device_scale_factor=1)
    ctx.route("**/*", lambda r: r.continue_() if r.request.url.startswith(("http://127.0.0.1", "blob:", "data:")) else r.abort())
    pg = ctx.new_page()
    pg.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    pg.on("pageerror", lambda e: errors.append("PAGEERROR " + str(e)))
    pg.goto(url, wait_until="load", timeout=180000); pg.wait_for_timeout(2500)
    def ev(js, *a): return pg.evaluate(js, *a)
    def step(n):
        ev("(n) => { const G = __G, real = G._rr || (G._rr = G.renderer.render); G.Game.hold = true; G.renderer.render = function () {}; for (let i = 0; i < n - 1; i++) G.RACE.tick(1 / 30); G.renderer.render = real; G.RACE.tick(1 / 30); }", max(1, int(n)))
    def shot(n): step(1); pg.screenshot(path=str(OUT / (n + ".png")))
    pg.wait_for_function("document.getElementById('loading').classList.contains('hidden')", timeout=240000)
    pg.click('#startBtn')
    pg.wait_for_function("window.__G && __G.RACE.active && !__G.RACE.frozen && __G.RACE.sbx", timeout=120000); pg.wait_for_timeout(1200)
    # чистый эксперимент: без ботов и чужих врагов, режиссёр не подсаживает новых
    ev("() => { const R = __G.RACE; R.sbBots.forEach(b => b.h.root.visible = false); R.sbBots = []; R.foes.length = 0; R.sbD.gangT = 1e9; R.sbD.lawT = 1e9; }")
    FOES = "() => __G.RACE.foes.map(f => ({ id: f.id, t: f.type, st: f.st, h: f.hostile, mood: +f.mood.toFixed(2), d: +Math.hypot(f.x - __G.RACE.me.x, f.z - __G.RACE.me.z).toFixed(1), gang: f.gang, tgt: f.tgtId || null, flank: f.flank }))"
    SPAWN = "([t, dx, dz, g]) => { const R = __G.RACE, m = R.me, f = __G.sbxFoeSpawn(R, t, m.x + dx, m.z + dz, { x: m.x + dx, z: m.z + dz }, g); return f.id; }"
    def place_open():
        # точка на улице с обзором: идём к ближайшему месту, где свободно вокруг
        ev("() => { const R = __G.RACE, m = R.me; const s = __G.sbxSpot(R, 0, 30, false); if (s) { m.x = s[0]; m.z = s[1]; m.y = __G.rwGroundH(m.x, m.z, 2); } }")
    place_open()
    hp0 = ev("() => __G.RACE.me.hp")
    # 1. банда рядом: не нападает 10 с; гопник подходит с гоп-стопом
    ev("() => __G.sbxSelect(__G.RACE, 0)")
    ids = [ev(SPAWN, ['bandit', 9, 6, 501]), ev(SPAWN, ['gunner', 11, 8, 501]), ev(SPAWN, ['thug', -8, 6, 502])]
    ev("() => { __G.RACE.foes.forEach(f => { if (f.type === 'thug') f.mugCd = 0; }); }")
    step(150)
    res['calm'] = {'hp_lost': round(hp0 - ev("() => __G.RACE.me.hp"), 1), 'foes': ev(FOES)}
    ev("() => { const R = __G.RACE, m = R.me, f = R.foes.find(q => q.type === 'thug'); if (f) R.dbgCam = [m.x + 3.5, m.y + 2.2, m.z + 3.5, (m.x + f.x) / 2, m.y + 1.1, (m.z + f.z) / 2, 55]; }")
    shot('01_gopstop'); ev("() => { __G.RACE.dbgCam = null; }")
    # 2. уйти от гопника: отстаёт и не нападает
    ev("() => { const R = __G.RACE, m = R.me, f = R.foes.find(q => q.type === 'thug'); if (f) { m.x = f.x + 22; m.z = f.z; m.y = __G.rwGroundH(m.x, m.z, 2); } }"); step(120)
    res['gopstop_left'] = ev("() => { const f = __G.RACE.foes.find(q => q.type === 'thug'); return f ? { st: f.st, h: f.hostile, d: +Math.hypot(f.x - __G.RACE.me.x, f.z - __G.RACE.me.z).toFixed(1) } : null; }")
    ev("() => { const R = __G.RACE; R.foes = R.foes.filter(q => q.type !== 'thug'); const m = R.me, b = R.foes.find(q => q.type === 'bandit'); if (b) { m.x = b.x - 14; m.z = b.z - 6; m.y = __G.rwGroundH(m.x, m.z, 2); } }")
    # 3. навести ствол на бандита: предупреждение, потом бой всей бандой
    ev("() => { const R = __G.RACE; __G.sbxSelect(R, 3); R.rmb = true; }")
    hp1 = ev("() => __G.RACE.me.hp")
    said = []
    for k in range(12):
        ev("() => { const R = __G.RACE, f = R.foes.find(q => q.type === 'bandit'), c = R.cam.position; if (!f) return; R.footYaw = Math.atan2(-(f.x - c.x), -(f.z - c.z)); R.footPitch = Math.atan2(f.y + 1.2 - c.y, Math.hypot(f.x - c.x, f.z - c.z)); }")
        step(20)
        said.append(ev("() => { const R = __G.RACE; return R.sayN && R.say && R.say.visible ? 1 : 0; }"))
    res['aim'] = {'aimAt': ev("() => __G.RACE.sbAimAt"), 'foes': ev(FOES), 'hp_lost': round(hp1 - ev("() => __G.RACE.me.hp"), 1)}
    ev("() => { __G.RACE.rmb = false; }")
    shot('02_gang_fights')
    # 4. полиция, одна звезда: задерживает, не стреляет
    ev("() => { const R = __G.RACE; R.foes.length = 0; R.me.hp = 100; R.me.armorF = 50; __G.sbxSelect(R, 0); R.city.W._set(1.3); }")
    ev(SPAWN, ['cop', 14, 4, -1]); ev(SPAWN, ['cop', 16, -3, -1])
    hp2 = ev("() => __G.RACE.me.hp"); jail = False
    for k in range(20):
        step(15)
        if ev("() => __G.RACE.jail > 0"): jail = True; break
    res['arrest'] = {'stars': ev("() => __G.RACE.city.W.stars"), 'jailed': jail, 'hp_lost': round(hp2 - ev("() => __G.RACE.me.hp"), 1), 'foes': ev(FOES)}
    shot('03_arrest')
    step(200)  # отсидка
    # 5. полиция против банды: бандит стреляет (по боту-мишени) - ППС его берёт
    ev("() => { const R = __G.RACE; R.foes.length = 0; R.city.W.heat = 0; R.city.W.stars = 0; R.city.W.state = 'calm'; R.jail = 0; }")
    place_open()
    bid = ev(SPAWN, ['bandit', 22, 0, 503]); cid = ev(SPAWN, ['cop', 4, 6, -1])
    res['cvg0'] = ev(FOES)
    ev("(id) => { const R = __G.RACE, f = R.foes.find(q => q.id === id); f.hostile = true; f.alertT = 30; f.fired = R.t; f.mood = 1; }", bid)
    shots = 0
    for k in range(20):
        ev("(id) => { const R = __G.RACE, f = R.foes.find(q => q.id === id); if (f && f.st !== 'dead') f.fired = R.t; }", bid)
        step(15)
    res['cop_vs_gang'] = {'foes': ev(FOES), 'bandit_hp': ev("(id) => { const f = __G.RACE.foes.find(q => q.id === id); return f ? Math.round(f.hp) : null; }", bid), 'cop_tgt': ev("(id) => { const f = __G.RACE.foes.find(q => q.id === id); return f ? f.tgtId || null : null; }", cid)}
    # 6. прохожие: под прицелом - руки вверх и бегут; выстрел - пригнулись, побежали; потом звонят
    ev("() => { const R = __G.RACE, m = R.me; R.foes.length = 0; let k = 0; R.npcs.forEach(n => { if (n.st === 'off' || k > 5) return; n.st = 'walk'; n.x = m.x + 3 + k * 1.6; n.z = m.z - 8; n.y = m.y; n.cw = 0; n.next = null; k++; }); __G.sbxSelect(R, 3); R.rmb = true; const n0 = R.npcs.find(n => n.st === 'walk' && Math.abs(n.z - (m.z - 8)) < 0.1); if (n0) { const c = R.cam.position; R.footYaw = Math.atan2(-(n0.x - c.x), -(n0.z - c.z)); R.footPitch = Math.atan2(n0.y + 1.1 - c.y, Math.hypot(n0.x - c.x, n0.z - c.z)); window.__ped = R.npcs.indexOf(n0); } }")
    for k in range(4):
        ev("() => { const R = __G.RACE, n0 = R.npcs[window.__ped], c = R.cam.position; if (!n0) return; R.footYaw = Math.atan2(-(n0.x - c.x), -(n0.z - c.z)); R.footPitch = Math.atan2(n0.y + 1.1 - c.y, Math.hypot(n0.x - c.x, n0.z - c.z)); }"); step(5)
    res['ped_aim'] = ev("() => { const n = __G.RACE.npcs[window.__ped]; return n ? { st: n.st, clip: n.clip, next: !!n.next } : null; }")
    ev("() => { const R = __G.RACE, m = R.me, f = m.a; R.dbgCam = [m.x - 2, m.y + 1.7, m.z + 2.5, m.x + 4, m.y + 1.2, m.z - 8, 55]; }"); shot('04_hands_up'); ev("() => { __G.RACE.dbgCam = null; }")
    ev("() => { __G.RACE.rmb = false; __G.RACE.mouseFire = true; }"); step(4); ev("() => { __G.RACE.mouseFire = false; }"); step(10)
    res['ped_shot'] = ev("() => { const R = __G.RACE, m = R.me; const N = R.npcs.filter(n => n.st !== 'off' && Math.hypot(n.x - m.x, n.z - m.z) < 30); return { n: N.length, crouch: N.filter(n => n.clip === 'crouch').length, flee: N.filter(n => n.st === 'flee').length, scared: N.filter(n => n.clip === 'scared').length }; }")
    step(240)
    res['ped_call'] = ev("() => { const R = __G.RACE; return R.npcs.filter(n => n.st === 'stand' && n.clip === 'phone').length; }")
    res['calls'] = ev("() => __G.renderer.info.render.calls")
    b.close()
res['errors'] = [e for e in errors if 'GL Driver' not in e and 'ERR_FAILED' not in e][:20]
print(json.dumps(res, ensure_ascii=False, indent=1))
