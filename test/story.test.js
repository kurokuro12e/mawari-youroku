import { PEOPLE } from '../src/kuro.js'; import { PEOPLE as ISLERS } from '../src/goshiki.js'; import { LANDS, people } from '../src/sea.js'; import { test } from 'node:test'; import assert from 'node:assert/strict';
import * as St from '../src/story.js'; import * as Side from '../src/side.js'; import { draw, pictures } from '../src/emaki.js'; import * as R from '../src/rules.js'; import { FOES, ITEMS, LEGENDS, NPCS, UNITS } from '../src/data.js'; import { encode, decode } from '../src/save.js';
const start = () => { const s = R.newState(); s.name = 'ユウ'; R.chooseStarter(s, 'chochiko'); St.settle(s); return s; };
const after = (last, lv = 20) => { const s = start(); s.quest.orbs.step = 2; s.quest.nushi.step = 2; s.story = { last, won: 3, lost: 0 }; R.setLv(s, lv); return s; };
const win = (s, id, r = 0) => R.finishBattle(s, { result: 'win', allies: [], foes: [id], token: {} }, () => r).friend;
test('物語: はじめから さいごまで、行き止まりなく進む。章は7つと、そのあと。ライバルとは8回たたかう', () => {
  const s = start(), seen = [], rivals = []; let guard = 0;
  while (!St.over(s) && guard++ < 200) {
    const q = St.current(s); if (seen.at(-1) !== q.ch) seen.push(q.ch); assert.ok(St.goal(s) || q.ch === 1 || ['auto', 'wake'].includes(q.kind), q.id);
    if (q.kind === 'when') { const was = q.id;
      if (q.id === 'c1-a') { s.quest.orbs.step = 1; s.quest.orbs.got.push('hana'); } else if (q.id === 'c1-b') { s.quest.orbs.step = 2; s.quest.nushi.step = 1; } else if (q.id === 'c1-c') s.quest.nushi.step = 2;
      assert.ok(['c1-a', 'c1-b', 'c1-c'].includes(was), '進むための レベル待ちは ない'); assert.ok(St.settle(s) && St.current(s).id !== was, was); continue; }
    if (q.kind === 'boss') { assert.ok(FOES[q.boss].boss); const n = Object.keys(s.party.hp).length; assert.equal(win(s, q.boss), null); assert.equal(Object.keys(s.party.hp).length, n, 'さびた妖は 仲間にならない'); }
    if (q.kind === 'rival') { assert.ok(St.stand(s).step === q); rivals.push(q); }
    if (q.who) assert.ok([...NPCS, ...PEOPLE, ...ISLERS, ...Object.values(LANDS).flatMap(people)].some((n) => n.id === q.who), q.id);
    if (q.kind === 'find') { assert.equal(St.stars(s).length, q.spots.length); q.spots.forEach((o, i) => { assert.equal(St.seek(s, o).o.id, o.id); const r = St.pick(s, o.id); assert.deepEqual([r.n, r.done], [i + 1, i === q.spots.length - 1]); assert.equal(St.pick(s, o.id), null, '二度は 見つからない'); const t = JSON.parse(JSON.stringify(s)); assert.equal(St.finds(t).length, q.spots.length - i - 1, '保存しても のこる'); for (const [w, l] of St.read(s, o.lines)) assert.ok(l.length <= 64 && !/[{}|]/.test(w + l), l); }); }
    assert.ok(St.finish(s, q.id).ok); assert.ok(!St.finish(s, q.id).ok);
  }
  assert.ok(LEGENDS.every((l) => [l.id, ...l.need].every((k) => !(k in s.party.hp))), '本編は、レジェンドもランクAも いなくても終わる');
  assert.ok(St.cleared(s)); assert.deepEqual(seen, [1, 2, 3, 4, 5, 6, 7, 8]); assert.equal(rivals.length, 8); assert.equal(St.wins(s), 8); assert.equal(St.recap(s).length, 8); assert.equal(St.chapter(decode(encode(s))), 8);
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
  const b = after('c2-c', 14); Side.fix(b); for (const k of LEGENDS[0].need) R.join(b, k, 14); assert.equal(Side.due(b), null); assert.deepEqual(R.risen(b), [], '話を聞くまでは ねむっている');
  Side.start(b, 'tenshou'); for (let i = 0; i < 3; i++) { const d = Side.due(b); assert.equal(d.kind, 'each'); assert.ok(Side.finish(b, d).ok); assert.ok(!Side.finish(b, d).ok); } assert.equal(Side.due(b).kind, 'wake'); assert.deepEqual(R.risen(b), ['tenshou']);
  assert.equal(win(b, 'tenshou'), null, '一度めは、力をしめすだけ'); const d = Side.due(b); assert.equal(d.kind, 'after'); Side.finish(b, d); assert.equal(win(b, 'tenshou'), null, '力を しめしきるまでは 仲間にならない'); assert.match(St.why(b, 'tenshou'), /あと1回/); assert.equal(win(b, 'tenshou'), 'tenshou'); assert.equal(R.lvOf(b, 'tenshou'), 1);
  const e = Side.due(b), g = b.gold; assert.equal(e.kind, 'end'); assert.ok(Side.finish(b, e).ok); assert.ok(!Side.finish(b, e).ok, 'ごほうびは一度だけ'); assert.equal(b.gold, g + e.t.gold); assert.equal(Side.due(b), null); assert.ok(Side.list(b)[0].done);
});
test('前からの記録: 進んだ分は そのまま。仲間のレジェンドも、いた場所も なくならない', () => {
  const s = start(); s.quest.nushi.step = 2; delete s.story; for (const k of [...LEGENDS[0].need, 'tenshou']) R.join(s, k, 9); const d = decode(encode(s)); St.fix(d); St.settle(d);
  assert.equal(St.current(d).id, 'c2-a'); assert.ok('tenshou' in d.party.hp); assert.deepEqual(R.risen(d), ['tenshou']);
  const n = start(); n.quest.orbs.step = 2; n.quest.nushi.step = 1; delete n.story; St.settle(n); assert.equal(St.current(n).id, 'r2'); n.quest.nushi.step = 2; St.settle(n); assert.equal(St.current(n).id, 'c1-d', '塔に入ったあとなら、ふもとの勝負は とばす');
  const x = start(); x.story = { last: 'nazo' }; assert.equal(St.fix(x).last, null);
});
test('寄り道: 3組とも、話→思い出→めざめ→勝負→心が通う→むすび。せりふに しるしが残らない', () => {
  for (const [i, tale] of Side.TALES.entries()) {
    const s = after(['c2-a', 'c3-a', 'c4-a'][i], 5), L = LEGENDS[i]; s.story.last = ['c2-a', 'c3-a', 'c4-a'][i]; Side.fix(s); assert.equal(Side.talker(s, tale.who), tale); assert.ok(Side.start(s, tale.id)); assert.ok(!Side.start(s, tale.id));
    for (const k of L.need) { assert.equal(win(s, k), k); const d = Side.due(s); assert.equal(d.who, k); Side.finish(s, d); }
    assert.equal(Side.due(s).kind, 'wake'); assert.equal(win(s, tale.id), null); Side.finish(s, Side.due(s)); const c = decode(encode(s)); Side.fix(c); assert.deepEqual(c.side, s.side); assert.equal(win(c, tale.id), null); assert.equal(win(c, tale.id), tale.id); assert.equal(Side.due(c).kind, 'end'); Side.finish(c, Side.due(c));
    for (const l of [tale.start, tale.gather, tale.after, tale.end, ...Object.values(tale.each), ['|' + tale.sum], ['|' + tale.why]]) for (const [w, x] of St.read(s, l)) assert.ok(!/[{}|]/.test(w + x) && (x.length <= 64 || l[0].slice(1) === tale.sum || l[0].slice(1) === tale.why) && !/^[a-z]/.test(w), w + x);
    assert.deepEqual(Object.keys(tale.each), L.need);
  }
});
test('寄り道: 前からの記録で、もう めざめた遺跡・仲間のレジェンドが なくならない', () => {
  const s = after('c3-a', 20); for (const k of LEGENDS[0].need) R.join(s, k, 14); Side.fix(s, (id) => St.woke(s, id)); assert.deepEqual(R.risen(s), ['tenshou']);
  const h = after('c6-end', 40); for (const k of [...LEGENDS[2].need, 'quadra']) R.join(h, k, 14); Side.fix(h, (id) => St.woke(h, id)); assert.deepEqual(R.risen(h), ['quadra']); Side.start(h, 'quadra'); const kinds = []; for (let d; (d = Side.due(h));) { kinds.push(d.kind); Side.finish(h, d); } assert.deepEqual(kinds, ['each', 'each', 'each', 'each', 'after', 'end']);
});
test('ライバルの強さ: 隊に合わせて、決まった はばの中で追いついてくる', () => { const q = St.STEPS.find((o) => o.id === 'r4'), s = after('c3-a', 1); assert.equal(St.levelOf(s, q), q.lv); R.setLv(s, 60); assert.equal(St.levelOf(s, q), q.lv + q.room); assert.ok(St.again(s).lv >= 60); });
test('第六章の あいだだけ、里の人は 主人公をわすれる', () => { assert.ok(!St.forgot(after('c5-end'))); const s = after('c6-a'); assert.ok(St.forgot(s)); for (const n of NPCS) assert.ok(St.chat(s, n.id)); const e = after('c6-end'); assert.ok(!St.forgot(e)); for (const n of NPCS) for (const c of ['c1-end', 'c2-end', 'c3-end', 'c4-end', 'c6-end', 'e-end']) assert.ok(St.chat(after(c), n.id)[0].length < 64); assert.ok(UNITS); });
test('絵巻: 絵は ぜんぶ描ける。めくる番号は せりふの中にあり、同じ場面の中で だんだん進む', () => {
  const used = new Set(); for (const q of St.STEPS.filter((q) => q.maki)) { let at = -1; for (const [i, k] of q.maki) { assert.ok(i > at && i < q.lines.length, q.id); at = i; assert.ok(pictures.includes(k), k); used.add(k); } }
  for (const t of Side.TALES) for (const [m, l] of [[t.maki, t.start], [t.past, t.gather]]) for (const [i, k] of m) { assert.ok(i < l.length); used.add(k); }
  assert.deepEqual([...used].sort(), [...pictures].sort()); for (const k of pictures) assert.ok(!/undefined|NaN|\[object/.test(draw(k)), k);
});
test('野の妖の印は、ひとつも重ならない', async () => { const { SPAWNS } = await import('../src/data.js'), ids = SPAWNS.map((d) => d.id); assert.deepEqual(ids.filter((k, i) => ids.indexOf(k) !== i), []); });
test('そのあとの物語: 本編をおえた記録から始まる。その間も、ライバルは広場にいて、季節の主にも会える', () => {
  const s = after('c6-end', 40); assert.ok(St.cleared(s) && !St.over(s)); assert.equal(St.chapter(s), 8); assert.equal(St.current(s).id, 'e-a'); assert.deepEqual(St.stand(s), { ...St.HOME, step: null }); assert.ok(St.opens(s, 'enten')); assert.equal(St.why(s, 'enten'), null);
  for (const q of St.STEPS.filter((q) => q.ch === 8)) { assert.equal(St.current(s).id, q.id); const at = St.stand(s); assert.ok(at); assert.equal(at.step, q.kind === 'rival' ? q : null); const g = s.gold; St.finish(s, q.id); assert.equal(s.gold, g + (q.gold || 0)); St.finish(s, q.id); assert.equal(s.gold, g + (q.gold || 0), 'ごほうびは一度だけ'); }
  assert.ok(St.over(s)); assert.equal(St.current(s), null); assert.match(St.goal(s), /勝負/); assert.equal(St.stand(s).step, null);
});
test('島の鐘: 第二章の終わりに止まり、鐘つきの妖をしずめると もどる', () => {
  const at = (id) => { const s = R.newState(); s.story = { ...(s.story || {}), last: id }; return St.belled(s); };
  for (const [id, on] of [['c2-a', true], ['c2-end', false], ['c3-a', false], ['c3-b', false], ['c3-p', false], ['c3-c', false], ['c3-d', true], ['c3-end', true], ['c6-end', true]]) assert.equal(at(id), on, id);
});
