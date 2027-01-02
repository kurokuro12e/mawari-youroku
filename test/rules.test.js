import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../src/rules.js';
import { ART, keySvg } from '../src/keyart.js';
import { ITEMS, SHOP, talk, QUEST, NPCS, KEYS, UNITS, FOES, SPAWNS } from '../src/data.js';
import { SPOTS } from '../src/seek.js';
import { Saver, encode, decode, valid } from '../src/save.js';

class Mem { constructor() { this.m = new Map(); } getItem(k) { return this.m.get(k) ?? null; } setItem(k, v) { this.m.set(k, String(v)); } }

const full = () => { const s = R.newState(); R.chooseStarter(s, 'chochiko'); s.party.order = ['kakiguma', 'chochiko', 'karebaku', 'kazekomori', 'dongurin', 'denchi']; s.party.hp = Object.fromEntries(s.party.order.map((k) => [k, 1])); return s; };
test('買い物: お金が減り、足りなければ何も変わらない', () => {
  const s = full();
  assert.ok(R.buy(s, 'kizu').ok);
  assert.equal(s.gold, 48); assert.equal(s.items.kizu, 4);
  s.gold = 5;
  const b = JSON.stringify(s);
  assert.ok(!R.buy(s, 'kinoken').ok);
  assert.ok(!R.buy(s, 'udewa').ok, '売り物でない品は買えない');
  assert.equal(JSON.stringify(s), b);
});

test('道具と装備', () => {
  const s = full(); assert.equal(s.items.kizu, 3, 'はじめに3つ'); s.items.kizu = 1;
  assert.ok(!R.use(s, 'kizu').ok, 'みんな元気なら減らない'); s.party.hp.karebaku = 0.5; s.party.hp.chochiko = 0.1;
  assert.ok(R.use(s, 'kizu').ok);
  assert.ok(s.party.hp.chochiko > 0.7 && s.party.hp.karebaku === 0.5); assert.equal(s.items.kizu, undefined);
  assert.ok(!R.use(s, 'kizu').ok);
  assert.ok(!R.equip(s, 'kinoken').ok);
  R.add(s, 'kinoken');
  R.equip(s, 'kinoken'); assert.equal(R.stats(s).atk, 4);
  R.equip(s, 'kinoken'); assert.equal(R.stats(s).atk, 0);
});

test('宿屋: お金がないと泊まれない', () => {
  const s = full();
  s.party.hp.dongurin = 0.2; assert.ok(R.rest(s).ok); assert.ok(Object.values(s.party.hp).every((v) => v === 1)); assert.equal(s.gold, 52);
  s.gold = 7; s.party.hp.dongurin = 0.2;
  assert.ok(!R.rest(s).ok); assert.equal(s.party.hp.dongurin, 0.2);
});

test('クエスト: 引き受ける前は拾えず、報酬は一度だけ', () => {
  const s = full();
  assert.ok(!R.pickOrb(s, 'hana').ok);
  assert.ok(R.accept(s).ok); assert.ok(!R.accept(s).ok);
  assert.ok(!R.claim(s).ok);
  for (const o of QUEST.orbs) { assert.ok(R.pickOrb(s, o.id).ok); assert.ok(!R.pickOrb(s, o.id).ok); }
  assert.ok(!R.pickOrb(s, 'nai').ok);
  const g = s.gold;
  assert.ok(R.claim(s).ok);
  assert.equal(s.gold, g + 120); assert.equal(s.items.udewa, 1); assert.equal(R.lvOf(s, s.party.order[1]), 1, '経験値は戦いだけ');
  const t = decode(encode(s));                       // 保存して読み直しても二重に受け取れない
  assert.ok(!R.claim(t).ok); assert.equal(t.gold, s.gold);
});

test('会話: どの段階でも全員が話せる', () => {
  const s = full();
  const all = () => NPCS.forEach((n) => assert.ok(talk(n.id, s).lines.every((l) => l && !/undefined/.test(l)), n.id));
  all(); R.accept(s); all();
  for (const o of QUEST.orbs) { R.pickOrb(s, o.id); all(); }
  R.claim(s); all();
});

