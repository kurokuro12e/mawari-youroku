// 隊編成の画面。上=選んだ妖の大きな姿と名札、下=六つ輪（前3・後3）と能力、ひかえの仲間
import { ruinOf } from './ruins.js';
import { heard, LORDS, stage } from './omens.js';
import { faceKey } from './youkai.js';
import { KEYS, legendOf, nth, UNITS } from './data.js';
import { honkiWins, SORTS, sorted, lvOf, formOf, legendGot, bodies, keysOf, kindsOf, nextForm, waiting, unitOf, unitStats, MOST } from './rules.js';
import { keySvg, rankSvg } from './keys.js';
import { WAZA } from './battleview.js';
import { sfx } from './audio.js';
import { art, btn, el } from './ui.js';

const POS = ['まえ・左', 'まえ・中', 'まえ・右', 'うしろ・右', 'うしろ・中', 'うしろ・左'];
// 同じ妖が2体より多い時だけつける、何体目かの札
export const twin = (s, id) => (bodies(s, id).length > 1 ? el('em', 'twin', String(nth(id))) : '');
// 能力とスキル。隊編成では下画面、一覧では上画面に出す
function power(s, id, more) {
  const info = el('div', 'tinfo'), u = unitOf(s, id), t = unitStats(s, id), hp = Math.round(t.max * s.party.hp[id]), h = el('div', 'thp', 'HP'), bar = el('i'), fill = el('u'); fill.style.width = `${hp / t.max * 100}%`; bar.append(fill); h.append(el('b', '', `${hp}／${t.max}`), bar);
  const g = el('div', 'tstat'); for (const [n, v, m] of [['ちから', t.atk, 34], ['ようりょく', t.mag, 34], ['まもり', t.def, 26], ['すばやさ', t.spd, 40]]) { const r = el('div', '', n), k = el('i'), q = el('u'); q.style.width = `${Math.min(100, 8 + v / (m * (n === 'すばやさ' ? 1 : 1 + (lvOf(s, id) - 1) * 0.1)) * 92)}%`; k.append(q); r.append(el('b', '', String(Math.round(v))), k); g.append(r); }
  const w = el('div', 'tskill'); w.append(el('em', '', 'スキル'), el('b', '', u.waza.name), el('small', '', u.waza.raise ? '前の3体を ふっかつ・みんな回復' : WAZA[u.waza.kind]));
  const n = more && nextForm(s, id); if (n) { const e = el('div', 'tevo'); e.append(el('em', '', '進化'), `レベル${n.lv}で`, el('b', '', n.name)); w.append(e); } else if (more && !UNITS[id].evo) { const e = el('div', 'tevo seed'); e.append(el('em', '', UNITS[id].legend ? 'レジェンド' : 'タネ'), UNITS[id].legend ? '' : '進化しない妖'); if (UNITS[id].legend) e.classList.add('gold'); w.append(e); }
  if (more && UNITS[id].friend) { const n = bodies(s, id).length, e = el('div', 'tmore'), p = el('span'); for (let i = 1; i <= 5; i++) p.append(el('i', i <= 5 - n ? 'on' : '')); e.append(el('em', '', 'もう1体'), 'なりやすさ', p, el('b', '', n >= MOST ? 'これで全員' : `はじめの ${1}／${2 ** n}`)); info.append(h, g, w, e); return info; }
  info.append(h, g, w); return info;
}
// 上画面の名札
// まだ会っていない大将の札。影の下に、集めた仲間と、聞いたうわさを出す
function ghostPlate(s, id, p) {
  const L = LORDS[id], need = legendOf(id).need, k = stage(s, id), said = heard(s, id), a = el('div', 'uname'), t = el('div'), q = el('small'), b = el('div', 'uhint'), h = el('div', 'uh', legendOf(id).group), d = el('span'), n = need.filter((c) => c in s.party.hp).length;
  a.innerHTML = rankSvg('SS'); q.append(el('i', '', L.alias)); t.append(el('b', '', '？？？'), q); a.append(t);
  for (const c of need) d.append(el('u', c in s.party.hp ? 'on' : '')); h.append(d, el('b', '', `${n}／${need.length}`)); b.append(h); if (said) b.append(el('p', '', `うわさ「${said}」`));
  b.append(el('small', '', k === 3 ? `${ruinOf(id).name}で、だれかが待っている！` : k === 2 ? 'あと1体……。影が、こちらを見ている' : k || said ? `${legendOf(id).group}を仲間にすると、なにかが起きる` : '里の人のうわさを聞くと、なにかわかるかもしれない')); p.style.setProperty('--key', L.c); p.replaceChildren(a, b);
}
export function plate(s, id, list, ghost) {
  let p = document.getElementById('unit'); if (!id) { p?.remove(); return; }
  if (!p) { p = el('div'); p.id = 'unit'; document.getElementById('top').append(p); }
  if (ghost) { ghostPlate(s, id, p); return; }
  const u = unitOf(s, id), a = el('div', 'uname'), b = el('div', 'uword'), t = el('div'), k = el('span', 'ukey'), r = s.party.order.indexOf(id);
  a.innerHTML = rankSvg(u.rank); t.append(el('b', '', u.name)); const q = el('small'); q.append(el('i', '', u.roleName), id === s.partner ? '相棒・' : '', r < 0 ? 'ひかえ' : POS[r]); if (bodies(s, id).length > 1) q.append(el('em', 'nth', `${nth(id)}体目`)); t.append(q);
  const lv = el('span', 'ulv', 'レベル'); lv.append(el('b', '', String(lvOf(s, id)))); a.append(t, lv);
  k.innerHTML = keySvg(id); const w = el('div', '', KEYS[id].name); w.append(el('p', '', KEYS[id].promise)); b.append(k, w); p.style.setProperty('--key', KEYS[id].color); p.replaceChildren(a, list ? power(s, id, true) : b);
}
export function teamPane(s, st, act, redraw) {
  const have = keysOf(s), all = Object.keys(KEYS), order = s.party.order, sel = st.sel, rest = all.filter((k) => !order.includes(k));
  const root = el('div', `team${st.pick ? ' picking' : ''}`), ring = el('div', 'tring'), info = power(s, sel), wait = el('div', 'twait');
  const put = (id, slot) => { st.pick = false; st.sel = id; act('place', id, slot); redraw(); };
  const tap = (id) => {
    if (st.pick && id !== sel) {
      const a = order.indexOf(sel), b = order.indexOf(id);
      if (a < 0 && b < 0) { sfx('back'); return; }                       // ひかえどうしは、かえる所がない
      return b >= 0 ? put(sel, b) : put(id, a);
    }
    sfx('turn', 1); st.pick = false; st.sel = id; redraw();
  };
  const face = (id, c) => {
    const b = btn('', () => tap(id), `${c}${id === sel ? ' on' : ''}`), im = el('img'); im.src = art.faces[faceKey(id, formOf(s, id))] || ''; im.alt = '';
    b.style.setProperty('--key', KEYS[id].color); b.append(im); b.insertAdjacentHTML('beforeend', rankSvg(unitOf(s, id).rank)); const lv = el('span', 'lvb', 'Lv'); lv.append(el('b', '', String(lvOf(s, id)))); b.append(lv, twin(s, id)); b.dataset.id = id; b.setAttribute('aria-label', `${unitOf(s, id).name}${nth(id) > 1 ? `（${nth(id)}体目）` : ''} レベル${lvOf(s, id)}`); b.setAttribute('aria-pressed', id === sel); return b;
  };
  order.forEach((id, i) => { const b = id ? face(id, 'tslot') : btn('', () => (st.pick || !order.includes(sel) ? put(sel, i) : sfx('back')), 'tslot free'), a = (-150 + i * 60) * Math.PI / 180; b.style.left = `${50 + Math.cos(a) * 35.5}%`; b.style.top = `${50 + Math.sin(a) * 35.5}%`; if (!id) b.setAttribute('aria-label', `${POS[i]}の、あいた枠`); ring.append(b); });
  const hub = el('div', 'thub'), go = btn(st.pick ? 'やめる' : '入れかえ', () => { sfx('ok'); st.pick = !st.pick; redraw(); }); hub.append(el('small', '', 'まえ'), go, el('small', '', 'うしろ')); ring.append(hub);
  const row = el('div', 'trow'); for (const id of [...sorted(s, have.filter((k) => !order.includes(k))), ...rest.filter((k) => !have.includes(k))]) if (have.includes(id)) row.append(face(id, 'tres')); else { const d = el('div', 'tres none'); d.innerHTML = keySvg(id, true); d.setAttribute('aria-label', 'まだ出会っていない仲間'); row.append(d); }
  wait.append(el('div', 'tnote', st.pick ? '入れかえる\n枠をタップ' : `ひかえ\n鍵 ${kindsOf(s).length}／${all.length}`), row);
  root.append(ring, info, wait); return root;
}

