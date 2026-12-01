// «Режиссёр» полиции (этап 5.2): сколько экипажей и каких по звёздам, кому какая тактика (погоня, перехват,
// перекрыть перекрёсток, ПИТ, таран ОМОНа, прочёсывание зоны, патруль), когда ставить блокпост и шипы,
// когда вертолёт. Давление подстраивается под игрока: новичка не зажмут за 20 секунд, опытный не заскучает.
// Без зависимостей от игры.

export const COMP = [
  { car: 2 },                                        // 0: тихо - патрули катаются
  { car: 1 },                                        // ★ - один экипаж
  { car: 2, block: 1 },                              // ★★ - двое и блокпосты
  { car: 3, block: 1, spikes: 1 },                   // ★★★ - УАЗы и шипы
  { car: 4, block: 1, spikes: 1, heli: 1 },          // ★★★★ - вертолёт с прожектором
  { car: 5, omon: 2, block: 2, spikes: 1, heli: 1 }, // ★★★★★ - ОМОН на «буханках»
];

// скорость экипажей по звёздам: с одной звездой от патруля можно оторваться на прямой, дальше - на равных
export const SPEED_K = [1, 0.9, 0.95, 1, 1, 1];

export class Director {
  // cap - сколько машин полиции тянет пресет; skill 0..1 - опыт игрока (уровень, побеги, аресты)
  constructor(o) { o = o || {}; this.cap = o.cap || 5; this.skill = o.skill || 0; this.reset(); }
  reset() {
    this.P0 = 0.75 + 0.5 * Math.max(0, Math.min(1, this.skill)); this.P = this.P0; this.relief = 0; this.farT = 0;
    this.blockCd = 10; this.spikeCd = 14; this.tacT = 0; this.req = []; this.tac = {};
  }
  /* сколько экипажей и каких: список типов */
  types(stars, state) {
    const C = COMP[Math.max(0, Math.min(5, stars))];
    let n = state === 'calm' ? Math.min(this.cap, COMP[0].car) : Math.max(1, Math.min(this.cap, Math.round(C.car * (0.65 + 0.35 * this.P))));
    const out = [], om = Math.min(C.omon || 0, Math.max(0, n - 2));
    for (let i = 0; i < n - om; i++) out.push(stars >= 3 && i % 2 === 1 ? 'uaz' : 'vesta');
    for (let i = 0; i < om; i++) out.splice(2 + i * 2, 0, 'omon');
    return out;
  }
  /* кадр. st: { stars, state, ar, pT, sp, units: [{ id, type, d, wreck }] }. Возвращает план */
  update(dt, st) {
    this.req.length = 0;
    // давление: передышка, когда почти задержали; разгон, когда игрок долго свободен
    if ((st.ar || 0) > 0.45) this.relief = 6;
    if (this.relief > 0) this.relief -= dt;
    const near = st.units.reduce(function (m, u) { return u.wreck ? m : Math.min(m, u.d); }, 1e9);
    if (st.state === 'pursuit' && near > 30) this.farT += dt; else this.farT = Math.max(0, this.farT - dt * 3);
    const tgt = this.P0 + (this.farT > 25 ? Math.min(0.35, (this.farT - 25) * 0.01) : 0) - (this.relief > 0 ? 0.25 : 0);
    this.P += (tgt - this.P) * Math.min(1, dt * 0.5);
    // блокпосты и шипы на пути
    const C = COMP[Math.max(0, Math.min(5, st.stars))];
    this.blockCd -= dt; this.spikeCd -= dt;
    if (st.state === 'pursuit' && st.sp > 10) {
      if (C.block && this.blockCd <= 0) { this.req.push('block'); this.blockCd = (C.block > 1 ? 20 : 28) / this.P; }
      if (C.spikes && this.spikeCd <= 0) { this.req.push('spikes'); this.spikeCd = 26 / this.P; }
    }
    // тактики раз в секунду
    this.tacT -= dt;
    if (this.tacT <= 0) {
      this.tacT = 1; const T = this.tac = {};
      const live = st.units.filter(function (u) { return !u.wreck; }).sort(function (a, b) { return a.d - b.d; });
      live.forEach((u, i) => {
        let t = 'patrol';
        if (st.state === 'pursuit') {
          if (u.type === 'omon') t = 'ram';
          else if (i === 0) t = st.stars >= 2 && this.P > 0.7 && this.relief <= 0 ? 'pit' : 'chase';
          else if (i === 1 || i === 3) t = 'intercept';
          else if (i === 2) t = st.stars >= 3 ? 'block' : 'chase';
          else t = 'chase';
        } else if (st.state === 'search') t = i % 3 === 2 ? 'patrol' : 'search';
        T[u.id] = t;
      });
    }
    const pT = st.pT || 0;
    return {
      types: this.types(st.stars, st.state), tac: this.tac, req: this.req, heli: !!C.heli && st.state !== 'calm', P: this.P,
      speedK: (this.relief > 0 ? 0.94 : 1) * SPEED_K[Math.max(0, Math.min(5, st.stars))], farK: 1.06, nearK: 0.95 + 0.05 * this.P,
      arrestK: (pT < 20 ? 0.55 : 1) * (0.75 + 0.25 * this.P) * (this.relief > 0 ? 0.8 : 1),
    };
  }
}

/* опыт игрока для «режиссёра»: уровень, сколько раз уходил и сколько раз задерживали в последних сменах */
export function skillOf(prof) {
  const lv = (prof && prof.lvl) || 1, ev = (prof && prof.evaded) || 0, bu = (prof && prof.busted) || 0;
  return Math.max(0, Math.min(1, (lv - 1) * 0.08 + ev * 0.04 - bu * 0.05));
}
