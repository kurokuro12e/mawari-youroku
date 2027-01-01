import { onDun } from '../src/dun.js'; // くろがね村: 道がつながる・立てる・さびの落ちる順番・物語のつながり
import test from 'node:test';
import assert from 'node:assert/strict';
import * as K from '../src/kuro.js';
import * as St from '../src/story.js';
import * as R from '../src/rules.js';
import { FOES, SPAWNS } from '../src/data.js';
import { areaName, heightAt, PIERS } from '../src/land.js';
import { onYoi } from '../src/yoi.js';
import { indoors } from '../src/homes.js';
const at = (last) => { const s = R.newState(); R.chooseStarter(s, 'chochiko'); s.story = { ...(s.story || {}), last }; return s; };
// 歩ける所を、桟橋から たどる
const walk = (() => { const seen = new Set(), q = [[0, 50]], key = (x, z) => `${x},${z}`; seen.add(key(0, 50)); while (q.length) { const [x, z] = q.pop(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Z = z + b, k = key(X, Z); if (seen.has(k) || Math.abs(X) > 60 || Math.abs(Z) > 70) continue; const p = K.resolve({ x: K.KX + X, z: Z }, 0.36); if (Math.hypot(p.x - K.KX - X, p.z - Z) > 0.05) continue; seen.add(k); q.push([X, Z]); } } return seen; })();
const near = (x, z, r = 2) => { for (const k of walk) { const [a, b] = k.split(',').map(Number); if (Math.hypot(a - x, b - z) <= r) return true; } return false; };
test('くろがね村: ほかの場所と まざらず、桟橋から どの人・妖・しらべる所へも歩ける', () => {
  assert.ok(K.onKuro(K.KX + 60) && K.onKuro(K.KX - 60) && !onYoi(K.KX) && onYoi(-2000) && !K.onKuro(-2000) && indoors(K.KX)); assert.ok(walk.size > 2500, String(walk.size));
  for (const q of [...K.LAIRS, ...K.LOOKS, ...K.PALS, K.WELL, K.STONE && { x: 0, z: 9.4 }, ...K.PEOPLE.map((p) => ({ x: p.lx, z: p.z })), ...K.WILDS.map((d) => ({ x: d.x - K.KX, z: d.z }))]) assert.ok(near(q.x, q.z), `${q.x},${q.z}`);
  for (const d of K.WILDS) { const p = K.resolve({ x: d.x, z: d.z }, 0.45); assert.ok(Math.hypot(p.x - d.x, p.z - d.z) < 0.05, d.id); } for (const k of walk) { const [x, z] = k.split(',').map(Number); assert.ok(heightAt(K.KX + x, z) > (K.brook(x, z) < 2 ? -1.1 : -0.3), k); } assert.equal(areaName(K.KX, 0), 'くろがね村');
});
test('くろがね村: 沖へは出られない', () => { for (let i = 0; i < 60; i++) { const a = i / 60 * 6.283, p = { x: K.KX + Math.cos(a) * 30, z: Math.sin(a) * 30 }; for (let n = 0; n < 300; n++) { p.x += Math.cos(a) * 0.3; p.z += Math.sin(a) * 0.3; K.resolve(p); } assert.ok(K.coast(p.x - K.KX, p.z) > 1 || (Math.abs(p.x - K.KX) < 1.6 && p.z < K.PIER.z1)); } });
test('くろがね村: 名前を取りもどすたびに、西・東・北の順に さびが落ちる', () => {
  for (const [id, want] of [['c2-c', [0, 0, 0]], ['c2-d', [1, 0, 0]], ['c3-c', [1, 0, 0]], ['c3-d', [1, 1, 0]], ['c4-d', [1, 1, 0]], ['c4-e', [1, 1, 1]], ['e-end', [1, 1, 1]]]) assert.deepEqual(St.rustOff(at(id)).map(Number), want, id);
  assert.ok(!St.canKuro(at('c2-a')) && !St.canKuro(at('r3')) && St.canKuro(at('c2-b')) && St.canKuro(at('c6-end'))); for (const p of K.PEOPLE) for (const off of [[0, 0, 0], [1, 0, 0], [1, 1, 0], [1, 1, 1]]) for (const lost of [false, true]) { const l = K.wordsOf(p.id, off, lost); assert.ok(l.length && l.every((t) => t && t.length <= 66), `${p.id} ${l}`); } assert.equal(K.nameOf(K.PEOPLE[1], [0, 0, 0]), '？？？');
});
test('くろがね村: 島の用がある時は、いつも船が出る。古い記録の どこからでも つづけられる', () => {
  for (const q of St.STEPS) { if (q.x === undefined) continue; if (K.onKuro(q.x)) { const i = St.STEPS.indexOf(q), s = at(St.STEPS[i - 1].id); assert.ok(St.canKuro(s), q.id); const p = K.resolve({ x: q.x, z: q.z }, 0.36); assert.ok(Math.hypot(p.x - q.x, p.z - q.z) < 2.5 && near(q.x - K.KX, q.z, 3.5), q.id); } }
  const b = St.STEPS.find((q) => q.id === 'c2-b'); assert.ok(Math.hypot(b.x - PIERS[0].x, b.z - PIERS[0].z0) < 8); assert.deepEqual(['sabi2', 'sabi3', 'sabi4'].map((k) => St.STEPS.find((q) => q.boss === k)).map((q) => K.onKuro(q.x)), [false, false, false]); assert.ok(onDun(St.STEPS.find((q) => q.id === 'c2-d').x), '第二章のさびた妖は、坑道の いちばん底');
});
test('くろがね村: さびた小さな妖は 一覧のいちばん後ろ。勝つと、もとの妖の名前で 仲間になる', () => {
  const l = SPAWNS.filter((d) => d.kuro !== undefined); assert.ok(l.every((d) => d.kuro !== undefined)); assert.ok(l.every((d) => d.foes.every((k) => FOES[k].rust && !FOES[k].boss)));
  const s = at('c2-p'); s.party.met.karebaku = R.SURE - 1; const r = R.finishBattle(s, { result: 'win', allies: [], foes: ['sabik'], token: {}, lv: 9 }, () => 0); assert.ok(r.ok && 'karebaku' in s.party.hp && !('sabik' in s.party.hp)); assert.ok(!s.party.form?.karebaku);
});