test('セーブ: 壊れたらバックアップから復旧', () => {
  const m = new Mem(), sv = new Saver(m), s = full();
  s.gold = 1; assert.ok(sv.save(s, true).ok);
  s.gold = 2; sv.save(s, true);
  s.gold = 3; sv.save(s, true);
  assert.equal(sv.load().data.gold, 3);
  m.setItem('mawari.save', m.getItem('mawari.save').replace('"sum":"', '"sum":"x'));
  let r = sv.load(); assert.equal(r.data.gold, 2); assert.ok(r.broken);
  m.setItem('mawari.save.bak1', '{');
  assert.equal(sv.load().data.gold, 1);
  s.gold = 9; sv.save(s, true);                       // 壊れたデータでバックアップを上書きしない
  assert.equal(decode(m.getItem('mawari.save.bak2')).gold, 1);
});

test('セーブ: 失敗は知らせる・おかしな値は書かない', () => {
  const bad = { getItem: () => null, setItem: () => { throw new Error('full'); } };
  assert.ok(!new Saver(bad).save(full()).ok);
  const m = new Mem(), s = full(); s.gold = NaN;
  assert.ok(!new Saver(m).save(s).ok); assert.equal(m.getItem('mawari.save'), null);
  assert.ok(new Saver({ getItem() { throw new Error('x'); } }).load().blocked);
});

test('鍵: 仲間1体に1本、形と色がすべて違う。心が通うのは たおした相手だけで、二重にはもらえない', () => {
  assert.deepEqual(Object.keys(KEYS).sort(), Object.keys(UNITS).sort()); assert.equal(new Set(Object.values(KEYS).map((k) => k.color)).size, Object.keys(KEYS).length);
  const s = full(); assert.equal(R.keysOf(s).length, 6); assert.ok(!('hero' in UNITS), '主人公は戦わない');
  const win = (...foes) => R.finishBattle(s, { result: 'win', allies: [], foes, token: {} }, () => 0.99).friend;
  for (let i = 0; i < 20; i++) assert.equal(win('karebaku', 'kazekomori'), null, 'もう仲間の妖に勝っても、ほかの子は来ない'); for (let i = 1; i < R.SURE; i++) assert.equal(win('haniusa'), null); assert.equal(win('haniusa'), 'haniusa'); assert.equal(win('haniusa'), null); assert.equal(R.keysOf(s).length, 7);
  assert.ok(!R.swapKey(s, 'kasakura', 'chochiko').ok, '持っていない鍵は通せない');
  assert.ok(R.swapKey(s, 'haniusa', 'karebaku').ok); assert.deepEqual(s.party.order, ['kakiguma', 'chochiko', 'haniusa', 'kazekomori', 'dongurin', 'denchi']);
  assert.ok(R.swapKey(s, 'denchi', 'kakiguma').ok); assert.equal(s.party.order[0], 'denchi'); assert.equal(s.party.order[5], 'kakiguma');
  assert.equal(R.keysOf(decode(encode(s))).length, 7);
});

test('野の妖: みんなAかSまで進化し、名所のAとレジェンドは進化しない。古い段階の数が残っていても壊れない', () => {
  const want = { kazekomori: ['D', 15, 'A'], denchi: ['C', 30, 'S'], karebaku: ['D', 15, 'A'], kakiguma: ['D', 30, 'S'], dongurin: ['C', 25, 'A'], kozenigani: ['C', 25, 'A'], kagitcho: ['B', 30, 'S'], kakashimaru: ['C', 28, 'A'], momoguruma: ['B', 30, 'S'], yuokegame: ['C', 34, 'A'], kamaimori: ['B', 36, 'S'], kamakurashi: ['B', 37, 'S'], andokojo: ['B', 38, 'S'], yozorayagi: ['B', 40, 'S'], hoshimoguri: ['B', 41, 'S'] };
  for (const [id, [a, lv, b]] of Object.entries(want)) {
    const s = R.newState(); R.join(s, id); assert.equal(R.unitOf(s, id).rank, a); R.setLv(s, lv - 1); assert.ok(!R.readyToEvolve(s));
    R.setLv(s, lv); assert.equal(R.readyToEvolve(s), id); assert.ok(UNITS[id].grow && UNITS[id].wisp.length === 3); R.evolve(s, id); assert.equal(R.unitOf(s, id).rank, b); R.setLv(s, 50); assert.ok(!R.readyToEvolve(s));
  }
  for (const id of Object.keys(UNITS).filter((k) => !UNITS[k].evo)) { assert.ok(['A', 'S', 'SS'].includes(UNITS[id].rank), id); const s = R.newState(); R.join(s, id); R.setLv(s, 50); assert.ok(!R.readyToEvolve(s)); assert.ok(!R.nextForm(s, id)); }
});

