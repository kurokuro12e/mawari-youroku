import * as St from '../src/story.js';
import { MARKS, areaName, ground, heightAt } from '../src/land.js';
import { RUINS, STEP, solids } from '../src/ruins.js';
import test from 'node:test';
import { denOf, floorOf, walkAt } from '../src/dun.js';
import assert from 'node:assert/strict';
import { Battle } from '../src/battle.js';
import { play as bot } from './bot.js';
import * as R from '../src/rules.js';
import { HABITS, HONKI, HONKI_SAY } from '../src/honki.js';
import { kinOf, BIGS, stir, grown, threat, wildLv, FOES, LEGEND, LEGENDS, RANKS, SPAWNS, STARTERS, UNITS } from '../src/data.js';
import { Saver, encode, decode } from '../src/save.js';

const rng = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
// 物語をおえて、よく育った隊（レジェンドが鍵をかわしてくれる所から）
const late = (s, lv = 40) => { s.quest.nushi.step = 2; s.story = { last: 'c6-end', won: 7, lost: 0 }; s.side = Object.fromEntries(LEGENDS.map((l) => [l.id, { n: 5, told: [...l.need] }])); R.setLv(s, lv); for (const l of LEGENDS) s.party.met[l.id] = St.PROVE - 1; return s; };       // もう なんども力をしめした隊
const all = (s, pal = 'chochiko') => { R.chooseStarter(s, pal); s.party.order = ['kakiguma', pal, 'karebaku', 'kazekomori', 'dongurin', 'denchi']; s.party.hp = Object.fromEntries(s.party.order.map((k) => [k, 1])); return s; };
const make = (foes = ['karebaku'], seed = 1, lv = 1, pal) => { const s = all(R.newState(), pal); if (!pal) { s.party.order = ['chochiko', 'haniusa', 'kasakura', 'kazekomori', 'dongurin', 'denchi']; s.party.hp = Object.fromEntries(s.party.order.map((k) => [k, 1])); } if (lv > 1) R.gainExp(s, R.needExp(lv - 1)); return new Battle({ allies: R.battleParty(s), foes, rnd: rng(seed) }); };
// 隊をしたくして、通しで戦う
const play = (foes, seed, lv, skill, pal = 'chochiko', ready = null) => bot(ready || make(foes, seed, lv, pal), seed, skill);

test('回転: 6回で元にもどり、前衛と後衛が入れ替わる', () => {
  const b = make();
  assert.deepEqual(b.front.map((a) => a.id), ['chochiko', 'haniusa', 'kasakura']);
  b.rotate(1); assert.deepEqual(b.front.map((a) => a.id), ['denchi', 'chochiko', 'haniusa']);
  b.rotate(-1); b.rotate(3); assert.deepEqual(b.front.map((a) => a.id), ['kazekomori', 'dongurin', 'denchi']);
  b.rotate(3); assert.equal(b.at(0).id, 'chochiko');
  for (let k = -13; k < 13; k++) { b.rot = k; for (let i = 0; i < 6; i++) assert.equal(b.at(b.slotOf(i)).i, i); }
});

const big = (kind) => { const b = make(['kakiguma']); const f = b.foes[0]; f.wind = { kind, t: 1, max: 1, spun: 0, unit: 0, slot: 0 }; return [b, f]; };
test('大技: 避け方が3種類で違う', () => {
  let [b, f] = big('lock'); b.strike(f); assert.ok(b.allies[0].hp < b.allies[0].max);
  [b, f] = big('lock'); b.rotate(3); b.strike(f); assert.ok(b.allies.every((a) => a.hp === a.max), '印の仲間を後ろへ');
  [b, f] = big('slam'); b.strike(f); const hurt = b.allies[0].max - b.allies[0].hp;
  [b, f] = big('slam'); b.rotate(-1); assert.equal(b.at(0).id, 'haniusa'); b.strike(f); assert.ok(b.allies[1].max - b.allies[1].hp < hurt * 0.5, '盾で受ける');
  [b, f] = big('fog'); b.strike(f); assert.equal(b.front.filter((a) => a.curse).length, 1, 'ふつうの妖は 1体だけ');
  [b, f] = big('fog'); b.rotate(1); b.rotate(1); assert.ok(f.wind); b.rotate(1); assert.equal(f.wind, null); assert.ok(b.allies.every((a) => !a.curse), '3回まわして吹きはらう');
});

test('ふういん: 3体は SS だけ。ヌシとランクAは2体、ふつうの妖は1体で、しばらくすると とける', () => {
  for (const [id, n] of Object.entries({ karebaku: 1, sabik: 1, kagitcho2: 1, suiryu: 2, kazenushi: 2, sabi2: 2, tenshou: 3, wasure: 3, fuyu: 3 })) {
    const b = make([id]), f = b.foes[0]; for (const a of b.allies) { a.hp = a.max = 1e6; } for (let k = 0; k < 4; k++) { f.wind = { kind: 'fog', t: 1, max: 1, spun: 0, unit: 0, slot: 0 }; b.strike(f); b.rotate(2); assert.ok(b.allies.filter((a) => a.curse).length <= n, id); } assert.equal(b.allies.filter((a) => a.curse).length, n, id);
  }
  const b = make(['karebaku', 'sabik', 'sabiw']); for (const f of b.foes) { f.wind = { kind: 'fog', t: 1, max: 1, spun: 0, unit: 0, slot: 0 }; b.strike(f); } assert.equal(b.allies.filter((a) => a.curse).length, 1, '3体ならんでも 1体だけ');
  for (const a of b.allies) a.hp = a.max = 1e6; for (const f of b.foes) { f.f = { ...f.f, curse: 0 }; f.big = 1e9; f.wind = null; f.hp = f.max = 1e9; } for (let t = 0; t < 10.6; t += 0.05) b.tick(0.05); assert.ok(b.allies.every((a) => !a.curse), '自然にとける');
});

test('倒れた仲間は、その戦いでは起き上がらない。戦いが終わると起き上がる。全員たおれたら負け', () => {
  const b = make(); b.foes[0].stun = 999; b.foes[0].hp = b.foes[0].max = 1e6;
  b.hurt(b.allies[0], 999); assert.ok(b.allies[0].down); b.rotate(3); for (let i = 0; i < 1500; i++) b.tick(0.05); assert.ok(b.allies[0].down && b.allies[0].hp === 0, '後ろに回しても'); assert.equal(b.heal(b.allies[0], 50), 0);
  for (const result of ['win', 'flee']) { const s = all(R.newState()); R.finishBattle(s, { result, allies: [{ id: 'kakiguma', hp: 0, max: 40 }, { id: 'denchi', hp: 30, max: 40 }], foes: ['karebaku'], token: {} }, () => 0.99); assert.equal(s.party.hp.kakiguma, 0.3); assert.equal(s.party.hp.denchi, 0.75); }
  const c = make(); c.allies.forEach((a) => c.hurt(a, 9999)); assert.equal(c.result, 'lose');
});
test('前衛には、かならず だれかがいる: 回しても、たおれても、少ない隊でも', () => {
  const some = (b) => b.front.some((a) => !a.down);
  for (let mask = 1; mask < 64; mask++) {
    const s = all(R.newState()), ids = s.party.order; s.party.order = ids.map((k, i) => (mask >> i & 1 ? k : null)); const b = new Battle({ allies: R.battleParty(s), foes: ['karebaku'], rnd: rng(mask) }); assert.ok(some(b), 'はじまり ' + mask);
    for (const n of [1, 1, 1, -1, -1, 3, -3, 2, 1, 1, 1, 1, -2]) { b.rotate(n); assert.ok(some(b), mask + ' ' + n); }
    for (const a of b.allies) if (!b.result) { b.hurt(a, 9999); assert.ok(b.result || some(b), 'たおれたら、うしろから出る'); } assert.equal(b.result, 'lose');
  }
  const s = R.newState(); R.chooseStarter(s, 'chochiko'); assert.ok(!R.placeKey(s, 'chochiko', 4).ok, '編成でも、前をからにできない'); assert.equal(s.party.order[1], 'chochiko'); assert.ok(R.placeKey(s, 'chochiko', 0).ok); R.join(s, 'karebaku'); assert.ok(R.placeKey(s, 'chochiko', 3).ok);
  const b = make(['kakiguma']); b.allies.slice(1).forEach((a) => b.hurt(a, 9999)); const f = b.foes[0], a = b.allies[0]; f.f.big = ['lock']; b.windUp(f); assert.equal(f.wind.slot, b.slotOf(a.i)); b.rotate(1); const h = a.hp; b.strike(f); assert.equal(a.hp, h, 'ひとりだけの時は、場所を動けばかわせる');
});

