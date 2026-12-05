# Проверки: какие гонять после какой правки

Этап 13. Всегда после правки - быстрый набор `sh tools/test/quick.sh` (~2-3 минуты: сборка, ESLint `no-undef`, все node-проверки, smoke).
Что ещё нужно для изменённых файлов, печатает `python3 -I tools/test/which.py` (по `git diff`, или список файлов, или ветка/коммит).
Таблица ниже - та же, что `MAP` в which.py (менять вместе).

Эталон «ничего не сломалось» (для правок ядра, загрузки, точки сборки): `sh tools/test/etalon.sh <старая сборка> /tmp/et_base`, `sh tools/test/etalon.sh next/index.html /tmp/et_new`, `python3 -I tools/test/etalon_cmp.py /tmp/et_base /tmp/et_new` - views (sun, cross, street), mil12, sbx, share99, crew12, ai102, profile (~40 минут). Старая сборка - копия прода внутри репозитория (например `cp -r next .base12` до правки; папку - в `.git/info/exclude`). Числа вызовов и снимки скачут от случайного (поток, прохожие, боты) - смотреть на проверки ok/false и на повторяемые расхождения (перезапустить обе стороны).

| файлы | проверки |
|---|---|
| `game/src/game/sbx/mil.js`<br>`game/src/game/sbx/milbots.js`<br>`game/src/vehicles/mil.js`<br>`game/src/vehicles/milmat.js`<br>`game/src/vehicles/milphys.js`<br>`game/src/audio/mil.js` | `node tools/test/mil.mjs`<br>`python3 -I tools/test/mil12.py next/index.html /tmp/m12 high`<br>`python3 -I tools/test/mil.py next/index.html /tmp/mil high`<br>`python3 -I tools/test/crew12.py next/index.html /tmp/crew low`<br>`python3 -I tools/test/milshots.py next/index.html /tmp/ms ultra tank,heli,plane ride` |
| `game/src/game/sbx/dance.js`<br>`game/src/play/dances.js`<br>`game/src/audio/dance.js`<br>`game/src/ui/dancewheel.js` | `python3 -I tools/test/dance.py next/index.html /tmp/dt high` |
| `game/src/game/net/share.js` | `python3 -I tools/test/share99.py next/index.html /tmp/share low`<br>`python3 -I tools/test/crew12.py next/index.html /tmp/crew low` |
| `game/src/game/sbx/net.js` | `python3 -I tools/test/sbxnet.py next/index.html /tmp/sbxnet low`<br>`python3 -I tools/test/share99.py next/index.html /tmp/share low` |
| `game/src/game/sbx/*.js`<br>`game/src/play/arsenal.js`<br>`game/src/ui/combat.js`<br>`game/src/audio/guns.js`<br>`game/src/chars/weapons.js`<br>`game/src/chars/arms.js` | `node tools/test/arsenal.mjs`<br>`python3 -I tools/test/sbx.py next/index.html /tmp/sbx high` |
| `game/src/game/sbx/foes.js`<br>`game/src/game/sbx/shoot.js`<br>`game/src/play/foes.js` | `python3 -I tools/test/ai102.py next/index.html /tmp/ai high` |
| `game/src/game/net/*.js`<br>`game/src/net/*.js` | `node tools/test/netroom.mjs`<br>`node tools/test/netsign.mjs`<br>`node tools/test/netinterp.mjs`<br>`python3 -I tools/test/share99.py next/index.html /tmp/share low`<br>`python3 -I tools/test/sbxnet.py next/index.html /tmp/sbxnet low`<br>`python3 -I tools/test/netroom.py index.html next/index.html /tmp/nr lobby,keys,forge,reload` |
| `game/src/game/play/citycops.js`<br>`game/src/play/city.js`<br>`game/src/play/police.js`<br>`game/src/play/wanted.js`<br>`game/src/play/director.js`<br>`game/src/play/roadnet.js` | `node tools/test/police.mjs`<br>`python3 -I tools/test/mil12.py next/index.html /tmp/m12 high`<br>`python3 -I tools/test/ai102.py next/index.html /tmp/ai high` |
| `game/src/game/world/traffic.js`<br>`game/src/game/world/peds.js`<br>`game/src/game/world/rwgraph.js` | `python3 -I tools/test/street96.py next/index.html /tmp/s96 high`<br>`python3 -I tools/test/share99.py next/index.html /tmp/share low` |
| `game/src/game/world/*.js`<br>`game/src/world/*.js`<br>`game/src/render/*.js`<br>`game/src/game/render/*.js`<br>`game/src/game/state.js`<br>`game/src/game/boot/pre.js` | `python3 -I tools/test/views.py next/index.html /tmp/v high sun`<br>`python3 -I tools/test/views.py next/index.html /tmp/v high cross`<br>`python3 -I tools/test/views.py next/index.html /tmp/v high street`<br>`python3 -I tools/perf/profile.py next/index.html /tmp/pf high` |
| `game/src/game/world/rwbridges.js`<br>`game/src/world/bridges.js` | `node tools/test/bridges.mjs` |
| `game/src/game/vehicles/*.js`<br>`game/src/vehicles/*.js`<br>`game/src/audio/cars.js` | `node tools/test/drive.mjs`<br>`python3 -I tools/test/cars.py next/index.html /tmp/cars high`<br>`python3 -I tools/test/carfunc.py next/index.html high` |
| `game/src/game/chars/*.js`<br>`game/src/chars/*.js` | `python3 -I tools/test/people.py next/index.html /tmp/people high`<br>`python3 -I tools/test/pose98.py next/index.html /tmp/p98 high`<br>`python3 -I tools/test/grip.py next/index.html /tmp/grip` |
| `game/src/render/camera.js`<br>`game/src/game/render/frame.js` | `node tools/test/cam.mjs`<br>`python3 -I tools/test/sbx.py next/index.html /tmp/sbx high` |
| `game/src/game/garage/*.js`<br>`game/src/play/garage.js`<br>`game/src/render/garage.js` | `node tools/test/garage.mjs`<br>`python3 -I tools/test/garage.py next/index.html /tmp/gar high` |
| `game/src/game/ui/*.js`<br>`game/src/ui/*.js`<br>`game/src/ui/*.css`<br>`game/index.html` | `python3 -I tools/test/screens.py next/index.html /tmp/screens` |
| `game/src/core/cloud.js`<br>`game/src/game/boot/boot.js` | `node tools/test/cloud.mjs`<br>`python3 -I tools/test/cloudsync.py next/index.html /tmp/cloud` |
| `game/src/game/oldmodes/*.js`<br>`game/src/play/street.js`<br>`game/src/play/stash.js`<br>`game/src/play/babushka.js`<br>`game/src/play/rally.js`<br>`game/src/play/orders.js`<br>`game/src/play/style.js`<br>`game/src/play/race.js` | `node tools/test/play.mjs`<br>`node tools/test/street.mjs`<br>`node tools/test/stash.mjs`<br>`node tools/test/babushka.mjs`<br>`node tools/test/rally.mjs`<br>`python3 -I tools/test/city.py next/index.html /tmp/city high`<br>`python3 -I tools/test/orders.py next/index.html /tmp/orders high  # старые`<br>`python3 -I tools/test/street.py next/index.html /tmp/street high  # старые`<br>`python3 -I tools/test/babushka.py next/index.html /tmp/bq high  # старые` |
| `game/src/game/core/*.js`<br>`game/src/game/boot/*.js`<br>`game/src/game/index.js`<br>`game/src/main.js`<br>`game/vite.config.js`<br>`game/package.json` | `sh tools/test/etalon.sh next/index.html /tmp/et_new && python3 -I tools/test/etalon_cmp.py /tmp/et_base /tmp/et_new  # эталон - сборка прода в .base*/` |

