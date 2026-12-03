// Этап 9.2: индикатор загрузки 3D-моделей людей в углу экрана (слева снизу, поверх всего, не мешает нажатиям).
// Строка на модель: ✓ имя файла, роль, откуда (jsDelivr / GitHub Pages), размер, время; ✗ - точная ошибка (HTTP-код,
// «нет ответа (сеть, CORS или блокировка)» по каждому источнику). Пока что-то грузится - развёрнут; когда всё пришло -
// через 6 с сворачивается в значок «модели 13/13 ✓» (нажать - развернуть/свернуть). Ошибки не сворачиваются сами.
let EL = null, BODY = null, CHIP = null, open = true, hideT = 0, MSET = null;

function esc(s) { return String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])); }

export function modelStatusInit(MODELS) {
  if (EL || typeof document === 'undefined') return;
  EL = document.createElement('div'); EL.id = 'mdlStat';
  EL.style.cssText = 'position:fixed;left:calc(6px + var(--sl, 0px));bottom:calc(6px + var(--sb, 0px));z-index:9999;max-width:min(92vw,430px);'
    + 'font:11px/1.35 ui-monospace,Menlo,Consolas,monospace;color:#e8f0e0;background:rgba(10,12,16,0.78);border:1px solid rgba(255,210,63,0.55);'
    + 'border-radius:6px;padding:5px 7px;pointer-events:auto;cursor:pointer;user-select:none;-webkit-user-select:none;backdrop-filter:blur(3px)';
  CHIP = document.createElement('div'); BODY = document.createElement('div'); BODY.style.marginTop = '3px';
  EL.appendChild(CHIP); EL.appendChild(BODY);
  EL.addEventListener('click', () => { open = !open; clearTimeout(hideT); render(MODELS.status); });
  document.body.appendChild(EL);
  MODELS.onChange = (st) => render(st); MSET = MODELS;
  render(MODELS.status);
  // в игре (racing, не пауза) свёрнутый значок без ошибок не показываем - там слева снизу здоровье; в меню и на паузе - виден
  setInterval(() => {
    const b = document.body.classList, list = Object.values(MODELS.status), bad = list.some((s) => s.state === 'err');
    EL.style.display = !open && !bad && b.contains('racing') && !b.contains('paused') && !b.contains('results') ? 'none' : 'block';
  }, 500);
}

function render(st) {
  if (!EL) return;
  const list = Object.values(st), ok = list.filter((s) => s.state === 'ok').length, err = list.filter((s) => s.state === 'err'), busy = list.some((s) => s.state === 'load' || s.state === 'wait');
  const kb = list.reduce((a, s) => a + (s.kb || 0), 0);
  CHIP.innerHTML = '<b style="color:#ffd23f">3D-модели людей</b>' + (MSET && MSET.dir === 'v4u' ? ' (ПК, чёткие)' : '') + ' ' + ok + '/' + list.length + (busy ? ' · грузятся…' : err.length ? ' · <span style="color:#ff6b5a">ошибок ' + err.length + '</span>' : ' ✓')
    + (kb ? ' · ' + (kb / 1024).toFixed(1) + ' МБ' : '') + ' <span style="opacity:.6">' + (open ? '▾' : '▸') + '</span>';
  BODY.style.display = open ? 'block' : 'none';
  BODY.innerHTML = list.map((s) => {
    const ic = s.state === 'ok' ? '<span style="color:#7ee081">✓</span>' : s.state === 'err' ? '<span style="color:#ff6b5a">✗</span>' : '<span style="color:#ffd23f">…</span>';
    const tail = s.state === 'ok' ? ' <span style="opacity:.7">' + esc(s.src) + ', ' + s.kb + ' КБ, ' + s.ms + ' мс, ' + s.tris + ' тр.</span>'
      : s.state === 'err' ? ' <span style="color:#ff9b8f">' + esc(s.err) + '</span>' : s.state === 'load' ? ' <span style="opacity:.6">загрузка</span>' : '';
    return '<div>' + ic + ' ' + esc(s.file || s.key + '.glb') + ' <span style="opacity:.75">' + esc(s.label || '') + (s.name ? ' · ' + esc(s.name) : '') + '</span>' + tail + '</div>';
  }).join('');
  if (!busy && !err.length && open && list.length) { clearTimeout(hideT); hideT = setTimeout(() => { open = false; render(st); }, 6000); }
}
