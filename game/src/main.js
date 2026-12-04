// Точка входа сборки. Шрифты свои (без Google Fonts), стили, затем игра.
// «Протокол» (этап 1): Rubik Mono One - заголовки, PT Mono - текст, Caveat - пометки от руки.
import '@fontsource/rubik-mono-one/cyrillic-400.css';
import '@fontsource/rubik-mono-one/latin-400.css';
import '@fontsource/pt-mono/cyrillic-400.css';
import '@fontsource/pt-mono/latin-400.css';
import '@fontsource/caveat/cyrillic-700.css';
import '@fontsource/caveat/latin-700.css';
import '@fontsource/inter/cyrillic-400.css';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/cyrillic-700.css';
import '@fontsource/inter/latin-700.css';
// Unbounded - надписи на текстурах 3D-мира (вывески, номера, ник над машиной); уйдёт на этапе 2
import '@fontsource/unbounded/cyrillic-800.css';
import '@fontsource/unbounded/latin-800.css';
import './style.css';
import './ui/ui.css';
import './game/index.js'; // этап 13: точка сборки игры (модули - game/src/game/, карта - CLAUDE.md)
