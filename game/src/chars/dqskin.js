// Этап 16: скиннинг двойными кватернионами (dual quaternion) для three.js - витрина models.html.
// Обычный скиннинг (LBS) смешивает матрицы костей: при повороте предплечья на 90-180° кожа у запястья сжимается в «фантик»,
// плечо при подъёме руки теряет объём. Двойные кватернионы смешивают сами повороты - объём сохраняется.
// dqPatch(material) - подмена кусков шейдера skinbase/skinnormal/skinning; uniform uDQ: 1 - кватернионы, 0 - как обычно (сравнение).
// skinCPU(mesh, out, dq) - те же формулы на процессоре (для замеров толщины рук по сечениям).
import * as THREE from 'three';

const GLSL_FN = /* glsl */`
vec4 dqQuat(mat3 m) {
  float t = m[0][0] + m[1][1] + m[2][2]; vec4 q;
  if (t > 0.0) { float s = sqrt(t + 1.0) * 2.0; q = vec4((m[1][2] - m[2][1]) / s, (m[2][0] - m[0][2]) / s, (m[0][1] - m[1][0]) / s, 0.25 * s); }
  else if (m[0][0] > m[1][1] && m[0][0] > m[2][2]) { float s = sqrt(1.0 + m[0][0] - m[1][1] - m[2][2]) * 2.0; q = vec4(0.25 * s, (m[1][0] + m[0][1]) / s, (m[2][0] + m[0][2]) / s, (m[1][2] - m[2][1]) / s); }
  else if (m[1][1] > m[2][2]) { float s = sqrt(1.0 + m[1][1] - m[0][0] - m[2][2]) * 2.0; q = vec4((m[1][0] + m[0][1]) / s, 0.25 * s, (m[2][1] + m[1][2]) / s, (m[2][0] - m[0][2]) / s); }
  else { float s = sqrt(1.0 + m[2][2] - m[0][0] - m[1][1]) * 2.0; q = vec4((m[2][0] + m[0][2]) / s, (m[2][1] + m[1][2]) / s, 0.25 * s, (m[0][1] - m[1][0]) / s); }
  return q;
}
vec4 dqMul(vec4 a, vec4 b) { return vec4(a.w * b.xyz + b.w * a.xyz + cross(a.xyz, b.xyz), a.w * b.w - dot(a.xyz, b.xyz)); }
vec3 dqRot(vec4 q, vec3 v) { return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
`;
const BASE = /* glsl */`
#ifdef USE_SKINNING
  mat4 boneMatX = getBoneMatrix( skinIndex.x );
  mat4 boneMatY = getBoneMatrix( skinIndex.y );
  mat4 boneMatZ = getBoneMatrix( skinIndex.z );
  mat4 boneMatW = getBoneMatrix( skinIndex.w );
  vec4 dq0 = vec4(0.0), dqE = vec4(0.0);
  {
    mat4 Ms[4]; Ms[0] = boneMatX; Ms[1] = boneMatY; Ms[2] = boneMatZ; Ms[3] = boneMatW;
    vec4 qr0 = dqQuat(mat3(boneMatX));
    for (int i = 0; i < 4; i++) {
      float w = skinWeight[i];
      vec4 r = dqQuat(mat3(Ms[i]));
      if (dot(r, qr0) < 0.0) w = -w;
      vec4 d = 0.5 * dqMul(vec4(Ms[i][3].xyz, 0.0), r);
      dq0 += w * r; dqE += w * d;
    }
    float ln = length(dq0); dq0 /= ln; dqE /= ln;
  }
#endif
`;
const NORMAL = /* glsl */`
#ifdef USE_SKINNING
  mat4 skinMatrix = mat4( 0.0 );
  skinMatrix += skinWeight.x * boneMatX;
  skinMatrix += skinWeight.y * boneMatY;
  skinMatrix += skinWeight.z * boneMatZ;
  skinMatrix += skinWeight.w * boneMatW;
  skinMatrix = bindMatrixInverse * skinMatrix * bindMatrix;
  vec3 nLBS = vec4( skinMatrix * vec4( objectNormal, 0.0 ) ).xyz;
  vec3 nDQ = mat3(bindMatrixInverse) * dqRot(dq0, mat3(bindMatrix) * objectNormal);
  objectNormal = mix(nLBS, nDQ, uDQ * dqw);
  #ifdef USE_TANGENT
    objectTangent = mix(vec4( skinMatrix * vec4( objectTangent, 0.0 ) ).xyz, mat3(bindMatrixInverse) * dqRot(dq0, mat3(bindMatrix) * objectTangent), uDQ * dqw);
  #endif
#endif
`;
const SKIN = /* glsl */`
#ifdef USE_SKINNING
  float kDQ = uDQ * dqw;
#endif
#ifdef USE_SKINNING
  vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
  vec4 skinned = vec4( 0.0 );
  skinned += boneMatX * skinVertex * skinWeight.x;
  skinned += boneMatY * skinVertex * skinWeight.y;
  skinned += boneMatZ * skinVertex * skinWeight.z;
  skinned += boneMatW * skinVertex * skinWeight.w;
  vec3 pDQ = dqRot(dq0, skinVertex.xyz) + 2.0 * (dq0.w * dqE.xyz - dqE.w * dq0.xyz + cross(dq0.xyz, dqE.xyz));
  transformed = mix(( bindMatrixInverse * skinned ).xyz, ( bindMatrixInverse * vec4(pDQ, 1.0) ).xyz, kDQ);
#endif
`;

