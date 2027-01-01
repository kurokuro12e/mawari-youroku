// 宵あかり島の、遊びと景品の決まり（画面を持たず、テストからも使う）
// 宵ふだは、ゲームの中のゴールドでだけ買える。ゴールドには もどせない。当たりやすさは、ぜんぶ画面に書く
import { ITEMS } from './data.js';
import { add, count, join } from './rules.js';
export * from './yoi.js';

// ---- 宵ふだ
export const RATE = 10, PACKS = [10, 50, 100, 300], BETS = [5, 10, 30], MAX = 9999, PIECES = 5, PITY = 150, HELLO = 30;
const num = (v) => (Number.isFinite(v) && v > 0 ? Math.floor(v) : 0), bag = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
// 遊びの帳面。こわれた数や、前の版に なかった項目は、ここで ととのえる
export function book(s) {
  const b = (s.casino ??= {}); for (const k of ['chip', 'miss', 'plays']) b[k] = num(b[k]); b.chip = Math.min(MAX, b.chip); if (!Array.isArray(b.got)) b.got = [];
  b.mark = bag(b.mark); for (const k of Object.keys(MARKS)) b.mark[k] = Math.min(3, num(b.mark[k])); b.tally = bag(b.tally); b.lamp = LAMPS[b.lamp] ? b.lamp : 'shu';
  if (b.hand && !(BETS.includes(b.hand.bet) && b.hand.c >= 1 && b.hand.c <= 13 && b.hand.k >= 1)) b.hand = null; if (b.hold && !BETS.includes(b.hold.bet)) b.hold = null; return b;
}
// はじめて来た人への 贈りもの。1度だけ
export function welcome(s) { const b = book(s); if (b.hello) return 0; b.hello = true; b.chip = Math.min(MAX, b.chip + HELLO); return HELLO; }
export function buyChips(s, n) {
  const b = book(s); if (!PACKS.includes(n)) return { ok: false, msg: 'その数では 売っていません。' }; if (s.gold < n * RATE) return { ok: false, msg: 'ゴールドが 足りません。' }; if (b.chip + n > MAX) return { ok: false, msg: 'これ以上は 持てません。' };
  s.gold -= n * RATE; b.chip += n; return { ok: true, msg: `宵ふだを ${n}枚 買いました。` };
}
const pay = (s, bet) => { const b = book(s); if (!BETS.includes(bet) || b.chip < bet) return false; b.chip -= bet; b.plays++; return true; };
const done = (s) => s.party.hp.kakegane !== undefined;
// はずれた枚数は「なぐさめ帳」にたまる。いっぱいになると、かけらが1つ もらえる
function close(s, bet, win) {
  const b = book(s), r = { win, bet, gift: null, marks: [] }; b.chip = Math.min(MAX, b.chip + win);
  if (!win) { b.miss += bet; if (b.miss >= PITY) { b.miss -= PITY; r.gift = gift(s); } } return r;
}
function gift(s) { const id = done(s) || count(s, 'menkake') >= PIECES ? 'ringo' : 'menkake'; add(s, id, id === 'ringo' ? 3 : 1); return id; }

