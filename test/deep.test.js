// あわいの大空洞: 歩ける所・柱と門・記録のつづき
import test from 'node:test';
import assert from 'node:assert/strict';
import * as U from '../src/deep.js';
import * as St from '../src/story.js';
import * as R from '../src/rules.js';
import { decode, encode } from '../src/save.js';
import { areaName, heightAt, wet } from '../src/land.js';
import { onTower } from '../src/tower.js';
import { onHome } from '../src/homes.js';
import { check } from '../src/coop.js';
const from = (last) => { const s = R.newState(); R.chooseStarter(s, 'chochiko'); s.story = { last, won: 5, lost: 0 }; return s; };

test('大空洞は、塔や家と重ならず、入り口から祭壇まで 歩いて行ける', () => {
  assert.ok(U.onDeep(U.CX) && !onTower(U.CX) && !onHome(U.CX)); const p = { ...U.at(U.START.x, U.START.z) }, way = [[7, 49], [-6, 37], [0, 24], [0, 0], [0, -20], [0, -38], [0, -46]];
  for (const [x, z] of way) { for (let i = 0; i < 400; i++) { const dx = U.CX + x - p.x, dz = z - p.z, l = Math.hypot(dx, dz); if (l < 0.3) break; const h = heightAt(p.x, p.z); p.x += dx / l * 0.12; p.z += dz / l * 0.12; U.resolve(p, 0.36, 4, true); assert.ok(Math.abs(heightAt(p.x, p.z) - h) < 0.15, '急な段はない'); } assert.ok(Math.hypot(U.CX + x - p.x, z - p.z) < 0.4, `${x},${z} に着く`); }
  assert.equal(wet(p.x, p.z), 0); assert.equal(areaName(p.x, p.z), '大地の祭壇');
});
test('柱が4つともるまで、門の先へは行けない。ふちの外へも出られない', () => {
  for (const n of [0, 3]) { const p = U.at(0, -30); U.resolve(p, 0.36, n); assert.ok(p.z > U.STEPS_Z); } const p = U.at(0, -30); U.resolve(p, 0.36, 4); assert.equal(p.z, -30);
  for (let a = 0; a < 6.3; a += 0.2) { const q = U.at(Math.sin(a) * 40, Math.cos(a) * 40); U.resolve(q); assert.ok(U.outside(q.x - U.CX, q.z) < 0.01); }
});
test('物語が進むと、口がひらき、柱がともり、主が目ざめる。品と記録ものこる', () => {
  const see = (last) => { const s = from(last); return [St.deepOpen(s), St.deepIn(s), St.pillars(s), St.asleep(s), St.woken(s)]; };
  assert.deepEqual(see('n-g'), [false, false, 0, true, false]); assert.deepEqual(see('n-h'), [true, false, 0, true, false]); assert.deepEqual(see('n-k'), [true, true, 0, true, false]); assert.deepEqual(see('n-l2'), [true, true, 2, true, false]); assert.deepEqual(see('n-l4'), [true, true, 4, true, false]); assert.deepEqual(see('n-m'), [true, true, 4, true, true]); assert.deepEqual(see('n-n'), [true, true, 4, false, true]);
  let s = from('n-h'); for (const id of ['n-j', 'n-k', 'n-l1', 'n-l2', 'n-l3', 'n-l4', 'aw-1', 'n-m', 'n-n', 'n-o']) { assert.equal(St.current(s).id, id); assert.ok(St.finish(s, id).ok); assert.ok(!St.finish(s, id).ok, 'ごほうびは一度だけ'); s = decode(encode(s)); }
  assert.equal(s.items.dorei, 1); assert.equal(St.current(s).id, 'n-i');
  const old = from('c6-end'); delete old.items.dorei; St.fix(old); assert.equal(old.items.dorei, 1, '前の版の記録にも、品をわたす');
});
test('入り口は、ひらいてから おりられる。ふたりで遊ぶ時も、場所を伝えられる', () => {
  const p = { x: U.HOLE.x, z: U.HOLE.z + 2.6 }; assert.equal(U.reach(p, false), null); assert.equal(U.reach(p, true).kind, 'fall'); assert.equal(U.reach(U.at(U.EXIT.x, U.EXIT.z), true).kind, 'rise');
  assert.ok(check({ k: 'p', x: U.CX, z: 0, r: 0 }));
});
