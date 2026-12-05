// 15.9: проверка хвата оружия (tools/test/grip.py): контакт левой с support_L, локти, пересечения рук/оружия с телом (вершины кожи по костям против сечений), кисть в оружии (сетка сечений модели), ствол в ногу (луч из дула). Возвращает числа.
window.__PC = function (fast) {
  const R = __G.RACE, h = R.person[R.me.id].hero, gp = h.gp, B = h.bones, V3 = h.root.position.constructor;
  const ck = gp.check(); if (!ck) return { err: 'no check' };
  const mesh = h.mesh; mesh.updateMatrixWorld(true);
  const geo = mesh.geometry, pa = geo.attributes.position, si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight, bones = mesh.skeleton.bones;
  // рамка тела
  const yaw = h.root.rotation.y + Math.max(-1.05, Math.min(1.05, h.twYs || 0)) * (h.twW || 0);
  const F = new V3(-Math.sin(yaw), 0, -Math.cos(yaw)), RT = new V3(Math.cos(yaw), 0, -Math.sin(yaw)), O = h.root.position;
  const loc = (p) => { const d = p.clone().sub(O); return [d.dot(RT), d.y, d.dot(F)]; };
  // вершины: где вершина в мире (проверка режима по голове)
  const v = new V3(); const grp = { torso: [], legL: [], legR: [], arm: [] };
  const lh = [], rh = []; const isLH = (n) => /^(hand|index|middle|ring|pinky|thumb)/.test(n) && /_l$/.test(n), isRH = (n) => /^(hand|index|middle|ring|pinky|thumb)/.test(n) && /_r$/.test(n);
  const uaR = []; const cls = (n) => /^(pelvis|spine_0[123])$/.test(n) ? 'torso' : /_l$/.test(n) && /^(thigh|calf)/.test(n) ? 'legL' : /_r$/.test(n) && /^(thigh|calf)/.test(n) ? 'legR' : /^(lowerarm|hand|index|middle|ring|pinky|thumb)/.test(n) ? 'arm' : null;
  let useMW = null;
  { const hp = B.Head.getWorldPosition(new V3()); for (let i = 0; i < pa.count && useMW === null; i++) { let bi = 0, bw = -1; for (let k = 0; k < 4; k++) { const w = sw.getComponent(i, k); if (w > bw) { bw = w; bi = si.getComponent(i, k); } }
    if (bones[bi].name !== 'Head') continue; mesh.getVertexPosition(i, v); useMW = v.clone().applyMatrix4(mesh.matrixWorld).distanceTo(hp) < v.distanceTo(hp); } }
  for (let i = 0; i < pa.count; i++) {
    let bi = 0, bw = -1; for (let k = 0; k < 4; k++) { const w = sw.getComponent(i, k); if (w > bw) { bw = w; bi = si.getComponent(i, k); } }
    const name = bones[bi].name, c = cls(name); if (name === 'upperarm_r' && (i % 3) === 0) { mesh.getVertexPosition(i, v); uaR.push(loc(useMW ? v.clone().applyMatrix4(mesh.matrixWorld) : v.clone())); } if (!c && name !== 'Head') continue;
    mesh.getVertexPosition(i, v);
    if (false) { const hp = B.Head.getWorldPosition(new V3()); const a = v.clone().distanceTo(hp), b = v.clone().applyMatrix4(mesh.matrixWorld).distanceTo(hp); useMW = b < a; }
    if (!c) continue;
    const w = useMW ? v.clone().applyMatrix4(mesh.matrixWorld) : v.clone();
    { const L = loc(w); L.bn = name; grp[c].push(L); } if (isLH(name)) { w.bn = name; lh.push(w); } if (isRH(name)) { w.bn = name; rh.push(w); }
  }
  // выпуклая оболочка (x, z) слоя по высоте
  const hull = (pts) => { pts = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]); if (pts.length < 3) return pts; const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const lo = [], up = []; for (const p of pts) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
    for (let i = pts.length - 1; i >= 0; i--) { const p = pts[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); } up.pop(); lo.pop(); return lo.concat(up); };
  const inside = (H, p) => { // глубина внутри (>0 - внутри), м
    if (H.length < 3) return -1; let dmin = 1e9;
    for (let i = 0; i < H.length; i++) { const a = H[i], b = H[(i + 1) % H.length]; const ex = b[0] - a[0], ez = b[1] - a[1], L = Math.hypot(ex, ez) || 1;
      const s = ((p[0] - a[0]) * ez - (p[1] - a[1]) * ex) / L; // >0 - снаружи для обхода против часовой
      dmin = Math.min(dmin, -s); }
    return dmin; };
  const cache = {}; const layer = (g, y) => { const k = g + Math.round(y * 50); if (cache[k]) return cache[k]; const pts = grp[g].filter((p) => Math.abs(p[1] - y) < 0.02).map((p) => [p[0], p[2]]); return cache[k] = hull(pts); };
  const depth = (g, p) => inside(layer(g, p[1]), [p[0], p[2]]);
  // руки в торсе
  let armIn = 0, armN = 0; const armBn = {}; for (const p of grp.arm) { const d = depth('torso', p); if (d > 0.01) { armN++; armIn = Math.max(armIn, d); armBn[p.bn] = (armBn[p.bn] || 0) + 1; } }
  // оружие в теле и в ногах
  const hold = h.wid === 'ak' ? h.rifle : h.hw[h.wid], gm = hold.children.find((c) => c.isMesh); gm.updateMatrixWorld(true);
  const gpos = gm.geometry.attributes.position; const gunBn = {}; let gunIn = 0, gunN = 0, maxZ = -9, minZ = 9;
  for (let i = 0; i < gpos.count; i += 2) { v.fromBufferAttribute(gpos, i); maxZ = Math.max(maxZ, v.z); minZ = Math.min(minZ, v.z); const p = loc(v.clone().applyMatrix4(gm.matrixWorld));
    for (const g of ['torso', 'legL', 'legR']) { const d = depth(g, p); if (d > 0.005) { gunN++; gunIn = Math.max(gunIn, d); gunBn[g] = (gunBn[g] || 0) + 1; } } }
  // ствол в ногу: луч из дульного среза
  const mz = new V3(0, 0, maxZ).applyMatrix4(gm.matrixWorld), bz = new V3(0, 0, 1).transformDirection(gm.matrixWorld);
  let legHit = null; for (let t = 0; t < 2.5; t += 0.02) { const p = loc(mz.clone().addScaledVector(bz, t)); if (p[1] < 0.05) break; for (const g of ['legL', 'legR']) if (depth(g, p) > -0.03) { legHit = legHit || [g, +t.toFixed(2)]; } }
  const stk = loc(new V3(0, 0, minZ).applyMatrix4(gm.matrixWorld)), shR = loc(B.upperarm_r.getWorldPosition(new V3()));
  const sW = gp.lastD.s.getWorldPosition(new V3()); let skinSup = 9; for (const q of lh) skinSup = Math.min(skinSup, q.distanceTo(sW));
  let skinGun = 9; const gv = new V3(); if (!fast) for (let i = 0; i < gpos.count; i += 3) { gv.fromBufferAttribute(gpos, i).applyMatrix4(gm.matrixWorld); for (let j = 0; j < lh.length; j += 3) { const dd = lh[j].distanceTo(gv); if (dd < skinGun) skinGun = dd; } }
  // кисть в оружии: точная сетка сечений модели (поверхность оружия засеяна точками через 3 мм; ячейка z,y 5 мм -> диапазон x)
  const GC = window.__GC || (window.__GC = {}); let grid = GC[gm.geometry.uuid];
  if (!grid) { grid = GC[gm.geometry.uuid] = {}; const ix = gm.geometry.index, A = new V3(), Bv = new V3(), Cv = new V3(), P = new V3(); const n = ix ? ix.count / 3 : gpos.count / 3;
    for (let f = 0; f < n; f++) { const ia = ix ? ix.getX(f * 3) : f * 3, ib = ix ? ix.getX(f * 3 + 1) : f * 3 + 1, ic = ix ? ix.getX(f * 3 + 2) : f * 3 + 2;
      A.fromBufferAttribute(gpos, ia); Bv.fromBufferAttribute(gpos, ib); Cv.fromBufferAttribute(gpos, ic);
      const L = Math.max(A.distanceTo(Bv), A.distanceTo(Cv), Bv.distanceTo(Cv)), k = Math.max(1, Math.ceil(L / 0.003));
      for (let i = 0; i <= k; i++) for (let j = 0; j <= k - i; j++) { const u = i / k, w2 = j / k; P.copy(A).multiplyScalar(1 - u - w2).addScaledVector(Bv, u).addScaledVector(Cv, w2);
        if (((i * 7 + j) % 3) === 0) (grid.pts || (grid.pts = [])).push(P.x, P.y, P.z); const key = Math.round(P.z * 200) + ',' + Math.round(P.y * 200); const s = grid[key]; if (s) { if (P.x < s[0]) s[0] = P.x; if (P.x > s[1]) s[1] = P.x; } else grid[key] = [P.x, P.x]; } } }
  const ginv = gm.matrixWorld.clone().invert();
  const inGun = (arr) => { let c = 0, dmax = 0; const bn = {}; for (const q of arr) { const u = q.clone().applyMatrix4(ginv); const s = grid[Math.round(u.z * 200) + ',' + Math.round(u.y * 200)]; if (!s || !Array.isArray(s)) continue;
      // глубина: по x до края сечения и по y/z - до края соседних ячеек
      let dd = Math.min(u.x - s[0], s[1] - u.x); if (dd <= 0.003) continue;
      let dy = 0; for (const sg of [1, -1]) { let k = 1; while (k < 12) { const t2 = grid[Math.round(u.z * 200) + ',' + (Math.round(u.y * 200) + sg * k)]; if (!t2 || u.x < t2[0] || u.x > t2[1]) break; k++; } dy = dy ? Math.min(dy, k) : k; }
      dd = Math.min(dd, dy * 0.005); if (dd > 0.003) { c++; dmax = Math.max(dmax, dd); bn[q.bn] = (bn[q.bn] || 0) + 1; } }
    return [c, +(dmax * 100).toFixed(2), JSON.stringify(bn)]; };
  const hIG = inGun(lh), rIG = inGun(rh);
  const near = (arr) => { const gp2 = grid.pts; let mn = 9, n1 = 0; for (const q of arr) { const u = q.clone().applyMatrix4(ginv); let m = 9; for (let i = 0; i < gp2.length; i += 3) { const dx = gp2[i] - u.x, dy = gp2[i + 1] - u.y, dz = gp2[i + 2] - u.z; const d2 = dx * dx + dy * dy + dz * dz; if (d2 < m) m = d2; } m = Math.sqrt(m); if (m < mn) mn = m; if (m < 0.01) n1++; } return [+(mn * 100).toFixed(2), n1]; };
  const rNear = fast ? [0, 0] : near(rh.filter((q, i) => i % 2 === 0)), lNear = fast ? [0, 0] : near(lh.filter((q, i) => i % 2 === 0));
  const gW = gp.lastD.g.getWorldPosition(new V3()); let rSk = 9; for (const q of rh) rSk = Math.min(rSk, q.distanceTo(gW));
  // 15.10: цели схемы автора (человек 1,80 м -> масштаб по высоте плечевого сустава: 1,42 м у схемы)
  const shJ = loc(B.upperarm_r.getWorldPosition(new V3())), kS = shJ[1] / 1.42;
  const hd = gp.lastD, stW = hd.k ? hd.k.getWorldPosition(new V3()) : null, st = stW ? loc(stW) : null;
  const mzL = loc(mz), bzL = [bz.dot(RT), bz.y, bz.dot(F)], yawDeg = Math.atan2(bzL[0], bzL[2]) * 57.3;
  const wrR = loc(B.hand_r.getWorldPosition(new V3())), wrL = loc(B.hand_l.getWorldPosition(new V3())), elR = loc(B.lowerarm_r.getWorldPosition(new V3())), elL = loc(B.lowerarm_l.getWorldPosition(new V3()));
  const elRtorso = -depth('torso', elR); // от локтя до поверхности торса по горизонтали, м (минус - внутри)
  const pv = loc(B.pelvis.getWorldPosition(new V3())), groin = [pv[0], pv[1] - 0.07, pv[2] + 0.09];
  let gMin = 9; if (grid.pts) { const gq = new V3(); for (let i = 0; i < grid.pts.length; i += 6) { gq.set(grid.pts[i], grid.pts[i + 1], grid.pts[i + 2]).applyMatrix4(gm.matrixWorld); const q = loc(gq); gMin = Math.min(gMin, Math.hypot(q[0] - groin[0], q[1] - groin[1], q[2] - groin[2])); } }
  const nk = loc(B.neck_01.getWorldPosition(new V3())), leanDeg = Math.atan2(nk[2] - pv[2], nk[1] - pv[1]) * 57.3;
  const ckx = ck;
  const ch = loc(B.spine_03.getWorldPosition(new V3()));
  const gR = loc(gp.lastD.g.getWorldPosition(new V3())), sL = loc(gp.lastD.s.getWorldPosition(new V3()));
  const front = (y) => { const H = layer('torso', y); return H.length ? Math.max(...H.map((q) => q[1])) : NaN; };
  const dnDeg = Math.asin(-bz.y) * 57.3;
  const r = (x) => +x.toFixed(3);
  return { left_cm: r(ck.left * 100), right_cm: r(ck.right * 100), elbowR: Math.round(ck.elbowR), elbowL: Math.round(ck.elbowL), twistR: Math.round(ck.twistR), twistL: Math.round(ck.twistL), armInTorso: [armN, r(armIn * 100), JSON.stringify(armBn)], gunInBody: [gunN, r(gunIn * 100), JSON.stringify(gunBn)], muzzleLeg: legHit,
    barrelDown: Math.round(dnDeg), gripFwdChest: r(gR[2] - ch[2]), gunMidFwdChest: r((gR[2] + sL[2]) / 2 - ch[2]), gripFromBelly: r(gR[2] - front(gR[1])), gripY: r(gR[1]), supY: r(sL[1]), chestY: r(ch[1]), stockBelowShoulder: r(shR[1] - stk[1]), stockFwd: r(stk[2] - shR[2]), skinToSupport_cm: r(skinSup * 100), skinToGun_cm: r(skinGun * 100), rightSkinToGrip_cm: r(rSk * 100), rightInGun: rIG, rightNear: rNear, leftNear: lNear, handInGun: hIG, kS: r(kS), shoulderY: r(shJ[1]), stockY: st ? r(st[1]) : null, stockToTorso: st ? r(-depth('torso', st)) : null, stockToBody: st ? r(Math.min(...grp.torso.filter((q, i) => i % 3 === 0).concat(uaR).map((q) => Math.hypot(q[0] - st[0], q[1] - st[1], q[2] - st[2])))) : null, stockFwd: st ? r(st[2] - shJ[2]) : null, stockSide: st ? r(st[0] - shJ[0]) : null, stockX: st ? r(st[0]) : null,
    muzzleY: r(mzL[1]), barrelYaw: Math.round(yawDeg), wristRY: r(wrR[1]), handsMid: [r((wrR[0] + wrL[0]) / 2), r((wrR[1] + wrL[1]) / 2), r((wrR[2] + wrL[2]) / 2 - ch[2])],
    elbowRtoTorso: r(elRtorso), elbowsBelowWrists: [r(wrR[1] - elR[1]), r(wrL[1] - elL[1])], elbowsOut: [r(elR[0] - shJ[0]), r(-elL[0] + loc(B.upperarm_l.getWorldPosition(new V3()))[0])],
    gunToGroin: r(gMin), leanDeg: Math.round(leanDeg), kneeL: Math.round(ckx.kneeL), kneeR: Math.round(ckx.kneeR), headPitch: Math.round(ckx.headPitch), useMW, nArm: grp.arm.length, nTorso: grp.torso.length, nLH: lh.length };
};

