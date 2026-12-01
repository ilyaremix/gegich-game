"""Сезоны в браузере (этап 7.6): карточка в меню (горизонтально и вертикально), экран наград (20 ступеней, значок нарисован),
смена в «Свободном городе» - репутация идёт в сезон, строка в итоге; вся линейка - деньги и вещи сезона в гараже, отметка «+N наград»;
гараж - вещи сезона надеваются, чужого сезона не видно, текущего - «сезон» и не покупается; новый сезон - с нуля, вещи остаются;
машина в вещах сезона в гонке; скриншоты.

python3 -I tools/test/season.py next/index.html /tmp/season [high|low] [webkit]
"""
import datetime, functools, http.server, json, socketserver, sys, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

SRC = Path(sys.argv[1]).resolve(); OUT = Path(sys.argv[2]).resolve(); OUT.mkdir(parents=True, exist_ok=True)
Q = sys.argv[3] if len(sys.argv) > 3 else 'high'; WK = 'webkit' in sys.argv[4:]
class S(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.TCPServer(("127.0.0.1", 0), functools.partial(S, directory=str(SRC.parent))); threading.Thread(target=srv.serve_forever, daemon=True).start()
GL = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]
EPOCH = int(datetime.datetime(2026, 11, 30, 21, tzinfo=datetime.timezone.utc).timestamp() * 1000); DAY = 86400000; LEN = 28 * DAY
INIT = """(() => { let s = 4747; Math.random = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  try { localStorage.setItem('gegich_onb', '1'); } catch (e) {} })();"""
LIVE = "(() => { const R = window.__G.RACE; return R.active && !R.frozen && R.t > 0.3; })()"
res = {}; fails = []
def check(name, cond, info=None):
    print(('ok   ' if cond else 'FAIL ') + name + ('' if info is None else '  ' + json.dumps(info, ensure_ascii=False)[:300]), flush=True)
    if not cond: fails.append(name)
def vis(pg, id): return pg.evaluate("(id) => !document.getElementById(id).classList.contains('hidden')", id)
def card(pg): return pg.evaluate("(() => document.getElementById('mnSeason').innerText.replace(/\\s+/g, ' '))()")
def prof(pg): return pg.evaluate("(() => { const P = window.__G.PROFILE.PROF; return { money: P.money, xp: P.xp, season: P.season, have: P.gar.have }; })()")