test('日記は3冊。たがいに混ざらず、前からの記録は日記1になる', () => {
  const m = new Mem(), sv = new Saver(m), a = full(), b = R.newState(); a.name = 'ユウ'; b.name = 'リン'; b.gold = 7;
  assert.ok(sv.save(a).ok); sv.slot = 3; assert.ok(sv.save(b).ok); assert.ok(m.getItem('mawari.save') && m.getItem('mawari.save3'));
  const [x, y, z] = sv.all(); assert.equal(x.data.name, 'ユウ'); assert.equal(y.data, null); assert.equal(z.data.gold, 7); assert.ok(z.at > 0);
  b.gold = 8; sv.save(b, true); m.setItem('mawari.save3', 'x'); assert.equal(sv.load().data.gold, 7); assert.equal(sv.load(1).data.gold, a.gold);
  const o = full(); delete o.name; o.v = 9; const j = JSON.parse(encode(o)); j.v = 9; assert.equal(decode(JSON.stringify(j)).name, '');
});

test('野のきらきら: 陸の上に散らばり、拾うと10分は光らない。開き直しても二重に取れない', async () => {
  const { GLINTS, lit, pickGlint, BACK } = await import('../src/glints.js'), { wet, coast } = await import('../src/land.js');
  assert.ok(GLINTS.length >= 40); for (const g of GLINTS) assert.ok(wet(g.x, g.z) < 0.03 && coast(g.x, g.z) > 4);
  assert.ok(new Set(GLINTS.map((g) => g.item)).size >= 5);
  const s = full(), g = GLINTS.find((q) => q.item !== 'gold'), n = R.count(s, g.item); assert.equal(pickGlint(s, g, R.add).item, g.item); assert.equal(pickGlint(s, g, R.add), null); assert.equal(R.count(s, g.item), n + 1);
  const d = decode(encode(s)); assert.ok(!lit(d, g)); d.time += BACK; assert.ok(lit(d, g));
});

test('レベルは妖ごと: 隊の6体は全部、ひかえは3分の1。新しい仲間は隊の平均のレベル。前の記録は全員そのままのレベル', () => {
  const s = full(), out = R.keysOf(s).find((k) => !s.party.order.includes(k)) || (R.join(s, 'kagitcho'), 'kagitcho'), a = s.party.order[0]; s.party.xp = {};
  const up = R.gainExp(s, R.needExp(1)); assert.equal(R.lvOf(s, a), 2); assert.equal(R.lvOf(s, out), 1); assert.ok(up.includes(a) && !up.includes(out)); assert.equal(R.xpOf(s, out), Math.floor(R.needExp(1) / 3));
  R.setLv(s, 9, a); assert.equal(R.lvOf(s, a), 9); assert.equal(R.lvOf(s, s.party.order[1]), 2); assert.ok(R.unitStats(s, a).atk > 0);
  const id = Object.keys(UNITS).find((k) => !(k in s.party.hp)); R.join(s, id); assert.equal(R.lvOf(s, id), 3, '(9+2*5)/6');
  assert.equal(R.lvOf(decode(encode(s)), a), 9); s.party.xp[a] = -1; assert.equal(decode(encode(s)), null);
  const o = full(); delete o.party.xp; Object.assign(o, { v: 10, lv: 7, exp: R.needExp(6) + 3 }); const j = JSON.parse(encode(o)); j.v = 10; const d = decode(JSON.stringify(j)); for (const k of R.keysOf(d)) assert.equal(R.lvOf(d, k), 7); assert.ok(!('lv' in d));
});

