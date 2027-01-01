// カギマスターランク（主人公のランク）
import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../src/rules.js';
import * as K from '../src/rank.js';
import { ITEMS } from '../src/data.js';
import { decode, encode } from '../src/save.js';
const start = () => { const s = R.newState(); R.chooseStarter(s, 'chochiko'); return s; };
const full = (s) => { for (const k of ['kazekomori', 'denchi', 'karebaku', 'kakiguma', 'dongurin', 'kozenigani', 'kakegane', 'kagitcho', 'gouga', 'suiryu', 'rengesou', 'tenshou', 'shamo', 'sagi', 'raizuku', 'fubuki', 'yata']) s.party.hp[k] = 1; s.wins = 200; };
test('ランクは10段。名前・紋・課題・ごほうび・力が、どれもそろっている', () => {
  assert.equal(K.RANKS.length, 10); assert.equal(new Set(K.RANKS.map((r) => r.name)).size, 10); assert.equal(new Set(K.RANKS.map((r) => K.crest(r))).size, 10);
  const s = start(); for (const r of K.RANKS.slice(1)) { assert.ok(r.gift[0] in ITEMS, r.gift[0]); assert.ok(r.gold > 0 && r.perk.t.length <= 28); assert.ok(!/レベル/.test(r.name)); for (const t of K.tasks(s, r)) assert.ok(t.text && t.n > 0 && !t.ok); }
});
test('課題をぜんぶ はたすまで上がらない。ごほうびは1度だけで、経験値は入らない', () => {
  const s = start(); K.fix(s); assert.ok(!K.ready(s)); assert.ok(!K.promote(s).ok); s.party.hp.denchi = s.party.hp.karebaku = 1; s.wins = 5; assert.ok(!K.ready(s)); s.story = { last: 'c1-c', won: 1, lost: 0 };
  while (K.tasks(s).some((t) => !t.ok) && s.story.last !== 'c2-a') s.story.last = 'c2-a';
  const t = K.tasks(s); if (!t.every((x) => x.ok)) assert.fail(JSON.stringify(t)); const g = s.gold, xp = JSON.stringify(s.party.xp), r = K.promote(s); assert.ok(r.ok); assert.equal(r.to.n, 2); assert.equal(s.gold, g + 150); assert.equal(JSON.stringify(s.party.xp), xp); assert.ok(!K.promote(s).ok);
  const z = decode(encode(s)); assert.equal(K.rankOf(z).n, 2); assert.ok(!K.promote(z).ok);
});
test('前からの記録は、はたした分だけ まとめて上がる。こわれた値は直す', () => {
  const s = start(); full(s); s.story = { last: 'c6-end', won: 5, lost: 0 }; delete s.rank; s.quest.nushi = { step: 2, claimed: true }; s.seen = ['a', 'b', 'c', 'd', 'e']; K.fix(s); const r = K.promote(s); assert.equal(r.to.n, 3); assert.equal(r.got.length, 2); assert.match(K.tasks(s).find((t) => !t.ok).text, /輪守/);
  s.rank.n = 99; assert.equal(K.fix(s).n, 1);
});
test('ランクの力: ゴールド・ひかえの経験値・体力・わざの光', () => {
  const s = start(), win = () => R.finishBattle(s, { result: 'win', allies: [], foes: ['karebaku'], lv: 5, token: {} }, () => 0.99); s.rank = { n: 1 }; const a = win().gold, p = R.battleParty(s).find(Boolean); s.rank.n = 10; assert.ok(win().gold > a); const q = R.battleParty(s).find(Boolean); assert.ok(q.max > p.max || q.hp > p.hp); assert.ok(q.warm === 20 && !p.warm);
});
