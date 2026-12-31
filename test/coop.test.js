import test from 'node:test'; import assert from 'node:assert/strict';
import { Battle, DUO } from '../src/battle.js'; import { check, Coop } from '../src/coop.js'; import { cleanCode, newCode, ABC, tidyName } from '../src/link.js';
import * as R from '../src/rules.js'; import { SPAWNS } from '../src/data.js'; import { play } from './bot.js';
const team = (lv = 8) => { const s = R.newState(); R.chooseStarter(s, 'chochiko'); for (const k of ['haniusa', 'kasakura', 'kazekomori', 'dongurin', 'denchi']) R.join(s, k, 1); R.setLv(s, lv); return s; };
const pair = () => {                                            // 2台のスマホのまねごと。line にためて、好きな順で届ける
  const line = [], mk = (host) => { const foes = { list: SPAWNS.map((d) => ({ d, p: { x: d.x, z: d.z }, rot: 0, dead: 0, y: { obj: { visible: true }, move: 0 } })), beaten(f) { f.dead = 75; } }, log = []; const c = new Coop({ name: host ? 'B' : 'A', host, send: (m) => line.push([!host, JSON.parse(JSON.stringify(m))]), clock: () => 50, setClock: (t) => (c.clk = t), arm: () => 1, setArm: (v) => (c.armv = v), foes, onFight: (F) => log.push(F), onOver: (F, r) => log.push(r), onCall: (n) => log.push(n), onJoined() {}, onLeft() { log.push('left'); }, onWaza() {} }); c.log = log; return c; };
  const a = mk(true), b = mk(false); return { a, b, line, run() { while (line.length) { const [toHost, m] = line.shift(); (toHost ? a : b).message(m); } } };
};
const i0 = SPAWNS.findIndex((d) => !d.guard && !d.boss && !d.keeper && !d.lord && d.foes.length === 1), info = (i, x = {}) => ({ i, x: SPAWNS[i].x, z: SPAWNS[i].z, foes: SPAWNS[i].foes, kind: SPAWNS[i].kind, lv: 5, grade: 'usual', team: 8, theme: 'field', song: 'battle', ...x });
const fight = async (q, i = i0) => { const mk = () => new Battle({ allies: R.battleParty(team()), foes: SPAWNS[i].foes, lv: 5 }), A = mk(), B = mk(); q.a.began(A, info(i)); q.run(); const w = q.b.ask(q.b.F); q.run(); const snap = await w; q.b.began(B, { ...q.b.F }); B.adopt(snap, 'A'); return { A, B, snap }; };

