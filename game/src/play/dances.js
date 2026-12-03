/** Этап 10.1: танцы (эмоции как в Fortnite). Движения - настоящий мокап CMU (кроме «Дискача» - Quaternius UAL),
 *  песни - CC0 с OpenGameArt и «Коробейники» (народная, свой синтез). Без зависимостей - проверяется в node. */

// id - клип героя (kit.bin), song - файл в assets/dance, crowd - прохожие могут подхватить (клип есть у толпы)
export const DANCES = [
  { id: 'dmac', name: 'МАКАРЕНА', song: 'techno', icon: '💃' },
  { id: 'dpris', name: 'ПРИСЯДКА', song: 'korob', icon: '🪆' },
  { id: 'dmoon', name: 'ЛУННАЯ ПОХОДКА', song: 'funky', icon: '🌙' },
  { id: 'dbreak', name: 'БРЕЙК', song: 'party', icon: '🌀' },
  { id: 'dduck', name: 'УТЯТА', song: 'hamster', icon: '🐥' },
  { id: 'drobot', name: 'РОБОТ', song: 'bumps', icon: '🤖' },
  { id: 'dcharl', name: 'ЧАРЛЬСТОН', song: 'race', icon: '🎩' },
  { id: 'dlamb', name: 'ЛАМБАДА', song: 'field', icon: '🌴' },
  { id: 'dbear', name: 'МЕДВЕДЬ', song: 'korob', icon: '🐻' },
  { id: 'dhippo', name: 'БЕГЕМОТ-БАЛЕРИНА', song: 'swans', icon: '🦛' },
  { id: 'dtwist', name: 'ТВИСТ', song: 'funky', icon: '🕺' },
  { id: 'dance', name: 'ДИСКАЧ', song: 'techno', icon: '🪩' },
];
// начало петли песни (с): «Коробейники» разгоняются, дальше по кругу играет быстрая часть
export const SONG_LOOP = { korob: 53.456 };
// что делают прохожие рядом с танцором (клипы толпы)
export const WATCH_CLIPS = ['phone', 'phone', 'phone', 'cheer', 'dance', 'dduck', 'dmac', 'look', 'no'];
export const WATCH_LINES = ['Снимаю в тикток!', 'Это что, Гегич?!', 'Мам, смотри!', 'Кринж...', 'Огонь, братан!', 'Вызывайте скорую. Или нет.',
  'Я тоже так могу!', 'Позор района!', 'Легенда!', 'Ну ты даёшь...', 'Куда я попал?!', 'Это в сторис!'];
export const DANCE_TOASTS = ['РАЙОН В ШОКЕ', 'ЗАЛЕТАЕТ В ТРЕНДЫ', 'ПРОХОЖИЕ СНИМАЮТ', 'КРИНЖ ГОДА', 'ВАСЯ ГОРДИТСЯ'];

export function danceIdx(id) { return DANCES.findIndex((d) => d.id === id); }
export function danceOf(i) { return DANCES[i] || null; }
/** прохожий в r метрах от танцора: подхватывает с вероятностью p в секунду (ближе - охотнее) */
export function watchChance(d, dt) { if (d > 16) return 0; return dt * (0.9 - d * 0.045); }
