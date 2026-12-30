// 読み込み画面。六つ輪の灯りが、進んだ分だけともる。短い読み込みでは出さない
import { KEYS } from './data.js';

const TIPS = ['輪をまわすと、前で戦う3体が入れかわる。', 'わざをえらんでいる間も、戦いは進んでいる。', '妖のうしろから近づくと、先手がとれる。', '仲間になった妖は、約束の証に鍵をくれる。', '妖は、レベル15と30で姿がかわることがある。', '進化しない「タネ」の妖にも、とくいなことがある。', '高い所にのぼると、遠くの目印が見つけやすい。', '水の中では、少しゆっくりになる。'];
const COL = Object.values(KEYS).slice(0, 6).map((k) => k.color), $ = (id) => document.getElementById(id);
let tip = Math.floor(Math.random() * TIPS.length), box = null;

export function paint(p, note) {
  if (!box) return; const n = Math.min(1, Math.max(0, p));
  box.querySelectorAll('.lamp').forEach((e, i) => { e.style.opacity = Math.min(1, Math.max(0, n * 6 - i)); });
  box.querySelector('.arc').style.strokeDashoffset = 100 - n * 100; $('pct').textContent = Math.round(n * 100);
  if (note) box.querySelector('.ltip').textContent = note;
}
export function open(first) {
  if (!box) {
    box = $('loading'); tip = (tip + 1) % TIPS.length;
    const dot = (i, c, k) => { const a = (i * 60 - 90) * Math.PI / 180; return `<circle class="${k}" cx="${60 + 40 * Math.cos(a)}" cy="${60 + 40 * Math.sin(a)}" r="10.500" fill="${c}"/>`; };
    box.innerHTML = `<svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="40" fill="none" stroke="#15142c" stroke-width="13"/><circle class="arc" cx="60" cy="60" r="40" fill="none" stroke="#f2b638" stroke-width="6" pathLength="100" stroke-dasharray="100" stroke-dashoffset="100" transform="rotate(-90 60 60)"/><g stroke="#15142c" stroke-width="4">${COL.map((c, i) => dot(i, '#4b4a7c', 'base') + dot(i, c, 'lamp')).join('')}</g></svg><p>${first ? '灯りをともしています' : '妖をよんでいます'}… <span id="pct">0</span>%</p><p class="ltip">${TIPS[tip]}</p><button hidden>もう一度読みこむ</button>`;
  }
  box.hidden = false; box.querySelector('button').hidden = true; paint(0);
}
export function close() { if (box) { box.hidden = true; box = null; } }
// 読めなかったとき。ボタンが押されるまで待つ
export function retry() {
  return new Promise((r) => { const b = box.querySelector('button'); box.querySelector('.ltip').textContent = '読みこめませんでした。電波のとどく所で、もう一度ためしてください。'; b.hidden = false; b.onclick = () => { b.hidden = true; r(); }; });
}
