"""Уличные гонщики в «Свободном городе» (этап 7.2): вызов, подъехал и встал - отсчёт, фальстарт, гонщик доезжает до финиша сам,
бот за рулём Жиги против каждого гонщика (кто выиграл, время), разбился - победа, погоня - гонщик уезжает, таран гонщика - не
задержание и не розыск, итог смены, вызовы отрисовки; скриншоты.

python3 -I tools/test/street.py next/index.html /tmp/street [high|low] [webkit] [сцены: offer,false,lose,bot,ideal,stuck,wreck,pursuit,ram,results]
"""
import functools, http.server, json, socketserver, sys, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

SRC = Path(sys.argv[1]).resolve(); OUT = Path(sys.argv[2]).resolve(); OUT.mkdir(parents=True, exist_ok=True)
Q = sys.argv[3] if len(sys.argv) > 3 else 'high'; WK = 'webkit' in sys.argv[4:]
SC = next((a for a in sys.argv[4:] if a != 'webkit'), 'offer,false,lose,bot,ideal,stuck,wreck,pursuit,ram,results').split(',')
class S(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.TCPServer(("127.0.0.1", 0), functools.partial(S, directory=str(SRC.parent))); threading.Thread(target=srv.serve_forever, daemon=True).start()
GL = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]
INIT = """(() => { let s = 777; Math.random = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  try { localStorage.setItem('gegich_onb', '1'); } catch (e) {} })();"""
# общий код: тики без отрисовки, журнал надписей
LIB = """const G = window.__G, R = G.RACE, me = R.me, dt = 1 / 30, C = R.city;
  if (!R._srLog) { R._srLog = []; const t0 = R.toast; R.toast = function (txt) { R._srLog.push(String(txt)); return t0.apply(this, arguments); }; }
  const L = R._srLog; G.Game.hold = true; G.PREF.cine = false;
  const real = G.renderer.render; const quiet = () => { G.renderer.render = function () {}; }, loud = () => { G.renderer.render = real; };
  const calm = () => { C.W.heat = 0; C.W.stars = 0; C.W.state = 'calm'; C.units.forEach((u) => { if (Math.hypot(u.x - me.x, u.z - me.z) < 400) { u.x += 900; u.z += 900; } }); };
  const still = () => ({ gas: 0, brake: 0, steer: 0 }), gasIn = () => ({ gas: 1, brake: 0, steer: 0 });
  // вызов гонщика (id) рядом: ждём фазу offer, переносим Жигу к нему и тормозим
  const offer = (id) => { R.sr.ph = 'idle'; if (R.sr.car) { R.sr.car.gone = true; R.sr.car = null; } R.srForce = id; calm(); const inp0 = R.input; R.input = still;
    for (let k = 0; k < 6 && R.sr.ph !== 'offer'; k++) { // нет места за домами в 110-200 м - переезжаем в другую точку города
      R.sr.next = 0; for (let i = 0; i < 30 && R.sr.ph !== 'offer'; i++) { R.ar = 0; me.foot = false; R.tick(dt); }
      if (R.sr.ph !== 'offer') { const s = G.RW.spots[(k * 97 + 13) % G.RW.spots.length]; me.x = s[0]; me.z = s[1]; me.y = s[2] || 0; me.vx = me.vz = 0; R.camPos = null; calm(); } }
    R.input = inp0; return R.sr.ph === 'offer'; };
  const near = () => { const c = R.sr.car, fx = -Math.sin(c.a), fz = -Math.cos(c.a), rx = Math.cos(c.a), rz = -Math.sin(c.a);
    me.x = c.x - fx * 7; me.z = c.z - fz * 7; me.y = c.y; me.a = c.a; me.vx = me.vz = 0; me.air = false; me.fly = 0; me.wreck = 0; me.hp = 100; R.camPos = null; };
"""
def frames(pg, n=6):
    pg.evaluate("(n) => { const G = window.__G; for (let i = 0; i < n; i++) G.RACE.tick(1 / 30); }", n)
