// ダンジョン: 図面に すき間がない・かならず解ける・すり抜けない・記録がこわれない
import assert from 'node:assert/strict';
import test from 'node:test';
import { FOES, ITEMS, SPAWNS } from '../src/data.js';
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
      if (['lever', 'lamp', 'lock', 'chest', 'valve', 'plug', 'vane', 'mirror', 'horn'].includes(o.t) && !(o.t === 'chest' && !o.key)) go((b) => { const s = { gold: 0, dun: { [f.d.id]: b.st } }; D.use(s, f, o, () => {}); if (o.t === 'valve' || o.t === 'vane') b.at = STEP.map(([i, j]) => [o.q + i, o.r + j]).find((c) => area.has(c.join())); });
      if (o.t === 'pad' && area.has([o.q, o.r].join())) { const e = D.fly(a.st, f, o); if (e) go((b) => { b.at = [e.q, e.r]; }); }
      if (o.t === 'cart' && area.has([o.q, o.r].join())) { const r = D.ride(a.st, f, o); assert.ok(r.path.length > 1 && r.path[0][0] === o.q, `${f.name} ${o.c} の線路`); go((b) => { b.at = [r.to.q, r.to.r]; }); }
    }
    if (D.starry(f) && !D.tied(a.st, f)) { const u = f.things.find((o) => o.t === 'up'), b = structuredClone(a.st); let at = D.isleAt(f, u.q, u.r); for (let k = 0; k < 40 && !D.tied(b, f); k++) { const i = D.plan(b, f, at); assert.ok(i >= 0, `${f.name} 一筆で わたれない`); at = f.spans[i].ends.find((e) => e.isle !== at).isle; D.cross(b, f, i); } go((c) => { c.st = b; }); }
    for (const w of foes) if (!a.st.flag[`${f.i}${w}`] && f.things.some((o) => o.t === 'foe' && o.c === 'w' && near(o))) go((b) => { b.st.flag[`${f.i}${w}`] = true; });
    for (const [i, x, y, hx, hy] of pushes) go((b) => { const rs = wrap(b), r = D.push(b.st, f, rs, rs[i], x, y); if (r) { b.rocks = rs.map((k) => [k.q, k.r]); b.at = [hx, hy]; } });
  }
  return { out, got, n, full: n >= cap };
}
for (const d of D.duns) test(`${d.name}: どの階も、さいごまで 行ける`, () => {
  d.floors.forEach((f, i) => {
    for (const r of f.map) assert.equal(r.length, f.w, `${f.name} の横はば「${r}」`);
    assert.ok([...f.map[0], ...f.map.at(-1)].every((c) => c === '#') && f.map.every((r) => r[0] === '#' && r.at(-1) === '#'), `${f.name} の まわりは岩`);
    for (const row of f.map) for (const c of row) assert.ok((D.wet(f) ? '#.~;,^-' : D.starry(f) ? '#.~*$' : '#.~+=%_').includes(c) || f.at[c], `${f.name} の知らない字「${c}」`);
    const r = solve(f); assert.ok(!r.full, `${f.name} が大きすぎる`); assert.ok(r.out || i === d.floors.length - 1, `${f.name} の出口へ 行けない`);
    for (const o of f.things) if (!['foe', 'rock', 'plate', 'prop', 'mill', 'big', 'pole', 'wdoor', 'pillar', 'chime', 'bigbell', 'bench'].includes(o.t)) assert.ok(r.got.has(o.c), `${f.name} の ${o.c}（${o.t}）へ 行けない`);
  });
  for (const c of D.allChests(d.id)) if (c.item) assert.ok(ITEMS[c.item], c.item);
  assert.equal(new Set(d.floors.flatMap((f) => f.things.map((o) => o.id))).size, d.floors.flatMap((f) => f.things).length);
});
test('岩かべ・とじた戸・あなは、走っても すり抜けない', () => {
  for (const d of D.duns) for (const f of d.floors) {
    const s = { gold: 0 }, p = { ...D.spot(f, 'up') }; let q = 7; const rnd = () => (q = (q * 1664525 + 1013904223) >>> 0) / 4294967296; let a = 0;
    const st = D.fix(s, d.id), rocks = D.rocksOf(st, f), open = new Set(), list = [D.cellOf(f, p.x, p.z)]; for (const [x, y] of list) for (const [i, j] of STEP) { const k = [x + i, y + j]; if (!open.has(k.join()) && !D.blocked(st, f, rocks, ...k)) { open.add(k.join()); list.push(k); } }
    for (let i = 0; i < 6000; i++) { if (i % 30 === 0) a = rnd() * 6.283; p.x += Math.cos(a) * 0.14; p.z += Math.sin(a) * 0.14; D.resolve(p, 0.36, s, rocks); const c = D.cellOf(f, p.x, p.z); assert.ok(open.has(c.join()) || f.things.some((o) => o.q === c[0] && o.r === c[1]) || D.walkAt(f, p.x, p.z) > 0.55, `${f.name} (${c}) へ ぬけた`); assert.ok(D.groundY(f, p.x, p.z) > (D.wet(f) ? -2.5 : -0.6) && D.groundY(f, p.x, p.z) < 0.8, `${f.name} で 落ちた・のぼった`); }
  }
});
test('前の記録・こわれた記録でも、はじめから 遊べる', () => { for (const dun of [undefined, null, 3, { kuro: {} }, { kuro: { got: 'x', flag: 2, deep: 'z' } }]) { const s = { dun, gold: 0 }; const a = D.fix(s, 'kuro'); assert.deepEqual([a.got, a.flag, a.deep, a.keys], [[], {}, 0, 0]); } });
test('宝箱は 一度だけ。鍵は 1本で 1つの とびら', () => {
  const s = { gold: 0, dun: {} }, f = D.dunOf('kuro').floors[0], by = (c) => f.things.find((o) => o.c === c), bag = {}; const add = (_, k, n) => (bag[k] = (bag[k] || 0) + n);
  assert.equal(D.use(s, f, by('N'), add).kind, 'locked'); assert.ok(D.use(s, f, by('c'), add)); assert.equal(D.use(s, f, by('c'), add), null); assert.equal(s.gold, 120); D.use(s, f, by('K'), add); assert.equal(D.use(s, f, by('N'), add).kind, 'unlock'); assert.equal(D.fix(s, 'kuro').keys, 0);
});
test('ダンジョンの妖は、歩ける床の上に いる', () => { for (const d of SPAWNS.filter((q) => q.dun)) { for (const k of d.foes) assert.ok(k in FOES, `${d.id} ${k}`); const f = D.floorOf(d.x, d.z); assert.ok(f, d.id); assert.ok(D.walkAt(f, d.x, d.z) > 0.7, d.id); } });

