// Дорожная сеть для полиции (этап 5.2): граф улиц в типизированных массивах (CSR), поле расстояний
// Дейкстры до цели - один расчёт на всех преследователей, шаг по полю, прогноз пути игрока по улицам,
// выбор места для подкрепления. Без зависимостей от игры (проверяется в node: tools/test/police.mjs).

import { hyp } from '../core/fmath.js'; // 14: быстрый корень вместо Math.hypot
export class RoadNet {
  // V: [{ x, z, n: [индексы соседей], w (ширина), round, k }] - как RW.gv
  constructor(V) {
    const N = V.length; this.N = N;
    this.x = new Float32Array(N); this.z = new Float32Array(N); this.w = new Float32Array(N); this.deg = new Uint8Array(N); this.bad = new Uint8Array(N);
    let E = 0; for (let i = 0; i < N; i++) E += V[i].n.length;
    this.off = new Int32Array(N + 1); this.adj = new Int32Array(E); this.len = new Float32Array(E);
    let e = 0;
    for (let i = 0; i < N; i++) {
      const v = V[i]; this.x[i] = v.x; this.z[i] = v.z; this.w[i] = v.w || 8; this.deg[i] = v.n.length; this.bad[i] = v.round || v.k === 'pier' ? 1 : 0; this.off[i] = e;
      for (let q = 0; q < v.n.length; q++) { const j = v.n[q]; this.adj[e] = j; this.len[e] = hyp(V[j].x - v.x, V[j].z - v.z) || 0.1; e++; }
    }
    this.off[N] = e;
    this.cut = new Uint8Array(E); // этап 5.4: перекрытые рёбра (разведённый мост) - Дейкстра их не проходит
    this.cell = 48; this.grid = new Map();
    for (let i = 0; i < N; i++) { const k = this.key(this.x[i], this.z[i]); let L = this.grid.get(k); if (!L) this.grid.set(k, L = []); L.push(i); }
    // куча для Дейкстры
    this.hk = new Float64Array(E + N + 8); this.hv = new Int32Array(E + N + 8);
    // связность: полиция ездит только по главному куску сети (обрывки дворовых проездов и островков - не в счёт)
    this.comp = new Int32Array(N).fill(-1); let best = 0, bn = 0; const st = new Int32Array(N);
    for (let s0 = 0, id = 0; s0 < N; s0++) {
      if (this.comp[s0] >= 0) continue; let sp = 0, cnt = 0; st[sp++] = s0; this.comp[s0] = id;
      while (sp > 0) { const v = st[--sp]; cnt++; for (let q = this.off[v]; q < this.off[v + 1]; q++) { const j = this.adj[q]; if (this.comp[j] < 0) { this.comp[j] = id; st[sp++] = j; } } }
      if (cnt > bn) { bn = cnt; best = id; } id++;
    }
    this.main = best; const self = this; this.okMain = function (v) { return self.comp[v] === self.main; };
  }
  key(x, z) { return Math.floor(x / this.cell) * 100003 + Math.floor(z / this.cell); }
  /* ближайшая вершина (с фильтром ok(i)); кольцами клеток, до maxR метров */
  nearest(x, z, ok, maxR) {
    maxR = maxR || 900; const c = this.cell, cx = Math.floor(x / c), cz = Math.floor(z / c);
    let best = -1, bd = Infinity;
    for (let r = 0; r * c <= maxR + c; r++) {
      for (let i = cx - r; i <= cx + r; i++) for (let j = cz - r; j <= cz + r; j++) {
        if (Math.max(Math.abs(i - cx), Math.abs(j - cz)) !== r) continue;
        const L = this.grid.get(i * 100003 + j); if (!L) continue;
        for (let q = 0; q < L.length; q++) { const v = L[q]; if (ok && !ok(v)) continue; const d = (this.x[v] - x) ** 2 + (this.z[v] - z) ** 2; if (d < bd) { bd = d; best = v; } }
      }
      if (best >= 0 && Math.sqrt(bd) <= r * c) break;
    }
    return best;
  }
  /* вершины в радиусе */
  within(x, z, rad, out) {
    out = out || []; out.length = 0; const c = this.cell;
    for (let i = Math.floor((x - rad) / c); i <= Math.floor((x + rad) / c); i++) for (let j = Math.floor((z - rad) / c); j <= Math.floor((z + rad) / c); j++) {
      const L = this.grid.get(i * 100003 + j); if (!L) continue;
      for (let q = 0; q < L.length; q++) { const v = L[q]; if ((this.x[v] - x) ** 2 + (this.z[v] - z) ** 2 <= rad * rad) out.push(v); }
    }
    return out;
  }
  /* поле расстояний по улицам до src (Дейкстра, до maxD метров; дальше - Infinity) */
  field(src, out, maxD) {
    const N = this.N; out = out || new Float32Array(N); out.fill(Infinity); if (src < 0) return out;
    maxD = maxD || 2500; const hk = this.hk, hv = this.hv, off = this.off, adj = this.adj, len = this.len, cut = this.cut;
    let n = 0;
    const push = function (k, v) { let i = n++; while (i > 0) { const p = (i - 1) >> 1; if (hk[p] <= k) break; hk[i] = hk[p]; hv[i] = hv[p]; i = p; } hk[i] = k; hv[i] = v; };
    const pop = function () { const v = hv[0], k = hk[--n], w = hv[n]; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && hk[c + 1] < hk[c]) c++; if (hk[c] >= k) break; hk[i] = hk[c]; hv[i] = hv[c]; i = c; } hk[i] = k; hv[i] = w; return v; };
    out[src] = 0; push(0, src);
    while (n > 0) {
      const d0 = hk[0], v = pop(); if (d0 > out[v]) continue; if (d0 > maxD) break;
      // fround: в куче то же число, что ляжет в Float32Array, иначе при извлечении d0 > out[v] и вершина не раскрывается
      for (let e = off[v]; e < off[v + 1]; e++) { if (cut[e]) continue; const u = adj[e], nd = Math.fround(d0 + len[e]); if (nd < out[u]) { out[u] = nd; if (n < hk.length - 1) push(nd, u); } }
    }
    return out;
  }
  /** перекрыть или открыть рёбра: list - [[вершина, номер соседа]] (порядок соседей - как в V[i].n) */
  setCut(list, on) { for (let k = 0; k < list.length; k++) { const e = this.off[list[k][0]] + list[k][1]; if (e < this.off[list[k][0] + 1]) this.cut[e] = on ? 1 : 0; } }
  /* шаг по полю: сосед с меньшим расстоянием до цели (prev - откуда пришли, не возвращаться) */
  next(F, v, prev) {
    let best = -1, bd = F[v];
    for (let e = this.off[v]; e < this.off[v + 1]; e++) { const u = this.adj[e]; if (u === prev) continue; if (F[u] < bd) { bd = F[u]; best = u; } }
    return best;
  }
  /* куда приедет игрок через dist метров, если едет прямо по улицам (на развилке - самая прямая) */
  predict(v0, hx, hz, dist, path) {
    path = path || []; path.length = 0; let v = v0, prev = -1, left = dist, px = this.x[v0], pz = this.z[v0];
    let hl = hyp(hx, hz) || 1; hx /= hl; hz /= hl;
    for (let step = 0; step < 200 && left > 0; step++) {
      let best = -1, bs = -2;
      for (let e = this.off[v]; e < this.off[v + 1]; e++) {
        const u = this.adj[e]; if (u === prev) continue;
        const dx = this.x[u] - this.x[v], dz = this.z[u] - this.z[v], l = hyp(dx, dz) || 1, s = (dx * hx + dz * hz) / l;
        if (s > bs) { bs = s; best = u; }
      }
      if (best < 0 || bs < -0.2) break; // тупик или разворот
      const dx = this.x[best] - this.x[v], dz = this.z[best] - this.z[v], l = hyp(dx, dz) || 1;
      if (l >= left) { px = this.x[v] + dx / l * left; pz = this.z[v] + dz / l * left; left = 0; path.push(best); v = best; break; }
      left -= l; prev = v; v = best; px = this.x[v]; pz = this.z[v]; path.push(v);
      hx = hx * 0.35 + dx / l * 0.65; hz = hz * 0.35 + dz / l * 0.65; hl = hyp(hx, hz) || 1; hx /= hl; hz /= hl;
    }
    return { v: v, x: px, z: pz, path: path, left: left };
  }
  /* место для подкрепления: вершина в кольце [r0, r1] от (x, z), подальше от взгляда игрока (не впереди по курсу) */
  spawnSpot(x, z, hx, hz, r0, r1, ok, rnd) {
    const L = this.within(x, z, r1, this._sp || (this._sp = [])), cand = [];
    const hl = hyp(hx, hz) || 1;
    for (let q = 0; q < L.length; q++) {
      const v = L[q]; if (this.bad[v] || this.deg[v] < 1 || this.comp[v] !== this.main) continue;
      const dx = this.x[v] - x, dz = this.z[v] - z, d = hyp(dx, dz); if (d < r0) continue;
      if (ok && !ok(v)) continue;
      const ahead = (dx * hx + dz * hz) / (hl * d); // -1 сзади ... 1 впереди
      cand.push([v, ahead < 0.5 ? 1 : 0.25]);
    }
    if (!cand.length) return -1;
    let sum = 0; cand.forEach(function (c) { sum += c[1]; }); let r = (rnd || Math.random)() * sum;
    for (let i = 0; i < cand.length; i++) { r -= cand[i][1]; if (r <= 0) return cand[i][0]; }
    return cand[cand.length - 1][0];
  }
  /* направление дороги в вершине (к соседу, ближе всего к направлению hx, hz) */
  dirAt(v, hx, hz) {
    let best = null, bs = -2;
    for (let e = this.off[v]; e < this.off[v + 1]; e++) { const u = this.adj[e], dx = this.x[u] - this.x[v], dz = this.z[u] - this.z[v], l = hyp(dx, dz) || 1, s = (dx * hx + dz * hz) / l; if (s > bs) { bs = s; best = [dx / l, dz / l, u]; } }
    return best;
  }
}
