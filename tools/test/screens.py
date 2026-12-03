"""Скриншоты всех экранов интерфейса в эмуляции телефона (этап 1, «Протокол»).

python3 -I tools/test/screens.py next/index.html out_dir [WxH]   (по умолчанию 915x412 - Android горизонтально)

Снимает: меню, гараж, задания, настройки, лобби (вход и комната), гонку за Жигу (с лентой,
штампом и плашкой состояния), паузу, итог, гонку за полицию, пешком, выбор ульты,
а также меню, лобби и настройки в портрете. Печатает ошибки консоли.
"""
import functools, http.server, json, socketserver, sys, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

SRC = Path(sys.argv[1]).resolve(); OUT = Path(sys.argv[2]).resolve(); OUT.mkdir(parents=True, exist_ok=True)
W, H = (int(x) for x in (sys.argv[3] if len(sys.argv) > 3 else "915x412").split("x"))
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
h = functools.partial(Q, directory=str(SRC.parent))
srv = socketserver.TCPServer(("127.0.0.1", 0), h); threading.Thread(target=srv.serve_forever, daemon=True).start()
url = f"http://127.0.0.1:{srv.server_address[1]}/{SRC.name}#debug"
GL = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]
errors = []


def shot(pg, name):
    pg.screenshot(path=str(OUT / (name + ".jpg")), type="jpeg", quality=80)


def click(pg, sel):
    pg.evaluate(f"document.querySelector('{sel}').click()")


def page(b, w, h, touch=True):
    ctx = b.new_context(viewport={"width": w, "height": h}, device_scale_factor=2 if touch else 1, is_mobile=touch, has_touch=touch)
    ctx.route("**/*", lambda r: r.continue_() if r.request.url.startswith(("http://127.0.0.1", "blob:", "data:")) else r.abort())
    pg = ctx.new_page()
    pg.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    pg.on("pageerror", lambda e: errors.append("PAGEERROR " + str(e)))
    pg.goto(url, wait_until="load", timeout=120000)
    pg.wait_for_function("document.getElementById('loading').classList.contains('hidden')", timeout=90000)
    pg.wait_for_timeout(800)
    return pg


with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=GL)
    pg = page(b, W, H)
    shot(pg, "01_menu")
    click(pg, "#garageBtn"); pg.wait_for_timeout(1500); shot(pg, "02_garage"); click(pg, "#garBack")
    click(pg, "#tasksBtn"); pg.wait_for_timeout(400); shot(pg, "03_tasks"); click(pg, "#tasksBack")
    click(pg, "#setBtn"); pg.wait_for_timeout(400); shot(pg, "04_settings"); click(pg, "#setBack")
    click(pg, "#onlineBtn"); pg.wait_for_timeout(400); shot(pg, "05_lobby"); pg.fill("#nickIn", "Илья"); click(pg, "#createBtn"); pg.wait_for_timeout(900); shot(pg, "06_lobby_room"); click(pg, "#lobbyBack")
    # гонка за Жигу
    pg.evaluate("window.__G.raceCountdown(12345, 'gegich', true)"); pg.wait_for_timeout(1200); shot(pg, "07_countdown"); pg.wait_for_timeout(3400)
    pg.keyboard.down("ArrowUp"); pg.wait_for_timeout(3500); pg.keyboard.up("ArrowUp")
    pg.evaluate("""(() => { const R = window.__G.RACE; R.toast('ПЕРЕЛЁТ ЧЕРЕЗ ВОДУ! +2 ⚡', '#ffd23f'); R.toast('угнал: такси', '#7bdff2'); R.toast('угнал: такси', '#7bdff2');
      R.toast('вася где-то рядом', '#aab0bc'); R.toast('ВЫЗВАЛИ ВЕРТОЛЁТ', '#D9261C', 'b'); R.me.boost = 12; R.earn = 1250; })()""")
    pg.wait_for_timeout(450); shot(pg, "08_race_zhiga")
    pg.evaluate("window.__G.pauseOpen()"); pg.wait_for_timeout(400); shot(pg, "09_pause"); click(pg, "#pResume")
    pg.evaluate("(() => { const R = window.__G.RACE; R.pts = 10; })()"); pg.keyboard.press("KeyF"); pg.wait_for_timeout(400); shot(pg, "10_ult"); pg.keyboard.press("Escape")
    pg.evaluate("window.__G.RACE.end('gegich', 'time', true)"); pg.wait_for_timeout(700); shot(pg, "11_end_stamp"); pg.wait_for_timeout(1900); shot(pg, "12_results")
    # гонка за полицию
    click(pg, "#vsSwap"); pg.wait_for_timeout(4700)
    pg.keyboard.down("ArrowUp"); pg.wait_for_timeout(3000); pg.keyboard.up("ArrowUp")
    pg.evaluate("(() => { const R = window.__G.RACE; R.toast('рация: перекрываю мост', '#7bdff2'); R.toast('КАМЕРА ЗАСЕКЛА ЖИГУ!', '#9be564'); R.ar = 0.64; })()")
    pg.wait_for_timeout(300); shot(pg, "13_race_cop")
    # пешком
    pg.evaluate("(() => { const R = window.__G.RACE, me = R.me; me.vx = me.vz = 0; me.vF = 0; R.ar = 0; })()"); pg.keyboard.press("KeyG"); pg.wait_for_timeout(900); shot(pg, "14_foot")
    res = pg.evaluate("(() => { const R = window.__G.RACE; return { foot: !!R.me.foot, role: R.role, calls: window.__G.renderer.info.render.calls }; })()")
    pg.context.close()
    # портрет
    pg = page(b, 412, 915)
    shot(pg, "20_menu_portrait")
    click(pg, "#onlineBtn"); pg.wait_for_timeout(400); shot(pg, "21_lobby_portrait"); click(pg, "#lobbyBack")
    click(pg, "#setBtn"); pg.wait_for_timeout(400); shot(pg, "22_settings_portrait"); click(pg, "#setBack")
    click(pg, "#garageBtn"); pg.wait_for_timeout(1200); shot(pg, "23_garage_portrait"); click(pg, "#garBack")
    pg.context.close()
    # ПК без сенсорного экрана: меню и гонка (нет джойстика и педалей, способности с клавишами)
    pg = page(b, 1366, 768, touch=False)
    shot(pg, "30_menu_pc")
    pg.evaluate("window.__G.raceCountdown(12345, 'gegich', true)"); pg.wait_for_timeout(4600)
    pg.keyboard.down("ArrowUp"); pg.wait_for_timeout(2500); pg.keyboard.up("ArrowUp"); shot(pg, "31_race_pc")
    pg.context.close()
    b.close()
print(json.dumps({"state": res, "errors": [e for e in errors if "net::" not in e and "ERR_" not in e][:30]}, ensure_ascii=False, indent=1))
