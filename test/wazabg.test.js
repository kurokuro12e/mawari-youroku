import test from 'node:test'; import assert from 'node:assert/strict'; import { ACTS } from '../src/cine.js'; import { SCENES, GIANTS, EFFECT, effectOf, keyOf } from '../src/wazabg.js'; import { UNITS } from '../src/data.js';
test('わざの専用の景色: 全部の姿に1つずつあり、うしろのしるしは 技ごとに ちがう', () => {
  assert.deepEqual(Object.keys(SCENES).sort(), Object.keys(ACTS).sort()); const g = Object.values(SCENES).map((q) => q[9]); assert.equal(new Set(g).size, g.length); for (const [k, q] of Object.entries(SCENES)) { assert.equal(q.length, 11, k); assert.ok(GIANTS[q[9]], k); assert.ok(['spin', 'rise', 'slam', 'sway'].includes(q[10]), k); }
  assert.equal(new Set(Object.values(SCENES).map((q) => q.slice(0, 3).join())).size, g.length); assert.equal(keyOf('enten', 1), 'enten2'); assert.equal(keyOf('quadra', 1), 'quadra');
});
test('わざの効果の ひとことが、全部の技に出る', () => { for (const u of Object.values(UNITS)) for (const w of [u.waza, ...(u.evo || []).map((e) => e.waza), ...(u.peak ? [u.peak.waza] : [])]) { assert.ok(effectOf(w), w.name); assert.ok(effectOf(w).length <= 18); } assert.match(effectOf(UNITS.houou.waza), /ふっかつ/); assert.ok(EFFECT.one); });
// 本物の絵の道具のかわりに、まちがった数（NaN）が 入っていないかを見る
test('わざの景色の絵: おかしな数が まじらない', () => {
  const num = (l, n) => l.flat(3).forEach((v) => typeof v === 'number' && assert.ok(Number.isFinite(v), n)); for (const [n, f] of Object.entries(GIANTS)) { let c = 0; const g = new Proxy({}, { get: (_, k) => (k === 'createLinearGradient' || k === 'createRadialGradient' ? (...l) => (num(l, n), { addColorStop() {} }) : (...l) => { c++; num(l, n); }), set: () => true }); f(g); assert.ok(c > 15, n); }
});
