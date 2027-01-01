import test from 'node:test'; import assert from 'node:assert/strict'; import { dec7, enc7 } from '../src/b7.js';
test('1ファイル版の詰め方: どんな中身・長さでも、もとにもどる', () => {
  for (let n = 0; n < 40; n++) for (const f of [() => 0, () => 255, (i) => i * 37 + n & 255]) { const b = Uint8Array.from({ length: n }, (_, i) => f(i)); assert.deepEqual(dec7(enc7(b)), b); }
  const all = Uint8Array.from({ length: 70000 }, (_, i) => (i * 7919 >> 3) & 255), t = enc7(all); assert.deepEqual(dec7(t), all); assert.ok(!/[\0\r<]/.test(t), 'HTMLで形が変わる文字は出さない');
});
