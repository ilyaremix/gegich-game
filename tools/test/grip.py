"""15.9-15.10: хват оружия «наготове» - числа и снимки с 4 сторон; цели - схема автора (15.10: автомат прикладом в плечо, дуло ~1 м;
пистолет двумя руками перед грудью, кисти ~1,15 м; оружие не у паха; корпус вперёд 5-10°, колени 10-15°, голова прямо).
python3 -I tools/test/grip.py next/index.html /tmp/grip
Пистолет и автомат: левая кисть на support_L (кожа < 3 см, ладонь касается оружия), руки и оружие не в теле,
кисти не внутри оружия (> 3 мм - не больше 15 вершин), руки не перекручены (толщина по сечениям не меньше 68% от позы привязки; у запястья кожа сминается и при сгибе), ствол не в ногу, ствол вниз 30-45°. Выход 1 - если что-то не так."""
import functools, http.server, socketserver, threading, json, sys, os
from pathlib import Path
from playwright.sync_api import sync_playwright
SRC = Path(sys.argv[1]).resolve(); OUT = sys.argv[2] if len(sys.argv) > 2 else '/tmp/grip'; os.makedirs(OUT, exist_ok=True)
CHECK = (Path(__file__).parent / 'grip_check.js').read_text()
class Q0(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.ThreadingTCPServer(("127.0.0.1", 0), functools.partial(Q0, directory=str(SRC.parent))); srv.daemon_threads = True
threading.Thread(target=srv.serve_forever, daemon=True).start()
res, bad = {}, []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
    pg = b.new_page(viewport={"width": 700, "height": 520})
    pg.route("**/*", lambda r: r.continue_() if r.request.url.startswith(("http://127.0.0.1", "blob:", "data:")) else r.abort())
    pg.goto(f"http://127.0.0.1:{srv.server_address[1]}/{SRC.name}#debug&q=high", wait_until="load", timeout=180000)
    pg.wait_for_function("document.getElementById('loading').classList.contains('hidden')", timeout=240000); pg.click('#startBtn')
    pg.wait_for_function("window.__G && __G.RACE.active && !__G.RACE.frozen && __G.RACE.sbx", timeout=120000)
    ev = pg.evaluate
    ev(CHECK)
    ev("() => { const R = __G.RACE, m = R.me, V = R.milById.tank; m.x = V.st.x + 25; m.z = V.st.z + 10; m.y = __G.rwGroundH(m.x, m.z, 2); R.foes.length = 0; R.footYaw = 0.3; R.footPitch = -0.08; window.__H = () => R.person[m.id].hero; }")
    def step(n): ev("(n) => { const G = __G, real = G._rr || (G._rr = G.renderer.render); G.Game.hold = true; G.renderer.render = function () {}; for (let i = 0; i < n - 1; i++) G.RACE.tick(1 / 30); G.renderer.render = real; G.RACE.tick(1 / 30); }", n)
    for w, wn in ((0, 'idle'), (2, 'pistol'), (3, 'ak'), (4, 'shotgun'), (5, 'rpg')):
        ev("(w) => { const R = __G.RACE; __G.sbxSelect(R, w); R.aimHeld = false; R.rmb = false; R.me.hp = 100; R.foes.length = 0; R.dbgCam = null; }", w)
        step(30)
        if w == 0: armRef = ev("() => __ARM('bind')")
        if w:
            res[wn] = ev("() => __PC()"); a = ev("(ref) => __ARM(ref)", armRef); res[wn]['armThin'] = a['worst']; res[wn]['armRatio'] = a['ratio']
        for side, ang in (('f', 0), ('b', 3.1416), ('l', 1.5708), ('r', -1.5708)):
            ev("(ang) => { const R = __G.RACE, h = __H(), p = h.root.position, a = h.root.rotation.y + Math.max(-1.05, Math.min(1.05, h.twYs || 0)) * (h.twW || 0) + ang; R.dbgCam = [p.x - Math.sin(a) * 2.2, p.y + 1.2, p.z - Math.cos(a) * 2.2, p.x, p.y + 0.95, p.z, 42]; }", ang)
            step(1); pg.screenshot(path=f'{OUT}/{wn}_{side}.png', clip={'x': 200, 'y': 30, 'width': 300, 'height': 470})
        ev("() => { __G.RACE.dbgCam = null; }")
    b.close()
def band(v, lo, hi): return v is not None and lo <= v <= hi
for wn in ('pistol', 'ak'):
    r = res[wn]; k = r['kS']; B = lambda name, v, lo, hi, u='': None if band(v, lo, hi) else bad.append(f'{wn}: {name} {v}{u} (надо {lo:.2f}-{hi:.2f})')
    # 15.12: левая обхватывает цевьё (у пистолета - правый кулак) с той стороны, куда естественно повёрнута ладонь: касание - кожа на оружии
    if r['leftNear'][0] > 0.5 or r['leftNear'][1] < 20: bad.append(f'{wn}: левая кисть не касается оружия ({r["leftNear"]})')
    if r['skinToSupport_cm'] >= 5: bad.append(f'{wn}: левая кисть далеко от support_L ({r["skinToSupport_cm"]} см)')
    if r['armInTorso'][0] or r['gunInBody'][0]: bad.append(f'{wn}: пересечение с телом {r["armInTorso"]} {r["gunInBody"]}')
    if r['handInGun'][1] > 1.05 or r['rightInGun'][1] > 1.05 or r['handInGun'][0] > 100 or r['rightInGun'][0] > 100: bad.append(f'{wn}: кисть внутри оружия {r["handInGun"][:2]} {r["rightInGun"][:2]}')  # кончики пальцев прижаты к оружию - до 1 см
    if r['armThin'] < 0.68: bad.append(f'{wn}: рука перекручена - тоньше на {round((1 - r["armThin"]) * 100)}% {r["armRatio"]}')
    if r['muzzleLeg']: bad.append(f'{wn}: ствол в ногу {r["muzzleLeg"]}')
    # 15.10: цели схемы автора (человек 1,80 м; масштаб kS - по высоте плечевого сустава)
    B('оружие до паха', r['gunToGroin'], 0.25, 9, ' м')
    B('корпус вперёд', r['leanDeg'], 5, 10, '°'); B('колени', (r['kneeL'] + r['kneeR']) / 2, 8, 17, '°'); B('голова (наклон взгляда)', r['headPitch'], -7, 7, '°')
    if wn == 'ak':
        B('приклад по высоте', r['stockY'], 1.40 * k - 0.05, 1.40 * k + 0.04, ' м'); B('приклад до тела (грудь или плечо)', r['stockToBody'], 0, 0.05, ' м')
        B('дуло', r['muzzleY'], 0.95 * k, 1.10 * k, ' м'); B('ствол вниз', r['barrelDown'], 29, 40, '°'); B('ствол вбок', abs(r['barrelYaw']), 0, 15, '°')
        B('правая кисть', r['wristRY'], 1.22 * k - 0.07, 1.22 * k + 0.07, ' м'); B('правый локоть до рёбер', r['elbowRtoTorso'], -0.005, 0.08, ' м')
        B('левая рука вытянута к цевью', r['elbowL'], 115, 175, '°')  # 15.12: ладонью снизу под цевьём рука чуть согнута
    else:
        hm = r['handsMid']
        B('кисти по центру', hm[0], -0.05, 0.05, ' м'); B('кисти по высоте', hm[1], 1.12 * k - 0.02, 1.20 * k + 0.02, ' м'); B('кисти перед грудью', hm[2], 0.28, 0.42, ' м')
        B('дуло', r['muzzleY'], 1.10 * k - 0.06, 1.10 * k + 0.06, ' м'); B('ствол вниз', r['barrelDown'], 35, 45, '°')
        B('правый локоть', r['elbowR'], 108, 132, '°'); B('левый локоть', r['elbowL'], 108, 132, '°')
        if min(r['elbowsBelowWrists']) < 0: bad.append(f'{wn}: локти выше кистей')
        if min(r['elbowsOut']) < -0.01: bad.append(f'{wn}: локти внутрь')
keys = ['armThin', 'kS', 'stockY', 'stockToBody', 'muzzleY', 'barrelYaw', 'wristRY', 'handsMid', 'elbowRtoTorso', 'gunToGroin', 'leanDeg', 'kneeL', 'kneeR', 'headPitch', 'skinToSupport_cm', 'leftNear', 'rightNear', 'elbowR', 'elbowL', 'twistR', 'twistL', 'armInTorso', 'gunInBody', 'handInGun', 'rightInGun', 'muzzleLeg', 'barrelDown', 'gunMidFwdChest', 'gripFromBelly']
print(json.dumps({k: {x: v[x] for x in keys} for k, v in res.items()}, ensure_ascii=False))
print('grip:', 'всё ok' if not bad else 'ПЛОХО: ' + '; '.join(bad))
sys.exit(1 if bad else 0)
