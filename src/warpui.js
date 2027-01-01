// ワープの画面。海の地図で土地にふれると、その土地の地図がひらき、場所の絵にふれて 飛ぶ先をえらぶ
import { el, btn, art } from './ui.js';
import { sfx } from './audio.js';
import { landmark } from './mapart.js';
import { MAPS } from './warpmaps.js';
import { CHART } from './warp.js';

const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.500l2.900 6 6.600.900-4.800 4.600 1.200 6.500-5.900-3.100-5.900 3.100 1.200-6.500L2.500 9.400l6.600-.900z"/></svg>';
const url = {}, pic = (id, open) => (url[id + open] ??= landmark(id, open).toDataURL());
const html = (tag, cls, s) => { const e = el(tag, cls); e.innerHTML = s; return e; };
// 札が重ならないよう、すこしずつ おしあう。p=[{x,y,w,h}]（x,y は札のまん中。ax,ay は本当の場所）
export function spread(p, W, H, n = 260) {
  for (let i = 0; i < n; i++) {
    for (const a of p) { a.x += (a.ax - a.x) * 0.04; a.y += (a.ay - a.y) * 0.04; }
    for (let j = 0; j < p.length; j++) for (let k = j + 1; k < p.length; k++) { const a = p[j], b = p[k], dx = b.x - a.x, dy = b.y - a.y, ox = (a.w + b.w) / 2 + 5 - Math.abs(dx), oy = (a.h + b.h) / 2 + 5 - Math.abs(dy); if (ox <= 0 || oy <= 0) continue; if (ox < oy) { const s = (dx < 0 ? -1 : 1) * ox / 2; a.x -= s; b.x += s; } else { const s = (dy < 0 || (dy === 0 && b.ay < a.ay) ? -1 : 1) * oy / 2; a.y -= s; b.y += s; } }
    for (const a of p) { a.x = Math.max(a.w / 2 + 3, Math.min(W - a.w / 2 - 3, a.x)); a.y = Math.max(a.h / 2 + 3, Math.min(H - a.h / 2 - 3, a.y)); }
  }
  return p;
}
// えらんだ所 {x,z,rot,name} か、やめたら null。me=主人公 {face,x,z,rust}
export function warpSheet(lands, me) {
  return new Promise((done) => {
    const w = el('div'); w.id = 'warp'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-label', 'ワープ'); let now = null, pick = null, ending = false;
    const end = (v) => { if (ending) return; ending = true; removeEventListener('keydown', key, true); removeEventListener('resize', again); w.classList.add('bye'); setTimeout(() => { w.remove(); done(v); }, v ? 60 : 160); };
    const back = () => { sfx('back'); if (now && lands.length > 1) world(true); else end(null); }, key = (e) => { if (e.code === 'Escape') { e.stopPropagation(); back(); } };
    const title = el('h2'), left = btn('', back, 'wback'), head = el('div', 'whead'), map = el('div', 'wmap'), foot = el('div', 'wfoot'); left.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M11 2 4 8l7 6z"/></svg>せかい'; head.append(left, title, btn('とじる', () => { sfx('back'); end(null); }, 'wx')); w.append(head, map, foot);
    const face = () => { const f = el('span', 'wface'), i = el('img'); i.src = me.face; i.alt = 'いま ここ'; f.append(i); return f; }, land = (l) => { const i = el('img', `wisle${l.rust ? ' rust' : ''}`); i.src = art.faces[`map-${l.id}`]; i.alt = ''; i.draggable = false; return i; };
    // ---- 海の地図
    function world(from) {
      const was = now; now = pick = null; title.textContent = 'どこへ ワープする？'; left.hidden = true; map.className = `wmap sea${from ? ' out' : ''}`; map.replaceChildren(); const W = map.clientWidth, H = map.clientHeight, sv = html('div', 'wroute', `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${lands.filter((l) => l.id !== 'meguri' && CHART[l.id]).map((l) => l.knot ? `<path class="k" d="M${CHART.meguri[0]} ${CHART.meguri[1]}L${CHART[l.id][0]} ${CHART[l.id][1]}"/>` : `<path d="M${CHART.meguri[0]} ${CHART.meguri[1] + 13}Q${(CHART.meguri[0] + CHART[l.id][0]) / 2} ${Math.max(CHART.meguri[1] + 13, CHART[l.id][1]) + 2} ${CHART[l.id][0]} ${CHART[l.id][1]}"/>`).join('')}</svg>`); map.append(sv);
      for (const [id, [cx, cy, cw]] of Object.entries(CHART)) {
        const l = lands.find((q) => q.id === id); if (!l) { const c = el('span', 'wfog', '？'); c.style.cssText = `left:${cx}%;top:${cy}%`; c.setAttribute('aria-label', 'まだ見ぬ場所'); map.append(c); continue; }
        const [, , mw, mh] = MAPS[id], pw = Math.min(W * cw / 100, H * cw / 100 * 0.62), b = btn('', () => { sfx('turn', 1); map.style.setProperty('--ox', `${cx}%`); map.style.setProperty('--oy', `${cy}%`); map.classList.add('in'); setTimeout(() => !ending && island(l), 210); }, 'wl'); b.dataset.land = id; b.style.cssText = `left:${cx}%;top:${cy}%;width:${Math.max(92, pw)}px`; const box = el('span', 'wpic'); box.style.cssText = `width:${pw}px;height:${pw * mh / mw}px`; box.append(land(l));
        if (l.here) { const f = face(); if (me.on) f.style.cssText = `left:${(me.x - MAPS[id][0]) / mw * 100}%;top:${(me.z - MAPS[id][1]) / mh * 100}%`; else f.style.cssText = 'left:50%;top:46%'; box.append(f); } b.append(box, el('b', '', l.name)); if (l.goal) box.append(html('em', 'wgoal', `${STAR}もくてき`)); b.setAttribute('aria-label', `${l.name}${l.here ? '（いま ここ）' : ''}${l.goal ? '（もくてき）' : ''}`); if (was === l) b.classList.add('was'); map.append(b); { const t = b.querySelector('b'), c = W * cx / 100, h = t.offsetWidth / 2 + 5, d = Math.max(h, Math.min(W - h, c)) - c; if (d) t.style.left = `${d}px`; }
      }
      foot.replaceChildren(el('p', '', '行きたい土地に ふれてね'));
    }
    // ---- 土地の地図
    function island(l) {
      now = l; pick = null; title.textContent = l.name; left.hidden = lands.length < 2; map.className = 'wmap land'; map.replaceChildren(); foot.replaceChildren(el('p', '', '行きたい場所に ふれてね')); const W = map.clientWidth, H = map.clientHeight, [x0, z0, mw, mh] = MAPS[l.id], k = Math.min((W - 8) / mw, (H - 12) / mh, 6.4), ix = (W - mw * k) / 2, iy = (H - mh * k) / 2, X = (x) => ix + (x - x0) * k, Y = (z) => iy + (z - z0) * k, im = land(l); im.style.cssText = `left:${ix}px;top:${iy}px;width:${mw * k}px;height:${mh * k}px`; map.append(im);
      const list = l.stops.map((q) => ({ q, ax: X(q.px ?? q.x), ay: Y(q.pz ?? q.z) })), sv = html('div', 'wline', ''); map.append(sv);
      for (const o of list) { const { q } = o, b = btn('', () => { sfx('turn', 2); choose(o); }, `wpin${q.open ? '' : ' no'}${q.goal ? ' goal' : ''}`), i = el('img'); i.src = pic(q.id, q.open); i.alt = ''; i.draggable = false; b.append(i, el('b', '', q.open ? q.name : '？？？')); if (q.goal) b.append(html('em', '', STAR)); b.disabled = !q.open; if (!q.open) b.setAttribute('aria-label', 'まだ 行ったことのない場所'); o.b = b; map.append(b); }
      for (const o of list) { o.w = o.b.offsetWidth; o.h = o.b.offsetHeight; o.x = o.ax; o.y = o.ay; } if (l.here && me.on) { const f = face(); f.classList.add('at'); map.append(f); list.push({ b: f, q: {}, me: true, ax: X(me.x), ay: Y(me.z), x: X(me.x) + 0.3, y: Y(me.z) + 1, w: 46, h: 48 }); } spread(list, W, H); for (const o of list) { o.b.style.left = `${o.x}px`; o.b.style.top = `${o.y}px`; }
      sv.innerHTML = `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true">${list.filter((o) => Math.hypot(o.x - o.ax, o.y - o.ay) > 20).map((o) => `<path class="a" d="M${o.ax} ${o.ay}L${o.x} ${o.y}"/><path d="M${o.ax} ${o.ay}L${o.x} ${o.y}"/><circle cx="${o.ax}" cy="${o.ay}" r="5"/>`).join('')}</svg>`;
      const g = list.find((o) => o.q.goal && o.q.open); if (g) choose(g);
    }
    function choose(o) { pick = o; for (const b of map.querySelectorAll('.wpin')) { b.classList.toggle('on', b === o.b); b.setAttribute('aria-pressed', b === o.b); } const t = el('div', 'wto'); t.append(el('small', '', now.name), el('b', '', o.q.name)); foot.replaceChildren(t, btn('ワープ！', () => { sfx('ok'); end(pick.q); }, 'wgo')); }
    const again = () => (now ? island(now) : world()); (document.getElementById('app') || document.body).append(w); addEventListener('keydown', key, true); addEventListener('resize', again); if (lands.length > 1) world(); else island(lands[0]);
  });
}
