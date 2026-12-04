# Прогресс в облаке Telegram

Код: src/core/cloud.js, game/src/game/boot/boot.js.

Перенесено из CLAUDE.md на этапе 13 без изменений (имена `game.js`, «в game.js» в тексте - теперь модули `game/src/game/`, карта модулей - в CLAUDE.md, где что лежит - `docs/modules/PLAN.md`).

- Прогресс в облаке Telegram (этап 7.1) - `src/core/cloud.js` (без зависимостей, `node tools/test/cloud.mjs`): ключи игры `CLOUD_KEYS`
  (профиль, статистика, ник, онбординг, задания раннера, рекорды и призраки ралли) - одним пакетом, куски по 4000 знаков в слот a/b
  (`gc_a_0...`), заголовок `gc_meta` { at, h, n, g, xp } пишется последним. Кто новее - по `at` (localStorage `gegich_cloud_at`);
  у устройства без `at` (первое знакомство) - у кого больше опыта. В game.js: `cloudInit` в `afterBoot` (сверка; пришло новее -
  `applyBundle` + `PROFILE.reload()` + `loadMissions()` + `menuRefresh()`), `cloudTick` раз в 5 с (поменялось - отправить, не чаще
  раза в 10 с) и при уходе в фон; строка `#setCloud` в настройках. Облако - `Telegram.WebApp.CloudStorage` (есть initData, версия 6.9+),
  в тестах (#debug) - `window.__cloudMock`. Настройки (`gegich_prefs`, пресет графики) не синхронизируются - у устройств свои.
  Тест в браузерах - `tools/test/cloudsync.py` (два «устройства», одно облако-заглушка).