res = {}
with sync_playwright() as p:
    if WK: b = p.webkit.launch(); ctx = b.new_context(viewport={"width": 915, "height": 412}, device_scale_factor=2, has_touch=True)
    else: b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=GL); ctx = b.new_context(viewport={"width": 915, "height": 412}, device_scale_factor=2, is_mobile=True, has_touch=True)
    errs = []
    pg = ctx.new_page(); pg.add_init_script(INIT); pg.on("pageerror", lambda e: errs.append(str(e))); pg.on("console", lambda m: errs.append(m.text) if m.type == "error" and "404" not in m.text else None)
    pg.goto(f"http://127.0.0.1:{srv.server_address[1]}/{SRC.name}#debug&q={Q}", wait_until="load", timeout=180000)
    pg.wait_for_function("document.getElementById('loading').classList.contains('hidden')", timeout=240000)
    LIVE = "(() => { const R = window.__G.RACE; return R.active && !R.frozen && R.t > 0.3; })()"
    pg.evaluate("document.getElementById('startBtn').click()"); pg.wait_for_function(LIVE, timeout=60000)
    res['start'] = pg.evaluate("(() => { const R = window.__G.RACE; return { mode: R.mode, sr: !!R.sr, ph: R.sr && R.sr.ph, next: R.sr && Math.round(R.sr.next), onb: !!R.onb }; })()")
    print('start', res['start'], flush=True)
    calls0 = pg.evaluate("(() => { const G = window.__G, R = G.RACE; G.Game.hold = true; const c = []; for (let i = 0; i < 4; i++) { R.tick(1 / 30); c.push(G.renderer.info.render.calls); } return Math.max(...c); })()")

    if 'offer' in SC:
        # 1. вызов: гонщик встал за домами впереди, жёлто-зелёный ореол, надписи, в списке машин, не полиция
        res['offer'] = pg.evaluate("(() => { " + LIB + """ quiet(); const n0 = L.length; const okO = offer('zheka'); const c = R.sr.car; loud();
          return { ok: okO, ph: R.sr.ph, inList: R.list.indexOf(c) >= 0, cop: R.cops.indexOf(c) >= 0, role: c.role, visible: c.M.root.visible, beam: !!(R.srBeam && R.srBeam.visible), beamD: R.srBeam ? +Math.hypot(R.srBeam.position.x - c.x, R.srBeam.position.z - c.z).toFixed(2) : -1,
            d: Math.round(Math.hypot(c.x - me.x, c.z - me.z)), msgs: L.slice(n0) }; })()""")
        print('offer', json.dumps(res['offer'], ensure_ascii=False), flush=True)
        pg.evaluate("(() => { const R = window.__G.RACE, c = R.sr.car, fx = -Math.sin(c.a), fz = -Math.cos(c.a); R.dbgCam = [c.x - fx * 9 + 3, c.y + 2.6, c.z - fz * 9 + 3, c.x, c.y + 0.8, c.z, 55]; })()")
        frames(pg, 4); pg.screenshot(path=str(OUT / "01_offer_racer.png"))
        # вызовы отрисовки: тот же кадр с гонщиком и без него
        res['calls'] = pg.evaluate("""(() => { const G = window.__G, R = G.RACE, c = R.sr.car, M = c.M; const fr = () => { const L = []; for (let i = 0; i < 4; i++) { R.tick(1 / 30); L.push(G.renderer.info.render.calls); } return Math.max(...L); };
          const a = fr(); const sv = R.placeModels; R.placeModels = function (dt) { sv.call(this, dt); M.root.visible = false; }; const b = fr(); R.placeModels = sv; M.root.visible = true; return { withRacer: a, without: b }; })()""")
        print('calls', res['calls'], flush=True)
        pg.evaluate("window.__G.RACE.dbgCam = null")
        frames(pg, 3); pg.screenshot(path=str(OUT / "02_offer_hud.png"))
        res['offerHud'] = pg.evaluate("(() => document.getElementById('rRadarIn').innerText.replace(/\\s+/g, ' '))()")
        # 2. подъехал и встал - отсчёт, маяк и маршрут - на финиш, карточка гонки
        res['accept'] = pg.evaluate("(() => { " + LIB + """ near(); const inp0 = R.input; R.input = still; const n0 = L.length, ord = R.ord, t0 = ord && ord.t0;
          for (let i = 0; i < 10 && R.sr.ph === 'offer'; i++) R.tick(dt);
          const S = R.sr, sp = R.pkSpot(); for (let i = 0; i < 30; i++) R.tick(dt); R.input = inp0;
          return { ph: S.ph, len: Math.round(S.len || 0), finD: S.fin ? Math.round(Math.hypot(S.fin[0] - me.x, S.fin[1] - me.z)) : -1, beacon: S.finSp ? Math.hypot(sp[0] - S.finSp[0], sp[1] - S.finSp[1]) < 0.01 : false,
            path: S.path ? S.path.length / 2 : 0, beamOff: !R.srBeam.visible, finBeacon: R.beacon.userData.fin === true && !R.beacon.userData.bag.visible, msgs: L.slice(n0), orderPaused: ord ? +(R.ord.t0 - t0).toFixed(2) : null }; })()""")
        print('accept', json.dumps(res['accept'], ensure_ascii=False), flush=True)
        frames(pg, 3); pg.screenshot(path=str(OUT / "03_countdown.png"))
        res['card'] = pg.evaluate("(() => ({ title: document.getElementById('hcTitle') && document.getElementById('hcTitle').textContent, card: document.getElementById('hCard').innerText.replace(/\\s+/g, ' ').slice(0, 160) }))()")
        print('card', res['card'], flush=True)

    if 'false' in SC:
        # 3. на старте держит: газ во время отсчёта не сдвигает Жигу, гонка начинается; вышел из машины - отмена
        res['false'] = pg.evaluate("(() => { " + LIB + """ quiet(); offer('tema'); near(); const e0 = R.earn = 3000, inp0 = R.input; R.input = still; for (let i = 0; i < 10 && R.sr.ph === 'offer'; i++) R.tick(dt);
          const ph1 = R.sr.ph, x0 = me.x, z0 = me.z, n0 = L.length; R.input = gasIn; for (let i = 0; i < 2 / dt; i++) R.tick(dt); const moved = Math.hypot(me.x - x0, me.z - z0);
          for (let i = 0; i < 1.5 / dt && R.sr.ph === 'count'; i++) R.tick(dt); const ph2 = R.sr.ph; for (let i = 0; i < 1 / dt; i++) R.tick(dt); const went = Math.hypot(me.x - x0, me.z - z0);
          R.input = still; offer('zheka'); near(); for (let i = 0; i < 10 && R.sr.ph === 'offer'; i++) R.tick(dt); const ph3 = R.sr.ph; me.foot = true; R.tick(dt); const ph4 = R.sr.ph; me.foot = false;
          R.input = inp0; loud();
          return { ph1: ph1, moved: +moved.toFixed(2), ph2: ph2, went: Math.round(went), ph3: ph3, ph4: ph4, earn: Math.round(R.earn - e0), msgs: L.slice(n0) }; })()""")
        print('false', json.dumps(res['false'], ensure_ascii=False), flush=True)

    if 'lose' in SC:
        # 4. Жига стоит - гонщик сам доезжает до финиша, ставка уходит; заказ ждёт
        res['lose'] = pg.evaluate("(() => { " + LIB + """ quiet(); offer('gosha'); near(); R.earn = 5000; const inp0 = R.input; R.input = still; for (let i = 0; i < 10 && R.sr.ph === 'offer'; i++) R.tick(dt);
          const S = R.sr, c = S.car, len = S.len, n0 = L.length; let t = 0, path = 0, x0 = c.x, z0 = c.z, top = 0, ordT = R.ord && R.ord.t0;
          for (let i = 0; i < 200 / dt && S.ph !== 'done' && S.ph !== 'idle'; i++) { R.ar = 0; C.W.heat = 0; C.W.state = 'calm'; const px = c.x, pz = c.z; R.tick(dt); if (S.ph === 'race') { t += dt; path += Math.hypot(c.x - px, c.z - pz); top = Math.max(top, Math.hypot(c.vx, c.vz)); } }
          R.input = inp0; loud();
          return { ph: S.ph, t: +t.toFixed(1), len: Math.round(len), drove: Math.round(path), top: Math.round(top * 3.6), earn: Math.round(R.earn), stuckN: c.srU.stuckN, msgs: L.slice(n0), ordPaused: R.ord ? +(R.ord.t0 - ordT).toFixed(1) : null }; })()""")
        print('lose', json.dumps(res['lose'], ensure_ascii=False), flush=True)
        frames(pg, 3); pg.screenshot(path=str(OUT / "04_racer_won.png"))

    if 'bot' in SC:
        # 5. бот за рулём Жиги (тот же, что развозит заказы в тестах) против каждого гонщика: кто первым, за сколько
        out = []
        for rid in ['gosha', 'zheka', 'tema', 'valera', 'arseny']:
            r = pg.evaluate("(async (rid) => { " + LIB + """ quiet(); offer(rid); near(); R.earn = 5000; const inp0 = R.input; R.input = still; for (let i = 0; i < 10 && R.sr.ph === 'offer'; i++) R.tick(dt);
              const S = R.sr, c = S.car; for (let i = 0; i < 4 / dt && S.ph === 'count'; i++) R.tick(dt);
              me.ai.path = []; me.ai.tPlan = 0; me.ai.last = null; R.input = function () { return R.aiInput(me, dt); };
              let t = 0, mx = 0, lead = [], n0 = L.length;
              for (let i = 0; i < 200 / dt && S.ph === 'race'; i++) { R.ar = 0; C.W.heat = 0; C.W.state = 'calm'; me.hp = 100; R.tick(dt); t += dt; mx = Math.max(mx, Math.hypot(me.vx, me.vz)); if (i % 150 === 0) lead.push(Math.round(S.lead || 0)); }
              R.input = inp0; loud(); const won = L.slice(n0).some((m) => /ОБОГНАЛ|РАЗБИЛСЯ|НЫРНУЛ/.test(m));
              return { id: rid, won: won, t: +t.toFixed(1), len: Math.round(S.len), myKmh: Math.round(mx * 3.6), earn: Math.round(R.earn - 5000), lead: lead.join(' '), msgs: L.slice(n0) }; })""", rid)
            print('bot', json.dumps(r, ensure_ascii=False), flush=True); out.append(r)
        res['bot'] = out
        frames(pg, 3); pg.screenshot(path=str(OUT / "05_bot_race_end.png"))

    if 'ideal' in SC:
        # 5б. «идеальная» Жига: тот же водитель, что у гонщика (по маршруту на миникарте, без поблажек) - верхняя граница для человека
        out = []
        for rid in ['gosha', 'zheka', 'tema', 'valera', 'arseny']:
            r = pg.evaluate("(async (rid) => { " + LIB + """ quiet(); offer(rid); near(); R.earn = 5000; const inp0 = R.input; R.input = still; for (let i = 0; i < 10 && R.sr.ph === 'offer'; i++) R.tick(dt);
              const S = R.sr; for (let i = 0; i < 4 / dt && S.ph === 'count'; i++) R.tick(dt); me.srU = null;
              R.input = function () { const q = G.srDrive(me, 1); return q; };
              let t = 0, mx = 0, lead = [], n0 = L.length;
              for (let i = 0; i < 200 / dt && S.ph === 'race'; i++) { R.ar = 0; C.W.heat = 0; C.W.state = 'calm'; me.hp = 100; R.tick(dt); t += dt; mx = Math.max(mx, Math.hypot(me.vx, me.vz)); if (i % 150 === 0) lead.push(Math.round(S.lead || 0)); }
              R.input = inp0; loud(); const won = L.slice(n0).some((m) => /ОБОГНАЛ|РАЗБИЛСЯ|НЫРНУЛ/.test(m));
              return { id: rid, won: won, t: +t.toFixed(1), len: Math.round(S.len), myKmh: Math.round(mx * 3.6), earn: Math.round(R.earn - 5000), lead: lead.join(' ') }; })""", rid)
            print('ideal', json.dumps(r, ensure_ascii=False), flush=True); out.append(r)
        res['ideal'] = out

    if 'race' in SC or 'bot' in SC:
        # кадр посреди гонки: карточка, маршрут на миникарте, гонщик в кадре
        res['mid'] = pg.evaluate("(() => { " + LIB + """ quiet(); offer('valera'); near(); const inp0 = R.input; R.input = still; for (let i = 0; i < 10 && R.sr.ph === 'offer'; i++) R.tick(dt);
          for (let i = 0; i < 4 / dt && R.sr.ph === 'count'; i++) R.tick(dt); me.ai.path = []; me.ai.tPlan = 0; R.input = function () { return R.aiInput(me, dt); };
          for (let i = 0; i < 9 / dt && R.sr.ph === 'race'; i++) { R.ar = 0; R.tick(dt); } R.input = inp0; loud(); return { ph: R.sr.ph, lead: Math.round(R.sr.lead) }; })()""")
        frames(pg, 3); pg.screenshot(path=str(OUT / "06_mid_race.png"))
        res['midCard'] = pg.evaluate("(() => document.getElementById('hCard').innerText.replace(/\\s+/g, ' ').slice(0, 160))()")
        print('mid', res['mid'], res['midCard'], flush=True)
        pg.evaluate("(() => { const R = window.__G.RACE; if (R.sr && R.sr.car) { R.sr.car.gone = true; } R.sr.ph = 'idle'; R.sr.car = null; })()")

    if 'stuck' in SC or 'wreck' in SC:
        # 5в. гонщик застрял (водитель-бот 6 раз сдавал назад) - его переставляют дальше по маршруту, гонка идёт
        res['stuck'] = pg.evaluate("(() => { " + LIB + """ quiet(); offer('tema'); near(); const inp0 = R.input; R.input = still; for (let i = 0; i < 10 && R.sr.ph === 'offer'; i++) R.tick(dt);
          for (let i = 0; i < 4 / dt && R.sr.ph === 'count'; i++) R.tick(dt); for (let i = 0; i < 3 / dt; i++) R.tick(dt);
          const S = R.sr, c = S.car; S.upd = 0; R.tick(dt); const r0 = S.hisRem, x0 = c.x, z0 = c.z; c.srU.stuckN = 6; c.vx = c.vz = 0; S.upd = 0; R.tick(dt);
          const r1 = S.hisRem; S.upd = 0; R.tick(dt); R.input = inp0; loud();
          return { ph: S.ph, moved: Math.round(Math.hypot(c.x - x0, c.z - z0)), rem0: Math.round(r0), rem1: Math.round(S.hisRem), stuckN: c.srU.stuckN }; })()""")
        print('stuck', json.dumps(res['stuck'], ensure_ascii=False), flush=True)
        pg.evaluate("(() => { const R = window.__G.RACE; if (R.sr && R.sr.car) R.sr.car.gone = true; R.sr.ph = 'idle'; R.sr.car = null; })()")

    if 'wreck' in SC:
        # 6. гонщик разбился посреди гонки - победа Жиги
        res['wreck'] = pg.evaluate("(() => { " + LIB + """ quiet(); offer('zheka'); near(); R.earn = 1000; const inp0 = R.input; R.input = still; for (let i = 0; i < 10 && R.sr.ph === 'offer'; i++) R.tick(dt);
          for (let i = 0; i < 4 / dt && R.sr.ph === 'count'; i++) R.tick(dt); for (let i = 0; i < 60; i++) R.tick(dt);
          const n0 = L.length, c = R.sr.car; R.damage(c, 500, 'ram'); for (let i = 0; i < 5; i++) R.tick(dt); R.input = inp0; loud();
          return { ph: R.sr.ph, earn: Math.round(R.earn - 1000), msgs: L.slice(n0) }; })()""")
        print('wreck', json.dumps(res['wreck'], ensure_ascii=False), flush=True)

    if 'pursuit' in SC:
        # 7. погоня во время вызова - гонщик уезжает («с хвостом не гоняюсь»)
        res['pursuit'] = pg.evaluate("(() => { " + LIB + """ quiet(); offer('tema'); const n0 = L.length, c = R.sr.car; C.W.offense('spotted', true, me.x, me.z); const inp0 = R.input; R.input = still;
          for (let i = 0; i < 6; i++) R.tick(dt); R.input = inp0; loud(); return { ph: R.sr.ph, gone: !!c.gone, inList: R.list.indexOf(c) >= 0, state: C.W.state, msgs: L.slice(n0) }; })()""")
        print('pursuit', json.dumps(res['pursuit'], ensure_ascii=False), flush=True)
        pg.evaluate("(() => { const C = window.__G.RACE.city; C.W.heat = 0; C.W.stars = 0; C.W.state = 'calm'; })()")

    if 'ram' in SC:
        # 8. таран гонщика: не задержание, не розыск
        res['ram'] = pg.evaluate("(() => { " + LIB + """ quiet(); offer('valera'); const c = R.sr.car, fx = -Math.sin(c.a), fz = -Math.cos(c.a); calm();
          me.x = c.x - fx * 4.5; me.z = c.z - fz * 4.5; me.y = c.y; me.a = c.a; me.vx = fx * 16; me.vz = fz * 16; me.wreck = 0; me.hp = 100; R.ramCd = 0; R.ar = 0; const h0 = C.W.heat, n0 = L.length;
          for (let i = 0; i < 8; i++) { R.carContact(); me.x += me.vx * dt; me.z += me.vz * dt; } loud();
          return { ar: +(R.ar || 0).toFixed(2), heat: +(C.W.heat - h0).toFixed(2), state: C.W.state, dmg: Math.round(100 - c.hp), msgs: L.slice(n0) }; })()""")
        print('ram', json.dumps(res['ram'], ensure_ascii=False), flush=True)
        pg.evaluate("(() => { const R = window.__G.RACE; if (R.sr && R.sr.car) R.sr.car.gone = true; })()"); frames(pg, 2)

    if 'results' in SC:
        # 9. итог смены: строка «уличные гонки»
        pg.evaluate("window.__G.Game.hold = false"); pg.evaluate("window.__G.pauseOpen()"); pg.wait_for_timeout(300)
        pg.evaluate("document.getElementById('pQuit').click()"); pg.wait_for_timeout(2800)
        pg.screenshot(path=str(OUT / "07_shift_results.png"))
        res['results'] = pg.evaluate("(() => { const r = window.__G.RACE.lastRes; return { srN: r && r.srN, srWon: r && r.srWon, srMoney: r && r.srMoney, text: document.getElementById('vsOver').innerText.replace(/\\s+/g, ' ').slice(0, 400) }; })()")
        print('results', json.dumps(res['results'], ensure_ascii=False), flush=True)
    res['calls0'] = calls0
    res['errors'] = errs[:12]
    b.close()
(OUT / "res.json").write_text(json.dumps(res, ensure_ascii=False, indent=1))
print('calls0', calls0, 'errors', errs[:12])
