// メニューの各ページ（もちもの・かぎ・やくそく・ちず・せってい）。隊編成と仲間の一覧は team.js。ゲームの状態は変えず、押されたことを act で伝える
import { RANKS, crest, nextOf, rankOf, tasks } from './rank.js';
import { markRow, markSvg } from './marks.js';
import { FOOD_ART, ITEM_ART } from './foods.js';
import { whom } from './whom.js';
import * as St from './story.js';
import * as Side from './side.js';
import { active, finished, progress } from './requests.js';
import { ITEMS, KEYS, LIKES, QUEST, SLOTS, isFood, legendOf } from './data.js';
import { keySvg } from './keys.js';
import { POLISH, shineOf } from './money.js';
import { bodies, formOf, keysOf, kindsOf, lvOf, stats, unitOf, unitStats } from './rules.js';
import { faceKey } from './youkai.js';
import { sfx } from './audio.js';
import { art, btn, el, nameSheet, playTime } from './ui.js';
import { keyOf, mainGoal } from './pins.js';
import { missionCard } from './warpui.js';

const O = 'stroke="#2a1626" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"', svg = (s) => `<svg viewBox="0 0 24 24" aria-hidden="true">${s}</svg>`;
// ページの絵。どれも24×24に、ふちどりと1〜2色で
const ICONS = {
  へんせい: svg(`<circle cx="12" cy="12" r="8" fill="none" stroke="#2a1626" stroke-width="5"/><circle cx="12" cy="12" r="8" fill="none" stroke="#fff" stroke-width="1.800"/>${[0, 1, 2, 3, 4, 5].map((k) => `<circle cx="${12 + 8 * Math.sin(k * 1.0472)}" cy="${12 - 8 * Math.cos(k * 1.0472)}" r="2.700" fill="${k % 2 ? '#fff6e0' : '#e2573f'}" ${O}/>`).join('')}`),
  いちらん: svg(`<path d="M4 11 3 3l6 3.500h6L21 3l-1 8c1 6-3 10-8 10s-9-4-8-10z" fill="#ff8a4a" ${O}/><path d="M8.500 12v1.500M15.500 12v1.500M10 17q2 1.600 4 0" fill="none" ${O}/>`),
  かぎ: svg(`<path d="M10.500 12.500 20 3l2 2-2 2 1.500 2-2.500 2.500-2-1.500-4 4" fill="#ffd34d" ${O}/><circle cx="8" cy="15.500" r="5.500" fill="#ffd34d" ${O}/><circle cx="8" cy="15.500" r="1.900" fill="#2a1626"/>`),
  もちもの: svg(`<path d="M8 8C3 11 2 21 6 21.500h12C22 21 21 11 16 8z" fill="#5fc98a" ${O}/><path d="M7.500 3.500Q12 6 16.500 3.500L15.500 8h-7z" fill="#b8f0c8" ${O}/><path d="M8 8.500h8" stroke="#e2573f" stroke-width="3" stroke-linecap="round"/>`),
  やくそく: svg(`<path d="M5 3h12a2 2 0 0 1 2 2v14a2 2 0 0 0 2 2H8a3 3 0 0 1-3-3z" fill="#fff6e0" ${O}/><path d="M9 8h6M9 12h6" fill="none" ${O}/><path d="M12 19.500c-3-2-4-3-4-4.300 0-1.800 2.700-2 4-.300 1.300-1.700 4-1.500 4 .300 0 1.300-1 2.300-4 4.300z" fill="#e2573f" stroke="none"/>`),
  ちず: svg(`<path d="M2 5l6.500-2 7 2.500L22 3v16l-6.500 2.500-7-2.500L2 21z" fill="#8fdc8a" ${O}/><path d="M8.500 3v16M15.500 5.500v16" fill="none" ${O}/><path d="M12 8.500l1 2 2.200.300-1.600 1.500.400 2.200-2-1-2 1 .400-2.200L8.800 10.800l2.200-.300z" fill="#e2573f"/>`),
  せってい: svg(`<path d="M10 2h4l.600 3 2.400 1.300 2.800-1 2 3.400-2.200 2.100v2.400l2.200 2.100-2 3.400-2.800-1L14.600 19l-.600 3h-4l-.600-3L7 17.700l-2.800 1-2-3.400 2.200-2.100v-2.400L2.200 8.700l2-3.400 2.800 1L9.400 5z" fill="#b9b4e6" ${O}/><circle cx="12" cy="12" r="3.200" fill="#fff6e0" ${O}/>`),
  とじる: svg(`<path d="M6 6l12 12M18 6 6 18" stroke="#2a1626" stroke-width="6.500" stroke-linecap="round"/><path d="M6 6l12 12M18 6 6 18" stroke="#e2573f" stroke-width="3" stroke-linecap="round"/>`),
};
export const TABS = ['へんせい', 'いちらん', 'かぎ', 'もちもの', 'やくそく', 'ちず', 'せってい'];
export function tabBar(now, go, close) {
  const t = el('div', 'mtab'), one = (n, f, c) => { const b = btn('', f, c); b.innerHTML = ICONS[n]; b.append(el('span', '', n)); return b; }; t.setAttribute('role', 'group');
  for (const n of TABS) { const b = one(n, () => go(n), n === now ? 'on' : ''); b.setAttribute('aria-pressed', n === now); t.append(b); }
  t.append(one('とじる', close, 'x')); return t;
}
const face = (s, id, c = 'mface') => { const f = el('span', c), im = el('img'); im.src = art.faces[faceKey(id, formOf(s, id))] || ''; im.alt = unitOf(s, id).name; f.style.setProperty('--key', KEYS[id].color); f.append(im); return f; };
function top(name, title, right) { const h = el('div', 'mhead'); h.innerHTML = ICONS[name]; h.append(el('h2', '', title)); if (right) h.append(right); return h; }
const pill = (t, v) => { const g = el('span', 'mpill', t); g.append(el('b', '', v)); return g; };
// 見出しの切りかえ。[名前, 数]
function seg(all, now, go) { const g = el('div', 'mseg'); g.style.setProperty('--n', all.length); for (const [n, k] of all) { const b = btn(n, () => { sfx('turn', 1); go(n); }, n === now ? 'on' : ''); if (k) b.append(el('i', '', String(k))); b.setAttribute('aria-pressed', n === now); g.append(b); } return g; }
const keep = (q, f) => { const y = document.querySelector(q)?.scrollTop || 0; f(); const e = document.querySelector(q); if (e) e.scrollTop = y; };

