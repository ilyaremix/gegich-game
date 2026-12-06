"""Этап 16: проверка витрины новых моделей героя (models.html) - снимки, числа, скачки, видео.

  sh tools/hero16/page.sh                                  # сборка витрины в next-models/
  python3 -I tools/test/models16.py shots  /tmp/m16 [модели] [клипы]   # снимки 4 стороны + вблизи суставов -> листы
  python3 -I tools/test/models16.py nums   /tmp/m16 [модели]            # толщина рук, углы, скачки по всем клипам -> nums.json
  python3 -I tools/test/models16.py video  /tmp/m16 <клип> [модель] [вид] # кадры -> mp4/gif (ffmpeg)
Сервер - корень с next-models/ поверх (people/ из корня - для старой модели). Chrome без экрана (SwiftShader).
"""
import functools, http.server, socketserver, threading, json, sys, os, shutil, subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT = Path(__file__).resolve().parents[2]
MODE, OUT = sys.argv[1], Path(sys.argv[2]); OUT.mkdir(parents=True, exist_ok=True)
SITE = Path('/tmp/m16site')
if SITE.exists(): shutil.rmtree(SITE)
shutil.copytree(ROOT / 'next-models', SITE); (SITE / 'people').symlink_to(ROOT / 'people')


class Q0(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


srv = socketserver.ThreadingTCPServer(("127.0.0.1", 0), functools.partial(Q0, directory=str(SITE))); srv.daemon_threads = True
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f"http://127.0.0.1:{srv.server_address[1]}/models.html"
MODELS = (sys.argv[3] if len(sys.argv) > 3 and sys.argv[3] else 'ubc,mh,old').split(',')
POSES = ['p_forward', 'p_cross', 'p_up', 'p_back', 'ak_ready', 'ak_aim', 'pistol_ready', 'pistol_aim']
ANIMS = [('idle', 0.6), ('walk', 0.4), ('jog', 0.3), ('sprint', 0.3), ('aim', 0.5), ('shoot', 0.3), ('reload', 0.5), ('guard', 0.9), ('jab', 0.35), ('cross', 0.45), ('hook', 0.25), ('upper', 0.5)]


def page(p, w=520, h=720):
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
    pg = b.new_page(viewport={"width": w, "height": h})
    logs = []; pg.on('console', lambda m: logs.append(m.type + ': ' + m.text)); pg.on('pageerror', lambda e: logs.append('ERR ' + str(e)))
    pg.goto(URL + '#clean=1&m=mh&anim=idle', wait_until="load", timeout=180000)
    try: pg.wait_for_function("window.__M && __M.ready", timeout=300000)
    except Exception:
        print('\n'.join(logs)); raise
    return b, pg, logs


def sheet(files, out, cols, label=None):
    from PIL import Image, ImageDraw, ImageFont
    fnt = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 15)
    ims = [Image.open(f) for f in files]; w, h = ims[0].size; rows = (len(ims) + cols - 1) // cols
    S = Image.new('RGB', (cols * w, rows * h + (24 if label else 0)), '#222'); d = ImageDraw.Draw(S)
    for i, im in enumerate(ims): S.paste(im, ((i % cols) * w, (i // cols) * h + (24 if label else 0)))
    if label: d.text((6, 4), label, fill='#ffd24a', font=fnt)
    S.save(out)


SIDES = [('front', 'спереди'), ('right', 'справа'), ('back', 'сзади'), ('left', 'слева')]
CLOSE = ['shoulder_r', 'shoulder_l', 'shoulder_rb', 'elbow_r', 'elbow_l', 'wrist_r', 'wrist_l', 'head', 'foot_r']
if os.environ.get('CLOSE'): CLOSE = os.environ['CLOSE'].split(',')
with sync_playwright() as p:
    b, pg, logs = page(p, *((1100, 600) if MODE == 'video' and len(sys.argv) > 4 and sys.argv[4] == 'all' else (520, 720)))
    ev = pg.evaluate
    if MODE == 'diag':   # одна поза: обычный скиннинг / кватернионы, скрутки вкл/выкл - вблизи плеча
        it = sys.argv[4]; cl = sys.argv[5] if len(sys.argv) > 5 else 'shoulder_r'; fs = []
        for dq, tw in ((0, 0), (0, 1), (1, 0), (1, 1)):
            for m in MODELS:
                ev("(o) => __M.set(o)", {'m': m, 'anim': it, 't': 0.4, 'dq': dq, 'tw': tw, 'close': cl})
                f = OUT / f'd_{m}_{it}_{dq}{tw}.png'; pg.screenshot(path=str(f), clip={'x': 60, 'y': 160, 'width': 400, 'height': 400}); fs.append(f)
                met = ev("() => __M.metrics()"); print(m, it, 'dq', dq, 'tw', tw, f"{met['min']*100:.0f}%", met['worst'][0]['name'])
        sheet(fs, OUT / f'D_{it}_{cl}.png', len(MODELS), f'{it} {cl}: столбцы - модели; строки: LBS без скруток, LBS со скрутками, DQ без, DQ со скрутками')
    elif MODE == 'shots':
        items = (sys.argv[4].split(',') if len(sys.argv) > 4 else POSES + [a for a, _ in ANIMS])
        for m in MODELS:
            for it in items:
                t = float(os.environ['T']) if os.environ.get('T') else dict(ANIMS).get(it, 0.4)
                ev("(o) => __M.set(o)", {'m': m, 'anim': it, 't': t, 'view': 'front', 'close': ''})
                fs = []
                for v, _ in SIDES:
                    ev("(v) => __M.set({view: v, close: ''})", v); f = OUT / f'{m}_{it}_{v}.png'; pg.screenshot(path=str(f)); fs.append(f)
                cs = []
                for c in CLOSE:
                    ev("(c) => __M.set({close: c})", c); f = OUT / f'{m}_{it}_{c}.png'; pg.screenshot(path=str(f), clip={'x': 60, 'y': 160, 'width': 400, 'height': 400}); cs.append(f)
                met = ev("() => __M.metrics()")
                lab = f"{m} {it}: толщина рук худшая {met['min']*100:.0f}% ({met['worst'][0]['name'] if met['worst'] else '-'})"
                if met.get('gun'): g = met['gun']; lab += f"  приклад {g['stock']:.2f} дуло {g['muzzle']:.2f} ствол вниз {g['pitch']:.0f} вбок {g['yaw']:.0f} левая {g['supL']*100:.1f}см"
                sheet(fs, OUT / f'S_{m}_{it}_4.png', 4, lab); sheet(cs, OUT / f'S_{m}_{it}_close.png', 4, lab)
                print(lab, flush=True)
    elif MODE == 'nums':
        res = {}
        for m in MODELS:
            ev("(o) => __M.set(o)", {'m': m, 'anim': 'idle', 't': 0.2, 'view': 'front', 'close': ''})
            r0 = ev("() => { const r = __M.render(); const M = __M.models[%r]; return {calls: r.calls, tris: r.triangles, model_tris: M.tris, mats: M.mats, bones: M.skel.bones.length}; }" % m)
            print(m, 'кадр:', r0, flush=True)
            res[m] = {'poses': {}, 'jitter': {}, 'frame': r0}
            for it in POSES + [a for a, _ in ANIMS]:
                ts = [0.4] if it in POSES else [i / 10 for i in range(0, 12)]
                worst = None
                for t in ts:
                    ev("(o) => __M.set(o)", {'m': m, 'anim': it, 't': t})
                    met = ev("() => __M.metrics()")
                    if worst is None or met['min'] < worst['min']: worst = dict(met, t=t)
                res[m]['poses'][it] = {k: worst[k] for k in ('min', 'worst', 'elbowL', 'elbowR', 'kneeL', 'kneeR', 't') if k in worst}
                if 'gun' in worst: res[m]['poses'][it]['gun'] = worst['gun']
                print(m, it, f"{worst['min']*100:.0f}%", worst['worst'][0]['name'] if worst['worst'] else '', flush=True)
            for it in POSES + [a for a, _ in ANIMS] + ['arm180', 'twist90']:
                j = ev("([m, c]) => __M.jitter(m, c)", [m, it]); res[m]['jitter'][it] = j
                if j: print(m, 'скачки', it, f"{j['maxDegPerFrame']:.1f}°/кадр ({j['at']}), рывок {j['maxJumpDeg']:.1f}° ({j['atJ']})", flush=True)
        (OUT / 'nums.json').write_text(json.dumps(res, ensure_ascii=False, indent=1))
    elif MODE == 'video':
        clip = sys.argv[3]; m = sys.argv[4] if len(sys.argv) > 4 else 'mh'; v = sys.argv[5] if len(sys.argv) > 5 else '34'
        dur = float(sys.argv[6]) if len(sys.argv) > 6 else 4.0; fps = 20
        fr = OUT / f'fr_{m}_{clip}'; shutil.rmtree(fr, ignore_errors=True); fr.mkdir()
        ev("(o) => __M.set(o)", {'m': m, 'anim': clip, 't': 0.0001, 'view': v if not v.startswith(('shoulder', 'elbow', 'wrist')) else '34', 'close': v if v.startswith(('shoulder', 'elbow', 'wrist')) else ''})
        for i in range(int(dur * fps)):
            ev("(dt) => { __M.step(dt); return __M.render(); }", 1 / fps); pg.screenshot(path=str(fr / f'{i:04d}.png'))
        mp4 = OUT / f'{m}_{clip}_{v}.mp4'; gif = OUT / f'{m}_{clip}_{v}.gif'
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', str(fps), '-i', str(fr / '%04d.png'), '-c:v', 'libx264', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-crf', '23', str(mp4)], check=True)
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', str(fps), '-i', str(fr / '%04d.png'), '-vf', 'scale=360:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=96[p];[b][p]paletteuse', str(gif)], check=True)
        print(mp4, gif)
    errs = [l for l in logs if l.startswith(('ERR', 'error'))]
    if errs: print('ошибки страницы:', *errs[:10], sep='\n')
    b.close()
