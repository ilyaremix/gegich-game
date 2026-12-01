"""Заначки в «Свободном городе» (этап 7.4): места (24, во дворах и садах, не в воде и не в домах, вдали от больших улиц), вызовы
отрисовки, находка (деньги, бонус, профиль), подсказка Васи (круг на миникарте, метка на рулетке), после перезапуска найденная
не появляется снова, строка в итоге смены; скриншоты.

python3 -I tools/test/stash.py next/index.html /tmp/stash [high|low] [webkit]
"""
import functools, http.server, json, socketserver, sys, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

SRC = Path(sys.argv[1]).resolve(); OUT = Path(sys.argv[2]).resolve(); OUT.mkdir(parents=True, exist_ok=True)
Q = sys.argv[3] if len(sys.argv) > 3 else 'high'; WK = 'webkit' in sys.argv[4:]
class S(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.TCPServer(("127.0.0.1", 0), functools.partial(S, directory=str(SRC.parent))); threading.Thread(target=srv.serve_forever, daemon=True).start()
GL = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]
INIT = """(() => { let s = 4747; Math.random = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  try { localStorage.setItem('gegich_onb', '1'); } catch (e) {} })();"""
LIB = """const G = window.__G, R = G.RACE, me = R.me, dt = 1 / 30, C = R.city, S = R.stz, RW = G.RW;
  if (!R._stLog) { R._stLog = []; const t0 = R.toast; R.toast = function (txt) { R._stLog.push(String(txt)); return t0.apply(this, arguments); }; }
  const L = R._stLog; G.Game.hold = true; G.PREF.cine = false;
  const calm = () => { C.W.heat = 0; C.W.stars = 0; C.W.state = 'calm'; C.units.forEach((u) => { if (Math.hypot(u.x - me.x, u.z - me.z) < 400) { u.x += 900; u.z += 900; } }); };
  const still = () => ({ gas: 0, brake: 0, steer: 0 });
"""
res = {}
LIVE = "(() => { const R = window.__G.RACE; return R.active && !R.frozen && R.t > 0.3; })()"
def boot(pg):
    pg.goto(f"http://127.0.0.1:{srv.server_address[1]}/{SRC.name}#debug&q={Q}", wait_until="load", timeout=180000)
    pg.wait_for_function("document.getElementById('loading').classList.contains('hidden')", timeout=240000)
    pg.evaluate("document.getElementById('startBtn').click()"); pg.wait_for_function(LIVE, timeout=60000)
def frames(pg, n=4):
    pg.evaluate("(n) => { const G = window.__G; for (let i = 0; i < n; i++) G.RACE.tick(1 / 30); }", n)
