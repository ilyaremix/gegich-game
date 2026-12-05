"""Этап 10.3-10.4 (15 - набор аудита): витрина военной техники game/dev/milview.html через dev-сервер Vite.

python3 -I tools/test/milview.py /tmp/mv [вид ...]
Вид - строка параметров витрины, например 'name=t_front&only=tank&ry=0&cam=0,2.5,-14,0,1.2,0'.
Без видов - аудит: каждая машина с 6 сторон (перед, зад, лево, право, сверху, 3/4) и вблизи (люки, кабины, катки, винты, сопла).
В ответе у каждого вида: вызовы отрисовки, треугольники (tri), у машины - треугольники вблизи/вдали (lod).
"""
import json, os, socket, subprocess, sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]; OUT = Path(sys.argv[1]); OUT.mkdir(parents=True, exist_ok=True)
SIDES = {'tank': (14, 2.6, 1.2), 'heli': (27, 4.5, 2.2), 'plane': (25, 5, 2.4)}
CLOSE = {
    'tank': ['hatch=4.2,4.6,-3.2,0.4,2.6,-0.4', 'wheels=-5.2,1.0,-2.6,-1.4,0.6,-0.6', 'front=-2.6,2.4,-6.6,0,1.4,-2.4', 'rear=-3,3.4,7.2,0,1.8,2.6'],
    'heli': ['cockpit=-4.6,3.2,-11,0,2.2,-6', 'engines=4.2,5.6,-6.4,0.6,3.3,-2.2', 'gear=-5,1.3,-3.6,-1.4,0.6,-0.6', 'tail=3.6,5,15,0,3.6,10', 'rotor=0,9,-6,0,4,-0.8'],
    'plane': ['cockpit=-3.6,4.4,-9,0,2.9,-4.4', 'pylons=-6,1.4,-5.4,-2.6,1.8,-1', 'nozzles=3.4,3.4,11,0.9,2.2,6', 'gear=-4.4,1.2,-1.4,-1.35,0.8,0.7'],
}
def audit():
    out = []
    for k, (d, h, c) in SIDES.items():
        for nm, cam in [('front', f'0,{h},-{d}'), ('back', f'0,{h},{d}'), ('left', f'-{d},{h},0'), ('right', f'{d},{h},0'),
                        ('top', f'0,{d * 1.3:.1f},0.01'), ('q34', f'-{d * 0.62:.1f},{h * 2.2:.1f},-{d * 0.78:.1f}')]:
            out.append(f'name={k}_{nm}&only={k}&ry=0&cam={cam},0,{0 if nm == "top" else c},0&fov=40')
        for cv in CLOSE[k]:
            nm, cam = cv.split('='); out.append(f'name={k}_z_{nm}&only={k}&ry=0&cam={cam}&fov=45')
    return out
VIEWS = sys.argv[2:] or audit()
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
