import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { readFileSync } from 'node:fs';
import { sabiSvg } from '../src/sabimark.js';
import { G, GANG, AFTER, ROUNDS, CLEAN, castOf, isGang } from '../src/sabidan.js';
import * as St from '../src/story.js';
import * as R from '../src/rules.js';
import { UNITS, FOES, ITEMS } from '../src/data.js';
const at = (id) => St.STEPS.findIndex((q) => q.id === id);
test('サビ団: 人の姿・顔の絵・置いていく物が そろっている', () => {
  for (const m of Object.values(GANG)) { assert.ok(existsSync(`public/models/${m.model}.glb`), m.model); assert.ok(existsSync(`public/faces/${m.face || m.model}.webp`), m.model); }
  assert.ok(existsSync('public/models/gang.glb'));
});
test('サビ団: 全場面が物語に1回ずつ入り、勝負の妖・ごほうびが本物', () => {
  for (const q of Object.values(G)) { assert.equal(St.STEPS.filter((o) => o.id === q.id).length, 1, q.id); assert.ok(q.goal && q.lines.length, q.id); assert.ok(ITEMS[q.gift[0]], q.id); for (const [id] of q.gang) assert.ok(GANG[id], id); }
  for (const q of ROUNDS) { assert.ok(q.foes.length >= 3 && q.foes.length <= 6 && q.win.length && q.again.length, q.id); for (const k of q.foes) { assert.ok(UNITS[k] || FOES[k] || UNITS[k.replace(/2$/, '')], k); assert.ok(!/chochiko|haniusa|kasakura/.test(k), k); } }
  const lv = ROUNDS.map((q) => q.lv); assert.deepEqual(lv, [...lv].sort((a, b) => a - b), 'だんだん強くなる');
});
test('サビ団: 前からのセーブは、いまの場所のまま続く', () => {
  for (const q of St.STEPS) { const s = R.newState(); R.chooseStarter(s, 'chochiko'); s.story = { last: q.id, won: 0, lost: 0 }; const n = St.STEPS[at(q.id) + 1]; if (n) assert.equal(St.current(s)?.id, n.id, q.id); if (!n?.gang && !n?.cast && !n?.props && !St.reformed(s)) assert.equal(castOf(St.current(s), St.reformed(s)), null, q.id); }
});
test('サビ団: おわったあとは、ふたりが里でくらす。首領の場面はワスレの話の前にある', () => {
  const s = R.newState(); R.chooseStarter(s, 'chochiko'); s.story = { last: 'e-end', won: 0, lost: 0 }; const c = castOf(St.current(s), St.reformed(s)); assert.equal(c.who.length, AFTER.length);
  assert.ok(at('g6-a') < at('r6') && at('g7-a') < at('c6-r') && at('g8-a') > at('c6-g'));
  assert.ok(G.g6a.win.some((l) => /アケテ/.test(l)) && G.g7a.win.some((l) => /むかえの鍵/.test(l)) && St.STEPS[at('c6-g')] && JSON.stringify(St.STEPS).includes('古い「むかえの鍵」'));
});
test('サビ団: マークは人・物・画面で同じ色。みがき団になると、かんぬきが金になる', () => {
  const py = readFileSync('tools/blender/sabimark.py', 'utf8'); for (const c of Object.keys(CLEAN)) { assert.ok(py.includes(c), c); assert.ok(sabiSvg().includes(c), c); assert.ok(!sabiSvg(true).includes(c), c); }
  for (const q of Object.values(G)) for (const l of [...q.lines, ...(q.win || [])]) { const n = l.split('|')[0]; if (!n || /スズ|バロン|ガンジ|natsu|？/.test(n)) assert.ok(!isGang(n), n); else assert.ok(isGang(n), n); }
  assert.ok(castOf(G.g8a).who.every((w) => w.clean) && castOf(G.g2a).who.every((w) => !w.clean));
});