test('おなじ仕掛けを、2つの階で くりかえさない。灯りをともす仕掛けは 塔だけ', () => {
  const where = {}; for (const d of D.duns) for (const f of d.floors) { const k = new Set(f.things.map((o) => o.t).filter((t) => !['up', 'down', 'chest', 'sign', 'spring', 'foe', 'mark', 'gate', 'lift', 'reset', 'plate', 'prop', 'mill', 'big', 'pole', 'wdoor', 'pillar', 'bigbell', 'bench'].includes(t))); if (D.starry(f)) k.add('skyway'); if (f.cells.includes('_')) k.add('ice'); const one = (t) => ['valve', 'vane', 'pad', 'horn', 'mirror', 'chime', 'skyway'].includes(t); for (const t of k) if (!one(t) || !where[t]?.includes(d.name)) (where[t] ??= []).push(one(t) ? d.name : f.name); }
  for (const [t, l] of Object.entries(where)) assert.equal(l.length, 1, `${t}: ${l}`); assert.ok(!where.lamp, '灯りは 六灯の塔だけ');
});
test('ふき出す湯は、かならず しずまる間があり、ふき出す前に ゴボゴボと 知らせる', () => {
  const g = D.dunOf('hono').floors[0].things.filter((o) => o.t === 'geyser'); assert.ok(g.length >= 6); for (const o of g) { let was = D.geyserAt(o, 0).k, rest = 0; for (let t = 0; t < 20; t += 0.02) { const k = D.geyserAt(o, t).k; if (k === 'rest') rest += 0.02; if (k === 'blow' && was !== 'blow') assert.equal(was, 'warn'); was = k; } assert.ok(rest > 9); }
});
test('大水門: 水かさを どう動かしても、出口・階段・宝箱へ かならず行ける。案内の星は 正しい輪を さす', () => {
  for (const f of D.dunOf('goshiki').floors) {
    const H = { '.': 0, ';': 1, ',': 2, '^': 0, '-': 1 }; f.cells.forEach((c, i) => { const q = i % f.w, r = Math.floor(i / f.w); for (const [a, b] of [[1, 0], [0, 1]]) { const e = D.cellAt(f, q + a, r + b); if (c in H && e in H) assert.ok(Math.abs(H[c] - H[e]) < 2 && !(`${c}${e}`.includes('-') && !/^[-;]{2}$/.test(c + e)), `${f.name} (${q},${r}) ${c}${e} の段差`); } });
    const up = f.things.find((o) => o.t === 'up'), list = [], seen = new Set(), goals = f.things.filter((o) => ['up', 'down', 'chest', 'spring', 'lift'].includes(o.t));
    for (const t of f.things.some((o) => o.t === 'valve') ? [0, 1, 2] : [f.tide]) for (const w of [0, 1]) list.push({ st: { got: [], keys: 0, flag: { [`${f.i}tide`]: t, ...(w ? { [`${f.i}ward`]: true } : {}) } }, at: [up.q, up.r] });
    for (const a of list) {
      const area = new Set([a.at.join()]), q = [a.at]; for (const [x, y] of q) for (const [i, j] of STEP) { const k = [x + i, y + j]; if (!area.has(k.join()) && !D.blocked(a.st, f, [], ...k)) { area.add(k.join()); q.push(k); } }
      const key = JSON.stringify([q.map((c) => c[1] * f.w + c[0]).sort((u, v) => u - v)[0], a.st]); if (seen.has(key)) continue; seen.add(key); const near = (o) => STEP.some(([i, j]) => area.has([o.q + i, o.r + j].join())) || area.has([o.q, o.r].join());
      if (a.st.flag[`${f.i}ward`] || !f.things.some((o) => o.ward)) for (const g of goals) { const b = structuredClone(a.st); let n = 0, at = a.at, w; while ((w = D.route(b, f, at, g))) { assert.ok(++n < 14, `${f.name} ${g.c} へ 手が かかりすぎる`); assert.ok(D.use({ gold: 0, dun: { goshiki: b } }, f, w, () => {})); at = STEP.map(([i, j]) => [w.q + i, w.r + j]).find((c) => !D.blocked(b, f, [], ...c)); } assert.equal(w, null, `${f.name}: 水かさ${D.tideOf(a.st, f)} (${a.at}) から ${g.c} へ 行けない`); }
      for (const o of f.things) if (['valve', 'plug'].includes(o.t) && near(o)) { const b = structuredClone(a.st), r = D.use({ gold: 0, dun: { goshiki: b } }, f, o, () => {}); if (r) list.push({ st: b, at: STEP.map(([i, j]) => [o.q + i, o.r + j]).find((c) => area.has(c.join())) }); }
    }
    assert.ok(seen.size > 1 || f.flood); }
});
test('風穴: 風むきを どう かえても、どこにいても、出口・階段・宝箱へ かならず行ける。案内の星は つぎの手を さす', () => {
  for (const f of D.dunOf('kazaana').floors) {
    const up = f.things.find((o) => o.t === 'up'), list = [], seen = new Set(), goals = f.things.filter((o) => ['up', 'down', 'chest', 'spring', 'lift'].includes(o.t)); let hops = 0;
    for (const t of [0, 1, 2, 3]) for (const w of [0, 1]) list.push({ st: { got: [], keys: 0, flag: { [`${f.i}wind`]: t, ...(w ? { [`${f.i}ward`]: true } : {}) } }, at: [up.q, up.r] }); const down = f.things.find((o) => o.t === 'down'); if (down) list.push({ st: { got: [], keys: 0, flag: { [`${f.i}ward`]: true, ...(f.things.some((o) => o.dir && o.main) ? { [`${f.i}wind`]: f.things.find((o) => o.main).dir } : {}) } }, at: [down.q, down.r] });
    for (const a of list) {
      const area = new Set([a.at.join()]), q = [a.at]; for (const [x, y] of q) for (const [i, j] of STEP) { const k = [x + i, y + j]; if (!area.has(k.join()) && !D.blocked(a.st, f, [], ...k)) { area.add(k.join()); q.push(k); } }
      const key = JSON.stringify([q.map((c) => c[1] * f.w + c[0]).sort((u, v) => u - v)[0], a.st]); if (seen.has(key)) continue; seen.add(key); const near = (o) => STEP.some(([i, j]) => area.has([o.q + i, o.r + j].join())) || area.has([o.q, o.r].join());
      const step = (b, o) => { if (o.t === 'pad') { const e = D.fly(b, f, o); assert.ok(e, `${f.name} ${o.id} から とべない`); return [e.q, e.r]; } assert.ok(D.use({ gold: 0, dun: { kazaana: b } }, f, o, () => {})); return STEP.map(([i, j]) => [o.q + i, o.r + j]).find((c) => !D.blocked(b, f, [], ...c)); };
      if (a.st.flag[`${f.i}ward`] || !f.things.some((o) => o.ward)) for (const g of goals) { const b = structuredClone(a.st); let n = 0, at = a.at, w; while ((w = D.route(b, f, at, g))) { assert.ok(++n < 24, `${f.name} ${g.c} へ 手が かかりすぎる`); at = step(b, w); hops = Math.max(hops, n); } assert.equal(w, null, `${f.name}: 風${D.windOf(a.st, f)} (${a.at}) から ${g.c} へ 行けない`); }
      for (const o of f.things) if (o.t === 'vane' ? near(o) : o.t === 'pad' && area.has([o.q, o.r].join()) && D.fly(a.st, f, o)) { const b = structuredClone(a.st), at = o.t === 'pad' ? step(b, o) : (step(b, o), STEP.map(([i, j]) => [o.q + i, o.r + j]).find((c) => area.has(c.join()))); list.push({ st: b, at }); }
    }
    assert.ok(seen.size > 3 && hops > 0);
  }
});
test('こだまの氷穴: 鏡を どう むけても、どこにいても、出口・階段・宝箱へ かならず行ける。案内の星は つぎの手を さす', () => {
  for (const f of D.dunOf('kodama').floors) {
    const up = f.things.find((o) => o.t === 'up'), ms = f.things.filter((o) => o.t === 'mirror'), goals = f.things.filter((o) => ['up', 'down', 'chest', 'spring', 'lift', 'mark'].includes(o.t)); let most = 0;
    for (let v = 0; v < 2 ** ms.length; v++) {
      const st = { got: [], keys: 0, flag: { [`${f.i}ward`]: true, ...Object.fromEntries(ms.map((m, i) => [`${m.id}m`, (v >> i) & 1])) } };
      for (const g of goals) {
        const b = structuredClone(st); let n = 0, at = [up.q, up.r], w; while ((w = D.route(b, f, at, g))) { assert.ok(++n < 16, `${f.name} ${g.c}`); const r = D.use({ gold: 0, dun: { kodama: b } }, f, w, () => {}); assert.ok(w.t === 'mirror' ? r.kind === 'mirror' : r.open.length, `${f.name}: 声が むだに なる`); at = STEP.map(([i, j]) => [w.q + i, w.r + j]).find((c) => !D.blocked(b, f, [], ...c)); }
        assert.equal(w, null, `${f.name}: 鏡${v} から ${g.c} へ 行けない`); most = Math.max(most, n);
      }
    }
    assert.ok(most > 1, `${f.name} は 手ごたえが ない`);
    for (const m of ms) assert.ok(D.fix({ dun: {} }, 'kodama') && [0, 1].includes(D.faceOf({ flag: {} }, m)));
  }
  const f = D.dunOf('kodama').floors[2], u = f.things.find((o) => o.t === 'horn'), m = f.things.find((o) => o.id === 'kodama2m3'); assert.ok(m); assert.equal(D.shout({ got: [], flag: { [`${m.id}m`]: 1 } }, f, u).end, 'gate', 'とじた戸は、声を とおさない');
});

