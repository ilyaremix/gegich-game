// Этап 3: характеристики машин. max - скорость (м/с), acc - разгон, turn - руль, grip - сцепление, arm - урон
// (меньше - крепче). Значения Жиги и Весты ДПС - как раньше у гонки (баланс онлайна не трогаем).
// circ - круги столкновений вдоль машины [смещение назад, радиус] (длинным машинам - несколько).
// Для гаража: kmh, л.с., масса (kg - и для столкновений), класс. Физика (этап 3.3): latG - предел бокового сцепления (м/с²),
// yawK - отклик руля, assist - помощник дрифта, drive - привод, rollK/pitchK - крен и клевок, springK/C - пружина кузова.
export const VEH = {
  zhiga: { n: 'ЖИГА', name: 'Жига-2104', cls: 'ВАЗ-2104', max: 33, acc: 17, turn: 2.35, grip: 7.5, arm: 1, kmh: 145, hp: 75, kg: 1020, note: 'своя, с пакетом', latG: 36, yawK: 13, assist: 7, drive: 'rwd', rollK: 0.0024, pitchK: 0.0022, springK: 95, springC: 8.5 },
  vesta: { n: 'ВЕСТА ДПС', name: 'Веста ДПС', cls: 'Lada Vesta', max: 34.5, acc: 18, turn: 2.2, grip: 8, arm: 0.8, kmh: 180, hp: 106, kg: 1230, note: 'патруль', latG: 38, yawK: 14, assist: 7, drive: 'fwd', rollK: 0.0019, pitchK: 0.0018 },
  uaz: { n: 'УАЗ ДПС', name: 'УАЗ ДПС', cls: 'УАЗ «Патриот»', max: 32.5, acc: 17, turn: 2.0, grip: 7.4, arm: 0.6, kmh: 150, hp: 135, kg: 2125, note: 'патруль', latG: 31, yawK: 10, assist: 8, drive: 'awd', rollK: 0.0032, pitchK: 0.0026, springK: 80, springC: 7.5 },
  taxi: { n: 'ТАКСИ', name: 'Такси', cls: 'седан', max: 32, acc: 17, turn: 2.5, grip: 8, arm: 1, kmh: 175, hp: 123, kg: 1150, note: 'угоняется на улице', latG: 37, yawK: 14, assist: 7, drive: 'fwd', rollK: 0.0019, pitchK: 0.0018 },
  priora: { n: 'ПРИОРА', name: 'Приора', cls: 'ВАЗ-2170', max: 34, acc: 18, turn: 2.45, grip: 7.6, arm: 1.05, kmh: 183, hp: 98, kg: 1088, note: 'тонировка 100%', latG: 38, yawK: 14.5, assist: 6.5, drive: 'fwd', rollK: 0.0012, pitchK: 0.0013, springK: 150, springC: 13 },
  nine: { n: 'ДЕВЯТКА', name: 'Девятка', cls: 'ВАЗ-2109', max: 33, acc: 17.5, turn: 2.5, grip: 7.6, arm: 1.05, kmh: 160, hp: 70, kg: 945, note: '«мокрый асфальт»', latG: 36, yawK: 14, assist: 7, drive: 'fwd', rollK: 0.0021, pitchK: 0.002 },
  gazel: { n: 'ГАЗЕЛЬ', name: 'Газель', cls: 'ГАЗ-3302', max: 27, acc: 13, turn: 1.9, grip: 7, arm: 0.6, kmh: 115, hp: 107, kg: 1850, note: 'грузоперевозки', circ: [[-1.35, 1.3], [1.35, 1.3]], big: 1, latG: 26, yawK: 8, assist: 9, drive: 'rwd', rollK: 0.003, pitchK: 0.0024, springK: 75, springC: 7 },
  paz: { n: 'ПАЗИК', name: 'ПАЗик', cls: 'ПАЗ-3205', max: 24, acc: 10, turn: 1.6, grip: 6.6, arm: 0.45, kmh: 90, hp: 130, kg: 5200, note: 'маршрут К-213', circ: [[-2.45, 1.35], [0, 1.35], [2.45, 1.35]], big: 2, latG: 20, yawK: 6, assist: 10, drive: 'rwd', rollK: 0.0034, pitchK: 0.0022, springK: 60, springC: 6, shiftT: 0.45 },
  merc: { n: 'МЕРС 90-Х', name: '«Мерс» 90-х', cls: 'седан 90-х', max: 37, acc: 19, turn: 2.2, grip: 8.2, arm: 0.75, kmh: 250, hp: 394, kg: 2200, note: 'без звезды', circ: [[-0.6, 1.5], [0.6, 1.5]], latG: 38, yawK: 12, assist: 6.5, drive: 'rwd', rollK: 0.0016, pitchK: 0.0017, springK: 110, springC: 11 },
  sport: { n: 'СПОРТКАР', name: 'Спорткар', cls: 'купе', max: 40, acc: 22, turn: 2.65, grip: 8.8, arm: 1.35, kmh: 300, hp: 520, kg: 1450, note: 'быстрый, но хрупкий', latG: 44, yawK: 16, assist: 6, drive: 'rwd', rollK: 0.0009, pitchK: 0.001, springK: 170, springC: 15, shiftT: 0.16 },
  kamaz: { n: 'КАМАЗ', name: 'КамАЗ', cls: 'КамАЗ-5511', max: 26, acc: 11, turn: 1.5, grip: 7, arm: 0.3, kmh: 95, hp: 210, kg: 9000, note: 'танк', circ: [[-2.5, 1.4], [0, 1.4], [2.5, 1.4]], big: 2, latG: 19, yawK: 5.5, assist: 10, drive: 'awd', rollK: 0.0026, pitchK: 0.0018, springK: 55, springC: 6, shiftT: 0.5 },
};
// этап 5.2: «буханка» ОМОН - тяжёлая, полный привод, тараном расталкивает лёгкие машины
VEH.omon = { n: 'ОМОН', name: '«Буханка» ОМОН', cls: 'УАЗ-452', max: 31, acc: 15.5, turn: 1.95, grip: 7, arm: 0.45, kmh: 127, hp: 112, kg: 2650, note: 'ОМОН на «буханке»', circ: [[-1.05, 1.35], [1.05, 1.35]], latG: 29, yawK: 8.5, assist: 9, drive: 'awd', rollK: 0.0036, pitchK: 0.003, springK: 70, springC: 7 };
VEH.vestaC = Object.assign({}, VEH.vesta, { n: 'ВЕСТА', name: 'Веста', cls: 'Lada Vesta', arm: 1, note: 'гражданская' });
VEH.uazC = Object.assign({}, VEH.uaz, { n: 'УАЗ', name: 'УАЗ', cls: 'УАЗ «Патриот»', arm: 0.65, note: 'гражданский' });
for (const k in VEH) VEH[k].id = k;

