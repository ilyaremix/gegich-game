# Гегич: Пакетный режим - заметки для Claude

Шуточная 3D-игра про друга автора (Гегич, GEGI4): открытый ночной/закатный Петербург 1:1 (OSM), герой пешком (оружие, враги,
полиция, танцы), машины и военная техника, онлайн с друзьями по коду комнаты. Telegram Mini App (бот @ilyaremix_menu_bot, кнопка меню)
на GitHub Pages. Автор - новичок в разработке и просит не задавать ему вопросов: принимать решения самостоятельно и сообщать, что сделано.
Юмор, фразы, Вася, Жига - характер игры, их не трогаем без причины.

Журналы - в проекте claude.ai «GEGI4» (последний - `claude/gegich-journal-15.md`), история этапов - `docs/history.md`.
После каждого шага: коммит, запись в журнал проекта. Пуш и выкладка в прод - только когда автор написал «разрешаю пушить» и
«разрешаю выкладывать в прод» (одно «разрешаю» в ответ на просьбу о том и другом - разрешение на оба).

## Как работать (этап 13)

- Перед правкой системы прочитай её `docs/modules/<модуль>.md` (что и где - карта ниже; построчно откуда что - `docs/modules/PLAN.md`).
- После правки: `sh tools/test/quick.sh` (~2-3 мин: сборка, ESLint `no-undef`, node-проверки, smoke) и то, что напечатает
  `python3 -I tools/test/which.py` (по `git diff`). Таблица «файлы -> проверки» и все команды - `docs/modules/TESTS.md`.
- Правки ядра/загрузки/точки сборки - эталон: `etalon.sh` старой и новой сборки + `etalon_cmp.py` (см. TESTS.md).
- Модули - обычные ES-модули: нужен чужой объект/функция - импорт (`npx eslint src` сразу покажет пропущенный).
  Импорт ESM только для чтения: переменную другого модуля меняют её сеттером `set_<имя>(v)` (VS, RAND, MAPID, FAC_*, ROOF_*, MENU_HERO, BOOT_ROOM).
- Исполняемый код верхнего уровня модуля - в его `init()`; `game/index.js` зовёт все `init()` в прежнем порядке. Новое объявление
  с вызовом/`new` - туда же (или лениво при первом использовании), а не в голое `var x = f()` вверху модуля.
- `RACE`/`Game` - объекты с методами; группы методов вынесены держателями (`RTRAF` поток, `RNET` сеть смены, `RPROPS` мелочи, `RHAZ`
  помехи полиции, `RCHASE`, `GRUN`, `GVS` - старые режимы): в объекте - ссылка `имя: ДЕРЖАТЕЛЬ.имя`, внутри метода `this` - прежний объект.
- Комментарий `//` посреди строки с кодом съедает остаток строки - вставлять `/* */` (уже ломало сборку).
- Быстродействие (этап 14, `docs/modules/perf.md`): кадр смены - `frameOnce` (render/frame.js) - матрицы сцены и карта теней ОДИН раз
  до всех проходов (двигать объекты между проходами кадра нельзя); пачки - render/batchcull.js; N8AO - `fastN8AO` (post.js). Расстояния -
  `hyp(a, b)` / `hyp3` из `src/core/fmath.js`, не `Math.hypot`. Процессор кадра мерить `tools/perf/jsprof.py` (видеокарта в песочнице программная).
- Тяжёлые проверки в песочнице (2 ядра, SwiftShader) - по одной за раз, не параллельно.

## Карта модулей игры (`game/src/game/`, точка сборки `index.js`; в скобках - описание `docs/modules/*.md` и проверки)

Ядро и загрузка (эталон целиком):
- `boot/pre.js` - до игры: правки шейдеров three, солнце, карта (`MAPID`, `SPB`), `QL.init`, `LOOK`, `PBR` (render)
- `state.js` - общее: renderer, scene, camera, материалы `mat/emis`, текстуры `canvasTex/textTex`, геометрия (RBox, CylG...), `clamp/rnd/pick/hap/$`, HDRI, perfMatFix/staticFreeze (render, perf)
- `core/race.js` - `RACE`: смена - подготовка (prepare/prepWorld/prepGpu), start, step, столкновения, урон, rules, end, итог, tick, placeModels, camera, hud
- `core/racectl.js` - звук машин в смене `RA`, `rSay`, отсчёт, raceSolo/raceCity, клавиши `RKEYS`
- `core/game.js` - `Game`: экраны, главный цикл, меню; задания раннера
- `boot/boot.js` - gpuSettle (прогрев), bootRace, облако `CLOUD`, afterBoot, меню, uiTick, пауза (perf, cloud; cloud.mjs, cloudsync.py)
- `play/race3.js` - смена в городе: модели, подготовка, надписи «где я», ввод, двери/угон, пешком, стрельба (старая), зоны, сеть смены (sbx.py)
- `render/frame.js` - кадр смены: race3Tick, race3Visual, фокус, камера, HUD (camera; cam.mjs, sbx.py)
- `ui/input.js` - клавиши, касания, кнопки; `ui/quality.js` - настройки качества, FPS, тест (ui; screens.py)

