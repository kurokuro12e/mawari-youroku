// そめいろ村の 色まぜ。かめを1つか2つ えらぶと、布の色が その場でかわる。ちがっていても 何度でも やりなおせる
import { DYES, mixOf } from './goshiki.js';
const el = (t, c = '', x = '') => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; };
const CLOTH = (c) => `<svg viewBox="0 0 200 112" aria-hidden="true"><path d="M10 14h180" stroke="#653c2a" stroke-width="8" stroke-linecap="round"/><path d="M28 14h144v74q-18 12-36 0t-36 0-36 0-36 0z" fill="${c}" stroke="#241a3c" stroke-width="4" stroke-linejoin="round"/><path d="M28 70q18 12 36 0t36 0 36 0 36 0" fill="none" stroke="#fff7e4" stroke-width="5"/><g fill="none" stroke="#fff7e4" stroke-width="5"><circle cx="64" cy="42" r="10"/><circle cx="100" cy="42" r="10"/><circle cx="136" cy="42" r="10"/></g><path d="M36 20v44" stroke="#fff" stroke-opacity=".35" stroke-width="6" stroke-linecap="round"/></svg>`;
const JAR = (c) => `<svg viewBox="0 0 80 72" aria-hidden="true"><path d="M14 22C2 34 4 62 24 67h32c20-5 22-33 10-45z" fill="#c88a52" stroke="#241a3c" stroke-width="4"/><path d="M9 41q31 12 62 0" fill="none" stroke="#fff7e4" stroke-width="5"/><ellipse cx="40" cy="20" rx="29" ry="12" fill="${c}" stroke="#241a3c" stroke-width="4"/><path d="M22 18q8-6 18-6" stroke="#fff" stroke-opacity=".7" stroke-width="4" fill="none" stroke-linecap="round"/></svg>`;
// ask={ text, want }。正しい色を染めたら おわる。miss(色の名) は、ちがった時の せりふ
export function dyeing({ sheet, sfx }, ask, miss) {
  return new Promise((done) => {
    const on = [], box = el('div', 'dye'), cloth = el('div', 'dcloth'), name = el('b', 'dname'), jars = el('div', 'djars'), go = el('button', 'dgo main', 'この色で そめる！');
    const paint = () => { const m = on.length ? mixOf(on) : null; cloth.innerHTML = CLOTH(m ? m[1] : '#fdf6e6'); name.textContent = m ? m[0] : 'まっ白な 布'; go.disabled = !m; for (const b of jars.children) b.setAttribute('aria-pressed', String(on.includes(b.dataset.k))); };
    for (const [k, d] of Object.entries(DYES)) { const b = el('button', 'djar'); b.type = 'button'; b.dataset.k = k; b.innerHTML = JAR(d.color); b.append(el('span', '', d.name)); b.onclick = () => { const i = on.indexOf(k); if (i >= 0) on.splice(i, 1); else { if (on.length > 1) on.shift(); on.push(k); } sfx('splash'); paint(); }; jars.append(b); }
    go.type = 'button'; go.onclick = async () => { const m = mixOf(on), ok = [...on].sort().join('') === ask.want; go.disabled = true; sfx(ok ? 'clear' : 'no'); if (ok) { cloth.classList.add('done'); setTimeout(() => done(m), 900); return; } await miss(m[0]); go.disabled = false; };
    box.append(el('p', 'dask', ask.text), cloth, name, jars, go); sheet(box); paint();
  });
}
