// 文字と操作盤。ゲームの状態は変えず、押されたことだけ main.js へ伝える
import { ITEM_ART } from './foods.js';
import * as St from './story.js';
import * as Side from './side.js';
import { GRADES, HABITS, HONKI } from './honki.js';
import { active, finished, progress } from './requests.js';
import { ITEMS, SHOP, SLOTS, INN_PRICE, QUEST, UNITS, KEYS, STARTERS } from './data.js';
import { keySvg, rankSvg } from './keys.js';
import { count, expRate, formOf, levelAt, lvOf, stats, unitOf, xpOf } from './rules.js';
import { faceKey } from './youkai.js';
import { listPane, teamPane } from './team.js';
import { sfx } from './audio.js';

export const art = { faces: {} };
export const $ = (id) => document.getElementById(id);
export const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
export const btn = (text, fn, cls) => { const b = el('button', cls, text); b.onclick = fn; return b; };
const set = (id, t) => { const e = $(id); if (e.textContent !== t) e.textContent = t; };

let toastT;
export function toast(msg, bad = false) {
  const t = $('toast'); t.textContent = msg; t.className = bad === 'omen' ? 'on omen' : bad ? 'on bad' : 'on';
  clearTimeout(toastT); toastT = setTimeout(() => (t.className = ''), bad === 'omen' ? 3600 : bad ? 6000 : 2400);
}
let areaT;
export function area(name) { const a = $('area'); a.textContent = name; a.className = 'on'; clearTimeout(areaT); areaT = setTimeout(() => (a.className = ''), 2600); }

export function goalText(s) {
  const tale = s.partner && St.goal(s); if (tale) return tale;
  const q = s.quest.orbs;
  if (q.step === 0) return '長老トウジに会う（紫の丸屋根）';
  if (q.step === 1 && q.got.length < 3) return `赤い玉をさがす ${q.got.length}／3`;
  if (q.step === 1) return '長老トウジのもとへもどる';
  const b = s.quest.nushi.step;
  return b === 0 ? '長老トウジと話す' : b === 1 ? '六灯の塔をのぼり、大風のヌシをしずめる' : 'つぎの道をさがす';
}
export function hud(s) {
  set('gold', String(s.gold));
  const g = $('goal'), t = goalText(s);
  if (g.dataset.t !== t) { g.dataset.t = t; g.replaceChildren(el('b', '', 'もくてき'), el('span', '', t)); }
}

// ---- 会話
let line = '', shown = 0, timer = 0, onDone = null;
export function say(who, text) {
  $('talk').hidden = false; $('who').textContent = who; $('who').hidden = !who; line = text; shown = 0; timer = 0; $('line').textContent = ''; $('next').className = '';
  return new Promise((r) => (onDone = r));
}
export function talkTick(dt) {
  if (!onDone || shown >= line.length) return;
  timer += dt;
  while (timer > 0.032 && shown < line.length) { timer -= 0.032; if (++shown % 2) sfx('talk', line.charCodeAt(shown - 1)); }
  $('line').textContent = line.slice(0, shown);
  if (shown >= line.length) $('next').className = 'on';
}
export function talkNext() {
  if (!onDone) return false;
  if (shown < line.length) { shown = line.length; $('line').textContent = line; $('next').className = 'on'; return true; }
  const f = onDone; onDone = null; f(); return true;
}
export function talkEnd() { $('talk').hidden = true; }

// ---- 下画面の切り替え
export function sheet(...nodes) { const s = $('sheet'); s.replaceChildren(...nodes); s.hidden = false; $('play').hidden = true; }
export function closeSheet() { $('sheet').hidden = true; $('sheet').replaceChildren(); $('play').hidden = false; }

