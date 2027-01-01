// お金の使い道: 店・鍵みがき・普請・家・古い記録・稼ぎとのつり合い
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../src/money.js';
import * as R from '../src/rules.js';
import * as St from '../src/story.js';
import { RANKS } from '../src/rank.js';
import { FOES, ITEMS, KEYS, LIKES } from '../src/data.js';
import { ITEM_ART, FOOD_ART } from '../src/foods.js';
import { HOMES, MINE, enter, reach, resolve } from '../src/homes.js';
import { decode, encode } from '../src/save.js';
import { Battle } from '../src/battle.js';

const mk = (gold = 0) => { const s = R.newState(); R.chooseStarter(s, 'chochiko'); s.gold = gold; return s; };
test('どの店の品も、名前・値段・絵がそろい、買うと お金と品物が ぴったり動く', () => {
  for (const [shop, q] of Object.entries(M.SHOPS)) for (const id of q.ids) {
    const it = ITEMS[id]; assert.ok(it?.price > 0 && it.text && ITEM_ART[id], `${shop} ${id}`); const s = mk(1e5), g = s.gold; assert.ok(R.buy(s, id, shop).ok, id); assert.equal(g - s.gold, it.price); assert.ok(s.items[id] >= 1);
    if (M.isGear(id)) { const h = s.gold; assert.ok(!R.buy(s, id, shop).ok, '同じ装備は2つ買えない'); assert.equal(s.gold, h); assert.ok(R.equip(s, id).ok); }
  }
  const s = mk(100); assert.ok(!R.buy(s, 'hoshisuzu').ok, 'よその島の品は、里では買えない'); assert.ok(!R.buy(s, 'kizu', 'sato', 99).ok && s.gold === 100); assert.ok(R.buy(s, 'kizu', 'sato', 5).ok && s.gold === 40 && s.items.kizu === 8); assert.ok(!R.buy(s, 'kizu', 'sato', -3).ok);
});
test('旅の市は、行った島の品だけが2割引きで、日ごとにかわる', () => {
  const s = mk(1e5); s.town = { built: ['street', 'market'], day: 1 }; const all = new Set(); for (let d = 0; d < 30; d++) { s.town.day = d; const l = M.deals(s); assert.equal(new Set(l).size, 3); l.forEach((k) => { all.add(k); assert.ok(!M.SHOPS.hoshi.ids.includes(k) || k === 'mantan'); assert.ok(M.priceOf(s, 'market', k) < ITEMS[k].price); }); }
  s.been = ['kuro:hama', 'hoshi']; for (let d = 0; d < 30; d++) { s.town.day = d; M.deals(s).forEach((k) => all.add(k)); } assert.ok(all.has('hoshisuzu') && all.has('tetsusuzu'));
});
test('鍵みがきは5段まで。その鍵の仲間だけが、すこしずつ強くなる', () => {
  const s = mk(1e5), have = R.kindsOf(s); R.setLv(s, 30); const a = R.unitStats(s, 'chochiko'); assert.ok(!M.polish(s, 'dongurin', have).ok); let last = a.max; for (let n = 1; n <= 5; n++) { assert.ok(M.polish(s, 'chochiko', have).ok); const t = R.unitStats(s, 'chochiko'); assert.ok(t.max > last); last = t.max; }
  assert.ok(!M.polish(s, 'chochiko', have).ok); const z = R.unitStats(s, 'chochiko'); assert.ok(z.max / a.max < 1.12 && z.max / a.max > 1.08); assert.equal(1e5 - s.gold, M.POLISH.reduce((p, q) => p + q)); s.gold = 0; s.polish.chochiko = 2; assert.ok(!M.polish(s, 'chochiko', have).ok && s.polish.chochiko === 2);
});
test('普請は通りが先。建てた物は二重に建たず、畑とおこづかいは1日1回', () => {
  const s = mk(1e5); assert.ok(!M.build(s, 'house').ok); for (const w of M.WORKS) { const g = s.gold; assert.ok(M.build(s, w.id).ok, w.id); assert.equal(g - s.gold, w.price); assert.ok(!M.build(s, w.id).ok); }
  assert.ok(M.harvest(s)); assert.equal(M.harvest(s), null); assert.ok(M.pat(s) > 0); assert.equal(M.pat(s), 0); M.dawn(s); assert.ok(Object.values(M.harvest(s)).reduce((a, b) => a + b) === 4 && M.pat(s) > 0); assert.ok(R.perk(s, 'gold') >= 0.1);
  for (const w of M.WORKS) if (w.use) assert.equal(M.reach(s, { x: w.use[0], z: w.use[1] })?.w.id, w.id, w.id);
});
test('めぐり手の家: 家具をぜんぶ置いても、戸口から ぜんぶに手がとどく', () => {
  const s = mk(1e5); assert.ok(!M.furnish(s, 'sofa').ok); M.build(s, 'street'); M.build(s, 'house'); for (const f of [...M.FURN, ...M.ROOMS.slice(1)]) assert.ok(M.furnish(s, f.id).ok, f.id); const g = s.gold; assert.ok(M.furnish(s, 'room_inn').ok && s.gold === g, '買った色は ただで もどせる'); assert.ok(!M.furnish(s, 'gold').ok);
  Object.assign(MINE, M.interior(s), { off: false }); const key = (p) => `${Math.round(p.x * 10)},${Math.round(p.z * 10)}`, q = [enter(MINE)], seen = new Set([key(q[0])]), hit = new Set();
  while (q.length) { const p = q.pop(), r = reach(p); if (r?.kind === 'look') hit.add(r.o.id); for (const [dx, dz] of [[0.2, 0], [-0.2, 0], [0, 0.2], [0, -0.2]]) { const n = resolve({ x: p.x + dx, z: p.z + dz }), k = key(n); if (!seen.has(k)) { seen.add(k); q.push({ x: n.x, z: n.z }); } } }
  assert.deepEqual([...hit].sort(), MINE.look.map((o) => o.id).sort()); assert.ok(HOMES.slice(0, 5).every((h) => h.put.length)); assert.equal(reach({ x: MINE.door[0], z: MINE.door[1] })?.h.id, 'mine'); MINE.off = true; assert.equal(reach({ x: MINE.door[0], z: MINE.door[1] }), null);
});
test('みんなの薬茶は全員に、ごちそう弁当は だれにでも大好物', () => {
  const s = mk(); R.join(s, 'dongurin'); for (const k of Object.keys(s.party.hp)) s.party.hp[k] = 0.1; s.items.yakucha = 1; assert.ok(R.use(s, 'yakucha').ok); assert.ok(Object.values(s.party.hp).every((v) => v > 0.1) && !s.items.yakucha);
  const b = new Battle({ allies: R.battleParty(s), foes: ['karebaku'] }); assert.ok(b.loves(b.foes[0], 'bento') && b.loves(b.foes[0], LIKES.karebaku) && !b.loves(b.foes[0], 'ringo')); for (const a of b.allies) if (a && !a.empty) a.hp = 1; assert.ok(b.tea(40, 9)); assert.ok(b.allies.every((a) => !a || a.empty || a.hp > 1)); assert.ok(!b.tea(40, 9), 'つぎの道具まで待つ'); assert.ok(FOOD_ART.bento && FOES.karebaku && KEYS.karebaku);
});
test('前からの記録も、お金の項目がこわれた記録も、そのまま遊べる', () => {
  const s = mk(500), d = decode(encode(s)); assert.ok(d && !d.town && !d.mine && !d.polish); assert.equal(M.shineOf(d, 'chochiko'), 0); assert.equal(M.reach(d, { x: 0, z: 30 }), null); M.dawn(d); assert.ok(M.interior(d).put.length);
  const bad = { ...mk(5000), town: { built: 'x', day: -3 }, mine: { got: 7, room: 'zzz' }, polish: { chochiko: 99 } }; assert.equal(M.shineOf(bad, 'chochiko'), 5); assert.equal(M.mineOf(bad).room, 'room_inn'); assert.equal(M.deals(bad).length, 3); assert.ok(M.build(bad, 'street').ok);
});
test('集めたお金に、使い道が たりる。高すぎて手がとどかない物もない', () => {
  const story = St.STEPS.reduce((a, q) => a + (q.gold || 0), 0), rank = RANKS.reduce((a, r) => a + (r.gold || 0), 0), gear = new Set(Object.values(M.SHOPS).flatMap((q) => q.ids).filter(M.isGear)), spend = [...gear].reduce((a, k) => a + ITEMS[k].price, 0) + M.WORKS.reduce((a, w) => a + w.price, 0) + [...M.FURN, ...M.ROOMS].reduce((a, f) => a + f.price, 0) + 6 * M.POLISH.reduce((a, b) => a + b);
  assert.ok(spend > (story + rank) * 1.5, `使い道 ${spend} / 物語とランク ${story + rank}`); assert.ok(Math.max(...[...gear].map((k) => ITEMS[k].price)) < story / 4);
});
