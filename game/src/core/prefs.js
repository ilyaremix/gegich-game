// Настройки игрока: подсказки, управление, громкость. Хранятся в localStorage.
// Качество графики живёт отдельно (core/quality.js).
const KEY = 'gegich_prefs';
const DEF = {
  hints: 'all',      // надписи во время игры: all - все, imp - только важные, off - выкл
  autogas: false,    // газ сам, тормоз - кнопкой (только сенсорный экран)
  tilt: false,       // руль наклоном телефона
  vibro: true,       // вибрация/тактильный отклик
  cine: true,        // кино-камера: ракурсы на прыжках и взрывах, замедление (этап 4.2)
  shake: true,       // тряска камеры
  glitch: true,      // глюки «бракованного пакетика» (этап 5.5: можно выключить - укачивание, вспышки)
  music: 0.8,        // громкость музыки 0..1
  sfx: 0.9,          // громкость эффектов 0..1
  voice: 1,          // громкость голосов (озвучка фраз) 0..1
  saver: null,       // 11: экономия батареи (30 кадров/с); null - по устройству: телефон - вкл, компьютер - выкл
  hero16: true,      // 16.9: новая модель Гегича (UBC, руки по анатомии); false - прежняя (MetaHuman), после перезапуска
};

export const P = Object.assign({}, DEF);
try { Object.assign(P, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* приватный режим */ }
if (['all', 'imp', 'off'].indexOf(P.hints) < 0) P.hints = 'all';

const subs = [];
export function save() { try { localStorage.setItem(KEY, JSON.stringify(P)); } catch (e) { /* ничего */ } }
export function set(k, v) { P[k] = v; save(); subs.forEach(function (f) { try { f(k, v); } catch (e) { /* ничего */ } }); }
export function on(f) { subs.push(f); }
