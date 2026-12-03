"""Этап 10.3-10.4: витрина военной техники game/dev/milview.html через dev-сервер Vite.

python3 -I tools/test/chars.py /tmp/chars [вид ...]
Вид - строка параметров витрины, например 'ids=gegich&anim=walk&speed=1.4&t=0.5'. Без видов - стандартный набор.
"""
import json, os, socket, subprocess, sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]; OUT = Path(sys.argv[1]); OUT.mkdir(parents=True, exist_ok=True)
VIEWS = sys.argv[2:] or [
    'name=front&ids=gegich,cop,vasya&t=0.3',
    'name=back&ids=gegich,cop,vasya&ry=0&t=0.3',
    'name=gegich_face&ids=gegich&cam=0,1.62,-1.3,0,1.6,0&fov=30&t=0.2',
    'name=walk&ids=gegich,cop,vasya&speed=1.4&t=0.45',
    'name=run&ids=gegich,cop,vasya&speed=6&t=0.3',
    'name=aim&ids=gegich,cop&aim=1&gun=1&t=0.6&ry=2.4',
    'name=crowd&ids=crowd_m0,crowd_f0,crowd_m1,crowd_f1&t=0.2',
]
s = socket.socket(); s.bind(('127.0.0.1', 0)); port = s.getsockname()[1]; s.close()
log = open(OUT / 'vite.log', 'w')
vite = subprocess.Popen(['npx', 'vite', '--port', str(port), '--strictPort', '--host', '127.0.0.1'], cwd=ROOT / 'game', stdout=log, stderr=subprocess.STDOUT, start_new_session=True)
try:
    for _ in range(240):
        try:
            socket.create_connection(('127.0.0.1', port), timeout=0.5).close(); break
        except OSError:
            if vite.poll() is not None: raise SystemExit('vite упал: ' + (OUT / 'vite.log').read_text()[-2000:])
            time.sleep(0.5)
    res = {}
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        for v in VIEWS:
            prm = dict(x.split('=', 1) for x in v.split('&')); name = prm.pop('name', 'view')
            pg = b.new_page(viewport={'width': int(prm.pop('w', 960)), 'height': int(prm.pop('h', 640))})
            errs = []
            pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None); pg.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)))
            pg.goto(f'http://127.0.0.1:{port}/dev/milview.html#' + '&'.join(f'{k}={v}' for k, v in prm.items()), wait_until='load', timeout=120000)
            try: pg.wait_for_function('window.__ready === true', timeout=120000)
            except Exception as e: errs.append('timeout ' + str(e)[:100])
            pg.wait_for_timeout(300)
            pg.screenshot(path=str(OUT / f'{name}.png'))
            res[name] = {'info': pg.evaluate('window.__info || null'), 'errors': errs[:5]}
            pg.close()
        b.close()
    print(json.dumps(res, ensure_ascii=False, indent=1))
finally:
    import signal
    try: os.killpg(vite.pid, signal.SIGTERM)
    except Exception: vite.terminate()
