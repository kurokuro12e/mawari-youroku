import { test } from 'node:test'; import assert from 'node:assert/strict';
import * as St from '../src/story.js'; import * as R from '../src/rules.js'; import { FOES, ITEMS, LEGENDS, NPCS, UNITS } from '../src/data.js'; import { encode, decode } from '../src/save.js';
const start = () => { const s = R.newState(); s.name = 'ユウ'; R.chooseStarter(s, 'chochiko'); St.settle(s); return s; };
const after = (last, lv = 20) => { const s = start(); s.quest.orbs.step = 2; s.quest.nushi.step = 2; s.story = { last, won: 3, lost: 0 }; R.setLv(s, lv); return s; };
const win = (s, id, r = 0) => R.finishBattle(s, { result: 'win', allies: [], foes: [id], token: {} }, () => r).friend;
test('物語: はじめから さいごまで、行き止まりなく進む。章は6つ、ライバルとは7回たたかう', () => {
  const s = start(), seen = [], rivals = []; let guard = 0;
  while (!St.cleared(s) && guard++ < 200) {
    const q = St.current(s); if (seen.at(-1) !== q.ch) seen.push(q.ch); assert.ok(St.goal(s) || q.ch === 1 || ['auto', 'wake'].includes(q.kind), q.id);
    if (q.kind === 'when') { const was = q.id;
      if (q.id === 'c1-a') { s.quest.orbs.step = 1; s.quest.orbs.got.push('hana'); } else if (q.id === 'c1-b') { s.quest.orbs.step = 2; s.quest.nushi.step = 1; } else if (q.id === 'c1-c') s.quest.nushi.step = 2;
      else { const L = LEGENDS[q.ch - 2]; if (/b$/.test(q.id)) { assert.equal(St.stars(s).length, L.need.length); for (const k of L.need) assert.equal(win(s, k), k); } else if (q.goal.call) R.setLv(s, 27); else { assert.deepEqual(R.risen(s).at(-1), L.id); assert.equal(win(s, L.id), null, '物語の一戦では、まだ仲間にならない'); } }
      assert.ok(St.settle(s) && St.current(s).id !== was, was); continue; }
    if (q.kind === 'wake') { R.setLv(s, St.WAKE[q.lord]); assert.ok(q.ok(s)); assert.ok(!R.waiting(s).includes(q.lord)); }
    if (q.kind === 'rival') { assert.ok(St.stand(s).step === q); rivals.push(q); }
    if (q.who) assert.ok(NPCS.some((n) => n.id === q.who)); assert.ok(St.finish(s, q.id).ok); assert.ok(!St.finish(s, q.id).ok);
    if (q.lord) assert.ok(R.waiting(s).includes(q.lord));
  }
  assert.ok(St.cleared(s)); assert.deepEqual(seen, [1, 2, 3, 4, 5, 6]); assert.equal(rivals.length, 7); assert.equal(St.wins(s), 7); assert.equal(St.recap(s).length, 6); assert.equal(St.chapter(decode(encode(s))), 7);
  rivals.reduce((a, q) => { assert.ok(q.lv > a, 'だんだん強くなる'); return q.lv; }, 0);
});
test('ライバル: 相手は えらばなかったほう。せりふに、しるしが残らない。相棒3体は連れていない', () => {
  for (const look of ['boy', 'girl']) { const s = start(); s.look = look; const o = St.CAST[look === 'boy' ? 'girl' : 'boy']; assert.equal(St.rivalOf(s), o);
    for (const q of St.STEPS) { for (const l of [q.lines, q.again, q.win, q.first]) for (const [w, t] of St.read(s, l)) { assert.ok(!/[{}|]/.test(w + t) && t.length <= 64, t); assert.ok(!['r', ...NPCS.map((n) => n.id), 'tenshou', 'houou', 'quadra'].includes(w)); } if (q.gift) assert.ok(q.gift[0] in ITEMS);
      for (const k of q.foes || []) { assert.ok(k in FOES); assert.ok(!['chochiko', 'haniusa', 'kasakura'].includes(FOES[k].of || k)); } } }
  const s = start(); assert.equal(St.rivalOf(s).model, 'heroine', '前からの記録は男の子');
});
test('レジェンドも ランクAも、段階を踏んで やっと仲間になる', () => {
  const s = start(); R.setLv(s, 50); for (const l of LEGENDS) for (const k of l.need) assert.equal(win(s, k), null, `第一章では仲間にならない ${k}`); assert.deepEqual(s.party.met, {});
  const a = after('c2-a', 50); assert.equal(win(a, 'gouga'), 'gouga'); assert.equal(win(a, 'shamo'), null, '島の鳥は、第三章から'); win(a, 'suiryu'); win(a, 'rengesou'); assert.deepEqual(R.risen(a), [], '組がそろっても、物語が進むまで ねむっている');
  const b = after('c2-c', 14); for (const k of LEGENDS[0].need) R.join(b, k, 14); assert.deepEqual(R.risen(b), ['tenshou']); assert.equal(win(b, 'tenshou'), null); assert.ok(St.why(b, 'tenshou')); St.settle(b); St.finish(b, 'c2-end');
  assert.equal(win(b, 'tenshou'), null, '物語で勝っても、隊が育つまでは 仲間にならない'); assert.match(St.why(b, 'tenshou'), /18/); R.setLv(b, 18); assert.equal(win(b, 'tenshou'), 'tenshou'); assert.equal(R.lvOf(b, 'tenshou'), 1);
});
test('前からの記録: 進んだ分は そのまま。仲間のレジェンドも、いた場所も なくならない', () => {
  const s = start(); s.quest.nushi.step = 2; delete s.story; for (const k of [...LEGENDS[0].need, 'tenshou']) R.join(s, k, 9); const d = decode(encode(s)); St.fix(d); St.settle(d);
  assert.equal(St.current(d).id, 'c2-a'); assert.ok('tenshou' in d.party.hp); assert.deepEqual(R.risen(d), ['tenshou']);
  const n = start(); n.quest.orbs.step = 2; n.quest.nushi.step = 1; delete n.story; St.settle(n); assert.equal(St.current(n).id, 'r2'); n.quest.nushi.step = 2; St.settle(n); assert.equal(St.current(n).id, 'c1-end', '塔に入ったあとなら、ふもとの勝負は とばす');
  const x = start(); x.story = { last: 'nazo' }; assert.equal(St.fix(x).last, null);
});
test('ライバルの強さ: 隊に合わせて、決まった はばの中で追いついてくる', () => { const q = St.STEPS.find((o) => o.id === 'r4'), s = after('c3-a', 1); assert.equal(St.levelOf(s, q), q.lv); R.setLv(s, 60); assert.equal(St.levelOf(s, q), q.lv + q.room); assert.ok(St.again(s).lv >= 60); });
test('第六章の あいだだけ、里の人は 主人公をわすれる', () => { assert.ok(!St.forgot(after('c5-end'))); const s = after('c6-a'); assert.ok(St.forgot(s)); for (const n of NPCS) assert.ok(St.chat(s, n.id)); const e = after('c6-end'); assert.ok(!St.forgot(e)); for (const n of NPCS) for (const c of ['c1-end', 'c2-end', 'c3-end', 'c4-end', 'c6-end']) assert.ok(St.chat(after(c), n.id)[0].length < 64); assert.ok(UNITS); });