test('必殺技・かいふう・道具の条件。かいふうは、うしろへ回してから', () => {
  const b = make(); assert.ok(!b.waza(0, 1)); b.allies[0].gauge = 100;
  b.allies[0].curse = true; assert.ok(!b.waza(0, 1), 'ふういん中は使えない'); assert.ok(!b.unseal(0) && b.allies[0].curse, '前では とけない');
  b.rotate(3); assert.ok(b.sealed(0) && b.unseal(0)); assert.ok(!b.unseal(0)); assert.ok(!b.waza(0, 1)); b.rotate(3); assert.ok(b.waza(0, 1)); assert.equal(b.allies[0].gauge, 0); assert.ok(b.foes[0].hp < b.foes[0].max);
  assert.ok(!b.item(0, 20), '満タンなら使わない'); b.allies[0].hp = 5; assert.ok(b.item(0, 20)); assert.ok(!b.item(0, 20));
});

test('勝敗のあと: 報酬は一度だけ、負けても進行は残る', () => {
  const s = all(R.newState()), b = make(['karebaku', 'kazekomori']); b.end('win');
  const o = { result: 'win', allies: b.allies, foes: ['karebaku', 'kazekomori'], token: b.token };
  const r = R.finishBattle(s, o, () => 0.99); assert.equal(r.gold, 26); assert.equal(s.gold, 86); assert.equal(R.lvOf(s, s.party.order[1]), 2);
  assert.ok(!R.finishBattle(s, o).ok); assert.equal(s.gold, 86);
  const l = R.finishBattle(s, { ...o, result: 'lose', token: {} }); assert.equal(l.lost, 8); assert.ok(Object.values(s.party.hp).every((v) => v === 1));
});

test('わざと道具は、前衛3体から選んだ相手だけ', () => {
  const b = make(); b.allies.forEach((a) => { a.gauge = 100; a.hp = 5; }); const [f, k] = [b.front[2], b.allies.find((a) => !b.isFront(a))];
  assert.ok(!b.waza(k.i, 1) && k.gauge === 100, '後ろの仲間は使えない'); assert.ok(b.item(k.i, 8) && k.hp === 13, '回復の道具は、うしろの仲間にも使える'); b.cool.item = 0;
  assert.ok(b.item(f.i, 8)); assert.equal(f.hp, 13); assert.ok(b.front.filter((a) => a !== f).every((a) => a.hp === 5), '選んだ相手だけかいふく');
  b.ev.length = 0; b.heal(Object.assign(b.front[1], { hp: b.front[1].max - 3.4 }), 9); assert.equal(b.ev[0].v, 3, '見せる数は整数');
  assert.ok(b.waza(f.i, 1)); assert.equal(f.gauge, 0); assert.equal(b.ev.findLast((e) => e.type === 'waza').a, f.i, '選んだ仲間のわざが出る');
  while (!b.isFront(k)) b.rotate(1); assert.ok(b.waza(k.i, 1), '前に回すと使える');
});

test('わざの準備中も戦いは進む。たおれると出せず、後ろへ回されても打てる', () => {
  const b = make(), a = b.front[1]; a.gauge = 100; assert.ok(!b.begin(b.allies.find((x) => !b.isFront(x)).i)); assert.ok(b.begin(a.i));
  const h = b.foes[0].hp; for (let i = 0; i < 60; i++) b.tick(0.05); assert.ok(b.time > 2.9 && b.foes[0].hp < h, '準備中も攻撃しあう');
  a.gauge = 100; b.rotate(3); a.curse = true; assert.ok(b.waza(a.i, 1), '大風やふういんでは止まらない'); assert.ok(!b.waza(a.i, 1), '二度は出ない');
  const c = b.front[1]; c.gauge = 100; c.curse = false; c.shield = 0; assert.ok(b.begin(c.i)); b.hurt(c, 999); assert.ok(!b.casting(c.i) && !b.waza(c.i, 1), 'たおれると出せない');
});

test('前の版のセーブを読みこめる', () => {
  const s = all(R.newState()); delete s.party; delete s.wins; s.v = 1; s.gold = 77;
  const e = JSON.parse(encode(s)); e.v = 1; const d = decode(JSON.stringify(e));
  assert.equal(d.gold, 77); assert.equal(d.party.order.length, 6);
  const o = { ...all(R.newState()), v: 2, hp: 9, maxHp: 30, atk: 5, def: 3, gold: 55, party: { order: ['hero', 'chochiko', 'haniusa', 'kasakura', 'kazekomori', 'dongurin'], hp: { chochiko: 1 } } }, f = JSON.parse(encode(o)); f.v = 2;
  const g = decode(JSON.stringify(f)); assert.equal(g.gold, 55); assert.ok(!g.party.order.includes('hero') && !('atk' in g));
});

test('強さの調整: 300戦の勝率と長さ', () => {
  const run = (foes, lv, skill) => { let win = 0, t = 0; for (let i = 0; i < 50; i++) { const b = play(foes, i * 7 + 3, lv, skill); win += b.result === 'win'; t += b.time; } return { win: win / 50, t: t / 50 }; };
  const rows = {};
  for (const [k, f, lv] of [['1体', ['karebaku'], 1], ['追う1体', ['kakiguma'], 1], ['2体', ['kakiguma', 'kakiguma'], 2]]) {
    const good = run(f, lv, 0.9), none = run(f, lv, 0); rows[k] = [good, none];
    console.log(k, 'まわす', good.win, good.t.toFixed(0) + '秒', '／放置', none.win, none.t.toFixed(0) + '秒');
    assert.ok(good.win >= 0.9, `${k} 予告に応じれば勝てる`); assert.ok(good.t > 14 && good.t < 80, `${k} 長さ`); assert.ok(good.t < none.t || none.win < good.win, `${k} 操作に意味がある`);
  }
  for (const lv of [2, 3, 4, 5]) { const a = run(['kazenushi'], lv, 0.9), z = run(['kazenushi'], lv, 0); rows['b' + lv] = [a, z]; console.log('ヌシ Lv' + lv, 'まわす', a.win, a.t.toFixed(0) + '秒', '／放置', z.win); }
  assert.ok(rows.b4[0].win >= 0.8 && rows.b4[1].win < 0.2 && rows.b4[0].t > 90 && rows.b4[0].t < 200, 'ヌシは、したくをして予告に応じれば勝てる');
  assert.ok(rows['2体'][1].win < 0.5, '2体を放置では勝ちにくい');
  for (const pal of ['chochiko', 'haniusa', 'kasakura']) { const r = [['karebaku'], ['kakiguma', 'kakiguma'], ['kazenushi']].map((f, i) => { let win = 0, t = 0; for (let k = 0; k < 30; k++) { const b = play(f, k * 11 + 5, [1, 2, 4][i], 0.9, pal); win += b.result === 'win'; t += b.time; } return [win / 30, t / 30]; }); console.log('相棒', pal, r.map((x) => `${x[0].toFixed(2)} ${x[1].toFixed(0)}秒`).join(' / ')); assert.ok(r.every((x) => x[0] >= 0.8 && x[1] < 215), `${pal} でも進める`); }
  assert.equal(new Set(SPAWNS.filter((x) => !x.boss && !x.guard && !x.keeper && !x.titan && !x.warden).map((x) => x.move)).size, 3);
});

