# Этап 13: опись game.js и модули

Сгенерировано `node tools/modules/split.mjs plan` по монолиту (коммит 67f4f32, 11055 строк, 1016 объявлений верхнего уровня) и карте `tools/modules/modules.json`.

## Как устроен перенос

- Функции переносятся как есть; в ESM объявления функций готовы до выполнения любого модуля, поэтому взаимные импорты безопасны.
- `var` с «чистым» значением (числа, строки, массивы и объекты из них, функции) остаются объявлением; остальное (new, вызовы, ссылки на другие переменные) - присваиванием в `init()` модуля. Точка сборки зовёт `init()` всех модулей строго в порядке строк исходного game.js - порядок выполнения прежний.
- Переменную, которую переприсваивает другой модуль, меняют через сеттер `set_<имя>(v)` (импорт ESM только для чтения): VS, RAND, FAC_RACE, ROOF_M, MAPID, FAC_SPB, ROOF_SPB, MENU_HERO, BOOT_ROOM.
- Большие объекты `RACE` и `Game`: группы методов переехали в объекты-держатели других модулей (RTRAF, RNET, RPROPS, RCHASE, RHAZ, GRUN, GVS), в `RACE`/`Game` на том же месте - ссылка `имя: ДЕРЖАТЕЛЬ.имя` (this внутри - прежний объект).
- Внешние модули (three, src/...) точка сборки подключает первыми в прежнем порядке.

## Модули

