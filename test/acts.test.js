import test from 'node:test'; import assert from 'node:assert/strict'; import { pick, WAZA_ACTS, SEAL_ACTS, HINTS, shape, follow, near, swipe, easy, glide } from '../src/acts.js';
test('操作: 全種類が出て、直前と同じ物はつづかない', () => { for (const l of [WAZA_ACTS, SEAL_ACTS]) { let last, seen = new Set(); for (let i = 0; i < 300; i++) { const k = pick(l, last); assert.notEqual(k, last); seen.add(last = k); } assert.equal(seen.size, l.length); } assert.ok(WAZA_ACTS.every((k) => HINTS.waza[k]) && SEAL_ACTS.every((k) => HINTS.seal[k])); });
test('操作: なぞる道は画面の中。道を外れると進まず、とばせない', () => { for (let i = 0; i < 60; i++) { const p = shape(); assert.ok(p.every(([x, y]) => Math.abs(x) < 90 && Math.abs(y) < 72)); let n = 0; for (let k = 1; k < p.length; k++) n = follow(p, n, p[k - 1], p[k]); assert.equal(n, p.length); assert.equal(follow(p, 0, [200, 200], [201, 201]), 0); assert.ok(follow(p, 0, p[0], p[0]) < p.length / 2); } });
test('操作: 輪の近さと、はらう向き', () => { assert.equal(near(1), 1); assert.ok(near(1.5) < 0.1); assert.ok(swipe(30, 2, 0) > 0.9 && swipe(-30, 0, 0) < 0 && swipe(0, -30, 2) > 0.9); });
// 手もとのぶれる指: 道から ずれ、ゆれ、とちゅうで はなす。それでも1回で とけること
test('かいふうのなぞり: 1本の道。ずれた指・ゆれる指・とぎれた指でも、とける', () => {
  for (let k = 0; k < 400; k++) {
    const p = easy(), dx = (Math.random() - 0.5) * 26, dy = (Math.random() - 0.5) * 26, w = Math.random() * 6, every = 2 + (k % 8), pts = p.filter((_, i) => !(i % every) || i === p.length - 1).map(([x, y], i) => [x + dx + Math.sin(i * w) * 12, y + dy + Math.cos(i * w * 1.3) * 12]);
    assert.ok(p.every(([x, y]) => Math.abs(x) < 80 && Math.abs(y) < 60)); if (k % 2) pts.reverse(); const seen = new Set([30]); let v = 0; pts.forEach((q, n) => { v = glide(p, seen, pts[n && n % 9 ? n - 1 : n], q); }); assert.equal(v, 1, `${k}: ${seen.size}／${p.length}`);
  }
});
test('かいふうのなぞり: ふれただけ・はなれた所・終わりだけでは、とけない', () => {
  for (let k = 0; k < 60; k++) { const p = easy(); for (const q of [[0, 0], p[0], p[30], p.at(-1)]) assert.ok(glide(p, new Set(), q, q) < 0.3); assert.equal(glide(p, new Set(), [190, 190], [-190, 190]), 0); assert.ok(glide(p, new Set(), p[0], p[30]) < 0.8, '半分では とけない'); }
});