// ---- 遊びの印。遊びごとに3つ。1つめと2つめは 宵ふだ、3つめは 面のかけら。ぜんぶ そろうと、島の大提灯に 灯がともる
const kinds = (o, l) => l.filter((k) => bag(o)[k]).length;
export const MARKS = {
  slot: [['絵を 1回 そろえる', (y) => kinds(y.slot, ALL) >= 1], ['2しゅるいの絵を そろえる', (y) => kinds(y.slot, ALL) >= 2], ['3しゅるいの絵を そろえる', (y) => kinds(y.slot, ALL) >= 3]],
  wheel: [['とまる所を 1回 当てる', (y) => kinds(y.wheel, FOUR.concat('kin')) >= 1], ['四季のうち 2つを 当てる', (y) => kinds(y.wheel, FOUR) >= 2], ['四季を ぜんぶ 当てる', (y) => kinds(y.wheel, FOUR) >= 4]],
  cards: [['2回 つづけて 当てる', (y) => y.cards >= 2], ['3回 つづけて 当てる', (y) => y.cards >= 3], ['5回 つづけて しめくくる', (y) => y.cards >= 5]],
  race: [['1着の子を 1回 当てる', (y) => y.race >= 1], ['1着の子を 3回 当てる', (y) => y.race >= 3], ['×5より上の子で 1着を 当てる', (y) => y.dark >= 1]],
  pond: [['1回で 6点 とる', (y) => y.pond >= 6], ['1回で 13点 とる', (y) => y.pond >= 13], ['1回で 20点 とる', (y) => y.pond >= 20]],
};
const ALL = ['kagi', 'men', 'tsuki', 'hana', 'suzu'], FOUR = ['haru', 'natsu', 'aki', 'fuyu']; export const MARKPAY = [10, 20];
export const marks = (s) => Object.values(book(s).mark).reduce((a, n) => a + n, 0), ALLMARKS = 15;
function stamp(s, id, f) {
  const b = book(s), got = []; f(b.tally); while (b.mark[id] < 3 && MARKS[id][b.mark[id]][1](b.tally)) { const n = b.mark[id]++; if (n < 2) { b.chip = Math.min(MAX, b.chip + MARKPAY[n]); got.push({ id, n, chip: MARKPAY[n] }); } else got.push({ id, n, chip: 0, gift: gift(s) }); }
  if (got.length && marks(s) >= ALLMARKS && !b.lit) { b.lit = true; add(s, 'yoiaruji'); got.push({ id, n: 3, chip: 0, gift: 'yoiaruji', all: true }); } return got;
}
// ---- きょうの おみくじ。1日1回、ただで引ける。朝になると また引ける
export const LUCK = [{ id: 'dai', name: '大吉', w: 1, chip: 30 }, { id: 'chu', name: '中吉', w: 3, chip: 15 }, { id: 'sho', name: '小吉', w: 6, chip: 8 }, { id: 'sue', name: '末吉', w: 10, chip: 5 }];
export function lucky(s, rnd = Math.random) { const b = book(s); if (b.luck) return null; let n = Math.floor(rnd() * 20), q = LUCK.find((o) => (n -= o.w) < 0); b.luck = true; b.chip = Math.min(MAX, b.chip + q.chip); return q; }
export const dawn = (s) => { if (s.casino) book(s).luck = false; };