// ---- もちもの。上に品物のタイル、下に えらんだ品物のくわしい札
const KINDS = { ぜんぶ: () => true, くすり: (i) => i.kind === 'use', ごはん: (i, id) => isFood(id), かざり: (i) => i.kind in SLOTS, だいじ: (i) => i.kind === 'awake' || i.kind === 'piece' };
const num = (a, b) => { const r = el('span', 'mnum'); r.append(el('b', '', `+${a}`)); if (b !== undefined && b !== a) r.append('→', el('b', b > a ? 'up' : 'down', `+${b}`)); return r; };
export function itemPage(s, st, act, draw) {
  if (st.heal && s.items[st.heal] > 0) {                                // だれに使うか。隊の子が先。使ったあとも、つづけて ほかの子をえらべる
    const id = st.heal, it = ITEMS[id], all = keysOf(s), mine = s.party.order.filter(Boolean), list = [...mine, ...all.filter((k) => !mine.includes(k)).sort((a, b) => s.party.hp[a] - s.party.hp[b])].map((k) => { const { max } = unitStats(s, k), hp = s.party.hp[k] * max; return { key: k, face: art.faces[faceKey(k, formOf(s, k))], name: unitOf(s, k).name, hp, max, gain: Math.min(it.heal, max - hp), tag: s.party.hp[k] >= 1 ? 'まんたん' : '' }; });
    return [whom(list, { art: ITEM_ART[id] || FOOD_ART[id], title: `${it.name} ×${s.items[id]}`, sub: list.some((q) => !q.tag) ? 'だれに つかう？' : 'みんな元気', back: () => { st.heal = null; draw(); }, tap: (k) => { act('use', id, k); keep('.wgrid', draw); } })];
  } st.heal = null;
  const ids = Object.keys(ITEMS).filter((i) => s.items[i] > 0), of = (k) => ids.filter((i) => KINDS[k](ITEMS[i], i));
  st.kind ??= 'ぜんぶ'; const now = of(st.kind); if (!now.includes(st.item)) st.item = now[0] || null;
  const sum = stats(s), g = el('div', 'mgrid'), out = [top('もちもの', 'もちもの', pill('', `${s.gold}G`)), seg(Object.keys(KINDS).map((k) => [k, k === 'ぜんぶ' ? 0 : of(k).length]), st.kind, (k) => { st.kind = k; st.item = null; draw(true); })];
  if (st.kind === 'かざり') {                                         // 輪の3つの場所と、隊ぜんたいに効く力
    const r = el('div', 'mgear'); for (const [k, t] of Object.entries(SLOTS)) { const on = s.equip[k], d = el('div', on ? 'on' : ''), i = el('i'); if (on) i.innerHTML = ITEM_ART[on]; d.append(i, el('small', '', t), el('b', '', on ? ITEMS[on].name : 'なし')); r.append(d); }
    const f = el('p'); f.append('隊みんなに', pill('こうげき', `+${sum.atk}`), pill('しゅび', `+${sum.def}`)); r.append(f); out.push(r);
  }
  for (const id of now) {
    const it = ITEMS[id], b = btn('', () => { sfx('turn', 1); st.item = id; keep('.mgrid', draw); }, `mitem${id === st.item ? ' on' : ''}`); b.innerHTML = ITEM_ART[id] || ''; b.append(el('span', '', it.name.replace(/^(よもぎ|にぼし|ほくほく|特上|[^の]{2,}の)(?=..)/, '$1\u200b'))); b.dataset.id = id; b.setAttribute('aria-pressed', id === st.item);
    if (!(it.kind in SLOTS)) b.append(el('i', 'mcount', `×${s.items[id]}`)); else if (s.equip[it.kind] === id) b.append(el('i', 'mcount set', 'つけている')); g.append(b);
  }
  if (!now.length) g.append(el('p', 'mnone', { ぜんぶ: '何も持っていない。道具屋へ行ってみよう。', くすり: '薬は持っていない。道具屋のゴンゾが売っている。', ごはん: 'ごはんは持っていない。戦いであげると、妖と仲よくなりやすい。', かざり: '輪のかざりは、まだない。', だいじ: 'だいじな物は、まだない。' }[st.kind]));
  out.push(g); if (!st.item) return out;
  const id = st.item, it = ITEMS[id], d = el('div', 'mcard mitemcard'), p = el('span', 'mart'), t = el('div', 'mtext'); p.innerHTML = ITEM_ART[id] || ''; t.append(el('h3', '', it.name), el('p', '', it.text)); d.append(p, t);
  if (it.kind === 'use') {                                           // だれに使うかは、つぎの画面で 仲間の顔から えらぶ
    const hurt = keysOf(s).filter((k) => s.party.hp[k] < 1).length, go = btn(!hurt ? 'みんな元気' : it.all ? 'みんなに つかう' : 'だれに つかう？', () => { if (it.all) { act('use', id); keep('.mgrid', draw); return; } sfx('ok'); st.heal = id; draw(); }, 'mgo'); go.disabled = !hurt; d.append(go);
  }
  if (isFood(id)) { const like = Object.keys(LIKES).filter((k) => LIKES[k] === id), r = el('div', 'mlike'); r.append(el('small', '', 'だいこうぶつ')); for (const k of like) if (k in s.party.hp) r.append(face(s, k)); else r.append(el('span', 'mface none', '？')); d.append(r); }
  if (it.kind in SLOTS) { const on = s.equip[it.kind] === id, was = ITEMS[s.equip[it.kind]] || {}, r = el('div', 'mdiff'); for (const [k, n] of [['atk', 'こうげき'], ['def', 'しゅび']]) r.append(el('small', '', n), num(sum[k], on ? sum[k] : sum[k] - (was[k] || 0) + (it[k] || 0))); d.append(r, btn(on ? 'はずす' : 'つける', () => { act('equip', id); keep('.mgrid', draw); }, `mgo${on ? ' sub' : ''}`)); }
  if (it.kind === 'piece') { const r = el('div', 'mpieces'); for (let i = 0; i < 5; i++) r.append(el('i', i < s.items[id] ? 'on' : '')); r.append(el('b', '', `${Math.min(5, s.items[id])}／5`)); d.append(r); }
  if (it.kind === 'awake' && it.for in s.party.hp) { const r = el('div', 'mlike'); r.append(el('small', '', 'この子と つかう'), face(s, it.for)); d.append(r); }
  out.push(d); return out;
}