// ならべかえ。もう一度おすと、逆の順になる
function sortBar(s, act, redraw) {
  const now = SORTS[s.sort?.[0]] ? s.sort : ['got', false], bar = el('div', 'zsort'), ORDER = { lv: ['高い順', '低い順'], rank: ['高い順', '低い順'], name: ['あ→ん', 'ん→あ'], got: ['古い順', '新しい順'] }; bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'ならべかえ');
  for (const [k, t] of Object.entries(SORTS)) { const on = now[0] === k, b = btn('', () => { sfx('turn', 1); act('sort', [k, on ? !now[1] : false]); redraw(); document.querySelector('.zlist').scrollTop = 0; }, on ? 'on' : ''); b.append(el('b', '', k === 'got' ? '入手' : t), el('small', '', on ? ORDER[k][+now[1]] : '')); b.dataset.sort = k; b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', `${t}にならべる${on ? `（いま${ORDER[k][+now[1]]}。おすと逆になる）` : ''}`); bar.append(b); }
  return bar;
}
// 入手した妖の一覧。まだ出会っていない子は、鍵の影だけ
export function listPane(s, st, act, redraw) {
  const have = keysOf(s), all = Object.keys(KEYS), root = el('div', 'zukan'), g = el('div', 'zlist');
  root.append(el('div', 'tnote', `仲間になった妖　${kindsOf(s).length}／${all.length}${have.length > kindsOf(s).length ? `　ぜんぶで${have.length}体` : ''}`), sortBar(s, act, redraw), g);
  for (const id of [...sorted(s), ...all.filter((k) => !have.includes(k))]) {
    if (!have.includes(id)) { const d = el('div', 'zcard none'), k = el('span'); k.innerHTML = keySvg(id, true); const t = el('div'); t.append(el('b', '', '？？？')); if (legendOf(id)) { d.classList.add('shade'); if (UNITS[id].legend) d.classList.add('legend'); const im = el('img'); im.src = art.faces[`shade-${id}`] || ''; im.alt = '影'; k.replaceChildren(im); d.style.setProperty('--c', (LORDS[legendOf(id).id] || legendOf(id)).c); t.append(el('small', '', waiting(s).includes(id) ? `${ruinOf(id).name}で、${legendOf(id).rage ? '暴走中！' : '待っている！'}` : id === legendOf(id).id ? `${legendOf(id).group} ${legendGot(s, legendOf(id))}／${legendOf(id).need.length}` : legendOf(id).where[id])); if (id in LORDS && !waiting(s).includes(id)) { const L = legendOf(id); t.lastChild.replaceChildren(L.group + ' ', el('span', '', `${legendGot(s, L)}／${L.need.length}`)); } d.insertAdjacentHTML('beforeend', rankSvg(UNITS[id].rank)); } d.prepend(k, t); if (id in LORDS) { d.classList.add('lord', `s${stage(s, id)}`); if (st.ghost === id) d.classList.add('on'); d.setAttribute('role', 'button'); d.tabIndex = 0; d.setAttribute('aria-label', `${LORDS[id].alias}の影を見る`); d.onclick = () => { sfx('omen'); st.ghost = id; const y = g.scrollTop; redraw(); document.querySelector('.zlist').scrollTop = y; }; } g.append(d); continue; }
    const c = btn('', () => { sfx('turn', 1); st.sel = id; st.ghost = null; const y = g.scrollTop; redraw(); document.querySelector('.zlist').scrollTop = y; }, `zcard${id === st.sel && !st.ghost ? ' on' : ''}`), im = el('img'), t = el('div'), lv = el('small', '', `Lv ${lvOf(s, id)}`);
    im.src = art.faces[faceKey(id, formOf(s, id))] || ''; im.alt = ''; if (s.party.order.includes(id)) lv.append(el('i', '', '隊')); t.append(el('b', '', unitOf(s, id).name), lv); c.style.setProperty('--key', KEYS[id].color); c.append(im, t, twin(s, id)); c.insertAdjacentHTML('beforeend', rankSvg(unitOf(s, id).rank)); if (honkiWins(s, id)) c.append(el('i', 'crown', '本気')); c.dataset.id = id; g.append(c);
  }
  return root;
}
