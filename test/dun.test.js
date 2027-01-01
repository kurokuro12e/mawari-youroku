// ダンジョン: 図面に すき間がない・かならず解ける・すり抜けない・記録がこわれない
import assert from 'node:assert/strict';
import test from 'node:test';
import { ITEMS, SPAWNS } from '../src/data.js';
import * as D from '../src/dun.js';

const STEP = [[0, -1], [1, 0], [0, 1], [-1, 0]];
// 図面の上を しらみつぶしに歩く。とれる手を ぜんぶ ためし、行ける所・ひらく物を あつめる
export function solve(f, cap = 400000) {
  const up = f.things.find((o) => o.t === 'up'), foes = new Set(f.things.filter((o) => o.t === 'gate' && /^ward/.test(o.flag)).map((o) => o.flag));
  const seen = new Set(), got = new Set(), start = { st: { got: [], flag: {}, keys: 0 }, rocks: D.rocksOf({ flag: {} }, f).map((k) => [k.q, k.r]), at: [up.q, up.r] }, list = [start]; let out = false, n = 0;
  const wrap = (a) => a.rocks.map(([q, r], i) => ({ q, r, o: f.things.filter((o) => o.t === 'rock')[i] }));
  while (list.length && n < cap) {
    const a = list.pop(), rocks = wrap(a), area = new Map(), q = [[a.at[0], a.at[1]]]; area.set(a.at.join(), 1); const pushes = [];
    for (const [x, y] of q) for (const [i, j] of STEP) {
      const X = x + i, Y = y + j, k = rocks.find((w) => w.q === X && w.r === Y); if (k) { pushes.push([rocks.indexOf(k), i, j, x, y]); continue; } if (D.blocked(a.st, f, rocks, X, Y)) continue;
      let to = [X, Y]; if (D.cellAt(f, X, Y) === '_') { const s = D.slide(a.st, f, rocks, x, y, i, j); to = [s.q, s.r]; } if (!area.has(to.join())) { area.set(to.join(), 1); q.push(to); }
    }
    const min = q.map((c) => c[1] * f.w + c[0]).sort((u, v) => u - v)[0], key = JSON.stringify([a.st.flag, a.st.got.slice().sort(), a.st.keys, a.rocks.map(String).sort(), min]); if (seen.has(key)) continue; seen.add(key); n++;
    const near = (o) => STEP.some(([i, j]) => area.has([o.q + i, o.r + j].join())) || area.has([o.q, o.r].join()), go = (fn) => { const b = structuredClone(a); fn(b); list.push(b); };
    for (const o of f.things) {
      if (!near(o)) continue; got.add(o.c); if (o.t === 'down') out = true;
      if (['lever', 'lamp', 'lock', 'chest'].includes(o.t) && !(o.t === 'chest' && !o.key)) go((b) => { const s = { gold: 0, dun: { [f.d.id]: b.st } }; D.use(s, f, o, () => {}); });
      if (o.t === 'cart' && area.has([o.q, o.r].join())) { const r = D.ride(a.st, f, o); assert.ok(r.path.length > 1 && r.path[0][0] === o.q, `${f.name} ${o.c} の線路`); go((b) => { b.at = [r.to.q, r.to.r]; }); }
    }
    for (const w of foes) if (!a.st.flag[`${f.i}${w}`] && f.things.some((o) => o.t === 'foe' && o.c === 'w' && near(o))) go((b) => { b.st.flag[`${f.i}${w}`] = true; });
    for (const [i, x, y, hx, hy] of pushes) go((b) => { const rs = wrap(b), r = D.push(b.st, f, rs, rs[i], x, y); if (r) { b.rocks = rs.map((k) => [k.q, k.r]); b.at = [hx, hy]; } });
  }
  return { out, got, n, full: n >= cap };
}
for (const d of D.duns) test(`${d.name}: どの階も、さいごまで 行ける`, () => {
  d.floors.forEach((f, i) => {
    for (const r of f.map) assert.equal(r.length, f.w, `${f.name} の横はば「${r}」`);
    assert.ok([...f.map[0], ...f.map.at(-1)].every((c) => c === '#') && f.map.every((r) => r[0] === '#' && r.at(-1) === '#'), `${f.name} の まわりは岩`);
    for (const row of f.map) for (const c of row) assert.ok('#.~+=%_'.includes(c) || f.at[c], `${f.name} の知らない字「${c}」`);
    const r = solve(f); assert.ok(!r.full, `${f.name} が大きすぎる`); assert.ok(r.out || i === d.floors.length - 1, `${f.name} の出口へ 行けない`);
    for (const o of f.things) if (!['foe', 'rock', 'plate'].includes(o.t)) assert.ok(r.got.has(o.c), `${f.name} の ${o.c}（${o.t}）へ 行けない`);
  });
  for (const c of D.allChests(d.id)) if (c.item) assert.ok(ITEMS[c.item], c.item);
  assert.equal(new Set(d.floors.flatMap((f) => f.things.map((o) => o.id))).size, d.floors.flatMap((f) => f.things).length);
});
test('岩かべ・とじた戸・あなは、走っても すり抜けない', () => {
  for (const d of D.duns) for (const f of d.floors) {
    const s = { gold: 0 }, p = { ...D.spot(f, 'up') }; let q = 7; const rnd = () => (q = (q * 1664525 + 1013904223) >>> 0) / 4294967296; let a = 0;
    const st = D.fix(s, d.id), rocks = D.rocksOf(st, f), open = new Set(), list = [D.cellOf(f, p.x, p.z)]; for (const [x, y] of list) for (const [i, j] of STEP) { const k = [x + i, y + j]; if (!open.has(k.join()) && !D.blocked(st, f, rocks, ...k)) { open.add(k.join()); list.push(k); } }
    for (let i = 0; i < 6000; i++) { if (i % 30 === 0) a = rnd() * 6.283; p.x += Math.cos(a) * 0.14; p.z += Math.sin(a) * 0.14; D.resolve(p, 0.36, s, rocks); const c = D.cellOf(f, p.x, p.z); assert.ok(open.has(c.join()) || f.things.some((o) => o.q === c[0] && o.r === c[1]) || D.walkAt(f, p.x, p.z) > 0.55, `${f.name} (${c}) へ ぬけた`); assert.ok(D.groundY(f, p.x, p.z) > -0.6 && D.groundY(f, p.x, p.z) < 0.8, `${f.name} で 落ちた・のぼった`); }
  }
});
test('前の記録・こわれた記録でも、はじめから 遊べる', () => { for (const dun of [undefined, null, 3, { kuro: {} }, { kuro: { got: 'x', flag: 2, deep: 'z' } }]) { const s = { dun, gold: 0 }; const a = D.fix(s, 'kuro'); assert.deepEqual([a.got, a.flag, a.deep, a.keys], [[], {}, 0, 0]); } });
test('宝箱は 一度だけ。鍵は 1本で 1つの とびら', () => {
  const s = { gold: 0, dun: {} }, f = D.dunOf('kuro').floors[0], by = (c) => f.things.find((o) => o.c === c), bag = {}; const add = (_, k, n) => (bag[k] = (bag[k] || 0) + n);
  assert.equal(D.use(s, f, by('N'), add).kind, 'locked'); assert.ok(D.use(s, f, by('c'), add)); assert.equal(D.use(s, f, by('c'), add), null); assert.equal(s.gold, 120); D.use(s, f, by('K'), add); assert.equal(D.use(s, f, by('N'), add).kind, 'unlock'); assert.equal(D.fix(s, 'kuro').keys, 0);
});
test('ダンジョンの妖は、歩ける床の上に いる', () => { for (const d of SPAWNS.filter((q) => q.dun)) { const f = D.floorOf(d.x, d.z); assert.ok(f, d.id); assert.ok(D.walkAt(f, d.x, d.z) > 0.7, d.id); } });

