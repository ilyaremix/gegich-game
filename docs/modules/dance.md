# Танцы

Код: game/src/game/sbx/dance.js, src/play/dances.js, src/audio/dance.js, src/ui/dancewheel.js.

Перенесено из CLAUDE.md на этапе 13 без изменений (имена `game.js`, «в game.js» в тексте - теперь модули `game/src/game/`, карта модулей - в CLAUDE.md, где что лежит - `docs/modules/PLAN.md`).

- Танцы (этап 10.1, как эмоции Fortnite): клипы - настоящий мокап CMU (BVH, `tools/assets/chars/bvh.py`: пересадка по направлениям
  костей - опорная поза цели повёрнута вдоль костей CMU в их позе покоя, таз и грудь по двум осям, пальцы из Idle_Loop, высота таза - по
  длине ног, уход по земле убран, петля - окно с похожими началом и концом и большим движением, сшивка 0,35 с); список - `CLIPS` в build.py
  (`'CMU'`, проба, fps, петля, {t0, t1, loop, yaw, drift}), BVH - `fetch.sh` (папка `cmu/`). Данные - `src/play/dances.js` (`DANCES`: id клипа,
  имя, песня, значок; зрители `WATCH_CLIPS/LINES`), песни - `src/assets/dance/*.mp3` (CC0 OpenGameArt + «Коробейники» `tools/assets/music/folk.py`
  с разгоном, петля `SONG_LOOP`), плеер `src/audio/dance.js` (`DanceMusic`: грузит по требованию, одна песня - самого громкого танцора, панорама),
  колесо `src/ui/dancewheel.js` (B / кнопка `#pDance` «ТАНЕЦ»; 1-9, 0, -, =). В game.js блок «ТАНЦЫ» в конце: `danceStart/Stop` (`me.dance`,
  лицом к камере), `danceHero` (клип по `c.dance`, руки без оружия), `danceWatch` (прохожие снимают на телефон, хлопают, подтанцовывают -
  клипы толпы `dmac`/`dduck` добавлены в `CROWD_CLIPS`, `PED_CL`), `danceBot` (боты подхватывают), `danceTick` (песня, `R.dnK` глушит фон).
  Шаг, прыжок, огонь, прицел, удар, дверь - конец танца. Сеть: поле `dn` в 'rs' (номер в `DANCES` + 1), `sbxNetKey` + 'D'. Тест -
  `tools/test/dance.py next/index.html /tmp/dt high` (+ share99.py: друг видит танец и слышит песню).