test('頼みごと: 順に受け、数え、報酬は一度だけ。とどけた品は減る。保存しても残る', async () => {
  const { REQUESTS, requestOf, stateOf, take, tally, deliver, progress } = await import('../src/requests.js'), { ITEMS } = await import('../src/data.js'), { FOLKS, gift, guests, linesOf } = await import('../src/folks.js');
  assert.equal(stateOf(R.newState(), 'mio'), null, '相棒がいない間は、たのまれない');
  for (const q of REQUESTS) { assert.ok([...NPCS, ...FOLKS].some((n) => n.id === q.npc)); assert.ok(!q.item || ITEMS[q.item]); assert.ok(!q.reward.item || ITEMS[q.reward.item]); assert.ok(!q.after || REQUESTS.some((r) => r.id === q.after)); }
  const s = full(); assert.equal(stateOf(s, 'mio'), 'new'); assert.ok(!take(s, 'mio2').ok, '順番をとばせない'); assert.ok(take(s, 'mio1').ok); assert.ok(!take(s, 'mio1').ok);
  assert.ok(!deliver(s, 'mio1', R.add, R.gainExp).ok); R.add(s, 'ringo', 3); assert.equal(stateOf(s, 'mio'), 'done'); const g = s.gold;
  assert.ok(deliver(s, 'mio1', R.add, R.gainExp).ok); assert.equal(s.gold, g + 40); assert.equal(R.count(s, 'ringo'), 1);
  const d = decode(encode(s)); assert.ok(!deliver(d, 'mio1', R.add, R.gainExp).ok); assert.equal(requestOf(d, 'mio').id, 'mio2');
  tally(d, 'beat', 'karebaku'); assert.ok(take(d, 'farmer1').ok); assert.equal(progress(d, requestOf(d, 'farmer')), 0, '受ける前は数えない'); assert.equal(tally(d, 'beat', 'kakiguma').length, 0); for (let i = 0; i < 5; i++) tally(d, 'beat', 'karebaku'); assert.equal(progress(d, requestOf(d, 'farmer')), 3); assert.equal(stateOf(d, 'farmer'), 'done');
});
test('めぐり灯: けはいは陸の上。見つけるとしばらく消え、つぎは別の妖。照らすと見つかり、はなすと逃げられる', async () => {
  const { SPOTS, hides, whoAt, leave, Hunt, REST } = await import('../src/seek.js'), { wet, coast } = await import('../src/land.js'), { FOES, RANKS } = await import('../src/data.js');
  assert.ok(SPOTS.length >= 16, SPOTS.length); for (const o of SPOTS) { assert.ok(wet(o.x, o.z) < 0.03 && coast(o.x, o.z) > 6); assert.ok(o.pool.every((k) => FOES[k] && UNITS[k])); }
  assert.equal(new Set(SPOTS.flatMap((o) => o.pool)).size, 7);
  const s = full(), o = SPOTS[0], a = whoAt(s, o); assert.ok(hides(s, o)); leave(s, o, true); assert.ok(!hides(decode(encode(s)), o)); s.time += REST; assert.ok(hides(s, o)); assert.notEqual(whoAt(s, o), a);
  for (const r of RANKS.slice(0, 5)) { const h = new Hunt(r, () => 0.4); while (!h.end) { const e = 0.35, x = h.x + (h.wx - h.x) * e, y = h.y + (h.wy - h.y) * e; h.aim(x, y); h.step(1 / 30); } assert.equal(h.end, 'found', r); const z = new Hunt(r, () => 0.4); while (!z.end) { z.aim(0.04, 0.1); z.step(1 / 30); } assert.equal(z.end, 'lost', r); }
});

test('鍵の絵: 全員に1つずつあり、頭も歯もほかの子とかさならない。数字のこわれた線がない', () => {
  const ids = Object.keys(UNITS); assert.deepEqual(Object.keys(ART).sort(), [...ids].sort());
  for (const part of ['head', 'teeth']) assert.equal(new Set(ids.map((k) => JSON.stringify(ART[k][part]))).size, ids.length, part);
  for (const k of ids) for (const short of [false, true]) assert.ok(!/NaN|undefined|Infinity/.test(keySvg(k, short)), k);
});

