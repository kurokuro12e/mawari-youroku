// ワープと「ちず」の画面（形は同じ）。上に いまのミッション、海の地図で土地にふれると、その土地の地図がひらき、場所の絵にふれて 飛ぶ先をえらぶ
import { el, btn, art } from './ui.js';
import { sfx } from './audio.js';
import { landmark } from './mapart.js';
import { MAPS } from './warpmaps.js';
import { CHART, LANDS } from './warp.js';
import * as Pins from './pins.js';

const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.500l2.900 6 6.600.900-4.800 4.600 1.200 6.500-5.900-3.100-5.900 3.100 1.200-6.500L2.500 9.400l6.600-.900z"/></svg>';
const PIN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a7.500 7.500 0 0 1 7.500 7.500C19.500 15 12 22 12 22S4.500 15 4.500 9.500A7.500 7.500 0 0 1 12 2z"/><circle cx="12" cy="9.500" r="2.800" fill="#fff"/></svg>';
const url = {}, pic = (id, open) => (url[id + open] ??= landmark(id, open).toDataURL());
const html = (tag, cls, s) => { const e = el(tag, cls); e.innerHTML = s; return e; };
// 札が重ならないよう、すこしずつ おしあう。p=[{x,y,w,h}]（x,y は札のまん中。ax,ay は本当の場所）
export function spread(p, W, H, n = 260) {
  for (let i = 0; i < n; i++) {
    if (i < n - 70) for (const a of p) { a.x += (a.ax - a.x) * 0.04; a.y += (a.ay - a.y) * 0.04; }      // さいごは おしあうだけ（重なりを のこさない）
    for (let j = 0; j < p.length; j++) for (let k = j + 1; k < p.length; k++) { const a = p[j], b = p[k], dx = b.x - a.x, dy = b.y - a.y, ox = (a.w + b.w) / 2 + 5 - Math.abs(dx), oy = (a.h + b.h) / 2 + 5 - Math.abs(dy); if (ox <= 0 || oy <= 0) continue; if (ox < oy) { const s = (dx < 0 ? -1 : 1) * ox / 2; a.x -= s; b.x += s; } else { const s = (dy < 0 || (dy === 0 && b.ay < a.ay) ? -1 : 1) * oy / 2; a.y -= s; b.y += s; } }
    for (const a of p) { a.x = Math.max(a.w / 2 + 3, Math.min(W - a.w / 2 - 3, a.x)); a.y = Math.max(a.h / 2 + 3, Math.min(H - a.h / 2 - 3, a.y)); }
  }
  return p;
}
// ミッションの札。ふれると、その目的地に ピンをとめる
export function missionCard(m, on, tap) {
  const b = btn('', () => tap(m), `wcard t-${m.key.split(':')[0]}${on ? ' on' : ''}`), t = el('span', 'wct'); t.append(el('b', '', m.title), el('span', '', m.goal));
  const p = el('small'); p.innerHTML = PIN; p.append(m.place || '場所は まだ わからない'); t.append(p); b.append(el('i', '', m.tag), t, el('em', '', on ? 'ピン中' : 'ピン')); if (m.lv) b.querySelector('.wct').insertBefore(el('u', '', `いま レベル${m.lv[0]} → めやす ${m.lv[1]}`), p); if (m.count && !m.ready) b.querySelector('.wct').insertBefore(el('u', '', `${m.count[0]}／${m.count[1]}`), p);
  if (m.team) b.querySelector('.wct').insertBefore(el('u', '', `いま レベル${m.team}`), p); b.dataset.key = m.key; b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', `${m.tag} ${m.title}。${m.goal}。${m.place}${on ? '（ピン中）' : ''}`); return b;
}
// w の中に地図を作る。o={data():{lands,missions,pin}, pin(key), me, title, go(行き先), close?(とじる。メニューの中では なし)}
function board(w, o) {
  const { me } = o; let { lands, missions, pin } = o.data(), now = null, pick = null, sheet = null; const mine = () => missions.find((m) => m.key === pin) || missions[0];
  const title = el('h2'), left = btn('', () => { sfx('back'); world(true); }, 'wback'), head = el('div', 'whead'), bar = btn('', () => { sfx('ok'); sheet ? shut() : choices(); }, 'wmis'), map = el('div', 'wmap'), foot = el('div', 'wfoot'); left.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M11 2 4 8l7 6z"/></svg>せかい'; head.append(left, title); if (o.close) head.append(btn('とじる', o.close, 'wx')); w.append(head, bar, map, foot);
  const face = () => { const f = el('span', 'wface'), i = el('img'); i.src = me.face; i.alt = 'いま ここ'; f.append(i); return f; }, land = (l) => { const i = el('img', `wisle${l.rust ? ' rust' : ''}`); i.src = art.faces[`map-${l.id}`]; i.alt = ''; i.draggable = false; return i; };
  const say = (t) => foot.replaceChildren(el('p', '', t)), landed = () => { const a = mine()?.spots[0], l = a && LANDS.find((q) => q.on(a.x)); return l ? { l, open: lands.find((q) => q.id === l.id) } : null; };
  function top() { const m = mine(); bar.replaceChildren(); if (!m) { bar.hidden = true; return; } const t = el('span', 'wmt'); t.append(el('b', '', m.goal), el('small', '', m.place)); bar.append(html('i', `t-${m.key.split(':')[0]}`, STAR), t, el('em', '', 'ミッション')); bar.setAttribute('aria-label', `いまのミッション ${m.goal}。ふれると、えらびなおせる`); }
  // ---- ミッションをえらぶ
  function shut() { sheet?.remove(); sheet = null; bar.classList.remove('open'); }
  function choices() { shut(); bar.classList.add('open'); sheet = el('div', 'wpick'); const l = el('div', 'wlist'); sheet.append(el('p', '', 'ふれた ミッションの 目的地に、ピンを とめるよ'), l); for (const m of missions) l.append(missionCard(m, m.key === mine().key, (q) => { sfx('orb'); o.pin(q.key); ({ lands, missions, pin } = o.data()); shut(); top(); const g = landed(); if (g?.open) island(g.open); else world(); })); map.append(sheet); l.querySelector('.on')?.scrollIntoView({ block: 'nearest' }); }
  // ---- 海の地図
  function world(from) {
    const was = now; now = pick = null; shut(); title.textContent = o.title; left.hidden = true; map.className = `wmap sea${from ? ' out' : ''}`; map.replaceChildren(); const W = map.clientWidth, H = map.clientHeight, sv = html('div', 'wroute', `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${lands.filter((l) => l.id !== 'meguri' && CHART[l.id]).map((l) => l.knot ? `<path class="k" d="M${CHART.meguri[0]} ${CHART.meguri[1]}L${CHART[l.id][0]} ${CHART[l.id][1]}"/>` : `<path d="M${CHART.meguri[0]} ${CHART.meguri[1] + 13}Q${(CHART.meguri[0] + CHART[l.id][0]) / 2} ${Math.max(CHART.meguri[1] + 13, CHART[l.id][1]) + 2} ${CHART[l.id][0]} ${CHART[l.id][1]}"/>`).join('')}</svg>`); map.append(sv);
    for (const [id, [cx, cy, cw]] of Object.entries(CHART)) {
      const l = lands.find((q) => q.id === id); if (!l) { const c = el('span', 'wfog', '？'); c.style.cssText = `left:${cx}%;top:${cy}%`; c.setAttribute('aria-label', 'まだ見ぬ場所'); map.append(c); continue; }
      const [, , mw, mh] = MAPS[id], pw = Math.min(W * cw / 100, H * cw / 100 * 0.62), b = btn('', () => { sfx('turn', 1); map.style.setProperty('--ox', `${cx}%`); map.style.setProperty('--oy', `${cy}%`); map.classList.add('in'); setTimeout(() => w.isConnected && island(l), 210); }, 'wl'); b.dataset.land = id; b.style.cssText = `left:${cx}%;top:${cy}%;width:${Math.max(92, pw)}px`; const box = el('span', 'wpic'); box.style.cssText = `width:${pw}px;height:${pw * mh / mw}px`; box.append(land(l));
      if (l.here) { const f = face(); if (me.on) f.style.cssText = `left:${(me.x - MAPS[id][0]) / mw * 100}%;top:${(me.z - MAPS[id][1]) / mh * 100}%`; else f.style.cssText = 'left:50%;top:46%'; box.append(f); } b.append(box, el('b', '', l.name)); if (l.goal) box.append(html('em', 'wgoal', `${STAR}もくてき`)); b.setAttribute('aria-label', `${l.name}${l.here ? '（いま ここ）' : ''}${l.goal ? '（もくてき）' : ''}`); if (was === l) b.classList.add('was'); map.append(b); { const t = b.querySelector('b'), c = W * cx / 100, h = t.offsetWidth / 2 + 5, d = Math.max(h, Math.min(W - h, c)) - c; if (d) t.style.left = `${d}px`; }
    }
    const g = landed(); say(g && !g.open ? `${g.l.name}へは ${mine().way || 'まだ 行けない'}` : '行きたい土地に ふれてね');
  }
  // ---- 土地の地図
  function island(l) {
    now = l; pick = null; shut(); title.textContent = l.name; left.hidden = lands.length < 2; map.className = 'wmap land'; map.replaceChildren(); say('行きたい場所に ふれてね'); const W = map.clientWidth, H = map.clientHeight, [x0, z0, mw, mh] = MAPS[l.id], k = Math.min((W - 8) / mw, (H - 12) / mh, 6.4), ix = (W - mw * k) / 2, iy = (H - mh * k) / 2, X = (x) => ix + (x - x0) * k, Y = (z) => iy + (z - z0) * k, im = land(l); im.style.cssText = `left:${ix}px;top:${iy}px;width:${mw * k}px;height:${mh * k}px`; map.append(im);
    const list = l.stops.map((q) => ({ q, ax: X(q.px ?? q.x), ay: Y(q.pz ?? q.z) })), sv = html('div', 'wline', ''); map.append(sv);
    for (const o of list) { const { q } = o, b = btn('', () => { sfx('turn', 2); choose(o); }, `wpin${q.open ? '' : ' no'}${q.goal ? ' goal' : ''}`), i = el('img'); i.src = pic(q.id, q.open); i.alt = ''; i.draggable = false; b.append(i, el('b', '', q.open ? q.name : '？？？')); if (q.goal) b.append(html('em', '', STAR)); b.disabled = !q.open; if (!q.open) b.setAttribute('aria-label', 'まだ 行ったことのない場所'); o.b = b; map.append(b); }
    for (const o of list) { o.w = o.b.offsetWidth; o.h = o.b.offsetHeight; o.x = o.ax; o.y = o.ay; } if (l.here && me.on) { const f = face(); f.classList.add('at'); map.append(f); list.push({ b: f, q: {}, me: true, ax: X(me.x), ay: Y(me.z), x: X(me.x) + 0.3, y: Y(me.z) + 1, w: 46, h: 48 }); } for (const a of (mine()?.spots || []).map(Pins.outside).filter((a) => l.id === LANDS.find((q) => q.on(a.x))?.id).slice(0, 3)) { const f = html('span', 'wflag', STAR); f.setAttribute('aria-label', 'もくてきの場所'); map.append(f); list.push({ b: f, q: {}, pin: true, ax: X(a.x), ay: Y(a.z), x: X(a.x) + 0.2, y: Y(a.z) - 0.4, w: 32, h: 34 }); } spread(list, W, H); for (const o of list) { o.b.style.left = `${o.x}px`; o.b.style.top = `${o.y}px`; }
    sv.innerHTML = `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true">${list.filter((o) => Math.hypot(o.x - o.ax, o.y - o.ay) > 20).map((o) => `<path class="a" d="M${o.ax} ${o.ay}L${o.x} ${o.y}"/><path d="M${o.ax} ${o.ay}L${o.x} ${o.y}"/><circle cx="${o.ax}" cy="${o.ay}" r="5"/>`).join('')}</svg>`;
    const g = list.find((o) => o.q.goal && o.q.open); if (g) choose(g); else if (!l.goal) { const k = landed(); if (k && k.l.id !== l.id) say(k.open ? `もくてきは ${k.l.name}。左上の「せかい」から えらべる` : `もくてきは ${k.l.name}。${mine().way}`); }
  }
  function choose(c) { pick = c; for (const b of map.querySelectorAll('.wpin')) { b.classList.toggle('on', b === c.b); b.setAttribute('aria-pressed', b === c.b); } const t = el('div', 'wto'); t.append(el('small', '', now.name), el('b', '', c.q.name)); foot.replaceChildren(t, btn('ワープ！', () => { sfx('ok'); o.go(pick.q); }, 'wgo')); }
  const again = () => { if (!w.isConnected) { removeEventListener('resize', again); return; } const on = !!sheet; shut(); now ? island(now) : world(); if (on) choices(); }; addEventListener('resize', again);
  top(); const g = landed(), home = lands.find((l) => l.here); if (lands.length < 2) island(lands[0]); else if (o.near && home) island(home); else world(); if (!g) bar.classList.add('none');
  return { back() { if (sheet) { sfx('back'); shut(); return true; } if (now && lands.length > 1) { sfx('back'); world(true); return true; } return false; }, end() { removeEventListener('resize', again); } };
}
// ワープ。えらんだ所 {x,z,rot,name} か、やめたら null。me=主人公 {face,x,z,on}
export function warpSheet(o) {
  return new Promise((done) => {
    const w = el('div'); w.id = 'warp'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-label', 'ワープ'); let ending = false, b = null;
    const end = (v) => { if (ending) return; ending = true; removeEventListener('keydown', key, true); b.end(); w.classList.add('bye'); setTimeout(() => { w.remove(); done(v); }, v ? 60 : 160); }, key = (e) => { if (e.code === 'Escape') { e.stopPropagation(); if (!b.back()) { sfx('back'); end(null); } } };
    (document.getElementById('app') || document.body).append(w); b = board(w, { ...o, title: 'どこへ ワープする？', go: end, close: () => { sfx('back'); end(null); } }); addEventListener('keydown', key, true);
  });
}
// メニューの「ちず」。同じ形を、メニューの中に入れる
export function mapSheet(o) { const w = el('div', 'inmenu'); w.id = 'warp'; w.setAttribute('aria-label', 'ちず'); requestAnimationFrame(() => w.isConnected && !w.firstChild && board(w, { ...o, title: 'ちず', near: true })); return w; }
