import test from 'node:test'; import assert from 'node:assert/strict';
import { UNITS, STARTERS } from '../src/data.js'; import * as R from '../src/rules.js'; import { Battle } from '../src/battle.js'; import { Versus, pack, teamOf } from '../src/versus.js'; import { encode, decode } from '../src/save.js';
const all = Object.entries(UNITS).flatMap(([id, u]) => [[id, 0, u.rank, u.waza], ...(u.evo || []).map((e, i) => [id, i + 1, e.rank, e.waza])]);
const team = (ids, lv, form = {}) => { const s = R.newState(); R.chooseStarter(s, 'chochiko'); for (const k of ids) if (!(k in s.party.hp)) R.join(s, k, lv); s.party.order = [...ids, null, null, null, null, null, null].slice(0, 6); s.party.form = form; R.setLv(s, lv); return s; };
const hurt = (id, form, lv) => { const s = team([id], lv, { [id]: form }), b = new Battle({ allies: R.battleParty(s), foes: ['kakiguma', 'karebaku'], lv, rnd: () => 0.5 }); for (const f of b.foes) { f.hp = f.max = 1e7; f.f.habit = null; } const a = b.allies.find((x) => x.id === id); a.gauge = 100; b.waza(a.i, 1); return 1e7 - b.foe.hp; };
test('わざの火力: おなじランクなら、1体にうつ技は 全体技より 1体あたりの火力が高い', () => {
  for (const lv of [20, 40, 60]) for (const rk of ['B', 'A', 'S', 'SS']) { const l = all.filter((q) => q[2] === rk && ['one', 'all'].includes(q[3].kind)).map(([id, f, , w]) => [id + f, w.kind, hurt(id, f, lv)]), one = l.filter((q) => q[1] === 'one' && !q[0].startsWith('kozenigani')), most = Math.max(...l.filter((q) => q[1] === 'all').map((q) => q[2])); for (const [n, , v] of one) assert.ok(v > most * 1.2, `Lv${lv} ${rk} ${n} ${Math.round(v)} / 全体 ${Math.round(most)}`); }
  assert.ok(hurt('quadra', 0, 40) > hurt('tenshou', 0, 40) * 1.4); assert.ok(hurt('quadra', 0, 40) > Math.max(...all.filter((q) => q[3].kind === 'all').map(([id, f]) => hurt(id, f, 40))) * 1.3);
});
const order = ['houou', 'kakiguma', 'karebaku', 'dongurin', 'denchi', 'kazekomori'];
test('カグラホウオウ: 前で たおれた子だけを おき上がらせる。うしろの子・ほかの回復技では おき上がらない', () => {
  const s = team(order, 30), b = new Battle({ allies: R.battleParty(s), foes: ['kakiguma'], lv: 30, rnd: () => 0.5 }), by = (id) => b.allies.find((a) => a.id === id), front = b.front.map((a) => a.id); assert.ok(front.includes('houou'));
  for (const a of b.allies) if (a.id !== 'houou') { a.hp = 0; a.down = true; } by('houou').gauge = 100; b.waza(by('houou').i, 1); for (const a of b.allies) assert.equal(a.down, !front.includes(a.id), a.id); assert.equal(b.ev.filter((e) => e.type === 'raise').length, 2); for (const a of b.front) assert.ok(a.hp > a.max * 0.4); for (const a of b.front) if (a.id !== 'houou') assert.ok(a.hp < a.max * 0.7); b.tick(0.1); assert.equal(b.result, null);
  const c = new Battle({ allies: R.battleParty(s), foes: ['kakiguma'], lv: 30, rnd: () => 0.5 }), h = c.allies.find((a) => a.id === 'karebaku'), d = c.allies.find((a) => a.id === 'kakiguma'); d.hp = 0; d.down = true; h.gauge = 100; if (c.can(h.i)) c.waza(h.i, 1); assert.ok(d.down);
});
test('カグラホウオウ: 対戦でも、おき上がったことが 相手に伝わる', () => {
  const mk = () => teamOf(team(order, 30), false), A = mk(), B = mk(), x = new Versus({ mine: A, theirs: pack(B), name: 'b' }), y = new Versus({ mine: B, theirs: pack(A), name: 'a' }), a = x.front.find((q) => q.id !== 'houou'), h = x.allies.find((q) => q.id === 'houou'); a.hp = 0; a.down = true; y.hear({ ...x.state() }); const f = y.foes.find((q) => q.at === a.i); assert.equal(f.hp, 0); h.gauge = 100; assert.ok(x.waza(h.i, 1)); assert.ok(!a.down); y.hear({ ...x.state() }); assert.ok(f.hp > 0); assert.equal(y.result, null);
});
test('前からの日記: クアドラ・カグラホウオウのレベルや鍵は そのまま', () => { const s = team(['quadra', 'houou'], 33), d = decode(encode(s)); for (const k of ['quadra', 'houou']) assert.equal(R.lvOf(d, k), 33); });
