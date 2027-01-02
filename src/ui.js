// 文字と操作盤。ゲームの状態は変えず、押されたことだけ main.js へ伝える
import { ITEM_ART } from './foods.js';
import * as St from './story.js';
import { crest, rankOf } from './rank.js';
import { GRADES, HABITS, HONKI } from './honki.js';
import { ITEMS, INN_PRICE, UNITS, KEYS, STARTERS } from './data.js';
import { keySvg, rankSvg } from './keys.js';
import { count, expRate, formOf, levelAt, lvOf, unitOf, xpOf } from './rules.js';
import { faceKey } from './youkai.js';
import { listPane, teamPane } from './team.js';
import { itemPage, keyPage, mapPage, setPage, tabBar, talePage } from './menu.js';
import { sfx } from './audio.js';
import { sabiSvg } from './sabimark.js';
import { isGang } from './sabidan.js';

export const art = { faces: {} };
export const $ = (id) => document.getElementById(id);
// 意味の切れ目の改行（auto-phrase）がないブラウザ（Safariなど）では、「かな→漢字・カタカナ」の変わり目に、見えない切れ目を入れる
const plain = !globalThis.CSS?.supports?.('word-break', 'auto-phrase'), LONG = { p: 1, li: 1, small: 1 }; if (plain) document.documentElement.classList.add('plain');
export const cut = (t) => (plain ? String(t).replace(/([ぁ-んー])(?=[一-龠々ァ-ヴ「（])/g, '$1\u200b') : t);
export const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = LONG[tag] ? cut(text) : text; return e; };
export const btn = (text, fn, cls) => { const b = el('button', cls, text); b.onclick = fn; return b; };
const set = (id, t) => { const e = $(id); if (e.textContent !== t) e.textContent = t; };

let toastT;
export function toast(msg, bad = false) {
  const t = $('toast'); t.textContent = msg; t.className = bad === 'omen' ? 'on omen' : bad ? 'on bad' : 'on';
  clearTimeout(toastT); toastT = setTimeout(() => (t.className = ''), bad === 'omen' ? 3600 : bad ? 6000 : 2400);
}
let areaT;
export function area(name) { const a = $('area'); a.textContent = name; a.className = name.length > 11 ? 'on long' : 'on'; clearTimeout(areaT); areaT = setTimeout(() => (a.className = ''), 2600); }

export function hud(s, m, way) {                                  // m=ピンどめ中のミッション、way=行き方
  set('gold', String(s.gold)); const rb = $('rankb'), rk = rankOf(s); if (rb.dataset.n !== String(rk.n)) { rb.dataset.n = rk.n; rb.innerHTML = crest(rk); rb.append(el('span', '', rk.name)); }
  // 景色を広く見せるため、いつも1行だけ。くわしい場所は、ふれて開く地図に出る
  if (!m) return; const g = $('goal'); if (way !== undefined) g.dataset.w = way; const w = g.dataset.w || '', t = [m.key, m.goal, m.place, w].join('|'); if (g.dataset.t === t) return; const fresh = g.dataset.g !== m.goal; g.dataset.t = t; g.dataset.g = m.goal;
  const b = el('b', `t-${m.key.split(':')[0]}`), d = el('span', '', w || m.goal); b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.500l2.900 6.200 6.800.8-5 4.600 1.300 6.700L12 17.500l-6 3.300 1.300-6.700-5-4.600 6.800-.8z"/></svg>'; g.replaceChildren(b, d); g.setAttribute('aria-label', `${m.key === 'main' ? 'もくてき' : m.tag}。${m.goal}。${m.place}。ふれると地図`); if (fresh) { g.classList.remove('new'); void g.offsetWidth; g.classList.add('new'); }
}

// ---- 会話
let line = '', shown = 0, timer = 0, onDone = null;
// まだ出ていない文字も、見えないまま並べておく。出るとちゅうで、行がかわらない
const type = () => { const r = el('span', 'yet', line.slice(shown)); $('line').replaceChildren(line.slice(0, shown), ...(shown < line.length ? [r] : [])); };
let clean = false; export const gangClean = (on) => { clean = on; };                                // サビ団が みがき団になったか
// サビ団が出た時の、大きなマーク
export function gangCard() { const c = $('gangcard'); c.innerHTML = `<i></i>${sabiSvg()}<b>サビ団<small>あらわる！</small></b>`; c.hidden = false; return new Promise((r) => setTimeout(() => { c.hidden = true; r(); }, 1650)); }
export function say(who, text) {
  $('talk').hidden = false; $('who').textContent = who; $('who').hidden = !who; const gang = !!who && isGang(who); $('who').className = gang ? (clean ? 'sabi clean' : 'sabi') : ''; if (gang) $('who').insertAdjacentHTML('afterbegin', sabiSvg(clean)); line = cut(text); shown = 0; timer = 0; type(); $('next').className = '';
  return new Promise((r) => (onDone = r));
}
export function talkTick(dt) {
  if (!onDone || shown >= line.length) return;
  timer += dt; const was = shown;
  while (timer > 0.032 && shown < line.length) { timer -= 0.032; if (++shown % 2) sfx('talk', line.charCodeAt(shown - 1)); }
  if (shown > was) type();
  if (shown >= line.length) $('next').className = 'on';
}
export function talkNext() {
  if (!onDone) return false;
  if (shown < line.length) { shown = line.length; type(); $('next').className = 'on'; return true; }
  const f = onDone; onDone = null; f(); return true;
}
export function talkEnd() { $('talk').hidden = true; }