test('星の迷い路: どの順に わたっても、むすばれるか はじめへ もどれる。橋は わたると きえ、むすべば ずっと のこる', () => {
  let trap = 0; for (const f of D.dunOf('hoshimichi').floors) {
    const up = f.things.find((o) => o.t === 'up'), home = D.isleAt(f, up.q, up.r), gate = f.things.find((o) => o.t === 'gate' && o.flag === 'main'), seen = new Set(); assert.ok(home >= 0);
    for (const s of f.spans) { assert.equal(s.ends.length, 2); assert.notEqual(s.ends[0].isle, s.ends[1].isle); }
    const list = [[home, {}]]; let good = 0, bad = 0; for (const [at, flag] of list) {
      const st = { got: [], keys: 0, flag }, u = D.trod(st, f), live = f.spans.filter((s) => u[s.i] < s.n && s.ends.some((e) => e.isle === at)), key = `${at}:${u}`; if (seen.has(key)) continue; seen.add(key);
      if (!live.length) { bad++; assert.ok(D.stranded(st, f, at)); D.mend(st, f); assert.ok(!D.stranded(st, f, home)); assert.ok(D.plan(st, f, home) >= 0); continue; } assert.ok(!D.stranded(st, f, at));
      for (const s of live) { const b = { got: [], keys: 0, flag: { ...flag } }, r = D.cross(b, f, s.i), to = s.ends.find((e) => e.isle !== at).isle; if (r.done) { good++; assert.equal(to, D.isleAt(f, gate.q, gate.r + 1), '戸のある星で おわる'); assert.ok(D.isOpenGate(b, f, gate)); for (const [q, e] of f.spans.flatMap((k) => k.cells)) assert.ok(!D.blocked(b, f, [], q, e)); } else { assert.equal(D.blocked(b, f, [], ...s.cells[0]), r.gone); list.push([to, b.flag]); } }
    }
    assert.ok(good > 0); trap += bad > 0; for (const v of [3, 'x', '9', '', null]) assert.deepEqual(D.trod({ flag: { [`${f.i}sky`]: v } }, f), f.spans.map(() => 0));
  }
  assert.ok(trap >= 3, 'かんがえる所が ある');
});