// はじまりの画面: どこかにふれるまで待つ
export function tapStart(first) {
  sheet(); return new Promise((r) => { const b = el('button'); b.id = 'tapstart'; b.append(el('span', '', '画面にふれてください')); b.onclick = () => { first(); b.remove(); r(); }; document.body.append(b); b.focus({ preventScroll: true }); });
}
export function choose(text, opts) {
  return new Promise((r) => {
    const c = el('div', 'choices'); if (text) c.append(el('p', '', text));
    opts.forEach(([label, val, main]) => c.append(btn(label, () => { sfx(main ? 'ok' : 'back'); r(val); }, main ? 'main' : '')));
    sheet(c);
  });
}

// 再戦の強さをえらぶ。3つの札に、強さ・相手のくせ・ごほうびを書く
export function grade(title, id, lv, wins) {
  return new Promise((r) => {
    const c = el('div', 'choices grades'), [habit] = HONKI[id] || []; c.append(el('p', '', `${title}　強さをえらぼう`));
    for (const [k, g] of Object.entries(GRADES)) {
      const b = btn('', () => { sfx('ok'); r(k); }, `grade g-${k}`), n = el('b', '', g.name), l = el('span', 'glv', 'Lv '); l.append(el('b', '', String(lv(k))), el('em', '', `ごほうび×${g.gain}`)); b.setAttribute('aria-label', g.name);
      const t = el('small', '', k === 'honki' && habit ? `技がかわり、弱るほど はげしくなる。「${HABITS[habit].name}」${HABITS[habit].text}` : g.text); b.append(n, l, t); if (k === 'honki' && wins) b.append(el('i', 'crown', `${wins}勝`)); c.append(b);
    }
    c.append(btn('ひきかえす', () => { sfx('back'); r(null); })); sheet(c);
  });
}

// ---- 勝ったあとの画面。ゴールド・ひろった物・けいけんを一度に見せる。どこかにふれると、早送り→つぎへ
// star: いちばん活躍した子。その子たちの姿は、うしろの表彰台（winners.js）に出る
const COIN = '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="16" fill="#f2b638" stroke="#2a1626" stroke-width="3"/><circle cx="20" cy="20" r="10.500" fill="#ffd967"/><path d="M20 12v16M15 17h10M15 23h10" stroke="#a86a12" stroke-width="3" stroke-linecap="round"/></svg>', SPARK = '<svg viewBox="0 0 40 40"><path d="M20 3l5 11 12 1.500-9 8 2.500 12L20 29.500 9.500 35.500 12 23.500l-9-8L15 14z" fill="#5cc94b" stroke="#2a1626" stroke-width="3" stroke-linejoin="round"/><path d="M20 10l3 7-6 3z" fill="#c9f7a8"/></svg>';
export function resultPanel(s, r, was, star, ready) {
  return new Promise((done) => {
    const p = el('div', star ? 'won' : ''), low = el('div', 'rlow'), gap = el('div', 'rgap'); p.id = 'result'; const g = el('div', 'rgot'), six = el('div', 'rsix'), rows = [];
    const nums = [], big = (t, v, pic) => { const d = el('div', 'big'), b = el('b', '', '+0'); d.innerHTML = pic; d.append(el('span', '', t), b); g.append(d); nums.push([b, v]); }, got = (t, v, pic) => { const d = el('div', pic ? 'pic' : '', t); d.append(el('b', '', v)); if (pic) d.insertAdjacentHTML('afterbegin', pic); g.append(d); }; big('ゴールド', r.gold, COIN); big('けいけん', r.exp, SPARK);
    for (const [id, n] of Object.entries(r.drops.reduce((o, k) => ({ ...o, [k]: (o[k] || 0) + 1 }), {}))) got('ひろった', `${ITEMS[id].name}${n > 1 ? ` ×${n}` : ''}`, ITEM_ART[id]);
    for (const w of was) {                                       // 6体それぞれの顔・レベル・つぎまでの伸び
      const c = el('div', 'rone'), k = el('div', w ? 'dface' : 'dface none'); c.append(k); six.append(c); if (!w) continue;
      const im = el('img'), up = el('em', '', 'レベルアップ！'), l = el('span', '', 'Lv '), name = el('small', '', unitOf(s, w.id).name), lv = el('b', '', String(levelAt(w.xp))), bar = el('i'), fill = el('u'); im.src = art.faces[faceKey(w.id, w.form)]; im.alt = unitOf(s, w.id).name; k.style.setProperty('--key', KEYS[w.id].color); up.hidden = true;
      k.append(im); l.append(lv); bar.append(fill); c.append(up, name, l, bar); rows.push({ c, up, lv, fill, a: w.xp, b: xpOf(s, w.id), now: levelAt(w.xp) });
    }
    if (star) { const n = el('div', 'rstar', 'だいかつやく'); n.append(el('b', '', unitOf(s, star).name)); gap.append(n); } low.append(g, six, el('p', '', 'ふれて、つぎへ')); p.append(el('div', 'rays'), el('h2', '', 'しょうり！'), gap, low); $('app').append(p); ready?.(gap);
    const t0 = performance.now(), long = 1000; let skip = false, over = false;
    const step = () => {
      const k = skip ? 1 : Math.min(1, Math.max(0, (performance.now() - t0 - 250) / long)); let hit = false; for (const [b, v] of nums) b.textContent = `+${Math.round(v * k)}`;
      for (const q of rows) { const xp = q.a + (q.b - q.a) * k, n = levelAt(xp); if (n > q.now) { q.now = n; q.lv.textContent = n; q.up.hidden = false; q.c.classList.add('hop'); hit = true; } q.fill.style.width = `${expRate(n, xp) * 100}%`; }
      if (hit) sfx('quest'); if (k < 1) requestAnimationFrame(step); else over = true;
    };
    const tap = (e) => { if (e.type === 'keydown' && !['Enter', 'Space'].includes(e.code) || performance.now() - t0 < 350) return; if (!over) { skip = true; return; } for (const t of ['pointerdown', 'keydown']) removeEventListener(t, tap, true); sfx('ok'); p.remove(); done(); };
    for (const t of ['pointerdown', 'keydown']) addEventListener(t, tap, true); step();
  });
}