test('章ボス: わざで吸いこみを止める。間に合わないと輪が半回転', () => {
  const go = () => { const b = make(['kazenushi']), f = b.foes[0]; f.bigs = 1; b.windUp(f); assert.equal(f.wind.kind, 'gale'); return [b, f]; };
  let [b, f] = go(); f.part = 1; b.hit(f, Math.floor(f.wind.need / 1.5) - 1, b.allies[0], true); assert.ok(f.wind); b.hit(f, 5, b.allies[0], true); f.part = 0; assert.equal(f.wind, null); assert.ok(f.stun > 0);
  const h = f.hp; b.hit(f, 10, b.allies[0]); assert.equal(h - f.hp, 15, 'しぼんでいる間はよく効く');
  [b, f] = go(); b.strike(f); assert.equal(b.rot, 3); assert.ok(b.allies.slice(0, 3).every((a) => a.hp < a.max)); assert.equal(f.wind, null);
});
test('章ボス: 左右の羽と頭をねらい分ける。羽は風を弱め、頭は大きく効くが はずれやすく、羽でかくされる', () => {
  const go = () => { const b = make(['kazenushi']); b.rnd = () => 0.5; return [b, b.foes[0]]; }, loss = (b, f, k, waza = true) => { f.part = k; const h = f.hp; b.hit(f, 10, b.allies[0], waza); return h - f.hp; };
  let [b, f] = go(); assert.equal(loss(b, f, 0), 10); assert.equal(loss(b, f, 1), 15, '頭は大ダメージ'); b.rnd = () => 0.1; assert.equal(loss(b, f, 1, false), 0, 'ふつうの攻撃は、頭に はずれる'); assert.equal(b.ev.at(-1).type, 'miss'); assert.equal(loss(b, f, 1), 15, 'わざは かならず当たる'); assert.equal(loss(b, f, 2, false), 10);
  assert.equal(f.parts[0].hp, f.parts[0].max - 10); assert.equal(f.parts[1].hp, f.parts[1].max - 30);
  [b, f] = go(); assert.ok(b.aimPart(1)); b.veil(f, 7); assert.notEqual(f.part, 1, 'かくされたら、羽へうつる'); assert.ok(!b.aimPart(1)); assert.ok(b.aimPart(2)); for (let t = 0; t < 7.2; t += 0.1) b.tickParts(f, 0.1); assert.ok(b.aimPart(1), '羽をひらけば、またねらえる');
  // 片方の羽: 風が弱く、輪は回されない。頭もかくせない
  const gale = (n) => { const [b, f] = go(); for (let k = 0; k < n; k++) b.wound(f, k * 2, 1e6); f.stun = 0; f.bigs = 1; b.windUp(f); return [b, f, f.wind.kind, f.wind.need]; }, [b0, f0, , n0] = gale(0), [b1, f1, , n1] = gale(1); assert.ok(n1 < n0 * 0.75); b0.strike(f0); b1.strike(f1); assert.equal(b0.rot, 3); assert.equal(b1.rot, 0); const low = (q) => q.allies.reduce((t, a) => t + a.max - a.hp, 0); assert.ok(low(b1) < low(b0) * 0.75);
  assert.notEqual(gale(2)[2], 'gale', '両方の羽が傷つくと、風をおこせない');
  [b, f] = go(); b.wound(f, 0, 1e6); assert.equal(f.part, 2, 'つぎの羽へ'); assert.equal(f.stun, 0); b.wound(f, 2, 1e6); assert.ok(f.stun >= 8); assert.equal(f.part, 1); f.hide = 0; const m = f.parts[0].max; for (let t = 0; t < 18; t += 0.1) { b.tickParts(f, 0.1); if (b.wings(f)) assert.equal(f.veil, 0); } assert.equal(b.wings(f), 0); assert.ok(f.parts[0].max > m, 'なおった羽は、すこし丈夫になる');
  [b, f] = go(); b.wound(f, 1, 1e6); assert.ok(f.stun >= 4 && f.parts[1].broken > 0);
});
test('章ボス: お腹は、ふくらんだ時だけ大きく効く。やぶると大風が止まり、しばらく おこせない', () => {
  const b = make(['kazenushi']), f = b.foes[0]; b.rnd = () => 0.5; assert.ok(b.aimPart(3)); let h = f.hp; b.hit(f, 10, b.allies[0], true); assert.equal(h - f.hp, 6); assert.equal(f.parts[3].hp, f.parts[3].max);
  f.bigs = 1; b.windUp(f); assert.ok(b.swollen(f)); h = f.hp; b.hit(f, 10, b.allies[0], true); assert.equal(h - f.hp, 16); assert.ok(f.parts[3].max < f.wind.need, 'ほかを攻めるより、早く止まる');
  b.hit(f, f.parts[3].hp, b.allies[0], true); assert.equal(f.wind, null); assert.ok(f.stun >= 7 && f.parts[3].broken > 0); f.stun = 0; f.bigs = 1; b.windUp(f); assert.notEqual(f.wind.kind, 'gale'); f.wind = null; for (let t = 0; t < 25; t += 0.1) b.tickParts(f, 0.1); f.stun = 0; f.bigs = 1; b.windUp(f); assert.equal(f.wind.kind, 'gale');
});
test('章ボス: ふたりの時も、部位の傷を分け合う', () => {
  const mk = () => { const b = make(['kazenushi']); b.rnd = () => 0.5; return b; }, A = mk(), B = mk(), snap = A.share('B'); assert.equal(snap.p.length, 4); B.adopt(snap, 'A'); assert.deepEqual(A.foes[0].parts.map((p) => p.max), B.foes[0].parts.map((p) => p.max));
  A.foes[0].part = 2; A.hit(A.foes[0], 50, A.allies[0], true); B.hear(A.mine, false, A.foes[0].dealt); B.hear(A.mine, false, A.foes[0].dealt); assert.equal(B.foes[0].parts[2].hp, A.foes[0].parts[2].hp); assert.equal(B.foes[0].hp, A.foes[0].hp);
  A.part(); assert.ok(A.foes[0].parts.every((p) => p.hp <= p.max && p.hp > 0));
});
test('章ボスの報酬は一度だけ。順番どおりにしか進まない。前の版からも引きつぐ', () => {
  const s = R.newState(); assert.ok(!R.acceptNushi(s).ok); assert.ok(!R.claimNushi(s).ok);
  s.quest.orbs.step = 2; assert.ok(R.acceptNushi(s).ok); assert.ok(!R.acceptNushi(s).ok);
  const g = s.gold; assert.ok(R.claimNushi(s).ok); assert.equal(s.gold, g + 300); assert.ok(!R.claimNushi(s).ok); assert.equal(s.gold, g + 300); assert.equal(s.items.soyokaze, 1);
  const o = all(R.newState()); delete o.quest.nushi; o.v = 3; o.party.hp.karebaku = 0.5; const e = JSON.parse(encode(o)); e.v = 3; const d = decode(JSON.stringify(e));
  assert.equal(d.quest.nushi.step, 0); assert.equal(d.party.hp.karebaku, 0.5);
});

test('最初の相棒: 3体で属性と役割が違い、選んだ1体だけ持つ。残りは進化形と、後半で出会える', () => {
  const ids = Object.keys(STARTERS); assert.equal(ids.length, 3); assert.equal(new Set(ids.map((k) => STARTERS[k].elem)).size, 3); assert.equal(new Set(ids.map((k) => UNITS[k].role)).size, 3);
  for (const id of ids) {
    const s = R.newState(); assert.equal(s.partner, null); assert.equal(R.keysOf(s).length, 0, 'はじめは誰もいない'); assert.ok(decode(encode(s)), '仲間なしでも記録できる');
    assert.ok(!R.chooseStarter(s, 'kazekomori').ok); assert.ok(R.chooseStarter(s, id).ok); assert.ok(!R.chooseStarter(s, ids.find((k) => k !== id)).ok, '一度だけ');
    assert.deepEqual(s.party.order, [null, id, null, null, null, null]); assert.deepEqual(R.keysOf(s), [id]); assert.ok(R.battleParty(s)[1].pal);
    for (const k of ids) { assert.equal(FOES[k].name, UNITS[k].name); assert.ok(!SPAWNS.some((d) => d.foes.includes(k)) && SPAWNS.some((d) => FOES[d.kind].of === k), '選ばなかった子の、はじめの姿は野にいない。進化形とは後半で出会える'); }
    const got = []; for (let i = 0; i < 40; i++) { const f = R.finishBattle(s, { result: 'win', allies: [], foes: ['karebaku'], token: {} }, () => 0.99).friend; if (f) got.push(f); }
    assert.deepEqual(got, ['karebaku'], 'たおした相手だけが仲間になる'); assert.deepEqual(s.party.order, ['karebaku', id, null, null, null, null], 'あいた枠に入る'); assert.equal(decode(encode(s)).partner, id);
  }
  const o = all(R.newState()); delete o.partner; o.v = 4; const e = JSON.parse(encode(o)); e.v = 4; const d = decode(JSON.stringify(e)); assert.equal(d.partner, 'chochiko'); assert.equal(R.keysOf(d).length, 6, '前からの記録の仲間は、そのまま');
});

