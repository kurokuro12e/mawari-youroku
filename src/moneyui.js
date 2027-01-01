// お金を使う画面: 店・鍵みがき・普請・家具。押されたことだけ main.js へ伝える
import { art, btn, closeSheet, el, sheet } from './ui.js';
import { sfx } from './audio.js';
import { ITEM_ART } from './foods.js';
import { ITEMS, KEYS } from './data.js';
import { keySvg } from './keys.js';
import { count, kindsOf, stats, unitOf } from './rules.js';
import * as M from './money.js';

const head = (title, s, close, label) => { const h = el('div', 'head'), g = el('span', 'gold'); g.append(el('b', '', String(s.gold)), 'G'); h.append(el('h2', '', title), g, btn(label, () => { sfx('back'); close(); })); return h; };
const open = (f) => new Promise((r) => f(r)).then(closeSheet);
const tag = (t, c = '') => el('i', `mtag ${c}`, t);

// 店。装備は、いまつけている物との ちがいが見える。食べものと薬は まとめ買いもできる
export const shop = (s, id, onBuy) => open((close) => {
  const q = M.SHOPS[id]; let times = 1;
  const draw = (top = 0) => {
    const l = el('div', 'list'), sum = stats(s), many = el('div', 'mseg pmany'); many.style.setProperty('--n', 3);
    for (const n of [1, 5, 10]) { const b = btn(`${n}こずつ`, () => { sfx('turn', 1); times = n; draw(l.scrollTop); }, n === times ? 'on' : ''); b.setAttribute('aria-pressed', n === times); many.append(b); }
    for (const k of M.stock(s, id)) {
      const it = ITEMS[k], gear = M.isGear(k), own = gear && count(s, k) > 0, n = gear ? 1 : times, one = M.priceOf(s, id, k), cost = one * n, b = btn(own ? 'もっている' : `${cost}G`, () => { onBuy(k, n); draw(l.scrollTop); }), r = el('div', 'row pic'), t = el('div', '', it.name); b.disabled = own || s.gold < cost; b.setAttribute('aria-label', `${it.name}を${n > 1 ? `${n}こ ` : ''}${cost}Gで買う`);
      if (!gear) t.append(el('em', '', `所持 ${count(s, k)}`)); if (one < it.price) t.append(tag('2割引き', 'cheap')); t.append(el('small', '', it.text));
      if (gear && !own) { const was = ITEMS[s.equip[it.kind]] || {}, w = el('small', 'pdiff'); for (const [v, name] of [['atk', 'こうげき'], ['def', 'しゅび']]) { const a = sum[v], z = a - (was[v] || 0) + (it[v] || 0); if (a !== z) w.append(el('span', z > a ? 'up' : 'down', `${name} ${a}→${z}`)); } if (w.childNodes.length) t.append(w); }
      r.innerHTML = `<span class="ipic">${ITEM_ART[k] || ''}</span>`; r.append(t, b); l.append(r);
    }
    const note = id === 'market' ? [el('p', 'pnote', '2割引きの3品は、朝になると かわる。')] : []; sheet(head(q.name, s, close, q.bye), ...note, many, l); l.scrollTop = top;
  }; draw();
});