// ---- 日記（セーブ）を選ぶ。上の画面に選んだ日記の中身、下の画面に日記1・2・3
const two = (n) => String(n).padStart(2, '0');
export const playTime = (t) => { const m = Math.floor((t || 0) / 60); return m >= 60 ? `${Math.floor(m / 60)}時間${two(m % 60)}分` : `${m}分`; };
const day = (at) => { const d = new Date(at); return Number.isFinite(at) ? `${d.getFullYear()}/${two(d.getMonth() + 1)}/${two(d.getDate())}　${two(d.getHours())}:${two(d.getMinutes())}` : 'わからない'; };
function diaryPage(d, place) {
  const p = el('div'); p.id = 'diary'; const c = el('div', 'dpage'), s = d.data; p.append(c); c.append(el('i', 'dtag', `日記${d.n}`));
  if (!s) { c.classList.add('none'); c.append(el('p', '', d.broken ? 'この日記は、こわれていて読めない' : 'まだ、なにも書かれていない')); return p; }
  const line = (t, v) => { const r = el('div', 'dline', t); r.append(el('b', '', v)); return r; }, six = el('div', 'dsix');
  for (const id of s.party.order) {
    const k = el('div', id ? 'dface' : 'dface none');
    if (id) { const u = unitOf(s, id), im = el('img'); im.src = art.faces[faceKey(id, formOf(s, id))]; im.alt = u.name; k.style.setProperty('--key', KEYS[id].color); k.append(im); k.insertAdjacentHTML('beforeend', rankSvg(u.rank)); k.append(el('small', '', `Lv${lvOf(s, id)}`)); }
    six.append(k);
  }
  c.append(el('h2', '', s.name || 'なまえなし'), el('p', 'dkey', '記録した場所'), el('p', 'dval', `「${place(s.pos.x, s.pos.z)}」`), el('p', 'dkey', '手持ちの妖怪'), six, line('物語', St.chapterName(St.chapter(s))), line('あそんだ時間', playTime(s.time)), line('日記をつけた日', day(d.at)));
  return p;
}
const CLOCK = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="#fff6e0" stroke="#2a1626" stroke-width="3"/><path d="M12 6.500V12l4 2.500" fill="none" stroke="#2a1626" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const SEAL = `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="12" fill="none" stroke="#2a1626" stroke-width="7"/><circle cx="20" cy="20" r="12" fill="none" stroke="#f2b638" stroke-width="3"/>${[0, 1, 2, 3, 4, 5].map((k) => `<circle cx="${20 + 12 * Math.cos(k * Math.PI / 3)}" cy="${20 + 12 * Math.sin(k * Math.PI / 3)}" r="4.600" fill="${k % 2 ? '#fbeed0' : '#e2573f'}" stroke="#2a1626" stroke-width="2.200"/>`).join('')}</svg>`;
export function diarySheet(all, first, fresh, place) {
  return new Promise((done) => {
    let n = first; const end = (v) => { $('diary')?.remove(); done(v); };
    const draw = () => {
      const d = all[n - 1], w = el('div', 'dpick'), g = el('div', 'dbooks'); $('diary')?.remove(); $('top').append(diaryPage(d, place));
      for (const q of all) {                                     // 1冊1段。番号・顔・名前・あそんだ時間・章をおえたしるし
        const s = q.data, b = btn('', () => { sfx('turn', 1); n = q.n; draw(); }, `dbook${q.n === n ? ' on' : ''}${s ? '' : ' none'}`), no = el('span', 'dno', '日記'), t = el('span', 'dwho');
        no.append(el('b', '', String(q.n))); b.append(no); if (s) { const im = el('img'); im.src = art.faces[St.CAST[St.lookOf(s)].model]; im.alt = ''; b.append(im); }
        t.append(el('b', '', s ? s.name || 'なまえなし' : q.broken ? 'こわれていて読めない' : 'まだ書かれていない')); b.append(t);
        if (s) { const m = Math.floor((s.time || 0) / 60), c = el('span', 'dtime'); c.innerHTML = CLOCK; c.append(`${Math.floor(m / 60)}:${two(m % 60)}`); b.append(c); if (s.quest.nushi.claimed) { const z = el('span', 'dseal'); z.innerHTML = SEAL; z.setAttribute('aria-label', '第一章をおえた'); b.append(z); } }
        b.setAttribute('aria-pressed', q.n === n); b.setAttribute('aria-label', `日記${q.n} ${t.textContent}`); g.append(b);
      }
      const go = btn('けってい', () => { sfx('ok'); end(n); }, 'main'), foot = el('div', 'dfoot'); go.disabled = !fresh && !d.data;
      foot.append(btn('もどる', () => { sfx('back'); end(0); }), go);
      w.append(el('h2', '', '日記をえらぶ'), g, el('p', '', fresh ? (d.data ? '前の記録を消して、書きなおします' : 'この日記に、新しく書きはじめます') : d.data ? 'この日記のつづきから、旅に出ます' : 'つづきの記録がありません'), foot); sheet(w);
    };
    draw();
  });
}
// 名前をきめる。6文字まで
export function nameSheet(now) {
  return new Promise((done) => {
    const f = el('form', 'choices namebox'), i = el('input'), go = el('button', 'main', 'この名前でいく'); i.maxLength = 6; i.value = now || 'ユウ'; i.enterKeyHint = 'done'; i.autocomplete = 'off'; i.setAttribute('aria-label', 'なまえ'); go.type = 'submit';
    const back = btn('もどる', () => { sfx('back'); done(null); }); back.type = 'button';
    f.onsubmit = (e) => { e.preventDefault(); const v = [...i.value.replace(/\s+/g, ' ').trim()].slice(0, 6).join(''); if (!v) { toast('名前を入れてください'); return i.focus(); } i.blur(); sfx('ok'); done(v); };
    f.append(el('p', '', '名前をきめよう（6文字まで）'), i, go, back); sheet(f);
  });
}