test('はじめの相棒3体は野に出ない。進化形は、ヌシをしずめたあとの野でだけ出会え、その姿で仲間になる', () => {
  const three = ['chochiko', 'haniusa', 'kasakura'], late = SPAWNS.filter((d) => d.late); assert.ok(!SPAWNS.some((d) => three.includes(d.kind) || d.foes.some((k) => three.includes(k))), '野・夜・塔のどこにも出ない');
  assert.ok(!SPOTS.some((o) => o.pool.some((k) => three.includes(k)))); for (const k of three) for (const f of [1, 2]) { const id = k + (f + 1), e = FOES[id]; assert.ok(late.some((d) => d.kind === id), id); assert.equal(e.name, UNITS[k].evo[f - 1].name); assert.equal(e.rank, UNITS[k].evo[f - 1].rank); }
  for (const d of SPAWNS) if (!(d.kuro !== undefined || (d.dun && d.foes.every((k) => FOES[k].rust))) && d.foes.some((k) => FOES[k].of)) assert.ok((d.late || d.sea) && d.lv >= UNITS[FOES[d.kind].of].evo[FOES[d.kind].form - 1].lv, d.id);
  const s = R.newState(); R.chooseStarter(s, 'chochiko'); const win = (k, lv) => R.finishBattle(s, { result: 'win', allies: [], foes: [k], token: {}, lv }, () => 0).friend;
  assert.equal(win('chochiko2', 16), 'chochiko~2', '自分の相棒と同じ子も、進化した姿なら ふえる'); assert.ok(s.partner === 'chochiko' && R.formOf(s, 'chochiko') === 0); assert.equal(win('kasakura2', 16), 'kasakura'); assert.equal(R.formOf(s, 'kasakura'), 1); assert.equal(R.lvOf(s, 'kasakura'), 16); assert.equal(win('haniusa3', 32), 'haniusa'); assert.equal(R.unitOf(s, 'haniusa').rank, 'S'); assert.ok(valid(s));
});
test('仲間のならべかえ: レベル・ランク・なまえ・手に入れた順と、その逆', () => {
  const s = R.newState(); R.chooseStarter(s, 'haniusa'); R.join(s, 'kagitcho', 4); R.join(s, 'chochiko', 9); const by = (k, b = false) => { s.sort = [k, b]; return R.sorted(s); };
  assert.deepEqual(R.sorted(s), ['haniusa', 'kagitcho', 'chochiko']); assert.deepEqual(by('got', true), ['chochiko', 'kagitcho', 'haniusa']); assert.deepEqual(by('lv'), ['chochiko', 'kagitcho', 'haniusa']); assert.deepEqual(by('rank'), ['kagitcho', 'chochiko', 'haniusa']); assert.deepEqual(by('name'), ['kagitcho', 'chochiko', 'haniusa']); s.sort = ['へん', 1]; assert.equal(R.sorted(s).length, 3);
});

test('里のにぎわい: 広場に来る仲間と、おみやげ', async () => {
  const { FOLKS, gift, guests, linesOf, GUESTS } = await import('../src/folks.js'), { requestOf } = await import('../src/requests.js'), s = R.newState(); assert.deepEqual(guests(s), []);
  s.partner = 'chochiko'; for (const id of ['chochiko', 'kakiguma', 'karebaku', 'dongurin', 'denchi', 'kazekomori', 'kozenigani']) s.party.hp[id] = 1; s.party.order = ['kakiguma', 'chochiko', 'karebaku', 'kazekomori', 'dongurin', 'denchi'];
  for (let t = 0; t < 9; t++) { const l = guests(s, t); assert.equal(l.length, GUESTS); assert.equal(new Set(l).size, l.length); assert.equal(l[0], 'kozenigani'); }
  const n = () => Object.values(s.items).reduce((a, b) => a + b, 0), a = n(); assert.ok(gift(s, R.add)); assert.equal(gift(s, R.add), null); assert.equal(n(), a + 1);
  for (const f of FOLKS) for (const lost of [false, true]) assert.ok(linesOf(s, f.id, lost).every((l) => l.length > 4));
  assert.ok(FOLKS.filter((f) => requestOf(s, f.id)).length <= 2, 'はじめから、たのみごとだらけに ならない');
});