with sync_playwright() as p:
    if WK: b = p.webkit.launch(); ctx = b.new_context(viewport={"width": 915, "height": 412}, device_scale_factor=2, has_touch=True)
    else: b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=GL); ctx = b.new_context(viewport={"width": 915, "height": 412}, device_scale_factor=2, is_mobile=True, has_touch=True)
    errs = []
    pg = ctx.new_page(); pg.add_init_script(INIT); pg.on("pageerror", lambda e: errs.append(str(e))); pg.on("console", lambda m: errs.append(m.text) if m.type == "error" and "404" not in m.text and "telegram" not in m.text.lower() and "ERR_FAILED" not in m.text else None)
    boot(pg)
    # 1. места
    res['spots'] = pg.evaluate("(() => { " + LIB + """ const out = { n: S ? S.list.length : 0, bad: [], yard: 0, park: 0, minD: 1e9, nearMinor: 0, found0: S ? S.found.size : -1 };
      S.list.forEach((s, i) => { if (G.rwInWater(s.x, s.z)) out.bad.push(i + ':water'); if (G.rwInBuilding(s.x, s.z, s.y + 0.5)) out.bad.push(i + ':house'); out[s.k]++;
        for (let j = i + 1; j < S.list.length; j++) out.minD = Math.min(out.minD, Math.hypot(s.x - S.list[j].x, s.z - S.list[j].z));
        if (RW.spb.minor.some((r) => r.pts.some((p) => Math.hypot(p[0] - s.x, p[1] - s.z) < 2))) out.nearMinor++; });
      out.minD = Math.round(out.minD); out.ys = S.list.map((s) => +s.y.toFixed(2)).slice(0, 6); return out; })()""")
    print('spots', json.dumps(res['spots'], ensure_ascii=False), flush=True)
    # 2. вызовы отрисовки: кадр у заначки с пакетом и без
    res['calls'] = pg.evaluate("(() => { " + LIB + """ const s = S.list[3]; R.dbgCam = [s.x + 5, s.y + 2.2, s.z + 4, s.x, s.y + 0.4, s.z, 55];
      const fr = () => { const c = []; for (let i = 0; i < 3; i++) { R.tick(dt); c.push(G.renderer.info.render.calls); } return Math.max(...c); };
      const a = fr(); R.stashM.visible = false; const b2 = fr(); R.stashM.visible = true; return { with: a, without: b2 }; })()""")
    print('calls', res['calls'], flush=True)
    frames(pg, 2); pg.evaluate("window.__G.renderer.getContext().finish()"); pg.screenshot(path=str(OUT / "01_stash_closeup.png"))
    pg.evaluate("window.__G.RACE.dbgCam = null")
    # 3. находка: подъехал к заначке
    res['got'] = pg.evaluate("(() => { " + LIB + """ calm(); const s = S.list.find((q) => !S.found.has(q.id)); const e0 = R.earn || 0, n0 = L.length, hp0 = me.hp;
      me.x = s.x + 1.5; me.z = s.z + 1; me.y = s.y; me.vx = me.vz = 0; me.air = false; R.camPos = null; const inp0 = R.input; R.input = still;
      for (let i = 0; i < 4; i++) R.tick(dt); R.input = inp0;
      const prof = JSON.parse(localStorage.getItem('gegich_profile') || '{}');
      return { id: s.id, it: s.it.t, pay: s.it.pay, earn: Math.round((R.earn || 0) - e0), found: S.found.has(s.id), prof: prof.stash, msgs: L.slice(n0), stRes: R.stRes }; })()""")
    print('got', json.dumps(res['got'], ensure_ascii=False), flush=True)
    frames(pg, 3); pg.screenshot(path=str(OUT / "02_found.png"))
    # 4. подсказка Васи: круг на миникарте и метка на рулетке
    res['hint'] = pg.evaluate("(() => { " + LIB + """ calm(); const s0 = S.list.find((q) => !S.found.has(q.id) && Math.hypot(q.x - me.x, q.z - me.z) > 200);
      me.x = s0.x + 200; me.z = s0.z; me.vx = me.vz = 0; R.camPos = null; S.hint = null; S.hintT = 0; const n0 = L.length; const inp0 = R.input; R.input = still; R.tick(dt); R.input = inp0;
      const h = S.hint; if (!h) return { hint: null, msgs: L.slice(n0) }; const st = S.list.find((q) => q.id === h.id);
      return { hint: !!h, r: h.r, inside: Math.hypot(h.x - st.x, h.z - st.z) <= h.r, dist: Math.round(Math.hypot(st.x - me.x, st.z - me.z)), msgs: L.slice(n0) }; })()""")
    pg.evaluate("window.__G.Game.hold = false"); pg.wait_for_timeout(900); pg.evaluate("window.__G.Game.hold = true")
    res['radar'] = pg.evaluate("(() => document.getElementById('rRadarIn').innerText.replace(/\\s+/g, ' '))()")
    print('hint', json.dumps(res['hint'], ensure_ascii=False), res['radar'][:160], flush=True)
    pg.screenshot(path=str(OUT / "03_hint_minimap.png"))
    # 5. итог смены: строка «заначки»
    pg.evaluate("window.__G.Game.hold = false"); pg.evaluate("window.__G.pauseOpen()"); pg.wait_for_timeout(300)
    pg.evaluate("document.getElementById('pQuit').click()"); pg.wait_for_timeout(2800)
    res['results'] = pg.evaluate("(() => { const r = window.__G.RACE.lastRes; return { stashN: r && r.stashN, text: document.getElementById('vsOver').innerText.replace(/\\s+/g, ' ').slice(0, 420) }; })()")
    print('results', json.dumps(res['results'], ensure_ascii=False)[:500], flush=True)
    pg.screenshot(path=str(OUT / "04_results.png"))
    # 6. перезапуск страницы: найденная заначка не появляется снова
    gid = res['got']['id']
    boot(pg)
    res['reload'] = pg.evaluate("""(id) => { const R = window.__G.RACE, S = R.stz; const M = R.stashM, m = new window.__G.THREE.Matrix4(); M.getMatrixAt(S.list.findIndex((q) => q.id === id), m); const sc = new window.__G.THREE.Vector3().setFromMatrixScale(m);
      return { found: S.found.has(id), total: S.found.size, scale: +sc.x.toFixed(3) }; }""", gid)
    print('reload', res['reload'], flush=True)
    res['errors'] = errs[:12]
    b.close()
(OUT / "res.json").write_text(json.dumps(res, ensure_ascii=False, indent=1))
print('errors', errs[:12])
