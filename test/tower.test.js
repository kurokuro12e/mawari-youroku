import test from 'node:test';
import assert from 'node:assert/strict';
import * as W from '../src/tower.js';
import { newState, add } from '../src/rules.js';
import { SPAWNS, NUSHI } from '../src/data.js';
import { heightAt, wet, areaName } from '../src/land.js';

// 歩いて行ける所を、0.25mごとに調べる
function flood(s, f, from, step = 0.25) {
  const seen = new Set(), key = (x, z) => `${Math.round(x / step)},${Math.round(z / step)}`, q = [from]; seen.add(key(from.x, from.z));
  while (q.length) { const a = q.pop(); for (const [dx, dz] of [[step, 0], [-step, 0], [0, step], [0, -step]]) { const x = a.x + dx, z = a.z + dz, k = key(x, z); if (seen.has(k)) continue; const p = W.resolve(W.at(f, x, z), 0.36, s), e = Math.hypot(p.x - W.TX - x, p.z - W.FLOORS[f].z - z); if (e > 0.03) continue; seen.add(k); q.push({ x, z }); } }
  return (x, z, r) => [...seen].some((k) => { const [i, j] = k.split(','); return Math.hypot(i * step - x, j * step - z) < r; });
}
const start = () => { const s = newState(); W.fix(s); return s; };
test('塔: どの階も、下り口から 灯り・宝箱・階段まで歩いて行ける', () => {
  for (const f of [0, 1, 3]) { const s = start(), can = flood(s, f, { x: 0, z: 11 }); assert.ok(can(W.UP.x, W.UP.z, 1.7), W.FLOORS[f].name); for (const o of [...W.LAMPS, ...W.CHESTS].filter((q) => q.f === f)) assert.ok(can(o.x, o.z, 1.7), o.id); for (const l of W.LIFT) if (l.f === f) assert.ok(can(l.x, l.z, 1)); if (f === 3) assert.ok(can(W.SPRING.x, W.SPRING.z, 2.6)); }
  assert.ok(flood(start(), 4, { x: 0, z: 9 })(0, -3.4, 1));
});
test('塔: 3かいは、橋を回さないと進めない。つながっている島にだけ行ける', () => {
  const s = start(); for (let k = 0; k < 4; k++) { s.tower.arm = k; const can = flood(s, 2, { x: 0, z: 0 }); W.ISLES.forEach(([x, z], i) => assert.equal(can(x, z, 0.5), W.joined(k, i), `${k}-${i}`)); }
  s.tower.arm = 2; assert.ok(!flood(s, 2, { x: 0, z: 11 })(0, 0, 1), 'はじめは、つながっていない'); s.tower.arm = 3; const can = flood(s, 2, { x: 0, z: 11 }); assert.ok(can(-12.2, 0, 1.7) && !can(0, -11, 1));
  for (const l of W.LEVERS) { s.tower.arm = (l.i + 2) % 4; assert.ok(flood(s, 2, { x: W.ISLES[l.i][0], z: W.ISLES[l.i][1] })(l.x, l.z, 1.3), '島ごとに、舵へ手がとどく'); }
});
test('塔: 階の灯りがそろうと とびらがひらき、番人をたおすと頂上へ行ける。灯りも宝も一度だけ', () => {
  const s = start(); assert.ok(!W.canEnter(s)); s.quest.nushi.step = 1; assert.ok(W.canEnter(s)); for (let f = 0; f < 3; f++) { assert.ok(!W.open(s, f)); const l = W.LAMPS.filter((q) => q.f === f); W.light(s, l[0]); assert.ok(!W.open(s, f)); W.light(s, l[1]); assert.ok(W.open(s, f)); assert.equal(W.light(s, l[0]), null); }
  assert.equal(s.tower.lamps.length, 6); assert.ok(!W.open(s, 3)); s.tower.gate = true; assert.ok(W.open(s, 3)); const g = s.gold; assert.ok(W.openChest(s, W.CHESTS[0], add)); assert.equal(s.gold, g + 60); assert.equal(W.openChest(s, W.CHESTS[0], add), null); assert.equal(s.gold, g + 60);
});
test('塔: 風は交互に休み、柱のかげは ふきとばされない。ヌシも番人も、塔の中にいる', () => {
  for (const k of [0, 1]) { const t = [...Array(520)].map((_, i) => W.blow(k, i / 100)); assert.ok(t.includes(1) && t.includes(0) && t.includes(0.2)); } assert.ok(W.shaded(6, 3.9) && !W.shaded(0, 6) && W.shaded(12, -3.2), '灯りの前は、柱のかげ');
  assert.equal(W.floorAt(NUSHI.x, NUSHI.z).i, 4); for (const d of SPAWNS.filter((q) => W.onTower(q.x))) { const p = W.resolve({ x: d.x, z: d.z }, 0.45, start()); assert.ok(Math.hypot(p.x - d.x, p.z - d.z) < 0.05, d.id); }
  assert.equal(heightAt(W.TX, 0), 0); assert.equal(wet(W.TX, 0), 0); assert.equal(areaName(W.TX, -W.GAP), '塔 2かい・大風の間');
});
test('塔: 前からの記録にも、塔の進みができる', () => { const s = newState(); s.tower = { lamps: 'x', arm: 9.5 }; assert.deepEqual(W.fix(s), { lamps: [], arm: 2, chests: [], lift: false, gate: false }); });

test('塔: 灯りが、柱・壁・へやのふちに埋まらない', () => {
  const seg = (x, z, [a, b, c, d]) => { const l = (c - a) ** 2 + (d - b) ** 2, t = Math.min(1, Math.max(0, ((x - a) * (c - a) + (z - b) * (d - b)) / l)); return Math.hypot(x - a - (c - a) * t, z - b - (d - b) * t); };
  for (const l of W.LAMPS) { for (const [x, z] of W.RIBS) assert.ok(Math.hypot(x - l.x, z - l.z) > 0.62 + 0.7 + 0.4, l.id + ' ふちの柱'); for (const [x, z] of W.PILLARS[l.f]) assert.ok(Math.hypot(x - l.x, z - l.z) > 1.06 + 0.7 + 0.3, l.id + ' 柱'); for (const w of W.WALLS[l.f]) assert.ok(seg(l.x, l.z, w) > 0.46 + 0.7 + 0.3, l.id + ' 仕切り'); assert.ok(Math.hypot(l.x, l.z) < W.FLOORS[l.f].r - 1.6, l.id + ' 壁'); }
});
