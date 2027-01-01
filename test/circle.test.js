// ライバルの輪・経験値の決まり・難しさ
import test from 'node:test';
import assert from 'node:assert/strict';
import { Battle } from '../src/battle.js';
import { OPEN, SIGN, STYLE } from '../src/circle.js';
import { play } from './bot.js';
import * as R from '../src/rules.js';
import * as St from '../src/story.js';
import * as Q from '../src/requests.js';
import { TALES } from '../src/side.js';
import { FOES, NUSHI, QUEST, TITANS, grown } from '../src/data.js';
const rng = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
const OWN = ['chochiko', 'kakiguma', 'karebaku', 'kazekomori', 'dongurin', 'denchi'], SIX = St.STEPS.find((q) => q.id === 'r3').foes;
const team = (lv, ids = OWN) => { const s = R.newState(); R.chooseStarter(s, ids[0]); for (const k of ids.slice(1)) s.party.hp[k] = 1; s.party.order = [...ids, ...Array(6 - ids.length).fill(null)]; R.setLv(s, lv); return s; };
const make = (style = 'keen', lv = 10, seed = 3) => new Battle({ allies: R.battleParty(team(lv)), foes: SIX, lv, rnd: rng(seed), ring: { name: 'ツムギ', style } });
const calm = (b) => { for (const f of b.foes) { f.light = -1e9; f.act = 1e9; } for (const a of b.allies) a.act = 1e9; };

