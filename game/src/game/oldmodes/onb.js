// онбординг первой смены (только без песочницы)
// Этап 13: перенесено из game.js без изменений логики (tools/modules/split.mjs). Описание системы - docs/modules/.
import { $, hap } from '../state.js';
import { rSay } from '../core/racectl.js';
import { ONB_LINES } from './extras.js';
import { hyp } from '../../core/fmath.js'; // 14: быстрый корень вместо Math.hypot

/* ---------- этап 5.4: онбординг на 60 секунд - первая смена в «Свободном городе» ----------
   Звонок Васи → газ и руль → первый заказ → патруль (1 звезда) → способности → уход → «Красава. Дальше сам». Пропускается.
   Потом подсказки - только если игрок застрял (долго без заказа). Сенная площадь за краем карты - Вася звонит про Казанскую. */
function onbNeed() { try { return !localStorage.getItem('gegich_onb'); } catch (e) { return false; } }
export function onbDone(R, quiet) {
  try { localStorage.setItem('gegich_onb', '1'); } catch (e) {}
  $('onbCall').classList.add('hidden'); if (!R.onb) return; R.onb = null;
  if (!quiet) { R.toast('КРАСАВА. ДАЛЬШЕ САМ', '#12A150', 'b'); rSay(ONB_LINES[1], 1.85, 1.15); }
}
export function onbStart(R) {
  R.onb = null; R.hintT = 0; $('onbCall').classList.add('hidden');
  if (R.mode !== 'city' || !onbNeed()) return;
  R.onb = { st: 0, t: 0, x: R.me.x, z: R.me.z };
  $('onbTxt').textContent = '«' + ONB_LINES[0] + '»'; $('onbCall').classList.remove('hidden'); hap('medium');
  setTimeout(function () { if (R.onb && R.onb.st === 0) rSay(ONB_LINES[0], 1.85, 1.2); }, 600);
}
export function onbTick(R, dt) {
  var me = R.me, O = R.onb;
  if (!O) { // уже обучен: подсказка, только если долго без заказа и без погони
    if (R.mode !== 'city' || R.frozen || R.ended || R.sbx) return;
    R.hintT += dt; if (R.lastPk !== R.pk) { R.lastPk = R.pk; R.hintT = 0; }
    if (R.hintT > 75 && R.city && R.city.W.state === 'calm') { R.hintT = 0; R.toast('пакет ждут у жёлтого столба света - стрелка на рулетке сверху', '#ffe9b0'); }
    return;
  }
  if (R.frozen || R.ended) return;
  O.t += dt; var T = document.body.classList.contains('touch');
  if (O.st === 0 && O.t > 4.5) { O.st = 1; $('onbCall').classList.add('hidden'); R.toast(T ? 'газ - справа, руль - джойстик слева' : 'W - газ, A и D - руль, S - тормоз', '#ffe9b0'); }
  if (O.st === 1 && hyp(me.x - O.x, me.z - O.z) > 30) { O.st = 2; R.toast('вези пакет к жёлтому столбу света - метры в карточке слева', '#ffe9b0'); }
  if (O.st === 2 && R.pk >= 1) {
    O.st = 3; O.t3 = O.t;
    if (R.city) R.city.W.offense('speed', true, me.x, me.z, 1.6);
    R.toast('ПАТРУЛЬ НА ХВОСТЕ', '#D9261C', 'b');
    R.toast(T ? 'кнопки справа - дым и масло: сбрось хвост' : 'E и Q - дым и масло: сбрось хвост', '#ffe9b0');
    R.toast('потом во двор или под деревья - и затаись', '#ffe9b0');
  }
  if (O.st === 3 && O.t - O.t3 > 4 && (!R.city || R.city.W.state === 'calm' || O.t - O.t3 > 55)) onbDone(R);
  if (O.t > 150) onbDone(R, true);
}