test('少ない仲間: 1〜3体でも、予告に応じれば勝てる。あいた枠は戦わない', () => {
  const run = (ids, foes, lv) => { let win = 0, t = 0; for (let i = 0; i < 40; i++) { const s = R.newState(); R.chooseStarter(s, ids[0]); ids.slice(1).forEach((k) => R.join(s, k)); if (lv > 1) R.gainExp(s, R.needExp(lv - 1)); const b = play(foes, i * 7 + 3, lv, 0.9, null, new Battle({ allies: R.battleParty(s), foes, rnd: rng(i * 7 + 3) })); win += b.result === 'win'; t += b.time; assert.ok(b.allies.every((a) => !a.empty || (a.hp === 0 && a.down))); } return [win / 40, t / 40]; };
  for (const p of ['chochiko', 'haniusa', 'kasakura']) for (const [ids, f, lv] of [[[p], ['karebaku'], 1], [[p], ['kakiguma'], 1], [[p], ['kazekomori'], 1], [[p, 'karebaku'], ['kakiguma'], 1], [[p, 'karebaku', 'kakiguma'], ['kakiguma', 'karebaku'], 2], [[p, 'karebaku', 'kakiguma'], ['kazenushi'], 4]]) {
    const [w, t] = run(ids, f, lv); console.log(ids.join('+'), f.join('+'), 'Lv' + lv, w.toFixed(2), t.toFixed(0) + '秒'); assert.ok(w >= 0.8 && t < (f[0] === 'kazenushi' ? 220 : 75), ids + ' ' + f);
  }
});

test('ランク: 相棒3体は低め、ヌシは高く、全員に決まっている。能力もそろっている', () => {
  const n = (r) => RANKS.indexOf(r); assert.deepEqual(RANKS, ['E', 'D', 'C', 'B', 'A', 'S', 'SS']);
  for (const u of [...Object.values(UNITS), ...Object.values(FOES)]) assert.ok(n(u.rank) >= 0, u.name);
  for (const id of Object.keys(STARTERS)) assert.equal(UNITS[id].rank, 'D');
  assert.ok(n(FOES.kazenushi.rank) >= n('A')); assert.ok(Object.values(FOES).every((f) => f.boss || f.guard || f.of || n(f.rank) < n(FOES.kazenushi.rank)));
  const s = R.newState(); for (const id of Object.keys(UNITS)) { const t = R.unitStats(s, id); for (const k of ['max', 'atk', 'mag', 'def', 'spd']) assert.ok(t[k] > 0, id + k); }
  const a = R.unitStats(s, 'kasakura').mag; R.setLv(s, 5, 'kasakura'); assert.ok(R.unitStats(s, 'kasakura').mag > a, 'レベルで、ようりょくものびる');
});
test('ようりょくが高いほど、わざがよく効く', () => {
  const go = (mag) => { const b = make(['kazenushi']), i = b.allies.findIndex((a) => a.u.waza.kind === 'one'); while (!b.isFront(b.allies[i])) b.rotate(1); b.rnd = () => 0.5; b.allies[i].mag = mag; b.allies[i].gauge = 100; const h = b.foes[0].hp; b.waza(i, 1); return h - b.foes[0].hp; };
  assert.ok(go(20) > go(8));
});

test('進化: チョウチコは D→B→S。レベルがとどいた時だけ1段ずつ、前のトモリの記録も引きつぐ', () => {
  const s = R.newState(); assert.equal(R.readyToEvolve(s), null); R.chooseStarter(s, 'chochiko'); const e = UNITS.chochiko.evo;
  assert.deepEqual([UNITS.chochiko, ...e].map((u) => u.rank), ['D', 'B', 'S']); assert.deepEqual([UNITS.chochiko, ...e].map((u) => u.name), ['チョウチコ', 'バケチョウ', 'ダイカエン']);
  assert.equal(R.readyToEvolve(s), null); assert.ok(!R.evolve(s, 'chochiko').ok, 'レベル不足では進化しない'); assert.equal(R.formOf(s, 'chochiko'), 0);
  R.gainExp(s, R.needExp(e[0].lv - 1)); assert.equal(R.lvOf(s, 'chochiko'), e[0].lv); s.party.hp.chochiko = 0.4; const a = R.unitStats(s, 'chochiko');
  assert.equal(R.readyToEvolve(s), 'chochiko'); const r = R.evolve(s, 'chochiko'), b = R.unitStats(s, 'chochiko'); assert.ok(r.ok && r.to.rank === 'B'); assert.equal(s.party.hp.chochiko, 1);
  for (const k of ['max', 'atk', 'mag', 'def']) assert.ok(b[k] > a[k], k); assert.equal(R.readyToEvolve(s), null, '二重には進化しない'); assert.ok(!R.evolve(s, 'chochiko').ok);
  const p = R.battleParty(s)[1]; assert.equal(p.u.name, 'バケチョウ'); assert.equal(new Battle({ allies: R.battleParty(s), foes: ['karebaku'] }).allies[1].u.waza.name, e[0].waza.name);
  assert.equal(R.formOf(decode(encode(s)), 'chochiko'), 1, '記録に残る'); R.setLv(s, e[1].lv); assert.ok(R.evolve(s, 'chochiko').ok); assert.equal(R.unitOf(s, 'chochiko').rank, 'S'); assert.equal(R.nextForm(s, 'chochiko'), null);
  s.party.form.chochiko = 9; assert.equal(decode(encode(s)), null, 'おかしな姿は読まない');
  const o = R.newState(); delete o.party.form; Object.assign(o, { v: 6, partner: 'tomori' }); o.party.order[1] = 'tomori'; o.party.hp = { tomori: 0.5 }; const j = JSON.parse(encode(o)); j.v = 6; const d = decode(JSON.stringify(j));
  assert.equal(d.partner, 'chochiko'); assert.equal(d.party.order[1], 'chochiko'); assert.equal(d.party.hp.chochiko, 0.5); assert.ok(!('tomori' in d.party.hp));
});

test('相棒3体とも、レベル15と30で D→B→S に進化する', () => {
  const names = { chochiko: ['バケチョウ', 'ダイカエン'], haniusa: ['ドグウサ', 'シンツチオウ'], kasakura: ['バケカサ', 'アマノカイオウ'] };
  for (const id of Object.keys(STARTERS)) {
    const s = R.newState(); R.chooseStarter(s, id); R.setLv(s, 14); assert.equal(R.readyToEvolve(s), null); R.setLv(s, 15);
    assert.deepEqual([R.readyToEvolve(s), R.evolve(s, id).to.name, R.unitOf(s, id).rank, R.readyToEvolve(s)], [id, names[id][0], 'B', null]);
    R.setLv(s, 29); assert.equal(R.readyToEvolve(s), null); R.setLv(s, 30); assert.deepEqual([R.evolve(s, id).to.name, R.unitOf(s, id).rank], [names[id][1], 'S']); assert.equal(R.nextForm(s, id), null);
  }
});

test('版7の記録: ドテマとツユハは、体力も親しさもそのままハニウサとカサクラになる', () => {
  const o = R.newState(); Object.assign(o, { v: 7, partner: 'tsuyuha', lv: 9 }); o.party = { order: ['dotema', 'tsuyuha', null, null, null, 'chochiko'], hp: { dotema: 0.3, tsuyuha: 0.7, chochiko: 1 }, met: { dotema: 2 }, form: { chochiko: 1 } };
  const j = JSON.parse(encode(o)); j.v = 7; const d = decode(JSON.stringify(j));
  assert.equal(d.partner, 'kasakura'); assert.deepEqual(d.party, { order: ['haniusa', 'kasakura', null, null, null, 'chochiko'], hp: { haniusa: 0.3, kasakura: 0.7, chochiko: 1 }, met: { haniusa: 2 }, form: { chochiko: 1 }, xp: { haniusa: 360, kasakura: 360, chochiko: 360 } }, '進化ずみのチョウチコも、もどらない');
});

test('版8の記録: 仮の姿だった5体は、鍵の数も並びも体力もそのまま、役割の近い妖に入れかわる', () => {
  const old = ['togemari', 'chochiko', 'kinoko', 'kazane', 'rinne', 'fuwari'], o = R.newState(); Object.assign(o, { v: 8, partner: 'chochiko', lv: 5 });
  o.party = { order: old, hp: Object.fromEntries(old.map((k, i) => [k, (i + 1) / 10])), met: { rinne: 1 }, form: {} }; const j = JSON.parse(encode(o)); j.v = 8; const d = decode(JSON.stringify(j));
  assert.deepEqual(d.party.order, ['kakiguma', 'chochiko', 'karebaku', 'kazekomori', 'dongurin', 'denchi']); assert.deepEqual(Object.values(d.party.hp), [0.1, 0.2, 0.3, 0.4, 0.5, 0.6]); assert.deepEqual(d.party.met, { dongurin: 1 }); assert.equal(R.keysOf(d).length, 6);
});

