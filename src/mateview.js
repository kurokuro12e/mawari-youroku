// ともだちの主人公・名札・ひとことと、「ふたりで あそぶ」の画面
import * as THREE from 'three';
import { $, btn, el, sheet, toast } from './ui.js';
import { sfx } from './audio.js';
import { heightAt } from './world.js';
import { CALLS } from './coop.js';
import { cleanCode, SIZE } from './link.js';

// 服の青緑を、だいだいに染めかえる。ふたりの見分けがつくように
export function dye(root) {
  root.traverse((o) => { const c = o.isMesh && o.geometry.attributes.color; if (!c || c.itemSize < 3) return; const n = c.clone(); for (let i = 0; i < c.count; i++) { const r = c.getX(i), g = c.getY(i), b = c.getZ(i); if (g > r * 1.7 && b > r * 1.7 && Math.abs(g - b) < 0.5 * Math.max(g, b)) n.setXYZ(i, Math.min(1, Math.max(g, b) * 2.6), Math.max(g, b) * 0.85, r * 0.6); } o.geometry = o.geometry.clone(); o.geometry.setAttribute('color', n); });
}
const card = (text, bg, ink, w = 512) => { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = w; c.height = 112; g.font = '900 60px Mawari, sans-serif'; const m = Math.min(w - 20, g.measureText(text).width + 64); g.lineWidth = 9; g.strokeStyle = '#2a1626'; g.fillStyle = bg; g.beginPath(); g.roundRect((w - m) / 2, 8, m, 92, 40); g.fill(); g.stroke(); g.fillStyle = ink; g.textAlign = 'center'; g.fillText(text, w / 2, 76, w - 60); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
const sprite = (order) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false, fog: false })); s.center.set(0.5, 0); s.renderOrder = order; s.visible = false; return s; };

export const calls = CALLS;
export class Mate {
  constructor(person) { this.o = person; this.tag = sprite(8); this.bub = sprite(9); person.obj.add(this.tag, this.bub); person.obj.visible = false; this.p = null; this.rot = 0; this.say = 0; }
  name(n) { this.tag.material.map?.dispose(); this.tag.material.map = card(n, '#ff9a4a', '#2a1626'); this.tag.material.needsUpdate = true; }
  call(n) { this.put(CALLS[n], 3.5); }
  put(text, sec) { this.bub.material.map?.dispose(); this.bub.material.map = card(text, '#fffaf0', '#2a1626', 640); this.bub.material.needsUpdate = true; this.say = sec; }
  // q: 届いた位置。すこし遅れてなめらかに追う。離れすぎたら、その場へ
  update(dt, q, me, away) {
    const on = !!q && !away; if (on) {
      const p = (this.p ??= { x: q.x, z: q.z }), dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz); if (d > 7) { p.x = q.x; p.z = q.z; this.fall = true; } else { const k = Math.min(1, dt * 9); p.x += dx * k; p.z += dz * k; }
      this.rot += Math.atan2(Math.sin(q.r - this.rot), Math.cos(q.r - this.rot)) * Math.min(1, dt * 11);
      const far = Math.hypot(p.x - me.x, p.z - me.z), o = this.o.obj, y = heightAt(p.x, p.z); o.visible = far < 90; if (!o.visible) return; o.position.set(p.x, this.fall ? y : o.position.y + (y - o.position.y) * Math.min(1, dt * 14), p.z); this.fall = false; o.rotation.y = this.rot;
      const mv = q.a === 2 ? 'run' : q.a === 1 || d > 0.5 ? 'walk' : 'idle'; this.o.play(mv, 0.14); this.o.update(dt);
      const s = Math.max(1, Math.min(3.4, far / 8)); this.tag.visible = true; this.tag.scale.set(1.75 * s, 0.383 * s, 1); this.tag.position.y = 1.72; this.say -= dt; this.bub.visible = this.say > 0; this.bub.scale.set(2.3 * s, 0.4 * s, 1); this.bub.position.y = 1.78 + 0.4 * s;
    } else { this.o.obj.visible = false; this.p = null; }
  }
}

