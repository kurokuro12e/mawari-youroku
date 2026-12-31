// ビルドで小さくしたモデルが、元と同じ形・色・骨の重みのままか、三角形ごとに照らし合わせる
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, readdirSync } from 'node:fs';
import { MeshoptDecoder as D } from 'three/examples/jsm/libs/meshopt_decoder.module.js'; import { pack } from '../tools/pack.mjs';
const TYPE = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, NC = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
function open(b) {
  const n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n)), bin = b.subarray(28 + n), views = j.bufferViews.map((v) => { const x = v.extensions?.KHR_meshopt_compression; if (!x) return bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength); const r = new Uint8Array(x.count * x.byteStride); D.decodeGltfBuffer(r, x.count, x.byteStride, bin.subarray(x.byteOffset, x.byteOffset + x.byteLength), x.mode, x.filter); return r; });
  const acc = (i) => { const a = j.accessors[i], T = TYPE[a.componentType], c = NC[a.type], v = j.bufferViews[a.bufferView], w = c * T.BYTES_PER_ELEMENT, st = v.byteStride || w, r = new T(a.count * c), u = new Uint8Array(r.buffer), s = views[a.bufferView]; for (let k = 0; k < a.count; k++) u.set(s.subarray((a.byteOffset || 0) + k * st, (a.byteOffset || 0) + k * st + w), k * w); return { r, c, n: a.count }; };
  return { j, acc };
}
const list = ['', 'youkai/'].flatMap((s) => readdirSync('public/models/' + s).filter((f) => f.endsWith('.glb')).map((f) => s + f));
await D.ready;
for (const f of list) test(`${f} は、小さくしても同じ形`, () => {
  const src = readFileSync('public/models/' + f), small = pack(src), A = open(src), B = open(small); assert.ok(small.length < src.length * 0.75, `小さくなる ${small.length}/${src.length}`);
  assert.equal(JSON.stringify(B.j.nodes), JSON.stringify(A.j.nodes)); assert.equal(B.j.animations?.length, A.j.animations?.length);
  A.j.meshes.forEach((m, mi) => m.primitives.forEach((p, pi) => {
    const q = B.j.meshes[mi].primitives[pi], names = Object.keys(p.attributes), side = (M, z) => { const ix = M.acc(z.indices).r, at = names.map((k) => [k, M.acc(z.attributes[k])]); for (const [i, t] of (z.targets || []).entries()) for (const k of Object.keys(t)) if (M.j.accessors[t[k]].bufferView !== undefined && !M.j.accessors[t[k]].sparse) at.push(['M' + i + k, M.acc(t[k])]); return { ix, at }; }, a = side(A, p), b = side(B, q);
    assert.equal(b.ix.length, a.ix.length); assert.deepEqual(b.at.map((x) => x[0]), a.at.map((x) => x[0]));
    // 三角形の順番は変わるので、丸めた値の合計（向きつき）を比べる。ずれ・抜け・裏返りがあれば合わない
    const sum = ({ ix, at }) => at.map(([k, { r, c }]) => { const s = new Float64Array(c * 3); for (let t = 0; t < ix.length; t += 3) for (let e = 0; e < c; e++) { const x = r[ix[t] * c + e], y = r[ix[t + 1] * c + e], z = r[ix[t + 2] * c + e], g = (e + 1) % c, X = r[ix[t] * c + g], Y = r[ix[t + 1] * c + g], Z = r[ix[t + 2] * c + g]; s[e] += x + y + z; s[c + e] += x * x + y * y + z * z; s[2 * c + e] += x * Y - X * y + y * Z - Y * z + z * X - Z * x; } return [k, s, r instanceof Float32Array ? 1 : /NORMAL/.test(k) ? 32767 : r instanceof Int16Array ? 32767 : 255]; }), sa = sum(a), sb = sum(b), n = a.ix.length;
    sa.forEach(([k, s, one], i) => s.forEach((v, e) => { const u = e < s.length / 3 ? one : one * one, big = /POSITION/.test(k) && one === 1 ? 60 : 1; assert.ok(Math.abs(v - sb[i][1][e]) / n / u / big < 4e-4, `${f} ${k} ${e}: ${v / n / u} と ${sb[i][1][e] / n / u}`); }));
  }));
});
