"""Этап 13: какие проверки гонять после правки.

python3 -I tools/test/which.py                 - по незакоммиченным изменениям (git diff HEAD) и новым файлам
python3 -I tools/test/which.py main            - по разнице с веткой/коммитом
python3 -I tools/test/which.py game/src/game/sbx/mil.js ...   - по списку файлов

Всегда - быстрый набор `sh tools/test/quick.sh` (сборка, ESLint, node-проверки, smoke). Ниже - что добавить по файлам.
Таблица «файлы -> проверки» - MAP; та же таблица в docs/modules/TESTS.md (держать вместе).
"""
import fnmatch, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
N = 'next/index.html'
# (шаблоны путей, проверки) - шаблоны от корня репозитория
MAP = [
    (['game/src/game/sbx/mil.js', 'game/src/game/sbx/milbots.js', 'game/src/vehicles/mil.js', 'game/src/vehicles/milmat.js', 'game/src/vehicles/milphys.js', 'game/src/audio/mil.js'],
     ['node tools/test/mil.mjs', f'python3 -I tools/test/mil12.py {N} /tmp/m12 high', f'python3 -I tools/test/mil.py {N} /tmp/mil high', f'python3 -I tools/test/crew12.py {N} /tmp/crew low', f'python3 -I tools/test/milshots.py {N} /tmp/ms ultra tank,heli,plane ride']),
    (['game/src/game/sbx/dance.js', 'game/src/play/dances.js', 'game/src/audio/dance.js', 'game/src/ui/dancewheel.js'],
     [f'python3 -I tools/test/dance.py {N} /tmp/dt high']),
    (['game/src/game/net/share.js'], [f'python3 -I tools/test/share99.py {N} /tmp/share low', f'python3 -I tools/test/crew12.py {N} /tmp/crew low']),
    (['game/src/game/sbx/net.js'], [f'python3 -I tools/test/sbxnet.py {N} /tmp/sbxnet low', f'python3 -I tools/test/share99.py {N} /tmp/share low']),
    (['game/src/game/sbx/*.js', 'game/src/play/arsenal.js', 'game/src/ui/combat.js', 'game/src/audio/guns.js', 'game/src/chars/weapons.js', 'game/src/chars/arms.js'],
     ['node tools/test/arsenal.mjs', f'python3 -I tools/test/sbx.py {N} /tmp/sbx high']),
    (['game/src/game/sbx/foes.js', 'game/src/game/sbx/shoot.js', 'game/src/play/foes.js'], [f'python3 -I tools/test/ai102.py {N} /tmp/ai high']),
    (['game/src/game/net/*.js', 'game/src/net/*.js'],
     ['node tools/test/netroom.mjs', 'node tools/test/netsign.mjs', 'node tools/test/netinterp.mjs', f'python3 -I tools/test/share99.py {N} /tmp/share low',
      f'python3 -I tools/test/sbxnet.py {N} /tmp/sbxnet low', f'python3 -I tools/test/netroom.py index.html {N} /tmp/nr lobby,keys,forge,reload']),
    (['game/src/game/play/citycops.js', 'game/src/play/city.js', 'game/src/play/police.js', 'game/src/play/wanted.js', 'game/src/play/director.js', 'game/src/play/roadnet.js'],
     ['node tools/test/police.mjs', f'python3 -I tools/test/mil12.py {N} /tmp/m12 high', f'python3 -I tools/test/ai102.py {N} /tmp/ai high']),
    (['game/src/game/world/traffic.js', 'game/src/game/world/peds.js', 'game/src/game/world/rwgraph.js'],
     [f'python3 -I tools/test/street96.py {N} /tmp/s96 high', f'python3 -I tools/test/share99.py {N} /tmp/share low']),
    (['game/src/game/world/*.js', 'game/src/world/*.js', 'game/src/render/*.js', 'game/src/game/render/*.js', 'game/src/game/state.js', 'game/src/game/boot/pre.js'],
     [f'python3 -I tools/test/views.py {N} /tmp/v high sun', f'python3 -I tools/test/views.py {N} /tmp/v high cross', f'python3 -I tools/test/views.py {N} /tmp/v high street',
      f'python3 -I tools/perf/profile.py {N} /tmp/pf high']),
    (['game/src/game/world/rwbridges.js', 'game/src/world/bridges.js'], ['node tools/test/bridges.mjs']),
    (['game/src/game/vehicles/*.js', 'game/src/vehicles/*.js', 'game/src/audio/cars.js'],
     ['node tools/test/drive.mjs', f'python3 -I tools/test/cars.py {N} /tmp/cars high', f'python3 -I tools/test/carfunc.py {N} high']),
    (['game/src/game/chars/*.js', 'game/src/chars/*.js'], [f'python3 -I tools/test/people.py {N} /tmp/people high', f'python3 -I tools/test/pose98.py {N} /tmp/p98 high', f'python3 -I tools/test/grip.py {N} /tmp/grip']),
    (['game/src/render/camera.js', 'game/src/game/render/frame.js'], ['node tools/test/cam.mjs', f'python3 -I tools/test/sbx.py {N} /tmp/sbx high']),
    (['game/src/game/garage/*.js', 'game/src/play/garage.js', 'game/src/render/garage.js'], ['node tools/test/garage.mjs', f'python3 -I tools/test/garage.py {N} /tmp/gar high']),
    (['game/src/game/ui/*.js', 'game/src/ui/*.js', 'game/src/ui/*.css', 'game/index.html'], [f'python3 -I tools/test/screens.py {N} /tmp/screens']),
    (['game/src/core/cloud.js', 'game/src/game/boot/boot.js'], ['node tools/test/cloud.mjs', f'python3 -I tools/test/cloudsync.py {N} /tmp/cloud']),
    # старые режимы - гонять только при правке oldmodes и их логики в src/play
    (['game/src/game/oldmodes/*.js', 'game/src/play/street.js', 'game/src/play/stash.js', 'game/src/play/babushka.js', 'game/src/play/rally.js', 'game/src/play/orders.js', 'game/src/play/style.js', 'game/src/play/race.js'],
     ['node tools/test/play.mjs', 'node tools/test/street.mjs', 'node tools/test/stash.mjs', 'node tools/test/babushka.mjs', 'node tools/test/rally.mjs',
      f'python3 -I tools/test/city.py {N} /tmp/city high', f'python3 -I tools/test/orders.py {N} /tmp/orders high  # старые',
      f'python3 -I tools/test/street.py {N} /tmp/street high  # старые', f'python3 -I tools/test/babushka.py {N} /tmp/bq high  # старые']),
    # ядро, загрузка, точка сборки - всё: эталон целиком
    (['game/src/game/core/*.js', 'game/src/game/boot/*.js', 'game/src/game/index.js', 'game/src/main.js', 'game/vite.config.js', 'game/package.json'],
     ['sh tools/test/etalon.sh next/index.html /tmp/et_new && python3 -I tools/test/etalon_cmp.py /tmp/et_base /tmp/et_new  # эталон - сборка прода в .base*/']),
]


def changed(args):
    isref = len(args) == 1 and subprocess.run(['git', '-C', str(ROOT), 'rev-parse', '--verify', '-q', args[0]], capture_output=True).returncode == 0
    if args and not isref:
        return args
    ref = args[0] if args else 'HEAD'
    out = subprocess.run(['git', '-C', str(ROOT), 'diff', '--name-only', ref], capture_output=True, text=True).stdout.split()
    out += subprocess.run(['git', '-C', str(ROOT), 'ls-files', '--others', '--exclude-standard'], capture_output=True, text=True).stdout.split()
    return [f for f in out if not f.startswith(('next/', 'assets/', 'people/'))]


files = changed(sys.argv[1:])
need = []
for f in files:
    for pats, cmds in MAP:
        if any(fnmatch.fnmatch(f, p) for p in pats):
            for c in cmds:
                if c not in need: need.append(c)
print('изменено:', ', '.join(files) if files else 'ничего')
print('всегда:   sh tools/test/quick.sh')
for c in need: print('          ' + c)
if not need and files: print('          (особых проверок нет - хватит quick.sh)')
