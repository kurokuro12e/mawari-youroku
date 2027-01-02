import test from 'node:test'; import assert from 'node:assert/strict';
import * as R from '../src/rules.js'; import { Battle } from '../src/battle.js'; import { BUDDY, PRACTICE, STEPS, pending } from '../src/lesson.js'; import { encode, decode } from '../src/save.js'; import { STARTERS, UNITS } from '../src/data.js'; import { play } from './bot.js';
const rng = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
const start = (id) => { const s = R.newState(); R.chooseStarter(s, id); R.join(s, BUDDY, 1); return s; };
test('はじまり: 新しい日記だけ れんしゅうがあり、2体で始まる。むかしの日記には出ない', () => {
  const s = R.newState(); assert.ok(!pending(s), '相棒をえらぶ前'); R.chooseStarter(s, 'haniusa'); assert.ok(pending(s)); assert.ok(pending(decode(encode(s))), '閉じても つづきから'); R.join(s, BUDDY, 1); assert.equal(R.teamSize(s), 2); assert.ok(s.party.order.slice(0, 3).filter(Boolean).length === 2, '2体とも 前');
  const old = start('chochiko'); delete old.lesson; const d = decode(encode(old)); assert.ok(d && !pending(d)); s.lesson = 1; assert.ok(!pending(decode(encode(s)))); assert.ok(!(BUDDY in STARTERS));
});
test('れんしゅう: どの相棒でも、だれも たおれず、手順の間は 相手も たおれない。しあげは すぐ終わる', () => {
  for (const id of Object.keys(STARTERS)) { const s = start(id), b = new Battle({ allies: R.battleParty(s), foes: PRACTICE.foes, lv: 1, team: 1, tough: PRACTICE.tough, rnd: rng(7) }); b.gentle = true; for (let t = 0; t < 120; t += 0.05) b.tick(0.05); assert.equal(b.result, null, id); assert.ok(b.allies.every((a) => a.empty || !a.down)); assert.ok(b.foes.every((f) => f.hp > 0));
    b.gentle = 'us'; for (const f of b.foes) f.hp = Math.min(f.hp, Math.round(f.max * 0.45)); const t0 = b.time; play(b, 3, 0.5); assert.equal(b.result, 'win', id); assert.ok(b.time - t0 < 75, `${id} しあげ ${Math.round(b.time - t0)}秒`); }
});
test('れんしゅう: 教えることが そろい、せりふは 短い', () => { const ids = STEPS.map((q) => q.id); for (const k of ['turn', 'aim', 'waza', 'item', 'seal', 'dodge']) assert.ok(ids.includes(k), k); const L = { mate: { u: UNITS[BUDDY] }, pal: { u: UNITS.chochiko, i: 0 }, b: { isFront: () => true }, v: {} }; for (const q of STEPS) assert.ok(q.say(L).length <= 64, q.id); });
test('成長: 経験値は 前より へり、必要な量は おなじ（前からの日記の レベルは変わらない）', () => {
  assert.deepEqual([1, 10, 48].map(R.needExp), [10, 550, 11760]); let was = 9; for (let lv = 1; lv <= 60; lv++) { const p = R.pace(lv); assert.ok(p > 0.3 && p <= was && p < 0.8); was = p; } const s = start('chochiko'); R.setLv(s, 23); delete s.lesson; const d = decode(encode(s)); assert.equal(R.lvOf(d, 'chochiko'), 23);
  const wins = (from, to, foes) => { const q = start('chochiko'); R.setLv(q, from); let n = 0; while (R.lvOf(q, 'chochiko') < to) { R.finishBattle(q, { result: 'win', allies: [], foes, lv: R.lvOf(q, 'chochiko'), token: {}, help: true }, () => 0.9); n++; } return n / (to - from); }; const a = wins(1, 4, ['karebaku', 'kakiguma']), b = wins(15, 20, ['karebaku', 'kakiguma']), c = wins(30, 35, ['karebaku', 'kakiguma']); assert.ok(a > 1.5 && a < 4 && b > 5 && b < 9 && c > 5 && c < 9, [a, b, c].join());
});
