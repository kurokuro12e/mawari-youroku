// つながっている ふたりの対戦。2台のまねごとをつなぎ、おくれ・切れ・かさなりがあっても、同じ決着になるかを見る
import test from 'node:test'; import assert from 'node:assert/strict';
import { checkVs, Duel, EVEN, GIVE, pack, teamOf, Versus } from '../src/versus.js'; import { check, Coop } from '../src/coop.js';
import * as R from '../src/rules.js'; import { SPAWNS, UNITS } from '../src/data.js';
const rng = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
const A6 = ['haniusa', 'chochiko', 'kasakura', 'kazekomori', 'dongurin', 'denchi'], B6 = ['kakiguma', 'momoguruma', 'karebaku', 'kamaimori', 'andokojo', 'hoshimoguri'];
const save = (six, lv = 30) => { const s = R.newState(); R.chooseStarter(s, 'chochiko'); for (const k of six) if (k && !(k in s.party.hp)) R.join(s, k, 1); R.setLv(s, lv); for (const k of six) if (k) s.party.form[k] = (UNITS[k].evo || []).filter((e) => e.lv <= lv).length; s.party.order = [...six]; return s; };
// 2台。lag 秒おくれて届く。cut の間は届かない
export const pair = (sa = save(A6), sb = save(B6), lag = 0.08) => {
  const q = { now: 0, cut: false, line: [], log: [], rnd: rng(7) }, mk = (host, s) => { const o = { s, over: [], cancel: [], asked: 0, again: null }; o.d = new Duel({ host, name: host ? 'B' : 'A', send: (m) => { if (!q.cut) q.line.push([q.now + lag, o, JSON.parse(JSON.stringify(m))]); }, free: () => o.busy !== true, onAsk() { o.asked++; }, onMatch() {}, onTeam() {}, onBegin() { o.b = o.d.fight(q.rnd); }, onCancel(w) { o.cancel.push(w); }, onOver(r) { o.over.push(r); }, onAgain(y) { o.again = y; }, onRematch() { o.re = true; } }); o.team = (e) => teamOf(s, e); return o; };
  q.a = mk(true, sa); q.b = mk(false, sb);
  q.step = (dt = 0.05) => { q.now += dt; const go = q.line.filter((l) => l[0] <= q.now); q.line = q.line.filter((l) => l[0] > q.now); for (const [, from, m] of go) (from === q.a ? q.b : q.a).d.message(m); for (const o of [q.a, q.b]) { if (o.off) continue; o.d.tick(dt); if (o.d.st === 'fight') o.b.tick(dt); } };
  q.run = (sec) => { for (let t = 0; t < sec; t += 0.05) q.step(); };
  q.start = (even = true) => { q.a.d.ask(q.a.team, even); const w = lag * 2 + 0.2; q.run(w); assert.equal(q.b.asked, 1); q.b.d.answer(true, q.b.team); q.run(w); q.a.d.set(); q.b.d.set(); q.run(w); assert.equal(q.a.d.st, 'fight'); assert.equal(q.b.d.st, 'fight'); return q; };
  return q;
};
// 人のかわりの操作
export const bot = (b, r, skill = 1) => { b.w = (b.w || 0) - 0.05; if (b.w > 0 || b.result || b.done || b.hold) return; b.w = 0.6; if (r() > skill) return; const i = b.allies.findIndex((a) => b.can(a.i)); if (i >= 0) { b.begin(i); b.waza(i, 0.5 + r() * 0.5); b.w = 3; return; } const c = b.allies.find((a) => b.sealed(a.i)); if (c) { b.unseal(c.i); b.w = 3; return; } const q = b.allies.find((a) => b.ready(a.i)); if (q) { b.rotate(b.slotOf(q.i) >= 4 ? 1 : -1); return; } if (b.front.some((a) => a.curse || a.down || a.hp < a.max * 0.35)) b.rotate(r() < 0.5 ? 1 : -1); };
export const match = (q, x = 1, y = 1, max = 600) => { const r = rng(Math.floor(q.rnd() * 1e9)); let t = 0; while (t < max && (q.a.d.st === 'fight' || q.b.d.st === 'fight')) { q.step(); t += 0.05; if (q.a.d.st === 'fight') bot(q.a.b, r, x); if (q.b.d.st === 'fight') bot(q.b.b, r, y); } return t; };
const other = { win: 'lose', lose: 'win', draw: 'draw', void: 'void' };

