// 全員のモデルに骨が入り、面が正しく結びついているか
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { UNITS } from '../src/data.js'; import { FX, poseAt, motionOf, spanOf, KEYS } from '../src/motions.js';
const dir = new URL('../public/models/youkai/', import.meta.url), keys = [...Object.keys(UNITS).flatMap((id) => ['', ...(UNITS[id].evo || []).map((_, i) => i + 2)].map((f) => id + f)), 'kazenushi'];
const read = (k) => { const b = fs.readFileSync(new URL(k + '.glb', dir)), n = b.readUInt32LE(12); return { j: JSON.parse(b.subarray(20, 20 + n)), bin: b.subarray(28 + n) }; };
test('全員に骨があり、重みの合計が1で、背骨と体がつながっている', () => {
  for (const k of new Set(keys)) {
    const { j, bin } = read(k), names = j.nodes.filter((n) => n.mesh === undefined).map((n) => n.name); assert.equal(j.skins?.length, 1, k); assert.ok(names.includes('root') && names.includes('sp0') && names.length >= 9, k + ' ' + names);
    assert.equal(new Set(names).size, names.length, k); assert.equal(j.skins[0].joints.length, names.length, k);
    const m = j.meshes.find((q) => q.name === k).primitives[0].attributes, w = j.accessors[m.WEIGHTS_0], q = j.accessors[m.JOINTS_0], wo = j.bufferViews[w.bufferView].byteOffset, qo = j.bufferViews[q.bufferView].byteOffset, used = new Set();
    for (let i = 0; i < w.count; i++) { let s = 0; for (let c = 0; c < 4; c++) { const v = bin[wo + i * 4 + c], b = bin[qo + i * 4 + c]; s += v; assert.ok(b < names.length, k); if (v > 100) used.add(b); } assert.equal(s, 255, k); }
    assert.ok(used.size >= 5, k + ' 使われる骨が少ない');
    for (const n of j.nodes) if (n.mesh !== undefined) assert.ok(n.skin === 0 || names.includes(n.extras?.bone), k + ' ' + n.name);
  }
});
test('攻撃と必殺技は、どの姿でもおわりに元の姿勢へもどる', () => {
  for (const id of [...Object.keys(UNITS), 'kazenushi']) for (const kind of ['attack', 'waza']) for (let f = 0; f <= (UNITS[id]?.evo?.length || 0); f++) {
    const m = motionOf(kind, id, f), end = spanOf(m, kind), z = poseAt(m, kind, end); for (const n of KEYS) { const v = ['ry', 'fx', 'fz'].includes(n) ? Math.sin(z[n]) : z[n]; assert.ok(Math.abs(v) < 0.02, `${id}${f} ${kind} ${n} ${v}`); }
  }
});
test('技の粒は、描ける種類だけを使う（ない種類だと、攻撃した瞬間に戦闘が止まる）', () => {
  const src = fs.readFileSync(new URL('../src/fx.js', import.meta.url), 'utf8'); for (const [id, [k]] of Object.entries(FX)) assert.ok(new RegExp(`\\b${k}: \\(g\\)`).test(src), `${id}: ${k}`);
  for (const id of Object.keys(UNITS)) assert.ok(FX[id], id);
});
