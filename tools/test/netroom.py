"""Этапы 6.2-6.3: онлайн-комната в браузерах - трафик, передача хоста, задержание по двум взглядам, старая и новая версии вместе,
ключ комнаты и подделки.

python3 -I tools/test/netroom.py index.html next/index.html /tmp/nr [traffic,host,back,lobby,arrest,mixed,keys,forge,reload,bots,webkit]
4 локальных брокера (broker.mjs), у каждого игрока - свои 4 прокси (netsim.mjs: «мобильная» сеть 60 мс ± 25, счёт байт).
Адреса публичных брокеров в игре подменяются на прокси (WebSocket в init-скрипте) - проверяется настоящий список BROKERS
(у прода параметр #broker= понимает только один брокер).
  traffic - прод и новая: 2 игрока, гонка 14 с (оба едут), байты и сообщения на игрока в секунду;
  host    - 3 игрока (хост - полиция, Жига - второй): хост закрыл игру посреди гонки - кто стал хостом и когда, гонка идёт,
            ушедший выпал из гонки; потом конец гонки - у нового хоста кнопка РЕВАНШ, реванш стартует у всех;
  back    - у хоста пропала сеть (соединения молча умерли) на 10 с: хост переходит к следующему, вернувшийся играет дальше гостем;
  lobby   - хост ушёл из лобби: комнату держит следующий, заходит новый игрок по коду, старт;
  arrest  - полицейский встал в 6 м за стоящей Жигой: Жига получает его расстояние (gd), шкала задержания растёт;
  mixed   - прод-хост и новая версия гостем, потом наоборот: машины ездят у обоих, новая шлёт по-старому;
  keys    - (6.3) ключ комнаты: у всех троих один ключ, все в составе подписывают; хост ушёл из лобби - новый хост раздаёт тот же
            ключ вошедшему; гонка: состояние двоичное, подпись у всех верна (отброшенных 0);
  forge   - (6.3) «чужой с кодом комнаты» (netforge.mjs - голый MQTT-клиент, читает весь трафик) подделывает: заказ от Жиги, полицейского
            вплотную к Жиге (задержание; JSON и двоичное), старт от хоста, конец гонки от Жиги, состав без Жиги (своё и подправленное
            настоящее сообщение хоста), «нового хоста» с lv 99. Новая версия: ничего не сработало. Прод: сработало (было);
  reload  - (6.4) посреди гонки перезапустили страницу Жиги, потом хоста: тот же игрок возвращается в ту же гонку (id, роль, заказы,
            ключ комнаты), остальные снова видят, как он едет; запись старше 30 с - в меню;
  bots    - (6.5) хост-полиция и Жига, хост добавил 2 ботов ДПС: строки ботов у гостя в лобби, в гонке 4 машины у обоих, боты едут за Жигой
            (видно у Жиги), их состояние двоичное и подписано; боты вплотную к стоящей Жиге - задержание; кетчуп Жиги в бота доходит до хоста;
            хост ушёл - ботов ведёт новый хост (Жига), они едут дальше; с игроком прод-версии кнопка ботов недоступна;
  webkit  - хост в движке Safari (WebKit), гость в Chrome: подтемы, два брокера, машины ездят у обоих, хост уходит - хостом становится гость.
"""
import functools, http.server, json, math, socketserver, subprocess, sys, threading, time
from pathlib import Path
from playwright.sync_api import sync_playwright

A = sys.argv[1:]
PROD, NEW = Path(A[0]).resolve(), Path(A[1]).resolve()
OUT = Path(A[2]).resolve(); OUT.mkdir(parents=True, exist_ok=True)
SCENES = (A[3] if len(A) > 3 else 'traffic,host,back,lobby,arrest,mixed,keys,forge,reload,bots,webkit').split(',')
HERE = Path(__file__).resolve().parent
ROOT = Path(__file__).resolve().parents[2]
GL = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]
BROKERS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt', 'wss://mqtt.eclipseprojects.io:443/mqtt']
BP = [19101, 19102, 19103, 19104]
def pport(i, j): return 19200 + i * 10 + j  # прокси игрока i к брокеру j