// みがいた段の しるし（鍵屋のテツに みがいてもらう）
const stars = (n) => { const w = el('span', 'pstars'); for (let i = 0; i < POLISH.length; i++) w.append(el('i', i < n ? 'on' : '')); w.setAttribute('aria-label', `みがき ${n}段`); return w; };
// ---- 鍵のコレクション。上に えらんだ鍵、下に鍵かけ
export function keyPage(s, st, act, draw) {
  const all = Object.keys(KEYS), have = kindsOf(s); if (!(st.key in KEYS)) st.key = have.includes(s.partner) ? s.partner : have[0] || all[0];
  const id = st.key, got = have.includes(id), k = KEYS[id], c = el('div', `mkey${got ? '' : ' none'}`), r = el('span', 'mring'), t = el('div', 'mtext'), bar = el('div', 'mbar'), u = el('u'); c.style.setProperty('--key', got ? k.color : '#6b67a8'); u.style.width = `${have.length / all.length * 100}%`; bar.append(u);
  r.innerHTML = keySvg(id, !got); t.append(el('small', '', `鍵 ${String(all.indexOf(id) + 1).padStart(2, '0')}`), el('h3', '', got ? k.name : 'まだ見ぬ鍵'), ...(got ? [stars(shineOf(s, id))] : []), el('p', '', got ? k.promise : legendOf(id)?.where?.[id] && id !== legendOf(id).id ? `${legendOf(id).where[id]}で、だれかが待っている。` : 'どこかの妖が、約束の相手を待っている。'));
  if (got) { const w = el('div', 'mwho'), n = el('b', '', unitOf(s, id).name); const us = bodies(s, id); if (us.length > 1) { w.classList.add('many'); for (const q of us.slice(0, 5)) { const d = el('span', 'mone'); d.append(face(s, q), el('small', '', `Lv ${lvOf(s, q)}`)); w.append(d); } if (us.length > 5) w.append(el('b', '', `＋${us.length - 5}`)); } else w.append(face(s, id), n, el('span', '', `Lv ${lvOf(s, id)}`)); t.append(w); } c.append(r, t); if (got) for (let i = 0; i < 6; i++) c.append(el('i', 'mspark'));
  const g = el('div', 'mgrid mkeys'); all.forEach((q, i) => { const on = have.includes(q), b = btn('', () => { sfx(on ? 'door' : 'turn', 1); st.key = q; keep('.mgrid', draw); }, `mhook${on ? '' : ' none'}${q === id ? ' on' : ''}`); b.innerHTML = keySvg(q, !on); b.style.setProperty('--key', on ? KEYS[q].color : '#6b67a8'); b.append(el('span', '', on ? unitOf(s, q).name : '？？？')); if (on && bodies(s, q).length > 1) b.append(el('em', 'mcount', `×${bodies(s, q).length}`)); b.dataset.id = q; b.setAttribute('aria-label', on ? `${KEYS[q].name}（${unitOf(s, q).name}）` : `まだ見ぬ鍵 ${i + 1}`); b.setAttribute('aria-pressed', q === id); g.append(b); });
  return [top('かぎ', '鍵のコレクション', pill('', `${have.length}／${all.length}`)), c, bar, g];
}