| модуль | что | строки game.js | строк | общие объекты | кто импортирует |
|---|---|---|---|---|---|
| `game/boot/pre.js` | до игры: правки шейдеров three, солнце, карта, пресет качества, LOOK | 16, 76-121 | 47 | QL, LOOK | state, facades, toon, sky, transport, lobby, game, rw, rwbuild, props, vcmodel, carmodel, cardamage, rfx, race, extras, quality, coop, babushka, boot, weather, rwbridges, glue, dance, mil |
| `game/audio/snd.js` | Snd - музыка меню и звуки (синтез) | 123-134, 275 | 157 | Snd, PREF | runnerdeaths, lobby, racenet, game, input, props, race, racectl, extras, race3, peds, ults, frame, citycops, coop, babushka, boot, rally, glue, core, shoot, dance, runner, versus, chase |
| `game/state.js` | общие объекты: рендер, сцена, камера, материалы, текстуры, помощники геометрии | 281-497, 2038-2066, 4624 | 220 | RACE, RW, QL, CM, PPL, PREF, renderer, scene, camera, LOOK | runnermodels, facades, runnercity, toon, sky, runnerdeaths, transport, lobby, racenet, game, input, rw, rwgraph, rwbuild, rwextras, props, vcmodel, carmodel, cardamage, rfx, race, traffic, racectl, extras, race3, peds, peopleglue, ults, frame, quality, citycops, coop, babushka, boot, weather, rwbridges, rally, glue, core, shoot, foes, bots, hud, net, share, dance, mil, milbots, runner, versus, chase |
| `game/oldmodes/runnermodels.js` | старый раннер: модели (Жига, БелАЗ, препятствия, арка, монеты), пул | 527-623, 709-828, 1104-1121 | 333 | scene | game, rw, rwextras, runner |
| `game/world/facades.js` | фасады: палитра, материалы фасадов | 835-888 | 62 |  | state, runnercity, sky, rw, rwbuild, glue |
| `game/oldmodes/runnercity.js` | старый раннер: кварталы, частицы, сетки | 895-896, 957-1058 | 172 | scene | sky, runnerdeaths, game, runner, versus |
| `game/render/toon.js` | материалы: litMat, paintMat, контур | 1068-1093 | 33 | QL | state, runnermodels, facades, runnercity, runnerdeaths, game, props, vcmodel, cardamage, extras |
| `game/render/sky.js` | небо и время суток | 1127-1148 | 46 | renderer, scene, LOOK | runnercity, game |
| `game/oldmodes/runnerdeaths.js` | старый раннер: надписи, смерти | 1172-1215 | 204 | Snd, scene | game, input, runner, versus |
| `game/net/transport.js` | онлайн: брокеры MQTT, отправка/приём, подпись, возврат после перезапуска | 1376-1640 | 266 | RACE, NET | state, lobby, racenet, game, input, rwbuild, race, traffic, racectl, extras, race3, peds, ults, frame, quality, citycops, coop, boot, glue, core, shoot, net, share, mil, milbots, runner, versus, chase |
| `game/net/lobby.js` | онлайн: комната, состав, хост, лобби | 1642-2048 | 407 | RACE, Game, NET, Snd, PROFILE | state, transport, racenet, input, race, racectl, extras, race3, quality, babushka, boot, core, shoot, share, mil, milbots, runner, versus, chase |
| `game/net/racenet.js` | сеть в смене: состояние 'rs', досчёт, боты, приём сообщений (методы RACE) | 5940-6051 | 123 | RACE, NET, Snd, RA | race |
| `game/core/game.js` | Game - экраны, главный цикл, меню; задания раннера | 2050-2070, 3108-3149 | 432 | RACE, Game, QL, Snd, renderer, scene, camera, LOOK | sky, runnerdeaths, lobby, input, race, racectl, boot, rally, glue, runner, versus |
| `game/ui/input.js` | управление: клавиши, касания, кнопки | 3152-3243 | 94 | RACE, Game, NET, Snd, PROFILE | transport, lobby, racectl |
| `game/world/rw.js` | мир RW: склейка геометрии, пачки, столкновения, видимость | 3249-3608 | 375 | RW, QL, renderer, LOOK | state, facades, rwgraph, rwbuild, rwextras, props, vcmodel, cardamage, race, traffic, extras, race3, peds, ults, frame, quality, citycops, coop, babushka, rwbridges, rally, glue, core, shoot, foes, bots, hud, share, mil, milbots, chase |
| `game/world/rwgraph.js` | мир: вода и земля, дорожный граф, светофоры, статичные пачки | 3620-3805 | 216 | RW | transport, racenet, rw, rwbuild, rwextras, props, carmodel, rfx, race, traffic, extras, race3, peds, peopleglue, ults, frame, citycops, coop, babushka, rally, glue, core, shoot, foes, bots, share, mil, milbots, chase |
| `game/world/rwbuild.js` | мир: сборка Петербурга, парковки, разметка, колея, отбойники | 3836-3944, 4048-4069, 4162-4198 | 390 | RW, QL, renderer, LOOK | race, glue |
| `game/world/rwextras.js` | мир: старая карта (порт, парк, окраины), фонари и знаки, лужи, точки, мини-карта, мокрые места | 4226-4459 | 254 | RW | rwbuild, props, race |
| `game/world/props.js` | деревья, трава, ломаемые мелочи | 416, 4484-4612, 6301-6373 | 234 | RW, QL, Snd, LOOK | state, runnercity, race, quality, babushka |
| `game/vehicles/vcmodel.js` | склейка моделей с цветами вершин, PBR из вершин | 4614-4777 | 174 | LOOK | racenet, rw, rwextras, props, carmodel, cardamage, race, racectl, extras, citycops, coop, babushka, glue, chase |
| `game/vehicles/carmodel.js` | машины: модели игрока, полиции, потока, отрыв деталей | 4793-4952 | 172 | CM, renderer, LOOK | state, cardamage, race, traffic, race3, peopleglue, coop, babushka, boot, glue, share, mil |
| `game/vehicles/cardamage.js` | повреждения машин, пачки потока CarBatch, ореолы GlowBatch | 4963-5191 | 243 | RW, CM, RA, LOOK | race, race3, coop, babushka, glue |
| `game/render/rfx.js` | частицы, следы, обломки (обёртка GpuFx) | 5206-5260 | 67 | QL, RFx | race |
| `game/core/race.js` | RACE - смена: подготовка, старт, кадр, конец | 5272 | 825 | RACE, Game, RW, NET, QL, PPL, Snd, RA, RFx, PREF, HUD, PROFILE, renderer, scene, LOOK | state, transport, lobby, racenet, game, input, racectl, extras, race3, quality, citycops, coop, babushka, boot, glue, core, dance, mil |
| `game/world/traffic.js` | поток машин: маршруты, возрождение у игрока, скорость (методы RACE) | 5511-5609 | 101 | RW | race |
| `game/core/racectl.js` | звук машин в смене, отсчёт, запуск режимов, клавиши | 6522, 6612-6680 | 172 | RACE, Game, NET, QL, Snd, RA, PREF | lobby, racenet, input, cardamage, race, extras, race3, peds, ults, citycops, coop, babushka, rwbridges, rally, glue, core, shoot, foes, share, mil |
| `game/oldmodes/extras.js` | старая погоня: Вася, бандиты, капсулы, задания, глюки | 6696-7122, 7184-7252 | 622 | RACE, RW, Snd, RA, PREF, PROFILE, LOOK | snd, racenet, race, racectl, race3, babushka, rally, glue |
| `game/play/race3.js` | смена в городе: модели, подготовка, ввод, двери, пешком, стрельба (старая) | 7317-7339, 7400-7640, 8019-8081 | 408 | RACE, RW, QL, Snd, RA | racenet, race, racectl, peds, ults, frame, citycops, coop, weather, rally, glue, core, shoot, foes, bots, mil |
| `game/world/peds.js` | прохожие: тротуары, переходы, реакция | 7648-7742 | 155 | RW, Snd | traffic, race3, ults, frame, glue, core, shoot, foes, share, dance, mil |
| `game/chars/peopleglue.js` | люди в игре: клипы прохожих, отрисовка толпы, игроки пешком, места водителей | 502-524, 7801-7896 | 134 | CM, PPL | state, runnermodels, game, carmodel, cardamage, race, extras, peds, frame, babushka, shoot, foes, net, share, dance |
| `game/oldmodes/ults.js` | старая погоня: ядерка, ульты | 7907-8012 | 112 | RW, Snd, RA | extras, race3, frame, glue, chase |
| `game/render/frame.js` | кадр смены: логика кадра, камера, HUD, фокус | 8097-8181 | 87 | RW, SBX, PPL, Snd, PREF, HUD | race |
| `game/ui/quality.js` | качество: настройки, FPS, тест | 8183-8285 | 104 | RACE, RW, QL, PREF, renderer, scene | game, input, race, boot, glue |
| `game/play/citycops.js` | клей с city.js: улицы, машины полиции | 5867-5925, 8288-8308 | 90 | RACE, RW, Snd, RA | transport, game, input, race, racectl, coop, babushka, boot, glue, shoot |
| `game/net/coop.js` | «Город вместе»: машины и полиция друзей, события, отсидка | 8323-8544, 8615-8691 | 393 | RACE, RW, COOP, QL, Snd, RA, PROFILE | lobby, racenet, rwbuild, race, extras, babushka, glue, shoot, foes, chase |
| `game/oldmodes/babushka.js` | бабушка с корюшкой | 8709-8878 | 210 | RACE, RW, QL, Snd, RA, HUD, PROFILE, renderer | race, peopleglue, coop, boot, glue |
| `game/boot/boot.js` | загрузка, прогрев видеокарты, облако, меню, пауза | 8915-9081 | 171 | RACE, Game, QL, PPL, Snd, PREF, PROFILE, scene, camera | game, race, racectl, peopleglue, quality, coop, rally, glue |
| `game/render/weather.js` | погода, небо в куб, дождь, солнце | 9089-9179 | 110 | QL, renderer, LOOK | race, quality, babushka |
| `game/world/rwbridges.js` | разводные мосты в игре | 9199-9266 | 78 | RW, QL, RA, PROFILE | race, race3 |
| `game/oldmodes/rally.js` | пакетное ралли | 9277-9336 | 63 | Game, RW, Snd, PROFILE | race, glue |
| `game/garage/glue.js` | онбординг, шаверма, машина Гегича из гаража, гараж | 9340-9502 | 169 | RACE, Game, RW, NET, SBX, DNC, QL, PPL, Snd, RA, PREF, HUD, PROFILE, renderer, LOOK | racenet, game, race, extras, race3, citycops, rally |
| `game/sbx/core.js` | песочница: старт, ввод, кадр | 9515-9643 | 162 | RACE, SBX, DNC, PPL, Snd | input, race, race3, frame, glue, shoot, foes, bots, hud, net, share, dance, mil |
| `game/sbx/shoot.js` | песочница: стрельба, РПГ, паника, урон игроку | 9670-9954 | 300 | RW, SBX, Snd, RA, PROFILE | race3, peds, glue, core, foes, bots, hud, net, mil, milbots |
| `game/sbx/foes.js` | песочница: враги | 9970-10089 | 129 | SBX, QL, RA | peopleglue, glue, core, bots |
| `game/sbx/bots.js` | песочница: боты-игроки | 10099-10118 | 87 | SBX, QL, PPL | core, shoot, foes, mil |
| `game/sbx/hud.js` | песочница: HUD боя | 10186-10224 | 46 | SBX | race |
| `game/sbx/net.js` | песочница: сеть | 10232-10316 | 91 | NET | racenet, race3, peopleglue, core |
| `game/net/share.js` | общий мир онлайн и пассажир | 10329-10471 | 161 | RW, NET, SHARE, SBX, RA | racenet, race, traffic, race3, peds, peopleglue, glue |
| `game/sbx/dance.js` | танцы | 10485-10572 | 94 | RACE, DNC, Snd | race3, peds, peopleglue, glue, core, shoot, bots, mil |
| `game/sbx/mil.js` | военная техника | 10584-10897 | 329 | RACE, RW, SBX, CM, RA | race, traffic, race3, babushka, glue, core, shoot, foes, milbots |
| `game/sbx/milbots.js` | техника: боты-стрелки, кадр, HUD, камера, звук, сеть | 10906-11047 | 148 |  | racectl, extras, frame, core, shoot, bots, net, mil |
| `game/oldmodes/runner.js` | старый раннер: методы Game (бег, прыжки, препятствия, смерть, HUD) | 2134-2445, 2947-2998, 3076-3085 | 490 | Snd, camera | game |
| `game/oldmodes/versus.js` | старый раннер онлайн «Гегич против охраны»: методы Game | 2715-2932 | 233 | Game, NET, Snd | game |
| `game/oldmodes/chase.js` | старая погоня: бот-водитель и способности (методы RACE) | 5796-5844 | 71 | RW, Snd | race |