// трафик и парковки: машины по номеру (у всех игроков одинаково - номер уходит в сеть как 'c' + n)
for (const k in VEH) VEH[k].id = k; // id - для голоса мотора (src/audio/cars.js: ENG)
export const TRAF = ['zhiga', 'taxi', 'priora', 'nine', 'gazel', 'vestaC', 'merc', 'taxi', 'zhiga', 'paz', 'nine', 'priora', 'kamaz', 'sport', 'gazel', 'zhiga', 'uazC', 'taxi', 'nine', 'priora'];
export const PARK = ['zhiga', 'priora', 'nine', 'vestaC', 'merc', 'taxi', 'zhiga', 'gazel', 'priora', 'nine', 'uazC', 'sport', 'zhiga', 'merc', 'nine', 'priora'];
export const PAL = {
  zhiga: ['#d9d2bd', '#2f4f7a', '#6f7f3a', '#c9a227', '#7c8896', '#5a2a1a', '#1d3a2a', '#a33224'],
  taxi: ['#f2c12e'], priora: ['#0e0f11', '#e8e8e6', '#9aa0a6', '#5a1a1a', '#0e0f11'], nine: ['#545b63', '#e3e0d8', '#3a1d3f', '#8b1a1a'],
  gazel: ['#eceeea'], vestaC: ['#8d939b', '#d9dbde', '#2a3a5a', '#7a2020'], merc: ['#0a0a0c', '#1f3a2e', '#a8acb0', '#0a0a0c'], paz: ['#e89a24'],
  kamaz: ['#e5720e'], sport: ['#ff5a12', '#d61f2c', '#1f4fd6', '#e8e8e8'], uazC: ['#3d5a3c', '#e9e9e4', '#1c1c1e'], vesta: ['#f1f3f5'], uaz: ['#eef0f2'],
};
export function vehType(n) { return n >= 100 ? PARK[(n - 100) % PARK.length] : TRAF[n % TRAF.length]; }
export function vehCol(n) { const p = PAL[vehType(n)] || ['#888888']; return p[(n * 7 + 3) % p.length]; }
// гараж: что показываем на круге (Жига своя, остальные - где найти)
export const GARAGE = ['zhiga', 'nine', 'priora', 'taxi', 'merc', 'sport', 'gazel', 'paz', 'kamaz', 'vesta', 'uaz', 'omon'];
