import test from 'node:test';
import assert from 'node:assert/strict';
import * as SL from '../src/sea.js';
import * as St from '../src/story.js';
import * as R from '../src/rules.js';
import { SPAWNS, FOES, UNITS } from '../src/data.js';
import { areaName, heightAt } from '../src/land.js';

const lands = Object.values(SL.LANDS), at = (id) => { const s = R.newState(); St.fix(s); s.partner = 'chochiko'; s.story.last = St.STEPS[St.STEPS.findIndex((q) => q.id === id) - 1]?.id ?? null; return s; };
const stays = (l, x, z, r = 0.36) => { const p = SL.resolve({ x: l.x + x, z }, r); return Math.hypot(p.x - l.x - x, p.z - z); };

test('新しい土地: 場所が重ならず、土地の名前と高さがある', () => {
  for (const l of lands) { assert.equal(SL.landAt(l.x), l); assert.ok(SL.onSea(l.x)); for (const o of lands) if (o !== l) assert.ok(Math.abs(o.x - l.x) >= 480); assert.ok(areaName(l.x + SL.START.x, SL.START.z)); assert.ok(Number.isFinite(heightAt(l.x, 0))); }
  for (const x of [0, 1000, 950, -2600]) assert.ok(!SL.onSea(x), String(x));
});
// 格子で歩けるかを調べる。着いた所から、住人・輪守・しらべる所・物語の場所・野の妖の所まで
test('新しい土地: 着いた所から、どこへでも歩いて行ける', () => {
  for (const l of lands) {
    const G = 0.5, key = (i, j) => `${i},${j}`, seen = new Set(), q = [[Math.round(SL.START.x / G), Math.round(SL.START.z / G)]]; seen.add(key(...q[0]));
    while (q.length) { const [i, j] = q.pop(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = key(i + a, j + b); if (seen.has(k)) continue; if (stays(l, (i + a) * G, (j + b) * G) < 0.12) { seen.add(k); q.push([i + a, j + b]); } } }
    const near = (x, z, r) => [...seen].some((k) => { const [i, j] = k.split(',').map(Number); return Math.hypot(i * G - x, j * G - z) < r; });
    for (const p of l.people) assert.ok(near(p.lx, p.z, 1.9), `${l.id} ${p.name}`); assert.ok(near(l.master.lx, l.master.z, 1.9), l.master.name);
    for (const o of [...l.looks, ...(l.rest ? [l.rest] : [])]) assert.ok(near(o.x, o.z, o.r || 1.6), `${l.id} しらべる ${o.id || '休み所'}`);
    for (const [k, x, z] of l.wilds) { assert.ok(stays(l, x, z, 0.45) < 1.2, `${l.id} ${k} ${x},${z}`); assert.ok(near(x, z, 1.5), `${l.id} ${k} へ行ける`); }
    for (const s of St.STEPS) if (s.x !== undefined && SL.landAt(s.x) === l) { assert.ok(near(s.x - l.x, s.z, 2.2), s.id); const i = St.STEPS.indexOf(s); assert.ok(St.canSea(at(St.STEPS[i].id), l.id), `${s.id} の時に わたれる`); }
  }
});
test('新しい土地: 野の妖と輪守の隊。相棒の はじめの姿は出ない。レベルは すこしずつ上がる', () => {
  const mid = lands.map((l) => l.wilds.reduce((a, w) => a + w[3], 0) / l.wilds.length); for (let i = 1; i < mid.length; i++) assert.ok(mid[i] > mid[i - 1], String(mid));
  for (const l of lands) for (const d of SPAWNS.filter((q) => q.sea === l.id)) { for (const k of d.foes) { assert.ok(FOES[k], k); assert.ok(!['chochiko', 'haniusa', 'kasakura'].includes(k), d.id); } }
  for (const m of SL.MASTERS) { assert.equal(m.foes.length, 6); assert.equal(new Set(m.foes).size, 6); for (const k of m.foes) { const u = FOES[k].of || k; assert.ok(!['chochiko', 'haniusa', 'kasakura'].includes(u), k); assert.ok(FOES[k].hp > 0 && (UNITS[u] || FOES[k]), k); } assert.ok(m.mark && m.lines.length && m.win.length && m.lose.length && m.again.length); }
  assert.equal(new Set(SPAWNS.map((d) => d.id)).size, SPAWNS.length);
});
test('輪守: 勝った回数と しるしが のこり、ごほうびは 1度だけ。前からの記録でも 動く', () => {
  const s = R.newState(), m = SL.MASTERS[0]; assert.equal(SL.beaten(s, m.id), 0); const g = s.gold; assert.ok(SL.winMaster(s, m.id).first); assert.equal(s.gold, g + m.gold); assert.equal(SL.beaten(s, m.id), 1);
  const again = SL.winMaster(s, m.id); assert.ok(!again.first && again.gold < m.gold / 2, '2度めからは すこしだけ'); assert.equal(SL.beaten(s, m.id), 2); assert.ok(SL.rematch(s, m, 50) >= 50);
  const old = JSON.parse(JSON.stringify(R.newState())); delete old.masters; assert.equal(SL.beaten(old, m.id), 0); assert.ok(SL.winMaster(old, m.id).first);
});
test('輪守は7人。ランクの課題の人数だけ ちゃんと いる。やってくる場面は 本物', async () => {
  const { RANKS } = await import('../src/rank.js'), { markRow } = await import('../src/marks.js'); const most = Math.max(...RANKS.flatMap((r) => r.need.filter(([k]) => k === 'master' || k === 'again').map(([, n]) => n))); assert.equal(SL.MASTERS.length, 7); assert.ok(most <= SL.MASTERS.length);
  for (const m of SL.MASTERS) { assert.ok(!m.since || St.STEPS.some((q) => q.id === m.since), m.id); for (const t of [...m.lines, ...m.win, ...m.lose, ...m.again]) assert.ok(t.length <= 64, t); } assert.equal(new Set(SL.MASTERS.map((m) => m.mark)).size, 7); for (let i = 1; i < 7; i++) assert.ok(SL.MASTERS[i].lv > SL.MASTERS[i - 1].lv || SL.MASTERS[i].id === 'sorane'); assert.equal(markRow(R.newState()).length, 7);
});