// ---- やくそく。いま・あらすじ・寄り道・たのみ
export function talePage(s, st, act, draw) {
  const side = s.partner && St.chapter(s) >= 2 ? Side.list(s) : [], ask = active(s), past = finished(s), l = el('div', 'list mlist'), n = St.chapter(s); st.part ??= 'いま';
  const out = [top('やくそく', 'やくそく'), seg([['いま'], ['ランク'], ['あらすじ'], ['寄り道', side.filter((t) => t.open && !t.done).length], ['たのみ', ask.length]], st.part, (k) => { st.part = k; draw(true); }), l];
  const pinb = (key) => { const on = keyOf(s) === key; return btn(on ? 'ピンを とめている' : '目的地に ピンを とめる', () => { sfx(on ? 'back' : 'orb'); act('pin', on ? 'main' : key); keep('.mlist', draw); }, `mpin${on ? ' on' : ''}`); }, favor = (r) => { const k = progress(s, r), d = el('div', `card favor${k >= r.n ? ' full' : ''}`, r.name), b = el('i'), u = el('u'); u.style.width = `${k / r.n * 100}%`; b.append(u); d.append(el('p', '', k >= r.n ? 'できた！ 頼んだ人に、知らせに行こう' : r.goal), b, el('b', '', `${k}／${r.n}`), pinb(`ask:${r.id}`)); return d; };
  const tale = (t) => { const d = el('div', `card side${t.open ? '' : ' shut'}${t.done ? ' end' : ''}`); d.append(el('small', '', t.group), el('b', '', t.open ? t.title : '？？？')); if (t.done) d.append(el('em', 'mstamp', 'おしまい'));
    if (t.open && t.n) { const m = el('div', 'mem'); for (const k of t.need) { const on = t.told.includes(k); m.append(on ? face(s, k) : el('span', 'mface none', '？')); } d.append(m, el('p', 'why', t.done ? t.sum : t.why)); } if (!t.done) { const g = el('p', 'mnext'); g.append(el('i', '', t.open ? 'つぎ' : 'まだ'), t.goal); d.append(g); if (t.open) d.append(pinb(`side:${t.id}`)); } return d; };
  if (st.part === 'いま') {
    const k = el('div', 'card tale'), p = el('div', 'mroad'); if (s.partner) { k.append(el('small', '', St.chapterName(n)), el('b', '', St.CHAPTERS[n - 1].title)); for (let i = 1; i <= 8; i++) { const on = i < n || St.over(s); p.append(el('i', on ? 'done' : i === n ? 'now' : '', on ? '' : i === 8 ? '★' : String(i))); } k.append(p); }
    const g = el('p', 'mnext'); g.append(el('i', '', 'もくてき'), mainGoal(s)); k.append(g, btn('地図で見る', () => act('tab', 'ちず'), 'mgo')); l.append(k);
    const all = act('missions'), mine = all.find((m) => m.key === keyOf(s)) || all[0]; if (all.length > 1) { l.append(el('div', 'sidehead', 'ミッション（ふれると ピンを とめる）')); for (const m of all) l.append(missionCard(m, m === mine, (q) => { sfx('orb'); act('pin', q.key); keep('.mlist', draw); })); }
    const q = s.quest.orbs, b = s.quest.nushi.step; if (q.step === 1) { const c = el('div', 'card', QUEST.name); c.append(el('p', '', '大風で飛ばされた赤い玉を三つ集めて、長老にとどける。')); const r = el('div', 'morbs'); for (const o of QUEST.orbs) r.append(el('span', q.got.includes(o.id) ? 'on' : '', o.where)); c.append(r); l.append(c); }
    if (b === 1) { const d = el('div', 'card', '大風のヌシをしずめる'); d.append(el('p', '', '北の「六灯の塔」の頂上にいる。灯りを六つともして、とびらをひらく。風を吸いこんだら、わざでしぼませる。')); l.append(d); }
  } else if (st.part === 'ランク') {
    const r = rankOf(s), x = nextOf(s), d = el('div', 'card rkcard'), p = el('span', 'rkart'), t = el('div'); d.style.setProperty('--rc', r.col[1]); p.innerHTML = crest(r, true); const road = el('div', 'rkroad'); for (const q of RANKS) road.append(el('i', q.n < r.n ? 'done' : q.n === r.n ? 'now' : '')); t.append(el('small', '', 'カギマスターランク'), el('b', '', r.name), road); d.append(p, t); l.append(d);
    if (x) { const c = el('div', 'card rknext'); c.append(el('small', '', `つぎのランク「${x.name}」の課題`)); for (const q of tasks(s)) { const e = el('div', q.ok ? 'ok' : ''), b = el('i'), u = el('u'); u.style.width = `${q.v / q.n * 100}%`; b.append(u); e.append(el('span', '', q.text), b, el('b', '', q.ok ? 'できた！' : `${q.v}／${q.n}`)); c.append(e); } const g = el('p', 'rkperk'); g.append(el('i', '', 'ごほうび'), x.perk.t); c.append(g); l.append(c); } else l.append(el('p', 'mnone', '王とおなじ、いちばん上のランクだ。'));
    if (r.n > 1) { const c = el('div', 'card rkhave', 'いま はたらいている力'), g = el('div'); for (const q of RANKS.slice(1, r.n).reverse()) { const e = el('p'); e.innerHTML = crest(q); e.append(q.perk.t); g.append(e); } c.append(g); l.append(c); }
    { const c = el('div', 'card rkmarks'), g = el('div'); c.append(el('small', '', '輪守の しるし')); for (const m of markRow(s)) { const e = el('div', m.n ? 'got' : ''); e.innerHTML = markSvg(m.id, !!m.n); e.append(el('b', '', m.n ? m.mark : '？？？'), el('span', '', m.open ? m.land : '……')); g.append(e); } c.append(g); l.append(c); }
  } else if (st.part === 'あらすじ') {
    const kept = s.partner ? St.words(s) : []; if (kept.length) { const d = el('div', 'card mword', `あずかった ことば　${kept.length}／6`); for (const w of kept) { const e = el('details'), h = el('summary'); h.append(el('b', '', `「${w.word}」`), el('small', '', `${w.land}　${w.who}`)); e.append(h, el('p', '', w.sum)); d.append(e); } l.append(d); }
    const old = s.partner ? St.recap(s).reverse() : []; for (const c of old) { const [a, b] = c.name.split('「'), d = el('div', 'card mlog'); d.append(el('small', '', a), el('b', '', b.replace('」', '')), el('p', '', c.text)); l.append(d); } if (!old.length) l.append(el('p', 'mnone', '章をおえると、ここに あらすじが のこる。'));
  } else if (st.part === '寄り道') { for (const t of side) l.append(tale(t)); if (!side.length) l.append(el('p', 'mnone', '第二章から、里の人が 寄り道の話を 聞かせてくれる。')); } else {
    for (const r of ask) l.append(favor(r)); if (!ask.length) l.append(el('p', 'mnone', 'いま うけている頼みごとは ない。頭の上に しるしのある人に、話しかけてみよう。')); if (past.length) { const d = el('div', 'card mdone', `はたした頼みごと　${past.length}`), r = el('div'); for (const q of past) r.append(el('span', '', q.name)); d.append(r); l.append(d); }
  }
  return out;
}