test('レジェンド: 3体も大将も、勝つと確率で仲間に。そろうと遺跡がめざめ、仲間になったあとも何度でも戦える', () => {
  const s = late(all(R.newState())), win = (f, r = 0) => R.finishBattle(s, { result: 'win', allies: [], foes: [f], token: {} }, () => r);
  for (const k of LEGEND.need) { assert.equal(UNITS[k].rank, 'A'); assert.equal(FOES[k].rank, 'A'); assert.ok(SPAWNS.some((x) => x.kind === k && x.guard)); }
  assert.deepEqual(Object.keys(UNITS).filter((k) => UNITS[k].rank === 'SS' && !UNITS[k].season), LEGENDS.map((l) => l.id)); assert.ok(LEGENDS.every((l) => FOES[l.id]?.lord), '大将は、みんな遺跡で戦う');
  assert.deepEqual(R.waiting(s), []); 
  let r = win('rengesou', 0.99); assert.equal(r.friend, null, '勝っても、仲間になるとはかぎらない'); assert.ok(r.exp > 0 && r.gold > 0); r = win('rengesou'); assert.equal(r.friend, 'rengesou'); r = win('gouga'); assert.equal(R.legendGot(s), 2);
  R.finishBattle(s, { result: 'lose', allies: [], foes: ['suiryu'], token: {} }); assert.ok(!('suiryu' in s.party.hp), '負けたら仲間にならない');
  const token = {}; r = R.finishBattle(s, { result: 'win', allies: [], foes: ['suiryu'], token }, () => 0); assert.equal(r.friend, 'suiryu'); assert.ok(!R.finishBattle(s, { result: 'win', allies: [], foes: ['suiryu'], token }).ok);
  assert.ok(!('tenshou' in s.party.hp), '遺跡で勝つまでは仲間にならない'); R.finishBattle(s, { result: 'lose', allies: [], foes: ['tenshou'], token: {} }); assert.ok(!('tenshou' in s.party.hp)); assert.deepEqual(R.waiting(decode(encode(s))), ['tenshou'], '記録しても、遺跡で待っている'); win('karebaku');
  assert.equal(win('tenshou', 0.99).friend, null); assert.deepEqual(R.waiting(s), ['tenshou'], '仲間にならなくても、まだ待っている'); assert.equal(win('tenshou').friend, 'tenshou'); assert.equal(R.lvOf(s, 'tenshou'), 1); r = win('tenshou', 0.05); assert.equal(r.friend, null, '2体目は、半分の確率'); assert.equal(R.finishBattle(structuredClone(s), { result: 'win', allies: [], foes: ['tenshou'], token: {} }, () => 0.03).friend, 'tenshou~2'); assert.ok(r.exp > 0, '仲間になったあとも、戦って けいけんがもらえる'); assert.deepEqual(R.risen(s), ['tenshou'], '遺跡には、ずっと現れる'); assert.deepEqual(R.waiting(s), []); assert.ok('tenshou' in decode(encode(s)).party.hp); assert.equal(R.nextForm(s, 'tenshou'), null);
});
test('レジェンドのほかの組: 全部そろうまで遺跡はねむり、そろうと組の大将だけが現れる', () => {
  for (const L of LEGENDS.slice(1)) {
    const s = late(all(R.newState())); for (const l of LEGENDS) for (const k of [l.id, ...l.need]) delete s.party.hp[k];
    L.need.forEach((k, i) => { assert.equal(UNITS[k].rank, 'A'); assert.ok(SPAWNS.some((x) => x.kind === k && x.guard)); assert.ok(L.where[k] && L.meet[k]); const r = R.finishBattle(s, { result: 'win', allies: [], foes: [k], token: {} }, () => 0); assert.equal(r.friend, k); });
    assert.ok(!(L.id in s.party.hp)); assert.deepEqual(R.waiting(decode(encode(s))), [L.id]);
    {                                                              // 勝つまで仲間にならない。負けてもにげても、また挑める
      for (const result of ['lose', 'flee']) { R.finishBattle(s, { result, allies: [], foes: [L.id], token: {} }); assert.deepEqual(R.waiting(s), [L.id]); }
      const token = {}, r = R.finishBattle(s, { result: 'win', allies: [], foes: [L.id], token }, () => 0); assert.equal(r.friend, L.id); assert.equal(R.lvOf(s, L.id), 1); assert.ok(!R.finishBattle(s, { result: 'win', allies: [], foes: [L.id], token }).ok);
    }
    assert.deepEqual(R.waiting(s), []); assert.ok(L.id in decode(encode(s)).party.hp); assert.ok(!(LEGEND.id in s.party.hp));
  }
});
test('遺跡: 大将ごとに1つ。地面はたいらで、門から石だたみのまん中まで、当たりにぶつからずに行ける', () => {
  assert.deepEqual(RUINS.map((r) => r.legend).sort(), LEGENDS.map((l) => l.id).sort());
  for (const r of RUINS) {
    const d = SPAWNS.filter((x) => x.kind === r.legend); assert.equal(d.length, 1); assert.ok(d[0].lord); { const e = denOf(r.legend), f = floorOf(d[0].x, d[0].z); assert.ok(f.d === e && e.air && e.stage === r.part && walkAt(f, d[0].x, d[0].z) > 0.9, 'ふつうは入れない すみかに いる'); assert.ok(Math.hypot(e.door.x - r.x, e.door.z - r.z) < 6 && Math.hypot(e.out.x - r.x, e.out.z - r.z) < 2, '遺跡が 入り口'); } assert.ok(MARKS.some((m) => m.id === r.id && m.name === r.name)); assert.equal(areaName(r.x, r.z), r.name);
    assert.ok(Math.abs(heightAt(r.x, r.z) - r.y - STEP) < 0.01); let was = heightAt(r.x, r.z + 16);
    for (let a = 0; a < 6.28; a += 0.2) for (const k of [2, 6, 10]) assert.ok(ground(r.x + Math.cos(a) * k, r.z + Math.sin(a) * k) < r.y + 0.12, '地面が石だたみを突きぬけない');
    for (let q = 16; q >= 0; q -= 0.2) { const x = r.x, z = r.z + q, h = heightAt(x, z); assert.ok(Math.abs(h - was) < 0.22, `${r.name} 段差 ${q}`); was = h; assert.ok(solids(r).every((o) => Math.hypot(o.x - x, o.z - z) > o.r + 0.36), `${r.name} ふさがっている ${q}`); }
    assert.ok(SPAWNS.every((x) => x.kind === r.legend || Math.hypot(x.x - r.x, x.z - r.z) > 13), '野の妖が、遺跡の中に出ない');
  }
});
test('レジェンド3体の強さ: きたえて予告に応じれば勝てる。はじめたばかりや放置では勝てない', () => {
  for (const k of LEGENDS.flatMap((l) => l.need)) {
    const L = FOES[k].lv, row = [[Math.round(L / 3), 0.9], [Math.round(L * 2 / 3), 0.9], [L, 0.9], [L, 0]].map(([lv, skill]) => { let w = 0, t = 0; for (let i = 0; i < 30; i++) { const b = play([k], i * 7 + 3, lv, skill); w += b.result === 'win'; t += b.time; } return [w / 30, t / 30]; });
    console.log(UNITS[k].name, ['3分の1', '3分の2', `Lv${L}`, '放置'].map((n, i) => `${n} ${row[i][0].toFixed(2)} ${row[i][1].toFixed(0)}秒`).join(' / '));
    assert.ok(row[2][0] >= 0.85 && row[2][1] > 25 && row[2][1] < 130, k); assert.ok(row[0][0] < 0.5, k + ' 早すぎ'); assert.ok(row[3][0] < row[2][0], k + ' 放置');
  }
});