test('おなじ仕掛けを、2つの階で くりかえさない。灯りをともす仕掛けは 塔だけ', () => {
  const where = {}; for (const d of D.duns) for (const f of d.floors) { const k = new Set(f.things.map((o) => o.t).filter((t) => !['up', 'down', 'chest', 'sign', 'spring', 'foe', 'mark', 'gate', 'lift', 'reset', 'plate'].includes(t))); if (f.cells.includes('_')) k.add('ice'); for (const t of k) (where[t] ??= []).push(f.name); }
  for (const [t, l] of Object.entries(where)) assert.equal(l.length, 1, `${t}: ${l}`); assert.ok(!where.lamp, '灯りは 六灯の塔だけ');
});
test('ふき出す湯は、かならず しずまる間があり、ふき出す前に ゴボゴボと 知らせる', () => {
  const g = D.dunOf('hono').floors[0].things.filter((o) => o.t === 'geyser'); assert.ok(g.length >= 6); for (const o of g) { let was = D.geyserAt(o, 0).k, rest = 0; for (let t = 0; t < 20; t += 0.02) { const k = D.geyserAt(o, t).k; if (k === 'rest') rest += 0.02; if (k === 'blow' && was !== 'blow') assert.equal(was, 'warn'); was = k; } assert.ok(rest > 9); }
});