// 15.12: толщина рук (перекрут кожи): по сечениям, доля от позы привязки (__ARM('bind'))
// толщина рук по сечениям (кожа против осей костей): доля от толщины в покое; < 0.8 - рука «худеет» (перекрут)
window.__ARM = function (ref, hh) {
  const h = hh || (window.__pose ? __pose.h : __G.RACE.person[__G.RACE.me.id].hero), m = h.mesh, B = h.bones, V3 = h.root.position.constructor; m.updateMatrixWorld(true);
  const g = m.geometry, pa = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, bn = m.skeleton.bones.map(b => b.name);
  if (!window.__ARMV) { // вершины рук: какие кости в весах
    const L = { upperarm_l: [], lowerarm_l: [], upperarm_r: [], lowerarm_r: [] };
    for (let i = 0; i < pa.count; i++) { let bi = 0, bw = -1; for (let k = 0; k < 4; k++) { const w = sw.getComponent(i, k); if (w > bw) { bw = w; bi = si.getComponent(i, k); } } const n = bn[bi].replace(/_tw\d/, ''); if (L[n] && i % 2 === 0) L[n].push(i); }
    window.__ARMV = L;
  }
  const v = new V3(), out = {}, bind = ref === 'bind', S = m.skeleton, bix = (n) => S.bones.findIndex((x) => x.name === n);
  const bpos = (n) => { const M = S.boneInverses[bix(n)].clone().invert(); return new V3().setFromMatrixPosition(M); }; // сустав в позе привязки
  for (const seg of ['upperarm_l', 'lowerarm_l', 'upperarm_r', 'lowerarm_r']) {
    const sd = seg.slice(-1), cn = seg.startsWith('upper') ? 'lowerarm_' + sd : 'hand_' + sd;
    const a = bind ? bpos(seg) : B[seg].getWorldPosition(new V3()), b = bind ? bpos(cn) : B[cn].getWorldPosition(new V3());
    const ax = b.clone().sub(a), L = ax.length(); ax.normalize();
    const secs = [[], [], [], [], []];
    for (const i of __ARMV[seg]) { if (bind) v.fromBufferAttribute(pa, i); else { m.getVertexPosition(i, v); v.applyMatrix4(m.matrixWorld); } const d = v.clone().sub(a), t = d.dot(ax) / L; if (t < 0 || t >= 1) continue;
      const r = d.addScaledVector(ax, -d.dot(ax)).length(); secs[Math.min(4, Math.floor(t * 5))].push(r); }
    out[seg] = secs.map(s => s.length ? s.reduce((x, y) => x + y, 0) / s.length : 0);
  }
  if (!ref || bind) return out;
  const res = {}; let worst = 9;
  for (const k in out) { res[k] = out[k].map((x, i) => ref[k][i] ? +(x / ref[k][i]).toFixed(2) : 1); worst = Math.min(worst, ...res[k]); }
  return { ratio: res, worst };
};