// ---- 鍵そろえ。w=200回のうち何回か x=何倍
export const SLOT = [{ id: 'kagi', name: '金の鍵', w: 1, x: 40 }, { id: 'men', name: 'きつね面', w: 3, x: 12 }, { id: 'tsuki', name: '月', w: 8, x: 5 }, { id: 'hana', name: '花', w: 20, x: 2 }, { id: 'suzu', name: '鈴', w: 34, x: 1 }], OF = 200;
export function spin(s, bet, rnd = Math.random) {
  if (!pay(s, bet)) return null; let n = Math.floor(rnd() * OF), hit = null; for (const q of SLOT) { if (n < q.w) { hit = q; break; } n -= q.w; }
  let reel; if (hit) reel = [hit.id, hit.id, hit.id]; else { const k = SLOT.map((q) => q.id); reel = [0, 1, 2].map(() => k[Math.floor(rnd() * 5)]); if (reel[0] === reel[1] && reel[1] === reel[2]) reel[2] = k[(k.indexOf(reel[2]) + 1 + Math.floor(rnd() * 4)) % 5]; }
  const r = close(s, bet, hit ? bet * hit.x : 0); if (hit?.id === 'kagi') r.gift = gift(s); if (hit) r.marks = stamp(s, 'slot', (y) => { y.slot = { ...bag(y.slot), [hit.id]: 1 }; }); return { ...r, reel, hit };
}
// ---- 四季ぐるま。17のます: 四季が4つずつと、金が1つ
export const SEASONS = [{ id: 'haru', name: '春', c: '#f58fb8', x: 4 }, { id: 'natsu', name: '夏', c: '#3fae5a', x: 4 }, { id: 'aki', name: '秋', c: '#ea7a2a', x: 4 }, { id: 'fuyu', name: '冬', c: '#58a8ec', x: 4 }, { id: 'kin', name: '金', c: '#f7c12e', x: 16 }];
export const RING = [...Array(16)].map((_, i) => SEASONS[i % 4].id).concat('kin');
export function turn(s, bet, on, rnd = Math.random) {
  const q = SEASONS.find((o) => o.id === on); if (!q || !pay(s, bet)) return null; const i = Math.floor(rnd() * RING.length), hit = RING[i] === on, r = close(s, bet, hit ? bet * q.x : 0); if (hit) r.marks = stamp(s, 'wheel', (y) => { y.wheel = { ...bag(y.wheel), [on]: 1 }; }); return { ...r, i, on: RING[i], hit };
}
// ---- めくり札。1〜13。つぎの札が 大きいか小さいか（同じ数は 出ない）。当たるたびに 倍になっていき、いつでも おりられる
export const STEPS = 5, odds = (c, up) => (up ? 13 - c : c - 1) / 12, rate = (c, up) => { const p = odds(c, up); return p <= 0 ? 0 : Math.max(1, Math.floor(97 / p) / 100); };
export function deal(s, bet, rnd = Math.random) { if (book(s).hand || !pay(s, bet)) return null; return (book(s).hand = { bet, c: 3 + Math.floor(rnd() * 9), k: 1, n: 0 }); }
export function guess(s, up, rnd = Math.random) {
  const b = book(s), h = b.hand; if (!h || !rate(h.c, up)) return null; let c = 1 + Math.floor(rnd() * 12); if (c >= h.c) c++;
  const was = h.c; if (up ? c < was : c > was) { b.hand = null; return { ...close(s, h.bet, 0), c, was, hit: false, over: true }; }
  h.k = Math.round(h.k * rate(was, up) * 100) / 100; h.c = c; h.n++; const marks = stamp(s, 'cards', (y) => { y.cards = Math.max(num(y.cards), h.n); }); if (h.n >= STEPS) return { ...stop(s), c, was, hit: true, over: true, marks }; return { c, was, hit: true, over: false, win: worth(h), marks };
}
export const worth = (h) => Math.floor(h.bet * h.k + 1e-6);
export function stop(s) { const b = book(s), h = b.hand; if (!h || !h.n) return null; b.hand = null; return close(s, h.bet, worth(h)); }