test('遺跡の大将の強さ: めやすのレベルで、予告に応じれば勝てる。クアドラはレベル30の難敵', () => {
  const T = ['chochiko', 'haniusa', 'kasakura', 'kazekomori', 'dongurin', 'denchi'], run = (id, lv, skill) => { let w = 0, t = 0; for (let i = 0; i < 30; i++) { const s = R.newState(); R.chooseStarter(s, T[0]); T.slice(1).forEach((k) => R.join(s, k, 1)); R.setLv(s, lv); for (let k; (k = R.readyToEvolve(s));) R.evolve(s, k); const b = bot(new Battle({ allies: R.battleParty(s), foes: [id], rnd: rng(i * 7 + 3) }), i * 7 + 3, skill); w += b.result === 'win'; t += b.time; } return [w / 30, t / 30]; };
  for (const [id, low] of [['tenshou', 10], ['houou', 13], ['quadra', 25]]) {
    const lv = FOES[id].lv, a = run(id, lv, 0.9), z = run(id, low, 0.9), n = run(id, lv, 0); console.log(FOES[id].name, `Lv${lv}`, a[0].toFixed(2), a[1].toFixed(0) + '秒', `／Lv${low}`, z[0].toFixed(2), '／放置', n[0].toFixed(2));
    assert.ok(a[0] >= 0.85 && a[1] > 60 && a[1] < 200, id); assert.ok(z[0] < 0.2, id + ' 早すぎ'); assert.ok(n[0] < 0.3, id + ' 放置');
  }
  assert.equal(FOES.quadra.lv, 30);
});

test('食べもの: 大好物は敵の手を止め、仲間になりやすい。1体に1回、ヌシとレジェンドには効かない', () => {
  const s = R.newState(); R.chooseStarter(s, 'chochiko'); for (const k of ['haniusa', 'kasakura', 'denchi']) { s.party.hp[k] = 1; }
  const go = (food) => { const b = new Battle({ allies: R.battleParty(s), foes: ['karebaku'] }); assert.ok(b.feed(food)); assert.ok(!b.feed(food)); return b; };
  assert.ok(go('imo').foes[0].stun > 3); assert.equal(go('imo').love.karebaku, 1); assert.ok(go('ringo').love.karebaku < 0.5);
  for (const id of ['kazenushi', 'gouga']) assert.ok(!new Battle({ allies: R.battleParty(s), foes: [id] }).feed('imo'));
  const win = (love) => R.finishBattle(structuredClone(s), { result: 'win', allies: [], foes: ['karebaku'], token: {}, love }, () => 0.3).friend;
  assert.equal(win({}), null); assert.equal(win({ karebaku: 1 }), 'karebaku');
});
test('レベルは妖ごと: まえで戦った子ほど、けいけんを多くもらう', () => {
  const s = R.newState(); for (const [i, k] of ['chochiko', 'kasakura', 'haniusa', 'karebaku'].entries()) { s.party.hp[k] = 1; s.party.xp[k] = 0; s.party.order[i] = k; }
  const a = [{ id: 'chochiko', hp: 9, max: 10, out: 40 }, { id: 'kasakura', hp: 9, max: 10, out: 20 }, { id: 'haniusa', hp: 9, max: 10, out: 0 }, { id: 'karebaku', hp: 9, max: 10, out: 40 }];
  R.finishBattle(s, { result: 'win', allies: a, foes: ['kakiguma'], token: { used: false } }, () => 0.99);
  const x = s.party.xp; assert.ok(x.chochiko > x.kasakura && x.kasakura > x.haniusa && x.haniusa > 0 && x.chochiko === x.karebaku, JSON.stringify(x));
});
test('野の妖は、場所ごとのレベルを持つ。仲間になる時は、そのレベルのまま。名所の主もそのまま。レジェンドだけレベル1から', () => {
  const lv = SPAWNS.filter((d) => !d.guard && !d.boss && !d.late && d.kuro === undefined && !d.sea && !d.dun && !/^e/.test(d.id)).map(wildLv); assert.ok(lv.every((n) => n >= 1 && n <= 12) && Math.min(...lv) <= 2 && Math.max(...lv) >= 9, String(lv));
  const s = all(R.newState()); R.setLv(s, 5); const a = R.battleParty(s), b = new Battle({ allies: a, foes: ['kozenigani'], lv: 8 }), c = new Battle({ allies: a, foes: ['kozenigani'], lv: 2 });
  assert.ok(b.foes[0].max > c.foes[0].max && b.foes[0].lv === 8); assert.equal(new Battle({ allies: a, foes: ['shamo'], lv: 8 }).foes[0].lv, 14, 'レジェンドは、めやすのレベルをしめす');
  s.party.met.kozenigani = R.SURE - 1; const r = R.finishBattle(s, { result: 'win', allies: b.allies, foes: ['kozenigani'], token: { used: false }, lv: 8 }, () => 0.99); assert.equal(r.friend, 'kozenigani'); assert.equal(R.lvOf(s, 'kozenigani'), 8);
  late(s); R.finishBattle(s, { result: 'win', allies: b.allies, foes: ['shamo'], token: { used: false } }, () => 0); assert.equal(R.lvOf(s, 'shamo'), 14);
});
test('仲間になるのは、たおした相手だけ。なかなか ならず、大好物と勝った数で上がり、いつかは必ず', () => {
  const r = rng(5), foes = ['kakiguma', 'karebaku'], wins = []; for (let n = 0; n < 400; n++) { const s = R.newState(); R.chooseStarter(s, 'chochiko'); let k = 0, f; do { k++; f = R.finishBattle(s, { result: 'win', allies: [], foes: ['kakiguma'], token: {} }, r).friend; } while (!f); assert.equal(f, 'kakiguma'); wins.push(k); }
  const avg = wins.reduce((a, b) => a + b) / 400; console.log('ランクDが仲間になるまで 平均', avg.toFixed(1), '回　最長', Math.max(...wins)); assert.ok(avg > 4 && avg < 8 && Math.max(...wins) <= R.SURE);
  for (let i = 0; i < 300; i++) { const s = R.newState(); R.chooseStarter(s, 'chochiko'); const f = R.finishBattle(s, { result: 'win', allies: [], foes, token: {} }, r).friend; assert.ok(f === null || foes.includes(f)); }
  assert.ok(R.chance('kagitcho', 1) < R.chance('dongurin', 1) && R.chance('dongurin', 1) < R.chance('kakiguma', 1)); assert.ok(R.chance('kakiguma', 1, 1) > R.chance('kakiguma', 1) + 0.2); assert.ok(R.chance('kakiguma', 1, 0, 18) < R.chance('kakiguma', 1));
});
test('見た目の強さ: 隊のレベルとくらべた4段階。つわものは、ふつうの妖よりずっと強い', () => {
  assert.deepEqual([[3, 5], [6, 5], [7, 5], [9, 5], [13, 5], [30, 30]].map(([a, b]) => threat(a, b)), [0, 0, 1, 2, 3, 0]); const e = SPAWNS.filter((d) => /^e/.test(d.id)); assert.ok(e.length >= 6 && e.every((d) => wildLv(d) >= 13));
  assert.ok(grown('kakiguma', 18).hp > grown('kakiguma', 12).hp * 1.8); assert.ok(play(['kozenigani', 'kozenigani'], 3, 5, 0.9, 'chochiko', new Battle({ allies: R.battleParty((() => { const s = all(R.newState()); R.setLv(s, 8); return s; })()), foes: ['kozenigani', 'kozenigani'], lv: 26, rnd: rng(3) })).result === 'lose');
});
test('レジェンドは、よび出される大将だけ。よび出すための仲間は、ふつうの妖', () => {
  assert.deepEqual(Object.keys(UNITS).filter((k) => UNITS[k].legend).sort(), LEGENDS.map((l) => l.id).sort());
  for (const l of LEGENDS) { assert.ok(FOES[l.id].lord); for (const k of l.need) assert.ok(!UNITS[k].legend && !FOES[k].lord && FOES[k].guard, k); }
});
test('仲間になりやすさ: ランクAもレジェンドも、数回から10回ほどの勝ちで仲間になる', () => {
  const r = rng(9), row = {}; for (const id of ['gouga', 'tenshou', 'quadra']) { const n = []; for (let i = 0; i < 600; i++) { const s = R.newState(); R.chooseStarter(s, 'chochiko'); late(s); s.party.met = {}; let k = 0; do k++; while (!R.finishBattle(s, { result: 'win', allies: [], foes: [id], token: {} }, r).friend); n.push(k); } row[id] = [n.reduce((a, b) => a + b) / n.length, Math.max(...n)]; }
  console.log('仲間になるまでの勝ち数（平均・最長）', JSON.stringify(row)); assert.ok(row.gouga[0] > 2.5 && row.gouga[0] < 6 && row.tenshou[0] > row.gouga[0] && row.tenshou[0] < 8); assert.ok(Object.values(row).every((q) => q[1] <= R.SURE));
});
test('ねている妖: ゆっくりなら起きず、走ると目をさます。ねこみの先手は、ふつうの先手より長い', () => {
  const near = (v) => { let n = 0; for (let d = 9; d > 1.2; d -= v / 60) { n = stir(n, d, v, 1 / 60); if (n >= 1) return true; } return false; };
  assert.equal(near(2.2), false); assert.equal(near(3.8), false, 'ふつうの歩きでも、まっすぐ近づけばまにあう'); assert.equal(near(7.2), true, '走ると起きる'); let n = 0.8; for (let i = 0; i < 300; i++) n = stir(n, 6, 0, 1 / 60); assert.equal(n, 0, '止まれば、また深くねむる');
  const s = R.newState(); R.chooseStarter(s, 'chochiko'); const st = (first) => new Battle({ allies: R.battleParty(s), foes: ['karebaku'], first }).foes[0].stun; assert.ok(st('nap') > st(true) && st(true) > st(false)); assert.ok(SPAWNS.filter((d) => d.nap).length >= 6);
});
test('一日: 昼→夕方→夜→朝と、とぎれずに色がうつる。夜の妖は夜だけ', async () => {
  const D = await import('../src/day.js'); let was = D.airAt(0); for (let t = 0; t <= D.LEN; t += 0.5) { const o = D.airAt(t); for (const k of ['sky', 'fog', 'key', 'tint']) for (const b of [16, 8, 0]) assert.ok(Math.abs(((o[k] >> b) & 255) - ((was[k] >> b) & 255)) <= 12, `${k} ${t}`); assert.ok(o.n >= 0 && o.n <= 1); was = o; }
  assert.deepEqual(D.airAt(0), D.airAt(D.LEN)); assert.equal(D.partOf(D.MORNING), 'day'); assert.equal(D.partOf(D.EVENING), 'night'); const s = { clock: 'x' }; D.fixDay(s); assert.equal(s.clock, D.MORNING); assert.ok(SPAWNS.filter((d) => d.when === 'night').length >= 5);
});

