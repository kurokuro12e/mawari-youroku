// 島の「言えなかった ひとこと」。前の版のセーブが、どの場面からでも続けられること
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import * as St from '../src/story.js'; import * as R from '../src/rules.js'; import { WORDS } from '../src/tales.js'; import { encode, decode } from '../src/save.js'; import { PLACE, NOTE, DO } from '../tools/script-notes.mjs';
const OLD = 'c1-a r1 c1-b r2 c1-c c1-d c1-end c2-a c2-a2 r3 c2-b c2-p c2-c c2-m1 c2-m2 c2-m3 g2-a c2-m4 g2-b c2-d c2-w c2-x c2-end c3-a r4 c3-b c3-m1 c3-m2 c3-m3 c3-m4 c3-m5 c3-m6 g3-a c3-p c3-m7 g3-b c3-m8 c3-c c3-d c3-end c4-0 c4-a c4-b c4-p g4-a c4-c g4-b r5 c4-d c4-e c4-end n-a n-b n-c n-d g5-a g5-t n-e n-f g5-b n-g n-h n-j n-r n-k n-l1 n-l2 n-l3 n-l4 n-m n-n n-o n-i n-end c5-a c5-p g6-a r6 c5-x c5-end c6-a c6-b c6-c c6-d c6-e c6-p g7-a c6-r r7 c6-f c6-g c6-end e-a g8-a e-b e-c e-d r8 e-e e-end'.split(' '), ids = St.STEPS.map((q) => q.id);
test('物語: 前の版の場面は ひとつも消えず、順番も同じ。どこで保存していても、次の場面へ続く', () => {
  let k = -1; for (const id of OLD) { const i = ids.indexOf(id); assert.ok(i > k, id); k = i; }
  for (const id of OLD.slice(0, -1)) { const s = R.newState(); R.chooseStarter(s, 'chochiko'); s.story = { last: id, won: 0, lost: 0 }; const t = decode(encode(s)); assert.equal(St.current(t).id, ids[ids.indexOf(id) + 1], id); }
});
test('物語: あずかることばは六つ。扉の中で鳴る前に、ぜんぶ そろう', () => {
  assert.equal(WORDS.length, 6); for (const w of WORDS) { assert.ok(ids.indexOf(w.id) >= 0 && ids.indexOf(w.id) < ids.indexOf('kt-1'), w.id); assert.ok(JSON.stringify(St.STEPS.find((q) => q.id === 'kt-1').lines).includes(w.word), w.word); }
});
test('台本: 注記の場面は本物。どの場面にも場所がある。台本の せりふは、いまのゲームと同じ', () => {
  for (const k of [...Object.keys(NOTE), ...Object.keys(DO)]) assert.ok(ids.includes(k), k); for (const id of ids) assert.ok(PLACE[id], id);
  const md = readFileSync('docs/story-script.md', 'utf8'), s = { look: 'boy', name: 'カナメ', party: { hp: {}, met: {} }, quest: { orbs: [], nushi: { step: 0 } }, story: {} }; for (const q of St.STEPS) for (const [, t] of St.read(s, [...(q.lines || []), ...(q.win || [])])) assert.ok(md.includes(t), q.id + ' ' + t);
});