broker = subprocess.Popen(["node", str(HERE / "broker.mjs")] + [str(p) for p in BP], stdout=subprocess.DEVNULL, stderr=subprocess.STDOUT)
pairs = ','.join(f"{pport(i, j)}:{BP[j]}" for i in range(5) for j in range(4))
sim = subprocess.Popen(["node", str(HERE / "netsim.mjs"), pairs, '60', '25', '0', '0', '5'], stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
print(sim.stdout.readline().strip()[:80])
time.sleep(1.0)


def simcmd(cmd, want=None):
    sim.stdin.write(cmd + '\n'); sim.stdin.flush()
    while True:
        line = sim.stdout.readline()
        if not line: return None
        if want is None or line.startswith(want): return line.strip()


class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.TCPServer(("127.0.0.1", 0), functools.partial(Q, directory=str(ROOT)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
BASE = f"http://127.0.0.1:{srv.server_address[1]}/"
def url_of(build): return BASE + str(build.relative_to(ROOT)) + "#debug&q=low"

ERRS = []


def wsmap(i):
    M = {u: f"ws://127.0.0.1:{pport(i, j)}" for j, u in enumerate(BROKERS)}
    return """(() => { const MAP = %s, W = window.WebSocket;
  function P(url, prot) { const u = MAP[url] || (/^wss?:\\/\\/127\\.0\\.0\\.1/.test(url) ? url : 'ws://127.0.0.1:19999/'); return prot === undefined ? new W(u) : new W(u, prot); }
  P.prototype = W.prototype; P.CONNECTING = 0; P.OPEN = 1; P.CLOSING = 2; P.CLOSED = 3; window.WebSocket = P;
  try { localStorage.setItem('gegich_onb', '1'); } catch (e) {} })();""" % json.dumps(M)


def open_page(b, build, i, name):
    ctx = b.new_context(viewport={"width": 640, "height": 300})
    ctx.route("**/*", lambda r: r.continue_() if r.request.url.startswith(("http://127.0.0.1", "blob:", "data:")) else r.abort())
    ctx.add_init_script(wsmap(i))
    pg = ctx.new_page(); pg.on("pageerror", lambda e, n=name: ERRS.append(n + ": " + str(e)))
    pg.goto(url_of(build), wait_until="load", timeout=120000)
    pg.wait_for_function("document.getElementById('loading').classList.contains('hidden')", timeout=180000)
    pg._ctx = pg.context; pg._name = name; pg._i = i
    return pg


def click(pg, sel): pg.evaluate(f"document.querySelector('{sel}').click()")


def create(pg, nick):
    click(pg, '#onlineBtn'); pg.fill('#nickIn', nick); click(pg, '#createBtn')
    pg.wait_for_function("document.getElementById('roomCode').textContent.trim().length === 5 && !/-/.test(document.getElementById('roomCode').textContent)", timeout=20000)
    return pg.inner_text('#roomCode').strip()


def join(pg, nick, code):
    click(pg, '#onlineBtn'); pg.fill('#nickIn', nick); pg.fill('#codeIn', code); click(pg, '#joinBtn')
    pg.wait_for_function("window.__G.NET.inRoom && window.__G.NET.connected", timeout=60000)


NETST = """(() => { const N = window.__G.NET, R = window.__G.RACE; return { id: N.id, host: N.host, hostId: N.hostId, ep: N.ep, roster: N.roster.map((x) => x.id), kk: N.roster.map((x) => x.kk ? 1 : 0),
  key: window.__G.netKeyId ? window.__G.netKeyId() : null, bad: N.bad || 0, authN: N.authN || 0, stB: N.stB || 0, seed: R.active ? R.seed : null, pk: R.active ? R.pk : null, ar: R.active ? R.ar : null,
  inRoom: N.inRoom, connected: N.connected, active: R.active, ended: !!R.ended, list: R.active ? R.list.map((c) => c.id) : [], role: R.active ? R.role : null,
  stR: N.stR, sends: R.sends || 0, t: R.t, mq: N.mq.map((c) => (c && c.open ? 1 : 0)).join(''), rtt: N.mq.map((c) => (c && c.rtt != null ? Math.round(c.rtt) : null)), moves: N.hostMoves || 0, svcR: N.svcR || 0, capsNv: Object.fromEntries(Object.entries(N.caps || {}).map(([k, v]) => [k, v.nv])),
  vsAgain: !document.getElementById('vsAgain').classList.contains('hidden') && !document.getElementById('vsOver').classList.contains('hidden') }; })()"""
def st(pg): return pg.evaluate(NETST)


def room(b, builds, nicks, zhiga=None, start=True):
    """комната: первый - хост; zhiga - номер игрока-Жиги; start - сразу в гонку (ждём конец отсчёта)"""
    pgs = [open_page(b, bd, i, nk) for i, (bd, nk) in enumerate(zip(builds, nicks))]
    code = create(pgs[0], nicks[0])
    for pg, nk in zip(pgs[1:], nicks[1:]): join(pg, nk, code)
    pgs[0].wait_for_function(f"window.__G.NET.roster.length >= {len(pgs)}", timeout=30000)
    if zhiga is not None and zhiga != 0:
        zid = st(pgs[zhiga])['id']
        pgs[0].evaluate(f"document.querySelector('.prow.pick[data-id=\"{zid}\"]').click()")
        pgs[0].wait_for_timeout(2500)
    if start:
        click(pgs[0], '#vsStart')
        for pg in pgs: pg.wait_for_function("window.__G.RACE.active", timeout=60000)
        pgs[0].wait_for_timeout(5500)
    return pgs, code


def drive(pg, ms, slalom=True):
    pg.keyboard.down("ArrowUp"); t = 0; i = 0
    while t < ms:
        if slalom:
            k = "ArrowLeft" if i % 2 == 0 else "ArrowRight"
            pg.keyboard.down(k); pg.wait_for_timeout(350); pg.keyboard.up(k); pg.wait_for_timeout(250); t += 600
        else: pg.wait_for_timeout(300); t += 300
        i += 1
    pg.keyboard.up("ArrowUp")


def close(pg):
    try: pg._ctx.close()
    except Exception: pass


RES = {}
RATIO = 0  # во сколько раз меньше прода должен быть трафик (0 - просто меньше); у прода 6.1 было 3


def sc_traffic(b):
    out = {}
    for tag, build in (('prod', PROD), ('new', NEW)):
        pgs, _ = room(b, [build, build], ['Жига', 'Мент'])
        h, g = pgs
        g.keyboard.down("ArrowUp")
        FPS = "() => { window.__fr = 0; window.__frOn = true; const f = () => { if (!window.__frOn) return; window.__fr++; requestAnimationFrame(f); }; requestAnimationFrame(f); }"
        h.evaluate(FPS); g.evaluate(FPS)
        simcmd('reset', 'reset'); s0 = [st(h)['sends'], st(g)['sends']]; t0 = time.time()
        drive(h, 14000, True)
        g.keyboard.up("ArrowUp")
        dt = time.time() - t0; S = json.loads(simcmd('stat', 'stat ')[5:]); s1 = [st(h)['sends'], st(g)['sends']]
        fps = [round(pg.evaluate("window.__frOn = false, window.__fr") / dt, 1) for pg in (h, g)]
        per = []
        for i in range(2):
            up = sum(S[str(pport(i, j))]['up'] for j in range(4)); down = sum(S[str(pport(i, j))]['down'] for j in range(4))
            upP = sum(S[str(pport(i, j))]['upP'] for j in range(4)); downP = sum(S[str(pport(i, j))]['downP'] for j in range(4))
            # «в эфире»: + заголовки WebSocket и TLS (~30 байт) и TCP/IP (40 байт) на пакет MQTT (публичные брокеры шлют пакет одним кадром)
            per.append({'up_Bs': round(up / dt), 'down_Bs': round(down / dt), 'up_pkt_s': round(upP / dt, 1), 'down_pkt_s': round(downP / dt, 1),
                        'air_KBs': round((up + down + 70 * (upP + downP)) / dt / 1024, 1), 'MB_hour': round((up + down + 70 * (upP + downP)) / dt * 3600 / 1048576)})
        # 'rs' в секунду: у новой - счётчик игры, у прода - пакеты наверх в один брокер минус hb/room
        rs = [round((s1[k] - s0[k]) / dt, 1) for k in range(2)] if tag == 'new' else [round(per[k]['up_pkt_s'] / 4 - (1.5 if k == 0 else 1.0), 1) for k in range(2)]
        out[tag] = {'players': per, 'rs_per_s': rs, 'fps': fps, 'route': [st(h)['stR'], st(g)['stR']], 'rtt': st(h)['rtt'], 'state_bytes': [st(h)['stB'], st(g)['stB']], 'bad': [st(h)['bad'], st(g)['bad']], 'svcR': [st(h)['svcR'], st(g)['svcR']]}
        for pg in pgs: close(pg)
    o, n = out['prod']['players'], out['new']['players']
    out['ratio_air'] = [round(o[i]['air_KBs'] / max(0.01, n[i]['air_KBs']), 2) for i in range(2)]
    out['ratio_payload'] = [round((o[i]['up_Bs'] + o[i]['down_Bs']) / max(1, n[i]['up_Bs'] + n[i]['down_Bs']), 2) for i in range(2)]
    out['checks'] = {
        'трафик игрока меньше прода (в эфире)': all(n[i]['air_KBs'] < o[i]['air_KBs'] for i in range(2)) if not RATIO else all(n[i]['air_KBs'] * RATIO <= o[i]['air_KBs'] for i in range(2)),
        'состояние идёт двоичным по подтеме в 2 брокера (6.3)': out['new']['route'] == [3, 3],
        'служебные room/hb - экономно: в 2 брокера, каждое 4-е во все (7.8)': all(v in (2, 4) for v in out['new']['svcR']),
        'двоичное состояние с подписью - до 48 байт': all(0 < v <= 48 for v in out['new']['state_bytes']),
        'подпись у всех верна (отброшенных 0)': out['new']['bad'] == [0, 0],
        'задержки брокеров измерены по эху': all(v is not None for v in out['new']['rtt']),
    }
    return out


def wait_until(pgs, cond, limit_s, step_ms=500):
    t0 = time.time(); last = None
    while time.time() - t0 < limit_s:
        last = [st(p) for p in pgs]
        if cond(last): return round(time.time() - t0, 1), last
        pgs[0].wait_for_timeout(step_ms)
    return None, last


def sc_host(b):
    pgs, code = room(b, [NEW] * 3, ['Хост', 'Жига', 'Мент'], zhiga=1)
    A, B, C = pgs; ida, idb, idc = st(A)['id'], st(B)['id'], st(C)['id']
    B.keyboard.down("ArrowUp"); C.keyboard.down("ArrowUp"); A.wait_for_timeout(2000)
    roleB = st(B)['role']
    close(A); t0 = time.time()
    th, s1 = wait_until([B, C], lambda s: s[0]['host'] and s[1]['hostId'] == idb, 25)
    td, s2 = wait_until([B, C], lambda s: ida not in s[0]['list'] and ida not in s[1]['list'], 30)
    td = round(time.time() - t0, 1) if td is not None else None
    B.wait_for_timeout(3000); s3 = [st(B), st(C)]
    B.keyboard.up("ArrowUp"); C.keyboard.up("ArrowUp")
    out = {'role_B': roleB, 'new_host_s': th, 'old_host_dropped_s': td, 'after': [{k: x[k] for k in ('host', 'hostId', 'active', 'ended', 'list', 'roster', 'ep')} for x in s3]}
    # конец гонки - у нового хоста реванш
    B.evaluate("window.__G.RACE.end('gegich', 'time', true)")
    ta, s4 = wait_until([B, C], lambda s: s[0]['ended'] and s[1]['ended'], 10)
    B.wait_for_timeout(3500)
    sB = st(B); out['revanche_button'] = sB['vsAgain']
    if sB['vsAgain']:
        t1 = time.time(); click(B, '#vsAgain')
        tr, s5 = wait_until([B, C], lambda s: s[0]['active'] and s[1]['active'] and not s[0]['ended'] and not s[1]['ended'] and s[0]['t'] < 30 and s[1]['t'] < 30, 25)
        out['revanche_s'] = tr; out['revanche_list'] = s5[1]['list'] if s5 else None
    for pg in (B, C): close(pg)
    out['checks'] = {
        'хост закрыл игру - новый хост за 8-14 с': th is not None and 7 <= th <= 14,
        'хостом стал следующий по составу (Жига), третий за ним': bool(s1) and s1[0]['host'] and s1[1]['hostId'] == idb,
        'гонка идёт у оставшихся': all(x['active'] and not x['ended'] for x in s3),
        'ушедший выпал из гонки через 14-24 с': td is not None and 14 <= td <= 24,
        'у нового хоста кнопка РЕВАНШ': bool(out['revanche_button']),
        'реванш стартовал у обоих': out.get('revanche_s') is not None and sorted(out.get('revanche_list') or []) == sorted([idb, idc]),
    }
    return out


def sc_back(b):
    pgs, code = room(b, [NEW] * 3, ['Хост', 'Жига', 'Мент'], zhiga=1)
    A, B, C = pgs; ida, idb = st(A)['id'], st(B)['id']
    B.keyboard.down("ArrowUp"); A.wait_for_timeout(1500)
    simcmd('hole 10000 ' + ' '.join(str(pport(0, j)) for j in range(4)), 'hole'); t0 = time.time()
    th, s1 = wait_until([B, C], lambda s: s[0]['host'] and s[1]['hostId'] == idb, 16)
    tb, s2 = wait_until([A, B, C], lambda s: (not s[0]['host']) and s[0]['hostId'] == idb and s[0]['ep'] >= 1, 30)
    tb = round(time.time() - t0, 1) if tb is not None else None
    A.wait_for_timeout(3000); s3 = [st(p) for p in (A, B, C)]
    B.keyboard.up("ArrowUp")
    out = {'new_host_s': th, 'old_host_back_as_guest_s': tb, 'after': [{k: x[k] for k in ('host', 'hostId', 'active', 'ended', 'list', 'ep', 'mq')} for x in s3]}
    for pg in pgs: close(pg)
    out['checks'] = {
        'хост пропал - новый хост (Жига) до его возвращения': th is not None and th < 14,
        'вернувшийся уступил и играет гостем': tb is not None and not s3[0]['host'] and s3[0]['hostId'] == idb,
        'гонка у всех троих продолжается, все в гонке': all(x['active'] and not x['ended'] and len(x['list']) == 3 for x in s3),
        'хост один': sum(1 for x in s3 if x['host']) == 1,
    }
    return out


def sc_lobby(b):
    pgs, code = room(b, [NEW] * 3, ['Хост', 'Вася', 'Петя'], start=False)
    A, B, C = pgs; idb = st(B)['id']
    close(A)
    th, s1 = wait_until([B, C], lambda s: s[0]['host'] and s[1]['hostId'] == idb, 20)
    D = open_page(b, NEW, 3, 'Новый'); join(D, 'Новый', code)
    tj, s2 = wait_until([B, C, D], lambda s: len(s[0]['roster']) == 3 and all(len(x['roster']) == 3 and x['roster'][0] == idb for x in s), 30)
    B.wait_for_function("!document.getElementById('vsStart').classList.contains('hidden')", timeout=15000)
    click(B, '#vsStart')
    ts, s3 = wait_until([B, C, D], lambda s: all(x['active'] for x in s), 40)
    out = {'new_host_s': th, 'joined_s': tj, 'started_s': ts, 'lists': [x['list'] for x in (s3 or [])]}
    for pg in (B, C, D): close(pg)
    out['checks'] = {
        'хост ушёл из лобби - комнату держит следующий': th is not None and th < 14,
        'новый игрок зашёл по коду к новому хосту': tj is not None,
        'старт у всех троих': ts is not None and all(len(l) == 3 for l in out['lists']),
    }
    return out


def sc_arrest(b):
    pgs, _ = room(b, [NEW, NEW], ['Жига', 'Мент'])
    G, P = pgs; idp = st(P)['id']
    G.wait_for_timeout(1500)  # Жига стоит на старте
    # полицейский - в 6 м за Жигой (как он её видит), стоит
    P.evaluate("""(() => { const R = window.__G.RACE, g = R.geg, m = R.me; const bx = Math.sin(g.a) * 6, bz = Math.cos(g.a) * 6;
      m.x = g.x + bx; m.z = g.z + bz; m.a = g.a; m.vx = m.vz = 0; m.vF = 0; m.y = g.y; })()""")
    t0 = time.time(); seen = []
    while time.time() - t0 < 9:
        s = G.evaluate(f"(() => {{ const R = window.__G.RACE, c = R.byId['{idp}']; return {{ gd: c ? c.gd : null, d: c ? Math.hypot(c.x - R.me.x, c.z - R.me.z) : null, ar: R.ar, ended: !!R.ended, sp: Math.hypot(R.me.vx, R.me.vz) }}; }})()")
        seen.append(s)
        if s['ended']: break
        G.wait_for_timeout(300)
    gds = [s['gd'] for s in seen if isinstance(s['gd'], (int, float))]
    out = {'gd_seen': gds[:8], 'own_d': [round(s['d'], 1) for s in seen if s['d'] is not None][:8], 'sp': [round(s['sp'], 1) for s in seen][:8], 'ar': [round(s['ar'], 2) for s in seen][:12], 'ar_max': max(s['ar'] for s in seen), 'ended': seen[-1]['ended']}
    for pg in pgs: close(pg)
    out['checks'] = {
        'Жига получает расстояние от полиции (gd ≈ 6 м)': bool(gds) and all(3 < v < 9 for v in gds[:3]),
        'шкала задержания растёт (задержали)': out['ar_max'] > 0.5,
    }
    return out


PRODNV = {}
def prod_nv(b):
    """версия сетевых правил прода (что он сообщает в nv) - проверки «как было в проде» зависят от неё (этап 7.8: прод уже 6.5+)"""
    if 'v' not in PRODNV:
        pgs, _ = room(b, [NEW, PROD], ['Хост', 'Гость'], start=False); pgs[0].wait_for_timeout(2500)
        S = st(pgs[0]); PRODNV['v'] = S['capsNv'].get(st(pgs[1])['id'], 0)
        for pg in pgs: close(pg)
        print('версия сетевых правил прода:', PRODNV['v'], flush=True)
    return PRODNV['v']


def sc_mixed(b):
    out = {}
    for tag, builds in (('прод-хост, новая гостем', [PROD, NEW]), ('новый хост, прод гостем', [NEW, PROD])):
        pgs, _ = room(b, builds, ['Хост', 'Гость'])
        h, g = pgs; idh, idg = st(h)['id'], st(g)['id']
        pos = "(id) => { const c = window.__G.RACE.byId[id]; return c ? [c.x, c.z] : null; }"
        a0, b0 = g.evaluate(pos, idh), h.evaluate(pos, idg)
        h.keyboard.down("ArrowUp"); g.keyboard.down("ArrowUp"); h.wait_for_timeout(5000); h.keyboard.up("ArrowUp"); g.keyboard.up("ArrowUp")
        h.wait_for_timeout(800)
        a1, b1 = g.evaluate(pos, idh), h.evaluate(pos, idg)
        mv = lambda p, q: round(math.hypot(q[0] - p[0], q[1] - p[1]), 1) if p and q else None
        newpg = g if builds[1] == NEW else h
        sn = st(newpg); pnv = sn['capsNv'].get(st(g if newpg is h else h)['id'], 0)
        out[tag] = {'guest_sees_host_move_m': mv(a0, a1), 'host_sees_guest_move_m': mv(b0, b1), 'new_route': sn['stR'], 'race_on': all(st(p)['active'] and not st(p)['ended'] for p in pgs), 'bad': sn['bad'], 'prod_nv': pnv, 'svcR': sn['svcR']}
        for pg in pgs: close(pg)
    out['checks'] = {
        'старая и новая версии видят, как ездят друг друга': all((v['guest_sees_host_move_m'] or 0) > 5 and (v['host_sees_guest_move_m'] or 0) > 5 for v in out.values() if isinstance(v, dict)),
        'новая с продом шлёт состояние так, как прод понимает (JSON, если прод старше 6.3)': all(v['new_route'] in ((0, 2) if v['prod_nv'] < 3 else (0, 2, 3)) for v in out.values() if isinstance(v, dict)),
        'с продом (правила < 5) служебные room/hb - во все брокеры, как раньше (7.8)': all(v['svcR'] == 0 for v in out.values() if isinstance(v, dict) and v['prod_nv'] < 5),
        'гонка идёт': all(v['race_on'] for v in out.values() if isinstance(v, dict)),
        'новая не отбрасывает сообщения прода (без подписи)': all(v['bad'] == 0 for v in out.values() if isinstance(v, dict)),
    }
    return out


def sc_webkit(b):
    wk = PW.webkit.launch()
    try:
        h = open_page(wk, NEW, 0, 'Хост-iPhone'); g = open_page(b, NEW, 1, 'Гость')
        code = create(h, 'Хост'); join(g, 'Гость', code)
        h.wait_for_function("window.__G.NET.roster.length >= 2", timeout=30000)
        click(h, '#vsStart')
        for pg in (h, g): pg.wait_for_function("window.__G.RACE.active", timeout=60000)
        h.wait_for_timeout(5500)
        idh, idg = st(h)['id'], st(g)['id']
        pos = "(id) => { const c = window.__G.RACE.byId[id]; return c ? [c.x, c.z] : null; }"
        a0, b0 = g.evaluate(pos, idh), h.evaluate(pos, idg)
        h.keyboard.down("ArrowUp"); g.keyboard.down("ArrowUp"); h.wait_for_timeout(5000); h.keyboard.up("ArrowUp"); g.keyboard.up("ArrowUp")
        h.wait_for_timeout(800)
        a1, b1 = g.evaluate(pos, idh), h.evaluate(pos, idg)
        mv = lambda p, q: round(math.hypot(q[0] - p[0], q[1] - p[1]), 1) if p and q else None
        sh, sg = st(h), st(g)
        out = {'guest_sees_host_move_m': mv(a0, a1), 'host_sees_guest_move_m': mv(b0, b1), 'route': [sh['stR'], sg['stR']], 'rtt_webkit': sh['rtt'], 'keys': [sh['key'], sg['key']], 'kk': sh['kk'], 'bad': [sh['bad'], sg['bad']]}
        close(h); t0 = time.time()
        th, s1 = wait_until([g], lambda s: s[0]['host'], 25)
        out['guest_became_host_s'] = th
        close(g)
    finally:
        wk.close()
    out['checks'] = {
        'Safari и Chrome видят, как ездят друг друга': (out['guest_sees_host_move_m'] or 0) > 5 and (out['host_sees_guest_move_m'] or 0) > 5,
        'у обоих состояние идёт двоичным по подтеме в 2 брокера': out['route'] == [3, 3],
        'Safari раздал ключ комнаты, подписывают оба': bool(out['keys'][0]) and out['keys'][0] == out['keys'][1] and out['kk'] == [1, 1] and out['bad'] == [0, 0],
        'Safari ушёл - хостом стал гость': th is not None and th < 14,
    }
    return out


def sc_keys(b):
    pgs, code = room(b, [NEW] * 3, ['Хост', 'Вася', 'Петя'], start=False)
    A, B, C = pgs; idb = st(B)['id']
    keyed = lambda s: all(x['key'] and x['key'] == s[0]['key'] for x in s) and all(sum(x['kk']) == len(x['kk']) == len(s) for x in s)
    tk, s1 = wait_until(pgs, keyed, 15, 250)
    out = {'keyed_s': tk, 'key': s1[0]['key'] if s1 else None}
    close(A)
    th, s2 = wait_until([B, C], lambda s: s[0]['host'] and s[1]['hostId'] == idb, 20)
    D = open_page(b, NEW, 3, 'Новый'); t0 = time.time(); join(D, 'Новый', code)
    tj, s3 = wait_until([B, C, D], lambda s: len(s[0]['roster']) == 3 and keyed(s), 20, 250)
    out.update({'new_host_s': th, 'joined_keyed_s': round(time.time() - t0, 1) if tj is not None else None, 'key_after': [x['key'] for x in (s3 or [])]})
    click(B, '#vsStart')
    for pg in (B, C, D): pg.wait_for_function("window.__G.RACE.active", timeout=60000)
    B.wait_for_timeout(5500)
    for pg in (B, C, D): pg.keyboard.down("ArrowUp")
    B.wait_for_timeout(5000)
    for pg in (B, C, D): pg.keyboard.up("ArrowUp")
    s4 = [st(x) for x in (B, C, D)]
    out['race'] = [{k: x[k] for k in ('stR', 'stB', 'bad', 'authN', 'key')} for x in s4]
    for pg in (B, C, D): close(pg)
    out['checks'] = {
        'у всех один ключ комнаты, все в составе подписывают (до 6 с)': tk is not None and tk <= 6,
        'хост ушёл - новый хост раздал тот же ключ вошедшему': th is not None and tj is not None and len(set(out['key_after'])) == 1 and out['key_after'][0] == out['key'],
        'в гонке состояние двоичное у всех': all(x['stR'] == 3 for x in s4),
        'подписи проверены, отброшенных 0': all(x['bad'] == 0 and x['authN'] > 20 for x in s4),
    }
    return out


class Forge:
    def __init__(self):
        import queue
        self.p = subprocess.Popen(["node", str(HERE / "netforge.mjs"), ','.join(str(x) for x in BP)], stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
        self.q = queue.Queue(); threading.Thread(target=self._rd, daemon=True).start(); self.wait('forge')
    def _rd(self):
        for line in self.p.stdout: self.q.put(line.strip())
    def wait(self, pre, t=20):
        import queue
        end = time.time() + t
        while time.time() < end:
            try: line = self.q.get(timeout=max(0.05, end - time.time()))
            except queue.Empty: break
            if line.startswith(pre): return line
        return None
    def cmd(self, c, want=None):
        self.p.stdin.write(json.dumps(c, ensure_ascii=False) + '\n'); self.p.stdin.flush()
        return self.wait(want) if want else None
    def close(self):
        try: self.p.terminate()
        except Exception: pass


def J(o): return json.dumps(o, ensure_ascii=False, separators=(',', ':'))


def sc_forge(b):
    out = {}
    TOP = lambda code: 'gegichpr/spb1/' + code
    def setup(build):
        pgs, code = room(b, [build] * 3, ['Хост', 'Жига', 'Мент'], zhiga=1)
        F = Forge(); F.cmd({'sub': TOP(code)}, 'sub'); F.cmd({'sub': TOP(code) + '/#'}, 'sub'); time.sleep(1.5)
        return pgs, code, F
    POS = "(() => { const m = window.__G.RACE.me; return [m.x, m.z, m.y, m.a, window.__G.RACE.t]; })()"
    def fake_rs(F, code, cop, G, n=10):  # полицейский вплотную к стоящей Жиге, gd 0
        x, z, y, a, t = G.evaluate(POS)
        bx, bz = math.sin(a) * 1.0, math.cos(a) * 1.0
        msg = '{"f":"%s","s":%%SEQ%%,"m":{"t":"rs","x":%.2f,"z":%.2f,"y":%.2f,"a":%.2f,"vx":0,"vz":0,"st":0,"tm":%.2f,"ts":%%TS%%,"hp":100,"gd":0}}' % (cop, x + bx, z + bz, y, a, t)
        F.cmd({'pub': TOP(code), 'msg': msg, 'n': n, 'every': 100, 'seq': 10**9, 'ts': 10**9}, 'pubbed')
        rsb = {'t': 'rs', 'x': round(x + bx, 2), 'z': round(z + bz, 2), 'y': round(y, 2), 'a': round(a, 2), 'vx': 0, 'vz': 0, 'st': 0, 'tm': round(t, 2), 'ts': 2 * 10**9, 'hp': 100, 'gd': 0}
        F.cmd({'rs': TOP(code) + '/' + cop, 'm': rsb, 'n': n, 'every': 100, 'seq': 2 * 10**9}, 'pubbed')  # двоичное в подтему полицейского (без подписи)
    def attacks(pgs, code, F, which):
        H, G, C = pgs; ih, ig, ic = st(H)['id'], st(G)['id'], st(C)['id']; r = {}
        s0 = [st(x) for x in pgs]
        if 'rpk' in which:  # заказ «от Жиги»: дошёл ли до гонки полицейского (счётчик потом перепишет настоящее состояние Жиги)
            H.evaluate("(() => { const R = window.__G.RACE, o = R.onNet; window.__rx = []; R.onNet = function (m) { window.__rx.push(m.t + (m.t === 'rpk' ? ':' + m.n : '')); return o.call(R, m); }; })()")
            F.cmd({'pub': TOP(code), 'msg': J({'f': ig, 's': 10**9 + 500, 'm': {'t': 'rpk', 'n': 7, 'p': 5}})}, 'pubbed'); H.wait_for_timeout(1200)
            r['rpk'] = {'cop_got_fake_rpk': 'rpk:7' in H.evaluate("window.__rx"), 'pk_cop_after': st(H)['pk']}
        if 'arrest' in which:  # полицейский вплотную к стоящей Жиге
            ar0 = st(G)['ar']; fake_rs(F, code, ic, G, 10); G.wait_for_timeout(1500)
            r['arrest'] = {'ar_before': round(ar0, 2), 'ar_after': round(st(G)['ar'], 2), 'ended': st(G)['ended']}
        if 'start' in which:  # старт от хоста посреди гонки
            ro = H.evaluate("window.__G.NET.roster"); sd0 = st(G)['seed']
            F.cmd({'pub': TOP(code), 'msg': J({'f': ih, 's': 10**9 + 600, 'm': {'t': 'start', 'seed': 12345, 'mode': 'race', 'roster': ro}})}, 'pubbed'); G.wait_for_timeout(4500)
            r['start'] = {'seed_guest_before': sd0, 'seed_guest_after': st(G)['seed'], 'seed_cop_after': st(C)['seed']}
        if 'rend' in which:  # конец гонки «от Жиги» (с верным зерном гонки)
            sd = st(H)['seed']
            F.cmd({'pub': TOP(code), 'msg': J({'f': ig, 's': 10**9 + 700, 'm': {'t': 'rend', 'w': 'guard', 'r': 'arrest', 'sd': sd}})}, 'pubbed'); H.wait_for_timeout(1500)
            r['rend'] = {'host_ended': st(H)['ended'], 'cop_ended': st(C)['ended']}
        if 'kick' in which:  # состав без Жиги «от хоста»: своё сообщение и подправленное настоящее
            n0 = H.evaluate("({ ep: window.__G.NET.ep, rk: window.__G.NET.rk })"); ro = [x for x in H.evaluate("window.__G.NET.roster") if x['id'] != ig]
            F.cmd({'pub': TOP(code), 'msg': J({'f': ih, 's': 10**9 + 800, 'm': {'t': 'room', 'mode': 'race', 'roster': ro, 'max': 5, 'nv': 3, 'bk': '', 'ep': n0['ep'], 'rk': n0['rk'], 'lv': 3}})}, 'pubbed')
            G.wait_for_timeout(1500); r['kick'] = {'jiga_inRoom': st(G)['inRoom'], 'jiga_ended': st(G)['ended']}
            d = json.loads(F.cmd({'dump': 400}, 'dump')[5:]); real = [x['t'] for x in d if x['t'] and '"t":"room"' in x['t'] and '"g":"' in x['t'] and ig in x['t']]
            if real:
                t = real[-1]; pm = json.loads(t); pm['m']['roster'] = [x for x in pm['m']['roster'] if x['id'] != ig]; pm['s'] = 10**9 + 900
                F.cmd({'pub': TOP(code), 'msg': J(pm)}, 'pubbed'); G.wait_for_timeout(1500)
                r['kick_tampered'] = {'jiga_inRoom': st(G)['inRoom'], 'jiga_ended': st(G)['ended']}
        if 'hijack' in which:  # «новый хост» не из состава
            ro = H.evaluate("window.__G.NET.roster")
            F.cmd({'pub': TOP(code), 'msg': J({'f': 'evil12345', 's': 1, 'm': {'t': 'room', 'mode': 'race', 'roster': [{'id': 'evil12345', 'role': 'guard', 'nick': 'Хакер'}] + ro, 'max': 5, 'nv': 3, 'bk': '', 'ep': 99, 'rk': 0, 'lv': 99}}), 'n': 3, 'every': 300}, 'pubbed')
            G.wait_for_timeout(1500); r['hijack'] = {'hostIds': [st(x)['hostId'] for x in (G, C)], 'real_host': ih}
        r['final'] = [{k: x[k] for k in ('active', 'ended', 'host', 'hostId', 'inRoom', 'bad', 'seed', 'pk', 'ar')} for x in [st(y) for y in pgs]]
        return r
    # новая версия: всё в одной гонке
    pgs, code, F = setup(NEW)
    try: out['new'] = attacks(pgs, code, F, ['rpk', 'arrest', 'start', 'rend', 'kick', 'hijack'])
    finally:
        F.close()
        for pg in pgs: close(pg)
    # прод: что сработало (разрушительные - в отдельных комнатах)
    out['prod'] = {}
    for which in (['rpk', 'arrest'], ['start'], ['rend'], ['kick', 'hijack']):
        pgs, code, F = setup(PROD)
        try: out['prod'].update(attacks(pgs, code, F, which))
        finally:
            F.close()
            for pg in pgs: close(pg)
    N, P = out['new'], out['prod']
    fin = N['final']
    out['checks'] = {
        'новая: заказ «от Жиги» не дошёл до гонки': not N['rpk']['cop_got_fake_rpk'] and N['rpk']['pk_cop_after'] == 0,
        'новая: подделанный полицейский у Жиги - задержания нет': N['arrest']['ar_after'] < 0.05 and not N['arrest']['ended'],
        'новая: подделанный старт - гонка та же': N['start']['seed_guest_after'] == N['start']['seed_guest_before'] and N['start']['seed_cop_after'] == N['start']['seed_guest_before'],
        'новая: подделанный конец гонки - гонка идёт': not N['rend']['host_ended'] and not N['rend']['cop_ended'],
        'новая: состав без Жиги (своё и подправленное настоящее) - Жига в комнате': N['kick']['jiga_inRoom'] and not N['kick']['jiga_ended'] and N.get('kick_tampered', {}).get('jiga_inRoom') is True,
        'новая: «хост» не из состава - хост прежний': all(h == N['hijack']['real_host'] for h in N['hijack']['hostIds']),
        'новая: гонка у всех идёт, подделки отброшены': all(x['active'] and not x['ended'] and (x['inRoom'] or x['host']) for x in fin) and sum(1 for x in fin if x['host']) == 1 and sum(x['bad'] for x in fin) > 10,
        'прод: подделки срабатывали (было) - или прод уже с подписью (6.3+)': prod_nv(b) >= 3 or (P['rpk']['cop_got_fake_rpk'] and P['arrest']['ar_after'] > 0.3 and P['start']['seed_guest_after'] == 12345 and P['rend']['host_ended'] and P['kick']['jiga_ended']),
    }
    out['prod_hijack_worked'] = any(h == 'evil12345' for h in P['hijack']['hostIds'])
    return out


def sc_reload(b):
    pgs, code = room(b, [NEW] * 3, ['Хост', 'Жига', 'Мент'], zhiga=1)
    A, B, C = pgs; ida, idb, idc = st(A)['id'], st(B)['id'], st(C)['id']
    pos = "(id) => { const c = window.__G.RACE.byId[id]; return c ? [Math.round(c.x * 10) / 10, Math.round(c.z * 10) / 10] : null; }"
    mv = lambda p, q: round(math.hypot(q[0] - p[0], q[1] - p[1]), 1) if p and q else None
    B.keyboard.down("ArrowUp"); A.wait_for_timeout(3000); B.keyboard.up("ArrowUp"); A.wait_for_timeout(1500)
    B.evaluate("window.__G.RACE.pk = 2, window.__G.RACE.pkPtr = 17")  # «развезла два заказа»
    A.wait_for_timeout(1500)
    before = {'B': st(B), 'posB_at_A': A.evaluate(pos, idb), 'myB': B.evaluate(pos, idb)}
    # Жига: Telegram перезапустил страницу. Остальным на время загрузки - пауза отрисовки (сеть работает): в песочнице все браузеры
    # делят один процессор, а на телефонах друзей своя загрузка их не тормозит
    for x in (A, C): x.evaluate("window.__G.Game.hold = true")
    t0 = time.time(); B.reload(wait_until='load')
    try: B.wait_for_function("window.__G && window.__G.RACE && window.__G.RACE.active && window.__G.NET.rejoins > 0", timeout=60000)
    except Exception:
        print('DBG', B.evaluate("({ g: !!window.__G, rj: localStorage.getItem('gegich_rj'), active: window.__G && window.__G.RACE.active, rejoins: window.__G && window.__G.NET.rejoins, loading: document.getElementById('loading').className, screen: window.__G && window.__G.Game.screen })"), flush=True)
        raise
    tb = round(time.time() - t0, 1)
    for x in (A, C): x.evaluate("window.__G.Game.hold = false")
    B.wait_for_timeout(1500)
    sB = st(B); back_pos = B.evaluate(pos, idb)
    a0 = A.evaluate(pos, idb); B.keyboard.down("ArrowUp"); B.wait_for_timeout(4000); B.keyboard.up("ArrowUp"); B.wait_for_timeout(800); a1 = A.evaluate(pos, idb); c1 = C.evaluate(pos, idb)
    sA, sC = st(A), st(C)
    out = {'jiga_back_s': tb, 'jiga': {k: sB[k] for k in ('id', 'role', 'active', 'ended', 'seed', 'pk', 'key', 'bad', 'inRoom')}, 'jiga_pos_before': before['myB'], 'jiga_pos_after_reload': back_pos,
           'host_sees_jiga_move_m': mv(a0, a1), 'cop_sees_jiga_at': c1, 'host_pk_view': sA['pk'], 'others': [{k: x[k] for k in ('active', 'ended', 'list', 'bad')} for x in (sA, sC)]}
    # хост: тоже перезапустили
    for x in (B, C): x.evaluate("window.__G.Game.hold = true")
    t1 = time.time(); A.reload(wait_until='load')
    A.wait_for_function("window.__G && window.__G.RACE && window.__G.RACE.active && window.__G.NET.rejoins > 0", timeout=90000)
    ta = round(time.time() - t1, 1)
    for x in (B, C): x.evaluate("window.__G.Game.hold = false")
    A.wait_for_timeout(12000)  # если без хоста успели выбрать нового - спор решится за ~10 с
    s2 = [st(x) for x in (A, B, C)]
    out.update({'host_back_s': ta, 'after_host': [{k: x[k] for k in ('host', 'hostId', 'active', 'ended', 'list', 'bad', 'key')} for x in s2]})
    # хост перезапустился, но сеть вернулась только через 10 с - без него уже выбрали нового: вернувшийся уступает и едет гостем
    for x in (B, C): x.evaluate("window.__G.Game.hold = true")
    simcmd('drop 10000 ' + ' '.join(str(pport(0, j)) for j in range(4)), 'drop'); t2 = time.time(); A.reload(wait_until='load')
    A.wait_for_function("window.__G && window.__G.RACE && window.__G.RACE.active && window.__G.NET.rejoins > 0", timeout=90000)
    for x in (B, C): x.evaluate("window.__G.Game.hold = false")
    tn, s3 = wait_until([A, B, C], lambda s: (not s[0]['host']) and s[0]['hostId'] == idb and s[1]['host'] and len(s[0]['list']) == 3, 30)
    tn = round(time.time() - t2, 1) if tn is not None else None
    A.wait_for_timeout(3000); s3 = [st(x) for x in (A, B, C)]
    out.update({'host_late_yield_s': tn, 'after_late': [{k: x[k] for k in ('host', 'hostId', 'active', 'ended', 'list', 'bad')} for x in s3]})
    # запись старше 30 с - в меню, не в гонку
    C.evaluate("(() => { const o = JSON.parse(localStorage.getItem('gegich_rj')); window.__G.NET.code = ''; o.at -= 40000; localStorage.setItem('gegich_rj', JSON.stringify(o)); })()")  # NET.code = '' - страница перед уходом не перезапишет запись
    C.reload(wait_until='load'); C.wait_for_function("document.getElementById('loading').classList.contains('hidden')", timeout=90000); C.wait_for_timeout(1500)
    sC2 = C.evaluate("({ active: window.__G.RACE.active, menu: !document.getElementById('menu').classList.contains('hidden') })")
    out['stale'] = sC2
    for pg in pgs: close(pg)
    out['checks'] = {
        'Жига вернулась в ту же гонку тем же игроком (до 16 с - столько ждёт гонка)': tb <= 16 and sB['id'] == idb and sB['role'] == 'gegich' and sB['active'] and not sB['ended'] and sB['seed'] == before['B']['seed'],
        'заказы Жиги и ключ комнаты на месте': sB['pk'] == 2 and sB['key'] == before['B']['key'] and sB['key'] is not None,
        'Жига там же, где была': mv(before['myB'], back_pos) is not None and mv(before['myB'], back_pos) < 3,
        'остальные снова видят, как Жига едет': (out['host_sees_jiga_move_m'] or 0) > 5 and out['host_pk_view'] == 2,
        'у остальных гонка не кончилась, подписи верны': all(x['active'] and not x['ended'] and idb in x['list'] and x['bad'] == 0 for x in (sA, sC)),
        'хост вернулся: гонка у всех идёт, все трое в гонке, хост один': all(x['active'] and not x['ended'] and len(x['list']) == 3 for x in s2) and sum(1 for x in s2 if x['host']) == 1 and all(x['bad'] == 0 for x in s2),
        'хост вернулся, когда уже выбрали нового: уступил и едет гостем, все трое в гонке': tn is not None and all(x['active'] and not x['ended'] and len(x['list']) == 3 and x['bad'] == 0 for x in s3) and sum(1 for x in s3 if x['host']) == 1 and s3[1]['host'],
        'запись старше 30 с - в меню': sC2['menu'] and not sC2['active'],
    }
    return out


def sc_bots(b):
    pgs, code = room(b, [NEW, NEW], ['Хост', 'Жига'], zhiga=1, start=False)
    A, B = pgs; ida, idb = st(A)['id'], st(B)['id']
    A.wait_for_function("!document.getElementById('vsBots').classList.contains('hidden') && !document.getElementById('vsBots').disabled", timeout=15000)
    click(A, '#vsBots'); A.wait_for_timeout(300); click(A, '#vsBots')
    B.wait_for_function("document.querySelectorAll('#players .prow.bot').length === 2", timeout=10000)
    lobby = {'host_btn': A.inner_text('#vsBots'), 'guest_bot_rows': B.evaluate("document.querySelectorAll('#players .prow.bot').length")}
    for pg, nm in ((A, 'host'), (B, 'guest')): pg.set_viewport_size({'width': 915, 'height': 412}); pg.wait_for_timeout(400); pg.screenshot(path=str(OUT / f'bots_lobby_{nm}.png')); pg.set_viewport_size({'width': 640, 'height': 300})
    click(A, '#vsStart')
    for pg in (A, B): pg.wait_for_function("window.__G.RACE.active", timeout=60000)
    A.wait_for_timeout(5500)
    CARS = "(() => { const R = window.__G.RACE; return R.list.map((c) => ({ id: c.id, role: c.role, bot: !!c.bot, nbot: !!c.nbot, remote: !!c.remote, x: Math.round(c.x), z: Math.round(c.z), wreck: c.wreck > 0, blind: c.blind || 0 })); })()"
    ca, cb = A.evaluate(CARS), B.evaluate(CARS)
    bots = [c['id'] for c in ca if c['nbot']]
    def at(cars, i): return next((c for c in cars if c['id'] == i), None)
    gx = lambda cars: next(c for c in cars if c['role'] == 'gegich')
    d0 = [round(math.hypot(at(cb, i)['x'] - gx(cb)['x'], at(cb, i)['z'] - gx(cb)['z'])) for i in bots]
    B.keyboard.down("ArrowUp"); B.wait_for_timeout(2500); B.keyboard.up("ArrowUp")  # Жига отъехала и встала
    path = {i: 0.0 for i in bots}; prev = B.evaluate(CARS); gap = []
    for k in range(18):  # путь ботов у Жиги (сумма шагов по 0,5 с: застрявший бот возвращается на дорогу - смещение врёт)
        B.wait_for_timeout(500); cur = B.evaluate(CARS)
        for i in bots: path[i] += math.hypot(at(cur, i)['x'] - at(prev, i)['x'], at(cur, i)['z'] - at(prev, i)['z']) if math.hypot(at(cur, i)['x'] - at(prev, i)['x'], at(cur, i)['z'] - at(prev, i)['z']) < 60 else 0
        prev = cur
    ha, hb = A.evaluate(CARS), B.evaluate(CARS)
    gap = [round(math.hypot(at(ha, i)['x'] - at(hb, i)['x'], at(ha, i)['z'] - at(hb, i)['z']), 1) for i in bots]
    cb2 = hb; sA, sB = st(A), st(B)
    moved = [round(path[i]) for i in bots]
    d1 = [round(math.hypot(at(cb2, i)['x'] - gx(cb2)['x'], at(cb2, i)['z'] - gx(cb2)['z'])) for i in bots]
    race = {'bots': bots, 'host_view': [(c['bot'], c['remote']) for c in ca if c['nbot']], 'guest_view': [(c['bot'], c['remote']) for c in cb if c['nbot']], 'n_cars': [len(ca), len(cb)],
            'bot_path_at_guest_m': moved, 'host_vs_guest_m': gap, 'bot_to_jiga_m': [d0, d1], 'route': [sA['stR'], sB['stR']], 'bad': [sA['bad'], sB['bad']], 'bot_sends': A.evaluate("window.__G.RACE.botSends || 0")}
    # боты вплотную к стоящей Жиге - задержание (считает телефон Жиги)
    A.evaluate("""(() => { const R = window.__G.RACE, g = R.geg; let k = 0; R.list.forEach((c) => { if (!c.nbot) return; k++; const bx = Math.sin(g.a) * (5 + 2 * k), bz = Math.cos(g.a) * (5 + 2 * k); c.x = g.x + bx; c.z = g.z + bz; c.y = g.y; c.vx = c.vz = 0; c.a = g.a; c.ai.rev = 0; }); })()""")
    ar = []
    for k in range(14):
        B.wait_for_timeout(400); s = B.evaluate("({ ar: window.__G.RACE.ar, ended: !!window.__G.RACE.ended })"); ar.append(round(s['ar'], 2))
        if s['ended']: break
    race['arrest_ar'] = ar
    out = {'lobby': lobby, 'race': race}
    # реванш, кетчуп Жиги в бота: доходит до хоста; хост ушёл - ботов ведёт Жига
    B.wait_for_timeout(4000)
    if st(A)['vsAgain']:
        click(A, '#vsAgain')
        for pg in (A, B): pg.wait_for_function("window.__G.RACE.active && !window.__G.RACE.ended && window.__G.RACE.t < 20", timeout=60000)
        A.wait_for_timeout(5500)
    bots2 = [c['id'] for c in A.evaluate(CARS) if c['nbot']]
    if bots2:
        B.evaluate(f"window.__G.NET && (() => {{ const N = window.__G.NET; }})()")
        B.evaluate(f"(() => {{ const R = window.__G.RACE, b = R.byId['{bots2[0]}']; R.me.x = b.x + 3; R.me.z = b.z + 3; }})()")
        B.evaluate("document.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyQ' }))")  # кетчуп (вторая способность Жиги)
        B.wait_for_timeout(1500)
        out['ketchup_bot_blind_at_host'] = A.evaluate(f"window.__G.RACE.byId['{bots2[0]}'].blind || 0")
    pre = B.evaluate(CARS)
    close(A); t0 = time.time()
    th, s1 = wait_until([B], lambda s: s[0]['host'], 25)
    B.wait_for_timeout(5000); post = B.evaluate(CARS)
    out['after_host_left'] = {'new_host_s': th, 'jiga_drives_bots': [c['bot'] for c in post if c['nbot']],
                              'bots_moved_m': [round(math.hypot(at(post, c['id'])['x'] - c['x'], at(post, c['id'])['z'] - c['z'])) for c in pre if c['nbot'] and at(post, c['id'])],
                              'race_on': B.evaluate("window.__G.RACE.active && !window.__G.RACE.ended"), 'bot_sends_B': B.evaluate("window.__G.RACE.botSends || 0")}
    close(B)
    # с игроком прод-версии ботов нет
    pgs2, _ = room(b, [NEW, PROD], ['Хост', 'Гость'], start=False)
    pgs2[0].wait_for_timeout(2500)
    out['with_prod'] = {'btn_disabled': pgs2[0].evaluate("document.getElementById('vsBots').disabled"), 'btn': pgs2[0].inner_text('#vsBots')}
    for pg in pgs2: close(pg)
    R_ = out['race']; H = out['after_host_left']
    out['checks'] = {
        'лобби: у гостя 2 строки ботов': lobby['guest_bot_rows'] == 2,
        'в гонке 4 машины у обоих; ботов ведёт хост, у Жиги они - как игроки': R_['n_cars'] == [4, 4] and all(v == (True, False) for v in R_['host_view']) and all(v == (False, True) for v in R_['guest_view']),
        'боты ездят - у Жиги видно (путь за 9 с), там же, где у хоста': max(R_['bot_path_at_guest_m']) > 40 and min(R_['bot_path_at_guest_m']) > 15 and all(g < 12 for g in R_['host_vs_guest_m']),
        'состояние ботов двоичное и подписано': R_['route'] == [3, 3] and R_['bad'] == [0, 0] and R_['bot_sends'] > 20,
        'боты у стоящей Жиги - задержание': max(R_['arrest_ar']) > 0.5,
        'кетчуп Жиги в бота дошёл до хоста': (out.get('ketchup_bot_blind_at_host') or 0) > 0,
        'хост ушёл - ботов ведёт Жига, они едут': H['new_host_s'] is not None and all(H['jiga_drives_bots']) and len(H['jiga_drives_bots']) == 2 and all(m > 5 for m in H['bots_moved_m']) and H['bot_sends_B'] > 10,
        'с игроком прод-версии без ботов (6.5-) кнопка недоступна': out['with_prod']['btn_disabled'] or prod_nv(b) >= 4,
    }
    return out


PW = None
try:
    with sync_playwright() as p:
        PW = p
        b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=GL)
        for sc in SCENES:
            t = time.time()
            try: RES[sc] = globals()['sc_' + sc](b)
            except Exception as e:
                RES[sc] = {'error': repr(e)[:400], 'checks': {'сцена прошла без исключений': False}}
            RES[sc]['sec'] = round(time.time() - t)
            print(sc, json.dumps(RES[sc], ensure_ascii=False)[:1500], flush=True)
        b.close()
finally:
    sim.terminate(); broker.terminate(); srv.shutdown()
RES['errors'] = ERRS[:8]
allc = {f"{sc}: {k}": v for sc in SCENES for k, v in RES.get(sc, {}).get('checks', {}).items()}
allc['без ошибок на страницах'] = not ERRS
RES['checks'] = allc; RES['ok'] = all(allc.values())
(OUT / 'netroom.json').write_text(json.dumps(RES, ensure_ascii=False, indent=1))
for k, v in allc.items(): print(('  ok ' if v else 'FAIL ') + k)
print('OK' if RES['ok'] else 'ПРОВАЛ')
sys.exit(0 if RES['ok'] else 1)