with sync_playwright() as p:
    if WK: b = p.webkit.launch(); ctx = b.new_context(viewport={"width": 915, "height": 412}, device_scale_factor=2, has_touch=True)
    else: b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=GL); ctx = b.new_context(viewport={"width": 915, "height": 412}, device_scale_factor=2, is_mobile=True, has_touch=True)
    errs = []
    pg = ctx.new_page(); pg.add_init_script(INIT); pg.on("pageerror", lambda e: errs.append(str(e))); pg.on("console", lambda m: errs.append(m.text) if m.type == "error" and "404" not in m.text and "telegram" not in m.text.lower() and "ERR_FAILED" not in m.text else None)
    pg.goto(f"http://127.0.0.1:{srv.server_address[1]}/{SRC.name}#debug&q={Q}", wait_until="load", timeout=180000)
    pg.wait_for_function("document.getElementById('loading').classList.contains('hidden')", timeout=240000)
    pg.evaluate(f"window.__G.PROFILE.setClock({EPOCH + 3 * DAY})"); pg.evaluate("window.__G.menuRefresh()"); pg.wait_for_timeout(400)
    # 1. карточка в меню
    c = card(pg); P0 = prof(pg)
    check('меню: «СЕЗОН 1», тема, ступень 0/20, ещё 25 дн.', 'СЕЗОН 1' in c and 'Пакетный Новый год' in c and 'ступень 0/20' in c and '25 ДН' in c, c)
    check('прогресс сезона - с текущей репутации', P0['season'] and P0['season']['n'] == 1 and P0['season']['xp0'] == P0['xp'], P0['season'])
    pg.screenshot(path=str(OUT / '01_menu.png'))
    pg.set_viewport_size({'width': 412, 'height': 915}); pg.wait_for_timeout(700)
    res['port'] = pg.evaluate("(() => { const e = document.getElementById('mnSeason'), r = e.getBoundingClientRect(), q = document.querySelector('#menu .mn-quote').getBoundingClientRect(); return { inCol: e.parentNode.classList.contains('mn-col'), top: Math.round(r.top), quoteBottom: Math.round(q.bottom), w: Math.round(r.width), h: Math.round(r.height) }; })()")
    check('вертикально: карточка в колонке меню, под цитатой', res['port']['inCol'] and res['port']['top'] >= res['port']['quoteBottom'] - 2 and res['port']['h'] > 40, res['port'])
    pg.screenshot(path=str(OUT / '02_menu_portrait.png'))
    pg.set_viewport_size({'width': 915, 'height': 412}); pg.wait_for_timeout(700)
    check('горизонтально: карточка снова справа', pg.evaluate("(() => !document.getElementById('mnSeason').parentNode.classList.contains('mn-col'))()"))
    # 2. экран сезона
    pg.evaluate("document.getElementById('mnSeason').click()"); pg.wait_for_timeout(400)
    res['screen'] = pg.evaluate("""(() => { const tiles = document.querySelectorAll('#seGrid .se-t'), cv = document.querySelector('#seGrid canvas'); let px = 0;
      if (cv) { const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; for (let i = 3; i < d.length; i += 4) if (d[i] > 0) px++; }
      return { vis: !document.getElementById('season').classList.contains('hidden'), menu: !document.getElementById('menu').classList.contains('hidden'), tiles: tiles.length, items: document.querySelectorAll('#seGrid .se-t.it').length,
        next: (document.querySelector('#seGrid .se-t.next b') || {}).textContent, badgePx: px, h: document.getElementById('seH').textContent, rec: document.getElementById('seRec').innerText.replace(/\\s+/g, ' '), t20: tiles[19] && tiles[19].innerText.replace(/\\s+/g, ' ') }; })()""")
    check('экран сезона: 20 ступеней, 4 вещи, следующая - 1, значок нарисован', res['screen']['vis'] and not res['screen']['menu'] and res['screen']['tiles'] == 20 and res['screen']['items'] == 4 and res['screen']['next'] == '1' and res['screen']['badgePx'] > 1500, res['screen'])
    pg.screenshot(path=str(OUT / '03_season_screen.png'))
    pg.set_viewport_size({'width': 412, 'height': 915}); pg.wait_for_timeout(500); pg.screenshot(path=str(OUT / '04_season_portrait.png')); pg.set_viewport_size({'width': 915, 'height': 412}); pg.wait_for_timeout(400)
    pg.evaluate("document.getElementById('seasonBack').click()"); pg.wait_for_timeout(300)
    check('назад - в меню', vis(pg, 'menu') and not vis(pg, 'season'))
    # 3. смена в «Свободном городе»: репутация в сезон, строка в итоге
    pg.evaluate("document.getElementById('startBtn').click()"); pg.wait_for_function(LIVE, timeout=60000)
    pg.wait_for_timeout(2500); xp0 = prof(pg)['xp']
    pg.evaluate("window.__G.pauseOpen()"); pg.wait_for_timeout(300); pg.evaluate("document.getElementById('pQuit').click()"); pg.wait_for_timeout(2800)
    P1 = prof(pg); txt = pg.evaluate("(() => document.getElementById('resDaily').innerText.replace(/\\s+/g, ' '))()")
    check('итог смены: репутация пришла и в сезон, строка «сезон 1: ступень»', P1['xp'] > xp0 and P1['xp'] - P1['season']['xp0'] == P1['xp'] - P0['xp'] and 'сезон 1: ступень 0/20' in txt, {'xp': P1['xp'] - xp0, 'txt': txt})
    pg.screenshot(path=str(OUT / '05_results.png'))
    pg.evaluate("document.getElementById('vsMenu').click()"); pg.wait_for_timeout(1500)
    # 4. вся линейка: репутация +8200 (как за ~25 смен)
    m0 = prof(pg)['money']
    pg.evaluate("(() => { const P = window.__G.PROFILE.PROF; P.xp += 8200; window.__G.PROFILE.save(); window.__G.menuRefresh(); })()"); pg.wait_for_timeout(300)
    P2 = prof(pg); c2 = card(pg)
    have = P2['have']
    check('вещи сезона в гараже: краска, диски, значок, образ', 'z1p' in have['p'] and 'z1r' in have['r'] and 'z1s' in have['s'] and 'z1o' in have['o'], {k: [x for x in v if x.startswith('z')] for k, v in have.items()})
    check('деньги линейки +20 000 ₽, 20 наград', P2['money'] - m0 == 20000 and len(P2['season']['got']) == 20, {'money': P2['money'] - m0, 'got': len(P2['season']['got'])})
    check('меню: «ступень 20/20», отметка «+20 НАГРАД»', 'ступень 20/20' in c2 and '+20 НАГРАД' in c2, c2)
    pg.screenshot(path=str(OUT / '06_menu_rewards.png'))
    pg.evaluate("document.getElementById('mnSeason').click()"); pg.wait_for_timeout(400)
    res['all'] = pg.evaluate("(() => ({ got: document.querySelectorAll('#seGrid .se-t.got').length, rec: document.getElementById('seRec').innerText.replace(/\\s+/g, ' ') }))()")
    check('экран: все 20 получены, «сезон закрыт»', res['all']['got'] == 20 and 'сезон закрыт' in res['all']['rec'], res['all'])
    pg.screenshot(path=str(OUT / '07_season_all.png'))
    pg.evaluate("document.getElementById('seasonBack').click()"); pg.wait_for_timeout(300)
    check('посмотрел - отметка пропала', '+20' not in card(pg) and prof(pg)['season'].get('fresh', 0) == 0, card(pg))
    # 5. гараж: надеть вещи сезона
    pg.evaluate("document.getElementById('garageBtn').click()"); pg.wait_for_timeout(1500)
    pg.evaluate("document.querySelector('#garage .tabs [data-tab=look]').click()"); pg.wait_for_timeout(300)
    for k, i in (('p', 'z1p'), ('r', 'z1r'), ('s', 'z1s')):
        pg.evaluate("([k, i]) => { const b = document.querySelector('#garBody [data-k=\"' + k + '\"][data-i=\"' + i + '\"]'); if (b) b.click(); }", [k, i]); pg.wait_for_timeout(1200)
    res['gar'] = pg.evaluate("""(() => { const P = window.__G.PROFILE.PROF, c = P.gar.cos.zhiga || {}; return { cos: c, z3p: !!document.querySelector('#garBody [data-i="z3p"]'), money: P.money, msg: document.querySelector('#garBody .gar-msg').textContent }; })()""")
    check('гараж: краска, диски и значок сезона надеты бесплатно', res['gar']['cos'].get('p') == 'z1p' and res['gar']['cos'].get('r') == 'z1r' and res['gar']['cos'].get('s') == 'z1s' and res['gar']['money'] == P2['money'], res['gar'])
    check('гараж: вещей чужих сезонов (не полученных) не видно', not res['gar']['z3p'])
    pg.wait_for_timeout(1500); pg.screenshot(path=str(OUT / '08_garage_look.png'))
    pg.evaluate("document.querySelector('#garage .tabs [data-tab=geg]').click()"); pg.wait_for_timeout(300)
    pg.evaluate("document.querySelector('#garBody [data-k=\"o\"][data-i=\"z1o\"]').click()"); pg.wait_for_timeout(1500)
    check('образ сезона «Дед Пакет» надет', prof(pg)['have'] and pg.evaluate("window.__G.PROFILE.PROF.gar.look") == 'z1o')
    pg.screenshot(path=str(OUT / '09_garage_gegich.png'))
    # 6. следующий сезон: вещи текущего видны с пометкой «сезон», купить нельзя; прогресс с нуля
    pg.evaluate(f"window.__G.PROFILE.setClock({EPOCH + LEN + 2 * DAY})")
    pg.evaluate("document.querySelector('#garage .tabs [data-tab=look]').click()"); pg.wait_for_timeout(300)
    res['s2gar'] = pg.evaluate("""(() => { const b = document.querySelector('#garBody [data-k="p"][data-i="z2p"]'); if (!b) return { shown: false }; const t = b.innerText; b.click();
      return { shown: true, tag: t, msg: document.querySelector('#garBody .gar-msg').textContent, have: window.__G.PROFILE.PROF.gar.have.p.indexOf('z2p') >= 0 }; })()""")
    check('сезон 2 в гараже: краска «иней» с пометкой «сезон», не покупается - «ступень 12»', res['s2gar'].get('shown') and 'сезон' in res['s2gar']['tag'] and 'ступень 12' in res['s2gar']['msg'] and not res['s2gar']['have'], res['s2gar'])
    pg.evaluate("document.getElementById('garBack').click()"); pg.wait_for_timeout(600)
    c3 = card(pg); P3 = prof(pg)
    check('сезон 2: «Крещенский мороз», ступень 0/20, вещи сезона 1 остались', 'СЕЗОН 2' in c3 and 'Крещенский' in c3 and 'ступень 0/20' in c3 and P3['season']['xp0'] == P3['xp'] and 'z1p' in P3['have']['p'], c3)
    pg.screenshot(path=str(OUT / '10_menu_season2.png'))
    # 7. в гонке: Жига в краске, дисках и значке сезона, Гегич в образе - кадр сбоку
    pg.evaluate("document.getElementById('startBtn').click()"); pg.wait_for_function(LIVE, timeout=60000)
    res['race'] = pg.evaluate("""(() => { const G = window.__G, R = G.RACE, me = R.me; G.Game.hold = true; G.PREF.cine = false;
      const a = me.a || 0, sx = Math.cos(a), sz = -Math.sin(a); R.dbgCam = [me.x + sx * 5.2, me.y + 1.4, me.z + sz * 5.2, me.x, me.y + 0.6, me.z, 45];
      for (let i = 0; i < 4; i++) R.tick(1 / 30); return { car: me.carId, look: G.PROFILE.PROF.gar.look, calls: G.renderer.info.render.calls }; })()""")
    pg.evaluate("window.__G.renderer.getContext().finish()"); pg.screenshot(path=str(OUT / '11_race_car.png'))
    check('гонка идёт в вещах сезона', res['race']['look'] == 'z1o', res['race'])
    pg.evaluate("window.__G.RACE.dbgCam = null; window.__G.Game.hold = false")
    check('без ошибок на странице', not errs, errs[:5])
    b.close()
json.dump(res, open(OUT / 'season.json', 'w'), ensure_ascii=False, indent=1)
print('season.py:', 'FAIL ' + str(len(fails)) + ': ' + '; '.join(fails) if fails else 'ok')
sys.exit(1 if fails else 0)
