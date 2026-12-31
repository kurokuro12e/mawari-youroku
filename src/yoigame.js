// 宵あかり島の、遊びと景品の決まり（画面を持たず、テストからも使う）
// 宵ふだは、ゲームの中のゴールドでだけ買える。ゴールドには もどせない。当たりやすさは、ぜんぶ画面に書く
import { ITEMS } from './data.js';
import { add, count, join } from './rules.js';
export * from './yoi.js';

// ---- 宵ふだ
export const RATE = 10, PACKS = [10, 50, 100], BETS = [5, 10, 30], MAX = 9999, PIECES = 5, PITY = 150;
export function book(s) { const b = (s.casino ??= { chip: 0, miss: 0, plays: 0, got: [] }); for (const k of ['chip', 'miss', 'plays']) if (!Number.isFinite(b[k]) || b[k] < 0) b[k] = 0; if (!Array.isArray(b.got)) b.got = []; return b; }
export function buyChips(s, n) {
  const b = book(s); if (!PACKS.includes(n)) return { ok: false, msg: 'その数では 売っていません。' }; if (s.gold < n * RATE) return { ok: false, msg: 'ゴールドが 足りません。' }; if (b.chip + n > MAX) return { ok: false, msg: 'これ以上は 持てません。' };
  s.gold -= n * RATE; b.chip += n; return { ok: true, msg: `宵ふだを ${n}枚 買いました。` };
}
const pay = (s, bet) => { const b = book(s); if (!BETS.includes(bet) || b.chip < bet || b.hand) return false; b.chip -= bet; b.plays++; return true; };
const done = (s) => s.party.hp.kakegane !== undefined;
// はずれた枚数は「なぐさめ帳」にたまる。いっぱいになると、かけらが1つ もらえる
function close(s, bet, win) {
  const b = book(s), r = { win, bet, gift: null }; b.chip = Math.min(MAX, b.chip + win);
  if (!win) { b.miss += bet; if (b.miss >= PITY) { b.miss -= PITY; r.gift = gift(s); } } return r;
}
function gift(s) { const id = done(s) || count(s, 'menkake') >= PIECES ? 'ringo' : 'menkake'; add(s, id, id === 'ringo' ? 3 : 1); return id; }

// ---- 鍵そろえ。w=200回のうち何回か x=何倍
export const SLOT = [{ id: 'kagi', name: '金の鍵', w: 1, x: 40 }, { id: 'men', name: 'きつね面', w: 3, x: 12 }, { id: 'tsuki', name: '月', w: 8, x: 5 }, { id: 'hana', name: '花', w: 20, x: 2 }, { id: 'suzu', name: '鈴', w: 34, x: 1 }], OF = 200;
export function spin(s, bet, rnd = Math.random) {
  if (!pay(s, bet)) return null; let n = Math.floor(rnd() * OF), hit = null; for (const q of SLOT) { if (n < q.w) { hit = q; break; } n -= q.w; }
  let reel; if (hit) reel = [hit.id, hit.id, hit.id]; else { const k = SLOT.map((q) => q.id); reel = [0, 1, 2].map(() => k[Math.floor(rnd() * 5)]); if (reel[0] === reel[1] && reel[1] === reel[2]) reel[2] = k[(k.indexOf(reel[2]) + 1 + Math.floor(rnd() * 4)) % 5]; }
  const r = close(s, bet, hit ? bet * hit.x : 0); if (hit?.id === 'kagi') r.gift = gift(s); return { ...r, reel, hit };
}
// ---- 四季ぐるま。17のます: 四季が4つずつと、金が1つ
export const SEASONS = [{ id: 'haru', name: '春', c: '#f58fb8', x: 4 }, { id: 'natsu', name: '夏', c: '#3fae5a', x: 4 }, { id: 'aki', name: '秋', c: '#ea7a2a', x: 4 }, { id: 'fuyu', name: '冬', c: '#58a8ec', x: 4 }, { id: 'kin', name: '金', c: '#f7c12e', x: 16 }];
export const RING = [...Array(16)].map((_, i) => SEASONS[i % 4].id).concat('kin');
export function turn(s, bet, on, rnd = Math.random) {
  const q = SEASONS.find((o) => o.id === on); if (!q || !pay(s, bet)) return null; const i = Math.floor(rnd() * RING.length), hit = RING[i] === on; return { ...close(s, bet, hit ? bet * q.x : 0), i, on: RING[i], hit };
}
// ---- めくり札。1〜13。つぎの札が 大きいか小さいか（同じ数は 出ない）。当たるたびに 倍になっていき、いつでも おりられる
export const STEPS = 5, odds = (c, up) => (up ? 13 - c : c - 1) / 12, rate = (c, up) => { const p = odds(c, up); return p <= 0 ? 0 : Math.max(1, Math.floor(97 / p) / 100); };
export function deal(s, bet, rnd = Math.random) { if (!pay(s, bet)) return null; return (book(s).hand = { bet, c: 3 + Math.floor(rnd() * 9), k: 1, n: 0 }); }
export function guess(s, up, rnd = Math.random) {
  const b = book(s), h = b.hand; if (!h || !rate(h.c, up)) return null; let c = 1 + Math.floor(rnd() * 12); if (c >= h.c) c++;
  const was = h.c; if (up ? c < was : c > was) { b.hand = null; return { ...close(s, h.bet, 0), c, was, hit: false, over: true }; }
  h.k = Math.round(h.k * rate(was, up) * 100) / 100; h.c = c; h.n++; if (h.n >= STEPS) return { ...stop(s), c, was, hit: true, over: true }; return { c, was, hit: true, over: false, win: worth(h) };
}
export const worth = (h) => Math.floor(h.bet * h.k + 1e-6);
export function stop(s) { const b = book(s), h = b.hand; if (!h || !h.n) return null; b.hand = null; return close(s, h.bet, worth(h)); }

// ---- 景品。once=ひとつだけ
export const PRIZES = [{ id: 'menkake', price: 80 }, { id: 'kanzashi', price: 300, once: true }, { id: 'bakasuzu', price: 360, once: true }, { id: 'yoibaori', price: 360, once: true }, { id: 'kizu', price: 2 }, { id: 'ringo', price: 2 }];
export function stock(s, q) { const b = book(s); if (q.once && b.got.includes(q.id)) return 'こうかんずみ'; if (q.id === 'menkake' && (done(s) || count(s, 'menkake') >= PIECES)) return 'そろった'; return count(s, q.id) >= 99 ? 'いっぱい' : ''; }
export function trade(s, id) {
  const q = PRIZES.find((o) => o.id === id), b = book(s); if (!q || stock(s, q)) return { ok: false, msg: 'もう こうかんできません。' }; if (b.chip < q.price) return { ok: false, msg: '宵ふだが 足りません。' };
  b.chip -= q.price; add(s, id); if (q.once) b.got.push(id); return { ok: true, msg: `「${ITEMS[id].name}」を うけとった！` };
}
export const canCall = (s) => !done(s) && count(s, 'menkake') >= PIECES;
export function call(s) { if (!canCall(s)) return { ok: false, msg: `かけらが ${PIECES}つ いります。` }; add(s, 'menkake', -PIECES); join(s, 'kakegane', 20); return { ok: true, id: 'kakegane' }; }
