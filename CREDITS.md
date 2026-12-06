# Авторы и лицензии

## Игра
- Идея, Гегич, Вася, фразы, музыкальный трек - автор проекта (ILYAREMIX) и друзья. Трек используется с их согласия.
- Код игры - автор проекта вместе с Claude.

## Библиотеки
| Что | Лицензия | Где |
|---|---|---|
| three.js 0.187 | MIT | https://github.com/mrdoob/three.js |
| PeerJS 1.5 | MIT | https://github.com/peers/peerjs |
| Vite 8 (сборка) | MIT | https://vite.dev |
| postprocessing 6.39 (bloom, сглаживание, тонмаппинг) | Zlib | https://github.com/pmndrs/postprocessing |
| N8AO 2.1 (затенение углов и контактов, Высоко/Ультра) | ISC | https://github.com/N8python/n8ao |

## Шрифты
| Что | Лицензия | Где |
|---|---|---|
| Rubik Mono One - заголовки и кнопки интерфейса | SIL OFL 1.1 | https://fonts.google.com/specimen/Rubik+Mono+One (пакет @fontsource/rubik-mono-one) |
| PT Mono - текст интерфейса | SIL OFL 1.1 | https://fonts.google.com/specimen/PT+Mono (пакет @fontsource/pt-mono) |
| Caveat - пометки от руки | SIL OFL 1.1 | https://fonts.google.com/specimen/Caveat (пакет @fontsource/caveat) |
| Unbounded - надписи на текстурах 3D-мира | SIL OFL 1.1 | https://fonts.google.com/specimen/Unbounded (пакет @fontsource/unbounded) |
| Inter | SIL OFL 1.1 | https://fonts.google.com/specimen/Inter (пакет @fontsource/inter) |

## Карта
| Что | Автор | Лицензия | Где в игре |
|---|---|---|---|
| Центр Санкт-Петербурга: здания и их 3D-части, улицы, мосты, вода, сады, деревья | © участники OpenStreetMap | ODbL 1.0 | карта гонки (`game/src/assets/map/spb.json`, собирается скриптом `tools/map/osm_spb.py`) |

Данные карты © участники OpenStreetMap, https://www.openstreetmap.org/copyright. Файл `spb.json` - производная база данных
из OpenStreetMap и распространяется на условиях Open Database License 1.0 (https://opendatacommons.org/licenses/odbl/1-0/).
Подпись «© участники OpenStreetMap» показывается на экране загрузки и в настройках игры.
Знаковые места (колоннада Казанского собора, башня Дома Зингера, шпили, колонна, обелиск, кони Аничкова моста)
достроены кодом поверх контуров из OSM (`game/src/world/landmarks.js`), логотипов и товарных знаков нет.

## Ассеты
| Что | Автор | Лицензия | Где в игре |
|---|---|---|---|
| asphalt_02 | Poly Haven | CC0 | асфальт дорог (`game/src/assets/tex/asphalt_*`) |
| concrete_pavement_02 | Poly Haven | CC0 | плитка тротуаров (`tiles_*`) |
| cobblestone_floor_08 | Poly Haven | CC0 | брусчатка площадей (`cobble_*`) |
| grass_ground | Poly Haven | CC0 | газоны (`grass_*`) |
| concrete_floor_worn_001 | Poly Haven | CC0 | бетон порта и набережных (`concrete_*`) |
| granite_tile | Poly Haven | CC0 | гранит набережных (`granite_*`) |
| beige_wall_001 | Poly Haven | CC0 | штукатурка фасадов, только рельеф и яркость (`plaster_*`) |
| bark_brown_02 | Poly Haven | CC0 | кора деревьев (`bark_*`) |
| Leaf001 | ambientCG | CC0 | лист, из которого собраны веточки листвы деревьев и кустов и пучки травы (`twig_*`, `tools/assets/foliage2.py`) |
| Атлас петербургских фасадов | свой (рисуется скриптом `tools/assets/facade_atlas.py`) | - | окна, наличники, балконы, витрины, парадные (`facade_*`) |
| Microsoft Rocketbox Avatar Library: Male_Adult_04, 10, 20, 18, 17, 02, 08, 12; Female_Adult_04, 07, 01; Police_Male_03, 02 | Microsoft (Rocketbox) | MIT | все люди (с этапа 9.2): Гегич, Вася, ДПС, ОМОН, бандиты, прохожие - `game/public/people/v2/*.glb` (9.3: с маской классов материала; v1 - в проде для старых страниц), перегнаны скриптами `tools/assets/people/rb_export.py` и `rocketbox.py` |
| MetaHuman «Gegich» (Epic MetaHuman Creator, пресет + настройка; голова, тело, одежда DefaultGarment, причёска Hair_S_BrushCut, борода Goatee_M_Soulpatch, усы Mustache_M_Curly, брови Eyebrows_M_Dense) | Epic Games | Unreal Engine EULA / лицензия MetaHuman (бесплатно, разрешено и вне Unreal Engine с 5.6) | Гегич с этапа 9.8 - `game/public/people/v4*/gegich.glb`; выгрузка `tools/assets/people/ue_mh_export.py`, перегон `metahuman.py` + `mh_bpy.py`; кроссовки сделаны скриптом |
| WebXR Input Profiles - generic-hand (правая кисть, 25 суставов) | Amazon / W3C Immersive Web (@webxr-input-profiles/assets 1.0.20) | MIT | кисти от 1-го лица (этап 9.3) - сглажены подразделением (`tools/assets/people/hands_bpy.py`), `game/src/assets/chars/hand_r.glb`; лицензия - `game/src/assets/chars/LICENSE-webxr-hand.txt` |
| Universal Base Characters [Standard] (только скелет и пропорции) | Quaternius | CC0 | скелет, на который пересажены модели Rocketbox (`kit.bin`, `tools/assets/chars/build.py`) |
| Universal Animation Library | Quaternius | CC0 | анимации людей: стойка, ходьба, бег, прицел и стрельба, посадка в машину, падение и вставание, удары, танец, сальто и др. |
| Universal Animation Library 2 | Quaternius | CC0 | анимации: удар машиной, полёт и падение, вставание, разговор по телефону, бросок, испуг |
| Оружие (Desert Eagle, АК-74У, дробовик, РПГ-7 с выстрелом, нож) | своё (профили и тела вращения, `game/src/chars/guns3d.js`) | - | оружие в руках и от первого лица |
| Деревья, кусты, трава | свои (генератор `game/src/world/trees.js` + атлас из Leaf001) | - | зелень города |

Источники: https://polyhaven.com и https://ambientcg.com (все текстуры - CC0). Переведены в WebP 1024 и 512, нормаль и шероховатость
упакованы в одну карту.

Люди Microsoft Rocketbox: https://github.com/microsoft/Microsoft-Rocketbox (лицензия MIT, Copyright (c) Microsoft Corporation;
текст лицензии - `game/public/people/v2/LICENSE-Rocketbox.txt`). Из FBX + TGA перегнаны в .glb: скелет игры, LOD, текстуры WebP (цвет; нормаль + шероховатость в одной карте).
В игре грузятся с jsDelivr (копия этого репозитория) или с GitHub Pages; на экране - индикатор «3D-модели людей».

