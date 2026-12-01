"""Замер производительности игры в headless Chrome с эмуляцией телефона.

Запуск (из корня репозитория):
    python3 -I tools/perf/measure.py index.html docs/audit/run-YYYY-MM-DD [seed] [q=high]

Что делает:
  1. Делает копию игры с отладочным хуком window.__G (renderer, RACE, raceSolo),
     если в сборке его ещё нет, и раздаёт её локальным HTTP-сервером.
  2. Открывает игру как Android-телефон 915x412 @2.625 (ландшафт, гонка горизонтальная).
  3. Снимает время старта, запускает соло-гонку с фиксированным seed (по умолчанию 12345), 9 секунд едет вперёд.
  4. Пишет draw calls, треугольники, число мешей/материалов/шейдеров, память JS.
  5. Повторяет запуск с замедлением CPU в 4 раза (грубая модель среднего Android)
     и меряет время главного потока на кадр.
  6. Сохраняет metrics.json и скриншоты (меню, гонка портрет/ландшафт).

FPS в headless (программный GPU SwiftShader) не показателен - реальный FPS
меряем на телефоне. Draw calls, треугольники и время главного потока - показательны.
"""
import functools, re
import http.server
import json
import shutil
import socketserver
import sys
import tempfile
import threading
import time
from pathlib import Path

from playwright.sync_api import sync_playwright

SRC = Path(sys.argv[1]).resolve()
OUT = Path(sys.argv[2]).resolve()
OUT.mkdir(parents=True, exist_ok=True)
SEED = int(sys.argv[3]) if len(sys.argv) > 3 else 12345
EXTRA = sys.argv[4] if len(sys.argv) > 4 else ""  # например q=high - зафиксировать пресет; q=high&city=5 - «Свободный город», 5 звёзд
CITY = int(re.search(r"city=(\d)", EXTRA).group(1)) if re.search(r"city=(\d)", EXTRA) else 0
CHROME = "/usr/bin/google-chrome"
GL_ARGS = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]
PHONE = dict(viewport={"width": 915, "height": 412}, device_scale_factor=2.625, is_mobile=True, has_touch=True,
             user_agent="Mozilla/5.0 (Linux; Android 13; SM-A346B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36")
HOOK = "window.__G = { THREE: THREE, renderer: renderer, RACE: RACE, raceSolo: raceSolo, raceCountdown: raceCountdown };"


def prepare_copy() -> Path:
    tmp = Path(tempfile.mkdtemp(prefix="gegich-perf-"))
    html = SRC.read_text(encoding="utf-8")
    if 'type="module"' in html:
        # новая сборка (Vite): хук уже встроен и включается через #debug
        shutil.rmtree(tmp)
        shutil.copytree(SRC.parent, tmp)
        return tmp
    if "window.__G" not in html:
        anchor = "renderMissions();\n\n})();"
        if html.count(anchor) != 1:
            sys.exit("Не нашёл место для отладочного хука: сборка изменилась, нужен официальный debug-хук")
        html = html.replace(anchor, "renderMissions();\n" + HOOK + "\n})();")
    (tmp / "index.html").write_text(html, encoding="utf-8")
    for extra in SRC.parent.iterdir():
        if extra.name not in ("index.html", ".git") and not extra.name.startswith("."):
            target = tmp / extra.name
            (shutil.copytree if extra.is_dir() else shutil.copy2)(extra, target)
    return tmp


def serve(root: Path) -> int:
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(root))
    handler.log_message = lambda *a, **k: None
    srv = socketserver.TCPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv.server_address[1]


PROBE = r"""
(() => {
  const R = window.__G.renderer;
  const st = window.__p = { calls: [], tris: [], loop: [] };
  const orig = R.render.bind(R);
  R.render = (s, c) => { orig(s, c); st.calls.push(R.info.render.calls); st.tris.push(R.info.render.triangles); };
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = cb => raf(ts => { const t = performance.now(); cb(ts); st.loop.push(performance.now() - t); });
})()
"""

SCENE = r"""
(() => {
  const sc = window.__G.RACE.scene, R = window.__G.renderer;
  const o = { meshes: 0, visibleMeshes: 0, outlineCopies: 0, shadowCasters: 0, instancedMeshes: 0, instances: 0, sprites: 0, lights: 0 };
  const mats = new Set();
  sc.traverse(x => {
    let vis = true; for (let p = x; p; p = p.parent) if (!p.visible) { vis = false; break; }
    if (x.isLight) o.lights++;
    if (x.isSprite) o.sprites++;
    if (!x.isMesh) return;
    o.meshes++; if (vis) o.visibleMeshes++;
    if (x.userData && x.userData.noOutline) o.outlineCopies++;
    if (x.castShadow && vis) o.shadowCasters++;
    if (x.isInstancedMesh) { o.instancedMeshes++; o.instances += x.count; }
    (Array.isArray(x.material) ? x.material : [x.material]).forEach(m => mats.add(m.uuid));
  });
  o.materials = mats.size; o.shaderPrograms = R.info.programs.length;
  o.geometries = R.info.memory.geometries; o.textures = R.info.memory.textures;
  o.pixelRatio = R.getPixelRatio(); o.drawingBuffer = [R.domElement.width, R.domElement.height];
  o.jsHeapMB = performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) : null;
  return o;
})()
"""