// ---- ちず。ワープの画面と同じ形。ミッションをえらんで、目的地に ピンをとめられる
export const mapPage = (s, st, act) => [act('map')];

// ---- せってい。上は めぐり手の手帳
export function setPage(s, st, act, draw, close) {
  const l = el('div', 'list mlist'), c = el('div', 'card mme'), im = el('img'), t = el('div'), n = St.chapter(s); im.src = art.faces[St.CAST[St.lookOf(s)].model]; im.alt = ''; t.append(el('small', '', 'めぐり手の手帳'), el('h3', '', s.name || 'なまえなし'), btn('名前をかえる', async () => { const v = await nameSheet(s.name); if (v) act('name', v); draw(); }, 'msmall')); t.lastChild.setAttribute('aria-label', 'かえる'); c.append(im, t);
  const f = el('dl'); for (const [a, b] of [['物語', s.partner ? St.chapterName(n) : 'はじまり'], ['あそんだ時間', playTime(s.time)], ['仲間', `${keysOf(s).length}体`], ['ゴールド', `${s.gold}G`]]) f.append(el('dt', '', a), el('dd', '', b)); c.append(f); l.append(c);
  const v = el('div', 'card mset', '音の大きさ'), q = el('div', 'vol'); [['なし', 0], ['小', 0.35], ['中', 0.8], ['大', 1.3]].forEach(([a, x], i) => { const b = btn('', () => { act('sound', x); draw(); }, s.sound === x ? 'on' : ''), w = el('span', 'mwave'); for (let k = 0; k < 3; k++) w.append(el('i', k < i ? 'on' : '')); b.append(w, el('b', '', a)); b.setAttribute('aria-pressed', s.sound === x); q.append(b); }); v.append(q); l.append(v);
  const r = el('div', 'card mset', `日記${art.slot || 1}に きろく`); r.append(el('p', '', '宿屋や、やくそくの節目でも、自動で のこる。'), btn('記録する', () => act('save'), 'mgo')); r.lastChild.setAttribute('aria-label', '記録'); l.append(r);
  if (act('tower')) { const d = el('div', 'card mset', '塔の外へ出る'); d.append(el('p', '', '入り口の前にもどる。ともした灯りは、そのまま残る。'), btn('外へ出る', () => { act('leave'); close(); }, 'mgo')); d.lastChild.setAttribute('aria-label', '出る'); l.append(d); }
  const h = el('div', 'card mset mtips', '操作のヒント'), o = el('ul'); for (const x of ['上の画面を ゆびでなぞると、まわりを見まわせる', 'ダッシュを押しているあいだ、走れる', '地図にふれると大きくなり、行ったことのある名所へ とべる', '戦いでは 輪をなぞって回し、前に出す3体をかえる', 'わざは、顔のまわりの光が いっぱいになると つかえる']) o.append(el('li', '', x)); h.append(o); l.append(h);
  return [top('せってい', 'せってい'), l];
}
