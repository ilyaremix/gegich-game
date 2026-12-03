/** Этап 10.1: колесо танцев (как эмоции в Fortnite). B на ПК, кнопка «ТАНЕЦ» на телефоне.
 *  Выбор - щелчок/касание или цифры 1-9, 0, -, = ; Esc или B - закрыть. */
import { DANCES } from '../play/dances.js';

const KEYS = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0', 'Minus', 'Equal'];
const LBL = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '='];

export class DanceWheel {
  constructor(onPick) {
    this.onPick = onPick; this.open = false;
    const el = this.el = document.createElement('div'); el.id = 'dWheel';
    const n = DANCES.length;
    let h = '<div class="dw-c hd">ТАНЕЦ<small>выбери кринж</small></div>';
    DANCES.forEach((d, i) => {
      const a = (i / n) * Math.PI * 2 - Math.PI / 2, x = Math.cos(a) * 138, y = Math.sin(a) * 128;
      h += `<button class="dw-b" data-i="${i}" style="left:calc(50% + ${x.toFixed(1)}px * var(--k));top:calc(50% + ${y.toFixed(1)}px * var(--k))">` +
        `<i>${d.icon}</i><b>${d.name}</b><u>${LBL[i]}</u></button>`;
    });
    el.innerHTML = h;
    el.addEventListener('pointerdown', (e) => {
      const b = e.target.closest('.dw-b'); e.preventDefault(); e.stopPropagation();
      if (b) this.pick(+b.dataset.i); else this.close();
    });
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    document.body.appendChild(el);
  }
  show() { this.open = true; this.el.classList.add('on'); if (document.pointerLockElement) try { document.exitPointerLock(); } catch (e) {} }
  close() { this.open = false; this.el.classList.remove('on'); }
  toggle() { if (this.open) this.close(); else this.show(); }
  pick(i) { this.close(); if (DANCES[i]) this.onPick(i); }
  /** клавиша, пока колесо открыто: true - съели */
  key(code) {
    if (!this.open) return false;
    if (code === 'Escape' || code === 'KeyB') { this.close(); return true; }
    const i = KEYS.indexOf(code); if (i >= 0) { this.pick(i); return true; }
    return true; // остальное, пока колесо открыто, в игру не идёт
  }
}