Скелет и анимации Quaternius: https://quaternius.com/packs/universalbasecharacters.html, https://quaternius.com/packs/universalanimationlibrary.html,
https://quaternius.com/packs/universalanimationlibrary2.html (лицензия CC0 1.0 в каждом архиве). Файлы взяты из CC0-копий на GitHub
(https://github.com/NafisRayan/Animate-Rigged-Humanoid-No-Blender - Universal Base Characters [Standard];
https://github.com/tilakpatell/tilakverse-assets - Universal Animation Library 1 и 2), скрипт загрузки `tools/assets/chars/fetch.sh`.

Машины, город, вода, окна и звуки игры (кроме трека) генерируются кодом. Новые ассеты добавляются сюда
с названием, автором, ссылкой и лицензией (только CC0 или свободные для коммерческого использования).

## Этап 9.5: пасмурный день

| Ассет | Источник | Лицензия | Где в игре |
|---|---|---|---|
| overcast_soil_puresky (тонированная JPG-панорама, уменьшена до 4096x2048 WebP) | Poly Haven | CC0 | видимое небо днём - `game/src/assets/hdr/overcast_sky.webp` (scene.background) |
| potsdamer_platz (HDR 1k) | Poly Haven | CC0 | свет неба и отражения днём (машины, стёкла) - `game/src/assets/hdr/overcast_city.hdr` (PMREM, scene.environment) |
| syferfontein_18d_clear_puresky (тонированная JPG-панорама, уменьшена до 4096x2048 WebP) | Poly Haven | CC0 | 9.7: ясное небо золотого часа, солнце на 18° - `game/src/assets/hdr/gold_sky.webp` |
| hamburg_canal (HDR 1k) | Poly Haven | CC0 | 9.7: свет и отражения солнечного вечера (машины, стёкла) - `game/src/assets/hdr/gold_city.hdr` (PMREM) |

## Этап 7.18: фото-ассеты и HDRI

| Ассет | Источник | Лицензия | Где в игре |
|---|---|---|---|
| granite_tile_04 | Poly Haven (Amal Kumar) | CC0 | плиты тротуаров (`slab_*`) |
| large_sandstone_blocks | Poly Haven (Rob Tuytel) | CC0 | камень стены Пассажа (`sandst_*`) |
| damaged_plaster | Poly Haven (Amal Kumar) | CC0 | отвалившаяся штукатурка с кирпичом на фасадах (`peel_*`) |
| denim_fabric | Poly Haven (Rob Tuytel) | CC0 | рельеф джинсов героев (`denim_n*`) |
| leather_white | Poly Haven (Rob Tuytel) | CC0 | рельеф кожаной куртки героев (`leather_n*`) |
| Grate001 | ambientCG | CC0 | ливнёвки у поребриков (`grate_*`) |
| ManholeCover005 | ambientCG | CC0 | люки на проезжей части (`manhole_*`) |
| vignaioli_night (HDRI) | Poly Haven | CC0 | окружение ночью и в дождь: отражения в машинах, стёклах, лужах (`game/src/assets/hdr/night.hdr`) |
| venice_dawn_2 (HDRI) | Poly Haven | CC0 | окружение в белые ночи и в меню (`game/src/assets/hdr/dawn.hdr`) |

Скачиваются и переводятся в формат игры скриптом `tools/assets/polyhaven.py` (API Poly Haven и ambientCG).

## Этап 10.1: танцы и песни

| Ассет | Источник | Лицензия | Где в игре |
|---|---|---|---|
| Мокап танцев: 143_35 Macarena, 90_30 russian dance, 90_32 moonwalk, 90_28 breakdance, 143_34 chicken dance, 120_21 Robot, 93_08 charleston, 55_02 lambada, 55_12 dancing bear, 55_20 hippo ballerina, 141_12 twist | CMU Graphics Lab Motion Capture Database (mocap.cs.cmu.edu), BVH - конвертация Bruce Hahne (cgspeed), копия github.com/una-dinosauria/cmu-mocap | свободно для любого использования, в том числе коммерческого («The data is free for all uses») | клипы танцев `dmac`...`dtwist` в `kit.bin` (пересадка - `tools/assets/chars/bvh.py`) |
| Technomania101 - 2000's europop electronic dance music | OpenGameArt, Fupi | CC0 | Макарена, Дискач (`dance/techno.mp3`) |
| Party Sector | OpenGameArt, Joth | CC0 | Брейк (`dance/party.mp3`) |
| Funky House | OpenGameArt, Of Far Different Nature | CC0 | Лунная походка, Твист (`dance/funky.mp3`) |
| Bouncy Hamster Dancing (Menu Music?) | OpenGameArt, cynicmusic | CC0 | Утята (`dance/hamster.mp3`) |
| Hella Bumps (menu music) | OpenGameArt, cynicmusic | CC0 | Робот (`dance/bumps.mp3`) |
| Dance field | OpenGameArt, Centurion_of_war | CC0 | Ламбада (`dance/field.mp3`) |
| Winning the Race | OpenGameArt, section31 | CC0 | Чарльстон (`dance/race.mp3`) |
| Dance Of The Little Swans / "You Need Bashers This Time" | OpenGameArt, Spring Spring | CC0 | Бегемот-балерина (`dance/swans.mp3`) |
| «Коробейники» (народная песня, мелодия - общественное достояние) | свой синтез `tools/assets/music/folk.py` | - | Присядка, Медведь (`dance/korob.mp3`) |

Песни обрезаны до 75 с с затуханием в конце (ffmpeg), mp3 80 кбит/с; грузятся, только когда кто-то танцует.

## Этап 16: новые модели героя (витрина models.html, в игру пока не входят)

| Ассет | Источник | Лицензия | Где |
|---|---|---|---|
| Universal Base Characters [Standard]: Superhero_Male (тело, глаза, брови), причёска Hair_Buzzed, борода Hair_Beard (обрезана до бородки) | Quaternius | CC0 | вариант 1 - `game/models16/ubc.glb` (`tools/hero16/build.py`); одежда нарисована своим скриптом |
| MakeHuman: базовая сетка, цели формы, оснастка game_engine и её веса (MPFB2 data) | MakeHuman Community (github.com/makehumancommunity/mpfb2) | CC0 (ассеты MPFB2) | вариант 2 - `game/models16/mh.glb` (`tools/hero16/mpfb_gegich.py`) |
| MakeHuman system assets: кожа young_caucasian_male, глаза low-poly, брови eyebrow001, ресницы eyelashes01, кроссовки shoes06 | MakeHuman Community (files.makehumancommunity.org, makehuman_system_assets_cc0) | CC0 | вариант 2 (кожа подкрашена, кроссовки перекрашены в чёрные) |
| elvs_crude_t-shirt_male (пак shirts01), cortu_cargo_pants (пак pants01, обрезаны в шорты) | авторы elvs, cortu; MakeHuman Community asset packs | CC0 | вариант 2: футболка и шорты (перекрашены) |
| Причёска «полубокс», бородка с усами, трикотаж (карта нормалей) | свои (процедурно, `tools/hero16/build.py`) | - | вариант 2 |
| Позы с оружием, тяжёлые позы, проверочные движения | свои (`tools/hero16/poses.py`) | - | витрина, `game/models16/poses.json` |

Сравнение со старой моделью в витрине - тот же `people/v5u/gegich.glb` (MetaHuman, см. выше).