test('本気の再戦: 技ごとに、避け方がちがう', () => {
  const fresh = (id, seed = 4) => { const s = all(R.newState()); R.setLv(s, 14); return new Battle({ allies: R.battleParty(s), foes: [id], rnd: rng(seed), grade: 'honki', team: 14 }); };
  const wind = (b, kind) => { const f = b.foes[0]; f.f.big = [kind]; f.act = 1e9; b.windUp(f); assert.equal(f.wind.kind, kind); return f; }, run = (b, f, each) => { b.ev = []; for (let i = 0; i < 400 && f.wind; i++) { for (const a of b.allies) a.act = 1e9; f.act = 1e9; each?.(f.wind); b.tick(0.05); } return b.ev.filter((e) => e.type === 'hurt').length; };
  let b = fresh('tenshou'), f = wind(b, 'still'); assert.equal(run(b, f), 0, '動かなければ当たらない');
  b = fresh('tenshou'); f = wind(b, 'still'); assert.ok(run(b, f, (w) => { if (w.max - w.t > 1.5 && !w.moved) b.rotate(1); }) >= 3, '動くと、前衛みんなに当たる');
  b = fresh('tenshou'); f = wind(b, 'still'); b.rotate(1); assert.equal(run(b, f), 0, '出だしの回しおわりは、見のがす');
  b = fresh('tenshou'); f = wind(b, 'swap'); const u = f.wind.unit; let moved = false; assert.equal(run(b, f, (w) => { if (w.unit !== u) moved = true; if (moved && b.isFront(b.allies[w.unit])) b.rotate(b.slotOf(w.unit) === 2 ? 1 : -1); }), 0); assert.ok(moved, '印が、とちゅうでうつる');
  b = fresh('tenshou'); f = wind(b, 'twin'); let hits = 0; const g = b.allies.find((a) => a.u.role === 'guard'); run(b, f, (w) => { hits = Math.max(hits, 2 - w.left); if (b.slotOf(g.i) !== w.slot) b.rotate(((w.slot - b.slotOf(g.i) + 6) % 6) <= 3 ? 1 : -1); }); assert.equal(hits, 2); assert.equal(b.ev.filter((e) => e.type === 'dodge').length, 2, '2回とも、たて役が受ける');
  b = fresh('tenshou'); f = wind(b, 'charge'); b.hit(f, f.wind.need, b.allies[0], true); assert.ok(!f.wind && f.stun > 0, '攻めると、構えがくずれる');
  b = fresh('koga'); f = b.foes[0]; b.hit(f, 100, b.allies[0]); assert.equal(f.max - f.hp, 45); b.hit(f, 100, b.allies[0], true); b.hit(f, 100, b.allies[0]); assert.equal(f.max - f.hp, 245, 'わざで、かたい守りがくずれる');
  b = fresh('tenshou'); f = b.foes[0]; f.waves = []; b.hit(f, f.max * 0.4, b.allies[0], true); b.hit(f, f.max * 0.4, b.allies[0], true); assert.equal(f.phase, 2); b.windUp(f); assert.ok(f.chain >= 1, '弱ると、大技がつづけて来る');
});
test('再戦の強さ: ごほうび・記録・前のセーブ', () => {
  const win = (grade) => { const s = all(R.newState()); return [R.finishBattle(s, { result: 'win', allies: [], foes: ['gouga'], token: {}, grade }, () => 0.99), s]; };
  const [e] = win('easy'), [u] = win('usual'), [h, s] = win('honki'); assert.ok(e.gold < u.gold && u.gold < h.gold && e.exp < h.exp); assert.equal(R.honkiWins(s, 'gouga'), 1);
  const old = R.newState(); delete old.honki; delete old.fought; assert.equal(R.rematch(old, 'gouga'), false); assert.equal(R.honkiWins(old, 'gouga'), 0); old.party.met.gouga = 1; assert.equal(R.rematch(old, 'gouga'), true);
  for (const id of Object.keys(HONKI)) { const [habit, big] = HONKI[id]; assert.ok(HABITS[habit] && HONKI_SAY[id] && big.every((k) => BIGS[k]), id); }
});

