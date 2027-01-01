// ワープの画面。土地を絵の札でならべ、えらんだ土地の 行き先を ボタンで出す
import { el, btn, art } from './ui.js';
import { sfx } from './audio.js';

const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.500l2.900 6 6.600.900-4.800 4.600 1.200 6.500-5.900-3.100-5.900 3.100 1.200-6.500L2.500 9.400l6.600-.900z"/></svg>';
// えらんだ所 {x,z,rot,name} か、やめたら null
export function warpSheet(lands, more) {
  return new Promise((done) => {
    const w = el('div'); w.id = 'warp'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-label', 'ワープ'); let open = (lands.find((l) => l.goal && !l.here) || lands.find((l) => l.here) || lands[0]).id;
    const end = (v) => { if (w.dataset.end) return; w.dataset.end = 1; removeEventListener('keydown', key, true); w.classList.add('bye'); setTimeout(() => { w.remove(); done(v); }, v ? 60 : 160); }, key = (e) => { if (e.code === 'Escape') { e.stopPropagation(); sfx('back'); end(null); } };
    const head = el('div', 'whead'), body = el('div', 'wbody'); head.append(el('h2', '', 'どこへ ワープする？'), btn('とじる', () => { sfx('back'); end(null); }));
    const draw = (jump) => {
      body.replaceChildren(...lands.map((l) => {
        const c = el('section', `wland${open === l.id ? ' on' : ''}${l.here ? ' here' : ''}`), b = btn('', () => { sfx('turn', 1); open = open === l.id ? null : l.id; draw(true); }, 'wtop'), t = el('span', 'wname'); c.dataset.land = l.id;
        const im = el('img'); im.src = art.faces[`warp-${l.id}`]; im.alt = ''; im.draggable = false; b.append(im); t.append(el('b', '', l.name), el('small', '', l.sub)); b.append(t); b.setAttribute('aria-expanded', open === l.id);
        if (l.here) b.append(el('em', 'wnow', 'いま ここ')); if (l.goal) { const g = el('em', 'wgoal'); g.innerHTML = STAR; g.append('もくてき'); b.append(g); } c.append(b);
        if (open === l.id) { const g = el('div', 'wstops'); for (const q of l.stops) { const k = btn('', () => { sfx('ok'); end(q); }, `wstop${q.goal ? ' goal' : ''}`); if (q.goal) k.innerHTML = STAR; k.append(el('span', '', q.open ? q.name : '？？？')); k.disabled = !q.open; if (!q.open) k.setAttribute('aria-label', 'まだ 行ったことのない場所'); g.append(k); } c.append(g); }
        return c;
      }), ...(more ? [el('p', 'wmore', more)] : [])); if (jump) body.querySelector('.on')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    };
    draw(); w.append(head, body); (document.getElementById('app') || document.body).append(w); body.querySelector('.on')?.scrollIntoView({ block: 'nearest' }); addEventListener('keydown', key, true);
  });
}
