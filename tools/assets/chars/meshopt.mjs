// Помощник build.py на node (meshoptimizer, MIT):
//   node meshopt.mjs simplify <job.json>   - упростить сетки: {items:[{pos, idx, target, err, out}]} (файлы float32/uint32)
//   node meshopt.mjs pack <manifest.json> <out.bin> - сжать буферы кодеком meshopt и собрать kit.bin
// Формат kit.bin: 'GKIT' | u32 версия | u32 длина JSON | JSON | выравнивание до 4 | данные.
// В JSON у каждого буфера {o: смещение, n: байт сжатых, c: число элементов, s: размер элемента, m: 'v'|'i'|'r'}:
//   'v' - вершинный кодек (decodeVertexBuffer), 'i' - индексы (decodeIndexBuffer), 'r' - без сжатия.
import fs from 'node:fs';
import path from 'node:path';
import { MeshoptSimplifier, MeshoptEncoder } from 'meshoptimizer';

const [, , mode, a1, a2] = process.argv;
await MeshoptSimplifier.ready; await MeshoptEncoder.ready;

function readF32(f) { const b = fs.readFileSync(f); return new Float32Array(b.buffer, b.byteOffset, b.byteLength / 4); }
function readU32(f) { const b = fs.readFileSync(f); return new Uint32Array(b.buffer, b.byteOffset, b.byteLength / 4); }

if (mode === 'simplify') {
  const job = JSON.parse(fs.readFileSync(a1, 'utf8')), dir = path.dirname(a1);
  for (const it of job.items) {
    const pos = readF32(path.join(dir, it.pos)), idx = readU32(path.join(dir, it.idx));
    const target = Math.max(3, Math.floor(it.target / 3) * 3);
    // LockBorder не нужен: швы UV (вершины-двойники) meshopt держит сам
    const [res, err] = MeshoptSimplifier.simplify(idx, pos, 3, target, it.err || 0.05, it.flags || []);
    fs.writeFileSync(path.join(dir, it.out), Buffer.from(res.buffer, res.byteOffset, res.byteLength));
    console.log('simplify', it.out, idx.length / 3, '->', res.length / 3, 'err', err.toFixed(4));
  }
} else if (mode === 'reorder') {
  // порядок вершин и треугольников для кэша и сжатия: {items:[{idx, n, out}]} -> out: remap (u32, старый->новый) + индексы
  const job = JSON.parse(fs.readFileSync(a1, 'utf8')), dir = path.dirname(a1);
  for (const it of job.items) {
    const idx = new Uint32Array(readU32(path.join(dir, it.idx)));
    const [remap, unique] = MeshoptEncoder.reorderMesh(idx, true, true);
    fs.writeFileSync(path.join(dir, it.out + '_remap.bin'), Buffer.from(remap.buffer, remap.byteOffset, remap.byteLength));
    fs.writeFileSync(path.join(dir, it.out + '_idx.bin'), Buffer.from(idx.buffer, idx.byteOffset, idx.byteLength));
    console.log('reorder', it.out, it.n, '->', unique);
  }
} else if (mode === 'pack') {
  const man = JSON.parse(fs.readFileSync(a1, 'utf8')), dir = path.dirname(a1);
  const chunks = []; let off = 0;
  for (const b of man.buffers) {
    const raw = fs.readFileSync(path.join(dir, b.file));
    const u8 = new Uint8Array(raw.buffer, raw.byteOffset, raw.byteLength);
    let enc;
    if (b.m === 'v') enc = MeshoptEncoder.encodeVertexBuffer(u8, b.c, b.s);
    else if (b.m === 'i') { const ib = new Uint32Array(u8.buffer.slice(u8.byteOffset, u8.byteOffset + u8.byteLength)); enc = MeshoptEncoder.encodeIndexBuffer(new Uint8Array(ib.buffer), ib.length, 4); }
    else enc = u8;
    const pad = (4 - (enc.length % 4)) % 4;
    b.o = off; b.n = enc.length; delete b.file;
    chunks.push(enc); if (pad) chunks.push(new Uint8Array(pad));
    off += enc.length + pad;
  }
  const json = Buffer.from(JSON.stringify(man.header ? Object.assign(man.header, { buffers: man.buffers }) : { buffers: man.buffers }), 'utf8');
  const jpad = (4 - ((12 + json.length) % 4)) % 4;
  const head = Buffer.alloc(12); head.write('GKIT', 0, 'latin1'); head.writeUInt32LE(1, 4); head.writeUInt32LE(json.length + jpad, 8);
  const out = Buffer.concat([head, json, Buffer.alloc(jpad, 0x20), ...chunks.map((c) => Buffer.from(c.buffer, c.byteOffset, c.byteLength))]);
  fs.writeFileSync(a2, out);
  const raw = man.buffers.reduce((s, b) => s + b.c * b.s, 0);
  console.log('kit', a2, (out.length / 1024).toFixed(1) + ' КБ (сырых ' + (raw / 1024).toFixed(1) + ' КБ)');
} else {
  console.error('usage: node meshopt.mjs simplify job.json | pack manifest.json out.bin'); process.exit(1);
}
