// ライバルの輪の見せ方。上の画面には、前の3体だけが立つ。うしろに何がいるかは、出てくるまで わからない。
// 右上の小さな輪で読めるのは、あと何体か・わざの光がたまった子が どこにいるか・どちらへ回るか
import * as THREE from 'three';
import { faceKey, modelKey } from './youkai.js';
import { el } from './ui.js';
import { sfx } from './audio.js';

const ANG = (k) => (k - 1) * Math.PI / 3 - Math.PI / 2, XS = 2.16, ZF = -2.65;
const cls = (e, c, on) => { if (e.classList.contains(c) !== !!on) e.classList.toggle(c, !!on); };
const HOLE = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 9a7 7 0 0 1 3.600 13l2.400 9h-12l2.400-9A7 7 0 0 1 20 9z"/></svg>';

export const keyOf = (f) => (f.look ? faceKey(f.look.id, f.look.form) : modelKey(f.id));      // 顔とモデルの名前。対戦の相手（look）は、姿の段階をじかに持つ
export class CircleView {
  constructor(view, { face, color = 0xff9a4a }) {
    Object.assign(this, { view, b: view.b, c: view.b.ring, vis: view.b.ring.rot, spin: 0, glow: 0 });
    this.base = new THREE.Color(color); this.mix = new THREE.Vector3(); this.born = 0; this.dust = 0;
    const box = this.box = document.getElementById('rring'); box.hidden = false; box.style.setProperty('--rk', `#${this.base.getHexString()}`); document.body.classList.add('vsring');
    const hub = el('div', 'rhub'); if (face) { const im = el('img'); im.src = face; im.alt = ''; hub.append(im); } const arr = el('div', 'rarr'); arr.innerHTML = '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M22 74A37 37 0 0 1 22 26"/><path class="h" d="M12 30 32 12l2 26z"/><path d="M78 26A37 37 0 0 1 78 74"/><path class="h" d="M88 70 68 88l-2-26z"/></svg>'; this.arr = arr;
    this.dots = this.b.foes.map((f) => { const e = el('button', 'rdot'), im = el('img'), hole = el('span'); im.src = view.faces[keyOf(f)]; im.alt = ''; hole.innerHTML = HOLE; e.append(el('i'), im, hole, el('u')); e.setAttribute('aria-label', '相手の妖'); e.onclick = () => this.ask(f); return e; }); box.replaceChildren(el('div', 'rrail'), hub, arr, ...this.dots);
    this.place(0);
  }
  // 小さな輪の顔にふれると、前の子は ねらい、うしろの子は様子がわかる
  ask(f) { const v = this.view, b = this.b; if (v.busy() || v.sel || f.hp <= 0) return; if (!f.rear && b.aim(f.i)) { sfx('ok'); v.say(`${f.name}をねらえ！`); v.aimOff(); } else v.say(f.light >= 100 ? 'うしろで、わざの光が みちている！ 前に出たら、大技がくるぞ！' : 'うしろに、だれかが ひかえている……'); }
  // 前の3体だけが舞台に立つ。回ると、ひとりが横へはけ、つぎの妖が 反対の横から とび出してくる
  place(dt) {
    const goal = this.c.rot, st = this.view.st; for (let q = 0, n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n; q < n; q++) { this.spin += ((goal - this.vis) * 95 - this.spin * 17.5) * h; this.vis += this.spin * h; }
    this.born += dt; const t = this.c.turn, pre = t ? Math.sin((1 - t.t / t.max) * Math.PI) * 0.12 * Math.sign(t.n) : 0;      // 回す前に、ぐっと力をためる
    this.b.foes.forEach((f, i) => {
      const y = st.foes[i]; if (!y) return; let u = (((f.seat + this.vis - pre + 1.5) % 6) + 6) % 6 - 1.5, hop = Math.abs(Math.sin((u - Math.round(u)) * Math.PI)) * 0.42;
      const k = Math.min(1, Math.max(0, (this.born - 0.15 - 0.22 * i) / 0.75)), e = 1 - (1 - k) ** 3; if (k < 1 && !f.rear) { u += (u < 1 ? -1 : 1) * (1 - e) * 2.6; hop = Math.abs(Math.sin(k * Math.PI * 2)) * 0.5 * (1 - k); }      // はじめは、左右から かけこんでくる
      const w = Math.max(0, Math.abs(u - 1) - 1), x = (u - 1) * XS + Math.sign(u - 1) * w * 1.7; y.home.set(x, 0, ZF - Math.min(1.5, (u - 1) ** 2) * 1.02); y.obj.position.set(x, hop, y.home.z); y.obj.rotation.y = -x * 0.12 + Math.max(-1.1, Math.min(1.1, this.spin * 0.16)) + (k < 1 && !f.rear ? (u < 1 ? 1 : -1) * (1 - e) : 0); y.obj.visible = Math.abs(u - 1) < 1.9 && (f.hp > 0 || !f.rear);
    });
    if (t && (this.dust -= dt) < 0) { this.dust = 0.24; st.fx.ring(this.mix.set(t.n > 0 ? -3.5 : 3.5, 0.06, ZF - 0.9), 0xffffff, 0.9, true, 0.45); }      // とび出してくる がわに、土けむり
  }
  tick(dt) {
    this.place(dt); const { b, c } = this, t = c.turn; cls(this.box, 'turn', !!t); cls(this.box, 'l', !!t && t.n > 0); cls(this.box, 'r', !!t && t.n < 0);
    b.foes.forEach((f, i) => {
      const e = this.dots[i], a = ANG(f.seat + this.vis); e.style.transform = `translate(-50%,-50%) translate(${(Math.cos(a) * 37).toFixed(1)}px,${(-Math.sin(a) * 37).toFixed(1)}px)`;
      cls(e, 'rear', f.rear); cls(e, 'down', f.hp <= 0); cls(e, 'full', f.light >= 100 && f.hp > 0); cls(e, 'on', b.foe === f); cls(e, 'fresh', f.fresh > 0 && !f.rear); cls(e, 'next', !!t && f.hp > 0 && f.rear && c.slot(f, c.rot + t.n) < 3);
      const g = Math.round(f.light), h = Math.round(f.hp / f.max * 100); if (e.g !== g) { e.g = g; e.style.setProperty('--g', g + '%'); } if (e.h !== h) { e.h = h; e.lastChild.style.width = h + '%'; }
    });
  }
  event(e) {
    const v = this.view, st = v.st, n = this.c.name;
    if (e.type === 'spin' && this.b.vs) { sfx('turn', e.n); v.say(`${n}が、輪をまわした！`); }
    else if (e.type === 'turning') { sfx('warn'); v.say(`${n}が、輪をまわすぞ！`); }
    else if (e.type === 'spin') { sfx('turn', e.n); const who = this.c.front.filter((f) => f.fresh > 0); if (who.length) v.say(who.length > 1 ? 'つぎの妖たちが、とび出してきた！' : `${who[0].name}が、とび出してきた！`); v.soon(() => { st.kick = Math.max(st.kick, 0.8); for (const f of this.c.front) if (f.fresh > 0) st.fx.ring(new THREE.Vector3(st.foes[f.i].home.x, 0.06, st.foes[f.i].home.z), this.base.getHex(), 1.5, true, 0.5); }, 0.42); }
    else if (e.type === 'stuckring') { sfx('dodge'); v.say(e.text); }
    else if (e.type === 'caught') { const p = v.fspot(e.f, 1.1); v.float(p, 'すき！', 'big'); }
    else if (e.type === 'fheal') { st.foes[e.f].cheer(); v.float(v.fspot(e.to, 0.9), '+' + e.v, 'green'); sfx('heal'); }
    else if (e.type === 'fcheer') { st.foes[e.f].cheer(); for (const f of this.c.front) st.fx.ring(new THREE.Vector3(st.foes[f.i].home.x, 0.06, st.foes[f.i].home.z), 0xffe04a, 1.0, false, 0.5); }
    else return false; return true;
  }
  close() { this.box.hidden = true; this.box.replaceChildren(); document.body.classList.remove('vsring'); }
}
