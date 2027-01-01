import test from 'node:test';
import assert from 'node:assert/strict';
import * as Warp from '../src/warp.js';
import * as St from '../src/story.js';
import * as SL from '../src/sea.js';
import * as K from '../src/kuro.js';
import * as Y from '../src/yoi.js';
import * as R from '../src/rules.js';
import { MARKS } from '../src/land.js';

const at = (id) => { const s = R.newState(); St.fix(s); s.partner = 'chochiko'; s.story.last = id; s.seen = []; return s; }, ids = (s, p = { x: 0, z: 9 }) => Warp.list(s, p).map((l) => l.id);
test('ワープ: 行ったことのある土地だけが ならぶ。物語がすすむと ふえる', () => {
  assert.deepEqual(ids(at(null)), ['meguri']); assert.deepEqual(ids(at('c2-b')), ['meguri']); assert.deepEqual(ids(at('c2-p')), ['meguri', 'kuro']);
  const s = at('c4-b'); assert.ok(!ids(s).includes('kaze')); s.story.last = 'c4-p'; assert.ok(ids(s).includes('kaze')); delete s.been; assert.ok(ids(s).includes('kaze'), '前からの記録でも');
});
test('ワープ: どの行き先も、立てる場所で、その土地の中', () => {
  const s = at('c6-end'); s.seen = MARKS.map((m) => m.id);
  for (const l of Warp.LANDS) for (const q of l.stops) { assert.ok(l.on(q.x), `${l.id} ${q.id}`); assert.equal(Warp.landOf(q.x), l); const p = { x: q.x, z: q.z }, r = SL.onSea(q.x) ? SL.resolve(p) : K.onKuro(q.x) ? K.resolve(p, 0.36) : Y.onYoi(q.x) ? Y.resolve(p, 0.36) : p; assert.ok(Math.hypot(r.x - q.x, r.z - q.z) < 0.3, `${q.id} ${r.x - q.x} ${r.z - q.z}`); assert.ok(Number.isFinite(q.rot)); }
  const all = Warp.LANDS.flatMap((l) => l.stops.map((q) => q.id)); assert.equal(new Set(all).size, all.length);
});
test('ワープ: 歩いて着いた所だけ 1度ずつ おぼえる。もくてきに近い行き先に しるしが付く', () => {
  const s = at('c6-end'), l = SL.LANDS.kaze, p = { x: l.x, z: 31 }; assert.equal(Warp.visit(s, p).id, 'kaze'); while (Warp.visit(s, p)); assert.deepEqual(s.been, ['kaze', 'kaze:sato']);
  const g = Warp.list(s, { x: 0, z: 9 }, [{ x: l.x, z: 24 }]).find((q) => q.id === 'kaze'); assert.ok(g.goal); assert.deepEqual(g.stops.filter((q) => q.goal).map((q) => q.id), ['kaze:sato']); assert.equal(Warp.visit(s, { x: 0, z: 9 }), null);
});
