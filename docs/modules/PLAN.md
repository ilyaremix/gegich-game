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
| `game/boot/pre.js` | до игры: правки шейдеров three, солнце, карта, пресет качества, LOOK | 16, 76-121 | 47 | QL, LOOK | state, world_facades, render_toon, render_sky, net_transport, net_lobby, core_game, world_rw, world_rwbuild, world_props, vehicles_vcmodel, vehicles_carmodel, vehicles_cardamage, render_rfx, core_race, oldmodes_extras, ui_quality, oldmodes_stash, boot_boot, render_weather, world_rwbridges, garage_glue, sbx_dance, sbx_mil |
| `game/audio/snd.js` | Snd - музыка меню и звуки (синтез) | 123-134, 275 | 157 | Snd, PREF | oldmodes_runnerdeaths, net_lobby, net_racenet, core_game, ui_input, world_props, core_race, core_racectl, oldmodes_extras, play_race3, world_peds, oldmodes_ults, render_frame, play_citycops, net_coop, oldmodes_street, oldmodes_stash, oldmodes_babushka, boot_boot, oldmodes_rally, garage_glue, sbx_core, sbx_shoot, sbx_dance, oldmodes_runner, oldmodes_versus, oldmodes_chase |
| `game/state.js` | общие объекты: рендер, сцена, камера, материалы, текстуры, помощники геометрии | 281-497, 2038-2066, 4624 | 220 | RACE, RW, QL, CM, PPL, PREF, renderer, scene, camera, LOOK | oldmodes_runnermodels, world_facades, oldmodes_runnercity, render_toon, render_sky, oldmodes_runnerdeaths, net_transport, net_lobby, net_racenet, core_game, ui_input, world_rw, world_rwgraph, world_rwbuild, world_rwextras, world_props, vehicles_vcmodel, vehicles_carmodel, vehicles_cardamage, render_rfx, core_race, world_traffic, core_racectl, oldmodes_extras, play_race3, world_peds, chars_peopleglue, oldmodes_ults, render_frame, ui_quality, play_citycops, net_coop, oldmodes_street, oldmodes_stash, oldmodes_babushka, boot_boot, render_weather, world_rwbridges, oldmodes_rally, oldmodes_onb, garage_glue, sbx_core, sbx_shoot, sbx_foes, sbx_bots, sbx_hud, sbx_net, net_share, sbx_dance, sbx_mil, sbx_milbots, oldmodes_runner, oldmodes_versus, oldmodes_chase |
| `game/oldmodes/runnermodels.js` | старый раннер: модели (Жига, БелАЗ, препятствия, арка, монеты), пул | 527-623, 709-828, 1104-1121 | 333 | scene | core_game, world_rw, world_rwextras, oldmodes_runner |
| `game/world/facades.js` | фасады: палитра, материалы фасадов | 835-888 | 62 |  | state, oldmodes_runnercity, render_sky, world_rw, world_rwbuild, garage_glue |
| `game/oldmodes/runnercity.js` | старый раннер: кварталы, частицы, сетки | 895-896, 957-1058 | 172 | scene | render_sky, oldmodes_runnerdeaths, core_game, oldmodes_runner, oldmodes_versus |
| `game/render/toon.js` | материалы: litMat, paintMat, контур | 1068-1093 | 33 | QL | state, oldmodes_runnermodels, world_facades, oldmodes_runnercity, oldmodes_runnerdeaths, core_game, world_props, vehicles_vcmodel, vehicles_cardamage, oldmodes_extras |
| `game/render/sky.js` | небо и время суток | 1127-1148 | 46 | renderer, scene, LOOK | oldmodes_runnercity, core_game |
| `game/oldmodes/runnerdeaths.js` | старый раннер: надписи, смерти | 1172-1215 | 204 | Snd, scene | core_game, ui_input, oldmodes_runner, oldmodes_versus |
| `game/net/transport.js` | онлайн: брокеры MQTT, отправка/приём, подпись, возврат после перезапуска | 1376-1640 | 266 | RACE, NET | state, net_lobby, net_racenet, core_game, ui_input, world_rwbuild, core_race, world_traffic, core_racectl, oldmodes_extras, play_race3, world_peds, oldmodes_ults, render_frame, ui_quality, play_citycops, net_coop, boot_boot, garage_glue, sbx_core, sbx_shoot, sbx_net, net_share, sbx_mil, sbx_milbots, oldmodes_runner, oldmodes_versus, oldmodes_chase |
| `game/net/lobby.js` | онлайн: комната, состав, хост, лобби | 1642-2048 | 407 | RACE, Game, NET, Snd, PROFILE | state, net_transport, net_racenet, ui_input, core_race, core_racectl, oldmodes_extras, play_race3, ui_quality, boot_boot, sbx_core, sbx_shoot, net_share, sbx_mil, sbx_milbots, oldmodes_runner, oldmodes_versus, oldmodes_chase |
| `game/net/racenet.js` | сеть в смене: состояние 'rs', досчёт, боты, приём сообщений (методы RACE) | 5940-6051 | 123 | RACE, NET, Snd, RA | core_race |
| `game/core/game.js` | Game - экраны, главный цикл, меню; задания раннера | 2050-2070, 3108-3149 | 432 | RACE, Game, QL, Snd, renderer, scene, camera, LOOK | render_sky, oldmodes_runnerdeaths, net_lobby, ui_input, core_race, core_racectl, boot_boot, oldmodes_rally, garage_glue, oldmodes_runner, oldmodes_versus |
| `game/ui/input.js` | управление: клавиши, касания, кнопки | 3152-3243 | 94 | RACE, Game, NET, Snd, PROFILE | net_transport, net_lobby, core_racectl |
| `game/world/rw.js` | мир RW: склейка геометрии, пачки, столкновения, видимость | 3249-3608 | 375 | RW, QL, renderer, LOOK | state, world_facades, world_rwgraph, world_rwbuild, world_rwextras, world_props, vehicles_vcmodel, vehicles_cardamage, core_race, world_traffic, oldmodes_extras, play_race3, world_peds, oldmodes_ults, render_frame, ui_quality, play_citycops, net_coop, oldmodes_street, oldmodes_stash, oldmodes_babushka, boot_boot, world_rwbridges, oldmodes_rally, garage_glue, sbx_core, sbx_shoot, sbx_foes, sbx_bots, sbx_hud, net_share, sbx_mil, sbx_milbots, oldmodes_chase |
| `game/world/rwgraph.js` | мир: вода и земля, дорожный граф, светофоры, статичные пачки | 3620-3805 | 216 | RW | net_transport, net_racenet, world_rw, world_rwbuild, world_rwextras, world_props, vehicles_carmodel, render_rfx, core_race, world_traffic, oldmodes_extras, play_race3, world_peds, chars_peopleglue, oldmodes_ults, render_frame, play_citycops, net_coop, oldmodes_street, oldmodes_stash, oldmodes_babushka, boot_boot, oldmodes_rally, garage_glue, sbx_core, sbx_shoot, sbx_foes, sbx_bots, net_share, sbx_mil, sbx_milbots, oldmodes_chase |
| `game/world/rwbuild.js` | мир: сборка Петербурга, парковки, разметка, колея, отбойники | 3836-3944, 4048-4069, 4162-4198 | 390 | RW, QL, renderer, LOOK | core_race, garage_glue |
| `game/world/rwextras.js` | мир: старая карта (порт, парк, окраины), фонари и знаки, лужи, точки, мини-карта, мокрые места | 4226-4459 | 254 | RW | world_rwbuild, world_props, core_race |
| `game/world/props.js` | деревья, трава, ломаемые мелочи | 416, 4484-4612, 6301-6373 | 234 | RW, QL, Snd, LOOK | state, oldmodes_runnercity, core_race, ui_quality, boot_boot |
| `game/vehicles/vcmodel.js` | склейка моделей с цветами вершин, PBR из вершин | 4614-4777 | 174 | LOOK | net_racenet, world_rw, world_rwextras, world_props, vehicles_carmodel, vehicles_cardamage, core_race, core_racectl, oldmodes_extras, play_citycops, net_coop, boot_boot, garage_glue, oldmodes_chase |
| `game/vehicles/carmodel.js` | машины: модели игрока, полиции, потока, отрыв деталей | 4793-4952 | 172 | CM, renderer, LOOK | state, vehicles_cardamage, core_race, world_traffic, play_race3, chars_peopleglue, net_coop, oldmodes_street, oldmodes_babushka, boot_boot, garage_glue, net_share, sbx_mil |
| `game/vehicles/cardamage.js` | повреждения машин, пачки потока CarBatch, ореолы GlowBatch | 4963-5191, 8849 | 249 | RW, CM, RA, LOOK | core_race, play_race3, net_coop, oldmodes_street, oldmodes_stash, oldmodes_babushka, boot_boot, garage_glue |
| `game/render/rfx.js` | частицы, следы, обломки (обёртка GpuFx) | 5206-5260 | 67 | QL, RFx | core_race |
| `game/core/race.js` | RACE - смена: подготовка, старт, кадр, конец | 5272 | 825 | RACE, Game, RW, NET, QL, PPL, Snd, RA, RFx, PREF, HUD, PROFILE, renderer, scene, LOOK | state, net_transport, net_lobby, net_racenet, core_game, ui_input, core_racectl, oldmodes_extras, play_race3, ui_quality, play_citycops, net_coop, boot_boot, garage_glue, sbx_core, sbx_dance, sbx_mil |
| `game/world/traffic.js` | поток машин: маршруты, возрождение у игрока, скорость (методы RACE) | 5511-5609 | 101 | RW | core_race |
| `game/core/racectl.js` | звук машин в смене, отсчёт, запуск режимов, клавиши | 6522, 6612-6680 | 172 | RACE, Game, NET, QL, Snd, RA, PREF | net_lobby, net_racenet, ui_input, vehicles_cardamage, core_race, oldmodes_extras, play_race3, world_peds, oldmodes_ults, play_citycops, oldmodes_street, oldmodes_stash, oldmodes_babushka, boot_boot, world_rwbridges, oldmodes_rally, oldmodes_onb, garage_glue, sbx_core, sbx_shoot, sbx_foes, net_share, sbx_mil |
| `game/oldmodes/extras.js` | старая погоня: Вася, бандиты, капсулы, задания, глюки | 6696-7122, 7184-7252 | 622 | RACE, RW, Snd, RA, PREF, PROFILE, LOOK | audio_snd, net_racenet, core_race, core_racectl, play_race3, boot_boot, oldmodes_rally, oldmodes_onb |
| `game/play/race3.js` | смена в городе: модели, подготовка, ввод, двери, пешком, стрельба (старая) | 7317-7339, 7400-7640, 8019-8081 | 408 | RACE, RW, QL, Snd, RA | net_racenet, core_race, core_racectl, world_peds, oldmodes_ults, render_frame, play_citycops, net_coop, oldmodes_street, render_weather, oldmodes_rally, garage_glue, sbx_core, sbx_shoot, sbx_foes, sbx_bots, sbx_mil |
| `game/world/peds.js` | прохожие: тротуары, переходы, реакция | 7648-7742 | 155 | RW, Snd | world_traffic, play_race3, oldmodes_ults, render_frame, garage_glue, sbx_core, sbx_shoot, sbx_foes, net_share, sbx_dance, sbx_mil |
| `game/chars/peopleglue.js` | люди в игре: клипы прохожих, отрисовка толпы, игроки пешком, места водителей | 502-524, 7801-7896 | 134 | CM, PPL | state, oldmodes_runnermodels, core_game, vehicles_carmodel, vehicles_cardamage, core_race, oldmodes_extras, world_peds, render_frame, oldmodes_babushka, sbx_shoot, sbx_foes, sbx_net, net_share, sbx_dance |
| `game/oldmodes/ults.js` | старая погоня: ядерка, ульты | 7907-8012 | 112 | RW, Snd, RA | oldmodes_extras, play_race3, render_frame, garage_glue, oldmodes_chase |
| `game/render/frame.js` | кадр смены: логика кадра, камера, HUD, фокус | 8097-8181 | 87 | RW, SBX, PPL, Snd, PREF, HUD | core_race |
| `game/ui/quality.js` | качество: настройки, FPS, тест | 8183-8285 | 104 | RACE, RW, QL, PREF, renderer, scene | core_game, ui_input, core_race, boot_boot, garage_glue |
| `game/play/citycops.js` | клей с city.js: улицы, машины полиции | 5867-5925, 8288-8308 | 90 | RACE, RW, Snd, RA | net_transport, core_game, ui_input, core_race, core_racectl, oldmodes_stash, oldmodes_babushka, boot_boot, garage_glue, sbx_shoot |
| `game/net/coop.js` | «Город вместе»: машины и полиция друзей, события, отсидка | 8323-8492 | 181 | RACE, RW, COOP, QL, Snd, PROFILE | net_lobby, net_racenet, core_race, oldmodes_street, oldmodes_stash, oldmodes_babushka, boot_boot, sbx_shoot, sbx_foes |
| `game/oldmodes/street.js` | уличные гонщики (только без песочницы) | 8498-8544, 8615 | 135 | Snd, RA, PROFILE | core_race, oldmodes_extras, garage_glue, oldmodes_chase |
| `game/oldmodes/stash.js` | заначки (только без песочницы) | 8631-8691 | 77 | RW, Snd, RA, PROFILE | world_rwbuild, core_race |
| `game/oldmodes/babushka.js` | бабушка с корюшкой | 8709-8843 | 143 | RW, QL, Snd, RA, PROFILE | core_race, chars_peopleglue, oldmodes_street, garage_glue |
| `game/boot/boot.js` | загрузка, прогрев видеокарты, облако, меню, пауза | 8854-9081 | 232 | RACE, Game, RW, QL, PPL, Snd, RA, PREF, HUD, PROFILE, renderer, scene, camera | core_game, core_race, core_racectl, chars_peopleglue, ui_quality, net_coop, oldmodes_rally, garage_glue |
| `game/render/weather.js` | погода, небо в куб, дождь, солнце | 9089-9179 | 110 | QL, renderer, LOOK | core_race, ui_quality, boot_boot |
| `game/world/rwbridges.js` | разводные мосты в игре | 9199-9266 | 78 | RW, QL, RA, PROFILE | core_race, play_race3 |
| `game/oldmodes/rally.js` | пакетное ралли | 9277-9336 | 63 | Game, RW, Snd, PROFILE | core_race, garage_glue |
| `game/oldmodes/onb.js` | онбординг первой смены (только без песочницы) | 9340-9353 | 38 |  | core_race, garage_glue |
| `game/garage/glue.js` | шаверма, поребрик, машина Гегича из гаража, гараж, задания, сезон | 9376-9502 | 131 | RACE, Game, RW, NET, SBX, DNC, QL, PPL, Snd, RA, PREF, HUD, PROFILE, renderer, LOOK | net_racenet, core_game, core_race, oldmodes_extras, play_race3, play_citycops, oldmodes_rally |
| `game/sbx/core.js` | песочница: старт, ввод, кадр | 9515-9643 | 162 | RACE, SBX, DNC, PPL, Snd | ui_input, core_race, play_race3, render_frame, garage_glue, sbx_shoot, sbx_foes, sbx_bots, sbx_hud, sbx_net, net_share, sbx_dance, sbx_mil |
| `game/sbx/shoot.js` | песочница: стрельба, РПГ, паника, урон игроку | 9670-9954 | 300 | RW, SBX, Snd, RA, PROFILE | play_race3, world_peds, garage_glue, sbx_core, sbx_foes, sbx_bots, sbx_hud, sbx_net, sbx_mil, sbx_milbots |
| `game/sbx/foes.js` | песочница: враги | 9970-10089 | 129 | SBX, QL, RA | chars_peopleglue, garage_glue, sbx_core, sbx_bots |
| `game/sbx/bots.js` | песочница: боты-игроки | 10099-10118 | 87 | SBX, QL, PPL | sbx_core, sbx_shoot, sbx_foes, sbx_mil |
| `game/sbx/hud.js` | песочница: HUD боя | 10186-10224 | 46 | SBX | core_race |
| `game/sbx/net.js` | песочница: сеть | 10232-10316 | 91 | NET | net_racenet, play_race3, chars_peopleglue, sbx_core |
| `game/net/share.js` | общий мир онлайн и пассажир | 10329-10471 | 161 | RW, NET, SHARE, SBX, RA | net_racenet, core_race, world_traffic, play_race3, world_peds, chars_peopleglue, garage_glue |
| `game/sbx/dance.js` | танцы | 10485-10572 | 94 | RACE, DNC, Snd | play_race3, world_peds, chars_peopleglue, garage_glue, sbx_core, sbx_shoot, sbx_bots, sbx_mil |
| `game/sbx/mil.js` | военная техника | 10584-10897 | 329 | RACE, RW, SBX, CM, RA | core_race, world_traffic, play_race3, boot_boot, garage_glue, sbx_core, sbx_shoot, sbx_foes, sbx_milbots |
| `game/sbx/milbots.js` | техника: боты-стрелки, кадр, HUD, камера, звук, сеть | 10906-11047 | 148 |  | core_racectl, oldmodes_extras, render_frame, sbx_core, sbx_shoot, sbx_bots, sbx_net, sbx_mil |
| `game/oldmodes/runner.js` | старый раннер: методы Game (бег, прыжки, препятствия, смерть, HUD) | 2134-2445, 2947-2998, 3076-3085 | 490 | Snd, camera | core_game |
| `game/oldmodes/versus.js` | старый раннер онлайн «Гегич против охраны»: методы Game | 2715-2932 | 233 | Game, NET, Snd | core_game |
| `game/oldmodes/chase.js` | старая погоня: бот-водитель и способности (методы RACE) | 5796-5844 | 71 | RW, Snd | core_race |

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
