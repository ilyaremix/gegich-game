"""Этап 6.1: онлайн при плохой сети - прод против новой сборки, два отдельных браузера.

python3 -I tools/test/netsmooth.py index.html next/index.html /tmp/ns [задержка разброс доля_зависаний зависание_мс]
Между игрой и локальным брокером - прокси netsim.mjs (по умолчанию «мобильная» сеть: 80 мс, разброс 40 мс,
2% сообщений зависают на 0,3 с - следом приходит пачка). Хост едет змейкой 3 раза по 12 с (этап 6.2: в эмуляции
12-15 кадров в секунду, один заезд даёт большой разброс - берём медиану рывков и среднее остального); хост пишет каждый
кадр, где его машина на самом деле, гость - где он её видит (общие часы - performance.timeOrigin + now).
Считаем: рывки (99-й процентиль ускорения видимой машины), отставание (сдвиг по времени, при котором видимая
машина лучше всего совпадает с настоящей), ошибку «сейчас» (расстояние до того места, где хост на самом деле).
Потом обрыв: «drop» - сеть пропала на 4 с; «hole» - старые соединения молча умерли (как после смены сети у
телефона). Смотрим, через сколько гость снова видит машину хоста и не закончилась ли гонка.
"""
import functools, http.server, json, math, socketserver, subprocess, sys, threading, time
from pathlib import Path
from playwright.sync_api import sync_playwright

A = sys.argv[1:]
BUILDS = [Path(A[0]).resolve(), Path(A[1]).resolve()]
OUT = Path(A[2]).resolve(); OUT.mkdir(parents=True, exist_ok=True)
NETP = A[3:7] if len(A) >= 7 else ['80', '40', '0.02', '300']
HERE = Path(__file__).resolve().parent
GL = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]

REC = """(who) => { const R = window.__G.RACE, N = window.__G.NET; window.__rec = []; window.__recOn = true;
  const hostId = N.host ? N.id : (N.roster[0] && N.roster[0].id);
  const f = () => { if (!window.__recOn) return; const c = who === 'me' ? R.me : R.byId[hostId];
    if (c && R.active) window.__rec.push(who === 'me' ? [performance.timeOrigin + performance.now(), c.x, c.z, c.a, c.vx, c.vz, c.y, c.st, R.t] : [performance.timeOrigin + performance.now(), c.x, c.z]); requestAnimationFrame(f); };
  requestAnimationFrame(f); return hostId; }"""
SEEN = """((hid) => { const R = window.__G.RACE, N = window.__G.NET, h = R.byId[hid]; return { at: h && h.netAt ? performance.timeOrigin + h.netAt : 0, active: R.active, ended: !!R.ended, mq: N.mq.map((c) => c && c.open ? 1 : 0).join(''), host: N.host }; })"""


def lerp_at(T, t):
    lo, hi = 0, len(T) - 1
    if t <= T[0][0]: return T[0][1], T[0][2]
    if t >= T[-1][0]: return T[-1][1], T[-1][2]
    while hi - lo > 1:
        m = (lo + hi) // 2
        if T[m][0] <= t: lo = m
        else: hi = m
    a, b = T[lo], T[hi]; u = (t - a[0]) / max(1e-9, b[0] - a[0])
    return a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u


