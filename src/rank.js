// カギマスターランク。主人公（めぐり手）のランク。経験値ではなく、めぐり手としての課題を はたすと上がる
// 課題の数は、いまの記録から そのまま数える。前からの記録でも、はたした分はみとめられる。ごほうびは1段につき1度だけ
import * as St from './story.js';
import { finished } from './requests.js';
import { add } from './rules.js';

const once = (s) => Object.keys(s.party.hp).filter((k) => !k.includes('#')).length, met = (s, n) => Object.values(s.masters || {}).filter((v) => v >= n).length;
const C = {
  keys: { t: (n) => `鍵を ${n}種類 あつめる`, v: once }, wins: { t: (n) => `戦いに ${n}回 勝つ`, v: (s) => s.wins || 0 }, rival: { t: (n, s) => `${St.rivalOf(s).name}との勝負に ${n}回 勝つ`, v: (s) => St.wins(s) },
  seen: { t: (n) => `名所を ${n}か所 みつける`, v: (s) => (s.seen || []).filter((k) => k !== 'town').length }, nushi: { t: () => '大風のヌシを しずめる', v: (s) => +!!s.quest.nushi.claimed }, favor: { t: (n) => `頼みごとを ${n}つ はたす`, v: (s) => finished(s).length },
  master: { t: (n) => `島の輪守に ${n}人 勝つ`, v: (s) => met(s, 1) }, again: { t: (n) => `${n}人の輪守に、もういちど勝つ`, v: (s) => met(s, 2) }, end: { t: () => '物語の さいごまで たどりつく', v: (s) => +St.cleared(s) }, titan: { t: () => '巨大ヌシを しずめる', v: (s) => Object.keys(s.titans || {}).length },
};
// 名前・色（ふち, なか）・課題・ごほうび・ずっとつづく力
export const RANKS = [
  { n: 1, name: 'みならい', col: ['#8a5a34', '#c98f5a'], need: [] },
  { n: 2, name: 'かけだし', col: ['#8a4a2a', '#e08a4e'], need: [['keys', 3], ['wins', 5], ['rival', 1]], gold: 150, gift: ['kizu', 3], perk: { k: 'gold', v: 0.1, t: '戦いでもらうゴールドが 1割ふえる' } },
  { n: 3, name: 'いちにんまえ', col: ['#4d5b78', '#9fb4d6'], need: [['keys', 5], ['seen', 4], ['nushi', 1]], gold: 300, gift: ['dango', 5], perk: { k: 'heart', v: 0.15, t: '妖と 心が通いやすくなる' } },
  { n: 4, name: 'うでじまん', col: ['#2b7a78', '#6fdccb'], need: [['keys', 7], ['wins', 25], ['master', 1]], gold: 500, gift: ['kizu', 6], perk: { k: 'back', v: 1, t: 'ひかえの仲間も、経験値を 半分もらえる' } },
  { n: 5, name: 'ゆびおり', col: ['#2a5fa8', '#7cc0ff'], need: [['wins', 50], ['master', 2], ['favor', 3]], gold: 800, gift: ['dango', 8], perk: { k: 'light', v: 10, t: '戦いのはじめから、わざの光が すこし たまっている' } },
  { n: 6, name: 'めいじん', col: ['#6a3fa8', '#c39bff'], need: [['keys', 10], ['master', 3], ['rival', 4]], gold: 1200, gift: ['kizu', 10], perk: { k: 'gold', v: 0.15, t: '戦いでもらうゴールドが もっとふえる' } },
  { n: 7, name: 'たつじん', col: ['#a82a4a', '#ff8fa6'], need: [['wins', 100], ['master', 4], ['favor', 6]], gold: 1600, gift: ['hotaru', 2], perk: { k: 'heart', v: 0.2, t: '妖と もっと 心が通いやすくなる' } },
  { n: 8, name: 'かぎがしら', col: ['#7d8798', '#f2f7ff'], need: [['keys', 13], ['master', 5], ['rival', 5]], gold: 2200, gift: ['kizu', 15], perk: { k: 'light', v: 10, t: '戦いのはじめの わざの光が もっとふえる' } },
  { n: 9, name: 'カギマスター', col: ['#b5740a', '#ffd75a'], need: [['master', 7], ['end', 1]], gold: 4000, gift: ['dango', 20], perk: { k: 'guard', v: 0.05, t: '隊みんなの体力が すこし ふえる' } },
  { n: 10, name: 'カギキング', col: ['#c02a3a', '#ffe27a'], need: [['keys', 18], ['again', 7], ['titan', 1]], gold: 8000, gift: ['kizu', 30], perk: { k: 'guard', v: 0.05, t: '隊みんなの体力が もっとふえる' } },
];
export const fix = (s) => { const r = (s.rank ??= { n: 1 }); if (!Number.isInteger(r.n) || r.n < 1 || r.n > RANKS.length) r.n = 1; return r; };
export const rankOf = (s) => RANKS[(s.rank?.n || 1) - 1] || RANKS[0];
export const nextOf = (s) => RANKS[s.rank?.n || 1] || null;
// つぎのランクの課題。[文, いまの数, いる数, できたか]
export const tasks = (s, r = nextOf(s)) => (r ? r.need.map(([k, n]) => { const v = Math.min(n, C[k].v(s)); return { text: C[k].t(n, s), v, n, ok: v >= n }; }) : []);
export const ready = (s) => !!s.partner && !!nextOf(s) && tasks(s).every((t) => t.ok);
// 昇格。一度に何段も上がる時は、まとめて。受けとったあとは、同じ段のごほうびは もう出ない
export function promote(s) {
  const from = fix(s).n, got = []; while (ready(s)) { const r = nextOf(s); s.rank.n = r.n; s.gold += r.gold; add(s, ...r.gift); got.push(r); }
  return got.length ? { ok: true, from, to: rankOf(s), got, gold: got.reduce((a, r) => a + r.gold, 0) } : { ok: false };
}
export const perk = (s, k) => RANKS.slice(1, s.rank?.n || 1).reduce((a, r) => a + (r.perk.k === k ? r.perk.v : 0), 0);

