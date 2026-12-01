// Шкала стиля (этап 5.1), как в Burnout: рискованная езда - очки в цепочку, цепочка с каждым новым трюком
// растёт быстрее (комбо до ×3); 2,5 с без трюков - цепочка «в банк»: шкала стиля (4 деления) поднимает
// множитель денег за заказ (×1 ... ×2) и заряжает нитро. Удар в стену срывает цепочку. Без зависимостей от игры.

export const STY = {
  drift: { t: 'ДРИФТ', hold: true },
  speed: { t: 'НА ВСЕ ДЕНЬГИ', hold: true },
  near: { t: 'ВПРИТИРКУ', p: 120 },
  nearcop: { t: 'ВПРИТИРКУ С ДПС', p: 220 },
  jump: { t: 'ПРЫЖОК' },
  water: { t: 'ЧЕРЕЗ ВОДУ', p: 250 },
  smash: { t: 'РАЗНОС', p: 15 },
  wreck: { t: 'ТАЧКА В ХЛАМ', p: 200 },
  between: { t: 'МЕЖДУ ПАТРУЛЬНЫМИ', p: 350, big: true },
  takedown: { t: 'ПАТРУЛЬНАЯ В ХЛАМ', p: 600, big: true },
  ram: { t: 'ТАРАН', p: 120 },
  escape: { t: 'ВЫРВАЛСЯ', p: 300, big: true },
  pit: { t: 'ПИТ-МАНЁВР', p: 300, big: true },
  plane: { t: 'ПОЙМАЛ ПЯТИТЫСЯЧНУЮ', p: 150 },
  evade: { t: 'ЧИСТЫЙ УХОД', p: 300 },
  bridge: { t: 'ПЕРЕПРЫГНУЛ РАЗВОДНОЙ МОСТ', p: 2500, big: true }, // этап 5.4
  stash: { t: 'ЗАНАЧКА', p: 200 }, // этап 7.4
  koryushka: { t: 'КОРЮШКА СВЕЖАЯ', p: 300 }, // этап 7.5
};
export const HOLD = 2.5, LV_PTS = 900, LV_MAX = 4, LV_DECAY = 1 / 30, NITRO_PER_PT = 1 / 2000;

export class Style {
  constructor() { this.reset(); }
  reset() {
    this.raw = 0; this.chain = 0; this.cnt = 0; this.t = 0; this.lv = 0; this.total = 0; this.best = 0; this.lostSum = 0;
    this.kinds = {}; this.holdT = {}; this.holdP = {}; this.n = {}; this.out = [];
  }
  get mult() { return 1 + 0.25 * Math.floor(this.lv + 1e-6); }
  get combo() { return Math.min(3, 1 + 0.2 * Math.max(0, this.cnt - 1)); }
  get active() { return this.chain > 0; }
  _step(kind) { this.cnt++; this.kinds[kind] = (this.kinds[kind] || 0) + 1; this.n[kind] = (this.n[kind] || 0) + 1; }
  /* разовый трюк: очки (по умолчанию - из таблицы) */
  add(kind, pts) {
    const D = STY[kind]; if (!D) return 0;
    pts = pts === undefined ? D.p : pts; if (!(pts > 0)) return 0;
    this._step(kind); this.raw += pts; this.chain = Math.round(this.raw * this.combo); this.t = HOLD;
    return pts;
  }
  /* длительный трюк (дрифт, скорость): очки в секунду; новый отрезок - новый шаг комбо */
  hold(kind, perSec, dt) {
    if (!(perSec > 0) || !(dt > 0)) return 0;
    const pts = perSec * dt;
    if (!(this.holdT[kind] > 0)) { this._step(kind); this.holdP[kind] = 0; }
    this.holdT[kind] = 0.3; this.holdP[kind] += pts;
    this.raw += pts; this.chain = Math.round(this.raw * this.combo); this.t = HOLD;
    return pts;
  }
  /* удар в стену: цепочка сорвана, шкала теряет полделения */
  crash() {
    const lost = this.chain; if (lost <= 0) return 0;
    this.lostSum += lost; this.raw = this.chain = this.cnt = 0; this.kinds = {}; this.holdT = {}; this.t = 0;
    this.lv = Math.max(0, this.lv - 0.5);
    return lost;
  }
  /* кадр: возвращает события [{e:'bank', pts, mult}, {e:'lv', mult}, {e:'holdEnd', kind, pts}] */
  update(dt) {
    const out = this.out; out.length = 0;
    for (const k in this.holdT) if (this.holdT[k] > 0) { this.holdT[k] -= dt; if (this.holdT[k] <= 0) out.push({ e: 'holdEnd', kind: k, pts: Math.round(this.holdP[k] || 0) }); }
    if (this.chain > 0) {
      this.t -= dt;
      if (this.t <= 0) {
        const pts = this.chain, lv0 = Math.floor(this.lv + 1e-6);
        this.total += pts; this.best = Math.max(this.best, pts); this.lv = Math.min(LV_MAX, this.lv + pts / LV_PTS);
        this.raw = this.chain = this.cnt = 0; this.kinds = {}; this.t = 0;
        out.push({ e: 'bank', pts: pts, mult: this.mult });
        if (Math.floor(this.lv + 1e-6) > lv0) out.push({ e: 'lv', mult: this.mult });
      }
    } else this.lv = Math.max(0, this.lv - LV_DECAY * dt);
    return out;
  }
  /* доля текущего деления шкалы (для HUD) */
  get frac() { return this.lv >= LV_MAX ? 1 : this.lv - Math.floor(this.lv); }
}