function head(title, s, close, label = 'とじる') {
  const h = el('div', 'head'); h.append(el('h2', '', title));
  if (s) { const g = el('span', 'gold'); g.append(el('b', '', String(s.gold)), 'G'); h.append(g); }
  h.append(btn(label, () => { sfx('back'); close(); })); return h;
}
function row(title, sub, action, on) {
  const r = el('div', on ? 'row on' : 'row'), t = el('div', '', title); t.append(el('small', '', sub)); r.append(t); if (action) r.append(action); return r;
}
const pic = (r, id) => { if (ITEM_ART[id]) { r.classList.add('pic'); r.insertAdjacentHTML('afterbegin', `<span class="ipic">${ITEM_ART[id]}</span>`); } return r; };      // 左に品物の絵
const bonus = (it) => [it.atk && `こうげき+${it.atk}`, it.def && `しゅび+${it.def}`].filter(Boolean).join(' ');

export function shopSheet(s, onBuy, close) {
  const draw = (top = 0) => {
    const l = el('div', 'list');
    for (const id of SHOP) {
      const it = ITEMS[id], b = btn(`${it.price}G`, () => { onBuy(id); draw(l.scrollTop); }); b.disabled = s.gold < it.price;
      b.setAttribute('aria-label', `${it.name}を${it.price}Gで買う`);
      const w = pic(row(it.name, it.text, b), id); w.querySelector('small').before(el('em', '', `所持 ${count(s, id)}`)); l.append(w);
    }
    sheet(head('ゴンゾの道具屋', s, close, '店を出る'), l); l.scrollTop = top;
  };
  draw();
}

