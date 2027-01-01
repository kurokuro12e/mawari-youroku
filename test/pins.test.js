import test from 'node:test';
import assert from 'node:assert/strict';
import * as Pins from '../src/pins.js';
import * as St from '../src/story.js';
import * as Side from '../src/side.js';
import * as R from '../src/rules.js';
import * as Warp from '../src/warp.js';
import { LEGENDS, wildLv } from '../src/data.js';
import { REQUESTS } from '../src/requests.js';
import { decode, encode } from '../src/save.js';

const at = (last, lv = 1) => { const s = R.newState(); St.fix(s); s.partner = 'chochiko'; s.party.order = ['chochiko', null, null, null, null, null]; s.party.hp = { chochiko: 1 }; s.quest.orbs.step = 2; s.quest.nushi.step = 2; s.story.last = last; s.seen = []; R.setLv(s, lv); return s; };
const fine = (m, tag) => { assert.ok(m.goal && m.title && m.tag, tag); assert.ok(m.spots.length, `${tag} に 行く所がある`); for (const o of m.spots) assert.ok(Number.isFinite(o.x) && Number.isFinite(o.z), tag); assert.ok(m.place && !/undefined/.test(m.place + m.goal + m.title), `${tag} ${m.place}`); };

test('ミッション: 本編の どの場面にも、行く所がある', () => {
  for (const look of ['boy', 'girl']) for (const [i, q] of St.STEPS.entries()) { const s = at(i ? St.STEPS[i - 1].id : null); s.look = look; if (!St.goal(s)) continue; fine(Pins.list(s)[0], q.id); }
  const over = at('e-end'); fine(Pins.list(over)[0], 'おわったあと');
});
test('ミッション: 進むためのレベル待ちは なく、目的にレベルの数字も出ない。前の記録が レベル待ちの所でも すぐ進む', () => {
  for (const [last, next] of [['c2-p', 'c2-d'], ['c3-p', 'c3-d'], ['c4-p', 'r5'], ['n-j', 'n-k'], ['c6-p', 'r7']]) { const s = at(last, 1); St.settle(s); const ids = St.STEPS.map((q) => q.id); assert.ok(ids.indexOf(St.current(s).id) <= ids.indexOf(next)); assert.notEqual(St.current(s).kind, 'when'); fine(Pins.list(s)[0], last); }
  for (const q of St.STEPS) assert.ok(!/レベル/.test(typeof q.goal === 'string' ? q.goal : ''), q.id); for (const t of LEGENDS) for (let n = 0; n < 7; n++) { const s = at('e-end'); Side.fix(s); if (s.side[t.id]) { s.side[t.id].n = n; for (const o of Side.list(s)) assert.ok(!/レベル/.test(o.goal)); } }
  const s = at('c4-p'), r5 = St.STEPS.find((q) => q.id === 'r5'); St.settle(s); const m = Pins.list(s)[0]; assert.match(m.place, /^かざおり島・/); assert.match(Pins.way(s, { x: 0, z: 9 }, m.spots[0]), /船で かざおり島/); assert.equal(Pins.way(s, { x: r5.x, z: 20 }, m.spots[0]), '');
});
test('ミッション: はじまりから第一章も、行く所がある', () => {
  const s = R.newState(); fine(Pins.list(s)[0], '相棒なし'); s.partner = 'chochiko'; s.party.hp = { chochiko: 1 }; s.party.order[0] = 'chochiko'; St.fix(s);
  for (const [o, n] of [[0, 0], [1, 0], [2, 0], [2, 1]]) { s.quest.orbs.step = o; s.quest.nushi.step = n; fine(Pins.list(s)[0], `${o}-${n}`); }
});
test('ミッション: 寄り道も 頼みごとも、どの段でも 行く所がある', () => {
  for (const t of LEGENDS) for (let n = 0; n < 7; n++) { const s = at('e-end'); Side.fix(s); if (!s.side[t.id]) continue; s.side[t.id].n = n; const m = Pins.list(s, { x: 0, z: 9 }).find((q) => q.key === `side:${t.id}`); assert.ok(m, `${t.id}${n}`); fine(m, `${t.id}${n}`); }
  for (const r of REQUESTS) for (const done of [false, true]) { const s = at('e-end'); s.req = { [r.id]: { n: done ? 99 : 0, done: false } }; if (r.kind === 'bring') s.items[r.item] = done ? r.n : 0; const m = Pins.list(s, { x: 0, z: 9 }).find((q) => q.key === `ask:${r.id}`); fine(m, r.id); if (done && !['seen', 'friend'].includes(r.kind)) assert.ok(m.ready); }
});
test('育てる所: いまの強さに近い、行ける土地の ふつうの妖', () => {
  for (const [last, lv] of [['c1-end', 3], ['c2-p', 9], ['c3-b', 15], ['c4-p', 21], ['n-q', 33], ['c6-q', 41]]) { const s = at(St.STEPS.some((q) => q.id === last) ? last : 'c6-g', lv), d = Pins.ground(s, { x: 0, z: 9 }); assert.ok(d, last); assert.ok(Pins.plain(d)); assert.ok(Math.abs(wildLv(d) - lv) <= 6, `${last} ${wildLv(d)}`); const l = Warp.landOf(d.x); assert.ok(l.id === 'meguri' || l.ok(s) || St.canSea(s, l.id), `${last} ${l.id}`); }
});
test('ピン: えらぶ・もどす・おわったら本編へ。記録に のこり、無い記録も そのまま読める', () => {
  const s = at('c6-end'); Side.fix(s); assert.equal(Pins.pinned(s).key, 'main'); const k = `side:${LEGENDS[0].id}`; assert.ok(Pins.pin(s, k)); assert.equal(Pins.pinned(s).key, k); assert.equal(Pins.pin(s, 'side:x'), false); assert.equal(s.pin, k);
  s.side[LEGENDS[0].id].n = 7; assert.equal(Pins.pinned(s).key, 'main'); assert.ok(Pins.pin(s, 'train')); assert.ok(Pins.pin(s, 'main')); assert.equal(s.pin, undefined); s.pin = k; const r = decode(encode(s)); assert.ok(r); assert.equal((r.data || r.state || r).pin, k); s.pin = 42; assert.equal(Pins.pinned(s).key, 'main');
});
