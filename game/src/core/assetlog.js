// Этап 7.18: журнал загрузки ассетов в консоль браузера - видно, что пришли настоящие файлы (фото-текстуры Poly Haven,
// HDRI, персонажи Quaternius, карта OSM), откуда, сколько весят и за сколько загрузились. Ошибка - красным, с запасным вариантом.
export const ASSETS = [];
const KB = (b) => (b > 0 ? Math.round(b / 1024) + ' КБ' : '');
export function assetLog(kind, name, src, ok, info) {
  info = info || {};
  if (info.url && info.url.slice(0, 5) === 'data:') info.url = '(встроено в сборку, ' + Math.round(info.url.length * 0.75 / 1024) + ' КБ)';
  const e = { kind: kind, name: name, src: src, ok: ok, ms: Math.round(info.ms || 0), bytes: info.bytes || 0, url: info.url || '', note: info.note || '' };
  ASSETS.push(e);
  const txt = (ok ? '✓ ' : '✗ ') + kind + ' ' + name + ' - ' + src + (e.bytes ? ', ' + KB(e.bytes) : '') + (e.ms ? ', ' + e.ms + ' мс' : '') + (e.note ? ', ' + e.note : '') + (e.url ? '\n   ' + e.url : '');
  try { console.log('%c[ассет]%c ' + txt, 'color:#fff;background:' + (ok ? '#2a7d3a' : '#b3261e') + ';padding:1px 4px;border-radius:3px', ok ? 'color:inherit' : 'color:#d33'); } catch (er) { /* консоли нет */ }
  return e;
}
/** Размер файла по Resource Timing (после загрузки), 0 - если браузер не дал. */
export function assetBytes(url) {
  try {
    const abs = new URL(url, location.href).href, r = performance.getEntriesByName(abs);
    const t = r[r.length - 1]; return t ? (t.encodedBodySize || t.transferSize || 0) : 0;
  } catch (e) { return 0; }
}