Мир (views.py sun/cross/street, profile.py):
- `world/rw.js` - `RW`: склейка, пачки `Batch`, сетка столкновений, стены `rwSeg`, видимость `rwLOS`, `CAMW`, старая карта (world)
- `world/rwgraph.js` - вода и земля (`rwGroundH`, `rwBaseY`, `rwInWater`), дорожный граф, светофоры, статичные пачки (world; street96.py)
- `world/rwbuild.js` - сборка Петербурга (`rwBuild`), парковки, разметка, «зебры», колея, отбойники (world)
- `world/rwextras.js` - старая карта, фонари и знаки, лужи, точки, мини-карта, мокрые места (world)
- `world/props.js` - деревья, трава, ломаемые мелочи и `RPROPS` (методы RACE), светофоры `tlightTick` (world)
- `world/facades.js` - палитра и материалы фасадов; `world/rwbridges.js` - разводные мосты (play; bridges.mjs)
- `world/traffic.js` - поток машин `RTRAF` (методы RACE: маршрут, возрождение, скорость) (world; street96.py, share99.py)
- `world/peds.js` - прохожие: тротуары, переходы, реакция (world; street96.py, ai102.py)

Песочница (sbx.py, arsenal.mjs; ai102.py):
- `sbx/core.js` - старт, ввод, кадр; `sbx/shoot.js` - стрельба, РПГ, паника, урон игроку; `sbx/foes.js` - враги; `sbx/bots.js` - боты-игроки;
  `sbx/hud.js` - HUD боя; `sbx/net.js` - сеть песочницы (sbx; sbxnet.py)
- `sbx/mil.js` + `sbx/milbots.js` - военная техника: места, вход/выход, шаг, урон и остов, боты-стрелки, камера и прицел (V), HUD, звук, сеть (mil; mil.mjs, mil12.py, mil.py, crew12.py, milview.py, milshots.py)
- `sbx/dance.js` - танцы (dance; dance.py)

Онлайн (netroom.mjs, netsign.mjs, netinterp.mjs, share99.py, sbxnet.py):
- `net/transport.js` - брокеры MQTT, `NET`, netSend/netRecv, подпись, возврат после перезапуска (net)
- `net/lobby.js` - комната, состав, хост, лобби, старт; `net/racenet.js` - `RNET` (методы RACE: 'rs', досчёт, onNet) (net)
- `net/coop.js` - «Город вместе»: машины и полиция друзей, события, отсидка; `net/share.js` - общий мир и пассажир (net; share99.py, crew12.py)

Машины, люди, картинка, звук, гараж:
- `vehicles/vcmodel.js` (склейка с цветами вершин), `vehicles/carmodel.js` (`CM`, makeCarModel, поток, отрыв деталей),
  `vehicles/cardamage.js` (вмятины, ремонт, `CarBatch`, `GlowBatch`) (vehicles; drive.mjs, cars.py, carfunc.py)
- `chars/peopleglue.js` - места людей `personSlot`, клипы прохожих, отрисовка толпы, игроки пешком, герой меню (chars; people.py, pose98.py)
- `render/toon.js` (litMat, paintMat), `render/sky.js` (небо, время суток), `render/rfx.js` (`RFx` - частицы), `render/weather.js` (погода, дождь, солнце) (render, look)
- `audio/snd.js` - `Snd`: музыка меню и звуки (синтез)
- `garage/glue.js` - шаверма, поребрик, машина Гегича из гаража (`raceGarage`), гараж, задания, сезон (play; garage.mjs, garage.py)
- `play/citycops.js` - клей с city.js: улица по точке, машины полиции, помехи `RHAZ` (play, mil; police.mjs, mil12.py)

Старые режимы - `oldmodes/` (из меню недоступны, включаются `RACE.noSbx` для старых тестов; гонять старые тесты только при их правке; oldmodes, play):
`runner*.js` (раннер: модели, кварталы, смерти, `GRUN`), `versus.js` (`GVS`), `extras.js` + `ults.js` + `chase.js` (старая погоня: Вася, бандиты,
ядерка, ульты, бот-водитель `RCHASE`), `street.js`, `stash.js`, `babushka.js`, `onb.js` (уличные гонщики, заначки, бабушка, онбординг), `rally.js`.