## Методы, вынесенные из объектов

- `RACE` -> `RTRAF` в `game/world/traffic.js`: buildTraffic, trafRoute, trafRespawn, tSample, updTraffic, trafWant, trafficHit
- `RACE` -> `RNET` в `game/net/racenet.js`: netKey, sendDue, netGd, send, sendBots, netGdOf, botContact, onNet, netFollow
- `RACE` -> `RPROPS` в `game/world/props.js`: buildProps, lampLight, resetProps, propMat, propHit, propTry, knock, updProps
- `RACE` -> `RCHASE` в `game/oldmodes/chase.js`: nearNode, nodePos, bfs, aiInput, ability
- `RACE` -> `RHAZ` в `game/play/citycops.js`: blockSpot, addHaz, updHaz, hazHit
- `Game` -> `GRUN` в `game/oldmodes/runner.js`: clearItems, startGame, showHint, move, doJump, jump, down, useCar, enemyKind, announce, add, dropMesh, makeEnemy, makeBelaz, pickPower, placePickups, coinTrail, spawnSegment, spawnTrains, spawnRow, grant, collect, smashing, knock, hit, toRoof, stumble, die, finishDeath, revive, savePysh, surf, place, checkMissions, animDeath, animPlayer, bubbleAt, updHud
- `Game` -> `GVS` в `game/oldmodes/versus.js`: startVersus, vsGap, vsAbilityDefs, vsAbility, vsHitConfirm, vsNets, vsChallenges, vsChScore, vsResolveChallenge, vsTick, vsEnd, vsShowResult, animRemoteGuard, animLocalGuard, poseGuard, animRemoteGegich, animGuard

## Что не разделено и почему

- `RACE` (core/race.js) и `Game` (core/game.js) - объектные литералы: остаток методов связан общим `this` и порядком свойств, дальнейшее деление - уже переписывание, а не перенос.
- Поток машин (`world/traffic.js`) - методы RACE (вызываются как `this.trafRoute(...)`), вынесены держателем `RTRAF`.
- Старые режимы (`oldmodes/`): раннер, «Гегич против охраны», погоня с Васей и ульты, ралли, уличные гонщики, заначки, бабушка - из меню недоступны (включаются флагом `RACE.noSbx` для старых тестов), код сохранён.
