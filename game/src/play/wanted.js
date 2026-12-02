// Розыск (этап 5.2), как в NFS Most Wanted: «жар» растёт от нарушений на глазах у полиции и от времени
// в погоне, целые деления - звёзды 1-5. Состояния: calm (тихо: патрули катаются), pursuit (погоня: видят),
// search (потеряли из виду: зона поиска, шкала ухода копится быстрее в укрытии), уход - звёзды гаснут и
// премия за погоню. Автомойка снимает звезду и сбивает «ориентировку». Без зависимостей от игры.

export const WANT = {
  lostT: 3.5,                              // столько секунд не видят - начинается поиск
  evadeT: [0, 11, 14, 17, 21, 25],         // сколько секунд прятаться, чтобы уйти (по звёздам)
  escT: [0, 45, 55, 65, 80, 1e9],          // в погоне на виду жар дорастает до следующей звезды за столько секунд
  maxHeat: 5.99,
};
// нарушения: [жар, если видели, жар, если не видели]
export const OFFENSE = {
  speed: [0.06, 0], crash: [0.12, 0], wreck: [0.35, 0.05], ram: [0.3, 0], takedown: [0.75, 0.2], smash: [0.03, 0], ped: [0.4, 0.1],
  shoot: [0.12, 0.03], camera: [1, 1], order: [0.3, 0.1], nuke: [2.5, 2.5], steal: [0.35, 0.05], spotted: [1, 0],
  kill: [0.45, 0.12], copshot: [0.55, 0.55], copkill: [1.1, 1.1], // этап 8: песочница - убийство на глазах, выстрел и убийство полицейского
};

export class Wanted {
  constructor() { this.reset(); }
  reset() {
    this.heat = 0; this.stars = 0; this.state = 'calm'; this.lostT = 0; this.ev = 0; this.lx = 0; this.lz = 0; this.pT = 0; this.maxStars = 0;
    this.evaded = 0; this.bounty = 0; this.out = []; this.burst = 0;
  }
  get zoneR() { return Math.min(220, 35 + this.lostT * 7); }
  _set(h) {
    const s0 = this.stars; this.heat = Math.max(0, Math.min(WANT.maxHeat, h)); const s = Math.floor(this.heat);
    if (s > s0) { this.stars = s; this.maxStars = Math.max(this.maxStars, s); this.out.push({ e: 'star', stars: s }); }
    else if (s < s0 && this.state === 'calm') this.stars = s;
  }
  /* нарушение; seen - видел ли патруль (камера и ядерка видны всегда); x, z - где */
  offense(kind, seen, x, z, k) {
    const O = OFFENSE[kind]; if (!O) return 0;
    let add = (seen ? O[0] : O[1]) * (k || 1); if (add <= 0) return 0;
    // череда нарушений подряд: каждое следующее весит меньше (жар «суматохи» за 10 с не прыгает на две звезды); камера и ядерка - как есть
    if (kind !== 'camera' && kind !== 'nuke' && kind !== 'spotted') { add /= 1 + this.burst; this.burst += add; }
    if (this.state === 'calm') {
      if (!seen && kind !== 'camera' && kind !== 'nuke') { this.heat = Math.min(0.95, this.heat + add); return add; } // копится «подозрение», но погони нет
      this.state = 'pursuit'; this.pT = 0; this.lostT = 0; this.ev = 0; this.lx = x; this.lz = z;
      this._set(Math.max(1, this.heat + add)); this.out.push({ e: 'spotted', kind: kind });
      return add;
    }
    if (seen && x !== undefined) { this.lx = x; this.lz = z; }
    this._set(this.heat + add);
    return add;
  }
  /* кадр: seen - видит ли кто-то игрока; hide - множитель ухода (укрытие, стоит тихо) */
  tick(dt, o) {
    const out = this.out; if (out.length > 16) out.splice(0, out.length - 16);
    this.burst = Math.max(0, this.burst - dt * 0.08);
    if (this.state === 'calm') return out;
    this.pT += dt;
    if (o.seen) {
      this.lx = o.x; this.lz = o.z;
      if (this.state === 'search') { this.state = 'pursuit'; this.ev *= 0.5; out.push({ e: 'regained' }); }
      this.lostT = 0;
      this._set(this.heat + dt / WANT.escT[this.stars]);
    } else {
      this.lostT += dt;
      if (this.state === 'pursuit' && this.lostT > WANT.lostT) { this.state = 'search'; out.push({ e: 'lost' }); }
      if (this.state === 'search') {
        this.ev += dt * (o.hide || 1) / WANT.evadeT[Math.max(1, this.stars)];
        if (this.ev >= 1) {
          const b = Math.round((120 * this.stars + Math.min(600, this.pT * 6)) / 10) * 10;
          out.push({ e: 'evaded', stars: this.stars, bounty: b, t: this.pT });
          this.bounty += b; this.evaded++; this.heat = 0; this.stars = 0; this.state = 'calm'; this.ev = 0; this.lostT = 0; this.pT = 0;
        }
      }
    }
    return out;
  }
  /* автомойка: минус звезда, полиция теряет описание машины - сразу поиск с места, где видели в последний раз */
  wash() {
    if (this.stars <= 0) return false;
    this.heat = Math.max(0, this.stars - 1 + 0.2); this.stars = Math.floor(this.heat);
    if (this.stars <= 0) { this.state = 'calm'; this.heat = 0; this.ev = 0; this.out.push({ e: 'washed', stars: 0 }); return true; }
    this.state = 'search'; this.lostT = WANT.lostT + 2; this.ev = Math.max(this.ev, 0.35); this.out.push({ e: 'washed', stars: this.stars });
    return true;
  }
  get pursuit() { return this.state !== 'calm'; }
}
