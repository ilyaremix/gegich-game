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
| Soldier, X Bot, Michelle (модели из примеров three.js, `examples/models/gltf/`) | Mixamo (Adobe) | бесплатно, в том числе для коммерции, внутри проекта (условия Mixamo; отдельно не распространяются) | этап 9: Гегич, ДПС, ОМОН/спецназ, руки от первого лица - Soldier; бандиты и прохожие-мужчины - X Bot; женщины - Michelle. Перевешены на скелет игры скриптом `tools/assets/chars/mixamo.py` (`build.py`) |
| Universal Base Characters [Standard] (скелет, позы покоя мужчины и женщины) | Quaternius | CC0 | скелет и пропорции, под которые перевешены модели Mixamo (до этапа 9 - сами тела людей) |
| Universal Animation Library | Quaternius | CC0 | анимации людей: стойка, ходьба, бег, прицел и стрельба, посадка в машину, падение и вставание, танец, сальто и др. |
| Universal Animation Library 2 | Quaternius | CC0 | анимации: удар машиной, полёт и падение, вставание, разговор по телефону, бросок, испуг |
| Оружие (Desert Eagle, АК-74У, дробовик, РПГ-7 с выстрелом, нож) | своё (профили и тела вращения, `game/src/chars/guns3d.js`) | - | оружие в руках и от первого лица |
| Деревья, кусты, трава | свои (генератор `game/src/world/trees.js` + атлас из Leaf001) | - | зелень города |

Источники: https://polyhaven.com и https://ambientcg.com (все текстуры - CC0). Переведены в WebP 1024 и 512, нормаль и шероховатость
упакованы в одну карту.

Модели Mixamo (этап 9): https://github.com/mrdoob/three.js/tree/dev/examples/models/gltf (Soldier.glb, Xbot.glb, Michelle.glb),
скачиваются `tools/assets/chars/fetch.sh` в папку mixamo/.

Персонажи Quaternius: https://quaternius.com/packs/universalbasecharacters.html, https://quaternius.com/packs/universalanimationlibrary.html,
https://quaternius.com/packs/universalanimationlibrary2.html (лицензия CC0 1.0 в каждом архиве). Файлы взяты из CC0-копий на GitHub
(https://github.com/NafisRayan/Animate-Rigged-Humanoid-No-Blender - Universal Base Characters [Standard];
https://github.com/tilakpatell/tilakverse-assets - Universal Animation Library 1 и 2), скрипт загрузки `tools/assets/chars/fetch.sh`.

Машины, город, вода, окна и звуки игры (кроме трека) генерируются кодом. Новые ассеты добавляются сюда
с названием, автором, ссылкой и лицензией (только CC0 или свободные для коммерческого использования).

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