const icon = '<svg viewBox="0 0 40 26" aria-hidden="true"><circle cx="13" cy="8" r="6"/><path d="M3 24c0-7 4-10 10-10s10 3 10 10z"/><circle cx="28" cy="9" r="5.200" class="m"/><path class="m" d="M20 24c0-6 3-9 8-9s9 3 9 9z"/></svg>';
export function chip(text, k = '') { const c = $('mate'); if (c.dataset.t === text + k) return; c.dataset.t = text + k; c.className = k; c.innerHTML = icon; c.append(el('span', '', text)); }
const page = (title, ...n) => { const c = el('div', 'choices duo'); c.append(el('p', '', title), ...n); sheet(c); };
const two = (...b) => { const d = el('div', 'two'); d.append(...b); return d; };
const note = (t) => el('small', 'dnote', t);
export const start = () => new Promise((r) => page('ふたりで あそぶ', btn('部屋をつくる', () => { sfx('ok'); r('open'); }, 'main'), btn('部屋にはいる', () => { sfx('ok'); r('join'); }), btn('やめる', () => { sfx('back'); r(null); }), note('ともだちと、同じ世界を歩いて いっしょに戦えます。スマホどうしを直接つなぎ、記録は それぞれのスマホに残ります。知っている人とだけ、つないでください。')));
export const asking = (now = '') => new Promise((r) => {
  const f = el('form', 'choices namebox duo'), i = el('input', 'code'), go = el('button', 'main', 'はいる'), back = btn('もどる', () => { sfx('back'); r(null); }); back.type = 'button'; go.type = 'submit'; i.value = now; i.maxLength = 12; i.autocomplete = 'off'; i.autocapitalize = 'characters'; i.spellcheck = false; i.enterKeyHint = 'go'; i.placeholder = '6文字'; i.setAttribute('aria-label', '部屋コード');
  f.onsubmit = (e) => { e.preventDefault(); const v = cleanCode(i.value); if (v.length !== SIZE) { toast('部屋コードは6文字です'); return i.focus(); } i.blur(); sfx('ok'); r(v); }; f.append(el('p', '', 'ともだちの部屋コードを入れてください'), i, go, back); sheet(f);
});
export const busy = (text, stop) => page(text, btn('やめる', () => { sfx('back'); stop(); }));
export const room = (code) => new Promise((r) => {
  const send = btn('コードをおくる', async () => { sfx('ok'); const t = `「カギキングの里」の部屋コード: ${code}`; try { if (navigator.share) await navigator.share({ text: t }); else { await navigator.clipboard.writeText(code); toast('コードをコピーしました'); } } catch (e) { if (e.name !== 'AbortError') toast('送れませんでした。6文字を、そのまま伝えてください'); } }, 'main');
  page('部屋コードを、ともだちに伝えよう', el('b', 'bigcode', code), send, two(btn('歩いて まつ', () => { sfx('ok'); r('wait'); }), btn('部屋をとじる', () => { sfx('back'); r('close'); })), note('ともだちが来ると、お知らせが出ます。画面を消したり、ほかのアプリを開いたりすると、つながりにくくなります。'));
});
export const together = (name, { fight, away }) => new Promise((r) => {
  const g = el('div', 'calls'); CALLS.forEach((t, n) => { const b = btn(t, () => { sfx('ok'); r(['call', n]); }); b.disabled = away; g.append(b); }); const go = btn(fight ? `${name}に かせいする` : `${name}の所へ とぶ`, () => { sfx('ok'); r([fight ? 'help' : 'go']); }, 'main'); go.disabled = away;
  const vs = btn('対戦する', () => { sfx('ok'); r(['vs']); }, 'vsb'); vs.disabled = away || fight;
  page(away ? `${name}と、つなぎなおしています…` : `${name}と いっしょ`, g, go, vs, two(btn('部屋を出る', () => { sfx('back'); r(['leave']); }), btn('とじる', () => { sfx('back'); r(null); })));
});
