// Песочница (этап 8): боевой HUD - здоровье и броня игрока (плавная потеря, красная виньетка при ранении), панель
// оружия (обойма / ∞, полоска перезарядки), селектор из 6 стволов (клавиши 1-6, колесо мыши, нажатие на иконку),
// прицел с разбросом, отметка попадания, полоски жизни врагов над головой (имя и тип) и всплывающие цифры урона.
// Только DOM, без зависимостей от игры: game.js зовёт методы каждый кадр.

const SVG = {
  fist: '<path d="M6 13V8.5a1.5 1.5 0 0 1 3 0V12M9 11V7a1.5 1.5 0 0 1 3 0v4M12 10.5V7.5a1.5 1.5 0 0 1 3 0V11M15 10.5V9a1.5 1.5 0 0 1 3 0v5c0 4-2.5 6-6 6s-6-2-6-5.5V12a1.5 1.5 0 0 1 3 0"/>',
  knife: '<path d="M3 21l7-7M10 14l2 2M12 16l9-12-3-1-10 9z"/>',
  pistol: '<path d="M3 7h15v4H9l-1 3H5l1-3H3zM18 8h3M11 11v2h2"/>',
  rifle: '<path d="M2 9h13l3-1h4v3h-5l-2 1H9l-1 4H5l1-4H2zM9 12l1 5h2l-1-5"/>',
  shotgun: '<path d="M2 10h15l2-1h3v2H11l-3 1-1 3H4l1-3H2zM12 12h4"/>',
  rpg: '<path d="M2 11h14M2 13h14M16 10l5 2-5 2zM4 13l-1 4h3l1-4M9 13v3h2v-3M7 9v2"/>',
};
export function weaponIcon(name) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + (SVG[name] || '') + '</svg>'; }

function el(tag, cls, parent, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; if (parent) parent.appendChild(e); return e; }