// ---- 妖かけっこ。5匹が走る。だれが調子がよいかは、毎回かわる。w=100回のうち 1着になる回数 x=何倍
export const FORM = [{ w: 36, x: 2.6 }, { w: 26, x: 3.6 }, { w: 18, x: 5.2 }, { w: 12, x: 7.8 }, { w: 8, x: 11.8 }], RUNNERS = ['kakiguma', 'denchi', 'dongurin', 'kozenigani', 'kazekomori'];
const mix = (l, rnd) => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// つぎの組。走りおわるまで かわらない（とじても 引きなおせない）
export function lineup(s, rnd = Math.random) { const b = book(s); if (!Array.isArray(b.line) || b.line.length !== 5 || [...b.line].sort().join() !== '0,1,2,3,4') b.line = mix([0, 1, 2, 3, 4], rnd); return RUNNERS.map((id, i) => ({ id, ...FORM[b.line[i]], rank: b.line[i] })); }
export function race(s, bet, on, rnd = Math.random) {
  const l = lineup(s, rnd), q = l[on]; if (!q || !pay(s, bet)) return null; const left = l.map((_, i) => i), order = [];
  while (left.length) { let n = rnd() * left.reduce((a, i) => a + l[i].w, 0), k = left.findIndex((i) => (n -= l[i].w) < 0); if (k < 0) k = left.length - 1; order.push(left.splice(k, 1)[0]); }
  const hit = order[0] === on, r = close(s, bet, hit ? Math.floor(bet * q.x + 1e-6) : 0); book(s).line = null; if (hit) r.marks = stamp(s, 'race', (y) => { y.race = num(y.race) + 1; if (q.x > 5) y.dark = 1; }); return { ...r, order, hit, line: l };
}
// ---- 鬼火すくい。紙の網で、水にうつる鬼火をすくう。うでで きまる遊び。点に おうじて もらえる
export const POND = { w: 320, h: 330, r: 34, time: 25, rest: 0.34, wet: 8 }, FIRES = { ao: { p: 1, v: 36, wear: 4, n: 9 }, aka: { p: 2, v: 78, wear: 6, n: 4 }, kin: { p: 5, v: 130, wear: 9, n: 1 } };
export const CATCH = [{ p: 25, x: 3 }, { p: 21, x: 2 }, { p: 17, x: 1.4 }, { p: 14, x: 1 }, { p: 9, x: 0.4 }], prizeOf = (p) => CATCH.find((q) => p >= q.p)?.x || 0;
export class Pond {
  constructor(rnd = Math.random) { this.rnd = rnd; this.t = 0; this.paper = 100; this.pts = 0; this.got = { ao: 0, aka: 0, kin: 0 }; this.cool = 0; this.over = false; this.fires = []; for (const k of ['ao', 'aka']) for (let i = 0; i < FIRES[k].n; i++) this.add(k, true); this.next = 5 + rnd() * 4; }
  add(k, first) { const r = this.rnd, a = r() * 6.283; let x = 30 + r() * (POND.w - 60), y = 30 + r() * (POND.h - 60); if (!first) { const e = Math.floor(r() * 4); if (e === 0) x = -16; else if (e === 1) x = POND.w + 16; else if (e === 2) y = -16; else y = POND.h + 16; } this.fires.push({ k, x, y, a: first ? a : Math.atan2(POND.h / 2 - y, POND.w / 2 - x) + (r() - 0.5), q: r() * 6, life: k === 'kin' ? 5.5 : Infinity }); }
  step(dt) {
    if (this.over) return; this.t += dt; this.cool = Math.max(0, this.cool - dt); if ((this.next -= dt) < 0) { this.add('kin'); this.next = 7 + this.rnd() * 4; }
    for (const f of this.fires) { f.q += dt; f.life -= dt; f.a += Math.sin(f.q * 1.7) * dt * 1.5; const v = FIRES[f.k].v * (1 + 0.25 * Math.sin(f.q * 2.3)); f.x += Math.cos(f.a) * v * dt; f.y += Math.sin(f.a) * v * dt; if (f.life > 0) { if (f.x < 16 && Math.cos(f.a) < 0 || f.x > POND.w - 16 && Math.cos(f.a) > 0) f.a = Math.PI - f.a; if (f.y < 16 && Math.sin(f.a) < 0 || f.y > POND.h - 16 && Math.sin(f.a) > 0) f.a = -f.a; } }
    this.fires = this.fires.filter((f) => f.life > -1.5 && (f.life > 0 || f.x > -30 && f.x < POND.w + 30 && f.y > -30 && f.y < POND.h + 30)); if (this.t >= POND.time) this.over = true;
  }
  // 網をおろす。とれた鬼火を返す。まとめてすくうほど とくだが、重いほど紙が いたむ
  dip(x, y) {
    if (this.over || this.cool > 0) return null; this.cool = POND.rest; const c = this.fires.filter((f) => Math.hypot(f.x - x, f.y - y) < POND.r); this.paper -= POND.wet; for (const f of c) { this.paper -= FIRES[f.k].wear; this.pts += FIRES[f.k].p; this.got[f.k]++; if (f.k !== 'kin') this.add(f.k); } this.fires = this.fires.filter((f) => !c.includes(f));
    for (const f of this.fires) { const d = Math.hypot(f.x - x, f.y - y); if (d < POND.r * 2) f.a = Math.atan2(f.y - y, f.x - x); } if (this.paper <= 0) { this.paper = 0; this.over = true; } return c;
  }
}
// はらった分は hold に入る。とちゅうで とじたり 落ちたりしたら、そのまま返す
export function wade(s, bet) { refund(s); if (!pay(s, bet)) return false; book(s).hold = { bet }; return true; }
export function refund(s) { const b = book(s), h = b.hold; if (!h) return 0; b.hold = null; b.chip = Math.min(MAX, b.chip + h.bet); b.plays = Math.max(0, b.plays - 1); return h.bet; }
export function haul(s, pts) { const b = book(s), h = b.hold; if (!h) return null; b.hold = null; const p = Math.min(99, num(pts)), x = prizeOf(p), r = close(s, h.bet, Math.floor(h.bet * x + 1e-6)); r.marks = stamp(s, 'pond', (y) => { y.pond = Math.max(num(y.pond), p); }); return { ...r, pts: p, x }; }