test('同じ妖を何体も仲間にできる。1体ふえるごとに、なりやすさは半分になる', () => {
  const s = R.newState(); R.chooseStarter(s, 'chochiko'); const win = (k, r = 0, lv = 5) => R.finishBattle(s, { result: 'win', allies: [], foes: [k], token: {}, lv }, () => r).friend;
  assert.equal(win('dongurin'), 'dongurin'); assert.equal(win('dongurin', 0, 7), 'dongurin~2'); assert.equal(win('dongurin'), 'dongurin~3'); assert.deepEqual(R.bodies(s, 'dongurin'), ['dongurin', 'dongurin~2', 'dongurin~3']);
  assert.equal(R.lvOf(s, 'dongurin~2'), 7, 'レベルは1体ずつ'); assert.equal(R.unitOf(s, 'dongurin~2').name, 'ドングリン'); assert.ok(R.keysOf(s).length === 4 && R.kindsOf(s).length === 2, '種類の数は、ふえない');
  const p = [0, 1, 2, 3, 4, 5].map((n) => R.again('dongurin', n)); for (let i = 1; i < 6; i++) assert.ok(Math.abs(p[i] - p[i - 1] / 2) < 1e-12 && p[i] > 0, `${i}体いる時 ${p[i]}`);
  assert.equal(R.again('dongurin', R.MOST), 0); const q = R.again('dongurin', 3); assert.equal(win('dongurin', q + 1e-6), null); assert.equal(win('dongurin', q - 1e-6), 'dongurin~4');
  s.party.met.dongurin = 99; assert.equal(win('dongurin', 0.5), null, '2体目からは「何回目には必ず」がない');
  assert.equal(win('kazenushi'), null, 'ヌシは仲間にならない'); assert.equal(R.finishBattle(s, { result: 'win', allies: [], foes: ['dongurin'], token: {}, help: true }, () => 0).friend, null);
  const o = s.party.order.filter(Boolean); assert.equal(new Set(o).size, o.length); assert.ok(R.placeKey(s, 'dongurin~4', 5).ok || o.includes('dongurin~4')); s.party.hp['dongurin~2'] = 0.5; assert.equal(s.party.hp.dongurin, 1, '体力は1体ずつ');
});
test('セーブ: 同じ妖が何体いても、そのまま読みもどせる。前の版の記録は、そのまま1体目になる', () => {
  const s = R.newState(); R.chooseStarter(s, 'chochiko'); for (const k of ['dongurin', 'dongurin~2', 'dongurin~3']) R.join(s, k, 4); s.party.form['kakiguma'] = undefined; delete s.party.form.kakiguma;
  assert.deepEqual(decode(encode(s)), s); for (const bad of ['dongurin~1', 'dongurin~x', 'nazo~2', 'gouga~2']) { const t = structuredClone(s); t.party.hp[bad] = 1; assert.equal(decode(encode(t)), null, bad); }
  const e = JSON.parse(encode(s)); const d = JSON.parse(e.data); for (const k of ['dongurin~2', 'dongurin~3']) { delete d.party.hp[k]; delete d.party.xp[k]; d.party.order = d.party.order.map((x) => (x === k ? null : x)); } d.v = 11;
  const old = encode(d).replace('"v":12', '"v":11'), r = decode(old); assert.ok(r && r.v === 12); assert.deepEqual(r.party, d.party);
});

test('上の薬: 店で買えて、効き目がちがう。相手をえらべる', () => {
  const s = full(), hurt = () => { for (const k in s.party.hp) s.party.hp[k] = 0.1; }; s.gold = 1000; R.setLv(s, 40); const big = Object.keys(s.party.hp).sort((a, b) => R.unitStats(s, b).max - R.unitStats(s, a).max)[0], max = R.unitStats(s, big).max, got = [];
  for (const id of ['kizu', 'joukizu', 'tokukizu', 'mantan']) { const g = s.gold; assert.ok(R.buy(s, id).ok, id); assert.equal(g - s.gold, ITEMS[id].price); hurt(); const n = R.count(s, id); assert.ok(R.use(s, id, big).ok); assert.equal(R.count(s, id), n - 1); got.push(s.party.hp[big]); assert.ok(Object.entries(s.party.hp).every(([k, v]) => k === big || v === 0.1), 'えらんだ子だけ'); }
  assert.ok(Math.abs(got[1] - 0.1 - 60 / max) < 1e-9 && got[0] < got[1] && got[1] < got[2] && got[2] < 1); assert.equal(got[3], 1);
  R.add(s, 'mantan'); assert.ok(!R.use(s, 'mantan', big).ok, '元気な子には使わない'); assert.equal(R.count(s, 'mantan'), 1);
});

test('セーブ: 新しい薬が入った記録も、前からの記録も、そのまま開ける', () => {
  const s = full(), old = JSON.stringify(s); assert.equal(JSON.stringify(decode(encode(s))), old); Object.assign(s.items, { joukizu: 2, tokukizu: 1, mantan: 99 }); assert.deepEqual(decode(encode(s)).items, s.items);
  s.gold = 9999; assert.ok(!R.buy(s, 'mantan').ok && s.gold === 9999, '99こまで'); assert.equal(new Set(SHOP).size, SHOP.length);
});

test('からくり四機の ねぐらは、四機の立つ場所と同じ', async () => {
  const { LAIRS } = await import('../src/lair.js'), { SPAWNS } = await import('../src/data.js');
  for (const l of LAIRS) { const d = SPAWNS.find((q) => q.kind === l.id && q.guard); assert.deepEqual([l.x, l.z], [d.x, d.z], l.id); for (const [x, z, r] of l.solid) assert.ok(Math.hypot(x, z) - r > 1.1, `${l.id} の当たりが 主に近すぎる`); }
});