test('対戦: もうしこみから決着まで。どちらのスマホでも同じ決着になり、長すぎない', () => {
  const len = []; for (let n = 0; n < 10; n++) { const q = pair(undefined, undefined, 0.02 + n * 0.04); q.rnd = rng(n * 77 + 3); q.start(n % 2 === 0); len.push(match(q)); q.run(1); assert.equal(q.a.over.length, 1); assert.equal(q.b.over.length, 1); assert.equal(q.b.over[0], other[q.a.over[0]]); assert.notEqual(q.a.over[0], 'void'); assert.equal(q.a.b.result, q.a.over[0]); }
  assert.ok(Math.min(...len) > 35 && Math.max(...len) < 260, len.map((v) => v.toFixed(0)).join());
});
test('対戦: 途中で なんども切れても、止まって待ち、つながれば同じ体力から つづく', () => {
  const q = pair().start(), r = rng(5); let holds = 0;
  for (let k = 0; k < 6 && q.a.d.st === 'fight'; k++) { for (let t = 0; t < 120; t++) { q.step(); bot(q.a.b, r); bot(q.b.b, r); } q.cut = true; q.line = []; q.a.d.link(false); q.b.d.link(false); q.run(4); if (q.a.d.st !== 'fight') break; assert.ok(q.a.b.hold && q.b.b.hold); assert.ok(q.a.d.left > 0 && q.a.d.left < GIVE); holds++; const at = q.a.b.time; q.run(3); assert.equal(q.a.b.time, at); q.cut = false; q.a.d.link(true); q.b.d.link(true); q.run(0.6); assert.ok(!q.a.b.hold && !q.b.b.hold); for (const [x, y] of [[q.a.b, q.b.b], [q.b.b, q.a.b]]) { q.a.b.hold = q.b.b.hold = true; for (const o of [q.a, q.b]) o.d.send({ k: 'vs', ...o.b.state() }); q.cut = true; const l = q.line.splice(0); for (const [, from, m] of l) m.k === 'vs' && (from === q.a ? q.b : q.a).d.b.hear(m); q.cut = false; for (const f of x.foes) assert.ok(Math.abs(f.hp - y.allies[f.at].hp) <= y.allies[f.at].max * 0.05 + 1, `${f.hp} ${y.allies[f.at].hp}`); } }
  assert.ok(holds >= 3); match(q); q.run(1); assert.equal(q.b.over[0], other[q.a.over[0]]);
});
test('対戦: つながらないままなら、勝ち負けなしで終わる。決着の知らせだけが ぬけても、あとで同じ決着になる', () => {
  let q = pair().start(); q.run(5); q.cut = true; q.run(GIVE + 2); assert.deepEqual([q.a.over, q.b.over], [['void'], ['void']]); assert.deepEqual(q.a.d.score, { win: 0, lose: 0, draw: 0 });
  q = pair().start(); q.run(3); for (const a of q.a.b.allies) q.a.b.allies[a.i].hp = 1; q.b.b.sent.fill(1e5); q.b.b.dirty = true; for (let n = 0; n < 20 && !q.a.b.done; n++) q.step(); assert.ok(q.a.b.done && !q.a.b.result); while (q.b.d.st === 'fight') q.step(); q.line = []; assert.equal(q.b.over[0], 'win'); assert.equal(q.a.over.length, 0); q.run(1); assert.deepEqual(q.a.over, ['lose']);
  q = pair().start(); q.run(2); q.a.d.off(); q.b.d.off(); assert.deepEqual([q.a.over, q.b.over], [['void'], ['void']]);
  q = pair().start(); q.run(2); q.b.off = true; q.run(GIVE + 3); assert.deepEqual(q.a.over, ['void']); q.b.off = false; q.run(1); assert.deepEqual(q.b.over, ['void']);      // 片方だけが画面を消していた
});
test('対戦: 同時に全員たおれたら ひきわけ。こうさんすると、相手の勝ち', () => {
  let q = pair().start(); q.run(2); for (const o of [q.a, q.b]) o.b.end('lose'); q.run(1); assert.deepEqual([q.a.over, q.b.over], [['draw'], ['draw']]);
  q = pair().start(); q.run(2); q.b.b.end('flee'); q.run(1); assert.deepEqual([q.a.over, q.b.over], [['win'], ['lose']]); assert.deepEqual([q.a.d.score.win, q.b.d.score.lose], [1, 1]);
});
test('対戦: もう一回。ふたりとも押すと、新しい戦いが はじまる。やめたら、相手に伝わる', () => {
  const q = pair().start(); q.b.b.end('flee'); q.run(1); q.a.d.more(true); q.run(0.3); assert.ok(q.b.again && !q.b.re); q.b.d.more(true); q.run(0.4); assert.ok(q.a.re && q.b.re); assert.equal(q.a.d.id, q.b.d.id); q.a.d.set(); q.b.d.set(); q.run(0.4); assert.equal(q.a.d.st, 'fight'); assert.ok(q.a.b.allies.every((a) => a.hp === a.max)); assert.equal(q.a.d.theme(), q.b.d.theme());
  q.a.b.end('flee'); q.run(1); assert.deepEqual(q.b.over, ['win', 'win'].map((v, i) => (i ? v : 'lose'))); assert.deepEqual(q.b.d.score, { win: 1, lose: 1, draw: 0 }); q.a.d.more(false); q.run(0.3); assert.equal(q.b.again, false); assert.equal(q.a.d.st, 'idle');
  const w = pair().start(); w.b.b.end('flee'); w.run(1); w.a.d.more(true); w.run(0.3); w.b.d.more(true); w.a.d.more(false); w.run(0.5); assert.ok(w.b.cancel.includes('stop')); assert.equal(w.b.d.st, 'idle');      // おした直後に やめた
});
test('対戦: 手がはなせない・ことわる・返事がない・同時のもうしこみ', () => {
  let q = pair(); q.b.busy = true; q.a.d.ask(q.a.team, true); q.run(0.5); assert.deepEqual(q.a.cancel, ['busy']); assert.equal(q.a.d.st, 'idle');
  q = pair(); q.a.d.ask(q.a.team, true); q.run(0.3); q.b.d.answer(false); q.run(0.3); assert.deepEqual(q.a.cancel, ['no']);
  q = pair(); q.a.d.ask(q.a.team, true); q.run(0.3); q.a.d.stop(); q.run(0.3); assert.deepEqual(q.b.cancel, ['stop']); assert.equal(q.b.d.answer(true, q.b.team), false);
  q = pair(); q.cut = true; q.a.d.ask(q.a.team, true); q.run(32); assert.deepEqual(q.a.cancel, ['quiet']);
  q = pair(); q.a.d.ask(q.a.team, true); q.b.d.ask(q.b.team, false); q.run(0.6); assert.deepEqual([q.a.d.st, q.b.d.st], ['setup', 'setup']); assert.equal(q.a.d.id, q.b.d.id); assert.ok(q.a.d.even && q.b.d.even); q.a.d.set(); q.b.d.set(); q.run(0.4); assert.equal(q.b.d.st, 'fight');
  q = pair(); q.a.d.ask(q.a.team, true); q.run(0.3); q.b.d.answer(true, q.b.team); q.run(0.3); q.b.d.link(false); q.a.d.link(false); assert.deepEqual([q.a.cancel, q.b.cancel], [['cut'], ['cut']]);
});
test('対戦: 隊はセーブをさわらずに作り、レベルをそろえられる。うしろの3体は、ねらえない', () => {
  const s = save(A6, 12), was = JSON.stringify(s), t = teamOf(s, true); assert.equal(JSON.stringify(s), was); assert.ok(t.every((a) => a.lv === EVEN && a.hp === a.max)); assert.ok(teamOf(s, false).every((a) => a.lv === 12));
  const q = pair(save(A6), save(['kakiguma', null, null, null, 'karebaku', null])).start(); assert.deepEqual(q.a.b.foes.map((f) => [f.at, f.rear]), [[0, false], [4, true]]); assert.equal(q.a.b.aim(1), false); q.b.b.rotate(3); q.run(0.4); assert.deepEqual(q.a.b.foes.map((f) => f.rear), [true, false]); assert.equal(q.a.b.foe.id, 'karebaku'); match(q); q.run(1); assert.equal(q.b.over[0], other[q.a.over[0]]);
  const sa = save(A6), j = JSON.stringify(sa), p = pair(sa).start(); match(p); assert.equal(JSON.stringify(sa), j);
});
test('対戦: おかしな知らせは受けとらない。2人プレイの ほかの知らせは、今までどおり', () => {
  const t = pack(teamOf(save(A6), true)), ok = { k: 'vt', id: 'h1.0', t }; assert.ok(checkVs(ok)); const bad = (f) => { const q = structuredClone(ok); f(q.t); return checkVs(q); };
  for (const f of [(q) => { q[0][0] = '__proto__'; }, (q) => { q[0][1] = 9; }, (q) => { q[0][3] = 1e9; }, (q) => { q[0][4] = NaN; }, (q) => q.pop(), (q) => q.fill(0)]) assert.equal(bad(f), null);
  for (const m of [{ k: 'vs', id: 'h1.0' }, { k: 'vq', id: '<b>' }, { k: 'vo', id: 'h1.0', r: 'x' }, { k: 'va', id: 'h1.0', a: 9, f: 0 }, { k: 'vz', id: 'h1.0' }]) assert.equal(check(m), null);
  const got = [], c = new Coop({ name: 'x', host: false, send() {}, arm: () => 0, setArm(v) { got.push(v); }, duel: { message: (m) => got.push(m.k) }, foes: { list: SPAWNS.map(() => ({})) } }); c.message({ k: 'vq', id: 'h1.0', even: 1 }); c.message({ k: 'arm', v: 2 }); assert.deepEqual(got, ['vq', 2]); assert.ok(Versus);
});