// 鍵の紋。ランクが上がるほど、輪の玉がともり、歯がふえ、葉と かんむりがつく
export function crest(r, big) {
  const [a, b] = r.col, n = r.n, I = '#2a1626', dot = (k) => { const t = -Math.PI / 2 + k * Math.PI / 3, on = k < Math.min(6, n); return `<circle cx="${50 + 21 * Math.cos(t)}" cy="${37 + 21 * Math.sin(t)}" r="5.400" fill="${on ? (k % 2 ? '#fff3cf' : '#ff6a4a') : '#4b3557'}" stroke="${I}" stroke-width="2.600"/>`; };
  const teeth = [[78, 13], [n > 2 ? 88 : 0, 17], [n > 5 ? 98 : 0, 12]].filter(([y]) => y).map(([y, w]) => `<rect x="53" y="${y}" width="${w}" height="6.500" rx="2" fill="${b}" stroke="${I}" stroke-width="2.800"/>`).join('');
  const leaf = n > 3 ? [0, 1, 2].slice(0, n > 7 ? 3 : n > 5 ? 2 : 1).map((k) => [-1, 1].map((m) => `<path transform="translate(50 ${70 - k * 13}) scale(${m} 1) rotate(${-8 - k * 20})" d="M21 2C31-9 42-8 46-4 42 5 30 9 21 2z" fill="${n > 8 ? '#ffd75a' : '#6fce7c'}" stroke="${I}" stroke-width="2.800" stroke-linejoin="round"/>`).join('')).join('') : '';
  const crown = n > 8 ? `<path d="M34 11 30-7l11 7 9-12 9 12 11-7-4 18z" fill="#ffd75a" stroke="${I}" stroke-width="3" stroke-linejoin="round"/>${n > 9 ? '<circle cx="50" cy="3" r="3.600" fill="#ff5a4a" stroke="#2a1626" stroke-width="2"/>' : ''}` : '';
  return `<svg class="crest${big ? ' big' : ''}" viewBox="0 ${n > 8 ? -18 : 0} 100 ${n > 8 ? 130 : 112}" role="img" aria-label="カギマスターランク${n}">${leaf}<rect x="44" y="58" width="12" height="49" rx="4" fill="${a}" stroke="${I}" stroke-width="3.400"/><rect x="46.500" y="61" width="3" height="42" rx="1.500" fill="#fff" opacity=".45"/>${teeth}${crown}<circle cx="50" cy="37" r="21" fill="none" stroke="${I}" stroke-width="17"/><circle cx="50" cy="37" r="21" fill="none" stroke="${a}" stroke-width="11"/><path d="M31 30A21 21 0 0 1 50 16" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".6"/><circle cx="50" cy="37" r="14.500" fill="${b}" stroke="${I}" stroke-width="2.800"/><text x="50" y="${n > 9 ? 44 : 45}" text-anchor="middle" font-family="Mawari" font-weight="900" font-size="${n > 9 ? 18 : 22}" fill="#fff" stroke="${I}" stroke-width="4.500" paint-order="stroke" stroke-linejoin="round">${n}</text>${[0, 1, 2, 3, 4, 5].map(dot).join('')}</svg>`;
}