export const DQ = { value: 1 };

/** доля кватернионов у вершины (атрибут dqw): 1 - рука, ноги, предплечье; 0 - где кожа делится между корпусом и рукой (плечо,
 *  подмышка): там у кватернионов известный «раздув» при больших углах (рукав торчит крыльями), обычный скиннинг с помощником
 *  плеча держит форму лучше. Переход плавный. */
export const DQ_SHOULDER = 0.45;   // доля кватернионов на плече (корпус + рука): 0 - раздув уходит, но плечо тоньше; 0,45 - середина
const ARM = /^(upperarm|lowerarm|hand|thumb|index|middle|ring|pinky)/;
export function dqWeights(geo, bones) {
  if (geo.attributes.dqw) return;
  const J = geo.attributes.skinIndex, W = attrF(geo.attributes.skinWeight), n = J.count, out = new Float32Array(n);
  const arm = bones.map((b) => ARM.test(b.name));
  for (let v = 0; v < n; v++) {
    let a = 0, t = 0; for (let k = 0; k < 4; k++) { const w = W[v * 4 + k]; if (arm[J.getComponent(v, k)]) a += w; else t += w; }
    const mix = Math.min(a, t) * 2, sm = Math.min(1, mix / 0.35) ** 2 * (3 - 2 * Math.min(1, mix / 0.35)); out[v] = 1 - sm * (1 - DQ_SHOULDER);
  }
  geo.setAttribute('dqw', new THREE.BufferAttribute(out, 1));
}

/** подменить скиннинг материала на двойные кватернионы (общая uniform DQ - переключатель для всей витрины) */
export function dqPatch(mat) {
  const prev = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh, r) => {
    if (prev) prev.call(mat, sh, r);
    sh.uniforms.uDQ = DQ;
    sh.vertexShader = sh.vertexShader
      .replace('#include <skinning_pars_vertex>', '#include <skinning_pars_vertex>\n#ifdef USE_SKINNING\nuniform float uDQ;\nattribute float dqw;\n' + GLSL_FN + '#endif\n')
      .replace('#include <skinbase_vertex>', BASE).replace('#include <skinnormal_vertex>', NORMAL).replace('#include <skinning_vertex>', SKIN);
  };
  const ck = mat.customProgramCacheKey ? mat.customProgramCacheKey.call(mat) : ''; mat.customProgramCacheKey = () => 'dq16' + ck;
  mat.needsUpdate = true;
  return mat;
}

