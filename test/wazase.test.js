// 技の効果音: 全部の技に音がある・速さをかえても 当たる所がずれず、高さも変わらない
import test from 'node:test'; import assert from 'node:assert/strict'; import { readdirSync, statSync } from 'node:fs';
import { seKey, seKeys } from '../src/wazase.js'; import { stretch } from '../src/stretch.js'; import { ACTS } from '../src/cine.js'; import { UNITS } from '../src/data.js';
test('技の音: 61技すべてに 音のファイルがあり、あまりもない', () => {
  const f = readdirSync('public/se').map((q) => q.replace('.mp3', '')).sort(); assert.deepEqual(f, seKeys().sort()); assert.deepEqual(f, Object.keys(ACTS).sort()); for (const k of f) assert.ok(statSync(`public/se/${k}.mp3`).size > 2e4, k);
  for (const [id, u] of Object.entries(UNITS)) { for (let i = 0; i <= (u.evo || []).length; i++) assert.ok(seKey(id, i), id + i); if (u.peak) assert.ok(seKey(id, 1), id); } assert.equal(seKey('kazenushi'), null); assert.equal(seKey('tenshou', 1), null);
});
test('技の音: 速さをかえても 当たる所がそろい、音の高さは変わらない', () => {
  const sr = 32000, H = 2.22, n = Math.round(4.6 * sr), c = Float32Array.from({ length: n }, (_, i) => (i < H * sr ? 0.3 * Math.sin(2 * Math.PI * 400 * i / sr) : 0.9 * Math.exp(-(i / sr - H) * 5)));
  for (const rate of [0.6, 1, 1.4, 2, 3.2, 4]) for (const from of [0, 0.7, 2.0, 2.22]) {
    const q = stretch([c, c], sr, from, H, rate), x = q.ch[0], l = Math.round(q.lead * sr); assert.ok(Math.abs(q.lead - (H - from) / rate) < 0.002); assert.equal(x.length, l + n - Math.round(H * sr)); assert.ok(x.every((v) => Number.isFinite(v) && Math.abs(v) <= 1)); assert.ok(Math.abs(x[l] - 0.9) < 0.02, '当たる所');
    if (l > 8000) { let z = 0, top = 0; const a = 1500, b = l - 1500; for (let i = a; i < b; i++) { if (x[i - 1] < 0 && x[i] >= 0) z++; top = Math.max(top, Math.abs(x[i])); } const hz = z / (b - a) * sr; assert.ok(Math.abs(hz - 400) < 14, `速さ${rate} 高さ${hz}`); assert.ok(top > 0.2 && top < 0.4); }
  }
});