Старые режимы (`oldmodes/`, флаг `RACE.noSbx`): их браузерные тесты (city.py, orders.py, street.py, babushka.py, stash.py, rally, onb в spb54.py, online.py, coop.py, cine.py, botrun.py) - «старые», гонять только при правке oldmodes; часть из них устарела ещё с этапа 8 (например, city.py падает на `me.M.paint` - и в проде 12 так же).

## Все команды (перенесено из CLAUDE.md)


```
cd game && npm ci && npx vite build          # сборка в ../next
sh tools/deploy.sh prod                       # выложить сборку в корень (прод)
python3 -I tools/test/smoke.py next/index.html /tmp/smoke          # грузится, гонка стартует, без ошибок
python3 -I tools/test/online.py next/index.html /tmp/online        # 2 браузера через локальный MQTT
python3 -I tools/test/screens.py next/index.html /tmp/screens      # скриншоты всех экранов
python3 -I tools/perf/measure.py next/index.html docs/audit/<дата>-<название> 12345 q=high   # 'q=high&city=5' - «Свободный город», 5 звёзд
python3 -I tools/test/look.py next/index.html /tmp/look high       # картинка: меню + ракурсы гонки (Невский, Казанский, Зингер, Спас, Дворцовая, арка, мечеть, Марсово поле, Нева, сверху, неон, даль на север, Исаакий)
python3 -I tools/map/osm_spb.py fetch /tmp/spb && python3 -I tools/map/osm_spb.py build /tmp/spb game/src/assets/map/spb.json  # обновить карту из OSM (fetch /tmp/spb m - только памятники)
python3 -I tools/perf/gpucost.py index.html high && python3 -I tools/perf/gpucost.py next/index.html high  # цена кадра: прод против новой
python3 -I tools/test/webkit.py next/index.html /tmp/wk high   # движок Safari/iPhone (один раз: python3 -m playwright install webkit)
python3 -I tools/test/cars.py next/index.html /tmp/cars high   # машины: Жига, патрульные, трафик, парковка, гараж (скриншоты)
python3 -I tools/test/carfunc.py next/index.html high          # машины: урон и отрыв деталей, угон автобуса/КамАЗа/спорткара, обгорание
node tools/test/drive.mjs                                       # физика без браузера: разгон, радиусы, занос, ручник, змейка, крен (все машины)
python3 -I tools/test/drift.py next/index.html /tmp/drift high  # физика в игре: управление (Shift, пробел, телефон) + скриншоты заноса, крена, бордюра, прыжка
python3 -I tools/test/botrun.py index.html next/index.html 90 3 # боты за рулём: прод против новой (пакеты, скорость, удары, «застрял»)
python3 -I tools/test/sound.py /tmp/sound [webkit]              # звук без колонок: рендер сцен (game/dev/soundtest.js), WAV + спектрограммы, Доплер, панорама
python3 -I tools/test/soundgame.py next/index.html high         # звук в игре: голоса, стартер, газ, ручник, сирена, музыка тише рядом с полицией
python3 -I tools/test/chars.py /tmp/chars ['ids=gegich&anim=walk&speed=1.4']  # витрина персонажей (dev-сервер Vite): наряды, позы, толпа
python3 -I tools/test/people.py next/index.html /tmp/people high [webkit] [сцены]  # люди в игре: выход/посадка, ходьба, стрельба, падение, прохожие, бандит, Вася, меню
node tools/test/cam.mjs                                         # кино-камера без браузера: стрела у стен и за углом, тряска, замедление, ракурсы, облёт
python3 -I tools/test/cine.py next/index.html /tmp/cine high [webkit]  # кино-камера в игре: стена, прыжки (ракурсы, замедление), таран, ядерка, облёт, пешком
python3 -I tools/test/fx.py next/index.html /tmp/fx high [webkit] [сцены]  # эффекты: взрыв по кадрам, удар, дым шин, пыль, всплеск, гильзы, пожар, пар, ядерка по секундам
node tools/test/play.mjs                                         # геймплей без браузера: заказы (адреса, лимиты, оплата, условия), шкала стиля
node tools/test/police.mjs                                       # розыск и полиция без браузера: поле Дейкстры, прогноз, звёзды, режиссёр, вождение (кривые улицы, физика машин)
node tools/test/garage.mjs                                       # гараж без браузера: цены, покупка, прокачка и характеристики, вид, упаковка для сети
python3 -I tools/test/garage.py next/index.html /tmp/gar high [webkit] [calls] [port]  # гараж в игре: вызовы фона, покупка, прокачка, вид, образ, смена на Газели (2 заказа)
node tools/test/bridges.mjs && node tools/test/rally.mjs         # разводные мосты и ралли без браузера
python3 -I tools/test/rework55.py next/index.html /tmp/r55 [webkit]  # 5.5: кнопки на телефоне, ВЫЙТИ/ОГОНЬ по ситуации, патроны из ящиков, репутация
python3 -I tools/test/spb54.py next/index.html /tmp/s54 high [webkit] [weather,shawa,door,bridge,rally,onb,voices]  # 5.4 в игре; voices пишет docs/voices.md (voiceplay - см. «голоса друзей»)
node tools/test/netinterp.mjs                                    # онлайн без браузера: чужие машины на модели сети (хорошая, мобильная, плохая, удары, тормозящий телефон) - было/стало
python3 -I tools/test/netsmooth.py index.html next/index.html /tmp/ns [80 40 0.02 300]  # онлайн при плохой сети в двух браузерах: прод против новой, обрыв и «тихая смерть» соединения
node tools/test/netroom.mjs                                      # 6.2 без браузера: коды брокеров, выбор 2 брокеров, выборы хоста и спор хостов, досчёт отправителя = досчёт друга
node tools/test/cloud.mjs && python3 -I tools/test/cloudsync.py next/index.html /tmp/cloud  # 7.1: облако Telegram - модель и два «устройства» в браузерах
node tools/test/street.mjs && python3 -I tools/test/street.py next/index.html /tmp/street high [webkit] [offer,false,lose,bot,ideal,stuck,wreck,pursuit,ram,results]  # 7.2: уличные гонщики
node tools/test/stash.mjs && python3 -I tools/test/stash.py next/index.html /tmp/stash high [webkit]  # 7.4: заначки - места, находка, подсказка, после перезапуска, итог смены
node tools/test/babushka.mjs && python3 -I tools/test/babushka.py next/index.html /tmp/bq high [webkit] [spots,offer,rude,carry,fresh,late,cops,ideal,results]  # 7.5: бабушка с корюшкой
node tools/test/season.mjs && python3 -I tools/test/season.py next/index.html /tmp/season high [webkit]  # 7.6: сезоны - календарь, ступени, награды; меню, экран, итог, гараж, новый сезон
python3 -I tools/test/views.py next/index.html /tmp/v high gostiny [webkit]  # снимки с заданных точек + вызовы отрисовки (наборы VIEWS в скрипте; 7.9 - Гостиный двор)
python3 -I tools/test/arch.py next/index.html /tmp/arch high [webkit]  # 7.7: проезд под аркой Главного штаба (бот-водитель по точкам), растр, скриншоты
node tools/test/netsign.mjs                                      # 6.3 без браузера: SHA-256/HMAC против node:crypto, подпись JSON и двоичного, раздача ключа (ECDH), двоичное = JSON
python3 -I tools/test/netroom.py index.html next/index.html /tmp/nr [traffic,host,back,lobby,arrest,mixed,keys,forge,reload,bots,webkit]  # в браузерах: трафик прод/новая, хост ушёл, хост пропал и вернулся, лобби, задержание, старая+новая, ключ комнаты, подделки, перезапуск страницы, боты, Safari
                                                                 # прод для сравнения - копия прошлой сборки внутри репозитория (папка не коммитится, .git/info/exclude), например .prod62/index.html
python3 -I tools/test/tracerec.py next/index.html /tmp/trace.json 4 320 [slalom|calm] && node tools/test/nettrace.mjs /tmp/trace.json  # отправка «по досчёту» против «15 в секунду» на путях из игры (подходит и json от netsmooth.py)
python3 -I tools/test/city.py next/index.html /tmp/city high [webkit]  # «Свободный город»: патруль, погоня 1/3/5 звёзд, ПИТ, уход, мойка, арест, сдать смену, вызовы отрисовки
python3 -I tools/test/orders.py next/index.html /tmp/orders high [webkit]  # заказы и стиль в игре: бот развозит, карточки условий, впритирку, между патрульными, хрупкое, итог
python3 -I tools/test/coop.py next/index.html /tmp/coop low [webkit] [old=index.html]  # 7.20: «Город вместе» - два браузера: лобби, свои машины, звёзды и полиция друга, отсидка, сдача смены, новая смена
node tools/test/arsenal.mjs                                       # 8: арсенал и ИИ врагов без браузера
python3 -I tools/test/sbx.py next/index.html /tmp/sbx high [webkit] [nobots] [move,weapons,melee,fps,aim,rpg,ai,death,car]  # 8: песочница в игре
python3 -I tools/test/sbxnet.py next/index.html /tmp/sbxnet low [old=index.html] [webkit]  # 8: песочница онлайн в двух браузерах
python3 -I tools/test/pose98.py next/index.html /tmp/p98 high [drivers,poses]  # 9.8б: позы героя с оружием, водители в машинах
python3 -I tools/test/grip.py next/index.html /tmp/grip  # 15.9: хват «наготове» - числа (локти, левая на support_L, пересечения, ствол в ногу) и снимки с 4 сторон
python3 -I tools/test/share99.py next/index.html /tmp/share low  # 9.9: общий мир онлайн (машины, прохожие) и пассажир в машине друга
python3 -I tools/test/dance.py next/index.html /tmp/dt high  # 10.1: танцы - колесо, клипы, песня, зрители, боты, отмена
node tools/test/mil.mjs && python3 -I tools/test/mil.py next/index.html /tmp/mil high  # 10.3-10.4: танк, вертолёт, самолёт - физика, места, езда/полёт, оружие, урон, авария
python3 -I tools/test/mil12.py next/index.html /tmp/m12 high  # 12: места техники, столкновения, места стрелков, боты-стрелки, розыск, без задержаний
python3 -I tools/test/crew12.py next/index.html /tmp/crew low  # 12: друг - стрелок в твоём танке/вертолёте (два браузера)
python3 -I tools/test/ai102.py next/index.html /tmp/ai high  # 10.2: банда не нападает с порога, гоп-стоп, предупреждения, банда в бой, арест при 1 звезде, полиция против банды, прохожие
python3 -I tools/test/street96.py next/index.html /tmp/s96 high [shots]  # 9.6: «зебры», машины по своим полосам, прохожие по тротуарам и на зелёный
python3 -I tools/perf/profile.py next/index.html /tmp/pf high [foot,fight,car,chase,tank,heli,plane,firsts] [prof] [cpu=4]  # 11: профиль кадра, фризы, мусор, видеопамять
python3 -I tools/perf/restart.py next/index.html high 5 /tmp/r.json   # 11: память и шейдеры после 5 смен подряд
python3 -I tools/perf/netprof.py next/index.html /tmp/net.json low     # 11: онлайн вдвоём - кадр и разбор сообщений
python3 -I tools/perf/startprof.py /tmp/nm/index.html high            # 11: что делает главный поток от ИГРАТЬ до первого кадра (сборка --minify false)
python3 -I tools/perf/table.py <папка было> <папка стало>              # 11: таблица было/стало по json profile.py
VIEWS_VP=640x300x1 VTIMEOUT=900 python3 -I tools/test/views.py next/index.html /tmp/v ultra sun  # Ультра в эмуляции - мелко и с долгим ожиданием
sh tools/assets/chars/fetch.sh /tmp/chars_src && python3 -I tools/assets/chars/build.py /tmp/chars_src game/src/assets/chars  # скелет и клипы UAL (kit.bin)
python3 -I tools/assets/people/rocketbox.py /tmp/rbsrc game/public/people/v2 [gegich,cop]  # люди Rocketbox -> .glb (нужен /tmp/bpyenv с bpy)
/tmp/bpyenv/bin/python tools/assets/people/hands_bpy.py <right.glb> /tmp/h2.glb 2 && npx gltfpack -i /tmp/h2.glb -o game/src/assets/chars/hand_r.glb -cc -kn -vpf  # кисть 1-го лица
python3 -I tools/assets/foliage2.py <папка Leaf001_1K-PNG> game/src/assets/tex   # атлас веточек и травы (ambientCG Leaf001)
```
Для тестов: `cd tools/test && npm ci` (локальный брокер aedes). Хром: `/usr/bin/google-chrome`. WebKit ставится
`python3 -m playwright install webkit` (в песочнице без переменной PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD, качается с CDN Playwright).

Отладка в браузере: `index.html#debug` - FPS на экране и `window.__G` (renderer, RACE, NET, QL...);
`#q=low|medium|high|ultra` - зафиксировать пресет; `#broker=ws://...` - свой MQTT-брокер;
`#room=ABCDE` (или `startapp=ABCDE` в ссылке на бота) - сразу войти в комнату.
`#nohdr` - конвейер без float-буферов (как на старых Android), `#noao` - без затенения N8AO, `#map=old` - старая карта. В `#debug`: `__G.Game.hold = true` останавливает
цикл (кадры рисует тест), `__G.RACE.dbgCam = [x, y, z, tx, ty, tz, fov]` - камера с заданной точки.