// ---- 下画面の切り替え
export function sheet(...nodes) { const s = $('sheet'); s.classList.remove('fresh'); delete s.dataset.page; s.replaceChildren(...nodes); s.hidden = false; $('play').hidden = true; }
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

// 船の行き先。島がふえても ひと目で見えるよう、2列の札で ならべる
export function ports(text, opts) {
  const r = choose(text, opts), c = $('sheet').querySelector('.choices'); c.classList.add('ports');
  for (const b of c.querySelectorAll('button')) { const [, n, sub] = b.textContent.match(/^([^（]*)(?:（(.*)）)?$/) || [], star = n?.startsWith('★'); if (!sub) { b.classList.add('wide'); continue; } b.replaceChildren(el('b', '', n.replace('★ ', '')), el('small', '', sub)); if (star) { b.classList.add('goal'); b.append(el('em', '', '★ もくてき')); } }
  return r;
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
  c.append(el('h2', '', s.name || 'なまえなし'), el('p', 'dkey', '記録した場所'), el('p', 'dval', `「${place(s.pos.x, s.pos.z)}」`), el('p', 'dkey', '手持ちの妖怪'), six, line('ランク', rankOf(s).name), line('物語', St.chapterName(St.chapter(s))), line('あそんだ時間', playTime(s.time)), line('日記をつけた日', day(d.at)));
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


const PAGES = { かぎ: keyPage, もちもの: itemPage, やくそく: talePage, ちず: mapPage, せってい: setPage };
export function menuSheet(s, act, close, first = 'へんせい', part) {
  let tab = first; const team = { ghost: null, sel: s.party.order.includes(s.partner) ? s.partner : s.party.order.find(Boolean) || null, pick: false }, st = part ? { part } : {};
  const go = (n) => { sfx('ok'); tab = n; team.pick = false; team.ghost = null; st.heal = null; draw(true); }, tell = (a, ...x) => (a === 'tab' ? go(x[0]) : act(a, ...x));
  // fresh: ページをひらいた時だけ、札が順に とび出す
  const draw = (fresh) => {
    const many = tab === 'いちらん', two = many || tab === 'へんせい';
    $('mtabs').replaceChildren(tabBar(tab, go, () => { sfx('back'); close(); })); $('mtabs').hidden = false; act('show', two && (team.ghost || team.sel), many, !!team.ghost);
    if (two) sheet(team.sel ? (many ? listPane : teamPane)(s, team, act, () => draw()) : el('div', 'card', 'まだ仲間がいない。紫の丸屋根の家の前にいる、長老トウジに会いに行こう。'));      // 隊編成と一覧は、上下の画面をぜんぶ使う
    else sheet(...PAGES[tab](s, st, tell, draw, close)); $('sheet').classList.toggle('fresh', fresh === true); $('sheet').dataset.page = tab;
  };
  draw(true);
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
// カギマスターランクの昇格。鍵の紋が 前の姿から回りながら とけて、新しい紋に打ちなおされる
export function rankUp(s, r, was, gift) {
  return new Promise((done) => {
    const c = el('div'); c.id = 'rankup'; c.style.setProperty('--rc', r.to.col[1]); const stage = el('div', 'rkstage'), rays = el('i', 'rkrays'), a = el('div', 'rkold'), b = el('div', 'rknew'); a.innerHTML = crest(was, true); b.innerHTML = crest(r.to, true); stage.append(rays, a, b, el('i', 'rkflash'));
    const six = el('div', 'rkroad'); for (let i = 1; i <= 10; i++) six.append(el('i', i < r.to.n ? 'done' : i === r.to.n ? 'now' : ''));
    const box = el('div', 'rkbox'); for (const q of r.got) { const d = el('p'); d.append(el('b', '', q.name), q.perk.t); box.append(d); }
    c.append(el('small', '', 'カギマスターランク'), el('b', 'rkt', 'しょうかく！'), stage, el('h2', '', r.to.name), six, box, el('p', 'rkgift', gift), el('u', '', '画面にふれて すすむ')); document.body.append(c); sfx('warn'); setTimeout(() => { sfx('smash'); c.classList.add('hit'); }, 1250); setTimeout(() => sfx('clear'), 1500);
    const t0 = performance.now(), end = (e) => { if (performance.now() - t0 < 2100 || (e.type === 'keydown' && !['Enter', 'Space'].includes(e.code))) return; e.preventDefault(); e.stopPropagation(); removeEventListener('keydown', end, true); sfx('ok'); c.classList.add('off'); setTimeout(() => { c.remove(); done(); }, 380); }; c.addEventListener('click', end); addEventListener('keydown', end, true);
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