// ---------- то же на процессоре ----------
const _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), _r = new THREE.Matrix3();
function mat3quat(e, o, out) { // e - элементы mat4 (по столбцам), o - смещение
  _m.fromArray(e, o); _q.setFromRotationMatrix(_m); out[0] = _q.x; out[1] = _q.y; out[2] = _q.z; out[3] = _q.w;
}
const FCACHE = new WeakMap();
/** атрибут -> Float32Array с учётом normalized (у старой модели веса uint8, нормали int8 - KHR_mesh_quantization) */
export function attrF(a) {
  let f = FCACHE.get(a); if (f) return f;
  const n = a.count * a.itemSize; f = new Float32Array(n);
  if (!a.normalized) f.set(a.array); else for (let i = 0; i < a.count; i++) for (let k = 0; k < a.itemSize; k++) f[i * a.itemSize + k] = a.getComponent(i, k);
  FCACHE.set(a, f); return f;
}
/** позиции кожи mesh (SkinnedMesh) в позе сейчас -> out (Float32Array N*3, в системе меша). dq - кватернионы или LBS */
export function skinCPU(mesh, out, dq) {
  const sk = mesh.skeleton; sk.update();
  const bm = sk.boneMatrices, g = mesh.geometry, P = attrF(g.attributes.position), J = g.attributes.skinIndex.array, W = attrF(g.attributes.skinWeight);
  const nb = sk.bones.length, Q = new Float32Array(nb * 4), D = new Float32Array(nb * 4);
  for (let b = 0; b < nb; b++) {
    mat3quat(bm, b * 16, Q.subarray(b * 4, b * 4 + 4));
    const tx = bm[b * 16 + 12], ty = bm[b * 16 + 13], tz = bm[b * 16 + 14], x = Q[b * 4], y = Q[b * 4 + 1], z = Q[b * 4 + 2], w = Q[b * 4 + 3];
    // 0.5 * (t, 0) * r
    D[b * 4] = 0.5 * (tx * w + ty * z - tz * y); D[b * 4 + 1] = 0.5 * (ty * w + tz * x - tx * z); D[b * 4 + 2] = 0.5 * (tz * w + tx * y - ty * x); D[b * 4 + 3] = -0.5 * (tx * x + ty * y + tz * z);
  }
  const bmx = mesh.bindMatrix.elements, bmi = mesh.bindMatrixInverse.elements, n = P.length / 3, DW = g.attributes.dqw ? g.attributes.dqw.array : null;
  for (let v = 0; v < n; v++) {
    const px0 = P[v * 3], py0 = P[v * 3 + 1], pz0 = P[v * 3 + 2];
    const px = bmx[0] * px0 + bmx[4] * py0 + bmx[8] * pz0 + bmx[12], py = bmx[1] * px0 + bmx[5] * py0 + bmx[9] * pz0 + bmx[13], pz = bmx[2] * px0 + bmx[6] * py0 + bmx[10] * pz0 + bmx[14];
    let ox = 0, oy = 0, oz = 0, lx = 0, ly = 0, lz = 0; const kq = dq ? (DW ? DW[v] : 1) : 0;
    for (let i = 0; i < 4; i++) {
      const w = W[v * 4 + i]; if (!w) continue; const o = J[v * 4 + i] * 16;
      lx += w * (bm[o] * px + bm[o + 4] * py + bm[o + 8] * pz + bm[o + 12]); ly += w * (bm[o + 1] * px + bm[o + 5] * py + bm[o + 9] * pz + bm[o + 13]); lz += w * (bm[o + 2] * px + bm[o + 6] * py + bm[o + 10] * pz + bm[o + 14]);
    }
    if (kq > 0) {
      let a0 = 0, a1 = 0, a2 = 0, a3 = 0, e0 = 0, e1 = 0, e2 = 0, e3 = 0; const b0 = J[v * 4] * 4;
      for (let i = 0; i < 4; i++) {
        let w = W[v * 4 + i]; if (!w) continue; const b = J[v * 4 + i] * 4;
        if (Q[b] * Q[b0] + Q[b + 1] * Q[b0 + 1] + Q[b + 2] * Q[b0 + 2] + Q[b + 3] * Q[b0 + 3] < 0) w = -w;
        a0 += w * Q[b]; a1 += w * Q[b + 1]; a2 += w * Q[b + 2]; a3 += w * Q[b + 3]; e0 += w * D[b]; e1 += w * D[b + 1]; e2 += w * D[b + 2]; e3 += w * D[b + 3];
      }
      const ln = Math.sqrt(a0 * a0 + a1 * a1 + a2 * a2 + a3 * a3); a0 /= ln; a1 /= ln; a2 /= ln; a3 /= ln; e0 /= ln; e1 /= ln; e2 /= ln; e3 /= ln;
      // поворот: p + 2 q x (q x p + w p)
      const cx = a1 * pz - a2 * py + a3 * px, cy = a2 * px - a0 * pz + a3 * py, cz = a0 * py - a1 * px + a3 * pz;
      ox = px + 2 * (a1 * cz - a2 * cy); oy = py + 2 * (a2 * cx - a0 * cz); oz = pz + 2 * (a0 * cy - a1 * cx);
      // перенос: 2 (w e.xyz - e.w q.xyz + q x e)
      ox += 2 * (a3 * e0 - e3 * a0 + a1 * e2 - a2 * e1); oy += 2 * (a3 * e1 - e3 * a1 + a2 * e0 - a0 * e2); oz += 2 * (a3 * e2 - e3 * a2 + a0 * e1 - a1 * e0);
      ox = lx + (ox - lx) * kq; oy = ly + (oy - ly) * kq; oz = lz + (oz - lz) * kq;
    } else { ox = lx; oy = ly; oz = lz; }
    out[v * 3] = bmi[0] * ox + bmi[4] * oy + bmi[8] * oz + bmi[12]; out[v * 3 + 1] = bmi[1] * ox + bmi[5] * oy + bmi[9] * oz + bmi[13]; out[v * 3 + 2] = bmi[2] * ox + bmi[6] * oy + bmi[10] * oz + bmi[14];
  }
  return out;
}
