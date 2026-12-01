"""Бабушка с корюшкой в «Свободном городе» (этап 7.5): места на набережных, бабушка зовёт (столик, столб света, метка), вызовы
отрисовки, обидел (пронёсся вплотную - звонит 02), взял корюшку (сестра 600-1100 м, срок, маршрут на миникарте, строка в карточке),
вмятины, довёз свежей (деньги, пирожки, стиль), опоздал (подвяла), погоня до того, как взял (сворачивается), уличный гонщик не
зовёт, пока корюшка в багажнике, «идеальный» водитель успевает в срок, строка в итоге смены; скриншоты.

python3 -I tools/test/babushka.py next/index.html /tmp/bq [high|low] [webkit] [сцены: spots,offer,rude,carry,fresh,late,cops,ideal,results]
"""
import functools, http.server, json, socketserver, sys, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

SRC = Path(sys.argv[1]).resolve(); OUT = Path(sys.argv[2]).resolve(); OUT.mkdir(parents=True, exist_ok=True)
Q = sys.argv[3] if len(sys.argv) > 3 else 'high'; WK = 'webkit' in sys.argv[4:]
SC = next((a for a in sys.argv[4:] if a != 'webkit'), 'spots,offer,rude,carry,fresh,late,cops,ideal,results').split(',')
class S(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.TCPServer(("127.0.0.1", 0), functools.partial(S, directory=str(SRC.parent))); threading.Thread(target=srv.serve_forever, daemon=True).start()
GL = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]
INIT = """(() => { let s = 7575; Math.random = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  try { localStorage.setItem('gegich_onb', '1'); } catch (e) {} })();"""
LIB = """const G = window.__G, R = G.RACE, me = R.me, dt = 1 / 30, C = R.city, RW = G.RW;
  if (!R._bqLog) { R._bqLog = []; const t0 = R.toast; R.toast = function (txt) { R._bqLog.push(String(txt)); return t0.apply(this, arguments); }; }
  const L = R._bqLog; G.Game.hold = true; G.PREF.cine = false;
  const calm = () => { C.W.heat = 0; C.W.stars = 0; C.W.state = 'calm'; C.units.forEach((u) => { if (Math.hypot(u.x - me.x, u.z - me.z) < 400) { u.x += 900; u.z += 900; } }); };
  const still = () => ({ gas: 0, brake: 0, steer: 0 });
  const quietSr = () => { if (R.sr) { R.sr.next = 1e9; } };
  const run = (n) => { const inp0 = R.input; R.input = still; for (let i = 0; i < n; i++) R.tick(dt); R.input = inp0; };
  const spawn = () => { const B = R.bq; if (B.ph !== 'idle') { B.g = B.s = null; B.ph = 'idle'; } calm(); quietSr(); me.vx = me.vz = 0; R.bqForce = true; run(1);
    if (!B.g) { const Cs = G.bqCands(), c = Cs[(R._bqK = ((R._bqK || 0) + 37)) % Cs.length]; me.x = c.x - c.dx * 3 + c.dz * 240; me.z = c.z - c.dz * 3 - c.dx * 240; me.vx = me.vz = 0; R.camPos = null; R.bqForce = true; run(1); B._moved = 1; }
    return B; };
  const toG = (B, k) => { const g = B.g; k = k || 4.5; me.x = g.x - g.dx * k; me.z = g.z - g.dz * k; me.y = g.y; me.vx = me.vz = 0; me.a = Math.atan2(-g.dz, g.dx); me.air = false; R.camPos = null; };
  const toS = (B) => { const s = B.s; me.x = s.x - Math.sin(s.a) * 2.5; me.z = s.z - Math.cos(s.a) * 2.5; me.y = s.y; me.vx = me.vz = 0; me.air = false; R.camPos = null; };
"""
res = {}
LIVE = "(() => { const R = window.__G.RACE; return R.active && !R.frozen && R.t > 0.3; })()"
def boot(pg):
    pg.goto(f"http://127.0.0.1:{srv.server_address[1]}/{SRC.name}#debug&q={Q}", wait_until="load", timeout=180000)
    pg.wait_for_function("document.getElementById('loading').classList.contains('hidden')", timeout=240000)
    pg.evaluate("document.getElementById('startBtn').click()"); pg.wait_for_function(LIVE, timeout=60000)
def frames(pg, n=4):
    pg.evaluate("(n) => { const G = window.__G; for (let i = 0; i < n; i++) G.RACE.tick(1 / 30); }", n)
def shot(pg, name):
    frames(pg, 2); pg.evaluate("window.__G.renderer.getContext().finish()"); pg.screenshot(path=str(OUT / name))
