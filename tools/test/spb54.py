"""Петербургские фишки (этап 5.4): погода (ночь, белые ночи, дождь), шаверма-ларьки, парадные, разводные мосты, ралли, онбординг.

python3 -I tools/test/spb54.py next/index.html /tmp/s54 high [webkit] [сцены через запятую: weather,shawa,door,bridge,rally,onb,voices]
voices пишет docs/voices.md; voiceplay - запись вместо синтеза, обрезка тишины, громкость, мегафон: нужна сборка с тестовыми
записями (как её сделать - CLAUDE.md, «голоса друзей»)
"""
import functools, http.server, json, socketserver, sys, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

SRC = Path(sys.argv[1]).resolve(); OUT = Path(sys.argv[2]).resolve(); OUT.mkdir(parents=True, exist_ok=True)
Q = sys.argv[3] if len(sys.argv) > 3 else 'high'
WK = 'webkit' in sys.argv[4:]
SC = ([a for a in sys.argv[4:] if a != 'webkit'] or ['weather,shawa,door,bridge,rally,onb,voices'])[0].split(',')
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.TCPServer(("127.0.0.1", 0), functools.partial(H, directory=str(SRC.parent)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
url = f"http://127.0.0.1:{srv.server_address[1]}/{SRC.name}#debug&q={Q}"
GL = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]
errors, fails = [], []
def ok(c, m):
    print(('  ok   ' if c else '  FAIL ') + m)
    if not c: fails.append(m)

with sync_playwright() as p:
    b = p.webkit.launch() if WK else p.chromium.launch(executable_path='/usr/bin/google-chrome', args=GL)
    ctx = b.new_context(viewport={"width": 915, "height": 412}, device_scale_factor=2, is_mobile=not WK, has_touch=True)
    ctx.route("**/*", lambda r: r.continue_() if r.request.url.startswith(("http://127.0.0.1", "blob:", "data:")) else r.abort())
    ctx.add_init_script("try { if (!sessionStorage.getItem('t54')) { sessionStorage.setItem('t54', '1'); localStorage.setItem('gegich_onb', '1'); } } catch (e) {}")  # онбординг проверяется отдельно
    pg = ctx.new_page()
    pg.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    pg.on("pageerror", lambda e: errors.append("PAGEERROR " + str(e)))
    pg.goto(url, wait_until="load", timeout=120000)
    pg.wait_for_function("document.getElementById('loading').classList.contains('hidden')", timeout=120000)
    pg.wait_for_timeout(800)
    J = lambda js: pg.evaluate(js)
    def city(force=None):
        J(f"__G.RACE.weatherForce = {json.dumps(force)}")
        J("__G.RACE.active && __G.RACE.stop(); __G.raceCity()")
        pg.wait_for_function("__G.RACE.active && !__G.RACE.frozen && !__G.RACE.ended && document.getElementById('vsOver').classList.contains('hidden')", timeout=60000); pg.wait_for_timeout(600)
    def shot(name): pg.screenshot(path=str(OUT / f"{name}_{Q}.jpg"), type="jpeg", quality=82)
    if 'weather' in SC:
        for w in ['night', 'white', 'rain']:
            city(w)
            r = J("({ w: __G.RACE.weather, rain: __G.RACE.rain.visible, wet: __G.RACE.wetK, fog: __G.RACE.scene.fog.far })")
            ok(r['w'] == w and r['rain'] == (w == 'rain'), f'погода {w}: {r}')
            J("__G.RACE.dbgCam = null"); pg.wait_for_timeout(400); shot('weather_' + w)
        J("__G.RACE.weatherForce = null")
    if 'shawa' in SC:
        city('night')
        n = J("(__G.RACE.shawa || []).length"); ok(n >= 6, f'шаверма-ларьков: {n}')
        r = J("""(() => { const R = __G.RACE, me = R.me, K = R.shawa[0]; me.hp = 30; me.x = K.x + Math.sin(K.a) * 4; me.z = K.z + Math.cos(K.a) * 4; me.vx = me.vz = 0; me.y = K.y; K.cd = 0;
          for (let i = 0; i < 4; i++) R.tick(0.02); R.dbgCam = [K.x + Math.sin(K.a) * 9 + Math.cos(K.a) * 4, K.y + 3, K.z + Math.cos(K.a) * 9 - Math.sin(K.a) * 4, K.x, K.y + 1.4, K.z, 55]; return { hp: me.hp, cd: K.cd }; })()""")
        ok(r['hp'] >= 70 and r['cd'] > 0, f'шаверма починила: {r}')
        pg.wait_for_timeout(500); shot('shawa'); J("__G.RACE.dbgCam = null")
    if 'door' in SC:
        city('night')
        r = J("""(() => { const R = __G.RACE, me = R.me, RW = __G.RW; window.__G.raceDoor(R); for (let i = 0; i < 40; i++) R.tick(0.03);
          // ищем точку у стены дома рядом
          let best = null; for (let a = 0; a < 60 && !best; a++) for (let r = 4; r < 60 && !best; r += 2) { const x = me.x + Math.cos(a) * r, z = me.z + Math.sin(a) * r; if (__G.spbRoofH(RW, x + 1.2, z) > 3 && __G.spbRoofH(RW, x, z) === 0) best = [x, z]; }
          if (!best) return { err: 'нет стены' }; me.x = best[0]; me.z = best[1]; me.vx = me.vz = 0; R.city.sightT = 0; R.tick(0.02); R.city.sightT = 0; R.tick(0.02); return { hide: R.city.hide, k: R.city.hideK, foot: me.foot }; })()""")
        ok(r.get('k') == 'в парадной' and r.get('hide', 0) >= 3, f'парадная: {r}')
    if 'bridge' in SC:
        city('night')
        sp = J("(__G.RW.spans || []).map(s => ({ n: s.name, L: s.L, hw: Math.round(s.hw * 10) / 10, x: Math.round(s.x), z: Math.round(s.z) }))")
        print('  пролёты:', sp)
        ok(len(sp) == 3, f'нашлись 3 разводных пролёта')
        JUMP = """(a) => { const G = __G, R = G.RACE, me = R.me, S = G.RW.spans.find(s => s.name.indexOf(a.name) >= 0), Sc = { cycle: 180, warn: 15, rise: 14 };
          R.t = S.off + Sc.warn + Sc.rise * a.k; R.bridgeN = 0; me.bj = null; R.frozen = false;
          const back = S.L + a.run; me.x = S.x - S.ux * back; me.z = S.z - S.uz * back; me.y = 0; me.air = false; me.vy = 0;
          me.a = Math.atan2(-S.ux, -S.uz); me.vx = S.ux * a.v; me.vz = S.uz * a.v; me.w = 0; me.hp = 100; me.wreck = 0; me.sunk = 0;
          R.input = function () { return { gas: 1, brake: 0, steer: 0 }; }; let maxY = 0, ang = 0, cam = null;
          const real = G.renderer.render; G.renderer.render = function () {}; // без отрисовки - программный GPU медленный
          try { for (let i = 0; i < a.steps; i++) { R.tick(1 / 60); maxY = Math.max(maxY, me.y); ang = S.a; if (i === a.shot) { cam = [me.x - S.nx * 26, me.y + 6, me.z - S.nz * 26, me.x, me.y, me.z, 50]; break; } } } finally { G.renderer.render = real; }
          const q = { s: (me.x - S.x) * S.ux + (me.z - S.z) * S.uz };
          R.dbgCam = cam; return { n: R.bridgeN || 0, maxY: Math.round(maxY * 10) / 10, s: Math.round(q.s), ang: Math.round(ang * 100) / 100, sunk: !!me.sunk, y: Math.round(me.y * 10) / 10, slow: R.slowK }; }"""
        r = J("(" + JUMP + ")({ name: 'Троицкий', k: 0.33, run: 70, v: 33, steps: 800, shot: 999 })")
        ok(r['n'] == 1 and r['s'] > 10, f'перепрыгнул разводящийся Троицкий: {r}')
        city('night')
        r2 = J("(" + JUMP + ")({ name: 'Троицкий', k: 0.33, run: 70, v: 33, steps: 150, shot: 120 })")
        pg.wait_for_timeout(300); shot('bridge_jump'); J("__G.RACE.dbgCam = null")
        city('night')
        r3 = J("(" + JUMP + ")({ name: 'Литейный', k: 1.5, run: 45, v: 30, steps: 240, shot: 999 })")
        ok(r3['n'] == 0 and r3['s'] < 0, f'разведённый Литейный - не проехать: {r3}')
        cut = J("(() => { const R = __G.RACE; return R.spanCut; })()")
        ok(cut and any(cut), f'полиция не строит маршрут через разведённый мост: {cut}')
        J("(() => { const R = __G.RACE, S = __G.RW.spans.find(s => s.name.indexOf('Дворцовый') >= 0); R.t = S.off + 15 + 14 + 10; R.tick(0.016); const me = R.me; R.dbgCam = [S.x - S.nx * 55 - S.ux * 30, 18, S.z - S.nz * 55 - S.uz * 30, S.x, 4, S.z, 50]; })()")
        pg.wait_for_timeout(400); shot('bridge_open'); J("__G.RACE.dbgCam = null")
    if 'rally' in SC:
        J("__G.RACE.active && __G.RACE.stop(); document.getElementById('menu').classList.remove('hidden')")
        J("document.getElementById('rallyBtn').click()"); pg.wait_for_timeout(400)
        nr = J("document.querySelectorAll('#rallyList .rly').length"); ok(nr >= 3, f'маршрутов в списке: {nr}')
        shot('rally_menu')
        J("document.querySelector('#rallyList [data-r=castle]').click()")
        pg.wait_for_function("__G.RACE.active && !__G.RACE.frozen && __G.RACE.rally", timeout=60000); pg.wait_for_timeout(500)
        r = J("(() => { const R = __G.RACE, L = R.rally; return { cps: L.RT.cps.length, len: Math.round(L.RT.cps[L.RT.cps.length - 1].d), title: document.getElementById('hcTitle').textContent, cops: R.cops.length, mode: R.mode, w: R.weather }; })()")
        ok(r['cps'] >= 4 and r['title'] == 'РАЛЛИ' and r['cops'] == 0 and r['w'] == 'night', f'ралли «Вокруг замка»: {r}')
        shot('rally_start')
        RUN = "() => { const G = __G, R = G.RACE, L = R.rally, me = R.me, real = G.renderer.render; G.renderer.render = function () {}; try { for (const c of L.RT.cps) { for (let i = 0; i < 90 && !R.ended; i++) R.tick(1 / 30); me.x = c.x; me.z = c.z; me.vx = me.vz = 0; R.tick(1 / 30); if (R.ended) break; } } finally { G.renderer.render = real; } return { ended: R.ended, splits: L.run.splits.length, t: L.finT }; }"
        r1 = J("(" + RUN + ")()")
        ok(r1['ended'] and r1['splits'] == r['cps'], f'финиш после всех пунктов: {r1}')
        pg.wait_for_function("!document.getElementById('vsOver').classList.contains('hidden')", timeout=30000)
        v = J("document.getElementById('vsTitle').textContent"); rec = J("(() => { const r = __G.rallyRecs().castle; return r && { t: r.t, g: (r.ghost || '').length, n: r.splits.length }; })()")
        ok(v == 'НОВЫЙ РЕКОРД' and rec and rec['g'] > 100, f'рекорд и призрак сохранены: {v} {rec}')
        shot('rally_result')
        J("document.getElementById('vsAgain').click()")
        pg.wait_for_function("__G.RACE.active && !__G.RACE.frozen && __G.RACE.rally && !__G.RACE.ended", timeout=60000)
        g = J("(() => { const R = __G.RACE, L = R.rally; for (let i = 0; i < 40; i++) R.tick(1 / 30); return { best: !!L.best, gm: !!L.gm, vis: L.gm && L.gm.visible, gx: L.gm && Math.round(L.gm.position.x) }; })()")
        ok(g['best'] and g['gm'], f'второй заезд: призрак на трассе {g}')
        J("(() => { const R = __G.RACE, me = R.me; R.dbgCam = [me.x + 10, me.y + 6, me.z + 10, me.x, me.y + 1, me.z, 55]; })()")
        pg.wait_for_timeout(500); shot('rally_ghost'); J("__G.RACE.dbgCam = null")
    if 'onb' in SC:
        J("try { localStorage.removeItem('gegich_onb'); } catch (e) {}")
        city('night')
        r = J("(() => { const R = __G.RACE; return { onb: !!R.onb, call: !document.getElementById('onbCall').classList.contains('hidden'), txt: document.getElementById('onbTxt').textContent }; })()")
        ok(r['onb'] and r['call'] and 'Казанской' in r['txt'], f'первая смена: звонок Васи {r}')
        shot('onb_call')
        STEP = "(a) => { const G = __G, R = G.RACE, me = R.me, real = G.renderer.render; G.renderer.render = function () {}; try { for (let i = 0; i < a.n; i++) { if (a.move && i === 0) { const sp = R.pkSpot(); me.x = sp[0]; me.z = sp[1]; me.y = sp[2] || 0; me.vx = me.vz = 0; } if (a.pk !== undefined) R.pk = a.pk; if (a.calm && R.city) { R.city.W.state = 'calm'; } R.tick(1 / 30); } } finally { G.renderer.render = real; } return { st: R.onb ? R.onb.st : 'done', stars: R.city ? R.city.W.stars : -1, state: R.city ? R.city.W.state : '' }; }"
        a = J("(" + STEP + ")({ n: 160 })"); ok(a['st'] in (1, 2), f'через 5 с - газ и руль: {a}')
        b2 = J("(" + STEP + ")({ n: 30, move: true })"); ok(b2['st'] == 3 and b2['state'] != 'calm', f'поехал, довёз первый заказ - патруль на хвосте: {b2}')
        d = J("(" + STEP + ")({ n: 140, calm: true })"); ok(d['st'] == 'done' and J("localStorage.getItem('gegich_onb')") == '1', f'ушёл - «Красава. Дальше сам»: {d}')
        J("try { localStorage.removeItem('gegich_onb'); } catch (e) {}"); city('night')
        J("document.getElementById('onbSkip').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))")
        ok(J("!__G.RACE.onb && localStorage.getItem('gegich_onb') === '1'"), 'обучение можно пропустить')
    if 'voices' in SC:
        L = J("__G.voiceList()"); n_v = len([x for x in L if x['id'].startswith('vasya_')]); n_d = len([x for x in L if x['id'].startswith('dps_')])
        ok(n_v > 20 and n_d >= 3 and L[0]['id'] == 'vasya_01' and 'Казанской' in L[0]['text'], f'фраз для записи: Вася {n_v}, ДПС {n_d}')
        md = ['# Голоса друзей: фразы для записи (этап 5.4)', '',
              'Каждая фраза - отдельный файл, имя файла = id из таблицы: `vasya_01.m4a`, `dps_03.mp3` (подойдут `.mp3`, `.m4a`, `.ogg`, `.webm`, `.wav`).',
              'Записывать можно прямо на телефон: тишину в начале и в конце и громкость игра выровняет сама. Фразы ДПС - обычным голосом, звук мегафона игра добавит сама.',
              'Есть запись - игра играет её вместо синтеза речи, нет - говорит синтезом.', '',
              'Для разработчика: присланные файлы перегнать в mp3 (моно, 64-96 кбит/с - mp3 играют все браузеры) и положить в `game/src/assets/voice/`.', '',
              '| id | кто | фраза |', '|---|---|---|']
        md += [f"| {x['id']} | {x['who']} | {x['text']} |" for x in L]
        Path(sys.argv[1]).resolve().parent.parent.joinpath('docs', 'voices.md').write_text('\n'.join(md) + '\n', encoding='utf-8')
        print('  docs/voices.md:', len(L), 'фраз')
    if 'voiceplay' in SC:  # нужна сборка с тестовыми записями (CLAUDE.md, «голоса друзей»): vasya_01.wav, dps_01.mp3, vasya_02.m4a, vasya_03.ogg
        pg.keyboard.press('z'); J("__G.Snd.init(); __G.Snd.ctx && __G.Snd.ctx.resume()")
        try: pg.wait_for_function("__G.Snd.ctx && __G.Snd.ctx.state === 'running'", timeout=8000)
        except Exception: pass
        st = J("__G.Snd.ctx ? __G.Snd.ctx.state : 'нет'"); ok(st == 'running', f'звук включился: {st}')
        synth = J("!!(window.speechSynthesis && window.SpeechSynthesisUtterance)")
        # заглушка на прототипе: WebKit может пересоздать обёртку speechSynthesis, и свойство на ней пропадёт
        J("window.__spk = 0; try { SpeechSynthesis.prototype.speak = function () { window.__spk++; }; } catch (e) {}")
        L = {x['id']: x for x in J("__G.voiceList()")}
        nf = J("__G.voiceFiles()"); ok(nf >= 4, f'тестовых записей в сборке: {nf}')
        EXP = {'vasya_01': dict(lead=0.8, sig=1.2, fx=None, k=(3, 8)), 'dps_01': dict(lead=0.3, sig=1.0, fx='mega', k=(0.2, 0.6)),
               'vasya_02': dict(lead=0.5, sig=1.0, fx=None, k=(0.6, 2.5)), 'vasya_03': dict(lead=0.5, sig=1.0, fx=None, k=(0.6, 2.5))}
        bad = []
        for vid, e in EXP.items():
            if vid not in L or not L[vid]['has']: ok(False, f'{vid}: нет в сборке'); continue
            say = f"window.__spk = 0; __G.rSay({json.dumps(L[vid]['text'])}, 1, 1)"
            J(say); pg.wait_for_function(f"__G.voiceState({json.dumps(vid)}) !== 'wait'", timeout=15000)
            if J(f"__G.voiceState({json.dumps(vid)})") == 'fail':
                J(say); spk = J("window.__spk"); bad.append(vid)
                # wav и mp3 обязаны играть везде; m4a/ogg не декодирует WebKit для Linux (на iPhone играют) - тогда фразу говорит синтез
                ok(WK and vid in ('vasya_02', 'vasya_03') and (spk == 1 or not synth), f'{vid}: не декодировалась - говорит синтез ({spk})'); continue
            pg.wait_for_timeout(100); v = J("__G.voiceLast()"); spk = J("window.__spk")
            good = v and v['id'] == vid and v['fx'] == e['fx'] and e['lead'] - 0.16 <= v['t0'] <= e['lead'] and e['sig'] <= v['dur'] <= e['sig'] + 0.4 and e['k'][0] <= v['k'] <= e['k'][1] and spk == 0
            ok(good, f'{vid}: запись вместо синтеза, обрезка и громкость {v}, синтез {spk}')
        if bad: print('  не декодировались в этом браузере:', bad)
        if 'vasya_04' in L and L['vasya_04']['has']:  # битый файл: в первый раз тишина, дальше фразу говорит синтез
            say = f"window.__spk = 0; __G.rSay({json.dumps(L['vasya_04']['text'])}, 1, 1)"
            J(say); pg.wait_for_function("__G.voiceState('vasya_04') !== 'wait'", timeout=15000); s4 = J("__G.voiceState('vasya_04')"); J(say); spk = J("window.__spk")
            ok(s4 == 'fail' and (spk == 1 or not synth), f'битая запись: {s4}, второй раз - синтез ({spk})')
        t = L['vasya_05']['text']; J(f"window.__spk = 0; __G.rSay({json.dumps(t)}, 1, 1)"); spk = J("window.__spk")
        ok(spk == 1 or not synth, f'фраза без записи - синтез ({spk}, синтез в браузере: {synth})')
        # оффлайн-рендер той же цепочки: тихая и громкая записи выходят одной громкости, мегафон не глушит и не рвёт звук
        RND = """async (a) => { const E = __G.voiceBuf(a.id); if (!E) return null; const sr = E.b.sampleRate, oc = new OfflineAudioContext(1, Math.ceil(sr * E.m.dur), sr);
          const s = __G.voiceChain(oc, oc.destination, E.b, E.m, 1, 1, a.fx); s.start(0, E.m.t0, E.m.dur); const r = await oc.startRendering(), d = r.getChannelData(0);
          let s2 = 0, pk = 0; for (let i = 0; i < d.length; i++) { const v = d[i]; s2 += v * v; if (Math.abs(v) > pk) pk = Math.abs(v); }
          return { rms: Math.round(Math.sqrt(s2 / d.length) * 1000) / 1000, peak: Math.round(pk * 100) / 100 }; }"""
        q = J(f"({RND})({json.dumps({'id': 'vasya_01', 'fx': None})})"); lo = J(f"({RND})({json.dumps({'id': 'dps_01', 'fx': None})})"); mg = J(f"({RND})({json.dumps({'id': 'dps_01', 'fx': 'mega'})})")
        ok(q and lo and 0.04 <= q['rms'] <= 0.12 and 0.7 <= q['rms'] / max(lo['rms'], 1e-6) <= 1.4 and q['peak'] <= 1 and lo['peak'] <= 1, f'тихая и громкая запись после выравнивания: {q} / {lo}')
        ok(mg and 0.02 <= mg['rms'] <= 0.2 and mg['peak'] <= 1, f'мегафон: {mg}')
    print('ошибки консоли:', [e for e in errors if 'ERR_FAILED' not in e][:6] or 'нет')
    b.close()
if fails: print('ПРОВАЛЕНО:', len(fails)); sys.exit(1)
