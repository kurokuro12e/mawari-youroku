import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../src/rules.js';
import { talk, QUEST, NPCS, KEYS, UNITS } from '../src/data.js';
import { Saver, encode, decode } from '../src/save.js';

class Mem { constructor() { this.m = new Map(); } getItem(k) { return this.m.get(k) ?? null; } setItem(k, v) { this.m.set(k, String(v)); } }

const full = () => { const s = R.newState(); R.chooseStarter(s, 'chochiko'); s.party.order = ['togemari', 'chochiko', 'kinoko', 'kazane', 'rinne', 'fuwari']; s.party.hp = Object.fromEntries(s.party.order.map((k) => [k, 1])); return s; };
test('買い物: お金が減り、足りなければ何も変わらない', () => {
  const s = full();
  assert.ok(R.buy(s, 'kizu').ok);
  assert.equal(s.gold, 48); assert.equal(s.items.kizu, 2);
  s.gold = 5;
  const b = JSON.stringify(s);
  assert.ok(!R.buy(s, 'kinoken').ok);
  assert.ok(!R.buy(s, 'udewa').ok, '売り物でない品は買えない');
  assert.equal(JSON.stringify(s), b);
});

test('道具と装備', () => {
  const s = full();
  assert.ok(!R.use(s, 'kizu').ok, 'みんな元気なら減らない'); s.party.hp.kinoko = 0.5; s.party.hp.chochiko = 0.1;
  assert.ok(R.use(s, 'kizu').ok);
  assert.ok(s.party.hp.chochiko > 0.7 && s.party.hp.kinoko === 0.5); assert.equal(s.items.kizu, undefined);
  assert.ok(!R.use(s, 'kizu').ok);
  assert.ok(!R.equip(s, 'kinoken').ok);
  R.add(s, 'kinoken');
  R.equip(s, 'kinoken'); assert.equal(R.stats(s).atk, 4);
  R.equip(s, 'kinoken'); assert.equal(R.stats(s).atk, 0);
});

test('宿屋: お金がないと泊まれない', () => {
  const s = full();
  s.party.hp.rinne = 0.2; assert.ok(R.rest(s).ok); assert.ok(Object.values(s.party.hp).every((v) => v === 1)); assert.equal(s.gold, 52);
  s.gold = 7; s.party.hp.rinne = 0.2;
  assert.ok(!R.rest(s).ok); assert.equal(s.party.hp.rinne, 0.2);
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
  assert.equal(s.gold, g + 120); assert.equal(s.items.udewa, 1); assert.equal(s.lv, 2);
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

test('鍵: 仲間1体に1本、形と色がすべて違う。3度目には必ず心が通い、二重にはもらえない', () => {
  assert.deepEqual(Object.keys(KEYS).sort(), Object.keys(UNITS).sort()); assert.equal(new Set(Object.values(KEYS).map((k) => k.color)).size, 8);
  const s = full(); assert.equal(R.keysOf(s).length, 6); assert.ok(!('hero' in UNITS), '主人公は戦わない');
  const win = () => R.finishBattle(s, { result: 'win', allies: [], foes: ['kinoko', 'fuwagumo'], token: {} }, () => 0.99).friend;
  assert.equal(win(), null); assert.equal(win(), null); assert.equal(win(), 'dotema'); assert.equal(win(), null); assert.equal(R.keysOf(s).length, 7);
  assert.ok(!R.swapKey(s, 'tsuyuha', 'chochiko').ok, '持っていない鍵は通せない');
  assert.ok(R.swapKey(s, 'dotema', 'kinoko').ok); assert.deepEqual(s.party.order, ['togemari', 'chochiko', 'dotema', 'kazane', 'rinne', 'fuwari']);
  assert.ok(R.swapKey(s, 'fuwari', 'togemari').ok); assert.equal(s.party.order[0], 'fuwari'); assert.equal(s.party.order[5], 'togemari');
  assert.equal(R.keysOf(decode(encode(s))).length, 7);
});
