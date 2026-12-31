// モデル（glb）を、見た目を変えずに小さくする。ビルドのときだけ使い、public/models の元は変えない（vite.config.js と tools/single.mjs から呼ぶ）
// 頂点と面の並べかえ → meshoptimizer（公式・MIT）で圧縮。読む側は Three.js に付いている MeshoptDecoder
import { MeshoptEncoder as E } from 'meshoptimizer'; import { createHash } from 'node:crypto'; import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
const TYPE = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, NC = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }, VER = 'v3', EXT = 'KHR_meshopt_compression';
const bytes = (a) => new Uint8Array(a.buffer, a.byteOffset, a.byteLength);
await E.ready;
export function pack(src) {
  const n = src.readUInt32LE(12), j = JSON.parse(src.subarray(20, 20 + n)), bin = src.subarray(28 + n), out = [], views = []; let at = 0, whole = 0;
  const view = (v) => bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength);
  const put = (b) => { const o = at; out.push(Buffer.from(b)); at += b.length; const k = (4 - at % 4) % 4; if (k) { out.push(Buffer.alloc(k)); at += k; } return o; };
  // そのまま入れる / 圧縮して入れる
  const raw = (b, target) => views.push({ buffer: 0, byteOffset: put(b), byteLength: b.length, ...(target && { target }) }) - 1;
  const tight = (b, count, stride, mode, target, filter) => { const c = E.encodeGltfBuffer(b, count, stride, mode, 1), v = { buffer: 1, byteOffset: whole, byteLength: count * stride, ...(mode === 'ATTRIBUTES' && target && { byteStride: stride }), ...(target && { target }), extensions: { [EXT]: { buffer: 0, byteOffset: put(c), byteLength: c.length, byteStride: stride, count, mode, ...(filter && { filter }) } } }; whole += count * stride; return views.push(v) - 1; };
  const read = (i) => { const a = j.accessors[i], T = TYPE[a.componentType], c = NC[a.type], r = new T(a.count * c); if (a.bufferView !== undefined) { const v = j.bufferViews[a.bufferView], b = view(v), st = v.byteStride || c * T.BYTES_PER_ELEMENT, o = a.byteOffset || 0, dv = Buffer.from(b); const all = bytes(r), w = c * T.BYTES_PER_ELEMENT; for (let k = 0; k < a.count; k++) all.set(dv.subarray(o + k * st, o + k * st + w), k * w); } return r; };
  // 使われ方を集める
  const prims = (j.meshes || []).flatMap((m) => m.primitives), used = new Map(), kind = new Map();
  for (const p of prims) { for (const [k, i] of Object.entries(p.attributes)) { kind.set(i, k); used.set(i, (used.get(i) || 0) + 1); } if (p.indices !== undefined) { kind.set(p.indices, 'INDEX'); used.set(p.indices, (used.get(p.indices) || 0) + 1); } for (const t of p.targets || []) for (const [k, i] of Object.entries(t)) { kind.set(i, 'M_' + k); used.set(i, (used.get(i) || 0) + 1); } }
  const data = new Map();                                       // 並べかえたあとの中身
  for (const p of prims) {
    if (p.indices === undefined || (p.mode ?? 4) !== 4) continue; const at = Object.values(p.attributes), mt = (p.targets || []).flatMap((t) => Object.values(t)), all = [...at, ...mt]; if ([p.indices, ...all].some((i) => used.get(i) > 1 || j.accessors[i].sparse)) continue;
    const ix = Uint32Array.from(read(p.indices)), nv = j.accessors[p.attributes.POSITION].count, [remap, unique] = E.reorderMesh(ix, true, true);
    if (unique !== nv) continue;                                   // 使われていない頂点があるときは、数を変えないよう そのまま
    for (const i of all) { const a = read(i), c = NC[j.accessors[i].type], b = new a.constructor(a.length); for (let k = 0; k < nv; k++) for (let q = 0; q < c; q++) b[remap[k] * c + q] = a[k * c + q]; data.set(i, b); } data.set(p.indices, ix);
  }
  const old = new Map(), plain = (i) => { if (!old.has(i)) old.set(i, raw(view(j.bufferViews[i]), j.bufferViews[i].target)); return old.get(i); };
  j.accessors.forEach((a, i) => {
    const k = kind.get(i), T = TYPE[a.componentType], c = NC[a.type];
    if (a.bufferView === undefined || a.sparse || !k) { if (a.bufferView !== undefined) { const v = j.bufferViews[a.bufferView]; if (a.sparse || v.byteStride) a.bufferView = plain(a.bufferView); else { const r = read(i); a.bufferView = raw(bytes(r)); delete a.byteOffset; } } if (a.sparse) for (const s of [a.sparse.indices, a.sparse.values]) s.bufferView = plain(s.bufferView); return; }
    const d = data.get(i) || read(i); delete a.byteOffset;
    if (k === 'INDEX') { const w = T === Uint32Array ? 4 : 2, ix = w === 4 ? Uint32Array.from(d) : Uint16Array.from(d); a.componentType = w === 4 ? 5125 : 5123; a.bufferView = a.count % 3 ? raw(bytes(ix), 34963) : tight(bytes(ix), a.count, w, 'TRIANGLES', 34963); return; }
    if (T === Float32Array) {                                       // 小数は、見えない桁を落とす。位置は約3万分の1、向きは約4千分の1
      const bits = /NORMAL|TANGENT/.test(k) ? 12 : /WEIGHTS/.test(k) ? 12 : 16; a.bufferView = tight(E.encodeFilterExp(d, a.count, c * 4, bits, /POSITION/.test(k) ? 'SharedComponent' : 'Separate'), a.count, c * 4, 'ATTRIBUTES', 34962, 'EXPONENTIAL'); return;
    }
    const size = T.BYTES_PER_ELEMENT, w = Math.ceil(c * size / 4) * 4, b = new Uint8Array(a.count * w), v = new T(b.buffer); for (let q = 0; q < a.count; q++) for (let e = 0; e < c; e++) { let x = d[q * c + e]; if (/NORMAL/.test(k) && size === 2) x = Math.max(-32767, Math.min(32767, Math.round(x / 16) * 16)); v[q * w / size + e] = x; }
    a.bufferView = tight(b, a.count, w, 'ATTRIBUTES', 34962);
  });
  for (const m of j.images || []) if (m.bufferView !== undefined) m.bufferView = plain(m.bufferView);
  j.bufferViews = views; j.buffers = [{ byteLength: at }, { byteLength: whole, extensions: { [EXT]: { fallback: true } } }]; j.extensionsUsed = [...new Set([...(j.extensionsUsed || []), EXT])]; j.extensionsRequired = [...new Set([...(j.extensionsRequired || []), EXT])];
  let js = Buffer.from(JSON.stringify(j)); js = Buffer.concat([js, Buffer.alloc((4 - js.length % 4) % 4, 32)]); const body = Buffer.concat(out), h = Buffer.alloc(20), g = Buffer.alloc(8); h.write('glTF'); h.writeUInt32LE(2, 4); h.writeUInt32LE(28 + js.length + body.length, 8); h.writeUInt32LE(js.length, 12); h.write('JSON', 16); g.writeUInt32LE(body.length, 0); g.writeUInt32LE(0x004e4942, 4);
  return Buffer.concat([h, js, g, body]);
}
// 同じ中身なら、前に作ったものを使う
export function packed(path) { const b = readFileSync(path), dir = 'node_modules/.cache/pack', f = `${dir}/${createHash('sha1').update(VER).update(b).digest('hex')}.glb`; if (existsSync(f)) return readFileSync(f); mkdirSync(dir, { recursive: true }); const r = pack(b); writeFileSync(f, r); return r; }