export class CombatHud {
  /** sc - масштабируемый слой HUD (#rHud .sc), weapons - список {name, short, icon}, onPick(i) - выбор оружия нажатием */
  constructor(sc, weapons, onPick) {
    this.W = weapons;
    // мир: полоски жизни и цифры урона - в настоящих пикселях экрана (вне масштаба HUD)
    this.world = el('div', 'sb-world', document.body); this.world.id = 'sbWorld';
    this.vig = el('div', 'sb-vig', document.body); this.vig.id = 'sbVig';
    // здоровье и броня
    const v = this.vit = el('div', 'pp sb-vit', sc); v.id = 'sbVit';
    v.innerHTML = '<div class="sb-row"><span class="hd">HP</span><span class="sb-bar hp"><i class="lag"></i><i class="cur"></i></span><b class="mono" id="sbHpN">100</b></div>' +
      '<div class="sb-row"><span class="hd">БР</span><span class="sb-bar ar"><i class="lag"></i><i class="cur"></i></span><b class="mono" id="sbArN">50</b></div>';
    this.hpCur = v.querySelector('.hp .cur'); this.hpLag = v.querySelector('.hp .lag'); this.arCur = v.querySelector('.ar .cur'); this.arLag = v.querySelector('.ar .lag');
    this.hpN = v.querySelector('#sbHpN'); this.arN = v.querySelector('#sbArN');
    this.hpL = 100; this.arL = 50; this.hp = 100; this.ar = 50;
    // оружие
    const w = this.wp = el('div', 'pp sb-wp', sc); w.id = 'sbWp';
    w.innerHTML = '<span class="sb-ic"></span><span class="sb-nm"><span class="hd sb-name"></span><b class="mono sb-ammo"></b></span><i class="sb-rel"></i>';
    this.wIc = w.querySelector('.sb-ic'); this.wNm = w.querySelector('.sb-name'); this.wAm = w.querySelector('.sb-ammo'); this.wRel = w.querySelector('.sb-rel');
    // селектор
    const s = this.sel = el('div', 'sb-sel', sc); s.id = 'sbSel';
    this.slots = weapons.map((q, i) => {
      const b = el('button', 'pp sb-slot', s, weaponIcon(q.icon) + '<em class="mono">' + (i + 1) + '</em>'); b.type = 'button'; b.title = q.name;
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); if (onPick) onPick(i); });
      return b;
    });
    // прицел-разброс и отметка попадания
    this.cross = el('div', 'sb-cross', document.body); this.cross.id = 'sbCross'; this.cross.innerHTML = '<i></i><i></i><i></i><i></i><b></b>';
    this.hitm = el('div', 'sb-hitm', document.body); this.hitm.innerHTML = '<i></i><i></i><i></i><i></i>';
    this.hitT = 0; this.cur = -1; this.bars = []; this.nums = []; this.lastW = ''; this.lastA = '';
  }
  show(on) { document.body.classList.toggle('sbx-on', !!on); }
  /** здоровье и броня 0..100; полоса «потери» догоняет текущую с задержкой */
  vitals(hp, ar, dt) {
    hp = Math.max(0, hp); ar = Math.max(0, ar);
    if (hp > this.hpL) this.hpL = hp; else this.hpL = Math.max(hp, this.hpL - dt * 35 * (this.hpLagT > 0 ? 0 : 1));
    if (ar > this.arL) this.arL = ar; else this.arL = Math.max(ar, this.arL - dt * 35 * (this.hpLagT > 0 ? 0 : 1));
    if (hp < this.hp - 0.5 || ar < this.ar - 0.5) this.hpLagT = 0.45; else this.hpLagT = Math.max(0, (this.hpLagT || 0) - dt);
    this.hp = hp; this.ar = ar;
    this.hpCur.style.width = hp + '%'; this.hpLag.style.width = this.hpL + '%'; this.arCur.style.width = ar + '%'; this.arLag.style.width = this.arL + '%';
    const hn = String(Math.ceil(hp)), an = String(Math.ceil(ar)); if (this.hpN.textContent !== hn) this.hpN.textContent = hn; if (this.arN.textContent !== an) this.arN.textContent = an;
    this.vit.classList.toggle('low', hp < 30);
    // виньетка: при ранении вспышка, при низком здоровье - пульс
    const low = hp < 40 ? (1 - hp / 40) * (0.55 + 0.25 * Math.sin(performance.now() / 260)) : 0;
    this.vigK = Math.max(low, (this.vigK || 0) - dt * 1.6);
    this.vig.style.opacity = this.vigK.toFixed(3);
  }
  hurt(k) { this.vigK = Math.min(1, (this.vigK || 0) + 0.35 + k * 0.02); }
  /** оружие: i - номер, mag - патронов в обойме (null - ближний бой), relK 0..1 перезарядка */
  weapon(i, mag, max, relK) {
    const q = this.W[i];
    if (i !== this.cur) {
      this.cur = i; this.wIc.innerHTML = weaponIcon(q.icon); this.wNm.textContent = q.name;
      this.slots.forEach((b, k) => b.classList.toggle('on', k === i));
      this.wp.classList.remove('pop'); void this.wp.offsetWidth; this.wp.classList.add('pop');
    }
    const am = mag === null ? 'БЛИЖНИЙ БОЙ' : (relK > 0 ? 'ПЕРЕЗАРЯДКА' : mag + ' / ∞');
    if (am !== this.lastA) { this.lastA = am; this.wAm.textContent = am; }
    this.wRel.style.width = (relK > 0 ? relK * 100 : mag === null ? 0 : (mag / max) * 100) + '%';
    this.wp.classList.toggle('rel', relK > 0);
  }
  /** прицел: spread - пиксели раскрытия, kind - 'gun'|'melee'|'none' */
  crosshair(spread, kind) {
    const c = this.cross; c.className = 'sb-cross ' + kind;
    const s = Math.round(Math.min(60, spread)); c.style.setProperty('--sp', s + 'px');
    if (this.hitT > 0) { this.hitT -= 1 / 60; this.hitm.style.opacity = Math.max(0, this.hitT / 0.25).toFixed(2); } else this.hitm.style.opacity = 0;
  }
  hit(kill) { this.hitT = 0.25; this.hitm.classList.toggle('kill', !!kill); }
  /* ---------- полоски врагов: begin -> bar ... -> end ---------- */
  begin() { this.bi = 0; }
  bar(x, y, hp, ar, name, type, color, a, sc) {
    let b = this.bars[this.bi];
    if (!b) {
      b = el('div', 'sb-hb', this.world); b.innerHTML = '<span class="nm"><b></b><em></em></span><span class="bb"><i class="ar"></i><i class="hp"></i></span>';
      b._nm = b.querySelector('b'); b._ty = b.querySelector('em'); b._hp = b.querySelector('.hp'); b._ar = b.querySelector('.ar'); this.bars.push(b);
    }
    this.bi++;
    if (b._n !== name) { b._n = name; b._nm.textContent = name; }
    if (b._t !== type) { b._t = type; b._ty.textContent = type; b._ty.style.color = color; }
    b.style.display = 'block'; b.style.opacity = a.toFixed(2);
    b.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px) translate(-50%,-100%) scale(' + sc.toFixed(2) + ')';
    b._hp.style.width = Math.max(0, hp * 100).toFixed(1) + '%'; b._ar.style.width = Math.max(0, ar * 100).toFixed(1) + '%';
    b.classList.toggle('low', hp < 0.3);
  }
  end() { for (let i = this.bi; i < this.bars.length; i++) if (this.bars[i].style.display !== 'none') this.bars[i].style.display = 'none'; }
  /* ---------- цифры урона: живут 0,9 с, всплывают и гаснут; позиция - в мире (game.js переводит в экран каждый кадр) ---------- */
  num(wx, wy, wz, text, crit) {
    let n = this.nums.find((q) => q.t <= 0);
    if (!n) { n = { e: el('div', 'sb-num', this.world), t: 0 }; this.nums.push(n); if (this.nums.length > 24) { const o = this.nums.shift(); o.e.remove(); } }
    n.t = crit ? 1.15 : 0.9; n.T = n.t; n.x = wx + (Math.random() - 0.5) * 0.4; n.y = wy; n.z = wz + (Math.random() - 0.5) * 0.4; n.vx = (Math.random() - 0.5) * 30;
    n.e.textContent = text; n.e.className = 'sb-num' + (crit ? ' crit' : '');
  }
  /** project(x,y,z) -> [sx, sy, visible]; dt - сек */
  numsTick(dt, project) {
    for (const n of this.nums) {
      if (n.t <= 0) { if (n.e.style.display !== 'none') n.e.style.display = 'none'; continue; }
      n.t -= dt; const k = 1 - n.t / n.T, p = project(n.x, n.y, n.z);
      if (!p[2] || n.t <= 0) { n.e.style.display = 'none'; continue; }
      n.e.style.display = 'block';
      const up = 38 * (1 - (1 - k) * (1 - k)), sc = k < 0.15 ? 0.6 + k / 0.15 * 0.7 : 1.3 - Math.min(0.3, (k - 0.15) * 0.6);
      n.e.style.transform = 'translate(' + Math.round(p[0] + n.vx * k) + 'px,' + Math.round(p[1] - up) + 'px) translate(-50%,-50%) scale(' + sc.toFixed(2) + ')';
      n.e.style.opacity = (k > 0.7 ? (1 - k) / 0.3 : 1).toFixed(2);
    }
  }
  clear() { this.nums.forEach((n) => { n.t = 0; n.e.style.display = 'none'; }); this.begin(); this.end(); this.vigK = 0; this.vig.style.opacity = 0; }
}