Библиотеки без зависимостей от игры (`game/src/`): `core/` (quality, prefs, cloud, assetlog), `render/` (post, ground, hdri, mirror, camera,
particles, nuke, skyline, neon, ornament, garage), `world/` (spb, landmarks, facadeKit, curbKit, trees, bridges), `vehicles/` (geo, models,
mats, specs, drive, mil, milmat, milphys), `chars/` (kit, hero, crowd, people, models, skin, arms, fphand, gunpose, guns3d, weapons, rifle, twist16, dqskin),
`play/` (orders, style, race, city, wanted, director, police, roadnet, garage, street, stash, babushka, season, rally, arsenal, foes, dances),
`net/` (interp, room, sign, wire), `audio/` (cars, guns, voices, dance, mil - звук техники), `ui/` (hud, notify, screens, profile, flavor, combat, dancewheel, modelstatus, ui.css).

Прочее: `pose.html` (game/pose.html, dev/pose.js) - стенд поз: автор ставит хват ползунками и присылает JSON для `W` в chars/gunpose.js; `next/` - сборка-превью; `index.html` + `assets/` + `people/` в корне - прод (его открывает бот); `classic/index.html` - исходная версия
одним файлом; `game/public/people/` - модели людей; `tools/` - тесты, замеры, ассеты, карта, перенос (`tools/modules/`); `docs/audit/` - замеры.

## Команды

```
cd game && npm ci && npx vite build          # сборка в ../next
sh tools/deploy.sh prod                       # выложить сборку в корень (прод)
sh tools/test/quick.sh                        # быстрые проверки после любой правки
python3 -I tools/test/which.py                # какие ещё проверки нужны по git diff
cd game && npx eslint src                     # пропущенные импорты (no-undef)
node tools/modules/split.mjs plan             # (история) как game.js разложен по модулям -> docs/modules/PLAN.md
```
Остальные команды (снимки, замеры, онлайн в двух браузерах, ассеты, карта OSM) - `docs/modules/TESTS.md`. Для тестов: `cd tools/test && npm ci`,
хром `/usr/bin/google-chrome`. Отладка: `index.html#debug` - FPS и `window.__G` (renderer, RACE, NET, QL...), `#q=low|medium|high|ultra`,
`#broker=ws://...`, `#room=ABCDE`, `#nohdr`, `#noao`, `#nomir`, `#map=old`; в `#debug`: `__G.Game.hold = true` - цикл стоит (кадры рисует тест),
`__G.RACE.dbgCam = [x, y, z, tx, ty, tz, fov]` - камера с точки.

## Правила

- Цель - КОМПЬЮТЕР (автор играет на ПК; телефон - только для проверки, решение автора, 9.4): на ПК по умолчанию «Ультра»
  (`detect`: `Q.desktop`, слабая Intel HD/UHD - «Высоко»), сторож FPS на ПК не опускает ниже «Высоко» и не помнит понижение
  между запусками. Графику для ПК не урезать ради телефона: телефонные пресеты (Низко/Средне/Высоко) остаются запасными.
  Бюджеты draw calls: Ультра (ПК) ≤ 800, Высоко ≤ 300, Низко ≤ 120. Каждое изменение графики - замер до/после.
- r187 считает draw calls вместе с проходом теней (r149 - без), сравнивать только одинаково снятые замеры.
  С этапа 2 в счётчик входят и проходы пост-обработки (~10-15 на Средне+): счётчик сбрасывает `renderFrame` раз в кадр.
- Данные карты - © участники OpenStreetMap (ODbL): подпись на загрузке и в настройках не убирать, `spb.json` - под ODbL.
  Google 3D Tiles, Яндекс и подобное не использовать (условия запрещают выгрузку). Масштаб карты - 1:1, не сжимать.
- Ассеты - только CC0 или свободные для коммерции, каждый записывать в `CREDITS.md`. Логотипов
  настоящих марок нет, российские машины строим сами.
- Онлайн: комнаты по 5-символьному коду, публичные MQTT-брокеры (4 шт.) + PeerJS + BroadcastChannel, своего сервера нет (решение автора).
  Не ломать совместимость сообщений без нужды: у друзей может быть открыта старая версия.
- Тексты для игрока - по-русски, внутри предложений дефис «-», а не длинное тире.
- Интерфейс рисуется в пикселях макета 956×440 и масштабируется через `--k` (в портрете - ширина 400).
  Отступы от выреза и кнопок Telegram - `--sl/--sr/--st/--sb`. Центр экрана в гонке - только для дороги.
- Надписи в гонке - только через `RACE.toast(text, color, kind)`: по умолчанию строка в ленте слева,
  `'b'` - штамп под табло (только важное, коротко), `'big'` - итог гонки. Крупный текст по центру не делаем.
