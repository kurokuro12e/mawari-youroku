// モチッとしたボタン。押すと よこに ふくらんで沈み、はなすと ぷるんと戻る。見た目の艶は mochi.css
import './mochi.css';
import './menu.css';
const calm = matchMedia('(prefers-reduced-motion:reduce)'), OFF = '#mapbox,#tapstart,.zcard.none';
const squash = [{ scale: '1 1', translate: '0 0' }, { scale: '1.045 .88', translate: '0 4px' }];
const pop = [{ scale: '1.045 .88', translate: '0 4px' }, { scale: '.965 1.09', translate: '0 -2px', offset: 0.3 }, { scale: '1.025 .955', translate: '0 1px', offset: 0.56 }, { scale: '.99 1.018', translate: '0 0', offset: 0.78 }, { scale: '1 1', translate: '0 0' }];
export const boing = (e, ms = 420) => { if (!calm.matches) e.animate?.(pop, { duration: ms, easing: 'ease-out' }); };
let now = null;
const find = (t) => { const b = t?.closest?.('button'); return b && !b.disabled && !b.matches(OFF) ? b : null; };
addEventListener('pointerdown', (e) => { const b = find(e.target); if (!b || calm.matches) return; now = { b, a: b.animate(squash, { duration: 70, easing: 'ease-out', fill: 'forwards' }), x: e.clientX, y: e.clientY }; }, true);
// 押した所が描きなおされても、同じ場所の新しいボタンが弾む
for (const t of ['pointerup', 'pointercancel', 'blur']) addEventListener(t, () => { const q = now; now = null; if (!q) return; q.a.cancel(); if (q.b.isConnected) boing(q.b); setTimeout(() => { if (q.b.isConnected) return; const n = find(document.elementFromPoint(q.x, q.y)); if (n) boing(n); }, 30); }, true);
