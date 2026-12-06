// Этап 16.9: распаковать kit.bin (скелеты и клипы UAL/CMU игры) для tools/hero16/clips16.py:
//   node tools/hero16/kitdump.mjs game/src/assets/chars/kit.bin <папка>  ->  head.json, Q.i16 (повороты), T.f32 (таз)
import fs from 'node:fs';
import path from 'node:path';
import { MeshoptDecoder } from '../../game/node_modules/three/examples/jsm/libs/meshopt_decoder.module.js';

const [, , src, out] = process.argv;
await MeshoptDecoder.ready;
const buf = fs.readFileSync(src), ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), dv = new DataView(ab);
if (dv.getUint32(0, true) !== 0x54494b47) throw new Error('не kit.bin');
const jl = dv.getUint32(8, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(ab, 12, jl))), base = 12 + jl, B = head.buffers;
function get(k) {
  const b = B[k], s = new Uint8Array(ab, base + b.o, b.n), o = new Uint8Array(b.c * b.s);
  if (b.m === 'v') MeshoptDecoder.decodeVertexBuffer(o, b.c, b.s, s); else if (b.m === 'i') MeshoptDecoder.decodeIndexBuffer(o, b.c, 4, s); else o.set(s);
  return o;
}
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, 'Q.i16'), get(head.rotBuf)); fs.writeFileSync(path.join(out, 'T.f32'), get(head.pelBuf));
fs.writeFileSync(path.join(out, 'head.json'), JSON.stringify({ clips: head.clips, skel: Object.fromEntries(Object.entries(head.skel).map(([k, s]) => [k, { names: s.names, parent: s.parent, t: s.t, r: s.r }])) }));
console.log('клипов', head.clips.length, 'кадров всего', head.clips.reduce((a, c) => a + c.n, 0));