def metrics(truth, disp):
    D = [d for d in disp if truth[0][0] + 1500 < d[0] < truth[-1][0] - 300]
    acc = []
    for i in range(1, len(D) - 1):
        h1, h2 = (D[i][0] - D[i - 1][0]) / 1000, (D[i + 1][0] - D[i][0]) / 1000
        if h1 <= 0 or h2 <= 0: continue
        ax = 2 * ((D[i + 1][1] - D[i][1]) / h2 - (D[i][1] - D[i - 1][1]) / h1) / (h1 + h2)
        az = 2 * ((D[i + 1][2] - D[i][2]) / h2 - (D[i][2] - D[i - 1][2]) / h1) / (h1 + h2)
        acc.append(math.hypot(ax, az))
    acc.sort()
    best = (0, 1e9)
    for L in range(0, 801, 10):
        e = sum(math.hypot(d[1] - p[0], d[2] - p[1]) for d in D for p in [lerp_at(truth, d[0] - L)]) / len(D)
        if e < best[1]: best = (L, e)
    now = sum(math.hypot(d[1] - p[0], d[2] - p[1]) for d in D for p in [lerp_at(truth, d[0])]) / len(D)
    fps = (len(D) - 1) / max(1e-9, (D[-1][0] - D[0][0]) / 1000)
    return {'p99': round(acc[int(len(acc) * 0.99)], 1), 'p50': round(acc[len(acc) // 2], 1), 'lag_ms': best[0], 'shape_m': round(best[1], 2), 'now_m': round(now, 2), 'fps': round(fps, 1), 'n': len(D)}


def run(build, tag):
    res = {'build': str(build)}
    bport, nport = 18890 + (7 if tag == 'new' else 0), 18990 + (7 if tag == 'new' else 0)
    broker = subprocess.Popen(["node", str(HERE / "broker.mjs"), str(bport)], stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
    sim = subprocess.Popen(["node", str(HERE / "netsim.mjs"), str(nport), str(bport)] + NETP + ['7'], stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
    time.sleep(1.5)
    class Q(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    h = functools.partial(Q, directory=str(build.parent))
    srv = socketserver.TCPServer(("127.0.0.1", 0), h); threading.Thread(target=srv.serve_forever, daemon=True).start()
    url = f"http://127.0.0.1:{srv.server_address[1]}/{build.name}#debug&q=low&broker=" + f"ws%3A%2F%2F127.0.0.1%3A{nport}"
    errs = []
    try:
        with sync_playwright() as p:
            b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=GL)
            pages = []
            for name in ("host", "guest"):
                ctx = b.new_context(viewport={"width": 760, "height": 340})
                ctx.route("**/*", lambda r: r.continue_() if r.request.url.startswith(("http://127.0.0.1", "blob:", "data:")) else r.abort())
                ctx.add_init_script("try { localStorage.setItem('gegich_onb', '1'); } catch (e) {}")
                pg = ctx.new_page(); pg.on("pageerror", lambda e, n=name: errs.append(n + ": " + str(e)))
                pg.goto(url, wait_until="load", timeout=120000); pages.append(pg)
            host, guest = pages
            for pg in pages: pg.wait_for_function("document.getElementById('loading').classList.contains('hidden')", timeout=120000)
            js = lambda pg, sel: pg.evaluate(f"document.querySelector('{sel}').click()")
            js(host, '#onlineBtn'); host.fill('#nickIn', 'Хост'); js(host, '#createBtn')
            host.wait_for_function("document.getElementById('roomCode').textContent.trim().length === 5 && !/-/.test(document.getElementById('roomCode').textContent)", timeout=20000)
            code = host.inner_text('#roomCode').strip()
            js(guest, '#onlineBtn'); guest.fill('#nickIn', 'Гость'); guest.fill('#codeIn', code); js(guest, '#joinBtn')
            try:
                host.wait_for_function("window.__G.NET.connected && window.__G.NET.roster.length >= 2", timeout=40000)
                guest.wait_for_function("window.__G.NET.inRoom && window.__G.NET.connected", timeout=40000)
            except Exception:
                dbg = "(() => { const N = window.__G.NET; return { inRoom: N.inRoom, connected: N.connected, roster: N.roster.map(r => r.role + ':' + r.id), id: N.id, hostId: N.hostId, mq: N.mq.map(m => m && m.open), status: document.getElementById('lobbyStatus').textContent }; })()"
                print('HOST', host.evaluate(dbg)); print('GUEST', guest.evaluate(dbg)); print('SIM', sim.stdout.readline() if sim.stdout else '')
                raise
            js(host, '#vsStart')
            for pg in pages: pg.wait_for_function("window.__G.RACE.active", timeout=40000)
            host.wait_for_timeout(5500)  # отсчёт
            sim.stdin.write('reset\n'); sim.stdin.flush(); tS = time.time(); rs0 = host.evaluate("window.__G.RACE.sends || 0"); runs = []
            for rep_i in range(3):
                hid = host.evaluate(REC, 'me'); guest.evaluate(REC, 'host')  # hid - id хоста (после передачи хоста roster[0] другой)
                host.keyboard.down("ArrowUp")
                for i in range(20):
                    k = "ArrowLeft" if i % 2 == 0 else "ArrowRight"
                    host.keyboard.down(k); host.wait_for_timeout(350); host.keyboard.up(k); host.wait_for_timeout(250)
                host.keyboard.up("ArrowUp")
                truth, disp = host.evaluate("window.__recOn = false, window.__rec"), guest.evaluate("window.__recOn = false, window.__rec")
                runs.append(metrics(truth, disp)); res.setdefault('traces', []).append([[round(v, 3) for v in r] for r in truth])  # этап 6.2: путь хоста кадр за кадром - для nettrace.mjs
                host.keyboard.down("ArrowDown"); host.wait_for_timeout(1500); host.keyboard.up("ArrowDown")  # остановиться перед следующим заездом
            res['runs'] = runs; res['nettrack'] = guest.evaluate("(id) => !!(window.__G.RACE.byId[id] && window.__G.RACE.byId[id].trk)", hid)
            res['smooth'] = {k: (sorted(r[k] for r in runs)[1] if k in ('p99', 'p50', 'lag_ms') else round(sum(r[k] for r in runs) / len(runs), 2)) for k in runs[0]}
            res['host_rs_s'] = round((host.evaluate("window.__G.RACE.sends || 0") - rs0) / (time.time() - tS), 1) if rs0 or host.evaluate("window.__G.RACE.sends || 0") else None  # этап 6.2: 'rs' хоста в секунду (у прода счётчика нет)
            sim.stdin.write('stat\n'); sim.stdin.flush(); dS = time.time() - tS
            while True:  # этап 6.2: сколько пакетов MQTT шлёт игра (на всех: хост и гость наверх)
                line = sim.stdout.readline()
                if not line or line.startswith('stat '): break
            if line:
                S = list(json.loads(line[5:]).values())[0]; res['smooth']['up_pkt_s'] = round(S['upP'] / dS, 1); res['smooth']['up_KBs'] = round(S['up'] / dS / 1024, 1); res['smooth']['down_KBs'] = round(S['down'] / dS / 1024, 1)
            # обрывы: сеть пропала на 4 с; соединения молча умерли (новые - через 3 с)
            for cmd, wait_s in (('drop 4000', 30), ('hole 3000', 40)):
                host.keyboard.down("ArrowUp")
                t0 = time.time() * 1000; sim.stdin.write(cmd + '\n'); sim.stdin.flush()
                back = None; last = None
                while time.time() * 1000 - t0 < wait_s * 1000:
                    host.wait_for_timeout(250); st = guest.evaluate(SEEN, hid); last = st
                    if st['at'] > t0 + 200 and (back is None):
                        back = round((st['at'] - t0) / 1000, 1); break
                host.keyboard.up("ArrowUp")
                host.wait_for_timeout(1500)
                g, hh = guest.evaluate(SEEN, hid), host.evaluate(SEEN, hid)
                res[cmd.split()[0]] = {'back_s': back, 'race_on': bool(g['active'] and not g['ended'] and hh['active'] and not hh['ended']), 'mq_guest': g['mq'], 'mq_host': hh['mq'], 'host_still_host': hh.get('host')}
                if back is None: break
            b.close()
    finally:
        sim.terminate(); broker.terminate(); srv.shutdown()
    res['errors'] = errs[:5]
    return res


R = {'net': NETP, 'old': run(BUILDS[0], 'old'), 'new': run(BUILDS[1], 'new')}
o, n = R['old'], R['new']
# прод до 6.1 дёргался (p99 ~800 м/с²) - тогда ждём вдвое плавнее. Прод 6.1 и новее (у гостя есть NetTrack) уже плавный, а в эмуляции
# (12-15 кадров в секунду) заезды разные - то врезался, то нет: рывки p99 скачут от 60 до 900 на одной и той же сборке. Тогда здесь
# проверяем только, что нет беды, а отправку сравниваем честно на одних и тех же путях - node tools/test/nettrace.mjs <этот json>.
smooth61 = bool(o.get('nettrack'))
chk = {
    ('без больших рывков (6.1+; сравнение отправки - nettrace.mjs)' if smooth61 else 'плавнее (рывков вдвое меньше)'): n['smooth']['p99'] < 1500 if smooth61 else n['smooth']['p99'] < o['smooth']['p99'] * 0.5,
    'отставание не больше прежнего + 30 мс': n['smooth']['lag_ms'] <= o['smooth']['lag_ms'] + 30,
    'ближе к настоящему месту (или так же)': n['smooth']['now_m'] <= o['smooth']['now_m'] * (1.25 if smooth61 else 1.1) + (0.2 if smooth61 else 0),
    'сеть пропала на 4 с - вернулся и гонка идёт': bool(n.get('drop', {}).get('back_s')) and n['drop']['back_s'] < 12 and n['drop']['race_on'],
    'соединения молча умерли - вернулся и гонка идёт': bool(n.get('hole', {}).get('back_s')) and n['hole']['back_s'] < 16 and n['hole']['race_on'],
    'без ошибок': not n['errors'],
}
R['checks'] = chk; R['ok'] = all(chk.values())
print(json.dumps(R, ensure_ascii=False, indent=1))
(OUT / 'netsmooth.json').write_text(json.dumps(R, ensure_ascii=False, indent=1), encoding='utf-8')
sys.exit(0 if R['ok'] else 1)