test('ライバルも6体。前の3体だけが戦い、うしろには とどかない', () => {
  const b = make(), c = b.ring, rear = b.foes.filter((f) => f.rear); assert.equal(b.foes.length, 6); assert.equal(c.front.length, 3); assert.equal(rear.length, 3);
  assert.ok(!rear.includes(b.foe)); assert.ok(!b.aim(rear[0].i)); const h = rear[0].hp; b.hit(rear[0], 50, b.allies[0], true); assert.equal(rear[0].hp, h); assert.ok(!b.eats(rear[0]));
  const w = b.allies[0]; w.gauge = 100; w.u = { ...w.u, waza: { ...w.u.waza, kind: 'all', power: 3 } }; if (!b.isFront(w)) b.rotate(1); b.waza(0, 1); assert.ok(rear.every((f) => f.hp === f.max), '全体わざも、前の3体だけ');
});
test('回す前に合図。入れかわった すぐあとは すき。ねらいは前の妖へ うつる', () => {
  const b = make(), c = b.ring; calm(b); c.next = 0; b.tick(0.05); assert.ok(c.turn && b.ev.some((e) => e.type === 'turning')); const was = new Set(c.front); let t = 0; while (c.turn && t < 3) { b.tick(0.05); t += 0.05; } assert.ok(Math.abs(t - SIGN) < 0.12); assert.ok(b.ev.some((e) => e.type === 'spin'));
  const now = c.front.find((f) => !was.has(f)); assert.ok(now && now.fresh > 0 && now.fresh <= OPEN); assert.ok(!b.foe.rear); b.foes.forEach((f) => { if (f !== now) f.f = { ...f.f }; }); const a = b.allies[0];
  const guard = c.cover(now), d = (f, fresh) => { f.fresh = fresh; const h = f.hp; b.hit(f, 20, a, true); return h - f.hp; }; assert.equal(d(now, 1), 30); assert.equal(d(now, 0), 20); now.fresh = 0; if (guard) { const h = now.hp; b.hit(now, 20, a); assert.equal(h - now.hp, 14, 'たて役が かばう'); }
});
test('うしろで傷がいえ、わざの光は 前より早くたまる。足の止まった妖がいると回れない', () => {
  const b = make(), c = b.ring, r = b.foes.find((f) => f.rear), f = c.front[0]; for (const x of b.foes) { x.act = 1e9; x.light = 0; } for (const a of b.allies) a.act = 1e9; c.next = 1e9; r.hp = r.max * 0.3; f.hp = f.max * 0.3; const h = f.hp; for (let i = 0; i < 40; i++) b.tick(0.05);
  assert.ok(r.hp > r.max * 0.3 && f.hp === h); assert.ok(r.light > f.light * 2); for (let i = 0; i < 900; i++) { r.light = 0; b.tick(0.05); if (b.result) break; } assert.ok(r.hp <= r.max * 0.6 + 1e-6, 'いえるのは6割まで');
  const q = make(), k = q.ring; calm(q); k.start(1); k.front[1].stun = 5; q.tick(0.05); assert.ok(!k.turn && k.rot === 0 && q.ev.some((e) => e.type === 'stuckring'));
});
test('前がみんな たおれると、すぐに うしろが出てくる。6体たおすと勝ち', () => {
  const b = make(), c = b.ring; calm(b); for (let n = 0; n < 40 && !b.result; n++) { for (const f of c.front) b.hit(f, 1e6, b.allies[0], true); for (let i = 0; i < 40 && !b.result; i++) b.tick(0.05); } assert.equal(b.result, 'win'); assert.ok(b.foes.every((f) => !f.hp)); assert.ok(b.time < 12);
});
test('ライバルは物語とともに育つ。どの勝負も輪で、さいごは6体。回し方も かわる', () => {
  const l = St.STEPS.filter((q) => q.kind === 'rival'); for (const q of [...l, St.again(team(50))]) { assert.ok(STYLE[q.style], q.id); assert.equal(new Set(q.foes).size, q.foes.length); assert.ok(q.foes.every((k) => FOES[k] && !['chochiko', 'haniusa', 'kasakura'].includes(k))); }
  assert.ok(l.slice(1).every((q) => q.foes.length === 6)); assert.ok(new Set(l.map((q) => q.style)).size >= 5); assert.equal(l.find((q) => q.id === 'r5').style, 'rush', '四章は、あせって回しすぎる');
});
test('経験値は、戦いでしか入らない', () => {
  for (const q of [...St.STEPS, ...TALES, ...Q.REQUESTS.map((r) => r.reward), NUSHI.reward, QUEST.reward, ...Object.values(TITANS)]) assert.ok(!('exp' in q));
  const s = team(5), xp = JSON.stringify(s.party.xp); s.quest.orbs = { step: 1, got: QUEST.orbs.map((o) => o.id), claimed: false }; assert.ok(R.claim(s).ok); R.acceptNushi(s); assert.ok(R.claimNushi(s).ok); assert.ok(R.claimTitan(s, 'iwato').ok); s.story = { last: 'c2-a', won: 0, lost: 0 }; assert.ok(St.finish(s, 'c2-a2').ok); assert.equal(JSON.stringify(s.party.xp), xp);
  assert.ok(R.finishBattle(s, { result: 'win', allies: R.battleParty(s).map((a, i) => ({ ...a, i })), foes: ['karebaku'], lv: 5, token: {} }, () => 0.99).exp > 0); assert.notEqual(JSON.stringify(s.party.xp), xp);
  const g = (gain) => { const q = team(10), r = R.finishBattle(q, { result: 'win', allies: [], foes: SIX, lv: 10, token: {}, help: true, gain }, () => 0.99); return [r.exp, r.gold, r.friend]; }; assert.ok(g(0.6)[0] < g(1)[0] && g(0.6)[2] === null);
});
// 難しさの坂。おなじ めやすの相手に、ひくいレベルで行くと きびしく、めやすまで育てると勝てる
const AKIN = { 5: ['chochiko', 'gouga', 'suiryu', 'rengesou', 'fubuki', 'raizuku'], 6: ['chochiko', 'gouga', 'suiryu', 'tenshou', 'hizan', 'raizuku'] };
const rate = (q, lv, n = 8) => { let w = 0; for (let i = 0; i < n; i++) w += play(new Battle({ allies: R.battleParty(team(lv, AKIN[q.ch] || OWN)), foes: q.foes || [q.boss], lv: q.foes ? q.lv : null, rnd: rng(i * 7 + 3), team: lv, ring: q.style ? { name: 'x', style: q.style } : null, tough: q.tough }), i * 7 + 3, 0.65).result === 'win'; return w / n; };
const lvOf = (q) => q.lv || FOES[q.boss].lv, of = (id) => St.STEPS.find((q) => q.id === id);
test('難しさ: めやすのレベルは下がらず、大暑・大寒の前で 大きく上がる', () => {
  const l = St.STEPS.filter((q) => ['rival', 'boss'].includes(q.kind) && q.ch > 1).map(lvOf); l.reduce((a, v) => { assert.ok(v >= a - 1, l.join()); return Math.max(a, v); }, 0); assert.ok(lvOf(of('n-i')) - lvOf(of('n-e')) >= 9); assert.ok(St.READY[5] - lvOf(of('n-g')) >= 4);
  const pw = (id) => FOES[id].atk * FOES[id].hp; assert.ok(pw('taisho') + pw('daikan') > pw('fuyu') * 2.5);
  for (let lv = 8; lv < 44; lv += 4) { const e = 2 * grown('kakiguma', Math.min(lv, 32)).exp, n = (R.needExp(lv) - R.needExp(lv - 1)) / e; assert.ok(n > 1.2 && n < 7, `レベル${lv}で 1つ上げるのに ${n.toFixed(1)}戦`); }
});
for (const id of ['c2-d', 'n-g', 'n-i', 'r3', 'r6']) test(`難しさ: ${id}は、育てないと勝てない`, () => { const q = of(id), lv = lvOf(q), lo = rate(q, lv - 7), hi = rate(q, lv + 1); assert.ok(lo <= 0.4, `低いレベルの勝率 ${lo}`); assert.ok(hi >= 0.6, `めやすの勝率 ${hi}`); });