def stats(a, skip=5):
    a = sorted(a[skip:])
    if not a:
        return None
    return {"avg": round(sum(a) / len(a), 1), "median": round(a[len(a) // 2], 1), "p90": round(a[int(len(a) * 0.9)], 1), "max": round(a[-1], 1), "n": len(a)}


def run(browser, url, cpu_rate, shots):
    ctx = browser.new_context(**PHONE)
    ctx.route("**/*", lambda r: r.continue_() if r.request.url.startswith("http://127.0.0.1") else r.abort())
    page = ctx.new_page()
    cdp = ctx.new_cdp_session(page)
    cdp.send("Emulation.setCPUThrottlingRate", {"rate": cpu_rate})
    t0 = time.time()
    page.goto(url, wait_until="load", timeout=300000)
    nav = page.evaluate("(() => { const n = performance.getEntriesByType('navigation')[0]; return { domInteractive: Math.round(n.domInteractive), load: Math.round(n.loadEventEnd) }; })()")
    page.wait_for_timeout(1500)
    if shots:
        page.screenshot(path=str(OUT / "01_menu.png"))
    page.evaluate(PROBE)
    t1 = time.time()
    if CITY:
        page.evaluate("window.__G.RACE.nextMode = 'city'")
    page.evaluate(f"window.__G.raceCountdown({SEED}, 'gegich', true)")
    first_race = round(time.time() - t1, 2)
    page.wait_for_timeout(4500)
    if CITY:  # держим погоню на CITY звёздах, пока полиция съезжается (машины появляются по одной)
        page.wait_for_function("window.__G.RACE.active && !window.__G.RACE.frozen", timeout=180000)  # отсчёт кончился (на медленной эмуляции - дольше 4,5 с)
        # в эмуляции телефона кадров мало и время игры почти стоит: 16 с погони прогоняем без отрисовки, чтобы съехались все машины
        page.evaluate("""(n) => { const R = window.__G.RACE; const keep = () => { const C = R.city; if (!C) return; C.W.heat = n + 0.2; C.W.stars = n; C.W.state = 'pursuit'; C.W.lostT = 0; R.ar = 0; if (R.me) R.me.hp = 100; };
          setInterval(keep, 200); const rr = window.__G.renderer, real = rr.render; rr.render = function () {}; // тик рисует кадр - на время прогона без отрисовки
          try { for (let i = 0; i < 16 * 30; i++) { keep(); R.tick(1 / 30); } } finally { rr.render = real; } }""", CITY)
        page.wait_for_timeout(1500)
    page.evaluate("window.__p.calls.length = window.__p.tris.length = window.__p.loop.length = 0")
    page.keyboard.down("ArrowUp")
    page.wait_for_timeout(9000)
    if shots:
        page.screenshot(path=str(OUT / "02_race_landscape.png"))
    page.keyboard.up("ArrowUp")
    p = page.evaluate("window.__p")
    scene = page.evaluate(SCENE)
    if CITY:
        scene["city"] = page.evaluate("(() => { const C = window.__G.RACE.city; return C ? { units: C.units.length, types: C.units.map((u) => u.unit.type).join(','), heli: C.heli.on, stars: C.W.stars } : null; })()")
    if shots:
        page.set_viewport_size({"width": 412, "height": 915})
        page.wait_for_timeout(1500)
        page.screenshot(path=str(OUT / "03_race_portrait.png"))
    ctx.close()
    return {"cpu_slowdown": cpu_rate, "wall_load_s": round(t1 - t0, 2), "navigation_ms": nav, "first_race_start_s": first_race,
            "draw_calls": stats(p["calls"]), "triangles": stats(p["tris"]), "main_thread_ms_per_frame": stats(p["loop"]), "scene": scene}


def main():
    root = prepare_copy()
    port = serve(root)
    url = f"http://127.0.0.1:{port}/index.html#debug" + ("&" + EXTRA if EXTRA else "")
    import gzip
    files = [SRC] if 'type="module"' not in SRC.read_text(encoding="utf-8") else [f for f in SRC.parent.rglob("*") if f.is_file() and f.suffix in (".html", ".js", ".css")]
    size = sum(f.stat().st_size for f in files)
    gz = sum(len(gzip.compress(f.read_bytes(), 9)) for f in files)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=CHROME, args=GL_ARGS)
        result = {"file": SRC.name, "bytes": size, "gzip_bytes": gz, "date": time.strftime("%Y-%m-%d %H:%M"),
                  "phone": "915x412 (landscape) @2.625, Android UA, SwiftShader", "seed": SEED, "extra": EXTRA,
                  "runs": [run(browser, url, 1, True), run(browser, url, 4, False)]}
        browser.close()
    (OUT / "metrics.json").write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps(result, ensure_ascii=False, indent=2))
    shutil.rmtree(root, ignore_errors=True)


if __name__ == "__main__":
    main()