// 鍵みがき。上に えらんだ鍵、下に 持っている鍵
export const polish = (s, act) => open((close) => {
  const have = kindsOf(s).filter((k) => KEYS[k]).sort((a, b) => s.party.order.some((o) => o?.split('~')[0] === b) - s.party.order.some((o) => o?.split('~')[0] === a)); let now = have[0];
  const stars = (n) => { const w = el('span', 'pstars'); for (let i = 0; i < M.POLISH.length; i++) w.append(el('i', i < n ? 'on' : '')); w.setAttribute('aria-label', `${n}段`); return w; };
  const draw = (top = 0, done) => {
    const n = M.shineOf(s, now), c = el('div', `mkey pkey${done ? ' done' : ''}`), r = el('span', 'mring'), t = el('div', 'mtext'), g = el('div', 'mgrid mkeys'), full = n >= M.POLISH.length, cost = M.POLISH[n]; c.style.setProperty('--key', KEYS[now].color); r.innerHTML = keySvg(now);
    t.append(el('small', '', M.SHINES[n]), el('h3', '', KEYS[now].name), stars(n), el('p', '', full ? `${unitOf(s, now).name}の力が ${n * 2}%ふえている。もう、ぴかぴかだ。` : `${unitOf(s, now).name}の 体力・こうげき・しゅび +${n * 2}% → +${n * 2 + 2}%`)); c.append(r, t); for (let i = 0; i < 1 + n; i++) c.append(el('i', 'mspark'));
    const b = btn(full ? 'これいじょうは みがけない' : `みがく　${cost}G`, () => { const ok = act(now); draw(g.scrollTop, ok); }, 'mgo'); b.disabled = full || s.gold < cost;
    for (const k of have) { const o = btn('', () => { sfx('door', 1); now = k; draw(g.scrollTop); }, `mhook${k === now ? ' on' : ''}`); o.innerHTML = keySvg(k); o.style.setProperty('--key', KEYS[k].color); o.append(el('span', '', unitOf(s, k).name), stars(M.shineOf(s, k))); o.dataset.id = k; o.setAttribute('aria-pressed', k === now); o.setAttribute('aria-label', `${KEYS[k].name}（${unitOf(s, k).name}）`); g.append(o); }
    sheet(head('テツの鍵みがき', s, close, 'もどる'), c, b, g); g.scrollTop = top;
  }; draw();
});

// 絵つきの大きな札。普請と家具
function cards(title, s, label, list, note, close, act) {
  const draw = (top = 0) => {
    const l = el('div', 'list pcards'); for (const q of list()) {
      const c = el('div', `pcard${q.done ? ' done' : ''}${q.lock ? ' lock' : ''}`), p = el('span', 'ppic'), t = el('div', 'ptext'), im = el('img'); im.src = art.faces[q.pic] || ''; im.alt = ''; p.append(im); t.append(el('b', '', q.name), el('small', '', q.lock ? `${q.text}` : q.text));
      const b = btn(q.done || (q.lock ? 'まだ' : q.price ? `${q.price}G` : 'えらぶ'), () => { const r = act(q.id); if (r === 'close') close(q.id); else draw(l.scrollTop); }); b.disabled = !!q.done || !!q.lock || s.gold < q.price; b.setAttribute('aria-label', `${q.name} ${b.textContent}`); c.append(p, t, b); l.append(c);
    } sheet(head(title, s, () => close(null), label), ...(note ? [el('p', 'pnote', note)] : []), l); l.scrollTop = top;
  }; draw();
}
export const works = (s, act) => { let got = null; return open((close) => cards('みなみ通りの普請', s, 'もどる', () => M.WORKS.map((w) => ({ ...w, pic: `tw-${w.id}`, done: M.built(s, w.id) ? 'できた！' : '', lock: M.locked(s, w) })), '', (id) => { got = id; close(); }, act)).then(() => got); };
export const furniture = (s, act) => open((close) => { const m = () => M.mineOf(s); cards('家具と もようがえ', s, 'もどる', () => [...M.FURN.map((f) => ({ ...f, pic: f.part.replace('_', '-'), done: m().got.includes(f.id) ? 'かざった' : '' })), ...M.ROOMS.map((r) => ({ id: r.id, name: r.name, price: m().got.includes(r.id) ? 0 : r.price, pic: r.id.replace('_', '-'), text: '家の かべと ゆか、じゅうたんの色をかえる。買った色は、いつでも えらべる。', done: m().room === r.id ? 'いまの色' : '' }))], '', () => close(), act); });
// 曲えらび
export const songs = (s, list, now, pick) => open((close) => { const draw = () => { const l = el('div', 'list'); for (const [id, name] of list) { const r = el('div', `row${id === now() ? ' on' : ''}`), b = btn(id === now() ? 'かけている' : 'かける', () => { pick(id); draw(); }); b.disabled = id === now(); r.append(el('div', '', name), b); l.append(r); } const h = el('div', 'head'); h.append(el('h2', '', '花のちくおんき'), btn('もどる', () => { sfx('back'); close(); })); sheet(h, l); }; draw(); });