test('ふたり: 部屋コードは、まぎらわしい字がなく、書き方がちがっても読める', () => { for (let i = 0; i < 200; i++) assert.match(newCode(), new RegExp(`^[${ABC}]{6}$`)); assert.equal(cleanCode(' ａb3-k7p '), 'AB3K7P'); assert.equal(cleanCode('0O1I'), ''); assert.equal(tidyName('  あ\u202e\nいうえおかき'), 'あ いうえお'); assert.equal(tidyName(null), 'ともだち'); });
test('ふたり: おかしな知らせは、うけとらない', () => {
  for (const m of [null, 3, {}, { k: 'p', x: NaN, z: 0, r: 0 }, { k: 'p', x: '1', z: 0, r: 0 }, { k: 'w', f: [[9999, 0, 0, 0, 0]] }, { k: 'w', f: 'x' }, { k: 'arm', v: 7 }, { k: 'e', n: -1 }, { k: 'f', id: 'a', ...info(i0), kind: '__proto__' }, { k: 'f', id: 'a', ...info(i0), foes: ['houou'] }, { k: 'f', id: 'a', ...info(i0), theme: '<b>' }, { k: 's', id: 'a', max: [1], hp: [1, 2] }, { k: 'd', id: 'a', d: [-5], u: [] }, { k: 'z', id: 'a', u: 'constructor' }]) assert.equal(check(m), null, JSON.stringify(m));
  assert.ok(check({ k: 'f', id: 'a', ...info(i0) }));
});
test('ふたり: 敵の体力を分け合い、知らせが重なっても前後しても、同じ体力になる', async () => {
  const q = pair(), { A, B, snap } = await fight(q), one = snap.max[0] / DUO; assert.ok(Math.abs(A.foes[0].max - Math.round(one * DUO)) < 2); assert.deepEqual([A.foes[0].hp, A.foes[0].max], [B.foes[0].hp, B.foes[0].max]);
  A.hit(A.foes[0], 7, A.allies[0]); B.hit(B.foes[0], 9, B.allies[0]); q.a.report(); q.a.report(); q.b.report(); const old = q.line[0]; A.hit(A.foes[0], 5, A.allies[0]); q.a.report(); q.line.push(old); q.run();
  assert.equal(A.foes[0].hp, B.foes[0].hp); assert.equal(A.foes[0].hp, A.foes[0].max - 21); assert.equal(q.a.api.foes.list[i0].busy, undefined); assert.ok(q.b.api.foes.list[i0].busy);
  A.hit(A.foes[0], 1e6, A.allies[0]); assert.equal(A.result, 'win'); q.a.ended('win'); q.run(); assert.equal(B.result, 'win'); assert.equal(q.b.F, null); assert.ok(!q.b.api.foes.list[i0].busy);
});
test('ふたり: 片方の隊がたおれても、もう片方が勝てば勝ち。ふたりともたおれたら負け', async () => {
  let q = pair(), { A, B } = await fight(q); const fall = (b) => b.allies.forEach((a) => b.hurt(a, 1e6)); fall(A); assert.ok(A.bench && !A.result); A.tick(1); q.a.report(); q.run(); assert.ok(B.co.bench); B.hit(B.foes[0], 1e6, B.allies[0]); q.b.ended('win'); q.run(); assert.equal(A.result, 'win');
  q = pair(); ({ A, B } = await fight(q)); fall(A); q.a.report(); q.run(); fall(B); assert.equal(B.result, 'lose'); q.b.ended('lose'); q.run(); assert.equal(A.result, 'lose');
});
test('ふたり: 通信が切れたら、ひとり分の体力にもどって、つづけられる', async () => { const q = pair(), { A, B } = await fight(q), m = A.foes[0].max; q.a.drop(); q.b.drop(); assert.equal(A.co, null); assert.ok(Math.abs(A.foes[0].max - m / DUO) < 1.5); play(A, 3, 0.9); assert.ok(A.result); assert.ok(!B.result); assert.ok(!q.b.api.foes.list[i0].busy); });
test('ふたり: 相手の戦いが もう終わっていたら、加勢は取りやめになる', async () => { const q = pair(); q.a.began(new Battle({ allies: R.battleParty(team()), foes: SPAWNS[i0].foes, lv: 5 }), info(i0)); q.run(); const F = q.b.F, w = q.b.ask(F); q.a.ended('win'); q.run(); assert.equal(await w, null); assert.ok(q.b.api.foes.list[i0].dead > 0, 'たおした妖は、ふたりの世界から消える'); });
test('ふたり: 自動対戦。力を合わせて勝てて、どちらにも ごほうびが1回ずつ入る', async () => {
  let win = 0; for (let n = 0; n < 6; n++) { const q = pair(), { A, B } = await fight(q); for (let t = 0; t < 900 && !(A.result && B.result); t++) { for (const [b, c, sd] of [[A, q.a, 1], [B, q.b, 2]]) if (!b.result) { b.tick(0.2); const i = b.allies.findIndex((a) => b.can(a.i)); if (i >= 0) { b.waza(i, 0.7); c.waza(b.allies[i]); } c.report(); if (b.result) c.ended(b.result); } q.run(); } assert.equal(A.result, B.result); if (A.result === 'win') win++;
    for (const b of [A, B]) { const s = team(), o = { result: b.result, allies: b.allies, foes: SPAWNS[i0].foes, token: b.token, lv: 5 }, r = R.finishBattle(s, o); assert.ok(r.ok); assert.equal(R.finishBattle(s, o).ok, false); } }
  assert.ok(win >= 5, String(win));
});
test('ふたり: てつだいの勝ちでは、経験は入るが、仲間にはならず 本気のしるしも付かない', () => { const s = team(), b = new Battle({ allies: R.battleParty(s), foes: ['gouga'], grade: 'honki' }); b.won(); s.party.met.gouga = 99; const r = R.finishBattle(s, { result: 'win', allies: b.allies, foes: ['gouga'], token: b.token, grade: 'honki', help: true }, () => 0); assert.ok(r.exp > 0 && !r.friend && !('gouga' in s.party.hp) && !s.honki); });
test('ふたり: 妖は近い方のスマホが動かし、時刻と橋は部屋の主に合わせる', () => { const q = pair(), f = q.a.api.foes.list[i0], me = { x: f.p.x + 2, z: f.p.z, r: 0, a: 0, m: 0 }; q.b.tick(0.3, { x: f.p.x + 9, z: f.p.z, r: 0, a: 1, m: 0 }); q.run(); assert.ok(q.a.mine(f, me)); q.a.tick(0.3, me); q.run(); assert.ok(!q.b.mine(q.b.api.foes.list[i0], { x: f.p.x + 9, z: f.p.z })); assert.ok(q.b.api.foes.list[i0].net); assert.equal(q.b.clk, 50); assert.equal(q.b.armv, 1); });

test('ふたり: あとから来る仲間と、つぎの姿も、番号と体力がそろう', () => {
  for (const id of ['tenshou', 'wasure']) {
    const mk = () => new Battle({ allies: R.battleParty(team(30)), foes: [id], lv: null }), A = mk(), B = mk(), snap = check({ k: 's', id: 'a', ...A.share('B') }); assert.ok(snap?.w, '姿の合図もとどく'); B.adopt(snap, 'A');
    const both = (f) => { f(A); B.hear(A.mine, false); A.hear(B.mine, false); }, calm = (b) => { for (const a of b.allies) { a.act = 1e9; a.hp = a.max; } for (const f of b.foes) { f.act = f.big = 1e9; f.stun = 0; } }, go = () => { for (let i = 0; i < 160; i++) for (const b of [A, B]) { calm(b); b.tick(0.05); } }, same = (m) => { assert.deepEqual(A.foes.map((f) => [f.hp, !!f.away]), B.foes.map((f) => [f.hp, !!f.away]), m); };
    assert.ok(check({ k: 'd', id: 'a', d: A.mine, u: [], b: false }), '数が多くても、とどく'); both((b) => b.hit(b.foes[0], b.foes[0].max * 0.6, b.allies[0], true)); go(); same('よびだし'); assert.equal(A.kin(A.foes[0]).length, 2);
    both((b) => { for (const q of b.kin(b.foes[0])) b.hit(q, 1e6, b.allies[0], true); }); same('たおす'); assert.equal(B.kin(B.foes[0]).length, 0); both((b) => b.hit(b.foes[0], 1e7, b.allies[0], true));
    if (id === 'tenshou') assert.ok(A.result === 'win' && B.result === 'win'); else { go(); assert.ok(!A.result && !B.result && A.foe && B.foe); same('第2形態'); A.part(); assert.ok(A.foes.every((f) => f.hp <= f.max)); }
  }
});