export function menuSheet(s, act, close, first = 'へんせい') {
  let tab = first; const team = { ghost: null, sel: s.party.order.includes(s.partner) ? s.partner : s.party.order.find(Boolean) || null, pick: false };
  const draw = () => {
    const tabs = el('div', 'tabs wide'), l = el('div', 'list'), one = tab === 'へんせい', many = tab === 'いちらん';
    for (const t of ['へんせい', 'いちらん', 'もちもの', 'やくそく', 'せってい']) tabs.append(btn(t, () => { sfx('ok'); tab = t; team.pick = false; team.ghost = null; draw(); }, t === tab ? 'on' : ''));
    tabs.append(btn('とじる', () => { sfx('back'); close(); }, 'x'));
    $('mtabs').replaceChildren(tabs); $('mtabs').hidden = false; const st = stats(s); act('show', (one || many) && (team.ghost || team.sel), many, !!team.ghost);
    if (one || many) {                                          // 隊編成と一覧は、上下の画面をぜんぶ使う
      if (!team.sel) l.append(el('div', 'card', 'まだ仲間がいない。紫の丸屋根の家の前にいる、長老トウジに会いに行こう。'));
      sheet(team.sel ? (many ? listPane : teamPane)(s, team, act, draw) : l); return;
    } else if (tab === 'もちもの') {
      const ids = Object.keys(s.items).filter((i) => ITEMS[i] && !(ITEMS[i].kind in SLOTS));
      for (const id of ids) { const it = ITEMS[id]; l.append(pic(row(`${it.name} ×${s.items[id]}`, it.text, it.kind === 'use' ? btn('つかう', () => { act('use', id); draw(); }) : null), id)); }
      if (!ids.length) l.append(el('div', 'card', '何も持っていない。道具屋へ行ってみよう。'));
      const c = el('div', 'card', `輪のかざり（隊みんなに効く）　こうげき+${st.atk}　しゅび+${st.def}`); l.append(c);
      let n = 0;
      for (const [slot, label] of Object.entries(SLOTS)) for (const id of Object.keys(s.items)) if (ITEMS[id]?.kind === slot) { n++; const on = s.equip[slot] === id; l.append(pic(row(ITEMS[id].name, `${label}　${bonus(ITEMS[id])}`, btn(on ? 'はずす' : 'つける', () => { act('equip', id); draw(); }), on), id)); }
      if (!n) l.append(el('div', 'card', '輪につけるかざりを持っていない。'));
    } else if (tab === 'やくそく') {
      if (s.partner) { const n = St.chapter(s), k = el('div', 'card tale'); k.append(el('small', '', St.chapterName(n)), el('b', '', St.CHAPTERS[n - 1].title), el('p', '', goalText(s))); l.append(k); for (const c of St.recap(s).reverse()) { const d = el('div', 'card', c.name); d.append(el('p', '', c.text)); l.append(d); } }
      if (s.partner && St.chapter(s) >= 2) { l.append(el('div', 'sidehead', '寄り道の物語')); for (const t of Side.list(s)) { const d = el('div', `card side${t.open ? '' : ' shut'}${t.done ? ' end' : ''}`); d.append(el('small', '', `${t.group}${t.done ? '　おしまい' : ''}`), el('b', '', t.open ? t.title : '？？？')); if (t.open && t.n) d.append(el('p', 'why', t.done ? t.sum : t.why)); if (!t.done) d.append(el('p', '', t.goal)); if (t.n === 1) { const m = el('div', 'mem'); for (const k of t.need) m.append(el('i', t.told.includes(k) ? 'on' : '', t.told.includes(k) ? UNITS[k].name : '？')); d.append(m); } l.append(d); } l.append(el('div', 'sidehead', '本編と、里のたのみ')); }
      const q = s.quest.orbs, c = el('div', 'card', q.step === 0 ? 'まだ、やくそくはない。' : `${QUEST.name}${q.step === 2 ? '　たっせい！' : ''}`);
      if (q.step) c.append(el('p', '', q.step === 2 ? '六つ輪がまわりはじめた。' : `大風で飛ばされた赤い玉を三つ集めて、長老にとどける。${QUEST.orbs.map((o) => `${q.got.includes(o.id) ? '●' : '○'}${o.where}`).join('　')}`));
      if (q.step || !(active(s).length + finished(s).length)) l.append(c); const b = s.quest.nushi.step;
      if (b) { const d = el('div', 'card', `大風のヌシをしずめる${b === 2 ? '　たっせい！' : ''}`); d.append(el('p', '', b === 2 ? 'ヌシは風を返し、里にそよ風がもどった。' : '北の「六灯の塔」の頂上にいる。灯りを六つともして、とびらをひらく。風を吸いこんだら、わざでしぼませる。')); l.append(d); }
      for (const r of active(s)) { const n = progress(s, r), d = el('div', `card favor${n >= r.n ? ' full' : ''}`, r.name), b = el('i'), u = el('u'); u.style.width = `${n / r.n * 100}%`; b.append(u); d.append(el('p', '', n >= r.n ? 'できた！ 頼んだ人に、知らせに行こう' : r.goal), b, el('b', '', `${n}／${r.n}`)); l.append(d); }
      const past = finished(s); if (past.length) { const d = el('div', 'card', `はたした頼みごと　${past.length}`); d.append(el('p', '', past.map((r) => r.name).join('　'))); l.append(d); }
    } else {
      if (act('tower')) l.append(row('塔の外へ出る', '入り口の前にもどる。ともした灯りは、そのまま残る', btn('出る', () => { act('leave'); close(); })));
      const c = el('div', 'card', '音の大きさ'), v = el('div', 'vol');
      for (const [t, x] of [['なし', 0], ['小', 0.35], ['中', 0.8], ['大', 1.3]]) v.append(btn(t, () => { act('sound', x); draw(); }, s.sound === x ? 'on' : ''));
      c.append(v, el('p', '', '曲と効果音の大きさ。')); l.append(c);
      l.append(row(s.name || 'なまえなし', '日記にのる名前', btn('かえる', async () => { const n = await nameSheet(s.name); if (n) act('name', n); draw(); })));
      l.append(row('ここまでを記録', `日記${art.slot || 1}に残す。宿屋や、やくそくの節目でも自動で残る`, btn('記録', () => act('save'))));
    }
    sheet(l);
  };
  draw();
}
// ---- 主人公えらび。onSel で上の画面の2人が動く
export function lookSheet(CAST, onSel) {
  return new Promise((done) => {
    let sel = null;
    const draw = () => {
      const g = el('div', 'picks looks');
      for (const [k, d] of Object.entries(CAST)) { const b = btn('', () => { sfx('turn', 1); sel = k; onSel(k); draw(); }, `pick${sel === k ? ' on' : ''}`), im = el('img'); b.style.setProperty('--c', d.key); im.src = art.faces[d.model]; im.alt = ''; b.append(im, el('b', '', d.label)); b.setAttribute('aria-pressed', sel === k); g.append(b); }
      const go = btn(sel ? 'この子にする' : 'えらんでね', () => { sfx('ok'); done(sel); }, 'go'); go.disabled = !sel; const f = el('div', 'dfoot'); f.append(btn('もどる', () => { sfx('back'); done(null); }), go);
      const w = el('div', 'starter'); w.append(el('h2', '', 'どちらで冒険する？'), g, el('p', '', 'えらばなかったほうは、ライバルになるよ。'), f); sheet(w);
    };
    draw();
  });
}
// ---- 章のはじまりの札（歩きながら見える）と、章のおわりの幕
export function chapterCard(name, title) { const c = $('chapcard'); c.replaceChildren(el('small', '', name), el('b', '', title)); c.className = ''; c.offsetWidth; c.className = 'on'; }
export function chapterEnd(name, title, next, clear) {
  return new Promise((done) => {
    const c = el('div'); c.id = 'chapend'; c.innerHTML = SEAL; c.append(el('small', '', name), el('b', '', title), el('i', '', 'おしまい')); if (next) c.append(el('p', '', next)); if (clear) { c.classList.add('fin'); c.append(el('p', '', 'カギキングの里'), el('p', '', 'さいごまで あそんでくれて、ありがとう！')); }
    c.append(el('u', '', '画面にふれて すすむ')); document.body.append(c); const t0 = performance.now(), end = (e) => { if (performance.now() - t0 < 700 || (e.type === 'keydown' && !['Enter', 'Space'].includes(e.code))) return; e.preventDefault(); e.stopPropagation(); removeEventListener('keydown', end, true); sfx('ok'); c.classList.add('off'); setTimeout(() => { c.remove(); done(); }, 420); }; c.addEventListener('click', end); addEventListener('keydown', end, true);
  });
}
// ---- 最初の相棒えらび。onSel で上画面の3体が動く
export function starterSheet(onSel) {
  return new Promise((done) => {
    let sel = null;
    const draw = () => {
      const g = el('div', 'picks'), c = el('div', 'card pinfo');
      for (const [id, d] of Object.entries(STARTERS)) {
        const b = btn('', () => { sfx('turn', 1); sel = id; onSel(id); draw(); }, `pick${sel === id ? ' on' : ''}`); b.style.setProperty('--c', d.color);
        b.innerHTML = keySvg(id); b.append(el('b', '', UNITS[id].name), el('small', '', `${d.elem}・${UNITS[id].roleName}`)); b.setAttribute('aria-pressed', sel === id); g.append(b);
      }
      if (sel) {
        const u = UNITS[sel], d = STARTERS[sel], m = el('div', 'dots');
        ['こうげき', 'まもり', 'いやし'].forEach((t, i) => { const r = el('span', '', t), k = el('i'); k.style.setProperty('--n', d.dots[i]); k.style.setProperty('--c', d.color); r.append(k); m.append(r); });
        c.append(el('p', '', d.line), el('small', '', `わざ「${u.waza.name}」`), m);
      } else c.append(el('p', '', '3本の鍵から、1本をえらぼう。鍵にふれると、その子が前に出てくるよ。'));
      const go = btn(sel ? `${UNITS[sel].name}にする` : '鍵をえらんでね', () => { sfx('ok'); done(sel); }, 'go'); go.disabled = !sel;
      const w = el('div', 'starter'); w.append(g, c, go); sheet(w);
    };
    draw();
  });
}
export const innText = `一晩 ${INN_PRICE}G。仲間みんなが元気になり、ここまでを記録します。朝まで泊まるか、夜まで休むかを選べます。`;
