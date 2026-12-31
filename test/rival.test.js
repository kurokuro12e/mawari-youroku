import { test } from 'node:test'; import assert from 'node:assert/strict';
import { MEETS, next, levelOf, settle, wins } from '../src/rival.js'; import { newState, chooseStarter, join, setLv } from '../src/rules.js'; import { UNITS, FOES, ITEMS } from '../src/data.js';
const start = () => { const s = newState(); chooseStarter(s, 'chochiko'); return s; };
test('ライバル: 物語の節目に、順番に1つずつ。勝つまで次へ進まない', () => {
  const s = start(); assert.equal(next(s), null);
  s.quest.orbs.step = 1; s.quest.orbs.got = ['hana']; assert.equal(next(s).id, 'hashi');
  assert.equal(settle(s, 'tou', 'win').ok, false); assert.equal(settle(s, 'hashi', 'lose').won, false); assert.equal(settle(s, 'hashi', 'flee').won, false); assert.equal(next(s).id, 'hashi'); assert.equal(s.rival.lost, 1);
  assert.ok(settle(s, 'hashi', 'win').won); assert.equal(next(s), null);
  s.quest.orbs.step = 2; s.quest.nushi.step = 1; assert.equal(next(s).id, 'tou'); settle(s, 'tou', 'win');
  assert.equal(next(s), null); s.quest.nushi.step = 2; assert.equal(next(s).id, 'kaze'); settle(s, 'kaze', 'win');
  assert.equal(next(s), null); join(s, 'gouga', 9); assert.equal(next(s).id, 'mori'); settle(s, 'mori', 'win');
  assert.equal(next(s), null); join(s, 'tenshou', 15); assert.equal(next(s).id, 'iseki'); assert.ok(settle(s, 'iseki', 'win').last); assert.equal(next(s), null); assert.equal(wins(s), 5);
});
test('ライバル: ごほうびは、1つの勝負につき一度だけ', () => {
  const s = start(); s.quest.orbs.step = 1; s.quest.orbs.got = ['hana']; const g = s.gold, k = s.items.kizu || 0;
  settle(s, 'hashi', 'win'); assert.equal(s.gold, g + 60); assert.equal(s.items.kizu, k + 2); assert.equal(settle(s, 'hashi', 'win').ok, false); assert.equal(s.gold, g + 60);
});
test('ライバル: 会うたびに強くなり、育った隊にも追いついてくる。選ばなかった相棒は連れていない', () => {
  const s = start(); let was = 0; for (const m of MEETS) { setLv(s, 1); const lv = levelOf(s, m); assert.ok(lv > was); was = lv; setLv(s, 50); assert.equal(levelOf(s, m), m.lv + m.room); assert.ok(m.gift[0] in ITEMS); for (const k of m.foes) { assert.ok(k in FOES && k in UNITS); assert.ok(!['chochiko', 'haniusa', 'kasakura'].includes(k)); } }
});
