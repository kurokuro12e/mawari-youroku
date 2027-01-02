import test from 'node:test'; import assert from 'node:assert/strict';
import { BASE, speedOf, nextSpeed, paceOf } from '../src/pace.js'; import * as R from '../src/rules.js'; import { encode, decode } from '../src/save.js';
test('戦いの速さ: ×1は前よりゆっくり、2倍・3倍にきりかわる。大技・操作の間は速くしすぎない', () => {
  const s = {}, b = { foes: [{}], rest: 0 }, seen = []; for (let i = 0; i < 4; i++) { seen.push(speedOf(s)); s.fast = nextSpeed(s); } assert.deepEqual(seen, [1, 2, 3, 1]); assert.ok(BASE < 0.75);
  const r = [1, 2, 3].map((fast) => paceOf({ fast }, b)); assert.ok(Math.abs(r[1] / r[0] - 2) < 1e-9 && Math.abs(r[2] / r[0] - 3) < 1e-9); assert.equal(paceOf({ fast: 3 }, { foes: [{ wind: {} }], rest: 0 }), 1); assert.equal(paceOf({ fast: 3 }, b, true), 1); assert.equal(paceOf({ fast: 3 }, { ...b, vs: true }), BASE); assert.equal(paceOf({ fast: 1 }, { ...b, rest: 2 }), 1);
});
test('戦いの速さ: むかしの日記の ×2（true）・×1（false）も読める', () => { for (const [v, n] of [[true, 2], [false, 1], [undefined, 1], [3, 3], ['x', 1], [9, 1]]) { const s = R.newState(); R.chooseStarter(s, 'chochiko'); s.fast = v; assert.equal(speedOf(decode(encode(s))), n); } });
