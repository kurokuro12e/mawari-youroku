// 文字と操作盤。ゲームの状態は変えず、押されたことだけ main.js へ伝える
import { ITEMS, SHOP, SLOTS, INN_PRICE, QUEST, UNITS, KEYS, STARTERS } from './data.js';
import { keySvg } from './keys.js';
import { count, stats, teamHp, keysOf, unitStats } from './rules.js';
import { sfx } from './audio.js';
import { MAP, streamZ } from './world.js';

export const art = { faces: {} };
export const $ = (id) => document.getElementById(id);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const btn = (text, fn, cls) => { const b = el('button', cls, text); b.onclick = fn; return b; };
const set = (id, t) => { const e = $(id); if (e.textContent !== t) e.textContent = t; };

let toastT;
export function toast(msg, bad = false) {
  const t = $('toast'); t.textContent = msg; t.className = bad ? 'on bad' : 'on';
  clearTimeout(toastT); toastT = setTimeout(() => (t.className = ''), bad ? 6000 : 2400);
}
let areaT;
export function area(name) { const a = $('area'); a.textContent = name; a.className = 'on'; clearTimeout(areaT); areaT = setTimeout(() => (a.className = ''), 2600); }

export function goalText(s) {
  const q = s.quest.orbs;
  if (q.step === 0) return '長老トウジに会う（紫の丸屋根）';
  if (q.step === 1 && q.got.length < 3) return `赤い玉をさがす ${q.got.length}／3`;
  if (q.step === 1) return '長老トウジのもとへもどる';
  const b = s.quest.nushi.step;
  return b === 0 ? '長老トウジと話す' : b === 1 ? '塔のふもとで、大風のヌシをしずめる' : '第一章おしまい（つづきは制作中）';
}
export function hud(s) {
  set('lv', String(s.lv)); set('hp', `${Math.round(teamHp(s) * 100)}%`); set('gold', String(s.gold));
  $('hpbar').style.width = `${teamHp(s) * 100}%`;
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

export function choose(text, opts) {
  return new Promise((r) => {
    const c = el('div', 'choices'); if (text) c.append(el('p', '', text));
    opts.forEach(([label, val, main]) => c.append(btn(label, () => { sfx(main ? 'ok' : 'back'); r(val); }, main ? 'main' : '')));
    sheet(c);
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
const bonus = (it) => [it.atk && `こうげき+${it.atk}`, it.def && `しゅび+${it.def}`].filter(Boolean).join(' ');

export function shopSheet(s, onBuy, close) {
  const draw = (top = 0) => {
    const l = el('div', 'list');
    for (const id of SHOP) {
      const it = ITEMS[id], b = btn(`${it.price}G`, () => { onBuy(id); draw(l.scrollTop); }); b.disabled = s.gold < it.price;
      b.setAttribute('aria-label', `${it.name}を${it.price}Gで買う`);
      const w = row(it.name, it.text, b); w.querySelector('small').before(el('em', '', `所持 ${count(s, id)}`)); l.append(w);
    }
    sheet(head('ゴンゾの道具屋', s, close, '店を出る'), l); l.scrollTop = top;
  };
  draw();
}

export function menuSheet(s, act, close, first = 'かぎ') {
  let tab = first, sel = s.party.order.includes(s.partner) ? s.partner : s.party.order[0], pick = false;
  const draw = () => {
    const tabs = el('div', 'tabs'), l = el('div', 'list');
    for (const t of ['かぎ', 'もちもの', 'かざり', 'やくそく', 'せってい']) tabs.append(btn(t, () => { sfx('ok'); tab = t; draw(); }, t === tab ? 'on' : ''));
    const st = stats(s);
    if (tab === 'かぎ') {
      const have = keysOf(s), g = el('div', 'keys'), all = Object.keys(KEYS);
      for (const id of [...s.party.order, ...all.filter((k) => !s.party.order.includes(k))]) {
        const own = have.includes(id), on = s.party.order.includes(id);
        const b = btn('', () => {
          if (pick && on && id !== sel) { const a = sel; pick = false; act('swap', a, id); draw(); return; }
          sfx('ok'); pick = false; sel = id; draw();
        }, `key${own ? '' : ' none'}${id === sel ? ' on' : ''}${pick && on && id !== sel ? ' pick' : ''}`);
        b.innerHTML = keySvg(id); b.append(el('small', '', own ? UNITS[id].name : '？？？')); if (on) b.append(el('i', '', String(s.party.order.indexOf(id) + 1)));
        b.setAttribute('aria-label', own ? KEYS[id].name : 'まだ出会っていない鍵'); b.disabled = !own && pick; g.append(b);
      }
      const own = have.includes(sel), c = el('div', 'card kinfo');
      if (own) {
        const u = UNITS[sel], t = unitStats(s, sel), im = el('img'); im.src = art.faces[sel] || ''; im.alt = u.name;
        const d = el('div', '', KEYS[sel].name); d.append(el('p', '', KEYS[sel].promise), el('small', '', `${sel === s.partner ? '相棒・' : ''}${u.roleName}　わざ「${u.waza.name}」`), el('small', '', `HP${Math.round(t.max * s.party.hp[sel])}／${t.max}　こうげき${Math.round(t.atk)}　しゅび${Math.round(t.def)}`));
        c.append(im, d); const w = btn(pick ? 'やめる' : s.party.order.includes(sel) ? '順をかえる' : '輪に通す', () => { sfx('ok'); pick = !pick; draw(); }); c.append(w);
      } else c.append(el('div', '', 'まだ出会っていない妖の鍵。野で心が通うと、約束の証にもらえる。'));
      l.append(el('div', 'khead', pick ? '光っている鍵のどれと入れかえる？' : `あつめた鍵 ${have.length}／${all.length}本　数字は輪の順`), g, c);
    } else if (tab === 'もちもの') {
      const ids = Object.keys(s.items).filter((i) => ITEMS[i]);
      for (const id of ids) { const it = ITEMS[id]; l.append(row(`${it.name} ×${s.items[id]}`, it.text, it.kind === 'use' ? btn('つかう', () => { act('use', id); draw(); }) : null)); }
      if (!ids.length) l.append(el('div', 'card', '何も持っていない。道具屋へ行ってみよう。'));
    } else if (tab === 'かざり') {
      const c = el('div', 'card', `輪のかざり（隊みんなに効く）　こうげき+${st.atk}　しゅび+${st.def}`); l.append(c);
      let n = 0;
      for (const [slot, label] of Object.entries(SLOTS)) for (const id of Object.keys(s.items)) if (ITEMS[id]?.kind === slot) { n++; const on = s.equip[slot] === id; l.append(row(ITEMS[id].name, `${label}　${bonus(ITEMS[id])}`, btn(on ? 'はずす' : 'つける', () => { act('equip', id); draw(); }), on)); }
      if (!n) l.append(el('div', 'card', '輪につけるかざりを持っていない。'));
    } else if (tab === 'やくそく') {
      const q = s.quest.orbs, c = el('div', 'card', q.step === 0 ? 'まだ、やくそくはない。' : `${QUEST.name}${q.step === 2 ? '　たっせい！' : ''}`);
      if (q.step) c.append(el('p', '', q.step === 2 ? '六つ輪がまわりはじめた。' : `大風で飛ばされた赤い玉を三つ集めて、長老にとどける。${QUEST.orbs.map((o) => `${q.got.includes(o.id) ? '●' : '○'}${o.where}`).join('　')}`));
      l.append(c); const b = s.quest.nushi.step;
      if (b) { const d = el('div', 'card', `大風のヌシをしずめる${b === 2 ? '　たっせい！' : ''}`); d.append(el('p', '', b === 2 ? 'ヌシは風を返し、里にそよ風がもどった。' : '北の塔のふもとにいる。風を吸いこんだら、わざをぶつけてしぼませる。')); l.append(d); }
    } else {
      const c = el('div', 'card', '音の大きさ'), v = el('div', 'vol');
      for (const [t, x] of [['なし', 0], ['小', 0.35], ['中', 0.8], ['大', 1.3]]) v.append(btn(t, () => { act('sound', x); draw(); }, s.sound === x ? 'on' : ''));
      c.append(v, el('p', '', '音楽は、曲をえらんでもらってから入ります。いまは効果音だけです。')); l.append(c);
      l.append(row('ここまでを記録', '宿屋や、やくそくの節目でも自動で残る', btn('記録', () => act('save'))));
    }
    sheet(head('旅のしたく', s, close), tabs, l);
  };
  draw();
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
export const innText = `一晩 ${INN_PRICE}G。仲間みんなが元気になり、ここまでを記録します。`;

// ---- 周辺の地図（地面の絵を切り出して使う）
export function drawMap(ground, p, rot, marks) {
  const c = $('map'), g = c.getContext('2d'), W = c.width, H = c.height, k = 20, view = 30, sc = W / view;
  const sx = (p.x - view / 2 - MAP.x0) * k, sz = (p.z - view * H / W / 2 - MAP.z0) * k;
  g.fillStyle = '#5fae52'; g.fillRect(0, 0, W, H);
  g.drawImage(ground, sx, sz, view * k, view * k * H / W, 0, 0, W, H);
  const X = (x) => W / 2 + (x - p.x) * sc, Z = (z) => H / 2 + (z - p.z) * sc;
  g.strokeStyle = '#4fb6e6'; g.lineWidth = 4.4 * sc; g.beginPath(); for (let x = p.x - 18; x <= p.x + 18; x += 2) g.lineTo(X(x), Z(streamZ(x))); g.stroke();
  for (const b of marks.blocks) { g.fillStyle = b.c; g.strokeStyle = '#2a1626'; g.lineWidth = 4; g.beginPath(); if (b.r) g.arc(X(b.x), Z(b.z), b.r * sc, 0, 7); else g.rect(X(b.x - b.w / 2), Z(b.z - b.d / 2), b.w * sc, b.d * sc); g.fill(); g.stroke(); }
  const pin = (x, z, col, r, clampTo) => {
    let px = X(x), pz = Z(z);
    if (clampTo) { const m = 20; px = Math.min(W - m, Math.max(m, px)); pz = Math.min(H - m, Math.max(m, pz)); }
    g.fillStyle = col; g.strokeStyle = '#2a1626'; g.lineWidth = 5; g.beginPath(); g.arc(px, pz, r, 0, 7); g.stroke(); g.fill();
  };
  for (const n of marks.people) pin(n.x, n.z, '#fff6e0', 7);
  for (const f of marks.foes || []) if (Math.abs(f.x - p.x) < view / 2 && Math.abs(f.z - p.z) < view / 2) pin(f.x, f.z, '#8a4fc0', 8);
  for (const o of marks.goals) pin(o.x, o.z, '#e2573f', 12, true);
  g.save(); g.translate(W / 2, H / 2); g.rotate(-rot + Math.PI);
  g.fillStyle = '#f2b638'; g.strokeStyle = '#2a1626'; g.lineWidth = 6; g.lineJoin = 'round'; g.beginPath(); g.moveTo(0, -17); g.lineTo(13, 13); g.lineTo(0, 6); g.lineTo(-13, 13); g.closePath(); g.stroke(); g.fill(); g.restore();
}
