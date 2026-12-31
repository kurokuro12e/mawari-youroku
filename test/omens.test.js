import test from 'node:test';
import assert from 'node:assert/strict';
import * as O from '../src/omens.js';
import { newState, join, chooseStarter } from '../src/rules.js';
import { NPCS, LEGENDS, SPAWNS, UNITS } from '../src/data.js';

const start = () => { const s = newState(); O.fix(s); chooseStarter(s, 'haniusa'); return s; };
test('うわさ: 6人が大将3体ぶんを、段階ごとに話す。まだ聞いていないものから出て、相棒がいない間は出ない', () => {
  assert.equal(O.rumor(O.fix(newState()) && newState(), 'mio'), null); const s = start();
  assert.deepEqual(Object.keys(O.RUMORS).sort(), NPCS.map((n) => n.id).sort());
  for (const n of Object.values(O.RUMORS)) for (const id of O.lords) assert.equal(new Set(n[id]).size, 3);
  const a = [1, 2, 3].map(() => O.rumor(s, 'mio').lord); assert.equal(new Set(a).size, 3); assert.ok(!O.fresh(s, 'mio')); assert.ok(O.rumor(s, 'mio'));
  join(s, 'gouga', 1); assert.ok(O.fresh(s, 'mio')); assert.equal(O.rumor(s, 'mio').lord, 'tenshou');
  for (const l of LEGENDS) for (const k of [...l.need, l.id]) join(s, k, 1); assert.equal(O.rumor(s, 'mio'), null);
});
test('うわさと夢は、まだ会っていない大将の名前を言わない', () => {
  const all = JSON.stringify([O.RUMORS, O.GONE, O.LORDS]); for (const id of O.lords) assert.ok(!all.includes(UNITS[id].name));
});
test('図鑑の影の札には、いちばん新しく聞いたうわさが出る', () => {
  const s = start(); assert.equal(O.heard(s, 'tenshou'), null); const r = O.rumor(s, 'elder'); assert.equal(O.heard(s, r.lord), r.text);
});
test('仲間がそろう前の演出は、そろうまで毎回あり、そろった時は出ない', () => {
  for (const l of LEGENDS) { const s = start(); l.need.forEach((k, i) => { join(s, k, 1); const r = O.stir(s, k); if (i < l.need.length - 1) { assert.equal(r.n, i + 1); assert.ok(r.look && r.voice); } else assert.equal(r, null); }); }
  assert.equal(O.stir(start(), 'haniusa'), null);
});
test('夢は、気づいた大将だけ。同じ夢は二度見ない', () => {
  const s = start(); assert.equal(O.dream(s), null); O.rumor(s, 'elder'); assert.equal(O.dream(s).id, 'tenshou'); assert.equal(O.dream(s), null); join(s, 'shamo', 1); assert.equal(O.dream(s).id, 'houou');
});
test('地図の？は、気づくと遺跡と組の子の所に出て、仲間になると消える', () => {
  const s = start(), big = () => O.doubts(s, SPAWNS).filter((o) => o.big).length, small = () => O.doubts(s, SPAWNS).filter((o) => !o.big).length; assert.equal(big(), 0); join(s, 'gouga', 1); assert.equal(big(), 1); assert.equal(small(), 2); join(s, 'suiryu', 1); join(s, 'rengesou', 1); assert.equal(big(), 1, '寄り道の物語が進むまでは、まだ ねむっている'); s.quest.nushi.step = 2; s.story = { last: 'c2-c', won: 3, lost: 0 }; s.side = { tenshou: { n: 3, told: [] } }; assert.equal(big(), 0);
});
test('前からの記録にも、匂わせの場所ができる', () => { const s = newState(); s.omen = { told: 'x', found: ['sky1'] }; assert.deepEqual(O.fix(s), { told: [], dream: [], n: 0 }); });
