"""16.9: подбор хвата оружия для новой модели Гегича (GunPose.W16, FIST16, PALM16) перебором по меркам tools/test/grip.py.
python3 -I tools/hero16/gripfit.py next/index.html ak|pistol|shotgun|rpg [итераций] - печатает лучшие числа (вставить в game/src/chars/gunpose.js).
Одна страница, оружие в руках, каждый вариант - 20 тиков и мерки __PC (grip_check.js); покоординатный спуск с уменьшением шага."""
import functools, http.server, socketserver, threading, json, sys, random
from pathlib import Path
from playwright.sync_api import sync_playwright
SRC = Path(sys.argv[1]).resolve(); WID = sys.argv[2]; IT = int(sys.argv[3]) if len(sys.argv) > 3 else 6
ROOT = Path(__file__).resolve().parents[2]
CHECK = (ROOT / 'tools/test/grip_check.js').read_text()
WSEL = {'pistol': 2, 'ak': 3, 'shotgun': 4, 'rpg': 5}[WID]; GID = {'pistol': 'deagle'}.get(WID, WID)
class Q0(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.ThreadingTCPServer(("127.0.0.1", 0), functools.partial(Q0, directory=str(SRC.parent))); srv.daemon_threads = True
threading.Thread(target=srv.serve_forever, daemon=True).start()

def penal(r):
    """штраф: сумма выходов за полосы grip.py (в долях полосы) + контакт и пальцы в оружии"""
    if 'err' in r or 'kS' not in r: return 99, [('нет мерок', 99)]
    k = r['kS']; P = []
    def B(name, v, lo, hi, wt=1.0):
        if v is None: P.append((name, 5)); return
        span = max(hi - lo, 1e-3); ins = span * 0.15 if span < 2 else 0; lo, hi = lo + ins, hi - ins  # с запасом: в игре фаза клипа другая
        if v < lo: P.append((name, wt * (lo - v) / span * 4 + wt))
        elif v > hi: P.append((name, wt * (v - hi) / span * 4 + wt))
    ln = r['leftNear']
    if ln[0] > 0.35 or ln[1] < 30: P.append(('левая не касается', 2 + max(0, ln[0] - 0.5) + max(0, 20 - ln[1]) / 10))
    if r['skinToSupport_cm'] >= 5: P.append(('support', r['skinToSupport_cm'] - 4))
    if r['armInTorso'][0] or r['gunInBody'][0]: P.append(('в теле', 2 + (r['armInTorso'][0] + r['gunInBody'][0]) / 50))
    for nm in ('handInGun', 'rightInGun'):
        n, dcm = r[nm][0], r[nm][1]
        if dcm > 1.05 or n > 100: P.append((nm, 1 + max(0, dcm - 1.05) * 2 + max(0, n - 100) / 100))
    if r['armThin'] < 0.68: P.append(('тонко', 3 + (0.68 - r['armThin']) * 20))
    if r['muzzleLeg']: P.append(('ствол в ногу', 5))
    if WID in ('ak', 'pistol'):
        B('пах', r['gunToGroin'], 0.25, 9); B('корпус', r['leanDeg'], 5, 10); B('колени', (r['kneeL'] + r['kneeR']) / 2, 8, 17); B('голова', r['headPitch'], -7, 7)
    if WID == 'ak':
        B('приклад выс', r['stockY'], 1.40 * k - 0.05, 1.40 * k + 0.04); B('приклад к телу', r['stockToBody'], 0, 0.05)
        B('дуло', r['muzzleY'], 0.95 * k, 1.10 * k); B('ствол вниз', r['barrelDown'], 29, 40); B('ствол вбок', abs(r['barrelYaw']), 0, 15)
        B('правая кисть', r['wristRY'], 1.22 * k - 0.07, 1.22 * k + 0.07); B('локоть-рёбра', r['elbowRtoTorso'], -0.005, 0.08); B('левый локоть', r['elbowL'], 115, 175)
    elif WID == 'pistol':
        hm = r['handsMid']
        B('кисти центр', hm[0], -0.05, 0.05); B('кисти выс', hm[1], 1.12 * k - 0.02, 1.20 * k + 0.02); B('кисти перед', hm[2], 0.28, 0.42)
        B('дуло', r['muzzleY'], 1.10 * k - 0.06, 1.10 * k + 0.06); B('ствол вниз', r['barrelDown'], 35, 45)
        B('пр локоть', r['elbowR'], 108, 132); B('лев локоть', r['elbowL'], 108, 132)
        if min(r['elbowsBelowWrists']) < 0.015: P.append(('локти выше кистей', 2 + (0.015 - min(r['elbowsBelowWrists'])) * 60))
        if min(r['elbowsOut']) < 0: P.append(('локти внутрь', 1 + (-0.01 - min(r['elbowsOut'])) * 20))
    return sum(x[1] for x in P), P

with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
    pg = b.new_page(viewport={"width": 400, "height": 300})
    pg.route("**/*", lambda r: r.continue_() if r.request.url.startswith(("http://127.0.0.1", "blob:", "data:")) else r.abort())
    pg.goto(f"http://127.0.0.1:{srv.server_address[1]}/{SRC.name}#debug&q=high", wait_until="load", timeout=180000)
    pg.wait_for_function("document.getElementById('loading').classList.contains('hidden')", timeout=240000); pg.click('#startBtn')
    pg.wait_for_function("window.__G && __G.RACE.active && !__G.RACE.frozen && __G.RACE.sbx", timeout=120000)
    ev = pg.evaluate; ev(CHECK)
    ev("() => { const R = __G.RACE, m = R.me, V = R.milById.tank; m.x = V.st.x + 25; m.z = V.st.z + 10; m.y = __G.rwGroundH(m.x, m.z, 2); R.foes.length = 0; R.footYaw = 0.3; R.footPitch = -0.08; window.__H = () => R.person[m.id].hero; __G.renderer.render = function () {}; __G.Game.hold = true; }")
    ev("() => { const R = __G.RACE; __G.sbxSelect(R, 0); for (let i = 0; i < 30; i++) R.tick(1 / 30); window.__AREF = __ARM('bind'); }")
    ev("(w) => { const R = __G.RACE; __G.sbxSelect(R, w); R.aimHeld = false; R.rmb = false; for (let i = 0; i < 30; i++) R.tick(1 / 30); }", WSEL)
    base = ev("(g) => { const GP = __H().gp.constructor; return { cfg: GP.W16[g], fist: GP.FIST16 || GP.FIST, palm: GP.PALM16 || [GP.PALMA, GP.PALMN] }; }", GID)
    def run(cfg, fist, palm):
        return ev("""([g, cfg, fist, palm]) => { const R = __G.RACE, h = __H(), GP = h.gp.constructor; GP.W16[g] = cfg; GP.FIST16 = fist; GP.PALM16 = palm; h.gp.refit(); h.mixer.setTime(0);
          for (let i = 0; i < 20; i++) { R.me.hp = 100; R.foes.length = 0; R.tick(1 / 30); } const r = __PC(); r.armThin = __ARM(__AREF).worst; r.cfg = cfg; return r; }""", [GID, cfg, fist, palm])
    cfg = dict(base['cfg']); fist = list(base['fist']); palm = list(base['palm'])
    if len(sys.argv) > 4: cfg.update(json.loads(Path(sys.argv[4]).read_text()))  # продолжить с чисел прошлого прогона
    if 'thR' not in cfg: cfg['thR'] = [0, 0, 0, 0]
    if 'thL' not in cfg: cfg['thL'] = [0, 0, 0, 0]
    # параметры: (ключ, индекс или None, шаг)
    PAR = [('thR', 0, 0.3), ('thR', 1, 0.3), ('thR', 2, 0.3), ('thR', 3, 0.3), ('lean', None, 0.04), ('palmN', None, 0.006), ('lr', None, 0.008)]
    if WID in ('ak', 'shotgun', 'pistol'): PAR += [('thL', 0, 0.3), ('thL', 1, 0.3), ('thL', 2, 0.3), ('thL', 3, 0.3)]
    if WID in ('ak', 'shotgun'): PAR += [('sh', 0, 0.02), ('sh', 1, 0.02), ('sh', 2, 0.02), ('rdyDn', None, 0.04), ('tw', None, 0.06), ('clv', None, 0.05), ('lc', 2, 0.02), ('poleR', 0, 0.04), ('poleR', 1, 0.04), ('clvR', None, 0.06)]
    if WID == 'pistol': PAR += [('rdy', 0, 0.02), ('rdy', 1, 0.02), ('rdy', 2, 0.02), ('rdyDn', None, 0.04), ('clv', None, 0.05), ('clvR', None, 0.1), ('lc', 1, 0.02), ('lc', 2, 0.02), ('poleL', 0, 0.1), ('poleL', 1, 0.1), ('poleR', 0, 0.1), ('poleR', 1, 0.1)]
    if WID == 'rpg': PAR += [('rdy', 0, 0.02), ('rdy', 1, 0.02), ('rdy', 2, 0.02), ('palmN', None, 0.004)]
    if 'poleL' not in cfg: cfg['poleL'] = [0.45, 0.05]
    if 'poleR' not in cfg: cfg['poleR'] = [0.45, 0.05]
    if 'palmN' not in cfg: cfg['palmN'] = palm[1]
    if 'lr' not in cfg and 'lc' in cfg: cfg['lr'] = 0.03
    PAR = [x for x in PAR if x[0] in cfg]
    def get(c, k, i): return c[k] if i is None else c[k][i]
    def put(c, k, i, v):
        c = json.loads(json.dumps(c))
        if i is None: c[k] = round(v, 4)
        else: c[k][i] = round(v, 4)
        return c
    run(cfg, fist, palm); r = run(cfg, fist, palm); best, bp = penal(r)  # первый прогон - разогрев (поворот корпуса ещё не устоялся); print('старт', round(best, 2), bp, flush=True)
    sc = 1.0
    for it in range(IT):
        improved = False
        for (k, i, st) in PAR:
            for sgn in (1, -1):
                c2 = put(cfg, k, i, get(cfg, k, i) + sgn * st * sc)
                r2 = run(c2, fist, palm); s2, p2 = penal(r2)
                if s2 < best - 1e-3: best, bp, cfg, r = s2, p2, c2, r2; improved = True; print(f'  {k}[{i}] -> {get(cfg, k, i)}: {best:.2f} {[x[0] for x in bp]}', flush=True); break
        if not improved:  # застряли: случайные сдвиги сразу 2-3 чисел
            rnd = random.Random(it)
            for _ in range(25):
                c2 = cfg
                for (k, i, st) in rnd.sample(PAR, rnd.choice((2, 3))): c2 = put(c2, k, i, get(c2, k, i) + rnd.choice((-1, 1)) * st * max(sc, 0.25))
                r2 = run(c2, fist, palm); s2, p2 = penal(r2)
                if s2 < best - 1e-3: best, bp, cfg, r = s2, p2, c2, r2; improved = True; print(f'  случайно: {best:.2f} {[x[0] for x in bp]}', flush=True); break
        print('проход', it, 'штраф', round(best, 2), 'шаг', sc, flush=True)
        if not improved: sc *= 0.5
        if best < 1e-3 and sc < 0.3: break
    print('ИТОГ', WID, round(best, 2), bp)
    print('CFG', json.dumps(cfg))
    print('R', json.dumps({k: r[k] for k in ('leanDeg', 'stockToBody', 'elbowL', 'elbowR', 'leftNear', 'handInGun', 'rightInGun', 'handsMid', 'barrelDown', 'muzzleY', 'elbowsBelowWrists', 'elbowsOut', 'stockY', 'wristRY', 'kS', 'elbowRtoTorso') if k in r}))
    b.close()
