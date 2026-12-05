// Этап 14: быстрее отсечение экземпляров в пачках (THREE.BatchedMesh, three r187).
//
// three на КАЖДЫЙ проход (основной, тени, отражение) для КАЖДОГО экземпляра читает его матрицу из текстуры, берёт рамку
// детали и переносит её матрицей - в городе это тысячи экземпляров (фасадные детали 9 000, дома, знаковые места, поток),
// ~1,3 мс процессора на кадр на «Высоко». И каждый раз заново заливает в видеокарту текстуру списка видимых.
// Здесь - то же отсечение с теми же числами (сфера экземпляра в координатах пачки, те же 6 плоскостей, то же сравнение),
// но сфера экземпляра считается один раз и пересчитывается, только когда экземпляр поменялся (setMatrixAt, setGeometryIdAt,
// addInstance, setGeometryAt); список видимых заливается, только если он изменился. Путь с сортировкой (sortObjects) -
// прежний, код three. Подключается один раз при загрузке (boot/pre.js) и действует на все пачки.
import { BatchedMesh, Frustum, Matrix4, Sphere } from 'three';

const P = BatchedMesh.prototype;
if (!P.__fastCull) {
  P.__fastCull = true;
  const orig = P._updateDrawParameters;
  const _frustum = new Frustum(), _matrix = new Matrix4(), _sphere = new Sphere(), _inst = new Matrix4();

  function dirtyAll(bm) { if (bm._bcD) bm._bcD.fill(1); }
  function ensure(bm) {
    const n = bm._instanceInfo.length;
    if (!bm._bcD || bm._bcD.length < n) {
      const cap = Math.max(n, 16), D = new Uint8Array(cap), S = new Float64Array(cap * 4);
      D.fill(1); bm._bcD = D; bm._bcS = S;
    }
  }
  const setM = P.setMatrixAt;
  P.setMatrixAt = function (id, m) { const r = setM.call(this, id, m); if (this._bcD && id < this._bcD.length) this._bcD[id] = 1; return r; };
  const setG = P.setGeometryIdAt;
  P.setGeometryIdAt = function (id, g) { const r = setG.call(this, id, g); if (this._bcD && id < this._bcD.length) this._bcD[id] = 1; return r; };
  const addI = P.addInstance;
  P.addInstance = function (g) { const id = addI.call(this, g); if (this._bcD && id < this._bcD.length) this._bcD[id] = 1; return id; };
  const setGeo = P.setGeometryAt;
  P.setGeometryAt = function (gid, geo) { const r = setGeo.call(this, gid, geo); dirtyAll(this); return r; };

  P._updateDrawParameters = function (camera, geometry, material, drawFormat = 'multiDraw') {
    // сортировка, «ничего не нужно», XR-камера - как в three
    if (this.sortObjects || !this.perObjectFrustumCulled || camera.isArrayCamera) {
      if (this._bcLastTex) this._bcLastTex = null; // список в текстуре мог поменяться - сравнение заново
      return orig.call(this, camera, geometry, material, drawFormat);
    }
    ensure(this);
    const index = geometry.getIndex();
    let bytesPerElement = index === null ? 1 : index.array.BYTES_PER_ELEMENT;
    let multiDrawMultiplier = 1;
    if (material.wireframe) { multiDrawMultiplier = 2; bytesPerElement = geometry.attributes.position.count > 65535 ? 4 : 2; }
    const instanceInfo = this._instanceInfo, multiDrawStarts = this._multiDrawStarts, multiDrawCounts = this._multiDrawCounts;
    const mergedDrawStarts = this._mergedDrawStarts, mergedDrawCounts = this._mergedDrawCounts, mergedDrawInstanceCounts = this._mergedDrawInstanceCounts;
    const geometryInfoList = this._geometryInfo, indirectTexture = this._indirectTexture, indirectArray = indirectTexture.image.data;
    const D = this._bcD, S = this._bcS;
    _matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(this.matrixWorld);
    const frustum = _frustum.setFromProjectionMatrix(_matrix, camera.coordinateSystem, camera.reversedDepth);
    const pl = frustum.planes;
    const n0x = pl[0].normal.x, n0y = pl[0].normal.y, n0z = pl[0].normal.z, c0 = pl[0].constant;
    const n1x = pl[1].normal.x, n1y = pl[1].normal.y, n1z = pl[1].normal.z, c1 = pl[1].constant;
    const n2x = pl[2].normal.x, n2y = pl[2].normal.y, n2z = pl[2].normal.z, c2 = pl[2].constant;
    const n3x = pl[3].normal.x, n3y = pl[3].normal.y, n3z = pl[3].normal.z, c3 = pl[3].constant;
    const n4x = pl[4].normal.x, n4y = pl[4].normal.y, n4z = pl[4].normal.z, c4 = pl[4].constant;
    const n5x = pl[5].normal.x, n5y = pl[5].normal.y, n5z = pl[5].normal.z, c5 = pl[5].constant;
    let multiDrawCount = 0, mergedDrawCount = 0;
    for (let i = 0, l = instanceInfo.length; i < l; i++) {
      const info = instanceInfo[i];
      if (!info.visible || !info.active) continue;
      const geometryId = info.geometryIndex, k = i * 4;
      if (D[i]) { // сфера экземпляра - как в three: рамка детали, перенесённая матрицей экземпляра
        this.getMatrixAt(i, _inst); this.getBoundingSphereAt(geometryId, _sphere).applyMatrix4(_inst);
        S[k] = _sphere.center.x; S[k + 1] = _sphere.center.y; S[k + 2] = _sphere.center.z; S[k + 3] = _sphere.radius; D[i] = 0;
      }
      const x = S[k], y = S[k + 1], z = S[k + 2], nr = -S[k + 3];
      // Frustum.intersectsSphere: расстояние до любой плоскости < -радиус -> вне
      if (n0x * x + n0y * y + n0z * z + c0 < nr || n1x * x + n1y * y + n1z * z + c1 < nr || n2x * x + n2y * y + n2z * z + c2 < nr ||
          n3x * x + n3y * y + n3z * z + c3 < nr || n4x * x + n4y * y + n4z * z + c4 < nr || n5x * x + n5y * y + n5z * z + c5 < nr) continue;
      const geometryInfo = geometryInfoList[geometryId];
      const start = geometryInfo.start * bytesPerElement * multiDrawMultiplier, count = geometryInfo.count * multiDrawMultiplier;
      if (drawFormat === 'merged') {
        if (mergedDrawCount > 0 && mergedDrawStarts[mergedDrawCount - 1] === start && mergedDrawCounts[mergedDrawCount - 1] === count) mergedDrawInstanceCounts[mergedDrawCount - 1]++;
        else { mergedDrawStarts[mergedDrawCount] = start; mergedDrawCounts[mergedDrawCount] = count; mergedDrawInstanceCounts[mergedDrawCount] = 1; mergedDrawCount++; }
      } else { multiDrawStarts[multiDrawCount] = start; multiDrawCounts[multiDrawCount] = count; }
      indirectArray[multiDrawCount] = i;
      multiDrawCount++;
    }
    // список видимых в видеокарту - только если он не тот, что уже там
    let same = this._bcLastTex === indirectTexture && this._bcLastN === multiDrawCount;
    const L = this._bcLast && this._bcLast.length >= multiDrawCount ? this._bcLast : (this._bcLast = new Uint32Array(Math.max(multiDrawCount, indirectArray.length)));
    if (same) for (let i = 0; i < multiDrawCount; i++) if (L[i] !== indirectArray[i]) { same = false; break; }
    if (!same) { for (let i = 0; i < multiDrawCount; i++) L[i] = indirectArray[i]; this._bcLastN = multiDrawCount; this._bcLastTex = indirectTexture; indirectTexture.needsUpdate = true; }
    this._multiDrawCount = multiDrawCount;
    this._mergedDrawCount = mergedDrawCount;
    this._multiDrawBytesPerElement = bytesPerElement;
    this._visibilityChanged = false;
  };
}
