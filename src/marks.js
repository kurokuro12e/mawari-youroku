// 輪守の「しるし」。六つの玉の輪の中に、島の絵。勝った時と、メニューの「ランク」で見せる
import { MASTERS, beaten } from './sea.js';
import { canSea, done } from './story.js';
const I = '#2a1626';
// まん中の絵（100×100 の中）
const ART = {
  sorane: '<path d="M26 44h32a9 9 0 1 0-9-9M26 54h46a10 10 0 1 1-10 10M26 64h22a7 7 0 1 1-7 7" fill="none" stroke="#fff" stroke-width="6.500" stroke-linecap="round"/>',
  kagari: '<path d="M50 24c4 12 20 18 20 34a20 20 0 0 1-40 0c0-8 5-13 8-18 1 6 4 8 6 8 1-9 1-16 6-24z" fill="#fff"/><path d="M50 52c3 6 9 8 9 15a9 9 0 0 1-18 0c0-7 6-9 9-15z" fill="#ff9a3a"/>',
  mizore: '<g stroke="#fff" stroke-width="6" stroke-linecap="round" fill="none">' + [0, 60, 120].map((a) => `<path transform="rotate(${a} 50 50)" d="M50 24v52M42 31l8 7 8-7M42 69l8-7 8 7"/>`).join('') + '</g>',
  yozuki: '<path d="M58 26a25 25 0 1 0 16 36A21 21 0 0 1 58 26z" fill="#fff"/><path d="M66 32l3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1z" fill="#ffe27a"/>',
  itsuka: [0, 72, 144, 216, 288].map((a) => `<ellipse transform="rotate(${a} 50 50)" cx="50" cy="35" rx="9.500" ry="11.500" fill="#fff"/>`).join('') + '<circle cx="50" cy="50" r="7" fill="#ffe27a"/>',
  hagane: '<path d="M30 30h32v13H30zM43 43h8v32h-8zM62 33l10 4v3l-10 2z" fill="#fff"/><path d="M28 76h44" stroke="#fff" stroke-width="6" stroke-linecap="round"/>',
  iroha: ['#ff7a6a', '#6ab8ff', '#7fdc6a', '#ffd75a', '#b48aff'].map((c, k) => `<path transform="rotate(${k * 72} 50 50)" d="M50 46C40 38 42 28 50 23c8 5 10 15 0 23z" fill="${c}" stroke="#fff" stroke-width="3"/>`).join(''),
};
const hex = (c) => '#' + c.toString(16).padStart(6, '0');
export function markSvg(id, on = true) {
  const m = MASTERS.find((q) => q.id === id), c = on ? hex(m.color) : '#8d88a0', ball = [...Array(6)].map((_, k) => { const t = -Math.PI / 2 + k * Math.PI / 3; return `<circle cx="${(50 + 41 * Math.cos(t)).toFixed(1)}" cy="${(50 + 41 * Math.sin(t)).toFixed(1)}" r="7.500" fill="${on ? (k % 2 ? '#fff6da' : '#ffd75a') : '#b8b4c4'}" stroke="${I}" stroke-width="3"/>`; }).join('');
  return `<svg class="wmark${on ? '' : ' off'}" viewBox="0 0 100 100" role="img" aria-label="${on ? m.mark : 'まだ もらっていない しるし'}"><circle cx="50" cy="50" r="41" fill="none" stroke="${I}" stroke-width="10"/><circle cx="50" cy="50" r="41" fill="none" stroke="${on ? '#f2b93c' : '#a8a4b4'}" stroke-width="5"/><circle cx="50" cy="50" r="33" fill="${c}" stroke="${I}" stroke-width="3.500"/><path d="M24 40a28 28 0 0 1 52 0 34 20 0 0 0-52 0z" fill="#fff" opacity=".34"/>${on ? ART[id] || '' : '<text x="50" y="63" text-anchor="middle" font-size="36" font-weight="900" fill="#fff">？</text>'}${ball}</svg>`;
}
export const markRow = (s, seen = () => true) => MASTERS.filter((m) => seen(m)).map((m) => ({ id: m.id, name: m.name, mark: m.mark, land: m.place, open: m.since ? done(s, m.since) : canSea(s, m.land), n: beaten(s, m.id) }));