// ---- 景品。once=ひとつだけ。lamp=島の灯りの色 fire=花火
export const LAMPS = { shu: { name: '朱', c: 0xffb85c, h: 0xff9a3a }, ai: { name: '藍', c: 0x8fc4ff, h: 0x4a86ff }, momo: { name: '桃', c: 0xffb0d4, h: 0xff5aa0 }, wakaba: { name: '若葉', c: 0xc4f08a, h: 0x6ad04a } };
export const PRIZES = [{ id: 'menkake', price: 80, g: '限定' }, { id: 'kanzashi', price: 300, once: true, g: 'そうび' }, { id: 'bakasuzu', price: 360, once: true, g: 'そうび' }, { id: 'yoibaori', price: 360, once: true, g: 'そうび' },
  { id: 'hanabi', price: 5, g: '島', fire: true, name: '打ち上げ花火', text: 'その場で、島の夜空に 花火が上がる。なんどでも。' }, ...['ai', 'momo', 'wakaba'].map((k) => ({ id: `lamp-${k}`, price: 40, g: '島', once: true, lamp: k, name: `${LAMPS[k].name}色の灯り`, text: `島の ちょうちんを ${LAMPS[k].name}色に かえられる。いつでも もどせる。` })),
  { id: 'kizu', price: 2, g: '道具' }, { id: 'dango', price: 1, g: '道具' }, { id: 'imo', price: 2, g: '道具' }, { id: 'niboshi', price: 2, g: '道具' }, { id: 'ringo', price: 2, g: '道具' }];
export const infoOf = (q) => ({ name: q.name || ITEMS[q.id].name, text: q.text || ITEMS[q.id].text });
export function stock(s, q) { const b = book(s); if (q.once && b.got.includes(q.id)) return 'こうかんずみ'; if (q.lamp || q.fire) return ''; if (q.id === 'menkake' && (done(s) || count(s, 'menkake') >= PIECES)) return 'そろった'; return count(s, q.id) >= 99 ? 'いっぱい' : ''; }
export function trade(s, id) {
  const q = PRIZES.find((o) => o.id === id), b = book(s); if (!q || stock(s, q)) return { ok: false, msg: 'もう こうかんできません。' }; if (b.chip < q.price) return { ok: false, msg: '宵ふだが 足りません。' };
  b.chip -= q.price; if (q.once) b.got.push(id); if (q.lamp) b.lamp = q.lamp; else if (!q.fire) add(s, id); return { ok: true, fire: !!q.fire, lamp: !!q.lamp, msg: q.fire ? '花火を たのんだ！' : q.lamp ? `島の灯りが ${LAMPS[q.lamp].name}色に なった！` : `「${ITEMS[id].name}」を うけとった！` };
}
export const lampsOf = (s) => ['shu', ...Object.keys(LAMPS).filter((k) => book(s).got.includes(`lamp-${k}`))];
export function setLamp(s, k) { if (!lampsOf(s).includes(k)) return false; book(s).lamp = k; return true; }
export const canCall = (s) => !done(s) && count(s, 'menkake') >= PIECES;
export function call(s) { if (!canCall(s)) return { ok: false, msg: `かけらが ${PIECES}つ いります。` }; add(s, 'menkake', -PIECES); join(s, 'kakegane', 20); return { ok: true, id: 'kakegane' }; }
