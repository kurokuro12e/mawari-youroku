// 隊編成の画面。上=選んだ妖の大きな姿と名札、下=六つ輪（前3・後3）と能力、ひかえの仲間
import { KEYS, UNITS } from './data.js';
import { keysOf, unitStats } from './rules.js';
import { keySvg, rankSvg } from './keys.js';
import { WAZA } from './battleview.js';
import { sfx } from './audio.js';
import { art, btn, el } from './ui.js';

const POS = ['まえ・左', 'まえ・中', 'まえ・右', 'うしろ・右', 'うしろ・中', 'うしろ・左'];
// 上画面の名札
export function plate(s, id) {
  let p = document.getElementById('unit'); if (!id) { p?.remove(); return; }
  if (!p) { p = el('div'); p.id = 'unit'; document.getElementById('top').append(p); }
  const u = UNITS[id], a = el('div', 'uname'), b = el('div', 'uword'), t = el('div'), k = el('span', 'ukey'), r = s.party.order.indexOf(id);
  a.innerHTML = rankSvg(u.rank); t.append(el('b', '', u.name)); const q = el('small'); q.append(el('i', '', u.roleName), id === s.partner ? '相棒・' : '', r < 0 ? 'ひかえ' : POS[r]); t.append(q);
  const lv = el('span', 'ulv', 'レベル'); lv.append(el('b', '', String(s.lv))); a.append(t, lv);
  k.innerHTML = keySvg(id); const w = el('div', '', KEYS[id].name); w.append(el('p', '', KEYS[id].promise)); b.append(k, w); p.style.setProperty('--key', KEYS[id].color); p.replaceChildren(a, b);
}
export function teamPane(s, st, act, redraw) {
  const have = keysOf(s), all = Object.keys(KEYS), order = s.party.order, sel = st.sel, rest = all.filter((k) => !order.includes(k));
  const root = el('div', `team${st.pick ? ' picking' : ''}`), ring = el('div', 'tring'), info = el('div', 'tinfo'), wait = el('div', 'twait');
  const tap = (id) => {
    if (st.pick && id !== sel) {
      const inSel = order.includes(sel), inId = order.includes(id);
      if (!inSel && !inId) { sfx('back'); return; }                      // ひかえどうしは、かえる所がない
      st.pick = false; inId ? act('swap', sel, id) : act('swap', id, sel); redraw(); return;
    }
    sfx('turn', 1); st.pick = false; st.sel = id; redraw();
  };
  const face = (id, c) => {
    const b = btn('', () => tap(id), `${c}${id === sel ? ' on' : ''}`), im = el('img'); im.src = art.faces[id] || ''; im.alt = '';
    b.style.setProperty('--key', KEYS[id].color); b.append(im); b.insertAdjacentHTML('beforeend', rankSvg(UNITS[id].rank)); b.dataset.id = id; b.setAttribute('aria-label', UNITS[id].name); b.setAttribute('aria-pressed', id === sel); return b;
  };
  order.forEach((id, i) => { const b = face(id, 'tslot'), a = (-150 + i * 60) * Math.PI / 180; b.style.left = `${50 + Math.cos(a) * 35.5}%`; b.style.top = `${50 + Math.sin(a) * 35.5}%`; ring.append(b); });
  const hub = el('div', 'thub'), go = btn(st.pick ? 'やめる' : '入れかえ', () => { sfx('ok'); st.pick = !st.pick; redraw(); }); hub.append(el('small', '', 'まえ'), go, el('small', '', 'うしろ')); ring.append(hub);
  const u = UNITS[sel], t = unitStats(s, sel), hp = Math.round(t.max * s.party.hp[sel]), h = el('div', 'thp', 'HP'), bar = el('i'), fill = el('u'); fill.style.width = `${hp / t.max * 100}%`; bar.append(fill); h.append(el('b', '', `${hp}／${t.max}`), bar);
  const g = el('div', 'tstat'); for (const [n, v, m] of [['ちから', t.atk, 34], ['ようりょく', t.mag, 34], ['まもり', t.def, 26], ['すばやさ', t.spd, 40]]) { const r = el('div', '', n), k = el('i'), q = el('u'); q.style.width = `${Math.min(100, 8 + v / m * 92)}%`; k.append(q); r.append(el('b', '', String(Math.round(v))), k); g.append(r); }
  const w = el('div', 'tskill'); w.append(el('em', '', 'スキル'), el('b', '', u.waza.name), el('small', '', WAZA[u.waza.kind]));
  info.append(h, g, w);
  const row = el('div', 'trow'); for (const id of rest) if (have.includes(id)) row.append(face(id, 'tres')); else { const d = el('div', 'tres none'); d.innerHTML = keySvg(id, true); d.setAttribute('aria-label', 'まだ出会っていない仲間'); row.append(d); }
  wait.append(el('div', 'tnote', st.pick ? '入れかえる\n仲間をタップ' : `ひかえ\n鍵 ${have.length}／${all.length}本`), row);
  root.append(ring, info, wait); return root;
}