with sync_playwright() as p:
    if WK: b = p.webkit.launch(); ctx = b.new_context(viewport={"width": 915, "height": 412}, device_scale_factor=2, has_touch=True)
    else: b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=GL); ctx = b.new_context(viewport={"width": 915, "height": 412}, device_scale_factor=2, is_mobile=True, has_touch=True)
    errs = []
    pg = ctx.new_page(); pg.add_init_script(INIT); pg.on("pageerror", lambda e: errs.append(str(e))); pg.on("console", lambda m: errs.append(m.text) if m.type == "error" and "404" not in m.text and "telegram" not in m.text.lower() and "ERR_FAILED" not in m.text else None)
    boot(pg)
    if 'spots' in SC:
        res['spots'] = pg.evaluate("(() => { " + LIB + """ const t0 = performance.now(), Cs = G.bqCands(), ms = Math.round(performance.now() - t0);
          const out = { n: Cs.length, ms, water: 0, house: 0, road: 0, nearWater: 0, minD: 1e9, R: Math.round(RW.spb.R) };
          Cs.forEach((c, i) => { if (G.rwInWater(c.x, c.z)) out.water++; if (G.rwInBuilding(c.x, c.z, 1)) out.house++;
            let w = false; for (let s = 1; s <= 14 && !w; s++) w = G.rwInWater(c.x + c.dx * s, c.z + c.dz * s); if (w) out.nearWater++;
            for (let j = i + 1; j < Cs.length; j++) out.minD = Math.min(out.minD, Math.hypot(c.x - Cs[j].x, c.z - Cs[j].z)); });
          out.minD = Math.round(out.minD); return out; })()""")
        print('spots', json.dumps(res['spots'], ensure_ascii=False), flush=True)

    if 'offer' in SC:
        res['offer'] = pg.evaluate("(() => { " + LIB + """ const n0 = L.length, B = spawn(); const g = B.g;
          return { ph: B.ph, d: g ? Math.round(Math.hypot(g.x - me.x, g.z - me.z)) : -1, beam: !!(R.bqBeam && R.bqBeam.visible), stall: !!(R.bqStall && R.bqStall.visible),
            y: g && +g.y.toFixed(2), water: g && G.rwInWater(g.x, g.z), msgs: L.slice(n0) }; })()""")
        print('offer', json.dumps(res['offer'], ensure_ascii=False), flush=True)
        # вызовы отрисовки: столик в кадре и без него (камера у бабушки, со стороны дороги)
        res['calls'] = pg.evaluate("(() => { " + LIB + """ const B = R.bq, g = B.g; toG(B, 30);
          R.dbgCam = [g.x - g.dx * 3.2 + g.dz * 1.2, g.y + 1.55, g.z - g.dz * 3.2 - g.dx * 1.2, g.x, g.y + 0.9, g.z, 50];
          const fr = () => { const c = []; for (let i = 0; i < 3; i++) { R.tick(dt); c.push(G.renderer.info.render.calls); } return Math.max(...c); };
          const a = fr(); R.bqStall.visible = false; R.bqBeam.visible = false; const b2 = fr(); R.bqStall.visible = true; R.bqBeam.visible = true; return { with: a, without: b2 }; })()""")
        print('calls', res['calls'], flush=True)
        shot(pg, "01_granny_closeup.png")
        pg.evaluate("(() => { const R = window.__G.RACE, B = R.bq, g = B.g; R.dbgCam = [g.x - g.dx * 9 + g.dz * 7, g.y + 3.2, g.z - g.dz * 9 - g.dx * 7, g.x, g.y + 1.2, g.z, 55]; })()")
        shot(pg, "02_granny_street.png")
        pg.evaluate("window.__G.RACE.dbgCam = null")
        # издалека: столб света и метка на рулетке
        pg.evaluate("(() => { " + LIB + " const B = R.bq; toG(B, 120); run(2); })()")
        pg.evaluate("window.__G.Game.hold = false"); pg.wait_for_timeout(900); pg.evaluate("window.__G.Game.hold = true")
        res['radar'] = pg.evaluate("(() => document.getElementById('rRadarIn').innerText.replace(/\\s+/g, ' '))()")
        res['card'] = pg.evaluate("(() => document.getElementById('hcX').innerText.replace(/\\s+/g, ' '))()")
        print('radar', res['radar'][:200], '| card', res['card'], flush=True)
        shot(pg, "03_granny_far_beam.png")

    if 'rude' in SC:
        res['rude'] = pg.evaluate("(() => { " + LIB + """ const B = spawn(), g = B.g, n0 = L.length; const h0 = C.W.heat;
          toG(B, 1.2); me.vx = -g.dz * 14; me.vz = g.dx * 14; R.tick(dt);
          const r = { ph: B.ph, heat: +(C.W.heat - h0).toFixed(2), clip: g.clip, msgs: L.slice(n0), beam: R.bqBeam.visible };
          me.vx = me.vz = 0; me.x += 400; R.camPos = null; run(4 / dt); r.after = B.ph; r.next = Math.round(B.next); return r; })()""")
        print('rude', json.dumps(res['rude'], ensure_ascii=False), flush=True)

    if 'carry' in SC or 'fresh' in SC:
        res['carry'] = pg.evaluate("(() => { " + LIB + """ const B = spawn(), g = B.g, n0 = L.length; toG(B, 4.5); run(3);
          if (B.ph !== 'carry') return { ph: B.ph, msgs: L.slice(n0) };
          const s = B.s, cur = R.pkSpot();
          return { ph: B.ph, sd: Math.round(Math.hypot(s.x - g.x, s.z - g.z)), road: Math.round(B.road), T: B.T, addr: B.addr, beamAtS: Math.hypot(R.bqBeam.position.x - s.x, R.bqBeam.position.z - s.z) < 0.5,
            sWater: G.rwInWater(s.x, s.z), sHouse: G.rwInBuilding(s.x, s.z, 1), path: B.path ? B.path.length / 2 : 0, fromOrder: Math.round(Math.hypot(s.x - cur[0], s.z - cur[1])), msgs: L.slice(n0) }; })()""")
        print('carry', json.dumps(res['carry'], ensure_ascii=False), flush=True)
        # уличный гонщик не зовёт, пока корюшка в багажнике
        res['noRacer'] = pg.evaluate("(() => { " + LIB + """ R.sr.next = 0; R.srForce = 'zheka'; for (let i = 0; i < 6; i++) R.tick(dt); const r = { sr: R.sr.ph }; R.srForce = null; R.sr.next = 1e9; return r; })()""")
        print('noRacer', res['noRacer'], flush=True)
        # вид сверху: пунктир до Вали на миникарте, строка в карточке
        pg.evaluate("(() => { " + LIB + " const B = R.bq; me.x = B.g.x - B.g.dx * 8; me.z = B.g.z - B.g.dz * 8; me.vx = me.vz = 0; R.camPos = null; run(2); })()")
        pg.evaluate("window.__G.Game.hold = false"); pg.wait_for_timeout(1200); pg.evaluate("window.__G.Game.hold = true")
        res['cardC'] = pg.evaluate("(() => document.getElementById('hcX').innerText.replace(/\\s+/g, ' '))()")
        res['radarC'] = pg.evaluate("(() => document.getElementById('rRadarIn').innerText.replace(/\\s+/g, ' '))()")
        print('card', res['cardC'], '| radar', res['radarC'][:200], flush=True)
        shot(pg, "04_carry_minimap.png")
        # вмятины: сильный удар засчитан, сразу второй - нет, через секунду - да
        res['dent'] = pg.evaluate("(() => { " + LIB + """ const B = R.bq, n0 = L.length; R.crashFx(me, 16, me.x, me.z, 'wall'); const a = B.dents; R.crashFx(me, 20, me.x, me.z, 'wall'); const b2 = B.dents;
          run(30); R.crashFx(me, 6, me.x, me.z, 'wall'); const c = B.dents; R.crashFx(me, 18, me.x, me.z, 'traffic'); return { a, b: b2, weak: c, d: B.dents, msgs: L.slice(n0).filter((m) => /помял|ударил|одобрил/.test(m)) }; })()""")
        print('dent', json.dumps(res['dent'], ensure_ascii=False), flush=True)

    if 'fresh' in SC:
        res['fresh'] = pg.evaluate("(() => { " + LIB + """ const B = R.bq, s = B.s, n0 = L.length, e0 = R.earn || 0; me.hp = 50; const left = B.T - (R.t - B.t0), dents = B.dents, road = B.road;
          toS(B); run(2); return { ph: B.ph, earn: Math.round((R.earn || 0) - e0), left: Math.round(left), dents, road: Math.round(road), hp: Math.round(me.hp), res: R.bqRes, msgs: L.slice(n0), sClip: s.clip }; })()""")
        print('fresh', json.dumps(res['fresh'], ensure_ascii=False), flush=True)
        pg.evaluate("(() => { const R = window.__G.RACE, s = R.bq.s, me = R.me; me.x = s.x - Math.sin(s.a) * 9 + Math.cos(s.a) * 6; me.z = s.z - Math.cos(s.a) * 9 - Math.sin(s.a) * 6; R.camPos = null; R.dbgCam = [s.x - Math.sin(s.a) * 3.4 + Math.cos(s.a) * 1.4, s.y + 1.6, s.z - Math.cos(s.a) * 3.4 - Math.sin(s.a) * 1.4, s.x, s.y + 1.0, s.z, 50]; })()")
        frames(pg, 20); shot(pg, "05_valya_cheer.png"); pg.evaluate("window.__G.RACE.dbgCam = null")
        res['done'] = pg.evaluate("(() => { " + LIB + """ const B = R.bq; me.x += 300; R.camPos = null; run(6 / dt); return { ph: B.ph, next: Math.round(B.next), g: !!B.g, s: !!B.s, stall: R.bqStall.visible }; })()""")
        print('done', res['done'], flush=True)

    if 'late' in SC:
        res['late'] = pg.evaluate("(() => { " + LIB + """ const B = spawn(); toG(B, 4.5); run(3); if (B.ph !== 'carry') return { ph: B.ph };
          const n0 = L.length, e0 = R.earn || 0; B.t0 -= B.T + 5; run(2); const stale = L.slice(n0); R.crashFx(me, 25, me.x, me.z, 'wall');
          toS(B); run(2); return { ph: B.ph, earn: Math.round((R.earn || 0) - e0), stale, msgs: L.slice(n0), res: R.bqRes }; })()""")
        print('late', json.dumps(res['late'], ensure_ascii=False), flush=True)

    if 'cops' in SC:
        res['cops'] = pg.evaluate("(() => { " + LIB + """ const B = spawn(), n0 = L.length; toG(B, 60); C.W.state = 'pursuit'; C.W.heat = 1.2; C.W.stars = 1; R.tick(dt);
          const r = { ph: B.ph, clip: B.g && B.g.clip, msgs: L.slice(n0) }; calm(); return r; })()""")
        print('cops', json.dumps(res['cops'], ensure_ascii=False), flush=True)

    if 'ideal' in SC:
        # «идеальный» водитель (как у полиции) от бабушки до Вали: успевает ли в срок (верхняя граница для человека)
        out = []
        for k in range(5):
            r = pg.evaluate("(() => { " + LIB + """ const B = spawn(); if (!B.g) return { none: true }; toG(B, 4.5); run(3); if (B.ph !== 'carry') return { ph: B.ph };
              const T = B.T, road = Math.round(B.road), n0 = L.length; me.srU = null; me.hp = 100; const inp0 = R.input; R.input = function () { return G.bqDrive(me); }; R.dbgNoDraw = true;
              let t = 0, mx = 0; for (let i = 0; i < 240 / dt && B.ph === 'carry'; i++) { R.ar = 0; calm(); me.hp = 100; R.tick(dt); t += dt; mx = Math.max(mx, Math.hypot(me.vx, me.vz)); }
              R.input = inp0; R.dbgNoDraw = false; const left = Math.round(T - t); const r = { T, road, t: Math.round(t), ok: B.ph === 'done', left, k: +(t / T).toFixed(2), kmh: Math.round(mx * 3.6), dist: B.s ? Math.round(Math.hypot(B.s.x - me.x, B.s.z - me.z)) : 0, earn: L.slice(n0).filter((m) => /ДОВОЛЬНА|ПОДВЯЛА/.test(m)) };
              if (B.ph === 'carry') { B.g = B.s = null; B.ph = 'idle'; } return r; })()""")
            print('ideal', json.dumps(r, ensure_ascii=False), flush=True); out.append(r)
        res['ideal'] = out

    if 'results' in SC:
        pg.evaluate("window.__G.Game.hold = false"); pg.evaluate("window.__G.pauseOpen()"); pg.wait_for_timeout(300)
        pg.evaluate("document.getElementById('pQuit').click()"); pg.wait_for_timeout(2800)
        res['results'] = pg.evaluate("(() => { const r = window.__G.RACE.lastRes; return { bqN: r && r.bqN, bqFresh: r && r.bqFresh, bqMoney: r && r.bqMoney, text: document.getElementById('vsOver').innerText.replace(/\\s+/g, ' ').slice(0, 480) }; })()")
        print('results', json.dumps(res['results'], ensure_ascii=False)[:600], flush=True)
        pg.screenshot(path=str(OUT / "06_results.png"))
    res['errors'] = errs[:8]
    print('errors', errs[:8], flush=True)
    (OUT / 'babushka.json').write_text(json.dumps(res, ensure_ascii=False, indent=1))
    b.close()
srv.shutdown()