const six = (lv, foes, x = {}) => { const s = R.newState(); R.chooseStarter(s, 'chochiko'); for (const k of ['suiryu', 'raizuku', 'gouga', 'hizan', 'sagi']) s.party.hp[k] = 1; s.party.order = ['chochiko', 'suiryu', 'raizuku', 'gouga', 'hizan', 'sagi']; R.setLv(s, lv); const b = new Battle({ allies: R.battleParty(s), foes, lv: null, rnd: rng(9), ...x }); for (const a of b.allies) a.act = 1e9; return b; };
const step = (b, sec, each) => { for (let t = 0; t < sec && !b.result; t += 0.05) { for (const a of b.allies) { a.act = 1e9; a.hp = a.max; a.down = false; } for (const f of b.foes) { f.act = 1e9; f.big = 1e9; } each?.(); b.tick(0.05); } };
test('仲間よび: 大将は、解放に必要だった仲間を みんな呼ぶ。仲間がかばう間は、本体に効きにくい', () => {
  for (const L of LEGENDS) assert.deepEqual([...kinOf(L.id)].sort(), [...L.need].sort(), L.id);
  for (const id of ['tenshou', 'houou', 'quadra', 'kazenushi']) {
    const b = six(20, [id]), f = b.foes[0], n = f.waves.length; f.parts = null; assert.equal(b.foes.filter((q) => q.hp > 0).length, 1);
    for (let k = 0; k < n; k++) {
      f.stun = 0; const h = f.hp; b.hit(f, f.max * 0.9, b.allies[0], true); assert.ok(f.hp > 0 && f.hp >= Math.floor(f.max * f.waves[k].at) && f.hp < h, 'つぎの仲間がくるまで、たおれない'); step(b, 0.2); const kin = b.kin(f); assert.equal(kin.length, f.waves[k].who.length); assert.equal(b.foe, kin[0], 'ねらいは、よばれた仲間へうつる');
      const g = f.hp; b.hit(f, 100, b.allies[0], true); assert.ok(g - f.hp <= 60, '仲間がかばう'); for (const q of kin) { q.f.armor = false; b.hit(q, 1e6, b.allies[0], true); } assert.ok(f.stun > 5 && b.foe === f, 'みんな いなくなると、ひるむ');
    }
    assert.ok(b.ev.some((e) => e.type === 'call')); f.stun = 0; b.hit(f, 1e6, b.allies[0], true); assert.equal(b.result, 'win');
  }
});
test('ワスレの第2形態: たおれずに姿がかわり、神託は向き、鐘は わざで切りぬける', () => {
  const b = six(33, ['wasure']), f = b.foes[0]; b.allies[2].down = true; b.allies[2].hp = 0; b.allies[3].curse = true; b.hit(f, 1e7, b.allies[0], true); assert.equal(b.result, null); const g = b.foe; assert.equal(g.id, 'wasure2'); assert.equal(g.hp, g.max); assert.ok(!b.allies[2].down && !b.allies[3].curse, '仲間が立ち上がる');
  const t = g.act; b.tick(1); assert.equal(g.act, t, '変わる間は、止まっている'); step(b, 6); assert.equal(b.kin(g).length, 2); for (const q of b.kin(g)) b.hit(q, 1e6, b.allies[0], true); assert.ok(g.stun > 0);
  const wind = (k) => { g.stun = 0; g.f.big = [k]; g.bigs = 0; b.windUp(g); assert.equal(g.wind.kind, k); return g.wind; };
  let w = wind('order'); const d = Math.sign(w.need); b.rotate(-d); assert.ok(g.wind); for (let i = 0; i < 4 && g.wind; i++) b.rotate(d); assert.equal(g.wind, null, '言われた向きに回すと とける');
  w = wind('order'); b.ev = []; b.strike(g); assert.ok(b.ev.some((e) => e.type === 'hurt'), 'まちがえると、当たる');
  w = wind('doom'); for (let i = 0; i < w.need; i++) { const a = b.front[0]; a.gauge = 100; b.waza(a.i, 1); } assert.ok(!g.wind && g.stun > 0, 'わざで、鐘が止まる'); g.stun = 0; b.hit(g, 1e7, b.allies[0], true); assert.equal(b.result, 'win');
});

// ---- 巨大ヌシ（画面いっぱいの巨大な敵）
const giant = (x) => { const b = six(24, ['iwato'], x), f = b.foes[0]; f.act = 1e9; b.rnd = () => 0.5; return [b, f]; };
const cast = (b, f, k) => { f.wind = null; f.stuck = null; f.f.big = [k]; f.bigs = 0; b.windUp(f); return f.wind; };
const tankTo = (b, want) => { for (let i = 0; i < 6; i++) { if (b.allies.some((a) => a.u.role === 'guard' && !a.down && want(b.slotOf(a.i)))) return; b.rot++; } assert.fail('たて役が とどかない'); };
test('巨大ヌシ: ふみつぶしは、影の中にたて役がいれば受けとめ、手がめりこむ', () => {
  const [b, f] = giant(), w = cast(b, f, 'press'); assert.equal(w.slots.length, 2); tankTo(b, (k) => w.slots.includes(k)); const hp = b.allies.map((a) => a.hp); b.strike(f);
  assert.equal(b.allies.filter((a, i) => a.hp < hp[i]).length, 1, '受けるのは、たて役だけ'); assert.ok(f.stuck && f.part === f.stuck.k); const h = f.hp; b.hit(f, 100, b.allies[0], true); assert.equal(h - f.hp, 160, 'めりこんだ手には、よく効く');
  f.big = 1e9; for (let t = 0; t < 7; t += 0.1) b.tick(0.1); assert.equal(f.stuck, null);
  const w2 = cast(b, f, 'press'); assert.notEqual(w2.hand, w.hand, '左右の手を、かわるがわる'); const gs = b.allies.filter((a) => a.u.role === 'guard'); for (let i = 0; i < 6 && gs.some((a) => w2.slots.includes(b.slotOf(a.i))); i++) b.rot++; if (gs.every((a) => !w2.slots.includes(b.slotOf(a.i)))) { const was = b.allies.map((a) => a.hp); b.strike(f); assert.equal(b.allies.filter((a, i) => a.hp < was[i]).length, 2); assert.equal(f.stuck, null); }
});
test('巨大ヌシ: なぎはらいは、さいごの瞬間に回した時だけ とびこえられる', () => {
  let [b, f] = giant(), w = cast(b, f, 'sweep'), hp = b.allies.map((a) => a.hp); b.rotate(1); assert.ok(!w.leapt && w.early); b.strike(f); assert.equal(b.allies.filter((a, i) => a.hp < hp[i]).length, 3);
  [b, f] = giant(); w = cast(b, f, 'sweep'); w.t = w.leap - 0.05; hp = b.allies.map((a) => a.hp); b.rotate(1); assert.ok(w.leapt); b.strike(f); assert.deepEqual(b.allies.map((a) => a.hp), hp); assert.equal(f.wind, null);
});
test('巨大ヌシ: しびれた手の大技は出せず、ふり上げた手をしびれさせると止まる。両手なら ひざをつく', () => {
  const [b, f] = giant(); b.wound(f, 0, 1e9); for (let i = 0; i < 4; i++) { assert.equal(cast(b, f, 'press').hand, 2); assert.equal(cast(b, f, 'sweep').hand, 2); }
  b.wound(f, 2, 1e9); assert.equal(f.wind, null); assert.ok(f.stun >= 8 && f.part === 1); f.stun = 0; assert.equal(cast(b, f, 'press').kind, 'still');
});
test('巨大ヌシ: 大すいこみは、口をねらって止める。止めないと、わざの光をのまれる', () => {
  let [b, f] = giant(), w = cast(b, f, 'inhale'); assert.ok(b.swollen(f) && b.aimPart(3)); b.hit(f, w.need, b.allies[0], true); assert.equal(f.wind, null); assert.ok(f.stun > 0);
  [b, f] = giant(); cast(b, f, 'inhale'); for (const a of b.allies) a.gauge = 80; b.strike(f); assert.ok(b.front.every((a) => a.gauge < 50) && b.allies.filter((a) => !b.isFront(a)).every((a) => a.gauge === 80));
});
test('巨大ヌシ: 体力が半分になると身をのりだす。勝っても仲間にならず、ごほうびは1度だけ', () => {
  const [b, f] = giant(); f.part = 0; b.wound(f, 2, 1e9); b.hit(f, f.hp - Math.floor(f.max * 0.5) + 5, b.allies[0], true); assert.ok(f.risen && b.rest > 0 && !f.parts[2].broken); assert.deepEqual(f.f.big, FOES.iwato.big2);
  const s = R.newState(); R.chooseStarter(s, 'chochiko'); const n = Object.keys(s.party.hp).length; for (let i = 0; i < 40; i++) { const r = R.finishBattle(s, { result: 'win', allies: b.allies.filter((a) => a.id === 'chochiko'), foes: ['iwato'], token: { used: false }, love: { iwato: 1 } }, () => 0); assert.ok(!r.friend); } assert.equal(Object.keys(s.party.hp).length, n);
  const g = s.gold; assert.ok(R.claimTitan(s, 'iwato').ok); assert.ok(s.gold > g && s.items.iwajo === 1); const g2 = s.gold; assert.ok(!R.claimTitan(s, 'iwato').ok); assert.equal(s.gold, g2); assert.equal(s.items.iwajo, 1);
});

test('食べものは、えらんだ敵1体ごとにあげられる。同じ妖が2体いても、よろこんだほうの心が残る', () => {
  const s = all(R.newState()), b = new Battle({ allies: R.battleParty(s), foes: ['kazekomori', 'karebaku', 'kazekomori'] }), [x, y, z] = b.foes;
  assert.deepEqual(b.foes.map((f) => b.likes(f)), ['ringo', 'imo', 'ringo']);
  assert.ok(b.feed('ringo', x)); assert.ok(b.feed('imo', z)); assert.ok(b.feed('imo', y)); assert.ok(!b.feed('ringo', x)); assert.deepEqual([x.love, y.love, z.love], [1, 1, 0.35]);
  assert.deepEqual(b.love, { kazekomori: 1, karebaku: 1 }); const n = new Battle({ allies: R.battleParty(s), foes: ['kazenushi'] }); assert.equal(n.likes(n.foes[0]), null); assert.ok(!n.eats(n.foes[0]));
});
