import test from 'node:test'; import assert from 'node:assert/strict';
import { UNITS } from '../src/data.js'; import { ACTS, CUE, MOVE, STANCE, cineOf, showRate } from '../src/cine.js'; import { KEYS, poseAt, spanOf } from '../src/motions.js';
const all = Object.entries(UNITS).flatMap(([id, u]) => [[id, 0, u.waza.kind], ...(u.evo || []).map((e, i) => [id, i + 1, e.waza.kind]), ...(u.peak ? [[id, 1, (u.peak.waza || u.waza).kind]] : [])]);
test('見せ場: 全員に 構えと動きの組があり、おなじ組は ない', () => { const seen = new Map(); for (const [id, f] of all) { const n = f ? id + (f + 1) : id, a = ACTS[n]; assert.ok(a, n); const [s, m] = a.split(' '); assert.ok(STANCE[s] && MOVE[m], `${n} ${a}`); assert.ok(!seen.has(a), `${n} と ${seen.get(a)}: ${a}`); seen.set(a, n); } });
test('見せ場: 時刻は前へ進み、大きく動き、とちゅうで とびとびにならず、元の姿勢へもどる', () => {
  for (const [id, f, kind] of all) { const m = cineOf(id, f, kind), end = spanOf(m, 'waza'); m.reduce((a, [t]) => { assert.ok(t > a, `${id}${f} ${t}`); return t; }, 0); assert.ok(end > 2.6 && end < 3.5, `${id}${f} 長さ ${end}`); let was = null, big = 0;
    for (let t = 0; t <= end; t += 0.01) { const z = { ...poseAt(m, 'waza', t) }; if (was) for (const n of KEYS) { assert.ok(Number.isFinite(z[n])); assert.ok(Math.abs(z[n] - was[n]) < (['ry', 'fx', 'fz'].includes(n) ? 0.75 : 0.42), `${id}${f} ${n} ${t.toFixed(2)}秒 ${was[n].toFixed(2)}→${z[n].toFixed(2)}`); } was = z; if (t < CUE.last) big = Math.max(big, Math.abs(z.ry) / 6, Math.abs(z.fx) / 6, Math.abs(z.fz) / 6, Math.abs(z.x), Math.abs(z.y), Math.abs(z.tw), Math.abs(z.rx), Math.abs(z.go)); } assert.ok(big > 0.3, `${id}${f} ${big}`);
    const z = poseAt(m, 'waza', end); for (const n of KEYS) assert.ok(Math.abs(['ry', 'fx', 'fz'].includes(n) ? Math.sin(z[n]) : z[n]) < 0.02, `${id}${f} ${n} ${z[n]}`); }
});
test('見せ場: 速さ', () => { assert.deepEqual([1, 2, 3].map((n) => showRate(n)), [1, 1.4, 2]); assert.ok(showRate(1, true) > 3); });
test('見せ場: 当たる前に 戦闘画面へもどり、だれに当たるか見る間がある', () => { assert.ok(CUE.last < CUE.back && CUE.bang - CUE.back > 0.35 && CUE.bang - CUE.back < 0.8); });
