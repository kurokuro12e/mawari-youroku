// 回復の道具を「だれに使うか」えらぶ画面。メニューと戦いで、同じ見た目。顔・名前・いまのHP・使ったあとのHPが見える
import { btn, el } from './ui.js';
import { sfx } from './audio.js';

// list=[{ key, face, name, hp, max, gain, tag（使えないわけ。あれば押せない） }] o={ art, title, sub, back, tap(key) }
export function whom(list, o) {
  const w = el('div', 'whom'), h = el('div', 'whead2'), t = el('div'), g = el('div', 'wgrid'); h.innerHTML = o.art || ''; t.append(el('b', '', o.title), el('small', '', o.sub)); h.append(t, btn('もどる', () => { sfx('back'); o.back(); })); w.append(h, g);
  for (const q of list) {
    const c = btn('', () => o.tap(q.key)), f = el('span', 'mface'), im = el('img'), n = el('b', '', q.name), v = el('em', '', q.tag || `${Math.ceil(q.hp)}／${Math.round(q.max)}`), bar = el('i'), on = el('u'), up = el('s'); im.src = q.face || ''; im.alt = ''; f.append(im);
    on.style.width = `${q.hp / q.max * 100}%`; if (q.hp / q.max < 0.35) on.className = 'low'; bar.append(on); if (!q.tag && q.gain > 0) { up.style.width = `${q.gain / q.max * 100}%`; bar.append(up); }
    c.append(f, n, v, bar); if (!q.tag) c.append(el('small', 'up', `+${Math.max(1, Math.round(q.gain))}`)); c.dataset.key = q.key; c.disabled = !!q.tag; c.setAttribute('aria-label', `${q.name} HP ${Math.ceil(q.hp)}／${Math.round(q.max)} ${q.tag || `${Math.round(q.gain)}かいふくする`}`); g.append(c);
  }
  return w;
}
