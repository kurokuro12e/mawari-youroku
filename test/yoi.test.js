// 宵あかり島: 当たりやすさ・宵ふだの出入り・景品・記録
import test from 'node:test';
import assert from 'node:assert/strict';
import * as Y from '../src/yoigame.js';
import * as R from '../src/rules.js';
import { ITEMS, KEYS, SHOP, UNITS } from '../src/data.js';
import { decode, encode } from '../src/save.js';
import { areaName, heightAt } from '../src/land.js';
import { onDeep } from '../src/deep.js';
const rng = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const mk = (chip = 1000) => { const s = R.newState(); R.chooseStarter(s, 'chochiko'); Y.book(s).chip = chip; return s; };

test('宵ふだは ゴールドでだけ買え、足りない時は 何もへらない', () => {
  const s = mk(0); s.gold = 550; assert.ok(Y.buyChips(s, 50).ok); assert.deepEqual([s.gold, s.casino.chip], [50, 50]); assert.ok(!Y.buyChips(s, 10).ok); assert.ok(!Y.buyChips(s, 7).ok); assert.ok(!Y.buyChips(s, -10).ok); assert.deepEqual([s.gold, s.casino.chip], [50, 50]); assert.equal(Object.keys(Y).filter((k) => /sell|cash/i.test(k)).length, 0);
});
test('当たりやすさは、画面に書いた数のとおり。どの遊びも、長い目では すこしだけ へる', () => {
  const back = Y.SLOT.reduce((a, q) => a + q.w * q.x, 0) / Y.OF; assert.ok(back > 0.9 && back < 1, `鍵そろえ ${back}`); for (const q of Y.SEASONS) { const e = Y.RING.filter((o) => o === q.id).length / Y.RING.length * q.x; assert.ok(e > 0.9 && e < 1); }
  for (let c = 1; c <= 13; c++) for (const up of [true, false]) assert.ok(Y.odds(c, up) * Y.rate(c, up) <= 1.0001, 'めくり札');
  const rnd = rng(7), s = mk(), N = 60000, n = {}; let win = 0; for (let i = 0; i < N; i++) { s.casino.chip = 100; const r = Y.spin(s, 10, rnd); n[r.hit?.id || '-'] = (n[r.hit?.id || '-'] || 0) + 1; win += r.win / 10; const same = r.reel[0] === r.reel[1] && r.reel[1] === r.reel[2]; assert.equal(same, !!r.hit, '絵と結果が合う'); } for (const q of Y.SLOT) assert.ok(Math.abs(n[q.id] / N - q.w / Y.OF) < 0.006); assert.ok(Math.abs(win / N - back) < 0.06);
});
test('足りない枚数・ない枚数では 遊べない。枚数は マイナスにも 小数にもならない', () => {
  const s = mk(4); assert.equal(Y.spin(s, 5), null); assert.equal(Y.turn(s, 5, 'haru'), null); assert.equal(Y.deal(s, 5), null); s.casino.chip = 100; assert.equal(Y.spin(s, 7), null); assert.equal(Y.turn(s, 5, 'nani'), null); assert.equal(s.casino.chip, 100);
  const rnd = rng(3); for (let i = 0; i < 3000; i++) { s.casino.chip += 40; const k = i % 3; if (k === 0) Y.spin(s, 30, rnd); else if (k === 1) Y.turn(s, 10, 'kin', rnd); else { Y.deal(s, 5, rnd); while (s.casino.hand) { const h = s.casino.hand; if (h.n >= 2) Y.stop(s); else Y.guess(s, Y.odds(h.c, true) >= 0.5, rnd); } } assert.ok(Number.isInteger(s.casino.chip) && s.casino.chip >= 0 && s.casino.chip <= Y.MAX); }
});
test('めくり札の途中でとじても、つづきから。二重にもらうことはない', () => {
  let s = mk(100); Y.deal(s, 10, () => 0.5); assert.equal(s.casino.hand.c, 7); assert.equal(Y.stop(s), null, 'めくる前は おりられない'); assert.equal(Y.deal(s, 10), null); assert.equal(Y.spin(s, 10), null); const r = Y.guess(s, true, () => 0.99); assert.deepEqual([r.c, r.hit], [13, true]); s = decode(encode(s)); assert.equal(s.casino.chip, 90); const w = Y.stop(s); assert.equal(w.win, 19); assert.equal(s.casino.chip, 109); assert.equal(Y.stop(s), null); assert.equal(s.casino.chip, 109);
});
test('かけら5つで カケガネに会える。一度きりで、ほかの場所では 手に入らない', () => {
  let s = mk(500); assert.ok(!Y.call(s).ok); for (let i = 0; i < 5; i++) assert.ok(Y.trade(s, 'menkake').ok); assert.ok(!Y.trade(s, 'menkake').ok, '6つめは いらない'); assert.equal(s.casino.chip, 100); assert.ok(Y.call(s).ok); assert.ok(!Y.call(s).ok); s = decode(encode(s)); assert.ok('kakegane' in s.party.hp); assert.equal(R.count(s, 'menkake'), 0); assert.ok(KEYS.kakegane && UNITS.kakegane.rank === 'S'); assert.ok(!SHOP.some((id) => Y.PRIZES.some((q) => q.once && q.id === id)));
  s.casino.chip = 1000; assert.ok(Y.trade(s, 'kanzashi').ok); assert.ok(!Y.trade(s, 'kanzashi').ok); assert.ok(R.equip(s, 'kanzashi').ok); assert.equal(R.stats(s).atk, ITEMS.kanzashi.atk);
});
test('はずれた分は なぐさめ帳にたまり、かけらになる', () => { const s = mk(5000); for (let i = 0; i < 5; i++) Y.turn(s, 30, 'kin', () => 0); assert.equal(R.count(s, 'menkake'), 1); assert.equal(s.casino.miss, 0); });
test('前の版の記録も、こわれた枚数の記録も 読める', () => { const s = mk(); delete s.casino; assert.equal(Y.book(decode(encode(s))).chip, 0); s.casino = { chip: null, got: 3 }; assert.deepEqual(Y.book(s).chip, 0); });
test('桟橋から どの店の前へも歩いて行け、海へは落ちない', () => {
  assert.ok(!onDeep(Y.YX)); assert.equal(areaName(Y.YX, 45), '宵あかりの桟橋'); assert.equal(heightAt(Y.YX, 0), 0);
  for (const q of Y.SHOPS) { const p = { ...Y.at(0, 45) }; for (const [x, z] of [[0, 14], [0, 2], [q.sx, q.sz]]) for (let i = 0; i < 900; i++) { const dx = Y.YX + x - p.x, dz = z - p.z, d = Math.hypot(dx, dz); if (d < 0.2) break; p.x += dx / d * 0.1; p.z += dz / d * 0.1; Y.resolve(p); } assert.equal(Y.reach(p)?.id, q.id, q.id); }
  for (let a = 0; a < 6.3; a += 0.1) { const p = Y.at(Math.sin(a) * 30, Math.cos(a) * 30); Y.resolve(p); const x = p.x - Y.YX; assert.ok(Math.hypot(x, p.z) <= Y.PLAZA + 0.01 || Math.abs(x) <= Y.ROAD && p.z > 0 && p.z <= Y.PIER.z1); }
});
